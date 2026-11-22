'use strict';
renderNavbar('banksoal');

const PLATFORMS = [
  { n: 'Quizizz', u: 'https://quizizz.com', d: 'Kuis interaktif dengan skor dan laporan hasil belajar.' },
  { n: 'Kahoot!', u: 'https://kahoot.com', d: 'Kuis kompetitif yang seru dimainkan bersama di kelas.' },
  { n: 'Google Forms', u: 'https://forms.google.com', d: 'Formulir untuk kuis, tugas, dan evaluasi sederhana.' }
];
// ===== BATAS JUMLAH SOAL AI (ubah angka ini saja) =====
const AI_MIN = 1, AI_MAX = 100;
const JENIS = { pg: 'Pilihan ganda', esai: 'Esai', hitung: 'Perhitungan' };

const HIST = [];
let curPage = 'bank';

function go(page, back) {
  if (!back && page !== curPage) HIST.push(curPage);
  curPage = page;
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'p-' + page));
  if ($('#back')) $('#back').hidden = page === 'bank';
  if ($('#sidebar')) $('#sidebar').classList.remove('open');
  window.scrollTo(0, 0);
}

/* ===== KUMPULAN SOAL & QUIZ ===== */
function renderSoal() {
  const L = soalList(), sel = $('#fBab'), keep = sel.value;
  sel.innerHTML = '<option value="">Semua materi</option>' + [...new Set(L.map(x => x.bab))].map(b => `<option>${esc(b)}</option>`).join('');
  sel.value = keep;
  const q = $('#fQ').value.toLowerCase(), j = $('#fJenis').value;
  const out = L.filter(x => (!sel.value || x.bab === sel.value) && (!j || x.jenis === j) && (!q || x.q.toLowerCase().includes(q)));

  $('#soalCount').textContent = L.length ? `Menampilkan ${out.length} dari ${L.length} soal` : '';

  $('#soalList').innerHTML = out.map(x => {
    let key = esc(x.key);
    if (x.jenis === 'hitung') {
      const m = buildModel(x.qd, x.qs, 0, 'none');
      key = m.err ? esc(m.err) : `Harga keseimbangan P = <b>${nf(m.eq.P)}</b>, jumlah keseimbangan Q = <b>${nf(m.eq.Q)}</b>` + (x.key ? '<br>' + esc(x.key) : '');
    }
    const opts = x.jenis === 'pg' ? `<ol type="A">${String(x.opts).split('\n').filter(Boolean).map(o => `<li>${esc(o)}</li>`).join('')}</ol>` : '';
    const long = x.q.length > 90;
    return `<details class="item" data-j="${esc(x.jenis)}">
      <summary><span class="tag">${JENIS[x.jenis]}</span><span class="item-q">${esc(x.q.slice(0, 90))}${long ? '...' : ''}</span></summary>
      <div class="body">
        <div class="item-meta"><span class="tag">${esc(x.bab)}</span>${x.ai ? '<span class="tag">Dibuat AI, periksa kembali</span>' : ''}</div>
        ${long ? `<p class="item-full">${esc(x.q)}</p>` : ''}
        ${opts}
        <details class="key"><summary>Lihat kunci dan pembahasan</summary><p>${key || 'Belum ada kunci.'}</p></details>
        <div class="row item-actions">${x.jenis === 'hitung' ? `<a class="btn primary" href="../materi%20konsep%20ekonomi/mke.html?qd=${encodeURIComponent(x.qd)}&qs=${encodeURIComponent(x.qs)}">Muat ke simulator</a>` : ''}<button class="btn" data-act="edit-s" data-id="${x.id}">Edit</button><button class="btn" data-act="del-s" data-id="${x.id}">Hapus</button></div>
      </div>
    </details>`;
  }).join('') || '<p class="empty">Tidak ada soal yang cocok dengan filter.</p>';
}

