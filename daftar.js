// Konten beranda (index.html): daftar pembelajaran, urut sesuai tampilan.
// Judul, fakta ujian, bobot domain, dan jumlah topik dibaca otomatis dari <dir>/peta.js;
// progres dibaca dari localStorage peta masing-masing. Tampilan ada di shared/beranda.css + shared/beranda.js.
//   dir     folder sertifikasi (berisi peta.js dan index.html, halaman petanya)
//   name    nama lengkap sertifikasi
//   status  label singkat di kartu
//   note    satu kalimat tentang isi folder ini (opsional)
window.BERANDA = {
title: 'Belajar Sertifikasi Claude',
subtitle: 'daftar pembelajaran menuju ujian Anthropic.',
lede: 'Catatan, peta belajar, dan kuis dalam Bahasa Indonesia. Pilih satu peta, lalu ikuti jalur belajarnya dari atas.',
footer: 'Ringkasan tidak resmi, disusun dari panduan komunitas dan dokumentasi Anthropic. Acuan utama tetap exam guide resmi Anthropic.',
items: [
  { dir: 'cca-f', name: 'Claude Certified Architect – Foundations', status: 'Sedang dipelajari',
    note: 'Materi lengkap per topik dengan contoh dan kuis 5 soal, diurutkan sebagai jalur belajar.' },
  { dir: 'ccao-f', name: 'Claude Certified Associate – Foundations', status: 'Peta tersedia',
    note: 'Peta ringkasan per domain untuk memakai claude.ai di pekerjaan, tanpa coding.' },
],
};
