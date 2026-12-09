---
id: d4-2
related: [ds-2, d4-7]
---

# Prompt chaining

## Why This Matters

Di topik Agent vs. chatbot biasa, kamu belajar bahwa kalau langkahnya selalu sama, **workflow tetap** lebih tepat daripada agent. Prompt chaining adalah cara membangun workflow tetap itu: tugas besar dipecah menjadi beberapa prompt kecil yang berjalan berurutan. Godaannya adalah menulis satu prompt raksasa yang mengerjakan semuanya sekaligus. Ujian menguji apakah kamu tahu kenapa rantai yang fokus lebih andal.

## Core Concepts

### Satu prompt, satu tugas

**Prompt chaining** memecah pekerjaan kompleks menjadi rantai panggilan API, dan setiap panggilan mengerjakan satu tugas. Output satu tahap menjadi input tahap berikutnya.

- Contoh rantai: ekstrak → validasi → perkaya → format
- Setiap tahap punya instruksi dan validasinya sendiri
- Karena setiap tahap kecil, mudah melihat tahap mana yang salah saat ada masalah

### Kenapa prompt raksasa kurang andal

Satu prompt yang mengerjakan banyak hal sekaligus membuat perhatian model terbagi. Ini disebut **attention dilution** (perhatian yang menipis).

- Saat diberi terlalu banyak file sekaligus, model bisa menganalisis sebagian file secara mendalam dan sisanya hanya sekilas
- Pola yang sama bisa ditandai di satu file tapi lolos di file lain
- Debugging sulit, karena kamu tidak tahu bagian mana dari prompt besar itu yang gagal

### Kapan memakai rantai tetap

Prompt chaining cocok untuk tugas yang langkahnya bisa diketahui di awal.

- Cocok untuk tugas yang bisa diprediksi dan berulang, misalnya code review dengan template yang sama atau migrasi file
- Untuk investigasi terbuka yang langkahnya baru terlihat di tengah jalan, pendekatan dinamis lebih tepat (topik Dekomposisi tugas)
- Rantai tetap lebih stabil dan hasilnya lebih mudah direproduksi

## Jebakan Ujian

Opsi yang menggabungkan semua langkah ke satu prompt raksasa dengan alasan "lebih sederhana" atau "lebih hemat panggilan API". Untuk pekerjaan kompleks yang langkahnya jelas, jawaban yang benar adalah rantai prompt yang masing-masing fokus pada satu tugas.

## Worked Examples

Contoh pertama membangun rantai ekstraksi dokumen. Contoh kedua memecah review untuk banyak file.

### Contoh 1: Rantai pemrosesan kontrak

Tim legal ingin setiap kontrak diproses menjadi ringkasan terstruktur: data pihak, nilai kontrak, tanggal penting, dan risiko. Prompt tunggalnya sering melewatkan tanggal penting.

1. **Pecah menjadi tahap:** (1) ekstrak data pihak dan nilai, (2) ekstrak semua tanggal, (3) validasi format dan kelengkapan, (4) analisis risiko berdasarkan data yang sudah bersih.
2. **Beri setiap tahap fokusnya sendiri:** Tahap 2 hanya mencari tanggal, sehingga perhatiannya tidak terbagi ke analisis risiko.
3. **Validasi di antara tahap:** Kalau tahap 3 menemukan tanggal yang tidak valid, kamu tahu masalahnya ada di tahap 2, bukan di "prompt besar" yang tidak jelas bagian mana yang salah.

```text
Tahap 1  Ekstrak pihak & nilai     -> {pihak, nilai}
Tahap 2  Ekstrak tanggal penting   -> {tanggal_mulai, tanggal_akhir, tenggat}
Tahap 3  Validasi                  -> lolos / daftar error
Tahap 4  Analisis risiko           -> {risiko: [...]}
```

### Contoh 2: Review pull request dengan 14 file

Satu prompt diminta me-review 14 file sekaligus. Hasilnya, tiga file dianalisis mendalam, sisanya hanya mendapat komentar umum, dan satu bug yang jelas terlewat.

