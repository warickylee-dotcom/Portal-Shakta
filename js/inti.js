'use strict';
/* inti.js — ikon, alat bantu, klien API, dan dialog. */
const IKON = {
  dompet: 'M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15v5M3 5v14a2 2 0 0 0 2 2h15v-4M18 12a2 2 0 0 0 0 4h4v-4z',
  medali: 'M12 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 13l-1.5 9 5-3 5 3-1.5-9',
  arsip: 'M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8L10 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2zM8 13h8',
  kotak: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  orang: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 0 1 0 8',
  kalender: 'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM16 2v4M8 2v4M3 10h18',
  grafik: 'M3 3v18h18M7 15l4-5 4 3 5-7', toko: 'M3 9l1-5h16l1 5M4 9v11h16V9M9 20v-6h6v6M3 9h18',
  buku: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5', gedung: 'M4 22V3h11v19M15 9h5v13M2 22h20M8 7h3M8 11h3M8 15h3',
  cari: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3', bintang: 'M12 2.5l3 6 6.5 1-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.500 9.5 9 8.500z',
  keluar: 'M15 3h6v6M10 14 21 3M19 14v6H4V5h6', daun: 'M11 20A7 7 0 0 1 4 13C4 7 11 4 20 4c0 9-3 16-9 16zM4 21c3-6 7-9 11-11',
  perisai: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4', robot: 'M5 8h14v11H5zM12 8V4M9 13v1M15 13v1M2 13h3M19 13h3',
  cat: 'M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.500-2.500S14 16 16 16h2a3 3 0 0 0 3-3c0-6-4-10-9-10zM7.500 11h.01M10 7h.01M15 7h.01',
  alat: 'M14.700 6.300a4 4 0 0 0-5.400 5.400L3 18l3 3 6.300-6.300a4 4 0 0 0 5.400-5.400l-2.700 2.700-3-3z', daftar: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  panah: 'M7 17 17 7M8 7h9v9', rumah: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', tambah: 'M12 5v14M5 12h14', edit: 'M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z',
  hapus: 'M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6', salin: 'M9 9h12v12H9zM5 15H3V3h12v2', tutup: 'M18 6 6 18M6 6l12 12', naik: 'M12 19V5M5 12l7-7 7 7', turun: 'M12 5v14M5 12l7 7 7-7'
};
Object.assign(IKON, {
  megafon: 'M3 11v3l4 .5V20h3v-5l10 4V5L7 10.500zM20 10a2.500 2.500 0 0 1 0 5', lokasi: 'M12 22s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', telepon: 'M22 17v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3l2 5-2 2a14 14 0 0 0 6 6l2-2z',
  surat: 'M3 5h18v14H3zM3 7l9 6 9-6', jam: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', kecil: 'M4 4h16v16H4zM9 4v16M16 9l-3 3 3 3', hati: 'M12 20S3 14 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 14 12 20 12 20z', piala: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H3c0 3 1 5 4 5M17 6h4c0 3-1 5-4 5M12 15v4M8 21h8'
});
const IKON_PILIH = ['daun', 'medali', 'piala', 'orang', 'gedung', 'buku', 'grafik', 'perisai', 'hati', 'jam', 'lokasi', 'telepon', 'bintang', 'robot'];
const ik = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[n] || IKON.kotak}"/></svg>`;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const amanUrl = u => (/^https:\/\//i.test(u || '') ? u : '#');
const amanLogo = u => (/^(https:\/\/|assets\/|data:image\/(png|jpeg);base64,)/i.test(u || '') ? u : '');
const amanWarna = w => (/^#[0-9a-f]{6}$/i.test(w || '') ? w : '#E5C391');
const tgl = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB'; };
const simpanLokal = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const bacaLokal = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
/* Ukuran tampilan dikunci: tata letak laptop selalu selebar 1600 unit, seperti contoh Owner, berapa pun zoom browser. Ponsel dan tablet tidak terpengaruh. */
const KUNCI_LEBAR = 1600;
let Z = 1;
function kunciUkuran() {
  const w = window.innerWidth, sentuh = matchMedia('(hover: none) and (pointer: coarse)').matches;
  Z = w >= 1000 && !sentuh ? Math.min(2, Math.max(.72, w / KUNCI_LEBAR)) : 1;
  document.documentElement.style.zoom = Z === 1 ? '' : Z; document.documentElement.style.setProperty('--z', Z);
}
kunciUkuran(); window.addEventListener('resize', kunciUkuran);
const Sesi = {
  get token() { try { return sessionStorage.getItem('shk_token') || ''; } catch (e) { return this._t || ''; } },
  set token(v) { this._t = v; try { v ? sessionStorage.setItem('shk_token', v) : sessionStorage.removeItem('shk_token'); } catch (e) { } }
};
let sedang = 0;
/* Satu pintu ke server. POST text/plain supaya tidak memicu preflight CORS. Penulisan tidak pernah diulang otomatis. */
async function api(action, payload, o) {
  o = o || {};
  if (!/^https:\/\//.test((window.CONFIG || {}).GAS_URL || '')) return { success: false, message: 'Alamat server belum diisi di js/config.js.' };
  if (!o.diam && ++sedang) $('#muat').hidden = false;
  const batas = new AbortController(), jam = setTimeout(() => batas.abort(), o.lama ? 330000 : 60000);
  try {
    const r = await fetch(CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, payload: payload || {}, token: Sesi.token }), signal: batas.signal });
    const res = await r.json();
    if (res.code === 'SESI' && window.Admin) Admin.sesiHabis();
    return res;
  } catch (e) {
    return { success: false, message: e.name === 'AbortError' ? 'Server terlalu lama menjawab. Muat ulang untuk melihat hasilnya.' : 'Tidak bisa menghubungi server. Periksa internet dan alamat di js/config.js.' };
  } finally {
    clearTimeout(jam);
    if (!o.diam && --sedang <= 0) { sedang = 0; $('#muat').hidden = true; }
  }
}
/* Logo yang gagal dimuat diganti nama perusahaannya. */
document.addEventListener('error', e => {
  const g = e.target; if (g.tagName !== 'IMG') return;
  const p = g.closest('.pelat'); if (!p) return;
  if (p.title || !p.textContent.trim()) p.textContent = p.title || g.alt || '—'; else g.remove();
}, true);
function toast(pesan, jenis) {
  const t = document.createElement('div'); t.className = jenis === 'bad' || jenis === 'error' ? 'bad' : jenis === 'warn' ? 'warn' : ''; t.textContent = pesan;
  while ($('#toast').children.length > 2) $('#toast').firstChild.remove();
  $('#toast').appendChild(t); setTimeout(() => t.remove(), 4500);
}
function dialog({ judul, isi, kaki, lebar }) {
  const d = document.createElement('div'), asal = document.activeElement; d.className = 'tirai';
  d.innerHTML = `<div class="dialog ${lebar ? 'lebar' : ''}" role="dialog" aria-modal="true" aria-label="${esc(judul)}"><header><h3>${esc(judul)}</h3><button type="button" class="btn kecil bulat" data-x aria-label="Tutup">${ik('tutup')}</button></header><div data-isi>${isi}</div>${kaki ? `<div class="baris" style="justify-content:flex-end">${kaki}</div>` : ''}</div>`;
  $('#lapis').appendChild(d);
  const tutup = () => { d.remove(); if (asal && asal.focus) asal.focus(); };
  d.addEventListener('mousedown', e => { if (e.target === d) tutup(); });
  d.addEventListener('click', e => { if (e.target.closest('[data-x]')) tutup(); });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') tutup(); });
  const f = $('[data-isi] input, [data-isi] select', d) || $('[data-x]', d); f.focus();
  return { el: d, tutup };
}
function tanya(html, ya, bahaya) {
  return new Promise(ok => {
    const d = dialog({ judul: 'Konfirmasi', isi: `<p>${html}</p>`, kaki: `<button class="btn" data-t>Batal</button><button class="btn ${bahaya ? 'bahaya' : 'utama'}" data-y>${esc(ya || 'Ya')}</button>` });
    let jawab = false;
    $('[data-y]', d.el).onclick = () => { jawab = true; d.tutup(); };
    $('[data-t]', d.el).onclick = () => d.tutup();
    new MutationObserver((m, o) => { if (!d.el.isConnected) { o.disconnect(); ok(jawab); } }).observe($('#lapis'), { childList: true });
  });
}
