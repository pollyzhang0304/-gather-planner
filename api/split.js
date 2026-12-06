// Board › Split (Splitwise-style expenses for one gathering)
// GET  /api/split?id=...                       -> { entries: [...] }   anyone with the link can view
// POST /api/split { id, memberId, editKey, adminKey, action, data }  -> { ok, entries }
//   Only people on the gathering's list can change anything: a member who answered (memberId + editKey)
//   or the organizer (adminKey). Actions and rules live in public/board/split-calc.js (shared with the browser).
const crypto = require('crypto');
const { send, body, query } = require('../lib/http');
const { getEvent } = require('../lib/store');
const SS = require('../lib/splitstore');
const SC = require('../public/board/split-calc.js');

const newId = () => crypto.randomBytes(8).toString('hex').slice(0, 12);
const roster = ev => { const r = Object.values(ev.responses || {}).map(x => x.name); if (ev.organizerName && !r.some(n => n.toLowerCase() === ev.organizerName.toLowerCase())) r.unshift(ev.organizerName); return r };
const list = m => Object.values(m).sort((a, b) => (a.at || 0) - (b.at || 0));

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      const id = String(query(req).id || '').slice(0, 20);
      const ev = await getEvent(id).catch(() => null);
      if (!ev) return send(res, 404, { error: 'Gathering not found.' });
      return send(res, 200, { entries: list(await SS.all(id)) });
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'GET or POST only' });
    const b = await body(req), id = String(b.id || '').slice(0, 20);
    const ev = await getEvent(id).catch(() => null);
    if (!ev) return send(res, 404, { error: 'Gathering not found.' });

    const admin = !!b.adminKey && b.adminKey === ev.adminKey;
    const me = ev.responses && ev.responses[String(b.memberId || '')];
    let actor = null;
    if (me && me.editKey === b.editKey) actor = { name: me.name, mid: me.memberId, admin };
    else if (admin) actor = { name: ev.organizerName, mid: 'admin', admin: true };
    if (!actor) return send(res, 403, { error: 'Only people on the gathering list can change the split. Answer the gathering first.' });

    const entries = await SS.all(id);
    let r;
    try { r = SC.apply(entries, actor, roster(ev), String(b.action || ''), b.data || {}, Date.now(), newId()) }
    catch (e) { return send(res, 400, { error: e.message }) }
    if (r.put) { await SS.put(id, r.put); entries[r.put.id] = r.put }
    if (r.del) { await SS.del(id, r.del); delete entries[r.del] }
    send(res, 200, { ok: true, entries: list(entries) });
  } catch (e) {
    console.error(e); send(res, 500, { error: 'Something went wrong. Try again.' });
  }
};
