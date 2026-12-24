// KONFIGURASI APLIKASI
// Ubah IS_PREVIEW ke false setelah GAS di-deploy dan isi GAS_URL di bawah.
export const IS_PREVIEW = false;
export const GAS_URL = 'https://script.google.com/macros/s/AKfycbzxZnCXWagofaf3hMZT-RJpUVqUUgEvXmjZF1V4GKZBClKO8lW4T5bG3eXct-bPbYbC/exec';

export const APP_NAME = 'SIPBD Ambulu';
export const APP_SUB = 'Kec. Ambulu • 48 Lembaga';
export const KECAMATAN_DEFAULT = 'Ambulu';
export const KABUPATEN_DEFAULT = 'Jember';
export const PROVINSI_DEFAULT = 'Jawa Timur';

export const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
export const BULAN_PENDEK = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

export const SNP_LIST = [
  'Standar Kompetensi Lulusan',
  'Standar Isi',
  'Standar Proses',
  'Standar Penilaian',
  'Standar Pendidik dan Tenaga Kependidikan',
  'Standar Sarana dan Prasarana',
  'Standar Pengelolaan',
  'Standar Pembiayaan'
];

export const SNP_SHORT = {
  'Standar Kompetensi Lulusan': 'SKL',
  'Standar Isi': 'Isi',
  'Standar Proses': 'Proses',
  'Standar Penilaian': 'Penilaian',
  'Standar Pendidik dan Tenaga Kependidikan': 'PTK',
  'Standar Sarana dan Prasarana': 'Sarpras',
  'Standar Pengelolaan': 'Pengelolaan',
  'Standar Pembiayaan': 'Pembiayaan'
};

export const STATUS_VERIF = ['Draft', 'Diajukan', 'Perlu Revisi', 'Disetujui'];
export const SUMBER_DANA = ['BOS Reguler', 'APBD II', 'Sumbangan Orang Tua'];

export const TABLES = ['sekolah', 'rapor', 'indikator', 'rekomendasi', 'benahi', 'rkjm', 'rkt', 'arkas', 'verifikasi_log'];

