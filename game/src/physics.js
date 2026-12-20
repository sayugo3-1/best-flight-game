// Fisika luncur THERMAL: ketinggian adalah satu-satunya energi.
// Pitch menukar kecepatan <-> ketinggian, stall nyata (hidung jatuh +
// buffeting), thermal & ridge lift mengangkat, angin mendorong, rem udara
// membuang ketinggian, pendaratan dinilai dari sink + posisi di lapangan.
import { FIELD, WORLD } from './config.js';
import { terrainHeight, thermalLift, ridgeLift, clamp, lerp } from './world.js';

const G = 9.81;

/** Parameter efektif glider setelah refit terpasang. */
export function effectiveGlider(flight) {
  const g = flight.glider; const r = flight.refits;
  return {
    stall: g.stall * (r.has('sayap') ? 0.88 : 1) * (r.has('ballast') ? 1.12 : 1),
    bestSpeed: g.bestSpeed * (r.has('ballast') ? 1.15 : 1),
    glide: g.glide * (r.has('sayap') ? 1.18 : 1),
    turn: g.turn * (r.has('winglet') ? 1.12 : 1),
  };
}

/** Sink (m/dtk) dari polar glider pada kecepatan & bank tertentu. */
export function sinkRate(flight, speed, bank) {
  const e = effectiveGlider(flight);
  const base = e.bestSpeed / e.glide;
  const off = (speed - e.bestSpeed) / e.bestSpeed;
  let sink = base * (1 + 2.6 * off * off) + Math.max(0, speed - e.bestSpeed * 1.7) * 0.045;
  const load = 1 / Math.max(0.35, Math.cos(bank));
  sink *= Math.pow(load, flight.refits.has('winglet') ? 1.1 : 1.6);
  if (flight.plane.stalled) sink += 2.1;
  return sink;
}

/**
 * Satu langkah fisika. input: {pitch -1..1 (naik+), bank -1..1, brake bool}
 * Mengembalikan peristiwa: 'ring' | 'landed' | 'crash' | 'stall' | null.
 */
