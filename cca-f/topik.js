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
      "t": "Field `stop_reason` di setiap respons",
      "ok": true,
      "why": "Benar. `stop_reason` adalah kontrak resmi antara Claude dan kodemu."
     },
     {
      "t": "Jumlah putaran yang sudah berjalan",
      "ok": false,
      "why": "Salah. Batas iterasi hanya jaring pengaman, bukan sinyal utama."
     },
     {
      "t": "Kata \"selesai\" atau \"done\" di teks jawaban terakhir Claude",
      "ok": false,
      "why": "Salah. Pemeriksaan teks itu rapuh: Claude bisa menulisnya di tengah pekerjaan, atau tidak menulisnya sama sekali."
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
      "t": "Hentikan loop dan tampilkan teks yang ada, karena Claude dianggap sudah menjawab pertanyaannya",
      "ok": false,
      "why": "Salah. Claude belum selesai; ia sedang menunggu hasil tool."
     },
     {
      "t": "Kirim ulang request yang sama tanpa perubahan, supaya Claude mendapat kesempatan menjawab dengan teks biasa",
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
      "t": "Jaring pengaman untuk menangkap loop yang macet atau berputar terus",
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
      "t": "Karena Claude selalu memeriksa ulang jawabannya tiga kali sebelum mengirim jawaban akhir ke pengguna",
      "ok": false,
      "why": "Salah. Claude tidak punya aturan seperti itu."
     },
     {
      "t": "Karena riwayat harus dikirim tiga kali berturut-turut agar Claude ingat isi percakapan sebelumnya",
      "ok": false,
      "why": "Salah. Riwayat memang dikirim di setiap panggilan, tapi jumlah panggilan ditentukan oleh kebutuhan tool."
     }
    ]
   },
   {
    "q": "Loop berhenti sebelum refund diproses karena kodenya memeriksa `if \"refund\" in text: break`. Apa perbaikan terbaiknya?",
    "opts": [
     {
      "t": "Mengganti kata yang dicari menjadi \"selesai\" atau kata penutup lain yang lebih jarang muncul",
      "ok": false,
      "why": "Salah. Ini masih pemeriksaan teks yang rapuh."
     },
     {
      "t": "Menambah instruksi di system prompt agar Claude tidak pernah menulis kata \"refund\" di tengah jawabannya",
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
 "d1-1": {
  "why": "Di topik Agentic loop, kamu belajar bahwa loop memakai `stop_reason` untuk memutuskan lanjut atau berhenti. Nilainya tidak hanya `end_turn` dan `tool_use`. Kode yang hanya menangani dua nilai itu akan berjalan mulus di demo, lalu diam-diam merusak data di produksi saat jawaban terpotong atau ditolak. Ujian sering menyajikan potongan kode seperti `response.content[0].text` dan menanyakan apa yang salah. Topik ini membahas semua nilai yang perlu ditangani kodemu.",
  "concepts": [
   {
    "h": "Nilai utama: lanjut, selesai, terpotong",
    "def": "Tiga nilai ini muncul paling sering, dan masing-masing menuntut tindakan berbeda dari kodemu.",
    "pts": [
     "`end_turn`: Claude menganggap tugasnya selesai. Ambil jawaban, lalu hentikan loop",
     "`tool_use`: Claude meminta tool. Jalankan, tambahkan `tool_result` ke riwayat, lalu lanjutkan loop",
     "`max_tokens`: jawaban **terpotong** karena batas `max_tokens`. Jangan pernah memprosesnya sebagai jawaban lengkap. Naikkan batasnya, pakai streaming, atau pecah tugasnya"
    ]
   },
   {
    "h": "Nilai lain yang tetap harus ditangani",
    "def": "Selain tiga nilai utama, API punya beberapa nilai lain. Kodemu harus menanganinya secara eksplisit, bukan menganggap setiap nilai yang tidak dikenal sebagai \"selesai\".",
    "pts": [
     "`refusal`: Claude menolak permintaan. Ini penolakan, bukan jawaban, jadi tangani terpisah",
     "`stop_sequence`: Claude berhenti karena menulis salah satu *stop sequence* (teks penanda berhenti) yang kamu tetapkan di request",
     "`pause_turn`: ada tool khusus yang dijalankan di server Anthropic, misalnya web search, dan prosesnya berhenti sejenak. Kirim balik respons itu apa adanya supaya Claude bisa melanjutkan",
     "`model_context_window_exceeded`: respons memenuhi seluruh *context window*, yaitu batas total token yang bisa dibaca dan ditulis model dalam satu request"
    ]
   },
   {
    "h": "Membaca respons dengan aman",
    "def": "Respons berisi daftar blok di `content`, dan blok pertama belum tentu teks. Misalnya, saat fitur *thinking* aktif, blok pemikiran Claude bisa muncul sebelum blok teks.",
    "pts": [
     "Periksa `stop_reason` dulu, baru baca isinya",
     "Cari blok bertipe `text`, jangan langsung mengambil `content[0]`",
     "Siapkan cabang \"lainnya\" yang mencatat log dan mengeskalasi nilai yang tidak terduga"
    ]
   }
  ],
  "trap": "`text = response.content[0].text` tanpa memeriksa `stop_reason`. Kode ini lolos di setiap demo, lalu gagal di produksi saat jawaban terpotong, permintaan ditolak, atau ada blok thinking di depan. Jawaban yang benar selalu bercabang berdasarkan `stop_reason`.",
  "exIntro": "Contoh pertama membangun penanganan yang lengkap. Contoh kedua menelusuri bug nyata akibat jawaban yang terpotong.",
  "examples": [
   {
    "title": "Menangani setiap nilai stop_reason",
    "ctx": "Kamu memperbaiki fungsi yang memanggil Claude untuk menulis ringkasan laporan. Kode lamanya hanya `return response.content[0].text`.",
    "steps": [
     {
      "h": "Cabangkan berdasarkan stop_reason",
      "t": "Ganti baris itu dengan `match` atas `response.stop_reason`, satu cabang untuk setiap nilai yang dikenal."
     },
     {
      "h": "Ambil teks dengan aman",
      "t": "Di cabang `end_turn`, cari blok pertama yang bertipe `text`. Blok thinking yang mungkin muncul lebih dulu tidak akan ikut terbaca."
     },
     {
      "h": "Jangan diamkan sisanya",
      "t": "`max_tokens` ditangani sebagai jawaban terpotong, `refusal` sebagai penolakan, dan nilai lain dicatat lalu dieskalasi, bukan dianggap selesai."
     }
    ],
    "code": "match response.stop_reason:\n    case \"end_turn\":\n        result = next(b.text for b in response.content if b.type == \"text\")\n    case \"max_tokens\":\n        handle_truncation(response)   # jangan diproses sebagai jawaban lengkap\n    case \"tool_use\":\n        run_tool_loop(response)       # lanjutkan loop\n    case \"refusal\":\n        handle_refusal(response)      # penolakan, bukan jawaban\n    case _:\n        log_and_escalate(response)    # nilai baru atau tidak terduga"
   },
   {
    "title": "JSON rusak di pipeline ekstraksi",
    "ctx": "Sebuah pipeline meminta Claude mengeluarkan daftar produk dalam format JSON dengan `max_tokens=1024`. Untuk dokumen panjang, parser kadang gagal dengan error \"unexpected end of input\".",
    "steps": [
     {
      "h": "Cek stop_reason di log",
      "t": "Pada request yang gagal, nilainya `max_tokens`. Artinya JSON terpotong di tengah, karena daftar produknya lebih panjang dari batas."
     },
     {
      "h": "Temukan akar masalah",
      "t": "Kode langsung mem-parse teks tanpa memeriksa `stop_reason`, sehingga jawaban yang terpotong diperlakukan seperti jawaban lengkap."
     },
     {
      "h": "Perbaiki dengan benar",
      "t": "Tambahkan cabang `max_tokens` yang tidak mem-parse hasilnya. Naikkan batasnya atau pecah dokumen menjadi beberapa bagian. Kalau parser kebetulan tidak error, data yang hilang tidak akan pernah ketahuan."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa yang harus dilakukan kode saat `stop_reason` bernilai `max_tokens`?",
    "opts": [
     {
      "t": "Memproses teksnya seperti jawaban lengkap, karena Claude hanya berhenti saat tugasnya sudah selesai",
      "ok": false,
      "why": "Salah. Jawabannya terpotong, jadi memprosesnya bisa merusak data tanpa ketahuan."
     },
     {
      "t": "Menjalankan tool yang diminta",
      "ok": false,
      "why": "Salah. Itu tindakan untuk `tool_use`."
     },
     {
      "t": "Menanganinya sebagai jawaban terpotong: naikkan batas, pakai streaming, atau pecah tugasnya",
      "ok": true,
      "why": "Benar. Jawaban yang terpotong tidak boleh dianggap selesai."
     },
     {
      "t": "Menampilkan pesan penolakan ke pengguna, karena Claude berhenti di tengah jalan berarti ia menolak tugasnya",
      "ok": false,
      "why": "Salah. Penolakan ditandai dengan `refusal`."
     }
    ]
   },
   {
    "q": "Kenapa `response.content[0].text` berbahaya?",
    "opts": [
     {
      "t": "Karena tidak memeriksa `stop_reason`, dan blok pertama belum tentu blok teks",
      "ok": true,
      "why": "Benar. Kode ini gagal saat jawaban terpotong, ditolak, atau ada blok thinking di depan."
     },
     {
      "t": "Karena `content` selalu kosong saat Claude memanggil tool, sehingga indeks 0 tidak ada",
      "ok": false,
      "why": "Salah. `content` berisi blok-blok jawaban."
     },
     {
      "t": "Karena teks harus diambil dari `usage`",
      "ok": false,
      "why": "Salah. `usage` berisi jumlah token, bukan teks."
     },
     {
      "t": "Karena hanya berbahaya di bahasa Python, yang tidak bisa mengakses indeks array kosong",
      "ok": false,
      "why": "Salah. Masalahnya ada di logika, bukan di bahasa pemrograman."
     }
    ]
   },
   {
    "q": "Respons memiliki `stop_reason: \"pause_turn\"`. Apa yang sebaiknya dilakukan?",
    "opts": [
     {
      "t": "Menganggap tugasnya selesai",
      "ok": false,
      "why": "Salah. Prosesnya hanya berhenti sejenak."
     },
     {
      "t": "Menghapus respons itu dari riwayat, lalu mengirim ulang request yang sama dari awal",
      "ok": false,
      "why": "Salah. Claude butuh respons itu untuk melanjutkan."
     },
     {
      "t": "Mengeskalasi ke manusia, karena giliran yang dijeda berarti Claude tidak sanggup menyelesaikannya",
      "ok": false,
      "why": "Salah. Ini bukan masalah, hanya jeda dari tool yang berjalan di server."
     },
     {
      "t": "Mengirim balik respons itu apa adanya supaya Claude melanjutkan",
      "ok": true,
      "why": "Benar. Tool sisi server seperti web search berhenti sejenak, dan kodemu cukup mengirimnya kembali."
     }
    ]
   },
   {
    "q": "Kodemu menerima nilai `stop_reason` yang tidak ada di cabang mana pun. Apa penanganan terbaik?",
    "opts": [
     {
      "t": "Menganggapnya `end_turn`",
      "ok": false,
      "why": "Salah. Menganggap nilai tak dikenal sebagai selesai bisa menyembunyikan masalah."
     },
     {
      "t": "Mencatatnya di log dan mengeskalasi",
      "ok": true,
      "why": "Benar. Cabang \"lainnya\" yang eksplisit mencegah kegagalan diam-diam."
     },
     {
      "t": "Mengulang request yang sama sampai nilainya dikenal",
      "ok": false,
      "why": "Salah. Ini bisa berputar tanpa akhir dan membuang biaya."
     },
     {
      "t": "Mengabaikannya karena jarang terjadi",
      "ok": false,
      "why": "Salah. Kejadian langka justru yang paling sulit dilacak kalau tidak dicatat."
     }
    ]
   },
   {
    "q": "Pipeline JSON sesekali gagal di-parse untuk dokumen panjang, dan log menunjukkan `stop_reason: \"max_tokens\"`. Apa penyebabnya?",
    "opts": [
     {
      "t": "JSON terpotong karena jawabannya melebihi `max_tokens`",
      "ok": true,
      "why": "Benar. Teks berhenti di tengah, sehingga JSON-nya tidak utuh."
     },
     {
      "t": "Tool ekstraksinya error",
      "ok": false,
      "why": "Salah. Tidak ada tool yang terlibat di sini."
     },
     {
      "t": "Claude menolak dokumen yang terlalu panjang dan sengaja berhenti di tengah JSON",
      "ok": false,
      "why": "Salah. Penolakan muncul sebagai `refusal`."
     },
     {
      "t": "Riwayat percakapannya hilang di tengah request, sehingga Claude kehilangan konteks",
      "ok": false,
      "why": "Salah. Masalahnya ada di panjang jawaban, bukan di riwayat."
     }
    ]
   }
  ],
  "keep": "Coba ingat empat nilai: `end_turn` selesai, `tool_use` lanjut, `max_tokens` terpotong, `refusal` ditolak. Berikutnya, topik Token budget membahas cara menjaga loop panjang supaya tidak menghabiskan biaya tanpa batas.",
  "related": [
   "d1-0",
   "d1-2"
  ],
  "file": "topik/d1/02-stop-reason.md"
 },
 "d1-2": {
  "why": "Di topik Agentic loop, kamu melihat bahwa riwayat bertambah panjang di setiap putaran, karena seluruh riwayat dikirim ulang setiap kali. Artinya biaya setiap panggilan berikutnya makin mahal. Loop yang berjalan lama, misalnya agent riset yang memanggil puluhan tool, bisa menghabiskan biaya besar tanpa ada yang sadar. **Token budget** adalah batas jumlah token untuk satu tugas. Ujian menguji satu prinsip: batas itu ditegakkan oleh kodemu, bukan diserahkan ke Claude.",
  "concepts": [
   {
    "h": "Menghitung pemakaian dari usage",
    "def": "Setiap respons membawa field `usage` (dari topik Dasar Claude API) berisi `input_tokens` dan `output_tokens`. Kodemu menjumlahkan keduanya dari setiap respons untuk mengetahui total pemakaian tugas itu.",
    "pts": [
     "Hitung kumulatif: tambahkan `input_tokens + output_tokens` setelah setiap panggilan",
     "`input_tokens` naik setiap putaran karena riwayat makin panjang, jadi panggilan terakhir biasanya yang paling mahal",
     "Hitungan ini terjadi di kodemu, di luar model"
    ]
   },
   {
    "h": "Peringatan lunak di sekitar 80%",
    "def": "Saat total pemakaian mencapai sekitar 80% anggaran, kodemu menyisipkan pesan ke riwayat yang meminta Claude merangkum temuannya dan menutup tugas dalam satu atau dua putaran berikutnya.",
    "pts": [
     "Tujuannya memberi kesempatan menutup dengan rapi, bukan berhenti mendadak",
     "Pesan ini hanya instruksi, jadi Claude belum tentu langsung berhenti",
     "Karena itu peringatan lunak selalu butuh pasangan: batas keras"
    ]
   },
   {
    "h": "Batas keras di 100%",
    "def": "Saat total pemakaian melewati anggaran, kodemu memutus loop secara langsung, apa pun yang sedang dilakukan Claude.",
    "pts": [
     "Ini **penghentian terprogram**: keputusan ada di kode, sehingga pasti terjadi",
     "Jangan pernah mengandalkan Claude untuk berhenti sendiri saat anggaran habis, karena Claude tidak melihat hitungan biayamu",
     "Batas keras melengkapi `stop_reason`: `stop_reason` untuk selesai secara wajar, batas keras untuk mencegah biaya tak terkendali"
    ]
   }
  ],
  "trap": "Opsi yang mengandalkan Claude untuk berhenti sendiri, misalnya \"tambahkan instruksi di system prompt agar berhenti saat token hampir habis\". Instruksi seperti itu tidak menjamin apa pun. Jawaban yang benar memakai peringatan lunak ditambah batas keras yang ditegakkan di kode.",
  "exIntro": "Contoh pertama membangun anggaran dari nol. Contoh kedua menunjukkan kenapa instruksi saja tidak cukup.",
  "examples": [
   {
    "title": "Memasang anggaran 100.000 token di agent riset",
    "ctx": "Agent riset kadang berjalan puluhan putaran untuk topik yang luas. Tim ingin setiap tugas dibatasi 100.000 token.",
    "steps": [
     {
      "h": "Hitung setelah setiap panggilan",
      "t": "Setelah setiap `messages.create`, tambahkan `usage.input_tokens + usage.output_tokens` ke variabel `total`."
     },
     {
      "h": "Peringatan di 80%",
      "t": "Saat `total` melewati 80.000, sisipkan pesan `user` berisi \"PERINGATAN ANGGARAN: rangkum temuanmu dan tutup tugas.\" Claude jadi punya kesempatan menulis ringkasan."
     },
     {
      "h": "Putus di 100%",
      "t": "Saat `total` melewati 100.000, kode langsung keluar dari loop dan menyimpan apa pun yang sudah ada. Keputusan ini tidak menunggu Claude."
     }
    ],
    "code": "MAX_TOKENS = 100_000\ntotal = 0\nwhile True:\n    resp = client.messages.create(...)\n    total += resp.usage.input_tokens + resp.usage.output_tokens\n    if total > MAX_TOKENS:\n        break                                  # batas keras, ditegakkan kode\n    if total > MAX_TOKENS * 0.8:\n        messages.append({\"role\": \"user\",\n            \"content\": \"PERINGATAN ANGGARAN: rangkum temuanmu dan tutup tugas.\"})\n    ..."
   },
   {
    "title": "Tagihan membengkak meski ada instruksi",
    "ctx": "Sebuah tim menulis di system prompt: \"Jangan memakai lebih dari 50.000 token.\" Tagihan bulan itu tetap membengkak karena beberapa tugas berjalan sampai ratusan ribu token.",
    "steps": [
     {
      "h": "Pahami kenapa gagal",
      "t": "Claude tidak menghitung token yang sudah terpakai di panggilan-panggilan sebelumnya. Instruksi di prompt hanya harapan, bukan aturan yang pasti dijalankan."
     },
     {
      "h": "Pindahkan batas ke kode",
      "t": "Hitung `usage` di setiap respons dan putus loop saat melewati 50.000. Sekarang batasnya pasti ditegakkan."
     },
     {
      "h": "Tambahkan peringatan lunak",
      "t": "Sisipkan pesan penutup di sekitar 40.000 (80%) supaya kebanyakan tugas sempat selesai dengan rapi sebelum batas keras."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Dari mana kodemu tahu berapa token yang sudah terpakai?",
    "opts": [
     {
      "t": "Dengan bertanya ke Claude di setiap putaran berapa token yang sudah dipakai sejauh ini",
      "ok": false,
      "why": "Salah. Claude tidak melihat hitungan biayamu, dan jawabannya tidak bisa dijadikan pegangan."
     },
     {
      "t": "Dengan menjumlahkan `usage.input_tokens + usage.output_tokens` dari setiap respons yang diterima",
      "ok": true,
      "why": "Benar. Hitungannya dilakukan oleh kodemu, di luar model."
     },
     {
      "t": "Dari nilai `max_tokens` di request",
      "ok": false,
      "why": "Salah. `max_tokens` adalah batas per jawaban, bukan pemakaian sebenarnya."
     },
     {
      "t": "Dari panjang teks jawaban terakhir",
      "ok": false,
      "why": "Salah. Panjang satu jawaban tidak mencerminkan total pemakaian, terutama input yang terus bertambah."
     }
    ]
   },
   {
    "q": "Kenapa panggilan-panggilan terakhir dalam loop panjang biasanya paling mahal?",
    "opts": [
     {
      "t": "Karena Claude menulis jawaban yang makin panjang di setiap putaran, sehingga `output_tokens` naik",
      "ok": false,
      "why": "Salah. Panjang jawaban tidak selalu naik."
     },
     {
      "t": "Karena harga token naik setiap putaran",
      "ok": false,
      "why": "Salah. Harga per token tetap."
     },
     {
      "t": "Karena riwayat yang dikirim makin panjang, sehingga `input_tokens` terus naik",
      "ok": true,
      "why": "Benar. API stateless, jadi seluruh riwayat dikirim ulang setiap putaran."
     },
     {
      "t": "Karena tool dijalankan berkali-kali",
      "ok": false,
      "why": "Salah. Menjalankan tool terjadi di kodemu dan tidak dihitung sebagai token Claude."
     }
    ]
   },
   {
    "q": "Apa fungsi peringatan lunak di sekitar 80% anggaran?",
    "opts": [
     {
      "t": "Menghentikan loop secara pasti",
      "ok": false,
      "why": "Salah. Itu fungsi batas keras."
     },
     {
      "t": "Menaikkan anggaran secara otomatis kalau tugasnya ternyata lebih besar dari perkiraan",
      "ok": false,
      "why": "Salah. Anggaran tidak berubah."
     },
     {
      "t": "Menggantikan pemeriksaan `stop_reason`",
      "ok": false,
      "why": "Salah. `stop_reason` tetap dipakai untuk selesai secara wajar."
     },
     {
      "t": "Memberi Claude kesempatan merangkum dan menutup tugas dengan rapi",
      "ok": true,
      "why": "Benar. Karena hanya instruksi, ia tetap butuh batas keras sebagai pasangan."
     }
    ]
   },
   {
    "q": "Tim menulis \"Jangan memakai lebih dari 50.000 token\" di system prompt, tapi biaya tetap membengkak. Apa perbaikan yang tepat?",
    "opts": [
     {
      "t": "Menulis instruksi batasnya dengan huruf kapital di system prompt supaya lebih tegas",
      "ok": false,
      "why": "Salah. Instruksi yang lebih tegas tetap tidak menjamin apa pun."
     },
     {
      "t": "Mengganti ke model yang lebih kecil",
      "ok": false,
      "why": "Salah. Ini bisa menurunkan biaya, tapi tetap tidak ada batas yang ditegakkan."
     },
     {
      "t": "Menghitung `usage` di kode dan memutus loop saat melewati 50.000",
      "ok": true,
      "why": "Benar. Batas keras di kode pasti ditegakkan, tidak seperti instruksi."
     },
     {
      "t": "Menurunkan `max_tokens` setiap request",
      "ok": false,
      "why": "Salah. Ini membatasi panjang jawaban per request, bukan total satu tugas, dan bisa memotong jawaban."
     }
    ]
   },
   {
    "q": "Bagaimana hubungan batas keras dengan `stop_reason`?",
    "opts": [
     {
      "t": "Saling melengkapi: `stop_reason` untuk selesai secara wajar, batas keras untuk mencegah biaya tak terkendali",
      "ok": true,
      "why": "Benar. Keduanya menjawab pertanyaan yang berbeda."
     },
     {
      "t": "Batas keras menggantikan `stop_reason`, karena loop cukup berhenti saat anggaran token yang ditentukan sudah habis",
      "ok": false,
      "why": "Salah. Tanpa `stop_reason`, loop tidak tahu kapan tugas selesai secara wajar."
     },
     {
      "t": "`stop_reason` membuat batas keras tidak perlu, karena Claude pasti berhenti sendiri dengan `end_turn` pada akhirnya",
      "ok": false,
      "why": "Salah. Loop bisa terus meminta tool tanpa pernah mencapai `end_turn`."
     },
     {
      "t": "Keduanya hanya dipakai di model Opus",
      "ok": false,
      "why": "Salah. Prinsipnya berlaku untuk semua model."
     }
    ]
   }
  ],
  "keep": "Pola yang perlu diingat: hitung di kode, peringatkan di 80%, putus di 100%. Tahap berikutnya pindah ke desain tool, dimulai dari topik Deskripsi tool = routing.",
  "related": [
   "d1-0",
   "d1-8"
  ],
  "file": "topik/d1/03-token-budget.md"
 },
 "d1-3": {
  "why": "Di topik Jumlah tool per agent, kamu belajar bahwa kebutuhan yang terlalu besar untuk satu agent dipecah ke beberapa **subagent**. Pertanyaannya sekarang: bagaimana subagent-subagent itu bekerja sama? **Hub-and-spoke** adalah arsitektur multi-agent utama di ujian, seperti roda sepeda: satu poros di tengah (hub) dan jari-jari ke luar (spoke). Skenario sistem riset multi-agent hampir seluruhnya berdiri di atas aturan-aturan arsitektur ini.",
  "concepts": [
   {
    "h": "Koordinator mengatur semua komunikasi",
    "def": "Di hub-and-spoke, satu agent **koordinator** (hub) menerima tugas, membaginya, mengirim bagian-bagiannya ke subagent (spoke), lalu menggabungkan hasilnya.",
    "pts": [
     "Subagent **tidak pernah** berbicara langsung satu sama lain. Semua lewat koordinator",
     "Koordinator memecah tugas, memilih subagent, mendelegasikan, menggabungkan hasil, dan menangani error",
     "Karena semua lewat satu titik, alurnya mudah dipantau dan error-nya mudah dikendalikan"
    ]
   },
   {
    "h": "Konteks subagent terisolasi",
    "def": "Setiap subagent punya **jendela konteks terisolasi**. Ia tidak mewarisi riwayat percakapan koordinator.",
    "pts": [
     "Subagent hanya tahu apa yang dikirim di prompt-nya, sama seperti panggilan API baru (ingat: API stateless)",
     "Semua yang dibutuhkan subagent harus dikirim **secara eksplisit**: dokumen, hasil sebelumnya, dan format output",
     "Kirim konteks secukupnya, bukan seluruh riwayat koordinator"
    ]
   },
   {
    "h": "Kapan memakai hub-and-spoke",
    "def": "Arsitektur ini cocok untuk pekerjaan kompleks yang mencakup beberapa bidang. Untuk tugas sederhana di satu bidang, satu agent sudah cukup.",
    "pts": [
     "**Kegagalan terisolasi:** satu subagent crash tidak menjatuhkan koordinator atau subagent lain",
     "**Tool terbatas:** setiap subagent memegang 4–5 tool yang relevan, sehingga pemilihan tool tetap akurat",
     "**Mudah berkembang:** kemampuan baru ditambahkan sebagai subagent baru, tanpa membongkar agent yang sudah ada"
    ]
   }
  ],
  "trap": "Mengirim seluruh riwayat koordinator ke setiap subagent \"supaya tidak ada yang terlewat\", atau berasumsi subagent otomatis tahu konteks koordinator. Jawaban yang benar hampir selalu: kirim konteks minimum yang benar-benar dibutuhkan, secara eksplisit di prompt subagent.",
  "exIntro": "Contoh pertama menelusuri alur sistem riset. Contoh kedua mendiagnosis subagent yang \"tidak tahu apa-apa\".",
  "examples": [
   {
    "title": "Sistem riset dengan tiga subagent",
    "ctx": "Pengguna meminta laporan tentang dampak AI pada industri logistik. Sistemnya punya koordinator dan tiga subagent: pencarian, analisis dokumen, dan penulisan laporan.",
    "steps": [
     {
      "h": "Koordinator memecah tugas",
      "t": "Ia memutuskan perlu mencari sumber, menganalisis temuan, lalu menulis laporan. Setiap bagian dikirim ke subagent yang tepat."
     },
     {
      "h": "Data dioper secara eksplisit",
      "t": "Subagent analisis menerima daftar sumber hasil pencarian di prompt-nya, karena ia tidak bisa melihat percakapan subagent pencarian."
     },
     {
      "h": "Kegagalan terisolasi",
      "t": "Satu sumber gagal dianalisis karena timeout. Koordinator mencatatnya dan tetap meneruskan sumber lain ke subagent penulis. Sistemnya tidak runtuh."
     }
    ],
    "code": "             Koordinator\n           /      |      \\\n   Pencarian   Analisis   Penulisan\n  (web_search) (read_doc) (format_report)"
   },
   {
    "title": "Subagent yang menulis ringkasan kosong",
    "ctx": "Subagent penulis menghasilkan laporan yang isinya umum dan tidak menyebut satu pun temuan riset. Prompt yang dikirim koordinator hanya: \"Tulis laporan berdasarkan temuan tadi.\"",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "\"Temuan tadi\" ada di riwayat koordinator. Subagent penulis punya konteks terisolasi, jadi ia tidak pernah melihat temuan itu."
     },
     {
      "h": "Perbaiki prompt-nya",
      "t": "Kirim temuan secara eksplisit: \"Tulis laporan berdasarkan temuan berikut: [daftar temuan lengkap dengan sumbernya]. Format: [struktur laporan].\""
     },
     {
      "h": "Jangan berlebihan",
      "t": "Tidak perlu mengirim seluruh riwayat koordinator, cukup temuan dan format yang dibutuhkan. Konteks yang ramping juga lebih murah dan lebih fokus."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Di arsitektur hub-and-spoke, bagaimana subagent berkomunikasi satu sama lain?",
    "opts": [
     {
      "t": "Langsung, lewat pesan antar subagent",
      "ok": false,
      "why": "Salah. Subagent tidak pernah berbicara langsung."
     },
     {
      "t": "Lewat koordinator, yang mengatur semua komunikasi",
      "ok": true,
      "why": "Benar. Semua aliran data melewati hub."
     },
     {
      "t": "Lewat riwayat bersama yang dibaca dan ditulis oleh semua subagent",
      "ok": false,
      "why": "Salah. Setiap subagent punya konteks terisolasi."
     },
     {
      "t": "Tidak perlu berkomunikasi, karena semuanya otomatis tersinkron",
      "ok": false,
      "why": "Salah. Tidak ada sinkronisasi otomatis."
     }
    ]
   },
   {
    "q": "Subagent menghasilkan laporan umum karena prompt-nya hanya \"Tulis laporan berdasarkan temuan tadi\". Apa penyebabnya?",
    "opts": [
     {
      "t": "Subagent punya konteks terisolasi dan tidak pernah melihat \"temuan tadi\"",
      "ok": true,
      "why": "Benar. Semua yang dibutuhkan subagent harus dikirim secara eksplisit."
     },
     {
      "t": "Koordinator lupa memberikan tool pencarian, sehingga subagent tidak bisa menemukan temuannya",
      "ok": false,
      "why": "Salah. Masalahnya ada di data, bukan tool."
     },
     {
      "t": "Subagent memakai model yang terlalu kecil untuk memahami instruksi singkat itu",
      "ok": false,
      "why": "Salah. Model mana pun tidak bisa memakai data yang tidak dikirim."
     },
     {
      "t": "Subagent menolak tugasnya",
      "ok": false,
      "why": "Salah. Ia tetap menulis, hanya tanpa data."
     }
    ]
   },
   {
    "q": "Berapa banyak konteks yang sebaiknya dikirim ke subagent?",
    "opts": [
     {
      "t": "Seluruh riwayat koordinator, supaya tidak ada informasi penting yang terlewat oleh subagent",
      "ok": false,
      "why": "Salah. Ini boros dan membuat subagent kurang fokus."
     },
     {
      "t": "Tidak ada, karena subagent otomatis mewarisi seluruh konteks dan riwayat milik koordinatornya",
      "ok": false,
      "why": "Salah. Subagent tidak mewarisi apa pun."
     },
     {
      "t": "Hanya nama tugasnya",
      "ok": false,
      "why": "Salah. Subagent butuh data dan format untuk bekerja."
     },
     {
      "t": "Konteks minimum yang benar-benar dibutuhkan untuk tugasnya, dikirim secara eksplisit",
      "ok": true,
      "why": "Benar. Ramping, fokus, dan lengkap untuk tugas itu."
     }
    ]
   },
   {
    "q": "Satu subagent crash karena timeout. Apa yang terjadi di hub-and-spoke yang dirancang dengan baik?",
    "opts": [
     {
      "t": "Koordinator mencatat kegagalannya, dan subagent lain tetap berjalan",
      "ok": true,
      "why": "Benar. Kegagalan terisolasi ke satu subagent."
     },
     {
      "t": "Seluruh sistem berhenti",
      "ok": false,
      "why": "Salah. Ini justru yang dicegah oleh hub-and-spoke."
     },
     {
      "t": "Semua subagent diulang dari awal supaya hasilnya konsisten satu sama lain",
      "ok": false,
      "why": "Salah. Pekerjaan yang berhasil tidak perlu diulang."
     },
     {
      "t": "Subagent lain otomatis mengambil alih tugasnya tanpa perlu diatur koordinator",
      "ok": false,
      "why": "Salah. Keputusan seperti itu diambil oleh koordinator, bukan terjadi otomatis."
     }
    ]
   },
   {
    "q": "Kapan satu agent sudah cukup, tanpa hub-and-spoke?",
    "opts": [
     {
      "t": "Saat pekerjaan mencakup banyak bidang dengan belasan tool",
      "ok": false,
      "why": "Salah. Ini justru kasus yang tepat untuk hub-and-spoke."
     },
     {
      "t": "Saat beberapa tugas bisa dikerjakan bersamaan",
      "ok": false,
      "why": "Salah. Paralelisme adalah salah satu kekuatan hub-and-spoke."
     },
     {
      "t": "Saat tugasnya sederhana dan hanya di satu bidang",
      "ok": true,
      "why": "Benar. Multi-agent untuk tugas sederhana hanya menambah kerumitan."
     },
     {
      "t": "Tidak pernah, karena multi-agent selalu lebih baik",
      "ok": false,
      "why": "Salah. Multi-agent punya biaya koordinasi."
     }
    ]
   }
  ],
  "keep": "Dua aturan yang harus melekat: semua lewat koordinator, dan subagent hanya tahu apa yang dikirim ke prompt-nya. Berikutnya, topik Subagent & tool Task membahas cara koordinator benar-benar memanggil subagent.",
  "related": [
   "d2-1",
   "d1-4"
  ],
  "file": "topik/d1/04-hub-and-spoke.md"
 },
 "d1-4": {
  "why": "Di topik Hub-and-spoke, kamu belajar bahwa koordinator membagi pekerjaan ke subagent. Di Claude Agent SDK (library yang menjalankan agentic loop untukmu, dari topik Gerbang terprogram), pembagian itu dilakukan lewat tool khusus bernama `Task`. Ujian menguji detail konfigurasi ini, dan juga cara merancang subagent yang baik: apa yang dikirim ke subagent dan apa yang dikembalikannya.",
  "concepts": [
   {
    "h": "Tool Task dan allowedTools",
    "def": "Koordinator memanggil subagent dengan memanggil tool `Task`, sama seperti memanggil tool biasa. Agar bisa melakukannya, `Task` harus ada di daftar tool yang diizinkan untuk koordinator.",
    "pts": [
     "Konfigurasi agent di Agent SDK memakai `AgentDefinition`, berisi `name`, `description`, `system_prompt`, dan `allowed_tools`",
     "`allowed_tools` koordinator harus memuat `\"Task\"`. Kalau tidak, ia tidak bisa memanggil subagent",
     "`allowed_tools` juga menerapkan **prinsip hak minimum** (least privilege): setiap agent hanya mendapat tool yang ia butuhkan"
    ]
   },
   {
    "h": "Prompt subagent harus lengkap",
    "def": "Isi panggilan `Task` adalah prompt untuk subagent. Karena konteks subagent terisolasi, prompt ini adalah satu-satunya informasi yang ia punya.",
    "pts": [
     "Prompt yang buruk: \"Analisis dokumennya.\" Dokumen mana?",
     "Prompt yang baik memuat teks dokumen lengkap, hasil langkah sebelumnya yang relevan, dan format output yang diharapkan",
     "Jangan pernah berasumsi subagent \"pasti sudah tahu\""
    ]
   },
   {
    "h": "Prinsip desain subagent",
    "def": "Subagent yang baik dirancang seperti fungsi yang rapi: jelas tugasnya, jelas input-nya, dan jelas output-nya.",
    "pts": [
     "**Satu tanggung jawab:** misalnya hanya scan keamanan, atau hanya analisis dependensi",
     "**Tool terbatas:** hanya 4–5 tool yang dibutuhkan untuk tugas itu",
     "**Kontrak eksplisit dan timeout:** apa yang dikirim masuk, apa yang dikembalikan, dan batas waktu supaya koordinator tidak menunggu tanpa akhir",
     "**Format hasil seragam:** semua subagent mengembalikan format yang sama, sehingga koordinator bisa menggabungkannya tanpa parsing khusus per subagent"
    ]
   }
  ],
  "trap": "Prompt subagent yang mengandalkan konteks yang \"pasti sudah dia tahu\", misalnya \"lanjutkan analisis tadi\". Subagent hanya tahu isi prompt-nya. Jebakan lain: koordinator tidak bisa memanggil subagent karena `\"Task\"` tidak ada di `allowed_tools`-nya.",
  "exIntro": "Contoh pertama mengonfigurasi koordinator. Contoh kedua memperbaiki prompt subagent yang terlalu tipis.",
  "examples": [
   {
    "title": "Koordinator yang tidak bisa mendelegasikan",
    "ctx": "Tim membuat koordinator riset dengan `allowed_tools=[\"web_search\", \"read_document\"]`. Koordinator itu mengerjakan semuanya sendiri dan tidak pernah memanggil subagent.",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "`\"Task\"` tidak ada di `allowed_tools`, jadi koordinator memang tidak punya cara untuk memanggil subagent."
     },
     {
      "h": "Perbaiki konfigurasinya",
      "t": "Tambahkan `\"Task\"` ke `allowed_tools` koordinator."
     },
     {
      "h": "Rapikan hak aksesnya",
      "t": "Pindahkan `web_search` ke subagent pencarian dan `read_document` ke subagent analisis. Koordinator cukup memegang `Task`, sehingga setiap agent hanya memegang tool yang ia butuhkan."
     }
    ],
    "code": "coordinator = AgentDefinition(\n    name=\"research_coordinator\",\n    description=\"Memecah pertanyaan riset dan mendelegasikan ke subagent\",\n    system_prompt=\"Kamu koordinator riset...\",\n    allowed_tools=[\"Task\"],          # wajib ada agar bisa memanggil subagent\n)\nsearcher = AgentDefinition(\n    name=\"searcher\",\n    description=\"Mencari sumber di web untuk satu subtopik\",\n    system_prompt=\"Kamu peneliti...\",\n    allowed_tools=[\"web_search\"],    # hanya yang dibutuhkan\n)"
   },
   {
    "title": "Subagent analisis yang tidak tahu dokumennya",
    "ctx": "Koordinator memanggil `Task` dengan prompt \"Analisis dokumen yang ditemukan tadi\". Subagent analisis membalas bahwa ia tidak menemukan dokumen apa pun.",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "\"Dokumen yang ditemukan tadi\" ada di riwayat koordinator, bukan di konteks subagent."
     },
     {
      "h": "Tulis prompt lengkap",
      "t": "\"Analisis dokumen berikut. Dokumen: [teks lengkap]. Hasil pencarian sebelumnya: [ringkasan sumber]. Format output: JSON sesuai skema berikut: [skema].\""
     },
     {
      "h": "Seragamkan format",
      "t": "Minta semua subagent analisis mengembalikan skema JSON yang sama, sehingga koordinator bisa langsung menggabungkan hasilnya."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa yang harus ada di `allowed_tools` koordinator agar ia bisa memanggil subagent?",
    "opts": [
     {
      "t": "`\"Subagent\"`",
      "ok": false,
      "why": "Salah. Tool untuk memanggil subagent bernama `Task`."
     },
     {
      "t": "`\"Spawn\"`",
      "ok": false,
      "why": "Salah. Ini bukan nama tool yang dipakai."
     },
     {
      "t": "`\"Task\"`",
      "ok": true,
      "why": "Benar. Tanpa `Task`, koordinator tidak bisa mendelegasikan."
     },
     {
      "t": "Tidak perlu apa pun, karena koordinator otomatis bisa memanggil subagent",
      "ok": false,
      "why": "Salah. Kemampuan itu harus diizinkan secara eksplisit."
     }
    ]
   },
   {
    "q": "Mana prompt subagent yang paling baik?",
    "opts": [
     {
      "t": "\"Analisis dokumennya.\"",
      "ok": false,
      "why": "Salah. Subagent tidak tahu dokumen mana yang dimaksud."
     },
     {
      "t": "\"Lanjutkan pekerjaan tadi.\"",
      "ok": false,
      "why": "Salah. Subagent tidak pernah melihat \"pekerjaan tadi\"."
     },
     {
      "t": "\"Kamu tahu apa yang harus dilakukan. Lanjutkan analisis seperti yang sudah kita bahas, lalu kirim hasilnya.\"",
      "ok": false,
      "why": "Salah. Subagent hanya tahu isi prompt-nya."
     },
     {
      "t": "\"Analisis dokumen berikut: [teks lengkap]. Hasil sebelumnya: [ringkasan]. Format output: [skema].\"",
      "ok": true,
      "why": "Benar. Prompt-nya memuat semua yang dibutuhkan subagent."
     }
    ]
   },
   {
    "q": "Apa yang dimaksud dengan prinsip hak minimum (least privilege) pada `allowed_tools`?",
    "opts": [
     {
      "t": "Setiap agent hanya mendapat tool yang benar-benar ia butuhkan untuk tugasnya",
      "ok": true,
      "why": "Benar. Ini juga menjaga pemilihan tool tetap akurat."
     },
     {
      "t": "Semua agent mendapat tool sesedikit mungkin, maksimal satu tool per agent supaya aman",
      "ok": false,
      "why": "Salah. Jumlahnya disesuaikan dengan tugas, biasanya 4–5."
     },
     {
      "t": "Hanya koordinator yang boleh memakai tool, dan subagent cukup berpikir dengan teks",
      "ok": false,
      "why": "Salah. Subagent juga memakai tool untuk tugasnya."
     },
     {
      "t": "Tool berbahaya disembunyikan dari deskripsi",
      "ok": false,
      "why": "Salah. Ini bukan tentang menyembunyikan deskripsi."
     }
    ]
   },
   {
    "q": "Kenapa semua subagent sebaiknya mengembalikan format hasil yang seragam?",
    "opts": [
     {
      "t": "Supaya hasilnya lebih pendek",
      "ok": false,
      "why": "Salah. Panjang bukan tujuannya."
     },
     {
      "t": "Supaya koordinator bisa menggabungkan hasil tanpa parsing khusus untuk setiap subagent",
      "ok": true,
      "why": "Benar. Format yang seragam menyederhanakan penggabungan."
     },
     {
      "t": "Karena API mewajibkan semua subagent dalam satu sistem memakai format output yang sama persis",
      "ok": false,
      "why": "Salah. Ini prinsip desain, bukan aturan API."
     },
     {
      "t": "Supaya subagent bisa membaca hasil subagent lain secara langsung tanpa melewati koordinator",
      "ok": false,
      "why": "Salah. Subagent tidak berkomunikasi langsung."
     }
    ]
   },
   {
    "q": "Kenapa setiap subagent sebaiknya diberi timeout?",
    "opts": [
     {
      "t": "Supaya koordinator tidak menunggu tanpa akhir kalau subagent macet",
      "ok": true,
      "why": "Benar. Koordinator bisa menangani kegagalan dan melanjutkan."
     },
     {
      "t": "Karena subagent hanya boleh berjalan beberapa detik sebelum API memutusnya secara otomatis",
      "ok": false,
      "why": "Salah. Lamanya disesuaikan dengan tugas."
     },
     {
      "t": "Supaya subagent bekerja lebih cepat",
      "ok": false,
      "why": "Salah. Timeout tidak membuat subagent lebih cepat."
     },
     {
      "t": "Untuk menghemat token di prompt subagent",
      "ok": false,
      "why": "Salah. Timeout tidak berhubungan dengan isi prompt."
     }
    ]
   }
  ],
  "keep": "Bayangkan subagent sebagai rekan kerja baru yang tidak ikut rapat: semua yang ia butuhkan harus ada di pesan yang kamu kirim. Berikutnya, topik Paralel, sekuensial, hybrid membahas kapan subagent dijalankan bersamaan dan kapan bergantian.",
  "related": [
   "d1-3",
   "d1-5"
  ],
  "file": "topik/d1/05-subagent-task.md"
 },
 "d1-5": {
  "why": "Di topik Subagent & tool Task, kamu belajar cara koordinator memanggil subagent. Saat ada beberapa subagent, koordinator harus memutuskan apakah mereka dijalankan bersamaan atau bergantian. Keputusan ini menentukan kecepatan sistem, dan kalau salah, bisa menentukan apakah hasilnya benar. Ujian menyajikan alur kerja dan bertanya pola mana yang tepat. Kuncinya selalu satu: **ketergantungan data**.",
  "concepts": [
   {
    "h": "Sekuensial: langkah berikutnya butuh hasil sebelumnya",
    "def": "**Sekuensial** berarti subagent dijalankan satu per satu, karena setiap langkah membutuhkan output langkah sebelumnya.",
    "pts": [
     "Contoh: riset → analisis → rekomendasi. Analisis tidak bisa dimulai sebelum riset selesai",
     "Koordinator menunggu langkah A selesai, lalu mengirim hasilnya secara eksplisit ke prompt langkah B",
     "Lebih lambat, tapi memang tidak ada cara lain kalau datanya saling bergantung"
    ]
   },
   {
    "h": "Paralel: tugas yang saling lepas",
    "def": "**Paralel** berarti beberapa subagent dijalankan bersamaan, karena tugas-tugasnya tidak saling membutuhkan.",
    "pts": [
     "Contoh: scan lima repository sekaligus. Hasil scan repo A tidak dibutuhkan untuk scan repo B",
     "Caranya: koordinator memanggil beberapa `Task` **dalam satu respons**, dan semuanya berjalan bersamaan",
     "Hasilnya digabung setelah semua selesai. Subagent yang gagal diabaikan, bukan menghancurkan hasil yang lain"
    ]
   },
   {
    "h": "Hybrid: campuran keduanya",
    "def": "**Hybrid** menggabungkan keduanya saat sebagian langkah independen dan sebagian bergantung.",
    "pts": [
     "Contoh: scan paralel lima repo → gabungkan temuan (sekuensial) → tulis laporan akhir",
     "Tentukan polanya per langkah: \"apakah langkah ini butuh hasil langkah lain?\"",
     "Kebanyakan sistem nyata berbentuk hybrid"
    ]
   }
  ],
  "trap": "Dua arah. (1) Menjalankan secara berurutan tugas yang sebenarnya independen, sehingga sistemnya lambat tanpa alasan. (2) Memparalelkan tugas yang saling bergantung, sehingga langkah berikutnya berjalan tanpa data yang dibutuhkannya.",
  "exIntro": "Contoh pertama mempercepat sistem yang terlalu berurutan. Contoh kedua merancang alur hybrid.",
  "examples": [
   {
    "title": "Audit keamanan yang terlalu lambat",
    "ctx": "Koordinator mengaudit lima repository dengan memanggil satu subagent scan, menunggu hasilnya, lalu memanggil scan berikutnya. Audit butuh 50 menit, 10 menit per repo.",
    "steps": [
     {
      "h": "Periksa ketergantungannya",
      "t": "Apakah scan repo B butuh hasil scan repo A? Tidak. Kelima scan saling lepas."
     },
     {
      "h": "Ubah ke paralel",
      "t": "Koordinator memanggil lima `Task` dalam satu respons. Kelimanya berjalan bersamaan."
     },
     {
      "h": "Gabungkan dengan toleran",
      "t": "Setelah semuanya kembali, temuan digabung. Kalau satu scan gagal, hasilnya dicatat sebagai gagal dan empat sisanya tetap dipakai. Audit kini selesai dalam waktu sekitar satu scan."
     }
    ],
    "code": "# Paralel: subtugas independen, dijalankan bersamaan, digabung sekali\nprompts = [scanner_prompt(repo, findings_schema) for repo in repos]\nresults = run_subagents_parallel(prompts, timeout_s=300)\nmerged  = merge_findings([r for r in results if r is not None])  # toleran gagal\n\n# Sekuensial: B butuh output A, jadi A selesai dulu\noutline = run_subagent(outline_prompt(document))\ndraft   = run_subagent(draft_prompt(document, outline))  # outline dikirim eksplisit"
   },
   {
    "title": "Laporan riset pasar",
    "ctx": "Koordinator harus membuat laporan pasar dari tiga sumber: data penjualan, ulasan pelanggan, dan berita kompetitor.",
    "steps": [
     {
      "h": "Langkah independen",
      "t": "Analisis ketiga sumber tidak saling membutuhkan, jadi tiga subagent analisis dijalankan paralel."
     },
     {
      "h": "Langkah yang bergantung",
      "t": "Sintesis membutuhkan ketiga hasil analisis, jadi baru dimulai setelah semuanya selesai. Ketiga hasil dikirim secara eksplisit ke prompt subagent sintesis."
     },
     {
      "h": "Langkah akhir",
      "t": "Penulisan laporan membutuhkan hasil sintesis, jadi berjalan paling akhir. Polanya: paralel → sekuensial → sekuensial, yaitu hybrid."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa pertanyaan kunci untuk memilih antara paralel dan sekuensial?",
    "opts": [
     {
      "t": "Berapa banyak subagent yang tersedia?",
      "ok": false,
      "why": "Salah. Jumlah subagent tidak menentukan polanya."
     },
     {
      "t": "Model apa yang dipakai?",
      "ok": false,
      "why": "Salah. Pilihan model tidak menentukan urutan."
     },
     {
      "t": "Apakah sebuah langkah membutuhkan hasil langkah lain?",
      "ok": true,
      "why": "Benar. Ketergantungan data menentukan polanya."
     },
     {
      "t": "Berapa besar anggaran tokennya?",
      "ok": false,
      "why": "Salah. Anggaran tidak menentukan urutan."
     }
    ]
   },
   {
    "q": "Bagaimana koordinator menjalankan beberapa subagent secara paralel?",
    "opts": [
     {
      "t": "Dengan memanggil beberapa `Task` dalam satu respons",
      "ok": true,
      "why": "Benar. Semuanya lalu berjalan bersamaan."
     },
     {
      "t": "Dengan membuat beberapa koordinator",
      "ok": false,
      "why": "Salah. Satu koordinator cukup."
     },
     {
      "t": "Dengan meminta subagent saling memanggil, sehingga pekerjaannya menyebar",
      "ok": false,
      "why": "Salah. Subagent tidak berkomunikasi langsung."
     },
     {
      "t": "Dengan menaikkan `max_tokens`",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan paralelisme."
     }
    ]
   },
   {
    "q": "Alur riset → analisis → rekomendasi sebaiknya dijalankan dengan pola apa?",
    "opts": [
     {
      "t": "Paralel, supaya lebih cepat",
      "ok": false,
      "why": "Salah. Analisis butuh hasil riset, jadi tidak bisa berjalan bersamaan."
     },
     {
      "t": "Acak, sesuai pilihan koordinator di setiap putaran",
      "ok": false,
      "why": "Salah. Urutannya ditentukan oleh ketergantungan data."
     },
     {
      "t": "Hybrid, karena gabungan paralel dan sekuensial selalu lebih baik dari salah satunya",
      "ok": false,
      "why": "Salah. Hybrid dipakai kalau ada campuran langkah independen dan bergantung."
     },
     {
      "t": "Sekuensial, karena setiap langkah butuh output langkah sebelumnya",
      "ok": true,
      "why": "Benar. Datanya mengalir dari satu langkah ke langkah berikutnya."
     }
    ]
   },
   {
    "q": "Lima scan repository dijalankan satu per satu, dan audit butuh 50 menit. Apa perbaikannya?",
    "opts": [
     {
      "t": "Mengganti ke model yang lebih cepat",
      "ok": false,
      "why": "Salah. Ini membantu sedikit, tapi masalah utamanya adalah pola eksekusi."
     },
     {
      "t": "Menggabungkan kelima repo ke satu prompt raksasa",
      "ok": false,
      "why": "Salah. Ini menimbulkan attention dilution."
     },
     {
      "t": "Menjalankan kelima scan secara paralel, karena saling lepas",
      "ok": true,
      "why": "Benar. Total waktunya kira-kira sama dengan satu scan."
     },
     {
      "t": "Mengurangi jumlah repo yang di-scan",
      "ok": false,
      "why": "Salah. Audit jadi tidak lengkap."
     }
    ]
   },
   {
    "q": "Dalam eksekusi paralel, satu dari lima subagent gagal. Penanganan yang tepat?",
    "opts": [
     {
      "t": "Membatalkan semua hasil dan mengulang dari awal, supaya laporannya tidak setengah jadi",
      "ok": false,
      "why": "Salah. Hasil yang berhasil terbuang percuma."
     },
     {
      "t": "Mencatat kegagalannya dan tetap memakai hasil dari subagent yang berhasil",
      "ok": true,
      "why": "Benar. Kegagalan satu subagent tidak boleh menghancurkan hasil yang lain."
     },
     {
      "t": "Mengabaikannya tanpa mencatat apa pun, karena hasil yang lain sudah cukup",
      "ok": false,
      "why": "Salah. Laporan akhir harus jujur bahwa ada bagian yang gagal."
     },
     {
      "t": "Menghentikan koordinator",
      "ok": false,
      "why": "Salah. Koordinator justru harus menangani kegagalan itu."
     }
    ]
   }
  ],
  "keep": "Gambar alurnya sebagai panah data: kalau ada panah dari A ke B, jalankan berurutan; kalau tidak ada, jalankan bersamaan. Berikutnya, topik Dekomposisi tugas membahas siapa yang menentukan langkah-langkah itu: kamu di awal, atau koordinator saat berjalan.",
  "related": [
   "d1-4",
   "d1-6"
  ],
  "file": "topik/d1/06-paralel-sekuensial-hybrid.md"
 },
 "d1-6": {
  "why": "**Dekomposisi** berarti memecah tugas besar menjadi subtugas. Di topik Prompt chaining, kamu melihat satu cara: langkah-langkahnya ditentukan di awal. Topik ini membandingkannya dengan cara kedua, di mana koordinator menentukan langkah-langkahnya sendiri sambil berjalan. Ujian menguji kapan setiap cara cocok, dan satu jebakan yang sering muncul: memecah pekerjaan terlalu kecil.",
  "concepts": [
   {
    "h": "Pipeline tetap",
    "def": "**Pipeline tetap** adalah urutan tahap yang sudah ditentukan sebelum tugas dimulai. Prompt chaining adalah salah satu bentuknya.",
    "pts": [
     "Contoh: dokumen → ekstrak metadata → ekstrak data → validasi → perkaya → output akhir",
     "Mudah diprediksi, mudah diuji, dan hasilnya bisa direproduksi",
     "Cocok saat struktur tugasnya bisa diketahui di awal, misalnya review dengan template yang sama"
    ]
   },
   {
    "h": "Dekomposisi dinamis",
    "def": "**Dekomposisi dinamis** berarti koordinator merencanakan subtugas saat tugas berjalan, berdasarkan apa yang ia temukan.",
    "pts": [
     "Contoh: \"tambahkan test untuk codebase lama\". Koordinator memetakan struktur dulu, menemukan modul tanpa test, memprioritaskan modul berisiko tinggi, lalu menyesuaikan rencana saat menemukan dependensi tak terduga",
     "Cocok untuk investigasi terbuka yang cakupannya belum diketahui di awal",
     "Lebih boros token, jadi butuh anggaran yang ketat (topik Token budget)"
    ]
   },
   {
    "h": "Jangan memecah terlalu kecil",
    "def": "**Over-decomposition** adalah memecah pekerjaan kecil ke banyak subagent. Setiap subagent menambah biaya koordinasi: prompt yang harus disusun, hasil yang harus digabung, dan panggilan API tambahan.",
    "pts": [
     "Pemecahan bermanfaat kalau memberi isolasi konteks, tool yang lebih fokus, atau eksekusi paralel",
     "Untuk pekerjaan kecil, manfaat itu tidak ada, jadi yang tersisa hanya beban tambahan",
     "Pertanyaan pengujinya: \"Apakah subtugas ini cukup besar untuk mendapat manfaat dari isolasi?\""
    ]
   }
  ],
  "trap": "Over-decomposition: memecah tugas sederhana ke banyak subagent dengan alasan \"lebih modular\". Pemecahan hanya menambah beban tanpa manfaat isolasi. Jebakan kedua: memakai dekomposisi dinamis untuk alur yang langkahnya sudah diketahui, padahal pipeline tetap lebih murah dan lebih mudah diuji.",
  "exIntro": "Contoh pertama memilih antara pipeline tetap dan dinamis. Contoh kedua mengenali over-decomposition.",
  "examples": [
   {
    "title": "Dua tugas, dua pendekatan",
    "ctx": "Tim punya dua kebutuhan: (A) memproses setiap faktur masuk menjadi data akuntansi, dan (B) menyelidiki kenapa performa aplikasi turun sejak rilis minggu lalu.",
    "steps": [
     {
      "h": "Tugas A, faktur",
      "t": "Langkahnya selalu sama untuk setiap faktur: ekstrak, validasi, simpan. Pilih pipeline tetap, karena bisa diprediksi dan diuji."
     },
     {
      "h": "Tugas B, investigasi performa",
      "t": "Langkahnya tergantung temuan. Kalau log menunjukkan query lambat, periksa database. Kalau memori bocor, periksa kode. Pilih dekomposisi dinamis."
     },
     {
      "h": "Pasang pengaman untuk B",
      "t": "Karena dekomposisi dinamis lebih boros token, pasang token budget dengan peringatan lunak dan batas keras."
     }
    ]
   },
   {
    "title": "Delapan subagent untuk satu email",
    "ctx": "Sebuah sistem membalas email pelanggan dengan delapan subagent: pendeteksi bahasa, pendeteksi sentimen, pengekstrak nama, pengekstrak nomor pesanan, pencari pesanan, penyusun draf, pemeriksa tata bahasa, dan pemformat.",
    "steps": [
     {
      "h": "Hitung bebannya",
      "t": "Setiap email butuh delapan panggilan subagent, delapan prompt, dan penggabungan delapan hasil. Biaya dan waktunya jauh di atas tugasnya."
     },
     {
      "h": "Periksa manfaatnya",
      "t": "Sebagian besar langkah itu kecil dan bisa dikerjakan satu agent sekaligus. Tidak ada manfaat isolasi yang berarti."
     },
     {
      "h": "Sederhanakan",
      "t": "Satu agent dengan beberapa tool (misalnya `lookup_order`) membaca email, mencari pesanan, dan menyusun balasan. Pecah lagi hanya kalau nanti ada bagian yang benar-benar butuh isolasi."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Kapan pipeline tetap paling cocok?",
    "opts": [
     {
      "t": "Saat langkah-langkah tugasnya bisa diketahui di awal dan selalu sama",
      "ok": true,
      "why": "Benar. Pipeline tetap mudah diprediksi dan diuji."
     },
     {
      "t": "Saat cakupan tugasnya belum jelas",
      "ok": false,
      "why": "Salah. Untuk itu dekomposisi dinamis lebih tepat."
     },
     {
      "t": "Saat langkah berikutnya tergantung temuan di tengah jalan dan belum bisa ditebak di awal",
      "ok": false,
      "why": "Salah. Ini ciri tugas untuk dekomposisi dinamis."
     },
     {
      "t": "Saat anggaran tokennya tidak terbatas",
      "ok": false,
      "why": "Salah. Anggaran tidak menentukan bentuk dekomposisi."
     }
    ]
   },
   {
    "q": "Apa kelemahan utama dekomposisi dinamis?",
    "opts": [
     {
      "t": "Lebih boros token, sehingga butuh anggaran yang ketat",
      "ok": true,
      "why": "Benar. Perencanaan saat berjalan memakan lebih banyak panggilan."
     },
     {
      "t": "Tidak bisa memakai subagent",
      "ok": false,
      "why": "Salah. Koordinator bisa memanggil subagent sesuai rencananya."
     },
     {
      "t": "Tidak bisa menangani tugas yang kompleks dengan banyak langkah bercabang",
      "ok": false,
      "why": "Salah. Justru cocok untuk investigasi yang kompleks."
     },
     {
      "t": "Selalu lebih lambat dari pipeline tetap karena butuh lebih banyak putaran",
      "ok": false,
      "why": "Salah. Kecepatannya tergantung tugas."
     }
    ]
   },
   {
    "q": "Apa yang dimaksud dengan over-decomposition?",
    "opts": [
     {
      "t": "Memakai terlalu sedikit subagent untuk tugas besar, sehingga satu agent memikul semuanya",
      "ok": false,
      "why": "Salah. Ini kebalikannya."
     },
     {
      "t": "Memberi terlalu banyak tool ke satu agent",
      "ok": false,
      "why": "Salah. Itu everything agent."
     },
     {
      "t": "Memakai dekomposisi dinamis untuk semua tugas, termasuk yang langkahnya sudah jelas",
      "ok": false,
      "why": "Salah. Ini kesalahan pemilihan pendekatan, bukan over-decomposition."
     },
     {
      "t": "Memecah pekerjaan kecil ke banyak subagent sehingga beban koordinasinya lebih besar dari manfaatnya",
      "ok": true,
      "why": "Benar. Tidak ada manfaat isolasi, hanya beban tambahan."
     }
    ]
   },
   {
    "q": "Tugas \"selidiki kenapa performa aplikasi turun\" sebaiknya memakai pendekatan apa?",
    "opts": [
     {
      "t": "Pipeline tetap dengan lima tahap yang sudah ditentukan",
      "ok": false,
      "why": "Salah. Langkah investigasinya tergantung temuan."
     },
     {
      "t": "Dekomposisi dinamis dengan token budget",
      "ok": true,
      "why": "Benar. Koordinator menyesuaikan rencana berdasarkan temuannya."
     },
     {
      "t": "Satu prompt tanpa tool",
      "ok": false,
      "why": "Salah. Investigasi butuh data dari log dan sistem."
     },
     {
      "t": "Batch API",
      "ok": false,
      "why": "Salah. Investigasi interaktif butuh loop tool, yang tidak didukung Batch."
     }
    ]
   },
   {
    "q": "Pemecahan ke subagent bermanfaat kalau memberi apa?",
    "opts": [
     {
      "t": "Lebih banyak panggilan API",
      "ok": false,
      "why": "Salah. Lebih banyak panggilan justru biaya, bukan manfaat."
     },
     {
      "t": "Kode yang terlihat lebih modular dan rapi bagi tim",
      "ok": false,
      "why": "Salah. Tampilan modular saja tidak cukup jadi alasan."
     },
     {
      "t": "Isolasi konteks, tool yang fokus, atau eksekusi paralel",
      "ok": true,
      "why": "Benar. Tanpa salah satu manfaat ini, pemecahan hanya menambah beban."
     },
     {
      "t": "Prompt yang lebih panjang",
      "ok": false,
      "why": "Salah. Panjang prompt bukan manfaat."
     }
    ]
   }
  ],
  "keep": "Dua pertanyaan untuk setiap soal dekomposisi: \"Apakah langkahnya bisa diketahui di awal?\" dan \"Apakah pemecahan ini memberi manfaat isolasi?\" Berikutnya, topik State machine & sesi membahas cara menjaga alur kerja panjang supaya bisa dilanjutkan setelah crash.",
  "related": [
   "d4-2",
   "d1-2"
  ],
  "file": "topik/d1/07-dekomposisi-tugas.md"
 },
 "d1-7": {
  "why": "Alur kerja agent yang panjang, misalnya investigasi yang berjalan berjam-jam, bisa terhenti di tengah jalan karena crash, timeout, atau server yang di-restart. Kalau kondisinya tidak disimpan, semua pekerjaan harus diulang dari nol. Topik ini membahas dua alat. **State machine** memodelkan alur kerja supaya jelas sedang di tahap mana dan bisa dilanjutkan. **Manajemen sesi** mengatur cara melanjutkan atau mencabangkan percakapan. Keduanya muncul di soal tentang keandalan.",
  "concepts": [
   {
    "h": "Alur kerja sebagai state machine",
    "def": "**State machine** memodelkan alur kerja sebagai sekumpulan **state** (kondisi) dan **transisi** (perpindahan antar kondisi).",
    "pts": [
     "Contoh state: `planning`, `executing`, `waiting_for_tool`, `reviewing`, `escalating`, `complete`, `failed`",
     "Transisi digerakkan oleh hal yang pasti: nilai `stop_reason`, hasil tool, dan hasil validasi",
     "**Guard** adalah prasyarat terprogram untuk sebuah transisi, misalnya \"boleh pindah ke `complete` hanya kalau validasi lolos\""
    ]
   },
   {
    "h": "Simpan state, lanjutkan setelah crash",
    "def": "Manfaat terbesar state machine adalah **crash recovery**: kalau state disimpan, alur kerja bisa dilanjutkan dari titik terakhir.",
    "pts": [
     "Simpan state saat ini beserta data pentingnya setiap kali terjadi transisi",
     "Setelah crash, baca state terakhir dan lanjutkan dari sana, bukan dari awal",
     "Tanpa state yang disimpan, satu crash di jam ketiga berarti mengulang tiga jam kerja"
    ]
   },
   {
    "h": "Sesi: resume dan fork",
    "def": "Claude Code (alat coding dari Anthropic yang dibahas di tahap berikutnya) dan Agent SDK menyimpan percakapan sebagai **sesi** yang bisa dilanjutkan atau dicabangkan.",
    "pts": [
     "`claude --resume <nama-sesi>`: melanjutkan sesi sebelumnya dengan riwayat utuh. Risikonya, kalau file sudah berubah sejak sesi itu, hasil tool lama di riwayat bisa basi",
     "`fork_session`: membuat cabang independen dari titik yang sama. Kedua cabang mewarisi konteks sampai titik cabang, lalu berjalan terpisah, dan perubahan di satu cabang tidak kembali ke cabang lain",
     "Kalau hasil tool lama sudah basi, lebih baik mulai sesi baru dengan ringkasan temuan sebelumnya daripada melanjutkan sesi lama"
    ]
   }
  ],
  "trap": "Melanjutkan sesi lama dengan `--resume` setelah banyak file berubah, sehingga Claude bekerja dengan hasil tool yang sudah basi. Jebakan lain: mengira perubahan di sebuah fork akan kembali ke sesi asal. Fork benar-benar independen.",
  "exIntro": "Contoh pertama memodelkan alur refund sebagai state machine. Contoh kedua memilih antara resume, fork, dan sesi baru.",
  "examples": [
   {
    "title": "Alur refund yang tahan crash",
    "ctx": "Agent refund menangani permintaan yang butuh beberapa langkah: verifikasi, cek kebijakan, proses refund, lalu konfirmasi. Saat server di-restart, beberapa refund terproses dua kali karena alurnya dimulai ulang dari awal.",
    "steps": [
     {
      "h": "Definisikan state",
      "t": "`verifying` → `checking_policy` → `processing_refund` → `confirming` → `complete`, ditambah `escalating` dan `failed`."
     },
     {
      "h": "Simpan state di setiap transisi",
      "t": "Setelah `process_refund` berhasil, state `confirming` disimpan bersama ID refund-nya."
     },
     {
      "h": "Lanjutkan dari state terakhir",
      "t": "Setelah restart, agent membaca state `confirming` dan langsung mengirim konfirmasi. Refund tidak diproses dua kali, karena state sudah mencatat bahwa langkah itu selesai."
     }
    ],
    "code": "verifying --(ID terverifikasi)--> checking_policy\nchecking_policy --(memenuhi syarat)--> processing_refund\nchecking_policy --(di luar kebijakan)--> escalating\nprocessing_refund --(tool sukses)--> confirming --> complete\nprocessing_refund --(error tidak bisa diulang)--> failed"
   },
   {
    "title": "Resume, fork, atau sesi baru?",
    "ctx": "Seorang developer menyelidiki bug autentikasi kemarin dalam sesi bernama `investigasi-auth`. Ada tiga situasi berbeda.",
    "steps": [
     {
      "h": "Lanjut besok, kode tidak berubah",
      "t": "Pakai `claude --resume investigasi-auth`. Riwayat dan temuannya masih valid."
     },
     {
      "h": "Ingin membandingkan dua solusi",
      "t": "Pakai `fork_session` dua kali dari titik yang sama, satu untuk pendekatan A dan satu untuk pendekatan B. Keduanya berjalan terpisah tanpa saling memengaruhi."
     },
     {
      "h": "Tim sudah mengubah banyak file sejak kemarin",
      "t": "Hasil baca file di riwayat lama sudah basi. Mulai sesi baru dengan \"Ringkasan temuan sebelumnya: ...\", lalu baca ulang file yang relevan."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa manfaat terbesar memodelkan alur kerja sebagai state machine yang disimpan?",
    "opts": [
     {
      "t": "Membuat prompt lebih pendek",
      "ok": false,
      "why": "Salah. State machine tidak berhubungan dengan panjang prompt."
     },
     {
      "t": "Mengurangi jumlah tool",
      "ok": false,
      "why": "Salah. Jumlah tool tidak berubah."
     },
     {
      "t": "Menggantikan pemeriksaan `stop_reason`",
      "ok": false,
      "why": "Salah. `stop_reason` justru menjadi penggerak transisinya."
     },
     {
      "t": "Alur kerja bisa dilanjutkan dari titik terakhir setelah crash",
      "ok": true,
      "why": "Benar. Inilah crash recovery."
     }
    ]
   },
   {
    "q": "Apa yang menggerakkan transisi antar state?",
    "opts": [
     {
      "t": "Hal yang pasti seperti nilai `stop_reason`, hasil tool, dan hasil validasi",
      "ok": true,
      "why": "Benar. Transisi yang pasti membuat alurnya bisa diprediksi."
     },
     {
      "t": "Tebakan Claude tentang tahap berikutnya, di akhir jawaban",
      "ok": false,
      "why": "Salah. Transisi tidak bergantung pada tebakan."
     },
     {
      "t": "Waktu, misalnya pindah state setiap lima menit",
      "ok": false,
      "why": "Salah. Waktu bukan penggerak transisi."
     },
     {
      "t": "Jumlah token yang terpakai",
      "ok": false,
      "why": "Salah. Token dipakai untuk anggaran, bukan untuk transisi."
     }
    ]
   },
   {
    "q": "Apa yang terjadi pada perubahan di sebuah fork hasil `fork_session`?",
    "opts": [
     {
      "t": "Perubahan otomatis digabung kembali ke sesi asal setelah fork selesai",
      "ok": false,
      "why": "Salah. Fork tidak menggabungkan perubahan kembali."
     },
     {
      "t": "Fork dihapus setelah selesai",
      "ok": false,
      "why": "Salah. Tidak ada aturan seperti itu."
     },
     {
      "t": "Perubahan tetap di fork itu dan tidak kembali ke sesi asal",
      "ok": true,
      "why": "Benar. Fork adalah cabang yang benar-benar independen."
     },
     {
      "t": "Perubahan juga muncul di semua fork lain",
      "ok": false,
      "why": "Salah. Setiap fork terpisah."
     }
    ]
   },
   {
    "q": "Banyak file sudah berubah sejak sesi investigasi kemarin. Langkah apa yang paling tepat?",
    "opts": [
     {
      "t": "Melanjutkan dengan `--resume`, karena riwayatnya masih lengkap dan hasil tool lama masih tersimpan",
      "ok": false,
      "why": "Salah. Hasil tool di riwayat sudah basi."
     },
     {
      "t": "Memakai `fork_session` dari sesi lama",
      "ok": false,
      "why": "Salah. Fork tetap mewarisi hasil tool yang basi."
     },
     {
      "t": "Mengulang seluruh investigasi tanpa informasi apa pun",
      "ok": false,
      "why": "Salah. Temuan sebelumnya masih berguna sebagai ringkasan."
     },
     {
      "t": "Memulai sesi baru dengan ringkasan temuan sebelumnya, lalu membaca ulang file yang relevan",
      "ok": true,
      "why": "Benar. Konteksnya segar dan temuan penting tetap terbawa."
     }
    ]
   },
   {
    "q": "Setelah restart, agent refund memproses refund yang sama dua kali. Apa perbaikan yang tepat?",
    "opts": [
     {
      "t": "Menambah instruksi \"jangan pernah proses refund yang sama dua kali\" di system prompt agent",
      "ok": false,
      "why": "Salah. Instruksi tidak tahu apa yang sudah terjadi sebelum restart."
     },
     {
      "t": "Menyimpan state di setiap transisi dan melanjutkan dari state terakhir setelah restart",
      "ok": true,
      "why": "Benar. State mencatat bahwa refund sudah diproses."
     },
     {
      "t": "Menaikkan batas iterasi",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan restart."
     },
     {
      "t": "Menjalankan semua refund lewat Batch API, supaya setiap refund diproses tepat satu kali saja",
      "ok": false,
      "why": "Salah. Batch tidak menyelesaikan masalah state yang hilang."
     }
    ]
   }
  ],
  "keep": "Kalau sebuah alur kerja terlalu mahal untuk diulang dari awal, simpan state-nya. Tahap berikutnya adalah MCP, dimulai dari topik MCP: tools, resources, prompts.",
  "related": [
   "d1-1",
   "d1-6"
  ],
  "file": "topik/d1/08-state-machine-sesi.md"
 },
 "d1-8": {
  "why": "Di topik Dasar Claude API, setiap request menyebut parameter `model`. Pilihan model menentukan tiga hal sekaligus: seberapa pintar jawabannya, seberapa cepat datangnya, dan berapa biayanya per token (yang tercatat di `usage`). Ujian sering menyajikan sebuah beban kerja lalu menawarkan beberapa model sebagai jawaban. Arsitek yang baik tidak otomatis memilih model terkuat. Ia memilih model yang cukup untuk tugas itu dengan biaya yang masuk akal.",
  "concepts": [
   {
    "h": "Tiga tingkatan model",
    "def": "Claude tersedia dalam tiga tingkatan (tier). Makin tinggi tier-nya, makin mampu modelnya, tapi juga makin lambat dan makin mahal.",
    "pts": [
     "**Haiku:** tercepat dan termurah, untuk tugas sederhana bervolume tinggi yang butuh respons cepat, seperti klasifikasi dan routing (mengarahkan pesan ke antrean yang tepat)",
     "**Sonnet:** seimbang antara kecepatan dan kecerdasan, menjadi andalan default untuk beban produksi standar",
     "**Opus:** paling mampu, untuk penalaran tersulit dan pekerjaan bertahap yang panjang, saat kemampuan lebih penting daripada biaya"
    ]
   },
   {
    "h": "Patokan ke tier tengah",
    "def": "Untuk beban produksi rutin, jawaban paling aman adalah tier tengah (Sonnet). Naik atau turun tier hanya kalau soalnya memberi alasan yang jelas.",
    "pts": [
     "Turun ke Haiku kalau tugasnya sederhana, volumenya sangat besar, dan kecepatan penting",
     "Naik ke Opus kalau tugasnya benar-benar sulit, misalnya penalaran banyak langkah yang rumit",
     "Biaya dihitung per token, jadi selisih harga antar tier berlipat ganda pada volume besar"
    ]
   }
  ],
  "trap": "Soal menggambarkan beban produksi rutin, tapi salah satu opsinya menawarkan model teratas dengan alasan \"kualitas terbaik\". Biasanya yang benar adalah tier tengah, karena disiplin biaya. Model teratas hanya benar kalau soal menekankan penalaran yang memang sulit.",
  "exIntro": "Dua contoh berikut melatih cara membaca petunjuk di soal: volume, kesulitan, dan kebutuhan kecepatan.",
  "examples": [
   {
    "title": "Mengklasifikasi 50.000 tiket support per hari",
    "ctx": "Sebuah perusahaan ingin setiap tiket masuk diberi label kategori (tagihan, pengiriman, akun, lainnya) dalam hitungan detik, supaya langsung masuk ke antrean tim yang tepat.",
    "steps": [
     {
      "h": "Baca petunjuknya",
      "t": "Tugasnya sederhana (memilih satu dari empat label), volumenya sangat besar, dan harus cepat."
     },
     {
      "h": "Cocokkan dengan tier",
      "t": "Ketiga petunjuk itu mengarah ke Haiku, tier tercepat dan termurah untuk klasifikasi dan routing."
     },
     {
      "h": "Cek alasan naik tier",
      "t": "Tidak ada penalaran rumit yang membutuhkan Sonnet atau Opus. Memakai Opus di sini membayar kemampuan yang tidak terpakai, 50.000 kali sehari."
     }
    ],
    "code": "resp = client.messages.create(\n    model=\"claude-haiku-5-5\",\n    max_tokens=10,\n    system=\"Klasifikasikan tiket ke salah satu: tagihan, pengiriman, akun, lainnya. Jawab satu kata.\",\n    messages=[{\"role\": \"user\", \"content\": tiket}],\n)"
   },
   {
    "title": "Asisten yang membantu pelanggan setiap hari",
    "ctx": "Sebuah toko online membangun asisten yang membaca pertanyaan pelanggan dan menjawab berdasarkan kebijakan toko. Opsi jawaban di soal: A) Haiku, B) Sonnet, C) Opus karena \"kualitas terbaik untuk pelanggan\".",
    "steps": [
     {
      "h": "Baca petunjuknya",
      "t": "Ini beban produksi standar. Pertanyaannya bervariasi dan butuh pemahaman yang baik, tapi bukan penalaran yang sangat sulit."
     },
     {
      "h": "Singkirkan jebakannya",
      "t": "Opsi C terdengar meyakinkan, tapi soal tidak menyebut tugas yang benar-benar sulit. Opsi A bisa terlalu lemah untuk pertanyaan yang bervariasi."
     },
     {
      "h": "Pilih tier tengah",
      "t": "Jawabannya B, Sonnet, andalan default untuk beban produksi. Opus baru tepat kalau soal menekankan penalaran sulit atau pekerjaan panjang yang rumit."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Tugas apa yang paling cocok untuk Haiku?",
    "opts": [
     {
      "t": "Memberi label kategori pada puluhan ribu tiket per hari dengan cepat",
      "ok": true,
      "why": "Benar. Tugas sederhana, volume tinggi, dan butuh cepat adalah ciri khas Haiku."
     },
     {
      "t": "Menjawab pertanyaan pelanggan yang bervariasi berdasarkan kebijakan toko",
      "ok": false,
      "why": "Salah. Ini beban produksi standar, dan andalannya adalah Sonnet."
     },
     {
      "t": "Menyusun strategi bisnis multi-tahun dari ratusan dokumen internal perusahaan",
      "ok": false,
      "why": "Salah. Penalaran sulit dan panjang seperti ini adalah wilayah Opus."
     },
     {
      "t": "Semua tugas, karena Haiku paling murah",
      "ok": false,
      "why": "Salah. Murah saja tidak cukup kalau modelnya tidak mampu menyelesaikan tugasnya dengan baik."
     }
    ]
   },
   {
    "q": "Soal menggambarkan beban produksi rutin. Tanpa petunjuk lain, tier mana yang paling aman dipilih?",
    "opts": [
     {
      "t": "Sonnet, tier tengah",
      "ok": true,
      "why": "Benar. Sonnet adalah andalan default untuk beban produksi standar."
     },
     {
      "t": "Opus, karena kualitasnya paling tinggi",
      "ok": false,
      "why": "Salah. Membayar kemampuan teratas untuk tugas rutin melanggar disiplin biaya."
     },
     {
      "t": "Haiku, karena paling murah",
      "ok": false,
      "why": "Salah. Haiku dipilih kalau ada petunjuk tugas sederhana bervolume tinggi, bukan sebagai default."
     },
     {
      "t": "Tidak bisa ditentukan tanpa mencoba ketiganya",
      "ok": false,
      "why": "Salah. Ujian mengharapkan kamu bernalar dari petunjuk di soal, dengan tier tengah sebagai patokan."
     }
    ]
   },
   {
    "q": "Kapan Opus menjadi pilihan yang tepat?",
    "opts": [
     {
      "t": "Saat tugasnya bervolume sangat besar",
      "ok": false,
      "why": "Salah. Volume besar justru membuat biaya per token Opus berlipat ganda."
     },
     {
      "t": "Saat respons harus secepat mungkin",
      "ok": false,
      "why": "Salah. Untuk kecepatan, Haiku yang tercepat."
     },
     {
      "t": "Saat perusahaan ingin hasil yang \"terbaik\" untuk semua tugas, apa pun jenis dan volumenya",
      "ok": false,
      "why": "Salah. Ini alasan yang sering dipakai opsi jebakan."
     },
     {
      "t": "Saat tugasnya butuh penalaran yang benar-benar sulit atau pekerjaan bertahap yang panjang",
      "ok": true,
      "why": "Benar. Di situ kemampuan lebih penting daripada biaya."
     }
    ]
   },
   {
    "q": "Kenapa selisih harga antar tier sangat terasa pada beban bervolume besar?",
    "opts": [
     {
      "t": "Karena model mahal membatasi jumlah request per hari",
      "ok": false,
      "why": "Salah. Ini bukan soal batas request."
     },
     {
      "t": "Karena biaya dihitung per token, sehingga selisih kecil per request berlipat ganda dengan jumlah request",
      "ok": true,
      "why": "Benar. Inilah alasan disiplin biaya penting di beban produksi."
     },
     {
      "t": "Karena model mahal selalu menghasilkan jawaban yang lebih panjang, sehingga jumlah token output-nya berlipat",
      "ok": false,
      "why": "Salah. Panjang jawaban diatur oleh tugas dan `max_tokens`, bukan oleh tier."
     },
     {
      "t": "Karena volume besar hanya bisa diproses oleh Opus, yang punya batas request paling tinggi per menit di semua tier",
      "ok": false,
      "why": "Salah. Tidak ada aturan seperti itu."
     }
    ]
   },
   {
    "q": "Parameter mana di request yang menentukan model yang dipakai?",
    "opts": [
     {
      "t": "`system`",
      "ok": false,
      "why": "Salah. `system` berisi instruksi umum."
     },
     {
      "t": "`max_tokens`",
      "ok": false,
      "why": "Salah. `max_tokens` membatasi panjang jawaban."
     },
     {
      "t": "`messages`",
      "ok": false,
      "why": "Salah. `messages` berisi riwayat percakapan."
     },
     {
      "t": "`model`",
      "ok": true,
      "why": "Benar. Contohnya `model=\"claude-haiku-5-5\"`."
     }
    ]
   }
  ],
  "keep": "Ingat polanya: mulai dari tier tengah, lalu cari petunjuk di soal untuk naik atau turun. Selanjutnya, topik Apa itu tool membahas cara Claude meminta aplikasimu menjalankan fungsi.",
  "related": [
   "ds-0",
   "d1-2"
  ],
  "file": "topik/d1/09-pemilihan-model.md"
 },
 "d1-9": {
  "why": "Sejauh ini kamu sudah melihat pola yang sama muncul beberapa kali. Batas iterasi dan batas token ditegakkan oleh kode, format JSON dijamin oleh skema, dan instruksi di prompt tidak pernah menjadi jaminan. Topik ini merangkum pola itu menjadi **aturan emas** ujian: *penegakan terprogram mengalahkan panduan di prompt*. Kalau sebuah aturan bisnis WAJIB berlaku, misalnya \"refund di atas $500 harus ke manusia\", tempatnya adalah gerbang di kode. Aturan ini muncul di banyak soal dari berbagai domain.",
  "concepts": [
   {
    "h": "Prompt itu probabilistik, kode itu deterministik",
    "def": "Instruksi di system prompt biasanya dipatuhi, tapi tidak selalu. **Deterministik** artinya hasilnya pasti sama setiap kali: kode yang memeriksa `amount > 500` akan selalu menolak $600.",
    "pts": [
     "**Panduan di prompt:** cocok untuk preferensi dan gaya, misalnya \"coba selesaikan sebelum eskalasi\"",
     "**Penegakan terprogram:** wajib untuk aturan dengan akibat finansial, hukum, atau keamanan",
     "**Uji determinisme:** tanyakan \"bisakah solusi ini gagal diam-diam?\" Kalau bisa, aturannya butuh penegakan di kode"
    ]
   },
   {
    "h": "Hook di Agent SDK",
    "def": "**Claude Agent SDK** adalah library dari Anthropic yang menjalankan agentic loop untukmu. Library ini menyediakan **hook**, yaitu fungsi milikmu yang dipanggil otomatis pada titik tertentu di dalam loop.",
    "pts": [
     "**PreToolUse:** berjalan *sebelum* tool dijalankan. Bisa memeriksa input lalu memblokir pemanggilan, misalnya menolak `process_refund` di atas $500 dan mengarahkannya ke eskalasi",
     "**PostToolUse:** berjalan *setelah* tool selesai, sebelum hasilnya masuk ke riwayat. Bisa menormalkan data, misalnya mengubah berbagai format tanggal menjadi `YYYY-MM-DD`",
     "Karena hook adalah kode, aturannya berlaku 100% setiap kali"
    ]
   },
   {
    "h": "Prasyarat: blokir langkah sampai langkah sebelumnya selesai",
    "def": "Gerbang juga bisa menegakkan urutan. Contohnya, `process_refund` diblokir sampai `get_customer` mengembalikan ID pelanggan yang sudah terverifikasi.",
    "pts": [
     "Contoh urutan di prompt (few-shot) tidak menjamin urutan itu diikuti",
     "Gerbang memeriksa kondisi, misalnya \"apakah verifikasi sudah berhasil?\", lalu menolak langkah berikutnya kalau belum",
     "Saat gerbang menolak, kembalikan error yang jelas (seperti di topik Error terstruktur) supaya Claude tahu harus melakukan apa"
    ]
   }
  ],
  "trap": "Menulis \"jangan pernah memproses refund di atas $500\" di system prompt, atau menambahkan contoh refund $600 yang dieskalasi. Kata seperti \"selalu\", \"setiap\", atau \"tidak pernah\" di soal adalah tanda aturan wajib, dan aturan wajib butuh gerbang di kode. Instruksi dan contoh di prompt bersifat probabilistik.",
  "exIntro": "Contoh pertama memasang gerbang batas refund. Contoh kedua menormalkan data dari tool sebelum dibaca Claude.",
  "examples": [
   {
    "title": "Batas refund $500",
    "ctx": "Kebijakan perusahaan: setiap refund di atas $500 harus disetujui manusia. Versi lama menulis aturan ini di system prompt, dan sesekali agent tetap memproses refund $700.",
    "steps": [
     {
      "h": "Kenali sinyalnya",
      "t": "Kata \"setiap\" menunjukkan aturan wajib dengan akibat finansial. Instruksi di prompt tidak cukup."
     },
     {
      "h": "Pasang hook PreToolUse",
      "t": "Sebelum `process_refund` dijalankan, hook memeriksa `amount`. Kalau di atas 500, pemanggilan diblokir."
     },
     {
      "h": "Arahkan, jangan sekadar menolak",
      "t": "Hook mengembalikan pesan jelas bahwa refund ini butuh persetujuan manusia, sehingga Claude memanggil `escalate_to_human`. Aturan kini berlaku setiap kali, tanpa bergantung pada kepatuhan Claude."
     }
    ],
    "code": "# Kode ilustrasi (pseudocode), bukan sintaks persis Agent SDK\n@hook(\"PreToolUse\")\ndef enforce_refund_limit(tool_call):\n    if tool_call.name == \"process_refund\" and tool_call.input[\"amount\"] > 500:\n        return deny(\"Refund di atas $500 wajib disetujui manusia. \"\n                    \"Gunakan escalate_to_human.\")"
   },
   {
    "title": "Format tanggal yang berbeda-beda",
    "ctx": "Agent memakai tiga tool dari sistem berbeda. Satu mengembalikan Unix timestamp (`1741132800`), satu lagi \"Mar 5, 2025\", dan satu lagi `2025-03-05`. Claude kadang salah membandingkan tanggal.",
    "steps": [
     {
      "h": "Pilih titik perbaikan",
      "t": "Instruksi \"ubah semua tanggal ke ISO\" di prompt bergantung pada Claude. Masalahnya ada di data, jadi perbaiki datanya."
     },
     {
      "h": "Pasang hook PostToolUse",
      "t": "Setelah setiap tool selesai, hook mengubah semua tanggal menjadi `YYYY-MM-DD` sebelum hasilnya masuk ke riwayat."
     },
     {
      "h": "Hasilnya",
      "t": "Claude hanya pernah melihat satu format. Normalisasi ada di satu tempat di kode dan berlaku untuk semua tool, termasuk tool dari pihak ketiga."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Agent support harus menyerahkan ke manusia setiap refund di atas $500. Di mana aturan ini sebaiknya ditempatkan?",
    "opts": [
     {
      "t": "Di system prompt: \"Selalu eskalasi refund di atas $500 ke tim keuangan, tanpa pengecualian\"",
      "ok": false,
      "why": "Salah. Instruksi di prompt bersifat probabilistik."
     },
     {
      "t": "Di contoh few-shot yang menunjukkan refund $600 dieskalasi ke manusia",
      "ok": false,
      "why": "Salah. Contoh membantu, tapi tetap tidak menjamin."
     },
     {
      "t": "Di gerbang kode yang memeriksa nominal sebelum tool refund berjalan",
      "ok": true,
      "why": "Benar. Aturan wajib ditegakkan oleh mekanisme, misalnya hook PreToolUse."
     },
     {
      "t": "Di deskripsi tool `process_refund`",
      "ok": false,
      "why": "Salah. Deskripsi membantu Claude memilih tool, tapi tidak bisa menegakkan batas nominal."
     }
    ]
   },
   {
    "q": "Apa beda hook PreToolUse dan PostToolUse?",
    "opts": [
     {
      "t": "PreToolUse berjalan setelah tool selesai, sedangkan PostToolUse berjalan sebelum tool dipanggil",
      "ok": false,
      "why": "Salah. Urutannya terbalik."
     },
     {
      "t": "PreToolUse berjalan sebelum tool dan bisa memblokirnya; PostToolUse berjalan setelah tool, sebelum hasilnya dibaca Claude",
      "ok": true,
      "why": "Benar. Pre untuk mencegah, Post untuk mengolah hasil."
     },
     {
      "t": "Keduanya hanya mencatat log ke file audit, tidak bisa memblokir panggilan tool atau mengubah hasilnya",
      "ok": false,
      "why": "Salah. Pre bisa memblokir, dan Post bisa mengubah hasil."
     },
     {
      "t": "PreToolUse untuk model Haiku, PostToolUse untuk Opus",
      "ok": false,
      "why": "Salah. Hook tidak bergantung pada model."
     }
    ]
   },
   {
    "q": "Tiga tool mengembalikan tanggal dalam format berbeda. Apa solusi yang paling andal?",
    "opts": [
     {
      "t": "Menambahkan instruksi \"ubah semua tanggal ke format ISO 8601\" di system prompt",
      "ok": false,
      "why": "Salah. Ini bergantung pada kepatuhan Claude."
     },
     {
      "t": "Mengganti ke model yang lebih besar",
      "ok": false,
      "why": "Salah. Model yang lebih besar tidak memperbaiki data yang tidak konsisten."
     },
     {
      "t": "Menghapus dua dari tiga tool",
      "ok": false,
      "why": "Salah. Kemampuan agent jadi hilang."
     },
     {
      "t": "Hook PostToolUse yang menormalkan semua tanggal sebelum hasilnya masuk ke riwayat",
      "ok": true,
      "why": "Benar. Normalisasi di satu tempat di kode berlaku untuk semua tool."
     }
    ]
   },
   {
    "q": "`process_refund` tidak boleh berjalan sebelum identitas pelanggan diverifikasi. Bagaimana menegakkannya?",
    "opts": [
     {
      "t": "Gerbang prasyarat yang memblokir `process_refund` sampai `get_customer` mengembalikan ID yang terverifikasi",
      "ok": true,
      "why": "Benar. Urutan wajib ditegakkan oleh kode, bukan oleh contoh."
     },
     {
      "t": "Contoh few-shot yang menunjukkan urutan yang benar: panggil `get_customer` dulu, baru kemudian `process_refund`",
      "ok": false,
      "why": "Salah. Contoh tidak menjamin urutan diikuti."
     },
     {
      "t": "Menulis urutan langkahnya dengan tegas di deskripsi `process_refund`: \"panggil `get_customer` dulu\"",
      "ok": false,
      "why": "Salah. Deskripsi tetap hanya dibaca, bukan ditegakkan."
     },
     {
      "t": "Menaikkan batas iterasi loop",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan urutan langkah."
     }
    ]
   },
   {
    "q": "Kata apa di soal ujian yang menandakan bahwa jawabannya kemungkinan besar penegakan terprogram?",
    "opts": [
     {
      "t": "\"Sebaiknya\" atau \"kalau bisa\", terutama untuk aturan yang menyangkut keamanan dan data pelanggan",
      "ok": false,
      "why": "Salah. Ini menandakan preferensi, dan panduan di prompt sudah cukup."
     },
     {
      "t": "\"Ringkas\" atau \"sopan\"",
      "ok": false,
      "why": "Salah. Ini soal gaya, cocok untuk instruksi di prompt."
     },
     {
      "t": "\"Selalu\", \"setiap\", atau \"tidak pernah\", terutama dengan akibat finansial atau hukum",
      "ok": true,
      "why": "Benar. Aturan wajib butuh mekanisme, bukan instruksi."
     },
     {
      "t": "\"Cepat\" atau \"murah\"",
      "ok": false,
      "why": "Salah. Ini lebih berkaitan dengan pemilihan model."
     }
    ]
   }
  ],
  "keep": "Ini aturan paling penting di seluruh ujian. Setiap kali ragu antara mekanisme dan instruksi, pilih mekanisme untuk aturan yang wajib. Tahap berikutnya pindah ke prompt dan output terstruktur, dimulai dari topik Kriteria eksplisit.",
  "related": [
   "d2-3",
   "d3-4"
  ],
  "file": "topik/d1/10-gerbang-terprogram.md"
 },
 "d2-0": {
  "why": "Di topik Apa itu tool, kamu belajar bahwa setiap tool punya `name`, `description`, dan `input_schema`. Saat agent punya beberapa tool, Claude harus memilih tool yang tepat untuk setiap permintaan. Pemilihan ini disebut **routing**. Kalau routing-nya salah, misalnya Claude membuat pelanggan baru padahal seharusnya mencari pelanggan lama, agent melakukan hal yang salah meskipun loop-nya benar. Domain 2 (Desain tool & MCP) berbobot 18%, dan soal tentang tool yang salah pilih hampir selalu muncul.",
  "concepts": [
   {
    "h": "Deskripsi adalah mekanisme routing utama",
    "def": "Claude memilih tool terutama dengan membaca `description`-nya. Bukan dari nama tool, dan bukan dari petunjuk yang diselipkan di system prompt.",
    "pts": [
     "Nama yang bagus membantu, tapi tidak cukup untuk membedakan dua tool yang mirip",
     "Petunjuk di system prompt seperti \"pakai tool X untuk Y\" adalah tambalan, bukan perbaikan",
     "Kalau Claude salah pilih tool, tempat pertama yang diperbaiki adalah deskripsinya"
    ]
   },
   {
    "h": "Isi deskripsi yang baik",
    "def": "Deskripsi yang baik menjawab pertanyaan yang akan diajukan Claude sebelum memakai tool itu.",
    "pts": [
     "**Tujuan dalam satu kalimat:** apa yang dilakukan tool ini",
     "**Parameter:** tipe, format, dan batasan, misalnya \"customer_id: string, format UUID, wajib\"",
     "**Batas:** apa yang TIDAK dilakukan tool ini dan tool mana yang harus dipakai sebagai gantinya",
     "**Hasil kosong dan error:** bentuk hasil saat tidak ada data dan saat gagal (dibahas di topik Error terstruktur)"
    ]
   },
   {
    "h": "Batas antar tool yang mirip",
    "def": "Salah pilih tool paling sering terjadi pada tool yang mirip, misalnya `search_customers` dan `create_customer`. Kalimat batas (*boundary statement*) mencegah keduanya tertukar.",
    "pts": [
     "Tulis secara eksplisit: \"Gunakan ini untuk MENCARI pelanggan yang sudah ada. Untuk membuat pelanggan baru, gunakan create_customer.\"",
     "Kalimat batas ditulis di kedua tool, supaya kedua arahnya jelas",
     "Satu atau dua contoh pemanggilan juga membantu Claude memahami kapan tool itu dipakai"
    ]
   }
  ],
  "trap": "Memperbaiki salah pilih tool dengan mengganti nama tool, atau dengan menambah aturan di system prompt. Keduanya tidak menyentuh mekanisme routing yang sebenarnya. Jawaban yang benar adalah memperbaiki deskripsinya: tambahkan tujuan yang jelas dan kalimat batas.",
  "exIntro": "Contoh pertama menulis deskripsi yang lengkap. Contoh kedua memperbaiki agent yang sering salah pilih tool.",
  "examples": [
   {
    "title": "Menulis deskripsi search_customers",
    "ctx": "Agent CRM punya tool untuk mencari pelanggan. Deskripsi awalnya hanya \"Cari pelanggan\".",
    "steps": [
     {
      "h": "Tulis tujuannya",
      "t": "\"Mencari data pelanggan yang SUDAH ADA di CRM berdasarkan nama, email, atau wilayah. Mengembalikan maksimal 20 hasil.\""
     },
     {
      "h": "Tambahkan batas",
      "t": "\"Untuk membuat pelanggan baru, gunakan create_customer.\" Kalimat ini mencegah Claude memakai tool pencarian untuk tugas pembuatan, dan sebaliknya."
     },
     {
      "h": "Jelaskan hasil kosong dan error",
      "t": "Tulis bahwa tool mengembalikan `{\"matches\": []}` jika tidak ada yang cocok, dan `{\"error\": \"permission_denied\"}` jika tidak punya akses baca. Dengan ini, Claude bisa membedakan \"tidak ada pelanggan\" dari \"tidak boleh melihat\"."
     }
    ],
    "code": "{\n  \"name\": \"search_customers\",\n  \"description\": \"Mencari data pelanggan yang SUDAH ADA di CRM berdasarkan nama, email, atau wilayah. Mengembalikan maksimal 20 hasil berisi id, nama, email, dan status akun. Untuk membuat pelanggan baru, gunakan create_customer. Mengembalikan {\\\"matches\\\": []} jika tidak ada yang cocok; {\\\"error\\\": \\\"permission_denied\\\"} jika tidak punya akses baca CRM.\",\n  \"input_schema\": {\n    \"type\": \"object\",\n    \"properties\": {\n      \"query\":  { \"type\": \"string\", \"description\": \"Nama, email, atau sebagian teksnya\" },\n      \"region\": { \"type\": \"string\", \"enum\": [\"NA\", \"EMEA\", \"APAC\"] },\n      \"limit\":  { \"type\": \"integer\", \"minimum\": 1, \"maximum\": 20, \"default\": 10 }\n    },\n    \"required\": [\"query\"]\n  }\n}"
   },
   {
    "title": "Agent membuat pelanggan ganda",
    "ctx": "Pengguna menulis \"Cek apakah Budi Santoso sudah terdaftar.\" Agent malah memanggil `create_customer`, sehingga muncul data ganda. Deskripsi kedua tool hanya \"Pelanggan\" dan \"Buat pelanggan\".",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "Kedua deskripsi terlalu singkat. Tidak ada yang menyebut bahwa satu tool untuk mencari dan yang lain untuk membuat, jadi Claude menebak."
     },
     {
      "h": "Tolak tambalan",
      "t": "Mengganti nama menjadi `find_customer_v2` atau menulis \"jangan membuat pelanggan kalau hanya ditanya\" di system prompt tidak memperbaiki sumber masalahnya."
     },
     {
      "h": "Perbaiki deskripsi",
      "t": "Tulis tujuan, parameter, dan kalimat batas di kedua tool. `create_customer` diberi kalimat \"Hanya untuk pelanggan BARU. Cari dulu dengan search_customers untuk menghindari data ganda.\""
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Bagian mana yang menjadi mekanisme utama Claude memilih tool?",
    "opts": [
     {
      "t": "Deskripsi tool",
      "ok": true,
      "why": "Benar. Deskripsi adalah mekanisme routing utama."
     },
     {
      "t": "Urutan tool di daftar `tools`",
      "ok": false,
      "why": "Salah. Urutan bukan dasar pemilihan."
     },
     {
      "t": "Nama tool",
      "ok": false,
      "why": "Salah. Nama membantu, tapi tidak cukup untuk membedakan tool yang mirip."
     },
     {
      "t": "Petunjuk di system prompt",
      "ok": false,
      "why": "Salah. Petunjuk di system prompt hanya tambalan, bukan mekanisme utama."
     }
    ]
   },
   {
    "q": "Apa fungsi kalimat batas (*boundary statement*) dalam deskripsi tool?",
    "opts": [
     {
      "t": "Menyebut apa yang tidak dilakukan tool ini dan tool mana yang dipakai sebagai gantinya",
      "ok": true,
      "why": "Benar. Kalimat ini mencegah tool yang mirip tertukar."
     },
     {
      "t": "Membatasi jumlah karakter deskripsi",
      "ok": false,
      "why": "Salah. Ini bukan soal panjang teks."
     },
     {
      "t": "Membatasi berapa kali tool boleh dipanggil dalam satu percakapan, supaya Claude tidak memakainya berlebihan",
      "ok": false,
      "why": "Salah. Deskripsi tidak menegakkan batas pemanggilan."
     },
     {
      "t": "Menentukan tipe data parameter",
      "ok": false,
      "why": "Salah. Tipe data diatur di `input_schema`."
     }
    ]
   },
   {
    "q": "Agent sering memakai `create_customer` padahal seharusnya `search_customers`. Apa perbaikan terbaik?",
    "opts": [
     {
      "t": "Mengganti nama `create_customer` menjadi `new_customer_record`",
      "ok": false,
      "why": "Salah. Mengganti nama tidak memperbaiki mekanisme routing yang sebenarnya."
     },
     {
      "t": "Menambahkan \"selalu cari pelanggan dulu sebelum membuat yang baru\" di system prompt",
      "ok": false,
      "why": "Salah. Ini tambalan di tempat yang salah."
     },
     {
      "t": "Menghapus `search_customers` supaya Claude tidak perlu memilih di antara dua tool yang mirip",
      "ok": false,
      "why": "Salah. Kemampuan mencari jadi hilang."
     },
     {
      "t": "Memperbaiki deskripsi kedua tool dengan tujuan yang jelas dan kalimat batas",
      "ok": true,
      "why": "Benar. Deskripsi adalah tempat yang tepat untuk memperbaiki salah pilih tool."
     }
    ]
   },
   {
    "q": "Kenapa deskripsi sebaiknya menyebut bentuk hasil kosong dan bentuk error?",
    "opts": [
     {
      "t": "Supaya Claude bisa menjalankan tool sendiri dan menangani error-nya tanpa bantuan kodemu",
      "ok": false,
      "why": "Salah. Claude tidak menjalankan tool. Kodemu yang menjalankannya."
     },
     {
      "t": "Supaya Claude bisa membedakan \"memang tidak ada data\" dari \"gagal mengakses\"",
      "ok": true,
      "why": "Benar. Kedua situasi itu menuntut tindakan yang berbeda."
     },
     {
      "t": "Supaya hasil tool lebih pendek",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan panjang hasil."
     },
     {
      "t": "Karena API menolak definisi tool yang deskripsinya tidak punya bagian tentang error",
      "ok": false,
      "why": "Salah. API tidak mewajibkannya, tapi deskripsi yang baik menyertakannya."
     }
    ]
   },
   {
    "q": "Mana deskripsi yang paling baik untuk tool pencarian pesanan?",
    "opts": [
     {
      "t": "\"Pesanan\"",
      "ok": false,
      "why": "Salah. Terlalu singkat, dan Claude harus menebak kegunaannya."
     },
     {
      "t": "\"Tool yang sangat penting, selalu gunakan ini\"",
      "ok": false,
      "why": "Salah. Tidak menjelaskan tujuan, parameter, maupun batas."
     },
     {
      "t": "\"Mencari pesanan yang sudah ada berdasarkan nomor pesanan (string, misalnya '#19384'). Untuk refund, gunakan process_refund. Mengembalikan `{\"error\": \"not_found\"}` jika pesanan tidak ada.\"",
      "ok": true,
      "why": "Benar. Ada tujuan, format parameter, kalimat batas, dan bentuk error."
     },
     {
      "t": "\"lookup_order_v2_final\"",
      "ok": false,
      "why": "Salah. Ini nama, bukan deskripsi."
     }
    ]
   }
  ],
  "keep": "Saat menemukan soal tentang tool yang salah pilih, tanyakan dulu: \"Apakah deskripsinya sudah jelas dan punya kalimat batas?\" Berikutnya, topik Jumlah tool per agent membahas kenapa terlalu banyak tool juga membuat Claude salah pilih.",
  "related": [
   "ds-1",
   "d2-1"
  ],
  "file": "topik/d2/01-deskripsi-tool.md"
 },
 "d2-1": {
  "why": "Di topik Deskripsi tool = routing, kamu belajar bahwa Claude memilih tool dengan membaca deskripsinya. Makin banyak tool yang harus dibandingkan, makin besar peluang Claude salah pilih, sebaik apa pun deskripsinya. Godaan saat membangun agent adalah terus menambah tool sampai satu agent bisa melakukan segalanya. Ujian menguji apakah kamu tahu batas yang andal dan solusinya saat kemampuan yang dibutuhkan lebih banyak.",
  "concepts": [
   {
    "h": "Rentang yang andal: 4–5 tool",
    "def": "Satu agent paling andal memilih tool saat jumlahnya sekitar 4–5.",
    "pts": [
     "Akurasi pemilihan menurun cukup tajam seiring bertambahnya jumlah tool",
     "Di sekitar 18 tool atau lebih, Claude mulai salah mengarahkan panggilan",
     "Setiap tool tambahan juga memakan token, karena semua definisi tool dikirim di setiap request"
    ]
   },
   {
    "h": "Anti-pattern \"everything agent\"",
    "def": "**Everything agent** adalah satu agent yang diberi semua tool sekaligus: CRM, pembayaran, pengiriman, email, laporan, dan seterusnya.",
    "pts": [
     "Terlihat praktis karena hanya ada satu agent yang perlu dikelola",
     "Pada praktiknya pemilihan tool jadi tidak andal, terutama antar tool yang mirip",
     "Memperbaiki deskripsi saja tidak cukup kalau jumlah tool-nya memang terlalu banyak"
    ]
   },
   {
    "h": "Solusinya: pecah menjadi subagent",
    "def": "**Subagent** adalah agent lain yang lebih kecil, dengan tugas khusus dan set tool-nya sendiri. Sebuah agent utama membagi pekerjaan ke subagent yang tepat. Detail cara kerjanya dibahas di tahap Multi-agent.",
    "pts": [
     "Kelompokkan tool berdasarkan bidang kerja, misalnya subagent pesanan dan subagent tagihan",
     "Setiap subagent hanya memegang 4–5 tool yang relevan dengan tugasnya",
     "Hasilnya setiap keputusan pemilihan tool jadi lebih sederhana dan lebih akurat"
    ]
   }
  ],
  "trap": "Opsi yang memuat semua tool ke satu agent dengan alasan \"lebih sederhana\" atau \"Claude cukup pintar untuk memilih\". Jawaban yang benar adalah memecah menjadi subagent dengan set tool yang terbatas.",
  "exIntro": "Contoh pertama mendiagnosis agent dengan terlalu banyak tool. Contoh kedua menunjukkan cara memecahnya.",
  "examples": [
   {
    "title": "Agent operasional dengan 22 tool",
    "ctx": "Sebuah tim memberi satu agent 22 tool, mulai dari `lookup_order` sampai `generate_monthly_report`. Sejak tool ke-15 ditambahkan, agent mulai memanggil `cancel_order` saat pelanggan hanya ingin melacak paket.",
    "steps": [
     {
      "h": "Hitung jumlah tool",
      "t": "22 tool jauh di atas rentang andal 4–5, dan sudah melewati titik sekitar 18 di mana salah pilih mulai sering terjadi."
     },
     {
      "h": "Cek deskripsi",
      "t": "Deskripsi sudah cukup baik, jadi masalah utamanya bukan deskripsi. Masalahnya adalah jumlah pilihan."
     },
     {
      "h": "Tentukan arah perbaikan",
      "t": "Kurangi jumlah tool yang harus dipilih oleh satu agent, bukan menambah aturan di system prompt."
     }
    ]
   },
   {
    "title": "Memecah agent menjadi subagent",
    "ctx": "Tim yang sama memutuskan merancang ulang agent-nya.",
    "steps": [
     {
      "h": "Kelompokkan berdasarkan bidang",
      "t": "Tool pesanan (`lookup_order`, `track_shipment`, `cancel_order`), tool tagihan (`get_invoice`, `process_refund`), dan tool laporan."
     },
     {
      "h": "Buat subagent per kelompok",
      "t": "Setiap subagent hanya memegang tool di kelompoknya, sekitar 4–5 tool."
     },
     {
      "h": "Biarkan agent utama membagi tugas",
      "t": "Agent utama menentukan subagent mana yang menangani permintaan. Pelacakan paket kini hanya memilih di antara beberapa tool pesanan, sehingga `cancel_order` jauh lebih kecil kemungkinannya terpilih secara keliru."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Berapa jumlah tool per agent yang dianggap rentang andal?",
    "opts": [
     {
      "t": "1 tool",
      "ok": false,
      "why": "Salah. Satu tool terlalu membatasi kemampuan agent."
     },
     {
      "t": "4–5 tool",
      "ok": true,
      "why": "Benar. Di rentang ini pemilihan tool tetap akurat."
     },
     {
      "t": "15–20 tool",
      "ok": false,
      "why": "Salah. Di sekitar 18 tool, Claude mulai salah pilih."
     },
     {
      "t": "Tidak ada batas, selama deskripsinya bagus",
      "ok": false,
      "why": "Salah. Deskripsi yang baik membantu, tapi tidak menghapus efek jumlah tool."
     }
    ]
   },
   {
    "q": "Apa yang terjadi saat agent memiliki sekitar 18 tool atau lebih?",
    "opts": [
     {
      "t": "Agent menjadi lebih akurat karena pilihannya lebih banyak",
      "ok": false,
      "why": "Salah. Lebih banyak pilihan justru menurunkan akurasi."
     },
     {
      "t": "API menolak request",
      "ok": false,
      "why": "Salah. API tidak menolak, tapi kualitas pemilihan turun."
     },
     {
      "t": "Claude otomatis membuat subagent sendiri untuk tool tambahan",
      "ok": false,
      "why": "Salah. Pemecahan ke subagent adalah keputusan desainmu."
     },
     {
      "t": "Claude mulai salah mengarahkan panggilan tool",
      "ok": true,
      "why": "Benar. Akurasi pemilihan menurun seiring bertambahnya tool."
     }
    ]
   },
   {
    "q": "Apa yang dimaksud dengan \"everything agent\"?",
    "opts": [
     {
      "t": "Agent yang bisa menjawab pertanyaan apa pun tanpa tool",
      "ok": false,
      "why": "Salah. Ini bukan soal pengetahuan umum."
     },
     {
      "t": "Agent yang memakai model Opus",
      "ok": false,
      "why": "Salah. Ini bukan soal pilihan model."
     },
     {
      "t": "Satu agent yang diberi semua tool sekaligus untuk semua tugas",
      "ok": true,
      "why": "Benar. Ini anti-pattern karena pemilihan tool jadi tidak andal."
     },
     {
      "t": "Agent yang terhubung ke semua pengguna",
      "ok": false,
      "why": "Salah. Ini bukan soal jumlah pengguna."
     }
    ]
   },
   {
    "q": "Sistem butuh 20 kemampuan berbeda. Apa desain yang tepat?",
    "opts": [
     {
      "t": "Memecahnya menjadi beberapa subagent, masing-masing dengan 4–5 tool yang relevan",
      "ok": true,
      "why": "Benar. Setiap keputusan pemilihan tool jadi lebih sederhana."
     },
     {
      "t": "Satu agent dengan 20 tool dan deskripsi yang sangat panjang",
      "ok": false,
      "why": "Salah. Jumlah pilihan tetap terlalu banyak."
     },
     {
      "t": "Satu agent dengan 20 tool, plus daftar aturan pemilihan tool yang lengkap dan tegas di system prompt",
      "ok": false,
      "why": "Salah. Aturan di prompt tidak mengatasi masalah jumlah tool."
     },
     {
      "t": "Menggabungkan 20 kemampuan menjadi satu tool raksasa",
      "ok": false,
      "why": "Salah. Tool raksasa membuat input dan tujuannya kabur, sehingga Claude sulit memakainya dengan benar."
     }
    ]
   },
   {
    "q": "Kenapa menambah tool juga menambah biaya setiap request?",
    "opts": [
     {
      "t": "Karena semua definisi tool dikirim di setiap request dan dihitung sebagai token input",
      "ok": true,
      "why": "Benar. Makin banyak tool, makin banyak token di setiap panggilan."
     },
     {
      "t": "Karena tool hanya tersedia di model yang lebih mahal",
      "ok": false,
      "why": "Salah. Tool bisa dipakai di semua tier model."
     },
     {
      "t": "Karena setiap tool yang ditambahkan langsung dijalankan sekali saat request dikirim ke API",
      "ok": false,
      "why": "Salah. Tool hanya dijalankan saat Claude memintanya."
     },
     {
      "t": "Karena Anthropic menagih biaya tetap untuk setiap tool yang didaftarkan, di luar biaya token",
      "ok": false,
      "why": "Salah. Biaya dihitung dari token, bukan dari jumlah tool yang didaftarkan."
     }
    ]
   }
  ],
  "keep": "Saat soal menyebut agent dengan belasan tool yang sering salah pilih, pikirkan dulu soal pemecahan ke subagent. Berikutnya, topik tool_choice membahas cara mengatur apakah Claude wajib memanggil tool.",
  "related": [
   "d2-0",
   "d1-3"
  ],
  "file": "topik/d2/02-jumlah-tool.md"
 },
 "d2-2": {
  "why": "Secara default, Claude sendiri yang memutuskan apakah akan memanggil tool atau langsung menjawab dengan teks. Kadang kamu butuh kepastian, misalnya pipeline yang harus selalu menerima data dalam bentuk JSON yang sesuai skema. Parameter `tool_choice` mengatur seberapa wajib Claude memanggil tool. Ujian sering bertanya \"bagaimana memastikan Claude selalu mengembalikan JSON terstruktur?\", dan jawabannya selalu berupa mekanisme seperti ini, bukan instruksi di prompt.",
  "concepts": [
   {
    "h": "Tiga nilai tool_choice",
    "def": "`tool_choice` adalah parameter request yang menentukan apakah Claude boleh, wajib, atau wajib memakai tool tertentu.",
    "pts": [
     "`{\"type\": \"auto\"}`: Claude boleh menjawab dengan teks ATAU memanggil tool. Ini default, cocok saat Claude perlu memutuskan sendiri",
     "`{\"type\": \"any\"}`: Claude WAJIB memanggil salah satu tool, tapi boleh memilih yang mana",
     "`{\"type\": \"tool\", \"name\": \"extract_data\"}`: Claude WAJIB memanggil tool itu. Ini cara klasik memaksa output terstruktur"
    ]
   },
   {
    "h": "Memaksa output terstruktur lewat tool",
    "def": "Trik klasiknya: buat tool yang `input_schema`-nya adalah bentuk data yang kamu inginkan, lalu paksa Claude memanggilnya. Input yang ditulis Claude untuk tool itu adalah data terstrukturmu.",
    "pts": [
     "Kodemu tidak perlu menjalankan apa pun. Cukup ambil `input` dari blok `tool_use`",
     "Skema JSON memastikan bentuk datanya, misalnya field wajib dan tipe data",
     "Alternatif modern: **structured outputs**, fitur API yang menjamin jawaban sesuai skema JSON lewat *constrained decoding* (misalnya `strict: true` pada tool). Detailnya dibahas di tahap Prompt & output terstruktur"
    ]
   },
   {
    "h": "Mekanisme, bukan instruksi",
    "def": "Instruksi seperti \"selalu jawab dalam JSON\" di system prompt hanya memberi peluang besar, bukan jaminan. Format yang wajib benar harus dijamin oleh mekanisme.",
    "pts": [
     "Beberapa model terbaru menolak pemaksaan tool (`any` atau `tool` bernama) dengan error 400. Untuk model itu, Anthropic menyarankan structured outputs, atau `auto` ditambah tool yang `strict`",
     "Prinsip ujiannya tetap sama: jaminan format datang dari mekanisme",
     "Skema menjamin bentuk data, tapi tidak menjamin isinya benar. Nilai yang keliru tetap perlu dicek dengan cara lain"
    ]
   }
  ],
  "trap": "\"Tambahkan 'selalu jawab dalam JSON' ke system prompt.\" Ini opsi jebakan. Jawaban yang benar adalah mekanisme: tool dengan skema JSON yang dipaksa lewat `tool_choice`, atau structured outputs.",
  "exIntro": "Contoh pertama memaksa ekstraksi data lewat tool. Contoh kedua memilih nilai `tool_choice` yang tepat untuk situasi berbeda.",
  "examples": [
   {
    "title": "Ekstraksi data faktur yang selalu berbentuk JSON",
    "ctx": "Pipeline akuntansi menerima faktur dalam bentuk teks dan butuh `nomor`, `tanggal`, dan `total` dalam format yang selalu sama. Versi lamanya meminta \"jawab dalam JSON\" di prompt, dan sesekali Claude menambahkan kalimat pembuka sehingga parser gagal.",
    "steps": [
     {
      "h": "Definisikan tool sebagai skema",
      "t": "Buat tool `extract_invoice` dengan `input_schema` berisi ketiga field dan tandai semuanya sebagai `required`."
     },
     {
      "h": "Paksa pemanggilannya",
      "t": "Kirim request dengan `tool_choice={\"type\": \"tool\", \"name\": \"extract_invoice\"}`. Claude tidak punya pilihan selain memanggil tool itu."
     },
     {
      "h": "Ambil datanya",
      "t": "Baca `input` dari blok `tool_use`. Tidak ada teks pembuka lagi yang merusak parser, karena datanya sudah terstruktur."
     }
    ],
    "code": "resp = client.messages.create(\n    model=\"claude-sonnet-5-5\", max_tokens=1024,\n    tools=[{\n        \"name\": \"extract_invoice\",\n        \"description\": \"Menyimpan data faktur yang diekstrak dari teks.\",\n        \"input_schema\": {\n            \"type\": \"object\",\n            \"properties\": {\n                \"nomor\":   {\"type\": \"string\"},\n                \"tanggal\": {\"type\": \"string\", \"description\": \"Format YYYY-MM-DD\"},\n                \"total\":   {\"type\": \"number\"}\n            },\n            \"required\": [\"nomor\", \"tanggal\", \"total\"]\n        }\n    }],\n    tool_choice={\"type\": \"tool\", \"name\": \"extract_invoice\"},\n    messages=[{\"role\": \"user\", \"content\": teks_faktur}],\n)\ndata = next(b.input for b in resp.content if b.type == \"tool_use\")"
   },
   {
    "title": "Memilih nilai tool_choice untuk tiga situasi",
    "ctx": "Kamu merancang tiga fitur yang berbeda dan harus memilih nilai `tool_choice` untuk masing-masing.",
    "steps": [
     {
      "h": "Asisten tanya-jawab dengan tool pencarian",
      "t": "Kadang Claude perlu mencari, kadang bisa langsung menjawab. Pakai `auto`."
     },
     {
      "h": "Router yang harus memilih salah satu dari tiga tool aksi",
      "t": "Setiap pesan pasti butuh aksi, tapi aksinya bisa berbeda-beda. Pakai `any`."
     },
     {
      "h": "Ekstraksi data ke satu skema",
      "t": "Hasilnya harus selalu berbentuk sama. Pakai `{\"type\": \"tool\", \"name\": ...}` atau structured outputs, terutama kalau model yang dipakai menolak pemaksaan tool."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Nilai `tool_choice` mana yang membuat Claude boleh menjawab dengan teks atau memanggil tool?",
    "opts": [
     {
      "t": "`auto`",
      "ok": true,
      "why": "Benar. Ini default, dan Claude memutuskan sendiri."
     },
     {
      "t": "`any`",
      "ok": false,
      "why": "Salah. `any` mewajibkan Claude memanggil salah satu tool."
     },
     {
      "t": "`{\"type\": \"tool\", \"name\": ...}`",
      "ok": false,
      "why": "Salah. Ini mewajibkan satu tool tertentu."
     },
     {
      "t": "`strict`",
      "ok": false,
      "why": "Salah. `strict: true` adalah pengaturan pada definisi tool untuk structured outputs, bukan nilai `tool_choice`."
     }
    ]
   },
   {
    "q": "Sebuah router harus selalu memanggil salah satu dari tiga tool aksi, tapi aksinya bisa berbeda. Nilai apa yang tepat?",
    "opts": [
     {
      "t": "`auto`",
      "ok": false,
      "why": "Salah. Dengan `auto`, Claude boleh menjawab dengan teks tanpa memanggil tool."
     },
     {
      "t": "`{\"type\": \"tool\", \"name\": \"aksi_1\"}`",
      "ok": false,
      "why": "Salah. Ini memaksa satu tool yang sama untuk setiap pesan."
     },
     {
      "t": "`any`",
      "ok": true,
      "why": "Benar. Claude wajib memanggil tool, tapi boleh memilih yang mana."
     },
     {
      "t": "Tidak perlu `tool_choice`, cukup instruksi di system prompt",
      "ok": false,
      "why": "Salah. Instruksi tidak menjamin tool selalu dipanggil."
     }
    ]
   },
   {
    "q": "Bagaimana cara paling andal memastikan Claude selalu mengembalikan JSON sesuai skema?",
    "opts": [
     {
      "t": "Menulis \"selalu jawab hanya dalam JSON yang valid, tanpa teks lain\" dengan tegas di system prompt",
      "ok": false,
      "why": "Salah. Ini opsi jebakan klasik, karena instruksi hanya probabilistik."
     },
     {
      "t": "Memberi tiga contoh JSON yang benar di prompt, lengkap dengan semua field skemanya",
      "ok": false,
      "why": "Salah. Contoh membantu, tapi tetap tidak menjamin format."
     },
     {
      "t": "Memakai model terbesar",
      "ok": false,
      "why": "Salah. Model yang lebih pintar pun tidak dijamin mengikuti instruksi format."
     },
     {
      "t": "Memakai tool dengan skema yang dipaksa lewat `tool_choice`, atau structured outputs",
      "ok": true,
      "why": "Benar. Format dijamin oleh mekanisme, bukan instruksi."
     }
    ]
   },
   {
    "q": "Kamu memaksa Claude memanggil `extract_invoice`. Di mana data hasil ekstraksinya?",
    "opts": [
     {
      "t": "Di blok teks pertama respons, sebelum `tool_use`",
      "ok": false,
      "why": "Salah. Datanya tidak ditulis sebagai teks."
     },
     {
      "t": "Di field `input` dari blok `tool_use`",
      "ok": true,
      "why": "Benar. Input yang ditulis Claude untuk tool itulah data terstrukturmu."
     },
     {
      "t": "Di `tool_result` yang dikirim kodemu setelahnya",
      "ok": false,
      "why": "Salah. `tool_result` adalah hasil yang kamu kirim, bukan data dari Claude."
     },
     {
      "t": "Di field `usage`",
      "ok": false,
      "why": "Salah. `usage` berisi jumlah token."
     }
    ]
   },
   {
    "q": "Data hasil ekstraksi selalu sesuai skema, tapi kadang `total` salah angka. Apa artinya?",
    "opts": [
     {
      "t": "Skemanya rusak",
      "ok": false,
      "why": "Salah. Skema bekerja: bentuk datanya benar."
     },
     {
      "t": "`tool_choice` harus diganti ke `auto`, supaya Claude bebas memilih kapan memakai tool ekstraksi dan tidak dipaksa",
      "ok": false,
      "why": "Salah. Ini justru menghapus jaminan bentuk data."
     },
     {
      "t": "Skema menjamin bentuk data, bukan kebenaran isinya, jadi nilai keliru perlu dicek dengan cara lain",
      "ok": true,
      "why": "Benar. Kesalahan isi tidak dicegah oleh skema."
     },
     {
      "t": "Claude menolak mengekstrak angka",
      "ok": false,
      "why": "Salah. Penolakan muncul sebagai `refusal`, bukan angka yang salah."
     }
    ]
   }
  ],
  "keep": "Pegang prinsipnya: kalau format wajib benar, jawabannya adalah mekanisme. Berikutnya, topik Error terstruktur membahas cara tool melaporkan kegagalan supaya agent bisa pulih.",
  "related": [
   "d2-0",
   "d4-4"
  ],
  "file": "topik/d2/03-tool-choice.md"
 },
 "d2-3": {
  "why": "Di topik Apa itu tool, kamu belajar bahwa tool yang gagal dilaporkan lewat `tool_result` dengan `is_error: true`. Tapi menandai \"gagal\" saja belum cukup. Agent perlu tahu *kenapa* gagal supaya bisa memutuskan langkah berikutnya: mencoba lagi, mencoba cara lain, atau memberi tahu pengguna. Cara tool melaporkan kegagalan menentukan apakah agent bisa pulih. Ujian sering menguji satu kesalahan khusus: tool yang gagal tapi mengembalikan daftar kosong seolah berhasil.",
  "concepts": [
   {
    "h": "Jenis error menentukan tindakan",
    "def": "Setiap error sebaiknya diberi jenis dan penanda apakah layak dicoba ulang (`isRetryable`). Dengan begitu agent tahu apakah mencoba lagi ada gunanya.",
    "pts": [
     "**Transient** (sementara: timeout, layanan sedang down, rate limit): `isRetryable: true`, karena mencoba lagi nanti bisa berhasil",
     "**Validasi** (format input salah, field wajib tidak ada): `isRetryable: false`. Perbaiki input-nya dulu",
     "**Logika bisnis** (saldo tidak cukup, melanggar kebijakan), **izin** (tidak berwenang), dan **tidak ditemukan**: `isRetryable: false`, karena mengulang permintaan yang sama tidak akan mengubah hasilnya"
    ]
   },
   {
    "h": "Konteks error yang lengkap",
    "def": "Error yang berguna tidak hanya berkata \"gagal\". Ia memberi agent bahan untuk bernalar.",
    "pts": [
     "Jenis kegagalan dan apa yang sedang dicoba",
     "**Hasil parsial**: bagian pekerjaan yang sudah selesai sebelum gagal",
     "**Alternatif**: langkah lain yang bisa dicoba, misalnya mengulang dengan cakupan lebih kecil"
    ]
   },
   {
    "h": "Gagal akses bukan hasil kosong",
    "def": "\"Tidak punya izin\" dan \"memang tidak ada data\" menuntut tindakan yang sangat berbeda. Kalau keduanya sama-sama dikembalikan sebagai daftar kosong, agent tidak bisa membedakannya.",
    "pts": [
     "Daftar kosong berarti \"pencarian berhasil, dan memang tidak ada yang cocok\"",
     "Gagal akses harus dikembalikan sebagai error yang jelas, misalnya `permission_denied`",
     "Mengembalikan hasil kosong diam-diam saat sebenarnya gagal adalah anti-pattern, karena menutup peluang agent untuk pulih"
    ]
   }
  ],
  "trap": "Tool mengembalikan daftar kosong saat sebenarnya gagal mengakses data. Agent lalu menyimpulkan \"datanya tidak ada\" dan menyampaikan kesimpulan yang salah ke pengguna. Jawaban yang benar adalah error terstruktur yang membedakan gagal akses dari hasil kosong yang valid.",
  "exIntro": "Contoh pertama merancang laporan error untuk kegagalan sebagian. Contoh kedua melacak kesimpulan salah akibat daftar kosong.",
  "examples": [
   {
    "title": "Scan keamanan yang timeout di tengah jalan",
    "ctx": "Agent code review menjalankan tiga pemeriksaan: scan repo, cek dependensi, dan scan keamanan. Scan keamanan timeout setelah memeriksa 47 dari 120 file.",
    "steps": [
     {
      "h": "Laporkan yang sudah berhasil",
      "t": "`completed` berisi `repo_scan` dan `dependency_check`, supaya agent tidak mengulang pekerjaan yang sudah selesai."
     },
     {
      "h": "Jelaskan yang gagal",
      "t": "`error_type: \"timeout\"` dengan `isRetryable: true`, karena timeout bersifat sementara. Sertakan hasil parsial 47 dari 120 file."
     },
     {
      "h": "Tawarkan alternatif",
      "t": "Usulkan mengulang dengan cakupan lebih kecil atau memasukkannya ke antrean pemrosesan. Agent kini bisa memilih langkah yang masuk akal, alih-alih menyerah atau mengulang semuanya."
     }
    ],
    "code": "{\n  \"status\": \"partial_failure\",\n  \"completed\": [\"repo_scan\", \"dependency_check\"],\n  \"failed\": {\n    \"tool\": \"security_scan\",\n    \"error_type\": \"timeout\",\n    \"isRetryable\": true,\n    \"attempted\": \"Scan keamanan seluruh repository\",\n    \"partial_results\": \"47 dari 120 file sudah discan sebelum timeout\",\n    \"alternatives\": [\"Ulangi dengan cakupan lebih kecil\", \"Masukkan ke antrean pemrosesan\"]\n  }\n}"
   },
   {
    "title": "\"Pelanggan ini tidak punya riwayat pesanan\"",
    "ctx": "Agent support memberi tahu pelanggan bahwa ia tidak punya pesanan sama sekali, padahal pelanggan itu sudah belanja puluhan kali. Log menunjukkan `get_orders` mengembalikan `[]`.",
    "steps": [
     {
      "h": "Telusuri tool-nya",
      "t": "Ternyata kredensial database kedaluwarsa. Tool menangkap error akses lalu mengembalikan daftar kosong."
     },
     {
      "h": "Lihat dampaknya",
      "t": "Bagi Claude, `[]` berarti \"tidak ada pesanan\". Kesimpulannya logis berdasarkan data yang diterima, tapi datanya menyesatkan."
     },
     {
      "h": "Perbaiki tool-nya",
      "t": "Kembalikan error terstruktur dengan `is_error: true`, misalnya `{\"error_type\": \"permission\", \"isRetryable\": false, \"message\": \"Akses database pesanan ditolak\"}`. Sekarang agent bisa menjawab jujur (\"sistem pesanan sedang bermasalah\") atau mengeskalasi."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Error mana yang sebaiknya ditandai `isRetryable: true`?",
    "opts": [
     {
      "t": "Layanan pembayaran timeout",
      "ok": true,
      "why": "Benar. Timeout bersifat sementara, jadi mencoba lagi nanti bisa berhasil."
     },
     {
      "t": "Format tanggal di input salah",
      "ok": false,
      "why": "Salah. Ini error validasi. Input-nya yang harus diperbaiki."
     },
     {
      "t": "Saldo pelanggan tidak cukup",
      "ok": false,
      "why": "Salah. Ini error logika bisnis, dan mencoba lagi tidak mengubah hasilnya."
     },
     {
      "t": "Pengguna tidak berwenang mengakses data",
      "ok": false,
      "why": "Salah. Error izin tidak akan berubah dengan mencoba lagi."
     }
    ]
   },
   {
    "q": "Tool gagal mengakses database lalu mengembalikan `[]`. Apa akibatnya?",
    "opts": [
     {
      "t": "Agent menyimpulkan datanya tidak ada dan menyampaikan kesimpulan yang salah",
      "ok": true,
      "why": "Benar. Bagi Claude, daftar kosong berarti hasil yang valid."
     },
     {
      "t": "Agent otomatis mencoba lagi",
      "ok": false,
      "why": "Salah. Tidak ada tanda bahwa sesuatu gagal, jadi tidak ada alasan mencoba lagi."
     },
     {
      "t": "API menolak `tool_result` yang kosong",
      "ok": false,
      "why": "Salah. Daftar kosong adalah hasil yang valid bagi API."
     },
     {
      "t": "Tidak ada masalah, karena hasilnya memang kosong",
      "ok": false,
      "why": "Salah. Hasilnya kosong karena gagal akses, bukan karena datanya tidak ada."
     }
    ]
   },
   {
    "q": "Kenapa laporan error sebaiknya menyertakan hasil parsial?",
    "opts": [
     {
      "t": "Supaya laporan error terlihat lebih panjang",
      "ok": false,
      "why": "Salah. Panjang bukan tujuannya."
     },
     {
      "t": "Karena API mewajibkan field `partial_results` di setiap `tool_result` yang menandai `is_error: true`",
      "ok": false,
      "why": "Salah. Ini praktik desain, bukan aturan API."
     },
     {
      "t": "Supaya Claude tahu tool-nya rusak dan tidak memanggilnya lagi",
      "ok": false,
      "why": "Salah. Hasil parsial tidak menyatakan bahwa tool rusak."
     },
     {
      "t": "Supaya agent tidak mengulang pekerjaan yang sudah selesai dan bisa melanjutkan dari situ",
      "ok": true,
      "why": "Benar. Hasil parsial membantu agent pulih dengan efisien."
     }
    ]
   },
   {
    "q": "Apa beda yang benar antara \"tidak punya izin\" dan \"tidak ada hasil\"?",
    "opts": [
     {
      "t": "Keduanya sebaiknya dikembalikan sebagai daftar kosong, supaya kode agent cukup menangani satu bentuk hasil saja",
      "ok": false,
      "why": "Salah. Ini anti-pattern yang menutup peluang agent untuk pulih."
     },
     {
      "t": "\"Tidak ada hasil\" dikembalikan sebagai daftar kosong, sedangkan \"tidak punya izin\" sebagai error yang jelas",
      "ok": true,
      "why": "Benar. Keduanya menuntut tindakan agent yang berbeda."
     },
     {
      "t": "Keduanya ditandai `isRetryable: true`",
      "ok": false,
      "why": "Salah. Tidak satu pun berubah hanya dengan mencoba lagi."
     },
     {
      "t": "Keduanya dikembalikan sebagai teks \"gagal\" yang sama, supaya Claude memperlakukan kedua kasus dengan cara yang konsisten",
      "ok": false,
      "why": "Salah. Hasil kosong yang valid bukan kegagalan."
     }
    ]
   },
   {
    "q": "Mana laporan error yang paling membantu agent pulih?",
    "opts": [
     {
      "t": "`\"gagal\"`",
      "ok": false,
      "why": "Salah. Agent tidak tahu kenapa gagal atau apa yang harus dilakukan."
     },
     {
      "t": "`{\"status\": \"error\", \"message\": \"Terjadi kesalahan saat memproses permintaan, silakan coba lagi nanti\"}`",
      "ok": false,
      "why": "Salah. Masih tidak ada jenis error, hasil parsial, maupun alternatif."
     },
     {
      "t": "`[]`",
      "ok": false,
      "why": "Salah. Ini menyembunyikan kegagalan sebagai hasil kosong."
     },
     {
      "t": "Laporan berisi jenis error, `isRetryable`, apa yang dicoba, hasil parsial, dan alternatif",
      "ok": true,
      "why": "Benar. Agent punya bahan lengkap untuk memutuskan langkah berikutnya."
     }
    ]
   }
  ],
  "keep": "Saat soal menyebut agent yang menarik kesimpulan aneh dari data kosong, curigai dulu laporan error tool-nya. Berikutnya, topik Gerbang terprogram membahas cara memastikan aturan bisnis yang wajib benar-benar ditegakkan.",
  "related": [
   "ds-1",
   "d2-0"
  ],
  "file": "topik/d2/04-error-terstruktur.md"
 },
 "d2-4": {
  "why": "Sejauh ini, setiap tool kamu definisikan sendiri di parameter `tools` dan kamu jalankan sendiri di kodemu. Bayangkan setiap tim harus menulis ulang integrasi GitHub, Jira, atau database untuk setiap aplikasi. **MCP (Model Context Protocol)** adalah protokol terbuka yang menstandarkan cara model menemukan dan memakai tool serta data dari luar. Satu integrasi bisa dipakai oleh banyak aplikasi. Ujian menguji tiga jenis kapabilitas MCP dan kapan masing-masing dipakai.",
  "concepts": [
   {
    "h": "Server dan client MCP",
    "def": "**Server MCP** adalah program yang menyediakan kapabilitas, misalnya akses ke GitHub. **Client MCP** adalah aplikasi yang memakainya, misalnya Claude Code (alat coding dari Anthropic, dibahas di tahap Claude Code) atau aplikasimu sendiri.",
    "pts": [
     "Saat client terhubung ke server, semua tool-nya ditemukan secara otomatis",
     "Tool dari semua server yang terhubung tersedia sekaligus, jadi aturan jumlah tool per agent tetap berlaku",
     "Deskripsi tool MCP tetap menentukan cara Claude memakainya, sama seperti tool biasa",
     "Untuk integrasi umum (GitHub, Jira, Slack), pakai server yang sudah ada. Buat server sendiri hanya untuk alur kerja yang khas timmu"
    ]
   },
   {
    "h": "Tiga jenis kapabilitas",
    "def": "Satu server MCP bisa menyediakan tiga jenis kapabilitas. Ujian mengharapkan kamu bisa membedakannya.",
    "pts": [
     "**Tools:** **aksi** yang dipanggil Claude, dengan parameter dan hasil, misalnya `create_issue` atau `search_documents`",
     "**Resources:** **data** read-only yang bisa dijelajah dan dilampirkan, misalnya dokumentasi, skema database, atau daftar issue. Resource bukan aksi",
     "**Prompts:** **template prompt** siap pakai dari server, berisi keahlian domain yang sudah dikemas"
    ]
   },
   {
    "h": "Memilih kapabilitas yang tepat",
    "def": "Soal biasanya menggambarkan kebutuhan lalu bertanya kapabilitas mana yang cocok. Jawabannya mengikuti sifat kebutuhannya.",
    "pts": [
     "Butuh **melakukan** sesuatu (membuat, mengubah, menjalankan)? Pakai tool",
     "Butuh **membaca** konteks tanpa mengubah apa pun? Pakai resource. Keuntungannya, agent langsung mendapat \"peta\" data tanpa harus memanggil tool berkali-kali untuk menjelajah",
     "Butuh **instruksi yang dipakai ulang** dengan standar tim? Pakai prompt"
    ]
   }
  ],
  "trap": "Memakai tool untuk sesuatu yang sebenarnya hanya data untuk dibaca, atau sebaliknya. Kuncinya: aksi → tool, data → resource, instruksi yang dipakai ulang → prompt.",
  "exIntro": "Contoh pertama membaca kode server MCP yang menyediakan ketiga kapabilitas. Contoh kedua memilih kapabilitas untuk tiga kebutuhan.",
  "examples": [
   {
    "title": "Satu server, tiga kapabilitas",
    "ctx": "Tim support membangun server MCP `support-kb` untuk basis pengetahuan mereka, memakai gaya FastMCP dari SDK Python.",
    "steps": [
     {
      "h": "Tool `search_tickets`",
      "t": "Aksi pencarian tiket berdasarkan kata kunci dan status. Claude memanggilnya dengan parameter, lalu menerima hasilnya."
     },
     {
      "h": "Resource `kb://articles/{article_id}`",
      "t": "Artikel basis pengetahuan yang bisa dijelajah dan dilampirkan oleh client. Ini data, bukan aksi."
     },
     {
      "h": "Prompt `triage_ticket`",
      "t": "Template untuk menilai tingkat keparahan tiket dengan rubrik P1–P4 milik tim. Siapa pun yang memakai server ini mendapat cara triase yang sama."
     }
    ],
    "code": "from mcp.server.fastmcp import FastMCP\n\nmcp = FastMCP(\"support-kb\")\n\n@mcp.tool()\ndef search_tickets(query: str, status: str = \"open\") -> str:\n    \"\"\"Mencari tiket support berdasarkan kata kunci. Pakai status='closed' untuk tiket selesai.\"\"\"\n    return json.dumps(ticket_store.search(query, status))\n\n@mcp.resource(\"kb://articles/{article_id}\")\ndef get_article(article_id: str) -> str:\n    \"\"\"Artikel basis pengetahuan, bisa dijelajah client berdasarkan id.\"\"\"\n    return kb.fetch(article_id)\n\n@mcp.prompt()\ndef triage_ticket(ticket_text: str) -> str:\n    \"\"\"Prompt triase dengan rubrik keparahan tim.\"\"\"\n    return f\"Klasifikasikan keparahan dengan rubrik P1-P4...\\n\\nTiket:\\n{ticket_text}\"\n\nmcp.run()"
   },
   {
    "title": "Memilih kapabilitas untuk tiga kebutuhan",
    "ctx": "Tim data ingin membuat server MCP untuk database analitik mereka. Ada tiga kebutuhan.",
    "steps": [
     {
      "h": "Claude perlu tahu tabel dan kolom apa saja yang ada",
      "t": "Ini data untuk dibaca. Jadikan skema database sebagai resource, sehingga Claude langsung punya peta tanpa memanggil tool berkali-kali."
     },
     {
      "h": "Claude perlu menjalankan query SQL",
      "t": "Ini aksi yang menghasilkan data baru. Jadikan tool `run_query`."
     },
     {
      "h": "Analis ingin cara standar membuat laporan mingguan",
      "t": "Ini instruksi yang dipakai ulang. Jadikan prompt `weekly_report` berisi format dan metrik yang disepakati tim."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa itu MCP?",
    "opts": [
     {
      "t": "Model Claude khusus untuk coding",
      "ok": false,
      "why": "Salah. MCP adalah protokol, bukan model."
     },
     {
      "t": "Protokol terbuka yang menstandarkan cara model menemukan dan memakai tool serta data dari luar",
      "ok": true,
      "why": "Benar. Satu integrasi bisa dipakai oleh banyak aplikasi."
     },
     {
      "t": "Format file konfigurasi untuk menyimpan system prompt dan aturan agent di satu tempat supaya bisa dipakai ulang",
      "ok": false,
      "why": "Salah. MCP bukan format prompt."
     },
     {
      "t": "Fitur Batch API untuk memproses banyak tool sekaligus",
      "ok": false,
      "why": "Salah. MCP tidak berhubungan dengan Batch API."
     }
    ]
   },
   {
    "q": "Claude perlu membaca skema database untuk memahami tabel yang ada. Kapabilitas MCP apa yang paling cocok?",
    "opts": [
     {
      "t": "Tool",
      "ok": false,
      "why": "Salah. Membaca skema bukan aksi."
     },
     {
      "t": "Prompt",
      "ok": false,
      "why": "Salah. Skema adalah data, bukan template instruksi."
     },
     {
      "t": "Resource",
      "ok": true,
      "why": "Benar. Resource adalah data read-only yang bisa dijelajah."
     },
     {
      "t": "Tidak perlu MCP, cukup ditebak oleh Claude",
      "ok": false,
      "why": "Salah. Menebak skema bisa menghasilkan query yang salah."
     }
    ]
   },
   {
    "q": "Agent perlu membuat issue baru di GitHub. Kapabilitas apa yang dipakai?",
    "opts": [
     {
      "t": "Tool, karena membuat issue adalah aksi",
      "ok": true,
      "why": "Benar. Aksi → tool."
     },
     {
      "t": "Resource, karena issue adalah data yang disimpan di tracker",
      "ok": false,
      "why": "Salah. Membuat issue adalah aksi, bukan membaca data."
     },
     {
      "t": "Prompt, karena membuat issue butuh template instruksi",
      "ok": false,
      "why": "Salah. Prompt adalah template, bukan cara menjalankan aksi."
     },
     {
      "t": "Ketiganya sekaligus",
      "ok": false,
      "why": "Salah. Satu kebutuhan aksi cukup dengan tool."
     }
    ]
   },
   {
    "q": "Tim ingin semua anggotanya memakai cara triase tiket yang sama, dengan rubrik keparahan tim. Kapabilitas apa yang paling cocok?",
    "opts": [
     {
      "t": "Tool `triage`",
      "ok": false,
      "why": "Salah. Triase di sini adalah instruksi standar, bukan aksi pada sistem."
     },
     {
      "t": "Resource berisi daftar tiket beserta label prioritasnya",
      "ok": false,
      "why": "Salah. Daftar tiket tidak membawa cara triase."
     },
     {
      "t": "Menulis rubriknya di setiap system prompt secara manual",
      "ok": false,
      "why": "Salah. Ini mudah tidak seragam antar anggota tim."
     },
     {
      "t": "Prompt dari server MCP yang berisi rubrik tim",
      "ok": true,
      "why": "Benar. Instruksi yang dipakai ulang → prompt."
     }
    ]
   },
   {
    "q": "Apa keuntungan menyediakan data sebagai resource dibanding tool pencarian?",
    "opts": [
     {
      "t": "Resource bisa mengubah data",
      "ok": false,
      "why": "Salah. Resource bersifat read-only."
     },
     {
      "t": "Resource selalu lebih murah dari tool, karena isinya tidak dihitung sebagai token input",
      "ok": false,
      "why": "Salah. Ini bukan soal harga."
     },
     {
      "t": "Agent langsung mendapat \"peta\" data tanpa harus memanggil tool berkali-kali untuk menjelajah",
      "ok": true,
      "why": "Benar. Ini mengurangi panggilan tool yang hanya untuk mencari tahu data apa saja yang ada."
     },
     {
      "t": "Resource tidak perlu deskripsi",
      "ok": false,
      "why": "Salah. Deskripsi tetap membantu."
     }
    ]
   }
  ],
  "keep": "Ingat tiga kata: aksi, data, instruksi, untuk tool, resource, dan prompt. Berikutnya, topik Konfigurasi & secret MCP membahas cara memasang server MCP untuk tim tanpa membocorkan token.",
  "related": [
   "ds-1",
   "d2-5"
  ],
  "file": "topik/d2/05-mcp-tools-resources-prompts.md"
 },
 "d2-5": {
  "why": "Di topik MCP: tools, resources, prompts, kamu belajar apa yang disediakan server MCP. Sekarang: bagaimana server itu dipasang? Di Claude Code (alat coding berbasis terminal dari Anthropic, yang dibahas lengkap di tahap berikutnya), server MCP didaftarkan di file konfigurasi. Ada dua pertanyaan yang sering diuji: konfigurasi untuk seluruh tim disimpan di mana, dan bagaimana memasukkan token akses tanpa membocorkannya ke repository.",
  "concepts": [
   {
    "h": "Dua lingkup konfigurasi",
    "def": "Server MCP bisa dikonfigurasi untuk satu project (dipakai bersama tim) atau untuk satu pengguna (pribadi).",
    "pts": [
     "**`.mcp.json` di root project:** lingkup project, di-commit ke version control, dan berlaku untuk semua kontributor. Pilihan untuk server yang dipakai seluruh tim",
     "**`~/.claude.json` di folder home:** lingkup pengguna, tidak di-commit, dan hanya berlaku untuk dirimu. Pilihan untuk eksperimen dan server pribadi",
     "Kalau soal berkata \"seluruh tim butuh server yang sama\", jawabannya konfigurasi project"
    ]
   },
   {
    "h": "Secret lewat ekspansi variabel environment",
    "def": "**Secret** adalah data rahasia seperti token API. Secret tidak pernah ditulis mentah di file yang di-commit.",
    "pts": [
     "Tulis `\"${GITHUB_TOKEN}\"` di konfigurasi. Nilainya diambil dari **variabel environment** di komputer setiap pengguna saat server dijalankan",
     "File `.mcp.json` jadi aman di-commit, karena isinya hanya nama variabel, bukan token",
     "Setiap anggota tim mengatur token miliknya sendiri di environment-nya"
    ]
   },
   {
    "h": "Isi entri server",
    "def": "Setiap server di `mcpServers` menjelaskan cara menjalankannya.",
    "pts": [
     "`command` dan `args`: perintah untuk menjalankan server, misalnya `npx` dengan nama package-nya",
     "`env`: variabel environment untuk server, tempat secret dimasukkan lewat `${...}`",
     "Beberapa server (misalnya GitHub dan Jira) bisa didaftarkan di file yang sama"
    ]
   }
  ],
  "trap": "Token asli ditulis langsung di `.mcp.json` yang di-commit. Token itu bocor ke semua orang yang punya akses ke repository, termasuk riwayat git-nya. Jawaban yang benar adalah ekspansi `${ENV_VAR}`. Jebakan kedua: menaruh server yang dibutuhkan seluruh tim di `~/.claude.json`, yang hanya berlaku untuk satu orang.",
  "exIntro": "Contoh pertama menyiapkan server GitHub untuk tim. Contoh kedua memperbaiki konfigurasi yang bocor.",
  "examples": [
   {
    "title": "Server GitHub untuk seluruh tim",
    "ctx": "Tim beranggotakan delapan developer ingin semua orang bisa memakai server MCP GitHub di project mereka.",
    "steps": [
     {
      "h": "Pilih lingkup",
      "t": "Karena seluruh tim membutuhkannya, buat `.mcp.json` di root project dan commit ke repository."
     },
     {
      "h": "Masukkan secret dengan aman",
      "t": "Di bagian `env`, tulis `\"GITHUB_TOKEN\": \"${GITHUB_TOKEN}\"`, bukan token aslinya."
     },
     {
      "h": "Setiap anggota mengatur tokennya",
      "t": "Setiap developer menyimpan token GitHub miliknya di variabel environment. Konfigurasinya sama untuk semua orang, tapi tokennya tetap pribadi."
     }
    ],
    "code": "{\n  \"mcpServers\": {\n    \"github\": {\n      \"command\": \"npx\",\n      \"args\": [\"-y\", \"@modelcontextprotocol/server-github\"],\n      \"env\": { \"GITHUB_TOKEN\": \"${GITHUB_TOKEN}\" }\n    }\n  }\n}"
   },
   {
    "title": "Token yang terlanjur di-commit",
    "ctx": "Seorang developer menulis `\"JIRA_TOKEN\": \"atl_9f3k...\"` langsung di `.mcp.json` lalu meng-commit-nya.",
    "steps": [
     {
      "h": "Sadari dampaknya",
      "t": "Siapa pun yang punya akses ke repository, termasuk riwayat git-nya, bisa melihat token itu. Menghapusnya di commit berikutnya tidak menghapusnya dari riwayat."
     },
     {
      "h": "Ganti dengan ekspansi",
      "t": "Ubah nilainya menjadi `\"${JIRA_TOKEN}\"`, dan setiap orang mengatur token miliknya di environment."
     },
     {
      "h": "Anggap token itu sudah bocor",
      "t": "Cabut token lama dan buat token baru. Ini langkah keamanan umum, bukan fitur MCP, tapi tidak boleh dilewatkan."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Seluruh tim membutuhkan server MCP yang sama. Di mana konfigurasinya sebaiknya disimpan?",
    "opts": [
     {
      "t": "`~/.claude.json` milik setiap anggota, diatur manual satu per satu",
      "ok": false,
      "why": "Salah. Konfigurasi pengguna tidak dibagikan dan mudah tidak seragam."
     },
     {
      "t": "`.mcp.json` di root project, di-commit ke repository",
      "ok": true,
      "why": "Benar. Konfigurasi project berlaku untuk semua kontributor."
     },
     {
      "t": "Di system prompt setiap agent yang memakai server itu",
      "ok": false,
      "why": "Salah. System prompt bukan tempat konfigurasi server."
     },
     {
      "t": "Di file README project",
      "ok": false,
      "why": "Salah. README tidak dibaca sebagai konfigurasi."
     }
    ]
   },
   {
    "q": "Bagaimana cara benar memasukkan token API ke `.mcp.json`?",
    "opts": [
     {
      "t": "Menulis token aslinya langsung di file",
      "ok": false,
      "why": "Salah. Token bocor ke semua orang yang bisa membaca repository."
     },
     {
      "t": "Menulis token dalam bentuk base64, sehingga tidak bisa dibaca langsung oleh orang yang membuka file",
      "ok": false,
      "why": "Salah. Base64 mudah dibalik, jadi tokennya tetap bocor."
     },
     {
      "t": "Menyimpan token di komentar JSON",
      "ok": false,
      "why": "Salah. Komentar tetap ikut ter-commit."
     },
     {
      "t": "Menulis `\"${NAMA_VARIABEL}\"`, sehingga nilainya diambil dari variabel environment",
      "ok": true,
      "why": "Benar. File-nya aman di-commit."
     }
    ]
   },
   {
    "q": "Untuk apa `~/.claude.json` dipakai?",
    "opts": [
     {
      "t": "Konfigurasi pribadi, misalnya eksperimen dengan server baru",
      "ok": true,
      "why": "Benar. Lingkup pengguna dan tidak di-commit."
     },
     {
      "t": "Menyimpan riwayat percakapan",
      "ok": false,
      "why": "Salah. Ini bukan file riwayat."
     },
     {
      "t": "Konfigurasi server yang wajib dipakai seluruh anggota tim di project",
      "ok": false,
      "why": "Salah. Untuk tim, pakai `.mcp.json` project."
     },
     {
      "t": "Menyimpan token tim secara terpusat supaya bisa dipakai bersama",
      "ok": false,
      "why": "Salah. Token tetap sebaiknya ada di variabel environment."
     }
    ]
   },
   {
    "q": "Token Jira terlanjur di-commit ke repository. Apa langkah yang tepat?",
    "opts": [
     {
      "t": "Mengganti nilainya dengan `${JIRA_TOKEN}`, lalu mencabut token lama dan membuat token baru",
      "ok": true,
      "why": "Benar. Token yang sudah masuk riwayat git harus dianggap bocor."
     },
     {
      "t": "Menghapus baris token di commit berikutnya, dan masalahnya selesai karena token tidak ada lagi di file",
      "ok": false,
      "why": "Salah. Token masih ada di riwayat git."
     },
     {
      "t": "Mengubah repository menjadi private, sehingga token hanya terlihat oleh anggota tim yang berwenang",
      "ok": false,
      "why": "Salah. Orang yang sudah punya akses masih bisa melihatnya, dan tokennya tetap harus diganti."
     },
     {
      "t": "Memindahkan file ke `~/.claude.json` milik developer itu saja",
      "ok": false,
      "why": "Salah. Tokennya tetap sudah bocor, dan tim kehilangan konfigurasi bersama."
     }
    ]
   },
   {
    "q": "Bagian mana di entri server yang menjadi tempat secret dimasukkan?",
    "opts": [
     {
      "t": "`command`",
      "ok": false,
      "why": "Salah. `command` berisi perintah untuk menjalankan server."
     },
     {
      "t": "`args`",
      "ok": false,
      "why": "Salah. `args` berisi argumen perintah."
     },
     {
      "t": "`env`",
      "ok": true,
      "why": "Benar. Di sinilah variabel environment, termasuk `${...}`, diberikan ke server."
     },
     {
      "t": "`name`",
      "ok": false,
      "why": "Salah. Ini bukan tempat secret."
     }
    ]
   }
  ],
  "keep": "Dua aturan: konfigurasi tim di `.mcp.json` project, dan secret lewat `${ENV_VAR}`. Tahap berikutnya membahas Claude Code, dimulai dari topik Built-in tools.",
  "related": [
   "d2-4",
   "d3-0"
  ],
  "file": "topik/d2/06-konfigurasi-secret-mcp.md"
 },
 "d2-6": {
  "why": "**Claude Code** adalah alat coding dari Anthropic yang berjalan di terminal (juga tersedia di IDE dan desktop). Di dalamnya, Claude bekerja sebagai agent di codebase-mu: membaca file, mencari kode, mengedit, dan menjalankan perintah. Semua itu dilakukan lewat **built-in tools**, yaitu tool bawaan yang sudah tersedia tanpa perlu kamu definisikan. Tool yang sama juga tersedia di Agent SDK. Domain 3 (Claude Code) berbobot 20%, dan soal sering menguji tool mana yang tepat untuk sebuah langkah, serta cara menyelidiki codebase tanpa membanjiri konteks.",
  "concepts": [
   {
    "h": "Tool untuk mencari dan membaca",
    "def": "Tiga tool ini dipakai untuk menemukan dan memahami kode.",
    "pts": [
     "**Grep:** mencari **isi** file dengan regex (berbasis ripgrep), misalnya semua tempat yang memanggil `processPayment`",
     "**Glob:** mencari **path** file berdasarkan pola, misalnya `**/*.test.ts` untuk semua file test",
     "**Read:** membaca file. Bisa membaca rentang baris tertentu, juga gambar dan PDF"
    ]
   },
   {
    "h": "Tool untuk mengubah dan menjalankan",
    "def": "Tiga tool ini dipakai untuk membuat perubahan.",
    "pts": [
     "**Edit:** mengubah bagian tertentu dari file. Butuh **teks jangkar yang unik** supaya tahu bagian mana yang diganti",
     "**Write:** membuat file baru atau menimpa seluruh isi file. Pakai Edit untuk perubahan, Write untuk file baru",
     "**Bash:** menjalankan perintah shell, misalnya menjalankan test. Direktori kerja di-reset di antara panggilan, jadi `cd` di satu panggilan tidak terbawa ke panggilan berikutnya"
    ]
   },
   {
    "h": "Investigasi bertahap",
    "def": "Konteks itu terbatas dan setiap token ada harganya. Cara yang benar adalah menyelidiki secara bertahap, bukan membaca semuanya.",
    "pts": [
     "**Cari** dengan Grep atau Glob untuk menemukan lokasi yang relevan",
     "**Baca** hanya bagian itu dengan Read, memakai rentang baris kalau filenya besar",
     "**Ubah** dengan Edit di tempat yang tepat"
    ]
   }
  ],
  "trap": "Membaca file besar secara utuh ke konteks, padahal Grep atau Glob bisa langsung menemukan bagian yang relevan. Jebakan lain: memakai Write untuk mengubah satu baris di file yang sudah ada. Gunakan Edit untuk perubahan yang terarah.",
  "exIntro": "Contoh pertama menyelidiki bug dengan tool yang tepat. Contoh kedua memilih tool untuk beberapa langkah.",
  "examples": [
   {
    "title": "Mencari asal error \"Invalid currency\"",
    "ctx": "Pengguna melaporkan error \"Invalid currency\" saat checkout. Codebase-nya punya 400 file.",
    "steps": [
     {
      "h": "Cari isinya",
      "t": "Grep dengan pola `Invalid currency` menemukan pesan itu di `src/payments/validate.ts` baris 88."
     },
     {
      "h": "Baca bagian yang relevan",
      "t": "Read untuk `validate.ts` baris 70–110 saja, bukan seluruh file 1.200 baris. Ternyata daftar mata uang yang diizinkan tidak memuat `IDR`."
     },
     {
      "h": "Ubah dengan tepat",
      "t": "Edit memakai teks jangkar unik `const ALLOWED = [\"USD\", \"EUR\"]` dan menggantinya dengan `const ALLOWED = [\"USD\", \"EUR\", \"IDR\"]`. Lalu Bash menjalankan `npm test` untuk memastikan perbaikannya benar."
     }
    ]
   },
   {
    "title": "Memilih tool untuk empat langkah",
    "ctx": "Kamu diminta menambahkan file test baru untuk semua modul di `src/utils/` yang belum punya test.",
    "steps": [
     {
      "h": "Daftar modul dan test yang ada",
      "t": "Glob dengan `src/utils/*.ts` dan `src/utils/*.test.ts`, lalu bandingkan mana yang belum punya pasangan test."
     },
     {
      "h": "Pahami modulnya",
      "t": "Read untuk setiap modul yang belum punya test, supaya tahu fungsi apa yang perlu diuji."
     },
     {
      "h": "Buat dan jalankan test",
      "t": "Write untuk membuat file test baru (filenya belum ada), lalu Bash untuk menjalankan test-nya. Edit tidak cocok di sini karena tidak ada file lama yang diubah."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Tool apa yang dipakai untuk menemukan semua file yang namanya cocok dengan pola `**/*.test.ts`?",
    "opts": [
     {
      "t": "Grep",
      "ok": false,
      "why": "Salah. Grep mencari isi file, bukan nama atau path file."
     },
     {
      "t": "Glob",
      "ok": true,
      "why": "Benar. Glob mencocokkan path file dengan pola."
     },
     {
      "t": "Read",
      "ok": false,
      "why": "Salah. Read membaca file yang sudah diketahui path-nya."
     },
     {
      "t": "Edit",
      "ok": false,
      "why": "Salah. Edit mengubah isi file."
     }
    ]
   },
   {
    "q": "Kamu ingin mengganti satu baris di file yang sudah ada. Tool apa yang paling tepat?",
    "opts": [
     {
      "t": "Write, karena bisa mengubah file dengan menulis ulang seluruh isinya",
      "ok": false,
      "why": "Salah. Write menimpa seluruh isi file, sehingga berisiko menghapus bagian lain."
     },
     {
      "t": "Bash dengan `echo` dan `>>` ke akhir file",
      "ok": false,
      "why": "Salah. Ini cara yang rapuh untuk mengedit file."
     },
     {
      "t": "Read",
      "ok": false,
      "why": "Salah. Read hanya membaca."
     },
     {
      "t": "Edit, dengan teks jangkar yang unik",
      "ok": true,
      "why": "Benar. Edit mengubah bagian tertentu secara terarah."
     }
    ]
   },
   {
    "q": "Apa urutan investigasi yang disarankan di codebase besar?",
    "opts": [
     {
      "t": "Cari dengan Grep/Glob, baca bagian yang relevan dengan Read, lalu ubah dengan Edit",
      "ok": true,
      "why": "Benar. Konteks tetap ramping dan fokus."
     },
     {
      "t": "Baca semua file dengan Read satu per satu, lalu cari masalahnya dari isi yang sudah terkumpul di konteks",
      "ok": false,
      "why": "Salah. Ini membanjiri konteks dengan isi yang tidak relevan."
     },
     {
      "t": "Langsung Edit di tempat yang diperkirakan berisi bug",
      "ok": false,
      "why": "Salah. Mengubah tanpa memahami kode berisiko merusak."
     },
     {
      "t": "Write ulang seluruh file yang dicurigai",
      "ok": false,
      "why": "Salah. Ini berisiko menghapus kode yang benar."
     }
    ]
   },
   {
    "q": "Kenapa Edit membutuhkan teks jangkar yang unik?",
    "opts": [
     {
      "t": "Supaya file tersimpan lebih cepat",
      "ok": false,
      "why": "Salah. Ini bukan soal kecepatan."
     },
     {
      "t": "Karena Edit hanya bisa mengubah baris pertama yang cocok, jadi teksnya harus ditulis lengkap sampai akhir file",
      "ok": false,
      "why": "Salah. Edit bisa mengubah bagian mana saja."
     },
     {
      "t": "Supaya jelas bagian mana yang diganti, tanpa salah mengubah bagian lain yang mirip",
      "ok": true,
      "why": "Benar. Kalau teksnya muncul lebih dari sekali, Edit tidak tahu mana yang dimaksud."
     },
     {
      "t": "Karena teks jangkar akan dihapus dari file setelah diganti",
      "ok": false,
      "why": "Salah. Teks jangkar diganti dengan teks baru yang kamu tentukan."
     }
    ]
   },
   {
    "q": "Claude menjalankan `cd src` di satu panggilan Bash, lalu `npm test` di panggilan berikutnya, dan test-nya gagal karena salah folder. Kenapa?",
    "opts": [
     {
      "t": "Karena Bash tidak bisa menjalankan `npm` tanpa izin tambahan dari pengguna di setiap panggilan",
      "ok": false,
      "why": "Salah. Bash bisa menjalankan perintah shell apa pun yang tersedia."
     },
     {
      "t": "Karena test harus dijalankan dengan Read, bukan dengan Bash",
      "ok": false,
      "why": "Salah. Read tidak menjalankan perintah."
     },
     {
      "t": "Karena `cd` tidak didukung",
      "ok": false,
      "why": "Salah. `cd` berjalan, tapi efeknya tidak terbawa."
     },
     {
      "t": "Karena direktori kerja di-reset di antara panggilan Bash",
      "ok": true,
      "why": "Benar. Gabungkan dalam satu perintah, misalnya `cd src && npm test`, atau pakai path lengkap."
     }
    ]
   }
  ],
  "keep": "Ingat polanya: cari, baca bagian itu, lalu ubah. Berikutnya, topik Hirarki CLAUDE.md membahas cara memberi Claude Code instruksi permanen untuk project-mu.",
  "related": [
   "d3-0",
   "d5-1"
  ],
  "file": "topik/d2/07-built-in-tools.md"
 },
 "d3-0": {
  "why": "Di topik Built-in tools, kamu mengenal Claude Code. Setiap kali sesi Claude Code dimulai, ia tidak tahu apa pun tentang aturan project-mu: perintah test yang dipakai, standar kode, atau keputusan arsitektur. **CLAUDE.md** adalah file instruksi yang otomatis dibaca Claude Code, sehingga kamu tidak perlu menjelaskan ulang setiap kali. Ada beberapa level file ini, dan ujian sangat suka menguji di level mana sebuah aturan harus ditaruh.",
  "concepts": [
   {
    "h": "Tiga level CLAUDE.md",
    "def": "CLAUDE.md bisa ditaruh di tiga tempat, dan setiap tempat punya lingkup yang berbeda.",
    "pts": [
     "**Level user, `~/.claude/CLAUDE.md`:** pribadi, berlaku di semua project milikmu, dan **tidak** di-commit. Untuk gaya kerja dan preferensi pribadi",
     "**Level project, `CLAUDE.md` atau `.claude/CLAUDE.md` di root project:** berlaku untuk semua kontributor dan di-commit ke repository. Untuk standar kode, perintah test, dan keputusan arsitektur",
     "**Level direktori, `subfolder/CLAUDE.md`:** hanya dimuat saat Claude bekerja di folder itu. Untuk konvensi khusus bagian tertentu dari codebase"
    ]
   },
   {
    "h": "Aturan tim harus ikut repository",
    "def": "Hanya file yang di-commit yang sampai ke rekan setim. File di folder home-mu tidak pernah ikut ke repository.",
    "pts": [
     "Standar tim → CLAUDE.md level project, di-commit",
     "Anggota tim baru otomatis mendapat semua aturan project saat clone repository",
     "File level user hanya mengubah perilaku Claude Code untuk dirimu sendiri"
    ]
   },
   {
    "h": "Isi CLAUDE.md yang baik",
    "def": "CLAUDE.md dibaca di setiap sesi, jadi isinya harus padat dan bisa dijalankan.",
    "pts": [
     "Aturan spesifik dan bisa dilakukan, misalnya \"Jalankan `npm test` sebelum commit\", bukan \"tulis kode yang bagus\"",
     "Taruh aturan paling penting di bagian atas",
     "**Jangan pernah** menaruh secret (token, password) di CLAUDE.md"
    ]
   }
  ],
  "trap": "Developer menaruh standar tim di `~/.claude/CLAUDE.md` lalu heran rekan setimnya tidak mengikuti standar itu. File level user bersifat pribadi dan tidak pernah ikut ke repository. Jawaban yang benar: pindahkan ke CLAUDE.md level project dan commit.",
  "exIntro": "Contoh pertama mendiagnosis aturan yang tidak sampai ke tim. Contoh kedua menempatkan beberapa aturan di level yang tepat.",
  "examples": [
   {
    "title": "Anggota baru tidak mengikuti standar",
    "ctx": "Seorang developer senior menulis aturan \"Semua fungsi publik wajib punya JSDoc\" di `~/.claude/CLAUDE.md`. Dua anggota tim baru memakai Claude Code, dan kode mereka tidak pernah punya JSDoc.",
    "steps": [
     {
      "h": "Periksa lokasi filenya",
      "t": "`~/.claude/CLAUDE.md` ada di folder home developer senior itu, di komputernya sendiri."
     },
     {
      "h": "Pahami dampaknya",
      "t": "File itu tidak ada di repository, jadi Claude Code milik anggota baru tidak pernah membacanya."
     },
     {
      "h": "Pindahkan ke level project",
      "t": "Tulis aturan itu di `CLAUDE.md` di root project, lalu commit. Sekarang semua orang yang clone repository mendapat aturan yang sama."
     }
    ],
    "code": "# CLAUDE.md (root project, di-commit)\n\n## Perintah\n- Test: `npm test`\n- Lint: `npm run lint`\n\n## Standar kode\n- Semua fungsi publik wajib punya JSDoc\n- Gunakan async/await, bukan callback"
   },
   {
    "title": "Menempatkan tiga aturan",
    "ctx": "Ada tiga aturan yang ingin ditambahkan: (a) \"Saya lebih suka penjelasan singkat\", (b) \"Gunakan pnpm, bukan npm\" untuk seluruh project, dan (c) \"Di folder `legacy/`, jangan ubah gaya kode lama\".",
    "steps": [
     {
      "h": "Aturan (a), preferensi pribadi",
      "t": "Taruh di `~/.claude/CLAUDE.md`. Ini gaya kerjamu, dan berlaku di semua project-mu."
     },
     {
      "h": "Aturan (b), standar tim",
      "t": "Taruh di `CLAUDE.md` project dan commit, supaya semua orang memakai package manager yang sama."
     },
     {
      "h": "Aturan (c), khusus satu folder",
      "t": "Taruh di `legacy/CLAUDE.md`. Aturan ini hanya dimuat saat Claude bekerja di folder itu, sehingga tidak memenuhi konteks saat bekerja di bagian lain."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Standar tim ditulis di `~/.claude/CLAUDE.md`, dan rekan setim tidak mengikutinya. Kenapa?",
    "opts": [
     {
      "t": "Karena CLAUDE.md hanya dibaca oleh model Opus, bukan Sonnet atau Haiku yang dipakai rekan setim",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan model."
     },
     {
      "t": "Karena file level user bersifat pribadi dan tidak ikut ke repository",
      "ok": true,
      "why": "Benar. Rekan setim tidak pernah menerima file itu."
     },
     {
      "t": "Karena aturan di CLAUDE.md hanya berlaku sehari",
      "ok": false,
      "why": "Salah. Tidak ada batas waktu seperti itu."
     },
     {
      "t": "Karena rekan setim harus menjalankan `/compact` dulu supaya aturan baru di CLAUDE.md terbaca",
      "ok": false,
      "why": "Salah. `/compact` tidak memuat file dari komputer orang lain."
     }
    ]
   },
   {
    "q": "Di mana sebaiknya perintah test project (`npm test`) ditulis supaya seluruh tim memakainya?",
    "opts": [
     {
      "t": "`CLAUDE.md` di root project, di-commit",
      "ok": true,
      "why": "Benar. Semua kontributor mendapatkannya."
     },
     {
      "t": "Di chat setiap kali memulai sesi baru, oleh setiap developer",
      "ok": false,
      "why": "Salah. Ini harus diulang terus dan tidak sampai ke rekan setim."
     },
     {
      "t": "`~/.claude/CLAUDE.md`",
      "ok": false,
      "why": "Salah. File ini pribadi."
     },
     {
      "t": "Di file `README.md` saja",
      "ok": false,
      "why": "Salah. README tidak otomatis dibaca sebagai instruksi Claude Code."
     }
    ]
   },
   {
    "q": "Kapan CLAUDE.md di subfolder (misalnya `legacy/CLAUDE.md`) dimuat?",
    "opts": [
     {
      "t": "Selalu, di setiap sesi",
      "ok": false,
      "why": "Salah. Itu perilaku CLAUDE.md level project."
     },
     {
      "t": "Hanya saat menjalankan `/init`",
      "ok": false,
      "why": "Salah. `/init` membuat CLAUDE.md awal, bukan memuat file subfolder."
     },
     {
      "t": "Tidak pernah, karena hanya file di root yang dibaca",
      "ok": false,
      "why": "Salah. File di subfolder juga dibaca, tapi hanya saat relevan."
     },
     {
      "t": "Hanya saat Claude membaca atau mengedit file di folder itu",
      "ok": true,
      "why": "Benar. Konteks tetap ramping saat bekerja di bagian lain."
     }
    ]
   },
   {
    "q": "Mana isi CLAUDE.md yang paling baik?",
    "opts": [
     {
      "t": "\"Jalankan `npm test` sebelum commit. Gunakan async/await, bukan callback.\"",
      "ok": true,
      "why": "Benar. Spesifik dan bisa langsung dijalankan."
     },
     {
      "t": "\"Tulis kode yang bersih dan bagus, dan selalu ikuti praktik terbaik yang berlaku di industri.\"",
      "ok": false,
      "why": "Salah. Terlalu samar untuk diikuti."
     },
     {
      "t": "\"Token database: db_live_83kf...\"",
      "ok": false,
      "why": "Salah. Secret tidak boleh ada di CLAUDE.md."
     },
     {
      "t": "Seluruh isi dokumentasi API, 5.000 baris, supaya Claude selalu punya referensi lengkap",
      "ok": false,
      "why": "Salah. CLAUDE.md dibaca setiap sesi, jadi harus padat."
     }
    ]
   },
   {
    "q": "Preferensi \"jelaskan dengan singkat\" berlaku untuk semua project milikmu. Di mana ditulis?",
    "opts": [
     {
      "t": "Di CLAUDE.md setiap project, lalu di-commit",
      "ok": false,
      "why": "Salah. Rekan setim jadi ikut menerima preferensi pribadimu."
     },
     {
      "t": "`~/.claude/CLAUDE.md`",
      "ok": true,
      "why": "Benar. Pribadi, dan berlaku di semua project-mu."
     },
     {
      "t": "Di `.mcp.json`",
      "ok": false,
      "why": "Salah. File ini untuk konfigurasi server MCP."
     },
     {
      "t": "Di CLAUDE.md subfolder",
      "ok": false,
      "why": "Salah. Hanya berlaku di satu folder."
     }
    ]
   }
  ],
  "keep": "Pertanyaan penentunya: \"Siapa yang butuh aturan ini, dan di mana?\" Berikutnya, topik CLAUDE.local.md & @import melengkapi jawabannya untuk aturan pribadi yang khusus satu project.",
  "related": [
   "d3-1",
   "d3-2"
  ],
  "file": "topik/d3/01-hirarki-claude-md.md"
 },
 "d3-1": {
  "why": "Di topik Hirarki CLAUDE.md, kamu belajar dua jenis tempat: aturan tim di project, dan aturan pribadi di folder home. Masih ada satu celah: aturan yang pribadi **dan** hanya berlaku untuk satu project, misalnya URL server sandbox milikmu. Topik ini membahas `CLAUDE.local.md` untuk celah itu, dan sintaks `@import` untuk memecah CLAUDE.md yang mulai terlalu besar. Keduanya muncul di soal skenario tentang konfigurasi.",
  "concepts": [
   {
    "h": "CLAUDE.local.md untuk pribadi di satu project",
    "def": "`CLAUDE.local.md` berisi instruksi pribadi yang khusus untuk project ini. File ini dimuat bersama CLAUDE.md project, tapi tidak di-commit.",
    "pts": [
     "Contoh isi: URL sandbox milikmu, data test pilihanmu, apa pun yang benar untukmu tapi salah untuk tim",
     "Tambahkan `CLAUDE.local.md` ke `.gitignore`, supaya tidak ikut ter-commit",
     "Melengkapi peta penempatan: tim → CLAUDE.md project; pribadi di semua project → `~/.claude/CLAUDE.md`; pribadi di project ini → `CLAUDE.local.md`"
    ]
   },
   {
    "h": "Impor file dengan @path",
    "def": "CLAUDE.md bisa menarik isi file lain dengan menulis `@path/ke/file`, misalnya `Lihat @README.md untuk gambaran project dan @docs/git-workflow.md untuk alur git.`",
    "pts": [
     "Path relatif dihitung dari file yang mengimpor, bukan dari folder tempat Claude Code dijalankan",
     "File yang diimpor boleh mengimpor file lain lagi, dengan batas kedalaman tertentu",
     "`@path` di dalam backtick atau code block diabaikan, jadi contoh kode tidak ikut terimpor"
    ]
   },
   {
    "h": "Impor merapikan, bukan menghemat",
    "def": "File yang diimpor tetap dimuat saat sesi dimulai. Impor membantu merapikan isi, bukan mengurangi konteks.",
    "pts": [
     "Gunakan impor untuk menghindari duplikasi, misalnya standar yang sama dipakai beberapa package",
     "Kalau tujuannya menghemat konteks, pakai aturan yang hanya dimuat saat relevan (topik .claude/rules/ per path)",
     "File yang diimpor sebaiknya tetap padat, karena isinya ikut dibaca di setiap sesi"
    ]
   }
  ],
  "trap": "Menaruh URL sandbox pribadi di CLAUDE.md project yang di-commit, sehingga rekan setim ikut memakai sandbox orang lain. Jawaban yang benar adalah `CLAUDE.local.md` yang ada di `.gitignore`. Jebakan kedua: mengira `@import` menghemat konteks, padahal file yang diimpor tetap dimuat.",
  "exIntro": "Contoh pertama memisahkan aturan pribadi dari aturan tim. Contoh kedua merapikan CLAUDE.md dengan impor.",
  "examples": [
   {
    "title": "URL sandbox yang tertukar",
    "ctx": "Developer A menulis \"Gunakan API sandbox di https://sandbox-andi.example.com\" di CLAUDE.md project lalu meng-commit-nya. Esoknya, Claude Code milik developer B mengirim request test ke sandbox milik A.",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "Aturan pribadi masuk ke file tim, sehingga ikut terbawa ke semua orang."
     },
     {
      "h": "Pindahkan ke CLAUDE.local.md",
      "t": "A menulis URL sandbox-nya di `CLAUDE.local.md`, dan B menulis miliknya sendiri di file yang sama di komputernya."
     },
     {
      "h": "Cegah terulang",
      "t": "Tambahkan `CLAUDE.local.md` ke `.gitignore`. Di CLAUDE.md project cukup ditulis aturan umum: \"Gunakan sandbox milikmu sendiri untuk test API.\""
     }
    ]
   },
   {
    "title": "CLAUDE.md monorepo yang terlalu panjang",
    "ctx": "Sebuah monorepo punya CLAUDE.md 600 baris, dan standar test yang sama disalin di tiga tempat.",
    "steps": [
     {
      "h": "Pisahkan per topik",
      "t": "Pindahkan standar kode ke `standards/coding-style.md` dan standar test ke `standards/testing.md`."
     },
     {
      "h": "Impor dari CLAUDE.md",
      "t": "Tulis `Standar kode ada di @./standards/coding-style.md` dan `Standar test ada di @./standards/testing.md`. Tidak ada lagi duplikasi."
     },
     {
      "h": "Sadari batasnya",
      "t": "Isi kedua file itu tetap dimuat di setiap sesi. Kalau standar test hanya relevan saat mengedit file test, lebih hemat memakai aturan per path."
     }
    ],
    "code": "# CLAUDE.md (root project)\n\nGambaran project ada di @README.md.\nStandar kode ada di @./standards/coding-style.md\nStandar test ada di @./standards/testing.md"
   }
  ],
  "quiz": [
   {
    "q": "URL sandbox pribadimu hanya berlaku untuk project ini. Di mana ditulis?",
    "opts": [
     {
      "t": "CLAUDE.md project yang di-commit, di bagian \"Catatan pribadi\"",
      "ok": false,
      "why": "Salah. Rekan setim jadi ikut memakai sandbox milikmu."
     },
     {
      "t": "`~/.claude/CLAUDE.md`, dengan catatan khusus untuk path project ini",
      "ok": false,
      "why": "Salah. File ini berlaku di semua project-mu, padahal sandbox-nya hanya untuk project ini."
     },
     {
      "t": "`CLAUDE.local.md`, yang dimasukkan ke `.gitignore`",
      "ok": true,
      "why": "Benar. Pribadi dan khusus project ini."
     },
     {
      "t": "`.mcp.json`",
      "ok": false,
      "why": "Salah. File ini untuk konfigurasi server MCP."
     }
    ]
   },
   {
    "q": "Path relatif di `@./standards/testing.md` dihitung dari mana?",
    "opts": [
     {
      "t": "Dari lokasi file yang berisi impor itu",
      "ok": true,
      "why": "Benar. Impor dihitung relatif terhadap file yang mengimpor."
     },
     {
      "t": "Dari folder home pengguna",
      "ok": false,
      "why": "Salah. Folder home tidak dipakai sebagai acuan."
     },
     {
      "t": "Dari folder tempat terminal dibuka",
      "ok": false,
      "why": "Salah. Acuannya adalah file yang mengimpor."
     },
     {
      "t": "Dari root disk",
      "ok": false,
      "why": "Salah. Itu path absolut, bukan relatif."
     }
    ]
   },
   {
    "q": "Apakah `@import` mengurangi jumlah konteks yang dimuat?",
    "opts": [
     {
      "t": "Ya, file yang diimpor hanya dimuat saat Claude membutuhkannya, mirip rules per path",
      "ok": false,
      "why": "Salah. Itu perilaku aturan per path."
     },
     {
      "t": "Ya, isinya diringkas otomatis",
      "ok": false,
      "why": "Salah. Tidak ada peringkasan otomatis."
     },
     {
      "t": "Ya, impor hanya memuat judul file",
      "ok": false,
      "why": "Salah. Seluruh isi file dimuat."
     },
     {
      "t": "Tidak, file yang diimpor tetap dimuat saat sesi dimulai",
      "ok": true,
      "why": "Benar. Untuk menghemat konteks, pakai aturan yang dimuat sesuai path."
     }
    ]
   },
   {
    "q": "Kenapa `CLAUDE.local.md` sebaiknya ditambahkan ke `.gitignore`?",
    "opts": [
     {
      "t": "Supaya Claude Code tidak membacanya kecuali diminta secara eksplisit",
      "ok": false,
      "why": "Salah. Claude Code tetap membacanya. `.gitignore` hanya mencegah file itu di-commit."
     },
     {
      "t": "Karena file itu berisi secret",
      "ok": false,
      "why": "Salah. Secret tetap tidak boleh ditulis di sana. Alasannya adalah sifat pribadinya."
     },
     {
      "t": "Supaya instruksi pribadi tidak ikut ter-commit ke repository tim",
      "ok": true,
      "why": "Benar. Setiap orang punya versinya sendiri."
     },
     {
      "t": "Supaya file itu tidak terlalu besar dan tidak memenuhi konteks setiap sesi",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan ukuran."
     }
    ]
   },
   {
    "q": "Bagaimana dengan `@README.md` yang ditulis di dalam code block di CLAUDE.md?",
    "opts": [
     {
      "t": "Diimpor dua kali",
      "ok": false,
      "why": "Salah. Ia justru tidak diimpor."
     },
     {
      "t": "Diabaikan, tidak diimpor",
      "ok": true,
      "why": "Benar. Impor di dalam backtick atau code block diabaikan."
     },
     {
      "t": "Menyebabkan error saat sesi dimulai",
      "ok": false,
      "why": "Salah. Ini tidak menyebabkan error."
     },
     {
      "t": "Diimpor hanya saat menjalankan `/memory`",
      "ok": false,
      "why": "Salah. `/memory` membuka file memori untuk diedit."
     }
    ]
   }
  ],
  "keep": "Sekarang peta penempatanmu lengkap: tim, pribadi di semua project, dan pribadi di project ini. Berikutnya, topik .claude/rules/ per path membahas cara memuat aturan hanya saat relevan, supaya konteks tetap hemat.",
  "related": [
   "d3-0",
   "d3-2"
  ],
  "file": "topik/d3/02-claude-local-import.md"
 },
 "d3-2": {
  "why": "Di topik CLAUDE.local.md & @import, kamu belajar bahwa file yang diimpor tetap dimuat di setiap sesi. Kalau project-mu punya banyak konvensi, misalnya untuk API, test, migrasi database, dan komponen React, memuat semuanya setiap saat memboroskan konteks, padahal kebanyakan tidak relevan dengan file yang sedang dikerjakan. Folder `.claude/rules/` menyelesaikan masalah ini: aturan hanya dimuat saat Claude menyentuh file yang cocok. Ujian menguji kapan memakai fitur ini dan kapan cukup CLAUDE.md di subfolder.",
  "concepts": [
   {
    "h": "File aturan dengan frontmatter paths",
    "def": "Setiap file di `.claude/rules/` adalah satu topik aturan. Bagian **frontmatter** (blok YAML di antara `---` di awal file) berisi daftar `paths`, yaitu pola glob file yang menjadi sasaran aturan itu.",
    "pts": [
     "Contoh: `paths: [\"src/api/**/*\"]` untuk semua file di folder API",
     "Isi di bawah frontmatter adalah aturannya, ditulis seperti CLAUDE.md biasa",
     "File dikelompokkan per topik, misalnya `testing.md`, `api-conventions.md`, `migrations.md`"
    ]
   },
   {
    "h": "Dimuat hanya saat relevan",
    "def": "Aturan dengan `paths` hanya dimuat saat Claude Code mengedit file yang cocok dengan polanya.",
    "pts": [
     "Saat mengedit `src/api/orders.ts`, aturan API dimuat, sedangkan aturan React tidak",
     "Konteks tetap ramping, dan aturan yang tidak relevan tidak mengganggu perhatian Claude",
     "Inilah beda utamanya dengan `@import`, yang selalu dimuat"
    ]
   },
   {
    "h": "Rules per path atau CLAUDE.md subfolder",
    "def": "Keduanya sama-sama memuat aturan secara bersyarat, tapi cocok untuk bentuk codebase yang berbeda.",
    "pts": [
     "**Rules dengan `paths`:** untuk konvensi yang berlaku pada file yang **tersebar** di banyak folder, misalnya file test `**/*.test.ts` yang ada di mana-mana",
     "**CLAUDE.md subfolder:** untuk konvensi yang terikat pada **satu folder** tertentu dan tidak dibutuhkan di tempat lain",
     "Pertanyaan penentunya: \"Apakah file sasarannya berkumpul di satu folder, atau tersebar?\""
    ]
   }
  ],
  "trap": "Menaruh konvensi file test ke CLAUDE.md di setiap subfolder yang punya test, padahal file test tersebar di puluhan folder. Jawaban yang benar adalah satu file di `.claude/rules/` dengan `paths: [\"**/*.test.ts\"]`. Jebakan kebalikannya: menulis semua konvensi di CLAUDE.md root sehingga semuanya selalu dimuat.",
  "exIntro": "Contoh pertama membuat aturan untuk file test yang tersebar. Contoh kedua memilih antara rules dan CLAUDE.md subfolder.",
  "examples": [
   {
    "title": "Konvensi test di seluruh codebase",
    "ctx": "File test project-mu tersebar di 40 folder. Tim ingin semua test memakai blok `describe/it` dan tidak me-mock database.",
    "steps": [
     {
      "h": "Buat file aturan",
      "t": "`.claude/rules/testing.md`."
     },
     {
      "h": "Tulis pola glob",
      "t": "Di frontmatter, tulis `paths: [\"**/*.test.ts\", \"**/*.test.tsx\"]`, sehingga pola ini mencakup file test di folder mana pun."
     },
     {
      "h": "Tulis aturannya",
      "t": "\"Test wajib memakai blok describe/it. Gunakan data factory, bukan nilai hardcode. Jangan mock database, pakai database test.\" Aturan ini hanya dimuat saat Claude mengedit file test."
     }
    ],
    "code": "---\npaths: [\"**/*.test.ts\", \"**/*.test.tsx\"]\n---\n\nTest wajib memakai blok describe/it.\nGunakan data factory, bukan nilai hardcode.\nJangan mock database. Gunakan database test."
   },
   {
    "title": "Dua konvensi, dua tempat",
    "ctx": "Project-mu punya dua konvensi baru: (a) semua file migrasi database di `db/migrations/` wajib bisa di-rollback, dan (b) semua file `*.sql` di seluruh project wajib memakai huruf kapital untuk kata kunci SQL.",
    "steps": [
     {
      "h": "Konvensi (a), satu folder",
      "t": "Semua file migrasi ada di `db/migrations/`. Tulis di `db/migrations/CLAUDE.md`."
     },
     {
      "h": "Konvensi (b), file tersebar",
      "t": "File `*.sql` ada di banyak folder. Buat `.claude/rules/sql-style.md` dengan `paths: [\"**/*.sql\"]`."
     },
     {
      "h": "Periksa hasilnya",
      "t": "Saat mengedit `reports/monthly.sql`, hanya aturan SQL yang dimuat. Saat mengedit migrasi `.sql`, kedua aturan dimuat. Saat mengedit file React, tidak satu pun dimuat."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Kapan aturan di `.claude/rules/` dengan `paths` dimuat?",
    "opts": [
     {
      "t": "Selalu, di setiap sesi",
      "ok": false,
      "why": "Salah. Itu perilaku CLAUDE.md project."
     },
     {
      "t": "Hanya saat Claude mengedit file yang cocok dengan pola di `paths`",
      "ok": true,
      "why": "Benar. Aturan yang tidak relevan tidak ikut dimuat."
     },
     {
      "t": "Hanya saat menjalankan `/memory`",
      "ok": false,
      "why": "Salah. `/memory` membuka file memori untuk diedit."
     },
     {
      "t": "Hanya saat pengguna memanggilnya dengan slash command yang namanya sama dengan nama file rule-nya",
      "ok": false,
      "why": "Salah. Pemuatannya otomatis berdasarkan file yang diedit."
     }
    ]
   },
   {
    "q": "Konvensi file test berlaku untuk file `*.test.ts` yang tersebar di 40 folder. Solusi terbaik?",
    "opts": [
     {
      "t": "Satu file `.claude/rules/testing.md` dengan `paths: [\"**/*.test.ts\"]`",
      "ok": true,
      "why": "Benar. Satu pola glob mencakup semua file test di mana pun."
     },
     {
      "t": "CLAUDE.md di setiap folder yang punya file test, masing-masing berisi konvensi yang sama",
      "ok": false,
      "why": "Salah. 40 salinan sulit dirawat dan mudah tidak seragam."
     },
     {
      "t": "Menulisnya di CLAUDE.md root",
      "ok": false,
      "why": "Salah. Aturan itu jadi selalu dimuat, bahkan saat tidak mengedit test."
     },
     {
      "t": "Menulisnya di `~/.claude/CLAUDE.md`",
      "ok": false,
      "why": "Salah. Tidak sampai ke rekan setim."
     }
    ]
   },
   {
    "q": "Apa beda utama rules per path dengan `@import`?",
    "opts": [
     {
      "t": "Rules per path tidak bisa di-commit, sedangkan file yang diimpor ikut ke repository",
      "ok": false,
      "why": "Salah. File di `.claude/rules/` di-commit seperti biasa."
     },
     {
      "t": "`@import` hanya untuk file JSON",
      "ok": false,
      "why": "Salah. `@import` bisa mengimpor file markdown apa pun."
     },
     {
      "t": "Tidak ada bedanya",
      "ok": false,
      "why": "Salah. Cara pemuatannya berbeda."
     },
     {
      "t": "Rules per path dimuat saat relevan, sedangkan file yang diimpor selalu dimuat",
      "ok": true,
      "why": "Benar. Rules per path lebih hemat konteks."
     }
    ]
   },
   {
    "q": "Konvensi hanya berlaku untuk file di folder `db/migrations/`. Pilihan mana yang paling sederhana?",
    "opts": [
     {
      "t": "Rules dengan `paths: [\"**/*\"]`",
      "ok": false,
      "why": "Salah. Pola ini mencakup semua file, jadi aturannya selalu dimuat."
     },
     {
      "t": "`CLAUDE.md` di folder `db/migrations/`",
      "ok": true,
      "why": "Benar. Konvensinya terikat pada satu folder."
     },
     {
      "t": "CLAUDE.md root",
      "ok": false,
      "why": "Salah. Aturan ini jadi dimuat di seluruh project."
     },
     {
      "t": "`CLAUDE.local.md`",
      "ok": false,
      "why": "Salah. File itu untuk aturan pribadi, bukan konvensi tim."
     }
    ]
   },
   {
    "q": "Di mana daftar `paths` ditulis dalam file aturan?",
    "opts": [
     {
      "t": "Di nama filenya, misalnya `testing.ts.md` untuk file test",
      "ok": false,
      "why": "Salah. Nama file hanya penanda topik."
     },
     {
      "t": "Di `.mcp.json`",
      "ok": false,
      "why": "Salah. File itu untuk server MCP."
     },
     {
      "t": "Di frontmatter YAML, di antara `---` di awal file",
      "ok": true,
      "why": "Benar. Isi aturannya ditulis di bawah frontmatter."
     },
     {
      "t": "Di CLAUDE.md root dengan `@import` ke file rule-nya, diikuti daftar polanya",
      "ok": false,
      "why": "Salah. `paths` ditulis di file aturannya sendiri."
     }
    ]
   }
  ],
  "keep": "Pertanyaan penentunya: \"Apakah file sasarannya berkumpul di satu folder, atau tersebar?\" Berikutnya, topik Skills & slash commands membahas cara membuat alur kerja siap pakai yang dipanggil sesuai kebutuhan.",
  "related": [
   "d3-0",
   "d3-1"
  ],
  "file": "topik/d3/03-rules-per-path.md"
 },
 "d3-3": {
  "why": "CLAUDE.md dan rules berisi aturan yang dimuat otomatis. Tapi ada juga alur kerja yang hanya kamu butuhkan sesekali, misalnya review keamanan atau pembuatan test. Menulis ulang prompt panjang setiap kali itu melelahkan dan hasilnya tidak seragam. **Skill** adalah alur kerja siap pakai yang dipanggil dengan perintah `/nama` (disebut **slash command**). Ujian menguji field konfigurasinya, terutama cara mengisolasi output dan membatasi tool.",
  "concepts": [
   {
    "h": "Skill dan slash command",
    "def": "Skill adalah ekstensi berbasis prompt yang bisa dipakai ulang. Isinya ditulis di `SKILL.md` dengan frontmatter YAML, lalu dipanggil dengan `/nama-skill`.",
    "pts": [
     "**Lokasi project:** `.claude/skills/<nama>/SKILL.md`, di-commit dan tersedia untuk semua orang yang clone repository",
     "**Lokasi pribadi:** `~/.claude/skills/<nama>/SKILL.md`, hanya untuk dirimu",
     "Format lama `.claude/commands/<nama>.md` masih didukung, dan sekarang sudah disatukan dengan skills. Keduanya membuat perintah `/nama`"
    ]
   },
   {
    "h": "Field frontmatter yang sering diuji",
    "def": "Tiga field ini mengatur cara skill berjalan.",
    "pts": [
     "**`context: fork`:** skill dijalankan di subagent terisolasi, sehingga output panjangnya tidak memenuhi percakapan utama. Percakapan utama hanya menerima hasil akhirnya",
     "**`allowed-tools`:** membatasi tool yang boleh dipakai skill (prinsip hak minimum). Skill review yang hanya boleh `Read`, `Grep`, dan `Glob` tidak bisa mengubah atau menghapus file",
     "**`argument-hint`:** petunjuk argumen yang ditampilkan saat skill dipanggil tanpa parameter, misalnya \"path file atau folder\""
    ]
   },
   {
    "h": "Skill atau CLAUDE.md",
    "def": "Keduanya sama-sama berisi instruksi, tapi waktu pemakaiannya berbeda.",
    "pts": [
     "**CLAUDE.md:** standar umum yang **selalu** dimuat, misalnya perintah test dan gaya kode",
     "**Skill:** tugas spesifik yang dipanggil **saat dibutuhkan**, misalnya review keamanan atau analisis dependensi",
     "Untuk variasi pribadi dari skill tim, buat skill pribadi dengan nama berbeda supaya tidak mengganggu rekan setim"
    ]
   }
  ],
  "trap": "Skill tanpa pembatasan tool, sehingga skill review bisa mengubah atau menghapus file. Jawaban yang benar memakai `allowed-tools` untuk hak minimum. Jebakan kedua: skill dengan output sangat panjang yang memenuhi percakapan utama, padahal `context: fork` bisa mengisolasinya.",
  "exIntro": "Contoh pertama membuat skill review keamanan untuk tim. Contoh kedua memilih antara skill dan CLAUDE.md.",
  "examples": [
   {
    "title": "Skill /review-security",
    "ctx": "Tim ingin cara standar untuk review keamanan. Saat dijalankan langsung di percakapan, review itu menghasilkan ratusan baris output yang membuat percakapan utama penuh.",
    "steps": [
     {
      "h": "Buat skill project",
      "t": "`.claude/skills/review-security/SKILL.md`, lalu commit supaya seluruh tim bisa memanggil `/review-security`."
     },
     {
      "h": "Isolasi dan batasi",
      "t": "Tambahkan `context: fork` supaya review berjalan di subagent dan hanya ringkasannya yang kembali. Tambahkan `allowed-tools: [Read, Grep, Glob]` supaya skill ini hanya bisa membaca."
     },
     {
      "h": "Beri petunjuk argumen",
      "t": "`argument-hint: \"path file atau folder\"`. Pengguna langsung tahu apa yang harus diberikan."
     }
    ],
    "code": "---\nname: review-security\ndescription: Review kode yang berfokus pada keamanan\ncontext: fork\nallowed-tools: [Read, Grep, Glob]\nargument-hint: \"path file atau folder\"\n---\n\nPeriksa SQL injection, XSS, CSRF, dan authentication bypass.\nUntuk setiap temuan tulis: lokasi, masalah, severity, saran perbaikan."
   },
   {
    "title": "Skill atau CLAUDE.md?",
    "ctx": "Ada dua kebutuhan: (a) \"Selalu gunakan TypeScript strict mode\" dan (b) \"Buat laporan analisis dependensi lengkap\", yang hanya dibutuhkan saat audit bulanan.",
    "steps": [
     {
      "h": "Kebutuhan (a)",
      "t": "Ini standar yang berlaku di setiap pekerjaan. Taruh di CLAUDE.md project, supaya selalu dimuat."
     },
     {
      "h": "Kebutuhan (b)",
      "t": "Ini tugas spesifik yang jarang dipakai. Jadikan skill `/analyze-deps`, supaya instruksinya tidak memenuhi konteks setiap hari."
     },
     {
      "h": "Atur skill (b)",
      "t": "Laporan dependensi bisa panjang, jadi pakai `context: fork`. Skill ini hanya perlu membaca, jadi pakai `allowed-tools: [Read, Grep, Glob]`."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa fungsi `context: fork` di frontmatter skill?",
    "opts": [
     {
      "t": "Menyalin skill ke semua anggota tim",
      "ok": false,
      "why": "Salah. Pembagian ke tim terjadi lewat commit, bukan lewat field ini."
     },
     {
      "t": "Menjalankan skill di subagent terisolasi, sehingga output panjangnya tidak memenuhi percakapan",
      "ok": true,
      "why": "Benar. Percakapan utama hanya menerima hasil akhirnya."
     },
     {
      "t": "Membuat cabang git baru",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan git."
     },
     {
      "t": "Menjalankan skill dua kali secara paralel, lalu memilih hasil yang paling lengkap dan menampilkannya di percakapan",
      "ok": false,
      "why": "Salah. Field ini tidak menggandakan eksekusi."
     }
    ]
   },
   {
    "q": "Skill review hanya boleh membaca kode, bukan mengubahnya. Bagaimana menegakkannya?",
    "opts": [
     {
      "t": "Menulis \"jangan ubah file\" di deskripsi skill",
      "ok": false,
      "why": "Salah. Instruksi tidak menjamin."
     },
     {
      "t": "Memakai `context: fork`",
      "ok": false,
      "why": "Salah. Fork mengisolasi output, tapi tidak membatasi tool."
     },
     {
      "t": "`allowed-tools: [Read, Grep, Glob]`",
      "ok": true,
      "why": "Benar. Skill tidak punya akses ke tool yang bisa mengubah file."
     },
     {
      "t": "`argument-hint: \"read only, jangan ubah file\"`",
      "ok": false,
      "why": "Salah. Ini hanya petunjuk untuk pengguna."
     }
    ]
   },
   {
    "q": "Di mana skill disimpan supaya seluruh tim bisa memakainya?",
    "opts": [
     {
      "t": "`~/.claude/skills/`",
      "ok": false,
      "why": "Salah. Lokasi ini pribadi."
     },
     {
      "t": "`CLAUDE.local.md`",
      "ok": false,
      "why": "Salah. File ini untuk instruksi pribadi."
     },
     {
      "t": "`.mcp.json`",
      "ok": false,
      "why": "Salah. File ini untuk server MCP."
     },
     {
      "t": "`.claude/skills/` di project, di-commit",
      "ok": true,
      "why": "Benar. Semua orang yang clone repository mendapatkannya."
     }
    ]
   },
   {
    "q": "Kapan sebuah instruksi lebih cocok dijadikan skill daripada ditulis di CLAUDE.md?",
    "opts": [
     {
      "t": "Saat instruksi itu untuk tugas spesifik yang hanya dipanggil sesekali",
      "ok": true,
      "why": "Benar. Skill dipanggil sesuai kebutuhan, jadi tidak memenuhi konteks setiap hari."
     },
     {
      "t": "Saat instruksi itu harus berlaku di setiap pekerjaan dan setiap sesi di project",
      "ok": false,
      "why": "Salah. Itu tempatnya CLAUDE.md."
     },
     {
      "t": "Saat instruksi itu berisi secret",
      "ok": false,
      "why": "Salah. Secret tidak boleh ada di skill maupun CLAUDE.md."
     },
     {
      "t": "Saat instruksi itu hanya satu kalimat",
      "ok": false,
      "why": "Salah. Panjang instruksi tidak menentukan tempatnya."
     }
    ]
   },
   {
    "q": "Apa fungsi `argument-hint`?",
    "opts": [
     {
      "t": "Membatasi argumen yang boleh diberikan ke skill, dan menolak argumen lain",
      "ok": false,
      "why": "Salah. Ini hanya petunjuk, bukan validasi."
     },
     {
      "t": "Menampilkan petunjuk argumen saat skill dipanggil tanpa parameter",
      "ok": true,
      "why": "Benar. Pengguna langsung tahu apa yang harus diberikan."
     },
     {
      "t": "Mengisi argumen secara otomatis",
      "ok": false,
      "why": "Salah. Pengguna tetap memberikan argumennya sendiri."
     },
     {
      "t": "Menentukan model dan jumlah token yang dipakai skill saat dipanggil",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan model."
     }
    ]
   }
  ],
  "keep": "Ingat dua field utama: `context: fork` untuk isolasi, dan `allowed-tools` untuk hak minimum. Berikutnya, topik Hooks membahas cara menjamin sebuah perilaku di Claude Code, bukan sekadar menyarankannya.",
  "related": [
   "d1-4",
   "d3-0"
  ],
  "file": "topik/d3/04-skills-slash-commands.md"
 },
 "d3-4": {
  "why": "Di topik Gerbang terprogram, kamu belajar aturan emas ujian: penegakan terprogram mengalahkan panduan di prompt, dengan hook PreToolUse dan PostToolUse di Agent SDK sebagai contohnya. Claude Code punya mekanisme hook yang sama. Instruksi di CLAUDE.md seperti \"jangan pernah jalankan `rm -rf`\" biasanya diikuti, tapi tidak dijamin. Hook di Claude Code adalah perintah shell yang dijalankan otomatis di titik tertentu, dan Claude tidak bisa melewatinya. Setiap kali soal bertanya cara **menjamin** sebuah perilaku di Claude Code, jawabannya hampir selalu hook.",
  "concepts": [
   {
    "h": "Event hook",
    "def": "Hook dipasang pada **event**, yaitu titik tertentu dalam siklus kerja Claude Code.",
    "pts": [
     "**PreToolUse:** sebelum tool dijalankan. Untuk memblokir operasi berbahaya atau menegakkan syarat kepatuhan",
     "**PostToolUse:** setelah tool selesai. Untuk linter, formatter, atau validasi output",
     "**UserPromptSubmit** (saat pengguna mengirim prompt), **Stop** (saat Claude akan selesai, misalnya untuk memastikan langkah wajib sudah dijalankan), **SubagentStop**, **PreCompact**, serta **SessionStart** dan **SessionEnd**"
    ]
   },
   {
    "h": "Konfigurasi di settings.json",
    "def": "Hook ditulis di `settings.json` dengan susunan event → grup matcher → handler.",
    "pts": [
     "**`matcher`** menyaring berdasarkan nama tool, misalnya `\"Bash\"` atau `\"Edit|Write\"`",
     "**`if`** mempersempit ke pemanggilan tertentu, misalnya `\"Bash(rm *)\"`",
     "Hook di `.claude/settings.json` project (di-commit) berlaku untuk seluruh tim. Hook di `~/.claude/settings.json` hanya pribadi",
     "Tidak ada event khusus untuk commit. \"Test wajib sebelum commit\" dibuat dengan PreToolUse pada `Bash` dengan `if` untuk `git commit`"
    ]
   },
   {
    "h": "Exit code menentukan hasil",
    "def": "Script hook mengendalikan hasilnya lewat exit code.",
    "pts": [
     "**Exit 0:** izinkan. Script juga bisa mengembalikan JSON untuk keputusan yang lebih rinci",
     "**Exit 2:** **blokir** aksinya. Alasannya disampaikan lewat stderr, atau lewat JSON `permissionDecision: \"deny\"` beserta alasannya",
     "Karena keputusannya diambil oleh script, hasilnya deterministik"
    ]
   }
  ],
  "trap": "Kalau soal memakai kata JAMIN, SELALU, atau TIDAK PERNAH, jawabannya hook, bukan instruksi di CLAUDE.md. Jebakan lain: hook PostToolUse yang \"melaporkan pelanggaran\" setelah perintah berbahaya dijalankan. Kerusakannya sudah terjadi. Pemblokiran harus di PreToolUse. Jebakan ketiga: hook yang wajib untuk tim tapi ditaruh di `~/.claude/settings.json` pribadi.",
  "exIntro": "Contoh pertama memblokir perintah berbahaya untuk seluruh tim. Contoh kedua memastikan kode selalu di-lint setelah diedit.",
  "examples": [
   {
    "title": "rm -rf tidak boleh dijalankan oleh siapa pun",
    "ctx": "Kebijakan tim: Claude Code tidak boleh pernah menjalankan `rm -rf`, untuk developer mana pun, tanpa pengecualian. Saat ini aturan itu hanya ditulis di CLAUDE.md.",
    "steps": [
     {
      "h": "Kenali sinyalnya",
      "t": "\"Tidak boleh pernah, tanpa pengecualian\" berarti penegakan. CLAUDE.md hanya probabilistik."
     },
     {
      "h": "Pilih event dan lingkup",
      "t": "PreToolUse pada `Bash`, supaya pemblokiran terjadi sebelum perintah berjalan. Taruh di `.claude/settings.json` project yang di-commit, supaya berlaku untuk seluruh tim."
     },
     {
      "h": "Tulis script-nya",
      "t": "Script membaca perintah dari input. Kalau mengandung `rm -rf`, script mengembalikan `permissionDecision: \"deny\"` beserta alasannya. Kalau tidak, script keluar dengan exit 0."
     }
    ],
    "code": "#!/bin/bash\n# .claude/hooks/block-rm.sh: tolak penghapusan rekursif, izinkan yang lain\nCOMMAND=$(jq -r '.tool_input.command')\nif echo \"$COMMAND\" | grep -q 'rm -rf'; then\n  jq -n '{ hookSpecificOutput: {\n    hookEventName: \"PreToolUse\",\n    permissionDecision: \"deny\",\n    permissionDecisionReason: \"Perintah destruktif diblokir oleh kebijakan\"\n  } }'\nelse\n  exit 0\nfi"
   },
   {
    "title": "Lint otomatis setiap kali file diubah",
    "ctx": "Tim sering lupa menjalankan linter, dan instruksi \"selalu jalankan eslint setelah mengedit\" di CLAUDE.md kadang terlewat.",
    "steps": [
     {
      "h": "Pilih event",
      "t": "Lint harus terjadi setelah file berubah, jadi pakai PostToolUse."
     },
     {
      "h": "Pilih matcher",
      "t": "File berubah lewat tool Edit atau Write, jadi `\"matcher\": \"Edit|Write\"`."
     },
     {
      "h": "Pasang di level project",
      "t": "Tulis di `.claude/settings.json` project dan commit. Sekarang setiap edit oleh siapa pun di tim otomatis diikuti `npx eslint --fix`."
     }
    ],
    "code": "{\n  \"hooks\": {\n    \"PostToolUse\": [{\n      \"matcher\": \"Edit|Write\",\n      \"hooks\": [{ \"type\": \"command\", \"command\": \"npx eslint --fix\" }]\n    }]\n  }\n}"
   }
  ],
  "quiz": [
   {
    "q": "Kebijakan: `rm -rf` tidak boleh pernah dijalankan oleh developer mana pun. Solusi yang tepat?",
    "opts": [
     {
      "t": "Instruksi di CLAUDE.md project",
      "ok": false,
      "why": "Salah. Instruksi bersifat probabilistik."
     },
     {
      "t": "Hook PostToolUse yang melaporkan pelanggaran ke tim keamanan",
      "ok": false,
      "why": "Salah. Laporan datang setelah kerusakan terjadi."
     },
     {
      "t": "Hook PreToolUse pada Bash di `.claude/settings.json` project yang memblokir perintah itu",
      "ok": true,
      "why": "Benar. Pemblokiran terjadi sebelum perintah berjalan, dan berlaku untuk seluruh tim."
     },
     {
      "t": "Hook PreToolUse pada Bash di `~/.claude/settings.json` milik ketua tim yang memblokir perintah itu",
      "ok": false,
      "why": "Salah. Hook pribadi tidak berlaku untuk anggota tim lain."
     }
    ]
   },
   {
    "q": "Exit code berapa yang membuat script hook memblokir aksi?",
    "opts": [
     {
      "t": "0",
      "ok": false,
      "why": "Salah. Exit 0 berarti izinkan."
     },
     {
      "t": "1",
      "ok": false,
      "why": "Salah. Yang ditetapkan untuk memblokir adalah exit 2."
     },
     {
      "t": "2",
      "ok": true,
      "why": "Benar. Alasannya disampaikan lewat stderr atau JSON `permissionDecision`."
     },
     {
      "t": "404",
      "ok": false,
      "why": "Salah. Ini bukan exit code hook."
     }
    ]
   },
   {
    "q": "Tim ingin test selalu dijalankan sebelum commit. Bagaimana memasangnya?",
    "opts": [
     {
      "t": "Event `PreCommit`",
      "ok": false,
      "why": "Salah. Tidak ada event khusus untuk commit."
     },
     {
      "t": "PreToolUse dengan matcher `Bash` dan `if` untuk `git commit`",
      "ok": true,
      "why": "Benar. Commit terjadi lewat Bash, jadi hook-nya dipasang di sana."
     },
     {
      "t": "Instruksi \"selalu test sebelum commit\" di CLAUDE.md",
      "ok": false,
      "why": "Salah. Instruksi tidak menjamin."
     },
     {
      "t": "PostToolUse pada `git commit`",
      "ok": false,
      "why": "Salah. Setelah commit, sudah terlambat untuk mencegahnya."
     }
    ]
   },
   {
    "q": "Hook PostToolUse dengan matcher `Edit|Write` cocok untuk apa?",
    "opts": [
     {
      "t": "Memblokir edit sebelum terjadi",
      "ok": false,
      "why": "Salah. Memblokir sebelum aksi adalah tugas PreToolUse."
     },
     {
      "t": "Menyuntikkan konteks tambahan setiap kali pengguna mengirim prompt baru",
      "ok": false,
      "why": "Salah. Itu tugas UserPromptSubmit."
     },
     {
      "t": "Menyimpan state penting sebelum riwayat sesi diringkas otomatis",
      "ok": false,
      "why": "Salah. Itu tugas PreCompact."
     },
     {
      "t": "Menjalankan linter atau formatter setiap kali file diubah",
      "ok": true,
      "why": "Benar. Hook berjalan otomatis setelah setiap edit."
     }
    ]
   },
   {
    "q": "Hook yang harus berlaku untuk seluruh tim sebaiknya ditaruh di mana?",
    "opts": [
     {
      "t": "`.claude/settings.json` project yang di-commit",
      "ok": true,
      "why": "Benar. Semua orang yang clone repository mendapatkannya."
     },
     {
      "t": "`~/.claude/settings.json` milik setiap developer di tim",
      "ok": false,
      "why": "Salah. Lokasi ini pribadi."
     },
     {
      "t": "CLAUDE.md project",
      "ok": false,
      "why": "Salah. CLAUDE.md berisi instruksi, bukan konfigurasi hook."
     },
     {
      "t": "`.mcp.json` di root project, bersama konfigurasi server",
      "ok": false,
      "why": "Salah. File ini untuk server MCP."
     }
    ]
   }
  ],
  "keep": "CLAUDE.md untuk panduan, hook untuk jaminan. Berikutnya, topik Plan Mode vs langsung membahas kapan Claude sebaiknya merencanakan dulu sebelum mengubah kode.",
  "related": [
   "d1-9",
   "d3-0"
  ],
  "file": "topik/d3/05-hooks.md"
 },
 "d3-5": {
  "why": "Saat kamu memberi tugas ke Claude Code, ia bisa langsung mengubah kode, atau menyelidiki dulu lalu menyusun rencana untuk kamu setujui. Langsung mengubah itu cepat, tapi untuk perubahan besar di codebase yang asing, Claude bisa mengubah 30 file ke arah yang salah sebelum kamu sempat sadar. **Plan Mode** mencegah hal itu. Ujian menyajikan sebuah tugas lalu bertanya mode mana yang tepat. Polanya bisa dipelajari dari ciri-ciri tugasnya.",
  "concepts": [
   {
    "h": "Apa itu Plan Mode",
    "def": "Di **Plan Mode**, Claude hanya menyelidiki dan menyusun rencana. Ia tidak mengubah apa pun.",
    "pts": [
     "Claude memakai tool yang hanya membaca, seperti Read, Grep, dan Glob, untuk memahami codebase",
     "Hasilnya adalah rencana implementasi yang kamu tinjau dan setujui",
     "Penyelidikannya aman, tanpa efek samping pada file"
    ]
   },
   {
    "h": "Kapan Plan Mode",
    "def": "Plan Mode tepat saat salah arah itu mahal, atau saat ada beberapa pilihan yang sama-sama masuk akal.",
    "pts": [
     "Perubahan terkoordinasi di banyak file, misalnya migrasi library yang menyentuh puluhan file",
     "Beberapa pendekatan arsitektur yang sama-sama masuk akal, misalnya cara memecah layanan",
     "Codebase yang asing, yang harus dipahami dulu sebelum diubah",
     "Refactor lintas modul"
    ]
   },
   {
    "h": "Kapan eksekusi langsung",
    "def": "Eksekusi langsung tepat saat masalahnya jelas dan lingkupnya kecil. Pola gabungannya: Plan Mode untuk menyelidiki dan merancang, kamu setujui rencananya, lalu eksekusi langsung untuk menjalankannya.",
    "pts": [
     "Perbaikan di satu file",
     "Stack trace yang jelas menunjuk ke bug",
     "Tambahan kecil di file yang sudah dikenal, misalnya satu pemeriksaan validasi",
     "Typo dan edit kecil lainnya"
    ]
   }
  ],
  "trap": "Dua arah. (1) Eksekusi langsung untuk migrasi besar atau keputusan arsitektur di codebase yang asing. (2) Plan Mode untuk typo atau perbaikan satu baris dengan stack trace yang jelas, yang hanya memperlambat tanpa manfaat.",
  "exIntro": "Contoh pertama memakai Plan Mode untuk migrasi. Contoh kedua memilih mode untuk empat tugas.",
  "examples": [
   {
    "title": "Migrasi dari Moment.js ke date-fns",
    "ctx": "Tim ingin mengganti library tanggal Moment.js dengan date-fns. Library ini dipakai di sekitar 45 file dengan pola pemakaian yang berbeda-beda.",
    "steps": [
     {
      "h": "Pilih Plan Mode",
      "t": "Perubahannya menyentuh banyak file, dan ada beberapa cara melakukannya (sekaligus atau bertahap per modul)."
     },
     {
      "h": "Biarkan Claude menyelidiki",
      "t": "Claude memakai Grep untuk menemukan semua pemakaian Moment, mengelompokkannya berdasarkan pola, lalu mengusulkan urutan migrasi per modul beserta risikonya."
     },
     {
      "h": "Setujui, lalu eksekusi",
      "t": "Kamu meninjau rencananya dan meminta modul pembayaran dikerjakan terakhir. Setelah rencananya disetujui, Claude menjalankannya secara langsung, modul demi modul."
     }
    ]
   },
   {
    "title": "Memilih mode untuk empat tugas",
    "ctx": "Ada empat tugas di backlog tim.",
    "steps": [
     {
      "h": "Typo di pesan error, dan memperbaiki `TypeError` di `cart.ts` baris 42 sesuai stack trace",
      "t": "Keduanya jelas dan kecil, jadi pakai eksekusi langsung."
     },
     {
      "h": "Memecah monolit menjadi beberapa layanan",
      "t": "Ada beberapa pendekatan arsitektur yang masuk akal, jadi pakai Plan Mode."
     },
     {
      "h": "Menambahkan fitur ke modul yang belum pernah kamu lihat",
      "t": "Codebase-nya asing, jadi pakai Plan Mode dulu untuk memahami strukturnya, lalu eksekusi langsung setelah rencananya jelas."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa yang dilakukan Claude di Plan Mode?",
    "opts": [
     {
      "t": "Langsung mengubah semua file yang relevan",
      "ok": false,
      "why": "Salah. Plan Mode tidak mengubah apa pun."
     },
     {
      "t": "Menyelidiki dengan tool yang hanya membaca, lalu menyusun rencana untuk disetujui",
      "ok": true,
      "why": "Benar. Penyelidikannya aman, tanpa efek samping."
     },
     {
      "t": "Menjalankan semua test",
      "ok": false,
      "why": "Salah. Itu bukan fungsi Plan Mode."
     },
     {
      "t": "Membuat commit otomatis",
      "ok": false,
      "why": "Salah. Plan Mode tidak membuat perubahan."
     }
    ]
   },
   {
    "q": "Ada `TypeError` dengan stack trace yang jelas menunjuk ke `cart.ts` baris 42. Mode apa yang tepat?",
    "opts": [
     {
      "t": "Plan Mode, karena semua bug harus direncanakan",
      "ok": false,
      "why": "Salah. Bug kecil yang jelas hanya diperlambat oleh Plan Mode."
     },
     {
      "t": "Plan Mode, lalu meminta persetujuan seluruh tim",
      "ok": false,
      "why": "Salah. Prosesnya berlebihan untuk perbaikan satu baris."
     },
     {
      "t": "Eksekusi langsung",
      "ok": true,
      "why": "Benar. Masalahnya jelas dan lingkupnya kecil."
     },
     {
      "t": "Tidak memakai Claude Code",
      "ok": false,
      "why": "Salah. Claude Code cocok untuk perbaikan seperti ini."
     }
    ]
   },
   {
    "q": "Migrasi library yang menyentuh 45 file sebaiknya dimulai dengan apa?",
    "opts": [
     {
      "t": "Plan Mode untuk menyelidiki pemakaian dan menyusun urutan migrasi",
      "ok": true,
      "why": "Benar. Salah arah di 45 file itu mahal."
     },
     {
      "t": "Eksekusi langsung di semua file sekaligus, lalu memperbaiki yang rusak satu per satu",
      "ok": false,
      "why": "Salah. Risikonya tinggi tanpa pemahaman dan rencana."
     },
     {
      "t": "Mengedit satu file secara acak dulu, lalu melihat bagian mana yang ikut rusak",
      "ok": false,
      "why": "Salah. Tanpa gambaran utuh, urutannya bisa salah."
     },
     {
      "t": "Menulis ulang seluruh aplikasi",
      "ok": false,
      "why": "Salah. Ini jauh berlebihan."
     }
    ]
   },
   {
    "q": "Apa pola gabungan yang disarankan untuk perubahan besar?",
    "opts": [
     {
      "t": "Eksekusi langsung, lalu Plan Mode untuk memeriksa hasilnya",
      "ok": false,
      "why": "Salah. Urutannya terbalik."
     },
     {
      "t": "Plan Mode saja, tanpa eksekusi, supaya tidak ada perubahan yang berisiko sama sekali",
      "ok": false,
      "why": "Salah. Rencananya tetap harus dijalankan."
     },
     {
      "t": "Bergantian mode di setiap file",
      "ok": false,
      "why": "Salah. Ini tidak efisien dan tidak terarah."
     },
     {
      "t": "Plan Mode untuk menyelidiki dan merancang, persetujuan, lalu eksekusi langsung",
      "ok": true,
      "why": "Benar. Rencana yang disetujui dijalankan dengan percaya diri."
     }
    ]
   },
   {
    "q": "Mana tugas yang paling tepat dikerjakan dengan Plan Mode?",
    "opts": [
     {
      "t": "Memperbaiki typo di pesan error",
      "ok": false,
      "why": "Salah. Ini edit kecil yang jelas."
     },
     {
      "t": "Memutuskan cara memecah monolit menjadi beberapa layanan",
      "ok": true,
      "why": "Benar. Ada beberapa pendekatan arsitektur yang sama-sama masuk akal."
     },
     {
      "t": "Menambahkan satu pemeriksaan validasi di file yang sudah dikenal",
      "ok": false,
      "why": "Salah. Ini tambahan kecil yang jelas."
     },
     {
      "t": "Mengganti nama satu variabel lokal di satu fungsi yang pendek",
      "ok": false,
      "why": "Salah. Ini edit kecil di satu tempat."
     }
    ]
   }
  ],
  "keep": "Tanyakan dua hal: \"Seberapa mahal kalau salah arah?\" dan \"Apakah ada lebih dari satu cara yang masuk akal?\" Berikutnya, topik Perintah sesi membahas perintah untuk mengatur konteks dan memori Claude Code.",
  "related": [
   "d4-3",
   "d2-6"
  ],
  "file": "topik/d3/06-plan-mode.md"
 },
 "d3-6": {
  "why": "Sesi Claude Code yang panjang terus menambah riwayat: hasil baca file, output perintah, dan percakapan. Di topik stop_reason, kamu belajar bahwa context window punya batas. Claude Code menyediakan perintah bawaan untuk mengatur konteks dan memori sesi. Ujian menguji apa yang dilakukan setiap perintah, dan satu hal penting: aturan mana yang tetap berlaku setelah riwayat diringkas, dan mana yang hilang.",
  "concepts": [
   {
    "h": "/compact: meringkas riwayat",
    "def": "`/compact` meringkas riwayat percakapan untuk membebaskan ruang di context window. Perintah ini berguna di sesi investigasi panjang yang penuh dengan output tool.",
    "pts": [
     "**CLAUDE.md di root project tetap berlaku:** setelah peringkasan, file itu dibaca ulang dari disk dan dimasukkan kembali",
     "**Instruksi yang hanya diketik di chat bisa hilang**, karena ikut diringkas",
     "Detail persis seperti angka, tanggal, dan nilai spesifik juga bisa hilang dalam ringkasan"
    ]
   },
   {
    "h": "/init, /memory, /context",
    "def": "Tiga perintah ini mengatur file memori dan memeriksa apa yang dimuat.",
    "pts": [
     "**`/init`:** membuat CLAUDE.md awal dengan menganalisis codebase. Titik awal yang baik untuk project baru",
     "**`/memory`:** membuka file memori (CLAUDE.md) untuk diedit, supaya aturan dan konteks tersimpan untuk sesi-sesi berikutnya",
     "**`/context`:** menampilkan apa saja yang dimuat di sesi saat ini. Ini langkah pertama saat Claude terlihat mengabaikan sebuah instruksi"
    ]
   },
   {
    "h": "Aturan permanen tempatnya di file",
    "def": "Pelajaran utamanya: chat itu sementara, file itu permanen.",
    "pts": [
     "Aturan yang harus berlaku terus, tulis di CLAUDE.md (atau di rules, atau di hook kalau wajib)",
     "Mengetik aturan yang sama di chat setiap sesi itu melelahkan, dan aturannya bisa hilang setelah `/compact`",
     "Kalau Claude mengabaikan aturan, cek dulu dengan `/context` apakah file aturannya memang dimuat"
    ]
   }
  ],
  "trap": "Aturan permanen yang hanya diketik di chat, misalnya \"mulai sekarang selalu pakai pnpm\". Setelah `/compact` atau di sesi baru, aturan itu hilang. Jawaban yang benar adalah menyimpannya di file seperti CLAUDE.md. Jebakan kedua: langsung menulis ulang instruksi saat Claude mengabaikannya, padahal langkah pertama yang tepat adalah memeriksa dengan `/context` apa yang benar-benar dimuat.",
  "exIntro": "Contoh pertama menelusuri aturan yang hilang setelah `/compact`. Contoh kedua men-debug instruksi yang diabaikan.",
  "examples": [
   {
    "title": "\"Tadi saya sudah bilang pakai pnpm\"",
    "ctx": "Di awal sesi panjang, developer mengetik \"Mulai sekarang pakai pnpm, bukan npm.\" Setelah dua jam dan satu kali `/compact`, Claude kembali menjalankan `npm install`.",
    "steps": [
     {
      "h": "Pahami kenapa hilang",
      "t": "Instruksi itu hanya ada di riwayat chat. `/compact` meringkas riwayat, dan detail itu tidak ikut terbawa."
     },
     {
      "h": "Bandingkan dengan CLAUDE.md",
      "t": "Aturan di CLAUDE.md root dibaca ulang dari disk setelah `/compact`, jadi tetap berlaku."
     },
     {
      "h": "Simpan di file",
      "t": "Tulis \"Gunakan pnpm, bukan npm\" di CLAUDE.md project, misalnya lewat `/memory`. Aturan itu sekarang bertahan setelah `/compact` dan di setiap sesi baru."
     }
    ]
   },
   {
    "title": "Aturan di rules yang diabaikan",
    "ctx": "Tim menulis aturan di `.claude/rules/api.md`, tapi Claude tidak mengikutinya saat mengedit `src/api/orders.ts`.",
    "steps": [
     {
      "h": "Periksa yang dimuat",
      "t": "Jalankan `/context`. Ternyata `api.md` tidak ada di daftar file yang dimuat."
     },
     {
      "h": "Temukan penyebabnya",
      "t": "Frontmatter berisi `paths: [\"api/**/*\"]`, padahal file-nya ada di `src/api/`. Polanya tidak cocok."
     },
     {
      "h": "Perbaiki polanya",
      "t": "Ubah menjadi `paths: [\"src/api/**/*\"]`, lalu jalankan `/context` lagi untuk memastikan aturannya sekarang dimuat. Menulis ulang aturannya dengan huruf kapital tidak akan pernah memperbaiki masalah ini."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Setelah `/compact`, aturan mana yang tetap berlaku?",
    "opts": [
     {
      "t": "Semua instruksi yang pernah diketik di chat, karena `/compact` menyimpannya utuh di ringkasan",
      "ok": false,
      "why": "Salah. Instruksi di chat ikut diringkas dan bisa hilang."
     },
     {
      "t": "Aturan di CLAUDE.md root project, karena dibaca ulang dari disk",
      "ok": true,
      "why": "Benar. Aturan yang ada di file bertahan setelah `/compact`."
     },
     {
      "t": "Hanya instruksi terakhir yang diketik",
      "ok": false,
      "why": "Salah. Tidak ada jaminan untuk instruksi di chat."
     },
     {
      "t": "Tidak ada aturan yang bertahan",
      "ok": false,
      "why": "Salah. CLAUDE.md tetap berlaku."
     }
    ]
   },
   {
    "q": "Claude terlihat mengabaikan sebuah aturan. Apa langkah pertama yang tepat?",
    "opts": [
     {
      "t": "Menulis ulang aturannya dengan huruf kapital",
      "ok": false,
      "why": "Salah. Kalau filenya tidak dimuat, penekanan apa pun tidak membantu."
     },
     {
      "t": "Mengganti ke model yang lebih besar",
      "ok": false,
      "why": "Salah. Masalahnya mungkin file yang tidak dimuat."
     },
     {
      "t": "Menjalankan `/context` untuk melihat apa yang benar-benar dimuat",
      "ok": true,
      "why": "Benar. Pastikan dulu aturannya memang ada di konteks."
     },
     {
      "t": "Menjalankan `/init` untuk membuat ulang CLAUDE.md",
      "ok": false,
      "why": "Salah. Ini bisa menimpa aturan yang sudah ada tanpa menemukan masalahnya."
     }
    ]
   },
   {
    "q": "Apa fungsi `/init`?",
    "opts": [
     {
      "t": "Menghapus semua riwayat sesi sebelumnya",
      "ok": false,
      "why": "Salah. Ini bukan fungsi `/init`."
     },
     {
      "t": "Menjalankan seluruh test project untuk pertama kali",
      "ok": false,
      "why": "Salah. `/init` tidak menjalankan test."
     },
     {
      "t": "Mengatur server MCP",
      "ok": false,
      "why": "Salah. Server MCP diatur di `.mcp.json`."
     },
     {
      "t": "Membuat CLAUDE.md awal dengan menganalisis codebase",
      "ok": true,
      "why": "Benar. Titik awal yang baik untuk project baru."
     }
    ]
   },
   {
    "q": "Kamu ingin aturan \"gunakan pnpm\" berlaku di setiap sesi berikutnya. Apa yang dilakukan?",
    "opts": [
     {
      "t": "Menyimpannya di CLAUDE.md project, misalnya lewat `/memory`",
      "ok": true,
      "why": "Benar. Aturan di file bertahan di setiap sesi dan setelah `/compact`."
     },
     {
      "t": "Mengetiknya lagi di chat setiap awal sesi supaya selalu diingat Claude",
      "ok": false,
      "why": "Salah. Melelahkan, dan bisa hilang setelah `/compact`."
     },
     {
      "t": "Menjalankan `/compact` setelah mengetiknya, supaya aturan itu masuk ke ringkasan sesi",
      "ok": false,
      "why": "Salah. `/compact` justru meringkas instruksi di chat."
     },
     {
      "t": "Menuliskannya di `.mcp.json`",
      "ok": false,
      "why": "Salah. File ini untuk server MCP."
     }
    ]
   },
   {
    "q": "Apa risiko utama `/compact`?",
    "opts": [
     {
      "t": "Menghapus file di disk",
      "ok": false,
      "why": "Salah. `/compact` hanya meringkas riwayat percakapan."
     },
     {
      "t": "Membatalkan semua perubahan kode yang dibuat sejak awal sesi dan mengembalikan file ke versi terakhir di git",
      "ok": false,
      "why": "Salah. Perubahan file tidak tersentuh."
     },
     {
      "t": "Detail persis seperti angka, tanggal, dan instruksi yang hanya ada di chat bisa hilang dalam ringkasan",
      "ok": true,
      "why": "Benar. Simpan hal penting di file sebelum meringkas."
     },
     {
      "t": "Menghapus CLAUDE.md",
      "ok": false,
      "why": "Salah. CLAUDE.md justru dibaca ulang dan tetap berlaku."
     }
    ]
   }
  ],
  "keep": "Chat itu sementara, file itu permanen. Berikutnya, topik CI/CD (headless) membahas cara menjalankan Claude Code otomatis di pipeline tanpa ada orang yang mengetik.",
  "related": [
   "d3-0",
   "d5-1"
  ],
  "file": "topik/d3/07-perintah-sesi.md"
 },
 "d3-7": {
  "why": "**CI/CD** adalah pipeline otomatis yang menjalankan test, review, dan deploy setiap kali ada perubahan kode. Di pipeline tidak ada orang yang mengetik jawaban atau menyetujui izin. Kalau Claude Code dijalankan seperti biasa di sana, ia akan menunggu input selamanya dan pipeline menggantung. Mode **headless** (tanpa antarmuka interaktif) menyelesaikan masalah ini. Skenario \"Claude Code untuk CI\" adalah salah satu skenario ujian, dan flag-flagnya sering diuji.",
  "concepts": [
   {
    "h": "Flag -p untuk mode non-interaktif",
    "def": "Flag `-p` (atau `--print`) adalah flag terpenting untuk CI. Claude Code memproses prompt, mencetak hasilnya, lalu selesai.",
    "pts": [
     "Tanpa `-p`, Claude Code menunggu input pengguna, sehingga pipeline menggantung",
     "Contoh: `claude -p \"Analisis PR ini untuk masalah keamanan\"`",
     "**`--output-format json`** menghasilkan output yang bisa dibaca mesin, misalnya untuk memasang komentar otomatis di PR",
     "**`--json-schema`** memvalidasi output terhadap skema JSON"
    ]
   },
   {
    "h": "Membatasi dan menyetujui tool",
    "def": "Ada tiga flag tool yang mirip namanya tapi fungsinya berbeda.",
    "pts": [
     "**`--tools \"Read,Grep,Glob\"`:** membatasi tool bawaan yang **tersedia**. Prinsip hak minimum untuk otomasi",
     "**`--allowedTools`:** **menyetujui di muka** tool tertentu supaya berjalan tanpa prompt izin",
     "**`--disallowedTools`:** menghapus atau menolak tool tertentu",
     "Job CI yang butuh pembatasan sekaligus tanpa prompt izin memakai `--tools` untuk membatasi dan `--allowedTools` untuk menyetujui"
    ]
   },
   {
    "h": "Review yang efektif di CI",
    "def": "Dua prinsip membuat review otomatis di CI berguna, bukan berisik.",
    "pts": [
     "**Sertakan temuan sebelumnya:** saat ada commit baru, kirim hasil review sebelumnya di prompt dan minta Claude hanya melaporkan masalah yang baru atau belum selesai. Tanpa ini, komentar yang sama muncul berulang kali",
     "**Pisahkan pembuat dan reviewer:** sesi yang menulis kode bias menyetujui kodenya sendiri. Gunakan sesi review yang independen (topik Review multi-instance)"
    ]
   }
  ],
  "trap": "Menjalankan Claude Code di pipeline tanpa `-p`, sehingga job menggantung menunggu input. Jebakan kedua: memakai `--allowedTools` untuk membatasi tool, padahal flag itu menyetujui tool. Pembatasan memakai `--tools`. Jebakan ketiga: review oleh sesi yang sama yang menulis kodenya.",
  "exIntro": "Contoh pertama memperbaiki job CI yang menggantung. Contoh kedua menghentikan komentar review yang berulang.",
  "examples": [
   {
    "title": "Job review yang menggantung",
    "ctx": "Tim menambahkan langkah `claude \"Review PR ini untuk masalah keamanan\"` ke pipeline. Job-nya tidak pernah selesai dan akhirnya timeout setelah satu jam.",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "Tanpa `-p`, Claude Code berjalan dalam mode interaktif dan menunggu input yang tidak pernah datang."
     },
     {
      "h": "Tambahkan mode headless dan output mesin",
      "t": "Pakai `-p` dan `--output-format json`, supaya hasilnya bisa diparse untuk komentar PR."
     },
     {
      "h": "Batasi tool-nya",
      "t": "Review hanya perlu membaca, jadi tambahkan `--tools \"Read,Grep,Glob\"`. Job sekarang selesai dalam hitungan menit dan tidak bisa mengubah file."
     }
    ],
    "code": "claude -p \"Review PR ini untuk masalah keamanan\" \\\n  --output-format json \\\n  --tools \"Read,Grep,Glob\""
   },
   {
    "title": "Komentar yang sama di setiap commit",
    "ctx": "Setiap kali developer menambah commit ke PR, review otomatis memasang ulang 12 komentar yang sama, termasuk yang sudah diperbaiki.",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "Setiap review berjalan tanpa tahu hasil review sebelumnya, sehingga semuanya dilaporkan ulang."
     },
     {
      "h": "Sertakan temuan sebelumnya",
      "t": "Kirim JSON hasil review terakhir di prompt: \"Berikut temuan sebelumnya: [...]. Laporkan HANYA masalah yang baru atau yang belum diperbaiki.\""
     },
     {
      "h": "Tetap independen",
      "t": "Review dijalankan di sesi terpisah dari sesi yang menulis kodenya. Hasilnya, komentarnya hanya berisi hal baru, dan reviewernya tidak bias."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Kenapa job CI yang menjalankan `claude \"Review PR ini\"` menggantung?",
    "opts": [
     {
      "t": "Karena Claude Code tidak bisa membaca PR yang dibuka dari fork repository",
      "ok": false,
      "why": "Salah. Claude Code bisa membaca kode di repository."
     },
     {
      "t": "Karena tanpa `-p`, Claude Code berjalan interaktif dan menunggu input",
      "ok": true,
      "why": "Benar. Di pipeline tidak ada orang yang mengetik."
     },
     {
      "t": "Karena model yang dipakai terlalu kecil",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan model."
     },
     {
      "t": "Karena CI tidak mendukung Claude Code tanpa konfigurasi khusus dari Anthropic",
      "ok": false,
      "why": "Salah. Claude Code bisa dijalankan di CI dengan mode headless."
     }
    ]
   },
   {
    "q": "Flag mana yang membatasi tool bawaan yang tersedia saat dijalankan?",
    "opts": [
     {
      "t": "`--tools \"Read,Grep,Glob\"`",
      "ok": true,
      "why": "Benar. Hanya tool itu yang tersedia."
     },
     {
      "t": "`--allowedTools`",
      "ok": false,
      "why": "Salah. Flag ini menyetujui tool di muka, bukan membatasi."
     },
     {
      "t": "`--output-format json`",
      "ok": false,
      "why": "Salah. Flag ini mengatur format output."
     },
     {
      "t": "`-p`",
      "ok": false,
      "why": "Salah. Flag ini mengaktifkan mode non-interaktif."
     }
    ]
   },
   {
    "q": "Apa fungsi `--allowedTools`?",
    "opts": [
     {
      "t": "Membatasi tool yang tersedia untuk Claude di sesi itu, sehingga tool lain tidak bisa dipakai",
      "ok": false,
      "why": "Salah. Itu fungsi `--tools`."
     },
     {
      "t": "Mengaktifkan mode headless supaya Claude Code berjalan tanpa terminal",
      "ok": false,
      "why": "Salah. Itu fungsi `-p`."
     },
     {
      "t": "Menghapus tool tertentu",
      "ok": false,
      "why": "Salah. Itu fungsi `--disallowedTools`."
     },
     {
      "t": "Menyetujui tool tertentu di muka supaya berjalan tanpa prompt izin",
      "ok": true,
      "why": "Benar. Ini berbeda dengan membatasi."
     }
    ]
   },
   {
    "q": "Review otomatis memasang ulang komentar yang sama di setiap commit. Apa perbaikannya?",
    "opts": [
     {
      "t": "Menjalankan review hanya sekali per minggu, supaya komentar yang sama tidak muncul di setiap push",
      "ok": false,
      "why": "Salah. Masalah baru jadi terlambat ditemukan."
     },
     {
      "t": "Menyertakan temuan sebelumnya di prompt dan meminta hanya masalah baru atau yang belum diperbaiki",
      "ok": true,
      "why": "Benar. Review jadi tahu apa yang sudah dilaporkan."
     },
     {
      "t": "Menaikkan `max_tokens`",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan duplikasi."
     },
     {
      "t": "Mematikan `--output-format json`",
      "ok": false,
      "why": "Salah. Format output tidak menyebabkan duplikasi."
     }
    ]
   },
   {
    "q": "Kenapa kode yang ditulis Claude sebaiknya di-review oleh sesi terpisah?",
    "opts": [
     {
      "t": "Karena sesi yang sama tidak bisa membaca kodenya lagi setelah file ditulis, jadi review-nya kosong",
      "ok": false,
      "why": "Salah. Sesi itu bisa membacanya."
     },
     {
      "t": "Karena satu sesi hanya boleh memakai satu tool, jadi Read untuk review butuh sesi yang terpisah lagi",
      "ok": false,
      "why": "Salah. Tidak ada aturan seperti itu."
     },
     {
      "t": "Karena sesi yang menulis kode masih membawa penalarannya dan bias menyetujui kodenya sendiri",
      "ok": true,
      "why": "Benar. Reviewer independen melihat kodenya dengan mata yang segar."
     },
     {
      "t": "Karena CI mewajibkan dua sesi",
      "ok": false,
      "why": "Salah. Ini prinsip kualitas, bukan aturan CI."
     }
    ]
   }
  ],
  "keep": "Tiga hal untuk CI: `-p` agar tidak menggantung, `--tools` untuk hak minimum, dan reviewer yang independen. Tahap berikutnya membahas konteks dan keandalan, dimulai dari topik Lost-in-the-middle.",
  "related": [
   "d4-7",
   "d3-4"
  ],
  "file": "topik/d3/08-ci-cd-headless.md"
 },
 "d4-0": {
  "why": "Kamu sudah tahu bahwa `system` prompt berisi instruksi umum untuk Claude (topik Dasar Claude API). Tahap ini membahas cara menulis instruksi yang benar-benar bekerja. Domain 4 (Prompt & output terstruktur) berbobot 20%. Soal-soalnya sering menyajikan prompt yang hasilnya mengecewakan, misalnya terlalu banyak temuan palsu, lalu menawarkan beberapa perbaikan. Perbaikan yang benar hampir selalu mengganti kata sifat yang samar dengan kriteria yang bisa diperiksa.",
  "concepts": [
   {
    "h": "Kata sifat samar tidak mengubah perilaku",
    "def": "Instruksi seperti \"bersikaplah konservatif\" atau \"periksa dengan teliti\" terdengar jelas, tapi bisa ditafsirkan dengan banyak cara. Hasilnya hampir tidak berubah.",
    "pts": [
     "\"Be conservative\" tidak mengurangi **false positive** (temuan yang sebenarnya bukan masalah)",
     "\"Be thorough\" tidak menambah cakupan pemeriksaan",
     "Menambahkan kata sifat lain, atau menulisnya dengan huruf kapital, juga tidak membantu"
    ]
   },
   {
    "h": "Kriteria yang bisa diverifikasi",
    "def": "**Kriteria eksplisit** menyebut dengan tepat apa yang harus dan tidak boleh dilakukan. Ujiannya sederhana: orang yang membaca output bisa memeriksa apakah kriteria itu dipenuhi.",
    "pts": [
     "Contoh: \"Tandai HANYA masalah dengan severity high ke atas yang berdampak langsung pada keamanan\"",
     "Contoh: \"Periksa SQL injection, XSS, CSRF, dan authentication bypass\"",
     "Untuk tingkat keparahan (severity), beri definisi dan satu contoh per tingkat"
    ]
   },
   {
    "h": "Susunan system prompt",
    "def": "Prompt yang efektif biasanya disusun dengan urutan yang sama.",
    "pts": [
     "**Peran:** siapa Claude dalam tugas ini",
     "**Kriteria bernomor:** apa yang harus ditandai atau dilakukan",
     "**Batas:** apa yang TIDAK boleh dilakukan, misalnya \"JANGAN sarankan perubahan gaya penulisan\"",
     "**Format output:** bentuk persis hasil yang diharapkan"
    ]
   }
  ],
  "trap": "Opsi jawaban yang hanya menambah atau mempertegas kata sifat, misalnya \"minta Claude lebih konservatif\" atau \"tekankan agar lebih teliti\". Jawaban yang benar menulis kriteria spesifik yang bisa diperiksa, ditambah batas yang jelas.",
  "exIntro": "Contoh pertama memperbaiki prompt code review yang terlalu berisik. Contoh kedua menulis kriteria untuk pemeriksa komentar kode.",
  "examples": [
   {
    "title": "Code review dengan terlalu banyak temuan palsu",
    "ctx": "Tim memakai prompt \"Review kode ini dan laporkan masalah. Bersikaplah konservatif.\" Developer mengeluh 70% temuannya hanya soal gaya penulisan.",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "\"Konservatif\" tidak memberi tahu Claude apa yang termasuk masalah. Claude menafsirkannya sendiri, dan gaya penulisan ikut dilaporkan."
     },
     {
      "h": "Tulis kriteria",
      "t": "\"Laporkan HANYA: (1) bug yang menyebabkan error saat dijalankan, (2) celah keamanan seperti SQL injection atau XSS, (3) kesalahan logika yang mengubah hasil.\""
     },
     {
      "h": "Tambah batas dan format",
      "t": "\"JANGAN laporkan gaya penulisan, penamaan, atau format. Untuk setiap temuan tulis: lokasi, masalah, severity, saran perbaikan.\" Sekarang setiap temuan bisa diperiksa terhadap kriteria."
     }
    ],
    "code": "Kamu adalah reviewer keamanan untuk kode backend.\n\nLaporkan HANYA jika:\n1. Kode menyebabkan error saat dijalankan\n2. Ada celah keamanan (SQL injection, XSS, CSRF, authentication bypass)\n3. Logikanya mengubah hasil secara keliru\n\nJANGAN laporkan: gaya penulisan, penamaan variabel, format.\n\nFormat setiap temuan: lokasi, masalah, severity (critical/high/medium/low), saran perbaikan."
   },
   {
    "title": "Memeriksa komentar kode",
    "ctx": "Tim ingin Claude menandai komentar kode yang menyesatkan. Prompt awalnya: \"Periksa akurasi komentar kode.\"",
    "steps": [
     {
      "h": "Tentukan kapan menandai",
      "t": "\"Tandai komentar HANYA jika: (1) menjelaskan perilaku yang BERTENTANGAN dengan kode, (2) menyebut fungsi atau variabel yang tidak ada, (3) TODO/FIXME untuk bug yang sudah diperbaiki.\""
     },
     {
      "h": "Tentukan kapan tidak menandai",
      "t": "\"JANGAN tandai komentar yang gayanya ketinggalan zaman, salah ketik kecil, atau komentar yang tidak ada.\""
     },
     {
      "h": "Periksa ujiannya",
      "t": "Untuk setiap temuan, seseorang bisa mengecek apakah komentar itu memang bertentangan dengan kodenya. Kriterianya bisa diverifikasi, sedangkan \"periksa akurasi\" tidak."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Prompt code review menghasilkan terlalu banyak temuan palsu. Perbaikan mana yang paling efektif?",
    "opts": [
     {
      "t": "Menambahkan \"bersikaplah sangat konservatif dan laporkan hanya masalah yang benar-benar penting\" ke prompt",
      "ok": false,
      "why": "Salah. Kata sifat samar tidak mengurangi false positive."
     },
     {
      "t": "Menulis instruksi dengan huruf kapital",
      "ok": false,
      "why": "Salah. Penekanan tidak membuat instruksi lebih jelas."
     },
     {
      "t": "Menulis kriteria spesifik tentang apa yang dilaporkan, plus batas tentang apa yang tidak dilaporkan",
      "ok": true,
      "why": "Benar. Kriteria yang bisa diverifikasi mengubah perilaku, kata sifat tidak."
     },
     {
      "t": "Mengganti ke model yang lebih besar",
      "ok": false,
      "why": "Salah. Model yang lebih besar tetap harus menebak arti \"konservatif\"."
     }
    ]
   },
   {
    "q": "Apa ujian sederhana untuk kriteria yang baik?",
    "opts": [
     {
      "t": "Orang yang membaca output bisa memeriksa apakah kriteria itu dipenuhi",
      "ok": true,
      "why": "Benar. Kalau tidak bisa diperiksa, kriterianya masih samar."
     },
     {
      "t": "Kriterianya ditulis dalam bahasa Inggris",
      "ok": false,
      "why": "Salah. Bahasa tidak menentukan kejelasan."
     },
     {
      "t": "Kriterianya sangat panjang",
      "ok": false,
      "why": "Salah. Panjang tidak sama dengan jelas."
     },
     {
      "t": "Kriterianya memakai banyak kata sifat yang tegas",
      "ok": false,
      "why": "Salah. Kata sifat justru membuat kriteria samar."
     }
    ]
   },
   {
    "q": "Mana contoh kriteria eksplisit?",
    "opts": [
     {
      "t": "\"Periksa kodenya dengan teliti dan laporkan semua celah keamanannya\"",
      "ok": false,
      "why": "Salah. \"Teliti\" tidak bisa diperiksa."
     },
     {
      "t": "\"Laporkan masalah yang penting dan berisiko tinggi saja, abaikan yang kecil\"",
      "ok": false,
      "why": "Salah. \"Penting\" ditafsirkan berbeda oleh setiap orang."
     },
     {
      "t": "\"Jadilah reviewer yang hebat\"",
      "ok": false,
      "why": "Salah. Ini peran tanpa kriteria."
     },
     {
      "t": "\"Laporkan hanya SQL injection, XSS, CSRF, dan authentication bypass\"",
      "ok": true,
      "why": "Benar. Daftarnya spesifik dan bisa dicek."
     }
    ]
   },
   {
    "q": "Apa urutan yang disarankan untuk menyusun system prompt?",
    "opts": [
     {
      "t": "Format output, lalu peran, lalu kriteria tanpa nomor",
      "ok": false,
      "why": "Salah. Peran dan kriteria sebaiknya ditetapkan lebih dulu."
     },
     {
      "t": "Peran, kriteria bernomor, batas, lalu format output yang diminta",
      "ok": true,
      "why": "Benar. Inilah susunan yang dianjurkan."
     },
     {
      "t": "Kriteria saja, tanpa peran atau format",
      "ok": false,
      "why": "Salah. Peran dan format membantu hasil yang konsisten."
     },
     {
      "t": "Batas, lalu contoh, lalu peran",
      "ok": false,
      "why": "Salah. Ini bukan susunan yang dianjurkan."
     }
    ]
   },
   {
    "q": "Apa fungsi kalimat batas seperti \"JANGAN sarankan perubahan gaya penulisan\"?",
    "opts": [
     {
      "t": "Memaksa Claude menjawab dalam JSON",
      "ok": false,
      "why": "Salah. Format dijamin oleh skema, bukan oleh kalimat batas."
     },
     {
      "t": "Menyebut dengan jelas apa yang berada di luar tugas, sehingga temuan yang tidak diinginkan berkurang",
      "ok": true,
      "why": "Benar. Batas melengkapi kriteria dari sisi sebaliknya."
     },
     {
      "t": "Menggantikan kebutuhan kriteria positif, karena daftar larangan saja sudah cukup jelas bagi Claude untuk bekerja",
      "ok": false,
      "why": "Salah. Batas melengkapi kriteria, bukan menggantikannya."
     },
     {
      "t": "Menjamin aturan selalu dipatuhi, sehingga tidak perlu gerbang atau validasi lagi di kode",
      "ok": false,
      "why": "Salah. Batas tetap instruksi di prompt, jadi tidak menjamin 100%. Aturan wajib butuh gerbang di kode."
     }
    ]
   }
  ],
  "keep": "Setiap kali melihat kata sifat di prompt, tanyakan: \"Bagaimana orang lain bisa memeriksa ini?\" Berikutnya, topik Few-shot membahas cara memakai contoh untuk menunjukkan cara bernalar dan format.",
  "related": [
   "d4-1",
   "d1-9"
  ],
  "file": "topik/d4/01-kriteria-eksplisit.md"
 },
 "d4-1": {
  "why": "Di topik Kriteria eksplisit, kamu belajar menulis aturan yang bisa diperiksa. Kadang aturan saja belum cukup, terutama untuk kasus yang ambigu atau format yang rumit. **Few-shot** berarti menyertakan beberapa contoh input dan output di prompt supaya Claude melihat langsung apa yang diharapkan. Ujian menguji dua hal: cara memakai few-shot dengan benar, dan batasnya, yaitu few-shot tidak bisa memaksakan kepatuhan.",
  "concepts": [
   {
    "h": "Contoh menunjukkan, bukan hanya menjelaskan",
    "def": "Instruksi yang samar bisa ditafsirkan dengan banyak cara. Contoh menunjukkan format dan cara mengambil keputusan dengan jelas, lalu Claude menerapkan polanya ke kasus baru.",
    "pts": [
     "Gunakan **2–4 contoh** yang terarah",
     "Sertakan alasan di setiap contoh, supaya Claude meniru cara bernalarnya, bukan hanya jawabannya",
     "Claude menggeneralisasi pola, tidak sekadar menyalin contoh"
    ]
   },
   {
    "h": "Pilih contoh yang mengajarkan batas",
    "def": "Contoh yang paling berguna bukan yang paling mudah. Contoh terbaik memperlihatkan di mana garis keputusannya.",
    "pts": [
     "Minimal satu contoh hal yang **TIDAK** boleh ditandai",
     "Minimal satu **kasus tepi** (edge case) yang rumit",
     "Untuk ekstraksi, contoh dari format dokumen yang berbeda-beda membantu Claude menangani variasi"
    ]
   },
   {
    "h": "Batasnya: tidak menegakkan kepatuhan",
    "def": "Few-shot bersifat probabilistik, sama seperti instruksi di prompt. Contoh yang memperlihatkan urutan tool yang benar tidak menjamin urutan itu selalu diikuti.",
    "pts": [
     "Urutan wajib dan aturan kepatuhan butuh penegakan terprogram (topik Gerbang terprogram)",
     "Few-shot cocok untuk format, gaya, dan penilaian di wilayah abu-abu",
     "Kalau soal berkata \"harus selalu\", few-shot bukan jawaban utamanya"
    ]
   }
  ],
  "trap": "Memakai few-shot untuk memaksa urutan pemanggilan tool atau aturan kepatuhan, misalnya \"tambahkan contoh yang menunjukkan verifikasi dilakukan sebelum refund\". Contoh itu probabilistik. Urutan wajib ditegakkan lewat hook, gerbang, atau orkestrasi di kode.",
  "exIntro": "Contoh pertama memakai few-shot untuk kasus yang ambigu. Contoh kedua menunjukkan kapan few-shot tidak cukup.",
  "examples": [
   {
    "title": "Membedakan permintaan pelanggan yang ambigu",
    "ctx": "Agent support sering salah menangani pesan seperti \"Pesanan saya rusak\". Kadang ia langsung mengeskalasi, padahal seharusnya memeriksa pesanan dulu.",
    "steps": [
     {
      "h": "Tambahkan contoh yang ambigu",
      "t": "\"Permintaan: 'Pesanan saya rusak'. Aksi: get_customer → lookup_order → cek status. Alasan: 'rusak' bisa berarti barang rusak, jadi perlu detail pesanan.\""
     },
     {
      "h": "Tambahkan contoh sebaliknya",
      "t": "\"Permintaan: 'Saya mau bicara dengan manajer'. Aksi: langsung escalate_to_human. Alasan: pelanggan secara eksplisit meminta manusia.\""
     },
     {
      "h": "Tambahkan satu kasus tepi",
      "t": "Misalnya pelanggan yang marah tapi masalahnya sederhana. Contoh ini menunjukkan bahwa emosi saja bukan alasan eskalasi. Tiga contoh dengan alasan memberi Claude pola keputusan yang jelas."
     }
    ],
    "code": "Permintaan: \"Pesanan saya rusak\"\nAksi: get_customer -> lookup_order -> cek status\nAlasan: \"rusak\" bisa berarti barang rusak, jadi perlu detail pesanan.\n\nPermintaan: \"Saya mau bicara dengan manajer\"\nAksi: langsung escalate_to_human\nAlasan: pelanggan secara eksplisit meminta manusia."
   },
   {
    "title": "Urutan verifikasi yang tetap dilanggar",
    "ctx": "Tim menambahkan lima contoh few-shot yang semuanya memanggil `verify_identity` sebelum `process_refund`. Seminggu kemudian, log menunjukkan beberapa refund diproses tanpa verifikasi.",
    "steps": [
     {
      "h": "Pahami kenapa gagal",
      "t": "Contoh membuat urutan yang benar lebih mungkin diikuti, tapi tidak menjaminnya. Dalam ribuan percakapan, sebagian kecil tetap menyimpang."
     },
     {
      "h": "Kenali sinyal aturan wajib",
      "t": "\"Refund tidak boleh diproses tanpa verifikasi\" adalah aturan kepatuhan dengan akibat finansial."
     },
     {
      "h": "Pakai alat yang tepat",
      "t": "Pasang gerbang prasyarat yang memblokir `process_refund` sampai `verify_identity` berhasil. Contoh few-shot boleh tetap ada untuk membantu Claude, tapi jaminannya datang dari kode."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Berapa jumlah contoh few-shot yang disarankan?",
    "opts": [
     {
      "t": "Satu contoh saja",
      "ok": false,
      "why": "Salah. Satu contoh tidak cukup untuk menunjukkan batas keputusan."
     },
     {
      "t": "20 contoh atau lebih, supaya semua kasus tercakup",
      "ok": false,
      "why": "Salah. Terlalu banyak contoh memboroskan token tanpa manfaat sebanding."
     },
     {
      "t": "2–4 contoh yang terarah",
      "ok": true,
      "why": "Benar. Cukup untuk menunjukkan pola dan batasnya."
     },
     {
      "t": "Sebanyak mungkin, supaya Claude punya banyak pola",
      "ok": false,
      "why": "Salah. Kualitas dan keragaman contoh lebih penting daripada jumlahnya."
     }
    ]
   },
   {
    "q": "Contoh seperti apa yang paling berguna untuk disertakan?",
    "opts": [
     {
      "t": "Contoh yang paling mudah dan jelas, supaya Claude tidak bingung dengan kasus tepi",
      "ok": false,
      "why": "Salah. Contoh yang mudah tidak mengajarkan di mana batasnya."
     },
     {
      "t": "Contoh hal yang TIDAK boleh ditandai dan contoh kasus tepi yang rumit",
      "ok": true,
      "why": "Benar. Contoh seperti ini memperlihatkan garis keputusannya."
     },
     {
      "t": "Contoh yang semuanya memiliki jawaban sama, supaya polanya konsisten dan mudah ditiru",
      "ok": false,
      "why": "Salah. Claude bisa menyimpulkan bahwa jawabannya selalu sama."
     },
     {
      "t": "Contoh tanpa alasan, supaya ringkas",
      "ok": false,
      "why": "Salah. Alasan membantu Claude meniru cara bernalarnya."
     }
    ]
   },
   {
    "q": "Tool harus dipanggil dengan urutan tertentu setiap saat. Apakah few-shot cukup?",
    "opts": [
     {
      "t": "Ya, kalau contohnya cukup banyak",
      "ok": false,
      "why": "Salah. Jumlah contoh tidak mengubah sifatnya yang probabilistik."
     },
     {
      "t": "Ya, kalau contohnya ditulis dengan huruf kapital",
      "ok": false,
      "why": "Salah. Penekanan tidak menjadikannya jaminan."
     },
     {
      "t": "Tidak, harus diganti dengan instruksi tegas di system prompt yang menyebut urutan langkahnya",
      "ok": false,
      "why": "Salah. Instruksi juga probabilistik."
     },
     {
      "t": "Tidak, urutan wajib butuh penegakan terprogram seperti gerbang atau hook",
      "ok": true,
      "why": "Benar. Few-shot membantu, tapi jaminannya datang dari kode."
     }
    ]
   },
   {
    "q": "Kenapa setiap contoh sebaiknya disertai alasan?",
    "opts": [
     {
      "t": "Supaya Claude meniru cara bernalarnya, bukan hanya menyalin jawabannya",
      "ok": true,
      "why": "Benar. Alasan membantu Claude menerapkan pola ke kasus baru."
     },
     {
      "t": "Karena API mewajibkan alasan di setiap contoh",
      "ok": false,
      "why": "Salah. Ini praktik prompt, bukan aturan API."
     },
     {
      "t": "Supaya jawaban Claude lebih panjang",
      "ok": false,
      "why": "Salah. Panjang jawaban bukan tujuannya."
     },
     {
      "t": "Supaya contoh bisa dihapus dari prompt",
      "ok": false,
      "why": "Salah. Contohnya tetap ada di prompt."
     }
    ]
   },
   {
    "q": "Untuk apa few-shot paling cocok dipakai?",
    "opts": [
     {
      "t": "Menegakkan batas refund $500",
      "ok": false,
      "why": "Salah. Ini aturan wajib dengan akibat finansial, jadi butuh gerbang di kode."
     },
     {
      "t": "Menjamin output selalu JSON yang valid sesuai skema yang ditunjukkan di contoh",
      "ok": false,
      "why": "Salah. Jaminan format datang dari skema."
     },
     {
      "t": "Menunjukkan format output dan cara menilai kasus yang ambigu",
      "ok": true,
      "why": "Benar. Di sinilah few-shot paling kuat."
     },
     {
      "t": "Membatasi jumlah token output untuk setiap tugas yang dikerjakan",
      "ok": false,
      "why": "Salah. Itu tugas token budget di kode."
     }
    ]
   }
  ],
  "keep": "Ingat pembagiannya: few-shot untuk format dan penilaian, kode untuk kepatuhan. Berikutnya, topik Prompt chaining membahas cara memecah tugas besar menjadi beberapa prompt kecil.",
  "related": [
   "d4-0",
   "d1-9"
  ],
  "file": "topik/d4/02-few-shot.md"
 },
 "d4-2": {
  "why": "Di topik Agent vs. chatbot biasa, kamu belajar bahwa kalau langkahnya selalu sama, **workflow tetap** lebih tepat daripada agent. Prompt chaining adalah cara membangun workflow tetap itu: tugas besar dipecah menjadi beberapa prompt kecil yang berjalan berurutan. Godaannya adalah menulis satu prompt raksasa yang mengerjakan semuanya sekaligus. Ujian menguji apakah kamu tahu kenapa rantai yang fokus lebih andal.",
  "concepts": [
   {
    "h": "Satu prompt, satu tugas",
    "def": "**Prompt chaining** memecah pekerjaan kompleks menjadi rantai panggilan API, dan setiap panggilan mengerjakan satu tugas. Output satu tahap menjadi input tahap berikutnya.",
    "pts": [
     "Contoh rantai: ekstrak → validasi → perkaya → format",
     "Setiap tahap punya instruksi dan validasinya sendiri",
     "Karena setiap tahap kecil, mudah melihat tahap mana yang salah saat ada masalah"
    ]
   },
   {
    "h": "Kenapa prompt raksasa kurang andal",
    "def": "Satu prompt yang mengerjakan banyak hal sekaligus membuat perhatian model terbagi. Ini disebut **attention dilution** (perhatian yang menipis).",
    "pts": [
     "Saat diberi terlalu banyak file sekaligus, model bisa menganalisis sebagian file secara mendalam dan sisanya hanya sekilas",
     "Pola yang sama bisa ditandai di satu file tapi lolos di file lain",
     "Debugging sulit, karena kamu tidak tahu bagian mana dari prompt besar itu yang gagal"
    ]
   },
   {
    "h": "Kapan memakai rantai tetap",
    "def": "Prompt chaining cocok untuk tugas yang langkahnya bisa diketahui di awal.",
    "pts": [
     "Cocok untuk tugas yang bisa diprediksi dan berulang, misalnya code review dengan template yang sama atau migrasi file",
     "Untuk investigasi terbuka yang langkahnya baru terlihat di tengah jalan, pendekatan dinamis lebih tepat (topik Dekomposisi tugas)",
     "Rantai tetap lebih stabil dan hasilnya lebih mudah direproduksi"
    ]
   }
  ],
  "trap": "Opsi yang menggabungkan semua langkah ke satu prompt raksasa dengan alasan \"lebih sederhana\" atau \"lebih hemat panggilan API\". Untuk pekerjaan kompleks yang langkahnya jelas, jawaban yang benar adalah rantai prompt yang masing-masing fokus pada satu tugas.",
  "exIntro": "Contoh pertama membangun rantai ekstraksi dokumen. Contoh kedua memecah review untuk banyak file.",
  "examples": [
   {
    "title": "Rantai pemrosesan kontrak",
    "ctx": "Tim legal ingin setiap kontrak diproses menjadi ringkasan terstruktur: data pihak, nilai kontrak, tanggal penting, dan risiko. Prompt tunggalnya sering melewatkan tanggal penting.",
    "steps": [
     {
      "h": "Pecah menjadi tahap",
      "t": "(1) ekstrak data pihak dan nilai, (2) ekstrak semua tanggal, (3) validasi format dan kelengkapan, (4) analisis risiko berdasarkan data yang sudah bersih."
     },
     {
      "h": "Beri setiap tahap fokusnya sendiri",
      "t": "Tahap 2 hanya mencari tanggal, sehingga perhatiannya tidak terbagi ke analisis risiko."
     },
     {
      "h": "Validasi di antara tahap",
      "t": "Kalau tahap 3 menemukan tanggal yang tidak valid, kamu tahu masalahnya ada di tahap 2, bukan di \"prompt besar\" yang tidak jelas bagian mana yang salah."
     }
    ],
    "code": "Tahap 1  Ekstrak pihak & nilai     -> {pihak, nilai}\nTahap 2  Ekstrak tanggal penting   -> {tanggal_mulai, tanggal_akhir, tenggat}\nTahap 3  Validasi                  -> lolos / daftar error\nTahap 4  Analisis risiko           -> {risiko: [...]}"
   },
   {
    "title": "Review pull request dengan 14 file",
    "ctx": "Satu prompt diminta me-review 14 file sekaligus. Hasilnya, tiga file dianalisis mendalam, sisanya hanya mendapat komentar umum, dan satu bug yang jelas terlewat.",
    "steps": [
     {
      "h": "Kenali gejalanya",
      "t": "Kedalaman yang tidak merata adalah tanda attention dilution."
     },
     {
      "h": "Pecah per file",
      "t": "Setiap file dianalisis dalam panggilan terpisah, khusus untuk masalah lokal di file itu."
     },
     {
      "h": "Tambah tahap integrasi",
      "t": "Satu panggilan terakhir khusus melihat hubungan antar file, misalnya tipe data yang tidak cocok antar modul. Setiap file kini mendapat perhatian penuh, dan masalah lintas file tetap tertangkap."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa inti dari prompt chaining?",
    "opts": [
     {
      "t": "Menulis satu prompt yang sangat panjang dan lengkap, berisi semua instruksi untuk setiap bagian tugas",
      "ok": false,
      "why": "Salah. Ini justru kebalikan dari chaining."
     },
     {
      "t": "Mengirim prompt yang sama berkali-kali",
      "ok": false,
      "why": "Salah. Setiap tahap punya tugas yang berbeda."
     },
     {
      "t": "Memecah tugas besar menjadi rantai prompt yang masing-masing fokus pada satu tugas",
      "ok": true,
      "why": "Benar. Output satu tahap menjadi input tahap berikutnya."
     },
     {
      "t": "Membiarkan Claude menentukan langkah-langkahnya sendiri di dalam satu panggilan besar",
      "ok": false,
      "why": "Salah. Itu pendekatan agent atau dekomposisi dinamis, bukan rantai tetap."
     }
    ]
   },
   {
    "q": "Satu prompt me-review 14 file, tapi sebagian file hanya dianalisis sekilas. Apa penyebabnya?",
    "opts": [
     {
      "t": "Attention dilution: perhatian model terbagi ke terlalu banyak hal sekaligus",
      "ok": true,
      "why": "Benar. Akibatnya kedalaman analisis tidak merata."
     },
     {
      "t": "Model kehabisan `max_tokens` sebelum menyelesaikan semua bagian",
      "ok": false,
      "why": "Salah. Itu akan memotong jawaban, bukan membuat analisisnya dangkal."
     },
     {
      "t": "Riwayat percakapan tidak dikirim",
      "ok": false,
      "why": "Salah. Ini panggilan tunggal, jadi riwayat tidak relevan."
     },
     {
      "t": "Tool-nya terlalu banyak",
      "ok": false,
      "why": "Salah. Tidak ada tool yang terlibat di sini."
     }
    ]
   },
   {
    "q": "Kapan prompt chaining dengan langkah tetap paling cocok?",
    "opts": [
     {
      "t": "Untuk investigasi terbuka yang langkah-langkahnya baru terlihat di tengah jalan, seperti mencari akar bug",
      "ok": false,
      "why": "Salah. Untuk itu pendekatan dinamis lebih tepat."
     },
     {
      "t": "Untuk percakapan bebas dengan pengguna",
      "ok": false,
      "why": "Salah. Percakapan bebas tidak punya langkah tetap."
     },
     {
      "t": "Untuk tugas yang hanya butuh satu jawaban singkat",
      "ok": false,
      "why": "Salah. Tugas sederhana tidak perlu dipecah."
     },
     {
      "t": "Untuk tugas yang bisa diprediksi dan berulang, seperti code review dengan template yang sama",
      "ok": true,
      "why": "Benar. Langkahnya bisa diketahui di awal."
     }
    ]
   },
   {
    "q": "Apa keuntungan memberi setiap tahap validasinya sendiri?",
    "opts": [
     {
      "t": "Mengurangi jumlah panggilan API",
      "ok": false,
      "why": "Salah. Chaining justru menambah jumlah panggilan."
     },
     {
      "t": "Kesalahan bisa dilacak ke tahap yang tepat dan diperbaiki di sana",
      "ok": true,
      "why": "Benar. Kamu tahu persis tahap mana yang perlu diperbaiki."
     },
     {
      "t": "Menjamin isi data selalu benar",
      "ok": false,
      "why": "Salah. Validasi membantu, tapi tidak menjamin semua kesalahan isi tertangkap."
     },
     {
      "t": "Membuat Claude bisa mengingat antar panggilan",
      "ok": false,
      "why": "Salah. API tetap stateless. Data dioper oleh kodemu."
     }
    ]
   },
   {
    "q": "Untuk review PR dengan banyak file, susunan rantai mana yang tepat?",
    "opts": [
     {
      "t": "Satu panggilan untuk me-review semua file sekaligus, lalu satu panggilan lagi untuk merangkum hasilnya",
      "ok": false,
      "why": "Salah. Panggilan pertama tetap mengalami attention dilution."
     },
     {
      "t": "Review per file untuk masalah lokal, lalu satu tahap integrasi untuk hubungan antar file",
      "ok": true,
      "why": "Benar. Setiap file mendapat perhatian penuh, dan masalah sistemik tetap tertangkap."
     },
     {
      "t": "Hanya review per file, tanpa tahap lain",
      "ok": false,
      "why": "Salah. Masalah lintas file tidak akan tertangkap."
     },
     {
      "t": "Review acak beberapa file saja untuk menghemat biaya, lalu menganggap file lain mengikuti polanya",
      "ok": false,
      "why": "Salah. File yang tidak di-review bisa menyimpan bug."
     }
    ]
   }
  ],
  "keep": "Saat soal menyebut satu prompt besar yang hasilnya tidak merata, pikirkan rantai yang fokus. Berikutnya, topik Interview & self-correction membahas dua pola yang memperluas rantai: bertanya dulu, dan memeriksa hasil dengan langkah terpisah.",
  "related": [
   "ds-2",
   "d4-7"
  ],
  "file": "topik/d4/03-prompt-chaining.md"
 },
 "d4-3": {
  "why": "Di topik Prompt chaining, kamu belajar memecah tugas menjadi beberapa langkah. Topik ini membahas dua pola yang memakai langkah tambahan. **Interview pattern** menambahkan langkah *sebelum* bekerja: Claude bertanya dulu. **Self-correction** menambahkan langkah *sesudah* bekerja: Claude memeriksa hasilnya terhadap kriteria. Kedua pola ini muncul di soal skenario, dan jebakannya selalu sama: mencoba menyelipkan langkah tambahan itu ke prompt awal.",
  "concepts": [
   {
    "h": "Interview pattern: bertanya sebelum bekerja",
    "def": "Alih-alih menebak apa yang dibutuhkan, kamu menyuruh Claude bertanya. Contohnya: \"Sebelum menyusun rencana migrasi, ajukan maksimal lima pertanyaan tentang batasan yang tidak bisa kamu simpulkan dari repository.\"",
    "pts": [
     "Cocok saat kebutuhannya ada di kepala manusia, bukan di dokumen",
     "Cocok untuk domain yang asing (keuangan, kesehatan, hukum) atau tugas dengan banyak pendekatan yang sama-sama masuk akal",
     "Lebih baik daripada prompt panjang yang menebak-nebak lalu salah tebak"
    ]
   },
   {
    "h": "Self-correction sebagai langkah terpisah",
    "def": "Setelah hasil dibuat, sebuah prompt lanjutan meminta Claude memeriksa hasil itu terhadap **kriteria yang disebut jelas**. Contohnya: \"Periksa hasil ekstraksi di atas terhadap skema. Sebutkan field yang nilainya tidak didukung langsung oleh teks sumber, lalu tulis JSON yang sudah diperbaiki.\"",
    "pts": [
     "Pemeriksaan terpisah dengan kriteria yang jelas berhasil menangkap kesalahan nyata",
     "Instruksi yang sama, kalau diselipkan ke prompt awal (\"cek ulang pekerjaanmu\"), sebagian besar tidak berpengaruh",
     "Variasi lain: minta Claude mengekstrak nilai yang tertulis sekaligus nilai hasil hitungan. Kalau keduanya berbeda, tandai sebagai konflik"
    ]
   },
   {
    "h": "Batas self-correction",
    "def": "Self-correction terhadap *kriteria* membantu. Tapi meminta Claude menilai *kualitas secara umum* hasilnya sendiri, dalam percakapan yang sama, tetap bias.",
    "pts": [
     "Claude masih membawa penalaran yang menghasilkan output itu, sehingga cenderung membenarkannya",
     "Untuk review kualitas yang sesungguhnya, gunakan instance terpisah (topik Review multi-instance)",
     "Pola praktisnya: kriteria spesifik untuk self-correction, dan reviewer independen untuk penilaian kualitas"
    ]
   }
  ],
  "trap": "Menambahkan \"periksa ulang pekerjaanmu\" ke prompt awal sebagai solusi untuk hasil yang sering salah. Pemeriksaan harus menjadi langkah terpisah dengan kriteria yang disebut jelas.",
  "exIntro": "Contoh pertama memakai interview pattern. Contoh kedua menambahkan langkah self-correction.",
  "examples": [
   {
    "title": "Merancang caching untuk API",
    "ctx": "Seorang developer meminta Claude menambahkan caching ke API di project-nya. Hasil pertama memakai strategi yang tidak sesuai kebutuhan tim, karena Claude menebak.",
    "steps": [
     {
      "h": "Kenali masalahnya",
      "t": "Pilihan seperti strategi invalidasi atau cache per pengguna bergantung pada kebutuhan yang hanya diketahui tim. Informasinya tidak ada di kode."
     },
     {
      "h": "Minta Claude bertanya dulu",
      "t": "\"Sebelum mengimplementasikan caching, ajukan pertanyaan tentang hal yang tidak bisa kamu simpulkan dari kode.\""
     },
     {
      "h": "Lihat hasilnya",
      "t": "Claude bertanya: TTL atau berbasis event? Apakah data basi boleh ditampilkan saat cache mati? Per pengguna atau global? Setelah dijawab, implementasinya sesuai kebutuhan sejak percobaan pertama."
     }
    ]
   },
   {
    "title": "Ekstraksi faktur dengan total yang tidak cocok",
    "ctx": "Pipeline mengekstrak data faktur. Kadang `total` yang diekstrak tidak sama dengan jumlah item, dan tidak ada yang sadar.",
    "steps": [
     {
      "h": "Tolak solusi yang lemah",
      "t": "Menambahkan \"pastikan totalnya benar\" ke prompt ekstraksi hampir tidak berpengaruh."
     },
     {
      "h": "Ekstrak dua nilai",
      "t": "Minta `stated_total` (yang tertulis di faktur) dan `calculated_total` (jumlah item), plus `conflict_detected`."
     },
     {
      "h": "Tambah langkah pemeriksaan terpisah",
      "t": "Prompt kedua memeriksa hasil terhadap skema dan teks sumber, lalu menandai field yang tidak didukung sumber. Kalau `conflict_detected` bernilai `true`, kodemu bisa menanganinya, misalnya dengan review manusia."
     }
    ],
    "code": "{\n  \"stated_total\": 150.00,\n  \"calculated_total\": 145.00,\n  \"conflict_detected\": true,\n  \"line_items\": [\n    {\"name\": \"Widget A\", \"price\": 75.00},\n    {\"name\": \"Widget B\", \"price\": 70.00}\n  ]\n}"
   }
  ],
  "quiz": [
   {
    "q": "Kapan interview pattern paling cocok dipakai?",
    "opts": [
     {
      "t": "Saat kebutuhan penting ada di kepala manusia dan tidak bisa disimpulkan dari dokumen atau kode",
      "ok": true,
      "why": "Benar. Claude bertanya dulu, alih-alih menebak."
     },
     {
      "t": "Saat tugasnya sederhana dan jelas",
      "ok": false,
      "why": "Salah. Bertanya hanya memperlambat kalau tidak ada yang perlu ditanyakan."
     },
     {
      "t": "Saat pipeline berjalan otomatis tanpa manusia dan butuh hasil yang konsisten di setiap putaran",
      "ok": false,
      "why": "Salah. Tidak ada orang yang bisa menjawab pertanyaannya."
     },
     {
      "t": "Saat output harus selalu berbentuk JSON",
      "ok": false,
      "why": "Salah. Itu urusan skema."
     }
    ]
   },
   {
    "q": "Hasil ekstraksi sering salah. Apa cara self-correction yang efektif?",
    "opts": [
     {
      "t": "Menambahkan \"cek ulang pekerjaanmu sebelum menjawab\" di akhir prompt awal",
      "ok": false,
      "why": "Salah. Ini jebakan klasik yang sebagian besar tidak berpengaruh."
     },
     {
      "t": "Meminta Claude menilai apakah hasilnya \"bagus\"",
      "ok": false,
      "why": "Salah. Penilaian kualitas umum dalam konteks yang sama itu bias."
     },
     {
      "t": "Langkah terpisah yang memeriksa hasil terhadap kriteria yang disebut jelas",
      "ok": true,
      "why": "Benar. Kriteria yang spesifik membuat pemeriksaannya berguna."
     },
     {
      "t": "Menjalankan prompt yang sama dua kali, lalu memilih hasil yang lebih panjang dan lebih detail",
      "ok": false,
      "why": "Salah. Panjang bukan ukuran kebenaran."
     }
    ]
   },
   {
    "q": "Kenapa meminta Claude menilai kualitas hasilnya sendiri, dalam percakapan yang sama, tetap bias?",
    "opts": [
     {
      "t": "Karena Claude tidak bisa membaca hasilnya sendiri",
      "ok": false,
      "why": "Salah. Claude bisa membacanya."
     },
     {
      "t": "Karena riwayatnya terlalu pendek",
      "ok": false,
      "why": "Salah. Masalahnya justru ada di riwayat yang dibawa."
     },
     {
      "t": "Karena self-correction hanya bekerja di Opus, dan model lain selalu menyetujui hasilnya sendiri apa pun isinya",
      "ok": false,
      "why": "Salah. Ini tidak bergantung pada model."
     },
     {
      "t": "Karena Claude masih membawa penalaran yang menghasilkan output itu, jadi cenderung membenarkannya",
      "ok": true,
      "why": "Benar. Untuk review kualitas, pakai instance terpisah."
     }
    ]
   },
   {
    "q": "Apa gunanya mengekstrak `stated_total` dan `calculated_total` sekaligus?",
    "opts": [
     {
      "t": "Supaya JSON lebih panjang",
      "ok": false,
      "why": "Salah. Panjang bukan tujuannya."
     },
     {
      "t": "Supaya perbedaan antara nilai yang tertulis dan nilai hasil hitungan terdeteksi dan bisa ditangani",
      "ok": true,
      "why": "Benar. `conflict_detected` memberi kodemu sinyal yang jelas."
     },
     {
      "t": "Supaya Claude bisa memilih nilai yang lebih besar di antara keduanya dan memakainya sebagai total akhir",
      "ok": false,
      "why": "Salah. Tidak ada aturan seperti itu."
     },
     {
      "t": "Karena skema mewajibkan dua total",
      "ok": false,
      "why": "Salah. Ini pilihan desain untuk mendeteksi konflik."
     }
    ]
   },
   {
    "q": "Developer meminta Claude merancang sistem pembayaran untuk klinik, tapi persyaratannya belum jelas. Langkah pertama yang paling tepat?",
    "opts": [
     {
      "t": "Langsung membuat implementasi lengkap berdasarkan tebakan terbaik, lalu memperbaikinya kalau pengguna komplain",
      "ok": false,
      "why": "Salah. Tebakan di domain yang asing berisiko salah."
     },
     {
      "t": "Menulis prompt yang sangat panjang berisi semua kemungkinan kebutuhan yang terpikirkan",
      "ok": false,
      "why": "Salah. Prompt spekulatif tetap bisa salah tebak."
     },
     {
      "t": "Meminta Claude memeriksa ulang hasil setelah selesai",
      "ok": false,
      "why": "Salah. Memeriksa tidak menolong kalau persyaratannya sejak awal tidak diketahui."
     },
     {
      "t": "Meminta Claude mengajukan pertanyaan tentang batasan yang tidak bisa ia simpulkan sendiri",
      "ok": true,
      "why": "Benar. Ini interview pattern untuk domain yang asing."
     }
    ]
   }
  ],
  "keep": "Dua pola, dua waktu: bertanya *sebelum* bekerja, memeriksa *sesudah* bekerja, dan keduanya sebagai langkah terpisah. Berikutnya, topik Desain skema membahas cara merancang skema JSON yang tahan menghadapi data dunia nyata.",
  "related": [
   "d4-2",
   "d4-7"
  ],
  "file": "topik/d4/04-interview-self-correction.md"
 },
 "d4-4": {
  "why": "Di topik tool_choice, kamu belajar memaksa output terstruktur lewat skema JSON, baik dengan tool yang dipaksa maupun dengan structured outputs. Skema menjamin bentuk data. Tapi skema yang dirancang untuk \"dunia ideal\" akan gagal di dunia nyata, di mana dokumen sering tidak lengkap, ambigu, atau memuat kategori yang tidak terduga. Ujian menguji apakah skemamu punya jalan keluar yang jujur untuk situasi seperti itu.",
  "concepts": [
   {
    "h": "Setiap field butuh jalan keluar \"tidak tahu\"",
    "def": "Kalau sebuah field wajib diisi, Claude akan mengisinya, bahkan saat informasinya tidak ada di sumber. Akibatnya bisa berupa nilai karangan (halusinasi) atau validasi yang terus gagal.",
    "pts": [
     "Tandai field sebagai `required` hanya kalau informasinya selalu tersedia",
     "Field wajib untuk informasi yang kadang tidak ada mendorong Claude mengarang nilai",
     "Skema yang baik memberi setiap field cara jujur untuk berkata \"tidak ada\" atau \"tidak jelas\""
    ]
   },
   {
    "h": "Tiga pola jalan keluar",
    "def": "Ada tiga pola standar untuk menangani data yang tidak sempurna.",
    "pts": [
     "**Field nullable:** `\"type\": [\"number\", \"null\"]` untuk data yang mungkin tidak ada. Claude bisa mengisi `null` alih-alih mengarang",
     "**Enum `\"unclear\"`:** untuk kasus yang benar-benar ambigu. `\"unclear\"` yang jujur lebih baik daripada kategori yang salah",
     "**`\"other\"` plus string detail:** untuk kategori di luar daftar, supaya informasinya tidak hilang"
    ]
   },
   {
    "h": "Bentuk benar, isi belum tentu benar",
    "def": "Skema menghilangkan **error sintaks**: JSON rusak, field hilang, tipe data salah. Skema tidak menghilangkan **error semantik**: nilai yang salah, data karangan, atau klasifikasi keliru.",
    "pts": [
     "Error sintaks diatasi dengan skema, ditambah validasi dan retry",
     "Error semantik hanya tertangkap lewat pemeriksaan isi, evaluasi, atau review manusia",
     "Aturan normalisasi di prompt (misalnya \"tanggal selalu YYYY-MM-DD\") membantu supaya nilainya konsisten"
    ]
   }
  ],
  "trap": "Field wajib dan non-nullable untuk informasi yang kadang tidak ada di sumber. Validasi akan terus gagal, atau Claude akan mengarang nilai, dan retry tidak akan menolong. Jawaban yang benar adalah field nullable, enum `\"unclear\"`, atau `\"other\"` plus detail.",
  "exIntro": "Contoh pertama merancang skema ekstraksi dokumen keuangan. Contoh kedua memperbaiki skema klasifikasi tiket.",
  "examples": [
   {
    "title": "Skema ekstraksi laporan perusahaan",
    "ctx": "Pipeline mengekstrak `revenue` dari laporan perusahaan. Sebagian laporan (misalnya dari startup tahap awal) tidak mencantumkan revenue sama sekali. Skema lama membuat `revenue` wajib dan bertipe `number`.",
    "steps": [
     {
      "h": "Kenali gejalanya",
      "t": "Untuk laporan tanpa revenue, Claude mengisi angka yang terlihat masuk akal tapi tidak ada di dokumen. Ini halusinasi yang dipaksa oleh skema."
     },
     {
      "h": "Jadikan nullable",
      "t": "Ubah tipenya menjadi `[\"number\", \"null\"]` dan jelaskan di deskripsi field: \"null jika tidak disebutkan di dokumen.\""
     },
     {
      "h": "Lihat hasilnya",
      "t": "Laporan tanpa revenue sekarang menghasilkan `null` yang jujur, dan sistem di hilirnya bisa menanganinya secara eksplisit."
     }
    ],
    "code": "\"revenue\":         { \"type\": [\"number\", \"null\"], \"description\": \"null jika tidak disebutkan di dokumen\" },\n\"category\":        { \"type\": \"string\", \"enum\": [\"invoice\", \"receipt\", \"contract\", \"unclear\", \"other\"] },\n\"category_detail\": { \"type\": [\"string\", \"null\"], \"description\": \"Diisi jika category = other atau unclear\" }"
   },
   {
    "title": "Klasifikasi tiket dengan kategori di luar daftar",
    "ctx": "Skema klasifikasi tiket hanya punya enum `[\"bug\", \"feature\", \"docs\"]`. Tiket tentang tagihan dipaksa masuk ke salah satu kategori itu, sehingga laporannya kacau.",
    "steps": [
     {
      "h": "Tambah `\"other\"`",
      "t": "Tiket di luar tiga kategori sekarang punya tempat."
     },
     {
      "h": "Tambah `category_detail`",
      "t": "String nullable yang menjelaskan kategori sebenarnya, misalnya \"tagihan\". Informasinya tidak hilang, dan tim bisa melihat kategori apa yang sering muncul."
     },
     {
      "h": "Tambah `\"unclear\"`",
      "t": "Untuk tiket yang isinya terlalu samar untuk diklasifikasi. Tiket ini bisa diarahkan ke manusia, alih-alih ditebak."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Field `revenue` wajib diisi, tapi sebagian dokumen tidak mencantumkannya. Apa yang kemungkinan besar terjadi?",
    "opts": [
     {
      "t": "Claude menolak memproses dokumen",
      "ok": false,
      "why": "Salah. Claude tetap mengisi field yang wajib."
     },
     {
      "t": "Claude mengarang nilai yang terlihat masuk akal, atau validasi terus gagal",
      "ok": true,
      "why": "Benar. Skema memaksa nilai yang sebenarnya tidak ada."
     },
     {
      "t": "API otomatis mengisi `null` di field wajib yang tidak ditemukan di dokumen sumber",
      "ok": false,
      "why": "Salah. API tidak mengubah skemamu."
     },
     {
      "t": "Tidak ada masalah selama ada retry yang mengulang ekstraksi sampai field-nya terisi",
      "ok": false,
      "why": "Salah. Retry tidak bisa memunculkan informasi yang memang tidak ada."
     }
    ]
   },
   {
    "q": "Bagaimana menulis field untuk data yang mungkin tidak ada di sumber?",
    "opts": [
     {
      "t": "`\"type\": \"number\"` dan dimasukkan ke `required`",
      "ok": false,
      "why": "Salah. Ini memaksa nilai yang mungkin tidak ada."
     },
     {
      "t": "Menghapus field itu dari skema",
      "ok": false,
      "why": "Salah. Data yang ada pun jadi tidak terekstrak."
     },
     {
      "t": "`\"type\": \"string\"` supaya bisa diisi teks apa saja",
      "ok": false,
      "why": "Salah. Ini tidak memberi cara jujur untuk berkata \"tidak ada\"."
     },
     {
      "t": "`\"type\": [\"number\", \"null\"]`",
      "ok": true,
      "why": "Benar. Claude bisa mengisi `null` alih-alih mengarang."
     }
    ]
   },
   {
    "q": "Untuk apa nilai enum `\"unclear\"`?",
    "opts": [
     {
      "t": "Untuk kategori yang paling sering muncul, supaya Claude tidak perlu menulisnya panjang-panjang di output",
      "ok": false,
      "why": "Salah. Ini bukan kategori umum."
     },
     {
      "t": "Untuk menandai error sintaks",
      "ok": false,
      "why": "Salah. Error sintaks sudah dicegah oleh skema."
     },
     {
      "t": "Untuk kasus yang benar-benar ambigu, supaya Claude tidak menebak kategori yang salah",
      "ok": true,
      "why": "Benar. `\"unclear\"` yang jujur lebih baik daripada kategori yang salah."
     },
     {
      "t": "Untuk menggantikan semua kategori lain yang jarang dipakai, supaya skemanya lebih sederhana",
      "ok": false,
      "why": "Salah. Kategori lain tetap dipakai saat datanya jelas."
     }
    ]
   },
   {
    "q": "Kenapa `\"other\"` sebaiknya dipasangkan dengan string detail?",
    "opts": [
     {
      "t": "Supaya informasi tentang kategori sebenarnya tidak hilang",
      "ok": true,
      "why": "Benar. Tim bisa melihat kategori apa yang muncul di luar daftar."
     },
     {
      "t": "Supaya JSON valid",
      "ok": false,
      "why": "Salah. JSON tetap valid dengan atau tanpa detail."
     },
     {
      "t": "Karena enum wajib memiliki pasangan string",
      "ok": false,
      "why": "Salah. Tidak ada aturan seperti itu."
     },
     {
      "t": "Supaya Claude tidak pernah memilih `\"other\"`",
      "ok": false,
      "why": "Salah. `\"other\"` justru disediakan untuk dipakai saat perlu."
     }
    ]
   },
   {
    "q": "Data hasil ekstraksi selalu valid terhadap skema, tapi beberapa nilainya keliru. Jenis error apa ini?",
    "opts": [
     {
      "t": "Error sintaks, dan skemanya rusak sehingga tidak bisa memeriksa isinya",
      "ok": false,
      "why": "Salah. Skema bekerja, karena bentuk datanya benar."
     },
     {
      "t": "Error jaringan",
      "ok": false,
      "why": "Salah. Data berhasil diterima."
     },
     {
      "t": "Error `max_tokens`",
      "ok": false,
      "why": "Salah. Jawaban yang terpotong biasanya merusak bentuk JSON, bukan nilainya."
     },
     {
      "t": "Error semantik, yang tertangkap lewat pemeriksaan isi, evaluasi, atau review manusia",
      "ok": true,
      "why": "Benar. Skema menjamin bentuk, bukan kebenaran isi."
     }
    ]
   }
  ],
  "keep": "Saat merancang skema, tanyakan untuk setiap field: \"Bagaimana Claude menjawab dengan jujur kalau datanya tidak ada?\" Berikutnya, topik Validasi & retry membahas apa yang dilakukan saat output gagal validasi, dan kapan retry tidak ada gunanya.",
  "related": [
   "d2-2",
   "d4-5"
  ],
  "file": "topik/d4/05-desain-skema.md"
 },
 "d4-5": {
  "why": "Di topik Desain skema, kamu belajar bahwa skema menjamin bentuk data tapi tidak menjamin isinya. Validasi di kodemu menangkap sisanya, misalnya total yang tidak sama dengan jumlah item, atau tanggal mulai yang lebih lambat dari tanggal selesai. Pertanyaan berikutnya: setelah validasi gagal, apa yang dikirim ke Claude saat mencoba lagi? Dan kapan mencoba lagi memang tidak ada gunanya? Ujian menguji kedua hal ini.",
  "concepts": [
   {
    "h": "Validasi setelah menerima output",
    "def": "**Validasi** adalah pemeriksaan di kodemu setelah menerima output dari Claude. Ada dua lapis pemeriksaan.",
    "pts": [
     "**Struktural:** tipe data, field wajib, dan nilai enum. Sebagian besar sudah dijamin oleh skema",
     "**Aturan bisnis:** misalnya jumlah item sama dengan total, atau tanggal mulai sebelum tanggal selesai",
     "Library seperti Pydantic (Python) bisa melakukan keduanya, dan juga bisa menghasilkan skema JSON untuk tool, sehingga aturannya ditulis di satu tempat"
    ]
   },
   {
    "h": "Retry dengan umpan balik",
    "def": "Saat output gagal validasi, prompt retry membawa **tiga hal**. Retry tanpa umpan balik hanya mengulang tebakan yang sama.",
    "pts": [
     "**Dokumen asli**, supaya Claude bisa memeriksa ulang sumbernya",
     "**Output yang gagal**, supaya Claude tahu apa yang sudah ia tulis",
     "**Pesan error yang spesifik**, misalnya \"total = 150, tapi jumlah item = 145. Periksa ulang nilainya.\" Ditambah instruksi untuk memperbaiki error itu saja"
    ]
   },
   {
    "h": "Retry memperbaiki error eksekusi, bukan celah informasi",
    "def": "Retry berguna saat Claude salah *mengerjakan*, bukan saat informasinya memang tidak ada.",
    "pts": [
     "**Retry membantu:** format salah (tanggal dalam format lain), field di tempat yang salah, salah hitung",
     "**Retry tidak membantu:** informasinya tidak ada di dokumen sumber, atau datanya ada di dokumen lain yang tidak diberikan",
     "Untuk celah informasi, solusinya adalah skema nullable (topik Desain skema), bukan retry berkali-kali"
    ]
   }
  ],
  "trap": "Opsi yang menambah jumlah retry untuk data yang memang tidak ada di dokumen. Retry berapa kali pun tidak akan memunculkan informasi yang tidak ada. Jawaban yang benar adalah field nullable yang bisa diisi `null`.",
  "exIntro": "Contoh pertama membangun retry yang efektif. Contoh kedua membedakan error yang bisa dan tidak bisa diperbaiki dengan retry.",
  "examples": [
   {
    "title": "Total faktur yang tidak cocok",
    "ctx": "Validasi aturan bisnis menemukan bahwa `total` hasil ekstraksi (150) tidak sama dengan jumlah `line_items` (145).",
    "steps": [
     {
      "h": "Susun prompt retry",
      "t": "Sertakan teks faktur asli, JSON hasil ekstraksi sebelumnya, dan pesan \"Field 'total' = 150, tapi jumlah line_items = 145. Periksa ulang nilainya.\""
     },
     {
      "h": "Batasi perbaikannya",
      "t": "Tambahkan \"Perbaiki hanya error ini. Jangan ubah field lain.\" Ini mencegah Claude mengubah data yang sudah benar."
     },
     {
      "h": "Validasi lagi",
      "t": "Jalankan validasi yang sama pada hasil retry. Batasi jumlah retry (misalnya 2 kali). Kalau tetap gagal, arahkan ke review manusia."
     }
    ],
    "code": "for attempt in range(2):\n    errors = validate(data)              # cek struktur + aturan bisnis\n    if not errors:\n        break\n    data = extract(f\"\"\"Dokumen asli:\n{doc}\n\nHasil sebelumnya:\n{json.dumps(data)}\n\nError validasi:\n{errors}\n\nPerbaiki hanya error di atas. Jangan ubah field lain.\"\"\")\nelse:\n    send_to_human_review(doc, data, errors)"
   },
   {
    "title": "Field yang terus gagal setelah 5 kali retry",
    "ctx": "Pipeline mengekstrak `tax_id` dari kontrak. Untuk beberapa kontrak, validasi terus gagal karena `tax_id` kosong, bahkan setelah 5 kali retry.",
    "steps": [
     {
      "h": "Periksa dokumen sumbernya",
      "t": "Kontrak-kontrak itu memang tidak mencantumkan nomor pajak. Ini celah informasi, bukan error eksekusi."
     },
     {
      "h": "Hentikan retry yang sia-sia",
      "t": "Setiap retry hanya membuang biaya, atau lebih buruk lagi, mendorong Claude mengarang nomor pajak."
     },
     {
      "h": "Perbaiki skemanya",
      "t": "Jadikan `tax_id` nullable, lalu tangani `null` di sistem hilir, misalnya dengan menandai kontrak untuk dilengkapi manual."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa saja yang harus dibawa oleh prompt retry setelah validasi gagal?",
    "opts": [
     {
      "t": "Hanya instruksi \"coba lagi\"",
      "ok": false,
      "why": "Salah. Tanpa umpan balik, Claude hanya mengulang tebakan yang sama."
     },
     {
      "t": "Dokumen asli, output yang gagal, dan pesan error yang spesifik",
      "ok": true,
      "why": "Benar. Ketiganya memberi Claude bahan untuk memperbaiki dengan tepat."
     },
     {
      "t": "Hanya pesan error",
      "ok": false,
      "why": "Salah. Claude juga butuh dokumen asli dan output sebelumnya."
     },
     {
      "t": "Prompt yang sama persis dengan percobaan pertama, karena output model berbeda setiap kali dijalankan",
      "ok": false,
      "why": "Salah. Hasilnya kemungkinan besar sama."
     }
    ]
   },
   {
    "q": "Kasus mana yang bisa diperbaiki dengan retry?",
    "opts": [
     {
      "t": "Tanggal ditulis dalam format yang salah",
      "ok": true,
      "why": "Benar. Ini error eksekusi, dan Claude bisa memperbaikinya."
     },
     {
      "t": "Nomor pajak tidak dicantumkan di kontrak",
      "ok": false,
      "why": "Salah. Ini celah informasi, dan retry tidak bisa memunculkannya."
     },
     {
      "t": "Datanya ada di dokumen lain yang tidak diberikan",
      "ok": false,
      "why": "Salah. Claude tidak bisa membaca dokumen yang tidak dikirim."
     },
     {
      "t": "Dokumen sumbernya kosong",
      "ok": false,
      "why": "Salah. Tidak ada informasi untuk diekstrak."
     }
    ]
   },
   {
    "q": "Validasi `tax_id` terus gagal karena kontraknya memang tidak mencantumkan nomor pajak. Apa solusi yang tepat?",
    "opts": [
     {
      "t": "Menaikkan jumlah retry menjadi 10",
      "ok": false,
      "why": "Salah. Retry tidak memunculkan informasi yang tidak ada."
     },
     {
      "t": "Menulis \"jangan pernah kosongkan tax_id\" di prompt",
      "ok": false,
      "why": "Salah. Ini mendorong Claude mengarang nomor pajak."
     },
     {
      "t": "Mengganti ke model yang lebih besar",
      "ok": false,
      "why": "Salah. Model mana pun tidak bisa menemukan data yang tidak ada."
     },
     {
      "t": "Menjadikan `tax_id` nullable dan menangani `null` di sistem hilir",
      "ok": true,
      "why": "Benar. Skema menyerap celah informasi dengan jujur."
     }
    ]
   },
   {
    "q": "Kenapa prompt retry sebaiknya berisi \"perbaiki hanya error ini\"?",
    "opts": [
     {
      "t": "Supaya prompt lebih pendek",
      "ok": false,
      "why": "Salah. Tujuannya bukan panjang prompt."
     },
     {
      "t": "Karena API membatasi jumlah perubahan dalam satu request retry",
      "ok": false,
      "why": "Salah. Tidak ada batasan seperti itu."
     },
     {
      "t": "Supaya Claude tidak mengubah field lain yang sudah benar",
      "ok": true,
      "why": "Benar. Perbaikan tetap terarah."
     },
     {
      "t": "Supaya Claude tidak perlu membaca dokumen asli lagi dan cukup fokus ke pesan error",
      "ok": false,
      "why": "Salah. Dokumen asli tetap dibutuhkan untuk memperbaiki error."
     }
    ]
   },
   {
    "q": "Retry sudah dilakukan dua kali dan validasi tetap gagal. Langkah yang wajar berikutnya?",
    "opts": [
     {
      "t": "Retry terus sampai berhasil",
      "ok": false,
      "why": "Salah. Ini bisa berputar tanpa akhir dan membuang biaya."
     },
     {
      "t": "Mengarahkan dokumen itu ke review manusia dengan catatan error-nya",
      "ok": true,
      "why": "Benar. Batas retry ditambah jalur ke manusia mencegah loop yang sia-sia."
     },
     {
      "t": "Menyimpan data yang gagal validasi seolah valid",
      "ok": false,
      "why": "Salah. Data yang salah akan merusak sistem hilir."
     },
     {
      "t": "Menghapus aturan validasinya",
      "ok": false,
      "why": "Salah. Masalahnya tidak hilang, hanya disembunyikan."
     }
    ]
   }
  ],
  "keep": "Pertanyaan kuncinya: apakah Claude salah *mengerjakan*, atau informasinya memang *tidak ada*? Yang pertama diperbaiki dengan retry, yang kedua dengan skema. Berikutnya, topik Batch API membahas cara memproses ribuan dokumen dengan setengah biaya.",
  "related": [
   "d4-4",
   "d4-3"
  ],
  "file": "topik/d4/06-validasi-retry.md"
 },
 "d4-6": {
  "why": "Sejauh ini setiap request dikirim lalu jawabannya ditunggu dalam hitungan detik. Untuk pekerjaan massal yang tidak ditunggu siapa pun, misalnya mengekstrak 10.000 dokumen untuk laporan besok pagi, cara ini membayar harga penuh untuk kecepatan yang tidak dibutuhkan. **Message Batches API** (Batch API) memproses banyak request sekaligus secara asinkron dengan biaya 50% lebih murah. Ujian menguji jebakan dua arah: memakai Batch untuk sesuatu yang ditunggu pengguna, dan tidak memakai Batch untuk pekerjaan massal yang tidak mendesak.",
  "concepts": [
   {
    "h": "Ciri utama Batch API",
    "def": "Kamu mengirim satu paket berisi banyak request, lalu mengambil hasilnya setelah selesai diproses.",
    "pts": [
     "**Biaya 50% lebih murah** dibanding request biasa (real-time)",
     "Diproses **hingga 24 jam**, tanpa **SLA latensi** (jaminan waktu tunggu maksimal)",
     "**Tidak mendukung loop tool:** satu request menghasilkan satu respons. Request tidak bisa menjalankan tool lalu melanjutkan di tengah proses"
    ]
   },
   {
    "h": "custom_id untuk mencocokkan hasil",
    "def": "Setiap request di dalam batch diberi `custom_id`, pengenal buatanmu sendiri. Hasil dari batch dicocokkan dengan request asalnya lewat `custom_id` ini.",
    "pts": [
     "Menghubungkan setiap hasil dengan dokumen aslinya, misalnya `\"doc-invoice-2024-001\"`",
     "Kalau sebagian request gagal, kirim ulang hanya yang gagal, dikenali dari `custom_id`-nya",
     "Dokumen yang sudah berhasil tidak perlu diproses ulang"
    ]
   },
   {
    "h": "Kapan Batch, kapan real-time",
    "def": "Pertanyaan kuncinya: apakah ada orang atau proses yang sedang menunggu hasilnya sekarang?",
    "pts": [
     "**Batch:** laporan malam, audit mingguan, ekstraksi massal, apa pun yang tidak ditunggu",
     "**Real-time:** chat dengan pengguna, pemeriksaan sebelum merge kode yang ditunggu developer, apa pun yang interaktif",
     "**Real-time** juga wajib untuk alur yang butuh loop tool, karena Batch tidak bisa menjalankannya"
    ]
   }
  ],
  "trap": "Jebakan dua arah. (1) Mengusulkan Batch untuk alur yang ditunggu pengguna. Tanpa SLA, hasilnya bisa baru datang 24 jam kemudian. (2) Membayar harga real-time untuk pekerjaan massal semalam yang bisa dikerjakan Batch dengan setengah biaya.",
  "exIntro": "Contoh pertama memilih API untuk beberapa kebutuhan. Contoh kedua menangani kegagalan sebagian di dalam batch.",
  "examples": [
   {
    "title": "Memilih API untuk empat kebutuhan",
    "ctx": "Tim platform punya empat kebutuhan dan harus memilih antara Batch dan real-time.",
    "steps": [
     {
      "h": "Pemeriksaan PR sebelum merge",
      "t": "Developer sedang menunggu, dan 24 jam tidak bisa diterima. Pilih real-time."
     },
     {
      "h": "Laporan utang teknis setiap malam dan audit keamanan mingguan",
      "t": "Hasilnya baru dibutuhkan besok pagi atau minggu depan. Pilih Batch dan hemat 50%."
     },
     {
      "h": "Memproses 10.000 dokumen arsip",
      "t": "Pekerjaan massal tanpa ada yang menunggu. Pilih Batch, karena penghematannya besar pada volume seperti ini."
     }
    ]
   },
   {
    "title": "5 dari 100 dokumen gagal",
    "ctx": "Kamu mengirim batch berisi 100 dokumen. 95 berhasil, dan 5 gagal karena terlalu panjang untuk context window.",
    "steps": [
     {
      "h": "Kenali yang gagal",
      "t": "Cocokkan hasil dengan request lewat `custom_id`. Kelima dokumen yang gagal langsung teridentifikasi."
     },
     {
      "h": "Ubah strategi",
      "t": "Pecah kelima dokumen panjang itu menjadi beberapa bagian."
     },
     {
      "h": "Kirim ulang hanya yang gagal",
      "t": "Batch baru hanya berisi bagian-bagian dari 5 dokumen itu. 95 dokumen yang sudah berhasil tidak diproses ulang."
     }
    ],
    "code": "{\n  \"custom_id\": \"doc-invoice-2024-001\",\n  \"params\": {\n    \"model\": \"claude-sonnet-5-5\",\n    \"max_tokens\": 1024,\n    \"messages\": [{\"role\": \"user\", \"content\": \"Ekstrak data dari: ...\"}]\n  }\n}"
   }
  ],
  "quiz": [
   {
    "q": "Berapa penghematan biaya Batch API dibanding request real-time?",
    "opts": [
     {
      "t": "10%",
      "ok": false,
      "why": "Salah. Penghematannya jauh lebih besar."
     },
     {
      "t": "25%",
      "ok": false,
      "why": "Salah. Penghematannya lebih besar dari itu."
     },
     {
      "t": "50%",
      "ok": true,
      "why": "Benar. Batch API setengah harga request biasa."
     },
     {
      "t": "90%",
      "ok": false,
      "why": "Salah. Angka ini terlalu besar."
     }
    ]
   },
   {
    "q": "Fitur chat untuk pelanggan ingin dibuat lebih murah dengan Batch API. Apa masalahnya?",
    "opts": [
     {
      "t": "Batch API tidak mendukung bahasa Indonesia",
      "ok": false,
      "why": "Salah. Bahasa bukan masalahnya."
     },
     {
      "t": "Batch tidak punya SLA latensi, sehingga jawabannya bisa baru datang hingga 24 jam kemudian",
      "ok": true,
      "why": "Benar. Pengguna yang sedang menunggu tidak bisa dilayani dengan Batch."
     },
     {
      "t": "Batch API lebih mahal untuk chat, karena setiap pesan dihitung sebagai satu batch penuh",
      "ok": false,
      "why": "Salah. Batch selalu lebih murah."
     },
     {
      "t": "Batch API hanya untuk model Haiku",
      "ok": false,
      "why": "Salah. Batch tidak terbatas pada satu model."
     }
    ]
   },
   {
    "q": "Apa fungsi `custom_id`?",
    "opts": [
     {
      "t": "Menentukan prioritas request di dalam batch, sehingga request penting diproses lebih dulu oleh API",
      "ok": false,
      "why": "Salah. `custom_id` bukan pengatur prioritas."
     },
     {
      "t": "Mengenkripsi isi request",
      "ok": false,
      "why": "Salah. Ini bukan fitur keamanan."
     },
     {
      "t": "Memilih model untuk setiap request",
      "ok": false,
      "why": "Salah. Model diatur di `params`."
     },
     {
      "t": "Mencocokkan setiap hasil dengan request asalnya, sehingga yang gagal bisa dikirim ulang sendiri-sendiri",
      "ok": true,
      "why": "Benar. Dokumen yang sudah berhasil tidak perlu diproses ulang."
     }
    ]
   },
   {
    "q": "Kenapa agent yang perlu memanggil beberapa tool tidak cocok dijalankan lewat Batch API?",
    "opts": [
     {
      "t": "Karena satu request di Batch menghasilkan satu respons, tanpa loop tool di tengah proses",
      "ok": true,
      "why": "Benar. Agentic loop butuh beberapa panggilan berurutan dengan hasil tool."
     },
     {
      "t": "Karena Batch API tidak menerima parameter `tools` sama sekali, jadi agent tidak bisa memanggil tool apa pun",
      "ok": false,
      "why": "Salah. Masalahnya ada di loop multi-langkah, bukan di parameter."
     },
     {
      "t": "Karena agent selalu membutuhkan Opus",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan pilihan model."
     },
     {
      "t": "Karena Batch API lebih lambat dalam menghitung token, sehingga loop tool akan melewati batas waktu",
      "ok": false,
      "why": "Salah. Penghitungan token tidak berbeda."
     }
    ]
   },
   {
    "q": "Tim membuat laporan analitik setiap malam dari 5.000 dokumen dengan request real-time. Apa sarannya?",
    "opts": [
     {
      "t": "Sudah tepat, karena real-time selalu lebih andal dan hasilnya bisa langsung dicek kalau ada yang gagal",
      "ok": false,
      "why": "Salah. Ini membayar harga penuh untuk kecepatan yang tidak dibutuhkan."
     },
     {
      "t": "Pindah ke Batch API dan hemat 50%, karena tidak ada yang menunggu hasilnya",
      "ok": true,
      "why": "Benar. Ini jebakan arah kedua: membayar real-time untuk pekerjaan massal semalam."
     },
     {
      "t": "Mengganti ke model termahal supaya dokumen selesai diproses lebih cepat setiap malam",
      "ok": false,
      "why": "Salah. Ini menambah biaya, bukan menguranginya."
     },
     {
      "t": "Memproses hanya sebagian dokumen",
      "ok": false,
      "why": "Salah. Laporannya jadi tidak lengkap."
     }
    ]
   }
  ],
  "keep": "Satu pertanyaan cukup untuk memilih: \"Apakah ada yang menunggu hasilnya sekarang?\" Berikutnya, topik Review multi-instance membahas kenapa review terbaik dilakukan oleh instance yang tidak ikut membuat hasilnya.",
  "related": [
   "d1-8",
   "d4-5"
  ],
  "file": "topik/d4/07-batch-api.md"
 },
 "d4-7": {
  "why": "Di topik Interview & self-correction, kamu belajar bahwa meminta Claude menilai kualitas hasilnya sendiri, dalam percakapan yang sama, tetap bias. Topik ini membahas solusinya: review oleh **instance independen**. Instance di sini berarti panggilan Claude terpisah dengan riwayat yang baru, yang hanya melihat hasil kerjanya, tanpa percakapan yang menghasilkan hasil itu. Pola ini dipakai di skenario code review dan CI, yang sering muncul di ujian.",
  "concepts": [
   {
    "h": "Kenapa review di konteks yang sama itu bias",
    "def": "Saat Claude me-review hasilnya sendiri dalam percakapan yang sama, ia masih membawa penalaran yang menghasilkan output itu.",
    "pts": [
     "Claude cenderung mengonfirmasi keputusannya sendiri, bukan menantangnya",
     "Asumsi yang salah di awal ikut terbawa ke proses review",
     "Hasilnya, review seperti itu jarang menemukan kesalahan yang berasal dari asumsi awal"
    ]
   },
   {
    "h": "Instance independen",
    "def": "Review yang baik memakai panggilan Claude baru yang hanya menerima **artefaknya** (kode, dokumen, atau hasil ekstraksi), bukan riwayat percakapan yang membuatnya.",
    "pts": [
     "Ingat dari topik Dasar Claude API: API stateless, jadi panggilan baru dengan riwayat kosong benar-benar \"tidak tahu\" apa pun selain yang kamu kirim",
     "Reviewer melihat hasilnya dengan mata yang segar, seperti rekan kerja yang membaca kode untuk pertama kali",
     "Beri reviewer kriteria eksplisit, seperti di topik Kriteria eksplisit"
    ]
   },
   {
    "h": "Review kode: per file ditambah integrasi",
    "def": "Untuk perubahan kode dengan banyak file, pecah review-nya menjadi dua jenis pass.",
    "pts": [
     "**Pass per file:** setiap file di-review terpisah untuk masalah lokal, sehingga perhatiannya tidak terbagi",
     "**Pass integrasi:** satu review khusus untuk masalah lintas file, misalnya tipe data yang tidak cocok antar modul atau dependensi melingkar",
     "Kombinasi ini menangkap masalah lokal dan masalah sistemik sekaligus"
    ]
   }
  ],
  "trap": "Meminta Claude yang sama, dalam percakapan yang sama, untuk \"me-review hasilnya secara kritis\". Instruksi itu tidak menghilangkan bias, karena penalaran awalnya masih ada di riwayat. Jawaban yang benar adalah instance independen yang hanya melihat artefaknya.",
  "exIntro": "Contoh pertama memisahkan pembuat dan reviewer. Contoh kedua menyusun review untuk PR besar.",
  "examples": [
   {
    "title": "Pembuat dan reviewer yang terpisah",
    "ctx": "Pipeline membuat kode dengan Claude, lalu dalam percakapan yang sama meminta \"review kode di atas secara kritis\". Reviewnya selalu berkata kodenya bagus, padahal bug masih lolos ke produksi.",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "Reviewer adalah instance yang sama dengan riwayat yang sama. Ia membawa asumsi yang menghasilkan bug itu, sehingga tidak melihatnya sebagai bug."
     },
     {
      "h": "Pisahkan instance",
      "t": "Buat panggilan API baru dengan riwayat kosong. Kirim hanya kode final dan kriteria review, tanpa percakapan pembuatannya."
     },
     {
      "h": "Hasilnya",
      "t": "Reviewer independen menemukan bug yang sebelumnya lolos, karena ia tidak punya alasan untuk membenarkan keputusan yang tidak ia buat."
     }
    ]
   },
   {
    "title": "Review PR dengan 12 file",
    "ctx": "Tim ingin review otomatis untuk PR besar yang mengubah 12 file.",
    "steps": [
     {
      "h": "Pass per file",
      "t": "12 panggilan independen, masing-masing hanya melihat satu file dan mencari masalah lokal seperti bug, celah keamanan, atau error handling yang hilang."
     },
     {
      "h": "Pass integrasi",
      "t": "Satu panggilan independen lagi yang melihat ringkasan perubahan semua file dan mencari masalah lintas file, misalnya fungsi yang tanda tangannya diubah di satu file tapi pemanggilnya di file lain belum diperbarui."
     },
     {
      "h": "Gabungkan hasilnya",
      "t": "Temuan dari semua pass digabung menjadi satu laporan. Tidak ada reviewer yang membawa riwayat pembuatan kodenya."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Kenapa review oleh instance yang sama, dalam percakapan yang sama, cenderung lemah?",
    "opts": [
     {
      "t": "Karena Claude tidak bisa membaca kode",
      "ok": false,
      "why": "Salah. Claude bisa membaca kode dengan baik."
     },
     {
      "t": "Karena riwayatnya terlalu pendek",
      "ok": false,
      "why": "Salah. Masalahnya justru riwayat yang membawa penalaran awal."
     },
     {
      "t": "Karena Claude masih membawa penalaran yang menghasilkan output itu, sehingga cenderung mengonfirmasinya",
      "ok": true,
      "why": "Benar. Asumsi yang salah ikut terbawa ke proses review."
     },
     {
      "t": "Karena review harus selalu dilakukan oleh manusia, dan Claude hanya boleh menulis kode tanpa menilainya",
      "ok": false,
      "why": "Salah. Review otomatis bisa efektif kalau dilakukan oleh instance independen."
     }
    ]
   },
   {
    "q": "Apa yang diterima oleh instance reviewer yang independen?",
    "opts": [
     {
      "t": "Seluruh riwayat percakapan pembuatan kode",
      "ok": false,
      "why": "Salah. Ini membawa bias yang sama."
     },
     {
      "t": "Hanya artefaknya (misalnya kode final) dan kriteria review",
      "ok": true,
      "why": "Benar. Reviewer melihat hasilnya dengan mata yang segar."
     },
     {
      "t": "Tidak ada apa pun, supaya benar-benar netral",
      "ok": false,
      "why": "Salah. Reviewer tetap butuh artefak yang di-review."
     },
     {
      "t": "Hasil review sebelumnya",
      "ok": false,
      "why": "Salah. Ini bisa membawa bias dari review sebelumnya."
     }
    ]
   },
   {
    "q": "Masalah apa yang paling mungkin tertangkap oleh pass integrasi?",
    "opts": [
     {
      "t": "Salah ketik di nama variabel lokal",
      "ok": false,
      "why": "Salah. Ini masalah lokal, yang menjadi bagian pass per file."
     },
     {
      "t": "Format indentasi yang tidak konsisten di satu file, yang membuat kode sulit dibaca oleh reviewer lain",
      "ok": false,
      "why": "Salah. Ini masalah lokal dan bersifat gaya."
     },
     {
      "t": "Error handling yang hilang di satu fungsi, padahal fungsinya memanggil API eksternal yang sering gagal",
      "ok": false,
      "why": "Salah. Ini biasanya tertangkap di pass per file."
     },
     {
      "t": "Fungsi yang tanda tangannya diubah di satu file, tapi pemanggilnya di file lain belum diperbarui",
      "ok": true,
      "why": "Benar. Ini masalah lintas file yang tidak terlihat dari satu file saja."
     }
    ]
   },
   {
    "q": "Pipeline menambahkan \"review hasilmu secara kritis\" ke percakapan yang sama, tapi bug tetap lolos. Apa perbaikan terbaik?",
    "opts": [
     {
      "t": "Membuat panggilan API baru dengan riwayat kosong yang hanya menerima kode final dan kriteria review",
      "ok": true,
      "why": "Benar. Instance independen tidak membawa penalaran awal."
     },
     {
      "t": "Menambahkan kata \"sangat kritis\" ke instruksi review",
      "ok": false,
      "why": "Salah. Kata sifat tidak menghilangkan bias dari riwayat."
     },
     {
      "t": "Mengulangi instruksi review tiga kali di percakapan yang sama, dengan penekanan \"periksa dengan kritis dan objektif\"",
      "ok": false,
      "why": "Salah. Riwayat yang sama tetap membawa bias yang sama."
     },
     {
      "t": "Menghapus langkah review supaya lebih cepat",
      "ok": false,
      "why": "Salah. Bug akan semakin sering lolos."
     }
    ]
   },
   {
    "q": "Kenapa panggilan API baru dengan riwayat kosong benar-benar \"tidak tahu\" proses pembuatan kodenya?",
    "opts": [
     {
      "t": "Karena Anthropic menghapus riwayat setiap jam",
      "ok": false,
      "why": "Salah. Tidak ada mekanisme seperti itu."
     },
     {
      "t": "Karena reviewer harus memakai model yang berbeda",
      "ok": false,
      "why": "Salah. Model yang sama pun bisa menjadi reviewer independen."
     },
     {
      "t": "Karena API stateless: Claude hanya tahu apa yang kamu kirim di request itu",
      "ok": true,
      "why": "Benar. Riwayat yang tidak dikirim tidak pernah dilihat oleh reviewer."
     },
     {
      "t": "Karena system prompt-nya dihapus",
      "ok": false,
      "why": "Salah. Yang membuatnya independen adalah riwayat yang tidak dikirim, bukan system prompt."
     }
    ]
   }
  ],
  "keep": "Prinsipnya sederhana: pembuat dan reviewer harus terpisah. Tahap berikutnya pindah ke multi-agent, dimulai dari topik Hub-and-spoke, yang memakai prinsip konteks terpisah yang sama untuk subagent.",
  "related": [
   "d4-3",
   "d4-2"
  ],
  "file": "topik/d4/08-review-multi-instance.md"
 },
 "d5-0": {
  "why": "Di topik stop_reason, kamu belajar bahwa context window adalah batas total token yang bisa dibaca model dalam satu request. Masalahnya, isi yang muat di context window belum tentu diperhatikan sama baiknya. Model paling memperhatikan bagian **awal** dan **akhir**, dan kurang memperhatikan bagian **tengah**. Efek ini disebut **lost-in-the-middle**. Domain 5 (Konteks & keandalan) berbobot 15%, dan ujian sering menawarkan \"perbesar context window\" sebagai jawaban jebakan untuk masalah ini.",
  "concepts": [
   {
    "h": "Kurva perhatian: awal dan akhir",
    "def": "Informasi di tengah konteks yang panjang lebih mudah terlewat, meskipun ada di sana.",
    "pts": [
     "Fakta penting yang terkubur di tengah 50 halaman output tool bisa diabaikan",
     "Ini masalah **perhatian**, bukan masalah kapasitas. Isinya muat, tapi kurang diperhatikan",
     "Karena itu, memperbesar context window tidak menyelesaikannya. Konteks yang lebih besar bahkan bisa memperbanyak bagian tengah"
    ]
   },
   {
    "h": "Input yang sadar posisi",
    "def": "**Input yang sadar posisi** (position-aware) menyusun prompt sesuai kurva perhatian: informasi kritis di awal, materi pendukung di tengah, dan langkah aksi di akhir.",
    "pts": [
     "Taruh blok fakta kunci (misalnya `CASE FACTS`) di paling atas prompt",
     "Lalu tugasnya, lalu materi pendukung yang panjang sebagai referensi",
     "Untuk laporan, taruh temuan kunci di atas dan item aksi di bawah"
    ]
   },
   {
    "h": "Susun ulang atau pecah",
    "def": "Saat ada masalah perhatian, ada dua perbaikan yang tepat.",
    "pts": [
     "**Susun ulang:** ekstrak fakta kunci ke blok di bagian atas",
     "**Pecah:** bagi pekerjaan menjadi beberapa pass yang terfokus (topik Prompt chaining), sehingga setiap panggilan punya konteks yang lebih pendek",
     "Bukan: memperbesar context window atau memakai model dengan jendela lebih besar"
    ]
   }
  ],
  "trap": "\"Perbesar context window\" atau \"pakai model dengan context window lebih besar\" sebagai solusi untuk informasi yang terlewat. Ini masalah perhatian, bukan kapasitas. Jawaban yang benar adalah menyusun ulang input (fakta kunci di awal) atau memecahnya menjadi pass yang terfokus.",
  "exIntro": "Contoh pertama menyusun ulang prompt agent support. Contoh kedua menyusun laporan review kode.",
  "examples": [
   {
    "title": "Agent yang lupa batas kebijakan",
    "ctx": "Agent support menangani refund setelah beberapa putaran tool. Prompt-nya berisi riwayat panjang, dan fakta \"permintaan ini 3 hari melewati batas 30 hari\" terkubur di tengah output tool. Agent kadang menyetujui refund yang seharusnya dieskalasi.",
    "steps": [
     {
      "h": "Diagnosis",
      "t": "Faktanya ada di konteks, tapi di bagian tengah yang kurang diperhatikan. Ini lost-in-the-middle."
     },
     {
      "h": "Ekstrak fakta kunci",
      "t": "Buat blok `CASE FACTS` berisi ID pelanggan, tier, pesanan, nominal, tanggal kirim, dan jumlah hari melewati batas."
     },
     {
      "h": "Susun ulang prompt-nya",
      "t": "Blok fakta di atas, tugas di tengah, output tool lengkap di bawah sebagai referensi. Fakta penting kini berada di posisi yang paling diperhatikan."
     }
    ],
    "code": "prompt = f\"\"\"CASE FACTS (otoritatif, diekstrak dari langkah sebelumnya):\n- Pelanggan: {facts['customer_id']}, tier: {facts['tier']}\n- Pesanan {facts['order_id']}: ${facts['amount']}, diterima {facts['delivered']}\n- Batas kebijakan: 30 hari; permintaan {facts['days_over']} hari melewati batas\n\nTUGAS: {task}\n\nMATERI PENDUKUNG (hanya referensi):\n{long_tool_outputs}\"\"\""
   },
   {
    "title": "Laporan review yang temuan kritisnya terlewat",
    "ctx": "Laporan review kode berisi 14 bagian per file. Tiga celah keamanan kritis ada di bagian ke-7, dan tim melewatkannya.",
    "steps": [
     {
      "h": "Taruh temuan kunci di atas",
      "t": "\"Ditemukan 3 celah keamanan kritis: ...\" di bagian paling awal."
     },
     {
      "h": "Detail di tengah",
      "t": "Hasil per file tetap ada sebagai referensi."
     },
     {
      "h": "Aksi di akhir",
      "t": "\"Prioritas: perbaiki celah di auth.ts sebelum merge.\" Pembaca, manusia maupun model, langsung melihat yang paling penting di awal dan akhir."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Bagian konteks mana yang paling kurang diperhatikan model?",
    "opts": [
     {
      "t": "Bagian awal",
      "ok": false,
      "why": "Salah. Bagian awal termasuk yang paling diperhatikan."
     },
     {
      "t": "Bagian tengah",
      "ok": true,
      "why": "Benar. Inilah efek lost-in-the-middle."
     },
     {
      "t": "Bagian akhir",
      "ok": false,
      "why": "Salah. Bagian akhir juga diperhatikan dengan baik."
     },
     {
      "t": "Semua bagian diperhatikan sama rata",
      "ok": false,
      "why": "Salah. Perhatian model tidak merata."
     }
    ]
   },
   {
    "q": "Fakta penting terlewat karena terkubur di tengah konteks panjang. Mana perbaikan yang salah?",
    "opts": [
     {
      "t": "Memindahkan fakta kunci ke blok di awal prompt",
      "ok": false,
      "why": "Ini perbaikan yang benar, jadi bukan jawabannya."
     },
     {
      "t": "Memecah pekerjaan menjadi beberapa pass yang terfokus",
      "ok": false,
      "why": "Ini perbaikan yang benar, jadi bukan jawabannya."
     },
     {
      "t": "Menaruh item aksi di akhir",
      "ok": false,
      "why": "Ini perbaikan yang benar, jadi bukan jawabannya."
     },
     {
      "t": "Memakai model dengan context window lebih besar",
      "ok": true,
      "why": "Benar, ini yang salah. Masalahnya perhatian, bukan kapasitas."
     }
    ]
   },
   {
    "q": "Kenapa memperbesar context window tidak menyelesaikan lost-in-the-middle?",
    "opts": [
     {
      "t": "Karena masalahnya ada di perhatian model, bukan di kapasitas. Isinya sudah muat, tapi kurang diperhatikan",
      "ok": true,
      "why": "Benar. Jendela yang lebih besar bahkan bisa memperbanyak bagian tengah."
     },
     {
      "t": "Karena context window tidak bisa diubah",
      "ok": false,
      "why": "Salah. Model berbeda bisa punya jendela berbeda, tapi itu bukan solusinya."
     },
     {
      "t": "Karena context window yang besar selalu lebih lambat dan lebih mahal, sehingga isinya harus dipangkas lebih dulu",
      "ok": false,
      "why": "Salah. Ini bukan alasan utamanya."
     },
     {
      "t": "Karena hanya Opus yang punya context window besar",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan masalahnya."
     }
    ]
   },
   {
    "q": "Bagaimana susunan prompt yang sadar posisi?",
    "opts": [
     {
      "t": "Materi pendukung di awal, fakta kunci di akhir",
      "ok": false,
      "why": "Salah. Fakta kunci sebaiknya di awal."
     },
     {
      "t": "Fakta kunci di awal, tugas, lalu materi pendukung sebagai referensi",
      "ok": true,
      "why": "Benar. Informasi kritis di posisi yang paling diperhatikan."
     },
     {
      "t": "Semua fakta kunci di tengah, supaya seimbang",
      "ok": false,
      "why": "Salah. Tengah adalah bagian yang paling kurang diperhatikan."
     },
     {
      "t": "Urutan tidak berpengaruh",
      "ok": false,
      "why": "Salah. Posisi berpengaruh pada perhatian."
     }
    ]
   },
   {
    "q": "Apa fungsi blok `CASE FACTS` di bagian atas prompt?",
    "opts": [
     {
      "t": "Menggantikan seluruh riwayat percakapan",
      "ok": false,
      "why": "Salah. Materi pendukung tetap bisa disertakan."
     },
     {
      "t": "Menghemat biaya dengan menghapus semua output tool dari riwayat, sehingga hanya ringkasan fakta yang tersisa di konteks",
      "ok": false,
      "why": "Salah. Tujuannya menempatkan fakta di posisi yang tepat."
     },
     {
      "t": "Menjamin isi fakta selalu benar dan terverifikasi",
      "ok": false,
      "why": "Salah. Blok ini tidak memvalidasi isi."
     },
     {
      "t": "Menaruh fakta penting seperti nama, angka, tanggal, dan keputusan di posisi yang paling diperhatikan",
      "ok": true,
      "why": "Benar. Fakta itu tidak lagi terkubur di tengah."
     }
    ]
   }
  ],
  "keep": "Ingat kurvanya: awal dan akhir diperhatikan, tengah sering terlewat. Berikutnya, topik Konteks tetap ramping membahas cara mencegah konteks membengkak sejak awal.",
  "related": [
   "d5-1",
   "d4-2"
  ],
  "file": "topik/d5/01-lost-in-the-middle.md"
 },
 "d5-1": {
  "why": "Di topik Lost-in-the-middle, kamu belajar menyusun konteks sesuai kurva perhatian. Cara yang lebih baik lagi adalah mencegah konteks membengkak sejak awal. Setiap hasil tool masuk ke riwayat, dan riwayat dikirim ulang di setiap putaran. Hasil tool berisi 40 field, padahal hanya 5 yang dibutuhkan, berarti biaya lebih besar dan lebih banyak \"bagian tengah\" yang terlewat. Ujian menguji teknik-teknik untuk menjaga konteks tetap ramping.",
  "concepts": [
   {
    "h": "Buang yang tidak dibutuhkan",
    "def": "Teknik pertama adalah tidak memasukkan hal yang tidak berguna ke riwayat.",
    "pts": [
     "**Trim output tool** ke field yang dibutuhkan langkah berikutnya, sebelum ditambahkan ke riwayat. Ini bisa dilakukan dengan hook PostToolUse (topik Gerbang terprogram)",
     "**Buang pesan seremonial** seperti \"file saved successfully\" yang tidak membawa informasi",
     "**Ringkasan progresif:** setiap beberapa pemanggilan tool, ganti riwayat rinci dengan ringkasannya"
    ]
   },
   {
    "h": "Simpan fakta di tempat yang aman",
    "def": "Teknik kedua menjaga fakta penting supaya tidak hilang saat riwayat diringkas.",
    "pts": [
     "**Blok fakta kunci:** nama, angka, tanggal, dan keputusan disimpan di blok terstruktur di bagian atas prompt dan diperbarui setiap ada fakta baru",
     "**File scratchpad:** temuan ditulis ke file di luar konteks, lalu hanya bagian yang dibutuhkan yang dibaca ulang",
     "Inti scratchpad adalah **membaca ulang secara selektif**. Scratchpad yang dimasukkan utuh ke setiap prompt hanya mengulang masalah konteks yang membengkak"
    ]
   },
   {
    "h": "Alihkan ke subagent",
    "def": "Teknik ketiga memindahkan pekerjaan yang \"berisik\" ke konteks lain.",
    "pts": [
     "Menganalisis 10 file berarti 10 konteks subagent yang terfokus, masing-masing mengembalikan ringkasan, bukan satu konteks yang menampung kesepuluh file",
     "Agent utama hanya menyimpan satu baris ringkasan, bukan isi 15 file",
     "Minta subagent mengembalikan hasil terstruktur, bukan data mentah"
    ]
   }
  ],
  "trap": "Memasukkan seluruh output tool (atau seluruh isi scratchpad) ke riwayat \"supaya tidak ada yang hilang\". Konteks jadi membengkak, mahal, dan fakta penting terkubur. Jawaban yang benar memakai trim, ringkasan, blok fakta, scratchpad yang dibaca selektif, atau subagent.",
  "exIntro": "Contoh pertama merampingkan output tool. Contoh kedua memakai scratchpad dan subagent untuk investigasi panjang.",
  "examples": [
   {
    "title": "lookup_order dengan 40 field",
    "ctx": "`lookup_order` mengembalikan lebih dari 40 field (alamat gudang, kode internal, riwayat status lengkap), padahal agent refund hanya butuh 5.",
    "steps": [
     {
      "h": "Tentukan field yang dibutuhkan",
      "t": "`order_id`, `status`, `total`, `items`, dan `return_eligible`."
     },
     {
      "h": "Trim sebelum masuk riwayat",
      "t": "Pasang hook PostToolUse untuk `lookup_order` yang hanya mengembalikan kelima field itu."
     },
     {
      "h": "Rasakan dampaknya",
      "t": "Setiap putaran berikutnya mengirim 5 field, bukan 40. Biaya turun, dan field penting tidak tenggelam di antara field yang tidak relevan."
     }
    ],
    "code": "# Kode ilustrasi (pseudocode): hook PostToolUse yang hanya menyimpan field relevan\n@hook(\"PostToolUse\", tool=\"lookup_order\")\ndef trim_order_fields(result):\n    return {k: result[k] for k in\n            [\"order_id\", \"status\", \"total\", \"items\", \"return_eligible\"]}"
   },
   {
    "title": "Investigasi modul pembayaran",
    "ctx": "Agent menyelidiki modul pembayaran yang melibatkan puluhan file. Setelah satu jam, konteksnya penuh dengan isi file, dan agent mulai mengulang pencarian yang sudah pernah dilakukan.",
    "steps": [
     {
      "h": "Tulis temuan ke scratchpad",
      "t": "Setiap temuan penting, misalnya \"refund() dipanggil dari 3 tempat\", ditulis ke file scratchpad."
     },
     {
      "h": "Alihkan pembacaan file ke subagent",
      "t": "\"Telusuri dependensi modul pembayaran\" dikerjakan subagent yang membaca 15 file dan mengembalikan satu kalimat ringkasan."
     },
     {
      "h": "Baca ulang secara selektif",
      "t": "Saat butuh informasi tentang refund, agent hanya membaca bagian scratchpad tentang refund, bukan seluruh file."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "`lookup_order` mengembalikan 40 field, tapi agent hanya butuh 5. Apa langkah terbaik?",
    "opts": [
     {
      "t": "Memasukkan semua 40 field ke riwayat supaya tidak ada informasi yang hilang",
      "ok": false,
      "why": "Salah. Konteks membengkak, dan field penting tenggelam."
     },
     {
      "t": "Memakai model dengan context window lebih besar",
      "ok": false,
      "why": "Salah. Ini tidak mengurangi kebisingan."
     },
     {
      "t": "Trim output ke 5 field yang dibutuhkan sebelum ditambahkan ke riwayat",
      "ok": true,
      "why": "Benar. Misalnya dengan hook PostToolUse."
     },
     {
      "t": "Meminta Claude mengabaikan field yang tidak penting saat membaca hasil tool-nya",
      "ok": false,
      "why": "Salah. Field itu tetap ada di konteks dan tetap dibayar."
     }
    ]
   },
   {
    "q": "Apa inti dari pola scratchpad?",
    "opts": [
     {
      "t": "Temuan disimpan di file di luar konteks, lalu hanya bagian yang dibutuhkan yang dibaca ulang",
      "ok": true,
      "why": "Benar. Pembacaan selektif adalah kuncinya."
     },
     {
      "t": "Seluruh isi scratchpad dimasukkan ke setiap prompt, supaya Claude selalu melihat semua temuan sebelumnya",
      "ok": false,
      "why": "Salah. Ini mengulang masalah konteks yang membengkak."
     },
     {
      "t": "Scratchpad menggantikan CLAUDE.md",
      "ok": false,
      "why": "Salah. Keduanya punya fungsi berbeda."
     },
     {
      "t": "Scratchpad hanya dipakai oleh manusia",
      "ok": false,
      "why": "Salah. Agent sendiri yang menulis dan membacanya."
     }
    ]
   },
   {
    "q": "Agent harus menganalisis 10 file besar. Pendekatan mana yang menjaga konteks tetap ramping?",
    "opts": [
     {
      "t": "Membaca kesepuluh file ke satu konteks",
      "ok": false,
      "why": "Salah. Konteksnya penuh, dan banyak isi yang terlewat."
     },
     {
      "t": "Membaca hanya file pertama",
      "ok": false,
      "why": "Salah. Analisisnya jadi tidak lengkap."
     },
     {
      "t": "Menggabungkan kesepuluh file menjadi satu file panjang, lalu membacanya sekaligus di konteks utama",
      "ok": false,
      "why": "Salah. Isinya tetap sama besar."
     },
     {
      "t": "Sepuluh subagent dengan konteks terfokus yang masing-masing mengembalikan ringkasan",
      "ok": true,
      "why": "Benar. Agent utama hanya menyimpan ringkasannya."
     }
    ]
   },
   {
    "q": "Kenapa pesan seperti \"file saved successfully\" sebaiknya dibuang dari riwayat?",
    "opts": [
     {
      "t": "Karena pesan itu menyebabkan error di putaran berikutnya",
      "ok": false,
      "why": "Salah. Pesan itu tidak menyebabkan error."
     },
     {
      "t": "Karena tidak membawa informasi berguna tapi tetap memakan token di setiap putaran",
      "ok": true,
      "why": "Benar. Ini disebut membuang pesan seremonial."
     },
     {
      "t": "Karena Claude tidak bisa membacanya setelah beberapa putaran berlalu, sehingga isinya terbuang percuma",
      "ok": false,
      "why": "Salah. Claude bisa membacanya, tapi tidak ada gunanya."
     },
     {
      "t": "Karena API menolaknya",
      "ok": false,
      "why": "Salah. API menerimanya."
     }
    ]
   },
   {
    "q": "Apa fungsi blok fakta kunci yang diperbarui terus?",
    "opts": [
     {
      "t": "Menggantikan semua tool",
      "ok": false,
      "why": "Salah. Tool tetap dibutuhkan."
     },
     {
      "t": "Menyimpan seluruh output tool",
      "ok": false,
      "why": "Salah. Blok ini hanya berisi fakta penting."
     },
     {
      "t": "Menjaga nama, angka, tanggal, dan keputusan penting supaya tidak hilang saat riwayat diringkas",
      "ok": true,
      "why": "Benar. Blok ini disertakan di setiap prompt."
     },
     {
      "t": "Membuat prompt lebih panjang supaya lebih teliti",
      "ok": false,
      "why": "Salah. Tujuannya justru ringkas dan fokus."
     }
    ]
   }
  ],
  "keep": "Tiga langkah: buang yang tidak perlu, simpan fakta di tempat yang aman, dan alihkan pekerjaan berisik ke subagent. Berikutnya, topik Tanda degradasi konteks membahas cara mengenali saat model mulai kehilangan benang merah.",
  "related": [
   "d5-0",
   "d1-3"
  ],
  "file": "topik/d5/02-konteks-ramping.md"
 },
 "d5-2": {
  "why": "Di topik Konteks tetap ramping, kamu belajar mencegah konteks membengkak. Tapi di sesi yang sangat panjang, kualitas tetap bisa menurun. **Degradasi konteks** adalah kondisi saat model mulai kehilangan benang merah percakapan. Masalahnya, gejalanya halus. Model tetap menjawab dengan lancar dan yakin, hanya saja jawabannya makin tidak terikat pada fakta di percakapan itu. Ujian menguji apakah kamu bisa mengenali gejalanya dan memilih perbaikan yang tepat.",
  "concepts": [
   {
    "h": "Empat gejala",
    "def": "Ada empat tanda bahwa model mulai kehilangan benang merah.",
    "pts": [
     "**Jawaban tidak konsisten** untuk pertanyaan yang sama dalam satu sesi",
     "**Menyebut \"pola umum\"** alih-alih temuan spesifik dari percakapan ini, misalnya \"biasanya masalah seperti ini disebabkan...\" padahal penyebabnya sudah ditemukan",
     "**Menjalankan ulang tool** yang hasilnya sudah ada di riwayat",
     "**Mengutip informasi yang tidak pernah diberikan**"
    ]
   },
   {
    "h": "Kenapa terjadi",
    "def": "Degradasi biasanya muncul di sesi panjang dengan banyak output tool.",
    "pts": [
     "Fakta penting terkubur di tengah riwayat yang panjang (lost-in-the-middle)",
     "Ringkasan otomatis bisa menghilangkan detail persis seperti angka dan tanggal",
     "Hasil tool lama bisa sudah basi kalau file atau data berubah"
    ]
   },
   {
    "h": "Perbaikannya",
    "def": "Perbaikan yang tepat menjaga fakta penting dan mengurangi kebisingan, bukan memperbesar kapasitas.",
    "pts": [
     "**Scratchpad:** temuan penting disimpan di file dan dibaca ulang saat dibutuhkan",
     "**Alihkan ke subagent:** pekerjaan yang berisik dikerjakan di konteks terpisah",
     "**Compaction yang menjaga hal penting:** ringkas riwayat, tapi pertahankan blok fakta kunci. Kalau hasil tool sudah basi, mulai sesi baru dengan ringkasan temuan"
    ]
   }
  ],
  "trap": "\"Ganti ke model yang lebih besar\" atau \"perbesar context window\" sebagai solusi degradasi. Perbaikan yang benar adalah scratchpad, mengalihkan ke subagent, dan compaction yang menjaga fakta penting.",
  "exIntro": "Contoh pertama mengenali gejala di sesi investigasi. Contoh kedua memulihkan sesi yang sudah terdegradasi.",
  "examples": [
   {
    "title": "Tiga jam menyelidiki bug",
    "ctx": "Setelah tiga jam menyelidiki bug pembayaran, developer bertanya \"kenapa refund gagal?\" dan Claude menjawab \"biasanya karena timeout jaringan\". Padahal satu jam sebelumnya mereka sudah menemukan bahwa penyebabnya adalah kolom `refund_reason` yang wajib diisi.",
    "steps": [
     {
      "h": "Kenali gejalanya",
      "t": "Claude menyebut \"pola umum\" alih-alih temuan spesifik dari sesi ini. Ini tanda degradasi."
     },
     {
      "h": "Cari gejala lain",
      "t": "Di log, Claude juga menjalankan ulang `grep refund` yang hasilnya sudah ada di riwayat. Gejala kedua mengonfirmasinya."
     },
     {
      "h": "Simpulkan",
      "t": "Riwayatnya sudah terlalu panjang dan temuan pentingnya terkubur. Perlu pemulihan, bukan sekadar bertanya ulang."
     }
    ]
   },
   {
    "title": "Memulihkan sesi",
    "ctx": "Melanjutkan contoh pertama, developer ingin melanjutkan investigasi tanpa kehilangan temuan.",
    "steps": [
     {
      "h": "Tulis temuan ke scratchpad",
      "t": "\"Penyebab: migrasi #47 menambah `refund_reason` NOT NULL. refund() dipanggil dari 3 tempat. Rate limit gateway 100 req/menit.\""
     },
     {
      "h": "Mulai sesi yang segar",
      "t": "Mulai sesi baru (atau compaction) dengan ringkasan dari scratchpad di bagian atas, sehingga temuan penting berada di posisi yang paling diperhatikan."
     },
     {
      "h": "Alihkan pencarian berikutnya",
      "t": "Penelusuran file berikutnya dikerjakan subagent yang hanya mengembalikan ringkasan, supaya konteks utama tidak penuh lagi."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Mana yang termasuk tanda degradasi konteks?",
    "opts": [
     {
      "t": "Claude meminta tool yang belum pernah dipanggil",
      "ok": false,
      "why": "Salah. Ini perilaku normal agent."
     },
     {
      "t": "Claude menjawab dengan singkat",
      "ok": false,
      "why": "Salah. Jawaban singkat bukan tanda degradasi."
     },
     {
      "t": "Claude menolak permintaan yang berbahaya dengan sopan",
      "ok": false,
      "why": "Salah. Ini penolakan, bukan degradasi."
     },
     {
      "t": "Claude menjalankan ulang tool yang hasilnya sudah ada di riwayat",
      "ok": true,
      "why": "Benar. Ini salah satu dari empat gejala."
     }
    ]
   },
   {
    "q": "Claude menjawab \"biasanya masalah ini karena timeout\" padahal penyebabnya sudah ditemukan di sesi itu. Apa artinya?",
    "opts": [
     {
      "t": "Gejala degradasi: Claude menyebut pola umum alih-alih temuan spesifik dari percakapan ini",
      "ok": true,
      "why": "Benar. Temuan pentingnya kemungkinan terkubur di riwayat yang panjang."
     },
     {
      "t": "Claude sedang memberi second opinion",
      "ok": false,
      "why": "Salah. Ia mengabaikan temuan yang sudah ada."
     },
     {
      "t": "Jawaban Claude pasti benar karena lebih umum dan berlaku untuk banyak kasus, jadi lebih bisa dipercaya",
      "ok": false,
      "why": "Salah. Penyebab yang sebenarnya sudah ditemukan."
     },
     {
      "t": "Tool pencarian sedang error",
      "ok": false,
      "why": "Salah. Tidak ada tanda error tool."
     }
    ]
   },
   {
    "q": "Apa perbaikan yang tepat untuk degradasi konteks?",
    "opts": [
     {
      "t": "Mengganti ke model yang lebih besar dengan context window yang lebih luas",
      "ok": false,
      "why": "Salah. Ini opsi jebakan."
     },
     {
      "t": "Memperbesar context window",
      "ok": false,
      "why": "Salah. Ini memperpanjang masalah, bukan menyelesaikannya."
     },
     {
      "t": "Scratchpad, mengalihkan ke subagent, dan compaction yang menjaga fakta penting",
      "ok": true,
      "why": "Benar. Fakta dijaga, kebisingan dikurangi."
     },
     {
      "t": "Mengulang pertanyaan yang sama berkali-kali sampai jawaban Claude kembali spesifik dan benar",
      "ok": false,
      "why": "Salah. Jawaban yang tidak konsisten justru salah satu gejalanya."
     }
    ]
   },
   {
    "q": "Kenapa degradasi konteks sulit disadari?",
    "opts": [
     {
      "t": "Karena Claude berhenti menjawab",
      "ok": false,
      "why": "Salah. Claude tetap menjawab."
     },
     {
      "t": "Karena API memberi pesan error khusus yang hanya terlihat di log server, bukan di respons",
      "ok": false,
      "why": "Salah. Tidak ada error khusus."
     },
     {
      "t": "Karena hanya terjadi di model Haiku",
      "ok": false,
      "why": "Salah. Ini tidak bergantung pada model."
     },
     {
      "t": "Karena model tetap menjawab dengan lancar dan yakin, hanya makin lepas dari fakta percakapan",
      "ok": true,
      "why": "Benar. Gejalanya halus."
     }
    ]
   },
   {
    "q": "Saat memulai sesi baru setelah degradasi, di mana sebaiknya ringkasan temuan ditaruh?",
    "opts": [
     {
      "t": "Di bagian atas prompt, misalnya sebagai blok fakta dari scratchpad",
      "ok": true,
      "why": "Benar. Fakta penting berada di posisi yang paling diperhatikan."
     },
     {
      "t": "Di tengah prompt, di antara output tool",
      "ok": false,
      "why": "Salah. Bagian tengah adalah yang paling kurang diperhatikan."
     },
     {
      "t": "Tidak perlu disertakan, karena sesi baru harus bersih total supaya tidak membawa degradasi dari sesi lama",
      "ok": false,
      "why": "Salah. Temuan yang sudah didapat jadi hilang."
     },
     {
      "t": "Di CLAUDE.md semua project",
      "ok": false,
      "why": "Salah. Temuan investigasi tertentu bukan aturan umum."
     }
    ]
   }
  ],
  "keep": "Ingat empat gejalanya: tidak konsisten, pola umum, mengulang tool, dan mengutip hal yang tidak pernah diberikan. Berikutnya, topik Eskalasi ke manusia membahas kapan agent harus menyerahkan masalah ke manusia.",
  "related": [
   "d5-1",
   "d3-6"
  ],
  "file": "topik/d5/03-degradasi-konteks.md"
 },
 "d5-3": {
  "why": "**Eskalasi** berarti agent menyerahkan sebuah kasus ke manusia. Kalau terlalu sering, agent tidak berguna: skenario customer support di ujian menargetkan 80% lebih kasus selesai tanpa manusia. Kalau terlalu jarang, agent mengambil keputusan yang seharusnya bukan wewenangnya. Ujian sangat sering menguji pemicu mana yang benar dan mana yang jebakan. Kalimat yang perlu diingat: **kompleksitas adalah tugas agent, ambiguitas adalah tugas manusia.**",
  "concepts": [
   {
    "h": "Kapan eskalasi",
    "def": "Eskalasi tepat saat agent memang tidak boleh atau tidak bisa memutuskan sendiri.",
    "pts": [
     "Pelanggan **secara eksplisit** meminta manusia. Eskalasi segera, jangan mencoba menyelesaikan dulu",
     "Kebijakan **ambigu** atau tidak mencakup permintaannya, misalnya permintaan menyamai harga kompetitor padahal kebijakan tidak mengaturnya",
     "**Tidak ada kemajuan** setelah beberapa percobaan",
     "Aksinya **tidak bisa dibatalkan**, misalnya penghapusan data atau refund di atas batas (lebih baik ditegakkan dengan gerbang di kode), dan juga saat sumber saling bertentangan tanpa bisa diselesaikan secara terprogram"
    ]
   },
   {
    "h": "Bukan alasan eskalasi",
    "def": "Tiga hal ini sering muncul sebagai opsi jebakan.",
    "pts": [
     "**Pelanggan terdengar frustrasi:** suasana hati tidak menunjukkan kerumitan kasus. Akui emosinya, tawarkan solusi, dan baru eskalasi kalau pelanggan meminta manusia lagi",
     "**Skor kepercayaan diri model rendah:** skor yang dilaporkan model sendiri **tidak terkalibrasi**. Model bisa yakin tapi salah. Gunakan ambang dan aturan yang deterministik",
     "**Tugasnya rumit tapi kebijakannya jelas:** itu justru tugas agent"
    ]
   },
   {
    "h": "Handoff terstruktur",
    "def": "Saat eskalasi, manusia yang menerima biasanya tidak membaca seluruh percakapan. Ia hanya melihat ringkasan dari agent, jadi ringkasan itu harus lengkap dan bisa dipahami tanpa konteks lain.",
    "pts": [
     "Data pelanggan dan pesanan, serta ringkasan masalahnya",
     "Apa yang sudah dicoba dan hasilnya",
     "Alasan eskalasi dan pertanyaan yang menghambat, ditambah rekomendasi tindakan"
    ]
   }
  ],
  "trap": "Eskalasi berdasarkan skor kepercayaan diri yang dilaporkan model sendiri, atau berdasarkan analisis sentimen. Keduanya bukan pemicu yang andal. Pemicu yang benar adalah permintaan eksplisit, kebijakan yang ambigu, tidak ada kemajuan, atau aksi yang tidak bisa dibatalkan.",
  "exIntro": "Contoh pertama memilah empat situasi. Contoh kedua menyusun handoff yang baik.",
  "examples": [
   {
    "title": "Eskalasi atau tidak?",
    "ctx": "Agent support menerima empat pesan berbeda.",
    "steps": [
     {
      "h": "Dua pesan yang perlu eskalasi",
      "t": "\"Saya mau bicara dengan manajer!\" adalah permintaan eksplisit, jadi eskalasi segera. \"Kompetitor X jual 30% lebih murah, kasih saya diskon\" juga eskalasi, karena kebijakan hanya mengatur penyesuaian harga di toko sendiri. Ini celah kebijakan."
     },
     {
      "h": "Pesan yang marah tapi jelas",
      "t": "\"Ini keterlaluan, kualitasnya buruk sekali!\" tentang barang rusak yang jelas masuk kebijakan garansi. Jangan langsung eskalasi. Akui kekesalannya, lalu tawarkan penggantian atau refund. Eskalasi baru kalau pelanggan menegaskan ingin bicara dengan manusia."
     },
     {
      "h": "Pesan yang rumit tapi jelas",
      "t": "Refund dengan tiga item dan dua alamat kirim, tapi semuanya jelas masuk kebijakan. Selesaikan sendiri. Kasusnya rumit, tapi tidak ambigu."
     }
    ]
   },
   {
    "title": "Handoff untuk refund di luar batas waktu",
    "ctx": "Pelanggan meminta refund $840 untuk pesanan yang 3 hari melewati batas 30 hari. Kebijakan tidak jelas apakah pengecualian tier loyalitas berlaku untuk keterlambatan di bawah 7 hari.",
    "steps": [
     {
      "h": "Tentukan alasannya",
      "t": "Kebijakannya ambigu, jadi ini memang keputusan manusia."
     },
     {
      "h": "Susun handoff terstruktur",
      "t": "alasan, ringkasan kasus, apa yang sudah dicoba, pertanyaan yang menghambat, sentimen, dan urgensi."
     },
     {
      "h": "Periksa kelengkapannya",
      "t": "Manusia yang menerima bisa memutuskan hanya dari ringkasan ini, tanpa membaca percakapannya. Pertanyaan yang menghambat ditulis spesifik, bukan \"tolong bantu\"."
     }
    ],
    "code": "{\n  \"handoff_reason\": \"policy_ambiguity\",\n  \"conversation_summary\": \"Pelanggan meminta refund $840 untuk pesanan 19384, 3 hari melewati batas 30 hari\",\n  \"attempted\": [\"standard_refund_policy_check\", \"manager_exception_lookup\"],\n  \"blocking_question\": \"Apakah pengecualian tier loyalitas berlaku untuk keterlambatan di bawah 7 hari?\",\n  \"customer_sentiment\": \"calm\",\n  \"urgency\": \"normal\"\n}"
   }
  ],
  "quiz": [
   {
    "q": "Mana yang merupakan pemicu eskalasi yang tepat?",
    "opts": [
     {
      "t": "Pelanggan menulis dengan nada kesal",
      "ok": false,
      "why": "Salah. Sentimen bukan pemicu eskalasi."
     },
     {
      "t": "Skor kepercayaan diri yang dilaporkan model di bawah 7 dari 10",
      "ok": false,
      "why": "Salah. Skor yang dilaporkan model sendiri tidak terkalibrasi."
     },
     {
      "t": "Pelanggan secara eksplisit meminta bicara dengan manusia",
      "ok": true,
      "why": "Benar. Eskalasi segera."
     },
     {
      "t": "Kasusnya melibatkan tiga item, tapi semuanya jelas masuk kebijakan",
      "ok": false,
      "why": "Salah. Kerumitan adalah tugas agent."
     }
    ]
   },
   {
    "q": "Kenapa skor kepercayaan diri yang dilaporkan model bukan pemicu eskalasi yang andal?",
    "opts": [
     {
      "t": "Karena skor itu selalu 10",
      "ok": false,
      "why": "Salah. Skornya bisa bervariasi, tapi tidak bisa dipercaya."
     },
     {
      "t": "Karena skor itu tidak terkalibrasi, dan model bisa yakin tapi salah",
      "ok": true,
      "why": "Benar. Gunakan ambang dan aturan yang deterministik."
     },
     {
      "t": "Karena API tidak mengizinkan skor kepercayaan diri dipakai untuk mengambil keputusan otomatis",
      "ok": false,
      "why": "Salah. Ini bukan soal izin API."
     },
     {
      "t": "Karena skor itu hanya ada di Opus",
      "ok": false,
      "why": "Salah. Ini tidak bergantung pada model."
     }
    ]
   },
   {
    "q": "Pelanggan marah soal barang rusak yang jelas masuk kebijakan garansi. Apa tindakan pertama yang tepat?",
    "opts": [
     {
      "t": "Langsung eskalasi ke manusia karena pelanggan sedang marah besar",
      "ok": false,
      "why": "Salah. Emosi saja bukan alasan eskalasi."
     },
     {
      "t": "Mengabaikan kemarahannya dan langsung memproses penggantian tanpa menyinggung perasaannya",
      "ok": false,
      "why": "Salah. Mengakui emosi pelanggan tetap penting."
     },
     {
      "t": "Meminta pelanggan menghubungi lagi nanti",
      "ok": false,
      "why": "Salah. Ini tidak menyelesaikan apa pun."
     },
     {
      "t": "Mengakui kekesalannya, lalu menawarkan penggantian atau refund",
      "ok": true,
      "why": "Benar. Eskalasi baru kalau pelanggan menegaskan ingin bicara dengan manusia."
     }
    ]
   },
   {
    "q": "Kenapa handoff ke manusia harus lengkap dan bisa dipahami tanpa konteks lain?",
    "opts": [
     {
      "t": "Karena manusia yang menerima biasanya hanya melihat ringkasan, bukan seluruh percakapan",
      "ok": true,
      "why": "Benar. Ringkasannya harus cukup untuk mengambil keputusan."
     },
     {
      "t": "Karena ringkasan yang panjang terlihat lebih profesional",
      "ok": false,
      "why": "Salah. Yang penting kelengkapan, bukan panjang."
     },
     {
      "t": "Karena API mewajibkan format handoff tertentu",
      "ok": false,
      "why": "Salah. Ini praktik desain, bukan aturan API."
     },
     {
      "t": "Karena manusia tidak boleh membaca percakapan",
      "ok": false,
      "why": "Salah. Masalahnya bukan larangan, tapi efisiensi."
     }
    ]
   },
   {
    "q": "Apa arti kalimat \"kompleksitas adalah tugas agent, ambiguitas adalah tugas manusia\"?",
    "opts": [
     {
      "t": "Agent harus menolak semua kasus yang rumit dan langsung menyerahkannya ke manusia, apa pun aturannya",
      "ok": false,
      "why": "Salah. Kasus rumit justru tugas agent."
     },
     {
      "t": "Manusia hanya menangani kasus sederhana",
      "ok": false,
      "why": "Salah. Manusia menangani kasus yang ambigu."
     },
     {
      "t": "Kasus rumit dengan aturan jelas diselesaikan agent, kasus dengan aturan tidak jelas diserahkan ke manusia",
      "ok": true,
      "why": "Benar. Inilah garis pemisahnya."
     },
     {
      "t": "Semua kasus harus dicek manusia",
      "ok": false,
      "why": "Salah. Agent jadi tidak berguna."
     }
    ]
   }
  ],
  "keep": "Pertanyaan pengujinya: \"Apakah aturannya jelas?\" Kalau jelas, agent yang menyelesaikan. Kalau tidak jelas, manusia yang memutuskan. Berikutnya, topik Crash recovery membahas cara agent yang berjalan lama pulih dari kegagalan.",
  "related": [
   "d1-9",
   "d2-3"
  ],
  "file": "topik/d5/04-eskalasi.md"
 },
 "d5-4": {
  "why": "Di topik State machine & sesi, kamu belajar menyimpan state supaya alur kerja bisa dilanjutkan setelah crash. Topik ini melengkapinya dengan pola produksi untuk agent yang berjalan lama, misalnya sistem riset multi-agent yang bekerja berjam-jam. Ada empat ide: checkpoint ke file manifest, tool yang aman diulang, menghentikan percobaan ulang yang sia-sia, dan tetap menghasilkan output saat sebagian kecil gagal. Ujian menguji kapan masing-masing dipakai.",
  "concepts": [
   {
    "h": "Checkpoint ke file manifest",
    "def": "Agent yang berjalan lama menyimpan **checkpoint** ke **file manifest**: daftar langkah yang selesai, langkah yang tertunda, hasil antara, dan timestamp.",
    "pts": [
     "Saat restart, koordinator memuat manifest ke prompt baru dan melanjutkan dari checkpoint",
     "Setiap subagent juga bisa menyimpan state-nya, misalnya query yang sudah dijalankan, temuan, dan celah yang belum tercakup",
     "Tanpa checkpoint, crash di jam ketiga berarti mengulang tiga jam kerja"
    ]
   },
   {
    "h": "Idempotensi dan circuit breaker",
    "def": "Dua sifat ini membuat pemulihan aman dan tidak boros.",
    "pts": [
     "**Idempotensi:** tool aman diulang tanpa efek ganda. Kalau `process_refund` dijalankan ulang dengan ID yang sama, refund tidak terjadi dua kali. Ini membuat eksekusi ulang dari checkpoint aman",
     "**Circuit breaker:** setelah N kegagalan beruntun pada sebuah tool, berhenti mencoba, beralih ke alternatif, lalu coba lagi setelah jeda",
     "Di dalam subagent, coba ulang secukupnya (1–2 kali), lalu laporkan ke koordinator, bukan mencoba ulang tanpa akhir"
    ]
   },
   {
    "h": "Graceful degradation",
    "def": "**Graceful degradation** berarti saat tool yang tidak kritis gagal, output-nya dipersempit dan diberi catatan, bukan seluruh alur dibatalkan.",
    "pts": [
     "Contoh: \"Hasil ini tidak mencakup scan keamanan, karena layanannya tidak tersedia\"",
     "Hasil parsial tetap berharga, misalnya tiga dari empat scan yang berhasil",
     "Satu kegagalan tidak boleh merambat ke subagent lain yang tidak berhubungan"
    ]
   }
  ],
  "trap": "Membatalkan seluruh alur kerja karena satu tool yang tidak kritis gagal, sehingga semua hasil parsial hilang. Jebakan lain: mencoba ulang tanpa batas di dalam subagent, atau menjalankan ulang dari checkpoint dengan tool yang tidak idempoten sehingga aksinya terjadi dua kali.",
  "exIntro": "Contoh pertama melanjutkan riset setelah crash. Contoh kedua menangani layanan yang terus gagal.",
  "examples": [
   {
    "title": "Riset multi-agent yang crash di tengah jalan",
    "ctx": "Sistem riset punya tiga tahap: pencarian web, analisis dokumen, dan sintesis. Server crash saat analisis dokumen sedang berjalan.",
    "steps": [
     {
      "h": "Baca manifest",
      "t": "Isinya `web-search: completed`, `doc-analysis: in_progress`, dan `synthesis: not_started`, beserta hasil pencarian yang sudah tersimpan."
     },
     {
      "h": "Lanjutkan dari checkpoint",
      "t": "Koordinator memuat manifest dan hasil pencarian ke prompt baru, lalu hanya menjalankan ulang analisis dokumen. Pencarian web tidak diulang."
     },
     {
      "h": "Andalkan idempotensi",
      "t": "Analisis untuk dokumen yang sudah selesai sebelum crash bisa dijalankan ulang tanpa efek ganda, karena tool-nya hanya membaca dan menulis hasil dengan ID dokumen yang sama."
     }
    ],
    "code": "{\n  \"web-search\": \"completed\",\n  \"doc-analysis\": \"in_progress\",\n  \"synthesis\": \"not_started\",\n  \"updated_at\": \"2026-12-08T14:05:00Z\"\n}"
   },
   {
    "title": "Layanan scan keamanan yang terus timeout",
    "ctx": "Pipeline review menjalankan empat scan. Layanan scan keamanan timeout lima kali berturut-turut.",
    "steps": [
     {
      "h": "Aktifkan circuit breaker",
      "t": "Setelah N kegagalan beruntun, berhenti mencoba scan keamanan, supaya pipeline tidak macet menunggu."
     },
     {
      "h": "Degradasi dengan anggun",
      "t": "Tiga scan lain tetap selesai. Laporan akhir diberi catatan: \"Scan keamanan tidak dijalankan karena layanan tidak tersedia. Dijadwalkan ulang.\""
     },
     {
      "h": "Coba lagi nanti",
      "t": "Setelah jeda, circuit breaker mengizinkan satu percobaan lagi. Kalau berhasil, scan keamanan dijalankan dan laporannya dilengkapi."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Apa isi file manifest untuk checkpoint?",
    "opts": [
     {
      "t": "Hanya pesan error terakhir",
      "ok": false,
      "why": "Salah. Pesan error saja tidak cukup untuk melanjutkan."
     },
     {
      "t": "Langkah yang selesai, langkah yang tertunda, hasil antara, dan timestamp",
      "ok": true,
      "why": "Benar. Dengan ini koordinator tahu harus melanjutkan dari mana."
     },
     {
      "t": "Seluruh riwayat percakapan",
      "ok": false,
      "why": "Salah. Yang disimpan adalah state yang terstruktur."
     },
     {
      "t": "Konfigurasi server MCP",
      "ok": false,
      "why": "Salah. Itu isi `.mcp.json`."
     }
    ]
   },
   {
    "q": "Apa arti tool yang idempoten?",
    "opts": [
     {
      "t": "Tool yang hanya boleh dipanggil sekali di seluruh alur kerja",
      "ok": false,
      "why": "Salah. Tool idempoten justru aman dipanggil berkali-kali."
     },
     {
      "t": "Tool yang selalu lebih cepat",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan kecepatan."
     },
     {
      "t": "Tool yang tidak pernah gagal walaupun dipanggil berkali-kali",
      "ok": false,
      "why": "Salah. Tool idempoten tetap bisa gagal."
     },
     {
      "t": "Tool yang aman diulang tanpa menimbulkan efek ganda",
      "ok": true,
      "why": "Benar. Eksekusi ulang dari checkpoint jadi aman."
     }
    ]
   },
   {
    "q": "Sebuah tool gagal lima kali berturut-turut. Apa yang dilakukan circuit breaker?",
    "opts": [
     {
      "t": "Berhenti mencoba, beralih ke alternatif, lalu mencoba lagi setelah jeda",
      "ok": true,
      "why": "Benar. Sistem tidak macet karena satu layanan."
     },
     {
      "t": "Mencoba terus sampai berhasil, karena gangguan biasanya hanya sementara dan akan pulih sendiri",
      "ok": false,
      "why": "Salah. Ini membuang waktu dan sumber daya."
     },
     {
      "t": "Membatalkan seluruh alur kerja",
      "ok": false,
      "why": "Salah. Ini kebalikan dari graceful degradation."
     },
     {
      "t": "Menghapus tool itu secara permanen",
      "ok": false,
      "why": "Salah. Tool dicoba lagi setelah jeda."
     }
    ]
   },
   {
    "q": "Scan keamanan gagal, tapi tiga scan lain berhasil. Apa respons yang tepat?",
    "opts": [
     {
      "t": "Membatalkan laporan karena tidak lengkap",
      "ok": false,
      "why": "Salah. Tiga hasil yang berhasil jadi terbuang."
     },
     {
      "t": "Menerbitkan laporan seolah keempat scan berhasil, karena tiga dari empat sudah mewakili hasilnya dengan cukup baik",
      "ok": false,
      "why": "Salah. Ini menyembunyikan kekurangannya."
     },
     {
      "t": "Menerbitkan laporan dari tiga scan dengan catatan jelas bahwa scan keamanan tidak dijalankan",
      "ok": true,
      "why": "Benar. Inilah graceful degradation."
     },
     {
      "t": "Mengulang semua scan dari awal",
      "ok": false,
      "why": "Salah. Scan yang berhasil tidak perlu diulang."
     }
    ]
   },
   {
    "q": "Berapa kali subagent sebaiknya mencoba ulang sebelum melapor ke koordinator?",
    "opts": [
     {
      "t": "Tanpa batas, sampai berhasil, karena error yang bisa diulang pasti pulih",
      "ok": false,
      "why": "Salah. Ini anti-pattern yang membuang waktu dan sumber daya."
     },
     {
      "t": "Tidak pernah, langsung lapor",
      "ok": false,
      "why": "Salah. Error sementara sering berhasil dengan satu atau dua percobaan ulang."
     },
     {
      "t": "Persis 100 kali",
      "ok": false,
      "why": "Salah. Ini terlalu banyak."
     },
     {
      "t": "Secukupnya, misalnya 1–2 kali, lalu lapor ke koordinator dengan konteks error",
      "ok": true,
      "why": "Benar. Koordinator punya gambaran yang lebih luas untuk memutuskan."
     }
    ]
   }
  ],
  "keep": "Empat alat: checkpoint, idempotensi, circuit breaker, dan graceful degradation. Berikutnya, topik Coverage & provenance membahas cara membuat laporan agent jujur tentang apa yang sudah dan belum diperiksa, dan dari mana setiap klaim berasal.",
  "related": [
   "d1-7",
   "d2-3"
  ],
  "file": "topik/d5/05-crash-recovery.md"
 },
 "d5-5": {
  "why": "Bayangkan laporan audit berkata \"tidak ditemukan masalah\". Apakah itu berarti semua file aman, atau hanya 60% file yang sempat diperiksa? Tanpa keterangan, keduanya terlihat sama. Hal serupa terjadi di laporan riset: \"pasar ini bernilai $3,2 miliar\", tapi menurut siapa, dan kapan? Topik ini membahas dua kebiasaan yang membuat laporan agent bisa dipercaya: **coverage** (cakupan pemeriksaan) dan **provenance** (asal-usul setiap klaim).",
  "concepts": [
   {
    "h": "Coverage annotation",
    "def": "**Coverage annotation** adalah keterangan eksplisit di laporan tentang apa yang sudah diperiksa, apa yang dilewati beserta alasannya, dan seberapa besar cakupannya.",
    "pts": [
     "Contoh: `\"reviewed\": [...]`, `\"skipped\": [{\"file\": ..., \"reason\": ...}]`, `\"coverage\": \"3 dari 4 file\"`",
     "Tanpa keterangan ini, \"tidak ada masalah\" tidak bisa dibedakan dari \"tidak ada masalah di bagian yang sempat diperiksa\"",
     "Untuk laporan per bagian, tandai cakupannya, misalnya \"CAKUPAN PARSIAL: agent pencarian timeout\""
    ]
   },
   {
    "h": "Provenance: klaim dipetakan ke sumbernya",
    "def": "**Provenance** berarti setiap klaim dalam laporan dipetakan ke sumbernya: URL atau nama dokumen, kutipan, dan tanggal.",
    "pts": [
     "Bedakan kutipan langsung, parafrase, dan kesimpulan sendiri",
     "Sertakan tanggal. Tanpa tanggal, perbedaan karena waktu bisa disangka kontradiksi, misalnya 10% di 2023 dan 15% di 2024 mungkin pertumbuhan, bukan pertentangan",
     "Saat merangkum banyak sumber, kaitan klaim dan sumber mudah hilang, jadi simpan sebagai data terstruktur"
    ]
   },
   {
    "h": "Saat sumber bertentangan",
    "def": "Kalau dua sumber memberi nilai berbeda, **jangan diam-diam memilih salah satu**.",
    "pts": [
     "Tampilkan kedua nilai, masing-masing dengan sumber, tanggal, dan metodologinya",
     "Tandai konfliknya, misalnya `conflict_detected: true`, beserta kemungkinan penyebabnya",
     "Biarkan koordinator atau manusia yang memutuskan"
    ]
   }
  ],
  "trap": "Saat sumber bertentangan, diam-diam memilih satu nilai (misalnya yang terbaru atau yang lebih besar). Yang benar: tampilkan kedua nilai dengan atribusinya masing-masing. Jebakan kedua: laporan \"tidak ditemukan masalah\" tanpa keterangan cakupan.",
  "exIntro": "Contoh pertama menambahkan coverage ke laporan audit. Contoh kedua menangani dua sumber yang bertentangan.",
  "examples": [
   {
    "title": "Audit 4 file, 1 dilewati",
    "ctx": "Agent audit keamanan memeriksa 4 file. File `legacy_crypto.py` terlalu besar untuk satu kali baca sehingga dilewati. Laporan awalnya hanya: \"Tidak ditemukan celah keamanan.\"",
    "steps": [
     {
      "h": "Kenali risikonya",
      "t": "Pembaca akan mengira keempat file aman, padahal file yang paling berisiko justru belum diperiksa."
     },
     {
      "h": "Tambahkan coverage annotation",
      "t": "Daftar file yang direview, file yang dilewati beserta alasannya, dan cakupan \"3 dari 4 file\"."
     },
     {
      "h": "Rencanakan tindak lanjut",
      "t": "Alasan \"terlalu besar untuk satu kali baca, dijadwalkan untuk pemeriksaan terfokus\" memberi tahu tim apa yang masih harus dilakukan."
     }
    ],
    "code": "{\n  \"reviewed\": [\"auth.py\", \"sessions.py\", \"tokens.py\"],\n  \"skipped\": [\n    { \"file\": \"legacy_crypto.py\", \"reason\": \"terlalu besar untuk satu kali baca; dijadwalkan untuk pemeriksaan terfokus\" }\n  ],\n  \"coverage\": \"3 dari 4 file\"\n}"
   },
   {
    "title": "Dua angka yang berbeda",
    "ctx": "Subagent riset menemukan dua sumber tentang porsi musik buatan AI di platform streaming. Laporan industri A (Maret 2024, klasifikasi otomatis) menyebut 12%, sedangkan survei asosiasi B (Juli 2024, survei 500 label) menyebut 8%.",
    "steps": [
     {
      "h": "Jangan pilih diam-diam",
      "t": "Memilih 12% karena \"lebih baru\" atau \"lebih besar\" menyembunyikan ketidakpastian dari pembaca."
     },
     {
      "h": "Tampilkan keduanya",
      "t": "Setiap nilai dengan sumber, tanggal, dan metodologinya, ditambah `conflict_detected: true`."
     },
     {
      "h": "Beri kemungkinan penjelasan",
      "t": "\"Perbedaan metodologi (klasifikasi otomatis vs survei) dan periode waktu.\" Koordinator atau pembaca kini bisa menilai sendiri."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Laporan audit hanya berkata \"Tidak ditemukan masalah\", padahal satu dari empat file dilewati. Apa masalahnya?",
    "opts": [
     {
      "t": "Laporannya terlalu pendek",
      "ok": false,
      "why": "Salah. Masalahnya bukan panjang laporan."
     },
     {
      "t": "File yang dilewati pasti aman",
      "ok": false,
      "why": "Salah. File itu belum diperiksa sama sekali."
     },
     {
      "t": "Tanpa coverage annotation, pembaca mengira semua file sudah diperiksa",
      "ok": true,
      "why": "Benar. Laporan harus menyebut apa yang dilewati dan alasannya."
     },
     {
      "t": "Audit harus selalu dibatalkan kalau ada file yang dilewati, karena hasil parsial tidak bisa dipercaya sama sekali",
      "ok": false,
      "why": "Salah. Hasil parsial tetap berharga, asal cakupannya jelas."
     }
    ]
   },
   {
    "q": "Dua sumber memberi angka berbeda untuk data yang sama. Apa tindakan yang tepat?",
    "opts": [
     {
      "t": "Memilih angka yang terbaru",
      "ok": false,
      "why": "Salah. Ini memilih diam-diam dan menyembunyikan konflik."
     },
     {
      "t": "Memilih angka yang lebih besar",
      "ok": false,
      "why": "Salah. Ini juga memilih diam-diam."
     },
     {
      "t": "Merata-ratakan kedua angka, lalu menyebut kedua sumbernya sebagai rujukan",
      "ok": false,
      "why": "Salah. Rata-rata menghasilkan angka yang tidak berasal dari sumber mana pun."
     },
     {
      "t": "Menampilkan kedua angka dengan sumber, tanggal, dan metodologinya, plus tanda konflik",
      "ok": true,
      "why": "Benar. Biarkan koordinator atau manusia yang memutuskan."
     }
    ]
   },
   {
    "q": "Kenapa tanggal penting dalam provenance?",
    "opts": [
     {
      "t": "Karena tanpa tanggal, perbedaan karena waktu bisa disangka kontradiksi",
      "ok": true,
      "why": "Benar. 10% di 2023 dan 15% di 2024 mungkin pertumbuhan, bukan pertentangan."
     },
     {
      "t": "Karena sumber tanpa tanggal tidak boleh dipakai sama sekali di laporan riset yang resmi",
      "ok": false,
      "why": "Salah. Tidak ada aturan seperti itu, tapi tanggal sangat membantu."
     },
     {
      "t": "Karena API mewajibkan tanggal di setiap klaim yang dikutip dari sumber luar",
      "ok": false,
      "why": "Salah. Ini praktik desain, bukan aturan API."
     },
     {
      "t": "Supaya laporan terlihat lebih resmi",
      "ok": false,
      "why": "Salah. Tujuannya interpretasi yang benar."
     }
    ]
   },
   {
    "q": "Apa isi coverage annotation yang baik?",
    "opts": [
     {
      "t": "Jumlah token yang dipakai",
      "ok": false,
      "why": "Salah. Ini bukan informasi cakupan."
     },
     {
      "t": "Yang sudah direview, yang dilewati beserta alasannya, dan cakupannya",
      "ok": true,
      "why": "Benar. Pembaca tahu persis seberapa lengkap pemeriksaannya."
     },
     {
      "t": "Hanya daftar masalah yang ditemukan",
      "ok": false,
      "why": "Salah. Tanpa cakupan, \"tidak ada masalah\" jadi menyesatkan."
     },
     {
      "t": "Nama model yang dipakai",
      "ok": false,
      "why": "Salah. Ini bukan informasi cakupan."
     }
    ]
   },
   {
    "q": "Mana klaim dengan provenance yang baik?",
    "opts": [
     {
      "t": "\"Pasar ini bernilai $3,2 miliar.\"",
      "ok": false,
      "why": "Salah. Tidak ada sumber maupun tanggal."
     },
     {
      "t": "\"Banyak orang bilang pasar ini besar.\"",
      "ok": false,
      "why": "Salah. Tidak spesifik dan tidak ada sumbernya."
     },
     {
      "t": "\"Pasar ini bernilai $3,2 miliar, menurut riset terbaru dari sejumlah lembaga analis pasar yang terpercaya.\"",
      "ok": false,
      "why": "Salah. \"Sejumlah lembaga\" tidak bisa dilacak: tidak ada nama sumber, tanggal, atau URL."
     },
     {
      "t": "\"Pasar ini bernilai $3,2 miliar (Laporan Pasar Musik AI, terbit 15 Juni 2024, URL: ...).\"",
      "ok": true,
      "why": "Benar. Klaimnya bisa dilacak ke sumber dan tanggalnya."
     }
    ]
   }
  ],
  "keep": "Dua pertanyaan untuk setiap laporan agent: \"Seberapa banyak yang benar-benar diperiksa?\" dan \"Dari mana klaim ini berasal?\" Berikutnya, topik Stratified sampling membahas kenapa angka akurasi rata-rata bisa menyesatkan.",
  "related": [
   "d5-4",
   "d1-3"
  ],
  "file": "topik/d5/06-coverage-provenance.md"
 },
 "d5-6": {
  "why": "Sistem ekstraksi data melaporkan akurasi 97%. Kedengarannya bagus. Tapi kalau 90% dokumennya mudah dan 10% sisanya jenis yang sulit, akurasi 97% bisa menyembunyikan kegagalan besar pada jenis yang sulit itu. **Stratified sampling** adalah cara memeriksa kualitas per kelompok, bukan hanya rata-rata keseluruhan. Ujian menyajikan angka akurasi yang tinggi lalu bertanya apa yang kurang, dan jawabannya hampir selalu tentang membuka rata-rata itu.",
  "concepts": [
   {
    "h": "Rata-rata bisa menyembunyikan kegagalan",
    "def": "Akurasi agregat dihitung dari semua dokumen sekaligus. Jenis dokumen yang jarang hanya berpengaruh kecil pada angka itu.",
    "pts": [
     "Akurasi 97% secara keseluruhan bisa menyembunyikan 40% error pada satu jenis dokumen tertentu",
     "Jenis yang jarang sering justru yang paling sulit, misalnya formulir lama atau dokumen hasil scan",
     "\"Akurasi 97% membuktikan sistemnya bekerja\" adalah kesimpulan yang terlalu cepat"
    ]
   },
   {
    "h": "Sampel per strata",
    "def": "**Strata** adalah kelompok dalam data, misalnya per jenis dokumen atau per field. Stratified sampling mengambil sampel dari setiap kelompok, bukan acak dari keseluruhan.",
    "pts": [
     "Ukur akurasi per jenis dokumen **dan** per field",
     "Pasang ambang per strata, misalnya \"minimal 95% untuk setiap jenis dokumen\"",
     "Tetap audit sampel secara berkala, bahkan untuk ekstraksi yang skor kepercayaan dirinya tinggi"
    ]
   },
   {
    "h": "Arahkan yang meragukan ke manusia",
    "def": "Ekstraksi yang meragukan tidak diterima begitu saja.",
    "pts": [
     "Skor kepercayaan diri per field bisa dipakai, asal ambangnya **dikalibrasi** dengan set data validasi yang sudah diberi label benar",
     "Skor tinggi dan akurasi stabil → diproses otomatis",
     "Skor rendah atau sumber ambigu → review manusia"
    ]
   }
  ],
  "trap": "\"Akurasi 97% membuktikan sistemnya bekerja, jadi review manusia bisa dihentikan.\" Rata-rata bisa menyembunyikan kegagalan total pada jenis dokumen yang jarang. Jawaban yang benar adalah sampling per jenis dokumen dan per field, dengan ambang per strata.",
  "exIntro": "Contoh pertama membuka angka akurasi yang tampak bagus. Contoh kedua merancang alur review untuk sistem ekstraksi.",
  "examples": [
   {
    "title": "Akurasi 97% yang menyesatkan",
    "ctx": "Sistem ekstraksi faktur melaporkan akurasi 97% dari 10.000 dokumen. Manajer ingin menghentikan review manual.",
    "steps": [
     {
      "h": "Pecah per jenis dokumen",
      "t": "Faktur digital (9.000 dokumen) akurasinya 99%. Faktur hasil scan tulisan tangan (1.000 dokumen) akurasinya hanya sekitar 79%."
     },
     {
      "h": "Pecah per field",
      "t": "Di faktur hasil scan, field `total` paling sering salah. Field ini juga yang paling berdampak pada keuangan."
     },
     {
      "h": "Ambil keputusan per strata",
      "t": "Faktur digital boleh diproses otomatis dengan audit sampel berkala. Faktur hasil scan tetap masuk review manusia sampai akurasinya melewati ambang."
     }
    ]
   },
   {
    "title": "Alur review untuk sistem ekstraksi kontrak",
    "ctx": "Tim membangun ekstraksi kontrak dan ingin tahu kapan hasilnya boleh dipercaya tanpa review.",
    "steps": [
     {
      "h": "Kalibrasi ambang",
      "t": "Gunakan set kontrak yang sudah diberi label benar untuk menentukan skor kepercayaan diri berapa yang benar-benar sesuai dengan akurasi tinggi, per field."
     },
     {
      "h": "Arahkan berdasarkan ambang",
      "t": "Field di atas ambang diproses otomatis. Field di bawah ambang, atau yang sumbernya ambigu, masuk antrean review manusia."
     },
     {
      "h": "Audit sampel per strata",
      "t": "Setiap minggu, ambil sampel acak dari setiap jenis kontrak, termasuk yang skornya tinggi, untuk memastikan akurasinya tidak diam-diam turun."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Sistem melaporkan akurasi keseluruhan 97%. Apa risikonya kalau hanya melihat angka itu?",
    "opts": [
     {
      "t": "Tidak ada risiko, karena 97% sudah sangat baik dan melebihi target akurasi yang umum dipakai",
      "ok": false,
      "why": "Salah. Ini jebakan klasik."
     },
     {
      "t": "Kegagalan besar pada jenis dokumen yang jarang bisa tersembunyi di balik rata-rata",
      "ok": true,
      "why": "Benar. Jenis yang jarang hanya berpengaruh kecil pada angka keseluruhan."
     },
     {
      "t": "Angka 97% pasti salah hitung",
      "ok": false,
      "why": "Salah. Angkanya bisa benar, tapi tidak lengkap."
     },
     {
      "t": "Sistem pasti terlalu lambat",
      "ok": false,
      "why": "Salah. Akurasi tidak berhubungan dengan kecepatan."
     }
    ]
   },
   {
    "q": "Apa yang dimaksud dengan stratified sampling dalam konteks ini?",
    "opts": [
     {
      "t": "Mengambil sampel acak yang lebih besar dari seluruh dokumen sekaligus, misalnya 5.000 dokumen",
      "ok": false,
      "why": "Salah. Cara ini bisa melewatkan jenis dokumen yang jarang."
     },
     {
      "t": "Hanya memeriksa dokumen yang paling baru, karena paling mewakili kondisi saat ini",
      "ok": false,
      "why": "Salah. Ini bukan pengelompokan per strata."
     },
     {
      "t": "Memeriksa semua dokumen satu per satu",
      "ok": false,
      "why": "Salah. Ini bukan sampling."
     },
     {
      "t": "Mengambil sampel per kelompok, misalnya per jenis dokumen dan per field",
      "ok": true,
      "why": "Benar. Setiap kelompok diukur sendiri."
     }
    ]
   },
   {
    "q": "Faktur digital akurasinya 99%, faktur hasil scan 79%. Keputusan apa yang tepat?",
    "opts": [
     {
      "t": "Faktur digital diproses otomatis dengan audit berkala, faktur scan tetap masuk review manusia",
      "ok": true,
      "why": "Benar. Keputusan diambil per strata."
     },
     {
      "t": "Semua faktur diproses otomatis, karena akurasi rata-ratanya sudah tinggi",
      "ok": false,
      "why": "Salah. Kegagalan di faktur scan jadi lolos."
     },
     {
      "t": "Semua faktur masuk review manusia",
      "ok": false,
      "why": "Salah. Faktur digital yang akurat tidak perlu direview semuanya."
     },
     {
      "t": "Faktur scan dihapus dari sistem",
      "ok": false,
      "why": "Salah. Faktur itu tetap harus diproses."
     }
    ]
   },
   {
    "q": "Bagaimana skor kepercayaan diri per field sebaiknya dipakai?",
    "opts": [
     {
      "t": "Langsung dipercaya apa adanya",
      "ok": false,
      "why": "Salah. Skor yang tidak dikalibrasi bisa menyesatkan."
     },
     {
      "t": "Diabaikan sama sekali",
      "ok": false,
      "why": "Salah. Skor tetap berguna kalau ambangnya dikalibrasi."
     },
     {
      "t": "Dengan ambang yang dikalibrasi memakai set validasi berlabel, untuk mengarahkan ke otomatis atau review manusia",
      "ok": true,
      "why": "Benar. Kalibrasi membuat skornya bisa dipercaya."
     },
     {
      "t": "Hanya untuk dokumen dengan akurasi rendah, sedangkan dokumen lain langsung diproses otomatis tanpa memakai skor itu",
      "ok": false,
      "why": "Salah. Ambang berlaku untuk semua dokumen."
     }
    ]
   },
   {
    "q": "Kenapa ekstraksi dengan skor kepercayaan diri tinggi tetap perlu diaudit secara berkala?",
    "opts": [
     {
      "t": "Karena skor kepercayaan diri yang tinggi justru menandakan model sedang mengarang, jadi semuanya harus dicek",
      "ok": false,
      "why": "Salah. Skor tinggi tidak selalu salah."
     },
     {
      "t": "Karena API mewajibkannya",
      "ok": false,
      "why": "Salah. Ini praktik kualitas, bukan aturan API."
     },
     {
      "t": "Supaya biaya review lebih besar",
      "ok": false,
      "why": "Salah. Tujuannya bukan menambah biaya."
     },
     {
      "t": "Untuk memastikan akurasinya tidak diam-diam turun, karena model bisa yakin tapi salah",
      "ok": true,
      "why": "Benar. Audit berkala menangkap penurunan yang tidak terlihat dari skor."
     }
    ]
   }
  ],
  "keep": "Setiap kali melihat angka akurasi tunggal, tanyakan: \"Berapa akurasinya untuk jenis yang paling sulit?\" Tahap terakhir adalah skenario ujian, yang menggabungkan semua yang sudah kamu pelajari.",
  "related": [
   "d4-4",
   "d5-3"
  ],
  "file": "topik/d5/07-stratified-sampling.md"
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
      "t": "Menyimpan riwayat percakapan di server, sehingga request berikutnya tidak perlu mengirimnya lagi",
      "ok": false,
      "why": "Salah. Riwayat ada di `messages`, dan aplikasimu yang harus mengirimnya ulang setiap kali."
     },
     {
      "t": "Memberi instruksi umum (peran, aturan, gaya) untuk seluruh percakapan",
      "ok": true,
      "why": "Benar. System prompt berlaku untuk semua giliran dalam percakapan itu."
     },
     {
      "t": "Membatasi panjang jawaban Claude agar tidak melebihi jumlah token tertentu",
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
      "t": "Claude menjawab dengan tepat karena masih ingat ringkasan dari request sebelumnya",
      "ok": false,
      "why": "Salah. API bersifat stateless, jadi Claude tidak menyimpan apa pun di antara request."
     },
     {
      "t": "API menolak request karena tidak ada riwayat",
      "ok": false,
      "why": "Salah. Request-nya tetap valid. Masalahnya, Claude tidak punya konteks."
     },
     {
      "t": "Claude otomatis mengambil riwayat percakapan yang tersimpan di server Anthropic",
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
      "t": "Request melebihi kuota token harian milik akun",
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
      "t": "Kode aplikasimu, setelah Claude memintanya lewat `tool_use`",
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
      "t": "Dari urutan pesan saja: hasil pertama untuk tool pertama, dan seterusnya",
      "ok": false,
      "why": "Salah. Satu respons bisa berisi beberapa `tool_use`, jadi urutan saja tidak cukup."
     },
     {
      "t": "Dari `tool_use_id` yang sama dengan `id` blok `tool_use`",
      "ok": true,
      "why": "Benar. Id inilah yang menghubungkan hasil dengan permintaannya."
     },
     {
      "t": "Dari nama tool yang ditulis di dalam blok `tool_result` sebagai penanda",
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
      "t": "Pesan `assistant` buatan yang mengatakan refund berhasil, supaya percakapan tetap lancar",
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
      "t": "Agent memakai model yang lebih besar dan lebih pintar, sehingga bisa mengerjakan tugas yang lebih rumit",
      "ok": false,
      "why": "Salah. Yang berbeda adalah bentuk sistemnya, bukan modelnya."
     },
     {
      "t": "Agent selalu terdiri dari beberapa subagent yang bekerja bersama, sedangkan chatbot hanya satu model",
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
      "t": "Saat langkahnya selalu sama untuk setiap input yang masuk",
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
      "t": "Agent dengan tool `get_store_hours` yang membaca jadwal toko dari database",
      "ok": false,
      "why": "Salah. Informasinya statis, jadi tool dan loop hanya menambah biaya dan risiko."
     },
     {
      "t": "Sistem multi-agent",
      "ok": false,
      "why": "Salah. Ini jauh berlebihan untuk menjawab pertanyaan sederhana."
     },
     {
      "t": "Workflow tetap tiga tahap: klasifikasi pertanyaan, cari jawaban, lalu format",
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
      "t": "Kodemu, yang menjalankan loop-nya",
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
      "t": "Karena refund selalu butuh beberapa model sekaligus, satu untuk memeriksa dan satu untuk memproses",
      "ok": false,
      "why": "Salah. Satu model dengan tool yang tepat sudah cukup."
     },
     {
      "t": "Karena chatbot tidak bisa menulis jawaban yang sopan dan empatik kepada pelanggan yang sedang kesal",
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
 },
 "sc-0": {
  "why": "Setiap sesi ujian menampilkan 4 dari 6 skenario yang dipilih acak, jadi kamu harus siap untuk keenamnya. Skenario ini menggabungkan banyak topik yang sudah kamu pelajari: agentic loop, desain tool, gerbang terprogram, error terstruktur, dan eskalasi. Soal-soalnya jarang menanyakan definisi. Biasanya soal menggambarkan situasi di sistem support, lalu meminta kamu memilih keputusan arsitektur yang paling tepat.",
  "concepts": [
   {
    "h": "Sistemnya",
    "def": "Sebuah agent berbasis Agent SDK menangani retur, sengketa tagihan, dan masalah akun pelanggan lewat tool MCP kustom.",
    "pts": [
     "Tool utamanya: `get_customer`, `lookup_order`, `process_refund`, dan `escalate_to_human`",
     "Target: 80% lebih kasus selesai di kontak pertama, tanpa manusia",
     "Domain utama yang diuji: Domain 1 (arsitektur agentic), Domain 2 (desain tool & MCP), dan Domain 5 (konteks & keandalan)"
    ]
   },
   {
    "h": "Cara berpikir untuk skenario ini",
    "def": "Kebanyakan soal di skenario ini bisa dijawab dengan beberapa pertanyaan penguji.",
    "pts": [
     "Apakah aturan ini **wajib**? Kalau ya, gerbang di kode, bukan instruksi di prompt",
     "Apakah kasusnya **ambigu**, atau hanya rumit? Ambigu ke manusia, rumit diselesaikan agent",
     "Apakah tool melaporkan kegagalan dengan **jujur dan terstruktur**?",
     "Apakah handoff ke manusia **lengkap** tanpa harus membaca seluruh percakapan?"
    ]
   }
  ],
  "trap": "Yang biasanya diuji: aturan eskalasi (ambiguitas ya, sentimen dan skor kepercayaan diri tidak), gerbang terprogram sebelum refund, error tool yang terstruktur (gagal akses bukan hasil kosong), dan handoff yang terstruktur.",
  "exIntro": "Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.",
  "examples": [
   {
    "title": "Aturan refund di atas $500",
    "ctx": "Soal: Agent support harus menyerahkan ke manusia setiap refund di atas $500. Di mana aturan ini sebaiknya ditempatkan? A) Di gerbang kode yang memeriksa nominal sebelum tool refund berjalan. B) Di system prompt: \"Selalu eskalasi refund di atas $500\". C) Di contoh few-shot yang menunjukkan refund $600 dieskalasi. D) Di deskripsi tool refund, di samping parameternya.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Kata \"setiap\" menandakan aturan wajib, dan akibatnya finansial. Ini soal penegakan, bukan panduan."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "B dan C probabilistik, jadi biasanya diikuti tapi tidak dijamin. D membantu pemilihan tool, tapi tidak bisa menegakkan batas nominal."
     },
     {
      "h": "Pilih jawaban",
      "t": "A. Aturan wajib ditegakkan oleh mekanisme di kode, sama seperti hook PreToolUse yang memblokir `process_refund` di atas $500."
     }
    ]
   },
   {
    "title": "Pelanggan yang marah",
    "ctx": "Soal: Pelanggan menulis \"Ini keterlaluan! Paket saya datang rusak!\" Pesanannya jelas masuk kebijakan penggantian barang rusak. Agent mendeteksi sentimen sangat negatif. Apa tindakan yang tepat? A) Langsung eskalasi ke manusia karena sentimennya negatif. B) Akui kekesalannya, lalu tawarkan penggantian atau refund sesuai kebijakan. C) Minta Claude menilai keyakinannya dari 1–10, lalu eskalasi kalau di bawah 7. D) Minta pelanggan menghubungi lagi saat lebih tenang.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Kasusnya jelas masuk kebijakan. Tidak ada ambiguitas, hanya emosi."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A menjadikan sentimen sebagai pemicu, padahal sentimen bukan pemicu eskalasi. C memakai skor kepercayaan diri yang tidak terkalibrasi. D tidak menyelesaikan apa pun."
     },
     {
      "h": "Pilih jawaban",
      "t": "B. Eskalasi baru dilakukan kalau pelanggan menegaskan ingin bicara dengan manusia."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "`get_customer` gagal karena kredensial database kedaluwarsa. Apa yang sebaiknya dikembalikan tool itu?",
    "opts": [
     {
      "t": "Daftar kosong, supaya agent tetap berjalan",
      "ok": false,
      "why": "Salah. Agent akan menyimpulkan pelanggan tidak ada."
     },
     {
      "t": "Pesan \"gagal\" tanpa keterangan",
      "ok": false,
      "why": "Salah. Agent tidak tahu kenapa gagal atau apa yang harus dilakukan."
     },
     {
      "t": "Error terstruktur dengan `is_error: true`, jenis error izin, `isRetryable: false`, dan pesan yang jelas",
      "ok": true,
      "why": "Benar. Agent bisa menjawab jujur atau mengeskalasi."
     },
     {
      "t": "Data pelanggan contoh yang aman, supaya percakapan tidak terganggu dan agent tetap bisa melanjutkan tugasnya",
      "ok": false,
      "why": "Salah. Ini memalsukan data."
     }
    ]
   },
   {
    "q": "`process_refund` tidak boleh berjalan sebelum identitas pelanggan diverifikasi. Bagaimana menegakkannya?",
    "opts": [
     {
      "t": "Gerbang prasyarat yang memblokir `process_refund` sampai `get_customer` mengembalikan ID yang terverifikasi",
      "ok": true,
      "why": "Benar. Urutan wajib ditegakkan oleh kode."
     },
     {
      "t": "Contoh few-shot yang menunjukkan verifikasi dilakukan lebih dulu",
      "ok": false,
      "why": "Salah. Contoh tidak menjamin urutan."
     },
     {
      "t": "Instruksi tegas di system prompt untuk selalu memverifikasi identitas pelanggan sebelum memanggil `process_refund`",
      "ok": false,
      "why": "Salah. Instruksi bersifat probabilistik."
     },
     {
      "t": "Memberi nama tool `process_refund_after_verify`",
      "ok": false,
      "why": "Salah. Nama tidak menegakkan apa pun."
     }
    ]
   },
   {
    "q": "Pelanggan meminta diskon karena kompetitor menjual 30% lebih murah, padahal kebijakan hanya mengatur penyesuaian harga di toko sendiri. Apa tindakan agent?",
    "opts": [
     {
      "t": "Memberi diskon 30% sebagai kompromi, supaya pelanggan tetap senang dan tidak perlu dieskalasi",
      "ok": false,
      "why": "Salah. Agent mengambil keputusan di luar kebijakan."
     },
     {
      "t": "Menolak dengan tegas tanpa penjelasan",
      "ok": false,
      "why": "Salah. Kebijakannya tidak menyatakan larangan, hanya tidak mencakup kasus ini."
     },
     {
      "t": "Menanyakan skor keyakinan Claude",
      "ok": false,
      "why": "Salah. Skor itu tidak terkalibrasi."
     },
     {
      "t": "Eskalasi ke manusia, karena kebijakan tidak mencakup permintaan ini",
      "ok": true,
      "why": "Benar. Celah kebijakan adalah ambiguitas, dan ambiguitas tugas manusia."
     }
    ]
   },
   {
    "q": "Saat eskalasi, apa yang paling penting dari handoff ke manusia?",
    "opts": [
     {
      "t": "Menyalin seluruh transkrip percakapan apa adanya, supaya agent manusia bisa membaca semua detail kasusnya sendiri",
      "ok": false,
      "why": "Salah. Manusia butuh ringkasan yang bisa langsung dipakai."
     },
     {
      "t": "Hanya menulis \"tolong bantu pelanggan ini\"",
      "ok": false,
      "why": "Salah. Tidak ada informasi untuk mengambil keputusan."
     },
     {
      "t": "Ringkasan terstruktur: alasan, ringkasan kasus, apa yang sudah dicoba, dan pertanyaan yang menghambat",
      "ok": true,
      "why": "Benar. Manusia bisa memutuskan tanpa membaca seluruh percakapan."
     },
     {
      "t": "Skor sentimen pelanggan saja",
      "ok": false,
      "why": "Salah. Sentimen saja tidak cukup untuk mengambil keputusan."
     }
    ]
   },
   {
    "q": "Agent kadang lupa bahwa permintaan sudah melewati batas 30 hari, karena fakta itu terkubur di riwayat yang panjang. Apa perbaikannya?",
    "opts": [
     {
      "t": "Memakai model dengan context window lebih besar supaya semua fakta tetap muat",
      "ok": false,
      "why": "Salah. Masalahnya perhatian, bukan kapasitas."
     },
     {
      "t": "Mengulang fakta-fakta itu di setiap pesan pelanggan, supaya selalu berada di bagian akhir konteks",
      "ok": false,
      "why": "Salah. Kamu tidak mengendalikan pesan pelanggan."
     },
     {
      "t": "Menaikkan `max_tokens`",
      "ok": false,
      "why": "Salah. Ini membatasi panjang jawaban, bukan perhatian."
     },
     {
      "t": "Blok `CASE FACTS` di bagian atas prompt yang memuat fakta-fakta kunci",
      "ok": true,
      "why": "Benar. Fakta penting berada di posisi yang paling diperhatikan."
     }
    ]
   }
  ],
  "keep": "Kalau ada soal yang salah, kembali ke topiknya: Gerbang terprogram, Error terstruktur, Eskalasi ke manusia, atau Lost-in-the-middle. Skenario berikutnya adalah Code Generation.",
  "related": [
   "d5-3",
   "d1-9"
  ],
  "file": "topik/sc/01-customer-support.md"
 },
 "sc-1": {
  "why": "Skenario ini menguji Claude Code dari sisi konfigurasi tim: di mana aturan ditaruh, kapan merencanakan dulu, dan cara mengelola sesi panjang. Banyak soalnya berupa \"aturan X tidak diikuti, kenapa?\" atau \"di mana sebaiknya Y ditaruh?\". Jawabannya hampir selalu bergantung pada lingkup (tim atau pribadi) dan sifat aturannya (panduan atau jaminan).",
  "concepts": [
   {
    "h": "Sistemnya",
    "def": "Sebuah tim memakai Claude Code untuk membuat kode, refactor, debug, dan dokumentasi, dengan slash command kustom dan konfigurasi CLAUDE.md.",
    "pts": [
     "Konfigurasi tim ada di repository: CLAUDE.md project, `.claude/rules/`, `.claude/skills/`, dan `.claude/settings.json`",
     "Konfigurasi pribadi ada di folder home atau `CLAUDE.local.md`",
     "Domain utama yang diuji: Domain 3 (Claude Code) dan Domain 5 (konteks & keandalan)"
    ]
   },
   {
    "h": "Cara berpikir untuk skenario ini",
    "def": "Tiga pertanyaan penguji untuk kebanyakan soal di skenario ini.",
    "pts": [
     "**Siapa yang butuh?** Tim berarti file project yang di-commit. Pribadi berarti folder home atau `CLAUDE.local.md`",
     "**Panduan atau jaminan?** Panduan di CLAUDE.md atau rules. Jaminan dengan hook",
     "**Seberapa mahal kalau salah arah?** Mahal atau ambigu berarti Plan Mode dulu. Kecil dan jelas berarti eksekusi langsung"
    ]
   }
  ],
  "trap": "Yang biasanya diuji: hirarki CLAUDE.md (standar tim di file pribadi), rules per path untuk file yang tersebar, skills dengan `context: fork` dan `allowed-tools`, Plan Mode vs eksekusi langsung, serta `--resume` vs `fork_session`.",
  "exIntro": "Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.",
  "examples": [
   {
    "title": "URL sandbox di CLAUDE.md",
    "ctx": "Soal: Seorang developer menaruh URL sandbox pribadinya di CLAUDE.md project yang di-commit \"supaya Claude ingat\". Rekan setimnya mengeluh. Di mana isi itu seharusnya? A) CLAUDE.md di subfolder project, dekat kode terkait. B) `CLAUDE.local.md` di root project, dimasukkan ke `.gitignore`. C) Diketik di awal setiap sesi. D) `@import` dari CLAUDE.md project ke folder home developer itu.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Isinya pribadi dan hanya untuk project ini."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A tetap ikut ke tim. C tidak bertahan antar sesi. D memasukkan path ke folder home satu orang ke file bersama, sehingga rusak untuk orang lain."
     },
     {
      "h": "Pilih jawaban",
      "t": "B. `CLAUDE.local.md` dimuat bersama CLAUDE.md project, tapi tidak di-commit."
     }
    ]
   },
   {
    "title": "Migrasi framework di codebase asing",
    "ctx": "Soal: Developer baru diminta memigrasikan sistem routing di codebase yang belum pernah ia lihat. Perubahannya kemungkinan menyentuh 30 lebih file, dan ada dua pendekatan yang sama-sama masuk akal. Apa langkah pertama yang tepat? A) Eksekusi langsung, mulai dari file routing utama. B) Plan Mode untuk menyelidiki dan menyusun rencana, lalu eksekusi setelah disetujui. C) Minta Claude menulis ulang semua file sekaligus. D) `--resume` sesi developer sebelumnya.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Codebase asing, banyak file, dan lebih dari satu pendekatan. Ketiganya ciri tugas untuk Plan Mode."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A dan C berisiko salah arah di puluhan file. D tidak relevan, karena sesi orang lain belum tentu ada dan hasil tool-nya bisa sudah basi."
     },
     {
      "h": "Pilih jawaban",
      "t": "B. Selidiki dan rencanakan dulu, setujui, lalu jalankan."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Konvensi file test berlaku untuk file `*.test.ts` yang tersebar di 40 folder. Di mana sebaiknya ditulis?",
    "opts": [
     {
      "t": "CLAUDE.md di setiap folder yang punya file test, berisi konvensi testing yang sama",
      "ok": false,
      "why": "Salah. 40 salinan sulit dirawat dan mudah tidak seragam."
     },
     {
      "t": "`.claude/rules/testing.md` dengan `paths: [\"**/*.test.ts\"]`",
      "ok": true,
      "why": "Benar. Satu pola glob mencakup semua file test, dan aturannya hanya dimuat saat relevan."
     },
     {
      "t": "`~/.claude/CLAUDE.md`",
      "ok": false,
      "why": "Salah. Tidak sampai ke rekan setim."
     },
     {
      "t": "CLAUDE.md root",
      "ok": false,
      "why": "Salah. Aturannya jadi selalu dimuat, bahkan saat tidak mengedit test."
     }
    ]
   },
   {
    "q": "Tim ingin test selalu dijalankan sebelum commit, untuk semua developer. Mana yang memberi jaminan?",
    "opts": [
     {
      "t": "Instruksi di CLAUDE.md project",
      "ok": false,
      "why": "Salah. Lingkupnya benar, tapi instruksi bersifat probabilistik."
     },
     {
      "t": "Catatan di README",
      "ok": false,
      "why": "Salah. README tidak berfungsi sebagai penegakan."
     },
     {
      "t": "Hook PreToolUse di `.claude/settings.json` project, pada Bash dengan `if` untuk `git commit`",
      "ok": true,
      "why": "Benar. Hook adalah mekanisme, dan lokasinya berlaku untuk seluruh tim."
     },
     {
      "t": "Hook PreToolUse di `~/.claude/settings.json` milik setiap developer, pada Bash dengan `if` untuk `git commit`",
      "ok": false,
      "why": "Salah. Bergantung pada setiap orang memasangnya sendiri."
     }
    ]
   },
   {
    "q": "Developer ingin membandingkan dua pendekatan refactor dari titik investigasi yang sama tanpa saling memengaruhi. Apa yang dipakai?",
    "opts": [
     {
      "t": "`--resume` dua kali",
      "ok": false,
      "why": "Salah. Keduanya melanjutkan sesi yang sama."
     },
     {
      "t": "`/compact`",
      "ok": false,
      "why": "Salah. Ini meringkas riwayat, bukan mencabangkan."
     },
     {
      "t": "Dua sesi baru tanpa konteks, masing-masing mulai investigasi dari nol",
      "ok": false,
      "why": "Salah. Hasil investigasi yang sudah ada jadi hilang."
     },
     {
      "t": "`fork_session` dari titik investigasi itu",
      "ok": true,
      "why": "Benar. Kedua cabang mewarisi konteks yang sama, lalu berjalan terpisah."
     }
    ]
   },
   {
    "q": "Skill `/review` menghasilkan ratusan baris output yang memenuhi percakapan utama. Apa perbaikannya?",
    "opts": [
     {
      "t": "Menambahkan `context: fork` di frontmatter skill review",
      "ok": true,
      "why": "Benar. Skill berjalan di subagent, dan hanya ringkasannya yang kembali."
     },
     {
      "t": "Menambahkan `argument-hint`",
      "ok": false,
      "why": "Salah. Ini hanya petunjuk argumen."
     },
     {
      "t": "Menjalankan `/compact` setiap kali selesai review",
      "ok": false,
      "why": "Salah. Ini mengatasi gejala, bukan sumbernya."
     },
     {
      "t": "Memindahkan skill ke `~/.claude/skills/`",
      "ok": false,
      "why": "Salah. Lokasi tidak mengubah besar output."
     }
    ]
   },
   {
    "q": "Setelah `/compact`, Claude kembali memakai npm padahal sebelumnya diminta lewat chat untuk memakai pnpm. Apa perbaikannya?",
    "opts": [
     {
      "t": "Mengetik ulang instruksi setiap kali selesai `/compact`",
      "ok": false,
      "why": "Salah. Melelahkan, dan masalahnya terulang."
     },
     {
      "t": "Menulis \"gunakan pnpm\" di CLAUDE.md project",
      "ok": true,
      "why": "Benar. CLAUDE.md dibaca ulang setelah `/compact`."
     },
     {
      "t": "Tidak pernah menjalankan `/compact`",
      "ok": false,
      "why": "Salah. Konteksnya akan terus membengkak."
     },
     {
      "t": "Menambahkannya ke `.mcp.json`",
      "ok": false,
      "why": "Salah. File itu untuk server MCP."
     }
    ]
   }
  ],
  "keep": "Kalau ada soal yang salah, kembali ke topik Hirarki CLAUDE.md, .claude/rules/ per path, Hooks, atau Plan Mode vs langsung. Skenario berikutnya adalah Multi-Agent Research.",
  "related": [
   "d3-0",
   "d3-5"
  ],
  "file": "topik/sc/02-code-generation.md"
 },
 "sc-2": {
  "why": "Skenario ini adalah tempat utama soal-soal arsitektur multi-agent. Sistemnya terdiri dari koordinator dan beberapa subagent yang mencari, menganalisis, dan menulis laporan bersitasi. Soalnya menguji aturan hub-and-spoke, cara mengoper konteks, kapan menjalankan subagent secara paralel, cara menangani kegagalan sebagian, dan kejujuran laporan akhir: dari mana setiap klaim berasal, dan seberapa lengkap cakupannya.",
  "concepts": [
   {
    "h": "Sistemnya",
    "def": "Sebuah koordinator mendelegasikan pekerjaan ke subagent yang mencari di web, menganalisis dokumen, menyintesis temuan, dan menulis laporan dengan sitasi.",
    "pts": [
     "Koordinator memanggil subagent lewat tool `Task`, dan subagent punya konteks terisolasi",
     "Hasil akhirnya laporan yang setiap klaimnya bisa dilacak ke sumber",
     "Domain utama yang diuji: Domain 1 (arsitektur agentic), Domain 2 (desain tool & MCP), dan Domain 5 (konteks & keandalan)"
    ]
   },
   {
    "h": "Cara berpikir untuk skenario ini",
    "def": "Pertanyaan penguji untuk kebanyakan soal di skenario ini.",
    "pts": [
     "**Apa yang diketahui subagent?** Hanya isi prompt-nya. Semua harus dikirim secara eksplisit",
     "**Apakah langkah ini bergantung pada yang lain?** Kalau tidak, jalankan paralel lewat beberapa `Task` dalam satu respons",
     "**Apa yang terjadi kalau satu subagent gagal?** Error terstruktur, hasil parsial dipakai, dan celahnya dicatat",
     "**Apakah laporan jujur?** Ada provenance per klaim, konflik ditampilkan, dan cakupan ditandai"
    ]
   }
  ],
  "trap": "Yang biasanya diuji: aturan hub-and-spoke (semua lewat koordinator), konteks eksplisit ke subagent, `Task` paralel, kegagalan sebagian (bukan daftar kosong, bukan membatalkan semuanya), serta provenance dan sumber yang bertentangan.",
  "exIntro": "Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.",
  "examples": [
   {
    "title": "Satu scanner timeout",
    "ctx": "Soal: Koordinator menjalankan empat subagent pemindai repository secara paralel. Satu timeout. Nilai kembalian apa dari subagent yang gagal yang paling membantu sistem? A) Daftar temuan kosong, supaya langkah penggabungan tidak terganggu. B) Exception yang menghentikan seluruh audit supaya ada yang menyelidiki. C) Pesan \"Scan gagal\" dengan hasil null. D) Error terstruktur: timeout, apa yang dicoba, file yang sudah selesai, dan opsi untuk mencoba lagi.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Tiga pemindai berhasil, satu gagal. Koordinator perlu bahan untuk memutuskan langkah berikutnya."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A menyamarkan kegagalan sebagai hasil kosong. B membuang tiga hasil yang berhasil. C tidak memberi konteks apa pun."
     },
     {
      "h": "Pilih jawaban",
      "t": "D. Hasil parsial (misalnya 47 dari 120 file) dan konteks error memungkinkan keputusan pemulihan yang tepat."
     }
    ]
   },
   {
    "title": "Dua sumber bertentangan",
    "ctx": "Soal: Subagent analisis menemukan dua sumber dengan angka berbeda untuk metrik yang sama: 12% (laporan industri, Maret 2024) dan 8% (survei asosiasi, Juli 2024). Apa yang sebaiknya dikembalikan ke koordinator? A) Angka terbaru saja. B) Rata-rata keduanya, 10%. C) Kedua nilai dengan sumber, tanggal, dan metodologi, ditambah tanda konflik. D) Angka yang lebih besar, karena lebih mungkin dikutip.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Ada konflik nyata antar sumber."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A dan D memilih diam-diam. B membuat angka yang tidak berasal dari sumber mana pun."
     },
     {
      "h": "Pilih jawaban",
      "t": "C. Konflik ditampilkan dengan atribusinya, lalu koordinator atau pembaca yang memutuskan."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Subagent penulis menghasilkan laporan umum karena prompt-nya hanya \"Tulis laporan dari temuan tadi\". Apa perbaikannya?",
    "opts": [
     {
      "t": "Memberi subagent akses ke riwayat koordinator",
      "ok": false,
      "why": "Salah. Subagent tidak mewarisi riwayat, dan memberi seluruh riwayat juga boros."
     },
     {
      "t": "Mengirim temuan lengkap beserta sumbernya dan format laporan secara eksplisit di prompt",
      "ok": true,
      "why": "Benar. Subagent hanya tahu isi prompt-nya."
     },
     {
      "t": "Mengganti subagent penulis dengan model yang lebih besar",
      "ok": false,
      "why": "Salah. Model mana pun tidak bisa memakai data yang tidak dikirim."
     },
     {
      "t": "Meminta subagent pencarian mengirim hasil temuannya langsung ke subagent penulis lewat pesan",
      "ok": false,
      "why": "Salah. Subagent tidak berkomunikasi langsung."
     }
    ]
   },
   {
    "q": "Lima subtopik riset tidak saling bergantung. Bagaimana koordinator menjalankannya?",
    "opts": [
     {
      "t": "Satu per satu, menunggu yang sebelumnya selesai",
      "ok": false,
      "why": "Salah. Lambat tanpa alasan."
     },
     {
      "t": "Satu subagent mengerjakan kelimanya dalam satu prompt panjang, supaya cukup satu panggilan",
      "ok": false,
      "why": "Salah. Perhatiannya terbagi ke terlalu banyak hal."
     },
     {
      "t": "Lima panggilan `Task` dalam satu respons, sehingga semuanya berjalan paralel",
      "ok": true,
      "why": "Benar. Tugas yang saling lepas dijalankan bersamaan."
     },
     {
      "t": "Meminta subagent saling membagi tugas",
      "ok": false,
      "why": "Salah. Pembagian tugas adalah peran koordinator."
     }
    ]
   },
   {
    "q": "Laporan akhir berbunyi \"Tidak ada data negatif tentang topik ini\", padahal subagent pencarian timeout untuk separuh subtopik. Apa yang kurang?",
    "opts": [
     {
      "t": "Laporan yang lebih panjang",
      "ok": false,
      "why": "Salah. Panjang tidak menyelesaikan masalahnya."
     },
     {
      "t": "Model yang lebih besar untuk subagent penulis",
      "ok": false,
      "why": "Salah. Masalahnya data yang tidak ada."
     },
     {
      "t": "Menghapus subtopik yang timeout dari pertanyaan riset supaya laporannya tetap terlihat lengkap",
      "ok": false,
      "why": "Salah. Ini menyembunyikan celahnya."
     },
     {
      "t": "Coverage annotation yang menandai bagian dengan cakupan parsial beserta alasannya",
      "ok": true,
      "why": "Benar. Pembaca tahu bagian mana yang belum lengkap."
     }
    ]
   },
   {
    "q": "Koordinator tidak pernah memanggil subagent, dan mengerjakan semuanya sendiri. `allowed_tools`-nya berisi `[\"web_search\", \"read_document\"]`. Apa penyebabnya?",
    "opts": [
     {
      "t": "`\"Task\"` tidak ada di `allowed_tools` koordinator",
      "ok": true,
      "why": "Benar. Tanpa `Task`, koordinator tidak bisa memanggil subagent."
     },
     {
      "t": "Subagent belum di-commit ke repository",
      "ok": false,
      "why": "Salah. Ini bukan soal commit."
     },
     {
      "t": "Koordinator memakai model yang terlalu kecil untuk mengatur subagent",
      "ok": false,
      "why": "Salah. Kemampuan memanggil subagent bergantung pada izin tool."
     },
     {
      "t": "`web_search` sudah menggantikan fungsi subagent pencarian",
      "ok": false,
      "why": "Salah. Keduanya punya fungsi berbeda."
     }
    ]
   },
   {
    "q": "Riset berjalan dua jam, lalu server crash di tahap analisis. Bagaimana sebaiknya sistem melanjutkan?",
    "opts": [
     {
      "t": "Mengulang semuanya dari awal",
      "ok": false,
      "why": "Salah. Dua jam kerja terbuang."
     },
     {
      "t": "Langsung menulis laporan dari data hasil pencarian yang masih ada di memori proses",
      "ok": false,
      "why": "Salah. Memori proses hilang saat crash."
     },
     {
      "t": "Memuat manifest checkpoint dan melanjutkan dari tahap analisis",
      "ok": true,
      "why": "Benar. Tahap yang sudah selesai tidak diulang."
     },
     {
      "t": "Meminta pengguna mengulang pertanyaannya, lalu menjalankan riset baru",
      "ok": false,
      "why": "Salah. Ini membebani pengguna dan membuang pekerjaan."
     }
    ]
   }
  ],
  "keep": "Kalau ada soal yang salah, kembali ke topik Hub-and-spoke, Subagent & tool Task, Paralel, sekuensial, hybrid, atau Coverage & provenance. Skenario berikutnya adalah Developer Productivity.",
  "related": [
   "d1-3",
   "d5-5"
  ],
  "file": "topik/sc/03-multi-agent-research.md"
 },
 "sc-3": {
  "why": "Skenario ini menggambarkan alat bantu developer yang menjelajah codebase, menjelaskan sistem lama, dan mengotomasi pekerjaan rutin. Soalnya menguji pemilihan tool yang tepat untuk setiap langkah, cara menyelidiki tanpa membanjiri konteks, konfigurasi server MCP yang aman, dan pembatasan tool. Banyak pilihan jawabannya terlihat sama-sama \"bisa jalan\". Yang membedakan biasanya efisiensi konteks dan keamanan.",
  "concepts": [
   {
    "h": "Sistemnya",
    "def": "Sebuah tool berbasis Agent SDK membantu developer menjelajah codebase asing, menjelaskan sistem lama, membuat boilerplate, dan mengotomasi pekerjaan rutin.",
    "pts": [
     "Memakai built-in tools (Read, Write, Edit, Bash, Grep, Glob) dan server MCP",
     "Penggunanya developer yang ingin cepat memahami dan mengubah kode",
     "Domain utama yang diuji: Domain 2 (desain tool & MCP), Domain 3 (Claude Code), dan Domain 1 (arsitektur agentic)"
    ]
   },
   {
    "h": "Cara berpikir untuk skenario ini",
    "def": "Pertanyaan penguji untuk kebanyakan soal di skenario ini.",
    "pts": [
     "**Tool mana yang paling tepat?** Grep untuk isi, Glob untuk path, Read untuk bagian tertentu, Edit untuk perubahan, Write untuk file baru",
     "**Apakah konteksnya tetap ramping?** Cari dulu, baca bagian yang relevan, dan alihkan eksplorasi besar ke subagent",
     "**Apakah konfigurasinya aman dan tepat lingkup?** `.mcp.json` untuk tim, `${ENV_VAR}` untuk secret, dan tool dibatasi sesuai tugas"
    ]
   }
  ],
  "trap": "Yang biasanya diuji: memilih built-in tool yang tepat, investigasi bertahap (bukan membaca semua file), lingkup dan secret MCP, serta pembatasan tool dengan hak minimum.",
  "exIntro": "Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.",
  "examples": [
   {
    "title": "Mencari asal pesan error",
    "ctx": "Soal: Developer bertanya dari mana asal pesan error \"Session expired unexpectedly\" di codebase dengan 2.000 file. Apa langkah pertama yang paling efisien? A) Read semua file di folder `src/` satu per satu. B) Grep untuk teks \"Session expired unexpectedly\", lalu Read bagian di sekitar hasilnya. C) Glob untuk `**/*.ts`, lalu Read semua hasilnya. D) Minta developer menebak file-nya.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Teks error-nya spesifik, dan codebase-nya besar."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A dan C membanjiri konteks dengan ribuan file yang tidak relevan. D memindahkan pekerjaan ke developer."
     },
     {
      "h": "Pilih jawaban",
      "t": "B. Grep langsung menemukan lokasi teksnya, lalu Read hanya bagian di sekitarnya. Ini investigasi bertahap."
     }
    ]
   },
   {
    "title": "Server MCP Jira untuk tim",
    "ctx": "Soal: Tim ingin semua anggota memakai server MCP Jira yang sama di project mereka. Konfigurasi mana yang tepat? A) `.mcp.json` di root project dengan token Jira asli, di-commit. B) `.mcp.json` di root project dengan `\"JIRA_TOKEN\": \"${JIRA_TOKEN}\"`, di-commit. C) `~/.claude.json` milik ketua tim. D) Token Jira ditulis di CLAUDE.md project.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Konfigurasinya untuk seluruh tim, dan ada secret yang harus dilindungi."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A dan D membocorkan token ke repository. C hanya berlaku untuk satu orang."
     },
     {
      "h": "Pilih jawaban",
      "t": "B. Konfigurasi project yang di-commit, dengan secret diambil dari variabel environment setiap anggota."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Developer ingin daftar semua file migrasi database, yang namanya berpola `db/migrations/*.sql`. Tool apa yang tepat?",
    "opts": [
     {
      "t": "Grep",
      "ok": false,
      "why": "Salah. Grep mencari isi file, bukan nama file."
     },
     {
      "t": "Read",
      "ok": false,
      "why": "Salah. Read membaca file yang path-nya sudah diketahui."
     },
     {
      "t": "Glob",
      "ok": true,
      "why": "Benar. Glob mencocokkan path file dengan pola."
     },
     {
      "t": "Bash dengan `cat`",
      "ok": false,
      "why": "Salah. Ini membaca isi, bukan mencari path."
     }
    ]
   },
   {
    "q": "Tool penjelajah codebase harus menelusuri 15 file untuk menjelaskan dependensi modul pembayaran. Pendekatan mana yang menjaga konteks utama tetap ramping?",
    "opts": [
     {
      "t": "Subagent yang membaca ke-15 file lalu mengembalikan ringkasan dependensi",
      "ok": true,
      "why": "Benar. Konteks utama hanya menyimpan ringkasannya."
     },
     {
      "t": "Membaca ke-15 file di konteks utama",
      "ok": false,
      "why": "Salah. Konteks utama jadi penuh dengan isi file."
     },
     {
      "t": "Membaca hanya file pertama dan menebak sisanya",
      "ok": false,
      "why": "Salah. Penjelasannya jadi tidak akurat."
     },
     {
      "t": "Memakai model dengan context window lebih besar supaya ke-15 file muat sekaligus",
      "ok": false,
      "why": "Salah. Ini tidak membuat konteks lebih ramping."
     }
    ]
   },
   {
    "q": "Fitur \"jelaskan kode\" hanya perlu membaca. Bagaimana membatasinya supaya tidak bisa mengubah file?",
    "opts": [
     {
      "t": "Instruksi \"jangan ubah file\" di system prompt",
      "ok": false,
      "why": "Salah. Instruksi tidak menjamin."
     },
     {
      "t": "Memberi semua tool, tapi dengan deskripsi yang jelas tentang kapan tool pengubah boleh dipakai",
      "ok": false,
      "why": "Salah. Tool pengubah file tetap tersedia."
     },
     {
      "t": "Menjalankannya di Plan Mode secara permanen",
      "ok": false,
      "why": "Salah. Pembatasan yang tepat untuk tool ini adalah daftar tool yang diizinkan."
     },
     {
      "t": "Hanya mengizinkan tool baca seperti Read, Grep, dan Glob",
      "ok": true,
      "why": "Benar. Hak minimum, sehingga tool pengubah file tidak tersedia."
     }
    ]
   },
   {
    "q": "Developer ingin mencoba server MCP baru secara pribadi tanpa memengaruhi rekan setim. Di mana dikonfigurasi?",
    "opts": [
     {
      "t": "`.mcp.json` project, lalu di-commit",
      "ok": false,
      "why": "Salah. Server eksperimen ikut ke seluruh tim."
     },
     {
      "t": "`~/.claude.json`",
      "ok": true,
      "why": "Benar. Lingkup pengguna dan tidak di-commit."
     },
     {
      "t": "CLAUDE.md project",
      "ok": false,
      "why": "Salah. CLAUDE.md bukan tempat konfigurasi server MCP."
     },
     {
      "t": "`.claude/rules/mcp.md`",
      "ok": false,
      "why": "Salah. Rules berisi aturan, bukan konfigurasi server."
     }
    ]
   },
   {
    "q": "Claude perlu mengganti satu baris konfigurasi di file `config.ts` yang panjangnya 800 baris. Tool apa yang tepat?",
    "opts": [
     {
      "t": "Write ulang seluruh file",
      "ok": false,
      "why": "Salah. Ini berisiko menghapus bagian lain dan memboroskan token."
     },
     {
      "t": "Bash dengan `echo` dan redirect `>` ke file",
      "ok": false,
      "why": "Salah. Cara ini rapuh dan bisa menimpa file."
     },
     {
      "t": "Edit dengan teks jangkar yang unik",
      "ok": true,
      "why": "Benar. Perubahannya terarah ke satu bagian."
     },
     {
      "t": "Read lalu minta developer mengeditnya sendiri",
      "ok": false,
      "why": "Salah. Ini tidak memanfaatkan tool yang tersedia."
     }
    ]
   }
  ],
  "keep": "Kalau ada soal yang salah, kembali ke topik Built-in tools, Konteks tetap ramping, atau Konfigurasi & secret MCP. Skenario berikutnya adalah Claude Code untuk CI.",
  "related": [
   "d2-6",
   "d2-5"
  ],
  "file": "topik/sc/04-developer-productivity.md"
 },
 "sc-4": {
  "why": "Skenario ini menempatkan Claude Code di pipeline otomatis: review kode, pembuatan test, dan komentar di pull request. Syaratnya, feedback harus bisa ditindaklanjuti (actionable) dan sedikit temuan palsu (false positive). Soal-soalnya menggabungkan flag CLI, hook, kriteria review yang eksplisit, review yang independen, dan pilihan antara Batch dan real-time.",
  "concepts": [
   {
    "h": "Sistemnya",
    "def": "Claude Code berjalan di pipeline CI/CD, me-review kode, membuat test, dan berkomentar di pull request.",
    "pts": [
     "Berjalan tanpa manusia, jadi harus memakai mode headless (`-p`)",
     "Output-nya dibaca mesin, misalnya untuk memasang komentar PR otomatis",
     "Domain utama yang diuji: Domain 3 (Claude Code) dan Domain 4 (prompt & output terstruktur)"
    ]
   },
   {
    "h": "Cara berpikir untuk skenario ini",
    "def": "Pertanyaan penguji untuk kebanyakan soal di skenario ini.",
    "pts": [
     "**Apakah bisa berjalan tanpa manusia?** `-p`, `--output-format json`, dan tool yang dibatasi dengan `--tools`",
     "**Apakah feedback-nya berguna?** Kriteria eksplisit, bukan \"bersikaplah konservatif\", dan temuan sebelumnya disertakan supaya tidak berulang",
     "**Apakah reviewer-nya independen?** Sesi terpisah dari sesi yang menulis kode",
     "**Ada yang menunggu hasilnya?** Pemeriksaan PR berarti real-time. Laporan malam berarti Batch"
    ]
   }
  ],
  "trap": "Yang biasanya diuji: `-p` dan flag output, hooks, kriteria review yang eksplisit, sesi review yang independen, dan Batch vs real-time untuk job di pipeline.",
  "exIntro": "Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.",
  "examples": [
   {
    "title": "Terlalu banyak false positive",
    "ctx": "Soal: Review otomatis di CI menghasilkan banyak temuan palsu, dan developer mulai mengabaikan semua komentarnya. Prompt-nya: \"Review PR ini. Bersikaplah konservatif.\" Apa perbaikan terbaik? A) Mengganti \"konservatif\" dengan \"sangat konservatif\". B) Kriteria eksplisit tentang apa yang dilaporkan dan tidak dilaporkan, plus format temuan. C) Model yang lebih besar. D) Menjalankan review dua kali dan hanya memasang temuan yang muncul di keduanya.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Masalahnya instruksi yang samar, sehingga Claude menafsirkan sendiri apa yang termasuk masalah."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A hanya mempertegas kata sifat yang samar. C tidak memperjelas kriteria. D menggandakan biaya tanpa memperbaiki sumber masalahnya."
     },
     {
      "h": "Pilih jawaban",
      "t": "B. Misalnya \"Laporkan HANYA bug yang menyebabkan error dan celah keamanan. JANGAN laporkan gaya penulisan.\""
     }
    ]
   },
   {
    "title": "Laporan utang teknis setiap malam",
    "ctx": "Soal: Tim ingin laporan utang teknis dari 3.000 file setiap malam, dibaca besok pagi. Biaya menjadi perhatian. Bagaimana menjalankannya? A) Batch API dengan `custom_id` per file. B) Request real-time dengan streaming. C) Request real-time satu per satu secara berurutan. D) Satu request berisi ke-3.000 file.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Pekerjaan massal, tidak ada yang menunggu, dan biaya penting."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "B dan C membayar harga real-time untuk kecepatan yang tidak dibutuhkan. D tidak muat, dan kalaupun muat, perhatian model akan terbagi."
     },
     {
      "h": "Pilih jawaban",
      "t": "A. Hemat 50%, dan `custom_id` mencocokkan setiap hasil dengan file-nya."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Job CI yang menjalankan Claude Code menggantung sampai timeout. Apa penyebab yang paling mungkin?",
    "opts": [
     {
      "t": "Tidak memakai flag `-p`, sehingga Claude Code menunggu input interaktif",
      "ok": true,
      "why": "Benar. Di pipeline tidak ada orang yang mengetik."
     },
     {
      "t": "Model yang dipakai terlalu kecil",
      "ok": false,
      "why": "Salah. Ini tidak menyebabkan job menggantung."
     },
     {
      "t": "`--output-format json` tidak didukung di mode non-interaktif, sehingga proses berhenti",
      "ok": false,
      "why": "Salah. Flag itu didukung."
     },
     {
      "t": "Repository terlalu besar",
      "ok": false,
      "why": "Salah. Ukuran repository tidak membuat job menunggu input."
     }
    ]
   },
   {
    "q": "Pemeriksaan keamanan sebelum merge harus selesai saat developer menunggu. API mana yang tepat?",
    "opts": [
     {
      "t": "Batch API, karena lebih murah",
      "ok": false,
      "why": "Salah. Tanpa SLA, hasilnya bisa baru datang 24 jam kemudian."
     },
     {
      "t": "Batch API dengan `custom_id`",
      "ok": false,
      "why": "Salah. `custom_id` tidak mengubah tidak adanya SLA."
     },
     {
      "t": "Real-time",
      "ok": true,
      "why": "Benar. Ada orang yang menunggu hasilnya."
     },
     {
      "t": "Tidak perlu diperiksa sebelum merge",
      "ok": false,
      "why": "Salah. Ini menghilangkan pemeriksaannya."
     }
    ]
   },
   {
    "q": "Kode dibuat oleh Claude, lalu di-review oleh sesi yang sama dengan prompt \"review secara objektif\". Apa masalahnya?",
    "opts": [
     {
      "t": "Tidak ada masalah, karena prompt-nya sudah meminta objektivitas secara eksplisit kepada Claude",
      "ok": false,
      "why": "Salah. Instruksi tidak menghilangkan bias dari riwayat."
     },
     {
      "t": "Sesi yang sama tidak bisa membaca kode",
      "ok": false,
      "why": "Salah. Sesi itu bisa membacanya."
     },
     {
      "t": "Review harus selalu dilakukan manusia",
      "ok": false,
      "why": "Salah. Review otomatis efektif kalau reviewer-nya independen."
     },
     {
      "t": "Sesi itu membawa penalaran pembuatnya dan bias menyetujui kodenya sendiri",
      "ok": true,
      "why": "Benar. Pakai sesi review yang independen."
     }
    ]
   },
   {
    "q": "Kebijakan: Claude Code di CI tidak boleh pernah menjalankan perintah yang mengandung `curl` ke host produksi. Implementasi yang tepat?",
    "opts": [
     {
      "t": "Aturan di CLAUDE.md project",
      "ok": false,
      "why": "Salah. Instruksi bersifat probabilistik."
     },
     {
      "t": "Hook PostToolUse yang melaporkan pelanggaran",
      "ok": false,
      "why": "Salah. Laporan datang setelah kerusakan terjadi."
     },
     {
      "t": "Hook PreToolUse pada Bash di `.claude/settings.json` project yang memblokir pelanggaran",
      "ok": true,
      "why": "Benar. Diblokir sebelum berjalan, dan berlaku untuk semua orang."
     },
     {
      "t": "Aturan \"jangan `curl` ke host produksi\" di `~/.claude/CLAUDE.md` setiap developer",
      "ok": false,
      "why": "Salah. Lingkupnya pribadi dan tidak sampai ke CI."
     }
    ]
   },
   {
    "q": "Job CI butuh tool yang dibatasi ke Read, Grep, dan Glob, dan juga tidak boleh berhenti di prompt izin. Flag apa yang dipakai?",
    "opts": [
     {
      "t": "`--allowedTools \"Read,Grep,Glob\"` saja, karena flag ini sekaligus menyetujui dan membatasi tool yang tersedia",
      "ok": false,
      "why": "Salah. Flag ini menyetujui tool, tapi tidak membatasi tool lain yang tersedia."
     },
     {
      "t": "`--tools \"Read,Grep,Glob\"` untuk membatasi, plus `--allowedTools` untuk menyetujui tanpa prompt",
      "ok": true,
      "why": "Benar. Setiap flag punya fungsinya sendiri."
     },
     {
      "t": "`--tools \"Read,Grep,Glob\"` saja",
      "ok": false,
      "why": "Salah. Tool-nya sudah dibatasi, tapi prompt izin masih bisa muncul."
     },
     {
      "t": "`--output-format json`",
      "ok": false,
      "why": "Salah. Flag ini mengatur format output."
     }
    ]
   }
  ],
  "keep": "Kalau ada soal yang salah, kembali ke topik CI/CD (headless), Hooks, Kriteria eksplisit, Review multi-instance, atau Batch API. Skenario terakhir adalah Structured Data Extraction.",
  "related": [
   "d3-7",
   "d4-0"
  ],
  "file": "topik/sc/05-claude-code-ci.md"
 },
 "sc-5": {
  "why": "Skenario terakhir menggambarkan sistem yang mengubah dokumen tak terstruktur, seperti faktur, kontrak, dan laporan, menjadi data JSON untuk sistem lain. Soal-soalnya menguji rantai lengkapnya: cara menjamin format, cara merancang skema untuk data yang tidak sempurna, kapan retry berguna, cara memproses dokumen dalam jumlah besar, dan cara memastikan kualitas tidak tersembunyi di balik angka rata-rata.",
  "concepts": [
   {
    "h": "Sistemnya",
    "def": "Sebuah sistem mengekstrak data dari dokumen tak terstruktur, memvalidasinya terhadap skema JSON, lalu mengirimnya ke sistem hilir.",
    "pts": [
     "Format dijamin oleh skema, lewat tool yang dipaksa dengan `tool_choice` atau lewat structured outputs",
     "Isi data diperiksa oleh validasi dan, untuk kasus yang meragukan, oleh manusia",
     "Domain utama yang diuji: Domain 4 (prompt & output terstruktur) dan Domain 5 (konteks & keandalan)"
    ]
   },
   {
    "h": "Cara berpikir untuk skenario ini",
    "def": "Pertanyaan penguji untuk kebanyakan soal di skenario ini.",
    "pts": [
     "**Format atau isi?** Format dijamin oleh skema. Isi diperiksa oleh validasi, evaluasi, dan review manusia",
     "**Salah mengerjakan, atau datanya tidak ada?** Salah mengerjakan diperbaiki dengan retry. Data yang tidak ada ditangani dengan field nullable",
     "**Ada yang menunggu?** Kalau tidak, Batch API",
     "**Rata-rata atau per kelompok?** Selalu per jenis dokumen dan per field"
    ]
   }
  ],
  "trap": "Yang biasanya diuji: skema dengan nullable dan `\"unclear\"`, `tool_use` dengan skema dan `tool_choice`, loop validasi-retry, Batch API, dan stratified sampling.",
  "exIntro": "Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.",
  "examples": [
   {
    "title": "Menjamin JSON yang valid",
    "ctx": "Soal: Claude harus mengembalikan JSON valid sesuai skema yang ketat untuk setiap ekstraksi. Kombinasi mana yang menjamin formatnya? A) Skema ditempel di system prompt dengan instruksi untuk mengikutinya persis. B) Contoh few-shot untuk setiap jenis dokumen. C) Output yang dijamin skema, seperti structured outputs, ditambah validasi nilai. D) Meminta model memeriksa JSON-nya sebelum menjawab.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Kata kuncinya \"menjamin\". Ini soal mekanisme."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A, B, dan D semuanya probabilistik. Membantu, tapi tidak menjamin."
     },
     {
      "h": "Pilih jawaban",
      "t": "C. Skema menghilangkan error sintaks, dan validasi menangkap yang tidak bisa ditangkap skema, seperti nilai yang salah."
     }
    ]
   },
   {
    "title": "Field revenue yang terus gagal",
    "ctx": "Soal: Pipeline ekstraksi terus gagal validasi pada field `revenue` untuk sebagian kecil dokumen. Ternyata dokumen-dokumen itu memang tidak mencantumkan revenue. Apa perbaikannya? A) Retry hingga lima kali sebelum ditandai gagal. B) Jadikan `revenue` nullable, dan biarkan sistem hilir menangani ketiadaannya. C) Tambahkan contoh few-shot yang menunjukkan ekstraksi revenue yang benar. D) Arahkan dokumen itu ke model yang lebih mampu.",
    "steps": [
     {
      "h": "Baca konteks",
      "t": "Datanya tidak ada di sumber. Ini celah informasi, bukan error eksekusi."
     },
     {
      "h": "Singkirkan jebakan",
      "t": "A dan C tidak bisa memunculkan data yang tidak ada. D juga tidak bisa, dan model yang lebih kuat malah bisa lebih meyakinkan saat mengarang angka."
     },
     {
      "h": "Pilih jawaban",
      "t": "B. Skema harus menyerap kenyataan bahwa sebagian data memang tidak ada."
     }
    ]
   }
  ],
  "quiz": [
   {
    "q": "Sistem melaporkan akurasi keseluruhan 97%, tapi pelanggan mengeluh purchase order dengan satu format regional selalu salah. Apa yang dibutuhkan proses QA?",
    "opts": [
     {
      "t": "Target akurasi keseluruhan yang lebih tinggi, misalnya 99%, untuk semua jenis dokumen sekaligus",
      "ok": false,
      "why": "Salah. Ini tetap mengukur rata-rata yang menyembunyikan masalahnya."
     },
     {
      "t": "Sampel acak yang lebih besar",
      "ok": false,
      "why": "Salah. Sampel acak tetap didominasi format yang umum."
     },
     {
      "t": "Stratified sampling per jenis dokumen dan per field, dengan ambang per strata",
      "ok": true,
      "why": "Benar. Hanya pengelompokan yang membuka kegagalan per jenis dokumen."
     },
     {
      "t": "Model kedua yang memberi suara untuk setiap ekstraksi",
      "ok": false,
      "why": "Salah. Ini menambah biaya tanpa mengubah apa yang diukur."
     }
    ]
   },
   {
    "q": "Tim ingin mengekstrak 40.000 dokumen arsip, dan hasilnya baru dibutuhkan minggu depan. Cara pemrosesan yang tepat?",
    "opts": [
     {
      "t": "Batch API dengan `custom_id` per dokumen",
      "ok": true,
      "why": "Benar. Hemat 50%, dan tidak ada yang menunggu hasilnya."
     },
     {
      "t": "Request real-time dengan streaming supaya cepat selesai",
      "ok": false,
      "why": "Salah. Membayar harga penuh untuk kecepatan yang tidak dibutuhkan."
     },
     {
      "t": "Agentic loop yang memproses dokumen satu per satu",
      "ok": false,
      "why": "Salah. Menambah orkestrasi yang tidak diperlukan."
     },
     {
      "t": "Satu request berisi semua dokumen",
      "ok": false,
      "why": "Salah. Tidak muat di context window."
     }
    ]
   },
   {
    "q": "Validasi menemukan `total` = 150, padahal jumlah item = 145. Apa isi prompt retry yang tepat?",
    "opts": [
     {
      "t": "Hanya \"coba lagi\"",
      "ok": false,
      "why": "Salah. Tanpa umpan balik, hasilnya bisa sama."
     },
     {
      "t": "Prompt yang sama persis dengan percobaan pertama, karena output model berbeda di setiap percobaan dan bisa saja benar",
      "ok": false,
      "why": "Salah. Claude tidak tahu apa yang salah."
     },
     {
      "t": "Hanya pesan error, tanpa dokumen",
      "ok": false,
      "why": "Salah. Claude butuh dokumen asli untuk memeriksa ulang."
     },
     {
      "t": "Dokumen asli, output yang gagal, dan pesan error spesifik, dengan instruksi memperbaiki error itu saja",
      "ok": true,
      "why": "Benar. Ini retry dengan umpan balik."
     }
    ]
   },
   {
    "q": "Sebagian tiket tidak bisa dikategorikan dengan yakin. Bagaimana skemanya sebaiknya dirancang?",
    "opts": [
     {
      "t": "Memaksa Claude selalu memilih salah satu kategori yang ada, walaupun tidak yakin",
      "ok": false,
      "why": "Salah. Claude jadi menebak kategori yang salah."
     },
     {
      "t": "Menambahkan nilai enum `\"unclear\"`, dan `\"other\"` dengan string detail",
      "ok": true,
      "why": "Benar. Claude bisa menjawab dengan jujur, dan informasinya tidak hilang."
     },
     {
      "t": "Menghapus field kategori dari skema",
      "ok": false,
      "why": "Salah. Data kategori yang jelas jadi ikut hilang."
     },
     {
      "t": "Membuat field kategori bertipe bebas tanpa enum",
      "ok": false,
      "why": "Salah. Data jadi tidak konsisten untuk sistem hilir."
     }
    ]
   },
   {
    "q": "Data hasil ekstraksi selalu valid terhadap skema, tapi beberapa nilainya keliru. Apa yang menangkap kesalahan ini?",
    "opts": [
     {
      "t": "Skema yang lebih ketat, dengan lebih banyak field wajib, enum, dan batas format untuk setiap nilai",
      "ok": false,
      "why": "Salah. Skema menjamin bentuk, bukan kebenaran isi."
     },
     {
      "t": "`tool_choice` yang dipaksa",
      "ok": false,
      "why": "Salah. Ini juga hanya menjamin bentuk."
     },
     {
      "t": "Validasi aturan bisnis, evaluasi, dan review manusia untuk kasus meragukan",
      "ok": true,
      "why": "Benar. Error semantik butuh pemeriksaan isi."
     },
     {
      "t": "Menaikkan `max_tokens`",
      "ok": false,
      "why": "Salah. Ini tidak berhubungan dengan kebenaran nilai."
     }
    ]
   }
  ],
  "keep": "Kalau ada soal yang salah, kembali ke topik tool_choice, Desain skema, Validasi & retry, Batch API, atau Stratified sampling. Selamat, kamu sudah menyelesaikan seluruh jalur belajar. Ulangi kuis di topik yang hasilnya masih di bawah 4 dari 5.",
  "related": [
   "d4-4",
   "d5-6"
  ],
  "file": "topik/sc/06-structured-data-extraction.md"
 }
};
