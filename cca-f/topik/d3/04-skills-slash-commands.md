---
id: d3-3
related: [d1-4, d3-0]
---

# Skills & slash commands

## Why This Matters

CLAUDE.md dan rules berisi aturan yang dimuat otomatis. Tapi ada juga alur kerja yang hanya kamu butuhkan sesekali, misalnya review keamanan atau pembuatan test. Menulis ulang prompt panjang setiap kali itu melelahkan dan hasilnya tidak seragam. **Skill** adalah alur kerja siap pakai yang dipanggil dengan perintah `/nama` (disebut **slash command**). Ujian menguji field konfigurasinya, terutama cara mengisolasi output dan membatasi tool.

## Core Concepts

### Skill dan slash command

Skill adalah ekstensi berbasis prompt yang bisa dipakai ulang. Isinya ditulis di `SKILL.md` dengan frontmatter YAML, lalu dipanggil dengan `/nama-skill`.

- **Lokasi project:** `.claude/skills/<nama>/SKILL.md`, di-commit dan tersedia untuk semua orang yang clone repository
- **Lokasi pribadi:** `~/.claude/skills/<nama>/SKILL.md`, hanya untuk dirimu
- Format lama `.claude/commands/<nama>.md` masih didukung, dan sekarang sudah disatukan dengan skills. Keduanya membuat perintah `/nama`

### Field frontmatter yang sering diuji

Tiga field ini mengatur cara skill berjalan.

- **`context: fork`:** skill dijalankan di subagent terisolasi, sehingga output panjangnya tidak memenuhi percakapan utama. Percakapan utama hanya menerima hasil akhirnya
- **`allowed-tools`:** membatasi tool yang boleh dipakai skill (prinsip hak minimum). Skill review yang hanya boleh `Read`, `Grep`, dan `Glob` tidak bisa mengubah atau menghapus file
- **`argument-hint`:** petunjuk argumen yang ditampilkan saat skill dipanggil tanpa parameter, misalnya "path file atau folder"

### Skill atau CLAUDE.md

Keduanya sama-sama berisi instruksi, tapi waktu pemakaiannya berbeda.

- **CLAUDE.md:** standar umum yang **selalu** dimuat, misalnya perintah test dan gaya kode
- **Skill:** tugas spesifik yang dipanggil **saat dibutuhkan**, misalnya review keamanan atau analisis dependensi
- Untuk variasi pribadi dari skill tim, buat skill pribadi dengan nama berbeda supaya tidak mengganggu rekan setim

## Jebakan Ujian

Skill tanpa pembatasan tool, sehingga skill review bisa mengubah atau menghapus file. Jawaban yang benar memakai `allowed-tools` untuk hak minimum. Jebakan kedua: skill dengan output sangat panjang yang memenuhi percakapan utama, padahal `context: fork` bisa mengisolasinya.

## Worked Examples

Contoh pertama membuat skill review keamanan untuk tim. Contoh kedua memilih antara skill dan CLAUDE.md.

### Contoh 1: Skill /review-security

Tim ingin cara standar untuk review keamanan. Saat dijalankan langsung di percakapan, review itu menghasilkan ratusan baris output yang membuat percakapan utama penuh.

1. **Buat skill project:** `.claude/skills/review-security/SKILL.md`, lalu commit supaya seluruh tim bisa memanggil `/review-security`.
2. **Isolasi dan batasi:** Tambahkan `context: fork` supaya review berjalan di subagent dan hanya ringkasannya yang kembali. Tambahkan `allowed-tools: [Read, Grep, Glob]` supaya skill ini hanya bisa membaca.
3. **Beri petunjuk argumen:** `argument-hint: "path file atau folder"`. Pengguna langsung tahu apa yang harus diberikan.

```yaml
---
name: review-security
description: Review kode yang berfokus pada keamanan
context: fork
allowed-tools: [Read, Grep, Glob]
argument-hint: "path file atau folder"
---

Periksa SQL injection, XSS, CSRF, dan authentication bypass.
Untuk setiap temuan tulis: lokasi, masalah, severity, saran perbaikan.
```

### Contoh 2: Skill atau CLAUDE.md?

