---
id: d1-4
related: [d1-3, d1-5]
---

# Subagent & tool Task

## Why This Matters

Di topik Hub-and-spoke, kamu belajar bahwa koordinator membagi pekerjaan ke subagent. Di Claude Agent SDK (library yang menjalankan agentic loop untukmu, dari topik Gerbang terprogram), pembagian itu dilakukan lewat tool khusus bernama `Task`. Ujian menguji detail konfigurasi ini, dan juga cara merancang subagent yang baik: apa yang dikirim ke subagent dan apa yang dikembalikannya.

## Core Concepts

### Tool Task dan allowedTools

Koordinator memanggil subagent dengan memanggil tool `Task`, sama seperti memanggil tool biasa. Agar bisa melakukannya, `Task` harus ada di daftar tool yang diizinkan untuk koordinator.

- Konfigurasi agent di Agent SDK memakai `AgentDefinition`, berisi `name`, `description`, `system_prompt`, dan `allowed_tools`
- `allowed_tools` koordinator harus memuat `"Task"`. Kalau tidak, ia tidak bisa memanggil subagent
- `allowed_tools` juga menerapkan **prinsip hak minimum** (least privilege): setiap agent hanya mendapat tool yang ia butuhkan

### Prompt subagent harus lengkap

Isi panggilan `Task` adalah prompt untuk subagent. Karena konteks subagent terisolasi, prompt ini adalah satu-satunya informasi yang ia punya.

- Prompt yang buruk: "Analisis dokumennya." Dokumen mana?
- Prompt yang baik memuat teks dokumen lengkap, hasil langkah sebelumnya yang relevan, dan format output yang diharapkan
- Jangan pernah berasumsi subagent "pasti sudah tahu"

### Prinsip desain subagent

Subagent yang baik dirancang seperti fungsi yang rapi: jelas tugasnya, jelas input-nya, dan jelas output-nya.

- **Satu tanggung jawab:** misalnya hanya scan keamanan, atau hanya analisis dependensi
- **Tool terbatas:** hanya 4–5 tool yang dibutuhkan untuk tugas itu
- **Kontrak eksplisit dan timeout:** apa yang dikirim masuk, apa yang dikembalikan, dan batas waktu supaya koordinator tidak menunggu tanpa akhir
- **Format hasil seragam:** semua subagent mengembalikan format yang sama, sehingga koordinator bisa menggabungkannya tanpa parsing khusus per subagent

## Jebakan Ujian

Prompt subagent yang mengandalkan konteks yang "pasti sudah dia tahu", misalnya "lanjutkan analisis tadi". Subagent hanya tahu isi prompt-nya. Jebakan lain: koordinator tidak bisa memanggil subagent karena `"Task"` tidak ada di `allowed_tools`-nya.

## Worked Examples

Contoh pertama mengonfigurasi koordinator. Contoh kedua memperbaiki prompt subagent yang terlalu tipis.

### Contoh 1: Koordinator yang tidak bisa mendelegasikan

Tim membuat koordinator riset dengan `allowed_tools=["web_search", "read_document"]`. Koordinator itu mengerjakan semuanya sendiri dan tidak pernah memanggil subagent.

1. **Diagnosis:** `"Task"` tidak ada di `allowed_tools`, jadi koordinator memang tidak punya cara untuk memanggil subagent.
2. **Perbaiki konfigurasinya:** Tambahkan `"Task"` ke `allowed_tools` koordinator.
3. **Rapikan hak aksesnya:** Pindahkan `web_search` ke subagent pencarian dan `read_document` ke subagent analisis. Koordinator cukup memegang `Task`, sehingga setiap agent hanya memegang tool yang ia butuhkan.

```python
coordinator = AgentDefinition(
    name="research_coordinator",
    description="Memecah pertanyaan riset dan mendelegasikan ke subagent",
    system_prompt="Kamu koordinator riset...",
    allowed_tools=["Task"],          # wajib ada agar bisa memanggil subagent
)
searcher = AgentDefinition(
    name="searcher",
    description="Mencari sumber di web untuk satu subtopik",
    system_prompt="Kamu peneliti...",
    allowed_tools=["web_search"],    # hanya yang dibutuhkan
)
```

### Contoh 2: Subagent analisis yang tidak tahu dokumennya

Koordinator memanggil `Task` dengan prompt "Analisis dokumen yang ditemukan tadi". Subagent analisis membalas bahwa ia tidak menemukan dokumen apa pun.

