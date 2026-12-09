---
id: d2-0
related: [ds-1, d2-1]
---

# Deskripsi tool = routing

## Why This Matters

Di topik Apa itu tool, kamu belajar bahwa setiap tool punya `name`, `description`, dan `input_schema`. Saat agent punya beberapa tool, Claude harus memilih tool yang tepat untuk setiap permintaan. Pemilihan ini disebut **routing**. Kalau routing-nya salah, misalnya Claude membuat pelanggan baru padahal seharusnya mencari pelanggan lama, agent melakukan hal yang salah meskipun loop-nya benar. Domain 2 (Desain tool & MCP) berbobot 18%, dan soal tentang tool yang salah pilih hampir selalu muncul.

## Core Concepts

### Deskripsi adalah mekanisme routing utama

Claude memilih tool terutama dengan membaca `description`-nya. Bukan dari nama tool, dan bukan dari petunjuk yang diselipkan di system prompt.

- Nama yang bagus membantu, tapi tidak cukup untuk membedakan dua tool yang mirip
- Petunjuk di system prompt seperti "pakai tool X untuk Y" adalah tambalan, bukan perbaikan
- Kalau Claude salah pilih tool, tempat pertama yang diperbaiki adalah deskripsinya

### Isi deskripsi yang baik

Deskripsi yang baik menjawab pertanyaan yang akan diajukan Claude sebelum memakai tool itu.

- **Tujuan dalam satu kalimat:** apa yang dilakukan tool ini
- **Parameter:** tipe, format, dan batasan, misalnya "customer_id: string, format UUID, wajib"
- **Batas:** apa yang TIDAK dilakukan tool ini dan tool mana yang harus dipakai sebagai gantinya
- **Hasil kosong dan error:** bentuk hasil saat tidak ada data dan saat gagal (dibahas di topik Error terstruktur)

### Batas antar tool yang mirip

Salah pilih tool paling sering terjadi pada tool yang mirip, misalnya `search_customers` dan `create_customer`. Kalimat batas (*boundary statement*) mencegah keduanya tertukar.

- Tulis secara eksplisit: "Gunakan ini untuk MENCARI pelanggan yang sudah ada. Untuk membuat pelanggan baru, gunakan create_customer."
- Kalimat batas ditulis di kedua tool, supaya kedua arahnya jelas
- Satu atau dua contoh pemanggilan juga membantu Claude memahami kapan tool itu dipakai

## Jebakan Ujian

Memperbaiki salah pilih tool dengan mengganti nama tool, atau dengan menambah aturan di system prompt. Keduanya tidak menyentuh mekanisme routing yang sebenarnya. Jawaban yang benar adalah memperbaiki deskripsinya: tambahkan tujuan yang jelas dan kalimat batas.

## Worked Examples

Contoh pertama menulis deskripsi yang lengkap. Contoh kedua memperbaiki agent yang sering salah pilih tool.

### Contoh 1: Menulis deskripsi search_customers

Agent CRM punya tool untuk mencari pelanggan. Deskripsi awalnya hanya "Cari pelanggan".

1. **Tulis tujuannya:** "Mencari data pelanggan yang SUDAH ADA di CRM berdasarkan nama, email, atau wilayah. Mengembalikan maksimal 20 hasil."
2. **Tambahkan batas:** "Untuk membuat pelanggan baru, gunakan create_customer." Kalimat ini mencegah Claude memakai tool pencarian untuk tugas pembuatan, dan sebaliknya.
3. **Jelaskan hasil kosong dan error:** Tulis bahwa tool mengembalikan `{"matches": []}` jika tidak ada yang cocok, dan `{"error": "permission_denied"}` jika tidak punya akses baca. Dengan ini, Claude bisa membedakan "tidak ada pelanggan" dari "tidak boleh melihat".

```json
{
  "name": "search_customers",
  "description": "Mencari data pelanggan yang SUDAH ADA di CRM berdasarkan nama, email, atau wilayah. Mengembalikan maksimal 20 hasil berisi id, nama, email, dan status akun. Untuk membuat pelanggan baru, gunakan create_customer. Mengembalikan {\"matches\": []} jika tidak ada yang cocok; {\"error\": \"permission_denied\"} jika tidak punya akses baca CRM.",
  "input_schema": {
    "type": "object",
    "properties": {
      "query":  { "type": "string", "description": "Nama, email, atau sebagian teksnya" },
      "region": { "type": "string", "enum": ["NA", "EMEA", "APAC"] },
      "limit":  { "type": "integer", "minimum": 1, "maximum": 20, "default": 10 }
    },
    "required": ["query"]
  }
}
```

### Contoh 2: Agent membuat pelanggan ganda

Pengguna menulis "Cek apakah Budi Santoso sudah terdaftar." Agent malah memanggil `create_customer`, sehingga muncul data ganda. Deskripsi kedua tool hanya "Pelanggan" dan "Buat pelanggan".

