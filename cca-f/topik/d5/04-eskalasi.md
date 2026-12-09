---
id: d5-3
related: [d1-9, d2-3]
---

# Eskalasi ke manusia

## Why This Matters

**Eskalasi** berarti agent menyerahkan sebuah kasus ke manusia. Kalau terlalu sering, agent tidak berguna: skenario customer support di ujian menargetkan 80% lebih kasus selesai tanpa manusia. Kalau terlalu jarang, agent mengambil keputusan yang seharusnya bukan wewenangnya. Ujian sangat sering menguji pemicu mana yang benar dan mana yang jebakan. Kalimat yang perlu diingat: **kompleksitas adalah tugas agent, ambiguitas adalah tugas manusia.**

## Core Concepts

### Kapan eskalasi

Eskalasi tepat saat agent memang tidak boleh atau tidak bisa memutuskan sendiri.

- Pelanggan **secara eksplisit** meminta manusia. Eskalasi segera, jangan mencoba menyelesaikan dulu
- Kebijakan **ambigu** atau tidak mencakup permintaannya, misalnya permintaan menyamai harga kompetitor padahal kebijakan tidak mengaturnya
- **Tidak ada kemajuan** setelah beberapa percobaan
- Aksinya **tidak bisa dibatalkan**, misalnya penghapusan data atau refund di atas batas (lebih baik ditegakkan dengan gerbang di kode), dan juga saat sumber saling bertentangan tanpa bisa diselesaikan secara terprogram

### Bukan alasan eskalasi

Tiga hal ini sering muncul sebagai opsi jebakan.

- **Pelanggan terdengar frustrasi:** suasana hati tidak menunjukkan kerumitan kasus. Akui emosinya, tawarkan solusi, dan baru eskalasi kalau pelanggan meminta manusia lagi
- **Skor kepercayaan diri model rendah:** skor yang dilaporkan model sendiri **tidak terkalibrasi**. Model bisa yakin tapi salah. Gunakan ambang dan aturan yang deterministik
- **Tugasnya rumit tapi kebijakannya jelas:** itu justru tugas agent

### Handoff terstruktur

Saat eskalasi, manusia yang menerima biasanya tidak membaca seluruh percakapan. Ia hanya melihat ringkasan dari agent, jadi ringkasan itu harus lengkap dan bisa dipahami tanpa konteks lain.

- Data pelanggan dan pesanan, serta ringkasan masalahnya
- Apa yang sudah dicoba dan hasilnya
- Alasan eskalasi dan pertanyaan yang menghambat, ditambah rekomendasi tindakan

## Jebakan Ujian

Eskalasi berdasarkan skor kepercayaan diri yang dilaporkan model sendiri, atau berdasarkan analisis sentimen. Keduanya bukan pemicu yang andal. Pemicu yang benar adalah permintaan eksplisit, kebijakan yang ambigu, tidak ada kemajuan, atau aksi yang tidak bisa dibatalkan.

## Worked Examples

Contoh pertama memilah empat situasi. Contoh kedua menyusun handoff yang baik.

### Contoh 1: Eskalasi atau tidak?

Agent support menerima empat pesan berbeda.

1. **Dua pesan yang perlu eskalasi:** "Saya mau bicara dengan manajer!" adalah permintaan eksplisit, jadi eskalasi segera. "Kompetitor X jual 30% lebih murah, kasih saya diskon" juga eskalasi, karena kebijakan hanya mengatur penyesuaian harga di toko sendiri. Ini celah kebijakan.
2. **Pesan yang marah tapi jelas:** "Ini keterlaluan, kualitasnya buruk sekali!" tentang barang rusak yang jelas masuk kebijakan garansi. Jangan langsung eskalasi. Akui kekesalannya, lalu tawarkan penggantian atau refund. Eskalasi baru kalau pelanggan menegaskan ingin bicara dengan manusia.
3. **Pesan yang rumit tapi jelas:** Refund dengan tiga item dan dua alamat kirim, tapi semuanya jelas masuk kebijakan. Selesaikan sendiri. Kasusnya rumit, tapi tidak ambigu.

### Contoh 2: Handoff untuk refund di luar batas waktu

Pelanggan meminta refund $840 untuk pesanan yang 3 hari melewati batas 30 hari. Kebijakan tidak jelas apakah pengecualian tier loyalitas berlaku untuk keterlambatan di bawah 7 hari.

