'use strict';
renderNavbar('teaching');

const HIST = [];
let curPage = 'teach';

function go(page, back) {
  if (!back && page !== curPage) HIST.push(curPage);
  curPage = page;
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'p-' + page));
  if ($('#back')) $('#back').hidden = page === 'teach';
  if ($('#sidebar')) $('#sidebar').classList.remove('open');
  if (page === 'siswa') stuRender();
  window.scrollTo(0, 0);
  requestAnimationFrame(() => Object.values(charts).forEach(c => c && c.resize()));
}

/* ===== PPT INTERAKTIF ===== */
// Alur presentasi bawaan: langkah membentuk kurva permintaan dan penawaran.
// Model tetap Qd = 120 - 2P dan Qs = 20 + 2P (harga dalam Rp ribu, jumlah dalam unit).
// Kolom opsional tiap tahap:
//   s    : yang tampil di grafik (d, s = kurva; dp, sp = jumlah titik; guide = garis bantu satu titik; helper, eq, hl = keseimbangan)
//   tbl  : tabel di samping grafik { cols: 'd' | 'ds', hi: nomor baris yang disorot (0 = baris pertama) }
//   price: harga uji untuk tahap surplus/kekurangan
const SLIDES_DEFAULT = [
  { t: 'Langkah Membentuk Kurva Permintaan dan Penawaran', x: 'Dari data harga dan jumlah menjadi dua kurva, lalu titik keseimbangan pasar.\n\nAlurnya: tentukan syarat, buat tabel, gambar sumbu, plot titik, hubungkan menjadi kurva, cari titik potong, lalu uji hasilnya.\n\nGunakan tombol atau panah keyboard untuk melanjutkan.' },
  { t: 'Langkah 1: Tentukan barang dan syaratnya', x: 'Pilih satu barang, misalnya beras 1 kg. Harga dalam Rp ribu, jumlah dalam unit.\n\nPakai anggapan ceteris paribus: hanya harga yang berubah, sedangkan pendapatan, selera, jumlah konsumen, dan biaya produksi dianggap tetap.\n\nTanpa syarat ini, kita tidak tahu penyebab perubahan jumlah.' },
  { t: 'Langkah 2: Susun tabel permintaan', x: 'Catat jumlah yang diminta konsumen pada tiap harga. Harga naik, jumlah diminta turun. Inilah hukum permintaan.', s: {}, tbl: { cols: 'd' } },
  { t: 'Langkah 3: Siapkan sumbu grafik', x: 'Sumbu mendatar untuk jumlah (Q), sumbu tegak untuk harga (P). Skala dibuat rata supaya titik mudah dibaca.', s: {}, tbl: { cols: 'd' } },
  { t: 'Langkah 4: Plot titik permintaan', x: 'Setiap baris tabel menjadi satu titik (Q, P). Contoh: P = 5 dan Qd = 110, tarik ke kanan sampai 110 dan ke atas sampai 5.', s: { dp: 5, guide: { k: 'd', i: 0 } }, tbl: { cols: 'd', hi: 0 } },
  { t: 'Langkah 5: Hubungkan menjadi kurva permintaan', x: 'Tarik garis lurus melalui semua titik. Kurva miring ke bawah dari kiri atas ke kanan bawah, sesuai hukum permintaan. Persamaannya Qd = 120 - 2P.', s: { d: 1, dp: 5 }, tbl: { cols: 'd' } },
  { t: 'Langkah 6: Susun tabel penawaran', x: 'Catat jumlah yang ditawarkan produsen pada harga yang sama. Harga naik, jumlah ditawarkan naik. Inilah hukum penawaran.', s: { d: 1 }, tbl: { cols: 'ds' } },
  { t: 'Langkah 7: Plot titik penawaran', x: 'Caranya sama dengan permintaan, memakai kolom Qs. Contoh: P = 5 dan Qs = 30. Pakai sumbu dan skala yang sama agar bisa digabung.', s: { d: 1, sp: 5, guide: { k: 's', i: 0 } }, tbl: { cols: 'ds', hi: 0 } },
  { t: 'Langkah 8: Hubungkan menjadi kurva penawaran', x: 'Tarik garis melalui titik penawaran. Kurva miring ke atas dari kiri bawah ke kanan atas, sesuai hukum penawaran. Persamaannya Qs = 20 + 2P.', s: { d: 1, s: 1, sp: 5 }, tbl: { cols: 'ds' } },
  { t: 'Langkah 9: Cari titik keseimbangan', x: 'Titik potong kedua kurva adalah keseimbangan E. Pada tabel, Qd dan Qs sama-sama 70 saat harga 25. Itulah harga dan jumlah keseimbangan.', s: { d: 1, s: 1, helper: 1, eq: 1, hl: 1 }, tbl: { cols: 'ds', hi: 2 } },
  { t: 'Langkah 10: Cek dengan hitungan', x: 'Syarat keseimbangan Qd = Qs, jadi 120 - 2P = 20 + 2P. Maka 100 = 4P dan P = 25.\nSubstitusi ke Qd: Q = 120 - 2(25) = 70. Hasilnya cocok dengan grafik: E (70, 25).', s: { d: 1, s: 1, helper: 1, eq: 1 } },
  { t: 'Langkah 11: Uji harga di luar keseimbangan', x: 'Pada P = 35 (di atas E): Qd = 50 dan Qs = 90, terjadi kelebihan penawaran 40 unit, sehingga harga cenderung turun.\nPada harga di bawah E terjadi kekurangan penawaran, sehingga harga cenderung naik.', s: { d: 1, s: 1, eq: 1, price: 1 }, price: 35, tbl: { cols: 'ds', hi: 3 } },
  { t: 'Rangkuman', x: 'Tabel menjadi titik, titik menjadi kurva, dan perpotongan kurva menjadi keseimbangan.\n\nPerubahan harga barang itu sendiri menggerakkan titik sepanjang kurva. Perubahan faktor lain, seperti pendapatan atau biaya produksi, menggeser seluruh kurva.' }
];
const SL = { i: 0, deck: SLIDES_DEFAULT, name: 'Langkah Kurva Permintaan dan Penawaran' };

