---
id: d2-2
related: [d2-0, d4-4]
---

# tool_choice

## Why This Matters

Secara default, Claude sendiri yang memutuskan apakah akan memanggil tool atau langsung menjawab dengan teks. Kadang kamu butuh kepastian, misalnya pipeline yang harus selalu menerima data dalam bentuk JSON yang sesuai skema. Parameter `tool_choice` mengatur seberapa wajib Claude memanggil tool. Ujian sering bertanya "bagaimana memastikan Claude selalu mengembalikan JSON terstruktur?", dan jawabannya selalu berupa mekanisme seperti ini, bukan instruksi di prompt.

## Core Concepts

### Tiga nilai tool_choice

`tool_choice` adalah parameter request yang menentukan apakah Claude boleh, wajib, atau wajib memakai tool tertentu.

- `{"type": "auto"}`: Claude boleh menjawab dengan teks ATAU memanggil tool. Ini default, cocok saat Claude perlu memutuskan sendiri
- `{"type": "any"}`: Claude WAJIB memanggil salah satu tool, tapi boleh memilih yang mana
- `{"type": "tool", "name": "extract_data"}`: Claude WAJIB memanggil tool itu. Ini cara klasik memaksa output terstruktur

### Memaksa output terstruktur lewat tool

Trik klasiknya: buat tool yang `input_schema`-nya adalah bentuk data yang kamu inginkan, lalu paksa Claude memanggilnya. Input yang ditulis Claude untuk tool itu adalah data terstrukturmu.

- Kodemu tidak perlu menjalankan apa pun. Cukup ambil `input` dari blok `tool_use`
- Skema JSON memastikan bentuk datanya, misalnya field wajib dan tipe data
- Alternatif modern: **structured outputs**, fitur API yang menjamin jawaban sesuai skema JSON lewat *constrained decoding* (misalnya `strict: true` pada tool). Detailnya dibahas di tahap Prompt & output terstruktur

### Mekanisme, bukan instruksi

Instruksi seperti "selalu jawab dalam JSON" di system prompt hanya memberi peluang besar, bukan jaminan. Format yang wajib benar harus dijamin oleh mekanisme.

- Beberapa model terbaru menolak pemaksaan tool (`any` atau `tool` bernama) dengan error 400. Untuk model itu, Anthropic menyarankan structured outputs, atau `auto` ditambah tool yang `strict`
- Prinsip ujiannya tetap sama: jaminan format datang dari mekanisme
- Skema menjamin bentuk data, tapi tidak menjamin isinya benar. Nilai yang keliru tetap perlu dicek dengan cara lain

## Jebakan Ujian

"Tambahkan 'selalu jawab dalam JSON' ke system prompt." Ini opsi jebakan. Jawaban yang benar adalah mekanisme: tool dengan skema JSON yang dipaksa lewat `tool_choice`, atau structured outputs.

## Worked Examples

Contoh pertama memaksa ekstraksi data lewat tool. Contoh kedua memilih nilai `tool_choice` yang tepat untuk situasi berbeda.

### Contoh 1: Ekstraksi data faktur yang selalu berbentuk JSON

Pipeline akuntansi menerima faktur dalam bentuk teks dan butuh `nomor`, `tanggal`, dan `total` dalam format yang selalu sama. Versi lamanya meminta "jawab dalam JSON" di prompt, dan sesekali Claude menambahkan kalimat pembuka sehingga parser gagal.

1. **Definisikan tool sebagai skema:** Buat tool `extract_invoice` dengan `input_schema` berisi ketiga field dan tandai semuanya sebagai `required`.
2. **Paksa pemanggilannya:** Kirim request dengan `tool_choice={"type": "tool", "name": "extract_invoice"}`. Claude tidak punya pilihan selain memanggil tool itu.
3. **Ambil datanya:** Baca `input` dari blok `tool_use`. Tidak ada teks pembuka lagi yang merusak parser, karena datanya sudah terstruktur.

```python
resp = client.messages.create(
    model="claude-sonnet-5-5", max_tokens=1024,
    tools=[{
        "name": "extract_invoice",
        "description": "Menyimpan data faktur yang diekstrak dari teks.",
        "input_schema": {
            "type": "object",
            "properties": {
                "nomor":   {"type": "string"},
                "tanggal": {"type": "string", "description": "Format YYYY-MM-DD"},
                "total":   {"type": "number"}
            },
            "required": ["nomor", "tanggal", "total"]
        }
    }],
    tool_choice={"type": "tool", "name": "extract_invoice"},
    messages=[{"role": "user", "content": teks_faktur}],
)
data = next(b.input for b in resp.content if b.type == "tool_use")
```

