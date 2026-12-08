# Materi Lengkap Topik CCA-F Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Setiap topik di peta CCA-F mendapat materi empat bagian (Why This Matters, Core Concepts, Worked Examples, Let's Keep Learning). Materinya ditulis sebagai satu file markdown per topik, lalu ditampilkan di panel peta.

**Architecture:** Materi ditulis di `cca-f/topik/<domain>/<nn>-<slug>.md`. Script `scripts/build-topics.mjs` memparse dan memvalidasi semua file, lalu menulis `cca-f/topik.js` (`window.TOPIK = {id: {...}}`). Peta memuat `topik.js` lewat `<script src>`, menggabungkan isinya ke data topik berdasarkan `id`, lalu `leafHtml` merender format baru. Topik yang belum punya file markdown memakai ringkasan lama dari array `B`.

**Tech Stack:** HTML/CSS/JS tanpa library, Node 24 untuk build dan validasi (tanpa dependensi), `agent-browser` untuk cek visual, dan `publish_files` (multi-file: `index.html` + `topik.js`).

**Spec:** `docs/superpowers/specs/2026-12-08-cca-f-materi-topik-design.md`

## Global Constraints

- Ruang lingkup hanya CCA-F (46 topik). CCAO-F tidak disentuh.
- Bahasa Indonesia untuk pemula. Istilah teknis tetap Inggris dan dijelaskan saat pertama muncul.
- Isi hanya berasal dari panduan Preporato, panduan paullarionov, dan dokumentasi resmi. Tidak ada fakta karangan.
- Kunci localStorage `ccaf-map-v1` dan id topik (`d1-0`, dst.) tidak berubah.
- Peta harus tetap bisa dibuka langsung dari disk (`file://`), jadi materi dimuat dengan `<script src>`, bukan `fetch`.
- `topik.js` adalah hasil build. Jangan diedit manual; header file menyebutkan hal ini.
- Publish ke slug `b406b256-ddab-49c0-a3a0-d2098d0298c9` dengan file `index.html` (dari `cca-f/mindmap.html`) dan `topik.js`. `base_version` saat ini `1796716851-6323`.
- Jangan commit git kecuali pengguna memintanya.

## Format markdown (dibaca parser)

```
---
id: d1-0
related: [d1-1, d1-2]
---
# Judul topik
## Why This Matters
paragraf
## Core Concepts
### Nama konsep          (2–3 konsep)
paragraf definisi
- poin                   (2–4 poin)
## Jebakan Ujian
paragraf
## Worked Examples
paragraf pengantar
### Contoh 1: Judul      (tepat 2 contoh)
paragraf situasi
1. **Judul langkah:** isi   (tepat 3 langkah)
```kode opsional```
## Let's Keep Learning
paragraf ajakan
```

Teks di dalamnya boleh memakai `` `kode` `` dan `**tebal**`.

Hasil parser per topik: `{why, concepts:[{h,def,pts}], trap, exIntro, examples:[{title,ctx,steps:[{h,t}],code?}], keep, related}`.

## Review Focus

1. File markdown yang tidak lengkap, misalnya kurang satu bagian, hanya dua langkah, atau `related` salah. Harapannya build gagal dengan pesan yang menyebut file dan masalahnya, dan `topik.js` tidak ditulis.
2. `topik.js` tidak ada atau gagal dimuat. Harapannya peta tetap jalan dengan ringkasan lama dan tidak ada error.
3. Dua file dengan `id` yang sama, atau `id` yang tidak ada di peta. Harapannya build gagal.
4. Teks berisi `<`, `&`, atau tanda kutip. Harapannya tampil apa adanya dan tidak menjadi HTML.
5. Panel di ponsel (390px) dengan materi panjang. Harapannya bisa di-scroll sampai bawah, dan kode tidak melebarkan layar.

---

### Task 1: Build markdown → topik.js, loader di peta, migrasi "Agentic loop"

