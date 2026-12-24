/**
 * LENSA KITA - Google Apps Script (v7)
 * Tempel di: Spreadsheet > Ekstensi > Apps Script.
 * Jalankan fungsi setup() SATU KALI, lalu deploy sebagai Aplikasi Web.
 */
var VERSI = "v7";
var SH_BAYAR = "Pembayaran";
var TZ = "Asia/Jakarta";
var SH_STOK = "Stok Alat", SH_BOOK = "Booking Online", SH_RING = "Ringkasan", SH_HELP = "Petunjuk";
var MAKS_BARIS = 5000;   // kapasitas baris pesanan
var MAKS_ALAT = 60;      // kapasitas baris alat

// Harus sama dengan PAKET dan PAKET_ITEMS di js/data.js
var PAKET = {
  "Paket Hemat Event": { harga: 275000, isi: { "sony-zv-e10": 1, "rode-wireless-go-ii": 1, "manfrotto-055": 1 } },
  "Paket Pernikahan Premium": { harga: 850000, isi: { "canon-eos-r6": 1, "canon-rf-24-105": 1, "godox-ad200pro": 2, "dji-ronin-rs2": 1, "rode-wireless-go-ii": 1 } }
};

var STOK_AWAL = [
  ["sony-a7iii", "Sony A7 III", "Kamera", 250000, 3],
  ["canon-eos-r6", "Canon EOS R6", "Kamera", 300000, 2],
  ["canon-eos-80d", "Canon EOS 80D", "Kamera", 150000, 2],
  ["fujifilm-x-t4", "Fujifilm X-T4", "Kamera", 200000, 2],
  ["nikon-z6-ii", "Nikon Z6 II", "Kamera", 275000, 1],
  ["sony-zv-e10", "Sony ZV-E10", "Kamera", 150000, 3],
  ["canon-ef-50mm", "Canon EF 50mm f/1.8 STM", "Lensa", 35000, 4],
  ["sigma-16mm", "Sigma 16mm f/1.4 DC DN", "Lensa", 75000, 2],
  ["sony-fe-24-70", "Sony FE 24-70mm f/2.8 GM", "Lensa", 150000, 1],
  ["canon-rf-24-105", "Canon RF 24-105mm f/4L IS USM", "Lensa", 120000, 2],
  ["sony-fe-85", "Sony FE 85mm f/1.8", "Lensa", 100000, 1],
  ["godox-sl60w", "Godox SL60W LED", "Lighting", 75000, 4],
  ["godox-ad200pro", "Godox AD200Pro", "Lighting", 150000, 5],
  ["rode-videomic-pro-plus", "Rode VideoMic Pro+", "Audio", 75000, 5],
  ["rode-wireless-go-ii", "Rode Wireless GO II", "Audio", 120000, 3],
  ["dji-ronin-rs2", "DJI Ronin RS 2 Gimbal", "Aksesori", 100000, 2],
  ["manfrotto-055", "Tripod Manfrotto 055", "Aksesori", 40000, 4],
  ["sd-128gb-v30", "Kartu Memori SD 128 GB V30", "Aksesori", 25000, 5]
];

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

