---
id: d2-1
related: [d2-0, d1-3]
---

# Jumlah tool per agent

## Why This Matters

Di topik Deskripsi tool = routing, kamu belajar bahwa Claude memilih tool dengan membaca deskripsinya. Makin banyak tool yang harus dibandingkan, makin besar peluang Claude salah pilih, sebaik apa pun deskripsinya. Godaan saat membangun agent adalah terus menambah tool sampai satu agent bisa melakukan segalanya. Ujian menguji apakah kamu tahu batas yang andal dan solusinya saat kemampuan yang dibutuhkan lebih banyak.

## Core Concepts

### Rentang yang andal: 4–5 tool

Satu agent paling andal memilih tool saat jumlahnya sekitar 4–5.

- Akurasi pemilihan menurun cukup tajam seiring bertambahnya jumlah tool
- Di sekitar 18 tool atau lebih, Claude mulai salah mengarahkan panggilan
- Setiap tool tambahan juga memakan token, karena semua definisi tool dikirim di setiap request

### Anti-pattern "everything agent"

**Everything agent** adalah satu agent yang diberi semua tool sekaligus: CRM, pembayaran, pengiriman, email, laporan, dan seterusnya.

- Terlihat praktis karena hanya ada satu agent yang perlu dikelola
- Pada praktiknya pemilihan tool jadi tidak andal, terutama antar tool yang mirip
- Memperbaiki deskripsi saja tidak cukup kalau jumlah tool-nya memang terlalu banyak

### Solusinya: pecah menjadi subagent

**Subagent** adalah agent lain yang lebih kecil, dengan tugas khusus dan set tool-nya sendiri. Sebuah agent utama membagi pekerjaan ke subagent yang tepat. Detail cara kerjanya dibahas di tahap Multi-agent.

- Kelompokkan tool berdasarkan bidang kerja, misalnya subagent pesanan dan subagent tagihan
- Setiap subagent hanya memegang 4–5 tool yang relevan dengan tugasnya
- Hasilnya setiap keputusan pemilihan tool jadi lebih sederhana dan lebih akurat

## Jebakan Ujian

Opsi yang memuat semua tool ke satu agent dengan alasan "lebih sederhana" atau "Claude cukup pintar untuk memilih". Jawaban yang benar adalah memecah menjadi subagent dengan set tool yang terbatas.

## Worked Examples

Contoh pertama mendiagnosis agent dengan terlalu banyak tool. Contoh kedua menunjukkan cara memecahnya.

### Contoh 1: Agent operasional dengan 22 tool

Sebuah tim memberi satu agent 22 tool, mulai dari `lookup_order` sampai `generate_monthly_report`. Sejak tool ke-15 ditambahkan, agent mulai memanggil `cancel_order` saat pelanggan hanya ingin melacak paket.

1. **Hitung jumlah tool:** 22 tool jauh di atas rentang andal 4–5, dan sudah melewati titik sekitar 18 di mana salah pilih mulai sering terjadi.
2. **Cek deskripsi:** Deskripsi sudah cukup baik, jadi masalah utamanya bukan deskripsi. Masalahnya adalah jumlah pilihan.
3. **Tentukan arah perbaikan:** Kurangi jumlah tool yang harus dipilih oleh satu agent, bukan menambah aturan di system prompt.

### Contoh 2: Memecah agent menjadi subagent

Tim yang sama memutuskan merancang ulang agent-nya.

1. **Kelompokkan berdasarkan bidang:** Tool pesanan (`lookup_order`, `track_shipment`, `cancel_order`), tool tagihan (`get_invoice`, `process_refund`), dan tool laporan.
2. **Buat subagent per kelompok:** Setiap subagent hanya memegang tool di kelompoknya, sekitar 4–5 tool.
3. **Biarkan agent utama membagi tugas:** Agent utama menentukan subagent mana yang menangani permintaan. Pelacakan paket kini hanya memilih di antara beberapa tool pesanan, sehingga `cancel_order` jauh lebih kecil kemungkinannya terpilih secara keliru.

