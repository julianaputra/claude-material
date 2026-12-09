---
id: d3-6
related: [d3-0, d5-1]
---

# Perintah sesi

## Why This Matters

Sesi Claude Code yang panjang terus menambah riwayat: hasil baca file, output perintah, dan percakapan. Di topik stop_reason, kamu belajar bahwa context window punya batas. Claude Code menyediakan perintah bawaan untuk mengatur konteks dan memori sesi. Ujian menguji apa yang dilakukan setiap perintah, dan satu hal penting: aturan mana yang tetap berlaku setelah riwayat diringkas, dan mana yang hilang.

## Core Concepts

### /compact: meringkas riwayat

`/compact` meringkas riwayat percakapan untuk membebaskan ruang di context window. Perintah ini berguna di sesi investigasi panjang yang penuh dengan output tool.

- **CLAUDE.md di root project tetap berlaku:** setelah peringkasan, file itu dibaca ulang dari disk dan dimasukkan kembali
- **Instruksi yang hanya diketik di chat bisa hilang**, karena ikut diringkas
- Detail persis seperti angka, tanggal, dan nilai spesifik juga bisa hilang dalam ringkasan

### /init, /memory, /context

Tiga perintah ini mengatur file memori dan memeriksa apa yang dimuat.

- **`/init`:** membuat CLAUDE.md awal dengan menganalisis codebase. Titik awal yang baik untuk project baru
- **`/memory`:** membuka file memori (CLAUDE.md) untuk diedit, supaya aturan dan konteks tersimpan untuk sesi-sesi berikutnya
- **`/context`:** menampilkan apa saja yang dimuat di sesi saat ini. Ini langkah pertama saat Claude terlihat mengabaikan sebuah instruksi

### Aturan permanen tempatnya di file

Pelajaran utamanya: chat itu sementara, file itu permanen.

- Aturan yang harus berlaku terus, tulis di CLAUDE.md (atau di rules, atau di hook kalau wajib)
- Mengetik aturan yang sama di chat setiap sesi itu melelahkan, dan aturannya bisa hilang setelah `/compact`
- Kalau Claude mengabaikan aturan, cek dulu dengan `/context` apakah file aturannya memang dimuat

## Jebakan Ujian

Aturan permanen yang hanya diketik di chat, misalnya "mulai sekarang selalu pakai pnpm". Setelah `/compact` atau di sesi baru, aturan itu hilang. Jawaban yang benar adalah menyimpannya di file seperti CLAUDE.md. Jebakan kedua: langsung menulis ulang instruksi saat Claude mengabaikannya, padahal langkah pertama yang tepat adalah memeriksa dengan `/context` apa yang benar-benar dimuat.

## Worked Examples

Contoh pertama menelusuri aturan yang hilang setelah `/compact`. Contoh kedua men-debug instruksi yang diabaikan.

### Contoh 1: "Tadi saya sudah bilang pakai pnpm"

Di awal sesi panjang, developer mengetik "Mulai sekarang pakai pnpm, bukan npm." Setelah dua jam dan satu kali `/compact`, Claude kembali menjalankan `npm install`.

1. **Pahami kenapa hilang:** Instruksi itu hanya ada di riwayat chat. `/compact` meringkas riwayat, dan detail itu tidak ikut terbawa.
2. **Bandingkan dengan CLAUDE.md:** Aturan di CLAUDE.md root dibaca ulang dari disk setelah `/compact`, jadi tetap berlaku.
3. **Simpan di file:** Tulis "Gunakan pnpm, bukan npm" di CLAUDE.md project, misalnya lewat `/memory`. Aturan itu sekarang bertahan setelah `/compact` dan di setiap sesi baru.

### Contoh 2: Aturan di rules yang diabaikan

Tim menulis aturan di `.claude/rules/api.md`, tapi Claude tidak mengikutinya saat mengedit `src/api/orders.ts`.

