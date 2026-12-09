---
id: d3-5
related: [d4-3, d2-6]
---

# Plan Mode vs langsung

## Why This Matters

Saat kamu memberi tugas ke Claude Code, ia bisa langsung mengubah kode, atau menyelidiki dulu lalu menyusun rencana untuk kamu setujui. Langsung mengubah itu cepat, tapi untuk perubahan besar di codebase yang asing, Claude bisa mengubah 30 file ke arah yang salah sebelum kamu sempat sadar. **Plan Mode** mencegah hal itu. Ujian menyajikan sebuah tugas lalu bertanya mode mana yang tepat. Polanya bisa dipelajari dari ciri-ciri tugasnya.

## Core Concepts

### Apa itu Plan Mode

Di **Plan Mode**, Claude hanya menyelidiki dan menyusun rencana. Ia tidak mengubah apa pun.

- Claude memakai tool yang hanya membaca, seperti Read, Grep, dan Glob, untuk memahami codebase
- Hasilnya adalah rencana implementasi yang kamu tinjau dan setujui
- Penyelidikannya aman, tanpa efek samping pada file

### Kapan Plan Mode

Plan Mode tepat saat salah arah itu mahal, atau saat ada beberapa pilihan yang sama-sama masuk akal.

- Perubahan terkoordinasi di banyak file, misalnya migrasi library yang menyentuh puluhan file
- Beberapa pendekatan arsitektur yang sama-sama masuk akal, misalnya cara memecah layanan
- Codebase yang asing, yang harus dipahami dulu sebelum diubah
- Refactor lintas modul

### Kapan eksekusi langsung

Eksekusi langsung tepat saat masalahnya jelas dan lingkupnya kecil.

- Perbaikan di satu file
- Stack trace yang jelas menunjuk ke bug
- Tambahan kecil di file yang sudah dikenal, misalnya satu pemeriksaan validasi
- Typo dan edit kecil lainnya

Pola gabungannya: Plan Mode untuk menyelidiki dan merancang, kamu setujui rencananya, lalu eksekusi langsung untuk menjalankannya.

## Jebakan Ujian

Dua arah. (1) Eksekusi langsung untuk migrasi besar atau keputusan arsitektur di codebase yang asing. (2) Plan Mode untuk typo atau perbaikan satu baris dengan stack trace yang jelas, yang hanya memperlambat tanpa manfaat.

## Worked Examples

Contoh pertama memakai Plan Mode untuk migrasi. Contoh kedua memilih mode untuk empat tugas.

### Contoh 1: Migrasi dari Moment.js ke date-fns

Tim ingin mengganti library tanggal Moment.js dengan date-fns. Library ini dipakai di sekitar 45 file dengan pola pemakaian yang berbeda-beda.

1. **Pilih Plan Mode:** Perubahannya menyentuh banyak file, dan ada beberapa cara melakukannya (sekaligus atau bertahap per modul).
2. **Biarkan Claude menyelidiki:** Claude memakai Grep untuk menemukan semua pemakaian Moment, mengelompokkannya berdasarkan pola, lalu mengusulkan urutan migrasi per modul beserta risikonya.
3. **Setujui, lalu eksekusi:** Kamu meninjau rencananya dan meminta modul pembayaran dikerjakan terakhir. Setelah rencananya disetujui, Claude menjalankannya secara langsung, modul demi modul.

### Contoh 2: Memilih mode untuk empat tugas

Ada empat tugas di backlog tim.

1. **Typo di pesan error, dan memperbaiki `TypeError` di `cart.ts` baris 42 sesuai stack trace:** Keduanya jelas dan kecil, jadi pakai eksekusi langsung.
2. **Memecah monolit menjadi beberapa layanan:** Ada beberapa pendekatan arsitektur yang masuk akal, jadi pakai Plan Mode.
3. **Menambahkan fitur ke modul yang belum pernah kamu lihat:** Codebase-nya asing, jadi pakai Plan Mode dulu untuk memahami strukturnya, lalu eksekusi langsung setelah rencananya jelas.

## Kuis

### Soal 1
Apa yang dilakukan Claude di Plan Mode?

- [ ] Langsung mengubah semua file yang relevan
  > Salah. Plan Mode tidak mengubah apa pun.
- [x] Menyelidiki dengan tool yang hanya membaca, lalu menyusun rencana untuk disetujui
  > Benar. Penyelidikannya aman, tanpa efek samping.
- [ ] Menjalankan semua test
  > Salah. Itu bukan fungsi Plan Mode.
- [ ] Membuat commit otomatis
  > Salah. Plan Mode tidak membuat perubahan.

### Soal 2
Ada `TypeError` dengan stack trace yang jelas menunjuk ke `cart.ts` baris 42. Mode apa yang tepat?

- [ ] Plan Mode, karena semua bug harus direncanakan
  > Salah. Bug kecil yang jelas hanya diperlambat oleh Plan Mode.
- [ ] Plan Mode, lalu meminta persetujuan seluruh tim
  > Salah. Prosesnya berlebihan untuk perbaikan satu baris.
- [x] Eksekusi langsung
  > Benar. Masalahnya jelas dan lingkupnya kecil.
- [ ] Tidak memakai Claude Code
  > Salah. Claude Code cocok untuk perbaikan seperti ini.

### Soal 3
Migrasi library yang menyentuh 45 file sebaiknya dimulai dengan apa?

- [x] Plan Mode untuk menyelidiki pemakaian dan menyusun urutan migrasi
  > Benar. Salah arah di 45 file itu mahal.
- [ ] Eksekusi langsung di semua file sekaligus, lalu memperbaiki yang rusak satu per satu
  > Salah. Risikonya tinggi tanpa pemahaman dan rencana.
- [ ] Mengedit satu file secara acak dulu, lalu melihat bagian mana yang ikut rusak
  > Salah. Tanpa gambaran utuh, urutannya bisa salah.
- [ ] Menulis ulang seluruh aplikasi
  > Salah. Ini jauh berlebihan.

### Soal 4
Apa pola gabungan yang disarankan untuk perubahan besar?

- [ ] Eksekusi langsung, lalu Plan Mode untuk memeriksa hasilnya
  > Salah. Urutannya terbalik.
- [ ] Plan Mode saja, tanpa eksekusi, supaya tidak ada perubahan yang berisiko sama sekali
  > Salah. Rencananya tetap harus dijalankan.
- [ ] Bergantian mode di setiap file
  > Salah. Ini tidak efisien dan tidak terarah.
- [x] Plan Mode untuk menyelidiki dan merancang, persetujuan, lalu eksekusi langsung
  > Benar. Rencana yang disetujui dijalankan dengan percaya diri.

### Soal 5
Mana tugas yang paling tepat dikerjakan dengan Plan Mode?

- [ ] Memperbaiki typo di pesan error
  > Salah. Ini edit kecil yang jelas.
- [x] Memutuskan cara memecah monolit menjadi beberapa layanan
  > Benar. Ada beberapa pendekatan arsitektur yang sama-sama masuk akal.
- [ ] Menambahkan satu pemeriksaan validasi di file yang sudah dikenal
  > Salah. Ini tambahan kecil yang jelas.
- [ ] Mengganti nama satu variabel lokal di satu fungsi yang pendek
  > Salah. Ini edit kecil di satu tempat.

## Let's Keep Learning

Tanyakan dua hal: "Seberapa mahal kalau salah arah?" dan "Apakah ada lebih dari satu cara yang masuk akal?" Berikutnya, topik Perintah sesi membahas perintah untuk mengatur konteks dan memori Claude Code.
