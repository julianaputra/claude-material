---
id: sc-0
related: [d5-3, d1-9]
---

# Customer Support Agent

## Why This Matters

Setiap sesi ujian menampilkan 4 dari 6 skenario yang dipilih acak, jadi kamu harus siap untuk keenamnya. Skenario ini menggabungkan banyak topik yang sudah kamu pelajari: agentic loop, desain tool, gerbang terprogram, error terstruktur, dan eskalasi. Soal-soalnya jarang menanyakan definisi. Biasanya soal menggambarkan situasi di sistem support, lalu meminta kamu memilih keputusan arsitektur yang paling tepat.

## Core Concepts

### Sistemnya

Sebuah agent berbasis Agent SDK menangani retur, sengketa tagihan, dan masalah akun pelanggan lewat tool MCP kustom.

- Tool utamanya: `get_customer`, `lookup_order`, `process_refund`, dan `escalate_to_human`
- Target: 80% lebih kasus selesai di kontak pertama, tanpa manusia
- Domain utama yang diuji: Domain 1 (arsitektur agentic), Domain 2 (desain tool & MCP), dan Domain 5 (konteks & keandalan)

### Cara berpikir untuk skenario ini

Kebanyakan soal di skenario ini bisa dijawab dengan beberapa pertanyaan penguji.

- Apakah aturan ini **wajib**? Kalau ya, gerbang di kode, bukan instruksi di prompt
- Apakah kasusnya **ambigu**, atau hanya rumit? Ambigu ke manusia, rumit diselesaikan agent
- Apakah tool melaporkan kegagalan dengan **jujur dan terstruktur**?
- Apakah handoff ke manusia **lengkap** tanpa harus membaca seluruh percakapan?

## Jebakan Ujian

Yang biasanya diuji: aturan eskalasi (ambiguitas ya, sentimen dan skor kepercayaan diri tidak), gerbang terprogram sebelum refund, error tool yang terstruktur (gagal akses bukan hasil kosong), dan handoff yang terstruktur.

## Worked Examples

Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.

### Contoh 1: Aturan refund di atas $500

Soal: Agent support harus menyerahkan ke manusia setiap refund di atas $500. Di mana aturan ini sebaiknya ditempatkan? A) Di gerbang kode yang memeriksa nominal sebelum tool refund berjalan. B) Di system prompt: "Selalu eskalasi refund di atas $500". C) Di contoh few-shot yang menunjukkan refund $600 dieskalasi. D) Di deskripsi tool refund, di samping parameternya.

1. **Baca konteks:** Kata "setiap" menandakan aturan wajib, dan akibatnya finansial. Ini soal penegakan, bukan panduan.
2. **Singkirkan jebakan:** B dan C probabilistik, jadi biasanya diikuti tapi tidak dijamin. D membantu pemilihan tool, tapi tidak bisa menegakkan batas nominal.
3. **Pilih jawaban:** A. Aturan wajib ditegakkan oleh mekanisme di kode, sama seperti hook PreToolUse yang memblokir `process_refund` di atas $500.

### Contoh 2: Pelanggan yang marah

Soal: Pelanggan menulis "Ini keterlaluan! Paket saya datang rusak!" Pesanannya jelas masuk kebijakan penggantian barang rusak. Agent mendeteksi sentimen sangat negatif. Apa tindakan yang tepat? A) Langsung eskalasi ke manusia karena sentimennya negatif. B) Akui kekesalannya, lalu tawarkan penggantian atau refund sesuai kebijakan. C) Minta Claude menilai keyakinannya dari 1–10, lalu eskalasi kalau di bawah 7. D) Minta pelanggan menghubungi lagi saat lebih tenang.

1. **Baca konteks:** Kasusnya jelas masuk kebijakan. Tidak ada ambiguitas, hanya emosi.
2. **Singkirkan jebakan:** A menjadikan sentimen sebagai pemicu, padahal sentimen bukan pemicu eskalasi. C memakai skor kepercayaan diri yang tidak terkalibrasi. D tidak menyelesaikan apa pun.
3. **Pilih jawaban:** B. Eskalasi baru dilakukan kalau pelanggan menegaskan ingin bicara dengan manusia.

## Kuis

### Soal 1
`get_customer` gagal karena kredensial database kedaluwarsa. Apa yang sebaiknya dikembalikan tool itu?

