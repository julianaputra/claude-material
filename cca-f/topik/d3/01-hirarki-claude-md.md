---
id: d3-0
related: [d3-1, d3-2]
---

# Hirarki CLAUDE.md

## Why This Matters

Di topik Built-in tools, kamu mengenal Claude Code. Setiap kali sesi Claude Code dimulai, ia tidak tahu apa pun tentang aturan project-mu: perintah test yang dipakai, standar kode, atau keputusan arsitektur. **CLAUDE.md** adalah file instruksi yang otomatis dibaca Claude Code, sehingga kamu tidak perlu menjelaskan ulang setiap kali. Ada beberapa level file ini, dan ujian sangat suka menguji di level mana sebuah aturan harus ditaruh.

## Core Concepts

### Tiga level CLAUDE.md

CLAUDE.md bisa ditaruh di tiga tempat, dan setiap tempat punya lingkup yang berbeda.

- **Level user, `~/.claude/CLAUDE.md`:** pribadi, berlaku di semua project milikmu, dan **tidak** di-commit. Untuk gaya kerja dan preferensi pribadi
- **Level project, `CLAUDE.md` atau `.claude/CLAUDE.md` di root project:** berlaku untuk semua kontributor dan di-commit ke repository. Untuk standar kode, perintah test, dan keputusan arsitektur
- **Level direktori, `subfolder/CLAUDE.md`:** hanya dimuat saat Claude bekerja di folder itu. Untuk konvensi khusus bagian tertentu dari codebase

### Aturan tim harus ikut repository

Hanya file yang di-commit yang sampai ke rekan setim. File di folder home-mu tidak pernah ikut ke repository.

- Standar tim → CLAUDE.md level project, di-commit
- Anggota tim baru otomatis mendapat semua aturan project saat clone repository
- File level user hanya mengubah perilaku Claude Code untuk dirimu sendiri

### Isi CLAUDE.md yang baik

CLAUDE.md dibaca di setiap sesi, jadi isinya harus padat dan bisa dijalankan.

- Aturan spesifik dan bisa dilakukan, misalnya "Jalankan `npm test` sebelum commit", bukan "tulis kode yang bagus"
- Taruh aturan paling penting di bagian atas
- **Jangan pernah** menaruh secret (token, password) di CLAUDE.md

## Jebakan Ujian

Developer menaruh standar tim di `~/.claude/CLAUDE.md` lalu heran rekan setimnya tidak mengikuti standar itu. File level user bersifat pribadi dan tidak pernah ikut ke repository. Jawaban yang benar: pindahkan ke CLAUDE.md level project dan commit.

## Worked Examples

Contoh pertama mendiagnosis aturan yang tidak sampai ke tim. Contoh kedua menempatkan beberapa aturan di level yang tepat.

### Contoh 1: Anggota baru tidak mengikuti standar

Seorang developer senior menulis aturan "Semua fungsi publik wajib punya JSDoc" di `~/.claude/CLAUDE.md`. Dua anggota tim baru memakai Claude Code, dan kode mereka tidak pernah punya JSDoc.

1. **Periksa lokasi filenya:** `~/.claude/CLAUDE.md` ada di folder home developer senior itu, di komputernya sendiri.
2. **Pahami dampaknya:** File itu tidak ada di repository, jadi Claude Code milik anggota baru tidak pernah membacanya.
3. **Pindahkan ke level project:** Tulis aturan itu di `CLAUDE.md` di root project, lalu commit. Sekarang semua orang yang clone repository mendapat aturan yang sama.

```markdown
# CLAUDE.md (root project, di-commit)

## Perintah
- Test: `npm test`
- Lint: `npm run lint`

## Standar kode
- Semua fungsi publik wajib punya JSDoc
- Gunakan async/await, bukan callback
```

### Contoh 2: Menempatkan tiga aturan

Ada tiga aturan yang ingin ditambahkan: (a) "Saya lebih suka penjelasan singkat", (b) "Gunakan pnpm, bukan npm" untuk seluruh project, dan (c) "Di folder `legacy/`, jangan ubah gaya kode lama".

