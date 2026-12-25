/* ===== 5 MESIN LAYOUT POWERPOINT (.PPTX) BERBEDA + MORPH & ANIMASI ===== */
import { BULAN_PENDEK, SNP_SHORT } from './config.js';
import { rp, fmt, short, guessJadwalMask } from './pbd-doc.js';

const scoreNum = v => {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  const m = /-?\d+(?:[.,]\d+)?/.exec(String(v ?? '').trim());
  if (!m) return null;
  const r = m[0];
  if (r.includes(',') && r.includes('.')) return parseFloat(r.replace(/\./g, '').replace(',', '.'));
  return parseFloat(r.replace(',', '.'));
};

const addTblCommon = (api, slideId, m) => {
  if (slideId === 'rkjm') {
    api.table('tbl-rkjm', 48, 138, 1184, 510,
      ['Indikator Prioritas', 'Baseline', ...m.yrs],
      m.rkjm.slice(0, 10).map(r => [r.indikator, { v: fmt(r.baseline), a: 'ctr' }, ...[1, 2, 3, 4].map(n => ({ v: fmt(r['target' + n]), a: 'ctr' }))]),
      [44, 12, 11, 11, 11, 11], 10.5
    ); return true;
  }
  if (slideId === 'rkt_snp') {
    api.table('tbl-snp', 48, 138, 1184, 510,
      ['Standar Nasional Pendidikan', 'Benahi', 'Rutin', 'Jumlah', 'Anggaran (Rp)'],
      [...m.snpStats.map(x => [x.st, { v: x.bList, a: 'ctr' }, { v: x.rList, a: 'ctr' }, { v: x.jml, a: 'ctr' }, { v: rp(x.ang), a: 'r' }]),
        ['TOTAL', { v: m.rktBenahi.length, a: 'ctr' }, { v: m.rktRutin.length, a: 'ctr' }, { v: m.rkts.length, a: 'ctr' }, { v: rp(m.totalArkas), a: 'r' }]],
      [46, 12, 12, 10, 20], 10.5
    ); return true;
  }
  if (slideId === 'jadwal') {
    api.table('tbl-jadwal', 48, 138, 1184, 510,
      ['Kegiatan', 'SNP', ...BULAN_PENDEK.map(b => b.slice(0, 3))],
      m.rkts.slice(0, 11).map(r => {
        const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
        return [r.kegiatan.slice(0, 48), SNP_SHORT[r.snp] || '-', ...[...mask].map(b => ({ v: b === '1' ? '✓' : '', a: 'ctr' }))];
      }),
      [34, 10, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66], 9
    ); return true;
  }
  return false;
};

/* =========================================================================
 * 1) ROYAL TECH POP: Folder Tabs + NEXT >> Pill + Dual-Series Bars
 * ========================================================================= */
