---
id: ds-0
related: [ds-1, d1-8]
---

# Dasar Claude API

## Why This Matters

Semua yang diuji di CCA-F, mulai dari agent, tool, MCP, sampai Claude Code, dibangun di atas satu hal yang sama: aplikasi memanggil Claude lewat API. Kalau kamu paham bentuk request dan respons-nya, topik-topik berikutnya tinggal berupa variasi dari pola yang sama. Topik ini memperkenalkan istilah yang akan terus dipakai: `messages`, `user`, `assistant`, system prompt, token, dan `stop_reason`.

## Core Concepts

### Request: apa yang dikirim ke Claude

**API** (Application Programming Interface) adalah cara sebuah program berbicara dengan program lain. Untuk Claude, program kita mengirim **request** ke **Messages API** berisi model yang dipakai, batas panjang jawaban, dan isi percakapan.

- `model`: model Claude yang dipakai, misalnya `claude-sonnet-5-5` (pilihan model dibahas di topik Pemilihan model)
- `max_tokens`: batas panjang jawaban. **Token** adalah potongan teks (sebagian kata, satu kata, atau tanda baca) yang dipakai model untuk membaca dan menulis, sekaligus menjadi dasar hitungan biaya
- `messages`: daftar pesan percakapan
- `system`: **system prompt**, yaitu instruksi umum (peran, aturan, gaya) yang berlaku untuk seluruh percakapan. Sifatnya opsional

### Peran dalam percakapan: user dan assistant

Array `messages` berisi giliran yang bergantian antara **`user`** (kamu atau aplikasimu) dan **`assistant`** (Claude). Pesan pertama selalu dari `user`.

- Untuk melanjutkan percakapan, tambahkan jawaban Claude sebagai pesan `assistant`, lalu pertanyaan berikutnya sebagai pesan `user`
- API bersifat **stateless**: Claude tidak menyimpan apa pun di antara dua request. Setiap request harus membawa seluruh riwayat percakapan
- Karena riwayat dikirim ulang, request makin panjang di setiap giliran, jadi jumlah token dan biayanya pun ikut naik

### Respons: apa yang dikembalikan Claude

Respons berisi **`content`** (jawaban Claude dalam bentuk daftar blok), **`stop_reason`** (alasan Claude berhenti menulis), dan **`usage`** (jumlah token input dan output yang terpakai).

- `content` berupa daftar blok, bukan satu teks, karena satu jawaban bisa berisi beberapa jenis blok. Untuk jawaban biasa, isinya satu blok teks
- `stop_reason: "end_turn"` berarti Claude selesai menjawab dengan wajar. `"max_tokens"` berarti jawaban terpotong karena batas `max_tokens` tercapai
- `usage` dipakai untuk menghitung biaya dan memantau anggaran token

## Jebakan Ujian

Menganggap Claude "ingat" percakapan sebelumnya. Kalau sebuah soal menyebut Claude kehilangan konteks di tengah percakapan, periksa dulu apakah riwayatnya benar-benar dikirim ulang di setiap request.

## Worked Examples

Dua contoh berikut memperlihatkan satu request sederhana, lalu cara melanjutkannya menjadi percakapan dua giliran.

### Contoh 1: Request pertama untuk meringkas catatan rapat

Kamu ingin Claude meringkas catatan rapat menjadi tiga poin untuk seorang manajer.

1. **Siapkan system prompt:** Tulis peran dan aturannya, misalnya "Kamu asisten yang menulis ringkasan rapat singkat untuk manajer. Gunakan bahasa formal."
2. **Kirim request:** Isi `messages` dengan satu pesan `user` berisi catatan rapat dan permintaan "Ringkas dalam 3 poin." Tentukan `model` dan `max_tokens`.
3. **Baca respons:** Ambil teks dari blok di `content`, pastikan `stop_reason` bernilai `end_turn` (bukan terpotong), dan catat `usage` untuk menghitung biaya.

```python
resp = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=1024,
    system="Kamu asisten yang menulis ringkasan rapat singkat untuk manajer.",
    messages=[{"role": "user", "content": catatan_rapat + "\n\nRingkas dalam 3 poin."}],
)
print(resp.content[0].text)   # teks ringkasan
print(resp.stop_reason)       # "end_turn" jika selesai wajar
print(resp.usage)             # token input dan output
```

### Contoh 2: Melanjutkan menjadi percakapan dua giliran

Setelah membaca ringkasan, kamu bertanya: "Poin kedua maksudnya apa?"

