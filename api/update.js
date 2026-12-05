// Edit search conditions without replacing the invitation, dates, or member answers.
const {send,body}=require('../lib/http');
const {getEvent,saveEvent}=require('../lib/store');
const L=require('../lib/logic');
const S=require('../public/scenes');
module.exports=async(req,res)=>{
 if(req.method!=='POST')return send(res,405,{error:'POST only'});
 const b=await body(req),ev=await getEvent(String(b.id||'').slice(0,20));
 if(!ev)return send(res,404,{error:'Gathering not found.'});
 if(b.adminKey!==ev.adminKey)return send(res,403,{error:'Only the organizer can do this.'});
 const area=L.str(b.area,80),cuisines=S.clean(ev.act,(Array.isArray(b.cuisines)?b.cuisines:[]).map(x=>L.str(x,60))).slice(0,12);
 if(!area||cuisines.length<S.get(ev.act).min)return send(res,400,{error:'Enter an area and select the required preferences.'});
 ev.area=area;ev.cuisines=cuisines;ev.status='open';ev.rec=null;ev.final=null;ev.searchError=null;
 const neutral=S.get(ev.act).neutral;
 for(const r of Object.values(ev.responses||{}))r.cuisines=(r.cuisines||[]).filter(x=>cuisines.includes(x)||x===neutral);
 await saveEvent(ev);send(res,200,{ok:true});
};
