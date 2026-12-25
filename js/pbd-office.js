/* ===== EKSPOR WORD (.DOCX), POWERPOINT MORPH (.PPTX) & STUDIO PRESENTASI ===== */
import { TEKS, BULAN, BULAN_PENDEK, SNP_LIST, SNP_SHORT } from './config.js';
import { esc, rp, fmt, ta, num, tgl, baris, kode, short, validLogo, delta, jadwalText, guessJadwalMask } from './pbd-doc.js';
import { zipWrite } from './pbd-export.js';
import { HTML_LAYOUTS } from './ppt-html.js';
import { PPTX_LAYOUTS } from './ppt-pptx.js';

const ENC = new TextEncoder();
const xEsc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const xmlBytes = s => ENC.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + s);
const px = n => Math.round(Number(n) * 9525); // 1280x720 virtual px -> 16:9 EMU (12192000 x 6858000)
const pt = n => Math.round(Number(n) * 100);
const zipEntry = (name, bytes) => ({
  name,
  nameBytes: ENC.encode(name),
  verMade: 20, verNeed: 20, flags: 0x0800,
  method: 0, modTime: 0, modDate: 0x5421,
  crc: 0, compSize: 0, uncompSize: 0,
  intAttr: 0, extAttr: 0,
  cdExtra: new Uint8Array(0),
  cmtBytes: new Uint8Array(0),
  compData: new Uint8Array(0),
  modData: bytes instanceof Uint8Array ? bytes : ENC.encode(String(bytes))
});

function dataUrlToBytes(dataUrl) {
  const m = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) return null;
  const bin = atob(m[2]);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const ext = m[1] === 'jpg' ? 'jpeg' : m[1];
  return { bytes: u8, ext: ext === 'jpeg' ? 'jpg' : ext, mime: 'image/' + ext };
}

const scoreNum = v => {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  const s = String(v ?? '').trim();
  const m = /-?\d+(?:[.,]\d+)?/.exec(s);
  if (!m) return null;
  const raw = m[0];
  if (raw.includes(',') && raw.includes('.')) return parseFloat(raw.replace(/\./g, '').replace(',', '.'));
  if (raw.includes(',')) return parseFloat(raw.replace(',', '.'));
  return parseFloat(raw);
};
function summarize(ctx) {
  const s = ctx.sekolah || {}, dk = ctx.dok || {};
  const rkts = ctx.rkts || [], arkas = ctx.arkasRows || [], inds = ctx.inds || [], l1 = ctx.level1 || [];
  const benahis = ctx.benahis || [], rkjm = ctx.rkjmRows || [];
  const sumArkasBy = id => arkas.filter(a => a.rkt_id === id).reduce((t, a) => t + Number(a.total || 0), 0);
  const totalArkas = arkas.reduce((t, a) => t + Number(a.total || 0), 0);
  const rktBenahi = rkts.filter(r => (r.jenis || 'Benahi') === 'Benahi');
  const rktRutin = rkts.filter(r => r.jenis === 'Rutin');
  const nYa = rkts.filter(r => r.berbiaya === 'Ya').length;
  const nOk = rkts.filter(r => r.berbiaya === 'Ya' && sumArkasBy(r.id) > 0).length;
  const pagu = Number(s.pagu_bos || 0);
  const scored = l1.filter(i => scoreNum(i.skor) != null);
  const avg = scored.length ? scored.reduce((t, i) => t + (scoreNum(i.skor) || 0), 0) / scored.length : 0;
  const byBulan = BULAN.map((b, i) => ({
    b, short: BULAN_PENDEK[i],
    sum: arkas.filter(a => a.bulan === b).reduce((t, a) => t + Number(a.total || 0), 0),
    cnt: arkas.filter(a => a.bulan === b).length
  }));
  const snpStats = SNP_LIST.map(st => {
    const list = rkts.filter(r => r.snp === st);
    return {
      st, short: SNP_SHORT[st] || st,
      bList: list.filter(r => (r.jenis || 'Benahi') === 'Benahi').length,
      rList: list.filter(r => r.jenis === 'Rutin').length,
      jml: list.length,
      ang: list.reduce((t, r) => t + sumArkasBy(r.id), 0)
    };
  });
  const yrs = [0, 1, 2, 3].map(n => ta(ctx.tahunRKT + n));
  return { s, dk, rkts, arkas, inds, l1, benahis, rkjm, sumArkasBy, totalArkas, rktBenahi, rktRutin, nYa, nOk, pagu, scored, avg, byBulan, snpStats, yrs, TA: ta(ctx.tahunRKT), periode: `${yrs[0]} – ${yrs[3]}`, vStatus: ctx.verifLatest?.status || 'Draft' };
}

/* =====================================================================
 * KATALOG TEMPLATE PRESENTASI PBD (6 TEMPLATE SIAP PILIH + MORPH)
 * ===================================================================== */
export const PPT_TEMPLATES = [
  {
    id: 'cobalt', name: 'Interlock Cobalt', tag: 'Default • Modern',
    desc: 'Kanvas putih bersih, bentuk kobalt mengait, rel progres kanan & orb koral',
    bg: 'FFFFFF', pri: '3D4FE8', sec: '5665F5', acc: 'E6484D',
    onPri: 'FFFFFF', onSec: 'FFFFFF', onAcc: 'FFFFFF', subOnPri: 'DCE3FF',
    soft: 'F1F2F7', barTrk: 'DFE4F7', ink: '1C2138', mut: '6F748E', titleCol: '3D4FE8',
    swatch: ['#3D4FE8', '#5665F5', '#E6484D']
  },
  {
    id: 'magenta', name: 'Royal Tech Pop', tag: 'Enerjik • Tab',
    desc: 'Tab folder ala laporan tahunan, biru royal, kartu magenta & grafik dual-warna',
    bg: 'FFFFFF', pri: '2D4DE6', sec: 'ED5BA9', acc: 'EC4899',
    onPri: 'FFFFFF', onSec: 'FFFFFF', onAcc: 'FFFFFF', subOnPri: 'E0E6FF',
    soft: 'FDF2F8', barTrk: 'FBCFE8', ink: '1E2448', mut: '646C8C', titleCol: '2D4DE6',
    swatch: ['#2D4DE6', '#ED5BA9', '#FCE7F3']
  },
  {
    id: 'lime', name: 'Problem Solving', tag: 'Kontras • Tegas',
    desc: 'Aksen lime elektrik, blok hitam-zaitun kontras tinggi & nomor langkah 01–04',
    bg: 'FFFFFF', pri: 'B8F227', sec: '16191D', acc: '4B6319',
    onPri: '16191D', onSec: 'FFFFFF', onAcc: 'FFFFFF', subOnPri: '364415',
    soft: 'F3F4F6', barTrk: 'E5E7EB', ink: '16191D', mut: '525866', titleCol: '3D5312',
    swatch: ['#B8F227', '#4B6319', '#16191D']
  },
  {
    id: 'emerald', name: 'Emerald Dinas', tag: 'Formal • Geometris',
    desc: 'Hijau hutan formal, pita header dinas, sudut geometris & timeline progres',
    bg: 'FFFFFF', pri: '1B5E3A', sec: '76B947', acc: '2E7D4F',
    onPri: 'FFFFFF', onSec: '0F2D1C', onAcc: 'FFFFFF', subOnPri: 'D7EFE0',
    soft: 'EBF5EE', barTrk: 'D4EAD9', ink: '132A1C', mut: '4F6B59', titleCol: '1B5E3A',
    swatch: ['#1B5E3A', '#76B947', '#EBF5EE']
  },
  {
    id: 'sunny', name: 'Denim Sunny', tag: 'Ceria • Sekolah Dasar',
    desc: 'Biru denim & kuning hangat khas SD, kartu ala buku catatan & selotip ceria',
    bg: 'FFFDF2', pri: '2E5C9A', sec: 'F8DC48', acc: 'F59E0B',
    onPri: 'FFFFFF', onSec: '143A6B', onAcc: '143A6B', subOnPri: 'DDE8F8',
    soft: 'FFF5C0', barTrk: 'EAE2B7', ink: '143A6B', mut: '5B6B82', titleCol: '1E4680',
    swatch: ['#F8DC48', '#2E5C9A', '#FFF5C0']
  },
  {
    id: 'sage', name: 'Scrapbook Sage', tag: 'Pastel • Hangat',
    desc: 'Kertas krem lembut, hijau sage pastel, selotip diagonal & kartu spiral',
    bg: 'FBF9EE', pri: 'A9D582', sec: '2E5118', acc: 'F299B0',
    onPri: '233F12', onSec: 'FFFFFF', onAcc: '233F12', subOnPri: '365A1E',
    soft: 'EDF6E2', barTrk: 'DCEAC8', ink: '233F12', mut: '5C704D', titleCol: '2E5118',
    swatch: ['#A9D582', '#2E5118', '#F299B0']
  }
];
const getTpl = id => PPT_TEMPLATES.find(t => t.id === id) || PPT_TEMPLATES[0];

/* =====================================================================
 * DAFTAR SLIDE PRESENTASI PBD (12 SLIDE — INTERLOCK + MORPH)
 * ===================================================================== */
export const SLIDE_DEFS = [
  { id: 'cover', title: '1. Cover Interlock', sub: 'Judul PBD, sekolah & foto utama', locked: true, ringkas: true },
  { id: 'profil_kpi', title: '2. Angka Kunci Sekolah', sub: 'Grid biru-putih saling mengait', ringkas: true },
  { id: 'highlight6', title: '3. Sorotan Indikator Utama', sub: '6 capaian Rapor Pendidikan', ringkas: false },
  { id: 'chart_rapor', title: '4. Grafik Capaian Rapor', sub: 'Bar interaktif + skor tahun lalu', ringkas: true },
  { id: 'pilar_rkt', title: '5. 4 Pilar Program RKT', sub: '4 kartu pilar + slot foto', ringkas: true },
  { id: 'akar_benahi', title: '6. Matriks Akar & Benahi', sub: 'Layout silang 2×2 biru-putih', ringkas: true },
  { id: 'rkjm', title: '7. Proyeksi RKJM 4 Tahun', sub: 'Baseline & target tiap tahun', ringkas: false },
  { id: 'rkt_snp', title: '8. Rekap RKT per 8 SNP', sub: 'Benahi vs Rutin & anggaran', ringkas: false },
  { id: 'jadwal', title: '9. Jadwal Pelaksanaan 12 Bln', sub: 'Matriks bulan Jan–Des', ringkas: false },
  { id: 'anggaran', title: '10. Grafik Belanja ARKAS', sub: 'Belanja bulanan interaktif', ringkas: true },
  { id: 'monev', title: '11. Monitoring & Verifikasi', sub: 'Status Kecamatan & evaluasi', ringkas: false },
  { id: 'penutup', title: '12. Penutup & Komitmen', sub: 'Banner kobalt + segel centang', ringkas: true }
];

/* =====================================================================
 * BAGIAN 1: GENERATOR WORD (.DOCX) — WORDPROCESSINGML A4 PORTRAIT/LANDSCAPE
 * ===================================================================== */
