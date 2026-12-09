---
id: d1-1
related: [d1-0, d1-2]
---

# stop_reason

## Why This Matters

Di topik Agentic loop, kamu belajar bahwa loop memakai `stop_reason` untuk memutuskan lanjut atau berhenti. Nilainya tidak hanya `end_turn` dan `tool_use`. Kode yang hanya menangani dua nilai itu akan berjalan mulus di demo, lalu diam-diam merusak data di produksi saat jawaban terpotong atau ditolak. Ujian sering menyajikan potongan kode seperti `response.content[0].text` dan menanyakan apa yang salah. Topik ini membahas semua nilai yang perlu ditangani kodemu.

## Core Concepts

### Nilai utama: lanjut, selesai, terpotong

Tiga nilai ini muncul paling sering, dan masing-masing menuntut tindakan berbeda dari kodemu.

- `end_turn`: Claude menganggap tugasnya selesai. Ambil jawaban, lalu hentikan loop
- `tool_use`: Claude meminta tool. Jalankan, tambahkan `tool_result` ke riwayat, lalu lanjutkan loop
- `max_tokens`: jawaban **terpotong** karena batas `max_tokens`. Jangan pernah memprosesnya sebagai jawaban lengkap. Naikkan batasnya, pakai streaming, atau pecah tugasnya

### Nilai lain yang tetap harus ditangani

Selain tiga nilai utama, API punya beberapa nilai lain. Kodemu harus menanganinya secara eksplisit, bukan menganggap setiap nilai yang tidak dikenal sebagai "selesai".

- `refusal`: Claude menolak permintaan. Ini penolakan, bukan jawaban, jadi tangani terpisah
- `stop_sequence`: Claude berhenti karena menulis salah satu *stop sequence* (teks penanda berhenti) yang kamu tetapkan di request
- `pause_turn`: ada tool khusus yang dijalankan di server Anthropic, misalnya web search, dan prosesnya berhenti sejenak. Kirim balik respons itu apa adanya supaya Claude bisa melanjutkan
- `model_context_window_exceeded`: respons memenuhi seluruh *context window*, yaitu batas total token yang bisa dibaca dan ditulis model dalam satu request

### Membaca respons dengan aman

Respons berisi daftar blok di `content`, dan blok pertama belum tentu teks. Misalnya, saat fitur *thinking* aktif, blok pemikiran Claude bisa muncul sebelum blok teks.

- Periksa `stop_reason` dulu, baru baca isinya
- Cari blok bertipe `text`, jangan langsung mengambil `content[0]`
- Siapkan cabang "lainnya" yang mencatat log dan mengeskalasi nilai yang tidak terduga

## Jebakan Ujian

`text = response.content[0].text` tanpa memeriksa `stop_reason`. Kode ini lolos di setiap demo, lalu gagal di produksi saat jawaban terpotong, permintaan ditolak, atau ada blok thinking di depan. Jawaban yang benar selalu bercabang berdasarkan `stop_reason`.

## Worked Examples

Contoh pertama membangun penanganan yang lengkap. Contoh kedua menelusuri bug nyata akibat jawaban yang terpotong.

### Contoh 1: Menangani setiap nilai stop_reason

Kamu memperbaiki fungsi yang memanggil Claude untuk menulis ringkasan laporan. Kode lamanya hanya `return response.content[0].text`.

1. **Cabangkan berdasarkan stop_reason:** Ganti baris itu dengan `match` atas `response.stop_reason`, satu cabang untuk setiap nilai yang dikenal.
2. **Ambil teks dengan aman:** Di cabang `end_turn`, cari blok pertama yang bertipe `text`. Blok thinking yang mungkin muncul lebih dulu tidak akan ikut terbaca.
3. **Jangan diamkan sisanya:** `max_tokens` ditangani sebagai jawaban terpotong, `refusal` sebagai penolakan, dan nilai lain dicatat lalu dieskalasi, bukan dianggap selesai.

```python
match response.stop_reason:
    case "end_turn":
        result = next(b.text for b in response.content if b.type == "text")
    case "max_tokens":
        handle_truncation(response)   # jangan diproses sebagai jawaban lengkap
    case "tool_use":
        run_tool_loop(response)       # lanjutkan loop
    case "refusal":
        handle_refusal(response)      # penolakan, bukan jawaban
    case _:
        log_and_escalate(response)    # nilai baru atau tidak terduga
```

### Contoh 2: JSON rusak di pipeline ekstraksi

Sebuah pipeline meminta Claude mengeluarkan daftar produk dalam format JSON dengan `max_tokens=1024`. Untuk dokumen panjang, parser kadang gagal dengan error "unexpected end of input".

