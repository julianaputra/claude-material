---
id: d2-6
related: [d3-0, d5-1]
---

# Built-in tools

## Why This Matters

**Claude Code** adalah alat coding dari Anthropic yang berjalan di terminal (juga tersedia di IDE dan desktop). Di dalamnya, Claude bekerja sebagai agent di codebase-mu: membaca file, mencari kode, mengedit, dan menjalankan perintah. Semua itu dilakukan lewat **built-in tools**, yaitu tool bawaan yang sudah tersedia tanpa perlu kamu definisikan. Tool yang sama juga tersedia di Agent SDK. Domain 3 (Claude Code) berbobot 20%, dan soal sering menguji tool mana yang tepat untuk sebuah langkah, serta cara menyelidiki codebase tanpa membanjiri konteks.

## Core Concepts

### Tool untuk mencari dan membaca

Tiga tool ini dipakai untuk menemukan dan memahami kode.

- **Grep:** mencari **isi** file dengan regex (berbasis ripgrep), misalnya semua tempat yang memanggil `processPayment`
- **Glob:** mencari **path** file berdasarkan pola, misalnya `**/*.test.ts` untuk semua file test
- **Read:** membaca file. Bisa membaca rentang baris tertentu, juga gambar dan PDF

### Tool untuk mengubah dan menjalankan

Tiga tool ini dipakai untuk membuat perubahan.

- **Edit:** mengubah bagian tertentu dari file. Butuh **teks jangkar yang unik** supaya tahu bagian mana yang diganti
- **Write:** membuat file baru atau menimpa seluruh isi file. Pakai Edit untuk perubahan, Write untuk file baru
- **Bash:** menjalankan perintah shell, misalnya menjalankan test. Direktori kerja di-reset di antara panggilan, jadi `cd` di satu panggilan tidak terbawa ke panggilan berikutnya

### Investigasi bertahap

Konteks itu terbatas dan setiap token ada harganya. Cara yang benar adalah menyelidiki secara bertahap, bukan membaca semuanya.

- **Cari** dengan Grep atau Glob untuk menemukan lokasi yang relevan
- **Baca** hanya bagian itu dengan Read, memakai rentang baris kalau filenya besar
- **Ubah** dengan Edit di tempat yang tepat

## Jebakan Ujian

Membaca file besar secara utuh ke konteks, padahal Grep atau Glob bisa langsung menemukan bagian yang relevan. Jebakan lain: memakai Write untuk mengubah satu baris di file yang sudah ada. Gunakan Edit untuk perubahan yang terarah.

## Worked Examples

Contoh pertama menyelidiki bug dengan tool yang tepat. Contoh kedua memilih tool untuk beberapa langkah.

### Contoh 1: Mencari asal error "Invalid currency"

Pengguna melaporkan error "Invalid currency" saat checkout. Codebase-nya punya 400 file.

1. **Cari isinya:** Grep dengan pola `Invalid currency` menemukan pesan itu di `src/payments/validate.ts` baris 88.
2. **Baca bagian yang relevan:** Read untuk `validate.ts` baris 70–110 saja, bukan seluruh file 1.200 baris. Ternyata daftar mata uang yang diizinkan tidak memuat `IDR`.
3. **Ubah dengan tepat:** Edit memakai teks jangkar unik `const ALLOWED = ["USD", "EUR"]` dan menggantinya dengan `const ALLOWED = ["USD", "EUR", "IDR"]`. Lalu Bash menjalankan `npm test` untuk memastikan perbaikannya benar.

### Contoh 2: Memilih tool untuk empat langkah

Kamu diminta menambahkan file test baru untuk semua modul di `src/utils/` yang belum punya test.

1. **Daftar modul dan test yang ada:** Glob dengan `src/utils/*.ts` dan `src/utils/*.test.ts`, lalu bandingkan mana yang belum punya pasangan test.
2. **Pahami modulnya:** Read untuk setiap modul yang belum punya test, supaya tahu fungsi apa yang perlu diuji.
3. **Buat dan jalankan test:** Write untuk membuat file test baru (filenya belum ada), lalu Bash untuk menjalankan test-nya. Edit tidak cocok di sini karena tidak ada file lama yang diubah.

