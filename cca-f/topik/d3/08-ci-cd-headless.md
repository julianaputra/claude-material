---
id: d3-7
related: [d4-7, d3-4]
---

# CI/CD (headless)

## Why This Matters

**CI/CD** adalah pipeline otomatis yang menjalankan test, review, dan deploy setiap kali ada perubahan kode. Di pipeline tidak ada orang yang mengetik jawaban atau menyetujui izin. Kalau Claude Code dijalankan seperti biasa di sana, ia akan menunggu input selamanya dan pipeline menggantung. Mode **headless** (tanpa antarmuka interaktif) menyelesaikan masalah ini. Skenario "Claude Code untuk CI" adalah salah satu skenario ujian, dan flag-flagnya sering diuji.

## Core Concepts

### Flag -p untuk mode non-interaktif

Flag `-p` (atau `--print`) adalah flag terpenting untuk CI. Claude Code memproses prompt, mencetak hasilnya, lalu selesai.

- Tanpa `-p`, Claude Code menunggu input pengguna, sehingga pipeline menggantung
- Contoh: `claude -p "Analisis PR ini untuk masalah keamanan"`
- **`--output-format json`** menghasilkan output yang bisa dibaca mesin, misalnya untuk memasang komentar otomatis di PR
- **`--json-schema`** memvalidasi output terhadap skema JSON

### Membatasi dan menyetujui tool

Ada tiga flag tool yang mirip namanya tapi fungsinya berbeda.

- **`--tools "Read,Grep,Glob"`:** membatasi tool bawaan yang **tersedia**. Prinsip hak minimum untuk otomasi
- **`--allowedTools`:** **menyetujui di muka** tool tertentu supaya berjalan tanpa prompt izin
- **`--disallowedTools`:** menghapus atau menolak tool tertentu
- Job CI yang butuh pembatasan sekaligus tanpa prompt izin memakai `--tools` untuk membatasi dan `--allowedTools` untuk menyetujui

### Review yang efektif di CI

Dua prinsip membuat review otomatis di CI berguna, bukan berisik.

- **Sertakan temuan sebelumnya:** saat ada commit baru, kirim hasil review sebelumnya di prompt dan minta Claude hanya melaporkan masalah yang baru atau belum selesai. Tanpa ini, komentar yang sama muncul berulang kali
- **Pisahkan pembuat dan reviewer:** sesi yang menulis kode bias menyetujui kodenya sendiri. Gunakan sesi review yang independen (topik Review multi-instance)

## Jebakan Ujian

Menjalankan Claude Code di pipeline tanpa `-p`, sehingga job menggantung menunggu input. Jebakan kedua: memakai `--allowedTools` untuk membatasi tool, padahal flag itu menyetujui tool. Pembatasan memakai `--tools`. Jebakan ketiga: review oleh sesi yang sama yang menulis kodenya.

## Worked Examples

Contoh pertama memperbaiki job CI yang menggantung. Contoh kedua menghentikan komentar review yang berulang.

### Contoh 1: Job review yang menggantung

Tim menambahkan langkah `claude "Review PR ini untuk masalah keamanan"` ke pipeline. Job-nya tidak pernah selesai dan akhirnya timeout setelah satu jam.

1. **Diagnosis:** Tanpa `-p`, Claude Code berjalan dalam mode interaktif dan menunggu input yang tidak pernah datang.
2. **Tambahkan mode headless dan output mesin:** Pakai `-p` dan `--output-format json`, supaya hasilnya bisa diparse untuk komentar PR.
3. **Batasi tool-nya:** Review hanya perlu membaca, jadi tambahkan `--tools "Read,Grep,Glob"`. Job sekarang selesai dalam hitungan menit dan tidak bisa mengubah file.

```bash
claude -p "Review PR ini untuk masalah keamanan" \
  --output-format json \
  --tools "Read,Grep,Glob"
```

### Contoh 2: Komentar yang sama di setiap commit

Setiap kali developer menambah commit ke PR, review otomatis memasang ulang 12 komentar yang sama, termasuk yang sudah diperbaiki.

1. **Diagnosis:** Setiap review berjalan tanpa tahu hasil review sebelumnya, sehingga semuanya dilaporkan ulang.
2. **Sertakan temuan sebelumnya:** Kirim JSON hasil review terakhir di prompt: "Berikut temuan sebelumnya: [...]. Laporkan HANYA masalah yang baru atau yang belum diperbaiki."
3. **Tetap independen:** Review dijalankan di sesi terpisah dari sesi yang menulis kodenya. Hasilnya, komentarnya hanya berisi hal baru, dan reviewernya tidak bias.

## Kuis

### Soal 1
Kenapa job CI yang menjalankan `claude "Review PR ini"` menggantung?

- [ ] Karena Claude Code tidak bisa membaca PR yang dibuka dari fork repository
  > Salah. Claude Code bisa membaca kode di repository.
- [x] Karena tanpa `-p`, Claude Code berjalan interaktif dan menunggu input
  > Benar. Di pipeline tidak ada orang yang mengetik.
- [ ] Karena model yang dipakai terlalu kecil
  > Salah. Ini tidak berhubungan dengan model.
- [ ] Karena CI tidak mendukung Claude Code tanpa konfigurasi khusus dari Anthropic
  > Salah. Claude Code bisa dijalankan di CI dengan mode headless.

### Soal 2
Flag mana yang membatasi tool bawaan yang tersedia saat dijalankan?

- [x] `--tools "Read,Grep,Glob"`
  > Benar. Hanya tool itu yang tersedia.
- [ ] `--allowedTools`
  > Salah. Flag ini menyetujui tool di muka, bukan membatasi.
- [ ] `--output-format json`
  > Salah. Flag ini mengatur format output.
- [ ] `-p`
  > Salah. Flag ini mengaktifkan mode non-interaktif.

### Soal 3
Apa fungsi `--allowedTools`?

- [ ] Membatasi tool yang tersedia untuk Claude di sesi itu, sehingga tool lain tidak bisa dipakai
  > Salah. Itu fungsi `--tools`.
- [ ] Mengaktifkan mode headless supaya Claude Code berjalan tanpa terminal
  > Salah. Itu fungsi `-p`.
- [ ] Menghapus tool tertentu
  > Salah. Itu fungsi `--disallowedTools`.
- [x] Menyetujui tool tertentu di muka supaya berjalan tanpa prompt izin
  > Benar. Ini berbeda dengan membatasi.

### Soal 4
Review otomatis memasang ulang komentar yang sama di setiap commit. Apa perbaikannya?

- [ ] Menjalankan review hanya sekali per minggu, supaya komentar yang sama tidak muncul di setiap push
  > Salah. Masalah baru jadi terlambat ditemukan.
- [x] Menyertakan temuan sebelumnya di prompt dan meminta hanya masalah baru atau yang belum diperbaiki
  > Benar. Review jadi tahu apa yang sudah dilaporkan.
- [ ] Menaikkan `max_tokens`
  > Salah. Ini tidak berhubungan dengan duplikasi.
- [ ] Mematikan `--output-format json`
  > Salah. Format output tidak menyebabkan duplikasi.

### Soal 5
Kenapa kode yang ditulis Claude sebaiknya di-review oleh sesi terpisah?

- [ ] Karena sesi yang sama tidak bisa membaca kodenya lagi setelah file ditulis, jadi review-nya kosong
  > Salah. Sesi itu bisa membacanya.
- [ ] Karena satu sesi hanya boleh memakai satu tool, jadi Read untuk review butuh sesi yang terpisah lagi
  > Salah. Tidak ada aturan seperti itu.
- [x] Karena sesi yang menulis kode masih membawa penalarannya dan bias menyetujui kodenya sendiri
  > Benar. Reviewer independen melihat kodenya dengan mata yang segar.
- [ ] Karena CI mewajibkan dua sesi
  > Salah. Ini prinsip kualitas, bukan aturan CI.

## Let's Keep Learning

Tiga hal untuk CI: `-p` agar tidak menggantung, `--tools` untuk hak minimum, dan reviewer yang independen. Tahap berikutnya membahas konteks dan keandalan, dimulai dari topik Lost-in-the-middle.
