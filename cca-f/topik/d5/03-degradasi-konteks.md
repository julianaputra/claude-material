---
id: d5-2
related: [d5-1, d3-6]
---

# Tanda degradasi konteks

## Why This Matters

Di topik Konteks tetap ramping, kamu belajar mencegah konteks membengkak. Tapi di sesi yang sangat panjang, kualitas tetap bisa menurun. **Degradasi konteks** adalah kondisi saat model mulai kehilangan benang merah percakapan. Masalahnya, gejalanya halus. Model tetap menjawab dengan lancar dan yakin, hanya saja jawabannya makin tidak terikat pada fakta di percakapan itu. Ujian menguji apakah kamu bisa mengenali gejalanya dan memilih perbaikan yang tepat.

## Core Concepts

### Empat gejala

Ada empat tanda bahwa model mulai kehilangan benang merah.

- **Jawaban tidak konsisten** untuk pertanyaan yang sama dalam satu sesi
- **Menyebut "pola umum"** alih-alih temuan spesifik dari percakapan ini, misalnya "biasanya masalah seperti ini disebabkan..." padahal penyebabnya sudah ditemukan
- **Menjalankan ulang tool** yang hasilnya sudah ada di riwayat
- **Mengutip informasi yang tidak pernah diberikan**

### Kenapa terjadi

Degradasi biasanya muncul di sesi panjang dengan banyak output tool.

- Fakta penting terkubur di tengah riwayat yang panjang (lost-in-the-middle)
- Ringkasan otomatis bisa menghilangkan detail persis seperti angka dan tanggal
- Hasil tool lama bisa sudah basi kalau file atau data berubah

### Perbaikannya

Perbaikan yang tepat menjaga fakta penting dan mengurangi kebisingan, bukan memperbesar kapasitas.

- **Scratchpad:** temuan penting disimpan di file dan dibaca ulang saat dibutuhkan
- **Alihkan ke subagent:** pekerjaan yang berisik dikerjakan di konteks terpisah
- **Compaction yang menjaga hal penting:** ringkas riwayat, tapi pertahankan blok fakta kunci. Kalau hasil tool sudah basi, mulai sesi baru dengan ringkasan temuan

## Jebakan Ujian

"Ganti ke model yang lebih besar" atau "perbesar context window" sebagai solusi degradasi. Perbaikan yang benar adalah scratchpad, mengalihkan ke subagent, dan compaction yang menjaga fakta penting.

## Worked Examples

Contoh pertama mengenali gejala di sesi investigasi. Contoh kedua memulihkan sesi yang sudah terdegradasi.

### Contoh 1: Tiga jam menyelidiki bug

Setelah tiga jam menyelidiki bug pembayaran, developer bertanya "kenapa refund gagal?" dan Claude menjawab "biasanya karena timeout jaringan". Padahal satu jam sebelumnya mereka sudah menemukan bahwa penyebabnya adalah kolom `refund_reason` yang wajib diisi.

1. **Kenali gejalanya:** Claude menyebut "pola umum" alih-alih temuan spesifik dari sesi ini. Ini tanda degradasi.
2. **Cari gejala lain:** Di log, Claude juga menjalankan ulang `grep refund` yang hasilnya sudah ada di riwayat. Gejala kedua mengonfirmasinya.
3. **Simpulkan:** Riwayatnya sudah terlalu panjang dan temuan pentingnya terkubur. Perlu pemulihan, bukan sekadar bertanya ulang.

### Contoh 2: Memulihkan sesi

Melanjutkan contoh pertama, developer ingin melanjutkan investigasi tanpa kehilangan temuan.

1. **Tulis temuan ke scratchpad:** "Penyebab: migrasi #47 menambah `refund_reason` NOT NULL. refund() dipanggil dari 3 tempat. Rate limit gateway 100 req/menit."
2. **Mulai sesi yang segar:** Mulai sesi baru (atau compaction) dengan ringkasan dari scratchpad di bagian atas, sehingga temuan penting berada di posisi yang paling diperhatikan.
3. **Alihkan pencarian berikutnya:** Penelusuran file berikutnya dikerjakan subagent yang hanya mengembalikan ringkasan, supaya konteks utama tidak penuh lagi.

