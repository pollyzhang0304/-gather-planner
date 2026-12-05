// POST /api/finalize { id, adminKey, placeId, date, start, end, clear? }
const { send, body } = require('../lib/http');
const { getEvent, saveEvent } = require('../lib/store');
const S = require('../public/scenes');
const L = require('../lib/logic');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const b = await body(req); const ev = await getEvent(String(b.id || '').slice(0, 20)).catch(() => null);
  if (!ev) return send(res, 404, { error: 'Gathering not found.' });
  if (b.adminKey !== ev.adminKey) return send(res, 403, { error: 'Only the organizer can do this.' });
  if (b.clear) { ev.final = null; ev.status = 'closed'; await saveEvent(ev); return send(res, 200, { ok: true }); }
  const r = (ev.rec?.restaurants || []).find(x => x.placeId === b.placeId);
  if (!r) return send(res, 400, { error: 'Choose one of the recommended ' + S.get(ev.act).venue + 's.' });
  if (!ev.dates.includes(b.date) || !L.isTime(b.start) || !L.isTime(b.end) || L.toMin(b.end) <= L.toMin(b.start)) return send(res, 400, { error: 'Choose a valid date and time.' });
  const free = Object.values(ev.responses).filter(m => { for (let t = L.toMin(b.start); t < L.toMin(b.end); t += 30) if (!m.slots.includes(b.date + 'T' + L.fromMin(t))) return false; return true; }).map(m => m.name);
  ev.final = { restaurant: r, date: b.date, start: b.start, end: b.end, free, total: Object.keys(ev.responses).length, note: L.str(b.note, 200), at: Date.now() };
  ev.status = 'final'; await saveEvent(ev); send(res, 200, { ok: true });
};
