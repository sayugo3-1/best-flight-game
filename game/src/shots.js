// Adegan deterministik untuk screenshot (?shot=cover|cockpit|thermal|menu).
// Setiap adegan menempatkan pesawat, kamera, dan keadaan HUD persis seperti
// momen asli permainan — frame-nya render game sendiri, bukan komposisi.
import { SORTIES, GLIDERS, DIFFICULTIES } from './config.js';
import { newFlight } from './world.js';

function baseFlight(sortieIdx, gliderIdx, save) {
  const flight = newFlight(SORTIES[sortieIdx], GLIDERS[gliderIdx], DIFFICULTIES[1], save);
  flight.refits = new Set(['sayap', 'vario', 'peta', 'kompas']);
  flight.time = 186;
  flight.stats.maxAlt = 612;
  flight.stats.thermalsUsed = new Set([0, 3]);
  flight.stats.bestThermal = 3.1;
  return flight;
}

/** Atur ui ke adegan bernama. Mengembalikan true bila mode shot aktif. */
export function stageShot(name, ui) {
  const save = { points: 640, refits: ['sayap', 'vario', 'peta', 'kompas'], feats: ['first-ring', 'first-land', 'thermal-5'], done: { 1: true, 2: true, 3: true, 4: true }, best: { 1: 1420, 2: 1680, 3: 1910, 4: 2240 } };
  ui.save = save;
  ui.paused = false;

  if (name === 'cockpit') {
    // Kokpit senja: panel menyala, ring emas di depan, terasering keemasan.
    const flight = baseFlight(8, 1, save); // Sortie 9 Emas Terakhir
    flight.camMode = 'cockpit';
    flight.plane = { x: 210, y: 468, z: 300, heading: 0.52, speed: 24.5, pitch: -0.03, bank: 0.18, vario: 0.8, agl: 330, stalled: false, buffet: 0 };
    flight.liftNow = { thermal: 0, ridge: 0.9 };
    flight.toasts = [{ msg: '⛰ Ridge lift di lereng timur — tempel punggungnya', ttl: 99 }];
    ui.flight = flight; ui.screen = 'fly'; ui.shotTime = 41.7;
    return true;
  }

  if (name === 'thermal') {
    // Berputar miring di kolom thermal: burung, debu emas, vario naik.
    const flight = baseFlight(6, 2, save); // Sortie 7, glider Walet
    flight.plane = { x: 560, y: 600, z: 1080, heading: 0.62, speed: 26, pitch: 0.02, bank: 0.72, vario: 3.2, agl: 470, stalled: false, buffet: 0 };
    flight.thermals[0].x = 690; flight.thermals[0].z = 1260;
    flight.rings[0].done = true;
    flight.nextRing = 1;
    flight.liftNow = { thermal: 3.4, ridge: 0 };
    flight.toasts = [{ msg: '🕊 Thermal kuat! Putar rapat, jangan keluar kolom', ttl: 99 }];
    ui.flight = flight; ui.screen = 'fly'; ui.shotTime = 63.2;
    return true;
  }

  if (name === 'menu') {
    // Hanggar di atas lembah senja: 12 sortie, 3 musim, progres terlihat.
    const flight = baseFlight(8, 1, save);
    flight.plane = { x: -260, y: 640, z: 500, heading: 0.35, speed: 23, pitch: -0.02, bank: 0.22, vario: 0.4, agl: 520, stalled: false, buffet: 0 };
    ui.flight = flight; ui.screen = 'menu'; ui.tab = 'sortie';
    ui.selSortie = 8; ui.selGlider = 1; ui.selDiff = 1; ui.shotTime = 88.4;
    return true;
  }

  // cover: chase view di atas terasering hijau-emas menuju ring emas,
  // glider besar di frame, panel instrumen menyala, HUD lengkap, burung thermal.
  const flight = baseFlight(4, 1, save); // Sortie 5 Sawah Menghangat, Elang
  flight.plane = { x: 270, y: 428, z: 285, heading: -0.12, speed: 24, pitch: -0.02, bank: -0.32, vario: 1.6, agl: 300, stalled: false, buffet: 0 };
  flight.thermals[0].x = 430; flight.thermals[0].z = 880;
  flight.liftNow = { thermal: 1.9, ridge: 0 };
  flight.toasts = [{ msg: '🕊 Burung berputar = thermal. Ring 1 di depan!', ttl: 99 }];
  ui.flight = flight; ui.screen = 'fly'; ui.shotTime = 27.9;
  return true;
}
