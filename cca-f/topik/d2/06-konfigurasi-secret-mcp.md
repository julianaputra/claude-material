---
id: d2-5
related: [d2-4, d3-0]
---

# Konfigurasi & secret MCP

## Why This Matters

Di topik MCP: tools, resources, prompts, kamu belajar apa yang disediakan server MCP. Sekarang: bagaimana server itu dipasang? Di Claude Code (alat coding berbasis terminal dari Anthropic, yang dibahas lengkap di tahap berikutnya), server MCP didaftarkan di file konfigurasi. Ada dua pertanyaan yang sering diuji: konfigurasi untuk seluruh tim disimpan di mana, dan bagaimana memasukkan token akses tanpa membocorkannya ke repository.

## Core Concepts

### Dua lingkup konfigurasi

Server MCP bisa dikonfigurasi untuk satu project (dipakai bersama tim) atau untuk satu pengguna (pribadi).

- **`.mcp.json` di root project:** lingkup project, di-commit ke version control, dan berlaku untuk semua kontributor. Pilihan untuk server yang dipakai seluruh tim
- **`~/.claude.json` di folder home:** lingkup pengguna, tidak di-commit, dan hanya berlaku untuk dirimu. Pilihan untuk eksperimen dan server pribadi
- Kalau soal berkata "seluruh tim butuh server yang sama", jawabannya konfigurasi project

### Secret lewat ekspansi variabel environment

**Secret** adalah data rahasia seperti token API. Secret tidak pernah ditulis mentah di file yang di-commit.

- Tulis `"${GITHUB_TOKEN}"` di konfigurasi. Nilainya diambil dari **variabel environment** di komputer setiap pengguna saat server dijalankan
- File `.mcp.json` jadi aman di-commit, karena isinya hanya nama variabel, bukan token
- Setiap anggota tim mengatur token miliknya sendiri di environment-nya

### Isi entri server

Setiap server di `mcpServers` menjelaskan cara menjalankannya.

- `command` dan `args`: perintah untuk menjalankan server, misalnya `npx` dengan nama package-nya
- `env`: variabel environment untuk server, tempat secret dimasukkan lewat `${...}`
- Beberapa server (misalnya GitHub dan Jira) bisa didaftarkan di file yang sama

## Jebakan Ujian

Token asli ditulis langsung di `.mcp.json` yang di-commit. Token itu bocor ke semua orang yang punya akses ke repository, termasuk riwayat git-nya. Jawaban yang benar adalah ekspansi `${ENV_VAR}`. Jebakan kedua: menaruh server yang dibutuhkan seluruh tim di `~/.claude.json`, yang hanya berlaku untuk satu orang.

## Worked Examples

Contoh pertama menyiapkan server GitHub untuk tim. Contoh kedua memperbaiki konfigurasi yang bocor.

### Contoh 1: Server GitHub untuk seluruh tim

Tim beranggotakan delapan developer ingin semua orang bisa memakai server MCP GitHub di project mereka.

1. **Pilih lingkup:** Karena seluruh tim membutuhkannya, buat `.mcp.json` di root project dan commit ke repository.
2. **Masukkan secret dengan aman:** Di bagian `env`, tulis `"GITHUB_TOKEN": "${GITHUB_TOKEN}"`, bukan token aslinya.
3. **Setiap anggota mengatur tokennya:** Setiap developer menyimpan token GitHub miliknya di variabel environment. Konfigurasinya sama untuk semua orang, tapi tokennya tetap pribadi.

```json
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": { "GITHUB_TOKEN": "${GITHUB_TOKEN}" }
    }
  }
}
```

### Contoh 2: Token yang terlanjur di-commit

Seorang developer menulis `"JIRA_TOKEN": "atl_9f3k..."` langsung di `.mcp.json` lalu meng-commit-nya.

