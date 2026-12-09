---
id: d1-5
related: [d1-4, d1-6]
---

# Paralel, sekuensial, hybrid

## Why This Matters

Di topik Subagent & tool Task, kamu belajar cara koordinator memanggil subagent. Saat ada beberapa subagent, koordinator harus memutuskan apakah mereka dijalankan bersamaan atau bergantian. Keputusan ini menentukan kecepatan sistem, dan kalau salah, bisa menentukan apakah hasilnya benar. Ujian menyajikan alur kerja dan bertanya pola mana yang tepat. Kuncinya selalu satu: **ketergantungan data**.

## Core Concepts

### Sekuensial: langkah berikutnya butuh hasil sebelumnya

**Sekuensial** berarti subagent dijalankan satu per satu, karena setiap langkah membutuhkan output langkah sebelumnya.

- Contoh: riset → analisis → rekomendasi. Analisis tidak bisa dimulai sebelum riset selesai
- Koordinator menunggu langkah A selesai, lalu mengirim hasilnya secara eksplisit ke prompt langkah B
- Lebih lambat, tapi memang tidak ada cara lain kalau datanya saling bergantung

### Paralel: tugas yang saling lepas

**Paralel** berarti beberapa subagent dijalankan bersamaan, karena tugas-tugasnya tidak saling membutuhkan.

- Contoh: scan lima repository sekaligus. Hasil scan repo A tidak dibutuhkan untuk scan repo B
- Caranya: koordinator memanggil beberapa `Task` **dalam satu respons**, dan semuanya berjalan bersamaan
- Hasilnya digabung setelah semua selesai. Subagent yang gagal diabaikan, bukan menghancurkan hasil yang lain

### Hybrid: campuran keduanya

**Hybrid** menggabungkan keduanya saat sebagian langkah independen dan sebagian bergantung.

- Contoh: scan paralel lima repo → gabungkan temuan (sekuensial) → tulis laporan akhir
- Tentukan polanya per langkah: "apakah langkah ini butuh hasil langkah lain?"
- Kebanyakan sistem nyata berbentuk hybrid

## Jebakan Ujian

Dua arah. (1) Menjalankan secara berurutan tugas yang sebenarnya independen, sehingga sistemnya lambat tanpa alasan. (2) Memparalelkan tugas yang saling bergantung, sehingga langkah berikutnya berjalan tanpa data yang dibutuhkannya.

## Worked Examples

Contoh pertama mempercepat sistem yang terlalu berurutan. Contoh kedua merancang alur hybrid.

### Contoh 1: Audit keamanan yang terlalu lambat

Koordinator mengaudit lima repository dengan memanggil satu subagent scan, menunggu hasilnya, lalu memanggil scan berikutnya. Audit butuh 50 menit, 10 menit per repo.

1. **Periksa ketergantungannya:** Apakah scan repo B butuh hasil scan repo A? Tidak. Kelima scan saling lepas.
2. **Ubah ke paralel:** Koordinator memanggil lima `Task` dalam satu respons. Kelimanya berjalan bersamaan.
3. **Gabungkan dengan toleran:** Setelah semuanya kembali, temuan digabung. Kalau satu scan gagal, hasilnya dicatat sebagai gagal dan empat sisanya tetap dipakai. Audit kini selesai dalam waktu sekitar satu scan.

```python
# Paralel: subtugas independen, dijalankan bersamaan, digabung sekali
prompts = [scanner_prompt(repo, findings_schema) for repo in repos]
results = run_subagents_parallel(prompts, timeout_s=300)
merged  = merge_findings([r for r in results if r is not None])  # toleran gagal

# Sekuensial: B butuh output A, jadi A selesai dulu
outline = run_subagent(outline_prompt(document))
draft   = run_subagent(draft_prompt(document, outline))  # outline dikirim eksplisit
```

### Contoh 2: Laporan riset pasar

Koordinator harus membuat laporan pasar dari tiga sumber: data penjualan, ulasan pelanggan, dan berita kompetitor.

