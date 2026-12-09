---
id: sc-5
related: [d4-4, d5-6]
---

# Structured Data Extraction

## Why This Matters

Skenario terakhir menggambarkan sistem yang mengubah dokumen tak terstruktur, seperti faktur, kontrak, dan laporan, menjadi data JSON untuk sistem lain. Soal-soalnya menguji rantai lengkapnya: cara menjamin format, cara merancang skema untuk data yang tidak sempurna, kapan retry berguna, cara memproses dokumen dalam jumlah besar, dan cara memastikan kualitas tidak tersembunyi di balik angka rata-rata.

## Core Concepts

### Sistemnya

Sebuah sistem mengekstrak data dari dokumen tak terstruktur, memvalidasinya terhadap skema JSON, lalu mengirimnya ke sistem hilir.

- Format dijamin oleh skema, lewat tool yang dipaksa dengan `tool_choice` atau lewat structured outputs
- Isi data diperiksa oleh validasi dan, untuk kasus yang meragukan, oleh manusia
- Domain utama yang diuji: Domain 4 (prompt & output terstruktur) dan Domain 5 (konteks & keandalan)

### Cara berpikir untuk skenario ini

Pertanyaan penguji untuk kebanyakan soal di skenario ini.

- **Format atau isi?** Format dijamin oleh skema. Isi diperiksa oleh validasi, evaluasi, dan review manusia
- **Salah mengerjakan, atau datanya tidak ada?** Salah mengerjakan diperbaiki dengan retry. Data yang tidak ada ditangani dengan field nullable
- **Ada yang menunggu?** Kalau tidak, Batch API
- **Rata-rata atau per kelompok?** Selalu per jenis dokumen dan per field

## Jebakan Ujian

Yang biasanya diuji: skema dengan nullable dan `"unclear"`, `tool_use` dengan skema dan `tool_choice`, loop validasi-retry, Batch API, dan stratified sampling.

## Worked Examples

Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.

### Contoh 1: Menjamin JSON yang valid

Soal: Claude harus mengembalikan JSON valid sesuai skema yang ketat untuk setiap ekstraksi. Kombinasi mana yang menjamin formatnya? A) Skema ditempel di system prompt dengan instruksi untuk mengikutinya persis. B) Contoh few-shot untuk setiap jenis dokumen. C) Output yang dijamin skema, seperti structured outputs, ditambah validasi nilai. D) Meminta model memeriksa JSON-nya sebelum menjawab.

1. **Baca konteks:** Kata kuncinya "menjamin". Ini soal mekanisme.
2. **Singkirkan jebakan:** A, B, dan D semuanya probabilistik. Membantu, tapi tidak menjamin.
3. **Pilih jawaban:** C. Skema menghilangkan error sintaks, dan validasi menangkap yang tidak bisa ditangkap skema, seperti nilai yang salah.

### Contoh 2: Field revenue yang terus gagal

Soal: Pipeline ekstraksi terus gagal validasi pada field `revenue` untuk sebagian kecil dokumen. Ternyata dokumen-dokumen itu memang tidak mencantumkan revenue. Apa perbaikannya? A) Retry hingga lima kali sebelum ditandai gagal. B) Jadikan `revenue` nullable, dan biarkan sistem hilir menangani ketiadaannya. C) Tambahkan contoh few-shot yang menunjukkan ekstraksi revenue yang benar. D) Arahkan dokumen itu ke model yang lebih mampu.

1. **Baca konteks:** Datanya tidak ada di sumber. Ini celah informasi, bukan error eksekusi.
2. **Singkirkan jebakan:** A dan C tidak bisa memunculkan data yang tidak ada. D juga tidak bisa, dan model yang lebih kuat malah bisa lebih meyakinkan saat mengarang angka.
3. **Pilih jawaban:** B. Skema harus menyerap kenyataan bahwa sebagian data memang tidak ada.

## Kuis

### Soal 1
Sistem melaporkan akurasi keseluruhan 97%, tapi pelanggan mengeluh purchase order dengan satu format regional selalu salah. Apa yang dibutuhkan proses QA?

