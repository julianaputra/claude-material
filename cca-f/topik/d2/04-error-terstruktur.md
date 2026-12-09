---
id: d2-3
related: [ds-1, d2-0]
---

# Error terstruktur

## Why This Matters

Di topik Apa itu tool, kamu belajar bahwa tool yang gagal dilaporkan lewat `tool_result` dengan `is_error: true`. Tapi menandai "gagal" saja belum cukup. Agent perlu tahu *kenapa* gagal supaya bisa memutuskan langkah berikutnya: mencoba lagi, mencoba cara lain, atau memberi tahu pengguna. Cara tool melaporkan kegagalan menentukan apakah agent bisa pulih. Ujian sering menguji satu kesalahan khusus: tool yang gagal tapi mengembalikan daftar kosong seolah berhasil.

## Core Concepts

### Jenis error menentukan tindakan

Setiap error sebaiknya diberi jenis dan penanda apakah layak dicoba ulang (`isRetryable`). Dengan begitu agent tahu apakah mencoba lagi ada gunanya.

- **Transient** (sementara: timeout, layanan sedang down, rate limit): `isRetryable: true`, karena mencoba lagi nanti bisa berhasil
- **Validasi** (format input salah, field wajib tidak ada): `isRetryable: false`. Perbaiki input-nya dulu
- **Logika bisnis** (saldo tidak cukup, melanggar kebijakan), **izin** (tidak berwenang), dan **tidak ditemukan**: `isRetryable: false`, karena mengulang permintaan yang sama tidak akan mengubah hasilnya

### Konteks error yang lengkap

Error yang berguna tidak hanya berkata "gagal". Ia memberi agent bahan untuk bernalar.

- Jenis kegagalan dan apa yang sedang dicoba
- **Hasil parsial**: bagian pekerjaan yang sudah selesai sebelum gagal
- **Alternatif**: langkah lain yang bisa dicoba, misalnya mengulang dengan cakupan lebih kecil

### Gagal akses bukan hasil kosong

"Tidak punya izin" dan "memang tidak ada data" menuntut tindakan yang sangat berbeda. Kalau keduanya sama-sama dikembalikan sebagai daftar kosong, agent tidak bisa membedakannya.

- Daftar kosong berarti "pencarian berhasil, dan memang tidak ada yang cocok"
- Gagal akses harus dikembalikan sebagai error yang jelas, misalnya `permission_denied`
- Mengembalikan hasil kosong diam-diam saat sebenarnya gagal adalah anti-pattern, karena menutup peluang agent untuk pulih

## Jebakan Ujian

Tool mengembalikan daftar kosong saat sebenarnya gagal mengakses data. Agent lalu menyimpulkan "datanya tidak ada" dan menyampaikan kesimpulan yang salah ke pengguna. Jawaban yang benar adalah error terstruktur yang membedakan gagal akses dari hasil kosong yang valid.

## Worked Examples

Contoh pertama merancang laporan error untuk kegagalan sebagian. Contoh kedua melacak kesimpulan salah akibat daftar kosong.

### Contoh 1: Scan keamanan yang timeout di tengah jalan

Agent code review menjalankan tiga pemeriksaan: scan repo, cek dependensi, dan scan keamanan. Scan keamanan timeout setelah memeriksa 47 dari 120 file.

1. **Laporkan yang sudah berhasil:** `completed` berisi `repo_scan` dan `dependency_check`, supaya agent tidak mengulang pekerjaan yang sudah selesai.
2. **Jelaskan yang gagal:** `error_type: "timeout"` dengan `isRetryable: true`, karena timeout bersifat sementara. Sertakan hasil parsial 47 dari 120 file.
3. **Tawarkan alternatif:** Usulkan mengulang dengan cakupan lebih kecil atau memasukkannya ke antrean pemrosesan. Agent kini bisa memilih langkah yang masuk akal, alih-alih menyerah atau mengulang semuanya.

```json
{
  "status": "partial_failure",
  "completed": ["repo_scan", "dependency_check"],
  "failed": {
    "tool": "security_scan",
    "error_type": "timeout",
    "isRetryable": true,
    "attempted": "Scan keamanan seluruh repository",
    "partial_results": "47 dari 120 file sudah discan sebelum timeout",
    "alternatives": ["Ulangi dengan cakupan lebih kecil", "Masukkan ke antrean pemrosesan"]
  }
}
```

### Contoh 2: "Pelanggan ini tidak punya riwayat pesanan"

Agent support memberi tahu pelanggan bahwa ia tidak punya pesanan sama sekali, padahal pelanggan itu sudah belanja puluhan kali. Log menunjukkan `get_orders` mengembalikan `[]`.

