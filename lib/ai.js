// AI ranking. Priority: OpenAI (OPENAI_API_KEY, e.g. a school-issued key) -> Gemini (GEMINI_API_KEY, free tier, no card) -> Claude (ANTHROPIC_API_KEY) -> none (rules are used).
// Gemini docs: https://ai.google.dev/gemini-api/docs   Claude docs: https://docs.claude.com/en/api/messages
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const OPENAI_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const OPENAI_BASE = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY || '';
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

const parse = text => { const m = String(text || '').match(/\{[\s\S]*\}/); if (!m) throw new Error('No JSON in AI reply'); return JSON.parse(m[0]); };

async function openai(prompt) {
  const r = await fetch(OPENAI_BASE + '/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + OPENAI_KEY },
    body: JSON.stringify({ model: OPENAI_MODEL, temperature: 0.3, max_tokens: 1500, response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: 'You are a careful assistant that replies with JSON only.' }, { role: 'user', content: prompt }] })
  });
  if (!r.ok) throw new Error('OpenAI API error ' + r.status + ': ' + (await r.text()).slice(0, 200));
  const j = await r.json();
  return parse(j.choices?.[0]?.message?.content);
}
async function gemini(prompt) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.3 } })
  });
  if (!r.ok) throw new Error('Gemini API error ' + r.status + ': ' + (await r.text()).slice(0, 200));
  const j = await r.json();
  return parse((j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(''));
}
async function claude(prompt) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: ANTHROPIC_MODEL, max_tokens: 1500, messages: [{ role: 'user', content: prompt }] })
  });
  if (!r.ok) throw new Error('Anthropic API error ' + r.status + ': ' + (await r.text()).slice(0, 200));
  const j = await r.json();
  return parse((j.content || []).filter(b => b.type === 'text').map(b => b.text).join(''));
}
const provider = () => OPENAI_KEY ? { name: 'openai', model: OPENAI_MODEL, call: openai } : GEMINI_KEY ? { name: 'gemini', model: GEMINI_MODEL, call: gemini } : ANTHROPIC_KEY ? { name: 'claude', model: ANTHROPIC_MODEL, call: claude } : null;

// The AI picks 5 restaurants ONLY from the verified candidate list and explains; the caller validates the ids.
async function pickRestaurants({ ev, agg, cands, times }) {
  const p = provider(); if (!p) return null;
  const data = {
    activity: ev.act || 'meal', gathering: ev.title, area: ev.area, budgetPerPerson: ev.budget, people: agg.people,
    cuisineVotes: agg.cuisineVotes, dietaryNeeds: agg.diets, dietNotes: agg.notes, memberSuggestions: agg.suggestions,
    candidates: cands.map(c => ({ placeId: c.placeId, name: c.name, cuisine: c.type, coffeeFeatures: c.coffeeFeatures, preferenceFit: ev.act === 'coffee' ? require('./coffee').score(c, agg.cuisineVotes) : undefined, matchedCuisine: c.tag, rating: c.rating, reviews: c.reviews || undefined, price: c.price || undefined, dietTags: c.diets && c.diets.length ? c.diets : undefined, hasWebsite: !!c.website, openingHours: c.hours || undefined, address: c.address })),
    bestTimes: times.options.map(t => ({ date: t.date, start: t.start, end: t.end, free: t.free, notFree: t.notFree }))
  };
  const prompt = `You help a group choose a ${ev.act === 'coffee' ? 'café for a coffee meetup' : ev.act === 'drinks' ? 'bar for drinks' : 'restaurant'}. ${ev.act === 'coffee' ? 'The cuisineVotes represent café meetup intentions. Prioritize preferenceFit: seating for catching up, Wi-Fi and seating for study/work, bakery/pastries or desserts for coffee and pastries. Unknown amenities do not exclude a café. No preference means no amenity bias. Only coffeeFeatures provide evidence for amenity claims; never infer Wi-Fi, quietness, outlets, seating, pastries, or suitability for studying from a query or venue name.' : ''} ${ev.act === 'drinks' ? 'The cuisineVotes and matchedCuisine fields represent bar-style preferences. No preference means any bar style is acceptable. Respect requests for alcohol-free options, but do not claim amenities that are not verified.' : ''} Choose up to 5 venues from "candidates" (use their placeId; never invent places).
Priorities: 1) respect dietary needs and allergies (prefer places whose dietTags cover them), 2) when ratings exist, strongly prefer the highest-rated places with many reviews, 3) match the most-voted ${ev.act === 'coffee' ? 'café meetup intentions' : ev.act === 'drinks' ? 'bar styles' : 'cuisines'}, 4) fit the budget, 5) if there are no ratings, prefer more complete listings (address, website, opening hours), 6) include a member suggestion if it fits. Mention the rating in each "why" when it exists.
Also write one short summary of the best time using bestTimes (say plainly if no time works for everyone and who is missing).
Return JSON only:
{"restaurants":[{"placeId":"","why":"one sentence: preference fit, dietary needs, anything notable"}],"summary":"2-3 sentences for the organizer"}

DATA:
${JSON.stringify(data)}`;
  const out = await p.call(prompt);
  return { ...out, _provider: p.name, _model: p.model };
}
module.exports = { pickRestaurants, provider };
