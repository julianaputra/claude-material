---
id: d5-5
related: [d5-4, d1-3]
---

# Coverage & provenance

## Why This Matters

Bayangkan laporan audit berkata "tidak ditemukan masalah". Apakah itu berarti semua file aman, atau hanya 60% file yang sempat diperiksa? Tanpa keterangan, keduanya terlihat sama. Hal serupa terjadi di laporan riset: "pasar ini bernilai $3,2 miliar", tapi menurut siapa, dan kapan? Topik ini membahas dua kebiasaan yang membuat laporan agent bisa dipercaya: **coverage** (cakupan pemeriksaan) dan **provenance** (asal-usul setiap klaim).

## Core Concepts

### Coverage annotation

**Coverage annotation** adalah keterangan eksplisit di laporan tentang apa yang sudah diperiksa, apa yang dilewati beserta alasannya, dan seberapa besar cakupannya.

- Contoh: `"reviewed": [...]`, `"skipped": [{"file": ..., "reason": ...}]`, `"coverage": "3 dari 4 file"`
- Tanpa keterangan ini, "tidak ada masalah" tidak bisa dibedakan dari "tidak ada masalah di bagian yang sempat diperiksa"
- Untuk laporan per bagian, tandai cakupannya, misalnya "CAKUPAN PARSIAL: agent pencarian timeout"

### Provenance: klaim dipetakan ke sumbernya

**Provenance** berarti setiap klaim dalam laporan dipetakan ke sumbernya: URL atau nama dokumen, kutipan, dan tanggal.

- Bedakan kutipan langsung, parafrase, dan kesimpulan sendiri
- Sertakan tanggal. Tanpa tanggal, perbedaan karena waktu bisa disangka kontradiksi, misalnya 10% di 2023 dan 15% di 2024 mungkin pertumbuhan, bukan pertentangan
- Saat merangkum banyak sumber, kaitan klaim dan sumber mudah hilang, jadi simpan sebagai data terstruktur

### Saat sumber bertentangan

Kalau dua sumber memberi nilai berbeda, **jangan diam-diam memilih salah satu**.

- Tampilkan kedua nilai, masing-masing dengan sumber, tanggal, dan metodologinya
- Tandai konfliknya, misalnya `conflict_detected: true`, beserta kemungkinan penyebabnya
- Biarkan koordinator atau manusia yang memutuskan

## Jebakan Ujian

Saat sumber bertentangan, diam-diam memilih satu nilai (misalnya yang terbaru atau yang lebih besar). Yang benar: tampilkan kedua nilai dengan atribusinya masing-masing. Jebakan kedua: laporan "tidak ditemukan masalah" tanpa keterangan cakupan.

## Worked Examples

Contoh pertama menambahkan coverage ke laporan audit. Contoh kedua menangani dua sumber yang bertentangan.

### Contoh 1: Audit 4 file, 1 dilewati

Agent audit keamanan memeriksa 4 file. File `legacy_crypto.py` terlalu besar untuk satu kali baca sehingga dilewati. Laporan awalnya hanya: "Tidak ditemukan celah keamanan."

1. **Kenali risikonya:** Pembaca akan mengira keempat file aman, padahal file yang paling berisiko justru belum diperiksa.
2. **Tambahkan coverage annotation:** Daftar file yang direview, file yang dilewati beserta alasannya, dan cakupan "3 dari 4 file".
3. **Rencanakan tindak lanjut:** Alasan "terlalu besar untuk satu kali baca, dijadwalkan untuk pemeriksaan terfokus" memberi tahu tim apa yang masih harus dilakukan.

```json
{
  "reviewed": ["auth.py", "sessions.py", "tokens.py"],
  "skipped": [
    { "file": "legacy_crypto.py", "reason": "terlalu besar untuk satu kali baca; dijadwalkan untuk pemeriksaan terfokus" }
  ],
  "coverage": "3 dari 4 file"
}
```

### Contoh 2: Dua angka yang berbeda

Subagent riset menemukan dua sumber tentang porsi musik buatan AI di platform streaming. Laporan industri A (Maret 2024, klasifikasi otomatis) menyebut 12%, sedangkan survei asosiasi B (Juli 2024, survei 500 label) menyebut 8%.

