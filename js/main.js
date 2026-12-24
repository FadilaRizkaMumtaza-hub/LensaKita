const rupiah = n => "Rp" + Number(n).toLocaleString("id-ID");
const pad = n => String(n).padStart(2, "0");
const $ = s => document.querySelector(s);
const MAX_UNIT = 5;
const MAX_DURASI = 30;
const CART_KEY = "lk_cart_v2", PERIODE_KEY = "lk_periode_v2";
const APPS_READY = !!APPS_SCRIPT_URL && !APPS_SCRIPT_URL.startsWith("GANTI");

let cart = loadCart();
let periode = loadPeriode();
let sisaMap = null;      // { id: sisa } untuk periode terpilih
let reqId = 0;
let qtyPilih = {};
let kategoriAktif = "Semua";
let cekGagal = false;

/* ---------- util ---------- */
function todayStr(){ const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
function addDays(str, n){ const [y,m,d] = str.split("-").map(Number); const dt = new Date(y, m-1, d+n); return `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}`; }
function fmtTgl(str){ const [y,m,d] = str.split("-").map(Number); return new Date(y, m-1, d).toLocaleDateString("id-ID", {weekday:"long", day:"numeric", month:"long", year:"numeric"}); }
function alatById(id){ return ALAT.find(a => a.id === id); }
function validNomor(v){ return /^(08\d{8,11}|628\d{8,12})$/.test(v.replace(/[\s-]/g,"")); }

/* ---------- penyimpanan ---------- */
function loadCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); }catch(e){ return []; } }
function loadPeriode(){
  try{
    const p = JSON.parse(localStorage.getItem(PERIODE_KEY) || "null");
    if(p && p.tanggal && p.tanggal >= todayStr())
      return {tanggal:p.tanggal, durasi:Math.min(MAX_DURASI, Math.max(1, Number(p.durasi) || 1))};
  }catch(e){}
  return {tanggal:"", durasi:1};
}
function saveCart(){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartCount(); }
function savePeriode(){ localStorage.setItem(PERIODE_KEY, JSON.stringify(periode)); }
function updateCartCount(){
  const n = cart.reduce((s,c) => s + c.jumlah, 0);
  document.querySelectorAll("[data-cart-count]").forEach(el => el.textContent = n);
}

/* ---------- alert & koneksi ---------- */
function showAlert(type, msg){
  const old = document.querySelector(".lk-alert"); if(old) old.remove();
  const el = document.createElement("div");
  el.className = "lk-alert " + type;
  el.setAttribute("role","alert");
  el.innerHTML = msg + '<button type="button" class="btn-close btn-close-white float-end ms-2" aria-label="Tutup"></button>';
  el.querySelector("button").onclick = () => el.remove();
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 8000);
}
async function apiGet(params){
  if(!APPS_READY) return {status:"belum", message:"APPS_SCRIPT_URL di js/data.js belum diisi."};
  try{
    const r = await fetch(APPS_SCRIPT_URL + "?" + new URLSearchParams(params).toString());
    const txt = await r.text();
    try{ return JSON.parse(txt); }
    catch(e){
      console.error("Respons bukan JSON:", txt.slice(0,300));
      return {status:"gagal", message:"Apps Script tidak mengirim data. Pastikan akses deployment diset Anyone."};
    }
  }catch(err){
    console.error(err);
    return {status:"gagal", message:"Tidak bisa terhubung ke Apps Script (" + err.message + ")."};
  }
}
function setStatus(msg, kind){
  const el = $("#statusCek"); if(!el) return;
  el.className = "status-line " + (kind || "");
  el.textContent = msg;
}

