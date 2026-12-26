import { IS_PREVIEW, APP_NAME, APP_SUB, BULAN, BULAN_PENDEK, SNP_LIST, SNP_SHORT, STATUS_VERIF, SUMBER_DANA, TABLES, KECAMATAN_DEFAULT, KABUPATEN_DEFAULT, PROVINSI_DEFAULT } from './config.js';
import { api, warmUp, getToken, setToken, fileKeys, cacheGet, cacheSet, idbPutFile, idbDelFile, idbRefreshKeys, bufToBase64 } from './api.js';
import { patchRaporXlsx, exportRaporPbdFallback, getOriginalRaporBuf } from './pbd-export.js';
import { esc, rp, fmt, ta, num, tgl, baris, kode, short, validLogo, delta, jadwalText, guessJadwalMask, susunDokumen, paginate } from './pbd-doc.js';
import { SLIDE_DEFS, PPT_TEMPLATES, buildDocx, buildPptx, renderSlideHtml } from './pbd-office.js';
import { heroDeskSvg, loginMascotSvg, logoutRocketSvg } from './art.js';
import { loadArkasRef, searchArkasRef } from './arkas-ref.js';

const root = document.getElementById('sk');
const $ = s => root.querySelector(s);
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
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  dl: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  eyeoff: 'M17.94 17.94A10.94 10.94 0 0 1 12 20C5 20 1 12 1 12a21.77 21.77 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19M1 1l22 22',
  cal: 'M3 8h18M8 2v4M16 2v4M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  key: 'M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4',
  chev: 'M15 18l-6-6 6-6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01'
};
const icon = (n, sz = 17) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;

const MENU_LEMBAGA = [
  ['dashboard', 'Dashboard', 'dash'],
  ['sekolah', 'Sekolah', 'school'],
  ['upload', 'Upload Rapor', 'up'],
  ['analisis', 'Hasil Analisis', 'chart'],
  ['benahi', 'Benahi', 'list'],
  ['rkjm', 'RKJM', 'flag'],
  ['rkt', 'RKT (RKJP)', 'cal'],
  ['arkas', 'ARKAS', 'money'],
  ['laporan', 'Laporan', 'file'],
  ['dokumen', 'Dokumen PBD', 'file'],
  ['cadangan', 'Cadangan', 'dl']
];
const MENU_ADMIN = [
  ['monitoring', 'Monitoring', 'check'],
  ['akun', 'Akun Lembaga', 'users']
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

/* ===== STATE STUDIO PRESENTASI & FOTO SLIDE (INDEXEDDB) ===== */
let studioOpen = true, loginModalPending = false;
let sideMini = (() => { try { return localStorage.getItem('sipbd_side_mini') === '1'; } catch { return false; } })();
let selectedTemplate = (() => { try { return localStorage.getItem('sipbd_ppt_tpl') || 'cobalt'; } catch { return 'cobalt'; } })();
let selectedSlides = new Set(SLIDE_DEFS.map(s => s.id));
let activeSlideId = 'cover';
let slidePhotos = {};
let pendingPhotoSlot = 'cover';
let deckFsOpen = false;

const PHOTO_DB = 'sipbd-slide-photos-v1';
const PHOTO_STORE = 'photos';
function openPhotoDb() {
  return new Promise((res, rej) => {
    if (!window.indexedDB) return res(null);
    const req = indexedDB.open(PHOTO_DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(PHOTO_STORE)) req.result.createObjectStore(PHOTO_STORE); };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
async function loadSlidePhotos() {
  try {
    const db = await openPhotoDb(); if (!db) return;
    const key = 'ph:' + (activeLembagaId || 'default');
    const val = await new Promise((res, rej) => {
      const tx = db.transaction(PHOTO_STORE, 'readonly');
      const r = tx.objectStore(PHOTO_STORE).get(key);
      r.onsuccess = () => res(r.result || {});
      r.onerror = () => rej(r.error);
    });
    slidePhotos = (val && typeof val === 'object') ? val : {};
    if (page === 'dokumen') updateStudioDom();
  } catch (e) { console.warn('Gagal memuat foto slide:', e); }
}
async function persistSlidePhotos() {
  try {
    const db = await openPhotoDb(); if (!db) return;
    const key = 'ph:' + (activeLembagaId || 'default');
    await new Promise((res, rej) => {
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).put(slidePhotos, key);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) { console.warn('Gagal menyimpan foto slide:', e); }
}
async function compressSlidePhoto(file) {
  if (!/^image\/(png|jpeg|jpg|webp)$/.test(file.type)) throw new Error('Gunakan foto JPG, PNG, atau WEBP');
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url; await img.decode();
    const k = Math.min(1, 1000 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k));
    c.height = Math.max(1, Math.round(img.height * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
const activeSlideList = () => SLIDE_DEFS.filter(s => selectedSlides.has(s.id));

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
const initials = s => String(s || 'A').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'S';

function toast(m) {
  $('.toast')?.remove();
  root.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${esc(m)}</div>`);
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $('.toast')?.remove(), 4000);
}
let busyTimer = null;
function setBusy(on, label = 'Memproses...') {
  busyCount += on ? 1 : -1;
  if (busyCount < 0) busyCount = 0;
  clearTimeout(busyTimer);
  if (busyCount <= 0) { $('.busy')?.remove(); return; }
  if ($('.busy')) return;
  busyTimer = setTimeout(() => {
    if (busyCount > 0 && !$('.busy')) {
      root.insertAdjacentHTML('beforeend', `<div class="busy"><div><div class="spin"></div>${esc(label)}</div></div>`);
    }
  }, 85);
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

function modal(title, fields, onSave, extraHtml = '', cls = '', topHtml = '') {
  const f = ([k, label, type, val, opt]) => `<div ${type === 'area' || type === 'months' ? 'style="grid-column:1/-1"' : ''}><label for="f_${k}">${label}</label>${
    type === 'months' ? renderMonthPicker(k, val) :
    type === 'area' ? `<textarea id="f_${k}" name="${k}">${esc(val)}</textarea>` :
    type === 'select' ? `<select id="f_${k}" name="${k}">${[...new Set([...(opt || []), ...(val ? [val] : [])])].map(o => `<option value="${esc(o)}" ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` :
    `<input id="f_${k}" name="${k}" type="${type || 'text'}" value="${esc(val)}" ${type === 'number' ? 'step="any" min="0"' : ''}>`
  }</div>`;
  root.insertAdjacentHTML('beforeend', `<div class="modal ${cls}"><form class="stack" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${topHtml}<div class="g2">${fields.map(f).join('')}</div>${extraHtml}<div class="row"><button type="button" class="btn alt" data-act="close">Batal</button><button class="btn">Simpan</button></div></form></div>`);
  const form = $('.modal form');
  form.querySelectorAll('[data-bln-preset]').forEach(btn => {
    btn.onclick = () => {
      const p = btn.dataset.blnPreset;
      form.querySelectorAll('.bln-item').forEach((ch, idx) => { ch.checked = p === 'all' ? true : p === 's1' ? idx < 6 : p === 's2' ? idx >= 6 : false; });
    };
  });
  form.onsubmit = e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    form.querySelectorAll('[data-bln-key]').forEach(box => {
      v[box.dataset.blnKey] = [...box.querySelectorAll('.bln-item')].map(c => c.checked ? '1' : '0').join('');
    });
    run(async () => { await onSave(v); $('.modal')?.remove(); });
  };
}
function renderMonthPicker(k, mask) {
  const s = String(mask || '000000000000').padEnd(12, '0');
  return `<div data-bln-key="${k}">
    <div class="tools" style="margin-bottom:6px">
      <button type="button" class="btn sm alt" data-bln-preset="all">Semua</button>
      <button type="button" class="btn sm alt" data-bln-preset="s1">Smt 1</button>
      <button type="button" class="btn sm alt" data-bln-preset="s2">Smt 2</button>
      <button type="button" class="btn sm alt" data-bln-preset="none">Kosongkan</button>
    </div>
    <div class="bln-grid">${BULAN_PENDEK.map((b, i) => `<label class="bln-chk"><input type="checkbox" class="bln-item" ${s[i] === '1' ? 'checked' : ''}>${b}</label>`).join('')}</div>
  </div>`;
}
const miniCalendar = mask => {
  const s = String(mask || '000000000000').padEnd(12, '0');
  return `<div class="mini-cal" title="${esc(jadwalText(s) || 'Belum dijadwalkan')}">${BULAN_PENDEK.map((b, i) => `<i class="${s[i] === '1' ? 'on' : ''}">${s[i] === '1' ? b[0] : ''}</i>`).join('')}</div><small>${esc(jadwalText(s) || 'Belum dijadwalkan')}</small>`;
};

/* ===== ANTREAN SINKRONISASI LATAR BELAKANG (OPTIMISTIC UI TANPA JEDA) ===== */
const syncQueue = [];
let syncInFlight = false, syncActiveLid = '', syncError = '', syncJustSaved = false, syncDoneTimer = null;
const hasPendingSyncFor = lid => !!lid && (syncActiveLid === lid || syncQueue.some(op => op.lid === lid));

function syncPillHtml() {
  if (syncError) return `<button type="button" id="syncStatus" class="sync-pill err" data-act="sync-retry" title="${esc(syncError)}">Gagal sinkron · Coba lagi</button>`;
  if (syncInFlight || syncQueue.length) return `<span id="syncStatus" class="sync-pill busy-sync"><i class="sync-dot"></i>Menyimpan...</span>`;
  if (syncJustSaved) return `<span id="syncStatus" class="sync-pill ok">Tersimpan ✓</span>`;
  return `<span id="syncStatus" class="sync-pill idle"></span>`;
}
function updateSyncDom() {
  const el = document.getElementById('syncStatus');
  if (el) el.outerHTML = syncPillHtml();
}
async function sendBatchOrFallback(targetLid, ops) {
  try {
    await api('batch_sync', { lembaga_id: targetLid, ops });
  } catch (e) {
    if (!/Aksi tidak dikenali/i.test(e.message || '')) throw e;
    for (const op of ops) {
      if (op.type === 'delete') await api('delete_rows', { table: op.table, lembaga_id: targetLid, ids: op.ids });
      else await api('save_rows', { table: op.table, lembaga_id: targetLid, rows: op.rows });
    }
  }
}
async function flushSyncQueue() {
  if (syncInFlight || !syncQueue.length) return;
  clearTimeout(syncDoneTimer);
  syncJustSaved = false;
  syncError = '';
  syncInFlight = true;
  while (syncQueue.length) {
    const targetLid = syncQueue[0].lid;
    const batch = [];
    while (syncQueue.length && syncQueue[0].lid === targetLid) batch.push(syncQueue.shift());
    syncActiveLid = targetLid;
    updateSyncDom();
    try {
      await sendBatchOrFallback(targetLid, batch.map(({ type, table: tbl, rows, ids }) => (type === 'delete' ? { type, table: tbl, ids } : { type, table: tbl, rows })));
    } catch (e) {
      syncQueue.unshift(...batch);
      syncError = e.message || 'Koneksi terputus';
      syncInFlight = false;
      syncActiveLid = '';
      updateSyncDom();
      toast('Sinkronisasi ke server tertunda: ' + syncError);
      return;
    }
  }
  syncInFlight = false;
  syncActiveLid = '';
  syncJustSaved = true;
  updateSyncDom();
  syncDoneTimer = setTimeout(() => { syncJustSaved = false; updateSyncDom(); }, 2500);
}
function enqueueSync(op) {
  if (!op.lid) return;
  syncQueue.push(op);
  syncError = '';
  updateSyncDom();
  flushSyncQueue();
}
window.addEventListener('beforeunload', e => {
  if (syncQueue.length || syncInFlight) { e.preventDefault(); e.returnValue = ''; }
});

/* ===== DATA SYNC (SWR CACHE INSTAN + SINKRON LATAR BELAKANG) ===== */
function applyLembagaData(rawData, lid) {
  D = Object.fromEntries(TABLES.map(t => [t, Array.isArray(rawData?.[t]) ? rawData[t] : []]));
  if (!D.sekolah.length) {
    D.sekolah = [{ id: lid, npsn: '', kode_lokasi: '', nama: me?.nama || '', alamat: '', desa: '', kecamatan: KECAMATAN_DEFAULT, kabupaten: KABUPATEN_DEFAULT, provinsi: PROVINSI_DEFAULT, kepala: '', nip_kepala: '', komite: '', tim: '', pagu_bos: 0, logo: '', dok: {} }];
  }
  if (typeof D.sekolah[0].dok === 'string') { try { D.sekolah[0].dok = JSON.parse(D.sekolah[0].dok || '{}'); } catch { D.sekolah[0].dok = {}; } }
  cacheSet('lem:' + lid, D);
}
async function loadLembagaData(lid, allowSwr = true) {
  if (!lid) return;
  activeLembagaId = lid;
  const cached = allowSwr ? cacheGet('lem:' + lid) : null;
  if (cached) {
    D = cached; tahunRapor = null;
    // Revalidate diam-diam di latar belakang (hanya jika tidak ada simpan yang masih antre)
    api('load_data', { lembaga_id: lid }).then(res => {
      if (activeLembagaId === lid && res.data && !hasPendingSyncFor(lid)) {
        applyLembagaData(res.data, lid);
        if (page !== 'sekolah') render();
      }
    }).catch(() => {});
    return;
  }
  const res = await api('load_data', { lembaga_id: lid });
  applyLembagaData(res.data, lid);
  tahunRapor = null;
}
async function loadMonitoring(force = false) {
  const cached = !force ? cacheGet('mon:all') : null;
  if (cached) {
    monitoringRows = cached;
    api('admin_monitoring', { tahun: monYear }).then(res => {
      monitoringRows = res.rows || []; cacheSet('mon:all', monitoringRows);
      if (page === 'monitoring') render();
    }).catch(() => {});
    return;
  }
  const res = await api('admin_monitoring', { tahun: monYear });
  monitoringRows = res.rows || [];
  cacheSet('mon:all', monitoringRows);
}
async function loadAdminUsers() {
  const res = await api('admin_list_users');
  adminUsers = res.users || [];
}
async function save(t, rows) {
  if (!rows.length) return;
  const norm = rows.map(r => ({ ...r }));
  norm.forEach(r => { const i = D[t].findIndex(x => x.id === r.id); i < 0 ? D[t].push(r) : D[t][i] = r; });
  cacheSet('lem:' + activeLembagaId, D);
  enqueueSync({ lid: activeLembagaId, type: 'save', table: t, rows: norm });
}
async function remove(t, ids) {
  if (!ids.length) return;
  const set = new Set(ids);
  D[t] = D[t].filter(r => !set.has(r.id));
  if (t === 'rapor') { D.indikator = D.indikator.filter(r => !set.has(r.rapor_id)); D.rekomendasi = D.rekomendasi.filter(r => !set.has(r.rapor_id)); await idbDelFile(ids); }
  if (t === 'rkt') D.arkas = D.arkas.filter(r => !set.has(r.rkt_id));
  cacheSet('lem:' + activeLembagaId, D);
  enqueueSync({ lid: activeLembagaId, type: 'delete', table: t, ids: [...ids] });
}

/* ===== PARSER RAPOR EXCEL ===== */
async function parseRapor(file) {
  const X = window.XLSX, buf = await file.arrayBuffer(), wb = X.read(buf.slice(0));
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
  const raporObj = { id: uid(), tahun, nama_file, drive_file_id: '', data_file_id: '' };
  const indikator = ind.map(([kodeI, nama, capaian, skor, skor_lalu, perubahan], i) => ({ id: uid(), rapor_id: raporObj.id, urut: i, kode: kodeI, nama, capaian, skor, skor_lalu, perubahan }));
  const rekomendasi = rek.map(({ v: [identifikasi, capaian, skor, akar_utama, akar, kegiatan, inspirasi, kegiatan_arkas], prioritas }, i) =>
    ({ id: uid(), rapor_id: raporObj.id, urut: i, identifikasi, capaian, skor, akar_utama, akar, kegiatan, inspirasi, kegiatan_arkas, prioritas }));
  return { rapor: raporObj, indikator, rekomendasi };
}

/* ===== AUTO GENERATE ===== */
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
    identifikasi: r.identifikasi, akar: r.akar, kegiatan: r.kegiatan, inspirasi: r.kegiatan, implementasi: impl,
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
    return { id: uid(), awal, indikator: k, program: 'Penguatan ' + k.replace(/^\S+\s/, '') + (list.length ? ' melalui perbaikan: ' + [...new Set(list.map(r => r.akar))].join('; ') : ''), baseline: base, target1: t(1), target2: t(2), target3: t(3), target4: t(4) };
  });
  await save('rkjm', rows);
  toast(rows.length ? rows.length + ' program RKJM dibuat' : 'Program RKJM sudah lengkap');
}
async function generateRKT() {
  if (benahis().length) {
    const ada = new Set(rkts().map(r => r.identifikasi + '|' + kode(r.akar))); let m = rkts().length;
    const list = benahis().filter(b => b.th?.[0] === '1' && !ada.has(b.identifikasi + '|' + kode(b.akar))).map(b => {
      const rek = reks().find(r => r.identifikasi === b.identifikasi && kode(r.akar) === kode(b.akar)), biaya = !rek || arkasList(rek.kegiatan_arkas).length;
      return {
        id: uid(), tahun: tahunRKT(), urut: m++, rekomendasi_id: rek?.id || null,
        jenis: 'Benahi', snp: guessSNP(b.program + ' ' + b.kegiatan),
        identifikasi: b.identifikasi, akar: b.akar, kegiatan: b.program, inspirasi: b.kegiatan, implementasi: b.kegiatan,
        indikator_hasil: `Capaian ${b.identifikasi.replace(/^\S+\s/, '')} meningkat`, jadwal_bulan: '011000110000', waktu: 'Feb, Mar, Jul, Agu',
        berbiaya: biaya ? 'Ya' : 'Tidak', sasaran: 'Seluruh warga sekolah', pic: '', sumber_daya: biaya ? 'BOS Reguler' : 'Dukungan sekolah', kegiatan_arkas: rek?.kegiatan_arkas || ''
      };
    });
    await save('rkt', list);
    return toast(list.length ? list.length + ' kegiatan RKT dibuat' : 'Semua benahi tahun pertama sudah ada di RKT');
  }
  const have = new Set(rkts().map(r => r.identifikasi + '|' + r.akar)); let n = rkts().length;
  const rows = reks().filter(r => r.prioritas && !have.has(r.identifikasi + '|' + r.akar)).map(r => rktFromRek(r, n++));
  await save('rkt', rows);
  toast(rows.length ? rows.length + ' kegiatan RKT ditambahkan' : 'Semua prioritas sudah ada di RKT');
}
async function generateARKAS() {
  const done = new Set(D.arkas.map(a => a.rkt_id));
  const rows = rkts().filter(r => r.berbiaya === 'Ya' && !done.has(r.id)).map(r => {
    const nama = arkasList(r.kegiatan_arkas)[0] || r.kegiatan;
    const [uraian, satuan] = /kompetensi|refleksi|pelatihan|workshop/i.test(nama) ? ['Honorarium narasumber', 'Orang/jam'] : ['ATK dan bahan kegiatan', 'Paket'];
    return { id: uid(), rkt_id: r.id, kegiatan_arkas: nama, uraian, bulan: 'Januari', jumlah: 1, satuan, harga: 0, total: 0, kode_program: '', program: '', kode_sub: '', sub_program: '', kode_kegiatan: '', sumber_dana: 'BOS Reguler', id_barang: '', kode_rekening: '', jenis_belanja: 'Barang Jasa' };
  });
  await save('arkas', rows);
  toast(rows.length ? rows.length + ' baris ARKAS dibuat' : 'Semua kegiatan berbiaya sudah ada di ARKAS');
}

/* ===== EKSPOR RAPOR PBD (RKJP + ARKAS) ===== */
function pbdPayload() {
  const s = sekolah(), dk = dok();
  const rkjp = rkts().map(r => ({ identifikasi: r.identifikasi || '', akar: r.akar || '', kegiatan: r.kegiatan || '', implementasi: r.implementasi || r.inspirasi || '', berbiaya: r.berbiaya === 'Tidak' ? 'Tidak' : 'Ya' }));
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
      return toast(`Berhasil! ${payload.rkjp.length} RKJP & ${payload.arkas.length} ARKAS diisi ke file Rapor asli.`);
    } catch (e) {
      console.error(e);
      exportRaporPbdFallback(payload, inds(), reks(), target.tahun);
      return toast('Diekspor format standar (' + e.message + ').');
    }
  }
  exportRaporPbdFallback(payload, inds(), reks(), target.tahun);
  toast('File Rapor PBD standar (RKJP + ARKAS terisi) diunduh.');
}

/* ===== VISUALISASI GAYA BENTO (PALET HOLST) ===== */
function capsuleBars(list) {
  const show = list.slice(0, 7);
  if (!show.length) return '<p class="mut">Belum ada data skor indikator.</p>';
  const w = 48, prevYear = (rapor()?.tahun || new Date().getFullYear()) - 1;
  return `<svg viewBox="0 0 ${show.length * w} 164" style="width:100%" role="img" aria-label="Skor indikator utama">
    ${show.map((i, n) => {
      const v = Math.max(0, Math.min(100, num(i.skor) || 0));
      const fillH = Math.max(8, v * 1.16);
      const x = n * w + 14;
      const color = tone(i.capaian) === 'bad' ? '#B84A49' : tone(i.capaian) === 'mid' ? '#C8A99D' : '#5C6B66';
      return `<g>
        <title>${esc(i.kode + ' ' + i.nama)}: ${esc(i.skor)}${i.skor_lalu ? ` (${prevYear}: ${esc(i.skor_lalu)})` : ''}</title>
        <text x="${x + 10}" y="16" font-size="9.5" font-weight="700" text-anchor="middle" fill="#1E293B">${fmt(num(i.skor))}</text>
        <rect x="${x}" y="24" width="20" height="116" rx="10" fill="#EFE5D8"/>
        <rect x="${x}" y="${140 - fillH}" width="20" height="${fillH}" rx="10" fill="${color}"/>
        <text x="${x + 10}" y="156" font-size="9.5" font-weight="600" text-anchor="middle" fill="#8A7D7B">${esc(i.kode)}</text>
      </g>`;
    }).join('')}
  </svg>`;
}
function donutRing(pct, label) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  const r = 24, c = 2 * Math.PI * r, dash = (p / 100) * c;
  return `<div class="ring-item">
    <svg width="60" height="60" viewBox="0 0 60 60" aria-label="${esc(label)} ${p}%">
      <circle cx="30" cy="30" r="${r}" fill="none" stroke="#EAE0D3" stroke-width="6.5"/>
      <circle cx="30" cy="30" r="${r}" fill="none" stroke="${p >= 100 ? '#5C6B66' : p >= 50 ? '#334155' : '#C8A99D'}" stroke-width="6.5" stroke-linecap="round"
        stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 30 30)"/>
      <text x="30" y="34" font-size="11.5" font-weight="800" text-anchor="middle" fill="#1E293B">${p}%</text>
    </svg>
    <small>${esc(label)}</small>
  </div>`;
}

