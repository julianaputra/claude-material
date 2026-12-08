# Materi lengkap per topik untuk peta CCA-F

## Tujuan
Penjelasan tiap topik di peta CCA-F sekarang hanya satu paragraf ditambah kotak jebakan, dan pengguna (pemula) merasa itu kurang jelas. Setiap topik ditulis ulang dengan format belajar yang konsisten supaya belajarnya lebih terarah.

## Format per topik (dari pengguna)
1. **Why This Matters**: satu paragraf tentang kenapa topik ini penting, dikaitkan ke sistem produksi dan ke ujian.
2. **Core Concepts**: dua sampai tiga sub-konsep. Tiap sub-konsep berisi definisi tebal, penjelasan singkat, lalu dua sampai empat poin.
3. **Worked Examples**: kalimat pengantar, lalu dua contoh kasus. Tiap contoh punya judul, situasi, dan tiga langkah bernomor. Contoh diambil dari situasi bergaya skenario ujian. Kode atau konfigurasi boleh dimasukkan bila membantu.
4. **Let's Keep Learning**: satu kalimat ajakan, diikuti langkah lanjutan.

Tambahan yang dipertahankan dari versi sekarang: kotak **Jebakan ujian**. Kotak ini diletakkan di akhir Core Concepts.

## Pendekatan
- **Dipilih (revisi 2026-12-08): satu file markdown per topik sebagai sumber, ditambah script build.** Sebelumnya materi ditulis langsung di dalam `mindmap.html`. Setelah melihat hasilnya, pengguna meminta materi dipisah ke file tersendiri agar enak dibaca dan diedit di IDE.
  - Materi ditulis di `cca-f/topik/<domain>/<nn>-<slug>.md`.
  - `node scripts/build-topics.mjs` memeriksa struktur setiap file, lalu menggabungkan semuanya menjadi `cca-f/topik.js`.
  - Peta memuat `topik.js` lewat tag `<script>`, sehingga tetap bisa dibuka langsung dari disk (`file://`) tanpa server.
  - Materi tetap tampil di panel peta, dan progres (centang "Sudah paham") tetap di satu tempat.
  - Ringkasan singkat yang lama tetap disimpan di `mindmap.html` sebagai cadangan jika `topik.js` gagal dimuat.
- Tidak dipilih: file JavaScript per domain. Memang tanpa build, tapi isinya kode yang tidak enak dibaca.
- Tidak dipilih: semua materi di dalam `mindmap.html`. File itu jadi sangat besar dan sulit dirawat.

## Keputusan
- Ruang lingkup: hanya CCA-F (46 topik). CCAO-F dikerjakan nanti.
- Urutan: satu topik contoh ("Agentic loop") dikerjakan dulu dan direview pengguna. Setelah itu per domain: D1, D2, D4, D3, D5, lalu Skenario. Setiap domain di-publish setelah selesai.
- Bahasa: Indonesia untuk pemula. Istilah teknis tetap dalam bahasa Inggris dan dijelaskan saat pertama kali muncul.
- Sumber isi: panduan Preporato, panduan paullarionov, dan dokumentasi resmi Claude. Tidak ada fakta karangan.
- Tampilan:
  - Panel di layar lebar dibuat lebih lebar (sekitar 520px) agar nyaman dibaca.
  - Heading dan list mengikuti gaya halaman yang sudah ada.
  - Mind map berbentuk pohon satu arah tetap dipakai.
  - Topik yang belum punya file markdown tetap menampilkan format lama sampai gilirannya.
- "Let's Keep Learning" berisi tiga hal:
  - tombol ke topik berikutnya
  - satu sampai dua tombol ke topik terkait
  - centang "Sudah paham"
- Cabang "6 Skenario Ujian" juga memakai format ini. Worked examples-nya berupa soal bergaya ujian beserta pembahasan.