## Kuis

### Soal 1
Mana yang termasuk tanda degradasi konteks?

- [ ] Claude meminta tool yang belum pernah dipanggil
  > Salah. Ini perilaku normal agent.
- [ ] Claude menjawab dengan singkat
  > Salah. Jawaban singkat bukan tanda degradasi.
- [ ] Claude menolak permintaan yang berbahaya dengan sopan
  > Salah. Ini penolakan, bukan degradasi.
- [x] Claude menjalankan ulang tool yang hasilnya sudah ada di riwayat
  > Benar. Ini salah satu dari empat gejala.

### Soal 2
Claude menjawab "biasanya masalah ini karena timeout" padahal penyebabnya sudah ditemukan di sesi itu. Apa artinya?

- [x] Gejala degradasi: Claude menyebut pola umum alih-alih temuan spesifik dari percakapan ini
  > Benar. Temuan pentingnya kemungkinan terkubur di riwayat yang panjang.
- [ ] Claude sedang memberi second opinion
  > Salah. Ia mengabaikan temuan yang sudah ada.
- [ ] Jawaban Claude pasti benar karena lebih umum dan berlaku untuk banyak kasus, jadi lebih bisa dipercaya
  > Salah. Penyebab yang sebenarnya sudah ditemukan.
- [ ] Tool pencarian sedang error
  > Salah. Tidak ada tanda error tool.

### Soal 3
Apa perbaikan yang tepat untuk degradasi konteks?

- [ ] Mengganti ke model yang lebih besar dengan context window yang lebih luas
  > Salah. Ini opsi jebakan.
- [ ] Memperbesar context window
  > Salah. Ini memperpanjang masalah, bukan menyelesaikannya.
- [x] Scratchpad, mengalihkan ke subagent, dan compaction yang menjaga fakta penting
  > Benar. Fakta dijaga, kebisingan dikurangi.
- [ ] Mengulang pertanyaan yang sama berkali-kali sampai jawaban Claude kembali spesifik dan benar
  > Salah. Jawaban yang tidak konsisten justru salah satu gejalanya.

### Soal 4
Kenapa degradasi konteks sulit disadari?

- [ ] Karena Claude berhenti menjawab
  > Salah. Claude tetap menjawab.
- [ ] Karena API memberi pesan error khusus yang hanya terlihat di log server, bukan di respons
  > Salah. Tidak ada error khusus.
- [ ] Karena hanya terjadi di model Haiku
  > Salah. Ini tidak bergantung pada model.
- [x] Karena model tetap menjawab dengan lancar dan yakin, hanya makin lepas dari fakta percakapan
  > Benar. Gejalanya halus.

### Soal 5
Saat memulai sesi baru setelah degradasi, di mana sebaiknya ringkasan temuan ditaruh?

- [x] Di bagian atas prompt, misalnya sebagai blok fakta dari scratchpad
  > Benar. Fakta penting berada di posisi yang paling diperhatikan.
- [ ] Di tengah prompt, di antara output tool
  > Salah. Bagian tengah adalah yang paling kurang diperhatikan.
- [ ] Tidak perlu disertakan, karena sesi baru harus bersih total supaya tidak membawa degradasi dari sesi lama
  > Salah. Temuan yang sudah didapat jadi hilang.
- [ ] Di CLAUDE.md semua project
  > Salah. Temuan investigasi tertentu bukan aturan umum.

## Let's Keep Learning

Ingat empat gejalanya: tidak konsisten, pola umum, mengulang tool, dan mengutip hal yang tidak pernah diberikan. Berikutnya, topik Eskalasi ke manusia membahas kapan agent harus menyerahkan masalah ke manusia.