1. **Diagnosis:** "Dokumen yang ditemukan tadi" ada di riwayat koordinator, bukan di konteks subagent.
2. **Tulis prompt lengkap:** "Analisis dokumen berikut. Dokumen: [teks lengkap]. Hasil pencarian sebelumnya: [ringkasan sumber]. Format output: JSON sesuai skema berikut: [skema]."
3. **Seragamkan format:** Minta semua subagent analisis mengembalikan skema JSON yang sama, sehingga koordinator bisa langsung menggabungkan hasilnya.

## Kuis

### Soal 1
Apa yang harus ada di `allowed_tools` koordinator agar ia bisa memanggil subagent?

- [ ] `"Subagent"`
  > Salah. Tool untuk memanggil subagent bernama `Task`.
- [ ] `"Spawn"`
  > Salah. Ini bukan nama tool yang dipakai.
- [x] `"Task"`
  > Benar. Tanpa `Task`, koordinator tidak bisa mendelegasikan.
- [ ] Tidak perlu apa pun, karena koordinator otomatis bisa memanggil subagent
  > Salah. Kemampuan itu harus diizinkan secara eksplisit.

### Soal 2
Mana prompt subagent yang paling baik?

- [ ] "Analisis dokumennya."
  > Salah. Subagent tidak tahu dokumen mana yang dimaksud.
- [ ] "Lanjutkan pekerjaan tadi."
  > Salah. Subagent tidak pernah melihat "pekerjaan tadi".
- [ ] "Kamu tahu apa yang harus dilakukan. Lanjutkan analisis seperti yang sudah kita bahas, lalu kirim hasilnya."
  > Salah. Subagent hanya tahu isi prompt-nya.
- [x] "Analisis dokumen berikut: [teks lengkap]. Hasil sebelumnya: [ringkasan]. Format output: [skema]."
  > Benar. Prompt-nya memuat semua yang dibutuhkan subagent.

### Soal 3
Apa yang dimaksud dengan prinsip hak minimum (least privilege) pada `allowed_tools`?

- [x] Setiap agent hanya mendapat tool yang benar-benar ia butuhkan untuk tugasnya
  > Benar. Ini juga menjaga pemilihan tool tetap akurat.
- [ ] Semua agent mendapat tool sesedikit mungkin, maksimal satu tool per agent supaya aman
  > Salah. Jumlahnya disesuaikan dengan tugas, biasanya 4–5.
- [ ] Hanya koordinator yang boleh memakai tool, dan subagent cukup berpikir dengan teks
  > Salah. Subagent juga memakai tool untuk tugasnya.
- [ ] Tool berbahaya disembunyikan dari deskripsi
  > Salah. Ini bukan tentang menyembunyikan deskripsi.

### Soal 4
Kenapa semua subagent sebaiknya mengembalikan format hasil yang seragam?

- [ ] Supaya hasilnya lebih pendek
  > Salah. Panjang bukan tujuannya.
- [x] Supaya koordinator bisa menggabungkan hasil tanpa parsing khusus untuk setiap subagent
  > Benar. Format yang seragam menyederhanakan penggabungan.
- [ ] Karena API mewajibkan semua subagent dalam satu sistem memakai format output yang sama persis
  > Salah. Ini prinsip desain, bukan aturan API.
- [ ] Supaya subagent bisa membaca hasil subagent lain secara langsung tanpa melewati koordinator
  > Salah. Subagent tidak berkomunikasi langsung.

### Soal 5
Kenapa setiap subagent sebaiknya diberi timeout?

- [x] Supaya koordinator tidak menunggu tanpa akhir kalau subagent macet
  > Benar. Koordinator bisa menangani kegagalan dan melanjutkan.
- [ ] Karena subagent hanya boleh berjalan beberapa detik sebelum API memutusnya secara otomatis
  > Salah. Lamanya disesuaikan dengan tugas.
- [ ] Supaya subagent bekerja lebih cepat
  > Salah. Timeout tidak membuat subagent lebih cepat.
- [ ] Untuk menghemat token di prompt subagent
  > Salah. Timeout tidak berhubungan dengan isi prompt.

## Let's Keep Learning

Bayangkan subagent sebagai rekan kerja baru yang tidak ikut rapat: semua yang ia butuhkan harus ada di pesan yang kamu kirim. Berikutnya, topik Paralel, sekuensial, hybrid membahas kapan subagent dijalankan bersamaan dan kapan bergantian.
