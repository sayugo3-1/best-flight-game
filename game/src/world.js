// Dunia THERMAL: lembah sawah terasering prosedural, gunung, desa, thermal.
// Ketinggian terrain analitik (bisa ditanya fisika & renderer sama persis),
// petak sawah mengikuti kontur, sungai membelah lembah, lapangan desa datar.
import { FIELD, SEASONS, SORTIES, GLIDERS } from './config.js';
import { hash2, mulberry } from './random.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Sungai berkelok di dasar lembah: x pusat sungai pada z tertentu. */
export function riverX(z) { return Math.sin(z * 0.0011) * 260 + Math.sin(z * 0.00037 + 1.7) * 180; }

/** Ketinggian mentah (sebelum terasering) dalam meter. */
export function rawHeight(x, z) {
  const ax = Math.abs(x);
  // Dinding lembah: gunung naik di timur & barat, makin tinggi ke utara.
  const wall = 620 * Math.pow(clamp(ax / 2100, 0, 1.6), 2.4);
  const north = 130 * smooth(600, 3800, z);
  const ridge = 90 * Math.sin(x * 0.0016 + z * 0.0009) * smooth(500, 1500, ax)
    + 55 * Math.sin(z * 0.0021 - x * 0.0008) * smooth(700, 1800, ax);
  const hills = 46 * Math.sin(x * 0.0028 + 2.0) * Math.cos(z * 0.0022)
    + 26 * Math.sin((x + z) * 0.0045);
  const floor = 38 + 0.012 * Math.max(0, z);
  let h = floor + wall + north + ridge + hills * smooth(120, 900, ax);
  // Lembah sungai dipahat lebih rendah.
  const dRiver = Math.abs(x - riverX(z));
  h -= 26 * Math.exp(-(dRiver * dRiver) / (2 * 130 * 130));
  // Lapangan desa diratakan.
  const dField = Math.hypot(x - FIELD.x, (z - FIELD.z) * 0.55);
  h = lerp(34, h, smooth(150, 420, dField));
  return h;
}

/** Ketinggian akhir: lereng sawah diterasering (tangga kontur 7 m). */
export function terrainHeight(x, z) {
  const h = rawHeight(x, z);
  const ax = Math.abs(x);
  // Terasering hanya di lereng sawah (bukan gunung tinggi, bukan dasar sungai).
  const terraceZone = smooth(90, 320, ax) * (1 - smooth(430, 640, h)) * smooth(46, 78, h);
  if (terraceZone <= 0.001) return h;
  const step = 7;
  const q = Math.floor(h / step) * step + step * 0.5;
  return lerp(h, q, terraceZone * 0.92);
}

/** Gradien terrain (untuk ridge lift & bayangan lereng). */
export function terrainGradient(x, z) {
  const e = 18;
  return {
    gx: (terrainHeight(x + e, z) - terrainHeight(x - e, z)) / (2 * e),
    gz: (terrainHeight(x, z + e) - terrainHeight(x, z - e)) / (2 * e),
  };
}

/** Apakah titik ini petak sawah terasering (untuk warna renderer). */
export function isTerrace(x, z, h) {
  return Math.abs(x) > 110 && h > 52 && h < 520;
}

// --- Thermal: kolom udara naik di atas sawah yang menghangat ---
export function makeThermals(sortie, season) {
  const rnd = mulberry(1000 + sortie.id * 77);
  const list = [];
  const anchors = [[-350, 650], [420, 900], [-700, 1400], [250, 1650], [900, 1900],
    [-1050, 2250], [0, 2400], [1200, 1100], [-1250, 900], [650, 2750], [-450, 3050], [150, 700]];
  for (let i = 0; i < anchors.length; i += 1) {
    const [ax, az] = anchors[i];
    list.push({
      id: i,
      x: ax + (rnd() - 0.5) * 220,
      z: az + (rnd() - 0.5) * 220,
      radius: 130 + rnd() * 90,
      strength: (2.1 + rnd() * 1.7) * season.thermal,
      phase: rnd() * Math.PI * 2,
      birds: 5 + Math.floor(rnd() * 4),
    });
  }
  return list;
}

/** Lift thermal (m/dtk) di titik pesawat; melemah dekat tanah & dasar awan. */
export function thermalLift(thermals, x, y, z) {
  let lift = 0; let nearest = null; let nearestD = 1e9;
  for (const t of thermals) {
    const d = Math.hypot(x - t.x, z - t.z);
    if (d < nearestD) { nearestD = d; nearest = t; }
    if (d < t.radius * 1.6) {
      const core = Math.exp(-(d * d) / (t.radius * t.radius * 0.55));
      const heightFade = smooth(60, 220, y) * (1 - smooth(980, 1180, y) * 0.75);
      lift += t.strength * core * heightFade;
    }
  }
  return { lift, nearest, nearestD };
}