/* ---------- sinkron data alat dari sheet "Stok Alat" ---------- */
let renderKatalog = null, isiDenda = null, dataTerakhir = "";
async function sinkronKatalog(){
  if(!APPS_READY) return;
  const res = await apiGet({action:"katalog"});
  if(res.status !== "ok") return;
  const sidik = JSON.stringify(res.alat);
  if(sidik === dataTerakhir) return;
  dataTerakhir = sidik;
  const peta = new Map(res.alat.map(x => [x.id, x]));
  ALAT.forEach(a => { if(!peta.has(a.id)) Object.assign(a, {stok:0, hariIni:0, dipesan:0}); });
  res.alat.forEach(x => {
    const a = alatById(x.id);
    if(a) Object.assign(a, x);
    else ALAT.push({...x, ringkas:"", spec:[], gambar:"assets/img/logo.svg"});
  });
  // harga di keranjang ikut harga terbaru
  cart = loadCart();
  cart.forEach(c => {
    const a = alatById(c.id); if(!a) return;
    const p = PAKET.find(x => x.nama === c.sumber);
    if(!p){ c.tarif = a.harga; return; }
    c.tarif = tarifPaket(p)[c.id] ?? a.harga;
  });
  saveCart();
  if(renderKatalog) renderKatalog();
  if(isiDenda) isiDenda();
  if($("#alatGrid") || $("#cartList")) renderAll();
}

/* ---------- stok ---------- */
function sisaAwal(id){ return sisaMap && id in sisaMap ? Number(sisaMap[id]) : null; }
function inCart(id){ return cart.filter(c => c.id === id).reduce((s,c) => s + c.jumlah, 0); }
function sisaEfektif(id){ const s = sisaAwal(id); return s === null ? null : s - inCart(id); }
function maxPilih(id){ const s = sisaEfektif(id); return s === null ? 0 : Math.max(0, Math.min(MAX_UNIT, s)); }
// Tarif per unit dalam paket; selisih pembulatan masuk ke satu alat agar totalnya pas
function tarifPaket(p){
  const items = PAKET_ITEMS[p.id];
  const basis = items.reduce((s,it) => s + alatById(it.id).harga * it.q, 0);
  const t = {};
  items.forEach(it => t[it.id] = Math.round(alatById(it.id).harga * p.harga / basis));
  const satu = items.find(it => it.q === 1);
  if(satu) t[satu.id] += p.harga - items.reduce((s,it) => s + t[it.id] * it.q, 0);
  return t;
}
function lineTotal(c){ return c.tarif * c.jumlah * periode.durasi; }

// Jika stok berubah (ada pesanan lain), jumlah di keranjang disesuaikan otomatis
function clampCart(){
  if(!sisaMap) return null;
  const notes = [];
  [...new Set(cart.map(c => c.id))].forEach(id => {
    const s = sisaAwal(id);
    let excess = inCart(id) - s;
    if(excess <= 0) return;
    for(let i = cart.length - 1; i >= 0 && excess > 0; i--){
      if(cart[i].id !== id) continue;
      const cut = Math.min(excess, cart[i].jumlah);
      cart[i].jumlah -= cut; excess -= cut;
    }
    cart = cart.filter(c => c.jumlah > 0);
    notes.push(`${alatById(id).nama} disesuaikan menjadi ${Math.max(0,s)} unit`);
  });
  return notes.length ? notes.join("; ") : null;
}

function renderPeriode(){
  document.querySelectorAll("[data-periode]").forEach(el => {
    if(!periode.tanggal){
      el.innerHTML = `<span>Belum ada tanggal dipilih. Tentukan tanggal mulai untuk melihat jadwal sewa.</span>`;
      return;
    }
    const selesai = addDays(periode.tanggal, periode.durasi - 1);
    el.innerHTML = `
      <div><span class="lbl">Mulai</span><strong>${fmtTgl(periode.tanggal)}</strong></div>
      <div class="arrow">→</div>
      <div><span class="lbl">Selesai</span><strong>${fmtTgl(selesai)}</strong></div>
      <div class="dur">${periode.durasi} hari</div>`;
  });
  const durEl = $("#durNilai"); if(durEl) durEl.textContent = periode.durasi + " hari";
  const tgl = $("#tglMulai"); if(tgl && tgl.value !== periode.tanggal) tgl.value = periode.tanggal;
}

