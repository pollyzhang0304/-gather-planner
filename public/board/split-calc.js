/* Split math and rules, shared by the browser (public/board/split.js) and the server (api/split.js).
   All money is integer cents. Names are the identity (the gathering's roster).

   Entry kinds (one entry per Redis hash field, so people adding at the same time never overwrite each other):
   expense  { id, kind:'expense', title, total, paidBy, mode:'equal'|'exact'|'items',
              among:[names]                       (equal)
              amounts:{ name: cents }             (exact)
              items:[{ name, price, eaters:[names], coveredBy:[names], coverAll }]  (items; total includes tax + tip)
              rates:{ tax, tip }                  (items, optional: percents; then total = items + tax + tip, tip on the pre-tax amount)
              covers:[{ who, by:[names], all }]   (any mode: someone else pays this person's whole share)
              createdBy:{ name, mid }, at, updatedAt }
   pay      { id, kind:'pay', from, to, amount, confirmed, createdBy, at }   (a record that someone paid someone back; no money moves here) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SplitCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const MAX = 10000000;            // $100,000 per amount
  const MAX_ENTRIES = 400, MAX_ITEMS = 60;
  const fail = m => { throw new Error(m) };
  const isCents = (n, min = 0) => Number.isInteger(n) && n >= min && n <= MAX;
  const uniq = a => [...new Set(a)];
  const add = (into, from) => { for (const k in from) into[k] = (into[k] || 0) + from[k]; return into };

  // Split cents evenly; the leftover cents go to the first names so the sum is exact.
  function even(amount, names) {
    const out = {}, n = names.length; if (!n) return out;
    const base = Math.floor(amount / n); let r = amount - base * n;
    for (const p of names) { out[p] = base + (r > 0 ? 1 : 0); r--; }
    return out;
  }
  // Split cents in proportion to weights (largest remainder). Zero weights → even split.
  function byWeight(amount, weights) {
    const names = Object.keys(weights).filter(k => weights[k] > 0), tw = names.reduce((s, k) => s + weights[k], 0);
    if (!tw) return even(amount, Object.keys(weights));
    const raw = names.map(k => ({ k, v: amount * weights[k] / tw })), out = {};
    let used = 0; raw.forEach(x => { out[x.k] = Math.floor(x.v); used += out[x.k]; });
    raw.sort((a, b) => (b.v - Math.floor(b.v)) - (a.v - Math.floor(a.v)) || names.indexOf(a.k) - names.indexOf(b.k));
    for (let i = 0; used < amount; i++, used++) out[raw[i % raw.length].k]++;
    return out;
  }

  // Everyone who takes part in an expense (before treats).
  function participants(x) {
    if (x.mode === 'equal') return uniq(x.among || []);
    if (x.mode === 'exact') return Object.keys(x.amounts || {}).filter(k => x.amounts[k] > 0);
    return uniq((x.items || []).flatMap(it => [...(it.eaters || []), ...(it.coveredBy || [])]));
  }

  // What each person owes for one expense: { name: cents }, summing exactly to x.total. Throws a readable Error if invalid.
  function shares(x) {
    if (!isCents(x.total, 1)) fail('Enter the total you paid.');
    let s = {};
    if (x.mode === 'equal') {
      const among = uniq(x.among || []); if (!among.length) fail('Pick at least one person to split with.');
      s = even(x.total, among);
    } else if (x.mode === 'exact') {
      const a = x.amounts || {}; let sum = 0;
      for (const k in a) { if (!isCents(a[k])) fail('Check the amount for ' + k + '.'); sum += a[k]; if (a[k]) s[k] = a[k]; }
      if (sum !== x.total) fail(sum < x.total ? `Still ${money(x.total - sum)} to assign.` : `Assigned ${money(sum - x.total)} too much.`);
    } else if (x.mode === 'items') {
      const items = x.items || []; if (!items.length) fail('Add at least one item.');
      if (items.length > MAX_ITEMS) fail('Too many items.');
      let sub = 0; const base = {};
      items.forEach((it, i) => {
        const label = it.name ? '“' + it.name + '”' : 'item ' + (i + 1);
        if (!isCents(it.price, 1)) fail('Enter a price for ' + label + '.');
        if (!(it.eaters || []).length) fail('Who had ' + label + '?');
        const payers = (it.coveredBy || []).length ? uniq(it.coveredBy) : uniq(it.eaters);
        add(base, even(it.price, payers)); sub += it.price;
      });
      if (sub > x.total) fail(`Items add up to ${money(sub)}, more than the ${money(x.total)} total.`);
      s = add(base, byWeight(x.total - sub, base));   // tax + tip, split by each person's share
    } else fail('Choose how to split.');
    for (const c of x.covers || []) {                    // treats: move a person's whole share to others
      const by = uniq(c.by || []).filter(p => p !== c.who);
      if (!c.who || !by.length) fail('Choose who is treating ' + (c.who || 'someone') + '.');
      const amt = s[c.who] || 0; delete s[c.who]; add(s, even(amt, by));
    }
    for (const k in s) if (!s[k]) delete s[k];
    const sum = Object.values(s).reduce((a, b) => a + b, 0);
    if (sum !== x.total) fail('The split does not add up.');
    return s;
  }

  // Net balance per person: positive = is owed money, negative = owes.
  function balances(entries) {
    const net = {};
    for (const e of entries) {
      if (e.kind === 'expense') {
        let s; try { s = shares(e) } catch (err) { continue }
        net[e.paidBy] = (net[e.paidBy] || 0) + e.total;
        for (const k in s) net[k] = (net[k] || 0) - s[k];
      } else if (e.kind === 'pay') {
        net[e.from] = (net[e.from] || 0) + e.amount; net[e.to] = (net[e.to] || 0) - e.amount;
      }
    }
    return net;
  }
  // Fewest transfers to settle everyone: match the biggest debtor with the biggest creditor, repeat.
  function settle(net) {
    const cr = [], db = [], out = [];
    for (const k in net) { if (net[k] > 0) cr.push({ k, v: net[k] }); else if (net[k] < 0) db.push({ k, v: -net[k] }); }
    const sort = a => a.sort((x, y) => y.v - x.v || (x.k < y.k ? -1 : 1));
    sort(cr); sort(db);
    while (cr.length && db.length) {
      const c = cr[0], d = db[0], amt = Math.min(c.v, d.v);
      out.push({ from: d.k, to: c.k, amount: amt });
      c.v -= amt; d.v -= amt;
      if (!c.v) cr.shift(); if (!d.v) db.shift();
      sort(cr); sort(db);
    }
    return out;
  }

  // Tax and tip from percents on the items subtotal (tip on the pre-tax amount, the usual US way).
  const isRate = (r, max) => typeof r === 'number' && Number.isFinite(r) && r >= 0 && r <= max && Math.round(r * 1000) === r * 1000;
  function rateTotal(sub, taxPct, tipPct) {
    const tax = Math.round(sub * taxPct / 100), tip = Math.round(sub * tipPct / 100);
    return { tax, tip, total: sub + tax + tip };
  }
  function parseRate(s) { const t = String(s ?? '').replace(/[%\s]/g, ''); if (t === '') return 0; return /^\d{1,2}(\.\d{0,3})?$/.test(t) ? Math.round(parseFloat(t) * 1000) / 1000 : NaN }

  function money(c) { const n = Math.abs(c) / 100; return (c < 0 ? '-' : '') + '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
  function parseMoney(s) {
    const t = String(s ?? '').replace(/[$,\s]/g, '');
    if (!/^\d{1,6}(\.\d{0,2})?$|^\.\d{1,2}$/.test(t)) return NaN;
    return Math.round(parseFloat(t) * 100);
  }

  /* ---------- rules for changes (same code runs on the server and in demo mode) ---------- */
  const str = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const can = (actor, e) => actor.admin || (e.createdBy && e.createdBy.mid === actor.mid);

  function cleanExpense(d, roster) {
    const R = new Set(roster), inR = n => { if (!R.has(n)) fail(n + ' is not on the gathering list.'); return n };
    const names = a => uniq((Array.isArray(a) ? a : []).map(x => str(x, 40)).filter(Boolean)).map(inR);
    const x = { kind: 'expense', title: str(d.title, 60) || 'Expense', total: d.total, paidBy: inR(str(d.paidBy, 40)), mode: d.mode };
    if (x.mode === 'equal') x.among = names(d.among);
    else if (x.mode === 'exact') { x.amounts = {}; for (const k of Object.keys(d.amounts || {}).slice(0, 80)) { const n = inR(str(k, 40)), v = d.amounts[k]; if (!isCents(v)) fail('Check the amount for ' + n + '.'); if (v) x.amounts[n] = v } }
    else if (x.mode === 'items') {
      if (!Array.isArray(d.items)) fail('Add at least one item.');
      if (d.items.length > MAX_ITEMS) fail('Too many items.');
      x.items = d.items.map(it => ({ name: str(it && it.name, 50), price: it && it.price, eaters: names(it && it.eaters), coveredBy: names(it && it.coveredBy), coverAll: !!(it && it.coverAll) }));
      if (d.rates) {
        const tax = d.rates.tax, tip = d.rates.tip;
        if (!isRate(tax, 25)) fail('Tax should be between 0% and 25%.');
        if (!isRate(tip, 50)) fail('Tip should be between 0% and 50%.');
        const sub = x.items.reduce((a, it) => a + (isCents(it.price) ? it.price : 0), 0);
        if (rateTotal(sub, tax, tip).total !== x.total) fail('The total does not match items + tax + tip.');
        x.rates = { tax, tip };
      }
    } else fail('Choose how to split.');
    x.covers = (Array.isArray(d.covers) ? d.covers : []).slice(0, 30).map(c => ({ who: inR(str(c && c.who, 40)), by: names(c && c.by), all: !!(c && c.all) }));
    shares(x);   // throws if it does not add up
    return x;
  }

  // Apply one action. entries: { id: entry }. actor: { name, mid, admin }. Returns { put } or { del }; throws Error with a message for the user.
  function apply(entries, actor, roster, action, d, now, newId) {
    d = d || {};
    const list = Object.values(entries), get = id => entries[String(id || '')];
    if (['add', 'pay'].includes(action) && list.length >= MAX_ENTRIES) fail('This split is full.');
    if (action === 'add' || action === 'update') {
      const x = cleanExpense(d, roster);
      if (action === 'add') return { put: { id: newId, ...x, createdBy: { name: actor.name, mid: actor.mid }, at: now, updatedAt: now } };
      const old = get(d.id); if (!old || old.kind !== 'expense') fail('That expense no longer exists.');
      if (!can(actor, old)) fail('Only ' + old.createdBy.name + ' or the organizer can edit this.');
      return { put: { ...x, id: old.id, createdBy: old.createdBy, at: old.at, updatedAt: now } };
    }
    if (action === 'delete') {
      const old = get(d.id); if (!old) fail('Already deleted.');
      const ok = can(actor, old) || (old.kind === 'pay' && (actor.name === old.from || actor.name === old.to));
      if (!ok) fail('You can’t delete this.');
      return { del: old.id };
    }
    if (action === 'pay') {
      const from = str(d.from, 40), to = str(d.to, 40);
      if (!roster.includes(from) || !roster.includes(to) || from === to) fail('Choose who paid whom.');
      if (!isCents(d.amount, 1)) fail('Enter an amount.');
      if (!actor.admin && actor.name !== from && actor.name !== to) fail('Only ' + from + ' or ' + to + ' can record this payment.');
      return { put: { id: newId, kind: 'pay', from, to, amount: d.amount, confirmed: actor.name === to, createdBy: { name: actor.name, mid: actor.mid }, at: now } };
    }
    if (action === 'confirm') {
      const old = get(d.id); if (!old || old.kind !== 'pay') fail('That payment no longer exists.');
      if (!actor.admin && actor.name !== old.to) fail('Only ' + old.to + ' can confirm this.');
      return { put: { ...old, confirmed: true } };
    }
    fail('Unknown action.');
  }

  return { even, byWeight, participants, shares, balances, settle, money, parseMoney, rateTotal, parseRate, apply, MAX };
});
