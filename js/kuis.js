/* =========================================================
   APLIKASI KUIS UAS — SLB RUMAH MELATI
   kuis.js — Engine kuis untuk halaman kuis.html
   ========================================================= */

const kuis = {
  mapelId: null,
  data: null,
  mode: null, // 'verbal' | 'nonverbal'
  soal: [],   // daftar soal yang aktif (verbal atau nonverbal)
  indeks: 0,
  benar: 0,          // jumlah soal benar pada percobaan pertama
  percobaan: 1,      // percobaan ke-berapa untuk soal aktif
  poinSoal: 100,     // poin maksimal soal aktif
  totalPoin: 0,      // akumulasi poin seluruh soal
  sudahJawab: false,
  transisi: false,   // true saat feedback/timer berjalan
  timerLanjut: null,
  timerAktifkan: null,
  jawabanSiswa: [],  // hasil final per soal: { tema, percobaan, poin, ... }
  kotakRumpang: [],  // kotak huruf hilang pada soal aktif (nonverbal)
  barisRumpang: [],  // baris tombol huruf untuk tiap kotak
  rumpangIsi: [],    // huruf yang sudah dipilih siswa per kotak
  rumpangTerbuka: false, // true setelah jawaban benar ditampilkan (salah kedua)
  kolase: null,      // status papan kolase soal aktif
  audioCtx: null,    // AudioContext untuk bunyi menempel

  // Ganti URL ini dengan URL Web App Google Apps Script yang sudah di-deploy
  GAS_URL: 'https://script.google.com/macros/s/AKfycbzx6EDgKk0Qy_SqXOT59jFUNlUWxVS8obL6pQa0VGvbZNlgaJwXjGF03P_PVZWkewVa/exec',

  /* Ambil parameter ?mapel=id dari URL */
  getMapelId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('mapel');
  },

  /* Muat data JSON mata pelajaran */
  async loadData() {
    this.mapelId = this.getMapelId();
    if (!this.mapelId) {
      alert('Mata pelajaran tidak diketahui.');
      window.location.href = 'index.html';
      return;
    }

    const fileMap = {
      pai: 'data/pai.json',
      bahasa: 'data/bahasa.json',
      matematika: 'data/matematika.json',
      ipa: 'data/ipa.json',
      ipu: 'data/ipu.json',
      sbk: 'data/sbk.json'
    };

    const file = fileMap[this.mapelId];
    if (!file) {
      alert('Mata pelajaran tidak valid.');
      window.location.href = 'index.html';
      return;
    }

    try {
      const res = await fetch(file);
      this.data = await res.json();
      document.title = `Ujian ${this.data.mataPelajaran} - SLB Rumah Melati`;
      this.tampilkanHalamanMode();
    } catch (err) {
      console.error('Gagal memuat data soal:', err);
      alert('Gagal memuat data soal. Pastikan terhubung ke internet.');
    }
  },

  /* Tampilkan halaman pemilihan mode (verbal/nonverbal) */
  tampilkanHalamanMode() {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('halamanMode').classList.remove('hidden');

    // Judul halaman mode
    document.getElementById('judulMapel').textContent = this.data.mataPelajaran;
    document.getElementById('deskripsiMapel').textContent = this.data.deskripsi;

    // Tombol mode
    document.getElementById('btnVerbal').onclick = () => this.mulaiKuis('verbal');
    document.getElementById('btnNonverbal').onclick = () => this.mulaiKuis('nonverbal');

    // Tombol kembali
    document.getElementById('btnKembaliMapel').onclick = () => {
      window.location.href = 'index.html';
    };
  },

  /* Poin soal berdasarkan percobaan ke-berapa (minimum 70) */
  hitungPoin(percobaan) {
    return Math.max(70, 100 - (percobaan - 1) * 5);
  },

  /* Batalkan timer yang masih berjalan saat soal berganti */
  bersihkanTimer() {
    if (this.timerLanjut) {
      clearTimeout(this.timerLanjut);
      this.timerLanjut = null;
    }
    if (this.timerAktifkan) {
      clearTimeout(this.timerAktifkan);
      this.timerAktifkan = null;
    }
  },

  /* Mulai kuis dengan mode yang dipilih */
  mulaiKuis(mode) {
    this.mode = mode;
    this.soal = mode === 'verbal' ? this.data.soalVerbal : this.data.soalNonverbal;
    this.indeks = 0;
    this.benar = 0;
    this.percobaan = 1;
    this.poinSoal = 100;
    this.totalPoin = 0;
    this.sudahJawab = false;
    this.transisi = false;
    this.bersihkanTimer();
    this.jawabanSiswa = [];

    document.getElementById('halamanMode').classList.add('hidden');
    document.getElementById('halamanSoal').classList.remove('hidden');
    document.getElementById('hasilAkhir').classList.add('hidden');

    this.renderSoal();
  },

  /* Render soal saat ini */
  renderSoal() {
    const data = this.soal[this.indeks];
    const area = document.getElementById('areaSoal');
    const fb = document.getElementById('feedback');
    const infoPercobaan = document.getElementById('infoPercobaan');
    const infoLanjut = document.getElementById('infoLanjut');

    this.bersihkanTimer();
    area.innerHTML = '';
    fb.textContent = '';
    fb.className = 'feedback-kuis';
    this.kotakRumpang = [];
    this.barisRumpang = [];
    this.rumpangIsi = [];
    this.rumpangTerbuka = false;
    this.bersihkanKolase();
    this.sudahJawab = false;
    this.transisi = false;
    this.percobaan = 1;
    this.poinSoal = this.hitungPoin(1);
    infoPercobaan.textContent = 'Percobaan 1 · nilai maksimal ' + this.poinSoal;
    infoLanjut.textContent = '';

    // Header mode & progres
    document.getElementById('tagMode').textContent =
      this.mode === 'verbal' ? '📖 Mode Verbal' : '👁️ Mode Nonverbal';
    const satuan = (this.mode === 'nonverbal' && data.tipe === 'kolase') ? 'Karya' : 'Soal';
    document.getElementById('progressText').textContent =
      satuan + ' ' + (this.indeks + 1) + ' dari ' + this.soal.length;
    document.getElementById('progressBar').style.width =
      (this.indeks / this.soal.length * 100) + '%';

    // Badge tema
    const badge = document.createElement('div');
    badge.className = 'badge-tema';
    const labelTema = {
      hijaiyah: '📖 Tema: Huruf Hijaiah',
      adab: '🤲 Tema: Adab',
      jam: '⏰ Tema: Jam & Waktu',
      jualbeli: '🛒 Tema: Jual Beli',
      hitung: '🔢 Tema: Hitung Benda',
      uang: '💵 Tema: Mengenal Uang',
      belanja: '🛒 Tema: Belanja Barang',
      huruf: '🔤 Tema: Huruf Hilang',
      kalimat: '🧩 Tema: Susun Kalimat',
      sekolah: '🏫 Tema: Benda di Sekolah',
      transaksi: '🛒 Tema: Transaksi',
      tumbuhan: '🌱 Tema: Bagian Tumbuhan',
      waktu: '⏰ Tema: Waktu Sehari-hari',
      warna: '🎨 Tema: Warna',
      alat: '🖍️ Tema: Alat',
      lipat: '📄 Tema: Melipat',
      profesi: '💼 Tema: Profesi',
      warung: '🛒 Tema: Warung',
      salat: '🕌 Tema: Gerakan Salat',
      kolase: '🎨 Tema: Kolase Kertas'
    };
    badge.textContent = labelTema[data.tema] || 'Tema: ' + data.tema;
    area.appendChild(badge);

    if (this.mode === 'verbal') {
      this.renderVerbal(data, area);
    } else if (data.tipe === 'kolase') {
      this.renderKolase(data, area);
    } else {
      this.renderNonverbal(data, area);
    }
  },

  /* ---------- Verbal ---------- */
  /* Ambil nama dari alamat gambar untuk catatan riwayat/rapor */
  namaGambar(src) {
    if (!src) return '';
    const nama = src.split('/').pop()
      .replace(/\.(webp|png|jpe?g)$/i, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    return nama.replace(/\b\w/g, function(c) { return c.toUpperCase(); });
  },

  /* Acak urutan pilihan jawaban tanpa mengubah data asli (Fisher–Yates) */
  acakPilihan(pilihan) {
    const hasil = pilihan.slice();
    for (let i = hasil.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = hasil[i];
      hasil[i] = hasil[j];
      hasil[j] = tmp;
    }
    return hasil;
  },

  renderVerbal(data, area) {
    const cerita = document.createElement('div');
    cerita.className = 'cerita';
    cerita.innerHTML = data.cerita;
    area.appendChild(cerita);

    const tanya = document.createElement('div');
    tanya.className = 'pertanyaan';
    tanya.innerHTML = '❓ ' + data.pertanyaan;
    area.appendChild(tanya);

    const wrap = document.createElement('div');
    wrap.className = 'pilihan-teks';
    const huruf = ['A', 'B', 'C', 'D'];
    // Semua mapel: posisi jawaban benar diacak tiap soal ditampilkan
    const daftarPilihan = this.acakPilihan(data.pilihan);
    daftarPilihan.forEach(function(p, i) {
      const btn = document.createElement('button');
      const h = document.createElement('span');
      h.className = 'huruf';
      h.textContent = huruf[i];
      const t = document.createElement('span');
      t.innerHTML = p.teks;
      btn.appendChild(h);
      btn.appendChild(t);
      btn.onclick = function() { kuis.pilihJawaban(btn, p.benar); };
      wrap.appendChild(btn);
    });
    area.appendChild(wrap);
  },

  /* ---------- Nonverbal ---------- */
  renderNonverbal(data, area) {
    const prompt = document.createElement('div');
    prompt.style.fontSize = '13px';
    prompt.style.color = '#999';
    prompt.style.textAlign = 'center';
    prompt.style.marginBottom = '10px';
    prompt.textContent = '👨‍🏫 ' + data.prompt;
    area.appendChild(prompt);

    const baris = document.createElement('div');
    baris.className = 'baris-gambar';
    (data.baris || []).forEach(function(item) {
      if (item.emoji) {
        const g = document.createElement('div');
        g.className = 'gambar-soal';
        if (data.tema === 'hijaiyah') g.classList.add('hijaiyah');
        if (data.tema === 'adab') g.classList.add('adab');
        if (data.tema === 'jam') g.classList.add('jam');
        if (data.tema === 'tumbuhan') g.classList.add('tumbuhan');
        if (data.tema === 'waktu') g.classList.add('alam');
        if (data.tema === 'profesi') g.classList.add('profesi');
        if (data.tema === 'warung') g.classList.add('warung');
        if (data.tema === 'warna') g.classList.add('seni');
        if (data.tema === 'lipat') g.classList.add('seni');
        if (data.tema === 'alat') g.classList.add('seni');
        if (data.tema === 'hitung') g.classList.add('hitung');
        if (data.tema === 'jualbeli') g.classList.add('jualbeli');
        if (data.tema === 'uang') g.classList.add('uang');
        if (data.tema === 'belanja') g.classList.add('belanja');
        if (data.rumpang) g.classList.add('rumpang');
        g.textContent = item.emoji;
        baris.appendChild(g);
      } else if (item.gambar) {
        // Gambar asli di area soal (uang / barang belanja), boleh punya label harga
        const g = document.createElement('div');
        g.className = 'gambar-soal foto';
        if (data.tema === 'uang') g.classList.add('uang');
        if (data.tema === 'belanja') g.classList.add('belanja');
        // Foto ilustrasi IPA (potret 9:16) butuh ruang lebih tinggi
        if (data.tema === 'tumbuhan' || data.tema === 'waktu') g.classList.add('ipa');
        // Foto IPU (profesi & jual beli) juga potret, beri ruang lebih tinggi
        if (data.tema === 'profesi' || data.tema === 'jualbeli') g.classList.add('ipu');
        if (data.rumpang) g.classList.add('rumpang');
        const img = document.createElement('img');
        img.src = item.gambar;
        img.alt = item.label ? 'Gambar ' + item.label : 'Gambar soal';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.draggable = false;
        g.appendChild(img);
        if (item.label) {
          const label = document.createElement('div');
          label.className = 'label';
          label.textContent = item.label;
          g.appendChild(label);
        }
        baris.appendChild(g);
      } else if (item.uang) {
        const g = document.createElement('div');
        g.className = 'gambar-soal uang';
        const ikon = document.createElement('div');
        ikon.textContent = '💵';
        const nom = document.createElement('div');
        nom.className = 'nominal';
        nom.textContent = item.uang;
        g.appendChild(ikon);
        g.appendChild(nom);
        baris.appendChild(g);
      } else if (item.op) {
        const g = document.createElement('div');
        g.className = 'operator';
        g.textContent = item.op;
        baris.appendChild(g);
      } else if (item.tanya) {
        const g = document.createElement('div');
        g.className = 'operator tanya';
        g.textContent = '?';
        baris.appendChild(g);
      }
    });
    area.appendChild(baris);

    // Soal huruf rumpang: gambar + kata berlubang + tombol huruf per kotak
    if (data.rumpang) {
      this.renderKataRumpang(data, area);
      return;
    }

    const pilih = document.createElement('div');
    pilih.className = 'pilihan-gambar';
    // Pilihan IPA/IPU berupa kata butuh font lebih kecil;
    // pilihan foto/emoji tetap besar seperti biasa
    const temaKata = ['tumbuhan', 'waktu', 'profesi', 'jualbeli'].indexOf(data.tema) !== -1;
    if (temaKata) {
      const semuaKata = data.pilihan.every(function(p) {
        return !p.gambar && typeof p.isi === 'string' && /[A-Za-z]/.test(p.isi);
      });
      if (semuaKata) pilih.classList.add('pilihan-kata');
    }
    // Nonverbal IPU: jawaban berupa foto, tampilkan lebih besar
    if ((data.tema === 'profesi' || data.tema === 'jualbeli') &&
        data.pilihan.some(function(p) { return p.gambar; })) {
      pilih.classList.add('pilihan-foto-ipu');
    }
    // Pilihan berupa gambar uang butuh kotak lebih lebar (bentuk uang lanskap)
    if (data.pilihan.some(function(p) { return p.gambar && p.gambar.indexOf('/uang/') !== -1; })) {
      pilih.classList.add('pilihan-uang');
    }
    // Semua mapel: posisi jawaban benar diacak tiap soal ditampilkan
    const daftarPilihan = this.acakPilihan(data.pilihan);
    daftarPilihan.forEach(function(p) {
      const btn = document.createElement('button');
      if (p.gambar) {
        // Pilihan berupa gambar asli (huruf hijaiah / gerakan salat)
        const img = document.createElement('img');
        img.src = p.gambar;
        img.alt = p.sub ? 'Gambar ' + p.sub : 'Gambar pilihan';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.draggable = false;
        btn.appendChild(img);
      } else {
        const ikon = document.createElement('span');
        ikon.textContent = p.isi;
        if (data.tema === 'hijaiyah') ikon.style.fontSize = '90px';
        btn.appendChild(ikon);
      }
      // Sub-label hanya dibuat bila ada (pilihan huruf cukup tampil huruf besar)
      if (p.sub !== undefined && p.sub !== null && p.sub !== '') {
        const sub = document.createElement('span');
        sub.className = 'sub';
        sub.textContent = p.sub;
        btn.appendChild(sub);
      }
      btn.onclick = function() { kuis.pilihJawaban(btn, p.benar); };
      pilih.appendChild(btn);
    });
    area.appendChild(pilih);
  },

  /* ---------- Nonverbal: kolase vektor (susun potongan) ---------- */
  /* Papan memakai ukuran logis 800x600; koordinat target berskala 0..1 */
  KANVAS_KOLASE: { lebar: 800, tinggi: 600 },

  /* Bentuk vektor satuan (pusat 0,0, ukuran 100) untuk papan & laci */
  buatBentuk(bentuk) {
    const NS = 'http://www.w3.org/2000/svg';
    let el;
    if (bentuk === 'circle') {
      el = document.createElementNS(NS, 'circle');
      el.setAttribute('r', '50');
    } else if (bentuk === 'oval') {
      el = document.createElementNS(NS, 'ellipse');
      el.setAttribute('rx', '50');
      el.setAttribute('ry', '31');
    } else if (bentuk === 'square') {
      el = document.createElementNS(NS, 'rect');
      el.setAttribute('x', '-50');
      el.setAttribute('y', '-50');
      el.setAttribute('width', '100');
      el.setAttribute('height', '100');
      el.setAttribute('rx', '10');
    } else if (bentuk === 'rect') {
      // Batang memanjang, sama seperti potongan mockup
      el = document.createElementNS(NS, 'rect');
      el.setAttribute('x', '-21');
      el.setAttribute('y', '-50');
      el.setAttribute('width', '42');
      el.setAttribute('height', '100');
      el.setAttribute('rx', '8');
    } else if (bentuk === 'triangle') {
      el = document.createElementNS(NS, 'path');
      el.setAttribute('d', 'M 0 -50 L 50 42.5 L -50 42.5 Z');
    } else if (bentuk === 'leaf') {
      el = document.createElementNS(NS, 'path');
      el.setAttribute('d', 'M -50 0 Q 0 -48 50 0 Q 0 48 -50 0 Z');
    } else if (bentuk === 'hexagon') {
      const titik = [];
      for (let i = 0; i < 6; i++) {
        const sudut = (Math.PI / 3) * i - Math.PI / 2;
        titik.push((50 * Math.cos(sudut)).toFixed(1) + ' ' + (50 * Math.sin(sudut)).toFixed(1));
      }
      el = document.createElementNS(NS, 'path');
      el.setAttribute('d', 'M ' + titik.join(' L ') + ' Z');
    } else {
      el = document.createElementNS(NS, 'circle');
      el.setAttribute('r', '50');
    }
    return el;
  },

  /* Posisi, rotasi, dan ukuran target pada papan 800x600 */
  transformasiTarget(target) {
    const x = (target.x || 0) * this.KANVAS_KOLASE.lebar;
    const y = (target.y || 0) * this.KANVAS_KOLASE.tinggi;
    return 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')' +
      ' rotate(' + (target.rotasi || 0) + ')' +
      ' scale(' + ((target.ukuran || 100) / 100) + ')';
  },

  /* Bersihkan sisa seretan/timer saat pindah karya */
  bersihkanKolase() {
    const st = this.kolase;
    if (st) {
      clearTimeout(st.timerSalah);
      clearTimeout(st.timerPesan);
      if (st.seret) {
        document.removeEventListener('pointermove', st.seret.gerakFn);
        document.removeEventListener('pointerup', st.seret.lepasFn);
        document.removeEventListener('pointercancel', st.seret.lepasFn);
        if (st.seret.hantu) st.seret.hantu.remove();
      }
    }
    document.querySelectorAll('.kolase-hantu').forEach(function(el) { el.remove(); });
    this.kolase = null;
  },

  /* Render satu karya kolase: papan berisi bayangan target + laci potongan */
  renderKolase(data, area) {
    const self = this;
    const NS = 'http://www.w3.org/2000/svg';

    const prompt = document.createElement('div');
    prompt.className = 'kolase-prompt';
    prompt.textContent = '👨‍🏫 ' + (data.prompt || 'Susun karya kolase.');
    area.appendChild(prompt);

    const info = document.createElement('div');
    info.className = 'kolase-info';
    const judul = document.createElement('span');
    judul.className = 'kolase-judul';
    judul.textContent = data.judul || 'Karya Kolase';
    const pas = document.createElement('span');
    pas.className = 'kolase-pas';
    pas.textContent = 'Terpasang 0/' + data.target.length;
    info.appendChild(judul);
    info.appendChild(pas);
    area.appendChild(info);

    const papan = document.createElement('div');
    papan.className = 'kolase-papan';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + this.KANVAS_KOLASE.lebar + ' ' + this.KANVAS_KOLASE.tinggi);
    svg.setAttribute('class', 'kolase-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Papan kolase ' + (data.judul || ''));

    // Potongan yang sudah terpasang di bawah, bayangan target di atasnya
    // agar garis bayangan tidak tertutup potongan yang sudah menempel.
    const lapisanTerpasang = document.createElementNS(NS, 'g');
    lapisanTerpasang.setAttribute('class', 'lapisan-terpasang');
    const lapisanTarget = document.createElementNS(NS, 'g');
    lapisanTarget.setAttribute('class', 'lapisan-target');
    svg.appendChild(lapisanTerpasang);
    svg.appendChild(lapisanTarget);
    papan.appendChild(svg);
    area.appendChild(papan);

    data.target.forEach(function(t, i) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'kolase-target');
      g.setAttribute('data-id', t.id);
      g.setAttribute('data-z', String(t.z || i + 1));
      g.setAttribute('transform', self.transformasiTarget(t));
      g.style.setProperty('--warna', t.warna || '#bdbdbd');
      const bentuk = self.buatBentuk(t.bentuk);
      bentuk.setAttribute('class', 'kolase-bayangan');
      g.appendChild(bentuk);
      g.addEventListener('click', function() { self.ketukTarget(t.id); });
      lapisanTarget.appendChild(g);
    });

    // Laci potongan; urutan diacak agar tidak sekadar mengikuti urutan target
    const laci = document.createElement('div');
    laci.className = 'kolase-laci';
    // Karya dengan lebih dari 4 bagian memakai 3 kolom agar baris terakhir seimbang
    if (data.potongan.length > 4) laci.classList.add('kolase-laci-banyak');
    this.acakPilihan(data.potongan).forEach(function(p) {
      const t = data.target.find(function(x) { return x.id === p.target; });
      if (!t) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kolase-potongan';
      btn.setAttribute('data-id', p.id);
      btn.setAttribute('aria-label', 'Potongan ' + t.nama);

      const mini = document.createElementNS(NS, 'svg');
      mini.setAttribute('viewBox', '-70 -70 140 140');
      mini.setAttribute('class', 'kolase-mini');
      const bentuk = self.buatBentuk(t.bentuk);
      bentuk.setAttribute('class', 'kolase-bentuk');
      bentuk.setAttribute('fill', t.warna || '#bdbdbd');
      if (t.rotasi) bentuk.setAttribute('transform', 'rotate(' + t.rotasi + ')');
      mini.appendChild(bentuk);
      btn.appendChild(mini);

      const label = document.createElement('span');
      label.className = 'kolase-label';
      label.textContent = t.nama;
      btn.appendChild(label);

      // Seret (pointer) atau ketuk untuk memilih
      btn.addEventListener('pointerdown', function(e) { self.mulaiSeret(e, p.id, btn); });
      btn.addEventListener('click', function() {
        const st = self.kolase;
        if (!st) return;
        if (st.abaikanKlikSampai && performance.now() < st.abaikanKlikSampai) return;
        self.pilihPotongan(p.id);
      });
      laci.appendChild(btn);
    });
    area.appendChild(laci);

    this.kolase = {
      data: data,
      papan: papan,
      lapisanTerpasang: lapisanTerpasang,
      lapisanTarget: lapisanTarget,
      laci: laci,
      pas: pas,
      terisi: [],
      pilih: null,
      seret: null,
      timerSalah: null,
      timerPesan: null,
      abaikanKlikSampai: 0
    };
  },

  /* Sisipkan potongan ke papan sesuai urutan lapisan (z) */
  pasangDiPapan(target) {
    const NS = 'http://www.w3.org/2000/svg';
    const st = this.kolase;
    const g = document.createElementNS(NS, 'g');
    const urutan = st.data.target.indexOf(target) + 1;
    const z = Number(target.z) || urutan;
    g.setAttribute('class', 'kolase-terpasang');
    g.setAttribute('data-id', target.id);
    g.setAttribute('data-z', String(z));
    g.setAttribute('transform', this.transformasiTarget(target));
    const bentuk = this.buatBentuk(target.bentuk);
    bentuk.setAttribute('class', 'kolase-bentuk');
    bentuk.setAttribute('fill', target.warna || '#bdbdbd');
    g.appendChild(bentuk);

    const setelah = Array.from(st.lapisanTerpasang.children).find(function(a) {
      return Number(a.getAttribute('data-z')) > z;
    });
    st.lapisanTerpasang.insertBefore(g, setelah || null);
  },

  /* Perbarui hitungan "Terpasang x/y" */
  perbaruiTerpasang() {
    if (!this.kolase) return;
    this.kolase.pas.textContent =
      'Terpasang ' + this.kolase.terisi.length + '/' + this.kolase.data.target.length;
  },

  /* Sorot kartu potongan yang sedang dipilih */
  perbaruiPilihan() {
    const st = this.kolase;
    if (!st) return;
    st.laci.querySelectorAll('.kolase-potongan').forEach(function(b) {
      b.classList.toggle('terpilih', b.getAttribute('data-id') === st.pilih);
    });
  },

  /* Ketuk kartu potongan: pilih / batalkan pilihan */
  pilihPotongan(id) {
    const st = this.kolase;
    if (!st || this.sudahJawab || this.transisi) return;
    if (st.terisi.indexOf(id) !== -1) return;
    st.pilih = st.pilih === id ? null : id;
    this.perbaruiPilihan();
    this.pesanSementara(st.pilih
      ? 'Sekarang ketuk bayangan tempat potongan itu.'
      : '');
  },

  /* Ketuk bayangan target: tempatkan potongan yang sedang dipilih */
  ketukTarget(id) {
    const st = this.kolase;
    if (!st || this.sudahJawab || this.transisi) return;
    if (st.terisi.indexOf(id) !== -1) return;
    if (!st.pilih) {
      this.pesanSementara('Ketuk dulu potongannya, lalu ketuk bayangannya.');
      return;
    }
    this.cobaTempatkan(st.pilih, id);
  },

  /* ---------- Seret potongan (mouse & sentuh) ---------- */
  mulaiSeret(e, id, tombol) {
    const st = this.kolase;
    if (!st || this.sudahJawab || this.transisi) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (st.seret) return;
    if (st.terisi.indexOf(id) !== -1) return;
    if (e.cancelable) e.preventDefault();

    const self = this;
    st.seret = {
      id: id,
      tombol: tombol,
      x0: e.clientX,
      y0: e.clientY,
      gerak: false,
      hantu: null,
      gerakFn: function(ev) { self.gerakSeret(ev); },
      lepasFn: function(ev) { self.lepasSeret(ev); }
    };
    document.addEventListener('pointermove', st.seret.gerakFn);
    document.addEventListener('pointerup', st.seret.lepasFn);
    document.addEventListener('pointercancel', st.seret.lepasFn);
  },

  gerakSeret(e) {
    const st = this.kolase;
    const s = st && st.seret;
    if (!s) return;
    const dx = e.clientX - s.x0;
    const dy = e.clientY - s.y0;
    if (!s.gerak && Math.sqrt(dx * dx + dy * dy) < 8) return;
    if (!s.gerak) {
      s.gerak = true;
      this.buatHantu(s);
    }
    s.hantu.style.left = e.clientX + 'px';
    s.hantu.style.top = e.clientY + 'px';
    this.sorotSasaran(e.clientX, e.clientY);
    if (e.cancelable) e.preventDefault();
  },

  /* Salinan potongan yang mengikuti jari/pointer saat diseret */
  buatHantu(s) {
    const hantu = document.createElement('div');
    hantu.className = 'kolase-hantu';
    const mini = s.tombol.querySelector('.kolase-mini');
    if (mini) hantu.appendChild(mini.cloneNode(true));
    hantu.style.left = s.x0 + 'px';
    hantu.style.top = s.y0 + 'px';
    document.body.appendChild(hantu);
    s.hantu = hantu;
  },

  sorotSasaran(x, y) {
    const st = this.kolase;
    if (!st) return;
    const dekat = this.sasaranTerdekat(x, y);
    st.lapisanTarget.querySelectorAll('.kolase-target').forEach(function(g) {
      g.classList.toggle('sasaran', dekat === g.getAttribute('data-id'));
    });
  },

  hapusSorotan() {
    if (!this.kolase) return;
    this.kolase.lapisanTarget.querySelectorAll('.kolase-target.sasaran').forEach(function(g) {
      g.classList.remove('sasaran');
    });
  },

  /* Target terdekat dari titik lepas, dalam radius snap layar */
  sasaranTerdekat(x, y) {
    const st = this.kolase;
    if (!st) return null;
    const kotak = st.papan.getBoundingClientRect();
    if (!kotak.width || !kotak.height) return null;
    const radius = Math.max(52, kotak.width * 0.16);
    let dekat = null;
    let jarakMin = Infinity;
    st.data.target.forEach(function(t) {
      if (st.terisi.indexOf(t.id) !== -1) return;
      const cx = kotak.left + (t.x || 0) * kotak.width;
      const cy = kotak.top + (t.y || 0) * kotak.height;
      const jarak = Math.sqrt(Math.pow(x - cx, 2) + Math.pow(y - cy, 2));
      if (jarak <= radius && jarak < jarakMin) {
        jarakMin = jarak;
        dekat = t.id;
      }
    });
    return dekat;
  },

  lepasSeret(e) {
    const st = this.kolase;
    const s = st && st.seret;
    if (!s) return;
    document.removeEventListener('pointermove', s.gerakFn);
    document.removeEventListener('pointerup', s.lepasFn);
    document.removeEventListener('pointercancel', s.lepasFn);
    if (s.hantu) s.hantu.remove();
    this.hapusSorotan();
    st.seret = null;
    st.abaikanKlikSampai = performance.now() + 400;

    // Tanpa gerakan berarti ketukan: pilih / batalkan pilihan
    if (!s.gerak) {
      this.pilihPotongan(s.id);
      return;
    }

    const sasaran = this.sasaranTerdekat(e.clientX, e.clientY);
    if (sasaran) {
      this.cobaTempatkan(s.id, sasaran);
    } else {
      this.pesanSementara('Geser potongan lebih dekat ke bayangannya.');
    }
  },

  /* ---------- Penilaian karya ---------- */
  cobaTempatkan(potonganId, targetId) {
    const st = this.kolase;
    if (!st || this.sudahJawab || this.transisi) return;
    if (st.terisi.indexOf(targetId) !== -1) return;
    const p = st.data.potongan.find(function(x) { return x.id === potonganId; });
    const t = st.data.target.find(function(x) { return x.id === targetId; });
    if (!p || !t) return;
    if (p.target === targetId) {
      this.pasangPotongan(p, t);
    } else {
      this.salahTempat(t);
    }
  },

  pasangPotongan(potongan, target) {
    const st = this.kolase;
    if (!st) return;
    st.terisi.push(target.id);
    st.pilih = null;
    this.pasangDiPapan(target);

    const bayangan = st.lapisanTarget.querySelector('[data-id="' + target.id + '"]');
    if (bayangan) bayangan.classList.add('terisi');

    const btn = st.laci.querySelector('[data-id="' + potongan.id + '"]');
    if (btn) {
      btn.classList.add('terpasang');
      btn.classList.remove('terpilih');
      btn.disabled = true;
    }
    this.perbaruiPilihan();
    this.perbaruiTerpasang();
    this.bunyi('snap');

    if (st.terisi.length === st.data.target.length) {
      this.pesanSementara('Karya selesai!');
      this.selesaikanKolase();
      return;
    }
    this.pesanSementara('Bagus! Lanjutkan bagian berikutnya.');
  },

  salahTempat(target) {
    const st = this.kolase;
    if (!st) return;
    const fb = document.getElementById('feedback');
    const infoPercobaan = document.getElementById('infoPercobaan');
    const infoLanjut = document.getElementById('infoLanjut');
    const self = this;

    this.percobaan++;
    this.poinSoal = this.hitungPoin(this.percobaan);
    infoPercobaan.textContent =
      'Percobaan ' + this.percobaan + ' · nilai maksimal ' + this.poinSoal;

    fb.textContent = '✘';
    fb.className = 'feedback-kuis salah';
    this.bunyi('salah');
    this.suara('Salah');

    const bayangan = st.lapisanTarget.querySelector('[data-id="' + target.id + '"]');
    if (bayangan) {
      bayangan.classList.add('salah');
      clearTimeout(st.timerSalah);
      st.timerSalah = setTimeout(function() { bayangan.classList.remove('salah'); }, 700);
    }

    // Setelah salah kedua, tunjukkan warna tempat yang benar (bantuan otomatis)
    if (this.percobaan >= 3) {
      this.tampilkanPetunjuk();
      infoLanjut.textContent = 'Petunjuk: bayangan berwarna menunjukkan tempat yang benar.';
    } else {
      infoLanjut.textContent = 'Belum tepat. Coba bayangan yang lain.';
    }

    clearTimeout(st.timerPesan);
    st.timerPesan = setTimeout(function() {
      if (!self.kolase || self.kolase !== st) return;
      if (fb.textContent === '✘') {
        fb.textContent = '';
        fb.className = 'feedback-kuis';
      }
    }, 1200);
  },

  tampilkanPetunjuk() {
    if (!this.kolase) return;
    this.kolase.lapisanTarget.querySelectorAll('.kolase-target').forEach(function(g) {
      if (g.classList.contains('terisi')) return;
      g.classList.add('petunjuk');
    });
  },

  pesanSementara(teks) {
    const info = document.getElementById('infoLanjut');
    if (info) info.textContent = teks;
  },

  /* Semua bagian terpasang: pakai jalur benar yang sama dengan soal pilihan */
  selesaikanKolase() {
    const st = this.kolase;
    if (!st) return;
    const nama = st.data.target.map(function(t) { return t.nama; }).join(' · ');
    const teks = 'Semua bagian terpasang: ' + nama;
    this.pilihJawaban(st.papan, true, {
      jawabanSiswa: teks,
      jawabanBenar: teks
    });
  },

  /* Bunyi pendek menempel / salah (disintesis, tanpa berkas audio) */
  bunyi(jenis) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.audioCtx) this.audioCtx = new AC();
      const ctx = this.audioCtx;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const sekarang = ctx.currentTime;
      if (jenis === 'salah') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(180, sekarang);
        osc.frequency.exponentialRampToValueAtTime(110, sekarang + 0.18);
        gain.gain.setValueAtTime(0.05, sekarang);
        gain.gain.exponentialRampToValueAtTime(0.0001, sekarang + 0.2);
        osc.start(sekarang);
        osc.stop(sekarang + 0.2);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, sekarang);
        osc.frequency.exponentialRampToValueAtTime(990, sekarang + 0.09);
        gain.gain.setValueAtTime(0.06, sekarang);
        gain.gain.exponentialRampToValueAtTime(0.0001, sekarang + 0.16);
        osc.start(sekarang);
        osc.stop(sekarang + 0.16);
      }
    } catch (err) {
      // Bunyi hanya pelengkap; abaikan bila browser memblokir audio
    }
  },

  /* ---------- Nonverbal: kata rumpang (cari huruf yang hilang) ---------- */
  renderKataRumpang(data, area) {
    const self = this;

    const kata = document.createElement('div');
    kata.className = 'kata-rumpang';
    const kotak = [];
    for (const ch of data.kata) {
      if (ch === '_') {
        const k = document.createElement('span');
        k.className = 'kotak-rumpang';
        kata.appendChild(k);
        kotak.push(k);
      } else if (ch === ' ') {
        const spasi = document.createElement('span');
        spasi.className = 'spasi-rumpang';
        kata.appendChild(spasi);
      } else {
        const huruf = document.createElement('span');
        huruf.className = 'huruf-rumpang';
        huruf.textContent = ch;
        kata.appendChild(huruf);
      }
    }
    area.appendChild(kata);

    const wadah = document.createElement('div');
    wadah.className = 'rumpang-baris';
    const baris = [];
    data.rumpang.forEach(function(item, i) {
      // Label hanya perlu saat kotak lebih dari satu
      if (data.rumpang.length > 1) {
        const label = document.createElement('div');
        label.className = 'label-kotak';
        label.textContent = 'Huruf ke-' + (i + 1);
        wadah.appendChild(label);
      }
      const row = document.createElement('div');
      row.className = 'rumpang-pilihan';
      item.pilihan.forEach(function(huruf) {
        const btn = document.createElement('button');
        btn.className = 'tombol-huruf';
        btn.textContent = huruf;
        btn.onclick = function() { self.isiHurufRumpang(i, huruf, btn); };
        row.appendChild(btn);
      });
      wadah.appendChild(row);
      baris.push(row);
    });
    area.appendChild(wadah);

    this.kotakRumpang = kotak;
    this.barisRumpang = baris;
    this.rumpangIsi = [];
  },

  /* Isi satu kotak; setelah semua kotak terisi, nilai jawabannya */
  isiHurufRumpang(indeks, huruf, tombol) {
    if (this.sudahJawab || this.transisi) return;
    const data = this.soal[this.indeks];
    const kotak = this.kotakRumpang[indeks];
    if (!kotak) return;

    this.rumpangIsi[indeks] = huruf;
    kotak.textContent = huruf;
    kotak.classList.add('terisi');

    // Hanya satu tombol terpilih per baris (bisa diganti sebelum dinilai)
    this.barisRumpang[indeks].querySelectorAll('button').forEach(function(b) {
      b.classList.remove('terpilih');
    });
    tombol.classList.add('terpilih');

    // Tunggu sampai semua kotak terisi
    if (this.rumpangIsi.filter(Boolean).length < data.rumpang.length) return;

    const self = this;
    const benar = data.rumpang.every(function(item, i) {
      return self.rumpangIsi[i] === item.jawab;
    });
    this.kotakRumpang.forEach(function(k, i) {
      k.classList.add(benar ? 'benar' : (self.rumpangIsi[i] === data.rumpang[i].jawab ? 'benar' : 'salah'));
    });

    this.pilihJawaban(tombol, benar, {
      jawabanSiswa: data.lengkap,
      jawabanBenar: data.lengkap
    });
  },

  /* ---------- Pilih jawaban ---------- */
  pilihJawaban(tombol, isBenar, opsi) {
    if (this.sudahJawab || this.transisi) return;
    this.sudahJawab = true;
    this.transisi = true;

    const semua = document.querySelectorAll('#areaSoal button');
    semua.forEach(function(b) {
      b.disabled = true;
      b.style.cursor = 'default';
    });

    const fb = document.getElementById('feedback');
    const infoPercobaan = document.getElementById('infoPercobaan');
    const infoLanjut = document.getElementById('infoLanjut');
    const data = this.soal[this.indeks];
    const percobaan = this.percobaan;
    const poin = this.hitungPoin(percobaan);
    this.poinSoal = poin;

    // Siapkan teks pertanyaan
    let pertanyaanTeks = '';
    if (this.mode === 'verbal') {
      pertanyaanTeks = data.pertanyaan;
    } else if (data.rumpang) {
      pertanyaanTeks = (data.prompt || 'Soal nonverbal') + ' (' + data.kata + ')';
    } else {
      pertanyaanTeks = data.prompt || 'Soal nonverbal';
    }

    // Siapkan teks jawaban siswa dan jawaban benar
    let jawabanSiswaTeks = '';
    let jawabanBenarTeks = '';

    if (opsi) {
      // Soal kata rumpang: catat kata lengkap, bukan potongan huruf
      jawabanSiswaTeks = opsi.jawabanSiswa || '';
      jawabanBenarTeks = opsi.jawabanBenar || '';
    } else if (this.mode === 'verbal') {
      // Hapus huruf pilihan (A, B, C, D) dari teks tombol
      jawabanSiswaTeks = tombol.textContent.replace(/^[A-D]\s*/, '').trim();
      const correctOpt = data.pilihan.find(p => p.benar);
      jawabanBenarTeks = correctOpt ? correctOpt.teks.replace(/<[^>]+>/g, '').trim() : '';
    } else {
      const subEl = tombol.querySelector('.sub');
      const imgEl = tombol.querySelector('img');
      jawabanSiswaTeks = subEl ? subEl.textContent.trim()
        : (imgEl ? this.namaGambar(imgEl.getAttribute('src')) : tombol.textContent.trim());
      const correctOpt = data.pilihan.find(p => p.benar);
      jawabanBenarTeks = correctOpt
        ? (correctOpt.sub || correctOpt.isi || this.namaGambar(correctOpt.gambar) || '').trim()
        : '';
    }

    if (isBenar) {
      tombol.classList.add('benar');
      fb.textContent = '✔';
      fb.className = 'feedback-kuis benar';
      this.suara('Benar');

      this.totalPoin += poin;
      if (percobaan === 1) this.benar++;

      this.jawabanSiswa.push({
        tema: data.tema,
        benar: true,
        pertanyaan: pertanyaanTeks,
        jawabanSiswa: jawabanSiswaTeks,
        jawabanBenar: jawabanBenarTeks,
        percobaan: percobaan,
        poin: poin,
        benarPercobaanPertama: percobaan === 1
      });

      infoPercobaan.textContent = '+' + poin + ' poin';
      infoLanjut.textContent = 'Lanjut otomatis...';
      document.getElementById('progressBar').style.width =
        ((this.indeks + 1) / this.soal.length * 100) + '%';

      // Beri waktu melihat feedback sebelum pindah soal
      this.timerLanjut = setTimeout(() => this.lanjut(), 2000);
      return;
    }

    // Jawaban salah: soal tetap, beri kesempatan mencoba lagi
    tombol.classList.add('salah');
    fb.textContent = '✘';
    fb.className = 'feedback-kuis salah';
    this.suara('Salah');

    this.percobaan++;
    this.poinSoal = this.hitungPoin(this.percobaan);
    infoPercobaan.textContent =
      'Percobaan ' + this.percobaan + ' · nilai maksimal ' + this.poinSoal;

    // Setelah salah kedua, tampilkan jawaban benar
    if (this.percobaan >= 3) {
      this.tandaiJawabanBenar(data);
      infoLanjut.textContent = 'Jawaban benar sudah ditandai. Klik jawaban itu.';
    } else {
      infoLanjut.textContent = 'Belum tepat. Coba lagi.';
    }

    // Aktifkan kembali pilihan setelah jeda singkat
    this.timerAktifkan = setTimeout(() => this.aktifkanPilihan(), 1000);
  },

  /* Tandai pilihan yang benar (dipakai setelah salah kedua) */
  tandaiJawabanBenar(data) {
    if (data.rumpang) {
      this.tandaiRumpang(data);
      return;
    }
    const btns = document.querySelectorAll('#areaSoal button');
    data.pilihan.forEach(function(p) {
      if (!p.benar) return;
      btns.forEach(function(b) {
        if (b.classList.contains('benar') || b.classList.contains('salah')) return;
        if (kuis.mode === 'verbal') {
          // Bandingkan teks opsi tanpa huruf A/B/C di depan (harus persis,
          // agar opsi "AU" tidak dianggap sama dengan jawaban "A")
          const teksTombol = b.textContent.replace(/^[A-D]\s*/, '').trim();
          if (teksTombol === p.teks.replace(/<[^>]+>/g, '').trim()) {
            b.classList.add('benar');
          }
        } else {
          // Pilihan foto: cocokkan alamat gambar; pilihan ber-sub: cocokkan label
          const img = b.querySelector('img');
          const sub = b.querySelector('.sub');
          if (p.gambar && img && img.getAttribute('src') === p.gambar) {
            b.classList.add('benar');
          } else if (p.sub && sub && sub.textContent.trim() === p.sub) {
            b.classList.add('benar');
          } else if (!img && p.isi && b.textContent.trim() === p.isi) {
            b.classList.add('benar');
          }
        }
      });
    });
  },

  /* Tampilkan huruf benar pada semua kotak (setelah salah kedua) */
  tandaiRumpang(data) {
    const self = this;
    this.rumpangTerbuka = true;
    data.rumpang.forEach(function(item, i) {
      const kotak = self.kotakRumpang[i];
      const row = self.barisRumpang[i];
      if (!kotak || !row) return;
      kotak.textContent = item.jawab;
      kotak.classList.remove('salah');
      kotak.classList.add('terisi', 'benar');
      self.rumpangIsi[i] = item.jawab;
      row.querySelectorAll('button').forEach(function(b) {
        b.classList.remove('terpilih');
        if (b.textContent === item.jawab) b.classList.add('benar');
      });
    });
  },

  /* Aktifkan lagi pilihan setelah jawaban salah */
  aktifkanPilihan() {
    const semua = document.querySelectorAll('#areaSoal button');
    semua.forEach(function(b) {
      b.disabled = false;
      b.style.cursor = '';
      b.classList.remove('salah');
    });
    this.sudahJawab = false;
    this.transisi = false;
    this.timerAktifkan = null;

    // Kosongkan lagi kotak huruf rumpang, kecuali jawaban sudah ditampilkan
    if (!this.rumpangTerbuka) {
      this.kotakRumpang.forEach(function(k) {
        k.textContent = '';
        k.classList.remove('terisi', 'benar', 'salah');
      });
      this.barisRumpang.forEach(function(row) {
        row.querySelectorAll('button').forEach(function(b) {
          b.classList.remove('terpilih');
        });
      });
      this.rumpangIsi = [];
    }
  },

  /* ---------- Navigasi otomatis ---------- */
  lanjut() {
    this.timerLanjut = null;
    this.indeks++;
    if (this.indeks >= this.soal.length) {
      this.tampilkanHasil();
    } else {
      this.renderSoal();
    }
  },

  /* ---------- Hasil akhir ---------- */
  tampilkanHasil() {
    // Tampilkan section hasil
    document.getElementById('halamanSoal').classList.add('hidden');
    const hasil = document.getElementById('hasilAkhir');
    hasil.classList.remove('hidden');
    hasil.style.display = 'flex';

    // Siapkan tombol terlebih dahulu agar tetap aktif meski ada error di bawah
    document.getElementById('btnCetak').onclick = () => this.cetakHasil();
    document.getElementById('btnMainLagi').onclick = () => { window.location.href = 'index.html'; };

    try {
      const total = this.soal.length;
      const skor = Math.round(this.totalPoin / total);
      document.getElementById('skorAkhir').textContent =
        this.totalPoin + ' / ' + (total * 100);
      document.getElementById('nilaiPersen').textContent = skor + '%';

      // Isi header cetak (info siswa & kuis)
      const siswa = JSON.parse(localStorage.getItem('slb_siswa') || '{}');
      document.getElementById('print-header').innerHTML = `
        <table>
          <tr><th>Siswa</th><td>: ${siswa.nama || '-'}</td></tr>
          <tr><th>Kelas</th><td>: ${siswa.kelas || '-'}</td></tr>
          <tr><th>Mata Pelajaran</th><td>: ${this.data.mataPelajaran || '-'}</td></tr>
          <tr><th>Mode</th><td>: ${this.mode === 'verbal' ? 'Verbal' : 'Nonverbal'}</td></tr>
          <tr><th>Tanggal</th><td>: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
        </table>
      `;

      // Rincian per tema (benar pada percobaan pertama)
      const rincian = {};
      this.jawabanSiswa.forEach(function(j) {
        if (!rincian[j.tema]) {
          rincian[j.tema] = { benarPertama: 0, total: 0 };
        }
        rincian[j.tema].total++;
        if (j.benarPercobaanPertama) rincian[j.tema].benarPertama++;
      });

      let htmlRincian = 'Mode: <b>' + (this.mode === 'verbal' ? 'Verbal' : 'Nonverbal') + '</b><br>';
      // SBK nonverbal berupa karya kolase, bukan soal pilihan
      const istilah = (this.mode === 'nonverbal' &&
        this.soal.every(function(s) { return s.tipe === 'kolase'; })) ? 'karya' : 'soal';
      htmlRincian += 'Jumlah ' + istilah + ': <b>' + total + '</b><br>';
      htmlRincian += 'Benar percobaan pertama: <b>' + this.benar + ' / ' + total + '</b><br>';
      for (const tema in rincian) {
        const label = tema.charAt(0).toUpperCase() + tema.slice(1);
        htmlRincian += label + ': <b>' + rincian[tema].benarPertama + ' / ' + rincian[tema].total + '</b> benar percobaan pertama<br>';
      }
      htmlRincian += 'Total poin: <b>' + this.totalPoin + ' / ' + (total * 100) + '</b><br>';
      htmlRincian += 'Nilai akhir: <b>' + skor + '</b>';
      document.getElementById('rincianAkhir').innerHTML = htmlRincian;

      // Rincian detail per soal untuk dicetak
      let htmlDetail = '';
      this.jawabanSiswa.forEach(function(j, i) {
        htmlDetail += '\n      <div class="border-b border-gray-200 pb-2 mb-2 last:border-0 last:mb-0">';
        htmlDetail += '\n        <div class="flex justify-between items-start text-sm mb-1">';
        htmlDetail += '\n          <span class="font-semibold text-blue-600">' +
          (istilah === 'karya' ? 'Karya ' : 'Soal ') + (i + 1) + '</span>';
        htmlDetail += '\n          <span class="text-green-600 font-bold">✔ Benar</span>';
        htmlDetail += '\n        </div>';
        htmlDetail += '\n        <div class="text-xs text-gray-500 mb-1">Percobaan ke-<b>' + j.percobaan + '</b> · Poin: <b>' + j.poin + '</b></div>';
        htmlDetail += '\n        <div class="text-gray-700 text-sm mb-1"><b>' +
          (istilah === 'karya' ? 'Tugas' : 'Pertanyaan') + ':</b> ' + j.pertanyaan + '</div>';
        htmlDetail += '\n        <div class="flex gap-4 text-sm">';
        htmlDetail += '\n          <div><b class="text-gray-500">Jawaban Siswa:</b><br><span class="text-gray-900">' + j.jawabanSiswa + '</span></div>';
        htmlDetail += '\n          <div><b class="text-gray-500">Jawaban Benar:</b><br><span class="text-gray-900">' + j.jawabanBenar + '</span></div>';
        htmlDetail += '\n        </div>';
        htmlDetail += '\n      </div>';
      });
      document.getElementById('detailHasil').innerHTML = htmlDetail;

      let bintang = '', pesan = '';
      if (skor === 100) { bintang = '⭐⭐⭐'; pesan = '🎉 Hebat sekali!'; }
      else if (skor >= 85) { bintang = '⭐⭐'; pesan = '👍 Bagus, terus berlatih!'; }
      else { bintang = '⭐'; pesan = '💪 Ayo semangat, kamu sudah berusaha!'; }

      document.getElementById('bintang').textContent = bintang;
      document.getElementById('pesanAkhir').textContent = pesan;

      // Simpan hasil ke localStorage
      this.simpanHasil(skor);
    } catch (err) {
      console.error('[Kuis] Error menampilkan hasil:', err);
    }
  },

  /* ---------- Simpan hasil ke localStorage dan Google Apps Script ---------- */
  simpanHasil(skor) {
    const siswa = JSON.parse(localStorage.getItem('slb_siswa') || '{}');
    const hasil = {
      mapel: this.mapelId,
      namaMapel: this.data.mataPelajaran,
      mode: this.mode,
      benar: this.benar,
      total: this.soal.length,
      skor: skor,
      tanggal: new Date().toISOString(),
      namaSiswa: siswa.nama || 'Tidak diketahui',
      kelas: siswa.kelas || '-'
    };

    // Simpan ke localStorage (fallback offline)
    const riwayat = JSON.parse(localStorage.getItem('slb_riwayat') || '[]');
    riwayat.push(hasil);
    localStorage.setItem('slb_riwayat', JSON.stringify(riwayat));

    // Kirim ke Google Apps Script (backend)
    if (this.GAS_URL && this.GAS_URL.includes('script.google.com')) {
      fetch(this.GAS_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(hasil)
      })
        .then(() => console.log('[GAS] Data terkirim ke backend'))
        .catch((err) => console.error('[GAS] Gagal mengirim data:', err));
    }
  },

  /* ---------- Cetak hasil ---------- */
  cetakHasil() {
    window.print();
  },

  /* ---------- Suara ---------- */
  suara(kata) {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(kata);
      u.lang = 'id-ID';
      u.rate = 1;
      speechSynthesis.speak(u);
    }
  }
};

// Mulai saat halaman dimuat
kuis.loadData();