/* ================= 1. MEMBUAT SPREADSHEET ================= */
function setup() {
  var ss = ss_();
  ss.setSpreadsheetTimeZone(TZ);
  var stok = sheet_(ss, SH_STOK), book = sheet_(ss, SH_BOOK), ring = sheet_(ss, SH_RING), help = sheet_(ss, SH_HELP), bayar = sheet_(ss, SH_BAYAR);
  if (book.getMaxColumns() < 27) book.insertColumnsAfter(book.getMaxColumns(), 27 - book.getMaxColumns());

  header_(bayar, ["Metode", "Bank / Penyedia", "Nomor Rekening / HP", "Atas Nama", "Aktif (Ya/Tidak)"]);
  if (bayar.getRange("A2").getValue() === "") bayar.getRange(2, 1, 4, 5).setValues([
    ["Transfer Bank", "ISI NAMA BANK", "ISI NOMOR REKENING", "ISI ATAS NAMA", "Ya"],
    ["E-Wallet", "ISI NAMA E-WALLET", "ISI NOMOR HP", "ISI ATAS NAMA", "Ya"],
    ["QRIS", "QRIS", "Scan kode QR", "Lensa Kita", "Tidak"],
    ["Bayar di Gerai", "-", "-", "-", "Ya"]]);
  if (book.getRange("A2").getValue() === "" && book.getRange("R2").getFormula() !== "") {
    throw new Error("Ini spreadsheet lama. Buat spreadsheet KOSONG baru (sheets.new).");
  }

  // Stok Alat (data yang sudah ada tidak ditimpa)
  header_(stok, ["ID Alat", "Nama Alat", "Kategori", "Tarif per Hari (Rp)", "Total Unit", "Tersedia Hari Ini", "Sisa Setelah Dipesan"]);
  if (stok.getRange("A2").getValue() === "") stok.getRange(2, 1, STOK_AWAL.length, 5).setValues(STOK_AWAL);
  var fStok = [], fSisa = [], fRing = [];
  for (var r = 2; r <= MAKS_ALAT + 1; r++) {
    fStok.push(['=IF(A' + r + '="","",Ringkasan!G' + r + ')']);
    fSisa.push(['=IF(A' + r + '="","",MAX(0,E' + r + '-Ringkasan!D' + r + '))']);
    var B = "'Booking Online'!", rng = function (c) { return B + "$" + c + "$2:$" + c + "$" + MAKS_BARIS; };
    var aktif = "(" + rng("E") + "=A" + r + ")*(" + rng("P") + '<>"Dibatalkan")*(' + rng("P") + '<>"Dikembalikan")*(' + rng("Q") + '="")';
    var telat = "(" + rng("K") + "<TODAY())*(" + rng("P") + '="Disewa")';
    var belumLewat = "(" + rng("K") + ">=TODAY())";
    var adaA = function (isi) { return '=IF($A' + r + '="","",' + isi + ')'; };
    fRing.push([
      "=IF('Stok Alat'!A" + r + '="","",' + "'Stok Alat'!A" + r + ")",
      adaA("'Stok Alat'!B" + r),
      adaA("'Stok Alat'!E" + r),
      adaA("SUMPRODUCT(" + aktif + "*(" + belumLewat + "+" + telat + ")," + rng("G") + ")"),
      adaA("SUMPRODUCT(" + aktif + "*(" + rng("I") + "<=TODAY())*(" + belumLewat + "+" + telat + ")," + rng("G") + ")"),
      adaA("SUMIFS(" + rng("G") + "," + rng("E") + ",A" + r + "," + rng("P") + ',"<>Dibatalkan")'),
      adaA("MAX(0,C" + r + "-E" + r + ")")
    ]);
  }
  stok.getRange(2, 6, MAKS_ALAT, 1).setFormulas(fStok);
  stok.getRange(2, 7, MAKS_ALAT, 1).setFormulas(fSisa);
  stok.getRange(2, 4, MAKS_ALAT, 1).setNumberFormat("#,##0");
  stok.getRange(2, 5, MAKS_ALAT, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireNumberBetween(0, 5).setAllowInvalid(false).build());

  // Booking Online (semua jenis pesanan)
  header_(book, ["ID Pesanan", "Timestamp", "Jenis Pesanan", "Nama Lengkap", "ID Alat", "Nama Alat", "Jumlah Unit",
    "Tarif per Hari (Rp)", "Tanggal Mulai", "Durasi (hari)", "Tanggal Selesai", "Metode Pengambilan",
    "Nomor WhatsApp", "Catatan", "Estimasi Total (Rp)", "Status", "Tanggal Kembali (diisi admin)", "Hari Terlambat", "Denda (Rp)",
    "Metode Bayar", "Status Bayar", "Tanggal Konfirmasi Bayar", "Nama Pengirim", "No. Referensi", "Jumlah Dikonfirmasi (Rp)", "Alamat Pengantaran", "Tanggal Dibatalkan"]);
  book.getRange(2, 27, MAKS_BARIS - 1, 1).setNumberFormat("yyyy-mm-dd hh:mm");
  book.getRange(2, 21, MAKS_BARIS - 1, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(["Belum Bayar", "Menunggu Verifikasi", "Lunas", "Ditolak", "Menunggu Refund", "Sudah Direfund"], true).setAllowInvalid(false).build());
  book.getRange(2, 22, MAKS_BARIS - 1, 1).setNumberFormat("yyyy-mm-dd hh:mm");
  book.getRange(2, 25, MAKS_BARIS - 1, 1).setNumberFormat("#,##0");
  if (book.getMaxRows() < MAKS_BARIS) book.insertRowsAfter(book.getMaxRows(), MAKS_BARIS - book.getMaxRows());
  var n = MAKS_BARIS - 1;
  book.getRange(2, 2, n, 1).setNumberFormat("yyyy-mm-dd hh:mm");
  [9, 11, 17].forEach(function (c) { book.getRange(2, c, n, 1).setNumberFormat("yyyy-mm-dd"); });
  [8, 15, 19].forEach(function (c) { book.getRange(2, c, n, 1).setNumberFormat("#,##0"); });
  book.getRange(2, 16, n, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(["Baru", "Diproses", "Disewa", "Dikembalikan", "Dibatalkan"], true).setAllowInvalid(false).build());
  book.getRange(2, 17, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());
  book.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND(ISNUMBER($R2),$R2>0)').setBackground("#f4cccc")
    .setRanges([book.getRange(2, 1, n, 27)]).build()]);

  // Ringkasan
  header_(ring, ["ID Alat", "Nama Alat", "Total Unit", "Unit Pesanan Aktif", "Sedang Keluar Hari Ini",
    "Total Pernah Dipesan", "Tersedia Hari Ini"]);
  ring.getRange(2, 1, MAKS_ALAT, 7).setFormulas(fRing);
  var col = function (c) { return "'Booking Online'!" + c + "2:" + c + MAKS_BARIS; };
  var unik = function (extra) { return "=COUNTUNIQUE(IFERROR(FILTER(" + col("A") + "," + col("A") + '<>""' + extra + ")))"; };
  var total = [
    ["RINGKASAN UMUM", ""],
    ["Jumlah pesanan", unik("")],
    ["Total estimasi, tanpa yang batal (Rp)", "=SUMIFS(" + col("O") + "," + col("P") + ',"<>Dibatalkan")'],
    ["Total denda (Rp)", "=SUM(" + col("S") + ")"],
    ["Baris terlambat", "=COUNTIF(" + col("R") + ',">0")'],
    ["Pesanan Booking Online", unik("," + col("C") + '="Booking Online"')],
    ["Pesanan Paket", unik("," + col("C") + '="Paket Event & Pernikahan"')],
    ["Pesanan Proyek/Acara", unik("," + col("C") + '="Pemesanan Proyek/Acara"')]
  ];
  ring.getRange(1, 9, total.length, 2).setValues(total);
  ring.getRange("J3:J4").setNumberFormat("#,##0");
  var aktifBayar = col("P") + ',"<>Dibatalkan"';
  ring.getRange(9, 9, 3, 2).setValues([
    ["Sudah lunas (Rp)", "=SUMIFS(" + col("O") + "," + col("U") + ',"Lunas",' + aktifBayar + ")"],
    ["Belum lunas (Rp)", "=J3-J9"],
    ["Pesanan menunggu verifikasi bayar", unik("," + col("U") + '="Menunggu Verifikasi"')]]);
  ring.getRange(12, 9, 1, 2).setValues([["Menunggu refund (Rp)", "=SUMIFS(" + col("O") + "," + col("U") + ',"Menunggu Refund")']]);
  ring.getRange("J9:J10").setNumberFormat("#,##0");
  ring.getRange("J12").setNumberFormat("#,##0");
  ring.getRange("I1").setFontWeight("bold");

  // Petunjuk
  help.getRange(1, 1, 8, 1).setValues([
    ["PETUNJUK LENSA KITA"],
    ["Stok dan harga diubah di sheet 'Stok Alat' (kolom D dan E). Website mengikuti otomatis."],
    ["Status: Baru > Diproses > Disewa > Dikembalikan. Pilih Dibatalkan untuk membatalkan."],
    ["Saat alat kembali: isi 'Tanggal Kembali' DAN ubah Status menjadi Dikembalikan."],
    ["Alat yang belum kembali harus berstatus Disewa agar tetap terhitung keluar."],
    ["Jangan ganti nama sheet atau urutan kolom. Jangan bagikan data pelanggan."],
    ["Isi rekening di sheet Pembayaran. Cek mutasi dulu, baru ubah Status Bayar menjadi Lunas."],
    ["Status Bayar Menunggu Refund: kembalikan uang pelanggan, lalu ubah menjadi Sudah Direfund."]]);
  help.setColumnWidth(1, 600);

  var kosong = ss.getSheetByName("Sheet1");
  if (kosong && kosong.getLastRow() === 0) ss.deleteSheet(kosong);
  SpreadsheetApp.flush();
}

