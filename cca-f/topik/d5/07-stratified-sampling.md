---
id: d5-6
related: [d4-4, d5-3]
---

# Stratified sampling

## Why This Matters

Sistem ekstraksi data melaporkan akurasi 97%. Kedengarannya bagus. Tapi kalau 90% dokumennya mudah dan 10% sisanya jenis yang sulit, akurasi 97% bisa menyembunyikan kegagalan besar pada jenis yang sulit itu. **Stratified sampling** adalah cara memeriksa kualitas per kelompok, bukan hanya rata-rata keseluruhan. Ujian menyajikan angka akurasi yang tinggi lalu bertanya apa yang kurang, dan jawabannya hampir selalu tentang membuka rata-rata itu.

## Core Concepts

### Rata-rata bisa menyembunyikan kegagalan

Akurasi agregat dihitung dari semua dokumen sekaligus. Jenis dokumen yang jarang hanya berpengaruh kecil pada angka itu.

- Akurasi 97% secara keseluruhan bisa menyembunyikan 40% error pada satu jenis dokumen tertentu
- Jenis yang jarang sering justru yang paling sulit, misalnya formulir lama atau dokumen hasil scan
- "Akurasi 97% membuktikan sistemnya bekerja" adalah kesimpulan yang terlalu cepat

### Sampel per strata

**Strata** adalah kelompok dalam data, misalnya per jenis dokumen atau per field. Stratified sampling mengambil sampel dari setiap kelompok, bukan acak dari keseluruhan.

- Ukur akurasi per jenis dokumen **dan** per field
- Pasang ambang per strata, misalnya "minimal 95% untuk setiap jenis dokumen"
- Tetap audit sampel secara berkala, bahkan untuk ekstraksi yang skor kepercayaan dirinya tinggi

### Arahkan yang meragukan ke manusia

Ekstraksi yang meragukan tidak diterima begitu saja.

- Skor kepercayaan diri per field bisa dipakai, asal ambangnya **dikalibrasi** dengan set data validasi yang sudah diberi label benar
- Skor tinggi dan akurasi stabil → diproses otomatis
- Skor rendah atau sumber ambigu → review manusia

## Jebakan Ujian

"Akurasi 97% membuktikan sistemnya bekerja, jadi review manusia bisa dihentikan." Rata-rata bisa menyembunyikan kegagalan total pada jenis dokumen yang jarang. Jawaban yang benar adalah sampling per jenis dokumen dan per field, dengan ambang per strata.

## Worked Examples

Contoh pertama membuka angka akurasi yang tampak bagus. Contoh kedua merancang alur review untuk sistem ekstraksi.

### Contoh 1: Akurasi 97% yang menyesatkan

Sistem ekstraksi faktur melaporkan akurasi 97% dari 10.000 dokumen. Manajer ingin menghentikan review manual.

1. **Pecah per jenis dokumen:** Faktur digital (9.000 dokumen) akurasinya 99%. Faktur hasil scan tulisan tangan (1.000 dokumen) akurasinya hanya sekitar 79%.
2. **Pecah per field:** Di faktur hasil scan, field `total` paling sering salah. Field ini juga yang paling berdampak pada keuangan.
3. **Ambil keputusan per strata:** Faktur digital boleh diproses otomatis dengan audit sampel berkala. Faktur hasil scan tetap masuk review manusia sampai akurasinya melewati ambang.

### Contoh 2: Alur review untuk sistem ekstraksi kontrak

Tim membangun ekstraksi kontrak dan ingin tahu kapan hasilnya boleh dipercaya tanpa review.

1. **Kalibrasi ambang:** Gunakan set kontrak yang sudah diberi label benar untuk menentukan skor kepercayaan diri berapa yang benar-benar sesuai dengan akurasi tinggi, per field.
2. **Arahkan berdasarkan ambang:** Field di atas ambang diproses otomatis. Field di bawah ambang, atau yang sumbernya ambigu, masuk antrean review manusia.
3. **Audit sampel per strata:** Setiap minggu, ambil sampel acak dari setiap jenis kontrak, termasuk yang skornya tinggi, untuk memastikan akurasinya tidak diam-diam turun.

