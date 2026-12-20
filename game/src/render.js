// Renderer THERMAL: dunia 3D prosedural di canvas 2D, tanpa pustaka.
// Lembah sawah terasering hijau-emas mengikuti kontur, sungai, desa beratap
// genteng, pohon, gunung berlapis kabut, langit fajar/siang/senja per musim,
// kolom thermal berb burung berputar, ring cekpoin menyala, bayangan glider.
import { FIELD } from './config.js';
import { terrainHeight, riverX, housesNear, treesNear, clamp, lerp } from './world.js';
import { hash2 } from './random.js';

const TAU = Math.PI * 2;

export function makeCamera(flight, W, H) {
  const p = flight.plane;
  const cockpit = flight.camMode === 'cockpit';
  const yaw = p.heading + flight.camOrbit;
  const dist = cockpit ? 0 : 31;
  const camX = p.x - Math.sin(yaw) * dist;
  const camZ = p.z - Math.cos(yaw) * dist;
  const camY = p.y + (cockpit ? 1.1 : 7.5) + flight.camPitch * 14;
  const pitch = (cockpit ? 0.06 : 0.215) - flight.camPitch * 0.35 - p.pitch * 0.35;
  const f = H * 1.12;
  const dirX = Math.sin(yaw); const dirZ = Math.cos(yaw);
  const rightX = Math.cos(yaw); const rightZ = -Math.sin(yaw);
  const cosP = Math.cos(pitch); const sinP = Math.sin(pitch);
  return {
    W, H, f, yaw, pitch, cockpit, x: camX, y: camY, z: camZ,
    horizonY: H / 2 - f * Math.tan(pitch),
    project(x, y, z) {
      const rx = x - camX; const ry = y - camY; const rz = z - camZ;
      const fwd = rx * dirX + rz * dirZ;
      const right = rx * rightX + rz * rightZ;
      const zc = fwd * cosP - ry * sinP;
      if (zc < 4) return null;
      const yc = fwd * sinP + ry * cosP;
      return { x: W / 2 + (f * right) / zc, y: H / 2 - (f * yc) / zc, d: zc, s: f / zc };
    },
  };
}

function mix(c1, c2, t) {
  return [Math.round(lerp(c1[0], c2[0], t)), Math.round(lerp(c1[1], c2[1], t)), Math.round(lerp(c1[2], c2[2], t))];
}
function css(c, a = 1) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

const PADDY = [
  [106, 168, 79], [127, 184, 79], [147, 194, 78], [168, 204, 94],
  [217, 184, 74], [201, 168, 62], [92, 156, 84], [184, 196, 82],
];
const WATER_PADDY = [168, 205, 196];

function terrainColor(x, z, h, slope, season) {
  const dRiver = Math.abs(x - riverX(z));
  let c;
  if (dRiver < 34 && h < 95) {
    c = mix(hexRgb(season.water), [84, 150, 160], 0.45); // sungai memantulkan langit
  } else if (Math.abs(x) > 105 && h > 50 && h < 730 && slope < 1.05) {
    // Petak sawah terasering: warna dari tingkat kontur + hash petak.
    const level = Math.floor(h / 7);
    const cell = hash2(Math.floor(x / 150), Math.floor(z / 150) + level);
    if (cell > 0.93) c = mix(WATER_PADDY, hexRgb(season.water), 0.55); // petak berair
    else {
      // Pita kontur: tiap tingkat teras beda warna jelas (hijau -> emas).
      const band = PADDY[Math.abs(level) % PADDY.length];
      c = mix(band, PADDY[Math.abs(level + 3) % PADDY.length], cell * 0.3);
    }
    if (slope > 0.3) c = mix(c, [74, 96, 50], 0.62); // dinding teras gelap
  } else if (h >= 730) {
    const cell = hash2(Math.floor(x / 170), Math.floor(z / 170));
    c = mix([66, 108, 78], [118, 132, 142], clamp((h - 730) / 380, 0, 1));
    c = mix(c, [52, 92, 66], cell * 0.45);
    if (slope > 0.9) c = mix(c, [112, 106, 98], 0.55);
  } else if (h > 300) {
    c = mix([84, 138, 78], [66, 108, 72], clamp((h - 300) / 240, 0, 1));
  } else {
    const cell = hash2(Math.floor(x / 120), Math.floor(z / 120));
    c = mix([116, 176, 88], [150, 192, 92], cell);
    if (cell > 0.82) c = [196, 178, 84];
  }
  const patch = hash2(Math.floor(x / 140), Math.floor(z / 140));
  c = mix(c, [58, 96, 58], patch * 0.2);
  const shade = clamp(0.82 + slope * 0.35, 0.7, 1.12) * season.light;
  return [clamp(c[0] * shade, 0, 255), clamp(c[1] * shade, 0, 255), clamp(c[2] * shade, 0, 255)];
}

