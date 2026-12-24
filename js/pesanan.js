// Pembayaran dan riwayat pesanan (memakai fungsi dari main.js)
const RIWAYAT_KEY = "lk_riwayat";
let daftarBayar = [];
const aman = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function tersimpan(){ try{ return JSON.parse(localStorage.getItem(RIWAYAT_KEY) || "{}"); }catch(e){ return {}; } }
function simpanWa(wa){ localStorage.setItem(RIWAYAT_KEY, JSON.stringify({wa})); }
async function muatBayar(){
  const res = await apiGet({action:"pembayaran"});
  if(res.status === "ok") daftarBayar = res.metode;
  const el = $("#coBayar");
  if(el) el.innerHTML = daftarBayar.length
    ? '<option value="">Pilih pembayaran...</option>' + daftarBayar.map(m => `<option>${aman(m.metode)}</option>`).join("")
    : '<option value="">Metode belum bisa dimuat, muat ulang halaman</option>';
}
function petunjukBayar(nama){
  const m = daftarBayar.find(x => x.metode === nama);
  if(!m) return "Hubungi admin untuk cara pembayaran.";
  if(nama === "Bayar di Gerai") return "Bayar langsung di gerai saat mengambil alat.";
  if(nama === "QRIS") return 'Scan QRIS berikut.<br><img src="assets/img/qris.png" alt="QRIS Lensa Kita" style="max-width:220px">';
  if(m.nomor.startsWith("ISI")) return "Nomor tujuan belum diisi admin. Hubungi kami lewat WhatsApp.";
  return `Transfer ke <strong>${aman(m.bank)} ${aman(m.nomor)}</strong> a.n. ${aman(m.atasNama)}.`;
}
function setelahPesan(res, wa){
  simpanWa(wa);
  $("#orderInfo").innerHTML = `<div class="stok-info mt-3">Pesanan <strong>${res.orderId}</strong> tercatat.<br>
    Total: <strong>${rupiah(res.total)}</strong><br>${res.total > 0 ? "Status: <strong>belum dibayar</strong>." : "Biaya akan diinfokan admin."}<br>
    <a class="btn btn-lk btn-sm mt-2" href="riwayat.html">${res.total > 0 ? "Lanjutkan Pembayaran" : "Lihat Riwayat"}</a></div>`;
}
const LABEL_BAYAR = {"Belum Bayar":"Belum dibayar","Menunggu Verifikasi":"Menunggu konfirmasi admin","Lunas":"✓ Sudah dibayar","Ditolak":"Pembayaran ditolak","Menunggu Refund":"Menunggu pengembalian uang","Sudah Direfund":"Uang sudah dikembalikan"};
let waAktif = "", reqRiwayat = 0;
function formBayar(o){
  const opsi = daftarBayar.map(m => `<option ${m.metode === o.metodeBayar ? "selected" : ""}>${aman(m.metode)}</option>`).join("");
  return `<form class="row g-2 mt-2" data-bayar="${aman(o.id)}" hidden>
    <div class="col-12"><label class="form-label">Metode pembayaran</label><select class="form-select" name="metode">${opsi}</select></div>
    <div class="col-12 note" data-info></div>
    <div class="col-md-6"><input class="form-control" name="pengirim" maxlength="80" placeholder="Nama pengirim"></div>
    <div class="col-md-6"><input class="form-control" name="referensi" maxlength="60" placeholder="No. referensi (opsional)"></div>
    <div class="col-12"><button class="btn btn-lk btn-sm" data-kirim>Saya sudah bayar</button>
      <a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(`Halo Lensa Kita, ini bukti pembayaran pesanan ${o.id}.`)}">Kirim bukti via WA</a></div>
  </form>`;
}
function aturForm(f){
  const gerai = f.metode.value === "Bayar di Gerai";
  f.querySelector("[data-info]").innerHTML = petunjukBayar(f.metode.value);
  [f.pengirim, f.referensi].forEach(i => i.parentElement.hidden = gerai);
  f.pengirim.required = !gerai;
  f.querySelector("[data-kirim]").textContent = gerai ? "Simpan pilihan" : "Saya sudah bayar";
}
function kartu(o){
  const status = o.batal && o.statusBayar === "Belum Bayar" ? "" : (LABEL_BAYAR[o.statusBayar] || o.statusBayar);
  return `<div class="booking-panel mb-3">
    <h3 class="h5">${aman(o.id)} ${o.batal ? '<span class="badge-kat">Dibatalkan</span>' : ""} ${status ? `<span class="badge-kat">${aman(status)}</span>` : ""}</h3>
    <p class="note mb-2">${aman(o.jenis)} · dipesan ${fmtTgl(o.dibuat)} · ${aman(o.nama)}</p>
    <p class="mb-2">${fmtTgl(o.mulai)} → ${fmtTgl(o.selesai)} (${o.durasi} hari) · ${aman(o.metodeAmbil)}${o.alamat ? ` · ${aman(o.alamat)}` : ""}</p>
    <ul>${o.items.map(i => `<li>${i.jumlah}× ${aman(i.nama)} · ${rupiah(i.tarif)}/hari · <strong>${aman(i.status)}</strong>${i.kembali ? ` · kembali ${fmtTgl(i.kembali)}` : ""}${i.terlambat > 0 ? ` · telat ${i.terlambat} hari, denda ${rupiah(i.denda)}` : ""}</li>`).join("")}</ul>
    <p class="mb-2">Total sewa: <strong>${rupiah(o.batal ? o.totalAwal : o.total)}</strong>${o.denda ? ` · Denda: <strong>${rupiah(o.denda)}</strong>` : ""} · ${aman(o.metodeBayar || "-")}</p>
    <div class="d-flex flex-wrap gap-2">
      ${o.bisaBayar ? `<button type="button" class="btn btn-lk btn-sm" data-buka="${aman(o.id)}">Lanjutkan Pembayaran</button>` : ""}
      ${o.bisaBatal ? `<button type="button" class="btn btn-outline-lk btn-sm" data-batal="${aman(o.id)}" data-status="${aman(o.statusBayar)}">Batalkan Pesanan</button>` : ""}
    </div>
    ${o.bisaBayar ? formBayar(o) : ""}
  </div>`;
}
async function muatRiwayat(diam){
  if(!waAktif) return;
  // jangan timpa form pembayaran yang sedang dibuka
  if(diam && document.querySelector("#rwList form:not([hidden])")) return;
  if(!diam) $("#rwStatus").textContent = "Memuat riwayat...";
  const mine = ++reqRiwayat;
  const res = await apiGet({action:"riwayat", whatsapp:waAktif});
  if(mine !== reqRiwayat) return;
  if(diam && (res.status !== "ok" || document.querySelector("#rwList form:not([hidden])"))) return;
  if(res.status !== "ok"){ $("#rwStatus").textContent = res.message || "Riwayat belum bisa dimuat."; $("#rwList").innerHTML = ""; return; }
  $("#rwStatus").textContent = res.pesanan.length ? `${res.pesanan.length} pesanan ditemukan.` : "Belum ada pesanan dengan nomor ini.";
  $("#rwList").innerHTML = res.pesanan.map(kartu).join("");
}
document.addEventListener("DOMContentLoaded", async () => {
  await muatBayar();
  if(!$("#formRiwayat")) return;
  $("#rwWa").value = waAktif = tersimpan().wa || "";
  $("#formRiwayat").addEventListener("submit", e => {
    e.preventDefault();
    const wa = $("#rwWa").value.trim();
    if(!validNomor(wa)){ showAlert("error", "Masukkan nomor WhatsApp yang valid."); return; }
    waAktif = wa; simpanWa(wa); $("#rwList").innerHTML = "";
    muatRiwayat();
  });
  const list = $("#rwList");
  list.addEventListener("click", async e => {
    const buka = e.target.closest("[data-buka]");
    if(buka){
      const f = list.querySelector(`[data-bayar="${buka.dataset.buka}"]`);
      f.hidden = !f.hidden; aturForm(f); return;
    }
    const b = e.target.closest("[data-batal]"); if(!b) return;
    const sudah = ["Lunas","Menunggu Verifikasi"].includes(b.dataset.status);
    if(!confirm(`Batalkan pesanan ${b.dataset.batal}?${sudah ? " Pengembalian uang diproses admin." : ""}`)) return;
    b.disabled = true;
    const res = await apiGet({action:"batal", id:b.dataset.batal, whatsapp:waAktif});
    if(res.status !== "ok"){ b.disabled = false; showAlert("error", res.message || "Gagal membatalkan."); return; }
    showAlert("success", res.refund ? "Pesanan dibatalkan. Admin akan memproses pengembalian uang." : "Pesanan dibatalkan.");
    muatRiwayat(); sinkronKatalog();
  });
  list.addEventListener("change", e => { if(e.target.name === "metode") aturForm(e.target.form); });
  list.addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector("[data-kirim]");
    btn.disabled = true;
    const res = await apiGet({action:"bayar", id:f.dataset.bayar, whatsapp:waAktif, metode:f.metode.value, pengirim:f.pengirim.value, referensi:f.referensi.value});
    btn.disabled = false;
    if(res.status !== "ok"){ showAlert("error", res.message || "Gagal mengirim."); return; }
    showAlert("success", f.metode.value === "Bayar di Gerai" ? "Pilihan disimpan. Bayar saat mengambil alat." : "Konfirmasi terkirim. Menunggu verifikasi admin.");
    f.hidden = true; muatRiwayat();
  });
  muatRiwayat();
  setInterval(() => { if(document.visibilityState === "visible") muatRiwayat(true); }, 30000);
});
