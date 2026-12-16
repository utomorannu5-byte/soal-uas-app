# AGENTS.md

Panduan kerja untuk agent di repo **Aplikasi Kuis UAS SLB Rumah Melati**.
Semua UI, komentar, dan commit message memakai **bahasa Indonesia** — pertahankan itu.

## Menjalankan & memverifikasi

Repo ini statis: **tidak ada `package.json`, build, lint, typecheck, atau test suite**.
Jangan mengarang perintah `npm`/`pnpm`.

```bash
python3 -m http.server 5500     # atau: python -m http.server 5500
# buka http://localhost:5500
```

- Wajib lewat HTTP. Membuka `index.html` via `file://` membuat `fetch()` data JSON dan Service Worker gagal.
- Verifikasi selalu manual di browser (Console + tab Network). Alur minimum: pilih kelas → pilih siswa → buka mapel → jawab kuis → cek Dashboard Nilai → Cetak Rapor.
- Cek sintaks cepat: `node --check js/app.js` (ulangi untuk `js/kuis.js` dan `service-worker.js`).
- Untuk menguji dari awal, hapus key `localStorage` (lihat di bawah) atau klik **Reset Data** di dashboard.

## Peta arsitektur

| Bagian | Peran |
|---|---|
| `index.html` + `js/app.js` | App shell: pilih kelas/siswa, kartu mapel, dashboard nilai, filter siswa, cetak rapor. `app.init()` dipanggil di akhir file. |
| `kuis.html` + `js/kuis.js` | Engine kuis, dibuka dengan `kuis.html?mapel=<id>`. Mode `verbal`/`nonverbal`, skor, rincian jawaban, cetak hasil. Nonverbal SBK memakai `renderKolase()` (papan SVG + potongan). |
| `data/*.json` | Bank soal, satu file per mapel (`pai`, `bahasa`, `matematika`, `ipa`, `ipu`, `sbk`). PAI nonverbal kini memakai field `gambar` pada pilihan (WebP di `assets/pai/`). |
| `css/style.css` | Masih dipakai untuk elemen kuis, badge tema, kelas `.nilai-*`, dan `@media print`. Tailwind CDN hanya untuk layout. Jangan hapus CSS ini. |
| `assets/siswa/*.webp` | Foto siswa di halaman "Silakan pilih siswa" (`.foto-siswa`). Nama file huruf kecil sesuai nama siswa; siswa tanpa foto memakai `.foto-siswa.foto-kosong` berisi emoji. |
| `assets/<mapel>/<tema>/*.webp` | Foto soal per mapel: `pai/hijaiyah`, `pai/salat`, `ipa/waktu`, `ipa/tumbuhan`, `ipu/profesi`, `ipu/jualbeli`, `matematika/uang`, `matematika/barang`. Kop rapor di `assets/rapor/`; foto asli sebelum crop di `assets/sumber/` (di-ignore git). |
| `gas/Code.gs` | Backend Google Apps Script (sheet `RiwayatKuis`). Di-deploy terpisah di script.google.com; bukan bagian yang disajikan server lokal. |
| `manifest.json`, `service-worker.js` | PWA. SW **wajib di root**; jika ditaruh di `js/`, scope-nya hanya `/js/` dan halaman utama tidak terkontrol. |

**Satu mapel terdaftar di tiga tempat** dan harus tetap sinkron saat menambah/mengganti mapel:
1. `MAPEL_DATA` di `js/app.js` (urutan = urutan kartu & grafik)
2. `fileMap` di `js/kuis.js`
3. `DATA_FILES` di `service-worker.js`

Jika dokumentasi dan kode berbeda, percayai kode; `README.md` adalah dokumentasi pengguna, bukan sumber kebenaran.

## Jebakan penting

