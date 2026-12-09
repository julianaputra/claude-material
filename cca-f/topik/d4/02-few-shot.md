---
id: d4-1
related: [d4-0, d1-9]
---

# Few-shot

## Why This Matters

Di topik Kriteria eksplisit, kamu belajar menulis aturan yang bisa diperiksa. Kadang aturan saja belum cukup, terutama untuk kasus yang ambigu atau format yang rumit. **Few-shot** berarti menyertakan beberapa contoh input dan output di prompt supaya Claude melihat langsung apa yang diharapkan. Ujian menguji dua hal: cara memakai few-shot dengan benar, dan batasnya, yaitu few-shot tidak bisa memaksakan kepatuhan.

## Core Concepts

### Contoh menunjukkan, bukan hanya menjelaskan

Instruksi yang samar bisa ditafsirkan dengan banyak cara. Contoh menunjukkan format dan cara mengambil keputusan dengan jelas, lalu Claude menerapkan polanya ke kasus baru.

- Gunakan **2–4 contoh** yang terarah
- Sertakan alasan di setiap contoh, supaya Claude meniru cara bernalarnya, bukan hanya jawabannya
- Claude menggeneralisasi pola, tidak sekadar menyalin contoh

### Pilih contoh yang mengajarkan batas

Contoh yang paling berguna bukan yang paling mudah. Contoh terbaik memperlihatkan di mana garis keputusannya.

- Minimal satu contoh hal yang **TIDAK** boleh ditandai
- Minimal satu **kasus tepi** (edge case) yang rumit
- Untuk ekstraksi, contoh dari format dokumen yang berbeda-beda membantu Claude menangani variasi

### Batasnya: tidak menegakkan kepatuhan

Few-shot bersifat probabilistik, sama seperti instruksi di prompt. Contoh yang memperlihatkan urutan tool yang benar tidak menjamin urutan itu selalu diikuti.

- Urutan wajib dan aturan kepatuhan butuh penegakan terprogram (topik Gerbang terprogram)
- Few-shot cocok untuk format, gaya, dan penilaian di wilayah abu-abu
- Kalau soal berkata "harus selalu", few-shot bukan jawaban utamanya

## Jebakan Ujian

Memakai few-shot untuk memaksa urutan pemanggilan tool atau aturan kepatuhan, misalnya "tambahkan contoh yang menunjukkan verifikasi dilakukan sebelum refund". Contoh itu probabilistik. Urutan wajib ditegakkan lewat hook, gerbang, atau orkestrasi di kode.

## Worked Examples

Contoh pertama memakai few-shot untuk kasus yang ambigu. Contoh kedua menunjukkan kapan few-shot tidak cukup.

### Contoh 1: Membedakan permintaan pelanggan yang ambigu

Agent support sering salah menangani pesan seperti "Pesanan saya rusak". Kadang ia langsung mengeskalasi, padahal seharusnya memeriksa pesanan dulu.

1. **Tambahkan contoh yang ambigu:** "Permintaan: 'Pesanan saya rusak'. Aksi: get_customer → lookup_order → cek status. Alasan: 'rusak' bisa berarti barang rusak, jadi perlu detail pesanan."
2. **Tambahkan contoh sebaliknya:** "Permintaan: 'Saya mau bicara dengan manajer'. Aksi: langsung escalate_to_human. Alasan: pelanggan secara eksplisit meminta manusia."
3. **Tambahkan satu kasus tepi:** Misalnya pelanggan yang marah tapi masalahnya sederhana. Contoh ini menunjukkan bahwa emosi saja bukan alasan eskalasi. Tiga contoh dengan alasan memberi Claude pola keputusan yang jelas.

```text
Permintaan: "Pesanan saya rusak"
Aksi: get_customer -> lookup_order -> cek status
Alasan: "rusak" bisa berarti barang rusak, jadi perlu detail pesanan.

Permintaan: "Saya mau bicara dengan manajer"
Aksi: langsung escalate_to_human
Alasan: pelanggan secara eksplisit meminta manusia.
```

### Contoh 2: Urutan verifikasi yang tetap dilanggar

Tim menambahkan lima contoh few-shot yang semuanya memanggil `verify_identity` sebelum `process_refund`. Seminggu kemudian, log menunjukkan beberapa refund diproses tanpa verifikasi.

