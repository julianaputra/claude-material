---
id: d3-2
related: [d3-0, d3-1]
---

# .claude/rules/ per path

## Why This Matters

Di topik CLAUDE.local.md & @import, kamu belajar bahwa file yang diimpor tetap dimuat di setiap sesi. Kalau project-mu punya banyak konvensi, misalnya untuk API, test, migrasi database, dan komponen React, memuat semuanya setiap saat memboroskan konteks, padahal kebanyakan tidak relevan dengan file yang sedang dikerjakan. Folder `.claude/rules/` menyelesaikan masalah ini: aturan hanya dimuat saat Claude menyentuh file yang cocok. Ujian menguji kapan memakai fitur ini dan kapan cukup CLAUDE.md di subfolder.

## Core Concepts

### File aturan dengan frontmatter paths

Setiap file di `.claude/rules/` adalah satu topik aturan. Bagian **frontmatter** (blok YAML di antara `---` di awal file) berisi daftar `paths`, yaitu pola glob file yang menjadi sasaran aturan itu.

- Contoh: `paths: ["src/api/**/*"]` untuk semua file di folder API
- Isi di bawah frontmatter adalah aturannya, ditulis seperti CLAUDE.md biasa
- File dikelompokkan per topik, misalnya `testing.md`, `api-conventions.md`, `migrations.md`

### Dimuat hanya saat relevan

Aturan dengan `paths` hanya dimuat saat Claude Code mengedit file yang cocok dengan polanya.

- Saat mengedit `src/api/orders.ts`, aturan API dimuat, sedangkan aturan React tidak
- Konteks tetap ramping, dan aturan yang tidak relevan tidak mengganggu perhatian Claude
- Inilah beda utamanya dengan `@import`, yang selalu dimuat

### Rules per path atau CLAUDE.md subfolder

Keduanya sama-sama memuat aturan secara bersyarat, tapi cocok untuk bentuk codebase yang berbeda.

- **Rules dengan `paths`:** untuk konvensi yang berlaku pada file yang **tersebar** di banyak folder, misalnya file test `**/*.test.ts` yang ada di mana-mana
- **CLAUDE.md subfolder:** untuk konvensi yang terikat pada **satu folder** tertentu dan tidak dibutuhkan di tempat lain
- Pertanyaan penentunya: "Apakah file sasarannya berkumpul di satu folder, atau tersebar?"

## Jebakan Ujian

Menaruh konvensi file test ke CLAUDE.md di setiap subfolder yang punya test, padahal file test tersebar di puluhan folder. Jawaban yang benar adalah satu file di `.claude/rules/` dengan `paths: ["**/*.test.ts"]`. Jebakan kebalikannya: menulis semua konvensi di CLAUDE.md root sehingga semuanya selalu dimuat.

## Worked Examples

Contoh pertama membuat aturan untuk file test yang tersebar. Contoh kedua memilih antara rules dan CLAUDE.md subfolder.

### Contoh 1: Konvensi test di seluruh codebase

File test project-mu tersebar di 40 folder. Tim ingin semua test memakai blok `describe/it` dan tidak me-mock database.

1. **Buat file aturan:** `.claude/rules/testing.md`.
2. **Tulis pola glob:** Di frontmatter, tulis `paths: ["**/*.test.ts", "**/*.test.tsx"]`, sehingga pola ini mencakup file test di folder mana pun.
3. **Tulis aturannya:** "Test wajib memakai blok describe/it. Gunakan data factory, bukan nilai hardcode. Jangan mock database, pakai database test." Aturan ini hanya dimuat saat Claude mengedit file test.

```yaml
---
paths: ["**/*.test.ts", "**/*.test.tsx"]
---

Test wajib memakai blok describe/it.
Gunakan data factory, bukan nilai hardcode.
Jangan mock database. Gunakan database test.
```

### Contoh 2: Dua konvensi, dua tempat

Project-mu punya dua konvensi baru: (a) semua file migrasi database di `db/migrations/` wajib bisa di-rollback, dan (b) semua file `*.sql` di seluruh project wajib memakai huruf kapital untuk kata kunci SQL.