async function refreshSisa(){
  renderPeriode();
  if(!periode.tanggal){
    sisaMap = null;
    setStatus("Pilih tanggal mulai untuk melihat ketersediaan unit.");
    renderAll(); return;
  }
  const mine = ++reqId;
  setStatus("Mengecek ketersediaan unit...");
  const res = await apiGet({action:"ketersediaan", tanggal:periode.tanggal, durasi:periode.durasi});
  if(mine !== reqId) return;
  if(res.status === "ok"){
    cekGagal = false;
    sisaMap = res.sisa;
    const note = clampCart();
    saveCart();
    const jam = new Date().toLocaleTimeString("id-ID", {hour:"2-digit", minute:"2-digit"});
    setStatus(`Ketersediaan diperbarui pukul ${jam} WIB.`, "ok");
    if(note) showAlert("error", "Stok berubah: " + note + ".");
  } else {
    sisaMap = null;
    cekGagal = true;
    setStatus(res.status === "belum"
      ? "Website belum terhubung ke spreadsheet. " + (res.message || "")
      : "Ketersediaan belum bisa dicek: " + (res.message || "coba lagi sebentar."), "err");
  }
  renderAll();
}

/* ---------- render ---------- */
function renderAll(){ renderPeriode(); renderAlatGrid(); renderCart(); updateCartCount(); }

function renderAlatGrid(){
  const grid = $("#alatGrid"); if(!grid) return;
  const list = ALAT.filter(a => kategoriAktif === "Semua" || a.kategori === kategoriAktif);
  grid.innerHTML = list.map(a => {
    const s = sisaEfektif(a.id);
    let pill, cls = "";
    if(!periode.tanggal){ pill = "Pilih tanggal dulu"; }
    else if(s === null){ pill = cekGagal ? "Belum bisa dicek" : "Mengecek..."; }
    else if(s <= 0){ pill = "Habis pada periode ini"; cls = "habis"; }
    else if(s <= 1){ pill = `Tersisa ${s} unit`; cls = "menipis"; }
    else { pill = `Tersisa ${s} unit`; cls = "tersedia"; }
    const maxU = maxPilih(a.id);
    let q = qtyPilih[a.id] || 1;
    if(q > maxU) q = Math.max(1, maxU);
    qtyPilih[a.id] = q;
    const bisaTambah = !!periode.tanggal && maxU > 0;
    return `<article class="alat-card ${s !== null && s <= 0 ? "is-habis" : ""}">
      <div class="ac-thumb"><img src="${a.gambar}" alt="${a.nama}" loading="lazy"></div>
      <div class="ac-body">
        <span class="badge-kat">${a.kategori}</span>
        <h3>${a.nama}</h3>
        <div class="ac-price">${rupiah(a.harga)}<small>/hari</small></div>
        <span class="stok-pill ${cls}">${pill}</span>
        <div class="ac-actions">
          <div class="stepper">
            <button type="button" data-act="qm" data-id="${a.id}" ${q <= 1 ? "disabled" : ""} aria-label="Kurangi jumlah">−</button>
            <span>${q}</span>
            <button type="button" data-act="qp" data-id="${a.id}" ${q >= maxU ? "disabled" : ""} aria-label="Tambah jumlah">+</button>
          </div>
          <button type="button" class="btn btn-lk btn-sm" data-act="add" data-id="${a.id}" ${bisaTambah ? "" : "disabled"}>Tambah</button>
        </div>
      </div>
    </article>`;
  }).join("");
}

function renderCart(){
  const list = $("#cartList"); if(!list) return;
  const warn = $("#cartWarn");
  if(!cart.length){
    list.innerHTML = `<div class="cart-empty"><i class="fa-solid fa-cart-shopping"></i><p class="mb-3">Keranjang masih kosong.</p><a class="btn btn-lk btn-sm" href="layanan.html#booking">Pilih alat</a></div>`;
    warn.innerHTML = "";
  } else {
    list.innerHTML = cart.map((c,i) => {
      const s = sisaAwal(c.id);
      const total = inCart(c.id);
      const plusOff = c.jumlah >= MAX_UNIT || (s !== null && total >= s);
      return `<div class="cart-line">
        <div class="info">
          <div class="fw-semibold">${c.nama}</div>
          <div class="note">${c.sumber} · ${rupiah(c.tarif)}/hari · subtotal ${rupiah(lineTotal(c))}</div>
        </div>
        <div class="stepper">
          <button type="button" data-act="cm" data-i="${i}" aria-label="Kurangi">−</button>
          <span>${c.jumlah}</span>
          <button type="button" data-act="cp" data-i="${i}" aria-label="Tambah" ${plusOff ? "disabled" : ""}>+</button>
        </div>
        <button type="button" class="btn btn-sm btn-outline-lk" data-act="del" data-i="${i}" aria-label="Hapus"><i class="fa-solid fa-trash"></i></button>
      </div>`;
    }).join("");
    warn.innerHTML = "";
  }
  const total = cart.reduce((s,c) => s + lineTotal(c), 0);
  const tEl = $("#cartTotal"); if(tEl) tEl.textContent = rupiah(total);
}

/* ---------- aksi keranjang ---------- */
function tambahKeranjang(a, tarif, n, sumber){
  const ex = cart.find(c => c.id === a.id && c.sumber === sumber && c.tarif === tarif);
  if(ex) ex.jumlah += n;
  else cart.push({id:a.id, nama:a.nama, tarif, jumlah:n, sumber});
  saveCart();
}

function tambahPaket(pid){
  const p = PAKET.find(x => x.id === pid), items = PAKET_ITEMS[pid] || [];
  if(!p || !items.length) return;
  if(!periode.tanggal){ showAlert("error", "Pilih tanggal mulai sewa terlebih dahulu."); return; }
  const need = {};
  items.forEach(it => need[it.id] = (need[it.id] || 0) + it.q);
  for(const id in need){
    const s = sisaEfektif(id);
    if(s === null){ showAlert("error", "Ketersediaan belum bisa dicek. Coba lagi sebentar."); return; }
    if(need[id] > s){ showAlert("error", `Paket tidak bisa ditambahkan: ${alatById(id).nama} tersisa ${Math.max(0,s)} unit.`); return; }
  }
  const tarif = tarifPaket(p);
  items.forEach(it => tambahKeranjang(alatById(it.id), tarif[it.id], it.q, p.nama));
  showAlert("success", `${p.nama} ditambahkan ke keranjang.`);
  renderAll();
}

