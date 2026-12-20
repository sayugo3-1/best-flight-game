// THERMAL — Layang di Atas Terasering: loop utama & mesin keadaan.
// Menu hanggar (12 sortie, 3 glider, 9 refit, 15 feat) -> terbang ->
// debrief. Keyboard + mouse, pause, restart cepat, kesulitan, suara sintesis.
import { SORTIES, GLIDERS, DIFFICULTIES, REFITS, FEATS } from './config.js';
import { loadSave, storeSave, newFlight } from './world.js';
import { stepFlight, scoreFlight } from './physics.js';
import { drawScene } from './render.js';
import { drawHud, drawMenu, drawPause, drawDebrief, buttons } from './hud.js';
import { attachInput, onClick, onKey, flightControls, mouse } from './input.js';
import { initAudio, updateFlightAudio, setMuted, isMuted, ringChime, stallBuzz, clickSound, buySound, touchdownSound } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const ui = {
  screen: 'menu', tab: 'sortie', selSortie: 0, selGlider: 1, selDiff: 1,
  paused: false, muted: false, save: loadSave(), flight: null,
  result: null, newFeats: [], shotTime: null,
};

function backdropFlight() {
  const flight = newFlight(SORTIES[8], GLIDERS[1], DIFFICULTIES[1], ui.save);
  flight.plane = { x: -300, y: 650, z: 420, heading: 0.38, speed: 23, pitch: -0.02, bank: 0.24, vario: 0.5, agl: 530, stalled: false, buffet: 0 };
  flight.time = 120;
  return flight;
}
ui.flight = backdropFlight();

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotMode = shotName ? stageShot(shotName, ui) : false;

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function toast(msg) {
  ui.flight.toasts.push({ msg, ttl: 4.2 });
  if (ui.flight.toasts.length > 4) ui.flight.toasts.shift();
}

function unlockFeat(id, collected) {
  if (!ui.save.feats.includes(id)) {
    ui.save.feats.push(id);
    const feat = FEATS.find((f) => f.id === id);
    if (feat) {
      collected.push(feat);
      toast(`★ Feat terbuka: ${feat.name}`);
    }
    storeSave(ui.save);
  }
}

/** Periksa 15 feat terhadap keadaan penerbangan saat ini. */
function checkFeats(events, ended, landed, collected) {
  const f = ui.flight; const st = f.stats; const p = f.plane;
  if (events.includes('ring') || events.includes('all-rings')) unlockFeat('first-ring', collected);
  if (st.thermalsUsed.size >= 5) unlockFeat('thermal-5', collected);
  if (st.maxAlt >= 800) unlockFeat('high-800', collected);
  if (st.maxAlt >= 1100) unlockFeat('high-1100', collected);
  if (st.ridgeGain >= 150) unlockFeat('ridge-rider', collected);
  if (st.lowSaveDone) unlockFeat('low-save', collected);
  if (st.maxSpeed >= 140) unlockFeat('fast-140', collected);
  if (events.includes('stall-recovered')) unlockFeat('stall-recover', collected);
  if (ended && landed) {
    unlockFeat('first-land', collected);
    if (st.landQuality && st.landQuality.distCenter < 25) unlockFeat('bullseye', collected);
    if (st.landQuality && st.landQuality.sink < 0.6) unlockFeat('butter', collected);
    if (st.ridgeGain < 1 && f.nextRing >= f.rings.length) unlockFeat('no-ridge', collected);
    if (st.stalls === 0 && f.nextRing >= f.rings.length) unlockFeat('clean-route', collected);
    if (f.sortie.id === 12 && f.nextRing >= f.rings.length) unlockFeat('sortie-12', collected);
    const seasonsDone = new Set(Object.keys(ui.save.done).map((id) => SORTIES[Number(id) - 1].season));
    if (seasonsDone.size >= 3) unlockFeat('all-seasons', collected);
  }
  void p;
}

function startFlight() {
  initAudio();
  ui.flight = newFlight(SORTIES[ui.selSortie], GLIDERS[ui.selGlider], DIFFICULTIES[ui.selDiff], ui.save);
  ui.screen = 'fly';
  ui.paused = false;
  ui.result = null;
  ui.newFeats = [];
  mouse.steer = true;
  const f = ui.flight;
  toast(`Sortie ${f.sortie.id}: ${f.sortie.name} — ${f.rings.length} ring, lalu mendarat di desa`);
  toast('A/D bank · W/S hidung · mouse mengemudi · C kokpit');
  announce(`Sortie ${f.sortie.id} ${f.sortie.name} dimulai`);
}

function finishFlight(landed) {
  const f = ui.flight;
  const scored = scoreFlight(f, landed);
  ui.result = { ...scored, landed };
  ui.newFeats = [];
  if (scored.complete) {
    ui.save.done[f.sortie.id] = true;
    ui.save.best[f.sortie.id] = Math.max(ui.save.best[f.sortie.id] || 0, scored.score);
  }
  ui.save.points += scored.points;
  checkFeats([], true, landed, ui.newFeats);
  storeSave(ui.save);
  ui.screen = 'debrief';
  touchdownSound(landed);
  announce(landed ? `Mendarat. Skor ${scored.score}` : 'Glider rusak');
}