1. **Periksa yang dimuat:** Jalankan `/context`. Ternyata `api.md` tidak ada di daftar file yang dimuat.
2. **Temukan penyebabnya:** Frontmatter berisi `paths: ["api/**/*"]`, padahal file-nya ada di `src/api/`. Polanya tidak cocok.
3. **Perbaiki polanya:** Ubah menjadi `paths: ["src/api/**/*"]`, lalu jalankan `/context` lagi untuk memastikan aturannya sekarang dimuat. Menulis ulang aturannya dengan huruf kapital tidak akan pernah memperbaiki masalah ini.

## Kuis

### Soal 1
Setelah `/compact`, aturan mana yang tetap berlaku?

- [ ] Semua instruksi yang pernah diketik di chat, karena `/compact` menyimpannya utuh di ringkasan
  > Salah. Instruksi di chat ikut diringkas dan bisa hilang.
- [x] Aturan di CLAUDE.md root project, karena dibaca ulang dari disk
  > Benar. Aturan yang ada di file bertahan setelah `/compact`.
- [ ] Hanya instruksi terakhir yang diketik
  > Salah. Tidak ada jaminan untuk instruksi di chat.
- [ ] Tidak ada aturan yang bertahan
  > Salah. CLAUDE.md tetap berlaku.

### Soal 2
Claude terlihat mengabaikan sebuah aturan. Apa langkah pertama yang tepat?

- [ ] Menulis ulang aturannya dengan huruf kapital
  > Salah. Kalau filenya tidak dimuat, penekanan apa pun tidak membantu.
- [ ] Mengganti ke model yang lebih besar
  > Salah. Masalahnya mungkin file yang tidak dimuat.
- [x] Menjalankan `/context` untuk melihat apa yang benar-benar dimuat
  > Benar. Pastikan dulu aturannya memang ada di konteks.
- [ ] Menjalankan `/init` untuk membuat ulang CLAUDE.md
  > Salah. Ini bisa menimpa aturan yang sudah ada tanpa menemukan masalahnya.

### Soal 3
Apa fungsi `/init`?

- [ ] Menghapus semua riwayat sesi sebelumnya
  > Salah. Ini bukan fungsi `/init`.
- [ ] Menjalankan seluruh test project untuk pertama kali
  > Salah. `/init` tidak menjalankan test.
- [ ] Mengatur server MCP
  > Salah. Server MCP diatur di `.mcp.json`.
- [x] Membuat CLAUDE.md awal dengan menganalisis codebase
  > Benar. Titik awal yang baik untuk project baru.

### Soal 4
Kamu ingin aturan "gunakan pnpm" berlaku di setiap sesi berikutnya. Apa yang dilakukan?

- [x] Menyimpannya di CLAUDE.md project, misalnya lewat `/memory`
  > Benar. Aturan di file bertahan di setiap sesi dan setelah `/compact`.
- [ ] Mengetiknya lagi di chat setiap awal sesi supaya selalu diingat Claude
  > Salah. Melelahkan, dan bisa hilang setelah `/compact`.
- [ ] Menjalankan `/compact` setelah mengetiknya, supaya aturan itu masuk ke ringkasan sesi
  > Salah. `/compact` justru meringkas instruksi di chat.
- [ ] Menuliskannya di `.mcp.json`
  > Salah. File ini untuk server MCP.

### Soal 5
Apa risiko utama `/compact`?

- [ ] Menghapus file di disk
  > Salah. `/compact` hanya meringkas riwayat percakapan.
- [ ] Membatalkan semua perubahan kode yang dibuat sejak awal sesi dan mengembalikan file ke versi terakhir di git
  > Salah. Perubahan file tidak tersentuh.
- [x] Detail persis seperti angka, tanggal, dan instruksi yang hanya ada di chat bisa hilang dalam ringkasan
  > Benar. Simpan hal penting di file sebelum meringkas.
- [ ] Menghapus CLAUDE.md
  > Salah. CLAUDE.md justru dibaca ulang dan tetap berlaku.

## Let's Keep Learning

Chat itu sementara, file itu permanen. Berikutnya, topik CI/CD (headless) membahas cara menjalankan Claude Code otomatis di pipeline tanpa ada orang yang mengetik.