1. **Pahami kenapa gagal:** Contoh membuat urutan yang benar lebih mungkin diikuti, tapi tidak menjaminnya. Dalam ribuan percakapan, sebagian kecil tetap menyimpang.
2. **Kenali sinyal aturan wajib:** "Refund tidak boleh diproses tanpa verifikasi" adalah aturan kepatuhan dengan akibat finansial.
3. **Pakai alat yang tepat:** Pasang gerbang prasyarat yang memblokir `process_refund` sampai `verify_identity` berhasil. Contoh few-shot boleh tetap ada untuk membantu Claude, tapi jaminannya datang dari kode.

## Kuis

### Soal 1
Berapa jumlah contoh few-shot yang disarankan?

- [ ] Satu contoh saja
  > Salah. Satu contoh tidak cukup untuk menunjukkan batas keputusan.
- [ ] 20 contoh atau lebih, supaya semua kasus tercakup
  > Salah. Terlalu banyak contoh memboroskan token tanpa manfaat sebanding.
- [x] 2–4 contoh yang terarah
  > Benar. Cukup untuk menunjukkan pola dan batasnya.
- [ ] Sebanyak mungkin, supaya Claude punya banyak pola
  > Salah. Kualitas dan keragaman contoh lebih penting daripada jumlahnya.

### Soal 2
Contoh seperti apa yang paling berguna untuk disertakan?

- [ ] Contoh yang paling mudah dan jelas, supaya Claude tidak bingung dengan kasus tepi
  > Salah. Contoh yang mudah tidak mengajarkan di mana batasnya.
- [x] Contoh hal yang TIDAK boleh ditandai dan contoh kasus tepi yang rumit
  > Benar. Contoh seperti ini memperlihatkan garis keputusannya.
- [ ] Contoh yang semuanya memiliki jawaban sama, supaya polanya konsisten dan mudah ditiru
  > Salah. Claude bisa menyimpulkan bahwa jawabannya selalu sama.
- [ ] Contoh tanpa alasan, supaya ringkas
  > Salah. Alasan membantu Claude meniru cara bernalarnya.

### Soal 3
Tool harus dipanggil dengan urutan tertentu setiap saat. Apakah few-shot cukup?

- [ ] Ya, kalau contohnya cukup banyak
  > Salah. Jumlah contoh tidak mengubah sifatnya yang probabilistik.
- [ ] Ya, kalau contohnya ditulis dengan huruf kapital
  > Salah. Penekanan tidak menjadikannya jaminan.
- [ ] Tidak, harus diganti dengan instruksi tegas di system prompt yang menyebut urutan langkahnya
  > Salah. Instruksi juga probabilistik.
- [x] Tidak, urutan wajib butuh penegakan terprogram seperti gerbang atau hook
  > Benar. Few-shot membantu, tapi jaminannya datang dari kode.

### Soal 4
Kenapa setiap contoh sebaiknya disertai alasan?

- [x] Supaya Claude meniru cara bernalarnya, bukan hanya menyalin jawabannya
  > Benar. Alasan membantu Claude menerapkan pola ke kasus baru.
- [ ] Karena API mewajibkan alasan di setiap contoh
  > Salah. Ini praktik prompt, bukan aturan API.
- [ ] Supaya jawaban Claude lebih panjang
  > Salah. Panjang jawaban bukan tujuannya.
- [ ] Supaya contoh bisa dihapus dari prompt
  > Salah. Contohnya tetap ada di prompt.

### Soal 5
Untuk apa few-shot paling cocok dipakai?

- [ ] Menegakkan batas refund $500
  > Salah. Ini aturan wajib dengan akibat finansial, jadi butuh gerbang di kode.
- [ ] Menjamin output selalu JSON yang valid sesuai skema yang ditunjukkan di contoh
  > Salah. Jaminan format datang dari skema.
- [x] Menunjukkan format output dan cara menilai kasus yang ambigu
  > Benar. Di sinilah few-shot paling kuat.
- [ ] Membatasi jumlah token output untuk setiap tugas yang dikerjakan
  > Salah. Itu tugas token budget di kode.

## Let's Keep Learning

Ingat pembagiannya: few-shot untuk format dan penilaian, kode untuk kepatuhan. Berikutnya, topik Prompt chaining membahas cara memecah tugas besar menjadi beberapa prompt kecil.
