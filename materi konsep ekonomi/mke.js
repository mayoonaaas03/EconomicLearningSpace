'use strict';
renderNavbar('materi');

const MODUL_SEED = {
  t: 'Contoh Modul Ajar: Permintaan dan Penawaran',
  d: 'Contoh ringkas perangkat ajar kelas 10.',
  body: '<h4>Tujuan pembelajaran</h4><p>Siswa mampu menjelaskan hukum permintaan dan penawaran serta menentukan keseimbangan pasar dari data atau persamaan sederhana.</p><h4>Alur kegiatan</h4><ul><li>Pemantik: mengapa harga cabai berubah-ubah</li><li>Eksplorasi kurva lewat simulasi EconView</li><li>Latihan menghitung keseimbangan pasar</li><li>Refleksi dan kuis singkat</li></ul><p class="muted">Isi bagian Capaian Pembelajaran sesuai kurikulum yang dipakai sekolah.</p>'
};

const HIST = [];
let curPage = 'materi';

function go(page, back) {
  if (!back && page !== curPage) HIST.push(curPage);
  curPage = page;
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'p-' + page));
  if ($('#back')) $('#back').hidden = page === 'materi';
  if ($('#sidebar')) $('#sidebar').classList.remove('open');
  if (page === 'sim') setMode(SIM.mode);
  window.scrollTo(0, 0);
  requestAnimationFrame(() => Object.values(charts).forEach(c => c && c.resize()));
}

/* ===== SIMULATOR GURU ===== */
const SIM = { mode: 'manual' };
const SIM_IDS = ['rA', 'rB', 'rC', 'rD', 'inQd', 'inQs', 'inP', 'inSc', 'lbX', 'lbY', 'note'];

function simModel() {
  const sc = $('#inSc').value;
  const m = SIM.mode === 'manual'
    ? buildModel(`${$('#rA').value}-${$('#rB').value}P`, `${$('#rC').value}+${$('#rD').value}P`, 0, sc)
    : buildModel($('#inQd').value, $('#inQs').value, $('#inP').value, sc);
  if (!m.err && SIM.fix) m.fix = SIM.fix;
  if (!m.err) m.lbl = { x: $('#lbX').value, y: $('#lbY').value, note: $('#note').value };
  return m;
}

function renderSim() {
  ['A', 'B', 'C', 'D'].forEach(k => { $('#o' + k).textContent = nf($('#r' + k).value); });
  const m = simModel(), err = $('#err');
  err.hidden = true;
  if (m.err) { err.textContent = m.err; err.hidden = false; $('#explain').innerHTML = `<p class="err">${m.err}</p>`; return; }
  const show = { d: $('#cD').checked, s: $('#cS').checked, helper: $('#cH').checked, eq: $('#cE').checked, price: 1, scen: 1, drag: SIM.mode === 'manual' };
  draw('sim', 'chart', m, show, 12);
  SIM.last = m;
  renderChips(m);
  $('#stepsCard').hidden = SIM.mode !== 'eq';
  if (SIM.mode === 'eq') renderSteps(m);
  renderExplain(m);
  const o = {}; SIM_IDS.forEach(i => { o[i] = $('#' + i).value; }); o.mode = SIM.mode;
  try { sessionStorage.setItem('ev_sim', JSON.stringify(o)); } catch (e) {}
}

function setMode(mode) {
  SIM.mode = mode;
  $$('.tab').forEach(t => {
    const on = t.dataset.mode === mode;
    t.classList.toggle('on', on);
    t.setAttribute('aria-selected', String(on));
  });
  $('#mManual').hidden = mode !== 'manual';
  $('#mEq').hidden = mode !== 'eq';
  renderSim();
}