1. **Jangan pilih diam-diam:** Memilih 12% karena "lebih baru" atau "lebih besar" menyembunyikan ketidakpastian dari pembaca.
2. **Tampilkan keduanya:** Setiap nilai dengan sumber, tanggal, dan metodologinya, ditambah `conflict_detected: true`.
3. **Beri kemungkinan penjelasan:** "Perbedaan metodologi (klasifikasi otomatis vs survei) dan periode waktu." Koordinator atau pembaca kini bisa menilai sendiri.

## Kuis

### Soal 1
Laporan audit hanya berkata "Tidak ditemukan masalah", padahal satu dari empat file dilewati. Apa masalahnya?

- [ ] Laporannya terlalu pendek
  > Salah. Masalahnya bukan panjang laporan.
- [ ] File yang dilewati pasti aman
  > Salah. File itu belum diperiksa sama sekali.
- [x] Tanpa coverage annotation, pembaca mengira semua file sudah diperiksa
  > Benar. Laporan harus menyebut apa yang dilewati dan alasannya.
- [ ] Audit harus selalu dibatalkan kalau ada file yang dilewati, karena hasil parsial tidak bisa dipercaya sama sekali
  > Salah. Hasil parsial tetap berharga, asal cakupannya jelas.

### Soal 2
Dua sumber memberi angka berbeda untuk data yang sama. Apa tindakan yang tepat?

- [ ] Memilih angka yang terbaru
  > Salah. Ini memilih diam-diam dan menyembunyikan konflik.
- [ ] Memilih angka yang lebih besar
  > Salah. Ini juga memilih diam-diam.
- [ ] Merata-ratakan kedua angka, lalu menyebut kedua sumbernya sebagai rujukan
  > Salah. Rata-rata menghasilkan angka yang tidak berasal dari sumber mana pun.
- [x] Menampilkan kedua angka dengan sumber, tanggal, dan metodologinya, plus tanda konflik
  > Benar. Biarkan koordinator atau manusia yang memutuskan.

### Soal 3
Kenapa tanggal penting dalam provenance?

- [x] Karena tanpa tanggal, perbedaan karena waktu bisa disangka kontradiksi
  > Benar. 10% di 2023 dan 15% di 2024 mungkin pertumbuhan, bukan pertentangan.
- [ ] Karena sumber tanpa tanggal tidak boleh dipakai sama sekali di laporan riset yang resmi
  > Salah. Tidak ada aturan seperti itu, tapi tanggal sangat membantu.
- [ ] Karena API mewajibkan tanggal di setiap klaim yang dikutip dari sumber luar
  > Salah. Ini praktik desain, bukan aturan API.
- [ ] Supaya laporan terlihat lebih resmi
  > Salah. Tujuannya interpretasi yang benar.

### Soal 4
Apa isi coverage annotation yang baik?

- [ ] Jumlah token yang dipakai
  > Salah. Ini bukan informasi cakupan.
- [x] Yang sudah direview, yang dilewati beserta alasannya, dan cakupannya
  > Benar. Pembaca tahu persis seberapa lengkap pemeriksaannya.
- [ ] Hanya daftar masalah yang ditemukan
  > Salah. Tanpa cakupan, "tidak ada masalah" jadi menyesatkan.
- [ ] Nama model yang dipakai
  > Salah. Ini bukan informasi cakupan.

### Soal 5
Mana klaim dengan provenance yang baik?

- [ ] "Pasar ini bernilai $3,2 miliar."
  > Salah. Tidak ada sumber maupun tanggal.
- [ ] "Banyak orang bilang pasar ini besar."
  > Salah. Tidak spesifik dan tidak ada sumbernya.
- [ ] "Pasar ini bernilai $3,2 miliar, menurut riset terbaru dari sejumlah lembaga analis pasar yang terpercaya."
  > Salah. "Sejumlah lembaga" tidak bisa dilacak: tidak ada nama sumber, tanggal, atau URL.
- [x] "Pasar ini bernilai $3,2 miliar (Laporan Pasar Musik AI, terbit 15 Juni 2024, URL: ...)."
  > Benar. Klaimnya bisa dilacak ke sumber dan tanggalnya.

## Let's Keep Learning

Dua pertanyaan untuk setiap laporan agent: "Seberapa banyak yang benar-benar diperiksa?" dan "Dari mana klaim ini berasal?" Berikutnya, topik Stratified sampling membahas kenapa angka akurasi rata-rata bisa menyesatkan.