function editSoal(id) {
  const L = soalList(), cur = L.find(s => s.id === id) || { jenis: 'pg' };
  openForm(id ? 'Edit soal' : 'Tambah soal', [
    { k: 'jenis', l: 'Jenis soal', type: 'select', o: [['pg', 'Pilihan ganda'], ['esai', 'Esai'], ['hitung', 'Perhitungan']] },
    { k: 'bab', l: 'Materi atau bab', req: 1 },
    { k: 'q', l: 'Pertanyaan', type: 'area' },
    { k: 'opts', l: 'Pilihan jawaban (satu per baris, untuk pilihan ganda)', type: 'area' },
    { k: 'key', l: 'Kunci jawaban atau pembahasan', type: 'area' },
    { k: 'qd', l: 'Fungsi Qd (untuk perhitungan, contoh 120 - 2P)' },
    { k: 'qs', l: 'Fungsi Qs (untuk perhitungan, contoh 20 + 2P)' }
  ], cur, (o, ok, fail) => {
    if (!o.q.trim()) return fail('Pertanyaan wajib diisi.');
    if (o.jenis === 'hitung' && buildModel(o.qd, o.qs, 0, 'none').err) return fail('Fungsi Qd dan Qs belum valid untuk soal perhitungan.');
    if (id) Object.assign(cur, o); else L.push({ id: uid(), ...o });
    if (LS.set('ev_soal', L)) ok();
  }, renderPage);
}

function renderQuiz() {
  const custom = LS.get('ev_links', []);
  $('#quizList').innerHTML = PLATFORMS.map(p => card(p, false))
    .concat(custom.map(p => card({ n: p.n, u: p.u, d: 'Tautan kuis milikmu.', id: p.id }, true))).join('');
  function card(p, own) {
    return `<div class="card quiz-card"><div class="brandlogo" aria-hidden="true">${esc(p.n[0])}</div><h3>${esc(p.n)}</h3><p class="muted">${esc(p.d)}</p><div class="row"><a class="btn primary" href="${esc(p.u)}" target="_blank" rel="noopener">Buka Platform</a>${own ? `<button class="btn" data-act="del-link" data-id="${p.id}">Hapus</button>` : ''}</div></div>`;
  }
}

/* ===== PEMBUAT SOAL AI & GENERATOR HITUNGAN ===== */
let aiPending = [], aiBab = '', aiLast = '';
const copyText = t => { try { navigator.clipboard.writeText(t).catch(() => {}); } catch (e) {} };

function aiMateri(q) {
  q = q.toLowerCase();
  return matList().filter(x => x.t.toLowerCase().includes(q) || q.includes(x.t.toLowerCase()) || (x.bab || '').toLowerCase().includes(q))
    .map(x => `${x.t}. ${x.d} Poin: ${String(x.poin || '').replace(/\n/g, '; ')}. Rumus: ${x.rumus || '-'}. Contoh: ${x.contoh || '-'}`).join('\n').slice(0, 3000);
}

function aiOpen() {
  $('#dlgBody').innerHTML = `<h3>Buat soal dengan ChatGPT</h3><p class="muted">Isi form ini. EconView menyusun permintaannya, lalu membuka ChatGPT dengan teks yang sudah terisi.</p><form id="aiF">
    <label>Bab atau materi<input name="bab" list="aiBab" required placeholder="Contoh: Permintaan dan Penawaran"><datalist id="aiBab">${matList().map(m => `<option value="${esc(m.t)}">`).join('')}</datalist></label>
    <label>Jumlah soal (${AI_MIN} sampai ${AI_MAX})<input name="jumlah" type="number" min="${AI_MIN}" max="${AI_MAX}" value="5" required></label>
    <label>Jenis soal<select name="jenis"><option value="campuran">Campuran</option><option value="pg">Pilihan ganda</option><option value="esai">Esai</option><option value="hitung">Perhitungan</option></select></label>
    <label>Tingkat kesulitan<select name="tingkat"><option value="mudah">Mudah</option><option value="sedang" selected>Sedang</option><option value="sulit">Sulit</option></select></label>
    <label>Catatan tambahan (opsional)<textarea name="catatan" rows="2" placeholder="Contoh: gunakan konteks pasar tradisional"></textarea></label>
    <label>Format hasil<select name="format"><option value="impor">Siap diimpor ke Bank Soal (JSON)</option><option value="baca">Soal biasa untuk dibaca</option></select></label>
    <label class="chk"><input type="checkbox" name="pakaimateri" checked> Sertakan isi materi dari menu Isi Materi sebagai acuan</label>
    <div class="row ai-actions"><button class="btn primary">Buka ChatGPT</button><button type="button" class="btn" data-act="ai-local">Soal hitungan tanpa AI</button><button type="button" class="btn" data-act="close">Tutup</button></div></form><div id="aiOut"></div>
    <details class="key ai-json-dd" id="aiJsonDd"><summary>Tampilan JSON</summary><pre class="ai-json" id="aiJson">[]</pre><button type="button" class="btn small" data-act="ai-copy-json">Salin JSON</button></details>`;
  $('#dlg').showModal();
  $('#aiF').onsubmit = aiGo;
}