function renderChips(m) {
  const { d, s, eq } = m;
  let h = `<div class="chip"><small>Harga keseimbangan (P)</small><b>${nf(eq.P)}</b></div><div class="chip"><small>Jumlah keseimbangan (Q)</small><b>${nf(eq.Q)}</b></div><div class="chip"><small>Koordinat E (Q, P)</small><b>(${nf(eq.Q)}, ${nf(eq.P)})</b></div>`;
  if (m.price) {
    const qd = Math.max(0, d.a + d.b * m.price), qs = Math.max(0, s.a + s.b * m.price), g = qs - qd;
    h += `<div class="chip"><small>Pada P = ${nf(m.price)}</small><b>Qd ${nf(qd)} | Qs ${nf(qs)}</b></div><div class="chip ${g === 0 ? 'ok' : 'bad'}"><small>Kondisi pasar</small><b>${g === 0 ? 'Seimbang' : g > 0 ? 'Kelebihan penawaran ' + nf(g) : 'Kekurangan penawaran ' + nf(-g)}</b></div>`;
  }
  $('#chips').innerHTML = h;
}

function renderSteps(m) {
  const { d, s, eq } = m, dif = d.a - s.a, sl = s.b - d.b;
  const st = [
    ['Samakan fungsi permintaan dan penawaran', `Qd = Qs<br>${fnStr(d)} = ${fnStr(s)}`],
    ['Cari harga keseimbangan', `${nf(d.a)} - ${par(s.a)} = ${nf(s.b)}P - ${par(d.b)}P<br>${nf(dif)} = ${nf(sl)}P<br>P = ${nf(dif)} / ${nf(sl)}<br><b>P = ${nf(eq.P)}</b>`],
    ['Cari jumlah keseimbangan', `Substitusikan P = ${nf(eq.P)} ke fungsi permintaan:<br>Q = ${nf(d.a)} + ${par(d.b)}(${nf(eq.P)})<br><b>Q = ${nf(eq.Q)}</b>`],
    ['Hasil', `Harga keseimbangan = <b>${nf(eq.P)}</b><br>Jumlah keseimbangan = <b>${nf(eq.Q)}</b>`]
  ];
  if (m.price) {
    const qd = d.a + d.b * m.price, qs = s.a + s.b * m.price;
    st.push([`Uji pada harga P = ${nf(m.price)}`, `Qd = ${nf(qd)}<br>Qs = ${nf(qs)}<br>Selisih Qs - Qd = <b>${nf(qs - qd)}</b>`]);
  }
  const sc = m.scen;
  if (sc && sc.eq && !sc.eq.err) {
    const S = SC[m.sc], o = S.curve === 'd' ? sc.nd : sc.ns;
    st.push([`Setelah skenario: ${S.title}`, `${S.curve === 'd' ? 'Qd' : 'Qs'} baru = ${fnStr(o)}<br>P baru = <b>${nf(sc.eq.P)}</b><br>Q baru = <b>${nf(sc.eq.Q)}</b>`]);
  }
  $('#steps').innerHTML = st.map(([t, b]) => `<li><b>${t}</b><div class="eq">${b}</div></li>`).join('');
}

function renderExplain(m) {
  const S = SC[m.sc], box = $('#explain');
  if (!S) {
    box.innerHTML = '<h3>Pilih skenario What If</h3><p>Penjelasan konsep dan perubahan titik keseimbangan akan muncul di sini.</p>';
    return;
  }
  let out;
  if (S.type === 'move') out = m.price ? `Pada harga uji ${nf(m.price)}, Qd = ${nf(Math.max(0, m.d.a + m.d.b * m.price))} dan Qs = ${nf(Math.max(0, m.s.a + m.s.b * m.price))}. Kurva tetap pada posisinya.` : 'Gunakan Mode 2 dan isi harga uji untuk melihat pergerakan sepanjang kurva.';
  else if (m.scen.eq.err) out = m.scen.eq.err;
  else {
    const a = m.eq, b = m.scen.eq;
    out = `Titik keseimbangan berpindah dari (Q=${nf(a.Q)}, P=${nf(a.P)}) ke (Q=${nf(b.Q)}, P=${nf(b.P)}). Harga ${b.P > a.P ? 'naik' : 'turun'} dan jumlah ${b.Q > a.Q ? 'naik' : 'turun'}.`;
  }
  box.innerHTML = `<span class="badge ${S.type}">${S.type === 'shift' ? 'Pergeseran kurva' : 'Pergerakan sepanjang kurva'}</span><h3>${S.title}</h3><p>${S.text}</p><p><b>${out}</b></p>`;
}

