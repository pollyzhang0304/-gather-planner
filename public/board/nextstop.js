/* Gather Board module: Next stop
   "Dinner's done, now what?" Random after-dinner ideas that are common in the US.
   No backend, no API key: "Find nearby" is a plain Google Maps search link (Maps URLs: free, no key) for the gathering's area.
   To add ideas, append to IDEAS. Fields:
     e emoji · name · desc · vibe chill|lively|active · cost per person 0 free, 1 under $20, 2 $20–40, 3 $40+ · mins typical length
     where in|out|home · late usually open past 11 PM · book usually needs a booking · q Maps search words (leave out for ideas at home) */
(() => {
  const { esc, ic, icons, toast, copy, pick } = Board;
  icons.map = '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>';
  icons.bookmark = '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>';
  icons.copy = '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>';
  icons.moon = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';
  icons.ban = '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>';
  icons.home = '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>';
  icons.cal = '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>';

  /* ======================= content ======================= */
  const IDEAS = [
    // chill
    { id: 'dessert', e: '🍰', name: 'Dessert spot', desc: 'Cake, crepes or churros. There is always room for dessert.', vibe: 'chill', cost: 1, mins: 45, where: 'in', q: 'dessert' },
    { id: 'icecream', e: '🍦', name: 'Ice cream run', desc: 'Grab a cone and walk it off.', vibe: 'chill', cost: 1, mins: 30, where: 'out', q: 'ice cream' },
    { id: 'boba', e: '🧋', name: 'Bubble tea', desc: 'Boba and a table to keep the conversation going.', vibe: 'chill', cost: 1, mins: 45, where: 'in', q: 'bubble tea' },
    { id: 'cafe', e: '☕', name: 'Late-night café', desc: 'Coffee or tea somewhere cozy and quiet.', vibe: 'chill', cost: 1, mins: 60, where: 'in', q: 'cafe open late' },
    { id: 'winebar', e: '🍷', name: 'Wine bar', desc: 'Split a bottle and a cheese board.', vibe: 'chill', cost: 2, mins: 75, where: 'in', late: true, q: 'wine bar' },
    { id: 'speakeasy', e: '🥃', name: 'Speakeasy cocktails', desc: 'Find the hidden door, order something fancy.', vibe: 'chill', cost: 3, mins: 90, where: 'in', late: true, q: 'speakeasy cocktail bar' },
    { id: 'walk', e: '🌙', name: 'Night walk', desc: 'Walk off dinner through a park or along the water.', vibe: 'chill', cost: 0, mins: 45, where: 'out', q: 'park' },
    { id: 'view', e: '🌃', name: 'City view lookout', desc: 'Find a lookout and take the group photo of the night.', vibe: 'chill', cost: 0, mins: 45, where: 'out', q: 'scenic viewpoint' },
    { id: 'books', e: '📚', name: 'Bookstore browse', desc: 'Wander the shelves and recommend each other a book.', vibe: 'chill', cost: 0, mins: 45, where: 'in', q: 'bookstore' },
    { id: 'boardcafe', e: '🎲', name: 'Board game café', desc: 'Grab a table and a stack of games.', vibe: 'chill', cost: 1, mins: 120, where: 'in', q: 'board game cafe' },
    { id: 'diner', e: '🥞', name: 'Late-night diner', desc: 'Milkshakes and fries at a classic diner.', vibe: 'chill', cost: 1, mins: 60, where: 'in', late: true, q: 'diner open late' },
    { id: 'movie', e: '🎬', name: 'Catch a movie', desc: 'See whatever is playing next at the closest theater.', vibe: 'chill', cost: 2, mins: 150, where: 'in', q: 'movie theater' },
    { id: 'movienight', e: '🍿', name: 'Movie night at someone’s place', desc: 'Pick a host, grab snacks, vote on the movie.', vibe: 'chill', cost: 0, mins: 150, where: 'home', late: true },
    { id: 'gamenight', e: '🃏', name: 'Game night at home', desc: 'Cards, board games or a party video game at someone’s place.', vibe: 'chill', cost: 0, mins: 120, where: 'home', late: true },
    { id: 'snackrun', e: '🛒', name: 'Snack run + hangout', desc: 'Raid a corner store, then hang out at someone’s place.', vibe: 'chill', cost: 1, mins: 90, where: 'home', late: true, q: 'convenience store' },
    { id: 'photobooth', e: '📸', name: 'Photo booth hunt', desc: 'Find a photo booth and get a strip for everyone.', vibe: 'chill', cost: 1, mins: 30, where: 'in', q: 'photo booth' },
    // lively
    { id: 'karaoke', e: '🎤', name: 'Karaoke', desc: 'Book a private room and belt it out.', vibe: 'lively', cost: 2, mins: 120, where: 'in', late: true, book: true, q: 'karaoke' },
    { id: 'barhop', e: '🍻', name: 'Bar hopping', desc: 'Three bars, one drink each. The group picks the next stop.', vibe: 'lively', cost: 2, mins: 150, where: 'in', late: true, q: 'bars' },
    { id: 'trivia', e: '🧠', name: 'Trivia night', desc: 'Form a team at a bar trivia night. Check which nights they run.', vibe: 'lively', cost: 1, mins: 120, where: 'in', q: 'bar trivia night' },
    { id: 'comedy', e: '😂', name: 'Comedy show', desc: 'Stand-up or an open mic at a comedy club.', vibe: 'lively', cost: 2, mins: 90, where: 'in', late: true, book: true, q: 'comedy club' },
    { id: 'livemusic', e: '🎷', name: 'Live music', desc: 'Find a jazz bar or a local band playing tonight.', vibe: 'lively', cost: 2, mins: 90, where: 'in', late: true, q: 'live music bar' },
    { id: 'dance', e: '💃', name: 'Go dancing', desc: 'Hit a club, a salsa night or a silent disco.', vibe: 'lively', cost: 2, mins: 150, where: 'in', late: true, q: 'dance club' },
    { id: 'barcade', e: '🕹️', name: 'Arcade bar', desc: 'Old-school arcade games and drinks.', vibe: 'lively', cost: 1, mins: 90, where: 'in', late: true, q: 'arcade bar' },
    { id: 'dive', e: '🎱', name: 'Dive bar + pool table', desc: 'Cheap drinks, a pool table and a jukebox.', vibe: 'lively', cost: 1, mins: 90, where: 'in', late: true, q: 'dive bar pool table' },
    { id: 'sportsbar', e: '🏈', name: 'Sports bar', desc: 'Find a game on TV and pick a team to cheer for.', vibe: 'lively', cost: 1, mins: 90, where: 'in', late: true, q: 'sports bar' },
    { id: 'brewery', e: '🍺', name: 'Brewery taproom', desc: 'Share a flight of local beers.', vibe: 'lively', cost: 2, mins: 75, where: 'in', q: 'brewery taproom' },
    { id: 'piano', e: '🎹', name: 'Piano bar', desc: 'Request songs and sing along with the whole bar.', vibe: 'lively', cost: 2, mins: 90, where: 'in', late: true, q: 'piano bar' },
    { id: 'rooftop', e: '🏙️', name: 'Rooftop bar', desc: 'Drinks with a skyline view.', vibe: 'lively', cost: 3, mins: 75, where: 'out', late: true, q: 'rooftop bar' },
    // active
    { id: 'bowling', e: '🎳', name: 'Bowling', desc: 'Grab a lane. Loser buys the next round of fries.', vibe: 'active', cost: 2, mins: 90, where: 'in', late: true, q: 'bowling alley' },
    { id: 'minigolf', e: '⛳', name: 'Mini golf', desc: 'Bonus points if it is glow-in-the-dark.', vibe: 'active', cost: 1, mins: 60, where: 'in', q: 'mini golf' },
    { id: 'pingpong', e: '🏓', name: 'Ping pong bar', desc: 'Rent a table and run a quick tournament.', vibe: 'active', cost: 2, mins: 60, where: 'in', late: true, q: 'ping pong bar' },
    { id: 'axe', e: '🪓', name: 'Axe throwing', desc: 'Surprisingly easy and very satisfying.', vibe: 'active', cost: 2, mins: 75, where: 'in', book: true, q: 'axe throwing' },
    { id: 'darts', e: '🎯', name: 'Darts', desc: 'Find a bar with dartboards and play a few rounds.', vibe: 'active', cost: 1, mins: 60, where: 'in', late: true, q: 'darts bar' },
    { id: 'skating', e: '⛸️', name: 'Ice or roller skating', desc: 'Hold hands, fall down, laugh about it.', vibe: 'active', cost: 2, mins: 90, where: 'in', q: 'skating rink' },
    { id: 'climb', e: '🧗', name: 'Climbing gym', desc: 'Bouldering after dinner. Many gyms are open late on weekdays.', vibe: 'active', cost: 2, mins: 90, where: 'in', q: 'climbing gym' },
    { id: 'batting', e: '⚾', name: 'Batting cages', desc: 'Take a few rounds of pitches each.', vibe: 'active', cost: 1, mins: 45, where: 'out', q: 'batting cages' },
    { id: 'karts', e: '🏎️', name: 'Go-karts', desc: 'Indoor karting. Last place buys dessert.', vibe: 'active', cost: 3, mins: 60, where: 'in', book: true, q: 'indoor go karts' },
    { id: 'escape', e: '🔐', name: 'Escape room', desc: 'Sixty minutes to solve your way out together.', vibe: 'active', cost: 3, mins: 75, where: 'in', book: true, q: 'escape room' },
    { id: 'bike', e: '🚲', name: 'Night bike ride', desc: 'Grab bike-share bikes and ride somewhere scenic.', vibe: 'active', cost: 1, mins: 60, where: 'out', q: 'bike share station' },
    { id: 'vr', e: '🥽', name: 'VR arcade', desc: 'Team up in virtual reality games.', vibe: 'active', cost: 2, mins: 60, where: 'in', book: true, q: 'VR arcade' }
  ];
  const VIBE = { chill: 'Chill', lively: 'Lively', active: 'Active' };
  const COST = ['Free', 'Under $20', '$20–40', '$40+'];   // per person, same tiers as the gathering budget
  const WHERE = { in: 'Indoors', out: 'Outdoors', home: 'At someone’s place' };
  const lenText = m => m < 60 ? `~${m} min` : `~${+(m / 60).toFixed(1)} hr`;

  /* ======================= style ======================= */
  if (!document.getElementById('ns-style')) document.head.insertAdjacentHTML('beforeend', `<style id="ns-style">
.ns{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:20px;align-items:start}
@media(max-width:860px){.ns{grid-template-columns:1fr}.ns>div:last-child{order:-1}}
.ns-ctx{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
.ns-f{margin:0 0 14px}
.ns-f>span{display:block;font-size:.82rem;font-weight:600;color:var(--muted);margin-bottom:6px}
.ns-f .chips{gap:6px}
.ns-f .chip{min-height:36px;padding:5px 12px;font-size:.9rem}
.ns-count{font-size:.9rem;color:var(--muted);margin:4px 0 0}
.ns-count button{border:0;background:none;padding:0;color:var(--coral-d);font-weight:600;cursor:pointer;text-decoration:underline}
.ns-stage{position:relative;overflow:hidden;border-radius:30px;background:var(--coral-xs);border:1px solid rgba(224,122,82,.25);padding:clamp(22px,4vw,34px);min-height:360px;display:flex;flex-direction:column;align-items:center;text-align:center}
.ns-stage::before,.ns-stage::after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.55)}
.ns-stage::before{width:150px;height:150px;left:-50px;bottom:-60px}.ns-stage::after{width:110px;height:110px;right:-30px;top:-30px}
.ns-stage>*{position:relative;z-index:1}
.ns-emoji{display:grid;place-items:center;width:104px;height:104px;border-radius:50%;background:#fff;border:1px solid var(--line);font-size:52px;line-height:1;margin:6px 0 16px;box-shadow:0 6px 20px rgba(42,36,32,.08)}
.ns-stage.spinning .ns-emoji{animation:nsBob .18s ease-in-out infinite alternate}
@keyframes nsBob{to{transform:translateY(-4px) rotate(-6deg)}}
.ns-stage.landed .ns-emoji{animation:nsLand .5s var(--pop)}
@keyframes nsLand{0%{transform:scale(.6)}100%{transform:scale(1)}}
.ns-name{font-size:clamp(26px,4vw,34px);margin:0 0 6px}
.ns-stage.spinning .ns-name{color:var(--muted)}
.ns-desc{color:var(--muted);max-width:40ch;margin:0 auto 14px}
.ns-tags{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-bottom:18px}
.ns-tags .tag{background:#fff}
.ns-acts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:auto}
.ns-acts .btn.ghost{background:#fff}
.ns-acts .btn[aria-pressed=true]{background:var(--ink);color:#fff;border-color:var(--ink)}
.ns-spin{width:100%;min-height:58px;font-size:1.1rem;margin:14px 0 18px}
.ns-spin .ic{width:20px;height:20px}
.ns-list{list-style:none;margin:10px 0 0;padding:0}
.ns-list li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}
.ns-list li:first-child{border-top:0}
.ns-list .em{font-size:24px;width:40px;height:40px;display:grid;place-items:center;border-radius:14px;background:var(--soft)}
.ns-list b{display:block;line-height:1.3}
.ns-list .note{display:block}
.ns-list a{color:var(--coral-d);font-weight:600;font-size:.88rem}
.ns-iconbtn{width:38px;height:38px;border-radius:12px;border:1px solid var(--line);background:#fff;cursor:pointer;color:var(--muted);display:grid;place-items:center}
.ns-iconbtn .ic{width:16px;height:16px}
.ns-all summary{cursor:pointer;font-weight:600;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px}
.ns-all summary::-webkit-details-marker{display:none}
.ns-all summary .ic{transition:transform .2s;color:var(--muted)}
.ns-all[open] summary .ic{transform:rotate(180deg)}
.ns-pickrow{width:100%;text-align:left;border:0;background:none;cursor:pointer;padding:0;display:contents}
</style>`);

  /* ======================= module ======================= */
  let kept = null; // survives tab switches
  Board.add({ id: 'nextstop', mount(el, ctx) {
    const ev = ctx.event, fin = ev && ev.final;
    const area = ev ? (ev.area || '') : '';
    const meal = !ev || !ev.act || ev.act === 'meal';   // newer Gather has other kinds (coffee, drinks, movie…); older gatherings have no act
    if (!kept) {
      // sensible defaults from the gathering: its budget, and "open late" when dinner ends at 9:30 PM or later
      const bud = ev ? ({ '$': 1, '$$': 2 }[ev.budget] ?? 3) : 3;
      const endMin = fin && fin.end ? (+fin.end.slice(0, 2)) * 60 + (+fin.end.slice(3, 5)) : 0;
      kept = { f: { vibe: 'any', cost: bud, len: 0, where: 'any', late: endMin >= 21 * 60 + 30 || (endMin > 0 && endMin < 4 * 60), nobook: false }, cur: null, saved: [], skip: [], spinning: false, landed: false };
    }
    const S = kept;
    let timer = null;

    const fmtT = t => { let [h, m] = t.split(':').map(Number); const ap = h >= 12 && h < 24 ? 'PM' : 'AM'; h = h % 12 || 12; return h + (m ? ':' + String(m).padStart(2, '0') : '') + ' ' + ap };
    const match = o => (S.f.vibe === 'any' || o.vibe === S.f.vibe) && o.cost <= S.f.cost && (!S.f.len || o.mins <= S.f.len)
      && (S.f.where === 'any' || o.where === S.f.where) && (!S.f.late || o.late) && (!S.f.nobook || !o.book);
    const pool = () => IDEAS.filter(o => match(o) && !S.skip.includes(o.id));
    const byId = id => IDEAS.find(o => o.id === id);
    const mapsUrl = o => o.q ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.q + (area ? ' near ' + area : ' near me')) : '';

    const seg = (key, opts, label) => `<div class="ns-f"><span>${label}</span><div class="chips" role="group" aria-label="${esc(label)}">${opts.map(([v, t]) => `<button class="chip" data-a="f" data-k="${key}" data-v="${v}" aria-pressed="${String(S.f[key]) === String(v)}">${t}</button>`).join('')}</div></div>`;
    const tog = (key, icon, t) => `<button class="chip" data-a="t" data-k="${key}" aria-pressed="${!!S.f[key]}">${ic(icon)} ${t}</button>`;
    const tags = o => `<span class="tag">${esc(VIBE[o.vibe])}</span><span class="tag">${COST[o.cost]}</span><span class="tag">${ic('clock')} ${lenText(o.mins)}</span><span class="tag">${o.where === 'home' ? ic('home') : ''}${esc(WHERE[o.where])}</span>${o.late ? `<span class="tag">${ic('moon')} Open late</span>` : ''}${o.book ? `<span class="tag">${ic('cal')} Book ahead</span>` : ''}`;

    function vFilters() {
      const n = pool().length;
      return `<section class="box" style="margin:0">
        <h2>${ic('compass')} ${meal ? 'Dinner’s done. Now what?' : 'What’s next after this?'}</h2>
        ${ev ? `<div class="ns-ctx">${area ? `<span class="tag">${ic('map')} ${esc(area)}</span>` : ''}${fin && fin.end ? `<span class="tag">${ic('clock')} ${meal ? 'Dinner ends' : 'Ends'} ${esc(fmtT(fin.end))}</span>` : ''}${fin && fin.restaurant ? `<span class="tag">${esc(fin.restaurant.name)}</span>` : ''}</div>` : '<p class="note">Set the mood, then spin.</p>'}
        ${seg('vibe', [['any', 'Any'], ['chill', 'Chill'], ['lively', 'Lively'], ['active', 'Active']], 'Vibe')}
        ${seg('cost', [[0, 'Free'], [1, 'Under $20'], [2, 'Under $40'], [3, 'Any']], 'Budget per person')}
        ${seg('len', [[60, 'About an hour'], [120, 'A couple hours'], [0, 'Any length']], 'How long')}
        ${seg('where', [['any', 'Anywhere'], ['in', 'Indoors'], ['out', 'Outdoors'], ['home', 'Someone’s place']], 'Where')}
        <div class="ns-f"><span>Must be</span><div class="chips">${tog('late', 'moon', 'Open late')}${tog('nobook', 'ban', 'No booking')}</div></div>
        <p class="ns-count" aria-live="polite">${n} idea${n === 1 ? '' : 's'} match${S.skip.length ? ` · ${S.skip.length} skipped <button data-a="unskip">bring back</button>` : ''}</p>
      </section>`;
    }

    function vStage() {
      const o = S.cur && byId(S.cur), n = pool().length;
      const stage = !o ? `<div class="ns-stage"><div class="ns-emoji" aria-hidden="true">🎲</div><h2 class="ns-name">Where to next?</h2><p class="ns-desc">Spin for a random after-dinner idea that fits your group.</p></div>`
        : `<div class="ns-stage ${S.spinning ? 'spinning' : S.landed ? 'landed' : ''}" aria-live="polite" aria-busy="${S.spinning}">
            <div class="ns-emoji" aria-hidden="true">${o.e}</div><h2 class="ns-name">${esc(o.name)}</h2>
            ${S.spinning ? '<p class="ns-desc">…</p>' : `<p class="ns-desc">${esc(o.desc)}</p><div class="ns-tags">${tags(o)}</div>
            <div class="ns-acts">${o.q ? `<a class="btn primary sm" href="${esc(mapsUrl(o))}" target="_blank" rel="noopener">${ic('map')} Find nearby</a>` : ''}
              <button class="btn ghost sm" data-a="save" aria-pressed="${S.saved.includes(o.id)}">${ic('bookmark')} ${S.saved.includes(o.id) ? 'Saved' : 'Save'}</button>
              <button class="btn text sm" data-a="skip">${ic('ban')} Not tonight</button></div>`}
          </div>`;
      return `${stage}<button class="btn primary ns-spin" data-a="spin" ${S.spinning || !n ? 'disabled' : ''}>${ic('dice')} ${!n ? 'No ideas match. Loosen a filter.' : o ? 'Spin again' : 'Spin'}</button>
        ${vSaved()}${vAll()}`;
    }

    function vSaved() {
      if (!S.saved.length) return '';
      return `<section class="box"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">${ic('bookmark')} Shortlist</h2>
        <button class="btn ghost sm" data-a="share">${ic('copy')} Copy for group chat</button></div>
        ${S.shareText ? `<label class="sr" for="ns-share">Text to copy</label><textarea id="ns-share" class="ns-share" readonly rows="5" style="margin-top:12px;font-size:14px">${esc(S.shareText)}</textarea>` : ''}
        <ul class="ns-list">${S.saved.map(id => { const o = byId(id); return `<li><span class="em" aria-hidden="true">${o.e}</span><span><b>${esc(o.name)}</b><span class="note">${esc(VIBE[o.vibe])} · ${COST[o.cost]} · ${lenText(o.mins)}${o.q ? ` · <a href="${esc(mapsUrl(o))}" target="_blank" rel="noopener">Find nearby</a>` : ''}</span></span>
          <button class="ns-iconbtn" data-a="unsave" data-v="${o.id}" aria-label="Remove ${esc(o.name)} from shortlist">${ic('x')}</button></li>` }).join('')}</ul></section>`;
    }

    function vAll() {
      const list = pool();
      if (!list.length) return '';
      return `<details class="box ns-all" ${S.allOpen ? 'open' : ''}><summary>Browse all ${list.length} matching ideas ${ic('down')}</summary>
        <ul class="ns-list">${list.map(o => `<li><span class="em" aria-hidden="true">${o.e}</span><span><b>${esc(o.name)}</b><span class="note">${esc(o.desc)}</span></span>
          <button class="btn ghost sm" data-a="show" data-v="${o.id}">Show</button></li>`).join('')}</ul></details>`;
    }

    function render() {
      const f = document.activeElement, fk = f && el.contains(f) ? [f.dataset.a, f.dataset.k || '', f.dataset.v || ''].join('|') : null;
      el.innerHTML = `<div class="ns"><div>${vFilters()}</div><div>${vStage()}</div></div>`;
      if (fk) { const [a, k, v] = fk.split('|'); const t = [...el.querySelectorAll('[data-a]')].find(x => x.dataset.a === a && (x.dataset.k || '') === k && (x.dataset.v || '') === v); if (t && !t.disabled) t.focus() }
    }

    function spin() {
      const list = pool(); if (!list.length || S.spinning) return;
      const choices = list.length > 1 ? list.filter(o => o.id !== S.cur) : list, final = pick(choices);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || list.length === 1) { S.cur = final.id; S.landed = true; render(); return }
      S.spinning = true; S.landed = false; let delay = 45, last = S.cur;
      const step = () => {
        if (delay > 240) { S.spinning = false; S.landed = true; S.cur = final.id; render(); el.querySelector('[data-a=spin]')?.focus(); return }
        let o; do { o = pick(list) } while (list.length > 2 && o.id === last); last = o.id; S.cur = o.id;
        if (!el.querySelector('.ns-stage.spinning')) render();
        else { el.querySelector('.ns-emoji').textContent = o.e; el.querySelector('.ns-name').textContent = o.name }
        delay *= 1.17; timer = setTimeout(step, delay);
      };
      step();
    }

    async function share() {
      const lines = S.saved.map((id, i) => { const o = byId(id); return `${i + 1}. ${o.e} ${o.name}: ${o.desc}${o.q ? '\n   ' + mapsUrl(o) : ''}` });
      const text = `${meal ? 'After-dinner ideas' : 'Next-stop ideas'}${ctx.demo ? '' : ' for ' + ctx.title}:\n${lines.join('\n')}\nWhich one?`;
      if (await copy(text)) { S.shareText = ''; toast('Copied. Paste it in the group chat.') }
      else { S.shareText = text; render(); const ta = el.querySelector('.ns-share'); if (ta) { ta.focus(); ta.select() } toast('Select the text and copy it') }
    }

    function onClick(e) {
      const t = e.target.closest('[data-a]'); if (!t || !el.contains(t)) return;
      const a = t.dataset.a, k = t.dataset.k, v = t.dataset.v;
      if (S.spinning) return;
      if (a === 'f') { S.f[k] = /^\d+$/.test(v) ? +v : v; afterFilter() }
      else if (a === 't') { S.f[k] = !S.f[k]; afterFilter() }
      else if (a === 'spin') spin();
      else if (a === 'save') { const id = S.cur; S.saved = S.saved.includes(id) ? S.saved.filter(x => x !== id) : [...S.saved, id]; S.shareText = ''; S.landed = false; render(); if (S.saved.includes(id)) toast('Saved to the shortlist') }
      else if (a === 'unsave') { S.saved = S.saved.filter(x => x !== v); S.shareText = ''; S.landed = false; render() }
      else if (a === 'skip') { S.skip.push(S.cur); S.cur = null; S.landed = false; render(); spin() }
      else if (a === 'unskip') { S.skip = []; S.landed = false; render() }
      else if (a === 'show') { S.cur = v; S.landed = true; render(); el.querySelector('.ns-stage').scrollIntoView({ behavior: 'smooth', block: 'center' }) }
      else if (a === 'share') share();
    }
    function onToggle(e) { if (e.target.matches && e.target.matches('.ns-all')) S.allOpen = e.target.open }
    // A filter change keeps the current idea if it still fits; otherwise clear it.
    function afterFilter() { if (S.cur && !match(byId(S.cur))) S.cur = null; S.landed = false; render() }

    render();
    el.addEventListener('click', onClick); el.addEventListener('toggle', onToggle, true);
    return () => { clearTimeout(timer); if (S.spinning) { S.spinning = false; S.landed = false } el.removeEventListener('click', onClick); el.removeEventListener('toggle', onToggle, true) };
  } });
})();