- **`GAS_URL` diduplikasi** di `js/app.js` dan `js/kuis.js`. Setelah deploy ulang Web App, ganti di **kedua** file. Guard `includes('script.google.com')` membuat integrasi nonaktif diam-diam jika URL kosong/salah.
- **`ContentService.TextOutput` tidak punya `setHeaders()`**. Jangan menambahkan header CORS manual di `gas/Code.gs`; method itu menyebabkan `doGet` mengembalikan halaman error HTML dan data spreadsheet tidak pernah tertarik. CORS web app ditangani Google. Gunakan juga `ContentService.MimeType.JSON` (bukan `MIME_TYPE_JSON`).
- Setelah mengubah `gas/Code.gs`, lakukan **Deploy > Manage deployments > Edit > New version**. Menyimpan kode saja tidak memperbarui URL `/exec` yang sedang dipakai aplikasi.
- **Kirim nilai ke GAS memakai `mode: 'no-cors'`**: response tidak bisa dibaca dan error tidak terlihat. Pastikan deployment GAS di-set "Anyone", lalu cek baris baru di spreadsheet.
- **Daftar siswa di `#siswaGrid` adalah HTML statis** (bukan dari JSON): 6 siswa berfoto (Fauzan, Gibran, Ibad, Rama, Syafiq, Syahna) + kartu **Tulis Nama Sendiri** (`app.pilihSiswaSendiri()`) yang memanggil `prompt()` lalu menyerahkan nama ke `pilihSiswa()`. Nama dibatasi 24 karakter dan hanya huruf/angka/spasi/titik/tanda hubung agar aman saat dirender di dropdown & tabel.
- **`localStorage`** key: `slb_siswa`, `slb_riwayat`, `slb_filter_siswa`. Halaman utama **selalu** dibuka di section sambutan "Pilih Kelas" (`app.init()` memanggil `tampilkanPilihKelas()`); siswa terakhir **tidak** dipulihkan otomatis karena laptop dipakai bergantian. `slb_siswa` hanya ditulis `index.html`/`app.js` dan dibaca `kuis.js` untuk mengisi nama & kelas pada hasil kuis.
- **Dedupe GAS** memakai kunci `tanggal|namaSiswa|namaMapel`. Mengubah format `tanggal` akan menduplikasi data.
- **`CACHE_NAME` di `service-worker.js` harus di-bump** setiap kali file shell/data/aset berubah. Service worker bersifat *cache-first* untuk origin yang sama, jadi tanpa bump browser menyajikan versi lama. File baru juga harus ditambahkan ke `SHELL_FILES`/`DATA_FILES`/`ASSET_FILES`. Saat ini `v24` (4 karya kolase vektor SBK + soal Bahasa kata rumpang + Berhitung gambar + IPA foto + IPU foto + foto siswa + kop & kertas F4 rapor + footer "Kelas Pak Rannu 2026" + opsi kelas SMALB/LANJUTAN/VOKASIONAL + kartu "Tulis Nama Sendiri").
- Service worker memakai `ignoreSearch` (agar `kuis.html?mapel=...` tetap terbuka offline), serta `skipWaiting()`/`clients.claim()` agar versi baru langsung aktif. Jangan hapus tanpa menggantinya dengan strategi update lain.
- **Offline tidak penuh**: `index.html` memuat Tailwind dan Chart.js dari CDN, sedangkan service worker hanya menangani origin sendiri. Tanpa internet, styling dan grafik bisa gagal walau halaman ter-cache.
- **Skor kuis = `Math.round(totalPoin / total)`**, dengan poin per soal `Math.max(70, 100 - (percobaan - 1) * 5)`. Soal wajib benar sebelum lanjut; jawaban benar baru ditandai setelah salah kedua. `benar` yang dikirim ke GAS adalah jumlah soal benar pada **percobaan pertama**. Ambang predikat warna (70/40) dan `getPredikat()` (85/70/55/40) terpisah — jaga konsistensi jika mengubah kebijakan nilai.
- Navigasi kuis memakai timer (`timerLanjut` 2 detik setelah jawaban benar, `timerAktifkan` 1 detik setelah jawaban salah). Selalu batalkan timer lewat `bersihkanTimer()` saat pindah soal; jangan menambah timer baru tanpa membersihkannya.
- **Rapor cetak memakai kertas F4** lewat `@page { size: 210mm 330mm; margin: 12mm }` di `<style>` `index.html` (khusus halaman index; `@page` bernama/`page:` sempat menghasilkan halaman kosong A4 sebelum & sesudah rapor, jadi jangan dikembalikan ke pola itu). Padding `#raporCetak > div` dihapus saat print karena margin diatur `@page`; header & footer aplikasi diberi class `sembunyi-cetak` agar tidak ikut tercetak.
- **Soal nonverbal IPA memakai foto potret** (`assets/ipa/waktu/*.webp` dan `assets/ipa/tumbuhan/*.webp`, nama file di `data/ipa.json`): 7 soal tema `waktu` + 8 soal tema `tumbuhan`. Foto di badan soal butuh class `.gambar-soal.foto.ipa` (`.ipa` ditambahkan di `renderNonverbal()`), sedangkan pilihan berupa kata memakai `.pilihan-gambar.pilihan-kata` agar font tidak terlalu besar. Pilihan foto memakai field `{ "gambar", "sub" }`; pilihan kata cukup `{ "isi": "Daun", "benar": true }` tanpa `sub`.
- **Soal IPU memakai foto profesi/jual beli** (`assets/ipu/profesi/*.webp` dan `assets/ipu/jualbeli/*.webp`): 9 soal tema `profesi` + 6 soal tema `jualbeli` di **kedua mode**. Verbal menaruh foto di `cerita` sebagai `<img class='foto-cerita' …>` dengan pilihan teks; nonverbal memakai pilihan **berupa foto** `{ "gambar", "benar" }` tanpa label. Foto badan soal nonverbal diberi `.gambar-soal.foto.ipu`, pilihan fotonya `.pilihan-gambar.pilihan-foto-ipu` (keduanya ditambahkan di `renderNonverbal()` bila tema `profesi`/`jualbeli`). Jangan mengembalikan pilihan kata pada soal nonverbal IPU — jawaban nonverbal harus berupa gambar. Posisi pilihan **semua mapel** diacak di `renderVerbal()`/`renderNonverbal()` memakai `acakPilihan()` (Fisher–Yates); urutan soal tetap, dan jangan menandai jawaban benar berdasarkan indeks. `tandaiJawabanBenar()` mencocokkan teks opsi verbal secara persis (bukan `includes`, agar opsi "AU" tidak dianggap jawaban "A"), alamat `gambar` untuk pilihan foto, dan label `sub` untuk pilihan berlabel. Karena pilihan foto tidak punya label, riwayat/rapor memakai `namaGambar()` untuk mengubah nama file menjadi teks (mis. `rumah-sakit` → "Rumah Sakit").
- **Soal kata rumpang** memakai alur sendiri: `isiHurufRumpang()` mengisi kotak dan penilaian baru jalan setelah **semua** kotak terisi; `pilihJawaban()` dipanggil dengan parameter ketiga `{ jawabanSiswa, jawabanBenar }` agar riwayat mencatat kata lengkap. `aktifkanPilihan()` hanya mengosongkan kotak bila `rumpangTerbuka === false` — setelah salah kedua kotak sengaja dibiarkan terisi (jawaban benar ditandai).
- **Soal kolase SBK** memakai `renderKolase()`: potongan bisa diseret (Pointer Events, `touch-action: none`) atau diketuk lalu bayangannya diketuk. Penempatan salah menaikkan `percobaan`; setelah salah kedua semua bayangan diberi warna asli sebagai petunjuk. Saat semua target terisi, `selesaikanKolase()` memanggil `pilihJawaban()` dengan ringkasan teks, jadi poin, riwayat, dan GAS tetap lewat jalur yang sama. Satu karya dinilai sebagai satu soal (Opsi A).

