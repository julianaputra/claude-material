# Belajar Sertifikasi Claude

Repo pribadi untuk menyiapkan ujian sertifikasi Claude dari Anthropic. Isinya catatan, mind map, dan latihan, ditulis dalam Bahasa Indonesia.

## Sertifikasi

| Sertifikasi | Folder | Status |
|---|---|---|
| Claude Certified Architect – Foundations (CCA-F / CCAR-F) | [`cca-f/`](cca-f/) | Sedang dipelajari |
| Claude Certified Associate – Foundations (CCAO-F) | [`ccao-f/`](ccao-f/) | Mind map tersedia |

Sertifikasi lain bisa ditambahkan nanti dengan folder sendiri, mengikuti pola yang sama.

## Struktur

```
.
├── README.md            # file ini
├── index.html           # beranda: daftar pembelajaran (buka ini dulu)
├── daftar.js            # isi beranda: urutan dan nama sertifikasi
├── shared/              # LAPISAN DESAIN, dipakai semua peta
│   ├── beranda.css      # tampilan beranda (memakai ulang mindmap.css)
│   ├── beranda.js       # kartu beranda, diringkas otomatis dari peta.js + progres
│   ├── mindmap.css      # tampilan (token JDS, palet cabang c1-c7, layout, mode gelap, responsif)
│   └── mindmap.js       # mesin peta (kerangka halaman, pohon, panel, kuis, pencarian, progres)
├── scripts/
│   └── build-topics.mjs # topik/**/*.md -> topik.js, sekaligus memeriksa strukturnya
├── cca-f/               # KONTEN CCA-F
│   ├── README.md        # info ujian, format materi topik
│   ├── index.html       # halaman peta, kerangka tipis: judul tab, lalu memuat konten + lapisan desain
│   ├── peta.js          # isi peta: info ujian, ringkasan, cabang, topik, jalur belajar
│   ├── topik/           # materi lengkap per topik (markdown)
│   └── topik.js         # hasil build, jangan diedit manual
└── ccao-f/              # KONTEN CCAO-F
    ├── index.html
    └── peta.js
```

Desain dan konten dipisah. Semua tampilan dan perilaku ada di `shared/`; folder sertifikasi hanya berisi teks. Mengubah `shared/mindmap.css` atau `shared/mindmap.js` langsung mengubah semua peta, dan menambah konten tidak pernah perlu menyentuh `shared/`.

Tampilan mengikuti [Julian Design System](https://claude.ai/artifact/VvFHtvdyBFDNHUYsrfUsDL): token `--jds-*` disalin di bagian atas `shared/mindmap.css`, diikuti palet cabang `c1`–`c7`. Per slot N: `--cN` (warna strip judul), `--cNt` (teks di atasnya), `--cNe` (warna garis), dan opsional `--cNb` (strip kiri) serta `--cNd` (garis putus-putus). Isi palet hanya dengan token `--jds-*`. Lebar panel bisa diatur lewat `--pw`.

## Menambah konten

**Topik baru di peta yang sudah ada.** Di `peta.js`, tambahkan `{t:'Judul', d:'ringkasan singkat'}` di **akhir** daftar `L` cabangnya. Id topik dihitung dari posisinya (`d2-7` = topik ke-8 di cabang `d2`), jadi menyisipkan di tengah akan menggeser id topik lain dan progres yang tersimpan. Untuk CCA-F, masukkan id baru ke salah satu tahap `path`, tulis materinya di `topik/<cabang>/NN-nama.md` (format di [`cca-f/README.md`](cca-f/README.md)), lalu jalankan `node scripts/build-topics.mjs cca-f`. Build gagal dengan pesan jelas kalau judul tidak cocok atau topik belum masuk jalur belajar.

**Cabang baru.** Tambahkan objek ke `branches` di `peta.js`:

```js
{id:'d6', c:'c6', short:'Judul pendek di kartu', full:'Judul lengkap di panel', w:10, q:6,
 know:'Yang harus diketahui', can:'Yang harus bisa dilakukan (opsional)', anti:'Anti-pattern (opsional)',
 trapLabel:'Judul kotak jebakan (opsional, default "Jebakan ujian")',
 L:[ {t:'Topik', d:'Ringkasan', pts:['poin'], trap:'Jebakan', code:'contoh kode', links:[['Teks','https://...']]} ]}
```

`c` memilih slot warna `c1`–`c7`. `w` adalah bobot ujian dalam persen; `w:0` untuk cabang yang bukan domain ujian (garisnya putus-putus dan tidak masuk bilah bobot).

**Sertifikasi baru.** Buat folder baru, salin `ccao-f/index.html` ke dalamnya (ganti `<title>` dan meta `claude:search`), lalu salin `ccao-f/peta.js` dan ganti isinya. Terakhir, tambahkan `{dir, name}` ke `items` di `daftar.js` supaya muncul di beranda; daftar topik dan progres dibaca otomatis dari `peta.js`. Field di `peta.js`:

| Field | Isi |
|---|---|
| `code`, `title`, `subtitle`, `lede` | Teks node akar, judul halaman, subjudul, kalimat pembuka |
| `facts` | Angka di header: `[['60','soal'], ...]` |
| `footer` | Kalimat sumber di bagian bawah |
| `storageKey` | Awalan kunci localStorage, unik per sertifikasi. Jangan diganti setelah dipakai, nanti progres hilang |
| `searchExamples` | Contoh kata pencarian; yang pertama dipakai di placeholder |
| `home` | Opsional. Alamat tombol "Semua pembelajaran" di header peta; default `../index.html` (beranda). `false` menyembunyikan tombolnya |
| `closed` | Id cabang yang tertutup saat peta pertama dibuka |
| `overview` | Panel "Ringkasan ujian": `kv` (pasangan label–isi) dan `sections`. Tiap bagian boleh berisi `h`, `box: {h, t}`, `p`, `path: true` (daftar tahap jalur belajar), `ul`, `ol`, `links` |
| `path` | Opsional. Jalur belajar `[['Nama tahap', ['id', ...]], ...]`. Kalau ada, peta punya tampilan "Per jalur belajar" dan tombol berikutnya mengikutinya |
| `branches` | Cabang dan topik, lihat di atas |

Semua teks di `peta.js` boleh memakai `` `kode` ``, `**tebal**`, `[teks](https://...)`, dan `[[id]]` atau `[[id|label]]` untuk tombol ke cabang atau topik lain.

**Publish sebagai artifact.** Halaman memuat file lewat path relatif (`peta.js`, `topik.js`, `../shared/...`). Kirim `mindmap.css`, `mindmap.js`, `peta.js`, dan `topik.js` di samping `index.html`, lalu ubah `../shared/` menjadi `./` di `index.html` yang dikirim.

## Cara pakai

- Buka `index.html` untuk melihat semua peta beserta progresnya. Tombol "Lanjut belajar" membuka topik berikutnya lewat `<folder>/index.html#<id-topik>`.
- Buka README di setiap folder sertifikasi untuk info ujian dan rencana belajarnya.
- File `.html` bisa dibuka langsung di browser tanpa perlu instalasi apa pun, selama folder `shared/` ikut ada di sampingnya.

## Catatan

Materi di repo ini adalah ringkasan tidak resmi yang disusun dari panduan komunitas dan dokumentasi Anthropic. Acuan utama tetap exam guide resmi dari Anthropic.
