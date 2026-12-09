---
id: d4-4
related: [d2-2, d4-5]
---

# Desain skema

## Why This Matters

Di topik tool_choice, kamu belajar memaksa output terstruktur lewat skema JSON, baik dengan tool yang dipaksa maupun dengan structured outputs. Skema menjamin bentuk data. Tapi skema yang dirancang untuk "dunia ideal" akan gagal di dunia nyata, di mana dokumen sering tidak lengkap, ambigu, atau memuat kategori yang tidak terduga. Ujian menguji apakah skemamu punya jalan keluar yang jujur untuk situasi seperti itu.

## Core Concepts

### Setiap field butuh jalan keluar "tidak tahu"

Kalau sebuah field wajib diisi, Claude akan mengisinya, bahkan saat informasinya tidak ada di sumber. Akibatnya bisa berupa nilai karangan (halusinasi) atau validasi yang terus gagal.

- Tandai field sebagai `required` hanya kalau informasinya selalu tersedia
- Field wajib untuk informasi yang kadang tidak ada mendorong Claude mengarang nilai
- Skema yang baik memberi setiap field cara jujur untuk berkata "tidak ada" atau "tidak jelas"

### Tiga pola jalan keluar

Ada tiga pola standar untuk menangani data yang tidak sempurna.

- **Field nullable:** `"type": ["number", "null"]` untuk data yang mungkin tidak ada. Claude bisa mengisi `null` alih-alih mengarang
- **Enum `"unclear"`:** untuk kasus yang benar-benar ambigu. `"unclear"` yang jujur lebih baik daripada kategori yang salah
- **`"other"` plus string detail:** untuk kategori di luar daftar, supaya informasinya tidak hilang

### Bentuk benar, isi belum tentu benar

Skema menghilangkan **error sintaks**: JSON rusak, field hilang, tipe data salah. Skema tidak menghilangkan **error semantik**: nilai yang salah, data karangan, atau klasifikasi keliru.

- Error sintaks diatasi dengan skema, ditambah validasi dan retry
- Error semantik hanya tertangkap lewat pemeriksaan isi, evaluasi, atau review manusia
- Aturan normalisasi di prompt (misalnya "tanggal selalu YYYY-MM-DD") membantu supaya nilainya konsisten

## Jebakan Ujian

Field wajib dan non-nullable untuk informasi yang kadang tidak ada di sumber. Validasi akan terus gagal, atau Claude akan mengarang nilai, dan retry tidak akan menolong. Jawaban yang benar adalah field nullable, enum `"unclear"`, atau `"other"` plus detail.

## Worked Examples

Contoh pertama merancang skema ekstraksi dokumen keuangan. Contoh kedua memperbaiki skema klasifikasi tiket.

### Contoh 1: Skema ekstraksi laporan perusahaan

Pipeline mengekstrak `revenue` dari laporan perusahaan. Sebagian laporan (misalnya dari startup tahap awal) tidak mencantumkan revenue sama sekali. Skema lama membuat `revenue` wajib dan bertipe `number`.

1. **Kenali gejalanya:** Untuk laporan tanpa revenue, Claude mengisi angka yang terlihat masuk akal tapi tidak ada di dokumen. Ini halusinasi yang dipaksa oleh skema.
2. **Jadikan nullable:** Ubah tipenya menjadi `["number", "null"]` dan jelaskan di deskripsi field: "null jika tidak disebutkan di dokumen."
3. **Lihat hasilnya:** Laporan tanpa revenue sekarang menghasilkan `null` yang jujur, dan sistem di hilirnya bisa menanganinya secara eksplisit.

```json
"revenue":         { "type": ["number", "null"], "description": "null jika tidak disebutkan di dokumen" },
"category":        { "type": "string", "enum": ["invoice", "receipt", "contract", "unclear", "other"] },
"category_detail": { "type": ["string", "null"], "description": "Diisi jika category = other atau unclear" }
```

### Contoh 2: Klasifikasi tiket dengan kategori di luar daftar

Skema klasifikasi tiket hanya punya enum `["bug", "feature", "docs"]`. Tiket tentang tagihan dipaksa masuk ke salah satu kategori itu, sehingga laporannya kacau.

