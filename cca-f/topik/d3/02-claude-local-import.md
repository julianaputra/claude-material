---
id: d3-1
related: [d3-0, d3-2]
---

# CLAUDE.local.md & @import

## Why This Matters

Di topik Hirarki CLAUDE.md, kamu belajar dua jenis tempat: aturan tim di project, dan aturan pribadi di folder home. Masih ada satu celah: aturan yang pribadi **dan** hanya berlaku untuk satu project, misalnya URL server sandbox milikmu. Topik ini membahas `CLAUDE.local.md` untuk celah itu, dan sintaks `@import` untuk memecah CLAUDE.md yang mulai terlalu besar. Keduanya muncul di soal skenario tentang konfigurasi.

## Core Concepts

### CLAUDE.local.md untuk pribadi di satu project

`CLAUDE.local.md` berisi instruksi pribadi yang khusus untuk project ini. File ini dimuat bersama CLAUDE.md project, tapi tidak di-commit.

- Contoh isi: URL sandbox milikmu, data test pilihanmu, apa pun yang benar untukmu tapi salah untuk tim
- Tambahkan `CLAUDE.local.md` ke `.gitignore`, supaya tidak ikut ter-commit
- Melengkapi peta penempatan: tim → CLAUDE.md project; pribadi di semua project → `~/.claude/CLAUDE.md`; pribadi di project ini → `CLAUDE.local.md`

### Impor file dengan @path

CLAUDE.md bisa menarik isi file lain dengan menulis `@path/ke/file`, misalnya `Lihat @README.md untuk gambaran project dan @docs/git-workflow.md untuk alur git.`

- Path relatif dihitung dari file yang mengimpor, bukan dari folder tempat Claude Code dijalankan
- File yang diimpor boleh mengimpor file lain lagi, dengan batas kedalaman tertentu
- `@path` di dalam backtick atau code block diabaikan, jadi contoh kode tidak ikut terimpor

### Impor merapikan, bukan menghemat

File yang diimpor tetap dimuat saat sesi dimulai. Impor membantu merapikan isi, bukan mengurangi konteks.

- Gunakan impor untuk menghindari duplikasi, misalnya standar yang sama dipakai beberapa package
- Kalau tujuannya menghemat konteks, pakai aturan yang hanya dimuat saat relevan (topik .claude/rules/ per path)
- File yang diimpor sebaiknya tetap padat, karena isinya ikut dibaca di setiap sesi

## Jebakan Ujian

Menaruh URL sandbox pribadi di CLAUDE.md project yang di-commit, sehingga rekan setim ikut memakai sandbox orang lain. Jawaban yang benar adalah `CLAUDE.local.md` yang ada di `.gitignore`. Jebakan kedua: mengira `@import` menghemat konteks, padahal file yang diimpor tetap dimuat.

## Worked Examples

Contoh pertama memisahkan aturan pribadi dari aturan tim. Contoh kedua merapikan CLAUDE.md dengan impor.

### Contoh 1: URL sandbox yang tertukar

Developer A menulis "Gunakan API sandbox di https://sandbox-andi.example.com" di CLAUDE.md project lalu meng-commit-nya. Esoknya, Claude Code milik developer B mengirim request test ke sandbox milik A.

1. **Diagnosis:** Aturan pribadi masuk ke file tim, sehingga ikut terbawa ke semua orang.
2. **Pindahkan ke CLAUDE.local.md:** A menulis URL sandbox-nya di `CLAUDE.local.md`, dan B menulis miliknya sendiri di file yang sama di komputernya.
3. **Cegah terulang:** Tambahkan `CLAUDE.local.md` ke `.gitignore`. Di CLAUDE.md project cukup ditulis aturan umum: "Gunakan sandbox milikmu sendiri untuk test API."

### Contoh 2: CLAUDE.md monorepo yang terlalu panjang

Sebuah monorepo punya CLAUDE.md 600 baris, dan standar test yang sama disalin di tiga tempat.

