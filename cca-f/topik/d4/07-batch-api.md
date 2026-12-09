---
id: d4-6
related: [d1-8, d4-5]
---

# Batch API

## Why This Matters

Sejauh ini setiap request dikirim lalu jawabannya ditunggu dalam hitungan detik. Untuk pekerjaan massal yang tidak ditunggu siapa pun, misalnya mengekstrak 10.000 dokumen untuk laporan besok pagi, cara ini membayar harga penuh untuk kecepatan yang tidak dibutuhkan. **Message Batches API** (Batch API) memproses banyak request sekaligus secara asinkron dengan biaya 50% lebih murah. Ujian menguji jebakan dua arah: memakai Batch untuk sesuatu yang ditunggu pengguna, dan tidak memakai Batch untuk pekerjaan massal yang tidak mendesak.

## Core Concepts

### Ciri utama Batch API

Kamu mengirim satu paket berisi banyak request, lalu mengambil hasilnya setelah selesai diproses.

- **Biaya 50% lebih murah** dibanding request biasa (real-time)
- Diproses **hingga 24 jam**, tanpa **SLA latensi** (jaminan waktu tunggu maksimal)
- **Tidak mendukung loop tool:** satu request menghasilkan satu respons. Request tidak bisa menjalankan tool lalu melanjutkan di tengah proses

### custom_id untuk mencocokkan hasil

Setiap request di dalam batch diberi `custom_id`, pengenal buatanmu sendiri. Hasil dari batch dicocokkan dengan request asalnya lewat `custom_id` ini.

- Menghubungkan setiap hasil dengan dokumen aslinya, misalnya `"doc-invoice-2024-001"`
- Kalau sebagian request gagal, kirim ulang hanya yang gagal, dikenali dari `custom_id`-nya
- Dokumen yang sudah berhasil tidak perlu diproses ulang

### Kapan Batch, kapan real-time

Pertanyaan kuncinya: apakah ada orang atau proses yang sedang menunggu hasilnya sekarang?

- **Batch:** laporan malam, audit mingguan, ekstraksi massal, apa pun yang tidak ditunggu
- **Real-time:** chat dengan pengguna, pemeriksaan sebelum merge kode yang ditunggu developer, apa pun yang interaktif
- **Real-time** juga wajib untuk alur yang butuh loop tool, karena Batch tidak bisa menjalankannya

## Jebakan Ujian

Jebakan dua arah. (1) Mengusulkan Batch untuk alur yang ditunggu pengguna. Tanpa SLA, hasilnya bisa baru datang 24 jam kemudian. (2) Membayar harga real-time untuk pekerjaan massal semalam yang bisa dikerjakan Batch dengan setengah biaya.

## Worked Examples

Contoh pertama memilih API untuk beberapa kebutuhan. Contoh kedua menangani kegagalan sebagian di dalam batch.

### Contoh 1: Memilih API untuk empat kebutuhan

Tim platform punya empat kebutuhan dan harus memilih antara Batch dan real-time.

1. **Pemeriksaan PR sebelum merge:** Developer sedang menunggu, dan 24 jam tidak bisa diterima. Pilih real-time.
2. **Laporan utang teknis setiap malam dan audit keamanan mingguan:** Hasilnya baru dibutuhkan besok pagi atau minggu depan. Pilih Batch dan hemat 50%.
3. **Memproses 10.000 dokumen arsip:** Pekerjaan massal tanpa ada yang menunggu. Pilih Batch, karena penghematannya besar pada volume seperti ini.

### Contoh 2: 5 dari 100 dokumen gagal

Kamu mengirim batch berisi 100 dokumen. 95 berhasil, dan 5 gagal karena terlalu panjang untuk context window.

1. **Kenali yang gagal:** Cocokkan hasil dengan request lewat `custom_id`. Kelima dokumen yang gagal langsung teridentifikasi.
2. **Ubah strategi:** Pecah kelima dokumen panjang itu menjadi beberapa bagian.
3. **Kirim ulang hanya yang gagal:** Batch baru hanya berisi bagian-bagian dari 5 dokumen itu. 95 dokumen yang sudah berhasil tidak diproses ulang.

