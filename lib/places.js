// Restaurant search. Priority: Google Places (if GOOGLE_PLACES_API_KEY) -> OpenStreetMap (free, no key) -> demo data.
// OpenStreetMap: Nominatim (geocoding) + Overpass (restaurants). Usage policies:
//   https://operations.osmfoundation.org/policies/nominatim/  (identify the app, max 1 request/second)
//   https://wiki.openstreetmap.org/wiki/Overpass_API
const GKEY = process.env.GOOGLE_PLACES_API_KEY || '';
const PROVIDER = (process.env.PLACES_PROVIDER || '').toLowerCase(); // 'google' | 'osm' | 'demo' (optional override)
const UA = 'Gather group-dinner planner (student project; contact: ' + (process.env.CONTACT_EMAIL || 'not-set') + ')';
// Public Overpass servers are often busy (HTTP 429/502/504). Ask all of them at once and take the first good answer.
const OVERPASS = (process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : []).concat([
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
]);
async function overpass(q) {
  const ctrls = OVERPASS.map(() => new AbortController());
  const one = async (url, i) => {
    const t = setTimeout(() => ctrls[i].abort(), 22000);
    try {
      const r = await fetch(url, { method: 'POST', signal: ctrls[i].signal, headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json(); if (!Array.isArray(j.elements)) throw new Error('bad reply');
      return j;
    } catch (e) { throw new Error(e.name === 'AbortError' ? 'timeout' : e.message); } finally { clearTimeout(t); }
  };
  try { const j = await Promise.any(OVERPASS.map(one)); ctrls.forEach(c => c.abort()); return j; }
  catch (e) { const why = (e.errors || []).map(x => x.message).join(', '); throw new Error('Overpass busy (' + why + ')'); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- Google Places (New) ---------------- */
const FIELDS = ['places.id', 'places.displayName', 'places.formattedAddress', 'places.rating', 'places.userRatingCount', 'places.priceLevel', 'places.googleMapsUri', 'places.websiteUri', 'places.primaryTypeDisplayName', 'places.servesVegetarianFood', 'places.businessStatus', 'places.photos', 'places.regularOpeningHours.weekdayDescriptions'].join(',');
const PRICE = { PRICE_LEVEL_INEXPENSIVE: '$', PRICE_LEVEL_MODERATE: '$$', PRICE_LEVEL_EXPENSIVE: '$$$', PRICE_LEVEL_VERY_EXPENSIVE: '$$$$' };
const BUDGET_LEVELS = { '$': ['PRICE_LEVEL_INEXPENSIVE', 'PRICE_LEVEL_MODERATE'], '$$': ['PRICE_LEVEL_INEXPENSIVE', 'PRICE_LEVEL_MODERATE'], '$$$': ['PRICE_LEVEL_MODERATE', 'PRICE_LEVEL_EXPENSIVE'], '$$$$': ['PRICE_LEVEL_EXPENSIVE', 'PRICE_LEVEL_VERY_EXPENSIVE'] };
async function googleSearch(textQuery, budget, max = 8) {
  const body = { textQuery, maxResultCount: max }; if (BUDGET_LEVELS[budget]) body.priceLevels = BUDGET_LEVELS[budget];
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GKEY, 'X-Goog-FieldMask': FIELDS }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('Google Places error ' + r.status + ': ' + (await r.text()).slice(0, 200));
  return ((await r.json()).places || []).filter(p => !p.businessStatus || p.businessStatus === 'OPERATIONAL').map(p => ({
    placeId: p.id, name: p.displayName?.text || '', address: p.formattedAddress || '', rating: p.rating ?? null, reviews: p.userRatingCount ?? 0,
    price: PRICE[p.priceLevel] || '', mapsUri: p.googleMapsUri || '', website: p.websiteUri || '', type: p.primaryTypeDisplayName?.text || '', veg: p.servesVegetarianFood ?? null, diets: [],
    photoName: p.photos?.[0]?.name || '', photoBy: p.photos?.[0]?.authorAttributions?.[0]?.displayName || '',
    hours: (p.regularOpeningHours?.weekdayDescriptions || []).join('; ')
  }));
}
async function google({ area, budget, cuisines, suggestions }) {
  const seen = new Map(), add = (arr, tag) => arr.forEach(p => { if (p.placeId && !seen.has(p.placeId)) seen.set(p.placeId, { ...p, tag }); });
  for (const c of cuisines.slice(0, 3)) add(await googleSearch(`${c} restaurant in ${area}`, budget), c);
  for (const s of suggestions.slice(0, 5)) add(await googleSearch(`${s} ${area}`, null, 1), 'Suggested by a member');
  return [...seen.values()].filter(p => p.tag === 'Suggested by a member' || ((p.rating || 0) >= 4.0 && p.reviews >= 50));
}

/* ---------------- OpenStreetMap ---------------- */
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// cuisine word -> OSM `cuisine=` values that count as a match
const SYN = { 'middle eastern': ['lebanese', 'turkish', 'persian', 'middle_eastern', 'falafel', 'kebab', 'arab', 'israeli'], 'hot pot': ['hot_pot', 'hotpot', 'chinese'], american: ['american', 'burger', 'diner', 'steak_house', 'barbecue'], mediterranean: ['mediterranean', 'greek', 'lebanese', 'turkish', 'spanish'], indian: ['indian', 'nepalese', 'pakistani'], chinese: ['chinese', 'cantonese', 'sichuan', 'szechuan', 'dim_sum', 'taiwanese'], japanese: ['japanese', 'sushi', 'ramen'], korean: ['korean'], mexican: ['mexican', 'tex-mex', 'tacos'], italian: ['italian', 'pizza'] };
const matches = (osmCuisine, wanted) => { const vals = String(osmCuisine || '').toLowerCase().split(/[;,]/).map(x => x.trim()); const w = norm(wanted); const syn = SYN[w] || [w.replace(/ /g, '_')]; return vals.some(v => syn.includes(v) || v.replace(/_/g, ' ') === w); };
const DIET_KEYS = { 'diet:vegetarian': 'Vegetarian', 'diet:vegan': 'Vegan', 'diet:halal': 'Halal', 'diet:kosher': 'Kosher', 'diet:gluten_free': 'Gluten-free', 'diet:lactose_free': 'Dairy-free' };

async function geocode(area) {
  const u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + encodeURIComponent(area);
  const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' } });
  if (!r.ok) throw new Error('Location lookup failed (' + r.status + ')');
  const j = await r.json(); if (!j.length) throw new Error(`Couldn't find "${area}" on the map. Try a neighborhood plus city, e.g. "Upper West Side, New York".`);
  const [s, n, w, e] = j[0].boundingbox.map(Number); // south, north, west, east
  const latSpan = (n - s) * 111000, lonSpan = (e - w) * 111000 * Math.cos(+j[0].lat * Math.PI / 180);
  const radius = Math.round(Math.min(2500, Math.max(800, Math.max(latSpan, lonSpan) / 2)));
  return { lat: +j[0].lat, lon: +j[0].lon, radius, label: j[0].display_name };
}
// Nominatim fallback: returns Overpass-shaped elements ({type,id,lat,lon,tags}). Max 1 request/second.
async function nominatimRestaurants(g, cuisines) {
  const dLat = g.radius / 111000, dLon = g.radius / (111000 * Math.cos(g.lat * Math.PI / 180));
  const box = [g.lon - dLon, g.lat + dLat, g.lon + dLon, g.lat - dLat].map(x => x.toFixed(5)).join(',');
  const qs = ['restaurant', ...cuisines.slice(0, 3).map(c => c + ' restaurant')];
  const seen = new Map(); let ok = 0, last = '';
  for (const q of qs) {
    await sleep(1100);
    try {
      const u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=40&extratags=1&addressdetails=1&bounded=1&viewbox=' + box + '&q=' + encodeURIComponent(q);
      const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' } });
      if (!r.ok) { last = String(r.status); continue; }
      ok++;
      for (const x of await r.json()) {
        if (x.category !== 'amenity' || x.type !== 'restaurant' || !x.name) continue;
        const ad = x.address || {}, et = x.extratags || {};
        seen.set(x.osm_type + x.osm_id, { type: x.osm_type, id: x.osm_id, lat: +x.lat, lon: +x.lon,
          tags: { ...et, name: x.name, 'addr:housenumber': ad.house_number, 'addr:street': ad.road, 'addr:city': ad.city || ad.town || ad.suburb } });
      }
    } catch (e) { last = e.message; }
  }
  if (!ok) throw new Error(last || 'no reply');
  return [...seen.values()];
}
async function osm({ area, cuisines, suggestions }) {
  const g = await geocode(area);
  const sugg0 = suggestions.map(norm).filter(Boolean);
  const vals = [...new Set(cuisines.flatMap(c => SYN[norm(c)] || [norm(c).replace(/ /g, '_')]))].map(v => v.replace(/[^a-z0-9_-]/g, '')).filter(Boolean);
  const rx = s => s.replace(/[^a-z0-9 ]/g, '');
  const A = `(around:${g.radius},${g.lat},${g.lon})`, parts = [];
  if (vals.length) for (const t of ['node', 'way']) parts.push(`${t}["amenity"="restaurant"]["cuisine"~"${vals.join('|')}",i]${A};`);
  for (const sname of sugg0.slice(0, 5)) for (const t of ['node', 'way']) parts.push(`${t}["amenity"="restaurant"]["name"~"${rx(sname)}",i]${A};`);
  const q = `[out:json][timeout:20];(${parts.join('')});out center tags 200;`;
  let els;
  try { els = ((await overpass(q)).elements || []).filter(e => e.tags && e.tags.name); }
  catch (e1) {
    // Backup: Nominatim's own restaurant search inside the area box (slower, fewer results, but a different server).
    try { els = await nominatimRestaurants(g, cuisines); }
    catch (e2) { throw new Error('OpenStreetMap servers are busy right now. Wait a minute and click again. (' + e1.message + '; backup: ' + e2.message + ')'); }
  }
  const sugg = sugg0;
  const out = [];
  for (const e of els) {
    const t = e.tags, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    const tag = cuisines.find(c => matches(t.cuisine, c)) || (sugg.some(s => norm(t.name).includes(s) || s.includes(norm(t.name))) ? 'Suggested by a member' : '');
    if (!tag) continue;
    const addr = [[t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '), t['addr:city'] || t['addr:suburb']].filter(Boolean).join(', ');
    const diets = Object.entries(DIET_KEYS).filter(([k]) => t[k] === 'yes' || t[k] === 'only').map(([, v]) => v);
    out.push({
      placeId: 'osm-' + e.type + '-' + e.id, name: t.name, address: addr || `near ${lat.toFixed(4)}, ${lon.toFixed(4)}`, rating: null, reviews: 0, price: '',
      mapsUri: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr ? `${t.name} ${addr}` : `${lat},${lon}`),
      website: /^https:\/\//.test(t.website || t['contact:website'] || '') ? (t.website || t['contact:website']) : '',
      type: (t.cuisine || 'restaurant').replace(/_/g, ' ').replace(/;/g, ', '), veg: diets.includes('Vegetarian') || diets.includes('Vegan') ? true : null,
      diets, hours: t.opening_hours || '', wheelchair: t.wheelchair || '', tag,
      complete: (addr ? 1 : 0) + (t.website ? 1 : 0) + (t.opening_hours ? 1 : 0) + (t.phone ? 1 : 0)
    });
  }
  // keep the most complete listings per cuisine so the AI gets a manageable, informative list
  out.sort((a, b) => b.complete - a.complete);
  const per = {}; return out.filter(p => (per[p.tag] = (per[p.tag] || 0) + 1) <= 10).slice(0, 40);
}

/* ---------------- demo ---------------- */
function demo(area, cuisines) {
  const words = ['House', 'Kitchen', 'Table', 'Garden', 'Corner'], cs = cuisines.length ? cuisines : ['Restaurant'];
  return Array.from({ length: 10 }, (_, i) => { const c = cs[i % cs.length];
    return { placeId: 'demo-' + i, name: `${c} ${words[i % 5]} (demo)`, address: `${100 + i * 7} Example St, ${area}`, rating: +(4.1 + (i * 3 % 8) / 10).toFixed(1), reviews: 120 + i * 53, price: ['$$', '$', '$$$', '$$'][i % 4], mapsUri: '', website: '', type: c + ' restaurant', veg: i % 3 !== 1, diets: [], tag: c }; });
}

// Turn a Google photo reference into a public image URL (googleusercontent.com, no API key inside). 1 Place Photo call each.
async function photoUrl(name, w = 800) {
  if (!GKEY || !/^places\/[^/]+\/photos\/[\w-]+$/.test(name || '')) return '';
  try {
    const r = await fetch(`https://places.googleapis.com/v1/${name}/media?maxWidthPx=${w}&skipHttpRedirect=true`, { headers: { 'X-Goog-Api-Key': GKEY } });
    if (!r.ok) return ''; const j = await r.json(); return /^https:\/\//.test(j.photoUri || '') ? j.photoUri : '';
  } catch { return ''; }
}

async function findCandidates(opts) {
  const which = PROVIDER || (GKEY ? 'google' : 'osm');
  if (which === 'demo') return { source: 'demo', list: demo(opts.area, opts.cuisines) };
  if (which === 'google' && GKEY) {
    try { return { source: 'google', list: await google(opts) }; }
    catch (e) { if (PROVIDER === 'google') throw e; const r = { source: 'osm', list: await osm(opts) }; r.note = 'Google Places failed (' + e.message.slice(0, 80) + '), so OpenStreetMap was used.'; return r; }
  }
  return { source: 'osm', list: await osm(opts) };
}
module.exports = { findCandidates, demo, photoUrl };