/* ===== PROFIL SEKOLAH ===== */
const PROFIL = [
  ['Identitas satuan pendidikan', [['nama', 'Nama satuan pendidikan'], ['npsn', 'NPSN'], ['kode_lokasi', 'Kode Lokasi'], ['nss', 'NSS'], ['akreditasi', 'Akreditasi'], ['alamat', 'Alamat jalan'], ['desa', 'Desa/Kelurahan'], ['kecamatan', 'Kecamatan'], ['kabupaten', 'Kabupaten/Kota'], ['provinsi', 'Provinsi'], ['kode_pos', 'Kode pos'], ['telepon', 'Telepon'], ['email', 'Email', 'email'], ['website', 'Website']]],
  ['Instansi pembina', [['pemda', 'Nama pemerintah daerah'], ['dinas', 'Nama dinas'], ['kadin', 'Kepala Dinas'], ['ucapan', 'Ucapan terima kasih (satu pihak per baris)', 'area']]],
  ['Penanda tangan dan tim', [['kepala', 'Kepala sekolah'], ['nip_kepala', 'NIP kepala sekolah'], ['pengawas', 'Pengawas pembina'], ['nip_pengawas', 'NIP pengawas'], ['komite', 'Ketua komite'], ['bendahara', 'Bendahara BOS'], ['nip_bendahara', 'NIP bendahara'], ['tim', 'Tim penyusun (Nama - Jabatan, satu per baris)', 'area']]],
  ['Pengesahan dan verifikasi', [['tempat', 'Tempat pengesahan'], ['tgl_pengesahan', 'Tanggal pengesahan', 'date'], ['tgl_verif_mulai', 'Verifikasi mulai', 'date'], ['tgl_verif_selesai', 'Verifikasi selesai', 'date']]],
  ['Visi, misi, dan tujuan', [['visi', 'Visi', 'area'], ['misi', 'Misi (satu butir per baris)', 'area'], ['tujuan', 'Tujuan sekolah (satu butir per baris)', 'area'], ['target_tujuan', 'Target capaian tujuan (satu butir per baris)', 'area']]],
  ['Anggaran dan monitoring', [['pagu_bos', 'Pagu BOS setahun (Rp)', 'number'], ['sebelum', 'Monev tahap 2: kondisi sebelum memakai Rapor', 'area']]]
];
const KOLOM_SEKOLAH = ['nama', 'npsn', 'kode_lokasi', 'alamat', 'desa', 'kecamatan', 'kabupaten', 'provinsi', 'kepala', 'nip_kepala', 'komite', 'tim', 'pagu_bos'];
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

function verifBannerHtml() {
  const v = verifLatest(), st = v?.status || 'Draft';
  const boxCls = st === 'Disetujui' ? 'ok-box' : st === 'Perlu Revisi' ? 'bad-box' : st === 'Diajukan' ? 'info-box' : 'warn';
  const actions = isAdmin()
    ? act('modal-verif', 'Verifikasi / Catatan', '', 'sm')
    : (st === 'Draft' || st === 'Perlu Revisi' ? act('ajukan-verif', 'Ajukan Verifikasi', '', 'sm ok') : '');
  return `<div class="${boxCls}" data-tour="rkt-verif"><div class="row"><div><b>Status RKT ${ta(tahunRKT())}:</b> ${statusBadge(st)} ${v?.reviewer_nama ? `<small>• ${esc(v.reviewer_nama)} (${new Date(v.created_at).toLocaleDateString('id-ID')})</small>` : ''}${v?.catatan ? `<p style="margin-top:4px">${esc(v.catatan)}</p>` : ''}</div><div class="tools">${actions}${verifLogs().length ? act('show-vlog', `Riwayat (${verifLogs().length})`, '', 'sm alt') : ''}</div></div></div>`;
}