1. **Pisahkan per topik:** Pindahkan standar kode ke `standards/coding-style.md` dan standar test ke `standards/testing.md`.
2. **Impor dari CLAUDE.md:** Tulis `Standar kode ada di @./standards/coding-style.md` dan `Standar test ada di @./standards/testing.md`. Tidak ada lagi duplikasi.
3. **Sadari batasnya:** Isi kedua file itu tetap dimuat di setiap sesi. Kalau standar test hanya relevan saat mengedit file test, lebih hemat memakai aturan per path.

```markdown
# CLAUDE.md (root project)

Gambaran project ada di @README.md.
Standar kode ada di @./standards/coding-style.md
Standar test ada di @./standards/testing.md
```

## Kuis

### Soal 1
URL sandbox pribadimu hanya berlaku untuk project ini. Di mana ditulis?

- [ ] CLAUDE.md project yang di-commit, di bagian "Catatan pribadi"
  > Salah. Rekan setim jadi ikut memakai sandbox milikmu.
- [ ] `~/.claude/CLAUDE.md`, dengan catatan khusus untuk path project ini
  > Salah. File ini berlaku di semua project-mu, padahal sandbox-nya hanya untuk project ini.
- [x] `CLAUDE.local.md`, yang dimasukkan ke `.gitignore`
  > Benar. Pribadi dan khusus project ini.
- [ ] `.mcp.json`
  > Salah. File ini untuk konfigurasi server MCP.

### Soal 2
Path relatif di `@./standards/testing.md` dihitung dari mana?

- [x] Dari lokasi file yang berisi impor itu
  > Benar. Impor dihitung relatif terhadap file yang mengimpor.
- [ ] Dari folder home pengguna
  > Salah. Folder home tidak dipakai sebagai acuan.
- [ ] Dari folder tempat terminal dibuka
  > Salah. Acuannya adalah file yang mengimpor.
- [ ] Dari root disk
  > Salah. Itu path absolut, bukan relatif.

### Soal 3
Apakah `@import` mengurangi jumlah konteks yang dimuat?

- [ ] Ya, file yang diimpor hanya dimuat saat Claude membutuhkannya, mirip rules per path
  > Salah. Itu perilaku aturan per path.
- [ ] Ya, isinya diringkas otomatis
  > Salah. Tidak ada peringkasan otomatis.
- [ ] Ya, impor hanya memuat judul file
  > Salah. Seluruh isi file dimuat.
- [x] Tidak, file yang diimpor tetap dimuat saat sesi dimulai
  > Benar. Untuk menghemat konteks, pakai aturan yang dimuat sesuai path.

### Soal 4
Kenapa `CLAUDE.local.md` sebaiknya ditambahkan ke `.gitignore`?

- [ ] Supaya Claude Code tidak membacanya kecuali diminta secara eksplisit
  > Salah. Claude Code tetap membacanya. `.gitignore` hanya mencegah file itu di-commit.
- [ ] Karena file itu berisi secret
  > Salah. Secret tetap tidak boleh ditulis di sana. Alasannya adalah sifat pribadinya.
- [x] Supaya instruksi pribadi tidak ikut ter-commit ke repository tim
  > Benar. Setiap orang punya versinya sendiri.
- [ ] Supaya file itu tidak terlalu besar dan tidak memenuhi konteks setiap sesi
  > Salah. Ini tidak berhubungan dengan ukuran.

### Soal 5
Bagaimana dengan `@README.md` yang ditulis di dalam code block di CLAUDE.md?

- [ ] Diimpor dua kali
  > Salah. Ia justru tidak diimpor.
- [x] Diabaikan, tidak diimpor
  > Benar. Impor di dalam backtick atau code block diabaikan.
- [ ] Menyebabkan error saat sesi dimulai
  > Salah. Ini tidak menyebabkan error.
- [ ] Diimpor hanya saat menjalankan `/memory`
  > Salah. `/memory` membuka file memori untuk diedit.

## Let's Keep Learning

Sekarang peta penempatanmu lengkap: tim, pribadi di semua project, dan pribadi di project ini. Berikutnya, topik .claude/rules/ per path membahas cara memuat aturan hanya saat relevan, supaya konteks tetap hemat.
