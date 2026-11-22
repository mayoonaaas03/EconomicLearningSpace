'use strict';
renderNavbar('beranda');

function renderHome() {
  const list = matList();
  $('#homeList').innerHTML = list.length
    ? list.map(x => `
        <a class="topic" href="../materi%20konsep%20ekonomi/mke.html?id=${encodeURIComponent(x.id)}">
          <span>${esc(x.t)}</span>
          ${x.sim ? '<span class="tag">Ada simulasi</span>' : ''}
        </a>
      `).join('')
    : '<p class="empty">Belum ada materi.</p>';
}

function runSearch(q) {
  q = String(q || '').trim().toLowerCase();
  if (!q) return;
  const m = matList().filter(x => (x.t + ' ' + x.d).toLowerCase().includes(q));
  const s = soalList().filter(x => x.q.toLowerCase().includes(q));

  const rows =
    m.map(x => `
      <div class="result">
        <span class="tag">Materi</span>
        <b class="result-text">${esc(x.t)}</b>
        <a class="btn small primary" href="../materi%20konsep%20ekonomi/mke.html?id=${encodeURIComponent(x.id)}">Buka</a>
      </div>
    `).join('') +
    s.map(x => `
      <div class="result">
        <span class="tag">Soal</span>
        <span class="result-text">${esc(x.q.slice(0, 100))}</span>
        <a class="btn small primary" href="../bankosal/bo.html?tab=soal">Ke Bank Soal</a>
      </div>
    `).join('');

  const total = m.length + s.length;
  $('#hasil').innerHTML = rows || '<p class="empty">Tidak ada hasil. Coba kata kunci lain.</p>';
  $('#hasilInfo').textContent = total
    ? `${total} hasil untuk \u201C${q}\u201D`
    : `Pencarian \u201C${q}\u201D`;

  $('#p-home').classList.remove('active');
  $('#p-hasil').classList.add('active');
  if ($('#search')) $('#search').value = q;
}

$('#btnCloseSearch').onclick = () => {
  $('#p-hasil').classList.remove('active');
  $('#p-home').classList.add('active');
  history.replaceState(null, '', 'beranda.html');
};

initProtectedPage(() => {
  renderHome();
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  if (q) runSearch(q);
});

/* ===== Animasi grafik hero: permintaan bergeser ke kanan, E berpindah =====
   Murni visual. Geometri: D: y = 40 + k(x - 60 - dx), S: y = 220 - k(x - 60), k = 180/260.
   Titik potong: x = 190 + dx/2, y = 130 - k*dx/2. */
(function heroShift() {
  const dem = document.getElementById('hDemand');
  if (!dem) return;
  const dot = document.getElementById('hDot'), ring = document.getElementById('hRing'),
    guide = document.getElementById('hGuide'), q = document.getElementById('hQ'),
    ghost = document.getElementById('hGhost'), cap = document.getElementById('heroCap');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const k = 180 / 260, DX = 64;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function set(dx) {
    const ex = 190 + dx / 2, ey = 130 - k * dx / 2;
    dem.setAttribute('d', `M${60 + dx} 40L${320 + dx} 220`);
    dot.setAttribute('cx', ex); dot.setAttribute('cy', ey);
    ring.setAttribute('cx', ex); ring.setAttribute('cy', ey);
    guide.setAttribute('d', `M36 ${ey}H${ex}V260`);
    q.setAttribute('x', ex);
  }
  const TEXT = ['Keseimbangan pasar: Qd = Qs', 'Pendapatan naik: kurva permintaan bergeser ke kanan'];
  let raf, t0, phase = 0;
  const HOLD = 2800, MOVE = 1700;
  function frame(ts) {
    if (!t0) t0 = ts;
    const el = ts - t0;
    if (phase === 0 && el > HOLD) { phase = 1; t0 = ts; ghost.style.opacity = 1; cap.textContent = TEXT[1]; return raf = requestAnimationFrame(frame); }
    if (phase === 1) { const p = Math.min(1, el / MOVE); set(DX * ease(p)); if (p === 1) { phase = 2; t0 = ts; } }
    else if (phase === 2 && el > HOLD) { phase = 3; t0 = ts; cap.textContent = TEXT[0]; }
    else if (phase === 3) { const p = Math.min(1, el / MOVE); set(DX * (1 - ease(p))); if (p === 1) { phase = 0; t0 = ts; ghost.style.opacity = 0; } }
    raf = requestAnimationFrame(frame);
  }
  // mulai setelah grafik selesai tergambar; berhenti saat tab tidak terlihat
  const start = () => { cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(frame); };
  setTimeout(start, 2400);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else start(); });
})();
