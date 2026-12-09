---
id: d1-3
related: [d2-1, d1-4]
---

# Hub-and-spoke

## Why This Matters

Di topik Jumlah tool per agent, kamu belajar bahwa kebutuhan yang terlalu besar untuk satu agent dipecah ke beberapa **subagent**. Pertanyaannya sekarang: bagaimana subagent-subagent itu bekerja sama? **Hub-and-spoke** adalah arsitektur multi-agent utama di ujian, seperti roda sepeda: satu poros di tengah (hub) dan jari-jari ke luar (spoke). Skenario sistem riset multi-agent hampir seluruhnya berdiri di atas aturan-aturan arsitektur ini.

## Core Concepts

### Koordinator mengatur semua komunikasi

Di hub-and-spoke, satu agent **koordinator** (hub) menerima tugas, membaginya, mengirim bagian-bagiannya ke subagent (spoke), lalu menggabungkan hasilnya.

- Subagent **tidak pernah** berbicara langsung satu sama lain. Semua lewat koordinator
- Koordinator memecah tugas, memilih subagent, mendelegasikan, menggabungkan hasil, dan menangani error
- Karena semua lewat satu titik, alurnya mudah dipantau dan error-nya mudah dikendalikan

### Konteks subagent terisolasi

Setiap subagent punya **jendela konteks terisolasi**. Ia tidak mewarisi riwayat percakapan koordinator.

- Subagent hanya tahu apa yang dikirim di prompt-nya, sama seperti panggilan API baru (ingat: API stateless)
- Semua yang dibutuhkan subagent harus dikirim **secara eksplisit**: dokumen, hasil sebelumnya, dan format output
- Kirim konteks secukupnya, bukan seluruh riwayat koordinator

### Kapan memakai hub-and-spoke

Arsitektur ini cocok untuk pekerjaan kompleks yang mencakup beberapa bidang. Untuk tugas sederhana di satu bidang, satu agent sudah cukup.

- **Kegagalan terisolasi:** satu subagent crash tidak menjatuhkan koordinator atau subagent lain
- **Tool terbatas:** setiap subagent memegang 4–5 tool yang relevan, sehingga pemilihan tool tetap akurat
- **Mudah berkembang:** kemampuan baru ditambahkan sebagai subagent baru, tanpa membongkar agent yang sudah ada

## Jebakan Ujian

Mengirim seluruh riwayat koordinator ke setiap subagent "supaya tidak ada yang terlewat", atau berasumsi subagent otomatis tahu konteks koordinator. Jawaban yang benar hampir selalu: kirim konteks minimum yang benar-benar dibutuhkan, secara eksplisit di prompt subagent.

## Worked Examples

Contoh pertama menelusuri alur sistem riset. Contoh kedua mendiagnosis subagent yang "tidak tahu apa-apa".

### Contoh 1: Sistem riset dengan tiga subagent

Pengguna meminta laporan tentang dampak AI pada industri logistik. Sistemnya punya koordinator dan tiga subagent: pencarian, analisis dokumen, dan penulisan laporan.

1. **Koordinator memecah tugas:** Ia memutuskan perlu mencari sumber, menganalisis temuan, lalu menulis laporan. Setiap bagian dikirim ke subagent yang tepat.
2. **Data dioper secara eksplisit:** Subagent analisis menerima daftar sumber hasil pencarian di prompt-nya, karena ia tidak bisa melihat percakapan subagent pencarian.
3. **Kegagalan terisolasi:** Satu sumber gagal dianalisis karena timeout. Koordinator mencatatnya dan tetap meneruskan sumber lain ke subagent penulis. Sistemnya tidak runtuh.

```text
             Koordinator
           /      |      \
   Pencarian   Analisis   Penulisan
  (web_search) (read_doc) (format_report)
```

### Contoh 2: Subagent yang menulis ringkasan kosong

Subagent penulis menghasilkan laporan yang isinya umum dan tidak menyebut satu pun temuan riset. Prompt yang dikirim koordinator hanya: "Tulis laporan berdasarkan temuan tadi."