/* ===== HALAMAN ===== */
const PAGES = {
  monitoring() {
    const total = monitoringRows.length;
    const adaRapor = monitoringRows.filter(r => r.rapor_tahun).length;
    const disetujui = monitoringRows.filter(r => r.status === 'Disetujui').length;
    const menunggu = monitoringRows.filter(r => r.status === 'Diajukan').length;
    const list = monitoringRows.filter(r => {
      const hitQ = !q || (r.npsn + ' ' + r.kode_lokasi + ' ' + r.nama + ' ' + r.kepala).toLowerCase().includes(q.toLowerCase());
      const hitF = !monFilter || (monFilter === 'NO_RAPOR' ? !r.rapor_tahun : r.status === monFilter);
      return hitQ && hitF;
    });
    return `<div class="stack">
      <div class="hero-card">
        <div>
          <h2>Halo, ${esc(me.nama)}!</h2>
          <p>Pantau progres Rapor Pendidikan, RKT, ARKAS, dan verifikasi dari <b>${total}</b> lembaga terdaftar secara real-time.</p>
          <button type="button" class="hero-link" data-act="go" data-id="akun">Kelola akun & update NPSN →</button>
        </div>
        ${heroDeskSvg('light')}
      </div>
      <div class="g4" data-tour="mon-kpi">
        <div class="stat hi"><small>Total Lembaga</small><b>${total}</b><small>Terdaftar resmi</small></div>
        <div class="stat"><small>Sudah Upload Rapor</small><b>${adaRapor}/${total}</b><small>${total ? Math.round(adaRapor / total * 100) : 0}% selesai</small></div>
        <div class="stat"><small>RKT Disetujui</small><b>${disetujui}</b><small>Tahun ${ta(monYear)}</small></div>
        <div class="stat"><small>Menunggu Verifikasi</small><b>${menunggu}</b><small>Status Diajukan</small></div>
      </div>
      <div class="card stack" data-tour="mon-tbl">
        <div class="row">
          <div class="tabs">
            ${[['', 'Semua'], ['Diajukan', 'Menunggu'], ['Perlu Revisi', 'Revisi'], ['Disetujui', 'Disetujui'], ['Draft', 'Draft'], ['NO_RAPOR', 'Belum Rapor']].map(([k, l]) => `<button class="tab ${monFilter === k ? 'on' : ''}" data-act="mon-tab" data-id="${k}">${l}</button>`).join('')}
          </div>
          <div class="tools">${act('mon-refresh', 'Muat Ulang', '', 'sm alt')}${act('bulk-pagu', 'Import Pagu (.xlsx)', '', 'sm ok')}${act('mon-excel', 'Rekap Excel', '', 'sm')}</div>
        </div>
        ${table(['No', 'Lembaga & Kode', 'Rapor', 'Lit / Num / Kar', 'RKT (B/R)', 'Anggaran vs Pagu', 'Status', 'Aksi'],
          list.map((r, i) => `<tr>
            <td>${i + 1}</td>
            <td><b>${esc(r.nama)}</b> ${r.status_sekolah ? `<span class="tag">${esc(r.status_sekolah)}</span>` : ''}<br><small>${r.npsn ? 'NPSN ' + esc(r.npsn) : '<span class="tag mid">NPSN belum diisi</span>'} ${r.kode_lokasi ? '• ' + esc(r.kode_lokasi) : ''}</small></td>
            <td>${r.rapor_tahun ? `<span class="tag ok">${r.rapor_tahun}</span>` : '<span class="tag bad">Belum</span>'}</td>
            <td><small>L: <b>${esc(r.literasi)}</b> · N: <b>${esc(r.numerasi)}</b> · K: <b>${esc(r.karakter)}</b></small></td>
            <td><b>${r.jml_rkt}</b> <small>(${r.jml_benahi}B/${r.jml_rutin}R)</small></td>
            <td class="num">${rp(r.total_arkas)}<br><small>${r.pagu_bos ? 'Pagu ' + rp(r.pagu_bos) : 'Pagu -'}</small></td>
            <td>${statusBadge(r.status)}${r.catatan ? `<br><small>${esc(r.catatan.slice(0, 42))}${r.catatan.length > 42 ? '…' : ''}</small>` : ''}</td>
            <td><div class="tools">${act('open-lembaga', 'Buka', r.id, 'sm')}${act('mon-verif', 'Verifikasi', r.id, 'sm alt')}</div></td>
          </tr>`), 'Tidak ada lembaga yang sesuai filter.')}
      </div>
    </div>`;
  },

  akun() {
    const list = adminUsers.filter(u => !q || (u.username + ' ' + u.nama + ' ' + u.nama_lembaga + ' ' + u.npsn + ' ' + u.kode_lokasi).toLowerCase().includes(q.toLowerCase()));
    return `<div class="stack">
      <div class="tools" data-tour="akn-act">
        ${act('edit-user', '+ Tambah 1 Akun', '', '')}
        ${act('bulk-pagu', 'Import Pagu Excel (.xlsx)', '', 'ok')}
        ${act('bulk-npsn', 'Isi NPSN & Reset PW ke NPSN', '', 'alt')}
        ${act('bulk-users', 'Import Massal Lembaga', '', 'alt')}
        ${act('akun-refresh', 'Muat Ulang', '', 'alt')}
      </div>
      <div class="info-box"><b>Info 48 Lembaga Kec. Ambulu:</b> Seluruh akun resmi (40 SDN &amp; 8 SD Swasta) dapat login memakai <b>Nama Lembaga</b>, <b>Kode Lokasi</b>, atau <b>NPSN</b>. Gunakan tombol <b>Import Pagu Excel (.xlsx)</b> untuk menyinkronkan pagu BOS &amp; NPSN dari file Excel terbaru.</div>
      <div class="card stack" data-tour="akn-tbl">
        <h2>Daftar Akun Pengguna (${adminUsers.length})</h2>
        ${table(['No', 'Lembaga / Akun', 'NPSN', 'Pagu BOS', 'Role', 'Status', 'Aksi'],
          list.map((u, i) => `<tr>
            <td>${i + 1}</td>
            <td><b>${esc(u.nama_lembaga || u.nama)}</b> ${u.status_sekolah ? `<span class="tag">${esc(u.status_sekolah)}</span>` : ''}<br><small>Login: <code>${esc(u.username)}</code>${u.kode_lokasi ? ' • ' + esc(u.kode_lokasi) : ''}</small></td>
            <td>${u.npsn ? `<code>${esc(u.npsn)}</code>` : '<small class="mut">-</small>'}</td>
            <td class="num">${u.role === 'admin' ? '-' : (u.pagu_bos ? rp(u.pagu_bos) : '<small class="mut">Belum diisi</small>')}</td>
            <td><span class="tag ${u.role === 'admin' ? 'pri' : 'info'}">${u.role === 'admin' ? 'Admin Kec.' : 'Lembaga'}</span></td>
            <td>${u.aktif ? '<span class="tag ok">Aktif</span>' : '<span class="tag bad">Nonaktif</span>'} ${u.wajib_ganti_pw ? '<span class="tag mid">Wajib ganti</span>' : ''}</td>
            <td><div class="tools">${act('edit-user', 'Ubah / PW', u.id, 'sm alt')}${u.id !== me.id ? act('del-user', 'Hapus', u.id, 'sm del') : ''}</div></td>
          </tr>`), 'Belum ada akun.')}
      </div>
    </div>`;
  },

  dashboard() {
    const s = sekolah(), l1 = level1(), scored = l1.filter(i => num(i.skor) != null);
    const avg = scored.length ? scored.reduce((t, i) => t + (num(i.skor) || 0), 0) / scored.length : 0;
    const pagu = Number(s.pagu_bos || 0), tot = totalArkas();
    const profPct = Math.round(((WAJIB.length - belumDiisi().length) / WAJIB.length) * 100);
    const rkList = rkts(), nYa = rkList.filter(r => r.berbiaya === 'Ya').length;
    const nOk = rkList.filter(r => r.berbiaya === 'Ya' && sumArkasByRkt(r.id) > 0).length;
    const rings = [
      [D.rapor.length ? 100 : 0, 'Rapor Pendidikan'],
      [benahis().length ? 100 : 0, 'Tabel Benahi'],
      [D.rkjm.length ? 100 : 0, 'RKJM 4 Tahun'],
      [rkList.length ? 100 : 0, 'RKT (RKJP)'],
      [nYa ? (nOk / nYa) * 100 : (arkasRows().length ? 100 : 0), 'Sinkron ARKAS'],
      [profPct, 'Profil Sekolah']
    ];
    const monthly = BULAN.map((b, i) => ({ b, i, sum: arkasRows().filter(a => a.bulan === b).reduce((t, a) => t + Number(a.total || 0), 0) })).filter(x => x.sum > 0);
    const warn = perhatian();

    return `<div class="dash-grid">
      <div class="stack">
        <div class="hero-card" data-tour="dash-hero">
          <div>
            <h2>Halo, ${esc(s.nama || me.nama)}!</h2>
            <p>${!rapor() ? 'Belum ada data Rapor Pendidikan. Unggah file .xlsx Rapor PBD untuk memulai perencanaan otomatis.' : `Anda memiliki <b>${rkList.length} kegiatan RKT</b> (${rkList.filter(r => r.jenis === 'Rutin').length} rutin) dan <b>${warn.length} indikator</b> perlu perhatian.`}</p>
            <button type="button" class="hero-link" data-act="go" data-id="${!rapor() ? 'upload' : 'rkt'}">${!rapor() ? 'Upload Rapor sekarang →' : 'Tinjau RKT & Jadwal →'}</button>
          </div>
          ${heroDeskSvg('light')}
        </div>

        <div class="dash-mid" data-tour="dash-charts">
          <div class="panel">
            <div class="row"><h3>Capaian Indikator</h3><span class="tag pri">${rapor()?.tahun || 'Belum ada'}</span></div>
            <div class="perf-head">
              <div class="perf-big"><b>${scored.length ? fmt(Math.round(avg * 10) / 10) : '-'}</b><span>Rata-rata skor<br>indikator utama</span></div>
              ${act('go', 'Semua', 'analisis', 'pill')}
            </div>
            ${capsuleBars(scored)}
          </div>
          <div class="panel">
            <div class="row"><h3>Progres Dokumen</h3><span class="tag">${ta(tahunRKT())}</span></div>
            <div class="rings-grid">${rings.map(([p, l]) => donutRing(p, l)).join('')}</div>
          </div>
        </div>

        <div class="panel stack">
          <div class="row"><h3>Kegiatan RKT Prioritas</h3><button type="button" class="hero-link" data-act="go" data-id="rkt">Lihat semua →</button></div>
          ${rkList.length ? rkList.slice(0, 4).map((r, i) => {
            const sum = sumArkasByRkt(r.id);
            return `<div class="sub-card">
              <div class="sc-ico">${i + 1}</div>
              <div class="sc-body"><b>${esc(r.kegiatan)}</b><small>${esc(r.jenis || 'Benahi')} • ${esc(SNP_SHORT[r.snp] || 'SNP belum diatur')} • ${esc(jadwalText(r.jadwal_bulan) || r.waktu || '-')}</small></div>
              <span class="tag ${r.berbiaya !== 'Ya' ? '' : sum ? 'ok' : 'mid'}">${r.berbiaya !== 'Ya' ? 'Tanpa biaya' : sum ? rp(sum) : 'Belum dirinci'}</span>
            </div>`;
          }).join('') : `<p class="mut">Belum ada kegiatan RKT. Buka menu RKT untuk mengisi otomatis dari prioritas.</p>`}
        </div>
      </div>

      <div class="stack">
        <div class="panel" data-tour="dash-budget">
          <div class="row"><h3>Rencana Anggaran</h3><small>${pagu ? 'Sisa ' + rp(pagu - tot) : 'Pagu belum diisi'}</small></div>
          <div style="margin:6px 0 10px"><b style="font-size:22px;letter-spacing:-.02em">${rp(tot)}</b><br><small>${pagu ? `dari Pagu BOS ${rp(pagu)}` : 'Total anggaran ARKAS direncanakan'}</small></div>
          <div class="tl">
            ${monthly.length ? monthly.slice(0, 4).map((m, idx) => `<div class="tl-item ${idx === 0 ? 'active' : ''}">
              <div class="tl-ico">${icon('cal', 15)}</div>
              <div><b>${esc(m.b)}</b><small>${arkasRows().filter(a => a.bulan === m.b).length} item belanja</small></div>
              <div class="tl-val">${rp(m.sum)}</div>
            </div>`).join('') : `<div class="tl-item active"><div class="tl-ico">${icon('money', 15)}</div><div><b>Belum ada belanja ARKAS</b><small>Lengkapi rincian di menu ARKAS</small></div></div>`}
          </div>
        </div>

        <div class="panel stack">
          <div class="row"><h3>Verifikasi Kecamatan</h3>${statusBadge(verifLatest()?.status || 'Draft')}</div>
          ${verifLatest()?.catatan ? `<div class="log-item ${verifLatest().status === 'Perlu Revisi' ? 'rev' : verifLatest().status === 'Disetujui' ? 'ok' : ''}"><small>${esc(verifLatest().reviewer_nama)}</small><p style="font-size:12px">${esc(verifLatest().catatan)}</p></div>` : `<small>Belum ada catatan verifikasi dari Admin Kecamatan.</small>`}
          ${isAdmin() ? act('modal-verif', 'Verifikasi / Beri Catatan', '', '') : (['Draft', 'Perlu Revisi'].includes(verifLatest()?.status || 'Draft') ? act('ajukan-verif', 'Ajukan Verifikasi', '', 'ok') : '')}
        </div>
      </div>
    </div>`;
  },

  sekolah() {
    const kurang = belumDiisi();
    const f = ([k, l, t = 'text']) => `<div ${t === 'area' ? 'style="grid-column:1/-1"' : ''}><label for="s_${k}">${l}</label>${t === 'area' ? `<textarea id="s_${k}" name="${k}">${esc(pv(k))}</textarea>` : `<input id="s_${k}" name="${k}" type="${t}" value="${esc(pv(k))}" ${t === 'number' ? 'min="0"' : ''}>`}</div>`;
    const dana = [0, 1, 2, 3].map(i => { const x = dok().dana?.[i] || {}, th = tahunRKT() + i; return `<div><label for="df${i}">Fokus ${ta(th)}</label><input id="df${i}" name="dana_fokus${i}" value="${esc(x.fokus)}"></div><div><label for="dn${i}">Estimasi ${ta(th)} (Rp)</label><input id="dn${i}" name="dana_nilai${i}" type="number" min="0" value="${esc(x.nilai)}"></div>`; }).join('');
    return `<form class="stack" id="fSekolah">
      <div class="panel tools" data-tour="sek-logo"><div class="logobox">${logoImg() || '<small>Belum ada logo</small>'}</div><div><label for="fLogo">Logo sekolah (PNG, JPG, WEBP)</label><input type="file" id="fLogo" accept="image/png,image/jpeg,image/webp" style="max-width:280px;background:#fff">${sekolah().logo ? `<div style="margin-top:6px">${act('del-logo', 'Hapus logo', '', 'sm del')}</div>` : ''}</div></div>
      ${kurang.length ? `<div class="warn">Belum diisi untuk Dokumen PBD: ${kurang.map(k => esc(labelProfil(k).replace(/ \(.*/, ''))).join(', ')}.</div>` : ''}
      ${PROFIL.map(([g, list], gi) => `<div class="card stack" ${gi === 0 ? 'data-tour="sek-form"' : ''}><h2>${g}</h2><div class="g2">${list.map(f).join('')}${g.startsWith('Anggaran') ? dana : ''}</div></div>`).join('')}
      <div><button class="btn">Simpan Profil</button></div>
    </form>`;
  },

  upload() {
    return `<div class="stack">
      <div class="drop" id="drop" data-tour="up-drop"><h2>Unggah file Rapor Pendidikan (.xlsx)</h2><p class="mut">Indikator & rekomendasi disimpan sebagai JSON ringan di Google Drive (super cepat untuk 40+ sekolah bersamaan). File Excel asli diunggah di latar belakang.</p><br><input type="file" id="fRapor" accept=".xlsx" aria-label="File rapor" style="max-width:340px;background:#fff"></div>
      ${parsed ? `<div class="card stack"><div class="row"><div><h2>Pratinjau: ${esc(parsed.nama_file)}</h2><small>Tahun ${parsed.tahun} · ${parsed.ind.length} indikator · ${parsed.rek.length} rekomendasi · ${parsed.rek.filter(r => r.prioritas).length} prioritas</small></div>${act('import', 'Simpan ke Database', '', '')}</div>${table(['Prioritas', 'Skor', 'Akar masalah'], parsed.rek.filter(r => r.prioritas).map(r => `<tr><td>${esc(r.v[0])}</td><td>${esc(r.v[2])}</td><td>${esc(r.v[4])}</td></tr>`))}</div>` : ''}
      <div class="card stack" data-tour="up-list"><h2>Rapor tersimpan</h2>${table(['Tahun', 'File', 'Indikator', 'Template Excel', 'Aksi'], D.rapor.map(r => `<tr><td>${r.tahun}</td><td>${esc(r.nama_file)}</td><td>${D.indikator.filter(i => i.rapor_id === r.id).length}</td><td>${fileKeys.has(r.id) || r.drive_file_id ? '<span class="tag ok">Siap export</span>' : '<span class="tag mid">Belum ada</span>'}</td><td><div class="tools">${act('export-pbd', 'Export PBD', r.id, 'sm')}${act('attach-tpl', fileKeys.has(r.id) || r.drive_file_id ? 'Ganti template' : 'Pasang file', r.id, 'sm alt')}${act('del-rapor', 'Hapus', r.id, 'sm del')}</div></td></tr>`))}<input type="file" id="fTpl" accept=".xlsx" style="display:none"></div>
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
    return `<div class="card stack"><div class="tabs" data-tour="an-tabs">${tabs.map(([k, l]) => `<button class="tab ${filter === k ? 'on' : ''}" data-act="tab" data-id="${k}">${l}</button>`).join('')}</div>${body}</div>`;
  },

  benahi() {
    return `<div class="stack"><div class="tools" data-tour="ben-act">${act('gen-benahi', 'Isi otomatis dari prioritas', '', '')}${act('edit-benahi', '+ Tambah baris', '', 'alt')}</div>
      <div class="card stack" data-tour="ben-tbl"><h2>Identifikasi, Refleksi, dan Benahi ${ta(tahunRKT())}</h2>${table(['No', 'Identifikasi', 'Capaian', 'Skor', 'Refleksi (L2)', 'Program benahi', 'Kegiatan benahi', 'Tahun', ''], benahis().map((b, i) => `<tr><td>${i + 1}</td><td>${esc(b.identifikasi)}</td><td>${badge(b.capaian)}</td><td>${esc(b.skor)}</td><td>${esc(b.akar)}</td><td style="min-width:170px">${esc(b.program)}</td><td style="min-width:210px">${esc(b.kegiatan)}</td><td>${[...(b.th || '')].map((v, n) => v === '1' ? 'Th' + (n + 1) : '').filter(Boolean).join(', ')}</td><td>${edits('benahi', b.id)}</td></tr>`), 'Belum ada data benahi.')}</div></div>`;
  },

  rkjm() {
    const groups = [...new Set(D.rkjm.map(r => Number(r.awal)))].sort();
    return `<div class="stack"><div class="tools" data-tour="rkjm-act">${act('gen-rkjm', 'Buat dari prioritas', '', '')}${act('edit-rkjm', '+ Tambah program', '', 'alt')}</div>
      ${(groups.length ? groups : [tahunRKT()]).map((a, gi) => `<div class="card stack" ${gi === 0 ? 'data-tour="rkjm-tbl"' : ''}><h2>RKJM ${ta(a)} – ${ta(a + 3)}</h2>${table(['Indikator', 'Program', 'Awal', ta(a), ta(a + 1), ta(a + 2), ta(a + 3), ''], D.rkjm.filter(r => Number(r.awal) === a).map(r => `<tr><td>${esc(r.indikator)}</td><td style="min-width:220px">${esc(r.program)}</td><td>${fmt(r.baseline)}</td>${[1, 2, 3, 4].map(n => `<td>${fmt(r['target' + n])}</td>`).join('')}<td>${edits('rkjm', r.id)}</td></tr>`), 'Belum ada program RKJM.')}<small>Target otomatis (+3 poin/tahun) adalah proyeksi awal dan dapat disesuaikan.</small></div>`).join('')}</div>`;
  },

  rkt() {
    const all = rkts(), nBen = all.filter(r => (r.jenis || 'Benahi') === 'Benahi').length, nRut = all.filter(r => r.jenis === 'Rutin').length;
    const nYa = all.filter(r => r.berbiaya === 'Ya').length, nOk = all.filter(r => r.berbiaya === 'Ya' && sumArkasByRkt(r.id) > 0).length;
    const rows = all.filter(r => {
      const hitF = !filter || (filter === 'UNBUDGETED' ? (r.berbiaya === 'Ya' && sumArkasByRkt(r.id) === 0) : (r.jenis || 'Benahi') === filter);
      return hitF && (!snpFilter || r.snp === snpFilter);
    });
    return `<div class="stack">
      ${verifBannerHtml()}
      <div class="g4">
        <div class="stat hi"><small>Total Kegiatan RKT</small><b>${all.length}</b><small>${nBen} Benahi · ${nRut} Rutin</small></div>
        <div class="stat"><small>Sinkron ke ARKAS</small><b>${nOk}/${nYa}</b><small>Kegiatan berbiaya</small></div>
        <div class="stat"><small>Total Anggaran</small><b>${rp(totalArkas())}</b><small>Dari rincian ARKAS</small></div>
        <div class="stat"><small>Belum Dirinci</small><b>${nYa - nOk}</b><small>Perlu diisi di ARKAS</small></div>
      </div>
      <div class="tools" data-tour="rkt-act">${act('gen-rkt', 'Isi otomatis dari prioritas', '', '')}${act('add-rkt-benahi', '+ Kegiatan Benahi', '', 'alt')}${act('add-rkt-rutin', '+ Kegiatan Rutin', '', 'alt')}${D.rapor.length ? act('export-pbd', 'Export Rapor PBD (.xlsx)', '', 'alt') : ''}</div>
      <div class="card stack" data-tour="rkt-tbl">
        <div class="row">
          <div class="tabs">${[['', `Semua (${all.length})`], ['Benahi', `Benahi (${nBen})`], ['Rutin', `Rutin (${nRut})`], ['UNBUDGETED', `Belum dirinci (${nYa - nOk})`]].map(([k, l]) => `<button class="tab ${filter === k ? 'on' : ''}" data-act="tab" data-id="${k}">${l}</button>`).join('')}</div>
          <select id="fSnp" style="width:auto;min-width:190px" aria-label="Filter SNP"><option value="">Semua 8 SNP</option>${SNP_LIST.map(s => `<option value="${esc(s)}" ${snpFilter === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
        </div>
        ${table(['No', 'Jenis / SNP', 'Identifikasi & Akar', 'Kegiatan & Implementasi', 'Indikator Keberhasilan', 'Jadwal 12 Bulan', 'PIC', 'Anggaran', ''],
          rows.map((r, i) => {
            const s = sumArkasByRkt(r.id), mask = (r.jadwal_bulan && r.jadwal_bulan.length === 12) ? r.jadwal_bulan : guessJadwalMask(r.waktu);
            return `<tr><td>${i + 1}</td><td><span class="tag ${r.jenis === 'Rutin' ? 'info' : 'pri'}">${esc(r.jenis || 'Benahi')}</span><br><small><b>${esc(SNP_SHORT[r.snp] || '-')}</b></small></td><td style="min-width:140px"><b>${esc(r.identifikasi)}</b><br><small>${esc(r.akar)}</small></td><td style="min-width:200px"><b>${esc(r.kegiatan)}</b><br><small>${esc(r.implementasi)}</small></td><td style="min-width:150px">${esc(r.indikator_hasil || '-')}</td><td>${miniCalendar(mask)}</td><td><small>${esc(r.pic || '-')}</small></td><td>${r.berbiaya !== 'Ya' ? '<span class="tag">Tanpa biaya</span>' : s ? `<span class="tag ok">${rp(s)}</span>` : '<span class="tag mid">Belum dirinci</span>'}</td><td>${edits('rkt', r.id)}</td></tr>`;
          }), 'RKT kosong.')}
      </div>
    </div>`;
  },

  arkas() {
    const s = sekolah(), pagu = Number(s.pagu_bos || 0), all = arkasRows(), tot = totalArkas();
    const totModal = all.filter(a => a.jenis_belanja === 'Barang Modal').reduce((x, a) => x + Number(a.total || 0), 0);
    const totJasa = tot - totModal;
    const pct = pagu > 0 ? Math.min(999, Math.round((tot / pagu) * 1000) / 10) : 0;
    const sisa = pagu ? pagu - tot : 0;
    const rows = all.filter(a => {
      const hitF = !filter || (a.jenis_belanja || 'Barang Jasa') === filter;
      const r = rkts().find(x => x.id === a.rkt_id) || {};
      const hitQ = !q || `${r.kegiatan || ''} ${a.kegiatan_arkas || ''} ${a.uraian || ''} ${a.kode_rekening || ''} ${a.id_barang || ''}`.toLowerCase().includes(q.toLowerCase());
      return hitF && hitQ;
    });
    return `<div class="stack">
      <div class="g4" data-tour="ark-kpi">
        <div class="stat hi"><small>Pagu BOS Lembaga</small><b>${pagu ? rp(pagu) : 'Belum diisi'}</b><small>${s.npsn ? 'NPSN ' + esc(s.npsn) : 'Kec. Ambulu'}${s.status_sekolah ? ' · ' + esc(s.status_sekolah) : ''}</small></div>
        <div class="stat"><small>Direncanakan (${all.length} item)</small><b>${rp(tot)}</b><small>Jasa ${rp(totJasa)} · Modal ${rp(totModal)}</small></div>
        <div class="stat"><small>Sisa Pagu</small><b style="color:${pagu && sisa < 0 ? 'var(--bad)' : 'var(--ok)'}">${pagu ? rp(sisa) : '-'}</b><small>${pagu && sisa < 0 ? 'Melebihi pagu!' : 'Tersedia dianggarkan'}</small></div>
        <div class="stat"><small>Serapan Pagu</small><b>${pagu ? pct + '%' : '-'}</b><div class="pagu-bar"><div class="pagu-fill ${pagu && tot > pagu ? 'over' : ''}" style="width:${Math.min(100, Math.max(0, pct))}%"></div></div></div>
      </div>
      ${pagu && tot > pagu ? `<div class="warn">Total anggaran (${rp(tot)}) melebihi pagu BOS lembaga (${rp(pagu)}) sebesar ${rp(tot - pagu)}.</div>` : ''}
      ${!pagu ? `<div class="info-box">Pagu BOS lembaga belum terisi. Lengkapi di menu ${act('go', 'Sekolah', 'sekolah', 'sm alt')} atau hubungi Admin Kecamatan untuk sinkronisasi pagu.</div>` : ''}
      <div class="tools" data-tour="ark-act">${act('gen-arkas', 'Buat dari RKT', '', '')}${act('edit-arkas', '+ Tambah belanja', '', 'alt')}${D.rapor.length ? act('export-pbd', 'Export Rapor PBD (.xlsx)', '', 'alt') : ''}</div>
      <div class="card stack" data-tour="ark-tbl">
        <div class="row">
          <h2>Rancangan ARKAS ${tahunRKT()}</h2>
          <div class="tabs">${[['', `Semua (${all.length})`], ['Barang Jasa', `Barang Jasa (${all.filter(a => a.jenis_belanja !== 'Barang Modal').length})`], ['Barang Modal', `Barang Modal (${all.filter(a => a.jenis_belanja === 'Barang Modal').length})`]].map(([k, l]) => `<button class="tab ${filter === k ? 'on' : ''}" data-act="tab" data-id="${k}">${l}</button>`).join('')}</div>
        </div>
        ${table(['No', 'Kegiatan RKT & ARKAS', 'Uraian & Kode Barang', 'Bulan', 'Sumber', 'Jumlah', 'Harga', 'Total', ''], rows.map((a, n) => {
          const r = rkts().find(x => x.id === a.rkt_id) || {};
          return `<tr><td>${n + 1}</td><td style="min-width:170px"><b>${esc(a.kegiatan_arkas)}</b><br><small>${esc(r.kegiatan)}</small></td><td style="min-width:210px">${esc(a.uraian)}${a.kode_rekening || a.jenis_belanja ? `<br><small>${a.kode_rekening ? `<span class="code-pill">${esc(a.kode_rekening)}</span> ` : ''}<span class="tag ${a.jenis_belanja === 'Barang Modal' ? 'pri' : ''}">${esc(a.jenis_belanja || 'Barang Jasa')}</span></small>` : ''}</td><td>${esc(a.bulan)}</td><td><small>${esc(a.sumber_dana || 'BOS Reguler')}</small></td><td class="num">${fmt(a.jumlah)} ${esc(a.satuan)}</td><td class="num">${Number(a.harga) ? rp(a.harga) : '<span class="tag mid">Isi</span>'}</td><td class="num"><b>${rp(a.total)}</b></td><td>${edits('arkas', a.id)}</td></tr>`;
        }), 'Belum ada belanja.')}
      </div>
    </div>`;
  },

  laporan() {
    const s = sekolah(), tabs = [['analisis', 'Analisis'], ['rkjm', 'RKJM'], ['rkt', 'RKT'], ['arkas', 'ARKAS'], ['rekap', 'Rekap bulanan']];
    const data = reportData()[tabLap] || [];
    return `<div class="card stack"><div class="tabs" data-tour="lap-tabs">${tabs.map(([k, l]) => `<button class="tab ${tabLap === k ? 'on' : ''}" data-act="lap" data-id="${k}">${l}</button>`).join('')}</div>
      <div style="text-align:center"><h2>LAPORAN ${tabs.find(t => t[0] === tabLap)[1].toUpperCase()}</h2><p><b>${esc(s.nama)}</b> ${s.npsn ? '· NPSN ' + esc(s.npsn) : ''}</p><small>Rapor ${rapor()?.tahun || '-'} · Tahun ajaran ${ta(tahunRKT())} · Status ${esc(verifLatest()?.status || 'Draft')}</small></div>
      ${data.length ? table(Object.keys(data[0]), data.map(r => `<tr>${Object.values(r).map(v => `<td>${esc(typeof v === 'number' ? fmt(v) : v)}</td>`).join('')}</tr>`)) : '<p class="mut">Belum ada data.</p>'}
      ${['arkas', 'rekap'].includes(tabLap) ? `<p style="text-align:right"><b>Total: ${rp(totalArkas())}</b></p>` : ''}</div>`;
  },

  dokumen() {
    const kurang = belumDiisi(), cek = [['Benahi', benahis().length], ['RKJM', D.rkjm.length], ['RKT', rkts().length], ['ARKAS', arkasRows().length]].filter(x => !x[1]).map(x => x[0]);
    const list = activeSlideList();
    if (!selectedSlides.has(activeSlideId)) activeSlideId = list[0]?.id || 'cover';
    return `<div class="stack">
      ${verifBannerHtml()}
      ${kurang.length || cek.length ? `<div class="warn">${kurang.length ? `Profil belum lengkap (${kurang.length} isian). ${act('go', 'Lengkapi profil', 'sekolah')}` : ''}${cek.length ? `<p>Belum ada data: ${cek.join(', ')}.</p>` : ''}</div>` : ''}

      <div class="export-cards" data-tour="dok-cards">
        <div class="exp-card">
          <div class="exp-ico">PDF</div>
          <b>Laporan PDF A4</b>
          <p>Dokumen resmi siap cetak (Cover, Pengesahan, Verifikasi, BAB I–VI, Portrait + Landscape).</p>
          ${act('print', 'Cetak / Simpan PDF', '', 'sm alt')}
        </div>
        <div class="exp-card">
          <div class="exp-ico">DOC</div>
          <b>Laporan Word (.docx)</b>
          <p>Format Bookman Old Style yang bisa diedit ulang & langsung ditempel foto dokumentasi.</p>
          ${act('dl-docx', 'Download Word (.docx)', '', 'sm')}
        </div>
        <div class="exp-card featured">
          <div class="exp-ico">PPT</div>
          <b>Presentasi Morph (.pptx)</b>
          <p>Gaya Interlock Cobalt dengan transisi Morph otomatis, grafik interaktif & upload foto per slide.</p>
          ${act('toggle-studio', studioOpen ? 'Tutup Studio Slide' : 'Buka Studio Slide', '', 'sm')}
        </div>
        <div class="exp-card">
          <div class="exp-ico">XLS</div>
          <b>Excel Rapor PBD (.xlsx)</b>
          <p>Otomatis mengisi sheet RKJP & ARKAS pada file asli Rapor Pendidikan Anda.</p>
          ${D.rapor.length ? act('export-pbd', 'Export Rapor (.xlsx)', '', 'sm ok') : '<button type="button" class="btn sm alt" disabled>Upload Rapor dulu</button>'}
        </div>
      </div>

      ${studioOpen ? `<div class="studio-wrap" id="studioPanel" data-tour="dok-studio">
        <div class="row">
          <div>
            <h2>Studio Presentasi PBD — 6 Pilihan Template + Animasi Morph</h2>
            <small>Pilih gaya desain presentasi di bawah, centang slide, unggah foto per slide (tersimpan privat di browser), lalu tayang interaktif atau unduh <b>.pptx</b>.</small>
          </div>
          <div class="tools">
            ${act('deck-fs', '⛶ Tayang Interaktif', '', 'sm')}
            ${act('dl-pptx', `Download PowerPoint (${list.length} Slide)`, '', 'sm ok')}
          </div>
        </div>
        <div class="stack" style="gap:6px">
          <small><b>Pilih Desain Template (${PPT_TEMPLATES.length} Pilihan):</b></small>
          <div class="tpl-picker" id="tplPicker"></div>
        </div>
        <div class="studio-grid">
          <div class="stack" style="gap:8px">
            <div class="row">
              <small><b>Pilih Slide (${list.length}/${SLIDE_DEFS.length})</b></small>
              <div class="tools" style="gap:6px">
                <button type="button" class="hero-link" style="font-size:11px;color:var(--pri-dark);font-weight:700" data-act="sld-all">Semua</button>
                <small>•</small>
                <button type="button" class="hero-link" style="font-size:11px;color:var(--pri-dark);font-weight:700" data-act="sld-min">Ringkas</button>
              </div>
            </div>
            <div class="studio-list" id="studioList"></div>
          </div>
          <div class="stack" style="gap:10px">
            <div class="studio-stage"><div class="studio-frame" id="studioFrame"></div></div>
            <div class="row">
              ${act('sld-prev', '← Sebelumnya', '', 'sm alt')}
              <small id="studioCounter"><b>Slide 1 dari ${list.length}</b></small>
              ${act('sld-next', 'Berikutnya →', '', 'sm alt')}
            </div>
            <div class="studio-photo-bar" id="studioPhotoBar"></div>
          </div>
        </div>
        <input type="file" id="fSlidePhoto" accept="image/png,image/jpeg,image/webp" style="display:none">
      </div>` : ''}

      <div class="row">
        <h3>Pratinjau Dokumen Resmi A4</h3>
        <small id="info">Menyusun halaman...</small>
      </div>
      <div class="pbdwrap" data-tour="dok-a4"><div id="pbd" class="pbd"></div></div>
    </div>`;
  },

  cadangan() {
    return `<div class="stack" data-tour="cad-main">
      <div class="info-box"><b>Tersimpan aman di Google Sheets & Google Drive privat Anda.</b> Tidak ada data lembaga atau file Rapor yang disimpan di GitHub.</div>
      <div class="card stack"><h2>Unduh Cadangan Data Lembaga (.json)</h2><div>${act('backup', 'Unduh Cadangan', '', '')}</div></div>
      <div class="card stack"><h2>Import Data dari SIPBD Offline (.json)</h2><p class="mut">Unggah file <code>cadangan-sipbd-*.json</code> dari versi offline untuk memindahkan seluruh data ke online.</p><input type="file" id="fImportOffline" accept=".json"></div>
      <div class="card stack"><h2>Reset Data Perencanaan Lembaga</h2><div>${act('reset-lembaga', 'Reset Data Lembaga', '', 'del')}</div></div>
    </div>`;
  }
};

function reportData() {
  return {
    analisis: level1().map(i => ({ Kode: i.kode, Indikator: i.nama, Capaian: short(i.capaian), Skor: i.skor, 'Tahun lalu': i.skor_lalu, Perubahan: i.perubahan })),
    rkjm: D.rkjm.map(r => ({ Periode: `${r.awal}–${Number(r.awal) + 3}`, Indikator: r.indikator, Program: r.program, Awal: r.baseline ?? '', 'Th 1': r.target1 ?? '', 'Th 2': r.target2 ?? '', 'Th 3': r.target3 ?? '', 'Th 4': r.target4 ?? '' })),
    rkt: rkts().map((r, n) => ({ No: n + 1, Jenis: r.jenis || 'Benahi', SNP: SNP_SHORT[r.snp] || r.snp || '', Identifikasi: r.identifikasi, Kegiatan: r.kegiatan, Implementasi: r.implementasi, 'Indikator Keberhasilan': r.indikator_hasil || '', Jadwal: jadwalText(r.jadwal_bulan) || r.waktu || '', PIC: r.pic || '', Biaya: r.berbiaya, 'Anggaran (Rp)': sumArkasByRkt(r.id) })),
    arkas: arkasRows().map((a, n) => ({ No: n + 1, 'Kegiatan RKT': rkts().find(r => r.id === a.rkt_id)?.kegiatan || '', 'Kegiatan ARKAS': a.kegiatan_arkas, 'Kode Rekening': a.kode_rekening || '', 'ID Barang': a.id_barang || '', Jenis: a.jenis_belanja || 'Barang Jasa', Uraian: a.uraian, Bulan: a.bulan, 'Sumber Dana': a.sumber_dana || 'BOS Reguler', Jumlah: Number(a.jumlah), Satuan: a.satuan, 'Harga Satuan': Number(a.harga), Total: Number(a.total) })),
    rekap: BULAN.map(b => { const l = arkasRows().filter(a => a.bulan === b); return { Bulan: b, 'Jumlah belanja': l.length, 'Total (Rp)': l.reduce((s, a) => s + Number(a.total || 0), 0) }; })
  };
}

/* ===== MODALS & FORMS ===== */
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
    const jd = x.jenis || 'Benahi', mask = (x.jadwal_bulan && x.jadwal_bulan.length === 12) ? x.jadwal_bulan : guessJadwalMask(x.waktu);
    modal(x.id ? 'Ubah Kegiatan RKT' : `Tambah Kegiatan RKT (${jd})`, [
      ['jenis', 'Jenis Kegiatan', 'select', jd, ['Benahi', 'Rutin']],
      ['snp', 'Standar Nasional Pendidikan (8 SNP)', 'select', x.snp || SNP_LIST[2], SNP_LIST],
      ['identifikasi', 'Identifikasi / Kategori', 'select', x.identifikasi || (jd === 'Rutin' ? 'Kegiatan Rutin / Operasional' : ''), [...level1().map(i => i.kode + ' ' + i.nama), 'Kegiatan Rutin / Operasional']],
      ['akar', 'Akar Masalah / Kebutuhan', 'text', x.akar],
      ['kegiatan', 'Nama Kegiatan', 'area', x.kegiatan],
      ['implementasi', 'Penjelasan Implementasi Kegiatan', 'area', x.implementasi],
      ['indikator_hasil', 'Indikator Keberhasilan / Output', 'area', x.indikator_hasil],
      ['jadwal_bulan', 'Jadwal Pelaksanaan 12 Bulan (Jan–Des)', 'months', mask],
      ['sasaran', 'Sasaran', 'text', x.sasaran],
      ['pic', 'Penanggung Jawab (PIC)', 'text', x.pic],
      ['sumber_daya', 'Sumber Daya', 'text', x.sumber_daya],
      ['berbiaya', 'Membutuhkan Biaya?', 'select', x.berbiaya || 'Ya', ['Ya', 'Tidak']]
    ], v => save('rkt', [{ ...x, id: x.id || uid(), tahun: x.tahun || tahunRKT(), urut: x.urut ?? rkts().length, rekomendasi_id: x.rekomendasi_id || null, jenis: v.jenis, snp: v.snp, identifikasi: v.identifikasi, akar: v.akar, kegiatan: v.kegiatan, inspirasi: x.inspirasi || v.kegiatan, implementasi: v.implementasi, indikator_hasil: v.indikator_hasil, jadwal_bulan: v.jadwal_bulan, waktu: jadwalText(v.jadwal_bulan), sasaran: v.sasaran, pic: v.pic, sumber_daya: v.sumber_daya, berbiaya: v.berbiaya, kegiatan_arkas: x.kegiatan_arkas || '' }]));
  },
  arkas(x = {}) {
    const list = rkts().filter(r => r.berbiaya === 'Ya');
    if (!list.length) return toast('Belum ada kegiatan RKT yang berbiaya');
    const label = r => `${rkts().indexOf(r) + 1}. ${r.kegiatan}`, cur = list.find(r => r.id === x.rkt_id) || list[0];
    const opsi = r => arkasList(r.kegiatan_arkas).length ? arkasList(r.kegiatan_arkas) : [r.kegiatan];
    const refPanel = `<div class="ref-box">
      <div class="row">
        <b>Cari Referensi Kode Barang ARKAS</b>
        <span class="tag pri" id="refBadge">Memuat referensi...</span>
      </div>
      <div class="ref-filters">
        <input id="refSearch" type="search" placeholder="Ketik kata kunci: kertas, laptop, buku, internet, snack, narasumber...">
        <select id="refYr" aria-label="Tahun referensi">
          <option value="2027" selected>Tahun 2027</option>
          <option value="2026">Tahun 2026</option>
          <option value="">Semua Tahun</option>
        </select>
        <select id="refKind" aria-label="Jenis belanja">
          <option value="">Jasa &amp; Modal</option>
          <option value="Barang Jasa">Barang Jasa</option>
          <option value="Barang Modal">Barang Modal</option>
        </select>
        <select id="refCat" aria-label="Kategori pendidikan">
          <option value="">Semua Kategori Pendidikan</option>
        </select>
      </div>
      <div class="ref-list" id="refList"><div class="mut" style="padding:14px;text-align:center">Memuat katalog referensi pendidikan...</div></div>
      <div class="ref-foot">
        <label class="ref-chk"><input type="checkbox" id="refAllPemda"> Tampilkan semua barang Pemda (di luar kategori pendidikan)</label>
        <span class="mut" id="refPickedNote">${x.kode_rekening ? `Kode aktif: ${esc(x.kode_rekening)}` : 'Klik "Pilih" untuk mengisi uraian, satuan & harga otomatis'}</span>
      </div>
    </div>`;
    const subHtml = `<div class="info-box row"><span>Subtotal Rincian Belanja</span><b id="arkSubtotal" style="font-size:15px">${rp((Number(x.jumlah ?? 1) || 0) * (Number(x.harga ?? 0) || 0))}</b></div>`;

    modal(x.id ? 'Ubah Kegiatan / Belanja ARKAS' : 'Tambah Belanja ARKAS', [
      ['rkt', 'Kegiatan RKT', 'select', label(cur), list.map(label)],
      ['kegiatan_arkas', 'Kegiatan ARKAS', 'select', x.kegiatan_arkas || opsi(cur)[0], opsi(cur)],
      ['uraian', 'Uraian barang/jasa', 'text', x.uraian],
      ['jenis_belanja', 'Jenis belanja', 'select', x.jenis_belanja || 'Barang Jasa', ['Barang Jasa', 'Barang Modal']],
      ['kode_rekening', 'Kode rekening (otomatis)', 'text', x.kode_rekening || ''],
      ['id_barang', 'ID barang RKAS (otomatis)', 'text', x.id_barang || ''],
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
      return save('arkas', [{ id: x.id || uid(), rkt_id: r.id, kegiatan_arkas: v.kegiatan_arkas, uraian: v.uraian, bulan: v.bulan, jumlah: j, satuan: v.satuan, harga: h, total: Math.round(j * h * 100) / 100, sumber_dana: v.sumber_dana, kode_program: v.kode_program, program: v.program, kode_sub: v.kode_sub, sub_program: v.sub_program, kode_kegiatan: v.kode_kegiatan, id_barang: v.id_barang || '', kode_rekening: v.kode_rekening || '', jenis_belanja: v.jenis_belanja || 'Barang Jasa' }]);
    }, subHtml, 'wide', refPanel);

    const sel = $('#f_rkt');
    if (sel) sel.onchange = () => { const r = list.find(z => label(z) === sel.value) || cur; $('#f_kegiatan_arkas').innerHTML = opsi(r).map(o => `<option>${esc(o)}</option>`).join(''); };

    const updSub = () => {
      const j = Number($('#f_jumlah')?.value) || 0, h = Number($('#f_harga')?.value) || 0;
      const el = $('#arkSubtotal'); if (el) el.textContent = rp(Math.round(j * h * 100) / 100);
    };
    if ($('#f_jumlah')) $('#f_jumlah').oninput = updSub;
    if ($('#f_harga')) $('#f_harga').oninput = updSub;

    let curItems = [], shownItems = [];
    const renderRef = () => {
      const listEl = $('#refList'), badgeEl = $('#refBadge');
      if (!listEl || !badgeEl) return;
      const res = searchArkasRef(curItems, {
        query: $('#refSearch')?.value || '',
        yr: $('#refYr')?.value || '',
        kind: $('#refKind')?.value || '',
        cat: $('#refCat')?.value || '',
        limit: 80
      });
      shownItems = res.items;
      badgeEl.textContent = `${res.total.toLocaleString('id-ID')} item`;
      if (!shownItems.length) {
        listEl.innerHTML = `<div class="mut" style="padding:14px;text-align:center">Tidak ada barang yang cocok. Coba ubah kata kunci, tahun, atau centang "Tampilkan semua barang Pemda".</div>`;
        return;
      }
      listEl.innerHTML = shownItems.map((it, idx) => `<div class="ref-item">
        <div style="min-width:0;flex:1">
          <div style="font-weight:600;font-size:12px">${esc(it.nama)}</div>
          <div class="ref-meta">
            <span class="code-pill">${esc(it.rek || '-')}</span>
            <span>${esc(it.cat)}</span>
            <span>• ${esc(it.kind)} ${it.yr}</span>
          </div>
        </div>
        <div class="tools" style="flex-shrink:0">
          <div style="text-align:right"><b>${rp(it.harga)}</b><br><small>per ${esc(it.sat || '-')}</small></div>
          <button type="button" class="btn sm" data-pick-ref="${idx}">Pilih</button>
        </div>
      </div>`).join('') + (res.total > shownItems.length ? `<div class="mut" style="padding:8px;text-align:center">Menampilkan ${shownItems.length} dari ${res.total.toLocaleString('id-ID')} hasil. Ketik kata kunci lebih spesifik untuk menyaring.</div>` : '');
    };

    const loadRefSet = async includeAll => {
      const badgeEl = $('#refBadge');
      if (badgeEl) badgeEl.textContent = 'Memuat...';
      try {
        const data = await loadArkasRef(includeAll);
        curItems = data.items;
        const catSel = $('#refCat');
        if (catSel && catSel.options.length <= 1) {
          data.cats.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; catSel.appendChild(o); });
        }
        renderRef();
      } catch (err) {
        const listEl = $('#refList');
        if (listEl) listEl.innerHTML = `<div class="bad-box">Gagal memuat referensi barang: ${esc(err.message)}</div>`;
      }
    };

    loadRefSet(false);
    const refQ = $('#refSearch');
    if (refQ) refQ.oninput = renderRef;
    ['refYr', 'refKind', 'refCat'].forEach(id => {
      const el = $('#' + id);
      if (el) el.onchange = renderRef;
    });
    const chkAll = $('#refAllPemda');
    if (chkAll) chkAll.onchange = () => loadRefSet(chkAll.checked);

    const listEl = $('#refList');
    if (listEl) listEl.onclick = e => {
      const btn = e.target.closest('[data-pick-ref]');
      if (!btn) return;
      const it = shownItems[Number(btn.dataset.pickRef)];
      if (!it) return;
      if ($('#f_uraian')) $('#f_uraian').value = it.nama;
      if ($('#f_satuan')) $('#f_satuan').value = it.sat;
      if ($('#f_harga')) $('#f_harga').value = it.harga;
      if ($('#f_id_barang')) $('#f_id_barang').value = it.id;
      if ($('#f_kode_rekening')) $('#f_kode_rekening').value = it.rek;
      if ($('#f_jenis_belanja')) $('#f_jenis_belanja').value = it.kind;
      const note = $('#refPickedNote');
      if (note) note.textContent = `Terpilih: ${it.nama} (${it.rek})`;
      updSub();
    };
  }
};

