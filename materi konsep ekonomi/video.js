'use strict';

/* ================================================================
   VIDEO PEMBELAJARAN — YouTube + unggahan video pribadi
   Metadata disimpan di tabel video_pembelajaran.
   File video disimpan privat di bucket econview-videos.
   ================================================================ */
const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'mov', 'm4v'];
let videoRenderToken = 0;

const videoBytes = n => {
  if (!n) return '—';
  return n >= 1024 * 1024
    ? `${(n / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
    : `${Math.max(1, Math.round(n / 1024))} KB`;
};

function parseYouTubeId(raw) {
  try {
    const url = new URL(String(raw || '').trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0] || '';
    else if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      id = url.searchParams.get('v') || '';
      if (!id) {
        const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/i);
        if (match) id = match[1];
      }
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
  } catch (e) { return ''; }
}

function openVideoDialog(html, onReady) {
  const body = document.querySelector('#dlgBody');
  const dlg = document.querySelector('#dlg');
  if (!body || !dlg) return;
  body.innerHTML = html;
  dlg.showModal();
  if (onReady) onReady();
}

function videoFormError(form, message) {
  const err = form.querySelector('.video-form-error');
  if (!err) return;
  err.textContent = message;
  err.hidden = !message;
}

function openYouTubeForm() {
  openVideoDialog(`
    <div class="video-form-head"><span class="video-form-icon">YT</span><div><h3>Tambahkan video YouTube</h3><p>Masukkan tautan video agar dapat diputar langsung dari perpustakaan ELS.</p></div></div>
    <form id="videoYoutubeForm" class="video-form">
      <label>Judul video<input name="title" maxlength="140" placeholder="Contoh: Permintaan dan Penawaran" required /></label>
      <label>Topik ekonomi<input name="topic" maxlength="80" placeholder="Contoh: Pasar dan Harga" /></label>
      <label>Deskripsi singkat<textarea name="description" rows="3" maxlength="500" placeholder="Ringkasan isi video..."></textarea></label>
      <label>Tautan YouTube<input name="url" type="url" placeholder="https://www.youtube.com/watch?v=..." required /></label>
      <div class="video-search-help"><label for="videoYtKeyword">Belum menemukan video?</label><div class="video-inline-search"><input id="videoYtKeyword" type="search" placeholder="Cari topik video di YouTube..." /><button class="btn" type="button" data-vact="search-youtube-dialog">Cari</button></div></div>
      <p class="video-form-error err" role="alert" hidden></p>
      <div class="row"><button class="btn primary" type="submit">Simpan video</button><button class="btn" type="button" data-vact="close-dialog">Batal</button></div>
    </form>
  `, () => {
    const form = document.querySelector('#videoYoutubeForm');
    form.onsubmit = async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const youtubeId = parseYouTubeId(data.url);
      if (!youtubeId) return videoFormError(form, 'Tautan tidak dikenali. Gunakan URL video YouTube, youtu.be, Shorts, atau Live.');
      const title = String(data.title || '').trim();
      if (!title) return videoFormError(form, 'Judul video wajib diisi.');
      const row = {
        id: uid(), title, topic: String(data.topic || '').trim(),
        description: String(data.description || '').trim(), source: 'youtube',
        youtube_id: youtubeId, file_path: '', file_name: '', mime_type: '',
        size_bytes: 0, created_at: new Date().toISOString()
      };
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true; submit.textContent = 'Menyimpan...';
      const next = LS.get('ev_video', []); next.push(row);
      const ok = await DBX.save('ev_video', next);
      if (!ok) {
        submit.disabled = false; submit.textContent = 'Simpan video';
        return videoFormError(form, 'Video belum tersimpan. Periksa koneksi dan konfigurasi database, lalu coba lagi.');
      }
      document.querySelector('#dlg').close();
      if (window.evToast) window.evToast('Video YouTube tersimpan', 'ok');
      renderVideoLibrary();
    };
  });
}

function openUploadForm() {
  openVideoDialog(`
    <div class="video-form-head"><span class="video-form-icon upload">UP</span><div><h3>Upload video sendiri</h3><p>Unggah video pembelajaran ke penyimpanan privat ELS.</p></div></div>
    <form id="videoUploadForm" class="video-form">
      <label>Judul video<input name="title" maxlength="140" placeholder="Contoh: Praktik Menghitung Elastisitas" required /></label>
      <label>Topik ekonomi<input name="topic" maxlength="80" placeholder="Contoh: Elastisitas" /></label>
      <label>Deskripsi singkat<textarea name="description" rows="3" maxlength="500" placeholder="Ringkasan isi video..."></textarea></label>
      <label class="video-file-pick">Pilih file video<input id="videoUploadFile" name="file" type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.webm,.mov,.m4v" required /><small>MP4, WebM, MOV atau M4V · Maksimal 100 MB per file. MP4 paling disarankan.</small></label>
      <div class="video-file-info" id="videoFileInfo">Belum ada file yang dipilih.</div>
      <div class="video-upload-progress" id="videoUploadProgressWrap" hidden><div class="video-progress-top"><b id="videoUploadStatus">Menyiapkan unggahan...</b><span id="videoUploadPercent">0%</span></div><progress id="videoUploadProgress" max="100" value="0"></progress><small>Unggahan menggunakan transfer bertahap agar lebih stabil untuk file besar.</small></div>
      <p class="video-form-error err" role="alert" hidden></p>
      <div class="row"><button class="btn primary" type="submit">Upload video</button><button class="btn" type="button" data-vact="close-dialog">Batal</button></div>
    </form>
  `, () => {
    const form = document.querySelector('#videoUploadForm');
    const fileInput = document.querySelector('#videoUploadFile');
    const fileInfo = document.querySelector('#videoFileInfo');
    const progressWrap = document.querySelector('#videoUploadProgressWrap');
    const progress = document.querySelector('#videoUploadProgress');
    const status = document.querySelector('#videoUploadStatus');
    const percent = document.querySelector('#videoUploadPercent');
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      fileInfo.textContent = file ? `${file.name} · ${videoBytes(file.size)}` : 'Belum ada file yang dipilih.';
      videoFormError(form, '');
    });
    form.onsubmit = async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const file = fileInput.files[0];
      if (!file) return videoFormError(form, 'Pilih file video terlebih dahulu.');
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (!VIDEO_EXTENSIONS.includes(ext)) return videoFormError(form, 'Format video harus MP4, WebM, MOV, atau M4V.');
      if (file.size > VIDEO_MAX_BYTES) return videoFormError(form, 'Ukuran video melebihi batas 100 MB. Pilih file yang lebih kecil.');
      if (!file.size) return videoFormError(form, 'File video kosong atau tidak terbaca.');
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true; submit.textContent = 'Mengunggah...';
      fileInput.disabled = true;
      progressWrap.hidden = false;
      status.textContent = 'Mengunggah video...';
      try {
        const path = await DBX.uploadVideo(file, (uploaded, total) => {
          const pct = total ? Math.min(100, Math.round(uploaded / total * 100)) : 0;
          progress.value = pct; percent.textContent = `${pct}%`;
          status.textContent = `Mengunggah ${videoBytes(uploaded)} dari ${videoBytes(total)}`;
        });
        status.textContent = 'Menyimpan informasi video...';
        const row = {
          id: uid(), title: String(data.title || '').trim(),
          topic: String(data.topic || '').trim(),
          description: String(data.description || '').trim(), source: 'upload',
          youtube_id: '', file_path: path, file_name: file.name,
          mime_type: file.type || 'video/mp4', size_bytes: file.size,
          created_at: new Date().toISOString()
        };
        const next = LS.get('ev_video', []); next.push(row);
        const ok = await DBX.save('ev_video', next);
        if (!ok) {
          await sb.storage.from('econview-videos').remove([path]);
          throw new Error('File sudah terunggah, tetapi data videonya gagal disimpan. Coba unggah kembali.');
        }
        progress.value = 100; percent.textContent = '100%'; status.textContent = 'Selesai';
        document.querySelector('#dlg').close();
        if (window.evToast) window.evToast('Video berhasil diunggah', 'ok');
        renderVideoLibrary();
      } catch (error) {
        submit.disabled = false; submit.textContent = 'Coba upload lagi';
        fileInput.disabled = false;
        videoFormError(form, `Gagal mengunggah video: ${error.message || error}`);
        status.textContent = 'Unggahan belum selesai';
      }
    };
  });
}

async function renderVideoLibrary() {
  const host = document.querySelector('#videoList');
  if (!host) return;
  const token = ++videoRenderToken;
  if (DBX.videoTableReady === false) {
    const count = document.querySelector('#videoCount');
    if (count) count.textContent = 'Fitur video belum diaktifkan pada database.';
    host.innerHTML = `<div class="video-setup-alert"><b>Aktivasi database diperlukan</b><p>Jalankan file <code>3-video-pembelajaran.sql</code> melalui Supabase Dashboard → SQL Editor, lalu muat ulang halaman ini.</p></div>`;
    document.querySelectorAll('#p-video [data-vact="add-youtube"], #p-video [data-vact="upload"]').forEach(button => { button.disabled = true; });
    return;
  }
  document.querySelectorAll('#p-video [data-vact="add-youtube"], #p-video [data-vact="upload"]').forEach(button => { button.disabled = false; });
  const query = (document.querySelector('#videoSearch')?.value || '').trim().toLowerCase();
  const source = document.querySelector('#videoSourceFilter')?.value || 'all';
  const all = LS.get('ev_video', []).slice().reverse();
  const list = all.filter(item => {
    const matchesSource = source === 'all' || item.source === source;
    const haystack = `${item.title} ${item.topic} ${item.description}`.toLowerCase();
    return matchesSource && (!query || haystack.includes(query));
  });
  const count = document.querySelector('#videoCount');
  if (count) count.textContent = `${list.length} video ditampilkan · ${all.length} video tersimpan`;
  if (!list.length) {
    host.innerHTML = `<div class="video-empty"><span>▶</span><h3>${all.length ? 'Video tidak ditemukan' : 'Belum ada video pembelajaran'}</h3><p>${all.length ? 'Coba ubah kata pencarian atau filter sumber video.' : 'Tambahkan video YouTube atau unggah video pembelajaran sendiri untuk mulai membangun perpustakaan kelas.'}</p><div class="row"><button class="btn" type="button" data-vact="add-youtube">Tambah dari YouTube</button><button class="btn primary" type="button" data-vact="upload">Upload video</button></div></div>`;
    return;
  }
  host.innerHTML = '<div class="empty">Menyiapkan pemutar video...</div>';
  const cards = await Promise.all(list.map(async item => {
    let player = '';
    if (item.source === 'youtube' && item.youtube_id) {
      player = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.youtube_id)}?rel=0" title="${esc(item.title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    } else if (item.source === 'upload' && item.file_path) {
      try {
        const url = await DBX.signedVideoUrl(item.file_path);
        player = `<video controls preload="metadata" playsinline src="${esc(url)}"><p>Browser tidak mendukung pemutar video ini.</p></video>`;
      } catch (error) {
        player = `<div class="video-player-error">Video tidak dapat dimuat. Periksa akses penyimpanan atau unggah ulang file ini.</div>`;
      }
    } else {
      player = `<div class="video-player-error">Sumber video tidak lengkap.</div>`;
    }
    const sourceLabel = item.source === 'youtube' ? 'YouTube' : 'Video saya';
    const detail = item.source === 'upload' ? `${esc(item.file_name || 'Video lokal')} · ${videoBytes(item.size_bytes)}` : 'Diputar melalui YouTube';
    return `<article class="video-card">
      <div class="video-player">${player}</div>
      <div class="video-card-content">
        <div class="video-card-tags"><span class="video-source-tag ${item.source === 'youtube' ? 'youtube' : 'local'}">${sourceLabel}</span>${item.topic ? `<span class="video-topic-tag">${esc(item.topic)}</span>` : ''}</div>
        <h4>${esc(item.title)}</h4>
        ${item.description ? `<p>${esc(item.description)}</p>` : '<p class="video-no-desc">Belum ada deskripsi.</p>'}
        <div class="video-card-bottom"><small>${detail}</small><button class="btn small" type="button" data-vact="delete" data-id="${esc(item.id)}">Hapus</button></div>
      </div>
    </article>`;
  }));
  if (token === videoRenderToken) host.innerHTML = cards.join('');
}

function searchYouTube(query) {
  const q = String(query || '').trim();
  if (!q) return;
  window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, '_blank', 'noopener,noreferrer');
}

async function deleteVideo(id) {
  const item = LS.get('ev_video', []).find(v => v.id === id);
  if (!item || !confirm(`Hapus video "${item.title}" dari perpustakaan ELS?${item.source === 'upload' ? '\nFile video di penyimpanan juga akan dihapus.' : ''}`)) return;
  const next = LS.get('ev_video', []).filter(v => v.id !== id);
  const ok = await DBX.save('ev_video', next);
  if (ok) {
    if (window.evToast) window.evToast('Video dihapus', 'ok');
    renderVideoLibrary();
  }
}

window.renderVideoLibrary = renderVideoLibrary;

document.addEventListener('click', e => {
  const button = e.target.closest('[data-vact]');
  if (!button) return;
  const action = button.dataset.vact;
  if (action === 'add-youtube') openYouTubeForm();
  else if (action === 'upload') openUploadForm();
  else if (action === 'close-dialog') document.querySelector('#dlg')?.close();
  else if (action === 'refresh') renderVideoLibrary();
  else if (action === 'delete') deleteVideo(button.dataset.id);
  else if (action === 'search-youtube') searchYouTube(document.querySelector('#ytSearchQuery')?.value);
  else if (action === 'search-youtube-dialog') searchYouTube(document.querySelector('#videoYtKeyword')?.value);
});

document.querySelector('#videoSearch')?.addEventListener('input', renderVideoLibrary);
document.querySelector('#videoSourceFilter')?.addEventListener('change', renderVideoLibrary);
document.querySelector('#ytSearchQuery')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); searchYouTube(e.currentTarget.value); }
});
