/* ===== EKSPOR RAPOR PBD (ISI OTOMATIS 3. LEMBAR KERJA RKJP & 4. LEMBAR KERJA ARKAS) ===== */
import { BULAN } from './config.js';
import { api, idbGetFile, idbPutFile, base64ToBuf } from './api.js';

const CRC_TBL = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();
export function crc32(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC_TBL[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
async function inflateRaw(u8) {
  const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function deflateRaw(u8) {
  const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
function zipRead(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const td = new TextDecoder('utf-8');
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Struktur ZIP file .xlsx tidak dikenali');
  const cdCount = dv.getUint16(eocd + 10, true), cdOffset = dv.getUint32(eocd + 16, true);
  if (cdOffset === 0xFFFFFFFF || cdCount === 0xFFFF) throw new Error('Format ZIP64 belum didukung');
  const entries = [];
  let p = cdOffset;
  for (let i = 0; i < cdCount; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('Central Directory ZIP tidak valid');
    const verMade = dv.getUint16(p + 4, true), verNeed = dv.getUint16(p + 6, true);
    const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true);
    const modTime = dv.getUint16(p + 12, true), modDate = dv.getUint16(p + 14, true);
    const crc = dv.getUint32(p + 16, true), compSize = dv.getUint32(p + 20, true), uncompSize = dv.getUint32(p + 24, true);
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), cmtLen = dv.getUint16(p + 32, true);
    const intAttr = dv.getUint16(p + 36, true), extAttr = dv.getUint32(p + 38, true), localOffset = dv.getUint32(p + 42, true);
    const nameBytes = u8.slice(p + 46, p + 46 + nameLen), name = td.decode(nameBytes);
    const cdExtra = u8.slice(p + 46 + nameLen, p + 46 + nameLen + extraLen);
    const cmtBytes = u8.slice(p + 46 + nameLen + extraLen, p + 46 + nameLen + extraLen + cmtLen);
    if (dv.getUint32(localOffset, true) !== 0x04034b50) throw new Error('Local header tidak valid: ' + name);
    const lNameLen = dv.getUint16(localOffset + 26, true), lExtraLen = dv.getUint16(localOffset + 28, true);
    const dataOffset = localOffset + 30 + lNameLen + lExtraLen;
    entries.push({ name, nameBytes, verMade, verNeed, flags: flags & ~0x0008, method, modTime, modDate, crc, compSize, uncompSize, intAttr, extAttr, cdExtra, cmtBytes, compData: u8.slice(dataOffset, dataOffset + compSize), modData: null });
    p += 46 + nameLen + extraLen + cmtLen;
  }
  return entries;
}
async function zipEntryBytes(e) {
  if (e.modData) return e.modData;
  if (e.method === 0) return e.compData;
  if (e.method === 8) return await inflateRaw(e.compData);
  throw new Error('Metode kompresi ZIP tidak didukung: ' + e.method);
}
export async function zipWrite(entries) {
  const localParts = [], cdParts = [];
  let offset = 0;
  for (const e of entries) {
    let { method, crc, uncompSize, compData, flags, cdExtra } = e;
    if (e.modData) {
      const raw = e.modData;
      uncompSize = raw.length; crc = crc32(raw); flags = (flags | 0x0800) & ~0x0008; cdExtra = new Uint8Array(0);
      try { const def = await deflateRaw(raw); if (def.length < raw.length) { method = 8; compData = def; } else { method = 0; compData = raw; } }
      catch { method = 0; compData = raw; }
    }
    const compSize = compData.length;
    const lfh = new Uint8Array(30 + e.nameBytes.length), ldv = new DataView(lfh.buffer);
    ldv.setUint32(0, 0x04034b50, true); ldv.setUint16(4, e.verNeed || 20, true); ldv.setUint16(6, flags, true);
    ldv.setUint16(8, method, true); ldv.setUint16(10, e.modTime, true); ldv.setUint16(12, e.modDate, true);
    ldv.setUint32(14, crc, true); ldv.setUint32(18, compSize, true); ldv.setUint32(22, uncompSize, true);
    ldv.setUint16(26, e.nameBytes.length, true); ldv.setUint16(28, 0, true);
    lfh.set(e.nameBytes, 30); localParts.push(lfh, compData);

    const cdh = new Uint8Array(46 + e.nameBytes.length + cdExtra.length + e.cmtBytes.length), cdv = new DataView(cdh.buffer);
    cdv.setUint32(0, 0x02014b50, true); cdv.setUint16(4, e.verMade || 20, true); cdv.setUint16(6, e.verNeed || 20, true);
    cdv.setUint16(8, flags, true); cdv.setUint16(10, method, true); cdv.setUint16(12, e.modTime, true); cdv.setUint16(14, e.modDate, true);
    cdv.setUint32(16, crc, true); cdv.setUint32(20, compSize, true); cdv.setUint32(24, uncompSize, true);
    cdv.setUint16(28, e.nameBytes.length, true); cdv.setUint16(30, cdExtra.length, true); cdv.setUint16(32, e.cmtBytes.length, true);
    cdv.setUint16(34, 0, true); cdv.setUint16(36, e.intAttr || 0, true); cdv.setUint32(38, e.extAttr || 0, true); cdv.setUint32(42, offset, true);
    cdh.set(e.nameBytes, 46); cdh.set(cdExtra, 46 + e.nameBytes.length); cdh.set(e.cmtBytes, 46 + e.nameBytes.length + cdExtra.length);
    cdParts.push(cdh); offset += lfh.length + compSize;
  }
  const cdSize = cdParts.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22), edv = new DataView(eocd.buffer);
  edv.setUint32(0, 0x06054b50, true); edv.setUint16(8, entries.length, true); edv.setUint16(10, entries.length, true);
  edv.setUint32(12, cdSize, true); edv.setUint32(16, offset, true);
  const out = new Uint8Array(offset + cdSize + 22);
  let pos = 0;
  for (const p of localParts) { out.set(p, pos); pos += p.length; }
  for (const p of cdParts) { out.set(p, pos); pos += p.length; }
  out.set(eocd, pos);
  return out;
}

const colToIdx = s => { let n = 0; for (let i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n - 1; };
const idxToCol = i => { let s = '', n = i + 1; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const splitRef = ref => { const m = /^(\$?)([A-Z]+)(\$?)(\d+)$/.exec(String(ref || '')); return m ? { absC: m[1], col: m[2], colIdx: colToIdx(m[2]), absR: m[3], row: parseInt(m[4], 10) } : null; };
const shiftSingleRef = (ref, after, d) => { const p = splitRef(ref); return p && p.row > after ? `${p.absC}${p.col}${p.absR}${p.row + d}` : ref; };
const shiftRangeRef = (ref, after, d, expandCross = true) => String(ref || '').split(' ').map(part => {
  const ab = part.split(':'); if (ab.length === 1) return shiftSingleRef(ab[0], after, d);
  const a = splitRef(ab[0]), b = splitRef(ab[1]); if (!a || !b) return part;
  if (a.row > after) return `${a.absC}${a.col}${a.absR}${a.row + d}:${b.absC}${b.col}${b.absR}${b.row + d}`;
  if (expandCross && b.row > after) return `${ab[0]}:${b.absC}${b.col}${b.absR}${b.row + d}`;
  return part;
}).join(' ');
const shiftFormulaRows = (f, after, d) => f ? f.replace(/"(?:""|[^"])*"|(\$?[A-Z]+)(\$?)(\d+)(?!\w|\()/g, (m, c, ar, r) => !c ? m : (parseInt(r, 10) > after ? `${c}${ar}${parseInt(r, 10) + d}` : m)) : f;
function resolveZipPath(baseDir, target) {
  if (!target) return '';
  const clean = target.startsWith('/') ? target.slice(1) : (baseDir ? baseDir + '/' : '') + target;
  const parts = [];
  for (const seg of clean.split('/')) { if (!seg || seg === '.') continue; if (seg === '..') parts.pop(); else parts.push(seg); }
  return parts.join('/');
}
function parseXml(str) {
  const doc = new DOMParser().parseFromString(str, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('XML dalam file Excel tidak valid');
  return doc;
}
function xmlTextBytes(doc) {
  let s = new XMLSerializer().serializeToString(doc);
  if (!s.startsWith('<?xml')) s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + s;
  return new TextEncoder().encode(s);
}
function readSharedStrings(xmlDoc) {
  if (!xmlDoc) return [];
  const list = [];
  for (const si of xmlDoc.getElementsByTagNameNS('*', 'si')) {
    let txt = '';
    for (const t of si.getElementsByTagNameNS('*', 't')) {
      let skip = false, p = t.parentNode;
      while (p && p !== si) { if (p.localName === 'rPh') { skip = true; break; } p = p.parentNode; }
      if (!skip) txt += t.textContent || '';
    }
    list.push(txt);
  }
  return list;
}
function cellPlainText(c, sst) {
  if (!c) return '';
  const t = c.getAttribute('t');
  if (t === 's') { const v = c.getElementsByTagNameNS('*', 'v')[0]; const idx = v ? parseInt(v.textContent, 10) : NaN; return isNaN(idx) ? '' : (sst[idx] ?? ''); }
  if (t === 'inlineStr') return [...c.getElementsByTagNameNS('*', 't')].map(tn => tn.textContent || '').join('');
  const v = c.getElementsByTagNameNS('*', 'v')[0];
  return v ? (v.textContent || '') : '';
}
function rowMapOf(sd) { const m = new Map(); for (const r of sd.children) if (r.localName === 'row') m.set(parseInt(r.getAttribute('r'), 10), r); return m; }
function rowCellsText(rowEl, sst) {
  const out = {}; if (!rowEl) return out;
  for (const c of rowEl.children) if (c.localName === 'c') { const p = splitRef(c.getAttribute('r')); if (p) out[p.col] = cellPlainText(c, sst).trim(); }
  return out;
}
function getColWidths(doc) {
  const w = {};
  for (const col of doc.getElementsByTagNameNS('*', 'col')) {
    const a = parseInt(col.getAttribute('min'), 10), b = parseInt(col.getAttribute('max'), 10), width = parseFloat(col.getAttribute('width'));
    if (!isNaN(a) && !isNaN(b) && !isNaN(width)) for (let i = a; i <= Math.min(b, 50); i++) w[idxToCol(i - 1)] = width;
  }
  return w;
}
function estimateRowHeight(vals, cols, colWidths, baseHt) {
  let maxLines = 1;
  cols.forEach((col, i) => {
    const raw = vals[i]; if (raw == null || typeof raw !== 'string') return;
    const ch = Math.max(8, Math.floor((colWidths[col] || 18) * 1.05));
    let lines = 0; for (const part of raw.split('\n')) lines += Math.max(1, Math.ceil(part.length / ch));
    if (lines > maxLines) maxLines = lines;
  });
  return Math.min(409, Math.max(baseHt || 20, maxLines * 14.2 + 8));
}
function setXmlCell(doc, ns, rowEl, col, rowNum, style, spec) {
  const colIdx = colToIdx(col);
  let target = null, insertBefore = null;
  for (const c of rowEl.children) {
    if (c.localName !== 'c') continue;
    const p = splitRef(c.getAttribute('r')); if (!p) continue;
    if (p.col === col) { target = c; break; }
    if (p.colIdx > colIdx) { insertBefore = c; break; }
  }
  if (!target) { target = doc.createElementNS(ns, 'c'); target.setAttribute('r', col + rowNum); rowEl.insertBefore(target, insertBefore); }
  while (target.firstChild) target.removeChild(target.firstChild);
  target.removeAttribute('t');
  if (style != null && style !== '') target.setAttribute('s', style);
  if (spec == null || spec === '') return target;
  if (typeof spec === 'number' && isFinite(spec)) { const v = doc.createElementNS(ns, 'v'); v.textContent = String(spec); target.appendChild(v); }
  else if (typeof spec === 'object' && spec.f != null) {
    const f = doc.createElementNS(ns, 'f'); f.textContent = spec.f; target.appendChild(f);
    if (spec.v != null && isFinite(spec.v)) { const v = doc.createElementNS(ns, 'v'); v.textContent = String(spec.v); target.appendChild(v); }
  } else {
    target.setAttribute('t', 'inlineStr');
    const is = doc.createElementNS(ns, 'is'), t = doc.createElementNS(ns, 't'), str = String(spec);
    if (/^\s|\s$|\n|\t/.test(str)) t.setAttribute('xml:space', 'preserve');
    t.textContent = str; is.appendChild(t); target.appendChild(is);
  }
  return target;
}
function getRowStyles(rowEl, cols) {
  const s = {}; if (!rowEl) return s;
  for (const c of rowEl.children) if (c.localName === 'c') { const p = splitRef(c.getAttribute('r')); if (p && cols.includes(p.col) && c.hasAttribute('s')) s[p.col] = c.getAttribute('s'); }
  return s;
}
function shiftSheetRows(doc, afterRow, delta) {
  if (delta <= 0) return;
  const sd = doc.getElementsByTagNameNS('*', 'sheetData')[0];
  const rows = [...sd.children].filter(el => el.localName === 'row');
  for (let i = rows.length - 1; i >= 0; i--) {
    const rowEl = rows[i], rNum = parseInt(rowEl.getAttribute('r'), 10);
    if (rNum <= afterRow) continue;
    rowEl.setAttribute('r', String(rNum + delta));
    for (const c of rowEl.children) {
      if (c.localName !== 'c') continue;
      const p = splitRef(c.getAttribute('r')); if (p) c.setAttribute('r', p.col + (p.row + delta));
      const f = c.getElementsByTagNameNS('*', 'f')[0];
      if (f && f.textContent) f.textContent = shiftFormulaRows(f.textContent, afterRow, delta);
    }
  }
  for (const tag of ['mergeCell', 'hyperlink', 'dataValidation', 'autoFilter']) {
    for (const el of doc.getElementsByTagNameNS('*', tag)) {
      const attr = el.hasAttribute('sqref') ? 'sqref' : el.hasAttribute('ref') ? 'ref' : null;
      if (attr) el.setAttribute(attr, shiftRangeRef(el.getAttribute(attr), afterRow, delta, tag !== 'mergeCell'));
    }
  }
  for (const cf of doc.getElementsByTagNameNS('*', 'conditionalFormatting')) {
    if (cf.hasAttribute('sqref')) cf.setAttribute('sqref', shiftRangeRef(cf.getAttribute('sqref'), afterRow, delta, true));
  }
}
function ensureRow(doc, ns, sd, rowNum, protoRow) {
  let insertBefore = null;
  for (const r of sd.children) {
    if (r.localName !== 'row') continue;
    const n = parseInt(r.getAttribute('r'), 10);
    if (n === rowNum) return r;
    if (n > rowNum) { insertBefore = r; break; }
  }
  const el = doc.createElementNS(ns, 'row'); el.setAttribute('r', String(rowNum));
  if (protoRow) for (const attr of ['spans', 's', 'customFormat']) if (protoRow.hasAttribute(attr)) el.setAttribute(attr, protoRow.getAttribute(attr));
  sd.insertBefore(el, insertBefore);
  return el;
}
function updateDimension(doc, maxCol, fallbackMaxRow) {
  const dim = doc.getElementsByTagNameNS('*', 'dimension')[0]; if (!dim) return;
  const sd = doc.getElementsByTagNameNS('*', 'sheetData')[0];
  let maxR = fallbackMaxRow || 1;
  for (const r of sd.children) if (r.localName === 'row') maxR = Math.max(maxR, parseInt(r.getAttribute('r'), 10) || 1);
  const cur = (dim.getAttribute('ref') || 'A1:A1').split(':'), end = splitRef(cur[1] || cur[0]);
  dim.setAttribute('ref', `${cur[0] || 'A1'}:${end && end.colIdx > colToIdx(maxCol) ? end.col : maxCol}${maxR}`);
}
function isFullWidthMerge(merges, rNum, minCols) {
  return merges.some(m => {
    const ab = m.split(':'); if (ab.length !== 2) return false;
    const a = splitRef(ab[0]), b = splitRef(ab[1]);
    return a && b && a.row <= rNum && b.row >= rNum && (b.colIdx - a.colIdx + 1) >= minCols;
  });
}

function patchRkjpSheet(doc, sst, dataRows, school) {
  const ns = doc.documentElement.namespaceURI, sd = doc.getElementsByTagNameNS('*', 'sheetData')[0];
  const rmap = rowMapOf(sd), merges = [...doc.getElementsByTagNameNS('*', 'mergeCell')].map(m => m.getAttribute('ref') || '');
  const colWidths = getColWidths(doc);
  let headerRow = 0, namaRow = 0, npsnRow = 0;
  for (const [rNum, rEl] of [...rmap.entries()].sort((a, b) => a[0] - b[0])) {
    const txt = rowCellsText(rEl, sst);
    if (!namaRow && /^nama\s*satuan/i.test(txt.A || '')) namaRow = rNum;
    if (!npsnRow && /^npsn$/i.test(txt.A || '')) npsnRow = rNum;
    if (!headerRow && /^no$/i.test(txt.A || '') && /identifikasi/i.test(txt.B || '')) headerRow = rNum;
  }
  if (namaRow) { const rEl = ensureRow(doc, ns, sd, namaRow); setXmlCell(doc, ns, rEl, 'C', namaRow, getRowStyles(rEl, ['C']).C, school.nama || ''); }
  if (npsnRow) { const rEl = ensureRow(doc, ns, sd, npsnRow); setXmlCell(doc, ns, rEl, 'C', npsnRow, getRowStyles(rEl, ['C']).C, school.npsn || ''); }
  if (!headerRow) headerRow = 10;
  let startRow = headerRow + 1;
  while (startRow <= headerRow + 8) {
    const joined = Object.values(rowCellsText(rmap.get(startRow), sst)).join(' ');
    const inContohMerge = merges.some(m => {
      const ab = m.split(':'); if (ab.length !== 2) return false;
      const p1 = splitRef(ab[0]), p2 = splitRef(ab[1]);
      return p1 && p2 && startRow >= p1.row && startRow <= p2.row && /\[?contoh\]?/i.test(Object.values(rowCellsText(rmap.get(p1.row), sst)).join(' '));
    });
    if (/\[?contoh\]?/i.test(joined) || inContohMerge) startRow++; else break;
  }
  let tplEnd = startRow;
  for (let r = startRow; r <= startRow + 50; r++) {
    const rEl = rmap.get(r); if (!rEl) break;
    const joined = Object.values(rowCellsText(rEl, sst)).join(' ');
    if (isFullWidthMerge(merges, r, 4) || /silakan tambahkan|dokumen rencana kerja/i.test(joined)) break;
    tplEnd = r;
  }
  const tplSlots = Math.max(1, tplEnd - startRow + 1), cols = ['A','B','C','D','E','F'];
  const protoRow = rmap.get(startRow), protoStyles = getRowStyles(protoRow, cols);
  const baseHt = protoRow ? parseFloat(protoRow.getAttribute('ht')) || 22 : 22;
  const extra = Math.max(0, dataRows.length - tplSlots);
  if (extra > 0) shiftSheetRows(doc, tplEnd, extra);
  const totalSlots = Math.max(tplSlots, dataRows.length);
  for (let i = 0; i < totalSlots; i++) {
    const rNum = startRow + i, rowEl = ensureRow(doc, ns, sd, rNum, protoRow), row = dataRows[i];
    if (row) {
      const vals = [i + 1, row.identifikasi, row.akar, row.kegiatan, row.implementasi, row.berbiaya];
      cols.forEach((col, j) => setXmlCell(doc, ns, rowEl, col, rNum, protoStyles[col], vals[j]));
      rowEl.setAttribute('ht', estimateRowHeight(vals, cols, colWidths, baseHt).toFixed(1));
      rowEl.setAttribute('customHeight', '1');
    } else cols.forEach(col => setXmlCell(doc, ns, rowEl, col, rNum, protoStyles[col], col === 'A' ? i + 1 : ''));
  }
  updateDimension(doc, 'F', startRow + totalSlots);
  return { tplEnd, extra };
}
function patchArkasSheet(doc, sst, dataRows, totalVal) {
  const ns = doc.documentElement.namespaceURI, sd = doc.getElementsByTagNameNS('*', 'sheetData')[0];
  const rmap = rowMapOf(sd), merges = [...doc.getElementsByTagNameNS('*', 'mergeCell')].map(m => m.getAttribute('ref') || '');
  const colWidths = getColWidths(doc);
  let headerRow = 0;
  for (const [rNum, rEl] of [...rmap.entries()].sort((a, b) => a[0] - b[0])) {
    const txt = rowCellsText(rEl, sst);
    if (/^no$/i.test(txt.A || '') && /kegiatan/i.test(txt.B || '') && /arkas/i.test((txt.D || '') + (txt.E || ''))) { headerRow = rNum; break; }
  }
  if (!headerRow) headerRow = 7;
  let startRow = headerRow + 1;
  while (startRow <= headerRow + 6) {
    if (/\[?contoh\]?/i.test(Object.values(rowCellsText(rmap.get(startRow), sst)).join(' '))) startRow++; else break;
  }
  let tplEnd = startRow;
  for (let r = startRow; r <= startRow + 50; r++) {
    const rEl = rmap.get(r); if (!rEl) break;
    if (isFullWidthMerge(merges, r, 6) || /silakan tambahkan/i.test(Object.values(rowCellsText(rEl, sst)).join(' '))) break;
    tplEnd = r;
  }
  const tplSlots = Math.max(1, tplEnd - startRow + 1), cols = ['A','B','C','D','E','F','G','H','I','J'];
  const protoRow = rmap.get(startRow), protoStyles = getRowStyles(protoRow, cols);
  const baseHt = protoRow ? parseFloat(protoRow.getAttribute('ht')) || 22 : 22;
  const needed = dataRows.length ? dataRows.length + 1 : 0, extra = Math.max(0, needed - tplSlots);
  if (extra > 0) shiftSheetRows(doc, tplEnd, extra);
  const totalSlots = Math.max(tplSlots, needed);
  for (let i = 0; i < totalSlots; i++) {
    const rNum = startRow + i, rowEl = ensureRow(doc, ns, sd, rNum, protoRow);
    if (i < dataRows.length) {
      const row = dataRows[i];
      const vals = [i + 1, row.kegiatan, row.implementasi, row.kegiatan_arkas, row.uraian, row.bulan, row.jumlah, row.satuan, row.harga, { f: `G${rNum}*I${rNum}`, v: row.total }];
      cols.forEach((col, j) => setXmlCell(doc, ns, rowEl, col, rNum, protoStyles[col], vals[j]));
      rowEl.setAttribute('ht', estimateRowHeight(vals, cols, colWidths, baseHt).toFixed(1));
      rowEl.setAttribute('customHeight', '1');
    } else if (dataRows.length && i === dataRows.length) {
      const lastData = startRow + dataRows.length - 1;
      cols.forEach(col => setXmlCell(doc, ns, rowEl, col, rNum, protoStyles[col], col === 'B' ? 'TOTAL ANGGARAN' : col === 'J' ? { f: `SUM(J${startRow}:J${lastData})`, v: totalVal } : ''));
      rowEl.setAttribute('ht', Math.max(baseHt, 24).toFixed(1));
      rowEl.setAttribute('customHeight', '1');
    } else cols.forEach(col => setXmlCell(doc, ns, rowEl, col, rNum, protoStyles[col], col === 'A' ? i + 1 : ''));
  }
  updateDimension(doc, 'J', startRow + totalSlots);
  return { tplEnd, extra };
}
function patchDrawingXml(doc, tplEnd, extra, schoolInfo) {
  let changed = false;
  if (extra > 0) {
    for (const rEl of doc.getElementsByTagNameNS('*', 'row')) {
      const p = rEl.parentNode;
      if (p && (p.localName === 'from' || p.localName === 'to')) {
        const n = parseInt(rEl.textContent, 10);
        if (!isNaN(n) && n >= tplEnd) { rEl.textContent = String(n + extra); changed = true; }
      }
    }
  }
  if (schoolInfo) {
    const anchors = [...doc.getElementsByTagNameNS('*', 'twoCellAnchor'), ...doc.getElementsByTagNameNS('*', 'oneCellAnchor')];
    for (const an of anchors) {
      const from = an.getElementsByTagNameNS('*', 'from')[0];
      const colEl = from ? from.getElementsByTagNameNS('*', 'col')[0] : null;
      const fromCol = colEl ? parseInt(colEl.textContent, 10) : 0;
      for (const pEl of an.getElementsByTagNameNS('*', 'p')) {
        const ts = [...pEl.getElementsByTagNameNS('*', 't')]; if (!ts.length) continue;
        const orig = ts.map(t => t.textContent || '').join('');
        let next = orig;
        if (orig.includes('[Nama Daerah]') && schoolInfo.tempat) next = next.replace('[Nama Daerah]', schoolInfo.tempat);
        if (orig.includes('[tanggal] [bulan] [tahun]') && schoolInfo.tgl) next = next.replace('[tanggal] [bulan] [tahun]', schoolInfo.tgl);
        if (orig.includes('[Nama Satuan]') && schoolInfo.nama) next = next.replace('[Nama Satuan]', schoolInfo.nama);
        if (/^Nama Lengkap:\s*$/.test(orig.trim())) { const nm = fromCol <= 2 ? schoolInfo.komite : schoolInfo.kepala; if (nm) next = 'Nama Lengkap: ' + nm; }
        if (/^NIP:\s*\(Jika ada\)\s*$/i.test(orig.trim()) && schoolInfo.nip_kepala) next = 'NIP: ' + schoolInfo.nip_kepala;
        if (next !== orig) { ts[0].textContent = next; for (let i = 1; i < ts.length; i++) ts[i].textContent = ''; changed = true; }
      }
    }
  }
  return changed;
}

export async function patchRaporXlsx(buf, payload) {
  if (typeof DecompressionStream !== 'function' || typeof CompressionStream !== 'function') throw new Error('Browser tidak mendukung CompressionStream');
  const td = new TextDecoder('utf-8'), entries = zipRead(buf);
  const byName = name => entries.find(e => e.name === name);
  const getXml = async name => { const e = byName(name); return e ? parseXml(td.decode(await zipEntryBytes(e))) : null; };
  const wbDoc = await getXml('xl/workbook.xml'), relsDoc = await getXml('xl/_rels/workbook.xml.rels');
  if (!wbDoc || !relsDoc) throw new Error('Struktur workbook Excel tidak lengkap');
  const relMap = {};
  for (const rel of relsDoc.getElementsByTagNameNS('*', 'Relationship')) relMap[rel.getAttribute('Id')] = rel.getAttribute('Target');
  const sheets = [...wbDoc.getElementsByTagNameNS('*', 'sheet')].map(sh => ({
    name: sh.getAttribute('name') || '',
    path: resolveZipPath('xl', relMap[sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] || '')
  }));
  const rkjpInfo = sheets.find(s => /RKJP/i.test(s.name)), arkasInfo = sheets.find(s => /ARKAS/i.test(s.name));
  if (!rkjpInfo || !arkasInfo) throw new Error('Sheet RKJP atau ARKAS tidak ditemukan di file asli');

  const sst = readSharedStrings(await getXml('xl/sharedStrings.xml'));
  const rkjpEntry = byName(rkjpInfo.path), rkjpDoc = parseXml(td.decode(await zipEntryBytes(rkjpEntry)));
  const rkjpShift = patchRkjpSheet(rkjpDoc, sst, payload.rkjp, payload.schoolInfo);
  rkjpEntry.modData = xmlTextBytes(rkjpDoc);

  const shiftDrawings = async (info, shift, schoolInfo) => {
    const fn = info.path.split('/').pop(), dir = info.path.slice(0, info.path.lastIndexOf('/'));
    const rels = await getXml(`${dir}/_rels/${fn}.rels`); if (!rels) return;
    for (const rel of rels.getElementsByTagNameNS('*', 'Relationship')) {
      if (/drawing$/i.test(rel.getAttribute('Type') || '')) {
        const dEntry = byName(resolveZipPath(dir, rel.getAttribute('Target') || ''));
        if (dEntry) {
          const dDoc = parseXml(td.decode(await zipEntryBytes(dEntry)));
          if (patchDrawingXml(dDoc, shift.tplEnd, shift.extra, schoolInfo)) dEntry.modData = xmlTextBytes(dDoc);
        }
      }
    }
  };
  await shiftDrawings(rkjpInfo, rkjpShift, payload.schoolInfo);

  const arkasEntry = byName(arkasInfo.path), arkasDoc = parseXml(td.decode(await zipEntryBytes(arkasEntry)));
  const arkasShift = patchArkasSheet(arkasDoc, sst, payload.arkas, payload.total);
  arkasEntry.modData = xmlTextBytes(arkasDoc);
  if (arkasShift.extra > 0) await shiftDrawings(arkasInfo, arkasShift, null);

  let calcPr = wbDoc.getElementsByTagNameNS('*', 'calcPr')[0];
  if (!calcPr) { calcPr = wbDoc.createElementNS(wbDoc.documentElement.namespaceURI, 'calcPr'); wbDoc.documentElement.appendChild(calcPr); }
  calcPr.setAttribute('fullCalcOnLoad', '1');
  byName('xl/workbook.xml').modData = xmlTextBytes(wbDoc);

  const ccIdx = entries.findIndex(e => e.name === 'xl/calcChain.xml');
  if (ccIdx >= 0) {
    entries.splice(ccIdx, 1);
    for (const rel of [...relsDoc.getElementsByTagNameNS('*', 'Relationship')]) if (/calcChain/i.test((rel.getAttribute('Target') || '') + (rel.getAttribute('Type') || ''))) rel.parentNode.removeChild(rel);
    byName('xl/_rels/workbook.xml.rels').modData = xmlTextBytes(relsDoc);
    const ctEntry = byName('[Content_Types].xml');
    if (ctEntry) {
      const ctDoc = parseXml(td.decode(await zipEntryBytes(ctEntry)));
      for (const ov of [...ctDoc.getElementsByTagNameNS('*', 'Override')]) if (/calcChain/i.test(ov.getAttribute('PartName') || '')) ov.parentNode.removeChild(ov);
      ctEntry.modData = xmlTextBytes(ctDoc);
    }
  }
  return await zipWrite(entries);
}

export function exportRaporPbdFallback(payload, indList, rekList, tahunRapor) {
  const X = window.XLSX, wb = X.utils.book_new();
  const { rkjp, arkas, total, schoolInfo } = payload;
  const wsLap = X.utils.aoa_to_sheet([
    [`LAPORAN RAPOR PENDIDIKAN ${(schoolInfo.nama || '').toUpperCase()} TAHUN ${tahunRapor || ''}`], [],
    ['No', 'Indikator', 'Capaian', `Skor Rapor ${tahunRapor || ''}`, 'Definisi Capaian', `Perubahan Skor dari Tahun ${(tahunRapor || 1) - 1}`, `Skor Rapor ${(tahunRapor || 1) - 1}`],
    ...indList.map(i => [i.kode, i.nama, i.capaian, i.skor, '', i.perubahan, i.skor_lalu])
  ]);
  wsLap['!cols'] = [{ wch: 10 }, { wch: 44 }, { wch: 24 }, { wch: 14 }, { wch: 20 }, { wch: 20 }, { wch: 14 }];
  X.utils.book_append_sheet(wb, wsLap, '2. LAPORAN RAPOR');

  const mkRek = (list, judul) => {
    const ws = X.utils.aoa_to_sheet([
      [`${judul} ${(schoolInfo.nama || '').toUpperCase()} TAHUN ${tahunRapor || ''}`], [],
      ['No', 'Identifikasi', 'Capaian', 'Skor', 'Akar Masalah Level 1', 'Akar Masalah Level 2', 'Kegiatan Benahi', 'Inspirasi Kegiatan Benahi', 'Tautan', 'Kegiatan ARKAS'],
      ...list.map((x, i) => [i + 1, x.identifikasi, x.capaian, x.skor, x.akar_utama, x.akar, x.kegiatan, x.inspirasi, '', x.kegiatan_arkas])
    ]);
    ws['!cols'] = [{ wch: 5 }, { wch: 26 }, { wch: 16 }, { wch: 10 }, { wch: 26 }, { wch: 30 }, { wch: 36 }, { wch: 46 }, { wch: 12 }, { wch: 42 }];
    return ws;
  };
  X.utils.book_append_sheet(wb, mkRek(rekList, 'REKOMENDASI KESELURUHAN PBD'), '2.1 REKOM. KESELURUHAN');
  X.utils.book_append_sheet(wb, mkRek(rekList.filter(x => x.prioritas), 'REKOMENDASI PRIORITAS PBD'), '2.2 REKOM. PRIORITAS');

  const rkjpAOA = [
    ['LEMBAR RENCANA KERJA JANGKA PENDEK (RKJP)'], [], [], [], [], [],
    ['Nama Satuan', '', schoolInfo.nama || ''], ['NPSN', '', schoolInfo.npsn || ''], [],
    ['No', 'Identifikasi', 'Akar Masalah', 'Kegiatan Benahi', 'Penjelasan Implementasi Kegiatan', 'Apakah Kegiatan Membutuhkan Biaya?'],
    ['', '[CONTOH] Kemampuan Literasi', '[CONTOH] Kompetensi membaca teks sastra', '[CONTOH] Peningkatan kompetensi guru', '[CONTOH] Diskusi mingguan guru', '[CONTOH] Ya'],
    ...(rkjp.length ? rkjp.map((x, i) => [i + 1, x.identifikasi, x.akar, x.kegiatan, x.implementasi, x.berbiaya]) : [[1, '', '', '', '', '']])
  ];
  const wsRkjp = X.utils.aoa_to_sheet(rkjpAOA);
  wsRkjp['!merges'] = [{ s:{r:0,c:0}, e:{r:0,c:5} }, { s:{r:6,c:0}, e:{r:6,c:1} }, { s:{r:6,c:2}, e:{r:6,c:5} }, { s:{r:7,c:0}, e:{r:7,c:1} }, { s:{r:7,c:2}, e:{r:7,c:5} }];
  wsRkjp['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 32 }, { wch: 36 }, { wch: 42 }, { wch: 16 }];
  X.utils.book_append_sheet(wb, wsRkjp, '3. LEMBAR KERJA RKJP');

  const arkasAOA = [
    ['LEMBAR KERJA RANCANGAN ARKAS'], [], [], [], [], [],
    ['No', 'Kegiatan Benahi', 'Penjelasan Implementasi Kegiatan', 'Kegiatan ARKAS', 'Uraian Kegiatan ARKAS', 'Bulan Dianggarkan', 'Jumlah', 'Satuan', 'Harga Satuan', 'Total'],
    ['', '[CONTOH] Peningkatan kompetensi guru', '[CONTOH] Diskusi mingguan', '[CONTOH] Pelatihan guru', '[CONTOH] Honorarium Narasumber', '[CONTOH] Juni', 1, '[CONTOH] Orang/hari', 1000000, 1000000],
    ...(arkas.length ? arkas.map((x, i) => [i + 1, x.kegiatan, x.implementasi, x.kegiatan_arkas, x.uraian, x.bulan, x.jumlah, x.satuan, x.harga, x.total]) : [[1, '', '', '', '', '', '', '', '', '']]),
    ...(arkas.length ? [['', 'TOTAL ANGGARAN', '', '', '', '', '', '', '', total]] : [])
  ];
  const wsArkas = X.utils.aoa_to_sheet(arkasAOA);
  arkas.forEach((x, i) => { wsArkas['J' + (9 + i)] = { t: 'n', f: `G${9 + i}*I${9 + i}`, v: x.total }; });
  if (arkas.length) wsArkas['J' + (9 + arkas.length)] = { t: 'n', f: `SUM(J9:J${8 + arkas.length})`, v: total };
  wsArkas['!cols'] = [{ wch: 6 }, { wch: 30 }, { wch: 34 }, { wch: 32 }, { wch: 28 }, { wch: 15 }, { wch: 10 }, { wch: 14 }, { wch: 15 }, { wch: 16 }];
  X.utils.book_append_sheet(wb, wsArkas, '4. LEMBAR KERJA ARKAS');

  const sNama = (schoolInfo.nama || 'sekolah').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '');
  X.writeFile(wb, `Rapor_PBD_${sNama}_${tahunRapor || 'Terisi'}_Terisi.xlsx`);
}

export async function getOriginalRaporBuf(raporObj) {
  const local = await idbGetFile(raporObj.id);
  if (local?.buf) return local.buf;
  if (raporObj.drive_file_id) {
    const res = await api('download_rapor_file', { rapor_id: raporObj.id, drive_file_id: raporObj.drive_file_id });
    if (res?.base64) {
      const buf = base64ToBuf(res.base64);
      await idbPutFile(raporObj.id, buf, res.nama_file || raporObj.nama_file);
      return buf;
    }
  }
  return null;
}

export { BULAN };