## Kuis

### Soal 1
Tool apa yang dipakai untuk menemukan semua file yang namanya cocok dengan pola `**/*.test.ts`?

- [ ] Grep
  > Salah. Grep mencari isi file, bukan nama atau path file.
- [x] Glob
  > Benar. Glob mencocokkan path file dengan pola.
- [ ] Read
  > Salah. Read membaca file yang sudah diketahui path-nya.
- [ ] Edit
  > Salah. Edit mengubah isi file.

### Soal 2
Kamu ingin mengganti satu baris di file yang sudah ada. Tool apa yang paling tepat?

- [ ] Write, karena bisa mengubah file dengan menulis ulang seluruh isinya
  > Salah. Write menimpa seluruh isi file, sehingga berisiko menghapus bagian lain.
- [ ] Bash dengan `echo` dan `>>` ke akhir file
  > Salah. Ini cara yang rapuh untuk mengedit file.
- [ ] Read
  > Salah. Read hanya membaca.
- [x] Edit, dengan teks jangkar yang unik
  > Benar. Edit mengubah bagian tertentu secara terarah.

### Soal 3
Apa urutan investigasi yang disarankan di codebase besar?

- [x] Cari dengan Grep/Glob, baca bagian yang relevan dengan Read, lalu ubah dengan Edit
  > Benar. Konteks tetap ramping dan fokus.
- [ ] Baca semua file dengan Read satu per satu, lalu cari masalahnya dari isi yang sudah terkumpul di konteks
  > Salah. Ini membanjiri konteks dengan isi yang tidak relevan.
- [ ] Langsung Edit di tempat yang diperkirakan berisi bug
  > Salah. Mengubah tanpa memahami kode berisiko merusak.
- [ ] Write ulang seluruh file yang dicurigai
  > Salah. Ini berisiko menghapus kode yang benar.

### Soal 4
Kenapa Edit membutuhkan teks jangkar yang unik?

- [ ] Supaya file tersimpan lebih cepat
  > Salah. Ini bukan soal kecepatan.
- [ ] Karena Edit hanya bisa mengubah baris pertama yang cocok, jadi teksnya harus ditulis lengkap sampai akhir file
  > Salah. Edit bisa mengubah bagian mana saja.
- [x] Supaya jelas bagian mana yang diganti, tanpa salah mengubah bagian lain yang mirip
  > Benar. Kalau teksnya muncul lebih dari sekali, Edit tidak tahu mana yang dimaksud.
- [ ] Karena teks jangkar akan dihapus dari file setelah diganti
  > Salah. Teks jangkar diganti dengan teks baru yang kamu tentukan.

### Soal 5
Claude menjalankan `cd src` di satu panggilan Bash, lalu `npm test` di panggilan berikutnya, dan test-nya gagal karena salah folder. Kenapa?

- [ ] Karena Bash tidak bisa menjalankan `npm` tanpa izin tambahan dari pengguna di setiap panggilan
  > Salah. Bash bisa menjalankan perintah shell apa pun yang tersedia.
- [ ] Karena test harus dijalankan dengan Read, bukan dengan Bash
  > Salah. Read tidak menjalankan perintah.
- [ ] Karena `cd` tidak didukung
  > Salah. `cd` berjalan, tapi efeknya tidak terbawa.
- [x] Karena direktori kerja di-reset di antara panggilan Bash
  > Benar. Gabungkan dalam satu perintah, misalnya `cd src && npm test`, atau pakai path lengkap.

## Let's Keep Learning

Ingat polanya: cari, baca bagian itu, lalu ubah. Berikutnya, topik Hirarki CLAUDE.md membahas cara memberi Claude Code instruksi permanen untuk project-mu.
