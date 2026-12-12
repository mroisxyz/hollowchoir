# Hollow Choir

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mroisxyz/hollowchoir/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mroisxyz/hollowchoir/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

**Laporan lengkap build, desain, QA dan penyerahan.**
Entry: **Hollow Choir** — roguelike deckbuilder orisinal untuk make.fun.
Semua kode game ditulis dari nol di sesi ini; tidak ada kode dari repository lama yang disalin.

---

## 1. Ringkasan

| | |
| --- | --- |
| Judul | **Hollow Choir** |
| Genre | Roguelike deckbuilder, satu act, satu boss |
| Platform | Desktop browser (Chrome), HTML + CSS + JavaScript murni |
| Build step | Tidak ada. `game/index.html` dibuka lewat static server |
| Aset eksternal | Tidak ada. Semua art SVG dibuat kode, semua suara WebAudio |
| Bahasa | JavaScript ES modules |
| Lisensi | MIT |
| Ukuran game | 29 modul JS + 2 stylesheet + 1 halaman HTML |
| Kontrol | Keyboard + mouse |

Hollow Choir adalah permainan kartu roguelike tentang seorang **Lamplighter** yang turun ke katedral terkubur. Setiap ruangan adalah pertarungan kartu: satu tangan kartu, satu kolam **Energy**, dan musuh yang memperlihatkan **intent** dengan angka pasti sebelum menyerang. Pemain membangun deck, menyalakan chord **Resonance**, dan menaklukkan **The Hollow Bishop** di dasar nave.

> [!NOTE]
> Repository ini adalah entry untuk bounty make.fun *Make the best roguelike deckbuilder game*. Halaman kompetisi: <https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600>.

---

## 2. Screenshot

Empat render asli game, diambil dari browser pada viewport 1000×700. Nama file pertama (secara alfabet) adalah cover.

![Combat](screenshots/1-combat.jpg)

| | |
| --- | --- |
| ![Map](screenshots/2-map.jpg) | ![Reward](screenshots/3-reward.jpg) |
| Peta nave bercabang | Hadiah setelah pertarungan |
| ![Shop](screenshots/4-shop.jpg) | |
| Reliquary (toko) | |

Spesifikasi gambar: 1000×700 piksel (sisi panjang ≤ 1280, sisi pendek ≥ 480), JPEG, masing-masing di bawah 256 KiB.

---

## 3. Mekanik signature: Resonance

Setiap kartu memiliki **tone**:

| Tone | Warna | Peran |
| --- | --- | --- |
| **Vigil** | biru baja | Block, thorns, pertahanan, serangan balik |
| **Dirge** | ungu | Dissonance, pembusukan, pelemahan |
| **Canticle** | emas | Draw, Energy, tempo, Resonance |
| **Hollow** | abu-abu | Tanpa tone: tidak menambah dan tidak memutus rantai |

Aturannya:

1. Mainkan dua kartu **dengan tone sama berturut-turut** → satu note **Resonance** menyala (maksimum 3).
2. Kartu ber-kata **Resonate** mendapat bonus untuk setiap note yang menyala.
3. Kartu **Crescendo** di 3 note membayar efek besarnya, lalu **mengosongkan chord**.
4. Berganti tone memutus rantai (Resonance kembali 0). Kartu Hollow tidak memutusnya.
5. Resonance di-reset saat turn berakhir.

Ini membuat setiap tangan menjadi teka-teki urutan: bertahan sekarang, atau menyiapkan chord dan memukul lebih keras? Intent musuh yang terbaca menentukan jawabannya.

---

## 4. Isi permainan

