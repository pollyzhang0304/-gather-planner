// POST /api/respond { id, memberId, editKey, name, cuisines, diet, dietNote, suggestion, slots } -> saves or updates one member's answer
const { send, body } = require('../lib/http');
const { getEvent, saveEvent } = require('../lib/store');
const S = require('../public/scenes');
const L = require('../lib/logic');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const b = await body(req); const ev = await getEvent(String(b.id || '').slice(0, 20)).catch(() => null);
  if (!ev) return send(res, 404, { error: 'Gathering not found.' });
  if (ev.status !== 'open') return send(res, 409, { error: 'The organizer has closed responses.' });
  const memberId = L.str(b.memberId, 24), editKey = L.str(b.editKey, 40), name = L.str(b.name, 40);
  if (!memberId || !editKey) return send(res, 400, { error: 'Missing member id.' });
  if (!name) return send(res, 400, { error: 'Please enter your name.' });
  const prev = ev.responses[memberId];
  if (prev && prev.editKey !== editKey) return send(res, 403, { error: 'This response belongs to someone else.' });
  if (Object.values(ev.responses).some(r => r.memberId !== memberId && r.name.toLowerCase() === name.toLowerCase())) return send(res, 400, { error: `Someone already answered as "${name}". Use a different name.` });
  const valid = new Set(); for (const d of ev.dates) for (const t of L.slotsOf(ev)) valid.add(d + 'T' + t);
  ev.responses[memberId] = {
    memberId, editKey, name, updatedAt: Date.now(),
    cuisines: (Array.isArray(b.cuisines) ? b.cuisines : []).filter(c => ev.cuisines.includes(c) || (S.get(ev.act).neutral && c === S.get(ev.act).neutral)),
    diet: (Array.isArray(b.diet) ? b.diet : []).filter(d => L.DIETS.includes(d)),
    dietNote: L.str(b.dietNote, 120), suggestion: L.str(b.suggestion, 80),
    slots: [...new Set((Array.isArray(b.slots) ? b.slots : []).filter(s => valid.has(s)))]
  };
  // No preference is neutral when a client submits it alongside specific bar styles.
  const answer = ev.responses[memberId];
  answer.cuisines = S.clean(ev.act, answer.cuisines);
  if (Object.keys(ev.responses).length > 60) return send(res, 400, { error: 'This gathering is full (60 people).' });
  await saveEvent(ev); send(res, 200, { ok: true });
};