export async function buildDocx(ctx) {
  const m = summarize(ctx);
  const { s, dk, yrs, TA, periode, rkts, rktBenahi, rktRutin, arkas, benahis, rkjm, inds, snpStats, sumArkasBy, totalArkas, pagu, nYa, nOk, vStatus } = m;
  const pv = k => (['nama', 'npsn', 'alamat', 'kepala', 'nip_kepala', 'komite', 'tim', 'pagu_bos'].includes(k) ? s[k] : dk[k]) ?? '';
  const kosong = v => String(v || '').trim() || '....................................';
  const fillT = str => String(str || '').replace(/\{periode\}/g, periode).replace(/\{ta\}/g, TA).replace(/\{tahun\}/g, ctx.rapor?.tahun || '').replace(/\{sekolah\}/g, s.nama || '....................').replace(/\{kabupaten\}/g, 'Kabupaten ' + (dk.kabupaten || 'Jember'));

  const W_FONT = 'Bookman Old Style';
  const rPr = (o = {}) => `<w:rPr><w:rFonts w:ascii="${W_FONT}" w:hAnsi="${W_FONT}" w:cs="${W_FONT}"/>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.u ? '<w:u w:val="single"/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : '<w:color w:val="000000"/>'}<w:sz w:val="${Math.round((o.sz || 10.5) * 2)}"/><w:szCs w:val="${Math.round((o.sz || 10.5) * 2)}"/></w:rPr>`;
  const run = (txt, o = {}) => `<w:r>${rPr(o)}<w:t xml:space="preserve">${xEsc(txt)}</w:t></w:r>`;
  const br = () => `<w:r><w:br/></w:r>`;
  const p = (inner, o = {}) => `<w:p><w:pPr>${o.jc ? `<w:jc w:val="${o.jc}"/>` : '<w:jc w:val="both"/>'}<w:spacing w:before="${o.before || 0}" w:after="${o.after ?? 100}" w:line="${o.line || 260}" w:lineRule="auto"/>${o.ind ? `<w:ind ${o.ind}/>` : ''}${o.keepNext ? '<w:keepNext/>' : ''}${o.pbdr ? `<w:pBdr>${o.pbdr}</w:pBdr>` : ''}${o.shd ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>` : ''}</w:pPr>${inner}</w:p>`;
  const h1 = (t1, t2) => p(`${run(t1, { b: 1, sz: 13 })}${t2 ? br() + run(t2, { b: 1, sz: 13 }) : ''}`, { jc: 'center', before: 120, after: 160, keepNext: 1 });
  const h2 = t => p(run(t, { b: 1, sz: 11.5 }), { jc: 'left', before: 160, after: 80, keepNext: 1 });
  const h3 = t => p(run(t, { b: 1, sz: 10.5 }), { jc: 'left', before: 120, after: 60, keepNext: 1 });
  const fromTeks = list => (list || []).map(([k, raw]) => {
    const t = fillT(raw);
    if (k === 'h') return h3(t);
    if (k === 'n') return p(run(t, { b: 1, sz: 10.5 }), { jc: 'left', before: 80, after: 40, keepNext: 1 });
    if (k === 'li') return p(run('•  ' + t, { sz: 10.5 }), { jc: 'both', ind: 'w:left="420" w:hanging="220"', after: 60 });
    return p(run(t, { sz: 10.5 }), { after: 90 });
  }).join('');
  const nomorList = list => list.map((t, i) => p(run(`${i + 1}.  ${t}`, { sz: 10.5 }), { jc: 'both', ind: 'w:left="420" w:hanging="260"', after: 60 })).join('');

  const tblBorders = '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/></w:tblBorders>';
  const noBorders = '<w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>';
  const tc = (txt, w, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.span ? `<w:gridSpan w:val="${o.span}"/>` : ''}${o.shd ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>` : ''}<w:vAlign w:val="${o.va || 'top'}"/><w:tcMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tcMar></w:tcPr>${p(run(txt, { b: o.b, sz: o.sz || 8.5 }), { jc: o.jc || 'left', after: 0, line: 220 })}</w:tc>`;
  const mkTable = (headers, rows, widthsPct, totalW, sz = 8.5) => {
    const ws = widthsPct.map(pc => Math.round(totalW * pc / 100));
    const headRow = `<w:tr><w:trPr><w:tblHeader/></w:trPr>${headers.map((h, i) => tc(h, ws[i], { b: 1, jc: 'center', va: 'center', shd: 'CEDFD5', sz })).join('')}</w:tr>`;
    const bodyRows = rows.length ? rows.map(row => `<w:tr>${row.map((cell, ci) => {
      const obj = (cell && typeof cell === 'object') ? cell : { v: cell };
      const wIdx = Math.min(ci, ws.length - 1);
      const cellW = obj.span ? ws.slice(wIdx, wIdx + obj.span).reduce((a, b) => a + b, 0) : ws[wIdx];
      return tc(obj.v ?? '', cellW, { ...obj, sz: obj.sz || sz });
    }).join('')}</w:tr>`).join('') : `<w:tr>${tc('Belum ada data', totalW, { span: ws.length, jc: 'center', sz })}</w:tr>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/>${tblBorders}<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${ws.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${headRow}${bodyRows}</w:tbl>` + p('', { after: 80 });
  };
  const signPair = (leftLines, rightLines, totalW) => {
    const half = Math.round(totalW / 2);
    const col = lines => `<w:tc><w:tcPr><w:tcW w:w="${half}" w:type="dxa"/></w:tcPr>${lines.map((l, i) => p(run(l.t, { b: l.b, u: l.u, sz: 10 }), { jc: 'center', after: i === 0 ? 720 : 20, line: 230 })).join('')}</w:tc>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/>${noBorders}</w:tblPr><w:tblGrid><w:gridCol w:w="${half}"/><w:gridCol w:w="${half}"/></w:tblGrid><w:tr>${col(leftLines)}${col(rightLines)}</w:tr></w:tbl>`;
  };
  const sectBreak = (land, pgFmt) => `<w:p><w:pPr><w:sectPr>${land ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:right="680" w:bottom="720" w:left="680" w:header="360" w:footer="360"/>' : '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="900" w:bottom="1080" w:left="1134" w:header="450" w:footer="450"/>'}${pgFmt ? `<w:pgNumType w:fmt="${pgFmt}" w:start="1"/>` : ''}</w:sectPr></w:pPr></w:p>`;
  const lastSect = land => `<w:sectPr>${land ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:right="680" w:bottom="720" w:left="680" w:header="360" w:footer="360"/>' : '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="900" w:bottom="1080" w:left="1134" w:header="450" w:footer="450"/>'}</w:sectPr>`;
  const pageBreak = () => `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;

  // Logo opsional di Cover
  const logoData = validLogo(s.logo) ? dataUrlToBytes(s.logo) : null;
  const mediaEntries = [];
  const docRels = [];
  let logoXml = '';
  if (logoData && logoData.ext !== 'webp') {
    mediaEntries.push(zipEntry(`word/media/logo.${logoData.ext}`, logoData.bytes));
    docRels.push(`<Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.${logoData.ext}"/>`);
    const emu = 1650000;
    logoXml = p(`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${emu}" cy="${emu}"/><wp:docPr id="1" name="Logo Sekolah"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="logo.${logoData.ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu}" cy="${emu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`, { jc: 'center', before: 400, after: 400 });
  }

  const PORT_W = 9872;
  const LAND_W = 15478;
  const vLatest = ctx.verifLatest || {};
  const vLogs = ctx.verifLogs || [];

  const body = [
    // COVER (portrait tanpa nomor)
    p(run('DOKUMEN', { b: 1, sz: 20 }), { jc: 'center', before: 1400, after: 80 }),
    p(run('PERENCANAAN BERBASIS DATA', { b: 1, sz: 20 }), { jc: 'center', after: 200 }),
    p(run('RKJM • RKT • RKAS', { b: 1, sz: 13 }), { jc: 'center', after: 40 }),
    p(run(`RAPOR PENDIDIKAN TAHUN ${ctx.rapor?.tahun || ''}`, { b: 1, sz: 13 }), { jc: 'center', after: 480 }),
    logoXml || p(run(' ', { sz: 12 }), { jc: 'center', before: 600, after: 600 }),
    p(run(String(s.nama || 'SATUAN PENDIDIKAN').toUpperCase(), { b: 1, sz: 15 }), { jc: 'center', before: 300, after: 60 }),
    p(run(`NPSN ${s.npsn || '-'}`, { sz: 11.5 }), { jc: 'center', after: 60 }),
    p(run(`TAHUN AJARAN ${periode}`, { b: 1, sz: 12 }), { jc: 'center', after: 1800 }),
    p(run(kosong(pv('pemda')).toUpperCase(), { b: 1, sz: 11 }), { jc: 'center', after: 20 }),
    p(run(kosong(pv('dinas')).toUpperCase(), { b: 1, sz: 11 }), { jc: 'center', after: 20 }),
    p(run([pv('alamat'), pv('desa'), pv('kecamatan')].filter(Boolean).join(', '), { sz: 10 }), { jc: 'center', after: 20 }),
    p(run(String(ctx.tahunRKT - 1), { b: 1, sz: 11 }), { jc: 'center', after: 0 }),
    sectBreak(false, 'lowerRoman'),

    // PENGESAHAN
    h1('LEMBAR PENGESAHAN'),
    p(run(`Berdasarkan Rapat Dewan Pendidik dan Tenaga Kependidikan beserta Komite Sekolah ${s.nama || ''}, Dokumen Perencanaan Berbasis Data (RKJM, RKT, dan RKAS) ${s.nama || ''} dinyatakan sah untuk digunakan sebagai pedoman penyelenggaraan sekolah Tahun Ajaran ${yrs[0]} s.d. ${yrs[3]}.`, { sz: 10.5 }), { jc: 'center', before: 240, after: 480 }),
    p(run(`Disahkan di : ${kosong(pv('tempat'))}`, { sz: 10.5 }), { jc: 'right', after: 20 }),
    p(run(`Pada tanggal : ${tgl(pv('tgl_pengesahan'))}`, { sz: 10.5 }), { jc: 'right', after: 400 }),
    signPair(
      [{ t: 'Ketua Komite Sekolah' }, { t: kosong(s.komite), b: 1, u: 1 }],
      [{ t: 'Kepala ' + (s.nama || 'Sekolah') }, { t: kosong(s.kepala), b: 1, u: 1 }, { t: 'NIP. ' + (s.nip_kepala || '........................') }],
      PORT_W
    ),
    pageBreak(),

    // VERIFIKASI
    h1('LEMBAR VERIFIKASI DOKUMEN PBD'),
    p(run(`${String(s.nama || '').toUpperCase()} — TAHUN AJARAN ${periode}`, { b: 1, sz: 10.5 }), { jc: 'center', after: 180 }),
    p(run(`Dokumen Perencanaan Berbasis Data Rapor Pendidikan ${s.nama || ''} telah diperiksa oleh Admin/Pembina Kecamatan Ambulu dengan aspek verifikasi Identifikasi, Refleksi, Benahi, RKJM, RKT (8 SNP, Indikator Keberhasilan, Jadwal 12 Bulan), dan RKAS/ARKAS.`, { sz: 10.5 }), { after: 180 }),
    mkTable(['Aspek', 'Keterangan'], [
      ['Status Verifikasi', { v: vStatus + (vLatest.created_at ? ` (${new Date(vLatest.created_at).toLocaleDateString('id-ID')})` : ''), b: 1 }],
      ['Periode Verifikasi', `${tgl(pv('tgl_verif_mulai'))} s.d. ${tgl(pv('tgl_verif_selesai'))}`],
      ['Pemeriksa', vLatest.reviewer_nama || pv('pengawas') || 'Admin Kecamatan Ambulu'],
      ['Catatan Verifikasi', vLatest.catatan || (vStatus === 'Disetujui' ? 'Dokumen telah sesuai dan siap dilaksanakan.' : 'Belum ada catatan revisi.')]
    ], [28, 72], PORT_W, 10),
    ...(vLogs.length > 1 ? [h3('Riwayat Verifikasi'), mkTable(['Tanggal', 'Status', 'Pemeriksa', 'Catatan'], vLogs.slice(0, 8).map(l => [new Date(l.created_at).toLocaleDateString('id-ID'), l.status, l.reviewer_nama, l.catatan || '-']), [18, 16, 22, 44], PORT_W, 8.5)] : []),
    p(run(`${kosong(pv('tempat'))}, ${tgl(pv('tgl_verif_selesai'))}`, { sz: 10 }), { jc: 'right', before: 300, after: 100 }),
    signPair([{ t: '' }], [{ t: 'Verifikator / Pengawas Pembina' }, { t: kosong(pv('pengawas')), b: 1, u: 1 }, { t: 'NIP. ' + (pv('nip_pengawas') || '........................') }], PORT_W),
    pageBreak(),

    // KATA PENGANTAR
    h1('KATA PENGANTAR'),
    fromTeks(TEKS.pengantar),
    nomorList(baris(pv('ucapan')).length ? baris(pv('ucapan')) : [
      `Kepala ${pv('dinas') || 'Dinas Pendidikan'}`,
      pv('pengawas') || 'Pengawas Pembina / Admin Kecamatan Ambulu',
      `${s.komite || 'Ketua Komite'} selaku Ketua Komite Sekolah, seluruh PTK, dan pihak yang berkontribusi`
    ]),
    fromTeks(TEKS.pengantar2),
    p(run(`${kosong(pv('tempat'))}, ${tgl(pv('tgl_pengesahan'))}`, { sz: 10.5 }), { jc: 'right', before: 240, after: 20 }),
    p(run('Tim Penyusun', { b: 1, sz: 10.5 }), { jc: 'right', after: 0 }),
    pageBreak(),

    // DAFTAR ISI (Ringkas siap perbarui otomatis di Word)
    h1('DAFTAR ISI'),
    ...[
      'Halaman Judul', 'Lembar Pengesahan', 'Lembar Verifikasi', 'Kata Pengantar',
      'BAB I  Pendahuluan (Rasional & Dasar Hukum)',
      'BAB II  Identifikasi, Refleksi, dan Benahi',
      `BAB III  Rencana Kerja Jangka Menengah (${periode})`,
      `BAB IV  Rencana Kerja Tahunan (RKT) & RKAS (${TA})`,
      'BAB V  Perencanaan Monitoring dan Evaluasi',
      'BAB VI  Penutup, Glosarium & Daftar Pustaka',
      'Lampiran  Dokumentasi Kegiatan (Siap Tempel Foto)'
    ].map(t => p(run(t, { sz: 10.5 }), { jc: 'left', after: 90, pbdr: '<w:bottom w:val="dotted" w:sz="4" w:space="2" w:color="999999"/>' })),
    p(run('Catatan: Anda dapat memperbarui nomor halaman otomatis melalui Microsoft Word (References → Table of Contents) jika ada penambahan foto/lampiran.', { i: 1, sz: 8.5, color: '555555' }), { jc: 'left', before: 240 }),
    sectBreak(false, 'decimal'),

    // BAB I
    h1('BAB I', 'PENDAHULUAN'),
    h2('A. Rasional'), fromTeks(TEKS.rasional),
    h2('B. Dasar Hukum'), fromTeks(TEKS.dasar),
    pageBreak(),

    // BAB II
    h1('BAB II', 'IDENTIFIKASI, REFLEKSI, DAN BENAHI'),
    fromTeks(TEKS.bab2),
    mkTable(
      ['No', 'Identifikasi Masalah', 'Capaian', 'Skor', 'Refleksi (L2)', 'Program Benahi', 'Kegiatan Benahi'],
      benahis.map((b, i) => [{ v: i + 1, jc: 'center' }, { v: b.identifikasi, b: 1 }, b.capaian, { v: b.skor, jc: 'center' }, b.akar, b.program, b.kegiatan]),
      [4, 16, 13, 7, 18, 20, 22], PORT_W, 7.5
    ),
    p(run(`Keterangan: skor dan capaian bersumber dari Rapor Pendidikan ${ctx.rapor?.tahun || ''} ${s.nama || ''}.`, { i: 1, sz: 8.5 }), { jc: 'left', after: 0 }),
    pageBreak(),

    // BAB III (Portrait: Visi Misi Tujuan)
    h1('BAB III', `RENCANA KERJA JANGKA MENENGAH ${periode}`),
    h2('A. Visi, Misi, dan Tujuan Sekolah'),
    fromTeks(TEKS.prinsip),
    h3('1. Visi Sekolah'), fromTeks(TEKS.visiIntro),
    p(run(`“${kosong(pv('visi'))}”`, { b: 1, sz: 11 }), { jc: 'center', before: 80, after: 140, shd: 'F4F8F6' }),
    h3('2. Misi Sekolah'), fromTeks(TEKS.misiIntro), nomorList(baris(pv('misi'))),
    h3('3. Tujuan Sekolah'), fromTeks(TEKS.tujuanIntro), nomorList(baris(pv('tujuan'))),
    ...(baris(pv('target_tujuan')).length ? [h3('4. Target Capaian Tujuan (Jangka Menengah)'), nomorList(baris(pv('target_tujuan')))] : []),
    sectBreak(false),

    // BAB III.B & BAB IV (LANDSCAPE agar tabel lebar rapi!)
    h2('B. Matriks Rencana Kerja Jangka Menengah (4 Tahun)'),
    fromTeks(TEKS.rkjm),
    mkTable(
      ['No', 'Masalah', 'Capaian', 'Skor', 'Akar Masalah', 'Program Benahi / RKJM', ...yrs],
      benahis.map((b, i) => [{ v: i + 1, jc: 'center' }, { v: b.identifikasi, b: 1 }, b.capaian, { v: b.skor, jc: 'center' }, b.akar, b.program, ...[0, 1, 2, 3].map(n => ({ v: (b.th || '')[n] === '1' ? 'v' : '', jc: 'center', b: 1 }))]),
      [4, 14, 11, 6, 19, 22, 6, 6, 6, 6], LAND_W, 7.5
    ),
    h3('Target Capaian Indikator Empat Tahun'),
    mkTable(
      ['No', 'Indikator', `Baseline ${ctx.rapor?.tahun || ''}`, ...yrs.map((y, i) => `Th ${i + 1} (${y})`)],
      rkjm.map((r, i) => [{ v: i + 1, jc: 'center' }, r.indikator, { v: fmt(r.baseline), jc: 'center' }, ...[1, 2, 3, 4].map(n => ({ v: fmt(r['target' + n]), jc: 'center' }))]),
      [5, 39, 12, 11, 11, 11, 11], LAND_W, 8.5
    ),
    pageBreak(),

    // BAB IV - RKT
    h1('BAB IV', `RENCANA KERJA TAHUNAN (RKT) DAN RKAS TAHUN AJARAN ${TA}`),
    h2(`A. Rencana Kerja Tahunan (RKT) Tahun Ajaran ${TA}`),
    fromTeks(TEKS.rkt),
    mkTable(
      ['Total Kegiatan RKT', 'Kegiatan Berbiaya Teranggarkan', 'Total Anggaran ARKAS', pagu ? 'Sisa Pagu BOS' : 'Pagu BOS'],
      [[{ v: `${rkts.length} (${rktBenahi.length} Benahi • ${rktRutin.length} Rutin)`, jc: 'center', b: 1, shd: 'F4F8F6' }, { v: `${nOk}/${nYa}`, jc: 'center', b: 1, shd: 'F4F8F6' }, { v: rp(totalArkas), jc: 'center', b: 1, shd: 'F4F8F6' }, { v: pagu ? rp(pagu - totalArkas) : 'Belum diisi', jc: 'center', b: 1, shd: 'F4F8F6' }]],
      [25, 25, 25, 25], LAND_W, 9.5
    ),
    h3('1. Rekapitulasi RKT Berdasarkan 8 Standar Nasional Pendidikan (SNP)'),
    mkTable(
      ['No', 'Standar Nasional Pendidikan (SNP)', 'Benahi', 'Rutin', 'Jumlah', 'Anggaran (Rp)'],
      [
        ...snpStats.map((x, i) => [{ v: i + 1, jc: 'center' }, x.st, { v: x.bList, jc: 'center' }, { v: x.rList, jc: 'center' }, { v: x.jml, jc: 'center' }, { v: rp(x.ang), jc: 'right' }]),
        [{ v: 'TOTAL', span: 2, b: 1, jc: 'right' }, { v: rktBenahi.length, b: 1, jc: 'center' }, { v: rktRutin.length, b: 1, jc: 'center' }, { v: rkts.length, b: 1, jc: 'center' }, { v: rp(totalArkas), b: 1, jc: 'right' }]
      ],
      [5, 43, 10, 10, 10, 22], LAND_W, 8.5
    ),
    h3('2. Rincian Program & Kegiatan RKT — Benahi (Prioritas Rapor Pendidikan)'),
    mkTable(
      ['No', 'Jenis / SNP', 'Identifikasi & Akar', 'Kegiatan Benahi', 'Implementasi', 'Indikator Keberhasilan', 'PIC', 'Waktu', 'Anggaran'],
      rktBenahi.map((r, i) => {
        const tot = sumArkasBy(r.id);
        const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
        return [{ v: i + 1, jc: 'center', b: 1 }, { v: `${r.jenis || 'Benahi'}\n${SNP_SHORT[r.snp] || '-'}`, jc: 'center' }, `${r.identifikasi}${r.akar ? '\n' + r.akar : ''}`, r.kegiatan, r.implementasi || r.inspirasi || '', r.indikator_hasil || '-', r.pic || '-', jadwalText(mask) || r.waktu || '-', { v: r.berbiaya !== 'Ya' ? 'Tanpa biaya' : tot > 0 ? rp(tot) : 'Belum dirinci', jc: tot > 0 ? 'right' : 'center' }];
      }),
      [3, 7, 16, 15, 17, 14, 10, 8, 10], LAND_W, 7
    ),
    ...(rktRutin.length ? [
      h3('3. Rincian Program & Kegiatan RKT — Rutin / Operasional Sekolah'),
      mkTable(
        ['No', 'Jenis / SNP', 'Kategori', 'Kegiatan Rutin', 'Penjelasan', 'Indikator Keberhasilan', 'PIC', 'Waktu', 'Anggaran'],
        rktRutin.map((r, i) => {
          const tot = sumArkasBy(r.id);
          const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
          return [{ v: i + 1, jc: 'center', b: 1 }, { v: `Rutin\n${SNP_SHORT[r.snp] || '-'}`, jc: 'center' }, r.identifikasi, r.kegiatan, r.implementasi || r.inspirasi || '', r.indikator_hasil || '-', r.pic || '-', jadwalText(mask) || r.waktu || '-', { v: r.berbiaya !== 'Ya' ? 'Tanpa biaya' : tot > 0 ? rp(tot) : 'Belum dirinci', jc: tot > 0 ? 'right' : 'center' }];
        }),
        [3, 7, 16, 15, 17, 14, 10, 8, 10], LAND_W, 7
      )
    ] : []),
    h3(`${rktRutin.length ? '4' : '3'}. Matriks Jadwal Pelaksanaan RKT 12 Bulan (Januari–Desember)`),
    mkTable(
      ['No', 'Jenis', 'SNP', 'Kegiatan', 'PIC', ...BULAN_PENDEK.map(b => b.slice(0, 3))],
      rkts.map((r, i) => {
        const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
        return [{ v: i + 1, jc: 'center' }, r.jenis === 'Rutin' ? 'Rutin' : 'Benahi', SNP_SHORT[r.snp] || '-', r.kegiatan, r.pic || '-', ...[...mask].map(b => ({ v: b === '1' ? '✓' : '', jc: 'center', b: b === '1', shd: b === '1' ? 'E8F4ED' : '' }))];
      }),
      [4, 7, 7, 30, 16, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], LAND_W, 7
    ),
    pageBreak(),

    // BAB IV.B - RKAS
    h2(`B. Rencana Kerja dan Anggaran Sekolah (RKAS) ${TA}`),
    fromTeks(TEKS.rkas),
    ...((() => {
      const sumber = [...new Set(arkas.map(a => a.sumber_dana || 'BOS Reguler'))];
      return (sumber.length ? sumber : ['BOS Reguler']).map((sd, idx) => {
        const list = arkas.filter(a => (a.sumber_dana || 'BOS Reguler') === sd).map(a => ({ a, r: rkts.find(x => x.id === a.rkt_id) || {} }));
        const totSd = list.reduce((t, o) => t + Number(o.a.total || 0), 0);
        return h3(`${idx + 1}. RKAS Tahun ${TA} (${sd})`) + mkTable(
          ['No', 'SNP', 'Kegiatan RKT', 'Kode Keg.', 'Kegiatan ARKAS', 'Uraian Belanja', 'Bulan', 'Jml', 'Satuan', 'Harga Satuan', 'Total'],
          [
            ...list.map(({ r, a }, i) => [{ v: i + 1, jc: 'center' }, SNP_SHORT[r.snp] || '-', r.kegiatan || '-', a.kode_kegiatan || '…', a.kegiatan_arkas || '', a.uraian || '', a.bulan || '', { v: fmt(a.jumlah), jc: 'center' }, a.satuan || '', { v: rp(a.harga), jc: 'right' }, { v: rp(a.total), jc: 'right' }]),
            [{ v: `TOTAL RKAS ${sd.toUpperCase()}`, span: 10, b: 1, jc: 'right' }, { v: rp(totSd), b: 1, jc: 'right' }]
          ],
          [4, 7, 17, 7, 15, 16, 8, 5, 6, 7, 8], LAND_W, 7
        );
      });
    })()),
    sectBreak(true),

    // BAB V & VI (Portrait kembali)
    h1('BAB V', 'PERENCANAAN MONITORING DAN EVALUASI'),
    h2('A. Monev Tahap 1: Realisasi Pelaksanaan RKT'),
    fromTeks(TEKS.monev1),
    mkTable(
      ['No', 'Kegiatan RKT', 'Indikator Keberhasilan', 'PIC', 'Anggaran', 'Realisasi'],
      rkts.map((r, i) => [{ v: i + 1, jc: 'center' }, r.kegiatan, r.indikator_hasil || '-', r.pic || '-', { v: rp(sumArkasBy(r.id)), jc: 'right' }, '']),
      [5, 29, 25, 15, 14, 12], PORT_W, 8
    ),
    h2('B. Monev Tahap 2: Pencatatan Perubahan'),
    fromTeks(TEKS.monev2),
    mkTable(['SEBELUM', 'SESUDAH'], [[`${pv('sebelum') || '(diisi sekolah)'}\n\n[Tempel Foto Dokumentasi Sebelum]`, `RKJM, RKT (${rkts.length} kegiatan), dan RKAS (${rp(totalArkas)}) tersusun berbasis Rapor Pendidikan ${ctx.rapor?.tahun || ''}.\n\n[Tempel Foto Dokumentasi Sesudah]`]], [50, 50], PORT_W, 9.5),
    h2('C. Monev Tahap 3: Evaluasi Capaian Mutu'),
    mkTable(
      ['No', 'Indikator', String((ctx.rapor?.tahun || 0) - 1), String(ctx.rapor?.tahun || ''), 'Delta'],
      inds.filter(i => i.kode.split('.').length === 2 && num(i.skor_lalu) != null && num(i.skor) != null).map((i, n) => {
        const d = num(i.skor) - num(i.skor_lalu);
        return [{ v: n + 1, jc: 'center' }, `${i.kode} ${i.nama}`, { v: i.skor_lalu, jc: 'center' }, { v: i.skor, jc: 'center' }, { v: `${d >= 0 ? '+' : ''}${fmt(d)}`, jc: 'center', b: 1 }];
      }),
      [6, 58, 12, 12, 12], PORT_W, 8.5
    ),
    pageBreak(),

    h1('BAB VI', 'PENUTUP'),
    fromTeks(TEKS.penutup),
    h2('GLOSARIUM'), fromTeks(TEKS.glosarium),
    h2('DAFTAR PUSTAKA'), nomorList(TEKS.pustaka.map(x => x[1])),
    p(run(`${kosong(pv('tempat'))}, ${tgl(pv('tgl_pengesahan'))}`, { sz: 10.5 }), { jc: 'right', before: 280, after: 80 }),
    signPair(
      [{ t: 'Ketua Komite Sekolah' }, { t: kosong(s.komite), b: 1, u: 1 }],
      [{ t: 'Kepala Sekolah' }, { t: kosong(s.kepala), b: 1, u: 1 }, { t: 'NIP. ' + (s.nip_kepala || '........................') }],
      PORT_W
    ),
    pageBreak(),

    // LAMPIRAN FOTO
    h1('LAMPIRAN', 'DOKUMENTASI KEGIATAN (SIAP TEMPEL FOTO)'),
    mkTable(
      ['Foto 1: Rapat Penyusunan RKT / PBD', 'Foto 2: Implementasi Kegiatan Literasi / Numerasi'],
      [[{ v: '\n\n\n\n[ Klik di sini & Insert → Pictures ]\n\n\n\n', jc: 'center', shd: 'F8FAFC' }, { v: '\n\n\n\n[ Klik di sini & Insert → Pictures ]\n\n\n\n', jc: 'center', shd: 'F8FAFC' }]],
      [50, 50], PORT_W, 9
    ),
    mkTable(
      ['Foto 3: Peningkatan Kompetensi Guru', 'Foto 4: Verifikasi & Pengesahan Komite'],
      [[{ v: '\n\n\n\n[ Klik di sini & Insert → Pictures ]\n\n\n\n', jc: 'center', shd: 'F8FAFC' }, { v: '\n\n\n\n[ Klik di sini & Insert → Pictures ]\n\n\n\n', jc: 'center', shd: 'F8FAFC' }]],
      [50, 50], PORT_W, 9
    ),
    lastSect(false)
  ].join('');

  const documentXml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${'<w:body>' + body + '</w:body>'}</w:document>`;
  const stylesXml = `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${W_FONT}" w:hAnsi="${W_FONT}" w:cs="${W_FONT}"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
  const ctXml = `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${logoData && logoData.ext !== 'webp' ? `<Default Extension="${logoData.ext}" ContentType="${logoData.mime}"/>` : ''}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
  const rootRels = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const dRelsXml = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${docRels.join('')}</Relationships>`;

  return zipWrite([
    zipEntry('[Content_Types].xml', xmlBytes(ctXml)),
    zipEntry('_rels/.rels', xmlBytes(rootRels)),
    zipEntry('word/document.xml', xmlBytes(documentXml)),
    zipEntry('word/styles.xml', xmlBytes(stylesXml)),
    zipEntry('word/_rels/document.xml.rels', xmlBytes(dRelsXml)),
    ...mediaEntries
  ]);
}

