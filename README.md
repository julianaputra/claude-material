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
├── README.md          # file ini
├── shared/
│   └── mindmap.css    # gaya bersama semua mind map (layout, toolbar, panel, mode gelap, responsif)
├── cca-f/
│   ├── README.md      # info ujian, domain, rencana belajar, sumber
│   └── mindmap.html   # mind map interaktif (buka di browser)
└── ccao-f/
    └── mindmap.html   # mind map CCAO-F
```

Tampilan mengikuti [Julian Design System](https://claude.ai/artifact/VvFHtvdyBFDNHUYsrfUsDL): token `--jds-*` disalin di bagian atas `shared/mindmap.css`. Setiap `mindmap.html` memuat `../shared/mindmap.css` dan hanya menyimpan palet domainnya sendiri, per domain N: `--cN` (warna strip judul), `--cNt` (teks di atasnya), `--cNe` (warna garis), dan opsional `--cNb` (strip kiri) serta `--cNd` (garis putus-putus). Isi palet hanya dengan token `--jds-*`. Lebar panel bisa diatur lewat `--pw`. Ubah tampilan di `shared/mindmap.css` supaya semua peta ikut berubah. Saat dipublish sebagai artifact, CSS ini ikut dikirim sebagai file `mindmap.css` di samping `index.html`.

## Cara pakai

- Buka README di setiap folder sertifikasi untuk info ujian dan rencana belajarnya.
- File `.html` bisa dibuka langsung di browser tanpa perlu instalasi apa pun, selama folder `shared/` ikut ada di sampingnya.

## Catatan

Materi di repo ini adalah ringkasan tidak resmi yang disusun dari panduan komunitas dan dokumentasi Anthropic. Acuan utama tetap exam guide resmi dari Anthropic.
