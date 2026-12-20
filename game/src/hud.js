// HUD, panel instrumen menyala, menu hanggar, dan debrief THERMAL.
// Semua tombol menu adalah daerah klik canvas yang didaftarkan tiap frame.
import { SEASONS, SORTIES, GLIDERS, REFITS, FEATS, DIFFICULTIES, FIELD } from './config.js';
import { clamp } from './world.js';

export let buttons = [];
const TAU = Math.PI * 2;

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = `rgba(16,24,28,${alpha})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#f5efdd', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function button(ctx, x, y, w, h, label, action, data, opts = {}) {
  const active = opts.active;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fillStyle = active ? 'rgba(255,190,60,0.92)' : opts.primary ? 'rgba(200,67,43,0.94)' : 'rgba(24,36,40,0.78)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffe9b0' : 'rgba(255,217,138,0.45)';
  ctx.lineWidth = active ? 2 : 1.2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (opts.size || 15) * 0.36, opts.size || 15,
    active ? '#2c1e08' : '#f7f0da', 'center', 800);
  buttons.push({ x, y, w, h, action, data });
}

export function headingDeg(heading) {
  let deg = (heading * 180) / Math.PI;
  deg = ((deg % 360) + 360) % 360;
  return Math.round(deg);
}
const COMPASS = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
export function compassName(deg) { return COMPASS[Math.round(deg / 45) % 8]; }

function drawCompassTape(ctx, W, flight) {
  const w = Math.min(520, W * 0.44); const x = (W - w) / 2; const y = 14;
  panel(ctx, x, y, w, 46, 0.55);
  const deg = headingDeg(flight.plane.heading);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, 38, 10); ctx.clip();
  for (let hd = 0; hd < 360; hd += 5) {
    let d = hd - deg;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    if (Math.abs(d) > 72) continue;
    const sx = W / 2 + d * (w / 150);
    if (hd % 45 === 0) {
      text(ctx, compassName(hd), sx, y + 30, 19, hd === 0 ? '#ffd98a' : '#e8f2f0', 'center', 800);
    } else if (hd % 15 === 0) {
      text(ctx, String(hd).padStart(3, '0'), sx, y + 29, 12, 'rgba(230,240,238,0.75)', 'center', 600);
    } else {
      ctx.fillStyle = 'rgba(230,240,238,0.4)';
      ctx.fillRect(sx, y + 12, 1.4, 8);
    }
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, y + 2); ctx.lineTo(W / 2 + 8, y + 2); ctx.lineTo(W / 2, y + 13);
  ctx.closePath();
  ctx.fillStyle = '#ffbe3c'; ctx.fill();
  panel(ctx, W / 2 - 86, y + 50, 172, 24, 0.55);
  text(ctx, `HEADING ${String(deg).padStart(3, '0')}° ${compassName(deg)}`, W / 2, y + 67, 14, '#ffe9b0', 'center', 800);
}

function gauge(ctx, cx, cy, r, label, valueText, frac, color) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = '#10181c'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.shadowColor = color; ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, Math.PI * 0.75, Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5);
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke();
  ctx.shadowBlur = 0;
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10));
    ctx.lineTo(cx + Math.cos(a) * (r - 15), cy + Math.sin(a) * (r - 15));
    ctx.strokeStyle = 'rgba(240,235,215,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 13), cy + Math.sin(na) * (r - 13));
  ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, TAU); ctx.fillStyle = '#ffbe3c'; ctx.fill();
  text(ctx, valueText, cx, cy + r * 0.52, Math.max(13, r * 0.42), '#fff6dd', 'center', 800);
  text(ctx, label, cx, cy + r + 15, 10.5, 'rgba(255,233,176,0.9)', 'center', 800);
}

/** Panel instrumen menyala di bawah tengah (chase & kokpit). */
export function drawInstrumentPanel(ctx, W, H, flight) {
  const p = flight.plane;
  const cockpit = flight.camMode === 'cockpit';
  const w = cockpit ? Math.min(760, W * 0.72) : Math.min(600, W * 0.56);
  const h = cockpit ? 168 : 132;
  const x = (W - w) / 2; const y = H - h - 12;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, 'rgba(34,42,46,0.94)');
  grad.addColorStop(1, 'rgba(12,18,22,0.96)');
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // Lampu panel kecil.
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 26 + i * ((w - 52) / 8), y + 13, 3, 0, TAU);
    ctx.fillStyle = i % 3 === 0 ? '#ffbe3c' : 'rgba(140,230,190,0.85)';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 7; ctx.fill(); ctx.shadowBlur = 0;
  }
  const r = cockpit ? 52 : 42;
  const cy = y + h / 2 + 4;
  const slots = [0.14, 0.38, 0.62, 0.86];
  gauge(ctx, x + w * slots[0], cy, r, 'SPEED km/j', String(Math.round(p.speed * 3.6)), p.speed / 55, '#7fd4e8');
  gauge(ctx, x + w * slots[1], cy, r, 'ALTITUDE m', String(Math.round(p.y)), p.y / 1200, '#ffbe3c');
  gauge(ctx, x + w * slots[2], cy, r, 'VARIO m/dtk', (p.vario >= 0 ? '+' : '') + p.vario.toFixed(1), (p.vario + 5) / 10, p.vario >= 0 ? '#8fe6a8' : '#f0927a');
  gauge(ctx, x + w * slots[3], cy, r, 'HEADING °', String(headingDeg(p.heading)).padStart(3, '0'), headingDeg(p.heading) / 360, '#e8b8f0');
}

function drawMinimap(ctx, W, H, flight) {
  const size = 158; const x = W - size - 16; const y = H - size - 16;
  panel(ctx, x, y, size, size, 0.58);
  const mapX = (wx) => x + size / 2 + (wx / 3400) * size;
  const mapY = (wz) => y + size - 14 - ((wz + 500) / 3800) * (size - 26);
  // Sungai + lapangan.
  ctx.strokeStyle = 'rgba(120,200,220,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let z = -500; z <= 3300; z += 160) {
    const sx = mapX(Math.sin(z * 0.0011) * 260 + Math.sin(z * 0.00037 + 1.7) * 180);
    const sy = mapY(z);
    if (z === -500) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(mapX(FIELD.x) - 3, mapY(FIELD.z) - 7, 6, 14);
  text(ctx, 'DESA', mapX(FIELD.x) + 8, mapY(FIELD.z) + 4, 9, '#ffd98a', 'left', 800);
  if (flight.refits.has('peta')) {
    for (const t of flight.thermals) {
      ctx.beginPath();
      ctx.arc(mapX(t.x), mapY(t.z), 3.5 + t.strength * 0.7, 0, TAU);
      ctx.strokeStyle = 'rgba(255,205,90,0.55)'; ctx.lineWidth = 1.3; ctx.stroke();
    }
  }
  flight.rings.forEach((ring, i) => {
    ctx.beginPath();
    ctx.arc(mapX(ring.x), mapY(ring.z), i === flight.nextRing ? 7 : 5, 0, TAU);
    ctx.strokeStyle = ring.done ? '#8fe6a8' : i === flight.nextRing ? '#ffbe3c' : 'rgba(140,220,240,0.85)';
    ctx.lineWidth = 2.2; ctx.stroke();
    text(ctx, String(i + 1), mapX(ring.x), mapY(ring.z) + 3.5, 9, '#fff6dd', 'center', 800);
  });
  // Pesawat: segitiga searah heading.
  const px = mapX(flight.plane.x); const py = mapY(flight.plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(flight.plane.heading);
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(-5.5, 6); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = '#c8432b'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  text(ctx, 'PETA LEMBAH', x + size / 2, y + 15, 10, 'rgba(255,233,176,0.9)', 'center', 800);
}

/** HUD lengkap saat terbang. */
export function drawHud(ctx, W, H, flight, time, ui) {
  buttons = [];
  const p = flight.plane;
  drawCompassTape(ctx, W, flight);

  // Panel misi kiri atas.
  panel(ctx, 16, 14, 292, 104);
  text(ctx, `SORTIE ${flight.sortie.id} — ${flight.sortie.name}`, 32, 42, 17, '#fff6dd', 'left', 800);
  text(ctx, `${flight.season.name} · ${flight.glider.name} · ${flight.difficulty.name}`, 32, 64, 13.5, '#cfe4dc');
  const ringsDone = flight.rings.filter((r) => r.done).length;
  text(ctx, flight.nextRing < flight.rings.length
    ? `Ring ${ringsDone + 1} dari ${flight.rings.length} — ikuti panah emas`
    : 'Semua ring selesai — mendarat di lapangan desa!', 32, 86, 13.5, '#ffd98a', 'left', 700);
  // Bilah progres ring.
  flight.rings.forEach((ring, i) => {
    ctx.beginPath();
    ctx.arc(40 + i * 24, 104, 8, 0, TAU);
    ctx.fillStyle = ring.done ? '#8fe6a8' : i === flight.nextRing ? '#ffbe3c' : 'rgba(200,220,225,0.35)';
    ctx.fill();
    text(ctx, String(i + 1), 40 + i * 24, 108, 10, '#1c2622', 'center', 800);
  });

  // Panel kanan atas: angin, waktu, poin.
  panel(ctx, W - 252, 14, 236, 104);
  const mm = String(Math.floor(flight.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(flight.time % 60)).padStart(2, '0');
  text(ctx, `Waktu ${mm}:${ss}`, W - 232, 42, 16, '#fff6dd', 'left', 800);
  text(ctx, `Angin ${flight.season.windSpeed.toFixed(0)} m/dtk dari ${compassName(headingDeg(flight.season.windDir + Math.PI))}`, W - 232, 64, 13.5, '#cfe4dc');
  text(ctx, `Poin panen: ${ui.save.points}`, W - 232, 86, 13.5, '#ffd98a', 'left', 700);
  text(ctx, ui.muted ? 'Suara mati (M)' : 'C kamera · P jeda · M suara', W - 232, 104, 12, 'rgba(220,235,230,0.75)');

  // Kecepatan & ketinggian besar kiri/kanan.
  panel(ctx, 16, H * 0.34, 168, 118);
  text(ctx, 'SPEED', 32, H * 0.34 + 30, 13, '#7fd4e8', 'left', 800);
  text(ctx, String(Math.round(p.speed * 3.6)), 32, H * 0.34 + 76, 46, '#ffffff', 'left', 800);
  text(ctx, 'km/jam', 118, H * 0.34 + 76, 14, '#cfe4dc');
  text(ctx, `stall ${Math.round(flight.glider.stall * 3.6)} km/j`, 32, H * 0.34 + 100, 12.5,
    p.speed < flight.glider.stall * 1.25 ? '#ff9a7a' : 'rgba(220,235,230,0.8)', 'left', 700);

  panel(ctx, W - 184, H * 0.34, 168, 118);
  text(ctx, 'ALTITUDE', W - 168, H * 0.34 + 30, 13, '#ffbe3c', 'left', 800);
  text(ctx, String(Math.round(p.y)), W - 168, H * 0.34 + 76, 46, '#ffffff', 'left', 800);
  text(ctx, 'meter', W - 84, H * 0.34 + 76, 14, '#cfe4dc');
  text(ctx, `di atas tanah ${Math.round(p.agl)} m`, W - 168, H * 0.34 + 100, 12.5,
    p.agl < 90 ? '#ff9a7a' : 'rgba(220,235,230,0.8)', 'left', 700);

  // Variometer tegak + meter energi total.
  const vx = W - 206; const vy0 = H * 0.34; const vh = 118;
  panel(ctx, vx, vy0, 18, vh, 0.5);
  const vFrac = clamp((p.vario + 5) / 10, 0, 1);
  ctx.fillStyle = p.vario >= 0 ? '#8fe6a8' : '#f0927a';
  ctx.fillRect(vx + 4, vy0 + vh - 6 - vFrac * (vh - 12), 10, vFrac * (vh - 12));
  text(ctx, 'VARIO', vx + 9, vy0 - 8, 10, '#cfe4dc', 'center', 800);

  const energy = clamp((p.y + (p.speed * p.speed) / 19.6) / 1250, 0, 1);
  panel(ctx, 16, H - 76, 250, 60);
  text(ctx, 'ENERGI TOTAL (ketinggian + kecepatan)', 30, H - 50, 11.5, '#ffd98a', 'left', 800);
  ctx.beginPath(); ctx.roundRect(30, H - 42, 222, 14, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(30, H - 42, 222 * energy, 14, 7);
  const eg = ctx.createLinearGradient(30, 0, 252, 0);
  eg.addColorStop(0, '#f0927a'); eg.addColorStop(0.5, '#ffbe3c'); eg.addColorStop(1, '#8fe6a8');
  ctx.fillStyle = eg; ctx.fill();

  // Panah cekpoin / lapangan.
  const target = flight.rings[flight.nextRing] || { x: FIELD.x, z: FIELD.z, y: 40 };
  const bearing = Math.atan2(target.x - p.x, target.z - p.z);
  let rel = bearing - p.heading;
  while (rel > Math.PI) rel -= TAU;
  while (rel < -Math.PI) rel += TAU;
  const dist = Math.round(Math.hypot(target.x - p.x, target.z - p.z));
  const ax = W / 2; const ay = 118;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(rel);
  ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(11, 10); ctx.lineTo(0, 4); ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fillStyle = '#ffbe3c'; ctx.shadowColor = 'rgba(255,180,50,0.9)'; ctx.shadowBlur = 10; ctx.fill();
  ctx.restore();
  text(ctx, flight.nextRing < flight.rings.length ? `RING ${flight.nextRing + 1} · ${dist} m` : `LAPANGAN · ${dist} m`,
    ax, ay + 36, 14, '#ffe9b0', 'center', 800);

  // Indikator lift thermal/ridge.
  const lift = flight.liftNow || { thermal: 0, ridge: 0 };
  if (lift.thermal > 0.45 || lift.ridge > 0.45) {
    const label = lift.thermal >= lift.ridge
      ? `🕊 THERMAL +${lift.thermal.toFixed(1)} m/dtk — putar di sini!`
      : `⛰ RIDGE LIFT +${lift.ridge.toFixed(1)} m/dtk`;
    ctx.font = '800 16px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 34;
    panel(ctx, (W - w) / 2, 158, w, 36, 0.66);
    text(ctx, label, W / 2, 181, 16, '#a8f0bc', 'center', 800);
  }

  if (p.stalled && Math.floor(time * 3) % 2 === 0) {
    text(ctx, '⚠ STALL — turunkan hidung (S)', W / 2, H * 0.3, 30, '#ff7a5c', 'center', 900);
  } else if (p.agl < 70 && flight.nextRing < flight.rings.length) {
    text(ctx, 'Ketinggian kritis — cari thermal / ridge, atau siapkan pendaratan', W / 2, H * 0.3, 17, '#ffb08a', 'center', 800);
  }

  drawMinimap(ctx, W, H, flight);
  drawInstrumentPanel(ctx, W, H, flight);

  // Toast peristiwa.
  flight.toasts.slice(-3).forEach((toast, i) => {
    const alpha = clamp(toast.ttl / 1.2, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.font = '700 15px system-ui, sans-serif';
    panel(ctx, 16, 132 + i * 44, Math.min(560, ctx.measureText(toast.msg).width + 30), 38, 0.7);
    text(ctx, toast.msg, 30, 157 + i * 44, 15, '#ffe9b0', 'left', 700);
    ctx.globalAlpha = 1;
  });
}

function statBar(ctx, x, y, w, label, frac) {
  text(ctx, label, x, y + 4, 12, '#cfe4dc');
  ctx.beginPath(); ctx.roundRect(x + 92, y - 7, w, 11, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + 92, y - 7, w * clamp(frac, 0, 1), 11, 5);
  ctx.fillStyle = '#ffbe3c'; ctx.fill();
}

/** Menu hanggar: sortie / glider / refit / feat / cara main. */
export function drawMenu(ctx, W, H, ui, time) {
  buttons = [];
  const save = ui.save;
  // Lapisan gelap lembut di atas adegan lembah.
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, 'rgba(12,20,26,0.82)');
  grad.addColorStop(0.55, 'rgba(12,20,26,0.55)');
  grad.addColorStop(1, 'rgba(12,20,26,0.28)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  text(ctx, 'THERMAL', 44, 92, 64, '#fff6dd', 'left', 900);
  text(ctx, 'Layang di Atas Terasering', 48, 124, 22, '#ffd98a', 'left', 700);
  text(ctx, 'Glider tanpa mesin: ketinggian', 48, 150, 15, '#d8e8e2');
  text(ctx, 'adalah satu-satunya energi. Baca', 48, 171, 15, '#d8e8e2');
  text(ctx, 'thermal dari burung yang berputar.', 48, 192, 15, '#d8e8e2');

  panel(ctx, 44, 212, 300, 86);
  text(ctx, `Poin panen: ${save.points}`, 62, 242, 18, '#ffd98a', 'left', 800);
  text(ctx, `Sortie selesai: ${Object.keys(save.done).length}/12 · Feat: ${save.feats.length}/15`, 62, 268, 14, '#d8e8e2');
  text(ctx, `Refit terpasang: ${save.refits.length}/9`, 62, 289, 14, '#d8e8e2');

  const sortie = SORTIES[ui.selSortie];
  const glider = GLIDERS[ui.selGlider];
  panel(ctx, 44, 314, 300, 150);
  text(ctx, `Sortie ${sortie.id}: ${sortie.name}`, 62, 344, 17, '#fff6dd', 'left', 800);
  text(ctx, `${SEASONS[sortie.season].name} · ${sortie.rings.length} ring · hadiah ${sortie.reward} poin`, 62, 367, 13.5, '#ffd98a');
  wrapText(ctx, sortie.brief, 62, 391, 268, 14, '#d8e8e2', 19);
  text(ctx, `Glider: ${glider.name} — ${glider.tag}`, 62, 448, 14, '#cfe4dc', 'left', 700);

  DIFFICULTIES.forEach((d, i) => {
    button(ctx, 44 + i * 104, 478, 96, 38, d.name, 'difficulty', i, { active: ui.selDiff === i, size: 14 });
  });
  button(ctx, 44, 530, 300, 62, '✈  TERBANG', 'fly', null, { primary: true, size: 24 });
  text(ctx, 'WASD/panah + mouse · C kokpit · P jeda · R ulang', 44, 622, 13, 'rgba(220,235,230,0.85)');
  text(ctx, '12 sortie · 3 musim angin · 3 glider · 9 refit · 15 feat', 44, 646, 13, '#ffd98a', 'left', 700);

  // Panel kanan: tab.
  const px = 372; const pw = W - px - 28;
  panel(ctx, px, 36, pw, H - 72, 0.72);
  const tabs = [['sortie', 'SORTIE'], ['glider', 'GLIDER'], ['refit', 'REFIT'], ['feat', 'FEAT'], ['help', 'CARA MAIN']];
  tabs.forEach(([id, label], i) => {
    button(ctx, px + 18 + i * ((pw - 36) / 5), 54, (pw - 36) / 5 - 8, 42, label, 'tab', id,
      { active: ui.tab === id, size: 15 });
  });
  const cy = 116;
  if (ui.tab === 'sortie') drawSortieTab(ctx, px, cy, pw, ui);
  else if (ui.tab === 'glider') drawGliderTab(ctx, px, cy, pw, ui);
  else if (ui.tab === 'refit') drawRefitTab(ctx, px, cy, pw, ui);
  else if (ui.tab === 'feat') drawFeatTab(ctx, px, cy, pw, ui);
  else drawHelpTab(ctx, px, cy, pw);
  void time;
}

function wrapText(ctx, str, x, y, maxW, size, color, lineH) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  let line = ''; let yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      text(ctx, line, x, yy, size, color);
      line = word; yy += lineH;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) text(ctx, line, x, yy, size, color);
  return yy;
}

function drawSortieTab(ctx, px, cy, pw, ui) {
  SEASONS.forEach((season, si) => {
    const colW = (pw - 52) / 3;
    const x = px + 18 + si * (colW + 8);
    text(ctx, season.name.toUpperCase(), x + 6, cy + 22, 16, '#ffd98a', 'left', 900);
    wrapText(ctx, season.desc, x + 6, cy + 44, colW - 12, 12.5, '#cfe4dc', 16);
    SORTIES.filter((s) => s.season === si).forEach((s, i) => {
      const y = cy + 104 + i * 104;
      const selected = ui.selSortie === s.id - 1;
      const done = ui.save.done[s.id];
      ctx.beginPath(); ctx.roundRect(x, y, colW, 94, 12);
      ctx.fillStyle = selected ? 'rgba(255,190,60,0.9)' : 'rgba(255,255,255,0.07)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#ffe9b0' : 'rgba(255,217,138,0.35)';
      ctx.lineWidth = selected ? 2 : 1.1; ctx.stroke();
      const ink = selected ? '#2c1e08' : '#f5efdd';
      const sub = selected ? '#5a4210' : '#cfe4dc';
      text(ctx, `${s.id}. ${s.name}`, x + 12, y + 28, 16.5, ink, 'left', 800);
      text(ctx, `${s.rings.length} ring · start ${s.startAlt} m`, x + 12, y + 51, 13, sub);
      text(ctx, done ? `✓ selesai · skor ${ui.save.best[s.id] || ''}` : `hadiah ${s.reward} poin panen`, x + 12, y + 73, 13,
        done ? (selected ? '#2e6b34' : '#8fe6a8') : sub, 'left', 700);
      buttons.push({ x, y, w: colW, h: 94, action: 'sortie', data: s.id - 1 });
    });
  });
}

function drawGliderTab(ctx, px, cy, pw, ui) {
  GLIDERS.forEach((g, i) => {
    const colW = (pw - 52) / 3;
    const x = px + 18 + i * (colW + 8);
    const selected = ui.selGlider === i;
    ctx.beginPath(); ctx.roundRect(x, cy + 16, colW, 430, 14);
    ctx.fillStyle = selected ? 'rgba(255,190,60,0.92)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffe9b0' : 'rgba(255,217,138,0.35)';
    ctx.lineWidth = selected ? 2.2 : 1.1; ctx.stroke();
    const ink = selected ? '#2c1e08' : '#f5efdd';
    const sub = selected ? '#5a4210' : '#cfe4dc';
    // Sketsa glider dari atas.
    ctx.save();
    ctx.translate(x + colW / 2, cy + 104);
    const span = colW * 0.86 * g.wingSpan;
    ctx.beginPath();
    ctx.moveTo(-span / 2, 16); ctx.lineTo(0, -6); ctx.lineTo(span / 2, 16);
    ctx.lineTo(span / 2, 26); ctx.lineTo(0, 8); ctx.lineTo(-span / 2, 26);
    ctx.closePath();
    ctx.fillStyle = g.wing; ctx.fill();
    ctx.strokeStyle = 'rgba(70,66,54,0.6)'; ctx.stroke();
    ctx.fillStyle = g.stripe;
    ctx.fillRect(-span / 2, 14, span * 0.14, 11);
    ctx.fillRect(span / 2 - span * 0.14, 14, span * 0.14, 11);
    ctx.beginPath();
    ctx.ellipse(0, 6, 11, 52, 0, 0, TAU);
    ctx.fillStyle = g.body; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -16, 8, 20, 0, 0, TAU);
    ctx.fillStyle = g.canopy; ctx.fill();
    ctx.fillStyle = g.stripe;
    ctx.fillRect(-30, 52, 60, 9);
    ctx.restore();
    text(ctx, g.name, x + colW / 2, cy + 196, 26, ink, 'center', 900);
    text(ctx, g.tag, x + colW / 2, cy + 220, 15, sub, 'center', 700);
    wrapText(ctx, g.desc, x + 16, cy + 248, colW - 32, 13.5, sub, 18);
    const bx = x + 16; const bw = colW - 150;
    statBar(ctx, bx, cy + 322, bw, 'Stall pelan', 1 - (g.stall - 10) / 12);
    statBar(ctx, bx, cy + 350, bw, 'Luncur jauh', g.glide / 44);
    statBar(ctx, bx, cy + 378, bw, 'Belok lincah', g.turn / 1.45);
    statBar(ctx, bx, cy + 406, bw, 'Kecepatan', g.bestSpeed / 32);
    buttons.push({ x, y: cy + 16, w: colW, h: 430, action: 'glider', data: i });
  });
  text(ctx, 'Klik glider untuk memilih. Refit berlaku untuk semua glider.', px + 24, cy + 482, 14, '#cfe4dc');
}

function drawRefitTab(ctx, px, cy, pw, ui) {
  text(ctx, `Bengkel desa — poin panenmu: ${ui.save.points}`, px + 24, cy + 26, 18, '#ffd98a', 'left', 800);
  REFITS.forEach((r, i) => {
    const colW = (pw - 52) / 3;
    const x = px + 18 + (i % 3) * (colW + 8);
    const y = cy + 46 + Math.floor(i / 3) * 158;
    const owned = ui.save.refits.includes(r.id);
    const afford = ui.save.points >= r.cost;
    ctx.beginPath(); ctx.roundRect(x, y, colW, 146, 12);
    ctx.fillStyle = owned ? 'rgba(110,200,140,0.2)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = owned ? '#8fe6a8' : 'rgba(255,217,138,0.35)';
    ctx.lineWidth = owned ? 2 : 1.1; ctx.stroke();
    text(ctx, r.name, x + 14, y + 32, 17, '#fff6dd', 'left', 800);
    wrapText(ctx, r.desc, x + 14, y + 58, colW - 28, 13.5, '#cfe4dc', 18);
    text(ctx, owned ? '✓ TERPASANG' : `${r.cost} poin panen`, x + 14, y + 126, 15,
      owned ? '#8fe6a8' : afford ? '#ffd98a' : '#f0927a', 'left', 800);
    if (!owned) buttons.push({ x, y, w: colW, h: 146, action: 'refit', data: r.id });
  });
}

function drawFeatTab(ctx, px, cy, pw, ui) {
  text(ctx, `Feat terbuka: ${ui.save.feats.length} dari 15`, px + 24, cy + 26, 18, '#ffd98a', 'left', 800);
  FEATS.forEach((f, i) => {
    const colW = (pw - 52) / 3;
    const x = px + 18 + (i % 3) * (colW + 8);
    const y = cy + 46 + Math.floor(i / 3) * 96;
    const got = ui.save.feats.includes(f.id);
    ctx.beginPath(); ctx.roundRect(x, y, colW, 86, 12);
    ctx.fillStyle = got ? 'rgba(255,190,60,0.2)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = got ? '#ffbe3c' : 'rgba(255,217,138,0.25)';
    ctx.stroke();
    text(ctx, `${got ? '★' : '☆'} ${f.name}`, x + 13, y + 30, 15.5, got ? '#ffd98a' : '#e8e2d2', 'left', 800);
    wrapText(ctx, f.desc, x + 13, y + 53, colW - 26, 12.5, '#cfe4dc', 16);
  });
}

function drawHelpTab(ctx, px, cy, pw) {
  const lines = [
    ['Tujuan', 'Lewati semua ring cekpoin berurutan, lalu mendarat di lapangan desa (tanda merah = titik tengah).'],
    ['Energi', 'Tidak ada mesin. Menukik menambah kecepatan, mendongak menukar kecepatan jadi ketinggian. Terlalu pelan = stall: hidung jatuh, turunkan hidung (S) untuk pulih.'],
    ['Thermal', 'Kolom udara naik di atas sawah hangat, ditandai burung berputar + debu emas. Putar miring di dalamnya untuk naik. Variometer berbunyi makin cepat saat naik.'],
    ['Ridge lift', 'Angin yang menabrak lereng gunung naik di sisi windward. Tempel punggung gunung untuk lift gratis; sisi bayangannya justru sink.'],
    ['Kontrol', 'A/D atau ←/→ bank · W/S atau ↑/↓ hidung · mouse mengemudi · seret mouse menoleh · Shift rem udara (refit) · C kokpit/chase · P jeda · R ulang · M suara · Esc menu.'],
    ['Mendarat', 'Sejajar lapangan (utara–selatan), pelan, sink lembut. Flare di detik terakhir. Skor dari jarak ke titik tengah + kelembutan sentuhan.'],
    ['Musim angin', 'Fajar Tenang: thermal lemah, angin diam. Angin Lembah: thermal kuat. Senja Berangin: angin gunung kencang, ridge lift galak.'],
  ];
  let y = cy + 34;
  for (const [title, body] of lines) {
    text(ctx, title, px + 24, y, 17, '#ffd98a', 'left', 900);
    y = wrapText(ctx, body, px + 170, y, pw - 210, 14.5, '#e8f0ea', 20) + 34;
  }
}

/** Layar jeda. */
export function drawPause(ctx, W, H) {
  buttons = [];
  ctx.fillStyle = 'rgba(10,16,20,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 210, H / 2 - 190, 420, 380, 0.9);
  text(ctx, 'JEDA', W / 2, H / 2 - 118, 42, '#fff6dd', 'center', 900);
  text(ctx, 'Angin menunggu. Kopi dulu?', W / 2, H / 2 - 84, 16, '#cfe4dc', 'center');
  button(ctx, W / 2 - 150, H / 2 - 52, 300, 52, 'Lanjut terbang (P)', 'resume', null, { primary: true, size: 17 });
  button(ctx, W / 2 - 150, H / 2 + 14, 300, 52, 'Ulang sortie (R)', 'restart', null, { size: 17 });
  button(ctx, W / 2 - 150, H / 2 + 80, 300, 52, 'Kembali ke hanggar', 'menu', null, { size: 17 });
}

/** Debrief pasca-terbang: rute, thermal terbaik, pendaratan, penyebab jujur. */
export function drawDebrief(ctx, W, H, flight, result, newFeats) {
  buttons = [];
  ctx.fillStyle = 'rgba(10,16,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  const pw = Math.min(880, W - 80); const ph = Math.min(620, H - 70);
  const x = (W - pw) / 2; const y = (H - ph) / 2;
  panel(ctx, x, y, pw, ph, 0.92);
  const st = flight.stats;
  const title = result.complete ? 'SORTIE SELESAI! 🎉'
    : result.landed ? 'MENDARAT SELAMAT' : 'GLIDER RUSAK';
  text(ctx, title, x + 36, y + 58, 36, result.landed ? '#a8f0bc' : '#ffb08a', 'left', 900);
  text(ctx, `Sortie ${flight.sortie.id} ${flight.sortie.name} · ${flight.season.name} · ${flight.glider.name}`,
    x + 36, y + 88, 16, '#cfe4dc');
  if (!result.landed && st.cause) {
    wrapText(ctx, `Apa yang terjadi: ${st.cause}`, x + 36, y + 118, pw - 380, 15, '#ffd9c4', 21);
  } else if (st.landQuality) {
    text(ctx, `Pendaratan: ${st.landQuality.label}`, x + 36, y + 118, 17, '#ffe9b0', 'left', 800);
    text(ctx, `sink ${st.landQuality.sink.toFixed(1)} m/dtk · ${Math.round(st.landQuality.distCenter)} m dari titik tengah`,
      x + 36, y + 142, 14, '#cfe4dc');
  }

  const rows = [
    ['Ring dilewati', `${result.ringsDone} / ${flight.rings.length}`],
    ['Ketinggian tertinggi', `${Math.round(st.maxAlt)} m`],
    ['Titik terendah (AGL)', `${Math.max(0, Math.round(st.minAgl))} m`],
    ['Thermal dipakai', `${st.thermalsUsed.size} kolom (terbaik +${st.bestThermal.toFixed(1)} m/dtk)`],
    ['Ridge lift terkumpul', `${Math.round(st.ridgeGain)} m`],
    ['Kecepatan maks', `${Math.round(st.maxSpeed)} km/jam`],
    ['Stall', `${st.stalls} kali`],
    ['Waktu terbang', `${Math.floor(flight.time / 60)}:${String(Math.floor(flight.time % 60)).padStart(2, '0')}`],
    ['SKOR', String(result.score)],
    ['Poin panen diperoleh', `+${result.points}`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 186 + i * 34;
    text(ctx, k, x + 36, ry, 15.5, '#cfe4dc');
    text(ctx, v, x + pw - 360, ry, 15.5, i >= 8 ? '#ffd98a' : '#fff6dd', 'right', 800);
  });

  // Peta rute yang ditempuh.
  const mx = x + pw - 320; const my = y + 108; const mw = 284; const mh = 400;
  panel(ctx, mx, my, mw, mh, 0.6);
  text(ctx, 'RUTE TERBANG', mx + mw / 2, my + 24, 12, '#ffd98a', 'center', 900);
  const mapX = (wx) => mx + mw / 2 + (wx / 3400) * mw;
  const mapY = (wz) => my + mh - 18 - ((wz + 500) / 3800) * (mh - 52);
  ctx.strokeStyle = 'rgba(120,200,220,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let z = -500; z <= 3300; z += 160) {
    const sx = mapX(Math.sin(z * 0.0011) * 260 + Math.sin(z * 0.00037 + 1.7) * 180);
    if (z === -500) ctx.moveTo(sx, mapY(z)); else ctx.lineTo(sx, mapY(z));
  }
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(mapX(FIELD.x) - 3, mapY(FIELD.z) - 8, 6, 16);
  flight.rings.forEach((ring, i) => {
    ctx.beginPath(); ctx.arc(mapX(ring.x), mapY(ring.z), 8, 0, TAU);
    ctx.strokeStyle = ring.done ? '#8fe6a8' : '#f0927a'; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, String(i + 1), mapX(ring.x), mapY(ring.z) + 4, 10, '#fff6dd', 'center', 800);
  });
  if (st.route.length > 1) {
    ctx.beginPath();
    st.route.forEach((pt, i) => (i === 0 ? ctx.moveTo(mapX(pt.x), mapY(pt.z)) : ctx.lineTo(mapX(pt.x), mapY(pt.z))));
    ctx.strokeStyle = '#ffbe3c'; ctx.lineWidth = 2.6; ctx.stroke();
  }

  if (newFeats.length) {
    text(ctx, `★ Feat baru: ${newFeats.map((f) => f.name).join(' · ')}`, x + 36, y + ph - 96, 15.5, '#ffd98a', 'left', 800);
  }
  button(ctx, x + 36, y + ph - 74, 240, 50, 'Terbang lagi (R)', 'restart', null, { primary: true, size: 16 });
  button(ctx, x + 292, y + ph - 74, 240, 50, 'Sortie berikutnya', 'next', null, { size: 16 });
  button(ctx, x + 548, y + ph - 74, 240, 50, 'Hanggar (Esc)', 'menu', null, { size: 16 });
}
