'use strict';
/* publik.js — landing page. Tampil dari salinan tersimpan lebih dulu, lalu disegarkan diam-diam. */
const Publik = {
  data: bacaLokal('shk_publik', null), saring: '', galat: '', diminta: 0, edit: false, hidup: false,
  async segarkan(paksa) {
    if (this.edit || (!paksa && Date.now() - this.diminta < 30000)) return;
    this.diminta = Date.now();
    const r = await api('publik', {}, { diam: !!this.data });
    if (r.success) {
      const beda = JSON.stringify(r.data) !== JSON.stringify(this.data);
      this.data = r.data; this.galat = ''; simpanLokal('shk_publik', r.data);
      if (beda && !location.hash.startsWith('#/admin')) this.gambar();
    } else { this.galat = r.message; this.diminta = 0; if (!this.data && !location.hash.startsWith('#/admin')) this.gambar(); }
  },
  favorit: () => bacaLokal('shk_fav', []),
  perusahaan(id) { return (this.data.perusahaan || []).find(p => p.id === id); },
  pelat(p) { if (!p) return ''; const l = amanLogo(p.logo); return `<span class="pelat" title="${esc(p.nama)}">${l ? `<img src="${esc(l)}" alt="${esc(p.nama)}" loading="lazy" referrerpolicy="no-referrer">` : esc(p.nama)}</span>`; },
  kartu(a, bisaFav) {
    const fav = this.favorit().includes(a.id), luar = !/script\.google\.com/.test(a.url);
    return `<article class="kartu" style="--a:${amanWarna(a.warna)}">
      <div class="atas"><span class="ikon">${ik(a.ikon)}</span>${this.pelat(this.perusahaan(a.id_perusahaan))}
      ${bisaFav === false ? '' : `<button class="bintang" data-fav="${esc(a.id)}" aria-pressed="${fav}" aria-label="Favorit ${esc(a.nama)}">${ik('bintang')}</button>`}</div>
      <div class="divisi">${esc(a.divisi)}</div><h3>${esc(a.nama)}</h3><p>${esc(a.deskripsi)}</p>
      <div class="bawah"><span class="badge ${a.ai_aktif === 'ya' ? 'ok' : 'link'}">${a.ai_aktif === 'ya' ? 'Aktif' : 'Link saja'}</span>
      <a class="btn utama kecil" href="${esc(amanUrl(a.url))}" target="_blank" rel="noopener noreferrer">Buka ${luar ? ik('keluar') : ik('panah')}</a></div></article>`;
  },
  daftar() {
    const fav = this.favorit();
    const apps = this.data.aplikasi.filter(a => !this.saring || a.id_perusahaan === this.saring)
      .map((a, i) => [a, i]).sort((x, y) => fav.includes(y[0].id) - fav.includes(x[0].id) || x[1] - y[1]).map(x => x[0]);
    return apps.map(a => this.kartu(a)).join('') || '<div class="kosong">Belum ada aplikasi di pilihan ini.</div>';
  },
  gambar() {
    const d = this.data, el = $('#app'), y = window.scrollY;
    const nav = isi => `<header class="nav"><div class="wrap"><a class="merek" href="#/"><span class="pelat"><img src="assets/logo-shakta.png" alt="Shakta Group"></span><span class="nama-merek">Shakta Group</span></a>
      <nav class="menu">${isi}</nav>
      <div class="baris" style="flex-wrap:nowrap"><button class="btn cari" data-cari aria-label="Cari aplikasi">${ik('cari')}<span>Cari aplikasi…</span></button><a class="btn utama" href="#/admin">${ik('perisai')}Admin</a></div></div></header>`;
    if (!d) {
      el.innerHTML = nav('') + `<main class="wrap" style="padding-top:40px">${this.galat ? `<div class="kosong">${esc(this.galat)}<br><br><button class="btn utama" data-ulang>Coba lagi</button></div>` : '<div class="grid">' + '<div class="kerangka"></div>'.repeat(3) + '</div>'}</main>`;
      return;
    }
    const t = d.tampilan, c = { t, d, edit: this.edit };
    Warna.pasang(document.documentElement, t);
    const isi = blokLanding(t).filter(b => b.tampil !== 'tidak').map(b => BLOK[b.jenis].html(b, c)).join('');
    const menu = [['aplikasi', 'Aplikasi'], ['perusahaan', 'Perusahaan'], ['klien', 'Klien'], ['tentang', 'Tentang']].filter(m => isi.includes(`id="${m[0]}"`)).map(m => `<a href="#${m[0]}">${m[1]}</a>`).join('');
    el.innerHTML = nav(menu) + htmlPengumuman(t) + `<main>${isi}</main><footer><div class="wrap"><span>Shakta Group · Pusat Akses Sistem &amp; Aplikasi Operasional v3.0</span><span>© ${new Date().getFullYear()} Shakta Group</span></div></footer>`;
    Media.isi(el);
    if (this.edit) { $$('[data-edit]').forEach(e => { e.contentEditable = 'true'; }); window.scrollTo(0, y); }
    else this.hidupkan();
  },
  /* angka menghitung naik dan bagian muncul halus, sekali saja */
  hidupkan() {
    if (this.hidup || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.hidup = true;
    const amati = new IntersectionObserver(x => x.forEach(e => {
      if (!e.isIntersecting) return;
      amati.unobserve(e.target); e.target.classList.add('muncul');
      $$('[data-hitung]', e.target).forEach(b => {
        const n = +b.dataset.hitung, akhir = b.textContent; if (!(n > 3)) return;
        const t0 = performance.now(), jalan = s => { const p = Math.min(1, (s - t0) / 1100); b.textContent = p < 1 ? angkaId(Math.round(n * (1 - (1 - p) ** 3))) : akhir; if (p < 1) requestAnimationFrame(jalan); }; requestAnimationFrame(jalan);
      });
    }), { threshold: .12 });
    $$('main .blok:not(.hero):not(.strip)').forEach(b => amati.observe(b));
  },
  cepat() {
    if (!this.data || this.edit || $('#qcari')) return;
    const d = dialog({ judul: 'Cari aplikasi', isi: '<input id="qcari" placeholder="Ketik nama atau divisi…" autocomplete="off" aria-label="Cari aplikasi"><div class="hasil" style="margin-top:12px"></div>' });
    const q = $('#qcari', d.el), h = $('.hasil', d.el); let pilih = 0;
    const isi = () => {
      const k = q.value.toLowerCase(), r = this.data.aplikasi.filter(a => (a.nama + ' ' + a.divisi).toLowerCase().includes(k));
      pilih = Math.max(0, Math.min(pilih, r.length - 1));
      h.innerHTML = r.map((a, i) => `<a class="${i === pilih ? 'aktif' : ''}" href="${esc(amanUrl(a.url))}" target="_blank" rel="noopener noreferrer"><span class="ikon" style="--a:${amanWarna(a.warna)}">${ik(a.ikon)}</span><span><b>${esc(a.nama)}</b><br><span class="redup">${esc(a.divisi)}</span></span></a>`).join('') || '<div class="kosong">Tidak ditemukan.</div>';
    };
    q.oninput = () => { pilih = 0; isi(); };
    q.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pilih += e.key === 'ArrowDown' ? 1 : -1; isi(); }
      if (e.key === 'Enter') { const a = $('a.aktif', h); if (a) { a.click(); d.tutup(); } }
    };
    isi();
  },
  /* ---------- dipanggil Studio di dalam bingkai pratinjau ---------- */
  pratinjau(data, pilih, media) {
    this.edit = true; this.data = data; Media.mem = media; document.documentElement.classList.add('mode-edit');
    this.gambar(); this.tandai(pilih);
  },
  tandai(id, gulir) { $$('[data-blok]').forEach(b => b.classList.toggle('terpilih', b.dataset.blok === id)); if (gulir) { const b = $(`[data-blok="${id}"]`); if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
};
window.Publik = Publik; window.Media = Media;
document.addEventListener('click', e => {
  if (Publik.edit) {
    e.preventDefault(); e.stopPropagation();
    const b = e.target.closest('[data-blok]'); if (b) { Publik.tandai(b.dataset.blok); window.parent.Studio.pilihDari(b.dataset.blok); }
    return;
  }
  if (e.target.closest('[data-cari]')) return Publik.cepat();
  if (e.target.closest('[data-ulang]')) { Publik.galat = ''; Publik.gambar(); return Publik.segarkan(true); }
  const s = e.target.closest('[data-saring]');
  if (s) { Publik.saring = s.dataset.saring; $$('[data-saring]').forEach(b => b.setAttribute('aria-pressed', b === s)); $('#kisi').innerHTML = Publik.daftar(); return; }
  const g = e.target.closest('[data-besar]');
  if (g && $('img', g).src) { const d = dialog({ judul: ($('figcaption', g) || {}).textContent || 'Foto', lebar: true, isi: '<img class="foto-besar" alt="">' }); $('.foto-besar', d.el).src = $('img', g).src; return; }
  const f = e.target.closest('[data-fav]');
  if (f) { const id = f.dataset.fav, x = Publik.favorit(); simpanLokal('shk_fav', x.includes(id) ? x.filter(i => i !== id) : x.concat(id)); $('#kisi').innerHTML = Publik.daftar(); }
}, true);
document.addEventListener('input', e => { if (Publik.edit && e.target.dataset.edit) window.parent.Studio.ketik(e.target.dataset.edit, e.target.innerText.replace(/\n$/, '')); });
document.addEventListener('keydown', e => {
  if (Publik.edit) { if (e.key === 'Enter' && e.target.dataset.edit && !e.target.dataset.multi) e.preventDefault(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !location.hash.startsWith('#/admin')) { e.preventDefault(); Publik.cepat(); }
});
document.addEventListener('paste', e => { if (Publik.edit && e.target.closest('[data-edit]')) { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); } });