function openVerifModal(lid, tahun, curStatus = 'Disetujui') {
  modal('Verifikasi RKT Lembaga', [
    ['status', 'Status Verifikasi', 'select', curStatus === 'Draft' ? 'Disetujui' : curStatus, STATUS_VERIF],
    ['catatan', 'Catatan / Arahan Admin Kecamatan', 'area', '']
  ], async v => {
    const res = await api('submit_verifikasi', { lembaga_id: lid, tahun, status: v.status, catatan: v.catatan });
    if (lid === activeLembagaId && res.item) { D.verifikasi_log.push(res.item); cacheSet('lem:' + lid, D); }
    if (page === 'monitoring') await loadMonitoring(true);
    toast('Status verifikasi: ' + v.status);
  });
}
function openGantiPwModal(forced = false) {
  loginModalPending = false;
  modal('Ganti Kode Akses / Password', [
    ['old_password', 'Password Lama', 'password', ''],
    ['new_password', 'Password Baru (min. 4 karakter)', 'password', '']
  ], async v => { await api('change_password', v); me.wajib_ganti_pw = false; toast('Password berhasil diperbarui'); },
  forced ? '<div class="warn" style="font-size:12px">Demi keamanan, mohon segera ganti kode akses awal Anda dengan password pribadi.</div>' : '');
}
function openUserModal(u = {}) {
  modal(u.id ? 'Ubah Akun / Reset Password' : 'Tambah Akun Baru', [
    ['username', 'Username / Kode Lokasi / NPSN', 'text', u.username || ''],
    ['role', 'Role', 'select', u.role || 'lembaga', ['lembaga', 'admin']],
    ['nama_lembaga', 'Nama Lembaga', 'text', u.nama_lembaga || u.nama || ''],
    ['npsn', 'NPSN', 'text', u.npsn || ''],
    ['password', u.id ? 'Password Baru (kosongkan jika tetap)' : 'Password Awal', 'text', ''],
    ['aktif', 'Status Akun', 'select', u.aktif === false ? 'Nonaktif' : 'Aktif', ['Aktif', 'Nonaktif']]
  ], async v => {
    await api('admin_save_user', { user: { id: u.id || '', username: v.username, role: v.role, nama_lembaga: v.nama_lembaga, nama: v.nama_lembaga, npsn: v.npsn, password: v.password, aktif: v.aktif === 'Aktif', force_change: !!v.password } });
    await loadAdminUsers();
    toast(u.id ? 'Akun diperbarui' : 'Akun dibuat');
  });
}
function openBulkNpsnModal() {
  modal('Isi NPSN Massal & Reset PW ke NPSN', [
    ['raw', 'Paste per baris: Nama Lembaga;NPSN (atau Kode Lokasi;NPSN — bisa copy dari Excel)', 'area', 'SDN CONTOH 01;20500001\nSDN CONTOH 02;20500002'],
    ['reset_password', 'Jadikan NPSN sebagai password awal (wajib ganti saat login)?', 'select', 'Ya', ['Ya', 'Tidak']]
  ], async v => {
    const items = String(v.raw || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const p = l.split(/[;\t,]/).map(x => x.trim());
      return { match: p[0], npsn: p[1] || '' };
    }).filter(x => x.match && x.npsn);
    if (!items.length) throw new Error('Daftar kosong atau format salah');
    const res = await api('admin_bulk_npsn', { items, reset_password: v.reset_password === 'Ya' });
    await loadAdminUsers();
    toast(`${res.updated} lembaga diperbarui${res.not_found ? ` (${res.not_found} tidak ditemukan)` : ''}.`);
  });
}
function openBulkUsersModal() {
  modal('Import Massal Akun Lembaga Tambahan', [
    ['raw', 'Format per baris: NPSN;Nama Sekolah;PasswordAwal', 'area', '20500099;SDN Tambahan 01;20500099']
  ], async v => {
    const items = String(v.raw || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const p = l.split(/[;\t,]/).map(x => x.trim());
      return { npsn: p[0], nama: p[1] || p[0], password: p[2] || p[0] };
    }).filter(x => x.npsn);
    if (!items.length) throw new Error('Daftar kosong');
    const res = await api('admin_bulk_users', { items });
    await loadAdminUsers();
    toast(`Ditambahkan ${res.added} akun (${res.skipped} dilewati).`);
  });
}
function openBulkPaguModal() {
  let parsedPagu = [];
  const top = `<div class="info-box stack" style="gap:8px">
    <b>Unggah file Excel Pagu Anggaran (.xlsx)</b>
    <small>Mendukung format kolom: <code>NPSN</code>, <code>Nama Sekolah</code>, <code>Pagu</code>, <code>Status</code> (seperti <code>new pagu anggaran.xlsx</code>).</small>
    <input type="file" id="fBulkPagu" accept=".xlsx,.xls" style="background:#fff">
    <div id="paguPreview" class="mut">Belum ada file dipilih.</div>
  </div>`;
  modal('Import & Update Pagu BOS Lembaga', [
    ['create_missing', 'Tambahkan sekolah & akun baru jika NPSN/nama belum ada di database?', 'select', 'Ya', ['Ya', 'Tidak']]
  ], async v => {
    if (!parsedPagu.length) throw new Error('Pilih file Excel Pagu terlebih dahulu.');
    const res = await api('admin_bulk_pagu', { items: parsedPagu, create_missing: v.create_missing === 'Ya' });
    if (page === 'monitoring') await loadMonitoring(true);
    else await loadAdminUsers();
    toast(`Pagu diperbarui: ${res.updated} lembaga${res.added ? `, ditambah ${res.added} lembaga baru` : ''}${res.not_found ? ` (${res.not_found} tidak cocok)` : ''}.`);
  }, '', 'wide', top);

  const inp = $('#fBulkPagu');
  if (inp) inp.onchange = async () => {
    const f = inp.files?.[0];
    if (!f) return;
    try {
      const X = window.XLSX, wb = X.read(await f.arrayBuffer(), { type: 'array' });
      const rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
      const hIdx = rows.findIndex(r => r.some(c => /npsn/i.test(String(c))) && r.some(c => /pagu/i.test(String(c))));
      if (hIdx < 0) throw new Error('Kolom "NPSN" dan "Pagu" tidak ditemukan di sheet pertama.');
      const head = rows[hIdx].map(c => String(c || '').trim().toLowerCase());
      const iNpsn = head.findIndex(h => h.includes('npsn'));
      const iNama = head.findIndex(h => h.includes('nama') || h.includes('sekolah'));
      const iPagu = head.findIndex(h => h.includes('pagu'));
      const iStat = head.findIndex(h => h.includes('status'));
      parsedPagu = rows.slice(hIdx + 1).map(r => ({
        npsn: String(r[iNpsn] ?? '').trim(),
        nama: iNama >= 0 ? String(r[iNama] ?? '').replace(/UNIT PELAKSANA TEKNIS DAERAH \(UPTD\) SATUAN PENDIDIKAN\s*/gi, '').trim() : '',
        pagu: Number(String(r[iPagu] ?? '0').replace(/[^\d.-]/g, '')) || 0,
        status_sekolah: iStat >= 0 ? String(r[iStat] ?? '').trim() : ''
      })).filter(x => (x.npsn || x.nama) && x.pagu > 0);
      if (!parsedPagu.length) throw new Error('Tidak ada baris data pagu yang valid.');
      const prev = $('#paguPreview');
      if (prev) prev.innerHTML = `<b>Terbaca ${parsedPagu.length} lembaga</b> (contoh: ${esc(parsedPagu[0].nama || parsedPagu[0].npsn)} — ${rp(parsedPagu[0].pagu)}). Klik <b>Simpan</b> untuk memperbarui database.`;
    } catch (err) {
      parsedPagu = [];
      const prev = $('#paguPreview');
      if (prev) prev.innerHTML = `<span style="color:var(--bad)">${esc(err.message)}</span>`;
    }
  };
}