1. **Diagnosis:** "Temuan tadi" ada di riwayat koordinator. Subagent penulis punya konteks terisolasi, jadi ia tidak pernah melihat temuan itu.
2. **Perbaiki prompt-nya:** Kirim temuan secara eksplisit: "Tulis laporan berdasarkan temuan berikut: [daftar temuan lengkap dengan sumbernya]. Format: [struktur laporan]."
3. **Jangan berlebihan:** Tidak perlu mengirim seluruh riwayat koordinator, cukup temuan dan format yang dibutuhkan. Konteks yang ramping juga lebih murah dan lebih fokus.

## Kuis

### Soal 1
Di arsitektur hub-and-spoke, bagaimana subagent berkomunikasi satu sama lain?

- [ ] Langsung, lewat pesan antar subagent
  > Salah. Subagent tidak pernah berbicara langsung.
- [x] Lewat koordinator, yang mengatur semua komunikasi
  > Benar. Semua aliran data melewati hub.
- [ ] Lewat riwayat bersama yang dibaca dan ditulis oleh semua subagent
  > Salah. Setiap subagent punya konteks terisolasi.
- [ ] Tidak perlu berkomunikasi, karena semuanya otomatis tersinkron
  > Salah. Tidak ada sinkronisasi otomatis.

### Soal 2
Subagent menghasilkan laporan umum karena prompt-nya hanya "Tulis laporan berdasarkan temuan tadi". Apa penyebabnya?

- [x] Subagent punya konteks terisolasi dan tidak pernah melihat "temuan tadi"
  > Benar. Semua yang dibutuhkan subagent harus dikirim secara eksplisit.
- [ ] Koordinator lupa memberikan tool pencarian, sehingga subagent tidak bisa menemukan temuannya
  > Salah. Masalahnya ada di data, bukan tool.
- [ ] Subagent memakai model yang terlalu kecil untuk memahami instruksi singkat itu
  > Salah. Model mana pun tidak bisa memakai data yang tidak dikirim.
- [ ] Subagent menolak tugasnya
  > Salah. Ia tetap menulis, hanya tanpa data.

### Soal 3
Berapa banyak konteks yang sebaiknya dikirim ke subagent?

- [ ] Seluruh riwayat koordinator, supaya tidak ada informasi penting yang terlewat oleh subagent
  > Salah. Ini boros dan membuat subagent kurang fokus.
- [ ] Tidak ada, karena subagent otomatis mewarisi seluruh konteks dan riwayat milik koordinatornya
  > Salah. Subagent tidak mewarisi apa pun.
- [ ] Hanya nama tugasnya
  > Salah. Subagent butuh data dan format untuk bekerja.
- [x] Konteks minimum yang benar-benar dibutuhkan untuk tugasnya, dikirim secara eksplisit
  > Benar. Ramping, fokus, dan lengkap untuk tugas itu.

### Soal 4
Satu subagent crash karena timeout. Apa yang terjadi di hub-and-spoke yang dirancang dengan baik?

- [x] Koordinator mencatat kegagalannya, dan subagent lain tetap berjalan
  > Benar. Kegagalan terisolasi ke satu subagent.
- [ ] Seluruh sistem berhenti
  > Salah. Ini justru yang dicegah oleh hub-and-spoke.
- [ ] Semua subagent diulang dari awal supaya hasilnya konsisten satu sama lain
  > Salah. Pekerjaan yang berhasil tidak perlu diulang.
- [ ] Subagent lain otomatis mengambil alih tugasnya tanpa perlu diatur koordinator
  > Salah. Keputusan seperti itu diambil oleh koordinator, bukan terjadi otomatis.

### Soal 5
Kapan satu agent sudah cukup, tanpa hub-and-spoke?

- [ ] Saat pekerjaan mencakup banyak bidang dengan belasan tool
  > Salah. Ini justru kasus yang tepat untuk hub-and-spoke.
- [ ] Saat beberapa tugas bisa dikerjakan bersamaan
  > Salah. Paralelisme adalah salah satu kekuatan hub-and-spoke.
- [x] Saat tugasnya sederhana dan hanya di satu bidang
  > Benar. Multi-agent untuk tugas sederhana hanya menambah kerumitan.
- [ ] Tidak pernah, karena multi-agent selalu lebih baik
  > Salah. Multi-agent punya biaya koordinasi.

## Let's Keep Learning

Dua aturan yang harus melekat: semua lewat koordinator, dan subagent hanya tahu apa yang dikirim ke prompt-nya. Berikutnya, topik Subagent & tool Task membahas cara koordinator benar-benar memanggil subagent.
