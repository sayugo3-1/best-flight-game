// THERMAL — Layang di Atas Terasering: data permainan.
// 12 sortie dalam 3 musim angin, 3 glider, 9 refit, 15 feat, 3 kesulitan.
// Semua nama, angka, dan rute orisinal untuk game ini.

export const SEASONS = [
  {
    id: 'fajar', name: 'Fajar Tenang', short: 'FAJAR',
    desc: 'Udara pagi masih dingin. Thermal lemah tapi jujur, angin hampir diam.',
    thermal: 0.75, windSpeed: 1.2, windDir: 0.4, gust: 0.15,
    sky: ['#2e4a7a', '#7fb0d8', '#f6c98b', '#ffe3b3'], sun: '#ffd9a0', sunEl: 0.16,
    fog: [246, 205, 160], light: 0.92, water: '#f2c184',
  },
  {
    id: 'lembah', name: 'Angin Lembah', short: 'SIANG',
    desc: 'Sawah menghangat. Thermal kuat, angin lembah mendorong ke utara.',
    thermal: 1.25, windSpeed: 4.5, windDir: 0.0, gust: 0.35,
    sky: ['#2f6fb4', '#79b7e2', '#cfe8ef', '#fdf3d8'], sun: '#fff3c4', sunEl: 0.62,
    fog: [205, 228, 232], light: 1.05, water: '#bfe3ea',
  },
  {
    id: 'senja', name: 'Senja Berangin', short: 'SENJA',
    desc: 'Thermal terakhir hari ini, angin gunung kencang dan berputar.',
    thermal: 0.95, windSpeed: 8.0, windDir: -2.2, gust: 0.8,
    sky: ['#3a2d63', '#8a4f7d', '#e2703a', '#ffc46b'], sun: '#ffab52', sunEl: 0.1,
    fog: [240, 176, 132], light: 0.97, water: '#f0a56e',
  },
];

