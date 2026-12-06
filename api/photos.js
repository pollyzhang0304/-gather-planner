// Board › Photos (an Instagram-style feed for one gathering)
// POST /api/photos { id, memberId, editKey, adminKey, action, ... }
//   list                                   -> { posts, viewer, storage }   anyone with the link; members-only posts need member/organizer keys
//   upload  { image: 'data:image/jpeg;base64,…', w, h }  -> { photo: { url, w, h } }   members + organizer
//   post    { caption, vis: 'link'|'members', photos: [{ url, w, h }] }                members + organizer
//   like / unlike { post } · comment { post, text } · uncomment { comment } · visibility { post, vis } · delete { post }
// GET  /api/photos?img=<id>/<file>.jpg     local dev only: serves photos saved on this computer
// People on the list = members who answered (memberId + editKey) and the organizer (adminKey).
const crypto = require('crypto');
const { send, query } = require('../lib/http');
const { getEvent } = require('../lib/store');
const store = require('../lib/boardstore')('photos');
const blob = require('../lib/blob');

const MAX_POSTS = 200, MAX_PHOTOS = 6, MAX_COMMENTS = 300, MAX_JPEG = 2.5 * 1024 * 1024;
const rid = n => crypto.randomBytes(n).toString('hex');
const str = (v, n) => String(v ?? '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
const fail = (code, error) => { const e = new Error(error); e.code = code; throw e };

// Photos arrive as base64, bigger than the shared 200 KB body limit, so read the body here (Vercel already parses JSON up to 4.5 MB).
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body) } catch (e) { return {} } }
  return await new Promise(r => { let d = ''; req.on('data', c => { d += c; if (d.length > 4.5e6) req.destroy() }); req.on('end', () => { try { r(JSON.parse(d || '{}')) } catch (e) { r({}) } }); req.on('error', () => r({})) });
}

function actorOf(ev, b) {
  const admin = !!b.adminKey && b.adminKey === ev.adminKey;
  const me = ev.responses && ev.responses[String(b.memberId || '')];
  if (me && me.editKey === b.editKey) return { name: me.name, mid: me.memberId, admin };
  if (admin) return { name: ev.organizerName, mid: 'admin', admin: true };
  return null;
}
const canSee = (p, actor) => p.vis === 'link' || !!actor;
const owns = (x, actor) => !!actor && (actor.admin || x.mid === actor.mid);

