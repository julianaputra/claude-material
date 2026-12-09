---
id: d1-2
related: [d1-0, d1-8]
---

# Token budget

## Why This Matters

Di topik Agentic loop, kamu melihat bahwa riwayat bertambah panjang di setiap putaran, karena seluruh riwayat dikirim ulang setiap kali. Artinya biaya setiap panggilan berikutnya makin mahal. Loop yang berjalan lama, misalnya agent riset yang memanggil puluhan tool, bisa menghabiskan biaya besar tanpa ada yang sadar. **Token budget** adalah batas jumlah token untuk satu tugas. Ujian menguji satu prinsip: batas itu ditegakkan oleh kodemu, bukan diserahkan ke Claude.

## Core Concepts

### Menghitung pemakaian dari usage

Setiap respons membawa field `usage` (dari topik Dasar Claude API) berisi `input_tokens` dan `output_tokens`. Kodemu menjumlahkan keduanya dari setiap respons untuk mengetahui total pemakaian tugas itu.

- Hitung kumulatif: tambahkan `input_tokens + output_tokens` setelah setiap panggilan
- `input_tokens` naik setiap putaran karena riwayat makin panjang, jadi panggilan terakhir biasanya yang paling mahal
- Hitungan ini terjadi di kodemu, di luar model

### Peringatan lunak di sekitar 80%

Saat total pemakaian mencapai sekitar 80% anggaran, kodemu menyisipkan pesan ke riwayat yang meminta Claude merangkum temuannya dan menutup tugas dalam satu atau dua putaran berikutnya.

- Tujuannya memberi kesempatan menutup dengan rapi, bukan berhenti mendadak
- Pesan ini hanya instruksi, jadi Claude belum tentu langsung berhenti
- Karena itu peringatan lunak selalu butuh pasangan: batas keras

### Batas keras di 100%

Saat total pemakaian melewati anggaran, kodemu memutus loop secara langsung, apa pun yang sedang dilakukan Claude.

- Ini **penghentian terprogram**: keputusan ada di kode, sehingga pasti terjadi
- Jangan pernah mengandalkan Claude untuk berhenti sendiri saat anggaran habis, karena Claude tidak melihat hitungan biayamu
- Batas keras melengkapi `stop_reason`: `stop_reason` untuk selesai secara wajar, batas keras untuk mencegah biaya tak terkendali

## Jebakan Ujian

Opsi yang mengandalkan Claude untuk berhenti sendiri, misalnya "tambahkan instruksi di system prompt agar berhenti saat token hampir habis". Instruksi seperti itu tidak menjamin apa pun. Jawaban yang benar memakai peringatan lunak ditambah batas keras yang ditegakkan di kode.

## Worked Examples

Contoh pertama membangun anggaran dari nol. Contoh kedua menunjukkan kenapa instruksi saja tidak cukup.

### Contoh 1: Memasang anggaran 100.000 token di agent riset

Agent riset kadang berjalan puluhan putaran untuk topik yang luas. Tim ingin setiap tugas dibatasi 100.000 token.

1. **Hitung setelah setiap panggilan:** Setelah setiap `messages.create`, tambahkan `usage.input_tokens + usage.output_tokens` ke variabel `total`.
2. **Peringatan di 80%:** Saat `total` melewati 80.000, sisipkan pesan `user` berisi "PERINGATAN ANGGARAN: rangkum temuanmu dan tutup tugas." Claude jadi punya kesempatan menulis ringkasan.
3. **Putus di 100%:** Saat `total` melewati 100.000, kode langsung keluar dari loop dan menyimpan apa pun yang sudah ada. Keputusan ini tidak menunggu Claude.

```python
MAX_TOKENS = 100_000
total = 0
while True:
    resp = client.messages.create(...)
    total += resp.usage.input_tokens + resp.usage.output_tokens
    if total > MAX_TOKENS:
        break                                  # batas keras, ditegakkan kode
    if total > MAX_TOKENS * 0.8:
        messages.append({"role": "user",
            "content": "PERINGATAN ANGGARAN: rangkum temuanmu dan tutup tugas."})
    ...
```

### Contoh 2: Tagihan membengkak meski ada instruksi

Sebuah tim menulis di system prompt: "Jangan memakai lebih dari 50.000 token." Tagihan bulan itu tetap membengkak karena beberapa tugas berjalan sampai ratusan ribu token.

