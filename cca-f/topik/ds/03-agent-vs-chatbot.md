---
id: ds-2
related: [d1-0, d1-6]
---

# Agent vs. chatbot biasa

## Why This Matters

Sertifikasi ini berjudul "Architect" karena yang diuji adalah cara merancang sistem dengan Claude, bukan sekadar memanggilnya sekali. Banyak soal menanyakan bentuk sistem yang tepat: cukup satu panggilan, alur tetap, atau agent yang memutuskan sendiri. Memahami bedanya menjelaskan kenapa topik-topik berikutnya ada: loop, anggaran token, gerbang, dan eskalasi.

## Core Concepts

### Chatbot: satu request, satu jawaban

Pola paling sederhana: kirim pertanyaan, terima jawaban teks. Claude hanya memakai apa yang ada di riwayat percakapan dan system prompt.

- Cocok untuk tanya jawab, menulis draf, meringkas, dan menerjemahkan
- Tidak bisa mengambil data baru atau melakukan aksi di sistem lain
- Paling murah, paling cepat, dan paling mudah diuji

### Agent: Claude memutuskan langkah berikutnya

**Agent** adalah sistem di mana Claude, yang diberi akses ke beberapa tool, memutuskan sendiri tool mana yang dipanggil dan kapan, berulang-ulang sampai tugasnya selesai. Perulangan ini disebut **agentic loop**.

- Jumlah langkah tidak diketahui di awal, karena bergantung pada apa yang ditemukan
- Claude memakai hasil tool sebelumnya untuk memutuskan langkah berikutnya
- Kodemu tetap memegang kendali: menjalankan tool, menghitung anggaran, dan memutuskan kapan berhenti

### Workflow tetap: langkah yang sudah ditentukan

**Workflow tetap** (sering disebut *pipeline* atau *prompt chaining*) adalah serangkaian panggilan ke Claude dengan urutan yang sudah ditentukan di kode, misalnya ekstrak → validasi → simpan. Claude mengerjakan setiap langkah, tapi tidak memilih langkahnya.

- Cocok saat langkahnya selalu sama untuk setiap input
- Lebih mudah diprediksi, diuji, dan di-debug daripada agent
- Ujian sering menguji kemampuan memilih bentuk paling sederhana yang sudah cukup

## Jebakan Ujian

Menjadikan semuanya agent, atau bahkan multi-agent, padahal alurnya sudah diketahui. Kalau langkah-langkahnya tetap, workflow tetap biasanya jawaban yang lebih baik: lebih murah, lebih bisa diprediksi, dan lebih mudah diuji.

## Worked Examples

Untuk memilih bentuk sistem, tanyakan dua hal: apakah butuh data atau aksi dari luar, dan apakah langkahnya bisa ditentukan di awal?

### Contoh 1: FAQ jam buka toko

Sebuah toko ingin menjawab pertanyaan pelanggan seperti "Buka jam berapa hari Minggu?"

1. **Cek kebutuhan data:** Informasinya statis (jam buka, alamat, kebijakan) dan jarang berubah.
2. **Cek kebutuhan langkah:** Cukup satu jawaban. Tidak ada tool atau aksi yang perlu dijalankan.
3. **Pilih bentuk:** Chatbot sederhana dengan informasi toko di system prompt. Agent di sini hanya menambah biaya dan risiko tanpa manfaat.

### Contoh 2: Refund untuk pesanan yang rusak

Pelanggan menulis: "Pesanan saya rusak, saya mau uang kembali."

1. **Cek kebutuhan data:** Perlu data pesanan (tanggal kirim, nominal) dan aturan refund, jadi butuh tool seperti `lookup_order`.
2. **Cek kebutuhan langkah:** Langkahnya bergantung pada temuan. Kalau masih dalam 30 hari, proses refund. Kalau lewat batas, eskalasi ke manusia. Kalau nomor pesanan tidak ada, tanya ulang pelanggan.
3. **Pilih bentuk:** Agent dengan tool `lookup_order`, `process_refund`, dan `escalate_to_human` di dalam agentic loop. Ini persis skenario Customer Support di ujian.

