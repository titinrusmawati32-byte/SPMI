/* ===== 5 MESIN LAYOUT HTML BERBEDA UNTUK STUDIO PRESENTASI & MODE TAYANG ===== */
import { BULAN_PENDEK, SNP_SHORT } from './config.js';
import { esc, rp, fmt, short, guessJadwalMask } from './pbd-doc.js';

const scoreNum = v => {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  const m = /-?\d+(?:[.,]\d+)?/.exec(String(v ?? '').trim());
  if (!m) return null;
  const r = m[0];
  if (r.includes(',') && r.includes('.')) return parseFloat(r.replace(/\./g, '').replace(',', '.'));
  return parseFloat(r.replace(',', '.'));
};

const photoBox = (url, label) => url
  ? `<img src="${url}" alt="${esc(label)}" class="dk-photo">`
  : `<div class="dk-photo-ph"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><b>${esc(label)}</b><span>Klik + Upload Foto</span></div>`;

const ICON_BOOK = `<svg viewBox="0 0 36 36" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8c4-2 9-2 14 1 5-3 10-3 14-1v20c-4-2-9-2-14 1-5-3-10-3-14-1z"/><path d="M18 9v20"/></svg>`;
const ICON_STAR = `<svg viewBox="0 0 36 36" width="26" height="26" fill="currentColor"><path d="M18 3l4.5 9.2L33 13.7l-7.5 7.2 1.8 10.3L18 26.3l-9.3 4.9 1.8-10.3L3 13.7l10.5-1.5z"/></svg>`;
const ICON_TREND = `<svg viewBox="0 0 180 48" width="100%" height="44" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 40L58 26L108 32L168 8"/><path d="M150 6l18 2-6 18"/></svg>`;

const varsOf = T => `--dk-bg:#${T.bg};--dk-pri:#${T.pri};--dk-sec:#${T.sec};--dk-acc:#${T.acc};--dk-on-pri:#${T.onPri};--dk-on-sec:#${T.onSec};--dk-on-acc:#${T.onAcc};--dk-sub-pri:#${T.subOnPri};--dk-soft:#${T.soft};--dk-trk:#${T.barTrk};--dk-ink:#${T.ink};--dk-mut:#${T.mut};--dk-title:#${T.titleCol}`;

