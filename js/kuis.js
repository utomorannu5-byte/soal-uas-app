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
    this.sudahJawab = false;
    this.transisi = false;
    this.percobaan = 1;
    this.poinSoal = this.hitungPoin(1);
    infoPercobaan.textContent = 'Percobaan 1 · nilai maksimal ' + this.poinSoal;
    infoLanjut.textContent = '';

    // Header mode & progres
    document.getElementById('tagMode').textContent =
      this.mode === 'verbal' ? '📖 Mode Verbal' : '👁️ Mode Nonverbal';
    document.getElementById('progressText').textContent =
      'Soal ' + (this.indeks + 1) + ' dari ' + this.soal.length;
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
      hurufawal: '🔤 Tema: Huruf Awal',
      urutan: '🧩 Tema: Urutan Gambar',
      tumbuhan: '🌱 Tema: Tumbuhan',
      waktu: '⏰ Tema: Waktu & Hujan',
      warna: '🎨 Tema: Warna',
      alat: '🖍️ Tema: Alat',
      lipat: '📄 Tema: Melipat',
      profesi: '👨‍⚕️ Tema: Profesi',
      warung: '🛒 Tema: Warung',
      salat: '🕌 Tema: Gerakan Salat'
    };
    badge.textContent = labelTema[data.tema] || 'Tema: ' + data.tema;
    area.appendChild(badge);

    if (this.mode === 'verbal') {
      this.renderVerbal(data, area);
    } else {
      this.renderNonverbal(data, area);
    }
  },

  /* ---------- Verbal ---------- */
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
    data.pilihan.forEach(function(p, i) {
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
        if (data.tema === 'hurufawal') g.classList.add('hurufawal');
        g.textContent = item.emoji;
        baris.appendChild(g);
      } else if (item.gambar) {
        // Gambar asli di area soal (uang / barang belanja), boleh punya label harga
        const g = document.createElement('div');
        g.className = 'gambar-soal foto';
        if (data.tema === 'uang') g.classList.add('uang');
        if (data.tema === 'belanja') g.classList.add('belanja');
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

    const pilih = document.createElement('div');
    pilih.className = 'pilihan-gambar';
    // Pilihan berupa gambar uang butuh kotak lebih lebar (bentuk uang lanskap)
    if (data.pilihan.some(function(p) { return p.gambar && p.gambar.indexOf('/uang/') !== -1; })) {
      pilih.classList.add('pilihan-uang');
    }
    // Pilihan berisi deretan emoji (urutan gambar) butuh huruf lebih kecil
    if (data.tema === 'urutan') {
      pilih.classList.add('pilihan-urutan');
    }
    data.pilihan.forEach(function(p) {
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

  /* ---------- Pilih jawaban ---------- */
  pilihJawaban(tombol, isBenar) {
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
    } else {
      pertanyaanTeks = data.prompt || 'Soal nonverbal';
    }

    // Siapkan teks jawaban siswa dan jawaban benar
    let jawabanSiswaTeks = '';
    let jawabanBenarTeks = '';

    if (this.mode === 'verbal') {
      // Hapus huruf pilihan (A, B, C, D) dari teks tombol
      jawabanSiswaTeks = tombol.textContent.replace(/^[A-D]\s*/, '').trim();
      const correctOpt = data.pilihan.find(p => p.benar);
      jawabanBenarTeks = correctOpt ? correctOpt.teks.replace(/<[^>]+>/g, '').trim() : '';
    } else {
      const subEl = tombol.querySelector('.sub');
      jawabanSiswaTeks = subEl ? subEl.textContent.trim() : tombol.textContent.trim();
      const correctOpt = data.pilihan.find(p => p.benar);
      jawabanBenarTeks = correctOpt ? (correctOpt.sub || correctOpt.isi || '').trim() : '';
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
    const btns = document.querySelectorAll('#areaSoal button');
    data.pilihan.forEach(function(p) {
      if (!p.benar) return;
      btns.forEach(function(b) {
        if (b.classList.contains('benar') || b.classList.contains('salah')) return;
        if (kuis.mode === 'verbal') {
          if (b.textContent.includes(p.teks.replace(/<[^>]+>/g, ''))) {
            b.classList.add('benar');
          }
        } else {
          const sub = b.querySelector('.sub');
          if (sub) {
            if (sub.textContent === p.sub) b.classList.add('benar');
          } else if (b.textContent.trim() === p.isi) {
            // Pilihan huruf tanpa sub-label
            b.classList.add('benar');
          }
        }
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
      htmlRincian += 'Jumlah soal: <b>' + total + '</b><br>';
      htmlRincian += 'Benar percobaan pertama: <b>' + this.benar + ' / ' + total + '</b><br>';
      for (const tema in rincian) {
        htmlRincian += tema + ': <b>' + rincian[tema].benarPertama + ' / ' + rincian[tema].total + '</b> benar percobaan pertama<br>';
      }
      htmlRincian += 'Total poin: <b>' + this.totalPoin + ' / ' + (total * 100) + '</b><br>';
      htmlRincian += 'Nilai akhir: <b>' + skor + '</b>';
      document.getElementById('rincianAkhir').innerHTML = htmlRincian;

      // Rincian detail per soal untuk dicetak
      let htmlDetail = '';
      this.jawabanSiswa.forEach(function(j, i) {
        htmlDetail += '\n      <div class="border-b border-gray-200 pb-2 mb-2 last:border-0 last:mb-0">';
        htmlDetail += '\n        <div class="flex justify-between items-start text-sm mb-1">';
        htmlDetail += '\n          <span class="font-semibold text-blue-600">Soal ' + (i + 1) + '</span>';
        htmlDetail += '\n          <span class="text-green-600 font-bold">✔ Benar</span>';
        htmlDetail += '\n        </div>';
        htmlDetail += '\n        <div class="text-xs text-gray-500 mb-1">Percobaan ke-<b>' + j.percobaan + '</b> · Poin: <b>' + j.poin + '</b></div>';
        htmlDetail += '\n        <div class="text-gray-700 text-sm mb-1"><b>Pertanyaan:</b> ' + j.pertanyaan + '</div>';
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
