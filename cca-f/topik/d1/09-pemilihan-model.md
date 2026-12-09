---
id: d1-8
related: [ds-0, d1-2]
---

# Pemilihan model

## Why This Matters

Di topik Dasar Claude API, setiap request menyebut parameter `model`. Pilihan model menentukan tiga hal sekaligus: seberapa pintar jawabannya, seberapa cepat datangnya, dan berapa biayanya per token (yang tercatat di `usage`). Ujian sering menyajikan sebuah beban kerja lalu menawarkan beberapa model sebagai jawaban. Arsitek yang baik tidak otomatis memilih model terkuat. Ia memilih model yang cukup untuk tugas itu dengan biaya yang masuk akal.

## Core Concepts

### Tiga tingkatan model

Claude tersedia dalam tiga tingkatan (tier). Makin tinggi tier-nya, makin mampu modelnya, tapi juga makin lambat dan makin mahal.

- **Haiku:** tercepat dan termurah, untuk tugas sederhana bervolume tinggi yang butuh respons cepat, seperti klasifikasi dan routing (mengarahkan pesan ke antrean yang tepat)
- **Sonnet:** seimbang antara kecepatan dan kecerdasan, menjadi andalan default untuk beban produksi standar
- **Opus:** paling mampu, untuk penalaran tersulit dan pekerjaan bertahap yang panjang, saat kemampuan lebih penting daripada biaya

### Patokan ke tier tengah

Untuk beban produksi rutin, jawaban paling aman adalah tier tengah (Sonnet). Naik atau turun tier hanya kalau soalnya memberi alasan yang jelas.

- Turun ke Haiku kalau tugasnya sederhana, volumenya sangat besar, dan kecepatan penting
- Naik ke Opus kalau tugasnya benar-benar sulit, misalnya penalaran banyak langkah yang rumit
- Biaya dihitung per token, jadi selisih harga antar tier berlipat ganda pada volume besar

## Jebakan Ujian

Soal menggambarkan beban produksi rutin, tapi salah satu opsinya menawarkan model teratas dengan alasan "kualitas terbaik". Biasanya yang benar adalah tier tengah, karena disiplin biaya. Model teratas hanya benar kalau soal menekankan penalaran yang memang sulit.

## Worked Examples

Dua contoh berikut melatih cara membaca petunjuk di soal: volume, kesulitan, dan kebutuhan kecepatan.

### Contoh 1: Mengklasifikasi 50.000 tiket support per hari

Sebuah perusahaan ingin setiap tiket masuk diberi label kategori (tagihan, pengiriman, akun, lainnya) dalam hitungan detik, supaya langsung masuk ke antrean tim yang tepat.

1. **Baca petunjuknya:** Tugasnya sederhana (memilih satu dari empat label), volumenya sangat besar, dan harus cepat.
2. **Cocokkan dengan tier:** Ketiga petunjuk itu mengarah ke Haiku, tier tercepat dan termurah untuk klasifikasi dan routing.
3. **Cek alasan naik tier:** Tidak ada penalaran rumit yang membutuhkan Sonnet atau Opus. Memakai Opus di sini membayar kemampuan yang tidak terpakai, 50.000 kali sehari.

```python
resp = client.messages.create(
    model="claude-haiku-5-5",
    max_tokens=10,
    system="Klasifikasikan tiket ke salah satu: tagihan, pengiriman, akun, lainnya. Jawab satu kata.",
    messages=[{"role": "user", "content": tiket}],
)
```

### Contoh 2: Asisten yang membantu pelanggan setiap hari

Sebuah toko online membangun asisten yang membaca pertanyaan pelanggan dan menjawab berdasarkan kebijakan toko. Opsi jawaban di soal: A) Haiku, B) Sonnet, C) Opus karena "kualitas terbaik untuk pelanggan".

1. **Baca petunjuknya:** Ini beban produksi standar. Pertanyaannya bervariasi dan butuh pemahaman yang baik, tapi bukan penalaran yang sangat sulit.
2. **Singkirkan jebakannya:** Opsi C terdengar meyakinkan, tapi soal tidak menyebut tugas yang benar-benar sulit. Opsi A bisa terlalu lemah untuk pertanyaan yang bervariasi.
3. **Pilih tier tengah:** Jawabannya B, Sonnet, andalan default untuk beban produksi. Opus baru tepat kalau soal menekankan penalaran sulit atau pekerjaan panjang yang rumit.