## Format data soal (field dibaca persis, jangan rename)

Verbal: `{ "tema", "cerita" (boleh HTML), "pertanyaan", "pilihan": [{ "teks", "benar" }] }`
Nonverbal: `{ "tema", "prompt", "baris": [{ "emoji" } | { "uang" } | { "gambar", "label"? } | { "op" } | { "tanya" }], "pilihan": [{ "isi", "sub", "benar" } | { "gambar", "sub", "benar" }] }`
Nonverbal kata rumpang: `{ "tema", "prompt", "baris": [{ "emoji" } | { "gambar" }], "kata": "S_RIB_", "lengkap": "SERIBU", "rumpang": [{ "jawab": "E", "pilihan": ["A", "E", "I"] }, ...] }`
- Jumlah `_` di `kata` wajib sama dengan panjang `rumpang`, dan `kata` harus sepanjang `lengkap` (spasi dihitung, boleh ada satu spasi seperti `"LIM_ RIB_"`).
- Huruf `jawab` **tidak boleh muncul lebih dari sekali** di `lengkap`; kalau dobel, jawabannya ambigu (mis. `BUKU` jangan dikosongkan di huruf U).
- `lengkap` dipakai untuk riwayat, rapor, dan GAS — bukan potongan huruf.

Menambah `tema` baru juga perlu entri di `labelTema` dan pemetaan class di `renderNonverbal()` (`js/kuis.js`); tanpa itu badge tampil generik dan styling gambar tidak aktif.
- Tema Bahasa: `huruf` & `kalimat` (verbal), `sekolah`, `uang`, `transaksi` (nonverbal kata rumpang). Soal nonverbal lama (`hurufawal` & `urutan`) sudah dihapus; jangan mengembalikan `pilihan` pada soal yang punya `rumpang`.
- Tema kolase: soal dengan `tipe: "kolase"` dirender `renderKolase()` dan tidak memakai `pilihan`.

