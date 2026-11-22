'use strict';
/* =====================================================================
   shared/core.js : Utilitas bersama, penjaga login (Auth Guard),
   data bawaan, mesin hitung persamaan ekonomi, dan penggambar grafik.
   ===================================================================== */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
if (window.Chart) { Chart.defaults.font.family = "'Plus Jakarta Sans', system-ui, sans-serif"; Chart.defaults.color = '#3a0e19'; }
const nf = n => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });
const par = n => (n < 0 ? `(${nf(n)})` : nf(n));
const fnStr = f => `${nf(f.a)} ${f.b < 0 ? '-' : '+'} ${nf(Math.abs(f.b))}P`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let SAVE_FAILED = false;
const LS = {
  get(k, d) { const v = DBX.cache[k]; return v ? v.map(x => ({ ...x })) : d; },
  set(k, v) {
    SAVE_FAILED = false;
    if (window.evToast) window.evToast('Menyimpan...');
    const p = DBX.save(k, v);
    if (p && p.then) p.then(() => { if (!SAVE_FAILED && window.evToast) window.evToast('Tersimpan', 'ok'); });
    return true;
  }
};
const MAXFILE_MB = 100;   // batas ukuran upload RPP dan PPT (ubah angka ini saja)
const MAXFILE = MAXFILE_MB * 1024 * 1024;

/* ===== DATA BAWAAN ===== */
const MAT_SEED = [
  { id: 'm1', bab: 'Bab 1 Dasar Ilmu Ekonomi', t: 'Konsep Dasar Ilmu Ekonomi', d: 'Ilmu ekonomi mempelajari cara manusia memilih untuk memenuhi kebutuhan yang tidak terbatas dengan sumber daya yang terbatas.', poin: 'Kebutuhan manusia tidak terbatas\nSumber daya terbatas\nSetiap pilihan menuntut pengorbanan', rumus: '', contoh: 'Siswa memilih antara jajan di kantin atau menabung untuk membeli buku.' },
  { id: 'm2', bab: 'Bab 1 Dasar Ilmu Ekonomi', t: 'Kelangkaan dan Kebutuhan', d: 'Kelangkaan muncul ketika sumber daya tidak cukup untuk memenuhi semua keinginan. Kebutuhan perlu diprioritaskan.', poin: 'Kelangkaan berbeda dari kekurangan sesaat\nKebutuhan primer lebih didahulukan', rumus: '', contoh: 'Stok elpiji yang menipis membuat warga memprioritaskan penggunaannya untuk memasak.' },
  { id: 'm3', bab: 'Bab 1 Dasar Ilmu Ekonomi', t: 'Biaya Peluang', d: 'Biaya peluang adalah nilai alternatif terbaik yang dikorbankan ketika kita membuat suatu pilihan.', poin: 'Selalu ada pilihan yang dikorbankan\nTidak selalu berupa uang', rumus: '', contoh: 'Belajar untuk ujian berarti mengorbankan waktu bermain gim.' },
  { id: 'm4', bab: 'Bab 2 Sistem Ekonomi', t: 'Sistem Ekonomi', d: 'Sistem ekonomi adalah cara suatu negara mengatur produksi, distribusi, dan konsumsi. Contohnya sistem tradisional, pasar, komando, dan campuran.', poin: 'Tradisional, pasar, komando, campuran\nIndonesia menganut sistem ekonomi campuran', rumus: '', contoh: 'Harga gula dibentuk pasar, sedangkan BBM bersubsidi diatur pemerintah.' },
  { id: 'm5', bab: 'Bab 3 Pasar', t: 'Permintaan dan Penawaran', sim: 1, d: 'Hukum permintaan menyatakan harga naik membuat jumlah diminta turun. Hukum penawaran menyatakan harga naik membuat jumlah ditawarkan naik, dengan anggapan faktor lain tetap.', poin: 'Kurva permintaan miring ke bawah\nKurva penawaran miring ke atas\nPerubahan harga menggerakkan titik sepanjang kurva\nFaktor lain menggeser kurva', rumus: 'Qd = a - bP dan Qs = c + dP', contoh: 'Harga cabai naik saat panen gagal karena penawaran berkurang.' },
  { id: 'm6', bab: 'Bab 3 Pasar', t: 'Harga Keseimbangan Pasar', sim: 1, d: 'Harga keseimbangan terjadi ketika jumlah diminta sama dengan jumlah ditawarkan. Di atasnya terjadi kelebihan penawaran, di bawahnya terjadi kekurangan penawaran.', poin: 'Syarat: Qd = Qs\nHarga di atas keseimbangan menimbulkan surplus\nHarga di bawah keseimbangan menimbulkan kekurangan', rumus: 'Qd = Qs', contoh: 'Tiket konser dijual di bawah harga keseimbangan sehingga habis dalam hitungan menit.' },
  { id: 'm7', bab: 'Bab 3 Pasar', t: 'Pasar dan Struktur Pasar', d: 'Struktur pasar dibedakan menurut jumlah penjual, jenis barang, dan kemudahan keluar masuk pasar.', poin: 'Persaingan sempurna\nMonopoli\nOligopoli\nPersaingan monopolistik', rumus: '', contoh: 'Layanan listrik rumah tangga di suatu wilayah dekat dengan monopoli.' }
];

