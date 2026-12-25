'use strict';
/* blok.js — tema, corak, foto, dan bagian halaman yang bisa disusun di Studio. Dipakai landing page dan dashboard. */
const TEMA = [['hutan', 'Hijau Hutan', '#1B2E22'], ['biru', 'Biru Shakta', '#14233b'], ['indigo', 'Indigo Emas', '#211e4a'], ['cokelat', 'Cokelat Arsitektur', '#3f2e20'],
  ['marun', 'Merah Marun', '#45222f'], ['toska', 'Toska Laut', '#103331'], ['ungu', 'Ungu Anggrek', '#3b2855'], ['grafit', 'Abu Grafit', '#2b3037'], ['krem', 'Krem Terang', '#F3ECDC'], ['langit', 'Biru Langit Terang', '#DCE8F6'], ['kustom', 'Warna sendiri', 'linear-gradient(120deg,#b4456a,#3c7dc4,#3fa77b)']];
const CORAK = [['', 'Polos'], ['kawung', 'Batik Kawung'], ['parang', 'Batik Parang'], ['truntum', 'Batik Truntum'], ['awan', 'Batik Awan'], ['bubble', 'Bubble bergerak'], ['titik', 'Titik'], ['garis', 'Garis miring'], ['gelombang', 'Gelombang'], ['daun', 'Daun'], ['segi', 'Segi enam']];

const Warna = {
  sah: w => /^#[0-9a-f]{6}$/i.test(w || ''),
  rgb: h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
  campur(a, b, p) { const x = this.rgb(a), y = this.rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * p).toString(16).padStart(2, '0')).join(''); },
  terang(h) { const c = this.rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; },
  /* pasang tema ke elemen: html untuk halaman, atau kotak pratinjau */
  pasang(el, t, awalan) {
    const p = awalan || '', tema = t[p + 'tema'] || t.tema || 'hutan', s = el.style;
    el.dataset.tema = tema;
    ['--bg', '--side', '--surface', '--alt', '--muted-bg', '--text', '--muted', '--line', '--olive', '--cream', '--on', '--gelap', '--galat', '--pekat'].forEach(k => s.removeProperty(k));
    const dasar = t[p + 'dasar'], aksen = t[p + 'aksen'];
    if (tema === 'kustom' && this.sah(dasar)) {
      const siang = this.terang(dasar) > .35, teks = siang ? '#1b2420' : '#F7F3EA', lawan = siang ? '#ffffff' : '#ffffff';
      s.setProperty('--bg', dasar); s.setProperty('--text', teks); s.setProperty('--muted', this.campur(teks, dasar, .32));
      s.setProperty('--surface', this.campur(dasar, lawan, siang ? .7 : .09)); s.setProperty('--alt', this.campur(dasar, siang ? '#000000' : '#ffffff', siang ? .05 : .15));
      s.setProperty('--muted-bg', this.campur(dasar, siang ? '#000000' : '#ffffff', siang ? .03 : .045)); s.setProperty('--side', this.campur(dasar, siang ? '#000000' : '#000000', siang ? .06 : .25));
      s.setProperty('--line', teks + '30'); s.setProperty('--olive', this.campur(this.sah(aksen) ? aksen : '#8A9A5B', dasar, .35));
      if (siang) { s.setProperty('--gelap', '45%'); s.setProperty('--galat', '#b3261e'); if (!this.sah(aksen)) { s.setProperty('--cream', '#7A4E16'); s.setProperty('--on', '#ffffff'); } }
    }
    if (this.sah(aksen)) { s.setProperty('--cream', aksen); s.setProperty('--on', this.terang(aksen) > .3 ? '#0E1A13' : '#ffffff'); }
    const c = t[p + 'corak'] || ''; if (c) el.dataset.corak = c; else delete el.dataset.corak;
    s.setProperty('--pekat', Math.min(30, Math.max(2, +t[p + 'corak_pekat'] || 8)) / 100);
  }
};

