// Konten Peta Belajar CCA-F. Tampilan dan perilaku peta ada di ../shared/mindmap.js dan ../shared/mindmap.css.
// Format lengkap file ini dijelaskan di README.md di root repo (bagian "Menambah konten").
// Teks boleh memakai `kode`, **tebal**, [tautan](https://...), dan [[id]] untuk tombol ke cabang/topik lain.
window.PETA = {
code: 'CCA-F',
title: 'Peta Belajar CCA-F',
subtitle: 'catatan belajar menuju ujian sertifikasi.',
lede: 'Claude Certified Architect – Foundations (kode resmi CCAR-F).',
facts: [['60', 'soal'], ['120', 'menit'], ['720', 'skor lulus (skala 100–1000)'], ['$125', 'per percobaan'], ['4 dari 6', 'skenario, acak']],
footer: 'Ringkasan tidak resmi, disusun dari [panduan Preporato](https://github.com/preporato/claude-certification-guide/blob/main/cca-f/guide.md) dan [panduan paullarionov](https://github.com/paullarionov/claude-certified-architect) (keadaan per November 2026). Acuan utama tetap [exam guide resmi Anthropic](https://anthropic-partners.skilljar.com/claude-certified-architect-foundations-certification).',
// awalan kunci localStorage (progres dan tema). Jangan diganti, nanti progres lama hilang.
storageKey: 'ccaf',
searchExamples: ['hooks', 'subagent', 'stop_reason'],
// cabang yang tertutup saat peta pertama kali dibuka (id cabang, atau p1, p2, ... untuk tahap jalur belajar)
closed: ['d1', 'd2', 'd3', 'd4', 'd5', 'sc', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'],

// Panel "Ringkasan ujian". Setiap bagian boleh berisi h, box {h, t}, p, path (daftar tahap jalur belajar), ul, ol, links [[teks, url]].
overview: {
  kv: [
    ['Kode', 'CCAR-F (dikenal sebagai CCA-F)'], ['Soal', '60, pilihan ganda dan multi-respons'], ['Waktu', '120 menit'],
    ['Lulus', '720 pada skala 100–1000'], ['Format', '4 dari 6 skenario, dipilih acak'],
    ['Tempat', 'Pearson VUE, test center atau online; tanpa Claude, dokumen, atau browser'], ['Biaya', '$125 per percobaan'],
    ['Bahasa', 'Inggris atau Jepang'], ['Berlaku', '12 bulan'],
  ],
  sections: [
    { box: { h: 'Aturan emas', t: 'Penegakan terprogram mengalahkan instruksi di prompt. Kalau sebuah perilaku HARUS SELALU terjadi, jawabannya mekanisme (hook, gerbang di kode, validasi skema, retry, hard stop), bukan “tambahkan ke system prompt”.' } },
    { h: 'Jalur belajar', p: 'Peta dikelompokkan per domain ujian, tapi belajarlah mengikuti jalur ini: setiap topik hanya memakai istilah yang sudah dijelaskan sebelumnya. Tombol “berikutnya” di setiap topik mengikuti urutan ini.', path: true },
    { h: 'Menilai pilihan jawaban', ul: [
      'Bisakah gagal diam-diam? Pilih penegakan terprogram',
      'Apakah subagent butuh semua konteks ini? Pilih konteks minimum',
      'Kalau gagal jam 3 pagi, bisakah pulih? Pilih error terstruktur, hasil parsial, checkpoint',
      'Apakah info penting terkubur di tengah? Pilih pass terfokus',
      'Apakah mengandalkan penilaian diri Claude? Pilih validasi eksternal dan ambang deterministik',
    ] },
    { p: 'Jebakan spesifik tiap topik ada di kotak merah muda pada topik itu.' },
    { h: 'Strategi hari-H', ul: [
      '60 soal dalam 120 menit: rata-rata 2 menit per soal, sekitar 25 menit per skenario, sisakan 15 menit untuk soal yang ditandai',
      'Cek berapa jawaban yang diminta sebelum membaca opsi',
      'Tanya dulu: domain apa, diminta pendekatan benar atau anti-pattern, dan apakah aturan emas berlaku',
      'Ganti jawaban hanya kalau yakin salah',
    ] },
    { h: 'Sumber resmi', links: [
      ['Halaman ujian di Partner Academy', 'https://anthropic-partners.skilljar.com/claude-certified-architect-foundations-certification'],
      ['Minta akses kursus', 'https://anthropic.skilljar.com/claude-certified-architect-foundations-access-request'],
      ['Kursus persiapan resmi', 'https://anthropic-partners.skilljar.com/page/claude-certified-architect-foundations-prep-courses'],
      ['Dokumentasi Claude Developer Platform', 'https://platform.claude.com/docs'],
      ['Dokumentasi Claude Code', 'https://code.claude.com/docs'],
      ['Kursus: Claude Code in Action', 'https://anthropic.skilljar.com/claude-code-in-action'],
      ['Kursus: Introduction to MCP', 'https://anthropic.skilljar.com/introduction-to-model-context-protocol'],
      ['Kursus: Building with the Claude API', 'https://anthropic.skilljar.com/claude-with-the-anthropic-api'],
    ] },
  ],
},

// Jalur belajar: urutan topik berdasarkan prasyarat, bukan per domain.
// Setiap topik peta harus muncul tepat satu kali (diperiksa oleh scripts/build-topics.mjs).
path: [
  ['Dasar', ['ds-0', 'd1-8', 'ds-1', 'ds-2']],
  ['Agentic loop', ['d1-0', 'd1-1', 'd1-2']],
  ['Desain tool', ['d2-0', 'd2-1', 'd2-2', 'd2-3', 'd1-9']],
  ['Prompt & output terstruktur', ['d4-0', 'd4-1', 'd4-2', 'd4-3', 'd4-4', 'd4-5', 'd4-6', 'd4-7']],
  ['Multi-agent', ['d1-3', 'd1-4', 'd1-5', 'd1-6', 'd1-7']],
  ['MCP', ['d2-4', 'd2-5']],
  ['Claude Code', ['d2-6', 'd3-0', 'd3-1', 'd3-2', 'd3-3', 'd3-4', 'd3-5', 'd3-6', 'd3-7']],
  ['Context & reliability', ['d5-0', 'd5-1', 'd5-2', 'd5-3', 'd5-4', 'd5-5', 'd5-6']],
  ['Skenario ujian', ['sc-0', 'sc-1', 'sc-2', 'sc-3', 'sc-4', 'sc-5']],
],

// Cabang peta. Per cabang: id, c (slot warna c1-c7), short, full, w (bobot %, 0 = bukan domain ujian), q (±soal),
// know / can / anti (teks panel cabang), trapLabel (opsional, judul kotak jebakan), L (topik).
// Per topik: t (judul), d (ringkasan), pts, trap, code, links [[teks, url]]. Id topik = <id cabang>-<urutan mulai 0>,
// jadi tambahkan topik baru di AKHIR L supaya id topik lain dan progres tersimpan tidak bergeser.
// Materi lengkap per topik ditulis di topik/**/*.md lalu di-build ke topik.js; isinya menggantikan ringkasan di sini.
branches:
[
{id:'ds',c:'c7',short:'Mulai di sini',full:'Mulai di sini: dasar sebelum domain ujian',w:0,
know:"Tiga topik dasar yang dipakai oleh semua domain: cara memanggil Claude lewat API, apa itu tool, dan apa bedanya agent dengan chatbot biasa. Ini bukan domain ujian, tapi tanpa dasar ini topik-topik domain akan sulit diikuti.",
L:[
{t:'Dasar Claude API',d:"Setiap panggilan ke Claude adalah request ke Messages API berisi `model`, `max_tokens`, `messages` (percakapan), dan `system` prompt yang opsional. Responsnya berisi `content`, `stop_reason`, dan `usage`.",pts:["`messages` berisi giliran `user` dan `assistant` yang bergantian","API stateless: setiap request harus membawa seluruh riwayat"],trap:"Menganggap Claude ingat percakapan sebelumnya. Riwayat harus dikirim ulang di setiap request."},
{t:'Apa itu tool',d:"Tool adalah fungsi di aplikasimu yang diperkenalkan ke Claude lewat parameter `tools` (nama, deskripsi, `input_schema`). Claude meminta tool lewat blok `tool_use`; kodemu menjalankannya dan mengirim hasilnya sebagai blok `tool_result`.",pts:["Claude hanya meminta, kodemu yang menjalankan","`tool_result` memakai `tool_use_id` yang sama dengan permintaannya"],trap:"Mengira Claude menjalankan tool sendiri atau punya akses langsung ke sistemmu."},
{t:'Agent vs. chatbot biasa',d:"Chatbot: satu request, satu jawaban. Agent: Claude memakai tool dan memutuskan sendiri langkah berikutnya, berulang sampai tugas selesai (agentic loop). Kalau langkahnya selalu sama, workflow tetap lebih tepat daripada agent.",pts:["Agent cocok saat langkah bergantung pada temuan di tengah jalan","Workflow tetap lebih mudah diprediksi dan diuji"],trap:"Menjadikan semuanya agent atau multi-agent padahal alurnya sudah diketahui."}
]},
{id:'d1',c:'c1',short:'Arsitektur Agentic',full:'Domain 1 · Agentic Architecture & Orchestration',w:27,q:16,
know:"Agentic loop dan `stop_reason`; aturan hub-and-spoke; paralel vs sekuensial vs hybrid; dekomposisi tetap vs dinamis; state machine; `--resume` vs `fork_session`; token budget (peringatan ~80%, hard stop di kode).",
can:"Merancang loop yang berhenti karena sinyal semantik, bukan batas iterasi; menentukan konteks minimum untuk subagent; memilih paralel atau sekuensial dari ketergantungan data; mengenali dekomposisi berlebihan; menaruh token budget di luar kendali model.",
anti:"Mem-parsing teks untuk tahu kapan berhenti; batas iterasi sebagai penghenti utama; membagikan seluruh konteks koordinator ke subagent; few-shot untuk memaksa urutan tool; satu kegagalan subagent menjalar ke semua.",
L:[
{t:'Agentic loop',d:"API Claude bersifat stateless: Claude tidak ingat apa pun di antara panggilan. Riwayat `messages` yang kamu kirim itulah ingatannya, termasuk setiap hasil tool. Loop agent: panggil API, kalau Claude minta tool maka jalankan tool-nya dan tambahkan hasilnya ke riwayat, lalu panggil lagi sampai Claude menyatakan selesai.",trap:"Mendeteksi 'selesai' dengan mencari kata seperti \"I'm done\" di teks jawaban. Batas iterasi (mis. maksimal 10 putaran) hanya jaring pengaman, bukan cara utama berhenti.",code:`while True:
    resp = client.messages.create(model=..., max_tokens=4096,
                                  messages=messages, tools=tools)
    if resp.stop_reason == "end_turn":
        break                      # tugas selesai
    if resp.stop_reason == "tool_use":
        result = execute_tool(resp.content)
        messages.append({"role": "assistant", "content": resp.content})
        messages.append({"role": "user", "content": result})`},
{t:'stop_reason',d:"Setiap respons membawa `stop_reason`, kontrak antara Claude dan kodemu. Kodemu harus bercabang berdasarkan nilainya:",pts:["`end_turn`: selesai, hentikan loop","`tool_use`: jalankan tool, lanjutkan loop","`max_tokens`: jawaban terpotong, jangan dianggap lengkap","`refusal`: Claude menolak, tangani terpisah","`stop_sequence` dan `pause_turn` (tool sisi server seperti web search berhenti sejenak; kirim balik apa adanya)"],trap:"`response.content[0].text` tanpa memeriksa `stop_reason`. Aman di demo, gagal di produksi saat output terpotong, ditolak, atau ada blok thinking di depan."},
{t:'Token budget',d:"Loop panjang butuh anggaran token yang ditegakkan dari luar model. Jumlahkan `usage.input_tokens + output_tokens` dari tiap respons (ingat: riwayat makin panjang, panggilan berikutnya makin mahal). Di ~80% sisipkan pesan agar Claude merangkum dan menutup (soft warning). Di 100% putus loop lewat kode (hard stop).",trap:"Mengandalkan Claude untuk berhenti sendiri saat anggaran habis."},
{t:'Hub-and-spoke',d:"Arsitektur multi-agent utama di ujian. Satu koordinator (hub) mengatur semua komunikasi; subagent (spoke) tidak pernah bicara langsung satu sama lain.",pts:["Subagent punya jendela konteks terisolasi: tidak mewarisi riwayat koordinator","Semua yang dibutuhkan subagent harus dikirim eksplisit di prompt-nya","Kegagalan terisolasi: satu subagent crash tidak menjatuhkan yang lain","Cocok untuk pekerjaan multi-domain; tugas sederhana satu domain cukup satu agent"],trap:"Mengirim seluruh konteks koordinator ke setiap subagent. Jawaban yang benar hampir selalu: konteks minimum yang benar-benar dibutuhkan."},
{t:'Subagent & tool Task',d:"Di Agent SDK, koordinator memanggil subagent lewat tool `Task`, jadi `allowedTools` koordinator harus memuat \"Task\". Subagent yang baik punya satu tanggung jawab, 4-5 tool yang relevan, kontrak input/output yang jelas, timeout, dan format hasil yang seragam supaya mudah digabung.",trap:"Prompt subagent yang mengandalkan konteks yang 'pasti sudah dia tahu'. Subagent hanya tahu isi prompt-nya."},
{t:'Paralel, sekuensial, hybrid',d:"Pilih dari ketergantungan data.",pts:["Sekuensial: langkah N butuh output langkah sebelumnya (riset → analisis → rekomendasi)","Paralel: tugas saling lepas (scan 5 repo sekaligus); koordinator memanggil beberapa `Task` dalam satu respons","Hybrid: scan paralel → gabung berurutan → laporan akhir"],trap:"Menjalankan berurutan tugas yang sebenarnya independen, atau memparalelkan tugas yang saling bergantung."},
{t:'Dekomposisi tugas',d:"Pipeline tetap (prompt chaining): urutan tahap sudah ditentukan; mudah diprediksi dan diuji, cocok kalau alurnya sudah diketahui. Dekomposisi dinamis: koordinator merencanakan subtugas saat berjalan berdasarkan temuannya; cocok untuk investigasi terbuka, tapi lebih boros token dan butuh anggaran ketat.",trap:"Over-decomposition: memecah pekerjaan kecil ke banyak subagent hanya menambah overhead tanpa manfaat isolasi."},
{t:'State machine & sesi',d:"Alur kerja kompleks bisa dimodelkan sebagai state machine (planning, executing, waiting_for_tool, reviewing, escalating, complete, failed). Transisi digerakkan oleh `stop_reason`, hasil tool, dan hasil validasi. Simpan state-nya agar bisa lanjut setelah crash.",pts:["`--resume <sesi>`: melanjutkan sesi yang sama dengan riwayat utuh","`fork_session`: cabang independen dari titik yang sama; perubahan di cabang tidak kembali ke sesi asal"]},
{t:'Pemilihan model',d:"Haiku: tercepat dan termurah, untuk tugas sederhana bervolume tinggi (klasifikasi, routing). Sonnet: seimbang, pilihan aman untuk beban produksi standar. Opus: paling mampu, untuk penalaran tersulit dan kerja agentic jangka panjang.",trap:"Soal menggambarkan beban produksi rutin tapi menawarkan model teratas. Biasanya Sonnet yang benar, karena disiplin biaya."},
{t:'Gerbang terprogram',d:"Hook di Agent SDK menegakkan aturan bisnis secara pasti. Contoh: hook PreToolUse menolak `process_refund` di atas $500 dan mengarahkan ke eskalasi; hook PostToolUse menormalkan format tanggal dari berbagai tool MCP sebelum masuk ke konteks.",trap:"Menulis \"jangan pernah refund di atas $500\" di system prompt. Prompt itu probabilistik; aturan yang WAJIB berlaku butuh gerbang di kode."}
]},
{id:'d2',c:'c2',short:'Tool Design & MCP',full:'Domain 2 · Tool Design & MCP Integration',w:18,q:11,
know:"Deskripsi tool sebagai mekanisme routing; sweet spot 4-5 tool (menurun di sekitar 18+); tiga nilai `tool_choice`; taksonomi error `isRetryable`; `.mcp.json` vs `~/.claude.json`; ekspansi `${ENV_VAR}`; MCP tools vs resources vs prompts; fungsi built-in tools.",
can:"Menulis deskripsi tool lengkap; mengklasifikasi error retryable atau tidak; merancang respons error terstruktur dengan hasil parsial; membedakan gagal akses dari hasil kosong; memilih tipe kapabilitas MCP yang tepat.",
anti:"Mengandalkan nama tool untuk routing; satu agent dengan 18+ tool; secret mentah di config yang di-commit; pesan \"error occurred\" generik; hasil kosong dianggap sukses.",
L:[
{t:'Deskripsi tool = routing',d:"Claude memilih tool dengan membaca deskripsinya, bukan namanya. Deskripsi yang baik berisi:",pts:["Satu kalimat tujuan","Parameter: tipe, format, batasan","Batas: apa yang TIDAK dilakukan dan tool mana penggantinya","Satu atau dua contoh pemanggilan","Bentuk hasil kosong dan error"],trap:"Memperbaiki salah pilih tool dengan mengganti nama tool atau menambah petunjuk di system prompt. Perbaiki deskripsinya.",code:`{
  "name": "search_customers",
  "description": "Mencari pelanggan yang SUDAH ADA berdasarkan nama atau email. Untuk membuat pelanggan baru, gunakan create_customer. Mengembalikan {\\"matches\\": []} jika tidak ada hasil, {\\"error\\": \\"permission_denied\\"} jika tidak punya akses.",
  "input_schema": {
    "type": "object",
    "properties": { "query": { "type": "string" } },
    "required": ["query"]
  }
}`},
{t:'Jumlah tool per agent',d:"4-5 tool per agent adalah rentang yang andal. Akurasi pemilihan menurun seiring bertambahnya tool, dan sekitar 18+ tool Claude mulai salah pilih. Butuh kemampuan lebih banyak? Pecah menjadi subagent dengan set tool masing-masing.",trap:"\"Everything agent\": semua tool dimuat ke satu agent."},
{t:'tool_choice',d:"Mengatur apakah Claude wajib memanggil tool:",pts:["`auto`: boleh menjawab teks atau memanggil tool (default)","`any`: WAJIB memanggil salah satu tool","`{\"type\": \"tool\", \"name\": \"extract_data\"}`: WAJIB memanggil tool itu; cara klasik memaksa output terstruktur"],trap:"\"Tambahkan 'selalu jawab dalam JSON' ke system prompt\". Jawaban yang benar adalah mekanisme: tool dengan skema plus `tool_choice`, atau structured outputs (`strict: true`). Beberapa model terbaru menolak forced tool use, tapi prinsipnya tetap: format dijamin oleh mekanisme, bukan instruksi."},
{t:'Error terstruktur',d:"Cara tool melaporkan kegagalan menentukan apakah agent bisa pulih. Kembalikan jenis error, apa yang dicoba, hasil parsial, dan alternatif. Di MCP, error tool ditandai flag `isError: true` pada hasilnya.",pts:["Transient (timeout, rate limit, layanan down): `isRetryable: true`","Validasi, logika bisnis, izin, not found: `isRetryable: false`","Bedakan \"tidak punya izin\" dari \"memang tidak ada hasil\""],trap:"Mengembalikan list kosong saat sebenarnya gagal akses. Agent mengira datanya memang tidak ada.",code:`{
  "status": "partial_failure",
  "completed": ["repo_scan", "dependency_check"],
  "failed": {
    "tool": "security_scan",
    "error_type": "timeout",
    "isRetryable": true,
    "partial_results": "47 dari 120 file sudah discan",
    "alternatives": ["Ulangi dengan cakupan lebih kecil"]
  }
}`},
{t:'MCP: tools, resources, prompts',d:"MCP (Model Context Protocol) adalah protokol terbuka agar model bisa menemukan dan memakai tool serta data eksternal. Satu server MCP bisa menyediakan tiga jenis kapabilitas:",pts:["Tools: aksi yang dipanggil Claude (create_issue, search_documents)","Resources: data read-only yang bisa dijelajah (dokumen, skema database, daftar issue)","Prompts: template prompt siap pakai dari server"],trap:"Soal menggambarkan kebutuhan lalu bertanya primitif mana yang cocok. Kuncinya: aksi → tool, data → resource, instruksi yang dipakai ulang → prompt."},
{t:'Konfigurasi & secret MCP',d:"`.mcp.json` di root proyek: lingkup proyek, di-commit, untuk server yang dipakai seluruh tim. `~/.claude.json`: lingkup user, tidak di-commit, untuk eksperimen pribadi. Secret dimasukkan lewat ekspansi `${ENV_VAR}` dan tidak pernah ditulis mentah.",trap:"Token asli ditulis langsung di `.mcp.json` yang di-commit.",code:`{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": { "GITHUB_TOKEN": "\${GITHUB_TOKEN}" }
    }
  }
}`},
{t:'Built-in tools',d:"Tool bawaan Claude Code dan Agent SDK:",pts:["Grep: mencari isi file (regex)","Glob: mencari path file (`**/*.ts`)","Read: membaca file (bisa rentang baris, gambar, PDF)","Edit: mengubah bagian tertentu; butuh teks jangkar yang unik","Write: membuat atau menimpa file","Bash: perintah shell"],trap:"Membaca file besar utuh ke konteks padahal Grep atau Glob bisa menemukan bagian yang relevan. Investigasi bertahap: cari, baca bagian itu, lalu edit."}
]},
{id:'d3',c:'c3',short:'Claude Code',full:'Domain 3 · Claude Code Configuration & Workflows',w:20,q:12,
know:"Hirarki CLAUDE.md dan mana yang di-commit; jebakan standar tim di config user; `.claude/rules/` dengan `paths`; frontmatter skill (`context: fork`, `allowed-tools`, `argument-hint`); event hook dan sintaks `settings.json`; kapan memakai Plan Mode; flag headless.",
can:"Menaruh aturan di level hirarki yang tepat; mengubah syarat \"Claude harus selalu/tidak boleh\" menjadi hook; membatasi tool sebuah skill; memilih Plan Mode atau eksekusi langsung; menyusun review CI yang non-interaktif dan hanya melaporkan temuan baru.",
anti:"Standar tim di `~/.claude/CLAUDE.md`; instruksi CLAUDE.md padahal butuh hook; skill dengan tool tak terbatas; CI tanpa `-p`; review di sesi yang sama dengan pembuatan kode.",
L:[
{t:'Hirarki CLAUDE.md',d:"CLAUDE.md berisi instruksi yang otomatis dibaca Claude Code. Ada tiga level:",pts:["`~/.claude/CLAUDE.md`: pribadi, untuk semua proyek, tidak di-commit","`CLAUDE.md` atau `.claude/CLAUDE.md` di root proyek: untuk tim, di-commit","`subfolder/CLAUDE.md`: hanya dimuat saat bekerja di folder itu"],trap:"Developer menaruh standar tim di `~/.claude/CLAUDE.md` lalu heran rekan setim tidak mengikutinya. File level user tidak ikut ke repo."},
{t:'CLAUDE.local.md & @import',d:"`CLAUDE.local.md` berisi instruksi pribadi khusus proyek ini (URL sandbox, data tes pilihanmu); dimuat bersama CLAUDE.md proyek dan dimasukkan ke `.gitignore`. Sintaks `@path/ke/file` di CLAUDE.md mengimpor file lain: relatif terhadap file pengimpor, maksimal 4 lapis, dan diabaikan di dalam code block.",pts:["Untuk tim: CLAUDE.md proyek (di-commit)","Pribadi di semua proyek: `~/.claude/CLAUDE.md`","Pribadi di proyek ini saja: `CLAUDE.local.md`"]},
{t:'.claude/rules/ per path',d:"File aturan di `.claude/rules/` dengan daftar glob `paths:` di frontmatter. Aturan hanya dimuat saat Claude menyentuh file yang cocok, jadi konteks tetap ramping.",code:`---
paths:
  - "src/api/**/*.ts"
---
Semua endpoint API wajib memvalidasi input dengan skema zod.`},
{t:'Skills & slash commands',d:"Skill adalah ekstensi berbasis prompt yang bisa dipakai ulang, dengan frontmatter YAML. Field yang sering diuji:",pts:["`context: fork`: dijalankan di subagent terisolasi, jadi output panjangnya tidak mengotori percakapan utama","`allowed-tools`: least privilege, hanya tool yang diperlukan","`argument-hint`: petunjuk argumen untuk pengguna"],trap:"Skill tanpa pembatasan tool.",code:`---
name: review-security
description: Review kode berfokus keamanan
context: fork
allowed-tools: [Read, Grep, Glob]
argument-hint: "path file atau folder"
---`},
{t:'Hooks',d:"Hook menjalankan perintah shell di titik tertentu dalam siklus kerja Claude Code. Ini contoh utama penegakan terprogram. Exit 0 berarti izinkan, exit 2 berarti blokir (alasan lewat stderr atau JSON `permissionDecision`).",pts:["PreToolUse: sebelum tool jalan (memblokir perintah berbahaya)","PostToolUse: sesudah tool (linter, formatter)","UserPromptSubmit, Stop, SubagentStop, PreCompact, SessionStart/SessionEnd","Tidak ada event commit: \"tes wajib sebelum commit\" = PreToolUse pada Bash dengan `if` untuk git commit","Hook di `.claude/settings.json` proyek berlaku untuk tim; di `~/.claude/settings.json` hanya pribadi"],trap:"Kalau soal menyebut JAMIN, SELALU, atau TIDAK PERNAH, jawabannya hook, bukan instruksi di CLAUDE.md.",code:`{
  "hooks": {
    "PostToolUse": [{
      "matcher": "Edit|Write",
      "hooks": [{ "type": "command", "command": "npx eslint --fix" }]
    }]
  }
}`},
{t:'Plan Mode vs langsung',d:"Di Plan Mode, Claude menyelidiki dan menyusun rencana dulu sebelum mengubah apa pun.",pts:["Plan Mode: perubahan multi-file, beberapa pendekatan arsitektur yang sama-sama masuk akal, codebase asing, refactor lintas modul","Eksekusi langsung: perbaikan satu file, stack trace yang jelas, tambahan kecil di file yang sudah dikenal, typo"]},
{t:'Perintah sesi',d:"Perintah yang mengatur konteks dan memori sesi Claude Code:",pts:["`/compact`: merangkum riwayat untuk menghemat konteks. CLAUDE.md proyek dibaca ulang sehingga tetap berlaku; instruksi yang hanya diketik di chat bisa hilang","`/init`: membuat CLAUDE.md awal dari analisis codebase","`/memory`: membuka file memori untuk diedit","`/context`: melihat apa saja yang dimuat; langkah pertama saat Claude mengabaikan instruksi"],trap:"Aturan permanen yang hanya diketik di chat. Simpan di file."},
{t:'CI/CD (headless)',d:"Menjalankan Claude Code di pipeline tanpa interaksi:",pts:["`-p` / `--print`: mode non-interaktif; tanpanya pipeline menggantung menunggu input","`--output-format json`: output yang bisa diparse mesin","`--tools \"Read,Grep,Glob\"`: membatasi tool yang tersedia","`--allowedTools`: menyetujui tool di muka agar tidak ada prompt izin (berbeda dari `--tools`)","Sertakan temuan sebelumnya di prompt agar review ulang hanya melaporkan yang baru"],trap:"Review oleh sesi yang sama yang menulis kodenya. Sesi itu bias menyetujui; pakai sesi review terpisah.",code:`claude -p "Review PR ini untuk masalah keamanan" \\
  --output-format json --tools "Read,Grep,Glob"`}
]},
{id:'d4',c:'c4',short:'Prompt & Structured Output',full:'Domain 4 · Prompt Engineering & Structured Output',w:20,q:12,
know:"Kriteria eksplisit yang bisa diuji; batas few-shot (format dan penalaran ya, kepatuhan tidak); prompt chaining; skema dengan nullable, \"unclear\", dan \"other\"; isi prompt retry; error eksekusi vs celah informasi; Batch vs real-time; review multi-instance.",
can:"Menulis ulang instruksi samar jadi kriteria terukur; menyusun 2-4 contoh few-shot termasuk contoh negatif; merancang skema yang tahan data hilang dan ambigu; menyusun prompt retry; memilih Batch atau real-time dengan tepat.",
anti:"\"Be conservative/thorough\" sebagai instruksi; few-shot untuk urutan; retry untuk memunculkan data yang tidak ada; Batch untuk pengguna yang sedang menunggu; JSON hanya lewat prompt; enum tanpa nilai cadangan.",
L:[
{t:'Kriteria eksplisit',d:"\"Be conservative\" tidak mengurangi false positive dan \"be thorough\" tidak menambah cakupan. Instruksi yang bekerja menyebut kriteria yang bisa diverifikasi, misalnya \"Hanya tandai masalah severity high ke atas yang berdampak langsung pada keamanan.\" Urutan system prompt: peran, kriteria bernomor, batas (\"JANGAN sarankan perubahan gaya\"), lalu format output.",trap:"Pilihan jawaban yang hanya menambah kata sifat ke prompt."},
{t:'Few-shot',d:"Gunakan 2-4 contoh terarah yang menunjukkan format dan cara bernalar, termasuk minimal satu contoh yang TIDAK boleh ditandai dan satu kasus tepi.",trap:"Few-shot untuk memaksa urutan pemanggilan tool atau kepatuhan. Contoh itu probabilistik; urutan wajib ditegakkan lewat hook, gerbang, atau orkestrasi."},
{t:'Prompt chaining',d:"Pecah pekerjaan kompleks menjadi rantai prompt yang masing-masing fokus pada satu tugas: ekstrak → validasi → perkaya → format. Tiap tahap punya instruksi dan validasinya sendiri, sehingga lebih andal dan lebih mudah di-debug daripada satu prompt raksasa."},
{t:'Interview & self-correction',d:"Interview pattern: suruh Claude bertanya dulu (\"Sebelum menyusun rencana migrasi, ajukan maksimal 5 pertanyaan tentang batasan yang tidak bisa kamu simpulkan dari repo\"). Cocok saat kebutuhannya ada di kepala manusia. Self-correction: langkah terpisah yang memeriksa output terhadap kriteria eksplisit.",trap:"Menyisipkan \"double-check your work\" ke prompt awal. Pemeriksaan harus jadi langkah terpisah dengan kriteria yang disebut jelas."},
{t:'Desain skema',d:"Paksa ekstraksi lewat skema, dan rancang skemanya untuk dunia nyata: setiap field butuh jalan keluar \"tidak tahu\".",pts:["Field nullable untuk data yang mungkin tidak ada di sumber","Nilai enum `\"unclear\"` untuk yang benar-benar ambigu","`\"other\"` plus string detail untuk kategori di luar daftar"],trap:"Field wajib dan non-nullable untuk informasi yang kadang tidak ada. Validasi pasti gagal dan retry tidak akan menolong.",code:`"revenue":         { "type": ["number", "null"] },
"category":        { "enum": ["invoice", "receipt", "contract", "other"] },
"category_detail": { "type": ["string", "null"] }`},
{t:'Validasi & retry',d:"Saat output gagal validasi, prompt retry membawa tiga hal: dokumen asli, output yang gagal, dan pesan error validasi yang spesifik, dengan instruksi memperbaiki error itu saja.",pts:["Error sintaks (JSON rusak, field hilang, tipe salah): hilang dengan skema","Error semantik (nilai salah, halusinasi, salah klasifikasi): hanya tertangkap lewat evaluasi atau review manusia"],trap:"Retry memperbaiki error eksekusi, bukan celah informasi. Kalau angkanya memang tidak ada di dokumen, retry berapa kali pun tidak akan memunculkannya."},
{t:'Batch API',d:"Message Batches API untuk pekerjaan massal yang tidak ditunggu pengguna:",pts:["Biaya 50% lebih murah","Diproses hingga 24 jam, tanpa SLA latensi","Tidak bisa menjalankan loop tool di tengah request","`custom_id` per request untuk mencocokkan hasil","Cocok untuk laporan malam, audit mingguan, ekstraksi massal"],trap:"Jebakan dua arah: Batch untuk alur yang ditunggu pengguna (salah), atau membayar harga real-time untuk pekerjaan massal semalam (boros)."},
{t:'Review multi-instance',d:"Review dalam konteks yang sama itu bias, karena model masih membawa penalaran yang menghasilkan output tersebut. Pakai instance independen yang hanya melihat hasilnya. Untuk kode: satu pass per file (masalah lokal) ditambah pass integrasi lintas file (masalah sistemik)."}
]},
{id:'d5',c:'c5',short:'Context & Reliability',full:'Domain 5 · Context Management & Reliability',w:15,q:9,
know:"Lost-in-the-middle dan mitigasinya; trimming, ringkasan progresif, blok fakta kunci, scratchpad, offloading ke subagent; tanda degradasi; pemicu dan bukan-pemicu eskalasi; recovery berbasis manifest; idempotensi, circuit breaker, graceful degradation; provenance; stratified sampling.",
can:"Menyusun ulang prompt agar fakta penting di depan; mendeteksi degradasi dari perilaku model; menulis kebijakan eskalasi; merancang manifest checkpoint; menampilkan kualitas per strata yang tersembunyi di angka rata-rata.",
anti:"\"Perbesar context window\" untuk masalah atensi; tidak menyimpan state di alur panjang; akurasi agregat tanpa stratifikasi; membuang hasil parsial; diam-diam memilih satu sumber saat sumber bertentangan.",
L:[
{t:'Lost-in-the-middle',d:"Model memperhatikan awal dan akhir konteks dengan baik, tapi kurang memperhatikan bagian tengah. Taruh informasi kritis di awal (atau akhir): misalnya blok CASE FACTS di paling atas, lalu tugas, lalu materi pendukung.",trap:"\"Perbesar context window\" bukan solusi masalah atensi. Susun ulang atau pecah menjadi beberapa pass terfokus."},
{t:'Konteks tetap ramping',d:"Cara menjaga konteks tidak membengkak dan tetap fokus:",pts:["Trim output tool ke field yang dibutuhkan langkah berikutnya","Buang pesan seremonial seperti \"file saved successfully\"","Ringkasan progresif setiap N pemanggilan tool","Blok fakta kunci (nama, angka, tanggal, keputusan) di atas prompt","File scratchpad di luar konteks, dibaca ulang secara selektif","Offload ke subagent: 10 file menjadi 10 konteks terfokus yang mengembalikan ringkasan"]},
{t:'Tanda degradasi konteks',d:"Gejala model mulai kehilangan benang:",pts:["Jawaban tidak konsisten untuk pertanyaan yang sama dalam satu sesi","Menyebut \"pola umum\" alih-alih temuan spesifik dari percakapan ini","Menjalankan ulang tool yang hasilnya sudah ada di riwayat","Mengutip informasi yang tidak pernah diberikan"],trap:"Perbaikannya adalah scratchpad, offload ke subagent, dan compaction yang menjaga hal penting, bukan model atau jendela yang lebih besar."},
{t:'Eskalasi ke manusia',d:"Kompleksitas adalah tugas agent; ambiguitas adalah tugas manusia.",pts:["Eskalasi jika: pelanggan minta manusia secara eksplisit; kebijakan ambigu; tidak ada kemajuan setelah beberapa percobaan; aksi tidak bisa dibatalkan (hapus, refund di atas batas); sumber bertentangan","BUKAN alasan eskalasi: pelanggan terdengar frustrasi (sentimen); skor kepercayaan diri model rendah; tugasnya rumit tapi kebijakannya jelas","Handoff terstruktur: alasan, ringkasan, apa yang sudah dicoba, pertanyaan yang menghambat"],trap:"Eskalasi berdasarkan confidence score yang dilaporkan model sendiri. Skor itu tidak terkalibrasi; gunakan ambang dan aturan deterministik."},
{t:'Crash recovery',d:"Agent yang berjalan lama menyimpan checkpoint ke file manifest: langkah selesai, langkah tertunda, hasil antara, dan timestamp. Saat restart, manifest dimuat ke prompt baru dan pekerjaan dilanjutkan dari checkpoint.",pts:["Idempotensi: tool aman diulang tanpa efek ganda","Circuit breaker: setelah N kegagalan beruntun, berhenti mencoba, pakai fallback, reset setelah jeda","Graceful degradation: tool non-kritis gagal maka hasil dipersempit dan diberi catatan, alur tidak dibatalkan"]},
{t:'Coverage & provenance',d:"Coverage annotation: laporan wajib menyebut apa yang direview, apa yang dilewati beserta alasannya, dan cakupannya (\"3 dari 4 file\"). Tanpa itu, \"tidak ada masalah\" tidak bisa dibedakan dari \"tidak ada masalah di 60% yang sempat diperiksa\". Provenance: setiap klaim dipetakan ke sumbernya (URL, dokumen, kutipan, tanggal).",trap:"Saat sumber bertentangan, diam-diam memilih salah satu. Yang benar: tampilkan kedua nilai dengan atribusinya masing-masing."},
{t:'Stratified sampling',d:"Akurasi agregat 97% bisa menyembunyikan kegagalan total pada jenis dokumen yang jarang. Ambil sampel per jenis dokumen DAN per field, pasang ambang per strata, dan arahkan ekstraksi yang meragukan ke review manusia.",trap:"\"Akurasi 97% membuktikan sistemnya bekerja.\""}
]},
{id:'sc',c:'c7',trapLabel:'Yang biasanya diuji',short:'6 Skenario Ujian',full:'Skenario produksi: 4 dari 6 keluar acak',w:0,
know:"Setiap sesi ujian memuat 4 dari 6 skenario ini secara acak, jadi siapkan semuanya. Tiap skenario memberi konteks sistem produksi, lalu diikuti beberapa soal.",
L:[
{t:'Customer Support Agent',d:"Agent berbasis Agent SDK menangani retur, sengketa tagihan, dan masalah akun lewat tool MCP (`get_customer`, `lookup_order`, `process_refund`, `escalate_to_human`), dengan target 80%+ selesai di kontak pertama. Domain utama: 1, 2, 5.",trap:"Aturan eskalasi (ambiguitas ya, sentimen tidak), gerbang terprogram sebelum refund, error tool terstruktur, handoff terstruktur."},
{t:'Code Generation',d:"Tim memakai Claude Code untuk membuat kode, refactor, debug, dan dokumentasi, dengan slash command kustom dan konfigurasi CLAUDE.md. Domain utama: 3, 5.",trap:"Hirarki CLAUDE.md, rules per path, skills dan commands, Plan Mode vs eksekusi langsung, `--resume` dan `fork_session`."},
{t:'Multi-Agent Research',d:"Koordinator mendelegasikan ke subagent yang mencari di web, menganalisis dokumen, menyintesis temuan, dan menulis laporan bersitasi. Domain utama: 1, 2, 5.",trap:"Aturan hub-and-spoke, konteks eksplisit, `Task` paralel, kegagalan parsial, provenance dan sumber yang bertentangan."},
{t:'Developer Productivity',d:"Tool berbasis Agent SDK untuk menjelajah codebase asing, menjelaskan sistem lama, membuat boilerplate, dan mengotomasi pekerjaan rutin dengan built-in tools serta server MCP. Domain utama: 2, 3, 1.",trap:"Memilih built-in tool yang tepat, investigasi bertahap, scope dan secret MCP, pembatasan tool."},
{t:'Claude Code untuk CI',d:"Claude Code di pipeline CI/CD: review kode, membuat tes, dan berkomentar di PR. Feedback harus actionable dan minim false positive. Domain utama: 3, 4.",trap:"`-p` dan flag output, hooks, kriteria review eksplisit, sesi review independen, Batch vs real-time."},
{t:'Structured Data Extraction',d:"Mengekstrak data dari dokumen tak terstruktur, memvalidasinya dengan JSON schema, lalu mengirimnya ke sistem hilir. Domain utama: 4, 5.",trap:"Skema dengan nullable dan \"unclear\", `tool_use` dengan skema dan `tool_choice`, loop validasi-retry, Batch API, stratified sampling."}
]}
],
};