Kolase nonverbal (SBK): `{ "tipe": "kolase", "tema": "kolase", "judul", "prompt", "target": [{ "id", "nama", "bentuk", "warna", "x", "y", "ukuran", "rotasi", "z" }], "potongan": [{ "id", "target" }] }`
- `bentuk`: `circle`, `oval`, `square`, `rect`, `triangle`, `leaf`, `hexagon` — digambar sebagai SVG, bukan foto.
- `x`/`y` berskala 0..1 pada papan 800×600; `ukuran` dalam satuan papan (100 = bentuk penuh); `z` menentukan urutan tumpukan.
- `potongan[].target` menunjuk `target.id`; nama & warna kartu diambil dari target. Semua pasangan harus tepat sebelum karya selesai.

## Kontrak data dashboard (sudah diperbaiki — jangan diregresi)

- Filter siswa memakai **string kosong untuk "Semua Siswa"**. Jangan menulis `localStorage.getItem(...) || siswa.nama`; gunakan pengecekan `!== null` seperti di `renderDashboard()`.
- Riwayat lokal memakai **id mapel** (`pai`), data impor GAS bisa memakai **nama lengkap**. Pemetaan GAS dan `renderChart()` harus menerima keduanya (`m.id === r.mapel || m.nama === r.mapel`).
- `resetData()` dan `renderChart()` wajib `destroy()` chart lama sebelum membuat chart baru.
- Jangan mendefinisikan ulang method `app` (mis. `gantiSiswa`) di tempat lain; definisi terakhir menimpa yang pertama. `gantiSiswa()` harus kembali ke `#pilihKelasSection` dan menghapus `slb_siswa`/`slb_filter_siswa`.

## Konvensi perubahan

- Pertahankan gaya **tanpa build step**: HTML/CSS/JS langsung + CDN.
- Semua path aset relatif (`data/...`, `css/...`) karena aplikasi diasumsikan disajikan dari root domain.
- Jangan memindahkan logika ke framework atau menambah dependency build tanpa diminta.
- Data JSON harus valid (tanpa trailing comma). `innerHTML` memang dipakai untuk `cerita`/`pertanyaan`; jangan masukkan konten dari input pengguna ke sana.
- Sebelum commit, pastikan setiap `getElementById()` punya id pasangan di HTML terkait (`app.js` ↔ `index.html`, `kuis.js` ↔ `kuis.html`); referensi ke id yang sudah dihapus adalah sumber error runtime yang paling sering terjadi di repo ini.
- Urutan soal **selalu mengikuti urutan array** di JSON mapel. Berhitung sengaja tetap: mengenal uang → menghitung nilai uang → belanja. Jangan menambahkan flag pengacak.
- Setelah mengubah file yang di-cache, bump `CACHE_NAME`, lalu lakukan hard reload / unregister service worker saat menguji.