function resetSim() {
  const d = { rA: 120, rB: 2, rC: 20, rD: 2, inQd: '120 - 2P', inQs: '20 + 2P', inP: 30, inSc: 'none', lbX: 'Jumlah barang (Q)', lbY: 'Harga (P)', note: '' };
  Object.entries(d).forEach(([k, v]) => { $('#' + k).value = v; });
  ['cD', 'cS', 'cH', 'cE'].forEach(i => { $('#' + i).checked = true; });
  renderSim();
}

function restoreSim() {
  try {
    const o = JSON.parse(sessionStorage.getItem('ev_sim'));
    if (o) {
      SIM_IDS.forEach(i => { if (o[i] !== undefined) $('#' + i).value = o[i]; });
      SIM.mode = o.mode || 'manual';
    }
  } catch (e) {}
}

/* ===== MODUL & ISI MATERI ===== */
function renderModul() {
  const L = LS.get('ev_modul', []);
  $('#modulList').innerHTML = `<div class="row-card"><div><b>${MODUL_SEED.t}</b><small>${MODUL_SEED.d}</small></div><div class="row"><span class="tag">Contoh</span><button class="btn primary" data-act="view-seed">Lihat</button></div></div>` +
    L.map(x => `<div class="row-card"><div><b>${esc(x.t)}</b><small>${esc(x.d)} (${esc(x.name)})</small></div><div class="row"><button class="btn primary" data-act="view-modul" data-id="${x.id}">${/\.pdf$/i.test(x.name) ? 'Lihat' : 'Unduh'}</button><button class="btn" data-act="del-modul" data-id="${x.id}">Hapus</button></div></div>`).join('');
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
  }, renderPage);
}

// Potong teks mentah dulu, baru di-escape (agar entitas HTML tidak terpotong)
function short(s, n) {
  s = String(s || '');
  return esc(s.slice(0, n)) + (s.length > n ? '...' : '');
}

function renderIsi() {
  const g = {};
  matList().forEach(x => { (g[x.bab || 'Lainnya'] = g[x.bab || 'Lainnya'] || []).push(x); });
  $('#isiList').innerHTML = Object.entries(g).map(([b, a]) => `<h3 class="grp">${esc(b)}</h3><div class="stack">${a.map(x => `<div class="row-card"><div><b>${esc(x.t)}</b><small>${short(x.d, 110)}</small></div><div class="row"><button class="btn primary" data-act="open-m" data-id="${x.id}">Buka</button><button class="btn" data-act="ppt-m" data-id="${x.id}">Buat PPT</button><button class="btn" data-act="edit-m" data-id="${x.id}">Edit</button><button class="btn" data-act="del-m" data-id="${x.id}">Hapus</button></div></div>`).join('')}</div>`).join('') || '<p class="empty">Belum ada materi. Klik Tambah Materi.</p>';
}