function drawSky(ctx, cam, flight, time) {
  const { W, H } = cam;
  const season = flight.season;
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(1, cam.horizonY + H * 0.22));
  grad.addColorStop(0, season.sky[0]);
  grad.addColorStop(0.45, season.sky[1]);
  grad.addColorStop(0.78, season.sky[2]);
  grad.addColorStop(1, season.sky[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Matahari di timur (fajar/siang) bergeser ke barat saat senja.
  const sunAz = flight.sortie.season === 2 ? -1.85 : 1.25;
  let rel = sunAz - cam.yaw;
  while (rel > Math.PI) rel -= TAU;
  while (rel < -Math.PI) rel += TAU;
  if (Math.abs(rel) < 1.35) {
    const sx = W / 2 + Math.tan(rel) * cam.f;
    const sy = cam.horizonY - Math.tan(season.sunEl) * cam.f * 0.55;
    const antiGlare = flight.refits.has('kaca') ? 0.35 : 1;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, H * 0.52);
    glow.addColorStop(0, `rgba(255,236,190,${0.85 * antiGlare})`);
    glow.addColorStop(0.18, `rgba(255,205,130,${0.42 * antiGlare})`);
    glow.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.beginPath();
    ctx.arc(sx, sy, H * 0.035, 0, TAU);
    ctx.fillStyle = season.sun;
    ctx.fill();
  }

  // Punggung gunung jauh berlapis kabut (paralaks dari arah pandang).
  const layers = [
    { amp: 0.125, base: 0.015, col: mix(hexRgb(season.sky[1]), [76, 104, 116], 0.6), seed: 3.1 },
    { amp: 0.08, base: 0.0, col: mix([86, 118, 104], season.fog, 0.38), seed: 7.7 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(-4, H);
    for (let sx = -4; sx <= W + 4; sx += 14) {
      const ang = cam.yaw + Math.atan((sx - W / 2) / cam.f);
      const prof = Math.abs(Math.sin(ang * 3 + layer.seed)) * 0.5
        + Math.abs(Math.sin(ang * 7.3 + layer.seed * 2)) * 0.3
        + Math.abs(Math.sin(ang * 17.7 + layer.seed * 5)) * 0.2;
      const y = cam.horizonY + H * layer.base - prof * H * layer.amp;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(W + 4, H);
    ctx.closePath();
    ctx.fillStyle = css(layer.col, 0.62);
    ctx.fill();
  }
  void time;
}

function drawClouds(ctx, cam, flight, time) {
  for (const cloud of flight.clouds) {
    const driftX = cloud.x + Math.sin(time * 0.01 * cloud.drift) * 60 + flight.wind.x * time * 0.35;
    const pt = cam.project(driftX, cloud.y, cloud.z);
    if (!pt || pt.d > 5200) continue;
    const w = cloud.s * pt.s * 1.35;
    if (w < 26 || pt.x < -w || pt.x > cam.W + w) continue;
    const warm = flight.sortie.season === 1 ? '255,252,244' : '255,226,196';
    ctx.fillStyle = `rgba(${warm},0.82)`;
    for (const [ox, oy, r] of [[-0.32, 0.08, 0.34], [0, -0.1, 0.46], [0.34, 0.06, 0.36], [0.12, 0.14, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(pt.x + ox * w, pt.y + oy * w * 0.42, r * w, r * w * 0.42, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(210,170,150,0.35)';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y + w * 0.13, w * 0.46, w * 0.09, 0, 0, TAU);
    ctx.fill();
  }
}

function drawTerrain(ctx, cam, flight) {
  const p = flight.plane;
  const step = 46;
  const extent = 1750;
  const cx = Math.round(cam.x / step) * step;
  const cz = Math.round(cam.z / step) * step;
  const n = Math.ceil(extent / step);
  // Ketinggian simpul grid sekali saja.
  const heights = new Float32Array((2 * n + 1) * (2 * n + 1));
  for (let i = -n; i <= n; i += 1) {
    for (let j = -n; j <= n; j += 1) {
      heights[(i + n) * (2 * n + 1) + (j + n)] = terrainHeight(cx + i * step, cz + j * step);
    }
  }
  const quads = [];
  for (let i = -n; i < n; i += 1) {
    for (let j = -n; j < n; j += 1) {
      const x = cx + i * step; const z = cz + j * step;
      const mx = x + step / 2; const mz = z + step / 2;
      const dx = mx - cam.x; const dz = mz - cam.z;
      const fwd = dx * Math.sin(cam.yaw) + dz * Math.cos(cam.yaw);
      if (fwd < -step) continue;
      const dist = Math.hypot(dx, dz);
      if (dist > extent) continue;
      quads.push({ i, j, x, z, dist });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  const fog = flight.season.fog;
  for (const q of quads) {
    const h00 = heights[(q.i + n) * (2 * n + 1) + (q.j + n)];
    const h10 = heights[(q.i + 1 + n) * (2 * n + 1) + (q.j + n)];
    const h11 = heights[(q.i + 1 + n) * (2 * n + 1) + (q.j + 1 + n)];
    const h01 = heights[(q.i + n) * (2 * n + 1) + (q.j + 1 + n)];
    const pts = [
      cam.project(q.x, h00, q.z), cam.project(q.x + step, h10, q.z),
      cam.project(q.x + step, h11, q.z + step), cam.project(q.x, h01, q.z + step),
    ];
    if (pts.some((pt) => !pt)) continue;
    const hAvg = (h00 + h10 + h11 + h01) / 4;
    const slope = Math.max(Math.abs(h10 - h00), Math.abs(h01 - h00)) / step;
    let col = terrainColor(q.x + step / 2, q.z + step / 2, hAvg, slope, flight.season);
    const aspect = clamp(1 + ((h00 - h10) / step) * 0.42 + ((h00 - h01) / step) * 0.18, 0.68, 1.3);
    col = [clamp(col[0] * aspect, 0, 255), clamp(col[1] * aspect, 0, 255), clamp(col[2] * aspect, 0, 255)];
    const fogT = clamp((q.dist - 1050) / 2100, 0, 0.5);
    col = mix(col, fog, fogT);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k < 4; k += 1) ctx.lineTo(pts[k].x, pts[k].y);
    ctx.closePath();
    ctx.fillStyle = css(col);
    ctx.fill();
    const levelEdge = Math.floor(h00 / 7) !== Math.floor(h11 / 7)
      || Math.floor(h10 / 7) !== Math.floor(h01 / 7);
    if (q.dist < 1250) {
      ctx.strokeStyle = levelEdge
        ? `rgba(52,80,40,${0.42 * (1 - q.dist / 1500)})`
        : `rgba(46,72,38,${0.13 * (1 - q.dist / 1250)})`;
      ctx.lineWidth = levelEdge ? 1.6 : 1;
      ctx.stroke();
    }
  }
  void p;
}

function drawField(ctx, cam, flight) {
  const hw = FIELD.width / 2; const hl = FIELD.length / 2;
  const corners = [
    [FIELD.x - hw, FIELD.z - hl], [FIELD.x + hw, FIELD.z - hl],
    [FIELD.x + hw, FIELD.z + hl], [FIELD.x - hw, FIELD.z + hl],
  ].map(([x, z]) => cam.project(x, terrainHeight(x, z) + 0.6, z));
  if (corners.some((c) => !c)) return;
  ctx.beginPath();
  corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath();
  ctx.fillStyle = '#b7a06a';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,250,230,0.95)';
  ctx.lineWidth = Math.max(1.5, corners[0].s * 1.1);
  ctx.stroke();
  // Garis tengah + tanda titik tengah (bullseye).
  const a = cam.project(FIELD.x, 35, FIELD.z - hl + 14);
  const b = cam.project(FIELD.x, 35, FIELD.z + hl - 14);
  if (a && b) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.setLineDash([10, 9]);
    ctx.lineWidth = Math.max(1.5, a.s * 0.8);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
  }
  const c = cam.project(FIELD.x, 35.4, FIELD.z);
  if (c) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 25 * c.s, 25 * c.s * 0.34, 0, 0, TAU);
    ctx.strokeStyle = '#c8432b';
    ctx.lineWidth = Math.max(2, c.s * 1.4);
    ctx.stroke();
  }
  // Windsock: tiang + kerucut oranye mengikuti angin.
  const base = cam.project(FIELD.x + hw + 9, 34, FIELD.z - 40);
  const top = cam.project(FIELD.x + hw + 9, 47, FIELD.z - 40);
  if (base && top) {
    ctx.strokeStyle = '#e8e4da';
    ctx.lineWidth = Math.max(1.5, base.s);
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    const wx = flight.wind.x; const wz = flight.wind.z;
    const tip = cam.project(FIELD.x + hw + 9 + wx * 1.6, 46.2, FIELD.z - 40 + wz * 1.6);
    if (tip) {
      ctx.beginPath();
      ctx.moveTo(top.x, top.y - 3 * top.s);
      ctx.lineTo(tip.x, tip.y);
      ctx.lineTo(top.x, top.y + 3 * top.s);
      ctx.closePath();
      ctx.fillStyle = '#e2703a';
      ctx.fill();
    }
  }
}

function drawObjects(ctx, cam, flight, time) {
  const p = flight.plane;
  const items = [];
  for (const h of housesNear(p.x, p.z, 1500)) {
    const pt = cam.project(h.x, h.y, h.z);
    if (pt && pt.d < 2400) items.push({ kind: 'house', pt, obj: h });
  }
  for (const t of treesNear(p.x, p.z, 1250)) {
    const pt = cam.project(t.x, t.y, t.z);
    if (pt && pt.d < 1900) items.push({ kind: 'tree', pt, obj: t });
  }
  items.sort((a, b) => b.pt.d - a.pt.d);
  for (const { kind, pt, obj } of items) {
    if (pt.x < -90 || pt.x > cam.W + 90 || pt.y < -60 || pt.y > cam.H + 60) continue;
    const fogA = clamp(1 - (pt.d - 900) / 1600, 0.25, 1);
    ctx.globalAlpha = fogA;
    if (kind === 'house') {
      const w = 17 * obj.s * pt.s; const hgt = 10 * obj.s * pt.s;
      if (w < 3) { ctx.globalAlpha = 1; continue; }
      ctx.fillStyle = obj.tone > 0.5 ? '#f0e2c4' : '#e4d2ae';
      ctx.fillRect(pt.x - w / 2, pt.y - hgt, w, hgt);
      ctx.beginPath();
      ctx.moveTo(pt.x - w * 0.62, pt.y - hgt);
      ctx.lineTo(pt.x, pt.y - hgt - w * 0.42);
      ctx.lineTo(pt.x + w * 0.62, pt.y - hgt);
      ctx.closePath();
      ctx.fillStyle = obj.tone > 0.72 ? '#8a4a34' : '#b0552f';
      ctx.fill();
      if (w > 15) {
        ctx.fillStyle = flight.sortie.season === 1 ? '#5a6a72' : '#ffd98a';
        ctx.fillRect(pt.x - w * 0.16, pt.y - hgt * 0.62, w * 0.13, hgt * 0.3);
        ctx.fillRect(pt.x + w * 0.08, pt.y - hgt * 0.62, w * 0.13, hgt * 0.3);
      }
    } else {
      const hgt = (obj.palm ? 15 : 13) * obj.s * pt.s;
      if (hgt < 3) { ctx.globalAlpha = 1; continue; }
      ctx.strokeStyle = '#5d4630';
      ctx.lineWidth = Math.max(1, pt.s * 0.8);
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x, pt.y - hgt * 0.55); ctx.stroke();
      if (obj.palm) {
        ctx.strokeStyle = '#3f7d44';
        ctx.lineWidth = Math.max(1.2, pt.s * 0.9);
        for (let k = 0; k < 6; k += 1) {
          const a = (k / 6) * TAU + obj.s;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y - hgt * 0.55);
          ctx.quadraticCurveTo(
            pt.x + Math.cos(a) * hgt * 0.34, pt.y - hgt * 0.55 - hgt * 0.22,
            pt.x + Math.cos(a) * hgt * 0.5, pt.y - hgt * 0.55 - hgt * 0.05,
          );
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = '#2f6b3a';
        for (const [ox, oy, r] of [[0, 0.78, 0.34], [-0.2, 0.6, 0.26], [0.2, 0.62, 0.27]]) {
          ctx.beginPath();
          ctx.arc(pt.x + ox * hgt, pt.y - oy * hgt, r * hgt, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(140,190,90,0.55)';
        ctx.beginPath();
        ctx.arc(pt.x - hgt * 0.1, pt.y - hgt * 0.86, hgt * 0.2, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  void time;
}

function drawBird(ctx, x, y, s, flap, dark) {
  const w = Math.max(4, s);
  const lift = Math.sin(flap) * w * 0.45;
  ctx.strokeStyle = dark ? 'rgba(38,34,40,0.92)' : 'rgba(250,246,235,0.95)';
  ctx.lineWidth = Math.max(1.4, w * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w, y - lift);
  ctx.quadraticCurveTo(x - w * 0.4, y + w * 0.12, x, y);
  ctx.quadraticCurveTo(x + w * 0.4, y + w * 0.12, x + w, y - lift);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1.2, w * 0.14), 0, TAU);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fill();
}

function drawThermals(ctx, cam, flight, time) {
  const p = flight.plane;
  const sorted = flight.thermals
    .map((t) => ({ t, d: Math.hypot(t.x - p.x, t.z - p.z) }))
    .filter((e) => e.d < 2100)
    .sort((a, b) => b.d - a.d);
  for (const { t, d } of sorted) {
    const groundY = terrainHeight(t.x, t.z);
    // Debu berkilau berputar naik di kolom thermal.
    const sparkles = d < 900 ? 42 : 20;
    for (let i = 0; i < sparkles; i += 1) {
      const frac = ((i / sparkles) + time * 0.045 * (0.7 + t.strength * 0.22)) % 1;
      const ang = t.phase + frac * TAU * 2.2 + i * 2.399;
      const rad = t.radius * (0.25 + frac * 0.55);
      const x = t.x + Math.cos(ang) * rad;
      const z = t.z + Math.sin(ang) * rad;
      const y = groundY + 30 + frac * 620;
      const pt = cam.project(x, y, z);
      if (!pt) continue;
      const r = clamp(2.6 * pt.s, 0.8, 4.2);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, TAU);
      ctx.fillStyle = `rgba(255,226,150,${0.16 + frac * 0.5})`;
      ctx.fill();
    }
    // Burung berputar menandai thermal — petunjuk utama pilot.
    for (let i = 0; i < t.birds; i += 1) {
      const ang = time * (0.32 + i * 0.03) + t.phase + (i / t.birds) * TAU;
      const rad = t.radius * (0.42 + (i % 3) * 0.16);
      const x = t.x + Math.cos(ang) * rad;
      const z = t.z + Math.sin(ang) * rad;
      const y = groundY + 190 + i * 62 + Math.sin(time * 0.6 + i) * 12;
      const pt = cam.project(x, y, z);
      if (!pt || pt.d > 2400) continue;
      drawBird(ctx, pt.x, pt.y, clamp(7.5 * pt.s, 3.5, 17), time * 7 + i * 1.7, i % 2 === 0);
    }
  }
}

function drawRings(ctx, cam, flight, time) {
  const p = flight.plane;
  const ordered = flight.rings.slice().sort((a, b) =>
    Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z));
  for (const ring of ordered) {
    const isNext = ring.idx === flight.nextRing;
    const prev = ring.idx === 0 ? { x: 0, z: -420 } : flight.rings[ring.idx - 1];
    let dx = ring.x - prev.x; let dz = ring.z - prev.z;
    const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
    const rx = dz; const rz = -dx; // sumbu kanan ring
    const pulse = isNext ? 1 + Math.sin(time * 3.2) * 0.035 : 1;
    const R = ring.r * pulse;
    const pts = [];
    for (let i = 0; i <= 36; i += 1) {
      const a = (i / 36) * TAU;
      const x = ring.x + rx * Math.cos(a) * R;
      const z = ring.z + rz * Math.cos(a) * R;
      const y = ring.y + Math.sin(a) * R;
      pts.push(cam.project(x, y, z));
    }
    if (pts.some((pt) => !pt)) continue;
    const center = cam.project(ring.x, ring.y, ring.z);
    if (!center) continue;
    // Isi tembus pandang + garis menyala.
    ctx.beginPath();
    pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.closePath();
    ctx.fillStyle = ring.done ? 'rgba(90,220,140,0.10)'
      : isNext ? 'rgba(255,190,60,0.13)' : 'rgba(80,200,220,0.07)';
    ctx.fill();
    ctx.strokeStyle = ring.done ? 'rgba(90,220,140,0.85)'
      : isNext ? '#ffbe3c' : 'rgba(110,215,235,0.8)';
    ctx.lineWidth = clamp((isNext ? 3.4 : 2.2) * center.s, 1.6, 11);
    ctx.shadowColor = isNext ? 'rgba(255,170,40,0.9)' : 'rgba(80,200,230,0.7)';
    ctx.shadowBlur = isNext ? 18 : 8;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Tiang cahaya ke tanah supaya ring terbaca dari jauh.
    const groundPt = cam.project(ring.x, terrainHeight(ring.x, ring.z), ring.z);
    if (groundPt && isNext) {
      ctx.strokeStyle = 'rgba(255,205,90,0.4)';
      ctx.setLineDash([7, 9]);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(center.x, center.y + R * center.s); ctx.lineTo(groundPt.x, groundPt.y); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (isNext || (ring.done && center.d < 900)) {
      const dist = Math.round(Math.hypot(p.x - ring.x, p.y - ring.y, p.z - ring.z));
      const label = ring.done ? `✓ RING ${ring.idx + 1}` : `RING ${ring.idx + 1} · ${dist} m`;
      ctx.font = `700 ${clamp(15 * center.s + 8, 11, 21)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20,26,20,0.55)';
      const w = ctx.measureText(label).width + 16;
      ctx.beginPath();
      ctx.roundRect(center.x - w / 2, center.y - R * center.s - 30, w, 24, 8);
      ctx.fill();
      ctx.fillStyle = ring.done ? '#9fe8b8' : isNext ? '#ffd98a' : '#bfeaf5';
      ctx.fillText(label, center.x, center.y - R * center.s - 13);
    }
  }
}

function drawShadow(ctx, cam, flight) {
  const p = flight.plane;
  const gy = terrainHeight(p.x, p.z);
  const pt = cam.project(p.x + 14, gy + 0.8, p.z + 8);
  if (!pt) return;
  const agl = Math.max(0, p.y - gy);
  const scale = clamp(1 - agl / 700, 0.25, 1);
  ctx.beginPath();
  ctx.ellipse(pt.x, pt.y, 15 * pt.s * scale + 4, 3.4 * pt.s * scale + 1.5, -p.bank * 0.5, 0, TAU);
  ctx.fillStyle = `rgba(24,40,24,${0.34 * scale})`;
  ctx.fill();
}

/** Glider dari belakang (chase view): sayap panjang, kanopi, ekor T. */
export function drawGlider(ctx, cam, flight, time) {
  const p = flight.plane;
  const g = flight.glider;
  const pt = cam.project(p.x, p.y, p.z);
  if (!pt) return;
  const spanM = 15.5 * g.wingSpan * (flight.refits.has('sayap') ? 1.16 : 1);
  const span = spanM * pt.s;
  const u = span / 15.5; // piksel per meter
  const buffetX = p.buffet * Math.sin(time * 47) * 3;
  const buffetY = p.buffet * Math.cos(time * 53) * 2.4;
  ctx.save();
  ctx.translate(pt.x + buffetX, pt.y + buffetY);
  ctx.rotate(-p.bank * 0.92);
  const pitchSquash = 1 - Math.abs(p.pitch) * 0.35;
  ctx.scale(1, pitchSquash);

  // Sayap utama: meruncing, garis aileron, ujung berwarna.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 0.5 * u, -0.55 * u);
    ctx.lineTo(side * span / 2, -1.5 * u - (flight.refits.has('winglet') || g.id === 'walet' ? 0.9 * u : 0));
    ctx.lineTo(side * span / 2, -0.55 * u);
    ctx.lineTo(side * 0.5 * u, 0.75 * u);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, -1.6 * u, 0, 0.8 * u);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, g.wing);
    grad.addColorStop(1, '#c9c2ae');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,66,54,0.55)';
    ctx.lineWidth = Math.max(1, u * 0.09);
    ctx.stroke();
    // Ujung sayap berwarna + garis aileron.
    ctx.beginPath();
    ctx.moveTo(side * span * 0.40, -1.28 * u);
    ctx.lineTo(side * span / 2, -1.5 * u - (flight.refits.has('winglet') || g.id === 'walet' ? 0.9 * u : 0));
    ctx.lineTo(side * span / 2, -0.55 * u);
    ctx.lineTo(side * span * 0.40, -0.28 * u);
    ctx.closePath();
    ctx.fillStyle = g.stripe;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(side * span * 0.18, 0.28 * u);
    ctx.lineTo(side * span * 0.46, -0.35 * u);
    ctx.strokeStyle = 'rgba(90,86,70,0.5)';
    ctx.stroke();
  }

  // Badan: tetes air memanjang ke depan (ke atas layar).
  ctx.beginPath();
  ctx.moveTo(0, -3.4 * u);
  ctx.bezierCurveTo(0.85 * u, -2.2 * u, 0.8 * u, 0.4 * u, 0.42 * u, 2.5 * u);
  ctx.lineTo(-0.42 * u, 2.5 * u);
  ctx.bezierCurveTo(-0.8 * u, 0.4 * u, -0.85 * u, -2.2 * u, 0, -3.4 * u);
  const bodyGrad = ctx.createLinearGradient(-u, 0, u, 0);
  bodyGrad.addColorStop(0, '#b9b2a0');
  bodyGrad.addColorStop(0.42, g.body);
  bodyGrad.addColorStop(0.58, '#ffffff');
  bodyGrad.addColorStop(1, '#a89f8a');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,66,54,0.6)';
  ctx.stroke();
  // Garis warna badan.
  ctx.beginPath();
  ctx.moveTo(0, -3.35 * u);
  ctx.bezierCurveTo(0.3 * u, -1.6 * u, 0.3 * u, 0.6 * u, 0.16 * u, 2.45 * u);
  ctx.lineTo(-0.16 * u, 2.45 * u);
  ctx.bezierCurveTo(-0.3 * u, 0.6 * u, -0.3 * u, -1.6 * u, 0, -3.35 * u);
  ctx.fillStyle = g.stripe;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Kanopi + kepala pilot.
  ctx.beginPath();
  ctx.ellipse(0, -1.55 * u, 0.52 * u, 1.05 * u, 0, 0, TAU);
  const canopyGrad = ctx.createLinearGradient(-0.5 * u, -2.4 * u, 0.5 * u, -0.6 * u);
  canopyGrad.addColorStop(0, '#9fd4e8');
  canopyGrad.addColorStop(0.5, g.canopy);
  canopyGrad.addColorStop(1, '#16242e');
  ctx.fillStyle = canopyGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,255,0.8)';
  ctx.lineWidth = Math.max(1, u * 0.08);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -1.35 * u, 0.3 * u, 0, TAU);
  ctx.fillStyle = '#2c2118';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-0.18 * u, -1.95 * u, 0.13 * u, 0.4 * u, 0.35, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();

  // Ekor T di belakang (bawah layar, paling dekat kamera).
  ctx.beginPath();
  ctx.moveTo(-2.1 * u, 2.95 * u);
  ctx.lineTo(2.1 * u, 2.95 * u);
  ctx.lineTo(1.7 * u, 3.55 * u);
  ctx.lineTo(-1.7 * u, 3.55 * u);
  ctx.closePath();
  ctx.fillStyle = g.wing;
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,66,54,0.55)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 2.2 * u);
  ctx.lineTo(0.34 * u, 3.3 * u);
  ctx.lineTo(-0.34 * u, 3.3 * u);
  ctx.closePath();
  ctx.fillStyle = g.stripe;
  ctx.fill();
  ctx.restore();
}

/** Bingkai kokpit: hidung, tiang kanopi, ujung sayap di sisi layar. */
export function drawCockpitFrame(ctx, cam, flight) {
  const { W, H } = cam;
  const g = flight.glider;
  // Ujung sayap kiri/kanan bawah.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side < 0 ? 0 : W, H * 0.78);
    ctx.lineTo(W / 2 + side * W * 0.16, H * 0.94);
    ctx.lineTo(W / 2 + side * W * 0.16, H);
    ctx.lineTo(side < 0 ? 0 : W, H);
    ctx.closePath();
    ctx.fillStyle = g.wing;
    ctx.fill();
    ctx.fillStyle = g.stripe;
    ctx.fillRect(side < 0 ? 0 : W * 0.94, H * 0.775, W * 0.06, H * 0.05);
  }
  // Hidung glider di tengah bawah.
  ctx.beginPath();
  ctx.moveTo(W / 2 - W * 0.075, H);
  ctx.quadraticCurveTo(W / 2 - W * 0.045, H * 0.8, W / 2, H * 0.76);
  ctx.quadraticCurveTo(W / 2 + W * 0.045, H * 0.8, W / 2 + W * 0.075, H);
  ctx.closePath();
  const noseGrad = ctx.createLinearGradient(W / 2 - 60, 0, W / 2 + 60, 0);
  noseGrad.addColorStop(0, '#b9b2a0');
  noseGrad.addColorStop(0.5, '#ffffff');
  noseGrad.addColorStop(1, '#a89f8a');
  ctx.fillStyle = noseGrad;
  ctx.fill();
  ctx.fillStyle = g.stripe;
  ctx.fillRect(W / 2 - 3, H * 0.79, 6, H * 0.21);
  // Tiang kanopi.
  ctx.strokeStyle = 'rgba(28,32,36,0.92)';
  ctx.lineWidth = Math.max(5, W * 0.0055);
  ctx.beginPath();
  ctx.moveTo(W * 0.015, H);
  ctx.quadraticCurveTo(W * 0.05, H * 0.3, W * 0.26, H * 0.045);
  ctx.moveTo(W * 0.985, H);
  ctx.quadraticCurveTo(W * 0.95, H * 0.3, W * 0.74, H * 0.045);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W * 0.26, H * 0.045);
  ctx.quadraticCurveTo(W * 0.5, -H * 0.03, W * 0.74, H * 0.045);
  ctx.stroke();
}

/** Gambar seluruh adegan terbang; kembalikan kamera untuk HUD. */
export function drawScene(ctx, W, H, flight, time) {
  const cam = makeCamera(flight, W, H);
  drawSky(ctx, cam, flight, time);
  drawClouds(ctx, cam, flight, time);
  drawTerrain(ctx, cam, flight);
  drawField(ctx, cam, flight);
  drawObjects(ctx, cam, flight, time);
  drawShadow(ctx, cam, flight);
  drawThermals(ctx, cam, flight, time);
  drawRings(ctx, cam, flight, time);
  if (cam.cockpit) drawCockpitFrame(ctx, cam, flight);
  else drawGlider(ctx, cam, flight, time);
  // Kabut hangat di horizon + vinyet lembut.
  const haze = ctx.createLinearGradient(0, cam.horizonY - H * 0.1, 0, cam.horizonY + H * 0.16);
  const fog = flight.season.fog;
  haze.addColorStop(0, `rgba(${fog[0]},${fog[1]},${fog[2]},0)`);
  haze.addColorStop(0.55, `rgba(${fog[0]},${fog[1]},${fog[2]},0.16)`);
  haze.addColorStop(1, `rgba(${fog[0]},${fog[1]},${fog[2]},0)`);
  ctx.fillStyle = haze;
  ctx.fillRect(0, cam.horizonY - H * 0.1, W, H * 0.26);
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(18,16,24,0.26)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  return cam;
}
