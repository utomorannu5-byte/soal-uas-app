# Aplikasi Kuis UAS SLB Rumah Melati

Aplikasi web kuis UAS untuk SLB (Sekolah Luaran Biasa) Rumah Melati yang menyediakan fitur kuis verbal dan nonverbal, dashboard nilai, serta cetak rapor lengkap.

---

## 📋 Overview

Aplikasi berbasis **HTML / CSS / JavaScript statis** (tanpa framework berjalan di server) yang dirancang khusus untuk konteks SLB dengan:
- **Mode Verbal**: Kuis dengan cerita teks + pilihan jawaban A-D
- **Mode Nonverbal**: Kuis dengan emoji/gambar + pilihan jawaban
- **Sintesis Suara**: Feedback "Benar/Salah" melalui SpeechSynthesis API
- **Penyimpanan Local**: Riwayat kuis disimpan di `localStorage` browser
- **PWA / Offline**: Service Worker cache untuk penggunaan offline

---

## 🚀 Fitur Utama

| Fitur | Deskripsi |
|-------|-----------|
| **Pemilihan Mode** | Pilih mode Verbal atau Nonveral sebelum memulai kuis |
| **Engine Kuis** | Navigasi soal dengan tombol Lanjut, Coba Lagi, dan lihat hasil |
| **Rincian per-Soal** | Setiap soal menampilkan pertanyaan, jawaban siswa, dan jawaban benar |
| **Dashboard Nilai** | Lihat riwayat kuis, grafik batang, dan rata-rata nilai per mata pelajaran |
| **Cetak Rao** | Cetak rapor lengkap dengan info siswa, tabel nilai, dan tanda tangan |
| **Service Worker** | Cache file statis untuk akses offline lebih cepat |
| **Responsive Design** | Tampilan optimal di mobile (480px), tablet (768px), dan desktop |

---

## 📁 Struktur Folder

```
soal-uas-app/
├── index.html          # Aplikasi shell (dashboard, input siswa, daftar mapel, cetak rapor)
├── kuis.html           # Halaman engine kuis (mode, soal, hasil)
├── js/
│   ├── app.js          # Logika dashboard, cetak rapor, render kartu mapel
│   ├── kuis.js         # Engine kuis, penyimpanan hasil, sintesis suara
│   └── service-worker.js # PWA offline support
├── css/
│   └── style.css       # Styling kunas + @media print
├── data/
│   ├── pai.json        # Soal PAI (verbal + nonverbal)
│   ├── bahasa.json     # Soal Bahasa (verbal + nonverbal)
│   ├── matematika.json # Soal Matematika (verbal + nonverbal)
│   ├── ipa.json        # Soal IPA (verbal + nonverbal)
│   ├── ipu.json        # Soal IPU (verbal + nonverbal)
│   ├── sbk.json        # Soal SBK (verbal + nonverbal)
│   └── manifest.json   # PWA manifest
└── README.md           # Dokumentasi project (file ini)
```

---

## ⚙️ Cara Menjalankan

Aplikasi **harus dijalankan melalui Local Server** karena mengandalkan `fetch()` untuk memuat data JSON dan Service Worker.

### Opsi 1: Menggunakan Live Server (direkomendasikan)
1. Install ekstensi **Live Server** dari Ritwick Dey di VS Code
2. Klik kanan pada `index.html` → **Open with Live Server**
3. Aplikasi akan terbuka di `http://127.0.0.1:5500/index.html`

### Opsi 2: Menggunakan Python
```powershell
cd 'c:\Users\Utomo\Desktop\soal-uas-app'
python -m http.server 5500
```
Buka `http://localhost:5500` di browser.

### Opsi 3: Menggunakan Node.js
```powershell
npx http-server -p 5500
```

---

## 🐛 Bug Fix yang Sudah Dilakukan

| # | File | Masalah | Solusi |
|---|------|---------|--------|
| 1 | `js/app.js` | Rata-rata rapor menggunakan `riwayat.length` (semua siswa) alih-alih `riwayatCetak.length` (terfilter) | Digunakan `riwayatCetak.length` untuk perhitungan rata-rata dan total |
| 2 | `js/kuis.js` | `ulangiSoal()` tidak mengurangi `this.benar` jika jawaban yang di-undo benar | Ditambahkan `if (last && last.benar) this.benar--;` |
| 3 | `js/app.js` | Redundansi pengisian `rNama`/`rKelas` di `cetakRapor()` | Dihapus variabel duplikat, tersisa satu sumber kebenaran |
| 4 | `js/service-worker.js` | `CACHE_NAME` masih `v1`, PWA tidak update file statis | Diubah menjadi `v2` agar cache selalu refresh |

---

## 🎨 UI Improvement (Tailwind CSS via CDN)

Proyek ini memperbaharui tampilan dengan **Tailwind CSS melalui CDN** tanpa perlu build step:

- **`index.html`**: Header modern, form input kartu yang rapi, dashboard dengan grid 2 kolom, dan section cetak rapor yang formal
- **`kuis.html`**: Mode selection (Verbal/Nonverbal) dengan tombol besar, halaman soal dengan progress bar, dan hasil akhir dengan layout satu kolom vertikal
- **`js/app.js`**: Kartu mata pelajaran di-generate pakai Tailwind (border hover, indikator warna)

---

## ✨ Fitur Baru (Detail Jawaban per-Soal)

- Setiap jawaban siswa dicatat dengan: `pertanyaan`, `jawabanSiswa`, `jawabanBenar`, dan `status ✔/✘`
- Halaman hasil menampilkan **daftar setiap soal** lengkap informasi di atas
- Header cetak menampilkan: Nama, Kelas, Mata Pelajaran, Mode, Tanggal
- `@media print` di `kuis.html` menyembunyikan tombol interaktif dan menampilkan hanya hasil + detail saat dicetak

---

## 📱 Responsive Breakpoints

Proyek menggunakan breakpoints Tailwind `sm:` (640px), `md:` (768px), dan `lg:` (1024px):

- **Mobile (max 480px)**: Layout satu kolom, font ukuran lebih kecil, touch target ≥ 44px
- **Tablet (481px - 768px)**: Layout dua kolom sebagian, font sedang
- **Desktop (769px ke atas)**: Layout penuh, garis border tabel rapor jelas, tombol side-by-side

---

## 📂 Data Soal

Setiap file `*.json` di folder `data/` memiliki struktur:
```json
{
  "mataPelajaran": "Nama Mata Pelajaran",
  "deskripsi": "Deskripsi singkat",
  "warna": "#warnaHex",
  "soalVerbal": [{ ... }, ...],
  "soalNonverbal": [{ ... }, ...]
}
```

Setiap soal mengandung:
- `tema`: topik soal (contoh: `hitung`, `jam`, `jualbeli`)
- `mode`: `verbal` atau `nonverbal`
- `pertanyaan`: teks pertanyaan (untuk verbal) atau `prompt` (untuk nonverbal)
- `pilihan`: array pilihan jawaban (untuk verbal) atau `baris` + `pilihan` (untuk nonverbal)

---

## 🌐 Repository

**GitHub**: https://github.com/utomorannu5-byte/soal-uas-app

---

## 📞 Kontak

Dibuat dengan ❤️ untuk kebutuhan UAS SLB Rumah Melati.

Jika menemukan bug atau saran, silakan buat Issue di repository GitHub di atas.