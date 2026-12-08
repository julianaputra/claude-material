// File ini dibuat otomatis oleh scripts/build-topics.mjs dari topik/**/*.md.
// Jangan diedit manual: edit file markdown-nya, lalu jalankan build lagi.
window.TOPIK = {
 "d1-0": {
  "why": "Di topik Agent vs. chatbot biasa, agent didefinisikan sebagai sistem di mana Claude memanggil tool berulang-ulang sampai tugas selesai. Agentic loop adalah kode yang menjalankan perulangan itu, yaitu mesin di balik setiap agent. Domain 1 berbobot 27%, bobot terbesar di ujian, dan hampir semua skenario (agent support, sistem riset multi-agent, alat produktivitas developer) berdiri di atas loop ini. Kalau loop-nya salah, misalnya berhenti terlalu cepat, berputar tanpa akhir, atau lupa mengembalikan hasil tool, agent akan terlihat \"bodoh\" padahal modelnya baik-baik saja.",
  "concepts": [
   {
    "h": "API yang stateless: riwayat adalah ingatan",
    "def": "**Stateless** artinya Claude tidak menyimpan apa pun di antara dua panggilan API. Setiap request harus membawa seluruh riwayat percakapan di array `messages`, karena riwayat itulah satu-satunya \"ingatan\" Claude.",
    "pts": [
     "Riwayat berisi giliran `user` dan `assistant` yang bergantian, ditambah `system` prompt yang opsional",
     "Setiap hasil tool harus ditambahkan ke riwayat. Kalau tidak, Claude tidak pernah \"melihat\" hasilnya",
     "Akibatnya riwayat bertambah panjang setiap putaran, jadi panggilan berikutnya makin mahal (lihat topik Token budget)"
    ]
   },
   {
    "h": "Siklus loop: minta, jalankan, kembalikan",
    "def": "**Agentic loop** adalah perulangan di kodemu yang mengulang satu putaran tool (dari topik Apa itu tool) sebanyak yang dibutuhkan: kirim riwayat ke Claude, baca responsnya, dan kalau Claude meminta tool, jalankan tool itu lalu kirim hasilnya kembali.",
    "pts": [
     "Permintaan tool muncul sebagai blok `tool_use` berisi nama tool, input, dan `id`",
     "Kodemu menambahkan dua pesan ke riwayat: respons `assistant` apa adanya, lalu pesan `user` berisi blok `tool_result` dengan `tool_use_id` yang sama",
     "Loop terus berputar sampai Claude menyatakan tugasnya selesai"
    ]
   },
   {
    "h": "Kapan berhenti: sinyal, bukan tebakan",
    "def": "Keputusan berhenti diambil dari field `stop_reason` di setiap respons, yaitu kontrak resmi antara Claude dan kodemu: `end_turn` berarti selesai, `tool_use` berarti lanjut.",
    "pts": [
     "**Penghentian semantik** (berdasarkan `stop_reason`) adalah mekanisme utama",
     "**Batas iterasi** (misalnya maksimal 25 putaran) hanya jaring pengaman untuk loop yang macet, bukan cara utama berhenti",
     "Mencari kata seperti \"selesai\" di teks jawaban itu rapuh: Claude bisa menulisnya di tengah pekerjaan, atau tidak menulisnya sama sekali"
    ]
   }
  ],
  "trap": "Mendeteksi \"selesai\" dengan mencari kata seperti \"I'm done\" di teks jawaban, atau menjadikan batas iterasi sebagai cara utama berhenti. Jawaban yang benar selalu memakai `stop_reason`.",
  "exIntro": "Dua contoh berikut melihat loop dari dua sisi: jalannya loop yang benar putaran demi putaran, dan cara menemukan bug saat loop berhenti terlalu cepat.",
  "examples": [
   {
    "title": "Menelusuri loop agent customer support",
    "ctx": "Pelanggan menulis: \"Pesanan #19384 rusak, saya mau refund.\" Agent punya dua tool, `lookup_order` dan `process_refund`.",
    "steps": [
     {
      "h": "Putaran 1",
      "t": "Kodemu mengirim system prompt dan pesan pelanggan. Claude membalas dengan blok `tool_use` untuk `lookup_order` dan `stop_reason: \"tool_use\"`. Kodemu menjalankan pencarian pesanan, lalu menambahkan respons Claude dan `tool_result` (status, tanggal kirim, nominal) ke riwayat."
     },
     {
      "h": "Putaran 2",
      "t": "Riwayat yang kini memuat data pesanan dikirim lagi. Claude menilai pesanan memenuhi syarat dan meminta `process_refund`, juga dengan `stop_reason: \"tool_use\"`. Kodemu menjalankan refund dan menambahkan hasilnya ke riwayat."
     },
     {
      "h": "Putaran 3",
      "t": "Claude menulis jawaban untuk pelanggan (\"Refund $84 sudah diproses…\") dengan `stop_reason: \"end_turn\"`. Kodemu keluar dari loop. Totalnya tiga panggilan API, dua tool, dan satu riwayat yang terus bertambah."
     }
    ],
    "code": "messages = [{\"role\": \"user\", \"content\": \"Pesanan #19384 rusak, saya mau refund.\"}]\nfor _ in range(25):                    # jaring pengaman, bukan penghenti utama\n    resp = client.messages.create(model=\"claude-sonnet-5-5\", max_tokens=4096,\n                                  system=SYSTEM, tools=TOOLS, messages=messages)\n    messages.append({\"role\": \"assistant\", \"content\": resp.content})\n    if resp.stop_reason == \"end_turn\":\n        break                          # tugas selesai\n    if resp.stop_reason == \"tool_use\":\n        results = [{\"type\": \"tool_result\", \"tool_use_id\": b.id,\n                    \"content\": run_tool(b.name, b.input)}\n                   for b in resp.content if b.type == \"tool_use\"]\n        messages.append({\"role\": \"user\", \"content\": results})\n    else:\n        handle_other(resp)             # max_tokens, refusal, dll.\n        break"
   },
   {
    "title": "Debug: agent berhenti sebelum refund diproses",
    "ctx": "Tim melaporkan agent kadang menjawab \"Baik, saya akan memproses refund Anda\" lalu berhenti, padahal refund tidak pernah dijalankan. Kode loop-nya berisi `if \"refund\" in text: break`.",
    "steps": [
     {
      "h": "Temukan pemicunya",
      "t": "Claude menulis kalimat pengantar yang mengandung kata \"refund\" sebelum meminta tool. Pemeriksaan teks menganggapnya tanda selesai, sehingga blok `tool_use` di respons yang sama diabaikan."
     },
     {
      "h": "Ganti dengan sinyal resmi",
      "t": "Hapus pemeriksaan teks. Putuskan dari `stop_reason`: lanjut saat `tool_use`, berhenti saat `end_turn`, dan tangani `max_tokens` atau `refusal` secara terpisah."
     },
     {
      "h": "Pasang jaring pengaman yang benar",
      "t": "Tambahkan batas iterasi (misalnya 25) disertai log, hanya untuk menangkap loop yang macet. Di ujian, opsi yang menjadikan batas iterasi atau pencarian kata sebagai cara utama berhenti adalah jawaban yang salah."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa sinyal resmi untuk memutuskan loop berlanjut atau berhenti?",
    "opts": [
     {
      "t": "Kata \"selesai\" di teks jawaban",
      "ok": false,
      "why": "Salah. Pemeriksaan teks itu rapuh: Claude bisa menulisnya di tengah pekerjaan, atau tidak menulisnya sama sekali."
     },
     {
      "t": "Jumlah putaran yang sudah berjalan",
      "ok": false,
      "why": "Salah. Batas iterasi hanya jaring pengaman, bukan sinyal utama."
     },
     {
      "t": "Field `stop_reason` di setiap respons",
      "ok": true,
      "why": "Benar. `stop_reason` adalah kontrak resmi antara Claude dan kodemu."
     },
     {
      "t": "Panjang jawaban Claude",
      "ok": false,
      "why": "Salah. Panjang jawaban tidak menunjukkan apakah tugasnya sudah selesai."
     }
    ]
   },
   {
    "q": "Sebuah respons memiliki `stop_reason: \"tool_use\"`. Apa yang harus dilakukan kodemu?",
    "opts": [
     {
      "t": "Jalankan tool yang diminta, tambahkan respons dan `tool_result` ke riwayat, lalu panggil API lagi",
      "ok": true,
      "why": "Benar. Ini satu putaran loop."
     },
     {
      "t": "Hentikan loop karena Claude sudah menjawab",
      "ok": false,
      "why": "Salah. Claude belum selesai; ia sedang menunggu hasil tool."
     },
     {
      "t": "Kirim ulang request yang sama tanpa perubahan",
      "ok": false,
      "why": "Salah. Tanpa hasil tool, Claude hanya akan meminta hal yang sama lagi."
     },
     {
      "t": "Tampilkan blok `tool_use` kepada pengguna",
      "ok": false,
      "why": "Salah. Blok itu permintaan untuk kodemu, bukan jawaban untuk pengguna."
     }
    ]
   },
   {
    "q": "Apa peran batas iterasi, misalnya maksimal 25 putaran?",
    "opts": [
     {
      "t": "Cara utama menghentikan loop",
      "ok": false,
      "why": "Salah. Cara utamanya adalah `stop_reason`."
     },
     {
      "t": "Pengganti pemeriksaan `stop_reason`",
      "ok": false,
      "why": "Salah. Batas iterasi melengkapi `stop_reason`, bukan menggantikannya."
     },
     {
      "t": "Menentukan jumlah tool yang boleh dimiliki agent",
      "ok": false,
      "why": "Salah. Jumlah tool adalah soal desain tool, bukan soal loop."
     },
     {
      "t": "Jaring pengaman untuk menangkap loop yang macet",
      "ok": true,
      "why": "Benar. Batas ini hanya terpakai kalau ada yang salah."
     }
    ]
   },
   {
    "q": "Dalam contoh agent customer support, kenapa satu pertanyaan pelanggan butuh tiga panggilan API?",
    "opts": [
     {
      "t": "Karena API hanya mengizinkan satu tool per percakapan",
      "ok": false,
      "why": "Salah. Tidak ada batasan seperti itu."
     },
     {
      "t": "Karena setiap putaran tool butuh satu panggilan: `lookup_order`, `process_refund`, lalu jawaban akhir",
      "ok": true,
      "why": "Benar. Dua putaran tool ditambah satu putaran untuk jawaban akhir."
     },
     {
      "t": "Karena Claude selalu memeriksa ulang jawabannya tiga kali",
      "ok": false,
      "why": "Salah. Claude tidak punya aturan seperti itu."
     },
     {
      "t": "Karena riwayat harus dikirim tiga kali agar Claude ingat",
      "ok": false,
      "why": "Salah. Riwayat memang dikirim di setiap panggilan, tapi jumlah panggilan ditentukan oleh kebutuhan tool."
     }
    ]
   },
   {
    "q": "Loop berhenti sebelum refund diproses karena kodenya memeriksa `if \"refund\" in text: break`. Apa perbaikan terbaiknya?",
    "opts": [
     {
      "t": "Mengganti kata yang dicari menjadi \"selesai\"",
      "ok": false,
      "why": "Salah. Ini masih pemeriksaan teks yang rapuh."
     },
     {
      "t": "Menambah instruksi di system prompt agar Claude tidak menulis kata \"refund\"",
      "ok": false,
      "why": "Salah. Ini hanya mengakali gejalanya, dan Claude belum tentu patuh."
     },
     {
      "t": "Memutuskan berdasarkan `stop_reason`: lanjut saat `tool_use`, berhenti saat `end_turn`",
      "ok": true,
      "why": "Benar. Sinyal resmi menghilangkan masalahnya dari akarnya."
     },
     {
      "t": "Menaikkan batas iterasi",
      "ok": false,
      "why": "Salah. Masalahnya loop berhenti terlalu cepat, bukan terlalu lambat."
     }
    ]
   }
  ],
  "keep": "Masih ada bagian yang belum jelas? Baca ulang konsep \"Kapan berhenti\", lalu lanjut ke topik stop_reason untuk melihat semua nilai yang perlu ditangani loop-mu.",
  "related": [
   "ds-1",
   "d1-1"
  ],
  "file": "topik/d1/01-agentic-loop.md"
 },
 "ds-0": {
  "why": "Semua yang diuji di CCA-F, mulai dari agent, tool, MCP, sampai Claude Code, dibangun di atas satu hal yang sama: aplikasi memanggil Claude lewat API. Kalau kamu paham bentuk request dan respons-nya, topik-topik berikutnya tinggal berupa variasi dari pola yang sama. Topik ini memperkenalkan istilah yang akan terus dipakai: `messages`, `user`, `assistant`, system prompt, token, dan `stop_reason`.",
  "concepts": [
   {
    "h": "Request: apa yang dikirim ke Claude",
    "def": "**API** (Application Programming Interface) adalah cara sebuah program berbicara dengan program lain. Untuk Claude, program kita mengirim **request** ke **Messages API** berisi model yang dipakai, batas panjang jawaban, dan isi percakapan.",
    "pts": [
     "`model`: model Claude yang dipakai, misalnya `claude-sonnet-5-5` (pilihan model dibahas di topik Pemilihan model)",
     "`max_tokens`: batas panjang jawaban. **Token** adalah potongan teks (sebagian kata, satu kata, atau tanda baca) yang dipakai model untuk membaca dan menulis, sekaligus menjadi dasar hitungan biaya",
     "`messages`: daftar pesan percakapan",
     "`system`: **system prompt**, yaitu instruksi umum (peran, aturan, gaya) yang berlaku untuk seluruh percakapan. Sifatnya opsional"
    ]
   },
   {
    "h": "Peran dalam percakapan: user dan assistant",
    "def": "Array `messages` berisi giliran yang bergantian antara **`user`** (kamu atau aplikasimu) dan **`assistant`** (Claude). Pesan pertama selalu dari `user`.",
    "pts": [
     "Untuk melanjutkan percakapan, tambahkan jawaban Claude sebagai pesan `assistant`, lalu pertanyaan berikutnya sebagai pesan `user`",
     "API bersifat **stateless**: Claude tidak menyimpan apa pun di antara dua request. Setiap request harus membawa seluruh riwayat percakapan",
     "Karena riwayat dikirim ulang, request makin panjang di setiap giliran, jadi jumlah token dan biayanya pun ikut naik"
    ]
   },
   {
    "h": "Respons: apa yang dikembalikan Claude",
    "def": "Respons berisi **`content`** (jawaban Claude dalam bentuk daftar blok), **`stop_reason`** (alasan Claude berhenti menulis), dan **`usage`** (jumlah token input dan output yang terpakai).",
    "pts": [
     "`content` berupa daftar blok, bukan satu teks, karena satu jawaban bisa berisi beberapa jenis blok. Untuk jawaban biasa, isinya satu blok teks",
     "`stop_reason: \"end_turn\"` berarti Claude selesai menjawab dengan wajar. `\"max_tokens\"` berarti jawaban terpotong karena batas `max_tokens` tercapai",
     "`usage` dipakai untuk menghitung biaya dan memantau anggaran token"
    ]
   }
  ],
  "trap": "Menganggap Claude \"ingat\" percakapan sebelumnya. Kalau sebuah soal menyebut Claude kehilangan konteks di tengah percakapan, periksa dulu apakah riwayatnya benar-benar dikirim ulang di setiap request.",
  "exIntro": "Dua contoh berikut memperlihatkan satu request sederhana, lalu cara melanjutkannya menjadi percakapan dua giliran.",
  "examples": [
   {
    "title": "Request pertama untuk meringkas catatan rapat",
    "ctx": "Kamu ingin Claude meringkas catatan rapat menjadi tiga poin untuk seorang manajer.",
    "steps": [
     {
      "h": "Siapkan system prompt",
      "t": "Tulis peran dan aturannya, misalnya \"Kamu asisten yang menulis ringkasan rapat singkat untuk manajer. Gunakan bahasa formal.\""
     },
     {
      "h": "Kirim request",
      "t": "Isi `messages` dengan satu pesan `user` berisi catatan rapat dan permintaan \"Ringkas dalam 3 poin.\" Tentukan `model` dan `max_tokens`."
     },
     {
      "h": "Baca respons",
      "t": "Ambil teks dari blok di `content`, pastikan `stop_reason` bernilai `end_turn` (bukan terpotong), dan catat `usage` untuk menghitung biaya."
     }
    ],
    "code": "resp = client.messages.create(\n    model=\"claude-sonnet-5-5\",\n    max_tokens=1024,\n    system=\"Kamu asisten yang menulis ringkasan rapat singkat untuk manajer.\",\n    messages=[{\"role\": \"user\", \"content\": catatan_rapat + \"\\n\\nRingkas dalam 3 poin.\"}],\n)\nprint(resp.content[0].text)   # teks ringkasan\nprint(resp.stop_reason)       # \"end_turn\" jika selesai wajar\nprint(resp.usage)             # token input dan output"
   },
   {
    "title": "Melanjutkan menjadi percakapan dua giliran",
    "ctx": "Setelah membaca ringkasan, kamu bertanya: \"Poin kedua maksudnya apa?\"",
    "steps": [
     {
      "h": "Susun ulang riwayat",
      "t": "Kirim semua giliran: pesan `user` pertama (catatan rapat), jawaban Claude sebagai pesan `assistant`, lalu pertanyaan baru sebagai pesan `user`."
     },
     {
      "h": "Pahami kenapa harus begitu",
      "t": "Kalau kamu hanya mengirim \"Poin kedua maksudnya apa?\", Claude tidak tahu poin kedua yang mana. API-nya stateless, jadi riwayat yang dikirim itulah satu-satunya ingatan Claude."
     },
     {
      "h": "Perhatikan polanya",
      "t": "Riwayat bertambah di setiap giliran. Pola \"kirim riwayat, terima jawaban, tambahkan ke riwayat\" inilah yang nanti menjadi dasar agentic loop."
     }
    ],
    "code": "messages = [\n    {\"role\": \"user\", \"content\": catatan_rapat + \"\\n\\nRingkas dalam 3 poin.\"},\n    {\"role\": \"assistant\", \"content\": ringkasan},          # jawaban Claude sebelumnya\n    {\"role\": \"user\", \"content\": \"Poin kedua maksudnya apa?\"},\n]"
   }
  ],
  "quiz": [
   {
    "q": "Apa fungsi `system` prompt dalam sebuah request?",
    "opts": [
     {
      "t": "Menyimpan riwayat percakapan di antara request",
      "ok": false,
      "why": "Salah. Riwayat ada di `messages`, dan aplikasimu yang harus mengirimnya ulang setiap kali."
     },
     {
      "t": "Memberi instruksi umum (peran, aturan, gaya) untuk seluruh percakapan",
      "ok": true,
      "why": "Benar. System prompt berlaku untuk semua giliran dalam percakapan itu."
     },
     {
      "t": "Membatasi panjang jawaban Claude",
      "ok": false,
      "why": "Salah. Panjang jawaban dibatasi oleh `max_tokens`."
     },
     {
      "t": "Memilih model yang dipakai",
      "ok": false,
      "why": "Salah. Model dipilih lewat parameter `model`."
     }
    ]
   },
   {
    "q": "Pesan pertama di array `messages` harus memakai peran apa?",
    "opts": [
     {
      "t": "`user`",
      "ok": true,
      "why": "Benar. Percakapan selalu dimulai dari `user`, lalu bergantian dengan `assistant`."
     },
     {
      "t": "`assistant`",
      "ok": false,
      "why": "Salah. `assistant` adalah jawaban Claude, yang datang setelah pesan `user`."
     },
     {
      "t": "`system`",
      "ok": false,
      "why": "Salah. System prompt dikirim lewat parameter `system` yang terpisah, bukan sebagai pesan di `messages`."
     },
     {
      "t": "Bebas, urutannya tidak penting",
      "ok": false,
      "why": "Salah. Giliran harus bergantian dan dimulai dari `user`."
     }
    ]
   },
   {
    "q": "Setelah mendapat ringkasan, kamu mengirim request baru yang hanya berisi \"Poin kedua maksudnya apa?\". Apa yang terjadi?",
    "opts": [
     {
      "t": "Claude menjawab dengan tepat karena masih ingat ringkasan sebelumnya",
      "ok": false,
      "why": "Salah. API bersifat stateless, jadi Claude tidak menyimpan apa pun di antara request."
     },
     {
      "t": "API menolak request karena tidak ada riwayat",
      "ok": false,
      "why": "Salah. Request-nya tetap valid. Masalahnya, Claude tidak punya konteks."
     },
     {
      "t": "Claude otomatis mengambil riwayat dari server Anthropic",
      "ok": false,
      "why": "Salah. Riwayat tidak disimpan di server; aplikasimu yang harus mengirimnya."
     },
     {
      "t": "Claude tidak tahu \"poin kedua\" yang mana, karena riwayatnya tidak dikirim",
      "ok": true,
      "why": "Benar. Riwayat yang dikirim adalah satu-satunya ingatan Claude."
     }
    ]
   },
   {
    "q": "Sebuah respons berisi `stop_reason: \"max_tokens\"`. Artinya apa?",
    "opts": [
     {
      "t": "Claude selesai menjawab dengan wajar",
      "ok": false,
      "why": "Salah. Selesai dengan wajar ditandai dengan `end_turn`."
     },
     {
      "t": "Jawaban terpotong karena batas `max_tokens` tercapai",
      "ok": true,
      "why": "Benar. Jangan perlakukan jawaban ini sebagai jawaban yang lengkap."
     },
     {
      "t": "Claude meminta tool",
      "ok": false,
      "why": "Salah. Permintaan tool ditandai dengan `tool_use` (dibahas di topik Apa itu tool)."
     },
     {
      "t": "Request melebihi kuota akun",
      "ok": false,
      "why": "Salah. Masalah kuota muncul sebagai error dari API, bukan sebagai `stop_reason`."
     }
    ]
   },
   {
    "q": "Field mana di respons yang dipakai untuk menghitung biaya sebuah request?",
    "opts": [
     {
      "t": "`content`",
      "ok": false,
      "why": "Salah. `content` berisi jawaban Claude."
     },
     {
      "t": "`stop_reason`",
      "ok": false,
      "why": "Salah. `stop_reason` menjelaskan alasan Claude berhenti menulis."
     },
     {
      "t": "`usage`",
      "ok": true,
      "why": "Benar. `usage` mencatat jumlah token input dan output yang terpakai, yang menjadi dasar biaya."
     },
     {
      "t": "`max_tokens`",
      "ok": false,
      "why": "Salah. `max_tokens` adalah batas yang kamu tetapkan di request, bukan jumlah token yang benar-benar terpakai."
     }
    ]
   }
  ],
  "keep": "Sudah paham bentuk request dan respons? Selanjutnya pelajari Pemilihan model untuk tahu model mana yang dipakai, lalu Apa itu tool untuk melihat bagaimana Claude bisa melakukan lebih dari sekadar menulis teks.",
  "related": [
   "ds-1",
   "d1-8"
  ],
  "file": "topik/ds/01-dasar-claude-api.md"
 },
 "ds-1": {
  "why": "Tanpa tool, Claude hanya bisa menulis teks dari apa yang ada di percakapan. Dengan tool, Claude bisa mencari pesanan, membaca file, atau memproses refund. Domain 2 (18%) seluruhnya tentang tool, dan hampir semua skenario ujian melibatkan agent yang memakai tool. Topik ini menjelaskan cara kerja dasarnya: bagaimana Claude meminta tool dan bagaimana hasilnya dikembalikan.",
  "concepts": [
   {
    "h": "Tool: fungsi yang boleh diminta Claude",
    "def": "**Tool** adalah fungsi di aplikasimu yang kamu perkenalkan ke Claude lewat parameter `tools` di request. Setiap tool punya nama, deskripsi, dan `input_schema`, yaitu aturan bentuk input yang ditulis dalam format **JSON Schema**.",
    "pts": [
     "`name`: nama tool, misalnya `lookup_order`",
     "`description`: penjelasan kapan dan untuk apa tool dipakai. Claude membaca deskripsi ini untuk memilih tool (dibahas di topik Deskripsi tool)",
     "`input_schema`: field apa saja yang dibutuhkan beserta tipenya, misalnya `order_id` bertipe string dan wajib diisi",
     "Isinya bisa apa saja yang bisa dilakukan kodemu: query database, memanggil API lain, membaca file"
    ]
   },
   {
    "h": "tool_use: Claude meminta, bukan menjalankan",
    "def": "Kalau Claude memutuskan butuh tool, responsnya berisi blok **`tool_use`** dengan `id`, `name`, dan `input`, serta `stop_reason: \"tool_use\"`. Claude tidak menjalankan apa pun dan tidak punya akses langsung ke sistemmu. Kodemu yang menjalankan fungsinya.",
    "pts": [
     "`input` sudah berbentuk JSON sesuai `input_schema`, misalnya `{\"order_id\": \"19384\"}`",
     "Satu respons bisa berisi lebih dari satu blok `tool_use`",
     "Karena kodemu yang menjalankan, kodemu bisa memeriksa atau menolak permintaan sebelum dijalankan. Ini dasar topik Gerbang terprogram"
    ]
   },
   {
    "h": "tool_result: mengembalikan hasil ke Claude",
    "def": "Hasil tool dikirim balik ke Claude sebagai pesan `user` berisi blok **`tool_result`**. Blok ini membawa `tool_use_id` yang sama dengan `id` permintaannya, supaya Claude tahu hasil itu milik permintaan yang mana.",
    "pts": [
     "Sebelum `tool_result`, respons Claude yang berisi `tool_use` harus ditambahkan dulu ke riwayat sebagai pesan `assistant`",
     "Kalau tool gagal, tetap kirim `tool_result` berisi keterangan error dengan `is_error: true` (dibahas di topik Error terstruktur)",
     "Setelah menerima hasilnya, Claude bisa menjawab atau meminta tool lain"
    ]
   }
  ],
  "trap": "Mengira Claude menjalankan tool sendiri atau bisa langsung mengakses database dan sistemmu. Semua akses lewat kodemu, artinya kontrol keamanan (izin, validasi, batas) juga ada di kodemu, bukan di prompt.",
  "exIntro": "Contoh pertama memperlihatkan cara mendefinisikan tool. Contoh kedua menelusuri satu putaran lengkap: Claude meminta, kodemu menjalankan, lalu Claude menjawab.",
  "examples": [
   {
    "title": "Mendefinisikan tool lookup_order",
    "ctx": "Toko online ingin Claude bisa mengecek status pesanan pelanggan.",
    "steps": [
     {
      "h": "Tentukan nama dan deskripsi",
      "t": "Nama `lookup_order`, deskripsi \"Mencari status pesanan berdasarkan nomor pesanan. Mengembalikan status, tanggal kirim, dan nominal.\""
     },
     {
      "h": "Tulis input_schema",
      "t": "Satu field `order_id` bertipe string, wajib diisi."
     },
     {
      "h": "Kirim bersama request",
      "t": "Masukkan definisi tool ke parameter `tools`. Claude kini tahu tool ini ada dan boleh memintanya."
     }
    ],
    "code": "{\n  \"name\": \"lookup_order\",\n  \"description\": \"Mencari status pesanan berdasarkan nomor pesanan. Mengembalikan status, tanggal kirim, dan nominal.\",\n  \"input_schema\": {\n    \"type\": \"object\",\n    \"properties\": { \"order_id\": { \"type\": \"string\", \"description\": \"Nomor pesanan, mis. 19384\" } },\n    \"required\": [\"order_id\"]\n  }\n}"
   },
   {
    "title": "Satu putaran tool dari awal sampai akhir",
    "ctx": "Pelanggan bertanya: \"Pesanan #19384 saya sudah dikirim belum?\"",
    "steps": [
     {
      "h": "Claude meminta tool",
      "t": "Respons berisi blok `tool_use` dengan `name: \"lookup_order\"` dan `input: {\"order_id\": \"19384\"}`, serta `stop_reason: \"tool_use\"`."
     },
     {
      "h": "Kodemu menjalankan dan mengembalikan hasil",
      "t": "Fungsi `lookup_order` dijalankan dan menghasilkan `{\"status\": \"dikirim\", \"tanggal_kirim\": \"2026-12-05\"}`. Kodemu menambahkan respons Claude sebagai pesan `assistant`, lalu pesan `user` berisi `tool_result` dengan `tool_use_id` yang sama, dan mengirim request lagi."
     },
     {
      "h": "Claude menjawab",
      "t": "Respons kedua berisi teks \"Pesanan Anda sudah dikirim pada 5 Desember 2026.\" dengan `stop_reason: \"end_turn\"`."
     }
    ],
    "code": "messages += [\n    {\"role\": \"assistant\", \"content\": resp.content},       # berisi blok tool_use\n    {\"role\": \"user\", \"content\": [{\n        \"type\": \"tool_result\",\n        \"tool_use_id\": blok_tool_use.id,                   # id yang sama\n        \"content\": '{\"status\": \"dikirim\", \"tanggal_kirim\": \"2026-12-05\"}'\n    }]},\n]"
   }
  ],
  "quiz": [
   {
    "q": "Siapa yang menjalankan fungsi sebuah tool?",
    "opts": [
     {
      "t": "Claude, di server Anthropic",
      "ok": false,
      "why": "Salah. Claude hanya meminta tool lewat blok `tool_use`; ia tidak menjalankan apa pun."
     },
     {
      "t": "Kode aplikasimu, setelah Claude memintanya",
      "ok": true,
      "why": "Benar. Karena kodemu yang menjalankan, kodemu juga bisa memeriksa atau menolak permintaannya."
     },
     {
      "t": "Database, yang diakses langsung oleh Claude",
      "ok": false,
      "why": "Salah. Claude tidak punya akses langsung ke sistemmu. Semua akses lewat kodemu."
     },
     {
      "t": "Pengguna akhir, lewat antarmuka chat",
      "ok": false,
      "why": "Salah. Pengguna tidak terlibat dalam menjalankan tool."
     }
    ]
   },
   {
    "q": "Bagian mana dari definisi tool yang dibaca Claude untuk memutuskan kapan tool itu dipakai?",
    "opts": [
     {
      "t": "`name` saja",
      "ok": false,
      "why": "Salah. Nama membantu, tapi Claude memilih tool terutama berdasarkan deskripsinya."
     },
     {
      "t": "`input_schema`",
      "ok": false,
      "why": "Salah. Schema menjelaskan bentuk input, bukan kapan tool sebaiknya dipakai."
     },
     {
      "t": "`tool_use_id`",
      "ok": false,
      "why": "Salah. Itu id permintaan di respons, bukan bagian dari definisi tool."
     },
     {
      "t": "`description`",
      "ok": true,
      "why": "Benar. Deskripsi menjelaskan kapan dan untuk apa tool dipakai, dan itulah yang dibaca Claude."
     }
    ]
   },
   {
    "q": "Respons Claude berisi blok `tool_use`. Apa nilai `stop_reason`-nya?",
    "opts": [
     {
      "t": "`\"tool_use\"`",
      "ok": true,
      "why": "Benar. Ini tanda bahwa Claude menunggu hasil tool sebelum melanjutkan."
     },
     {
      "t": "`\"end_turn\"`",
      "ok": false,
      "why": "Salah. `end_turn` berarti Claude sudah selesai menjawab."
     },
     {
      "t": "`\"max_tokens\"`",
      "ok": false,
      "why": "Salah. `max_tokens` berarti jawaban terpotong karena batas panjang."
     },
     {
      "t": "`\"tool_result\"`",
      "ok": false,
      "why": "Salah. `tool_result` adalah jenis blok yang dikirim kodemu, bukan nilai `stop_reason`."
     }
    ]
   },
   {
    "q": "Bagaimana Claude tahu sebuah `tool_result` milik permintaan yang mana?",
    "opts": [
     {
      "t": "Dari urutan pesan saja",
      "ok": false,
      "why": "Salah. Satu respons bisa berisi beberapa `tool_use`, jadi urutan saja tidak cukup."
     },
     {
      "t": "Dari `tool_use_id` yang sama dengan `id` blok `tool_use`",
      "ok": true,
      "why": "Benar. Id inilah yang menghubungkan hasil dengan permintaannya."
     },
     {
      "t": "Dari nama tool yang ditulis di dalam `tool_result`",
      "ok": false,
      "why": "Salah. `tool_result` tidak memakai nama tool sebagai pengenal."
     },
     {
      "t": "Dari system prompt",
      "ok": false,
      "why": "Salah. System prompt berisi instruksi umum, bukan pasangan permintaan dan hasil."
     }
    ]
   },
   {
    "q": "Tool `process_refund` gagal karena layanan pembayaran sedang down. Apa yang sebaiknya dikirim kodemu ke Claude?",
    "opts": [
     {
      "t": "Tidak mengirim apa pun dan mengakhiri percakapan",
      "ok": false,
      "why": "Salah. Claude kehilangan kesempatan menjelaskan masalahnya atau mencoba alternatif."
     },
     {
      "t": "`tool_result` kosong, seolah berhasil",
      "ok": false,
      "why": "Salah. Claude akan mengira refund berhasil dan menyampaikan informasi yang keliru."
     },
     {
      "t": "`tool_result` berisi keterangan error dengan `is_error: true`",
      "ok": true,
      "why": "Benar. Claude jadi tahu tool-nya gagal dan bisa menanggapinya dengan tepat."
     },
     {
      "t": "Pesan `assistant` buatan yang mengatakan refund berhasil",
      "ok": false,
      "why": "Salah. Memalsukan jawaban Claude merusak riwayat dan menyesatkan pelanggan."
     }
    ]
   }
  ],
  "keep": "Perhatikan bahwa satu putaran tool butuh dua request. Bagaimana kalau Claude butuh tiga, lima, atau sepuluh tool berturut-turut? Itulah yang dibahas di Agent vs. chatbot biasa, lalu Agentic loop.",
  "related": [
   "ds-2",
   "d1-0"
  ],
  "file": "topik/ds/02-apa-itu-tool.md"
 },
 "ds-2": {
  "why": "Sertifikasi ini berjudul \"Architect\" karena yang diuji adalah cara merancang sistem dengan Claude, bukan sekadar memanggilnya sekali. Banyak soal menanyakan bentuk sistem yang tepat: cukup satu panggilan, alur tetap, atau agent yang memutuskan sendiri. Memahami bedanya menjelaskan kenapa topik-topik berikutnya ada: loop, anggaran token, gerbang, dan eskalasi.",
  "concepts": [
   {
    "h": "Chatbot: satu request, satu jawaban",
    "def": "Pola paling sederhana: kirim pertanyaan, terima jawaban teks. Claude hanya memakai apa yang ada di riwayat percakapan dan system prompt.",
    "pts": [
     "Cocok untuk tanya jawab, menulis draf, meringkas, dan menerjemahkan",
     "Tidak bisa mengambil data baru atau melakukan aksi di sistem lain",
     "Paling murah, paling cepat, dan paling mudah diuji"
    ]
   },
   {
    "h": "Agent: Claude memutuskan langkah berikutnya",
    "def": "**Agent** adalah sistem di mana Claude, yang diberi akses ke beberapa tool, memutuskan sendiri tool mana yang dipanggil dan kapan, berulang-ulang sampai tugasnya selesai. Perulangan ini disebut **agentic loop**.",
    "pts": [
     "Jumlah langkah tidak diketahui di awal, karena bergantung pada apa yang ditemukan",
     "Claude memakai hasil tool sebelumnya untuk memutuskan langkah berikutnya",
     "Kodemu tetap memegang kendali: menjalankan tool, menghitung anggaran, dan memutuskan kapan berhenti"
    ]
   },
   {
    "h": "Workflow tetap: langkah yang sudah ditentukan",
    "def": "**Workflow tetap** (sering disebut *pipeline* atau *prompt chaining*) adalah serangkaian panggilan ke Claude dengan urutan yang sudah ditentukan di kode, misalnya ekstrak → validasi → simpan. Claude mengerjakan setiap langkah, tapi tidak memilih langkahnya.",
    "pts": [
     "Cocok saat langkahnya selalu sama untuk setiap input",
     "Lebih mudah diprediksi, diuji, dan di-debug daripada agent",
     "Ujian sering menguji kemampuan memilih bentuk paling sederhana yang sudah cukup"
    ]
   }
  ],
  "trap": "Menjadikan semuanya agent, atau bahkan multi-agent, padahal alurnya sudah diketahui. Kalau langkah-langkahnya tetap, workflow tetap biasanya jawaban yang lebih baik: lebih murah, lebih bisa diprediksi, dan lebih mudah diuji.",
  "exIntro": "Untuk memilih bentuk sistem, tanyakan dua hal: apakah butuh data atau aksi dari luar, dan apakah langkahnya bisa ditentukan di awal?",
  "examples": [
   {
    "title": "FAQ jam buka toko",
    "ctx": "Sebuah toko ingin menjawab pertanyaan pelanggan seperti \"Buka jam berapa hari Minggu?\"",
    "steps": [
     {
      "h": "Cek kebutuhan data",
      "t": "Informasinya statis (jam buka, alamat, kebijakan) dan jarang berubah."
     },
     {
      "h": "Cek kebutuhan langkah",
      "t": "Cukup satu jawaban. Tidak ada tool atau aksi yang perlu dijalankan."
     },
     {
      "h": "Pilih bentuk",
      "t": "Chatbot sederhana dengan informasi toko di system prompt. Agent di sini hanya menambah biaya dan risiko tanpa manfaat."
     }
    ]
   },
   {
    "title": "Refund untuk pesanan yang rusak",
    "ctx": "Pelanggan menulis: \"Pesanan saya rusak, saya mau uang kembali.\"",
    "steps": [
     {
      "h": "Cek kebutuhan data",
      "t": "Perlu data pesanan (tanggal kirim, nominal) dan aturan refund, jadi butuh tool seperti `lookup_order`."
     },
     {
      "h": "Cek kebutuhan langkah",
      "t": "Langkahnya bergantung pada temuan. Kalau masih dalam 30 hari, proses refund. Kalau lewat batas, eskalasi ke manusia. Kalau nomor pesanan tidak ada, tanya ulang pelanggan."
     },
     {
      "h": "Pilih bentuk",
      "t": "Agent dengan tool `lookup_order`, `process_refund`, dan `escalate_to_human` di dalam agentic loop. Ini persis skenario Customer Support di ujian."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa ciri utama yang membedakan agent dari chatbot biasa?",
    "opts": [
     {
      "t": "Agent memakai model yang lebih besar",
      "ok": false,
      "why": "Salah. Yang berbeda adalah bentuk sistemnya, bukan modelnya."
     },
     {
      "t": "Agent selalu terdiri dari beberapa subagent",
      "ok": false,
      "why": "Salah. Satu Claude dengan tool di dalam loop sudah termasuk agent."
     },
     {
      "t": "Claude memutuskan sendiri tool apa yang dipanggil dan kapan, berulang sampai tugas selesai",
      "ok": true,
      "why": "Benar. Inilah yang membuat jumlah langkahnya tidak bisa diketahui di awal."
     },
     {
      "t": "Agent tidak butuh system prompt",
      "ok": false,
      "why": "Salah. Agent tetap memakai system prompt seperti chatbot."
     }
    ]
   },
   {
    "q": "Kapan workflow tetap lebih tepat daripada agent?",
    "opts": [
     {
      "t": "Saat langkahnya selalu sama untuk setiap input",
      "ok": true,
      "why": "Benar. Urutan yang tetap lebih mudah diprediksi, diuji, dan di-debug."
     },
     {
      "t": "Saat langkah bergantung pada temuan di tengah jalan",
      "ok": false,
      "why": "Salah. Situasi seperti itu justru cocok untuk agent."
     },
     {
      "t": "Saat sistem butuh data dari luar",
      "ok": false,
      "why": "Salah. Workflow tetap juga bisa mengambil data di salah satu langkahnya. Pembedanya adalah siapa yang menentukan langkah."
     },
     {
      "t": "Saat tugasnya sangat penting",
      "ok": false,
      "why": "Salah. Tingkat kepentingan tidak menentukan bentuk sistem."
     }
    ]
   },
   {
    "q": "Bagaimana sebaiknya chatbot FAQ jam buka toko dibangun?",
    "opts": [
     {
      "t": "Agent dengan tool `get_store_hours`",
      "ok": false,
      "why": "Salah. Informasinya statis, jadi tool dan loop hanya menambah biaya dan risiko."
     },
     {
      "t": "Sistem multi-agent",
      "ok": false,
      "why": "Salah. Ini jauh berlebihan untuk menjawab pertanyaan sederhana."
     },
     {
      "t": "Workflow tetap tiga tahap",
      "ok": false,
      "why": "Salah. Tidak ada tahap yang perlu dipisah, karena satu jawaban sudah cukup."
     },
     {
      "t": "Chatbot sederhana dengan informasi toko di system prompt",
      "ok": true,
      "why": "Benar. Ini bentuk paling sederhana yang sudah cukup."
     }
    ]
   },
   {
    "q": "Dalam sebuah agent, siapa yang memegang kendali kapan loop berhenti dan berapa anggaran tokennya?",
    "opts": [
     {
      "t": "Sepenuhnya Claude",
      "ok": false,
      "why": "Salah. Claude memberi sinyal, tapi kendali dan batasnya ada di kodemu."
     },
     {
      "t": "Kodemu, yang menjalankan loop",
      "ok": true,
      "why": "Benar. Detailnya dibahas di topik Agentic loop dan Token budget."
     },
     {
      "t": "Pengguna akhir",
      "ok": false,
      "why": "Salah. Pengguna tidak mengatur jalannya loop."
     },
     {
      "t": "API Anthropic, secara otomatis",
      "ok": false,
      "why": "Salah. API hanya menjawab satu request; perulangannya ada di kodemu."
     }
    ]
   },
   {
    "q": "Kenapa permintaan refund untuk pesanan rusak cocok ditangani oleh agent?",
    "opts": [
     {
      "t": "Karena pelanggannya sedang kesal",
      "ok": false,
      "why": "Salah. Emosi pelanggan tidak menentukan bentuk sistem."
     },
     {
      "t": "Karena langkahnya bergantung pada temuan, misalnya batas 30 hari menentukan refund atau eskalasi",
      "ok": true,
      "why": "Benar. Langkahnya tidak bisa ditentukan di awal, jadi Claude perlu memutuskan berdasarkan hasil tool."
     },
     {
      "t": "Karena refund selalu butuh beberapa model sekaligus",
      "ok": false,
      "why": "Salah. Satu model dengan tool yang tepat sudah cukup."
     },
     {
      "t": "Karena chatbot tidak bisa menulis dengan sopan",
      "ok": false,
      "why": "Salah. Gaya bahasa tidak ada hubungannya dengan pilihan antara agent dan chatbot."
     }
    ]
   }
  ],
  "keep": "Agent bergantung pada loop yang berjalan berulang-ulang. Lanjut ke Agentic loop untuk melihat bagaimana loop itu dibangun dan kapan harus berhenti.",
  "related": [
   "d1-0",
   "d1-6"
  ],
  "file": "topik/ds/03-agent-vs-chatbot.md"
 }
};