/* ===== PRINT & EXCEL RINGKASAN ===== */
async function printPage() {
  const s = sekolah(), d = reportData(), rows = d[tabLap] || d.rkt;
  const tabel = list => list.length ? table(Object.keys(list[0]).map(esc), list.map(r => `<tr>${Object.values(r).map(v => `<td>${esc(typeof v === 'number' ? fmt(v) : v)}</td>`).join('')}</tr>`)) : '<p>Belum ada data.</p>';
  $('.pd')?.remove();
  root.insertAdjacentHTML('beforeend', `<div class="pd"><div class="kop"><div class="side-logo">${logoImg()}</div><div><h2>${esc(s.nama)}</h2><p>${s.npsn ? 'NPSN ' + esc(s.npsn) + ' · ' : ''}${esc(s.alamat)}</p></div><div class="side-logo"></div></div><div style="text-align:center"><h2>LAPORAN ${esc(page.toUpperCase())} ${ta(tahunRKT())}</h2></div>${tabel(rows)}</div>`);
  window.print();
}
function exportRingkasExcel() {
  const X = window.XLSX, wb = X.utils.book_new(), d = reportData(), s = sekolah();
  Object.entries(d).forEach(([k, rows]) => {
    const head = Object.keys(rows[0] || {});
    const ws = X.utils.aoa_to_sheet([[s.nama], [s.npsn ? 'NPSN ' + s.npsn : ''], [], ...(head.length ? [head, ...rows.map(r => head.map(h => r[h] ?? ''))] : [['Belum ada data']])]);
    X.utils.book_append_sheet(wb, ws, k.toUpperCase());
  });
  X.writeFile(wb, `SIPBD_${(s.npsn || s.nama || 'sekolah').replace(/\W+/g, '_')}_${tahunRKT()}.xlsx`);
}
function exportMonitoringExcel() {
  const X = window.XLSX, wb = X.utils.book_new();
  const head = ['NPSN', 'Kode Lokasi', 'Nama Lembaga', 'Kepala Sekolah', 'Tahun Rapor', 'Literasi', 'Numerasi', 'Karakter', 'Total RKT', 'Benahi', 'Rutin', 'Anggaran ARKAS', 'Pagu BOS', 'Status', 'Catatan'];
  const ws = X.utils.aoa_to_sheet([
    [`REKAP MONITORING PBD KECAMATAN AMBULU — ${ta(monYear)}`], [], head,
    ...monitoringRows.map(r => [r.npsn, r.kode_lokasi, r.nama, r.kepala, r.rapor_tahun, r.literasi, r.numerasi, r.karakter, r.jml_rkt, r.jml_benahi, r.jml_rutin, r.total_arkas, r.pagu_bos, r.status, r.catatan])
  ]);
  ws['!cols'] = head.map(h => ({ wch: /Nama|Kepala|Catatan/.test(h) ? 28 : 15 }));
  X.utils.book_append_sheet(wb, ws, 'Monitoring Ambulu');
  X.writeFile(wb, `Monitoring_SIPBD_Ambulu_${monYear}.xlsx`);
}

