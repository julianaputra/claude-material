---
id: sc-1
related: [d3-0, d3-5]
---

# Code Generation

## Why This Matters

Skenario ini menguji Claude Code dari sisi konfigurasi tim: di mana aturan ditaruh, kapan merencanakan dulu, dan cara mengelola sesi panjang. Banyak soalnya berupa "aturan X tidak diikuti, kenapa?" atau "di mana sebaiknya Y ditaruh?". Jawabannya hampir selalu bergantung pada lingkup (tim atau pribadi) dan sifat aturannya (panduan atau jaminan).

## Core Concepts

### Sistemnya

Sebuah tim memakai Claude Code untuk membuat kode, refactor, debug, dan dokumentasi, dengan slash command kustom dan konfigurasi CLAUDE.md.

- Konfigurasi tim ada di repository: CLAUDE.md project, `.claude/rules/`, `.claude/skills/`, dan `.claude/settings.json`
- Konfigurasi pribadi ada di folder home atau `CLAUDE.local.md`
- Domain utama yang diuji: Domain 3 (Claude Code) dan Domain 5 (konteks & keandalan)

### Cara berpikir untuk skenario ini

Tiga pertanyaan penguji untuk kebanyakan soal di skenario ini.

- **Siapa yang butuh?** Tim berarti file project yang di-commit. Pribadi berarti folder home atau `CLAUDE.local.md`
- **Panduan atau jaminan?** Panduan di CLAUDE.md atau rules. Jaminan dengan hook
- **Seberapa mahal kalau salah arah?** Mahal atau ambigu berarti Plan Mode dulu. Kecil dan jelas berarti eksekusi langsung

## Jebakan Ujian

Yang biasanya diuji: hirarki CLAUDE.md (standar tim di file pribadi), rules per path untuk file yang tersebar, skills dengan `context: fork` dan `allowed-tools`, Plan Mode vs eksekusi langsung, serta `--resume` vs `fork_session`.

## Worked Examples

Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.

### Contoh 1: URL sandbox di CLAUDE.md

Soal: Seorang developer menaruh URL sandbox pribadinya di CLAUDE.md project yang di-commit "supaya Claude ingat". Rekan setimnya mengeluh. Di mana isi itu seharusnya? A) CLAUDE.md di subfolder project, dekat kode terkait. B) `CLAUDE.local.md` di root project, dimasukkan ke `.gitignore`. C) Diketik di awal setiap sesi. D) `@import` dari CLAUDE.md project ke folder home developer itu.

1. **Baca konteks:** Isinya pribadi dan hanya untuk project ini.
2. **Singkirkan jebakan:** A tetap ikut ke tim. C tidak bertahan antar sesi. D memasukkan path ke folder home satu orang ke file bersama, sehingga rusak untuk orang lain.
3. **Pilih jawaban:** B. `CLAUDE.local.md` dimuat bersama CLAUDE.md project, tapi tidak di-commit.

### Contoh 2: Migrasi framework di codebase asing

Soal: Developer baru diminta memigrasikan sistem routing di codebase yang belum pernah ia lihat. Perubahannya kemungkinan menyentuh 30 lebih file, dan ada dua pendekatan yang sama-sama masuk akal. Apa langkah pertama yang tepat? A) Eksekusi langsung, mulai dari file routing utama. B) Plan Mode untuk menyelidiki dan menyusun rencana, lalu eksekusi setelah disetujui. C) Minta Claude menulis ulang semua file sekaligus. D) `--resume` sesi developer sebelumnya.

1. **Baca konteks:** Codebase asing, banyak file, dan lebih dari satu pendekatan. Ketiganya ciri tugas untuk Plan Mode.
2. **Singkirkan jebakan:** A dan C berisiko salah arah di puluhan file. D tidak relevan, karena sesi orang lain belum tentu ada dan hasil tool-nya bisa sudah basi.
3. **Pilih jawaban:** B. Selidiki dan rencanakan dulu, setujui, lalu jalankan.

