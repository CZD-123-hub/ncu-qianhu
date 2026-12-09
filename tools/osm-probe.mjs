// Probe OSM for Nanchang University features
const endpoints = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];
const q = `[out:json][timeout:90];
nwr["name"~"南昌大学|Nanchang University"](28.55,115.70,28.75,115.90);
out center tags;`;

for (const ep of endpoints) {
  try {
    const res = await fetch(ep, {
      method: 'POST',
      headers: { 'User-Agent': 'ncu-campus-research/0.1', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=' + encodeURIComponent(q),
    });
    const text = await res.text();
    if (!res.ok) { console.log(ep, res.status, text.slice(0, 200)); continue; }
    const j = JSON.parse(text);
    console.log('endpoint', ep, 'elements', j.elements.length);
    for (const e of j.elements) {
      const c = e.center || e;
      console.log(e.type, e.id, e.tags.name, e.tags.amenity || e.tags.building || '', c.lat?.toFixed(5), c.lon?.toFixed(5));
    }
    break;
  } catch (err) {
    console.log(ep, 'ERR', err.message);
  }
}
