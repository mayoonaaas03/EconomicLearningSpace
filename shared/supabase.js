
'use strict';

/* =====================================================================
   supabase.js
   - Koneksi Supabase
   - Login dan kode akses
   - Baca dan tulis data
   - Upload dan akses file
   - Sinkronisasi antarperangkat
   ===================================================================== */

/* KONFIGURASI SUPABASE */
const SUPABASE_URL = 'https://xblfehqoivcomctmazcp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_DDTK7rSJOTkPXdszsK8XRw_RsoLvE2y';

/* STORAGE */
const BUCKET = 'econview-files';
const VIDEO_BUCKET = 'econview-videos';

const sb = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    }
  }
);

/* PEMETAAN TABEL */
const FILE_COLS = {
  id: '',
  t: '',
  d: '',
  name: '',
  file_path: ''
};

const TABLES = {
  ev_materi: {
    table: 'materi',
    cols: {
      id: '',
      bab: '',
      t: '',
      d: '',
      poin: '',
      rumus: '',
      contoh: '',
      sim: 0
    }
  },

  ev_soal: {
    table: 'soal',
    cols: {
      id: '',
      bab: '',
      jenis: 'pg',
      q: '',
      opts: '',
      key: '',
      qd: '',
      qs: '',
      ai: 0
    }
  },

  ev_modul: {
    table: 'modul',
    cols: FILE_COLS
  },

  ev_ppt: {
    table: 'ppt',
    cols: FILE_COLS
  },

  ev_links: {
    table: 'links',
    cols: {
      id: '',
      n: '',
      u: ''
    }
  },

  /* VIDEO PEMBELAJARAN */
  ev_video: {
    table: 'video_pembelajaran',
    cols: {
      id: '',
      title: '',
      topic: '',
      description: '',
      source: 'youtube',
      youtube_id: '',
      file_path: '',
      file_name: '',
      mime_type: '',
      size_bytes: 0,
      created_at: ''
    }
  }
};

/* MEMILIH STORAGE BERDASARKAN FITUR */
function getBucket(k) {
  return k === 'ev_video' ? VIDEO_BUCKET : BUCKET;
}

function getBucketFromPath(path) {
  return String(path || '').startsWith('ev_video/')
    ? VIDEO_BUCKET
    : BUCKET;
}