function showMateri(id) {
  const x = matList().find(m => m.id === id);
  if (!x) return;
  const pts = String(x.poin || '').split('\n').filter(Boolean);
  $('#detail').innerHTML = `
    <article class="card detail">
      <header class="detail-head">
        <span class="tag">${esc(x.bab)}</span>
        <h2>${esc(x.t)}</h2>
      </header>
      <p class="detail-lead">${esc(x.d)}</p>
      ${pts.length ? `<section class="detail-sec"><h3>Poin penting</h3><ul>${pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul></section>` : ''}
      ${x.rumus ? `<section class="detail-sec"><h3>Rumus</h3><span class="formula">${esc(x.rumus)}</span></section>` : ''}
      ${x.contoh ? `<section class="detail-sec"><h3>Contoh sehari-hari</h3><p>${esc(x.contoh)}</p></section>` : ''}
      <div class="row detail-actions">
        <button class="btn primary" data-act="ppt-m" data-id="${x.id}">Buat Presentasi</button>
        ${x.sim ? '<button class="btn" data-go="sim">Buka simulasi kurva</button>' : ''}
      </div>
    </article>`;
  go('detail');
}

const MAT_FIELDS = [
  { k: 'bab', l: 'Bab', req: 1 },
  { k: 't', l: 'Judul materi', req: 1 },
  { k: 'd', l: 'Pengertian dan penjelasan', type: 'area' },
  { k: 'poin', l: 'Poin penting (satu per baris)', type: 'area' },
  { k: 'rumus', l: 'Rumus (jika ada)' },
  { k: 'contoh', l: 'Contoh penerapan sehari-hari', type: 'area' }
];

function editMateri(id) {
  const L = matList(), cur = L.find(m => m.id === id) || {};
  openForm(id ? 'Edit materi' : 'Tambah materi', MAT_FIELDS, cur, (o, ok) => {
    if (id) Object.assign(cur, o); else L.push({ id: uid(), ...o });
    if (LS.set('ev_materi', L)) ok();
  }, renderPage);
}

/* ===== PRESENTASI OTOMATIS DARI MATERI ===== */
const SL = { i: 0, deck: [], name: 'Presentasi' };

function slideRender() {
  const st = SL.deck[SL.i], last = SL.i === SL.deck.length - 1;
  $('#sNo').textContent = `Tahap ${SL.i + 1} dari ${SL.deck.length}`;
  const prog = $('#sProg'); if (prog) prog.style.width = ((SL.i + 1) / SL.deck.length * 100) + '%';
  const sl = $('#slides'); sl.classList.remove('swap'); void sl.offsetWidth; sl.classList.add('swap');
  $('#sTitle').textContent = st.t;
  $('#sText').textContent = st.s ? st.x : '';
  $('#sPrev').disabled = SL.i === 0;
  $('#sNext').disabled = last;
  const stage = $('#sStage'); stage.classList.toggle('text', !st.s);
  stage.firstElementChild.style.display = st.s ? '' : 'none';
  let ph = $('#sPh'); if (!ph) { ph = document.createElement('div'); ph.id = 'sPh'; stage.appendChild(ph); }
  ph.textContent = st.s ? '' : st.x;
  ph.style.display = st.s ? 'none' : '';
  ph.style.fontSize = st.x.length > 260 ? '1.3rem' : st.x.length > 140 ? '1.6rem' : '2rem';
  if (st.s) draw('slide', 'sChart', buildModel('120 - 2P', '20 + 2P', st.price || 0, st.sc || 'none'), st.s, 17);
}

function slideOpen(deck, name) {
  SL.deck = deck; SL.name = name || 'Presentasi'; SL.i = 0;
  $('#slides').hidden = false; slideRender();
  if ($('#slides').requestFullscreen) $('#slides').requestFullscreen().catch(() => {});
}
function slideClose() { $('#slides').hidden = true; if (document.fullscreenElement) document.exitFullscreen(); }
const slideGo = d => { SL.i = Math.min(SL.deck.length - 1, Math.max(0, SL.i + d)); slideRender(); };

function splitText(text, max) {
  const out = [];
  String(text || '').split(/\n\s*\n|\n?---\n?/).map(t => t.trim()).filter(Boolean).forEach(par => {
    let cur = '';
    (par.match(/[^.!?]+[.!?]*\s*/g) || [par]).forEach(sn => {
      if (cur && (cur + sn).length > max) { out.push(cur.trim()); cur = ''; }
      cur += sn;
    });
    if (cur.trim()) out.push(cur.trim());
  });
  return out;
}

function deckFrom(x, max = 320) {
  const pts = String(x.poin || '').split('\n').filter(Boolean);
  const d = [{ t: x.t, x: x.bab || 'Materi ekonomi kelas 10' }];
  const add = (title, parts) => parts.forEach((p, i) => d.push({ t: parts.length > 1 ? `${title} (${i + 1}/${parts.length})` : title, x: p }));
  add('Pengertian', splitText(x.d, max));
  const n = Math.ceil(pts.length / 4);
  for (let i = 0; i < pts.length; i += 4) {
    const g = pts.slice(i, i + 4);
    d.push({ t: n > 1 ? `Poin penting (${i / 4 + 1}/${n})` : 'Poin penting', x: g.map(q => '- ' + q).join('\n'), list: g });
  }
  if (x.rumus) d.push({ t: 'Rumus', x: x.rumus });
  add('Contoh sehari-hari', splitText(x.contoh, max));
  if (x.sim) {
    d.push({ t: 'Visualisasi kurva', x: 'Ilustrasi: titik keseimbangan terjadi ketika kurva permintaan dan penawaran bertemu.', s: { d: 1, s: 1, helper: 1, eq: 1, hl: 1 } });
    d.push({ t: 'Jika pendapatan konsumen naik', x: 'Kurva permintaan bergeser ke kanan sehingga keseimbangan berpindah.', s: { d: 1, s: 1, helper: 1, eq: 1, scen: 1 }, sc: 'income' });
  }
  if (pts.length) d.push({ t: 'Rangkuman', x: pts.slice(0, 3).join('. ') + '.' });
  return d;
}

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
        const cv = document.createElement('canvas'), m = buildModel('120 - 2P', '20 + 2P', st.price || 0, st.sc || 'none'), cd = chartData(m, st.s);
        plain(cv, cd.sets, cd.xmax, cd.Pmax, {}, 15, { w: 1000, h: 520 });
        s.addImage({ data: cv.toDataURL('image/png'), x: 1.65, y: 1.4, w: 10, h: 5.2 });
        s.addText(st.x, { x: 0.8, y: 6.7, w: 11.7, h: 0.6, fontSize: 14, color: '66575A' });
      } else if (st.list) s.addText(st.list.map(t => ({ text: t, options: { bullet: true, breakLine: true } })), { x: 0.8, y: 1.6, w: 11.5, h: 5, fontSize: 22, color: '221416', valign: 'top', fit: 'shrink' });
      else s.addText(st.x, { x: 0.8, y: 1.7, w: 11.5, h: 4.8, fontSize: st.x.length > 300 ? 18 : st.x.length > 200 ? 20 : st.x.length > 120 ? 24 : 28, color: '221416', valign: 'top', fit: 'shrink' });
    });
    p.writeFile({ fileName: (String(name).replace(/[^\w\- ]+/g, '').trim() || 'EconView') + '.pptx' });
  }, () => alert('Unduhan .pptx butuh koneksi internet untuk memuat pustaka PptxGenJS.'));
}