/* Dropdown JSON: kosong ([]) saat dialog dibuka, terisi saat ada soal hasil AI atau hasil tempelan */
function aiJsonOf(list) {
  return JSON.stringify(list.map(x => {
    const o = { jenis: x.jenis, bab: x.bab, q: x.q };
    if (x.jenis === 'pg') o.opts = String(x.opts).split('\n').filter(Boolean);
    if (x.jenis === 'hitung') { o.qd = x.qd; o.qs = x.qs; }
    if (x.key) o.key = x.key;
    return o;
  }), null, 2);
}
function aiJsonSet(list, open) {
  const pre = $('#aiJson'); if (!pre) return;
  pre.textContent = list && list.length ? aiJsonOf(list) : '[]';
  if (open && list && list.length) $('#aiJsonDd').open = true;
}

function aiPrompt(o) {
  const n = Math.min(AI_MAX, Math.max(AI_MIN, +o.jumlah || 5));
  const jn = { campuran: 'campuran pilihan ganda, esai, dan perhitungan', pg: 'pilihan ganda', esai: 'esai', hitung: 'perhitungan' }[o.jenis] || 'campuran';
  const mat = o.pakaimateri ? aiMateri(o.bab).slice(0, 700) : '';
  let p = `Buatkan ${n} soal ekonomi kelas 10 SMA (Kurikulum Merdeka) tentang "${o.bab}". Jenis soal: ${jn}. Tingkat kesulitan: ${o.tingkat}.`;
  if (mat) p += `\n\nAcuan materi dari guru: ${mat}`;
  if (o.catatan && o.catatan.trim()) p += `\n\nCatatan guru: ${o.catatan.trim()}`;
  p += '\n\nAturan: gunakan bahasa Indonesia yang jelas, jangan mengarang data statistik atau fakta, dan pakai soal perhitungan hanya jika materinya tentang permintaan, penawaran, atau keseimbangan pasar.';
  p += o.format === 'baca'
    ? ' Tulis soal bernomor beserta kunci jawaban dan pembahasan singkat.'
    : '\n\nTulis hasilnya HANYA sebagai satu blok kode JSON berisi array dengan format ini (pilihan ganda tepat 4 pilihan tanpa awalan huruf):\n[{"jenis":"pg","q":"...","opts":["...","...","...","..."],"key":"Huruf. alasan singkat"},{"jenis":"esai","q":"...","key":"pedoman jawaban"},{"jenis":"hitung","q":"soal tanpa jawabannya","qd":"120 - 2P","qs":"20 + 2P"}]';
  return p;
}

function aiGo(e) {
  e.preventDefault();
  const o = Object.fromEntries(new FormData(e.target)), prompt = aiPrompt(o), short = prompt.length <= 2000;
  aiBab = o.bab; aiLast = prompt;
  copyText(prompt);
  window.open('https://chatgpt.com/' + (short ? '?q=' + encodeURIComponent(prompt) : ''), '_blank', 'noopener');
  $('#aiOut').innerHTML = `<h3 class="dlg-sub">Langkah berikutnya</h3>
    <p class="muted">ChatGPT dibuka di tab baru${short ? ' dengan teks yang sudah terisi. Jika kotak pesan masih kosong atau belum terkirim, tekan Ctrl+V lalu Enter, karena teksnya juga sudah disalin.' : '. Teksnya cukup panjang sehingga sudah disalin otomatis. Tekan Ctrl+V di kotak pesan ChatGPT.'} Jika tab tidak terbuka, izinkan pop-up untuk halaman ini.</p>
    <details class="key"><summary>Lihat teks yang dikirim</summary><textarea class="ai-preview" readonly rows="8">${esc(prompt)}</textarea><button type="button" class="btn small" data-act="ai-copy">Salin teks</button></details>
    ${o.format === 'baca' ? '<p class="muted">Format biasa tidak bisa diimpor otomatis. Salin soal yang kamu pilih lewat tombol Tambah Soal.</p>' : '<label>Tempel hasil dari ChatGPT<textarea id="aiPaste" rows="5" placeholder="Salin blok kode JSON dari ChatGPT, lalu tempel di sini"></textarea></label><button type="button" class="btn primary" data-act="ai-import">Impor soal</button><div id="aiImp"></div>'}`;
}

function aiImport() {
  const list = aiParse($('#aiPaste').value, { bab: aiBab, jumlah: AI_MAX });
  if (!list.length) {
    $('#aiImp').innerHTML = '<p class="err">Format belum terbaca. Pastikan yang ditempel adalah blok JSON dari ChatGPT dan setiap pilihan ganda punya 4 pilihan.</p>';
    return;
  }
  aiShow(list);
}

function aiParse(text, o) {
  let arr;
  try { const t = String(text || ''); arr = JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1)); } catch (e) { return []; }
  return (Array.isArray(arr) ? arr : []).map(x => {
    if (!x || !['pg', 'esai', 'hitung'].includes(x.jenis) || !x.q) return null;
    const it = { id: uid(), bab: o.bab, jenis: x.jenis, q: String(x.q).trim(), opts: '', key: String(x.key || ''), ai: 1 };
    if (x.jenis === 'pg') { const op = Array.isArray(x.opts) ? x.opts.map(String) : []; if (op.length !== 4 || !x.key) return null; it.opts = op.join('\n'); }
    if (x.jenis === 'hitung') { if (buildModel(x.qd, x.qs, 0, 'none').err) return null; it.qd = String(x.qd); it.qs = String(x.qs); it.key = ''; }
    return it;
  }).filter(Boolean).slice(0, +o.jumlah || AI_MAX);
}

const BARANG = ['beras', 'gula pasir', 'telur ayam', 'cabai rawit', 'minyak goreng', 'buku tulis'];
function aiLocal() {
  const f = $('#aiF'), o = Object.fromEntries(new FormData(f)), n = Math.min(AI_MAX, Math.max(AI_MIN, +o.jumlah || 5)), out = [];
  const fmt = (a, b) => (a < 0 ? `${b}P - ${-a}` : `${a} + ${b}P`);
  let guard = 0; const seen = new Set();
  while (out.length < n && guard++ < 20000) {
    const P = 5 * (2 + Math.floor(Math.random() * 9)), Q = 10 * (4 + Math.floor(Math.random() * 9)), bd = 1 + Math.floor(Math.random() * 5), bs = 1 + Math.floor(Math.random() * 5);
    if (bs * P >= Q) continue;
    const a1 = Q + bd * P, a2 = Q - bs * P, qd = `${a1} - ${bd}P`, qs = fmt(a2, bs), m = buildModel(qd, qs, 0, 'none');
    if (m.err || Math.abs(m.eq.P - P) > 1e-9 || seen.has(qd + '|' + qs)) continue;
    seen.add(qd + '|' + qs);
    let q = `Pada pasar ${BARANG[out.length % BARANG.length]}, fungsi permintaan Qd = ${qd} dan fungsi penawaran Qs = ${qs}. Tentukan harga dan jumlah keseimbangan pasar.`, key = '';
    if (o.tingkat === 'sedang') { q += ` Berapa kelebihan penawaran jika harga ditetapkan sebesar ${P + 10}?`; key = `Pada P = ${P + 10}, kelebihan penawaran = ${nf((bs + bd) * 10)}`; }
    if (o.tingkat === 'sulit') { const m2 = solve({ a: a1 + 20, b: -bd }, { a: a2, b: bs }); q += ' Jika permintaan bertambah 20 satuan pada setiap harga, tentukan keseimbangan yang baru.'; key = `Keseimbangan baru: P = ${nf(m2.P)}, Q = ${nf(m2.Q)}`; }
    out.push({ id: uid(), bab: o.bab || 'Harga Keseimbangan', jenis: 'hitung', q, opts: '', key, qd, qs });
  }
  aiShow(out);
}

