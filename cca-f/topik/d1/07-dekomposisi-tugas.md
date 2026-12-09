---
id: d1-6
related: [d4-2, d1-2]
---

# Dekomposisi tugas

## Why This Matters

**Dekomposisi** berarti memecah tugas besar menjadi subtugas. Di topik Prompt chaining, kamu melihat satu cara: langkah-langkahnya ditentukan di awal. Topik ini membandingkannya dengan cara kedua, di mana koordinator menentukan langkah-langkahnya sendiri sambil berjalan. Ujian menguji kapan setiap cara cocok, dan satu jebakan yang sering muncul: memecah pekerjaan terlalu kecil.

## Core Concepts

### Pipeline tetap

**Pipeline tetap** adalah urutan tahap yang sudah ditentukan sebelum tugas dimulai. Prompt chaining adalah salah satu bentuknya.

- Contoh: dokumen → ekstrak metadata → ekstrak data → validasi → perkaya → output akhir
- Mudah diprediksi, mudah diuji, dan hasilnya bisa direproduksi
- Cocok saat struktur tugasnya bisa diketahui di awal, misalnya review dengan template yang sama

### Dekomposisi dinamis

**Dekomposisi dinamis** berarti koordinator merencanakan subtugas saat tugas berjalan, berdasarkan apa yang ia temukan.

- Contoh: "tambahkan test untuk codebase lama". Koordinator memetakan struktur dulu, menemukan modul tanpa test, memprioritaskan modul berisiko tinggi, lalu menyesuaikan rencana saat menemukan dependensi tak terduga
- Cocok untuk investigasi terbuka yang cakupannya belum diketahui di awal
- Lebih boros token, jadi butuh anggaran yang ketat (topik Token budget)

### Jangan memecah terlalu kecil

**Over-decomposition** adalah memecah pekerjaan kecil ke banyak subagent. Setiap subagent menambah biaya koordinasi: prompt yang harus disusun, hasil yang harus digabung, dan panggilan API tambahan.

- Pemecahan bermanfaat kalau memberi isolasi konteks, tool yang lebih fokus, atau eksekusi paralel
- Untuk pekerjaan kecil, manfaat itu tidak ada, jadi yang tersisa hanya beban tambahan
- Pertanyaan pengujinya: "Apakah subtugas ini cukup besar untuk mendapat manfaat dari isolasi?"

## Jebakan Ujian

Over-decomposition: memecah tugas sederhana ke banyak subagent dengan alasan "lebih modular". Pemecahan hanya menambah beban tanpa manfaat isolasi. Jebakan kedua: memakai dekomposisi dinamis untuk alur yang langkahnya sudah diketahui, padahal pipeline tetap lebih murah dan lebih mudah diuji.

## Worked Examples

Contoh pertama memilih antara pipeline tetap dan dinamis. Contoh kedua mengenali over-decomposition.

### Contoh 1: Dua tugas, dua pendekatan

Tim punya dua kebutuhan: (A) memproses setiap faktur masuk menjadi data akuntansi, dan (B) menyelidiki kenapa performa aplikasi turun sejak rilis minggu lalu.

1. **Tugas A, faktur:** Langkahnya selalu sama untuk setiap faktur: ekstrak, validasi, simpan. Pilih pipeline tetap, karena bisa diprediksi dan diuji.
2. **Tugas B, investigasi performa:** Langkahnya tergantung temuan. Kalau log menunjukkan query lambat, periksa database. Kalau memori bocor, periksa kode. Pilih dekomposisi dinamis.
3. **Pasang pengaman untuk B:** Karena dekomposisi dinamis lebih boros token, pasang token budget dengan peringatan lunak dan batas keras.

### Contoh 2: Delapan subagent untuk satu email

Sebuah sistem membalas email pelanggan dengan delapan subagent: pendeteksi bahasa, pendeteksi sentimen, pengekstrak nama, pengekstrak nomor pesanan, pencari pesanan, penyusun draf, pemeriksa tata bahasa, dan pemformat.

