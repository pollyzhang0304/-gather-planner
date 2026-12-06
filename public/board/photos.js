/* Gather Board module: Photos (Instagram-style feed for this gathering)
   - Members (people on the list) and the organizer can post up to 6 photos with a caption, like and comment.
   - Each post is visible to "Everyone with the link" or "Members only"; the author can change it later.
   - Photos are resized and re-encoded to JPEG in the browser before upload (smaller, and strips GPS/EXIF data).
   - Real gathering: api/photos.js (files in Vercel Blob). Demo board: everything stays in this browser. */
(() => {
  const { esc, ic, icons, ls, toast, api } = Board;
  icons.heart = '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>';
  icons.lock = '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>';
  icons.globe = '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>';
  icons.trash = '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>';
  icons.more = '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>';
  icons.image = '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>';

  const MAX = 6;
  const SIZE = { real: [1600, 0.82], demo: [900, 0.7] };

  /* ======================= style ======================= */
  if (!document.getElementById('ph-style')) document.head.insertAdjacentHTML('beforeend', `<style id="ph-style">
.ph{max-width:600px;margin:0 auto}
.ph-drop{display:flex;align-items:center;gap:16px;width:100%;text-align:left;padding:18px 20px;border:2px dashed rgba(224,122,82,.45);border-radius:24px;background:var(--coral-xs);cursor:pointer;margin-bottom:18px;transition:background .12s,border-color .12s}
.ph-drop:hover,.ph-drop.over{background:var(--coral-s);border-color:var(--coral)}
.ph-drop .big{display:grid;place-items:center;width:52px;height:52px;border-radius:18px;background:#fff;color:var(--coral-d);flex:none}
.ph-drop .big .ic{width:26px;height:26px}
.ph-drop b{display:block;font-size:1.05rem}
.ph-comp{border:2px solid var(--coral)}
.ph-thumbs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:4px 0 14px}
.ph-thumb{position:relative;aspect-ratio:1;border-radius:16px;overflow:hidden;background:var(--soft)}
.ph-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.ph-thumb button{position:absolute;top:6px;right:6px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(42,36,32,.7);color:#fff;cursor:pointer;display:grid;place-items:center}
.ph-thumb button .ic{width:15px;height:15px}
.ph-add{aspect-ratio:1;border-radius:16px;border:1.5px dashed var(--line);background:#fff;cursor:pointer;display:grid;place-items:center;color:var(--muted);font-weight:600;font-size:.88rem}
.ph-add .ic{width:22px;height:22px;display:block;margin:0 auto 4px}
.ph-comp textarea{min-height:76px}
.ph-vis{margin-top:14px}
.ph-vis .seg{display:flex;width:100%}.ph-vis .seg button{flex:1 1 auto;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.ph-vis .seg .ic{width:15px;height:15px}
@media(max-width:420px){.ph-vis .seg button{padding:6px 8px;font-size:.88rem}}
.ph-acts2{display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-top:16px;flex-wrap:wrap}
.ph-post{background:#fff;border:1px solid var(--line);border-radius:26px;margin-bottom:18px;overflow:hidden}
.ph-head{display:flex;align-items:center;gap:10px;padding:12px 14px 12px 16px}
.ph-av{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--coral-s);color:var(--coral-d);font-weight:700;font-size:.85rem;flex:none}
.ph-head .who{flex:1;min-width:0;line-height:1.25}
.ph-head .who b{display:block}
.ph-head .who span{font-size:.8rem;color:var(--muted);display:inline-flex;align-items:center;gap:4px}
.ph-head .who .ic{width:12px;height:12px}
.ph-menu{position:relative}
.ph-menu summary{list-style:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;cursor:pointer;color:var(--muted)}
.ph-menu summary::-webkit-details-marker{display:none}
.ph-menu summary:hover{background:var(--soft)}
.ph-menu>div{position:absolute;right:0;top:42px;z-index:5;background:#fff;border:1px solid var(--line);border-radius:16px;box-shadow:0 10px 30px rgba(42,36,32,.14);padding:6px;min-width:230px}
.ph-menu>div button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:0;background:none;padding:10px 12px;border-radius:10px;cursor:pointer;font-weight:500}
.ph-menu>div button:hover{background:var(--soft)}
.ph-menu>div button.bad{color:var(--red)}
.ph-menu .ic{width:16px;height:16px}
.ph-media{position:relative;background:var(--soft)}
.ph-car{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;height:100%}
.ph-car::-webkit-scrollbar{display:none}
.ph-car img{flex:0 0 100%;width:100%;height:100%;object-fit:cover;scroll-snap-align:center;display:block;user-select:none;-webkit-user-drag:none}
.ph-nav{position:absolute;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.9);cursor:pointer;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.15)}
.ph-nav.l{left:10px}.ph-nav.r{right:10px}.ph-nav[disabled]{display:none}
.ph-count{position:absolute;top:10px;right:10px;background:rgba(42,36,32,.7);color:#fff;font-size:.75rem;font-weight:600;padding:3px 9px;border-radius:99px}
.ph-pop{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;color:#fff}
.ph-pop .ic{width:90px;height:90px;fill:#fff;filter:drop-shadow(0 4px 14px rgba(0,0,0,.3));animation:phPop .8s ease-out forwards}
@keyframes phPop{0%{transform:scale(.3);opacity:0}25%{transform:scale(1.1);opacity:1}70%{opacity:1}100%{transform:scale(1);opacity:0}}
.ph-dots{display:flex;justify-content:center;gap:5px;padding-top:10px}
.ph-dots i{width:6px;height:6px;border-radius:50%;background:var(--line)}.ph-dots i.on{background:var(--coral)}
.ph-body{padding:8px 16px 14px}
.ph-btns{display:flex;align-items:center;gap:4px;margin-left:-8px}
.ph-btn{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border:0;background:none;border-radius:12px;cursor:pointer;color:var(--ink)}
.ph-btn .ic{width:24px;height:24px}
.ph-btn:hover{background:var(--soft)}
.ph-btn[aria-pressed=true]{color:#E0405A}.ph-btn[aria-pressed=true] .ic{fill:#E0405A}
.ph-btn:active .ic{transform:scale(.85)}
.ph-likes{font-weight:600;font-size:.92rem;margin:2px 0 4px}
.ph-cap{margin:0 0 6px;white-space:pre-line;overflow-wrap:anywhere}
.ph-cmts{list-style:none;margin:0;padding:0}
.ph-cmts li{display:flex;align-items:flex-start;gap:6px;font-size:.93rem;margin:3px 0;overflow-wrap:anywhere}
.ph-cmts li p{margin:0;flex:1;white-space:pre-line}
.ph-cmts li button{border:0;background:none;color:var(--muted);cursor:pointer;padding:2px;border-radius:8px;display:grid;place-items:center}
.ph-cmts li button .ic{width:14px;height:14px}
.ph-more{border:0;background:none;padding:0;color:var(--muted);cursor:pointer;font-size:.9rem;margin:2px 0}
.ph-time{font-size:.78rem;color:var(--muted);margin:6px 0 0}
.ph-cform{display:flex;gap:8px;margin-top:10px;border-top:1px solid var(--line);padding-top:10px}
.ph-cform input{min-height:40px;padding:7px 14px;border-radius:999px}
.ph-empty{text-align:center;padding:40px 20px;color:var(--muted)}
.ph-empty .ic{width:40px;height:40px;color:var(--coral);display:block;margin:0 auto 10px}
.ph-prog{font-size:.9rem;color:var(--muted);margin-right:auto}
</style>`);

  /* ======================= helpers ======================= */
  const initials = n => String(n).trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const ago = t => { const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm'; if (s < 86400) return Math.floor(s / 3600) + 'h'; if (s < 7 * 86400) return Math.floor(s / 86400) + 'd'; return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) };
  // Only show images from places we put them.
  const safeSrc = u => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u) || /^\/api\/photos\?img=[a-z0-9]{4,12}\/[a-z0-9-]+\.jpg$/.test(u) || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/gather\/[^?#\s"'<>]+\.jpg$/.test(u) ? u : '';

  // Resize + re-encode to JPEG (also drops EXIF, including GPS location).
  async function compress(file, [max, q]) {
    let src, w, h;
    try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); w = src.width; h = src.height }
    catch (e) {
      src = await new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im) }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error()) }; im.src = u })
        .catch(() => { throw new Error(`Couldn’t read “${file.name}”. Try a JPG or PNG.`) });
      w = src.naturalWidth; h = src.naturalHeight;
    }
    const s = Math.min(1, max / Math.max(w, h)), cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); x.drawImage(src, 0, 0, cw, ch);
    if (src.close) src.close();
    return { url: c.toDataURL('image/jpeg', q), w: cw, h: ch };
  }

  /* ======================= module ======================= */
  Board.add({ id: 'photos', mount(el, ctx) {
    const demo = ctx.demo, people = ctx.people;
    const S = { posts: [], viewer: null, storage: demo ? 'demo' : '', loaded: false, err: '', draft: null, openAll: new Set(), slide: {}, drafts: {}, busy: false, sig: '' };
    const demoKey = 'gather.board.photos.demo', demoMeKey = 'gather.board.photos.demoMe';
    const me = () => demo ? (ls.get(demoMeKey, people[0]) || people[0]) : (S.viewer ? S.viewer.name : ctx.me);
    const member = () => demo || !!S.viewer;
    const nm = n => n === me() ? 'You' : n;
    const creds = () => { const m = ls.get('gather.member', {})[ctx.id] || {}; return { memberId: m.memberId || '', editKey: m.editKey || '', adminKey: ls.get('gather.admin', {})[ctx.id] || '' } };

    /* ---------- data: server, or this browser for the demo ---------- */
    function demoLoad() { try { return JSON.parse(localStorage.getItem(demoKey) || '[]') } catch (e) { return [] } }
    function demoSave(list) { try { localStorage.setItem(demoKey, JSON.stringify(list)); return true } catch (e) { toast('This browser’s demo storage is full. Delete a demo post first.'); return false } }
    function demoView() {
      const m = me();
      return demoLoad().sort((a, b) => b.at - a.at).map(p => ({ ...p, mine: p.author === m, canEdit: p.author === m, likes: p.likedBy.length, liked: p.likedBy.includes(m),
        comments: p.comments.map(c => ({ ...c, canDelete: c.author === m || p.author === m })) }));
    }
    function demoAct(action, x) {
      const list = demoLoad(), m = me(), p = list.find(q => q.id === x.post);
      if (action === 'post') list.push({ id: Math.random().toString(36).slice(2, 10), author: m, caption: x.caption, vis: x.vis, photos: x.photos, at: Date.now(), likedBy: [], comments: [] });
      else if (!p && action !== 'uncomment') throw new Error('That post was deleted.');
      else if (action === 'like') { if (!p.likedBy.includes(m)) p.likedBy.push(m) }
      else if (action === 'unlike') p.likedBy = p.likedBy.filter(n => n !== m);
      else if (action === 'comment') p.comments.push({ id: Math.random().toString(36).slice(2, 10), author: m, text: x.text.trim().slice(0, 300), at: Date.now() });
      else if (action === 'uncomment') list.forEach(q => q.comments = q.comments.filter(c => c.id !== x.comment));
      else if (action === 'visibility') p.vis = x.vis;
      else if (action === 'delete') list.splice(list.indexOf(p), 1);
      if (!demoSave(list)) throw new Error('Demo storage is full.');
    }
    async function call(action, x = {}) {
      if (demo) { if (action !== 'list') demoAct(action, x); S.posts = demoView(); S.loaded = true; return }
      const r = await api('photos', { id: ctx.id, ...creds(), action, ...x });
      S.posts = r.posts; S.viewer = r.viewer; S.storage = r.storage; S.loaded = true;
    }
    async function run(action, x, okMsg) {
      if (S.busy) return false; S.busy = true;
      try { await call(action, x); S.sig = JSON.stringify(S.posts); if (okMsg) toast(okMsg); return true }
      catch (e) { toast(e.message); return false }
      finally { S.busy = false; renderFeed() }
    }

    /* ---------- composer ---------- */
    function vTop() {
      if (demo) return `<div class="sp-who" style="display:flex;align-items:center;gap:8px;margin:0 0 14px;flex-wrap:wrap"><span class="note">Demo · photos stay in this browser · viewing as</span>
        <select data-a="demome" aria-label="Viewing as" style="width:auto;min-height:38px;padding:6px 12px;border-radius:999px">${people.map(p => `<option ${p === me() ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div>`;
      if (!S.loaded) return '';
      if (!member()) return `<div class="banner">You’re seeing photos shared with everyone who has the link. To post, like, comment and see members-only photos, <a href="/#e-${esc(ctx.id)}">answer the gathering</a> first.</div>`;
      if (S.storage === 'none') return `<div class="banner">Photo uploads aren’t set up on this site yet. The site owner needs to connect Vercel Blob.</div>`;
      return '';
    }
    function vComposer() {
      if (!member() || S.storage === 'none' || (!demo && !S.loaded)) return '';
      const D = S.draft;
      if (!D) return `<button class="ph-drop" data-a="pick"><span class="big">${ic('camera')}</span><span><b>Share photos from tonight</b><span class="note">Up to ${MAX} photos per post. You choose who can see them.</span></span></button>`;
      const vis = (v, icn, t) => `<button type="button" data-a="dvis" data-v="${v}" aria-pressed="${D.vis === v}">${ic(icn)} ${t}</button>`;
      return `<section class="box ph-comp" aria-label="New post"><h2>New post</h2>
        <div class="ph-thumbs">${D.photos.map((p, i) => `<div class="ph-thumb"><img src="${esc(p.url)}" alt="Selected photo ${i + 1}"><button data-a="unpick" data-i="${i}" aria-label="Remove photo ${i + 1}" ${D.busy ? 'disabled' : ''}>${ic('x')}</button></div>`).join('')}
          ${D.photos.length < MAX && !D.busy ? `<button class="ph-add" data-a="pick">${ic('plus')}Add</button>` : ''}</div>
        <label class="sr" for="ph-cap">Caption</label><textarea id="ph-cap" maxlength="500" placeholder="Write a caption…" ${D.busy ? 'disabled' : ''}>${esc(D.caption)}</textarea>
        <div class="ph-vis"><span class="lab" style="font-weight:600;font-size:.88rem;display:block;margin-bottom:6px">Who can see this</span>
          <div class="seg" role="group" aria-label="Who can see this">${vis('link', 'globe', 'Everyone with the link')}${vis('members', 'lock', 'Members only')}</div>
          <p class="note" style="margin:6px 0 0">${D.vis === 'link' ? 'Anyone who has this gathering’s link can see it.' : 'Only people on the gathering list can see it.'}</p></div>
        <div class="ph-acts2"><span class="ph-prog" aria-live="polite">${esc(D.progress || '')}</span><button class="btn ghost" data-a="cancel" ${D.busy ? 'disabled' : ''}>Cancel</button>
          <button class="btn primary" data-a="share" ${D.busy || !D.photos.length ? 'disabled' : ''}>${D.busy ? 'Posting…' : 'Share'}</button></div></section>`;
    }

    /* ---------- feed ---------- */
    function vPost(p) {
      const ph = p.photos.map(x => ({ ...x, src: safeSrc(x.url) })).filter(x => x.src);
      if (!ph.length) return '';
      const r = Math.min(1.91, Math.max(0.8, ph[0].w / ph[0].h)), n = ph.length, cur = Math.min(S.slide[p.id] || 0, n - 1);
      const cm = p.comments, showAll = cm.length <= 3 || S.openAll.has(p.id), shown = showAll ? cm : cm.slice(-2);
      const likers = p.likes ? (p.liked ? (p.likes === 1 ? 'Liked by you' : `Liked by you and ${p.likes - 1} other${p.likes > 2 ? 's' : ''}`) : `${p.likes} like${p.likes === 1 ? '' : 's'}`) : '';
      return `<article class="ph-post" id="post-${esc(p.id)}">
        <header class="ph-head"><span class="ph-av" aria-hidden="true">${esc(initials(p.author))}</span>
          <span class="who"><b>${esc(nm(p.author))}</b><span>${ago(p.at)} · ${p.vis === 'members' ? `${ic('lock')} Members only` : `${ic('globe')} Everyone with the link`}</span></span>
          ${p.canEdit ? `<details class="ph-menu"><summary aria-label="Post options">${ic('more')}</summary><div>
            <button data-a="vis" data-v="${esc(p.id)}" data-to="${p.vis === 'members' ? 'link' : 'members'}">${p.vis === 'members' ? `${ic('globe')} Show to everyone with the link` : `${ic('lock')} Make members-only`}</button>
            <button class="bad" data-a="delpost" data-v="${esc(p.id)}">${ic('trash')} Delete post</button></div></details>` : ''}</header>
        <div class="ph-media" style="aspect-ratio:${r.toFixed(3)}">
          <div class="ph-car" data-car="${esc(p.id)}">${ph.map((x, i) => `<img src="${esc(x.src)}" alt="Photo ${i + 1} of ${n} by ${esc(p.author)}" loading="lazy" draggable="false">`).join('')}</div>
          ${n > 1 ? `<button class="ph-nav l" data-a="slide" data-v="${esc(p.id)}" data-d="-1" aria-label="Previous photo" ${cur ? '' : 'disabled'}>${ic('prev')}</button><button class="ph-nav r" data-a="slide" data-v="${esc(p.id)}" data-d="1" aria-label="Next photo" ${cur < n - 1 ? '' : 'disabled'}>${ic('next')}</button><span class="ph-count">${cur + 1}/${n}</span>` : ''}
        </div>
        <div class="ph-body">
          ${n > 1 ? `<div class="ph-dots" aria-hidden="true">${ph.map((x, i) => `<i class="${i === cur ? 'on' : ''}"></i>`).join('')}</div>` : ''}
          ${member() ? `<div class="ph-btns"><button class="ph-btn" data-a="like" data-v="${esc(p.id)}" aria-pressed="${p.liked}" aria-label="${p.liked ? 'Unlike' : 'Like'}">${ic('heart')}</button>
            <button class="ph-btn" data-a="focuscmt" data-v="${esc(p.id)}" aria-label="Comment">${ic('chat')}</button></div>` : ''}
          ${likers ? `<p class="ph-likes">${esc(likers)}</p>` : ''}
          ${p.caption ? `<p class="ph-cap"><b>${esc(nm(p.author))}</b> ${esc(p.caption)}</p>` : ''}
          ${!showAll ? `<button class="ph-more" data-a="allcmt" data-v="${esc(p.id)}">View all ${cm.length} comments</button>` : ''}
          ${shown.length ? `<ul class="ph-cmts">${shown.map(c => `<li><p><b>${esc(nm(c.author))}</b> ${esc(c.text)}</p>${c.canDelete ? `<button data-a="delcmt" data-v="${esc(c.id)}" aria-label="Delete comment">${ic('x')}</button>` : ''}</li>`).join('')}</ul>` : ''}
          <p class="ph-time">${new Date(p.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
          ${member() ? `<form class="ph-cform" data-a="cform" data-v="${esc(p.id)}"><label class="sr" for="c-${esc(p.id)}">Add a comment</label><input id="c-${esc(p.id)}" type="text" maxlength="300" placeholder="Add a comment…" autocomplete="off" value="${esc(S.drafts[p.id] || '')}"><button class="btn text sm" type="submit">Post</button></form>` : ''}
        </div></article>`;
    }
    function vFeed() {
      if (!S.loaded) return S.err ? `<div class="banner bad">${esc(S.err)} <button class="btn text sm" data-a="retry">Try again</button></div>` : '<div class="spin" aria-hidden="true"></div>';
      const posts = S.posts.map(vPost).join('');
      return posts || `<div class="box ph-empty">${ic('image')}<b>No photos yet</b><p style="margin:4px 0 0">${member() ? 'Be the first to share one from tonight.' : 'Photos shared with everyone will show up here.'}</p></div>`;
    }

    function renderTop() { const h = el.querySelector('#ph-top'); if (h) h.innerHTML = vTop() + vComposer() }
    function renderFeed() {
      const h = el.querySelector('#ph-feed'); if (!h) return;
      const f = document.activeElement, fk = f && h.contains(f) ? [f.dataset.a || '', f.dataset.v || '', f.id || ''].join('|') : null;
      h.innerHTML = vFeed();
      h.querySelectorAll('.ph-car').forEach(c => { const i = S.slide[c.dataset.car] || 0; if (i) c.scrollLeft = i * c.clientWidth });
      if (fk) { const [a, v, id] = fk.split('|'); const t = id ? h.querySelector('#' + CSS.escape(id)) : [...h.querySelectorAll('[data-a]')].find(x => x.dataset.a === a && (x.dataset.v || '') === v); if (t) t.focus() }
    }
    function render() { el.innerHTML = `<div class="ph"><input type="file" id="ph-file" accept="image/*" multiple class="sr" tabindex="-1" aria-hidden="true"><div id="ph-top"></div><div id="ph-feed"></div></div>`; renderTop(); renderFeed() }

    /* ---------- actions ---------- */
    async function addFiles(files) {
      const D = S.draft || (S.draft = { photos: [], caption: '', vis: 'link', busy: false, progress: '' });
      const imgs = [...files].filter(f => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp|gif)$/i.test(f.name));
      if (!imgs.length) { toast('Choose a photo.'); if (!D.photos.length) S.draft = null; renderTop(); return }
      const room = MAX - D.photos.length; if (imgs.length > room) toast(`Up to ${MAX} photos per post. Added the first ${room}.`);
      D.busy = true; D.progress = 'Preparing photos…'; renderTop();
      for (const f of imgs.slice(0, room)) {
        if (f.size > 40 * 1024 * 1024) { toast(`“${f.name}” is too large.`); continue }
        try { D.photos.push(await compress(f, demo ? SIZE.demo : SIZE.real)) } catch (e) { toast(e.message) }
      }
      D.busy = false; D.progress = ''; if (!D.photos.length) S.draft = null; renderTop();
    }
    async function share() {
      const D = S.draft; if (!D || D.busy || !D.photos.length) return;
      D.caption = (el.querySelector('#ph-cap') || {}).value || D.caption;
      D.busy = true; renderTop();
      try {
        const up = [];
        for (let i = 0; i < D.photos.length; i++) {
          D.progress = `Uploading ${i + 1} of ${D.photos.length}…`; const pr = el.querySelector('.ph-prog'); if (pr) pr.textContent = D.progress;
          if (demo) up.push(D.photos[i]);
          else up.push((await api('photos', { id: ctx.id, ...creds(), action: 'upload', image: D.photos[i].url, w: D.photos[i].w, h: D.photos[i].h })).photo);
        }
        D.progress = 'Posting…';
        await call('post', { caption: D.caption.trim().slice(0, 500), vis: D.vis, photos: up });
        S.draft = null; S.sig = JSON.stringify(S.posts); toast('Posted'); renderTop(); renderFeed();
        el.querySelector('.ph-post')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (e) { D.busy = false; D.progress = ''; toast(e.message); renderTop() }
    }
    function pop(pid) { const m = el.querySelector(`#post-${CSS.escape(pid)} .ph-media`); if (!m) return; const d = document.createElement('div'); d.className = 'ph-pop'; d.innerHTML = ic('heart'); m.appendChild(d); setTimeout(() => d.remove(), 850) }

    async function onClick(e) {
      const t = e.target.closest('[data-a]'); if (!t || !el.contains(t) || t.tagName === 'FORM' || t.tagName === 'SELECT') return;
      const a = t.dataset.a, v = t.dataset.v;
      if (a === 'pick') { e.preventDefault(); el.querySelector('#ph-file')?.click() }
      else if (a === 'unpick') { S.draft.caption = el.querySelector('#ph-cap')?.value ?? S.draft.caption; S.draft.photos.splice(+t.dataset.i, 1); if (!S.draft.photos.length && !S.draft.caption) S.draft = null; renderTop() }
      else if (a === 'dvis') { S.draft.caption = el.querySelector('#ph-cap')?.value ?? S.draft.caption; S.draft.vis = v; renderTop(); el.querySelector(`[data-a="dvis"][data-v="${v}"]`)?.focus() }
      else if (a === 'cancel') { S.draft = null; renderTop() }
      else if (a === 'share') share();
      else if (a === 'like') { const p = S.posts.find(x => x.id === v); if (p) { const was = p.liked; if (await run(was ? 'unlike' : 'like', { post: v }) && !was) pop(v) } }
      else if (a === 'focuscmt') el.querySelector('#c-' + CSS.escape(v))?.focus();
      else if (a === 'allcmt') { S.openAll.add(v); renderFeed() }
      else if (a === 'delcmt') { if (confirm('Delete this comment?')) run('uncomment', { comment: v }, 'Comment deleted') }
      else if (a === 'vis') { t.closest('details').open = false; run('visibility', { post: v, vis: t.dataset.to }, t.dataset.to === 'members' ? 'Now only members can see it' : 'Now everyone with the link can see it') }
      else if (a === 'delpost') { t.closest('details').open = false; if (confirm('Delete this post and its photos?')) run('delete', { post: v }, 'Post deleted') }
      else if (a === 'slide') { const c = el.querySelector(`[data-car="${CSS.escape(v)}"]`); if (c) c.scrollBy({ left: (+t.dataset.d) * c.clientWidth, behavior: 'smooth' }) }
      else if (a === 'retry') start();
    }
    function onDbl(e) {
      const c = e.target.closest('.ph-car'); if (!c || !member()) return;
      const p = S.posts.find(x => x.id === c.dataset.car); if (!p) return;
      if (p.liked) pop(p.id); else run('like', { post: p.id }).then(ok => ok && pop(p.id));
    }
    // Carousel position: keep the counter, dots and arrows in sync while swiping.
    let scrollT = null;
    function onScroll(e) {
      const c = e.target; if (!c.classList || !c.classList.contains('ph-car')) return;
      clearTimeout(scrollT); scrollT = setTimeout(() => {
        const pid = c.dataset.car, i = Math.round(c.scrollLeft / c.clientWidth), post = c.closest('.ph-post'), n = c.children.length; S.slide[pid] = i;
        post.querySelectorAll('.ph-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
        const cnt = post.querySelector('.ph-count'); if (cnt) cnt.textContent = `${i + 1}/${n}`;
        const l = post.querySelector('.ph-nav.l'), r = post.querySelector('.ph-nav.r'); if (l) l.disabled = i === 0; if (r) r.disabled = i >= n - 1;
      }, 60);
    }
    function onInput(e) {
      const t = e.target;
      if (t.id === 'ph-cap' && S.draft) S.draft.caption = t.value;
      else if (t.id && t.id.startsWith('c-')) S.drafts[t.id.slice(2)] = t.value;
    }
    function onChange(e) {
      const t = e.target;
      if (t.id === 'ph-file') { const fs = t.files; if (S.draft) S.draft.caption = el.querySelector('#ph-cap')?.value ?? S.draft.caption; addFiles(fs); t.value = '' }
      else if (t.dataset.a === 'demome') { ls.set(demoMeKey, t.value); S.draft = null; S.posts = demoView(); render(); toast('Now viewing as ' + t.value) }
    }
    async function onSubmit(e) {
      const f = e.target; if (!f.matches('[data-a="cform"]')) return; e.preventDefault();
      const pid = f.dataset.v, inp = f.querySelector('input'), text = inp.value.trim(); if (!text) return;
      if (await run('comment', { post: pid, text })) { S.drafts[pid] = ''; const i = el.querySelector('#c-' + CSS.escape(pid)); if (i) { i.value = ''; i.focus() } }
    }
    function onDrag(e) {
      const z = e.target.closest && e.target.closest('.ph-drop, .ph-comp'); if (!z || !member()) return;
      e.preventDefault();
      if (e.type === 'dragover') z.classList.add('over'); else z.classList.remove('over');
      if (e.type === 'drop' && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    }

    // Other people's posts, likes and comments come in every 10 s. Never re-render under someone who is typing.
    let timer = null;
    async function poll() {
      if (demo || document.visibilityState !== 'visible' || S.busy) return;
      const f = document.activeElement; if (f && el.querySelector('#ph-feed')?.contains(f) && f.tagName === 'INPUT') return;
      try { const was = S.viewer; await call('list'); const s = JSON.stringify(S.posts); if (s !== S.sig) { S.sig = s; renderFeed() } if (!was !== !S.viewer) renderTop() } catch (e) { }
    }
    async function start() {
      S.err = ''; S.loaded = false; renderFeed();
      try { await call('list'); S.sig = JSON.stringify(S.posts) } catch (e) { S.err = e.message }
      renderTop(); renderFeed();
    }

    render(); start();
    if (!demo) timer = setInterval(poll, 10000);
    const evs = [['click', onClick], ['dblclick', onDbl], ['input', onInput], ['change', onChange], ['submit', onSubmit], ['dragover', onDrag], ['dragleave', onDrag], ['drop', onDrag]];
    evs.forEach(([k, f]) => el.addEventListener(k, f)); el.addEventListener('scroll', onScroll, true);
    return () => { clearInterval(timer); evs.forEach(([k, f]) => el.removeEventListener(k, f)); el.removeEventListener('scroll', onScroll, true) };
  } });
})();