1. **Sadari dampaknya:** Siapa pun yang punya akses ke repository, termasuk riwayat git-nya, bisa melihat token itu. Menghapusnya di commit berikutnya tidak menghapusnya dari riwayat.
2. **Ganti dengan ekspansi:** Ubah nilainya menjadi `"${JIRA_TOKEN}"`, dan setiap orang mengatur token miliknya di environment.
3. **Anggap token itu sudah bocor:** Cabut token lama dan buat token baru. Ini langkah keamanan umum, bukan fitur MCP, tapi tidak boleh dilewatkan.

## Kuis

### Soal 1
Seluruh tim membutuhkan server MCP yang sama. Di mana konfigurasinya sebaiknya disimpan?

- [ ] `~/.claude.json` milik setiap anggota, diatur manual satu per satu
  > Salah. Konfigurasi pengguna tidak dibagikan dan mudah tidak seragam.
- [x] `.mcp.json` di root project, di-commit ke repository
  > Benar. Konfigurasi project berlaku untuk semua kontributor.
- [ ] Di system prompt setiap agent yang memakai server itu
  > Salah. System prompt bukan tempat konfigurasi server.
- [ ] Di file README project
  > Salah. README tidak dibaca sebagai konfigurasi.

### Soal 2
Bagaimana cara benar memasukkan token API ke `.mcp.json`?

- [ ] Menulis token aslinya langsung di file
  > Salah. Token bocor ke semua orang yang bisa membaca repository.
- [ ] Menulis token dalam bentuk base64, sehingga tidak bisa dibaca langsung oleh orang yang membuka file
  > Salah. Base64 mudah dibalik, jadi tokennya tetap bocor.
- [ ] Menyimpan token di komentar JSON
  > Salah. Komentar tetap ikut ter-commit.
- [x] Menulis `"${NAMA_VARIABEL}"`, sehingga nilainya diambil dari variabel environment
  > Benar. File-nya aman di-commit.

### Soal 3
Untuk apa `~/.claude.json` dipakai?

- [x] Konfigurasi pribadi, misalnya eksperimen dengan server baru
  > Benar. Lingkup pengguna dan tidak di-commit.
- [ ] Menyimpan riwayat percakapan
  > Salah. Ini bukan file riwayat.
- [ ] Konfigurasi server yang wajib dipakai seluruh anggota tim di project
  > Salah. Untuk tim, pakai `.mcp.json` project.
- [ ] Menyimpan token tim secara terpusat supaya bisa dipakai bersama
  > Salah. Token tetap sebaiknya ada di variabel environment.

### Soal 4
Token Jira terlanjur di-commit ke repository. Apa langkah yang tepat?

- [x] Mengganti nilainya dengan `${JIRA_TOKEN}`, lalu mencabut token lama dan membuat token baru
  > Benar. Token yang sudah masuk riwayat git harus dianggap bocor.
- [ ] Menghapus baris token di commit berikutnya, dan masalahnya selesai karena token tidak ada lagi di file
  > Salah. Token masih ada di riwayat git.
- [ ] Mengubah repository menjadi private, sehingga token hanya terlihat oleh anggota tim yang berwenang
  > Salah. Orang yang sudah punya akses masih bisa melihatnya, dan tokennya tetap harus diganti.
- [ ] Memindahkan file ke `~/.claude.json` milik developer itu saja
  > Salah. Tokennya tetap sudah bocor, dan tim kehilangan konfigurasi bersama.

### Soal 5
Bagian mana di entri server yang menjadi tempat secret dimasukkan?

- [ ] `command`
  > Salah. `command` berisi perintah untuk menjalankan server.
- [ ] `args`
  > Salah. `args` berisi argumen perintah.
- [x] `env`
  > Benar. Di sinilah variabel environment, termasuk `${...}`, diberikan ke server.
- [ ] `name`
  > Salah. Ini bukan tempat secret.

## Let's Keep Learning

Dua aturan: konfigurasi tim di `.mcp.json` project, dan secret lewat `${ENV_VAR}`. Tahap berikutnya membahas Claude Code, dimulai dari topik Built-in tools.
