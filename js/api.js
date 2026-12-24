import { IS_PREVIEW, GAS_URL, TABLES, KECAMATAN_DEFAULT, KABUPATEN_DEFAULT, PROVINSI_DEFAULT } from './config.js';

const TOKEN_KEY = 'sipbd-ambulu-token';
const PREVIEW_KEY = 'sipbd-ambulu-preview-v1';
const IDB_NAME = 'sipbd-ambulu-files-v1';
const IDB_STORE = 'rapor';

export const fileKeys = new Set();

/* ===== SESSION TOKEN ===== */
export function getToken() { try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } }
export function setToken(t) { try { if (t) { sessionStorage.setItem(TOKEN_KEY, t); localStorage.setItem(TOKEN_KEY, t); } else { sessionStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY); } } catch {} }

/* ===== INDEXEDDB CACHE UNTUK FILE EXCEL ASLI ===== */
function idbOpen() {
  return new Promise((ok, fail) => {
    if (!window.indexedDB) return fail(new Error('IndexedDB tidak tersedia'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE); };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error || new Error('Gagal membuka cache file'));
  });
}
export async function idbPutFile(id, buf, nama) {
  try {
    const db = await idbOpen();
    const raw = buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    await new Promise((ok, fail) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ buf: raw, nama: nama || '', ts: Date.now() }, id);
      tx.oncomplete = ok; tx.onerror = () => fail(tx.error);
    });
    fileKeys.add(id);
    db.close();
  } catch (e) { console.warn('Cache file gagal:', e); }
}
export async function idbGetFile(id) {
  try {
    const db = await idbOpen();
    const res = await new Promise((ok, fail) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const r = tx.objectStore(IDB_STORE).get(id);
      r.onsuccess = () => ok(r.result || null);
      r.onerror = () => fail(r.error);
    });
    db.close();
    return res;
  } catch { return null; }
}
export async function idbDelFile(ids) {
  if (!ids || !ids.length) return;
  try {
    const db = await idbOpen();
    await new Promise((ok, fail) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const st = tx.objectStore(IDB_STORE);
      ids.forEach(id => { st.delete(id); fileKeys.delete(id); });
      tx.oncomplete = ok; tx.onerror = () => fail(tx.error);
    });
    db.close();
  } catch {}
}
export async function idbRefreshKeys() {
  try {
    const db = await idbOpen();
    const keys = await new Promise((ok, fail) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const r = tx.objectStore(IDB_STORE).getAllKeys();
      r.onsuccess = () => ok(r.result || []);
      r.onerror = () => fail(r.error);
    });
    fileKeys.clear();
    keys.forEach(k => fileKeys.add(String(k)));
    db.close();
  } catch {}
}

