/* Gather Board module: Split (Splitwise-style)
   Needs split-calc.js (loaded before this file) for all math and rules.
   - Real gathering: data lives on the server (api/split.js); only people on the list can add or change things.
   - Demo board: everything stays in this browser (localStorage), so the tool can be tried without a gathering.
   Money is always integer cents. */
(() => {
  const { esc, ic, icons, ls, toast, api } = Board;
  const SC = window.SplitCalc, money = SC.money;
  icons.pencil = '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/>';
  icons.trash = '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>';
  icons.check = '<path d="M20 6 9 17l-5-5"/>';
  icons.arrow = '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>';
  icons.gift = '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>';
  icons.wallet = '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>';

  /* ======================= style ======================= */
  if (!document.getElementById('sp-style')) document.head.insertAdjacentHTML('beforeend', `<style id="sp-style">
.sp{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:20px;align-items:start}
.sp-wide{grid-column:1/-1}
@media(max-width:860px){.sp{grid-template-columns:1fr}}
.sp-hero{border-radius:30px;background:var(--coral-xs);border:1px solid rgba(224,122,82,.25);padding:22px 24px;margin-bottom:16px}
.sp-hero .big{font-size:clamp(28px,4.4vw,38px);font-weight:700;letter-spacing:-.02em;line-height:1.1;margin:4px 0 6px}
.sp-pos{color:#2f7a4d}.sp-neg{color:var(--red)}
.sp-hero .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.sp-hero .tag{background:#fff}
.sp-hero .btn{margin-top:16px}
.sp-who{display:flex;align-items:center;gap:8px;margin:0 0 14px;flex-wrap:wrap}
.sp-who select{width:auto;min-height:38px;padding:6px 12px;border-radius:999px}
.sp-list{list-style:none;margin:0;padding:0}
.sp-list>li{border-top:1px solid var(--line)}
.sp-list>li:first-child{border-top:0}
.sp-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 0;width:100%;text-align:left;border:0;background:none;cursor:pointer;color:inherit}
button.sp-row:hover .sp-t{color:var(--coral-d)}
.sp-ico{width:40px;height:40px;border-radius:14px;display:grid;place-items:center;background:var(--soft);color:var(--muted)}
.sp-ico.pay{background:#E6F2EA;color:#2f7a4d}
.sp-ico .ic{width:19px;height:19px}
.sp-t{display:block;font-weight:600;line-height:1.3}
.sp-s{display:block;font-size:.85rem;color:var(--muted)}
.sp-amt{text-align:right;font-weight:600;white-space:nowrap}
.sp-amt small{display:block;font-weight:500;font-size:.8rem}
.sp-detail{padding:4px 0 16px 52px}
@media(max-width:520px){.sp-detail{padding-left:0}}
.sp-detail table{width:100%;border-collapse:collapse;font-size:.92rem;margin:6px 0 10px}
.sp-detail td{padding:5px 0;border-bottom:1px dashed var(--line)}
.sp-detail td:last-child{text-align:right;font-variant-numeric:tabular-nums}
.sp-detail .sub{color:var(--muted);font-size:.84rem}
.sp-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.sp-settle{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-radius:18px;margin-bottom:8px;background:#fff}
.sp-settle.me{border:2px solid var(--coral)}
.sp-settle b{font-weight:600}
.sp-settle .amt{font-size:1.1rem;font-weight:700;font-variant-numeric:tabular-nums}
.sp-settle .sp-btns{grid-column:1/-1;margin-top:0}
.sp-arrow{display:inline-flex;vertical-align:middle;color:var(--muted);margin:0 4px}.sp-arrow .ic{width:15px;height:15px}
.sp-ok{display:inline-flex;align-items:center;gap:4px;color:#2f7a4d;font-weight:600;font-size:.82rem}.sp-ok .ic{width:14px;height:14px}
.sp-wait{color:var(--honey-d);font-weight:600;font-size:.82rem}
.sp-empty{text-align:center;color:var(--muted);padding:18px 10px}
/* form */
.sp-form{border:2px solid var(--coral)}
.sp-g{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr);gap:12px}
@media(max-width:700px){.sp-g{grid-template-columns:1fr 1fr}.sp-g>:first-child{grid-column:1/-1}}
.sp-form label,.sp-lab{display:block;font-weight:600;font-size:.88rem;margin:0 0 6px}
.sp-money{position:relative}
.sp-money::before{content:"$";position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--muted);font-weight:600;pointer-events:none}
.sp-money input{padding-left:28px;font-variant-numeric:tabular-nums}
.sp-sec{margin-top:18px}
.sp-hint{font-size:.84rem;color:var(--muted);margin:6px 0 0}
.sp-ex{display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:10px;align-items:center;margin-bottom:8px}
.sp-item{border:1px solid var(--line);border-radius:20px;padding:12px;margin-bottom:10px;background:var(--bg)}
.sp-item .top{display:grid;grid-template-columns:minmax(0,1fr) 130px auto;gap:8px;align-items:center}
@media(max-width:520px){.sp-item .top{grid-template-columns:minmax(0,1fr) 92px auto}.sp-form .seg{display:flex;width:100%}.sp-form .seg button{flex:1 1 auto;padding:6px 8px;font-size:.88rem;white-space:nowrap}}
.sp-item .chips{margin-top:10px}
.sp-item .chip{min-height:34px;padding:4px 11px;font-size:.88rem}
.sp-item .treat{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:.88rem;color:var(--muted);flex-wrap:wrap}
.sp-item select,.sp-cover select{width:auto;min-height:38px;padding:6px 12px;font-size:.9rem}
.sp-x{width:40px;height:40px;border-radius:12px;border:1px solid var(--line);background:#fff;cursor:pointer;color:var(--muted);display:grid;place-items:center}
.sp-x .ic{width:16px;height:16px}
.sp-tt{margin-top:16px;padding:14px;border-radius:20px;border:1px solid var(--line);background:var(--bg)}
.sp-tt .seg{margin-bottom:4px}.sp-tt .seg button{white-space:nowrap}
@media(max-width:520px){.sp-tt .seg{display:flex;width:100%}.sp-tt .seg button{flex:1 1 auto;padding:6px 8px;font-size:.88rem}}
.sp-rates{display:grid;grid-template-columns:140px minmax(0,1fr);gap:12px 16px;align-items:start;margin-top:12px}
@media(max-width:520px){.sp-rates{grid-template-columns:1fr}}
.sp-pct{position:relative;display:block}
.sp-pct::after{content:"%";position:absolute;right:14px;top:50%;transform:translateY(-50%);color:var(--muted);font-weight:600;pointer-events:none}
.sp-pct input{padding-right:30px;font-variant-numeric:tabular-nums}
.sp-tips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.sp-tips .chip{min-height:38px;padding:5px 13px}
.sp-tips .sp-pct{width:96px}.sp-tips .sp-pct input{min-height:38px;padding:6px 26px 6px 12px;font-size:.92rem}
input[readonly].sp-auto{background:#fff;color:var(--muted);border-style:dashed}
.sp-cover{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px;font-size:.92rem}
.sp-sum{display:flex;flex-wrap:wrap;gap:6px 16px;padding:10px 14px;border-radius:16px;background:var(--soft);font-size:.9rem;margin-top:10px}
.sp-sum b{font-variant-numeric:tabular-nums}
.sp-prev{margin-top:18px;padding:14px 16px;border-radius:20px;background:var(--coral-xs)}
.sp-prev ul{list-style:none;margin:8px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px 16px}
.sp-prev li{display:flex;justify-content:space-between;gap:8px;font-variant-numeric:tabular-nums}
.sp-err{color:var(--red);font-weight:600;font-size:.9rem;margin:8px 0 0}
.sp-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:16px;flex-wrap:wrap}
</style>`);

  /* ======================= module ======================= */
  Board.add({ id: 'split', mount(el, ctx) {
    const demo = ctx.demo, people = ctx.people.slice();
    const S = { entries: [], loaded: false, err: '', open: new Set(), form: null, busy: false, sig: '' };
    const demoKey = 'gather.board.split.demo';
    const me = () => demo ? (ls.get('gather.board.split.demoMe', people[0]) || people[0]) : ctx.me;
    const isMe = n => n === me();
    const nm = n => isMe(n) ? 'You' : n;
    const canEdit = () => !!me();
    const creds = () => {
      const m = (ls.get('gather.member', {})[ctx.id]) || {}, a = ls.get('gather.admin', {})[ctx.id] || '';
      return { memberId: m.memberId || '', editKey: m.editKey || '', adminKey: a };
    };
    const actorDemo = () => ({ name: me(), mid: 'demo:' + me(), admin: false });
    const rid = () => Math.random().toString(36).slice(2, 12);

    /* ---------- data ---------- */
    async function load() {
      if (demo) { S.entries = ls.get(demoKey, []); S.loaded = true; return }
      const r = await api('split?id=' + encodeURIComponent(ctx.id)); S.entries = r.entries; S.loaded = true;
    }
    async function act(action, data) {
      if (demo) {
        const map = Object.fromEntries(S.entries.map(e => [e.id, e]));
        const r = SC.apply(map, actorDemo(), people, action, data, Date.now(), rid());
        if (r.put) map[r.put.id] = r.put; if (r.del) delete map[r.del];
        S.entries = Object.values(map).sort((a, b) => (a.at || 0) - (b.at || 0)); ls.set(demoKey, S.entries); return;
      }
      const r = await api('split', { id: ctx.id, ...creds(), action, data }); S.entries = r.entries;
    }
    async function run(action, data, okMsg) {
      if (S.busy) return false; S.busy = true;
      try { await act(action, data); S.sig = sig(); if (okMsg) toast(okMsg); return true }
      catch (e) { toast(e.message); return false }
      finally { S.busy = false; renderMain() }
    }
    const sig = () => JSON.stringify(S.entries);

    const expenses = () => S.entries.filter(e => e.kind === 'expense');
    const sharesOf = e => { try { return SC.shares(e) } catch (err) { return {} } };
    const day = t => t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';

    /* ---------- views ---------- */
    function vHero() {
      const net = SC.balances(S.entries), m = me(), mine = m ? (net[m] || 0) : 0, total = expenses().reduce((s, e) => s + e.total, 0);
      const line = !m ? `<p class="big">${money(total)}</p><p class="muted" style="margin:0">spent by the group so far</p>`
        : mine > 0 ? `<p class="note" style="margin:0">You are owed</p><p class="big sp-pos">${money(mine)}</p>`
        : mine < 0 ? `<p class="note" style="margin:0">You owe</p><p class="big sp-neg">${money(-mine)}</p>`
        : `<p class="note" style="margin:0">Your balance</p><p class="big">All settled up</p>`;
      const others = people.filter(p => p !== m && net[p]).map(p => `<span class="tag">${esc(p)} ${net[p] > 0 ? 'gets back' : 'owes'} ${money(Math.abs(net[p]))}</span>`).join('');
      return `<section class="sp-hero">${line}${m && total ? `<p class="note" style="margin:0">Group total ${money(total)}</p>` : ''}${others ? `<div class="row">${others}</div>` : ''}${canEdit() ? `<button class="btn primary" data-a="new">${ic('plus')} Add expense</button>` : ''}</section>`;
    }

    function vWho() {
      if (demo) return `<div class="sp-who"><span class="note">Demo · viewing as</span><select data-a="demome" aria-label="Viewing as">${people.map(p => `<option ${p === me() ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select><button class="btn text sm" data-a="demoreset">Reset demo</button></div>`;
      if (!ctx.me) return `<div class="banner">You can view the split. To add expenses, <a href="/#e-${esc(ctx.id)}">answer the gathering</a> first so you’re on the list.</div>`;
      return '';
    }

    function vSettle() {
      const tr = SC.settle(SC.balances(S.entries)), m = me();
      const body = !expenses().length ? '<p class="sp-empty">No expenses yet.</p>'
        : !tr.length ? `<p class="sp-empty">${ic('check')} Everyone is settled up.</p>`
        : tr.map(t => {
            const mineFrom = isMe(t.from), mineTo = isMe(t.to);
            const btns = mineFrom ? `<button class="btn ghost sm" data-a="paid" data-from="${esc(t.from)}" data-to="${esc(t.to)}" data-amt="${t.amount}">${ic('check')} Mark as paid</button>`
              : mineTo ? `<button class="btn ghost sm" data-a="paid" data-from="${esc(t.from)}" data-to="${esc(t.to)}" data-amt="${t.amount}">${ic('check')} Mark as received</button>` : '';
            return `<div class="sp-settle ${mineFrom || mineTo ? 'me' : ''}"><span><b>${esc(nm(t.from))}</b><span class="sp-arrow">${ic('arrow')}</span><b>${esc(nm(t.to))}</b></span><span class="amt">${money(t.amount)}</span>${btns ? `<div class="sp-btns">${btns}</div>` : ''}</div>`;
          }).join('');
      return `<section class="box"><h2>${ic('wallet')} Settle up</h2>${tr.length > 1 ? `<p class="note">Simplified to ${tr.length} payments.</p>` : ''}${body}</section>`;
    }

    function vActivity() {
      const all = S.entries.filter(e => e.kind === 'expense' || e.kind === 'pay').slice().reverse();
      const rows = all.map(e => e.kind === 'pay' ? vPayRow(e) : vExpRow(e)).join('');
      return `<section class="box"><h2>${ic('receipt')} Expenses</h2>
        ${rows ? `<ul class="sp-list">${rows}</ul>` : `<p class="sp-empty">${canEdit() ? 'Add the first expense, like the bill.' : 'Nothing here yet.'}</p>`}</section>`;
    }

    function vExpRow(e) {
      const s = sharesOf(e), m = me(), mine = s[m] || 0, o = S.open.has(e.id);
      let side = '';
      if (m && e.paidBy === m) side = `<small class="sp-pos">you lent ${money(e.total - mine)}</small>`;
      else if (mine) side = `<small class="sp-neg">you borrowed ${money(mine)}</small>`;
      else if (m) side = `<small class="muted">not involved</small>`;
      const mode = { equal: 'Split equally', exact: 'Exact amounts', items: 'By item' }[e.mode];
      return `<li><button class="sp-row" data-a="toggle" data-v="${esc(e.id)}" aria-expanded="${o}"><span class="sp-ico">${ic('receipt')}</span>
        <span><span class="sp-t">${esc(e.title)}</span><span class="sp-s">${esc(nm(e.paidBy))} paid · ${day(e.at)}</span></span>
        <span class="sp-amt">${money(e.total)}${side}</span></button>${o ? vDetail(e, s, mode) : ''}</li>`;
    }

    function vDetail(e, s, mode) {
      const owner = canEdit() && (ctx.isAdmin || e.createdBy.name === me());   // the server checks this for real
      let items = '';
      if (e.mode === 'items') {
        const sub = e.items.reduce((a, it) => a + it.price, 0);
        items = `<table><tbody>${e.items.map(it => `<tr><td>${esc(it.name || 'Item')}<div class="sub">${esc(it.eaters.map(nm).join(', '))}${it.coveredBy && it.coveredBy.length ? ` · ${ic('gift')} treat from ${esc(it.coverAll ? 'everyone else' : it.coveredBy.map(nm).join(', '))}` : ''}</div></td><td>${money(it.price)}</td></tr>`).join('')}
          ${e.rates ? (r => `<tr><td class="sub">Tax ${e.rates.tax}%</td><td class="sub">${money(r.tax)}</td></tr><tr><td class="sub">Tip ${e.rates.tip}% <span class="sub">(before tax, split by share)</span></td><td class="sub">${money(r.tip)}</td></tr>`)(SC.rateTotal(sub, e.rates.tax, e.rates.tip))
            : `<tr><td class="sub">Tax &amp; tip (split by share)</td><td class="sub">${money(e.total - sub)}</td></tr>`}</tbody></table>`;
      }
      const covers = (e.covers || []).map(c => `<p class="sub" style="margin:0 0 6px">${ic('gift')} ${esc(nm(c.who))}’s share is a treat from ${esc(c.all ? 'everyone else' : c.by.map(nm).join(', '))}.</p>`).join('');
      return `<div class="sp-detail"><p class="sub" style="margin:0">${esc(mode)} · added by ${esc(nm(e.createdBy.name))}</p>${items}${covers}
        <table><tbody>${people.concat(Object.keys(s).filter(k => !people.includes(k))).filter(p => s[p]).map(p => `<tr><td>${esc(nm(p))}${p === e.paidBy ? ' <span class="sub">(paid)</span>' : ''}</td><td>${money(s[p])}</td></tr>`).join('')}</tbody></table>
        ${owner ? `<div class="sp-btns"><button class="btn ghost sm" data-a="edit" data-v="${esc(e.id)}">${ic('pencil')} Edit</button><button class="btn text sm" data-a="del" data-v="${esc(e.id)}">${ic('trash')} Delete</button></div>` : ''}</div>`;
    }

    function vPayRow(p) {
      const m = me(), mayUndo = canEdit() && (ctx.isAdmin || p.from === m || p.to === m || (p.createdBy && p.createdBy.name === m));
      const status = p.confirmed ? `<span class="sp-ok">${ic('check')} confirmed</span>` : `<span class="sp-wait">waiting for ${esc(nm(p.to))} to confirm</span>`;
      return `<li><div class="sp-row" style="cursor:default"><span class="sp-ico pay">${ic('wallet')}</span>
        <span><span class="sp-t">${esc(nm(p.from))} paid ${esc(isMe(p.to) ? 'you' : p.to)}</span><span class="sp-s">${day(p.at)} · ${status}</span>
          <span class="sp-btns">${!p.confirmed && isMe(p.to) ? `<button class="btn ghost sm" data-a="confirm" data-v="${esc(p.id)}">${ic('check')} Confirm</button>` : ''}${mayUndo ? `<button class="btn text sm" data-a="del" data-v="${esc(p.id)}">Undo</button>` : ''}</span></span>
        <span class="sp-amt">${money(p.amount)}</span></div></li>`;
    }

    /* ---------- form ---------- */
    const final = ctx.event && ctx.event.final;
    function newForm(e) {
      if (e) return {
        id: e.id, title: e.title, total: (e.total / 100).toFixed(2), paidBy: e.paidBy, mode: e.mode,
        among: e.mode === 'equal' ? e.among.slice() : people.slice(),
        amounts: Object.fromEntries(people.map(p => [p, e.mode === 'exact' && e.amounts[p] ? (e.amounts[p] / 100).toFixed(2) : ''])),
        items: e.mode === 'items' ? e.items.map(it => ({ name: it.name, price: (it.price / 100).toFixed(2), eaters: it.eaters.slice(), by: it.coverAll ? '*' : (it.coveredBy[0] || '') })) : [blankItem()],
        covers: (e.covers || []).map(c => ({ who: c.who, by: c.all ? '*' : (c.by[0] || '') })), err: '',
        tt: e.rates ? 'rates' : 'receipt', tax: e.rates ? String(e.rates.tax) : ls.get(taxKey, ''), tip: e.rates ? String(e.rates.tip) : ls.get(tipKey, '20')
      };
      return { id: null, title: final && final.restaurant && !expenses().length ? ({ meal: 'Dinner at ', coffee: 'Coffee at ', drinks: 'Drinks at ', movie: 'Movie at ' }[(ctx.event && ctx.event.act) || 'meal'] || '') + final.restaurant.name.replace(/ \(demo\)$/, '') : '', total: '', paidBy: me(), mode: 'equal', among: people.slice(), amounts: Object.fromEntries(people.map(p => [p, ''])), items: [blankItem()], covers: [], err: '', tt: 'receipt', tax: ls.get(taxKey, ''), tip: ls.get(tipKey, '20') };
    }
    const taxKey = 'gather.board.split.tax', tipKey = 'gather.board.split.tip', TIPS = ['15', '18', '20', '22'];
    const usesRates = F => F.mode === 'items' && F.tt === 'rates';
    function blankItem() { return { name: '', price: '', eaters: [], by: '' } }

    // Turn the form into an expense payload ("*" = everyone else in this expense).
    function payload(F) {
      const x = { id: F.id, title: F.title.trim(), total: SC.parseMoney(F.total), paidBy: F.paidBy, mode: F.mode, covers: [] };
      if (F.mode === 'equal') x.among = people.filter(p => F.among.includes(p));
      if (F.mode === 'exact') { x.amounts = {}; for (const p of people) { const v = F.amounts[p]; if (String(v || '').trim()) x.amounts[p] = SC.parseMoney(v) } }
      if (F.mode === 'items') {
        const everyone = [...new Set(F.items.flatMap(it => it.eaters))];
        x.items = F.items.filter(it => it.name.trim() || String(it.price).trim() || it.eaters.length).map(it => ({
          name: it.name.trim(), price: SC.parseMoney(it.price), eaters: people.filter(p => it.eaters.includes(p)),
          coveredBy: it.by === '*' ? everyone.filter(p => !it.eaters.includes(p)) : it.by ? [it.by] : [], coverAll: it.by === '*'
        }));
        if (usesRates(F)) {   // total = items + tax + tip
          const tax = SC.parseRate(F.tax), tip = SC.parseRate(F.tip), sub = x.items.reduce((a, it) => a + (isNaN(it.price) ? 0 : it.price), 0);
          if (isNaN(tax) || tax > 25) { x.total = NaN; x.err = 'Check the tax rate (0–25%).' }
          else if (isNaN(tip) || tip > 50) { x.total = NaN; x.err = 'Check the tip (0–50%).' }
          else { x.rates = { tax, tip }; x.total = SC.rateTotal(sub, tax, tip).total; if (!sub) x.err = 'Add the item prices first.' }
        }
      }
      const part = SC.participants(x);
      x.covers = F.covers.filter(c => c.who).map(c => ({ who: c.who, by: c.by === '*' ? part.filter(p => p !== c.who) : c.by ? [c.by] : [], all: c.by === '*' }));
      return x;
    }

    const opt = (v, t, sel) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`;
    function vForm() {
      const F = S.form; if (!F) return '';
      const modeBtn = (v, t) => `<button type="button" data-f="mode" data-v="${v}" aria-pressed="${F.mode === v}">${t}</button>`;
      let body = '';
      if (F.mode === 'equal') body = `<span class="sp-lab">Split between</span><div class="chips">${people.map(p => `<button type="button" class="chip" data-f="among" data-v="${esc(p)}" aria-pressed="${F.among.includes(p)}">${esc(nm(p))}</button>`).join('')}</div>`;
      if (F.mode === 'exact') body = `<span class="sp-lab">How much each person owes</span>${people.map((p, i) => `<div class="sp-ex"><label for="sp-a${i}" style="margin:0;font-weight:500">${esc(nm(p))}</label><span class="sp-money"><input id="sp-a${i}" type="text" inputmode="decimal" data-in="amount" data-v="${esc(p)}" value="${esc(F.amounts[p] || '')}" placeholder="0.00"></span></div>`).join('')}<div class="sp-sum" id="sp-exsum"></div>`;
      if (F.mode === 'items') body = `<span class="sp-lab">Items on the bill</span>${F.items.map((it, i) => `<div class="sp-item">
          <div class="top"><label class="sr" for="sp-in${i}">Item ${i + 1}</label><input id="sp-in${i}" type="text" maxlength="50" data-in="iname" data-i="${i}" value="${esc(it.name)}" placeholder="Item, e.g. Nachos">
            <span class="sp-money"><label class="sr" for="sp-ip${i}">Price</label><input id="sp-ip${i}" type="text" inputmode="decimal" data-in="iprice" data-i="${i}" value="${esc(it.price)}" placeholder="Price"></span>
            <button type="button" class="sp-x" data-f="rmitem" data-i="${i}" aria-label="Remove item ${i + 1}" ${F.items.length < 2 ? 'disabled' : ''}>${ic('x')}</button></div>
          <div class="chips" role="group" aria-label="Who had it">${people.map(p => `<button type="button" class="chip" data-f="eater" data-i="${i}" data-v="${esc(p)}" aria-pressed="${it.eaters.includes(p)}">${esc(nm(p))}</button>`).join('')}</div>
          <div class="treat">${ic('gift')} Treat from <select data-in="iby" data-i="${i}" aria-label="Treat for item ${i + 1}">${opt('', 'No one, they pay', it.by)}${people.map(p => opt(p, nm(p), it.by)).join('')}${opt('*', 'Everyone else', it.by)}</select></div>
        </div>`).join('')}<button type="button" class="btn ghost sm" data-f="additem">${ic('plus')} Add item</button>
        <div class="sp-tt"><span class="sp-lab">Tax &amp; tip</span>
          <div class="seg" role="group" aria-label="Tax and tip"><button type="button" data-f="tt" data-v="receipt" aria-pressed="${F.tt === 'receipt'}">Total from receipt</button><button type="button" data-f="tt" data-v="rates" aria-pressed="${F.tt === 'rates'}">Add tax &amp; tip %</button></div>
          ${F.tt === 'rates' ? `<div class="sp-rates"><div><label for="sp-tax">Tax</label><span class="sp-pct"><input id="sp-tax" type="text" inputmode="decimal" data-in="tax" value="${esc(F.tax)}" placeholder="e.g. 8.875"></span></div>
            <div><span class="sp-lab">Tip</span><div class="sp-tips" role="group" aria-label="Tip">${TIPS.map(t => `<button type="button" class="chip" data-f="tip" data-v="${t}" aria-pressed="${F.tip === t}">${t}%</button>`).join('')}
              <span class="sp-pct"><label class="sr" for="sp-tip">Other tip</label><input id="sp-tip" type="text" inputmode="decimal" data-in="tip" value="${esc(TIPS.includes(F.tip) ? '' : F.tip)}" placeholder="Other"></span></div></div></div>
            <p class="sp-hint">Tip is on the amount before tax. The total is calculated for you.</p>`
          : `<p class="sp-hint">The difference between the receipt total and the items is the tax and tip.</p>`}
          <div class="sp-sum" id="sp-itsum"></div></div>`;
      const covers = `<div class="sp-sec"><span class="sp-lab">${ic('gift')} Someone’s treat? <span class="note" style="font-weight:500">Optional. Like a birthday.</span></span>
        ${F.covers.map((c, i) => `<div class="sp-cover"><select data-in="cwho" data-i="${i}" aria-label="Whose share">${opt('', 'Whose share…', c.who)}${people.map(p => opt(p, nm(p), c.who)).join('')}</select> is paid by
          <select data-in="cby" data-i="${i}" aria-label="Paid by">${opt('*', 'Everyone else', c.by)}${people.filter(p => p !== c.who).map(p => opt(p, nm(p), c.by)).join('')}</select>
          <button type="button" class="sp-x" data-f="rmcover" data-i="${i}" aria-label="Remove treat">${ic('x')}</button></div>`).join('')}
        <button type="button" class="btn text sm" data-f="addcover">${ic('plus')} Add a treat</button></div>`;
      return `<section class="box sp-form" aria-label="${F.id ? 'Edit expense' : 'Add an expense'}"><h2>${F.id ? 'Edit expense' : 'Add an expense'}</h2>
        <div class="sp-g"><div><label for="sp-title">What for</label><input id="sp-title" type="text" maxlength="60" data-in="title" value="${esc(F.title)}" placeholder="Dinner, Uber, tickets…"></div>
          <div><label for="sp-total">Total paid</label><span class="sp-money"><input id="sp-total" type="text" inputmode="decimal" data-in="total" value="${esc(F.total)}" placeholder="0.00" ${usesRates(F) ? 'readonly class="sp-auto" aria-describedby="sp-thint"' : ''}></span></div>
          <div><label for="sp-by">Paid by</label><select id="sp-by" data-in="paidBy">${people.map(p => opt(p, nm(p), F.paidBy)).join('')}</select></div></div>
        <p class="sp-hint" id="sp-thint">${usesRates(F) ? 'Calculated from the items, tax and tip below.' : 'Use the final amount on the receipt, with tax and tip.'}</p>
        <div class="sp-sec"><span class="sp-lab">How to split</span><div class="seg" role="group" aria-label="How to split">${modeBtn('equal', 'Equally')}${modeBtn('exact', 'Exact amounts')}${modeBtn('items', 'By item')}</div></div>
        <div class="sp-sec">${body}</div>${covers}
        <div class="sp-prev" id="sp-prev" aria-live="polite"></div>
        <div class="sp-actions"><button type="button" class="btn ghost" data-f="cancel">Cancel</button><button type="button" class="btn primary" data-f="save">${F.id ? 'Save changes' : 'Add expense'}</button></div>
      </section>`;
    }

    // Live parts of the form (updated on every keystroke without re-rendering the inputs).
    function renderPreview() {
      const F = S.form; if (!F) return;
      const x = payload(F), box = el.querySelector('#sp-prev'); let s = null, err = x.err || '';
      if (usesRates(F)) { F.total = isNaN(x.total) ? '' : (x.total / 100).toFixed(2); const ti = el.querySelector('#sp-total'); if (ti) ti.value = F.total }
      if (!err) { try { s = SC.shares(x) } catch (e) { err = e.message } }
      if (F.mode === 'exact') { const t = isNaN(x.total) ? 0 : x.total, a = Object.values(x.amounts).reduce((p, v) => p + (isNaN(v) ? 0 : v), 0); const b = el.querySelector('#sp-exsum'); if (b) b.innerHTML = `<span>Assigned <b>${money(a)}</b> of ${money(t)}</span><span>${a === t ? 'All assigned ✓' : a < t ? `<b>${money(t - a)}</b> left` : `<b class="sp-neg">${money(a - t)}</b> too much`}</span>` }
      if (F.mode === 'items') {
        const t = isNaN(x.total) ? 0 : x.total, sub = x.items.reduce((p, it) => p + (isNaN(it.price) ? 0 : it.price), 0), b = el.querySelector('#sp-itsum');
        const who = x.items.some(it => !it.eaters.length) ? '<span class="sp-neg">Tap who had each item</span>' : '';
        if (b && x.rates) { const r = SC.rateTotal(sub, x.rates.tax, x.rates.tip); b.innerHTML = `<span>Items <b>${money(sub)}</b></span><span>Tax ${x.rates.tax}% <b>${money(r.tax)}</b></span><span>Tip ${x.rates.tip}% <b>${money(r.tip)}</b></span><span>Total <b>${money(r.total)}</b></span>${who}` }
        else if (b && usesRates(F)) b.innerHTML = `<span class="sp-neg">${esc(x.err || '')}</span>`;
        else if (b) b.innerHTML = `<span>Items <b>${money(sub)}</b></span><span>Tax &amp; tip <b class="${sub > t ? 'sp-neg' : ''}">${sub > t ? '—' : money(t - sub)}</b> <span class="muted">(split by share)</span></span>${who}`;
        el.querySelectorAll('[data-f="tip"]').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.v === F.tip)));
      }
      if (box) box.innerHTML = s ? `<span class="sp-lab" style="margin:0">Each person pays</span><ul>${people.concat(Object.keys(s).filter(k => !people.includes(k))).filter(p => s[p]).map(p => `<li><span>${esc(nm(p))}</span><b>${money(s[p])}</b></li>`).join('')}</ul>`
        : `<span class="note">${esc(F.err || err)}</span>`;
    }

    function renderForm() {
      const host = el.querySelector('#sp-formhost'); if (!host) return;
      host.innerHTML = vForm(); renderPreview();
    }
    function renderMain() {
      const host = el.querySelector('#sp-main'); if (!host) return;
      if (!S.loaded) { host.innerHTML = S.err ? `<div class="banner bad">${esc(S.err)} <button class="btn text sm" data-a="retry">Try again</button></div>` : '<div class="spin" aria-hidden="true"></div>'; return }
      const f = document.activeElement, fk = f && host.contains(f) ? (f.dataset.a || '') + '|' + (f.dataset.v || '') : null;
      host.innerHTML = `<div class="sp"><div>${vHero()}${vSettle()}</div><div>${vActivity()}</div></div>`;
      if (fk) { const [a, v] = fk.split('|'); const t = [...host.querySelectorAll('[data-a]')].find(x => x.dataset.a === a && (x.dataset.v || '') === v); if (t) t.focus() }
    }
    function render() {
      el.innerHTML = `${vWho()}<div id="sp-formhost"></div><div id="sp-main"></div>`;
      renderForm(); renderMain();
    }
    function openForm(e) { S.form = newForm(e); renderForm(); const h = el.querySelector('.sp-form'); h.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => (el.querySelector(e ? '#sp-total' : '#sp-title') || {}).focus?.({ preventScroll: true }), 300) }

    /* ---------- events ---------- */
    async function onClick(e) {
      const f = e.target.closest('[data-f]');
      if (f && el.contains(f) && S.form) return formClick(f);
      const t = e.target.closest('[data-a]'); if (!t || !el.contains(t) || t.tagName === 'FORM' || t.tagName === 'SELECT') return;
      const a = t.dataset.a, v = t.dataset.v;
      if (a === 'new') openForm(null);
      else if (a === 'toggle') { S.open.has(v) ? S.open.delete(v) : S.open.add(v); renderMain() }
      else if (a === 'edit') openForm(S.entries.find(x => x.id === v));
      else if (a === 'del') { const x = S.entries.find(y => y.id === v); if (x && confirm(x.kind === 'pay' ? 'Undo this payment?' : `Delete “${x.title}”?`)) run('delete', { id: v }, x.kind === 'pay' ? 'Payment removed' : 'Expense deleted') }
      else if (a === 'paid') run('pay', { from: t.dataset.from, to: t.dataset.to, amount: +t.dataset.amt }, 'Payment recorded');
      else if (a === 'confirm') run('confirm', { id: v }, 'Confirmed');
      else if (a === 'retry') start();
      else if (a === 'demoreset') { if (confirm('Clear all demo expenses?')) { ls.set(demoKey, []); S.entries = []; S.form = null; render() } }
    }
    async function formClick(t) {
      const F = S.form, a = t.dataset.f, v = t.dataset.v, i = +t.dataset.i;
      if (a === 'mode') { F.mode = v; F.err = '' }
      else if (a === 'among') F.among = F.among.includes(v) ? F.among.filter(x => x !== v) : [...F.among, v];
      else if (a === 'eater') { const it = F.items[i]; it.eaters = it.eaters.includes(v) ? it.eaters.filter(x => x !== v) : [...it.eaters, v] }
      else if (a === 'additem') { F.items.push(blankItem()); renderForm(); el.querySelector('#sp-in' + (F.items.length - 1)).focus(); return }
      else if (a === 'rmitem') F.items.splice(i, 1);
      else if (a === 'addcover') F.covers.push({ who: '', by: '*' });
      else if (a === 'tt') F.tt = v;
      else if (a === 'tip') F.tip = v;
      else if (a === 'rmcover') F.covers.splice(i, 1);
      else if (a === 'cancel') { S.form = null; renderForm(); return }
      else if (a === 'save') {
        const x = payload(F);
        try { if (x.err) throw new Error(x.err); SC.shares(x) } catch (e) { F.err = e.message; renderPreview(); toast(e.message); return }
        delete x.err;
        const ok = await run(F.id ? 'update' : 'add', x, F.id ? 'Expense updated' : 'Expense added');
        if (ok) { if (x.rates) { ls.set(taxKey, String(x.rates.tax)); ls.set(tipKey, String(x.rates.tip)) } S.form = null; renderForm() }
        return;
      }
      const fk = t.dataset.f + '|' + (t.dataset.v || '') + '|' + (t.dataset.i || '');
      F.err = ''; renderForm();
      const back = [...el.querySelectorAll('[data-f]')].find(x => x.dataset.f + '|' + (x.dataset.v || '') + '|' + (x.dataset.i || '') === fk); if (back) back.focus();
    }
    function onInput(e) {
      const t = e.target, F = S.form; if (!F || !t.dataset.in) return;
      const k = t.dataset.in, i = +t.dataset.i;
      if (k === 'title') F.title = t.value; else if (k === 'total') F.total = t.value; else if (k === 'paidBy') F.paidBy = t.value;
      else if (k === 'amount') F.amounts[t.dataset.v] = t.value;
      else if (k === 'iname') F.items[i].name = t.value; else if (k === 'iprice') F.items[i].price = t.value;
      else if (k === 'iby') F.items[i].by = t.value;
      else if (k === 'cwho') { F.covers[i].who = t.value; if (F.covers[i].by === t.value) F.covers[i].by = '*'; F.err = ''; renderForm(); el.querySelector(`[data-in="cwho"][data-i="${i}"]`)?.focus(); return }
      else if (k === 'cby') F.covers[i].by = t.value;
      else if (k === 'tax') F.tax = t.value;
      else if (k === 'tip') F.tip = t.value.trim() || '0';
      F.err = ''; renderPreview();
    }
    function onChange(e) {
      const t = e.target;
      if (t.dataset.a === 'demome') { ls.set('gather.board.split.demoMe', t.value); S.form = null; render(); toast('Now viewing as ' + t.value) }
    }

    // Keep other people's changes coming in (every 8 s while the tab is visible). The form is never re-rendered by this.
    let timer = null;
    async function poll() {
      if (demo || document.visibilityState !== 'visible' || S.busy) return;
      try { await load(); const s = sig(); if (s !== S.sig) { S.sig = s; renderMain() } } catch (e) { }
    }
    async function start() {
      S.err = ''; S.loaded = false; renderMain();
      try { await load(); S.sig = sig() } catch (e) { S.err = e.message }
      renderMain();
    }

    render(); start();
    if (!demo) timer = setInterval(poll, 8000);
    el.addEventListener('click', onClick); el.addEventListener('input', onInput); el.addEventListener('change', onChange);
    return () => { clearInterval(timer); el.removeEventListener('click', onClick); el.removeEventListener('input', onInput); el.removeEventListener('change', onChange) };
  } });
})();
