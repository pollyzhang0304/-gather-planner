// Venue-only scenes: no invented film schedules, exhibitions, ticket prices or court bookings.
const S=require('../public/scenes');
const active=act=>['movie','arts','outdoor'].includes(act);
const groups={
 movie:[{pref:'Cinema',label:'Cinema',query:'movie theaters',types:['movie_theater'],osm:['["amenity"="cinema"]']}],
 arts:[
  {pref:'Visit a museum or gallery',label:'Museum',query:'museums',types:['museum'],osm:['["tourism"="museum"]']},
  {pref:'Visit a museum or gallery',label:'Gallery',query:'art galleries',types:['art_gallery'],osm:['["tourism"="gallery"]']},
  {pref:'Explore a market',label:'Market',query:'flea markets and craft markets',types:['market'],osm:['["amenity"="marketplace"]']},
  {pref:'Play board games',label:'Board games',query:'board game cafes and board game bars',types:[],osm:['["cafe"="board_game"]','["board_games"="yes"]','["games"~"(^|;)board_games(;|$)"]','["club"="board_games"]']}
 ],
 outdoor:[
  {pref:'Walking',label:'Walking',query:'parks for walking',types:['park'],osm:['["leisure"="park"]','["highway"="footway"]["name"]']},
  {pref:'Hiking',label:'Hiking',query:'hiking trails',types:['hiking_area'],osm:['["highway"="path"]["sac_scale"]','["route"="hiking"]']},
  {pref:'Running',label:'Running',query:'running tracks and parks',types:['park'],osm:['["sport"~"(^|;)(running|athletics)(;|$)"]','["leisure"="park"]']},
  ...['Pickleball','Badminton','Basketball','Tennis'].map(pref=>({pref,label:pref,query:pref.toLowerCase()+' courts',types:[],osm:[`["sport"~"(^|;)${pref.toLowerCase()}(;|$)"]["leisure"~"^(pitch|sports_centre|stadium)$"]`]}))
 ]};
function selected(act,prefs=[]){const all=groups[act]||[];return act==='movie'||!prefs.length||prefs.includes(S.get(act).neutral)?all:all.filter(g=>prefs.includes(g.pref));}
function googleMatch(p,g){
 const types=p.types||[],name=String(p.name||'').toLowerCase();
 if(g.label==='Board games')return /board[ -]?game/.test(name)&&types.some(t=>['cafe','bar','community_center','event_venue','cultural_center'].includes(t));
 if(['Pickleball','Badminton','Basketball','Tennis'].includes(g.label))return (types.includes(g.label.toLowerCase()+'_court')||name.includes(g.label.toLowerCase()))&&types.some(t=>/court|sports|gym|athletic|stadium/.test(t));
 if(g.label==='Market')return types.some(t=>['market','farmers_market'].includes(t));
 return types.some(t=>g.types.includes(t));
}
function osmMatch(t,g){
 const sports=String(t.sport||'').split(';');
 switch(g.label){
 case 'Cinema':return t.amenity==='cinema';case 'Museum':return t.tourism==='museum';case 'Gallery':return t.tourism==='gallery';case 'Market':return t.amenity==='marketplace';
 case 'Board games':return t.cafe==='board_game'||t.board_games==='yes'||String(t.games||'').split(';').includes('board_games')||t.club==='board_games';
 case 'Walking':return t.leisure==='park'||t.highway==='footway';
 case 'Hiking':return t.route==='hiking'||(t.highway==='path'&&!!t.sac_scale);
 case 'Running':return t.leisure==='park'||sports.some(s=>['running','athletics'].includes(s));
 default:return sports.includes(g.label.toLowerCase())&&['pitch','sports_centre','stadium'].includes(t.leisure);
 }
}
function annotate(p,g){return {...p,tag:g.pref,type:g.label,category:g.label,price:'',venueOnly:true,why:`${g.label} venue listed by the source. Check availability before visiting.`};}
function demo(area,act,prefs){const gs=selected(act,prefs);return Array.from({length:Math.max(10,gs.length)},(_,i)=>{const g=gs[i%gs.length];return annotate({placeId:`demo-${act}-${g.label}-${i}`,name:`${g.label} ${i+1} (demo)`,address:`${100+i} Example St, ${area}`,rating:4.5,reviews:100,mapsUri:'',website:'',hours:'',diets:[]},g)});}
module.exports={active,selected,googleMatch,osmMatch,annotate,demo};
