// POST /api/close { id, adminKey, reopen? } -> closes responses, verifies restaurants, asks Claude for 5 picks + time summary
const { send, body } = require('../lib/http');
const { getEvent, saveEvent } = require('../lib/store');
const S = require('../public/scenes');
const A = require('../lib/activities');
const L = require('../lib/logic');
const places = require('../lib/places');
const ai = require('../lib/ai');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const b = await body(req); const ev = await getEvent(String(b.id || '').slice(0, 20)).catch(() => null);
  if (!ev) return send(res, 404, { error: 'Gathering not found.' });
  if (b.adminKey !== ev.adminKey) return send(res, 403, { error: 'Only the organizer can do this.' });
  if (b.reopen) { ev.searchError = null; ev.status = 'open'; ev.rec = null; ev.final = null; await saveEvent(ev); return send(res, 200, { ok: true }); }
  if (!Object.keys(ev.responses).length) return send(res, 400, { error: 'Wait for at least one response.' });
  const agg = L.aggregate(ev), times = L.timeOptions(ev), noun = S.get(ev.act).venue + 's';
  let cands, placesSource, warn = [];
  try { const r = await places.findCandidates({ act: ev.act, area: ev.area, budget: ev.budget, cuisines: agg.rankedCuisines, preferenceVotes: agg.cuisineVotes, suggestions: agg.suggestions, dates: ev.dates }); cands = r.list; placesSource = r.source; if (r.note) warn.push(r.note); }
  catch (e) { ev.searchError = { code: 'SEARCH_FAILED', message: 'Venue search failed: ' + e.message }; await saveEvent(ev); return send(res, 502, { error: ev.searchError.message, code: ev.searchError.code }); }
  if (!cands.length) { ev.searchError = { code: 'NO_MATCHES', message: `No matching ${noun} found near this area. Edit the area or preferences and try again.` }; await saveEvent(ev); return send(res, 422, { error: ev.searchError.message, code: ev.searchError.code }); }
  ev.searchError = null;
  let picks = null, summary = '', aiSource = 'rules', aiModel = '';
  try {
    const out = A.active(ev.act) ? null : await ai.pickRestaurants({ ev, agg, cands, times });
    if (out && Array.isArray(out.restaurants)) {
      const byId = new Map(cands.map(c => [c.placeId, c]));
      const chosen = []; for (const x of out.restaurants) { const c = byId.get(x && x.placeId); if (c && !chosen.some(y => y.placeId === c.placeId)) chosen.push({ ...c, why: L.str(x.why, 200) }); }
      if (chosen.length >= 3) { picks = chosen.slice(0, 5); summary = L.str(out.summary, 500); aiSource = out._provider; aiModel = out._model; }
      else warn.push('AI answer did not match the verified list, so rules were used.');
    }
  } catch (e) { warn.push('AI unavailable (' + e.message.slice(0, 80) + '), so rules were used.'); }
  if (!picks) picks = L.ruleRank(cands, agg);
  if (picks.length < 5) { const extra = L.ruleRank(cands.filter(c => !picks.some(p => p.placeId === c.placeId)), agg); picks = picks.concat(extra).slice(0, 5); }
  // When ratings exist (Google Places), show the 5 picks from highest to lowest rating; ties broken by number of reviews.
  if (ev.act === 'coffee' || A.active(ev.act)) {
    // Keep evidence-based preference fit ahead of ratings, including AI-selected venues.
    picks = L.ruleRank(A.active(ev.act) ? cands : picks, agg);
    if (A.active(ev.act)) { summary = ''; aiSource = 'rules'; aiModel = ''; }
  } else if (picks.some(p => p.rating)) picks.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0));
  // Photos only for the 5 shown restaurants (Google Places only): resolved once here, stored as a public image URL.
  picks = await Promise.all(picks.map(async p => { const { photoName, ...rest } = p; const photo = photoName ? await places.photoUrl(photoName) : ''; return photo ? { ...rest, photo } : rest; }));
  if (!summary) { const t = times.options[0]; summary = t ? `${times.everyone ? 'Everyone' : t.free.length + ' of ' + agg.people.length + ' people'} can make ${L.niceDate(t.date)}, ${L.niceTime(t.start)}–${L.niceTime(t.end)}.${t.notFree.length ? ' Missing: ' + t.notFree.join(', ') + '.' : ''}` : 'No time slot has anyone free yet.'; }
  ev.status = 'closed';
  ev.rec = { restaurants: picks, times: times.options, everyone: times.everyone, summary, agg: { cuisineVotes: agg.cuisineVotes, diets: agg.diets, notes: agg.notes }, source: { places: placesSource, ai: aiSource, model: aiModel }, warn, at: Date.now() };
  await saveEvent(ev); send(res, 200, { ok: true });
};