const SOAL_SEED = [
  { id: 's1', bab: 'Permintaan dan Penawaran', jenis: 'pg', q: 'Menurut hukum permintaan, jika harga naik dan faktor lain tetap, maka...', opts: 'Jumlah diminta naik\nJumlah diminta turun\nKurva permintaan bergeser ke kanan\nJumlah ditawarkan turun', key: 'B. Harga naik menggerakkan titik sepanjang kurva permintaan sehingga jumlah diminta turun.' },
  { id: 's2', bab: 'Permintaan dan Penawaran', jenis: 'pg', q: 'Pendapatan konsumen naik untuk barang normal. Dampaknya pada pasar adalah...', opts: 'Kurva penawaran bergeser ke kiri\nKurva permintaan bergeser ke kanan\nKurva permintaan bergeser ke kiri\nHarga keseimbangan turun', key: 'B. Daya beli naik sehingga permintaan bertambah pada setiap harga.' },
  { id: 's3', bab: 'Permintaan dan Penawaran', jenis: 'esai', q: 'Jelaskan perbedaan pergerakan sepanjang kurva dan pergeseran kurva, disertai satu contoh masing-masing.', opts: '', key: 'Pergerakan terjadi karena perubahan harga barang itu sendiri. Pergeseran terjadi karena faktor lain seperti pendapatan, selera, jumlah konsumen, atau biaya produksi.' },
  { id: 's4', bab: 'Harga Keseimbangan', jenis: 'hitung', q: 'Diketahui Qd = 120 - 2P dan Qs = 20 + 2P. Tentukan harga dan jumlah keseimbangan.', opts: '', key: '', qd: '120 - 2P', qs: '20 + 2P' },
  { id: 's5', bab: 'Harga Keseimbangan', jenis: 'hitung', q: 'Diketahui Qd = 200 - 4P dan Qs = 40 + 4P. Tentukan titik keseimbangan pasar.', opts: '', key: '', qd: '200 - 4P', qs: '40 + 4P' },
  { id: 's6', bab: 'Biaya Peluang', jenis: 'esai', q: 'Seorang siswa memilih mengikuti les sore dan tidak ikut ekstrakurikuler. Apa biaya peluangnya?', opts: '', key: 'Biaya peluangnya adalah manfaat dari kegiatan ekstrakurikuler yang tidak jadi diikuti.' }
];