1. **Aturan (a), preferensi pribadi:** Taruh di `~/.claude/CLAUDE.md`. Ini gaya kerjamu, dan berlaku di semua project-mu.
2. **Aturan (b), standar tim:** Taruh di `CLAUDE.md` project dan commit, supaya semua orang memakai package manager yang sama.
3. **Aturan (c), khusus satu folder:** Taruh di `legacy/CLAUDE.md`. Aturan ini hanya dimuat saat Claude bekerja di folder itu, sehingga tidak memenuhi konteks saat bekerja di bagian lain.

## Kuis

### Soal 1
Standar tim ditulis di `~/.claude/CLAUDE.md`, dan rekan setim tidak mengikutinya. Kenapa?

- [ ] Karena CLAUDE.md hanya dibaca oleh model Opus, bukan Sonnet atau Haiku yang dipakai rekan setim
  > Salah. Ini tidak berhubungan dengan model.
- [x] Karena file level user bersifat pribadi dan tidak ikut ke repository
  > Benar. Rekan setim tidak pernah menerima file itu.
- [ ] Karena aturan di CLAUDE.md hanya berlaku sehari
  > Salah. Tidak ada batas waktu seperti itu.
- [ ] Karena rekan setim harus menjalankan `/compact` dulu supaya aturan baru di CLAUDE.md terbaca
  > Salah. `/compact` tidak memuat file dari komputer orang lain.

### Soal 2
Di mana sebaiknya perintah test project (`npm test`) ditulis supaya seluruh tim memakainya?

- [x] `CLAUDE.md` di root project, di-commit
  > Benar. Semua kontributor mendapatkannya.
- [ ] Di chat setiap kali memulai sesi baru, oleh setiap developer
  > Salah. Ini harus diulang terus dan tidak sampai ke rekan setim.
- [ ] `~/.claude/CLAUDE.md`
  > Salah. File ini pribadi.
- [ ] Di file `README.md` saja
  > Salah. README tidak otomatis dibaca sebagai instruksi Claude Code.

### Soal 3
Kapan CLAUDE.md di subfolder (misalnya `legacy/CLAUDE.md`) dimuat?

- [ ] Selalu, di setiap sesi
  > Salah. Itu perilaku CLAUDE.md level project.
- [ ] Hanya saat menjalankan `/init`
  > Salah. `/init` membuat CLAUDE.md awal, bukan memuat file subfolder.
- [ ] Tidak pernah, karena hanya file di root yang dibaca
  > Salah. File di subfolder juga dibaca, tapi hanya saat relevan.
- [x] Hanya saat Claude membaca atau mengedit file di folder itu
  > Benar. Konteks tetap ramping saat bekerja di bagian lain.

### Soal 4
Mana isi CLAUDE.md yang paling baik?

- [x] "Jalankan `npm test` sebelum commit. Gunakan async/await, bukan callback."
  > Benar. Spesifik dan bisa langsung dijalankan.
- [ ] "Tulis kode yang bersih dan bagus, dan selalu ikuti praktik terbaik yang berlaku di industri."
  > Salah. Terlalu samar untuk diikuti.
- [ ] "Token database: db_live_83kf..."
  > Salah. Secret tidak boleh ada di CLAUDE.md.
- [ ] Seluruh isi dokumentasi API, 5.000 baris, supaya Claude selalu punya referensi lengkap
  > Salah. CLAUDE.md dibaca setiap sesi, jadi harus padat.

### Soal 5
Preferensi "jelaskan dengan singkat" berlaku untuk semua project milikmu. Di mana ditulis?

- [ ] Di CLAUDE.md setiap project, lalu di-commit
  > Salah. Rekan setim jadi ikut menerima preferensi pribadimu.
- [x] `~/.claude/CLAUDE.md`
  > Benar. Pribadi, dan berlaku di semua project-mu.
- [ ] Di `.mcp.json`
  > Salah. File ini untuk konfigurasi server MCP.
- [ ] Di CLAUDE.md subfolder
  > Salah. Hanya berlaku di satu folder.

## Let's Keep Learning

Pertanyaan penentunya: "Siapa yang butuh aturan ini, dan di mana?" Berikutnya, topik CLAUDE.local.md & @import melengkapi jawabannya untuk aturan pribadi yang khusus satu project.