Ada dua kebutuhan: (a) "Selalu gunakan TypeScript strict mode" dan (b) "Buat laporan analisis dependensi lengkap", yang hanya dibutuhkan saat audit bulanan.

1. **Kebutuhan (a):** Ini standar yang berlaku di setiap pekerjaan. Taruh di CLAUDE.md project, supaya selalu dimuat.
2. **Kebutuhan (b):** Ini tugas spesifik yang jarang dipakai. Jadikan skill `/analyze-deps`, supaya instruksinya tidak memenuhi konteks setiap hari.
3. **Atur skill (b):** Laporan dependensi bisa panjang, jadi pakai `context: fork`. Skill ini hanya perlu membaca, jadi pakai `allowed-tools: [Read, Grep, Glob]`.

## Kuis

### Soal 1
Apa fungsi `context: fork` di frontmatter skill?

- [ ] Menyalin skill ke semua anggota tim
  > Salah. Pembagian ke tim terjadi lewat commit, bukan lewat field ini.
- [x] Menjalankan skill di subagent terisolasi, sehingga output panjangnya tidak memenuhi percakapan
  > Benar. Percakapan utama hanya menerima hasil akhirnya.
- [ ] Membuat cabang git baru
  > Salah. Ini tidak berhubungan dengan git.
- [ ] Menjalankan skill dua kali secara paralel, lalu memilih hasil yang paling lengkap dan menampilkannya di percakapan
  > Salah. Field ini tidak menggandakan eksekusi.

### Soal 2
Skill review hanya boleh membaca kode, bukan mengubahnya. Bagaimana menegakkannya?

- [ ] Menulis "jangan ubah file" di deskripsi skill
  > Salah. Instruksi tidak menjamin.
- [ ] Memakai `context: fork`
  > Salah. Fork mengisolasi output, tapi tidak membatasi tool.
- [x] `allowed-tools: [Read, Grep, Glob]`
  > Benar. Skill tidak punya akses ke tool yang bisa mengubah file.
- [ ] `argument-hint: "read only, jangan ubah file"`
  > Salah. Ini hanya petunjuk untuk pengguna.

### Soal 3
Di mana skill disimpan supaya seluruh tim bisa memakainya?

- [ ] `~/.claude/skills/`
  > Salah. Lokasi ini pribadi.
- [ ] `CLAUDE.local.md`
  > Salah. File ini untuk instruksi pribadi.
- [ ] `.mcp.json`
  > Salah. File ini untuk server MCP.
- [x] `.claude/skills/` di project, di-commit
  > Benar. Semua orang yang clone repository mendapatkannya.

### Soal 4
Kapan sebuah instruksi lebih cocok dijadikan skill daripada ditulis di CLAUDE.md?

- [x] Saat instruksi itu untuk tugas spesifik yang hanya dipanggil sesekali
  > Benar. Skill dipanggil sesuai kebutuhan, jadi tidak memenuhi konteks setiap hari.
- [ ] Saat instruksi itu harus berlaku di setiap pekerjaan dan setiap sesi di project
  > Salah. Itu tempatnya CLAUDE.md.
- [ ] Saat instruksi itu berisi secret
  > Salah. Secret tidak boleh ada di skill maupun CLAUDE.md.
- [ ] Saat instruksi itu hanya satu kalimat
  > Salah. Panjang instruksi tidak menentukan tempatnya.

### Soal 5
Apa fungsi `argument-hint`?

- [ ] Membatasi argumen yang boleh diberikan ke skill, dan menolak argumen lain
  > Salah. Ini hanya petunjuk, bukan validasi.
- [x] Menampilkan petunjuk argumen saat skill dipanggil tanpa parameter
  > Benar. Pengguna langsung tahu apa yang harus diberikan.
- [ ] Mengisi argumen secara otomatis
  > Salah. Pengguna tetap memberikan argumennya sendiri.
- [ ] Menentukan model dan jumlah token yang dipakai skill saat dipanggil
  > Salah. Ini tidak berhubungan dengan model.

## Let's Keep Learning

Ingat dua field utama: `context: fork` untuk isolasi, dan `allowed-tools` untuk hak minimum. Berikutnya, topik Hooks membahas cara menjamin sebuah perilaku di Claude Code, bukan sekadar menyarankannya.
