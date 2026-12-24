/* ===== PENYUSUN & PAGINASI DOKUMEN PBD A4 (DENGAN RKT UPGRADE) ===== */
import { TEKS, BULAN, BULAN_PENDEK, SNP_LIST, SNP_SHORT } from './config.js';

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
export const rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
export const fmt = n => n == null || n === '' ? '-' : Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });
export const ta = y => `${y - 1}/${y}`;
export const num = v => { const m = String(v ?? '').match(/^-?[\d.]*\d(,\d+)?/); return m ? parseFloat(m[0].replace(/\./g, '').replace(',', '.')) : null; };
export const tgl = v => v ? new Date(v + 'T00:00:00').toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' }) : '....................';
export const baris = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
export const kode = s => String(s || '').split(' ')[0];
export const short = c => String(c || '').split(' (')[0].replace('Capaian Tidak Tersedia', 'Tidak tersedia');
export const validLogo = v => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(v || '') ? v : '';
export const delta = i => /Naik/i.test(i.perubahan) ? num(String(i.perubahan).replace(/\D*/, '')) : /Turun/i.test(i.perubahan) ? -num(String(i.perubahan).replace(/\D*/, '')) : null;

export function jadwalText(mask) {
  const s = String(mask || '').padEnd(12, '0');
  const idx = [...s].map((c, i) => c === '1' ? i : -1).filter(i => i >= 0);
  if (!idx.length) return '';
  if (idx.length === 12) return 'Jan–Des';
  return idx.map(i => BULAN_PENDEK[i]).join(', ');
}
export function guessJadwalMask(waktuText) {
  const w = String(waktuText || '').toLowerCase();
  if (!w) return '000000000000';
  if (/jan.*des|setiap bulan|rutin|1 tahun/.test(w)) return '111111111111';
  const bits = Array(12).fill('0');
  BULAN_PENDEK.forEach((b, i) => { if (w.includes(b.toLowerCase())) bits[i] = '1'; });
  BULAN.forEach((b, i) => { if (w.includes(b.toLowerCase())) bits[i] = '1'; });
  return bits.join('');
}

