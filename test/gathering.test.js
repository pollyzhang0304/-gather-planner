const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'gather-test-'));
process.chdir(temp);
process.env.PLACES_PROVIDER = 'demo';
for (const key of ['KV_REST_API_URL','KV_REST_API_TOKEN','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN','OPENAI_API_KEY','GEMINI_API_KEY','ANTHROPIC_API_KEY']) delete process.env[key];
process.on('exit', () => fs.rmSync(temp, { recursive: true, force: true }));
const L = require('../lib/logic');
const store = require('../lib/store');
async function request(route, body, query = {}) {
  let status, data;
  await require('../api/' + route)({method: body ? 'POST' : 'GET',body,query}, {setHeader(){},set statusCode(v){status=v},end(s){data=JSON.parse(s)}});
  return {status,data};
}
const settings = {title:'Test gathering',organizerName:'Organizer',area:'Manhattan, New York',budget:'$$',dur:60,tz:'America/New_York',dates:['2030-12-20'],from:'18:00',to:'22:00'};
const slots = ['2030-12-20T19:00','2030-12-20T19:30'];
async function lifecycle(act) {
  const cuisines=act==='coffee'?['Coffee and pastries','Study or work together']:act==='drinks'?['Wine bar','Pub']:['Chinese','Italian'];
  const created=await request('create',{...settings,act,cuisines});assert.equal(created.status,200);
  const {id,adminKey}=created.data;
  for (const name of ['Alice','Bob']) {
    const saved=await request('respond',{id,memberId:name,editKey:name+'secret',name,cuisines:[cuisines[0]],diet:[],slots});assert.equal(saved.status,200);
  }
  const publicRead=(await request('event',null,{id})).data;
  assert.equal(publicRead.act,act);assert.equal(publicRead.isAdmin,false);assert.equal(publicRead.adminKey,undefined);assert.equal(publicRead.responses[0].editKey,undefined);
  assert.equal((await request('close',{id,adminKey:'wrong'})).status,403);
  assert.equal((await request('close',{id,adminKey})).status,200);
  const rec=(await request('event',null,{id,admin:adminKey})).data;
  assert.equal(rec.rec.restaurants.length,5);assert.equal(rec.rec.everyone,true);
  if(act!=='coffee')assert.ok(rec.rec.restaurants.every(r=>r.tag===cuisines[0]));
  else assert.ok(rec.rec.restaurants[0].coffeeFeatures.pastries);
  if(act==='drinks')assert.ok(rec.rec.restaurants.every(r=>!r.type.includes('restaurant')));
  const restaurant=rec.rec.restaurants[0],time=rec.rec.times[0];
  assert.equal((await request('finalize',{id,adminKey,placeId:restaurant.placeId,...time})).status,200);
  const final=(await request('event',null,{id})).data;
  assert.equal(final.status,'final');assert.equal(final.act,act);assert.equal(final.final.free.length,2);
  assert.equal((await request('finalize',{id,adminKey,clear:true})).status,200);
  assert.equal((await request('close',{id,adminKey,reopen:true})).status,200);
  assert.equal((await request('event',null,{id})).data.act,act);
  return final;
}
test('Eat out, Drinks and Coffee: create, join, recommend, finalize, undo and reopen',async()=>{
  await lifecycle('meal');await lifecycle('drinks');await lifecycle('coffee');
});
test('legacy gatherings default to Eat out and unknown scene identifiers are rejected',async()=>{
  const result=await request('create',{...settings,cuisines:['Chinese','Italian']});
  const ev=await store.getEvent(result.data.id);delete ev.act;await store.saveEvent(ev);
  assert.equal((await request('event',null,{id:ev.id})).data.act,'meal');
  assert.equal((await request('create',{...settings,act:'unknown',cuisines:['Chinese','Italian']})).status,400);
  assert.equal((await request('create',{...settings,act:'drinks',cuisines:['Chinese']})).status,400);
  const any=await request('create',{...settings,act:'drinks',cuisines:['No preference']});assert.equal(any.status,200);
  assert.equal(require('../lib/places').demo('NY',['No preference'],'drinks').length,10);
});
function frontend(storage=new Map()) {
  const handlers={},app={innerHTML:'',contains(){return false},querySelector(){return null}};
  const context=vm.createContext({console,Intl,Date,URL,Uint8Array,crypto:require('node:crypto').webcrypto,setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    location:{hash:'',origin:'http://localhost',pathname:'/'},history:{replaceState(){}},window:{addEventListener(){},scrollTo(){},scrollY:0},
    document:{querySelector:()=>app,addEventListener:(name,fn)=>handlers[name]=fn,activeElement:null},
    fetch:async(url,opts)=>{const u=new URL(url,'http://localhost');const r=await request(u.pathname.split('/').pop(),opts?.body?JSON.parse(opts.body):null,Object.fromEntries(u.searchParams));return {ok:r.status===200,status:r.status,json:async()=>r.data}}});
  let code=fs.readFileSync(path.join(root,'public/index.html'),'utf8').split('<script>')[1].split('</script>')[0];
  // Expose lexical app state only inside the test VM, without changing production code.
  code=code.replace('render();route();','globalThis.run = code => eval(code); render();route();');
  vm.runInContext(fs.readFileSync(path.join(root,'public/scenes.js'),'utf8'),context);
  vm.runInContext(code,context);
  return {run:context.run,handlers,storage};
}
test('scene selection, draft reload, switching, rendered member/recommendation/final pages',async()=>{
  const f=frontend();const cards=f.run('cAct()');
  for(const title of ['Eat out','Coffee','Drinks','Sports & outdoors','Movies','Arts & hangouts'])assert.ok(cards.includes(title));
  assert.equal((cards.match(/aria-disabled="true"/g)||[]).length,0);assert.ok(!cards.includes('This version plans meals'));
  f.run("C.area='Keep area';C.dates=['2030-12-20'];C.cuisines=['Hot pot'];");
  const choose=async act=>f.handlers.click({target:{closest:s=>s==='[data-actid]'?{dataset:{actid:act},getAttribute:()=>null}:null}});
  await choose('drinks');assert.equal(f.run('C.area'),'Keep area');assert.equal(f.run('C.dates[0]'),'2030-12-20');assert.ok(!f.run('C.cuisines').includes('Hot pot'));
  assert.ok(f.run('cDet()').includes('What kind of bar'));assert.ok(!f.run('cDet()').includes('Cuisine options'));
  assert.equal(frontend(f.storage).run('C.act'),'drinks');
  await choose('meal');assert.ok(!f.run('C.cuisines').includes('Wine bar'));
  for(const act of ['meal','drinks','coffee']){
    const final=await lifecycle(act);
    f.run(`EID=${JSON.stringify(final.id)};EV=${JSON.stringify(final)};MY={name:'Alice',cuisines:new Set(),diet:new Set(),dietNote:'',suggestion:'',slots:new Set(),saved:false};`);
    for(const render of ['vOpen()','vRec()','vFinal()']){
      const html=f.run(render);assert.ok(!html.includes('${'));
      if(act!=='meal')assert.ok(!/restaurant|cuisine|meal length/i.test(html),render);
      if(act==='coffee')assert.ok(!/bar preferences|drinks menu|with the bar/i.test(html));
    }
    assert.ok(f.run('poster()').includes(final.final.restaurant.name.replace(' (demo)','')));
    assert.ok(f.run('msgText()').includes(final.final.restaurant.name));
    await f.run('load()');assert.equal(f.run('EV.act'),act);
  }
});
function provider(env,fetch){const sandbox={module:{exports:{}},process:{env},require:require('node:module').createRequire(path.join(root,'lib/places.js')),fetch,AbortController,setTimeout,clearTimeout,Promise};vm.runInNewContext(fs.readFileSync(path.join(root,'lib/places.js'),'utf8'),sandbox);return sandbox.module.exports;}
test('Google Drinks searches use bar-type filters; meal searches remain restaurants',async()=>{
  const calls=[];const p=provider({GOOGLE_PLACES_API_KEY:'test',PLACES_PROVIDER:'google'},async(url,opts)=>{calls.push(JSON.parse(opts.body));return {ok:true,json:async()=>({places:[]})}});
  await p.findCandidates({act:'drinks',area:'NY',budget:'$$',cuisines:['Wine bar','Pub','Brewery','Cocktail bar','No preference'],suggestions:[]});
  assert.deepEqual(calls.map(c=>c.includedType),['wine_bar','pub','brewery','bar','bar']);assert.ok(calls.every(c=>c.strictTypeFiltering&&!c.textQuery.includes('restaurant')));
  calls.length=0;await p.findCandidates({act:'meal',area:'NY',cuisines:['Italian'],suggestions:[]});assert.ok(calls[0].textQuery.includes('Italian restaurant'));
});
test('OSM Drinks preferences filter actual venue tags and exclude restaurants',async()=>{
  const queries=[];const p=provider({PLACES_PROVIDER:'osm'},async(url,opts)=>{
    if(url.includes('nominatim'))return {ok:true,json:async()=>[{lat:'40',lon:'-73',boundingbox:['39.99','40.01','-73.01','-72.99']}]};
    queries.push(decodeURIComponent(opts.body));return {ok:true,json:async()=>({elements:[
      {type:'node',id:1,lat:40,lon:-73,tags:{name:'Wine Spot',amenity:'bar','drink:wine':'yes'}},
      {type:'node',id:2,lat:40,lon:-73,tags:{name:'Pub Spot',amenity:'pub'}},
      {type:'node',id:3,lat:40,lon:-73,tags:{name:'Wine Restaurant',amenity:'restaurant','drink:wine':'yes'}},
    ]})};
  });
  const r=await p.findCandidates({act:'drinks',area:'NY',cuisines:['Wine bar'],suggestions:[]});assert.equal(r.list.length,1);assert.equal(r.list[0].name,'Wine Spot');assert.ok(queries.every(q=>q.includes('bar|pub|biergarten')));
});
test('No preference stays neutral and specific member styles control search', async()=>{
  const created=await request('create',{...settings,act:'drinks',cuisines:['Pub','Wine bar','No preference']});
  await request('respond',{id:created.data.id,memberId:'a',editKey:'a-key',name:'A',cuisines:['Pub','No preference'],slots});
  await request('respond',{id:created.data.id,memberId:'b',editKey:'b-key',name:'B',cuisines:['No preference'],slots});
  const ev=await store.getEvent(created.data.id);
  assert.deepEqual(ev.responses.a.cuisines,['Pub']);assert.deepEqual(L.aggregate(ev).rankedCuisines,['Pub']);
});
test('frontend creates the chosen scene and member invitations reload it',async()=>{
  for(const act of ['meal','drinks','coffee']){
    const f=frontend();
    f.run(`Object.assign(C,${JSON.stringify({...settings,act,org:'Organizer',cuisines:act==='coffee'?['Coffee and pastries']:act==='drinks'?['Pub']:['Chinese','Italian']})});`);
    await f.run('createEvent()');
    const entries=JSON.parse(f.storage.get('gather.events'));assert.equal(entries.length,1);
    const guest=frontend();guest.run(`EID=${JSON.stringify(entries[0].id)};`);await guest.run('load()');
    assert.equal(guest.run('EV.act'),act);assert.equal(guest.run('EV.isAdmin'),false);
    assert.ok(guest.run('vEvent()').includes(act==='coffee'?'What kind of café meetup':act==='drinks'?'What kind of bar':'Cuisines you’d enjoy'));
  }
});
const coffee = require('../lib/coffee');
test('Coffee: pastries vs no preference changes final recommendations in the same area',async()=>{
  async function recommend(preference){
    const ev=(await request('create',{...settings,act:'coffee',cuisines:coffee.OPTIONS.filter(x=>x!=='No preference')})).data;
    await request('respond',{id:ev.id,memberId:'coffee-guest',editKey:'key',name:'Guest',cuisines:[preference],slots});
    await request('close',ev);
    return (await request('event',null,{id:ev.id})).data.rec.restaurants;
  }
  const pastry=await recommend('Coffee and pastries'), any=await recommend('No preference'), work=await recommend('Study or work together');
  assert.equal(pastry[0].coffeeFeatures.pastries,true);
  assert.equal(work[0].coffeeFeatures.wifi,true);
  assert.notEqual(pastry[0].placeId,any[0].placeId);
  assert.ok(pastry.every(p=>/caf[eé]/i.test(p.type)));
  assert.ok(pastry[0].why.includes('Pastries available'));
  assert.ok(!any[0].featureLabels.includes('Wi-Fi available'));
});
test('Coffee draft and member selections enforce No preference exclusivity; switching preserves common fields', async()=>{
  const f=frontend();
  const choose=async act=>f.handlers.click({target:{closest:s=>s==='[data-actid]'?{dataset:{actid:act},getAttribute:()=>null}:null}});
  f.run("C.area='Brooklyn';C.dates=['2030-12-20'];C.budget='$';C.dur=90;");
  await choose('coffee');
  assert.ok(f.run('cDet()').includes('What kind of café meetup do you have in mind?'));
  const change=(dataset,checked=true)=>f.handlers.change({target:{dataset,checked}});
  change({cui:'No preference'});assert.deepEqual(Array.from(f.run('C.cuisines')),['No preference']);
  change({cui:'Coffee and pastries'});assert.deepEqual(Array.from(f.run('C.cuisines')),['Coffee and pastries']);
  const restored=frontend(f.storage);assert.equal(restored.run('C.act'),'coffee');assert.equal(restored.run('C.cuisines[0]'),'Coffee and pastries');
  f.run("EV={act:'coffee'};MY={cuisines:new Set(['Coffee and pastries'])};V='home';");
  change({mc:'No preference'});assert.deepEqual(Array.from(f.run('[...MY.cuisines]')),['No preference']);
  change({mc:'Study or work together'});assert.deepEqual(Array.from(f.run('[...MY.cuisines]')),['Study or work together']);
  await choose('drinks');assert.ok(!f.run('C.cuisines').includes('Coffee and pastries'));
  assert.equal(f.run('C.area'),'Brooklyn');assert.equal(f.run('C.dates[0]'),'2030-12-20');assert.equal(f.run('C.dur'),90);
  await choose('coffee');assert.ok(!f.run('C.cuisines').includes('Pub'));
});
test('Google Coffee uses café filters and preference queries, with evidence-only amenities',async()=>{
  const calls=[];
  const p=provider({GOOGLE_PLACES_API_KEY:'test',PLACES_PROVIDER:'google'},async(url,opts)=>{
    calls.push({body:JSON.parse(opts.body),mask:opts.headers['X-Goog-FieldMask']});
    return {ok:true,json:async()=>({places:[
      {id:'plain',displayName:{text:'Plain Café'},types:['cafe'],rating:4.9},
      {id:'bakery',displayName:{text:'Bakery'},types:['bakery'],servesCoffee:true,dineIn:true,servesDessert:true,rating:4.1},
      {id:'bread-only',displayName:{text:'Bread shop'},types:['bakery']},
      {id:'restaurant-only',types:['restaurant'],servesCoffee:true},
    ]})};
  });
  const opts={act:'coffee',area:'NY',budget:'$',suggestions:[]};
  const pastry=await p.findCandidates({...opts,cuisines:['Coffee and pastries'],preferenceVotes:{'Coffee and pastries':1}});
  assert.equal(pastry.list[0].placeId,'bakery');assert.equal(pastry.list.length,2);
  assert.ok(calls.some(c=>c.body.textQuery.includes('pastries')));
  assert.ok(calls.every(c=>c.body.strictTypeFiltering&&['cafe','coffee_shop','bakery'].includes(c.body.includedType)));
  assert.ok(calls[0].mask.includes('places.dineIn'));
  assert.ok(pastry.list.every(p=>!p.featureLabels.includes('Wi-Fi available')));
  assert.equal(pastry.list.find(p=>p.placeId==='plain').featureLabels.length,0);
  calls.length=0;const any=await p.findCandidates({...opts,cuisines:['No preference']});
  assert.equal(any.list[0].placeId,'plain');assert.equal(calls.length,2);assert.ok(!calls.some(c=>c.body.textQuery.includes('pastries')));
  calls.length=0;await p.findCandidates({...opts,cuisines:['Study or work together']});assert.ok(calls.some(c=>c.body.textQuery.includes('wifi')));
});
test('OSM Coffee keeps unknown cafés, ranks verified Wi-Fi/pastries, and excludes non-coffee bakeries',async()=>{
  const queries=[];const p=provider({PLACES_PROVIDER:'osm'},async(url,opts)=>{
    if(url.includes('nominatim'))return {ok:true,json:async()=>[{lat:'40',lon:'-73',boundingbox:['39.99','40.01','-73.01','-72.99']}]};
    queries.push(decodeURIComponent(opts.body));return {ok:true,json:async()=>({elements:[
      {type:'node',id:1,lat:40,lon:-73,tags:{name:'Unknown Café',amenity:'cafe'}},
      {type:'node',id:2,lat:40,lon:-73,tags:{name:'Work Café',amenity:'cafe',internet_access:'wlan',indoor_seating:'yes'}},
      {type:'node',id:3,lat:40,lon:-73,tags:{name:'Bakery Café',shop:'bakery','drink:coffee':'yes',cuisine:'pastry'}},
      {type:'node',id:4,lat:40,lon:-73,tags:{name:'Bread Only',shop:'bakery'}},
      {type:'node',id:5,lat:40,lon:-73,tags:{name:'Bar',amenity:'bar'}},
    ]})};
  });
  const opts={act:'coffee',area:'NY',cuisines:['Study or work together'],preferenceVotes:{'Study or work together':1},suggestions:[]};
  const work=await p.findCandidates(opts);assert.equal(work.list.length,3);assert.equal(work.list[0].name,'Work Café');
  assert.ok(work.list[0].featureLabels.includes('Wi-Fi available'));
  assert.equal(work.list.find(p=>p.name==='Unknown Café').featureLabels.length,0);
  const pastry=await p.findCandidates({...opts,preferenceVotes:{'Coffee and pastries':1}});assert.equal(pastry.list[0].name,'Bakery Café');
  assert.ok(queries.every(q=>q.includes('"amenity"="cafe"')&&q.includes('"drink:coffee"="yes"')));
});
test('Unknown Coffee amenities do not become claims, including false flags',()=>{
  assert.deepEqual(coffee.labels(coffee.googleFeatures({dineIn:false,outdoorSeating:false,servesDessert:false})),[]);
  assert.deepEqual(coffee.labels(coffee.osmFeatures({internet_access:'no',indoor_seating:'no'})),[]);
  assert.equal(coffee.score({coffeeFeatures:{}},{'Study or work together':1}),0);
});
test('Coffee AI explanations cannot introduce unsupported amenity claims',async()=>{
  const ai=require('../lib/ai'), original=ai.pickRestaurants;
  ai.pickRestaurants=async({cands})=>({restaurants:cands.slice(0,3).map(p=>({placeId:p.placeId,why:'Wi-Fi available, quiet, outlets everywhere'})),summary:'A time works for everyone.',_provider:'openai',_model:'mock'});
  try{
    const e=(await request('create',{...settings,act:'coffee',cuisines:['No preference']})).data;
    await request('respond',{id:e.id,memberId:'a',editKey:'k',name:'A',cuisines:['No preference'],slots});
    await request('close',e);
    const rec=(await request('event',null,{id:e.id})).data.rec;
    assert.equal(rec.source.ai,'openai');
    for(const p of rec.restaurants){assert.ok(!/quiet|outlets/.test(p.why));if(!p.coffeeFeatures.wifi)assert.ok(!p.why.includes('Wi-Fi'));}
  }finally{ai.pickRestaurants=original;}
});
test('Coffee empty search uses café wording and allows retry',async()=>{
  const places=require('../lib/places'),original=places.findCandidates;
  places.findCandidates=async()=>({source:'osm',list:[]});
  try{
    const e=(await request('create',{...settings,act:'coffee',cuisines:['No preference']})).data;
    await request('respond',{id:e.id,memberId:'a',editKey:'k',name:'A',cuisines:['No preference'],slots});
    const r=await request('close',e);assert.equal(r.status,422);assert.ok(r.data.error.includes('cafés'));assert.ok(!/restaurants|bars/.test(r.data.error));
    assert.equal((await request('event',null,{id:e.id})).data.status,'open');
  }finally{places.findCandidates=original;}
});