export function stepFlight(flight, input, dt) {
  const p = flight.plane;
  const e = effectiveGlider(flight);
  const events = [];
  flight.time += dt;

  // --- Kendali: bank untuk belok, pitch untuk tukar energi ---
  const targetBank = input.bank * 0.95;
  p.bank = lerp(p.bank, targetBank, 1 - Math.exp(-dt * 3.2));
  const pitchAuthority = p.stalled ? 0.25 : 1;
  const targetPitch = clamp(input.pitch, -1, 1) * 0.34 * pitchAuthority;
  p.pitch = lerp(p.pitch, targetPitch, 1 - Math.exp(-dt * 2.4));

  // Stall: di bawah kecepatan stall hidung jatuh sendiri, sayap bergetar.
  const wasStalled = p.stalled;
  p.stalled = p.speed < e.stall * (1 + Math.abs(p.bank) * 0.35);
  if (p.stalled) {
    p.pitch = lerp(p.pitch, -0.42, 1 - Math.exp(-dt * 2.2));
    p.buffet = Math.min(1, p.buffet + dt * 3);
    if (!wasStalled) { flight.stats.stalls += 1; events.push('stall'); }
  } else {
    p.buffet = Math.max(0, p.buffet - dt * 2.5);
    if (wasStalled && p.speed > e.stall * 1.25) events.push('stall-recovered');
  }

  // --- Kecepatan: gravitasi sepanjang lintasan lawan hambatan polar ---
  const brake = input.brake && flight.refits.has('rem');
  const dragAccel = (sinkRate(flight, p.speed, p.bank) * G) / Math.max(8, p.speed);
  p.speed += (-G * Math.sin(p.pitch) - dragAccel * 0.34 - (brake ? 2.6 : 0)) * dt;
  p.speed = clamp(p.speed, 6, 62);

  // Belok terkoordinasi: laju belok dari bank & kecepatan.
  const turnRate = (G * Math.tan(clamp(p.bank, -1.1, 1.1)) / Math.max(10, p.speed)) * e.turn;
  p.heading += turnRate * dt;

  // --- Gerak + angin + gust ---
  const gust = flight.season.gust * flight.difficulty.gustMul;
  const gustX = Math.sin(flight.time * 0.7 + p.z * 0.002) * gust * 1.6;
  const gustZ = Math.cos(flight.time * 0.53 + p.x * 0.002) * gust * 1.2;
  const vx = Math.sin(p.heading) * p.speed * Math.cos(p.pitch) + flight.wind.x + gustX;
  const vz = Math.cos(p.heading) * p.speed * Math.cos(p.pitch) + flight.wind.z + gustZ;
  p.x += vx * dt;
  p.z += vz * dt;
  p.x = clamp(p.x, -WORLD.bound, WORLD.bound);
  p.z = clamp(p.z, -900, WORLD.bound);

  // --- Vertikal: lintasan pitch - sink + lift udara ---
  const th = thermalLift(flight.thermals, p.x, p.y, p.z);
  const thLift = th.lift * flight.difficulty.thermalMul;
  const rdLift = ridgeLift(p.x, p.y, p.z, flight.wind);
  if (thLift > 0.55 && th.nearest) {
    if (!flight.stats.thermalsUsed.has(th.nearest.id)) {
      flight.stats.thermalsUsed.add(th.nearest.id);
      events.push('thermal-new');
    }
    flight.stats.bestThermal = Math.max(flight.stats.bestThermal, thLift);
  }
  if (rdLift > 0) flight.stats.ridgeGain += rdLift * dt;
  flight.liftNow = { thermal: thLift, ridge: rdLift, nearestThermal: th.nearest, nearestD: th.nearestD };

  const sink = sinkRate(flight, p.speed, p.bank) + (brake ? 2.4 : 0);
  const vy = Math.sin(p.pitch) * p.speed - sink + thLift + rdLift;
  p.vario = lerp(p.vario, vy, 1 - Math.exp(-dt * (flight.refits.has('vario') ? 5 : 2.2)));
  p.y += vy * dt;
  if (p.y > WORLD.cloudBase + 160) p.y = WORLD.cloudBase + 160;

  const ground = terrainHeight(p.x, p.z);
  p.agl = p.y - ground;
  const st = flight.stats;
  st.maxAlt = Math.max(st.maxAlt, p.y);
  st.minAgl = Math.min(st.minAgl, p.agl);
  st.maxSpeed = Math.max(st.maxSpeed, p.speed * 3.6);
  if (p.agl < 60 && p.agl > 4) st.lowSaveArmed = true;
  if (st.lowSaveArmed && p.y > 250 + ground) st.lowSaveDone = true;
  if (flight.time - (st.lastRoute || 0) > 1.2) {
    st.lastRoute = flight.time;
    st.route.push({ x: p.x, z: p.z, y: p.y });
  }

  // --- Ring cekpoin berikutnya ---
  const ring = flight.rings[flight.nextRing];
  if (ring) {
    const d = Math.hypot(p.x - ring.x, p.y - ring.y, p.z - ring.z);
    if (d < ring.r) {
      ring.done = true;
      flight.nextRing += 1;
      events.push(flight.nextRing >= flight.rings.length ? 'all-rings' : 'ring');
    }
  }

  // --- Sentuh tanah: mendarat atau crash ---
  if (p.agl <= 1.2) {
    p.y = ground + 1.2;
    const onField = Math.abs(p.x - FIELD.x) < FIELD.width / 2 + 14
      && Math.abs(p.z - FIELD.z) < FIELD.length / 2 + 20;
    const aligned = Math.abs(Math.sin(p.heading)) < 0.45;
    const gentle = vy > -(flight.refits.has('roda') ? 3.4 : 2.2);
    const slowEnough = p.speed < e.stall * 1.9;
    if (onField && aligned && gentle && slowEnough) {
      const distCenter = Math.hypot(p.x - FIELD.x, p.z - FIELD.z);
      st.landQuality = {
        sink: Math.abs(vy), distCenter,
        label: distCenter < 25 && Math.abs(vy) < 0.8 ? 'SEMPURNA — titik tengah!'
          : Math.abs(vy) < 1.2 ? 'Lembut sekali' : Math.abs(vy) < 2 ? 'Mendarat baik' : 'Kasar, tapi selamat',
      };
      events.push('landed');
    } else {
      st.cause = !onField
        ? 'Kamu kehabisan ketinggian jauh dari lapangan — thermal terakhir dilewatkan.'
        : !aligned ? 'Masuk lapangan menyamping; glider tidak sempat diluruskan.'
          : !gentle ? 'Turun terlalu curam di detik terakhir; flare-nya terlambat.'
            : 'Terlalu kencang saat menyentuh tanah; rem udara / S-turn akan membantu.';
      if (st.stalls > 0 && p.speed < e.stall) st.cause = 'Stall di ketinggian rendah: hidung jatuh dan tanah keburu datang.';
      events.push('crash');
    }
    flight.state = 'done';
  }
  return events;
}

/** Skor akhir penerbangan + poin panen yang diperoleh. */
export function scoreFlight(flight, landed) {
  const st = flight.stats;
  const ringsDone = flight.rings.filter((r) => r.done).length;
  let score = ringsDone * 220 + Math.round(st.maxAlt * 0.35) + Math.round(flight.time * 1.5);
  if (landed && st.landQuality) {
    score += 500 + Math.max(0, 300 - Math.round(st.landQuality.distCenter * 2.2));
    score += Math.max(0, 160 - Math.round(st.landQuality.sink * 60));
  }
  const complete = ringsDone === flight.rings.length && landed;
  const points = Math.round((flight.sortie.reward * (ringsDone / flight.rings.length))
    + (complete ? flight.sortie.reward * 0.6 : 0) + (landed ? 25 : 0));
  st.score = score; st.points = points; st.complete = complete;
  return { score, points, complete, ringsDone };
}