1. **Susun ulang riwayat:** Kirim semua giliran: pesan `user` pertama (catatan rapat), jawaban Claude sebagai pesan `assistant`, lalu pertanyaan baru sebagai pesan `user`.
2. **Pahami kenapa harus begitu:** Kalau kamu hanya mengirim "Poin kedua maksudnya apa?", Claude tidak tahu poin kedua yang mana. API-nya stateless, jadi riwayat yang dikirim itulah satu-satunya ingatan Claude.
3. **Perhatikan polanya:** Riwayat bertambah di setiap giliran. Pola "kirim riwayat, terima jawaban, tambahkan ke riwayat" inilah yang nanti menjadi dasar agentic loop.

```python
messages = [
    {"role": "user", "content": catatan_rapat + "\n\nRingkas dalam 3 poin."},
    {"role": "assistant", "content": ringkasan},          # jawaban Claude sebelumnya
    {"role": "user", "content": "Poin kedua maksudnya apa?"},
]
```

## Kuis

### Soal 1
Apa fungsi `system` prompt dalam sebuah request?

- [ ] Menyimpan riwayat percakapan di server, sehingga request berikutnya tidak perlu mengirimnya lagi
  > Salah. Riwayat ada di `messages`, dan aplikasimu yang harus mengirimnya ulang setiap kali.
- [x] Memberi instruksi umum (peran, aturan, gaya) untuk seluruh percakapan
  > Benar. System prompt berlaku untuk semua giliran dalam percakapan itu.
- [ ] Membatasi panjang jawaban Claude agar tidak melebihi jumlah token tertentu
  > Salah. Panjang jawaban dibatasi oleh `max_tokens`.
- [ ] Memilih model yang dipakai
  > Salah. Model dipilih lewat parameter `model`.

### Soal 2
Pesan pertama di array `messages` harus memakai peran apa?

- [x] `user`
  > Benar. Percakapan selalu dimulai dari `user`, lalu bergantian dengan `assistant`.
- [ ] `assistant`
  > Salah. `assistant` adalah jawaban Claude, yang datang setelah pesan `user`.
- [ ] `system`
  > Salah. System prompt dikirim lewat parameter `system` yang terpisah, bukan sebagai pesan di `messages`.
- [ ] Bebas, urutannya tidak penting
  > Salah. Giliran harus bergantian dan dimulai dari `user`.

### Soal 3
Setelah mendapat ringkasan, kamu mengirim request baru yang hanya berisi "Poin kedua maksudnya apa?". Apa yang terjadi?

- [ ] Claude menjawab dengan tepat karena masih ingat ringkasan dari request sebelumnya
  > Salah. API bersifat stateless, jadi Claude tidak menyimpan apa pun di antara request.
- [ ] API menolak request karena tidak ada riwayat
  > Salah. Request-nya tetap valid. Masalahnya, Claude tidak punya konteks.
- [ ] Claude otomatis mengambil riwayat percakapan yang tersimpan di server Anthropic
  > Salah. Riwayat tidak disimpan di server; aplikasimu yang harus mengirimnya.
- [x] Claude tidak tahu "poin kedua" yang mana, karena riwayatnya tidak dikirim
  > Benar. Riwayat yang dikirim adalah satu-satunya ingatan Claude.

### Soal 4
Sebuah respons berisi `stop_reason: "max_tokens"`. Artinya apa?

- [ ] Claude selesai menjawab dengan wajar
  > Salah. Selesai dengan wajar ditandai dengan `end_turn`.
- [x] Jawaban terpotong karena batas `max_tokens` tercapai
  > Benar. Jangan perlakukan jawaban ini sebagai jawaban yang lengkap.
- [ ] Claude meminta tool
  > Salah. Permintaan tool ditandai dengan `tool_use` (dibahas di topik Apa itu tool).
- [ ] Request melebihi kuota token harian milik akun
  > Salah. Masalah kuota muncul sebagai error dari API, bukan sebagai `stop_reason`.

### Soal 5
Field mana di respons yang dipakai untuk menghitung biaya sebuah request?

- [ ] `content`
  > Salah. `content` berisi jawaban Claude.
- [ ] `stop_reason`
  > Salah. `stop_reason` menjelaskan alasan Claude berhenti menulis.
- [x] `usage`
  > Benar. `usage` mencatat jumlah token input dan output yang terpakai, yang menjadi dasar biaya.
- [ ] `max_tokens`
  > Salah. `max_tokens` adalah batas yang kamu tetapkan di request, bukan jumlah token yang benar-benar terpakai.

## Let's Keep Learning

Sudah paham bentuk request dan respons? Selanjutnya pelajari Pemilihan model untuk tahu model mana yang dipakai, lalu Apa itu tool untuk melihat bagaimana Claude bisa melakukan lebih dari sekadar menulis teks.
