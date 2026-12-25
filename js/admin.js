'use strict';
/* admin.js — masuk, reset OTP, dan panel admin. Semua data dimuat sekali; pindah menu tidak memanggil server. */
const MENU = [['ringkasan', 'Ringkasan', 'rumah'], ['aplikasi', 'Aplikasi', 'kotak'], ['studio', 'Perusahaan & Studio', 'cat'], ['ai', 'AI Agent', 'robot'], ['perbaikan', 'Perbaikan', 'alat'], ['keamanan', 'Keamanan', 'perisai'], ['laporan', 'Laporan', 'daftar']];
const TEMA = [['hutan', 'Hijau Hutan', '#1B2E22'], ['biru', 'Biru Shakta', '#14233b'], ['indigo', 'Indigo Emas', '#211e4a'], ['cokelat', 'Cokelat Arsitektur', '#3f2e20']];
const opsi = (daftar, pilih) => daftar.map(x => `<option value="${esc(x[0])}" ${String(x[0]) === String(pilih) ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
const STATUS = { Menunggu: ['Pending', 'tunggu'], Manual: ['Requires Administrator', 'link'] };
const lencana = s => `<span class="badge ${s === 'OK' || s === 'Successfully Repaired' ? 'ok' : s === 'Failed' ? 'gagal' : 'tunggu'}">${esc(s)}</span>`;
const bidang = f => Object.fromEntries(new FormData(f).entries());
const kosong = (n, t) => `<tr><td colspan="${n}" class="redup" style="text-align:center;padding:24px">${esc(t)}</td></tr>`;

const Admin = {
  d: null, menu: 'ringkasan', jawaban: '', langkahReset: 1, userReset: '', memuat: false,

  async buka() {
    if (!Sesi.token) return this.layarMasuk();
    if (this.d) return this.gambar();
    if (this.memuat) return;
    this.memuat = true;
    $('#app').innerHTML = '<div class="masuk"><div class="kerangka" style="width:min(420px,100%)"></div></div>';
    const r = await api('admin.data');
    this.memuat = false;
    if (r.success) { this.d = r.data; if (location.hash.startsWith('#/admin')) this.gambar(); }
    else if (r.code !== 'SESI') $('#app').innerHTML = `<div class="masuk"><div class="kosong">${esc(r.message)}<br><br><button class="btn utama" data-do="muatUlang">Coba lagi</button></div></div>`;
  },
  sesiHabis() { if (!Sesi.token) return; Sesi.token = ''; this.d = null; toast('Sesi berakhir. Silakan masuk lagi.', 'warn'); if (location.hash.startsWith('#/admin')) this.layarMasuk(); },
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
    if (r.success) { Sesi.token = r.data.token; this.d = r.admin; this.menu = 'ringkasan'; toast(r.message); this.gambar(); }
    else { galat.textContent = r.message; b.disabled = false; }
  },

  /* ---------- satu pintu aksi: respons membawa data terbaru ---------- */
  async aksi(nama, data, o) {
    const r = await api(nama, data, o);
    if (r.admin) { this.d = r.admin; this.gambar(); Publik.diminta = 0; Publik.segarkan(true); }
    if (r.message) toast(r.message, r.success ? 'ok' : 'bad');
    return r;
  },
  gambar() {
    if (!this.d || !location.hash.startsWith('#/admin')) return;
    document.documentElement.dataset.tema = this.d.terbit.tema;
    const y = window.scrollY;
    $('#app').innerHTML = `<div class="admin"><nav class="sisi" aria-label="Menu admin"><div class="merek"><span class="pelat"><img src="assets/logo-shakta.png" alt="Shakta Group"></span></div>
      ${MENU.map(m => `<button data-menu="${m[0]}" ${m[0] === this.menu ? 'aria-current="page"' : ''}>${ik(m[2])}${m[1]}</button>`).join('')}</nav>
      <div class="utama-admin"><div class="atas-admin"><h2>${MENU.find(m => m[0] === this.menu)[1]}</h2><div class="baris"><a class="btn kecil" href="#/">${ik('keluar')}Lihat Portal</a><button class="btn kecil" data-do="akun">Ganti Kata Sandi</button><button class="btn kecil bahaya" data-do="logout">Logout</button></div></div>
      <div class="isi">${this['h_' + this.menu]()}</div></div></div>`;
    window.scrollTo(0, y);
    if (this.menu === 'ai') AiSetup.pasang($('#panelAi'), { api: (a, p) => api(a, p), toast, ikon: n => ({ naik: ik('naik'), turun: ik('turun'), ubah: ik('edit'), hapus: ik('hapus'), tambah: ik('tambah') })[n] || ({ uji: '⚡', muat: '↻', tautan: '↗', info: 'ℹ' })[n] });
    if (this.menu === 'aplikasi') this.pasangSeret();
  },
  app: id => Admin.d.aplikasi.find(a => a.id === id),
  namaApp(id) { const a = this.app(id); return a ? a.nama : id || '-'; },
  namaPer(id) { const p = this.d.perusahaan.find(p => p.id === id); return p ? p.nama : '-'; },
  pilihDb(id) { return `<select id="${id}"><option value="">Semua aplikasi</option>${opsi(this.d.aplikasi.filter(a => a.id_spreadsheet).map(a => [a.id, a.nama]), '')}</select>`; },

  h_ringkasan() {
    const d = this.d, menunggu = d.antrean.filter(x => x.status === 'Menunggu').length;
    const cek = [['Akun admin dibuat', true, ''], ['Semua aplikasi tampil punya perusahaan', d.aplikasi.filter(a => a.tampil === 'ya').every(a => a.id_perusahaan), 'aplikasi'],
    ['Logo semua perusahaan terisi', d.perusahaan.every(p => p.logo), 'studio'], ['Database aplikasi ber-AI terhubung', d.aplikasi.some(a => a.ai_aktif === 'ya' && a.id_spreadsheet), 'aplikasi'],
    ['Kunci API AI tersimpan', d.kunciAi > 0, 'ai'], ['Jadwal AI aktif', d.agen.aktif === 'ya', 'ai'], ['Sudah pernah membuat backup', d.backup.length > 0, 'perbaikan']];
    const n = cek.filter(c => c[1]).length;
    return `<div class="metrik-baris">${[[d.aplikasi.filter(a => a.tampil === 'ya').length, 'Aplikasi tampil'], [d.aplikasi.length, 'Total aplikasi'], [menunggu, 'Menunggu persetujuan'], [d.logAman.filter(x => x.tingkat === 'KRITIS').length, 'Peringatan kritis tercatat']].map(m => `<div class="metrik"><b>${m[0]}</b><span>${m[1]}</span></div>`).join('')}</div>
    <div class="panel"><h3>Daftar periksa setup ulang (${n}/${cek.length})</h3><div class="bar"><i style="width:${n / cek.length * 100}%"></i></div>
    ${cek.map(c => `<div class="baris" style="justify-content:space-between"><span><span class="badge ${c[1] ? 'ok' : 'tunggu'}">${c[1] ? 'Selesai' : 'Belum'}</span> ${c[0]}</span>${!c[1] && c[2] ? `<button class="btn kecil" data-menu="${c[2]}">Atur</button>` : ''}</div>`).join('')}</div>
    <div class="panel"><h3>Cadangan</h3><div class="baris"><button class="btn utama" data-do="backup">Backup semua database ke Drive</button><button class="btn" data-do="ekspor">Unduh pengaturan portal</button><button class="btn" data-do="impor">Pulihkan pengaturan</button><button class="btn" data-do="migrasi">Pindahkan dari aplikasi lama</button></div>
    <p class="redup"><a href="${esc(amanUrl(d.urlDatabase))}" target="_blank" rel="noopener" style="color:var(--cream)">Buka database portal (Google Sheets)</a></p></div>`;
  },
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
    tb.ondragend = () => { if (!asal) return; asal.classList.remove('seret'); asal = null; const ids = $$('tr[data-id]', tb).map(r => r.dataset.id); if (ids.join() !== this.d.aplikasi.map(a => a.id).join()) this.aksi('app.urut', { ids }); };
  },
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
    $('#bSimpan', dg.el).onclick = async e => { const b = e.currentTarget; b.disabled = true; const r = await this.aksi('app.simpan', Object.assign(bidang(f), { id: v.id })); if (r.success) dg.tutup(); else b.disabled = false; };
  },

  h_studio() {
    const d = this.d, t = d.draf;
    const pilih = (n, l) => `<label class="cek"><input type="checkbox" name="${n}" ${t[n] === 'ya' ? 'checked' : ''}>${l}</label>`;
    return `<div class="panel"><div class="baris" style="justify-content:space-between"><h3>Perusahaan dan logo</h3><button class="btn utama kecil" data-do="perBaru">${ik('tambah')}Tambah</button></div>
    ${d.perusahaan.map(p => `<div class="baris" style="justify-content:space-between"><span class="baris"><span class="pelat" style="min-width:80px">${amanLogo(p.logo) ? `<img src="${esc(amanLogo(p.logo))}" alt="" referrerpolicy="no-referrer">` : '—'}</span><b>${esc(p.nama)}</b><span class="badge ${p.tampil === 'ya' ? 'ok' : ''}">${p.tampil === 'ya' ? 'Tampil' : 'Tersembunyi'}</span></span><span class="baris"><button class="btn kecil" data-do="perUbah" data-id="${esc(p.id)}">Edit</button><button class="btn kecil bahaya" data-do="perHapus" data-id="${esc(p.id)}">Hapus</button></span></div>`).join('')}</div>
    <form class="panel" id="fStudio"><h3>Studio Tampilan</h3><input type="hidden" name="tema" value="${esc(t.tema)}">
    <div class="tema">${TEMA.map(x => `<button type="button" data-tema-pilih="${x[0]}" aria-pressed="${t.tema === x[0]}" style="background:${x[2]}">${x[1]}</button>`).join('')}</div>
    <label>Judul<input name="judul" value="${esc(t.judul)}"></label><label>Subjudul<textarea name="subjudul">${esc(t.subjudul)}</textarea></label><label>Banner pengumuman (kosongkan bila tidak ada)<input name="banner" value="${esc(t.banner)}"></label>
    <div class="dua"><label>Kartu per baris<select name="kolom">${opsi([1, 2, 3, 4, 5, 6].map(x => [x, x]), t.kolom)}</select></label><label>Lama satu putaran logo: <span id="detik">${esc(t.kecepatan)}</span> detik<input type="range" name="kecepatan" min="8" max="90" value="${esc(t.kecepatan)}"></label></div>
    <div class="baris">${pilih('hero', 'Bagian hero')}${pilih('logo_berjalan', 'Logo berjalan')}${pilih('statistik', 'Angka ringkas')}</div>
    <div class="baris"><button type="button" class="btn" data-do="pratinjau">Pratinjau draf</button><button type="button" class="btn" data-do="draf">Simpan Draf</button><button type="button" class="btn utama" data-do="terbit">Terbitkan</button></div></form>`;
  },
  nilaiStudio() { const f = $('#fStudio'), v = bidang(f); ['hero', 'logo_berjalan', 'statistik'].forEach(k => v[k] = f[k].checked ? 'ya' : 'tidak'); return v; },
  editorPer(p) {
    const v = Object.assign({ nama: '', logo: '', tampil: 'ya', urutan: this.d.perusahaan.length + 1 }, p); let logo = v.logo;
    const dg = dialog({ judul: v.id ? 'Edit perusahaan' : 'Tambah perusahaan', isi: `<form class="panel" style="border:0;padding:0" id="fPer"><label>Nama<input name="nama" value="${esc(v.nama)}"></label>
      <label>Logo (PNG atau JPEG)<input type="file" id="berkas" accept="image/png,image/jpeg"></label><div><span class="pelat" id="lihatLogo"></span></div>
      <div class="dua"><label>Urutan<input type="number" name="urutan" value="${esc(v.urutan)}"></label><label>Tampil<select name="tampil">${opsi([['ya', 'Ya'], ['tidak', 'Tidak']], v.tampil)}</select></label></div></form>`, kaki: '<button class="btn" data-x>Batal</button><button class="btn utama" id="bSimpan">Simpan</button>' });
    const lihat = () => $('#lihatLogo', dg.el).innerHTML = amanLogo(logo) ? `<img src="${esc(logo)}" alt="Logo" style="height:48px;max-width:200px">` : 'Belum ada logo';
    lihat();
    $('#berkas', dg.el).onchange = async e => {
      const x = e.target.files[0]; if (!x) return;
      if (!/^image\/(png|jpeg)$/.test(x.type)) return toast('Hanya PNG atau JPEG.', 'bad');
      try { logo = await kecilkan(x); lihat(); } catch (err) { toast(err.message, 'bad'); }
    };
    $('#bSimpan', dg.el).onclick = async () => { const r = await this.aksi('per.simpan', Object.assign(bidang($('#fPer', dg.el)), { id: v.id, logo })); if (r.success) dg.tutup(); };
  },

  h_ai() {
    const a = this.d.agen, jam = String(a.jadwal).split(',');
    return `<div class="panel"><h3>Konsol perintah</h3><div class="baris">${['pantau sekarang', 'audit', 'patroli', 'jadwal 7 dan 15', 'berapa jumlah data uji kompetensi?'].map(x => `<button class="btn kecil" data-contoh="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <form data-form="perintah" class="baris"><input id="perintah" placeholder="Tulis perintah atau pertanyaan…" style="flex:1;width:auto" aria-label="Perintah"><button class="btn utama">Kirim</button></form>${this.jawaban ? `<div class="jawab">${esc(this.jawaban)}</div>` : ''}</div>
    <form class="panel" data-form="agen"><h3>Jadwal otomatis (2 kali sehari)</h3><div class="dua"><label>Jam pertama (WIB)<input type="number" min="0" max="23" name="j1" value="${esc(jam[0])}"></label><label>Jam kedua (WIB)<input type="number" min="0" max="23" name="j2" value="${esc(jam[1] || '')}"></label>
    <label>Baris per batch<input type="number" min="5" max="50" name="ukuran_batch" value="${esc(a.ukuran_batch)}"></label><label>Email peringatan<input type="email" name="email_peringatan" value="${esc(a.email_peringatan)}"></label><label>Status<select name="aktif">${opsi([['ya', 'Aktif'], ['tidak', 'Nonaktif (manual saja)']], a.aktif)}</select></label></div>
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
    ${d.antrean.map(x => `<tr><td>${x.status === 'Menunggu' ? `<input type="checkbox" data-temuan="${esc(x.id)}" aria-label="Pilih">` : ''}<br><span class="badge ${(STATUS[x.status] || [])[1] || ''}">${esc((STATUS[x.status] || [x.status])[0])}</span></td><td>${esc(this.namaApp(x.id_aplikasi))}<br><span class="redup">${esc(x.lokasi)}</span></td><td>${esc(x.jenis)}</td><td style="white-space:pre-wrap">${esc(x.nilai_lama)}</td><td>${esc(x.usulan)}</td><td><span class="badge ${w[x.risiko] || ''}">${esc(x.risiko)}</span></td></tr>`).join('') || kosong(6, 'Belum ada temuan. Tekan "Audit data".')}</tbody></table></div>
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
    const d = this.d, db = () => ($('#dbPilih') || {}).value || '';
    if (tombol) tombol.disabled = true;
    try {
      if (nama === 'muatUlang') { this.d = null; await this.buka(); }
      else if (nama === 'lupa') { this.langkahReset = 1; this.layarReset(); }
      else if (nama === 'logout') { Sesi.token = ''; this.d = null; this.jawaban = ''; this.layarMasuk(); }
      else if (nama === 'akun') this.editorAkun();
      else if (nama === 'appBaru') this.editorApp({});
      else if (nama === 'appUbah') this.editorApp(this.app(id));
      else if (nama === 'appGanda') { const a = this.app(id); this.editorApp(Object.assign({}, a, { id: '', nama: a.nama + ' (salinan)', tampil: 'tidak' })); }
      else if (nama === 'appHapus') { if (await tanya(`Hapus <b>${esc(this.namaApp(id))}</b> dari portal? Data di aplikasi itu tidak disentuh.`, 'Hapus', true)) await this.aksi('app.hapus', { id }); }
      else if (nama === 'perBaru') this.editorPer({});
      else if (nama === 'perUbah') this.editorPer(d.perusahaan.find(p => p.id === id));
      else if (nama === 'perHapus') { if (await tanya(`Hapus <b>${esc(this.namaPer(id))}</b>?`, 'Hapus', true)) await this.aksi('per.hapus', { id }); }
      else if (nama === 'draf' || nama === 'terbit') await this.aksi('tampilan.simpan', { nilai: this.nilaiStudio(), terbitkan: nama === 'terbit' });
      else if (nama === 'pratinjau') this.pratinjau(this.nilaiStudio());
      else if (nama === 'backup') await this.aksi('backup', { id: db() }, { lama: true });
      else if (nama === 'audit') await this.aksi('audit', { id: db() }, { lama: true });
      else if (nama === 'rapikan') { if (!db()) toast('Pilih satu aplikasi dulu.', 'warn'); else await this.aksi('rapikan', { id: db() }, { lama: true }); }
      else if (nama === 'rekam') { if (await tanya('Rekam kondisi database saat ini sebagai struktur yang benar? Data tidak diubah.', 'Rekam')) await this.aksi('struktur.rekam', { id: db() }, { lama: true }); }
      else if (nama === 'semua') { if (await tanya('Semua database diperiksa ulang. Yang aman (formula, format, dropdown, kolom yang hilang) langsung dijalankan setelah salinan dibuat. Perubahan pada nilai yang sudah ada tetap menunggu persetujuan Anda.', 'Perbaiki semua')) await this.proses('perbaiki.semua'); }
      else if (nama === 'pulihkan') await this.proses('pulihkan');
      else if (nama === 'patroli') await this.aksi('patroli', {}, { lama: true });
      else if (nama === 'pantau') { toast('AI sedang bekerja, bisa beberapa menit.'); await this.aksi('agen.pantau', {}, { lama: true }); }
      else if (nama === 'setujui' || nama === 'tolak') {
        const ids = $$('[data-temuan]:checked').map(c => c.dataset.temuan);
        if (!ids.length) toast('Centang temuan dulu.', 'warn');
        else if (nama === 'tolak' || await tanya(`${ids.length} sel akan diubah di data asli. Nilai lama dicadangkan dulu dan bisa dibatalkan.`, 'Setujui dan perbaiki')) await this.aksi('audit.setujui', { ids, tolak: nama === 'tolak' }, { lama: true });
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
  async proses(nama) {
    let jalan = true;
    const pantau = async () => {
      while (jalan) {
        await new Promise(r => setTimeout(r, 3000));
        const r = jalan && await api('progres', {}, { diam: true }), el = $('#progres');
        if (jalan && r && r.success && r.data && el) el.innerHTML = `${lencana(r.data.fase)} <span>${esc(r.data.info)}</span>`;
      }
    };
    $('#progres').innerHTML = lencana('Analyzing'); pantau();
    const r = await this.aksi(nama, {}, { lama: true }); jalan = false;
    if (r.success) this.laporan(r.data);
  },
  laporan(x) {
    const l = x.laporan, angka = [['ditemukan', 'Total error ditemukan'], ['diperbaiki', 'Total diperbaiki'], ['belum', 'Belum diperbaiki'], ['fungsi', 'Fungsi dipulihkan'], ['formula', 'Formula diperbaiki'], ['kolom', 'Kolom dipulihkan'], ['baris', 'Baris/kotak diperbaiki'], ['ujiLulus', 'Pengujian berhasil'], ['ujiGagal', 'Pengujian gagal']];
    dialog({ judul: 'Laporan hasil', lebar: true, isi: `<div class="panel" style="border:0;padding:0"><div>${lencana(x.status)}</div><div class="metrik-baris">${angka.map(a => `<div class="metrik"><b>${l[a[0]] + (a[0] === 'ujiGagal' ? l.gagal : 0)}</b><span>${a[1]}</span></div>`).join('')}</div>
      ${x.konfirmasi ? `<p>${x.konfirmasi} perubahan berisiko menunggu persetujuan Anda di daftar Temuan. Centang, lalu tekan "Setujui dan perbaiki".</p>` : ''}
      ${x.tanpaStruktur && x.tanpaStruktur.length ? `<p>Struktur resmi belum direkam: ${esc(x.tanpaStruktur.join(', '))}. Formula, kolom, format, dan dropdown database itu belum diperiksa.</p>` : ''}
      ${x.hasil ? `<div class="gulir"><table><thead><tr><th>Pemeriksaan</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>${x.hasil.map(h => `<tr><td>${esc(h.nama)}</td><td>${lencana(h.status)}</td><td>${esc(h.ket)}</td></tr>`).join('')}</tbody></table></div>` : ''}</div>`, kaki: '<button class="btn utama" data-x>Tutup</button>' });
  },
  pratinjau(v) {
    const lama = Publik.data, apps = this.d.aplikasi.filter(a => a.tampil === 'ya');
    Publik.data = { aplikasi: apps, perusahaan: this.d.perusahaan, tampilan: v, jadwalPerHari: this.d.agen.aktif === 'ya' ? String(this.d.agen.jadwal).split(',').length : 0 };
    Publik.saring = ''; Publik.gambar();
    const b = document.createElement('button'); b.className = 'btn utama'; b.textContent = 'Tutup pratinjau'; b.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:50';
    b.onclick = () => { Publik.data = lama; this.gambar(); }; $('#app').appendChild(b); window.scrollTo(0, 0);
  },
  editorAkun() {
    const dg = dialog({ judul: 'Ganti username atau kata sandi', isi: `<form class="panel" style="border:0;padding:0" id="fAkun"><label>Username<input name="username" value="${esc(this.d.username)}" autocomplete="username"></label><label>Kata sandi lama<input type="password" name="sandiLama" autocomplete="current-password"></label><label>Kata sandi baru (kosongkan bila tetap)<input type="password" name="sandiBaru" autocomplete="new-password"></label></form>`, kaki: '<button class="btn utama" id="bSimpan">Simpan</button>' });
    $('#bSimpan', dg.el).onclick = async () => { const r = await api('auth.ganti', bidang($('#fAkun', dg.el))); toast(r.message, r.success ? 'ok' : 'bad'); if (r.success) { Sesi.token = r.data.token; this.d = r.admin; dg.tutup(); } };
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
  for (const sisi of [360, 300, 240, 180, 120]) {
    const s = Math.min(1, sisi / Math.max(gbr.width, gbr.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(gbr.width * s)); c.height = Math.max(1, Math.round(gbr.height * s));
    c.getContext('2d').drawImage(gbr, 0, 0, c.width, c.height);
    const u = c.toDataURL(file.type, .85);
    if (u.length < 48000) return u;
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
  const t = e.target.closest('[data-tema-pilih]'); if (t) { $('#fStudio').tema.value = t.dataset.temaPilih; $$('[data-tema-pilih]').forEach(x => x.setAttribute('aria-pressed', x === t)); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.tampil) Admin.aksi('app.tampil', { id: el.dataset.tampil, tampil: el.checked ? 'ya' : 'tidak' });
  else if (el.dataset.posisi) { const ids = Admin.d.aplikasi.map(a => a.id).filter(i => i !== el.dataset.posisi); ids.splice(Math.max(0, (+el.value || 1) - 1), 0, el.dataset.posisi); Admin.aksi('app.urut', { ids }); }
  else if (el.id === 'kolom') Admin.aksi('tampilan.simpan', { nilai: { kolom: el.value }, terbitkan: false }).then(r => r.success && toast('Tekan "Terbitkan" di Studio agar pengunjung melihatnya.', 'warn'));
  else if (el.id === 'semua') $$('[data-temuan]').forEach(c => c.checked = el.checked);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'saringApp') $$('#tbApp tr').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(el.value.toLowerCase()));
  if (el.id === 'saringLog') $$('.tlog tr').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(el.value.toLowerCase()));
  if (el.name === 'kecepatan') $('#detik').textContent = el.value;
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-form]'); e.preventDefault(); if (!f) return;
  const j = f.dataset.form;
  if (j === 'masuk' || j === 'buat' || j === 'reset') return Admin.kirimMasuk(j, f);
  if (j === 'agen') { const v = bidang(f); return Admin.aksi('agen.simpan', Object.assign(v, { jadwal: [v.j1, v.j2].filter(x => x !== '').join(',') })); }
  if (j === 'perintah') {
    const b = $('button', f); b.disabled = true;
    const r = await api('agen.perintah', { teks: $('#perintah').value }, { lama: true });
    Admin.jawaban = r.success ? (r.data ? r.data.jawaban : r.message) : r.message;
    if (r.admin) Admin.d = r.admin;
    Admin.gambar();
  }
});

/* ---------- router ---------- */
function arahkan() {
  const h = location.hash;
  $('#lapis').innerHTML = '';
  if (h.startsWith('#/admin')) { Admin.buka(); return; }
  if (h && !h.startsWith('#/')) return;              // jangkar di halaman yang sama
  Publik.gambar(); Publik.segarkan(); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', arahkan);
if (location.hash && !location.hash.startsWith('#/')) history.replaceState(null, '', location.pathname);
arahkan();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => { });
