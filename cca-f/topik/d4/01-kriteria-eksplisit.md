---
id: d4-0
related: [d4-1, d1-9]
---

# Kriteria eksplisit

## Why This Matters

Kamu sudah tahu bahwa `system` prompt berisi instruksi umum untuk Claude (topik Dasar Claude API). Tahap ini membahas cara menulis instruksi yang benar-benar bekerja. Domain 4 (Prompt & output terstruktur) berbobot 20%. Soal-soalnya sering menyajikan prompt yang hasilnya mengecewakan, misalnya terlalu banyak temuan palsu, lalu menawarkan beberapa perbaikan. Perbaikan yang benar hampir selalu mengganti kata sifat yang samar dengan kriteria yang bisa diperiksa.

## Core Concepts

### Kata sifat samar tidak mengubah perilaku

Instruksi seperti "bersikaplah konservatif" atau "periksa dengan teliti" terdengar jelas, tapi bisa ditafsirkan dengan banyak cara. Hasilnya hampir tidak berubah.

- "Be conservative" tidak mengurangi **false positive** (temuan yang sebenarnya bukan masalah)
- "Be thorough" tidak menambah cakupan pemeriksaan
- Menambahkan kata sifat lain, atau menulisnya dengan huruf kapital, juga tidak membantu

### Kriteria yang bisa diverifikasi

**Kriteria eksplisit** menyebut dengan tepat apa yang harus dan tidak boleh dilakukan. Ujiannya sederhana: orang yang membaca output bisa memeriksa apakah kriteria itu dipenuhi.

- Contoh: "Tandai HANYA masalah dengan severity high ke atas yang berdampak langsung pada keamanan"
- Contoh: "Periksa SQL injection, XSS, CSRF, dan authentication bypass"
- Untuk tingkat keparahan (severity), beri definisi dan satu contoh per tingkat

### Susunan system prompt

Prompt yang efektif biasanya disusun dengan urutan yang sama.

- **Peran:** siapa Claude dalam tugas ini
- **Kriteria bernomor:** apa yang harus ditandai atau dilakukan
- **Batas:** apa yang TIDAK boleh dilakukan, misalnya "JANGAN sarankan perubahan gaya penulisan"
- **Format output:** bentuk persis hasil yang diharapkan

## Jebakan Ujian

Opsi jawaban yang hanya menambah atau mempertegas kata sifat, misalnya "minta Claude lebih konservatif" atau "tekankan agar lebih teliti". Jawaban yang benar menulis kriteria spesifik yang bisa diperiksa, ditambah batas yang jelas.

## Worked Examples

Contoh pertama memperbaiki prompt code review yang terlalu berisik. Contoh kedua menulis kriteria untuk pemeriksa komentar kode.

### Contoh 1: Code review dengan terlalu banyak temuan palsu

Tim memakai prompt "Review kode ini dan laporkan masalah. Bersikaplah konservatif." Developer mengeluh 70% temuannya hanya soal gaya penulisan.

1. **Diagnosis:** "Konservatif" tidak memberi tahu Claude apa yang termasuk masalah. Claude menafsirkannya sendiri, dan gaya penulisan ikut dilaporkan.
2. **Tulis kriteria:** "Laporkan HANYA: (1) bug yang menyebabkan error saat dijalankan, (2) celah keamanan seperti SQL injection atau XSS, (3) kesalahan logika yang mengubah hasil."
3. **Tambah batas dan format:** "JANGAN laporkan gaya penulisan, penamaan, atau format. Untuk setiap temuan tulis: lokasi, masalah, severity, saran perbaikan." Sekarang setiap temuan bisa diperiksa terhadap kriteria.

```text
Kamu adalah reviewer keamanan untuk kode backend.

Laporkan HANYA jika:
1. Kode menyebabkan error saat dijalankan
2. Ada celah keamanan (SQL injection, XSS, CSRF, authentication bypass)
3. Logikanya mengubah hasil secara keliru

JANGAN laporkan: gaya penulisan, penamaan variabel, format.

Format setiap temuan: lokasi, masalah, severity (critical/high/medium/low), saran perbaikan.
```

### Contoh 2: Memeriksa komentar kode

Tim ingin Claude menandai komentar kode yang menyesatkan. Prompt awalnya: "Periksa akurasi komentar kode."

