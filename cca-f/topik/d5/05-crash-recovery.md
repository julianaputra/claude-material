---
id: d5-4
related: [d1-7, d2-3]
---

# Crash recovery

## Why This Matters

Di topik State machine & sesi, kamu belajar menyimpan state supaya alur kerja bisa dilanjutkan setelah crash. Topik ini melengkapinya dengan pola produksi untuk agent yang berjalan lama, misalnya sistem riset multi-agent yang bekerja berjam-jam. Ada empat ide: checkpoint ke file manifest, tool yang aman diulang, menghentikan percobaan ulang yang sia-sia, dan tetap menghasilkan output saat sebagian kecil gagal. Ujian menguji kapan masing-masing dipakai.

## Core Concepts

### Checkpoint ke file manifest

Agent yang berjalan lama menyimpan **checkpoint** ke **file manifest**: daftar langkah yang selesai, langkah yang tertunda, hasil antara, dan timestamp.

- Saat restart, koordinator memuat manifest ke prompt baru dan melanjutkan dari checkpoint
- Setiap subagent juga bisa menyimpan state-nya, misalnya query yang sudah dijalankan, temuan, dan celah yang belum tercakup
- Tanpa checkpoint, crash di jam ketiga berarti mengulang tiga jam kerja

### Idempotensi dan circuit breaker

Dua sifat ini membuat pemulihan aman dan tidak boros.

- **Idempotensi:** tool aman diulang tanpa efek ganda. Kalau `process_refund` dijalankan ulang dengan ID yang sama, refund tidak terjadi dua kali. Ini membuat eksekusi ulang dari checkpoint aman
- **Circuit breaker:** setelah N kegagalan beruntun pada sebuah tool, berhenti mencoba, beralih ke alternatif, lalu coba lagi setelah jeda
- Di dalam subagent, coba ulang secukupnya (1–2 kali), lalu laporkan ke koordinator, bukan mencoba ulang tanpa akhir

### Graceful degradation

**Graceful degradation** berarti saat tool yang tidak kritis gagal, output-nya dipersempit dan diberi catatan, bukan seluruh alur dibatalkan.

- Contoh: "Hasil ini tidak mencakup scan keamanan, karena layanannya tidak tersedia"
- Hasil parsial tetap berharga, misalnya tiga dari empat scan yang berhasil
- Satu kegagalan tidak boleh merambat ke subagent lain yang tidak berhubungan

## Jebakan Ujian

Membatalkan seluruh alur kerja karena satu tool yang tidak kritis gagal, sehingga semua hasil parsial hilang. Jebakan lain: mencoba ulang tanpa batas di dalam subagent, atau menjalankan ulang dari checkpoint dengan tool yang tidak idempoten sehingga aksinya terjadi dua kali.

## Worked Examples

Contoh pertama melanjutkan riset setelah crash. Contoh kedua menangani layanan yang terus gagal.

### Contoh 1: Riset multi-agent yang crash di tengah jalan

Sistem riset punya tiga tahap: pencarian web, analisis dokumen, dan sintesis. Server crash saat analisis dokumen sedang berjalan.

1. **Baca manifest:** Isinya `web-search: completed`, `doc-analysis: in_progress`, dan `synthesis: not_started`, beserta hasil pencarian yang sudah tersimpan.
2. **Lanjutkan dari checkpoint:** Koordinator memuat manifest dan hasil pencarian ke prompt baru, lalu hanya menjalankan ulang analisis dokumen. Pencarian web tidak diulang.
3. **Andalkan idempotensi:** Analisis untuk dokumen yang sudah selesai sebelum crash bisa dijalankan ulang tanpa efek ganda, karena tool-nya hanya membaca dan menulis hasil dengan ID dokumen yang sama.

```json
{
  "web-search": "completed",
  "doc-analysis": "in_progress",
  "synthesis": "not_started",
  "updated_at": "2026-12-08T14:05:00Z"
}
```

### Contoh 2: Layanan scan keamanan yang terus timeout

Pipeline review menjalankan empat scan. Layanan scan keamanan timeout lima kali berturut-turut.

