// Pencarian & pemetaan referensi kode barang ARKAS (Barang Jasa & Modal 2026–2027)
let eduCache = null;
let otherCache = null;
let eduCats = [];

function unpack(mod, isEdu) {
  const { reks = [], sats = [], cats = [], items = [] } = mod.default || mod;
  if (isEdu) eduCats = cats;
  return items.map(r => ({
    id: r[0],
    rek: reks[r[1]] || '',
    nama: r[2],
    sat: sats[r[3]] || '',
    harga: Number(r[4]) || 0,
    kind: r[5] === 1 ? 'Barang Modal' : 'Barang Jasa',
    yr: r[6],
    cat: isEdu ? (cats[r[7]] || 'Lainnya') : 'Referensi Pemda Lainnya',
    isEdu,
    _hay: `${r[2]} ${reks[r[1]] || ''} ${r[0]}`.toLowerCase()
  }));
}

export async function loadArkasRef(includeAll = false) {
  if (!eduCache) {
    const mod = await import('./arkas-ref-edu.js');
    eduCache = unpack(mod, true);
  }
  if (includeAll && !otherCache) {
    const mod = await import('./arkas-ref-all.js');
    otherCache = unpack(mod, false);
  }
  return {
    cats: eduCats,
    items: includeAll && otherCache ? eduCache.concat(otherCache) : eduCache
  };
}

export function searchArkasRef(items, { query = '', yr = '2027', kind = '', cat = '', limit = 80 } = {}) {
  const tokens = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const out = [];
  let total = 0;

  for (let i = 0; i < items.length; i++) {
    const x = items[i];
    if (yr && String(x.yr) !== String(yr)) continue;
    if (kind && x.kind !== kind) continue;
    if (cat && x.cat !== cat) continue;
    if (tokens.length) {
      let ok = true;
      for (let t = 0; t < tokens.length; t++) {
        if (!x._hay.includes(tokens[t])) { ok = false; break; }
      }
      if (!ok) continue;
    }
    total++;
    if (out.length < limit) out.push(x);
  }
  return { total, items: out };
}