1. **Pahami kenapa gagal:** Claude tidak menghitung token yang sudah terpakai di panggilan-panggilan sebelumnya. Instruksi di prompt hanya harapan, bukan aturan yang pasti dijalankan.
2. **Pindahkan batas ke kode:** Hitung `usage` di setiap respons dan putus loop saat melewati 50.000. Sekarang batasnya pasti ditegakkan.
3. **Tambahkan peringatan lunak:** Sisipkan pesan penutup di sekitar 40.000 (80%) supaya kebanyakan tugas sempat selesai dengan rapi sebelum batas keras.

## Kuis

### Soal 1
Dari mana kodemu tahu berapa token yang sudah terpakai?

- [ ] Dengan bertanya ke Claude di setiap putaran berapa token yang sudah dipakai sejauh ini
  > Salah. Claude tidak melihat hitungan biayamu, dan jawabannya tidak bisa dijadikan pegangan.
- [x] Dengan menjumlahkan `usage.input_tokens + usage.output_tokens` dari setiap respons yang diterima
  > Benar. Hitungannya dilakukan oleh kodemu, di luar model.
- [ ] Dari nilai `max_tokens` di request
  > Salah. `max_tokens` adalah batas per jawaban, bukan pemakaian sebenarnya.
- [ ] Dari panjang teks jawaban terakhir
  > Salah. Panjang satu jawaban tidak mencerminkan total pemakaian, terutama input yang terus bertambah.

### Soal 2
Kenapa panggilan-panggilan terakhir dalam loop panjang biasanya paling mahal?

- [ ] Karena Claude menulis jawaban yang makin panjang di setiap putaran, sehingga `output_tokens` naik
  > Salah. Panjang jawaban tidak selalu naik.
- [ ] Karena harga token naik setiap putaran
  > Salah. Harga per token tetap.
- [x] Karena riwayat yang dikirim makin panjang, sehingga `input_tokens` terus naik
  > Benar. API stateless, jadi seluruh riwayat dikirim ulang setiap putaran.
- [ ] Karena tool dijalankan berkali-kali
  > Salah. Menjalankan tool terjadi di kodemu dan tidak dihitung sebagai token Claude.

### Soal 3
Apa fungsi peringatan lunak di sekitar 80% anggaran?

- [ ] Menghentikan loop secara pasti
  > Salah. Itu fungsi batas keras.
- [ ] Menaikkan anggaran secara otomatis kalau tugasnya ternyata lebih besar dari perkiraan
  > Salah. Anggaran tidak berubah.
- [ ] Menggantikan pemeriksaan `stop_reason`
  > Salah. `stop_reason` tetap dipakai untuk selesai secara wajar.
- [x] Memberi Claude kesempatan merangkum dan menutup tugas dengan rapi
  > Benar. Karena hanya instruksi, ia tetap butuh batas keras sebagai pasangan.

### Soal 4
Tim menulis "Jangan memakai lebih dari 50.000 token" di system prompt, tapi biaya tetap membengkak. Apa perbaikan yang tepat?

- [ ] Menulis instruksi batasnya dengan huruf kapital di system prompt supaya lebih tegas
  > Salah. Instruksi yang lebih tegas tetap tidak menjamin apa pun.
- [ ] Mengganti ke model yang lebih kecil
  > Salah. Ini bisa menurunkan biaya, tapi tetap tidak ada batas yang ditegakkan.
- [x] Menghitung `usage` di kode dan memutus loop saat melewati 50.000
  > Benar. Batas keras di kode pasti ditegakkan, tidak seperti instruksi.
- [ ] Menurunkan `max_tokens` setiap request
  > Salah. Ini membatasi panjang jawaban per request, bukan total satu tugas, dan bisa memotong jawaban.

### Soal 5
Bagaimana hubungan batas keras dengan `stop_reason`?

- [x] Saling melengkapi: `stop_reason` untuk selesai secara wajar, batas keras untuk mencegah biaya tak terkendali
  > Benar. Keduanya menjawab pertanyaan yang berbeda.
- [ ] Batas keras menggantikan `stop_reason`, karena loop cukup berhenti saat anggaran token yang ditentukan sudah habis
  > Salah. Tanpa `stop_reason`, loop tidak tahu kapan tugas selesai secara wajar.
- [ ] `stop_reason` membuat batas keras tidak perlu, karena Claude pasti berhenti sendiri dengan `end_turn` pada akhirnya
  > Salah. Loop bisa terus meminta tool tanpa pernah mencapai `end_turn`.
- [ ] Keduanya hanya dipakai di model Opus
  > Salah. Prinsipnya berlaku untuk semua model.

## Let's Keep Learning

Pola yang perlu diingat: hitung di kode, peringatkan di 80%, putus di 100%. Tahap berikutnya pindah ke desain tool, dimulai dari topik Deskripsi tool = routing.
