/* RMF PLAY v3.4 | Biblioteca Nuvio (Protocolo Addons Nuvio / Stremio manifest.json) */
(() => {
  'use strict';

  const STORAGE_KEY = 'rmf_nuvio_v1';
  const FALLBACK_POSTER = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png';

  const DEFAULT_ADDONS = [
    {
      id: 'com.linvo.cinemeta',
      name: 'Cinemeta (Catálogo Oficial Nuvio)',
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
  ];

  const GENRE_PT = {
    Action: 'Ação',
    Adventure: 'Aventura',
    Animation: 'Animação',
    Biography: 'Documentários',
    Comedy: 'Comédia',
    Crime: 'Suspense',
    Documentary: 'Documentários',
    Drama: 'Drama',
    Family: 'Animação',
    Fantasy: 'Aventura',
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
          return { enabled: parsed.enabled !== false, addons };
        }
      }
    } catch (_) {}
    return { enabled: true, addons: JSON.parse(JSON.stringify(DEFAULT_ADDONS)) };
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
    metaCache: {},
    streamCache: {},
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

  function translateGenre(genresArr) {
    const arr = Array.isArray(genresArr) ? genresArr : (genresArr ? [genresArr] : []);
    for (const raw of arr) {
      const key = String(raw || '').trim();
      if (GENRE_PT[key]) return GENRE_PT[key];
      if (key) return key;
    }
    return 'Clássicos';
  }

  function mapMeta(meta, kind, addon) {
    const mid = String((meta && meta.id) || '');
    const rawGenres = (meta && (meta.genres || meta.genre)) || [];
    const yr = String((meta && (meta.releaseInfo || meta.year)) || '');
    const imdbRating = (meta && meta.imdbRating) ? String(meta.imdbRating) : '';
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
      genre: translateGenre(rawGenres),
      genres: Array.isArray(rawGenres) ? rawGenres : (rawGenres ? [rawGenres] : []),
      rating: imdbRating ? `★ ${imdbRating}` : 'NUVIO',
      imdbRating,
      runtime: (meta && meta.runtime) || '',
      addonBase: addonBaseUrl(addon.url),
      addonName: addon.name || addon.id,
      url: '',
      seasons: [],
      active: true,
    };
  }

  function mergeUnique(target, incoming) {
    const seen = new Set(target.map((x) => x.nuvioId));
    let added = 0;
    for (const item of incoming) {
      if (!seen.has(item.nuvioId)) {
        seen.add(item.nuvioId);
        target.push(item);
        added++;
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

  async function syncLibrary(forceReset) {
    if (!cfg.enabled) {
      store.movies = [];
      store.series = [];
      store.searchMovies = null;
      store.searchSeries = null;
      store.loading = false;
      setStatus('Biblioteca Nuvio desativada.', false);
      notify();
      return;
    }
    if (forceReset) {
      store.movies = [];
      store.series = [];
      store.movieSkip = 0;
      store.seriesSkip = 0;
      store.metaCache = {};
      store.streamCache = {};
    }

    const jobs = [];
    for (const addon of cfg.addons) {
      if (!addon || addon.enabled === false || !Array.isArray(addon.catalogs)) continue;
      const base = addonBaseUrl(addon.url);
      let mCount = 0;
      let sCount = 0;
      for (const cat of addon.catalogs) {
        if (!cat || !cat.id || !cat.type) continue;
        if (cat.type === 'movie' && mCount < 3) {
          mCount++;
          jobs.push({ addon, kind: 'movie', url: `${base}/catalog/movie/${encodeURIComponent(cat.id)}.json` });
        } else if (cat.type === 'series' && sCount < 3) {
          sCount++;
          jobs.push({ addon, kind: 'series', url: `${base}/catalog/series/${encodeURIComponent(cat.id)}.json` });
        }
      }
    }

    if (!jobs.length) {
      store.loading = false;
      setStatus('Nenhum catálogo Nuvio habilitado.', true);
      notify();
      return;
    }

    store.loading = true;
    setStatus(`Sincronizando ${jobs.length} catálogos Nuvio...`, false);
    notify();

    let okCount = 0;
    await Promise.all(
      jobs.map(async (job) => {
        try {
          const resp = await fetch(job.url);
          if (!resp.ok) return;
          const data = await resp.json();
          const metas = Array.isArray(data && data.metas) ? data.metas : [];
          const mapped = metas.filter((m) => m && m.id).map((m) => mapMeta(m, job.kind, job.addon));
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
        : 'Não foi possível carregar os catálogos Nuvio agora.',
      okCount === 0
    );
    notify();
  }

  async function loadMore(kind) {
    if (!cfg.enabled) return 0;
    if (kind === 'movie') store.movieSkip += 50;
    else store.seriesSkip += 50;
    const skip = kind === 'movie' ? store.movieSkip : store.seriesSkip;
    const jobs = [];
    for (const addon of cfg.addons) {
      if (!addon || addon.enabled === false || !Array.isArray(addon.catalogs)) continue;
      const cat = addon.catalogs.find((c) => c && c.type === kind && c.id);
      if (cat) {
        jobs.push({
          addon,
          url: `${addonBaseUrl(addon.url)}/catalog/${kind}/${encodeURIComponent(cat.id)}/skip=${skip}.json`,
        });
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
          const mapped = metas.filter((m) => m && m.id).map((m) => mapMeta(m, kind, job.addon));
          if (kind === 'movie') added += mergeUnique(store.movies, mapped);
          else added += mergeUnique(store.series, mapped);
        } catch (_) {}
      })
    );
    setStatus(`Biblioteca Nuvio: ${store.movies.length} filmes · ${store.series.length} séries`, false);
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
            if (m && m.id) acc.push(mapMeta(m, kind, job.addon));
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
    try {
      const resp = await fetch(`${item.addonBase}/meta/${kind}/${encodeURIComponent(item.nuvioId)}.json`);
      if (!resp.ok) return null;
      const data = await resp.json();
      const meta = data && data.meta;
      if (!meta) return null;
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
    } catch (_) {
      return null;
    }
  }

  async function fetchStreams(kind, streamIdRaw, localMatches) {
    const streamId = String(streamIdRaw || '');
    const cKey = `${kind}:${streamId}`;
    const locals = Array.isArray(localMatches) ? localMatches : [];
    if (store.streamCache[cKey]) return locals.concat(store.streamCache[cKey]);

    const jobs = [];
    for (const addon of cfg.addons) {
      if (!addon || addon.enabled === false) continue;
      if (!addonHasResource(addon, 'stream', kind)) continue;
      jobs.push({
        addon,
        url: `${addonBaseUrl(addon.url)}/stream/${kind}/${encodeURIComponent(streamId)}.json`,
      });
    }
    if (!jobs.length) return locals;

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
            const hasDirect = st.url && /^https?:\/\//i.test(st.url);
            if (!hasDirect) continue;
            remote.push({
              addonName: job.addon.name || job.addon.id,
              title: st.name || st.title || job.addon.name || 'Fonte',
              meta: (st.title || st.description || 'Reprodução direta').replace(/\n+/g, ' · '),
              url: st.url,
              notWebReady: Boolean(st.behaviorHints && st.behaviorHints.notWebReady),
              isDirect: true,
            });
          }
        } catch (_) {}
      })
    );
    remote.sort((a, b) => {
      if (a.notWebReady !== b.notWebReady) return a.notWebReady ? 1 : -1;
      const aPref = /\.(m3u8|mp4)(\?|$)/i.test(a.url) ? 0 : 1;
      const bPref = /\.(m3u8|mp4)(\?|$)/i.test(b.url) ? 0 : 1;
      return aPref - bPref;
    });
    store.streamCache[cKey] = remote;
    return locals.concat(remote);
  }

  function renderSettingsCard() {
    if ($('webNuvioEnabled')) $('webNuvioEnabled').checked = !!cfg.enabled;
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

  window.RMFNuvio = {
    isEnabled: () => cfg.enabled,
    isLoading: () => store.loading,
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
    syncLibrary,
    loadMore,
    searchRemote,
    fetchMeta,
    fetchStreams,
  };

  function boot() {
    bindUi();
    syncLibrary(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