function sheet_(ss, nama) { return ss.getSheetByName(nama) || ss.insertSheet(nama); }
function header_(sh, judul) {
  sh.getRange(1, 1, 1, judul.length).setValues([judul]).setFontWeight("bold").setBackground("#1f1f1f").setFontColor("#ffffff");
  sh.setFrozenRows(1);
}

/* ================= 2. API UNTUK WEBSITE ================= */
function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  try {
    if (p.action === "katalog") return json_({ status: "ok", versi: VERSI, alat: katalog_() });
    if (p.action === "ketersediaan") return json_({ status: "ok", versi: VERSI, sisa: hitungSisa_(p.tanggal, durasi_(p.durasi)) });
    if (p.action === "checkout") return checkout_(p);
    if (p.action === "pembayaran") return json_({ status: "ok", metode: metode_() });
    if (p.action === "riwayat") return riwayat_(p);
    if (p.action === "bayar") return bayar_(p);
    if (p.action === "batal") return batal_(p);
    if (p.action === "cek") {
      return json_({ status: "ok", versi: VERSI, namaFile: ss_().getName(),
        jumlahAlat: stok_().length, barisPesanan: pesanan_().length });
    }
    return json_({ status: "ok", versi: VERSI, info: "API Lensa Kita aktif" });
  } catch (err) {
    return json_({ status: "error", message: String(err) });
  }
}

