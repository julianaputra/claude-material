# Claude Certified Architect – Foundations (CCA-F)

Persiapan ujian **Claude Certified Architect – Foundations**. Kode resminya **CCAR-F**, tapi lebih dikenal sebagai CCA-F. Ujian ini menguji penilaian arsitektur saat membangun sistem produksi dengan Claude API, Claude Agent SDK, Claude Code, dan Model Context Protocol (MCP).

**Mind map interaktif:** buka [`mindmap.html`](mindmap.html) di browser, atau versi online di <https://claude.ai/artifact/PEN4LE9SV2kSVUgj7ESLWL>. Isinya 49 topik (46 topik domain dan skenario, ditambah 3 topik dasar di cabang "Mulai di sini"). Belajarlah mengikuti **jalur belajar** di panel "Ringkasan & cara pakai": topik diurutkan berdasarkan prasyarat, jadi setiap topik hanya memakai istilah yang sudah dijelaskan sebelumnya.

## Materi per topik

Materi lengkap ke-49 topik sudah ditulis sebagai file markdown di [`topik/`](topik/), satu file per topik, dikelompokkan per domain (`topik/d1/01-agentic-loop.md`, ...). Setiap topik punya kuis 5 soal. Setiap file punya struktur yang sama:

- frontmatter `id` (id topik di peta, misalnya `d1-0`) dan `related` (1–2 topik terkait)
- `# Judul` (harus sama persis dengan judul topik `t` di [`peta.js`](peta.js))
- `## Why This Matters`
- `## Core Concepts`: 2–3 konsep, masing-masing `### Nama konsep`, paragraf definisi, lalu 2–4 poin `-`
- `## Jebakan Ujian` (di topik skenario `sc/`, bagian ini ditampilkan sebagai "Yang biasanya diuji")
- `## Worked Examples`: paragraf pengantar, lalu tepat 2 contoh `### Contoh N: Judul`, masing-masing dengan tepat 3 langkah `1. **Judul langkah:** isi`
- `## Kuis`: tepat 5 soal `### Soal N`. Tiap soal punya pertanyaan dan 4 opsi `- [ ]` / `- [x]` dengan tepat satu jawaban benar. Setiap opsi diikuti penjelasan berawalan `  > `. Supaya jawaban tidak bisa ditebak dari bentuknya, build juga memeriksa tiga hal: di setiap topik, jawaban benar paling banyak 2 kali jadi opsi terpanjang; di seluruh kuis, setiap posisi A–D dipakai 20–30% dari jumlah soal; dan peringkat panjang jawaban benar tersebar, yaitu minimal 15% soal jawabannya opsi terpanjang dan tidak ada satu peringkat yang melebihi 40%.
- `## Let's Keep Learning`

Setelah menambah atau mengedit file markdown, jalankan perintah ini dari root repo:

```bash
node scripts/build-topics.mjs cca-f
```

Script ini memeriksa struktur setiap file, lalu menggabungkan semuanya ke `topik.js`, file yang dibaca peta. Kalau ada yang salah, script menyebut nama file dan masalahnya, dan `topik.js` tidak diubah. Jangan mengedit `topik.js` secara manual. Kalau `topik.js` tidak ada, peta tetap jalan dengan ringkasan singkat bawaan. Judul (`#`) di dalam code block tidak dianggap bagian baru, jadi contoh markdown aman ditulis di dalam kode.

## Format ujian

| | |
|---|---|
| Jumlah soal | 60 soal pilihan ganda dan multi-respons |
| Durasi | 120 menit |
| Skor lulus | 720 pada skala 100–1000 |
| Struktur | 4 dari 6 skenario, dipilih acak |
| Pelaksanaan | Pearson VUE, di test center atau online proctored. Tanpa Claude, dokumentasi, atau browser |
| Biaya | $125 per percobaan |
| Bahasa | Inggris atau Jepang |
| Masa berlaku | 12 bulan |
| Pendaftaran | Lewat Anthropic Partner Academy. Butuh email perusahaan anggota Claude Partner Network |