export function susunDokumen(ctx) {
  const { sekolah, dok, rapor, tahunRKT, inds, level1, benahis, rkjmRows, rkts, arkasRows, verifLatest, verifLogs } = ctx;
  const s = sekolah, dk = dok || {}, T = TEKS, TA = ta(tahunRKT);
  const yrs = [0, 1, 2, 3].map(n => ta(tahunRKT + n));
  const periode = `${yrs[0]} – ${yrs[3]}`;
  const pv = k => (['nama','npsn','alamat','kepala','nip_kepala','komite','tim','pagu_bos'].includes(k) ? s[k] : dk[k]) ?? '';
  const kosong = v => esc(v) || '....................................';
  const logoImg = () => validLogo(s.logo) ? `<img class="logo" alt="Logo sekolah" src="${s.logo}">` : '';
  const isi = t => esc(t.replace(/\{periode\}/g, periode).replace(/\{ta\}/g, TA).replace(/\{tahun\}/g, rapor?.tahun || '').replace(/\{sekolah\}/g, s.nama || '....................').replace(/\{kabupaten\}/g, 'Kabupaten ' + (dk.kabupaten || 'Jember')));
  const teks = list => list.map(([k, t]) => ({ h: k === 'h' ? `<h4>${isi(t)}</h4>` : k === 'li' ? `<p class="li">${isi(t)}</p>` : k === 'n' ? `<p class="n">${isi(t)}</p>` : `<p>${isi(t)}</p>`, hd: k === 'h' || k === 'n' }));
  const H = (html, hd = false) => ({ h: html, hd });
  const nomor = list => list.map((t, i) => H(`<p class="no"><span>${i + 1}.</span>${esc(t)}</p>`));
  const C = (v, o = {}) => ({ v, ...o });
  const e = v => C(esc(v));
  const sec = [], add = (blocks, o = {}) => sec.push({ blocks, ...o });
  const judul = (t, toc, lvl = 0) => ({ h: `<h${lvl ? 3 : 2}>${t}</h${lvl ? 3 : 2}>`, hd: true, toc, lvl });
  const ttd = (kiri, kanan) => H(`<div class="ttd"><div>${kiri}</div><div>${kanan}</div></div>`);
  const orang = (jab, nama, nip) => `${jab}<br><br><br><br><b><u>${kosong(nama)}</u></b>${nip !== undefined ? '<br>NIP. ' + (esc(nip) || '........................') : ''}`;
  const T2 = (head, rows, cols, cls = '') => ({ table: { head, rows, cols, cls } });
  const th = (...h) => `<tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>`;

  const arkasByRkt = id => arkasRows.filter(a => a.rkt_id === id);
  const sumArkas = id => arkasByRkt(id).reduce((t, a) => t + Number(a.total || 0), 0);
  const totalAllArkas = arkasRows.reduce((t, a) => t + Number(a.total || 0), 0);

  // Hitung grup RKT (Benahi vs Rutin)
  const rktBenahi = rkts.filter(r => (r.jenis || 'Benahi') === 'Benahi');
  const rktRutin = rkts.filter(r => r.jenis === 'Rutin');
  const nYa = rkts.filter(r => r.berbiaya === 'Ya').length;
  const nTeranggar = rkts.filter(r => r.berbiaya === 'Ya' && sumArkas(r.id) > 0).length;

  // COVER
  add([H(`<div class="cover"><h1>DOKUMEN<br>PERENCANAAN BERBASIS DATA</h1><h2>RKJM • RKT • RKAS<br>RAPOR PENDIDIKAN TAHUN ${rapor?.tahun || ''}</h2><div class="clogo">${logoImg()}</div><h2>${esc(s.nama).toUpperCase()}</h2><p>NPSN ${esc(s.npsn)}</p><p>TAHUN AJARAN ${periode}</p><div class="cfoot">${kosong(pv('pemda')).toUpperCase()}<br>${kosong(pv('dinas')).toUpperCase()}<br>${esc([pv('alamat'), pv('desa'), pv('kecamatan')].filter(Boolean).join(', '))}<br>${tahunRKT - 1}</div></div>`)], { nonum: true, toc: 'Halaman Judul' });

  // PENGESAHAN
  add([
    judul('LEMBAR PENGESAHAN', 'Lembar Pengesahan'),
    H(`<div class="c"><p>Berdasarkan Rapat Dewan Pendidik dan Tenaga Kependidikan beserta Komite Sekolah ${esc(s.nama)}</p><p>Dokumen Perencanaan Berbasis Data (RKJM, RKT, dan RKAS)</p><p><b>${esc(s.nama)}</b></p><p>dinyatakan sah untuk digunakan sebagai pedoman penyelenggaraan sekolah Tahun Ajaran ${yrs[0]} s.d. ${yrs[3]}.</p><p><br>Menyetujui</p></div>`),
    H(`<div class="kanan"><p>Disahkan di : ${kosong(pv('tempat'))}<br>Pada tanggal : ${tgl(pv('tgl_pengesahan'))}</p></div>`),
    ttd(orang('Ketua Komite Sekolah', s.komite), orang('Kepala ' + esc(s.nama), s.kepala, s.nip_kepala))
  ], { roman: true });

  // VERIFIKASI (sinkron otomatis dengan status verifikasi Admin Kecamatan Ambulu!)
  const vStatus = verifLatest?.status || 'Draft';
  const vCatatan = verifLatest?.catatan || '';
  add([
    judul('LEMBAR VERIFIKASI DOKUMEN PERENCANAAN BERBASIS DATA', 'Lembar Verifikasi'),
    H(`<p class="c"><b>${esc(s.nama).toUpperCase()} — TAHUN AJARAN ${periode}</b></p>`),
    H(`<p>Dokumen Perencanaan Berbasis Data Rapor Pendidikan ${esc(s.nama)} telah diperiksa oleh Admin/Pembina Kecamatan Ambulu dengan aspek verifikasi komponen Identifikasi, Refleksi, Benahi, RKJM, RKT (SNP, Indikator Keberhasilan, Jadwal 12 Bulan), dan RKAS/ARKAS.</p>`),
    T2(th('Aspek', 'Keterangan'), [
      [e('Status Verifikasi'), C(`<b>${esc(vStatus)}</b>${verifLatest?.created_at ? ` (${new Date(verifLatest.created_at).toLocaleDateString('id-ID')})` : ''}`)],
      [e('Periode Verifikasi'), e(`${tgl(pv('tgl_verif_mulai'))} s.d. ${tgl(pv('tgl_verif_selesai'))}`)],
      [e('Pemeriksa'), e(verifLatest?.reviewer_nama || pv('pengawas') || 'Admin Kecamatan Ambulu')],
      [e('Catatan Verifikasi'), e(vCatatan || (vStatus === 'Disetujui' ? 'Dokumen telah sesuai dan siap dilaksanakan.' : 'Belum ada catatan revisi.'))]
    ], [26, 74], 'besar'),
    ...(verifLogs.length > 1 ? [
      H('<h4>Riwayat Verifikasi</h4>', true),
      T2(th('Tanggal', 'Status', 'Pemeriksa', 'Catatan'), verifLogs.slice(0, 6).map(l => [e(new Date(l.created_at).toLocaleDateString('id-ID')), e(l.status), e(l.reviewer_nama), e(l.catatan || '-')]), [18, 16, 22, 44], 'kecil')
    ] : []),
    ttd('', `${kosong(pv('tempat'))}, ${tgl(pv('tgl_verif_selesai'))}<br>` + orang('Verifikator / Pengawas Pembina', pv('pengawas'), pv('nip_pengawas')))
  ], { roman: true });

  // KATA PENGANTAR
  const ucapan = baris(pv('ucapan')).length ? baris(pv('ucapan')) : [
    `Kepala ${pv('dinas') || 'Dinas Pendidikan'}`,
    `${pv('pengawas') || 'Pengawas Pembina / Admin Kecamatan Ambulu'}`,
    `${s.komite || 'Ketua Komite'} selaku Ketua Komite Sekolah, seluruh pendidik dan tenaga kependidikan, serta pihak yang berkontribusi`
  ];
  add([judul('KATA PENGANTAR', 'Kata Pengantar'), ...teks(T.pengantar), ...nomor(ucapan), ...teks(T.pengantar2), H(`<div class="kanan"><p><br>${kosong(pv('tempat'))}, ${tgl(pv('tgl_pengesahan'))}<br>Tim Penyusun</p></div>`)], { roman: true });

  // DAFTAR ISI
  add([judul('DAFTAR ISI', 'Daftar Isi'), H('<div id="toc"></div>')], { roman: true });

  // BAB I
  add([judul('BAB I<br>PENDAHULUAN', 'BAB I Pendahuluan'), judul('A. Rasional', 'Rasional', 1), ...teks(T.rasional), judul('B. Dasar Hukum', 'Dasar Hukum', 1), ...teks(T.dasar)], { restart: true });

  // BAB II
  add([
    judul('BAB II<br>IDENTIFIKASI, REFLEKSI, DAN BENAHI', 'BAB II Identifikasi, Refleksi, dan Benahi'),
    ...teks(T.bab2),
    T2(th('No', 'Identifikasi Masalah', 'Capaian', 'Skor', 'Refleksi (L2)', 'Program Benahi', 'Kegiatan Benahi'),
      benahis.map((b, i) => [e(i + 1), C(`<b>${esc(b.identifikasi)}</b>`), e(b.capaian), e(b.skor), e(b.akar), e(b.program), e(b.kegiatan)]), [4, 16, 13, 7, 18, 20, 22], 'kecil'),
    H(`<p class="ket">Keterangan: skor dan capaian bersumber dari Rapor Pendidikan ${rapor?.tahun || ''} ${esc(s.nama)}.</p>`)
  ]);

  // BAB III - VISI MISI TUJUAN & RKJM
  add([
    judul(`BAB III<br>RENCANA KERJA JANGKA MENENGAH ${periode}`, 'BAB III Rencana Kerja Jangka Menengah'),
    judul('A. Visi, Misi, dan Tujuan Sekolah', 'Visi, Misi, dan Tujuan Sekolah', 1), ...teks(T.prinsip),
    H('<h4>1. Visi Sekolah</h4>', true), ...teks(T.visiIntro), H(`<p class="visi">“${kosong(pv('visi'))}”</p>`),
    H('<h4>2. Misi Sekolah</h4>', true), ...teks(T.misiIntro), ...nomor(baris(pv('misi'))),
    H('<h4>3. Tujuan</h4>', true), ...teks(T.tujuanIntro), H('<h4>a. Tujuan Sekolah</h4>', true), ...teks(T.tujuanSekolah), ...nomor(baris(pv('tujuan'))),
    H('<h4>b. Target Capaian Tujuan (Jangka Menengah)</h4>', true), ...nomor(baris(pv('target_tujuan')))
  ]);

  const vMark = x => C(x === '1' ? '<b>v</b>' : '', { c: 1 });
  const dana = (dk.dana || []).slice(0, 4);
  add([
    judul('B. Rencana Kerja Jangka Menengah', 'Rencana Kerja Jangka Menengah', 1), ...teks(T.rkjm),
    T2(th('No', 'Masalah', 'Capaian', 'Skor', 'Akar Masalah', 'Program Benahi / RKJM', ...yrs.map(y => y.replace('/', '/<br>'))),
      benahis.map((b, i) => [e(i + 1), C(`<b>${esc(b.identifikasi)}</b>`), e(b.capaian), e(b.skor), e(b.akar), e(b.program), ...[0, 1, 2, 3].map(n => vMark((b.th || '')[n]))]), [4, 14, 11, 6, 19, 22, 6, 6, 6, 6], 'kecil'),
    H('<h4>Target Capaian Indikator Empat Tahun</h4>', true),
    T2(th('No', 'Indikator', `Baseline ${rapor?.tahun || ''}`, ...yrs.map((y, i) => `Th ${i + 1}<br>${y}`)),
      rkjmRows.map((r, i) => [e(i + 1), e(r.indikator), C(fmt(r.baseline), { c: 1 }), ...[1, 2, 3, 4].map(n => C(fmt(r['target' + n]), { c: 1 }))]), [5, 39, 12, 11, 11, 11, 11]),
    ...(dana.some(x => x.nilai) ? [H('<h4>Kerangka Pendanaan Empat Tahun</h4>', true), T2(th('Tahun Ajaran', 'Fokus Program', 'Estimasi Anggaran'), [...dana.map((x, i) => [e(yrs[i]), e(x.fokus), C(rp(x.nilai), { r: 1 })]), [C('<b>TOTAL ESTIMASI 4 TAHUN</b>', { span: 2 }), C(`<b>${rp(dana.reduce((a, x) => a + Number(x.nilai || 0), 0))}</b>`, { r: 1 })]], [16, 64, 20])] : [])
  ], { land: true });

  // BAB IV - RKT UPGRADE (RINGKASAN EKSEKUTIF + REKAP 8 SNP + TABEL BENAHI & RUTIN + MATRIKS 12 BULAN)
  const snpStats = SNP_LIST.map(st => {
    const list = rkts.filter(r => r.snp === st);
    const bList = list.filter(r => (r.jenis || 'Benahi') === 'Benahi').length;
    const rList = list.filter(r => r.jenis === 'Rutin').length;
    const ang = list.reduce((t, r) => t + sumArkas(r.id), 0);
    return { st, jml: list.length, bList, rList, ang };
  });
  const unmapped = rkts.filter(r => !r.snp || !SNP_LIST.includes(r.snp));
  const pagu = Number(s.pagu_bos || 0);

  const rktTableRows = list => list.map((r, i) => {
    const tot = sumArkas(r.id);
    const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
    const statusDana = r.berbiaya !== 'Ya' ? 'Tanpa biaya' : tot > 0 ? rp(tot) : 'Belum dirinci';
    return [
      C(`<b>${i + 1}</b>`, { c: 1 }),
      C(`${r.jenis === 'Rutin' ? 'Rutin' : 'Benahi'}<br><b>${esc(SNP_SHORT[r.snp] || r.snp || '-')}</b>`, { c: 1 }),
      C(`<b>${esc(r.identifikasi)}</b>${r.akar ? `<br>${esc(r.akar)}` : ''}`),
      e(r.kegiatan),
      e(r.implementasi || r.inspirasi || ''),
      e(r.indikator_hasil || '-'),
      e(r.pic || '-'),
      e(jadwalText(mask) || r.waktu || '-'),
      C(statusDana, { r: tot > 0 ? 1 : 0, c: tot > 0 ? 0 : 1 })
    ];
  });

  const schedRows = rkts.map((r, i) => {
    const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
    return [
      C(`<b>${i + 1}</b>`, { c: 1 }),
      e(r.jenis === 'Rutin' ? 'Rutin' : 'Benahi'),
      e(SNP_SHORT[r.snp] || '-'),
      e(r.kegiatan),
      e(r.pic || '-'),
      ...[...mask].map(b => b === '1' ? C('✓', { ck: 1 }) : C(''))
    ];
  });

  add([
    judul(`BAB IV<br>RENCANA KERJA TAHUNAN (RKT) DAN RKAS TAHUN AJARAN ${TA}`, 'BAB IV RKT dan RKAS'),
    judul(`A. Rencana Kerja Tahunan (RKT) Tahun Ajaran ${TA}`, 'Rencana Kerja Tahunan (RKT)', 1),
    ...teks(T.rkt),
    H(`<div class="sumbox">
      <div><b>${rkts.length}</b>Total Kegiatan (${rktBenahi.length} Benahi • ${rktRutin.length} Rutin)</div>
      <div><b>${nTeranggar}/${nYa}</b>Kegiatan Berbiaya Teranggarkan</div>
      <div><b>${rp(totalAllArkas)}</b>Total Anggaran Direncanakan</div>
      <div><b>${pagu ? rp(pagu - totalAllArkas) : '-'}</b>${pagu ? 'Sisa Pagu BOS' : 'Pagu BOS Belum Diisi'}</div>
    </div>`),
    H('<h4>1. Rekapitulasi RKT Berdasarkan 8 Standar Nasional Pendidikan (SNP)</h4>', true),
    T2(th('No', 'Standar Nasional Pendidikan (SNP)', 'Benahi', 'Rutin', 'Jumlah', 'Anggaran (Rp)'), [
      ...snpStats.map((x, i) => [e(i + 1), e(x.st), C(x.bList, { c: 1 }), C(x.rList, { c: 1 }), C(x.jml, { c: 1 }), C(rp(x.ang), { r: 1 })]),
      ...(unmapped.length ? [[e('-'), e('Belum dipetakan SNP'), C(unmapped.filter(r => (r.jenis || 'Benahi') === 'Benahi').length, { c: 1 }), C(unmapped.filter(r => r.jenis === 'Rutin').length, { c: 1 }), C(unmapped.length, { c: 1 }), C(rp(unmapped.reduce((t, r) => t + sumArkas(r.id), 0)), { r: 1 })]] : []),
      [C('<b>TOTAL</b>', { span: 2, r: 1 }), C(`<b>${rktBenahi.length}</b>`, { c: 1 }), C(`<b>${rktRutin.length}</b>`, { c: 1 }), C(`<b>${rkts.length}</b>`, { c: 1 }), C(`<b>${rp(totalAllArkas)}</b>`, { r: 1 })]
    ], [5, 43, 10, 10, 10, 22], 'kecil'),

    H('<h4>2. Rincian Program & Kegiatan RKT — Kegiatan Benahi (Prioritas Rapor Pendidikan)</h4>', true),
    T2(th('No', 'Jenis / SNP', 'Identifikasi & Akar Masalah', 'Kegiatan Benahi', 'Implementasi Kegiatan', 'Indikator Keberhasilan', 'PIC', 'Waktu', 'Anggaran'), rktTableRows(rktBenahi), [3, 7, 16, 15, 17, 14, 10, 8, 10], 'mini'),

    ...(rktRutin.length ? [
      H('<h4>3. Rincian Program & Kegiatan RKT — Kegiatan Rutin / Operasional Sekolah</h4>', true),
      T2(th('No', 'Jenis / SNP', 'Kategori / Kebutuhan', 'Kegiatan Rutin', 'Penjelasan Pelaksanaan', 'Indikator Keberhasilan', 'PIC', 'Waktu', 'Anggaran'), rktTableRows(rktRutin), [3, 7, 16, 15, 17, 14, 10, 8, 10], 'mini')
    ] : []),

    H(`<h4>${rktRutin.length ? '4' : '3'}. Matriks Jadwal Pelaksanaan RKT 12 Bulan (Januari–Desember)</h4>`, true),
    T2(th('No', 'Jenis', 'SNP', 'Kegiatan', 'PIC', ...BULAN_PENDEK.map(b => b.slice(0, 3))), schedRows, [4, 7, 7, 30, 16, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], 'mini'),
    H(`<p class="ket">Status verifikasi RKT saat dicetak: <b>${esc(vStatus)}</b>. Tanda “✓” menunjukkan bulan pelaksanaan kegiatan.</p>`)
  ], { land: true });

  // BAB IV.B - RKAS
  const sumber = [...new Set(arkasRows.map(a => a.sumber_dana || 'BOS Reguler'))];
  const rkas = [judul(`B. Rencana Kerja dan Anggaran Sekolah (RKAS) ${TA}`, 'Rencana Kerja dan Anggaran Sekolah', 1), ...teks(T.rkas)];
  (sumber.length ? sumber : ['BOS Reguler']).forEach((sd, idx) => {
    const list = arkasRows.filter(a => (a.sumber_dana || 'BOS Reguler') === sd).map(a => ({ a, r: rkts.find(x => x.id === a.rkt_id) || {} }));
    const total = list.reduce((t, o) => t + Number(o.a.total || 0), 0);
    rkas.push(H(`<h4>${idx + 1}. RKAS Tahun ${TA} (${esc(sd)})</h4>`, true));
    rkas.push(T2(th('No', 'SNP', 'Kegiatan RKT', 'Kode Keg.', 'Kegiatan ARKAS', 'Uraian Belanja', 'Bulan', 'Jml', 'Satuan', 'Harga Satuan', 'Total'), [
      ...list.map(({ r, a }, i) => [C(i + 1, { c: 1 }), e(SNP_SHORT[r.snp] || '-'), e(r.kegiatan || '-'), e(a.kode_kegiatan || '…'), e(a.kegiatan_arkas || ''), e(a.uraian || ''), e(a.bulan || ''), C(fmt(a.jumlah), { c: 1 }), e(a.satuan || ''), C(rp(a.harga), { r: 1 }), C(rp(a.total), { r: 1 })]),
      [C(`<b>TOTAL RKAS ${esc(sd).toUpperCase()}</b>`, { span: 10, r: 1 }), C(`<b>${rp(total)}</b>`, { r: 1 })]
    ], [4, 7, 17, 7, 15, 16, 8, 5, 6, 7, 8], 'mini'));
  });
  add(rkas, { land: true });

  // BAB V - MONEV
  const perubahanData = (lvl, min) => inds.filter(i => i.kode.split('.').length === lvl).map(i => ({ i, d: delta(i), a: num(i.skor_lalu), b: num(i.skor) })).filter(x => x.d != null && x.a != null && x.b != null && Math.abs(x.d) >= min);
  const L1 = perubahanData(2, 0), L2 = perubahanData(3, 3);
  const tDelta = l => T2(th('No', 'Indikator', (rapor?.tahun || 0) - 1, rapor?.tahun || '', 'Delta'), l.map((x, i) => [e(i + 1), e(x.i.kode + ' ' + x.i.nama), C(esc(x.i.skor_lalu), { c: 1 }), C(esc(x.i.skor), { c: 1 }), C(`<b>${x.b >= x.a ? '+' : ''}${fmt(x.b - x.a)}</b>`, { c: 1 })]), [6, 58, 12, 12, 12]);
  add([
    judul('BAB V<br>PERENCANAAN MONITORING DAN EVALUASI', 'BAB V Monitoring dan Evaluasi'),
    H('<h4>A. Monitoring dan Evaluasi Tahap 1: Realisasi Pelaksanaan RKT</h4>', true), ...teks(T.monev1),
    T2(th('No', 'Kegiatan RKT', 'Indikator Keberhasilan', 'PIC', 'Anggaran', 'Realisasi'), rkts.map((r, i) => [e(i + 1), e(r.kegiatan), e(r.indikator_hasil || '-'), e(r.pic || '-'), C(rp(sumArkas(r.id)), { r: 1 }), C('')]), [5, 29, 25, 15, 14, 12], 'kecil'),
    H('<h4>B. Monitoring dan Evaluasi Tahap 2: Pencatatan Perubahan</h4>', true), ...teks(T.monev2),
    T2(th('SEBELUM', 'SESUDAH'), [[C(`${esc(pv('sebelum')) || '(diisi sekolah: kondisi perencanaan sebelum menggunakan Rapor Pendidikan)'}<br><br>Dokumentasi / Foto:<br><br><br><br>`), C(`RKJM, RKT (${rkts.length} kegiatan: ${rktBenahi.length} benahi, ${rktRutin.length} rutin), dan RKAS (${rp(totalAllArkas)}) disusun berbasis Rapor Pendidikan ${rapor?.tahun || ''}.<br><br>Dokumentasi / Foto:<br><br><br><br>`)]], [50, 50], 'besar'),
    H('<h4>C. Monitoring dan Evaluasi Tahap 3: Evaluasi Capaian Mutu</h4>', true), tDelta(L1),
    ...(L2.length ? [H('<p>Perubahan pada subindikator (selisih ≥ 3 poin):</p>', true), tDelta(L2)] : [])
  ]);

  // BAB VI - PENUTUP
  add([
    judul('BAB VI<br>PENUTUP', 'BAB VI Penutup'), ...teks(T.penutup),
    judul('GLOSARIUM', 'Glosarium'), ...teks(T.glosarium),
    judul('DAFTAR PUSTAKA', 'Daftar Pustaka'), ...nomor(T.pustaka.map(x => x[1])),
    H(`<div class="kanan"><p><br>${kosong(pv('tempat'))}, ${tgl(pv('tgl_pengesahan'))}</p></div>`),
    ttd(orang('Ketua Komite Sekolah', s.komite), orang('Kepala Sekolah', s.kepala, s.nip_kepala))
  ]);
  return sec;
}