/* ===== DOKUMEN PBD, WORD, POWERPOINT MORPH & MODE TAYANG ===== */
function docCtx() {
  return {
    sekolah: sekolah(), dok: dok(), rapor: rapor(), tahunRKT: tahunRKT(),
    inds: inds(), level1: level1(), benahis: benahis(),
    rkjmRows: D.rkjm.filter(r => Number(r.awal) === tahunRKT()),
    rkts: rkts(), arkasRows: arkasRows(), verifLatest: verifLatest(), verifLogs: verifLogs()
  };
}
function triggerDownload(bytes, filename, mime) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes], { type: mime }));
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
async function downloadDocx() {
  const sNama = (sekolah().nama || 'Sekolah').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '');
  const bytes = await buildDocx(docCtx());
  triggerDownload(bytes, `Laporan_PBD_${sNama}_${ta(tahunRKT()).replace('/', '-')}.docx`, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  toast('Laporan Word (.docx) siap diedit & ditempel foto berhasil diunduh!');
}
async function downloadPptx() {
  const list = activeSlideList().map(s => s.id);
  if (!list.length) return toast('Pilih minimal 1 slide terlebih dahulu.');
  const tpl = PPT_TEMPLATES.find(t => t.id === selectedTemplate) || PPT_TEMPLATES[0];
  const sNama = (sekolah().nama || 'Sekolah').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '');
  const bytes = await buildPptx(docCtx(), list, slidePhotos, selectedTemplate);
  triggerDownload(bytes, `Presentasi_PBD_${tpl.id}_${sNama}_${ta(tahunRKT()).replace('/', '-')}.pptx`, 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
  toast(`PowerPoint ${tpl.name} (${list.length} slide, Morph + Animasi) diunduh!`);
}
function updateStudioDom() {
  const tplEl = $('#tplPicker'), listEl = $('#studioList'), frameEl = $('#studioFrame'), ctrEl = $('#studioCounter'), pBar = $('#studioPhotoBar');
  if (!listEl || !frameEl) return;
  const tpl = PPT_TEMPLATES.find(t => t.id === selectedTemplate) || PPT_TEMPLATES[0];
  if (tplEl) {
    tplEl.innerHTML = PPT_TEMPLATES.map(t => `<button type="button" class="tpl-card ${t.id === tpl.id ? 'on' : ''}" data-act="tpl-pick" data-id="${t.id}" title="${esc(t.desc)}">
      <div class="tpl-dots">${t.swatch.map(c => `<i style="background:${c}"></i>`).join('')}</div>
      <b>${esc(t.name)}</b>
      <small>${esc(t.tag)}</small>
    </button>`).join('');
  }
  const stg = frameEl.parentElement;
  if (stg) stg.style.background = `linear-gradient(135deg,${tpl.swatch[0]},${tpl.swatch[1]})`;
  const list = activeSlideList();
  if (!selectedSlides.has(activeSlideId)) activeSlideId = list[0]?.id || 'cover';
  const idx = Math.max(0, list.findIndex(s => s.id === activeSlideId));

  listEl.innerHTML = SLIDE_DEFS.map(s => {
    const isSel = selectedSlides.has(s.id), isOn = s.id === activeSlideId;
    const hasPhoto = s.id === 'pilar_rkt'
      ? [0, 1, 2, 3].some(i => slidePhotos[`pilar_${i}`]) || !!slidePhotos.pilar_rkt
      : !!slidePhotos[s.id];
    return `<div class="studio-item ${isOn ? 'on' : ''}" data-act="sld-pick" data-id="${s.id}">
      <input type="checkbox" data-sld-chk="${s.id}" ${isSel ? 'checked' : ''} ${s.locked ? 'disabled' : ''}>
      <div style="flex:1;min-width:0"><b>${esc(s.title)}</b><small>${esc(s.sub)}</small></div>
      ${hasPhoto ? '<span class="tag pri">FOTO</span>' : ''}
    </div>`;
  }).join('');

  listEl.querySelectorAll('[data-sld-chk]').forEach(chk => {
    chk.onclick = e => {
      e.stopPropagation();
      const id = chk.dataset.sldChk;
      if (chk.checked) selectedSlides.add(id); else selectedSlides.delete(id);
      if (!selectedSlides.has(activeSlideId)) activeSlideId = activeSlideList()[0]?.id || 'cover';
      updateStudioDom();
      const dlBtn = root.querySelector('[data-act="dl-pptx"]');
      if (dlBtn) dlBtn.textContent = `Download PowerPoint (${activeSlideList().length} Slide)`;
    };
  });

  const ctx = docCtx();
  const dlBtn = root.querySelector('[data-act="dl-pptx"]');
  if (dlBtn) dlBtn.textContent = `Download PowerPoint (${list.length} Slide)`;
  frameEl.innerHTML = renderSlideHtml(activeSlideId, ctx, idx, list.length, slidePhotos, selectedTemplate);
  if (ctrEl) ctrEl.innerHTML = `<b>Slide ${idx + 1} dari ${list.length}</b>`;
  bindChartTips(frameEl);

  if (pBar) {
    if (activeSlideId === 'pilar_rkt') {
      pBar.innerHTML = `<small><b>Upload Foto Per Pilar (maks. 4 foto):</b></small><div class="studio-pilar-slots">${[0, 1, 2, 3].map(i => {
        const has = !!slidePhotos[`pilar_${i}`];
        return `<div class="slot-btn ${has ? 'has' : ''}" data-act="sld-up" data-id="pilar_${i}">${has ? `✓ Pilar ${i + 1} (Ganti)` : `+ Foto Pilar ${i + 1}`}${has ? ` <span data-act="sld-del-ph" data-id="pilar_${i}" style="color:#C62F34;font-weight:800">×</span>` : ''}</div>`;
      }).join('')}</div>`;
    } else if (['cover', 'profil_kpi', 'monev'].includes(activeSlideId)) {
      const has = !!slidePhotos[activeSlideId];
      pBar.innerHTML = `<div><b style="font-size:12px">Foto Slide Aktif</b><br><small>Otomatis dikompres & disematkan ke file PowerPoint (.pptx).</small></div>
        <div class="tools">${act('sld-up', has ? 'Ganti Foto' : '+ Upload Foto Slide', activeSlideId, 'sm')}${has ? act('sld-del-ph', 'Hapus Foto', activeSlideId, 'sm del') : ''}</div>`;
    } else {
      pBar.innerHTML = `<small>Slide ini menampilkan data otomatis dari aplikasi (tanpa slot foto). Gunakan slide Cover, Angka Kunci, 4 Pilar RKT, atau Monev untuk unggah foto.</small>`;
    }
  }
}
function ensureDeckTip() {
  let t = document.getElementById('deckTip');
  if (!t) { t = document.createElement('div'); t.id = 'deckTip'; document.body.appendChild(t); }
  return t;
}
function bindChartTips(scope) {
  const tip = ensureDeckTip();
  scope.querySelectorAll('[data-tip]').forEach(el => {
    el.onmousemove = e => {
      tip.textContent = el.dataset.tip;
      tip.style.left = Math.min(window.innerWidth - 290, e.clientX + 12) + 'px';
      tip.style.top = Math.max(12, e.clientY - 38) + 'px';
      tip.style.opacity = '1';
    };
    el.onmouseleave = () => { tip.style.opacity = '0'; };
  });
}
function renderDeckFs() {
  root.querySelector('.deck-fs')?.remove();
  if (!deckFsOpen) return;
  const list = activeSlideList();
  if (!list.length) { deckFsOpen = false; return; }
  if (!selectedSlides.has(activeSlideId)) activeSlideId = list[0].id;
  const idx = Math.max(0, list.findIndex(s => s.id === activeSlideId));
  const fsHtml = `<div class="deck-fs" id="deckFs">
    <div class="deck-fs-stage">${renderSlideHtml(activeSlideId, docCtx(), idx, list.length, slidePhotos, selectedTemplate)}</div>
    <div class="deck-fs-bar">
      <button type="button" data-act="sld-prev">← Sebelumnya</button>
      <span>Slide ${idx + 1} / ${list.length}</span>
      <button type="button" data-act="sld-next">Berikutnya →</button>
      <button type="button" data-act="deck-fs-close" style="background:#B83B44">✕ Tutup</button>
    </div>
  </div>`;
  root.insertAdjacentHTML('beforeend', fsHtml);
  bindChartTips($('#deckFs'));
}
function stepSlide(delta) {
  const list = activeSlideList(); if (!list.length) return;
  const idx = Math.max(0, list.findIndex(s => s.id === activeSlideId));
  activeSlideId = list[(idx + delta + list.length) % list.length].id;
  if (studioOpen && page === 'dokumen') updateStudioDom();
  if (deckFsOpen) renderDeckFs();
}
async function renderDokumen() {
  if (studioOpen) updateStudioDom();
  const el = $('#pbd'); if (!el) return;
  try { await document.fonts.ready; } catch {}
  el.style.zoom = 1;
  const n = paginate(el, susunDokumen(docCtx()));
  const lebar = el.parentElement.clientWidth - 28;
  el.style.zoom = Math.min(1, lebar / Math.max(...[...el.children].map(p => p.offsetWidth)));
  const info = $('#info'); if (info) info.textContent = `${n} halaman siap cetak`;
}
function cetakDokumen() {
  const el = $('#pbd'); if (!el?.children.length) return toast('Dokumen belum selesai disusun');
  document.getElementById('pdoc')?.remove();
  const box = document.createElement('div'); box.id = 'pdoc'; box.className = 'pbd'; box.innerHTML = el.innerHTML;
  document.body.appendChild(box); document.body.classList.add('printdoc');
  const oldTitle = document.title; document.title = `PBD_${sekolah().nama}_${ta(tahunRKT()).replace('/', '-')}`;
  window.addEventListener('afterprint', () => { box.remove(); document.body.classList.remove('printdoc'); document.title = oldTitle; }, { once: true });
  window.print();
}

/* ===== TUTORIAL PERTAMA KALI LOGIN DI SETIAP MENU (SPOTLIGHT) ===== */
const MENU_TOURS = {
  dashboard: [
    { sel: '[data-tour="dash-hero"]', title: 'Ringkasan Status Sekolah', desc: 'Kartu ini merangkum status data sekolah Anda beserta pintasan langkah berikutnya yang perlu dikerjakan.' },
    { sel: '[data-tour="dash-charts"]', title: 'Capaian Rapor & Progres Dokumen', desc: 'Pantau grafik skor indikator utama serta lingkaran progres kelengkapan dari Rapor Pendidikan hingga ARKAS.' },
    { sel: '[data-tour="dash-budget"]', title: 'Anggaran & Verifikasi Kecamatan', desc: 'Cek ringkasan alokasi belanja bulanan terhadap Pagu BOS dan status verifikasi RKT dari Admin Kecamatan.' }
  ],
  sekolah: [
    { sel: '[data-tour="sek-logo"]', title: 'Logo & Identitas Visual', desc: 'Unggah logo sekolah (PNG/JPG/WEBP) agar otomatis tampil di sidebar, sampul Dokumen PBD A4, Word, dan PowerPoint.' },
    { sel: '[data-tour="sek-form"]', title: 'Lengkapi Data Wajib Dokumen PBD', desc: 'Isi NPSN, Kepala Sekolah, NIP, Pengawas, Komite, Visi-Misi, dan Pagu BOS lalu klik tombol Simpan Profil di paling bawah.' }
  ],
  upload: [
    { sel: '[data-tour="up-drop"]', title: 'Unggah File Excel Rapor Pendidikan', desc: 'Pilih atau tarik file .xlsx Rapor Pendidikan resmi untuk diekstrak otomatis ke indikator & rekomendasi prioritas.' },
    { sel: '[data-tour="up-list"]', title: 'Rapor Tersimpan & Export PBD', desc: 'Klik Simpan ke Database setelah file terbaca. Data tersimpan privat di Google Drive Anda dan siap dipakai untuk Export RKJP & ARKAS.' }
  ],
  analisis: [
    { sel: '[data-tour="an-tabs"]', title: 'Lapisan Analisis Rapor', desc: 'Pindah antara Indikator Utama, Subindikator, Rekomendasi Keseluruhan, dan Prioritas untuk meninjau akar masalah.' },
    { sel: '[data-tour="top-search"]', title: 'Cari Indikator & Masukkan RKT', desc: 'Ketik kata kunci atau kode indikator di sini, lalu klik Tambah ke RKT atau Jadikan prioritas pada tabel.' }
  ],
  benahi: [
    { sel: '[data-tour="ben-act"]', title: 'Isi Tabel Benahi Otomatis', desc: 'Klik Isi otomatis dari prioritas untuk menarik seluruh rekomendasi prioritas Rapor Pendidikan ke rencana 4 tahun.' },
    { sel: '[data-tour="ben-tbl"]', title: 'Sesuaikan Tahun Pelaksanaan', desc: 'Periksa identifikasi, program, serta tahun pelaksanaan (Th1–Th4). Klik Ubah pada baris bila ingin menyesuaikan rincian.' }
  ],
  rkjm: [
    { sel: '[data-tour="rkjm-act"]', title: 'Buat Proyeksi RKJM 4 Tahun', desc: 'Klik Buat dari prioritas agar sistem menyusun program jangka menengah 4 tahun secara otomatis dari hasil Rapor.' },
    { sel: '[data-tour="rkjm-tbl"]', title: 'Tinjau Target Skor Tahunan', desc: 'Target kenaikan +3 poin/tahun adalah proyeksi awal; Anda dapat menyesuaikan setiap target lewat tombol Ubah.' }
  ],
  rkt: [
    { sel: '[data-tour="rkt-verif"]', title: 'Status & Pengajuan Verifikasi RKT', desc: 'Pantau status RKT Anda (Draft, Diajukan, Perlu Revisi, Disetujui). Klik Ajukan Verifikasi bila RKT sudah siap diperiksa kecamatan.' },
    { sel: '[data-tour="rkt-act"]', title: 'Isi Kegiatan Benahi & Rutin', desc: 'Gunakan Isi otomatis dari prioritas atau tambah manual kegiatan Benahi dan Rutin, maupun langsung Export Rapor PBD (.xlsx).' },
    { sel: '[data-tour="rkt-tbl"]', title: 'Filter 8 SNP & Jadwal 12 Bulan', desc: 'Saring kegiatan berdasarkan Benahi/Rutin/8 SNP, cek mini-kalender 12 bulan, serta status rincian anggarannya di ARKAS.' }
  ],
  arkas: [
    { sel: '[data-tour="ark-kpi"]', title: 'Pantau Pagu BOS & Sisa Anggaran', desc: 'Pastikan total belanja yang direncanakan tetap berada dalam batas Pagu BOS sekolah Anda.' },
    { sel: '[data-tour="ark-act"]', title: 'Tarik Kegiatan dari RKT Berbiaya', desc: 'Klik Buat dari RKT agar seluruh kegiatan RKT berbiaya otomatis dibuatkan baris ARKAS, lalu klik Ubah untuk mengisi harga & bulan.' }
  ],
  laporan: [
    { sel: '[data-tour="lap-tabs"]', title: 'Pilih Jenis Rekap Laporan', desc: 'Pilih tab Analisis, RKJM, RKT, ARKAS, atau Rekap Bulanan untuk melihat ringkasan tabel resmi sebelum dicetak.' },
    { sel: '[data-tour="page-actions"]', title: 'Cetak PDF atau Export Excel', desc: 'Gunakan tombol Cetak PDF dan Excel di kanan atas untuk mencetak atau mengunduh rekap yang sedang dibuka.' }
  ],
  dokumen: [
    { sel: '[data-tour="dok-cards"]', title: '4 Format Dokumen Siap Pakai', desc: 'Pilih Cetak PDF A4, Word (.docx) siap edit & tempel foto, Studio Presentasi (.pptx), atau Export Excel Rapor PBD (.xlsx).' },
    { sel: '[data-tour="dok-studio"]', title: 'Studio Presentasi 6 Template & Upload Foto', desc: 'Pilih salah satu dari 6 template desain unik, centang slide pilihan, unggah foto dokumentasi per slide, lalu klik Tayang Interaktif atau Download PowerPoint.' },
    { sel: '[data-tour="dok-a4"]', title: 'Pratinjau Dokumen Resmi A4', desc: 'Periksa susunan halaman Cover hingga BAB VI sebelum mencetak dokumen PDF resmi sekolah.' }
  ],
  cadangan: [
    { sel: '[data-tour="cad-main"]', title: 'Cadangan & Migrasi SIPBD Offline', desc: 'Unduh file cadangan JSON kapan saja, atau impor file cadangan-sipbd-*.json dari aplikasi offline untuk memindahkan seluruh data ke online.' }
  ],
  monitoring: [
    { sel: '[data-tour="mon-kpi"]', title: 'Ringkasan Progres Kecamatan', desc: 'Pantau total lembaga terdaftar, progres unggah Rapor Pendidikan, dan ajuan RKT yang menunggu verifikasi secara real-time.' },
    { sel: '[data-tour="mon-tbl"]', title: 'Filter, Rekap Excel & Verifikasi', desc: 'Filter berdasarkan status, unduh Rekap Excel sekecamatan, klik Buka untuk meninjau RKT lembaga, atau Verifikasi langsung.' }
  ],
  akun: [
    { sel: '[data-tour="akn-act"]', title: 'Kelola Whitelist & Reset NPSN Massal', desc: 'Tambahkan akun baru atau gunakan Isi NPSN & Reset PW ke NPSN untuk memperbarui NPSN dan kode akses awal banyak lembaga sekaligus.' },
    { sel: '[data-tour="akn-tbl"]', title: 'Daftar Akun Lembaga & Status Password', desc: 'Cari sekolah di kolom pencarian atas, lihat status Wajib ganti password awal, atau ubah password secara satuan.' }
  ]
};

let tourActive = null, tourAutoTimer = null, tourTickTimer = null;
const tourKey = () => 'sipbd_tour_v1:' + (me?.username || me?.id || 'guest');
function getTourPref() {
  try { return JSON.parse(localStorage.getItem(tourKey()) || '{}') || {}; } catch { return {}; }
}
function setTourPref(next) {
  try { localStorage.setItem(tourKey(), JSON.stringify(next)); } catch {}
}
const tourHasMenu = m => !!(MENU_TOURS[m]?.length);
const isTourDone = m => { const p = getTourPref(); return !!(p.skipAll || p.done?.[m]); };
function markTourDone(m) {
  const p = getTourPref(); p.done = { ...(p.done || {}), [m]: true }; setTourPref(p);
  root.querySelector('.help-btn')?.classList.toggle('unread', !isTourDone(page));
}
function skipAllTours() {
  const p = getTourPref(); p.skipAll = true; setTourPref(p);
  tourActive = null; $('#tourLayer')?.remove();
  root.querySelector('.help-btn')?.classList.remove('unread');
  toast('Panduan otomatis dimatikan. Klik tombol ? Panduan kapan saja untuk memutar ulang.');
}
function resolveTourSteps(m) {
  return (MENU_TOURS[m] || []).filter(s => !!root.querySelector(s.sel));
}
function positionTour() {
  if (!tourActive) return;
  const spot = $('#tourSpot'), card = $('#tourCard');
  if (!spot || !card) return;
  const steps = resolveTourSteps(tourActive.menu);
  const step = steps[tourActive.idx];
  const target = step && root.querySelector(step.sel);
  if (!target) { $('#tourLayer')?.remove(); tourActive = null; return; }

  const r = target.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, pad = 6;
  const sL = Math.max(4, r.left - pad), sT = Math.max(4, r.top - pad);
  const sR = Math.min(vw - 4, r.right + pad), sB = Math.min(vh - 4, r.bottom + pad);
  const sW = Math.max(44, sR - sL), sH = Math.max(36, sB - sT);
  Object.assign(spot.style, { left: sL + 'px', top: sT + 'px', width: sW + 'px', height: sH + 'px' });

  const cw = card.offsetWidth || 350, ch = card.offsetHeight || 190;
  let cT = sB + 12, cL = Math.min(Math.max(12, sL), Math.max(12, vw - cw - 12));
  if (cT + ch > vh - 12) {
    if (sT - ch - 12 >= 12) cT = sT - ch - 12;
    else { cT = Math.max(12, vh - ch - 14); cL = Math.max(12, vw - cw - 14); }
  }
  Object.assign(card.style, { left: cL + 'px', top: cT + 'px' });
}
function renderTourOverlay(scrollFirst = false) {
  $('#tourLayer')?.remove();
  clearTimeout(tourTickTimer);
  if (!tourActive || !me || deckFsOpen || $('.modal')) return;
  if (tourActive.menu !== page) { tourActive = null; return; }
  const steps = resolveTourSteps(tourActive.menu);
  if (!steps.length) { tourActive = null; return; }
  if (tourActive.idx >= steps.length) tourActive.idx = steps.length - 1;
  if (tourActive.idx < 0) tourActive.idx = 0;

  const step = steps[tourActive.idx];
  const target = root.querySelector(step.sel);
  if (!target) { tourActive = null; return; }
  if (scrollFirst) target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });

  const menuTitle = ([...MENU_ADMIN, ...MENU_LEMBAGA].find(m => m[0] === tourActive.menu)?.[1]) || 'Menu';
  const last = tourActive.idx >= steps.length - 1;
  root.insertAdjacentHTML('beforeend', `<div class="tour-layer" id="tourLayer" role="dialog" aria-modal="true" aria-label="Panduan ${esc(menuTitle)}">
    <div class="tour-backdrop" data-act="tour-close"></div>
    <div class="tour-spot" id="tourSpot"></div>
    <div class="tour-card" id="tourCard">
      <div class="tour-badge">Panduan ${esc(menuTitle)} <b>• ${tourActive.idx + 1}/${steps.length}</b></div>
      <h3>${esc(step.title)}</h3>
      <p>${esc(step.desc)}</p>
      <div class="tour-dots">${steps.map((_, i) => `<i class="${i === tourActive.idx ? 'on' : ''}"></i>`).join('')}</div>
      <div class="tour-foot">
        <button type="button" class="mut" style="font-size:11px;font-weight:700" data-act="tour-skip-all">Lewati Semua</button>
        <div class="tools" style="gap:6px">
          ${tourActive.idx > 0 ? act('tour-prev', '‹ Kembali', '', 'sm alt') : ''}
          ${last ? act('tour-done', 'Saya Paham ✓', '', 'sm ok') : act('tour-next', 'Lanjut →', '', 'sm')}
        </div>
      </div>
    </div>
  </div>`);
  positionTour();
  if (scrollFirst) tourTickTimer = setTimeout(() => { if (tourActive) positionTour(); }, 340);
}
function startMenuTour(m = page, force = false) {
  if (!me || deckFsOpen || $('.modal') || $('.busy')) return;
  const steps = resolveTourSteps(m);
  if (!steps.length) { if (force) toast('Panduan tidak tersedia di halaman ini.'); return; }
  tourActive = { menu: m, idx: 0 };
  renderTourOverlay(true);
}
function closeTour(markDone = true) {
  clearTimeout(tourTickTimer);
  const m = tourActive?.menu;
  tourActive = null;
  $('#tourLayer')?.remove();
  if (markDone && m) markTourDone(m);
}
function scheduleAutoTour() {
  clearTimeout(tourAutoTimer);
  if (!me || loginModalPending || me.wajib_ganti_pw || tourActive || deckFsOpen || $('.modal') || $('.busy')) return;
  if (!tourHasMenu(page) || isTourDone(page)) return;
  const targetPage = page;
  tourAutoTimer = setTimeout(() => {
    if (!me || loginModalPending || me.wajib_ganti_pw || tourActive || deckFsOpen || $('.modal') || $('.busy') || page !== targetPage) return;
    startMenuTour(targetPage, false);
  }, 260);
}