## Domain ujian

| # | Domain | Bobot | ±Soal |
|---|---|---|---|
| 1 | Agentic Architecture & Orchestration | 27% | 16 |
| 2 | Tool Design & MCP Integration | 18% | 11 |
| 3 | Claude Code Configuration & Workflows | 20% | 12 |
| 4 | Prompt Engineering & Structured Output | 20% | 12 |
| 5 | Context Management & Reliability | 15% | 9 |

## Enam skenario

1. **Customer Support Resolution Agent**: eskalasi, gerbang sebelum refund, error tool terstruktur
2. **Code Generation with Claude Code**: hirarki CLAUDE.md, rules, skills, Plan Mode
3. **Multi-Agent Research System**: hub-and-spoke, subagent paralel, provenance
4. **Developer Productivity with Claude**: built-in tools, konfigurasi MCP, pembatasan tool
5. **Claude Code for Continuous Integration**: mode headless `-p`, hooks, review independen
6. **Structured Data Extraction**: desain skema, validasi dan retry, Batch API

## Aturan emas

> **Penegakan terprogram mengalahkan instruksi di prompt.**
> Kalau sebuah perilaku harus *selalu* terjadi, jawabannya adalah mekanisme seperti hook, gerbang di kode, validasi skema, atau hard stop. Menambahkan instruksi ke system prompt bukan jawabannya.

## Rencana belajar (untuk pemula)

1. **Strategi ujian**: aturan emas, 5 model mental, dan 7 anti-pattern
2. **Domain 1**: agentic loop, `stop_reason`, hub-and-spoke
3. **Domain 2**: deskripsi tool, `tool_choice`, error terstruktur, MCP
4. **Domain 4**: kriteria eksplisit, few-shot, skema, Batch API
5. **Domain 3**: CLAUDE.md, hooks, skills, CI. Paling efektif sambil praktik langsung
6. **Domain 5**: lost-in-the-middle, eskalasi, crash recovery
7. **Skenario**: latihan soal yang menggabungkan semua domain

Praktik yang disarankan: membangun agent dengan loop tool sungguhan, satu MCP server, setup Claude Code (CLAUDE.md, satu hook, satu skill), dan satu perintah headless untuk CI.

## Progres

- [x] Mind map semua domain
- [ ] Catatan per domain
- [ ] Latihan soal per domain
- [ ] Proyek praktik
- [ ] Baca exam guide resmi dan kerjakan contoh soalnya
- [ ] Daftar ujian

## Sumber

**Resmi (Anthropic)**
- [Halaman ujian di Partner Academy](https://anthropic-partners.skilljar.com/claude-certified-architect-foundations-certification): exam guide PDF dan pendaftaran
- [Kursus persiapan resmi](https://anthropic-partners.skilljar.com/page/claude-certified-architect-foundations-prep-courses)
- [Minta akses kursus](https://anthropic.skilljar.com/claude-certified-architect-foundations-access-request)
- [Dokumentasi Claude Developer Platform](https://platform.claude.com/docs) dan [Claude Code](https://code.claude.com/docs)
- Kursus Anthropic Academy: [Claude Code in Action](https://anthropic.skilljar.com/claude-code-in-action), [Introduction to MCP](https://anthropic.skilljar.com/introduction-to-model-context-protocol), [Building with the Claude API](https://anthropic.skilljar.com/claude-with-the-anthropic-api)

**Komunitas**
- [preporato/claude-certification-guide](https://github.com/preporato/claude-certification-guide/blob/main/cca-f/guide.md): panduan lengkap dan 30 latihan soal
- [paullarionov/claude-certified-architect](https://github.com/paullarionov/claude-certified-architect): panduan dalam banyak bahasa, plus latihan soal dan deck Anki

---

*Ringkasan tidak resmi, disusun dari sumber di atas (keadaan per November 2026). Detail ujian bisa berubah; selalu cek exam guide resmi.*