function pptMagenta(api, slideId, ctx, m, idx, total, photos, T) {
  const { rect, text, photo } = api;
  const isCover = slideId === 'cover';
  // Top folder tabs (persistent Morph chrome!)
  rect('mg-t1', 36, 14, 270, 36, T.pri, { geom: 'roundRect', r: 24000, text: (m.s.nama || 'SEKOLAH').slice(0, 24), color: 'FFFFFF', sz: 10, b: 1, algn: 'ctr' });
  rect('mg-t2', 316, 14, 210, 36, T.sec, { geom: 'roundRect', r: 24000, text: 'PERENCANAAN PBD', color: 'FFFFFF', sz: 10, b: 1, algn: 'ctr' });
  rect('mg-t3', 536, 14, 150, 36, T.barTrk, { geom: 'roundRect', r: 24000, text: m.TA, color: T.ink, sz: 10, b: 1, algn: 'ctr' });
  rect('!!rail-fill', 1070, 14, 174, 36, T.sec, { geom: 'roundRect', r: 50000, text: idx === total - 1 ? 'SELESAI ✓' : `NEXT ${idx + 1}/${total} »`, color: 'FFFFFF', sz: 10.5, b: 1, algn: 'ctr' });
  // Morph hero & floating dots
  const hMap = { cover: [36, 62, 1208, 626], penutup: [36, 82, 1208, 594], chart_rapor: [36, 68, 360, 56], anggaran: [36, 68, 360, 56] };
  const h = hMap[slideId] || [36, 68, 520, 56];
  rect('!!hero-bg', h[0], h[1], h[2], h[3], T.pri, { geom: 'roundRect', r: 6500 });
  rect('!!orb-1', idx % 2 ? 960 : 720, 24, 16, 16, T.sec, { geom: 'ellipse' });
  rect('!!orb-2', idx % 2 ? 986 : 746, 24, 16, 16, T.barTrk, { geom: 'ellipse' });

  const hdr = (title, sub) => {
    text('!!slide-title', 56, 76, 480, 42, title, { color: 'FFFFFF', sz: 22, b: 1 });
    if (sub) text('slide-sub', 576, 82, 650, 32, sub, { color: T.mut, sz: 12 });
  };

  if (isCover) {
    text('mg-chv', 78, 134, 300, 32, '»»»»»', { color: T.sec, sz: 20, b: 1 });
    text('mg-h1', 78, 184, 590, 210, `LAPORAN\nPBD ${ctx.rapor?.tahun || ''}`, { color: 'FFFFFF', sz: 54, b: 1 });
    text('mg-p', 78, 420, 540, 46, `RKJM ${m.periode}  •  RKT  •  RKAS`, { color: T.subOnPri, sz: 17, b: 1 });
    rect('mg-cta', 78, 514, 290, 50, T.sec, { geom: 'roundRect', r: 50000, text: 'MULAI PRESENTASI »', color: 'FFFFFF', sz: 13, b: 1, algn: 'ctr' });
    rect('mg-cov-card', 710, 114, 494, 520, 'FFFFFF', { geom: 'roundRect', r: 10000 });
    photo('photo-cover', photos.cover, 730, 134, 454, 380, 'Foto Utama Sekolah');
    text('mg-cm1', 730, 534, 454, 36, m.s.nama || 'SEKOLAH', { color: T.pri, sz: 18, b: 1, algn: 'ctr' });
    text('mg-cm2', 730, 576, 454, 28, `NPSN ${m.s.npsn || '-'}  •  Status: ${m.vStatus}`, { color: T.mut, sz: 11.5, algn: 'ctr' });
  } else if (slideId === 'profil_kpi') {
    hdr('ANGKA KUNCI SEKOLAH', `${m.s.nama || ''} • ${m.TA}`);
    const cards = [
      [36, 146, 300, 240, T.barTrk, T.ink, 'RATA-RATA SKOR', m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-'],
      [354, 146, 300, 240, T.sec, 'FFFFFF', 'KEGIATAN RKT', `${m.rkts.length}`],
      [36, 404, 300, 240, T.sec, 'FFFFFF', 'ANGGARAN ARKAS', rp(m.totalArkas)],
      [354, 404, 300, 240, T.barTrk, T.ink, 'VERIFIKASI', m.vStatus]
    ];
    cards.forEach(([x, y, w, h0, bg, col, lbl, val], i) => {
      rect(`mg-k-${i}`, x, y, w, h0, bg, { geom: 'roundRect', r: 12000 });
      text(`mg-kl-${i}`, x + 22, y + 28, w - 44, 28, lbl, { color: col, sz: 11, b: 1 });
      text(`mg-kv-${i}`, x + 22, y + 92, w - 44, 72, val, { color: col, sz: val.length > 10 ? 22 : 40, b: 1 });
    });
    photo('photo-profil', photos.profil_kpi, 678, 146, 566, 498, 'Foto Profil Sekolah');
  } else if (slideId === 'highlight6') {
    hdr('SOROTAN INDIKATOR', `6 capaian utama Rapor Pendidikan ${ctx.rapor?.tahun || ''}`);
    m.l1.slice(0, 6).forEach((ind, i) => {
      const col = i % 3, row = Math.floor(i / 3), x = 36 + col * 408, y = 148 + row * 260;
      const isPink = i % 3 === 1;
      rect(`mg-h-${i}`, x, y, 388, 236, isPink ? T.sec : T.soft, { geom: 'roundRect', r: 12000, stroke: isPink ? null : T.barTrk, sw: 1 });
      text(`mg-hk-${i}`, x + 24, y + 22, 120, 28, ind.kode, { color: isPink ? 'FFFFFF' : T.pri, sz: 14, b: 1 });
      text(`mg-hs-${i}`, x + 24, y + 66, 340, 68, String(ind.skor || '-'), { color: isPink ? 'FFFFFF' : T.ink, sz: 42, b: 1 });
      text(`mg-hn-${i}`, x + 24, y + 150, 340, 56, ind.nama, { color: isPink ? 'FFFFFF' : T.ink, sz: 13, b: 1 });
    });
  } else if (slideId === 'chart_rapor') {
    hdr('PERFORMA RAPOR', `Biru: Skor ${ctx.rapor?.tahun || 'Kini'}  •  Pink: Tahun Lalu`);
    const show = m.scored.slice(0, 7);
    rect('mg-ch-bg', 36, 148, 1208, 520, T.soft, { geom: 'roundRect', r: 9000 });
    show.forEach((ind, i) => {
      const v1 = Math.max(4, Math.min(100, scoreNum(ind.skor) || 0));
      const v2 = Math.max(4, Math.min(100, scoreNum(ind.skor_lalu) || Math.round(v1 * 0.9)));
      const x = 90 + i * 160, maxH = 380;
      const h1 = Math.round(v1 / 100 * maxH), h2 = Math.round(v2 / 100 * maxH);
      rect(`mg-b1-${i}`, x, 198 + maxH - h1, 40, h1, T.pri, { geom: 'roundRect', r: 30000 });
      rect(`mg-b2-${i}`, x + 48, 198 + maxH - h2, 40, h2, T.sec, { geom: 'roundRect', r: 30000 });
      text(`mg-bv-${i}`, x - 6, 168, 100, 24, fmt(v1), { color: T.ink, sz: 11, b: 1, algn: 'ctr' });
      text(`mg-bk-${i}`, x - 6, 594, 100, 28, ind.kode, { color: T.pri, sz: 12, b: 1, algn: 'ctr' });
    });
  } else if (slideId === 'pilar_rkt') {
    hdr('HASIL & 4 PILAR RKT', `Pemetaan 8 SNP • ${m.TA}`);
    m.rkts.slice(0, 4).forEach((r, i) => {
      const col = i % 2, row = Math.floor(i / 2), x = 36 + col * 612, y = 152 + row * 260;
      rect(`mg-pr-${i}`, x, y, 592, 236, i % 2 ? T.sec : T.barTrk, { geom: 'roundRect', r: 16000 });
      photo(`photo-pilar-${i}`, photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), x + 16, y + 16, 220, 204, `Pilar ${i + 1}`);
      text(`mg-pt-${i}`, x + 256, y + 36, 316, 110, r.kegiatan, { color: i % 2 ? 'FFFFFF' : T.ink, sz: 15, b: 1 });
      text(`mg-pm-${i}`, x + 256, y + 164, 316, 36, `${SNP_SHORT[r.snp] || '-'}  •  PIC: ${r.pic || '-'}`, { color: i % 2 ? 'FFFFFF' : T.mut, sz: 11 });
    });
  } else if (slideId === 'akar_benahi') {
    hdr('AKAR MASALAH & BENAHI', 'Prioritas utama dari Rapor Pendidikan');
    rect('mg-ab-pink', 36, 148, 660, 520, T.sec, { geom: 'roundRect', r: 14000 });
    m.benahis.slice(0, 3).forEach((b, i) => {
      const y = 178 + i * 158;
      rect(`mg-an-${i}`, 66, y, 58, 58, 'FFFFFF', { geom: 'roundRect', r: 50000, text: `0${i + 1}`, color: T.sec, sz: 16, b: 1, algn: 'ctr' });
      text(`mg-at-${i}`, 144, y, 520, 40, b.identifikasi, { color: 'FFFFFF', sz: 16, b: 1 });
      text(`mg-ap-${i}`, 144, y + 42, 520, 90, `${b.program}\nAkar: ${b.akar}`, { color: 'FCE7F3', sz: 12 });
    });
    rect('mg-ab-rt', 720, 148, 524, 520, T.barTrk, { geom: 'roundRect', r: 14000 });
    text('mg-ab-rh', 756, 200, 452, 46, 'FOKUS UTAMA', { color: T.pri, sz: 22, b: 1 });
    text('mg-ab-rb', 756, 266, 452, 240, m.benahis[0]?.akar || 'Lengkapi tabel Benahi untuk menampilkan akar masalah utama.', { color: T.ink, sz: 16, b: 1 });
  } else if (addTblCommon(api, slideId, m)) {
    hdr(slideId === 'rkjm' ? 'PROYEKSI RKJM 4 TAHUN' : slideId === 'rkt_snp' ? 'REKAP RKT 8 SNP' : 'JADWAL RKT 12 BULAN', m.TA);
  } else if (slideId === 'anggaran') {
    hdr('BELANJA ARKAS', `Total: ${rp(m.totalArkas)} • Pagu: ${m.pagu ? rp(m.pagu) : '-'}`);
    const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
    rect('mg-bd-bg', 36, 148, 1208, 520, T.soft, { geom: 'roundRect', r: 9000 });
    m.byBulan.forEach((x, i) => {
      const h = x.sum > 0 ? Math.max(18, Math.round(x.sum / maxS * 360)) : 8;
      const px0 = 76 + i * 95;
      rect(`mg-bb-${i}`, px0, 210 + 360 - h, 58, h, i % 2 ? T.sec : T.pri, { geom: 'roundRect', r: 30000 });
      text(`mg-bl-${i}`, px0 - 12, 180, 82, 24, x.sum > 0 ? `${Math.round(x.sum / 100000) / 10}jt` : '-', { color: T.ink, sz: 9.5, b: 1, algn: 'ctr' });
      text(`mg-bm-${i}`, px0 - 6, 586, 70, 24, x.short, { color: T.pri, sz: 11, b: 1, algn: 'ctr' });
    });
  } else if (slideId === 'monev') {
    hdr('MONITORING & VERIFIKASI', m.s.nama || '');
    rect('mg-mv', 36, 152, 560, 500, T.sec, { geom: 'roundRect', r: 14000 });
    text('mg-mvs', 76, 210, 480, 32, 'STATUS KECAMATAN', { color: 'FFFFFF', sz: 12, b: 1 });
    text('mg-mvv', 76, 256, 480, 72, m.vStatus.toUpperCase(), { color: 'FFFFFF', sz: 38, b: 1 });
    text('mg-mvc', 76, 350, 480, 180, ctx.verifLatest?.catatan || 'Dokumen PBD siap diverifikasi atau dilaksanakan.', { color: 'FFFFFF', sz: 14 });
    photo('photo-monev', photos.monev, 622, 152, 622, 500, 'Foto Monitoring');
  } else {
    text('mg-cl-h', 84, 190, 720, 220, 'TERIMA\nKASIH', { color: 'FFFFFF', sz: 72, b: 1 });
    text('mg-cl-p', 84, 460, 700, 60, `Komitmen bersama peningkatan mutu ${m.s.nama || ''} • ${m.TA}`, { color: T.subOnPri, sz: 16 });
    text('mg-cl-s', 84, 540, 700, 36, `${m.s.kepala || '-'}  •  NIP. ${m.s.nip_kepala || '-'}`, { color: 'FFFFFF', sz: 13, b: 1 });
    rect('mg-cl-b', 870, 260, 280, 280, T.sec, { geom: 'roundRect', r: 22000, text: 'PBD\n✓', color: 'FFFFFF', sz: 54, b: 1, algn: 'ctr' });
  }
}

