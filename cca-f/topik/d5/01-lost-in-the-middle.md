---
id: d5-0
related: [d5-1, d4-2]
---

# Lost-in-the-middle

## Why This Matters

Di topik stop_reason, kamu belajar bahwa context window adalah batas total token yang bisa dibaca model dalam satu request. Masalahnya, isi yang muat di context window belum tentu diperhatikan sama baiknya. Model paling memperhatikan bagian **awal** dan **akhir**, dan kurang memperhatikan bagian **tengah**. Efek ini disebut **lost-in-the-middle**. Domain 5 (Konteks & keandalan) berbobot 15%, dan ujian sering menawarkan "perbesar context window" sebagai jawaban jebakan untuk masalah ini.

## Core Concepts

### Kurva perhatian: awal dan akhir

Informasi di tengah konteks yang panjang lebih mudah terlewat, meskipun ada di sana.

- Fakta penting yang terkubur di tengah 50 halaman output tool bisa diabaikan
- Ini masalah **perhatian**, bukan masalah kapasitas. Isinya muat, tapi kurang diperhatikan
- Karena itu, memperbesar context window tidak menyelesaikannya. Konteks yang lebih besar bahkan bisa memperbanyak bagian tengah

### Input yang sadar posisi

**Input yang sadar posisi** (position-aware) menyusun prompt sesuai kurva perhatian: informasi kritis di awal, materi pendukung di tengah, dan langkah aksi di akhir.

- Taruh blok fakta kunci (misalnya `CASE FACTS`) di paling atas prompt
- Lalu tugasnya, lalu materi pendukung yang panjang sebagai referensi
- Untuk laporan, taruh temuan kunci di atas dan item aksi di bawah

### Susun ulang atau pecah

Saat ada masalah perhatian, ada dua perbaikan yang tepat.

- **Susun ulang:** ekstrak fakta kunci ke blok di bagian atas
- **Pecah:** bagi pekerjaan menjadi beberapa pass yang terfokus (topik Prompt chaining), sehingga setiap panggilan punya konteks yang lebih pendek
- Bukan: memperbesar context window atau memakai model dengan jendela lebih besar

## Jebakan Ujian

"Perbesar context window" atau "pakai model dengan context window lebih besar" sebagai solusi untuk informasi yang terlewat. Ini masalah perhatian, bukan kapasitas. Jawaban yang benar adalah menyusun ulang input (fakta kunci di awal) atau memecahnya menjadi pass yang terfokus.

## Worked Examples

Contoh pertama menyusun ulang prompt agent support. Contoh kedua menyusun laporan review kode.

### Contoh 1: Agent yang lupa batas kebijakan

Agent support menangani refund setelah beberapa putaran tool. Prompt-nya berisi riwayat panjang, dan fakta "permintaan ini 3 hari melewati batas 30 hari" terkubur di tengah output tool. Agent kadang menyetujui refund yang seharusnya dieskalasi.

1. **Diagnosis:** Faktanya ada di konteks, tapi di bagian tengah yang kurang diperhatikan. Ini lost-in-the-middle.
2. **Ekstrak fakta kunci:** Buat blok `CASE FACTS` berisi ID pelanggan, tier, pesanan, nominal, tanggal kirim, dan jumlah hari melewati batas.
3. **Susun ulang prompt-nya:** Blok fakta di atas, tugas di tengah, output tool lengkap di bawah sebagai referensi. Fakta penting kini berada di posisi yang paling diperhatikan.

```python
prompt = f"""CASE FACTS (otoritatif, diekstrak dari langkah sebelumnya):
- Pelanggan: {facts['customer_id']}, tier: {facts['tier']}
- Pesanan {facts['order_id']}: ${facts['amount']}, diterima {facts['delivered']}
- Batas kebijakan: 30 hari; permintaan {facts['days_over']} hari melewati batas

TUGAS: {task}

MATERI PENDUKUNG (hanya referensi):
{long_tool_outputs}"""
```

### Contoh 2: Laporan review yang temuan kritisnya terlewat