function stok_() {
  return ss_().getSheetByName(SH_STOK).getDataRange().getValues().slice(1)
    .filter(function (r) { return r[0] !== ""; })
    .map(function (r) {
      return { id: String(r[0]).trim(), nama: String(r[1]), kategori: String(r[2]), harga: Number(r[3]) || 0, stok: Number(r[4]) || 0 };
    });
}

// Pesanan yang masih menahan unit
function pesanan_() {
  var hariIni = toStr_(new Date());
  return ss_().getSheetByName(SH_BOOK).getDataRange().getValues().slice(1)
    .filter(function (r) { return r[0] !== ""; })
    .map(function (r) {
      var status = String(r[15]).trim(), selesai = toStr_(r[10]);
      var lepas = status === "Dibatalkan" || status === "Dikembalikan" || r[16] !== "";
      if (status === "Disewa" && selesai < hariIni) selesai = hariIni;   // terlambat: belum kembali
      return { id: String(r[4]).trim(), jumlah: Number(r[6]) || 0, mulai: toStr_(r[8]), selesai: selesai, lepas: lepas };
    });
}

// Sisa unit = total unit - pemakaian TERTINGGI per hari dalam rentang sewa
function hitungSisa_(tanggal, durasi) {
  cekTanggal_(tanggal);
  var book = pesanan_().filter(function (b) { return !b.lepas; });
  var sisa = {};
  stok_().forEach(function (a) {
    var puncak = 0;
    for (var d = 0; d < durasi; d++) {
      var hari = addDays_(tanggal, d), pakai = 0;
      book.forEach(function (b) { if (b.id === a.id && b.mulai <= hari && b.selesai >= hari) pakai += b.jumlah; });
      puncak = Math.max(puncak, pakai);
    }
    sisa[a.id] = Math.max(0, a.stok - puncak);
  });
  return sisa;
}

function katalog_() {
  var hariIni = toStr_(new Date()), sisa = hitungSisa_(hariIni, 1), book = pesanan_();
  return stok_().map(function (a) {
    a.hariIni = sisa[a.id];
    a.dipesan = book.reduce(function (s, b) {
      return s + (!b.lepas && b.id === a.id && b.selesai >= hariIni ? b.jumlah : 0);
    }, 0);
    return a;
  });
}