// Rute cekpoin: [x, z, ketinggian] dalam meter. Lapangan desa di (0, -60).
// Tiap musim 4 sortie; rute makin jauh, ring makin sempit, start makin rendah.
export const SORTIES = [
  { id: 1, season: 0, name: 'Layang Pertama', rings: [[0, 520, 330], [260, 980, 360], [-80, 1420, 340]], startAlt: 430, ringR: 62, reward: 60, brief: 'Tiga ring di atas sawah fajar. Rasakan luncurnya, lalu pulang.' },
  { id: 2, season: 0, name: 'Sungai Kecil', rings: [[-420, 700, 340], [-720, 1250, 380], [-260, 1750, 360], [320, 1300, 330]], startAlt: 450, ringR: 58, reward: 80, brief: 'Ikuti sungai ke barat. Thermal pagi di atas petak yang kena matahari.' },
  { id: 3, season: 0, name: 'Atap-Atap Desa', rings: [[520, 620, 320], [880, 1150, 390], [420, 1700, 370], [-420, 1500, 340]], startAlt: 440, ringR: 56, reward: 95, brief: 'Lewati desa-desa lereng timur sebelum kabut naik.' },
  { id: 4, season: 0, name: 'Punggung Dingin', rings: [[-650, 900, 430], [-980, 1600, 500], [-300, 2200, 470], [650, 1900, 420], [500, 900, 350]], startAlt: 520, ringR: 54, reward: 120, brief: 'Ridge lift pertama: tempel sisi gunung yang kena angin.' },
  { id: 5, season: 1, name: 'Sawah Menghangat', rings: [[180, 800, 380], [-520, 1400, 430], [240, 1950, 450], [760, 1350, 400]], startAlt: 470, ringR: 54, reward: 130, brief: 'Thermal siang mulai galak. Putar di kolom burung, jangan serakah.' },
  { id: 6, season: 1, name: 'Dua Lembah', rings: [[-900, 1100, 460], [-1250, 1900, 540], [-500, 2550, 520], [700, 2300, 480], [1050, 1400, 430]], startAlt: 560, ringR: 52, reward: 155, brief: 'Menyeberang dari lembah barat ke timur. Ketinggian adalah uang.' },
  { id: 7, season: 1, name: 'Menara Awan Kecil', rings: [[420, 1000, 520], [980, 1750, 620], [150, 2400, 600], [-850, 2100, 540], [-700, 1100, 450]], startAlt: 600, ringR: 50, reward: 175, brief: 'Naik sampai dasar awan kecil, lalu luncur jauh antar-ring.' },
  { id: 8, season: 1, name: 'Panen Angin', rings: [[-600, 1300, 500], [300, 2100, 580], [1250, 2600, 640], [500, 3200, 600], [-900, 2800, 540], [-1100, 1600, 470]], startAlt: 640, ringR: 48, reward: 210, brief: 'Rute panjang musim siang. Enam ring, satu pendaratan.' },
  { id: 9, season: 2, name: 'Emas Terakhir', rings: [[560, 850, 400], [1020, 1500, 470], [300, 2050, 450], [-620, 1600, 410]], startAlt: 500, ringR: 50, reward: 200, brief: 'Cahaya emas, thermal menipis. Angin gunung mulai turun.' },
  { id: 10, season: 2, name: 'Angin Turun Gunung', rings: [[-980, 1300, 520], [-1400, 2100, 600], [-650, 2850, 570], [650, 2600, 520], [1150, 1650, 460]], startAlt: 620, ringR: 47, reward: 240, brief: 'Ridge lift senja kuat di barat, tapi sink di sisi bayangannya kejam.' },
  { id: 11, season: 2, name: 'Bayang Panjang', rings: [[900, 1200, 500], [1450, 2050, 590], [700, 2900, 620], [-750, 3000, 580], [-1350, 2000, 520], [-800, 1000, 440]], startAlt: 660, ringR: 45, reward: 285, brief: 'Enam ring di cahaya terakhir. Rencanakan tiap meter ketinggian.' },
  { id: 12, season: 2, name: 'Pulang Sebelum Gelap', rings: [[-1200, 1500, 560], [-300, 2600, 650], [1100, 3000, 680], [1600, 1900, 580], [700, 900, 470], [0, 350, 380]], startAlt: 700, ringR: 43, reward: 350, brief: 'Sortie pamungkas: keliling seluruh lembah dan mendarat sebelum gelap.' },
];

export const GLIDERS = [
  {
    id: 'bambu', name: 'Bambu', tag: 'Lambat & stabil',
    desc: 'Sayap lebar dari bambu laminasi. Stall pelan, belok sabar, memaafkan.',
    stall: 11, bestSpeed: 17, glide: 24, turn: 0.75, wingSpan: 1.18,
    body: '#f3ead8', wing: '#e8d9b0', stripe: '#7a9a4e', canopy: '#3d5a66',
  },
  {
    id: 'elang', name: 'Elang', tag: 'Seimbang',
    desc: 'Glider klub desa. Rasio luncur bagus, belok nurut, kecepatan cukup.',
    stall: 14, bestSpeed: 21, glide: 32, turn: 1.0, wingSpan: 1.0,
    body: '#f7f7f2', wing: '#eef0ea', stripe: '#c8432b', canopy: '#274b63',
  },
  {
    id: 'walet', name: 'Walet', tag: 'Cepat & rapuh',
    desc: 'Sayap sempit pemburu jarak. Kencang sekali, stall-nya tidak sopan.',
    stall: 18, bestSpeed: 27, glide: 40, turn: 1.3, wingSpan: 0.82,
    body: '#e8ecf4', wing: '#dfe6f2', stripe: '#2456a6', canopy: '#1d2c4a',
  },
];