/* ---------- foto: diambil bertahap dan disimpan di browser ---------- */
const Media = {
  mem: {}, minta: null,
  async isi(akar) {
    const el = $$('[data-media]', akar).filter(e => !e.src); if (!el.length) return;
    const butuh = [...new Set(el.map(e => e.dataset.media))], pasang = () => el.forEach(e => { const x = this.mem[e.dataset.media]; if (x && !e.src) e.src = x; });
    let gudang = null; try { gudang = await caches.open('shakta-foto'); } catch (e) { }
    if (gudang) await Promise.all(butuh.filter(i => !this.mem[i]).map(async i => { const r = await gudang.match('./foto/' + i); if (r) this.mem[i] = await r.text(); }));
    pasang();
    const kurang = butuh.filter(i => !this.mem[i]);
    for (let i = 0; i < kurang.length; i += 8) {
      const r = await api(Sesi.token ? 'media.ambil' : 'media', { ids: kurang.slice(i, i + 8) }, { diam: true });
      if (!r.success) break;
      Object.keys(r.data).forEach(k => { if (/^data:image\/(png|jpeg);base64,/.test(r.data[k])) { this.mem[k] = r.data[k]; if (gudang) gudang.put('./foto/' + k, new Response(r.data[k])); } });
      pasang();
    }
  },
  async unggah(file) {
    if (!/^image\/(png|jpeg)$/.test(file.type)) throw new Error('Hanya PNG atau JPEG.');
    const g = await createImageBitmap(file); let u = '';
    for (const [sisi, mutu] of [[1400, .8], [1200, .75], [1000, .7], [800, .65]]) {
      const s = Math.min(1, sisi / Math.max(g.width, g.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(g.width * s)); c.height = Math.max(1, Math.round(g.height * s));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height);
      u = c.toDataURL('image/jpeg', mutu); if (u.length < 330000) break;
    }
    const r = await api('media.simpan', { nama: file.name, data: u });
    if (!r.success) throw new Error(r.message);
    this.mem[r.data.id] = u; return r.data.id;
  }
};
const gambarMedia = (id, alt) => /^f-\w+$/.test(id || '') ? `<img data-media="${id}" alt="${esc(alt || '')}">` : '';

/* ---------- bagian halaman ---------- */
const angkaId = v => (v === '' || v == null || isNaN(v)) ? '–' : Number(v).toLocaleString('id-ID');
const baris = s => esc(s).replace(/\n/g, '<br>');
/* deretan yang berjalan terus; isi digandakan supaya sambungannya tidak terlihat */
function jalan(isi, detik, kelas) {
  const set = isi.join('').repeat(Math.max(1, Math.ceil(8 / Math.max(1, isi.length))));
  return `<div class="jalan ${kelas || ''}" style="--detik:${Math.min(180, Math.max(6, +detik || 28))}s">${set}<span aria-hidden="true" style="display:contents">${set}</span></div>`;
}
const pelatLogo = p => `<span class="pelat">${amanLogo(p.logo) ? `<img src="${esc(amanLogo(p.logo))}" alt="" referrerpolicy="no-referrer">` : ''}${esc(p.nama)}</span>`;
const LATAR = [['', 'Biasa'], ['redup', 'Redup'], ['panel', 'Panel'], ['aksen', 'Warna aksen']];
/* k(b, kunci, bawaan) = isi; e(b, kunci) = tanda agar teks bisa diketik langsung di pratinjau */
const nilaiB = (b, k) => b[k] !== undefined ? b[k] : ((BLOK[b.jenis] || WIDGET[b.jenis]).awal || {})[k] || '';
const teksB = (b, k, tag, c, multi, kelas) => { const v = nilaiB(b, k); return v || c.edit ? `<${tag}${kelas ? ` class="${kelas}"` : ''}${c.edit ? ` data-edit="${esc(b.id)}|${k}"${multi ? ' data-multi="1"' : ''}` : ''}>${baris(v)}</${tag}>` : ''; };
const teksT = (k, tag, c) => `<${tag}${c.edit ? ` data-edit="@${k}"` : ''}>${esc(c.t[k])}</${tag}>`;
const bagian = (b, isi, kelas, id) => `<section class="blok ${kelas || ''} ${b.latar ? 'lt-' + esc(b.latar) : ''}" data-blok="${esc(b.id)}" ${id ? `id="${id}"` : ''} ${b.corak ? `data-corak="${esc(b.corak)}"` : ''}>${isi}</section>`;
const kepalaB = (b, c) => { const x = teksB(b, 'judul', 'h2', c) + teksB(b, 'sub', 'p', c, 1); return x ? `<div class="kepala"><div>${x}</div></div>` : ''; };
const kosongB = (c, t) => c.edit ? `<div class="kosong">${t}</div>` : '';

