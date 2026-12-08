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

## Format file markdown
Setiap file memakai frontmatter `id` (id topik di peta, misalnya `d1-0`) dan `related` (1–2 id), lalu bagian-bagian berikut:
- `# Judul`
- `## Why This Matters`
- `## Core Concepts`: setiap konsep diawali `### Nama konsep`, diikuti paragraf definisi, lalu daftar `-`
- `## Jebakan Ujian`
- `## Worked Examples`: paragraf pengantar, lalu dua blok `### Contoh N: Judul`. Setiap blok berisi paragraf situasi dan tiga langkah bernomor berbentuk `1. **Judul langkah:** isi`, dengan blok kode opsional.
- `## Let's Keep Learning`

## Diserahkan ke pelaksana
Detail parser dan validasi, struktur `topik.js`, nama file per topik, dan pemilihan topik terkait.
