/* ================================================================
   SIMULASI ELASTISITAS — fitur dari paket Simulasi Elastisitas.zip
   Dibungkus IIFE dan seluruh selector dibatasi ke #p-elastisitas agar
   tidak bertabrakan dengan script/komponen Economic Learning Space.
   ================================================================ */
(() => {
  'use strict';
  const root = document.getElementById('p-elastisitas');
  if (!root) return;

  const $ = s => root.querySelector(s);
  const $$ = s => [...root.querySelectorAll(s)];
  const nf = n => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });
  const EPS = 0.005;
  const token = (name, fallback = '') => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

  /* --------------------------- TAB --------------------------- */
  $$('.es-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.es-tab').forEach(item => item.setAttribute('aria-selected', item === tab ? 'true' : 'false'));
      $$('.es-panel').forEach(panel => panel.classList.toggle('active', panel.id === `es-t-${tab.dataset.esTab}`));
      if (tab.dataset.esTab === 'harga') requestAnimationFrame(drawPriceChart);
    });
  });

  /* --------------------- ELASTISITAS HARGA -------------------- */
  const priceIds = ['esP0', 'esP1', 'esQ0', 'esQ1'];
  const priceDefault = { esP0: 20000, esP1: 15000, esQ0: 1000, esQ1: 4000 };
  const val = id => parseFloat($('#' + id).value);
  const kind = () => $('input[name="esJenis"]:checked').value;
  let domain = { x: 5000, y: 25000 };
  let geometry = null;

  function classify(abs) {
    if (abs === Infinity) return { k: 'pe', t: 'Elastis sempurna (E = ~)', d: 'Perubahan harga sekecil apa pun membuat jumlah berubah tanpa batas. Kurva berupa garis datar.' };
    if (abs === 0) return { k: 'pe', t: 'Inelastis sempurna (E = 0)', d: 'Jumlah tidak berubah sama sekali walau harga berubah. Kurva berupa garis tegak.' };
    if (Math.abs(abs - 1) < EPS) return { k: 'un', t: 'Uniter (E = 1)', d: 'Persentase perubahan jumlah sama dengan persentase perubahan harga.' };
    if (abs > 1) return { k: 'el', t: 'Elastis (E > 1)', d: 'Persentase perubahan jumlah lebih besar daripada persentase perubahan harga. Kurva cenderung landai.' };
    return { k: 'in', t: 'Inelastis (E < 1)', d: 'Persentase perubahan jumlah lebih kecil daripada persentase perubahan harga. Kurva cenderung curam.' };
  }

  function calculatePrice() {
    const P0 = val('esP0'), P1 = val('esP1'), Q0 = val('esQ0'), Q1 = val('esQ1');
    priceIds.forEach(id => $('#' + id).removeAttribute('aria-invalid'));
    const markBad = id => $('#' + id).setAttribute('aria-invalid', 'true');
    if (![P0, P1, Q0, Q1].every(Number.isFinite)) {
      priceIds.filter(id => !Number.isFinite(val(id))).forEach(markBad);
      return { err: 'Isi keempat angka terlebih dahulu.' };
    }
    if (P0 <= 0) { markBad('esP0'); return { err: 'Harga awal (P₀) harus lebih dari 0.' }; }
    if (Q0 <= 0) { markBad('esQ0'); return { err: 'Jumlah awal (Q₀) harus lebih dari 0.' }; }
    if (P1 < 0) { markBad('esP1'); return { err: 'Harga baru (P₁) tidak boleh negatif.' }; }
    if (Q1 < 0) { markBad('esQ1'); return { err: 'Jumlah baru (Q₁) tidak boleh negatif.' }; }
    const dP = P1 - P0, dQ = Q1 - Q0;
    if (dP === 0 && dQ === 0) {
      ['esP1', 'esQ1'].forEach(markBad);
      return { err: 'Titik B sama dengan titik A. Ubah harga atau jumlah baru.' };
    }
    const pP = dP / P0 * 100, pQ = dQ / Q0 * 100;
    const E = dP === 0 ? Infinity : (dQ / dP) * (P0 / Q0);
    const abs = Math.abs(E);
    let warn = '';
    if (E !== 0 && dP !== 0) {
      if (kind() === 'd' && E > 0) warn = 'Pada permintaan, harga naik seharusnya membuat jumlah turun (E negatif). Periksa datanya.';
      if (kind() === 's' && E < 0) warn = 'Pada penawaran, harga naik seharusnya membuat jumlah naik (E positif). Periksa datanya.';
    }
    return { P0, P1, Q0, Q1, dP, dQ, pP, pQ, E, abs, warn, c: classify(abs) };
  }

  function renderPriceResult(r) {
    const err = $('#esErr');
    if (r.err) {
      err.textContent = r.err;
      err.hidden = false;
      $('#esResult').innerHTML = '';
      $('#esSteps').innerHTML = '';
      return;
    }
    err.hidden = true;
    const demand = kind() === 'd';
    const word = demand ? 'diminta' : 'ditawarkan';
    const eText = r.abs === Infinity ? '~' : nf(r.abs);
    let meaning = '';
    if (r.abs !== Infinity && r.dP !== 0) {
      const direction = demand ? 'turun' : 'naik';
      meaning = `Jika harga naik 1%, jumlah barang yang ${word} ${r.abs === 0 ? 'tidak berubah' : direction + ' ' + nf(r.abs) + '%'}.`;
    }
    $('#esResult').innerHTML = `
      <div class="es-stat"><small>Koefisien elastisitas |E|</small><b>${eText}</b></div>
      <div class="es-stat"><small>Perubahan harga</small><b>${r.dP === 0 ? '0%' : nf(r.pP) + '%'}</b></div>
      <div class="es-stat"><small>Perubahan jumlah</small><b>${nf(r.pQ)}%</b></div>
      <div class="es-stat es-verdict ${r.warn ? 'warn' : r.c.k}">
        <small>Kesimpulan</small><b>${r.c.t}</b><p>${r.c.d}</p>
        ${meaning ? `<p><b>${meaning}</b></p>` : ''}
        ${r.warn ? `<p class="es-note">${r.warn}</p>` : ''}
      </div>`;

    const steps = [
      ['Cari perubahan harga dan jumlah', `ΔP = P₁ - P₀ = ${nf(r.P1)} - ${nf(r.P0)} = ${nf(r.dP)}<br>ΔQ = Q₁ - Q₀ = ${nf(r.Q1)} - ${nf(r.Q0)} = ${nf(r.dQ)}`],
      ['Masukkan ke rumus', 'E = (ΔQ / ΔP) × (P₀ / Q₀)'],
      ['Hitung', r.dP === 0 ? 'ΔP = 0, sehingga E tidak terhingga (~)' : `E = (${nf(r.dQ)} / ${nf(r.dP)}) × (${nf(r.P0)} / ${nf(r.Q0)})<br>E = ${nf(r.E)}`],
      ['Abaikan tanda negatif', r.dP === 0 ? '|E| = ~' : `|E| = ${nf(r.abs)}`],
      ['Bandingkan dengan 1', r.abs === Infinity ? '|E| tak terhingga: elastis sempurna' : r.abs === 0 ? '|E| = 0: inelastis sempurna' : `|E| ${Math.abs(r.abs - 1) < EPS ? '=' : r.abs > 1 ? '>' : '<'} 1<br><b>${r.c.t}</b>`]
    ];
    $('#esSteps').innerHTML = steps.map(([title, body]) => `<li><b>${title}</b><div class="es-eq">${body}</div></li>`).join('');
  }

  function niceMax(raw) {
    if (!(raw > 0)) return 10;
    const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
    for (const factor of [1, 2, 2.5, 5, 10]) if (factor * magnitude >= raw) return factor * magnitude;
    return 10 * magnitude;
  }
  function setPriceDomain() {
    const P0 = val('esP0') || 1, P1 = val('esP1') || 0, Q0 = val('esQ0') || 1, Q1 = val('esQ1') || 0;
    domain = { x: niceMax(Math.max(Q0, Q1) * 1.35), y: niceMax(Math.max(P0, P1) * 1.35) };
  }

  function drawPriceChart() {
    const canvas = $('#esCv');
    if (!canvas) return;
    const box = canvas.parentElement;
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const L = W < 440 ? 54 : 64, R = 18, T = 18, B = 43;
    const px = q => L + q / domain.x * (W - L - R);
    const py = p => H - B - p / domain.y * (H - B - T);
    geometry = { W, H, L, R, T, B, px, py };

    const ink = token('--ink', '#241517'), muted = token('--muted', '#6e5d5f'), line = token('--line', '#dccfbf');
    const curve = kind() === 'd' ? token('--blue', '#7b1e2b') : token('--orange', '#e9b44c');
    ctx.font = `${W < 440 ? '10' : '11'}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const q = domain.x * i / 5, p = domain.y * i / 5;
      ctx.strokeStyle = line;
      ctx.beginPath();
      ctx.moveTo(px(q), T); ctx.lineTo(px(q), H - B);
      ctx.moveTo(L, py(p)); ctx.lineTo(W - R, py(p)); ctx.stroke();
      ctx.fillStyle = muted;
      ctx.textAlign = 'center'; ctx.fillText(nf(q), px(q), H - B + 15);
      ctx.textAlign = 'right'; ctx.fillText(nf(p), L - 7, py(p) + 4);
    }
    ctx.strokeStyle = ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, H - B); ctx.lineTo(W - R, H - B); ctx.stroke();
    ctx.fillStyle = ink; ctx.font = `700 ${W < 440 ? '10' : '12'}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText('Jumlah (Q)', L + (W - L - R) / 2, H - 7);
    ctx.save(); ctx.translate(13, T + (H - B - T) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('Harga (P)', 0, 0); ctx.restore();

    const P0 = val('esP0'), P1 = val('esP1'), Q0 = val('esQ0'), Q1 = val('esQ1');
    if (![P0, P1, Q0, Q1].every(Number.isFinite)) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(L, T, W - L - R, H - B - T); ctx.clip();
    ctx.strokeStyle = curve; ctx.lineWidth = 3.2; ctx.beginPath();
    if (Q0 === Q1) { ctx.moveTo(px(Q0), py(0)); ctx.lineTo(px(Q0), py(domain.y)); }
    else if (P0 === P1) { ctx.moveTo(px(0), py(P0)); ctx.lineTo(px(domain.x), py(P0)); }
    else {
      const slope = (Q1 - Q0) / (P1 - P0), qAt = p => Q0 + (p - P0) * slope;
      ctx.moveTo(px(qAt(0)), py(0)); ctx.lineTo(px(qAt(domain.y)), py(domain.y));
    }
    ctx.stroke(); ctx.restore();

    [[Q0, P0, 'A'], [Q1, P1, 'B']].forEach(([q, p, name]) => {
      ctx.setLineDash([5, 5]); ctx.strokeStyle = muted; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(L, py(p)); ctx.lineTo(px(q), py(p)); ctx.lineTo(px(q), H - B); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(px(q), py(p), 8, 0, Math.PI * 2);
      ctx.fillStyle = name === 'A' ? ink : curve; ctx.fill();
      ctx.strokeStyle = token('--surface', '#fffcf6'); ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = ink; ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif'; ctx.textAlign = 'left';
      const labelX = Math.min(px(q) + 11, W - R - 88);
      ctx.fillText(`${name} (${nf(q)}; ${nf(p)})`, labelX, Math.max(py(p) - 11, T + 11));
    });
  }

  let dragging = -1;
  function pointerPosition(event) {
    const rect = $('#esCv').getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  function nearestPoint(point) {
    if (!geometry) return -1;
    const points = [[val('esQ0'), val('esP0')], [val('esQ1'), val('esP1')]];
    let best = -1, bestDistance = 20;
    points.forEach(([q, p], index) => {
      if (!Number.isFinite(q) || !Number.isFinite(p)) return;
      const distance = Math.hypot(geometry.px(q) - point.x, geometry.py(p) - point.y);
      if (distance < bestDistance) { bestDistance = distance; best = index; }
    });
    return best;
  }
  const snapStep = range => Math.pow(10, Math.floor(Math.log10(range / 60)));
  const canvas = $('#esCv');
  canvas.addEventListener('pointerdown', event => {
    const index = nearestPoint(pointerPosition(event));
    if (index < 0) return;
    dragging = index;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', event => {
    const point = pointerPosition(event);
    if (dragging < 0) { canvas.style.cursor = nearestPoint(point) >= 0 ? 'grab' : 'default'; return; }
    const qStep = snapStep(domain.x), pStep = snapStep(domain.y);
    let q = (point.x - geometry.L) / (geometry.W - geometry.L - geometry.R) * domain.x;
    let p = (geometry.H - geometry.B - point.y) / (geometry.H - geometry.B - geometry.T) * domain.y;
    q = Math.round(q / qStep) * qStep;
    p = Math.round(p / pStep) * pStep;
    q = Math.min(domain.x, Math.max(dragging === 0 ? qStep : 0, q));
    p = Math.min(domain.y, Math.max(dragging === 0 ? pStep : 0, p));
    const clean = value => String(Number(value.toFixed(6)));
    $('#' + (dragging === 0 ? 'esQ0' : 'esQ1')).value = clean(q);
    $('#' + (dragging === 0 ? 'esP0' : 'esP1')).value = clean(p);
    updatePrice(false);
  });
  const stopDragging = () => { dragging = -1; canvas.style.cursor = 'default'; };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => canvas.addEventListener(type, stopDragging));

  function updatePrice(recalculateDomain = true) {
    if (recalculateDomain) setPriceDomain();
    renderPriceResult(calculatePrice());
    drawPriceChart();
  }
  priceIds.forEach(id => $('#' + id).addEventListener('input', () => updatePrice(true)));
  $$('input[name="esJenis"]').forEach(radio => radio.addEventListener('change', () => {
    const P0 = val('esP0'), P1 = val('esP1');
    if (Number.isFinite(P0) && Number.isFinite(P1) && P1 !== P0 && 2 * P0 - P1 >= 0) {
      $('#esP1').value = String(Number((2 * P0 - P1).toFixed(6)));
    }
    updatePrice(true);
  }));

  const pricePresets = {
    sepatu: [20000, 15000, 1000, 4000],
    elastis: [10000, 9000, 100, 130],
    inelastis: [10000, 9000, 100, 105],
    uniter: [10000, 9000, 100, 110],
    in0: [10000, 9000, 100, 100],
    elinf: [10000, 10000, 100, 150]
  };
  function setPriceValues(values) {
    priceIds.forEach((id, index) => { $('#' + id).value = values[index]; });
    updatePrice(true);
  }
  $('#esPresets').addEventListener('click', event => {
    const button = event.target.closest('button[data-p]');
    if (!button) return;
    const [P0, P1, Q0, Q1] = pricePresets[button.dataset.p];
    setPriceValues([P0, kind() === 's' ? 2 * P0 - P1 : P1, Q0, Q1]);
  });
  $('#esReset').addEventListener('click', () => {
    $('input[name="esJenis"][value="d"]').checked = true;
    setPriceValues([priceDefault.esP0, priceDefault.esP1, priceDefault.esQ0, priceDefault.esQ1]);
  });

  /* --------------------- ELASTISITAS SILANG ------------------- */
  const crossIds = ['esX0', 'esX1', 'esY0', 'esY1'];
  const crossPresets = { sub: [100, 120, 5000, 6000], kom: [100, 80, 5000, 6000], net: [100, 100, 5000, 6000] };
  function renderCross() {
    const values = crossIds.map(id => parseFloat($('#' + id).value));
    const [X0, X1, Y0, Y1] = values;
    const error = $('#esErrX');
    crossIds.forEach(id => $('#' + id).removeAttribute('aria-invalid'));
    let message = '';
    if (!values.every(Number.isFinite)) message = 'Isi keempat angka terlebih dahulu.';
    else if (X0 <= 0) { message = 'Jumlah X awal harus lebih dari 0.'; $('#esX0').setAttribute('aria-invalid', 'true'); }
    else if (Y0 <= 0) { message = 'Harga Y awal harus lebih dari 0.'; $('#esY0').setAttribute('aria-invalid', 'true'); }
    else if (Y1 === Y0) { message = 'Harga Y harus berubah (Py₁ tidak boleh sama dengan Py₀).'; $('#esY1').setAttribute('aria-invalid', 'true'); }
    if (message) {
      error.textContent = message; error.hidden = false;
      $('#esResultX').innerHTML = ''; $('#esStepsX').innerHTML = '';
      return;
    }
    error.hidden = true;
    const dX = X1 - X0, dY = Y1 - Y0;
    const pX = dX / X0 * 100, pY = dY / Y0 * 100, E = pX / pY;
    const conclusion = Math.abs(E) < EPS
      ? { k: 'pe', t: 'Netral (Exy = 0)', d: 'Perubahan harga Y tidak memengaruhi permintaan X.' }
      : E > 0
        ? { k: 'in', t: 'Substitusi (Exy > 0)', d: 'Harga Y berubah, permintaan X berubah searah. Barang X dan Y saling menggantikan.' }
        : { k: 'el', t: 'Komplementer (Exy < 0)', d: 'Harga Y naik, permintaan X turun. Barang X dan Y saling melengkapi.' };

    $('#esResultX').innerHTML = `
      <div class="es-stat"><small>Koefisien Exy</small><b>${nf(E)}</b></div>
      <div class="es-stat"><small>Perubahan Qx</small><b>${nf(pX)}%</b></div>
      <div class="es-stat"><small>Perubahan Py</small><b>${nf(pY)}%</b></div>
      <div class="es-stat es-verdict ${conclusion.k}"><small>Kesimpulan</small><b>${conclusion.t}</b><p>${conclusion.d}</p></div>`;
    const steps = [
      ['Hitung persentase perubahan', `%ΔQx = (${nf(X1)} - ${nf(X0)}) / ${nf(X0)} × 100% = ${nf(pX)}%<br>%ΔPy = (${nf(Y1)} - ${nf(Y0)}) / ${nf(Y0)} × 100% = ${nf(pY)}%`],
      ['Masukkan ke rumus', `Exy = %ΔQx / %ΔPy<br>Exy = ${nf(pX)} / ${nf(pY)} = ${nf(E)}`],
      ['Lihat tandanya', `Exy ${Math.abs(E) < EPS ? '= 0' : E > 0 ? '> 0' : '< 0'}<br><b>${conclusion.t}</b>`]
    ];
    $('#esStepsX').innerHTML = steps.map(([title, body]) => `<li><b>${title}</b><div class="es-eq">${body}</div></li>`).join('');
  }
  crossIds.forEach(id => $('#' + id).addEventListener('input', renderCross));
  $('#esPresetsX').addEventListener('click', event => {
    const button = event.target.closest('button[data-p]');
    if (!button) return;
    crossPresets[button.dataset.p].forEach((number, index) => { $('#' + crossIds[index]).value = number; });
    renderCross();
  });

  /* ----------------------- JENIS KURVA ------------------------ */
  const curves = [
    { t: 'Elastis', e: 'E > 1', d: 'ΔQ > ΔP. Jumlah sangat peka terhadap harga.', c: 'Pakaian, makanan ringan.', ln: [26, 36, 148, 70] },
    { t: 'Inelastis', e: 'E < 1', d: 'ΔQ < ΔP. Jumlah kurang peka terhadap harga.', c: 'Beras dan kebutuhan pokok lain.', ln: [62, 12, 106, 100] },
    { t: 'Uniter', e: 'E = 1', d: 'ΔQ = ΔP. Perubahan jumlah sebanding dengan perubahan harga.', c: 'Jarang ditemui di dunia nyata; dipakai sebagai batas teori.', ln: [34, 20, 124, 100] },
    { t: 'Inelastis sempurna', e: 'E = 0', d: 'Jumlah tetap berapa pun harganya. Garis tegak.', c: 'Obat penyelamat nyawa tertentu.', ln: [86, 8, 86, 100] },
    { t: 'Elastis sempurna', e: 'E = ~', d: 'Jumlah berubah tanpa batas pada satu harga. Garis datar.', c: 'Produk di pasar persaingan sempurna, saat harga ditetapkan pasar.', ln: [24, 54, 150, 54] }
  ];
  function curveSvg(line, supply, color) {
    let [x1, y1, x2, y2] = line;
    if (supply && y1 !== y2 && x1 !== x2) { y1 = 108 - y1; y2 = 108 - y2; }
    const ink = token('--navy', '#3a0e19'), muted = token('--muted', '#6e5d5f');
    return `<svg viewBox="0 0 160 116" role="img" aria-label="Grafik kurva ${supply ? 'penawaran' : 'permintaan'}">
      <path d="M24 6V102H152" fill="none" stroke="${ink}" stroke-width="1.6"/>
      <text x="28" y="14" font-size="9" fill="${muted}">P</text><text x="146" y="113" font-size="9" fill="${muted}">Q</text>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>
    </svg>`;
  }
  function renderGallery() {
    const demandColor = token('--blue', '#7b1e2b'), supplyColor = token('--orange', '#e9b44c');
    $('#esGallery').innerHTML = curves.map(curve => `
      <article class="es-g-card">
        <h3>${curve.t} (${curve.e})</h3><div class="es-g-desc">${curve.d}</div>
        <div class="es-g-pair">
          <figure>${curveSvg(curve.ln, false, demandColor)}<figcaption>Permintaan</figcaption></figure>
          <figure>${curveSvg(curve.ln, true, supplyColor)}<figcaption>Penawaran</figcaption></figure>
        </div>
        <p><b>Contoh:</b> ${curve.c}</p>
      </article>`).join('');
  }

  /* ---------------------- INISIALISASI ------------------------ */
  updatePrice(true);
  renderCross();
  renderGallery();
  window.addEventListener('resize', () => {
    if ($('#es-t-harga').classList.contains('active')) drawPriceChart();
  });
  // Dipanggil oleh navigasi Materi Konsep Ekonomi ketika halaman Elastisitas dibuka.
  window.elasticView = () => requestAnimationFrame(() => {
    if ($('#es-t-harga').classList.contains('active')) drawPriceChart();
  });
})();
