import { IS_PREVIEW, APP_NAME, APP_SUB, BULAN, BULAN_PENDEK, SNP_LIST, SNP_SHORT, STATUS_VERIF, SUMBER_DANA, TABLES, KECAMATAN_DEFAULT, KABUPATEN_DEFAULT, PROVINSI_DEFAULT } from './config.js';
import { api, getToken, fileKeys, idbPutFile, idbGetFile, idbDelFile, idbRefreshKeys, bufToBase64 } from './api.js';
import { patchRaporXlsx, exportRaporPbdFallback, getOriginalRaporBuf } from './pbd-export.js';
import { esc, rp, fmt, ta, num, tgl, baris, kode, short, validLogo, delta, jadwalText, guessJadwalMask, susunDokumen, paginate } from './pbd-doc.js';

const root = document.getElementById('sk');
const $ = s => root.querySelector(s);
const $$ = s => [...root.querySelectorAll(s)];
const uid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));

const I = {
  dash: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  school: 'M3 21h18M5 21V9l7-5 7 5v12M10 21v-6h4v6',
  up: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  flag: 'M5 21V4h13l-3 4 3 4H5',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  money: 'M3 6h18v12H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h6',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M18 14a7 7 0 0 1 4 7',
  check: 'M9 12l2 2 4-4M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  lock: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z'
};
const icon = n => `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;

const MENU_LEMBAGA = [
  ['dashboard', 'Dashboard', 'dash'],
  ['sekolah', 'Sekolah', 'school'],
  ['upload', 'Upload Rapor', 'up'],
  ['analisis', 'Hasil Analisis', 'chart'],
  ['benahi', 'Benahi', 'list'],
  ['rkjm', 'RKJM', 'flag'],
  ['rkt', 'RKT (RKJP)', 'list'],
  ['arkas', 'ARKAS', 'money'],
  ['laporan', 'Laporan', 'file'],
  ['dokumen', 'Dokumen PBD', 'file'],
  ['cadangan', 'Cadangan & Import', 'up']
];
const MENU_ADMIN = [
  ['monitoring', 'Monitoring Lembaga', 'check'],
  ['akun', 'Manajemen Akun', 'users']
];

/* ===== STATE ===== */
let me = null;
let activeLembagaId = '';
let D = Object.fromEntries(TABLES.map(t => [t, []]));
let page = 'dashboard';
let tahunRapor = null;
let q = '', filter = '', snpFilter = '', tabLap = 'rkt', monFilter = '', monYear = new Date().getFullYear() + 1;
let parsed = null, attachTargetId = null;
let monitoringRows = [], adminUsers = [];
let busyCount = 0;

/* ===== HELPERS ===== */
const isAdmin = () => me?.role === 'admin';
const sekolah = () => D.sekolah[0] || {};
const dok = () => sekolah().dok || {};
const rapor = () => D.rapor.find(r => r.id === tahunRapor) || [...D.rapor].sort((a, b) => b.tahun - a.tahun)[0] || null;
const tahunRKT = () => (rapor()?.tahun || new Date().getFullYear()) + 1;
const inds = () => D.indikator.filter(i => i.rapor_id === rapor()?.id).sort((a, b) => a.urut - b.urut);
const reks = () => D.rekomendasi.filter(i => i.rapor_id === rapor()?.id).sort((a, b) => a.urut - b.urut);
const benahis = () => D.benahi.filter(b => Number(b.awal) === tahunRKT()).sort((a, b) => a.urut - b.urut);
const rkts = () => D.rkt.filter(r => Number(r.tahun) === tahunRKT()).sort((a, b) => a.urut - b.urut);
const arkasRows = () => { const ids = new Set(rkts().map(r => r.id)); return D.arkas.filter(a => ids.has(a.rkt_id)).sort((a, b) => BULAN.indexOf(a.bulan) - BULAN.indexOf(b.bulan)); };
const totalArkas = () => arkasRows().reduce((s, a) => s + Number(a.total || 0), 0);
const sumArkasByRkt = id => arkasRows().filter(a => a.rkt_id === id).reduce((s, a) => s + Number(a.total || 0), 0);
const level1 = () => inds().filter(i => i.kode.split('.').length === 2);
const verifLogs = () => D.verifikasi_log.filter(v => Number(v.tahun) === tahunRKT()).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
const verifLatest = () => verifLogs()[0] || null;
const tone = c => /^(Baik|Di atas)/i.test(c) ? 'ok' : /^(Sedang|Mencapai)/i.test(c) ? 'mid' : /^(Kurang|Di bawah|Jauh)/i.test(c) ? 'bad' : '';
const badge = c => `<span class="tag ${tone(c)}">${esc(short(c))}</span>`;
const statusTone = s => s === 'Disetujui' ? 'ok' : s === 'Diajukan' ? 'info' : s === 'Perlu Revisi' ? 'bad' : 'mid';
const statusBadge = s => `<span class="tag ${statusTone(s || 'Draft')}">${esc(s || 'Draft')}</span>`;
const logoImg = (alt = 'Logo sekolah', src = sekolah().logo) => validLogo(src) ? `<img class="logo" alt="${esc(alt)}" src="${src}">` : '';
const inspirasiList = t => String(t || '').split(/\n\s*(?=\d+\.\s)/).map(x => x.replace(/^\s*\d+\.\s*/, '').replace(/\s*Inspirasi benahi ini[\s\S]*$/, '').trim()).filter(Boolean);
const arkasList = t => String(t || '').split('\n').filter(l => /^\s*-\s*\S/.test(l)).map(l => l.replace(/^\s*-\s*/, '').trim());
const perhatian = () => {
  const p = new Set(reks().filter(r => r.prioritas).map(r => kode(r.identifikasi)));
  rkts().forEach(r => p.add(kode(r.identifikasi)));
  return level1().filter(i => !p.has(i.kode) && (tone(i.capaian) === 'bad' || delta(i) <= -10));
};
const potong = (t, n) => { const s = String(t || '').split(/(?<=\.)\s/)[0]; return s.length > n ? s.slice(0, s.lastIndexOf(' ', n)) + '…' : s; };
const angka = i => i ? String(i.skor).replace('%', '') : '';

function toast(m) {
  $('.toast')?.remove();
  root.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${esc(m)}</div>`);
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $('.toast')?.remove(), 3800);
}
function setBusy(on, label = 'Memproses...') {
  busyCount += on ? 1 : -1;
  if (busyCount < 0) busyCount = 0;
  $('.busy')?.remove();
  if (busyCount > 0) root.insertAdjacentHTML('beforeend', `<div class="busy"><div><div class="spin"></div>${esc(label)}</div></div>`);
}
async function run(fn, redraw = true, label = 'Menyimpan...') {
  setBusy(true, label);
  try { await fn(); }
  catch (e) { console.error(e); toast('Gagal: ' + e.message); }
  finally { setBusy(false); if (redraw) render(); }
}

const table = (head, rows, empty = 'Belum ada data.') => rows.length
  ? `<div class="tw"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
  : `<p class="mut">${esc(empty)}</p>`;
const act = (a, label, id = '', cls = 'sm alt') => `<button type="button" class="btn ${cls}" data-act="${a}" data-id="${esc(id)}">${label}</button>`;
const edits = (t, id) => `<div class="tools">${act('edit-' + t, 'Ubah', id)}${act('del-' + t, 'Hapus', id, 'sm del')}</div>`;

function modal(title, fields, onSave, extraHtml = '') {
  const f = ([k, label, type, val, opt]) => `<div ${type === 'area' || type === 'months' ? 'style="grid-column:1/-1"' : ''}><label for="f_${k}">${label}</label>${
    type === 'months' ? renderMonthPicker(k, val) :
    type === 'area' ? `<textarea id="f_${k}" name="${k}">${esc(val)}</textarea>` :
    type === 'select' ? `<select id="f_${k}" name="${k}">${[...new Set([...(opt || []), ...(val ? [val] : [])])].map(o => `<option value="${esc(o)}" ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` :
    `<input id="f_${k}" name="${k}" type="${type || 'text'}" value="${esc(val)}" ${type === 'number' ? 'step="any" min="0"' : ''}>`
  }</div>`;
  root.insertAdjacentHTML('beforeend', `<div class="modal"><form class="stack" aria-label="${esc(title)}"><h2>${esc(title)}</h2><div class="g2">${fields.map(f).join('')}</div>${extraHtml}<div class="row"><button type="button" class="btn alt" data-act="close">Batal</button><button class="btn">Simpan</button></div></form></div>`);
  const form = $('.modal form');
  form.querySelectorAll('[data-bln-preset]').forEach(btn => {
    btn.onclick = () => {
      const p = btn.dataset.blnPreset;
      form.querySelectorAll('.bln-item').forEach((ch, idx) => {
        ch.checked = p === 'all' ? true : p === 's1' ? idx < 6 : p === 's2' ? idx >= 6 : false;
      });
    };
  });
  form.onsubmit = e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    form.querySelectorAll('[data-bln-key]').forEach(box => {
      const bits = [...box.querySelectorAll('.bln-item')].map(c => c.checked ? '1' : '0').join('');
      v[box.dataset.blnKey] = bits;
    });
    run(async () => { await onSave(v); $('.modal')?.remove(); });
  };
}
function renderMonthPicker(k, mask) {
  const s = String(mask || '000000000000').padEnd(12, '0');
  return `<div data-bln-key="${k}">
    <div class="tools" style="margin-bottom:6px">
      <button type="button" class="btn sm alt" data-bln-preset="all">Semua (Jan–Des)</button>
      <button type="button" class="btn sm alt" data-bln-preset="s1">Smt 1 (Jan–Jun)</button>
      <button type="button" class="btn sm alt" data-bln-preset="s2">Smt 2 (Jul–Des)</button>
      <button type="button" class="btn sm alt" data-bln-preset="none">Kosongkan</button>
    </div>
    <div class="bln-grid">${BULAN_PENDEK.map((b, i) => `<label class="bln-chk"><input type="checkbox" class="bln-item" ${s[i] === '1' ? 'checked' : ''}>${b}</label>`).join('')}</div>
  </div>`;
}
const miniCalendar = mask => {
  const s = String(mask || '000000000000').padEnd(12, '0');
  return `<div class="mini-cal" title="${esc(jadwalText(s) || 'Belum dijadwalkan')}">${BULAN_PENDEK.map((b, i) => `<i class="${s[i] === '1' ? 'on' : ''}">${s[i] === '1' ? b[0] : ''}</i>`).join('')}</div><small>${esc(jadwalText(s) || 'Belum dijadwalkan')}</small>`;
};

/* ===== DATA SYNC (GAS / PREVIEW) ===== */
async function loadLembagaData(lid) {
  if (!lid) return;
  activeLembagaId = lid;
  const res = await api('load_data', { lembaga_id: lid });
  D = Object.fromEntries(TABLES.map(t => [t, Array.isArray(res.data?.[t]) ? res.data[t] : []]));
  if (!D.sekolah.length) {
    D.sekolah = [{ id: lid, npsn: me.username, nama: '', alamat: '', desa: '', kecamatan: KECAMATAN_DEFAULT, kabupaten: KABUPATEN_DEFAULT, provinsi: PROVINSI_DEFAULT, kepala: '', nip_kepala: '', komite: '', tim: '', pagu_bos: 0, logo: '', dok: {} }];
  }
  if (typeof D.sekolah[0].dok === 'string') { try { D.sekolah[0].dok = JSON.parse(D.sekolah[0].dok || '{}'); } catch { D.sekolah[0].dok = {}; } }
  tahunRapor = null;
}
async function loadMonitoring() {
  const res = await api('admin_monitoring', { tahun: monYear });
  monitoringRows = res.rows || [];
}
async function loadAdminUsers() {
  const res = await api('admin_list_users');
  adminUsers = res.users || [];
}
async function save(t, rows) {
  if (!rows.length) return;
  const norm = rows.map(r => ({ ...r }));
  await api('save_rows', { table: t, lembaga_id: activeLembagaId, rows: norm });
  norm.forEach(r => { const i = D[t].findIndex(x => x.id === r.id); i < 0 ? D[t].push(r) : D[t][i] = r; });
}
async function remove(t, ids) {
  if (!ids.length) return;
  await api('delete_rows', { table: t, lembaga_id: activeLembagaId, ids });
  const set = new Set(ids);
  D[t] = D[t].filter(r => !set.has(r.id));
  if (t === 'rapor') { D.indikator = D.indikator.filter(r => !set.has(r.rapor_id)); D.rekomendasi = D.rekomendasi.filter(r => !set.has(r.rapor_id)); await idbDelFile(ids); }
  if (t === 'rkt') D.arkas = D.arkas.filter(r => !set.has(r.rkt_id));
}