function tbodyHTML(rows) {
  return rows.map((r, i) => `<tr>${r.map((c, j) => {
    if (c.g && i && rows[i - 1][j]?.g === c.g) return '';
    let n = 1; if (c.g) while (rows[i + n]?.[j]?.g === c.g) n++;
    const cls = c.ck ? ' class="ck"' : c.c ? ' class="c"' : c.r ? ' class="r"' : '';
    return `<td${n > 1 ? ` rowspan="${n}"` : ''}${c.span ? ` colspan="${c.span}"` : ''}${cls}>${c.v}</td>`;
  }).join('')}</tr>`).join('');
}

export function paginate(container, sections) {
  container.innerHTML = '';
  const toc = []; let body, pageEl = null;
  const newPage = sec => {
    pageEl = document.createElement('section'); pageEl.className = 'pg' + (sec.land ? ' land' : '');
    pageEl.innerHTML = '<div class="bd"></div><div class="no"></div>'; pageEl.sec = sec; container.appendChild(pageEl); body = pageEl.firstChild;
  };
  const fits = () => { const el = body.lastElementChild; return !el || el.offsetTop + el.offsetHeight <= body.clientHeight + 1; };
  const pindah = (sec, el) => {
    const heads = []; let p = body.lastElementChild;
    while (p && p.dataset.hd) { heads.unshift(p); p = p.previousElementSibling; }
    if (!body.firstElementChild || heads[0] === body.firstElementChild) { if (el) body.appendChild(el); return; }
    newPage(sec); heads.forEach(h => { body.appendChild(h); const t = toc.find(x => x.el === h); if (t) t.page = pageEl; });
    if (el) body.appendChild(el);
  };
  sections.forEach(sec => {
    newPage(sec);
    if (sec.nonum && sec.toc) toc.push({ t: sec.toc, lvl: 0, page: pageEl });
    sec.blocks.forEach(b => {
      if (b.table) {
        const t = b.table;
        const make = () => { const el = document.createElement('table'); el.className = t.cls; el.innerHTML = `<colgroup>${t.cols.map(w => `<col style="width:${w}%">`).join('')}</colgroup><thead>${t.head}</thead><tbody></tbody>`; body.appendChild(el); return el; };
        let el = make(), chunk = [];
        if (!t.rows.length) { el.tBodies[0].innerHTML = `<tr><td colspan="${t.cols.length}" class="c">Belum ada data</td></tr>`; if (!fits()) { el.remove(); pindah(sec, el); } return; }
        t.rows.forEach(row => {
          chunk.push(row); el.tBodies[0].innerHTML = tbodyHTML(chunk);
          if (fits()) return;
          chunk.pop();
          if (chunk.length) { el.tBodies[0].innerHTML = tbodyHTML(chunk); newPage(sec); el = make(); }
          else { el.remove(); pindah(sec); el = make(); }
          chunk = [row]; el.tBodies[0].innerHTML = tbodyHTML(chunk);
        });
        return;
      }
      const el = document.createElement('div'); el.className = 'blk'; el.innerHTML = b.h; if (b.hd) el.dataset.hd = 1; body.appendChild(el);
      if (!fits()) { el.remove(); pindah(sec, el); }
      if (b.toc) toc.push({ t: b.toc, lvl: b.lvl, el, page: el.closest('.pg') });
    });
  });
  const pages = [...container.children], roman = n => ['i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii'][n - 1] || n;
  let r = 0, a = 0, arab = false;
  pages.forEach(p => { if (p.sec.restart) arab = true; const label = arab ? ++a : roman(++r); p.label = label; if (!p.sec.nonum) p.lastChild.textContent = label; });
  const box = container.querySelector('#toc');
  if (box) box.innerHTML = toc.filter(x => x.t !== 'Daftar Isi').map(x => `<p class="toc l${x.lvl || 0}"><span>${esc(x.t)}</span><i></i><span>${x.page.label}</span></p>`).join('');
  return pages.length;
}