/* ===== LOGIN SCREEN (PALET HOLST + KONSEP C UPGRADED) ===== */
function renderLogin() {
  warmUp();
  root.innerHTML = `<div class="login"><div class="login-card">
    <div class="login-hero">
      <div>
        <h1>Kelola PBD & RKT Lebih Mudah</h1>
        <p>Perencanaan Berbasis Data terintegrasi untuk seluruh satuan pendidikan Kecamatan Ambulu — dari Rapor Pendidikan hingga export RKJP & ARKAS otomatis.</p>
      </div>
      ${heroDeskSvg('blue')}
    </div>
    <form class="login-form-wrap" id="fLogin">
      <div class="login-brand"><i>${icon('chart', 19)}</i><span>${esc(APP_NAME)}</span></div>
      <h2>Selamat Datang</h2>
      <p class="sub">Silakan masuk menggunakan akun lembaga atau admin</p>
      ${IS_PREVIEW ? `<div class="warn" style="margin-bottom:14px;font-size:11px"><b>Mode Preview (Data Fiktif):</b><br>Admin Kec.: <code>admin</code> / <code>admin</code> • Lembaga: <code>SDN Contoh 01</code> / <code>demo</code></div>` : ''}
      <div style="margin-bottom:12px">
        <label for="lUser">Nama Lembaga / Kode Lokasi / NPSN</label>
        <input id="lUser" name="username" placeholder="Masukkan Nama Lembaga / Kode Lokasi / NPSN" required autocomplete="username">
      </div>
      <div style="margin-bottom:8px">
        <label for="lPass">Kode Akses / Password</label>
        <div class="pw-wrap">
          <input id="lPass" name="password" type="password" placeholder="Masukkan kode akses" required autocomplete="current-password">
          <button type="button" class="pw-eye" id="togglePw" aria-label="Tampilkan password">${icon('eye', 17)}</button>
        </div>
      </div>
      <div style="text-align:right;margin-bottom:14px"><button type="button" class="mut" id="forgotBtn" style="font-size:11.5px;font-weight:600">Lupa kode akses?</button></div>
      <button class="login-btn">Masuk</button>
      <div class="login-div">Akses Resmi</div>
      <div class="login-pill">48 Lembaga Kec. Ambulu • Google Drive & Sheets</div>
    </form>
  </div></div>`;
  ['#lUser', '#lPass'].forEach(sel => {
    const el = $(sel);
    if (el) el.addEventListener('focus', () => warmUp(), { passive: true });
  });
  $('#togglePw').onclick = () => {
    const inp = $('#lPass'); const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    $('#togglePw').innerHTML = icon(show ? 'eyeoff' : 'eye', 17);
  };
  $('#forgotBtn').onclick = () => toast('Hubungi Admin Kecamatan Ambulu untuk mereset kode akses lembaga Anda.');
  let submitting = false;
  $('#fLogin').onsubmit = async e => {
    e.preventDefault();
    if (submitting) return;
    submitting = true;
    const btn = $('#fLogin button.login-btn');
    if (btn) btn.disabled = true;
    const v = Object.fromEntries(new FormData(e.target));
    const rawUser = String(v.username || '').trim();
    const isAdmGuess = /^(admin|kecamatan|pengawas|korwil)/i.test(rawUser);
    const ov = document.createElement('div');
    ov.className = 'lg-ov';
    ov.innerHTML = `<div class="lg-card" id="lgCard">
      <div class="lg-confetti" id="lgConfetti"></div>
      <div class="lg-ident"><i class="lg-ident-dot"></i><span id="lgIdent">${esc(rawUser || (isAdmGuess ? 'Admin Kecamatan' : 'Lembaga'))}</span></div>
      <div class="lg-stage" id="lgStage">${loginMascotSvg(false)}</div>
      <h3 class="lg-title" id="lgTitle">${isAdmGuess ? 'Lagi Nyiapin Panel Admin' : 'Lagi Nyiapin Meja Kerjamu'}<span class="lg-dots"><span>.</span><span>.</span><span>.</span></span></h3>
      <p class="lg-sub" id="lgSub">${isAdmGuess ? 'Pak Admin lagi ngumpulin rekap 48 lembaga!' : 'Pak Admin lagi nyedot data Rapor &amp; ARKAS nih!'}</p>
      <div class="lg-prog-wrap">
        <div class="lg-prog"><div class="lg-prog-fill" id="lgProg" style="width:22%"></div></div>
        <div class="lg-prog-meta"><span id="lgHint">Mengumpulkan data</span><b id="lgPct">22%</b></div>
      </div>
    </div>`;
    root.appendChild(ov);

    const cardEl = ov.querySelector('#lgCard');
    const stageEl = ov.querySelector('#lgStage');
    const confEl = ov.querySelector('#lgConfetti');
    const progEl = ov.querySelector('#lgProg');
    const pctEl = ov.querySelector('#lgPct');
    const hintEl = ov.querySelector('#lgHint');
    const subEl = ov.querySelector('#lgSub');
    const titleEl = ov.querySelector('#lgTitle');
    const identEl = ov.querySelector('#lgIdent');
    let pctVal = 22;
    const setProg = (p, hint) => {
      pctVal = Math.max(pctVal, p);
      if (progEl) progEl.style.width = pctVal + '%';
      if (pctEl) pctEl.textContent = pctVal + '%';
      if (hint && hintEl) hintEl.textContent = hint;
    };

    const trickle = setInterval(() => {
      if (pctVal < 91) setProg(pctVal + 4);
    }, 360);
    const wakeTip = setTimeout(() => {
      if (subEl && pctVal < 95) subEl.textContent = 'Sebentar lagi beres, server lagi ngebut!';
      if (hintEl && pctVal < 95) hintEl.textContent = 'Menyiapkan ruang kerja';
    }, 1500);

    try {
      const [res] = await Promise.all([
        api('login', v),
        new Promise(r => setTimeout(r, 450))
      ]);
      clearInterval(trickle);
      clearTimeout(wakeTip);
      me = res.user;
      const displayName = (res.data && res.data.sekolah && res.data.sekolah.nama) || me.nama || me.nama_lembaga || me.username || rawUser;
      if (identEl) identEl.textContent = displayName;
      setProg(92, 'Merapikan berkas');

      if (isAdmin()) {
        page = 'monitoring'; activeLembagaId = '';
        if (res.monitoring) { monitoringRows = res.monitoring; cacheSet('mon:all', monitoringRows); }
        else await loadMonitoring(true);
      } else {
        page = 'dashboard';
        if (res.data) { activeLembagaId = me.lembaga_id; applyLembagaData(res.data, me.lembaga_id); tahunRapor = null; }
        else await loadLembagaData(me.lembaga_id, true);
      }

      setProg(100, 'Siap!');
      if (cardEl) cardEl.classList.add('is-done');
      if (stageEl) stageEl.innerHTML = loginMascotSvg(true);
      if (titleEl) titleEl.textContent = isAdmin() ? 'Yeay! Panel Admin Siap!' : 'Yeay! Meja Kerja Siap!';
      if (subEl) subEl.textContent = isAdmin() ? 'Selamat bertugas hari ini ✨' : `Selamat datang, ${displayName} ✨`;
      if (confEl) {
        const colors = ['#5C6B66', '#C8A99D', '#F2E6D6', '#1E293B', '#8FA19A'];
        for (let i = 0; i < 16; i++) {
          const dot = document.createElement('span');
          dot.className = 'lg-conf';
          const ang = (Math.PI * 2 * i) / 16;
          const dist = 72 + (i % 3) * 22;
          dot.style.setProperty('--tx', Math.round(Math.cos(ang) * dist) + 'px');
          dot.style.setProperty('--ty', Math.round(Math.sin(ang) * dist - 18) + 'px');
          dot.style.background = colors[i % colors.length];
          dot.style.animationDelay = ((i % 4) * 0.03) + 's';
          confEl.appendChild(dot);
        }
      }

      await new Promise(r => setTimeout(r, 650));
      ov.remove();
      render();
      if (me.wajib_ganti_pw) { loginModalPending = true; setTimeout(() => openGantiPwModal(true), 140); }
    } catch (err) {
      clearInterval(trickle);
      clearTimeout(wakeTip);
      me = null;
      ov.remove();
      submitting = false;
      if (btn) btn.disabled = false;
      toast('Gagal: ' + (err && err.message ? err.message : err));
    }
  };
}

/* ===== SHELL UTAMA (SIDEBAR KACA EMERALD COLLAPSIBLE) ===== */
function render() {
  if (!me) return renderLogin();
  const showLembagaMenu = !isAdmin() || !!activeLembagaId;
  const allMenu = [...(isAdmin() ? MENU_ADMIN : []), ...(showLembagaMenu ? MENU_LEMBAGA : [])];
  if (!PAGES[page]) page = isAdmin() ? 'monitoring' : 'dashboard';
  const curMenu = allMenu.find(m => m[0] === page) || allMenu[0];
  const navBtn = ([k, l, i]) => `<button class="nav ${page === k ? 'on' : ''}" data-act="go" data-id="${k}" title="${esc(l)}"><span class="nav-ico">${icon(i, 16)}</span><span class="nav-lbl">${l}</span></button>`;
  const lembagaGroups = [
    ['Utama', MENU_LEMBAGA.slice(0, 2)],
    ['Data Rapor', MENU_LEMBAGA.slice(2, 4)],
    ['Perencanaan', MENU_LEMBAGA.slice(4, 8)],
    ['Output', MENU_LEMBAGA.slice(8, 11)]
  ];
  const bottom = isAdmin() && !activeLembagaId ? ['monitoring', 'akun'] : ['dashboard', 'analisis', 'rkt', 'arkas'];
  const y = root.scrollTop, same = render.last === page; render.last = page;

  root.innerHTML = `<div class="app-shell ${sideMini ? 'is-mini' : ''}">
    <aside class="side">
      <div class="side-head">
        <div class="brand-row">
          <div class="orb-logo">${logoImg() || icon('chart', 19)}</div>
          <div class="brand"><b>${esc(APP_NAME)}</b><small>${esc(APP_SUB)}</small></div>
        </div>
        <button type="button" class="tgl-btn" data-act="toggle-side" title="${sideMini ? 'Perbesar Sidebar' : 'Perkecil Sidebar'}" aria-label="Perkecil atau perbesar sidebar">${icon('chev', 15)}</button>
      </div>
      <div class="side-nav">
        ${isAdmin() ? `<div class="nav-sep">Admin Kec.</div>${MENU_ADMIN.map(navBtn).join('')}` : ''}
        ${showLembagaMenu ? lembagaGroups.map(([g, list]) => `<div class="nav-sep">${g}</div>${list.map(navBtn).join('')}`).join('') : ''}
      </div>
      <div class="side-foot">
        <button type="button" class="key-btn" title="Ganti Password" data-act="ganti-pw">${icon('key', 16)}</button>
        <button type="button" class="logout-btn" title="Keluar" data-act="logout">${icon('logout', 16)}<span>Keluar</span></button>
      </div>
    </aside>
    <main class="main">
      <div class="topbar">
        <div class="search-pill" data-tour="top-search">
          <input id="cari" type="search" placeholder="${page === 'monitoring' || page === 'akun' ? 'Cari lembaga, NPSN, atau kode lokasi...' : page === 'arkas' ? 'Cari kegiatan, uraian, atau kode rekening...' : 'Cari indikator atau kegiatan...'}" aria-label="Cari" value="${esc(q)}">
          <span class="s-ico">${icon('search', 16)}</span>
        </div>
        <div class="top-right">
          ${syncPillHtml()}
          ${showLembagaMenu && D.rapor.length && !['monitoring', 'akun'].includes(page) ? `<select id="pilihRapor" aria-label="Tahun rapor">${D.rapor.map(r => `<option value="${esc(r.id)}" ${r.id === rapor().id ? 'selected' : ''}>Rapor ${r.tahun}</option>`).join('')}</select>` : ''}
          ${showLembagaMenu && D.rapor.length && !['monitoring', 'akun', 'cadangan'].includes(page) ? `<button type="button" class="btn dark" title="Export Rapor PBD (RKJP & ARKAS)" data-act="export-pbd">${icon('dl', 16)}</button>` : ''}
          ${tourHasMenu(page) ? `<button type="button" class="help-btn ${isTourDone(page) ? '' : 'unread'}" data-act="tour-start" title="Putar panduan menu ini">${icon('help', 15)}<span>Panduan</span></button>` : ''}
          <button type="button" class="user-chip" data-act="ganti-pw" title="Klik untuk ganti password">
            <div class="avatar">${esc(initials(me.nama))}</div>
            <div style="text-align:left"><b>${esc(me.nama)}</b><small>${isAdmin() ? 'Admin Kecamatan' : 'Lembaga'}</small></div>
          </button>
        </div>
      </div>

      ${isAdmin() && activeLembagaId && !['monitoring', 'akun'].includes(page) ? `<div class="review-bar"><div><b>Meninjau: ${esc(sekolah().nama || me.nama)}</b><small> • Status ${esc(verifLatest()?.status || 'Draft')}</small></div><div class="tools">${act('modal-verif', 'Verifikasi / Catatan', '', 'sm ok')}${act('exit-review', 'Kembali ke Monitoring', '', 'sm alt')}</div></div>` : ''}

      ${page !== 'dashboard' && page !== 'monitoring' ? `<div class="page-head"><div><h1>${esc(curMenu[1])}</h1><small>${page === 'akun' ? 'Kelola akun resmi & NPSN lembaga Kecamatan Ambulu' : esc(sekolah().nama || 'Lengkapi profil di menu Sekolah')}</small></div><div class="tools" data-tour="page-actions">${showLembagaMenu && !['akun', 'cadangan'].includes(page) ? act('print', 'Cetak PDF', '', 'alt sm') + act('excel', 'Excel', '', 'alt sm') + (D.rapor.length ? act('export-pbd', 'Export Rapor PBD', '', 'sm') : '') : ''}</div></div>` : ''}

      ${PAGES[page]()}
    </main>
    </div>
    <nav class="bottom">${bottom.map(k => allMenu.find(m => m[0] === k)).filter(Boolean).map(([k, l, i]) => `<button class="${page === k ? 'on' : ''}" data-act="go" data-id="${k}">${icon(i, 16)}${l.split(' ')[0]}</button>`).join('')}<button class="${bottom.includes(page) ? '' : 'on'}" data-act="more">${icon('more', 16)}Lainnya</button></nav>`;

  root.scrollTop = same ? y : 0;
  const c = $('#cari'); if (c) c.oninput = e => {
    q = e.target.value;
    if (['analisis', 'arkas', 'monitoring', 'akun'].includes(page)) {
      const p = e.target.selectionStart; render();
      const n = $('#cari'); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch {} }
    }
  };
  const fsnp = $('#fSnp'); if (fsnp) fsnp.onchange = e => { snpFilter = e.target.value; render(); };
  const sel = $('#pilihRapor'); if (sel) sel.onchange = e => { tahunRapor = e.target.value; render(); };
  const fs = $('#fSekolah'); if (fs) fs.onsubmit = e => { e.preventDefault(); run(async () => { await save('sekolah', [{ ...sekolah(), ...collectSekolah(fs) }]); toast('Profil lembaga disimpan'); }); };
  const fl = $('#fLogo'); if (fl) fl.onchange = () => fl.files[0] && run(async () => {
    const dataUrl = await resizeLogo(fl.files[0]);
    const res = await api('upload_logo', { lembaga_id: activeLembagaId, data_url: dataUrl });
    D.sekolah[0].logo = res.logo ?? dataUrl; cacheSet('lem:' + activeLembagaId, D);
    toast('Logo disimpan');
  });
  if (page === 'dokumen') { renderDokumen(); if (!Object.keys(slidePhotos).length) loadSlidePhotos(); }
  const fsp = $('#fSlidePhoto'); if (fsp) fsp.onchange = () => {
    const f = fsp.files[0]; fsp.value = '';
    if (f) run(async () => {
      slidePhotos[pendingPhotoSlot] = await compressSlidePhoto(f);
      await persistSlidePhotos();
      updateStudioDom();
      toast('Foto slide disimpan & siap masuk PowerPoint!');
    }, false, 'Mengompres foto slide...');
  };
  const fr = $('#fRapor'); if (fr) {
    const take = f => f && run(async () => { parsed = null; parsed = await parseRapor(f); toast('File terbaca. Periksa lalu simpan.'); }, true, 'Membaca Excel...');
    fr.onchange = e => take(e.target.files[0]);
    const d = $('#drop'); if (d) { d.ondragover = e => e.preventDefault(); d.ondrop = e => { e.preventDefault(); take(e.dataTransfer.files[0]); }; }
  }
  const ft = $('#fTpl'); if (ft) ft.onchange = () => {
    const f = ft.files[0]; ft.value = '';
    if (f && attachTargetId) run(async () => {
      const buf = await f.arrayBuffer(), wb = window.XLSX.read(buf.slice(0));
      if (!wb.SheetNames.some(s => /RKJP/i.test(s)) || !wb.SheetNames.some(s => /ARKAS/i.test(s))) throw new Error('File Excel harus memuat sheet RKJP & ARKAS.');
      await idbPutFile(attachTargetId, buf, f.name);
      const res = await api('upload_rapor_file', { lembaga_id: activeLembagaId, rapor_id: attachTargetId, nama_file: f.name, base64: bufToBase64(buf) });
      const rap = D.rapor.find(r => r.id === attachTargetId); if (rap && res.drive_file_id) rap.drive_file_id = res.drive_file_id;
      cacheSet('lem:' + activeLembagaId, D); toast('Template Excel asli berhasil dipasang.');
    }, true, 'Mengunggah template...');
  };
  const fi = $('#fImportOffline'); if (fi) fi.onchange = () => fi.files[0] && run(async () => {
    const data = JSON.parse(await fi.files[0].text());
    if (!confirm('Seluruh data lembaga ini akan diganti dengan isi file SIPBD Offline. Lanjutkan?')) return;
    await api('import_offline_json', { lembaga_id: activeLembagaId, data });
    await loadLembagaData(activeLembagaId, false);
    page = 'dashboard'; toast('Data SIPBD Offline berhasil diimpor!');
  }, true, 'Mengimpor data...');
  if (tourActive && tourActive.menu === page) renderTourOverlay(false);
  else scheduleAutoTour();
}

