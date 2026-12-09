---
id: d1-0
related: [ds-1, d1-1]
---

# Agentic loop

## Why This Matters

Di topik Agent vs. chatbot biasa, agent didefinisikan sebagai sistem di mana Claude memanggil tool berulang-ulang sampai tugas selesai. Agentic loop adalah kode yang menjalankan perulangan itu, yaitu mesin di balik setiap agent. Domain 1 berbobot 27%, bobot terbesar di ujian, dan hampir semua skenario (agent support, sistem riset multi-agent, alat produktivitas developer) berdiri di atas loop ini. Kalau loop-nya salah, misalnya berhenti terlalu cepat, berputar tanpa akhir, atau lupa mengembalikan hasil tool, agent akan terlihat "bodoh" padahal modelnya baik-baik saja.

## Core Concepts

### API yang stateless: riwayat adalah ingatan

**Stateless** artinya Claude tidak menyimpan apa pun di antara dua panggilan API. Setiap request harus membawa seluruh riwayat percakapan di array `messages`, karena riwayat itulah satu-satunya "ingatan" Claude.

- Riwayat berisi giliran `user` dan `assistant` yang bergantian, ditambah `system` prompt yang opsional
- Setiap hasil tool harus ditambahkan ke riwayat. Kalau tidak, Claude tidak pernah "melihat" hasilnya
- Akibatnya riwayat bertambah panjang setiap putaran, jadi panggilan berikutnya makin mahal (lihat topik Token budget)

### Siklus loop: minta, jalankan, kembalikan

**Agentic loop** adalah perulangan di kodemu yang mengulang satu putaran tool (dari topik Apa itu tool) sebanyak yang dibutuhkan: kirim riwayat ke Claude, baca responsnya, dan kalau Claude meminta tool, jalankan tool itu lalu kirim hasilnya kembali.

- Permintaan tool muncul sebagai blok `tool_use` berisi nama tool, input, dan `id`
- Kodemu menambahkan dua pesan ke riwayat: respons `assistant` apa adanya, lalu pesan `user` berisi blok `tool_result` dengan `tool_use_id` yang sama
- Loop terus berputar sampai Claude menyatakan tugasnya selesai

### Kapan berhenti: sinyal, bukan tebakan

Keputusan berhenti diambil dari field `stop_reason` di setiap respons, yaitu kontrak resmi antara Claude dan kodemu: `end_turn` berarti selesai, `tool_use` berarti lanjut.

- **Penghentian semantik** (berdasarkan `stop_reason`) adalah mekanisme utama
- **Batas iterasi** (misalnya maksimal 25 putaran) hanya jaring pengaman untuk loop yang macet, bukan cara utama berhenti
- Mencari kata seperti "selesai" di teks jawaban itu rapuh: Claude bisa menulisnya di tengah pekerjaan, atau tidak menulisnya sama sekali

## Jebakan Ujian

Mendeteksi "selesai" dengan mencari kata seperti "I'm done" di teks jawaban, atau menjadikan batas iterasi sebagai cara utama berhenti. Jawaban yang benar selalu memakai `stop_reason`.

## Worked Examples

Dua contoh berikut melihat loop dari dua sisi: jalannya loop yang benar putaran demi putaran, dan cara menemukan bug saat loop berhenti terlalu cepat.

### Contoh 1: Menelusuri loop agent customer support

Pelanggan menulis: "Pesanan #19384 rusak, saya mau refund." Agent punya dua tool, `lookup_order` dan `process_refund`.

1. **Putaran 1:** Kodemu mengirim system prompt dan pesan pelanggan. Claude membalas dengan blok `tool_use` untuk `lookup_order` dan `stop_reason: "tool_use"`. Kodemu menjalankan pencarian pesanan, lalu menambahkan respons Claude dan `tool_result` (status, tanggal kirim, nominal) ke riwayat.
2. **Putaran 2:** Riwayat yang kini memuat data pesanan dikirim lagi. Claude menilai pesanan memenuhi syarat dan meminta `process_refund`, juga dengan `stop_reason: "tool_use"`. Kodemu menjalankan refund dan menambahkan hasilnya ke riwayat.
3. **Putaran 3:** Claude menulis jawaban untuk pelanggan ("Refund $84 sudah diproses…") dengan `stop_reason: "end_turn"`. Kodemu keluar dari loop. Totalnya tiga panggilan API, dua tool, dan satu riwayat yang terus bertambah.

```python
messages = [{"role": "user", "content": "Pesanan #19384 rusak, saya mau refund."}]
for _ in range(25):                    # jaring pengaman, bukan penghenti utama
    resp = client.messages.create(model="claude-sonnet-5-5", max_tokens=4096,
                                  system=SYSTEM, tools=TOOLS, messages=messages)
    messages.append({"role": "assistant", "content": resp.content})
    if resp.stop_reason == "end_turn":
        break                          # tugas selesai
    if resp.stop_reason == "tool_use":
        results = [{"type": "tool_result", "tool_use_id": b.id,
                    "content": run_tool(b.name, b.input)}
                   for b in resp.content if b.type == "tool_use"]
        messages.append({"role": "user", "content": results})
    else:
        handle_other(resp)             # max_tokens, refusal, dll.
        break
```

### Contoh 2: Debug: agent berhenti sebelum refund diproses