## Kuis

### Soal 1
Berapa jumlah tool per agent yang dianggap rentang andal?

- [ ] 1 tool
  > Salah. Satu tool terlalu membatasi kemampuan agent.
- [x] 4–5 tool
  > Benar. Di rentang ini pemilihan tool tetap akurat.
- [ ] 15–20 tool
  > Salah. Di sekitar 18 tool, Claude mulai salah pilih.
- [ ] Tidak ada batas, selama deskripsinya bagus
  > Salah. Deskripsi yang baik membantu, tapi tidak menghapus efek jumlah tool.

### Soal 2
Apa yang terjadi saat agent memiliki sekitar 18 tool atau lebih?

- [ ] Agent menjadi lebih akurat karena pilihannya lebih banyak
  > Salah. Lebih banyak pilihan justru menurunkan akurasi.
- [ ] API menolak request
  > Salah. API tidak menolak, tapi kualitas pemilihan turun.
- [ ] Claude otomatis membuat subagent sendiri untuk tool tambahan
  > Salah. Pemecahan ke subagent adalah keputusan desainmu.
- [x] Claude mulai salah mengarahkan panggilan tool
  > Benar. Akurasi pemilihan menurun seiring bertambahnya tool.

### Soal 3
Apa yang dimaksud dengan "everything agent"?

- [ ] Agent yang bisa menjawab pertanyaan apa pun tanpa tool
  > Salah. Ini bukan soal pengetahuan umum.
- [ ] Agent yang memakai model Opus
  > Salah. Ini bukan soal pilihan model.
- [x] Satu agent yang diberi semua tool sekaligus untuk semua tugas
  > Benar. Ini anti-pattern karena pemilihan tool jadi tidak andal.
- [ ] Agent yang terhubung ke semua pengguna
  > Salah. Ini bukan soal jumlah pengguna.

### Soal 4
Sistem butuh 20 kemampuan berbeda. Apa desain yang tepat?

- [x] Memecahnya menjadi beberapa subagent, masing-masing dengan 4–5 tool yang relevan
  > Benar. Setiap keputusan pemilihan tool jadi lebih sederhana.
- [ ] Satu agent dengan 20 tool dan deskripsi yang sangat panjang
  > Salah. Jumlah pilihan tetap terlalu banyak.
- [ ] Satu agent dengan 20 tool, plus daftar aturan pemilihan tool yang lengkap dan tegas di system prompt
  > Salah. Aturan di prompt tidak mengatasi masalah jumlah tool.
- [ ] Menggabungkan 20 kemampuan menjadi satu tool raksasa
  > Salah. Tool raksasa membuat input dan tujuannya kabur, sehingga Claude sulit memakainya dengan benar.

### Soal 5
Kenapa menambah tool juga menambah biaya setiap request?

- [x] Karena semua definisi tool dikirim di setiap request dan dihitung sebagai token input
  > Benar. Makin banyak tool, makin banyak token di setiap panggilan.
- [ ] Karena tool hanya tersedia di model yang lebih mahal
  > Salah. Tool bisa dipakai di semua tier model.
- [ ] Karena setiap tool yang ditambahkan langsung dijalankan sekali saat request dikirim ke API
  > Salah. Tool hanya dijalankan saat Claude memintanya.
- [ ] Karena Anthropic menagih biaya tetap untuk setiap tool yang didaftarkan, di luar biaya token
  > Salah. Biaya dihitung dari token, bukan dari jumlah tool yang didaftarkan.

## Let's Keep Learning

Saat soal menyebut agent dengan belasan tool yang sering salah pilih, pikirkan dulu soal pemecahan ke subagent. Berikutnya, topik tool_choice membahas cara mengatur apakah Claude wajib memanggil tool.