## Kuis

### Soal 1
Sistem melaporkan akurasi keseluruhan 97%. Apa risikonya kalau hanya melihat angka itu?

- [ ] Tidak ada risiko, karena 97% sudah sangat baik dan melebihi target akurasi yang umum dipakai
  > Salah. Ini jebakan klasik.
- [x] Kegagalan besar pada jenis dokumen yang jarang bisa tersembunyi di balik rata-rata
  > Benar. Jenis yang jarang hanya berpengaruh kecil pada angka keseluruhan.
- [ ] Angka 97% pasti salah hitung
  > Salah. Angkanya bisa benar, tapi tidak lengkap.
- [ ] Sistem pasti terlalu lambat
  > Salah. Akurasi tidak berhubungan dengan kecepatan.

### Soal 2
Apa yang dimaksud dengan stratified sampling dalam konteks ini?

- [ ] Mengambil sampel acak yang lebih besar dari seluruh dokumen sekaligus, misalnya 5.000 dokumen
  > Salah. Cara ini bisa melewatkan jenis dokumen yang jarang.
- [ ] Hanya memeriksa dokumen yang paling baru, karena paling mewakili kondisi saat ini
  > Salah. Ini bukan pengelompokan per strata.
- [ ] Memeriksa semua dokumen satu per satu
  > Salah. Ini bukan sampling.
- [x] Mengambil sampel per kelompok, misalnya per jenis dokumen dan per field
  > Benar. Setiap kelompok diukur sendiri.

### Soal 3
Faktur digital akurasinya 99%, faktur hasil scan 79%. Keputusan apa yang tepat?

- [x] Faktur digital diproses otomatis dengan audit berkala, faktur scan tetap masuk review manusia
  > Benar. Keputusan diambil per strata.
- [ ] Semua faktur diproses otomatis, karena akurasi rata-ratanya sudah tinggi
  > Salah. Kegagalan di faktur scan jadi lolos.
- [ ] Semua faktur masuk review manusia
  > Salah. Faktur digital yang akurat tidak perlu direview semuanya.
- [ ] Faktur scan dihapus dari sistem
  > Salah. Faktur itu tetap harus diproses.

### Soal 4
Bagaimana skor kepercayaan diri per field sebaiknya dipakai?

- [ ] Langsung dipercaya apa adanya
  > Salah. Skor yang tidak dikalibrasi bisa menyesatkan.
- [ ] Diabaikan sama sekali
  > Salah. Skor tetap berguna kalau ambangnya dikalibrasi.
- [x] Dengan ambang yang dikalibrasi memakai set validasi berlabel, untuk mengarahkan ke otomatis atau review manusia
  > Benar. Kalibrasi membuat skornya bisa dipercaya.
- [ ] Hanya untuk dokumen dengan akurasi rendah, sedangkan dokumen lain langsung diproses otomatis tanpa memakai skor itu
  > Salah. Ambang berlaku untuk semua dokumen.

### Soal 5
Kenapa ekstraksi dengan skor kepercayaan diri tinggi tetap perlu diaudit secara berkala?

- [ ] Karena skor kepercayaan diri yang tinggi justru menandakan model sedang mengarang, jadi semuanya harus dicek
  > Salah. Skor tinggi tidak selalu salah.
- [ ] Karena API mewajibkannya
  > Salah. Ini praktik kualitas, bukan aturan API.
- [ ] Supaya biaya review lebih besar
  > Salah. Tujuannya bukan menambah biaya.
- [x] Untuk memastikan akurasinya tidak diam-diam turun, karena model bisa yakin tapi salah
  > Benar. Audit berkala menangkap penurunan yang tidak terlihat dari skor.

## Let's Keep Learning

Setiap kali melihat angka akurasi tunggal, tanyakan: "Berapa akurasinya untuk jenis yang paling sulit?" Tahap terakhir adalah skenario ujian, yang menggabungkan semua yang sudah kamu pelajari.
