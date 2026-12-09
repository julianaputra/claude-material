---
id: d4-7
related: [d4-3, d4-2]
---

# Review multi-instance

## Why This Matters

Di topik Interview & self-correction, kamu belajar bahwa meminta Claude menilai kualitas hasilnya sendiri, dalam percakapan yang sama, tetap bias. Topik ini membahas solusinya: review oleh **instance independen**. Instance di sini berarti panggilan Claude terpisah dengan riwayat yang baru, yang hanya melihat hasil kerjanya, tanpa percakapan yang menghasilkan hasil itu. Pola ini dipakai di skenario code review dan CI, yang sering muncul di ujian.

## Core Concepts

### Kenapa review di konteks yang sama itu bias

Saat Claude me-review hasilnya sendiri dalam percakapan yang sama, ia masih membawa penalaran yang menghasilkan output itu.

- Claude cenderung mengonfirmasi keputusannya sendiri, bukan menantangnya
- Asumsi yang salah di awal ikut terbawa ke proses review
- Hasilnya, review seperti itu jarang menemukan kesalahan yang berasal dari asumsi awal

### Instance independen

Review yang baik memakai panggilan Claude baru yang hanya menerima **artefaknya** (kode, dokumen, atau hasil ekstraksi), bukan riwayat percakapan yang membuatnya.

- Ingat dari topik Dasar Claude API: API stateless, jadi panggilan baru dengan riwayat kosong benar-benar "tidak tahu" apa pun selain yang kamu kirim
- Reviewer melihat hasilnya dengan mata yang segar, seperti rekan kerja yang membaca kode untuk pertama kali
- Beri reviewer kriteria eksplisit, seperti di topik Kriteria eksplisit

### Review kode: per file ditambah integrasi

Untuk perubahan kode dengan banyak file, pecah review-nya menjadi dua jenis pass.

- **Pass per file:** setiap file di-review terpisah untuk masalah lokal, sehingga perhatiannya tidak terbagi
- **Pass integrasi:** satu review khusus untuk masalah lintas file, misalnya tipe data yang tidak cocok antar modul atau dependensi melingkar
- Kombinasi ini menangkap masalah lokal dan masalah sistemik sekaligus

## Jebakan Ujian

Meminta Claude yang sama, dalam percakapan yang sama, untuk "me-review hasilnya secara kritis". Instruksi itu tidak menghilangkan bias, karena penalaran awalnya masih ada di riwayat. Jawaban yang benar adalah instance independen yang hanya melihat artefaknya.

## Worked Examples

Contoh pertama memisahkan pembuat dan reviewer. Contoh kedua menyusun review untuk PR besar.

### Contoh 1: Pembuat dan reviewer yang terpisah

Pipeline membuat kode dengan Claude, lalu dalam percakapan yang sama meminta "review kode di atas secara kritis". Reviewnya selalu berkata kodenya bagus, padahal bug masih lolos ke produksi.

1. **Diagnosis:** Reviewer adalah instance yang sama dengan riwayat yang sama. Ia membawa asumsi yang menghasilkan bug itu, sehingga tidak melihatnya sebagai bug.
2. **Pisahkan instance:** Buat panggilan API baru dengan riwayat kosong. Kirim hanya kode final dan kriteria review, tanpa percakapan pembuatannya.
3. **Hasilnya:** Reviewer independen menemukan bug yang sebelumnya lolos, karena ia tidak punya alasan untuk membenarkan keputusan yang tidak ia buat.

### Contoh 2: Review PR dengan 12 file

Tim ingin review otomatis untuk PR besar yang mengubah 12 file.

1. **Pass per file:** 12 panggilan independen, masing-masing hanya melihat satu file dan mencari masalah lokal seperti bug, celah keamanan, atau error handling yang hilang.
2. **Pass integrasi:** Satu panggilan independen lagi yang melihat ringkasan perubahan semua file dan mencari masalah lintas file, misalnya fungsi yang tanda tangannya diubah di satu file tapi pemanggilnya di file lain belum diperbarui.
3. **Gabungkan hasilnya:** Temuan dari semua pass digabung menjadi satu laporan. Tidak ada reviewer yang membawa riwayat pembuatan kodenya.

