---
id: sc-4
related: [d3-7, d4-0]
---

# Claude Code untuk CI

## Why This Matters

Skenario ini menempatkan Claude Code di pipeline otomatis: review kode, pembuatan test, dan komentar di pull request. Syaratnya, feedback harus bisa ditindaklanjuti (actionable) dan sedikit temuan palsu (false positive). Soal-soalnya menggabungkan flag CLI, hook, kriteria review yang eksplisit, review yang independen, dan pilihan antara Batch dan real-time.

## Core Concepts

### Sistemnya

Claude Code berjalan di pipeline CI/CD, me-review kode, membuat test, dan berkomentar di pull request.

- Berjalan tanpa manusia, jadi harus memakai mode headless (`-p`)
- Output-nya dibaca mesin, misalnya untuk memasang komentar PR otomatis
- Domain utama yang diuji: Domain 3 (Claude Code) dan Domain 4 (prompt & output terstruktur)

### Cara berpikir untuk skenario ini

Pertanyaan penguji untuk kebanyakan soal di skenario ini.

- **Apakah bisa berjalan tanpa manusia?** `-p`, `--output-format json`, dan tool yang dibatasi dengan `--tools`
- **Apakah feedback-nya berguna?** Kriteria eksplisit, bukan "bersikaplah konservatif", dan temuan sebelumnya disertakan supaya tidak berulang
- **Apakah reviewer-nya independen?** Sesi terpisah dari sesi yang menulis kode
- **Ada yang menunggu hasilnya?** Pemeriksaan PR berarti real-time. Laporan malam berarti Batch

## Jebakan Ujian

Yang biasanya diuji: `-p` dan flag output, hooks, kriteria review yang eksplisit, sesi review yang independen, dan Batch vs real-time untuk job di pipeline.

## Worked Examples

Dua soal bergaya ujian berikut dibahas langkah demi langkah: baca konteksnya, singkirkan jebakan, lalu pilih jawaban.

### Contoh 1: Terlalu banyak false positive

Soal: Review otomatis di CI menghasilkan banyak temuan palsu, dan developer mulai mengabaikan semua komentarnya. Prompt-nya: "Review PR ini. Bersikaplah konservatif." Apa perbaikan terbaik? A) Mengganti "konservatif" dengan "sangat konservatif". B) Kriteria eksplisit tentang apa yang dilaporkan dan tidak dilaporkan, plus format temuan. C) Model yang lebih besar. D) Menjalankan review dua kali dan hanya memasang temuan yang muncul di keduanya.

1. **Baca konteks:** Masalahnya instruksi yang samar, sehingga Claude menafsirkan sendiri apa yang termasuk masalah.
2. **Singkirkan jebakan:** A hanya mempertegas kata sifat yang samar. C tidak memperjelas kriteria. D menggandakan biaya tanpa memperbaiki sumber masalahnya.
3. **Pilih jawaban:** B. Misalnya "Laporkan HANYA bug yang menyebabkan error dan celah keamanan. JANGAN laporkan gaya penulisan."

### Contoh 2: Laporan utang teknis setiap malam

Soal: Tim ingin laporan utang teknis dari 3.000 file setiap malam, dibaca besok pagi. Biaya menjadi perhatian. Bagaimana menjalankannya? A) Batch API dengan `custom_id` per file. B) Request real-time dengan streaming. C) Request real-time satu per satu secara berurutan. D) Satu request berisi ke-3.000 file.

1. **Baca konteks:** Pekerjaan massal, tidak ada yang menunggu, dan biaya penting.
2. **Singkirkan jebakan:** B dan C membayar harga real-time untuk kecepatan yang tidak dibutuhkan. D tidak muat, dan kalaupun muat, perhatian model akan terbagi.
3. **Pilih jawaban:** A. Hemat 50%, dan `custom_id` mencocokkan setiap hasil dengan file-nya.

## Kuis

