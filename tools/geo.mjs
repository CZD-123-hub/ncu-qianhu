// Shared geo helpers: local metric frame centered on campus
export const ORIGIN = { lat: 28.6575, lon: 115.7963 }; // approx campus centroid
const R_LAT = 110574; // m per deg lat (approx at 28.6N)
const R_LON = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
// x = east (m), z = south (m)  (three.js: -z is north)
export const toLocal = (lat, lon) => ({ x: (lon - ORIGIN.lon) * R_LON, z: -(lat - ORIGIN.lat) * R_LAT });
export const toLatLon = (x, z) => ({ lat: ORIGIN.lat - z / R_LAT, lon: ORIGIN.lon + x / R_LON });

// web mercator tile pixel helpers
export const lon2px = (lon, zoom) => ((lon + 180) / 360) * 2 ** zoom * 256;
export const lat2px = (lat, zoom) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** zoom * 256;
};
export const px2lon = (px, zoom) => (px / 256 / 2 ** zoom) * 360 - 180;
export const px2lat = (py, zoom) => {
  const n = Math.PI - (2 * Math.PI * py) / 256 / 2 ** zoom;
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
};

export function loadOsm(raw) {
  const m = new Map();
  for (const e of raw.elements) m.set(e.type + e.id, e);
  return [...m.values()];
}