function checkout_(p) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);   // cegah dua orang memesan unit terakhir bersamaan
  try {
    var items = JSON.parse(p.items || "[]");
    var durasi = durasi_(p.durasi), tanggal = p.tanggal;
    cekTanggal_(tanggal);
    if (tanggal < toStr_(new Date())) return gagal_("Tanggal mulai sudah lewat.");
    var jenis = String(p.jenis || "");
    if (["Booking Online", "Paket Event & Pernikahan", "Pemesanan Proyek/Acara"].indexOf(jenis) < 0) return gagal_("Jenis pesanan tidak dikenal.");
    var nama = String(p.nama || "").trim();
    var wa = String(p.whatsapp || "").replace(/[\s-]/g, "");
    if (!nama || !/^(08\d{8,11}|628\d{8,12})$/.test(wa)) return gagal_("Nama atau nomor WhatsApp tidak valid.");
    if (!items.length && jenis !== "Pemesanan Proyek/Acara") return gagal_("Keranjang kosong.");
    var antar = p.metode === "Diantar Kurir", alamat = String(p.alamat || "").trim();
    if (!antar && p.metode !== "Ambil di Gerai") return gagal_("Pilih metode pengambilan.");
    if (antar && alamat.length < 10) return gagal_("Isi alamat pengantaran dengan lengkap.");
    var cara = String(p.bayar || "");
    if (!metode_().some(function (m) { return m.metode === cara; })) return gagal_("Pilih metode pembayaran.");

    var alat = {};
    stok_().forEach(function (a) { alat[a.id] = a; });
    var butuh = {};
    for (var i = 0; i < items.length; i++) {
      var it = items[i], q = Number(it.jumlah);
      if (!alat[it.id] || !(q >= 1) || q !== Math.floor(q)) return gagal_("Isi keranjang tidak valid.");
      butuh[it.id] = (butuh[it.id] || 0) + q;
    }
    var sisa = hitungSisa_(tanggal, durasi), kurang = [];
    for (var id in butuh) if (sisa[id] < butuh[id]) kurang.push(alat[id].nama + " (sisa " + sisa[id] + ")");
    if (kurang.length) {
      return json_({ status: "stok_habis", message: "Stok tidak cukup: " + kurang.join(", ") + ".", sisa: sisa });
    }

    var orderId = "LK-" + Utilities.formatDate(new Date(), TZ, "yyMMdd") + "-" + Math.random().toString(36).substring(2, 8).toUpperCase();
    var mulai = tgl_(tanggal), selesai = tgl_(addDays_(tanggal, durasi - 1));
    var baris = function (idAlat, namaAlat, jml, tarif) {
      return [orderId, new Date(), jenis, aman_(nama), idAlat, namaAlat, jml, tarif, mulai, durasi, selesai,
        aman_(p.metode), "'" + wa, aman_(p.catatan), tarif * jml * durasi, "Baru"];
    };
    // Harga dihitung dari spreadsheet, bukan dari kiriman browser
    var rows = items.length ? items.map(function (it) {
      return baris(it.id, alat[it.id].nama, Number(it.jumlah), tarif_(alat, it.id, it.sumber));
    }) : [baris("-", "Tanpa alat (permintaan proyek)", 0, 0)];

    var sh = ss_().getSheetByName(SH_BOOK), awal = sh.getLastRow() + 1;
    if (awal + rows.length - 1 > MAKS_BARIS) return gagal_("Sheet pesanan penuh. Hubungi admin.");
    sh.getRange(awal, 1, rows.length, 16).setValues(rows);
    sh.getRange(awal, 20, rows.length, 2).setValues(rows.map(function () { return [cara, "Belum Bayar"]; }));
    if (antar) sh.getRange(awal, 26, rows.length, 1).setValues(rows.map(function () { return [aman_(alamat)]; }));
    sh.getRange(awal, 18, rows.length, 2).setFormulas(rows.map(function (_, k) {
      var r = awal + k;
      return ['=IF(Q' + r + '="","",MAX(0,Q' + r + '-K' + r + '))', '=IF(R' + r + '="","",R' + r + '*G' + r + '*H' + r + ')'];
    }));
    SpreadsheetApp.flush();
    var total = rows.reduce(function (s, r) { return s + r[14]; }, 0);
    return json_({ status: "ok", orderId: orderId, total: total, versi: VERSI });
  } finally {
    lock.releaseLock();
  }
}