## Kuis

### Soal 1
Kenapa review oleh instance yang sama, dalam percakapan yang sama, cenderung lemah?

- [ ] Karena Claude tidak bisa membaca kode
  > Salah. Claude bisa membaca kode dengan baik.
- [ ] Karena riwayatnya terlalu pendek
  > Salah. Masalahnya justru riwayat yang membawa penalaran awal.
- [x] Karena Claude masih membawa penalaran yang menghasilkan output itu, sehingga cenderung mengonfirmasinya
  > Benar. Asumsi yang salah ikut terbawa ke proses review.
- [ ] Karena review harus selalu dilakukan oleh manusia, dan Claude hanya boleh menulis kode tanpa menilainya
  > Salah. Review otomatis bisa efektif kalau dilakukan oleh instance independen.

### Soal 2
Apa yang diterima oleh instance reviewer yang independen?

- [ ] Seluruh riwayat percakapan pembuatan kode
  > Salah. Ini membawa bias yang sama.
- [x] Hanya artefaknya (misalnya kode final) dan kriteria review
  > Benar. Reviewer melihat hasilnya dengan mata yang segar.
- [ ] Tidak ada apa pun, supaya benar-benar netral
  > Salah. Reviewer tetap butuh artefak yang di-review.
- [ ] Hasil review sebelumnya
  > Salah. Ini bisa membawa bias dari review sebelumnya.

### Soal 3
Masalah apa yang paling mungkin tertangkap oleh pass integrasi?

- [ ] Salah ketik di nama variabel lokal
  > Salah. Ini masalah lokal, yang menjadi bagian pass per file.
- [ ] Format indentasi yang tidak konsisten di satu file, yang membuat kode sulit dibaca oleh reviewer lain
  > Salah. Ini masalah lokal dan bersifat gaya.
- [ ] Error handling yang hilang di satu fungsi, padahal fungsinya memanggil API eksternal yang sering gagal
  > Salah. Ini biasanya tertangkap di pass per file.
- [x] Fungsi yang tanda tangannya diubah di satu file, tapi pemanggilnya di file lain belum diperbarui
  > Benar. Ini masalah lintas file yang tidak terlihat dari satu file saja.

### Soal 4
Pipeline menambahkan "review hasilmu secara kritis" ke percakapan yang sama, tapi bug tetap lolos. Apa perbaikan terbaik?

- [x] Membuat panggilan API baru dengan riwayat kosong yang hanya menerima kode final dan kriteria review
  > Benar. Instance independen tidak membawa penalaran awal.
- [ ] Menambahkan kata "sangat kritis" ke instruksi review
  > Salah. Kata sifat tidak menghilangkan bias dari riwayat.
- [ ] Mengulangi instruksi review tiga kali di percakapan yang sama, dengan penekanan "periksa dengan kritis dan objektif"
  > Salah. Riwayat yang sama tetap membawa bias yang sama.
- [ ] Menghapus langkah review supaya lebih cepat
  > Salah. Bug akan semakin sering lolos.

### Soal 5
Kenapa panggilan API baru dengan riwayat kosong benar-benar "tidak tahu" proses pembuatan kodenya?

- [ ] Karena Anthropic menghapus riwayat setiap jam
  > Salah. Tidak ada mekanisme seperti itu.
- [ ] Karena reviewer harus memakai model yang berbeda
  > Salah. Model yang sama pun bisa menjadi reviewer independen.
- [x] Karena API stateless: Claude hanya tahu apa yang kamu kirim di request itu
  > Benar. Riwayat yang tidak dikirim tidak pernah dilihat oleh reviewer.
- [ ] Karena system prompt-nya dihapus
  > Salah. Yang membuatnya independen adalah riwayat yang tidak dikirim, bukan system prompt.

## Let's Keep Learning

Prinsipnya sederhana: pembuat dan reviewer harus terpisah. Tahap berikutnya pindah ke multi-agent, dimulai dari topik Hub-and-spoke, yang memakai prinsip konteks terpisah yang sama untuk subagent.
