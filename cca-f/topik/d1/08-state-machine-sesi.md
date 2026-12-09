---
id: d1-7
related: [d1-1, d1-6]
---

# State machine & sesi

## Why This Matters

Alur kerja agent yang panjang, misalnya investigasi yang berjalan berjam-jam, bisa terhenti di tengah jalan karena crash, timeout, atau server yang di-restart. Kalau kondisinya tidak disimpan, semua pekerjaan harus diulang dari nol. Topik ini membahas dua alat. **State machine** memodelkan alur kerja supaya jelas sedang di tahap mana dan bisa dilanjutkan. **Manajemen sesi** mengatur cara melanjutkan atau mencabangkan percakapan. Keduanya muncul di soal tentang keandalan.

## Core Concepts

### Alur kerja sebagai state machine

**State machine** memodelkan alur kerja sebagai sekumpulan **state** (kondisi) dan **transisi** (perpindahan antar kondisi).

- Contoh state: `planning`, `executing`, `waiting_for_tool`, `reviewing`, `escalating`, `complete`, `failed`
- Transisi digerakkan oleh hal yang pasti: nilai `stop_reason`, hasil tool, dan hasil validasi
- **Guard** adalah prasyarat terprogram untuk sebuah transisi, misalnya "boleh pindah ke `complete` hanya kalau validasi lolos"

### Simpan state, lanjutkan setelah crash

Manfaat terbesar state machine adalah **crash recovery**: kalau state disimpan, alur kerja bisa dilanjutkan dari titik terakhir.

- Simpan state saat ini beserta data pentingnya setiap kali terjadi transisi
- Setelah crash, baca state terakhir dan lanjutkan dari sana, bukan dari awal
- Tanpa state yang disimpan, satu crash di jam ketiga berarti mengulang tiga jam kerja

### Sesi: resume dan fork

Claude Code (alat coding dari Anthropic yang dibahas di tahap berikutnya) dan Agent SDK menyimpan percakapan sebagai **sesi** yang bisa dilanjutkan atau dicabangkan.

- `claude --resume <nama-sesi>`: melanjutkan sesi sebelumnya dengan riwayat utuh. Risikonya, kalau file sudah berubah sejak sesi itu, hasil tool lama di riwayat bisa basi
- `fork_session`: membuat cabang independen dari titik yang sama. Kedua cabang mewarisi konteks sampai titik cabang, lalu berjalan terpisah, dan perubahan di satu cabang tidak kembali ke cabang lain
- Kalau hasil tool lama sudah basi, lebih baik mulai sesi baru dengan ringkasan temuan sebelumnya daripada melanjutkan sesi lama

## Jebakan Ujian

Melanjutkan sesi lama dengan `--resume` setelah banyak file berubah, sehingga Claude bekerja dengan hasil tool yang sudah basi. Jebakan lain: mengira perubahan di sebuah fork akan kembali ke sesi asal. Fork benar-benar independen.

## Worked Examples

Contoh pertama memodelkan alur refund sebagai state machine. Contoh kedua memilih antara resume, fork, dan sesi baru.

### Contoh 1: Alur refund yang tahan crash

Agent refund menangani permintaan yang butuh beberapa langkah: verifikasi, cek kebijakan, proses refund, lalu konfirmasi. Saat server di-restart, beberapa refund terproses dua kali karena alurnya dimulai ulang dari awal.

1. **Definisikan state:** `verifying` → `checking_policy` → `processing_refund` → `confirming` → `complete`, ditambah `escalating` dan `failed`.
2. **Simpan state di setiap transisi:** Setelah `process_refund` berhasil, state `confirming` disimpan bersama ID refund-nya.
3. **Lanjutkan dari state terakhir:** Setelah restart, agent membaca state `confirming` dan langsung mengirim konfirmasi. Refund tidak diproses dua kali, karena state sudah mencatat bahwa langkah itu selesai.

```text
verifying --(ID terverifikasi)--> checking_policy
checking_policy --(memenuhi syarat)--> processing_refund
checking_policy --(di luar kebijakan)--> escalating
processing_refund --(tool sukses)--> confirming --> complete
processing_refund --(error tidak bisa diulang)--> failed
```

### Contoh 2: Resume, fork, atau sesi baru?

Seorang developer menyelidiki bug autentikasi kemarin dalam sesi bernama `investigasi-auth`. Ada tiga situasi berbeda.

