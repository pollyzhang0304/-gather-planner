// Shared scene contract for the browser and API. Existing records use `meal` by default.
(function(root){
  const scenes={
    meal:{name:'Eat out',icon:'eat',venue:'restaurant',question:'Cuisine options for the group',options:null,min:2,neutral:null,food:true},
    coffee:{name:'Coffee',icon:'coffee',venue:'café',question:'What kind of café meetup do you have in mind?',options:['Catch up with friends','Study or work together','Coffee and pastries','No preference'],min:1,neutral:'No preference',food:true},
    drinks:{name:'Drinks',icon:'drinks',venue:'bar',question:'What kind of bar are you in the mood for?',options:['Cocktail bar','Pub','Wine bar','Brewery','No preference'],min:1,neutral:'No preference',food:true},
    outdoor:{name:'Sports & outdoors',icon:'outdoors',venue:'activity spot',question:'How would you like to get outside?',options:['Walking','Hiking','Running','Pickleball','Badminton','Basketball','Tennis','Open to anything'],min:1,neutral:'Open to anything',note:'These are places to meet, not booked courts or guided activities. Check access, weather, opening hours and reservations with the venue.'},
    movie:{name:'Movies',icon:'movie',venue:'cinema',question:'',options:[],min:0,neutral:null,note:'We recommend cinemas, not films or screenings. Your selected time is a meetup plan, not a verified showtime. Check showtimes and tickets on the cinema’s website.'},
    arts:{name:'Arts & hangouts',icon:'game',venue:'venue',question:'What sounds fun?',options:['Visit a museum or gallery','Explore a market','Play board games','Open to anything'],min:1,neutral:'Open to anything',note:'Recommendations are venues, not dated exhibitions or scheduled events. Confirm market dates, admission and on-site play with the venue before visiting.'}
  };
  const get=act=>Object.prototype.hasOwnProperty.call(scenes,act)?scenes[act]:scenes.meal;
  const valid=act=>Object.prototype.hasOwnProperty.call(scenes,act);
  function clean(act,values){const s=get(act);let list=[...new Set((Array.isArray(values)?values:[]).filter(x=>typeof x==='string'&&(!s.options||s.options.includes(x))))];if(s.neutral&&list.some(x=>x!==s.neutral))list=list.filter(x=>x!==s.neutral);return list;}
  const api={scenes,get,valid,clean};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GatherScenes=api;
})(globalThis);
