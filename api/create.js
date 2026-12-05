// POST /api/create -> { id, adminKey }
const { send, body } = require('../lib/http');
const { getEvent, saveEvent } = require('../lib/store');
const S = require('../public/scenes');
const L = require('../lib/logic');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const b = await body(req), e = [];
  const ev = {
    id: L.id(8), adminKey: L.id(16), act: S.valid(b.act) ? b.act : 'meal', status: 'open', createdAt: Date.now(),
    title: L.str(b.title, 70), organizerName: L.str(b.organizerName, 40), area: L.str(b.area, 80),
    budget: ['$', '$$', '$$$', '$$$$'].includes(b.budget) ? b.budget : '$$', dur: [60, 90, 120, 180].includes(+b.dur) ? +b.dur : 120,
    tz: L.str(b.tz, 60) || 'America/New_York',
    cuisines: [...new Set((Array.isArray(b.cuisines) ? b.cuisines : []).map(c => L.str(c, 60)).filter(Boolean))].slice(0, 12),
    dates: [...new Set((Array.isArray(b.dates) ? b.dates : []).filter(L.isDate))].sort().slice(0, 7),
    from: L.isTime(b.from) ? b.from : '17:00', to: L.isTime(b.to) ? b.to : '22:00', responses: {}, rec: null, final: null
  };
  if (b.act && !S.valid(b.act)) e.push('This activity is not available yet.');
  ev.cuisines = S.clean(ev.act, ev.cuisines);
  if (ev.act === 'drinks') ev.cuisines = ev.cuisines.filter(c => L.BARS.includes(c));
  if (ev.act === 'coffee') ev.cuisines = ev.cuisines.filter(c => L.COFFEE.includes(c));
  if (ev.act === 'coffee' && ev.cuisines.some(c => c !== 'No preference')) ev.cuisines = ev.cuisines.filter(c => c !== 'No preference');
  if (!ev.title) e.push('Name is required.'); if (!ev.area) e.push('Area is required.');
  if (ev.cuisines.length < S.get(ev.act).min) e.push(ev.act === 'coffee' ? 'Choose at least one café meetup preference.' : ev.act === 'drinks' ? 'Offer at least one bar preference.' : ev.act === 'meal' ? 'Offer at least two cuisine types.' : 'Choose at least one activity preference.');
  if (!ev.dates.length) e.push('Pick at least one day.');
  if (L.toMin(ev.to) - L.toMin(ev.from) < ev.dur) e.push('Time range is shorter than the gathering.');
  if (e.length) return send(res, 400, { error: e.join(' ') });
  try { while (await getEvent(ev.id)) ev.id = L.id(8); await saveEvent(ev); send(res, 200, { id: ev.id, adminKey: ev.adminKey }); }
  catch (err) { send(res, 500, { error: 'Could not save the gathering. ' + err.message }); }
};