/** Ridge lift: angin menabrak lereng gunung lalu naik di sisi windward. */
export function ridgeLift(x, y, z, wind) {
  const g = terrainGradient(x, z);
  const agl = y - terrainHeight(x, z);
  if (agl > 260) return 0;
  const upslope = -(wind.x * g.gx + wind.z * g.gz); // angin menuju lereng naik
  if (upslope <= 0) return upslope * 0.35 * (1 - agl / 260); // sink sisi bayangan
  return Math.min(3.2, upslope * 1.15) * (1 - agl / 300);
}

// --- Desa, pohon, awan: penempatan deterministik dari hash petak ---
export function villages() {
  return [
    { x: 150, z: -40, n: 26, seed: 11 }, { x: -210, z: 420, n: 18, seed: 23 },
    { x: 640, z: 980, n: 20, seed: 37 }, { x: -760, z: 1500, n: 16, seed: 41 },
    { x: 380, z: 2050, n: 15, seed: 53 }, { x: -420, z: 2600, n: 14, seed: 67 },
    { x: 1050, z: 2400, n: 13, seed: 71 }, { x: -1150, z: 700, n: 12, seed: 83 },
  ];
}

export function housesNear(cx, cz, radius) {
  const out = [];
  for (const v of villages()) {
    if (Math.hypot(v.x - cx, v.z - cz) > radius + 320) continue;
    const rnd = mulberry(v.seed * 131);
    for (let i = 0; i < v.n; i += 1) {
      const a = rnd() * Math.PI * 2; const r = 30 + rnd() * 190;
      const x = v.x + Math.cos(a) * r; const z = v.z + Math.sin(a) * r * 0.8;
      out.push({ x, z, y: terrainHeight(x, z), rot: rnd() * Math.PI, s: 0.8 + rnd() * 0.7, tone: rnd() });
    }
  }
  return out;
}

export function treesNear(cx, cz, radius) {
  const out = [];
  const cell = 90;
  const x0 = Math.floor((cx - radius) / cell); const x1 = Math.floor((cx + radius) / cell);
  const z0 = Math.floor((cz - radius) / cell); const z1 = Math.floor((cz + radius) / cell);
  for (let gx = x0; gx <= x1; gx += 1) {
    for (let gz = z0; gz <= z1; gz += 1) {
      const hsh = hash2(gx, gz);
      if (hsh < 0.42) continue;
      const x = gx * cell + hash2(gx + 9, gz) * cell;
      const z = gz * cell + hash2(gx, gz + 9) * cell;
      const y = terrainHeight(x, z);
      if (y > 560 || Math.abs(x) < 90) continue;
      if (Math.hypot(x - FIELD.x, z - FIELD.z) < 190) continue;
      out.push({ x, z, y, s: 0.7 + hsh * 0.9, palm: hsh > 0.86 });
    }
  }
  return out;
}

export function cloudsFor(sortieId) {
  const rnd = mulberry(500 + sortieId * 31);
  const out = [];
  for (let i = 0; i < 26; i += 1) {
    out.push({
      x: (rnd() - 0.5) * 5200, z: rnd() * 4600 - 600,
      y: 1050 + rnd() * 420, s: 130 + rnd() * 260, drift: 0.6 + rnd(),
    });
  }
  return out;
}

// --- Keadaan permainan & simpanan ---
export function loadSave() {
  try {
    const raw = localStorage.getItem('thermal-save-v1');
    if (raw) return JSON.parse(raw);
  } catch (e) { /* mode privat: main tanpa simpanan */ }
  return { points: 0, refits: [], feats: [], done: {}, best: {} };
}

export function storeSave(save) {
  try { localStorage.setItem('thermal-save-v1', JSON.stringify(save)); } catch (e) { /* abaikan */ }
}

export function newFlight(sortie, glider, difficulty, save) {
  const season = SEASONS[sortie.season];
  const wind = {
    x: Math.sin(season.windDir) * season.windSpeed,
    z: Math.cos(season.windDir) * season.windSpeed,
  };
  return {
    sortie, glider, season, difficulty, wind,
    thermals: makeThermals(sortie, season),
    clouds: cloudsFor(sortie.id),
    rings: sortie.rings.map((r, i) => ({ x: r[0], z: r[1], y: r[2], r: sortie.ringR * difficulty.ringMul, done: false, idx: i })),
    nextRing: 0,
    plane: {
      x: 0, y: sortie.startAlt, z: -420, heading: 0, speed: glider.bestSpeed + 4,
      pitch: -0.04, bank: 0, vario: 0, agl: 0, stalled: false, buffet: 0,
    },
    time: 0, state: 'fly', camMode: 'chase', camOrbit: 0, camPitch: 0,
    stats: {
      maxAlt: sortie.startAlt, minAgl: 9999, maxSpeed: 0, thermalsUsed: new Set(),
      bestThermal: 0, ridgeGain: 0, stalls: 0, lowSaveArmed: false, lowSaveDone: false,
      route: [], landQuality: null, cause: '', score: 0, points: 0,
    },
    toasts: [], save,
    refits: new Set(save.refits),
  };
}

export function sortieById(id) { return SORTIES.find((s) => s.id === id) || SORTIES[0]; }
export function gliderById(id) { return GLIDERS.find((g) => g.id === id) || GLIDERS[1]; }
export { clamp, lerp, smooth };
