/* RMF PLAY v3.5 | Biblioteca Nuvio & Stremio (Protocolo Addons manifest.json + Conta Stremio) */
(() => {
  'use strict';

  const STORAGE_KEY = 'rmf_nuvio_v1';
  const FALLBACK_POSTER = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png';

  const BACKUP_STREMIO_MANIFEST = 'https://79-182-27-188.sslip.io/manifest.json';

  const DEFAULT_ADDONS = [
    {
      id: 'com.linvo.cinemeta',
      name: 'Cinemeta (Catálogo Oficial Nuvio & Stremio)',
      url: 'https://v3-cinemeta.strem.io/manifest.json',
      enabled: true,
      builtin: true,
      resources: ['catalog', 'meta'],
      types: ['movie', 'series'],
      catalogs: [
        { type: 'movie', id: 'top', name: 'Popular' },
        { type: 'movie', id: 'year', name: 'New' },
        { type: 'movie', id: 'imdbRating', name: 'Featured' },
        { type: 'series', id: 'top', name: 'Popular' },
        { type: 'series', id: 'year', name: 'New' },
        { type: 'series', id: 'imdbRating', name: 'Featured' },
      ],
    },
    {
      id: 'org.stremio.opensubtitlesv3',
      name: 'OpenSubtitles v3 (Legendas PT-BR Oficiais)',
      url: 'https://opensubtitles-v3.strem.io/manifest.json',
      enabled: true,
      builtin: true,
      resources: ['subtitles'],
      types: ['movie', 'series'],
      idPrefixes: ['tt'],
      catalogs: [],
    },
    {
      id: 'rmf.backup.sslip',
      name: 'Link 2 Backup (Stremio TV)',
      url: BACKUP_STREMIO_MANIFEST,
      enabled: true,
      builtin: false,
      needsManifestFetch: true,
      resources: ['catalog', 'meta', 'stream'],
      types: ['tv', 'channel', 'movie', 'series'],
      catalogs: [],
    },
  ];

  const PUBLIC_DOMAIN_PRESET_URL = 'https://caching.stremio.net/publicdomainmovies.now.sh/manifest.json';

  const GENRE_PT = {
    Action: 'Ação',
    Adventure: 'Aventura',
    Animation: 'Animação',
    Biography: 'Documentários',
    Comedy: 'Comédia',
    Crime: 'Suspense',
    Documentary: 'Documentários',
    Drama: 'Drama',
    Family: 'Família',
    Fantasy: 'Fantasia',
    History: 'Documentários',
    Horror: 'Terror',
    Mystery: 'Suspense',
    Romance: 'Romance',
    'Sci-Fi': 'Ficção científica',
    Sport: 'Ação',
    Thriller: 'Suspense',
    War: 'Ação',
    Western: 'Clássicos',
  };

  const GENRE_PT_TO_EN = {
    'Ação': 'Action',
    Aventura: 'Adventure',
    'Animação': 'Animation',
    'Comédia': 'Comedy',
    Drama: 'Drama',
    'Ficção científica': 'Sci-Fi',
    Suspense: 'Thriller',
    Terror: 'Horror',
    Romance: 'Romance',
    Fantasia: 'Fantasy',
    'Documentários': 'Documentary',
    'Família': 'Family',
    'Clássicos': 'Western',
  };

  const GENRE_FEED_EN = ['Action', 'Comedy', 'Drama', 'Animation', 'Horror', 'Sci-Fi', 'Thriller', 'Adventure'];

  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadCfg() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const rawAddons = Array.isArray(parsed.addons) && parsed.addons.length
            ? parsed.addons
            : JSON.parse(JSON.stringify(DEFAULT_ADDONS));
          const addons = rawAddons.filter((a) => a && a.id !== 'org.stremio.watchhub');
          if (!addons.some((a) => a && a.id === 'com.linvo.cinemeta')) {
            addons.unshift(JSON.parse(JSON.stringify(DEFAULT_ADDONS[0])));
          }
          if (!addons.some((a) => a && a.id === 'org.stremio.opensubtitlesv3') && DEFAULT_ADDONS[1]) {
            addons.push(JSON.parse(JSON.stringify(DEFAULT_ADDONS[1])));
          }
          if (localStorage.getItem('rmf_nuvio_migrated_313') !== '1') {
            if (!addons.some((a) => a && (a.url === BACKUP_STREMIO_MANIFEST || a.id === 'rmf.backup.sslip')) && DEFAULT_ADDONS[2]) {
              addons.push(JSON.parse(JSON.stringify(DEFAULT_ADDONS[2])));
            }
            try { localStorage.setItem('rmf_nuvio_migrated_313', '1'); } catch (_) {}
          }
          return {
            enabled: parsed.enabled !== false,
            stremioServerUrl: String(parsed.stremioServerUrl || '').trim().replace(/\/+$/, ''),
            addons,
          };
        }
      }
    } catch (_) {}
    return {
      enabled: true,
      stremioServerUrl: 'http://192.168.1.19:11470',
      addons: JSON.parse(JSON.stringify(DEFAULT_ADDONS)),
    };
  }

  const cfg = loadCfg();

  function saveCfg() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  const store = {
    movies: [],
    series: [],
    searchMovies: null,
    searchSeries: null,
    movieSkip: 0,
    seriesSkip: 0,
    railSkips: {},
    lastHadTorrentNoServer: false,
    genresSynced: false,
    metaCache: {},
    streamCache: {},
    subCache: {},
    loading: false,
    statusText: 'Aguardando sincronização...',
  };

  function isLocalHostOrIp(host) {
    const h = String(host || '').toLowerCase();
    return h === 'localhost' || h.startsWith('127.') || h.startsWith('192.168.') ||
      h.startsWith('10.') || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
  }

  function normalizeManifestUrl(raw) {
    let u = String(raw || '').trim();
    if (!u) return '';
    if (/^(stremio|nuvio):\/\//i.test(u)) {
      const rest = u.replace(/^(stremio|nuvio):\/\//i, '');
      const hp = rest.split('/')[0].split(':')[0];
      u = (isLocalHostOrIp(hp) ? 'http://' : 'https://') + rest;
    } else if (!/^https?:\/\//i.test(u)) {
      const hp = u.split('/')[0].split(':')[0];
      u = (isLocalHostOrIp(hp) ? 'http://' : 'https://') + u;
    }
    const qIdx = u.indexOf('?');
    const hashIdx = u.indexOf('#');
    const cut = qIdx >= 0 ? qIdx : (hashIdx >= 0 ? hashIdx : u.length);
    let pathPart = u.slice(0, cut);
    const tailPart = u.slice(cut);
    if (!/\.json$/i.test(pathPart)) {
      pathPart = pathPart.replace(/\/+$/, '') + '/manifest.json';
    }
    return pathPart + tailPart;
  }

  function addonBaseUrl(manifestUrl) {
    return String(manifestUrl || '').split('?')[0].split('#')[0].replace(/\/manifest\.json$/i, '').replace(/\/+$/, '');
  }

  function addonHasResource(addon, resName, typeName) {
    const list = (addon && addon.resources) || [];
    for (const r of list) {
      if (typeof r === 'string' && r === resName) {
        if (!typeName || !addon.types || addon.types.includes(typeName)) return true;
      } else if (r && r.name === resName) {
        if (!typeName || !r.types || r.types.includes(typeName)) return true;
      }
    }
    return false;
  }

  function addonMatchesId(addon, resName, typeName, itemId) {
    if (!addonHasResource(addon, resName, typeName)) return false;
    const resources = (addon && addon.resources) || [];
    let prefixes = null;
    for (const r of resources) {
      if (r && typeof r === 'object' && r.name === resName && (!typeName || !r.types || r.types.includes(typeName))) {
        if (Array.isArray(r.idPrefixes) && r.idPrefixes.length) prefixes = r.idPrefixes;
        break;
      }
    }
    if (!prefixes && Array.isArray(addon.idPrefixes) && addon.idPrefixes.length) prefixes = addon.idPrefixes;
    if (!prefixes) return true;
    const sid = String(itemId || '');
    return prefixes.some((p) => sid.startsWith(p));
  }

  function translateGenre(genresArr) {
    const arr = Array.isArray(genresArr) ? genresArr : (genresArr ? [genresArr] : []);
    for (const raw of arr) {
      const key = String(raw || '').trim();
      if (GENRE_PT[key]) return GENRE_PT[key];
      if (key) return key;
    }
    return 'Clássicos';
  }

  function translateGenresAll(genresArr) {
    const arr = Array.isArray(genresArr) ? genresArr : (genresArr ? [genresArr] : []);
    const seen = new Set();
    const out = [];
    for (const raw of arr) {
      const key = String(raw || '').trim();
      if (!key) continue;
      const pt = GENRE_PT[key] || key;
      if (!seen.has(pt)) {
        seen.add(pt);
        out.push(pt);
      }
    }
    return out;
  }

  function mapMeta(meta, kind, addon, bucketKey) {
    const mid = String((meta && meta.id) || '');
    const rawGenres = (meta && (meta.genres || meta.genre)) || [];
    const genresPt = translateGenresAll(rawGenres);
    const yr = String((meta && (meta.releaseInfo || meta.year)) || '');
    const imdbRating = (meta && meta.imdbRating) ? String(meta.imdbRating) : '';
    const adUrl = String((addon && addon.url) || '').toLowerCase();
    const sourceBadge = (addon && (addon.id === 'com.linvo.cinemeta' || adUrl.includes('strem'))) ? 'STREMIO' : 'NUVIO';
    return {
      id: `nuvio:${kind}:${mid}`,
      isNuvio: true,
      nuvioId: mid,
      imdbId: /^tt\d+/i.test(mid) ? mid : '',
      title: (meta && meta.name) || 'Sem título',
      name: (meta && meta.name) || 'Sem título',
      poster: (meta && meta.poster) || FALLBACK_POSTER,
      background: (meta && meta.background) || '',
      synopsis: (meta && meta.description) || '',
      description: (meta && meta.description) || '',
      year: yr,
      genre: genresPt[0] || translateGenre(rawGenres),
      genres: Array.isArray(rawGenres) ? rawGenres : (rawGenres ? [rawGenres] : []),
      genresPt,
      catalogBuckets: bucketKey ? [bucketKey] : [],
      sourceBadge,
      rating: imdbRating ? `★ ${imdbRating}` : sourceBadge,
      imdbRating,
      runtime: (meta && meta.runtime) || '',
      addonBase: addonBaseUrl(addon.url),
      addonId: (addon && addon.id) || '',
      addonName: addon.name || addon.id,
      url: '',
      seasons: [],
      active: true,
    };
  }

  function mergeUnique(target, incoming) {
    const byId = new Map(target.map((x) => [x.nuvioId, x]));
    let added = 0;
    for (const item of incoming) {
      const ex = byId.get(item.nuvioId);
      if (!ex) {
        byId.set(item.nuvioId, item);
        target.push(item);
        added++;
      } else {
        if (!Array.isArray(ex.catalogBuckets)) ex.catalogBuckets = [];
        for (const b of (item.catalogBuckets || [])) {
          if (!ex.catalogBuckets.includes(b)) ex.catalogBuckets.push(b);
        }
        if (!Array.isArray(ex.genresPt)) ex.genresPt = [];
        for (const g of (item.genresPt || [])) {
          if (!ex.genresPt.includes(g)) ex.genresPt.push(g);
        }
        if ((!ex.genre || ex.genre === 'Clássicos') && item.genresPt && item.genresPt.length) ex.genre = item.genresPt[0];
        if ((!ex.poster || ex.poster === FALLBACK_POSTER) && item.poster) ex.poster = item.poster;
        if (!ex.imdbRating && item.imdbRating) {
          ex.imdbRating = item.imdbRating;
          ex.rating = item.rating;
        }
      }
    }
    return added;
  }

  function notify() {
    renderSettingsCard();
    window.dispatchEvent(new CustomEvent('rmf-nuvio-updated'));
  }

  function setStatus(msg, isError) {
    store.statusText = msg;
    const el = $('webNuvioStatus');
    if (el) {
      el.textContent = msg;
      el.style.color = isError ? '#f87171' : '#4ade80';
    }
  }

  function isMixedContentBlocked(url) {
    return window.location.protocol === 'https:' && /^http:\/\//i.test(url);
  }

  async function installAddon(rawUrl) {
    const url = normalizeManifestUrl(rawUrl);
    if (!url) throw new Error('Informe a URL do manifest.json');
    if (isMixedContentBlocked(url)) {
      throw new Error(
        'Navegadores bloqueiam HTTP dentro de HTTPS (GitHub Pages). ' +
        'Use uma URL https:// (ex.: túnel Cloudflare/proxy) no Painel Web, ou adicione ' +
        url + ' diretamente no app da Samsung Smart TV (rede local).'
      );
    }
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status} ao acessar manifesto`);
    const manifest = await resp.json();
    if (!manifest || !manifest.id || !manifest.name) {
      throw new Error('JSON inválido: faltam os campos id e name do manifest.json');
    }
    const addon = {
      id: String(manifest.id),
      name: String(manifest.name),
      url,
      enabled: true,
      builtin: false,
      resources: Array.isArray(manifest.resources) ? manifest.resources : ['catalog', 'meta', 'stream'],
      types: Array.isArray(manifest.types) ? manifest.types : ['movie', 'series'],
      catalogs: Array.isArray(manifest.catalogs) ? manifest.catalogs : [],
    };
    const existingIdx = cfg.addons.findIndex((a) => a.url === url || a.id === addon.id);
    if (existingIdx >= 0) {
      if (cfg.addons[existingIdx].builtin) addon.builtin = true;
      cfg.addons[existingIdx] = addon;
    } else {
      cfg.addons.push(addon);
    }
    cfg.enabled = true;
    saveCfg();
    renderSettingsCard();
    await syncLibrary(true);
    return addon;
  }

  async function installMultiple(rawText) {
    const lines = String(rawText || '')
      .split(/[\r\n,;]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!lines.length) {
      setStatus('Cole pelo menos uma URL de manifest.json.', true);
      return;
    }
    let ok = 0;
    const errs = [];
    for (const line of lines) {
      try {
        await installAddon(line);
        ok++;
      } catch (e) {
        errs.push(`${line}: ${e.message}`);
      }
    }
    if (errs.length && !ok) {
      setStatus(errs[0], true);
    } else if (errs.length) {
      setStatus(`${ok} addon(s) instalado(s). Aviso: ${errs[0]}`, true);
    } else {
      setStatus(`${ok} addon(s) instalado(s) e sincronizado(s)!`, false);
    }
  }

  function toggleAddon(idx) {
    if (!cfg.addons[idx]) return;
    cfg.addons[idx].enabled = !(cfg.addons[idx].enabled !== false);
    saveCfg();
    syncLibrary(true);
  }

  function removeAddon(idx) {
    if (!cfg.addons[idx] || cfg.addons[idx].builtin) return;
    const name = cfg.addons[idx].name || 'Addon';
    cfg.addons.splice(idx, 1);
    saveCfg();
    setStatus(`Addon removido: ${name}`, false);
    syncLibrary(true);
  }

  async function syncGenreFeeds() {
    if (!cfg.enabled || store.genresSynced) return;
    store.genresSynced = true;
    const cinAddon = cfg.addons.find((a) => a && a.id === 'com.linvo.cinemeta' && a.enabled !== false);
    if (!cinAddon) return;
    const base = addonBaseUrl(cinAddon.url);
    const jobs = [];
    for (const kind of ['movie', 'series']) {
      for (const eng of GENRE_FEED_EN) {
        const pt = GENRE_PT[eng] || eng;
        jobs.push({
          addon: cinAddon,
          kind,
          pt,
          bucketKey: `genre:${pt}`,
          url: `${base}/catalog/${kind}/top/genre=${encodeURIComponent(eng)}.json`,
        });
      }
    }
    let added = 0;
    await Promise.all(
      jobs.map(async (job) => {
        try {
          const resp = await fetch(job.url);
          if (!resp.ok) return;
          const data = await resp.json();
          const metas = Array.isArray(data && data.metas) ? data.metas : [];
          const mapped = metas
            .filter((m) => m && m.id)
            .map((m) => {
              const item = mapMeta(m, job.kind, job.addon, job.bucketKey);
              if (!item.genresPt.includes(job.pt)) item.genresPt.push(job.pt);
              return item;
            });
          if (job.kind === 'movie') added += mergeUnique(store.movies, mapped);
          else added += mergeUnique(store.series, mapped);
        } catch (_) {}
      })
    );
    if (added > 0) {
      setStatus(`Sincronizado: ${store.movies.length} filmes · ${store.series.length} séries (Nuvio & Stremio)`, false);
      notify();
    }
  }

  async function syncLibrary(forceReset) {
    if (!cfg.enabled) {
      store.movies = [];
      store.series = [];
      store.searchMovies = null;
      store.searchSeries = null;
      store.loading = false;
      setStatus('Biblioteca Nuvio & Stremio desativada.', false);
      notify();
      return;
    }
    if (forceReset) {
      store.movies = [];
      store.series = [];
      store.movieSkip = 0;
      store.seriesSkip = 0;
      store.railSkips = {};
      store.genresSynced = false;
      store.metaCache = {};
      store.streamCache = {};
    }

    const jobs = [];
    for (const addon of cfg.addons) {
      if (!addon || addon.enabled === false || !Array.isArray(addon.catalogs)) continue;
      if (isMixedContentBlocked(addon.url)) continue;
      const base = addonBaseUrl(addon.url);
      let mCount = 0;
      let sCount = 0;
      for (const cat of addon.catalogs) {
        if (!cat || !cat.id || !cat.type) continue;
        const bucketKey = addon.id === 'com.linvo.cinemeta' ? cat.id : `addon:${addon.id}:${cat.id}`;
        if (cat.type === 'movie' && mCount < 6) {
          mCount++;
          jobs.push({ addon, kind: 'movie', bucketKey, url: `${base}/catalog/movie/${encodeURIComponent(cat.id)}.json` });
        } else if (cat.type === 'series' && sCount < 6) {
          sCount++;
          jobs.push({ addon, kind: 'series', bucketKey, url: `${base}/catalog/series/${encodeURIComponent(cat.id)}.json` });
        }
      }
    }

    if (!jobs.length) {
      store.loading = false;
      setStatus('Nenhum catálogo Nuvio/Stremio habilitado.', true);
      notify();
      return;
    }

    store.loading = true;
    setStatus(`Sincronizando ${jobs.length} catálogos Nuvio & Stremio...`, false);
    notify();

    let okCount = 0;
    await Promise.all(
      jobs.map(async (job) => {
        try {
          const resp = await fetch(job.url);
          if (!resp.ok) return;
          const data = await resp.json();
          const metas = Array.isArray(data && data.metas) ? data.metas : [];
          const mapped = metas.filter((m) => m && m.id).map((m) => mapMeta(m, job.kind, job.addon, job.bucketKey));
          if (job.kind === 'movie') mergeUnique(store.movies, mapped);
          else mergeUnique(store.series, mapped);
          okCount++;
        } catch (_) {}
      })
    );

    store.loading = false;
    setStatus(
      okCount > 0
        ? `Sincronizado: ${store.movies.length} filmes · ${store.series.length} séries (${okCount}/${jobs.length} catálogos)`
        : 'Não foi possível carregar os catálogos Nuvio/Stremio agora.',
      okCount === 0
    );
    notify();
    syncGenreFeeds();
  }

  async function loadMore(kind, railKey) {
    if (!cfg.enabled) return 0;
    const rk = String(railKey || '');
    const skipKey = `${kind}:${rk || 'all'}`;
    const skip = (store.railSkips[skipKey] || 0) + 50;
    store.railSkips[skipKey] = skip;
    const jobs = [];

    if (rk.startsWith('genre:')) {
      const pt = rk.slice(6);
      const eng = GENRE_PT_TO_EN[pt];
      const cinAddon = cfg.addons.find((a) => a && a.id === 'com.linvo.cinemeta' && a.enabled !== false);
      if (eng && cinAddon) {
        jobs.push({
          addon: cinAddon,
          pt,
          bucketKey: rk,
          url: `${addonBaseUrl(cinAddon.url)}/catalog/${kind}/top/genre=${encodeURIComponent(eng)}/skip=${skip}.json`,
        });
      }
    } else if (rk === 'top' || rk === 'year' || rk === 'imdbRating') {
      const cinAddon = cfg.addons.find((a) => a && a.id === 'com.linvo.cinemeta' && a.enabled !== false);
      if (cinAddon) {
        jobs.push({
          addon: cinAddon,
          bucketKey: rk,
          url: `${addonBaseUrl(cinAddon.url)}/catalog/${kind}/${encodeURIComponent(rk)}/skip=${skip}.json`,
        });
      }
    } else if (rk.startsWith('addon:')) {
      const parts = rk.split(':');
      const targetAdId = parts[1];
      const targetCatId = parts.slice(2).join(':');
      const ad = cfg.addons.find((a) => a && a.id === targetAdId && a.enabled !== false);
      if (ad && !isMixedContentBlocked(ad.url)) {
        jobs.push({
          addon: ad,
          bucketKey: rk,
          url: `${addonBaseUrl(ad.url)}/catalog/${kind}/${encodeURIComponent(targetCatId)}/skip=${skip}.json`,
        });
      }
    }

    if (!jobs.length) {
      if (kind === 'movie') store.movieSkip += 50;
      else store.seriesSkip += 50;
      const gSkip = kind === 'movie' ? store.movieSkip : store.seriesSkip;
      for (const addon of cfg.addons) {
        if (!addon || addon.enabled === false || !Array.isArray(addon.catalogs)) continue;
        if (isMixedContentBlocked(addon.url)) continue;
        const cat = addon.catalogs.find((c) => c && c.type === kind && c.id);
        if (cat) {
          const bKey = addon.id === 'com.linvo.cinemeta' ? cat.id : `addon:${addon.id}:${cat.id}`;
          jobs.push({
            addon,
            bucketKey: bKey,
            url: `${addonBaseUrl(addon.url)}/catalog/${kind}/${encodeURIComponent(cat.id)}/skip=${gSkip}.json`,
          });
        }
      }
    }

    if (!jobs.length) return 0;
    let added = 0;
    await Promise.all(
      jobs.map(async (job) => {
        try {
          const resp = await fetch(job.url);
          if (!resp.ok) return;
          const data = await resp.json();
          const metas = Array.isArray(data && data.metas) ? data.metas : [];
          const mapped = metas
            .filter((m) => m && m.id)
            .map((m) => {
              const item = mapMeta(m, kind, job.addon, job.bucketKey);
              if (job.pt && !item.genresPt.includes(job.pt)) item.genresPt.push(job.pt);
              return item;
            });
          if (kind === 'movie') added += mergeUnique(store.movies, mapped);
          else added += mergeUnique(store.series, mapped);
        } catch (_) {}
      })
    );
    setStatus(`Biblioteca Nuvio & Stremio: ${store.movies.length} filmes · ${store.series.length} séries`, false);
    notify();
    return added;
  }

  async function searchRemote(kind, query) {
    if (!cfg.enabled) return;
    const q = String(query || '').trim();
    if (q.length < 3) {
      if (kind === 'movie') store.searchMovies = null;
      else store.searchSeries = null;
      notify();
      return;
    }
    const jobs = [];
    for (const addon of cfg.addons) {
      if (!addon || addon.enabled === false || !Array.isArray(addon.catalogs)) continue;
      if (isMixedContentBlocked(addon.url)) continue;
      const cat = addon.catalogs.find((c) => c && c.type === kind && c.id);
      if (cat) {
        jobs.push({
          addon,
          url: `${addonBaseUrl(addon.url)}/catalog/${kind}/${encodeURIComponent(cat.id)}/search=${encodeURIComponent(q)}.json`,
        });
      }
    }
    if (!jobs.length) return;
    const acc = [];
    await Promise.all(
      jobs.map(async (job) => {
        try {
          const resp = await fetch(job.url);
          if (!resp.ok) return;
          const data = await resp.json();
          const metas = Array.isArray(data && data.metas) ? data.metas : [];
          for (const m of metas) {
            if (m && m.id) acc.push(mapMeta(m, kind, job.addon, 'search'));
          }
        } catch (_) {}
      })
    );
    if (kind === 'movie') store.searchMovies = acc;
    else store.searchSeries = acc;
    notify();
  }

  function buildSeasonsFromVideos(videos) {
    const map = new Map();
    for (const v of videos) {
      if (!v) continue;
      let sn = typeof v.season === 'number' ? v.season : parseInt(v.season, 10);
      if (Number.isNaN(sn)) sn = 1;
      if (!map.has(sn)) {
        map.set(sn, { number: sn, title: sn === 0 ? 'Especiais' : `Temporada ${sn}`, episodes: [] });
      }
      const en = typeof v.episode === 'number' ? v.episode : (typeof v.number === 'number' ? v.number : map.get(sn).episodes.length + 1);
      map.get(sn).episodes.push({
        id: String(v.id || ''),
        number: en,
        title: v.name || v.title || `Episódio ${en}`,
        overview: v.overview || v.description || '',
        thumbnail: v.thumbnail || '',
        released: (v.released || v.firstAired || '').slice(0, 10),
        duration: '',
        url: '',
        active: true,
      });
    }
    const sortedNums = Array.from(map.keys()).sort((a, b) => {
      if (a === 0 && b !== 0) return 1;
      if (b === 0 && a !== 0) return -1;
      return a - b;
    });
    return sortedNums.map((num) => {
      const sea = map.get(num);
      sea.episodes.sort((a, b) => (a.number || 0) - (b.number || 0));
      return sea;
    });
  }

  async function fetchMeta(item) {
    if (!item || !item.isNuvio) return null;
    if (store.metaCache[item.id]) return store.metaCache[item.id];
    const kind = item.id.startsWith('nuvio:series:') ? 'series' : 'movie';
    const cinUrl = `https://v3-cinemeta.strem.io/meta/${kind}/${encodeURIComponent(item.nuvioId)}.json`;
    const srcAddon = cfg.addons.find((a) => a && addonBaseUrl(a.url) === item.addonBase);
    const urls = (srcAddon && !isMixedContentBlocked(srcAddon.url) && addonHasResource(srcAddon, 'meta', kind))
      ? [`${item.addonBase}/meta/${kind}/${encodeURIComponent(item.nuvioId)}.json`, cinUrl]
      : [cinUrl];

    for (const u of urls) {
      try {
        const resp = await fetch(u);
        if (!resp.ok) continue;
        const data = await resp.json();
        const meta = data && data.meta;
        if (!meta) continue;
        if (meta.description) {
          item.synopsis = meta.description;
          item.description = meta.description;
        }
        if (meta.poster) item.poster = meta.poster;
        if (meta.runtime) item.runtime = meta.runtime;
        if (meta.imdbRating) {
          item.imdbRating = String(meta.imdbRating);
          item.rating = `★ ${meta.imdbRating}`;
        }
        if (kind === 'series' && Array.isArray(meta.videos) && meta.videos.length > 0) {
          item.seasons = buildSeasonsFromVideos(meta.videos);
        }
        store.metaCache[item.id] = meta;
        return meta;
      } catch (_) {}
    }
    return null;
  }

  function ptStreamScore(st) {
    const hay = `${st.title || ''} ${st.meta || ''} ${st.addonName || ''}`.toLowerCase();
    if (hay.includes('\uD83C\uDDE7\uD83C\uDDF7')) return 0;
    if (/(pt[-_\s.]?br|dublado|\bdub\b|dual[-_\s.]?[aá]udio|portugu[eê]s|nacional|[aá]udio[-_\s.]?pt)/.test(hay)) return 0;
    return 1;
  }

  function subLangPriority(lang) {
    const s = String(lang || '').toLowerCase();
    if (/(pob|pt[-_\s]?br|ptbr|brazil|brasil)/.test(s)) return 0;
    if (/(\bpor\b|\bpt\b|pt[-_\s]?pt|portug)/.test(s)) return 1;
    if (/(\bspa\b|\bes\b|spanish|espan)/.test(s)) return 2;
    if (/(\beng\b|\ben\b|english|ingles)/.test(s)) return 3;
    return 4;
  }

  function subLangLabel(lang, addonName) {
    const p = subLangPriority(lang);
    const base = p === 0 ? 'PT-BR' : (p === 1 ? 'Português' : (p === 2 ? 'Espanhol' : (p === 3 ? 'Inglês' : String(lang || 'Legenda').toUpperCase().slice(0, 12))));
    return { shortLabel: base, label: base + (addonName ? ` (${addonName})` : '') };
  }

  function readPreferPtAudio() {
    try {
      const p = JSON.parse(localStorage.getItem('rmfplay_web_prefs') || '{}');
      return p.preferPtAudio !== false;
    } catch (_) {
      return true;
    }
  }

  async function fetchStreams(kind, streamIdRaw, localMatches) {
    const streamId = String(streamIdRaw || '');
    const cKey = `${kind}:${streamId}`;
    const locals = Array.isArray(localMatches) ? localMatches : [];
    const preferPt = readPreferPtAudio();
    if (store.streamCache[cKey]) {
      store.lastHadTorrentNoServer = false;
      const cached = store.streamCache[cKey].slice();
      cached.sort((a, b) => {
        const aBlk = isMixedContentBlocked(a.url) ? 1 : 0;
        const bBlk = isMixedContentBlocked(b.url) ? 1 : 0;
        if (aBlk !== bBlk) return aBlk - bBlk;
        if (preferPt) {
          const pa = ptStreamScore(a);
          const pb = ptStreamScore(b);
          if (pa !== pb) return pa - pb;
        }
        if (a.priority !== b.priority) return a.priority - b.priority;
        if (a.notWebReady !== b.notWebReady) return a.notWebReady ? 1 : -1;
        const aPref = /\.(m3u8|mp4)(\?|$)/i.test(a.url) ? 0 : 1;
        const bPref = /\.(m3u8|mp4)(\?|$)/i.test(b.url) ? 0 : 1;
        return aPref - bPref;
      });
      return locals.concat(cached);
    }

    const jobs = [];
    for (const addon of cfg.addons) {
      if (!addon || addon.enabled === false) continue;
      if (isMixedContentBlocked(addon.url)) continue;
      if (!addonMatchesId(addon, 'stream', kind, streamId)) continue;
      jobs.push({
        addon,
        url: `${addonBaseUrl(addon.url)}/stream/${kind}/${encodeURIComponent(streamId)}.json`,
      });
    }
    if (!jobs.length) {
      store.lastHadTorrentNoServer = false;
      return locals;
    }

    const serverBase = String(cfg.stremioServerUrl || '').trim().replace(/\/+$/, '');
    const hasServer = /^https?:\/\//i.test(serverBase);
    let sawTorrentNoServer = false;
    const remote = [];
    await Promise.all(
      jobs.map(async (job) => {
        try {
          const resp = await fetch(job.url);
          if (!resp.ok) return;
          const data = await resp.json();
          const list = Array.isArray(data && data.streams) ? data.streams : [];
          for (const st of list) {
            if (!st) continue;
            const embSubs = Array.isArray(st.subtitles) ? st.subtitles : [];
            if (st.url && /^https?:\/\//i.test(st.url)) {
              remote.push({
                addonName: job.addon.name || job.addon.id,
                title: st.name || st.title || job.addon.name || 'Fonte',
                meta: (st.title || st.description || 'Reprodução direta').replace(/\n+/g, ' · '),
                url: st.url,
                youtubeId: '',
                priority: 0,
                notWebReady: Boolean(st.behaviorHints && st.behaviorHints.notWebReady),
                embeddedSubs: embSubs,
                isDirect: true,
              });
            } else if (st.infoHash) {
              if (hasServer) {
                const fIdx = typeof st.fileIdx === 'number' ? st.fileIdx : 0;
                remote.push({
                  addonName: job.addon.name || job.addon.id,
                  title: st.name || st.title || job.addon.name || 'Stremio Server',
                  meta: (st.title || st.description || 'Via Servidor Stremio Local').replace(/\n+/g, ' · '),
                  url: `${serverBase}/${encodeURIComponent(st.infoHash)}/${fIdx}`,
                  youtubeId: '',
                  priority: 1,
                  notWebReady: false,
                  embeddedSubs: embSubs,
                  isDirect: true,
                });
              } else {
                sawTorrentNoServer = true;
              }
            } else if (st.ytId && /^[A-Za-z0-9_-]{6,20}$/.test(String(st.ytId))) {
              remote.push({
                addonName: job.addon.name || job.addon.id,
                title: st.name || st.title || 'YouTube Stream',
                meta: (st.title || st.description || 'Player embutido').replace(/\n+/g, ' · '),
                url: `https://www.youtube.com/watch?v=${st.ytId}`,
                youtubeId: String(st.ytId),
                priority: 2,
                notWebReady: false,
                embeddedSubs: embSubs,
                isDirect: true,
              });
            }
          }
        } catch (_) {}
      })
    );
    remote.sort((a, b) => {
      const aBlk = isMixedContentBlocked(a.url) ? 1 : 0;
      const bBlk = isMixedContentBlocked(b.url) ? 1 : 0;
      if (aBlk !== bBlk) return aBlk - bBlk;
      if (preferPt) {
        const pa = ptStreamScore(a);
        const pb = ptStreamScore(b);
        if (pa !== pb) return pa - pb;
      }
      if (a.priority !== b.priority) return a.priority - b.priority;
      if (a.notWebReady !== b.notWebReady) return a.notWebReady ? 1 : -1;
      const aPref = /\.(m3u8|mp4)(\?|$)/i.test(a.url) ? 0 : 1;
      const bPref = /\.(m3u8|mp4)(\?|$)/i.test(b.url) ? 0 : 1;
      return aPref - bPref;
    });
    store.lastHadTorrentNoServer = sawTorrentNoServer && remote.length === 0;
    if (remote.length > 0) store.streamCache[cKey] = remote;
    return locals.concat(remote);
  }

  async function fetchSubtitles(kind, streamIdRaw, streamEmbeddedSubs) {
    const streamId = String(streamIdRaw || '');
    const cKey = `${kind}:${streamId}`;
    const emb = Array.isArray(streamEmbeddedSubs) ? streamEmbeddedSubs : [];
    const collected = [];
    const seen = new Set();

    const pushSub = (item, addonName) => {
      if (!item || !item.url || !/^https?:\/\//i.test(item.url)) return;
      if (isMixedContentBlocked(item.url)) return;
      if (seen.has(item.url)) return;
      seen.add(item.url);
      const lang = String(item.lang || '');
      const lbls = subLangLabel(lang, addonName);
      collected.push({
        url: item.url,
        lang,
        priority: subLangPriority(lang),
        shortLabel: lbls.shortLabel,
        label: lbls.label,
      });
    };

    emb.forEach((s) => pushSub(s, 'Stream'));

    if (store.subCache[cKey] && store.subCache[cKey].length > 0) {
      store.subCache[cKey].forEach((s) => {
        if (s && s.url && !seen.has(s.url)) {
          seen.add(s.url);
          collected.push(s);
        }
      });
      collected.sort((a, b) => a.priority - b.priority);
      return collected.slice(0, 16);
    }

    const jobs = [];
    for (const addon of cfg.addons) {
      if (!addon || addon.enabled === false) continue;
      if (isMixedContentBlocked(addon.url)) continue;
      if (!addonMatchesId(addon, 'subtitles', kind, streamId)) continue;
      jobs.push({
        addon,
        url: `${addonBaseUrl(addon.url)}/subtitles/${kind}/${encodeURIComponent(streamId)}.json`,
      });
    }
    const remoteOnly = [];
    await Promise.all(
      jobs.map(async (job) => {
        try {
          const resp = await fetch(job.url);
          if (!resp.ok) return;
          const data = await resp.json();
          const list = Array.isArray(data && data.subtitles) ? data.subtitles : [];
          for (const sItem of list) {
            if (!sItem || !sItem.url || !/^https?:\/\//i.test(sItem.url)) continue;
            if (isMixedContentBlocked(sItem.url)) continue;
            const lbls = subLangLabel(sItem.lang || '', job.addon.name || job.addon.id);
            remoteOnly.push({
              url: sItem.url,
              lang: String(sItem.lang || ''),
              priority: subLangPriority(sItem.lang || ''),
              shortLabel: lbls.shortLabel,
              label: lbls.label,
            });
            pushSub(sItem, job.addon.name || job.addon.id);
          }
        } catch (_) {}
      })
    );
    remoteOnly.sort((a, b) => a.priority - b.priority);
    if (remoteOnly.length > 0) store.subCache[cKey] = remoteOnly.slice(0, 16);
    collected.sort((a, b) => a.priority - b.priority);
    return collected.slice(0, 16);
  }

  async function importStremioAccount(email, password) {
    const em = String(email || '').trim();
    const pw = String(password || '');
    if (!em || !pw) throw new Error('Informe o e-mail e a senha da conta Stremio.');
    setStatus('Conectando na conta Stremio...', false);
    const loginResp = await fetch('https://api.strem.io/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ type: 'Auth', email: em, password: pw }),
    });
    const loginData = await loginResp.json();
    const authKey = loginData && loginData.result && loginData.result.authKey;
    if (!authKey) {
      const msg = (loginData && loginData.error && loginData.error.message) || 'Login Stremio recusado.';
      throw new Error(msg);
    }
    const colResp = await fetch('https://api.strem.io/api/addonCollectionGet', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ type: 'AddonCollectionGet', authKey, update: true }),
    });
    const colData = await colResp.json();
    const list = colData && colData.result && Array.isArray(colData.result.addons) ? colData.result.addons : null;
    if (!list) {
      const msg = (colData && colData.error && colData.error.message) || 'Falha ao obter addons da conta Stremio.';
      throw new Error(msg);
    }
    let imported = 0;
    for (const entry of list) {
      const m = entry && entry.manifest;
      const tUrl = normalizeManifestUrl(entry && entry.transportUrl);
      if (!m || !m.id || !tUrl) continue;
      if (m.id === 'org.stremio.watchhub' || m.id === 'org.stremio.local') continue;
      const addon = {
        id: String(m.id),
        name: String(m.name || m.id),
        url: tUrl,
        enabled: true,
        builtin: m.id === 'com.linvo.cinemeta',
        resources: Array.isArray(m.resources) ? m.resources : ['catalog', 'meta', 'stream'],
        types: Array.isArray(m.types) ? m.types : ['movie', 'series'],
        idPrefixes: Array.isArray(m.idPrefixes) ? m.idPrefixes : null,
        catalogs: Array.isArray(m.catalogs) ? m.catalogs : [],
      };
      const idx = cfg.addons.findIndex((a) => a.url === tUrl || a.id === addon.id);
      if (idx >= 0) {
        if (cfg.addons[idx].builtin) addon.builtin = true;
        cfg.addons[idx] = addon;
      } else {
        cfg.addons.push(addon);
      }
      imported++;
    }
    cfg.enabled = true;
    saveCfg();
    renderSettingsCard();
    await syncLibrary(true);
    return imported;
  }

  async function installPublicDomainPreset() {
    return installAddon(PUBLIC_DOMAIN_PRESET_URL);
  }

  function renderSettingsCard() {
    if ($('webNuvioEnabled')) $('webNuvioEnabled').checked = !!cfg.enabled;
    if ($('webStremioServerUrl')) $('webStremioServerUrl').value = cfg.stremioServerUrl || '';
    const listEl = $('webNuvioAddonsList');
    if (listEl) {
      listEl.innerHTML = cfg.addons
        .map((ad, idx) => {
          const on = ad.enabled !== false;
          const resList = (ad.resources || []).map((r) => (typeof r === 'string' ? r : r.name)).filter(Boolean);
          const tags = resList.map((r) => `<span class="nuvio-res-pill">${esc(r)}</span>`).join('');
          return `
            <div class="nuvio-addon-item">
              <div class="nuvio-addon-info">
                <strong>${esc(ad.name || ad.id)} ${tags}</strong>
                <span>${esc(ad.url)}</span>
              </div>
              <div class="nuvio-addon-btns">
                <button type="button" class="btn btn-sm ${on ? 'btn-primary' : 'btn-secondary'}" data-wnuvio-toggle="${idx}">${on ? 'Ativo' : 'Off'}</button>
                ${!ad.builtin ? `<button type="button" class="btn btn-sm btn-danger" data-wnuvio-del="${idx}">Remover</button>` : ''}
              </div>
            </div>
          `;
        })
        .join('');
    }
    const stEl = $('webNuvioStatus');
    if (stEl) stEl.textContent = store.statusText;
  }

  function bindUi() {
    renderSettingsCard();
    if ($('webNuvioEnabled')) {
      $('webNuvioEnabled').addEventListener('change', (e) => {
        cfg.enabled = e.target.checked;
        saveCfg();
        syncLibrary(false);
      });
    }
    if ($('webInstallNuvioBtn')) {
      $('webInstallNuvioBtn').addEventListener('click', async () => {
        const input = $('webNuvioAddonUrl');
        const val = (input && input.value) || '';
        setStatus('Verificando manifest.json...', false);
        try {
          const addon = await installAddon(val);
          if (input) input.value = '';
          setStatus(`Addon instalado: ${addon.name}`, false);
        } catch (err) {
          setStatus(err.message || 'Falha ao instalar addon', true);
        }
      });
    }
    if ($('webAddStremioPubDomainBtn')) {
      $('webAddStremioPubDomainBtn').addEventListener('click', async () => {
        setStatus('Instalando Public Domain Movies (Stremio Oficial)...', false);
        try {
          const addon = await installPublicDomainPreset();
          setStatus(`Addon oficial instalado: ${addon.name}`, false);
        } catch (err) {
          setStatus(err.message || 'Falha ao instalar Public Domain Movies', true);
        }
      });
    }
    if ($('webImportStremioBtn')) {
      $('webImportStremioBtn').addEventListener('click', async () => {
        const emailEl = $('webStremioEmail');
        const passEl = $('webStremioPass');
        const email = emailEl ? emailEl.value : '';
        const pass = passEl ? passEl.value : '';
        try {
          const count = await importStremioAccount(email, pass);
          if (passEl) passEl.value = '';
          setStatus(`${count} addon(s) importado(s) da conta Stremio!`, false);
        } catch (err) {
          setStatus(err.message || 'Falha ao conectar conta Stremio', true);
        }
      });
    }
    if ($('webSaveStremioServerBtn')) {
      $('webSaveStremioServerBtn').addEventListener('click', () => {
        const input = $('webStremioServerUrl');
        const val = (input && input.value) ? input.value.trim().replace(/\/+$/, '') : '';
        if (val && !/^https?:\/\//i.test(val)) {
          setStatus('Informe a URL com http:// ou https:// (ex.: http://192.168.1.19:11470).', true);
          return;
        }
        cfg.stremioServerUrl = val;
        store.streamCache = {};
        saveCfg();
        setStatus(val ? `Servidor Stremio salvo: ${val}` : 'Servidor Stremio removido.', false);
      });
    }
    if ($('webUseZimaStremioBtn')) {
      $('webUseZimaStremioBtn').addEventListener('click', () => {
        const zimaUrl = 'http://192.168.1.19:11470';
        cfg.stremioServerUrl = zimaUrl;
        if ($('webStremioServerUrl')) $('webStremioServerUrl').value = zimaUrl;
        store.streamCache = {};
        saveCfg();
        setStatus(`Servidor Stremio ZimaOS salvo: ${zimaUrl}`, false);
      });
    }
    if ($('webSendIntegToTvBtn')) {
      $('webSendIntegToTvBtn').addEventListener('click', async () => {
        const input = $('webSendTvRoomCode');
        const code = (input && input.value) || '';
        const btn = $('webSendIntegToTvBtn');
        btn.disabled = true;
        setStatus('Enviando addons e servidor para a Smart TV...', false);
        try {
          const res = await sendIntegrationsToTv(code);
          setStatus(`✓ Enviado para a TV (${res.code}): ${res.count} addon(s)${res.serverUrl ? ' + Servidor Stremio!' : '!'}`, false);
        } catch (err) {
          setStatus(err.message || 'Falha ao enviar configuracoes para a TV', true);
        } finally {
          btn.disabled = false;
        }
      });
    }
    if ($('webStartRecvCodeBtn')) {
      $('webStartRecvCodeBtn').addEventListener('click', () => {
        startReceivePairingCode();
      });
    }
    if ($('webStopRecvCodeBtn')) {
      $('webStopRecvCodeBtn').addEventListener('click', () => {
        stopReceivePairing(true);
      });
    }
    if ($('webImportNuvioBatchBtn')) {
      $('webImportNuvioBatchBtn').addEventListener('click', async () => {
        const area = $('webNuvioBatchUrls');
        if (!area) return;
        await installMultiple(area.value);
        area.value = '';
      });
    }
    if ($('webSyncNuvioBtn')) {
      $('webSyncNuvioBtn').addEventListener('click', () => {
        cfg.enabled = true;
        saveCfg();
        syncLibrary(true);
      });
    }
    if ($('webNuvioAddonsList')) {
      $('webNuvioAddonsList').addEventListener('click', (e) => {
        const tog = e.target.closest('[data-wnuvio-toggle]');
        if (tog) {
          toggleAddon(parseInt(tog.dataset.wnuvioToggle, 10));
          return;
        }
        const del = e.target.closest('[data-wnuvio-del]');
        if (del) {
          removeAddon(parseInt(del.dataset.wnuvioDel, 10));
        }
      });
    }
  }

  function tvUtf8Bytes(str) {
    return Array.from(new TextEncoder().encode(String(str || '')));
  }

  function tvEncodeVarLen(len) {
    const out = [];
    let x = len;
    do {
      let d = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) d |= 128;
      out.push(d);
    } while (x > 0);
    return out;
  }

  function tvMqttStr(str) {
    const b = tvUtf8Bytes(str);
    return [(b.length >> 8) & 0xff, b.length & 0xff, ...b];
  }

  function tvMqttPacket(typeByte, body) {
    return new Uint8Array([typeByte, ...tvEncodeVarLen(body.length), ...body]).buffer;
  }

  function stripNonBmp(text) {
    return String(text || '')
      .replace(/[\uD800-\uDFFF]/g, '')
      .replace(/[\x00-\x1F\x7F]/g, ' ')
      .trim();
  }

  function buildCompactAddonsForTv() {
    const out = [];
    for (const a of cfg.addons) {
      if (!a || a.enabled === false || !a.id || !a.url) continue;
      if (a.id === 'org.stremio.watchhub' || a.id === 'org.stremio.local') continue;
      const resources = Array.isArray(a.resources) ? a.resources : ['catalog', 'meta', 'stream'];
      const hasMediaRes = resources.some((r) => {
        const name = typeof r === 'string' ? r.toLowerCase() : (r && r.name ? String(r.name).toLowerCase() : '');
        return name === 'catalog' || name === 'meta' || name === 'stream' || name === 'subtitles';
      });
      if (!hasMediaRes) continue;
      let mCount = 0;
      let sCount = 0;
      const catalogs = [];
      if (Array.isArray(a.catalogs)) {
        for (const c of a.catalogs) {
          if (!c || !c.type || !c.id) continue;
          const cType = String(c.type).toLowerCase();
          if (cType === 'movie') {
            if (mCount >= 6) continue;
            mCount++;
          } else if (cType === 'series') {
            if (sCount >= 6) continue;
            sCount++;
          } else {
            continue;
          }
          const cName = stripNonBmp(c.name || c.id) || String(c.id);
          catalogs.push({ type: cType, id: String(c.id), name: cName });
        }
      }
      const cleanName = stripNonBmp(a.name || a.id) || String(a.id);
      out.push({
        id: String(a.id),
        name: cleanName,
        url: String(a.url),
        resources,
        types: Array.isArray(a.types) ? a.types : ['movie', 'series'],
        idPrefixes: Array.isArray(a.idPrefixes) ? a.idPrefixes : null,
        catalogs,
      });
    }
    return out;
  }

  let recvWs = null;
  let recvPingTimer = null;
  let recvRoomCode = '';
  let recvSenderId = '';

  function generatePairingCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = 'RMF-';
    for (let i = 0; i < 6; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function updateRecvUi(msg, isErr) {
    if ($('webRecvCodeDisplay')) {
      $('webRecvCodeDisplay').textContent = recvRoomCode || '—';
      $('webRecvCodeDisplay').style.display = recvRoomCode ? 'inline-flex' : 'none';
    }
    if ($('webStopRecvCodeBtn')) {
      $('webStopRecvCodeBtn').style.display = recvRoomCode ? 'inline-flex' : 'none';
    }
    if ($('webStartRecvCodeBtn')) {
      $('webStartRecvCodeBtn').textContent = recvRoomCode ? '🔄 Gerar Novo Código' : '📡 Gerar Código para Receber';
    }
    if ($('webRecvStatus') && msg !== undefined) {
      $('webRecvStatus').textContent = msg;
      $('webRecvStatus').style.color = isErr ? '#f87171' : 'var(--text-secondary)';
    }
  }

  function stopReceivePairing(showMsg) {
    if (recvPingTimer) {
      clearInterval(recvPingTimer);
      recvPingTimer = null;
    }
    if (recvWs) {
      try { recvWs.close(); } catch (_) {}
      recvWs = null;
    }
    recvRoomCode = '';
    updateRecvUi(showMsg ? 'Canal de recebimento encerrado.' : undefined, false);
  }

  function applyReceivedIntegrations(msg) {
    if (!msg || msg.sender === recvSenderId || msg.action !== 'sync_integrations') return;
    let addedCount = 0;
    const incoming = Array.isArray(msg.addons) ? msg.addons : [];
    for (const entry of incoming) {
      if (!entry || !entry.id || !entry.url) continue;
      const aId = String(entry.id);
      if (aId === 'org.stremio.watchhub' || aId === 'org.stremio.local') continue;
      const tUrl = normalizeManifestUrl(entry.url);
      if (!tUrl || !/^https?:\/\//i.test(tUrl)) continue;
      const addonObj = {
        id: aId,
        name: stripNonBmp(entry.name || aId) || aId,
        url: tUrl,
        enabled: true,
        builtin: aId === 'com.linvo.cinemeta',
        resources: Array.isArray(entry.resources) ? entry.resources : ['catalog', 'meta', 'stream'],
        types: Array.isArray(entry.types) ? entry.types : ['movie', 'series'],
        idPrefixes: Array.isArray(entry.idPrefixes) ? entry.idPrefixes : null,
        catalogs: Array.isArray(entry.catalogs) ? entry.catalogs : [],
      };
      const idx = cfg.addons.findIndex((a) => a && (a.url === tUrl || a.id === aId));
      if (idx >= 0) {
        if (cfg.addons[idx].builtin) addonObj.builtin = true;
        cfg.addons[idx] = addonObj;
      } else {
        cfg.addons.push(addonObj);
      }
      addedCount++;
    }
    if (typeof msg.stremioServerUrl === 'string') {
      const srv = msg.stremioServerUrl.trim().replace(/\/+$/, '');
      if (!srv || /^https?:\/\//i.test(srv)) cfg.stremioServerUrl = srv;
    }
    cfg.enabled = true;
    store.streamCache = {};
    saveCfg();
    renderSettingsCard();
    syncLibrary(true);
    const okMsg = `✓ Recebido: ${addedCount} addon(s)${cfg.stremioServerUrl ? ' + Servidor Stremio!' : '!'}`;
    updateRecvUi(okMsg, false);
    setStatus(okMsg, false);
  }

  function startReceivePairingCode() {
    stopReceivePairing(false);
    const code = generatePairingCode();
    recvRoomCode = code;
    recvSenderId = 'web_recv_' + Math.random().toString(36).slice(2, 10);
    const topic = 'rmfplay/sync/' + code;
    updateRecvUi(`Conectando canal ${code}...`, false);

    let ws = null;
    try {
      ws = new WebSocket('wss://broker.emqx.io:8084/mqtt', 'mqtt');
      ws.binaryType = 'arraybuffer';
    } catch (_) {
      recvRoomCode = '';
      updateRecvUi('Não foi possível abrir WebSocket neste navegador.', true);
      return '';
    }
    recvWs = ws;

    ws.onopen = () => {
      const connectBody = [0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x3c, ...tvMqttStr(recvSenderId)];
      ws.send(tvMqttPacket(0x10, connectBody));
    };

    ws.onmessage = (ev) => {
      const data = new Uint8Array(ev.data);
      if (data.length < 2) return;
      const ptype = data[0] & 0xf0;
      if (ptype === 0x20) {
        if (data.length >= 4 && data[3] !== 0) {
          stopReceivePairing(false);
          updateRecvUi(`Canal recusou conexão (código ${data[3]}).`, true);
          return;
        }
        const subBody = [0x00, 0x01, ...tvMqttStr(topic), 0x00];
        ws.send(tvMqttPacket(0x82, subBody));
        if (recvPingTimer) clearInterval(recvPingTimer);
        recvPingTimer = setInterval(() => {
          try { if (recvWs && recvWs.readyState === 1) recvWs.send(new Uint8Array([0xc0, 0x00]).buffer); } catch (_) {}
        }, 25000);
        updateRecvUi(`Conectado! Digite ${code} no PC (PowerShell) ou outro dispositivo.`, false);
      } else if (ptype === 0x30) {
        let pos = 1;
        let mult = 1;
        let rem = 0;
        let byte;
        do {
          if (pos >= data.length) return;
          byte = data[pos++];
          rem += (byte & 127) * mult;
          mult *= 128;
        } while ((byte & 128) !== 0);
        const headerEnd = pos;
        if (pos + 2 > data.length) return;
        const tLen = (data[pos] << 8) | data[pos + 1];
        pos += 2 + tLen;
        const endPos = Math.min(data.length, headerEnd + rem);
        if (pos > endPos) return;
        try {
          const text = new TextDecoder().decode(data.subarray(pos, endPos));
          const msg = JSON.parse(text);
          applyReceivedIntegrations(msg);
        } catch (_) {}
      }
    };

    ws.onerror = () => {
      updateRecvUi('Falha ao conectar no canal de pareamento.', true);
    };
    ws.onclose = () => {
      if (recvPingTimer) {
        clearInterval(recvPingTimer);
        recvPingTimer = null;
      }
      if (recvWs === ws) {
        recvWs = null;
        recvRoomCode = '';
        updateRecvUi(undefined, false);
      }
    };
    return code;
  }

  function resetDefaults() {
    cfg.enabled = true;
    cfg.stremioServerUrl = 'http://192.168.1.19:11470';
    cfg.addons = JSON.parse(JSON.stringify(DEFAULT_ADDONS));
    store.streamCache = {};
    store.metaCache = {};
    store.railSkips = {};
    store.movieSkip = 0;
    store.seriesSkip = 0;
    store.genresSynced = false;
    saveCfg();
    renderSettingsCard();
    syncLibrary(true);
  }

  function sendIntegrationsToTv(roomCode) {
    const cleanCode = String(roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (cleanCode.length < 4) {
      return Promise.reject(new Error('Digite o codigo exibido na TV (ex.: RMF-K7M4P9).'));
    }
    const addons = buildCompactAddonsForTv();
    const serverUrl = String(cfg.stremioServerUrl || '').trim().replace(/\/+$/, '');
    const sender = 'web_integ_' + Math.random().toString(36).slice(2, 10);
    const topic = 'rmfplay/sync/' + cleanCode;
    const payloadJson = JSON.stringify({
      sender,
      action: 'sync_integrations',
      addons,
      stremioServerUrl: serverUrl,
    });

    return new Promise((resolve, reject) => {
      let settled = false;
      let ws = null;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        try { if (ws) ws.close(); } catch (_) {}
        reject(new Error('Tempo esgotado ao conectar com a TV. Confirme se o codigo esta ativo na tela.'));
      }, 10000);

      function fail(err) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { if (ws) ws.close(); } catch (_) {}
        reject(err instanceof Error ? err : new Error(String(err || 'Erro ao enviar para a TV.')));
      }

      try {
        ws = new WebSocket('wss://broker.emqx.io:8084/mqtt', 'mqtt');
        ws.binaryType = 'arraybuffer';
      } catch (err) {
        fail(new Error('Nao foi possivel abrir conexao WebSocket com a TV.'));
        return;
      }

      ws.onopen = () => {
        const connectBody = [0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x3c, ...tvMqttStr(sender)];
        ws.send(tvMqttPacket(0x10, connectBody));
      };

      ws.onmessage = (ev) => {
        const data = new Uint8Array(ev.data);
        if (data.length < 4) return;
        const ptype = data[0] & 0xf0;
        if (ptype === 0x20) {
          if (data[3] !== 0) {
            fail(new Error('Canal de pareamento recusou a conexao (codigo ' + data[3] + ').'));
            return;
          }
          const pubBody = [...tvMqttStr(topic), ...tvUtf8Bytes(payloadJson)];
          ws.send(tvMqttPacket(0x30, pubBody));
          try { ws.send(new Uint8Array([0xe0, 0x00]).buffer); } catch (_) {}
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            setTimeout(() => { try { ws.close(); } catch (_) {} }, 150);
            resolve({ code: cleanCode, count: addons.length, serverUrl });
          }
        }
      };

      ws.onerror = () => fail(new Error('Erro de rede ao enviar configuracoes para a TV.'));
      ws.onclose = () => {
        if (!settled) fail(new Error('Conexao encerrada antes do envio para a TV.'));
      };
    });
  }

  function backupNormName(s) {
    let str = String(s || '').toLowerCase();
    try { if (str.normalize) str = str.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
    str = str.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ');
    str = str.replace(/\b(fhd|uhd|hd|sd|4k|1080p|720p|hevc|h265|br|brasil|brazil|tv|ao vivo|live|plus)\b/gi, ' ');
    return str.replace(/[^a-z0-9]+/g, '');
  }

  function backupDigits(s) {
    const m = String(s || '').replace(/\b(4k|8k|1080p|720p|480p|576i|h265|h264|fhd|uhd|hd|sd|24\/7)\b/gi, ' ').match(/\d+/g);
    return m ? m.join('') : '';
  }

  let backupTvCatalogCache = null;

  async function bootstrapPendingAddons() {
    let changed = false;
    for (let i = 0; i < cfg.addons.length; i++) {
      const a = cfg.addons[i];
      if (!a || a.enabled === false || !a.url) continue;
      if (!a.needsManifestFetch && !(a.url === BACKUP_STREMIO_MANIFEST && (!a.catalogs || !a.catalogs.length))) continue;
      try {
        const res = await fetch(a.url);
        if (!res.ok) continue;
        const manifest = await res.json();
        if (manifest && manifest.id && manifest.name) {
          cfg.addons[i] = {
            id: String(manifest.id),
            name: String(manifest.name),
            url: a.url,
            enabled: true,
            builtin: false,
            needsManifestFetch: false,
            resources: Array.isArray(manifest.resources) ? manifest.resources : ['catalog', 'meta', 'stream'],
            types: Array.isArray(manifest.types) ? manifest.types : ['tv', 'channel', 'movie', 'series'],
            idPrefixes: Array.isArray(manifest.idPrefixes) ? manifest.idPrefixes : null,
            catalogs: Array.isArray(manifest.catalogs) ? manifest.catalogs : [],
          };
          changed = true;
        }
      } catch (_) {}
    }
    if (changed) saveCfg();
  }

  async function loadBackupTvCatalogs() {
    if (backupTvCatalogCache && backupTvCatalogCache.length) return backupTvCatalogCache;
    await bootstrapPendingAddons();
    const out = [];
    const seenIds = new Set();
    const tvTypeMap = { tv: 1, channel: 1, channels: 1, live: 1, iptv: 1, adult: 1, xxx: 1 };
    const tvMetaRe = /(tv|live|iptv|canal|canais|channel|brasil|brazil|portug|\bpt\b|\bbr\b|telecine|filmes|esport|infantil|\+18|adult|xxx)/i;
    const priorityGenreRe = /(brasil|brazil|portug|\bpt\b|\bbr\b|telecine|filme|hbo|esport|sport|infantil|kids|notic|news|doc|variedad|abert|adult|\+18|xxx|all|todos)/i;
    const adultRe = /(\+18|adult|xxx|porn|sex|erotic|playboy|sexy|venus|penthouse|redlight|brazzers|hustler|vivid|xvideos|xnxx|onlyfans|hentai)/i;
    const ptDetectRe = /(brasil|brazil|\bpt\b|\bbr\b|portugu|telecine|globo|record|sbt|band|redetv|cultura|sportv|premiere|combate|gnt|multishow|gloob|megapix|canal\s*brasil|jovem\s*pan|globonews|bandnews|rede\s*vida|cancao\s*nova|aparecida|tv\s*brasil|futura|agro|rural|boi|dublado|nacional|legenda|portugal|rtp|sic|tvi)/i;

    const addons = cfg.addons.slice().sort((a, b) => {
      const ab = a && a.url === BACKUP_STREMIO_MANIFEST ? 0 : 1;
      const bb = b && b.url === BACKUP_STREMIO_MANIFEST ? 0 : 1;
      return ab - bb;
    });

    const jobs = [];
    const seenJobs = new Set();
    const pushJob = (j) => {
      if (jobs.length >= 40 || seenJobs.has(j.url)) return;
      seenJobs.add(j.url);
      jobs.push(j);
    };

    for (const a of addons) {
      if (!a || a.enabled === false || a.id === 'com.linvo.cinemeta' || a.id === 'org.stremio.opensubtitlesv3') continue;
      if (!Array.isArray(a.catalogs) || !a.catalogs.length) continue;
      const base = addonBaseUrl(a.url);
      const isBackupSrv = a.url === BACKUP_STREMIO_MANIFEST;
      for (const cat of a.catalogs) {
        if (!cat || !cat.id || !cat.type) continue;
        const ctLow = String(cat.type).toLowerCase();
        const txt = `${cat.id} ${cat.name || ''}`;
        if (!tvTypeMap[ctLow] && !tvMetaRe.test(txt) && !(isBackupSrv && ctLow !== 'movie' && ctLow !== 'series')) continue;

        const extras = Array.isArray(cat.extra) ? cat.extra : [];
        const genreExtra = extras.find((e) => e && e.name === 'genre' && Array.isArray(e.options) && e.options.length > 0);
        const catBase = `${base}/catalog/${encodeURIComponent(cat.type)}/${encodeURIComponent(cat.id)}`;
        const genreRequired = !!(genreExtra && genreExtra.isRequired);

        if (!genreRequired) {
          pushJob({ addon: a, type: cat.type, group: cat.name || a.name || 'Stremio TV', genre: '', catBase, url: `${catBase}.json` });
        }
        if (genreExtra) {
          let chosen = genreExtra.options.filter((o) => o && priorityGenreRe.test(String(o))).slice(0, 18);
          if (genreRequired && !chosen.length) chosen = genreExtra.options.filter(Boolean).slice(0, 18);
          for (const opt of chosen) {
            const optStr = String(opt);
            pushJob({
              addon: a,
              type: cat.type,
              group: `${cat.name || a.name || 'Stremio TV'} - ${optStr}`,
              genre: optStr,
              catBase,
              url: `${catBase}/genre=${encodeURIComponent(optStr)}.json`,
            });
          }
        }
      }
    }

    const fetchPage = async (job, page = 0) => {
      const url = page === 0
        ? job.url
        : `${job.catBase}/${job.genre ? `genre=${encodeURIComponent(job.genre)}&` : ''}skip=${page * 100}.json`;
      try {
        const r = await fetch(url);
        if (!r.ok) return;
        const data = await r.json();
        const metas = Array.isArray(data && data.metas) ? data.metas : [];
        for (const m of metas) {
          if (!m || !m.id || !m.name) continue;
          const mType = m.type || job.type;
          const key = `stremio://${mType}/${m.id}`;
          if (seenIds.has(key)) continue;
          seenIds.add(key);
          const mName = String(m.name).trim();
          const inlineUrls = [];
          if (m.url && /^https?:\/\//i.test(String(m.url))) inlineUrls.push(String(m.url));
          if (Array.isArray(m.streams)) {
            for (const mst of m.streams) {
              if (mst && mst.url && /^https?:\/\//i.test(String(mst.url)) && !inlineUrls.includes(String(mst.url))) {
                inlineUrls.push(String(mst.url));
              }
            }
          }
          const isAdult = adultRe.test(`${job.group} ${mName} ${job.addon.name || ''}`);
          const isPt = ptDetectRe.test(`${job.group} ${mName} ${job.genre || ''} ${job.addon.name || ''}`);
          out.push({
            addon: job.addon,
            type: mType,
            id: String(m.id),
            name: mName,
            logo: m.logo || m.poster || m.background || '',
            group: job.group,
            isAdult,
            isPt,
            directStreamUrl: inlineUrls[0] || '',
            altUrls: inlineUrls,
          });
        }
        if (metas.length >= 80 && page < 1) {
          await fetchPage(job, page + 1);
        }
      } catch (_) {}
    };

    const BATCH = 4;
    for (let i = 0; i < jobs.length; i += BATCH) {
      await Promise.all(jobs.slice(i, i + BATCH).map((j) => fetchPage(j, 0)));
    }
    backupTvCatalogCache = out;
    return out;
  }

  async function resolveStremioTvItem(item) {
    if (!item) return null;
    if (item.directStreamUrl && /^https?:\/\//i.test(item.directStreamUrl)) {
      return { url: item.directStreamUrl, altUrls: item.altUrls || [item.directStreamUrl], addonName: (item.addon && item.addon.name) || 'Backup Stremio' };
    }
    try {
      const base = addonBaseUrl(item.addonUrl || (item.addon && item.addon.url) || BACKUP_STREMIO_MANIFEST);
      const r = await fetch(`${base}/stream/${encodeURIComponent(item.type || 'tv')}/${encodeURIComponent(item.id || '')}.json`);
      if (!r.ok) return null;
      const data = await r.json();
      const streams = Array.isArray(data && data.streams) ? data.streams : [];
      const srv = String(cfg.stremioServerUrl || '').trim().replace(/\/+$/, '');
      const validUrls = [];
      for (const st of streams) {
        if (st && st.url && /^https?:\/\//i.test(st.url) && !validUrls.includes(st.url)) {
          validUrls.push(st.url);
        } else if (st && st.infoHash && srv && /^https?:\/\//i.test(srv)) {
          const fIdx = typeof st.fileIdx === 'number' && st.fileIdx >= 0 ? st.fileIdx : 0;
          const tUrl = `${srv}/${encodeURIComponent(st.infoHash)}/${fIdx}`;
          if (!validUrls.includes(tUrl)) validUrls.push(tUrl);
        }
      }
      if (validUrls.length) {
        return { url: validUrls[0], altUrls: validUrls, addonName: item.addonName || (item.addon && item.addon.name) || 'Backup Stremio' };
      }
    } catch (_) {}
    return null;
  }

  async function resolveBackupChannelStream(channelName) {
    const targetNorm = backupNormName(channelName);
    const targetDig = backupDigits(channelName);
    if (!targetNorm) return null;
    const list = await loadBackupTvCatalogs();
    const hit = list.find((item) => {
      if (item.isAdult) return false;
      const n2 = backupNormName(item.name);
      if (!n2 || backupDigits(item.name) !== targetDig) return false;
      return n2 === targetNorm || (targetNorm.length >= 4 && n2.length >= 4 && (n2.startsWith(targetNorm) || targetNorm.startsWith(n2)));
    });
    if (!hit) return null;
    const resolved = await resolveStremioTvItem(hit);
    return resolved ? { url: resolved.url, addonName: resolved.addonName } : null;
  }

  window.RMFNuvio = {
    isEnabled: () => cfg.enabled,
    isLoading: () => store.loading,
    getAddons: () => cfg.addons.slice(),
    getStremioServerUrl: () => cfg.stremioServerUrl || '',
    setStremioServerUrl: (url) => {
      cfg.stremioServerUrl = String(url || '').trim().replace(/\/+$/, '');
      store.streamCache = {};
      saveCfg();
    },
    lastHadTorrentWithoutServer: () => !!store.lastHadTorrentNoServer,
    getMovies: (q) => (q && q.trim().length >= 3 && Array.isArray(store.searchMovies) ? store.searchMovies : store.movies),
    getSeries: (q) => (q && q.trim().length >= 3 && Array.isArray(store.searchSeries) ? store.searchSeries : store.series),
    getBaseMovies: () => store.movies,
    getBaseSeries: () => store.series,
    findById: (id) => {
      const lists = [store.movies, store.series, store.searchMovies || [], store.searchSeries || []];
      for (const l of lists) {
        const found = l.find((x) => x.id === id);
        if (found) return found;
      }
      return null;
    },
    installAddon,
    installPublicDomainPreset,
    importStremioAccount,
    sendIntegrationsToTv,
    startReceivePairingCode,
    stopReceivePairing,
    resetDefaults,
    syncLibrary,
    loadMore,
    searchRemote,
    fetchMeta,
    fetchStreams,
    fetchSubtitles,
    resolveBackupChannelStream,
    getStremioTvCatalogs: loadBackupTvCatalogs,
    resolveStremioTvItem,
  };

  function boot() {
    bindUi();
    bootstrapPendingAddons();
    syncLibrary(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