- [ ] Target akurasi keseluruhan yang lebih tinggi, misalnya 99%, untuk semua jenis dokumen sekaligus
  > Salah. Ini tetap mengukur rata-rata yang menyembunyikan masalahnya.
- [ ] Sampel acak yang lebih besar
  > Salah. Sampel acak tetap didominasi format yang umum.
- [x] Stratified sampling per jenis dokumen dan per field, dengan ambang per strata
  > Benar. Hanya pengelompokan yang membuka kegagalan per jenis dokumen.
- [ ] Model kedua yang memberi suara untuk setiap ekstraksi
  > Salah. Ini menambah biaya tanpa mengubah apa yang diukur.

### Soal 2
Tim ingin mengekstrak 40.000 dokumen arsip, dan hasilnya baru dibutuhkan minggu depan. Cara pemrosesan yang tepat?

- [x] Batch API dengan `custom_id` per dokumen
  > Benar. Hemat 50%, dan tidak ada yang menunggu hasilnya.
- [ ] Request real-time dengan streaming supaya cepat selesai
  > Salah. Membayar harga penuh untuk kecepatan yang tidak dibutuhkan.
- [ ] Agentic loop yang memproses dokumen satu per satu
  > Salah. Menambah orkestrasi yang tidak diperlukan.
- [ ] Satu request berisi semua dokumen
  > Salah. Tidak muat di context window.

### Soal 3
Validasi menemukan `total` = 150, padahal jumlah item = 145. Apa isi prompt retry yang tepat?

- [ ] Hanya "coba lagi"
  > Salah. Tanpa umpan balik, hasilnya bisa sama.
- [ ] Prompt yang sama persis dengan percobaan pertama, karena output model berbeda di setiap percobaan dan bisa saja benar
  > Salah. Claude tidak tahu apa yang salah.
- [ ] Hanya pesan error, tanpa dokumen
  > Salah. Claude butuh dokumen asli untuk memeriksa ulang.
- [x] Dokumen asli, output yang gagal, dan pesan error spesifik, dengan instruksi memperbaiki error itu saja
  > Benar. Ini retry dengan umpan balik.

### Soal 4
Sebagian tiket tidak bisa dikategorikan dengan yakin. Bagaimana skemanya sebaiknya dirancang?

- [ ] Memaksa Claude selalu memilih salah satu kategori yang ada, walaupun tidak yakin
  > Salah. Claude jadi menebak kategori yang salah.
- [x] Menambahkan nilai enum `"unclear"`, dan `"other"` dengan string detail
  > Benar. Claude bisa menjawab dengan jujur, dan informasinya tidak hilang.
- [ ] Menghapus field kategori dari skema
  > Salah. Data kategori yang jelas jadi ikut hilang.
- [ ] Membuat field kategori bertipe bebas tanpa enum
  > Salah. Data jadi tidak konsisten untuk sistem hilir.

### Soal 5
Data hasil ekstraksi selalu valid terhadap skema, tapi beberapa nilainya keliru. Apa yang menangkap kesalahan ini?

- [ ] Skema yang lebih ketat, dengan lebih banyak field wajib, enum, dan batas format untuk setiap nilai
  > Salah. Skema menjamin bentuk, bukan kebenaran isi.
- [ ] `tool_choice` yang dipaksa
  > Salah. Ini juga hanya menjamin bentuk.
- [x] Validasi aturan bisnis, evaluasi, dan review manusia untuk kasus meragukan
  > Benar. Error semantik butuh pemeriksaan isi.
- [ ] Menaikkan `max_tokens`
  > Salah. Ini tidak berhubungan dengan kebenaran nilai.

## Let's Keep Learning

Kalau ada soal yang salah, kembali ke topik tool_choice, Desain skema, Validasi & retry, Batch API, atau Stratified sampling. Selamat, kamu sudah menyelesaikan seluruh jalur belajar. Ulangi kuis di topik yang hasilnya masih di bawah 4 dari 5.