/* ===== PARSER RAPOR EXCEL ===== */
async function parseRapor(file) {
  const X = window.XLSX;
  const buf = await file.arrayBuffer();
  const wb = X.read(buf.slice(0));
  const rows = re => { const n = wb.SheetNames.find(s => re.test(s)); return n ? X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' }) : null; };
  const lap = rows(/LAPORAN RAPOR/i), all = rows(/KESELURUHAN/i), pri = rows(/REKOM.*PRIORITAS/i);
  if (!lap || !all || !pri) throw new Error('Lembar "Laporan Rapor", "Rekom. Keseluruhan", atau "Rekom. Prioritas" tidak ditemukan.');
  const s = v => String(v ?? '').trim(), t = v => s(v).startsWith('Tidak Tersedia') ? 'Tidak Tersedia' : s(v);
  const ind = lap.filter(r => /^[A-Z]\.\d+(\.\d+)?$/.test(s(r[0]))).map(r => [s(r[0]), s(r[1]).split('\n')[0], t(r[2]), t(r[3]), t(r[6]), t(r[5])]);
  const take = sh => sh.filter(r => /^\d+$/.test(s(r[0]))).map(r => [1, 2, 3, 4, 5, 6, 7, 9].map(i => s(r[i])));
  const key = v => v[0] + '|' + v[4];
  const prio = take(pri), semua = take(all), pk = new Set(prio.map(key)), ak = new Set(semua.map(key));
  const rek = [...semua.map(v => ({ v, prioritas: pk.has(key(v)) })), ...prio.filter(v => !ak.has(key(v))).map(v => ({ v, prioritas: true }))];
  if (!ind.length || !rek.length) throw new Error('Format tidak dikenali: indikator atau rekomendasi kosong.');
  const title = lap.slice(0, 3).flat().join(' ').match(/TAHUN\s+(20\d\d)/i);
  const nm = lap.slice(0, 3).flat().join(' ').match(/RAPOR PENDIDIKAN\s+(.+?)\s+TAHUN\s+20\d\d/i)?.[1] || '';
  return { tahun: title ? +title[1] : new Date().getFullYear(), nama_file: file.name, nama_sekolah: nm.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()).replace(/^(Smp|Sma|Smk|Sd)\b/, x => x.toUpperCase()), ind, rek, buf };
}
function buildImport({ tahun, nama_file, ind, rek }) {
  const raporObj = { id: uid(), tahun, nama_file, drive_file_id: '' };
  const indikator = ind.map(([kodeI, nama, capaian, skor, skor_lalu, perubahan], i) => ({ id: uid(), rapor_id: raporObj.id, urut: i, kode: kodeI, nama, capaian, skor, skor_lalu, perubahan }));
  const rekomendasi = rek.map(({ v: [identifikasi, capaian, skor, akar_utama, akar, kegiatan, inspirasi, kegiatan_arkas], prioritas }, i) =>
    ({ id: uid(), rapor_id: raporObj.id, urut: i, identifikasi, capaian, skor, akar_utama, akar, kegiatan, inspirasi, kegiatan_arkas, prioritas }));
  return { rapor: raporObj, indikator, rekomendasi };
}

/* ===== AUTO GENERATE BENAHI, RKJM, RKT, ARKAS ===== */
function guessSNP(text) {
  const t = String(text || '').toLowerCase();
  if (/asesmen|evaluasi|soal|ujian|raport/.test(t)) return 'Standar Penilaian';
  if (/kompetensi|pelatihan|refleksi|guru|ptk|kombel|workshop|narasumber/.test(t)) return 'Standar Pendidik dan Tenaga Kependidikan';
  if (/buku|perpustakaan|sarana|prasarana|sanitasi|ruang|alat peraga|media|tik|listrik|bencana/.test(t)) return 'Standar Sarana dan Prasarana';
  if (/kurikulum|silabus|atp|materi|muatan|standar isi/.test(t)) return 'Standar Isi';
  if (/anggaran|bos|pembiayaan|rkas|siplah/.test(t)) return 'Standar Pembiayaan';
  if (/visi|misi|kebijakan|manajemen|spmb|ppdb|tata tertib|rkjm|rkt|partisipasi/.test(t)) return 'Standar Pengelolaan';
  if (/karakter|lulusan|keimanan|kewargaan|kreativitas|kolaborasi|mandiri/.test(t)) return 'Standar Kompetensi Lulusan';
  return 'Standar Proses';
}
function rktFromRek(r, urut) {
  const impl = inspirasiList(r.inspirasi)[0] || r.kegiatan;
  return {
    id: uid(), tahun: tahunRKT(), urut, rekomendasi_id: r.id,
    jenis: 'Benahi', snp: guessSNP(r.kegiatan + ' ' + r.akar),
    identifikasi: r.identifikasi, akar: r.akar, kegiatan: r.kegiatan,
    inspirasi: r.kegiatan, implementasi: impl,
    indikator_hasil: `Peningkatan capaian ${r.identifikasi.replace(/^\S+\s/, '')}`,
    jadwal_bulan: '011000110000', waktu: 'Feb, Mar, Jul, Agu',
    sasaran: 'Seluruh warga sekolah', pic: '', sumber_daya: arkasList(r.kegiatan_arkas).length ? 'BOS Reguler' : 'Dukungan sekolah',
    berbiaya: arkasList(r.kegiatan_arkas).length ? 'Ya' : 'Tidak', kegiatan_arkas: r.kegiatan_arkas || ''
  };
}
async function generateBenahi() {
  const have = new Set(benahis().map(b => b.identifikasi + '|' + kode(b.akar)));
  let n = benahis().length;
  const rows = reks().filter(r => r.prioritas && !have.has(r.identifikasi + '|' + kode(r.akar))).map(r => {
    const i = level1().find(x => x.kode === kode(r.identifikasi));
    const d = delta(inds().find(x => x.kode === kode(r.akar)) || {});
    return { id: uid(), awal: tahunRKT(), urut: n++, identifikasi: r.identifikasi, capaian: i?.capaian || r.capaian, skor: angka(i) || r.skor, akar: `${r.akar}${d < 0 ? ` (turun ${fmt(-d)})` : ''}`, program: potong(r.kegiatan, 110), kegiatan: potong(inspirasiList(r.inspirasi)[0], 220), th: '1111' };
  });
  await save('benahi', rows);
  toast(rows.length ? rows.length + ' baris benahi ditambahkan' : 'Semua prioritas sudah ada');
}
async function generateRKJM() {
  const awal = tahunRKT(), have = new Set(D.rkjm.filter(r => Number(r.awal) === awal).map(r => r.indikator));
  const grup = {};
  reks().filter(r => r.prioritas).forEach(r => (grup[r.identifikasi] ||= []).push(r));
  rkts().filter(r => (r.jenis || 'Benahi') === 'Benahi').forEach(r => grup[r.identifikasi] ||= []);
  const rows = Object.entries(grup).filter(([k]) => !have.has(k)).map(([k, list]) => {
    const i = level1().find(x => x.kode === kode(k)), base = i ? num(i.skor) : null;
    const t = y => base == null ? null : Math.min(100, Math.round((base + 3 * y) * 100) / 100);
    const akar = [...new Set(list.map(r => r.akar))].join('; ');
    return { id: uid(), awal, indikator: k, program: 'Penguatan ' + k.replace(/^\S+\s/, '') + (akar ? ' melalui perbaikan: ' + akar : ''), baseline: base, target1: t(1), target2: t(2), target3: t(3), target4: t(4) };
  });
  await save('rkjm', rows);
  toast(rows.length ? rows.length + ' program RKJM dibuat' : 'Program RKJM sudah lengkap');
}
async function generateRKT() {
  if (benahis().length) {
    const ada = new Set(rkts().map(r => r.identifikasi + '|' + kode(r.akar)));
    let m = rkts().length;
    const list = benahis().filter(b => b.th?.[0] === '1' && !ada.has(b.identifikasi + '|' + kode(b.akar))).map(b => {
      const rek = reks().find(r => r.identifikasi === b.identifikasi && kode(r.akar) === kode(b.akar)), biaya = !rek || arkasList(rek.kegiatan_arkas).length;
      return {
        id: uid(), tahun: tahunRKT(), urut: m++, rekomendasi_id: rek?.id || null,
        jenis: 'Benahi', snp: guessSNP(b.program + ' ' + b.kegiatan),
        identifikasi: b.identifikasi, akar: b.akar, kegiatan: b.program, inspirasi: b.kegiatan, implementasi: b.kegiatan,
        indikator_hasil: `Capaian ${b.identifikasi.replace(/^\S+\s/, '')} meningkat`,
        jadwal_bulan: '011000110000', waktu: 'Feb, Mar, Jul, Agu',
        berbiaya: biaya ? 'Ya' : 'Tidak', sasaran: 'Seluruh warga sekolah', pic: '', sumber_daya: biaya ? 'BOS Reguler' : 'Dukungan sekolah', kegiatan_arkas: rek?.kegiatan_arkas || ''
      };
    });
    await save('rkt', list);
    return toast(list.length ? list.length + ' kegiatan RKT dibuat. Lengkapi SNP, indikator, jadwal & PIC.' : 'Semua benahi tahun pertama sudah ada di RKT');
  }
  const have = new Set(rkts().map(r => r.identifikasi + '|' + r.akar));
  let n = rkts().length;
  const rows = reks().filter(r => r.prioritas && !have.has(r.identifikasi + '|' + r.akar)).map(r => rktFromRek(r, n++));
  await save('rkt', rows);
  toast(rows.length ? rows.length + ' kegiatan RKT ditambahkan' : 'Semua prioritas sudah ada di RKT');
}
async function generateARKAS() {
  const done = new Set(D.arkas.map(a => a.rkt_id));
  const rows = rkts().filter(r => r.berbiaya === 'Ya' && !done.has(r.id)).map(r => {
    const nama = arkasList(r.kegiatan_arkas)[0] || r.kegiatan;
    const [uraian, satuan] = /kompetensi|refleksi|pelatihan|workshop/i.test(nama) ? ['Honorarium narasumber', 'Orang/jam'] : ['ATK dan bahan kegiatan', 'Paket'];
    return { id: uid(), rkt_id: r.id, kegiatan_arkas: nama, uraian, bulan: 'Januari', jumlah: 1, satuan, harga: 0, total: 0, kode_program: '', program: '', kode_sub: '', sub_program: '', kode_kegiatan: '', sumber_dana: 'BOS Reguler' };
  });
  await save('arkas', rows);
  toast(rows.length ? rows.length + ' baris ARKAS dibuat' : 'Semua kegiatan berbiaya sudah ada di ARKAS');
}

