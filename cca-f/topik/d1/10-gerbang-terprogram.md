---
id: d1-9
related: [d2-3, d3-4]
---

# Gerbang terprogram

## Why This Matters

Sejauh ini kamu sudah melihat pola yang sama muncul beberapa kali. Batas iterasi dan batas token ditegakkan oleh kode, format JSON dijamin oleh skema, dan instruksi di prompt tidak pernah menjadi jaminan. Topik ini merangkum pola itu menjadi **aturan emas** ujian: *penegakan terprogram mengalahkan panduan di prompt*. Kalau sebuah aturan bisnis WAJIB berlaku, misalnya "refund di atas $500 harus ke manusia", tempatnya adalah gerbang di kode. Aturan ini muncul di banyak soal dari berbagai domain.

## Core Concepts

### Prompt itu probabilistik, kode itu deterministik

Instruksi di system prompt biasanya dipatuhi, tapi tidak selalu. **Deterministik** artinya hasilnya pasti sama setiap kali: kode yang memeriksa `amount > 500` akan selalu menolak $600.

- **Panduan di prompt:** cocok untuk preferensi dan gaya, misalnya "coba selesaikan sebelum eskalasi"
- **Penegakan terprogram:** wajib untuk aturan dengan akibat finansial, hukum, atau keamanan
- **Uji determinisme:** tanyakan "bisakah solusi ini gagal diam-diam?" Kalau bisa, aturannya butuh penegakan di kode

### Hook di Agent SDK

**Claude Agent SDK** adalah library dari Anthropic yang menjalankan agentic loop untukmu. Library ini menyediakan **hook**, yaitu fungsi milikmu yang dipanggil otomatis pada titik tertentu di dalam loop.

- **PreToolUse:** berjalan *sebelum* tool dijalankan. Bisa memeriksa input lalu memblokir pemanggilan, misalnya menolak `process_refund` di atas $500 dan mengarahkannya ke eskalasi
- **PostToolUse:** berjalan *setelah* tool selesai, sebelum hasilnya masuk ke riwayat. Bisa menormalkan data, misalnya mengubah berbagai format tanggal menjadi `YYYY-MM-DD`
- Karena hook adalah kode, aturannya berlaku 100% setiap kali

### Prasyarat: blokir langkah sampai langkah sebelumnya selesai

Gerbang juga bisa menegakkan urutan. Contohnya, `process_refund` diblokir sampai `get_customer` mengembalikan ID pelanggan yang sudah terverifikasi.

- Contoh urutan di prompt (few-shot) tidak menjamin urutan itu diikuti
- Gerbang memeriksa kondisi, misalnya "apakah verifikasi sudah berhasil?", lalu menolak langkah berikutnya kalau belum
- Saat gerbang menolak, kembalikan error yang jelas (seperti di topik Error terstruktur) supaya Claude tahu harus melakukan apa

## Jebakan Ujian

Menulis "jangan pernah memproses refund di atas $500" di system prompt, atau menambahkan contoh refund $600 yang dieskalasi. Kata seperti "selalu", "setiap", atau "tidak pernah" di soal adalah tanda aturan wajib, dan aturan wajib butuh gerbang di kode. Instruksi dan contoh di prompt bersifat probabilistik.

## Worked Examples

Contoh pertama memasang gerbang batas refund. Contoh kedua menormalkan data dari tool sebelum dibaca Claude.

### Contoh 1: Batas refund $500

Kebijakan perusahaan: setiap refund di atas $500 harus disetujui manusia. Versi lama menulis aturan ini di system prompt, dan sesekali agent tetap memproses refund $700.

1. **Kenali sinyalnya:** Kata "setiap" menunjukkan aturan wajib dengan akibat finansial. Instruksi di prompt tidak cukup.
2. **Pasang hook PreToolUse:** Sebelum `process_refund` dijalankan, hook memeriksa `amount`. Kalau di atas 500, pemanggilan diblokir.
3. **Arahkan, jangan sekadar menolak:** Hook mengembalikan pesan jelas bahwa refund ini butuh persetujuan manusia, sehingga Claude memanggil `escalate_to_human`. Aturan kini berlaku setiap kali, tanpa bergantung pada kepatuhan Claude.

```python
# Kode ilustrasi (pseudocode), bukan sintaks persis Agent SDK
@hook("PreToolUse")
def enforce_refund_limit(tool_call):
    if tool_call.name == "process_refund" and tool_call.input["amount"] > 500:
        return deny("Refund di atas $500 wajib disetujui manusia. "
                    "Gunakan escalate_to_human.")
```

### Contoh 2: Format tanggal yang berbeda-beda

Agent memakai tiga tool dari sistem berbeda. Satu mengembalikan Unix timestamp (`1741132800`), satu lagi "Mar 5, 2025", dan satu lagi `2025-03-05`. Claude kadang salah membandingkan tanggal.