Laporan review kode berisi 14 bagian per file. Tiga celah keamanan kritis ada di bagian ke-7, dan tim melewatkannya.

1. **Taruh temuan kunci di atas:** "Ditemukan 3 celah keamanan kritis: ..." di bagian paling awal.
2. **Detail di tengah:** Hasil per file tetap ada sebagai referensi.
3. **Aksi di akhir:** "Prioritas: perbaiki celah di auth.ts sebelum merge." Pembaca, manusia maupun model, langsung melihat yang paling penting di awal dan akhir.

## Kuis

### Soal 1
Bagian konteks mana yang paling kurang diperhatikan model?

- [ ] Bagian awal
  > Salah. Bagian awal termasuk yang paling diperhatikan.
- [x] Bagian tengah
  > Benar. Inilah efek lost-in-the-middle.
- [ ] Bagian akhir
  > Salah. Bagian akhir juga diperhatikan dengan baik.
- [ ] Semua bagian diperhatikan sama rata
  > Salah. Perhatian model tidak merata.

### Soal 2
Fakta penting terlewat karena terkubur di tengah konteks panjang. Mana perbaikan yang salah?

- [ ] Memindahkan fakta kunci ke blok di awal prompt
  > Ini perbaikan yang benar, jadi bukan jawabannya.
- [ ] Memecah pekerjaan menjadi beberapa pass yang terfokus
  > Ini perbaikan yang benar, jadi bukan jawabannya.
- [ ] Menaruh item aksi di akhir
  > Ini perbaikan yang benar, jadi bukan jawabannya.
- [x] Memakai model dengan context window lebih besar
  > Benar, ini yang salah. Masalahnya perhatian, bukan kapasitas.

### Soal 3
Kenapa memperbesar context window tidak menyelesaikan lost-in-the-middle?

- [x] Karena masalahnya ada di perhatian model, bukan di kapasitas. Isinya sudah muat, tapi kurang diperhatikan
  > Benar. Jendela yang lebih besar bahkan bisa memperbanyak bagian tengah.
- [ ] Karena context window tidak bisa diubah
  > Salah. Model berbeda bisa punya jendela berbeda, tapi itu bukan solusinya.
- [ ] Karena context window yang besar selalu lebih lambat dan lebih mahal, sehingga isinya harus dipangkas lebih dulu
  > Salah. Ini bukan alasan utamanya.
- [ ] Karena hanya Opus yang punya context window besar
  > Salah. Ini tidak berhubungan dengan masalahnya.

### Soal 4
Bagaimana susunan prompt yang sadar posisi?

- [ ] Materi pendukung di awal, fakta kunci di akhir
  > Salah. Fakta kunci sebaiknya di awal.
- [x] Fakta kunci di awal, tugas, lalu materi pendukung sebagai referensi
  > Benar. Informasi kritis di posisi yang paling diperhatikan.
- [ ] Semua fakta kunci di tengah, supaya seimbang
  > Salah. Tengah adalah bagian yang paling kurang diperhatikan.
- [ ] Urutan tidak berpengaruh
  > Salah. Posisi berpengaruh pada perhatian.

### Soal 5
Apa fungsi blok `CASE FACTS` di bagian atas prompt?

- [ ] Menggantikan seluruh riwayat percakapan
  > Salah. Materi pendukung tetap bisa disertakan.
- [ ] Menghemat biaya dengan menghapus semua output tool dari riwayat, sehingga hanya ringkasan fakta yang tersisa di konteks
  > Salah. Tujuannya menempatkan fakta di posisi yang tepat.
- [ ] Menjamin isi fakta selalu benar dan terverifikasi
  > Salah. Blok ini tidak memvalidasi isi.
- [x] Menaruh fakta penting seperti nama, angka, tanggal, dan keputusan di posisi yang paling diperhatikan
  > Benar. Fakta itu tidak lagi terkubur di tengah.

## Let's Keep Learning

Ingat kurvanya: awal dan akhir diperhatikan, tengah sering terlewat. Berikutnya, topik Konteks tetap ramping membahas cara mencegah konteks membengkak sejak awal.