1. **Lanjut besok, kode tidak berubah:** Pakai `claude --resume investigasi-auth`. Riwayat dan temuannya masih valid.
2. **Ingin membandingkan dua solusi:** Pakai `fork_session` dua kali dari titik yang sama, satu untuk pendekatan A dan satu untuk pendekatan B. Keduanya berjalan terpisah tanpa saling memengaruhi.
3. **Tim sudah mengubah banyak file sejak kemarin:** Hasil baca file di riwayat lama sudah basi. Mulai sesi baru dengan "Ringkasan temuan sebelumnya: ...", lalu baca ulang file yang relevan.

## Kuis

### Soal 1
Apa manfaat terbesar memodelkan alur kerja sebagai state machine yang disimpan?

- [ ] Membuat prompt lebih pendek
  > Salah. State machine tidak berhubungan dengan panjang prompt.
- [ ] Mengurangi jumlah tool
  > Salah. Jumlah tool tidak berubah.
- [ ] Menggantikan pemeriksaan `stop_reason`
  > Salah. `stop_reason` justru menjadi penggerak transisinya.
- [x] Alur kerja bisa dilanjutkan dari titik terakhir setelah crash
  > Benar. Inilah crash recovery.

### Soal 2
Apa yang menggerakkan transisi antar state?

- [x] Hal yang pasti seperti nilai `stop_reason`, hasil tool, dan hasil validasi
  > Benar. Transisi yang pasti membuat alurnya bisa diprediksi.
- [ ] Tebakan Claude tentang tahap berikutnya, di akhir jawaban
  > Salah. Transisi tidak bergantung pada tebakan.
- [ ] Waktu, misalnya pindah state setiap lima menit
  > Salah. Waktu bukan penggerak transisi.
- [ ] Jumlah token yang terpakai
  > Salah. Token dipakai untuk anggaran, bukan untuk transisi.

### Soal 3
Apa yang terjadi pada perubahan di sebuah fork hasil `fork_session`?

- [ ] Perubahan otomatis digabung kembali ke sesi asal setelah fork selesai
  > Salah. Fork tidak menggabungkan perubahan kembali.
- [ ] Fork dihapus setelah selesai
  > Salah. Tidak ada aturan seperti itu.
- [x] Perubahan tetap di fork itu dan tidak kembali ke sesi asal
  > Benar. Fork adalah cabang yang benar-benar independen.
- [ ] Perubahan juga muncul di semua fork lain
  > Salah. Setiap fork terpisah.

### Soal 4
Banyak file sudah berubah sejak sesi investigasi kemarin. Langkah apa yang paling tepat?

- [ ] Melanjutkan dengan `--resume`, karena riwayatnya masih lengkap dan hasil tool lama masih tersimpan
  > Salah. Hasil tool di riwayat sudah basi.
- [ ] Memakai `fork_session` dari sesi lama
  > Salah. Fork tetap mewarisi hasil tool yang basi.
- [ ] Mengulang seluruh investigasi tanpa informasi apa pun
  > Salah. Temuan sebelumnya masih berguna sebagai ringkasan.
- [x] Memulai sesi baru dengan ringkasan temuan sebelumnya, lalu membaca ulang file yang relevan
  > Benar. Konteksnya segar dan temuan penting tetap terbawa.

### Soal 5
Setelah restart, agent refund memproses refund yang sama dua kali. Apa perbaikan yang tepat?

- [ ] Menambah instruksi "jangan pernah proses refund yang sama dua kali" di system prompt agent
  > Salah. Instruksi tidak tahu apa yang sudah terjadi sebelum restart.
- [x] Menyimpan state di setiap transisi dan melanjutkan dari state terakhir setelah restart
  > Benar. State mencatat bahwa refund sudah diproses.
- [ ] Menaikkan batas iterasi
  > Salah. Ini tidak berhubungan dengan restart.
- [ ] Menjalankan semua refund lewat Batch API, supaya setiap refund diproses tepat satu kali saja
  > Salah. Batch tidak menyelesaikan masalah state yang hilang.

## Let's Keep Learning

Kalau sebuah alur kerja terlalu mahal untuk diulang dari awal, simpan state-nya. Tahap berikutnya adalah MCP, dimulai dari topik MCP: tools, resources, prompts.