// Tabel skedul di samping grafik. cols: 'd' (P, Qd) atau 'ds' (P, Qd, Qs). hi: baris yang disorot.
function slideTable(tbl, m) {
  const ds = tbl.cols === 'ds';
  const rows = schedule(m).map((r, i) => `<tr${i === tbl.hi ? ' class="hi"' : ''}><td>${nf(r.P)}</td><td>${nf(r.qd)}</td>${ds ? `<td>${nf(r.qs)}</td>` : ''}</tr>`).join('');
  return `<table class="sched"><caption>${ds ? 'Skedul permintaan dan penawaran' : 'Skedul permintaan'}</caption><thead><tr><th>Harga (P)</th><th>Qd</th>${ds ? '<th>Qs</th>' : ''}</tr></thead><tbody>${rows}</tbody></table>`;
}

function slideRender() {
  const st = SL.deck[SL.i], last = SL.i === SL.deck.length - 1;
  $('#sNo').textContent = `Slide ${SL.i + 1} dari ${SL.deck.length}`;
  const prog = $('#sProg'); if (prog) prog.style.width = ((SL.i + 1) / SL.deck.length * 100) + '%';
  const sl = $('#slides'); sl.classList.remove('swap'); void sl.offsetWidth; sl.classList.add('swap');
  $('#sTitle').textContent = st.t;
  $('#sText').textContent = st.s ? st.x : '';
  $('#sPrev').disabled = SL.i === 0;
  $('#sNext').disabled = last;
  const stage = $('#sStage'); stage.classList.toggle('text', !st.s);
  const m = buildModel('120 - 2P', '20 + 2P', st.price || 0, st.sc || 'none');
  const tb = $('#sTbl');
  stage.classList.toggle('split', !!(st.s && st.tbl));
  tb.hidden = !(st.s && st.tbl);
  tb.innerHTML = st.s && st.tbl ? slideTable(st.tbl, m) : '';
  $('#sStage .chart-box').style.display = st.s ? '' : 'none';
  let ph = $('#sPh'); if (!ph) { ph = document.createElement('div'); ph.id = 'sPh'; stage.appendChild(ph); }
  ph.textContent = st.s ? '' : st.x;
  ph.style.display = st.s ? 'none' : '';
  ph.style.fontSize = st.x.length > 260 ? '1.3rem' : st.x.length > 140 ? '1.6rem' : '2rem';
  if (st.s) draw('slide', 'sChart', m, st.s, 17);
}

