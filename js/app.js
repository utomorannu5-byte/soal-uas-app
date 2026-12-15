/* =========================================================
   APLIKASI KUIS UAS — SLB RUMAH MELATI
   app.js — Logika halaman utama (app shell) + Dashboard Nilai
   ========================================================= */

const MAPEL_DATA = [
  {
    id: 'pai',
    nama: 'Pendidikan Agama Islam',
    deskripsi: 'Huruf Hijaiah & Adab Sehari-hari',
    warna: '#2e7d32',
    ikon: '🕌',
    file: 'data/pai.json'
  },
  {
    id: 'bahasa',
    nama: 'Berbahasa',
    deskripsi: 'Huruf, Kata & Kalimat',
    warna: '#1565c0',
    ikon: '📖',
    file: 'data/bahasa.json'
  },
  {
    id: 'matematika',
    nama: 'Berhitung',
    deskripsi: 'Uang & Belanja',
    warna: '#e65100',
    ikon: '🔢',
    file: 'data/matematika.json'
  },
  {
    id: 'ipa',
    nama: 'IPA',
    deskripsi: 'Tumbuhan & Waktu / Hujan',
    warna: '#1565c0',
    ikon: '🔬',
    file: 'data/ipa.json'
  },
  {
    id: 'ipu',
    nama: 'Ilmu Pengetahuan Umum',
    deskripsi: 'Profesi & Berbelanja ke Warung',
    warna: '#6a1b9a',
    ikon: '👨‍⚕️',
    file: 'data/ipu.json'
  },
  {
    id: 'sbk',
    nama: 'SBK',
    deskripsi: 'Warna, Alat & Bentuk',
    warna: '#7b1fa2',
    ikon: '🎨',
    file: 'data/sbk.json'
  }
];

