// Shared storage for Board tools. One Redis hash per tool and gathering: key <ns>:<gathering id>,
// one field per entry, so two people writing at the same time never overwrite each other.
// Local dev without Redis: a separate JSON file per tool (.<ns>-data.json), never the events file.
// Usage: const store = require('./boardstore')('split');  await store.all(id) / put(id, entry) / del(id, entryIds)
const fs = require('fs');
const path = require('path');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const TTL = String(90 * 86400); // same 90-day expiry as events
const usingRedis = () => !!(URL_ && TOKEN);

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('Storage error ' + r.status);
  return (await r.json()).result;
}

const made = {};
module.exports = function boardstore(ns) {
  if (made[ns]) return made[ns];
  const FILE = path.join(process.cwd(), `.${ns}-data.json`), key = id => ns + ':' + id;
  let mem = null;
  const local = () => { if (!mem) { try { mem = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch (e) { mem = {} } } return mem };
  const flush = () => { try { fs.writeFileSync(FILE, JSON.stringify(mem)) } catch (e) { /* read-only FS: keep in memory */ } };

  // -> { entryId: entry }
  async function all(id) {
    if (!usingRedis()) return JSON.parse(JSON.stringify(local()[id] || {}));
    const flat = (await redis(['HGETALL', key(id)])) || [], out = {};
    for (let i = 0; i < flat.length; i += 2) { try { out[flat[i]] = JSON.parse(flat[i + 1]) } catch (e) { } }
    return out;
  }
  async function put(id, entry) {
    if (!usingRedis()) { const m = local(); (m[id] = m[id] || {})[entry.id] = entry; flush(); return }
    await redis(['HSET', key(id), entry.id, JSON.stringify(entry)]);
    await redis(['EXPIRE', key(id), TTL]);
  }
  async function del(id, entryIds) {
    const ids = [].concat(entryIds).filter(Boolean); if (!ids.length) return;
    if (!usingRedis()) { const m = local(); if (m[id]) { ids.forEach(e => delete m[id][e]); flush() } return }
    await redis(['HDEL', key(id), ...ids]);
  }
  return (made[ns] = { all, put, del });
};
