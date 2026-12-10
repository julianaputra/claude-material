// Konten Peta Belajar CCAO-F. Tampilan dan perilaku peta ada di ../shared/mindmap.js dan ../shared/mindmap.css.
// Format lengkap file ini dijelaskan di README.md di root repo (bagian "Menambah konten").
// Teks boleh memakai `kode`, **tebal**, [tautan](https://...), dan [[id]] untuk tombol ke cabang/topik lain.
window.PETA = {
code: 'CCAO-F',
title: 'Peta Belajar CCAO-F',
subtitle: 'catatan belajar menuju ujian sertifikasi.',
lede: 'Claude Certified Associate – Foundations: memakai claude.ai sebagai alat kerja, tanpa coding dan tanpa API.',
facts: [['70', 'soal (60 dinilai)'], ['120', 'menit'], ['720', 'skor lulus (skala 100–1000)'], ['$99', 'per percobaan'], ['6', 'domain, minimal 15% tiap domain']],
footer: 'Ringkasan tidak resmi, disusun dari [panduan Preporato CCAO-F](https://github.com/preporato/claude-certification-guide/blob/main/ccao-f/guide.md) (keadaan per November 2026, blueprint mulai 7 Desember 2026). Acuan utama tetap [exam guide resmi Anthropic](https://anthropic-partners.skilljar.com/claude-certified-associate-foundations-certification).',
// awalan kunci localStorage (progres dan tema). Jangan diganti, nanti progres lama hilang.
storageKey: 'ccaof',
searchExamples: ['incognito', 'halusinasi', 'memory', 'delegasi'],
// cabang yang tertutup saat peta pertama kali dibuka
closed: ['d1', 'd3', 'd4', 'd5', 'd6'],

// Panel "Ringkasan ujian". Setiap bagian boleh berisi h, box {h, t}, p, path (daftar tahap jalur belajar), ul, ol, links [[teks, url]].
overview: {
  kv: [
    ['Nama', 'Claude Certified Associate – Foundations'], ['Soal', '70: 60 dinilai + 10 uji coba yang tidak bisa dibedakan'],
    ['Waktu', '120 menit'], ['Lulus', '720 pada skala 100–1000'], ['Format', 'Skenario; soal multi-respons tanpa nilai parsial'],
    ['Tempat', 'Pearson VUE, online (OnVUE) atau test center'], ['Biaya', '$99 per percobaan'], ['Bahasa', 'Inggris atau Jepang'],
    ['Berlaku', '12 bulan'], ['Cakupan', 'claude.ai untuk pekerjaan; tanpa pemrograman, API, harga, atau ukuran context window'],
  ],
  sections: [
    { p: 'Peta ini mengikuti blueprint baru yang berlaku mulai 7 Desember 2026.' },
    { h: 'Urutan belajar yang disarankan', ol: [
      '[[fw]]: fondasi semua domain',
      '[[d2]]: bobot terbesar (20%)',
      '[[d6]]: 17%, banyak soal penilaian',
      '[[d4]]',
      '[[d1]]',
      '[[d3]]',
      '[[d5]]: sambil praktik di Projects',
    ] },
    { p: 'Delapan jebakan yang sering muncul ada di kotak merah muda pada topik yang relevan, misalnya over-delegation di Desain Workflow dan incognito di Memory.' },
    { h: 'Strategi hari-H', ul: [
      '70 soal dalam 120 menit: sekitar 1,7 menit per soal. Sepuluh soal uji coba tidak dinilai dan tidak bisa dikenali, jadi kerjakan semua dengan serius',
      'Baca berapa jawaban yang diminta sebelum membaca opsi',
      'Soal multi-respons tidak diberi nilai parsial: uji setiap opsi sendiri-sendiri, karena satu opsi jebakan membuat seluruh soal salah',
      'Kalau skenarionya melibatkan fakta, orang, atau data sensitif, jawaban yang benar biasanya memuat pengaman',
      'Tandai soal yang lama dipikirkan, kembali di akhir, ganti jawaban hanya kalau yakin salah',
    ] },
    { h: 'Rencana 3 minggu', ol: [
      'Dasar resmi: pastikan perusahaanmu anggota Claude Partner Network, baca exam guide, ikuti kursus prep dan AI Fluency',
      'Praktik produk: Project dengan instruksi, knowledge, dan Skill; connector; research dengan cek sitasi; analisis spreadsheet yang sudah di-de-identifikasi; kelola memory; coba incognito. Latih juga klasifikasi output dan label delegasi',
      'Kalibrasi: 30 latihan soal gratis, ujian latihan berwaktu, lalu fokus ke Evaluasi Output dan Governance',
    ] },
    { h: 'Sumber resmi', links: [
      ['Halaman ujian di Partner Academy', 'https://anthropic-partners.skilljar.com/claude-certified-associate-foundations-certification'],
      ['FAQ sertifikasi', 'https://anthropic-partners.skilljar.com/page/faq-certifications'],
      ['Kursus: Claude 101', 'https://anthropic.skilljar.com/claude-101'],
      ['Kursus: AI Fluency: Framework & Foundations', 'https://anthropic.skilljar.com/ai-fluency-framework-foundations'],
      ['Kursus: AI Capabilities and Limitations', 'https://anthropic.skilljar.com/ai-capabilities-and-limitations'],
      ['Panduan Preporato CCAO-F', 'https://github.com/preporato/claude-certification-guide/blob/main/ccao-f/guide.md'],
      ['30 latihan soal gratis', 'https://github.com/preporato/claude-certification-guide/blob/main/ccao-f/practice-questions.md'],
    ] },
  ],
},

// Tanpa path: tombol sebelumnya/berikutnya mengikuti urutan cabang dan topik di bawah.
// Cabang peta. Per cabang: id, c (slot warna c1-c7), short, full, w (bobot %, 0 = bukan domain ujian), q (±soal),
// know / can / anti (teks panel cabang), trapLabel (opsional, judul kotak jebakan), L (topik).
// Per topik: t (judul), d (ringkasan), pts, trap, code, links [[teks, url]]. Id topik = <id cabang>-<urutan mulai 0>,
// jadi tambahkan topik baru di AKHIR L supaya id topik lain dan progres tersimpan tidak bergeser.
branches:
[
{id:'fw',c:'c7',short:'Kerangka AI Fluency (4D)',full:'AI Fluency Framework: fondasi semua domain',w:0,
know:"Exam guide resmi membangun setiap domain di atas empat kompetensi AI Fluency dari Anthropic. Kalau sebuah soal terasa ambigu, tanya dulu: kompetensi mana yang sedang diuji?",
L:[
{t:'Delegation',d:"Memutuskan pekerjaan apa yang diserahkan ke Claude dan apa yang tetap dipegang manusia. Paling terasa di Domain 4 (label AI-executed, human-reviewed, human-retained) dan Domain 3 (memilih kapabilitas dan model).",trap:"Over-delegation: membiarkan Claude mengirim, memutuskan, atau menyetujui langkah penting tanpa ada yang memeriksa."},
{t:'Description',d:"Menjelaskan pekerjaan dengan jelas agar Claude paham apa yang diminta: peran, tugas, sumber, batasan, format, dan konteks yang tidak diketahui Claude. Paling terasa di Domain 1 (prompt) dan Domain 5 (instruksi Project)."},
{t:'Discernment',d:"Menilai output dengan kritis sebelum dipakai: akurat, lengkap, relevan, dan sesuai tujuan. Ini inti Domain 2, domain dengan bobot terbesar.",trap:"Percaya pada output karena bahasanya lancar atau karena ada sitasinya."},
{t:'Diligence',d:"Bertanggung jawab penuh atas pekerjaan yang dibantu AI: menjalankan pemeriksaan sesuai taruhannya, mematuhi kebijakan data, dan transparan soal penggunaan AI. Ini inti Domain 6.",trap:"Melewatkan pemeriksaan yang dibutuhkan, lalu menyalahkan alatnya. Tanggung jawab tetap ada padamu."}
]},
{id:'d1',c:'c1',short:'Tugas & Prompting',full:'Domain 1 · Task Definition and Prompting',w:15,q:9,
know:"Prompt bisnis lima bagian plus konteks yang tidak diketahui Claude; kapan memecah tugas dan di mana checkpoint-nya; strategi per jenis tugas; empat celah spesifikasi (konteks hilang, instruksi ambigu, batasan absen, strategi salah).",
can:"Menulis ulang \"ringkas ini\" menjadi prompt lengkap; memecah deliverable besar dengan pemeriksaan di antara langkah; menelusuri output lemah ke celahnya, lalu memilih iterasi, restart, atau ganti pendekatan.",
anti:"Satu prompt raksasa; regenerate lalu berharap hasilnya lebih baik; mengubah beberapa hal sekaligus.",
L:[
{t:'Prompt bisnis 5 bagian',d:"Prompt yang kuat menyebut lima hal, ditambah apa pun yang tidak diketahui Claude secara default:",pts:["Peran atau konteks: \"Kamu membantu project manager menyiapkan update untuk stakeholder\"","Tugas: apa yang harus dihasilkan","Materi sumber: catatan, laporan, atau data","Batasan: audiens, panjang, nada, apa yang tidak dimasukkan","Format output: poin, tabel, satu halaman, email","Bahan keenam: konteks yang tidak dimiliki Claude, seperti riwayat klien, istilah internal, dan keputusan yang akan memakai hasilnya"],trap:"Claude tahu banyak tentang dunia, tapi tidak tahu apa-apa tentang organisasimu kecuali kamu menyebutkannya.",code:`Lemah:
Ringkas catatan rapat ini.

Kuat:
Kamu membantu project manager menyiapkan update untuk stakeholder.
Ringkas catatan rapat terlampir untuk tim eksekutif dalam lima poin.
Setiap poin menyebut keputusan yang diambil, penanggung jawab, dan
tenggat. Nada formal, tanpa jargon, abaikan hal yang hanya dibahas
tanpa keputusan. Para eksekutif sudah paham proyeknya; mereka perlu
tahu apa yang berubah.`},
{t:'Memecah & mengurutkan',d:"Deliverable yang terlalu besar atau beragam untuk satu permintaan dipecah menjadi prompt bertahap, dan hasil tiap tahap diperiksa sebelum lanjut. Laporan kuartalan misalnya: sepakati outline → tulis satu bagian per sumber → pass akhir untuk nada dan konsistensi. Checkpoint di antara langkah adalah bagian dari keahliannya: kesalahan di tahap outline butuh semenit untuk diperbaiki, di laporan jadi butuh satu sore.",trap:"Satu prompt raksasa yang hasilnya dangkal atau setengah jadi. Jawaban yang benar: dekomposisi."},
{t:'Strategi per jenis tugas',d:"Sesuaikan prompt dengan jenis tugasnya:",pts:["Analisis: berikan data, sebut kriteria yang ditimbang, minta penalaran sebelum kesimpulan","Riset: pakai fitur research untuk info terkini dan minta sumber yang bisa dicek","Drafting: tentukan audiens, nada, panjang, format, dan beri contoh hasil yang baik","Brainstorming: minta jumlah dan variasi dulu, baru evaluasi dan persempit di langkah kedua"]},
{t:'Diagnosis prompt lemah',d:"Diagnosis dulu baru perbaiki. Gejala → celah → perbaikan pertama:",pts:["Output generik yang cocok untuk perusahaan mana saja → konteks hilang → tambah audiens, sumber, dan contoh","Dua kali dijalankan, tafsirannya berbeda → instruksi ambigu → sebut persis apa yang dihasilkan dan apa yang tidak","Terlalu panjang, nada salah, struktur berubah-ubah → batasan absen → sebut panjang, nada, struktur, atau beri contoh","Daftar fakta padahal butuh opsi → strategi salah → ganti ke brainstorm, analisis, drafting, atau riset","Instruksi diabaikan di chat yang panjang → riwayat sudah jadi noise → mulai ulang dengan ringkasan; pindahkan aturan tetap ke Project","Separuh permintaan diabaikan → terlalu banyak permintaan dalam satu prompt → pecah dan jalankan berurutan"]},
{t:'Iterasi, restart, ganti cara',d:"Iterasi saat output sudah dekat: beri feedback spesifik (\"potong jadi setengah, nada lebih langsung, pertahankan tiga statistiknya\"). Restart saat percakapan melantur atau penuh draf yang ditinggalkan. Ganti pendekatan saat tugas butuh kapabilitas lain atau workflow bertahap.",trap:"Mengubah prompt, model, dan knowledge sekaligus. Kamu tidak akan tahu perubahan mana yang berpengaruh. Ubah satu hal setiap kali."}
]},
{id:'d2',c:'c2',short:'Evaluasi Output',full:'Domain 2 · Output Evaluation and Quality Control',w:20,q:12,
know:"Lima tanda bahaya halusinasi; klasifikasi siap pakai / perlu revisi / perlu koreksi manusia; daftar yang wajib direview; lima format output, termasuk hasil yang dihitung lewat eksekusi kode dan dokumen dari Skill.",
can:"Menemukan sitasi palsu atau angka tanpa dasar dari gejalanya; memverifikasi ke sumber asli, bukan ke Claude; menentukan kedalaman review dari dampak kesalahan dan tujuan output.",
anti:"Percaya pada kelancaran bahasa atau adanya sitasi; meminta Claude mengonfirmasi dirinya sendiri; menghapus semua detail spesifik alih-alih memverifikasinya.",
L:[
{t:'Klasifikasi output',d:"Kebiasaan dasarnya: setiap output adalah draf yang harus layak dipercaya sebelum keluar dari layarmu. Klasifikasikan setiap output sebagai:",pts:["Siap dipakai","Perlu revisi","Perlu koreksi manusia"],trap:"Ukurannya adalah persyaratan, materi sumber, atau standar profesional: akurasi, kelengkapan, relevansi, dan kesesuaian dengan tujuan. Bagus-tidaknya tampilan tidak termasuk."},
{t:'5 tanda halusinasi',d:"Halusinasi adalah pernyataan yang meyakinkan dan masuk akal, tapi salah atau tidak berdasar. Kenali dari gejalanya:",pts:["Angka, tanggal, atau statistik yang sangat spesifik tanpa sumber","Studi, publikasi, atau kutipan bernama yang belum kamu cek","Detail di luar materi yang kamu berikan","Tingkat keyakinan yang sama rata untuk semua klaim","Inkonsistensi dan bias: angka berbeda antarbagian, analisis berat sebelah, dua orang dengan kinerja sama dideskripsikan dengan bahasa berbeda"],trap:"Nada yang yakin tidak bisa dijadikan saringan. Tebakan terlemah muncul dengan nada yang sama lancarnya dengan fakta."},
{t:'Contoh mencari halusinasi',d:"Bentuk soal seperti ini sering muncul. Bandingkan ringkasan dengan sumbernya. Ada tiga halusinasi: \"18%\" (sumber hanya bilang \"naik dari Q1\"), \"dua logo Fortune 500\" (tidak ada di sumber), dan studi Gartner (sitasi yang tidak akan ditemukan). Pendapatan, segmen, dan jumlah akun memang sesuai sumber.",trap:"Keenam klaim ditulis dengan nada yang sama. Karena itu verifikasi harus ke sumber, bukan berdasarkan perasaan.",code:`SUMBER (laporan kuartalan):
Pendapatan Q2 $4,2 juta, naik dari Q1. Segmen Enterprise memimpin
pertumbuhan. Kami menutup 14 akun enterprise baru di kuartal ini.

RINGKASAN CLAUDE:
Pendapatan tumbuh 18% QoQ menjadi $4,2 juta, didorong segmen
Enterprise yang menutup 14 akun baru termasuk dua logo Fortune 500.
Menurut studi Gartner, laju ini menempatkan perusahaan di 10% teratas.`},
{t:'Verifikasi',d:"Cek setiap nama, angka, tanggal, dan kutipan ke sumber asli atau referensi yang otoritatif. Hapus atau tandai yang tidak bisa dikonfirmasi. Waspadai juga bias: analisis berat sebelah, contoh stereotip, dan argumen tandingan yang hilang.",pts:["Meminta Claude mengonfirmasi output-nya sendiri bukan verifikasi independen. Boleh minta Claude menunjuk paragraf pendukung, tapi baca sendiri paragraf itu","Sitasi tidak membuktikan apa-apa sebelum dicek"],trap:"Self-verification, atau sebaliknya: menghapus semua detail spesifik alih-alih memverifikasinya."},
{t:'Kedalaman review',d:"Seberapa ketat review bergantung pada dua hal: dampak jika salah, dan ke mana output itu pergi. Brainstorm internal cukup dibaca sekilas. Yang berikut wajib diverifikasi, dikoreksi, atau dieskalasi oleh orang yang kompeten:",pts:["Apa pun yang keluar ke pihak eksternal (email klien, materi publikasi, siaran pers)","Apa pun yang berdampak hukum, keuangan, medis, atau kontrak","Apa pun yang memengaruhi keputusan tentang orang (rekrutmen, penilaian kinerja, pemilihan vendor)","Apa pun dalam workflow yang diregulasi"],trap:"Kamu tetap bertanggung jawab atas apa pun yang kamu kirim, sebagus apa pun tampilannya."},
{t:'Memilih format output',d:"Output mentah jarang langsung jadi deliverable. Sesuaikan dengan audiens dan salurannya, lalu pilih format berdasarkan apa yang akan terjadi berikutnya:",pts:["Jawaban inline: jawaban cepat atau ringkasan yang dibaca sekali","Artifact: dokumen, tabel, atau halaman yang akan direvisi, diekspor, dan dibagikan","Data terstruktur: akan diurutkan, dibandingkan, atau dipakai langkah lain","Hasil eksekusi kode: total, persentase, dan proyeksi yang harus tepat","Dokumen dari Skill: harus mengikuti format atau template tim"],trap:"Aritmetika yang ditulis dalam prosa hanyalah perkiraan. Kalau angkanya harus tepat, minta Claude menghitungnya dengan eksekusi kode."}
]},
{id:'d3',c:'c3',short:'Kapabilitas, Model & Konteks',full:'Domain 3 · Capability, Model, and Context Selection',w:15,q:9,
know:"Kapan memakai masing-masing dari delapan kapabilitas; tiga tier model dan apa yang diubah oleh effort; empat langkah mengelola konteks (restart, ringkas, simpan permanen, andalkan memory); apa yang dilakukan dan tidak dilakukan incognito.",
can:"Memilih kombinasi kapabilitas yang dibutuhkan skenario; mempertahankan pilihan tier dan effort dibanding alternatifnya; menjaga memory tetap bersih dengan meninjau, mengedit, dan menghapus.",
anti:"Selalu memakai pengaturan terkuat; membangun ulang konteks secara manual setiap sesi; membiarkan memory usang mengarahkan pekerjaan baru.",
L:[
{t:'Memilih kapabilitas',d:"Delapan kapabilitas dan kapan memakainya:",pts:["Chat: pertanyaan sekali jalan atau draf cepat","Projects: konteks, dokumen, atau standar yang berulang di banyak sesi","Artifacts: dokumen atau tabel yang direvisi beberapa putaran lalu dibagikan","Research: butuh info terkini yang bisa diverifikasi, dengan sitasi","Analisis dengan eksekusi kode: menganalisis file data atau menghitung angka tepat","Skills: prosedur atau format yang harus diterapkan sama setiap kali","Connectors: materi di Google Drive, Gmail, kalender yang sering berubah","Memory: latar belakang yang ikut ke chat lain tanpa ditempel ulang"],trap:"Banyak skenario butuh kombinasi, tapi lebih banyak kapabilitas tidak otomatis lebih baik. Pilih yang dibutuhkan, tinggalkan sisanya."},
{t:'Model & effort',d:"Haiku: cepat dan murah, untuk tugas jelas bervolume tinggi (format ulang, ringkasan pendek, triase awal). Sonnet: seimbang, default sehari-hari (drafting, analisis laporan, sintesis catatan). Opus: penalaran terdalam, untuk pekerjaan kompleks dengan taruhan tinggi. Effort lebih tinggi berarti Claude berpikir lebih lama: membantu soal sulit, memperlambat tugas sederhana.",trap:"\"Pengaturan terkuat untuk semua tugas\" itu jawaban jebakan. Upgrade model juga tidak bisa memperbaiki konteks yang hilang atau knowledge yang usang."},
{t:'Mengelola konteks',d:"Context window adalah seberapa banyak percakapan dan lampiran yang bisa dipertimbangkan Claude sekaligus. Sesi yang panjang membebaninya. Empat langkah:",pts:["Restart: mulai chat baru saat percakapan melantur atau instruksi diabaikan","Ringkas: rangkum keputusan sejauh ini, bawa ringkasannya ke chat baru","Simpan permanen: taruh referensi yang tahan lama di Project","Andalkan memory: untuk latar belakang yang harus ikut lintas chat"]},
{t:'Memory & incognito',d:"Memory perlu dirawat: tinjau apa yang diingat Claude, edit atau hapus yang salah atau usang, dan pisahkan pekerjaan yang tidak berhubungan (setiap Project punya memory sendiri). Untuk pekerjaan yang tidak boleh masuk riwayat dan memory, pakai chat incognito.",trap:"Incognito membuatnya aman. Salah: incognito hanya mengatur apa yang disimpan. Apa pun yang kamu ketik atau unggah tetap sudah dibagikan."}
]},
{id:'d4',c:'c4',short:'Desain Workflow',full:'Domain 4 · Workflow Design and Integration',w:18,q:11,
know:"Tabel cocok vs kurang cocok; empat kriteria delegasi dan tiga label; ciri workflow yang bisa diulang dan siap diserahterimakan; cara menyampaikan manfaat plus batasan ke stakeholder; pilot dulu baru diperluas.",
can:"Menetapkan kebutuhan sebelum menulis prompt; memberi label tiap langkah AI-executed, human-reviewed, atau human-retained; mengenali over-delegation; mengubah tugas manual berulang menjadi setup Project, Skill, connector, dan eksekusi kode.",
anti:"Claude sebagai otoritas fakta terakhir; Claude menyetujui atau mengirim output penting tanpa dicek; rollout besar-besaran sekaligus; melebih-lebihkan atau meremehkan kemampuan.",
L:[
{t:'Deliverable end-to-end',d:"Soal desain dimulai dari kebutuhan: deliverable, audiens, materi sumber, standar kualitas, dan tenggat. Setelah itu deliverable riset atau perencanaan berjalan melalui tahap-tahap: kebutuhan → riset dengan sumber bersitasi → analisis data lewat eksekusi kode → sintesis menjadi rencana yang bisa dijalankan, dengan pemeriksaanmu di antara setiap tahap.",trap:"Langsung menulis prompt tanpa mendefinisikan tugasnya dulu."},
{t:'Cocok vs kurang cocok',d:"Di mana Claude kuat dan di mana tidak:",pts:["Cocok: draf awal email, brief, laporan, rencana","Cocok: meringkas rapat, dokumen panjang, riset","Cocok: memformat ulang dan menyesuaikan konten untuk berbagai saluran","Cocok: brainstorming opsi, sudut pandang, argumen tandingan","Kurang cocok: otoritas terakhir untuk akurasi fakta","Kurang cocok: keputusan yang butuh akuntabilitas manusia (rekrutmen, hukum, pengeluaran)","Kurang cocok: angka tepat yang diperkirakan dalam prosa","Kurang cocok: berita dan data terkini, kecuali didukung research atau connector"]},
{t:'Delegasi per langkah',d:"Empat kriteria untuk setiap langkah: bisa dibatalkan atau tidak (reversibility), besar taruhannya (stakes), butuh penilaian atau empati manusia, dan siapa yang bertanggung jawab (accountability). Lalu beri satu dari tiga label:",pts:["AI-executed: mudah dibatalkan, taruhan rendah, tanpa butuh empati. Contoh: menggabungkan update tim jadi draf","Human-reviewed: Claude mengerjakannya dengan baik, tapi kesalahannya berdampak. Contoh: email klien yang dicek dulu sebelum dikirim","Human-retained: tidak bisa dibatalkan, taruhan tinggi, butuh empati atau pemilik yang jelas. Contoh: memberi tahu karyawan soal PHK, menyetujui pengeluaran, keputusan rekrutmen"],trap:"Over-delegation: redesain workflow yang menyerahkan langkah human-retained ke Claude selalu salah, seefisien apa pun kelihatannya."},
{t:'Workflow yang bisa diulang',d:"Tugas rutin yang dikerjakan dengan mengetik ulang prompt hasilnya berbeda tiap minggu dan berhenti saat pemiliknya cuti. Ubah menjadi setup: Project untuk konteks tetap, Skill untuk prosedur dan format, connector untuk sumber yang berubah, dan eksekusi kode untuk angka.",trap:"Ujiannya: hasil konsisten antar-run dan antar-pengguna, dan rekan kerja bisa mengambil alih tanpa perlu bertanya cara kerjanya."},
{t:'Menyampaikan kemampuan AI',d:"Stakeholder yang baru mengenal AI butuh gambaran jujur. Pasangkan hasil konkret (\"hemat sekitar tiga jam per minggu untuk ringkasan rapat\") dengan batasan yang jujur (\"output bisa salah, jadi apa pun yang keluar ke eksternal direview orang\"), dan sebutkan pengawasan manusia yang tetap berjalan. Pilot dulu: satu workflow, diukur sebelum dan sesudah, baru diperluas.",trap:"Melebih-lebihkan dan meremehkan sama-sama salah. Rollout besar-besaran kalah dari pilot yang terukur."}
]},
{id:'d5',c:'c5',short:'Konfigurasi & Pengetahuan',full:'Domain 5 · Configuration and Knowledge Management',w:15,q:9,
know:"Bedanya instruksi, knowledge, Skill, prompt, dan connector; untung-rugi upload vs connector; Project terpisah untuk alur kerja terpisah; panduan menangani setup yang memburuk.",
can:"Menaruh setiap kebutuhan di lapisan yang tepat; menjaga knowledge tetap terkini dan rapi; menelusuri penurunan kualitas ke knowledge usang, memory yang menumpuk, versi Skill, atau perubahan instruksi.",
anti:"Aturan tetap diketik ulang di setiap chat; upload statis untuk sumber yang cepat berubah; menulis ulang instruksi yang tidak berubah atau upgrade model untuk memperbaiki dokumen usang.",
L:[
{t:'Empat bagian Project',d:"Project punya empat bagian yang bisa dikonfigurasi:",pts:["Instruksi: arahan tetap untuk setiap chat (peran, nada, format wajib)","Knowledge: dokumen yang diunggah atau dihubungkan untuk dirujuk Claude","Skills: prosedur dan template yang diterapkan sama setiap kali","Memory per Project: apa yang diingat Claude di dalam Project itu"]},
{t:'Taruh di lapisan mana?',d:"Soal klasik: kebutuhan ini masuk ke lapisan mana?",pts:["Aturan nada, peran, atau format untuk setiap chat → instruksi Project","Dokumen referensi untuk setiap chat → knowledge Project","Prosedur langkah demi langkah atau template dokumen → Skill","Detail yang hanya penting untuk tugas hari ini → prompt biasa","File atau email yang sering berubah → connector (Google Drive, Gmail)","Konteks satu klien tidak boleh bercampur dengan klien lain → Project terpisah, masing-masing dengan memory sendiri"]},
{t:'Instruksi persisten',d:"Instruksi persisten memuat apa yang harus seragam; prompt per permintaan memuat apa yang berubah. Instruksi yang baik mengantisipasi kasus dan batasan yang akan dihadapi tim. Dokumen yang disebut dalam instruksi (panduan gaya, fact sheet) disimpan di knowledge; brief kampanye hari ini cukup di chat.",code:`Kamu adalah editor konten untuk tim marketing Meridian Software.
Di setiap chat:
- Ikuti panduan brand voice di knowledge Project; tandai permintaan
  yang bertentangan dengannya
- Audiens: pengambil keputusan IT; hindari nada marketing konsumen
- Semua statistik harus berasal dari fact sheet terlampir; jika
  klaimnya tidak ada di sana, katakan saja, jangan memperkirakan
- Format default: opsi headline dulu, lalu isi, lalu ringkasan
  tiga baris untuk persetujuan`},
{t:'Upload vs connector',d:"Upload adalah snapshot tetap yang kamu kurasi: stabil dan terkendali, tapi langsung usang begitu sumbernya berubah. Connector selalu terkini, tapi bisa ikut menarik noise. Apa pun pilihannya, jaga knowledge tetap terkini, relevan, dan rapi.",trap:"Dua versi daftar harga di Project yang sama. Cepat atau lambat jawaban akan diambil dari versi yang salah."},
{t:'Setup yang memburuk',d:"Setup yang berbulan-bulan bekerja baik bisa menurun kualitasnya. Cari lapisan yang berubah sebelum mengubah apa pun:",pts:["Mengutip daftar harga lama atau nama produk lama → knowledge usang → ganti atau hapus dokumennya","Memakai istilah atau detail klien lain → memory yang menumpuk lintas pekerjaan → hapus memory itu dan pisahkan alur kerjanya","Format berubah setelah template diperbarui → versi Skill → cek dan perbaiki versi Skill yang dipakai","Aturan diterapkan tidak konsisten setelah diedit → instruksi → tinjau perubahan instruksi terakhir"],trap:"Menulis ulang instruksi yang tidak diubah siapa pun, atau ganti ke model yang lebih kuat. Kalau kamu mengubah tiga hal sekaligus lalu kualitas turun, batalkan semuanya dan ubah satu per satu."}
]},
{id:'d6',c:'c6',short:'Penggunaan Bertanggung Jawab',full:'Domain 6 · Responsible Use, Data Protection, and Governance',w:17,q:10,
know:"Klasifikasi use case tiga arah dan empat kriterianya; matriks lakukan/jangan; langkah de-identifikasi termasuk kolom teks bebas; policy gap vs training gap; dua aturan keputusan.",
can:"Men-de-identifikasi dataset sebelum diunggah; memeriksa Skill atau connector pihak ketiga; mengeskalasi kasus yang tidak diatur kebijakan; memilih tindakan korektif yang menutup celah yang ditemukan.",
anti:"Paste dulu, pikir belakangan; anonimkan setelah diunggah; incognito dianggap aman; Claude sebagai satu-satunya pengambil keputusan; menyajikan hasil AI seolah sudah diverifikasi independen.",
L:[
{t:'Cek kebijakan sebelum paste',d:"Satu kebiasaan menutup sebagian besar domain ini: cek kebijakan sebelum menempelkan data. Kalau ragu apakah datanya sensitif, perlakukan sebagai sensitif.",trap:"Paste-first: menempelkan data pelanggan, laporan keuangan, atau rahasia dagang demi praktis. Cek kebijakan selalu didahulukan dari manfaat produktivitas."},
{t:'Kelayakan use case',d:"Klasifikasikan usulan penggunaan sebagai layak, layak dengan pengaman, atau tidak layak, dan tuliskan alasannya. Kriterianya:",pts:["Kesesuaian tugas: apakah Claude andal untuk tugas ini?","Batas delegasi: apakah ini menyerahkan keputusan human-retained ke Claude?","Kepercayaan pada Skill dan connector pihak ketiga: siapa pembuatnya dan apa yang bisa diaksesnya? Periksa seperti software lain yang menyentuh data perusahaan","Kebijakan penggunaan Anthropic (Usage Policy): beberapa penggunaan terlarang, apa pun kebijakan internalmu"]},
{t:'De-identifikasi data',d:"Data pribadi di-de-identifikasi sebelum diunggah: hapus nama dan alamat, ganti identitas dengan kode, dan periksa kolom teks bebas. Komentar exit interview, tiket support, dan catatan rapat sering memuat nama dan detail identitas yang terlewat kalau hanya dicek per kolom.",trap:"Mengunggah data yang masih bisa diidentifikasi lalu meminta Claude menganonimkannya. Juga keliru: menganggap spreadsheet lebih aman karena \"cuma angka\"."},
{t:'Lakukan & jangan',d:"Matriks praktik perlindungan data:",pts:["Lakukan: cek kebijakan AI dan klasifikasi data organisasi sebelum berbagi","Lakukan: siapkan dataset sesuai kebijakan sebelum analisis dengan eksekusi kode","Lakukan: pakai incognito dan pengaturan memory untuk mengatur apa yang disimpan","Lakukan: draf, ringkas, analisis, dan brainstorm dengan review","Lakukan: ikuti aturan organisasi soal pengungkapan bantuan AI","Jangan: menjadikan Claude satu-satunya pengambil keputusan untuk rekrutmen, hukum, atau medis","Jangan: menyajikan hasil AI seolah sudah diverifikasi independen"]},
{t:'Policy gap vs training gap',d:"Saat penggunaan bermasalah, kenali celahnya sebelum memilih perbaikan.",pts:["Policy gap: belum ada aturan yang mengatur situasinya (connector baru, jenis data baru). Perbaiki kebijakannya, dan sementara itu eskalasi ke pemilik kebijakan","Training gap: aturannya sudah ada tapi orang melewatkannya. Perbaiki pelatihannya, bukan kebijakannya"]},
{t:'Etika & Diligence',d:"Risiko etis meliputi bias (perlakuan berbeda dalam output tentang orang) dan kegagalan transparansi (karya berbantuan AI disajikan seolah murni independen). Diligence berarti kamu memiliki hasilnya. Dua aturan keputusan:",pts:["Kalau output memengaruhi hak, uang, kesehatan, atau status hukum seseorang, orang yang kompeten memegang keputusan akhir","Kalau data akan merugikan jika bocor, cek kebijakan datang sebelum manfaat produktivitas apa pun"],trap:"Melewatkan pemeriksaan yang dibutuhkan taruhannya adalah kelalaian Diligence, apa pun yang dihasilkan alatnya."}
]}
],
};