## Kuis

### Soal 1
Apa ciri utama yang membedakan agent dari chatbot biasa?

- [ ] Agent memakai model yang lebih besar dan lebih pintar, sehingga bisa mengerjakan tugas yang lebih rumit
  > Salah. Yang berbeda adalah bentuk sistemnya, bukan modelnya.
- [ ] Agent selalu terdiri dari beberapa subagent yang bekerja bersama, sedangkan chatbot hanya satu model
  > Salah. Satu Claude dengan tool di dalam loop sudah termasuk agent.
- [x] Claude memutuskan sendiri tool apa yang dipanggil dan kapan, berulang sampai tugas selesai
  > Benar. Inilah yang membuat jumlah langkahnya tidak bisa diketahui di awal.
- [ ] Agent tidak butuh system prompt
  > Salah. Agent tetap memakai system prompt seperti chatbot.

### Soal 2
Kapan workflow tetap lebih tepat daripada agent?

- [x] Saat langkahnya selalu sama untuk setiap input yang masuk
  > Benar. Urutan yang tetap lebih mudah diprediksi, diuji, dan di-debug.
- [ ] Saat langkah bergantung pada temuan di tengah jalan
  > Salah. Situasi seperti itu justru cocok untuk agent.
- [ ] Saat sistem butuh data dari luar
  > Salah. Workflow tetap juga bisa mengambil data di salah satu langkahnya. Pembedanya adalah siapa yang menentukan langkah.
- [ ] Saat tugasnya sangat penting
  > Salah. Tingkat kepentingan tidak menentukan bentuk sistem.

### Soal 3
Bagaimana sebaiknya chatbot FAQ jam buka toko dibangun?

- [ ] Agent dengan tool `get_store_hours` yang membaca jadwal toko dari database
  > Salah. Informasinya statis, jadi tool dan loop hanya menambah biaya dan risiko.
- [ ] Sistem multi-agent
  > Salah. Ini jauh berlebihan untuk menjawab pertanyaan sederhana.
- [ ] Workflow tetap tiga tahap: klasifikasi pertanyaan, cari jawaban, lalu format
  > Salah. Tidak ada tahap yang perlu dipisah, karena satu jawaban sudah cukup.
- [x] Chatbot sederhana dengan informasi toko di system prompt
  > Benar. Ini bentuk paling sederhana yang sudah cukup.

### Soal 4
Dalam sebuah agent, siapa yang memegang kendali kapan loop berhenti dan berapa anggaran tokennya?

- [ ] Sepenuhnya Claude
  > Salah. Claude memberi sinyal, tapi kendali dan batasnya ada di kodemu.
- [x] Kodemu, yang menjalankan loop-nya
  > Benar. Detailnya dibahas di topik Agentic loop dan Token budget.
- [ ] Pengguna akhir
  > Salah. Pengguna tidak mengatur jalannya loop.
- [ ] API Anthropic, secara otomatis
  > Salah. API hanya menjawab satu request; perulangannya ada di kodemu.

### Soal 5
Kenapa permintaan refund untuk pesanan rusak cocok ditangani oleh agent?

- [ ] Karena pelanggannya sedang kesal
  > Salah. Emosi pelanggan tidak menentukan bentuk sistem.
- [x] Karena langkahnya bergantung pada temuan, misalnya batas 30 hari menentukan refund atau eskalasi
  > Benar. Langkahnya tidak bisa ditentukan di awal, jadi Claude perlu memutuskan berdasarkan hasil tool.
- [ ] Karena refund selalu butuh beberapa model sekaligus, satu untuk memeriksa dan satu untuk memproses
  > Salah. Satu model dengan tool yang tepat sudah cukup.
- [ ] Karena chatbot tidak bisa menulis jawaban yang sopan dan empatik kepada pelanggan yang sedang kesal
  > Salah. Gaya bahasa tidak ada hubungannya dengan pilihan antara agent dan chatbot.

## Let's Keep Learning

Agent bergantung pada loop yang berjalan berulang-ulang. Lanjut ke Agentic loop untuk melihat bagaimana loop itu dibangun dan kapan harus berhenti.
