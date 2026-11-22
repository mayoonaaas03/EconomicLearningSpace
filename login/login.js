'use strict';
const $ = s => document.querySelector(s);

// Jika sudah punya sesi & kode akses valid, langsung masuk ke Beranda
DBX.hasAccess().then(ok => {
  if (ok) {
    window.location.href = 'beranda/beranda.html';
  } else {
    document.body.classList.remove('checking');
  }
});

// Tampilkan / sembunyikan password
$('#lgToggle').onclick = () => {
  const p = $('#lgPass'), show = p.type === 'password';
  p.type = show ? 'text' : 'password';
  $('#lgToggle').textContent = show ? 'Sembunyikan' : 'Tampilkan';
  $('#lgToggle').setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
};

// Kode akses: hanya angka, maksimal 6 digit
$('#lgCode').addEventListener('input', e => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
});

// Hapus tanda error pada kolom begitu pengguna mulai mengetik ulang
['#lgEmail', '#lgPass', '#lgCode'].forEach(id => {
  $(id).addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
});

function showError(msg, field) {
  const err = $('#lgErr');
  err.textContent = msg;
  err.hidden = false;
  if (field) {
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  }
}

$('#loginForm').onsubmit = async e => {
  e.preventDefault();
  const err = $('#lgErr'), btn = $('#lgBtn');
  const emailEl = $('#lgEmail'), passEl = $('#lgPass'), codeEl = $('#lgCode');
  const email = emailEl.value.trim(), code = codeEl.value;
  err.hidden = true;
  [emailEl, passEl, codeEl].forEach(el => el.removeAttribute('aria-invalid'));

  // Validasi input sebelum dikirim
  if (!email) return showError('Email wajib diisi.', emailEl);
  if (!emailEl.checkValidity()) return showError('Format email belum benar. Contoh: nama@sekolah.sch.id', emailEl);
  if (!passEl.value) return showError('Password wajib diisi.', passEl);
  if (!/^\d{6}$/.test(code)) return showError('Kode akses harus tepat 6 digit angka.', codeEl);

  btn.disabled = true;
  $('#lgSpin').hidden = false;
  $('#lgTxt').textContent = 'Memeriksa...';

  let r;
  try {
    r = await DBX.login(email, passEl.value, code);
  } catch (_) {
    r = { ok: false, msg: 'Tidak dapat terhubung. Periksa koneksi internet lalu coba lagi.' };
  }

  btn.disabled = false;
  $('#lgSpin').hidden = true;
  $('#lgTxt').textContent = 'Masuk';

  if (!r.ok) {
    codeEl.value = '';
    showError(r.msg, codeEl);
    return;
  }

  passEl.value = '';
  codeEl.value = '';
  window.location.href = 'beranda/beranda.html';
};
