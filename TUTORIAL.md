# Tutorial Lensa Kita: Spreadsheet → Website → GitHub

## Sudah pernah memasang versi sebelumnya? Ikuti ini saja
Jangan impor Excel lagi, karena **Ganti spreadsheet** akan menghapus pesanan yang sudah ada.
1. Spreadsheet lama > **Ekstensi > Apps Script**: ganti seluruh kode dengan `Code.gs` baru, simpan.
2. Pilih fungsi **setup** > **Jalankan**. Kolom dan sheet baru ditambahkan, data lama tetap.
3. **Terapkan > Kelola deployment > pensil > Versi: Versi baru > Deploy**. URL tidak berubah.
4. Di `js/data.js` yang baru, tempel lagi URL `/exec` milikmu (file di zip masih kosong).
5. Upload ulang **semua isi folder** ke repo GitHub yang sama, lalu tunggu 2 menit dan tekan Ctrl+F5.
6. Isi sheet **Pembayaran** (bagian 6a).
7. Cek `URL_KAMU/exec?action=cek` menampilkan `"versi":"v7"`.

## 0. Cara kerjanya
```
Website (GitHub Pages)  ⇄  Apps Script (URL /exec)  ⇄  Google Spreadsheet
   js/data.js                 apps-script/Code.gs          4 sheet
```
Website tidak membaca spreadsheet secara langsung. Apps Script menjadi perantaranya.

Siapkan: akun Google **pribadi** (akun kampus sering melarang akses "Anyone"), akun GitHub, dan isi folder zip ini yang sudah diekstrak.

## 1. Membuat spreadsheet (kosong, baru)
1. Buka https://sheets.new, beri nama `LensaKita_Pemesanan`.
2. **File > Impor > Upload** `LensaKita_Pemesanan.xlsx` (versi baru) > **Ganti spreadsheet** > Impor data. Tanpa impor juga bisa, karena `setup` membuat semua sheet sendiri.
3. Klik menu **Ekstensi > Apps Script**.
4. Hapus semua kode bawaan, lalu tempel **seluruh** isi `apps-script/Code.gs`. Klik ikon simpan.
5. Di bagian atas editor, pilih fungsi **setup**, lalu klik **Jalankan**.
6. Izinkan akses: pilih akunmu > *Lanjutan / Advanced* > *Buka (nama project)* > *Izinkan*. Peringatan ini muncul karena script buatanmu sendiri belum diverifikasi Google.
7. Kembali ke spreadsheet. Sekarang ada 5 sheet:

| Sheet | Isi | Diisi oleh |
|---|---|---|
| Stok Alat | ID, nama, kategori, tarif, total unit, tersedia hari ini, sisa setelah dipesan (A–G) | Kamu (A–E), rumus (F, G) |
| Booking Online | Semua pesanan dan pembayaran (A–AA) | Website (A–P, T–AA), kamu (P, Q, U), rumus (R, S) |
| Pembayaran | Rekening tujuan dan metode yang aktif | Kamu |
| Ringkasan | Stok per alat dan total pesanan/denda | Rumus, jangan diketik |
| Petunjuk | Aturan pakai | Otomatis |

`setup` cukup sekali. Kalau terjalankan lagi, data yang sudah ada tidak dihapus.

## 2. Deploy Apps Script
1. Klik **Terapkan / Deploy > Deployment baru**.
2. Klik ikon roda gigi > **Aplikasi web**.
3. **Jalankan sebagai: Saya**. **Yang memiliki akses: Siapa saja (Anyone)**, bukan "Siapa saja yang memiliki akun Google".
4. Klik Deploy, lalu salin **URL aplikasi web** (berakhiran `/exec`).
5. Tes di browser: tempel URL itu lalu tambahkan `?action=cek`. Hasil yang benar:
```json
{"status":"ok","versi":"v7","namaFile":"LensaKita_Pemesanan","jumlahAlat":18,"barisPesanan":0}
```
Kalau yang muncul halaman login, akses belum "Anyone". Jangan lanjut sebelum tes ini berhasil.

