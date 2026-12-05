// POST /api/close { id, adminKey, reopen? } -> closes responses, verifies restaurants, asks Claude for 5 picks + time summary
const { send, body } = require('../lib/http');
const { getEvent, saveEvent } = require('../lib/store');
const L = require('../lib/logic');
const places = require('../lib/places');
const ai = require('../lib/ai');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const b = await body(req); const ev = await getEvent(String(b.id || '').slice(0, 20)).catch(() => null);
  if (!ev) return send(res, 404, { error: 'Gathering not found.' });
  if (b.adminKey !== ev.adminKey) return send(res, 403, { error: 'Only the organizer can do this.' });
  if (b.reopen) { ev.status = 'open'; ev.rec = null; ev.final = null; await saveEvent(ev); return send(res, 200, { ok: true }); }
  if (!Object.keys(ev.responses).length) return send(res, 400, { error: 'Wait for at least one response.' });
  const agg = L.aggregate(ev), times = L.timeOptions(ev);
  let cands, placesSource, warn = [];
  try { const r = await places.findCandidates({ area: ev.area, budget: ev.budget, cuisines: agg.rankedCuisines, suggestions: agg.suggestions }); cands = r.list; placesSource = r.source; if (r.note) warn.push(r.note); }
  catch (e) { return send(res, 502, { error: 'Restaurant search failed: ' + e.message }); }
  if (!cands.length) return send(res, 502, { error: placesSource === 'osm' ? 'No restaurants with these cuisines found on OpenStreetMap near this area. Try a bigger area name (e.g. the city) or more cuisines, then close again.' : 'No well-rated restaurants found for these cuisines in this area. Try a broader area.' });
  let picks = null, summary = '', aiSource = 'rules', aiModel = '';
  try {
    const out = await ai.pickRestaurants({ ev, agg, cands, times });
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
  if (picks.some(p => p.rating)) picks.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0));
  // Photos only for the 5 shown restaurants (Google Places only): resolved once here, stored as a public image URL.
  picks = await Promise.all(picks.map(async p => { const { photoName, ...rest } = p; const photo = photoName ? await places.photoUrl(photoName) : ''; return photo ? { ...rest, photo } : rest; }));
  if (!summary) { const t = times.options[0]; summary = t ? `${times.everyone ? 'Everyone' : t.free.length + ' of ' + agg.people.length + ' people'} can make ${L.niceDate(t.date)}, ${L.niceTime(t.start)}–${L.niceTime(t.end)}.${t.notFree.length ? ' Missing: ' + t.notFree.join(', ') + '.' : ''}` : 'No time slot has anyone free yet.'; }
  ev.status = 'closed';
  ev.rec = { restaurants: picks, times: times.options, everyone: times.everyone, summary, agg: { cuisineVotes: agg.cuisineVotes, diets: agg.diets, notes: agg.notes }, source: { places: placesSource, ai: aiSource, model: aiModel }, warn, at: Date.now() };
  await saveEvent(ev); send(res, 200, { ok: true });
};
