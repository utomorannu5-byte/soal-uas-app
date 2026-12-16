# Aplikasi Kuis UAS SLB Rumah Melati

Aplikasi web kuis UAS untuk SLB (Sekolah Luaran Biasa) Rumah Melati yang menyediakan fitur kuis verbal dan nonverbal, dashboard nilai, serta cetak rapor lengkap.

---

## 📋 Overview

Aplikasi berbasis **HTML / CSS / JavaScript statis** (tanpa framework berjalan di server) yang dirancang khusus untuk konteks SLB dengan:
- **Mode Verbal**: Kuis dengan cerita teks + pilihan jawaban A-D
- **Mode Nonverbal**: Kuis dengan emoji/gambar + pilihan jawaban, ditambah karya kolase vektor pada mapel SBK
- **Sintesis Suara**: Feedback "Benar/Salah" melalui SpeechSynthesis API
- **Penyimpanan Local**: Riwayat kuis disimpan di `localStorage` browser
- **PWA / Offline**: Service Worker cache untuk halaman inti + aset gambar; aset CDN (Tailwind & Chart.js) masih membutuhkan internet

---

## 🚀 Fitur Utama

| Fitur | Deskripsi |
|-------|-----------|
| **Pemilihan Mode** | Pilih mode Verbal atau Nonverbal sebelum memulai kuis |
| **Engine Kuis** | Soal wajib dijawab benar; setelah benar otomatis lanjut ke soal berikutnya (tanpa tombol Lanjut) |
| **Penilaian Bertahap** | Poin per soal menurun tiap percobaan (100, 95, 90, ... minimum 70) dan ditampilkan setelah menjawab |
| **Rincian per-Soal** | Setiap soal menampilkan pertanyaan, jawaban siswa, jawaban benar, percobaan ke-berapa, dan poin yang didapat |
| **Kolase SBK** | Mode nonverbal SBK berupa 4 karya kolase vektor: siswa menyeret/mengetuk potongan ke bayangan target, dengan bantuan warna otomatis setelah salah kedua |
| **Dashboard Nilai** | Lihat riwayat kuis, grafik donat nilai terbaru, dan rata-rata nilai per mata pelajaran |
| **Cetak Rapor** | Cetak rapor lengkap dengan info siswa, tabel nilai, dan tanda tangan |
| **Service Worker** | Cache file statis untuk akses offline lebih cepat |
| **Responsive Design** | Tampilan optimal di mobile (480px), tablet (768px), dan desktop |
| **Foto Siswa** | Kartu "Silakan pilih siswa" menampilkan foto sesuai nama, ditambah kartu **Tulis Nama Sendiri** untuk siswa tamu |

---

## 📁 Struktur Folder