function aiShow(list) {
  aiPending = list;
  aiJsonSet(list, true);
  $('#aiOut').innerHTML = `<h3 class="dlg-sub">Hasil (${list.length} soal)</h3><p class="muted">Periksa setiap soal sebelum dipakai. Centang yang ingin disimpan.</p>${list.map((x, i) => {
    let key = esc(x.key);
    if (x.jenis === 'hitung') { const m = buildModel(x.qd, x.qs, 0, 'none'); key = `P = ${nf(m.eq.P)}, Q = ${nf(m.eq.Q)}` + (x.key ? '<br>' + esc(x.key) : ''); }
    const op = x.jenis === 'pg' ? `<ol type="A">${x.opts.split('\n').map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : '';
    return `<label class="aiq"><input type="checkbox" data-ai="${i}" checked><span class="aiq-body"><span class="aiq-tags"><span class="tag">${JENIS[x.jenis]}</span>${x.ai ? '<span class="tag">AI</span>' : ''}</span><span class="aiq-q">${esc(x.q)}</span>${op}<small class="aiq-key">Kunci: ${key}</small></span></label>`;
  }).join('')}<div class="row ai-actions"><button type="button" class="btn primary" data-act="ai-save">Simpan terpilih ke Bank Soal</button></div>`;
}

function aiSave() {
  const sel = $$('[data-ai]').filter(c => c.checked).map(c => aiPending[+c.dataset.ai]);
  if (!sel.length) return;
  const L = soalList().concat(sel);
  if (LS.set('ev_soal', L)) {
    $('#dlg').close();
    renderPage();
    go('soal');
  }
}

/* ===== EVENT & INISIALISASI ===== */
const del = (key, L, id) => { if (confirm('Hapus item ini?')) { LS.set(key, L.filter(x => x.id !== id)); renderPage(); } };

function renderPage() {
  renderSoal();
  renderQuiz();
}

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.go) return go(t.dataset.go);
  const id = t.dataset.id;
  switch (t.dataset.act) {
    case 'close': if ($('#dlg').open) $('#dlg').close(); break;
    case 'ai-soal': aiOpen(); break;
    case 'ai-local': aiLocal(); break;
    case 'ai-save': aiSave(); break;
    case 'ai-import': aiImport(); break;
    case 'ai-copy': copyText(aiLast); break;
    case 'ai-copy-json': copyText($('#aiJson').textContent); break;
    case 'add-s': editSoal(); break;
    case 'edit-s': editSoal(id); break;
    case 'del-s': del('ev_soal', soalList(), id); break;
    case 'reset-s':
      if (confirm('Pulihkan soal bawaan? Semua soal yang kalian tambahkan atau ubah akan hilang untuk semua pengguna.')) {
        LS.set('ev_soal', SOAL_SEED.map(x => ({ ...x })));
        renderPage();
      }
      break;
    case 'add-link':
      openForm('Tambah tautan kuis', [
        { k: 'n', l: 'Nama kuis', req: 1 },
        { k: 'u', l: 'Tautan (https://...)', req: 1 }
      ], {}, (o, ok, fail) => {
        if (!/^https?:\/\//i.test(o.u)) return fail('Tautan harus diawali http:// atau https://');
        const L = LS.get('ev_links', []); L.push({ id: uid(), n: o.n, u: o.u });
        if (LS.set('ev_links', L)) ok();
      }, renderPage);
      break;
    case 'del-link': del('ev_links', LS.get('ev_links', []), id); break;
  }
});

if ($('#back')) $('#back').onclick = () => go(HIST.pop() || 'bank', true);
document.addEventListener('input', e => { if (e.target.id === 'aiPaste') aiJsonSet(aiParse(e.target.value, { bab: aiBab, jumlah: AI_MAX }), false); });
['fBab', 'fJenis', 'fQ'].forEach(i => $('#' + i).addEventListener('input', renderSoal));

initProtectedPage(() => {
  renderPage();
  const params = new URLSearchParams(window.location.search);
  const tab = params.get('tab');
  if (tab === 'soal' || tab === 'quiz') go(tab);
});