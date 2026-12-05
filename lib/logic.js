// Pure logic: ids, input cleaning, aggregation, time overlap and rule-based ranking.
const S = require('../public/scenes');
const coffee = require('./coffee');
const crypto = require('crypto');
const id = (n = 8) => crypto.randomBytes(16).toString('base64').replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, n);
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const isTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || '') || s === '23:59';
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fromMin = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const BARS = ['Cocktail bar', 'Pub', 'Wine bar', 'Brewery', 'No preference'];
const DIETS = ['Vegetarian', 'Vegan', 'Halal', 'Kosher', 'Gluten-free', 'Nut allergy', 'Shellfish allergy', 'Dairy-free', 'No pork', 'No beef'];

function slotsOf(ev) { const a = []; for (let m = toMin(ev.from); m < toMin(ev.to); m += 30) a.push(fromMin(m)); return a; }

function publicEvent(ev) {
  const { adminKey, responses, ...rest } = ev;
  return { ...rest, act: S.valid(ev.act) ? ev.act : 'meal', responses: Object.values(responses || {}).map(({ editKey, ...r }) => r) };
}

function aggregate(ev) {
  const rs = Object.values(ev.responses || {});
  const cuisineVotes = {}; ev.cuisines.forEach(c => cuisineVotes[c] = 0);
  if (ev.act === 'coffee') cuisineVotes['No preference'] = 0;
  const diets = {}; const notes = []; const suggestions = [];
  for (const r of rs) {
    (r.cuisines || []).forEach(c => { if (c in cuisineVotes) cuisineVotes[c]++; });
    (r.diet || []).forEach(d => { (diets[d] = diets[d] || []).push(r.name); });
    if (r.dietNote) notes.push(`${r.name}: ${r.dietNote}`);
    if (r.suggestion) suggestions.push(r.suggestion);
  }
  const votedStyles = Object.entries(cuisineVotes).filter(([style, votes]) => style !== S.get(ev.act).neutral && votes > 0);
  const ranked = ((ev.act || 'meal') !== 'meal' && votedStyles.length ? votedStyles : Object.entries(cuisineVotes)).sort((a, b) => b[1] - a[1]).map(([c]) => c);
  if (ev.act === 'coffee' && !votedStyles.length) ranked.splice(0, ranked.length, S.get(ev.act).neutral);
  // Without specific votes, keep the organizer's offered activities as the search boundary.
  if (['outdoor','arts'].includes(ev.act) && !votedStyles.length && !ranked.length) ranked.push(S.get(ev.act).neutral);
  return { act: ev.act || 'meal', mixed: ev.act === 'arts' && (!votedStyles.length || votedStyles.length > 1), people: rs.map(r => r.name), cuisineVotes, rankedCuisines: ranked, diets, notes, suggestions: [...new Set(suggestions)] };
}

// Slide a window of the meal's length over every offered day; count people free for every 30-min cell in it.
function timeOptions(ev) {
  const ts = slotsOf(ev), k = Math.max(1, ev.dur / 30), rs = Object.values(ev.responses || {}), out = [];
  for (const d of ev.dates) for (let i = 0; i + k <= ts.length; i++) {
    const keys = ts.slice(i, i + k).map(t => d + 'T' + t);
    const free = rs.filter(r => keys.every(x => (r.slots || []).includes(x)));
    out.push({ date: d, start: ts[i], end: fromMin(toMin(ts[i]) + ev.dur), free: free.map(r => r.name), notFree: rs.filter(r => !free.includes(r)).map(r => r.name) });
  }
  out.sort((a, b) => b.free.length - a.free.length || a.date.localeCompare(b.date) || Math.abs(toMin(a.start) - 1140) - Math.abs(toMin(b.start) - 1140));
  const best = [];
  for (const c of out.filter(o => o.free.length > 0)) { if (best.length >= 4) break; if (!best.some(b => b.date === c.date && Math.abs(toMin(b.start) - toMin(c.start)) < 60)) best.push(c); }
  return { options: best, everyone: !!best[0] && rs.length > 0 && best[0].free.length === rs.length };
}

// Rule-based ranking used when no AI key is set, or if the AI answer fails validation.
function ruleRank(cands, agg) {
  const need = Object.keys(agg.diets);
  const covered = p => need.filter(d => (p.diets || []).includes(d) || ((d === 'Vegetarian' || d === 'Vegan') && p.veg)).length;
  const score = p => (agg.act === 'coffee' ? coffee.score(p, agg.cuisineVotes) * 10 : 0) + (agg.cuisineVotes[p.tag] || 0) * 2 + (p.rating || 0) * 3 + Math.log10((p.reviews || 0) + 1) + (p.complete || 0) * 0.3 + (p.tag === 'Suggested by a member' ? 2 : 0) + covered(p) * 1.5;
  let ranked = [...cands].sort((a, b) => score(b) - score(a));
  if (agg.mixed) { const seen = new Set(), first = [], rest = []; for (const p of ranked) { if (seen.has(p.category)) rest.push(p); else { seen.add(p.category); first.push(p); } } ranked = first.concat(rest); }
  return ranked.slice(0, 5).map(p => ({
    ...p, why: p.venueOnly ? `${p.category} venue listed by the source. Confirm access and opening hours with the venue.` : agg.act === 'coffee' ? coffee.reason(p) : [p.tag && p.tag !== 'Suggested by a member' ? `${p.tag}: ${agg.cuisineVotes[p.tag] || 0} vote(s)` : 'Suggested by a member',
      p.rating ? `${p.rating}★ from ${p.reviews} reviews` : '', covered(p) ? 'Covers: ' + need.filter(d => (p.diets || []).includes(d) || ((d === 'Vegetarian' || d === 'Vegan') && p.veg)).join(', ') : ''].filter(Boolean).join(' · ')
  }));
}
const niceDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
const niceTime = t => { let m = toMin(t), h = Math.floor(m / 60) % 24, mm = m % 60, ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + (mm ? ':' + String(mm).padStart(2, '0') : '') + ' ' + ap; };
module.exports = { COFFEE: coffee.OPTIONS, coffeeScore: coffee.score, BARS, niceDate, niceTime, id, str, isDate, isTime, toMin, fromMin, DIETS, slotsOf, publicEvent, aggregate, timeOptions, ruleRank };