### 4.1 Kartu
- **45 kartu**, masing-masing punya versi upgrade (`+`).
- Tiga archetype penuh: **Vigil**, **Dirge**, **Canticle**, plus kartu **Hollow** netral.
- Contoh: *Vesper Strike* (damage yang tumbuh per note), *Iron Rosary* (block per note), *Sexton's Hammer* (Crescendo: block), *Guardian Chant* (Crescendo: gandakan block), *Dirge Bolt*, *Wither*, *Grave Bloom*, *Ossuary*, *Chime*, *Crescendo Call*, *Gloria*, *Alleluia*.
- Starter deck (11 kartu): 5× *Iron Hymn*, 4× *Ward Chant*, 1× *Hollow Toll*, 1× *First Chime*.

### 4.2 Relik (14)
*Cracked Bell*, *Wax Seal*, *Choir Key*, *Mourner's Coin*, *Thurible*, *Iron Rosary*, *Candle Stub*, *Dissonant Fork*, *Silent Hymnal*, *Vesper Bell*, *Pallid Mask*, *Grave Lantern*, *Hollow Crown*, *Pilgrim's Staff*.

Relik mengubah aturan run: note awal, block awal, draw tambahan, energi tambahan, revive sekali, hadiah kartu ekstra, dan lain-lain.

### 4.3 Musuh (15 + boss)
- **Normal:** Mourner Wisp, Choir Rat, Pallbearer, Hush Hound, Candle Moth, Gravebell, Vesper Knight, Widow of Wax, Thurible Bearer, Wax Child, Bell-Ringer.
- **Elite:** Drowned Deacon, Crypt Cantor, Pallid Chorister.
- **Boss:** **The Hollow Bishop** (170 HP, pola serangan/block/poison/buff; `enrage` saat HP ≤ 50%: +3 Strength dan +10 Block sekali).

Setiap musuh punya pola gerakan yang berulang, dan setiap intent menampilkan angka yang sudah dihitung setelah Strength/Weak/Vulnerable.

### 4.4 Status (11)
Weak, Frail, Vulnerable, Dissonance, Strength, Dexterity, Thorns, Regen, Inspiration, Dirge Amp, Ritual.

### 4.5 Peta dan struktur run
- **9 baris** bercabang, dari pintu sampai takhta Bishop.
- Tipe ruangan: `combat`, `elite`, `rest` (Vestry), `shop` (Reliquary), `event` (Omens), `boss`.
- Setiap baris punya 1–3 node; edge memastikan setiap node bisa dicapai dari pintu dan bisa mencapai boss.
- Run berakhir jika menang melawan boss atau HP mencapai 0.

### 4.6 Event
Lima omen dengan 3 pilihan masing-masing: *The Silent Confessional*, *The Bell That Should Not Ring*, *The Wax Merchant*, *Choir of Statues*, *The Pilgrim's Bowl*.

### 4.7 Ekonomi dan progres
- Gold dari pertarungan, elite, boss, event.
- Hadiah kartu (3 pilihan; 4 untuk elite; +1 dengan *Grave Lantern*), hadiah relik dari elite.
- Vestry: istirahat (heal 30% Max HP) atau refine satu kartu.
- Reliquary: beli kartu/relik, dan layanan menghapus kartu dengan harga yang naik tiap pembelian.
- Upgrade kartu juga bisa didapat dari event.

---

## 5. Alur satu run

```
Title
  └─ Begin Descent
       └─ Map ──► Combat / Elite / Boss ──► Reward (gold, card, relic)
       │             └─ menang → kembali ke Map
       │             └─ kalah  → End (defeat)
       ├─ Rest ─────► heal atau upgrade
       ├─ Shop ─────► beli kartu/relik, hapus kartu
       ├─ Event ────► pilihan omen
       └─ Boss ─────► Reward ──► End (victory)
```

Kontrol:
- Klik kartu untuk memilih, klik musuh untuk membidik, atau **drag** kartu ke target.
- `1–9` memilih kartu, `Enter` memainkannya, `E` mengakhiri turn, `D` membuka deck, `M` mute, `Esc` menutup overlay.

---

## 6. Arsitektur dan struktur file