const SC = {
  none: null,
  price: { type: 'move', title: 'Perubahan harga barang', text: 'Perubahan harga barang itu sendiri tidak menggeser kurva. Titik hanya bergerak sepanjang kurva permintaan dan penawaran yang sama. Atur harga uji pada Mode 2 untuk melihat akibatnya.' },
  income: { type: 'shift', curve: 'd', dir: 1, title: 'Pendapatan konsumen meningkat', text: 'Untuk barang normal, daya beli naik sehingga konsumen membeli lebih banyak pada setiap harga. Kurva permintaan bergeser ke kanan.' },
  cost: { type: 'shift', curve: 's', dir: -1, title: 'Biaya produksi meningkat', text: 'Produsen menawarkan lebih sedikit pada setiap harga karena biaya naik. Kurva penawaran bergeser ke kiri.' },
  consumers: { type: 'shift', curve: 'd', dir: 1, title: 'Jumlah konsumen bertambah', text: 'Lebih banyak pembeli membuat permintaan pasar bertambah pada setiap harga. Kurva permintaan bergeser ke kanan.' },
  taste: { type: 'shift', curve: 'd', dir: -1, title: 'Selera konsumen berubah (kurang diminati)', text: 'Konsumen membeli lebih sedikit pada setiap harga. Kurva permintaan bergeser ke kiri.' }
};

const matList = () => LS.get('ev_materi', null) || MAT_SEED.map(x => ({ ...x }));
const soalList = () => LS.get('ev_soal', null) || SOAL_SEED.map(x => ({ ...x }));
const find = (L, id) => L.find(x => x.id === id);

/* ===== DIALOG & BERKAS ===== */
const showDlg = html => {
  const dlg = $('#dlg');
  if (!dlg) return;
  $('#dlgBody').innerHTML = html + '<div class="row" style="margin-top:14px"><button class="btn" data-act="close">Tutup</button></div>';
  dlg.showModal();
};

