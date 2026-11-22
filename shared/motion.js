'use strict';
/* =====================================================================
   shared/motion.js : gerak ringan yang dipakai semua halaman.
   Tanpa library. Semua fitur mati otomatis bila pengguna memilih
   "reduced motion".  Isi: scroll reveal, tilt 3D halus, toast, transisi
   keluar halaman.
   ===================================================================== */
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ----- Toast: window.evToast('Pesan', 'ok' | 'bad') ----- */
  let toastEl, toastTimer;
  window.evToast = function (msg, kind) {
    if (!msg) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.classList.remove('show'); }, 2200);
  };

  /* ----- Scroll reveal: hanya untuk elemen [data-reveal] di bawah layar ----- */
  function initReveal() {
    const els = [...document.querySelectorAll('[data-reveal]')];
    if (!els.length || reduce || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el, i) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // sudah terlihat: biarkan
      el.style.setProperty('--rv-delay', (i % 3) * 70 + 'ms');
      el.classList.add('rv');
      io.observe(el);
    });
  }

  /* ----- Tilt 3D: [data-tilt] memiringkan elemen sedikit mengikuti kursor ----- */
  function initTilt() {
    if (reduce || !fine) return;
    const max = 3.5; // derajat, sengaja kecil
    document.addEventListener('pointermove', e => {
      const el = e.target.closest && e.target.closest('[data-tilt]');
      document.querySelectorAll('[data-tilt].tilting').forEach(o => {
        if (o !== el) { o.classList.remove('tilting'); o.style.setProperty('--rx', '0deg'); o.style.setProperty('--ry', '0deg'); }
      });
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      const k = parseFloat(el.dataset.tilt) || max;
      el.classList.add('tilting');
      el.style.setProperty('--ry', (px * k * 2).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-py * k * 2).toFixed(2) + 'deg');
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      document.querySelectorAll('[data-tilt].tilting').forEach(o => { o.classList.remove('tilting'); o.style.setProperty('--rx', '0deg'); o.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ----- Transisi keluar halaman (hanya untuk tautan internal biasa) ----- */
  function initLeave() {
    if (reduce) return;
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(() => { location.href = a.href; }, 130);
    });
    window.addEventListener('pageshow', () => document.body.classList.remove('leaving'));
  }

  /* Elemen menu: beri tilt otomatis */
  function tagMenus() {
    document.querySelectorAll('.grid > button.card.opt').forEach(b => { if (!b.hasAttribute('data-tilt')) b.setAttribute('data-tilt', '2'); });
  }

  const ready = () => { tagMenus(); initReveal(); initTilt(); initLeave(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