/* ===== HELPER BASE64 <-> ARRAYBUFFER ===== */
export function bufToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(bin);
}
export function base64ToBuf(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

/* ===== MODE PREVIEW (DUMMY STORE) ===== */
function makeSeedPreview() {
  const mkLembaga = (id, npsn, nama, kep, nip, kom, pagu) => ({
    id, npsn, nama, alamat: `Jl. Raya ${KECAMATAN_DEFAULT} No. 1`, desa: 'Ambulu', kecamatan: KECAMATAN_DEFAULT,
    kabupaten: KABUPATEN_DEFAULT, provinsi: PROVINSI_DEFAULT, kepala: kep, nip_kepala: nip, komite: kom,
    tim: `${kep} - Penanggung Jawab\nOperator Sekolah - Sekretaris\nGuru Kelas - Anggota`,
    pagu_bos: pagu, logo: '',
    dok: {
      pemda: `Pemerintah Kabupaten ${KABUPATEN_DEFAULT}`,
      dinas: `Dinas Pendidikan Kabupaten ${KABUPATEN_DEFAULT}`,
      tempat: KECAMATAN_DEFAULT,
      tgl_pengesahan: '2026-12-20',
      visi: `Terwujudnya murid ${nama} yang berakhlak mulia, bernalar kritis, dan berprestasi.`,
      misi: 'Melaksanakan pembelajaran bermutu berbasis kebutuhan murid.\nMembangun budaya literasi, numerasi, dan karakter.\nMenciptakan iklim sekolah yang aman, inklusif, dan kebinekaan.',
      tujuan: 'Meningkatkan capaian literasi dan numerasi murid.\nMemperkuat kualitas pembelajaran dan refleksi guru.',
      target_tujuan: 'Skor literasi dan numerasi bertahan pada kategori Baik dan meningkat tiap tahun.'
    }
  });
  const l1 = mkLembaga('lem_20500001', '20500001', 'SDN Ambulu 01', 'Drs. H. Sutrisno, M.Pd', '196905121995031002', 'H. Slamet Riyadi', 144000000);
  const l2 = mkLembaga('lem_20500002', '20500002', 'SDN Ambulu 02', 'Sri Wahyuni, S.Pd', '197804052006042018', 'Bambang Hermawan', 120000000);
  const l3 = mkLembaga('lem_20500003', '20500003', 'SDN Sumberejo 04', 'Ahmad Fauzi, S.Pd', '198108172009021004', 'Siti Aminah', 96000000);
  const l4 = mkLembaga('lem_20500004', '20500004', 'SDN Tegalsari 01', 'Nur Hidayati, S.Pd', '198501202010012009', 'Supriadi', 108000000);
  const l5 = mkLembaga('lem_20500005', '20500005', 'SDN Karanganyar 03', 'Hendro Prasetyo, S.Pd', '197611032005011007', 'Mulyono', 84000000);
  const r1 = { id: 'rap_1', lembaga_id: l1.id, tahun: 2026, nama_file: 'Rapor-PBD-SDN-Ambulu-01-2026.xlsx', drive_file_id: '' };
  const r3 = { id: 'rap_3', lembaga_id: l3.id, tahun: 2026, nama_file: 'Rapor-PBD-SDN-Sumberejo-04-2026.xlsx', drive_file_id: '' };
  const mkInd = (rid, lid) => [
    ['A.1', 'Kemampuan Literasi', 'Baik (91,67% murid sudah mencapai kompetensi minimum)', '91,67%', '100%', 'Turun 8,33'],
    ['A.1.1', 'Kompetensi Membaca Teks Informasi', 'Sedang', '67,37', '77,98', 'Turun 10,61'],
    ['A.2', 'Kemampuan Numerasi', 'Baik (91,67% murid sudah mencapai kompetensi minimum)', '91,67%', '96,67%', 'Turun 5,00'],
    ['A.2.3', 'Kompetensi pada Domain Geometri', 'Sedang', '56,26', '68,71', 'Turun 12,45'],
    ['A.3', 'Karakter', 'Baik', '69,64', '73,13', 'Turun 3,49'],
    ['D.1', 'Kualitas Pembelajaran', 'Baik', '68,14', '80,94', 'Turun 12,80'],
    ['D.1.1', 'Manajemen Kelas', 'Sedang', '62,09', '78,55', 'Turun 16,46'],
    ['D.1.6', 'Pelaksanaan Asesmen Holistik', 'Baik', '57,82', 'Tidak Tersedia', 'Tidak berubah'],
    ['D.4', 'Iklim Keamanan Satuan Pendidikan', 'Baik', '75,48', '87,33', 'Turun 11,85'],
    ['D.8', 'Iklim Kebinekaan', 'Baik', '82,91', '81,92', 'Naik 0,99'],
    ['E.2', 'Proporsi Pemanfaatan Sumber Daya', 'Baik', '81,03', '12,39', 'Naik 68,64']
  ].map((x, i) => ({ id: `${rid}_i${i}`, rapor_id: rid, lembaga_id: lid, urut: i, kode: x[0], nama: x[1], capaian: x[2], skor: x[3], skor_lalu: x[4], perubahan: x[5] }));

  const mkRek = (rid, lid) => [
    ['D.1 Kualitas Pembelajaran', 'Baik', '68,14', 'D.1 Kualitas pembelajaran', 'D.1.6 Pelaksanaan Asesmen Holistik untuk Perbaikan Pembelajaran', 'Peningkatan kompetensi pendidik dalam merancang dan memanfaatkan asesmen holistik', '1. Kepala sekolah mengadakan pelatihan dan refleksi bersama guru terkait asesmen holistik.\n2. Guru menerapkan rubrik dan umpan balik kepada murid.', '- Peningkatan Kompetensi Guru untuk asesmen, umpan balik dan pelaporan\n- Penyiapan dan Pelaksanaan Asesmen di Awal Pembelajaran', true],
    ['A.1 Kemampuan Literasi', 'Baik (91,67%)', '91,67%', 'A.1 Kemampuan literasi', 'A.1.1 Kompetensi Membaca Teks Informasi', 'Penguatan pembelajaran membaca teks informasi dan literasi sekolah', '1. Diskusi kelompok belajar guru tentang strategi membaca teks informasi.\n2. Optimalisasi perpustakaan dan buku nonteks.', '- Peningkatan kompetensi pendidik untuk memperkuat literasi\n- Pengadaan buku pengayaan dan referensi', true],
    ['A.2 Kemampuan Numerasi', 'Baik (91,67%)', '91,67%', 'A.2 Kemampuan numerasi', 'A.2.3 Kompetensi pada Domain Geometri', 'Penguatan numerasi kontekstual pada domain geometri', '1. Workshop media ajar geometri berbasis benda konkret.\n2. Implementasi permainan matematika kontekstual.', '- Peningkatan kompetensi Guru untuk memperkuat numerasi\n- Penyediaan atau pembuatan media pembelajaran', true],
    ['D.4 Iklim Keamanan Satuan Pendidikan', 'Baik', '75,48', 'D.4 Iklim keamanan satuan pendidikan', 'D.4.5 Pemahaman dan Sikap Guru terhadap Hukuman Fisik', 'Penerapan disiplin positif dan pencegahan kekerasan', '1. Sosialisasi budaya positif dan pencegahan perundungan.\n2. Pembaruan tata tertib ramah anak.', '- Pengembangan program pencegahan dan penanganan kekerasan\n- Peningkatan Kompetensi Guru tentang disiplin positif', false]
  ].map((x, i) => ({ id: `${rid}_r${i}`, rapor_id: rid, lembaga_id: lid, urut: i, identifikasi: x[0], capaian: x[1], skor: x[2], akar_utama: x[3], akar: x[4], kegiatan: x[5], inspirasi: x[6], kegiatan_arkas: x[7], prioritas: x[8] }));

  return {
    users: [
      { id: 'u_admin', username: 'admin', nama: 'Admin Kec. Ambulu', role: 'admin', lembaga_id: '', password: 'admin', aktif: true, wajib_ganti_pw: false },
      { id: 'u_1', username: '20500001', nama: 'Operator SDN Ambulu 01', role: 'lembaga', lembaga_id: l1.id, password: 'demo', aktif: true, wajib_ganti_pw: false },
      { id: 'u_2', username: '20500002', nama: 'Operator SDN Ambulu 02', role: 'lembaga', lembaga_id: l2.id, password: 'demo', aktif: true, wajib_ganti_pw: false },
      { id: 'u_3', username: '20500003', nama: 'Operator SDN Sumberejo 04', role: 'lembaga', lembaga_id: l3.id, password: 'demo', aktif: true, wajib_ganti_pw: false },
      { id: 'u_4', username: '20500004', nama: 'Operator SDN Tegalsari 01', role: 'lembaga', lembaga_id: l4.id, password: 'demo', aktif: true, wajib_ganti_pw: false },
      { id: 'u_5', username: '20500005', nama: 'Operator SDN Karanganyar 03', role: 'lembaga', lembaga_id: l5.id, password: 'demo', aktif: true, wajib_ganti_pw: false }
    ],
    sekolah: [l1, l2, l3, l4, l5],
    rapor: [r1, r3],
    indikator: [...mkInd(r1.id, l1.id), ...mkInd(r3.id, l3.id)],
    rekomendasi: [...mkRek(r1.id, l1.id), ...mkRek(r3.id, l3.id)],
    benahi: [
      { id: 'b1', lembaga_id: l1.id, awal: 2027, urut: 0, identifikasi: 'D.1 Kualitas Pembelajaran', capaian: 'Baik', skor: '68,14', akar: 'D.1.6 Pelaksanaan Asesmen Holistik (57,82)', program: 'Peningkatan kompetensi asesmen holistik guru', kegiatan: 'Pelatihan dan refleksi asesmen di kombel', th: '1111' },
      { id: 'b2', lembaga_id: l1.id, awal: 2027, urut: 1, identifikasi: 'A.2 Kemampuan Numerasi', capaian: 'Baik (91,67%)', skor: '91,67%', akar: 'A.2.3 Domain Geometri (56,26; turun 12,45)', program: 'Penguatan numerasi kontekstual domain geometri', kegiatan: 'Pembuatan alat peraga & pembelajaran kontekstual', th: '1100' }
    ],
    rkjm: [
      { id: 'rkjm1', lembaga_id: l1.id, awal: 2027, indikator: 'D.1 Kualitas Pembelajaran', program: 'Penguatan Kualitas Pembelajaran melalui asesmen holistik', baseline: 68.14, target1: 71.14, target2: 74.14, target3: 77.14, target4: 80.14 },
      { id: 'rkjm2', lembaga_id: l1.id, awal: 2027, indikator: 'A.2 Kemampuan Numerasi', program: 'Penguatan Numerasi domain geometri', baseline: 91.67, target1: 93, target2: 95, target3: 96, target4: 98 }
    ],
    rkt: [
      { id: 'rkt1', lembaga_id: l1.id, tahun: 2027, urut: 0, rekomendasi_id: 'rap_1_r0', jenis: 'Benahi', snp: 'Standar Penilaian', identifikasi: 'D.1 Kualitas Pembelajaran', akar: 'D.1.6 Pelaksanaan Asesmen Holistik', kegiatan: 'Peningkatan kompetensi pendidik dalam merancang dan memanfaatkan asesmen holistik', inspirasi: 'Pelatihan dan refleksi bersama guru terkait asesmen holistik', implementasi: 'Workshop penyusunan rubrik asesmen formatif & diagnostik di kombel sekolah', indikator_hasil: '100% guru menerapkan asesmen diagnostik & formatif berdiferensiasi', jadwal_bulan: '010000100000', sasaran: 'Seluruh guru kelas & mapel', pic: 'Kepala Sekolah & Koordinator Kurikulum', waktu: 'Feb, Jul', sumber_daya: 'BOS Reguler', berbiaya: 'Ya', kegiatan_arkas: '- Peningkatan Kompetensi Guru untuk asesmen, umpan balik dan pelaporan\n- Penyiapan dan Pelaksanaan Asesmen di Awal Pembelajaran' },
      { id: 'rkt2', lembaga_id: l1.id, tahun: 2027, urut: 1, rekomendasi_id: 'rap_1_r2', jenis: 'Benahi', snp: 'Standar Proses', identifikasi: 'A.2 Kemampuan Numerasi', akar: 'A.2.3 Kompetensi pada Domain Geometri', kegiatan: 'Penguatan numerasi kontekstual pada domain geometri', inspirasi: 'Workshop media ajar geometri berbasis benda konkret', implementasi: 'Pengadaan & pemanfaatan alat peraga bangun ruang di kelas 1–6', indikator_hasil: 'Skor domain geometri meningkat minimal +4 poin', jadwal_bulan: '001100001100', sasaran: 'Murid kelas 1–6 & guru', pic: 'Tim Numerasi', waktu: 'Mar, Apr, Sep, Okt', sumber_daya: 'BOS Reguler', berbiaya: 'Ya', kegiatan_arkas: '- Penyediaan atau pembuatan media pembelajaran' },
      { id: 'rkt3', lembaga_id: l1.id, tahun: 2027, urut: 2, rekomendasi_id: null, jenis: 'Rutin', snp: 'Standar Pengelolaan', identifikasi: 'Kegiatan Rutin / Operasional', akar: 'Layanan operasional sekolah berkelanjutan', kegiatan: 'Pelaksanaan SPMB/PPDB dan Masa Pengenalan Lingkungan Sekolah', inspirasi: 'Penerimaan murid baru ramah anak', implementasi: 'Pendaftaran, seleksi administrasi, dan MPLS bebas perundungan', indikator_hasil: '100% calon murid baru terlayani sesuai jadwal dinas', jadwal_bulan: '000001100000', sasaran: 'Calon murid baru & orang tua', pic: 'Panitia SPMB', waktu: 'Jun, Jul', sumber_daya: 'BOS Reguler', berbiaya: 'Ya', kegiatan_arkas: 'Pelaksanaan kegiatan orientasi murid baru yang bersifat akademik' },
      { id: 'rkt4', lembaga_id: l1.id, tahun: 2027, urut: 3, rekomendasi_id: 'rap_1_r1', jenis: 'Benahi', snp: 'Standar Isi', identifikasi: 'A.1 Kemampuan Literasi', akar: 'A.1.1 Kompetensi Membaca Teks Informasi', kegiatan: 'Pembiasaan membaca 15 menit teks informasi setiap pagi', inspirasi: 'Optimalisasi pojok baca & literasi pagi', implementasi: 'Jadwal membaca terstruktur setiap Selasa–Kamis di kelas dengan jurnal baca', indikator_hasil: 'Minimal 85% murid aktif mengisi jurnal literasi', jadwal_bulan: '111111111111', sasaran: 'Seluruh murid', pic: 'Tim Literasi & Wali Kelas', waktu: 'Jan–Des', sumber_daya: 'Dukungan sekolah', berbiaya: 'Tidak', kegiatan_arkas: '' }
    ],
    arkas: [
      { id: 'ark1', lembaga_id: l1.id, rkt_id: 'rkt1', kegiatan_arkas: 'Peningkatan Kompetensi Guru untuk asesmen, umpan balik dan pelaporan', uraian: 'Honorarium narasumber workshop asesmen', bulan: 'Februari', jumlah: 2, satuan: 'Orang/jam', harga: 500000, total: 1000000, kode_program: '04', program: 'Pengembangan Pendidik dan Tenaga Kependidikan', kode_sub: '04.06', sub_program: 'Pengembangan Profesi Pendidik', kode_kegiatan: '04.06.05', sumber_dana: 'BOS Reguler' },
      { id: 'ark2', lembaga_id: l1.id, rkt_id: 'rkt1', kegiatan_arkas: 'Penyiapan dan Pelaksanaan Asesmen di Awal Pembelajaran', uraian: 'Kertas HVS & penggandaan instrumen asesmen', bulan: 'Juli', jumlah: 5, satuan: 'Rim', harga: 65000, total: 325000, kode_program: '08', program: 'Pengembangan dan Implementasi Sistem Penilaian', kode_sub: '08.04', sub_program: 'Pelaksanaan Kegiatan Asesmen', kode_kegiatan: '08.04.01', sumber_dana: 'BOS Reguler' },
      { id: 'ark3', lembaga_id: l1.id, rkt_id: 'rkt2', kegiatan_arkas: 'Penyediaan atau pembuatan media pembelajaran', uraian: 'Set alat peraga bangun datar & bangun ruang', bulan: 'Maret', jumlah: 6, satuan: 'Set', harga: 450000, total: 2700000, kode_program: '03', program: 'Pengembangan Standar Proses', kode_sub: '03.03', sub_program: 'Pelaksanaan Kegiatan Pembelajaran', kode_kegiatan: '03.03.07', sumber_dana: 'BOS Reguler' }
    ],
    verifikasi_log: [
      { id: 'vl1', lembaga_id: l1.id, tahun: 2027, status: 'Diajukan', catatan: 'RKT & ARKAS Tahun 2027 telah kami lengkapi, mohon arahan verifikasi.', reviewer_nama: 'Operator SDN Ambulu 01', created_at: '2026-12-21T09:15:00Z' },
      { id: 'vl2', lembaga_id: l3.id, tahun: 2027, status: 'Perlu Revisi', catatan: 'Mohon lengkapi indikator keberhasilan pada kegiatan nomor 2 dan jadwalkan bulan pelaksanaan.', reviewer_nama: 'Admin Kec. Ambulu', created_at: '2026-12-22T14:30:00Z' },
      { id: 'vl3', lembaga_id: l2.id, tahun: 2027, status: 'Disetujui', catatan: 'Dokumen RKT & pemetaan SNP sudah sangat baik dan selaras dengan Rapor Pendidikan.', reviewer_nama: 'Admin Kec. Ambulu', created_at: '2026-12-23T08:05:00Z' }
    ]
  };
}

function pLoad() {
  try {
    const raw = localStorage.getItem(PREVIEW_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const seed = makeSeedPreview();
  localStorage.setItem(PREVIEW_KEY, JSON.stringify(seed));
  return seed;
}
function pSave(st) { localStorage.setItem(PREVIEW_KEY, JSON.stringify(st)); }

function latestVerif(st, lid, tahun) {
  const list = st.verifikasi_log.filter(v => v.lembaga_id === lid && (!tahun || Number(v.tahun) === Number(tahun)));
  return list.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0] || null;
}

function previewHandle(action, payload = {}) {
  const st = pLoad();
  const tok = getToken();
  const curUser = tok.startsWith('preview:') ? st.users.find(u => u.id === tok.slice(8)) : null;

  if (action === 'login') {
    const u = st.users.find(x => x.username.toLowerCase() === String(payload.username || '').trim().toLowerCase() && x.password === payload.password);
    if (!u || !u.aktif) throw new Error('NPSN/Username atau password salah (Mode Preview: admin/admin atau 20500001/demo)');
    const token = 'preview:' + u.id;
    setToken(token);
    return { token, user: { id: u.id, username: u.username, nama: u.nama, role: u.role, lembaga_id: u.lembaga_id, wajib_ganti_pw: !!u.wajib_ganti_pw } };
  }
  if (action === 'logout') { setToken(''); return { ok: true }; }
  if (!curUser) throw new Error('Sesi berakhir. Silakan login kembali.');

  const targetLembaga = curUser.role === 'admin' ? (payload.lembaga_id || '') : curUser.lembaga_id;
  if (action === 'me') {
    return { user: { id: curUser.id, username: curUser.username, nama: curUser.nama, role: curUser.role, lembaga_id: curUser.lembaga_id, wajib_ganti_pw: !!curUser.wajib_ganti_pw } };
  }
  if (action === 'change_password') {
    if (curUser.password !== payload.old_password) throw new Error('Password lama tidak cocok');
    if (String(payload.new_password || '').length < 4) throw new Error('Password baru minimal 4 karakter');
    curUser.password = payload.new_password; curUser.wajib_ganti_pw = false; pSave(st);
    return { ok: true };
  }
  if (action === 'load_data') {
    const lid = targetLembaga;
    if (!lid) throw new Error('Lembaga belum dipilih');
    const out = {
      sekolah: st.sekolah.filter(x => x.id === lid),
      rapor: st.rapor.filter(x => x.lembaga_id === lid),
      indikator: st.indikator.filter(x => x.lembaga_id === lid),
      rekomendasi: st.rekomendasi.filter(x => x.lembaga_id === lid),
      benahi: st.benahi.filter(x => x.lembaga_id === lid),
      rkjm: st.rkjm.filter(x => x.lembaga_id === lid),
      rkt: st.rkt.filter(x => x.lembaga_id === lid),
      arkas: st.arkas.filter(x => x.lembaga_id === lid),
      verifikasi_log: st.verifikasi_log.filter(x => x.lembaga_id === lid)
    };
    return { data: out };
  }
  if (action === 'save_rows') {
    const t = payload.table, rows = payload.rows || [];
    if (!TABLES.includes(t)) throw new Error('Tabel tidak valid');
    const lid = targetLembaga;
    rows.forEach(r => {
      const rec = { ...r };
      if (t !== 'sekolah') rec.lembaga_id = lid;
      else rec.id = lid;
      const idx = st[t].findIndex(x => x.id === rec.id);
      if (idx < 0) st[t].push(rec); else st[t][idx] = rec;
    });
    pSave(st);
    return { ok: true, count: rows.length };
  }
  if (action === 'delete_rows') {
    const t = payload.table, ids = new Set(payload.ids || []);
    const lid = targetLembaga;
    if (!TABLES.includes(t)) throw new Error('Tabel tidak valid');
    st[t] = st[t].filter(r => !(ids.has(r.id) && (t === 'sekolah' ? r.id === lid : r.lembaga_id === lid)));
    if (t === 'rapor') {
      st.indikator = st.indikator.filter(r => !ids.has(r.rapor_id));
      st.rekomendasi = st.rekomendasi.filter(r => !ids.has(r.rapor_id));
    }
    if (t === 'rkt') st.arkas = st.arkas.filter(r => !ids.has(r.rkt_id));
    pSave(st);
    return { ok: true };
  }
  if (action === 'upload_rapor_file') {
    const buf = base64ToBuf(payload.base64);
    const rap = st.rapor.find(r => r.id === payload.rapor_id);
    if (rap) { rap.drive_file_id = 'preview_' + rap.id; pSave(st); }
    return idbPutFile(payload.rapor_id, buf, payload.nama_file).then(() => ({ ok: true, drive_file_id: 'preview_' + payload.rapor_id }));
  }
  if (action === 'download_rapor_file') {
    return idbGetFile(payload.rapor_id).then(rec => rec ? { base64: bufToBase64(rec.buf), nama_file: rec.nama } : { base64: '', nama_file: '' });
  }
  if (action === 'upload_logo') {
    const l = st.sekolah.find(x => x.id === targetLembaga);
    if (l) { l.logo = payload.data_url || ''; pSave(st); }
    return { ok: true, logo: payload.data_url || '' };
  }
  if (action === 'submit_verifikasi') {
    const lid = targetLembaga, tahun = Number(payload.tahun) || new Date().getFullYear() + 1;
    const status = curUser.role === 'admin' ? payload.status : 'Diajukan';
    const item = { id: 'vl_' + Date.now(), lembaga_id: lid, tahun, status, catatan: String(payload.catatan || ''), reviewer_nama: curUser.nama, created_at: new Date().toISOString() };
    st.verifikasi_log.push(item);
    pSave(st);
    return { ok: true, item };
  }
  if (action === 'import_offline_json') {
    const lid = targetLembaga, d = payload.data || {};
    if (d.sekolah?.[0]) {
      const idx = st.sekolah.findIndex(x => x.id === lid);
      const old = st.sekolah[idx] || {};
      st.sekolah[idx] = { ...old, ...d.sekolah[0], id: lid };
    }
    ['rapor','indikator','rekomendasi','benahi','rkjm','rkt','arkas'].forEach(t => {
      st[t] = st[t].filter(x => x.lembaga_id !== lid);
      (d[t] || []).forEach(r => st[t].push({ ...r, lembaga_id: lid }));
    });
    pSave(st);
    return { ok: true };
  }
  if (action === 'reset_lembaga') {
    const lid = targetLembaga;
    ['rapor','indikator','rekomendasi','benahi','rkjm','rkt','arkas','verifikasi_log'].forEach(t => { st[t] = st[t].filter(x => x.lembaga_id !== lid); });
    pSave(st);
    return { ok: true };
  }

  // ===== ADMIN KECAMATAN =====
  if (curUser.role !== 'admin') throw new Error('Akses khusus Admin Kecamatan');
  if (action === 'admin_monitoring') {
    const tahun = Number(payload.tahun) || new Date().getFullYear() + 1;
    const rows = st.sekolah.map(l => {
      const rap = st.rapor.filter(r => r.lembaga_id === l.id).sort((a, b) => b.tahun - a.tahun)[0];
      const ind = rap ? st.indikator.filter(i => i.rapor_id === rap.id) : [];
      const getSkor = k => ind.find(i => i.kode === k)?.skor || '-';
      const rktList = st.rkt.filter(r => r.lembaga_id === l.id && Number(r.tahun) === tahun);
      const arkasList = st.arkas.filter(a => a.lembaga_id === l.id && rktList.some(r => r.id === a.rkt_id));
      const v = latestVerif(st, l.id, tahun);
      return {
        id: l.id, npsn: l.npsn, nama: l.nama, kepala: l.kepala || '',
        rapor_tahun: rap?.tahun || '', literasi: getSkor('A.1'), numerasi: getSkor('A.2'), karakter: getSkor('A.3'),
        jml_rkt: rktList.length, jml_benahi: rktList.filter(r => (r.jenis || 'Benahi') === 'Benahi').length,
        jml_rutin: rktList.filter(r => r.jenis === 'Rutin').length,
        total_arkas: arkasList.reduce((s, a) => s + Number(a.total || 0), 0),
        pagu_bos: Number(l.pagu_bos || 0),
        status: v?.status || 'Draft',
        catatan: v?.catatan || '',
        updated_at: v?.created_at || ''
      };
    });
    return { rows };
  }
  if (action === 'admin_list_users') {
    return {
      users: st.users.map(u => {
        const l = st.sekolah.find(x => x.id === u.lembaga_id);
        return { id: u.id, username: u.username, nama: u.nama, role: u.role, lembaga_id: u.lembaga_id, nama_lembaga: l?.nama || '', npsn: l?.npsn || '', aktif: u.aktif, wajib_ganti_pw: !!u.wajib_ganti_pw };
      })
    };
  }
  if (action === 'admin_save_user') {
    const u = payload.user || {};
    if (u.id) {
      const idx = st.users.findIndex(x => x.id === u.id);
      if (idx < 0) throw new Error('Akun tidak ditemukan');
      st.users[idx].nama = u.nama || st.users[idx].nama;
      st.users[idx].aktif = u.aktif !== false;
      if (u.password) { st.users[idx].password = u.password; st.users[idx].wajib_ganti_pw = false; }
      const l = st.sekolah.find(x => x.id === st.users[idx].lembaga_id);
      if (l && u.nama_lembaga) l.nama = u.nama_lembaga;
    } else {
      const uname = String(u.username || '').trim();
      if (!uname) throw new Error('NPSN / username wajib diisi');
      if (st.users.some(x => x.username.toLowerCase() === uname.toLowerCase())) throw new Error('NPSN / username sudah terdaftar');
      const role = u.role === 'admin' ? 'admin' : 'lembaga';
      let lid = '';
      if (role === 'lembaga') {
        lid = 'lem_' + uname.replace(/\W/g, '') + '_' + Date.now().toString(36);
        st.sekolah.push(makeSeedPreview().sekolah[0] ? {
          id: lid, npsn: uname, nama: u.nama_lembaga || u.nama || uname, alamat: '', desa: '', kecamatan: KECAMATAN_DEFAULT,
          kabupaten: KABUPATEN_DEFAULT, provinsi: PROVINSI_DEFAULT, kepala: '', nip_kepala: '', komite: '', tim: '', pagu_bos: 0, logo: '', dok: {}
        } : {});
      }
      st.users.push({ id: 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), username: uname, nama: u.nama || u.nama_lembaga || uname, role, lembaga_id: lid, password: u.password || uname, aktif: true, wajib_ganti_pw: false });
    }
    pSave(st);
    return { ok: true };
  }
  if (action === 'admin_bulk_users') {
    const items = payload.items || [];
    let added = 0, skipped = 0;
    items.forEach((it, i) => {
      const npsn = String(it.npsn || '').trim();
      if (!npsn || st.users.some(x => x.username.toLowerCase() === npsn.toLowerCase())) { skipped++; return; }
      const lid = 'lem_' + npsn.replace(/\W/g, '') + '_' + (Date.now() + i).toString(36);
      st.sekolah.push({ id: lid, npsn, nama: it.nama || npsn, alamat: '', desa: '', kecamatan: KECAMATAN_DEFAULT, kabupaten: KABUPATEN_DEFAULT, provinsi: PROVINSI_DEFAULT, kepala: '', nip_kepala: '', komite: '', tim: '', pagu_bos: 0, logo: '', dok: {} });
      st.users.push({ id: 'u_' + (Date.now() + i).toString(36), username: npsn, nama: it.nama || npsn, role: 'lembaga', lembaga_id: lid, password: it.password || npsn, aktif: true, wajib_ganti_pw: true });
      added++;
    });
    pSave(st);
    return { ok: true, added, skipped };
  }
  if (action === 'admin_delete_user') {
    if (payload.user_id === curUser.id) throw new Error('Tidak dapat menghapus akun sendiri');
    st.users = st.users.filter(u => u.id !== payload.user_id);
    pSave(st);
    return { ok: true };
  }
  throw new Error('Aksi tidak dikenali: ' + action);
}

/* ===== API UTAMA (OTOMATIS PILIH PREVIEW ATAU GAS) ===== */
export async function api(action, payload = {}) {
  if (IS_PREVIEW) return previewHandle(action, payload);
  if (!GAS_URL || GAS_URL.includes('URL_DEPLOY_GAS')) {
    throw new Error('GAS_URL belum diatur di js/config.js');
  }
  const body = JSON.stringify({ action, token: getToken(), ...payload });
  const res = await fetch(GAS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); }
  catch { throw new Error('Respon server tidak valid. Pastikan Web App GAS sudah di-deploy ulang sebagai "Anyone".'); }
  if (!json.ok) {
    if (json.code === 'UNAUTHORIZED') setToken('');
    throw new Error(json.error || 'Terjadi kesalahan pada server');
  }
  if (action === 'login' && json.token) setToken(json.token);
  if (action === 'logout') setToken('');
  return json;
}
