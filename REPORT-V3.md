# Hollow Choir · Laporan v3

**Entry:** `01a26ddb-2bfe-71f5-893d-a1730d5dcd54`
**Commit:** `753fd45` (https://github.com/mroisxyz/hollowchoir)
**Disubmit:** 2026-12-13T05:23Z · dihitung dari round 3 (`10:00Z`) dan final (`16:00Z`)
**Status:** checked, semua pemeriksaan pass; hasil belum diputuskan.

Preview interaktif (galeri 4 screenshot + ringkasan): `D:\Agent Ngentot\rebuild\preview-v3.html`
Game live selama dev server sesi berjalan: <http://localhost:8091/>

---

## 1. Identitas

Roguelike deckbuilder satu act tentang Lamplighter yang turun ke katedral terkubur.
Mekanik signature **Resonance**: tiga tone kartu (Vigil / Dirge / Canticle, plus Hollow
yang netral), note menyala saat tone yang sama dimainkan berturut-turut (maks 3),
kartu **Resonate** tumbuh per note, dan **Crescendo** membayar di 3 note lalu
mengosongkan chord. Preview chord dan angka kartu dihitung live dengan rumus engine
yang sama (`engine/resonance.js`, `engine/formulas.js`).

## 2. Isi

- 45 kartu (3 archetype + netral, semuanya punya versi upgrade)
- 14 relik
- 15 musuh + The Hollow Bishop
- 11 status
- Peta 9 baris bercabang: combat / elite / rest / shop / event / boss
- 6 event
- Reward kartu, upgrade, shop + purge, rest, seeded RNG
- Keyboard + mouse, art SVG prosedural, SFX WebAudio tanpa aset eksternal

## 3. Perubahan pada pass v3

| Area | Perubahan |
| --- | --- |
| Legibilitas | Judul kartu 14px, body 12,2px, intent 16px (angka 19px), nama musuh 16px, note chord 15px, sigil 68px |
| Kontras | Kartu, intent pill, node peta dan energy orb dibuat lebih terang/tebal untuk contact sheet yang diperkecil |
| Peta | Node 54px, boss 68px, edge lebih tebal; label melayang dihapus kecuali boss agar tidak menabrak baris berikutnya |
| Hand | Kartu terpilih/hover tidak lagi menggeser seluruh hand; overlap energy orb diperbaiki; hand 10 kartu tidak terpotong (bottom 697, right 874 < discard 876) |
| Cover | 38/80 HP, tiga musuh berstatus, chord 3 note, kartu Crescendo terpilih dengan badge CRESCENDO READY, targeting arrow, block dan tiga status pemain |
| Reward | Empat pilihan kartu + relik |

## 4. QA

| Pemeriksaan | Hasil |
| --- | --- |
| Fight Monte Carlo (`tools/sim.mjs`, 100 fight/baris) | 600 fight · 0 error · 0 NaN · 0 soft-lock |
| Full-run Monte Carlo (`tools/run-sim.mjs`, 240 run) | win rate **24,6%** (Vigil 26,3% · Dirge 36,3% · Canticle 11,3%) |
| Boss win rate saat dicapai | 40,4% · 50,0% · 20,5% |
| Peta ber-seed | 300 · 0 gagal |
| Event / shop / edge case | 18 / ok / 5 · 0 gagal |
| Browser E2E 1000×700 | 0 error console · 0 request jaringan eksternal |
| Bounty gate | **17 pass · 0 fail** |
| Dossier | 454.243 byte |
| Screenshot | 4× 1000×700 JPEG: 77,9 / 31,8 / 47,8 / 55,7 KB |

## 5. Batasan yang tersisa

1. **Canticle** masih archetype terlemah (11,3% run win vs Vigil 26,3% / Dirge 36,3%).
2. **Satu act, satu boss**; variasi run bagus tetapi belum seluas game multi-act.
3. **Outline source** terpotong cap 160 KiB pada CSS terakhir (0 file hilang utuh).
4. **Posisi round 2:** 6.766 dari 11.035. Top 200 final masih jauh; judging berupa
   win rate berpasangan sehingga margin tipis sangat menentukan.
5. Kit lokal level 197 vs situs level 198: unduh kit terbaru sebelum pass berikutnya.

## 6. Cara menjalankan

```sh
node serve.ts          # http://localhost:8080
```

QA ulang:

```sh
node tools/sim.mjs --fights 200
node tools/run-sim.mjs --runs 240
```
