'use strict';
/* publik.js — landing page. Tampil dari salinan tersimpan lebih dulu, lalu disegarkan diam-diam. */
const Publik = {
  data: bacaLokal('shk_publik', null), saring: '', galat: '', diminta: 0,
  async segarkan(paksa) {
    if (!paksa && Date.now() - this.diminta < 30000) return;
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
    const d = this.data, el = $('#app');
    const nav = `<header class="nav"><div class="wrap"><a class="merek" href="#/"><span class="pelat"><img src="assets/logo-shakta.png" alt="Shakta Group"></span><span class="nama-merek">Shakta Group</span></a>
      <nav class="menu"><a href="#aplikasi">Aplikasi</a><a href="#perusahaan">Perusahaan</a><a href="#tentang">Tentang</a></nav>
      <div class="baris" style="flex-wrap:nowrap"><button class="btn cari" data-cari aria-label="Cari aplikasi">${ik('cari')}<span>Cari aplikasi…</span><kbd>Ctrl+K</kbd></button><a class="btn utama" href="#/admin">${ik('perisai')}Admin</a></div></div></header>`;
    if (!d) {
      el.innerHTML = nav + `<main class="wrap" style="padding-top:40px">${this.galat ? `<div class="kosong">${esc(this.galat)}<br><br><button class="btn utama" data-ulang>Coba lagi</button></div>` : '<div class="grid">' + '<div class="kerangka"></div>'.repeat(3) + '</div>'}</main>`;
      return;
    }
    const t = d.tampilan, per = d.perusahaan.filter(p => p.tampil === 'ya');
    document.documentElement.dataset.tema = t.tema;
    const filter = per;
    const chip = (id, n) => `<button class="btn" data-saring="${esc(id)}" aria-pressed="${this.saring === id}">${esc(n)}</button>`;
    const satu = per.map(p => `<span class="pelat">${amanLogo(p.logo) ? `<img src="${esc(amanLogo(p.logo))}" alt="" referrerpolicy="no-referrer">` : ''}${esc(p.nama)}</span>`).join('');
    const set = satu.repeat(Math.max(1, Math.ceil(6 / Math.max(1, per.length))));
    const orbit = d.aplikasi.slice(0, 3).map((a, i) => `<span class="lbl" style="${['right:-6px;top:8px', 'left:-20px;bottom:60px', 'right:0;bottom:36px'][i]};animation-delay:${i}s"><i style="background:${amanWarna(a.warna)}"></i>${esc(a.nama)}</span>`).join('');
    el.innerHTML = nav + (t.banner ? `<div class="banner">${esc(t.banner)}</div>` : '') +
      (t.hero === 'ya' ? `<section class="hero"><div class="daun"></div><div class="wrap"><div><span class="tag">${ik('daun')}Portal Operasional Terpadu v3.0</span><h1>${esc(t.judul)}</h1><p>${esc(t.subjudul)}</p><a class="btn utama" href="#aplikasi">Lihat Aplikasi ${ik('turun')}</a></div>
        <div class="orbit" aria-hidden="true"><div class="putar"><i class="titik" style="left:62%;top:-1%;background:var(--cream)"></i><i class="titik" style="left:40%;bottom:-1%;background:#60A5FA"></i></div><div class="cincin" style="inset:44px"></div><div class="cincin" style="inset:84px"></div><div class="inti">${ik('daun')}</div>${orbit}</div></div></section>` : '') +
      (t.logo_berjalan === 'ya' && per.length ? `<section class="strip" id="perusahaan" aria-label="Perusahaan"><div class="jalan" style="--detik:${Math.min(90, Math.max(8, +t.kecepatan || 28))}s">${set}<span aria-hidden="true" style="display:contents">${set}</span></div></section>` : '') +
      `<main><section class="apps wrap" id="aplikasi"><div class="kepala"><div><h2>Daftar Aplikasi Operasional</h2><p>Pilih per perusahaan atau tandai bintang untuk akses cepat.</p></div><div class="chips">${chip('', 'Semua')}${filter.map(p => chip(p.id, p.nama.replace(/^(PT|CV) /, '').replace(' Group Indonesia', '').replace(' Hotel dan Pariwisata Medan', ''))).join('')}</div></div>
      <div class="grid" id="kisi" style="--kolom:${Math.min(6, Math.max(1, +t.kolom || 3))}">${this.daftar()}</div></section>` +
      (t.statistik === 'ya' ? `<section class="angka" id="tentang"><div class="wrap"><div><h2>Terstruktur, Terpantau, dan Aman</h2><p class="redup">Pemantauan AI berjalan terjadwal, dan setiap perbaikan data menunggu persetujuan Owner dengan cadangan di Google Drive.</p></div>
        <div class="kotak"><div class="metrik"><b>${d.aplikasi.length}</b><span>Aplikasi aktif</span></div><div class="metrik"><b>${per.length}</b><span>Perusahaan</span></div><div class="metrik"><b>${d.jadwalPerHari}x</b><span>Pemeriksaan AI per hari</span></div><div class="metrik"><b>${d.aplikasi.filter(a => a.ai_aktif === 'ya').length}</b><span>Dipantau AI</span></div></div></div></section>` : '') +
      `</main><footer><div class="wrap"><span>Shakta Group · Pusat Akses Sistem &amp; Aplikasi Operasional v3.0</span><span>© ${new Date().getFullYear()} Shakta Group</span></div></footer>`;
  },
  cepat() {
    if (!this.data || $('#qcari')) return;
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
  }
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-cari]')) return Publik.cepat();
  if (e.target.closest('[data-ulang]')) { Publik.galat = ''; Publik.gambar(); return Publik.segarkan(true); }
  const s = e.target.closest('[data-saring]');
  if (s) { Publik.saring = s.dataset.saring; $$('[data-saring]').forEach(b => b.setAttribute('aria-pressed', b === s)); $('#kisi').innerHTML = Publik.daftar(); return; }
  const f = e.target.closest('[data-fav]');
  if (f) { const id = f.dataset.fav, x = Publik.favorit(); simpanLokal('shk_fav', x.includes(id) ? x.filter(i => i !== id) : x.concat(id)); $('#kisi').innerHTML = Publik.daftar(); }
});
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !location.hash.startsWith('#/admin')) { e.preventDefault(); Publik.cepat(); } });