1. **Konvensi (a), satu folder:** Semua file migrasi ada di `db/migrations/`. Tulis di `db/migrations/CLAUDE.md`.
2. **Konvensi (b), file tersebar:** File `*.sql` ada di banyak folder. Buat `.claude/rules/sql-style.md` dengan `paths: ["**/*.sql"]`.
3. **Periksa hasilnya:** Saat mengedit `reports/monthly.sql`, hanya aturan SQL yang dimuat. Saat mengedit migrasi `.sql`, kedua aturan dimuat. Saat mengedit file React, tidak satu pun dimuat.

## Kuis

### Soal 1
Kapan aturan di `.claude/rules/` dengan `paths` dimuat?

- [ ] Selalu, di setiap sesi
  > Salah. Itu perilaku CLAUDE.md project.
- [x] Hanya saat Claude mengedit file yang cocok dengan pola di `paths`
  > Benar. Aturan yang tidak relevan tidak ikut dimuat.
- [ ] Hanya saat menjalankan `/memory`
  > Salah. `/memory` membuka file memori untuk diedit.
- [ ] Hanya saat pengguna memanggilnya dengan slash command yang namanya sama dengan nama file rule-nya
  > Salah. Pemuatannya otomatis berdasarkan file yang diedit.

### Soal 2
Konvensi file test berlaku untuk file `*.test.ts` yang tersebar di 40 folder. Solusi terbaik?

- [x] Satu file `.claude/rules/testing.md` dengan `paths: ["**/*.test.ts"]`
  > Benar. Satu pola glob mencakup semua file test di mana pun.
- [ ] CLAUDE.md di setiap folder yang punya file test, masing-masing berisi konvensi yang sama
  > Salah. 40 salinan sulit dirawat dan mudah tidak seragam.
- [ ] Menulisnya di CLAUDE.md root
  > Salah. Aturan itu jadi selalu dimuat, bahkan saat tidak mengedit test.
- [ ] Menulisnya di `~/.claude/CLAUDE.md`
  > Salah. Tidak sampai ke rekan setim.

### Soal 3
Apa beda utama rules per path dengan `@import`?

- [ ] Rules per path tidak bisa di-commit, sedangkan file yang diimpor ikut ke repository
  > Salah. File di `.claude/rules/` di-commit seperti biasa.
- [ ] `@import` hanya untuk file JSON
  > Salah. `@import` bisa mengimpor file markdown apa pun.
- [ ] Tidak ada bedanya
  > Salah. Cara pemuatannya berbeda.
- [x] Rules per path dimuat saat relevan, sedangkan file yang diimpor selalu dimuat
  > Benar. Rules per path lebih hemat konteks.

### Soal 4
Konvensi hanya berlaku untuk file di folder `db/migrations/`. Pilihan mana yang paling sederhana?

- [ ] Rules dengan `paths: ["**/*"]`
  > Salah. Pola ini mencakup semua file, jadi aturannya selalu dimuat.
- [x] `CLAUDE.md` di folder `db/migrations/`
  > Benar. Konvensinya terikat pada satu folder.
- [ ] CLAUDE.md root
  > Salah. Aturan ini jadi dimuat di seluruh project.
- [ ] `CLAUDE.local.md`
  > Salah. File itu untuk aturan pribadi, bukan konvensi tim.

### Soal 5
Di mana daftar `paths` ditulis dalam file aturan?

- [ ] Di nama filenya, misalnya `testing.ts.md` untuk file test
  > Salah. Nama file hanya penanda topik.
- [ ] Di `.mcp.json`
  > Salah. File itu untuk server MCP.
- [x] Di frontmatter YAML, di antara `---` di awal file
  > Benar. Isi aturannya ditulis di bawah frontmatter.
- [ ] Di CLAUDE.md root dengan `@import` ke file rule-nya, diikuti daftar polanya
  > Salah. `paths` ditulis di file aturannya sendiri.

## Let's Keep Learning

Pertanyaan penentunya: "Apakah file sasarannya berkumpul di satu folder, atau tersebar?" Berikutnya, topik Skills & slash commands membahas cara membuat alur kerja siap pakai yang dipanggil sesuai kebutuhan.