Prinsipnya: logika murni dipisahkan dari tampilan; kartu adalah data; semua acak berasal dari satu RNG ber-seed.

```
game/
  index.html                 halaman (tanpa aset eksternal)
  styles/
    base.css                 variabel, reset, tipografi, tombol, tooltip
    screens.css              semua layar: title, map, combat, card, shop, rest, event, end
  src/
    main.js                  boot: app, input, shot mode
    flow.js                  app object: run, layar, aksi, animasi log
    rng.js                   hash seed + Mulberry32 (seeded)
    audio.js                 sintesis WebAudio (tanpa file suara)
    data/
      cards.js               45 kartu, op, teks kartu, upgrade
      enemies.js             musuh, pola gerakan, encounter
      relics.js              14 relik dan hook-nya
      events.js              5 omen dan cabangnya
      statuses.js            nama, warna, deskripsi status
    engine/
      state.js               run: deck, gold, relic, map position, helper
      map.js                 generator peta bercabang + reachability
      combat.js              aturan tempur murni (tanpa DOM)
      rewards.js             encounter, reward, shop, event, rest
    ui/
      art.js                 semua art prosedural (SVG)
      dom.js                 helper DOM
      fx.js                  angka melayang, shake, toast, banner, ghost kartu
      card-view.js           satu kartu untuk hand/reward/shop/deck
      chrome.js              top bar (HP, gold, relic, seed)
      render.js              router layar + overlay deck/upgrade/remove
      title-view.js          layar judul + manual
      map-view.js            peta nave
      combat-view.js         arena, intent, hand, energy, resonance, drag
      reward-view.js         hadiah setelah bertarung
      shop-view.js           reliquary
      rest-view.js           vestry
      event-view.js          omens
      end-view.js            victory/defeat
      input.js               keyboard, tooltip, audio unlock
      shots.js               state deterministik untuk screenshot
tools/
  sim.mjs                    QA Monte Carlo headless
```

### 6.1 Prinsip engine
- **`combat.js` bebas DOM.** Browser dan `tools/sim.mjs` menjalankan fungsi yang sama.
- **Kartu adalah data.** `ops` dibaca engine; `opText` menghasilkan teks kartu dari op yang sama, jadi angka di layar tidak bisa menyimpang dari efeknya.
- **Seeded RNG.** Satu `Rng` (Mulberry32) mengalirkan map, draw, reward, dan pola acak; seed yang sama menghasilkan run yang sama.
- **Log combat.** Engine mencatat kejadian (`damage`, `block`, `heal`, `status`, `resonance`, `crescendo`, `death`, `win`, `lose`); UI mengubahnya menjadi angka melayang, getar, dan suara.
- **State eksplisit.** Fungsi engine memutasi state run/combat secara eksplisit; UI me-render ulang setelah aksi. Sederhana, deterministik, dan mudah diuji.

---

## 7. Art dan suara

Semua visual dan audio dihasilkan game sendiri:

- **Kartu:** rose window SVG prosedural di-seed dari id kartu (ring, petal, star polygon, titik).
- **Musuh:** sosok berjubah yang diparametrisasi per bentuk (wisp, rat, hound, moth, knight, bishop, …) dengan mata bercahaya dan animasi `animate` SVG.
- **Pemain:** Lamplighter dengan lentera bercahaya.
- **Latar:** arch nave dan vignette CSS.
- **Suara:** osilator dan noise WebAudio; bel, pukulan, block, heal, poison, resonance, crescendo, koin, menang, kalah, upgrade. Tidak ada file audio.

Tidak ada gambar, font, atau suara eksternal yang dimuat. Halaman hanya memuat file di `game/`.

---

## 8. QA

### 8.1 Monte Carlo headless

`node tools/sim.mjs --fights 60` memainkan ratusan pertarungan melalui engine asli dengan bot greedy, lalu memeriksa:
- semua angka finite (tidak ada `NaN`/`Infinity`),
- HP selalu dalam batas,
- setiap pertarungan berakhir (tidak ada soft-lock; batas langkah 400),
- setiap peta bisa mencapai boss.