/* ===== EKSPOR RAPOR PBD (RKJP + ARKAS) ===== */
function pbdPayload() {
  const s = sekolah(), dk = dok();
  const rkjp = rkts().map(r => ({
    identifikasi: r.identifikasi || '',
    akar: r.akar || '',
    kegiatan: r.kegiatan || '',
    implementasi: r.implementasi || r.inspirasi || '',
    berbiaya: r.berbiaya === 'Tidak' ? 'Tidak' : 'Ya'
  }));
  const arkas = arkasRows().map(a => {
    const r = rkts().find(x => x.id === a.rkt_id) || {};
    const jumlah = Number(a.jumlah) || 0, harga = Number(a.harga) || 0;
    return { kegiatan: r.kegiatan || '', implementasi: r.implementasi || r.inspirasi || '', kegiatan_arkas: a.kegiatan_arkas || '', uraian: a.uraian || '', bulan: a.bulan || '', jumlah, satuan: a.satuan || '', harga, total: Math.round(jumlah * harga * 100) / 100 };
  });
  return {
    rkjp, arkas, total: arkas.reduce((sum, x) => sum + x.total, 0),
    schoolInfo: { nama: s.nama || '', npsn: s.npsn || '', kepala: s.kepala || '', nip_kepala: s.nip_kepala || '', komite: s.komite || '', tempat: dk.tempat || '', tgl: dk.tgl_pengesahan ? tgl(dk.tgl_pengesahan) : '' }
  };
}
async function exportRaporPBD(raporId) {
  const target = raporId ? D.rapor.find(r => r.id === raporId) : rapor();
  if (!target) return toast('Unggah file Rapor Pendidikan terlebih dahulu.');
  if (raporId) tahunRapor = raporId;
  if (!rkts().length && confirm('RKT (RKJP) masih kosong. Isi otomatis dari rekomendasi prioritas sekarang?')) await generateRKT();
  const payload = pbdPayload();
  const sNama = (sekolah().nama || 'sekolah').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '');
  const baseName = (target.nama_file || '').replace(/\.xlsx$/i, '');
  const outName = baseName ? `${baseName}_Terisi.xlsx` : `Rapor_PBD_${sNama}_${target.tahun}_Terisi.xlsx`;
  const origBuf = await getOriginalRaporBuf(target);
  if (origBuf) {
    try {
      const patched = await patchRaporXlsx(origBuf, payload);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([patched], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      a.download = outName; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      return toast(`Berhasil! ${payload.rkjp.length} baris RKJP & ${payload.arkas.length} baris ARKAS diisi ke file Rapor asli.`);
    } catch (e) {
      console.error(e);
      exportRaporPbdFallback(payload, inds(), reks(), target.tahun);
      return toast('Diekspor ke format standar (patch asli gagal: ' + e.message + ').');
    }
  }
  exportRaporPbdFallback(payload, inds(), reks(), target.tahun);
  toast('File Rapor PBD standar (RKJP + ARKAS terisi) berhasil diunduh.');
}

/* ===== GRAFIK SVG ===== */
function spark(a, b) {
  if (a == null || b == null) return '';
  const y = v => 30 - (v - Math.min(a, b)) / (Math.abs(a - b) || 1) * 24;
  return `<svg width="60" height="34" aria-label="tren 2 tahun"><path d="M4 ${y(a)} L56 ${y(b)}" stroke="#2D2459" stroke-width="2" fill="none"/><circle cx="56" cy="${y(b)}" r="3" fill="#2D2459"/></svg>`;
}
function bars(list) {
  if (!list.length) return '<p class="mut">Belum ada data.</p>';
  const w = 42, prevYear = (rapor()?.tahun || new Date().getFullYear()) - 1;
  return `<div class="tw"><svg viewBox="0 0 ${list.length * w} 170" style="min-width:${list.length * 28}px;width:100%" role="img" aria-label="Skor indikator">${list.map((i, n) => {
    const v = Math.min(100, num(i.skor)), l = num(i.skor_lalu), h = v * 1.3, c = { ok: '#5B4BFF', mid: '#A49BFF', bad: '#E0393E' }[tone(i.capaian)] || '#D9D7EE';
    return `<g><title>${esc(i.kode + ' ' + i.nama)}: ${esc(i.skor)}${l != null ? ` (${prevYear}: ${esc(i.skor_lalu)})` : ''}</title><rect x="${n * w + 8}" y="${145 - h}" width="26" height="${h}" rx="5" fill="${c}"/>${l != null ? `<line x1="${n * w + 5}" x2="${n * w + 37}" y1="${145 - Math.min(100, l) * 1.3}" y2="${145 - Math.min(100, l) * 1.3}" stroke="#1F1B3D" stroke-width="2"/>` : ''}<text x="${n * w + 21}" y="161" font-size="9" text-anchor="middle" fill="#7C7A92">${esc(i.kode)}</text></g>`;
  }).join('')}</svg></div><small>Ungu tua: Baik · ungu muda: Sedang · merah: Kurang · garis: skor ${prevYear}</small>`;
}
function area() {
  const v = BULAN.map(b => arkasRows().filter(a => a.bulan === b).reduce((s, a) => s + Number(a.total || 0), 0)), max = Math.max(...v, 1);
  const p = v.map((x, i) => `${10 + i * 27},${100 - x / max * 85}`).join(' ');
  return `<svg viewBox="0 0 317 118" style="width:100%" role="img" aria-label="Anggaran per bulan"><polygon points="10,100 ${p} 307,100" fill="#C9D4FB"/><polyline points="${p}" fill="none" stroke="#5B4BFF" stroke-width="2"/>${BULAN.map((b, i) => `<text x="${10 + i * 27}" y="114" font-size="8" text-anchor="middle" fill="#7C7A92">${b.slice(0, 3)}<title>${b}: ${rp(v[i])}</title></text>`).join('')}</svg>`;
}

/* ===== PROFIL SEKOLAH ===== */
const PROFIL = [
  ['Identitas satuan pendidikan', [['nama', 'Nama satuan pendidikan'], ['npsn', 'NPSN'], ['nss', 'NSS'], ['akreditasi', 'Akreditasi'], ['alamat', 'Alamat jalan'], ['desa', 'Desa/Kelurahan'], ['kecamatan', 'Kecamatan'], ['kabupaten', 'Kabupaten/Kota'], ['provinsi', 'Provinsi'], ['kode_pos', 'Kode pos'], ['telepon', 'Telepon'], ['email', 'Email', 'email'], ['website', 'Website']]],
  ['Instansi pembina', [['pemda', 'Nama pemerintah daerah'], ['dinas', 'Nama dinas'], ['kadin', 'Kepala Dinas'], ['ucapan', 'Ucapan terima kasih (satu pihak per baris)', 'area']]],
  ['Penanda tangan dan tim', [['kepala', 'Kepala sekolah'], ['nip_kepala', 'NIP kepala sekolah'], ['pengawas', 'Pengawas pembina'], ['nip_pengawas', 'NIP pengawas'], ['komite', 'Ketua komite'], ['bendahara', 'Bendahara BOS'], ['nip_bendahara', 'NIP bendahara'], ['tim', 'Tim penyusun (Nama - Jabatan, satu per baris)', 'area']]],
  ['Pengesahan dan verifikasi', [['tempat', 'Tempat pengesahan'], ['tgl_pengesahan', 'Tanggal pengesahan', 'date'], ['tgl_verif_mulai', 'Verifikasi mulai', 'date'], ['tgl_verif_selesai', 'Verifikasi selesai', 'date']]],
  ['Visi, misi, dan tujuan', [['visi', 'Visi', 'area'], ['misi', 'Misi (satu butir per baris)', 'area'], ['tujuan', 'Tujuan sekolah (satu butir per baris)', 'area'], ['target_tujuan', 'Target capaian tujuan (satu butir per baris)', 'area']]],
  ['Anggaran dan monitoring', [['pagu_bos', 'Pagu BOS setahun (Rp)', 'number'], ['sebelum', 'Monev tahap 2: kondisi sebelum memakai Rapor', 'area']]]
];
const KOLOM_SEKOLAH = ['nama', 'npsn', 'alamat', 'desa', 'kecamatan', 'kabupaten', 'provinsi', 'kepala', 'nip_kepala', 'komite', 'tim', 'pagu_bos'];
const WAJIB = ['nama', 'npsn', 'alamat', 'kabupaten', 'pemda', 'dinas', 'kepala', 'nip_kepala', 'pengawas', 'nip_pengawas', 'komite', 'tim', 'tempat', 'tgl_pengesahan', 'visi', 'misi', 'tujuan', 'pagu_bos'];
const pv = k => (KOLOM_SEKOLAH.includes(k) ? sekolah()[k] : dok()[k]) ?? '';
const labelProfil = k => PROFIL.flatMap(g => g[1]).find(f => f[0] === k)?.[1] || k;
const belumDiisi = () => WAJIB.filter(k => !pv(k) || pv(k) === 0);

