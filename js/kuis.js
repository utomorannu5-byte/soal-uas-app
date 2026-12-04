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
  benar: 0,
  sudahJawab: false,
  jawabanSiswa: [], // { tema, benar }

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

  /* Mulai kuis dengan mode yang dipilih */
  mulaiKuis(mode) {
    this.mode = mode;
    this.soal = mode === 'verbal' ? this.data.soalVerbal : this.data.soalNonverbal;
    this.indeks = 0;
    this.benar = 0;
    this.sudahJawab = false;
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
    const btnLanjut = document.getElementById('btnLanjut');
    const btnUlang = document.getElementById('btnUlang');

    area.innerHTML = '';
    fb.textContent = '';
    fb.className = 'feedback';
    btnLanjut.disabled = true;
    btnUlang.style.display = 'none';
    this.sudahJawab = false;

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
      tumbuhan: '🌱 Tema: Tumbuhan',
      waktu: '⏰ Tema: Waktu & Hujan',
      warna: '🎨 Tema: Warna',
      alat: '🖍️ Tema: Alat',
      lipat: '📄 Tema: Melipat',
      profesi: '👨‍⚕️ Tema: Profesi',
      warung: '🛒 Tema: Warung'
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
    data.baris.forEach(function(item) {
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
        g.textContent = item.emoji;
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
        g.style.fontSize = '62px';
        g.style.fontWeight = 'bold';
        g.style.color = '#e65100';
        g.textContent = item.op;
        baris.appendChild(g);
      } else if (item.tanya) {
        const g = document.createElement('div');
        g.style.fontSize = '62px';
        g.style.fontWeight = 'bold';
        g.style.color = '#1565c0';
        g.textContent = '?';
        baris.appendChild(g);
      }
    });
    area.appendChild(baris);

    const pilih = document.createElement('div');
    pilih.className = 'pilihan-gambar';
    data.pilihan.forEach(function(p) {
      const btn = document.createElement('button');
      const ikon = document.createElement('span');
      ikon.textContent = p.isi;
      if (data.tema === 'hijaiyah') ikon.style.fontSize = '90px';
      const sub = document.createElement('span');
      sub.className = 'sub';
      sub.textContent = p.sub;
      btn.appendChild(ikon);
      btn.appendChild(sub);
      btn.onclick = function() { kuis.pilihJawaban(btn, p.benar); };
      pilih.appendChild(btn);
    });
    area.appendChild(pilih);
  },

  /* ---------- Pilih jawaban ---------- */
  pilihJawaban(tombol, isBenar) {
    if (this.sudahJawab) return;
    this.sudahJawab = true;

    const semua = document.querySelectorAll('#areaSoal button');
    semua.forEach(function(b) {
      b.disabled = true;
      b.style.cursor = 'default';
    });

    const fb = document.getElementById('feedback');
    const data = this.soal[this.indeks];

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
      jawabanSiswaTeks = subEl ? subEl.textContent.trim() : '';
      const correctOpt = data.pilihan.find(p => p.benar);
      jawabanBenarTeks = correctOpt ? correctOpt.sub.trim() : '';
    }

    this.jawabanSiswa.push({
      tema: data.tema,
      benar: isBenar,
      pertanyaan: pertanyaanTeks,
      jawabanSiswa: jawabanSiswaTeks,
      jawabanBenar: jawabanBenarTeks
    });

    if (isBenar) {
      tombol.classList.add('benar');
      fb.textContent = '✔';
      fb.className = 'feedback benar';
      this.benar++;
      this.suara('Benar');
    } else {
      tombol.classList.add('salah');
      fb.textContent = '✘';
      fb.className = 'feedback salah';
      this.suara('Salah');
      // Tandai jawaban benar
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
            if (sub && sub.textContent === p.sub) b.classList.add('benar');
          }
        });
      });
      document.getElementById('btnUlang').style.display = 'inline-block';
    }

    document.getElementById('btnLanjut').disabled = false;
    document.getElementById('progressBar').style.width =
      ((this.indeks + 1) / this.soal.length * 100) + '%';
  },

  /* ---------- Navigasi ---------- */
  lanjut() {
    this.indeks++;
    if (this.indeks >= this.soal.length) {
      this.tampilkanHasil();
    } else {
      this.renderSoal();
    }
  },

  ulangiSoal() {
    const last = this.jawabanSiswa.pop();
    if (last && last.benar) {
      this.benar--;
    }
    this.renderSoal();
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
      const skor = Math.round((this.benar / total) * 100);
      document.getElementById('skorAkhir').textContent = this.benar + ' / ' + total;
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

      // Rincian per tema
      const rincian = {};
      this.jawabanSiswa.forEach(function(j) {
        if (!rincian[j.tema]) { rincian[j.tema] = { benar: 0, total: 0 }; }
        rincian[j.tema].total++;
        if (j.benar) rincian[j.tema].benar++;
      });

      // Rincian per tema (ringkasan)
      let htmlRincian = 'Mode: <b>' + (this.mode === 'verbal' ? 'Verbal' : 'Nonverbal') + '</b><br>';
      htmlRincian += 'Jumlah soal: <b>' + total + '</b><br>';
      for (const tema in rincian) {
        htmlRincian += tema + ': <b>' + rincian[tema].benar + ' / ' + rincian[tema].total + '</b><br>';
      }
      htmlRincian += 'Nilai: <b>' + skor + '</b>';
      document.getElementById('rincianAkhir').innerHTML = htmlRincian;

      // Rincian detail per soal untuk dicetak
      let htmlDetail = '';
      this.jawabanSiswa.forEach(function(j, i) {
        htmlDetail += '\n      <div class="border-b border-gray-200 pb-2 mb-2 last:border-0 last:mb-0">';
        htmlDetail += '\n        <div class="flex justify-between items-start text-sm mb-1">';
        htmlDetail += '\n          <span class="font-semibold text-blue-600">Soal ' + (i + 1) + '</span>';
        htmlDetail += '\n          <span class="' + (j.benar ? 'text-green-600' : 'text-red-600') + ' font-bold">' + (j.benar ? '✔ Benar' : '✘ Salah') + '</span>';
        htmlDetail += '\n        </div>';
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
      else if (skor >= 70) { bintang = '⭐⭐'; pesan = '👍 Bagus, terus berlatih!'; }
      else if (skor >= 40) { bintang = '⭐'; pesan = '💪 Ayo semangat!'; }
      else { bintang = '⭐'; pesan = '💪 Ayo coba lagi!'; }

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