// 9 refit, dibeli poin panen. Efeknya nyata di fisika/HUD (lihat physics.js).
export const REFITS = [
  { id: 'sayap', name: 'Sayap Panjang', cost: 120, desc: 'Rasio luncur +18%, stall lebih pelan.' },
  { id: 'winglet', name: 'Winglets', cost: 90, desc: 'Sink di belokan berkurang, putaran thermal lebih rapat.' },
  { id: 'ballast', name: 'Ballast Air', cost: 80, desc: 'Tembus angin kencang lebih baik, tapi stall naik.' },
  { id: 'vario', name: 'Variometer Sensitif', cost: 70, desc: 'Bunyi vario lebih cepat & jujur, panah lift di HUD.' },
  { id: 'peta', name: 'Peta Thermal', cost: 110, desc: 'Kolom thermal terlihat dari jauh di peta mini.' },
  { id: 'rem', name: 'Rem Udara', cost: 85, desc: 'Tahan Shift: buang ketinggian tanpa tambah kecepatan.' },
  { id: 'roda', name: 'Roda Pendarat Lunak', cost: 75, desc: 'Pendaratan kasar dimaafkan, skor lapangan naik.' },
  { id: 'kaca', name: 'Kaca Anti-Silau', cost: 60, desc: 'Silau matahari senja hilang dari kokpit.' },
  { id: 'kompas', name: 'Kompas Gunung', cost: 65, desc: 'Panah cekpoin + jarak selalu presisi, tanda ridge lift.' },
];

export const FEATS = [
  { id: 'first-ring', name: 'Ring Pertama', desc: 'Lewati ring cekpoin pertamamu.' },
  { id: 'first-land', name: 'Kaki di Tanah', desc: 'Mendarat selamat di lapangan desa.' },
  { id: 'bullseye', name: 'Titik Tengah', desc: 'Mendarat dalam 25 m dari tanda tengah lapangan.' },
  { id: 'butter', name: 'Selembut Mentega', desc: 'Sentuh tanah dengan sink di bawah 0,6 m/dtk.' },
  { id: 'thermal-5', name: 'Lima Kolom', desc: 'Naik di 5 thermal dalam satu penerbangan.' },
  { id: 'high-800', name: 'Di Atas 800', desc: 'Capai ketinggian 800 m.' },
  { id: 'high-1100', name: 'Dasar Awan', desc: 'Capai ketinggian 1.100 m.' },
  { id: 'no-ridge', name: 'Tanpa Sandaran', desc: 'Selesaikan sortie tanpa memakai ridge lift.' },
  { id: 'ridge-rider', name: 'Penunggang Punggung', desc: 'Naik 150 m total dari ridge lift.' },
  { id: 'low-save', name: 'Selamat di Ujung', desc: 'Turun di bawah 60 m AGL lalu naik lagi di atas 250 m.' },
  { id: 'fast-140', name: '140 Km/Jam', desc: 'Capai kecepatan 140 km/jam.' },
  { id: 'stall-recover', name: 'Hidung Jatuh', desc: 'Masuk stall lalu pulih tanpa crash.' },
  { id: 'all-seasons', name: 'Tiga Musim', desc: 'Selesaikan sortie di ketiga musim angin.' },
  { id: 'sortie-12', name: 'Pulang Sebelum Gelap', desc: 'Selesaikan sortie 12.' },
  { id: 'clean-route', name: 'Rute Bersih', desc: 'Selesaikan sortie tanpa stall dan tanpa crash.' },
];

export const DIFFICULTIES = [
  { id: 'santai', name: 'Santai', thermalMul: 1.35, gustMul: 0.4, ringMul: 1.3, desc: 'Thermal ramah, ring lebar.' },
  { id: 'biasa', name: 'Biasa', thermalMul: 1.0, gustMul: 1.0, ringMul: 1.0, desc: 'Seperti aslinya.' },
  { id: 'galak', name: 'Galak', thermalMul: 0.75, gustMul: 1.7, ringMul: 0.8, desc: 'Thermal pelit, angin jahat.' },
];

export const FIELD = { x: 0, z: -60, length: 260, width: 44, heading: 0 };
export const WORLD = { bound: 4200, cloudBase: 1150 };
