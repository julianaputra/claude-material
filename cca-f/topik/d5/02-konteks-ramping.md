---
id: d5-1
related: [d5-0, d1-3]
---

# Konteks tetap ramping

## Why This Matters

Di topik Lost-in-the-middle, kamu belajar menyusun konteks sesuai kurva perhatian. Cara yang lebih baik lagi adalah mencegah konteks membengkak sejak awal. Setiap hasil tool masuk ke riwayat, dan riwayat dikirim ulang di setiap putaran. Hasil tool berisi 40 field, padahal hanya 5 yang dibutuhkan, berarti biaya lebih besar dan lebih banyak "bagian tengah" yang terlewat. Ujian menguji teknik-teknik untuk menjaga konteks tetap ramping.

## Core Concepts

### Buang yang tidak dibutuhkan

Teknik pertama adalah tidak memasukkan hal yang tidak berguna ke riwayat.

- **Trim output tool** ke field yang dibutuhkan langkah berikutnya, sebelum ditambahkan ke riwayat. Ini bisa dilakukan dengan hook PostToolUse (topik Gerbang terprogram)
- **Buang pesan seremonial** seperti "file saved successfully" yang tidak membawa informasi
- **Ringkasan progresif:** setiap beberapa pemanggilan tool, ganti riwayat rinci dengan ringkasannya

### Simpan fakta di tempat yang aman

Teknik kedua menjaga fakta penting supaya tidak hilang saat riwayat diringkas.

- **Blok fakta kunci:** nama, angka, tanggal, dan keputusan disimpan di blok terstruktur di bagian atas prompt dan diperbarui setiap ada fakta baru
- **File scratchpad:** temuan ditulis ke file di luar konteks, lalu hanya bagian yang dibutuhkan yang dibaca ulang
- Inti scratchpad adalah **membaca ulang secara selektif**. Scratchpad yang dimasukkan utuh ke setiap prompt hanya mengulang masalah konteks yang membengkak

### Alihkan ke subagent

Teknik ketiga memindahkan pekerjaan yang "berisik" ke konteks lain.

- Menganalisis 10 file berarti 10 konteks subagent yang terfokus, masing-masing mengembalikan ringkasan, bukan satu konteks yang menampung kesepuluh file
- Agent utama hanya menyimpan satu baris ringkasan, bukan isi 15 file
- Minta subagent mengembalikan hasil terstruktur, bukan data mentah

## Jebakan Ujian

Memasukkan seluruh output tool (atau seluruh isi scratchpad) ke riwayat "supaya tidak ada yang hilang". Konteks jadi membengkak, mahal, dan fakta penting terkubur. Jawaban yang benar memakai trim, ringkasan, blok fakta, scratchpad yang dibaca selektif, atau subagent.

## Worked Examples

Contoh pertama merampingkan output tool. Contoh kedua memakai scratchpad dan subagent untuk investigasi panjang.

### Contoh 1: lookup_order dengan 40 field

`lookup_order` mengembalikan lebih dari 40 field (alamat gudang, kode internal, riwayat status lengkap), padahal agent refund hanya butuh 5.

1. **Tentukan field yang dibutuhkan:** `order_id`, `status`, `total`, `items`, dan `return_eligible`.
2. **Trim sebelum masuk riwayat:** Pasang hook PostToolUse untuk `lookup_order` yang hanya mengembalikan kelima field itu.
3. **Rasakan dampaknya:** Setiap putaran berikutnya mengirim 5 field, bukan 40. Biaya turun, dan field penting tidak tenggelam di antara field yang tidak relevan.

```python
# Kode ilustrasi (pseudocode): hook PostToolUse yang hanya menyimpan field relevan
@hook("PostToolUse", tool="lookup_order")
def trim_order_fields(result):
    return {k: result[k] for k in
            ["order_id", "status", "total", "items", "return_eligible"]}
```

### Contoh 2: Investigasi modul pembayaran

Agent menyelidiki modul pembayaran yang melibatkan puluhan file. Setelah satu jam, konteksnya penuh dengan isi file, dan agent mulai mengulang pencarian yang sudah pernah dilakukan.