- [ ] Daftar kosong, supaya agent tetap berjalan
  > Salah. Agent akan menyimpulkan pelanggan tidak ada.
- [ ] Pesan "gagal" tanpa keterangan
  > Salah. Agent tidak tahu kenapa gagal atau apa yang harus dilakukan.
- [x] Error terstruktur dengan `is_error: true`, jenis error izin, `isRetryable: false`, dan pesan yang jelas
  > Benar. Agent bisa menjawab jujur atau mengeskalasi.
- [ ] Data pelanggan contoh yang aman, supaya percakapan tidak terganggu dan agent tetap bisa melanjutkan tugasnya
  > Salah. Ini memalsukan data.

### Soal 2
`process_refund` tidak boleh berjalan sebelum identitas pelanggan diverifikasi. Bagaimana menegakkannya?

- [x] Gerbang prasyarat yang memblokir `process_refund` sampai `get_customer` mengembalikan ID yang terverifikasi
  > Benar. Urutan wajib ditegakkan oleh kode.
- [ ] Contoh few-shot yang menunjukkan verifikasi dilakukan lebih dulu
  > Salah. Contoh tidak menjamin urutan.
- [ ] Instruksi tegas di system prompt untuk selalu memverifikasi identitas pelanggan sebelum memanggil `process_refund`
  > Salah. Instruksi bersifat probabilistik.
- [ ] Memberi nama tool `process_refund_after_verify`
  > Salah. Nama tidak menegakkan apa pun.

### Soal 3
Pelanggan meminta diskon karena kompetitor menjual 30% lebih murah, padahal kebijakan hanya mengatur penyesuaian harga di toko sendiri. Apa tindakan agent?

- [ ] Memberi diskon 30% sebagai kompromi, supaya pelanggan tetap senang dan tidak perlu dieskalasi
  > Salah. Agent mengambil keputusan di luar kebijakan.
- [ ] Menolak dengan tegas tanpa penjelasan
  > Salah. Kebijakannya tidak menyatakan larangan, hanya tidak mencakup kasus ini.
- [ ] Menanyakan skor keyakinan Claude
  > Salah. Skor itu tidak terkalibrasi.
- [x] Eskalasi ke manusia, karena kebijakan tidak mencakup permintaan ini
  > Benar. Celah kebijakan adalah ambiguitas, dan ambiguitas tugas manusia.

### Soal 4
Saat eskalasi, apa yang paling penting dari handoff ke manusia?

- [ ] Menyalin seluruh transkrip percakapan apa adanya, supaya agent manusia bisa membaca semua detail kasusnya sendiri
  > Salah. Manusia butuh ringkasan yang bisa langsung dipakai.
- [ ] Hanya menulis "tolong bantu pelanggan ini"
  > Salah. Tidak ada informasi untuk mengambil keputusan.
- [x] Ringkasan terstruktur: alasan, ringkasan kasus, apa yang sudah dicoba, dan pertanyaan yang menghambat
  > Benar. Manusia bisa memutuskan tanpa membaca seluruh percakapan.
- [ ] Skor sentimen pelanggan saja
  > Salah. Sentimen saja tidak cukup untuk mengambil keputusan.

### Soal 5
Agent kadang lupa bahwa permintaan sudah melewati batas 30 hari, karena fakta itu terkubur di riwayat yang panjang. Apa perbaikannya?

- [ ] Memakai model dengan context window lebih besar supaya semua fakta tetap muat
  > Salah. Masalahnya perhatian, bukan kapasitas.
- [ ] Mengulang fakta-fakta itu di setiap pesan pelanggan, supaya selalu berada di bagian akhir konteks
  > Salah. Kamu tidak mengendalikan pesan pelanggan.
- [ ] Menaikkan `max_tokens`
  > Salah. Ini membatasi panjang jawaban, bukan perhatian.
- [x] Blok `CASE FACTS` di bagian atas prompt yang memuat fakta-fakta kunci
  > Benar. Fakta penting berada di posisi yang paling diperhatikan.

## Let's Keep Learning

Kalau ada soal yang salah, kembali ke topiknya: Gerbang terprogram, Error terstruktur, Eskalasi ke manusia, atau Lost-in-the-middle. Skenario berikutnya adalah Code Generation.