function openForm(title, fields, vals, save, onDone) {
  const inp = x => x.type === 'area' ? `<textarea name="${x.k}" rows="4">${esc(vals[x.k])}</textarea>`
    : x.type === 'select' ? `<select name="${x.k}">${x.o.map(o => `<option value="${o[0]}"${vals[x.k] === o[0] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>`
    : x.type === 'file' ? `<input type="file" name="${x.k}" accept="${x.acc}" required>`
    : `<input name="${x.k}" value="${esc(vals[x.k])}"${x.req ? ' required' : ''}>`;
  $('#dlgBody').innerHTML = `<h3>${title}</h3><form id="frm">${fields.map(x => `<label>${x.l}${inp(x)}</label>`).join('')}<p class="err" id="frmErr" hidden></p><div class="row"><button class="btn primary">Simpan</button><button type="button" class="btn" data-act="close">Batal</button></div></form>`;
  $('#dlg').showModal();
  $('#frm').onsubmit = e => {
    e.preventDefault();
    const o = Object.fromEntries(new FormData(e.target));
    save(o, () => { $('#dlg').close(); if (onDone) onDone(); }, msg => { $('#frmErr').textContent = msg; $('#frmErr').hidden = false; });
  };
}

function checkFile(file, exts) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!exts.includes(ext)) return 'Format berkas harus ' + exts.join(', ').toUpperCase() + '.';
  if (file.size > MAXFILE) return 'Ukuran berkas maksimal ' + MAXFILE_MB + ' MB.';
  return '';
}

async function viewFile(it) {
  if (!it) return;
  try {
    const url = it.file_path ? await DBX.signedUrl(it.file_path) : it.url;
    const b = await (await fetch(url)).blob(), obj = URL.createObjectURL(b);
    if (/\.pdf$/i.test(it.name) && $('#viewer')) {
      $('#vFrame').src = obj; $('#vTitle').textContent = it.t; $('#viewer').hidden = false;
    } else {
      const a = document.createElement('a'); a.href = obj; a.download = it.name; a.click();
    }
  } catch (e) { alert('Berkas tidak dapat dibuka: ' + (e.message || e)); }
}

/* ===== MESIN HITUNG KURVA ===== */
function parseFn(str) {
  const s = String(str).replace(/\s/g, '').toUpperCase().replace(/^Q[DS]?=/, '').replace(/,/g, '.').replace(/\*/g, '');
  if (!s || /[^0-9P+\-.]/.test(s)) return null;
  let b = 0;
  const rest = s.replace(/([+-]?)(\d*\.?\d*)P/g, (m, sg, n) => { b += (sg === '-' ? -1 : 1) * (n === '' ? 1 : parseFloat(n)); return ''; });
  const terms = rest.match(/[+-]?\d*\.?\d+/g) || [];
  if (rest !== terms.join('')) return null;
  return { a: terms.reduce((t, x) => t + parseFloat(x), 0), b };
}

function solve(d, s) {
  if (d.b >= 0 || s.b <= 0) return { err: 'Fungsi permintaan harus miring negatif dan fungsi penawaran miring positif, misalnya Qd = 120 - 2P dan Qs = 20 + 2P.' };
  const P = (d.a - s.a) / (s.b - d.b), Q = d.a + d.b * P;
  if (P <= 0 || Q <= 0) return { err: 'Kedua kurva tidak berpotongan pada nilai positif. Ubah posisi atau konstanta kurva.' };
  return { P, Q };
}

function scenarioModel(d, s, eq, sc) {
  const S = SC[sc];
  if (!S || S.type !== 'shift') return null;
  const k = Math.round(eq.Q * 0.2), nd = { ...d }, ns = { ...s };
  if (S.curve === 'd') nd.a += S.dir * k; else ns.a += S.dir * k;
  return { nd, ns, k, eq: solve(nd, ns) };
}

function buildModel(qd, qs, price, sc) {
  const d = parseFn(qd), s = parseFn(qs);
  if (!d || !s) return { err: 'Format fungsi belum sesuai. Gunakan bentuk seperti 120 - 2P atau 20 + 2P.' };
  const eq = solve(d, s);
  if (eq.err) return eq;
  const p = parseFloat(price);
  return { d, s, eq, sc, price: p > 0 ? p : null, scen: scenarioModel(d, s, eq, sc) };
}

/* ===== GRAFIK (Chart.js + Cadangan) ===== */
const charts = {};
const notePlugin = { id: 'note', afterDraw(c) { if (!c.$note) return; const x = c.ctx; x.save(); x.font = '600 14px sans-serif'; x.fillStyle = '#3a0e19'; x.fillText(c.$note, c.chartArea.left + 12, c.chartArea.top + 20); x.restore(); } };
// Garis dipotong tepat di sumbu (Q >= 0), jadi ujung kurva selalu menyentuh sumbu, bukan berhenti sebelum sumbu.
const ptsLine = (f, Pmax) => {
  const cut = f.b !== 0 ? -f.a / f.b : 0;               // harga saat Q = 0
  const lo = f.b > 0 ? Math.max(0, cut) : 0;
  const hi = f.b < 0 ? Math.min(Pmax, cut) : Pmax;
  if (!(hi > lo)) return [];
  const o = [];
  for (let i = 0; i <= 80; i++) { const P = lo + (hi - lo) * i / 80; o.push({ x: +Math.max(0, f.a + f.b * P).toFixed(3), y: +P.toFixed(3) }); }
  return o;
};
// Batas sumbu "rapi": 5 garis bagi dengan selisih bulat (10, 15, 20, 25, ...), bukan 14, 28, 42.
const niceMax = raw => { const st = [1, 2, 4, 5, 10, 15, 20, 25, 30, 40, 50, 100, 200, 250, 500, 1000, 5000]; const s = st.find(v => v * 5 >= raw) || Math.ceil(raw / 5); return s * 5; };

// Skedul (tabel) harga dan jumlah untuk langkah pembentukan kurva
const SCHED_P = [5, 15, 25, 35, 45];
const schedule = m => SCHED_P.map(P => ({ P, qd: m.d.a + m.d.b * P, qs: m.s.a + m.s.b * P }));

function chartData(m, show, fix) {   // fix = {xmax, Pmax}: skala sumbu dikunci (dipakai saat titik E digeser)
  const { d, s, eq } = m, sc = m.scen;
  const Pmax = fix ? fix.Pmax : niceMax(Math.max(-d.a / d.b, sc ? -sc.nd.a / sc.nd.b : 0, eq.P * 1.4, (m.price || 0) * 1.15));
  const L = { d: ptsLine(d, Pmax), s: ptsLine(s, Pmax) };
  // Sumbu Q mengikuti titik potong kurva permintaan di sumbu Q (bukan ujung kurva penawaran), supaya grafik tidak terlalu lebar.
  const xs = [d.a, eq.Q * 1.5];
  if (sc) { xs.push(sc.nd.a, sc.ns.a > 0 ? sc.ns.a : 0); if (sc.eq && !sc.eq.err) xs.push(sc.eq.Q * 1.4); }
  if (m.price) xs.push(d.a + d.b * m.price, s.a + s.b * m.price);
  const xmax = fix ? fix.xmax : niceMax(Math.max(...xs));
  const ln = (label, data, color, extra = {}) => ({ label, data, borderColor: color, backgroundColor: color, showLine: true, pointRadius: 0, borderWidth: 3.5, tension: 0, ...extra });
  const on = (c, v) => (c ? v : []);
  const E = { x: eq.Q, y: eq.P };
  const hasNew = show.scen && sc && sc.eq && !sc.eq.err;
  const sch = schedule(m), g = show.guide, gr = g && sch[g.i], gd = gr ? { P: gr.P, Q: g.k === 'd' ? gr.qd : gr.qs } : null;
  const sets = [
    ln('Permintaan (Qd)', on(show.d, L.d), '#7b1e2b'),
    ln('Penawaran (Qs)', on(show.s, L.s), '#c98a12'),
    ln('Garis bantu', on(show.helper && show.d && show.s, [{ x: 0, y: E.y }, E, { x: E.x, y: 0 }]), '#8a7578', { borderWidth: 1.8, borderDash: [6, 5] }),
    { label: `Keseimbangan E (Q=${nf(eq.Q)}, P=${nf(eq.P)})`, data: on(show.eq && show.d && show.s, [E]), showLine: false, pointRadius: show.hl ? 13 : (show.drag ? 10 : 8), backgroundColor: '#3a0e19', borderColor: show.hl ? '#ffd34d' : '#fff', borderWidth: show.hl ? 5 : 2 },
    ln('Permintaan baru', on(hasNew && sc.nd.a !== d.a, sc ? ptsLine(sc.nd, Pmax) : []), '#c98a93', { borderDash: [10, 6] }),
    ln('Penawaran baru', on(hasNew && sc.ns.a !== s.a, sc ? ptsLine(sc.ns, Pmax) : []), '#e6c27a', { borderDash: [10, 6] }),
    { label: hasNew ? `E baru (Q=${nf(sc.eq.Q)}, P=${nf(sc.eq.P)})` : 'E baru', data: on(hasNew, hasNew ? [{ x: sc.eq.Q, y: sc.eq.P }] : []), showLine: false, pointRadius: 8, backgroundColor: '#2b6f5e', borderColor: '#fff', borderWidth: 2 },
    ln(`Harga uji P = ${nf(m.price || 0)}`, on(show.price && m.price, [{ x: 0, y: m.price }, { x: xmax, y: m.price }]), '#2b6f5e', { borderWidth: 1.8, borderDash: [3, 4] }),
    { label: 'Qd dan Qs pada harga uji', data: on(show.price && m.price, [{ x: d.a + d.b * m.price, y: m.price }, { x: s.a + s.b * m.price, y: m.price }].filter(p => p.x >= 0)), showLine: false, pointRadius: 5, backgroundColor: '#2b6f5e' },
    { label: 'Titik permintaan', data: sch.slice(0, show.dp || 0).filter(r => r.qd >= 0).map(r => ({ x: r.qd, y: r.P })), showLine: false, pointRadius: 8, backgroundColor: '#7b1e2b', borderColor: '#fff', borderWidth: 2 },
    { label: 'Titik penawaran', data: sch.slice(0, show.sp || 0).filter(r => r.qs >= 0).map(r => ({ x: r.qs, y: r.P })), showLine: false, pointRadius: 8, backgroundColor: '#c98a12', borderColor: '#fff', borderWidth: 2 },
    ln('Garis bantu titik', gd ? [{ x: 0, y: gd.P }, { x: gd.Q, y: gd.P }, { x: gd.Q, y: 0 }] : [], '#8a7578', { borderWidth: 1.8, borderDash: [6, 5] })
  ];
  return { sets, xmax, Pmax };
}

const plainCache = {};
function plain(id, sets, xmax, Pmax, lb, fs, sz) {
  if (!sz) plainCache[id] = [id, sets, xmax, Pmax, lb, fs];
  const cv = sz ? id : $('#' + id), dpr = sz ? 1 : (window.devicePixelRatio || 1);
  const W = sz ? sz.w : cv.parentElement.clientWidth, H = sz ? sz.h : cv.parentElement.clientHeight;
  if (!W || !H) return;
  if (!sz) { cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  if (sz) { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); }
  const act = sets.filter(s => s.data.length);
  x.font = `${fs}px sans-serif`;
  let rows = 1, cx = 0;
  const items = act.map(s => ({ s, w: x.measureText(s.label).width + 30 }));
  items.forEach(i => { if (cx + i.w > W - 20) { rows++; cx = 0; } i.r = rows - 1; i.x = cx; cx += i.w + 8; });
  const lh = fs + 10, L = 56, R = 20, T = 20, B = 52 + rows * lh;
  const px = v => L + v / xmax * (W - L - R), py = v => H - B - v / Pmax * (H - B - T);
  x.strokeStyle = '#efe6e6'; x.fillStyle = '#3a0e19'; x.lineWidth = 1; x.textAlign = 'center';
  for (let i = 0; i <= 5; i++) {
    const gx = xmax * i / 5, gy = Pmax * i / 5;
    x.beginPath(); x.moveTo(px(gx), T); x.lineTo(px(gx), H - B); x.moveTo(L, py(gy)); x.lineTo(W - R, py(gy)); x.stroke();
    x.fillText(nf(gx), px(gx), H - B + fs + 4);
    x.textAlign = 'right'; x.fillText(nf(gy), L - 6, py(gy) + 4); x.textAlign = 'center';
  }
  x.strokeStyle = '#3a0e19'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(L, T); x.lineTo(L, H - B); x.lineTo(W - R, H - B); x.stroke();
  x.font = `700 ${fs + 1}px sans-serif`;
  x.fillText(lb.x || 'Jumlah barang (Q)', L + (W - L - R) / 2, H - B + fs * 2 + 10);
  x.save(); x.translate(14, T + (H - B - T) / 2); x.rotate(-Math.PI / 2); x.fillText(lb.y || 'Harga (P)', 0, 0); x.restore();
  x.font = `${fs}px sans-serif`;
  x.save(); x.beginPath(); x.rect(L - 1, T - 1, W - L - R + 2, H - B - T + 2); x.clip();
  act.forEach(s => {
    const c = s.showLine ? (s.borderColor || s.backgroundColor) : s.backgroundColor;
    if (s.showLine) {
      x.strokeStyle = c; x.lineWidth = s.borderWidth || 3; x.setLineDash(s.borderDash || []); x.beginPath();
      s.data.forEach((p, i) => (i ? x.lineTo(px(p.x), py(p.y)) : x.moveTo(px(p.x), py(p.y)))); x.stroke(); x.setLineDash([]);
    } else {
      s.data.forEach(p => { x.beginPath(); x.arc(px(p.x), py(p.y), s.pointRadius || 6, 0, 7); x.fillStyle = s.backgroundColor; x.fill(); x.strokeStyle = s.borderColor || '#fff'; x.lineWidth = s.borderWidth || 2; x.stroke(); });
    }
  });
  x.restore();
  x.textAlign = 'left'; x.fillStyle = '#3a0e19';
  if (lb.note) { x.font = `600 ${fs + 1}px sans-serif`; x.fillText(lb.note, L + 12, T + fs + 4); x.font = `${fs}px sans-serif`; }
  items.forEach(i => {
    const ly = H - rows * lh + i.r * lh + fs * 0.5, lx = 14 + i.x, c = i.s.showLine ? (i.s.borderColor || i.s.backgroundColor) : i.s.backgroundColor;
    x.fillStyle = c; x.strokeStyle = c; x.lineWidth = 3;
    if (i.s.showLine) { x.setLineDash(i.s.borderDash ? [4, 3] : []); x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + 18, ly); x.stroke(); x.setLineDash([]); }
    else { x.beginPath(); x.arc(lx + 9, ly, 5, 0, 7); x.fill(); }
    x.fillStyle = '#3a0e19'; x.fillText(i.s.label, lx + 24, ly + 4);
  });
}
window.addEventListener('resize', () => Object.values(plainCache).forEach(a => plain(...a)));

function draw(key, canvasId, m, show, fs) {
  const { sets, xmax, Pmax } = m.custom || chartData(m, show, m.fix), lb = m.lbl || {};
  const cv = $('#' + canvasId);
  if (!cv) return;
  const box = cv.parentElement;
  if (!box.clientWidth || !box.clientHeight) { requestAnimationFrame(() => draw(key, canvasId, m, show, fs)); return; }
  if (typeof Chart === 'undefined') return plain(canvasId, sets, xmax, Pmax, lb, fs);
  try {
    cv.style.width = ''; cv.style.height = '';
    let c = charts[key];
    if (c && (c.canvas !== cv || !c.width || !c.height)) { c.destroy(); c = charts[key] = null; }
    const axis = (text, max) => ({ type: 'linear', min: 0, max, title: { display: true, text, font: { size: fs + 1, weight: '700' }, color: '#3a0e19' }, ticks: { font: { size: fs } }, grid: { color: 'rgba(58,14,25,.1)' } });
    const sx = axis(lb.x || 'Jumlah barang (Q)', xmax), sy = axis(lb.y || 'Harga (P)', Pmax);
    if (c) {
      c.data.datasets = sets; c.options.scales.x = sx; c.options.scales.y = sy;
    } else {
      c = charts[key] = new Chart(cv, {
        type: 'scatter', data: { datasets: sets }, plugins: [notePlugin],
        options: {
          responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
          scales: { x: sx, y: sy },
          plugins: { legend: { position: 'bottom', labels: { font: { size: fs }, usePointStyle: true, boxWidth: 10, filter: (i, cd) => cd.datasets[i.datasetIndex].data.length > 0 } } }
        }
      });
    }
    c.$note = lb.note || '';
    c.update(m.fix ? 'none' : undefined);   // tanpa animasi saat titik E sedang digeser
  } catch (err) {
    if (charts[key]) { try { charts[key].destroy(); } catch (e) {} charts[key] = null; }
    plain(canvasId, sets, xmax, Pmax, lb, fs);
  }
}

/* ===== AUTH GUARD & SINKRONISASI HALAMAN ===== */
let pendingRender = false, pollTimer = null, pageRenderFn = null;

function redirectToLogin() {
  window.location.href = '../index.html';
}

function softRefresh() {
  if ($('#dlg') && $('#dlg').open) pendingRender = true;
  else if (pageRenderFn) pageRenderFn();
}

async function syncNow() {
  if (document.hidden || DBX.pending > 0) return;
  try { if (await DBX.loadAll()) softRefresh(); } catch (e) {}
}

async function initProtectedPage(onReady) {
  pageRenderFn = onReady;
  document.body.classList.add('auth-checking');
  const ok = await DBX.hasAccess();
  if (!ok) {
    redirectToLogin();
    return;
  }
  try {
    await DBX.loadAll();
  } catch (e) {
    alert('Data gagal dimuat: ' + (e.message || e));
  }
  document.body.classList.remove('auth-checking');
  if (onReady) onReady();

  DBX.hooks.error = msg => { SAVE_FAILED = true; if (window.evToast) window.evToast('Gagal menyimpan', 'bad'); alert(msg); };
  DBX.hooks.lock = redirectToLogin;
  DBX.hooks.refresh = softRefresh;

  const dlg = $('#dlg');
  if (dlg) {
    dlg.addEventListener('close', () => {
      if (pendingRender) { pendingRender = false; softRefresh(); }
    });
  }
  const vClose = $('#vClose');
  if (vClose) {
    vClose.onclick = () => { $('#viewer').hidden = true; $('#vFrame').src = 'about:blank'; };
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act="close"]');
    if (t && $('#dlg')) $('#dlg').close();
  });

  document.addEventListener('visibilitychange', syncNow);
  DBX.subscribe(syncNow);
  clearInterval(pollTimer);
  pollTimer = setInterval(syncNow, 20000);
}