/* ---------- halaman Booking Online ---------- */
function initBooking(){
  periode = loadPeriode();
  const tgl = $("#tglMulai");
  tgl.min = todayStr();

  const params = new URLSearchParams(location.search);

  tgl.addEventListener("change", () => {
    periode.tanggal = tgl.value; savePeriode(); refreshSisa();
  });
  $("#durPlus").addEventListener("click", () => {
    periode.durasi = Math.min(MAX_DURASI, periode.durasi + 1); savePeriode(); refreshSisa();
  });
  $("#durMinus").addEventListener("click", () => {
    periode.durasi = Math.max(1, periode.durasi - 1); savePeriode(); refreshSisa();
  });

  document.querySelectorAll("[data-kat]").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll("[data-kat]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    kategoriAktif = btn.dataset.kat;
    renderAlatGrid();
  }));

  $("#alatGrid").addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if(!b) return;
    const id = b.dataset.id, a = alatById(id), act = b.dataset.act;
    const maxU = maxPilih(id);
    if(act === "qm") qtyPilih[id] = Math.max(1, (qtyPilih[id] || 1) - 1);
    if(act === "qp") qtyPilih[id] = Math.min(Math.max(1,maxU), (qtyPilih[id] || 1) + 1);
    if(act === "add"){
      if(!periode.tanggal){ showAlert("error", "Pilih tanggal mulai sewa terlebih dahulu."); return; }
      const n = Math.min(qtyPilih[id] || 1, maxU);
      if(n < 1){ showAlert("error", `${a.nama} sudah habis pada periode ini.`); return; }
      tambahKeranjang(a, a.harga, n, "Satuan");
      qtyPilih[id] = 1;
      showAlert("success", `${n} unit ${a.nama} ditambahkan ke keranjang.`);
    }
    renderAll();
  });

  $("#paketGrid").innerHTML = PAKET.map(p => {
    const isi = (PAKET_ITEMS[p.id] || []).map(it => `<li><i class="fa-solid fa-check"></i>${it.q}× ${alatById(it.id).nama}</li>`).join("");
    return `<div class="col-lg-6 reveal">
      <div class="paket">
        <span class="badge-kat">Paket</span>
        <h3 class="mt-3">${p.nama}</h3>
        <p class="text-secondary">${p.ket}</p>
        <ul>${isi}</ul>
        <div class="price mb-3">${rupiah(p.harga)}<small>/hari</small></div>
        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="btn btn-lk btn-sm" data-paket="${p.id}"><i class="fa-solid fa-cart-plus me-1"></i>Tambah Paket</button>
          <a class="btn btn-wa btn-sm" data-wa="Halo Lensa Kita, saya tertarik dengan ${p.nama}. Mohon info ketersediaannya." href="#"><i class="fa-brands fa-whatsapp me-1"></i>Tanya via WA</a>
        </div>
      </div>
    </div>`;
  }).join("");
  $("#paketGrid").addEventListener("click", e => {
    const b = e.target.closest("[data-paket]"); if(b) tambahPaket(b.dataset.paket);
  });

  // kalkulator denda
  const opsiDenda = () => {
    const pilih = $("#dAlat").value;
    $("#dAlat").innerHTML = ALAT.map(a => `<option value="${a.id}">${a.nama} — ${rupiah(a.harga)}/hari</option>`).join("");
    if(pilih) $("#dAlat").value = pilih;
  };
  opsiDenda();
  let jml = 1, hari = 1;
  const hitungDenda = () => {
    const a = alatById($("#dAlat").value);
    $("#dJmlNilai").textContent = jml;
    $("#dHariNilai").textContent = hari + " hari";
    const denda = a.harga * jml * hari;
    $("#dHasil").textContent = rupiah(denda);
    $("#dRumus").textContent = `${hari} hari × ${jml} unit × ${rupiah(a.harga)} per hari`;
  };
  $("#dJmlPlus").addEventListener("click", () => { jml = Math.min(MAX_UNIT, jml + 1); hitungDenda(); });
  $("#dJmlMinus").addEventListener("click", () => { jml = Math.max(1, jml - 1); hitungDenda(); });
  $("#dHariPlus").addEventListener("click", () => { hari = Math.min(60, hari + 1); hitungDenda(); });
  $("#dHariMinus").addEventListener("click", () => { hari = Math.max(0, hari - 1); hitungDenda(); });
  $("#dAlat").addEventListener("change", hitungDenda);
  hitungDenda();
  isiDenda = () => { opsiDenda(); hitungDenda(); };

  if(params.get("alat") && alatById(params.get("alat"))){
    kategoriAktif = "Semua";
  }

  renderAll();
  if(periode.tanggal) refreshSisa();
  else setStatus("Pilih tanggal mulai untuk melihat ketersediaan unit.");

  // perbarui ketersediaan berkala agar sisa unit selalu terbaru
  setInterval(() => { if(document.visibilityState === "visible" && periode.tanggal) refreshSisa(); }, 30000);
  window.addEventListener("focus", () => { if(periode.tanggal) refreshSisa(); });
}

