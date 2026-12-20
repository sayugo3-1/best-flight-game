# THERMAL — Layang di Atas Terasering

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/sayugo3-1/best-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/sayugo3-1/best-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Game pesawat layang (glider) orisinal berbahasa Indonesia di atas lembah
sawah terasering dan punggung gunung, dari fajar sampai senja. Tidak ada
mesin: **ketinggian adalah satu-satunya energi**. Baca thermal dari burung
yang berputar dan debu emas yang naik, tempel ridge lift di sisi gunung yang
kena angin, lewati ring cekpoin berurutan, lalu mendarat presisi di lapangan
desa — titik tengahnya ditandai lingkaran merah.

Entri untuk bounty [Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200)
di [make.fun](https://make.fun).

## Sistem permainan

- **12 sortie dalam 3 musim angin** — Fajar Tenang (thermal lemah, angin
  diam), Angin Lembah (thermal kuat), Senja Berangin (angin gunung kencang,
  ridge lift galak). Tiap musim mengubah kekuatan thermal, arah & kecepatan
  angin, cahaya langit, dan rute ring-nya.
- **3 glider** — Bambu (lambat, stabil, stall pelan), Elang (seimbang),
  Walet (cepat, rapuh, stall galak): beda kecepatan stall, rasio luncur,
  kelincahan belok, dan tampang.
- **9 refit** dibeli poin panen dari penerbangan selesai — sayap panjang,
  winglets, ballast air, variometer sensitif, peta thermal, rem udara, roda
  pendarat lunak, kaca anti-silau, kompas gunung — semuanya berpengaruh
  nyata ke fisika atau HUD.
- **15 feat** dengan kondisi nyata terdeteksi (mendarat di titik tengah, 5
  thermal dalam satu penerbangan, selesai tanpa ridge lift, selamat dari
  stall, dan lain-lain).
- **HUD lengkap**: speed, altitude (MSL + AGL), heading kompas pita,
  variometer, indikator stall, panah + jarak cekpoin, meter energi total,
  peta lembah, dan panel instrumen menyala (4 gauge) di chase view maupun
  kokpit (tombol `C`).
- **Debrief pasca-terbang**: peta rute yang ditempuh, thermal terbaik,
  titik terendah, kualitas pendaratan (sink + jarak ke titik tengah), dan
  satu kalimat jujur penyebab crash.
- **Fisika luncur**: pitch menukar kecepatan ↔ ketinggian, stall nyata
  (hidung jatuh + buffeting), thermal & ridge lift mengangkat, sink sisi
  bayangan gunung, angin + gust mendorong, rem udara membuang ketinggian.
- **Suara sintesis WebAudio orisinal**: desir angin mengikuti kecepatan,
  variometer berbunyi saat naik, kicau burung dekat thermal, chime ring.
  Tanpa aset luar.
- Pause, restart cepat, 3 pilihan kesulitan (Santai/Biasa/Galak), layar
  cara main, menu hanggar yang bisa diklik (sortie/glider/refit/feat),
  progres tersimpan di browser.

## Kontrol

- **Bank (belok):** `A`/`D` atau `←`/`→`, atau gerakkan mouse
- **Hidung naik/turun:** `W`/`S` atau `↑`/`↓`, atau mouse
- **Rem udara:** tahan `Shift` (setelah refit terpasang)
- **Kamera kokpit/chase:** `C` — seret mouse untuk menoleh
- **Jeda:** `P`/`Esc` · **Ulang sortie:** `R` · **Suara:** `M` · **Bantuan:** `H`
- **Menu:** klik semua kartu dan tombol; `Enter` untuk terbang

## Teknologi

Vanilla JavaScript (tanpa library), canvas 2D dengan renderer 3D prosedural
sendiri: terrain terasering mengikuti kontur, sungai, desa, pohon, gunung
berlapis kabut, langit per musim — semua digambar dari kode, semua suara
dari synth WebAudio. Tanpa file eksternal, tanpa permintaan jaringan, jalan
luring: `node serve.ts`, lalu buka http://localhost:8080.

## Struktur source

- `game/src/config.js` — 12 sortie, 3 musim, 3 glider, 9 refit, 15 feat
- `game/src/world.js` — terrain terasering, thermal, ridge lift, desa, simpanan
- `game/src/physics.js` — fisika luncur, stall, pendaratan, skor
- `game/src/render.js` — renderer 3D prosedural (lembah, ring, burung, glider)
- `game/src/hud.js` — HUD, panel instrumen, menu hanggar, debrief
- `game/src/audio.js` — synth WebAudio (angin, vario, burung)
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — adegan screenshot deterministik (`?shot=...`)
- `game/src/main.js` — loop utama, feat, keadaan layar

## Lisensi

MIT — lihat `LICENSE`.