Tim melaporkan agent kadang menjawab "Baik, saya akan memproses refund Anda" lalu berhenti, padahal refund tidak pernah dijalankan. Kode loop-nya berisi `if "refund" in text: break`.

1. **Temukan pemicunya:** Claude menulis kalimat pengantar yang mengandung kata "refund" sebelum meminta tool. Pemeriksaan teks menganggapnya tanda selesai, sehingga blok `tool_use` di respons yang sama diabaikan.
2. **Ganti dengan sinyal resmi:** Hapus pemeriksaan teks. Putuskan dari `stop_reason`: lanjut saat `tool_use`, berhenti saat `end_turn`, dan tangani `max_tokens` atau `refusal` secara terpisah.
3. **Pasang jaring pengaman yang benar:** Tambahkan batas iterasi (misalnya 25) disertai log, hanya untuk menangkap loop yang macet. Di ujian, opsi yang menjadikan batas iterasi atau pencarian kata sebagai cara utama berhenti adalah jawaban yang salah.

## Kuis

### Soal 1
Apa sinyal resmi untuk memutuskan loop berlanjut atau berhenti?

- [x] Field `stop_reason` di setiap respons
  > Benar. `stop_reason` adalah kontrak resmi antara Claude dan kodemu.
- [ ] Jumlah putaran yang sudah berjalan
  > Salah. Batas iterasi hanya jaring pengaman, bukan sinyal utama.
- [ ] Kata "selesai" atau "done" di teks jawaban terakhir Claude
  > Salah. Pemeriksaan teks itu rapuh: Claude bisa menulisnya di tengah pekerjaan, atau tidak menulisnya sama sekali.
- [ ] Panjang jawaban Claude
  > Salah. Panjang jawaban tidak menunjukkan apakah tugasnya sudah selesai.

### Soal 2
Sebuah respons memiliki `stop_reason: "tool_use"`. Apa yang harus dilakukan kodemu?

- [x] Jalankan tool yang diminta, tambahkan respons dan `tool_result` ke riwayat, lalu panggil API lagi
  > Benar. Ini satu putaran loop.
- [ ] Hentikan loop dan tampilkan teks yang ada, karena Claude dianggap sudah menjawab pertanyaannya
  > Salah. Claude belum selesai; ia sedang menunggu hasil tool.
- [ ] Kirim ulang request yang sama tanpa perubahan, supaya Claude mendapat kesempatan menjawab dengan teks biasa
  > Salah. Tanpa hasil tool, Claude hanya akan meminta hal yang sama lagi.
- [ ] Tampilkan blok `tool_use` kepada pengguna
  > Salah. Blok itu permintaan untuk kodemu, bukan jawaban untuk pengguna.

### Soal 3
Apa peran batas iterasi, misalnya maksimal 25 putaran?

- [ ] Cara utama menghentikan loop
  > Salah. Cara utamanya adalah `stop_reason`.
- [ ] Pengganti pemeriksaan `stop_reason`
  > Salah. Batas iterasi melengkapi `stop_reason`, bukan menggantikannya.
- [ ] Menentukan jumlah tool yang boleh dimiliki agent
  > Salah. Jumlah tool adalah soal desain tool, bukan soal loop.
- [x] Jaring pengaman untuk menangkap loop yang macet atau berputar terus
  > Benar. Batas ini hanya terpakai kalau ada yang salah.

### Soal 4
Dalam contoh agent customer support, kenapa satu pertanyaan pelanggan butuh tiga panggilan API?

- [ ] Karena API hanya mengizinkan satu tool per percakapan
  > Salah. Tidak ada batasan seperti itu.
- [x] Karena setiap putaran tool butuh satu panggilan: `lookup_order`, `process_refund`, lalu jawaban akhir
  > Benar. Dua putaran tool ditambah satu putaran untuk jawaban akhir.
- [ ] Karena Claude selalu memeriksa ulang jawabannya tiga kali sebelum mengirim jawaban akhir ke pengguna
  > Salah. Claude tidak punya aturan seperti itu.
- [ ] Karena riwayat harus dikirim tiga kali berturut-turut agar Claude ingat isi percakapan sebelumnya
  > Salah. Riwayat memang dikirim di setiap panggilan, tapi jumlah panggilan ditentukan oleh kebutuhan tool.

### Soal 5
Loop berhenti sebelum refund diproses karena kodenya memeriksa `if "refund" in text: break`. Apa perbaikan terbaiknya?

- [ ] Mengganti kata yang dicari menjadi "selesai" atau kata penutup lain yang lebih jarang muncul
  > Salah. Ini masih pemeriksaan teks yang rapuh.
- [ ] Menambah instruksi di system prompt agar Claude tidak pernah menulis kata "refund" di tengah jawabannya
  > Salah. Ini hanya mengakali gejalanya, dan Claude belum tentu patuh.
- [x] Memutuskan berdasarkan `stop_reason`: lanjut saat `tool_use`, berhenti saat `end_turn`
  > Benar. Sinyal resmi menghilangkan masalahnya dari akarnya.
- [ ] Menaikkan batas iterasi
  > Salah. Masalahnya loop berhenti terlalu cepat, bukan terlalu lambat.

## Let's Keep Learning

Masih ada bagian yang belum jelas? Baca ulang konsep "Kapan berhenti", lalu lanjut ke topik stop_reason untuk melihat semua nilai yang perlu ditangani loop-mu.