## Kuis

### Soal 1
Konvensi file test berlaku untuk file `*.test.ts` yang tersebar di 40 folder. Di mana sebaiknya ditulis?

- [ ] CLAUDE.md di setiap folder yang punya file test, berisi konvensi testing yang sama
  > Salah. 40 salinan sulit dirawat dan mudah tidak seragam.
- [x] `.claude/rules/testing.md` dengan `paths: ["**/*.test.ts"]`
  > Benar. Satu pola glob mencakup semua file test, dan aturannya hanya dimuat saat relevan.
- [ ] `~/.claude/CLAUDE.md`
  > Salah. Tidak sampai ke rekan setim.
- [ ] CLAUDE.md root
  > Salah. Aturannya jadi selalu dimuat, bahkan saat tidak mengedit test.

### Soal 2
Tim ingin test selalu dijalankan sebelum commit, untuk semua developer. Mana yang memberi jaminan?

- [ ] Instruksi di CLAUDE.md project
  > Salah. Lingkupnya benar, tapi instruksi bersifat probabilistik.
- [ ] Catatan di README
  > Salah. README tidak berfungsi sebagai penegakan.
- [x] Hook PreToolUse di `.claude/settings.json` project, pada Bash dengan `if` untuk `git commit`
  > Benar. Hook adalah mekanisme, dan lokasinya berlaku untuk seluruh tim.
- [ ] Hook PreToolUse di `~/.claude/settings.json` milik setiap developer, pada Bash dengan `if` untuk `git commit`
  > Salah. Bergantung pada setiap orang memasangnya sendiri.

### Soal 3
Developer ingin membandingkan dua pendekatan refactor dari titik investigasi yang sama tanpa saling memengaruhi. Apa yang dipakai?

- [ ] `--resume` dua kali
  > Salah. Keduanya melanjutkan sesi yang sama.
- [ ] `/compact`
  > Salah. Ini meringkas riwayat, bukan mencabangkan.
- [ ] Dua sesi baru tanpa konteks, masing-masing mulai investigasi dari nol
  > Salah. Hasil investigasi yang sudah ada jadi hilang.
- [x] `fork_session` dari titik investigasi itu
  > Benar. Kedua cabang mewarisi konteks yang sama, lalu berjalan terpisah.

### Soal 4
Skill `/review` menghasilkan ratusan baris output yang memenuhi percakapan utama. Apa perbaikannya?

- [x] Menambahkan `context: fork` di frontmatter skill review
  > Benar. Skill berjalan di subagent, dan hanya ringkasannya yang kembali.
- [ ] Menambahkan `argument-hint`
  > Salah. Ini hanya petunjuk argumen.
- [ ] Menjalankan `/compact` setiap kali selesai review
  > Salah. Ini mengatasi gejala, bukan sumbernya.
- [ ] Memindahkan skill ke `~/.claude/skills/`
  > Salah. Lokasi tidak mengubah besar output.

### Soal 5
Setelah `/compact`, Claude kembali memakai npm padahal sebelumnya diminta lewat chat untuk memakai pnpm. Apa perbaikannya?

- [ ] Mengetik ulang instruksi setiap kali selesai `/compact`
  > Salah. Melelahkan, dan masalahnya terulang.
- [x] Menulis "gunakan pnpm" di CLAUDE.md project
  > Benar. CLAUDE.md dibaca ulang setelah `/compact`.
- [ ] Tidak pernah menjalankan `/compact`
  > Salah. Konteksnya akan terus membengkak.
- [ ] Menambahkannya ke `.mcp.json`
  > Salah. File itu untuk server MCP.

## Let's Keep Learning

Kalau ada soal yang salah, kembali ke topik Hirarki CLAUDE.md, .claude/rules/ per path, Hooks, atau Plan Mode vs langsung. Skenario berikutnya adalah Multi-Agent Research.