/* =========================================================================
 * 2) PROBLEM SOLVING: Minimalist + Step Circles + Horizontal Bars + Split WHY
 * ========================================================================= */
function pptLime(api, slideId, ctx, m, idx, total, photos, T) {
  const { rect, text, photo } = api;
  const isCover = slideId === 'cover';
  text('lm-brand', 46, 24, 520, 28, (m.s.nama || 'SATUAN PENDIDIKAN').toUpperCase(), { color: T.titleCol, sz: 11, b: 1 });
  rect('!!rail-fill', 1106, 20, 132, 34, T.sec, { geom: 'roundRect', r: 50000, text: `SLIDE 0${idx + 1} / ${total}`, color: 'FFFFFF', sz: 10, b: 1, algn: 'ctr' });
  // Morph lime anchor strip
  const hm = isCover ? [46, 668, 1192, 12] : slideId === 'akar_benahi' ? [46, 78, 490, 594] : slideId === 'penutup' ? [46, 520, 1192, 150] : [46, 124, 210, 10];
  rect('!!hero-bg', hm[0], hm[1], hm[2], hm[3], isCover ? T.sec : T.pri, { geom: 'roundRect', r: isCover ? 50000 : 12000 });
  rect('!!orb-1', idx % 2 ? 1020 : 120, 18, 22, 22, T.pri, { geom: 'ellipse' });
  rect('!!orb-2', idx % 2 ? 60 : 1210, 678, 22, 22, T.acc, { geom: 'ellipse' });

  if (isCover) {
    text('lm-h1', 46, 98, 760, 175, `PERENCANAAN BERBASIS\nDATA ${ctx.rapor?.tahun || ''}`, { color: T.ink, sz: 46, b: 1 });
    text('lm-sub', 46, 284, 720, 44, `Perbaiki akar masalah, bukan gejalanya — RKJM, RKT & ARKAS ${m.TA}`, { color: T.mut, sz: 15 });
    rect('lm-c1', 46, 368, 220, 210, T.sec, { geom: 'roundRect', r: 16000 });
    text('lm-c1v', 66, 408, 180, 74, `${m.rkts.length}`, { color: T.pri, sz: 48, b: 1, algn: 'ctr' });
    text('lm-c1l', 66, 498, 180, 32, 'Kegiatan RKT', { color: 'FFFFFF', sz: 13, algn: 'ctr' });
    rect('lm-c2', 284, 368, 220, 210, T.pri, { geom: 'roundRect', r: 16000 });
    text('lm-c2v', 304, 408, 180, 74, m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-', { color: T.ink, sz: 44, b: 1, algn: 'ctr' });
    text('lm-c2l', 304, 498, 180, 32, 'Skor Rata-rata', { color: T.ink, sz: 13, b: 1, algn: 'ctr' });
    photo('photo-cover', photos.cover, 536, 300, 702, 342, 'Foto Utama Sekolah');
    rect('lm-foot', 46, 650, 1192, 46, T.sec, { geom: 'roundRect', r: 50000, text: `NPSN ${m.s.npsn || '-'}   •   Kec. Ambulu, Jember   •   Status: ${m.vStatus}`, color: 'FFFFFF', sz: 12, b: 1, algn: 'ctr' });
  } else if (slideId === 'profil_kpi') {
    text('!!slide-title', 46, 66, 1100, 52, 'MENGAPA DATA INI PENTING?', { color: T.titleCol, sz: 34, b: 1 });
    const cir = [
      [46, 186, T.sec, 'FFFFFF', '01', m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-', 'Skor Rata-rata'],
      [350, 186, T.acc, 'FFFFFF', '02', `${m.rkts.length}`, 'Total RKT'],
      [654, 186, T.pri, T.ink, '03', `${m.nOk}/${m.nYa}`, 'Teranggarkan'],
      [958, 186, T.soft, T.ink, '04', m.vStatus, 'Verifikasi']
    ];
    cir.forEach(([x, y, bg, col, num, val, lbl], i) => {
      rect(`lm-cir-${i}`, x, y, 276, 276, bg, { geom: 'ellipse', stroke: i === 3 ? T.ink : null, sw: 1.5 });
      text(`lm-cn-${i}`, x, y + 48, 276, 30, num, { color: col, sz: 14, b: 1, algn: 'ctr' });
      text(`lm-cv-${i}`, x + 16, y + 104, 244, 62, val, { color: col, sz: val.length > 8 ? 22 : 38, b: 1, algn: 'ctr' });
      text(`lm-cl-${i}`, x + 16, y + 186, 244, 30, lbl, { color: col, sz: 12, algn: 'ctr' });
    });
    rect('lm-strip', 46, 526, 1192, 92, T.pri, { geom: 'roundRect', r: 16000, text: `Total Rencana Anggaran ARKAS: ${rp(m.totalArkas)}   •   Pagu BOS: ${m.pagu ? rp(m.pagu) : '-'}`, color: T.ink, sz: 16, b: 1, algn: 'ctr' });
  } else if (slideId === 'highlight6') {
    text('!!slide-title', 46, 66, 1100, 52, 'SOROTAN 6 INDIKATOR UTAMA', { color: T.titleCol, sz: 32, b: 1 });
    m.l1.slice(0, 6).forEach((ind, i) => {
      const y = 152 + i * 86;
      rect(`lm-hr-${i}`, 46, y, 1192, 72, T.soft, { geom: 'roundRect', r: 16000 });
      rect(`lm-hn-${i}`, 56, y + 10, 96, 52, i % 2 ? T.sec : T.pri, { geom: 'roundRect', r: 12000, text: ind.kode, color: i % 2 ? 'FFFFFF' : T.ink, sz: 14, b: 1, algn: 'ctr' });
      text(`lm-ht-${i}`, 174, y + 14, 780, 44, `${ind.nama}  (${short(ind.capaian)})`, { color: T.ink, sz: 14, b: 1 });
      text(`lm-hs-${i}`, 1010, y + 10, 200, 52, String(ind.skor || '-'), { color: T.titleCol, sz: 24, b: 1, algn: 'r' });
    });
  } else if (slideId === 'chart_rapor') {
    text('!!slide-title', 46, 66, 400, 90, 'CAPAIAN\nRAPOR', { color: T.titleCol, sz: 40, b: 1 });
    rect('lm-ring', 70, 260, 260, 260, T.pri, { geom: 'ellipse', stroke: T.sec, sw: 8, text: `${fmt(Math.round(m.avg * 10) / 10)}\nRata-rata`, color: T.ink, sz: 34, b: 1, algn: 'ctr' });
    m.scored.slice(0, 6).forEach((ind, i) => {
      const v = Math.max(5, Math.min(100, scoreNum(ind.skor) || 0));
      const y = 166 + i * 78, bad = /^(Kurang|Di bawah|Jauh)/i.test(ind.capaian);
      text(`lm-bl-${i}`, 400, y + 4, 240, 28, `${ind.kode} ${ind.nama.slice(0, 18)}`, { color: T.ink, sz: 12, b: 1 });
      rect(`lm-bt-${i}`, 650, y, 470, 34, T.barTrk, { geom: 'roundRect', r: 50000 });
      rect(`lm-bf-${i}`, 650, y, Math.round(v / 100 * 470), 34, bad ? T.sec : T.pri, { geom: 'roundRect', r: 50000 });
      text(`lm-bv-${i}`, 1134, y + 2, 100, 30, fmt(v), { color: T.ink, sz: 13, b: 1, algn: 'r' });
    });
  } else if (slideId === 'pilar_rkt') {
    text('!!slide-title', 46, 66, 1100, 52, '4 LANGKAH PROGRAM RKT', { color: T.titleCol, sz: 32, b: 1 });
    const cols = [[T.sec, 'FFFFFF'], [T.acc, 'FFFFFF'], [T.pri, T.ink], [T.soft, T.ink]];
    m.rkts.slice(0, 4).forEach((r, i) => {
      const x = 46 + i * 304;
      photo(`photo-pilar-${i}`, photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), x, 162, 282, 224, `Langkah ${i + 1}`);
      rect(`lm-sn-${i}`, x + 106, 356, 70, 70, cols[i][0], { geom: 'ellipse', stroke: i === 3 ? T.ink : 'FFFFFF', sw: 3, text: `0${i + 1}`, color: cols[i][1], sz: 18, b: 1, algn: 'ctr' });
      rect(`lm-sb-${i}`, x, 444, 282, 180, T.soft, { geom: 'roundRect', r: 12000 });
      text(`lm-st-${i}`, x + 16, 462, 250, 100, r.kegiatan, { color: T.ink, sz: 13, b: 1, algn: 'ctr' });
      text(`lm-sm-${i}`, x + 16, 574, 250, 30, SNP_SHORT[r.snp] || '-', { color: T.titleCol, sz: 11, b: 1, algn: 'ctr' });
    });
  } else if (slideId === 'akar_benahi') {
    text('lm-why', 78, 176, 420, 96, 'MENGAPA?', { color: T.ink, sz: 46, b: 1 });
    text('lm-wp', 78, 294, 410, 110, 'Gali akar masalah terdalam sebelum menentukan program benahi sekolah.', { color: T.subOnPri, sz: 16 });
    rect('lm-wtag', 78, 460, 380, 44, T.sec, { geom: 'roundRect', r: 50000, text: 'IDENTIFIKASI  →  REFLEKSI  →  BENAHI', color: 'FFFFFF', sz: 10.5, b: 1, algn: 'ctr' });
    m.benahis.slice(0, 4).forEach((b, i) => {
      const y = 96 + i * 144;
      rect(`lm-wi-${i}`, 562, y, 676, 126, T.soft, { geom: 'roundRect', r: 12000 });
      rect(`lm-wn-${i}`, 580, y + 32, 60, 60, T.sec, { geom: 'ellipse', text: `0${i + 1}`, color: T.pri, sz: 15, b: 1, algn: 'ctr' });
      text(`lm-wt-${i}`, 660, y + 18, 556, 36, b.identifikasi, { color: T.titleCol, sz: 14, b: 1 });
      text(`lm-wd-${i}`, 660, y + 56, 556, 58, `${b.akar}  →  ${b.program}`, { color: T.ink, sz: 12 });
    });
  } else if (addTblCommon(api, slideId, m)) {
    text('!!slide-title', 46, 66, 1100, 52, slideId === 'rkjm' ? 'PROYEKSI RKJM 4 TAHUN' : slideId === 'rkt_snp' ? 'REKAP RKT 8 SNP' : 'JADWAL RKT 12 BULAN', { color: T.titleCol, sz: 30, b: 1 });
  } else if (slideId === 'anggaran') {
    text('!!slide-title', 46, 66, 760, 52, 'ANGGARAN BELANJA ARKAS', { color: T.titleCol, sz: 30, b: 1 });
    rect('lm-ap', 920, 68, 318, 48, T.sec, { geom: 'roundRect', r: 50000, text: rp(m.totalArkas), color: T.pri, sz: 16, b: 1, algn: 'ctr' });
    const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
    m.byBulan.forEach((x, i) => {
      const col = i % 2, row = Math.floor(i / 2), ox = 46 + col * 608, oy = 158 + row * 82;
      const w = x.sum > 0 ? Math.max(16, Math.round(x.sum / maxS * 380)) : 8;
      text(`lm-ab-${i}`, ox, oy + 4, 70, 26, x.short, { color: T.ink, sz: 12, b: 1 });
      rect(`lm-at-${i}`, ox + 80, oy, 380, 28, T.barTrk, { geom: 'roundRect', r: 50000 });
      rect(`lm-af-${i}`, ox + 80, oy, w, 28, x.sum > 0 ? T.pri : T.barTrk, { geom: 'roundRect', r: 50000 });
      text(`lm-av-${i}`, ox + 472, oy + 2, 100, 26, x.sum > 0 ? `${Math.round(x.sum / 100000) / 10}jt` : '-', { color: T.ink, sz: 11, b: 1 });
    });
  } else if (slideId === 'monev') {
    text('!!slide-title', 46, 66, 1100, 52, 'EVALUASI & VERIFIKASI', { color: T.titleCol, sz: 32, b: 1 });
    rect('lm-mb', 46, 162, 570, 480, T.sec, { geom: 'roundRect', r: 16000 });
    text('lm-ml', 82, 220, 498, 28, 'STATUS KECAMATAN', { color: T.pri, sz: 12, b: 1 });
    text('lm-mv', 82, 264, 498, 70, m.vStatus.toUpperCase(), { color: 'FFFFFF', sz: 40, b: 1 });
    text('lm-mc', 82, 360, 498, 180, ctx.verifLatest?.catatan || 'Dokumen siap dievaluasi & dilaksanakan.', { color: 'E5E7EB', sz: 15 });
    photo('photo-monev', photos.monev, 648, 162, 590, 480, 'Foto Monitoring');
  } else {
    text('lm-cl', 46, 164, 880, 220, 'TERIMA KASIH &\nMARI WUJUDKAN!', { color: T.ink, sz: 54, b: 1 });
    rect('lm-cs', 1000, 186, 190, 190, T.pri, { geom: 'ellipse', text: '✓', color: T.ink, sz: 78, b: 1, algn: 'ctr' });
    text('lm-cf', 84, 558, 1120, 74, `01 / KEPALA: ${m.s.kepala || '-'}     •     02 / LEMBAGA: ${m.s.nama || '-'}     •     03 / TAHUN: ${m.TA}`, { color: T.ink, sz: 16, b: 1, algn: 'ctr' });
  }
}

/* =========================================================================
 * 3) EMERALD DINAS: Diagonal Slash Cover + Ribbon Header + Node Timeline
 * ========================================================================= */
function pptEmerald(api, slideId, ctx, m, idx, total, photos, T) {
  const { rect, text, photo } = api;
  const isCover = slideId === 'cover';
  rect('!!orb-1', idx % 2 ? 1140 : 1200, 16, 62, 22, T.sec, { geom: 'parallelogram' });
  rect('!!orb-2', 42, 678, 120, 14, T.pri, { geom: 'parallelogram' });
  text('!!rail-fill', 1150, 672, 90, 26, `${idx + 1} / ${total}`, { color: T.mut, sz: 10.5, b: 1, algn: 'r' });
  rect('!!hero-bg', isCover ? 0 : 0, isCover ? 0 : 28, isCover ? 640 : 620, isCover ? 720 : 62, T.pri, { geom: 'rect' });

  const hdr = (t, s) => {
    text('!!slide-title', 48, 36, 560, 44, t, { color: 'FFFFFF', sz: 24, b: 1 });
    if (s) text('slide-sub', 648, 44, 580, 32, s, { color: T.mut, sz: 12.5, algn: 'r' });
    rect('em-line', 48, 102, 1184, 3, T.sec, { geom: 'rect' });
  };

  if (isCover || slideId === 'penutup') {
    photo('photo-cover', photos.cover, 560, 0, 720, 720, 'Foto Sekolah');
    rect('em-slash', 520, 0, 130, 720, T.sec, { geom: 'parallelogram' });
    rect('em-badge', 58, 120, 420, 36, T.sec, { geom: 'roundRect', r: 8000, text: (m.s.nama || 'SEKOLAH').toUpperCase(), color: T.onSec, sz: 11, b: 1, algn: 'ctr' });
    text('em-h1', 58, 198, 470, 230, isCover ? `LAPORAN PBD\n${ctx.rapor?.tahun || ''}` : 'TERIMA\nKASIH', { color: 'FFFFFF', sz: 54, b: 1 });
    text('em-p', 58, 456, 460, 62, isCover ? `RKJM ${m.periode} • RKT • RKAS ${m.TA}` : `${m.s.kepala || '-'}  •  NIP. ${m.s.nip_kepala || '-'}`, { color: T.subOnPri, sz: 15 });
    rect('em-pill', 58, 566, 360, 48, 'FFFFFF', { geom: 'roundRect', r: 8000, text: isCover ? `Status: ${m.vStatus}` : `Tahun Ajaran ${m.TA}`, color: T.pri, sz: 13, b: 1, algn: 'ctr' });
  } else if (slideId === 'profil_kpi') {
    hdr('Tujuan & Angka Kunci', `${m.s.nama || ''} • ${m.TA}`);
    rect('em-bar', 48, 138, 690, 240, T.pri, { geom: 'roundRect', r: 8000 });
    [[74, m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-', 'Rata-rata Rapor'], [304, `${m.rkts.length}`, 'Kegiatan RKT'], [514, rp(m.totalArkas), 'Total ARKAS']].forEach(([x, v, l], i) => {
      text(`em-kv-${i}`, x, 194, 200, 64, v, { color: T.sec, sz: v.length > 9 ? 20 : 38, b: 1, algn: 'ctr' });
      text(`em-kl-${i}`, x, 274, 200, 32, l, { color: 'FFFFFF', sz: 12, algn: 'ctr' });
    });
    rect('em-st', 48, 408, 690, 210, T.soft, { geom: 'roundRect', r: 8000, text: `Pagu BOS: ${m.pagu ? rp(m.pagu) : '-'}   •   Teranggarkan: ${m.nOk}/${m.nYa}   •   Status: ${m.vStatus}`, color: T.ink, sz: 15, b: 1, algn: 'ctr' });
    photo('photo-profil', photos.profil_kpi, 766, 138, 466, 480, 'Foto Profil');
  } else if (slideId === 'highlight6') {
    hdr('Capaian Indikator Utama', `Rapor Pendidikan ${ctx.rapor?.tahun || ''}`);
    m.l1.slice(0, 6).forEach((ind, i) => {
      const col = i % 2, row = Math.floor(i / 2), x = 48 + col * 604, y = 138 + row * 172;
      rect(`em-h-${i}`, x, y, 580, 146, T.soft, { geom: 'roundRect', r: 8000 });
      rect(`em-hl-${i}`, x, y, 146, 146, T.pri, { geom: 'rect', text: `${ind.kode}\n${short(ind.capaian)}`, color: 'FFFFFF', sz: 12, b: 1, algn: 'ctr' });
      text(`em-hs-${i}`, x + 174, y + 20, 380, 52, String(ind.skor || '-'), { color: T.pri, sz: 34, b: 1 });
      text(`em-hn-${i}`, x + 174, y + 84, 380, 44, ind.nama, { color: T.ink, sz: 13.5, b: 1 });
    });
  } else if (slideId === 'chart_rapor') {
    hdr('Analisis Capaian Rapor', `Skor ${ctx.rapor?.tahun || ''} vs target mutu`);
    const show = m.scored.slice(0, 7);
    rect('em-cbg', 48, 138, 780, 496, T.pri, { geom: 'roundRect', r: 8000 });
    show.forEach((ind, i) => {
      const v = Math.max(5, Math.min(100, scoreNum(ind.skor) || 0));
      const h = Math.round(v / 100 * 350), x = 84 + i * 102;
      rect(`em-b-${i}`, x, 200 + 350 - h, 56, h, T.sec, { geom: 'rect' });
      text(`em-bv-${i}`, x - 10, 170, 76, 24, fmt(v), { color: 'FFFFFF', sz: 10.5, b: 1, algn: 'ctr' });
      text(`em-bk-${i}`, x - 10, 564, 76, 26, ind.kode, { color: T.sec, sz: 11, b: 1, algn: 'ctr' });
    });
    show.slice(0, 4).forEach((ind, i) => {
      rect(`em-lg-${i}`, 856, 138 + i * 124, 376, 106, T.soft, { geom: 'roundRect', r: 8000 });
      text(`em-lt-${i}`, 878, 158 + i * 124, 332, 68, `✓ ${ind.kode} ${ind.nama}\n${short(ind.capaian)}`, { color: T.ink, sz: 12.5, b: 1 });
    });
  } else if (slideId === 'pilar_rkt') {
    hdr('Ruang Lingkup 4 Pilar RKT', m.TA);
    rect('em-tl', 140, 168, 1000, 4, T.sec, { geom: 'rect' });
    m.rkts.slice(0, 4).forEach((r, i) => {
      const x = 48 + i * 304;
      rect(`em-nd-${i}`, x + 124, 152, 34, 34, T.pri, { geom: 'ellipse', stroke: T.sec, sw: 3 });
      text(`em-nl-${i}`, x, 198, 282, 28, SNP_SHORT[r.snp] || `Pilar ${i + 1}`, { color: T.pri, sz: 12, b: 1, algn: 'ctr' });
      photo(`photo-pilar-${i}`, photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), x, 240, 282, 224, `Pilar ${i + 1}`);
      rect(`em-pc-${i}`, x, 480, 282, 146, T.soft, { geom: 'roundRect', r: 8000 });
      text(`em-pt-${i}`, x + 14, 496, 254, 114, r.kegiatan, { color: T.ink, sz: 12.5, b: 1 });
    });
  } else if (slideId === 'akar_benahi') {
    hdr('Risiko & Strategi Benahi', 'Analisis Akar Masalah Rapor Pendidikan');
    rect('em-rl', 48, 142, 578, 490, T.pri, { geom: 'roundRect', r: 8000 });
    rect('em-rr', 654, 142, 578, 490, T.sec, { geom: 'roundRect', r: 8000 });
    text('em-rh1', 82, 174, 510, 36, 'IDENTIFIKASI & AKAR', { color: T.sec, sz: 17, b: 1 });
    text('em-rh2', 688, 174, 510, 36, 'PROGRAM BENAHI', { color: T.onSec, sz: 17, b: 1 });
    m.benahis.slice(0, 4).forEach((b, i) => {
      const y = 232 + i * 96;
      text(`em-rb1-${i}`, 82, y, 510, 82, `${b.identifikasi}\n${b.akar}`, { color: 'FFFFFF', sz: 12.5 });
      text(`em-rb2-${i}`, 688, y, 510, 82, `✓ ${b.program}`, { color: T.onSec, sz: 13.5, b: 1 });
    });
  } else if (addTblCommon(api, slideId, m)) {
    hdr(slideId === 'rkjm' ? 'Timeline RKJM 4 Tahun' : slideId === 'rkt_snp' ? 'Rincian RKT 8 SNP' : 'Jadwal 12 Bulan', m.TA);
  } else if (slideId === 'anggaran') {
    hdr('Rincian Belanja ARKAS', `Total: ${rp(m.totalArkas)}`);
    const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
    rect('em-bbg', 48, 142, 1184, 490, T.soft, { geom: 'roundRect', r: 8000 });
    m.byBulan.forEach((x, i) => {
      const h = x.sum > 0 ? Math.max(16, Math.round(x.sum / maxS * 340)) : 8, ox = 86 + i * 93;
      rect(`em-bv-${i}`, ox, 206 + 340 - h, 56, h, x.sum > 0 ? T.pri : T.barTrk, { geom: 'rect' });
      text(`em-bt-${i}`, ox - 12, 174, 80, 24, x.sum > 0 ? `${Math.round(x.sum / 100000) / 10}jt` : '-', { color: T.ink, sz: 9.5, b: 1, algn: 'ctr' });
      text(`em-bm-${i}`, ox - 8, 562, 72, 26, x.short, { color: T.pri, sz: 11, b: 1, algn: 'ctr' });
    });
  } else {
    hdr('Dampak, Monitoring & Verifikasi', `Status: ${m.vStatus}`);
    rect('em-ml', 48, 146, 560, 480, T.pri, { geom: 'roundRect', r: 8000 });
    text('em-mv', 84, 246, 488, 72, m.vStatus.toUpperCase(), { color: T.sec, sz: 38, b: 1 });
    text('em-mc', 84, 344, 488, 180, ctx.verifLatest?.catatan || 'Dokumen lengkap dan siap ditindaklanjuti.', { color: 'FFFFFF', sz: 14 });
    photo('photo-monev', photos.monev, 636, 146, 596, 480, 'Foto Monitoring');
  }
}