### Contoh 2: Memilih nilai tool_choice untuk tiga situasi

Kamu merancang tiga fitur yang berbeda dan harus memilih nilai `tool_choice` untuk masing-masing.

1. **Asisten tanya-jawab dengan tool pencarian:** Kadang Claude perlu mencari, kadang bisa langsung menjawab. Pakai `auto`.
2. **Router yang harus memilih salah satu dari tiga tool aksi:** Setiap pesan pasti butuh aksi, tapi aksinya bisa berbeda-beda. Pakai `any`.
3. **Ekstraksi data ke satu skema:** Hasilnya harus selalu berbentuk sama. Pakai `{"type": "tool", "name": ...}` atau structured outputs, terutama kalau model yang dipakai menolak pemaksaan tool.

## Kuis

### Soal 1
Nilai `tool_choice` mana yang membuat Claude boleh menjawab dengan teks atau memanggil tool?

- [x] `auto`
  > Benar. Ini default, dan Claude memutuskan sendiri.
- [ ] `any`
  > Salah. `any` mewajibkan Claude memanggil salah satu tool.
- [ ] `{"type": "tool", "name": ...}`
  > Salah. Ini mewajibkan satu tool tertentu.
- [ ] `strict`
  > Salah. `strict: true` adalah pengaturan pada definisi tool untuk structured outputs, bukan nilai `tool_choice`.

### Soal 2
Sebuah router harus selalu memanggil salah satu dari tiga tool aksi, tapi aksinya bisa berbeda. Nilai apa yang tepat?

- [ ] `auto`
  > Salah. Dengan `auto`, Claude boleh menjawab dengan teks tanpa memanggil tool.
- [ ] `{"type": "tool", "name": "aksi_1"}`
  > Salah. Ini memaksa satu tool yang sama untuk setiap pesan.
- [x] `any`
  > Benar. Claude wajib memanggil tool, tapi boleh memilih yang mana.
- [ ] Tidak perlu `tool_choice`, cukup instruksi di system prompt
  > Salah. Instruksi tidak menjamin tool selalu dipanggil.

### Soal 3
Bagaimana cara paling andal memastikan Claude selalu mengembalikan JSON sesuai skema?

- [ ] Menulis "selalu jawab hanya dalam JSON yang valid, tanpa teks lain" dengan tegas di system prompt
  > Salah. Ini opsi jebakan klasik, karena instruksi hanya probabilistik.
- [ ] Memberi tiga contoh JSON yang benar di prompt, lengkap dengan semua field skemanya
  > Salah. Contoh membantu, tapi tetap tidak menjamin format.
- [ ] Memakai model terbesar
  > Salah. Model yang lebih pintar pun tidak dijamin mengikuti instruksi format.
- [x] Memakai tool dengan skema yang dipaksa lewat `tool_choice`, atau structured outputs
  > Benar. Format dijamin oleh mekanisme, bukan instruksi.

### Soal 4
Kamu memaksa Claude memanggil `extract_invoice`. Di mana data hasil ekstraksinya?

- [ ] Di blok teks pertama respons, sebelum `tool_use`
  > Salah. Datanya tidak ditulis sebagai teks.
- [x] Di field `input` dari blok `tool_use`
  > Benar. Input yang ditulis Claude untuk tool itulah data terstrukturmu.
- [ ] Di `tool_result` yang dikirim kodemu setelahnya
  > Salah. `tool_result` adalah hasil yang kamu kirim, bukan data dari Claude.
- [ ] Di field `usage`
  > Salah. `usage` berisi jumlah token.

### Soal 5
Data hasil ekstraksi selalu sesuai skema, tapi kadang `total` salah angka. Apa artinya?

- [ ] Skemanya rusak
  > Salah. Skema bekerja: bentuk datanya benar.
- [ ] `tool_choice` harus diganti ke `auto`, supaya Claude bebas memilih kapan memakai tool ekstraksi dan tidak dipaksa
  > Salah. Ini justru menghapus jaminan bentuk data.
- [x] Skema menjamin bentuk data, bukan kebenaran isinya, jadi nilai keliru perlu dicek dengan cara lain
  > Benar. Kesalahan isi tidak dicegah oleh skema.
- [ ] Claude menolak mengekstrak angka
  > Salah. Penolakan muncul sebagai `refusal`, bukan angka yang salah.

## Let's Keep Learning

Pegang prinsipnya: kalau format wajib benar, jawabannya adalah mekanisme. Berikutnya, topik Error terstruktur membahas cara tool melaporkan kegagalan supaya agent bisa pulih.