/* =====================================================================
 * BAGIAN 2: GENERATOR POWERPOINT (.PPTX) — INTERLOCK COBALT + MORPH OOXML
 * ===================================================================== */
function pptMorphTransition() {
  return `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159"><p:transition spd="slow" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="1200" advClick="1"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow" advClick="1"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>`;
}

/* Entrance animation OOXML (auto Fade-In berurutan saat slide dibuka — jalan di semua versi PowerPoint, WPS & Google Slides) */
function pptTimingXml(spids) {
  const list = (spids || []).filter(Boolean).slice(0, 14);
  if (!list.length) return '';
  let cid = 3;
  const items = list.map((spid, i) => {
    const outerId = cid++, innerId = cid++, effId = cid++, setId = cid++, animId = cid++;
    const delay = i * 95;
    const nodeType = i === 0 ? 'afterEffect' : 'withEffect';
    return `<p:par><p:cTn id="${outerId}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="${innerId}" fill="hold"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="${effId}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="${nodeType}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="${setId}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set><p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${animId}" dur="480" fill="hold"/><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
  }).join('');
  return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${items}</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
}

export async function buildPptx(ctx, selectedIds, slidePhotos = {}, templateId = 'cobalt') {
  const T = getTpl(templateId);
  const m = summarize(ctx);
  const ids = (selectedIds && selectedIds.length ? selectedIds : SLIDE_DEFS.map(s => s.id)).filter(id => SLIDE_DEFS.some(s => s.id === id));
  const slideEntries = [];
  const mediaEntries = [];
  const mediaExts = new Set();
  const slideIdsXml = [];
  const presRelsXml = [];
  const ctOverrides = [];
  let mediaSeq = 1;

  const cobalt = T.pri, cobalt2 = T.sec, coral = T.acc, soft = T.soft, ink = T.ink, mut = T.mut, white = 'FFFFFF';
  const hasGrad = ['cobalt', 'magenta', 'emerald'].includes(T.id);
  const priGrad = hasGrad ? [T.pri, T.sec] : null;
  const subOnAlt = (bgHex) => bgHex === T.pri ? T.subOnPri : bgHex === T.sec ? (T.onSec === white ? 'E2E8F0' : T.ink) : mut;
  const textOnAlt = (bgHex) => bgHex === T.pri ? T.onPri : bgHex === T.sec ? T.onSec : T.ink;

  const makeSlide = (slideIdx, totalSlides, slideId) => {
    const shapes = [];
    const animIds = [];
    const rels = [`<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`];
    let sid = 2, relSeq = 2;

    const addRect = (name, x, y, w, h, fillHex, o = {}) => {
      const myId = sid++;
      if (!String(name).startsWith('!!') && !o.noAnim) animIds.push(myId);
      const geom = o.geom || 'rect';
      const adj = o.r ? `<a:avLst><a:gd name="adj" fmla="val ${Math.round(o.r)}"/></a:avLst>` : '<a:avLst/>';
      const fill = o.grad ? `<a:gradFill><a:gsLst><a:gs pos="0"><a:srgbClr val="${o.grad[0]}"/></a:gs><a:gs pos="100000"><a:srgbClr val="${o.grad[1]}"/></a:gs></a:gsLst><a:lin ang="${o.ang || 8100000}" scaled="1"/></a:gradFill>` : fillHex ? `<a:solidFill><a:srgbClr val="${fillHex}"/></a:solidFill>` : '<a:noFill/>';
      const ln = o.stroke ? `<a:ln w="${Math.round((o.sw || 1) * 12700)}"><a:solidFill><a:srgbClr val="${o.stroke}"/></a:solidFill></a:ln>` : '<a:ln><a:noFill/></a:ln>';
      const rot = o.rot ? ` rot="${Math.round(o.rot * 60000)}"` : '';
      const tx = o.text != null ? `<p:txBody><a:bodyPr wrap="square" lIns="${px(o.pl ?? 10)}" tIns="${px(o.pt ?? 6)}" rIns="${px(o.pr ?? 10)}" bIns="${px(o.pb ?? 6)}" anchor="${o.anchor || 'ctr'}"/><a:lstStyle/>${String(o.text).split('\n').map(line => `<a:p><a:pPr algn="${o.algn || 'l'}"/><a:r><a:rPr lang="id-ID" sz="${pt(o.sz || 13)}" b="${o.b ? 1 : 0}" i="${o.i ? 1 : 0}"><a:solidFill><a:srgbClr val="${o.color || white}"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>${xEsc(line)}</a:t></a:r></a:p>`).join('')}</p:txBody>` : '';
      shapes.push(`<p:sp><p:nvSpPr><p:cNvPr id="${myId}" name="${xEsc(name)}"/><p:cNvSpPr txBox="${o.txBox ? 1 : 0}"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm${rot}><a:off x="${px(x)}" y="${px(y)}"/><a:ext cx="${px(w)}" cy="${px(h)}"/></a:xfrm><a:prstGeom prst="${geom}">${adj}</a:prstGeom>${fill}${ln}</p:spPr>${tx}</p:sp>`);
    };

    const addText = (name, x, y, w, h, text, o = {}) => addRect(name, x, y, w, h, null, { ...o, text, txBox: 1, color: o.color || ink, pl: o.pl ?? 0, pt: o.pt ?? 0, pr: o.pr ?? 0, pb: o.pb ?? 0, anchor: o.anchor || 't' });

    const addPhoto = (name, dataUrl, x, y, w, h, label) => {
      const parsed = dataUrlToBytes(dataUrl);
      if (parsed && parsed.ext !== 'webp') {
        const myId = sid++;
        if (!String(name).startsWith('!!')) animIds.push(myId);
        const fname = `img${mediaSeq++}.${parsed.ext}`;
        mediaEntries.push(zipEntry(`ppt/media/${fname}`, parsed.bytes));
        mediaExts.add(parsed.ext + '|' + parsed.mime);
        const rid = `rId${relSeq++}`;
        rels.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${fname}"/>`);
        shapes.push(`<p:pic><p:nvPicPr><p:cNvPr id="${myId}" name="${xEsc(name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="0"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${px(x)}" y="${px(y)}"/><a:ext cx="${px(w)}" cy="${px(h)}"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 10000"/></a:avLst></a:prstGeom><a:ln w="12700"><a:solidFill><a:srgbClr val="E0E4F8"/></a:solidFill></a:ln></p:spPr></p:pic>`);
        return;
      }
      addRect(name, x, y, w, h, 'EEF0FA', { geom: 'roundRect', r: 10000, stroke: 'D5DCF4', sw: 1, text: label || 'Slot Foto\n(Klik kanan → Change Picture)', color: '4B57B8', sz: 12, b: 1, algn: 'ctr', anchor: 'ctr' });
    };

    const addTable = (name, x, y, w, h, head, rows, pcts, sz = 9.5) => {
      const cols = pcts.map(p => px(w * p / 100));
      const rowH = px(Math.max(24, Math.min(48, h / (rows.length + 1))));
      const mkCell = (t, isH, algn = 'l') => `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:pPr algn="${algn}"/><a:r><a:rPr lang="id-ID" sz="${pt(sz)}" b="${isH ? 1 : 0}"><a:solidFill><a:srgbClr val="${isH ? T.onPri : ink}"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>${xEsc(t)}</a:t></a:r></a:p></a:txBody><a:tcPr marL="63500" marR="63500" marT="38100" marB="38100" anchor="ctr"><a:lnL w="6350"><a:solidFill><a:srgbClr val="E3E7F5"/></a:solidFill></a:lnL><a:lnR w="6350"><a:solidFill><a:srgbClr val="E3E7F5"/></a:solidFill></a:lnR><a:lnT w="6350"><a:solidFill><a:srgbClr val="E3E7F5"/></a:solidFill></a:lnT><a:lnB w="6350"><a:solidFill><a:srgbClr val="E3E7F5"/></a:solidFill></a:lnB><a:solidFill><a:srgbClr val="${isH ? cobalt : white}"/></a:solidFill></a:tcPr></a:tc>`;
      const hXml = `<a:tr h="${rowH}">${head.map(c => mkCell(c, 1, 'ctr')).join('')}</a:tr>`;
      const bXml = rows.map(r => `<a:tr h="${rowH}">${r.map(c => typeof c === 'object' ? mkCell(c.v, 0, c.a || 'l') : mkCell(c, 0, 'l')).join('')}</a:tr>`).join('');
      shapes.push(`<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${sid++}" name="${xEsc(name)}"/><p:cNvGraphicFramePr><a:graphicLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="${px(x)}" y="${px(y)}"/><a:ext cx="${px(w)}" cy="${px(h)}"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr/><a:tblGrid>${cols.map(cw => `<a:gridCol w="${cw}"/>`).join('')}</a:tblGrid>${hXml}${bXml}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`);
    };

    const altPpt = PPTX_LAYOUTS[T.id];
    if (altPpt) {
      altPpt({ rect: addRect, text: addText, photo: addPhoto, table: addTable }, slideId, ctx, m, slideIdx, totalSlides, slidePhotos, T);
    } else {
    // Rel progres vertikal kanan (shared !!* shapes untuk Morph)
    const pct = totalSlides <= 1 ? 1 : slideIdx / (totalSlides - 1);
    const isCover = slideId === 'cover';
    const isLast = slideIdx === totalSlides - 1 && !isCover;
    addRect('!!rail-track', 1218, 28, 34, 664, soft, { geom: 'roundRect', r: 50000 });
    const pillH = isCover ? 40 : isLast ? 40 : 120;
    const pillY = isCover ? 34 : isLast ? 644 : Math.round(34 + pct * (644 - 120));
    if (isLast) addRect('!!rail-line', 1229, 44, 12, 606, cobalt, { geom: 'roundRect', r: 50000 });
    addRect('!!rail-fill', 1222, pillY, 26, pillH, cobalt, { geom: 'roundRect', r: 50000, grad: priGrad, text: isLast ? '✓' : '↓', color: T.onPri, sz: 14, b: 1, algn: 'ctr' });
    addText('!!brand', isCover ? 64 : 1218, isCover ? 592 : 668, isCover ? 340 : 34, isCover ? 34 : 24, isCover ? 'SIPBD Ambulu' : `${slideIdx + 1}/${totalSlides}`, { color: isCover ? T.titleCol : mut, sz: isCover ? 18 : 8.5, b: 1, algn: isCover ? 'l' : 'ctr' });

    // Aksen Morph unik per template (orbs / dots / parallelograms / tape strips)
    const orbPos = [
      [[180, -24, 58], [620, 682, 62]],
      [[380, -28, 52], [1160, 678, 56]],
      [[940, -26, 54], [60, 680, 50]],
      [[240, 682, 54], [1080, -28, 52]]
    ][slideIdx % 4];
    const orbGeom = T.id === 'emerald' ? 'parallelogram' : T.id === 'sage' ? 'rect' : 'ellipse';
    const orbRot = T.id === 'sage' ? -28 : 0;
    addRect('!!orb-1', orbPos[0][0], orbPos[0][1], T.id === 'sage' ? 74 : orbPos[0][2], T.id === 'sage' ? 24 : orbPos[0][2], T.id === 'sage' ? T.acc : coral, { geom: orbGeom, rot: orbRot });
    addRect('!!orb-2', orbPos[1][0], orbPos[1][1], T.id === 'sage' ? 74 : orbPos[1][2], T.id === 'sage' ? 24 : orbPos[1][2], coral, { geom: orbGeom, rot: orbRot ? 24 : 0 });

    const header = (title, sub) => {
      if (T.id === 'emerald') {
        addRect('em-ribbon', 48, 22, 1138, 56, cobalt, { geom: 'roundRect', r: 8000 });
        addText('!!slide-title', 68, 30, 1080, 40, title, { color: T.onPri, sz: 24, b: 1 });
        if (sub) addText('slide-sub', 48, 84, 1130, 28, sub, { color: mut, sz: 12 });
      } else {
        addText('!!slide-title', 48, 28, 1130, 44, title, { color: T.titleCol, sz: 26, b: 1 });
        if (sub) addText('slide-sub', 48, 74, 1130, 30, sub, { color: mut, sz: 12.5 });
      }
    };

    const heroMap = {
      cover: T.id === 'emerald' ? [34, 28, 630, 664, 5000] : [34, 28, 1164, 664, 6500],
      profil_kpi: [48, 126, 250, 155, 14000],
      highlight6: [48, 108, 180, 7, 50000],
      chart_rapor: [48, 108, 420, 7, 50000],
      pilar_rkt: [48, 122, 1138, 46, 50000],
      akar_benahi: [592, 362, 50, 50, 12000],
      rkjm: [48, 108, 300, 7, 50000],
      rkt_snp: [48, 108, 620, 7, 50000],
      jadwal: [48, 108, 920, 7, 50000],
      anggaran: [48, 108, 1138, 7, 50000],
      monev: [48, 130, 540, 500, 10000],
      penutup: [48, 168, 1138, 430, 10000]
    };
    const hm = heroMap[slideId] || [48, 108, 300, 7, 50000];
    addRect('!!hero-bg', hm[0], hm[1], hm[2], hm[3], cobalt, { geom: T.id === 'emerald' && isCover ? 'rect' : 'roundRect', r: hm[4], grad: priGrad, ang: 5400000 });

    // Helper lubang spiral buku catatan (Sunny / Sage)
    const addBinderDots = (bx, by, bw, colHex) => {
      if (T.id !== 'sunny' && T.id !== 'sage') return;
      for (let k = 0; k < 5; k++) addRect(`bd-${sid}-${k}`, bx + 28 + k * Math.floor((bw - 56) / 4), by, 12, 12, colHex, { geom: 'ellipse' });
    };

    // ===== ISI PER SLIDE =====
    if (slideId === 'cover') {
      if (T.id === 'magenta') {
        addRect('mg-tab1', 54, 8, 250, 34, cobalt, { geom: 'roundRect', r: 22000, text: (m.s.nama || 'SEKOLAH').slice(0, 24), color: white, sz: 10, b: 1, algn: 'ctr' });
        addRect('mg-tab2', 314, 8, 200, 34, cobalt2, { geom: 'roundRect', r: 22000, text: 'PERENCANAAN PBD', color: white, sz: 10, b: 1, algn: 'ctr' });
        addRect('mg-tab3', 524, 8, 160, 34, 'FBCFE8', { geom: 'roundRect', r: 22000, text: m.TA, color: ink, sz: 10, b: 1, algn: 'ctr' });
      }
      if (T.id === 'emerald') {
        addRect('em-diag', 610, 28, 110, 664, cobalt2, { geom: 'parallelogram' });
        addPhoto('photo-cover', slidePhotos.cover, 700, 56, 488, 520, 'Foto Utama Sekolah / Kegiatan');
        addRect('em-bot', 700, 594, 488, 70, cobalt2, { geom: 'roundRect', r: 8000, text: `${m.s.nama || 'SATUAN PENDIDIKAN'}  •  NPSN ${m.s.npsn || '-'}`, color: T.onSec, sz: 13, b: 1, algn: 'ctr' });
      } else {
        addRect('cover-notch-tr', 580, 28, 618, 440, T.bg, { geom: 'roundRect', r: 8000 });
        addPhoto('photo-cover', slidePhotos.cover, 602, 46, 578, 404, 'Foto Utama Sekolah / Kegiatan');
        if (T.id === 'sage' || T.id === 'sunny') addRect('cov-tape', 1120, 36, 70, 22, T.id === 'sunny' ? T.sec : T.acc, { geom: 'rect', rot: 28 });
        addRect('cover-notch-bl', 34, 506, 420, 186, T.bg, { geom: 'roundRect', r: 9000 });
        addBinderDots(48, 514, 380, T.sec);
      }
      addRect('cover-pill', 72, 82, 160, 32, T.id === 'lime' ? T.sec : T.sec, { geom: 'roundRect', r: 50000, text: m.TA, color: T.onSec, sz: 12, b: 1, algn: 'ctr' });
      addText('cover-title', 72, 134, 480, 175, 'Laporan Perencanaan Berbasis Data', { color: T.onPri, sz: 36, b: 1 });
      addText('cover-sub', 72, 316, 470, 56, `Rapor Pendidikan ${ctx.rapor?.tahun || ''} • RKJM • RKT • ARKAS`, { color: T.subOnPri, sz: 15, b: 1 });
      if (T.id !== 'emerald') {
        addText('cover-school', 72, 536, 360, 56, m.s.nama || 'SATUAN PENDIDIKAN', { color: ink, sz: 20, b: 1 });
        addText('cover-meta', 72, 628, 360, 34, `NPSN ${m.s.npsn || '-'}  •  Kec. Ambulu, Jember`, { color: mut, sz: 11.5 });
      }
      if (T.id === 'lime') {
        addRect('lm-foot', 470, 594, 710, 62, T.sec, { geom: 'roundRect', r: 50000, text: `Status: ${m.vStatus}  •  RKJM ${m.periode}  •  ${m.rkts.length} Kegiatan RKT`, color: white, sz: 12.5, b: 1, algn: 'ctr' });
      } else if (T.id !== 'emerald') {
        addText('cover-verif', 602, 488, 560, 44, `Status Verifikasi Kecamatan: ${m.vStatus}`, { color: T.onPri, sz: 15, b: 1 });
        addText('cover-periode', 602, 536, 560, 34, `Periode RKJM ${m.periode}  •  ${m.rkts.length} Kegiatan RKT`, { color: T.subOnPri, sz: 12.5 });
      }
    } else if (slideId === 'profil_kpi') {
      header('Angka Kunci Sekolah', `${m.s.nama || ''} • Tahun Ajaran ${m.TA} • Periode RKJM ${m.periode}`);
      const tiles = [
        [48, 126, 250, 155, cobalt, T.onPri, m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-', 'Rata-rata Skor Indikator Utama'],
        [318, 126, 250, 155, white, T.titleCol, `${m.rkts.length}`, `${m.rktBenahi.length} Benahi • ${m.rktRutin.length} Rutin`, true],
        [48, 304, 250, 155, white, ink, rp(m.totalArkas), 'Total Rencana Anggaran ARKAS', true],
        [318, 304, 250, 155, cobalt2, T.onSec, `${m.nOk}/${m.nYa}`, 'Kegiatan Berbiaya Teranggarkan'],
        [48, 482, 250, 155, cobalt, T.onPri, m.pagu ? rp(m.pagu) : '-', 'Pagu BOS Setahun'],
        [318, 482, 250, 155, soft, ink, m.vStatus, 'Status Verifikasi Kecamatan', true]
      ];
      tiles.forEach(([x, y, w, h, bg, col, big, cap, border], ti) => {
        addRect(`kpi-${ti}`, x, y, w, h, bg, { geom: 'roundRect', r: 14000, stroke: border ? 'E0E4F8' : null, sw: 1 });
        addText(`kpi-v-${ti}`, x + 18, y + 32, w - 36, 56, big, { color: col, sz: big.length > 12 ? 19 : 34, b: 1 });
        addText(`kpi-l-${ti}`, x + 18, y + 96, w - 36, 40, cap, { color: subOnAlt(bg), sz: 11.5 });
      });
      addPhoto('photo-profil', slidePhotos.profil_kpi, 608, 126, 578, 511, 'Foto Profil / Lingkungan Sekolah');
    } else if (slideId === 'highlight6') {
      header('Sorotan 6 Indikator Utama', `Capaian Rapor Pendidikan Tahun ${ctx.rapor?.tahun || ''} ${m.s.nama || ''}`);
      const list = m.l1.slice(0, 6);
      list.forEach((ind, i) => {
        const col = i % 3, row = Math.floor(i / 3);
        const x = 48 + col * 388, y = 128 + row * 252, w = 362, h = 228;
        const cardBg = i % 2 === 0 ? cobalt : soft;
        addRect(`hl-${i}`, x, y, w, h, cardBg, { geom: 'roundRect', r: 12000, grad: i % 2 === 0 ? priGrad : null });
        addBinderDots(x, y + 6, w, i % 2 === 0 ? T.onPri : T.titleCol);
        addText(`hl-k-${i}`, x + 22, y + 22, 120, 28, ind.kode, { color: i % 2 === 0 ? T.subOnPri : T.titleCol, sz: 13, b: 1 });
        addText(`hl-s-${i}`, x + 22, y + 54, w - 44, 62, String(ind.skor || '-'), { color: textOnAlt(cardBg), sz: 38, b: 1 });
        addText(`hl-n-${i}`, x + 22, y + 124, w - 44, 52, ind.nama, { color: textOnAlt(cardBg), sz: 13.5, b: 1 });
        addText(`hl-c-${i}`, x + 22, y + 182, w - 44, 28, `${short(ind.capaian)}  •  Lalu: ${ind.skor_lalu || '-'}`, { color: subOnAlt(cardBg), sz: 11 });
      });
    } else if (slideId === 'chart_rapor') {
      header('Grafik Capaian Rapor Pendidikan', `Perbandingan Skor ${ctx.rapor?.tahun || ''} terhadap Tahun Sebelumnya`);
      const show = m.scored.slice(0, 8);
      addRect('chart-card', 48, 126, 1138, 520, soft, { geom: 'roundRect', r: 8000 });
      if (show.length) {
        const bw = Math.min(82, Math.floor(860 / show.length)), gap = Math.floor((1040 - show.length * bw) / Math.max(1, show.length - 1));
        show.forEach((ind, i) => {
          const val = Math.max(0, Math.min(100, scoreNum(ind.skor) || 0));
          const x = 96 + i * (bw + gap), maxH = 340, h = Math.max(18, Math.round(val / 100 * maxH));
          addRect(`bar-bg-${i}`, x, 196, bw, maxH, T.barTrk, { geom: 'roundRect', r: 50000 });
          const isBad = /^(Kurang|Di bawah|Jauh)/i.test(ind.capaian);
          const barCol = isBad ? coral : (i % 2 ? cobalt2 : cobalt);
          addRect(`bar-v-${i}`, x, 196 + maxH - h, bw, h, barCol, { geom: 'roundRect', r: 50000 });
          addText(`bar-t-${i}`, x - 12, 166, bw + 24, 26, fmt(val), { color: ink, sz: 12, b: 1, algn: 'ctr' });
          addText(`bar-k-${i}`, x - 10, 548, bw + 20, 26, ind.kode, { color: T.titleCol, sz: 12, b: 1, algn: 'ctr' });
          addText(`bar-n-${i}`, x - 18, 574, bw + 36, 48, ind.nama.slice(0, 26), { color: mut, sz: 9, algn: 'ctr' });
        });
      }
    } else if (slideId === 'pilar_rkt') {
      header('4 Pilar Program RKT Utama', `Dipetakan ke 8 Standar Nasional Pendidikan • Tahun Ajaran ${m.TA}`);
      const pillars = m.rkts.slice(0, 4);
      [0, 1, 2, 3].forEach(i => {
        const x = 48 + i * 290, w = 266, r = pillars[i];
        const label = r ? `${T.id === 'lime' ? `0${i + 1} • ` : ''}${r.jenis || 'Benahi'} • ${SNP_SHORT[r.snp] || 'SNP'}` : `0${i + 1} • Pilar ${i + 1}`;
        addRect(`pil-pill-${i}`, x + 12, 128, w - 24, 34, i === 0 ? white : T.barTrk, { geom: 'roundRect', r: 50000, text: label, color: i === 0 ? T.titleCol : ink, sz: 10.5, b: 1, algn: 'ctr' });
        addPhoto(`photo-pilar-${i}`, slidePhotos[`pilar_${i}`] || (i === 0 ? slidePhotos.pilar_rkt : ''), x, 190, w, 260, `Foto Pilar ${i + 1}`);
        const pBg = i % 2 === 0 ? cobalt : soft;
        addRect(`pil-box-${i}`, x, 464, w, 178, pBg, { geom: 'roundRect', r: 10000 });
        addText(`pil-t-${i}`, x + 16, 480, w - 32, 90, r ? r.kegiatan : 'Tambahkan kegiatan di menu RKT', { color: textOnAlt(pBg), sz: 12.5, b: 1 });
        addText(`pil-m-${i}`, x + 16, 582, w - 32, 42, r ? `PIC: ${r.pic || '-'}  •  ${jadwalText(r.jadwal_bulan) || r.waktu || '-'}` : '-', { color: subOnAlt(pBg), sz: 10 });
      });
    } else if (slideId === 'akar_benahi') {
      header('Matriks Akar Masalah & Program Benahi', 'Prioritas perbaikan utama dari Rapor Pendidikan');
      const items = m.benahis.slice(0, 4);
      const pos = [[48, 130, true], [628, 130, false], [48, 396, false], [628, 396, true]];
      pos.forEach(([x, y, blue], i) => {
        const b = items[i], cBg = blue ? cobalt : soft;
        addRect(`ak-${i}`, x, y, 558, 244, cBg, { geom: 'roundRect', r: 12000, grad: blue ? priGrad : null });
        addBinderDots(x, y + 6, 558, blue ? T.onPri : T.titleCol);
        addText(`ak-k-${i}`, x + 26, y + 24, 480, 30, b ? b.identifikasi : `Prioritas ${i + 1}`, { color: blue ? T.subOnPri : T.titleCol, sz: 13.5, b: 1 });
        addText(`ak-p-${i}`, x + 26, y + 62, 506, 92, b ? b.program : 'Isi tabel Benahi untuk menampilkan otomatis.', { color: textOnAlt(cBg), sz: 15, b: 1 });
        addText(`ak-a-${i}`, x + 26, y + 162, 506, 62, b ? `Akar: ${b.akar}` : '-', { color: subOnAlt(cBg), sz: 11.5 });
      });
    } else if (slideId === 'rkjm') {
      header('Proyeksi RKJM 4 Tahun', `Periode ${m.periode} • Target kenaikan skor indikator prioritas`);
      addTable('tbl-rkjm', 48, 132, 1138, 500,
        ['Indikator Prioritas', 'Baseline', ...m.yrs],
        m.rkjm.slice(0, 10).map(r => [r.indikator, { v: fmt(r.baseline), a: 'ctr' }, ...[1, 2, 3, 4].map(n => ({ v: fmt(r['target' + n]), a: 'ctr' }))]),
        [44, 12, 11, 11, 11, 11], 10.5
      );
    } else if (slideId === 'rkt_snp') {
      header('Rekapitulasi RKT Berdasarkan 8 SNP', `Total ${m.rkts.length} kegiatan (${m.rktBenahi.length} Benahi, ${m.rktRutin.length} Rutin)`);
      addTable('tbl-snp', 48, 132, 1138, 500,
        ['Standar Nasional Pendidikan', 'Benahi', 'Rutin', 'Jumlah', 'Anggaran (Rp)'],
        [
          ...m.snpStats.map(x => [x.st, { v: x.bList, a: 'ctr' }, { v: x.rList, a: 'ctr' }, { v: x.jml, a: 'ctr' }, { v: rp(x.ang), a: 'r' }]),
          ['TOTAL', { v: m.rktBenahi.length, a: 'ctr' }, { v: m.rktRutin.length, a: 'ctr' }, { v: m.rkts.length, a: 'ctr' }, { v: rp(m.totalArkas), a: 'r' }]
        ],
        [46, 12, 12, 10, 20], 10.5
      );
    } else if (slideId === 'jadwal') {
      header('Jadwal Pelaksanaan RKT 12 Bulan', `Tahun Ajaran ${m.TA} • Tanda ✓ menunjukkan bulan pelaksanaan`);
      addTable('tbl-jadwal', 48, 132, 1138, 500,
        ['Kegiatan', 'SNP', ...BULAN_PENDEK.map(b => b.slice(0, 3))],
        m.rkts.slice(0, 11).map(r => {
          const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
          return [r.kegiatan.slice(0, 48), SNP_SHORT[r.snp] || '-', ...[...mask].map(b => ({ v: b === '1' ? '✓' : '', a: 'ctr' }))];
        }),
        [34, 10, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66, 4.66], 9
      );
    } else if (slideId === 'anggaran') {
      header('Grafik Rencana Belanja ARKAS Bulanan', `Total: ${rp(m.totalArkas)}  •  Pagu BOS: ${m.pagu ? rp(m.pagu) : 'Belum diisi'}`);
      const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
      addRect('bud-card', 48, 126, 1138, 520, soft, { geom: 'roundRect', r: 8000 });
      m.byBulan.forEach((x, i) => {
        const bw = 54, gap = 28, px0 = 88 + i * (bw + gap), maxH = 330;
        const h = x.sum > 0 ? Math.max(18, Math.round(x.sum / maxS * maxH)) : 10;
        addRect(`b-bg-${i}`, px0, 206, bw, maxH, T.barTrk, { geom: 'roundRect', r: 50000 });
        if (x.sum > 0) addRect(`b-v-${i}`, px0, 206 + maxH - h, bw, h, i % 2 === 0 ? cobalt : cobalt2, { geom: 'roundRect', r: 50000 });
        addText(`b-l-${i}`, px0 - 16, 174, bw + 32, 24, x.sum > 0 ? `${Math.round(x.sum / 100000) / 10}jt` : '-', { color: ink, sz: 9.5, b: 1, algn: 'ctr' });
        addText(`b-m-${i}`, px0 - 6, 548, bw + 12, 24, x.short, { color: mut, sz: 11, b: 1, algn: 'ctr' });
      });
    } else if (slideId === 'monev') {
      header('Monitoring, Evaluasi & Verifikasi', `Status Kecamatan Ambulu: ${m.vStatus}`);
      addText('mv-st-l', 82, 166, 470, 30, 'STATUS VERIFIKASI KECAMATAN', { color: T.subOnPri, sz: 12, b: 1 });
      addText('mv-st', 82, 206, 470, 62, m.vStatus.toUpperCase(), { color: T.onPri, sz: 34, b: 1 });
      addText('mv-cat', 82, 290, 470, 180, ctx.verifLatest?.catatan || 'Dokumen PBD siap diverifikasi atau dilaksanakan sesuai jadwal tahun ajaran.', { color: T.onPri, sz: 14 });
      addText('mv-by', 82, 520, 470, 60, `Pemeriksa: ${ctx.verifLatest?.reviewer_nama || m.dk.pengawas || 'Admin Kecamatan Ambulu'}`, { color: T.subOnPri, sz: 12 });
      addPhoto('photo-monev', slidePhotos.monev, 616, 130, 570, 500, 'Foto Rapat / Monitoring Sekolah');
    } else if (slideId === 'penutup') {
      addText('cl-top', 48, 72, 760, 44, m.s.nama || 'SATUAN PENDIDIKAN', { color: T.titleCol, sz: 24, b: 1 });
      addText('cl-title', 96, 236, 760, 160, 'Terima Kasih\n& Komitmen Bersama', { color: T.onPri, sz: 42, b: 1 });
      addText('cl-sub', 96, 412, 760, 74, `Mari wujudkan peningkatan mutu layanan pendidikan berbasis data\n${m.s.nama || ''} • Tahun Ajaran ${m.TA}`, { color: T.subOnPri, sz: 15 });
      addRect('cl-seal', 908, 286, 178, 178, coral, { geom: 'roundRect', r: 22000, rot: -10, text: '✓', color: T.onAcc, sz: 72, b: 1, algn: 'ctr' });
      addText('cl-foot', 96, 524, 760, 34, `Kepala Sekolah: ${m.s.kepala || '-'}  •  NIP. ${m.s.nip_kepala || '-'}`, { color: T.onPri, sz: 12, b: 1 });
    }
    }

    const trans = slideIdx > 0 ? pptMorphTransition() : '';
    const timing = pptTimingXml(animIds);
    const slideXml = `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="${T.bg}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>${trans}${timing}</p:sld>`;
    const sNum = slideIdx + 1;
    slideEntries.push(zipEntry(`ppt/slides/slide${sNum}.xml`, xmlBytes(slideXml)));
    slideEntries.push(zipEntry(`ppt/slides/_rels/slide${sNum}.xml.rels`, xmlBytes(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`)));
    const rid = `rId${sNum + 1}`;
    presRelsXml.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${sNum}.xml"/>`);
    slideIdsXml.push(`<p:sldId id="${256 + sNum}" r:id="${rid}"/>`);
    ctOverrides.push(`<Override PartName="/ppt/slides/slide${sNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`);
  };

  ids.forEach((id, i) => makeSlide(i, ids.length, id));

  const themeXml = `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="SIPBD"><a:themeElements><a:clrScheme name="SIPBD"><a:dk1><a:srgbClr val="${ink}"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="2C3BB8"/></a:dk2><a:lt2><a:srgbClr val="${soft}"/></a:lt2><a:accent1><a:srgbClr val="${cobalt}"/></a:accent1><a:accent2><a:srgbClr val="${cobalt2}"/></a:accent2><a:accent3><a:srgbClr val="${coral}"/></a:accent3><a:accent4><a:srgbClr val="167D38"/></a:accent4><a:accent5><a:srgbClr val="5C6DF5"/></a:accent5><a:accent6><a:srgbClr val="${mut}"/></a:accent6><a:hlink><a:srgbClr val="${cobalt}"/></a:hlink><a:folHlink><a:srgbClr val="2C3BB8"/></a:folHlink></a:clrScheme><a:fontScheme name="SIPBD"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="SIPBD"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  const masterXml = `<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`;
  const layoutXml = `<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
  const presXml = `<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slideIdsXml.join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle/></p:presentation>`;
  const presRels = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>${presRelsXml.join('')}<Relationship Id="rIdTheme" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/></Relationships>`;
  const masterRels = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>`;
  const layoutRels = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`;
  const rootRels = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>`;
  const mediaTypes = [...mediaExts].map(e => { const [ext, mime] = e.split('|'); return `<Default Extension="${ext}" ContentType="${mime}"/>`; }).join('');
  const ctXml = `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${mediaTypes}<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>${ctOverrides.join('')}</Types>`;

  return zipWrite([
    zipEntry('[Content_Types].xml', xmlBytes(ctXml)),
    zipEntry('_rels/.rels', xmlBytes(rootRels)),
    zipEntry('ppt/presentation.xml', xmlBytes(presXml)),
    zipEntry('ppt/_rels/presentation.xml.rels', xmlBytes(presRels)),
    zipEntry('ppt/slideMasters/slideMaster1.xml', xmlBytes(masterXml)),
    zipEntry('ppt/slideMasters/_rels/slideMaster1.xml.rels', xmlBytes(masterRels)),
    zipEntry('ppt/slideLayouts/slideLayout1.xml', xmlBytes(layoutXml)),
    zipEntry('ppt/slideLayouts/_rels/slideLayout1.xml.rels', xmlBytes(layoutRels)),
    zipEntry('ppt/theme/theme1.xml', xmlBytes(themeXml)),
    ...slideEntries,
    ...mediaEntries
  ]);
}

/* =====================================================================
 * BAGIAN 3: RENDER SLIDE HTML INTERAKTIF (PREVIEW & MODE TAYANG MORPH)
 * ===================================================================== */
function photoHtml(dataUrl, label) {
  if (dataUrl) return `<img src="${dataUrl}" alt="${esc(label)}" class="dk-photo">`;
  return `<div class="dk-photo-ph"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><b>${esc(label)}</b><span>Klik + Upload Foto</span></div>`;
}

export function renderSlideHtml(slideId, ctx, idx, total, slidePhotos = {}, templateId = 'cobalt') {
  const T = getTpl(templateId);
  const m = summarize(ctx);
  if (HTML_LAYOUTS[T.id]) return HTML_LAYOUTS[T.id](slideId, ctx, m, idx, total, slidePhotos, T);
  const pct = total <= 1 ? 100 : (idx / (total - 1)) * 100;
  const isCover = slideId === 'cover';
  const isLast = idx === total - 1 && !isCover;
  const topPct = isCover ? 0 : isLast ? 76 : Math.min(72, Math.round(pct * 0.72));

  const rail = `<div class="dk-rail">
    ${isCover ? `<div class="dk-rail-fill" style="top:0;height:28px;width:28px">↓</div><div class="dk-rail-txt">● SIPBD Ambulu · ${esc(m.TA)}</div>`
      : isLast ? `<div class="dk-rail-line"></div><div class="dk-rail-fill" style="bottom:4px;top:auto;height:26px;width:26px">✓</div>`
      : `<div class="dk-rail-fill" style="top:${topPct}%;height:24%;width:18px">↓</div>`}
  </div>`;

  const orbStyle = [
    'top:-14px;right:16%',
    'top:-14px;left:34%',
    'bottom:-14px;left:14%'
  ][idx % 3];
  const binder = (T.id === 'sunny' || T.id === 'sage') ? '<div class="dk-binder"><i></i><i></i><i></i><i></i><i></i></div>' : '';
  const folderTabs = (T.id === 'magenta') ? `<div class="dk-tabs"><span>${esc((m.s.nama || 'Sekolah').slice(0, 24))}</span><span class="t2">PERENCANAAN PBD</span><span class="t3">${esc(m.TA)}</span></div>` : '';

  let inner = '';
  if (slideId === 'cover') {
    inner = `<div class="dk-cover">
      ${folderTabs}
      <div class="dk-orb" style="width:42px;height:42px;left:34%;top:-18px"></div>
      <div class="dk-orb" style="width:48px;height:48px;right:18%;bottom:-16px"></div>
      <div class="dk-notch-tr"><div class="dk-notch-img">${photoHtml(slidePhotos.cover, 'Foto Utama Sekolah')}</div></div>
      <div class="dk-cover-copy">
        <span class="dk-pill-w">${esc(m.TA)}</span>
        <h2>Laporan Perencanaan Berbasis Data</h2>
        <p>Rapor Pendidikan ${esc(ctx.rapor?.tahun || '')} • RKJM • RKT • ARKAS</p>
        <div class="dk-cover-st">Status: <b>${esc(m.vStatus)}</b></div>
      </div>
      <div class="dk-notch-bl">
        ${binder}
        <b>${esc(m.s.nama || 'SATUAN PENDIDIKAN')}</b>
        <small>NPSN ${esc(m.s.npsn || '-')} • Kec. Ambulu</small>
      </div>
    </div>`;
  } else if (slideId === 'profil_kpi') {
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>Angka Kunci Sekolah</h2><p>${esc(m.s.nama || '')} • Tahun Ajaran ${esc(m.TA)} • RKJM ${esc(m.periode)}</p></div>
      <div class="dk-split">
        <div class="dk-kpi-grid">
          <div class="dk-tile blue"><b>${m.scored.length ? fmt(Math.round(m.avg * 10) / 10) : '-'}</b><span>Rata-rata Skor Indikator</span></div>
          <div class="dk-tile"><b>${m.rkts.length}</b><span>${m.rktBenahi.length} Benahi • ${m.rktRutin.length} Rutin</span></div>
          <div class="dk-tile"><b>${esc(rp(m.totalArkas))}</b><span>Total Rencana ARKAS</span></div>
          <div class="dk-tile sec"><b>${m.nOk}/${m.nYa}</b><span>Berbiaya Teranggarkan</span></div>
          <div class="dk-tile blue"><b>${esc(m.pagu ? rp(m.pagu) : '-')}</b><span>Pagu BOS Setahun</span></div>
          <div class="dk-tile"><b>${esc(m.vStatus)}</b><span>Verifikasi Kecamatan</span></div>
        </div>
        <div class="dk-photo-box">${photoHtml(slidePhotos.profil_kpi, 'Foto Profil Sekolah')}</div>
      </div>
    </div>`;
  } else if (slideId === 'highlight6') {
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>Sorotan 6 Indikator Utama</h2><p>Capaian Rapor Pendidikan ${esc(ctx.rapor?.tahun || '')}</p></div>
      <div class="dk-grid3">
        ${m.l1.slice(0, 6).map((ind, i) => `<div class="dk-hl ${i % 2 === 0 ? 'blue' : ''}">
          ${binder}
          <small>${esc(ind.kode)}</small>
          <b>${esc(ind.skor || '-')}</b>
          <div class="dk-hl-nm">${esc(ind.nama)}</div>
          <div class="dk-hl-meta">${esc(short(ind.capaian))} • Lalu: ${esc(ind.skor_lalu || '-')}</div>
        </div>`).join('') || '<div class="dk-empty">Unggah Rapor Pendidikan untuk menampilkan indikator.</div>'}
      </div>
    </div>`;
  } else if (slideId === 'chart_rapor') {
    const show = m.scored.slice(0, 8);
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>Grafik Capaian Rapor Pendidikan</h2><p>Arahkan kursor ke batang grafik untuk detail skor &amp; selisih tahun lalu</p></div>
      <div class="dk-chart-card">
        <div class="dk-bars">
          ${show.length ? show.map((ind, i) => {
            const v = Math.max(0, Math.min(100, scoreNum(ind.skor) || 0));
            const bad = /^(Kurang|Di bawah|Jauh)/i.test(ind.capaian);
            const tip = `${ind.kode} ${ind.nama}: ${ind.skor} (${short(ind.capaian)})${ind.skor_lalu ? ` | Tahun lalu: ${ind.skor_lalu}` : ''}`;
            return `<div class="dk-bar-col bar-hover" data-tip="${esc(tip)}">
              <div class="dk-bar-val">${fmt(v)}</div>
              <div class="dk-bar-track"><div class="dk-bar-fill ${bad ? 'coral' : (i % 2 ? 'alt' : '')}" style="height:${Math.max(8, v)}%"></div></div>
              <div class="dk-bar-lbl"><b>${esc(ind.kode)}</b><span>${esc(ind.nama.slice(0, 14))}</span></div>
            </div>`;
          }).join('') : '<div class="dk-empty">Belum ada skor indikator utama.</div>'}
        </div>
      </div>
    </div>`;
  } else if (slideId === 'pilar_rkt') {
    const pils = m.rkts.slice(0, 4);
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>4 Pilar Program RKT Utama</h2><p>Pemetaan 8 SNP &amp; foto dokumentasi per pilar</p></div>
      <div class="dk-pilar-rail">${[0, 1, 2, 3].map(i => `<span class="${i === 0 ? 'on' : ''}">0${i + 1} · ${esc(pils[i] ? (SNP_SHORT[pils[i].snp] || `Pilar ${i + 1}`) : `Pilar ${i + 1}`)}</span>`).join('')}</div>
      <div class="dk-grid4">
        ${[0, 1, 2, 3].map(i => {
          const r = pils[i];
          return `<div class="dk-pilar">
            <div class="dk-pilar-img">${photoHtml(slidePhotos[`pilar_${i}`] || (i === 0 ? slidePhotos.pilar_rkt : ''), `Foto Pilar ${i + 1}`)}</div>
            <div class="dk-pilar-txt ${i % 2 === 0 ? 'blue' : ''}">
              <b>${esc(r ? r.kegiatan : 'Tambahkan kegiatan RKT')}</b>
              <small>${esc(r ? `PIC: ${r.pic || '-'}` : '-')}</small>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  } else if (slideId === 'akar_benahi') {
    const list = m.benahis.slice(0, 4);
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>Matriks Akar Masalah &amp; Program Benahi</h2><p>Prioritas utama Rapor Pendidikan</p></div>
      <div class="dk-il-wrap">
        <div class="dk-il-bridge"></div>
        ${[0, 1, 2, 3].map(i => {
          const b = list[i], blue = i === 0 || i === 3;
          return `<div class="dk-il-tile ${blue ? 'blue' : ''}">
            ${binder}
            <small>${esc(b ? b.identifikasi : `Prioritas ${i + 1}`)}</small>
            <b>${esc(b ? b.program : 'Belum ada data benahi')}</b>
            <p>${esc(b ? 'Akar: ' + b.akar : '-')}</p>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  } else if (slideId === 'rkjm') {
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>Proyeksi RKJM 4 Tahun (${esc(m.periode)})</h2><p>Baseline dan target capaian indikator prioritas</p></div>
      <div class="dk-tbl-wrap"><table class="dk-tbl"><thead><tr><th>Indikator</th><th>Baseline</th>${m.yrs.map(y => `<th>${esc(y)}</th>`).join('')}</tr></thead><tbody>
        ${m.rkjm.slice(0, 8).map(r => `<tr><td>${esc(r.indikator)}</td><td class="c">${fmt(r.baseline)}</td><td class="c">${fmt(r.target1)}</td><td class="c">${fmt(r.target2)}</td><td class="c">${fmt(r.target3)}</td><td class="c">${fmt(r.target4)}</td></tr>`).join('') || '<tr><td colspan="6" class="c">Belum ada data RKJM.</td></tr>'}
      </tbody></table></div>
    </div>`;
  } else if (slideId === 'rkt_snp') {
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>Rekap RKT Berdasarkan 8 SNP</h2><p>${m.rkts.length} Kegiatan (${m.rktBenahi.length} Benahi • ${m.rktRutin.length} Rutin)</p></div>
      <div class="dk-tbl-wrap"><table class="dk-tbl"><thead><tr><th>Standar Nasional Pendidikan</th><th>Benahi</th><th>Rutin</th><th>Jumlah</th><th>Anggaran</th></tr></thead><tbody>
        ${m.snpStats.map(x => `<tr><td>${esc(x.st)}</td><td class="c">${x.bList}</td><td class="c">${x.rList}</td><td class="c"><b>${x.jml}</b></td><td class="r">${rp(x.ang)}</td></tr>`).join('')}
        <tr class="tot"><td><b>TOTAL</b></td><td class="c"><b>${m.rktBenahi.length}</b></td><td class="c"><b>${m.rktRutin.length}</b></td><td class="c"><b>${m.rkts.length}</b></td><td class="r"><b>${rp(m.totalArkas)}</b></td></tr>
      </tbody></table></div>
    </div>`;
  } else if (slideId === 'jadwal') {
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>Jadwal Pelaksanaan RKT 12 Bulan</h2><p>Tahun Ajaran ${esc(m.TA)} • Matriks Januari–Desember</p></div>
      <div class="dk-tbl-wrap"><table class="dk-tbl mini"><thead><tr><th>Kegiatan</th><th>SNP</th>${BULAN_PENDEK.map(b => `<th>${b.slice(0, 3)}</th>`).join('')}</tr></thead><tbody>
        ${m.rkts.slice(0, 9).map(r => {
          const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
          return `<tr><td>${esc(r.kegiatan.slice(0, 42))}</td><td class="c">${esc(SNP_SHORT[r.snp] || '-')}</td>${[...mask].map(b => `<td class="c ${b === '1' ? 'ck' : ''}">${b === '1' ? '✓' : ''}</td>`).join('')}</tr>`;
        }).join('') || '<tr><td colspan="14" class="c">Belum ada kegiatan RKT.</td></tr>'}
      </tbody></table></div>
    </div>`;
  } else if (slideId === 'anggaran') {
    const maxS = Math.max(1, ...m.byBulan.map(x => x.sum));
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>Grafik Belanja ARKAS Bulanan</h2><p>Total: <b>${rp(m.totalArkas)}</b> • Pagu BOS: ${m.pagu ? rp(m.pagu) : 'Belum diisi'} • Arahkan kursor ke batang</p></div>
      <div class="dk-chart-card">
        <div class="dk-bars tight">
          ${m.byBulan.map((x, i) => {
            const h = x.sum > 0 ? Math.max(8, Math.round(x.sum / maxS * 100)) : 4;
            const tip = `${x.b}: ${rp(x.sum)} (${x.cnt} item belanja)`;
            return `<div class="dk-bar-col bar-hover" data-tip="${esc(tip)}">
              <div class="dk-bar-val">${x.sum > 0 ? `${Math.round(x.sum / 100000) / 10}jt` : '-'}</div>
              <div class="dk-bar-track"><div class="dk-bar-fill ${x.sum > 0 ? (i % 2 ? 'alt' : '') : 'empty'}" style="height:${h}%"></div></div>
              <div class="dk-bar-lbl"><b>${x.short}</b></div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  } else if (slideId === 'monev') {
    inner = `<div class="dk-body">
      <div class="dk-hd"><h2>Monitoring, Evaluasi &amp; Verifikasi</h2><p>Sinkron langsung dengan Admin Kecamatan Ambulu</p></div>
      <div class="dk-split">
        <div class="dk-mv-card">
          ${binder}
          <small>STATUS VERIFIKASI KECAMATAN</small>
          <h3>${esc(m.vStatus.toUpperCase())}</h3>
          <p>${esc(ctx.verifLatest?.catatan || 'Dokumen PBD siap diverifikasi atau dilaksanakan sesuai jadwal tahun ajaran.')}</p>
          <div class="dk-mv-by">Pemeriksa: ${esc(ctx.verifLatest?.reviewer_nama || m.dk.pengawas || 'Admin Kecamatan Ambulu')}</div>
        </div>
        <div class="dk-photo-box">${photoHtml(slidePhotos.monev, 'Foto Rapat / Monitoring')}</div>
      </div>
    </div>`;
  } else if (slideId === 'penutup') {
    inner = `<div class="dk-body dk-close">
      <div class="dk-close-brand">${esc(m.s.nama || 'SATUAN PENDIDIKAN')}</div>
      <div class="dk-close-banner">
        <div>
          <h2>Terima Kasih<br>&amp; Komitmen Bersama</h2>
          <p>Mari wujudkan peningkatan mutu layanan pendidikan berbasis data • TA ${esc(m.TA)}</p>
          <small>Kepala Sekolah: ${esc(m.s.kepala || '-')} • NIP. ${esc(m.s.nip_kepala || '-')}</small>
        </div>
        <div class="dk-seal">✓</div>
      </div>
    </div>`;
  }

  const vars = `--dk-bg:#${T.bg};--dk-pri:#${T.pri};--dk-sec:#${T.sec};--dk-acc:#${T.acc};--dk-on-pri:#${T.onPri};--dk-on-sec:#${T.onSec};--dk-on-acc:#${T.onAcc};--dk-sub-pri:#${T.subOnPri};--dk-soft:#${T.soft};--dk-trk:#${T.barTrk};--dk-ink:#${T.ink};--dk-mut:#${T.mut};--dk-title:#${T.titleCol}`;
  return `<div class="dk-slide tpl-${esc(T.id)} ${isCover ? 'is-cover' : ''}" data-slide-id="${esc(slideId)}" style="${vars}">
    ${!isCover ? `<div class="dk-orb sm" style="${orbStyle}"></div>` : ''}
    <div class="dk-main">${inner}</div>
    ${rail}
  </div>`;
}