function slideOpen(deck, name) {
  SL.deck = deck || SLIDES_DEFAULT; SL.name = name || 'Presentasi'; SL.i = 0;
  $('#slides').hidden = false; slideRender();
  if ($('#slides').requestFullscreen) $('#slides').requestFullscreen().catch(() => {});
}
function slideClose() { $('#slides').hidden = true; if (document.fullscreenElement) document.exitFullscreen(); }
const slideGo = d => { SL.i = Math.min(SL.deck.length - 1, Math.max(0, SL.i + d)); slideRender(); };

function loadPptx(ok, fail) {
  if (window.PptxGenJS) return ok();
  const sc = document.createElement('script');
  sc.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
  sc.onload = ok; sc.onerror = fail; document.head.appendChild(sc);
}

function exportPptx(deck, name) {
  loadPptx(() => {
    const p = new PptxGenJS(); p.layout = 'LAYOUT_WIDE';
    deck.forEach(st => {
      const s = p.addSlide(); s.background = { color: 'FAF7F6' };
      s.addText(st.t, { x: 0.6, y: 0.4, w: 12, h: 0.9, fontSize: 30, bold: true, color: '3A0E19' });
      if (st.s) {
        const cv = document.createElement('canvas'), m = buildModel('120 - 2P', '20 + 2P', st.price || 0, st.sc || 'none'), cd = chartData(m, st.s), tb = st.tbl;
        plain(cv, cd.sets, cd.xmax, cd.Pmax, {}, 15, { w: tb ? 800 : 1000, h: 520 });
        s.addImage({ data: cv.toDataURL('image/png'), x: tb ? 4.7 : 1.65, y: 1.4, w: tb ? 8 : 10, h: 5.2 });
        if (tb) {
          const ds = tb.cols === 'ds', cell = (t, o = {}) => ({ text: String(t), options: { align: 'center', fontSize: 13, ...o } });
          const rows = [[cell('Harga (P)', { bold: true, fill: { color: '3A0E19' }, color: 'FFFFFF' }), cell('Qd', { bold: true, fill: { color: '3A0E19' }, color: 'FFFFFF' })].concat(ds ? [cell('Qs', { bold: true, fill: { color: '3A0E19' }, color: 'FFFFFF' })] : [])]
            .concat(schedule(m).map((r, i) => [r.P, r.qd].concat(ds ? [r.qs] : []).map(v => cell(nf(v), i === tb.hi ? { bold: true, fill: { color: 'FBF1D9' } } : {}))));
          s.addTable(rows, { x: 0.6, y: 1.6, w: ds ? 3.8 : 3.2, border: { type: 'solid', pt: 0.5, color: 'D9CFCF' }, rowH: 0.45 });
        }
        s.addText(st.x, { x: 0.6, y: 6.6, w: 12.1, h: 0.8, fontSize: 12, color: '66575A', valign: 'top', fit: 'shrink' });
      } else {
        s.addText(st.x, { x: 0.8, y: 1.7, w: 11.5, h: 4.8, fontSize: st.x.length > 300 ? 18 : st.x.length > 200 ? 20 : st.x.length > 120 ? 24 : 28, color: '221416', valign: 'top', fit: 'shrink' });
      }
    });
    p.writeFile({ fileName: (String(name).replace(/[^\w\- ]+/g, '').trim() || 'EconView') + '.pptx' });
  }, () => alert('Unduhan .pptx butuh koneksi internet untuk memuat pustaka PptxGenJS.'));
}

function renderPpt() {
  const L = LS.get('ev_ppt', []);
  $('#pptList').innerHTML = L.map(x => `<div class="row-card"><div><b>${esc(x.t)}</b><small>${esc(x.name)}</small></div><div class="row"><button class="btn primary" data-act="view-ppt" data-id="${x.id}">${/\.pdf$/i.test(x.name) ? 'Buka' : 'Unduh'}</button><button class="btn" data-act="del-ppt" data-id="${x.id}">Hapus</button></div></div>`).join('') || '<p class="empty">Belum ada presentasi yang diunggah.</p>';
}

function addFile(key, title, exts) {
  openForm(title, [
    { k: 't', l: 'Judul', req: 1 },
    { k: 'd', l: 'Deskripsi singkat' },
    { k: 'f', l: 'Berkas (' + exts.join(', ').toUpperCase() + ', maks. ' + MAXFILE_MB + ' MB)', type: 'file', acc: exts.map(e => '.' + e).join(',') }
  ], {}, (o, ok, fail) => {
    const f = o.f, bad = checkFile(f, exts);
    if (bad) return fail(bad);
    const btn = $('#frm button.primary'); btn.disabled = true; btn.textContent = 'Mengunggah...';
    DBX.uploadFile(key, f)
      .then(path => { const L = LS.get(key, []); L.push({ id: uid(), t: o.t, d: o.d || '', name: f.name, file_path: path }); LS.set(key, L); ok(); })
      .catch(e => { btn.disabled = false; btn.textContent = 'Simpan'; fail('Gagal mengunggah: ' + (e.message || e)); });
  }, renderPpt);
}

/* ===== SIMULASI KURVA UNTUK SISWA ===== */
const STU = { reveal: false, fix: null };
const STU_IDS = ['sA', 'sB', 'sC', 'sD'];

function stuModel() {
  const m = buildModel(`${$('#sA').value}-${$('#sB').value}P`, `${$('#sC').value}+${$('#sD').value}P`, 0, 'none');
  if (!m.err) { m.lbl = { x: 'Jumlah barang (Q)', y: 'Harga (P)', note: '' }; if (STU.fix) m.fix = STU.fix; }   // fix = skala dikunci saat kurva ditarik
  return m;
}

function stuRender() {
  ['A', 'B', 'C', 'D'].forEach(k => { $('#so' + k).textContent = nf($('#s' + k).value); });
  const m = stuModel(), err = $('#stErr');
  err.hidden = true;
  if (m.err) { err.textContent = m.err; err.hidden = false; return; }
  const r = STU.reveal;
  draw('stu', 'stChart', m, { d: $('#scD').checked, s: $('#scS').checked, helper: r, eq: r, price: 0, scen: 0 }, 12);
  $('#stChips').innerHTML = r
    ? `<div class="chip"><small>Harga keseimbangan (P)</small><b>${nf(m.eq.P)}</b></div><div class="chip"><small>Jumlah keseimbangan (Q)</small><b>${nf(m.eq.Q)}</b></div><div class="chip"><small>Koordinat E (Q, P)</small><b>(${nf(m.eq.Q)}, ${nf(m.eq.P)})</b></div>`
    : '<div class="chip"><small>Titik keseimbangan</small><b>? (tebak dulu)</b></div>';
}

// Tulis umpan balik tebakan; state: 'ok' | 'bad' | '' (netral)
function stuFeed(msg, state) {
  const f = $('#stFeed');
  f.textContent = msg;
  f.className = 'feedback' + (state ? ' ' + state : '');
}

function stuCheck() {
  const m = stuModel(), num = v => parseFloat(String(v).replace(',', '.'));
  if (m.err) { stuFeed(m.err, 'bad'); return; }
  const p = num($('#gP').value), q = num($('#gQ').value);
  if (isNaN(p) || isNaN(q)) { stuFeed('Isi harga (P) dan jumlah (Q) dulu.', 'bad'); return; }
  const ok = Math.abs(p - m.eq.P) < 0.5 && Math.abs(q - m.eq.Q) < 1;
  stuFeed(ok ? 'Tepat! Titik keseimbangan ditampilkan di grafik.' : 'Belum tepat. Lihat di mana kedua kurva bertemu, lalu coba lagi.', ok ? 'ok' : 'bad');
  if (ok) { STU.reveal = true; stuRender(); }
}

function stuReset() {
  Object.entries({ sA: 120, sB: 2, sC: 20, sD: 2, gP: '', gQ: '' }).forEach(([k, v]) => { $('#' + k).value = v; });
  STU.reveal = false; stuFeed('', ''); stuRender();
}


/* ===== GESER KURVA LANGSUNG DI GRAFIK (tanpa slider) =====
   Tarik garis permintaan atau penawaran pada grafik: kurva bergeser sejajar (kemiringan tetap),
   dan slider "Geser kurva" ikut berubah otomatis. Kemiringan tetap diatur lewat slider. */
