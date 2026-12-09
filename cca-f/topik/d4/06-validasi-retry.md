---
id: d4-5
related: [d4-4, d4-3]
---

# Validasi & retry

## Why This Matters

Di topik Desain skema, kamu belajar bahwa skema menjamin bentuk data tapi tidak menjamin isinya. Validasi di kodemu menangkap sisanya, misalnya total yang tidak sama dengan jumlah item, atau tanggal mulai yang lebih lambat dari tanggal selesai. Pertanyaan berikutnya: setelah validasi gagal, apa yang dikirim ke Claude saat mencoba lagi? Dan kapan mencoba lagi memang tidak ada gunanya? Ujian menguji kedua hal ini.

## Core Concepts

### Validasi setelah menerima output

**Validasi** adalah pemeriksaan di kodemu setelah menerima output dari Claude. Ada dua lapis pemeriksaan.

- **Struktural:** tipe data, field wajib, dan nilai enum. Sebagian besar sudah dijamin oleh skema
- **Aturan bisnis:** misalnya jumlah item sama dengan total, atau tanggal mulai sebelum tanggal selesai
- Library seperti Pydantic (Python) bisa melakukan keduanya, dan juga bisa menghasilkan skema JSON untuk tool, sehingga aturannya ditulis di satu tempat

### Retry dengan umpan balik

Saat output gagal validasi, prompt retry membawa **tiga hal**. Retry tanpa umpan balik hanya mengulang tebakan yang sama.

- **Dokumen asli**, supaya Claude bisa memeriksa ulang sumbernya
- **Output yang gagal**, supaya Claude tahu apa yang sudah ia tulis
- **Pesan error yang spesifik**, misalnya "total = 150, tapi jumlah item = 145. Periksa ulang nilainya." Ditambah instruksi untuk memperbaiki error itu saja

### Retry memperbaiki error eksekusi, bukan celah informasi

Retry berguna saat Claude salah *mengerjakan*, bukan saat informasinya memang tidak ada.

- **Retry membantu:** format salah (tanggal dalam format lain), field di tempat yang salah, salah hitung
- **Retry tidak membantu:** informasinya tidak ada di dokumen sumber, atau datanya ada di dokumen lain yang tidak diberikan
- Untuk celah informasi, solusinya adalah skema nullable (topik Desain skema), bukan retry berkali-kali

## Jebakan Ujian

Opsi yang menambah jumlah retry untuk data yang memang tidak ada di dokumen. Retry berapa kali pun tidak akan memunculkan informasi yang tidak ada. Jawaban yang benar adalah field nullable yang bisa diisi `null`.

## Worked Examples

Contoh pertama membangun retry yang efektif. Contoh kedua membedakan error yang bisa dan tidak bisa diperbaiki dengan retry.

### Contoh 1: Total faktur yang tidak cocok

Validasi aturan bisnis menemukan bahwa `total` hasil ekstraksi (150) tidak sama dengan jumlah `line_items` (145).

1. **Susun prompt retry:** Sertakan teks faktur asli, JSON hasil ekstraksi sebelumnya, dan pesan "Field 'total' = 150, tapi jumlah line_items = 145. Periksa ulang nilainya."
2. **Batasi perbaikannya:** Tambahkan "Perbaiki hanya error ini. Jangan ubah field lain." Ini mencegah Claude mengubah data yang sudah benar.
3. **Validasi lagi:** Jalankan validasi yang sama pada hasil retry. Batasi jumlah retry (misalnya 2 kali). Kalau tetap gagal, arahkan ke review manusia.

```python
for attempt in range(2):
    errors = validate(data)              # cek struktur + aturan bisnis
    if not errors:
        break
    data = extract(f"""Dokumen asli:
{doc}

Hasil sebelumnya:
{json.dumps(data)}

Error validasi:
{errors}

Perbaiki hanya error di atas. Jangan ubah field lain.""")
else:
    send_to_human_review(doc, data, errors)
```

### Contoh 2: Field yang terus gagal setelah 5 kali retry

Pipeline mengekstrak `tax_id` dari kontrak. Untuk beberapa kontrak, validasi terus gagal karena `tax_id` kosong, bahkan setelah 5 kali retry.

