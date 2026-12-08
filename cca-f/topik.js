// File ini dibuat otomatis oleh scripts/build-topics.mjs dari topik/**/*.md.
// Jangan diedit manual: edit file markdown-nya, lalu jalankan build lagi.
window.TOPIK = {
 "d1-0": {
  "why": "Agentic loop adalah mesin di balik setiap agent yang dibangun dengan Claude. Domain 1 berbobot 27%, bobot terbesar di ujian, dan hampir semua skenario (agent support, sistem riset multi-agent, alat produktivitas developer) berdiri di atas loop ini. Kalau loop-nya salah, misalnya berhenti terlalu cepat, berputar tanpa akhir, atau lupa mengembalikan hasil tool, agent akan terlihat \"bodoh\" padahal modelnya baik-baik saja.",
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
    "def": "**Agentic loop** adalah perulangan di kodemu: kirim riwayat ke Claude, baca responsnya, dan kalau Claude meminta tool, jalankan tool itu lalu kirim hasilnya kembali. Claude tidak menjalankan tool sendiri. Claude hanya meminta, kodemu yang mengeksekusi.",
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
  "keep": "Masih ada bagian yang belum jelas? Baca ulang konsep \"Kapan berhenti\", lalu lanjut ke topik stop_reason untuk melihat semua nilai yang perlu ditangani loop-mu.",
  "related": [
   "d1-1",
   "d1-2"
  ],
  "file": "topik/d1/01-agentic-loop.md"
 }
};
