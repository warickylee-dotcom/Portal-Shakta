'use strict';
/* admin.js — masuk, reset OTP, dan panel admin. Semua data dimuat sekali; pindah menu tidak memanggil server. */
const MENU = [['ringkasan', 'Ringkasan', 'rumah'], ['aplikasi', 'Aplikasi', 'kotak'], ['studio', 'Perusahaan & Studio', 'cat'], ['ai', 'AI Agent', 'robot'], ['perbaikan', 'Perbaikan', 'alat'], ['keamanan', 'Keamanan', 'perisai'], ['laporan', 'Laporan', 'daftar']];
const opsi = (daftar, pilih) => daftar.map(x => `<option value="${esc(x[0])}" ${String(x[0]) === String(pilih) ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
const STATUS = { Menunggu: ['Pending', 'tunggu'], Manual: ['Requires Administrator', 'link'] };
const lencana = s => `<span class="badge ${s === 'OK' || s === 'Successfully Repaired' ? 'ok' : s === 'Failed' ? 'gagal' : 'tunggu'}">${esc(s)}</span>`;
const bidang = f => Object.fromEntries(new FormData(f).entries());
const kosong = (n, t) => `<tr><td colspan="${n}" class="redup" style="text-align:center;padding:24px">${esc(t)}</td></tr>`;

/* ---------- bagian dashboard (halaman Ringkasan) ---------- */
const WIDGET = {
  d_sapaan: { nama: 'Sapaan', tunggal: 1, awal: { judul: 'Selamat datang', isi: 'Semua aplikasi dan data dalam satu tempat.' }, kolom: [['judul', 'Judul'], ['isi', 'Isi', 'panjang'], ['foto', 'Gambar', 'foto']], html: b => `<div class="panel sapaan ${b.foto ? 'berfoto' : ''}">${b.foto ? gambarMedia(b.foto) : ''}<div><h2>${esc(nilaiB(b, 'judul'))}</h2><p>${baris(nilaiB(b, 'isi'))}</p></div></div>` },
  d_angka: { nama: 'Angka utama', tunggal: 1, html() {
    const d = Admin.d; return `<div class="metrik-baris">${[[d.aplikasi.filter(a => a.tampil === 'ya').length, 'Aplikasi tampil', 'kotak'], [d.aplikasi.length, 'Total aplikasi', 'daftar'], [d.antrean.filter(x => x.status === 'Menunggu').length, 'Menunggu persetujuan', 'alat'], [d.logAman.filter(x => x.tingkat === 'KRITIS').length, 'Peringatan kritis tercatat', 'perisai']].map(m => `<div class="metrik"><i class="mi">${ik(m[2])}</i><b>${m[0]}</b><span>${m[1]}</span></div>`).join('')}</div>`; } },
  d_cek: { nama: 'Daftar periksa setup', tunggal: 1, html() {
    const d = Admin.d, cek = [['Akun admin dibuat', true, ''], ['Semua aplikasi tampil punya perusahaan', d.aplikasi.filter(a => a.tampil === 'ya').every(a => a.id_perusahaan), 'aplikasi'],
    ['Logo semua perusahaan terisi', d.perusahaan.every(p => p.logo), 'studio'], ['Database aplikasi ber-AI terhubung', d.aplikasi.some(a => a.ai_aktif === 'ya' && a.id_spreadsheet), 'aplikasi'],
    ['Kunci API AI tersimpan', d.kunciAi > 0, 'ai'], ['Jadwal AI aktif', d.agen.aktif === 'ya', 'ai'], ['Sudah pernah membuat backup', d.backup.length > 0, 'perbaikan']], n = cek.filter(c => c[1]).length;
    return `<div class="panel"><h3>Daftar periksa setup ulang (${n}/${cek.length})</h3><div class="bar"><i style="width:${n / cek.length * 100}%"></i></div>
    ${cek.map(c => `<div class="baris" style="justify-content:space-between"><span><span class="badge ${c[1] ? 'ok' : 'tunggu'}">${c[1] ? 'Selesai' : 'Belum'}</span> ${c[0]}</span>${!c[1] && c[2] ? `<button class="btn kecil" data-menu="${c[2]}">Atur</button>` : ''}</div>`).join('')}</div>`; } },
  d_cadangan: { nama: 'Cadangan', tunggal: 1, html: () => `<div class="panel"><h3>Cadangan</h3><div class="baris"><button class="btn utama" data-do="backup">Backup semua database ke Drive</button><button class="btn" data-do="ekspor">Unduh pengaturan portal</button><button class="btn" data-do="impor">Pulihkan pengaturan</button><button class="btn" data-do="migrasi">Pindahkan dari aplikasi lama</button></div>
    <p class="redup"><a href="${esc(amanUrl(Admin.d.urlDatabase))}" target="_blank" rel="noopener" style="color:var(--cream)">Buka database portal (Google Sheets)</a></p></div>` },
  d_aplikasi: { nama: 'Pintasan aplikasi', tunggal: 1, html: () => `<div class="panel"><h3>Aplikasi</h3><div class="pintasan">${Admin.d.aplikasi.map(a => `<a href="${esc(amanUrl(a.url))}" target="_blank" rel="noopener noreferrer"><span class="ikon" style="--a:${amanWarna(a.warna)}">${ik(a.ikon)}</span><b>${esc(a.nama)}</b></a>`).join('')}</div></div>` },
  d_aktivitas: { nama: 'Aktivitas terbaru', tunggal: 1, html: () => `<div class="panel"><h3>Aktivitas terbaru</h3>${Admin.d.logAi.slice(0, 6).map(x => `<div class="baris rapat"><span class="redup">${tgl(x.waktu)}</span><span>${esc(x.aksi)}: ${esc(x.hasil)}</span></div>`).join('') || '<p class="redup">Belum ada.</p>'}</div>` }
};
const blokAdmin = t => (uraiDaftar(t.adm_blok) || ['d_angka', 'd_cek', 'd_cadangan'].map(j => ({ id: j, jenis: j, tampil: 'ya' }))).filter(b => b && (WIDGET[b.jenis] || BLOK[b.jenis]));
const htmlAdmin = (l, edit) => { const d = Admin.d, c = { t: d.terbit, d: { aplikasi: d.aplikasi, perusahaan: d.perusahaan, klien: d.klien || [], metrik: d.metrik || [], jadwalPerHari: 0 }, edit: false };
  return l.filter(b => b.tampil !== 'tidak').map(b => WIDGET[b.jenis] ? `<div data-blok="${esc(b.id)}">${WIDGET[b.jenis].html(b)}</div>` : BLOK[b.jenis].html(b, c)).join('') || (edit ? '<div class="kosong">Tambah bagian di panel kiri.</div>' : ''); };
const jamDua = j => String(j || '').split(',').map(x => { const m = x.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?$/); return m ? m[1].padStart(2, '0') + ':' + (m[2] || '00') : ''; }).filter(Boolean);

const Admin = {
  d: null, menu: 'ringkasan', jawaban: '', langkahReset: 1, userReset: '', memuat: false,

  async buka() {
    if (!Sesi.token) return this.layarMasuk();
    if (this.d) return this.gambar();
    if (this.memuat) return;
    this.memuat = true;
    // muat ulang halaman: tampilkan salinan sesi ini dulu, lalu segarkan diam-diam
    let salinan = null; try { salinan = JSON.parse(sessionStorage.getItem('shk_admin')); } catch (e) { }
    if (salinan) { this.d = salinan; this.gambar(); await this.segarkanData(); this.memuat = false; return; }
    $('#app').innerHTML = '<div class="masuk"><div class="kerangka" style="width:min(420px,100%)"></div></div>';
    const r = await api('admin.data');
    this.memuat = false;
    if (r.success) { this.terima(r.data); if (location.hash.startsWith('#/admin')) this.gambar(); }
    else if (r.code !== 'SESI') $('#app').innerHTML = `<div class="masuk"><div class="kosong">${esc(r.message)}<br><br><button class="btn utama" data-do="muatUlang">Coba lagi</button></div></div>`;
  },
  terima(d) {
    // logo yang tidak dikirim ulang diambil dari salinan yang sudah ada
    if (this.d) ['perusahaan', 'klien'].forEach(k => (d[k] || []).forEach(p => { if (p.logo === '~') p.logo = ((this.d[k] || []).find(x => x.id === p.id) || {}).logo || ''; }));
    this.d = d; this.ingat();
  },
  ingat() { const d = this.d; try { sessionStorage.setItem('shk_admin', JSON.stringify(d)); } catch (e) { try { sessionStorage.removeItem('shk_admin'); } catch (x) { } } },
  async segarkanData() { await this.antre; const r = await api('admin.data', { _tanpaLogo: true }, { diam: true }); if (r.success && !this.menunggu && this.d) { this.terima(r.data); this.segarkanLayar(); } return r; },
  lupakan() { Sesi.token = ''; this.d = null; Studio.m = null; try { sessionStorage.removeItem('shk_admin'); } catch (e) { } },
  /* data baru dari latar tidak boleh mengganggu yang sedang diketik */
  segarkanLayar(idBaru) { const a = document.activeElement; if ($('#lapis').children.length || (this.menu === 'studio' && !(idBaru && Studio.ruang === 'logo')) || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return; this.gambar(); },
  sesiHabis() { if (!Sesi.token) return; this.lupakan(); toast('Sesi berakhir. Silakan masuk lagi.', 'warn'); if (location.hash.startsWith('#/admin')) this.layarMasuk(); },
  bingkaiMasuk(judul, ket, isi) {
    $('#app').innerHTML = `<div class="masuk"><form data-form="${judul[0]}" novalidate><span class="pelat"><img src="assets/logo-shakta.png" alt="Shakta Group"></span><h1>${esc(judul[1])}</h1><p class="redup" style="text-align:center">${esc(ket)}</p>${isi}<p class="galat" role="alert"></p><a href="#/" class="redup" style="text-align:center;font-size:13px">← Kembali ke Portal Utama</a></form></div>`;
  },
  async layarMasuk() {
    this.bingkaiMasuk(['masuk', 'Masuk Panel Admin'], 'Kelola aplikasi, perusahaan, tampilan, dan pemantauan AI.',
      `<label>Username<input name="username" autocomplete="username" required></label><label>Kata Sandi<input name="sandi" type="password" autocomplete="current-password" required></label>
      <button type="button" class="tautan" data-do="lupa">Lupa kata sandi?</button><button class="btn utama">Masuk</button>`);
    const r = await api('auth.status', {}, { diam: true });
    if (r.success && !r.data.adaAkun && $('[data-form=masuk]') && !Sesi.token) this.layarBuat();
  },
  layarBuat() {
    this.bingkaiMasuk(['buat', 'Buat Akun Admin'], 'Dilakukan sekali. Kode setup ada di log Apps Script.',
      `<label>Kode setup<input name="kode" autocomplete="off" required></label><label>Username<input name="username" autocomplete="username" required></label><label>Kata Sandi (min. 8, huruf dan angka)<input name="sandi" type="password" autocomplete="new-password" required></label><button class="btn utama">Buat akun</button>`);
  },
  layarReset() {
    this.bingkaiMasuk(['reset', 'Reset Kata Sandi'], this.langkahReset === 1 ? 'Kode OTP dikirim ke email pemilik.' : 'Masukkan 6 angka dari email.',
      this.langkahReset === 1 ? `<label>Username<input name="username" autocomplete="username" required></label><button class="btn utama">Kirim kode OTP</button>`
        : `<label>Kode OTP<input name="otp" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required></label><label>Kata sandi baru<input name="sandi" type="password" autocomplete="new-password" required></label><button class="btn utama">Ganti kata sandi</button>`);
  },
  async kirimMasuk(jenis, f) {
    const d = bidang(f), b = $('button.utama', f), galat = $('.galat', f); b.disabled = true; galat.textContent = '';
    if (jenis === 'reset') {
      if (this.langkahReset === 1) { this.userReset = d.username; const r = await api('auth.mintaOtp', d); if (r.success) { this.langkahReset = 2; this.layarReset(); toast(r.message); } else { galat.textContent = r.message; b.disabled = false; } return; }
      const r = await api('auth.reset', Object.assign(d, { username: this.userReset }));
      if (r.success) { toast(r.message); this.langkahReset = 1; this.layarMasuk(); } else { galat.textContent = r.message; b.disabled = false; }
      return;
    }
    const r = await api(jenis === 'buat' ? 'auth.buatAkun' : 'auth.login', d);
    if (r.success) { Sesi.token = r.data.token; Studio.m = null; this.terima(r.admin); this.menu = 'ringkasan'; toast(r.message); this.gambar(); }
    else { galat.textContent = r.message; b.disabled = false; }
  },

  /* ---------- satu pintu aksi: respons membawa data terbaru ---------- */
  /* Simpan cepat: layar berubah seketika, pengiriman berjalan di latar berurutan. Bila gagal, data dikembalikan sesuai server. */
  antre: Promise.resolve(), menunggu: 0, peta: {},
  cepat(nama, data, ubah, o) {
    o = o || {}; ubah(this.d); this.menunggu++; this.tandaSimpan();
    if (!o.tanpaGambar) this.gambar();
    const kerja = this.antre.then(async () => {
      const kirim = Object.assign({}, data, { _ringkas: true });
      ['id', 'id_perusahaan'].forEach(k => { if (this.peta[kirim[k]]) kirim[k] = this.peta[kirim[k]]; });
      if (kirim.ids) kirim.ids = kirim.ids.map(i => this.peta[i] || i);
      const r = await api(nama, kirim, { diam: true });
      this.menunggu--; this.tandaSimpan();
      if (!this.d) return r;
      if (r.success) {
        if (o.sementara && r.data && r.data.id) { this.peta[o.sementara] = r.data.id; ['aplikasi', 'perusahaan', 'klien'].forEach(k => (this.d[k] || []).forEach(x => { if (x.id === o.sementara) x.id = r.data.id; if (x.id_perusahaan === o.sementara) x.id_perusahaan = r.data.id; })); this.segarkanLayar(true); }
        if (o.pesan) toast(o.pesan);
        if (o.lalu) o.lalu(r);
        if (!this.menunggu) { this.ingat(); Publik.diminta = 0; Publik.segarkan(true); }
      } else {
        toast('Gagal menyimpan: ' + r.message, 'bad');
        const x = await api('admin.data', {}, { diam: true }); if (x.success && this.d) { this.terima(x.data); this.gambar(); }
        if (o.gagal && this.d) o.gagal(r);
      }
      return r;
    });
    this.antre = kerja.catch(() => { }); return kerja;
  },
  tandaSimpan() {
    let s = $('#simpan'); if (!this.menunggu) { if (s) s.remove(); return; }
    if (!s) { s = document.createElement('div'); s.id = 'simpan'; s.setAttribute('role', 'status'); document.body.appendChild(s); }
    s.innerHTML = `<i class="putaran"></i>Menyimpan${this.menunggu > 1 ? ' ' + this.menunggu + ' perubahan' : ''}…`;
  },
  async aksi(nama, data, o) {
    await this.antre;
    const r = await api(nama, Object.assign({ _tanpaLogo: true }, data), o);
    if (r.admin) { this.terima(r.admin); this.gambar(); Publik.diminta = 0; Publik.segarkan(true); }
    if (r.message) toast(r.message, r.success ? 'ok' : 'bad');
    return r;
  },
  gambar() {
    if (!this.d || !location.hash.startsWith('#/admin')) return;
    Warna.pasang(document.documentElement, this.d.terbit, 'adm_');
    const y = window.scrollY;
    $('#app').innerHTML = `<div class="admin ${bacaLokal('shk_ciut', false) ? 'ciut' : ''}"><nav class="sisi" aria-label="Menu admin"><div class="merek"><span class="pelat"><img src="assets/logo-shakta.png" alt="Shakta Group"></span></div>
      ${MENU.map(m => `<button data-menu="${m[0]}" title="${esc(m[1])}" ${m[0] === this.menu ? 'aria-current="page"' : ''}>${ik(m[2])}<span>${m[1]}</span></button>`).join('')}<button class="ciutkan" data-do="ciut" title="Kecilkan atau besarkan menu" aria-label="Kecilkan atau besarkan menu">${ik('kecil')}<span>Kecilkan menu</span></button></nav>
      <div class="utama-admin"><div class="atas-admin"><h2>${MENU.find(m => m[0] === this.menu)[1]}</h2><div class="baris"><a class="btn kecil" href="#/">${ik('keluar')}Lihat Portal</a><button class="btn kecil" data-do="akun">Ganti Kata Sandi</button><button class="btn kecil bahaya" data-do="logout">Logout</button></div></div>
      <div class="isi">${this['h_' + this.menu]()}</div></div></div>`;
    window.scrollTo(0, y);
    if (this.menu === 'ai') AiSetup.pasang($('#panelAi'), { api: (a, p) => api(a, p), toast, ikon: n => ({ naik: ik('naik'), turun: ik('turun'), ubah: ik('edit'), hapus: ik('hapus'), tambah: ik('tambah') })[n] || ({ uji: '⚡', muat: '↻', tautan: '↗', info: 'ℹ' })[n] });
    if (this.menu === 'aplikasi') this.pasangSeret();
    if (this.menu === 'studio') Studio.pasang(); else Media.isi($('#app'));
  },
  app: id => Admin.d.aplikasi.find(a => a.id === id),
  namaApp(id) { const a = this.app(id); return a ? a.nama : id || '-'; },
  namaPer(id) { const p = this.d.perusahaan.find(p => p.id === id); return p ? p.nama : '-'; },
  pilihDb(id) { return `<select id="${id}"><option value="">Semua aplikasi</option>${opsi(this.d.aplikasi.filter(a => a.id_spreadsheet).map(a => [a.id, a.nama]), '')}</select>`; },

  h_ringkasan() { return htmlAdmin(blokAdmin(this.d.terbit)); },
  h_aplikasi() {
    const d = this.d;
    return `<div class="panel"><div class="baris" style="justify-content:space-between"><button class="btn utama" data-do="appBaru">${ik('tambah')}Tambah Aplikasi</button>
    <label style="display:flex;align-items:center;gap:8px">Kartu per baris<select id="kolom" style="width:80px">${opsi([1, 2, 3, 4, 5, 6].map(x => [x, x]), d.terbit.kolom)}</select></label></div>
    <input id="saringApp" placeholder="Cari aplikasi…" aria-label="Cari aplikasi"><div class="gulir"><table><thead><tr><th>Posisi</th><th>Aplikasi</th><th>Perusahaan</th><th>AI</th><th>Tampil</th><th>Aksi</th></tr></thead><tbody id="tbApp">
    ${d.aplikasi.map((a, i) => `<tr draggable="true" data-id="${esc(a.id)}"><td><input type="number" min="1" max="${d.aplikasi.length}" value="${i + 1}" data-posisi="${esc(a.id)}" style="width:70px" aria-label="Posisi ${esc(a.nama)}"></td>
    <td><div class="baris" style="flex-wrap:nowrap"><span class="ikon" style="--a:${amanWarna(a.warna)};width:36px;height:36px">${ik(a.ikon)}</span><b>${esc(a.nama)}</b></div></td><td>${esc(this.namaPer(a.id_perusahaan))}</td>
    <td><span class="badge ${a.ai_aktif === 'ya' ? 'ok' : 'link'}">${a.ai_aktif === 'ya' ? 'Aktif' : 'Link saja'}</span></td>
    <td><input type="checkbox" data-tampil="${esc(a.id)}" ${a.tampil === 'ya' ? 'checked' : ''} aria-label="Tampilkan ${esc(a.nama)}"></td>
    <td><div class="baris" style="flex-wrap:nowrap"><button class="btn kecil bulat" data-do="appUbah" data-id="${esc(a.id)}" aria-label="Edit">${ik('edit')}</button><button class="btn kecil bulat" data-do="appGanda" data-id="${esc(a.id)}" aria-label="Duplikat">${ik('salin')}</button><button class="btn kecil bulat bahaya" data-do="appHapus" data-id="${esc(a.id)}" aria-label="Hapus">${ik('hapus')}</button></div></td></tr>`).join('') || kosong(6, 'Belum ada aplikasi.')}
    </tbody></table></div><p class="redup">Seret baris atau ketik nomor posisi untuk mengurutkan.</p></div>`;
  },
  pasangSeret() {
    const tb = $('#tbApp'); let asal = null;
    tb.ondragstart = e => { asal = e.target.closest('tr'); asal.classList.add('seret'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', asal.dataset.id); };
    tb.ondragover = e => { e.preventDefault(); const t = e.target.closest('tr'); if (t && asal && t !== asal) tb.insertBefore(asal, t.rowIndex > asal.rowIndex ? t.nextSibling : t); };
    tb.ondragend = () => { if (!asal) return; asal.classList.remove('seret'); asal = null; const ids = $$('tr[data-id]', tb).map(r => r.dataset.id); if (ids.join() !== this.d.aplikasi.map(a => a.id).join()) this.urutkan(ids); };
  },
  urutkan(ids) { this.cepat('app.urut', { ids }, d => { d.aplikasi.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); }); },
  editorApp(a) {
    const d = this.d, v = Object.assign({ nama: '', deskripsi: '', divisi: '', id_perusahaan: '', url: '', ikon: 'kotak', warna: '#E5C391', tampil: 'ya', ai_aktif: 'tidak', id_spreadsheet: '', cakupan_tab: 'SEMUA', kolom_hasil_ai: 'AUTO', instruksi_ai: '' }, a);
    const dg = dialog({ judul: v.id ? 'Edit aplikasi' : 'Tambah aplikasi', lebar: true, isi: `<form class="panel" style="border:0;padding:0" id="fApp"><div id="pratinjau"></div>
    <div class="dua"><label>Nama<input name="nama" value="${esc(v.nama)}" maxlength="80"></label><label>Divisi<input name="divisi" value="${esc(v.divisi)}" maxlength="60"></label></div>
    <label>Deskripsi<input name="deskripsi" value="${esc(v.deskripsi)}" maxlength="240"></label><label>Alamat aplikasi (https)<input name="url" value="${esc(v.url)}" type="url"></label>
    <div class="dua"><label>Perusahaan<select name="id_perusahaan"><option value="">- pilih -</option>${opsi(d.perusahaan.map(p => [p.id, p.nama]), v.id_perusahaan)}</select></label><label>Ikon<select name="ikon">${opsi(['dompet', 'medali', 'arsip', 'kotak', 'orang', 'kalender', 'grafik', 'toko', 'buku', 'gedung'].map(x => [x, x]), v.ikon)}</select></label></div>
    <div class="dua"><label>Warna unik<input type="color" name="warna" value="${amanWarna(v.warna)}"></label><label>Tampil di portal<select name="tampil">${opsi([['ya', 'Ya'], ['tidak', 'Tidak']], v.tampil)}</select></label></div>
    <h3>AI Agent</h3><div class="dua"><label>Pantau dengan AI<select name="ai_aktif">${opsi([['ya', 'Ya'], ['tidak', 'Tidak']], v.ai_aktif)}</select></label><label>ID atau link spreadsheet<input name="id_spreadsheet" value="${esc(v.id_spreadsheet)}"></label></div>
    <div class="baris"><input id="qDrive" placeholder="Nama spreadsheet di Drive" style="flex:1;width:auto"><button type="button" class="btn" id="bDrive">${ik('cari')}Cari di Google Drive</button></div><div id="hDrive" class="baris"></div>
    <div class="dua"><label>Tab yang dipantau (SEMUA atau pisah koma)<input name="cakupan_tab" value="${esc(v.cakupan_tab)}"></label><label>Kolom hasil AI (AUTO = "Catatan AI")<input name="kolom_hasil_ai" value="${esc(v.kolom_hasil_ai)}"></label></div>
    <label>Instruksi untuk AI<textarea name="instruksi_ai">${esc(v.instruksi_ai)}</textarea></label></form>`, kaki: '<button class="btn" data-x>Batal</button><button class="btn utama" id="bSimpan">Simpan</button>' });
    const f = $('#fApp', dg.el);
    const lihat = () => { const x = bidang(f); $('#pratinjau', dg.el).innerHTML = `<div style="max-width:340px">${Publik.data ? Publik.kartu(Object.assign({ id: 'x' }, x, { url: '' }), false) : ''}</div>`; };
    if (!Publik.data) Publik.data = { aplikasi: [], perusahaan: d.perusahaan, tampilan: d.terbit, jadwalPerHari: 0 };
    f.oninput = lihat; lihat();
    $('#bDrive', dg.el).onclick = async () => {
      const h = $('#hDrive', dg.el); h.textContent = 'Mencari…';
      const r = await api('drive.cari', { q: $('#qDrive', dg.el).value });
      h.innerHTML = r.success ? r.data.map(x => `<button type="button" class="btn kecil" data-sid="${esc(x.id)}">${esc(x.nama)}</button>`).join('') || 'Tidak ditemukan.' : esc(r.message);
      h.onclick = e => { const b = e.target.closest('[data-sid]'); if (b) { f.id_spreadsheet.value = b.dataset.sid; f.ai_aktif.value = 'ya'; h.textContent = 'Terpilih: ' + b.textContent; } };
    };
    $('#bSimpan', dg.el).onclick = () => {
      const x = bidang(f); if (!x.nama.trim()) return toast('Nama aplikasi wajib diisi.', 'bad'); if (!/https:\/\/\S+/.test(x.url)) return toast('Alamat aplikasi harus diawali https://', 'bad');
      const id = v.id || 'baru-' + Math.random().toString(36).slice(2), rec = Object.assign({}, x, { id, ai_aktif: x.id_spreadsheet ? x.ai_aktif : 'tidak' });
      dg.tutup();
      this.cepat('app.simpan', Object.assign({}, x, { id: v.id || '' }), d => { const i = d.aplikasi.findIndex(a => a.id === id); if (i < 0) d.aplikasi.push(rec); else Object.assign(d.aplikasi[i], rec); },
        { sementara: v.id ? '' : id, pesan: x.nama + ' tersimpan.', gagal: () => this.editorApp(Object.assign({}, rec, { id: v.id || '' })),
          lalu: r => { const a = this.app(r.data.id); if (a) { Object.assign(a, r.data.rec); this.segarkanLayar(); } if (r.data.periksa) this.periksaBaru(r.data.id); } });
    };
  },

  h_studio() { return Studio.html(); },
  editorPer(p, klien) {
    const v = Object.assign({ nama: '', logo: '', tampil: 'ya', urutan: (klien ? this.d.klien || [] : this.d.perusahaan).length + 1 }, p), sebut = klien ? 'klien' : 'perusahaan'; let logo = v.logo;
    const dg = dialog({ judul: (v.id ? 'Edit ' : 'Tambah ') + sebut, isi: `<form class="panel" style="border:0;padding:0" id="fPer"><label>Nama<input name="nama" value="${esc(v.nama)}"></label>
      <label>Logo (PNG atau JPEG)<input type="file" id="berkas" accept="image/png,image/jpeg"></label><div><span class="pelat" id="lihatLogo"></span></div>
      <div class="dua"><label>Urutan<input type="number" name="urutan" value="${esc(v.urutan)}"></label><label>Tampil<select name="tampil">${opsi([['ya', 'Ya'], ['tidak', 'Tidak']], v.tampil)}</select></label></div></form>`, kaki: '<button class="btn" data-x>Batal</button><button class="btn utama" id="bSimpan">Simpan</button>' });
    const lihat = () => $('#lihatLogo', dg.el).innerHTML = amanLogo(logo) ? `<img src="${esc(logo)}" alt="Logo" style="height:48px;max-width:200px">` : 'Belum ada logo';
    lihat();
    $('#berkas', dg.el).onchange = async e => {
      const x = e.target.files[0]; if (!x) return;
      if (!/^image\/(png|jpeg)$/.test(x.type)) return toast('Hanya PNG atau JPEG.', 'bad');
      try { logo = await kecilkan(x); lihat(); } catch (err) { toast(err.message, 'bad'); }
    };
    $('#bSimpan', dg.el).onclick = () => {
      const x = bidang($('#fPer', dg.el)), k = klien ? 'klien' : 'perusahaan'; if (!x.nama.trim()) return toast('Nama wajib diisi.', 'bad');
      const id = v.id || 'baru-' + Math.random().toString(36).slice(2), rec = Object.assign({}, x, { id, logo }), kirim = Object.assign({}, x, { id: v.id || '' });
      if (!v.id || logo !== p.logo) kirim.logo = logo;                 // logo lama tidak perlu dikirim ulang
      dg.tutup();
      this.cepat(klien ? 'klien.simpan' : 'per.simpan', kirim, d => { d[k] = (d[k] || []).filter(q => q.id !== id).concat(rec).sort((a, b) => a.urutan - b.urutan); },
        { sementara: v.id ? '' : id, pesan: x.nama + ' tersimpan.', gagal: () => this.editorPer(Object.assign({}, rec, { id: v.id || '' }), klien) });
    };
  },

  h_ai() {
    const a = this.d.agen, jam = jamDua(a.jadwal);
    return `<div class="panel"><h3>Konsol perintah</h3><div class="baris">${['pantau sekarang', 'audit', 'patroli', 'jadwal 7, 12 dan 18.30', 'berapa jumlah data uji kompetensi?'].map(x => `<button class="btn kecil" data-contoh="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <form data-form="perintah" class="baris"><input id="perintah" placeholder="Tulis perintah atau pertanyaan…" style="flex:1;width:auto" aria-label="Perintah"><button class="btn utama">Kirim</button></form>${this.jawaban ? `<div class="jawab">${esc(this.jawaban)}</div>` : ''}</div>
    <form class="panel" data-form="agen"><h3>Jadwal otomatis</h3><div class="dua"><label>Berapa kali sehari<select id="jamKali">${opsi(Array.from({ length: 12 }, (_, i) => [i + 1, i + 1 + ' kali']), jam.length)}</select></label><label>Status<select name="aktif">${opsi([['ya', 'Aktif'], ['tidak', 'Nonaktif (manual saja)']], a.aktif)}</select></label></div>
    <b>Jam berjalan (WIB)</b><div class="baris" id="jamDaftar">${jam.map((x, i) => `<input type="time" name="jam" value="${x}" required aria-label="Jam ke-${i + 1}" style="width:150px">`).join('')}</div><p class="redup">Google menjalankannya sekitar 15 menit sebelum atau sesudah jam yang dipilih. Semakin sering, semakin banyak kuota AI terpakai.</p>
    <div class="dua"><label>Baris per batch<input type="number" min="5" max="50" name="ukuran_batch" value="${esc(a.ukuran_batch)}"></label><label>Email peringatan<input type="email" name="email_peringatan" value="${esc(a.email_peringatan)}"></label></div>
    <div class="baris"><button class="btn utama">Simpan jadwal</button><button type="button" class="btn" data-do="pantau">Jalankan Sekarang</button></div></form>
    <div class="panel"><h3>Penyedia AI dan model</h3><div id="panelAi"></div></div>`;
  },
  h_perbaikan() {
    const d = this.d, w = { Tinggi: 'gagal', Sedang: 'tunggu', Rendah: 'ok' };
    return `<div class="panel"><div class="baris"><button class="btn utama" data-do="semua">${ik('alat')}PERBAIKI SEMUA ERROR</button><button class="btn utama" data-do="pulihkan">${ik('perisai')}PULIHKAN &amp; OPTIMALKAN SISTEM</button></div>
    <p class="redup">Rekam struktur resmi saat database dalam keadaan benar. Formula, kolom, format, dan dropdown hanya dipulihkan dari rekaman itu.</p><div id="progres" class="baris" role="status"></div></div>
    <div class="panel"><div class="baris">${this.pilihDb('dbPilih')}<button class="btn" data-do="rekam">Rekam struktur resmi</button></div><div class="baris"><button class="btn utama" data-do="audit">Audit data</button><button class="btn" data-do="backup">Backup sekarang</button><button class="btn" data-do="rapikan">Rapikan judul tabel</button></div>
    <p class="redup">Temuan dibuat dengan aturan tetap. Nilai yang sudah ada hanya diubah setelah Anda menyetujui, dan dicadangkan lebih dulu.</p></div>
    <div class="panel"><h3>Temuan (${d.antrean.length})</h3><div class="gulir"><table><thead><tr><th><input type="checkbox" id="semua" aria-label="Pilih semua"></th><th>Aplikasi · lokasi</th><th>Jenis</th><th>Nilai lama</th><th>Usulan</th><th>Risiko</th></tr></thead><tbody>
    ${d.antrean.map(x => `<tr><td>${x.status === 'Menunggu' ? `<input type="checkbox" data-temuan="${esc(x.id)}" aria-label="Pilih">` : ''}<br><span class="badge ${(STATUS[x.status] || [])[1] || ''}">${esc((STATUS[x.status] || [x.status])[0])}</span></td><td>${esc(this.namaApp(x.id_aplikasi))}<br><span class="redup">${esc(x.lokasi)}</span></td><td>${esc(x.jenis)}</td><td style="white-space:pre-wrap">${esc(x.nilai_lama)}</td><td>${x.jenis === 'Kolom tanpa judul' ? `<input data-usul="${esc(x.id)}" placeholder="Tulis nama kolom" aria-label="Nama kolom">` : esc(x.usulan)}</td><td><span class="badge ${w[x.risiko] || ''}">${esc(x.risiko)}</span></td></tr>`).join('') || kosong(6, 'Belum ada temuan. Tekan "Audit data".')}</tbody></table></div>
    <div class="baris"><button class="btn utama" data-do="setujui">Setujui dan perbaiki</button><button class="btn" data-do="tolak">Tolak</button></div></div>
    <div class="panel"><h3>Backup dan rollback</h3><div class="gulir"><table><thead><tr><th>Waktu</th><th>Sumber</th><th>Status</th><th></th></tr></thead><tbody>
    ${d.backup.map(b => `<tr><td>${tgl(b.waktu)}</td><td>${esc(b.sumber)}</td><td><span class="badge ${b.status === 'Bisa dibatalkan' ? 'ok' : ''}">${esc(b.status)}</span></td><td><div class="baris"><a class="btn kecil" target="_blank" rel="noopener" href="https://drive.google.com/file/d/${encodeURIComponent(b.id_berkas_drive)}/view">Berkas</a>${b.status === 'Bisa dibatalkan' ? `<button class="btn kecil bahaya" data-do="rollback" data-id="${esc(b.id)}">Rollback</button>` : ''}</div></td></tr>`).join('') || kosong(4, 'Belum ada backup.')}</tbody></table></div></div>`;
  },
  tabelLog(kol, rows) { return `<div class="gulir"><table><thead><tr>${kol.map(k => `<th>${k[1]}</th>`).join('')}</tr></thead><tbody class="tlog">${rows.map(r => `<tr>${kol.map(k => `<td>${k[0] === 'waktu' ? tgl(r.waktu) : k[0] === 'tingkat' ? `<span class="badge ${r.tingkat === 'KRITIS' ? 'gagal' : r.tingkat === 'PERINGATAN' ? 'tunggu' : ''}">${esc(r.tingkat)}</span>` : k[0] === 'id_aplikasi' ? esc(this.namaApp(r[k[0]])) : esc(r[k[0]])}</td>`).join('')}</tr>`).join('') || kosong(kol.length, 'Belum ada catatan.')}</tbody></table></div>`; },
  h_keamanan() { return `<div class="panel"><button class="btn utama" data-do="patroli" style="justify-self:start">${ik('perisai')}Patroli Sekarang</button><p class="redup">Mencari rumus berbahaya, injeksi skrip, dan akun admin baru.</p>${this.tabelLog([['waktu', 'Waktu'], ['jenis', 'Jenis'], ['tingkat', 'Tingkat'], ['keterangan', 'Keterangan']], this.d.logAman)}</div>`; },
  h_laporan() {
    return `<div class="panel"><div class="baris"><input id="saringLog" placeholder="Saring catatan…" style="flex:1;width:auto" aria-label="Saring"><button class="btn" data-do="csv">Unduh CSV</button></div><h3>Aktivitas AI dan pengaturan</h3>${this.tabelLog([['waktu', 'Waktu'], ['id_aplikasi', 'Aplikasi'], ['aksi', 'Aksi'], ['hasil', 'Hasil']], this.d.logAi)}
    <h3>Riwayat audit dan perbaikan</h3>${this.tabelLog([['waktu', 'Waktu'], ['mode', 'Mode'], ['status', 'Status'], ['ringkas', 'Ringkasan']], this.d.riwayat)}</div>`;
  },

  async lakukan(nama, id, tombol) {
    const d = this.d, db = () => ($('#dbPilih') || {}).value || '', punyaDb = i => d.aplikasi.filter(a => a.id_spreadsheet && (!i || a.id === i));
    if (tombol) tombol.disabled = true;
    try {
      if (nama === 'muatUlang') { this.d = null; await this.buka(); }
      else if (nama === 'lupa') { this.langkahReset = 1; this.layarReset(); }
      else if (nama === 'logout') { this.lupakan(); this.jawaban = ''; this.layarMasuk(); }
      else if (nama === 'ciut') { const c = $('.admin').classList.toggle('ciut'); simpanLokal('shk_ciut', c); }
      else if (nama === 'klienBaru') this.editorPer({}, true);
      else if (nama === 'klienUbah') this.editorPer((d.klien || []).find(p => p.id === id), true);
      else if (nama === 'klienHapus') { if (await tanya('Hapus klien ini?', 'Hapus', true)) this.cepat('klien.hapus', { id }, x => { x.klien = x.klien.filter(a => a.id !== id); }, { pesan: 'Klien dihapus.' }); }
      else if (nama === 'akun') this.editorAkun();
      else if (nama === 'appBaru') this.editorApp({});
      else if (nama === 'appUbah') this.editorApp(this.app(id));
      else if (nama === 'appGanda') { const a = this.app(id); this.editorApp(Object.assign({}, a, { id: '', nama: a.nama + ' (salinan)', tampil: 'tidak' })); }
      else if (nama === 'appHapus') { if (await tanya(`Hapus <b>${esc(this.namaApp(id))}</b> dari portal? Data di aplikasi itu tidak disentuh.`, 'Hapus', true)) this.cepat('app.hapus', { id }, x => { x.aplikasi = x.aplikasi.filter(a => a.id !== id); }, { pesan: 'Aplikasi dihapus dari portal.' }); }
      else if (nama === 'perBaru') this.editorPer({});
      else if (nama === 'perUbah') this.editorPer(d.perusahaan.find(p => p.id === id));
      else if (nama === 'perHapus') { if (d.aplikasi.some(a => a.id_perusahaan === id)) toast('Masih dipakai aplikasi. Pindahkan aplikasinya dulu.', 'bad'); else if (await tanya(`Hapus <b>${esc(this.namaPer(id))}</b>?`, 'Hapus', true)) this.cepat('per.hapus', { id }, x => { x.perusahaan = x.perusahaan.filter(a => a.id !== id); }, { pesan: 'Perusahaan dihapus.' }); }
      else if (nama === 'backup') await this.tugas('Backup', 'backup', punyaDb(db()));
      else if (nama === 'audit') await this.tugas('Audit data', 'audit', punyaDb(db()));
      else if (nama === 'rapikan') { if (!db()) toast('Pilih satu aplikasi dulu.', 'warn'); else await this.aksi('rapikan', { id: db() }, { lama: true }); }
      else if (nama === 'rekam') { if (await tanya('Rekam kondisi database saat ini sebagai struktur yang benar? Data tidak diubah.', 'Rekam')) await this.aksi('struktur.rekam', { id: db() }, { lama: true }); }
      else if (nama === 'semua') { if (await tanya('Semua database diperiksa ulang. Yang aman (formula, format, dropdown, kolom yang hilang) langsung dijalankan setelah salinan dibuat. Perubahan pada nilai yang sudah ada tetap menunggu persetujuan Anda.', 'Perbaiki semua')) { await this.tugas('Periksa ulang', 'audit', punyaDb('')); await this.proses('perbaiki.semua', { sudahAudit: true }); } }
      else if (nama === 'pulihkan') await this.proses('pulihkan');
      else if (nama === 'patroli') await this.tugas('Patroli keamanan', 'patroli', punyaDb(''));
      else if (nama === 'pantau') await this.tugas('AI memeriksa data', 'agen.pantau', punyaDb('').filter(a => a.ai_aktif === 'ya'));
      else if (nama === 'setujui' || nama === 'tolak') {
        const ids = $$('[data-temuan]:checked').map(c => c.dataset.temuan);
        if (!ids.length) toast('Centang temuan dulu.', 'warn');
        else if (nama === 'tolak' || await tanya(`${ids.length} sel akan diubah di data asli. Nilai lama dicadangkan dulu dan bisa dibatalkan.`, 'Setujui dan perbaiki')) await this.aksi('audit.setujui', { ids, tolak: nama === 'tolak', usulan: Object.fromEntries($$('[data-usul]').map(x => [x.dataset.usul, x.value.trim()])) }, { lama: true });
      }
      else if (nama === 'rollback') { if (await tanya('Kembalikan nilai lama dari backup ini?', 'Rollback', true)) await this.aksi('rollback', { id }, { lama: true }); }
      else if (nama === 'ekspor') { const r = await api('ekspor'); if (r.success) unduh('pengaturan-portal.json', JSON.stringify(r.data, null, 2), 'application/json'); else toast(r.message, 'bad'); }
      else if (nama === 'impor') this.impor();
      else if (nama === 'migrasi') this.migrasi();
      else if (nama === 'csv') {
        const aman = v => { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
        const rows = [['waktu', 'sumber', 'aplikasi', 'aksi', 'isi']].concat(d.logAi.map(x => [x.waktu, 'AI', this.namaApp(x.id_aplikasi), x.aksi, x.hasil]), d.logAman.map(x => [x.waktu, 'Keamanan', '', x.jenis, x.keterangan]), d.riwayat.map(x => [x.waktu, 'Perbaikan', '', x.mode, x.ringkas]));
        unduh('laporan-shakta.csv', '\ufeff' + rows.map(r => r.map(aman).join(',')).join('\r\n'), 'text/csv');
      }
    } finally { if (tombol && tombol.isConnected) tombol.disabled = false; }
  },
  /* proses panjang: status dibaca berkala selama server bekerja */
  async proses(nama, data) {
    let jalan = true;
    const pantau = async () => {
      while (jalan) {
        await new Promise(r => setTimeout(r, 3000));
        const r = jalan && await api('progres', {}, { diam: true }), el = $('#progres');
        if (jalan && r && r.success && r.data && el) el.innerHTML = `${lencana(r.data.fase)} <span>${esc(r.data.info)}</span>`;
      }
    };
    if ($('#progres')) $('#progres').innerHTML = lencana('Analyzing'); pantau();
    const r = await this.aksi(nama, data || {}, { lama: true }); jalan = false;
    if (r.success) this.laporan(r.data);
  },
  laporan(x) {
    const l = x.laporan, angka = [['ditemukan', 'Total error ditemukan'], ['diperbaiki', 'Total diperbaiki'], ['belum', 'Belum diperbaiki'], ['fungsi', 'Fungsi dipulihkan'], ['formula', 'Formula diperbaiki'], ['kolom', 'Kolom dipulihkan'], ['baris', 'Baris/kotak diperbaiki'], ['ujiLulus', 'Pengujian berhasil'], ['ujiGagal', 'Pengujian gagal']];
    dialog({ judul: 'Laporan hasil', lebar: true, isi: `<div class="panel" style="border:0;padding:0"><div>${lencana(x.status)}</div><div class="metrik-baris">${angka.map(a => `<div class="metrik"><b>${l[a[0]] + (a[0] === 'ujiGagal' ? l.gagal : 0)}</b><span>${a[1]}</span></div>`).join('')}</div>
      ${x.konfirmasi ? `<p>${x.konfirmasi} perubahan berisiko menunggu persetujuan Anda di daftar Temuan. Centang, lalu tekan "Setujui dan perbaiki".</p>` : ''}
      ${x.tanpaStruktur && x.tanpaStruktur.length ? `<p>Struktur resmi belum direkam: ${esc(x.tanpaStruktur.join(', '))}. Formula, kolom, format, dan dropdown database itu belum diperiksa.</p>` : ''}
      ${x.hasil ? `<div class="gulir"><table><thead><tr><th>Pemeriksaan</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>${x.hasil.map(h => `<tr><td>${esc(h.nama)}</td><td>${lencana(h.status)}</td><td>${esc(h.ket)}</td></tr>`).join('')}</tbody></table></div>` : ''}</div>`, kaki: '<button class="btn utama" data-x>Tutup</button>' });
  },
  /* pekerjaan berat dikerjakan per aplikasi secara bersamaan; layar tetap bisa dipakai */
  async tugas(judul, aksi, daftar) {
    if (!daftar.length) { toast('Belum ada aplikasi yang terhubung ke spreadsheet.', 'warn'); return []; }
    const k = document.createElement('div'); k.className = 'tugas'; k.setAttribute('role', 'status');
    k.innerHTML = `<b>${esc(judul)}</b>${daftar.map((a, i) => `<div data-t="${i}"><i class="putaran"></i><span>${esc(a.nama)}</span><small>Berjalan…</small></div>`).join('')}`;
    $('#tugas').appendChild(k);
    const hasil = await Promise.all(daftar.map(async (a, i) => {
      const b = $(`[data-t="${i}"]`, k); let r, total = 0;
      for (let n = 0; n < 6; n++) {
        r = await api(aksi, { id: a.id, _ringkas: true }, { lama: true, diam: true });
        const x = r.data; if (x && x.total) total += x.total;
        if (!r.success || !x || !x.sisa || x.pesan || !x.total) break;      // sisa baris dilanjutkan otomatis
        $('small', b).textContent = total + ' baris selesai, sisa ' + x.sisa;
      }
      b.className = r.success && !(r.data && r.data.pesan) ? 'beres' : 'gagal'; $('small', b).textContent = total && !r.data.pesan ? total + ' baris diperiksa.' : r.message; return r;
    }));
    await this.segarkanData();
    setTimeout(() => k.remove(), hasil.every(r => r.success) ? 9000 : 25000); k.onclick = () => k.remove();
    return hasil;
  },
  async periksaBaru(id) {
    const a = this.d.aplikasi.filter(x => x.id === id); if (!a.length) return;
    toast('Data ' + a[0].nama + ' langsung diperiksa.');
    await this.tugas('Periksa kolom dan data', 'audit', a);
    if (a[0].ai_aktif === 'ya' && this.d && this.d.kunciAi) await this.tugas('AI memeriksa data', 'agen.pantau', a);
  },
  editorAkun() {
    const dg = dialog({ judul: 'Ganti username atau kata sandi', isi: `<form class="panel" style="border:0;padding:0" id="fAkun"><label>Username<input name="username" value="${esc(this.d.username)}" autocomplete="username"></label><label>Kata sandi lama<input type="password" name="sandiLama" autocomplete="current-password"></label><label>Kata sandi baru (kosongkan bila tetap)<input type="password" name="sandiBaru" autocomplete="new-password"></label></form>`, kaki: '<button class="btn utama" id="bSimpan">Simpan</button>' });
    $('#bSimpan', dg.el).onclick = async () => { const r = await api('auth.ganti', bidang($('#fAkun', dg.el))); toast(r.message, r.success ? 'ok' : 'bad'); if (r.success) { Sesi.token = r.data.token; this.terima(r.admin); dg.tutup(); } };
  },
  impor() {
    const dg = dialog({ judul: 'Pulihkan pengaturan portal', isi: '<p class="redup">Daftar aplikasi, perusahaan, dan tampilan akan diganti.</p><input type="file" id="bk" accept="application/json">' });
    $('#bk', dg.el).onchange = async e => {
      let data; try { data = JSON.parse(await e.target.files[0].text()); } catch (x) { return toast('Berkas bukan cadangan yang benar.', 'bad'); }
      const r = await this.aksi('impor', { data }); if (r.success) dg.tutup();
    };
  },
  migrasi() {
    const dg = dialog({ judul: 'Pindahkan dari aplikasi lama', isi: '<p class="redup">Database lama hanya dibaca. Aplikasi yang dipindahkan masuk dalam keadaan tersembunyi.</p><label>Link spreadsheet database LAMA<input id="lama"></label><p id="hm" class="redup"></p>', kaki: '<button class="btn" data-j="0">Pindai dulu</button><button class="btn utama" data-j="1">Pindahkan</button>' });
    $$('[data-j]', dg.el).forEach(b => b.onclick = async () => {
      const r = await this.aksi('migrasi', { sumber: $('#lama', dg.el).value, jalankan: b.dataset.j === '1' });
      if (r.success) $('#hm', dg.el).textContent = (r.data.baru.join(', ') || 'Tidak ada aplikasi baru') + ` · ${r.data.lewati} dilewati`;
    });
  }
};
window.Admin = Admin;

/* Logo diperkecil di browser sampai muat dalam satu sel Sheets. */
async function kecilkan(file) {
  const gbr = await createImageBitmap(file);
  // logo tampil paling besar 48 piksel: 240 piksel sudah tajam, dan berkas kecil jauh lebih cepat disimpan
  let tipe = 'image/jpeg';
  if (file.type === 'image/png') { const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d'); x.drawImage(gbr, 0, 0, 40, 40); if (x.getImageData(0, 0, 40, 40).data.some((n, i) => i % 4 === 3 && n < 250)) tipe = 'image/png'; }
  for (const [sisi, batas] of [[240, 24000], [200, 24000], [160, 30000], [120, 48000], [80, 48000]]) {
    const s = Math.min(1, sisi / Math.max(gbr.width, gbr.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(gbr.width * s)); c.height = Math.max(1, Math.round(gbr.height * s));
    c.getContext('2d').drawImage(gbr, 0, 0, c.width, c.height);
    const u = c.toDataURL(tipe, .85);
    if (u.length < batas) return u;
  }
  throw new Error('Logo terlalu besar. Gunakan gambar yang lebih sederhana.');
}
function unduh(nama, isi, tipe) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: tipe })); a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

document.addEventListener('click', e => {
  if (!location.hash.startsWith('#/admin')) return;
  const m = e.target.closest('[data-menu]'); if (m) { Admin.menu = m.dataset.menu; Admin.gambar(); window.scrollTo(0, 0); return; }
  const b = e.target.closest('[data-do]'); if (b) return Admin.lakukan(b.dataset.do, b.dataset.id, b);
  const c = e.target.closest('[data-contoh]'); if (c) { $('#perintah').value = c.dataset.contoh; $('#perintah').focus(); return; }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'jamKali') {
    const k = $('#jamDaftar'), n = +el.value; while (k.children.length > n) k.lastChild.remove();
    const ada = $$('input', k).map(x => x.value), usul = ['07:00', '15:00', '12:00', '18:00', '09:00', '20:00', '10:30', '13:30', '16:30', '06:00', '22:00', '00:30'].filter(x => !ada.includes(x));
    while (k.children.length < n) { const x = document.createElement('input'); x.type = 'time'; x.name = 'jam'; x.required = true; x.value = usul.shift(); x.style.width = '150px'; k.appendChild(x); }
  }
  else if (el.dataset.tampil) { const id = el.dataset.tampil, tampil = el.checked ? 'ya' : 'tidak'; Admin.cepat('app.tampil', { id, tampil }, d => { d.aplikasi.find(a => a.id === id).tampil = tampil; }, { tanpaGambar: true }); }
  else if (el.dataset.posisi) { const ids = Admin.d.aplikasi.map(a => a.id).filter(i => i !== el.dataset.posisi); ids.splice(Math.max(0, (+el.value || 1) - 1), 0, el.dataset.posisi); Admin.urutkan(ids); }
  else if (el.id === 'kolom') { const v = el.value; if (Studio.m) Studio.m.kolom = v; Admin.cepat('tampilan.simpan', { nilai: { kolom: v }, terbitkan: false }, d => { d.draf.kolom = v; }, { tanpaGambar: true, lalu: () => toast('Tekan "Terbitkan" di Studio agar pengunjung melihatnya.', 'warn') }); }
  else if (el.id === 'semua') $$('[data-temuan]').forEach(c => c.checked = el.checked);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'saringApp') $$('#tbApp tr').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(el.value.toLowerCase()));
  if (el.id === 'saringLog') $$('.tlog tr').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(el.value.toLowerCase()));
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-form]'); e.preventDefault(); if (!f) return;
  const j = f.dataset.form;
  if (j === 'masuk' || j === 'buat' || j === 'reset') return Admin.kirimMasuk(j, f);
  if (j === 'agen') { const v = bidang(f); return Admin.aksi('agen.simpan', Object.assign(v, { jadwal: new FormData(f).getAll('jam').filter(Boolean).join(',') })); }
  if (j === 'perintah') {
    const b = $('button', f); b.disabled = true;
    const r = await api('agen.perintah', { teks: $('#perintah').value }, { lama: true });
    Admin.jawaban = r.success ? (r.data ? r.data.jawaban : r.message) : r.message;
    if (r.admin) Admin.terima(r.admin);
    Admin.gambar();
  }
});

/* ---------- router ---------- */
function arahkan() {
  const h = location.hash;
  if (h.startsWith('#/pratinjau')) return;            // bingkai Studio menunggu data dari halaman induk
  $('#lapis').innerHTML = '';
  if (h.startsWith('#/admin')) { Admin.buka(); return; }
  if (h && !h.startsWith('#/')) return;              // jangkar di halaman yang sama
  Publik.gambar(); Publik.segarkan(); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', arahkan);
window.addEventListener('beforeunload', e => { if (Admin.menunggu || Studio.kotor) e.preventDefault(); });
if (location.hash && !location.hash.startsWith('#/')) history.replaceState(null, '', location.pathname);
arahkan();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => { });
