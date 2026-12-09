---
id: sc-2
related: [d1-3, d5-5]
---

# Multi-Agent Research

## Why This Matters

Skenario ini adalah tempat utama soal-soal arsitektur multi-agent. Sistemnya terdiri dari koordinator dan beberapa subagent yang mencari, menganalisis, dan menulis laporan bersitasi. Soalnya menguji aturan hub-and-spoke, cara mengoper konteks, kapan menjalankan subagent secara paralel, cara menangani kegagalan sebagian, dan kejujuran laporan akhir: dari mana setiap klaim berasal, dan seberapa lengkap cakupannya.

## Core Concepts

### Sistemnya

Sebuah koordinator mendelegasikan pekerjaan ke subagent yang mencari di web, menganalisis dokumen, menyintesis temuan, dan menulis laporan dengan sitasi.

- Koordinator memanggil subagent lewat tool `Task`, dan subagent punya konteks terisolasi
- Hasil akhirnya laporan yang setiap klaimnya bisa dilacak ke sumber
- Domain utama yang diuji: Domain 1 (arsitektur agentic), Domain 2 (desain tool & MCP), dan Domain 5 (konteks & keandalan)

### Cara berpikir untuk skenario ini

Pertanyaan penguji untuk kebanyakan soal di skenario ini.

- **Apa yang diketahui subagent?** Hanya isi prompt-nya. Semua harus dikirim secara eksplisit
- **Apakah langkah ini bergantung pada yang lain?** Kalau tidak, jalankan paralel lewat beberapa `Task` dalam satu respons
- **Apa yang terjadi kalau satu subagent gagal?** Error terstruktur, hasil parsial dipakai, dan celahnya dicatat
- **Apakah laporan jujur?** Ada provenance per klaim, konflik ditampilkan, dan cakupan ditandai

## Jebakan Ujian

Yang biasanya diuji: aturan hub-and-spoke (semua lewat koordinator), konteks eksplisit ke subagent, `Task` paralel, kegagalan sebagian (bukan daftar kosong, bukan membatalkan semuanya), serta provenance dan sumber yang bertentangan.

## Worked Examples

Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.

### Contoh 1: Satu scanner timeout

Soal: Koordinator menjalankan empat subagent pemindai repository secara paralel. Satu timeout. Nilai kembalian apa dari subagent yang gagal yang paling membantu sistem? A) Daftar temuan kosong, supaya langkah penggabungan tidak terganggu. B) Exception yang menghentikan seluruh audit supaya ada yang menyelidiki. C) Pesan "Scan gagal" dengan hasil null. D) Error terstruktur: timeout, apa yang dicoba, file yang sudah selesai, dan opsi untuk mencoba lagi.

1. **Baca konteks:** Tiga pemindai berhasil, satu gagal. Koordinator perlu bahan untuk memutuskan langkah berikutnya.
2. **Singkirkan jebakan:** A menyamarkan kegagalan sebagai hasil kosong. B membuang tiga hasil yang berhasil. C tidak memberi konteks apa pun.
3. **Pilih jawaban:** D. Hasil parsial (misalnya 47 dari 120 file) dan konteks error memungkinkan keputusan pemulihan yang tepat.

### Contoh 2: Dua sumber bertentangan

Soal: Subagent analisis menemukan dua sumber dengan angka berbeda untuk metrik yang sama: 12% (laporan industri, Maret 2024) dan 8% (survei asosiasi, Juli 2024). Apa yang sebaiknya dikembalikan ke koordinator? A) Angka terbaru saja. B) Rata-rata keduanya, 10%. C) Kedua nilai dengan sumber, tanggal, dan metodologi, ditambah tanda konflik. D) Angka yang lebih besar, karena lebih mungkin dikutip.

1. **Baca konteks:** Ada konflik nyata antar sumber.
2. **Singkirkan jebakan:** A dan D memilih diam-diam. B membuat angka yang tidak berasal dari sumber mana pun.
3. **Pilih jawaban:** C. Konflik ditampilkan dengan atribusinya, lalu koordinator atau pembaca yang memutuskan.