/* =========================================================================
 * 4) DENIM SUNNY (Ceria SD): Buku Spiral + Biru Denim & Kuning Hangat
 * ========================================================================= */
function pptSunny(api, slideId, ctx, m, idx, total, photos, T) {
  const { rect, text, photo } = api;
  const isCover = slideId === 'cover';
  rect('!!rail-fill', 46, 20, 1188, 36, T.sec, { geom: 'roundRect', r: 50000, text: `INTRO   •   DATA   •   RKT   •   PENUTUP      (${idx + 1} / ${total})`, color: T.ink, sz: 10.5, b: 1, algn: 'ctr' });
  rect('!!hero-bg', isCover ? 46 : 46, isCover ? 82 : 76, isCover ? 630 : 420, isCover ? 580 : 12, T.pri, { geom: 'roundRect', r: isCover ? 10000 : 50000 });
  rect('!!orb-1', idx % 2 ? 1140 : 60, 668, 36, 36, T.sec, { geom: 'ellipse' });
  rect('!!orb-2', idx % 2 ? 100 : 1180, 66, 28, 28, T.pri, { geom: 'ellipse' });

  const holes = (x, y, w) => { for (let k = 0; k < 5; k++) rect(`sn-h-${x}-${k}`, x + 32 + k * Math.floor((w - 64) / 4), y, 12, 12, T.pri, { geom: 'ellipse' }); };

  if (isCover) {
    rect('sn-pad', 66, 102, 590, 540, 'FFFFFF', { geom: 'roundRect', r: 10000, stroke: T.pri, sw: 2 });
    holes(80, 114, 560);
    rect('sn-tape', 280, 74, 150, 26, T.sec, { geom: 'rect' });
    rect('sn-pill', 108, 174, 210, 36, T.sec, { geom: 'roundRect', r: 50000, text: `★ PBD ${ctx.rapor?.tahun || ''}`, color: T.ink, sz: 12, b: 1, algn: 'ctr' });
    text('sn-h1', 108, 240, 506, 175, 'LAPORAN PBD\nCERIA', { color: T.pri, sz: 48, b: 1 });
    text('sn-sc', 108, 444, 506, 52, m.s.nama || 'SATUAN PENDIDIKAN', { color: T.ink, sz: 22, b: 1 });
    text('sn-mt', 108, 514, 506, 34, `NPSN ${m.s.npsn || '-'}  •  Tahun Ajaran ${m.TA}`, { color: T.mut, sz: 13 });
    photo('photo-cover', photos.cover, 710, 102, 524, 412, 'Foto Utama Sekolah');
    rect('sn-stk', 710, 536, 524, 106, T.sec, { geom: 'roundRect', r: 14000, text: `${m.rkts.length} Kegiatan RKT  •  Status: ${m.vStatus}`, color: T.ink, sz: 16, b: 1, algn: 'ctr' });
  } else if (slideId === 'profil_kpi') {
    text('!!slide-title', 46, 98, 1180, 48, 'YUK LIHAT ANGKA KUNCI!', { color: T.titleCol, sz: 32, b: 1 });
    [[46, 190, 'FFFFFF', T.ink, m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-', 'Rata-rata Rapor'],
      [350, 190, T.sec, T.ink, `${m.rkts.length}`, 'Kegiatan RKT'],
      [654, 190, T.pri, 'FFFFFF', rp(m.totalArkas), 'Total ARKAS'],
      [958, 190, 'FFFFFF', T.ink, m.vStatus, 'Status Verif']].forEach(([x, y, bg, col, v, l], i) => {
      rect(`sn-k-${i}`, x, y, 276, 360, bg, { geom: 'roundRect', r: 12000, stroke: T.pri, sw: 2 });
      holes(x + 12, y + 18, 252);
      text(`sn-kv-${i}`, x + 16, y + 130, 244, 72, v, { color: col, sz: v.length > 10 ? 22 : 42, b: 1, algn: 'ctr' });
      text(`sn-kl-${i}`, x + 16, y + 230, 244, 34, l, { color: col, sz: 13, b: 1, algn: 'ctr' });
    });
  } else if (slideId === 'highlight6') {
    text('!!slide-title', 46, 98, 1180, 48, 'SOROTAN 6 INDIKATOR', { color: T.titleCol, sz: 30, b: 1 });
    m.l1.slice(0, 6).forEach((ind, i) => {
      const col = i % 3, row = Math.floor(i / 3), x = 46 + col * 404, y = 176 + row * 234;
      rect(`sn-hl-${i}`, x, y, 380, 208, i % 2 ? T.sec : T.pri, { geom: 'roundRect', r: 12000 });
      text(`sn-hk-${i}`, x + 20, y + 20, 140, 28, ind.kode, { color: i % 2 ? T.ink : T.sec, sz: 14, b: 1 });
      text(`sn-hs-${i}`, x + 20, y + 66, 340, 66, String(ind.skor || '-'), { color: i % 2 ? T.ink : 'FFFFFF', sz: 40, b: 1 });
      text(`sn-hn-${i}`, x + 20, y + 144, 340, 44, ind.nama, { color: i % 2 ? T.ink : 'FFFFFF', sz: 13, b: 1 });
    });
  } else if (slideId === 'chart_rapor' || slideId === 'anggaran') {
    const isR = slideId === 'chart_rapor';
    text('!!slide-title', 46, 98, 1180, 48, isR ? 'GRAFIK RAPOR PENDIDIKAN' : `BELANJA ARKAS (${rp(m.totalArkas)})`, { color: T.titleCol, sz: 28, b: 1 });
    rect('sn-bd', 46, 168, 1188, 476, 'FFFFFF', { geom: 'roundRect', r: 12000, stroke: T.pri, sw: 2 });
    holes(66, 186, 1148);
    const arr = isR ? m.scored.slice(0, 7) : m.byBulan;
    const maxV = isR ? 100 : Math.max(1, ...arr.map(x => x.sum));
    arr.forEach((x, i) => {
      const val = isR ? Math.max(6, Math.min(100, scoreNum(x.skor) || 0)) : x.sum;
      const h = val > 0 ? Math.max(16, Math.round(val / maxV * 300)) : 8;
      const gap = Math.floor(1040 / arr.length), ox = 112 + i * gap, bw = Math.min(62, gap - 22);
      rect(`sn-bv-${i}`, ox, 250 + 300 - h, bw, h, i % 2 ? T.sec : T.pri, { geom: 'roundRect', r: 22000 });
      text(`sn-bt-${i}`, ox - 12, 222, bw + 24, 24, isR ? fmt(val) : (val > 0 ? `${Math.round(val / 100000) / 10}jt` : '-'), { color: T.ink, sz: 10, b: 1, algn: 'ctr' });
      text(`sn-bl-${i}`, ox - 8, 566, bw + 16, 26, isR ? x.kode : x.short, { color: T.pri, sz: 11, b: 1, algn: 'ctr' });
    });
  } else if (slideId === 'pilar_rkt') {
    text('!!slide-title', 46, 98, 1180, 48, '4 LANGKAH HEBAT RKT', { color: T.titleCol, sz: 30, b: 1 });
    m.rkts.slice(0, 4).forEach((r, i) => {
      const x = 46 + i * 304;
      rect(`sn-pc-${i}`, x, 174, 282, 466, 'FFFFFF', { geom: 'roundRect', r: 12000, stroke: T.pri, sw: 2 });
      rect(`sn-pn-${i}`, x + 106, 152, 70, 46, T.sec, { geom: 'roundRect', r: 50000, text: `0${i + 1}`, color: T.ink, sz: 16, b: 1, algn: 'ctr' });
      photo(`photo-pilar-${i}`, photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), x + 18, 214, 246, 220, `Foto ${i + 1}`);
      text(`sn-pt-${i}`, x + 18, 456, 246, 140, r.kegiatan, { color: T.ink, sz: 13, b: 1, algn: 'ctr' });
    });
  } else if (slideId === 'akar_benahi') {
    text('!!slide-title', 46, 98, 1180, 48, 'KENAPA & SOLUSINYA?', { color: T.titleCol, sz: 30, b: 1 });
    m.benahis.slice(0, 4).forEach((b, i) => {
      const col = i % 2, row = Math.floor(i / 2), x = 46 + col * 604, y = 176 + row * 236;
      const isBlue = i % 3 === 0;
      rect(`sn-ab-${i}`, x, y, 584, 210, isBlue ? T.pri : T.sec, { geom: 'roundRect', r: 12000 });
      text(`sn-ak-${i}`, x + 26, y + 24, 532, 30, `#${i + 1} ${b.identifikasi}`, { color: isBlue ? T.sec : T.ink, sz: 13, b: 1 });
      text(`sn-ap-${i}`, x + 26, y + 66, 532, 68, b.program, { color: isBlue ? 'FFFFFF' : T.ink, sz: 16, b: 1 });
      text(`sn-aa-${i}`, x + 26, y + 144, 532, 44, b.akar, { color: isBlue ? T.subOnPri : T.ink, sz: 11.5 });
    });
  } else if (addTblCommon(api, slideId, m)) {
    text('!!slide-title', 46, 98, 1180, 44, slideId === 'rkjm' ? 'TARGET RKJM 4 TAHUN' : slideId === 'rkt_snp' ? 'REKAP 8 SNP' : 'KALENDER 12 BULAN', { color: T.titleCol, sz: 28, b: 1 });
  } else if (slideId === 'monev') {
    text('!!slide-title', 46, 98, 1180, 48, 'CEK & VERIFIKASI', { color: T.titleCol, sz: 30, b: 1 });
    rect('sn-mv', 46, 178, 560, 450, T.pri, { geom: 'roundRect', r: 14000 });
    holes(68, 198, 516);
    text('sn-mvv', 82, 270, 488, 72, m.vStatus.toUpperCase(), { color: T.sec, sz: 38, b: 1 });
    text('sn-mvc', 82, 366, 488, 160, ctx.verifLatest?.catatan || 'Mantap & siap dilaksanakan!', { color: 'FFFFFF', sz: 15 });
    photo('photo-monev', photos.monev, 636, 178, 598, 450, 'Foto Monitoring');
  } else {
    rect('sn-q', 96, 150, 1088, 420, 'FFFFFF', { geom: 'roundRect', r: 16000, stroke: T.pri, sw: 3 });
    holes(124, 174, 1032);
    text('sn-qt', 136, 250, 1008, 160, 'TERIMA KASIH!\nSEMANGAT MAJU BERSAMA', { color: T.pri, sz: 44, b: 1, algn: 'ctr' });
    text('sn-qf', 136, 444, 1008, 48, `${m.s.nama || ''}  •  ${m.s.kepala || '-'}  •  ${m.TA}`, { color: T.ink, sz: 16, b: 1, algn: 'ctr' });
  }
}