function collectSekolah(form) {
  const v = Object.fromEntries(new FormData(form)), out = {}, d = { ...dok() };
  Object.entries(v).forEach(([k, val]) => { if (KOLOM_SEKOLAH.includes(k)) out[k] = k === 'pagu_bos' ? Number(val) || 0 : val; else if (!k.startsWith('dana_')) d[k] = val; });
  if ('dana_fokus0' in v) d.dana = [0, 1, 2, 3].map(i => ({ fokus: v['dana_fokus' + i], nilai: Number(v['dana_nilai' + i]) || 0 }));
  return { ...out, dok: d };
}
async function resizeLogo(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Gunakan gambar PNG, JPG, atau WEBP');
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url; await img.decode();
    const k = Math.min(1, 256 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}

/* ===== VERIFIKASI HELPER UI ===== */
function verifBannerHtml() {
  const v = verifLatest(), st = v?.status || 'Draft';
  const boxCls = st === 'Disetujui' ? 'ok-box' : st === 'Perlu Revisi' ? 'bad-box' : st === 'Diajukan' ? 'info-box' : 'warn';
  const actions = isAdmin()
    ? act('modal-verif', 'Verifikasi / Beri Catatan', '', 'sm')
    : (st === 'Draft' || st === 'Perlu Revisi' ? act('ajukan-verif', 'Ajukan Verifikasi ke Admin Kec.', '', 'sm ok') : '');
  return `<div class="${boxCls}"><div class="row"><div><b>Status RKT ${ta(tahunRKT())}:</b> ${statusBadge(st)} ${v?.reviewer_nama ? `<small>• ${esc(v.reviewer_nama)} (${new Date(v.created_at).toLocaleDateString('id-ID')})</small>` : ''}${v?.catatan ? `<p style="margin-top:4px">${esc(v.catatan)}</p>` : ''}</div><div class="tools">${actions}${verifLogs().length ? act('show-vlog', `Riwayat (${verifLogs().length})`, '', 'sm alt') : ''}</div></div></div>`;
}

/* ===== HALAMAN ===== */
const PAGES = {
  monitoring() {
    const total = monitoringRows.length;
    const adaRapor = monitoringRows.filter(r => r.rapor_tahun).length;
    const disetujui = monitoringRows.filter(r => r.status === 'Disetujui').length;
    const menunggu = monitoringRows.filter(r => r.status === 'Diajukan').length;
    const list = monitoringRows.filter(r => {
      const hitQ = !q || (r.npsn + ' ' + r.nama + ' ' + r.kepala).toLowerCase().includes(q.toLowerCase());
      const hitF = !monFilter || (monFilter === 'NO_RAPOR' ? !r.rapor_tahun : r.status === monFilter);
      return hitQ && hitF;
    });
    return `<div class="stack">
      <div class="g4">
        <div class="stat"><small>Total Lembaga</small><b>${total}</b><small>Kecamatan Ambulu</small></div>
        <div class="stat"><small>Sudah Upload Rapor</small><b>${adaRapor}/${total}</b><small>${total ? Math.round(adaRapor / total * 100) : 0}% selesai</small></div>
        <div class="stat"><small>RKT Disetujui</small><b>${disetujui}</b><small>Tahun ${ta(monYear)}</small></div>
        <div class="stat"><small>Menunggu Verifikasi</small><b>${menunggu}</b><small>Status Diajukan</small></div>
      </div>
      <div class="card stack">
        <div class="row">
          <div class="tabs" style="margin:0;border:0">
            ${[['', 'Semua'], ['Diajukan', 'Menunggu'], ['Perlu Revisi', 'Perlu Revisi'], ['Disetujui', 'Disetujui'], ['Draft', 'Draft'], ['NO_RAPOR', 'Belum Rapor']].map(([k, l]) => `<button class="tab ${monFilter === k ? 'on' : ''}" data-act="mon-tab" data-id="${k}">${l}</button>`).join('')}
          </div>
          <div class="tools">${act('mon-refresh', 'Muat Ulang', '', 'sm alt')}${act('mon-excel', 'Rekap Excel', '', 'sm')}</div>
        </div>
        ${table(['No', 'NPSN', 'Nama Lembaga', 'Rapor', 'Lit / Num / Kar', 'RKT (B/R)', 'Anggaran vs Pagu', 'Status', 'Aksi'],
          list.map((r, i) => `<tr>
            <td>${i + 1}</td>
            <td><code>${esc(r.npsn)}</code></td>
            <td><b>${esc(r.nama)}</b><br><small>${esc(r.kepala || 'Kepala belum diisi')}</small></td>
            <td>${r.rapor_tahun ? `<span class="tag ok">${r.rapor_tahun}</span>` : '<span class="tag bad">Belum</span>'}</td>
            <td><small>L: <b>${esc(r.literasi)}</b><br>N: <b>${esc(r.numerasi)}</b><br>K: <b>${esc(r.karakter)}</b></small></td>
            <td><b>${r.jml_rkt}</b> <small>(${r.jml_benahi}B/${r.jml_rutin}R)</small></td>
            <td>${rp(r.total_arkas)}<br><small>${r.pagu_bos ? 'Pagu ' + rp(r.pagu_bos) : 'Pagu belum diisi'}</small></td>
            <td>${statusBadge(r.status)}${r.catatan ? `<br><small>${esc(r.catatan.slice(0, 48))}${r.catatan.length > 48 ? '…' : ''}</small>` : ''}</td>
            <td><div class="tools">${act('open-lembaga', 'Buka Data', r.id, 'sm')}${act('mon-verif', 'Verifikasi', r.id, 'sm alt')}</div></td>
          </tr>`), 'Tidak ada lembaga yang sesuai filter.')}
      </div>
    </div>`;
  },

  akun() {
    const list = adminUsers.filter(u => !q || (u.username + ' ' + u.nama + ' ' + u.nama_lembaga).toLowerCase().includes(q.toLowerCase()));
    return `<div class="stack">
      <div class="tools">${act('edit-user', '+ Tambah 1 Akun', '', '')}${act('bulk-users', 'Import Massal 48 Lembaga', '', 'alt')}${act('akun-refresh', 'Muat Ulang', '', 'alt')}</div>
      <div class="card stack">
        <h2>Daftar Akun Pengguna (${adminUsers.length})</h2>
        ${table(['No', 'NPSN / Username', 'Nama / Lembaga', 'Role', 'Status', 'Aksi'],
          list.map((u, i) => `<tr>
            <td>${i + 1}</td>
            <td><code>${esc(u.username)}</code></td>
            <td><b>${esc(u.nama_lembaga || u.nama)}</b>${u.nama_lembaga && u.nama !== u.nama_lembaga ? `<br><small>${esc(u.nama)}</small>` : ''}</td>
            <td><span class="tag ${u.role === 'admin' ? 'pri' : 'info'}">${u.role === 'admin' ? 'Admin Kec.' : 'Lembaga'}</span></td>
            <td>${u.aktif ? '<span class="tag ok">Aktif</span>' : '<span class="tag bad">Nonaktif</span>'} ${u.wajib_ganti_pw ? '<span class="tag mid">Wajib ganti PW</span>' : ''}</td>
            <td><div class="tools">${act('edit-user', 'Ubah / Reset PW', u.id, 'sm alt')}${u.id !== me.id ? act('del-user', 'Hapus', u.id, 'sm del') : ''}</div></td>
          </tr>`), 'Belum ada akun.')}
      </div>
    </div>`;
  },

  dashboard() {
    const grup = [...new Set(reks().filter(r => r.prioritas).map(r => kode(r.identifikasi)))].slice(0, 3).map(k => level1().find(i => i.kode === k)).filter(Boolean);
    const dist = ['Baik', 'Sedang', 'Kurang'].map(c => [c, level1().filter(i => String(i.capaian).startsWith(c)).length]);
    const pagu = Number(sekolah().pagu_bos || 0), tot = totalArkas(), warn = perhatian();
    if (!rapor()) return `<div class="stack">${verifBannerHtml()}<div class="card"><h2>Belum ada data rapor</h2><p class="mut">Mulai dari menu Upload Rapor untuk mengunggah file Rapor Pendidikan (.xlsx).</p><br>${act('go', 'Upload Rapor', 'upload', '')}</div></div>`;
    return `<div class="stack">${verifBannerHtml()}<div class="cols"><div class="stack">
      <div class="g3">${grup.map(i => `<div class="stat"><small>${esc(i.kode + ' ' + i.nama)}</small><div class="row"><b>${esc(i.skor)}</b>${spark(num(i.skor_lalu), num(i.skor))}</div><small>${delta(i) == null ? 'Tanpa pembanding' : (delta(i) >= 0 ? '▲ Naik ' : '▼ Turun ') + fmt(Math.abs(delta(i)))}</small> ${badge(i.capaian)}</div>`).join('')}</div>
      ${warn.length ? `<div class="warn"><h3>Perlu perhatian, belum masuk prioritas</h3>${warn.map(i => `<div class="row"><span>${esc(i.kode + ' ' + i.nama)}: <b>${esc(i.skor)}</b> ${esc(i.perubahan)}</span>${act('prio', 'Tambah ke RKT', i.kode)}</div>`).join('')}</div>` : ''}
      <div class="card stack"><h2>Skor indikator ${rapor().tahun}</h2>${bars(level1().filter(i => num(i.skor) != null))}</div>
      <div class="card stack"><div class="row"><h2>Ringkasan RKT ${ta(tahunRKT())}</h2>${act('go', 'Buka RKT', 'rkt')}</div>${table(['No', 'Jenis / SNP', 'Kegiatan', 'Jadwal', 'Anggaran'], rkts().slice(0, 8).map((r, n) => {
        const s = sumArkasByRkt(r.id);
        return `<tr><td>${n + 1}</td><td><span class="tag ${r.jenis === 'Rutin' ? 'info' : 'pri'}">${esc(r.jenis || 'Benahi')}</span><br><small>${esc(SNP_SHORT[r.snp] || '-')}</small></td><td>${esc(r.kegiatan)}</td><td><small>${esc(jadwalText(r.jadwal_bulan) || r.waktu || '-')}</small></td><td>${r.berbiaya !== 'Ya' ? '<span class="tag">Tanpa biaya</span>' : s ? `<span class="tag ok">${rp(s)}</span>` : '<span class="tag mid">Belum dirinci</span>'}</td></tr>`;
      }), 'RKT belum dibuat. Buka menu RKT lalu buat dari prioritas.')}</div>
    </div><div class="stack">
      <div class="card stack"><h2>Sebaran capaian</h2>${dist.map(([c, n]) => `<div><div class="row">${badge(c)}<b>${n} indikator</b></div><div style="height:8px;border-radius:9px;background:#EEEDF7;margin-top:5px"><div style="height:8px;border-radius:9px;background:#5B4BFF;width:${n / Math.max(1, dist.reduce((s, d) => s + d[1], 0)) * 100}%"></div></div></div>`).join('')}</div>
      <div class="card stack" style="background:#DAE2FD"><h2>Anggaran ARKAS ${tahunRKT()}</h2><div><small>Total direncanakan</small><h1>${rp(tot)}</h1><small>${pagu ? `Pagu BOS ${rp(pagu)} · sisa ${rp(pagu - tot)}` : 'Pagu BOS belum diisi di menu Sekolah'}</small></div>${area()}</div>
      <div class="card stack" style="background:#DAEAEA"><h3>Status dokumen</h3>${[['Rapor', D.rapor.length], ['Benahi', benahis().length], ['RKJM', D.rkjm.length], ['RKT', rkts().length], ['ARKAS', arkasRows().length]].map(([n, c]) => `<div class="row"><span>${n}</span><span class="tag ${c ? 'ok' : 'mid'}">${c ? c + ' data' : 'Belum'}</span></div>`).join('')}<div class="row"><span>Verifikasi Kec.</span>${statusBadge(verifLatest()?.status || 'Draft')}</div></div>
    </div></div></div>`;
  },

  sekolah() {
    const kurang = belumDiisi();
    const f = ([k, l, t = 'text']) => `<div ${t === 'area' ? 'style="grid-column:1/-1"' : ''}><label for="s_${k}">${l}</label>${t === 'area' ? `<textarea id="s_${k}" name="${k}">${esc(pv(k))}</textarea>` : `<input id="s_${k}" name="${k}" type="${t}" value="${esc(pv(k))}" ${t === 'number' ? 'min="0"' : ''}>`}</div>`;
    const dana = [0, 1, 2, 3].map(i => { const x = dok().dana?.[i] || {}, th = tahunRKT() + i; return `<div><label for="df${i}">Fokus ${ta(th)}</label><input id="df${i}" name="dana_fokus${i}" value="${esc(x.fokus)}"></div><div><label for="dn${i}">Estimasi ${ta(th)} (Rp)</label><input id="dn${i}" name="dana_nilai${i}" type="number" min="0" value="${esc(x.nilai)}"></div>`; }).join('');
    return `<form class="stack" id="fSekolah">
      <div class="card tools"><div class="logobox">${logoImg() || '<small>Belum ada logo</small>'}</div><div><label for="fLogo">Logo sekolah (PNG, JPG, WEBP)</label><input type="file" id="fLogo" accept="image/png,image/jpeg,image/webp" style="max-width:280px">${sekolah().logo ? `<div style="margin-top:6px">${act('del-logo', 'Hapus logo', '', 'sm del')}</div>` : ''}</div></div>
      ${kurang.length ? `<div class="warn">Belum diisi untuk Dokumen PBD: ${kurang.map(k => esc(labelProfil(k).replace(/ \(.*/, ''))).join(', ')}.</div>` : ''}
      ${PROFIL.map(([g, list]) => `<div class="card stack"><h2>${g}</h2><div class="g2">${list.map(f).join('')}${g.startsWith('Anggaran') ? dana : ''}</div></div>`).join('')}
      <div><button class="btn">Simpan Profil</button></div>
    </form>`;
  },

  upload() {
    return `<div class="stack">
      <div class="drop" id="drop"><h2>Unggah file Rapor Pendidikan (.xlsx)</h2><p class="mut">Unduhan "Rapor PBD" satuan pendidikan. File asli disimpan ke Google Drive & cache perangkat untuk Export RKJP/ARKAS otomatis.</p><br><input type="file" id="fRapor" accept=".xlsx" aria-label="File rapor" style="max-width:320px"></div>
      ${parsed ? `<div class="card stack"><div class="row"><div><h2>Pratinjau: ${esc(parsed.nama_file)}</h2><small>Tahun ${parsed.tahun} · ${parsed.ind.length} indikator · ${parsed.rek.length} rekomendasi · ${parsed.rek.filter(r => r.prioritas).length} prioritas</small></div>${act('import', 'Simpan ke Database', '', '')}</div>${table(['Prioritas', 'Skor', 'Akar masalah'], parsed.rek.filter(r => r.prioritas).map(r => `<tr><td>${esc(r.v[0])}</td><td>${esc(r.v[2])}</td><td>${esc(r.v[4])}</td></tr>`))}</div>` : ''}
      <div class="card stack"><h2>Rapor tersimpan</h2>${table(['Tahun', 'File', 'Indikator', 'Template Excel', 'Aksi'], D.rapor.map(r => `<tr><td>${r.tahun}</td><td>${esc(r.nama_file)}</td><td>${D.indikator.filter(i => i.rapor_id === r.id).length}</td><td>${fileKeys.has(r.id) || r.drive_file_id ? '<span class="tag ok">Siap export</span>' : '<span class="tag mid">Belum ada</span>'}</td><td><div class="tools">${act('export-pbd', 'Export PBD', r.id, 'sm')}${act('attach-tpl', fileKeys.has(r.id) || r.drive_file_id ? 'Ganti template' : 'Pasang file', r.id, 'sm alt')}${act('del-rapor', 'Hapus', r.id, 'sm del')}</div></td></tr>`))}<input type="file" id="fTpl" accept=".xlsx" style="display:none"></div>
    </div>`;
  },

  analisis() {
    const tabs = [['', 'Indikator utama'], ['sub', 'Subindikator'], ['rek', 'Rekomendasi'], ['pri', 'Prioritas']];
    const hit = t => String(t || '').toLowerCase().includes(q.toLowerCase());
    let body;
    if (filter === 'rek' || filter === 'pri') {
      body = table(['Indikator', 'Akar masalah', 'Kegiatan benahi', 'Aksi'], reks().filter(r => (filter === 'rek' || r.prioritas) && hit(r.identifikasi + r.akar + r.kegiatan)).map(r => `<tr><td>${esc(r.identifikasi)}<br><small>Skor ${esc(r.skor)}</small>${r.prioritas ? ' <span class="tag mid">Prioritas</span>' : ''}</td><td>${esc(r.akar)}</td><td>${esc(r.kegiatan)}</td><td>${rkts().some(x => x.identifikasi === r.identifikasi && x.akar === r.akar) ? '<span class="tag ok">Ada di RKT</span>' : act('addrek', 'Tambah ke RKT', r.id)}</td></tr>`));
    } else {
      body = table(['Kode', 'Indikator', 'Capaian', `Skor ${rapor()?.tahun || ''}`, 'Tahun lalu', 'Perubahan', filter ? '' : 'Aksi'], inds().filter(i => (i.kode.split('.').length === (filter ? 3 : 2)) && hit(i.kode + ' ' + i.nama + ' ' + i.capaian)).map(i => `<tr><td>${esc(i.kode)}</td><td>${esc(i.nama)}</td><td>${badge(i.capaian)}</td><td>${esc(i.skor)}</td><td>${esc(i.skor_lalu)}</td><td>${esc(i.perubahan)}</td><td>${!filter && num(i.skor) != null ? act('prio', 'Jadikan prioritas', i.kode) : ''}</td></tr>`));
    }
    return `<div class="card"><div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${filter === k ? 'on' : ''}" data-act="tab" data-id="${k}">${l}</button>`).join('')}</div>${body}</div>`;
  },

  benahi() {
    return `<div class="stack"><div class="tools">${act('gen-benahi', 'Isi otomatis dari prioritas', '', '')}${act('edit-benahi', 'Tambah baris', '')}</div>
      <div class="card stack"><h2>Identifikasi, Refleksi, dan Benahi ${ta(tahunRKT())}</h2>${table(['No', 'Identifikasi', 'Capaian', 'Skor', 'Refleksi (L2)', 'Program benahi', 'Kegiatan benahi', 'Tahun', ''], benahis().map((b, i) => `<tr><td>${i + 1}</td><td>${esc(b.identifikasi)}</td><td>${badge(b.capaian)}</td><td>${esc(b.skor)}</td><td>${esc(b.akar)}</td><td style="min-width:170px">${esc(b.program)}</td><td style="min-width:210px">${esc(b.kegiatan)}</td><td>${[...(b.th || '')].map((v, n) => v === '1' ? 'Th' + (n + 1) : '').filter(Boolean).join(', ')}</td><td>${edits('benahi', b.id)}</td></tr>`), 'Belum ada data. Unggah rapor lalu tekan "Isi otomatis dari prioritas".')}</div></div>`;
  },

  rkjm() {
    const groups = [...new Set(D.rkjm.map(r => Number(r.awal)))].sort();
    return `<div class="stack"><div class="tools">${act('gen-rkjm', 'Buat dari prioritas', '', '')}${act('edit-rkjm', 'Tambah program', '')}</div>
      ${(groups.length ? groups : [tahunRKT()]).map(a => `<div class="card stack"><h2>RKJM ${ta(a)} – ${ta(a + 3)}</h2>${table(['Indikator', 'Program', 'Awal', ta(a), ta(a + 1), ta(a + 2), ta(a + 3), ''], D.rkjm.filter(r => Number(r.awal) === a).map(r => `<tr><td>${esc(r.indikator)}</td><td style="min-width:220px">${esc(r.program)}</td><td>${fmt(r.baseline)}</td>${[1, 2, 3, 4].map(n => `<td>${fmt(r['target' + n])}</td>`).join('')}<td>${edits('rkjm', r.id)}</td></tr>`), 'Belum ada program RKJM.')}<small>Target otomatis (+3 poin/tahun) adalah proyeksi awal dan dapat disesuaikan.</small></div>`).join('')}</div>`;
  },

  rkt() {
    const all = rkts();
    const nBen = all.filter(r => (r.jenis || 'Benahi') === 'Benahi').length;
    const nRut = all.filter(r => r.jenis === 'Rutin').length;
    const nYa = all.filter(r => r.berbiaya === 'Ya').length;
    const nOk = all.filter(r => r.berbiaya === 'Ya' && sumArkasByRkt(r.id) > 0).length;
    const tot = totalArkas();
    const rows = all.filter(r => {
      const hitF = !filter || (filter === 'UNBUDGETED' ? (r.berbiaya === 'Ya' && sumArkasByRkt(r.id) === 0) : (r.jenis || 'Benahi') === filter);
      const hitS = !snpFilter || r.snp === snpFilter;
      return hitF && hitS;
    });
    return `<div class="stack">
      ${verifBannerHtml()}
      <div class="g4">
        <div class="stat"><small>Total Kegiatan RKT</small><b>${all.length}</b><small>${nBen} Benahi · ${nRut} Rutin</small></div>
        <div class="stat"><small>Sinkron ke ARKAS</small><b>${nOk}/${nYa}</b><small>Kegiatan berbiaya</small></div>
        <div class="stat"><small>Total Anggaran RKT</small><b>${rp(tot)}</b><small>Dari rincian ARKAS</small></div>
        <div class="stat"><small>Belum Dirinci</small><b>${nYa - nOk}</b><small>Perlu diisi di menu ARKAS</small></div>
      </div>
      <div class="tools">
        ${act('gen-rkt', 'Isi otomatis dari prioritas', '', '')}
        ${act('add-rkt-benahi', '+ Kegiatan Benahi', '', 'alt')}
        ${act('add-rkt-rutin', '+ Kegiatan Rutin', '', 'alt')}
        ${D.rapor.length ? act('export-pbd', 'Export ke Rapor PBD (.xlsx)', '', 'alt') : ''}
      </div>
      <div class="card stack">
        <div class="row">
          <div class="tabs" style="margin:0;border:0">
            ${[['', `Semua (${all.length})`], ['Benahi', `Benahi (${nBen})`], ['Rutin', `Rutin (${nRut})`], ['UNBUDGETED', `Belum dianggarkan (${nYa - nOk})`]].map(([k, l]) => `<button class="tab ${filter === k ? 'on' : ''}" data-act="tab" data-id="${k}">${l}</button>`).join('')}
          </div>
          <select id="fSnp" style="width:auto;min-width:190px" aria-label="Filter SNP">
            <option value="">Semua 8 SNP</option>
            ${SNP_LIST.map(s => `<option value="${esc(s)}" ${snpFilter === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
          </select>
        </div>
        ${table(['No', 'Jenis / SNP', 'Identifikasi & Akar', 'Kegiatan & Implementasi', 'Indikator Keberhasilan', 'Jadwal 12 Bulan', 'PIC', 'Anggaran', ''],
          rows.map((r, i) => {
            const s = sumArkasByRkt(r.id);
            const mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
            return `<tr>
              <td>${i + 1}</td>
              <td><span class="tag ${r.jenis === 'Rutin' ? 'info' : 'pri'}">${esc(r.jenis || 'Benahi')}</span><br><small><b>${esc(SNP_SHORT[r.snp] || r.snp || 'Belum SNP')}</b></small></td>
              <td style="min-width:140px"><b>${esc(r.identifikasi)}</b><br><small>${esc(r.akar)}</small></td>
              <td style="min-width:210px"><b>${esc(r.kegiatan)}</b><br><small>${esc(r.implementasi)}</small></td>
              <td style="min-width:150px">${esc(r.indikator_hasil || '-')}</td>
              <td>${miniCalendar(mask)}</td>
              <td><small>${esc(r.pic || '-')}</small></td>
              <td>${r.berbiaya !== 'Ya' ? '<span class="tag">Tanpa biaya</span>' : s ? `<span class="tag ok">${rp(s)}</span>` : '<span class="tag mid">Belum dirinci</span>'}</td>
              <td>${edits('rkt', r.id)}</td>
            </tr>`;
          }), 'RKT kosong. Tekan "Isi otomatis dari prioritas" atau tambah Kegiatan Benahi / Rutin.')}
      </div>
    </div>`;
  },

  arkas() {
    const pagu = Number(sekolah().pagu_bos || 0), tot = totalArkas();
    return `<div class="stack">
      <div class="g3"><div class="stat"><small>Pagu BOS</small><b>${rp(pagu)}</b></div><div class="stat"><small>Direncanakan</small><b>${rp(tot)}</b></div><div class="stat"><small>Sisa</small><b>${pagu ? rp(pagu - tot) : '-'}</b></div></div>
      ${pagu && tot > pagu ? '<div class="warn">Total anggaran melebihi pagu BOS.</div>' : ''}
      <div class="tools">${act('gen-arkas', 'Buat dari RKT', '', '')}${act('edit-arkas', 'Tambah belanja', '')}${D.rapor.length ? act('export-pbd', 'Export ke Rapor PBD (.xlsx)', '', 'alt') : ''}</div>
      <div class="card stack"><h2>Rancangan ARKAS ${tahunRKT()}</h2>${table(['No', 'Kegiatan benahi', 'Kegiatan ARKAS', 'Uraian', 'Bulan', 'Sumber', 'Jumlah', 'Harga', 'Total', ''], arkasRows().map((a, n) => {
        const r = rkts().find(x => x.id === a.rkt_id) || {};
        return `<tr><td>${n + 1}</td><td style="min-width:170px">${esc(r.kegiatan)}</td><td style="min-width:170px">${esc(a.kegiatan_arkas)}</td><td>${esc(a.uraian)}</td><td>${esc(a.bulan)}</td><td><small>${esc(a.sumber_dana || 'BOS Reguler')}</small></td><td class="num">${fmt(a.jumlah)} ${esc(a.satuan)}</td><td class="num">${Number(a.harga) ? rp(a.harga) : '<span class="tag mid">Isi</span>'}</td><td class="num">${rp(a.total)}</td><td>${edits('arkas', a.id)}</td></tr>`;
      }), 'Belum ada belanja. Isi RKT dulu lalu tekan "Buat dari RKT".')}</div></div>`;
  },

  laporan() {
    const s = sekolah(), tabs = [['analisis', 'Analisis'], ['rkjm', 'RKJM'], ['rkt', 'RKT'], ['arkas', 'ARKAS'], ['rekap', 'Rekap bulanan']];
    const data = reportData()[tabLap] || [];
    return `<div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${tabLap === k ? 'on' : ''}" data-act="lap" data-id="${k}">${l}</button>`).join('')}</div>
      <div class="card stack"><div style="text-align:center"><h2>LAPORAN ${tabs.find(t => t[0] === tabLap)[1].toUpperCase()}</h2><p><b>${esc(s.nama)}</b> · NPSN ${esc(s.npsn)}</p><small>Rapor ${rapor()?.tahun || '-'} · Tahun ajaran ${ta(tahunRKT())} · Status ${esc(verifLatest()?.status || 'Draft')}</small></div>
      ${data.length ? table(Object.keys(data[0]), data.map(r => `<tr>${Object.values(r).map(v => `<td>${esc(typeof v === 'number' ? fmt(v) : v)}</td>`).join('')}</tr>`)) : '<p class="mut">Belum ada data.</p>'}
      ${['arkas', 'rekap'].includes(tabLap) ? `<p style="text-align:right"><b>Total: ${rp(totalArkas())}</b></p>` : ''}</div>`;
  },

  dokumen() {
    const kurang = belumDiisi();
    const cek = [['Benahi', benahis().length], ['RKJM', D.rkjm.length], ['RKT', rkts().length], ['ARKAS', arkasRows().length]].filter(x => !x[1]).map(x => x[0]);
    return `<div class="stack">${verifBannerHtml()}${kurang.length || cek.length ? `<div class="warn">${kurang.length ? `Profil belum lengkap (${kurang.length} isian). ${act('go', 'Lengkapi profil', 'sekolah')}` : ''}${cek.length ? `<p>Belum ada data: ${cek.join(', ')}.</p>` : ''}</div>` : ''}
      <div class="tools">${act('print', 'Cetak / Simpan PDF', '', '')}${D.rapor.length ? act('export-pbd', 'Export ke Rapor PBD (.xlsx)', '', 'alt') : ''}<small id="info">Menyusun halaman...</small></div>
      <div class="pbdwrap"><div id="pbd" class="pbd"></div></div></div>`;
  },

  cadangan() {
    return `<div class="stack">
      <div class="info-box"><b>Tersimpan Online di Google Sheets & Google Drive.</b> Anda tetap dapat mengunduh cadangan lokal atau mengimpor data lama dari <b>SIPBD Offline</b> (.json).</div>
      <div class="card stack"><h2>Unduh Cadangan Data Lembaga (.json)</h2><div>${act('backup', 'Unduh Cadangan', '', '')}</div></div>
      <div class="card stack"><h2>Import Data dari SIPBD Offline (.json)</h2><p class="mut">Unggah file <code>cadangan-sipbd-*.json</code> dari versi offline. Seluruh data lembaga ini akan diisi ulang dari file tersebut.</p><input type="file" id="fImportOffline" accept=".json"></div>
      <div class="card stack"><h2>Reset Data Perencanaan Lembaga</h2><p class="mut">Menghapus rapor, analisis, benahi, RKJM, RKT, dan ARKAS lembaga ini (profil tetap tersimpan).</p><div>${act('reset-lembaga', 'Reset Data Lembaga', '', 'del')}</div></div>
    </div>`;
  }
};

function reportData() {
  return {
    analisis: level1().map(i => ({ Kode: i.kode, Indikator: i.nama, Capaian: short(i.capaian), Skor: i.skor, 'Tahun lalu': i.skor_lalu, Perubahan: i.perubahan })),
    rkjm: D.rkjm.map(r => ({ Periode: `${r.awal}–${Number(r.awal) + 3}`, Indikator: r.indikator, Program: r.program, Awal: r.baseline ?? '', 'Th 1': r.target1 ?? '', 'Th 2': r.target2 ?? '', 'Th 3': r.target3 ?? '', 'Th 4': r.target4 ?? '' })),
    rkt: rkts().map((r, n) => ({ No: n + 1, Jenis: r.jenis || 'Benahi', SNP: SNP_SHORT[r.snp] || r.snp || '', Identifikasi: r.identifikasi, Kegiatan: r.kegiatan, Implementasi: r.implementasi, 'Indikator Keberhasilan': r.indikator_hasil || '', Jadwal: jadwalText(r.jadwal_bulan) || r.waktu || '', PIC: r.pic || '', Biaya: r.berbiaya, 'Anggaran (Rp)': sumArkasByRkt(r.id) })),
    arkas: arkasRows().map((a, n) => ({ No: n + 1, 'Kegiatan RKT': rkts().find(r => r.id === a.rkt_id)?.kegiatan || '', 'Kegiatan ARKAS': a.kegiatan_arkas, Uraian: a.uraian, Bulan: a.bulan, 'Sumber Dana': a.sumber_dana || 'BOS Reguler', Jumlah: Number(a.jumlah), Satuan: a.satuan, 'Harga Satuan': Number(a.harga), Total: Number(a.total) })),
    rekap: BULAN.map(b => { const l = arkasRows().filter(a => a.bulan === b); return { Bulan: b, 'Jumlah belanja': l.length, 'Total (Rp)': l.reduce((s, a) => s + Number(a.total || 0), 0) }; })
  };
}

/* ===== FORMS / MODALS ===== */
const num0 = v => v === '' ? null : Number(v);
const FORMS = {
  benahi(x = {}) {
    modal(x.id ? 'Ubah Benahi' : 'Tambah Benahi', [
      ['identifikasi', 'Identifikasi masalah', 'select', x.identifikasi, level1().map(i => i.kode + ' ' + i.nama)],
      ['akar', 'Refleksi / akar masalah (L2)', 'text', x.akar],
      ['program', 'Program benahi', 'area', x.program],
      ['kegiatan', 'Kegiatan benahi', 'area', x.kegiatan],
      ...[0, 1, 2, 3].map(n => ['th' + n, 'Pelaksanaan ' + ta(tahunRKT() + n), 'select', (x.th || '1111')[n] === '1' ? 'Ya' : 'Tidak', ['Ya', 'Tidak']])
    ], v => {
      const i = level1().find(y => y.kode === kode(v.identifikasi));
      return save('benahi', [{ id: x.id || uid(), awal: x.awal || tahunRKT(), urut: x.urut ?? benahis().length, identifikasi: v.identifikasi, capaian: i?.capaian || x.capaian || '', skor: angka(i) || x.skor || '', akar: v.akar, program: v.program, kegiatan: v.kegiatan, th: [0, 1, 2, 3].map(n => v['th' + n] === 'Ya' ? '1' : '0').join('') }]);
    });
  },
  rkjm(x = {}) {
    modal(x.id ? 'Ubah Program RKJM' : 'Tambah Program RKJM', [
      ['awal', 'Tahun awal periode', 'number', x.awal ?? tahunRKT()],
      ['indikator', 'Indikator', 'select', x.indikator, level1().map(i => i.kode + ' ' + i.nama)],
      ['program', 'Program', 'area', x.program],
      ['baseline', 'Skor awal', 'number', x.baseline],
      ...[1, 2, 3, 4].map(n => ['target' + n, 'Target tahun ke-' + n, 'number', x['target' + n]])
    ], v => save('rkjm', [{ id: x.id || uid(), awal: Number(v.awal) || tahunRKT(), indikator: v.indikator, program: v.program, baseline: num0(v.baseline), target1: num0(v.target1), target2: num0(v.target2), target3: num0(v.target3), target4: num0(v.target4) }]));
  },
  rkt(x = {}) {
    const jenisDefault = x.jenis || 'Benahi';
    const mask = (x.jadwal_bulan && x.jadwal_bulan.length === 12) ? x.jadwal_bulan : guessJadwalMask(x.waktu);
    modal(x.id ? 'Ubah Kegiatan RKT' : `Tambah Kegiatan RKT (${jenisDefault})`, [
      ['jenis', 'Jenis Kegiatan', 'select', jenisDefault, ['Benahi', 'Rutin']],
      ['snp', 'Standar Nasional Pendidikan (8 SNP)', 'select', x.snp || SNP_LIST[2], SNP_LIST],
      ['identifikasi', 'Identifikasi / Kategori', 'select', x.identifikasi || (jenisDefault === 'Rutin' ? 'Kegiatan Rutin / Operasional' : ''), [...level1().map(i => i.kode + ' ' + i.nama), 'Kegiatan Rutin / Operasional']],
      ['akar', 'Akar Masalah / Kebutuhan', 'text', x.akar],
      ['kegiatan', 'Nama Kegiatan', 'area', x.kegiatan],
      ['implementasi', 'Penjelasan Implementasi Kegiatan', 'area', x.implementasi],
      ['indikator_hasil', 'Indikator Keberhasilan / Output', 'area', x.indikator_hasil],
      ['jadwal_bulan', 'Jadwal Pelaksanaan 12 Bulan (Jan–Des)', 'months', mask],
      ['sasaran', 'Sasaran', 'text', x.sasaran],
      ['pic', 'Penanggung Jawab (PIC)', 'text', x.pic],
      ['sumber_daya', 'Sumber Daya', 'text', x.sumber_daya],
      ['berbiaya', 'Membutuhkan Biaya?', 'select', x.berbiaya || 'Ya', ['Ya', 'Tidak']]
    ], v => save('rkt', [{
      ...x, id: x.id || uid(), tahun: x.tahun || tahunRKT(), urut: x.urut ?? rkts().length,
      rekomendasi_id: x.rekomendasi_id || null, jenis: v.jenis, snp: v.snp,
      identifikasi: v.identifikasi, akar: v.akar, kegiatan: v.kegiatan,
      inspirasi: x.inspirasi || v.kegiatan, implementasi: v.implementasi,
      indikator_hasil: v.indikator_hasil, jadwal_bulan: v.jadwal_bulan, waktu: jadwalText(v.jadwal_bulan),
      sasaran: v.sasaran, pic: v.pic, sumber_daya: v.sumber_daya, berbiaya: v.berbiaya, kegiatan_arkas: x.kegiatan_arkas || ''
    }]));
  },
  arkas(x = {}) {
    const list = rkts().filter(r => r.berbiaya === 'Ya');
    if (!list.length) return toast('Belum ada kegiatan RKT yang berbiaya');
    const label = r => `${rkts().indexOf(r) + 1}. ${r.kegiatan}`;
    const cur = list.find(r => r.id === x.rkt_id) || list[0];
    const opsi = r => arkasList(r.kegiatan_arkas).length ? arkasList(r.kegiatan_arkas) : [r.kegiatan];
    modal(x.id ? 'Ubah Belanja ARKAS' : 'Tambah Belanja ARKAS', [
      ['rkt', 'Kegiatan RKT', 'select', label(cur), list.map(label)],
      ['kegiatan_arkas', 'Kegiatan ARKAS', 'select', x.kegiatan_arkas || opsi(cur)[0], opsi(cur)],
      ['uraian', 'Uraian barang/jasa', 'text', x.uraian],
      ['bulan', 'Bulan dianggarkan', 'select', x.bulan || 'Januari', BULAN],
      ['jumlah', 'Jumlah', 'number', x.jumlah ?? 1],
      ['satuan', 'Satuan', 'text', x.satuan],
      ['harga', 'Harga satuan (Rp)', 'number', x.harga ?? 0],
      ['sumber_dana', 'Sumber dana', 'select', x.sumber_dana || 'BOS Reguler', SUMBER_DANA],
      ['kode_program', 'Kode program', 'text', x.kode_program],
      ['program', 'Program (SNP)', 'text', x.program],
      ['kode_sub', 'Kode sub program', 'text', x.kode_sub],
      ['sub_program', 'Sub program', 'text', x.sub_program],
      ['kode_kegiatan', 'Kode kegiatan', 'text', x.kode_kegiatan]
    ], v => {
      const r = list.find(z => label(z) === v.rkt) || cur, j = Number(v.jumlah) || 0, h = Number(v.harga) || 0;
      return save('arkas', [{ id: x.id || uid(), rkt_id: r.id, kegiatan_arkas: v.kegiatan_arkas, uraian: v.uraian, bulan: v.bulan, jumlah: j, satuan: v.satuan, harga: h, total: Math.round(j * h * 100) / 100, sumber_dana: v.sumber_dana, kode_program: v.kode_program, program: v.program, kode_sub: v.kode_sub, sub_program: v.sub_program, kode_kegiatan: v.kode_kegiatan }]);
    });
    const sel = $('#f_rkt');
    if (sel) sel.onchange = () => { const r = list.find(z => label(z) === sel.value) || cur; $('#f_kegiatan_arkas').innerHTML = opsi(r).map(o => `<option>${esc(o)}</option>`).join(''); };
  }
};

function openVerifModal(lid, tahun, curStatus = 'Disetujui') {
  modal('Verifikasi RKT Lembaga', [
    ['status', 'Status Verifikasi', 'select', curStatus === 'Draft' ? 'Disetujui' : curStatus, STATUS_VERIF],
    ['catatan', 'Catatan / Arahan Admin Kecamatan', 'area', '']
  ], async v => {
    const res = await api('submit_verifikasi', { lembaga_id: lid, tahun, status: v.status, catatan: v.catatan });
    if (lid === activeLembagaId && res.item) D.verifikasi_log.push(res.item);
    if (page === 'monitoring') await loadMonitoring();
    toast('Status verifikasi diperbarui menjadi: ' + v.status);
  });
}
function openGantiPwModal(forced = false) {
  modal('Ganti Password Akun', [
    ['old_password', 'Password Lama', 'password', ''],
    ['new_password', 'Password Baru (min. 4 karakter)', 'password', '']
  ], async v => {
    await api('change_password', v);
    me.wajib_ganti_pw = false;
    toast('Password berhasil diperbarui');
  }, forced ? '<div class="warn" style="font-size:12px">Demi keamanan, mohon segera ganti password bawaan Anda.</div>' : '');
}
function openUserModal(u = {}) {
  modal(u.id ? 'Ubah Akun / Reset Password' : 'Tambah Akun Baru', [
    ['username', 'NPSN / Username', 'text', u.username || ''],
    ['role', 'Role', 'select', u.role || 'lembaga', ['lembaga', 'admin']],
    ['nama_lembaga', 'Nama Lembaga', 'text', u.nama_lembaga || u.nama || ''],
    ['nama', 'Nama Operator', 'text', u.nama || ''],
    ['password', u.id ? 'Password Baru (kosongkan jika tetap)' : 'Password Awal', 'text', u.id ? '' : ''],
    ['aktif', 'Status Akun', 'select', u.aktif === false ? 'Nonaktif' : 'Aktif', ['Aktif', 'Nonaktif']]
  ], async v => {
    await api('admin_save_user', { user: { id: u.id || '', username: v.username, role: v.role, nama_lembaga: v.nama_lembaga, nama: v.nama, password: v.password, aktif: v.aktif === 'Aktif' } });
    await loadAdminUsers();
    toast(u.id ? 'Akun diperbarui' : 'Akun berhasil dibuat');
  });
}
function openBulkUsersModal() {
  modal('Import Massal Akun Lembaga (48 Sekolah)', [
    ['raw', 'Paste daftar (format per baris: NPSN;Nama Sekolah;PasswordAwal — pisah titik koma, koma, atau TAB dari Excel)', 'area', '20500010;SDN Ambulu 03;ambulu2027\n20500011;SDN Sabrang 01;ambulu2027']
  ], async v => {
    const items = String(v.raw || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const p = l.split(/[;\t,]/).map(x => x.trim());
      return { npsn: p[0], nama: p[1] || p[0], password: p[2] || p[0] };
    }).filter(x => x.npsn);
    if (!items.length) throw new Error('Daftar kosong');
    const res = await api('admin_bulk_users', { items });
    await loadAdminUsers();
    toast(`Berhasil tambah ${res.added} akun (${res.skipped} dilewati/sudah ada).`);
  });
}

/* ===== PRINT & EXCEL RINGKASAN ===== */
async function printPage() {
  const s = sekolah(), d = reportData();
  const rows = d[tabLap] || d.rkt;
  const tabel = list => list.length ? table(Object.keys(list[0]).map(esc), list.map(r => `<tr>${Object.values(r).map(v => `<td>${esc(typeof v === 'number' ? fmt(v) : v)}</td>`).join('')}</tr>`)) : '<p>Belum ada data.</p>';
  $('.pd')?.remove();
  root.insertAdjacentHTML('beforeend', `<div class="pd"><div class="kop"><div class="side-logo">${logoImg()}</div><div><h2>${esc(s.nama)}</h2><p>NPSN ${esc(s.npsn)} · ${esc(s.alamat)}</p></div><div class="side-logo"></div></div><div style="text-align:center"><h2>LAPORAN ${esc(page.toUpperCase())} ${ta(tahunRKT())}</h2></div>${tabel(rows)}</div>`);
  window.print();
}
function exportRingkasExcel() {
  const X = window.XLSX, wb = X.utils.book_new(), d = reportData(), s = sekolah();
  Object.entries(d).forEach(([k, rows]) => {
    const head = Object.keys(rows[0] || {});
    const ws = X.utils.aoa_to_sheet([[s.nama], ['NPSN ' + (s.npsn || '')], [], ...(head.length ? [head, ...rows.map(r => head.map(h => r[h] ?? ''))] : [['Belum ada data']])]);
    X.utils.book_append_sheet(wb, ws, k.toUpperCase());
  });
  X.writeFile(wb, `SIPBD_${(s.npsn || 'sekolah')}_${tahunRKT()}.xlsx`);
}
function exportMonitoringExcel() {
  const X = window.XLSX, wb = X.utils.book_new();
  const head = ['NPSN', 'Nama Lembaga', 'Kepala Sekolah', 'Tahun Rapor', 'Literasi', 'Numerasi', 'Karakter', 'Total RKT', 'Benahi', 'Rutin', 'Anggaran ARKAS', 'Pagu BOS', 'Status', 'Catatan'];
  const ws = X.utils.aoa_to_sheet([
    [`REKAP MONITORING PBD KECAMATAN AMBULU — TAHUN AJARAN ${ta(monYear)}`], [],
    head,
    ...monitoringRows.map(r => [r.npsn, r.nama, r.kepala, r.rapor_tahun, r.literasi, r.numerasi, r.karakter, r.jml_rkt, r.jml_benahi, r.jml_rutin, r.total_arkas, r.pagu_bos, r.status, r.catatan])
  ]);
  ws['!cols'] = head.map(h => ({ wch: /Nama|Kepala|Catatan/.test(h) ? 28 : 14 }));
  X.utils.book_append_sheet(wb, ws, 'Monitoring Ambulu');
  X.writeFile(wb, `Monitoring_SIPBD_Ambulu_${monYear}.xlsx`);
}

/* ===== RENDER DOKUMEN PBD ===== */
let jumlahHalaman = 0;
async function renderDokumen() {
  const el = $('#pbd'); if (!el) return;
  try { await document.fonts.ready; } catch {}
  el.style.zoom = 1;
  jumlahHalaman = paginate(el, susunDokumen({
    sekolah: sekolah(), dok: dok(), rapor: rapor(), tahunRKT: tahunRKT(),
    inds: inds(), level1: level1(), benahis: benahis(),
    rkjmRows: D.rkjm.filter(r => Number(r.awal) === tahunRKT()),
    rkts: rkts(), arkasRows: arkasRows(), verifLatest: verifLatest(), verifLogs: verifLogs()
  }));
  const lebar = el.parentElement.clientWidth - 24;
  el.style.zoom = Math.min(1, lebar / Math.max(...[...el.children].map(p => p.offsetWidth)));
  const info = $('#info'); if (info) info.textContent = `${jumlahHalaman} halaman siap cetak`;
}
function cetakDokumen() {
  const el = $('#pbd'); if (!el?.children.length) return toast('Dokumen belum selesai disusun');
  document.getElementById('pdoc')?.remove();
  const box = document.createElement('div'); box.id = 'pdoc'; box.className = 'pbd'; box.innerHTML = el.innerHTML;
  document.body.appendChild(box); document.body.classList.add('printdoc');
  const judulLama = document.title; document.title = `PBD_${sekolah().nama}_${ta(tahunRKT()).replace('/', '-')}`;
  window.addEventListener('afterprint', () => { box.remove(); document.body.classList.remove('printdoc'); document.title = judulLama; }, { once: true });
  window.print();
}

/* ===== RENDER UTAMA ===== */
function renderLogin() {
  root.innerHTML = `<div class="login"><form class="glass stack" id="fLogin">
    <div class="login-logo">${icon('chart')}</div>
    <div style="text-align:center"><h1>${esc(APP_NAME)}</h1><small>${esc(APP_SUB)}</small></div>
    ${IS_PREVIEW ? `<div class="warn" style="font-size:11px"><b>Mode Preview (Data Dummy):</b><br>Admin Kec.: <code>admin</code> / <code>admin</code><br>Lembaga: <code>20500001</code> / <code>demo</code></div>` : ''}
    <div><label for="lUser">NPSN / Username</label><input id="lUser" name="username" placeholder="Contoh: 20500001 atau admin" required autocomplete="username"></div>
    <div><label for="lPass">Password</label><input id="lPass" name="password" type="password" placeholder="Masukkan password" required autocomplete="current-password"></div>
    <button class="btn" style="padding:11px">Masuk ke Aplikasi</button>
    <small style="text-align:center">Backend: ${IS_PREVIEW ? 'Preview Lokal' : 'Google Apps Script + Sheets'}</small>
  </form></div>`;
  $('#fLogin').onsubmit = e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    run(async () => {
      const res = await api('login', v);
      me = res.user;
      if (isAdmin()) {
        page = 'monitoring'; activeLembagaId = '';
        await loadMonitoring();
      } else {
        page = 'dashboard';
        await loadLembagaData(me.lembaga_id);
      }
      if (me.wajib_ganti_pw) setTimeout(() => openGantiPwModal(true), 120);
    }, true, 'Memverifikasi akun...');
  };
}

function render() {
  if (!me) return renderLogin();
  const navBtn = ([k, l, i]) => `<button class="nav ${page === k ? 'on' : ''}" data-act="go" data-id="${k}">${icon(i)}<span>${l}</span></button>`;
  const showLembagaMenu = !isAdmin() || !!activeLembagaId;
  const allMenu = [...(isAdmin() ? MENU_ADMIN : []), ...(showLembagaMenu ? MENU_LEMBAGA : [])];
  const curMenu = allMenu.find(m => m[0] === page) || allMenu[0];
  if (!PAGES[page]) page = isAdmin() ? 'monitoring' : 'dashboard';
  const bottom = isAdmin() && !activeLembagaId ? ['monitoring', 'akun'] : ['dashboard', 'analisis', 'rkt', 'arkas'];
  const searchable = ['analisis', 'monitoring', 'akun'].includes(page);
  const y = root.scrollTop, same = render.last === page; render.last = page;

  root.innerHTML = `
    <aside class="side">
      <div class="brand"><i>${logoImg() || icon('chart')}</i><div>${esc(APP_NAME)}<small>${esc(APP_SUB)}</small></div></div>
      ${isAdmin() ? `<div class="nav-sep">Admin Kecamatan</div>${MENU_ADMIN.map(navBtn).join('')}` : ''}
      ${showLembagaMenu ? `${isAdmin() ? '<div class="nav-sep">Data Lembaga</div>' : ''}${MENU_LEMBAGA.map(navBtn).join('')}` : ''}
      <div class="me">
        <b>${esc(me.nama)}</b>
        <small>${isAdmin() ? 'Admin Kecamatan Ambulu' : 'NPSN ' + esc(me.username)}</small>
        <div class="me-act">
          <button type="button" data-act="ganti-pw">Password</button>
          <button type="button" data-act="logout">Keluar</button>
        </div>
      </div>
    </aside>
    <main class="main">
      ${isAdmin() && activeLembagaId && !['monitoring', 'akun'].includes(page) ? `<div class="review-bar"><div><b>Meninjau Lembaga: ${esc(sekolah().nama || sekolah().npsn)}</b><small> • NPSN ${esc(sekolah().npsn)} • Status ${esc(verifLatest()?.status || 'Draft')}</small></div><div class="tools">${act('modal-verif', 'Verifikasi / Catatan', '', 'sm ok')}${act('exit-review', 'Kembali ke Monitoring', '', 'sm alt')}</div></div>` : ''}
      <div class="top">
        <div><h1>${esc(curMenu[1])}</h1><small>${['monitoring', 'akun'].includes(page) ? 'Dashboard Pengelolaan 48 Lembaga Kecamatan Ambulu' : esc(sekolah().nama || 'Lengkapi profil di menu Sekolah')}</small></div>
        <div class="tools">
          ${showLembagaMenu && !['monitoring', 'akun', 'cadangan'].includes(page) ? act('print', 'Cetak PDF', '', 'alt') + act('excel', 'Excel', '', 'alt') : ''}
          ${showLembagaMenu && !['monitoring', 'akun', 'cadangan'].includes(page) && D.rapor.length ? act('export-pbd', 'Export Rapor PBD', '', '') : ''}
          ${searchable ? `<input id="cari" type="search" placeholder="Cari data..." aria-label="Cari" value="${esc(q)}">` : ''}
          ${showLembagaMenu && !['monitoring', 'akun'].includes(page) && D.rapor.length ? `<select id="pilihRapor" aria-label="Tahun rapor">${D.rapor.map(r => `<option value="${esc(r.id)}" ${r.id === rapor().id ? 'selected' : ''}>Rapor ${r.tahun}</option>`).join('')}</select>` : ''}
        </div>
      </div>
      ${PAGES[page]()}
    </main>
    <nav class="bottom">${bottom.map(k => allMenu.find(m => m[0] === k)).filter(Boolean).map(([k, l, i]) => `<button class="${page === k ? 'on' : ''}" data-act="go" data-id="${k}">${icon(i)}${l.split(' ')[0]}</button>`).join('')}<button class="${bottom.includes(page) ? '' : 'on'}" data-act="more">${icon('more')}Lainnya</button></nav>`;

  root.scrollTop = same ? y : 0;
  const c = $('#cari'); if (c) c.oninput = e => { q = e.target.value; const p = e.target.selectionStart; render(); const n = $('#cari'); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch {} } };
  const fsnp = $('#fSnp'); if (fsnp) fsnp.onchange = e => { snpFilter = e.target.value; render(); };
  const sel = $('#pilihRapor'); if (sel) sel.onchange = e => { tahunRapor = e.target.value; render(); };
  const fs = $('#fSekolah'); if (fs) fs.onsubmit = e => { e.preventDefault(); run(async () => { await save('sekolah', [{ ...sekolah(), ...collectSekolah(fs) }]); toast('Profil lembaga disimpan'); }); };
  const fl = $('#fLogo'); if (fl) fl.onchange = () => fl.files[0] && run(async () => {
    const dataUrl = await resizeLogo(fl.files[0]);
    const res = await api('upload_logo', { lembaga_id: activeLembagaId, data_url: dataUrl });
    D.sekolah[0].logo = res.logo ?? dataUrl;
    toast('Logo disimpan');
  });
  if (page === 'dokumen') renderDokumen();
  const fr = $('#fRapor'); if (fr) {
    const take = f => f && run(async () => { parsed = null; parsed = await parseRapor(f); toast('File terbaca. Periksa pratinjau lalu simpan.'); }, true, 'Membaca Excel...');
    fr.onchange = e => take(e.target.files[0]);
    const d = $('#drop'); if (d) { d.ondragover = e => e.preventDefault(); d.ondrop = e => { e.preventDefault(); take(e.dataTransfer.files[0]); }; }
  }
  const ft = $('#fTpl'); if (ft) ft.onchange = () => {
    const f = ft.files[0]; ft.value = '';
    if (f && attachTargetId) run(async () => {
      const buf = await f.arrayBuffer();
      const wb = window.XLSX.read(buf.slice(0));
      if (!wb.SheetNames.some(s => /RKJP/i.test(s)) || !wb.SheetNames.some(s => /ARKAS/i.test(s))) throw new Error('File Excel harus memuat sheet RKJP dan ARKAS.');
      await idbPutFile(attachTargetId, buf, f.name);
      const res = await api('upload_rapor_file', { lembaga_id: activeLembagaId, rapor_id: attachTargetId, nama_file: f.name, base64: bufToBase64(buf) });
      const rap = D.rapor.find(r => r.id === attachTargetId); if (rap && res.drive_file_id) rap.drive_file_id = res.drive_file_id;
      toast('Template Excel asli berhasil dipasang & diunggah ke Drive.');
    }, true, 'Mengunggah template...');
  };
  const fi = $('#fImportOffline'); if (fi) fi.onchange = () => fi.files[0] && run(async () => {
    const data = JSON.parse(await fi.files[0].text());
    if (!confirm('Seluruh data lembaga ini akan diganti dengan isi file SIPBD Offline. Lanjutkan?')) return;
    await api('import_offline_json', { lembaga_id: activeLembagaId, data });
    await loadLembagaData(activeLembagaId);
    page = 'dashboard';
    toast('Data dari SIPBD Offline berhasil diimpor!');
  }, true, 'Mengimpor data...');
}

/* ===== EVENT KLIK ===== */
root.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === 'close') return $('.modal')?.remove();
  if (a === 'go') {
    $('.modal')?.remove(); page = id; filter = ''; q = ''; snpFilter = '';
    if (id === 'monitoring') return run(loadMonitoring, true, 'Memuat data 48 lembaga...');
    if (id === 'akun') return run(loadAdminUsers, true, 'Memuat akun...');
    return render();
  }
  if (a === 'more') {
    const all = [...(isAdmin() ? MENU_ADMIN : []), ...((!isAdmin() || activeLembagaId) ? MENU_LEMBAGA : [])];
    return root.insertAdjacentHTML('beforeend', `<div class="modal"><form class="stack"><h2>Menu lainnya</h2>${all.map(([k, l]) => act('go', l, k, 'alt')).join('')}${act('close', 'Tutup', '')}</form></div>`);
  }
  if (a === 'logout') return run(async () => { await api('logout'); me = null; activeLembagaId = ''; parsed = null; }, true, 'Keluar...');
  if (a === 'ganti-pw') return openGantiPwModal(false);
  if (a === 'tab') { filter = id; return render(); }
  if (a === 'lap') { tabLap = id; return render(); }
  if (a === 'mon-tab') { monFilter = id; return render(); }
  if (a === 'mon-refresh') return run(loadMonitoring, true, 'Menyegarkan data...');
  if (a === 'mon-excel') return exportMonitoringExcel();
  if (a === 'akun-refresh') return run(loadAdminUsers, true, 'Memuat akun...');
  if (a === 'open-lembaga') return run(async () => { await loadLembagaData(id); page = 'rkt'; }, true, 'Membuka data lembaga...');
  if (a === 'exit-review') return run(async () => { activeLembagaId = ''; page = 'monitoring'; await loadMonitoring(); });
  if (a === 'mon-verif') { const r = monitoringRows.find(x => x.id === id); return openVerifModal(id, monYear, r?.status || 'Disetujui'); }
  if (a === 'modal-verif') return openVerifModal(activeLembagaId, tahunRKT(), verifLatest()?.status || 'Disetujui');
  if (a === 'ajukan-verif') {
    if (!rkts().length) return toast('Isi RKT terlebih dahulu sebelum mengajukan verifikasi.');
    return modal('Ajukan Verifikasi RKT', [['catatan', 'Catatan pengantar untuk Admin Kecamatan (opsional)', 'area', '']], async v => {
      const res = await api('submit_verifikasi', { lembaga_id: activeLembagaId, tahun: tahunRKT(), status: 'Diajukan', catatan: v.catatan });
      if (res.item) D.verifikasi_log.push(res.item);
      toast('RKT berhasil diajukan untuk verifikasi Admin Kecamatan.');
    });
  }
  if (a === 'show-vlog') {
    return root.insertAdjacentHTML('beforeend', `<div class="modal"><form class="stack"><h2>Riwayat Verifikasi ${ta(tahunRKT())}</h2>${verifLogs().map(l => `<div class="log-item ${l.status === 'Perlu Revisi' ? 'rev' : l.status === 'Disetujui' ? 'ok' : ''}"><b>${esc(l.status)}</b> • <small>${esc(l.reviewer_nama)} — ${new Date(l.created_at).toLocaleString('id-ID')}</small><p>${esc(l.catatan || '-')}</p></div>`).join('')}<div class="row"><button type="button" class="btn" data-act="close">Tutup</button></div></form></div>`);
  }
  if (a === 'edit-user') return openUserModal(adminUsers.find(u => u.id === id) || {});
  if (a === 'bulk-users') return openBulkUsersModal();
  if (a === 'del-user') return confirm('Hapus akun ini?') && run(async () => { await api('admin_delete_user', { user_id: id }); await loadAdminUsers(); toast('Akun dihapus'); });
  if (a === 'print') return page === 'dokumen' ? cetakDokumen() : printPage();
  if (a === 'excel') return exportRingkasExcel();
  if (a === 'export-pbd') return run(() => exportRaporPBD(id || undefined), false, 'Menyiapkan Excel Rapor PBD...');
  if (a === 'attach-tpl') { attachTargetId = id; return $('#fTpl')?.click(); }
  if (a === 'del-logo') return confirm('Hapus logo sekolah?') && run(async () => { await api('upload_logo', { lembaga_id: activeLembagaId, data_url: '' }); D.sekolah[0].logo = ''; toast('Logo dihapus'); });
  if (a === 'backup') {
    const blob = new Blob([JSON.stringify({ app: 'sipbd', versi: 2, ...D })], { type: 'application/json' });
    const l = document.createElement('a'); l.href = URL.createObjectURL(blob);
    l.download = `cadangan-sipbd-${sekolah().npsn || 'sekolah'}-${new Date().toLocaleDateString('sv-SE')}.json`;
    document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 1000);
    return toast('Cadangan diunduh');
  }
  if (a === 'reset-lembaga') return confirm('Reset seluruh data perencanaan lembaga ini?') && run(async () => { await api('reset_lembaga', { lembaga_id: activeLembagaId }); await loadLembagaData(activeLembagaId); toast('Data lembaga direset'); });
  if (a === 'add-rkt-benahi') return FORMS.rkt({ jenis: 'Benahi' });
  if (a === 'add-rkt-rutin') return FORMS.rkt({ jenis: 'Rutin', identifikasi: 'Kegiatan Rutin / Operasional', snp: 'Standar Pengelolaan' });
  if (a.startsWith('edit-')) { const t = a.slice(5); return FORMS[t](D[t].find(r => r.id === id)); }
  if (a.startsWith('del-')) { const t = a.slice(4); return confirm('Hapus data ini?' + (t === 'rkt' ? ' Belanja ARKAS terkait ikut terhapus.' : '')) && run(() => remove(t, [id])); }
  if (a === 'gen-benahi') return run(generateBenahi);
  if (a === 'gen-rkjm') return run(generateRKJM);
  if (a === 'gen-rkt') return run(generateRKT);
  if (a === 'gen-arkas') return run(generateARKAS);
  if (a === 'addrek') return run(async () => { const r = D.rekomendasi.find(x => x.id === id); await save('rkt', [rktFromRek(r, rkts().length)]); toast('Ditambahkan ke RKT'); });
  if (a === 'prio') {
    const list = reks().filter(r => kode(r.identifikasi) === id);
    if (list.length) return run(async () => { const pick = list.filter(r => r.prioritas).length ? list.filter(r => r.prioritas) : list.slice(0, 2); await save('rkt', pick.map((r, i) => rktFromRek(r, rkts().length + i))); toast(pick.length + ' kegiatan ditambahkan ke RKT'); });
    const i1 = level1().find(x => x.kode === id); page = 'rkt'; render();
    return FORMS.rkt({ jenis: 'Benahi', identifikasi: i1.kode + ' ' + i1.nama });
  }
  if (a === 'import') {
    b.disabled = true;
    return run(async () => {
      const lama = D.rapor.filter(r => r.tahun === parsed.tahun);
      if (lama.length && !confirm(`Rapor ${parsed.tahun} sudah ada. Ganti dengan file ini?`)) return;
      const r = buildImport(parsed);
      await save('rapor', [r.rapor]);
      await save('indikator', r.indikator);
      await save('rekomendasi', r.rekomendasi);
      if (parsed.buf) {
        await idbPutFile(r.rapor.id, parsed.buf, parsed.nama_file);
        try {
          const up = await api('upload_rapor_file', { lembaga_id: activeLembagaId, rapor_id: r.rapor.id, nama_file: parsed.nama_file, base64: bufToBase64(parsed.buf) });
          if (up.drive_file_id) { r.rapor.drive_file_id = up.drive_file_id; await save('rapor', [r.rapor]); }
        } catch (err) { console.warn('Upload Drive gagal (tetap tersimpan di cache lokal):', err); }
      }
      if (lama.length) await remove('rapor', lama.map(x => x.id));
      const s = sekolah(), npsnFile = parsed.nama_file.match(/[-_](\d{8})[-_]/)?.[1];
      if ((!s.nama && parsed.nama_sekolah) || (!s.npsn && npsnFile)) await save('sekolah', [{ ...s, nama: s.nama || parsed.nama_sekolah || '', npsn: s.npsn || npsnFile || '' }]);
      tahunRapor = r.rapor.id; parsed = null; page = 'analisis';
      toast('Rapor disimpan & template Excel siap untuk Export Rapor PBD.');
    }, true, 'Menyimpan Rapor ke database...');
  }
});

/* ===== MULAI ===== */
render();
idbRefreshKeys().catch(() => {});
if (getToken()) {
  (async () => {
    try {
      setBusy(true, 'Memuat sesi...');
      const res = await api('me');
      me = res.user;
      if (isAdmin()) { page = 'monitoring'; await loadMonitoring(); }
      else { page = 'dashboard'; await loadLembagaData(me.lembaga_id); }
    } catch { me = null; }
    finally { setBusy(false); render(); }
  })();
}