/* ===== EVENT & INISIALISASI ===== */
const HELP = '<h3>Panduan singkat simulasi</h3><p><b>Mode 1 (manual):</b> geser slider untuk memindahkan dan memiringkan kurva. Tidak perlu persamaan.</p><p><b>Mode 2 (persamaan):</b> ketik fungsi seperti 120 - 2P lalu klik Tampilkan grafik. Langkah hitung muncul otomatis.</p><p><b>What If:</b> pilih skenario untuk melihat pergeseran kurva dan titik keseimbangan baru.</p><p>Pengaturan simulasi tersimpan selama sesi browser.</p>';
const del = (key, L, id) => { if (confirm('Hapus item ini?')) { LS.set(key, L.filter(x => x.id !== id)); renderPage(); } };

function renderPage() {
  renderModul();
  renderIsi();
}

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.go) return go(t.dataset.go);
  if (t.dataset.mode) return setMode(t.dataset.mode);
  const id = t.dataset.id;
  switch (t.dataset.act) {
    case 'help': showDlg(HELP); break;
    case 'open-m': showMateri(id); break;
    case 'add-m': editMateri(); break;
    case 'edit-m': editMateri(id); break;
    case 'del-m': del('ev_materi', matList(), id); break;
    case 'reset-m':
      if (confirm('Pulihkan materi bawaan? Semua materi yang kalian tambahkan atau ubah akan hilang untuk semua pengguna.')) {
        LS.set('ev_materi', MAT_SEED.map(x => ({ ...x })));
        renderPage();
      }
      break;
    case 'add-modul': addFile('ev_modul', 'Upload modul atau RPP', ['pdf', 'docx']); break;
    case 'view-seed': showDlg(`<h3>${MODUL_SEED.t}</h3>${MODUL_SEED.body}`); break;
    case 'view-modul': viewFile(find(LS.get('ev_modul', []), id)); break;
    case 'del-modul': del('ev_modul', LS.get('ev_modul', []), id); break;
    case 'ppt-m': {
      const x = find(matList(), id);
      if (x) openForm('Pengaturan presentasi: ' + esc(x.t), [{ k: 'len', l: 'Panjang teks per slide', type: 'select', o: [['200', 'Ringkas (teks dipecah ke lebih banyak slide)'], ['320', 'Sedang'], ['500', 'Panjang (lebih sedikit slide)']] }], { len: '320' }, (o, ok) => { ok(); slideOpen(deckFrom(x, +o.len), x.t); });
      break;
    }
  }
});