function view(entries, actor) {
  const all = Object.values(entries), posts = all.filter(e => e.kind === 'post' && canSee(e, actor)).sort((a, b) => b.at - a.at);
  return posts.map(p => {
    const likes = all.filter(e => e.kind === 'like' && e.post === p.id), cm = all.filter(e => e.kind === 'cmt' && e.post === p.id).sort((a, b) => a.at - b.at);
    return {
      id: p.id, author: p.author, caption: p.caption, vis: p.vis, photos: p.photos, at: p.at,
      mine: !!actor && p.mid === actor.mid, canEdit: owns(p, actor),
      likes: likes.length, liked: !!actor && likes.some(l => l.mid === actor.mid), likedBy: likes.map(l => l.name).slice(0, 20),
      comments: cm.map(c => ({ id: c.id, author: c.author, text: c.text, at: c.at, canDelete: owns(c, actor) || owns(p, actor) }))
    };
  });
}

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {   // local dev photo files
      const buf = blob.mode() === 'local' ? blob.readLocal(String(query(req).img || '')) : null;
      if (!buf) { res.statusCode = 404; return res.end('Not found') }
      res.statusCode = 200; res.setHeader('Content-Type', 'image/jpeg'); res.setHeader('Cache-Control', 'private, max-age=3600'); return res.end(buf);
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
    const b = await readBody(req), id = String(b.id || '').slice(0, 20);
    const ev = await getEvent(id).catch(() => null);
    if (!ev) return send(res, 404, { error: 'Gathering not found.' });
    const actor = actorOf(ev, b), action = String(b.action || '');
    if (action !== 'list' && !actor) return send(res, 403, { error: 'Only people on the gathering list can post, like or comment. Answer the gathering first.' });

    if (action === 'upload') {
      if (blob.mode() === 'none') fail(503, 'Photo storage isn’t set up yet. The site owner needs to connect Vercel Blob.');
      const m = String(b.image || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
      if (!m) fail(400, 'Upload a JPEG photo.');
      const buf = Buffer.from(m[1], 'base64');
      if (buf.length < 100 || buf[0] !== 0xFF || buf[1] !== 0xD8 || buf[2] !== 0xFF) fail(400, 'That file is not a JPEG photo.');
      if (buf.length > MAX_JPEG) fail(413, 'That photo is too large.');
      const w = Math.min(10000, Math.max(1, parseInt(b.w) || 1)), h = Math.min(10000, Math.max(1, parseInt(b.h) || 1));
      const url = await blob.putJpeg(`gather/${id}/${rid(8)}.jpg`, buf);
      return send(res, 200, { photo: { url, w, h } });
    }

    const entries = await store.all(id);
    const post = pid => { const p = entries['post:' + String(pid || '')]; if (!p || !canSee(p, actor)) fail(404, 'That post was deleted.'); return p };

    if (action === 'post') {
      if (Object.values(entries).filter(e => e.kind === 'post').length >= MAX_POSTS) fail(400, 'This board is full.');
      const photos = (Array.isArray(b.photos) ? b.photos : []).slice(0, MAX_PHOTOS + 1);
      if (!photos.length) fail(400, 'Add at least one photo.');
      if (photos.length > MAX_PHOTOS) fail(400, `Up to ${MAX_PHOTOS} photos per post.`);
      const clean = photos.map(p => { if (!p || !blob.isOurs(p.url, id)) fail(400, 'One of the photos did not upload. Try again.'); return { url: String(p.url), w: Math.max(1, parseInt(p.w) || 1), h: Math.max(1, parseInt(p.h) || 1) } });
      const pid = rid(6), e = { id: 'post:' + pid, kind: 'post', pid, author: actor.name, mid: actor.mid, caption: str(b.caption, 500), vis: b.vis === 'members' ? 'members' : 'link', photos: clean, at: Date.now() };
      await store.put(id, e); entries[e.id] = e;
    } else if (action === 'like' || action === 'unlike') {
      const p = post(b.post), key = `like:${p.pid}:${actor.mid}`;
      if (action === 'like') { const e = { id: key, kind: 'like', post: p.pid, mid: actor.mid, name: actor.name }; await store.put(id, e); entries[key] = e }
      else { await store.del(id, key); delete entries[key] }
    } else if (action === 'comment') {
      const p = post(b.post), text = str(b.text, 300);
      if (!text) fail(400, 'Write a comment first.');
      if (Object.values(entries).filter(e => e.kind === 'cmt').length >= MAX_COMMENTS) fail(400, 'Too many comments on this board.');
      const cid = rid(6), e = { id: `cmt:${p.pid}:${cid}`, kind: 'cmt', cid, post: p.pid, author: actor.name, mid: actor.mid, text, at: Date.now() };
      await store.put(id, e); entries[e.id] = e;
    } else if (action === 'uncomment') {
      const c = entries[String(b.comment || '')]; if (!c || c.kind !== 'cmt') fail(404, 'Already deleted.');
      const p = entries['post:' + c.post];
      if (!owns(c, actor) && !(p && owns(p, actor))) fail(403, 'You can’t delete this comment.');
      await store.del(id, c.id); delete entries[c.id];
    } else if (action === 'visibility') {
      const p = post(b.post); if (!owns(p, actor)) fail(403, 'Only ' + p.author + ' or the organizer can change this.');
      const e = { ...p, vis: b.vis === 'members' ? 'members' : 'link' }; await store.put(id, e); entries[e.id] = e;
    } else if (action === 'delete') {
      const p = post(b.post); if (!owns(p, actor)) fail(403, 'Only ' + p.author + ' or the organizer can delete this.');
      const related = Object.values(entries).filter(e => (e.kind === 'like' || e.kind === 'cmt') && e.post === p.pid).map(e => e.id);
      await store.del(id, [p.id, ...related]); [p.id, ...related].forEach(k => delete entries[k]);
      await blob.remove(p.photos.map(x => x.url));
    } else if (action !== 'list') fail(400, 'Unknown action.');

    // Normalize stored posts (stored id is "post:<pid>") and return the fresh feed.
    for (const k in entries) if (entries[k].kind === 'post') entries[k] = { ...entries[k], id: entries[k].pid };
    send(res, 200, { ok: true, posts: view(entries, actor), viewer: actor ? { name: actor.name, admin: actor.admin } : null, storage: blob.mode() });
  } catch (e) {
    if (e.code) return send(res, e.code, { error: e.message });
    console.error(e); send(res, 500, { error: 'Something went wrong. Try again.' });
  }
};