/* DATABASE MANAGER */
const DBX = {

  cache: {
    ev_materi: [],
    ev_soal: [],
    ev_modul: [],
    ev_ppt: [],
    ev_links: [],
    ev_video: []
  },

  pending: 0,

  hooks: {
    error: () => {},
    lock: () => {},
    refresh: () => {}
  },

  /* MERAPIKAN DATA */
  norm(k, row) {
    const T = TABLES[k];

    if (!T || !row) {
      throw new Error('Tabel atau data tidak ditemukan.');
    }

    const out = {};

    Object.entries(T.cols).forEach(([c, def]) => {
      let v = row[c];

      if (v === undefined || v === null) {
        v = def;
      }

      out[c] = typeof def === 'number'
        ? Number(v) || 0
        : String(v);
    });

    return out;
  },

  /* =====================================================
     LOGIN
     ===================================================== */

  async login(email, password, kode) {
    const generic = 'Email, password, atau kode akses salah.';

    let r;

    try {
      r = await sb.auth.signInWithPassword({
        email: email.trim(),
        password
      });
    } catch (e) {
      return {
        ok: false,
        msg: 'Tidak dapat terhubung ke server. Periksa koneksi internet.'
      };
    }

    if (r.error) {
      if (r.error.name === 'AuthRetryableFetchError') {
        return {
          ok: false,
          msg: 'Tidak dapat terhubung ke server. Periksa koneksi internet.'
        };
      }

      return {
        ok: false,
        msg: generic
      };
    }

    const v = await sb.rpc('verify_access_code', {
      kode: String(kode)
    });

    if (v.error) {
      await sb.auth.signOut();

      const m = String(v.error.message || '');

      return {
        ok: false,
        msg: m.includes('Terlalu banyak')
          ? 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'
          : generic
      };
    }

    if (v.data !== true) {
      await sb.auth.signOut();

      return {
        ok: false,
        msg: generic
      };
    }

    return {
      ok: true
    };
  },

  /* CEK AKSES */
  async hasAccess() {
    try {
      const { data } = await sb.auth.getSession();

      if (!data.session) {
        return false;
      }

      const v = await sb.rpc('is_verified');

      if (v.error || v.data !== true) {
        await sb.auth.signOut();
        return false;
      }

      return true;

    } catch (e) {
      return false;
    }
  },

  /* LOGOUT */
  async logout() {
    try {
      await sb.removeAllChannels();
    } catch (e) {}

    try {
      await sb.auth.signOut();
    } catch (e) {}

    Object.keys(this.cache).forEach(k => {
      this.cache[k] = [];
    });
  },

  /* =====================================================
     MEMBACA DATA
     ===================================================== */

  async loadAll() {
    if (!(await this.hasAccess())) {
      this.hooks.lock('Sesi berakhir. Silakan masuk lagi.');
      return false;
    }

    let changed = false;

    try {
      const res = await Promise.all(
        Object.entries(TABLES).map(async ([k, T]) => {

          const { data, error } = await sb
            .from(T.table)
            .select('*')
            .order('seq', { ascending: true });

          if (error) {
            throw error;
          }

          return [
            k,
            data.map(r => this.norm(k, r))
          ];
        })
      );

      res.forEach(([k, rows]) => {
        if (
          JSON.stringify(rows) !==
          JSON.stringify(this.cache[k])
        ) {
          this.cache[k] = rows;
          changed = true;
        }
      });

      return changed;

    } catch (e) {
      this.hooks.error(
        'Gagal mengambil data: ' + (e.message || e)
      );

      return false;
    }
  },

  /* =====================================================
     MENYIMPAN DATA
     ===================================================== */

  save(k, next) {
    const T = TABLES[k];

    /* Validasi */
    if (!T || !Array.isArray(next)) {
      this.hooks.error('Data atau tabel tidak ditemukan.');
      return Promise.resolve(false);
    }

    const old = this.cache[k] || [];

    const oldMap = new Map(
      old.map(r => [r.id, r])
    );

    const nextN = next.map(r => this.norm(k, r));

    const ids = new Set(
      nextN.map(r => r.id)
    );

    /* Data baru atau berubah */
    const up = nextN.filter(r => {
      const o = oldMap.get(r.id);

      return !o ||
        JSON.stringify(o) !== JSON.stringify(r);
    });

    /* Data yang dihapus */
    const gone = old.filter(r => !ids.has(r.id));

    /* Perbarui cache */
    this.cache[k] = nextN;

    this.pending++;

    return (async () => {

      try {

        /* SIMPAN / UPDATE */
        if (up.length) {
          const { error } = await sb
            .from(T.table)
            .upsert(up);

          if (error) {
            throw error;
          }
        }

        /* HAPUS DATA */
        if (gone.length) {
          const { error } = await sb
            .from(T.table)
            .delete()
            .in(
              'id',
              gone.map(r => r.id)
            );

          if (error) {
            throw error;
          }

          /* HAPUS FILE DARI STORAGE */
          const groups = {};

          gone.forEach(r => {
            if (!r.file_path) return;

            const bucket = getBucketFromPath(r.file_path);

            if (!groups[bucket]) {
              groups[bucket] = [];
            }

            groups[bucket].push(r.file_path);
          });

          for (const [bucket, files] of Object.entries(groups)) {
            const { error: storageError } = await sb
              .storage
              .from(bucket)
              .remove(files);

            if (storageError) {
              throw storageError;
            }
          }
        }

        return true;

      } catch (e) {

        const denied = e && (
          e.code === '42501' ||
          /row-level security|JWT/i.test(e.message || '')
        );

        this.hooks.error(
          denied
            ? 'Sesi berakhir atau akses ditolak. Silakan masuk lagi.'
            : 'Perubahan gagal disimpan: ' + (e.message || e)
        );

        if (denied) {
          this.hooks.lock(
            'Sesi berakhir. Silakan masuk lagi.'
          );
        } else {
          try {
            await this.loadAll();
            this.hooks.refresh();
          } catch (e2) {}
        }

        return false;

      } finally {
        this.pending--;
      }

    })();
  },

  /* =====================================================
     UPLOAD FILE
     ===================================================== */

  async uploadFile(k, file) {
    if (!file) {
      throw new Error('File tidak ditemukan.');
    }

    const ext = (
      file.name.split('.').pop() || 'bin'
    )
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    const path =
      `${k}/${Date.now().toString(36)}` +
      `${Math.random().toString(36).slice(2, 6)}.${ext}`;

    const bucket = getBucket(k);

    const { error } = await sb
      .storage
      .from(bucket)
      .upload(path, file, {
        contentType: file.type || 'application/octet-stream',
        upsert: false
      });

    if (error) {
      throw error;
    }

    return path;
  },

  /* =====================================================
     MEMBUAT SIGNED URL
     ===================================================== */

  async signedUrl(path) {
    const bucket = getBucketFromPath(path);

    const { data, error } = await sb
      .storage
      .from(bucket)
      .createSignedUrl(path, 300);

    if (error) {
      throw error;
    }

    return data.signedUrl;
  },

  /* =====================================================
     REALTIME
     ===================================================== */

  subscribe(onChange) {
    try {
      sb
        .channel('econview-sync')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public'
          },
          () => {
            onChange();
          }
        )
        .subscribe();

    } catch (e) {
      /* Sinkronisasi berkala dapat digunakan sebagai alternatif */
    }
  }

};
