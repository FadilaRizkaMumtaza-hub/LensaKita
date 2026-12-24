// ===== KONFIGURASI LENSA KITA =====
// 1) Ganti nomor WhatsApp (format 62xxxxxxxxxx, tanpa +)
const WA_NUMBER = "6282257273007";
// 2) Ganti dengan URL Web App dari Google Apps Script (lihat TUTORIAL.md)
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxbkW72UTK9oJzj-ABFN-Yc-6wpvlX5n_rUpGnpm2PpsgeqMmN5974gF003PiTKY_GDRQ/exec";

// ===== DATA KATALOG ALAT (harga per hari, dalam Rupiah) =====
const ALAT = [
  {
    "id": "sony-a7iii",
  "stok": 3,
    "nama": "Sony A7 III",
    "kategori": "Kamera",
    "harga": 250000,
    "ringkas": "Mirrorless full-frame serbaguna untuk foto dan video.",
    "gambar": "assets/img/alat/sony-a7iii.jpg",
    "spec": [
      "Sensor full-frame 24,2 MP",
      "Stabilisasi gambar 5 sumbu (IBIS)",
      "Video 4K 30 fps",
      "Autofokus 693 titik deteksi fase"
    ]
  },
  {
    "id": "canon-eos-r6",
  "stok": 2,
    "nama": "Canon EOS R6",
    "kategori": "Kamera",
    "harga": 300000,
    "ringkas": "Full-frame mirrorless dengan performa low-light yang kuat.",
    "gambar": "assets/img/alat/canon-eos-r6.jpg",
    "spec": [
      "Sensor full-frame 20,1 MP",
      "Stabilisasi gambar 5 sumbu (IBIS)",
      "Video 4K 60 fps",
      "Layar vari-angle 3,0 inci"
    ]
  },
  {
    "id": "canon-eos-80d",
  "stok": 2,
    "nama": "Canon EOS 80D",
    "kategori": "Kamera",
    "harga": 150000,
    "ringkas": "DSLR APS-C yang nyaman untuk pemula dan fotografi harian.",
    "gambar": "assets/img/alat/canon-eos-80d.jpg",
    "spec": [
      "Sensor APS-C 24,2 MP",
      "Autofokus 45 titik cross-type",
      "Video Full HD 60 fps",
      "Layar vari-angle 3,0 inci"
    ]
  },
  {
    "id": "fujifilm-x-t4",
  "stok": 2,
    "nama": "Fujifilm X-T4",
    "kategori": "Kamera",
    "harga": 200000,
    "ringkas": "Mirrorless APS-C dengan tampilan retro dan warna yang kaya.",
    "gambar": "assets/img/alat/fujifilm-x-t4.jpg",
    "spec": [
      "Sensor APS-C 26,1 MP",
      "Stabilisasi gambar 5 sumbu (IBIS)",
      "Video 4K 60 fps",
      "Bobot body ±607 g (dengan baterai dan kartu)"
    ]
  },
  {
    "id": "nikon-z6-ii",
  "stok": 1,
    "nama": "Nikon Z6 II",
    "kategori": "Kamera",
    "harga": 275000,
    "ringkas": "Full-frame mirrorless dengan prosesor ganda untuk kecepatan tinggi.",
    "gambar": "assets/img/alat/nikon-z6-ii.jpg",
    "spec": [
      "Sensor full-frame 24,5 MP",
      "Dual prosesor EXPEED 6",
      "Video 4K 60 fps",
      "Stabilisasi gambar 5 sumbu (IBIS)"
    ]
  },
  {
    "id": "sony-zv-e10",
  "stok": 3,
    "nama": "Sony ZV-E10",
    "kategori": "Kamera",
    "harga": 150000,
    "ringkas": "Kamera vlog ringkas dengan layar flip dan mode produksi konten.",
    "gambar": "assets/img/alat/sony-zv-e10.jpg",
    "spec": [
      "Sensor APS-C 24,2 MP",
      "Layar flip-out untuk vlogging",
      "Video 4K 30 fps",
      "Mic input eksternal 3,5 mm"
    ]
  },
  {
    "id": "canon-ef-50mm",
  "stok": 4,
    "nama": "Canon EF 50mm f/1.8 STM",
    "kategori": "Lensa",
    "harga": 35000,
    "ringkas": "Lensa prime klasik untuk potret dengan latar blur.",
    "gambar": "assets/img/alat/canon-ef-50mm.jpg",
    "spec": [
      "Panjang fokal 50 mm",
      "Bukaan maksimal f/1.8",
      "Motor STM untuk autofokus senyap",
      "Mount EF (perlu adaptor untuk kamera RF)"
    ]
  },
  {
    "id": "sigma-16mm",
  "stok": 2,
    "nama": "Sigma 16mm f/1.4 DC DN",
    "kategori": "Lensa",
    "harga": 75000,
    "ringkas": "Lensa wide bukaan lebar untuk APS-C, ideal untuk low-light.",
    "gambar": "assets/img/alat/sigma-16mm.jpg",
    "spec": [
      "Panjang fokal 16 mm (setara 24 mm pada APS-C)",
      "Bukaan maksimal f/1.4",
      "Desain ringan untuk mirrorless APS-C",
      "Mount Sony E"
    ]
  },
  {
    "id": "sony-fe-24-70",
  "stok": 1,
    "nama": "Sony FE 24-70mm f/2.8 GM",
    "kategori": "Lensa",
    "harga": 150000,
    "ringkas": "Zoom standar profesional dengan bukaan konstan f/2.8.",
    "gambar": "assets/img/alat/sony-fe-24-70.jpg",
    "spec": [
      "Rentang zoom 24–70 mm",
      "Bukaan konstan f/2.8",
      "Kualitas optik seri G Master",
      "Mount Sony FE (full-frame)"
    ]
  },
  {
    "id": "canon-rf-24-105",
  "stok": 2,
    "nama": "Canon RF 24-105mm f/4L IS USM",
    "kategori": "Lensa",
    "harga": 120000,
    "ringkas": "Zoom serbaguna untuk event, travel, dan dokumentasi.",
    "gambar": "assets/img/alat/canon-rf-24-105.jpg",
    "spec": [
      "Rentang zoom 24–105 mm",
      "Bukaan f/4",
      "Stabilisasi optik (IS)",
      "Mount Canon RF"
    ]
  },
  {
    "id": "sony-fe-85",
  "stok": 1,
    "nama": "Sony FE 85mm f/1.8",
    "kategori": "Lensa",
    "harga": 100000,
    "ringkas": "Lensa tele untuk potret dengan detail tajam dan bokeh halus.",
    "gambar": "assets/img/alat/sony-fe-85.jpg",
    "spec": [
      "Panjang fokal 85 mm",
      "Bukaan maksimal f/1.8",
      "Cocok untuk potret dan pernikahan",
      "Mount Sony FE (full-frame)"
    ]
  },
  {
    "id": "godox-sl60w",
  "stok": 4,
    "nama": "Godox SL60W LED",
    "kategori": "Lighting",
    "harga": 75000,
    "ringkas": "Lampu LED kontinu untuk video dan produk.",
    "gambar": "assets/img/alat/godox-sl60w.jpg",
    "spec": [
      "Lampu LED 60 W",
      "Suhu warna 5600K (daylight)",
      "Dudukan Bowens (kompatibel softbox)",
      "Cocok untuk video dan foto produk"
    ]
  },
  {
    "id": "godox-ad200pro",
  "stok": 5,
    "nama": "Godox AD200Pro",
    "kategori": "Lighting",
    "harga": 150000,
    "ringkas": "Flash portabel bertenaga untuk studio dan outdoor.",
    "gambar": "assets/img/alat/godox-ad200pro.jpg",
    "spec": [
      "Output flash 200 Ws",
      "Mode TTL dan manual",
      "Kendali nirkabel 2,4 GHz",
      "Cocok untuk sewa studio dan event"
    ]
  },
  {
    "id": "rode-videomic-pro-plus",
  "stok": 5,
    "nama": "Rode VideoMic Pro+",
    "kategori": "Audio",
    "harga": 75000,
    "ringkas": "Mikrofon shotgun on-camera untuk suara jernih.",
    "gambar": "assets/img/alat/rode-videomic-pro-plus.jpg",
    "spec": [
      "Pola pickup supercardioid",
      "Dipasang langsung di hot shoe kamera",
      "Cocok untuk vlog dan wawancara",
      "Kompatibel dengan kamera dan HP lewat kabel"
    ]
  },
  {
    "id": "rode-wireless-go-ii",
  "stok": 3,
    "nama": "Rode Wireless GO II",
    "kategori": "Audio",
    "harga": 120000,
    "ringkas": "Mikrofon nirkabel dua kanal untuk wawancara dan vlog.",
    "gambar": "assets/img/alat/rode-wireless-go-ii.jpg",
    "spec": [
      "2 pemancar + 1 penerima",
      "Jangkauan hingga 200 m",
      "Rekam cadangan internal (32-bit float)",
      "Cocok untuk wawancara dan vlog"
    ]
  },
  {
    "id": "dji-ronin-rs2",
  "stok": 2,
    "nama": "DJI Ronin RS 2 Gimbal",
    "kategori": "Aksesori",
    "harga": 100000,
    "ringkas": "Gimbal 3 sumbu untuk video yang stabil dan sinematik.",
    "gambar": "assets/img/alat/dji-ronin-rs2.jpg",
    "spec": [
      "Beban maksimal hingga 3 kg",
      "Stabilisasi 3 sumbu",
      "Baterai hingga 12 jam",
      "Mode follow dan pan otomatis"
    ]
  },
  {
    "id": "manfrotto-055",
  "stok": 4,
    "nama": "Tripod Manfrotto 055",
    "kategori": "Aksesori",
    "harga": 40000,
    "ringkas": "Tripod aluminium kokoh untuk foto dan video.",
    "gambar": "assets/img/alat/manfrotto-055.jpg",
    "spec": [
      "Bahan aluminium",
      "Tiga seksi kaki yang dapat dibuka lebar",
      "Kepala bisa digerakkan untuk berbagai sudut",
      "Cocok untuk kamera mirrorless dan DSLR"
    ]
  },
  {
    "id": "sd-128gb-v30",
  "stok": 5,
    "nama": "Kartu Memori SD 128 GB V30",
    "kategori": "Aksesori",
    "harga": 25000,
    "ringkas": "Kartu memori kapasitas besar untuk rekaman video 4K.",
    "gambar": "assets/img/alat/sd-128gb-v30.jpg",
    "spec": [
      "Kapasitas 128 GB",
      "Kelas V30 (merekam video 4K)",
      "Kecepatan baca sesuai spesifikasi pabrikan"
    ]
  }
];

// ===== PAKET SEWA EVENT & PERNIKAHAN =====
const PAKET = [
  {
    "id": "paket-hemat",
    "nama": "Paket Hemat Event",
    "harga": 275000,
    "isi": [
      "1× Sony ZV-E10 (kamera vlog)",
      "1× Rode Wireless GO II (mikrofon nirkabel)",
      "1× Tripod Manfrotto 055"
    ],
    "ket": "Pilihan tepat untuk liputan event kecil, acara komunitas, dan konten vlog."
  },
  {
    "id": "paket-pernikahan",
    "nama": "Paket Pernikahan Premium",
    "harga": 850000,
    "isi": [
      "1× Canon EOS R6 (kamera utama)",
      "1× Canon RF 24-105mm f/4L IS USM",
      "2× Godox AD200Pro (lampu flash)",
      "1× DJI Ronin RS 2 Gimbal",
      "1× Rode Wireless GO II (mikrofon nirkabel)"
    ],
    "ket": "Lengkap untuk dokumentasi pernikahan dan acara besar dengan kualitas sinematik."
  }
];

// ===== ISI PAKET (jumlah unit per alat dalam tiap paket) =====
const PAKET_ITEMS = {
  "paket-hemat": [
    { id: "sony-zv-e10", q: 1 },
    { id: "rode-wireless-go-ii", q: 1 },
    { id: "manfrotto-055", q: 1 }
  ],
  "paket-pernikahan": [
    { id: "canon-eos-r6", q: 1 },
    { id: "canon-rf-24-105", q: 1 },
    { id: "godox-ad200pro", q: 2 },
    { id: "dji-ronin-rs2", q: 1 },
    { id: "rode-wireless-go-ii", q: 1 }
  ]
};
// Kebijakan denda: per hari keterlambatan = tarif per hari x jumlah unit
const DENDA_PER_HARI_FAKTOR = 1;