function tarif_(alat, id, sumber) {
  var pk = PAKET[sumber];
  if (!pk || !pk.isi[id]) return alat[id].harga;
  var basis = 0, t = {}, jumlah = 0, k;
  for (k in pk.isi) basis += alat[k].harga * pk.isi[k];
  for (k in pk.isi) { t[k] = Math.round(alat[k].harga * pk.harga / basis); jumlah += t[k] * pk.isi[k]; }
  for (k in pk.isi) if (pk.isi[k] === 1) { t[k] += pk.harga - jumlah; break; }  // selisih pembulatan
  return t[id];
}
function aman_(v) { v = String(v || "").slice(0, 400); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function gagal_(m) { return json_({ status: "error", message: m }); }
function durasi_(v) { return Math.min(30, Math.max(1, Math.floor(Number(v)) || 1)); }
function cekTanggal_(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) throw new Error("Tanggal tidak valid."); }
function tgl_(s) { return new Date(s + "T00:00:00+07:00"); }
function toStr_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, "yyyy-MM-dd") : String(v).slice(0, 10); }
function addDays_(s, n) { return toStr_(new Date(tgl_(s).getTime() + n * 86400000)); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ================= 3. PEMBAYARAN DAN RIWAYAT ================= */
function metode_() {
  return ss_().getSheetByName(SH_BAYAR).getDataRange().getValues().slice(1)
    .filter(function (r) { return r[0] !== "" && String(r[4]).trim().toLowerCase() === "ya"; })
    .map(function (r) { return { metode: String(r[0]), bank: String(r[1]), nomor: String(r[2]), atasNama: String(r[3]) }; });
}
function wa_(v) { return String(v).replace(/\D/g, "").replace(/^62/, "0"); }
function baca_() { return ss_().getSheetByName(SH_BOOK).getDataRange().getValues(); }

// Nama dan alamat disamarkan karena riwayat dibuka hanya dengan nomor WhatsApp
function samar_(v) { return String(v).split(" ").map(function (k) { return k.slice(0, 2) + (k.length > 2 ? "***" : ""); }).join(" "); }

function riwayat_(p) {
  var wa = wa_(p.whatsapp || "");
  if (!/^08\d{8,11}$/.test(wa)) return gagal_("Nomor WhatsApp tidak valid.");
  var peta = {}, urut = [];
  baca_().slice(1).forEach(function (r) {
    if (r[0] === "" || wa_(r[12]) !== wa) return;
    var id = String(r[0]), o = peta[id];
    if (!o) {
      var alamat = String(r[25] || "");
      o = peta[id] = { id: id, dibuat: toStr_(r[1]), jenis: r[2], nama: samar_(r[3]), mulai: toStr_(r[8]), durasi: r[9],
        selesai: toStr_(r[10]), metodeAmbil: r[11], alamat: alamat ? alamat.slice(0, 15) + "..." : "",
        metodeBayar: String(r[19] || ""), statusBayar: String(r[20] || "Belum Bayar"), total: 0, totalAwal: 0, denda: 0, items: [] };
      urut.push(o);
    }
    var status = String(r[15]);
    o.totalAwal += Number(r[14]) || 0;
    if (status !== "Dibatalkan") o.total += Number(r[14]) || 0;
    o.denda += Number(r[18]) || 0;
    o.items.push({ nama: String(r[5]), jumlah: r[6], tarif: r[7], status: status,
      kembali: r[16] === "" ? "" : toStr_(r[16]), terlambat: r[17], denda: r[18] });
  });
  urut.forEach(function (o) {
    o.batal = o.items.every(function (i) { return i.status === "Dibatalkan"; });
    o.bisaBatal = !o.batal && o.items.every(function (i) {
      return (i.status === "Baru" || i.status === "Diproses" || i.status === "Dibatalkan") && !i.kembali;
    });
    o.bisaBayar = !o.batal && o.total > 0 && ["Belum Bayar", "Ditolak"].indexOf(o.statusBayar) >= 0;
  });
  return json_({ status: "ok", pesanan: urut.reverse() });
}

// Baris milik satu pesanan, hanya bila nomor WhatsApp cocok
function barisPesanan_(p) {
  var id = String(p.id || "").toUpperCase(), wa = wa_(p.whatsapp || ""), hasil = [];
  baca_().forEach(function (r, i) {
    if (i > 0 && id !== "" && String(r[0]) === id && wa_(r[12]) === wa) hasil.push({ n: i + 1, r: r });
  });
  return hasil;
}

function bayar_(p) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var aktif = barisPesanan_(p).filter(function (b) { return String(b.r[15]) !== "Dibatalkan"; });
    var total = aktif.reduce(function (s, b) { return s + (Number(b.r[14]) || 0); }, 0);
    if (!aktif.length || total <= 0) return gagal_("Pesanan tidak ditemukan, sudah batal, atau belum ada tagihan.");
    var status = String(aktif[0].r[20]);
    if (status === "Lunas") return gagal_("Pesanan ini sudah lunas.");
    if (status === "Menunggu Verifikasi") return gagal_("Konfirmasi sudah terkirim, tunggu verifikasi admin.");
    var cara = String(p.metode || "");
    if (!metode_().some(function (m) { return m.metode === cara; })) return gagal_("Pilih metode pembayaran.");
    var pengirim = String(p.pengirim || "").trim(), diGerai = cara === "Bayar di Gerai";
    if (!diGerai && !pengirim) return gagal_("Isi nama pengirim.");
    var sh = ss_().getSheetByName(SH_BOOK);
    aktif.forEach(function (b, k) {
      sh.getRange(b.n, 20, 1, 6).setValues([diGerai ? [cara, "Belum Bayar", "", "", "", ""]
        : [cara, "Menunggu Verifikasi", new Date(), aman_(pengirim), aman_(p.referensi), k === 0 ? total : ""]]);
    });
    SpreadsheetApp.flush();
    return json_({ status: "ok" });
  } finally {
    lock.releaseLock();
  }
}