Hasil final (60 fight per baris, bot mulai tiap fight dengan HP penuh):

| Skenario | Menang | Kalah | Error | Rata-rata HP sisa | Turn |
| --- | ---: | ---: | ---: | ---: | ---: |
| Starter deck · skirmish | 60 | 0 | 0 | 66% | 5.0 |
| Starter + 4 kartu · skirmish | 60 | 0 | 0 | 72% | 5.1 |
| Starter + 10 kartu + 2 relik | 60 | 0 | 0 | 81% | 5.5 |
| Mid deck · elite | 60 | 0 | 0 | 51% | 7.6 |
| Strong deck · boss | 60 | 0 | 0 | 55% | 9.3 |
| Semua kartu, semua upgrade · elite | 60 | 0 | 0 | 85% | 4.7 |

Catatan jujur: bot memulai setiap fight dengan HP penuh, sedangkan run sungguhan membawa sisa HP antar-fight. Karena itu angka menang 100% di atas bukan klaim bahwa run selalu menang; elite dan boss memang menguras sekitar separuh HP.

Pemeriksaan lain:

| Pemeriksaan | Hasil |
| --- | --- |
| 300 peta ber-seed | 0 kegagalan (semua node reachable, boss reachable) |
| 15 cabang event | 0 kegagalan, HP/gold/max HP tetap valid |
| Beli kartu, beli relik, hapus kartu di shop | lolos |
| Edge case: revive *Pallid Mask*, exhaust, Crescendo mengosongkan chord, Dissonance membunuh, semua intent musuh | 5/5 lolos |

### 8.2 Uji browser

Diuji di Chromium (in-app browser) dengan viewport 1000×700:

- title → how to play → begin → map → combat,
- main kartu lewat klik dan lewat drag,
- end turn (klik tombol di top bar dan tombol `E`),
- menang → reward → ambil kartu → kembali ke map,
- shop (beli kartu), remove overlay,
- rest (heal dan upgrade),
- event (pilihan dan hasil),
- deck overlay (`D`), `Esc`,
- defeat dan victory,
- **nol error console** di semua layar, dan tidak ada elemen yang keluar viewport.

### 8.3 Screenshot

Empat screenshot asli dari browser, 1000×700, JPEG 30–70 KB, semuanya di bawah batas 256 KiB.

### 8.4 Dossier

`MAKEFUN_OUTPUT_DIR=out node main.ts` menulis `out/dossier.json` sebesar **429.900 byte** (batas 1,5 MiB). Teks source dibatasi 160 KiB oleh library kit; pada build ini teks terpotong pada file terakhir (0 file utuh hilang, sekitar 11,7 KB dari satu file CSS tidak tertampil).

---

## 9. Batasan yang diketahui

- Satu act dan satu boss; tidak ada potion.
- Balance diukur dengan bot greedy, bukan pemain manusia.
- Di viewport sempit (≤900px) kartu mengecil; game dirancang untuk desktop.
- Teks dossier terpotong oleh cap 160 KiB (lihat 8.4), bukan karena file hilang.

---

## 10. Menjalankan game

```sh
node serve.ts          # server statis di http://localhost:8080
```

`serve.ts` hanya melayani `game/`; tidak ada build step. Bisa juga dibuka dengan static server apa pun.

## 11. Menyerahkan entry

`main.ts` menyalin `game/` dan `screenshots/` ke output dan menulis `dossier.json` dengan `buildDossier` dari `vendor/makefun-game.ts`:

```sh
mkdir out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## 12. QA ulang

```sh
node tools/sim.mjs --fights 200
```

## 13. Lisensi

MIT. Semua gambar dan suara dihasilkan oleh kode game sendiri; `vendor/makefun-game.ts` adalah pustaka kit make.fun yang disertakan apa adanya.