1. **Telusuri tool-nya:** Ternyata kredensial database kedaluwarsa. Tool menangkap error akses lalu mengembalikan daftar kosong.
2. **Lihat dampaknya:** Bagi Claude, `[]` berarti "tidak ada pesanan". Kesimpulannya logis berdasarkan data yang diterima, tapi datanya menyesatkan.
3. **Perbaiki tool-nya:** Kembalikan error terstruktur dengan `is_error: true`, misalnya `{"error_type": "permission", "isRetryable": false, "message": "Akses database pesanan ditolak"}`. Sekarang agent bisa menjawab jujur ("sistem pesanan sedang bermasalah") atau mengeskalasi.

## Kuis

### Soal 1
Error mana yang sebaiknya ditandai `isRetryable: true`?

- [x] Layanan pembayaran timeout
  > Benar. Timeout bersifat sementara, jadi mencoba lagi nanti bisa berhasil.
- [ ] Format tanggal di input salah
  > Salah. Ini error validasi. Input-nya yang harus diperbaiki.
- [ ] Saldo pelanggan tidak cukup
  > Salah. Ini error logika bisnis, dan mencoba lagi tidak mengubah hasilnya.
- [ ] Pengguna tidak berwenang mengakses data
  > Salah. Error izin tidak akan berubah dengan mencoba lagi.

### Soal 2
Tool gagal mengakses database lalu mengembalikan `[]`. Apa akibatnya?

- [x] Agent menyimpulkan datanya tidak ada dan menyampaikan kesimpulan yang salah
  > Benar. Bagi Claude, daftar kosong berarti hasil yang valid.
- [ ] Agent otomatis mencoba lagi
  > Salah. Tidak ada tanda bahwa sesuatu gagal, jadi tidak ada alasan mencoba lagi.
- [ ] API menolak `tool_result` yang kosong
  > Salah. Daftar kosong adalah hasil yang valid bagi API.
- [ ] Tidak ada masalah, karena hasilnya memang kosong
  > Salah. Hasilnya kosong karena gagal akses, bukan karena datanya tidak ada.

### Soal 3
Kenapa laporan error sebaiknya menyertakan hasil parsial?

- [ ] Supaya laporan error terlihat lebih panjang
  > Salah. Panjang bukan tujuannya.
- [ ] Karena API mewajibkan field `partial_results` di setiap `tool_result` yang menandai `is_error: true`
  > Salah. Ini praktik desain, bukan aturan API.
- [ ] Supaya Claude tahu tool-nya rusak dan tidak memanggilnya lagi
  > Salah. Hasil parsial tidak menyatakan bahwa tool rusak.
- [x] Supaya agent tidak mengulang pekerjaan yang sudah selesai dan bisa melanjutkan dari situ
  > Benar. Hasil parsial membantu agent pulih dengan efisien.

### Soal 4
Apa beda yang benar antara "tidak punya izin" dan "tidak ada hasil"?

- [ ] Keduanya sebaiknya dikembalikan sebagai daftar kosong, supaya kode agent cukup menangani satu bentuk hasil saja
  > Salah. Ini anti-pattern yang menutup peluang agent untuk pulih.
- [x] "Tidak ada hasil" dikembalikan sebagai daftar kosong, sedangkan "tidak punya izin" sebagai error yang jelas
  > Benar. Keduanya menuntut tindakan agent yang berbeda.
- [ ] Keduanya ditandai `isRetryable: true`
  > Salah. Tidak satu pun berubah hanya dengan mencoba lagi.
- [ ] Keduanya dikembalikan sebagai teks "gagal" yang sama, supaya Claude memperlakukan kedua kasus dengan cara yang konsisten
  > Salah. Hasil kosong yang valid bukan kegagalan.

### Soal 5
Mana laporan error yang paling membantu agent pulih?

- [ ] `"gagal"`
  > Salah. Agent tidak tahu kenapa gagal atau apa yang harus dilakukan.
- [ ] `{"status": "error", "message": "Terjadi kesalahan saat memproses permintaan, silakan coba lagi nanti"}`
  > Salah. Masih tidak ada jenis error, hasil parsial, maupun alternatif.
- [ ] `[]`
  > Salah. Ini menyembunyikan kegagalan sebagai hasil kosong.
- [x] Laporan berisi jenis error, `isRetryable`, apa yang dicoba, hasil parsial, dan alternatif
  > Benar. Agent punya bahan lengkap untuk memutuskan langkah berikutnya.

## Let's Keep Learning

Saat soal menyebut agent yang menarik kesimpulan aneh dari data kosong, curigai dulu laporan error tool-nya. Berikutnya, topik Gerbang terprogram membahas cara memastikan aturan bisnis yang wajib benar-benar ditegakkan.