const BLOK = {
  hero: { nama: 'Pembuka', tunggal: 1, awal: { label: 'Portal Operasional Terpadu v3.0', tombol: 'Lihat Aplikasi' },
    kolom: [['@judul', 'Judul besar'], ['@subjudul', 'Kalimat pembuka', 'panjang'], ['label', 'Label kecil'], ['tombol', 'Tulisan tombol'], ['foto', 'Gambar (mengganti lingkaran)', 'foto']],
    html(b, c) {
      const orbit = c.d.aplikasi.slice(0, 3).map((a, i) => `<span class="lbl" style="${['right:-6px;top:8px', 'left:-24px;bottom:92px', 'right:-6px;bottom:22px'][i]};animation-delay:${i}s"><i style="background:${amanWarna(a.warna)}"></i><span>${esc(a.nama)}</span></span>`).join('');
      return bagian(b, `<div class="daun"></div><div class="wrap"><div class="hero-teks"><span class="tag">${ik('daun')}${teksB(b, 'label', 'span', c)}</span>${teksT('judul', 'h1', c)}${teksT('subjudul', 'p', c)}<a class="btn utama" href="#aplikasi">${teksB(b, 'tombol', 'span', c)} ${ik('turun')}</a></div>
        ${b.foto ? `<div class="hero-foto">${gambarMedia(b.foto, c.t.judul)}</div>` : `<div class="orbit" aria-hidden="true"><div class="putar"><i class="titik" style="left:62%;top:-1%;background:var(--cream)"></i><i class="titik" style="left:40%;bottom:-1%;background:#60A5FA"></i></div><div class="cincin" style="inset:44px"></div><div class="cincin" style="inset:84px"></div><div class="inti">${ik('daun')}</div>${orbit}</div>`}</div>`, 'hero');
    } },
  logo: { nama: 'Logo perusahaan berjalan', tunggal: 1, kolom: [['@kecepatan', 'Lama satu putaran (detik)', 'geser', 8, 90]],
    html(b, c) { const p = c.d.perusahaan.filter(x => x.tampil === 'ya'); return p.length ? bagian(b, jalan(p.map(pelatLogo), c.t.kecepatan), 'strip', 'perusahaan') : ''; } },
  klien: { nama: 'Logo klien berjalan', tunggal: 1, awal: { judul: 'Klien Kami' }, kolom: [['judul', 'Judul'], ['detik', 'Lama satu putaran (detik)', 'geser', 8, 90]],
    html(b, c) { const p = c.d.klien || []; return p.length || c.edit ? bagian(b, teksB(b, 'judul', 'div', c, 0, 'judul-strip') + (p.length ? jalan(p.map(pelatLogo), b.detik || 32, 'balik') : kosongB(c, 'Belum ada klien. Tambahkan di tab Perusahaan dan Klien.')), 'strip klien', 'klien') : ''; } },
  apps: { nama: 'Daftar aplikasi', tunggal: 1, awal: { judul: 'Daftar Aplikasi Operasional', sub: 'Pilih per perusahaan atau tandai bintang untuk akses cepat.' }, kolom: [['judul', 'Judul'], ['sub', 'Keterangan', 'panjang'], ['@kolom', 'Kartu per baris', 'geser', 1, 6]],
    html(b, c) {
      const per = c.d.perusahaan.filter(p => p.tampil === 'ya'), chip = (id, n) => `<button class="btn" data-saring="${esc(id)}" aria-pressed="${Publik.saring === id}">${esc(n)}</button>`;
      return bagian(b, `<div class="wrap"><div class="kepala"><div>${teksB(b, 'judul', 'h2', c)}${teksB(b, 'sub', 'p', c, 1)}</div><div class="chips">${chip('', 'Semua')}${per.map(p => chip(p.id, p.nama.replace(/^(PT|CV) /, '').replace(' Group Indonesia', '').replace(' Hotel dan Pariwisata Medan', ''))).join('')}</div></div>
        <div class="grid" id="kisi" style="--kolom:${Math.min(6, Math.max(1, +c.t.kolom || 3))}">${Publik.daftar()}</div></div>`, 'apps', 'aplikasi');
    } },
  statistik: { nama: 'Angka ringkas portal', tunggal: 1, awal: { judul: 'Terstruktur, Terpantau, dan Aman', sub: 'Pemantauan AI berjalan terjadwal, dan setiap perbaikan data menunggu persetujuan Owner dengan cadangan di Google Drive.' }, kolom: [['judul', 'Judul'], ['sub', 'Keterangan', 'panjang']],
    html(b, c) {
      const d = c.d, m = [[d.aplikasi.length, '', 'Aplikasi aktif'], [d.perusahaan.filter(p => p.tampil === 'ya').length, '', 'Perusahaan'], [d.jadwalPerHari, 'x', 'Pemeriksaan AI per hari'], [d.aplikasi.filter(a => a.ai_aktif === 'ya').length, '', 'Dipantau AI']];
      return bagian(b, `<div class="wrap"><div>${teksB(b, 'judul', 'h2', c)}${teksB(b, 'sub', 'p', c, 1, 'redup')}</div><div class="kotak">${m.map(x => `<div class="metrik"><b data-hitung="${x[0]}">${x[0]}${x[1]}</b><span>${x[2]}</span></div>`).join('')}</div></div>`, 'angka', 'tentang');
    } },
  data: { nama: 'Angka dari data aplikasi', awal: { judul: 'Pencapaian Kami' }, kolom: [['judul', 'Judul'], ['sub', 'Keterangan', 'panjang'], ['metrik', 'Angka yang ditampilkan', 'metrik']],
    html(b, c) { const m = (b.metrik || []).map(i => (c.d.metrik || []).find(x => x.id === i)).filter(Boolean); return bagian(b, `<div class="wrap">${kepalaB(b, c)}<div class="besar">${m.map(x => `<div class="metrik"><b ${x.nilai !== '' ? `data-hitung="${esc(x.nilai)}"` : ''}>${angkaId(x.nilai)}</b><span>${esc(x.label)}</span></div>`).join('') || kosongB(c, 'Pilih angka di panel kiri. Angka dibuat di tab Data Aplikasi.')}</div></div>`, 'umum'); } },
  teks: { nama: 'Teks dan gambar', awal: { judul: 'Judul bagian', isi: 'Tulis isi di sini.' }, kolom: [['judul', 'Judul'], ['isi', 'Isi', 'panjang'], ['foto', 'Gambar', 'foto'], ['posisi', 'Letak gambar', 'pilih', [['', 'Kanan'], ['kiri', 'Kiri']]], ['tombol', 'Tulisan tombol'], ['url', 'Alamat tombol (https)', 'url']],
    html(b, c) { return bagian(b, `<div class="wrap duo ${b.foto ? '' : 'tunggal'} ${b.posisi === 'kiri' ? 'balik' : ''}"><div>${teksB(b, 'judul', 'h2', c)}${teksB(b, 'isi', 'p', c, 1)}${b.tombol && b.url ? `<a class="btn utama" href="${esc(amanUrl(b.url))}" target="_blank" rel="noopener noreferrer">${esc(b.tombol)}</a>` : ''}</div>${b.foto ? `<div class="bingkai">${gambarMedia(b.foto, nilaiB(b, 'judul'))}</div>` : ''}</div>`, 'umum'); } },
  galeri: { nama: 'Galeri foto', awal: { judul: 'Galeri' }, kolom: [['judul', 'Judul'], ['sub', 'Keterangan', 'panjang'], ['gaya', 'Susunan', 'pilih', [['', 'Kisi'], ['jalan', 'Berjalan']]], ['fotos', 'Foto', 'fotos']],
    html(b, c) {
      const f = (b.fotos || []).map(x => `<figure data-besar="${esc(x.id)}">${gambarMedia(x.id, x.ket)}${x.ket ? `<figcaption>${esc(x.ket)}</figcaption>` : ''}</figure>`);
      return bagian(b, `<div class="wrap">${kepalaB(b, c)}${f.length && b.gaya !== 'jalan' ? `<div class="galeri">${f.join('')}</div>` : ''}${f.length ? '' : kosongB(c, 'Unggah foto di panel kiri.')}</div>${f.length && b.gaya === 'jalan' ? `<div class="galeri-jalan">${jalan(f, 40)}</div>` : ''}`, 'umum');
    } },
  kontak: { nama: 'Alamat dan kontak', awal: { judul: 'Alamat dan Kontak' }, kolom: [['judul', 'Judul'], ['alamat', 'Alamat', 'panjang'], ['telepon', 'Telepon / WhatsApp'], ['email', 'Email'], ['jam', 'Jam kerja'], ['peta', 'Tampilkan peta Google', 'pilih', [['', 'Tidak'], ['ya', 'Ya, dari alamat di atas']]]],
    html(b, c) {
      const wa = String(b.telepon || '').replace(/\D/g, '').replace(/^0/, '62'), x = (i, k, luar) => b[k] || c.edit ? `<div class="kontak">${ik(i)}${luar && b[k] && !c.edit ? `<a href="${esc(luar)}" target="_blank" rel="noopener noreferrer">${esc(b[k])}</a>` : teksB(b, k, 'span', c, 1) || ''}</div>` : '';
      const label = { alamat: 'Alamat', telepon: 'Telepon', email: 'Email', jam: 'Jam kerja' };
      return bagian(b, `<div class="wrap duo ${b.peta && b.alamat ? '' : 'tunggal'}"><div>${teksB(b, 'judul', 'h2', c)}${Object.keys(label).filter(k => b[k]).length ? '' : kosongB(c, 'Isi alamat dan kontak di panel kiri.')}${b.alamat ? x('lokasi', 'alamat') : ''}${b.telepon ? x('telepon', 'telepon', wa.length > 8 ? 'https://wa.me/' + wa : '') : ''}${b.email ? x('surat', 'email', 'mailto:' + b.email) : ''}${b.jam ? x('jam', 'jam') : ''}</div>
        ${b.peta && b.alamat ? `<iframe class="peta" title="Peta" loading="lazy" src="https://maps.google.com/maps?q=${encodeURIComponent(b.alamat)}&output=embed"></iframe>` : ''}</div>`, 'umum');
    } },
  fitur: { nama: 'Kartu keunggulan', awal: { judul: 'Keunggulan Kami' }, kolom: [['judul', 'Judul'], ['sub', 'Keterangan', 'panjang'], ['butir', 'Kartu', 'butir']],
    html(b, c) { return bagian(b, `<div class="wrap">${kepalaB(b, c)}<div class="fitur">${(b.butir || []).map(x => `<div class="panel"><span class="ikon" style="--a:var(--cream)">${ik(x.ikon || 'daun')}</span><h3>${esc(x.judul)}</h3><p class="redup">${baris(x.isi)}</p></div>`).join('') || kosongB(c, 'Tambah kartu di panel kiri.')}</div></div>`, 'umum'); } },
  ajakan: { nama: 'Ajakan dengan tombol', awal: { judul: 'Butuh bantuan?', isi: 'Hubungi admin untuk akses atau kendala aplikasi.', tombol: 'Hubungi kami' }, kolom: [['judul', 'Judul'], ['isi', 'Isi', 'panjang'], ['tombol', 'Tulisan tombol'], ['url', 'Alamat tombol (https)', 'url']],
    html(b, c) { return bagian(b, `<div class="wrap"><div class="ajakan">${teksB(b, 'judul', 'h2', c)}${teksB(b, 'isi', 'p', c, 1)}${b.url || c.edit ? `<a class="btn utama" href="${esc(amanUrl(b.url))}" target="_blank" rel="noopener noreferrer">${teksB(b, 'tombol', 'span', c)}</a>` : ''}</div></div>`, 'umum'); } }
};
const uraiDaftar = s => { try { const x = JSON.parse(s); return Array.isArray(x) ? x : null; } catch (e) { return null; } };
/* Belum pernah disusun di Studio → susunan lama dipakai apa adanya. */
function blokLanding(t) {
  const x = uraiDaftar(t.blok); if (x) return x.filter(b => b && BLOK[b.jenis]);
  return [['hero', t.hero], ['logo', t.logo_berjalan], ['klien', 'ya'], ['apps', 'ya'], ['statistik', t.statistik]].map(b => ({ id: b[0], jenis: b[0], tampil: b[1] === 'tidak' ? 'tidak' : 'ya' }));
}
const pengumumanDari = t => { const x = uraiDaftar(t.pengumuman); return x || (t.banner ? [{ teks: t.banner, tampil: 'ya' }] : []); };
function htmlPengumuman(t) {
  const x = pengumumanDari(t).filter(p => p.teks && p.tampil !== 'tidak'); if (!x.length) return '';
  return `<div class="banner" data-blok="__pengumuman" role="region" aria-label="Pengumuman"><span class="banner-ikon">${ik('megafon')}</span><div class="banner-isi">${jalan(x.map(p => { const i = `${ik('bintang')}<span>${esc(p.teks)}</span>`; return /^https:\/\//.test(p.url || '') ? `<a class="umum-item" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${i}</a>` : `<span class="umum-item">${i}</span>`; }), t.kecepatan_pengumuman || 30)}</div></div>`;
}