1. **Tulis temuan ke scratchpad:** Setiap temuan penting, misalnya "refund() dipanggil dari 3 tempat", ditulis ke file scratchpad.
2. **Alihkan pembacaan file ke subagent:** "Telusuri dependensi modul pembayaran" dikerjakan subagent yang membaca 15 file dan mengembalikan satu kalimat ringkasan.
3. **Baca ulang secara selektif:** Saat butuh informasi tentang refund, agent hanya membaca bagian scratchpad tentang refund, bukan seluruh file.

## Kuis

### Soal 1
`lookup_order` mengembalikan 40 field, tapi agent hanya butuh 5. Apa langkah terbaik?

- [ ] Memasukkan semua 40 field ke riwayat supaya tidak ada informasi yang hilang
  > Salah. Konteks membengkak, dan field penting tenggelam.
- [ ] Memakai model dengan context window lebih besar
  > Salah. Ini tidak mengurangi kebisingan.
- [x] Trim output ke 5 field yang dibutuhkan sebelum ditambahkan ke riwayat
  > Benar. Misalnya dengan hook PostToolUse.
- [ ] Meminta Claude mengabaikan field yang tidak penting saat membaca hasil tool-nya
  > Salah. Field itu tetap ada di konteks dan tetap dibayar.

### Soal 2
Apa inti dari pola scratchpad?

- [x] Temuan disimpan di file di luar konteks, lalu hanya bagian yang dibutuhkan yang dibaca ulang
  > Benar. Pembacaan selektif adalah kuncinya.
- [ ] Seluruh isi scratchpad dimasukkan ke setiap prompt, supaya Claude selalu melihat semua temuan sebelumnya
  > Salah. Ini mengulang masalah konteks yang membengkak.
- [ ] Scratchpad menggantikan CLAUDE.md
  > Salah. Keduanya punya fungsi berbeda.
- [ ] Scratchpad hanya dipakai oleh manusia
  > Salah. Agent sendiri yang menulis dan membacanya.

### Soal 3
Agent harus menganalisis 10 file besar. Pendekatan mana yang menjaga konteks tetap ramping?

- [ ] Membaca kesepuluh file ke satu konteks
  > Salah. Konteksnya penuh, dan banyak isi yang terlewat.
- [ ] Membaca hanya file pertama
  > Salah. Analisisnya jadi tidak lengkap.
- [ ] Menggabungkan kesepuluh file menjadi satu file panjang, lalu membacanya sekaligus di konteks utama
  > Salah. Isinya tetap sama besar.
- [x] Sepuluh subagent dengan konteks terfokus yang masing-masing mengembalikan ringkasan
  > Benar. Agent utama hanya menyimpan ringkasannya.

### Soal 4
Kenapa pesan seperti "file saved successfully" sebaiknya dibuang dari riwayat?

- [ ] Karena pesan itu menyebabkan error di putaran berikutnya
  > Salah. Pesan itu tidak menyebabkan error.
- [x] Karena tidak membawa informasi berguna tapi tetap memakan token di setiap putaran
  > Benar. Ini disebut membuang pesan seremonial.
- [ ] Karena Claude tidak bisa membacanya setelah beberapa putaran berlalu, sehingga isinya terbuang percuma
  > Salah. Claude bisa membacanya, tapi tidak ada gunanya.
- [ ] Karena API menolaknya
  > Salah. API menerimanya.

### Soal 5
Apa fungsi blok fakta kunci yang diperbarui terus?

- [ ] Menggantikan semua tool
  > Salah. Tool tetap dibutuhkan.
- [ ] Menyimpan seluruh output tool
  > Salah. Blok ini hanya berisi fakta penting.
- [x] Menjaga nama, angka, tanggal, dan keputusan penting supaya tidak hilang saat riwayat diringkas
  > Benar. Blok ini disertakan di setiap prompt.
- [ ] Membuat prompt lebih panjang supaya lebih teliti
  > Salah. Tujuannya justru ringkas dan fokus.

## Let's Keep Learning

Tiga langkah: buang yang tidak perlu, simpan fakta di tempat yang aman, dan alihkan pekerjaan berisik ke subagent. Berikutnya, topik Tanda degradasi konteks membahas cara mengenali saat model mulai kehilangan benang merah.