1. **Tentukan kapan menandai:** "Tandai komentar HANYA jika: (1) menjelaskan perilaku yang BERTENTANGAN dengan kode, (2) menyebut fungsi atau variabel yang tidak ada, (3) TODO/FIXME untuk bug yang sudah diperbaiki."
2. **Tentukan kapan tidak menandai:** "JANGAN tandai komentar yang gayanya ketinggalan zaman, salah ketik kecil, atau komentar yang tidak ada."
3. **Periksa ujiannya:** Untuk setiap temuan, seseorang bisa mengecek apakah komentar itu memang bertentangan dengan kodenya. Kriterianya bisa diverifikasi, sedangkan "periksa akurasi" tidak.

## Kuis

### Soal 1
Prompt code review menghasilkan terlalu banyak temuan palsu. Perbaikan mana yang paling efektif?

- [ ] Menambahkan "bersikaplah sangat konservatif dan laporkan hanya masalah yang benar-benar penting" ke prompt
  > Salah. Kata sifat samar tidak mengurangi false positive.
- [ ] Menulis instruksi dengan huruf kapital
  > Salah. Penekanan tidak membuat instruksi lebih jelas.
- [x] Menulis kriteria spesifik tentang apa yang dilaporkan, plus batas tentang apa yang tidak dilaporkan
  > Benar. Kriteria yang bisa diverifikasi mengubah perilaku, kata sifat tidak.
- [ ] Mengganti ke model yang lebih besar
  > Salah. Model yang lebih besar tetap harus menebak arti "konservatif".

### Soal 2
Apa ujian sederhana untuk kriteria yang baik?

- [x] Orang yang membaca output bisa memeriksa apakah kriteria itu dipenuhi
  > Benar. Kalau tidak bisa diperiksa, kriterianya masih samar.
- [ ] Kriterianya ditulis dalam bahasa Inggris
  > Salah. Bahasa tidak menentukan kejelasan.
- [ ] Kriterianya sangat panjang
  > Salah. Panjang tidak sama dengan jelas.
- [ ] Kriterianya memakai banyak kata sifat yang tegas
  > Salah. Kata sifat justru membuat kriteria samar.

### Soal 3
Mana contoh kriteria eksplisit?

- [ ] "Periksa kodenya dengan teliti dan laporkan semua celah keamanannya"
  > Salah. "Teliti" tidak bisa diperiksa.
- [ ] "Laporkan masalah yang penting dan berisiko tinggi saja, abaikan yang kecil"
  > Salah. "Penting" ditafsirkan berbeda oleh setiap orang.
- [ ] "Jadilah reviewer yang hebat"
  > Salah. Ini peran tanpa kriteria.
- [x] "Laporkan hanya SQL injection, XSS, CSRF, dan authentication bypass"
  > Benar. Daftarnya spesifik dan bisa dicek.

### Soal 4
Apa urutan yang disarankan untuk menyusun system prompt?

- [ ] Format output, lalu peran, lalu kriteria tanpa nomor
  > Salah. Peran dan kriteria sebaiknya ditetapkan lebih dulu.
- [x] Peran, kriteria bernomor, batas, lalu format output yang diminta
  > Benar. Inilah susunan yang dianjurkan.
- [ ] Kriteria saja, tanpa peran atau format
  > Salah. Peran dan format membantu hasil yang konsisten.
- [ ] Batas, lalu contoh, lalu peran
  > Salah. Ini bukan susunan yang dianjurkan.

### Soal 5
Apa fungsi kalimat batas seperti "JANGAN sarankan perubahan gaya penulisan"?

- [ ] Memaksa Claude menjawab dalam JSON
  > Salah. Format dijamin oleh skema, bukan oleh kalimat batas.
- [x] Menyebut dengan jelas apa yang berada di luar tugas, sehingga temuan yang tidak diinginkan berkurang
  > Benar. Batas melengkapi kriteria dari sisi sebaliknya.
- [ ] Menggantikan kebutuhan kriteria positif, karena daftar larangan saja sudah cukup jelas bagi Claude untuk bekerja
  > Salah. Batas melengkapi kriteria, bukan menggantikannya.
- [ ] Menjamin aturan selalu dipatuhi, sehingga tidak perlu gerbang atau validasi lagi di kode
  > Salah. Batas tetap instruksi di prompt, jadi tidak menjamin 100%. Aturan wajib butuh gerbang di kode.

## Let's Keep Learning

Setiap kali melihat kata sifat di prompt, tanyakan: "Bagaimana orang lain bisa memeriksa ini?" Berikutnya, topik Few-shot membahas cara memakai contoh untuk menunjukkan cara bernalar dan format.