export const TEKS = {
  pengantar: [
    ['p', 'Puji syukur kita panjatkan kepada Tuhan Yang Maha Esa karena atas penyertaannya tim dapat menyelesaikan dokumen perencanaan sekolah berbasis data rapor pendidikan.'],
    ['p', 'Dalam Peraturan Pemerintah Nomor 57 tahun 2021 tentang Standar Nasional Pendidikan, dalam pasal 27 ayat (2) disebutkan bahwa perencanaan, pelaksanaan, dan pengawasan kegiatan pendidikan pada pendidikan anak usia dini dan jenjang pendidikan dasar dan menengah menerapkan manajemen berbasis sekolah yang ditunjukkan dengan kemandirian, kemitraan, partisipasi, keterbukaan, dan akuntabilitas.'],
    ['p', 'Perencanaan kegiatan pendidikan bertujuan untuk peningkatan kualitas proses dan hasil belajar secara berkelanjutan berdasarkan evaluasi diri sekolah berdasarkan rapor pendidikan, yang dituangkan dalam rencana kerja jangka menengah untuk jangka waktu 4 tahun, dan dijabarkan secara rinci dalam rencana kerja jangka pendek atau rencana kerja tahunan (RKT).'],
    ['p', 'Dokumen ini diharapkan dapat menjadi pedoman dalam pelaksanaan kegiatan sekolah dan sekaligus sebagai bahan menyusun indikator dalam pengawasan kegiatan sekolah.']
  ],
  pengantar2: [
    ['p', 'Kami menyadari dokumen yang kami susun ini masih banyak kekurangan dan kesalahan, oleh karena itu, kami sangat mengharapkan kritik, saran, masukan dan koreksi atas dokumen ini untuk bahan penyempurnaan.']
  ],
  rasional: [
    ['p', 'Perencanaan Berbasis Data adalah perencanaan yang dilakukan oleh satuan pendidikan, program pendidikan, lembaga pendidikan, maupun pemerintah daerah yang didasarkan pada data Rapor Pendidikan. Perencanaan berbasis data bertujuan untuk mencapai peningkatan dan perbaikan mutu pendidikan yang berkesinambungan.'],
    ['p', 'Satuan Pendidikan dapat melakukan refleksi diri dengan menganalisis data dalam Rapor Pendidikan, mengidentifikasi akar masalah, dan menyusun rencana kegiatan dalam RKT dan RKAS untuk meningkatkan kualitas pendidikan. Rapor Pendidikan dapat dijadikan sebagai:'],
    ['li', 'Referensi utama sebagai dasar analisis, perencanaan, dan tindak lanjut peningkatan kualitas pendidikan'],
    ['li', 'Satu-satunya platform untuk melihat hasil Asesmen Nasional'],
    ['li', 'Sumber data yang objektif dan andal di mana laporan disajikan secara otomatis dan terintegrasi'],
    ['li', 'Instrumen pengukuran untuk evaluasi sistem pendidikan secara keseluruhan baik untuk evaluasi internal maupun eksternal'],
    ['li', 'Alat ukur yang berorientasi pada mutu dan pemerataan hasil belajar (output)'],
    ['li', 'Platform penyajian data yang terpusat untuk meringankan beban administrasi satuan pendidikan']
  ],
  dasar: [
    ['n', 'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan'],
    ['h', 'Pasal 28'],
    ['li', 'Perencanaan kegiatan Pendidikan bertujuan untuk peningkatan kualitas proses dan hasil belajar secara berkelanjutan berdasarkan evaluasi diri Satuan Pendidikan.'],
    ['li', 'Perencanaan kegiatan Pendidikan dituangkan dalam rencana kerja jangka pendek dan rencana kerja jangka menengah.'],
    ['n', 'Permendikbudristek Nomor 9 Tahun 2022 tentang Evaluasi Sistem Pendidikan'],
    ['h', 'Pasal 28'],
    ['p', 'Hasil Evaluasi Sistem Pendidikan dimanfaatkan oleh Satuan Pendidikan untuk:'],
    ['li', 'mengidentifikasi masalah pendidikan yang perlu mendapatkan prioritas berdasarkan indikator dalam profil Satuan Pendidikan;'],
    ['li', 'mendalami hasil identifikasi masalah pendidikan untuk menemukan akar masalah dan merumuskan langkah perbaikan; dan'],
    ['li', 'melakukan perencanaan program untuk mengatasi akar masalah.']
  ],
  bab2: [
    ['p', 'Di dalam Rapor Pendidikan untuk satuan pendidikan terdapat 4 dimensi utama:'],
    ['n', 'Dimensi A — Mutu dan Relevansi Hasil Belajar Murid'],
    ['li', 'Kemampuan Literasi, Kemampuan Numerasi, dan Karakter'],
    ['n', 'Dimensi D — Mutu dan Relevansi Pembelajaran'],
    ['li', 'Kualitas Pembelajaran, Refleksi Guru, Kepemimpinan Instruksional, Iklim Keamanan, Kesetaraan Gender, Kebinekaan, dan Inklusivitas'],
    ['n', 'Dimensi E — Pengelolaan Sekolah yang Partisipatif, Transparan, dan Akuntabel'],
    ['li', 'Partisipasi Warga Sekolah, Pemanfaatan Sumber Daya, Pemanfaatan TIK Anggaran, dan Program/Kebijakan Sekolah'],
    ['n', 'Dimensi C — Kompetensi dan Kinerja PTK'],
    ['li', 'Proporsi PTK bersertifikat, PTK penggerak, dan pengalaman pelatihan PTK'],
    ['p', 'Hasil identifikasi, refleksi, dan benahi dengan menggunakan Rapor Pendidikan tahun {tahun} sebagai berikut:']
  ],
  prinsip: [
    ['p', 'Prinsip penyusunan visi, misi, dan tujuan sekolah disesuaikan dengan Panduan Pengembangan Kurikulum Satuan Pendidikan dan Permendikbudristek Nomor 5 Tahun 2022, disesuaikan dengan karakteristik sekolah serta pendapat pemangku kepentingan.']
  ],
  visiIntro: [
    ['p', 'Visi {sekolah} merupakan cita-cita moral yang menggambarkan profil sekolah yang diinginkan di masa datang dalam menjawab tantangan perkembangan ilmu pengetahuan, teknologi, karakter murid, dan kebutuhan masyarakat. Adapun visi {sekolah} adalah:']
  ],
  misiIntro: [
    ['p', 'Berdasarkan visi yang telah dirumuskan, misi berupa langkah-langkah strategis yang dilaksanakan {sekolah} adalah sebagai berikut:']
  ],
  tujuanIntro: [
    ['p', 'Tujuan yang ingin dicapai {sekolah} sebagai bentuk perwujudan visi sekolah yang telah ditetapkan adalah sebagai berikut:']
  ],
  tujuanSekolah: [
    ['p', 'Tujuan pendidikan tingkat satuan pendidikan dirumuskan mengacu kepada tujuan umum pendidikan sebagai berikut:']
  ],
  rkjm: [
    ['p', 'Berdasarkan Visi, Misi, dan Tujuan Sekolah serta hasil identifikasi dan benahi pada Bab II, disusun Rencana Kerja Jangka Menengah (RKJM) untuk jangka waktu 4 (empat) tahun ajaran, yaitu {periode}.'],
    ['p', 'RKJM ini mengacu pada Rapor Pendidikan {tahun} serta Kurikulum Satuan Pendidikan (KSP) {sekolah} Tahun Ajaran {ta}. Pada tahun pertama prioritas kegiatan disesuaikan dengan prioritas rekomendasi, dan tahun berikutnya menuntaskan seluruh program benahi secara bertahap.']
  ],
  rkt: [
    ['p', 'Rencana Kerja Tahunan (RKT) Tahun Ajaran {ta} memuat seluruh rencana kerja satuan pendidikan yang terdiri atas Kegiatan Benahi (berdasarkan prioritas Rapor Pendidikan {tahun} dan RKJM {periode}) serta Kegiatan Rutin/Operasional sekolah.'],
    ['p', 'Setiap kegiatan dipetakan ke dalam 8 Standar Nasional Pendidikan (SNP), dilengkapi indikator keberhasilan, jadwal pelaksanaan 12 bulan (Januari–Desember), penanggung jawab (PIC), serta keterkaitan langsung dengan anggaran di RKAS/ARKAS.']
  ],
  rkas: [
    ['p', 'Rencana Kerja dan Anggaran Sekolah (RKAS) disusun berdasarkan kegiatan RKT yang membutuhkan biaya. Untuk memperjelas pengelolaan anggaran, RKAS dikelompokkan berdasarkan sumber dana yang tersedia di sekolah, yaitu:'],
    ['li', 'RKAS BOS Reguler, sebagai bahan penginputan ke dalam aplikasi ARKAS'],
    ['li', 'RKAS APBD II, rencana kerja yang dibiayai APBD Pemerintah {kabupaten}'],
    ['li', 'RKAS Sumbangan Orang Tua, rencana kerja yang dibiayai dari dukungan Komite Sekolah']
  ],
  monev1: [
    ['p', 'Evaluasi Realisasi Pelaksanaan bertujuan untuk mengetahui kesesuaian antara rencana kerja (RKT/RKAS) dan pelaksanaan kegiatan beserta serapan anggarannya.']
  ],
  monev2: [
    ['p', 'Pencatatan dan dokumentasi perubahan bertujuan untuk mengumpulkan bukti perubahan sebelum dan sesudah implementasi Perencanaan Berbasis Data (PBD).']
  ],
  penutup: [
    ['p', 'Upaya peningkatan mutu dan relevansi hasil belajar perlu diusahakan secara sungguh-sungguh oleh seluruh warga satuan pendidikan dan pembina di tingkat kecamatan. Semoga dokumen Perencanaan Berbasis Data ini benar-benar menjadi panduan kerja nyata bagi peningkatan mutu layanan pendidikan, bukan sekadar dokumen administratif.']
  ],
  glosarium: [
    ['h', 'Perencanaan Berbasis Data (PBD)'],
    ['p', 'Bentuk pemanfaatan data pada platform Rapor Pendidikan sebagai dasar intervensi perbaikan mutu layanan pendidikan secara berkesinambungan.'],
    ['h', 'Rencana Kerja Tahunan (RKT / RKJP)'],
    ['p', 'Dokumen rencana operasional 1 tahun yang menjabarkan kegiatan benahi dan rutin sekolah lengkap dengan SNP, indikator keberhasilan, jadwal 12 bulan, dan sumber daya.'],
    ['h', 'ARKAS / RKAS'],
    ['p', 'Rincian anggaran belanja barang/jasa per bulan dari setiap kegiatan RKT yang membutuhkan biaya.']
  ],
  pustaka: [
    ['li', 'PP Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan'],
    ['li', 'Permendikbudristek Nomor 9 Tahun 2022 tentang Evaluasi Sistem Pendidikan'],
    ['li', 'Panduan Pemanfaatan Rapor Pendidikan dan Perencanaan Berbasis Data (Kemendikdasmen)'],
    ['li', 'Buku Saku Rapor Pendidikan Indonesia untuk Satuan Pendidikan'],
    ['li', 'Panduan Penyusunan RKJM, RKT, dan RKAS Satuan Pendidikan']
  ]
};