## Kuis

### Soal 1
Subagent penulis menghasilkan laporan umum karena prompt-nya hanya "Tulis laporan dari temuan tadi". Apa perbaikannya?

- [ ] Memberi subagent akses ke riwayat koordinator
  > Salah. Subagent tidak mewarisi riwayat, dan memberi seluruh riwayat juga boros.
- [x] Mengirim temuan lengkap beserta sumbernya dan format laporan secara eksplisit di prompt
  > Benar. Subagent hanya tahu isi prompt-nya.
- [ ] Mengganti subagent penulis dengan model yang lebih besar
  > Salah. Model mana pun tidak bisa memakai data yang tidak dikirim.
- [ ] Meminta subagent pencarian mengirim hasil temuannya langsung ke subagent penulis lewat pesan
  > Salah. Subagent tidak berkomunikasi langsung.

### Soal 2
Lima subtopik riset tidak saling bergantung. Bagaimana koordinator menjalankannya?

- [ ] Satu per satu, menunggu yang sebelumnya selesai
  > Salah. Lambat tanpa alasan.
- [ ] Satu subagent mengerjakan kelimanya dalam satu prompt panjang, supaya cukup satu panggilan
  > Salah. Perhatiannya terbagi ke terlalu banyak hal.
- [x] Lima panggilan `Task` dalam satu respons, sehingga semuanya berjalan paralel
  > Benar. Tugas yang saling lepas dijalankan bersamaan.
- [ ] Meminta subagent saling membagi tugas
  > Salah. Pembagian tugas adalah peran koordinator.

### Soal 3
Laporan akhir berbunyi "Tidak ada data negatif tentang topik ini", padahal subagent pencarian timeout untuk separuh subtopik. Apa yang kurang?

- [ ] Laporan yang lebih panjang
  > Salah. Panjang tidak menyelesaikan masalahnya.
- [ ] Model yang lebih besar untuk subagent penulis
  > Salah. Masalahnya data yang tidak ada.
- [ ] Menghapus subtopik yang timeout dari pertanyaan riset supaya laporannya tetap terlihat lengkap
  > Salah. Ini menyembunyikan celahnya.
- [x] Coverage annotation yang menandai bagian dengan cakupan parsial beserta alasannya
  > Benar. Pembaca tahu bagian mana yang belum lengkap.

### Soal 4
Koordinator tidak pernah memanggil subagent, dan mengerjakan semuanya sendiri. `allowed_tools`-nya berisi `["web_search", "read_document"]`. Apa penyebabnya?

- [x] `"Task"` tidak ada di `allowed_tools` koordinator
  > Benar. Tanpa `Task`, koordinator tidak bisa memanggil subagent.
- [ ] Subagent belum di-commit ke repository
  > Salah. Ini bukan soal commit.
- [ ] Koordinator memakai model yang terlalu kecil untuk mengatur subagent
  > Salah. Kemampuan memanggil subagent bergantung pada izin tool.
- [ ] `web_search` sudah menggantikan fungsi subagent pencarian
  > Salah. Keduanya punya fungsi berbeda.

### Soal 5
Riset berjalan dua jam, lalu server crash di tahap analisis. Bagaimana sebaiknya sistem melanjutkan?

- [ ] Mengulang semuanya dari awal
  > Salah. Dua jam kerja terbuang.
- [ ] Langsung menulis laporan dari data hasil pencarian yang masih ada di memori proses
  > Salah. Memori proses hilang saat crash.
- [x] Memuat manifest checkpoint dan melanjutkan dari tahap analisis
  > Benar. Tahap yang sudah selesai tidak diulang.
- [ ] Meminta pengguna mengulang pertanyaannya, lalu menjalankan riset baru
  > Salah. Ini membebani pengguna dan membuang pekerjaan.

## Let's Keep Learning

Kalau ada soal yang salah, kembali ke topik Hub-and-spoke, Subagent & tool Task, Paralel, sekuensial, hybrid, atau Coverage & provenance. Skenario berikutnya adalah Developer Productivity.