1. **Aktifkan circuit breaker:** Setelah N kegagalan beruntun, berhenti mencoba scan keamanan, supaya pipeline tidak macet menunggu.
2. **Degradasi dengan anggun:** Tiga scan lain tetap selesai. Laporan akhir diberi catatan: "Scan keamanan tidak dijalankan karena layanan tidak tersedia. Dijadwalkan ulang."
3. **Coba lagi nanti:** Setelah jeda, circuit breaker mengizinkan satu percobaan lagi. Kalau berhasil, scan keamanan dijalankan dan laporannya dilengkapi.

## Kuis

### Soal 1
Apa isi file manifest untuk checkpoint?

- [ ] Hanya pesan error terakhir
  > Salah. Pesan error saja tidak cukup untuk melanjutkan.
- [x] Langkah yang selesai, langkah yang tertunda, hasil antara, dan timestamp
  > Benar. Dengan ini koordinator tahu harus melanjutkan dari mana.
- [ ] Seluruh riwayat percakapan
  > Salah. Yang disimpan adalah state yang terstruktur.
- [ ] Konfigurasi server MCP
  > Salah. Itu isi `.mcp.json`.

### Soal 2
Apa arti tool yang idempoten?

- [ ] Tool yang hanya boleh dipanggil sekali di seluruh alur kerja
  > Salah. Tool idempoten justru aman dipanggil berkali-kali.
- [ ] Tool yang selalu lebih cepat
  > Salah. Ini tidak berhubungan dengan kecepatan.
- [ ] Tool yang tidak pernah gagal walaupun dipanggil berkali-kali
  > Salah. Tool idempoten tetap bisa gagal.
- [x] Tool yang aman diulang tanpa menimbulkan efek ganda
  > Benar. Eksekusi ulang dari checkpoint jadi aman.

### Soal 3
Sebuah tool gagal lima kali berturut-turut. Apa yang dilakukan circuit breaker?

- [x] Berhenti mencoba, beralih ke alternatif, lalu mencoba lagi setelah jeda
  > Benar. Sistem tidak macet karena satu layanan.
- [ ] Mencoba terus sampai berhasil, karena gangguan biasanya hanya sementara dan akan pulih sendiri
  > Salah. Ini membuang waktu dan sumber daya.
- [ ] Membatalkan seluruh alur kerja
  > Salah. Ini kebalikan dari graceful degradation.
- [ ] Menghapus tool itu secara permanen
  > Salah. Tool dicoba lagi setelah jeda.

### Soal 4
Scan keamanan gagal, tapi tiga scan lain berhasil. Apa respons yang tepat?

- [ ] Membatalkan laporan karena tidak lengkap
  > Salah. Tiga hasil yang berhasil jadi terbuang.
- [ ] Menerbitkan laporan seolah keempat scan berhasil, karena tiga dari empat sudah mewakili hasilnya dengan cukup baik
  > Salah. Ini menyembunyikan kekurangannya.
- [x] Menerbitkan laporan dari tiga scan dengan catatan jelas bahwa scan keamanan tidak dijalankan
  > Benar. Inilah graceful degradation.
- [ ] Mengulang semua scan dari awal
  > Salah. Scan yang berhasil tidak perlu diulang.

### Soal 5
Berapa kali subagent sebaiknya mencoba ulang sebelum melapor ke koordinator?

- [ ] Tanpa batas, sampai berhasil, karena error yang bisa diulang pasti pulih
  > Salah. Ini anti-pattern yang membuang waktu dan sumber daya.
- [ ] Tidak pernah, langsung lapor
  > Salah. Error sementara sering berhasil dengan satu atau dua percobaan ulang.
- [ ] Persis 100 kali
  > Salah. Ini terlalu banyak.
- [x] Secukupnya, misalnya 1–2 kali, lalu lapor ke koordinator dengan konteks error
  > Benar. Koordinator punya gambaran yang lebih luas untuk memutuskan.

## Let's Keep Learning

Empat alat: checkpoint, idempotensi, circuit breaker, dan graceful degradation. Berikutnya, topik Coverage & provenance membahas cara membuat laporan agent jujur tentang apa yang sudah dan belum diperiksa, dan dari mana setiap klaim berasal.