1. **Kenali gejalanya:** Kedalaman yang tidak merata adalah tanda attention dilution.
2. **Pecah per file:** Setiap file dianalisis dalam panggilan terpisah, khusus untuk masalah lokal di file itu.
3. **Tambah tahap integrasi:** Satu panggilan terakhir khusus melihat hubungan antar file, misalnya tipe data yang tidak cocok antar modul. Setiap file kini mendapat perhatian penuh, dan masalah lintas file tetap tertangkap.

## Kuis

### Soal 1
Apa inti dari prompt chaining?

- [ ] Menulis satu prompt yang sangat panjang dan lengkap, berisi semua instruksi untuk setiap bagian tugas
  > Salah. Ini justru kebalikan dari chaining.
- [ ] Mengirim prompt yang sama berkali-kali
  > Salah. Setiap tahap punya tugas yang berbeda.
- [x] Memecah tugas besar menjadi rantai prompt yang masing-masing fokus pada satu tugas
  > Benar. Output satu tahap menjadi input tahap berikutnya.
- [ ] Membiarkan Claude menentukan langkah-langkahnya sendiri di dalam satu panggilan besar
  > Salah. Itu pendekatan agent atau dekomposisi dinamis, bukan rantai tetap.

### Soal 2
Satu prompt me-review 14 file, tapi sebagian file hanya dianalisis sekilas. Apa penyebabnya?

- [x] Attention dilution: perhatian model terbagi ke terlalu banyak hal sekaligus
  > Benar. Akibatnya kedalaman analisis tidak merata.
- [ ] Model kehabisan `max_tokens` sebelum menyelesaikan semua bagian
  > Salah. Itu akan memotong jawaban, bukan membuat analisisnya dangkal.
- [ ] Riwayat percakapan tidak dikirim
  > Salah. Ini panggilan tunggal, jadi riwayat tidak relevan.
- [ ] Tool-nya terlalu banyak
  > Salah. Tidak ada tool yang terlibat di sini.

### Soal 3
Kapan prompt chaining dengan langkah tetap paling cocok?

- [ ] Untuk investigasi terbuka yang langkah-langkahnya baru terlihat di tengah jalan, seperti mencari akar bug
  > Salah. Untuk itu pendekatan dinamis lebih tepat.
- [ ] Untuk percakapan bebas dengan pengguna
  > Salah. Percakapan bebas tidak punya langkah tetap.
- [ ] Untuk tugas yang hanya butuh satu jawaban singkat
  > Salah. Tugas sederhana tidak perlu dipecah.
- [x] Untuk tugas yang bisa diprediksi dan berulang, seperti code review dengan template yang sama
  > Benar. Langkahnya bisa diketahui di awal.

### Soal 4
Apa keuntungan memberi setiap tahap validasinya sendiri?

- [ ] Mengurangi jumlah panggilan API
  > Salah. Chaining justru menambah jumlah panggilan.
- [x] Kesalahan bisa dilacak ke tahap yang tepat dan diperbaiki di sana
  > Benar. Kamu tahu persis tahap mana yang perlu diperbaiki.
- [ ] Menjamin isi data selalu benar
  > Salah. Validasi membantu, tapi tidak menjamin semua kesalahan isi tertangkap.
- [ ] Membuat Claude bisa mengingat antar panggilan
  > Salah. API tetap stateless. Data dioper oleh kodemu.

### Soal 5
Untuk review PR dengan banyak file, susunan rantai mana yang tepat?

- [ ] Satu panggilan untuk me-review semua file sekaligus, lalu satu panggilan lagi untuk merangkum hasilnya
  > Salah. Panggilan pertama tetap mengalami attention dilution.
- [x] Review per file untuk masalah lokal, lalu satu tahap integrasi untuk hubungan antar file
  > Benar. Setiap file mendapat perhatian penuh, dan masalah sistemik tetap tertangkap.
- [ ] Hanya review per file, tanpa tahap lain
  > Salah. Masalah lintas file tidak akan tertangkap.
- [ ] Review acak beberapa file saja untuk menghemat biaya, lalu menganggap file lain mengikuti polanya
  > Salah. File yang tidak di-review bisa menyimpan bug.

## Let's Keep Learning

Saat soal menyebut satu prompt besar yang hasilnya tidak merata, pikirkan rantai yang fokus. Berikutnya, topik Interview & self-correction membahas dua pola yang memperluas rantai: bertanya dulu, dan memeriksa hasil dengan langkah terpisah.