const tableHtml = (head, rows, cls = '') => `<div class="dk-tbl-wrap"><table class="dk-tbl ${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;

const rkjmRows = m => m.rkjm.slice(0, 8).map(r => `<tr><td>${esc(r.indikator)}</td><td class="c">${fmt(r.baseline)}</td><td class="c">${fmt(r.target1)}</td><td class="c">${fmt(r.target2)}</td><td class="c">${fmt(r.target3)}</td><td class="c">${fmt(r.target4)}</td></tr>`).join('') || '<tr><td colspan="6" class="c">Belum ada data RKJM.</td></tr>';
const snpRows = m => m.snpStats.map(x => `<tr><td>${esc(x.st)}</td><td class="c">${x.bList}</td><td class="c">${x.rList}</td><td class="c"><b>${x.jml}</b></td><td class="r">${rp(x.ang)}</td></tr>`).join('') + `<tr class="tot"><td><b>TOTAL</b></td><td class="c"><b>${m.rktBenahi.length}</b></td><td class="c"><b>${m.rktRutin.length}</b></td><td class="c"><b>${m.rkts.length}</b></td><td class="r"><b>${rp(m.totalArkas)}</b></td></tr>`;
const jadwalRows = m => m.rkts.slice(0, 9).map(r => {
  const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
  return `<tr><td>${esc(r.kegiatan.slice(0, 40))}</td><td class="c">${esc(SNP_SHORT[r.snp] || '-')}</td>${[...mask].map(b => `<td class="c ${b === '1' ? 'ck' : ''}">${b === '1' ? '✓' : ''}</td>`).join('')}</tr>`;
}).join('') || '<tr><td colspan="14" class="c">Belum ada kegiatan RKT.</td></tr>';

/* =========================================================================
 * TEMPLATE 2: ROYAL TECH POP (Tab Folder + Biru/Magenta + Dual-Series Bars)
 * ========================================================================= */
function renderMagenta(slideId, ctx, m, idx, total, photos, T) {
  const topTabs = `<div class="mg-top-tabs">
    <span class="t1">${esc((m.s.nama || 'SATUAN PENDIDIKAN').slice(0, 24))}</span>
    <span class="t2">PERENCANAAN PBD</span>
    <span class="t3">${esc(m.TA)}</span>
    <span class="mg-next">${idx === total - 1 ? 'SELESAI ✓' : `NEXT ${idx + 1}/${total} »`}</span>
  </div>`;
  const dots = `<div class="mg-dots"><i></i><i></i><i></i></div>`;
  let body = '';

  if (slideId === 'cover') {
    body = `<div class="mg-cover">
      <div class="mg-cov-left">
        <div class="mg-chev">»»»»»</div>
        <h1>LAPORAN<br><span>PBD</span> ${esc(ctx.rapor?.tahun || '')}</h1>
        <p>RKJM ${esc(m.periode)} • RKT • RKAS</p>
        <div class="mg-cov-cta">MULAI PRESENTASI »</div>
      </div>
      <div class="mg-cov-right">
        <div class="mg-cov-photo">${photoBox(photos.cover, 'Foto Utama Sekolah')}</div>
        <div class="mg-cov-meta"><b>${esc(m.s.nama || 'SEKOLAH')}</b><small>NPSN ${esc(m.s.npsn || '-')} • Status: ${esc(m.vStatus)}</small></div>
      </div>
    </div>`;
  } else if (slideId === 'profil_kpi') {
    body = `<div class="mg-head-bar"><h2>ANGKA KUNCI SEKOLAH</h2><small>${esc(m.s.nama || '')} • ${esc(m.TA)}</small></div>
      <div class="mg-split-lr">
        <div class="mg-pink-grid">
          <div class="mg-pk-card"><span>RATA-RATA SKOR</span><b>${m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-'}</b></div>
          <div class="mg-pk-card alt"><span>KEGIATAN RKT</span><b>${m.rkts.length}</b><small>${m.rktBenahi.length} Benahi · ${m.rktRutin.length} Rutin</small></div>
          <div class="mg-pk-card alt"><span>ANGGARAN ARKAS</span><b class="sm">${esc(rp(m.totalArkas))}</b></div>
          <div class="mg-pk-card"><span>VERIFIKASI</span><b>${esc(m.vStatus)}</b></div>
        </div>
        <div class="mg-photo-frame">${photoBox(photos.profil_kpi, 'Foto Profil Sekolah')}${dots}</div>
      </div>`;
  } else if (slideId === 'highlight6') {
    body = `<div class="mg-head-split"><div class="mg-head-pill"><h2>SOROTAN INDIKATOR</h2></div><p>6 capaian utama Rapor Pendidikan ${esc(ctx.rapor?.tahun || '')}</p></div>
      <div class="mg-hl-grid">${m.l1.slice(0, 6).map((ind, i) => `<div class="mg-hl-item ${i % 3 === 1 ? 'pink' : ''}">
        <div class="mg-hl-top"><b>${esc(ind.kode)}</b><span>${esc(short(ind.capaian))}</span></div>
        <div class="mg-hl-big">${esc(ind.skor || '-')}</div>
        <small>${esc(ind.nama)}</small>
      </div>`).join('') || '<div class="dk-empty">Belum ada data indikator.</div>'}</div>`;
  } else if (slideId === 'chart_rapor') {
    const show = m.scored.slice(0, 7);
    body = `<div class="mg-fin-head"><div class="mg-head-pill"><h2>PERFORMA RAPOR</h2></div>
        <div class="mg-fin-kpis"><div><small>Rata-rata</small><b>${fmt(Math.round(m.avg * 10) / 10)}</b></div><div><small>Indikator</small><b>${show.length}</b></div><div><small>Tahun</small><b>${esc(ctx.rapor?.tahun || '')}</b></div></div>
      </div>
      <div class="mg-legend"><span><i class="b"></i>Skor ${esc(ctx.rapor?.tahun || 'Kini')}</span><span><i class="p"></i>Tahun Lalu</span></div>
      <div class="mg-dual-bars">${show.map(ind => {
        const v1 = Math.max(4, Math.min(100, scoreNum(ind.skor) || 0));
        const v2 = Math.max(4, Math.min(100, scoreNum(ind.skor_lalu) || Math.round(v1 * 0.9)));
        return `<div class="mg-dcol bar-hover" data-tip="${esc(ind.kode + ' ' + ind.nama + ': ' + fmt(v1) + ' (Lalu: ' + fmt(v2) + ')')}">
          <div class="mg-dpair"><i class="b" style="height:${v1}%"></i><i class="p" style="height:${v2}%"></i></div>
          <small><b>${esc(ind.kode)}</b></small>
        </div>`;
      }).join('')}</div>`;
  } else if (slideId === 'pilar_rkt') {
    const pils = m.rkts.slice(0, 4);
    body = `<div class="mg-head-bar alt"><h2>HASIL & 4 PILAR RKT</h2><small>Pemetaan 8 SNP • ${esc(m.TA)}</small></div>
      <div class="mg-pil-rows">${[0, 1, 2, 3].map(i => {
        const r = pils[i];
        return `<div class="mg-pil-row ${i % 2 ? 'rev' : ''}">
          <div class="mg-pil-pic">${photoBox(photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), `Pilar ${i + 1}`)}</div>
          <div class="mg-pil-cap"><span>${esc(r ? (SNP_SHORT[r.snp] || `Pilar ${i + 1}`) : `Pilar ${i + 1}`)}</span><b>${esc(r ? r.kegiatan : 'Tambahkan kegiatan RKT')}</b><small>${esc(r ? `PIC: ${r.pic || '-'}` : '-')}</small></div>
        </div>`;
      }).join('')}</div>`;
  } else if (slideId === 'akar_benahi') {
    body = `<div class="mg-head-bar"><h2>AKAR MASALAH & BENAHI</h2><small>Prioritas utama dari Rapor Pendidikan</small></div>
      <div class="mg-outlook">
        <div class="mg-out-pink">${m.benahis.slice(0, 3).map((b, i) => `<div class="mg-out-row"><b>0${i + 1}</b><div><strong>${esc(b.identifikasi)}</strong><small>${esc(b.program)}</small></div></div>`).join('') || '<p>Belum ada data benahi.</p>'}</div>
        <div class="mg-out-right"><div class="mg-chev">»»»»»</div><div class="mg-out-card"><b>Fokus Akar Masalah</b><p>${esc(m.benahis[0]?.akar || 'Lengkapi tabel Benahi untuk menampilkan akar masalah utama.')}</p></div>${dots}</div>
      </div>`;
  } else if (slideId === 'rkjm') {
    body = `<div class="mg-head-bar"><h2>PROYEKSI RKJM 4 TAHUN</h2><small>Periode ${esc(m.periode)}</small></div>${tableHtml(['Indikator', 'Base', ...m.yrs], rkjmRows(m))}`;
  } else if (slideId === 'rkt_snp') {
    body = `<div class="mg-head-bar alt"><h2>REKAP RKT 8 SNP</h2><small>${m.rkts.length} Kegiatan • ${rp(m.totalArkas)}</small></div>${tableHtml(['SNP', 'Benahi', 'Rutin', 'Jml', 'Anggaran'], snpRows(m))}`;
  } else if (slideId === 'jadwal') {
    body = `<div class="mg-head-bar"><h2>JADWAL RKT 12 BULAN</h2><small>${esc(m.TA)}</small></div>${tableHtml(['Kegiatan', 'SNP', ...BULAN_PENDEK.map(b => b.slice(0, 3))], jadwalRows(m), 'mini')}`;
  } else if (slideId === 'anggaran') {
    const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
    body = `<div class="mg-fin-head"><div class="mg-head-pill"><h2>BELANJA ARKAS</h2></div>
        <div class="mg-fin-kpis"><div><small>Total</small><b>${esc(rp(m.totalArkas))}</b></div><div><small>Pagu BOS</small><b>${esc(m.pagu ? rp(m.pagu) : '-')}</b></div></div>
      </div>
      <div class="mg-dual-bars tight">${m.byBulan.map((x, i) => {
        const h = x.sum > 0 ? Math.max(8, Math.round(x.sum / maxS * 100)) : 4;
        return `<div class="mg-dcol bar-hover" data-tip="${esc(x.b + ': ' + rp(x.sum) + ' (' + x.cnt + ' item)')}">
          <div class="mg-dpair single"><i class="${i % 2 ? 'p' : 'b'}" style="height:${h}%"></i></div>
          <small><b>${x.short}</b></small>
        </div>`;
      }).join('')}</div>`;
  } else if (slideId === 'monev') {
    body = `<div class="mg-head-bar"><h2>MONITORING & VERIFIKASI</h2><small>${esc(m.s.nama || '')}</small></div>
      <div class="mg-split-lr"><div class="mg-mv-pink"><span>STATUS KECAMATAN</span><h3>${esc(m.vStatus.toUpperCase())}</h3><p>${esc(ctx.verifLatest?.catatan || 'Dokumen PBD siap diverifikasi atau dilaksanakan.')}</p><small>Pemeriksa: ${esc(ctx.verifLatest?.reviewer_nama || 'Admin Kec. Ambulu')}</small></div><div class="mg-photo-frame">${photoBox(photos.monev, 'Foto Monitoring')}</div></div>`;
  } else {
    body = `<div class="mg-close"><div class="mg-cl-left"><h1>TERIMA<br>KASIH</h1><p>Komitmen bersama peningkatan mutu ${esc(m.s.nama || '')} • ${esc(m.TA)}</p><small>${esc(m.s.kepala || '-')} • NIP. ${esc(m.s.nip_kepala || '-')}</small></div><div class="mg-cl-right"><div class="mg-cl-badge">PBD ✓</div>${dots}</div></div>`;
  }
  return `<div class="dk-slide tpl-magenta" style="${varsOf(T)}">${topTabs}<div class="mg-body">${body}</div></div>`;
}

/* =========================================================================
 * TEMPLATE 3: PROBLEM SOLVING (Lime Elektrik + Charcoal + Step Circles 01-05)
 * ========================================================================= */
function renderLime(slideId, ctx, m, idx, total, photos, T) {
  const nav = `<div class="lm-top"><span class="lm-tag">${esc((m.s.nama || 'SEKOLAH').toUpperCase())}</span><span class="lm-step">SLIDE <b>0${idx + 1}</b> / ${total}</span></div>`;
  let body = '';

  if (slideId === 'cover') {
    body = `<div class="lm-cover">
      <div class="lm-cov-top">
        <h1>PERENCANAAN <span>BERBASIS</span><br>DATA ${esc(ctx.rapor?.tahun || '')}</h1>
        <p>Perbaiki akar masalah, bukan gejalanya — RKJM, RKT &amp; ARKAS ${esc(m.TA)}</p>
        <div class="lm-cov-grid">
          <div class="lm-cov-badge"><b>${m.rkts.length}</b><small>Kegiatan RKT</small></div>
          <div class="lm-cov-badge lime"><b>${m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-'}</b><small>Skor Rata-rata</small></div>
          <div class="lm-cov-photo">${photoBox(photos.cover, 'Foto Utama Sekolah')}</div>
        </div>
      </div>
      <div class="lm-cov-foot"><span>NPSN ${esc(m.s.npsn || '-')}</span><span>Kec. Ambulu, Jember</span><span>Status: ${esc(m.vStatus)}</span></div>
    </div>`;
  } else if (slideId === 'profil_kpi') {
    body = `<h2 class="lm-h">MENGAPA <span>DATA INI</span> PENTING?</h2>
      <div class="lm-circles">
        <div class="lm-cir dk"><b>01</b><strong>${m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-'}</strong><small>Skor Rata-rata</small></div>
        <div class="lm-cir ol"><b>02</b><strong>${m.rkts.length}</strong><small>Total RKT</small></div>
        <div class="lm-cir lm"><b>03</b><strong>${m.nOk}/${m.nYa}</strong><small>Teranggarkan</small></div>
        <div class="lm-cir wh"><b>04</b><strong>${esc(m.vStatus)}</strong><small>Verifikasi</small></div>
      </div>
      <div class="lm-lime-strip"><div><b>Total Rencana Anggaran ARKAS:</b> ${esc(rp(m.totalArkas))}</div><div><b>Pagu BOS:</b> ${esc(m.pagu ? rp(m.pagu) : '-')}</div></div>`;
  } else if (slideId === 'highlight6') {
    body = `<h2 class="lm-h">SOROTAN <span>6 INDIKATOR</span> UTAMA</h2>
      <div class="lm-hl-list">${m.l1.slice(0, 6).map((ind, i) => `<div class="lm-hl-row">
        <div class="lm-hl-num ${i % 2 ? 'dk' : 'lm'}">${esc(ind.kode)}</div>
        <div class="lm-hl-nm"><b>${esc(ind.nama)}</b><small>${esc(short(ind.capaian))}</small></div>
        <div class="lm-hl-sc">${esc(ind.skor || '-')}</div>
      </div>`).join('') || '<div class="dk-empty">Belum ada data.</div>'}</div>`;
  } else if (slideId === 'chart_rapor') {
    const show = m.scored.slice(0, 6);
    body = `<div class="lm-chart-split">
      <div class="lm-chart-side"><h2 class="lm-h">CAPAIAN<br><span>RAPOR</span></h2><div class="lm-big-ring"><b>${fmt(Math.round(m.avg * 10) / 10)}</b><small>Rata-rata</small></div></div>
      <div class="lm-hbars">${show.map(ind => {
        const v = Math.max(5, Math.min(100, scoreNum(ind.skor) || 0));
        const bad = /^(Kurang|Di bawah|Jauh)/i.test(ind.capaian);
        return `<div class="lm-hbar bar-hover" data-tip="${esc(ind.kode + ' ' + ind.nama + ': ' + fmt(v))}">
          <div class="lm-hb-lbl"><b>${esc(ind.kode)}</b> ${esc(ind.nama.slice(0, 20))}</div>
          <div class="lm-hb-trk"><i class="${bad ? 'dk' : ''}" style="width:${v}%"></i></div>
          <div class="lm-hb-val">${fmt(v)}</div>
        </div>`;
      }).join('')}</div>
    </div>`;
  } else if (slideId === 'pilar_rkt') {
    const pils = m.rkts.slice(0, 4);
    body = `<h2 class="lm-h"><span>4 LANGKAH</span> PROGRAM RKT</h2>
      <div class="lm-steps">${[0, 1, 2, 3].map(i => {
        const r = pils[i], cls = ['dk', 'ol', 'lm', 'wh'][i];
        return `<div class="lm-step-card">
          <div class="lm-st-pic">${photoBox(photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), `Langkah ${i + 1}`)}</div>
          <div class="lm-st-num ${cls}">0${i + 1}</div>
          <b>${esc(r ? r.kegiatan : 'Kegiatan RKT')}</b>
          <small>${esc(r ? (SNP_SHORT[r.snp] || '-') : '-')}</small>
        </div>`;
      }).join('')}</div>`;
  } else if (slideId === 'akar_benahi') {
    body = `<div class="lm-why-split">
      <div class="lm-why-left"><h1>MENGAPA?</h1><p>Gali akar masalah terdalam sebelum menentukan program benahi sekolah.</p><div class="lm-why-pills"><span>IDENTIFIKASI</span><span>REFLEKSI</span><span>BENAHI</span></div></div>
      <div class="lm-why-right">${m.benahis.slice(0, 4).map((b, i) => `<div class="lm-why-item"><b>0${i + 1}</b><div><strong>${esc(b.identifikasi)}</strong><small>${esc(b.akar)} → ${esc(b.program)}</small></div></div>`).join('') || '<p>Belum ada data benahi.</p>'}</div>
    </div>`;
  } else if (slideId === 'rkjm') {
    body = `<h2 class="lm-h">PROYEKSI <span>RKJM 4 TAHUN</span></h2>${tableHtml(['Indikator', 'Base', ...m.yrs], rkjmRows(m))}`;
  } else if (slideId === 'rkt_snp') {
    body = `<h2 class="lm-h">REKAP RKT <span>8 SNP</span></h2>${tableHtml(['SNP', 'Benahi', 'Rutin', 'Jml', 'Anggaran'], snpRows(m))}`;
  } else if (slideId === 'jadwal') {
    body = `<h2 class="lm-h">JADWAL <span>12 BULAN</span></h2>${tableHtml(['Kegiatan', 'SNP', ...BULAN_PENDEK.map(b => b.slice(0, 3))], jadwalRows(m), 'mini')}`;
  } else if (slideId === 'anggaran') {
    const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
    body = `<div class="lm-h-row"><h2 class="lm-h">ANGGARAN <span>ARKAS</span></h2><div class="lm-pill-dk">${esc(rp(m.totalArkas))}</div></div>
      <div class="lm-hbars grid2">${m.byBulan.map(x => {
        const w = x.sum > 0 ? Math.max(6, Math.round(x.sum / maxS * 100)) : 2;
        return `<div class="lm-hbar bar-hover" data-tip="${esc(x.b + ': ' + rp(x.sum))}"><div class="lm-hb-lbl"><b>${x.short}</b></div><div class="lm-hb-trk"><i class="${x.sum > 0 ? '' : 'off'}" style="width:${w}%"></i></div><div class="lm-hb-val">${x.sum > 0 ? Math.round(x.sum / 100000) / 10 + 'jt' : '-'}</div></div>`;
      }).join('')}</div>`;
  } else if (slideId === 'monev') {
    body = `<h2 class="lm-h">EVALUASI &amp; <span>VERIFIKASI</span></h2>
      <div class="lm-mv-grid"><div class="lm-mv-box"><small>STATUS KECAMATAN</small><b>${esc(m.vStatus.toUpperCase())}</b><p>${esc(ctx.verifLatest?.catatan || 'Dokumen siap dievaluasi & dilaksanakan.')}</p></div><div class="lm-mv-pic">${photoBox(photos.monev, 'Foto Monitoring')}</div></div>`;
  } else {
    body = `<div class="lm-close"><div class="lm-cl-top"><h1><span>TERIMA</span> KASIH<br>DAN MARI WUJUDKAN</h1><div class="lm-cl-num">✓</div></div><div class="lm-cl-bar"><div><b>01 / SIAPA</b><small>${esc(m.s.kepala || '-')}</small></div><div><b>02 / LEMBAGA</b><small>${esc(m.s.nama || '-')}</small></div><div><b>03 / TAHUN</b><small>${esc(m.TA)}</small></div></div></div>`;
  }
  return `<div class="dk-slide tpl-lime" style="${varsOf(T)}"><div class="lm-wrap">${nav}${body}</div></div>`;
}

/* =========================================================================
 * TEMPLATE 4: EMERALD DINAS (Diagonal Polygon + Ribbon Header + Timeline)
 * ========================================================================= */
function renderEmerald(slideId, ctx, m, idx, total, photos, T) {
  const hdr = (t, s) => `<div class="em-hdr"><div><h2>${t}</h2></div><small>${esc(s)}</small></div>`;
  let body = '';

  if (slideId === 'cover') {
    body = `<div class="em-cover">
      <div class="em-cov-left">
        <span class="em-badge">${esc((m.s.nama || 'SEKOLAH').toUpperCase())}</span>
        <h1>PROPOSAL &amp;<br>LAPORAN PBD<br>${esc(ctx.rapor?.tahun || '')}</h1>
        <p>RKJM ${esc(m.periode)} • RKT • RKAS ${esc(m.TA)}</p>
        <div class="em-cov-pill">Status Verifikasi: ${esc(m.vStatus)}</div>
      </div>
      <div class="em-cov-slash"></div>
      <div class="em-cov-right">${photoBox(photos.cover, 'Foto Gedung / Kegiatan Sekolah')}</div>
    </div>`;
  } else if (slideId === 'profil_kpi') {
    body = `${hdr('Tujuan & Angka Kunci', `${m.s.nama || ''} • ${m.TA}`)}
      <div class="em-obj-grid">
        <div class="em-obj-bar">
          <div class="em-obj-item"><i>${ICON_STAR}</i><b>${m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-'}</b><span>Rata-rata Rapor</span></div>
          <div class="em-obj-item"><i>${ICON_BOOK}</i><b>${m.rkts.length}</b><span>Kegiatan RKT</span></div>
          <div class="em-obj-item"><i>${ICON_STAR}</i><b>${esc(rp(m.totalArkas))}</b><span>Total ARKAS</span></div>
        </div>
        <div class="em-obj-side">${photoBox(photos.profil_kpi, 'Foto Profil Sekolah')}</div>
      </div>`;
  } else if (slideId === 'highlight6') {
    body = `${hdr('Capaian Indikator Utama', `Rapor Pendidikan ${ctx.rapor?.tahun || ''}`)}
      <div class="em-hl-grid">${m.l1.slice(0, 6).map(ind => `<div class="em-hl-card"><div class="em-hl-l"><b>${esc(ind.kode)}</b><span>${esc(short(ind.capaian))}</span></div><div class="em-hl-r"><strong>${esc(ind.skor || '-')}</strong><small>${esc(ind.nama)}</small></div></div>`).join('')}</div>`;
  } else if (slideId === 'chart_rapor') {
    const show = m.scored.slice(0, 7);
    body = `${hdr('Analisis Capaian Rapor', `Skor ${ctx.rapor?.tahun || ''} vs target mutu`)}
      <div class="em-res-split">
        <div class="em-res-chart">${show.map(ind => {
          const v = Math.max(5, Math.min(100, scoreNum(ind.skor) || 0));
          return `<div class="em-col bar-hover" data-tip="${esc(ind.kode + ' ' + ind.nama + ': ' + fmt(v))}"><small>${fmt(v)}</small><div class="em-trk"><i style="height:${v}%"></i></div><b>${esc(ind.kode)}</b></div>`;
        }).join('')}</div>
        <div class="em-res-list">${show.slice(0, 4).map(i => `<div><b>✓ ${esc(i.kode)}</b><span>${esc(i.nama.slice(0, 22))} — ${esc(short(i.capaian))}</span></div>`).join('')}</div>
      </div>`;
  } else if (slideId === 'pilar_rkt') {
    const pils = m.rkts.slice(0, 4);
    body = `${hdr('Ruang Lingkup 4 Pilar RKT', `Tahun Ajaran ${m.TA}`)}
      <div class="em-node-line">${[0, 1, 2, 3].map(i => `<div><span class="em-dot"></span><b>${esc(pils[i] ? (SNP_SHORT[pils[i].snp] || `Pilar ${i + 1}`) : `Pilar ${i + 1}`)}</b></div>`).join('')}</div>
      <div class="em-pil-cards">${[0, 1, 2, 3].map(i => {
        const r = pils[i];
        return `<div class="em-pcard"><div class="em-ppic">${photoBox(photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), `Pilar ${i + 1}`)}</div><b>${esc(r ? r.kegiatan : 'Kegiatan RKT')}</b><small>${esc(r ? `PIC: ${r.pic || '-'}` : '-')}</small></div>`;
      }).join('')}</div>`;
  } else if (slideId === 'akar_benahi') {
    body = `${hdr('Risiko & Strategi Benahi', 'Analisis Akar Masalah Rapor Pendidikan')}
      <div class="em-risk-grid">
        <div class="em-rk dk"><h3>IDENTIFIKASI &amp; AKAR</h3>${m.benahis.slice(0, 4).map(b => `<p><b>${esc(b.identifikasi)}</b><br>${esc(b.akar)}</p>`).join('') || '<p>Belum ada data.</p>'}</div>
        <div class="em-rk lt"><h3>PROGRAM BENAHI</h3>${m.benahis.slice(0, 4).map(b => `<p><b>✓ ${esc(b.program)}</b></p>`).join('') || '<p>Belum ada data.</p>'}</div>
      </div>`;
  } else if (slideId === 'rkjm') {
    body = `${hdr('Timeline Proyeksi RKJM 4 Tahun', m.periode)}${tableHtml(['Indikator', 'Base', ...m.yrs], rkjmRows(m))}`;
  } else if (slideId === 'rkt_snp') {
    body = `${hdr('Rincian RKT per 8 SNP', `${m.rkts.length} Kegiatan`)} ${tableHtml(['SNP', 'Benahi', 'Rutin', 'Jml', 'Anggaran'], snpRows(m))}`;
  } else if (slideId === 'jadwal') {
    body = `${hdr('Jadwal Pelaksanaan 12 Bulan', m.TA)}${tableHtml(['Kegiatan', 'SNP', ...BULAN_PENDEK.map(b => b.slice(0, 3))], jadwalRows(m), 'mini')}`;
  } else if (slideId === 'anggaran') {
    const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
    body = `${hdr('Rincian Belanja ARKAS', `Total: ${rp(m.totalArkas)}`)}
      <div class="em-bud-bars">${m.byBulan.map(x => {
        const h = x.sum > 0 ? Math.max(8, Math.round(x.sum / maxS * 100)) : 4;
        return `<div class="em-col bar-hover" data-tip="${esc(x.b + ': ' + rp(x.sum))}"><small>${x.sum > 0 ? Math.round(x.sum / 100000) / 10 + 'jt' : '-'}</small><div class="em-trk"><i class="${x.sum > 0 ? '' : 'off'}" style="height:${h}%"></i></div><b>${x.short}</b></div>`;
      }).join('')}</div>`;
  } else if (slideId === 'monev') {
    body = `${hdr('Dampak, Monitoring & Verifikasi', `Status: ${m.vStatus}`)}
      <div class="em-mv-split"><div class="em-mv-left"><small>STATUS VERIFIKASI</small><h3>${esc(m.vStatus.toUpperCase())}</h3><p>${esc(ctx.verifLatest?.catatan || 'Dokumen lengkap dan siap ditindaklanjuti.')}</p></div><div class="em-mv-right">${photoBox(photos.monev, 'Foto Monitoring')}</div></div>`;
  } else {
    body = `<div class="em-cover close"><div class="em-cov-left"><span class="em-badge">${esc((m.s.nama || 'SEKOLAH').toUpperCase())}</span><h1>TERIMA<br>KASIH</h1><p>Kepala Sekolah: ${esc(m.s.kepala || '-')} • NIP. ${esc(m.s.nip_kepala || '-')}</p><div class="em-cov-pill">Tahun Ajaran ${esc(m.TA)}</div></div><div class="em-cov-slash"></div><div class="em-cov-right">${photoBox(photos.cover, 'Foto Sekolah')}</div></div>`;
  }
  return `<div class="dk-slide tpl-emerald" style="${varsOf(T)}"><div class="em-wrap">${body}<div class="em-foot"><span>SIPBD Ambulu • ${esc(m.TA)}</span><span>${idx + 1} / ${total}</span></div></div></div>`;
}

/* =========================================================================
 * TEMPLATE 5: DENIM SUNNY (Ceria SD • Buku Catatan Spiral • Biru & Kuning)
 * ========================================================================= */
function renderSunny(slideId, ctx, m, idx, total, photos, T) {
  const secBar = `<div class="sn-nav">
    <span class="${idx === 0 ? 'on' : ''}">INTRO</span>
    <span class="${idx >= 1 && idx <= 3 ? 'on' : ''}">DATA</span>
    <span class="${idx >= 4 && idx <= 8 ? 'on' : ''}">RKT</span>
    <span class="${idx >= 9 ? 'on' : ''}">PENUTUP</span>
    <b>${idx + 1}/${total}</b>
  </div>`;
  const holes = `<div class="sn-holes"><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
  let body = '';

  if (slideId === 'cover') {
    body = `<div class="sn-cover">
      <div class="sn-cov-paper">${holes}<div class="sn-tape"></div>
        <span class="sn-pill">★ PBD ${esc(ctx.rapor?.tahun || '')}</span>
        <h1>LAPORAN <span>PBD</span><br>CERIA</h1>
        <p>${esc(m.s.nama || 'SATUAN PENDIDIKAN')}</p>
        <small>NPSN ${esc(m.s.npsn || '-')} • ${esc(m.TA)}</small>
      </div>
      <div class="sn-cov-side"><div class="sn-cov-pic">${photoBox(photos.cover, 'Foto Utama Sekolah')}</div><div class="sn-sticker">${ICON_BOOK}<b>${m.rkts.length} RKT</b></div></div>
    </div>`;
  } else if (slideId === 'profil_kpi') {
    body = `<div class="sn-title"><h2>YUK LIHAT <span>ANGKA KUNCI!</span></h2></div>
      <div class="sn-kpi-row">
        <div class="sn-note">${holes}<b>${m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-'}</b><span>Rata-rata Rapor</span></div>
        <div class="sn-note yel">${holes}<b>${m.rkts.length}</b><span>Kegiatan RKT</span></div>
        <div class="sn-note blu">${holes}<b class="sm">${esc(rp(m.totalArkas))}</b><span>Total ARKAS</span></div>
        <div class="sn-note">${holes}<b>${esc(m.vStatus)}</b><span>Status Verif</span></div>
      </div>`;
  } else if (slideId === 'highlight6') {
    body = `<div class="sn-title"><h2>SOROTAN <span>6 INDIKATOR</span></h2></div>
      <div class="sn-hl-grid">${m.l1.slice(0, 6).map((ind, i) => `<div class="sn-hl ${i % 2 ? 'yel' : ''}"><b>${esc(ind.kode)}</b><strong>${esc(ind.skor || '-')}</strong><small>${esc(ind.nama)}</small></div>`).join('')}</div>`;
  } else if (slideId === 'chart_rapor') {
    const show = m.scored.slice(0, 7);
    body = `<div class="sn-title"><h2>GRAFIK <span>RAPOR PENDIDIKAN</span></h2></div>
      <div class="sn-board">${holes}<div class="sn-bars">${show.map((ind, i) => {
        const v = Math.max(8, Math.min(100, scoreNum(ind.skor) || 0));
        return `<div class="sn-bcol bar-hover" data-tip="${esc(ind.kode + ' ' + ind.nama + ': ' + fmt(v))}"><small>${fmt(v)}</small><div class="sn-trk"><i class="${i % 2 ? 'yel' : ''}" style="height:${v}%"></i></div><b>${esc(ind.kode)}</b></div>`;
      }).join('')}</div></div>`;
  } else if (slideId === 'pilar_rkt') {
    const pils = m.rkts.slice(0, 4);
    body = `<div class="sn-title"><h2>4 LANGKAH <span>HEBAT RKT</span></h2></div>
      <div class="sn-pil-grid">${[0, 1, 2, 3].map(i => {
        const r = pils[i];
        return `<div class="sn-pcard">${holes}<div class="sn-pnum">0${i + 1}</div><div class="sn-ppic">${photoBox(photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), `Foto ${i + 1}`)}</div><b>${esc(r ? r.kegiatan : 'Kegiatan RKT')}</b></div>`;
      }).join('')}</div>`;
  } else if (slideId === 'akar_benahi') {
    body = `<div class="sn-title"><h2>KENAPA &amp; <span>SOLUSINYA?</span></h2></div>
      <div class="sn-ab-grid">${m.benahis.slice(0, 4).map((b, i) => `<div class="sn-ab-card ${i % 3 === 0 ? 'blu' : 'yel'}"><span>#${i + 1} ${esc(b.identifikasi)}</span><b>${esc(b.program)}</b><small>${esc(b.akar)}</small></div>`).join('') || '<div class="dk-empty">Belum ada data benahi.</div>'}</div>`;
  } else if (slideId === 'rkjm') {
    body = `<div class="sn-title"><h2>TARGET <span>RKJM 4 TAHUN</span></h2></div>${tableHtml(['Indikator', 'Base', ...m.yrs], rkjmRows(m))}`;
  } else if (slideId === 'rkt_snp') {
    body = `<div class="sn-title"><h2>REKAP <span>8 SNP</span></h2></div>${tableHtml(['SNP', 'Benahi', 'Rutin', 'Jml', 'Anggaran'], snpRows(m))}`;
  } else if (slideId === 'jadwal') {
    body = `<div class="sn-title"><h2>KALENDER <span>12 BULAN</span></h2></div>${tableHtml(['Kegiatan', 'SNP', ...BULAN_PENDEK.map(b => b.slice(0, 3))], jadwalRows(m), 'mini')}`;
  } else if (slideId === 'anggaran') {
    const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
    body = `<div class="sn-title"><h2>BELANJA <span>ARKAS (${esc(rp(m.totalArkas))})</span></h2></div>
      <div class="sn-board">${holes}<div class="sn-bars tight">${m.byBulan.map((x, i) => {
        const h = x.sum > 0 ? Math.max(8, Math.round(x.sum / maxS * 100)) : 4;
        return `<div class="sn-bcol bar-hover" data-tip="${esc(x.b + ': ' + rp(x.sum))}"><small>${x.sum > 0 ? Math.round(x.sum / 100000) / 10 + 'jt' : '-'}</small><div class="sn-trk"><i class="${i % 2 ? 'yel' : ''}" style="height:${h}%"></i></div><b>${x.short}</b></div>`;
      }).join('')}</div></div>`;
  } else if (slideId === 'monev') {
    body = `<div class="sn-title"><h2>CEK &amp; <span>VERIFIKASI</span></h2></div>
      <div class="sn-mv-split"><div class="sn-note blu">${holes}<small>STATUS KECAMATAN</small><b>${esc(m.vStatus.toUpperCase())}</b><p>${esc(ctx.verifLatest?.catatan || 'Mantap & siap dilaksanakan!')}</p></div><div class="sn-mv-pic">${photoBox(photos.monev, 'Foto Monitoring')}</div></div>`;
  } else {
    body = `<div class="sn-quote">${holes}<div class="sn-qmark">“</div><h1>TERIMA KASIH!<br><span>SEMANGAT MAJU BERSAMA</span></h1><p>${esc(m.s.nama || '')} • ${esc(m.s.kepala || '-')} • ${esc(m.TA)}</p></div>`;
  }
  return `<div class="dk-slide tpl-sunny" style="${varsOf(T)}"><div class="sn-wrap">${secBar}${body}</div></div>`;
}

/* =========================================================================
 * TEMPLATE 6: SCRAPBOOK SAGE (Krem Hangat • Selotip • Polaroid • Panah Tren)
 * ========================================================================= */
function renderSage(slideId, ctx, m, idx, total, photos, T) {
  const holes = `<div class="sg-holes"><i></i><i></i><i></i><i></i><i></i></div>`;
  let body = '';

  if (slideId === 'cover') {
    body = `<div class="sg-cover">
      <div class="sg-tape t1"></div><div class="sg-tape t2"></div>
      <div class="sg-cov-card">
        <span class="sg-chip">PERENCANAAN BERBASIS DATA • ${esc(m.TA)}</span>
        <h1>Memahami Data<br>&amp; Memajukan Sekolah</h1>
        <p>${esc(m.s.nama || 'SATUAN PENDIDIKAN')} • NPSN ${esc(m.s.npsn || '-')}</p>
        <div class="sg-cov-sub">Status Verifikasi: <b>${esc(m.vStatus)}</b></div>
      </div>
      <div class="sg-polaroid">${photoBox(photos.cover, 'Foto Utama Sekolah')}</div>
    </div>`;
  } else if (slideId === 'profil_kpi') {
    body = `<div class="sg-split-h">
      <div class="sg-left-pad">${holes}<h2>Membangun Mutu<br>dari Data Nyata</h2>
        <div class="sg-kpi-pair"><div><b>${m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-'}</b><span>Rata-rata Rapor</span></div><div><b>${m.rkts.length}</b><span>Kegiatan RKT</span></div><div><b class="sm">${esc(rp(m.totalArkas))}</b><span>Total ARKAS</span></div><div><b>${m.nOk}/${m.nYa}</b><span>Teranggarkan</span></div></div>
      </div>
      <div class="sg-pol-wrap"><div class="sg-tape p1"></div><div class="sg-polaroid flat">${photoBox(photos.profil_kpi, 'Foto Profil Sekolah')}</div></div>
    </div>`;
  } else if (slideId === 'highlight6') {
    body = `<div class="sg-hd"><h2>6 Sorotan Indikator Utama</h2><p>Rapor Pendidikan ${esc(ctx.rapor?.tahun || '')}</p></div>
      <div class="sg-hl-grid">${m.l1.slice(0, 6).map((ind, i) => `<div class="sg-hl ${i % 3 === 1 ? 'sage' : ''}"><small>${esc(ind.kode)}</small><b>${esc(ind.skor || '-')}</b><span>${esc(ind.nama)}</span></div>`).join('')}</div>`;
  } else if (slideId === 'chart_rapor') {
    const show = m.scored.slice(0, 7);
    body = `<div class="sg-hd"><h2>Grafik Tren Capaian Rapor</h2><p>Arahkan kursor ke batang untuk detail nilai</p></div>
      <div class="sg-chart-area">
        <div class="sg-trend">${ICON_TREND}</div>
        <div class="sg-bars">${show.map(ind => {
          const v = Math.max(8, Math.min(100, scoreNum(ind.skor) || 0));
          const bad = /^(Kurang|Di bawah|Jauh)/i.test(ind.capaian);
          return `<div class="sg-bcol bar-hover" data-tip="${esc(ind.kode + ' ' + ind.nama + ': ' + fmt(v))}"><small>${fmt(v)}</small><div class="sg-trk"><i class="${bad ? 'pink' : ''}" style="height:${v}%"></i></div><b>${esc(ind.kode)}</b></div>`;
        }).join('')}</div>
      </div>`;
  } else if (slideId === 'pilar_rkt') {
    const pils = m.rkts.slice(0, 4);
    body = `<div class="sg-hd"><h2>4 Pilar Program RKT</h2><p>Catatan dokumentasi tiap pilar (${esc(m.TA)})</p></div>
      <div class="sg-pil-row">${[0, 1, 2, 3].map(i => {
        const r = pils[i];
        return `<div class="sg-pol-card"><div class="sg-tape mini"></div><div class="sg-pol-img">${photoBox(photos[`pilar_${i}`] || (i === 0 ? photos.pilar_rkt : ''), `Pilar ${i + 1}`)}</div><b>${esc(r ? r.kegiatan : 'Kegiatan RKT')}</b></div>`;
      }).join('')}</div>`;
  } else if (slideId === 'akar_benahi') {
    body = `<div class="sg-hd"><h2>Prioritas Akar &amp; Benahi</h2><p>Fokus perbaikan layanan pendidikan</p></div>
      <div class="sg-ab-pad">${holes}${m.benahis.slice(0, 4).map((b, i) => `<div class="sg-ab-row"><i>${i + 1}</i><div><b>${esc(b.identifikasi)} — ${esc(b.program)}</b><small>Akar: ${esc(b.akar)}</small></div></div>`).join('') || '<p>Belum ada data benahi.</p>'}</div>`;
  } else if (slideId === 'rkjm') {
    body = `<div class="sg-hd"><h2>Proyeksi RKJM 4 Tahun</h2><p>${esc(m.periode)}</p></div>${tableHtml(['Indikator', 'Base', ...m.yrs], rkjmRows(m))}`;
  } else if (slideId === 'rkt_snp') {
    body = `<div class="sg-hd"><h2>Rekap RKT 8 SNP</h2><p>${m.rkts.length} Kegiatan</p></div>${tableHtml(['SNP', 'Benahi', 'Rutin', 'Jml', 'Anggaran'], snpRows(m))}`;
  } else if (slideId === 'jadwal') {
    body = `<div class="sg-hd"><h2>Jadwal 12 Bulan</h2><p>${esc(m.TA)}</p></div>${tableHtml(['Kegiatan', 'SNP', ...BULAN_PENDEK.map(b => b.slice(0, 3))], jadwalRows(m), 'mini')}`;
  } else if (slideId === 'anggaran') {
    const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
    body = `<div class="sg-hd"><h2>Rencana Belanja ARKAS</h2><p>Total: ${esc(rp(m.totalArkas))}</p></div>
      <div class="sg-chart-area"><div class="sg-bars tight">${m.byBulan.map((x, i) => {
        const h = x.sum > 0 ? Math.max(8, Math.round(x.sum / maxS * 100)) : 4;
        return `<div class="sg-bcol bar-hover" data-tip="${esc(x.b + ': ' + rp(x.sum))}"><small>${x.sum > 0 ? Math.round(x.sum / 100000) / 10 + 'jt' : '-'}</small><div class="sg-trk"><i class="${i % 2 ? 'pink' : ''}" style="height:${h}%"></i></div><b>${x.short}</b></div>`;
      }).join('')}</div></div>`;
  } else if (slideId === 'monev') {
    body = `<div class="sg-split-h"><div class="sg-left-pad">${holes}<h2>Monitoring &amp; Verifikasi</h2><span class="sg-chip">${esc(m.vStatus.toUpperCase())}</span><p>${esc(ctx.verifLatest?.catatan || 'Dokumen lengkap dan siap dilaksanakan bersama.')}</p></div><div class="sg-pol-wrap"><div class="sg-tape p1"></div><div class="sg-polaroid flat">${photoBox(photos.monev, 'Foto Monitoring')}</div></div></div>`;
  } else {
    body = `<div class="sg-close"><div class="sg-tape t1"></div><div class="sg-cl-icon">${ICON_BOOK}</div><div><h1>TERIMA KASIH<br>BANYAK!</h1><p>${esc(m.s.nama || '')} • ${esc(m.s.kepala || '-')}</p><small>Tahun Ajaran ${esc(m.TA)} • Kec. Ambulu, Jember</small></div></div>`;
  }
  return `<div class="dk-slide tpl-sage" style="${varsOf(T)}"><div class="sg-wrap">${body}<div class="sg-pg">${idx + 1}/${total}</div></div></div>`;
}

export const HTML_LAYOUTS = {
  magenta: renderMagenta,
  lime: renderLime,
  emerald: renderEmerald,
  sunny: renderSunny,
  sage: renderSage
};
