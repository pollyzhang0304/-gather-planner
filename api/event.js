// GET /api/event?id=...&admin=... -> public event (+ isAdmin)
const { send, query } = require('../lib/http');
const { getEvent } = require('../lib/store');
const { publicEvent } = require('../lib/logic');
module.exports = async (req, res) => {
  const q = query(req); const ev = await getEvent(String(q.id || '').slice(0, 20)).catch(() => null);
  if (!ev) return send(res, 404, { error: 'Gathering not found.' });
  send(res, 200, { ...publicEvent(ev), isAdmin: !!q.admin && q.admin === ev.adminKey });
};
