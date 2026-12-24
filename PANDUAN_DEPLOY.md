# Panduan Deploy SIPBD Kecamatan Ambulu
*(Vercel + GitHub + Google Apps Script + Google Sheets + Google Drive)*

Dokumen ini memandu pemasangan aplikasi **SIPBD Ambulu** dari nol sampai siap dipakai oleh **48 lembaga** dan **Admin Kecamatan Ambulu**.

---

## Struktur Folder (`c:\SPMI`)
- `index.html` — Halaman utama frontend (untuk **Vercel**)
- `vercel.json` — Konfigurasi header keamanan (CSP, anti-clickjacking) & cache Vercel
- `css/app.css` — Tampilan responsif & format cetak A4 Dokumen PBD
- `js/config.js` — **Saklar `IS_PREVIEW` dan alamat `GAS_URL`**
- `js/api.js` — Klien API GAS + cache IndexedDB + Mode Preview dummy
- `js/pbd-export.js` — Engine pengisi otomatis sheet `3. LEMBAR KERJA RKJP` & `4. LEMBAR KERJA ARKAS` (format Excel asli tetap utuh)
- `js/pbd-doc.js` — Penyusun & engine paginasi Dokumen PBD (RKT upgrade: Benahi/Rutin, 8 SNP, Indikator Keberhasilan, Jadwal 12 Bulan, Verifikasi)
- `js/app.js` — Seluruh logika UI Lembaga & Admin Kecamatan
- `vendor/` — Library SheetJS `xlsx.full.min.js` + font cetak `PBDBonum`
- `gas/Code.gs` — Backend Google Apps Script *(jangan di-upload ke repo GitHub publik; sudah ada di `.gitignore`)*

---

## Langkah 1 — Siapkan Database (Google Sheets + Apps Script)
1. Buka Google Drive → buat **Google Spreadsheet baru**, beri nama: **`DB SIPBD Kecamatan Ambulu`**.
2. Di dalam Spreadsheet, klik menu **Extensions → Apps Script**.
3. Hapus kode bawaan (`myFunction`), lalu salin seluruh isi file **`gas/Code.gs`** dan tempel ke editor. Klik ikon **Save** (`Ctrl+S`).
4. Pada dropdown fungsi di toolbar atas, pilih **`setupDatabase`**, lalu klik **Run**.
5. Saat muncul jendela izin (*Authorization required*):
   - Klik **Review permissions** → pilih akun Google Anda → **Advanced** → **Go to ... (unsafe)** → **Allow**.
6. Setelah selesai, cek kembali Spreadsheet Anda — **11 sheet** (`lembaga`, `pengguna`, `sessions`, `rapor`, `indikator`, `rekomendasi`, `benahi`, `rkjm`, `rkt`, `arkas`, `verifikasi_log`) dan folder Drive **`SIPBD_AMBULU`** otomatis terbuat!

> **Akun Admin Kecamatan awal:**  
> Username: `admin` | Password: `admin2026`  
> *(Aplikasi akan langsung meminta Anda mengganti password setelah login pertama.)*

---

## Langkah 2 — Deploy Web App Google Apps Script
1. Di editor Apps Script, klik **Deploy → New deployment**.
2. Klik ikon gir (**Select type**) → pilih **Web app**.
3. Atur seperti ini:
   - **Description**: `SIPBD Ambulu v2`
   - **Execute as**: **`Me`** *(wajib!)*
   - **Who has access**: **`Anyone`** *(wajib agar frontend Vercel bisa terhubung; keamanan dijaga token sesi di `Code.gs`)*
4. Klik **Deploy**, lalu **salin Web app URL** yang berakhiran `/exec`.

---

## Langkah 3 — Hubungkan Frontend ke GAS
1. Buka file **`js/config.js`**.
2. Ubah dua baris paling atas menjadi:
   ```js
   export const IS_PREVIEW = false;
   export const GAS_URL = 'https://script.google.com/macros/s/XXXX.../exec';
   ```
   *(Ganti dengan URL `/exec` dari Langkah 2.)*

---

## Langkah 4 — Push ke GitHub & Deploy di Vercel
> **Keunggulan Vercel:** Anda bisa memakai repository GitHub **Private** (tetap gratis di plan Hobby!) dan otomatis mendapat header keamanan dari `vercel.json`.

1. Login ke GitHub → buat repository baru (**Private** disarankan), misalnya **`sipbd-ambulu`**.
2. Push isi folder **`c:\SPMI`** (*folder `gas/` otomatis diabaikan oleh `.gitignore`*):
   ```bash
   cd c:\SPMI
   git init
   git add .
   git commit -m "Rilis awal SIPBD Ambulu v2"
   git branch -M main
   git remote add origin https://github.com/USERNAME/sipbd-ambulu.git
   git push -u origin main
   ```
3. Login ke [vercel.com](https://vercel.com) (bisa *Continue with GitHub*).
4. Klik **Add New → Project** → pilih repo **`sipbd-ambulu`** → klik **Import**.
5. Pengaturan build:
   - **Framework Preset**: `Other` (static site)
   - **Root Directory**: `./`
   - **Build Command**: *(biarkan kosong)*
   - **Output Directory**: *(biarkan kosong)*
6. Klik **Deploy**. Dalam ±20 detik aplikasi online Anda siap diakses di:
   `https://sipbd-ambulu.vercel.app` *(bisa juga sambungkan custom domain di **Settings → Domains**)*.

> **Tips:** Setiap kali Anda `git push` pembaruan (misalnya setelah mengubah `js/config.js`), Vercel otomatis melakukan deploy ulang dalam hitungan detik.

---

## Langkah 5 — Tambahkan 48 Akun Lembaga (1 Menit!)
1. Buka URL Vercel Anda → login sebagai **Admin Kecamatan** (`admin` / `admin2026`).
2. Ganti password admin saat diminta.
3. Buka menu **Manajemen Akun → Import Massal 48 Lembaga**.
4. Paste daftar dari Excel dengan format per baris:
   ```text
   20500001;SDN Ambulu 01;PasswordUnik1
   20500002;SDN Ambulu 02;PasswordUnik2
   ```
   *(Bisa juga langsung copy-paste 3 kolom dari Excel — pemisah TAB otomatis terbaca!)*
5. Klik **Simpan** — seluruh 48 akun dan data lembaga langsung terbentuk di Google Sheets. Bagikan NPSN & password awal ke masing-masing operator sekolah.

---

## Migrasi Data dari Versi Offline
Jika ada sekolah yang sudah telanjur mengisi data di **`SIPBD-Offline (1).html`**:
1. Di versi offline → menu **Cadangan Data** → **Unduh cadangan** (`.json`).
2. Di versi online → login dengan NPSN sekolah → menu **Cadangan & Import** → unggah file `.json` tersebut.
3. Seluruh data otomatis masuk ke Google Sheets. *(Setelah itu cukup unggah ulang/pasang file Excel rapor asli di menu Upload Rapor agar tersimpan ke Google Drive.)*

---

## Pemeliharaan & Tips Keamanan
- **Backup rutin**: Cukup duplikat/download Google Spreadsheet **`DB SIPBD Kecamatan Ambulu`** secara berkala (misalnya setiap akhir triwulan).
- **Update kode `Code.gs`**: Jika suatu saat mengedit `Code.gs`, klik **Deploy → Manage deployments → Edit (ikon pensil) → Version: New version → Deploy** agar URL `/exec` tetap sama.
- **Jangan bagikan folder `gas/`** atau Spreadsheet ID ke publik.
