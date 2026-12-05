// Coffee amenities are evidence from provider fields, never inferred from search queries.
const OPTIONS = ['Catch up with friends', 'Study or work together', 'Coffee and pastries', 'No preference'];
function googleFeatures(p) {
  return { seating: p.dineIn === true || p.outdoorSeating === true, wifi: false,
    bakery: (p.types || []).includes('bakery'), desserts: p.servesDessert === true };
}
function osmFeatures(t) {
  const cuisine = String(t.cuisine || '').split(/[;,]/);
  return { seating: t.indoor_seating === 'yes' || t.outdoor_seating === 'yes' || Number(t['capacity:seats']) > 0,
    wifi: t.internet_access === 'wlan', bakery: t.shop === 'bakery',
    pastries: cuisine.some(v => ['cake','pastry','pastries'].includes(v.trim())) };
}
function labels(f = {}) {
  return [f.seating && 'Seating available', f.wifi && 'Wi-Fi available', f.bakery && 'Bakery café',
    f.pastries && 'Pastries available', f.desserts && 'Desserts available'].filter(Boolean);
}
function score(p, votes = {}) {
  const f = p.coffeeFeatures || {};
  return (votes[OPTIONS[0]] || 0) * (f.seating ? 3 : 0)
    + (votes[OPTIONS[1]] || 0) * ((f.wifi ? 4 : 0) + (f.seating ? 2 : 0))
    + (votes[OPTIONS[2]] || 0) * (f.bakery || f.pastries ? 4 : f.desserts ? 2 : 0);
}
function reason(p) {
  const facts = labels(p.coffeeFeatures);
  return facts.length ? facts.join(' · ') : 'Café option in the selected area; meetup amenities are not listed.';
}
function isOsmCafe(t) {
  return t.amenity === 'cafe' || (t.shop === 'bakery' && t['drink:coffee'] === 'yes');
}
module.exports = { OPTIONS, googleFeatures, osmFeatures, labels, score, reason, isOsmCafe };
