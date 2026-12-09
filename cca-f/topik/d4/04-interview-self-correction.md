---
id: d4-3
related: [d4-2, d4-7]
---

# Interview & self-correction

## Why This Matters

Di topik Prompt chaining, kamu belajar memecah tugas menjadi beberapa langkah. Topik ini membahas dua pola yang memakai langkah tambahan. **Interview pattern** menambahkan langkah *sebelum* bekerja: Claude bertanya dulu. **Self-correction** menambahkan langkah *sesudah* bekerja: Claude memeriksa hasilnya terhadap kriteria. Kedua pola ini muncul di soal skenario, dan jebakannya selalu sama: mencoba menyelipkan langkah tambahan itu ke prompt awal.

## Core Concepts

### Interview pattern: bertanya sebelum bekerja

Alih-alih menebak apa yang dibutuhkan, kamu menyuruh Claude bertanya. Contohnya: "Sebelum menyusun rencana migrasi, ajukan maksimal lima pertanyaan tentang batasan yang tidak bisa kamu simpulkan dari repository."

- Cocok saat kebutuhannya ada di kepala manusia, bukan di dokumen
- Cocok untuk domain yang asing (keuangan, kesehatan, hukum) atau tugas dengan banyak pendekatan yang sama-sama masuk akal
- Lebih baik daripada prompt panjang yang menebak-nebak lalu salah tebak

### Self-correction sebagai langkah terpisah

Setelah hasil dibuat, sebuah prompt lanjutan meminta Claude memeriksa hasil itu terhadap **kriteria yang disebut jelas**. Contohnya: "Periksa hasil ekstraksi di atas terhadap skema. Sebutkan field yang nilainya tidak didukung langsung oleh teks sumber, lalu tulis JSON yang sudah diperbaiki."

- Pemeriksaan terpisah dengan kriteria yang jelas berhasil menangkap kesalahan nyata
- Instruksi yang sama, kalau diselipkan ke prompt awal ("cek ulang pekerjaanmu"), sebagian besar tidak berpengaruh
- Variasi lain: minta Claude mengekstrak nilai yang tertulis sekaligus nilai hasil hitungan. Kalau keduanya berbeda, tandai sebagai konflik

### Batas self-correction

Self-correction terhadap *kriteria* membantu. Tapi meminta Claude menilai *kualitas secara umum* hasilnya sendiri, dalam percakapan yang sama, tetap bias.

- Claude masih membawa penalaran yang menghasilkan output itu, sehingga cenderung membenarkannya
- Untuk review kualitas yang sesungguhnya, gunakan instance terpisah (topik Review multi-instance)
- Pola praktisnya: kriteria spesifik untuk self-correction, dan reviewer independen untuk penilaian kualitas

## Jebakan Ujian

Menambahkan "periksa ulang pekerjaanmu" ke prompt awal sebagai solusi untuk hasil yang sering salah. Pemeriksaan harus menjadi langkah terpisah dengan kriteria yang disebut jelas.

## Worked Examples

Contoh pertama memakai interview pattern. Contoh kedua menambahkan langkah self-correction.

### Contoh 1: Merancang caching untuk API

Seorang developer meminta Claude menambahkan caching ke API di project-nya. Hasil pertama memakai strategi yang tidak sesuai kebutuhan tim, karena Claude menebak.

1. **Kenali masalahnya:** Pilihan seperti strategi invalidasi atau cache per pengguna bergantung pada kebutuhan yang hanya diketahui tim. Informasinya tidak ada di kode.
2. **Minta Claude bertanya dulu:** "Sebelum mengimplementasikan caching, ajukan pertanyaan tentang hal yang tidak bisa kamu simpulkan dari kode."
3. **Lihat hasilnya:** Claude bertanya: TTL atau berbasis event? Apakah data basi boleh ditampilkan saat cache mati? Per pengguna atau global? Setelah dijawab, implementasinya sesuai kebutuhan sejak percobaan pertama.

### Contoh 2: Ekstraksi faktur dengan total yang tidak cocok

Pipeline mengekstrak data faktur. Kadang `total` yang diekstrak tidak sama dengan jumlah item, dan tidak ada yang sadar.

1. **Tolak solusi yang lemah:** Menambahkan "pastikan totalnya benar" ke prompt ekstraksi hampir tidak berpengaruh.
2. **Ekstrak dua nilai:** Minta `stated_total` (yang tertulis di faktur) dan `calculated_total` (jumlah item), plus `conflict_detected`.
3. **Tambah langkah pemeriksaan terpisah:** Prompt kedua memeriksa hasil terhadap skema dan teks sumber, lalu menandai field yang tidak didukung sumber. Kalau `conflict_detected` bernilai `true`, kodemu bisa menanganinya, misalnya dengan review manusia.