## Jalur belajar berurutan (revisi 2026-12-08)
Pengguna menemukan bahwa topik "Agentic loop" (D1) memakai istilah *tool* yang baru dijelaskan di D2. Peta dikelompokkan per domain ujian, bukan per urutan belajar. Karena itu ada tiga perubahan:
- **Cabang baru "Mulai di sini"** (id `ds`) dengan tiga topik dasar: *Dasar Claude API*, *Apa itu tool*, dan *Agent vs. chatbot biasa*. Cabang ini bukan domain ujian, melainkan fondasi untuk semua domain. Ditampilkan paling atas, dengan garis putus-putus dan tanpa bobot.
- **Jalur belajar**: daftar berurutan berisi 49 topik, dikelompokkan dalam tahap-tahap:
  1. Dasar
  2. Agentic loop
  3. Desain tool
  4. Prompt & output terstruktur
  5. Multi-agent
  6. MCP
  7. Claude Code
  8. Context & reliability
  9. Skenario

  Peta tetap dikelompokkan per domain. Tombol sebelum/berikutnya mengikuti jalur, panel menampilkan "Tahap X · Topik N dari 49", dan panel ringkasan menampilkan daftar tahap.
- **Dua tampilan peta (revisi 2026-12-08):** di atas peta ada tombol "Per jalur belajar" / "Per domain".
  - Tampilan jalur menampilkan 9 cabang sesuai tahap. Topik diberi nomor urut, dan warnanya mengikuti domain asalnya.
  - Tampilan domain adalah tampilan yang sudah ada.
  - Pilihan terakhir diingat di browser. Tampilan default adalah jalur belajar.
- **Aturan menulis:** sebuah topik hanya memakai istilah yang sudah dijelaskan di topik sebelumnya dalam jalur. Kalau terpaksa memakai istilah baru, istilah itu dijelaskan dalam satu kalimat di tempat.

## Format file markdown
Setiap file memakai frontmatter `id` (id topik di peta, misalnya `d1-0`) dan `related` (1–2 id), lalu bagian-bagian berikut:
- `# Judul`
- `## Why This Matters`
- `## Core Concepts`: setiap konsep diawali `### Nama konsep`, diikuti paragraf definisi, lalu daftar `-`
- `## Jebakan Ujian`
- `## Worked Examples`: paragraf pengantar, lalu dua blok `### Contoh N: Judul`. Setiap blok berisi paragraf situasi dan tiga langkah bernomor berbentuk `1. **Judul langkah:** isi`, dengan blok kode opsional.
- `## Let's Keep Learning`

## Kuis per topik (revisi 2026-12-08)

**Tujuan:** mengecek pemahaman konsep topik itu tepat setelah membaca, bukan simulasi ujian.

**Keputusan pengguna:**
- 5 soal pilihan ganda per topik
- centang "Sudah paham" tetap manual dan tidak terhubung dengan hasil kuis

**Keputusan pelaksana (boleh dikoreksi):**
- Setiap soal punya 4 opsi dengan tepat satu jawaban benar, dan setiap opsi punya penjelasan singkat (kenapa benar atau kenapa salah).
- Soal pendek dan langsung menguji konsep dari Core Concepts dan Worked Examples topik itu, tanpa skenario panjang. Posisi jawaban benar divariasikan antarsoal.
- Kuis ditampilkan di panel setelah Worked Examples dan sebelum Let's Keep Learning.
- Setelah sebuah opsi dipilih, umpan balik langsung muncul: opsi itu ditandai benar atau salah, jawaban benar ditunjukkan, dan penjelasannya ditampilkan. Jawaban soal itu lalu terkunci.
- Skor tampil dalam format "x dari 5 benar". Tombol "Ulangi kuis" mengosongkan semua jawaban.
- Hasil kuis tidak disimpan setelah halaman ditutup.
- Kuis wajib ada di setiap file topik, termasuk 4 topik yang sudah ditulis. Script build gagal jika strukturnya salah.

**Format di markdown** (bagian `## Kuis`, sebelum `## Let's Keep Learning`):

```
## Kuis

### Soal 1
Kenapa setiap request harus membawa seluruh riwayat percakapan?

- [ ] Agar respons lebih cepat
  > Salah. Riwayat yang panjang justru menambah token dan waktu proses.
- [x] Karena API bersifat stateless
  > Benar. Claude tidak menyimpan apa pun di antara request.
- [ ] ...
  > ...
- [ ] ...
  > ...
```

## Diserahkan ke pelaksana
Detail parser dan validasi, struktur `topik.js`, nama file per topik, dan pemilihan topik terkait.