1. **Tentukan alasannya:** Kebijakannya ambigu, jadi ini memang keputusan manusia.
2. **Susun handoff terstruktur:** alasan, ringkasan kasus, apa yang sudah dicoba, pertanyaan yang menghambat, sentimen, dan urgensi.
3. **Periksa kelengkapannya:** Manusia yang menerima bisa memutuskan hanya dari ringkasan ini, tanpa membaca percakapannya. Pertanyaan yang menghambat ditulis spesifik, bukan "tolong bantu".

```json
{
  "handoff_reason": "policy_ambiguity",
  "conversation_summary": "Pelanggan meminta refund $840 untuk pesanan 19384, 3 hari melewati batas 30 hari",
  "attempted": ["standard_refund_policy_check", "manager_exception_lookup"],
  "blocking_question": "Apakah pengecualian tier loyalitas berlaku untuk keterlambatan di bawah 7 hari?",
  "customer_sentiment": "calm",
  "urgency": "normal"
}
```

## Kuis

### Soal 1
Mana yang merupakan pemicu eskalasi yang tepat?

- [ ] Pelanggan menulis dengan nada kesal
  > Salah. Sentimen bukan pemicu eskalasi.
- [ ] Skor kepercayaan diri yang dilaporkan model di bawah 7 dari 10
  > Salah. Skor yang dilaporkan model sendiri tidak terkalibrasi.
- [x] Pelanggan secara eksplisit meminta bicara dengan manusia
  > Benar. Eskalasi segera.
- [ ] Kasusnya melibatkan tiga item, tapi semuanya jelas masuk kebijakan
  > Salah. Kerumitan adalah tugas agent.

### Soal 2
Kenapa skor kepercayaan diri yang dilaporkan model bukan pemicu eskalasi yang andal?

- [ ] Karena skor itu selalu 10
  > Salah. Skornya bisa bervariasi, tapi tidak bisa dipercaya.
- [x] Karena skor itu tidak terkalibrasi, dan model bisa yakin tapi salah
  > Benar. Gunakan ambang dan aturan yang deterministik.
- [ ] Karena API tidak mengizinkan skor kepercayaan diri dipakai untuk mengambil keputusan otomatis
  > Salah. Ini bukan soal izin API.
- [ ] Karena skor itu hanya ada di Opus
  > Salah. Ini tidak bergantung pada model.

### Soal 3
Pelanggan marah soal barang rusak yang jelas masuk kebijakan garansi. Apa tindakan pertama yang tepat?

- [ ] Langsung eskalasi ke manusia karena pelanggan sedang marah besar
  > Salah. Emosi saja bukan alasan eskalasi.
- [ ] Mengabaikan kemarahannya dan langsung memproses penggantian tanpa menyinggung perasaannya
  > Salah. Mengakui emosi pelanggan tetap penting.
- [ ] Meminta pelanggan menghubungi lagi nanti
  > Salah. Ini tidak menyelesaikan apa pun.
- [x] Mengakui kekesalannya, lalu menawarkan penggantian atau refund
  > Benar. Eskalasi baru kalau pelanggan menegaskan ingin bicara dengan manusia.

### Soal 4
Kenapa handoff ke manusia harus lengkap dan bisa dipahami tanpa konteks lain?

- [x] Karena manusia yang menerima biasanya hanya melihat ringkasan, bukan seluruh percakapan
  > Benar. Ringkasannya harus cukup untuk mengambil keputusan.
- [ ] Karena ringkasan yang panjang terlihat lebih profesional
  > Salah. Yang penting kelengkapan, bukan panjang.
- [ ] Karena API mewajibkan format handoff tertentu
  > Salah. Ini praktik desain, bukan aturan API.
- [ ] Karena manusia tidak boleh membaca percakapan
  > Salah. Masalahnya bukan larangan, tapi efisiensi.

### Soal 5
Apa arti kalimat "kompleksitas adalah tugas agent, ambiguitas adalah tugas manusia"?

- [ ] Agent harus menolak semua kasus yang rumit dan langsung menyerahkannya ke manusia, apa pun aturannya
  > Salah. Kasus rumit justru tugas agent.
- [ ] Manusia hanya menangani kasus sederhana
  > Salah. Manusia menangani kasus yang ambigu.
- [x] Kasus rumit dengan aturan jelas diselesaikan agent, kasus dengan aturan tidak jelas diserahkan ke manusia
  > Benar. Inilah garis pemisahnya.
- [ ] Semua kasus harus dicek manusia
  > Salah. Agent jadi tidak berguna.

## Let's Keep Learning

Pertanyaan pengujinya: "Apakah aturannya jelas?" Kalau jelas, agent yang menyelesaikan. Kalau tidak jelas, manusia yang memutuskan. Berikutnya, topik Crash recovery membahas cara agent yang berjalan lama pulih dari kegagalan.
