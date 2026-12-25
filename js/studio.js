'use strict';
/* studio.js — Studio landing page dan dashboard: susun bagian, ketik langsung di pratinjau, warna, corak, pengumuman, klien, dan angka. */
const Studio = {
  ruang: 'landing', tab: 'bagian', layar: 'desktop', pilih: '', m: null, blok: null, umum: null, kotor: false, jeda: 0,
  KUNCI: { landing: ['tema', 'aksen', 'dasar', 'corak', 'corak_pekat', 'judul', 'subjudul', 'kolom', 'kecepatan', 'kecepatan_pengumuman'], admin: ['adm_tema', 'adm_aksen', 'adm_dasar', 'adm_corak', 'adm_corak_pekat'] },
  muat() {
    if (this.m) return;
    const t = Admin.d.draf; this.m = Object.assign({}, t); this.kotor = false; this.pilih = '';
    this.blok = { landing: JSON.parse(JSON.stringify(blokLanding(t))), admin: JSON.parse(JSON.stringify(blokAdmin(t))) };
    this.umum = pengumumanDari(t).map(x => Object.assign({}, x));
  },
  daftar() { return this.blok[this.ruang]; },
  reg(j) { return BLOK[j] || WIDGET[j]; },
  tampilan() { return Object.assign({}, this.m, { blok: JSON.stringify(this.blok.landing), pengumuman: JSON.stringify(this.umum), adm_blok: JSON.stringify(this.blok.admin) }); },
  dataPratinjau() {
    const d = Admin.d;
    return { aplikasi: d.aplikasi.filter(a => a.tampil === 'ya'), perusahaan: d.perusahaan, klien: (d.klien || []).filter(k => k.tampil === 'ya'), metrik: d.metrik || [], tampilan: this.tampilan(), jadwalPerHari: d.agen.aktif === 'ya' ? String(d.agen.jadwal).split(',').length : 0 };
  },

  html() {
    this.muat();
    const tab = [['landing', 'Landing Page'], ['admin', 'Dashboard Admin'], ['logo', 'Perusahaan dan Klien'], ['data', 'Data Aplikasi']];
    const atas = `<div class="tabs" role="tablist">${tab.map(t => `<button class="btn" role="tab" data-s="ruang" data-v="${t[0]}" aria-selected="${this.ruang === t[0]}" aria-pressed="${this.ruang === t[0]}">${t[1]}</button>`).join('')}</div>`;
    if (this.ruang === 'logo') return `<div id="studio">${atas}${this.hLogo()}</div>`;
    if (this.ruang === 'data') return `<div id="studio">${atas}${this.hData()}</div>`;
    const sub = [['bagian', 'Bagian'], ['gaya', 'Warna dan corak']].concat(this.ruang === 'landing' ? [['umum', 'Pengumuman']] : []);
    if (!sub.some(s => s[0] === this.tab)) this.tab = 'bagian';
    return `<div id="studio">${atas}<div class="st-alat panel"><span id="stStatus" class="badge ${this.kotor ? 'tunggu' : 'ok'}">${this.kotor ? 'Belum disimpan' : 'Tersimpan'}</span>
      ${this.ruang === 'landing' ? `<span class="baris"><button class="btn kecil" data-s="layar" data-v="desktop" aria-pressed="${this.layar === 'desktop'}">Laptop</button><button class="btn kecil" data-s="layar" data-v="hp" aria-pressed="${this.layar === 'hp'}">Ponsel</button></span>` : ''}
      <span class="baris" style="margin-left:auto"><button class="btn kecil" data-s="buang">Buang perubahan</button><button class="btn kecil" data-s="draf">Simpan Draf</button><button class="btn utama kecil" data-s="terbit">Terbitkan</button></span></div>
      <div class="studio"><div class="st-kiri panel"><div class="tabs kecil">${sub.map(s => `<button class="btn kecil" data-s="tab" data-v="${s[0]}" aria-pressed="${this.tab === s[0]}">${s[1]}</button>`).join('')}</div><div id="stPanel">${this.hPanel()}</div></div>
      <div class="st-kanan">${this.ruang === 'landing' ? `<div class="st-layar ${this.layar}"><iframe id="stFrame" title="Pratinjau landing page" src="./index.html#/pratinjau"></iframe></div>` : '<div id="stAdm" class="st-adm"></div>'}<p class="redup">${this.ruang === 'landing' ? 'Klik bagian mana pun untuk memilihnya, dan ketik langsung pada teksnya.' : 'Klik bagian mana pun untuk memilihnya.'}</p></div></div></div>`;
  },
  hPanel() { return this.tab === 'gaya' ? this.hGaya() : this.tab === 'umum' ? this.hUmum() : this.hBagian(); },
  hBagian() {
    const l = this.daftar(), reg = this.ruang === 'admin' ? Object.assign({}, WIDGET, BLOK) : BLOK;
    const bisa = Object.keys(reg).filter(j => !(reg[j].tunggal && (l.some(b => b.jenis === j) || (this.ruang === 'admin' && BLOK[j]))));
    const b = l.find(x => x.id === this.pilih);
    return `<div class="st-daftar">${l.map((x, i) => `<div class="st-item ${x.id === this.pilih ? 'aktif' : ''}" draggable="true" data-i="${i}"><button type="button" class="st-nama" data-s="pilih" data-v="${esc(x.id)}">${esc(this.reg(x.jenis).nama)}</button>
      <button type="button" class="btn kecil bulat" data-s="naik" data-v="${i}" aria-label="Naikkan" ${i ? '' : 'disabled'}>${ik('naik')}</button><button type="button" class="btn kecil bulat" data-s="turun" data-v="${i}" aria-label="Turunkan" ${i < l.length - 1 ? '' : 'disabled'}>${ik('turun')}</button>
      <button type="button" class="btn kecil" data-s="tampil" data-v="${i}" aria-pressed="${x.tampil !== 'tidak'}">${x.tampil !== 'tidak' ? 'Tampil' : 'Sembunyi'}</button></div>`).join('')}</div>
      <label>Tambah bagian<select data-s-ubah="tambah"><option value="">Pilih jenis bagian…</option>${bisa.map(j => `<option value="${j}">${esc(reg[j].nama)}</option>`).join('')}</select></label>
      ${b ? this.hIsian(b) : '<p class="redup">Pilih satu bagian untuk mengedit isinya.</p>'}`;
  },
  hIsian(b) {
    const r = this.reg(b.jenis);
    const satu = ([k, label, jenis, x, y]) => {
      const t = k[0] === '@', f = t ? k : b.id + '|' + k, v = t ? this.m[k.slice(1)] : b[k] !== undefined ? b[k] : (r.awal || {})[k] || '';
      if (jenis === 'panjang') return `<label>${label}<textarea data-f="${f}">${esc(v)}</textarea></label>`;
      if (jenis === 'pilih') return `<label>${label}<select data-f="${f}">${opsi(x, v)}</select></label>`;
      if (jenis === 'geser') return `<label>${label}: ${esc(v || 32)}<input type="range" min="${x}" max="${y}" value="${esc(v || 32)}" data-f="${f}"></label>`;
      if (jenis === 'foto') return `<div class="st-foto"><b>${label}</b>${v ? `<div class="mini">${gambarMedia(v)}</div>` : ''}<div class="baris"><label class="btn kecil">Unggah<input type="file" accept="image/png,image/jpeg" hidden data-unggah="${f}"></label>${v ? `<button type="button" class="btn kecil" data-s="fotoHapus" data-v="${f}">Lepas</button>` : ''}</div></div>`;
      if (jenis === 'fotos') return `<div class="st-foto"><b>${label}</b>${(b.fotos || []).map((p, i) => `<div class="baris rapat"><div class="mini">${gambarMedia(p.id)}</div><input placeholder="Keterangan" value="${esc(p.ket)}" data-f="${b.id}|fotos.${i}.ket" style="flex:1;width:auto"><button type="button" class="btn kecil bulat" data-s="butirNaik" data-v="${b.id}|fotos|${i}" aria-label="Naikkan">${ik('naik')}</button><button type="button" class="btn kecil bulat bahaya" data-s="butirHapus" data-v="${b.id}|fotos|${i}" aria-label="Hapus foto">${ik('hapus')}</button></div>`).join('')}<label class="btn kecil">Unggah foto (bisa banyak)<input type="file" accept="image/png,image/jpeg" multiple hidden data-unggah="${b.id}|fotos"></label></div>`;
      if (jenis === 'butir') return `<div class="st-foto"><b>${label}</b>${(b.butir || []).map((p, i) => `<div class="panel rapat"><input placeholder="Judul" value="${esc(p.judul)}" data-f="${b.id}|butir.${i}.judul"><textarea placeholder="Isi" data-f="${b.id}|butir.${i}.isi">${esc(p.isi)}</textarea><div class="baris"><select data-f="${b.id}|butir.${i}.ikon" style="flex:1;width:auto">${opsi(IKON_PILIH.map(n => [n, n]), p.ikon || 'daun')}</select><button type="button" class="btn kecil bulat bahaya" data-s="butirHapus" data-v="${b.id}|butir|${i}" aria-label="Hapus kartu">${ik('hapus')}</button></div></div>`).join('')}<button type="button" class="btn kecil" data-s="butirTambah" data-v="${b.id}">Tambah kartu</button></div>`;
      if (jenis === 'metrik') return `<div class="st-foto"><b>${label}</b>${(Admin.d.metrik || []).map(m => `<label class="cek"><input type="checkbox" data-metrik="${b.id}|${esc(m.id)}" ${(b.metrik || []).includes(m.id) ? 'checked' : ''}>${esc(m.label)} (${angkaId(m.nilai)})</label>`).join('') || '<p class="redup">Belum ada angka.</p>'}<button type="button" class="btn kecil" data-s="ruang" data-v="data">Buat atau ubah angka</button></div>`;
      return `<label>${label}<input ${jenis === 'url' ? 'type="url"' : ''} value="${esc(v)}" data-f="${f}"></label>`;
    };
    const kustom = !r.tunggal || BLOK[b.jenis];
    return `<div class="st-isian"><h3>${esc(r.nama)}</h3>${(r.kolom || []).map(satu).join('')}
      ${kustom ? `<div class="dua"><label>Latar<select data-f="${b.id}|latar">${opsi(LATAR, b.latar || '')}</select></label><label>Corak<select data-f="${b.id}|corak">${opsi(CORAK, b.corak || '')}</select></label></div>` : ''}
      <div class="baris">${r.tunggal ? '' : `<button type="button" class="btn kecil" data-s="ganda" data-v="${b.id}">Duplikat</button>`}<button type="button" class="btn kecil bahaya" data-s="hapus" data-v="${b.id}">Hapus bagian</button></div></div>`;
  },
  hGaya() {
    const p = this.ruang === 'admin' ? 'adm_' : '', m = this.m, tema = m[p + 'tema'], T = p ? [['', 'Ikut landing page', 'var(--alt)']].concat(TEMA) : TEMA;
    return `<div class="st-isian"><b>Tema warna</b><div class="tema">${T.map(x => `<button type="button" data-s="tema" data-v="${x[0]}" aria-pressed="${(tema || '') === x[0]}" style="background:${x[2]};color:${['krem', 'langit'].includes(x[0]) ? '#22301F' : x[0] ? '#fff' : 'inherit'}">${x[1]}</button>`).join('')}</div>
      ${tema === 'kustom' ? `<label>Warna latar<input type="color" data-f="@${p}dasar" value="${Warna.sah(m[p + 'dasar']) ? m[p + 'dasar'] : '#1d2b3a'}"></label>` : ''}
      <label>Warna aksen (tombol, sorotan)<input type="color" data-f="@${p}aksen" value="${Warna.sah(m[p + 'aksen']) ? m[p + 'aksen'] : '#E5C391'}"></label>${m[p + 'aksen'] ? '<button type="button" class="btn kecil" data-s="aksenAsli">Pakai aksen bawaan tema</button>' : ''}
      <b>Corak latar</b><div class="corak-pilih">${CORAK.map(c => `<button type="button" data-s="corak" data-v="${c[0]}" aria-pressed="${(m[p + 'corak'] || '') === c[0]}"><span ${c[0] ? `data-corak="${c[0]}"` : ''}></span>${c[1]}</button>`).join('')}</div>
      <label>Ketebalan corak<input type="range" min="2" max="30" data-f="@${p}corak_pekat" value="${esc(m[p + 'corak_pekat'] || 8)}"></label></div>`;
  },
  hUmum() {
    return `<div class="st-isian"><b>Pengumuman berjalan</b>${this.umum.map((u, i) => `<div class="panel rapat"><textarea data-u="${i}.teks" placeholder="Isi pengumuman">${esc(u.teks)}</textarea><input type="url" data-u="${i}.url" placeholder="Tautan https (boleh kosong)" value="${esc(u.url)}"><div class="baris"><button type="button" class="btn kecil" data-s="umumTampil" data-v="${i}">${u.tampil !== 'tidak' ? 'Tampil' : 'Sembunyi'}</button><button type="button" class="btn kecil bulat" data-s="umumNaik" data-v="${i}" aria-label="Naikkan">${ik('naik')}</button><button type="button" class="btn kecil bulat bahaya" data-s="umumHapus" data-v="${i}" aria-label="Hapus pengumuman">${ik('hapus')}</button></div></div>`).join('') || '<p class="redup">Belum ada pengumuman.</p>'}
      <button type="button" class="btn" data-s="umumTambah">${ik('tambah')}Tambah pengumuman</button><label>Lama satu putaran (detik)<input type="range" min="8" max="120" data-f="@kecepatan_pengumuman" value="${esc(this.m.kecepatan_pengumuman || 30)}"></label></div>`;
  },
  hLogo() {
    const d = Admin.d, kotak = (judul, l, k) => `<div class="panel"><div class="baris" style="justify-content:space-between"><h3>${judul}</h3><button class="btn utama kecil" data-do="${k}Baru">${ik('tambah')}Tambah</button></div>
      ${l.map(p => `<div class="baris" style="justify-content:space-between"><span class="baris"><span class="pelat" style="min-width:80px">${amanLogo(p.logo) ? `<img src="${esc(amanLogo(p.logo))}" alt="" referrerpolicy="no-referrer">` : '—'}</span><b>${esc(p.nama)}</b><span class="badge ${p.tampil === 'ya' ? 'ok' : ''}">${p.tampil === 'ya' ? 'Tampil' : 'Tersembunyi'}</span></span><span class="baris"><button class="btn kecil" data-do="${k}Ubah" data-id="${esc(p.id)}">Edit</button><button class="btn kecil bahaya" data-do="${k}Hapus" data-id="${esc(p.id)}">Hapus</button></span></div>`).join('') || '<p class="redup">Belum ada.</p>'}</div>`;
    return kotak('Perusahaan dan logo', d.perusahaan, 'per') + kotak('Klien dan logo', d.klien || [], 'klien');
  },
  hData() {
    const cara = { baris: 'jumlah baris', unik: 'jumlah berbeda', jumlah: 'total nilai' };
    return `<div class="panel"><div class="baris" style="justify-content:space-between"><h3>Angka dari data aplikasi</h3><span class="baris"><button class="btn kecil" data-s="hitung">Hitung ulang</button><button class="btn utama kecil" data-s="metrik">${ik('tambah')}Tambah angka</button></span></div>
      <p class="redup">Contoh: siswa yang sudah dilatih, asesi yang sudah diuji. Dihitung dari semua baris, diperbarui otomatis bila datanya berubah (dicek tiap jam).</p>
      <div class="gulir"><table><thead><tr><th>Angka</th><th>Nilai</th><th>Sumber</th><th>Diperbarui</th><th></th></tr></thead><tbody>${(Admin.d.metrik || []).map(m => `<tr><td><b>${esc(m.label)}</b></td><td>${angkaId(m.nilai)}</td><td>${esc(Admin.namaApp(m.id_aplikasi))} · ${esc(m.tab)}<br><span class="redup">${cara[m.cara] || ''} ${esc(m.kolom)}${m.saring_kolom ? ', bila ' + esc(m.saring_kolom) + ' = ' + esc(m.saring_nilai || 'terisi') : ''}</span></td><td>${tgl(m.diperbarui)}</td><td><div class="baris" style="flex-wrap:nowrap"><button class="btn kecil bulat" data-s="metrik" data-v="${esc(m.id)}" aria-label="Edit">${ik('edit')}</button><button class="btn kecil bulat bahaya" data-s="metrikHapus" data-v="${esc(m.id)}" aria-label="Hapus">${ik('hapus')}</button></div></td></tr>`).join('') || kosong(5, 'Belum ada angka.')}</tbody></table></div></div>`;
  },
  editorMetrik(m) {
    const v = Object.assign({ id: '', label: '', id_aplikasi: '', tab: '', cara: 'baris', kolom: '', saring_kolom: '', saring_nilai: '' }, m); let tabs = [];
    const dg = dialog({ judul: v.id ? 'Edit angka' : 'Tambah angka', isi: `<form class="panel" style="border:0;padding:0" id="fMet"><label>Nama yang tampil<input name="label" value="${esc(v.label)}" placeholder="Siswa sudah dilatih"></label>
      <label>Aplikasi<select name="id_aplikasi"><option value="">- pilih -</option>${opsi(Admin.d.aplikasi.filter(a => a.id_spreadsheet).map(a => [a.id, a.nama]), v.id_aplikasi)}</select></label><label>Tab<select name="tab"></select></label>
      <div class="dua"><label>Cara hitung<select name="cara">${opsi([['baris', 'Jumlah baris'], ['unik', 'Jumlah berbeda (tanpa ganda)'], ['jumlah', 'Total nilai angka']], v.cara)}</select></label><label>Kolom yang dihitung<select name="kolom"></select></label></div>
      <div class="dua"><label>Hanya bila kolom<select name="saring_kolom"></select></label><label>berisi (kosong = asal terisi)<input name="saring_nilai" value="${esc(v.saring_nilai)}" placeholder="Kompeten"></label></div></form>`, kaki: '<button class="btn" data-x>Batal</button><button class="btn utama" id="bSimpan">Simpan dan hitung</button>' });
    const f = $('#fMet', dg.el);
    const kolom = () => { const k = (tabs.find(t => t.tab === f.tab.value) || { kolom: [] }).kolom, o = [['', '-']].concat(k.map(x => [x, x])); f.kolom.innerHTML = opsi(o, v.kolom); f.saring_kolom.innerHTML = opsi(o, v.saring_kolom); };
    const muat = async () => { if (!f.id_aplikasi.value) return; f.tab.innerHTML = '<option>Memuat…</option>'; const r = await api('db.kolom', { id: f.id_aplikasi.value }); if (!r.success) { f.tab.innerHTML = ''; return toast(r.message, 'bad'); } tabs = r.data; f.tab.innerHTML = opsi(tabs.map(t => [t.tab, t.tab]), v.tab); kolom(); };
    f.id_aplikasi.onchange = muat; f.tab.onchange = kolom; muat();
    $('#bSimpan', dg.el).onclick = async e => { const b = e.currentTarget; b.disabled = true; const r = await Admin.aksi('metrik.simpan', Object.assign(bidang(f), { id: v.id })); if (r.success) dg.tutup(); else b.disabled = false; };
  },

  /* ---------- hidupkan setelah layar digambar ---------- */
  pasang() {
    const el = $('#studio'); if (!el) return;
    Media.isi(el);
    const fr = $('#stFrame'); if (fr) { this.ukur(); fr.addEventListener('load', () => this.kirim()); }
    if (this.ruang === 'admin') this.kirim();
    el.onclick = e => { const b = e.target.closest('[data-s]'); if (b) this.klik(b.dataset.s, b.dataset.v); };
    el.oninput = e => {
      const x = e.target;
      if (x.dataset.f) { this.tulis(x.dataset.f, x.value); if (x.type === 'range' && x.previousSibling && x.previousSibling.nodeType === 3) x.previousSibling.textContent = x.previousSibling.textContent.replace(/: \d+$/, ': ' + x.value); this.nanti(); }
      else if (x.dataset.u) { const [i, k] = x.dataset.u.split('.'); this.umum[i][k] = x.value; this.nanti(); }
    };
    el.onchange = async e => {
      const x = e.target;
      if (x.dataset.sUbah === 'tambah' && x.value) return this.tambah(x.value);
      if (x.dataset.metrik) { const [id, m] = x.dataset.metrik.split('|'), b = this.daftar().find(q => q.id === id); b.metrik = (b.metrik || []).filter(q => q !== m); if (x.checked) b.metrik.push(m); return this.nanti(); }
      if (x.dataset.unggah) {
        const [id, k] = x.dataset.unggah.split('|'), files = Array.from(x.files);
        for (const f of files) {
          toast('Mengunggah ' + f.name + '…');
          try { const foto = await Media.unggah(f), b = this.daftar().find(q => q.id === id); if (!b) return; if (k === 'fotos') (b.fotos = b.fotos || []).push({ id: foto, ket: '' }); else b[k] = foto; } catch (err) { toast(err.message, 'bad'); }
        }
        this.panel(); this.nanti();
      }
    };
    let asal = null;
    el.ondragstart = e => { const i = e.target.closest && e.target.closest('.st-item'); if (i) { asal = +i.dataset.i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(asal)); } };
    el.ondragover = e => { if (asal !== null && e.target.closest('.st-item')) e.preventDefault(); };
    el.ondrop = e => { const i = e.target.closest('.st-item'); if (asal === null || !i) return; e.preventDefault(); const l = this.daftar(), x = l.splice(asal, 1)[0]; l.splice(+i.dataset.i, 0, x); asal = null; this.panel(); this.nanti(); };
    el.ondragend = () => { asal = null; };
  },
  ukur() {
    const l = $('.st-layar'), f = $('#stFrame'); if (!l || !f) return;
    const w = this.layar === 'hp' ? 390 : 1280, s = Math.min(1, l.clientWidth / w), t = Math.max(420, window.innerHeight / Z - 230);
    f.style.width = w + 'px'; f.style.height = t / s + 'px'; f.style.transform = `scale(${s})`; f.style.marginLeft = Math.max(0, (l.clientWidth - w * s) / 2) + 'px'; l.style.height = t + 'px';
  },
  kirim() {
    clearTimeout(this.jeda);
    if (this.ruang === 'admin') {
      const el = $('#stAdm'); if (!el) return;
      Warna.pasang(el, this.tampilan(), 'adm_'); el.innerHTML = `<div class="isi">${htmlAdmin(this.blok.admin, true)}</div>`; Media.isi(el);
      $$('[data-blok]', el).forEach(b => b.classList.toggle('terpilih', b.dataset.blok === this.pilih));
      el.onclick = e => { e.preventDefault(); e.stopPropagation(); const b = e.target.closest('[data-blok]'); if (b) this.pilihDari(b.dataset.blok); };
      return;
    }
    const f = $('#stFrame'), w = f && f.contentWindow; if (w && w.Publik) w.Publik.pratinjau(this.dataPratinjau(), this.pilih, Media.mem);
  },
  nanti() { this.tandaKotor(true); clearTimeout(this.jeda); this.jeda = setTimeout(() => this.kirim(), 200); },
  tandaKotor(x) { this.kotor = x; const s = $('#stStatus'); if (s) { s.textContent = x ? 'Belum disimpan' : 'Tersimpan'; s.className = 'badge ' + (x ? 'tunggu' : 'ok'); } },
  panel() { const p = $('#stPanel'); if (p) { p.innerHTML = this.hPanel(); Media.isi(p); } },
  tulis(jalur, v) {
    if (jalur[0] === '@') { this.m[jalur.slice(1)] = v; return; }
    const [id, k] = jalur.split('|'), b = this.daftar().find(x => x.id === id); if (!b) return;
    const p = k.split('.'); let o = b; while (p.length > 1) o = o[p.shift()]; o[p[0]] = v;
  },
  /* diketik langsung di pratinjau: panel kiri ikut berubah, pratinjau tidak digambar ulang */
  ketik(jalur, v) { this.tulis(jalur, v); this.tandaKotor(true); const x = $$('[data-f]').find(e => e.dataset.f === jalur); if (x) x.value = v; },
  pilihDari(id) { if (id === '__pengumuman') this.tab = 'umum'; else { this.tab = 'bagian'; this.pilih = id; } $$('.st-kiri .tabs .btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === this.tab)); this.panel(); const a = $('.st-isian'); if (a && this.tab === 'bagian') a.scrollIntoView({ block: 'nearest' }); if (this.ruang === 'admin') $$('#stAdm [data-blok]').forEach(b => b.classList.toggle('terpilih', b.dataset.blok === id)); },
  tambah(j) {
    const b = { id: 'b' + Math.random().toString(36).slice(2, 9), jenis: j, tampil: 'ya' }, l = this.daftar(), i = l.findIndex(x => x.id === this.pilih);
    if (j === 'fitur') b.butir = [{ judul: 'Judul', isi: 'Isi kartu', ikon: 'daun' }];
    l.splice(i < 0 ? l.length : i + 1, 0, b); this.pilih = b.id; this.panel(); this.nanti();
    setTimeout(() => { const w = ($('#stFrame') || {}).contentWindow; if (w && w.Publik && w.Publik.edit) w.Publik.tandai(b.id, true); }, 450);
  },
  async klik(s, v) {
    const l = this.blok[this.ruang] || [], p = this.ruang === 'admin' ? 'adm_' : '', tukar = (a, i) => { if (i > 0) [a[i - 1], a[i]] = [a[i], a[i - 1]]; };
    if (s === 'ruang') { this.ruang = v; this.pilih = ''; return Admin.gambar(); }
    if (s === 'tab') { this.tab = v; $$('.st-kiri .tabs .btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); return this.panel(); }
    if (s === 'layar') { this.layar = v; $$('[data-s=layar]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); return this.ukur(); }
    if (s === 'pilih') { this.pilih = v; this.panel(); const w = ($('#stFrame') || {}).contentWindow; if (w && w.Publik) w.Publik.tandai(v, true); else this.kirim(); return; }
    if (s === 'hitung') return Admin.aksi('metrik.hitung', {}, { lama: true });
    if (s === 'metrik') return this.editorMetrik((Admin.d.metrik || []).find(m => m.id === v));
    if (s === 'metrikHapus') { if (await tanya('Hapus angka ini? Data di aplikasi tidak disentuh.', 'Hapus', true)) await Admin.aksi('metrik.hapus', { id: v }); return; }
    if (s === 'buang') { if (await tanya('Kembalikan ke draf terakhir yang tersimpan?', 'Buang', true)) { this.m = null; Admin.gambar(); } return; }
    if (s === 'draf' || s === 'terbit') return this.simpan(s === 'terbit');
    if (s === 'naik') tukar(l, +v); else if (s === 'turun') tukar(l, +v + 1);
    else if (s === 'tampil') l[v].tampil = l[v].tampil === 'tidak' ? 'ya' : 'tidak';
    else if (s === 'hapus') { if (!await tanya('Hapus bagian ini dari susunan?', 'Hapus', true)) return; l.splice(l.findIndex(b => b.id === v), 1); this.pilih = ''; }
    else if (s === 'ganda') { const i = l.findIndex(b => b.id === v), x = JSON.parse(JSON.stringify(l[i])); x.id = 'b' + Math.random().toString(36).slice(2, 9); l.splice(i + 1, 0, x); this.pilih = x.id; }
    else if (s === 'fotoHapus') this.tulis(v, '');
    else if (s === 'butirTambah') { const b = l.find(x => x.id === v); (b.butir = b.butir || []).push({ judul: 'Judul', isi: '', ikon: 'daun' }); }
    else if (s === 'butirHapus' || s === 'butirNaik') { const [id, k, i] = v.split('|'), a = l.find(x => x.id === id)[k]; if (s === 'butirNaik') tukar(a, +i); else a.splice(+i, 1); }
    else if (s === 'umumTambah') this.umum.push({ teks: '', url: '', tampil: 'ya' });
    else if (s === 'umumHapus') this.umum.splice(+v, 1); else if (s === 'umumNaik') tukar(this.umum, +v);
    else if (s === 'umumTampil') this.umum[v].tampil = this.umum[v].tampil === 'tidak' ? 'ya' : 'tidak';
    else if (s === 'tema') { this.m[p + 'tema'] = v; if (v === 'kustom' && !Warna.sah(this.m[p + 'dasar'])) this.m[p + 'dasar'] = '#1d2b3a'; }
    else if (s === 'corak') this.m[p + 'corak'] = v; else if (s === 'aksenAsli') this.m[p + 'aksen'] = '';
    this.panel(); this.nanti();
  },
  /* hanya setelan ruang yang sedang dibuka yang disimpan; yang lain tidak ikut berubah */
  async simpan(terbit) {
    const r0 = this.ruang, nilai = {}; this.KUNCI[r0].forEach(k => { nilai[k] = this.m[k]; });
    if (r0 === 'landing') { nilai.blok = JSON.stringify(this.blok.landing); nilai.pengumuman = JSON.stringify(this.umum.filter(u => u.teks)); } else nilai.adm_blok = JSON.stringify(this.blok.admin);
    this.tandaKotor(false);
    Admin.cepat('tampilan.simpan', { nilai, terbitkan: terbit }, d => { Object.assign(d.draf, nilai); if (terbit) Object.assign(d.terbit, nilai); },
      { tanpaGambar: !(r0 === 'admin' && terbit), pesan: terbit ? 'Tampilan diterbitkan.' : 'Draf disimpan.', gagal: () => this.tandaKotor(true) });
  }
};
window.Studio = Studio;
window.addEventListener('resize', () => Studio.ukur());