/* ---------- halaman Keranjang & Checkout ---------- */
function initKeranjang(){
  periode = loadPeriode();
  cart = loadCart();
  const params = new URLSearchParams(location.search);
  const jenisEl = $("#coJenis");
  if(params.get("jenis") === "proyek") jenisEl.value = "Pemesanan Proyek/Acara";
  else if(cart.some(c => c.sumber !== "Satuan")) jenisEl.value = "Paket Event & Pernikahan";

  const toggleKebutuhan = () => {
    const isProyek = jenisEl.value === "Pemesanan Proyek/Acara";
    $("#wrapKebutuhan").hidden = !isProyek;
    $("#coKebutuhan").required = isProyek;
  };
  const toggleAlamat = () => {
    const antar = $("#coMetode").value === "Diantar Kurir";
    $("#wrapAlamat").hidden = !antar;
    $("#coAlamat").required = antar;
  };
  $("#coMetode").addEventListener("change", toggleAlamat);
  toggleAlamat();
  const ubahPeriode = () => { savePeriode(); refreshSisa(); };
  $("#tglMulai").min = todayStr();
  $("#tglMulai").addEventListener("change", e => { periode.tanggal = e.target.value >= todayStr() ? e.target.value : ""; ubahPeriode(); });
  $("#durPlus").addEventListener("click", () => { periode.durasi = Math.min(MAX_DURASI, periode.durasi + 1); ubahPeriode(); });
  $("#durMinus").addEventListener("click", () => { periode.durasi = Math.max(1, periode.durasi - 1); ubahPeriode(); });
  jenisEl.addEventListener("change", toggleKebutuhan);
  toggleKebutuhan();

  $("#cartList").addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if(!b) return;
    const i = Number(b.dataset.i), c = cart[i]; if(!c) return;
    if(b.dataset.act === "cp"){
      const s = sisaAwal(c.id);
      if(c.jumlah >= MAX_UNIT) return;
      if(s !== null && inCart(c.id) >= s){ showAlert("error", `Sisa ${c.nama} hanya ${s} unit.`); return; }
      c.jumlah += 1;
    }
    if(b.dataset.act === "cm"){ c.jumlah -= 1; if(c.jumlah <= 0) cart.splice(i,1); }
    if(b.dataset.act === "del") cart.splice(i,1);
    saveCart(); renderAll();
  });

  $("#formCheckout").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    const jenis = jenisEl.value;
    const isProyek = jenis === "Pemesanan Proyek/Acara";
    const wa = $("#coWa").value;

    if($("#coMetode").value === "Diantar Kurir" && $("#coAlamat").value.trim().length < 10){ showAlert("error", "Isi alamat pengantaran dengan lengkap."); $("#coAlamat").focus(); return; }
    if(!f.checkValidity() || !validNomor(wa)){
      f.reportValidity();
      if(!validNomor(wa)) $("#coWa").classList.add("is-invalid");
      return;
    }
    if(!periode.tanggal){ showAlert("error", "Pilih tanggal mulai sewa terlebih dahulu."); return; }
    if(!cart.length && !isProyek){ showAlert("error", "Keranjang masih kosong. Pilih alat atau paket terlebih dahulu."); return; }

    if(cart.length){
      if(!sisaMap){ showAlert("error", "Ketersediaan belum bisa dicek. Coba lagi sebentar."); return; }
      const perId = {};
      cart.forEach(c => perId[c.id] = (perId[c.id] || 0) + c.jumlah);
      for(const id of Object.keys(perId)){
        if(perId[id] > sisaAwal(id)){
          showAlert("error", `Stok ${alatById(id).nama} tinggal ${sisaAwal(id)} unit. Jumlah sudah disesuaikan, silakan periksa lagi.`);
          clampCart(); saveCart(); renderAll(); return;
        }
      }
    }

    const items = cart.map(c => ({id:c.id, nama:c.nama, jumlah:c.jumlah, tarif:c.tarif, total:lineTotal(c), sumber:c.sumber}));
    const kebutuhan = isProyek && $("#coKebutuhan").value ? "Kebutuhan: " + $("#coKebutuhan").value : "";
    const catatan = [kebutuhan, $("#coCatatan").value.trim()].filter(Boolean).join(". ");

    const btn = $("#btnCheckout");
    btn.disabled = true; btn.textContent = "Mengirim...";
    const res = await apiGet({
      action:"checkout", jenis, nama:$("#coNama").value.trim(), tanggal:periode.tanggal, durasi:periode.durasi,
      metode:$("#coMetode").value, bayar:$("#coBayar").value, alamat:$("#coMetode").value === "Diantar Kurir" ? $("#coAlamat").value.trim() : "", whatsapp:wa.trim(), catatan, items:JSON.stringify(items)
    });
    btn.disabled = false; btn.textContent = "Kirim Pesanan";

    if(res.status === "ok"){
      cart = []; saveCart();
      f.reset(); jenisEl.value = jenis; toggleKebutuhan(); toggleAlamat();
      setelahPesan(res, wa.trim());
      showAlert("success", `Pesanan tercatat dengan nomor ${res.orderId}.`);
      refreshSisa();
    } else if(res.status === "stok_habis"){
      showAlert("error", res.message);
      refreshSisa();
    } else if(res.status === "belum"){
      showAlert("error", "Website belum terhubung ke Google Spreadsheet. Lihat TUTORIAL.md.");
    } else if(res.status === "error"){
      showAlert("error", res.message);
    } else {
      showAlert("error", "Koneksi bermasalah. Coba lagi atau hubungi kami lewat WhatsApp.");
    }
  });

  renderAll();
  if(periode.tanggal) refreshSisa();
  else setStatus("Pilih tanggal mulai sewa.");
  setInterval(() => { if(document.visibilityState === "visible" && periode.tanggal) refreshSisa(); }, 30000);
}