/* =========================================================================
 * 5) SCRAPBOOK SAGE: Kertas Krem + Selotip Diagonal + Polaroid + Tren Panah
 * ========================================================================= */
function pptSage(api, slideId, ctx, m, idx, total, photos, T) {
  const { rect, text, photo } = api;
  const isCover = slideId === 'cover';
  rect('!!orb-1', idx % 2 ? 1120 : 90, 22, 82, 24, T.acc, { geom: 'rect', rot: -22 });
  rect('!!orb-2', idx % 2 ? 110 : 1090, 668, 82, 24, T.pri, { geom: 'rect', rot: 22 });
  text('!!rail-fill', 1170, 670, 74, 28, `${idx + 1}/${total}`, { color: T.mut, sz: 11, b: 1, algn: 'r' });
  rect('!!hero-bg', isCover ? 54 : 54, isCover ? 96 : 120, isCover ? 630 : 210, isCover ? 520 : 10, T.pri, { geom: 'roundRect', r: 10000 });

  const holes = (x, y, w) => { for (let k = 0; k < 5; k++) rect(`sg-h-${x}-${k}`, x + 28 + k * Math.floor((w - 56) / 4), y, 12, 12, T.sec, { geom: 'ellipse' }); };

  if (isCover) {
    rect('sg-cc', 76, 118, 586, 476, 'FFFFFF', { geom: 'roundRect', r: 10000, stroke: T.pri, sw: 2 });
    rect('sg-tp', 290, 82, 150, 28, T.acc, { geom: 'rect', rot: -4 });
    rect('sg-ch', 116, 174, 340, 34, T.soft, { geom: 'roundRect', r: 50000, text: `PBD  •  ${m.TA}`, color: T.sec, sz: 11, b: 1, algn: 'ctr' });
    text('sg-h1', 116, 238, 506, 165, 'Memahami Data &\nMemajukan Sekolah', { color: T.sec, sz: 38, b: 1 });
    text('sg-sc', 116, 424, 506, 44, `${m.s.nama || 'SEKOLAH'} • NPSN ${m.s.npsn || '-'}`, { color: T.ink, sz: 14, b: 1 });
    text('sg-st', 116, 486, 506, 36, `Status Verifikasi: ${m.vStatus}`, { color: T.mut, sz: 12.5 });
    rect('sg-pl', 724, 116, 494, 490, 'FFFFFF', { geom: 'roundRect', r: 8000, rot: 2, stroke: T.barTrk, sw: 1.5 });
    photo('photo-cover', photos.cover, 744, 136, 454, 404, 'Foto Utama Sekolah');
  } else if (slideId === 'profil_kpi') {
    rect('sg-pad', 54, 108, 600, 520, T.soft, { geom: 'roundRect', r: 14000 });
    holes(78, 128, 550);
    text('!!slide-title', 92, 168, 524, 96, 'Membangun Mutu\ndari Data Nyata', { color: T.sec, sz: 32, b: 1 });
    [[92, 300, m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-', 'Rata-rata Rapor'], [358, 300, `${m.rkts.length}`, 'Kegiatan RKT'],
      [92, 448, rp(m.totalArkas), 'Total ARKAS'], [358, 448, `${m.nOk}/${m.nYa}`, 'Teranggarkan']].forEach(([x, y, v, l], i) => {
      rect(`sg-k-${i}`, x, y, 244, 124, 'FFFFFF', { geom: 'roundRect', r: 12000, stroke: T.barTrk, sw: 1 });
      text(`sg-kv-${i}`, x + 16, y + 20, 212, 46, v, { color: T.sec, sz: v.length > 9 ? 18 : 30, b: 1 });
      text(`sg-kl-${i}`, x + 16, y + 78, 212, 26, l, { color: T.mut, sz: 11.5 });
    });
    rect('sg-pl', 694, 108, 530, 520, 'FFFFFF', { geom: 'roundRect', r: 10000, stroke: T.barTrk, sw: 1.5 });
    photo('photo-profil', photos.profil_kpi, 718, 132, 482, 472, 'Foto Profil');
  } else if (slideId === 'highlight6') {
    text('!!slide-title', 54, 48, 1100, 48, '6 Sorotan Indikator Utama', { color: T.sec, sz: 30, b: 1 });
    m.l1.slice(0, 6).forEach((ind, i) => {
      const col = i % 3, row = Math.floor(i / 3), x = 54 + col * 398, y = 152 + row * 244;
      rect(`sg-hl-${i}`, x, y, 376, 218, i % 3 === 1 ? T.pri : 'FFFFFF', { geom: 'roundRect', r: 14000, stroke: T.barTrk, sw: 1.5 });
      text(`sg-hk-${i}`, x + 24, y + 24, 120, 28, ind.kode, { color: T.sec, sz: 13, b: 1 });
      text(`sg-hs-${i}`, x + 24, y + 66, 328, 66, String(ind.skor || '-'), { color: T.sec, sz: 40, b: 1 });
      text(`sg-hn-${i}`, x + 24, y + 146, 328, 46, ind.nama, { color: T.ink, sz: 13, b: 1 });
    });
  } else if (slideId === 'chart_rapor' || slideId === 'anggaran') {
    const isR = slideId === 'chart_rapor';
    text('!!slide-title', 54, 48, 1100, 48, isR ? 'Grafik Tren Capaian Rapor' : `Rencana Belanja ARKAS (${rp(m.totalArkas)})`, { color: T.sec, sz: 30, b: 1 });
    rect('sg-ch', 54, 148, 1172, 486, 'FFFFFF', { geom: 'roundRect', r: 14000, stroke: T.barTrk, sw: 1.5 });
    const arr = isR ? m.scored.slice(0, 7) : m.byBulan;
    const maxV = isR ? 100 : Math.max(1, ...arr.map(x => x.sum));
    arr.forEach((x, i) => {
      const val = isR ? Math.max(6, Math.min(100, scoreNum(x.skor) || 0)) : x.sum;
      const h = val > 0 ? Math.max(16, Math.round(val / maxV * 320)) : 8;
      const gap = Math.floor(1040 / arr.length), ox = 114 + i * gap, bw = Math.min(58, gap - 22);
      rect(`sg-bv-${i}`, ox, 224 + 320 - h, bw, h, i % 2 ? T.acc : T.pri, { geom: 'roundRect', r: 22000 });
      text(`sg-bt-${i}`, ox - 12, 194, bw + 24, 24, isR ? fmt(val) : (val > 0 ? `${Math.round(val / 100000) / 10}jt` : '-'), { color: T.ink, sz: 10, b: 1, algn: 'ctr' });
      text(`sg-bl-${i}`, ox - 8, 560, bw + 16, 26, isR ? x.kode : x.short, { color: T.sec, sz: 11, b: 1, algn: 'ctr' });
    });
  } else if (slideId === 'pilar_rkt') {
    text('!!slide-title', 54, 48, 1100, 48, '4 Pilar Program RKT', { color: T.sec, sz: 30, b: 1 });
    m.rkts.slice(0, 4).forEach((r, i) => {
      const x = 54 + i * 298;
      rect(`sg-pc-${i}`, x, 162, 276, 466, 'FFFFFF', { geom: 'roundRect', r: 10000, stroke: T.barTrk, sw: 1.5 });
      rect(`sg-tp-${i}`, x + 98, 148, 80, 22, T.acc, { geom: 'rect' });
      photo(`photo-pilar-${i}`, photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), x + 16, 186, 244, 260, `Pilar ${i + 1}`);
      text(`sg-pt-${i}`, x + 18, 468, 240, 126, r.kegiatan, { color: T.sec, sz: 13, b: 1, algn: 'ctr' });
    });
  } else if (slideId === 'akar_benahi') {
    text('!!slide-title', 54, 48, 1100, 48, 'Prioritas Akar & Benahi', { color: T.sec, sz: 30, b: 1 });
    rect('sg-ab', 54, 150, 1172, 480, T.soft, { geom: 'roundRect', r: 14000 });
    holes(80, 168, 1120);
    m.benahis.slice(0, 4).forEach((b, i) => {
      const y = 216 + i * 98;
      rect(`sg-an-${i}`, 96, y, 48, 48, T.pri, { geom: 'ellipse', text: `${i + 1}`, color: T.sec, sz: 15, b: 1, algn: 'ctr' });
      text(`sg-at-${i}`, 168, y, 1020, 32, `${b.identifikasi} — ${b.program}`, { color: T.sec, sz: 14.5, b: 1 });
      text(`sg-aa-${i}`, 168, y + 34, 1020, 38, `Akar: ${b.akar}`, { color: T.mut, sz: 12 });
    });
  } else if (addTblCommon(api, slideId, m)) {
    text('!!slide-title', 54, 48, 1100, 48, slideId === 'rkjm' ? 'Proyeksi RKJM 4 Tahun' : slideId === 'rkt_snp' ? 'Rekap RKT 8 SNP' : 'Jadwal 12 Bulan', { color: T.sec, sz: 28, b: 1 });
  } else if (slideId === 'monev') {
    rect('sg-pad', 54, 108, 600, 520, T.soft, { geom: 'roundRect', r: 14000 });
    holes(78, 128, 550);
    text('!!slide-title', 92, 184, 524, 52, 'Monitoring & Verifikasi', { color: T.sec, sz: 30, b: 1 });
    rect('sg-chp', 92, 260, 260, 42, T.pri, { geom: 'roundRect', r: 50000, text: m.vStatus.toUpperCase(), color: T.sec, sz: 13, b: 1, algn: 'ctr' });
    text('sg-mc', 92, 336, 524, 210, ctx.verifLatest?.catatan || 'Dokumen lengkap dan siap dilaksanakan bersama.', { color: T.ink, sz: 15 });
    rect('sg-pl', 694, 108, 530, 520, 'FFFFFF', { geom: 'roundRect', r: 10000, stroke: T.barTrk, sw: 1.5 });
    photo('photo-monev', photos.monev, 718, 132, 482, 472, 'Foto Monitoring');
  } else {
    rect('sg-cl', 110, 150, 1060, 420, T.pri, { geom: 'roundRect', r: 18000 });
    text('sg-ct', 160, 224, 960, 160, 'TERIMA KASIH\nBANYAK!', { color: T.sec, sz: 54, b: 1, algn: 'ctr' });
    text('sg-cp', 160, 424, 960, 52, `${m.s.nama || ''}  •  ${m.s.kepala || '-'}  •  ${m.TA}`, { color: T.sec, sz: 17, b: 1, algn: 'ctr' });
  }
}

export const PPTX_LAYOUTS = {
  magenta: pptMagenta,
  lime: pptLime,
  emerald: pptEmerald,
  sunny: pptSunny,
  sage: pptSage
};
