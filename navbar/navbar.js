'use strict';
/* =====================================================================
   navbar/navbar.js : Sidebar (desktop) / tab bawah (HP) dan Topbar,
   dipakai semua halaman. Panggil renderNavbar('kunci-halaman').
   ===================================================================== */
/* ---------------------------------------------------------------------
   IDENTITAS SEKOLAH (ganti di sini saja)
   name : nama sekolah yang tampil di header
   logo : lokasi file logo (relatif dari folder halaman, jadi diawali ../)
          Logo tampil menggantikan huruf "E" di sidebar (laptop) dan di
          pojok kiri header (HP). Ganti file econview/assets/logo-sekolah.jpg
          atau ubah alamat di bawah bila nama file logonya berbeda.
   --------------------------------------------------------------------- */
const SCHOOL = {
  name: 'SMA NEGERI 1 PURBALINGGA',
  logo: '../assets/logo-sekolah.jpg'
};

function renderNavbar(activeKey) {
  const sidebarEl = document.getElementById('sidebar-container');
  const topbarEl = document.getElementById('topbar-container');

  const menus = [
    { key: 'beranda', label: 'Beranda', short: 'Beranda', href: '../beranda/beranda.html',
      icon: '<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1H4a1 1 0 01-1-1z" />' },
    { key: 'materi', label: 'Materi Konsep Ekonomi', short: 'Materi', href: '../materi%20konsep%20ekonomi/mke.html',
      icon: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13" />' },
    { key: 'teaching', label: 'Teaching Mode', short: 'Mengajar', href: '../teacingmode/tm.html',
      icon: '<path d="M3 4h18v12H3zM8 20h8M12 16v4" />' },
    { key: 'banksoal', label: 'Bank Soal', short: 'Soal', href: '../bankosal/bo.html',
      icon: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />' }
  ];
  const current = menus.find(m => m.key === activeKey);

  if (sidebarEl) {
    sidebarEl.innerHTML = `
      <aside class="sidebar" id="sidebar">
        <a class="brand" href="../beranda/beranda.html">
          <span class="logo school-mark" aria-hidden="true"><img data-school-logo alt="" /></span>
          <div><b>ELS</b><small>Economic Learning Space</small></div>
        </a>
        <nav aria-label="Menu utama">
          ${menus.map((m, i) => `
            <a class="nav ${m.key === activeKey ? 'active' : ''}" href="${m.href}"${m.key === activeKey ? ' aria-current="page"' : ''}>
              <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${m.icon}</svg>
              <span class="lb-full">${m.label}</span><span class="lb-short">${m.short}</span>
              <span class="nav-no" aria-hidden="true">0${i + 1}</span>
            </a>`).join('')}
        </nav>
        <p class="side-note"> </p>
      </aside>`;
  }

  if (topbarEl) {
    topbarEl.innerHTML = `
      <header class="topbar">
        <a class="logo mbrand school-mark" href="../beranda/beranda.html" aria-label="EconView, ke Beranda"><img data-school-logo alt="" /></a>
        <div class="school" id="school">
          <span class="school-name" id="schoolName"></span>
        </div>
        <button class="btn small" id="back" hidden>Kembali</button>
        <span class="top-title">${current ? current.label : ''}</span>
        <label class="search">
          <span class="sr">Cari materi atau soal</span>
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input id="search" type="search" placeholder="Cari materi atau soal, lalu tekan Enter" />
          <kbd aria-hidden="true">/</kbd>
        </label>
        <button class="btn small quiet" id="logout">Keluar</button>
      </header>`;
  }

  // Identitas sekolah: isi dari konfigurasi SCHOOL di atas
  document.querySelectorAll('[data-school-logo]').forEach(img => {
    img.src = SCHOOL.logo;
    img.alt = 'Logo ' + SCHOOL.name;
    img.onerror = () => {                               // file logo tidak ditemukan: kembali ke huruf "E"
      const box = img.parentElement;
      box.classList.remove('school-mark');
      box.textContent = 'E';
    };
  });
  const schoolEl = document.getElementById('school');
  if (schoolEl) {
    document.getElementById('schoolName').textContent = SCHOOL.name;
    schoolEl.title = SCHOOL.name;                       // nama lengkap saat kursor diarahkan bila terpotong
  }

  // Pencarian global: arahkan ke beranda dengan ?q=...
  const searchInput = document.getElementById('search');
  if (searchInput) {
    searchInput.onkeydown = e => {
      if (e.key === 'Enter') {
        const q = e.target.value.trim();
        if (q) window.location.href = `../beranda/beranda.html?q=${encodeURIComponent(q)}`;
      }
    };
    // Tekan "/" di mana saja untuk langsung mencari
    document.addEventListener('keydown', e => {
      const tag = (document.activeElement || {}).tagName;
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag) && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }

  const logoutBtn = document.getElementById('logout');
  if (logoutBtn) {
    logoutBtn.onclick = async () => {
      await DBX.logout();
      window.location.href = '../index.html';
    };
  }
}