let loggingOut = false;
async function runLogoutRocket() {
  if (loggingOut) return;
  loggingOut = true;
  closeTour(false);
  $('.modal')?.remove();
  try {
    if (syncQueue.length || syncInFlight) {
      setBusy(true, 'Menyimpan perubahan terakhir...');
      await flushSyncQueue();
      setBusy(false);
    }
    if (syncQueue.length && !confirm('Ada perubahan yang belum tersimpan ke server. Tetap keluar?')) {
      loggingOut = false;
      return;
    }

    const who = (isAdmin() ? me && me.nama : (sekolah && sekolah().nama) || (me && me.nama)) || 'Pengguna';
    const logoutReq = api('logout').catch(() => {});

    const ov = document.createElement('div');
    ov.className = 'rk-ov';
    ov.innerHTML = `<div class="rk-card" id="rkCard">
      <div class="rk-confetti" id="rkConfetti"></div>
      <div class="rk-badge"><i class="rk-badge-dot"></i><span>${esc(who)}</span></div>
      <div class="rk-stage" id="rkStage" title="Klik roket untuk Turbo Boost!">${logoutRocketSvg()}</div>
      <h2 class="rk-title" id="rkTitle">Sampai Jumpa Lagi!</h2>
      <p class="rk-sub" id="rkSub">Siap-siap meluncur keluar ruang kerja...</p>
      <button type="button" class="rk-tip" id="rkBoostBtn">Klik Roket / Tap untuk Turbo ⚡</button>
    </div>`;
    root.appendChild(ov);

    const stage = ov.querySelector('#rkStage');
    const tilt = ov.querySelector('#rkTilt');
    const confBox = ov.querySelector('#rkConfetti');
    const titleEl = ov.querySelector('#rkTitle');
    const subEl = ov.querySelector('#rkSub');
    const boostBtn = ov.querySelector('#rkBoostBtn');

    const burst = (count = 14) => {
      if (!confBox) return;
      const colors = ['#F2E6D6', '#C8A99D', '#5C6B66', '#FFFFFF', '#E8D9C5'];
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('span');
        dot.className = 'rk-conf';
        const ang = (Math.PI * 2 * i) / count;
        const dist = 80 + (i % 3) * 28;
        dot.style.setProperty('--tx', Math.round(Math.cos(ang) * dist) + 'px');
        dot.style.setProperty('--ty', Math.round(Math.sin(ang) * dist) + 'px');
        dot.style.background = colors[i % colors.length];
        dot.style.animationDelay = ((i % 3) * 0.02) + 's';
        confBox.appendChild(dot);
      }
    };

    ov.addEventListener('pointermove', ev => {
      if (!tilt || ov.classList.contains('is-launch')) return;
      const rect = ov.getBoundingClientRect();
      const nx = ((ev.clientX - rect.left) / (rect.width || 1) - 0.5) * 2;
      const ny = ((ev.clientY - rect.top) / (rect.height || 1) - 0.5) * 2;
      tilt.style.setProperty('--rx', (nx * 12).toFixed(1) + 'px');
      tilt.style.setProperty('--ry', (ny * 8).toFixed(1) + 'px');
      tilt.style.setProperty('--rt', (nx * 9).toFixed(1) + 'deg');
    }, { passive: true });

    let finishEarly;
    const earlyPromise = new Promise(r => { finishEarly = r; });
    const triggerTurbo = () => {
      ov.classList.add('is-turbo');
      burst(18);
      if (titleEl) titleEl.textContent = 'WUUUSH! Turbo Aktif! ⚡';
      if (subEl) subEl.textContent = 'Meluncur kilat ke halaman login...';
      if (boostBtn) boostBtn.textContent = 'Meluncur! 🚀';
      setTimeout(() => finishEarly && finishEarly(), 140);
    };
    if (stage) stage.addEventListener('click', triggerTurbo);
    if (boostBtn) boostBtn.addEventListener('click', triggerTurbo);

    const tRumble = setTimeout(() => {
      if (!ov.classList.contains('is-turbo')) {
        ov.classList.add('is-rumble');
        if (titleEl) titleEl.textContent = '3... 2... 1... Meluncur!';
        if (subEl) subEl.textContent = 'Menuju halaman login SIPBD Ambulu 🚀';
        burst(12);
      }
    }, 520);

    await Promise.race([
      Promise.all([
        Promise.race([logoutReq, new Promise(r => setTimeout(r, 1750))]),
        new Promise(r => setTimeout(r, 1280))
      ]),
      earlyPromise
    ]);
    clearTimeout(tRumble);

    ov.classList.remove('is-rumble', 'is-turbo');
    ov.classList.add('is-launch');
    burst(18);
    if (titleEl) titleEl.textContent = 'Wuuush! Sampai Jumpa!';
    await new Promise(r => setTimeout(r, 380));
    ov.classList.add('is-out');
    await new Promise(r => setTimeout(r, 200));

    setToken('');
    me = null;
    activeLembagaId = '';
    parsed = null;
    ov.remove();
    render();
  } finally {
    loggingOut = false;
  }
}

/* ===== EVENT KLIK ===== */
root.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === 'close') { $('.modal')?.remove(); scheduleAutoTour(); return; }
  if (a === 'tour-start') return startMenuTour(page, true);
  if (a === 'tour-next') { if (tourActive) { tourActive.idx++; renderTourOverlay(true); } return; }
  if (a === 'tour-prev') { if (tourActive) { tourActive.idx--; renderTourOverlay(true); } return; }
  if (a === 'tour-done' || a === 'tour-close') return closeTour(true);
  if (a === 'tour-skip-all') return skipAllTours();
  if (a === 'toggle-side') {
    sideMini = !sideMini;
    try { localStorage.setItem('sipbd_side_mini', sideMini ? '1' : '0'); } catch {}
    root.querySelector('.app-shell')?.classList.toggle('is-mini', sideMini);
    if (page === 'dokumen') setTimeout(renderDokumen, 320);
    if (tourActive) setTimeout(positionTour, 300);
    return;
  }
  if (a === 'go') {
    closeTour(false);
    $('.modal')?.remove(); page = id; filter = ''; q = ''; snpFilter = '';
    if (id === 'monitoring') return run(() => loadMonitoring(false), true, 'Memuat monitoring...');
    if (id === 'akun') return run(loadAdminUsers, true, 'Memuat akun...');
    return render();
  }
  if (a === 'more') {
    const all = [...(isAdmin() ? MENU_ADMIN : []), ...((!isAdmin() || activeLembagaId) ? MENU_LEMBAGA : [])];
    return root.insertAdjacentHTML('beforeend', `<div class="modal"><form class="stack"><h2>Menu lainnya</h2>${all.map(([k, l]) => act('go', l, k, 'alt')).join('')}${act('logout', 'Keluar', '', 'del')}${act('close', 'Tutup', '')}</form></div>`);
  }
  if (a === 'sync-retry') return flushSyncQueue();
  if (a === 'logout') return runLogoutRocket();
  if (a === 'ganti-pw') return openGantiPwModal(false);
  if (a === 'tab') { filter = id; return render(); }
  if (a === 'lap') { tabLap = id; return render(); }
  if (a === 'mon-tab') { monFilter = id; return render(); }
  if (a === 'mon-refresh') return run(() => loadMonitoring(true), true, 'Menyegarkan data...');
  if (a === 'mon-excel') return exportMonitoringExcel();
  if (a === 'akun-refresh') return run(loadAdminUsers, true, 'Memuat akun...');
  if (a === 'open-lembaga') return run(async () => { closeTour(false); await loadLembagaData(id, true); page = 'rkt'; }, true, 'Membuka data lembaga...');
  if (a === 'exit-review') return run(async () => { closeTour(false); activeLembagaId = ''; page = 'monitoring'; await loadMonitoring(false); });
  if (a === 'mon-verif') { const r = monitoringRows.find(x => x.id === id); return openVerifModal(id, monYear, r?.status || 'Disetujui'); }
  if (a === 'modal-verif') return openVerifModal(activeLembagaId, tahunRKT(), verifLatest()?.status || 'Disetujui');
  if (a === 'ajukan-verif') {
    if (!rkts().length) return toast('Isi RKT terlebih dahulu sebelum mengajukan verifikasi.');
    return modal('Ajukan Verifikasi RKT', [['catatan', 'Catatan pengantar (opsional)', 'area', '']], async v => {
      const res = await api('submit_verifikasi', { lembaga_id: activeLembagaId, tahun: tahunRKT(), status: 'Diajukan', catatan: v.catatan });
      if (res.item) { D.verifikasi_log.push(res.item); cacheSet('lem:' + activeLembagaId, D); }
      toast('RKT berhasil diajukan.');
    });
  }
  if (a === 'show-vlog') {
    return root.insertAdjacentHTML('beforeend', `<div class="modal"><form class="stack"><h2>Riwayat Verifikasi ${ta(tahunRKT())}</h2>${verifLogs().map(l => `<div class="log-item ${l.status === 'Perlu Revisi' ? 'rev' : l.status === 'Disetujui' ? 'ok' : ''}"><b>${esc(l.status)}</b> • <small>${esc(l.reviewer_nama)} — ${new Date(l.created_at).toLocaleString('id-ID')}</small><p>${esc(l.catatan || '-')}</p></div>`).join('')}<div class="row"><button type="button" class="btn" data-act="close">Tutup</button></div></form></div>`);
  }
  if (a === 'edit-user') return openUserModal(adminUsers.find(u => u.id === id) || {});
  if (a === 'bulk-pagu') return openBulkPaguModal();
  if (a === 'bulk-npsn') return openBulkNpsnModal();
  if (a === 'bulk-users') return openBulkUsersModal();
  if (a === 'del-user') return confirm('Hapus akun ini?') && run(async () => { await api('admin_delete_user', { user_id: id }); await loadAdminUsers(); toast('Akun dihapus'); });
  if (a === 'print') return page === 'dokumen' ? cetakDokumen() : printPage();
  if (a === 'dl-docx') return run(downloadDocx, false, 'Menyusun Word (.docx)...');
  if (a === 'dl-pptx') return run(downloadPptx, false, 'Menyusun PowerPoint Morph (.pptx)...');
  if (a === 'toggle-studio') { studioOpen = !studioOpen; return render(); }
  if (a === 'tpl-pick') {
    selectedTemplate = id;
    try { localStorage.setItem('sipbd_ppt_tpl', id); } catch {}
    updateStudioDom();
    const nm = (PPT_TEMPLATES.find(t => t.id === id) || {}).name || id;
    return toast('Template aktif: ' + nm);
  }
  if (a === 'sld-all') { selectedSlides = new Set(SLIDE_DEFS.map(s => s.id)); return updateStudioDom(); }
  if (a === 'sld-min') { selectedSlides = new Set(SLIDE_DEFS.filter(s => s.ringkas || s.locked).map(s => s.id)); return updateStudioDom(); }
  if (a === 'sld-pick') { activeSlideId = id; if (!selectedSlides.has(id)) selectedSlides.add(id); return updateStudioDom(); }
  if (a === 'sld-prev') return stepSlide(-1);
  if (a === 'sld-next') return stepSlide(1);
  if (a === 'sld-up') { pendingPhotoSlot = id || activeSlideId; return $('#fSlidePhoto')?.click(); }
  if (a === 'sld-del-ph') {
    e.stopPropagation();
    delete slidePhotos[id]; persistSlidePhotos();
    updateStudioDom(); return toast('Foto slide dihapus.');
  }
  if (a === 'deck-fs') { deckFsOpen = true; renderDeckFs(); try { $('#deckFs')?.requestFullscreen?.(); } catch {} return; }
  if (a === 'deck-fs-close') {
    deckFsOpen = false;
    try { if (document.fullscreenElement) document.exitFullscreen?.(); } catch {}
    document.getElementById('deckTip')?.style.setProperty('opacity', '0');
    return renderDeckFs();
  }
  if (a === 'excel') return exportRingkasExcel();
  if (a === 'export-pbd') return run(() => exportRaporPBD(id || undefined), false, 'Menyiapkan Excel Rapor PBD...');
  if (a === 'attach-tpl') { attachTargetId = id; return $('#fTpl')?.click(); }
  if (a === 'del-logo') return confirm('Hapus logo sekolah?') && run(async () => { await api('upload_logo', { lembaga_id: activeLembagaId, data_url: '' }); D.sekolah[0].logo = ''; cacheSet('lem:' + activeLembagaId, D); toast('Logo dihapus'); });
  if (a === 'backup') {
    const blob = new Blob([JSON.stringify({ app: 'sipbd', versi: 3, ...D })], { type: 'application/json' });
    const l = document.createElement('a'); l.href = URL.createObjectURL(blob);
    l.download = `cadangan-sipbd-${sekolah().npsn || 'lembaga'}-${new Date().toLocaleDateString('sv-SE')}.json`;
    document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 1000);
    return toast('Cadangan diunduh');
  }
  if (a === 'reset-lembaga') return confirm('Reset seluruh data perencanaan lembaga ini?') && run(async () => { await api('reset_lembaga', { lembaga_id: activeLembagaId }); await loadLembagaData(activeLembagaId, false); toast('Data lembaga direset'); });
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
      const built = buildImport(parsed);
      // 1 REQUEST CEPAT: simpan rapor + indikator + rekomendasi JSON ke Google Drive!
      const res = await api('save_rapor_bundle', {
        lembaga_id: activeLembagaId, rapor: built.rapor,
        indikator: built.indikator, rekomendasi: built.rekomendasi,
        replace_ids: lama.map(x => x.id)
      });
      const savedRap = res.rapor || built.rapor;
      const lamaSet = new Set(lama.map(x => x.id));
      D.rapor = D.rapor.filter(r => !lamaSet.has(r.id)).concat([savedRap]);
      D.indikator = D.indikator.filter(r => !lamaSet.has(r.rapor_id)).concat(built.indikator.map(i => ({ ...i, rapor_id: savedRap.id })));
      D.rekomendasi = D.rekomendasi.filter(r => !lamaSet.has(r.rapor_id)).concat(built.rekomendasi.map(x => ({ ...x, rapor_id: savedRap.id })));
      cacheSet('lem:' + activeLembagaId, D);

      // Simpan file Excel asli lokal + unggah ke Google Drive di LATAR BELAKANG (tidak memblokir operator!)
      const rawBuf = parsed.buf, fileName = parsed.nama_file, npsnFile = fileName.match(/[-_](\d{8})[-_]/)?.[1], nmSek = parsed.nama_sekolah;
      if (rawBuf) {
        await idbPutFile(savedRap.id, rawBuf, fileName);
        const lidNow = activeLembagaId;
        api('upload_rapor_file', { lembaga_id: lidNow, rapor_id: savedRap.id, nama_file: fileName, base64: bufToBase64(rawBuf) })
          .then(up => {
            if (up.drive_file_id) {
              const target = D.rapor.find(x => x.id === savedRap.id);
              if (target) { target.drive_file_id = up.drive_file_id; cacheSet('lem:' + lidNow, D); }
              toast('Backup template Excel asli selesai diunggah ke Google Drive.');
            }
          })
          .catch(err => console.warn('Upload latar belakang gagal (aman di cache lokal):', err));
      }
      const s = sekolah();
      if ((!s.nama && nmSek) || (!s.npsn && npsnFile)) await save('sekolah', [{ ...s, nama: s.nama || nmSek || '', npsn: s.npsn || npsnFile || '' }]);
      tahunRapor = savedRap.id; parsed = null; page = 'analisis';
      toast('Rapor disimpan! Mengunggah file Excel asli di latar belakang...');
    }, true, 'Menyimpan Rapor ke Drive JSON...');
  }
});

/* ===== KEYBOARD NAVIGASI SLIDESHOW & TUTORIAL ===== */
document.addEventListener('keydown', e => {
  if (tourActive) {
    if (e.key === 'Escape') { e.preventDefault(); return closeTour(true); }
    if (e.key === 'ArrowRight') {
      const steps = resolveTourSteps(tourActive.menu);
      if (tourActive.idx < steps.length - 1) { e.preventDefault(); tourActive.idx++; return renderTourOverlay(true); }
    }
    if (e.key === 'ArrowLeft' && tourActive.idx > 0) {
      e.preventDefault(); tourActive.idx--; return renderTourOverlay(true);
    }
  }
  if (!deckFsOpen) return;
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); stepSlide(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); stepSlide(-1); }
  else if (e.key === 'Escape') { deckFsOpen = false; document.getElementById('deckTip')?.style.setProperty('opacity', '0'); renderDeckFs(); }
});
window.addEventListener('resize', () => { if (tourActive) requestAnimationFrame(positionTour); });
root.addEventListener('scroll', () => { if (tourActive) requestAnimationFrame(positionTour); }, { passive: true });
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && deckFsOpen) { /* keep overlay open until user closes or presses Esc */ }
});

/* ===== MULAI ===== */
render();
idbRefreshKeys().catch(() => {});
if (getToken()) {
  (async () => {
    try {
      setBusy(true, 'Memuat sesi...');
      const res = await api('me', { with_data: true });
      me = res.user;
      if (isAdmin()) {
        page = 'monitoring';
        if (res.monitoring) { monitoringRows = res.monitoring; cacheSet('mon:all', monitoringRows); }
        else await loadMonitoring(false);
      } else {
        page = 'dashboard';
        if (res.data) { activeLembagaId = me.lembaga_id; applyLembagaData(res.data, me.lembaga_id); tahunRapor = null; }
        else await loadLembagaData(me.lembaga_id, true);
      }
      if (me.wajib_ganti_pw) { loginModalPending = true; setTimeout(() => openGantiPwModal(true), 140); }
    } catch { me = null; }
    finally { setBusy(false); render(); }
  })();
}