// Batal = Status Dibatalkan, sehingga stok otomatis tersedia lagi
function batal_(p) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var semua = barisPesanan_(p);
    var aktif = semua.filter(function (b) { return String(b.r[15]) !== "Dibatalkan"; });
    if (!aktif.length) return gagal_("Pesanan tidak ditemukan atau sudah dibatalkan.");
    if (!aktif.every(function (b) { return (b.r[15] === "Baru" || b.r[15] === "Diproses") && b.r[16] === ""; })) {
      return gagal_("Alat sudah disewa atau dikembalikan, tidak bisa dibatalkan. Hubungi admin.");
    }
    var refund = ["Lunas", "Menunggu Verifikasi"].indexOf(String(aktif[0].r[20])) >= 0;
    var sh = ss_().getSheetByName(SH_BOOK);
    aktif.forEach(function (b) {
      sh.getRange(b.n, 16).setValues([["Dibatalkan"]]);
      sh.getRange(b.n, 27).setValues([[new Date()]]);
    });
    if (refund) semua.forEach(function (b) { sh.getRange(b.n, 21).setValues([["Menunggu Refund"]]); });
    SpreadsheetApp.flush();
    return json_({ status: "ok", refund: refund });
  } finally {
    lock.releaseLock();
  }
}

// Perubahan manual admin di sheet Booking Online
function onEdit(e) {
  var g = e.range, sh = g.getSheet();
  if (sh.getName() !== SH_BOOK || g.getRow() < 2) return;
  var kena = function (c) { return g.getColumn() <= c && g.getLastColumn() >= c; };
  var n = sh.getLastRow() - 1;
  if (n < 1 || !(kena(16) || kena(21))) return;
  var data = sh.getRange(2, 1, n, 21).getValues(), baru = {};
  for (var r = g.getRow(); r <= Math.min(g.getLastRow(), n + 1); r++) baru[data[r - 2][0]] = data[r - 2][20];
  Object.keys(baru).forEach(function (id) {
    if (id === "") return;
    var milik = data.filter(function (x) { return x[0] === id; });
    var bayar = kena(21) ? baru[id] : milik[0][20];
    // semua alat dibatalkan tetapi sudah dibayar: tandai perlu refund
    if (kena(16) && milik.every(function (x) { return x[15] === "Dibatalkan"; }) &&
        (bayar === "Lunas" || bayar === "Menunggu Verifikasi")) bayar = "Menunggu Refund";
    milik.forEach(function (x) { x[20] = bayar; });
  });
  sh.getRange(2, 21, n, 1).setValues(data.map(function (x) { return [x[20]]; }));
}