function handleEvents(events) {
  const collected = [];
  for (const ev of events) {
    if (ev === 'ring') { ringChime(); toast(`✓ Ring ${ui.flight.nextRing} selesai — lanjut ke ring ${ui.flight.nextRing + 1}`); }
    if (ev === 'all-rings') { ringChime(); toast('✓ Semua ring selesai! Pulang: mendarat di lapangan desa'); }
    if (ev === 'thermal-new') toast('🕊 Masuk thermal baru — putar miring untuk naik');
    if (ev === 'stall') { stallBuzz(); toast('⚠ Stall! Turunkan hidung (S) sampai kecepatan pulih'); }
    if (ev === 'stall-recovered') toast('Pulih dari stall. Jaga kecepatan di belokan.');
  }
  checkFeats(events, false, false, collected);
  if (events.includes('landed')) finishFlight(true);
  else if (events.includes('crash')) finishFlight(false);
}

function doAction(action, data) {
  initAudio();
  if (action === 'tab') { ui.tab = data; clickSound(); }
  else if (action === 'sortie') { ui.selSortie = data; clickSound(); }
  else if (action === 'glider') { ui.selGlider = data; clickSound(); }
  else if (action === 'difficulty') { ui.selDiff = data; clickSound(); }
  else if (action === 'refit') {
    const refit = REFITS.find((r) => r.id === data);
    if (refit && !ui.save.refits.includes(refit.id) && ui.save.points >= refit.cost) {
      ui.save.points -= refit.cost;
      ui.save.refits.push(refit.id);
      storeSave(ui.save);
      buySound();
      announce(`Refit ${refit.name} terpasang`);
    } else clickSound();
  } else if (action === 'fly') startFlight();
  else if (action === 'resume') { ui.paused = false; clickSound(); }
  else if (action === 'restart') startFlight();
  else if (action === 'next') {
    ui.selSortie = Math.min(SORTIES.length - 1, ui.selSortie + 1);
    startFlight();
  } else if (action === 'menu') {
    ui.screen = 'menu';
    ui.paused = false;
    ui.flight = backdropFlight();
    clickSound();
  }
}

onClick((fx, fy) => {
  const x = fx * canvas.clientWidth;
  const y = fy * canvas.clientHeight;
  for (let i = buttons.length - 1; i >= 0; i -= 1) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      doAction(b.action, b.data);
      return;
    }
  }
});

onKey((key) => {
  if (key === 'm') {
    ui.muted = !ui.muted;
    setMuted(ui.muted);
    return;
  }
  if (ui.screen === 'fly') {
    if (key === 'p' || key === 'escape') ui.paused = !ui.paused;
    else if (key === 'c') {
      ui.flight.camMode = ui.flight.camMode === 'cockpit' ? 'chase' : 'cockpit';
      toast(ui.flight.camMode === 'cockpit' ? 'Kamera kokpit' : 'Kamera kejar (chase)');
    } else if (key === 'r') startFlight();
    else if (key === 'h') { ui.screen = 'menu'; ui.tab = 'help'; ui.flight = backdropFlight(); }
  } else if (ui.screen === 'debrief') {
    if (key === 'r' || key === 'enter') startFlight();
    else if (key === 'escape') doAction('menu');
  } else if (ui.screen === 'menu') {
    if (key === 'enter' || key === ' ') startFlight();
    else if (key >= '1' && key <= '5') ui.tab = ['sortie', 'glider', 'refit', 'feat', 'help'][Number(key) - 1];
  }
});

attachInput(canvas);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let lastTs = performance.now();
let animTime = ui.shotTime || 0;

function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  const dpr = canvas.width / Math.max(1, W);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (!shotMode) animTime += dt;
  const time = shotMode ? ui.shotTime : animTime;
  const flight = ui.flight;

  if (!shotMode && ui.screen === 'fly' && !ui.paused && flight.state === 'fly') {
    // Seret mouse = menoleh kamera; lepas = kembali halus ke belakang.
    if (mouse.down) {
      flight.camOrbit = Math.max(-2.6, Math.min(2.6, flight.camOrbit + mouse.dragX * 0.004));
      flight.camPitch = Math.max(-0.8, Math.min(0.8, flight.camPitch - mouse.dragY * 0.003));
      mouse.dragX = 0; mouse.dragY = 0;
    } else {
      flight.camOrbit *= Math.exp(-dt * 2.2);
      flight.camPitch *= Math.exp(-dt * 2.2);
    }
    const events = stepFlight(flight, flightControls(), dt);
    handleEvents(events);
    const lift = flight.liftNow || { thermal: 0 };
    updateFlightAudio(flight.plane.speed, flight.plane.vario, lift.thermal > 0.7, flight.time);
  }
  if (!shotMode) {
    for (const toastItem of flight.toasts) toastItem.ttl -= dt;
    flight.toasts = flight.toasts.filter((t) => t.ttl > 0);
  }

  drawScene(ctx, W, H, flight, time);
  if (ui.screen === 'menu') drawMenu(ctx, W, H, ui, time);
  else if (ui.screen === 'debrief' && ui.result) {
    drawHud(ctx, W, H, flight, time, ui);
    drawDebrief(ctx, W, H, flight, ui.result, ui.newFeats);
  } else {
    drawHud(ctx, W, H, flight, time, ui);
    if (ui.paused) drawPause(ctx, W, H);
  }
  void isMuted;
}
requestAnimationFrame(frame);