```json
{
  "stated_total": 150.00,
  "calculated_total": 145.00,
  "conflict_detected": true,
  "line_items": [
    {"name": "Widget A", "price": 75.00},
    {"name": "Widget B", "price": 70.00}
  ]
}
```

## Kuis

### Soal 1
Kapan interview pattern paling cocok dipakai?

- [x] Saat kebutuhan penting ada di kepala manusia dan tidak bisa disimpulkan dari dokumen atau kode
  > Benar. Claude bertanya dulu, alih-alih menebak.
- [ ] Saat tugasnya sederhana dan jelas
  > Salah. Bertanya hanya memperlambat kalau tidak ada yang perlu ditanyakan.
- [ ] Saat pipeline berjalan otomatis tanpa manusia dan butuh hasil yang konsisten di setiap putaran
  > Salah. Tidak ada orang yang bisa menjawab pertanyaannya.
- [ ] Saat output harus selalu berbentuk JSON
  > Salah. Itu urusan skema.

### Soal 2
Hasil ekstraksi sering salah. Apa cara self-correction yang efektif?

- [ ] Menambahkan "cek ulang pekerjaanmu sebelum menjawab" di akhir prompt awal
  > Salah. Ini jebakan klasik yang sebagian besar tidak berpengaruh.
- [ ] Meminta Claude menilai apakah hasilnya "bagus"
  > Salah. Penilaian kualitas umum dalam konteks yang sama itu bias.
- [x] Langkah terpisah yang memeriksa hasil terhadap kriteria yang disebut jelas
  > Benar. Kriteria yang spesifik membuat pemeriksaannya berguna.
- [ ] Menjalankan prompt yang sama dua kali, lalu memilih hasil yang lebih panjang dan lebih detail
  > Salah. Panjang bukan ukuran kebenaran.

### Soal 3
Kenapa meminta Claude menilai kualitas hasilnya sendiri, dalam percakapan yang sama, tetap bias?

- [ ] Karena Claude tidak bisa membaca hasilnya sendiri
  > Salah. Claude bisa membacanya.
- [ ] Karena riwayatnya terlalu pendek
  > Salah. Masalahnya justru ada di riwayat yang dibawa.
- [ ] Karena self-correction hanya bekerja di Opus, dan model lain selalu menyetujui hasilnya sendiri apa pun isinya
  > Salah. Ini tidak bergantung pada model.
- [x] Karena Claude masih membawa penalaran yang menghasilkan output itu, jadi cenderung membenarkannya
  > Benar. Untuk review kualitas, pakai instance terpisah.

### Soal 4
Apa gunanya mengekstrak `stated_total` dan `calculated_total` sekaligus?

- [ ] Supaya JSON lebih panjang
  > Salah. Panjang bukan tujuannya.
- [x] Supaya perbedaan antara nilai yang tertulis dan nilai hasil hitungan terdeteksi dan bisa ditangani
  > Benar. `conflict_detected` memberi kodemu sinyal yang jelas.
- [ ] Supaya Claude bisa memilih nilai yang lebih besar di antara keduanya dan memakainya sebagai total akhir
  > Salah. Tidak ada aturan seperti itu.
- [ ] Karena skema mewajibkan dua total
  > Salah. Ini pilihan desain untuk mendeteksi konflik.

### Soal 5
Developer meminta Claude merancang sistem pembayaran untuk klinik, tapi persyaratannya belum jelas. Langkah pertama yang paling tepat?

- [ ] Langsung membuat implementasi lengkap berdasarkan tebakan terbaik, lalu memperbaikinya kalau pengguna komplain
  > Salah. Tebakan di domain yang asing berisiko salah.
- [ ] Menulis prompt yang sangat panjang berisi semua kemungkinan kebutuhan yang terpikirkan
  > Salah. Prompt spekulatif tetap bisa salah tebak.
- [ ] Meminta Claude memeriksa ulang hasil setelah selesai
  > Salah. Memeriksa tidak menolong kalau persyaratannya sejak awal tidak diketahui.
- [x] Meminta Claude mengajukan pertanyaan tentang batasan yang tidak bisa ia simpulkan sendiri
  > Benar. Ini interview pattern untuk domain yang asing.

## Let's Keep Learning

Dua pola, dua waktu: bertanya *sebelum* bekerja, memeriksa *sesudah* bekerja, dan keduanya sebagai langkah terpisah. Berikutnya, topik Desain skema membahas cara merancang skema JSON yang tahan menghadapi data dunia nyata.
