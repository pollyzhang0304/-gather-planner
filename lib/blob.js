// Photo file storage for the Board's Photos tool.
// - On Vercel: Vercel Blob (needs BLOB_READ_WRITE_TOKEN, added automatically when a Blob store is connected to the project).
//   Called over its HTTP API directly (same requests as the official @vercel/blob 2.x package), so no npm dependency.
// - Local dev without a token: files in .photos-local/, served back by GET /api/photos?img=...
// Photos are stored as "public" blobs with a random suffix in the URL; the API only hands a URL to people allowed to see the post.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TOKEN = process.env.BLOB_READ_WRITE_TOKEN || '';
const API = (process.env.VERCEL_BLOB_API_URL || 'https://vercel.com/api/blob').replace(/\/$/, '');
const API_VERSION = '13';
const DIR = path.join(process.cwd(), '.photos-local');

// 'blob' = Vercel Blob, 'local' = this computer (dev), 'none' = deployed without a token (uploads are refused)
const mode = () => TOKEN ? 'blob' : process.env.VERCEL ? 'none' : 'local';
const storeId = () => TOKEN.split('_')[3] || '';

async function call(pathAndQuery, init) {
  const r = await fetch(API + pathAndQuery, {
    ...init,
    headers: {
      authorization: 'Bearer ' + TOKEN,
      'x-api-version': API_VERSION,
      'x-vercel-blob-store-id': storeId(),
      'x-api-blob-request-id': `${storeId()}:${Date.now()}:${crypto.randomBytes(4).toString('hex')}`,
      'x-api-blob-request-attempt': '0',
      ...init.headers
    }
  });
  const text = await r.text(); let j = {}; try { j = JSON.parse(text) } catch (e) { }
  if (!r.ok) throw new Error('Photo storage error ' + r.status + (j.error && j.error.message ? ': ' + j.error.message : ''));
  return j;
}

// Save a JPEG. pathname like "gather/<eventId>/<name>.jpg". Returns the public URL.
async function putJpeg(pathname, buf) {
  if (mode() === 'blob') {
    const j = await call('/?' + new URLSearchParams({ pathname }), {
      method: 'PUT', body: buf,
      headers: { 'x-vercel-blob-access': 'public', 'x-content-type': 'image/jpeg', 'x-add-random-suffix': '1', 'x-cache-control-max-age': '31536000' }
    });
    if (!j.url) throw new Error('Photo storage did not return a URL.');
    return j.url;
  }
  if (mode() === 'none') throw new Error('Photo storage is not set up yet.');
  const rel = pathname.replace(/^gather\//, '').replace(/\.jpg$/, '') + '-' + crypto.randomBytes(6).toString('hex') + '.jpg';
  const file = path.join(DIR, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf);
  return '/api/photos?img=' + rel;
}

// Best effort: delete stored photos (errors are ignored; a leftover file is harmless).
async function remove(urls) {
  urls = (urls || []).filter(Boolean); if (!urls.length) return;
  try {
    if (mode() === 'blob') { await call('/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ urls }) }); return }
    for (const u of urls) { const rel = localRel(u); if (rel) fs.rmSync(path.join(DIR, rel), { force: true }) }
  } catch (e) { console.error('photo delete failed', e.message) }
}

// "/api/photos?img=<eventId>/<name>.jpg" -> "<eventId>/<name>.jpg" (only our own safe file names)
function localRel(u) { const m = String(u).match(/^\/api\/photos\?img=([a-z0-9]{4,12}\/[a-z0-9]{12,40}-[a-f0-9]{12}\.jpg)$/); return m ? m[1] : null }
function readLocal(rel) { if (!/^[a-z0-9]{4,12}\/[a-z0-9]{12,40}-[a-f0-9]{12}\.jpg$/.test(rel)) return null; try { return fs.readFileSync(path.join(DIR, rel)) } catch (e) { return null } }

// Is this a photo URL we stored for this gathering?
function isOurs(u, eventId) {
  if (mode() === 'blob') {
    try { const x = new URL(u); return x.protocol === 'https:' && x.hostname.endsWith('.public.blob.vercel-storage.com') && x.pathname.startsWith(`/gather/${eventId}/`) && x.pathname.endsWith('.jpg') && !x.search } catch (e) { return false }
  }
  const rel = localRel(u); return !!rel && rel.startsWith(eventId + '/');
}

module.exports = { mode, putJpeg, remove, isOurs, readLocal };