1. **Langkah independen:** Analisis ketiga sumber tidak saling membutuhkan, jadi tiga subagent analisis dijalankan paralel.
2. **Langkah yang bergantung:** Sintesis membutuhkan ketiga hasil analisis, jadi baru dimulai setelah semuanya selesai. Ketiga hasil dikirim secara eksplisit ke prompt subagent sintesis.
3. **Langkah akhir:** Penulisan laporan membutuhkan hasil sintesis, jadi berjalan paling akhir. Polanya: paralel → sekuensial → sekuensial, yaitu hybrid.

## Kuis

### Soal 1
Apa pertanyaan kunci untuk memilih antara paralel dan sekuensial?

- [ ] Berapa banyak subagent yang tersedia?
  > Salah. Jumlah subagent tidak menentukan polanya.
- [ ] Model apa yang dipakai?
  > Salah. Pilihan model tidak menentukan urutan.
- [x] Apakah sebuah langkah membutuhkan hasil langkah lain?
  > Benar. Ketergantungan data menentukan polanya.
- [ ] Berapa besar anggaran tokennya?
  > Salah. Anggaran tidak menentukan urutan.

### Soal 2
Bagaimana koordinator menjalankan beberapa subagent secara paralel?

- [x] Dengan memanggil beberapa `Task` dalam satu respons
  > Benar. Semuanya lalu berjalan bersamaan.
- [ ] Dengan membuat beberapa koordinator
  > Salah. Satu koordinator cukup.
- [ ] Dengan meminta subagent saling memanggil, sehingga pekerjaannya menyebar
  > Salah. Subagent tidak berkomunikasi langsung.
- [ ] Dengan menaikkan `max_tokens`
  > Salah. Ini tidak berhubungan dengan paralelisme.

### Soal 3
Alur riset → analisis → rekomendasi sebaiknya dijalankan dengan pola apa?

- [ ] Paralel, supaya lebih cepat
  > Salah. Analisis butuh hasil riset, jadi tidak bisa berjalan bersamaan.
- [ ] Acak, sesuai pilihan koordinator di setiap putaran
  > Salah. Urutannya ditentukan oleh ketergantungan data.
- [ ] Hybrid, karena gabungan paralel dan sekuensial selalu lebih baik dari salah satunya
  > Salah. Hybrid dipakai kalau ada campuran langkah independen dan bergantung.
- [x] Sekuensial, karena setiap langkah butuh output langkah sebelumnya
  > Benar. Datanya mengalir dari satu langkah ke langkah berikutnya.

### Soal 4
Lima scan repository dijalankan satu per satu, dan audit butuh 50 menit. Apa perbaikannya?

- [ ] Mengganti ke model yang lebih cepat
  > Salah. Ini membantu sedikit, tapi masalah utamanya adalah pola eksekusi.
- [ ] Menggabungkan kelima repo ke satu prompt raksasa
  > Salah. Ini menimbulkan attention dilution.
- [x] Menjalankan kelima scan secara paralel, karena saling lepas
  > Benar. Total waktunya kira-kira sama dengan satu scan.
- [ ] Mengurangi jumlah repo yang di-scan
  > Salah. Audit jadi tidak lengkap.

### Soal 5
Dalam eksekusi paralel, satu dari lima subagent gagal. Penanganan yang tepat?

- [ ] Membatalkan semua hasil dan mengulang dari awal, supaya laporannya tidak setengah jadi
  > Salah. Hasil yang berhasil terbuang percuma.
- [x] Mencatat kegagalannya dan tetap memakai hasil dari subagent yang berhasil
  > Benar. Kegagalan satu subagent tidak boleh menghancurkan hasil yang lain.
- [ ] Mengabaikannya tanpa mencatat apa pun, karena hasil yang lain sudah cukup
  > Salah. Laporan akhir harus jujur bahwa ada bagian yang gagal.
- [ ] Menghentikan koordinator
  > Salah. Koordinator justru harus menangani kegagalan itu.

## Let's Keep Learning

Gambar alurnya sebagai panah data: kalau ada panah dari A ke B, jalankan berurutan; kalau tidak ada, jalankan bersamaan. Berikutnya, topik Dekomposisi tugas membahas siapa yang menentukan langkah-langkah itu: kamu di awal, atau koordinator saat berjalan.