**Files:**
- Create: `scripts/build-topics.mjs`, `cca-f/topik/d1/01-agentic-loop.md`, `cca-f/topik.js` (hasil build)
- Delete: `scripts/check-topics.mjs` (validasinya pindah ke build)
- Modify: `cca-f/mindmap.html`
  - kembalikan ringkasan lama `d1-0` (`d`, `trap`, `code`) dari `scratchpad/mindmap.bak.html`
  - tambahkan `<script src="topik.js"></script>` sebelum script utama
  - gabungkan `window.TOPIK` ke data topik setelah `ALL` dibangun
  - pencarian juga mencakup teks materi

**Interfaces:**
- Produces: `node scripts/build-topics.mjs cca-f`. Script ini membaca `cca-f/topik/**/*.md` dan id peta dari `cca-f/mindmap.html`. Jika semua valid: menulis `cca-f/topik.js`, mencetak `built N/46`, exit 0. Jika tidak: mencetak `FAIL <file>: <alasan>`, exit 1, dan tidak menulis apa pun.
- Produces: `window.TOPIK[id]` dengan bentuk seperti di atas. `leafHtml(l)` merender format baru jika `l.why` ada.

- [ ] **Step 1:** Tulis `build-topics.mjs`, berisi parser dan aturan validasi:
  - `why`, `trap`, `exIntro`, dan `keep` tidak kosong
  - 2–3 konsep, masing-masing punya `h` dan `def`, dengan 2–4 poin
  - tepat 2 contoh, masing-masing dengan tepat 3 langkah yang punya `h` dan `t`
  - `related` berisi 1–2 id yang ada di peta dan bukan id topik itu sendiri
  - `id` ada di peta dan unik
- [ ] **Step 2 (RED):** Buat salinan topik yang kurang satu langkah di folder sementara, lalu jalankan build pada folder itu. Harapannya: `FAIL ... steps`, exit 1, dan `topik.js` tidak ditulis.
- [ ] **Step 3:** Pindahkan materi "Agentic loop" ke `cca-f/topik/d1/01-agentic-loop.md`. Kembalikan ringkasan lama `d1-0` di HTML, tambahkan loader dan merge, serta perluas pencarian ke `why` dan nama konsep.
- [ ] **Step 4 (GREEN):** `node scripts/build-topics.mjs cca-f` → `built 1/46`, exit 0.
- [ ] **Step 5:** Cek visual dengan `agent-browser`:
  - di 1400px dan 390px, `d1-0` menampilkan empat heading, dan `d1-1` masih format lama
  - setelah `topik.js` di-rename sementara, `d1-0` tampil sebagai ringkasan lama tanpa error
  - `agent-browser errors` kosong
- [ ] **Step 6:** Publish `index.html` + `topik.js`, perbarui `cca-f/README.md` (cara build), lalu **berhenti untuk review pengguna**.

### Task 1b: Cabang "Mulai di sini" + jalur belajar (status: selesai)

**Files:**
- Modify: `cca-f/mindmap.html`
  - cabang `ds` di awal `B`
  - `const PATH=[[tahap,[id...]],...]`
  - tombol sebelum/berikutnya mengikuti PATH, dengan nomor topik dan tahap di panel
  - daftar tahap di panel ringkasan
- Modify: `scripts/build-topics.mjs`. Build gagal jika PATH tidak memuat setiap id peta tepat satu kali.
- Create: `cca-f/topik/ds/01-dasar-claude-api.md`, `02-apa-itu-tool.md`, `03-agent-vs-chatbot.md`
- Modify: `cca-f/topik/d1/01-agentic-loop.md`, agar merujuk ke topik "Apa itu tool"

- [ ] **RED:** hapus satu id dari PATH di salinan HTML, lalu jalankan build. Harapannya `FAIL ... PATH`, exit 1.
- [ ] **GREEN:** build → `built 4/49`, exit 0. Cek di browser bahwa urutan tombol berikutnya adalah ds-0 → d1-8 → ds-1 → ds-2 → d1-0, lalu publish.

### Task 1d: Kuis 5 soal per topik

