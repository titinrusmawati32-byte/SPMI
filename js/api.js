import { IS_PREVIEW, GAS_URL, TABLES, KECAMATAN_DEFAULT, KABUPATEN_DEFAULT, PROVINSI_DEFAULT } from './config.js';

const TOKEN_KEY = 'sipbd-ambulu-token';
const SWR_PREFIX = 'sipbd-swr-v3:';
const PREVIEW_KEY = 'sipbd-ambulu-preview-v3';
const IDB_NAME = 'sipbd-ambulu-files-v1';
const IDB_STORE = 'rapor';

export const fileKeys = new Set();

/* ===== SESSION TOKEN ===== */
export function getToken() { try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } }
export function setToken(t) {
  try {
    if (t) { sessionStorage.setItem(TOKEN_KEY, t); localStorage.setItem(TOKEN_KEY, t); }
    else {
      sessionStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY);
      // Bersihkan cache SWR saat logout (penting untuk komputer bersama!)
      Object.keys(localStorage).forEach(k => { if (k.startsWith(SWR_PREFIX)) localStorage.removeItem(k); });
    }
  } catch {}
}

/* ===== CACHE SWR LOKAL (DATA TAMPIL INSTAN) ===== */
export function cacheGet(key) {
  try { const raw = localStorage.getItem(SWR_PREFIX + key); return raw ? JSON.parse(raw) : null; }
  catch { return null; }
}
export function cacheSet(key, val) {
  try { const s = JSON.stringify(val); if (s.length < 1200000) localStorage.setItem(SWR_PREFIX + key, s); }
  catch {}
}
export function cacheDel(key) { try { localStorage.removeItem(SWR_PREFIX + key); } catch {} }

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
    fileKeys.add(id); db.close();
  } catch (e) { console.warn('Cache file gagal:', e); }
}
export async function idbGetFile(id) {
  try {
    const db = await idbOpen();
    const res = await new Promise((ok, fail) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const r = tx.objectStore(IDB_STORE).get(id);
      r.onsuccess = () => ok(r.result || null); r.onerror = () => fail(r.error);
    });
    db.close(); return res;
  } catch { return null; }
}
export async function idbDelFile(ids) {
  if (!ids || !ids.length) return;
  try {
    const db = await idbOpen();
    await new Promise((ok, fail) => {
      const tx = db.transaction(IDB_STORE, 'readwrite'), st = tx.objectStore(IDB_STORE);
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
      r.onsuccess = () => ok(r.result || []); r.onerror = () => fail(r.error);
    });
    fileKeys.clear(); keys.forEach(k => fileKeys.add(String(k))); db.close();
  } catch {}
}

