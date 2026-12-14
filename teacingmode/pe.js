'use strict';
/* Simulasi pelaku ekonomi (circular flow) di Teaching Mode */
(function () {
// id: [nama, x, y, sektor, pasar?, peran, contoh]
const N = {
  RT: ['Rumah Tangga Konsumen',80,300,2,0,'Pemilik faktor produksi (tanah, tenaga kerja, modal, kewirausahaan) sekaligus konsumen. Menerima upah, sewa, bunga, laba; membelanjakan, menabung, dan membayar pajak.','Keluarga yang anggotanya bekerja lalu belanja kebutuhan.'],
  RP: ['Rumah Tangga Produsen',520,300,2,0,'Menyewa atau membeli faktor produksi, menghasilkan dan menjual barang/jasa, membayar pajak. Tujuannya laba atau pelayanan.','PT Telkom, PT Unilever, PT Kalbe Farma.'],
  PB: ['Pasar Barang',300,100,2,1,'Tempat bertemunya permintaan dan penawaran barang serta jasa.','Pasar tradisional, toko daring.'],
  PF: ['Pasar Faktor Produksi',300,500,2,1,'Tempat bertemunya pemilik faktor produksi dengan pihak yang membutuhkannya.','Bursa kerja, sewa lahan, pasar modal.'],
  G:  ['Pemerintah',300,300,3,0,'Pengatur ekonomi, konsumen, dan produsen (BUMN). Memungut pajak, memberi subsidi dan transfer, membangun fasilitas umum, menjaga stabilitas harga. Dasar: UUD 1945 Pasal 33.','Pertamina (BUMN), pembangunan jalan, bantuan sosial.'],
  LN: ['Masyarakat Luar Negeri',60,70,4,0,'Mitra ekspor dan impor, sumber devisa, modal, dan tenaga kerja.','Ekspor kopi, impor mesin.']
};
// [dari, ke, u=uang | b=barang, sektor, penjelasan, lengkungan, label singkat, offset label opsional]
const F = [
 ['RT','PF','b',2,'Rumah tangga menawarkan faktor produksi berupa tenaga kerja, tanah, modal, dan keahlian kepada pasar faktor produksi.',38,'Menawarkan faktor produksi'],
 ['PF','RP','b',2,'Pasar faktor produksi menyalurkan tenaga kerja, tanah, dan modal yang dibutuhkan perusahaan untuk menjalankan kegiatan produksi.',38,'Menyalurkan faktor produksi'],
 ['RP','PF','u',2,'Perusahaan membayar balas jasa atas faktor produksi yang digunakan, seperti upah, gaji, sewa, bunga, dan imbalan kewirausahaan.',38,'Membayar balas jasa'],
 ['PF','RT','u',2,'Balas jasa dari perusahaan diterima rumah tangga sebagai pendapatan, misalnya gaji, upah, sewa, bunga, atau keuntungan.',38,'Menerima pendapatan'],
 ['RP','PB','b',2,'Perusahaan membawa barang dan jasa hasil produksi ke pasar agar dapat ditawarkan kepada konsumen.',38,'Menjual barang/jasa'],
 ['PB','RT','b',2,'Rumah tangga memperoleh barang dan jasa dari pasar untuk memenuhi kebutuhan sehari-hari.',38,'Menerima barang/jasa'],
 ['RT','PB','u',2,'Rumah tangga mengeluarkan uang untuk membeli barang dan jasa. Pengeluaran konsumsi ini menjadi pendapatan bagi penjual.',38,'Membeli barang/jasa'],
 ['PB','RP','u',2,'Uang hasil pembelian mengalir kembali kepada perusahaan sebagai penerimaan atau hasil penjualan.',38,'Menerima hasil penjualan'],
 ['RT','G','u',3,'Rumah tangga membayar pajak kepada pemerintah, misalnya pajak penghasilan dan pajak bumi dan bangunan sesuai ketentuan.',38,'Membayar pajak'],
 ['G','RT','b',3,'Pemerintah menyediakan layanan dan fasilitas publik bagi rumah tangga, seperti jalan, sekolah, dan layanan kesehatan.',38,'Layanan publik'],
 ['RP','G','u',3,'Perusahaan menyetorkan pajak kepada pemerintah sebagai kewajiban dalam menjalankan kegiatan usaha.',38,'Membayar pajak usaha'],
 ['G','RP','b',3,'Pemerintah menyediakan sarana dan layanan yang mendukung kegiatan usaha, misalnya jalan, jembatan, dan layanan perizinan.',38,'Mendukung kegiatan usaha'],
 ['G','PB','u',3,'Pemerintah membelanjakan anggaran untuk membeli barang dan jasa yang dibutuhkan bagi pelayanan publik.',38,'Belanja pemerintah'],
 ['PB','G','b',3,'Perusahaan atau pemasok menyerahkan barang dan jasa yang dibeli pemerintah, misalnya komputer untuk sekolah negeri.',38,'Memasok barang/jasa'],
 ['G','PF','u',3,'Pemerintah membayar faktor produksi yang digunakan untuk pelayanan masyarakat, misalnya gaji guru dan tenaga kesehatan.',38,'Membayar faktor produksi'],
 ['PF','G','b',3,'Tenaga kerja dan faktor produksi lainnya digunakan pemerintah untuk menyelenggarakan layanan bagi masyarakat.',38,'Menyediakan faktor produksi'],
 ['LN','PB','b',4,'Barang dan jasa dari luar negeri masuk ke pasar dalam negeri melalui kegiatan impor.',38,'Impor barang/jasa'],
 ['PB','LN','u',4,'Importir membayar barang atau jasa yang dibeli dari pemasok luar negeri sehingga uang mengalir ke luar negeri.',38,'Pembayaran impor'],
 ['PB','LN','b',4,'Barang dan jasa produksi dalam negeri dikirim ke pasar luar negeri melalui kegiatan ekspor.',38,'Ekspor barang/jasa'],
 ['LN','PB','u',4,'Pembeli dari luar negeri membayar produk ekspor Indonesia. Penerimaan ini menjadi sumber devisa.',38,'Pembayaran ekspor'],
 ['PF','LN','b',4,'Faktor produksi dari dalam negeri, terutama tenaga kerja dan keahlian, dapat ditawarkan untuk mendukung kegiatan ekonomi di luar negeri.',38,'Tenaga/keahlian ke luar negeri',-30],
 ['LN','PF','u',4,'Modal atau pendapatan dari kegiatan ekonomi luar negeri mengalir ke dalam negeri dan dapat mendukung kegiatan produksi.',38,'Aliran modal masuk',10]
];
// [contoh kegiatan, tugas siswa] per arus
const ACT = [
 ['Pak Budi menawarkan tenaga kerjanya dan Bu Sari menyewakan kios miliknya. Keluarga menyediakan faktor produksi yang dibutuhkan kegiatan usaha.','Sebutkan faktor produksi yang dapat disediakan oleh rumah tangga.'],
 ['Sebuah usaha roti mencari pekerja, menyewa ruko, dan membutuhkan modal untuk membeli oven. Pasar faktor produksi mempertemukan kebutuhan usaha dengan pemilik faktor produksi.','Faktor produksi apa saja yang diperlukan untuk menjalankan usaha roti?'],
 ['Pemilik usaha roti membayar gaji pegawai, sewa ruko, dan bunga pinjaman modal. Pembayaran tersebut merupakan balas jasa faktor produksi.','Pasangkan tenaga kerja, tanah, dan modal dengan bentuk balas jasanya.'],
 ['Pak Budi menerima gaji setiap bulan, sedangkan Bu Sari menerima uang sewa kios. Pendapatan itu diterima rumah tangga karena telah menyediakan faktor produksi.','Sebutkan contoh pendapatan rumah tangga dari upah, sewa, bunga, dan laba.'],
 ['Pabrik roti memproduksi roti lalu memasoknya ke toko dan pasar. Perusahaan menawarkan hasil produksinya agar dapat dibeli masyarakat.','Sebutkan satu contoh perusahaan penghasil barang dan satu penghasil jasa.'],
 ['Keluarga membeli roti di toko dan menggunakan jasa ojek untuk pergi ke sekolah. Barang dan jasa tersebut diperoleh rumah tangga melalui pasar.','Kelompokkan kegiatan belanja menjadi pembelian barang dan pembelian jasa.'],
 ['Keluarga Pak Budi membayar roti di kasir. Uang yang dibayarkan merupakan pengeluaran konsumsi rumah tangga.','Jika uang belanja Rp50.000, bagaimana cara membaginya untuk memenuhi kebutuhan?'],
 ['Toko menerima pembayaran dari pembeli lalu membayar pasokan roti kepada pabrik. Hasil penjualan menjadi penerimaan bagi perusahaan produsen.','Apa yang mungkin terjadi pada penerimaan perusahaan jika jumlah pembeli menurun?'],
 ['Pak Budi membayar pajak penghasilan dan keluarga Bu Sari membayar PBB. Pajak menjadi salah satu sumber penerimaan pemerintah.','Sebutkan contoh pajak yang dibayarkan rumah tangga kepada pemerintah.'],
 ['Warga menggunakan jalan umum, sekolah negeri, dan puskesmas. Pemerintah menyediakan fasilitas serta layanan publik untuk masyarakat.','Sebutkan tiga fasilitas atau layanan publik yang kamu gunakan.'],
 ['Pabrik roti membayar pajak atas kegiatan usahanya sesuai ketentuan. Penerimaan pajak membantu membiayai penyelenggaraan pemerintahan.','Mengapa perusahaan juga memiliki kewajiban membayar pajak?'],
 ['Pemerintah memperbaiki jalan menuju kawasan usaha sehingga pengiriman roti menjadi lebih lancar. Sarana publik dapat mendukung kegiatan produksi dan distribusi.','Bagaimana kondisi jalan dapat memengaruhi biaya dan kelancaran distribusi barang?'],
 ['Pemerintah membeli komputer untuk sekolah negeri menggunakan anggaran belanja. Pembelian tersebut merupakan pengeluaran pemerintah di pasar barang dan jasa.','Sebutkan barang atau jasa yang dapat dibeli pemerintah untuk pelayanan publik.'],
 ['Pemasok mengirim komputer yang telah dipesan ke sekolah negeri. Barang yang dibeli pemerintah disediakan oleh perusahaan atau penyedia jasa.','Siapa yang menyediakan barang ketika pemerintah melakukan pengadaan?'],
 ['Pemerintah membayar gaji guru dan tenaga kesehatan yang bekerja memberikan pelayanan kepada masyarakat.','Sebutkan pekerjaan yang menerima gaji dari pemerintah.'],
 ['Guru mengajar dan tenaga kesehatan melayani warga. Tenaga kerja menjadi faktor produksi yang digunakan pemerintah untuk menjalankan layanan publik.','Apa dampaknya bagi masyarakat jika jumlah tenaga guru atau tenaga kesehatan tidak mencukupi?'],
 ['Sebuah pabrik di Indonesia membeli mesin pengaduk adonan dari negara lain. Barang dari luar negeri masuk ke pasar dalam negeri melalui impor.','Sebutkan satu barang impor yang digunakan di rumah atau sekolah.'],
 ['Importir membayar pemasok mesin di luar negeri. Pembayaran impor menyebabkan uang mengalir ke luar negeri.','Mengapa importir perlu memperhatikan nilai tukar rupiah saat membayar barang impor?'],
 ['Perusahaan kopi mengirim kopi produksi Indonesia untuk dijual kepada pembeli di negara lain. Kegiatan ini disebut ekspor.','Sebutkan produk dari daerahmu yang berpotensi dijual ke luar negeri.'],
 ['Pembeli di luar negeri membayar kopi yang dikirim dari Indonesia. Pembayaran ekspor menghasilkan devisa bagi negara.','Mengapa penerimaan devisa dari ekspor bermanfaat bagi perekonomian?'],
 ['Tenaga kerja Indonesia menawarkan keahlian untuk bekerja pada kegiatan ekonomi di luar negeri. Ini menunjukkan adanya hubungan faktor produksi lintas negara.','Sebutkan manfaat dan hal yang perlu dipersiapkan ketika tenaga kerja bekerja di luar negeri.'],
 ['Investor dari luar negeri menanamkan modal untuk mendukung kegiatan produksi di Indonesia. Aliran modal dapat membantu perusahaan mengembangkan usahanya.','Bagaimana tambahan modal dari luar negeri dapat mendukung kegiatan produksi di dalam negeri?']
];
const el = id => document.getElementById(id);
let sector = 4, rx = 52, rz = 0, idx = -1, timer;

function info(title, content, kind = 'alur') {
  const panel = el('info');
  panel.hidden = false;
  panel.innerHTML = `<span class="flow-info-tag">${kind === 'pelaku' ? 'Profil pelaku ekonomi' : 'Penjelasan alur'}</span><h3>${title}</h3><div class="flow-info-content">${content}</div>`;
}
function clearInfo() {
  const panel = el('info');
  panel.hidden = true;
  panel.innerHTML = '';
}
function updateStepButtons() {
  const count = active().length;
  el('prev').disabled = idx <= 0;
  el('step').textContent = idx === count - 1 ? 'Ulangi alur' : 'Alur berikutnya';
  const counter = el('flowCount');
  const progress = el('flowProgress');
  if (counter) counter.textContent = `${idx < 0 ? 0 : idx + 1} / ${count} alur`;
  if (progress) progress.style.width = `${idx < 0 ? 0 : ((idx + 1) / count) * 100}%`;
}
function view() {
  const stage = el('stage');
  const width = stage.clientWidth || 660;
  const height = stage.clientHeight || 660;
  const scale = Math.min(1, width / 660, height / 660);
  el('plane').style.transform = `scale(${scale}) rotateX(${rx}deg) rotateZ(${rz}deg)`;
  // Node dan label tetap terbaca serta menghadap penonton saat bidang diperkecil/diputar.
  document.querySelectorAll('.node, .flow-label').forEach(n => {
    const z = n.classList.contains('flow-label') ? 46 : 40;
    n.style.transform = `translateZ(${z}px) rotateZ(${-rz}deg) rotateX(${-rx}deg) scale(${1 / scale})`;
  });
}
const active = () => F.filter(f => f[3] <= sector);
function flowLabelPosition(f) {
  const [, x1, y1] = N[f[0]], [, x2, y2] = N[f[1]];
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), curve = f[5] || 38;
  const cx = (x1 + x2) / 2 + dy / len * curve;
  const cy = (y1 + y2) / 2 - dx / len * curve;
  const mx = x1 / 4 + cx / 2 + x2 / 4;
  const my = y1 / 4 + cy / 2 + y2 / 4;
  // Normal dibuat konsisten untuk pasangan arus bolak-balik agar label tidak
  // berpindah ke sisi yang sama dan tetap berada dekat jalur panah.
  const [a, b] = [f[0], f[1]].sort();
  const ax = N[a][1], ay = N[a][2], bx = N[b][1], by = N[b][2];
  const cdx = bx - ax, cdy = by - ay, clen = Math.hypot(cdx, cdy);
  const nx = -cdy / clen, ny = cdx / clen;
  const offset = Number.isFinite(f[7]) ? f[7] : 14;
  return { x: mx + nx * offset, y: my + ny * offset };
}
function showFlowLabel(f) {
  el('plane').querySelectorAll('.flow-label').forEach(label => label.remove());
  const pos = flowLabelPosition(f);
  const label = document.createElement('div');
  label.className = `flow-label ${f[2]}`;
  label.textContent = f[6] || 'Kegiatan ekonomi';
  label.style.left = `${pos.x}px`;
  label.style.top = `${pos.y}px`;
  label.setAttribute('role', 'note');
  el('plane').append(label);
  view();
}
function pick(i) {
  const flows = active();
  if (i < 0 || i >= flows.length) return;
  idx = i;
  const f = flows[i];
  document.querySelectorAll('.flow').forEach((p, j) => {
    p.classList.toggle('hi', j === i);
    p.classList.toggle('dim', j !== i);
  });
  el('list').querySelectorAll('button').forEach((b, j) => {
    b.classList.toggle('active', j === i);
    if (j === i) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
  });
  const a = ACT[F.indexOf(f)];
  const type = f[2] === 'u' ? 'Arus uang' : 'Arus barang, jasa, atau faktor produksi';
  info(
    `Alur ${i + 1} dari ${flows.length}: ${N[f[0]][0]} → ${N[f[1]][0]}`,
    `<p>${f[4]}</p><p><b>Jenis arus:</b> ${type}.</p><div class="flow-info-example"><b>Contoh kegiatan:</b><p>${a[0]}</p></div><div class="flow-info-task"><b>Pertanyaan untuk siswa:</b><p>${a[1]}</p></div>`,
    'alur'
  );
  showFlowLabel(f);
  updateStepButtons();
}
function draw() {
  idx = -1;
  const defs = ['u','b'].map(t => `<marker id="a${t}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${t === 'u' ? '#7b1e2b' : '#2b6f5e'}"/></marker>`).join('');
  el('svg').innerHTML = `<defs>${defs}</defs>` + active().map(f => {
    const [, x1, y1] = N[f[0]], [, x2, y2] = N[f[1]];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), o = f[5] || 38;
    const cx = (x1 + x2) / 2 + dy / len * o, cy = (y1 + y2) / 2 - dx / len * o;
    // panah diletakkan di tengah kurva agar tidak tertutup kotak
    const mx = x1 / 4 + cx / 2 + x2 / 4, my = y1 / 4 + cy / 2 + y2 / 4;
    return `<path class="flow ${f[2]}" d="M${x1} ${y1} Q${(x1+cx)/2} ${(y1+cy)/2} ${mx} ${my} Q${(cx+x2)/2} ${(cy+y2)/2} ${x2} ${y2}" marker-mid="url(#a${f[2]})"/>`;
  }).join('');
  el('plane').querySelectorAll('.node, .flow-label').forEach(n => n.remove());
  Object.values(N).filter(n => n[3] <= sector).forEach(n => {
    const b = document.createElement('button');
    b.className = 'node' + (n[4] ? ' market' : '');
    b.textContent = n[0];
    b.style.left = n[1] + 'px'; b.style.top = n[2] + 'px';
    b.setAttribute('aria-label', `Lihat peran ${n[0]}`);
    b.onclick = () => {
      idx = -1;
      el('plane').querySelectorAll('.flow-label').forEach(label => label.remove());
      document.querySelectorAll('.flow').forEach(path => path.classList.remove('hi', 'dim'));
      el('list').querySelectorAll('button').forEach(item => {
        item.classList.remove('active');
        item.removeAttribute('aria-current');
      });
      info(n[0], `<p>${n[5]}</p><p><b>Contoh:</b> ${n[6]}</p>`, 'pelaku');
      updateStepButtons();
    };
    el('plane').append(b);
  });
  el('list').innerHTML = active().map(f => `<li><button type="button" aria-label="${N[f[0]][0]} menuju ${N[f[1]][0]}"><span class="pe-flow-item-title">${N[f[0]][0]} → ${N[f[1]][0]}</span><small>${f[2] === 'u' ? 'Arus uang' : 'Arus barang, jasa, atau faktor produksi'}</small></button></li>`).join('');
  el('list').querySelectorAll('button').forEach((b, i) => b.onclick = () => { pick(i); el('stage').scrollIntoView({ block: 'nearest' }); });
  el('svg').querySelectorAll('.flow').forEach((p, i) => p.onclick = () => pick(i));
  clearInfo();
  updateStepButtons();
  view();
}
(function setup() {
  document.querySelectorAll('#sectors button').forEach(b => {
    b.setAttribute('aria-pressed', b.classList.contains('active') ? 'true' : 'false');
    b.onclick = () => {
    sector = +b.dataset.s;
    document.querySelectorAll('#sectors button').forEach(x => {
      const selected = x === b;
      x.classList.toggle('active', selected);
      x.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
    draw();
    };
  });
  const stop = () => { clearInterval(timer); timer = 0; el('spin').textContent = 'Putar otomatis'; };
  el('spin').onclick = () => {
    if (timer) return stop();
    timer = setInterval(() => { rz += .4; view(); }, 30);
    el('spin').textContent = 'Hentikan putaran';
  };
  el('step').onclick = () => {
    const count = active().length;
    pick(idx >= count - 1 ? 0 : idx + 1);
  };
  el('prev').onclick = () => { if (idx > 0) pick(idx - 1); };
  el('reset').onclick = () => { stop(); rx = 52; rz = 0; draw(); };
  const s = el('stage'); let last;
  s.onpointerdown = e => { if (!e.target.closest('.node,.flow')) { last = e; s.setPointerCapture(e.pointerId); } };
  s.onpointermove = e => {
    if (!last) return;
    rz -= (e.clientX - last.clientX) * .4;
    rx = Math.max(0, Math.min(70, rx - (e.clientY - last.clientY) * .3));
    last = e; view();
  };
  s.onpointerup = s.onpointercancel = () => last = null;
  window.addEventListener('resize', view);
  draw();
  window.peView = view;
  window.peStop = stop;
})();
})();
