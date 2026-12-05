// Storage: Upstash Redis over its REST API when configured, otherwise a local JSON file (dev only).
const fs = require('fs');
const path = require('path');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const FILE = path.join(process.cwd(), '.data.json');
const usingRedis = () => !!(URL_ && TOKEN);

function readFile() { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return {}; } }
function writeFile(d) { try { fs.writeFileSync(FILE, JSON.stringify(d)); } catch (e) { /* read-only FS: keep in memory */ } }
let mem = null;

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('Storage error ' + r.status);
  return (await r.json()).result;
}

async function getEvent(id) {
  if (usingRedis()) { const v = await redis(['GET', 'event:' + id]); return v ? JSON.parse(v) : null; }
  mem = mem || readFile(); return mem[id] || null;
}
async function saveEvent(ev) {
  ev.updatedAt = Date.now();
  // events expire 90 days after their last change
  if (usingRedis()) { await redis(['SET', 'event:' + ev.id, JSON.stringify(ev), 'EX', String(90 * 86400)]); return ev; }
  mem = mem || readFile(); mem[ev.id] = ev; writeFile(mem); return ev;
}
module.exports = { getEvent, saveEvent, usingRedis };