1. **Hitung bebannya:** Setiap email butuh delapan panggilan subagent, delapan prompt, dan penggabungan delapan hasil. Biaya dan waktunya jauh di atas tugasnya.
2. **Periksa manfaatnya:** Sebagian besar langkah itu kecil dan bisa dikerjakan satu agent sekaligus. Tidak ada manfaat isolasi yang berarti.
3. **Sederhanakan:** Satu agent dengan beberapa tool (misalnya `lookup_order`) membaca email, mencari pesanan, dan menyusun balasan. Pecah lagi hanya kalau nanti ada bagian yang benar-benar butuh isolasi.

## Kuis

### Soal 1
Kapan pipeline tetap paling cocok?

- [x] Saat langkah-langkah tugasnya bisa diketahui di awal dan selalu sama
  > Benar. Pipeline tetap mudah diprediksi dan diuji.
- [ ] Saat cakupan tugasnya belum jelas
  > Salah. Untuk itu dekomposisi dinamis lebih tepat.
- [ ] Saat langkah berikutnya tergantung temuan di tengah jalan dan belum bisa ditebak di awal
  > Salah. Ini ciri tugas untuk dekomposisi dinamis.
- [ ] Saat anggaran tokennya tidak terbatas
  > Salah. Anggaran tidak menentukan bentuk dekomposisi.

### Soal 2
Apa kelemahan utama dekomposisi dinamis?

- [x] Lebih boros token, sehingga butuh anggaran yang ketat
  > Benar. Perencanaan saat berjalan memakan lebih banyak panggilan.
- [ ] Tidak bisa memakai subagent
  > Salah. Koordinator bisa memanggil subagent sesuai rencananya.
- [ ] Tidak bisa menangani tugas yang kompleks dengan banyak langkah bercabang
  > Salah. Justru cocok untuk investigasi yang kompleks.
- [ ] Selalu lebih lambat dari pipeline tetap karena butuh lebih banyak putaran
  > Salah. Kecepatannya tergantung tugas.

### Soal 3
Apa yang dimaksud dengan over-decomposition?

- [ ] Memakai terlalu sedikit subagent untuk tugas besar, sehingga satu agent memikul semuanya
  > Salah. Ini kebalikannya.
- [ ] Memberi terlalu banyak tool ke satu agent
  > Salah. Itu everything agent.
- [ ] Memakai dekomposisi dinamis untuk semua tugas, termasuk yang langkahnya sudah jelas
  > Salah. Ini kesalahan pemilihan pendekatan, bukan over-decomposition.
- [x] Memecah pekerjaan kecil ke banyak subagent sehingga beban koordinasinya lebih besar dari manfaatnya
  > Benar. Tidak ada manfaat isolasi, hanya beban tambahan.

### Soal 4
Tugas "selidiki kenapa performa aplikasi turun" sebaiknya memakai pendekatan apa?

- [ ] Pipeline tetap dengan lima tahap yang sudah ditentukan
  > Salah. Langkah investigasinya tergantung temuan.
- [x] Dekomposisi dinamis dengan token budget
  > Benar. Koordinator menyesuaikan rencana berdasarkan temuannya.
- [ ] Satu prompt tanpa tool
  > Salah. Investigasi butuh data dari log dan sistem.
- [ ] Batch API
  > Salah. Investigasi interaktif butuh loop tool, yang tidak didukung Batch.

### Soal 5
Pemecahan ke subagent bermanfaat kalau memberi apa?

- [ ] Lebih banyak panggilan API
  > Salah. Lebih banyak panggilan justru biaya, bukan manfaat.
- [ ] Kode yang terlihat lebih modular dan rapi bagi tim
  > Salah. Tampilan modular saja tidak cukup jadi alasan.
- [x] Isolasi konteks, tool yang fokus, atau eksekusi paralel
  > Benar. Tanpa salah satu manfaat ini, pemecahan hanya menambah beban.
- [ ] Prompt yang lebih panjang
  > Salah. Panjang prompt bukan manfaat.

## Let's Keep Learning

Dua pertanyaan untuk setiap soal dekomposisi: "Apakah langkahnya bisa diketahui di awal?" dan "Apakah pemecahan ini memberi manfaat isolasi?" Berikutnya, topik State machine & sesi membahas cara menjaga alur kerja panjang supaya bisa dilanjutkan setelah crash.