## Kuis

### Soal 1
Tugas apa yang paling cocok untuk Haiku?

- [x] Memberi label kategori pada puluhan ribu tiket per hari dengan cepat
  > Benar. Tugas sederhana, volume tinggi, dan butuh cepat adalah ciri khas Haiku.
- [ ] Menjawab pertanyaan pelanggan yang bervariasi berdasarkan kebijakan toko
  > Salah. Ini beban produksi standar, dan andalannya adalah Sonnet.
- [ ] Menyusun strategi bisnis multi-tahun dari ratusan dokumen internal perusahaan
  > Salah. Penalaran sulit dan panjang seperti ini adalah wilayah Opus.
- [ ] Semua tugas, karena Haiku paling murah
  > Salah. Murah saja tidak cukup kalau modelnya tidak mampu menyelesaikan tugasnya dengan baik.

### Soal 2
Soal menggambarkan beban produksi rutin. Tanpa petunjuk lain, tier mana yang paling aman dipilih?

- [x] Sonnet, tier tengah
  > Benar. Sonnet adalah andalan default untuk beban produksi standar.
- [ ] Opus, karena kualitasnya paling tinggi
  > Salah. Membayar kemampuan teratas untuk tugas rutin melanggar disiplin biaya.
- [ ] Haiku, karena paling murah
  > Salah. Haiku dipilih kalau ada petunjuk tugas sederhana bervolume tinggi, bukan sebagai default.
- [ ] Tidak bisa ditentukan tanpa mencoba ketiganya
  > Salah. Ujian mengharapkan kamu bernalar dari petunjuk di soal, dengan tier tengah sebagai patokan.

### Soal 3
Kapan Opus menjadi pilihan yang tepat?

- [ ] Saat tugasnya bervolume sangat besar
  > Salah. Volume besar justru membuat biaya per token Opus berlipat ganda.
- [ ] Saat respons harus secepat mungkin
  > Salah. Untuk kecepatan, Haiku yang tercepat.
- [ ] Saat perusahaan ingin hasil yang "terbaik" untuk semua tugas, apa pun jenis dan volumenya
  > Salah. Ini alasan yang sering dipakai opsi jebakan.
- [x] Saat tugasnya butuh penalaran yang benar-benar sulit atau pekerjaan bertahap yang panjang
  > Benar. Di situ kemampuan lebih penting daripada biaya.

### Soal 4
Kenapa selisih harga antar tier sangat terasa pada beban bervolume besar?

- [ ] Karena model mahal membatasi jumlah request per hari
  > Salah. Ini bukan soal batas request.
- [x] Karena biaya dihitung per token, sehingga selisih kecil per request berlipat ganda dengan jumlah request
  > Benar. Inilah alasan disiplin biaya penting di beban produksi.
- [ ] Karena model mahal selalu menghasilkan jawaban yang lebih panjang, sehingga jumlah token output-nya berlipat
  > Salah. Panjang jawaban diatur oleh tugas dan `max_tokens`, bukan oleh tier.
- [ ] Karena volume besar hanya bisa diproses oleh Opus, yang punya batas request paling tinggi per menit di semua tier
  > Salah. Tidak ada aturan seperti itu.

### Soal 5
Parameter mana di request yang menentukan model yang dipakai?

- [ ] `system`
  > Salah. `system` berisi instruksi umum.
- [ ] `max_tokens`
  > Salah. `max_tokens` membatasi panjang jawaban.
- [ ] `messages`
  > Salah. `messages` berisi riwayat percakapan.
- [x] `model`
  > Benar. Contohnya `model="claude-haiku-5-5"`.

## Let's Keep Learning

Ingat polanya: mulai dari tier tengah, lalu cari petunjuk di soal untuk naik atau turun. Selanjutnya, topik Apa itu tool membahas cara Claude meminta aplikasimu menjalankan fungsi.
