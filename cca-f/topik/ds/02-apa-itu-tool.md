---
id: ds-1
related: [ds-2, d1-0]
---

# Apa itu tool

## Why This Matters

Tanpa tool, Claude hanya bisa menulis teks dari apa yang ada di percakapan. Dengan tool, Claude bisa mencari pesanan, membaca file, atau memproses refund. Domain 2 (18%) seluruhnya tentang tool, dan hampir semua skenario ujian melibatkan agent yang memakai tool. Topik ini menjelaskan cara kerja dasarnya: bagaimana Claude meminta tool dan bagaimana hasilnya dikembalikan.

## Core Concepts

### Tool: fungsi yang boleh diminta Claude

**Tool** adalah fungsi di aplikasimu yang kamu perkenalkan ke Claude lewat parameter `tools` di request. Setiap tool punya nama, deskripsi, dan `input_schema`, yaitu aturan bentuk input yang ditulis dalam format **JSON Schema**.

- `name`: nama tool, misalnya `lookup_order`
- `description`: penjelasan kapan dan untuk apa tool dipakai. Claude membaca deskripsi ini untuk memilih tool (dibahas di topik Deskripsi tool)
- `input_schema`: field apa saja yang dibutuhkan beserta tipenya, misalnya `order_id` bertipe string dan wajib diisi
- Isinya bisa apa saja yang bisa dilakukan kodemu: query database, memanggil API lain, membaca file

### tool_use: Claude meminta, bukan menjalankan

Kalau Claude memutuskan butuh tool, responsnya berisi blok **`tool_use`** dengan `id`, `name`, dan `input`, serta `stop_reason: "tool_use"`. Claude tidak menjalankan apa pun dan tidak punya akses langsung ke sistemmu. Kodemu yang menjalankan fungsinya.

- `input` sudah berbentuk JSON sesuai `input_schema`, misalnya `{"order_id": "19384"}`
- Satu respons bisa berisi lebih dari satu blok `tool_use`
- Karena kodemu yang menjalankan, kodemu bisa memeriksa atau menolak permintaan sebelum dijalankan. Ini dasar topik Gerbang terprogram

### tool_result: mengembalikan hasil ke Claude

Hasil tool dikirim balik ke Claude sebagai pesan `user` berisi blok **`tool_result`**. Blok ini membawa `tool_use_id` yang sama dengan `id` permintaannya, supaya Claude tahu hasil itu milik permintaan yang mana.

- Sebelum `tool_result`, respons Claude yang berisi `tool_use` harus ditambahkan dulu ke riwayat sebagai pesan `assistant`
- Kalau tool gagal, tetap kirim `tool_result` berisi keterangan error dengan `is_error: true` (dibahas di topik Error terstruktur)
- Setelah menerima hasilnya, Claude bisa menjawab atau meminta tool lain

## Jebakan Ujian

Mengira Claude menjalankan tool sendiri atau bisa langsung mengakses database dan sistemmu. Semua akses lewat kodemu, artinya kontrol keamanan (izin, validasi, batas) juga ada di kodemu, bukan di prompt.

## Worked Examples

Contoh pertama memperlihatkan cara mendefinisikan tool. Contoh kedua menelusuri satu putaran lengkap: Claude meminta, kodemu menjalankan, lalu Claude menjawab.

### Contoh 1: Mendefinisikan tool lookup_order

Toko online ingin Claude bisa mengecek status pesanan pelanggan.

1. **Tentukan nama dan deskripsi:** Nama `lookup_order`, deskripsi "Mencari status pesanan berdasarkan nomor pesanan. Mengembalikan status, tanggal kirim, dan nominal."
2. **Tulis input_schema:** Satu field `order_id` bertipe string, wajib diisi.
3. **Kirim bersama request:** Masukkan definisi tool ke parameter `tools`. Claude kini tahu tool ini ada dan boleh memintanya.

```json
{
  "name": "lookup_order",
  "description": "Mencari status pesanan berdasarkan nomor pesanan. Mengembalikan status, tanggal kirim, dan nominal.",
  "input_schema": {
    "type": "object",
    "properties": { "order_id": { "type": "string", "description": "Nomor pesanan, mis. 19384" } },
    "required": ["order_id"]
  }
}
```

### Contoh 2: Satu putaran tool dari awal sampai akhir

Pelanggan bertanya: "Pesanan #19384 saya sudah dikirim belum?"

1. **Claude meminta tool:** Respons berisi blok `tool_use` dengan `name: "lookup_order"` dan `input: {"order_id": "19384"}`, serta `stop_reason: "tool_use"`.
2. **Kodemu menjalankan dan mengembalikan hasil:** Fungsi `lookup_order` dijalankan dan menghasilkan `{"status": "dikirim", "tanggal_kirim": "2026-12-05"}`. Kodemu menambahkan respons Claude sebagai pesan `assistant`, lalu pesan `user` berisi `tool_result` dengan `tool_use_id` yang sama, dan mengirim request lagi.
3. **Claude menjawab:** Respons kedua berisi teks "Pesanan Anda sudah dikirim pada 5 Desember 2026." dengan `stop_reason: "end_turn"`.

```python
messages += [
    {"role": "assistant", "content": resp.content},       # berisi blok tool_use
    {"role": "user", "content": [{
        "type": "tool_result",
        "tool_use_id": blok_tool_use.id,                   # id yang sama
        "content": '{"status": "dikirim", "tanggal_kirim": "2026-12-05"}'
    }]},
]
```

## Let's Keep Learning

Perhatikan bahwa satu putaran tool butuh dua request. Bagaimana kalau Claude butuh tiga, lima, atau sepuluh tool berturut-turut? Itulah yang dibahas di Agent vs. chatbot biasa, lalu Agentic loop.