**Files:**
- Modify: `scripts/build-topics.mjs`. Tambah `Kuis` ke daftar bagian wajib dengan urutan Why → Core Concepts → Jebakan Ujian → Worked Examples → Kuis → Let's Keep Learning. Parser `### Soal N`, paragraf pertanyaan, opsi `- [ ]`/`- [x]`, dan penjelasan `  > `. Output: `quiz:[{q, opts:[{t, ok:boolean, why}]}]`.
- Modify: `cca-f/mindmap.html`. Fungsi `quizHtml(l)` dirender di `<div id="quiz">` setelah Worked Examples. Status jawaban disimpan di memori (`QA[id]={qi:oi}`) dan tidak masuk localStorage. Klik opsi hanya me-render ulang `#quiz`, bukan seluruh panel, supaya posisi scroll tidak lompat. Tombol `Ulangi kuis` mengosongkan `QA[id]`.
- Modify: 4 file topik yang sudah ada, masing-masing ditambah 5 soal.
- Modify: `cca-f/README.md`, dengan menambah bagian Kuis ke daftar struktur.

**Aturan validasi:** tepat 5 soal; setiap soal punya pertanyaan, tepat 4 opsi, tepat 1 opsi `[x]`, dan setiap opsi punya penjelasan.

- [ ] **RED:** setelah aturan ditambahkan, build pada 4 file lama → `FAIL ... "## Kuis" tidak ada`, exit 1.
- [ ] **RED 2:** salinan topik dengan soal yang punya 2 opsi `[x]` → `FAIL ... tepat 1 jawaban benar`, exit 1.
- [ ] **GREEN:** tulis 20 soal → `built 4/49`, exit 0.
- [ ] **Browser:** di `ds-0`, pilih jawaban salah lalu benar. Cek kelas `ok`/`bad`, penjelasan tampil, opsi terkunci, skor "x dari 5 benar" muncul setelah 5 soal dijawab, Ulangi mengosongkan jawaban, scroll panel tidak kembali ke atas, dan `agent-browser errors` kosong. Lalu publish.

### Task 2–6: Tulis materi mengikuti jalur belajar

Kerjakan topik sesuai urutan `PATH`, tahap demi tahap. Satu task per kelompok:
- **Task 2:** Agentic loop + Desain tool (d1-1, d1-2, d2-0 … d2-3, d1-9)
- **Task 3:** Prompt & output terstruktur (D4, 8 topik)
- **Task 4:** Multi-agent + MCP (d1-3 … d1-7, d2-4, d2-5)
- **Task 5:** Claude Code (d2-6, D3)
- **Task 6:** Context & reliability (D5)

Ini menggantikan urutan per domain yang sebelumnya. Aturan menulis dari spec berlaku: sebuah topik hanya memakai istilah dari topik sebelumnya di jalur.

**Files:** Create `cca-f/topik/<dN>/<nn>-<slug>.md` per topik. `nn` mengikuti urutan topik di peta (01 dan seterusnya). Regenerate `cca-f/topik.js`.

- [ ] **Step 1:** Baca bab sumber domain itu: Preporato bab 1–3 (D1), 2 dan 4 (D2), 6 (D4), 5 (D3), 7–8 (D5), beserta padanannya di `guide_en.md`.
- [ ] **Step 2:** Tulis satu file markdown per topik.
- [ ] **Step 3:** Jalankan `node scripts/build-topics.mjs cca-f`. Harapannya exit 0 dan angka `built` bertambah sesuai jumlah topik domain itu.
- [ ] **Step 4:** Cek visual di 1400px: klik setiap topik domain itu, lalu jalankan `agent-browser errors`. Harapannya kosong.
- [ ] **Step 5:** Publish dengan `base_version` dari publish sebelumnya, lalu laporkan.

### Task 7: Cabang "6 Skenario Ujian"

**Files:** Create `cca-f/topik/sc/<nn>-<slug>.md` (6 file).

- [ ] **Step 1:** Konsep berisi apa sistemnya dan domain mana yang diuji. Dua contoh berupa soal bergaya ujian: `ctx` memuat soal dan opsi A–D, dan tiga langkahnya adalah baca konteks, singkirkan jebakan, pilih jawaban beserta alasannya. Bagian `## Jebakan Ujian` diisi daftar yang biasanya diuji.
- [ ] **Step 2:** Build → `built 46/46`, exit 0.
- [ ] **Step 3:** Cek visual 1400px dan 390px, lalu jalankan `agent-browser errors`. Harapannya kosong.
- [ ] **Step 4:** Publish, perbarui `cca-f/README.md`, lalu laporkan.