/* ---------- katalog ---------- */
function initKatalog(){
  const grid = document.getElementById("katalogGrid");
  const filters = document.querySelectorAll(".filter-btn");
  const modalTitle = document.getElementById("specTitle");
  const modalBody = document.getElementById("specBody");
  const modal = new bootstrap.Modal(document.getElementById("specModal"));

  function render(kat){
    const list = ALAT.filter(a => kat === "Semua" || a.kategori === kat);
    grid.innerHTML = list.map(a => `
      <div class="col-sm-6 col-lg-4 reveal">
        <article class="card-alat">
          <div class="thumb"><img src="${a.gambar}" alt="Foto ${a.nama}" loading="lazy"></div>
          <div class="body">
            <span class="badge-kat">${a.kategori}</span><span class="stok-badge">Stok ${a.stok} unit</span>
            ${a.hariIni === undefined ? "" : `<p class="note mb-1">Tersedia hari ini: <strong>${a.hariIni}</strong> · Dalam pesanan aktif: ${a.dipesan}</p>`}
            <h3>${a.nama}</h3>
            <p class="desc">${a.ringkas}</p>
            <div class="price">${rupiah(a.harga)}<small>/hari</small></div>
            <div class="card-actions">
              <button class="btn btn-outline-lk btn-sm" data-spec="${a.id}">Spesifikasi</button>
              <a class="btn btn-lk btn-sm" href="layanan.html?alat=${a.id}#booking">Pesan</a>
            </div>
          </div>
        </article>
      </div>`).join("");
    observeReveal();
  }
  filters.forEach(btn => btn.addEventListener("click", () => {
    filters.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    render(btn.dataset.filter);
  }));
  grid.addEventListener("click", e => {
    const btn = e.target.closest("[data-spec]"); if(!btn) return;
    const a = alatById(btn.dataset.spec);
    modalTitle.textContent = a.nama;
    modalBody.innerHTML = `
      <div class="row g-4 align-items-center">
        <div class="col-md-5"><div class="modal-img"><img src="${a.gambar}" alt="Foto ${a.nama}"></div></div>
        <div class="col-md-7">
          <span class="badge-kat">${a.kategori}</span>
          <p class="mt-3 mb-2 text-secondary">${a.ringkas}</p>
          <ul class="spec-list">${a.spec.map(s => `<li>${s}</li>`).join("")}</ul>
          <div class="price mt-3">${rupiah(a.harga)}<small>/hari</small></div>
          <p class="note mt-2 mb-0">Jumlah unit: ${a.stok} unit</p>
        </div>
      </div>`;
    modal.show();
  });
  render("Semua");
  renderKatalog = () => {
    render(document.querySelector(".filter-btn.active").dataset.filter);
    grid.querySelectorAll(".reveal").forEach(el => el.classList.add("show"));
  };
}

function observeReveal(){
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if(e.isIntersecting){ e.target.classList.add("show"); io.unobserve(e.target); }
  }), {threshold:.12});
  document.querySelectorAll(".reveal:not(.show)").forEach(el => io.observe(el));
}

/* ---------- init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const nav = document.getElementById("mainNav");
  const onScroll = () => nav && nav.classList.toggle("scrolled", window.scrollY > 40);
  onScroll(); window.addEventListener("scroll", onScroll, {passive:true});

  document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
  document.querySelectorAll("[data-wa]").forEach(el => {
    el.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(el.dataset.wa)}`;
  });
  document.querySelectorAll(".navbar-nav .nav-link:not(.dropdown-toggle), .dropdown-item").forEach(a => {
    a.addEventListener("click", () => {
      const c = document.getElementById("navMenu");
      if(c && c.classList.contains("show")) bootstrap.Collapse.getOrCreateInstance(c).hide();
    });
  });

  if(document.getElementById("katalogGrid")) initKatalog();
  if(document.getElementById("alatGrid")) initBooking();
  if(document.getElementById("formCheckout")) initKeranjang();
  updateCartCount();
  observeReveal();

  // data web mengikuti spreadsheet: saat dibuka, tiap 30 detik, dan saat tab difokuskan
  sinkronKatalog();
  setInterval(() => { if(document.visibilityState === "visible") sinkronKatalog(); }, 30000);
  window.addEventListener("focus", sinkronKatalog);
});