test('Movies, Arts and Sports complete frontend creation, invitations and final plans',async()=>{
 for(const [act,prefs,category] of [['movie',[],'Cinema'],['arts',['Explore a market'],'Market'],['outdoor',['Badminton'],'Badminton']]){
  const f=frontend();f.run(`Object.assign(C,${JSON.stringify({...settings,act,org:'Organizer',cuisines:prefs})});`);
  await f.run('createEvent()');const e=JSON.parse(f.storage.get('gather.events'))[0];
  const ev=await store.getEvent(e.id);const auth={id:e.id,adminKey:ev.adminKey};
  const guest=frontend();guest.run(`EID=${JSON.stringify(e.id)}`);await guest.run('load()');assert.equal(guest.run('EV.act'),act);
  assert.equal((await request('respond',{id:e.id,memberId:'a',editKey:'secret',name:'A',cuisines:prefs,slots})).status,200);
  assert.equal((await request('close',auth)).status,200);
  const rec=(await request('event',null,{id:e.id})).data.rec;assert.ok(rec.restaurants.every(p=>p.category===category&&p.price===''));
  assert.equal((await request('finalize',{...auth,placeId:rec.restaurants[0].placeId,...rec.times[0]})).status,200);
  await guest.run('load()');assert.equal(guest.run('EV.status'),'final');assert.equal(guest.run('EV.act'),act);
  assert.ok(guest.run('vFinal()').includes(category));assert.ok(!guest.run('vOpen()').includes('Dietary'));
  if(act==='movie'){
   assert.ok(!f.run('cDet()').includes('What would you like to watch'));
   guest.run("EV.final.restaurant.website='https://cinema.example';");assert.ok(guest.run('vFinal()').includes('Check showtimes'));
   assert.match(guest.run('msgText()'),/meetup/i);
  }
 }
});
test('Movies to Arts clears scene state, preserves common values and reloads draft',async()=>{
 const f=frontend();const choose=act=>f.handlers.click({target:{closest:s=>s==='[data-actid]'?{dataset:{actid:act},getAttribute:()=>null}:null}});
 await choose('movie');f.run("C.area='Brooklyn';C.budget='$$';C.dates=['2030-12-20'];C.rec={stale:true};C.final={stale:true};");
 await choose('arts');assert.equal(f.run('C.area'),'Brooklyn');assert.equal(f.run('C.dates[0]'),'2030-12-20');assert.equal(f.run('C.rec'),null);assert.equal(f.run('C.final'),null);
 assert.ok(f.run('cDet()').includes('What sounds fun?'));assert.equal(frontend(f.storage).run('C.act'),'arts');
 f.handlers.change({target:{dataset:{cui:'Open to anything'},checked:true}});assert.deepEqual(Array.from(f.run('C.cuisines')),['Open to anything']);
});
test('Arts preferences change types; neutral mixes categories; empty vs failed searches recover without losing answers',async()=>{
 const places=require('../lib/places'),original=places.findCandidates;
 async function event(pref){const e=(await request('create',{...settings,act:'arts',cuisines:[pref]})).data;await request('respond',{id:e.id,memberId:'a',editKey:'key',name:'A',cuisines:[pref],slots});return e;}
 for(const [pref,expected] of [['Explore a market','Market'],['Play board games','Board games'],['Open to anything',null]]){
  const e=await event(pref);assert.equal((await request('close',e)).status,200);const ev=(await request('event',null,{id:e.id})).data;
  if(expected)assert.ok(ev.rec.restaurants.every(p=>p.category===expected));else assert.equal(new Set(ev.rec.restaurants.map(p=>p.category)).size,4);
 }
 const e=await event('Explore a market');
 try{
  places.findCandidates=async()=>({source:'osm',list:[]});let r=await request('close',e);assert.equal(r.status,422);assert.equal(r.data.code,'NO_MATCHES');
  const f=frontend();f.run(`EID=${JSON.stringify(e.id)};EV=${JSON.stringify((await request('event',null,{id:e.id,admin:e.adminKey})).data)};`);
  assert.ok(f.run('searchRecovery()').includes('Edit area or preferences'));assert.ok(!f.run('searchRecovery()').includes('Retry search'));
  assert.equal((await request('update',{...e,adminKey:'wrong',area:'Queens',cuisines:['Play board games']})).status,403);
  assert.equal((await request('update',{...e,area:'Queens',cuisines:['Play board games']})).status,200);
  let ev=await store.getEvent(e.id);assert.equal(ev.area,'Queens');assert.deepEqual(ev.responses.a.slots,slots);assert.deepEqual(ev.responses.a.cuisines,[]);assert.equal(ev.searchError,null);
  places.findCandidates=async()=>{throw Error('Network unavailable')};r=await request('close',e);assert.equal(r.status,502);assert.equal(r.data.code,'SEARCH_FAILED');
  f.run(`EV=${JSON.stringify((await request('event',null,{id:e.id,admin:e.adminKey})).data)};`);assert.ok(f.run('searchRecovery()').includes('Retry search'));
  places.findCandidates=original;assert.equal((await request('close',e)).status,200);assert.ok((await store.getEvent(e.id)).rec.restaurants.every(p=>p.category==='Board games'));
 }finally{places.findCandidates=original;}
});
test('Google new scenes use real venue queries and reject unsupported game shops and sports',async()=>{
 const calls=[];const p=provider({GOOGLE_PLACES_API_KEY:'test',PLACES_PROVIDER:'google'},async(url,opts)=>{calls.push(JSON.parse(opts.body));return {ok:true,json:async()=>({places:[
 {id:'cinema',displayName:{text:'Cinema'},types:['movie_theater'],websiteUri:'https://cinema.example'},
 {id:'market',displayName:{text:'Craft market'},types:['market']},
 {id:'game',displayName:{text:'Board Game Café'},types:['cafe']},
 {id:'shop',displayName:{text:'Board Game Store'},types:['store']},
 {id:'badminton',displayName:{text:'Badminton Center'},types:['sports_complex']},
 {id:'generic',displayName:{text:'Sports Center'},types:['sports_complex']}
 ]})}});
 for(const [act,prefs,id] of [['movie',[],'cinema'],['arts',['Explore a market'],'market'],['arts',['Play board games'],'game'],['outdoor',['Badminton'],'badminton']]){
  const r=await p.findCandidates({act,area:'NY',cuisines:prefs,suggestions:[]});assert.deepEqual(Array.from(r.list,p=>p.placeId),[id]);
 }
 assert.ok(calls.some(c=>c.includedType==='movie_theater'));assert.ok(calls.some(c=>c.textQuery.includes('craft markets')));assert.ok(calls.some(c=>c.textQuery.includes('board game')));assert.ok(calls.some(c=>c.textQuery.includes('badminton')));
});
test('OSM venue tags distinguish markets, on-site board games and badminton courts',async()=>{
 const queries=[];const tags=[{name:'Cinema',amenity:'cinema'},{name:'Market',amenity:'marketplace'},{name:'Games Café',amenity:'cafe',board_games:'yes'},{name:'Retail',shop:'games'},{name:'Badminton',leisure:'sports_centre',sport:'badminton;tennis'},{name:'Generic gym',leisure:'sports_centre'},{name:'Private court',leisure:'pitch',sport:'badminton',access:'private'}];
 const p=provider({PLACES_PROVIDER:'osm'},async(url,opts)=>{if(url.includes('nominatim'))return {ok:true,json:async()=>[{lat:'40',lon:'-73',boundingbox:['39.99','40.01','-73.01','-72.99']}]};queries.push(decodeURIComponent(opts.body));return {ok:true,json:async()=>({elements:tags.map((tags,i)=>({type:'node',id:i,lat:40,lon:-73,tags}))})}});
 for(const [act,prefs,name] of [['movie',[],'Cinema'],['arts',['Explore a market'],'Market'],['arts',['Play board games'],'Games Café'],['outdoor',['Badminton'],'Badminton']]){const r=await p.findCandidates({act,area:'NY',cuisines:prefs});assert.deepEqual(Array.from(r.list,p=>p.name),[name]);}
 assert.ok(queries.some(q=>q.includes('marketplace')));assert.ok(queries.some(q=>q.includes('board_games')));assert.ok(queries.some(q=>q.includes('badminton')));
});