```
soal-uas-app/
├── index.html          # Aplikasi shell (pilih kelas/siswa, daftar mapel, dashboard, cetak rapor)
├── kuis.html           # Halaman engine kuis (mode, soal, hasil)
├── manifest.json       # PWA manifest
├── service-worker.js   # PWA offline support (di root agar scope seluruh aplikasi)
├── js/
│   ├── app.js          # Logika dashboard, cetak rapor, render kartu mapel, integrasi GAS
│   └── kuis.js         # Engine kuis, penyimpanan hasil, sintesis suara, integrasi GAS
├── css/
│   └── style.css       # Styling kuis + @media print
├── assets/
│   ├── siswa/          # Foto siswa untuk halaman pilih siswa (WebP)
│   ├── matematika/     # uang/ & barang/ untuk soal Berhitung (WebP)
│   ├── pai/            # hijaiyah/ & salat/ untuk soal PAI (WebP)
│   ├── ipa/            # waktu/ & tumbuhan/ untuk soal IPA (WebP)
│   ├── ipu/            # profesi/ & jualbeli/ untuk soal IPU (WebP)
│   ├── rapor/          # Kop surat rapor cetak
│   └── sumber/         # Foto asli sebelum di-crop (di-ignore git)
├── data/
│   ├── pai.json        # Soal PAI (verbal + nonverbal gambar hijaiah & gerakan salat)
│   ├── bahasa.json     # Soal Bahasa (huruf hilang, susun kalimat, kata rumpang)
│   ├── matematika.json # Soal Matematika (verbal + nonverbal)
│   ├── ipa.json        # Soal IPA (verbal + nonverbal)
│   ├── ipu.json        # Soal IPU (verbal + nonverbal)
│   └── sbk.json        # Soal SBK (verbal + 4 karya kolase nonverbal)
├── gas/
│   └── Code.gs         # Backend Google Apps Script (Google Spreadsheet)
├── AGENTS.md           # Panduan untuk agent/developer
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

## 🔗 Backend Google Apps Script (Opsional)

- Kode backend ada di `gas/Code.gs` dan disimpan pada sheet `RiwayatKuis` di Google Spreadsheet.
- Deploy sebagai **Web app** dengan akses **Anyone**, lalu salin URL Web App.
- Tempel URL yang sama ke variabel `GAS_URL` di **`js/app.js` dan `js/kuis.js`** (keduanya diperlukan: GET untuk menarik nilai, POST untuk menyimpan).
- Setelah mengubah `gas/Code.gs`, lakukan **Deploy > Manage deployments > Edit > New version**. Menyimpan kode saja tidak memperbarui URL `/exec`.
- Data lama di spreadsheet akan ditarik saat halaman utama dimuat ulang; jika gagal, cek Console browser (respons GAS harus JSON, bukan halaman HTML).
- Tanpa koneksi ke GAS, hasil kuis tetap disimpan di `localStorage` perangkat.

---

## 🐛 Bug Fix yang Sudah Dilakukan

| # | File | Masalah | Solusi |
|---|------|---------|--------|
| 1 | `js/app.js` | Rata-rata rapor menggunakan `riwayat.length` (semua siswa) alih-alih `riwayatCetak.length` (terfilter) | Digunakan `riwayatCetak.length` untuk perhitungan rata-rata dan total |
| 2 | `js/kuis.js` | Tombol Lanjut/Coba Lagi membuat siswa bisa melewati soal yang belum benar dan nilai tidak mencerminkan percobaan | Soal wajib benar, lanjut otomatis setelah 2 detik, poin per percobaan 100/95/90/…/70 |
| 3 | `js/app.js` | Redundansi pengisian `rNama`/`rKelas` di `cetakRapor()` | Dihapus variabel duplikat, tersisa satu sumber kebenaran |
| 4 | `service-worker.js` | `CACHE_NAME` masih `v1`, PWA tidak update file statis | Di-bump setiap aset berubah (saat ini `v22`) |
| 5 | `js/app.js` | `gantiSiswa()` didefinisikan dua kali; versi terakhir mengakses elemen form yang sudah dihapus | Duplikat dihapus, tombol kembali ke pilihan kelas dan membersihkan `localStorage` |
| 6 | `js/app.js` | Filter "Semua Siswa" tidak berfungsi karena string kosong dianggap falsy | Filter dibaca dengan pengecekan `!== null` |
| 7 | `js/app.js` | Data impor GAS memakai nama mapel lengkap sehingga tidak muncul di grafik | Saat impor dan render grafik, nama mapel dipetakan ke id `MAPEL_DATA` |
| 8 | `js/app.js` | Chart lama tidak di-`destroy()` saat reset | Chart dihancurkan sebelum state dikosongkan |
| 9 | `service-worker.js` | Halaman `kuis.html?mapel=...` tidak cocok dengan cache dan update SW menunggu tab lama | Ditambahkan `ignoreSearch`, `skipWaiting()`, dan `clients.claim()` |
| 10 | `service-worker.js` | SW didaftarkan dari `js/` sehingga scope hanya `/js/` dan halaman utama tidak pernah offline | Dipindahkan ke root, pendaftaran diperbarui, SW lama `/js/` di-unregister |
| 12 | `data/pai.json` + `assets/pai/` | Soal nonverbal PAI masih pakai emoji/teks, belum ada gambar asli huruf hijaiah & gerakan salat | Dibuat 15 soal nonverbal gambar: 10 huruf hijaiah (alif–ro) + 5 gerakan salat (takbir, qiyam, ruku, sujud, duduk iftirasy), gambar WebP ~3–10 KB, dicache offline via SW |

---

## 🎨 UI Improvement (Tailwind CSS via CDN)

Proyek ini memperbaharui tampilan dengan **Tailwind CSS melalui CDN** tanpa perlu build step:

- **`index.html`**: Header modern, pemilihan kelas/siswa berbentuk tombol kartu, dashboard dengan grid 2 kolom, dan section cetak rapor yang formal
- **`kuis.html`**: Mode selection (Verbal/Nonverbal) dengan tombol besar, halaman soal dengan progress bar, dan hasil akhir dengan layout satu kolom vertikal
- **`js/app.js`**: Kartu mata pelajaran di-generate pakai Tailwind (border hover, indikator warna)

---

## 🖼️ Soal PAI Nonverbal Berbasis Gambar (v5)

Mata pelajaran **Pendidikan Agama Islam** kini punya 15 soal nonverbal berbasis gambar asli:

| Tema | Jumlah | Deskripsi |
|---|---:|---|
| **Huruf Hijaiah** | 10 | Alif (ا) sampai Ro (ر), pilihan 4 gambar huruf WebP |
| **Gerakan Salat** | 5 | Takbir, Qiyam (berdiri), Ruku, Sujud, Duduk Iftirasy (Tasyahhud) |

- Format soal: teks pertanyaan (mis. “Manakah gambar huruf Jim?”) + 4 tombol gambar.
- Gambar disimpan di `assets/pai/hijaiyah/` dan `assets/pai/salat/` format **WebP** ukuran 400×400 px.
- Kop surat rapor cetak memakai `assets/rapor/rumela_kop.jpg` (1544×308 px) di bagian atas halaman cetak.
- Halaman rapor memakai ukuran kertas **F4/Folio (210 × 330 mm)** lewat `@page` di `index.html`; kertas Legal (216 × 356 mm) juga muat dengan isi tetap satu halaman.
- Ukuran total aset ±1,2 MB (termasuk kop rapor dan foto soal); dicache oleh Service Worker (`CACHE_NAME: slb-kuis-v22`) untuk akses offline.
- Sumber gambar: Wikimedia Commons (Public domain & CC BY-SA 3.0), lihat `assets/pai/KREDIT.md`.
- Engine kuis (`js/kuis.js`) mendeteksi field `gambar` pada pilihan dan merender `<img>`.
- Soal adab lama dihapus agar total tetap 15 soal.

## 🧒 Foto Siswa di Halaman Pilih Siswa

Halaman "Silakan pilih siswa" menampilkan foto bulat untuk siswa yang sudah punya berkas gambar.

- Berkas disimpan di `assets/siswa/` dengan nama huruf kecil sesuai nama siswa: `fauzan.webp`, `gibran.webp`, `ibad.webp`, `rama.webp`, `syafiq.webp`, `syahna.webp`.
- Foto dipotong melingkar lewat CSS `.foto-siswa` (`object-fit: cover`), jadi rasio gambar asli tidak perlu diubah.
- Kartu **Tulis Nama Sendiri** (`app.pilihSiswaSendiri()`) memakai lingkaran abu-abu berisi ✏️ lewat class `.foto-siswa.foto-kosong`; nama diketik lewat `prompt()` lalu disimpan seperti siswa biasa.
- Menambah siswa tetap cukup: salin satu blok `<button onclick="app.pilihSiswa('Nama')">` lalu ganti nama; bila ada fotonya, taruh file di `assets/siswa/`, ganti `<span class="foto-siswa foto-kosong">` menjadi `<img src="assets/siswa/<nama>.webp" ...>`, lalu tambahkan path-nya ke `ASSET_FILES` di `service-worker.js` dan bump `CACHE_NAME`.

---

## 💵 Soal Berhitung Nonverbal Berbasis Gambar

Mata pelajaran **Berhitung** kini punya 15 soal nonverbal bertema uang & belanja:

| Tema | Jumlah | Deskripsi |
|---|---:|---|
| **Mengenal Uang** | 9 | Nilai pecahan Rp1.000–Rp100.000, memilih gambar uang, menjumlah/mengurangi nilai uang |
| **Belanja Barang** | 6 | Total harga barang, kembalian, dan uang yang kurang |

- 7 gambar uang asli (bertanda SPESIMEN) + 11 gambar barang (beras, minyak, gula, deterjen, teh, kopi, kopimix, Dancow, Lay's, mi goreng, mi rebus).
- Gambar disimpan di `assets/matematika/uang/` dan `assets/matematika/barang/` format **WebP** (±370 KB total, dari 8 MB PNG asli).
- Harga barang: beras Rp50.000, minyak Rp20.000, gula/teh/deterjen/Lay's Rp10.000, Dancow Rp15.000, mi Rp3.000, kopi Rp2.000.
- Urutan soal **tetap**: mengenal uang → menghitung nilai uang → belanja barang (tidak diacak).
- Engine mendukung `{ "gambar", "label" }` di `baris` untuk menampilkan gambar barang beserta label harga.
- Gambar `gula.png` asli berlatar kotak-kotak; latarnya dibersihkan menjadi putih saat dikonversi.

---

## 🌱 Soal IPA Nonverbal Berbasis Foto

Mode **nonverbal IPA** berisi 15 soal bertema waktu sehari-hari dan bagian tumbuhan, memakai ilustrasi foto (WebP, potret 9:16) di `assets/ipa/waktu/` dan `assets/ipa/tumbuhan/`:

| Tema | Jumlah | Deskripsi |
|---|---:|---|
| **Waktu Sehari-hari** | 7 | Pagi, siang, sore, malam; foto matahari terbit/tinggi/terbenam, suasana malam, berangkat sekolah, tidur malam |
| **Bagian Tumbuhan** | 8 | Daun, batang, akar, bunga, buah, biji; fungsi akar & daun |

- Foto soal: `pagi`, `siang`, `sore`, `malam`, `berangkat`, `tidur-malam` di `assets/ipa/waktu/`; `daun`, `batang`, `akar`, `bunga`, `buah`, `biji` di `assets/ipa/tumbuhan/` (semua `.webp`).
- Dua bentuk soal: **foto di badan soal + pilihan** (emoji + label waktu, atau kata nama bagian) dan **pilihan berupa foto** dengan label di bawahnya.
- Kelas CSS khusus IPA: `.gambar-soal.foto.ipa` (foto soal lebih besar) dan `.pilihan-gambar.pilihan-kata` (kata nama bagian tidak memakai emoji).
- Soal verbal IPA (12 soal) tidak diubah.
- Urutan soal tetap sesuai urutan di `data/ipa.json`.

---

## 🔀 Pengacakan Pilihan Jawaban

Berlaku untuk **semua mapel**, mode verbal maupun nonverbal:

- Urutan pilihan jawaban diacak setiap kali soal ditampilkan memakai **Fisher–Yates** (`acakPilihan()` di `js/kuis.js`), sehingga jawaban benar tidak selalu berada di pilihan A.
- **Urutan soal tidak diacak** — tetap mengikuti urutan array di `data/*.json`.
- Saat siswa salah lalu mengulang soal yang sama, urutan pilihan **tidak berubah** (tidak membingungkan).
- Jawaban benar tetap ditandai setelah salah dua kali; penandaan mencocokkan teks opsi secara persis, alamat gambar, atau label `sub` — bukan berdasarkan posisi.

---

## 🧑‍🏫 Soal IPU Berbasis Foto (Profesi & Jual Beli)

Mapel **IPU** memakai foto ilustrasi (WebP) di `assets/ipu/profesi/` dan `assets/ipu/jualbeli/` untuk **kedua mode**, masing-masing 15 soal:

| Mode | Bentuk soal | Jumlah |
|---|---|---:|
| **Verbal** | Foto di kotak cerita + pertanyaan + pilihan **kata** (membaca) | 15 |
| **Nonverbal** | Pertanyaan + pilihan **berupa foto** (tanpa label) | 15 |

| Tema | Jumlah per mode | Deskripsi |
|---|---:|---|
| **Profesi** | 9 | Guru, dokter, polisi, petani, pedagang, nelayan; mengenal tempat kerja (sekolah, rumah sakit, sawah) |
| **Jual Beli** | 6 | Pembeli, penjual, bayar, beli, kasir, warung |

- Foto profesi/tempat kerja di `assets/ipu/profesi/`: `guru`, `dokter`, `polisi`, `petani`, `pedagang`, `nelayan`, `sekolah`, `rumah-sakit`, `sawah`, `kantor-polisi`, `kapal-nelayan`; foto jual beli di `assets/ipu/jualbeli/`: `pembeli`, `penjual`, `bayar`, `beli`, `kasir`, `warung`.
- **Verbal:** foto ditulis di `cerita` sebagai `<img class='foto-cerita' …>`; jawaban tetap pilihan teks A/B/C.
- **Nonverbal:** semua pilihan memakai field `{ "gambar", "benar" }` sehingga siswa memilih foto profesi/kegiatan yang benar; tidak ada pilihan kata.
- Kelas CSS khusus IPU: `.cerita .foto-cerita` (foto soal verbal), `.gambar-soal.foto.ipu` (foto di badan soal nonverbal), dan `.pilihan-gambar.pilihan-foto-ipu` (foto pilihan lebih besar).
- Posisi jawaban benar **diacak setiap kali soal ditampilkan**; lihat bagian “Pengacakan Pilihan Jawaban”.

---

## 🔤 Soal Bahasa (Huruf, Kata & Menyusun Kalimat)

Mapel **Berbahasa** berisi 15 soal verbal + 15 soal nonverbal yang menguji huruf, ejaan, dan menyusun kalimat.

| Mode | Jenis | Jumlah | Contoh |
|---|---|---:|---|
| Verbal | Huruf hilang | 8 | `B▢KU` → pilih **U** |
| Verbal | Susun kalimat (3 kata) | 7 | `susu · minum · Adik` → **Adik minum susu.** |
| Nonverbal | Benda di sekolah | 5 | ✏️ `P_NSIL` → pilih **E** (PENSIL) |
| Nonverbal | Uang | 5 | foto Rp1.000 → `S_RIB_` → **E, U** (SERIBU) |
| Nonverbal | Transaksi | 5 | 🏪 `WA_UN_` → **R, G** (WARUNG) |

- Soal nonverbal menampilkan satu gambar + kata berlubang. Siswa mengetuk huruf yang hilang; setiap kotak punya 3 pilihan huruf besar (tanpa mengetik).
- Sebagian besar soal punya 1 kotak; kata panjang (SERIBU, LIMA RIBU, WARUNG, PENJUAL, PEMBELI) punya 2 kotak dengan label "Huruf ke-1" dan "Huruf ke-2".
- Topik uang memakai foto uang asli dari `assets/matematika/uang/` (Rp1.000 untuk SERIBU, Rp5.000 untuk LIMA RIBU); soal lain memakai emoji.
- Huruf yang dikosongkan tidak pernah muncul dua kali di kata itu, jadi jawabannya selalu tunggal.
- Kotak dinilai setelah **semua** kotak terisi. Salah = percobaan gagal (poin −5); setelah salah kedua, huruf benar diisi otomatis dan tinggal diklik.
- Riwayat, rapor, dan data GAS mencatat **kata lengkap** (mis. `SERIBU`), bukan potongan huruf.
- Urutan soal tetap: sekolah → uang → transaksi.

---

## 🎨 Soal SBK Nonverbal: Kolase Vektor

Mapel **SBK** berisi 15 soal verbal + 4 **karya kolase** nonverbal. Siswa menyusun gambar dari potongan bentuk vektor (SVG), tanpa foto atau aset gambar baru.

| Karya | Bagian |
|---|---:|
| Apel Merah | 4 |
| Rumah Sederhana | 4 |
| Ikan Hias | 4 |
| Bunga Matahari | 6 |

- Setiap karya punya papan 4:3 dan deretan kartu potongan. Semua bayangan target tampil sebagai siluet netral sejak awal.
- Dua cara menempatkan: **seret** potongan ke bayangannya, atau **ketuk** potongan lalu ketuk bayangannya (untuk siswa yang sulit menyeret).
- Lepas di luar target = potongan kembali ke laci, tanpa penalti. Snap selalu aktif.
- Salah menempatkan menaikkan percobaan (poin 100 → 95 → 90 → … minimal 70). Setelah salah kedua, semua bayangan yang belum terisi diberi warna aslinya sebagai petunjuk.
- Satu karya dinilai sebagai **satu soal**. Halaman hasil memakai istilah **"Jumlah karya"** dan **"Karya 1..4"**.
- Bunyi menempel/salah disintesis dengan Web Audio, tidak memakai berkas audio.
- Urutan karya tetap: apel → rumah → ikan → bunga matahari.

---

## ✨ Fitur Baru (Detail Jawaban per-Soal)

- Setiap jawaban siswa dicatat dengan: `pertanyaan`, `jawabanSiswa`, `jawabanBenar`, `percobaan`, dan `poin`
- Siswa mencoba sampai benar; jawaban benar baru ditandai setelah salah kedua
- Setelah jawaban benar, soal berikutnya terbuka otomatis dalam 2 detik
- Halaman hasil menampilkan **daftar setiap soal** lengkap informasi di atas
- Header cetak menampilkan: Nama, Kelas, Mata Pelajaran, Mode, Tanggal
- `@media print` di `kuis.html` menyembunyikan tombol interaktif dan menampilkan hanya hasil + detail saat dicetak

---

## 🧮 Sistem Penilaian

Siswa tidak bisa pindah soal sebelum menjawab benar. Poin tiap soal bergantung pada percobaan ke berapa jawaban benar diberikan:

| Percobaan benar | Poin soal |
|---|---:|
| Pertama | 100 |
| Kedua | 95 |
| Ketiga | 90 |
| Keempat | 85 |
| Kelima | 80 |
| Keenam | 75 |
| Ketujuh dan seterusnya | 70 |

- Nilai akhir = `total poin / jumlah soal` (skala 0–100), sehingga nilai minimum 70.
- Jawaban benar baru ditandai setelah siswa salah **dua kali** agar masih ada kesempatan mencoba sendiri.
- Data yang dikirim ke spreadsheet tetap memakai kolom lama: `skor` = nilai akhir, `benar` = jumlah soal benar pada percobaan pertama, `total` = jumlah soal.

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