## 3. Menyambungkan website
Buka `js/data.js` dengan Notepad atau VS Code, ubah baris ini:
```js
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/XXXXXXXX/exec";
```
Periksa juga `WA_NUMBER`. Simpan, lalu klik dua kali `index.html`. Di halaman Booking Online, pilih tanggal. Harus muncul "Ketersediaan diperbarui pukul ...".

## 4. Upload ke GitHub
### Cara A: lewat browser (paling mudah)
1. github.com > **New repository** > nama `lensakita` > **Public** > **Create**.
2. Klik **uploading an existing file**.
3. Buka folder hasil ekstrak, blok **isinya** (index.html, css, js, assets, apps-script, dst.), lalu seret ke GitHub. Jangan seret folder induknya.
4. Klik **Commit changes**.

### Cara B: lewat terminal (perlu Git), jalankan di dalam folder project
```bash
git init
git add .
git commit -m "Website Lensa Kita"
git branch -M main
git remote add origin https://github.com/USERNAME/lensakita.git
git push -u origin main
```

### Mengaktifkan website
Repo > **Settings > Pages** > Source: **Deploy from a branch** > Branch: **main**, folder **/(root)** > **Save**. Tunggu 1–2 menit, lalu buka `https://USERNAME.github.io/lensakita/`.

Jangan pernah mengunggah ekspor spreadsheet yang berisi nama dan nomor pelanggan.

## 5. Tes akhir (di alamat github.io)
1. Booking Online: pilih tanggal **hari ini**, tambah 2 Sony A7 III, buka Keranjang, kirim pesanan.
2. Sheet **Booking Online**: muncul 1 baris di baris 2.
3. Sheet **Ringkasan**: Sony A7 III "Tersedia Hari Ini" turun dari 3 ke 1. Jumlah pesanan = 1.
4. Sheet **Stok Alat** kolom F: juga 1.
5. **Katalog** di web: "Tersedia hari ini: 1 · Dalam pesanan aktif: 2" (maksimal ±30 detik).
6. Booking Online, tanggal hari ini: tombol + Sony A7 III mentok di 1.
7. Ubah tarif di Stok Alat D2: harga di web ikut berubah. Kembalikan lagi setelah tes.
8. Ubah Status menjadi **Dibatalkan**: stok kembali 3.

Pesanan untuk **tanggal mendatang** tidak mengurangi "Tersedia hari ini". Yang bertambah adalah "Dalam pesanan aktif", dan stok berkurang saat tanggal itu dipilih.

## 6. Pemakaian sehari-hari
- Alat diambil: Status **Disewa**. Alat terlambat tetap terhitung keluar selama statusnya Disewa.
- Alat kembali: isi **Tanggal Kembali** dan ubah Status ke **Dikembalikan**. Hari terlambat dan denda terisi otomatis.
- Ubah stok/harga: cukup di sheet Stok Alat (stok 0–5). Website mengikuti, `data.js` tidak perlu diubah.
- Alat baru: tambah baris di Stok Alat (ID unik; kategori Kamera, Lensa, Lighting, Audio, atau Aksesori). Foto dan spesifikasinya ditambahkan di `data.js`; sebelum itu tampil logo.
- Harga atau isi paket: ubah di **dua tempat**, `PAKET` di `Code.gs` dan `PAKET`/`PAKET_ITEMS` di `data.js`.

## 6a. Pembayaran
Pembayaran bersifat **manual** (bukan payment gateway).
1. Sheet **Pembayaran**: ganti semua teks `ISI ...` dengan rekening asli. Kolom E `Ya`/`Tidak`.
2. QRIS (opsional): simpan gambar sebagai `assets/img/qris.png`, upload, ubah QRIS menjadi `Ya`.
3. Pelanggan: Riwayat > **Lanjutkan Pembayaran** > pilih metode > transfer > **Saya sudah bayar**.
4. Kamu: cek uang masuk, lalu ubah kolom **U** (satu baris saja) menjadi:

| Status Bayar | Artinya | Tampil di web |
|---|---|---|
| Belum Bayar | Belum ada konfirmasi | Belum dibayar |
| Menunggu Verifikasi | Pelanggan mengaku sudah bayar | Menunggu konfirmasi admin |
| Lunas | Sudah kamu cek | ✓ Sudah dibayar |
| Ditolak | Uang tidak masuk | Pembayaran ditolak (bisa bayar ulang) |
| Menunggu Refund | Batal setelah bayar/konfirmasi | Menunggu pengembalian uang |
| Sudah Direfund | Uang sudah kamu kembalikan | Uang sudah dikembalikan |

## 6b. Riwayat, pembatalan, dan pengantaran
- Riwayat dibuka **hanya dengan nomor WhatsApp**. Nama dan alamat disamarkan di web.
- **Batalkan Pesanan** tersedia selama status alat Baru atau Diproses. Status menjadi Dibatalkan, stok langsung kembali, dan pesanan yang sudah dibayar menjadi Menunggu Refund (cek dulu uangnya memang masuk).
- **Diantar Kurir** mewajibkan alamat. Alamat lengkap ada di kolom **Z**; waktu batal di kolom **AA**.
- Stok sudah dipegang sejak pesanan dibuat, walaupun belum dibayar. Pesanan yang tidak dibayar bisa kamu batalkan dari kolom P.

**Keterbatasan:** siapa pun yang tahu nomor WhatsApp seseorang bisa melihat dan membatalkan pesanannya. Untuk usaha sungguhan, tambahkan PIN atau kode OTP.

**Tes:** pesan dengan Diantar Kurir > Riwayat (isi nomor saja) > Lanjutkan Pembayaran > Saya sudah bayar > ubah U menjadi Lunas > web "Sudah dibayar" > Batalkan > P = Dibatalkan, U = Menunggu Refund, stok kembali.

## 7. Syntax penyambung
**Website mengirim permintaan** (`js/main.js`):
```js
const r = await fetch(APPS_SCRIPT_URL + "?" + new URLSearchParams(params).toString());
const data = JSON.parse(await r.text());
```
**Apps Script menerima dan menjawab** (`Code.gs`):
```js
function doGet(e) {
  var p = e.parameter;
  if (p.action === "katalog") return json_({ status: "ok", alat: katalog_() });
  if (p.action === "ketersediaan") return json_({ status: "ok", sisa: hitungSisa_(p.tanggal, durasi_(p.durasi)) });
  if (p.action === "checkout") return checkout_(p);
  if (p.action === "pembayaran") return json_({ status: "ok", metode: metode_() });
  if (p.action === "riwayat") return riwayat_(p);
  if (p.action === "bayar") return bayar_(p);
  if (p.action === "batal") return batal_(p);
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
```
(Potongan di atas diringkas untuk penjelasan. Yang ditempel tetap file `Code.gs` utuh.)

**Riwayat, bayar, batal** (`js/pesanan.js`):
```js
apiGet({action:"riwayat", whatsapp:waAktif});
apiGet({action:"bayar", id, whatsapp, metode, pengirim, referensi});
apiGet({action:"batal", id, whatsapp});
```

**Menulis dan membaca sheet:**
```js
var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Booking Online");
sh.getRange(sh.getLastRow() + 1, 1, rows.length, 16).setValues(rows);  // tulis
var data = sh.getDataRange().getValues();                              // baca
```
ID spreadsheet tidak diperlukan karena script menempel pada spreadsheet-nya.

## 8. Kalau ada masalah
| Gejala | Solusi |
|---|---|
| "Website belum terhubung" | `APPS_SCRIPT_URL` di data.js belum diisi |
| "Apps Script tidak mengirim data" | Akses deployment belum "Anyone" |
| `Cannot read properties of null` | `setup` belum dijalankan atau nama sheet diganti |
| Kode diubah tapi hasil tetap lama | Terapkan > Kelola deployment > pensil > Versi: **Versi baru** > Deploy (URL tetap) |
| Web GitHub masih lama | Tunggu 2 menit, lalu Ctrl+F5 |
| Halaman 404 / tanpa desain | `index.html`, `css`, `js` harus ada di root repo |

Catatan: URL `/exec` bisa dilihat publik, jadi orang iseng bisa mengirim pesanan palsu. Tandai saja Dibatalkan.