1. **Diagnosis:** Kedua deskripsi terlalu singkat. Tidak ada yang menyebut bahwa satu tool untuk mencari dan yang lain untuk membuat, jadi Claude menebak.
2. **Tolak tambalan:** Mengganti nama menjadi `find_customer_v2` atau menulis "jangan membuat pelanggan kalau hanya ditanya" di system prompt tidak memperbaiki sumber masalahnya.
3. **Perbaiki deskripsi:** Tulis tujuan, parameter, dan kalimat batas di kedua tool. `create_customer` diberi kalimat "Hanya untuk pelanggan BARU. Cari dulu dengan search_customers untuk menghindari data ganda."

## Kuis

### Soal 1
Bagian mana yang menjadi mekanisme utama Claude memilih tool?

- [x] Deskripsi tool
  > Benar. Deskripsi adalah mekanisme routing utama.
- [ ] Urutan tool di daftar `tools`
  > Salah. Urutan bukan dasar pemilihan.
- [ ] Nama tool
  > Salah. Nama membantu, tapi tidak cukup untuk membedakan tool yang mirip.
- [ ] Petunjuk di system prompt
  > Salah. Petunjuk di system prompt hanya tambalan, bukan mekanisme utama.

### Soal 2
Apa fungsi kalimat batas (*boundary statement*) dalam deskripsi tool?

- [x] Menyebut apa yang tidak dilakukan tool ini dan tool mana yang dipakai sebagai gantinya
  > Benar. Kalimat ini mencegah tool yang mirip tertukar.
- [ ] Membatasi jumlah karakter deskripsi
  > Salah. Ini bukan soal panjang teks.
- [ ] Membatasi berapa kali tool boleh dipanggil dalam satu percakapan, supaya Claude tidak memakainya berlebihan
  > Salah. Deskripsi tidak menegakkan batas pemanggilan.
- [ ] Menentukan tipe data parameter
  > Salah. Tipe data diatur di `input_schema`.

### Soal 3
Agent sering memakai `create_customer` padahal seharusnya `search_customers`. Apa perbaikan terbaik?

- [ ] Mengganti nama `create_customer` menjadi `new_customer_record`
  > Salah. Mengganti nama tidak memperbaiki mekanisme routing yang sebenarnya.
- [ ] Menambahkan "selalu cari pelanggan dulu sebelum membuat yang baru" di system prompt
  > Salah. Ini tambalan di tempat yang salah.
- [ ] Menghapus `search_customers` supaya Claude tidak perlu memilih di antara dua tool yang mirip
  > Salah. Kemampuan mencari jadi hilang.
- [x] Memperbaiki deskripsi kedua tool dengan tujuan yang jelas dan kalimat batas
  > Benar. Deskripsi adalah tempat yang tepat untuk memperbaiki salah pilih tool.

### Soal 4
Kenapa deskripsi sebaiknya menyebut bentuk hasil kosong dan bentuk error?

- [ ] Supaya Claude bisa menjalankan tool sendiri dan menangani error-nya tanpa bantuan kodemu
  > Salah. Claude tidak menjalankan tool. Kodemu yang menjalankannya.
- [x] Supaya Claude bisa membedakan "memang tidak ada data" dari "gagal mengakses"
  > Benar. Kedua situasi itu menuntut tindakan yang berbeda.
- [ ] Supaya hasil tool lebih pendek
  > Salah. Ini tidak berhubungan dengan panjang hasil.
- [ ] Karena API menolak definisi tool yang deskripsinya tidak punya bagian tentang error
  > Salah. API tidak mewajibkannya, tapi deskripsi yang baik menyertakannya.

### Soal 5
Mana deskripsi yang paling baik untuk tool pencarian pesanan?

- [ ] "Pesanan"
  > Salah. Terlalu singkat, dan Claude harus menebak kegunaannya.
- [ ] "Tool yang sangat penting, selalu gunakan ini"
  > Salah. Tidak menjelaskan tujuan, parameter, maupun batas.
- [x] "Mencari pesanan yang sudah ada berdasarkan nomor pesanan (string, misalnya '#19384'). Untuk refund, gunakan process_refund. Mengembalikan `{"error": "not_found"}` jika pesanan tidak ada."
  > Benar. Ada tujuan, format parameter, kalimat batas, dan bentuk error.
- [ ] "lookup_order_v2_final"
  > Salah. Ini nama, bukan deskripsi.

## Let's Keep Learning

Saat menemukan soal tentang tool yang salah pilih, tanyakan dulu: "Apakah deskripsinya sudah jelas dan punya kalimat batas?" Berikutnya, topik Jumlah tool per agent membahas kenapa terlalu banyak tool juga membuat Claude salah pilih.