1. **Pilih titik perbaikan:** Instruksi "ubah semua tanggal ke ISO" di prompt bergantung pada Claude. Masalahnya ada di data, jadi perbaiki datanya.
2. **Pasang hook PostToolUse:** Setelah setiap tool selesai, hook mengubah semua tanggal menjadi `YYYY-MM-DD` sebelum hasilnya masuk ke riwayat.
3. **Hasilnya:** Claude hanya pernah melihat satu format. Normalisasi ada di satu tempat di kode dan berlaku untuk semua tool, termasuk tool dari pihak ketiga.

## Kuis

### Soal 1
Agent support harus menyerahkan ke manusia setiap refund di atas $500. Di mana aturan ini sebaiknya ditempatkan?

- [ ] Di system prompt: "Selalu eskalasi refund di atas $500 ke tim keuangan, tanpa pengecualian"
  > Salah. Instruksi di prompt bersifat probabilistik.
- [ ] Di contoh few-shot yang menunjukkan refund $600 dieskalasi ke manusia
  > Salah. Contoh membantu, tapi tetap tidak menjamin.
- [x] Di gerbang kode yang memeriksa nominal sebelum tool refund berjalan
  > Benar. Aturan wajib ditegakkan oleh mekanisme, misalnya hook PreToolUse.
- [ ] Di deskripsi tool `process_refund`
  > Salah. Deskripsi membantu Claude memilih tool, tapi tidak bisa menegakkan batas nominal.

### Soal 2
Apa beda hook PreToolUse dan PostToolUse?

- [ ] PreToolUse berjalan setelah tool selesai, sedangkan PostToolUse berjalan sebelum tool dipanggil
  > Salah. Urutannya terbalik.
- [x] PreToolUse berjalan sebelum tool dan bisa memblokirnya; PostToolUse berjalan setelah tool, sebelum hasilnya dibaca Claude
  > Benar. Pre untuk mencegah, Post untuk mengolah hasil.
- [ ] Keduanya hanya mencatat log ke file audit, tidak bisa memblokir panggilan tool atau mengubah hasilnya
  > Salah. Pre bisa memblokir, dan Post bisa mengubah hasil.
- [ ] PreToolUse untuk model Haiku, PostToolUse untuk Opus
  > Salah. Hook tidak bergantung pada model.

### Soal 3
Tiga tool mengembalikan tanggal dalam format berbeda. Apa solusi yang paling andal?

- [ ] Menambahkan instruksi "ubah semua tanggal ke format ISO 8601" di system prompt
  > Salah. Ini bergantung pada kepatuhan Claude.
- [ ] Mengganti ke model yang lebih besar
  > Salah. Model yang lebih besar tidak memperbaiki data yang tidak konsisten.
- [ ] Menghapus dua dari tiga tool
  > Salah. Kemampuan agent jadi hilang.
- [x] Hook PostToolUse yang menormalkan semua tanggal sebelum hasilnya masuk ke riwayat
  > Benar. Normalisasi di satu tempat di kode berlaku untuk semua tool.

### Soal 4
`process_refund` tidak boleh berjalan sebelum identitas pelanggan diverifikasi. Bagaimana menegakkannya?

- [x] Gerbang prasyarat yang memblokir `process_refund` sampai `get_customer` mengembalikan ID yang terverifikasi
  > Benar. Urutan wajib ditegakkan oleh kode, bukan oleh contoh.
- [ ] Contoh few-shot yang menunjukkan urutan yang benar: panggil `get_customer` dulu, baru kemudian `process_refund`
  > Salah. Contoh tidak menjamin urutan diikuti.
- [ ] Menulis urutan langkahnya dengan tegas di deskripsi `process_refund`: "panggil `get_customer` dulu"
  > Salah. Deskripsi tetap hanya dibaca, bukan ditegakkan.
- [ ] Menaikkan batas iterasi loop
  > Salah. Ini tidak berhubungan dengan urutan langkah.

### Soal 5
Kata apa di soal ujian yang menandakan bahwa jawabannya kemungkinan besar penegakan terprogram?

- [ ] "Sebaiknya" atau "kalau bisa", terutama untuk aturan yang menyangkut keamanan dan data pelanggan
  > Salah. Ini menandakan preferensi, dan panduan di prompt sudah cukup.
- [ ] "Ringkas" atau "sopan"
  > Salah. Ini soal gaya, cocok untuk instruksi di prompt.
- [x] "Selalu", "setiap", atau "tidak pernah", terutama dengan akibat finansial atau hukum
  > Benar. Aturan wajib butuh mekanisme, bukan instruksi.
- [ ] "Cepat" atau "murah"
  > Salah. Ini lebih berkaitan dengan pemilihan model.

## Let's Keep Learning

Ini aturan paling penting di seluruh ujian. Setiap kali ragu antara mekanisme dan instruksi, pilih mekanisme untuk aturan yang wajib. Tahap berikutnya pindah ke prompt dan output terstruktur, dimulai dari topik Kriteria eksplisit.