1. **Tambah `"other"`:** Tiket di luar tiga kategori sekarang punya tempat.
2. **Tambah `category_detail`:** String nullable yang menjelaskan kategori sebenarnya, misalnya "tagihan". Informasinya tidak hilang, dan tim bisa melihat kategori apa yang sering muncul.
3. **Tambah `"unclear"`:** Untuk tiket yang isinya terlalu samar untuk diklasifikasi. Tiket ini bisa diarahkan ke manusia, alih-alih ditebak.

## Kuis

### Soal 1
Field `revenue` wajib diisi, tapi sebagian dokumen tidak mencantumkannya. Apa yang kemungkinan besar terjadi?

- [ ] Claude menolak memproses dokumen
  > Salah. Claude tetap mengisi field yang wajib.
- [x] Claude mengarang nilai yang terlihat masuk akal, atau validasi terus gagal
  > Benar. Skema memaksa nilai yang sebenarnya tidak ada.
- [ ] API otomatis mengisi `null` di field wajib yang tidak ditemukan di dokumen sumber
  > Salah. API tidak mengubah skemamu.
- [ ] Tidak ada masalah selama ada retry yang mengulang ekstraksi sampai field-nya terisi
  > Salah. Retry tidak bisa memunculkan informasi yang memang tidak ada.

### Soal 2
Bagaimana menulis field untuk data yang mungkin tidak ada di sumber?

- [ ] `"type": "number"` dan dimasukkan ke `required`
  > Salah. Ini memaksa nilai yang mungkin tidak ada.
- [ ] Menghapus field itu dari skema
  > Salah. Data yang ada pun jadi tidak terekstrak.
- [ ] `"type": "string"` supaya bisa diisi teks apa saja
  > Salah. Ini tidak memberi cara jujur untuk berkata "tidak ada".
- [x] `"type": ["number", "null"]`
  > Benar. Claude bisa mengisi `null` alih-alih mengarang.

### Soal 3
Untuk apa nilai enum `"unclear"`?

- [ ] Untuk kategori yang paling sering muncul, supaya Claude tidak perlu menulisnya panjang-panjang di output
  > Salah. Ini bukan kategori umum.
- [ ] Untuk menandai error sintaks
  > Salah. Error sintaks sudah dicegah oleh skema.
- [x] Untuk kasus yang benar-benar ambigu, supaya Claude tidak menebak kategori yang salah
  > Benar. `"unclear"` yang jujur lebih baik daripada kategori yang salah.
- [ ] Untuk menggantikan semua kategori lain yang jarang dipakai, supaya skemanya lebih sederhana
  > Salah. Kategori lain tetap dipakai saat datanya jelas.

### Soal 4
Kenapa `"other"` sebaiknya dipasangkan dengan string detail?

- [x] Supaya informasi tentang kategori sebenarnya tidak hilang
  > Benar. Tim bisa melihat kategori apa yang muncul di luar daftar.
- [ ] Supaya JSON valid
  > Salah. JSON tetap valid dengan atau tanpa detail.
- [ ] Karena enum wajib memiliki pasangan string
  > Salah. Tidak ada aturan seperti itu.
- [ ] Supaya Claude tidak pernah memilih `"other"`
  > Salah. `"other"` justru disediakan untuk dipakai saat perlu.

### Soal 5
Data hasil ekstraksi selalu valid terhadap skema, tapi beberapa nilainya keliru. Jenis error apa ini?

- [ ] Error sintaks, dan skemanya rusak sehingga tidak bisa memeriksa isinya
  > Salah. Skema bekerja, karena bentuk datanya benar.
- [ ] Error jaringan
  > Salah. Data berhasil diterima.
- [ ] Error `max_tokens`
  > Salah. Jawaban yang terpotong biasanya merusak bentuk JSON, bukan nilainya.
- [x] Error semantik, yang tertangkap lewat pemeriksaan isi, evaluasi, atau review manusia
  > Benar. Skema menjamin bentuk, bukan kebenaran isi.

## Let's Keep Learning

Saat merancang skema, tanyakan untuk setiap field: "Bagaimana Claude menjawab dengan jujur kalau datanya tidak ada?" Berikutnya, topik Validasi & retry membahas apa yang dilakukan saat output gagal validasi, dan kapan retry tidak ada gunanya.