(function initDragCurve() {
  const cv = $('#stChart');
  if (!cv) return;
  let drag = null, last = null, raf = 0;
  const chart = () => charts.stu;
  const ready = () => chart() && chart().scales && chart().scales.x && chart().scales.y;
  const val = id => +$('#' + id).value;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const data = p => ({ Q: chart().scales.x.getValueForPixel(p.x), P: chart().scales.y.getValueForPixel(p.y) });

  // Jarak (piksel) dari pointer ke garis kurva k ('d' = permintaan, 's' = penawaran)
  function dist(p, k) {
    const X = chart().scales.x, Y = chart().scales.y, Pm = Y.max;
    const f = P => k === 'd' ? val('sA') - val('sB') * P : val('sC') + val('sD') * P;
    const a = { x: X.getPixelForValue(f(0)), y: Y.getPixelForValue(0) }, b = { x: X.getPixelForValue(f(Pm)), y: Y.getPixelForValue(Pm) };
    const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  function hit(p, e) {
    if (!ready() || stuModel().err) return null;
    const lim = e.pointerType === 'touch' ? 28 : 14, c = [];
    if ($('#scD').checked) c.push(['d', dist(p, 'd')]);
    if ($('#scS').checked) c.push(['s', dist(p, 's')]);
    c.sort((x, y) => x[1] - y[1]);
    return c.length && c[0][1] <= lim ? c[0][0] : null;
  }
  const clamp = (id, v) => { const el = $('#' + id); return Math.round(Math.min(+el.max, Math.max(+el.min, v))); };

  function apply() {
    raf = 0;
    if (!drag || !last) return;
    const d = data(last), dQ = d.Q - drag.q0, dP = d.P - drag.p0;
    if (drag.k === 'd') $('#sA').value = clamp('sA', drag.v0 + dQ + val('sB') * dP);   // Qd = A - B.P tetap melewati titik yang dipegang
    else $('#sC').value = clamp('sC', drag.v0 + dQ - val('sD') * dP);                  // Qs = C + D.P
    stuRender();
  }
  function stop() {
    if (!drag) return;
    drag = null; STU.fix = null; cv.style.cursor = '';
    stuRender();   // skala sumbu menyesuaikan kembali
  }

  cv.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const p = pos(e), k = hit(p, e);
    if (!k) return;
    const d = data(p);
    drag = { k, q0: d.Q, p0: d.P, v0: val(k === 'd' ? 'sA' : 'sC') };
    STU.fix = { xmax: chart().scales.x.max, Pmax: chart().scales.y.max };   // kunci skala supaya kurva tidak "lari" saat digeser
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    cv.style.cursor = 'grabbing';
    e.preventDefault();
  });
  cv.addEventListener('pointermove', e => {
    const p = pos(e);
    if (drag) { last = p; if (!raf) raf = requestAnimationFrame(apply); }
    else cv.style.cursor = hit(p, e) ? 'grab' : '';
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => cv.addEventListener(t, stop));
  cv.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });   // cegah halaman ikut tergulir di HP
})();

/* ===== EVENT & INISIALISASI ===== */
const del = (key, L, id) => { if (confirm('Hapus item ini?')) { LS.set(key, L.filter(x => x.id !== id)); renderPpt(); } };

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.go) return go(t.dataset.go);
  const id = t.dataset.id;
  switch (t.dataset.act) {
    case 'start-ppt': slideOpen(); break;
    case 'add-ppt': addFile('ev_ppt', 'Upload presentasi', ['pdf', 'ppt', 'pptx']); break;
    case 'view-ppt': viewFile(find(LS.get('ev_ppt', []), id)); break;
    case 'del-ppt': del('ev_ppt', LS.get('ev_ppt', []), id); break;
  }
});

if ($('#back')) $('#back').onclick = () => go(HIST.pop() || 'teach', true);
STU_IDS.concat(['scD', 'scS']).forEach(i => $('#' + i).addEventListener('input', stuRender));
$('#stCheck').onclick = stuCheck;
$('#stReset').onclick = stuReset;
$('#stReveal').onclick = () => { STU.reveal = true; stuRender(); };

$('#sPrev').onclick = () => slideGo(-1);
$('#sNext').onclick = () => slideGo(1);
$('#sExit').onclick = slideClose;
$('#sDl').onclick = () => exportPptx(SL.deck, SL.name);
$('#sFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else $('#slides').requestFullscreen?.(); };
document.addEventListener('keydown', e => {
  if ($('#slides').hidden) return;
  if (e.key === 'ArrowRight') slideGo(1); else if (e.key === 'ArrowLeft') slideGo(-1); else if (e.key === 'Escape') slideClose();
});

initProtectedPage(() => {
  renderPpt();
});