1. **Cek stop_reason di log:** Pada request yang gagal, nilainya `max_tokens`. Artinya JSON terpotong di tengah, karena daftar produknya lebih panjang dari batas.
2. **Temukan akar masalah:** Kode langsung mem-parse teks tanpa memeriksa `stop_reason`, sehingga jawaban yang terpotong diperlakukan seperti jawaban lengkap.
3. **Perbaiki dengan benar:** Tambahkan cabang `max_tokens` yang tidak mem-parse hasilnya. Naikkan batasnya atau pecah dokumen menjadi beberapa bagian. Kalau parser kebetulan tidak error, data yang hilang tidak akan pernah ketahuan.

## Kuis

### Soal 1
Apa yang harus dilakukan kode saat `stop_reason` bernilai `max_tokens`?

- [ ] Memproses teksnya seperti jawaban lengkap, karena Claude hanya berhenti saat tugasnya sudah selesai
  > Salah. Jawabannya terpotong, jadi memprosesnya bisa merusak data tanpa ketahuan.
- [ ] Menjalankan tool yang diminta
  > Salah. Itu tindakan untuk `tool_use`.
- [x] Menanganinya sebagai jawaban terpotong: naikkan batas, pakai streaming, atau pecah tugasnya
  > Benar. Jawaban yang terpotong tidak boleh dianggap selesai.
- [ ] Menampilkan pesan penolakan ke pengguna, karena Claude berhenti di tengah jalan berarti ia menolak tugasnya
  > Salah. Penolakan ditandai dengan `refusal`.

### Soal 2
Kenapa `response.content[0].text` berbahaya?

- [x] Karena tidak memeriksa `stop_reason`, dan blok pertama belum tentu blok teks
  > Benar. Kode ini gagal saat jawaban terpotong, ditolak, atau ada blok thinking di depan.
- [ ] Karena `content` selalu kosong saat Claude memanggil tool, sehingga indeks 0 tidak ada
  > Salah. `content` berisi blok-blok jawaban.
- [ ] Karena teks harus diambil dari `usage`
  > Salah. `usage` berisi jumlah token, bukan teks.
- [ ] Karena hanya berbahaya di bahasa Python, yang tidak bisa mengakses indeks array kosong
  > Salah. Masalahnya ada di logika, bukan di bahasa pemrograman.

### Soal 3
Respons memiliki `stop_reason: "pause_turn"`. Apa yang sebaiknya dilakukan?

- [ ] Menganggap tugasnya selesai
  > Salah. Prosesnya hanya berhenti sejenak.
- [ ] Menghapus respons itu dari riwayat, lalu mengirim ulang request yang sama dari awal
  > Salah. Claude butuh respons itu untuk melanjutkan.
- [ ] Mengeskalasi ke manusia, karena giliran yang dijeda berarti Claude tidak sanggup menyelesaikannya
  > Salah. Ini bukan masalah, hanya jeda dari tool yang berjalan di server.
- [x] Mengirim balik respons itu apa adanya supaya Claude melanjutkan
  > Benar. Tool sisi server seperti web search berhenti sejenak, dan kodemu cukup mengirimnya kembali.

### Soal 4
Kodemu menerima nilai `stop_reason` yang tidak ada di cabang mana pun. Apa penanganan terbaik?

- [ ] Menganggapnya `end_turn`
  > Salah. Menganggap nilai tak dikenal sebagai selesai bisa menyembunyikan masalah.
- [x] Mencatatnya di log dan mengeskalasi
  > Benar. Cabang "lainnya" yang eksplisit mencegah kegagalan diam-diam.
- [ ] Mengulang request yang sama sampai nilainya dikenal
  > Salah. Ini bisa berputar tanpa akhir dan membuang biaya.
- [ ] Mengabaikannya karena jarang terjadi
  > Salah. Kejadian langka justru yang paling sulit dilacak kalau tidak dicatat.

### Soal 5
Pipeline JSON sesekali gagal di-parse untuk dokumen panjang, dan log menunjukkan `stop_reason: "max_tokens"`. Apa penyebabnya?

- [x] JSON terpotong karena jawabannya melebihi `max_tokens`
  > Benar. Teks berhenti di tengah, sehingga JSON-nya tidak utuh.
- [ ] Tool ekstraksinya error
  > Salah. Tidak ada tool yang terlibat di sini.
- [ ] Claude menolak dokumen yang terlalu panjang dan sengaja berhenti di tengah JSON
  > Salah. Penolakan muncul sebagai `refusal`.
- [ ] Riwayat percakapannya hilang di tengah request, sehingga Claude kehilangan konteks
  > Salah. Masalahnya ada di panjang jawaban, bukan di riwayat.

## Let's Keep Learning

Coba ingat empat nilai: `end_turn` selesai, `tool_use` lanjut, `max_tokens` terpotong, `refusal` ditolak. Berikutnya, topik Token budget membahas cara menjaga loop panjang supaya tidak menghabiskan biaya tanpa batas.
