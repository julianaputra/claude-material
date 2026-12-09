---
id: sc-3
related: [d2-6, d2-5]
---

# Developer Productivity

## Why This Matters

Skenario ini menggambarkan alat bantu developer yang menjelajah codebase, menjelaskan sistem lama, dan mengotomasi pekerjaan rutin. Soalnya menguji pemilihan tool yang tepat untuk setiap langkah, cara menyelidiki tanpa membanjiri konteks, konfigurasi server MCP yang aman, dan pembatasan tool. Banyak pilihan jawabannya terlihat sama-sama "bisa jalan". Yang membedakan biasanya efisiensi konteks dan keamanan.

## Core Concepts

### Sistemnya

Sebuah tool berbasis Agent SDK membantu developer menjelajah codebase asing, menjelaskan sistem lama, membuat boilerplate, dan mengotomasi pekerjaan rutin.

- Memakai built-in tools (Read, Write, Edit, Bash, Grep, Glob) dan server MCP
- Penggunanya developer yang ingin cepat memahami dan mengubah kode
- Domain utama yang diuji: Domain 2 (desain tool & MCP), Domain 3 (Claude Code), dan Domain 1 (arsitektur agentic)

### Cara berpikir untuk skenario ini

Pertanyaan penguji untuk kebanyakan soal di skenario ini.

- **Tool mana yang paling tepat?** Grep untuk isi, Glob untuk path, Read untuk bagian tertentu, Edit untuk perubahan, Write untuk file baru
- **Apakah konteksnya tetap ramping?** Cari dulu, baca bagian yang relevan, dan alihkan eksplorasi besar ke subagent
- **Apakah konfigurasinya aman dan tepat lingkup?** `.mcp.json` untuk tim, `${ENV_VAR}` untuk secret, dan tool dibatasi sesuai tugas

## Jebakan Ujian

Yang biasanya diuji: memilih built-in tool yang tepat, investigasi bertahap (bukan membaca semua file), lingkup dan secret MCP, serta pembatasan tool dengan hak minimum.

## Worked Examples

Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.

### Contoh 1: Mencari asal pesan error

Soal: Developer bertanya dari mana asal pesan error "Session expired unexpectedly" di codebase dengan 2.000 file. Apa langkah pertama yang paling efisien? A) Read semua file di folder `src/` satu per satu. B) Grep untuk teks "Session expired unexpectedly", lalu Read bagian di sekitar hasilnya. C) Glob untuk `**/*.ts`, lalu Read semua hasilnya. D) Minta developer menebak file-nya.

1. **Baca konteks:** Teks error-nya spesifik, dan codebase-nya besar.
2. **Singkirkan jebakan:** A dan C membanjiri konteks dengan ribuan file yang tidak relevan. D memindahkan pekerjaan ke developer.
3. **Pilih jawaban:** B. Grep langsung menemukan lokasi teksnya, lalu Read hanya bagian di sekitarnya. Ini investigasi bertahap.

### Contoh 2: Server MCP Jira untuk tim

Soal: Tim ingin semua anggota memakai server MCP Jira yang sama di project mereka. Konfigurasi mana yang tepat? A) `.mcp.json` di root project dengan token Jira asli, di-commit. B) `.mcp.json` di root project dengan `"JIRA_TOKEN": "${JIRA_TOKEN}"`, di-commit. C) `~/.claude.json` milik ketua tim. D) Token Jira ditulis di CLAUDE.md project.

1. **Baca konteks:** Konfigurasinya untuk seluruh tim, dan ada secret yang harus dilindungi.
2. **Singkirkan jebakan:** A dan D membocorkan token ke repository. C hanya berlaku untuk satu orang.
3. **Pilih jawaban:** B. Konfigurasi project yang di-commit, dengan secret diambil dari variabel environment setiap anggota.

## Kuis

### Soal 1
Developer ingin daftar semua file migrasi database, yang namanya berpola `db/migrations/*.sql`. Tool apa yang tepat?

- [ ] Grep
  > Salah. Grep mencari isi file, bukan nama file.
- [ ] Read
  > Salah. Read membaca file yang path-nya sudah diketahui.
- [x] Glob
  > Benar. Glob mencocokkan path file dengan pola.
- [ ] Bash dengan `cat`
  > Salah. Ini membaca isi, bukan mencari path.

### Soal 2
Tool penjelajah codebase harus menelusuri 15 file untuk menjelaskan dependensi modul pembayaran. Pendekatan mana yang menjaga konteks utama tetap ramping?

- [x] Subagent yang membaca ke-15 file lalu mengembalikan ringkasan dependensi
  > Benar. Konteks utama hanya menyimpan ringkasannya.
- [ ] Membaca ke-15 file di konteks utama
  > Salah. Konteks utama jadi penuh dengan isi file.
- [ ] Membaca hanya file pertama dan menebak sisanya
  > Salah. Penjelasannya jadi tidak akurat.
- [ ] Memakai model dengan context window lebih besar supaya ke-15 file muat sekaligus
  > Salah. Ini tidak membuat konteks lebih ramping.

### Soal 3
Fitur "jelaskan kode" hanya perlu membaca. Bagaimana membatasinya supaya tidak bisa mengubah file?

- [ ] Instruksi "jangan ubah file" di system prompt
  > Salah. Instruksi tidak menjamin.
- [ ] Memberi semua tool, tapi dengan deskripsi yang jelas tentang kapan tool pengubah boleh dipakai
  > Salah. Tool pengubah file tetap tersedia.
- [ ] Menjalankannya di Plan Mode secara permanen
  > Salah. Pembatasan yang tepat untuk tool ini adalah daftar tool yang diizinkan.
- [x] Hanya mengizinkan tool baca seperti Read, Grep, dan Glob
  > Benar. Hak minimum, sehingga tool pengubah file tidak tersedia.

### Soal 4
Developer ingin mencoba server MCP baru secara pribadi tanpa memengaruhi rekan setim. Di mana dikonfigurasi?

- [ ] `.mcp.json` project, lalu di-commit
  > Salah. Server eksperimen ikut ke seluruh tim.
- [x] `~/.claude.json`
  > Benar. Lingkup pengguna dan tidak di-commit.
- [ ] CLAUDE.md project
  > Salah. CLAUDE.md bukan tempat konfigurasi server MCP.
- [ ] `.claude/rules/mcp.md`
  > Salah. Rules berisi aturan, bukan konfigurasi server.

### Soal 5
Claude perlu mengganti satu baris konfigurasi di file `config.ts` yang panjangnya 800 baris. Tool apa yang tepat?

- [ ] Write ulang seluruh file
  > Salah. Ini berisiko menghapus bagian lain dan memboroskan token.
- [ ] Bash dengan `echo` dan redirect `>` ke file
  > Salah. Cara ini rapuh dan bisa menimpa file.
- [x] Edit dengan teks jangkar yang unik
  > Benar. Perubahannya terarah ke satu bagian.
- [ ] Read lalu minta developer mengeditnya sendiri
  > Salah. Ini tidak memanfaatkan tool yang tersedia.

## Let's Keep Learning

Kalau ada soal yang salah, kembali ke topik Built-in tools, Konteks tetap ramping, atau Konfigurasi & secret MCP. Skenario berikutnya adalah Claude Code untuk CI.
