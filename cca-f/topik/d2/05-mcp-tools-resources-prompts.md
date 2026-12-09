---
id: d2-4
related: [ds-1, d2-5]
---

# MCP: tools, resources, prompts

## Why This Matters

Sejauh ini, setiap tool kamu definisikan sendiri di parameter `tools` dan kamu jalankan sendiri di kodemu. Bayangkan setiap tim harus menulis ulang integrasi GitHub, Jira, atau database untuk setiap aplikasi. **MCP (Model Context Protocol)** adalah protokol terbuka yang menstandarkan cara model menemukan dan memakai tool serta data dari luar. Satu integrasi bisa dipakai oleh banyak aplikasi. Ujian menguji tiga jenis kapabilitas MCP dan kapan masing-masing dipakai.

## Core Concepts

### Server dan client MCP

**Server MCP** adalah program yang menyediakan kapabilitas, misalnya akses ke GitHub. **Client MCP** adalah aplikasi yang memakainya, misalnya Claude Code (alat coding dari Anthropic, dibahas di tahap Claude Code) atau aplikasimu sendiri.

- Saat client terhubung ke server, semua tool-nya ditemukan secara otomatis
- Tool dari semua server yang terhubung tersedia sekaligus, jadi aturan jumlah tool per agent tetap berlaku
- Deskripsi tool MCP tetap menentukan cara Claude memakainya, sama seperti tool biasa
- Untuk integrasi umum (GitHub, Jira, Slack), pakai server yang sudah ada. Buat server sendiri hanya untuk alur kerja yang khas timmu

### Tiga jenis kapabilitas

Satu server MCP bisa menyediakan tiga jenis kapabilitas. Ujian mengharapkan kamu bisa membedakannya.

- **Tools:** **aksi** yang dipanggil Claude, dengan parameter dan hasil, misalnya `create_issue` atau `search_documents`
- **Resources:** **data** read-only yang bisa dijelajah dan dilampirkan, misalnya dokumentasi, skema database, atau daftar issue. Resource bukan aksi
- **Prompts:** **template prompt** siap pakai dari server, berisi keahlian domain yang sudah dikemas

### Memilih kapabilitas yang tepat

Soal biasanya menggambarkan kebutuhan lalu bertanya kapabilitas mana yang cocok. Jawabannya mengikuti sifat kebutuhannya.

- Butuh **melakukan** sesuatu (membuat, mengubah, menjalankan)? Pakai tool
- Butuh **membaca** konteks tanpa mengubah apa pun? Pakai resource. Keuntungannya, agent langsung mendapat "peta" data tanpa harus memanggil tool berkali-kali untuk menjelajah
- Butuh **instruksi yang dipakai ulang** dengan standar tim? Pakai prompt

## Jebakan Ujian

Memakai tool untuk sesuatu yang sebenarnya hanya data untuk dibaca, atau sebaliknya. Kuncinya: aksi → tool, data → resource, instruksi yang dipakai ulang → prompt.

## Worked Examples

Contoh pertama membaca kode server MCP yang menyediakan ketiga kapabilitas. Contoh kedua memilih kapabilitas untuk tiga kebutuhan.

### Contoh 1: Satu server, tiga kapabilitas

Tim support membangun server MCP `support-kb` untuk basis pengetahuan mereka, memakai gaya FastMCP dari SDK Python.

1. **Tool `search_tickets`:** Aksi pencarian tiket berdasarkan kata kunci dan status. Claude memanggilnya dengan parameter, lalu menerima hasilnya.
2. **Resource `kb://articles/{article_id}`:** Artikel basis pengetahuan yang bisa dijelajah dan dilampirkan oleh client. Ini data, bukan aksi.
3. **Prompt `triage_ticket`:** Template untuk menilai tingkat keparahan tiket dengan rubrik P1–P4 milik tim. Siapa pun yang memakai server ini mendapat cara triase yang sama.

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("support-kb")

@mcp.tool()
def search_tickets(query: str, status: str = "open") -> str:
    """Mencari tiket support berdasarkan kata kunci. Pakai status='closed' untuk tiket selesai."""
    return json.dumps(ticket_store.search(query, status))

@mcp.resource("kb://articles/{article_id}")
def get_article(article_id: str) -> str:
    """Artikel basis pengetahuan, bisa dijelajah client berdasarkan id."""
    return kb.fetch(article_id)