```json
{
  "custom_id": "doc-invoice-2024-001",
  "params": {
    "model": "claude-sonnet-5-5",
    "max_tokens": 1024,
    "messages": [{"role": "user", "content": "Ekstrak data dari: ..."}]
  }
}
```

## Kuis

### Soal 1
Berapa penghematan biaya Batch API dibanding request real-time?

- [ ] 10%
  > Salah. Penghematannya jauh lebih besar.
- [ ] 25%
  > Salah. Penghematannya lebih besar dari itu.
- [x] 50%
  > Benar. Batch API setengah harga request biasa.
- [ ] 90%
  > Salah. Angka ini terlalu besar.

### Soal 2
Fitur chat untuk pelanggan ingin dibuat lebih murah dengan Batch API. Apa masalahnya?

- [ ] Batch API tidak mendukung bahasa Indonesia
  > Salah. Bahasa bukan masalahnya.
- [x] Batch tidak punya SLA latensi, sehingga jawabannya bisa baru datang hingga 24 jam kemudian
  > Benar. Pengguna yang sedang menunggu tidak bisa dilayani dengan Batch.
- [ ] Batch API lebih mahal untuk chat, karena setiap pesan dihitung sebagai satu batch penuh
  > Salah. Batch selalu lebih murah.
- [ ] Batch API hanya untuk model Haiku
  > Salah. Batch tidak terbatas pada satu model.

### Soal 3
Apa fungsi `custom_id`?

- [ ] Menentukan prioritas request di dalam batch, sehingga request penting diproses lebih dulu oleh API
  > Salah. `custom_id` bukan pengatur prioritas.
- [ ] Mengenkripsi isi request
  > Salah. Ini bukan fitur keamanan.
- [ ] Memilih model untuk setiap request
  > Salah. Model diatur di `params`.
- [x] Mencocokkan setiap hasil dengan request asalnya, sehingga yang gagal bisa dikirim ulang sendiri-sendiri
  > Benar. Dokumen yang sudah berhasil tidak perlu diproses ulang.

### Soal 4
Kenapa agent yang perlu memanggil beberapa tool tidak cocok dijalankan lewat Batch API?

- [x] Karena satu request di Batch menghasilkan satu respons, tanpa loop tool di tengah proses
  > Benar. Agentic loop butuh beberapa panggilan berurutan dengan hasil tool.
- [ ] Karena Batch API tidak menerima parameter `tools` sama sekali, jadi agent tidak bisa memanggil tool apa pun
  > Salah. Masalahnya ada di loop multi-langkah, bukan di parameter.
- [ ] Karena agent selalu membutuhkan Opus
  > Salah. Ini tidak berhubungan dengan pilihan model.
- [ ] Karena Batch API lebih lambat dalam menghitung token, sehingga loop tool akan melewati batas waktu
  > Salah. Penghitungan token tidak berbeda.

### Soal 5
Tim membuat laporan analitik setiap malam dari 5.000 dokumen dengan request real-time. Apa sarannya?

- [ ] Sudah tepat, karena real-time selalu lebih andal dan hasilnya bisa langsung dicek kalau ada yang gagal
  > Salah. Ini membayar harga penuh untuk kecepatan yang tidak dibutuhkan.
- [x] Pindah ke Batch API dan hemat 50%, karena tidak ada yang menunggu hasilnya
  > Benar. Ini jebakan arah kedua: membayar real-time untuk pekerjaan massal semalam.
- [ ] Mengganti ke model termahal supaya dokumen selesai diproses lebih cepat setiap malam
  > Salah. Ini menambah biaya, bukan menguranginya.
- [ ] Memproses hanya sebagian dokumen
  > Salah. Laporannya jadi tidak lengkap.

## Let's Keep Learning

Satu pertanyaan cukup untuk memilih: "Apakah ada yang menunggu hasilnya sekarang?" Berikutnya, topik Review multi-instance membahas kenapa review terbaik dilakukan oleh instance yang tidak ikut membuat hasilnya.
