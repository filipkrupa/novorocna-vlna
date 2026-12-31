// place.js — the name of the village, town or region around a position. Only a coarse tile (about 300 km) is fetched, from
// our own site; the position itself never leaves the phone. Places: GeoNames, CC BY 4.0 (tools/geo.py).
const T = 3, R = Math.PI / 180;
export async function placeAt(lat, lon) {
  const near = new Set(); for (const a of [-.12, .12]) for (const b of [-.18, .18]) near.add(`${Math.floor((lat + a) / T)}_${Math.floor((((lon + b + 540) % 360) - 180) / T)}`);
  let best = null; const k = Math.cos(lat * R);
  await Promise.all([...near].map(async id => {
    const r = await fetch(new URL(`geo/g${id}.txt`, import.meta.url)).catch(() => null); if (!r || !r.ok) return; const [A, B] = id.split('_').map(Number), lines = (await r.text()).split('\n'), regions = lines[0].split('\t');
    for (let i = 1; i < lines.length; i++) { const f = lines[i].split('\t'), la = A * T + f[1] / 1000, lo = B * T + f[2] / 1000, km = Math.hypot(la - lat, (lo - lon) * k) * 111.2, p = +f[3], score = km / (1 + p * .16) + (p ? 0 : .6); if (!best || score < best.score) best = { name: f[0], region: regions[+f[4]] || '', km, score, pop: p }; }
  }));
  return best && best.km < 60 ? best : null;
}