### Soal 1
Job CI yang menjalankan Claude Code menggantung sampai timeout. Apa penyebab yang paling mungkin?

- [x] Tidak memakai flag `-p`, sehingga Claude Code menunggu input interaktif
  > Benar. Di pipeline tidak ada orang yang mengetik.
- [ ] Model yang dipakai terlalu kecil
  > Salah. Ini tidak menyebabkan job menggantung.
- [ ] `--output-format json` tidak didukung di mode non-interaktif, sehingga proses berhenti
  > Salah. Flag itu didukung.
- [ ] Repository terlalu besar
  > Salah. Ukuran repository tidak membuat job menunggu input.

### Soal 2
Pemeriksaan keamanan sebelum merge harus selesai saat developer menunggu. API mana yang tepat?

- [ ] Batch API, karena lebih murah
  > Salah. Tanpa SLA, hasilnya bisa baru datang 24 jam kemudian.
- [ ] Batch API dengan `custom_id`
  > Salah. `custom_id` tidak mengubah tidak adanya SLA.
- [x] Real-time
  > Benar. Ada orang yang menunggu hasilnya.
- [ ] Tidak perlu diperiksa sebelum merge
  > Salah. Ini menghilangkan pemeriksaannya.

### Soal 3
Kode dibuat oleh Claude, lalu di-review oleh sesi yang sama dengan prompt "review secara objektif". Apa masalahnya?

- [ ] Tidak ada masalah, karena prompt-nya sudah meminta objektivitas secara eksplisit kepada Claude
  > Salah. Instruksi tidak menghilangkan bias dari riwayat.
- [ ] Sesi yang sama tidak bisa membaca kode
  > Salah. Sesi itu bisa membacanya.
- [ ] Review harus selalu dilakukan manusia
  > Salah. Review otomatis efektif kalau reviewer-nya independen.
- [x] Sesi itu membawa penalaran pembuatnya dan bias menyetujui kodenya sendiri
  > Benar. Pakai sesi review yang independen.

### Soal 4
Kebijakan: Claude Code di CI tidak boleh pernah menjalankan perintah yang mengandung `curl` ke host produksi. Implementasi yang tepat?

- [ ] Aturan di CLAUDE.md project
  > Salah. Instruksi bersifat probabilistik.
- [ ] Hook PostToolUse yang melaporkan pelanggaran
  > Salah. Laporan datang setelah kerusakan terjadi.
- [x] Hook PreToolUse pada Bash di `.claude/settings.json` project yang memblokir pelanggaran
  > Benar. Diblokir sebelum berjalan, dan berlaku untuk semua orang.
- [ ] Aturan "jangan `curl` ke host produksi" di `~/.claude/CLAUDE.md` setiap developer
  > Salah. Lingkupnya pribadi dan tidak sampai ke CI.

### Soal 5
Job CI butuh tool yang dibatasi ke Read, Grep, dan Glob, dan juga tidak boleh berhenti di prompt izin. Flag apa yang dipakai?

- [ ] `--allowedTools "Read,Grep,Glob"` saja, karena flag ini sekaligus menyetujui dan membatasi tool yang tersedia
  > Salah. Flag ini menyetujui tool, tapi tidak membatasi tool lain yang tersedia.
- [x] `--tools "Read,Grep,Glob"` untuk membatasi, plus `--allowedTools` untuk menyetujui tanpa prompt
  > Benar. Setiap flag punya fungsinya sendiri.
- [ ] `--tools "Read,Grep,Glob"` saja
  > Salah. Tool-nya sudah dibatasi, tapi prompt izin masih bisa muncul.
- [ ] `--output-format json`
  > Salah. Flag ini mengatur format output.

## Let's Keep Learning

Kalau ada soal yang salah, kembali ke topik CI/CD (headless), Hooks, Kriteria eksplisit, Review multi-instance, atau Batch API. Skenario terakhir adalah Structured Data Extraction.