const app = {
  siswa: null,
  chartInstance: null, // simpan instance Chart.js
  GAS_URL: 'https://script.google.com/macros/s/AKfycbzx6EDgKk0Qy_SqXOT59jFUNlUWxVS8obL6pQa0VGvbZNlgaJwXjGF03P_PVZWkewVa/exec',

  init() {
    this.renderMapel();
    this.bindEvents();
    this.fetchFromGAS();
    // Selalu mulai dari halaman sambutan "Pilih Kelas".
    // Siswa sebelumnya tidak dipulihkan otomatis karena laptop dipakai bergantian.
    this.tampilkanPilihKelas();
  },

  /* Tampilkan halaman sambutan "Pilih Kelas" dan kosongkan siswa aktif */
  tampilkanPilihKelas() {
    document.getElementById('pilihKelasSection').classList.remove('hidden');
    document.getElementById('pilihSiswaSection').classList.add('hidden');
    document.getElementById('mapelSection').classList.add('hidden');
    document.getElementById('dashboardSection').classList.add('hidden');
    this.siswa = null;
    this.kelasDipilih = null;
  },

  /* Ambil data nilai dari Google Apps Script (spreadsheet) */
  async fetchFromGAS() {
    if (!this.GAS_URL || !this.GAS_URL.includes('script.google.com')) {
      console.warn('[GAS] GAS_URL belum dikonfigurasi di js/app.js');
      return;
    }

    try {
      const response = await fetch(this.GAS_URL);
      const text = await response.text();

      let result;
      try {
        result = JSON.parse(text);
      } catch (parseErr) {
        // GAS yang belum di-deploy ulang / aksesnya bukan "Anyone" mengembalikan HTML
        throw new Error('Respons GAS bukan JSON. Pastikan Code.gs sudah di-deploy ulang dan akses Web App = "Anyone".');
      }

      if (result.status === 'error') {
        console.error('[GAS] Backend error:', result.message || result);
        return;
      }

      if (result.status === 'success' && result.data && result.data.length > 0) {
        // Konversi data spreadsheet ke format riwayat aplikasi
        const gasRiwayat = result.data.map(row => {
          const namaMapel = row['Mata Pelajaran'] || '-';
          // Simpan id mapel agar cocok dengan MAPEL_DATA (dipakai grafik dashboard)
          const mapel = MAPEL_DATA.find(m => m.nama === namaMapel);

          return {
            mapel: mapel ? mapel.id : namaMapel,
            namaMapel: namaMapel,
            mode: row['Mode'] || '-',
            benar: parseInt(row['Benar']) || 0,
            total: parseInt(row['Total']) || 0,
            skor: parseInt(row['Skor']) || 0,
            tanggal: row['Tanggal'] || new Date().toISOString(),
            namaSiswa: row['Nama Siswa'] || '-',
            kelas: row['Kelas'] || '-'
          };
        });

        // Gabungkan dengan data localStorage (hindari duplikat)
        const existing = JSON.parse(localStorage.getItem('slb_riwayat') || '[]');
        const existingKeys = existing.map(r => r.tanggal + '|' + r.namaSiswa + '|' + r.namaMapel);
        const newFromGAS = gasRiwayat.filter(r => !existingKeys.includes(r.tanggal + '|' + r.namaSiswa + '|' + r.namaMapel));

        if (newFromGAS.length > 0) {
          const merged = [...existing, ...newFromGAS];
          localStorage.setItem('slb_riwayat', JSON.stringify(merged));
          console.log(`[GAS] ${newFromGAS.length} data baru dari spreadsheet dimasukkan ke localStorage`);
        }
      }
    } catch (err) {
      console.error('[GAS] Gagal mengambil data dari spreadsheet:', err);
    }
  },

  bindEvents() {
    // Tidak ada form input lagi; tombol kelas & siswa pakai onclick di HTML
  },

  /* Pilih kelas (SMALB / LANJUTAN / VOKASIONAL) */
  pilihKelas(kelas) {
    this.kelasDipilih = kelas;
    document.getElementById('kelasTampil').textContent = `Kelas: ${kelas}`;
    document.getElementById('pilihKelasSection').classList.add('hidden');
    document.getElementById('pilihSiswaSection').classList.remove('hidden');
  },

  /* Kembali ke halaman pilih kelas */
  kembaliKePilihKelas() {
    document.getElementById('pilihSiswaSection').classList.add('hidden');
    document.getElementById('pilihKelasSection').classList.remove('hidden');
  },

  /* Pilih siswa dari daftar avatar */
  pilihSiswa(nama) {
    this.siswa = {
      nama,
      kelas: this.kelasDipilih || '-',
      daftar: new Date().toISOString()
    };

    // Hapus filter lama agar dashboard langsung menampilkan siswa yang baru dipilih
    localStorage.removeItem('slb_filter_siswa');
    localStorage.setItem('slb_siswa', JSON.stringify(this.siswa));
    this.tampilkanMapel();
  },

  /* Pilih siswa dengan nama yang ditulis sendiri
     (dipakai siswa lain / tamu yang ingin mencoba aplikasi) */
  pilihSiswaSendiri() {
    let nama = '';
    try {
      nama = window.prompt('Tulis nama kamu:', '') || '';
    } catch (err) {
      nama = '';
    }

    // Rapikan spasi & batasi karakter agar aman dipakai di dropdown, tabel, dan rapor
    nama = nama
      .replace(/[^\p{L}\p{N} .'-]/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 24)
      .trim();

    if (!nama) return; // dibatalkan atau kosong
    this.pilihSiswa(nama);
  },

  /* Menampilkan daftar mata pelajaran di grid */
  renderMapel() {
    const grid = document.getElementById('mapelGrid');
    grid.innerHTML = MAPEL_DATA.map(m => `
      <a href="kuis.html?mapel=${m.id}" class="flex flex-col items-center gap-3 p-4 bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-300 transition text-gray-800 text-decoration-none">
        <span class="text-4xl">${m.ikon}</span>
        <div class="text-center">
          <h3 class="font-bold text-sm">${m.nama} <span class="inline-block w-2 h-2 rounded-full" style="background:${m.warna}"></span></h3>
          <p class="text-xs text-gray-500 mt-1">${m.deskripsi}</p>
        </div>
      </a>
    `).join('');
  },

  /* Pindah dari halaman pilih siswa ke halaman pilihan mata pelajaran */
  tampilkanMapel() {
    document.getElementById('pilihKelasSection').classList.add('hidden');
    document.getElementById('pilihSiswaSection').classList.add('hidden');
    document.getElementById('mapelSection').classList.remove('hidden');
    document.getElementById('dashboardSection').classList.add('hidden');
    document.getElementById('namaSiswaTampil').textContent = `Halo, ${this.siswa.nama}`;
  },

  /* Kembali ke halaman pilih kelas */
  kembaliKeAwal() {
    document.getElementById('mapelSection').classList.add('hidden');
    document.getElementById('dashboardSection').classList.add('hidden');
    document.getElementById('pilihKelasSection').classList.remove('hidden');
    document.getElementById('pilihSiswaSection').classList.add('hidden');
    localStorage.removeItem('slb_siswa');
    localStorage.removeItem('slb_filter_siswa');
    this.siswa = null;
    this.kelasDipilih = null;
  },

  /* Kembali ke halaman pilihan mapel dari dashboard */
  kembaliKeMapel() {
    document.getElementById('dashboardSection').classList.add('hidden');
    document.getElementById('mapelSection').classList.remove('hidden');
  },

  /* Ganti siswa aktif (untuk laptop bersama) */
  gantiSiswa() {
    this.tampilkanPilihKelas();
    // Kosongkan pilihan agar kuis berikutnya tidak memakai siswa sebelumnya
    localStorage.removeItem('slb_siswa');
    localStorage.removeItem('slb_filter_siswa');
  },

  /* Reset semua data nilai dan siswa */
  resetData() {
    const konfirmasi = confirm(
      'Yakin ingin menghapus semua data nilai dan siswa?\n\nData ini akan hilang permanen dari perangkat ini.\n\nCatatan: Data di Google Spreadsheet tidak akan terhapus.'
    );

    if (!konfirmasi) {
      return;
    }

    // Hapus data dari localStorage
    localStorage.removeItem('slb_riwayat');
    localStorage.removeItem('slb_siswa');
    localStorage.removeItem('slb_filter_siswa');

    // Reset state aplikasi
    this.siswa = null;
    this.kelasDipilih = null;
    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = null;
    }

    // Kembali ke halaman pilih kelas
    document.getElementById('mapelSection').classList.add('hidden');
    document.getElementById('dashboardSection').classList.add('hidden');
    document.getElementById('pilihKelasSection').classList.remove('hidden');
    document.getElementById('pilihSiswaSection').classList.add('hidden');

    alert('Semua data nilai dan siswa telah dihapus.');
  },

  /* Ambil daftar nama siswa unik dari riwayat */
  getSiswaUnik(riwayat) {
    const namaSet = new Set();
    riwayat.forEach(r => {
      if (r.namaSiswa) namaSet.add(r.namaSiswa);
    });
    return Array.from(namaSet).sort();
  },

  /* Tampilkan dashboard nilai */
  lihatRiwayat() {
    if (!this.siswa) {
      alert('Silakan pilih siswa terlebih dahulu.');
      return;
    }
    document.getElementById('pilihKelasSection').classList.add('hidden');
    document.getElementById('pilihSiswaSection').classList.add('hidden');
    document.getElementById('mapelSection').classList.add('hidden');
    document.getElementById('dashboardSection').classList.remove('hidden');
    this.renderDashboard();
  },

  /* Render tabel nilai + grafik, difilter sesuai siswa yang dipilih */
  renderDashboard() {
    // Info siswa yang sedang login di perangkat ini
    document.getElementById('dashNama').textContent = this.siswa.nama;
    document.getElementById('dashKelas').textContent = this.siswa.kelas;

    // Ambil riwayat dari localStorage
    let riwayat = [];
    try {
      riwayat = JSON.parse(localStorage.getItem('slb_riwayat') || '[]');
    } catch (err) {
      console.error('Gagal membaca riwayat:', err);
    }

    // Siapkan daftar siswa unik untuk dropdown filter
    const siswaUnik = this.getSiswaUnik(riwayat);
    const selectSiswa = document.getElementById('filterSiswa');
    selectSiswa.innerHTML = '<option value="">Semua Siswa</option>' +
      siswaUnik.map(nama => `<option value="${nama}">${nama}</option>`).join('');

    // Tentukan filter: pakai yang disimpan di dropdown, atau siswa aktif jika belum pernah memilih.
    // String kosong berarti "Semua Siswa", jadi jangan pakai `||`.
    const disimpan = localStorage.getItem('slb_filter_siswa');
    const filterNama = disimpan !== null ? disimpan : this.siswa.nama;
    selectSiswa.value = filterNama;

    // Filter riwayat
    let riwayatTampil = riwayat;
    if (filterNama) {
      riwayatTampil = riwayat.filter(r => r.namaSiswa === filterNama);
    }

    // Tampilkan info siswa yang sedang difilter
    document.getElementById('infoFilterSiswa').textContent =
      filterNama ? `Menampilkan nilai untuk: ${filterNama}` : 'Menampilkan semua siswa';

    // Render tabel
    const tbody = document.getElementById('tabelNilaiBody');
    const kosong = document.getElementById('kosongTabel');

    if (!riwayatTampil || riwayatTampil.length === 0) {
      tbody.innerHTML = '';
      kosong.style.display = 'block';
      document.getElementById('dashTotal').textContent = '0';
      document.getElementById('dashRata').textContent = '0';
    } else {
      kosong.style.display = 'none';
      tbody.innerHTML = '';

      let totalSkor = 0;
      riwayatTampil.forEach((r, i) => {
        const tr = document.createElement('tr');
        const tanggal = new Date(r.tanggal).toLocaleDateString('id-ID', {
          day: 'numeric', month: 'short', year: 'numeric'
        });
        const kelasNilai = r.skor >= 70 ? 'nilai-bagus' : r.skor >= 40 ? 'nilai-cukup' : 'nilai-kurang';
        totalSkor += r.skor;

        tr.innerHTML = `
          <td>${r.namaMapel || r.mapel}</td>
          <td>${r.mode === 'verbal' ? 'Verbal' : 'Nonverbal'}</td>
          <td class="${kelasNilai}">${r.skor}</td>
          <td>${tanggal}</td>
        `;
        tbody.appendChild(tr);
      });

      const rata = Math.round(totalSkor / riwayatTampil.length);
      document.getElementById('dashTotal').textContent = riwayatTampil.length;
      document.getElementById('dashRata').textContent = rata;
    }

    /* ---------- Grafik batang: nilai terbaru per mapel (siswa yang difilter) ---------- */
    this.renderChart(riwayatTampil);
  },

  /* Ganti filter siswa di dashboard */
  gantiFilterSiswa() {
    const select = document.getElementById('filterSiswa');
    localStorage.setItem('slb_filter_siswa', select.value);
    this.renderDashboard();
  },

  /* Render grafik donat: nilai terbaru per mapel (siswa yang difilter) */
  renderChart(riwayat) {
    // Chart.js dimuat dari CDN; jangan sampai dashboard error saat offline
    if (typeof Chart === 'undefined') {
      console.warn('[Dashboard] Chart.js tidak tersedia (offline/CDN gagal dimuat).');
      return;
    }

    const ctx = document.getElementById('nilaiChart').getContext('2d');

    // Hasilkan nilai terbaru per mapel.
    // Data lama/impor GAS bisa berisi nama mapel lengkap, bukan id.
    const latest = {};
    riwayat.forEach(r => {
      const mapel = MAPEL_DATA.find(m => m.id === r.mapel || m.nama === r.mapel);
      if (mapel) latest[mapel.id] = r; // timpa, yang terakhir ditangani di akhir array
    });

    // Urutkan sesuai MAPEL_DATA agar konsisten
    const labels = [];
    const values = [];
    MAPEL_DATA.forEach(m => {
      if (latest[m.id]) {
        labels.push(m.nama);
        values.push(latest[m.id].skor);
      }
    });

    // Hancurkan chart lama jika ada
    if (this.chartInstance) {
      this.chartInstance.destroy();
    }

    if (values.length === 0) {
      // Tampilkan canvas kosong
      this.chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: { labels: [], datasets: [] },
        options: {
          plugins: { title: { display: true, text: 'Belum ada data nilai' } }
        }
      });
      return;
    }

    // Warna donat sesuai predikat nilai
    const bgColors = values.map(v => {
      if (v >= 70) return '#43a047';
      if (v >= 40) return '#ffb74d';
      return '#e53935';
    });

    this.chartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          label: 'Nilai Terbaru',
          data: values,
          backgroundColor: bgColors,
          borderColor: '#ffffff',
          borderWidth: 3,
          hoverOffset: 20
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: {
          title: {
            display: true,
            text: 'Nilai Terbaru per Mata Pelajaran',
            font: { size: 14 },
            padding: { top: 10, bottom: 20 }
          },
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              font: { size: 12 },
              padding: 20
            }
          },
          tooltip: {
            callbacks: {
              label: ctx => ctx.label + ': ' + ctx.parsed + ''
            }
          }
        },
        animation: { duration: 1000 }
      }
    });
  },

  /* Predikat nilai */
  getPredikat(skor) {
    if (skor === 100) return 'A+';
    if (skor >= 85) return 'A';
    if (skor >= 70) return 'B+';
    if (skor >= 55) return 'B';
    if (skor >= 40) return 'C';
    return 'D';
  },

  /* ---------- Cetak Mini Rapor ---------- */
  cetakRapor() {
    let riwayat = [];
    try {
      riwayat = JSON.parse(localStorage.getItem('slb_riwayat') || '[]');
    } catch (err) {
      console.error('Gagal membaca riwayat:', err);
    }

    if (!riwayat || riwayat.length === 0) {
      alert('Belum ada nilai kuis yang dapat dicetak.');
      return;
    }

    // Filter sesuai siswa yang dipilih di dashboard (agar laptop bersama tidak campur)
    const filterNama = localStorage.getItem('slb_filter_siswa') || this.siswa.nama;
    let riwayatCetak = riwayat;
    if (filterNama) {
      riwayatCetak = riwayat.filter(r => r.namaSiswa === filterNama);
    }

    if (!riwayatCetak || riwayatCetak.length === 0) {
      alert('Belum ada nilai untuk siswa yang dipilih.');
      return;
    }

    // Isi data siswa ke rapor (kelas ikut data riwayat jika siswa difilter berbeda)
    document.getElementById('rNama').textContent = filterNama;
    document.getElementById('rKelas').textContent =
      (riwayatCetak[0] && riwayatCetak[0].kelas) || this.siswa.kelas || '-';
    document.getElementById('rTanggal').textContent = new Date().toLocaleDateString('id-ID', {
      day: 'numeric', month: 'long', year: 'numeric'
    });

    // Isi tabel nilai rapor
    const tbody = document.getElementById('rTabelBody');
    tbody.innerHTML = '';

    let totalSkor = 0;
    riwayatCetak.forEach((r, i) => {
      const tr = document.createElement('tr');
      const predikat = this.getPredikat(r.skor);
      totalSkor += r.skor;

      tr.innerHTML = `
        <td class="border-2 border-black px-3 py-2">${i + 1}</td>
        <td class="border-2 border-black px-3 py-2">${r.namaMapel || r.mapel}</td>
        <td class="border-2 border-black px-3 py-2">${r.mode === 'verbal' ? 'Verbal' : 'Nonverbal'}</td>
        <td class="border-2 border-black px-3 py-2 text-center">${r.skor}</td>
        <td class="border-2 border-black px-3 py-2 text-center">${predikat}</td>
      `;
      tbody.appendChild(tr);
    });

    const rata = Math.round(totalSkor / riwayatCetak.length);
    document.getElementById('rTotal').textContent = riwayatCetak.length;
    document.getElementById('rRata').textContent = rata;
    document.getElementById('rPredikat').textContent = this.getPredikat(rata);

    // Tampilkan hanya halaman rapor, sembunyikan section lain, header & footer saat cetak
    document.getElementById('pilihKelasSection').classList.add('hidden');
    document.getElementById('pilihSiswaSection').classList.add('hidden');
    document.getElementById('mapelSection').classList.add('hidden');
    document.getElementById('dashboardSection').classList.add('hidden');
    document.querySelector('header')?.classList.add('hidden');
    document.querySelector('footer')?.classList.add('hidden');
    document.getElementById('raporCetak').classList.remove('hidden');

    // Cetak
    window.print();

    // Kembalikan tampilan ke dashboard setelah print dialog ditutup
    document.getElementById('raporCetak').classList.add('hidden');
    document.getElementById('dashboardSection').classList.remove('hidden');
    document.querySelector('header')?.classList.remove('hidden');
    document.querySelector('footer')?.classList.remove('hidden');
  }
};

/* Mulai aplikasi saat halaman dimuat */
app.init();