/* ===== HELPER BASE64 <-> ARRAYBUFFER ===== */
export function bufToBase64(buf) {
  const bytes = new Uint8Array(buf); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export function base64ToBuf(b64) {
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

/* ===== MODE PREVIEW (DATA FIKTIF — TANPA DATA ASLI DI REPO GITHUB) ===== */
const norm = v => String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
function makeSeedPreview() {
  const mkL = (id, kodeLok, npsn, nama, kep, nip, kom, pagu, statusSek = 'Negeri') => ({
    id, npsn, kode_lokasi: kodeLok, nama, alamat: 'Jl. Pendidikan No. 1', desa: 'Desa Contoh',
    kecamatan: KECAMATAN_DEFAULT, kabupaten: KABUPATEN_DEFAULT, provinsi: PROVINSI_DEFAULT,
    kepala: kep, nip_kepala: nip, komite: kom, tim: `${kep} - Penanggung Jawab\nOperator Sekolah - Sekretaris`,
    pagu_bos: pagu, status_sekolah: statusSek, logo: '',
    dok: {
      pemda: `Pemerintah Kabupaten ${KABUPATEN_DEFAULT}`, dinas: `Dinas Pendidikan Kabupaten ${KABUPATEN_DEFAULT}`,
      tempat: KECAMATAN_DEFAULT, tgl_pengesahan: '2026-12-20',
      visi: `Terwujudnya murid ${nama} yang berakhlak mulia, bernalar kritis, dan berprestasi.`,
      misi: 'Melaksanakan pembelajaran bermutu berbasis kebutuhan murid.\nMembangun budaya literasi, numerasi, dan karakter.\nMenciptakan iklim sekolah yang aman, inklusif, dan kebinekaan.',
      tujuan: 'Meningkatkan capaian literasi dan numerasi murid.\nMemperkuat kualitas pembelajaran dan refleksi guru.',
      target_tujuan: 'Skor literasi dan numerasi bertahan pada kategori Baik dan meningkat tiap tahun.'
    }
  });
  const l1 = mkL('lem_demo_1', '00.00.00.01', '90000001', 'SDN Contoh 01', 'Kepala Contoh 01, S.Pd', '197001011995011001', 'Ketua Komite 01', 144000000);
  const l2 = mkL('lem_demo_2', '00.00.00.02', '90000002', 'SDN Contoh 02', 'Kepala Contoh 02, S.Pd', '197502022000022002', 'Ketua Komite 02', 120000000);
  const l3 = mkL('lem_demo_3', '00.00.00.03', '', 'SDN Contoh 03', 'Kepala Contoh 03, S.Pd', '198003032005031003', 'Ketua Komite 03', 96000000);
  const l4 = mkL('lem_demo_4', '00.00.00.04', '90000004', 'SDN Contoh 04', '', '', '', 108000000);
  const l5 = mkL('lem_demo_5', '00.00.00.05', '', 'SDN Contoh 05', '', '', '', 84000000);

  const r1 = { id: 'rap_d1', lembaga_id: l1.id, tahun: 2026, nama_file: 'Rapor-Contoh-01-2026.xlsx', drive_file_id: '', data_file_id: 'json_d1' };
  const r2 = { id: 'rap_d2', lembaga_id: l2.id, tahun: 2026, nama_file: 'Rapor-Contoh-02-2026.xlsx', drive_file_id: '', data_file_id: 'json_d2' };
  const mkInd = (rid, lid) => [
    ['A.1', 'Kemampuan Literasi', 'Baik (91,67% murid mencapai minimum)', '91,67%', '100%', 'Turun 8,33'],
    ['A.1.1', 'Kompetensi Membaca Teks Informasi', 'Sedang', '67,37', '77,98', 'Turun 10,61'],
    ['A.2', 'Kemampuan Numerasi', 'Baik (91,67% murid mencapai minimum)', '91,67%', '96,67%', 'Turun 5,00'],
    ['A.2.3', 'Kompetensi pada Domain Geometri', 'Sedang', '56,26', '68,71', 'Turun 12,45'],
    ['A.3', 'Karakter', 'Baik', '69,64', '73,13', 'Turun 3,49'],
    ['D.1', 'Kualitas Pembelajaran', 'Baik', '68,14', '80,94', 'Turun 12,80'],
    ['D.1.1', 'Manajemen Kelas', 'Sedang', '62,09', '78,55', 'Turun 16,46'],
    ['D.1.6', 'Pelaksanaan Asesmen Holistik', 'Baik', '57,82', 'Tidak Tersedia', 'Tidak berubah'],
    ['D.4', 'Iklim Keamanan Satuan Pendidikan', 'Baik', '75,48', '87,33', 'Turun 11,85'],
    ['D.8', 'Iklim Kebinekaan', 'Baik', '82,91', '81,92', 'Naik 0,99'],
    ['E.2', 'Pemanfaatan Sumber Daya', 'Baik', '81,03', '12,39', 'Naik 68,64']
  ].map((x, i) => ({ id: `${rid}_i${i}`, rapor_id: rid, lembaga_id: lid, urut: i, kode: x[0], nama: x[1], capaian: x[2], skor: x[3], skor_lalu: x[4], perubahan: x[5] }));
  const mkRek = (rid, lid) => [
    ['D.1 Kualitas Pembelajaran', 'Baik', '68,14', 'D.1 Kualitas pembelajaran', 'D.1.6 Pelaksanaan Asesmen Holistik', 'Peningkatan kompetensi pendidik merancang asesmen holistik', '1. Pelatihan dan refleksi guru terkait asesmen holistik.', '- Peningkatan Kompetensi Guru untuk asesmen, umpan balik dan pelaporan', true],
    ['A.1 Kemampuan Literasi', 'Baik (91,67%)', '91,67%', 'A.1 Kemampuan literasi', 'A.1.1 Kompetensi Membaca Teks Informasi', 'Penguatan pembelajaran membaca teks informasi', '1. Diskusi kelompok belajar guru tentang literasi.', '- Peningkatan kompetensi pendidik untuk memperkuat literasi', true],
    ['A.2 Kemampuan Numerasi', 'Baik (91,67%)', '91,67%', 'A.2 Kemampuan numerasi', 'A.2.3 Domain Geometri', 'Penguatan numerasi kontekstual pada domain geometri', '1. Workshop media ajar geometri berbasis benda konkret.', '- Penyediaan atau pembuatan media pembelajaran', true]
  ].map((x, i) => ({ id: `${rid}_r${i}`, rapor_id: rid, lembaga_id: lid, urut: i, identifikasi: x[0], capaian: x[1], skor: x[2], akar_utama: x[3], akar: x[4], kegiatan: x[5], inspirasi: x[6], kegiatan_arkas: x[7], prioritas: x[8] }));

  return {
    users: [
      { id: 'u_admin', username: 'admin', nama: 'Admin Kec. Ambulu', role: 'admin', lembaga_id: '', password: 'admin', aktif: true, wajib_ganti_pw: false },
      { id: 'u_d1', username: '00.00.00.01', nama: 'SDN Contoh 01', role: 'lembaga', lembaga_id: l1.id, password: 'demo', aktif: true, wajib_ganti_pw: false },
      { id: 'u_d2', username: '00.00.00.02', nama: 'SDN Contoh 02', role: 'lembaga', lembaga_id: l2.id, password: 'demo', aktif: true, wajib_ganti_pw: false },
      { id: 'u_d3', username: '00.00.00.03', nama: 'SDN Contoh 03', role: 'lembaga', lembaga_id: l3.id, password: 'demo', aktif: true, wajib_ganti_pw: true },
      { id: 'u_d4', username: '00.00.00.04', nama: 'SDN Contoh 04', role: 'lembaga', lembaga_id: l4.id, password: 'demo', aktif: true, wajib_ganti_pw: true },
      { id: 'u_d5', username: '00.00.00.05', nama: 'SDN Contoh 05', role: 'lembaga', lembaga_id: l5.id, password: 'demo', aktif: true, wajib_ganti_pw: true }
    ],
    sekolah: [l1, l2, l3, l4, l5],
    rapor: [r1, r2],
    indikator: [...mkInd(r1.id, l1.id), ...mkInd(r2.id, l2.id)],
    rekomendasi: [...mkRek(r1.id, l1.id), ...mkRek(r2.id, l2.id)],
    benahi: [
      { id: 'b1', lembaga_id: l1.id, awal: 2027, urut: 0, identifikasi: 'D.1 Kualitas Pembelajaran', capaian: 'Baik', skor: '68,14', akar: 'D.1.6 Pelaksanaan Asesmen Holistik (57,82)', program: 'Peningkatan kompetensi asesmen holistik guru', kegiatan: 'Pelatihan dan refleksi asesmen di kombel', th: '1111' },
      { id: 'b2', lembaga_id: l1.id, awal: 2027, urut: 1, identifikasi: 'A.2 Kemampuan Numerasi', capaian: 'Baik (91,67%)', skor: '91,67%', akar: 'A.2.3 Domain Geometri (56,26)', program: 'Penguatan numerasi domain geometri', kegiatan: 'Pembuatan alat peraga & pembelajaran kontekstual', th: '1100' }
    ],
    rkjm: [
      { id: 'rkjm1', lembaga_id: l1.id, awal: 2027, indikator: 'D.1 Kualitas Pembelajaran', program: 'Penguatan Kualitas Pembelajaran melalui asesmen holistik', baseline: 68.14, target1: 71.14, target2: 74.14, target3: 77.14, target4: 80.14 }
    ],
    rkt: [
      { id: 'rkt1', lembaga_id: l1.id, tahun: 2027, urut: 0, rekomendasi_id: 'rap_d1_r0', jenis: 'Benahi', snp: 'Standar Penilaian', identifikasi: 'D.1 Kualitas Pembelajaran', akar: 'D.1.6 Pelaksanaan Asesmen Holistik', kegiatan: 'Peningkatan kompetensi asesmen holistik guru', inspirasi: 'Pelatihan di kombel', implementasi: 'Workshop penyusunan rubrik asesmen formatif & diagnostik', indikator_hasil: '100% guru menerapkan asesmen formatif', jadwal_bulan: '010000100000', sasaran: 'Seluruh guru', pic: 'Koordinator Kurikulum', waktu: 'Feb, Jul', sumber_daya: 'BOS Reguler', berbiaya: 'Ya', kegiatan_arkas: '- Peningkatan Kompetensi Guru untuk asesmen, umpan balik dan pelaporan' },
      { id: 'rkt2', lembaga_id: l1.id, tahun: 2027, urut: 1, rekomendasi_id: 'rap_d1_r2', jenis: 'Benahi', snp: 'Standar Proses', identifikasi: 'A.2 Kemampuan Numerasi', akar: 'A.2.3 Domain Geometri', kegiatan: 'Penguatan numerasi kontekstual domain geometri', inspirasi: 'Alat peraga konkret', implementasi: 'Pengadaan & pemanfaatan alat peraga bangun ruang', indikator_hasil: 'Skor domain geometri naik +4 poin', jadwal_bulan: '001100001100', sasaran: 'Murid kelas 1–6', pic: 'Tim Numerasi', waktu: 'Mar, Apr, Sep, Okt', sumber_daya: 'BOS Reguler', berbiaya: 'Ya', kegiatan_arkas: '- Penyediaan atau pembuatan media pembelajaran' },
      { id: 'rkt3', lembaga_id: l1.id, tahun: 2027, urut: 2, rekomendasi_id: null, jenis: 'Rutin', snp: 'Standar Pengelolaan', identifikasi: 'Kegiatan Rutin / Operasional', akar: 'Layanan operasional berkelanjutan', kegiatan: 'Pelaksanaan SPMB/PPDB dan MPLS ramah anak', inspirasi: 'Penerimaan murid baru', implementasi: 'Pendaftaran dan pengenalan lingkungan sekolah bebas perundungan', indikator_hasil: '100% calon murid terlayani', jadwal_bulan: '000001100000', sasaran: 'Calon murid baru', pic: 'Panitia SPMB', waktu: 'Jun, Jul', sumber_daya: 'BOS Reguler', berbiaya: 'Ya', kegiatan_arkas: 'Pelaksanaan kegiatan orientasi murid baru' },
      { id: 'rkt4', lembaga_id: l1.id, tahun: 2027, urut: 3, rekomendasi_id: 'rap_d1_r1', jenis: 'Benahi', snp: 'Standar Isi', identifikasi: 'A.1 Kemampuan Literasi', akar: 'A.1.1 Membaca Teks Informasi', kegiatan: 'Pembiasaan literasi 15 menit teks informasi', inspirasi: 'Pojok baca kelas', implementasi: 'Jadwal membaca terstruktur setiap Selasa–Kamis', indikator_hasil: '85% murid aktif mengisi jurnal literasi', jadwal_bulan: '111111111111', sasaran: 'Seluruh murid', pic: 'Tim Literasi', waktu: 'Jan–Des', sumber_daya: 'Dukungan sekolah', berbiaya: 'Tidak', kegiatan_arkas: '' }
    ],
    arkas: [
      { id: 'ark1', lembaga_id: l1.id, rkt_id: 'rkt1', kegiatan_arkas: 'Peningkatan Kompetensi Guru untuk asesmen', uraian: '[SHSR] Honorarium Narasumber/Pembahas - Dari Dalam SKPD', bulan: 'Februari', jumlah: 2, satuan: 'Orang / Jam', harga: 250000, total: 500000, sumber_dana: 'BOS Reguler', id_barang: '8.1.02.02.01.0003.00012-4-510202010003', kode_rekening: '5.1.02.02.01.0003', jenis_belanja: 'Barang Jasa' },
      { id: 'ark2', lembaga_id: l1.id, rkt_id: 'rkt2', kegiatan_arkas: 'Penyediaan media pembelajaran', uraian: 'Buku Matematika-Bersumber Dana BOSP', bulan: 'Maret', jumlah: 10, satuan: 'Eksemplar', harga: 210000, total: 2100000, sumber_dana: 'BOS Reguler', id_barang: '1.3.05.01.01.0001.00032-1-510201040710', kode_rekening: '5.1.02.01.04.0710', jenis_belanja: 'Barang Jasa' }
    ],
    verifikasi_log: [
      { id: 'vl1', lembaga_id: l1.id, tahun: 2027, status: 'Diajukan', catatan: 'RKT & ARKAS telah dilengkapi, mohon arahan verifikasi.', reviewer_nama: 'SDN Contoh 01', created_at: '2026-12-21T09:15:00Z' },
      { id: 'vl2', lembaga_id: l2.id, tahun: 2027, status: 'Disetujui', catatan: 'RKT & pemetaan 8 SNP sudah sangat baik.', reviewer_nama: 'Admin Kec. Ambulu', created_at: '2026-12-23T08:05:00Z' }
    ]
  };
}

function pLoad() { try { const r = localStorage.getItem(PREVIEW_KEY); if (r) return JSON.parse(r); } catch {} const s = makeSeedPreview(); localStorage.setItem(PREVIEW_KEY, JSON.stringify(s)); return s; }
function pSave(st) { localStorage.setItem(PREVIEW_KEY, JSON.stringify(st)); }

function buildPreviewData(st, lid) {
  return {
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
}
function buildPreviewMonitoring(st) {
  return st.sekolah.map(l => {
    const rap = st.rapor.filter(r => r.lembaga_id === l.id).sort((a, b) => b.tahun - a.tahun)[0];
    const ind = rap ? st.indikator.filter(i => i.rapor_id === rap.id) : [];
    const gs = k => ind.find(i => i.kode === k)?.skor || '-';
    const rkts = st.rkt.filter(r => r.lembaga_id === l.id);
    const tot = st.arkas.filter(a => a.lembaga_id === l.id && rkts.some(r => r.id === a.rkt_id)).reduce((s, a) => s + Number(a.total || 0), 0);
    const v = st.verifikasi_log.filter(x => x.lembaga_id === l.id).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
    return { id: l.id, npsn: l.npsn || '', kode_lokasi: l.kode_lokasi || '', nama: l.nama, kepala: l.kepala || '', rapor_tahun: rap?.tahun || '', literasi: gs('A.1'), numerasi: gs('A.2'), karakter: gs('A.3'), jml_rkt: rkts.length, jml_benahi: rkts.filter(r => (r.jenis || 'Benahi') === 'Benahi').length, jml_rutin: rkts.filter(r => r.jenis === 'Rutin').length, total_arkas: tot, pagu_bos: Number(l.pagu_bos || 0), status_sekolah: l.status_sekolah || '', status: v?.status || 'Draft', catatan: v?.catatan || '', updated_at: v?.created_at || '' };
  });
}

function previewHandle(action, payload = {}) {
  const st = pLoad(), tok = getToken();
  const curUser = tok.startsWith('preview:') ? st.users.find(u => u.id === tok.slice(8)) : null;

  if (action === 'login') {
    const ident = norm(payload.username);
    let u = st.users.find(x => norm(x.username) === ident);
    if (!u) {
      const l = st.sekolah.find(s => (s.kode_lokasi && norm(s.kode_lokasi) === ident) || (s.npsn && norm(s.npsn) === ident) || norm(s.nama) === ident);
      if (l) u = st.users.find(x => x.lembaga_id === l.id);
    }
    if (!u || !u.aktif || u.password !== payload.password) throw new Error('Identitas atau kode akses salah (Preview: admin/admin atau SDN Contoh 01/demo)');
    setToken('preview:' + u.id);
    const out = { token: 'preview:' + u.id, user: { id: u.id, username: u.username, nama: u.nama, role: u.role, lembaga_id: u.lembaga_id, wajib_ganti_pw: !!u.wajib_ganti_pw } };
    if (u.role === 'admin') out.monitoring = buildPreviewMonitoring(st);
    else if (u.lembaga_id) out.data = buildPreviewData(st, u.lembaga_id);
    return out;
  }
  if (action === 'logout') { setToken(''); return { ok: true }; }
  if (!curUser) throw new Error('Sesi berakhir. Silakan login kembali.');

  const lid = curUser.role === 'admin' ? (payload.lembaga_id || '') : curUser.lembaga_id;
  if (action === 'me') {
    const out = { user: { id: curUser.id, username: curUser.username, nama: curUser.nama, role: curUser.role, lembaga_id: curUser.lembaga_id, wajib_ganti_pw: !!curUser.wajib_ganti_pw } };
    if (payload.with_data) {
      if (curUser.role === 'admin') out.monitoring = buildPreviewMonitoring(st);
      else if (curUser.lembaga_id) out.data = buildPreviewData(st, curUser.lembaga_id);
    }
    return out;
  }
  if (action === 'change_password') {
    if (curUser.password !== payload.old_password) throw new Error('Password lama tidak cocok');
    curUser.password = payload.new_password; curUser.wajib_ganti_pw = false; pSave(st); return { ok: true };
  }
  if (action === 'load_data') {
    if (!lid) throw new Error('Lembaga belum dipilih');
    return { data: buildPreviewData(st, lid) };
  }
  if (action === 'save_rapor_bundle') {
    const rap = { ...payload.rapor, lembaga_id: lid, data_file_id: 'json_' + payload.rapor.id };
    const rep = new Set(payload.replace_ids || []);
    st.rapor = st.rapor.filter(r => !(r.lembaga_id === lid && rep.has(r.id)));
    st.indikator = st.indikator.filter(r => !(r.lembaga_id === lid && rep.has(r.rapor_id)));
    st.rekomendasi = st.rekomendasi.filter(r => !(r.lembaga_id === lid && rep.has(r.rapor_id)));
    st.rapor.push(rap);
    (payload.indikator || []).forEach(i => st.indikator.push({ ...i, lembaga_id: lid, rapor_id: rap.id }));
    (payload.rekomendasi || []).forEach(x => st.rekomendasi.push({ ...x, lembaga_id: lid, rapor_id: rap.id }));
    pSave(st); return { ok: true, rapor: rap };
  }
  if (action === 'save_rows') {
    const t = payload.table; if (!TABLES.includes(t)) throw new Error('Tabel tidak valid');
    (payload.rows || []).forEach(r => {
      const rec = { ...r }; if (t !== 'sekolah') rec.lembaga_id = lid; else rec.id = lid;
      const idx = st[t].findIndex(x => x.id === rec.id);
      if (idx < 0) st[t].push(rec); else st[t][idx] = rec;
    });
    pSave(st); return { ok: true };
  }
  if (action === 'delete_rows') {
    const t = payload.table, ids = new Set(payload.ids || []);
    st[t] = st[t].filter(r => !(ids.has(r.id) && (t === 'sekolah' ? r.id === lid : r.lembaga_id === lid)));
    if (t === 'rapor') { st.indikator = st.indikator.filter(r => !ids.has(r.rapor_id)); st.rekomendasi = st.rekomendasi.filter(r => !ids.has(r.rapor_id)); }
    if (t === 'rkt') st.arkas = st.arkas.filter(r => !ids.has(r.rkt_id));
    pSave(st); return { ok: true };
  }
  if (action === 'batch_sync') {
    (payload.ops || []).forEach(op => {
      const t = op.table; if (!TABLES.includes(t)) return;
      if (op.type === 'delete') {
        const ids = new Set(op.ids || []);
        st[t] = st[t].filter(r => !(ids.has(r.id) && (t === 'sekolah' ? r.id === lid : r.lembaga_id === lid)));
        if (t === 'rapor') { st.indikator = st.indikator.filter(r => !ids.has(r.rapor_id)); st.rekomendasi = st.rekomendasi.filter(r => !ids.has(r.rapor_id)); }
        if (t === 'rkt') st.arkas = st.arkas.filter(r => !ids.has(r.rkt_id));
      } else {
        (op.rows || []).forEach(r => {
          const rec = { ...r }; if (t !== 'sekolah') rec.lembaga_id = lid; else rec.id = lid;
          const idx = st[t].findIndex(x => x.id === rec.id);
          if (idx < 0) st[t].push(rec); else st[t][idx] = rec;
        });
      }
    });
    pSave(st); return { ok: true, count: (payload.ops || []).length };
  }
  if (action === 'upload_rapor_file') {
    const rap = st.rapor.find(r => r.id === payload.rapor_id);
    if (rap) { rap.drive_file_id = 'preview_' + rap.id; pSave(st); }
    return idbPutFile(payload.rapor_id, base64ToBuf(payload.base64), payload.nama_file).then(() => ({ ok: true, drive_file_id: 'preview_' + payload.rapor_id }));
  }
  if (action === 'download_rapor_file') return idbGetFile(payload.rapor_id).then(r => r ? { base64: bufToBase64(r.buf), nama_file: r.nama } : { base64: '' });
  if (action === 'upload_logo') { const l = st.sekolah.find(x => x.id === lid); if (l) { l.logo = payload.data_url || ''; pSave(st); } return { ok: true, logo: payload.data_url || '' }; }
  if (action === 'submit_verifikasi') {
    const item = { id: 'vl_' + Date.now(), lembaga_id: lid, tahun: Number(payload.tahun) || 2027, status: curUser.role === 'admin' ? payload.status : 'Diajukan', catatan: payload.catatan || '', reviewer_nama: curUser.nama, created_at: new Date().toISOString() };
    st.verifikasi_log.push(item); pSave(st); return { ok: true, item };
  }
  if (action === 'import_offline_json') {
    const d = payload.data || {};
    if (d.sekolah?.[0]) { const i = st.sekolah.findIndex(x => x.id === lid); st.sekolah[i] = { ...st.sekolah[i], ...d.sekolah[0], id: lid }; }
    ['rapor','indikator','rekomendasi','benahi','rkjm','rkt','arkas'].forEach(t => { st[t] = st[t].filter(x => x.lembaga_id !== lid); (d[t] || []).forEach(r => st[t].push({ ...r, lembaga_id: lid })); });
    pSave(st); return { ok: true };
  }
  if (action === 'reset_lembaga') {
    ['rapor','indikator','rekomendasi','benahi','rkjm','rkt','arkas','verifikasi_log'].forEach(t => { st[t] = st[t].filter(x => x.lembaga_id !== lid); });
    pSave(st); return { ok: true };
  }

  if (curUser.role !== 'admin') throw new Error('Akses khusus Admin Kecamatan');
  if (action === 'admin_monitoring') return { rows: buildPreviewMonitoring(st) };
  if (action === 'admin_list_users') {
    return { users: st.users.map(u => { const l = st.sekolah.find(x => x.id === u.lembaga_id) || {}; return { id: u.id, username: u.username, nama: u.nama, role: u.role, lembaga_id: u.lembaga_id, nama_lembaga: l.nama || '', npsn: l.npsn || '', kode_lokasi: l.kode_lokasi || '', pagu_bos: Number(l.pagu_bos || 0), status_sekolah: l.status_sekolah || '', aktif: u.aktif, wajib_ganti_pw: !!u.wajib_ganti_pw }; }) };
  }
  if (action === 'admin_save_user') {
    const u = payload.user || {};
    if (u.id) {
      const idx = st.users.findIndex(x => x.id === u.id); if (idx < 0) throw new Error('Akun tidak ditemukan');
      st.users[idx].nama = u.nama || st.users[idx].nama; st.users[idx].aktif = u.aktif !== false;
      if (u.password) { st.users[idx].password = u.password; st.users[idx].wajib_ganti_pw = !!u.force_change; }
      const l = st.sekolah.find(x => x.id === st.users[idx].lembaga_id);
      if (l) { if (u.nama_lembaga) l.nama = u.nama_lembaga; if (u.npsn !== undefined) l.npsn = u.npsn; }
    } else {
      const un = String(u.username || '').trim(); if (!un || st.users.some(x => norm(x.username) === norm(un))) throw new Error('Username kosong atau sudah ada');
      const role = u.role === 'admin' ? 'admin' : 'lembaga', newLid = role === 'lembaga' ? 'lem_' + un.replace(/\W/g, '') : '';
      if (role === 'lembaga') st.sekolah.push({ id: newLid, npsn: u.npsn || un, kode_lokasi: '', nama: u.nama_lembaga || un, alamat: '', desa: '', kecamatan: KECAMATAN_DEFAULT, kabupaten: KABUPATEN_DEFAULT, provinsi: PROVINSI_DEFAULT, kepala: '', nip_kepala: '', komite: '', tim: '', pagu_bos: 0, logo: '', dok: {} });
      st.users.push({ id: 'u_' + Date.now().toString(36), username: un, nama: u.nama || un, role, lembaga_id: newLid, password: u.password || un, aktif: true, wajib_ganti_pw: true });
    }
    pSave(st); return { ok: true };
  }
  if (action === 'admin_bulk_users') {
    let added = 0, skipped = 0;
    (payload.items || []).forEach((it, i) => {
      const k = String(it.npsn || it.kode_lokasi || '').trim(); if (!k || st.users.some(x => norm(x.username) === norm(k))) { skipped++; return; }
      const newLid = 'lem_' + k.replace(/\W/g, '') + '_' + i;
      st.sekolah.push({ id: newLid, npsn: it.npsn || '', kode_lokasi: it.kode_lokasi || '', nama: it.nama || k, alamat: '', desa: '', kecamatan: KECAMATAN_DEFAULT, kabupaten: KABUPATEN_DEFAULT, provinsi: PROVINSI_DEFAULT, kepala: '', nip_kepala: '', komite: '', tim: '', pagu_bos: 0, logo: '', dok: {} });
      st.users.push({ id: 'u_' + Date.now().toString(36) + i, username: k, nama: it.nama || k, role: 'lembaga', lembaga_id: newLid, password: it.password || k, aktif: true, wajib_ganti_pw: true });
      added++;
    });
    pSave(st); return { ok: true, added, skipped };
  }
  if (action === 'admin_bulk_npsn') {
    let updated = 0, not_found = 0;
    (payload.items || []).forEach(it => {
      const key = norm(it.match), npsn = String(it.npsn || '').trim();
      const l = st.sekolah.find(x => norm(x.nama) === key || norm(x.kode_lokasi) === key);
      if (!l) { not_found++; return; }
      l.npsn = npsn;
      if (payload.reset_password) { const u = st.users.find(x => x.lembaga_id === l.id); if (u) { u.password = npsn; u.wajib_ganti_pw = true; } }
      updated++;
    });
    pSave(st); return { ok: true, updated, not_found };
  }
  if (action === 'admin_bulk_pagu') {
    const clean = s => norm(String(s || '').replace(/UNIT PELAKSANA TEKNIS DAERAH \(UPTD\) SATUAN PENDIDIKAN\s*/gi, ''));
    let updated = 0, added = 0, not_found = 0;
    const createMissing = payload.create_missing !== false;
    (payload.items || []).forEach((it, i) => {
      const npsn = String(it.npsn || '').trim(), namaRaw = String(it.nama || '').replace(/UNIT PELAKSANA TEKNIS DAERAH \(UPTD\) SATUAN PENDIDIKAN\s*/gi, '').trim(), pagu = Number(it.pagu) || 0, stSek = String(it.status_sekolah || it.status || '').trim();
      if (!npsn && !namaRaw) return;
      const l = st.sekolah.find(x => (npsn && (norm(x.npsn) === norm(npsn) || norm(x.kode_lokasi) === norm(npsn))) || (namaRaw && clean(x.nama) === clean(namaRaw)));
      if (l) {
        if (npsn && !l.npsn) l.npsn = npsn;
        l.pagu_bos = pagu;
        if (stSek) l.status_sekolah = stSek;
        updated++;
      } else if (createMissing) {
        const key = npsn || namaRaw;
        const newLid = 'lem_' + key.replace(/\W/g, '') + '_' + i;
        st.sekolah.push({ id: newLid, npsn, kode_lokasi: '', nama: namaRaw || key, alamat: '', desa: '', kecamatan: KECAMATAN_DEFAULT, kabupaten: KABUPATEN_DEFAULT, provinsi: PROVINSI_DEFAULT, kepala: '', nip_kepala: '', komite: '', tim: '', pagu_bos: pagu, status_sekolah: stSek, logo: '', dok: {} });
        if (!st.users.some(u => norm(u.username) === norm(key))) {
          st.users.push({ id: 'u_' + Date.now().toString(36) + i, username: key, nama: namaRaw || key, role: 'lembaga', lembaga_id: newLid, password: npsn || key, aktif: true, wajib_ganti_pw: true });
        }
        added++;
      } else { not_found++; }
    });
    pSave(st); return { ok: true, updated, added, not_found };
  }
  if (action === 'admin_delete_user') { st.users = st.users.filter(u => u.id !== payload.user_id); pSave(st); return { ok: true }; }
  throw new Error('Aksi tidak dikenali: ' + action);
}

/* ===== API UTAMA + PRE-WARM & RETRY OTOMATIS (ANTI-TABRAKAN 48 LEMBAGA) ===== */
const sleep = ms => new Promise(r => setTimeout(r, ms));
let lastWarmAt = 0;
export function warmUp() {
  if (IS_PREVIEW || !GAS_URL || GAS_URL.includes('URL_DEPLOY_GAS')) return;
  if (Date.now() - lastWarmAt < 180000) return;
  lastWarmAt = Date.now();
  fetch(GAS_URL, { method: 'GET', redirect: 'follow', cache: 'no-store' }).catch(() => {});
}
export async function api(action, payload = {}, retries = 2) {
  if (IS_PREVIEW) return previewHandle(action, payload);
  if (!GAS_URL || GAS_URL.includes('URL_DEPLOY_GAS')) throw new Error('GAS_URL belum diatur di js/config.js');
  const body = JSON.stringify({ action, token: getToken(), ...payload });
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', body });
      const text = await res.text();
      let json;
      try { json = JSON.parse(text); }
      catch { throw new Error('Respon server tidak valid. Pastikan Web App GAS di-deploy sebagai "Anyone".'); }
      if (!json.ok) {
        if (json.code === 'UNAUTHORIZED') { setToken(''); throw new Error(json.error || 'Sesi berakhir'); }
        if (/sibuk|lock/i.test(json.error || '') && attempt < retries) { await sleep(600 * (attempt + 1)); continue; }
        throw new Error(json.error || 'Terjadi kesalahan pada server');
      }
      if (action === 'login' && json.token) setToken(json.token);
      if (action === 'logout') setToken('');
      return json;
    } catch (e) {
      if (attempt < retries && /Failed to fetch|NetworkError|sibuk/i.test(e.message || '')) { await sleep(600 * (attempt + 1)); continue; }
      throw e;
    }
  }
}