if ($('#back')) $('#back').onclick = () => go(HIST.pop() || 'materi', true);
$('#btnShow').onclick = renderSim;
$('#btnReset').onclick = resetSim;
SIM_IDS.concat(['cD', 'cS', 'cH', 'cE']).forEach(i => $('#' + i).addEventListener('input', renderSim));

$('#sPrev').onclick = () => slideGo(-1);
$('#sNext').onclick = () => slideGo(1);
$('#sExit').onclick = slideClose;
$('#sDl').onclick = () => exportPptx(SL.deck, SL.name);
$('#sFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else $('#slides').requestFullscreen?.(); };
document.addEventListener('keydown', e => {
  if ($('#slides').hidden) return;
  if (e.key === 'ArrowRight') slideGo(1); else if (e.key === 'ArrowLeft') slideGo(-1); else if (e.key === 'Escape') slideClose();
});

/* ===== GESER TITIK KESEIMBANGAN (Mode 1: kurva manual) =====
   Tarik titik E pada grafik: kedua kurva ikut bergeser sejajar (kemiringan tetap)
   sehingga titik potongnya berada di posisi pointer. Slider ikut berubah otomatis. */
(function initDragE() {
  const cv = $('#chart');
  if (!cv) return;
  let drag = null, last = null, raf = 0;
  const sim = () => charts.sim;
  const canDrag = () => SIM.mode === 'manual' && SIM.last && !SIM.last.err && sim() && sim().scales && sim().scales.x
    && $('#cD').checked && $('#cS').checked && $('#cE').checked;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const ePx = () => ({ x: sim().scales.x.getPixelForValue(SIM.last.eq.Q), y: sim().scales.y.getPixelForValue(SIM.last.eq.P) });
  const near = (p, e) => { if (!canDrag()) return null; const q = ePx(); return Math.hypot(q.x - p.x, q.y - p.y) <= (e.pointerType === 'touch' ? 30 : 18) ? q : null; };

  function apply() {
    raf = 0;
    if (!drag || !last || !canDrag()) return;
    const c = sim(), B = +$('#rB').value, D = +$('#rD').value;
    const Q = Math.max(0, c.scales.x.getValueForPixel(last.x - drag.ox));
    const P = Math.max(0.5, c.scales.y.getValueForPixel(last.y - drag.oy));
    $('#rA').value = Math.round(Q + B * P);   // Qd = A - B.P melewati (Q, P)
    $('#rC').value = Math.round(Q - D * P);   // Qs = C + D.P melewati (Q, P)
    renderSim();
  }
  function stop() {
    if (!drag) return;
    drag = null; SIM.fix = null; cv.style.cursor = '';
    renderSim();   // skala sumbu menyesuaikan kembali
  }

  cv.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const p = pos(e), q = near(p, e);
    if (!q) return;
    const c = sim();
    drag = { ox: p.x - q.x, oy: p.y - q.y };
    SIM.fix = { xmax: c.scales.x.max, Pmax: c.scales.y.max };   // kunci skala supaya titik tidak "lari" saat digeser
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    cv.style.cursor = 'grabbing';
    e.preventDefault();
  });
  cv.addEventListener('pointermove', e => {
    const p = pos(e);
    if (drag) { last = p; if (!raf) raf = requestAnimationFrame(apply); }
    else cv.style.cursor = near(p, e) ? 'grab' : '';
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => cv.addEventListener(t, stop));
  cv.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });   // cegah halaman ikut tergulir di HP
})();

restoreSim();
initProtectedPage(() => {
  renderPage();
  const params = new URLSearchParams(window.location.search);
  const openId = params.get('id');
  const qd = params.get('qd');
  const qs = params.get('qs');
  if (openId) {
    showMateri(openId);
  } else if (qd && qs) {
    $('#inQd').value = qd;
    $('#inQs').value = qs;
    $('#inSc').value = 'none';
    SIM.mode = 'eq';
    go('sim');
  }
});