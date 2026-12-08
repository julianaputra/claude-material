# Claude Certified Architect – Foundations (CCA-F)

Persiapan ujian **Claude Certified Architect – Foundations**. Kode resminya **CCAR-F**, tapi lebih dikenal sebagai CCA-F. Ujian ini menguji penilaian arsitektur saat membangun sistem produksi dengan Claude API, Claude Agent SDK, Claude Code, dan Model Context Protocol (MCP).

**Mind map interaktif:** buka [`mindmap.html`](mindmap.html) di browser, atau versi online di <https://claude.ai/artifact/PEN4LE9SV2kSVUgj7ESLWL>. Isinya 51 topik dengan penjelasan, jebakan ujian, dan contoh kode.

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