1. **Periksa dokumen sumbernya:** Kontrak-kontrak itu memang tidak mencantumkan nomor pajak. Ini celah informasi, bukan error eksekusi.
2. **Hentikan retry yang sia-sia:** Setiap retry hanya membuang biaya, atau lebih buruk lagi, mendorong Claude mengarang nomor pajak.
3. **Perbaiki skemanya:** Jadikan `tax_id` nullable, lalu tangani `null` di sistem hilir, misalnya dengan menandai kontrak untuk dilengkapi manual.

## Kuis

### Soal 1
Apa saja yang harus dibawa oleh prompt retry setelah validasi gagal?

- [ ] Hanya instruksi "coba lagi"
  > Salah. Tanpa umpan balik, Claude hanya mengulang tebakan yang sama.
- [x] Dokumen asli, output yang gagal, dan pesan error yang spesifik
  > Benar. Ketiganya memberi Claude bahan untuk memperbaiki dengan tepat.
- [ ] Hanya pesan error
  > Salah. Claude juga butuh dokumen asli dan output sebelumnya.
- [ ] Prompt yang sama persis dengan percobaan pertama, karena output model berbeda setiap kali dijalankan
  > Salah. Hasilnya kemungkinan besar sama.

### Soal 2
Kasus mana yang bisa diperbaiki dengan retry?

- [x] Tanggal ditulis dalam format yang salah
  > Benar. Ini error eksekusi, dan Claude bisa memperbaikinya.
- [ ] Nomor pajak tidak dicantumkan di kontrak
  > Salah. Ini celah informasi, dan retry tidak bisa memunculkannya.
- [ ] Datanya ada di dokumen lain yang tidak diberikan
  > Salah. Claude tidak bisa membaca dokumen yang tidak dikirim.
- [ ] Dokumen sumbernya kosong
  > Salah. Tidak ada informasi untuk diekstrak.

### Soal 3
Validasi `tax_id` terus gagal karena kontraknya memang tidak mencantumkan nomor pajak. Apa solusi yang tepat?

- [ ] Menaikkan jumlah retry menjadi 10
  > Salah. Retry tidak memunculkan informasi yang tidak ada.
- [ ] Menulis "jangan pernah kosongkan tax_id" di prompt
  > Salah. Ini mendorong Claude mengarang nomor pajak.
- [ ] Mengganti ke model yang lebih besar
  > Salah. Model mana pun tidak bisa menemukan data yang tidak ada.
- [x] Menjadikan `tax_id` nullable dan menangani `null` di sistem hilir
  > Benar. Skema menyerap celah informasi dengan jujur.

### Soal 4
Kenapa prompt retry sebaiknya berisi "perbaiki hanya error ini"?

- [ ] Supaya prompt lebih pendek
  > Salah. Tujuannya bukan panjang prompt.
- [ ] Karena API membatasi jumlah perubahan dalam satu request retry
  > Salah. Tidak ada batasan seperti itu.
- [x] Supaya Claude tidak mengubah field lain yang sudah benar
  > Benar. Perbaikan tetap terarah.
- [ ] Supaya Claude tidak perlu membaca dokumen asli lagi dan cukup fokus ke pesan error
  > Salah. Dokumen asli tetap dibutuhkan untuk memperbaiki error.

### Soal 5
Retry sudah dilakukan dua kali dan validasi tetap gagal. Langkah yang wajar berikutnya?

- [ ] Retry terus sampai berhasil
  > Salah. Ini bisa berputar tanpa akhir dan membuang biaya.
- [x] Mengarahkan dokumen itu ke review manusia dengan catatan error-nya
  > Benar. Batas retry ditambah jalur ke manusia mencegah loop yang sia-sia.
- [ ] Menyimpan data yang gagal validasi seolah valid
  > Salah. Data yang salah akan merusak sistem hilir.
- [ ] Menghapus aturan validasinya
  > Salah. Masalahnya tidak hilang, hanya disembunyikan.

## Let's Keep Learning

Pertanyaan kuncinya: apakah Claude salah *mengerjakan*, atau informasinya memang *tidak ada*? Yang pertama diperbaiki dengan retry, yang kedua dengan skema. Berikutnya, topik Batch API membahas cara memproses ribuan dokumen dengan setengah biaya.