@mcp.prompt()
def triage_ticket(ticket_text: str) -> str:
    """Prompt triase dengan rubrik keparahan tim."""
    return f"Klasifikasikan keparahan dengan rubrik P1-P4...\n\nTiket:\n{ticket_text}"

mcp.run()
```

### Contoh 2: Memilih kapabilitas untuk tiga kebutuhan

Tim data ingin membuat server MCP untuk database analitik mereka. Ada tiga kebutuhan.

1. **Claude perlu tahu tabel dan kolom apa saja yang ada:** Ini data untuk dibaca. Jadikan skema database sebagai resource, sehingga Claude langsung punya peta tanpa memanggil tool berkali-kali.
2. **Claude perlu menjalankan query SQL:** Ini aksi yang menghasilkan data baru. Jadikan tool `run_query`.
3. **Analis ingin cara standar membuat laporan mingguan:** Ini instruksi yang dipakai ulang. Jadikan prompt `weekly_report` berisi format dan metrik yang disepakati tim.

## Kuis

### Soal 1
Apa itu MCP?

- [ ] Model Claude khusus untuk coding
  > Salah. MCP adalah protokol, bukan model.
- [x] Protokol terbuka yang menstandarkan cara model menemukan dan memakai tool serta data dari luar
  > Benar. Satu integrasi bisa dipakai oleh banyak aplikasi.
- [ ] Format file konfigurasi untuk menyimpan system prompt dan aturan agent di satu tempat supaya bisa dipakai ulang
  > Salah. MCP bukan format prompt.
- [ ] Fitur Batch API untuk memproses banyak tool sekaligus
  > Salah. MCP tidak berhubungan dengan Batch API.

### Soal 2
Claude perlu membaca skema database untuk memahami tabel yang ada. Kapabilitas MCP apa yang paling cocok?

- [ ] Tool
  > Salah. Membaca skema bukan aksi.
- [ ] Prompt
  > Salah. Skema adalah data, bukan template instruksi.
- [x] Resource
  > Benar. Resource adalah data read-only yang bisa dijelajah.
- [ ] Tidak perlu MCP, cukup ditebak oleh Claude
  > Salah. Menebak skema bisa menghasilkan query yang salah.

### Soal 3
Agent perlu membuat issue baru di GitHub. Kapabilitas apa yang dipakai?

- [x] Tool, karena membuat issue adalah aksi
  > Benar. Aksi → tool.
- [ ] Resource, karena issue adalah data yang disimpan di tracker
  > Salah. Membuat issue adalah aksi, bukan membaca data.
- [ ] Prompt, karena membuat issue butuh template instruksi
  > Salah. Prompt adalah template, bukan cara menjalankan aksi.
- [ ] Ketiganya sekaligus
  > Salah. Satu kebutuhan aksi cukup dengan tool.

### Soal 4
Tim ingin semua anggotanya memakai cara triase tiket yang sama, dengan rubrik keparahan tim. Kapabilitas apa yang paling cocok?

- [ ] Tool `triage`
  > Salah. Triase di sini adalah instruksi standar, bukan aksi pada sistem.
- [ ] Resource berisi daftar tiket beserta label prioritasnya
  > Salah. Daftar tiket tidak membawa cara triase.
- [ ] Menulis rubriknya di setiap system prompt secara manual
  > Salah. Ini mudah tidak seragam antar anggota tim.
- [x] Prompt dari server MCP yang berisi rubrik tim
  > Benar. Instruksi yang dipakai ulang → prompt.

### Soal 5
Apa keuntungan menyediakan data sebagai resource dibanding tool pencarian?

- [ ] Resource bisa mengubah data
  > Salah. Resource bersifat read-only.
- [ ] Resource selalu lebih murah dari tool, karena isinya tidak dihitung sebagai token input
  > Salah. Ini bukan soal harga.
- [x] Agent langsung mendapat "peta" data tanpa harus memanggil tool berkali-kali untuk menjelajah
  > Benar. Ini mengurangi panggilan tool yang hanya untuk mencari tahu data apa saja yang ada.
- [ ] Resource tidak perlu deskripsi
  > Salah. Deskripsi tetap membantu.

## Let's Keep Learning

Ingat tiga kata: aksi, data, instruksi, untuk tool, resource, dan prompt. Berikutnya, topik Konfigurasi & secret MCP membahas cara memasang server MCP untuk tim tanpa membocorkan token.
