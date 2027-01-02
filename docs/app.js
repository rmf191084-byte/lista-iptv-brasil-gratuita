/* RMF PLAY | Complete Streaming Platform & GitHub M3U Management Engine */
(() => {
  'use strict';

  const REPO_OWNER = 'rmf191084-byte';
  const REPO_NAME = 'lista-iptv-brasil-gratuita';
  const BRANCH = 'main';
  const RAW_BASE = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${BRANCH}`;
  const RAW_M3U_URL = `${RAW_BASE}/lista.m3u`;
  const GH_API = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}`;
  const ADULT_BLOCK_RE = /\b(\+18|18\+|xxx|adult|adulto|porn|erotic|playboy|brazzers|hustler|penthouse|sex\s*tv)\b/i;

  const MAIN_CATEGORIES = [
    'PARÁ TV', 'TV ABERTA BRASIL', 'PORTUGUÊS', 'ESPANHOL', 'INGLÊS', 'OUTROS IDIOMAS',
    'FILMES', 'SÉRIES', 'INFANTIL', 'ESPORTES',
    'DOCUMENTÁRIOS', 'NOTÍCIAS', 'MÚSICA', 'RELIGIOSOS',
    'RÁDIOS & PODCASTS'
  ];

  const TV_BRAND_CATEGORIES = [
    'GLOBOS', 'REALITY', 'RECORD', 'SBT', 'ABERTOS', 'NOTICIAS',
    'INFANTIL', 'DOCUMENTARIOS', 'DISCOVERY', 'ESPORTES', 'PREMIERES',
    'EVENTOS / STREAMING', 'FUTEBOL PPV', 'NBA PASS LEAGUE',
    'FILMES E SERIES', 'CANAIS LEGENDADOS', 'REDE TELECINE', 'REDE HBO',
    'CINE SKY', 'VARIEDADES', 'MUSICAS', 'DESENHOS 24H'
  ];

  const SKY_BRAND_RULES = {
    'GLOBOS': { re: /\bglobo\b|tv\s*globo|globoplay|tv bahia|rbstv|rbs\s*tv|inter\s*tv|rpc\s*tv|eptv|tv\s*vanguarda|tv\s*liberal|verdes\s*mares|anhanguera|mirante|rede\s*amazonica|tv\s*sergipe/i, notRe: /globo\s*news/i },
    'REALITY': { re: /\b(bbb|big\s*brother|fazenda|reality)\b/i },
    'RECORD': { re: /\brecord\b|recordtv|record\s*tv|sic\s*tv|tv\s*vila\s*real/i, notRe: /record\s*news/i },
    'SBT': { re: /\bsbt\b|tv\s*aratu|jangadeiro|alterosa/i },
    'ABERTOS': { re: /\bband\b|rbatv|bandeirantes|rede\s*tv|\bcultura\b|rede\s*vida|can[cç][aã]o\s*nova|aparecida|\bcnt\b|tv\s*brasil|tv\s*c[aâ]mara|tv\s*senado|tv\s*justi[cç]a|canal\s*gov|\bfutura\b|rede\s*brasil|pai\s*eterno|\brbi\b|canal\s*rural|canal\s*do\s*boi|agro\s*canal|agro\s*mais|agrobrasil|terra\s*viva/i, notRe: /band\s*(news|sports)/i },
    'NOTICIAS': { re: /globo\s*news|band\s*news|record\s*news|\bcnn\b|jovem\s*pan|bloomberg|\bbbc\b|\bdw\b|france\s*24|euronews|al\s*jazeera|cnbc|not[ií]cia|\bnews\b/i },
    'INFANTIL': { re: /cartoon\s*network|cartoonito|discovery\s*kids|\bgloob|nickelodeon|nick\s*jr|disney|tooncast|ra[\s-]*tim[\s-]*bum|zoomoo|\bkids\b|infantil|junior/i },
    'DOCUMENTARIOS': { re: /\bhistory\b|\bh2\b|national\s*geographic|\bnat\s*geo\b|animal\s*planet|\btlc\b|travel\s*box|curiosity|document[aá]rio/i },
    'DISCOVERY': { re: /discovery|investiga[cç][aã]o\s*discovery/i },
    'ESPORTES': { re: /sportv|\bespn\b|band\s*sports|\bcombate\b|fox\s*sport|sport\s*tv|bein\s*sport|eurosport|\bufc\b|\bwwe\b|esporte|sport/i },
    'PREMIERES': { re: /\bpremiere\b/i },
    'EVENTOS / STREAMING': { re: /amazon\s*prime|prime\s*video|paramount|libertadores|disney\+|hbo\s*max|eventos/i },
    'FUTEBOL PPV': { re: /\bdazn\b|nosso\s*futebol|caz[eé]\s*tv|eleven\s*sport|futebol\s*ppv|s[eé]rie\s*d\s*0|carioca\s*\d|paranaense\s*\d|pernambucano\s*\d|catarinense\s*\d/i },
    'NBA PASS LEAGUE': { re: /\bnba\b|league\s*pass/i },
    'FILMES E SERIES': { re: /\ba&e\b|\bamc\b|\baxn\b|canal\s*brasil|cinemax|film\s*&\s*arts|megapix|\bsony\b|\bspace\b|star\s*channel|studio\s*universal|\bsyfy\b|\btcm\b|\btnt\b|universal|warner|pluto\s*tv.*(cine|filme|s[eé]rie)|cinema|filme/i },
    'CANAIS LEGENDADOS': { re: /legendad|\bleg\b|\bsub\b/i },
    'REDE TELECINE': { re: /telecine/i },
    'REDE HBO': { re: /\bhbo\b/i, notRe: /hbo\s*max/i },
    'CINE SKY': { re: /cine\s*sky/i },
    'VARIEDADES': { re: /arte\s*1|boa\s*vontade|\bcurta\b|dog\s*tv|\be!\b|eurochannel|fashion\s*tv|fish\s*tv|food\s*network|\bgnt\b|lifetime|modo\s*viagem|\bnhk\b|\boff\b|prime\s*box|trace\s*brazuca|\bviva\b|woohoo/i },
    'MUSICAS': { re: /\bbis\b|multishow|music\s*box|\bmtv\b|stingray|m[uú]sica|music|clipe|hits|concert/i },
    'DESENHOS 24H': { re: /desenho|anime|cartoon\s*classics|24h|24\/7/i }
  };

  function matchesBrandCategory(ch, brand) {
    if (!ch || ch.isRadio || /RADIO|PODCAST/i.test(ch.group || '')) return false;
    const rule = SKY_BRAND_RULES[brand];
    const name = String(ch.name || '');
    if (rule) {
      return rule.re.test(name) && (!rule.notRe || !rule.notRe.test(name));
    }
    const b = String(brand || '').toLowerCase();
    const gl = String(ch.group || '').toLowerCase();
    const nl = name.toLowerCase();
    return gl === b || nl.includes(b);
  }

  const MOVIE_GENRES = [
    'Lançamentos', 'Ação', 'Aventura', 'Comédia', 'Drama', 'Ficção científica',
    'Terror', 'Suspense', 'Romance', 'Animação', 'Documentários', 'Clássicos'
  ];

  const RATINGS = ['L', '10', '12', '14', '16'];
  const PAGE_SIZE = 48;

  function safeStorageGet(key, fallback) {
    try {
      const v = window.localStorage && localStorage.getItem(key);
      return v !== null && v !== undefined ? v : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeStorageSet(key, val) {
    try {
      if (window.localStorage) localStorage.setItem(key, val);
    } catch (_) {}
  }

  function safeParseJson(str, fallback) {
    try {
      const parsed = JSON.parse(str);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  const state = {
    header: `#EXTM3U url-tvg="${RAW_BASE}/epg.xml.gz" x-tvg-url="${RAW_BASE}/epg.xml.gz"`,
    channels: [],
    pendingChannels: [],
    backupMirrors: { by_name: {}, by_tvg: {} },
    catalog: {
      version: 1,
      adult_category_disabled: true,
      tv_categories: TV_BRAND_CATEGORIES,
      movie_genres: MOVIE_GENRES,
      movies: [],
      series: [],
    },
    epgMap: new Map(), // tvg_id -> [{start, stop, title, desc}]
    epgMapById: new Map(), // lower(tvg_id or base) -> [{start, stop, title, desc}]
    epgMapByName: new Map(), // normEpgName(name) -> [{start, stop, title, desc}]
    epgCategory: 'ALL',
    epgOnlyWithSchedule: false,
    epgLimit: 60,
    epgWindowOffsetHours: 0,
    epgClockTimer: null,
    healthReport: null,
    offlineUrls: new Set(),
    onlineUrls: new Set(),
    activeView: 'home',
    previousCatalogView: 'home',
    activeMainCategory: '',
    activeBrandCategory: '',
    activeSubGroup: '',
    activeMovieGenre: '',
    activeMovieCat: 'ALL',
    activeMovieSort: 'year',
    activeMovieSource: 'all',
    activeSeriesSource: 'all',
    activeSeriesGenre: '',
    activeSeriesCat: 'ALL',
    activeSeriesSort: 'year',
    webAspectMode: 0,
    activeFilters: new Set(),
    searchQuery: '',
    viewMode: 'grid',
    page: 1,
    dirtyCount: 0,
    statsDelta: { added: 0, edited: 0, deleted: 0 },
    favorites: new Set(safeParseJson(safeStorageGet('rmf_iptv_favs', '[]'), [])),
    progress: safeParseJson(safeStorageGet('rmf_iptv_progress', '{}'), {}), // url -> {time, duration, title, poster, kind, id, updatedAt}
    currentDetail: null, // {kind: 'movie'|'series', id, seasonNum}
    editingContext: null, // {ctype, mode:'add'|'edit', id, seriesId, seasonNum, epNum}
    hlsInstance: null,
    currentPlaying: null,
  };

  function normMatchTitle(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
      .replace(/[^a-z0-9]+/g, '');
  }

  function getNuvioMoviesList(q) {
    return window.RMFNuvio ? window.RMFNuvio.getMovies(q) : [];
  }

  function getNuvioSeriesList(q) {
    return window.RMFNuvio ? window.RMFNuvio.getSeries(q) : [];
  }

  function getAllMovies(srcOverride, q) {
    return getNuvioMoviesList(q);
  }

  function getAllSeries(srcOverride, q) {
    return getNuvioSeriesList(q);
  }

  function findMovieById(id) {
    return (state.catalog.movies || []).find((x) => x.id === id) ||
      (window.RMFNuvio ? window.RMFNuvio.findById(id) : null);
  }

  function findSeriesById(id) {
    return (state.catalog.series || []).find((x) => x.id === id) ||
      (window.RMFNuvio ? window.RMFNuvio.findById(id) : null);
  }

  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(msg, type = 'ok') {
    const stack = $('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function saveLocalPrefs() {
    safeStorageSet('rmf_iptv_favs', JSON.stringify(Array.from(state.favorites)));
    safeStorageSet('rmf_iptv_progress', JSON.stringify(state.progress));
  }

  function markDirty(kind = 'edited') {
    state.dirtyCount++;
    if (kind === 'added') state.statsDelta.added++;
    else if (kind === 'deleted') state.statsDelta.deleted++;
    else state.statsDelta.edited++;
    const badge = $('dirtyBadge');
    badge.textContent = `${state.dirtyCount} alteração(ões) pendente(s)`;
    badge.classList.add('visible');
  }

  function clearDirty() {
    state.dirtyCount = 0;
    state.statsDelta = { added: 0, edited: 0, deleted: 0 };
    $('dirtyBadge').classList.remove('visible');
  }

  function mapMainCategory(group, isRadio) {
    const g = (group || '').toUpperCase().trim();
    if (isRadio || g.includes('RADIO') || g.includes('RÁDIO') || g.includes('PODCAST')) return 'RÁDIOS & PODCASTS';
    if (g.startsWith('01 PARA')) return 'PARÁ TV';
    if (g.startsWith('02 TV ABERTA')) return 'TV ABERTA BRASIL';
    if (g.startsWith('02 PORTUGUES')) return 'PORTUGUÊS';
    if (g.startsWith('03 ESPANHOL')) return 'ESPANHOL';
    if (g.startsWith('04 INGLES')) return 'INGLÊS';
    if (g.startsWith('05 OUTROS')) return 'OUTROS IDIOMAS';
    if (g.startsWith('06 FILMES') || g.includes('FILME') || g.includes('HBO') || g.includes('TELECINE') || g.includes('CINEMAX')) return 'FILMES';
    if (g.startsWith('07 SERIES') || g.includes('SERIE') || g.includes('SÉRIE') || g.includes('NOVELA')) return 'SÉRIES';
    if (g.startsWith('08 INFANTIL') || g.includes('INFANTIL') || g.includes('KIDS') || g.includes('ANIME') || g.includes('CARTOON')) return 'INFANTIL';
    if (g.startsWith('09 ESPORTES') || g.includes('ESPORTE') || g.includes('SPORT') || g.includes('ESPN')) return 'ESPORTES';
    if (g.startsWith('10 DOCUMENTARIOS') || g.includes('DOC') || g.includes('CIENCIA') || g.includes('DISCOVERY') || g.includes('HISTORY') || g.includes('NAT GEO')) return 'DOCUMENTÁRIOS';
    if (g.startsWith('11 NOTICIAS') || g.includes('NOTICIA') || g.includes('NOTÍCIA') || g.includes('NEWS') || g.includes('CNN') || g.includes('BBC')) return 'NOTÍCIAS';
    if (g.startsWith('12 MUSICA') || g.includes('MUSICA') || g.includes('MÚSICA') || g.includes('CLIP')) return 'MÚSICA';
    if (g.startsWith('13 RELIGIOSOS') || g.includes('RELIG')) return 'RELIGIOSOS';
    return 'PORTUGUÊS';
  }

  function isLocalhost() {
    return ['localhost', '127.0.0.1'].includes(location.hostname);
  }

  function fetchTextUniversal(url, timeoutMs) {
    if (typeof window.fetch === 'function') {
      return new Promise((resolve, reject) => {
        let done = false;
        const timer = setTimeout(() => {
          if (!done) { done = true; reject(new Error('timeout')); }
        }, timeoutMs || 7000);
        fetch(url, { cache: 'no-store' })
          .then((res) => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
          })
          .then((txt) => {
            if (!done) { done = true; clearTimeout(timer); resolve(txt); }
          })
          .catch((err) => {
            if (!done) { done = true; clearTimeout(timer); reject(err); }
          });
      });
    }
    return new Promise((resolve, reject) => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.timeout = timeoutMs || 7000;
        xhr.onload = function () {
          if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.responseText);
          else reject(new Error('HTTP ' + xhr.status));
        };
        xhr.onerror = function () { reject(new Error('network')); };
        xhr.ontimeout = function () { reject(new Error('timeout')); };
        xhr.send();
      } catch (e) {
        reject(e);
      }
    });
  }

  async function fetchRepoText(relPath) {
    const baseName = relPath.split('/').pop();
    const ts = Date.now();
    const sameOriginUrl = `./data/${baseName}?t=${ts}`;
    const cdnUrl = `https://cdn.jsdelivr.net/gh/${REPO_OWNER}/${REPO_NAME}@${BRANCH}/${relPath}?t=${ts}`;
    const rawUrl = `${RAW_BASE}/${relPath}?t=${ts}`;
    const urls = isLocalhost()
      ? [`../${relPath}?t=${ts}`, sameOriginUrl, rawUrl]
      : [sameOriginUrl, rawUrl, cdnUrl];
    for (const u of urls) {
      try {
        const txt = await fetchTextUniversal(u, 6500);
        if (txt && txt.length > 10) return txt;
      } catch (_) {}
    }
    throw new Error(`Falha ao carregar ${relPath}`);
  }

  async function fetchRepoBuffer(relPath) {
    const baseName = relPath.split('/').pop();
    const ts = Date.now();
    const sameOriginUrl = `./data/${baseName}?t=${ts}`;
    const cdnUrl = `https://cdn.jsdelivr.net/gh/${REPO_OWNER}/${REPO_NAME}@${BRANCH}/${relPath}?t=${ts}`;
    const rawUrl = `${RAW_BASE}/${relPath}?t=${ts}`;
    const urls = isLocalhost()
      ? [`../${relPath}?t=${ts}`, sameOriginUrl, rawUrl]
      : [sameOriginUrl, rawUrl, cdnUrl];
    for (const u of urls) {
      try {
        const res = await fetch(u, { cache: 'no-store' });
        if (res.ok) return await res.arrayBuffer();
      } catch (_) {}
    }
    throw new Error(`Falha ao carregar ${relPath}`);
  }

  // =========================================================
  // M3U PARSER & SERIALIZER
  // =========================================================
  function parseM3U(text) {
    const lines = text.split(/\r?\n/);
    let header = state.header;
    const channels = [];
    let i = 0;
    if (lines[0] && lines[0].trim().startsWith('#EXTM3U')) {
      header = lines[0].trim();
      i = 1;
    }
    let idx = 1;
    while (i < lines.length) {
      const line = lines[i].trim();
      if (line.startsWith('#EXTINF:')) {
        let j = i + 1;
        while (j < lines.length && lines[j].trim().startsWith('#')) j++;
        const url = (lines[j] || '').trim();
        if (url.startsWith('http://') || url.startsWith('https://')) {
          const tvgId = (line.match(/tvg-id="([^"]*)"/) || ['', ''])[1];
          const tvgChno = (line.match(/tvg-chno="([^"]*)"/) || ['', ''])[1].trim();
          const tvgName = (line.match(/tvg-name="([^"]*)"/) || ['', ''])[1];
          const logo = (line.match(/tvg-logo="([^"]*)"/) || ['', ''])[1];
          const group = (line.match(/group-title="([^"]*)"/) || ['', 'TV Aberta'])[1];
          const isRadio = /radio="true"/i.test(line) || /\b(RADIO|RÁDIO|PODCAST)/i.test(group);
          const afterAttrMatch = line.match(/"\s*,\s*(.*)$/);
          const fallbackComma = line.lastIndexOf(',');
          const name = (afterAttrMatch ? afterAttrMatch[1].trim() : (fallbackComma >= 0 ? line.slice(fallbackComma + 1).trim() : tvgName)) || 'Sem Nome';
          const isVod = /\.(mp4|mkv|avi|mov)(\?|$)/i.test(url);
          channels.push({
            id: `ch-${idx++}`,
            name,
            url,
            tvgId,
            chno: tvgChno,
            logo,
            group,
            mainCategory: mapMainCategory(group, isRadio),
            isRadio,
            isVod,
            active: true,
          });
        }
        i = j + 1;
      } else {
        i++;
      }
    }
    return { header, channels };
  }

  function serializeM3U(list = state.channels) {
    const out = [state.header];
    for (const ch of list) {
      if (ch.active === false) continue;
      const rawUrl = String(ch.url || '').trim();
      const emitUrl = (rawUrl.startsWith('stremio://') || ch.isStremioRuntime)
        ? String(ch.fallbackM3uUrl || '').trim()
        : rawUrl;
      if (!emitUrl || emitUrl.startsWith('stremio://')) continue;
      const cleanName = ch.name.replace(/[\r\n]+/g, ' ').replace(/,/g, ' -').replace(/"/g, '').trim();
      const cleanLogo = (ch.logo || '').replace(/"/g, '').trim();
      const cleanGrp = (ch.group || '02 PORTUGUES').replace(/"/g, '').trim();
      const cleanId = (ch.tvgId || '').replace(/"/g, '').trim();
      const cleanChno = String(ch.chno || '').replace(/"/g, '').trim();
      const attrs = [];
      if (cleanId) attrs.push(`tvg-id="${cleanId}"`);
      else if (ch.isVod) attrs.push('tvg-id=""');
      if (cleanChno) attrs.push(`tvg-chno="${cleanChno}"`);
      if (cleanLogo) attrs.push(`tvg-logo="${cleanLogo}"`);
      if (ch.isVod) attrs.push(`tvg-name="${cleanName}"`);
      attrs.push(`group-title="${cleanGrp}"`);
      out.push(`#EXTINF:-1 ${attrs.join(' ')},${cleanName}`);
      out.push(emitUrl);
    }
    return out.join('\n') + '\n';
  }

  // Sync a Movie or Series Episode into state.channels so lista.m3u stays 100% synced!
  function syncVodItemToChannels(item) {
    const idx = state.channels.findIndex((c) => c.url === item.url);
    if (idx >= 0) {
      state.channels[idx] = { ...state.channels[idx], ...item };
    } else {
      state.channels.push({
        id: `ch-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        tvgId: '',
        isRadio: false,
        isVod: true,
        active: item.active !== false,
        mainCategory: item.mainCategory,
        ...item,
      });
    }
  }

  // =========================================================
  // XMLTV EPG PARSER (gzip in-browser)
  // =========================================================
  function parseXmltvDate(str) {
    const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{2})(\d{2}))?/.exec(str || '');
    if (!m) return null;
    const tz = m[7] ? `${m[7]}:${m[8]}` : 'Z';
    return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${tz}`);
  }

  function formatTimeBR(date) {
    const off = (typeof webUiPrefs !== 'undefined' && parseInt(webUiPrefs.epgOffsetHours, 10)) || 0;
    const adj = new Date(date.getTime() + off * 3600000);
    return adj.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: typeof webUiPrefs !== 'undefined' ? !!webUiPrefs.clock12h : false,
      timeZone: 'America/Sao_Paulo',
    });
  }

  let epgLoadPromise = null;
  let historyLoaded = false;

  async function ensureEPGLoaded() {
    if (state.epgMap.size > 0) return;
    if (!epgLoadPromise) {
      $('epgStatusBadge').textContent = 'Carregando guia 48h...';
      epgLoadPromise = loadEPG().finally(() => { epgLoadPromise = null; });
    }
    return epgLoadPromise;
  }

  const EPG_NOISE_RE = /\b(fhd|uhd|hd|sd|4k|1080p|720p|hevc|h265|br|brasil|brazil|tv|ao vivo|live|plus)\b/gi;

  function normEpgName(s) {
    return String(s || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
      .replace(EPG_NOISE_RE, ' ')
      .replace(/[^a-z0-9]+/g, '')
      .trim();
  }

  function getChannelEpgList(chOrId) {
    if (!chOrId) return null;
    if (typeof chOrId === 'string') {
      const exact = state.epgMap.get(chOrId);
      if (exact && exact.length) return exact;
      const low = chOrId.toLowerCase();
      if (state.epgMapById.has(low)) return state.epgMapById.get(low);
      const base = low.split('@')[0];
      if (base && state.epgMapById.has(base)) return state.epgMapById.get(base);
      return null;
    }
    const tid = String(chOrId.tvgId || '').trim();
    if (tid) {
      const exact = state.epgMap.get(tid);
      if (exact && exact.length) return exact;
      const low = tid.toLowerCase();
      if (state.epgMapById.has(low)) return state.epgMapById.get(low);
      const base = low.split('@')[0];
      if (base && state.epgMapById.has(base)) return state.epgMapById.get(base);
    }
    const nk = normEpgName(chOrId.name || '');
    if (nk && state.epgMapByName.has(nk)) return state.epgMapByName.get(nk);
    return null;
  }

  function pushEpgEntry(map, key, entry) {
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(entry);
  }

  function dedupAndSortEpgMap(map) {
    for (const [k, list] of map.entries()) {
      list.sort((a, b) => a.start - b.start);
      const seen = new Set();
      const out = [];
      for (const p of list) {
        const key = `${p.start.getTime()}|${p.title}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push(p);
        }
      }
      map.set(k, out);
    }
  }

  async function loadEPG() {
    const map = new Map();
    const mapById = new Map();
    const mapByName = new Map();
    const now = Date.now();
    const windowStart = now - 2 * 3600 * 1000;
    const windowEnd = now + 24 * 3600 * 1000;
    let loadedAny = false;

    try {
      const buf = await fetchRepoBuffer('epg.xml.gz');
      if (typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('gzip');
        const stream = new Blob([buf]).stream().pipeThrough(ds);
        const xmlText = await new Response(stream).text();
        const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
        const chNames = new Map();
        for (const chEl of doc.querySelectorAll('channel')) {
          const cid = (chEl.getAttribute('id') || '').trim();
          if (!cid) continue;
          const nks = [];
          for (const dn of chEl.querySelectorAll('display-name')) {
            const nk = normEpgName(dn.textContent || '');
            if (nk.length >= 3 && !nks.includes(nk)) nks.push(nk);
          }
          const cidNk = normEpgName(cid);
          if (cidNk.length >= 3 && !nks.includes(cidNk)) nks.push(cidNk);
          chNames.set(cid, nks);
        }
        const progs = doc.querySelectorAll('programme');
        for (const p of progs) {
          const cid = (p.getAttribute('channel') || '').trim();
          const start = parseXmltvDate(p.getAttribute('start'));
          const stop = parseXmltvDate(p.getAttribute('stop'));
          if (!cid || !start || !stop) continue;
          if (stop.getTime() < windowStart || start.getTime() > windowEnd) continue;
          const tEl = p.querySelector('title');
          const title = (tEl && tEl.textContent ? tEl.textContent.trim() : '') || 'Sem título';
          const dEl = p.querySelector('desc');
          const desc = (dEl && dEl.textContent ? dEl.textContent.trim() : '');
          const entry = { start, stop, title, desc };
          pushEpgEntry(map, cid, entry);
          const low = cid.toLowerCase();
          pushEpgEntry(mapById, low, entry);
          const base = low.split('@')[0];
          if (base && base !== low) pushEpgEntry(mapById, base, entry);
          const nks = chNames.get(cid);
          if (nks) {
            for (const nk of nks) pushEpgEntry(mapByName, nk, entry);
          }
        }
        loadedAny = map.size > 0;
      }
    } catch (err) {
      console.warn('EPG xml.gz load skipped:', err);
    }

    // Fallback / complement from docs/data/epg_live.json (Safari/no DecompressionStream + extra name keys)
    try {
      const jsonText = await fetchRepoText('docs/data/epg_live.json');
      const data = JSON.parse(jsonText);
      const byIdObj = (data && data.byId) || {};
      const byNameObj = (data && data.byName) || {};
      for (const [k, items] of Object.entries(byIdObj)) {
        const low = k.toLowerCase();
        const base = low.split('@')[0];
        if (!Array.isArray(items)) continue;
        for (const it of items) {
          if (!Array.isArray(it) || it.length < 3) continue;
          const start = new Date(it[0] * 1000);
          const stop = new Date(it[1] * 1000);
          if (stop.getTime() < windowStart || start.getTime() > windowEnd) continue;
          const entry = { start, stop, title: String(it[2] || 'Sem título'), desc: '' };
          if (!mapById.has(low) || !loadedAny) pushEpgEntry(mapById, low, entry);
          if (base && base !== low && (!mapById.has(base) || !loadedAny)) pushEpgEntry(mapById, base, entry);
          if (!map.has(k) || !loadedAny) pushEpgEntry(map, k, entry);
        }
      }
      for (const [nk, items] of Object.entries(byNameObj)) {
        if (!Array.isArray(items) || mapByName.has(nk)) continue;
        for (const it of items) {
          if (!Array.isArray(it) || it.length < 3) continue;
          const start = new Date(it[0] * 1000);
          const stop = new Date(it[1] * 1000);
          if (stop.getTime() < windowStart || start.getTime() > windowEnd) continue;
          pushEpgEntry(mapByName, nk, { start, stop, title: String(it[2] || 'Sem título'), desc: '' });
        }
      }
      if (mapById.size > 0 || mapByName.size > 0) loadedAny = true;
    } catch (err) {
      console.warn('EPG json fallback skipped:', err);
    }

    if (!loadedAny) {
      if ($('epgStatusBadge')) $('epgStatusBadge').textContent = 'EPG indisponível no momento';
      return;
    }

    dedupAndSortEpgMap(map);
    dedupAndSortEpgMap(mapById);
    dedupAndSortEpgMap(mapByName);

    state.epgMap = map;
    state.epgMapById = mapById;
    state.epgMapByName = mapByName;
    if ($('countEpg')) $('countEpg').textContent = mapById.size;
    if ($('epgStatusBadge')) $('epgStatusBadge').textContent = `${mapById.size} canais com grade ativa`;
    updateStats();
    if (state.activeView === 'epg') renderEpgView(true);
    if (state.activeView === 'channels') renderChannels();
  }

  function getNowAndNext(tvgIdOrCh) {
    const list = getChannelEpgList(tvgIdOrCh);
    if (!list || !list.length) return null;
    const now = Date.now();
    const curIdx = list.findIndex((p) => p.start.getTime() <= now && p.stop.getTime() > now);
    if (curIdx >= 0) {
      const cur = list[curIdx];
      const pct = Math.min(100, Math.max(0, ((now - cur.start.getTime()) / (cur.stop.getTime() - cur.start.getTime())) * 100));
      return { now: cur, next: list[curIdx + 1] || null, pct, upcoming: list.slice(curIdx, curIdx + 5) };
    }
    const nextIdx = list.findIndex((p) => p.start.getTime() > now);
    if (nextIdx >= 0) return { now: null, next: list[nextIdx], pct: 0, upcoming: list.slice(nextIdx, nextIdx + 5) };
    return null;
  }

  // =========================================================
  // INITIAL DATA LOAD
  // =========================================================
  async function loadAllData() {
    try {
      const [m3uText, catText, healthText, pendingText, backupMirrorsText] = await Promise.all([
        fetchRepoText('lista.m3u'),
        fetchRepoText('catalog/catalog.json').catch(() => ''),
        fetchRepoText('reports/health_report.json').catch(() => ''),
        fetchRepoText('catalog/pending_channels.json').catch(() => ''),
        fetchRepoText('docs/data/backup_mirrors.json').catch(() => ''),
      ]);

      const parsed = parseM3U(m3uText);
      state.header = parsed.header;
      state.channels = parsed.channels;

      if (catText) {
        try {
          const cat = JSON.parse(catText);
          state.catalog = { ...state.catalog, ...cat };
        } catch (_) {}
      }

      // Bulletproof fallback: if catalog.json failed or was empty on any device/network,
      // automatically rebuild Movies and Series from the VOD entries inside lista.m3u!
      if (!Array.isArray(state.catalog.movies) || state.catalog.movies.length === 0) {
        const builtMovies = [];
        let mIdx = 1;
        for (const ch of state.channels) {
          if (/^FILMES(?:\s+VOD)?\s*-/i.test(ch.group || '')) {
            const rawGenre = (ch.group || '').replace(/^FILMES(?:\s+VOD)?\s*-\s*/i, '').trim() || 'Clássicos';
            const gMap = { ACAO: 'Ação', ANIMACAO: 'Animação', CLASSICOS: 'Clássicos', COMEDIA: 'Comédia', DOCS: 'Documentários', DRAMA: 'Drama', FAROESTE: 'Aventura', TERROR: 'Terror' };
            builtMovies.push({
              id: `mov-m3u-${mIdx++}`,
              title: ch.name,
              poster: ch.logo || '',
              synopsis: 'Filme gratuito sob demanda disponível no catálogo da lista principal.',
              year: '',
              genre: gMap[rawGenre.toUpperCase()] || rawGenre,
              duration: '',
              rating: '12',
              language: 'Original / PT',
              subtitles: '',
              url: ch.url,
              trailer: '',
              active: true,
            });
          }
        }
        if (builtMovies.length) state.catalog.movies = builtMovies;
      }

      if (!Array.isArray(state.catalog.series) || state.catalog.series.length === 0) {
        const serMap = new Map();
        for (const ch of state.channels) {
          if (/^SERIES(?:\s+VOD)?\s*-/i.test(ch.group || '')) {
            const m = /^(.*?)\s+S(\d+)\s*E(\d+)\s*[-–:]?\s*(.*)$/i.exec(ch.name || '');
            const sName = (m ? m[1] : ch.name).trim();
            const sNum = m ? parseInt(m[2], 10) : 1;
            const eNum = m ? parseInt(m[3], 10) : 1;
            const eTitle = (m && m[4] ? m[4] : `Episódio ${eNum}`).trim();
            if (!serMap.has(sName)) {
              serMap.set(sName, {
                id: `ser-m3u-${serMap.size + 1}`,
                name: sName,
                poster: ch.logo || '',
                description: 'Série gratuita sob demanda disponível na lista principal.',
                year: '',
                genre: (ch.group || '').replace(/^SERIES(?:\s+VOD)?\s*-\s*/i, '').trim() || 'Clássicos',
                rating: '12',
                language: 'Original / PT',
                subtitles: '',
                active: true,
                seasons: [],
              });
            }
            const ser = serMap.get(sName);
            let sea = ser.seasons.find((x) => x.number === sNum);
            if (!sea) {
              sea = { number: sNum, title: `Temporada ${sNum}`, episodes: [] };
              ser.seasons.push(sea);
            }
            sea.episodes.push({ number: eNum, title: eTitle, duration: '', url: ch.url, active: true });
          }
        }
        if (serMap.size) state.catalog.series = Array.from(serMap.values());
      }

      if (pendingText) {
        try {
          const pdoc = JSON.parse(pendingText);
          state.pendingChannels = Array.isArray(pdoc.channels) ? pdoc.channels : [];
        } catch (_) {}
      }

      if (backupMirrorsText) {
        try {
          const bm = JSON.parse(backupMirrorsText);
          if (bm && typeof bm === 'object') {
            state.backupMirrors = {
              by_name: (bm.by_name && typeof bm.by_name === 'object') ? bm.by_name : {},
              by_tvg: (bm.by_tvg && typeof bm.by_tvg === 'object') ? bm.by_tvg : {},
            };
          }
        } catch (_) {}
      }

      if (healthText) {
        try {
          state.healthReport = JSON.parse(healthText);
          const map = (state.healthReport && state.healthReport.link_checks && state.healthReport.link_checks.status_by_url) || {};
          state.offlineUrls = new Set(Object.entries(map).filter(([, s]) => s !== 'online').map(([u]) => u));
          state.onlineUrls = new Set(Object.entries(map).filter(([, s]) => s === 'online').map(([u]) => u));
        } catch (_) {}
      }

      populateCategoryNavs();
      populateSubGroupSelect();
      updateStats();
      const epgCountHint = state.healthReport && state.healthReport.summary && state.healthReport.summary.epg_matched_entries;
      if (epgCountHint && $('countEpg')) $('countEpg').textContent = epgCountHint;
      $('epgStatusBadge').textContent = epgCountHint ? `${epgCountHint} canais com guia EPG` : 'Pronto · carrega sob demanda';
      // Render only the active view on boot for instant startup
      switchView(state.activeView || 'home');
      setTimeout(syncWebStremioTvChannels, 600);
    } catch (err) {
      toast(`Erro ao carregar dados: ${err.message}`, 'err');
    }
  }

  async function syncWebStremioTvChannels() {
    if (!window.RMFNuvio || !window.RMFNuvio.getStremioTvCatalogs) return;
    try {
      const items = await window.RMFNuvio.getStremioTvCatalogs();
      if (!Array.isArray(items) || !items.length) return;
      const normKey = (s) => {
        let str = String(s || '').toLowerCase();
        try { if (str.normalize) str = str.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
        str = str.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ');
        str = str.replace(/\b(fhd|uhd|hd|sd|4k|1080p|720p|hevc|h265|br|brasil|brazil|tv|ao vivo|live|plus)\b/gi, ' ');
        const nk = str.replace(/[^a-z0-9]+/g, '');
        const dig = (String(s || '').replace(/\b(4k|8k|1080p|720p|480p|576i|h265|h264|fhd|uhd|hd|sd|24\/7)\b/gi, ' ').match(/\d+/g) || []).join('');
        return nk ? `${nk}|${dig}` : '';
      };
      const tcMeta = {
        'telecinepremium': { chno: '501', tvgId: 'TelecinePremium.br', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png' },
        'telecinetouch': { chno: '503', tvgId: 'TelecineTouch.br', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png' },
        'telecinefun': { chno: '504', tvgId: 'TelecineFun.br', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png' },
        'telecinepipoca': { chno: '505', tvgId: 'TelecinePipoca.br', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png' },
      };
      const isPtOrBrChannel = (ch) => {
        const txt = `${ch.group || ''} ${ch.name || ''}`;
        if (/(brasil|brazil|portugu|\bpt\b|\bbr\b|tv\s*aberta|telecine|hbo|globo|record|sbt|band|redetv|cultura|sportv|espn|premiere|combate|gnt|multishow|gloob|discovery|history|tnt|space|cinemax|warner|sony|axn|universal|star\s*channel|amc|megapix|canal\s*brasil|jovem\s*pan|cnn\s*brasil)/i.test(txt)) return true;
        return false;
      };

      const stMap = new Map();
      state.stremioTvIndex = {};
      for (const item of items) {
        if (!item || item.isAdult || !item.id || !item.name) continue;
        const fakeUrl = `stremio://${item.type || 'tv'}/${item.id}`;
        state.stremioTvIndex[fakeUrl] = item;
        const k = normKey(item.name);
        if (!k) continue;
        const prev = stMap.get(k);
        const isBackup = item.addon && item.addon.url === 'https://79-182-27-188.sslip.io/manifest.json';
        if (!prev || (isBackup && !(prev.addon && prev.addon.url === 'https://79-182-27-188.sslip.io/manifest.json'))) {
          stMap.set(k, item);
        }
      }

      const usedUrls = new Set();
      let replacedCount = 0;
      let addedCount = 0;

      // Replace existing PT/BR channels with Stremio stream (saving original URL as fallbackM3uUrl)
      for (const ch of state.channels) {
        if (!ch || ch.isRadio || ch.isVod || ch.isStremioRuntime) continue;
        if (!isPtOrBrChannel(ch)) continue;
        const k = normKey(ch.name);
        const hit = k ? stMap.get(k) : null;
        if (!hit) continue;
        const fakeUrl = `stremio://${hit.type || 'tv'}/${hit.id}`;
        if (usedUrls.has(fakeUrl)) continue;
        usedUrls.add(fakeUrl);
        if (!ch.fallbackM3uUrl && ch.url && !String(ch.url).startsWith('stremio://')) {
          ch.fallbackM3uUrl = ch.url;
        }
        ch.url = fakeUrl;
        ch.isStremioRuntime = true;
        ch.stremioItem = hit;
        if (!ch.logo && hit.logo) ch.logo = hit.logo;
        replacedCount++;
      }

      // Insert missing non-adult channels (incl. Telecine Premium/Touch/Fun/Pipoca)
      let seq = 90001;
      for (const item of items) {
        if (!item || item.isAdult || !item.id || !item.name) continue;
        const fakeUrl = `stremio://${item.type || 'tv'}/${item.id}`;
        if (usedUrls.has(fakeUrl)) continue;
        usedUrls.add(fakeUrl);
        const k = normKey(item.name);
        const nOnly = k.split('|')[0] || '';
        const tc = tcMeta[nOnly] || null;
        state.channels.push({
          id: `st-web-${seq++}`,
          name: item.name,
          url: fakeUrl,
          group: tc ? '06 FILMES' : (item.group || 'STREMIO TV'),
          mainCategory: tc ? 'FILMES' : (item.isPt ? 'TV ABERTA BRASIL' : 'STREMIO TV'),
          tvgId: tc ? tc.tvgId : '',
          chno: tc ? tc.chno : '',
          logo: item.logo || (tc ? tc.logo : ''),
          isRadio: false,
          active: true,
          isStremioRuntime: true,
          stremioItem: item,
        });
        addedCount++;
      }

      if (replacedCount || addedCount) {
        populateCategoryNavs();
        updateStats();
        if (state.activeView === 'channels') renderChannels();
      }
    } catch (_) {}
  }

  // =========================================================
  // SIDEBAR NAVIGATION & STATS
  // =========================================================
  function populateCategoryNavs() {
    const mainCounts = {};
    for (const c of MAIN_CATEGORIES) mainCounts[c] = 0;
    for (const ch of state.channels) {
      mainCounts[ch.mainCategory] = (mainCounts[ch.mainCategory] || 0) + 1;
    }

    $('categoryNav').innerHTML = MAIN_CATEGORIES.map((cat) => `
      <button class="nav-btn ${state.activeMainCategory === cat ? 'active' : ''}" data-main-cat="${esc(cat)}">
        <span class="nav-btn-left"><span>${esc(cat)}</span></span>
        <span class="nav-count">${mainCounts[cat] || 0}</span>
      </button>
    `).join('');

    const tcPendCount = Array.isArray(state.pendingChannels)
      ? state.pendingChannels.filter((p) => {
          if (!p || !/telecine\s+(premium|touch|fun|pipoca)/i.test(p.name || '')) return false;
          const pBase = String(p.tvg_id || '').toLowerCase().split('@')[0];
          const pNorm = normMatchTitle(String(p.name || '').replace(/\(.*?\)/g, ''));
          return !state.channels.some((c) => {
            if (!c || !c.url) return false;
            if (pBase && c.tvgId && String(c.tvgId).toLowerCase().split('@')[0] === pBase) return true;
            return pNorm && normMatchTitle(c.name) === pNorm;
          });
        }).length
      : 0;
    $('brandCategoryNav').innerHTML = TV_BRAND_CATEGORIES.map((b) => {
      const baseCnt = state.channels.filter((ch) => matchesBrandCategory(ch, b)).length;
      const cnt = b === 'REDE TELECINE' ? baseCnt + tcPendCount : baseCnt;
      return `
        <button class="nav-btn ${state.activeBrandCategory === b ? 'active' : ''}" data-brand-cat="${esc(b)}">
          <span class="nav-btn-left"><span>${esc(b)}</span></span>
          <span class="nav-count">${cnt}</span>
        </button>
      `;
    }).join('');

    const impSel = $('importCategoryOverride');
    if (impSel && impSel.options.length <= 1) {
      [...MAIN_CATEGORIES, ...TV_BRAND_CATEGORIES].forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c;
        impSel.appendChild(opt);
      });
    }
  }

  function populateSubGroupSelect() {
    const counts = new Map();
    let tradCount = 0;
    let ptCount = 0;
    for (const ch of state.channels) {
      counts.set(ch.group, (counts.get(ch.group) || 0) + 1);
      if (isWebTranslatableChannel(ch)) tradCount++;
      if (isWebPortugueseChannel(ch)) ptCount++;
    }
    const sel = $('subGroupSelect');
    const prev = sel.value;
    sel.innerHTML = '<option value="">Todas as subcategorias (group-title)</option>' +
      `<option value="__TRADUZIVEIS_PT__">🌐 LEGENDA PT-BR (TRADUZIDOS) (${tradCount})</option>` +
      `<option value="__PORTUGUES_BR__">🇧🇷 SÓ PORTUGUÊS (BR / PT) (${ptCount})</option>` +
      [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([g, c]) => `<option value="${esc(g)}">${esc(g)} (${c})</option>`)
        .join('');
    sel.value = prev;
  }

  function computeAuditMetrics() {
    const urlCount = new Map();
    const nameCount = new Map();
    let missingLogo = 0;
    let httpLogo = 0;
    let inactive = 0;
    for (const ch of state.channels) {
      urlCount.set(ch.url, (urlCount.get(ch.url) || 0) + 1);
      const nk = ch.name.toLowerCase();
      nameCount.set(nk, (nameCount.get(nk) || 0) + 1);
      if (!ch.logo) missingLogo++;
      else if (ch.logo.startsWith('http://')) httpLogo++;
      if (ch.active === false) inactive++;
    }
    const dupUrls = [...urlCount.entries()].filter(([, c]) => c > 1);
    const dupNames = [...nameCount.entries()].filter(([, c]) => c > 1);
    return { urlCount, nameCount, dupUrls, dupNames, missingLogo, httpLogo, inactive };
  }

  function updateStats() {
    const total = state.channels.length;
    const liveTv = state.channels.filter((c) => !c.isRadio && !c.isVod).length;
    const radios = state.channels.filter((c) => c.isRadio).length;
    const nMovies = window.RMFNuvio ? window.RMFNuvio.getBaseMovies().length : 0;
    const nSeries = window.RMFNuvio ? window.RMFNuvio.getBaseSeries().length : 0;
    const mCount = nMovies;
    const sCount = nSeries;
    const audit = computeAuditMetrics();

    $('countAll').textContent = total.toLocaleString('pt-BR');
    $('countMovies').textContent = mCount;
    $('countSeries').textContent = sCount;
    $('statTotal').textContent = total.toLocaleString('pt-BR');
    $('statSplit').textContent = `${liveTv.toLocaleString('pt-BR')} TV · ${radios.toLocaleString('pt-BR')} Rádios/Podcasts`;

    const epgMatched = state.channels.filter((c) => c.tvgId && state.epgMap.has(c.tvgId)).length;
    $('statEpg').textContent = epgMatched || (state.healthReport && state.healthReport.summary && state.healthReport.summary.epg_matched_entries) || 0;
    const epgProgsVal = state.healthReport && state.healthReport.summary && state.healthReport.summary.epg_programmes; $('statEpgProgs').textContent = `${epgProgsVal ? epgProgsVal.toLocaleString('pt-BR') : '—'} programas no guia`;

    const lc = state.healthReport && state.healthReport.link_checks;
    if (lc && lc.total_checked) {
      const pct = Math.round((lc.online_count / lc.total_checked) * 100);
      $('statHealth').textContent = `${pct}%`;
      $('statHealthSub').textContent = `${lc.online_count}/${lc.total_checked} verificados online`;
    } else {
      $('statHealth').textContent = 'OK';
      $('statHealthSub').textContent = 'Sintaxe M3U validada';
    }

    $('statVod').textContent = `${mCount}F · ${sCount}S`;
    $('statAlertsSub').textContent = `${nMovies + nSeries} títulos Nuvio · ${audit.missingLogo} sem logo`;
    $('countIssues').textContent = audit.dupUrls.length + audit.dupNames.length + state.offlineUrls.size;
  }

  // =========================================================
  // VIEW 0: HOME / STREAMING PLATFORM HUB
  // =========================================================
  function renderPosterCard(item, kind) {
    const favKey = `${kind}:${item.id}`;
    const isFav = state.favorites.has(favKey);
    const prog = item.url ? state.progress[item.url] : null;
    const pct = prog && prog.duration > 0 ? Math.min(100, Math.round((prog.time / prog.duration) * 100)) : 0;
    const sub = kind === 'movie'
      ? `${item.year || ''} · ${item.genre || ''}`.replace(/^\s*·\s*/, '')
      : (item.isNuvio && (!item.seasons || !item.seasons.length)
        ? `${item.year || 'Série'} · ${item.genre || 'Nuvio'}`
        : `${(item.seasons && item.seasons.length) || 1} temp. · ${(item.seasons || []).reduce((a, s) => a + s.episodes.length, 0)} eps.`);
    const title = kind === 'movie' ? item.title : item.name;

    const srcBadge = item.sourceBadge || 'NUVIO';
    const srcCls = srcBadge === 'STREMIO' ? 'poster-nuvio-tag stremio' : 'poster-nuvio-tag nuvio';
    return `
      <article class="poster-card ${item.active === false ? 'inactive-item' : ''}" data-open-detail="${kind}" data-id="${esc(item.id)}">
        <div class="poster-img-wrap">
          ${item.isNuvio ? `<span class="${srcCls}">${esc(srcBadge)}</span>` : ''}
          <img src="${esc(item.poster)}" alt="${esc(title)}" loading="lazy" onerror="this.src='https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png'" />
          <span class="poster-rating">${esc(item.rating || 'L')}</span>
          <button class="poster-fav-btn ${isFav ? 'fav-active' : ''}" data-toggle-fav="${esc(favKey)}" title="Favoritar">${isFav ? '★' : '☆'}</button>
          ${pct > 2 ? `<div class="poster-progress"><div class="poster-progress-fill" style="width:${pct}%"></div></div>` : ''}
        </div>
        <div class="poster-body">
          <div class="poster-title" title="${esc(title)}">${esc(title)}</div>
          <div class="poster-sub">${esc(sub)}</div>
        </div>
      </article>
    `;
  }

  function renderHeartSvg(filled) {
    return filled
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  }

  function renderHomeView() {
    const nMoviesHome = getNuvioMoviesList('');
    const nSeriesHome = getNuvioSeriesList('');
    const liveTvCount = state.channels.filter((c) => !c.isRadio && !c.isVod && c.active !== false).length;
    const plCount = (typeof webPlaylists !== 'undefined' && Array.isArray(webPlaylists)) ? webPlaylists.length : 1;

    // Hub de 5 blocos estilo Smart TV RMF PLAY
    const hubGrid = $('webHomeHubGrid');
    if (hubGrid) {
      hubGrid.innerHTML = `
        <button type="button" class="web-hub-tile" data-goto-view="channels">
          <div class="web-hub-ico ico-canais">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M8 21h8M12 19v2"/><polygon points="10,9.5 15,12 10,14.5" fill="#fff" stroke="none"/></svg>
          </div>
          <span class="web-hub-label">Canais</span>
          <span class="web-hub-count">${liveTvCount.toLocaleString('pt-BR')} ao vivo</span>
        </button>
        <button type="button" class="web-hub-tile" data-goto-view="movies">
          <div class="web-hub-ico ico-filmes">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2.5"/><line x1="7" y1="4" x2="7" y2="20"/><line x1="17" y1="4" x2="17" y2="20"/><line x1="2" y1="12" x2="22" y2="12"/></svg>
          </div>
          <span class="web-hub-label">Filmes</span>
          <span class="web-hub-count">${nMoviesHome.length} títulos</span>
        </button>
        <button type="button" class="web-hub-tile" data-goto-view="series">
          <div class="web-hub-ico ico-series">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M7 20h10"/><polygon points="10.5,8 15,10 10.5,12" fill="#fff" stroke="none"/></svg>
          </div>
          <span class="web-hub-label">Séries</span>
          <span class="web-hub-count">${nSeriesHome.length} séries</span>
        </button>
        <button type="button" class="web-hub-tile" data-goto-view="playlists">
          <div class="web-hub-ico ico-listas">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1.2" fill="#fff" stroke="none"/><circle cx="4" cy="12" r="1.2" fill="#fff" stroke="none"/><circle cx="4" cy="18" r="1.2" fill="#fff" stroke="none"/></svg>
          </div>
          <span class="web-hub-label">Listas</span>
          <span class="web-hub-count">${plCount} ${plCount === 1 ? 'lista' : 'listas'}</span>
        </button>
        <button type="button" class="web-hub-tile" data-goto-view="media-manager">
          <div class="web-hub-ico ico-videos">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/><path d="M9 10l2 2 4-4"/></svg>
          </div>
          <span class="web-hub-label">Vídeos / Sync</span>
          <span class="web-hub-count">Media Manager</span>
        </button>
      `;
    }

    // Hero Featured Banner (Nuvio & Stremio)
    const featured = nMoviesHome[0];
    if (featured) {
      const favKey = `movie:${featured.id}`;
      const isFav = state.favorites.has(favKey);
      const featBadge = featured.sourceBadge || 'NUVIO & STREMIO';
      $('heroContainer').innerHTML = `
        <div class="ott-hero">
          <img class="ott-hero-bg" src="${esc(featured.background || featured.poster)}" alt="" onerror="this.style.display='none'" />
          <div class="ott-hero-vig"></div>
          <div class="ott-hero-fg">
            <div>
              <span class="ott-feat-pill">${esc(featBadge)}</span>
              <span class="ott-hero-cat">${esc(featured.genre || 'FILMES')}</span>
            </div>
            <h2 class="ott-hero-title">${esc(featured.title)}</h2>
            <div class="ott-hero-actions">
              <button class="ott-btn-white" data-nuvio-play-movie="${esc(featured.id)}">▶ Assistir agora</button>
              <button class="ott-btn-glass" data-open-detail="movie" data-id="${esc(featured.id)}">ⓘ Detalhes</button>
              <button class="ott-btn-glass" data-toggle-fav="${esc(favKey)}">${isFav ? '♥ Favorito' : '♡ Favoritar'}</button>
            </div>
          </div>
        </div>
      `;
    } else {
      $('heroContainer').innerHTML = '';
    }

    // Continue Watching Carousel (respeita preferência showHighlights)
    const showHl = typeof webUiPrefs === 'undefined' || webUiPrefs.showHighlights !== false;
    const cwItems = showHl ? Object.entries(state.progress)
      .map(([url, p]) => ({ url, ...p }))
      .filter((p) => p.time > 5 && (!p.duration || p.time < p.duration * 0.96))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 14) : [];
    const cwSec = $('continueWatchingSection');
    if (cwItems.length) {
      cwSec.style.display = 'block';
      cwSec.innerHTML = `
        <div class="ott-sec-head">
          <div><div class="ott-sec-title">Continuar assistindo</div><div class="ott-sec-sub">Retome de onde parou</div></div>
          <div class="web-rail-arrows">
            <button type="button" class="web-rail-arrow-btn" data-scroll-rail="-1" title="Anterior">◀</button>
            <button type="button" class="web-rail-arrow-btn" data-scroll-rail="1" title="Próximo">▶</button>
          </div>
        </div>
        <div class="carousel-track">
          ${cwItems.map((p) => {
            const pct = p.duration ? Math.min(100, Math.round((p.time / p.duration) * 100)) : 20;
            const mins = Math.floor(p.time / 60);
            return `
              <article class="poster-card" data-play-url="${esc(p.url)}" data-play-title="${esc(p.title)}" data-play-poster="${esc(p.poster || '')}" data-play-kind="${esc(p.kind || 'movie')}" data-play-id="${esc(p.id || '')}">
                <div class="poster-img-wrap">
                  <img src="${esc(p.poster || 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png')}" alt="${esc(p.title)}" loading="lazy" />
                  <div class="poster-progress"><div class="poster-progress-fill" style="width:${pct}%"></div></div>
                </div>
                <div class="poster-body">
                  <div class="poster-title">${esc(p.title)}</div>
                  <div class="poster-sub">Retomar em ${mins} min (${pct}%)</div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;
    } else {
      cwSec.style.display = 'none';
    }

    // Favorites Carousel
    const favSec = $('favoritesSection');
    const favCards = [];
    for (const key of state.favorites) {
      const ci = key.indexOf(':');
      const k = ci >= 0 ? key.slice(0, ci) : key;
      const id = ci >= 0 ? key.slice(ci + 1) : '';
      if (k === 'movie') {
        const m = findMovieById(id);
        if (m) favCards.push(renderPosterCard(m, 'movie'));
      } else if (k === 'series') {
        const s = findSeriesById(id);
        if (s) favCards.push(renderPosterCard(s, 'series'));
      }
    }
    if (favCards.length) {
      favSec.style.display = 'block';
      favSec.innerHTML = `
        <div class="ott-sec-head">
          <div><div class="ott-sec-title">Meus favoritos</div><div class="ott-sec-sub">Seus títulos salvos</div></div>
          <button class="ott-see-all" data-goto-view="favorites">Ver tudo ›</button>
        </div>
        <div class="carousel-track">${favCards.join('')}</div>
      `;
    } else {
      favSec.style.display = 'none';
    }

    // 1. Ao vivo agora (Print 8-9 16:10 tiles with ● AO VIVO)
    const paraAndBrTv = state.channels.filter((c) =>
      c.active !== false && !c.isRadio && /^(01 PARA|02 PORTUGUES|02 TV ABERTA|PARA -|BRASIL -)/i.test(c.group || '')
    ).slice(0, 16);

    const blocks = [];
    if (paraAndBrTv.length) {
      blocks.push(`
        <div class="carousel-section">
          <div class="ott-sec-head">
            <div><div class="ott-sec-title">Ao vivo agora</div><div class="ott-sec-sub">Canais em tempo real</div></div>
            <div style="display:flex;align-items:center;gap:8px;">
              <div class="web-rail-arrows">
                <button type="button" class="web-rail-arrow-btn" data-scroll-rail="-1" title="Anterior">◀</button>
                <button type="button" class="web-rail-arrow-btn" data-scroll-rail="1" title="Próximo">▶</button>
              </div>
              <button class="ott-see-all" data-goto-view="channels">Ver tudo ›</button>
            </div>
          </div>
          <div class="carousel-track">
            ${paraAndBrTv.map((ch) => `
              <button class="ott-live-tile" data-play-ch="${esc(ch.id)}">
                <div class="ott-live-art">
                  ${ch.logo ? `<img src="${esc(ch.logo)}" alt="${esc(ch.name)}" loading="lazy" onerror="this.remove()" />` : `<span style="font-weight:900;font-size:20px;color:#fff;">${esc(ch.name.slice(0, 3).toUpperCase())}</span>`}
                  <span class="ott-ao-vivo"><span class="ott-red-dot"></span>AO VIVO</span>
                </div>
                <div class="ott-tile-name">${esc(ch.name)}</div>
                <div class="ott-tile-sub">Live</div>
              </button>
            `).join('')}
          </div>
        </div>
      `);
    }

    // 2. Em alta · Nuvio & Stremio (Filmes)
    if (nMoviesHome.length) {
      blocks.push(`
        <div class="carousel-section">
          <div class="ott-sec-head">
            <div><div class="ott-sec-title">Em alta · Nuvio &amp; Stremio</div><div class="ott-sec-sub">Filmes integrados (${nMoviesHome.length} filmes)</div></div>
            <div style="display:flex;align-items:center;gap:8px;">
              <div class="web-rail-arrows">
                <button type="button" class="web-rail-arrow-btn" data-scroll-rail="-1" title="Anterior">◀</button>
                <button type="button" class="web-rail-arrow-btn" data-scroll-rail="1" title="Próximo">▶</button>
              </div>
              <button class="ott-see-all" data-goto-view="movies">Ver todos ›</button>
            </div>
          </div>
          <div class="carousel-track">${nMoviesHome.slice(0, 16).map((m) => renderPosterCard(m, 'movie')).join('')}</div>
        </div>
      `);
    }

    // 3. Categorias (Print 9-10 vibrant royal-blue cards with tag watermark)
    const groupOrder = [];
    const seenGrp = new Set();
    for (const c of state.channels) {
      if (c.active !== false && c.group && !seenGrp.has(c.group)) {
        seenGrp.add(c.group);
        groupOrder.push(c.group);
        if (groupOrder.length >= 12) break;
      }
    }
    if (groupOrder.length) {
      const tagSvg = '<svg class="ott-cat-wm" viewBox="0 0 24 24" width="54" height="54" fill="#fff"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>';
      blocks.push(`
        <div class="carousel-section">
          <div class="ott-sec-head">
            <div><div class="ott-sec-title">Categorias</div><div class="ott-sec-sub">Descobrir por gênero</div></div>
            <button class="ott-see-all" data-goto-view="channels">Ver tudo ›</button>
          </div>
          <div class="carousel-track">
            ${groupOrder.map((g) => `<button class="ott-cat-tile" data-jump-subgroup="${esc(g)}">${tagSvg}<span>${esc(g)}</span></button>`).join('')}
          </div>
        </div>
      `);
    }

    // 4. Séries · Nuvio & Stremio
    if (nSeriesHome.length) {
      blocks.push(`
        <div class="carousel-section">
          <div class="ott-sec-head">
            <div><div class="ott-sec-title">Séries · Nuvio &amp; Stremio</div><div class="ott-sec-sub">Séries integradas (${nSeriesHome.length} séries)</div></div>
            <div style="display:flex;align-items:center;gap:8px;">
              <div class="web-rail-arrows">
                <button type="button" class="web-rail-arrow-btn" data-scroll-rail="-1" title="Anterior">◀</button>
                <button type="button" class="web-rail-arrow-btn" data-scroll-rail="1" title="Próximo">▶</button>
              </div>
              <button class="ott-see-all" data-goto-view="series">Ver todas ›</button>
            </div>
          </div>
          <div class="carousel-track">${nSeriesHome.slice(0, 16).map((s) => renderPosterCard(s, 'series')).join('')}</div>
        </div>
      `);
    }

    $('homeCarousels').innerHTML = blocks.join('');
    if ($('countFavs')) $('countFavs').textContent = state.favorites.size;
  }

  // =========================================================
  // VIEW 1: CHANNELS (TV AO VIVO & RADIOS — PRINT 11 STYLE)
  // =========================================================
  function getFilteredChannels() {
    const q = state.searchQuery.trim().toLowerCase();
    const audit = state.activeFilters.has('dup') ? computeAuditMetrics() : null;
    const hidden = (typeof webUiPrefs !== 'undefined' && webUiPrefs.hiddenCats) || {};
    const wantTrad = state.activeSubGroup === '__TRADUZIVEIS_PT__' || state.activeFilters.has('tradpt');
    const wantPt = state.activeSubGroup === '__PORTUGUES_BR__' || state.activeFilters.has('pt');
    const isSpecialGroup = state.activeSubGroup === '__TRADUZIVEIS_PT__' || state.activeSubGroup === '__PORTUGUES_BR__';
    const out = state.channels.filter((ch) => {
      if (state.activeMainCategory && ch.mainCategory !== state.activeMainCategory) return false;
      if (state.activeBrandCategory) {
        if (!matchesBrandCategory(ch, state.activeBrandCategory)) return false;
      }
      if (state.activeSubGroup && !isSpecialGroup && ch.group !== state.activeSubGroup) return false;
      if (!q && !state.activeMainCategory && !wantTrad && !wantPt && state.activeSubGroup !== ch.group && hidden[ch.group]) return false;
      if (wantTrad && !isWebTranslatableChannel(ch)) return false;
      if (wantPt && !isWebPortugueseChannel(ch)) return false;
      if (state.activeFilters.has('para') && !/PARA/i.test(ch.group || '')) return false;
      if (state.activeFilters.has('epg') && !(getChannelEpgList(ch))) return false;
      if (state.activeFilters.has('fav') && !state.favorites.has(`ch:${ch.id}`)) return false;
      if (state.activeFilters.has('nologo') && ch.logo) return false;
      if (state.activeFilters.has('offline') && !state.offlineUrls.has(ch.url)) return false;
      if (state.activeFilters.has('inactive') && ch.active !== false) return false;
      if (state.activeFilters.has('dup') && audit) {
        const isDup = (audit.urlCount.get(ch.url) || 0) > 1 || (audit.nameCount.get(ch.name.toLowerCase()) || 0) > 1;
        if (!isDup) return false;
      }
      if (q) {
        const hay = `${ch.chno || ''} ${ch.name} ${ch.group} ${ch.mainCategory} ${ch.tvgId} ${ch.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (q && /^\d+$/.test(q)) {
      out.sort((a, b) => {
        const ac = String(a.chno || '');
        const bc = String(b.chno || '');
        const ra = ac === q ? 0 : (ac.startsWith(q) ? 1 : 2);
        const rb = bc === q ? 0 : (bc.startsWith(q) ? 1 : 2);
        if (ra !== rb) return ra - rb;
        return (parseInt(ac, 10) || 999999) - (parseInt(bc, 10) || 999999);
      });
    } else if (wantTrad) {
      out.sort((a, b) => webTranslatableChannelRank(a) - webTranslatableChannelRank(b));
    }
    return out;
  }

  function renderChannels() {
    const qBar = $('webQuickCatBar');
    if (qBar && typeof webUiPrefs !== 'undefined') {
      const pinned = [...new Set([...(webUiPrefs.quickCats || []), ...(webUiPrefs.customCats || [])].filter(Boolean))];
      if (pinned.length) {
        qBar.innerHTML = `<button type="button" class="chip ${!state.activeSubGroup ? 'active' : ''}" data-quick-cat="">Todas</button>` +
          pinned.map((g) => `<button type="button" class="chip ${state.activeSubGroup === g ? 'active' : ''}" data-quick-cat="${esc(g)}">${esc(g)}</button>`).join('');
      } else {
        qBar.innerHTML = '';
      }
    }

    const telecinePending = Array.isArray(state.pendingChannels)
      ? state.pendingChannels.filter((p) => {
          if (!p || !/telecine\s+(premium|touch|fun|pipoca)/i.test(p.name || '')) return false;
          const pBase = String(p.tvg_id || '').toLowerCase().split('@')[0];
          const pNorm = normMatchTitle(String(p.name || '').replace(/\(.*?\)/g, ''));
          return !state.channels.some((c) => {
            if (!c || !c.url) return false;
            if (pBase && c.tvgId && String(c.tvgId).toLowerCase().split('@')[0] === pBase) return true;
            return pNorm && normMatchTitle(c.name) === pNorm;
          });
        })
      : [];

    const bBar = $('webBrandCatBar');
    if (bBar) {
      const resetChip = state.activeBrandCategory
        ? '<button type="button" class="chip" data-brand-cat="">Todas Emissoras</button>'
        : '';
      bBar.innerHTML = resetChip + TV_BRAND_CATEGORIES.map((b) => {
        const baseCnt = state.channels.filter((ch) => matchesBrandCategory(ch, b)).length;
        const cnt = b === 'REDE TELECINE' ? baseCnt + telecinePending.length : baseCnt;
        const act = state.activeBrandCategory === b ? 'active' : '';
        return `<button type="button" class="chip ${act}" data-brand-cat="${esc(b)}">${esc(b)} (${cnt})</button>`;
      }).join('');
    }

    const filtered = getFilteredChannels();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * PAGE_SIZE;
    const slice = filtered.slice(start, start + PAGE_SIZE);

    $('paginationInfo').textContent = `${filtered.length.toLocaleString('pt-BR')} canal(is) encontrado(s)`;
    if ($('statTotalTop')) $('statTotalTop').textContent = `${filtered.length.toLocaleString('pt-BR')} canais`;
    $('pageIndicator').textContent = `${state.page} / ${totalPages}`;
    $('prevPageBtn').disabled = state.page <= 1;
    $('nextPageBtn').disabled = state.page >= totalPages;

    const container = $('channelContainer');
    const brandPending = state.activeBrandCategory === 'REDE TELECINE' ? telecinePending : [];
    const pendingCardsHtml = brandPending.length
      ? `<div class="ott-ch-list" style="margin-bottom:12px;">${brandPending.map((p) => `
          <article class="ott-ch-row" style="border:1px dashed rgba(96,165,250,0.55);background:rgba(30,58,138,0.12);">
            <div class="ott-ch-logo">
              <img src="${esc(p.logo || '')}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='block'" />
              <span class="logo-fallback" style="display:none">TC</span>
            </div>
            <div class="ott-ch-mid">
              <div class="ott-ch-top">
                <span class="ott-ch-num">${esc(p.sky_chno || '500')}</span>
                <span class="ott-ch-name" title="${esc(p.name)}">${esc(p.name)}</span>
                <span class="badge badge-warn">Aguardando Link</span>
              </div>
              <div class="ott-ch-sub">Pronto para receber seu link autorizado · ${esc(p.category || 'FILMES')}</div>
            </div>
            <div class="ott-ch-actions">
              <button type="button" class="btn btn-primary btn-sm" data-fill-pending="${esc(p.id)}">+ Inserir Link</button>
            </div>
          </article>
        `).join('')}</div>`
      : '';

    if (!slice.length) {
      if (brandPending.length) {
        container.innerHTML = pendingCardsHtml;
        return;
      }
      if (state.activeBrandCategory) {
        container.innerHTML = `
          <div class="empty-state">
            <strong>Emissora ${esc(state.activeBrandCategory)} em amostra</strong><br/>
            <span style="font-size:12.5px;">Aguardando endereço direto <code>.m3u8</code> autorizado para esta emissora.</span>
            <div style="margin-top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" id="brandEmptyAddBtn">+ Adicionar Link .m3u8</button>
              <button type="button" class="btn btn-secondary btn-sm" data-goto-view="free-streaming">Streaming Grátis Oficial</button>
            </div>
          </div>`;
        const addBtn = $('brandEmptyAddBtn');
        if (addBtn) addBtn.addEventListener('click', () => { if ($('newContentBtn')) $('newContentBtn').click(); });
      } else {
        container.innerHTML = `<div class="empty-state"><strong>Nenhum canal encontrado para os filtros atuais.</strong><br/><span style="font-size:12.5px;">Limpe a busca ou troque a categoria selecionada.</span></div>`;
      }
      return;
    }

    if (state.viewMode === 'list') {
      container.innerHTML = `${pendingCardsHtml}
        <div class="channel-table-wrap">
          <table class="channel-table">
            <thead>
              <tr><th>Canal</th><th>Categoria</th><th>Status / EPG</th><th>Ações</th></tr>
            </thead>
            <tbody>
              ${slice.map((ch) => {
                const epg = getNowAndNext(ch.tvgId);
                const off = state.offlineUrls.has(ch.url);
                return `
                  <tr style="${ch.active === false ? 'opacity:0.48' : ''}">
                    <td>${ch.chno ? `<span class="ch-num-badge">${esc(ch.chno)}</span>` : ''}<strong>${esc(ch.name)}</strong><div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono);max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(ch.url)}</div></td>
                    <td><span class="badge">${esc(ch.group)}</span></td>
                    <td>
                      ${ch.active === false ? '<span class="badge badge-warn">Desativado</span>' : off ? '<span class="badge badge-err">Offline</span>' : '<span class="badge badge-ok">Ativo</span>'}
                      ${epg && epg.now ? `<div style="font-size:11.5px;color:var(--text-secondary);margin-top:3px;">${esc(epg.now.title)}</div>` : ''}
                    </td>
                    <td>
                      <div class="toolbar-group">
                        <button class="btn btn-primary btn-sm" data-play-ch="${esc(ch.id)}">▶</button>
                        <button class="btn btn-secondary btn-sm" data-edit-ch="${esc(ch.id)}">Editar</button>
                        <button class="btn btn-secondary btn-sm" data-toggle-ch-active="${esc(ch.id)}">${ch.active === false ? 'Ativar' : 'Desativar'}</button>
                        <button class="btn btn-danger btn-sm" data-del-ch="${esc(ch.id)}">Excluir</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    container.innerHTML = `${pendingCardsHtml}<div class="ott-ch-list">${slice.map((ch, idx) => {
      const num = ch.chno ? String(ch.chno) : String(start + idx + 1).padStart(3, '0');
      const epg = getNowAndNext(ch.tvgId);
      const isFav = state.favorites.has(`ch:${ch.id}`);
      const initials = ch.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'TV';
      return `
        <article class="ott-ch-row" style="${ch.active === false ? 'opacity:0.48' : ''}">
          <div class="ott-ch-logo" data-play-ch="${esc(ch.id)}">
            ${ch.logo ? `<img src="${esc(ch.logo)}" alt="${esc(ch.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='block'" /><span class="logo-fallback" style="display:none">${esc(initials)}</span>` : `<span class="logo-fallback">${esc(initials)}</span>`}
          </div>
          <div class="ott-ch-mid" data-play-ch="${esc(ch.id)}">
            <div class="ott-ch-top">
              <span class="ott-ch-num">${num}</span>
              <span class="ott-ch-name" title="${esc(ch.name)}">${esc(ch.name)}</span>
              <span class="ott-ch-live"><span class="ott-red-dot"></span>${ch.isRadio ? 'RÁDIO' : 'AO VIVO'}</span>
            </div>
            <div class="ott-ch-sub">${epg && epg.now ? `${esc(epg.now.title)} · ${formatTimeBR(epg.now.start)}–${formatTimeBR(epg.now.stop)}` : `Agora ao vivo · ${esc(ch.group)}`}</div>
          </div>
          <div class="ott-ch-actions">
            <button class="ott-mini-admin" data-edit-ch="${esc(ch.id)}" title="Editar">✎</button>
            <button class="ott-mini-admin" data-del-ch="${esc(ch.id)}" title="Excluir">✕</button>
            <button class="ott-heart-btn ${isFav ? 'fav' : ''}" data-toggle-fav="ch:${esc(ch.id)}" title="Favoritar">${renderHeartSvg(isFav)}</button>
          </div>
        </article>
      `;
    }).join('')}</div>`;
  }

  // =========================================================
  // VIEW 2 & 3: MOVIES & SERIES LIBRARIES
  // =========================================================
  function findLocalWebStreams(kind, title, seasonNum, epNum) {
    const target = normMatchTitle(title);
    if (!target) return [];
    const out = [];
    if (kind === 'movie') {
      for (const m of state.catalog.movies || []) {
        if (m.url && normMatchTitle(m.title) === target) {
          out.push({ addonName: 'RMF PLAY Local', title: m.title, meta: 'Catálogo local gratuito', url: m.url, externalUrl: '', isDirect: true });
        }
      }
    } else {
      for (const s of state.catalog.series || []) {
        if (normMatchTitle(s.name) !== target) continue;
        const sea = (s.seasons || []).find((x) => x.number === seasonNum);
        const ep = sea && (sea.episodes || []).find((e) => e.number === epNum);
        if (ep && ep.url) {
          out.push({ addonName: 'RMF PLAY Local', title: `${s.name} S${String(seasonNum).padStart(2, '0')}E${String(epNum).padStart(2, '0')}`, meta: ep.title || 'Episódio local gratuito', url: ep.url, externalUrl: '', isDirect: true });
        }
      }
    }
    return out;
  }

  function renderWebNuvioStreamsHtml(streams, title, poster, kind, id, nuvioKind = '', nuvioStreamId = '', seaNum = 0, epNum = 0) {
    if (!streams || streams.length <= 1) {
      return '';
    }
    return `
      <div style="font-weight:700;font-size:14px;">Trocar fonte / qualidade (${streams.length})</div>
      ${streams.slice(0, 20).map((st) => `
        <div class="nuvio-stream-row direct">
          <div class="nuvio-stream-text">
            <strong>${esc(st.addonName)} · ${esc(st.title)}</strong>
            <span>${esc(st.meta)}</span>
          </div>
          ${st.youtubeId
            ? `<button class="btn btn-primary btn-sm" data-play-yt="${esc(st.youtubeId)}" data-yt-title="${esc(title)}">▶ Reproduzir</button>`
            : `<button class="btn btn-primary btn-sm" data-play-url="${esc(st.url)}" data-play-title="${esc(title)}" data-play-poster="${esc(poster || '')}" data-play-kind="${esc(kind)}" data-play-id="${esc(id)}" data-nuvio-kind="${esc(nuvioKind)}" data-nuvio-sid="${esc(nuvioStreamId)}" data-play-sea="${esc(seaNum || 0)}" data-play-ep="${esc(epNum || 0)}">▶ Reproduzir</button>`}
        </div>
      `).join('')}
    `;
  }

  function webUniqueItems(list) {
    const seen = new Set();
    const out = [];
    for (const it of list) {
      if (!it || !it.id || seen.has(it.id)) continue;
      seen.add(it.id);
      out.push(it);
    }
    return out;
  }

  function webFilterBucket(items, key) {
    return webUniqueItems(items.filter((it) => Array.isArray(it.catalogBuckets) && it.catalogBuckets.includes(key)));
  }

  function webItemHasGenre(item, genreLabel) {
    const target = String(genreLabel || '').toLowerCase();
    if (!target) return true;
    if (Array.isArray(item.genresPt) && item.genresPt.some((g) => String(g || '').toLowerCase() === target)) return true;
    return String(item.genre || '').toLowerCase() === target;
  }

  function buildWebCatalogRails(kind, allItems) {
    const rails = [];
    const topList = webFilterBucket(allItems, 'top');
    if (topList.length) rails.push({ title: 'Em Alta · Nuvio & Stremio', items: topList, moreKey: 'top' });
    else if (allItems.length) rails.push({ title: 'Em Alta · Nuvio & Stremio', items: webUniqueItems(allItems.slice(0, 40)), moreKey: 'top' });

    const yearList = webFilterBucket(allItems, 'year');
    if (yearList.length) rails.push({ title: 'Lançamentos', items: yearList, moreKey: 'year' });

    const ratedList = webFilterBucket(allItems, 'imdbRating');
    if (ratedList.length) rails.push({ title: 'Mais Bem Avaliados (IMDb)', items: ratedList, moreKey: 'imdbRating' });

    const addons = (window.RMFNuvio && window.RMFNuvio.getAddons) ? window.RMFNuvio.getAddons() : [];
    for (const ad of addons) {
      if (!ad || ad.enabled === false || ad.id === 'com.linvo.cinemeta' || !Array.isArray(ad.catalogs)) continue;
      for (const cat of ad.catalogs) {
        if (!cat || cat.type !== kind || !cat.id) continue;
        const bKey = `addon:${ad.id}:${cat.id}`;
        const adItems = webFilterBucket(allItems, bKey);
        if (adItems.length) {
          rails.push({ title: `${ad.name || ad.id}${cat.name ? ` · ${cat.name}` : ''}`, items: adItems, moreKey: bKey });
        }
      }
    }

    const genreOrder = ['Ação', 'Aventura', 'Animação', 'Comédia', 'Drama', 'Ficção científica', 'Suspense', 'Terror', 'Romance', 'Fantasia', 'Documentários', 'Família', 'Clássicos'];
    for (const g of genreOrder) {
      const gItems = webUniqueItems(allItems.filter((it) => webItemHasGenre(it, g)));
      if (gItems.length) rails.push({ title: g, items: gItems, moreKey: `genre:${g}` });
    }
    return rails;
  }

  function renderWebRailsHtml(kind, rails) {
    return rails.map((rail) => `
      <section class="carousel-section">
        <div class="web-rail-head">
          <h2>${esc(rail.title)} <span style="opacity:.55;font-size:13px;font-weight:600;">(${rail.items.length})</span></h2>
          <div class="web-rail-arrows">
            <button type="button" class="web-rail-arrow-btn" data-scroll-rail="-1" title="Anterior">◀</button>
            <button type="button" class="web-rail-arrow-btn" data-scroll-rail="1" title="Próximo">▶</button>
          </div>
        </div>
        <div class="carousel-track">
          ${rail.items.map((it) => renderPosterCard(it, kind)).join('')}
          ${rail.moreKey ? `<button type="button" class="web-rail-more-card" data-nuvio-more-rail="${kind}|${esc(rail.moreKey)}"><strong>+</strong><span>Carregar mais</span></button>` : ''}
        </div>
      </section>
    `).join('');
  }

  const WEB_MOVIE_CATS = [
    { id: 'RESUME', label: 'Retomar para Assistir' },
    { id: 'ALL', label: 'Tudo' },
    { id: 'FAV', label: 'Favoritos' },
    { id: 'ANIMACAO', label: 'Filmes - Animação', genre: 'Animação' },
    { id: 'CINEMA_TV', label: 'Filmes - Cinema TV', genre: 'Cinema TV' },
    { id: 'HISTORIA', label: 'Filmes - História', genre: 'História' },
    { id: 'FAROESTE', label: 'Filmes - Faroeste', genre: 'Faroeste' },
    { id: 'MUSICA', label: 'Filmes - Música', genre: 'Música' },
    { id: 'THRILLER', label: 'Filmes - Thriller', genre: 'Thriller' },
    { id: 'LANCAMENTO', label: 'Filmes - Lançamento' },
    { id: 'AVENTURA', label: 'Filmes - Aventura', genre: 'Aventura' },
    { id: 'ACAO', label: 'Filmes - Ação', genre: 'Ação' },
    { id: 'COMEDIA', label: 'Filmes - Comédia', genre: 'Comédia' },
    { id: 'CRIME', label: 'Filmes - Crime', genre: 'Crime' },
    { id: 'DOCUMENTARIO', label: 'Filmes - Documentário', genre: 'Documentários' },
    { id: 'DRAMA', label: 'Filmes - Drama', genre: 'Drama' },
    { id: 'VARIADOS', label: 'Filmes - Variados' },
    { id: 'FAMILIA', label: 'Filmes - Família', genre: 'Família' },
    { id: 'FANTASIA', label: 'Filmes - Fantasia', genre: 'Fantasia' },
    { id: 'FICCAO', label: 'Filmes - Ficção científica', genre: 'Ficção científica' },
    { id: 'GUERRA', label: 'Filmes - Guerra', genre: 'Guerra' },
    { id: 'LEGENDADO', label: 'Filmes - Legendado' },
    { id: 'ROMANCE', label: 'Filmes - Romance', genre: 'Romance' },
    { id: 'MISTERIO', label: 'Filmes - Mistério', genre: 'Mistério' },
    { id: 'TERROR', label: 'Filmes - Terror', genre: 'Terror' },
  ];

  const WEB_SERIES_CATS = [
    { id: 'RESUME', label: 'Retomar para Assistir' },
    { id: 'ALL', label: 'Tudo' },
    { id: 'FAV', label: 'Favoritos' },
    { id: 'AMC', label: 'Series - AMC+', re: /\bamc\+?\b/i },
    { id: 'APPLE', label: 'Series - Apple TV+', re: /apple\s*tv/i },
    { id: 'BRASIL_PARALELO', label: 'Series - Brasil Paralelo', re: /brasil\s*paralelo/i },
    { id: 'DISNEY', label: 'Series - Disney+', re: /disney/i },
    { id: 'DORAMAS', label: 'Series - Doramas', re: /dorama|k-?drama|korean|corean/i },
    { id: 'GLOBOPLAY', label: 'Series - Globoplay', re: /globoplay|\bglobo\b/i },
    { id: 'HBO', label: 'Series - HBO Max', re: /\bhbo\b|\bmax\b/i },
    { id: 'LEGENDADO', label: 'Series - Legendado' },
    { id: 'NETFLIX', label: 'Series - Netflix', re: /netflix/i },
    { id: 'NOVELAS', label: 'Series - Novelas', re: /\bnovela/i },
    { id: 'NOVELAS_BR', label: 'Series - Novelas Brasileiras', re: /novela.*bras|globoplay.*novela/i },
    { id: 'NOVELAS_TURCAS', label: 'Series - Novelas Turcas', re: /turc|turkish/i },
    { id: 'PARAMOUNT', label: 'Series - Paramount+', re: /paramount/i },
    { id: 'PRIME', label: 'Series - Prime Video', re: /prime\s*video|amazon/i },
    { id: 'VARIADOS', label: 'Series - Variados' },
    { id: 'NOVELAS_MEX', label: 'Series - Novelas Mexicanas', re: /mexic|televisa/i },
    { id: 'ANIMACAO', label: 'Series - Animação', genre: 'Animação' },
    { id: 'ANIMES', label: 'Series - Animes', re: /\banime\b|crunchyroll|naruto|one\s*piece|dragon\s*ball|jujutsu|attack\s*on\s*titan|bleach|demon\s*slayer/i },
    { id: 'NOVELAS_IND', label: 'Series - Novelas Indianas', re: /indian|bollywood/i },
    { id: 'LANCAMENTO', label: 'Series - Lançamento' },
  ];

  function webItemMatchesCat(kind, item, cat) {
    if (!item || !cat) return false;
    if (cat.id === 'ALL') return true;
    if (cat.id === 'RESUME') {
      return !!(item.url && state.progress && state.progress[item.url]);
    }
    if (cat.id === 'FAV') {
      return state.favorites.has(`${kind === 'movie' ? 'movie' : 'series'}:${item.id}`) || state.favorites.has(`nuvio:${item.id}`);
    }
    if (cat.id === 'LANCAMENTO') {
      const yr = parseInt(String(item.year || '').slice(0, 4), 10) || 0;
      return yr >= 2024 || (Array.isArray(item.catalogBuckets) && item.catalogBuckets.includes('year'));
    }
    if (cat.id === 'LEGENDADO') {
      const txt = `${item.title || item.name || ''} ${item.sourceAddonName || ''} ${item.synopsis || item.description || ''}`.toLowerCase();
      return /legend|\bleg\b|\bsub\b/.test(txt) || !!item.isNuvio;
    }
    if (cat.id === 'VARIADOS') {
      return !Array.isArray(item.genresPt) || item.genresPt.length === 0;
    }
    if (cat.genre && webItemHasGenre(item, cat.genre)) return true;
    if (cat.re) {
      const hay = `${item.title || item.name || ''} ${item.sourceAddonName || ''} ${item.synopsis || item.description || ''} ${(item.catalogBuckets || []).join(' ')}`;
      return cat.re.test(hay);
    }
    return false;
  }

  function sortWebVodItems(list, sortMode, kind) {
    return list.slice().sort((a, b) => {
      if (sortMode === 'az') {
        const na = String(kind === 'movie' ? (a.title || a.name) : (a.name || a.title) || '').toLowerCase();
        const nb = String(kind === 'movie' ? (b.title || b.name) : (b.name || b.title) || '').toLowerCase();
        return na.localeCompare(nb, 'pt-BR');
      }
      if (sortMode === 'rating') {
        const ra = parseFloat(a.imdbRating || a.rating || 0) || 0;
        const rb = parseFloat(b.imdbRating || b.rating || 0) || 0;
        if (rb !== ra) return rb - ra;
      }
      const ya = parseInt(String(a.year || '').slice(0, 4), 10) || 0;
      const yb = parseInt(String(b.year || '').slice(0, 4), 10) || 0;
      if (yb !== ya) return yb - ya;
      return (parseFloat(b.imdbRating || b.rating || 0) || 0) - (parseFloat(a.imdbRating || a.rating || 0) || 0);
    });
  }

  function renderWebVodSection(kind) {
    const isMovie = kind === 'movie';
    const q = state.searchQuery.trim().toLowerCase();
    const baseList = isMovie ? getAllMovies('', q) : getAllSeries('', q);
    const cats = isMovie ? WEB_MOVIE_CATS : WEB_SERIES_CATS;
    const activeCat = isMovie ? (state.activeMovieCat || 'ALL') : (state.activeSeriesCat || 'ALL');
    const sortMode = isMovie ? (state.activeMovieSort || 'year') : (state.activeSeriesSort || 'year');
    const sideEl = $(isMovie ? 'movieCatSidebar' : 'seriesCatSidebar');
    const gridEl = $(isMovie ? 'moviesGrid' : 'seriesGrid');
    const moreEl = $(isMovie ? 'moviesLoadMoreWrap' : 'seriesLoadMoreWrap');
    const sortSel = $(isMovie ? 'webMovieSort' : 'webSeriesSort');
    const attr = isMovie ? 'data-wmcat' : 'data-wscat';

    if (sortSel) sortSel.value = sortMode;
    if (sideEl) {
      sideEl.innerHTML = cats.map((c) => {
        const cnt = baseList.filter((it) => webItemMatchesCat(kind, it, c)).length;
        return `<button type="button" class="web-vod-cat-btn ${c.id === activeCat ? 'active' : ''}" ${attr}="${c.id}"><span>${esc(c.label)}</span><span class="cnt">${cnt}</span></button>`;
      }).join('');
    }

    const catObj = cats.find((c) => c.id === activeCat) || cats[1];
    const filtered = baseList.filter((it) => {
      if (!webItemMatchesCat(kind, it, catObj)) return false;
      if (q && !`${it.title || it.name || ''} ${it.genre || ''} ${it.synopsis || it.description || ''} ${it.year || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const sorted = sortWebVodItems(filtered, sortMode, kind);
    const isLoading = window.RMFNuvio && window.RMFNuvio.isLoading();
    if (gridEl) {
      gridEl.innerHTML = sorted.length
        ? `<div class="poster-grid">${sorted.map((it) => renderPosterCard(it, kind)).join('')}</div>`
        : `<div class="empty-state">${isLoading ? 'Carregando biblioteca Nuvio & Stremio...' : (isMovie ? 'Nenhum filme nesta pasta.' : 'Nenhuma série nesta pasta.')}</div>`;
    }
    if (moreEl) {
      const moreKey = catObj && catObj.genre ? `genre:${catObj.genre}` : '';
      moreEl.innerHTML = (window.RMFNuvio && window.RMFNuvio.isEnabled() && !q && activeCat !== 'RESUME' && activeCat !== 'FAV')
        ? (moreKey
          ? `<button class="btn btn-secondary" data-nuvio-more-rail="${kind}|${esc(moreKey)}">+ Carregar mais em ${esc(catObj.label)}</button>`
          : `<button class="btn btn-secondary" data-nuvio-more="${kind}">+ Carregar mais ${isMovie ? 'filmes' : 'séries'}</button>`)
        : '';
    }
  }

  function renderMoviesView() {
    renderWebVodSection('movie');
  }

  function renderSeriesView() {
    renderWebVodSection('series');
  }

  // =========================================================
  // VIEW 4: INDIVIDUAL MOVIE / SERIES DETAIL PAGE
  // =========================================================
  function openDetailPage(kind, id, seasonNum = 1) {
    state.previousCatalogView = state.activeView === 'detail' ? state.previousCatalogView : state.activeView;
    state.currentDetail = { kind, id, seasonNum };
    switchView('detail');
    renderDetailPage();
  }

  function renderDetailPage() {
    const ctx = state.currentDetail;
    if (!ctx) return;
    const container = $('detailContent');

    if (ctx.kind === 'movie') {
      const m = findMovieById(ctx.id);
      if (!m) { switchView('movies'); return; }
      const favKey = `movie:${m.id}`;
      const isFav = state.favorites.has(favKey);

      container.innerHTML = `
        <div class="detail-layout" ${m.imdbId ? `data-imdb-id="${esc(m.imdbId)}"` : ''}>
          <img class="detail-poster" src="${esc(m.poster)}" alt="${esc(m.title)}" />
          <div class="detail-info">
            <div class="badge-row" style="margin-bottom:10px;">
              ${m.isNuvio ? `<span class="badge badge-info">${esc(m.sourceBadge || 'NUVIO')}</span>` : ''}
              <span class="badge badge-warn">${m.isNuvio ? esc(m.rating || 'NUVIO') : `Classificação: ${esc(m.rating || 'L')}`}</span>
              <span class="badge badge-info">${esc(m.genre || 'Filmes')}</span>
              <span class="badge">${esc(m.year || '—')}</span>
              <span class="badge" id="detailRuntimeBadge">${esc(m.runtime || m.duration || '—')}</span>
            </div>
            <h2>${esc(m.title)}</h2>
            <p class="detail-desc" id="detailDescText">${esc(m.synopsis || (m.isNuvio ? 'Carregando sinopse na Biblioteca Nuvio & Stremio...' : 'Sem sinopse cadastrada.'))}</p>
            <div id="detailExtraInfo" style="font-size:12.5px;color:var(--text-secondary);margin-bottom:16px;">
              <strong>Origem:</strong> ${esc(m.addonName || 'Biblioteca Nuvio & Stremio')}
            </div>
            <div class="toolbar-group">
              <button class="btn btn-primary" data-nuvio-play-movie="${esc(m.id)}">▶ Assistir agora</button>
              <span id="detailTrailerBtnWrap"></span>
              <button class="btn btn-secondary" data-toggle-fav="${esc(favKey)}">${isFav ? '★ Favorito' : '☆ Favoritar'}</button>
            </div>
            <div id="webDetailPlayHint" style="font-size:12px;color:var(--text-secondary);margin-top:8px;"></div>
            ${m.isNuvio ? '<div class="nuvio-streams-panel" id="webNuvioStreamsBox" style="display:none;"></div>' : ''}
          </div>
        </div>
      `;

      if (m.isNuvio && window.RMFNuvio) {
        const reqId = m.id;
        window.RMFNuvio.fetchMeta(m).then((meta) => {
          if (!state.currentDetail || state.currentDetail.id !== reqId || !meta) return;
          if ($('detailDescText') && meta.description) $('detailDescText').textContent = meta.description;
          if ($('detailRuntimeBadge') && meta.runtime) $('detailRuntimeBadge').textContent = meta.runtime;
          if ($('detailExtraInfo')) {
            const bits = [`<strong>Origem:</strong> ${esc(m.addonName || 'Biblioteca Nuvio & Stremio')}`];
            if (Array.isArray(meta.director) && meta.director.length) bits.push(`<strong>Direção:</strong> ${esc(meta.director.slice(0, 2).join(', '))}`);
            if (Array.isArray(meta.cast) && meta.cast.length) bits.push(`<strong>Elenco:</strong> ${esc(meta.cast.slice(0, 4).join(', '))}`);
            $('detailExtraInfo').innerHTML = bits.join(' &nbsp;·&nbsp; ');
          }
          if ($('detailTrailerBtnWrap') && Array.isArray(meta.trailers) && meta.trailers[0] && meta.trailers[0].source) {
            $('detailTrailerBtnWrap').innerHTML = `<button class="btn btn-secondary" data-play-yt="${esc(meta.trailers[0].source)}" data-yt-title="Trailer · ${esc(m.title)}">🎬 Assistir Trailer</button>`;
          }
        });
        window.RMFNuvio.fetchStreams('movie', m.nuvioId, []).then((streams) => {
          if (!state.currentDetail || state.currentDetail.id !== reqId) return;
          const hint = $('webDetailPlayHint');
          if (hint) {
            if (streams && streams.length > 0) {
              hint.textContent = `✓ Pronto para reproduzir no player interno (${streams.length} fonte(s))`;
            } else if (window.RMFNuvio.lastHadTorrentWithoutServer && window.RMFNuvio.lastHadTorrentWithoutServer()) {
              hint.textContent = 'Addon retornou torrent: configure o Servidor Stremio Local em Ajustes → Integrações.';
            } else {
              hint.textContent = 'Catálogo oficial (capas e sinopses). Para assistir direto, conecte seu servidor Nuvio (manifest.json) ou conta Stremio em Ajustes → Integrações.';
            }
          }
          const box = $('webNuvioStreamsBox');
          if (box) {
            if (streams && streams.length > 1) {
              box.innerHTML = renderWebNuvioStreamsHtml(streams, m.title, m.poster, 'movie', m.id, 'movie', m.nuvioId);
              box.style.display = 'flex';
            } else {
              box.innerHTML = '';
              box.style.display = 'none';
            }
          }
        });
      }
      return;
    }

    // Series detail page with Seasons & Episodes!
    const s = findSeriesById(ctx.id);
    if (!s) { switchView('series'); return; }
    const favKey = `series:${s.id}`;
    const isFav = state.favorites.has(favKey);
    const seasons = s.seasons || [];
    const activeSeason = seasons.find((se) => se.number === ctx.seasonNum) || seasons[0];
    const firstEp = activeSeason && activeSeason.episodes && activeSeason.episodes[0];
    const firstEpPlayId = firstEp ? (firstEp.id || `${s.nuvioId}:${activeSeason.number}:${firstEp.number}`) : `${s.nuvioId}:1:1`;
    const firstEpLabel = firstEp
      ? `${s.name} S${String(activeSeason.number).padStart(2, '0')}E${String(firstEp.number).padStart(2, '0')} · ${firstEp.title}`
      : `${s.name} S01E01`;

    container.innerHTML = `
      <div class="detail-layout" ${s.imdbId ? `data-imdb-id="${esc(s.imdbId)}"` : ''}>
        <img class="detail-poster" src="${esc(s.poster)}" alt="${esc(s.name)}" />
        <div class="detail-info">
          <div class="badge-row" style="margin-bottom:10px;">
            ${s.isNuvio ? `<span class="badge badge-info">${esc(s.sourceBadge || 'NUVIO')}</span>` : ''}
            <span class="badge badge-warn">${s.isNuvio ? esc(s.rating || 'NUVIO') : `Classificação: ${esc(s.rating || 'L')}`}</span>
            <span class="badge badge-info">${esc(s.genre || 'Série')}</span>
            <span class="badge">${esc(s.year || '—')}</span>
            <span class="badge">${seasons.length} Temporada(s)</span>
          </div>
          <h2>${esc(s.name)}</h2>
          <p class="detail-desc" id="detailDescText">${esc(s.description || (s.isNuvio ? 'Carregando temporadas e episódios na Biblioteca Nuvio & Stremio...' : 'Sem descrição cadastrada.'))}</p>
          <div id="detailExtraInfo" style="font-size:12.5px;color:var(--text-secondary);margin-bottom:18px;">
            <strong>Origem:</strong> ${esc(s.addonName || 'Biblioteca Nuvio & Stremio')}
          </div>
          <div class="toolbar-group">
            <button class="btn btn-primary" data-nuvio-ep-play="${esc(firstEpPlayId)}" data-ep-label="${esc(firstEpLabel)}" data-ep-sea="${activeSeason ? activeSeason.number : 1}" data-ep-num="${firstEp ? firstEp.number : 1}">▶ Assistir agora${firstEp ? ` (T${activeSeason.number}E${String(firstEp.number).padStart(2, '0')})` : ' (T1E01)'}</button>
            <button class="btn btn-secondary" data-toggle-fav="${esc(favKey)}">${isFav ? '★ Favorita' : '☆ Favoritar'}</button>
          </div>
          <div id="webDetailPlayHint" style="font-size:12px;color:var(--text-secondary);margin-top:8px;"></div>
        </div>
      </div>

      ${s.isNuvio ? '<div class="nuvio-streams-panel" id="webNuvioStreamsBox" style="display:none;margin-bottom:16px;"></div>' : ''}

      <div class="toolbar">
        <div class="toolbar-group">
          ${seasons.map((se) => `
            <button class="chip ${activeSeason && se.number === activeSeason.number ? 'active' : ''}" data-select-season="${se.number}">${esc(se.title || 'Temporada ' + se.number)} (${se.episodes.length})</button>
          `).join('') || `<span style="color:var(--text-muted)">${s.isNuvio ? 'Carregando temporadas...' : 'Nenhuma temporada cadastrada ainda.'}</span>`}
        </div>
      </div>

      <div class="episode-list">
        ${activeSeason && activeSeason.episodes.length ? activeSeason.episodes.map((ep) => {
          const epTitle = `${s.name} S${String(activeSeason.number).padStart(2, '0')} E${String(ep.number).padStart(2, '0')} · ${ep.title}`;
          return `
            <div class="episode-row" style="${ep.active === false ? 'opacity:0.48' : ''}">
              <div>
                <strong>E${String(ep.number).padStart(2, '0')} — ${esc(ep.title)}</strong>
                <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">
                  ${esc(ep.released || ep.overview || 'Episódio Nuvio & Stremio')}
                </div>
              </div>
              <div class="toolbar-group">
                <button class="btn btn-primary btn-sm" data-nuvio-ep-play="${esc(ep.id || `${s.nuvioId}:${activeSeason.number}:${ep.number}`)}" data-ep-label="${esc(epTitle)}" data-ep-sea="${activeSeason.number}" data-ep-num="${ep.number}">▶ Assistir</button>
              </div>
            </div>
          `;
        }).join('') : `<div class="empty-state">${s.isNuvio ? 'Carregando episódios na Biblioteca Nuvio & Stremio...' : 'Nenhum episódio nesta temporada.'}</div>`}
      </div>
    `;

    if (s.isNuvio && window.RMFNuvio && seasons.length === 0) {
      const reqId = s.id;
      window.RMFNuvio.fetchMeta(s).then((meta) => {
        if (!state.currentDetail || state.currentDetail.id !== reqId) return;
        if (meta && s.seasons && s.seasons.length > 0) {
          state.currentDetail.seasonNum = s.seasons[0].number;
          renderDetailPage();
        }
      });
    }
  }

  // =========================================================
  // VIEW 5: EPG GUIDE (Teleon Timeline Style)
  // =========================================================
  const EPG_CATEGORIES = [
    { id: 'ALL', label: 'Todos' },
    { id: '02 TV ABERTA BRASIL', label: 'TV Aberta Brasil' },
    { id: '01 PARA TV', label: 'Pará TV' },
    { id: '06 FILMES', label: 'Filmes' },
    { id: '07 SERIES', label: 'Séries' },
    { id: '08 INFANTIL', label: 'Infantil' },
    { id: '09 ESPORTES', label: 'Esportes' },
    { id: '10 DOCUMENTARIOS', label: 'Documentários' },
    { id: '11 NOTICIAS', label: 'Notícias' },
    { id: '12 MUSICA', label: 'Música' },
    { id: '13 RELIGIOSOS', label: 'Religiosos' },
    { id: '02 PORTUGUES', label: 'Português' },
    { id: 'INTL', label: 'Internacionais' },
  ];

  function updateEpgLiveClock() {
    const el = $('epgLiveClock');
    if (!el) return;
    const now = new Date();
    const parts = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || '00';
    const str = `${get('day')}.${get('month')}.${get('year')} ${get('hour')}:${get('minute')}:${get('second')}`;
    el.innerHTML = `O seu tempo é: <strong>${str}</strong> (America/Sao_Paulo)`;
  }

  function startEpgClock() {
    updateEpgLiveClock();
    if (state.epgClockTimer) clearInterval(state.epgClockTimer);
    state.epgClockTimer = setInterval(updateEpgLiveClock, 1000);
  }

  function stopEpgClock() {
    if (state.epgClockTimer) {
      clearInterval(state.epgClockTimer);
      state.epgClockTimer = null;
    }
  }

  function fmtSlotTimeSP(ms) {
    return new Date(ms).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/Sao_Paulo',
    });
  }

  function fmtDateBR(ms) {
    return new Date(ms).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'America/Sao_Paulo',
    });
  }

  function epgChannelPriority(ch, hasSchedule) {
    const g = String(ch.group || '');
    if (g.startsWith('01 PARA')) return hasSchedule ? 0 : 4;
    if (g.startsWith('02 TV ABERTA')) return hasSchedule ? 1 : 5;
    if (g.startsWith('02 PORTUGUES')) return hasSchedule ? 2 : 6;
    if (hasSchedule) return 3;
    return 7;
  }

  function matchEpgCategory(ch, catId) {
    const g = String(ch.group || '');
    if (!catId || catId === 'ALL') return true;
    if (catId === 'INTL') {
      return g.startsWith('03 ESPANHOL') || g.startsWith('04 INGLES') || g.startsWith('05 OUTROS');
    }
    return g === catId;
  }

  function renderEpgView(shouldAutoScroll = false) {
    const q = (($('epgSearchInput') && $('epgSearchInput').value) || '').trim().toLowerCase();
    const activeCat = state.epgCategory || 'ALL';
    const onlyWithSched = !!state.epgOnlyWithSchedule;

    // Render category pills (strictly without Adult/+18)
    const pillsWrap = $('epgCategoryPills');
    if (pillsWrap) {
      pillsWrap.innerHTML = EPG_CATEGORIES.map((c) => `
        <button type="button" class="teleon-epg-pill ${activeCat === c.id ? 'active' : ''}" data-epg-cat="${esc(c.id)}" role="tab" aria-selected="${activeCat === c.id ? 'true' : 'false'}">
          ${esc(c.label)}
        </button>
      `).join('');
    }

    const schedBtn = $('epgOnlyWithScheduleBtn');
    if (schedBtn) {
      schedBtn.classList.toggle('active-toggle', onlyWithSched);
      schedBtn.setAttribute('aria-pressed', onlyWithSched ? 'true' : 'false');
    }

    const nowMs = Date.now();
    const matched = [];
    const seenUrls = new Set();
    for (const ch of state.channels) {
      if (ch.active === false || ch.isRadio) continue;
      if (seenUrls.has(ch.url)) continue;
      if (!matchEpgCategory(ch, activeCat)) continue;
      const list = getChannelEpgList(ch) || [];
      const hasSchedule = list.length > 0;
      if (onlyWithSched && !hasSchedule) continue;
      if (q) {
        const titles = list.slice(0, 8).map((p) => p.title).join(' ');
        const hay = `${ch.chno || ''} ${ch.name} ${ch.group} ${titles}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      seenUrls.add(ch.url);
      matched.push({ ch, list, hasSchedule, prio: epgChannelPriority(ch, hasSchedule) });
    }

    if (q && /^\d+$/.test(q)) {
      matched.sort((a, b) => {
        const ac = String(a.ch.chno || '');
        const bc = String(b.ch.chno || '');
        const ra = ac === q ? 0 : (ac.startsWith(q) ? 1 : 2);
        const rb = bc === q ? 0 : (bc.startsWith(q) ? 1 : 2);
        if (ra !== rb) return ra - rb;
        return (parseInt(ac, 10) || 999999) - (parseInt(bc, 10) || 999999);
      });
    } else {
      matched.sort((a, b) => (a.prio - b.prio) || a.ch.name.localeCompare(b.ch.name, 'pt-BR'));
    }

    const heading = $('epgGuideHeading');
    if (heading) {
      const catMeta = EPG_CATEGORIES.find((c) => c.id === activeCat);
      const label = activeCat === 'ALL' ? 'Guia de TV do Brasil' : `Guia de TV · ${catMeta ? catMeta.label : activeCat}`;
      heading.textContent = `${label} (Todos ${matched.length.toLocaleString('pt-BR')} canais)`;
    }
    const sub = $('epgGuideSubtitle');
    if (sub) {
      sub.textContent = `Programação de canais de TV para hoje, ${fmtDateBR(nowMs)} (${matched.length.toLocaleString('pt-BR')} canais). Os horários são mostrados no seu fuso horário local (America/Sao_Paulo). Clique em qualquer canal ou programa para assistir ao vivo.`;
    }
    updateEpgLiveClock();

    const grid = $('epgGrid');
    const moreWrap = $('epgLoadMoreWrap');
    if (!grid) return;

    if (!matched.length) {
      grid.innerHTML = '<div class="teleon-epg-empty">Nenhum canal encontrado para o filtro atual. Tente limpar a busca ou desativar “Só com grade EPG”.</div>';
      if (moreWrap) moreWrap.innerHTML = '';
      return;
    }

    const PX_PER_MIN = 5.5; // 55px per 10-minute slot
    const SLOT_MIN = 10;
    const TOTAL_MIN = 420; // 7 hours window
    const offsetMin = (state.epgWindowOffsetHours || 0) * 60;
    const slotMs = SLOT_MIN * 60 * 1000;
    const windowStartMs = Math.floor((nowMs + (offsetMin - 60) * 60 * 1000) / slotMs) * slotMs;
    const windowEndMs = windowStartMs + TOTAL_MIN * 60 * 1000;
    const trackWidthPx = TOTAL_MIN * PX_PER_MIN;
    const currentSlotStartMs = Math.floor(nowMs / slotMs) * slotMs;
    const showNowLine = nowMs >= windowStartMs && nowMs <= windowEndMs;
    const nowLineX = ((nowMs - windowStartMs) / 60000) * PX_PER_MIN;

    let slotsHtml = '';
    for (let m = 0; m < TOTAL_MIN; m += SLOT_MIN) {
      const tMs = windowStartMs + m * 60 * 1000;
      const isCurSlot = tMs === currentSlotStartMs;
      slotsHtml += `<div class="epg-tl-slot ${isCurSlot ? 'is-now-slot' : ''}">${fmtSlotTimeSP(tMs)}</div>`;
    }

    const limit = state.epgLimit || 60;
    const slice = matched.slice(0, limit);

    const rowsHtml = slice.map(({ ch, list, hasSchedule }) => {
      const initials = (ch.name || 'TV').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'TV';
      const logoHtml = ch.logo
        ? `<img src="${esc(ch.logo)}" alt="${esc(ch.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='inline'" /><span style="display:none">${esc(initials)}</span>`
        : `<span>${esc(initials)}</span>`;
      const shortGrp = (ch.group || '').replace(/^\d+\s+/, '');

      let trackHtml = '';
      if (hasSchedule) {
        const visible = list.filter((p) => p.stop.getTime() > windowStartMs && p.start.getTime() < windowEndMs);
        if (visible.length) {
          trackHtml = visible.map((p) => {
            const pStart = p.start.getTime();
            const pStop = p.stop.getTime();
            const clipStart = Math.max(pStart, windowStartMs);
            const clipStop = Math.min(pStop, windowEndMs);
            const leftPx = Math.max(0, ((clipStart - windowStartMs) / 60000) * PX_PER_MIN);
            const widthPx = Math.max(76, ((clipStop - clipStart) / 60000) * PX_PER_MIN - 4);
            const isNow = pStart <= nowMs && pStop > nowMs;
            const leftMin = Math.max(1, Math.ceil((pStop - nowMs) / 60000));
            const pct = isNow
              ? Math.min(100, Math.max(0, ((nowMs - pStart) / Math.max(1, pStop - pStart)) * 100))
              : 0;
            const startLabel = fmtSlotTimeSP(pStart);
            return `
              <div class="epg-tl-prog ${isNow ? 'is-now' : ''}" style="left:${leftPx.toFixed(1)}px;width:${widthPx.toFixed(1)}px;" data-play-ch="${esc(ch.id)}" title="${esc(p.title)} (${startLabel}–${fmtSlotTimeSP(pStop)})">
                <div class="epg-tl-prog-top">
                  ${isNow ? '<span class="epg-now-badge">AGORA</span>' : `<span class="epg-prog-start">${startLabel}</span>`}
                </div>
                <div class="epg-tl-prog-title">${esc(p.title)}</div>
                <div class="epg-tl-prog-foot">
                  ${isNow ? `<span class="epg-left-txt">${leftMin}m restantes</span><div class="epg-tl-progress"><div class="epg-tl-progress-fill" style="width:${pct.toFixed(1)}%"></div></div>` : ''}
                </div>
              </div>
            `;
          }).join('');
        }
      }

      if (!trackHtml) {
        const fbLeft = showNowLine ? Math.max(0, nowLineX - 180) : 0;
        const fbWidth = Math.min(trackWidthPx - fbLeft - 6, 360);
        trackHtml = `
          <div class="epg-tl-prog is-live-fallback" style="left:${fbLeft.toFixed(1)}px;width:${Math.max(220, fbWidth).toFixed(1)}px;" data-play-ch="${esc(ch.id)}">
            <div class="epg-tl-prog-top">
              <span class="epg-now-badge">AO VIVO</span>
              <span class="epg-prog-start">${fmtSlotTimeSP(nowMs)}</span>
            </div>
            <div class="epg-tl-prog-title">Transmissão ao Vivo 24h</div>
            <div class="epg-tl-prog-foot">
              <span class="epg-left-txt">Clique para assistir no player</span>
            </div>
          </div>
        `;
      }

      return `
        <div class="epg-tl-row">
          <div class="epg-tl-ch" data-play-ch="${esc(ch.id)}" title="Assistir ${esc(ch.name)}">
            <div class="epg-tl-ch-logo">${logoHtml}</div>
            <div class="epg-tl-ch-meta">
              <div class="epg-tl-ch-name">${ch.chno ? `<span class="ch-num-badge">${esc(ch.chno)}</span>` : ''}${esc(ch.name)}</div>
              <div class="epg-tl-ch-grp">${esc(shortGrp)}</div>
            </div>
          </div>
          <div class="epg-tl-track" style="width:${trackWidthPx}px;">
            ${trackHtml}
          </div>
        </div>
      `;
    }).join('');

    const nowLineHtml = showNowLine
      ? `<div class="epg-tl-now-line" style="left:${nowLineX.toFixed(1)}px;"></div>`
      : '';

    grid.innerHTML = `
      <div class="epg-tl-ruler">
        <div class="epg-tl-corner">CANAL</div>
        <div class="epg-tl-slots" style="width:${trackWidthPx}px;">
          ${slotsHtml}
          ${nowLineHtml}
        </div>
      </div>
      <div class="epg-tl-body">
        ${rowsHtml}
        <div class="epg-tl-now-overlay" style="position:absolute;top:0;bottom:0;left:156px;width:${trackWidthPx}px;pointer-events:none;z-index:5;">
          ${nowLineHtml}
        </div>
      </div>
    `;

    // Keep mobile overlay aligned with 116px sticky column
    const overlay = grid.querySelector('.epg-tl-now-overlay');
    const corner = grid.querySelector('.epg-tl-corner');
    if (overlay && corner) {
      const colW = corner.getBoundingClientRect().width || 156;
      overlay.style.left = `${colW}px`;
    }

    if (moreWrap) {
      const remaining = matched.length - slice.length;
      moreWrap.innerHTML = remaining > 0
        ? `<button type="button" class="btn btn-secondary" id="epgLoadMoreBtn">Mostrar mais canais (${remaining.toLocaleString('pt-BR')} restantes)</button>`
        : `<span style="font-size:12px;color:#7e8a9f;">Exibindo todos os ${matched.length.toLocaleString('pt-BR')} canais</span>`;
      const loadMoreBtn = $('epgLoadMoreBtn');
      if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', () => {
          state.epgLimit = (state.epgLimit || 60) + 60;
          renderEpgView(false);
        });
      }
    }

    if (shouldAutoScroll && showNowLine) {
      const wrap = $('epgTimelineWrap');
      if (wrap) {
        requestAnimationFrame(() => {
          wrap.scrollLeft = Math.max(0, nowLineX - 160);
        });
      }
    }
  }

  // =========================================================
  // VIEW 6: AUDIT & HEALTH
  // =========================================================
  function renderAuditView() {
    const a = computeAuditMetrics();
    const lc = state.healthReport && state.healthReport.link_checks;
    $('auditSummaryBox').innerHTML = `
      <div class="issue-item"><span>Estrutura M3U (#EXTM3U + pares)</span><span class="badge badge-ok">Válida</span></div>
      <div class="issue-item"><span>Total de entradas na lista</span><strong>${state.channels.length.toLocaleString('pt-BR')}</strong></div>
      <div class="issue-item"><span>URLs exatamente duplicadas</span><span class="badge ${a.dupUrls.length ? 'badge-err' : 'badge-ok'}">${a.dupUrls.length}</span></div>
      <div class="issue-item"><span>Nomes duplicados (URLs distintas)</span><span class="badge ${a.dupNames.length ? 'badge-warn' : 'badge-ok'}">${a.dupNames.length}</span></div>
      <div class="issue-item"><span>Canais sem logo / Logo HTTP</span><span class="badge badge-warn">${a.missingLogo} / ${a.httpLogo}</span></div>
      <div class="issue-item"><span>Conteúdos desativados</span><span class="badge">${a.inactive}</span></div>
    `;

    const offItems = (lc && lc.offline_items) || [];
    if (lc && lc.checked_at) {
      $('offlineReportMeta').textContent = `Última checagem: ${new Date(lc.checked_at).toLocaleString('pt-BR')} (${lc.online_count} online / ${lc.offline_count} offline).`;
    }
    $('offlineList').innerHTML = offItems.length
      ? offItems.slice(0, 60).map((it) => `
          <div class="issue-item">
            <div><strong>${esc(it.name)}</strong><code>${esc(it.url)}</code></div>
            <span class="badge badge-err">${esc(it.code)}</span>
          </div>
        `).join('')
      : '<div style="color:var(--text-muted);font-size:13px;">Nenhum link offline registrado no último relatório.</div>';

    $('dupNameList').innerHTML = a.dupNames.slice(0, 60).map(([n, c]) => `
      <div class="issue-item"><span>${esc(n)}</span><span class="badge badge-warn">${c}x</span></div>
    `).join('') || '<div style="color:var(--text-muted);font-size:13px;">Nenhum nome duplicado.</div>';

    const logoIssues = state.channels.filter((c) => !c.logo || c.logo.startsWith('http://')).slice(0, 60);
    $('logoIssueList').innerHTML = logoIssues.map((c) => `
      <div class="issue-item">
        <div><strong>${esc(c.name)}</strong><code>${esc(c.logo || 'Sem tvg-logo')}</code></div>
        <button class="btn btn-secondary btn-sm" data-edit-ch="${esc(c.id)}">Editar</button>
      </div>
    `).join('') || '<div style="color:var(--text-muted);font-size:13px;">Todos os canais possuem logo HTTPS.</div>';

    const pendBox = $('pendingChannelsList');
    if (pendBox) {
      const pend = state.pendingChannels || [];
      pendBox.innerHTML = pend.length
        ? pend.map((p) => `
            <div class="issue-item">
              <div>
                <strong>${esc(p.name)}</strong>
                <code>Categoria: ${esc(p.category)} · tvg-id: ${esc(p.tvg_id)} · Status: ${esc(p.status)}</code>
              </div>
              <button class="btn btn-primary btn-sm" data-fill-pending="${esc(p.id)}">Inserir URL</button>
            </div>
          `).join('')
        : '<div style="color:var(--text-muted);font-size:13px;">Nenhum cadastro pendente.</div>';
    }
  }

  // =========================================================
  // VIEW 8: HISTORY & BACKUPS
  // =========================================================
  async function loadHistoryAndBackups() {
    let backups = [];
    let commits = [];
    try {
      const [bRes, cRes] = await Promise.all([
        fetch(`${GH_API}/contents/backups`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch(`${GH_API}/commits?path=lista.m3u&per_page=15`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      ]);
      if (Array.isArray(bRes)) backups = bRes.filter((f) => f.name.endsWith('.m3u')).reverse();
      if (Array.isArray(cRes)) commits = cRes;
    } catch (_) {}

    if (!backups.length) {
      backups = [{ name: 'lista_original_2026-12-24.m3u', size: 3076400, download_url: `${RAW_BASE}/backups/lista_original_2026-12-24.m3u` }];
    }
    if (!commits.length) {
      try {
        const localCl = JSON.parse(await fetchRepoText('reports/changelog.json'));
        commits = (localCl.entries || []).map((e) => ({
          sha: e.full_sha || e.sha,
          commit: { message: e.message, committer: { date: e.date } },
        }));
      } catch (_) {}
    }

    $('countBackups').textContent = backups.length;
    $('backupsList').innerHTML = backups.map((f) => `
      <div class="issue-item">
        <div><strong>${esc(f.name)}</strong><code>${Math.round((f.size || 0) / 1024)} KB</code></div>
        <button class="btn btn-secondary btn-sm" data-restore-url="${esc(f.download_url)}" data-restore-label="${esc(f.name)}">Carregar / Restaurar</button>
      </div>
    `).join('');

    $('commitsList').innerHTML = commits.length
      ? commits.map((c) => `
          <div class="issue-item">
            <div>
              <strong>${esc(c.commit.message.slice(0, 72))}</strong>
              <code>${esc(c.sha.slice(0, 7))} · ${new Date(c.commit.committer.date).toLocaleString('pt-BR')}</code>
            </div>
            <button class="btn btn-secondary btn-sm" data-restore-url="https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${c.sha}/lista.m3u" data-restore-label="commit ${c.sha.slice(0, 7)}">Restaurar</button>
          </div>
        `).join('')
      : '<div style="color:var(--text-muted);font-size:13px;">Histórico indisponível no momento.</div>';
  }

  // =========================================================
  // + NOVO CONTEÚDO / EDIT MODAL (Channel, Movie, Series, Season, Episode)
  // =========================================================
  function openContentModal(ctype = 'channel', editObj = null) {
    state.editingContext = editObj ? { ctype, mode: 'edit', ...editObj } : { ctype, mode: 'add' };
    $('contentModalTitle').textContent = editObj ? 'Editar Conteúdo' : 'Novo Conteúdo';
    const picker = $('contentTypePicker');
    picker.style.display = editObj ? 'none' : 'grid';
    picker.querySelectorAll('.type-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.ctype === ctype);
    });
    renderContentForm(ctype, editObj);
    $('contentModal').classList.add('open');
  }

  function renderContentForm(ctype, data = null) {
    const c = $('contentFormContainer');
    const previewBtn = $('previewContentBtn');
    previewBtn.style.display = (ctype === 'series' || ctype === 'season') ? 'none' : 'inline-flex';

    if (ctype === 'channel') {
      const ch = data || {};
      const suggestions = [...new Set([...TV_BRAND_CATEGORIES, ...MAIN_CATEGORIES, ...state.channels.map((x) => x.group)])].slice(0, 90);
      c.innerHTML = `
        <div class="form-grid">
          <div class="form-field full"><label>Nome do Canal *</label><input id="cfName" class="form-input" value="${esc(ch.name || '')}" placeholder="Ex.: TV Cultura HD" /></div>
          <div class="form-field full"><label>Endereço Autorizado (.m3u8, .mp4, rádio/podcast) *</label><input id="cfUrl" type="url" class="form-input" value="${esc(ch.url || '')}" placeholder="https://..." /></div>
          <div class="form-field">
            <label>Categoria (group-title) *</label>
            <input id="cfGroup" class="form-input" list="cfGroupList" value="${esc(ch.group || 'TV Aberta')}" />
            <datalist id="cfGroupList">${suggestions.map((g) => `<option value="${esc(g)}">`).join('')}</datalist>
          </div>
          <div class="form-field"><label>ID do Guia EPG (tvg-id)</label><input id="cfTvgId" class="form-input" value="${esc(ch.tvgId || '')}" placeholder="Ex.: Cultura.br" /></div>
          <div class="form-field full">
            <label>URL do Logotipo (.png / .jpg)</label>
            <div class="logo-preview-row">
              <div class="logo-box" id="cfLogoBox">${ch.logo ? `<img src="${esc(ch.logo)}" />` : '<span class="logo-fallback">IMG</span>'}</div>
              <input id="cfLogo" type="url" class="form-input" value="${esc(ch.logo || '')}" placeholder="https://.../logo.png" />
            </div>
          </div>
          <div class="form-field"><label>Tipo de Mídia</label><select id="cfRadio" class="form-input"><option value="false" ${!ch.isRadio ? 'selected' : ''}>TV ao Vivo / Vídeo</option><option value="true" ${ch.isRadio ? 'selected' : ''}>Rádio / Podcast</option></select></div>
          <div class="form-field"><label>Status na Lista</label><select id="cfActive" class="form-input"><option value="true" ${ch.active !== false ? 'selected' : ''}>Ativo (publicar no M3U)</option><option value="false" ${ch.active === false ? 'selected' : ''}>Desativado</option></select></div>
        </div>
      `;
    } else if (ctype === 'movie') {
      const m = data || {};
      c.innerHTML = `
        <div class="form-grid">
          <div class="form-field full"><label>Título do Filme *</label><input id="mfTitle" class="form-input" value="${esc(m.title || '')}" placeholder="Ex.: A Noite dos Mortos-Vivos" /></div>
          <div class="form-field full">
            <label>Capa do Filme (.jpg / .png)</label>
            <div class="logo-preview-row">
              <div class="logo-box poster" id="cfLogoBox">${m.poster ? `<img src="${esc(m.poster)}" />` : '<span class="logo-fallback">CAPA</span>'}</div>
              <input id="mfPoster" type="url" class="form-input" value="${esc(m.poster || '')}" placeholder="https://.../capa.jpg" />
            </div>
          </div>
          <div class="form-field full"><label>Sinopse</label><textarea id="mfSynopsis" class="form-textarea" style="min-height:76px;font-family:var(--font-sans);">${esc(m.synopsis || '')}</textarea></div>
          <div class="form-field"><label>Gênero *</label><select id="mfGenre" class="form-input">${MOVIE_GENRES.map((g) => `<option value="${esc(g)}" ${(m.genre || 'Clássicos') === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>
          <div class="form-field"><label>Ano</label><input id="mfYear" class="form-input" value="${esc(m.year || '')}" placeholder="Ex.: 2025" /></div>
          <div class="form-field"><label>Duração</label><input id="mfDuration" class="form-input" value="${esc(m.duration || '')}" placeholder="Ex.: 1h 45min" /></div>
          <div class="form-field"><label>Classificação Indicativa (+18 desativado)</label><select id="mfRating" class="form-input">${RATINGS.map((r) => `<option value="${r}" ${(m.rating || 'L') === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
          <div class="form-field"><label>Idioma</label><input id="mfLang" class="form-input" value="${esc(m.language || 'Português')}" /></div>
          <div class="form-field"><label>Legenda</label><input id="mfSubs" class="form-input" value="${esc(m.subtitles || 'Português')}" /></div>
          <div class="form-field full"><label>Endereço Autorizado de Reprodução (.mp4 / .m3u8) *</label><input id="mfUrl" type="url" class="form-input" value="${esc(m.url || '')}" placeholder="https://.../filme.mp4" /></div>
          <div class="form-field"><label>URL do Trailer (opcional)</label><input id="mfTrailer" type="url" class="form-input" value="${esc(m.trailer || '')}" placeholder="https://.../trailer.mp4" /></div>
          <div class="form-field"><label>Status</label><select id="mfActive" class="form-input"><option value="true" ${m.active !== false ? 'selected' : ''}>Ativo</option><option value="false" ${m.active === false ? 'selected' : ''}>Desativado</option></select></div>
        </div>
      `;
    } else if (ctype === 'series') {
      const s = data || {};
      c.innerHTML = `
        <div class="form-grid">
          <div class="form-field full"><label>Nome da Série *</label><input id="sfName" class="form-input" value="${esc(s.name || '')}" placeholder="Ex.: Sherlock Holmes" /></div>
          <div class="form-field full">
            <label>Capa da Série (.jpg / .png)</label>
            <div class="logo-preview-row">
              <div class="logo-box poster" id="cfLogoBox">${s.poster ? `<img src="${esc(s.poster)}" />` : '<span class="logo-fallback">CAPA</span>'}</div>
              <input id="sfPoster" type="url" class="form-input" value="${esc(s.poster || '')}" placeholder="https://.../capa.jpg" />
            </div>
          </div>
          <div class="form-field full"><label>Descrição</label><textarea id="sfDesc" class="form-textarea" style="min-height:76px;font-family:var(--font-sans);">${esc(s.description || '')}</textarea></div>
          <div class="form-field"><label>Ano</label><input id="sfYear" class="form-input" value="${esc(s.year || '')}" placeholder="Ex.: 2024" /></div>
          <div class="form-field"><label>Gênero</label><input id="sfGenre" class="form-input" value="${esc(s.genre || 'Clássicos')}" /></div>
          <div class="form-field"><label>Classificação (+18 desativado)</label><select id="sfRating" class="form-input">${RATINGS.map((r) => `<option value="${r}" ${(s.rating || 'L') === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
          <div class="form-field"><label>Idioma</label><input id="sfLang" class="form-input" value="${esc(s.language || 'Português')}" /></div>
          <div class="form-field"><label>Legendas</label><input id="sfSubs" class="form-input" value="${esc(s.subtitles || 'Português')}" /></div>
          <div class="form-field"><label>Status</label><select id="sfActive" class="form-input"><option value="true" ${s.active !== false ? 'selected' : ''}>Ativa</option><option value="false" ${s.active === false ? 'selected' : ''}>Desativada</option></select></div>
        </div>
      `;
    } else if (ctype === 'season') {
      const preSeriesId = (data && data.seriesId) || (state.catalog.series[0] && state.catalog.series[0].id) || '';
      c.innerHTML = `
        <div class="form-grid">
          <div class="form-field full">
            <label>Série *</label>
            <select id="seaSeriesId" class="form-input">
              ${state.catalog.series.map((s) => `<option value="${esc(s.id)}" ${s.id === preSeriesId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field"><label>Número da Temporada *</label><input id="seaNumber" type="number" min="1" class="form-input" value="${(data && data.nextSeason) || 2}" /></div>
          <div class="form-field"><label>Título da Temporada</label><input id="seaTitle" class="form-input" placeholder="Ex.: Temporada 2" /></div>
        </div>
      `;
    } else if (ctype === 'episode') {
      const preSeriesId = (data && data.seriesId) || (state.catalog.series[0] && state.catalog.series[0].id) || '';
      const preSeason = (data && data.seasonNum) || 1;
      const ep = (data && data.ep) || {};
      c.innerHTML = `
        <div class="form-grid">
          <div class="form-field full">
            <label>Série *</label>
            <select id="epSeriesId" class="form-input">
              ${state.catalog.series.map((s) => `<option value="${esc(s.id)}" ${s.id === preSeriesId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field"><label>Temporada *</label><input id="epSeasonNum" type="number" min="1" class="form-input" value="${preSeason}" /></div>
          <div class="form-field"><label>Número do Episódio *</label><input id="epNumber" type="number" min="1" class="form-input" value="${ep.number || 1}" /></div>
          <div class="form-field full"><label>Título do Episódio *</label><input id="epTitle" class="form-input" value="${esc(ep.title || '')}" placeholder="Ex.: O Mistério da Ilha" /></div>
          <div class="form-field"><label>Duração</label><input id="epDuration" class="form-input" value="${esc(ep.duration || '45 min')}" /></div>
          <div class="form-field"><label>Status</label><select id="epActive" class="form-input"><option value="true" ${ep.active !== false ? 'selected' : ''}>Ativo</option><option value="false" ${ep.active === false ? 'selected' : ''}>Desativado</option></select></div>
          <div class="form-field full"><label>Endereço Autorizado de Reprodução (.mp4 / .m3u8) *</label><input id="epUrl" type="url" class="form-input" value="${esc(ep.url || '')}" placeholder="https://.../ep01.mp4" /></div>
        </div>
      `;
    }

    // Bind live cover/logo preview
    const logoIn = c.querySelector('#cfLogo, #mfPoster, #sfPoster');
    const logoBox = c.querySelector('#cfLogoBox');
    if (logoIn && logoBox) {
      logoIn.addEventListener('input', () => {
        const u = logoIn.value.trim();
        logoBox.innerHTML = u ? `<img src="${esc(u)}" onerror="this.remove()" />` : '<span class="logo-fallback">IMG</span>';
      });
    }
  }

  function handleSaveContent() {
    const ctx = state.editingContext;
    if (!ctx) return;
    const ctype = ctx.ctype;

    if (ctype === 'channel') {
      const name = $('cfName').value.trim();
      const url = $('cfUrl').value.trim();
      const group = $('cfGroup').value.trim() || 'TV Aberta';
      const tvgId = $('cfTvgId').value.trim();
      const logo = $('cfLogo').value.trim();
      const isRadio = $('cfRadio').value === 'true';
      const active = $('cfActive').value === 'true';

      if (!name || !url.startsWith('http')) return toast('Informe nome e URL válida (http/https).', 'err');
      if (ADULT_BLOCK_RE.test(`${name} ${group}`)) return toast('Categoria ou conteúdo +18 permanece desativado.', 'err');

      const obj = {
        name, url, group, tvgId, logo, isRadio,
        isVod: /\.(mp4|mkv|avi|mov)(\?|$)/i.test(url),
        mainCategory: mapMainCategory(group, isRadio),
        active,
      };
      if (ctx.mode === 'edit') {
        const idx = state.channels.findIndex((c) => c.id === ctx.id);
        if (idx >= 0) state.channels[idx] = { ...state.channels[idx], ...obj };
        markDirty('edited');
        toast(`Canal "${name}" atualizado!`);
      } else {
        state.channels.unshift({ id: `ch-${Date.now()}`, ...obj });
        markDirty('added');
        toast(`Canal "${name}" adicionado!`);
      }
      populateCategoryNavs();
      populateSubGroupSelect();
      updateStats();
      renderChannels();
      renderHomeView();
    } else if (ctype === 'movie') {
      const title = $('mfTitle').value.trim();
      const poster = $('mfPoster').value.trim() || 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png';
      const synopsis = $('mfSynopsis').value.trim();
      const genre = $('mfGenre').value;
      const year = $('mfYear').value.trim();
      const duration = $('mfDuration').value.trim();
      const rating = $('mfRating').value;
      const language = $('mfLang').value.trim();
      const subtitles = $('mfSubs').value.trim();
      const url = $('mfUrl').value.trim();
      const trailer = $('mfTrailer').value.trim();
      const active = $('mfActive').value === 'true';

      if (!title || !url.startsWith('http')) return toast('Informe título e URL autorizada do filme.', 'err');
      if (ADULT_BLOCK_RE.test(`${title} ${genre} ${synopsis}`)) return toast('Conteúdo +18 permanece desativado.', 'err');

      const mObj = { title, poster, synopsis, genre, year, duration, rating, language, subtitles, url, trailer, active, source_group: `FILMES VOD - ${genre.toUpperCase()}` };
      if (ctx.mode === 'edit') {
        const idx = state.catalog.movies.findIndex((x) => x.id === ctx.id);
        if (idx >= 0) state.catalog.movies[idx] = { ...state.catalog.movies[idx], ...mObj };
        markDirty('edited');
        toast(`Filme "${title}" atualizado!`);
      } else {
        const newM = { id: `mov-${Date.now()}`, ...mObj };
        state.catalog.movies.unshift(newM);
        markDirty('added');
        toast(`Filme "${title}" cadastrado!`);
      }
      syncVodItemToChannels({ name: title, url, logo: poster, group: mObj.source_group, mainCategory: 'FILMES', active });
      updateStats();
      renderMoviesView();
      renderHomeView();
      if (state.activeView === 'detail') renderDetailPage();
    } else if (ctype === 'series') {
      const name = $('sfName').value.trim();
      const poster = $('sfPoster').value.trim() || 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png';
      const description = $('sfDesc').value.trim();
      const year = $('sfYear').value.trim();
      const genre = $('sfGenre').value.trim() || 'Clássicos';
      const rating = $('sfRating').value;
      const language = $('sfLang').value.trim();
      const subtitles = $('sfSubs').value.trim();
      const active = $('sfActive').value === 'true';

      if (!name) return toast('Informe o nome da série.', 'err');
      if (ADULT_BLOCK_RE.test(`${name} ${genre} ${description}`)) return toast('Conteúdo +18 permanece desativado.', 'err');

      if (ctx.mode === 'edit') {
        const idx = state.catalog.series.findIndex((x) => x.id === ctx.id);
        if (idx >= 0) state.catalog.series[idx] = { ...state.catalog.series[idx], name, poster, description, year, genre, rating, language, subtitles, active };
        markDirty('edited');
        toast(`Série "${name}" atualizada!`);
      } else {
        const newS = {
          id: `ser-${Date.now()}`, name, poster, description, year, genre, rating, language, subtitles, active,
          source_group: `SERIES VOD - ${genre.toUpperCase()}`,
          seasons: [{ number: 1, title: 'Temporada 1', episodes: [] }],
        };
        state.catalog.series.unshift(newS);
        markDirty('added');
        toast(`Série "${name}" cadastrada!`);
      }
      updateStats();
      renderSeriesView();
      renderHomeView();
      if (state.activeView === 'detail') renderDetailPage();
    } else if (ctype === 'season') {
      const sid = $('seaSeriesId').value;
      const num = parseInt($('seaNumber').value, 10);
      const title = $('seaTitle').value.trim() || `Temporada ${num}`;
      const s = state.catalog.series.find((x) => x.id === sid);
      if (!s || !num) return toast('Selecione uma série e número de temporada.', 'err');
      if (s.seasons.some((se) => se.number === num)) return toast(`Temporada ${num} já existe nesta série.`, 'warn');
      s.seasons.push({ number: num, title, episodes: [] });
      s.seasons.sort((a, b) => a.number - b.number);
      markDirty('added');
      toast(`${title} adicionada em "${s.name}"!`);
      if (state.activeView === 'detail' && state.currentDetail && state.currentDetail.id === sid) {
        state.currentDetail.seasonNum = num;
        renderDetailPage();
      }
    } else if (ctype === 'episode') {
      const sid = $('epSeriesId').value;
      const sNum = parseInt($('epSeasonNum').value, 10) || 1;
      const eNum = parseInt($('epNumber').value, 10) || 1;
      const title = $('epTitle').value.trim() || `Episódio ${eNum}`;
      const duration = $('epDuration').value.trim();
      const active = $('epActive').value === 'true';
      const url = $('epUrl').value.trim();

      const s = state.catalog.series.find((x) => x.id === sid);
      if (!s || !url.startsWith('http')) return toast('Selecione a série e informe a URL autorizada do episódio.', 'err');
      let sea = s.seasons.find((se) => se.number === sNum);
      if (!sea) {
        sea = { number: sNum, title: `Temporada ${sNum}`, episodes: [] };
        s.seasons.push(sea);
        s.seasons.sort((a, b) => a.number - b.number);
      }
      const epObj = { number: eNum, title, duration, url, active };
      const exIdx = sea.episodes.findIndex((e) => e.number === eNum);
      if (exIdx >= 0) sea.episodes[exIdx] = epObj;
      else sea.episodes.push(epObj);
      sea.episodes.sort((a, b) => a.number - b.number);

      const m3uLabel = `${s.name} S${String(sNum).padStart(2, '0')}E${String(eNum).padStart(2, '0')}`;
      syncVodItemToChannels({
        name: m3uLabel, url, logo: s.poster,
        group: s.source_group || 'SERIES VOD - CLASSICOS',
        mainCategory: 'SÉRIES', active,
      });
      markDirty(exIdx >= 0 ? 'edited' : 'added');
      toast(`Episódio ${m3uLabel} salvo!`);
      updateStats();
      if (state.activeView === 'detail' && state.currentDetail && state.currentDetail.id === sid) {
        state.currentDetail.seasonNum = sNum;
        renderDetailPage();
      }
    }

    $('contentModal').classList.remove('open');
  }

  // =========================================================
  // ADVANCED INTEGRATED IPTV PLAYER (HLS.js + MP4 + Audio + Resume + Tracks)
  // =========================================================
  function getActiveMediaEl() {
    const v = $('videoEl');
    const a = $('audioEl');
    return (v && v.style.display !== 'none') ? v : a;
  }

  function buildLiveFallbackStreams(ch) {
    if (!ch || !ch.url || !Array.isArray(state.channels)) return [];
    const norm = (s) => {
      let str = String(s || '').toLowerCase();
      try { if (str.normalize) str = str.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
      str = str.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ');
      str = str.replace(/\b(fhd|uhd|hd|sd|4k|1080p|720p|hevc|h265|br|brasil|brazil|tv|ao vivo|live|plus)\b/gi, ' ');
      return str.replace(/[^a-z0-9]+/g, '');
    };
    const digs = (s) => {
      const m = String(s || '').replace(/\b(4k|8k|1080p|720p|480p|576i|h265|h264|fhd|uhd|hd|sd|24\/7)\b/gi, ' ').match(/\d+/g);
      return m ? m.join('') : '';
    };
    const n1 = norm(ch.name);
    const d1 = digs(ch.name);
    const baseTvg = ch.tvgId ? String(ch.tvgId).toLowerCase().split('@')[0] : '';
    const out = [{ url: ch.url, addonName: ch.group || 'Link 1 (Principal)' }];
    const seen = new Set([ch.url]);
    if (ch.fallbackM3uUrl && !seen.has(ch.fallbackM3uUrl)) {
      seen.add(ch.fallbackM3uUrl);
      out.push({ url: ch.fallbackM3uUrl, addonName: 'Link 2 (Reserva lista.m3u)' });
    }
    if (state.backupMirrors && !ch.isAdult) {
      const bm = state.backupMirrors;
      const pools = [];
      if (baseTvg && bm.by_tvg && Array.isArray(bm.by_tvg[baseTvg])) pools.push(bm.by_tvg[baseTvg]);
      if (n1 && bm.by_name && Array.isArray(bm.by_name[n1])) pools.push(bm.by_name[n1]);
      for (let pi = 0; pi < pools.length; pi++) {
        for (const item of pools[pi]) {
          if (out.length >= 6) break;
          if (!item || !item.u || seen.has(item.u)) continue;
          if (pi > 0 && String(item.d || '') !== d1) continue;
          seen.add(item.u);
          out.push({ url: item.u, addonName: `Link ${out.length + 1} (Reserva Online)` });
        }
      }
    }
    for (const c of state.channels) {
      if (out.length >= 6) break;
      if (!c || !c.url || seen.has(c.url) || !!c.isRadio !== !!ch.isRadio) continue;
      let match = false;
      if (baseTvg && c.tvgId && String(c.tvgId).toLowerCase().split('@')[0] === baseTvg) {
        match = true;
      } else {
        const n2 = norm(c.name);
        if (n1 && n2 && digs(c.name) === d1 && (n1 === n2 || (n1.length >= 4 && n2.length >= 4 && (n1.startsWith(n2) || n2.startsWith(n1))))) {
          match = true;
        }
      }
      if (match) {
        seen.add(c.url);
        out.push({ url: c.url, addonName: `Link ${out.length + 1} (Alternativo)` });
      }
    }
    return out;
  }

  function stepMedia(delta) {
    const cp = state.currentPlaying;
    if (!cp || cp.kind === 'trailer') return;
    if (cp.kind === 'channel' || cp.kind === 'ch') {
      const list = getFilteredChannels();
      const pool = list.length ? list : state.channels;
      if (!pool.length) return;
      let idx = pool.findIndex((c) => c.id === cp.id || c.url === cp.url);
      if (idx < 0) idx = 0;
      const next = pool[(idx + delta + pool.length) % pool.length];
      if (!next) return;
      openPlayer({
        title: next.name,
        subtitle: next.group,
        url: next.url,
        poster: next.logo,
        isRadio: next.isRadio,
        tvgId: next.tvgId,
        kind: 'ch',
        id: next.id,
        fallbackStreams: buildLiveFallbackStreams(next),
        fallbackIdx: 0,
      });
      return;
    }
    if (cp.kind === 'movie') {
      const movies = (state.catalog && state.catalog.movies || []).filter((m) => m.active !== false);
      if (!movies.length) return;
      let idx = movies.findIndex((m) => m.id === cp.id || m.url === cp.url);
      if (idx < 0) idx = 0;
      const next = movies[(idx + delta + movies.length) % movies.length];
      if (!next || !next.url) return;
      openPlayer({
        title: next.title,
        subtitle: `${next.genre || 'Filme'}${next.year ? ' · ' + next.year : ''}`,
        url: next.url,
        poster: next.poster || '',
        kind: 'movie',
        id: next.id,
      });
      return;
    }
    if (cp.kind === 'episode') {
      const allSeries = state.catalog && state.catalog.series || [];
      const ser = allSeries.find((s) => s.id === cp.id) || allSeries.find((s) => (s.seasons || []).some((se) => (se.episodes || []).some((ep) => ep.url === cp.url)));
      if (!ser) return;
      const flat = [];
      for (const sea of (ser.seasons || [])) {
        for (const ep of (sea.episodes || [])) {
          if (ep.active !== false) flat.push({ sea, ep });
        }
      }
      if (!flat.length) return;
      let idx = flat.findIndex((x) => x.ep.url === cp.url);
      if (idx < 0) idx = 0;
      const next = flat[(idx + delta + flat.length) % flat.length];
      if (!next || !next.ep || !next.ep.url) return;
      openPlayer({
        title: `${ser.title} · T${next.sea.number}E${next.ep.number} — ${next.ep.title}`,
        subtitle: ser.title,
        url: next.ep.url,
        poster: ser.poster || '',
        kind: 'episode',
        id: ser.id,
      });
    }
  }

  function updateMediaSession({ title, subtitle, poster }) {
    if (!('mediaSession' in navigator)) return;
    try {
      if (typeof window.MediaMetadata === 'function') {
        const artwork = poster && /^https?:\/\//i.test(poster)
          ? [{ src: poster, sizes: '512x512', type: 'image/png' }]
          : [];
        navigator.mediaSession.metadata = new MediaMetadata({
          title: title || 'RMF PLAY',
          artist: subtitle || 'RMF PLAY',
          album: 'RMF PLAY',
          artwork,
        });
      }
      navigator.mediaSession.playbackState = 'playing';
      const setH = (action, fn) => {
        try { navigator.mediaSession.setActionHandler(action, fn); } catch (_) {}
      };
      setH('play', () => {
        const m = getActiveMediaEl();
        if (m) m.play().catch(() => {});
        try { navigator.mediaSession.playbackState = 'playing'; } catch (_) {}
      });
      setH('pause', () => {
        const m = getActiveMediaEl();
        if (m) m.pause();
        try { navigator.mediaSession.playbackState = 'paused'; } catch (_) {}
      });
      setH('stop', () => {
        stopPlayer();
        const pm = $('playerModal');
        if (pm) pm.classList.remove('open');
      });
      setH('nexttrack', () => stepMedia(1));
      setH('previoustrack', () => stepMedia(-1));
      setH('seekforward', (details) => {
        const m = getActiveMediaEl();
        if (m && isFinite(m.duration)) {
          m.currentTime = Math.min(m.duration, m.currentTime + ((details && details.seekOffset) || 15));
        }
      });
      setH('seekbackward', (details) => {
        const m = getActiveMediaEl();
        if (m && isFinite(m.duration)) {
          m.currentTime = Math.max(0, m.currentTime - ((details && details.seekOffset) || 15));
        }
      });
    } catch (_) {}
  }

  // === v3.8.0 WEB AUDIO PT-BR & ACCESSIBLE SUBTITLE ENGINE (SRT/VTT + Win-1252) ===
  function webLangScorePt(str) {
    const s = String(str || '').toLowerCase();
    if (!s) return 0;
    if (/(pob|pt[-_\s]?br|ptbr|brazil|brasil|dublado|\bdub\b)/.test(s)) return 2;
    if (/(\bpor\b|\bpt\b|pt[-_\s]?pt|portug)/.test(s)) return 1;
    return 0;
  }

  function webFriendlyLang(code, fallback) {
    const raw = String(code || '').trim();
    const s = raw.toLowerCase();
    if (!s) return fallback || 'Faixa';
    if (/(pob|pt[-_\s]?br|ptbr|brazil|brasil)/.test(s)) return 'Português (BR)';
    if (/(^por$|^pt$|pt[-_\s]?pt|portug)/.test(s)) return 'Português';
    if (/(^eng$|^en$|english|ingles|inglês)/.test(s)) return 'Inglês';
    if (/(^spa$|^es$|spanish|espanol|espanhol)/.test(s)) return 'Espanhol';
    if (/(^fre$|^fra$|^fr$|french|frances|francês)/.test(s)) return 'Francês';
    if (/(^ita$|^it$|italian|italiano)/.test(s)) return 'Italiano';
    if (/(^ger$|^deu$|^de$|german|alemao|alemão)/.test(s)) return 'Alemão';
    if (/(^jpn$|^ja$|japanese|japones|japonês)/.test(s)) return 'Japonês';
    if (/(^kor$|^ko$|korean|coreano)/.test(s)) return 'Coreano';
    return raw.length <= 18 ? raw : (fallback || raw.slice(0, 18));
  }

  function decodeSubArrayBuffer(buf) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buf);
    } catch (_) {
      try {
        return new TextDecoder('windows-1252').decode(buf);
      } catch (__) {
        return new TextDecoder().decode(buf);
      }
    }
  }

  function formatVttTime(sec) {
    const clamped = Math.max(0, sec);
    const totalMs = Math.round(clamped * 1000);
    const h = Math.floor(totalMs / 3600000);
    const m = Math.floor((totalMs % 3600000) / 60000);
    const s = Math.floor((totalMs % 60000) / 1000);
    const ms = totalMs % 1000;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
  }

  function parseWebCueSec(str) {
    const m = /(?:(\d{1,2}):)?(\d{2}):(\d{2})[,.](\d{1,3})/.exec(String(str || ''));
    if (!m) return -1;
    const h = m[1] ? parseInt(m[1], 10) : 0;
    const mi = parseInt(m[2], 10);
    const s = parseInt(m[3], 10);
    const ms = parseInt((`${m[4]}000`).slice(0, 3), 10);
    return h * 3600 + mi * 60 + s + ms / 1000;
  }

  function srtToWebVtt(rawText, offsetSec = 0) {
    let raw = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    raw = raw.replace(/^WEBVTT[^\n]*\n+/, '');
    const off = parseFloat(offsetSec) || 0;
    const blocks = raw.split(/\n{2,}/);
    const out = ['WEBVTT', ''];
    for (const block of blocks) {
      const lines = block.split('\n');
      const tIdx = lines.findIndex((ln) => ln.includes('-->'));
      if (tIdx < 0) continue;
      const parts = lines[tIdx].split('-->');
      let start = parseWebCueSec(parts[0]);
      let end = parseWebCueSec(parts[1]);
      if (start < 0 || end <= start) continue;
      start = Math.max(0, start + off);
      end = Math.max(start + 0.1, end + off);
      const body = lines.slice(tIdx + 1).join('\n').replace(/\{\\[^}]*\}/g, '').trim();
      if (!body) continue;
      out.push(`${formatVttTime(start)} --> ${formatVttTime(end)}`);
      out.push(body);
      out.push('');
    }
    return out.join('\n');
  }

  // === v3.9.0 WEB CC DETECTION, TRANSLATABLE GROUPS & REAL-TIME PT-BR TRANSLATOR ===
  let webCcDetectedUrls = {};
  try {
    const savedCc = JSON.parse(localStorage.getItem('rmfplay_cc_urls') || '{}');
    if (savedCc && typeof savedCc === 'object' && !Array.isArray(savedCc)) webCcDetectedUrls = savedCc;
  } catch (_) {}

  function markWebCcDetected(url) {
    if (!url) return;
    if (webCcDetectedUrls[url]) return;
    webCcDetectedUrls[url] = true;
    try { localStorage.setItem('rmfplay_cc_urls', JSON.stringify(webCcDetectedUrls)); } catch (_) {}
  }

  function isWebTranslatableChannel(ch) {
    if (!ch || !ch.url) return false;
    if (webCcDetectedUrls && webCcDetectedUrls[ch.url]) return true;
    const u = String(ch.url);
    return /jmp2\.uk\/(plu|stvp|rok)-/i.test(u) ||
      /live-content\.xumo\.com/i.test(u) ||
      /clusters\.pluto\.tv/i.test(u) ||
      /production-public\.tubi\.io/i.test(u) ||
      /[?&]subtitles=/i.test(u);
  }

  function isWebPortugueseChannel(ch) {
    if (!ch) return false;
    const g = String(ch.group || '').toUpperCase();
    if (g.includes('03 ESPANHOL') || g.includes('04 INGLES')) return false;
    const combined = `${g} ${String(ch.name || '').toUpperCase()}`;
    return /(01\s*PARA|02\s*TV\s*ABERTA|02\s*PORTUGUES|14\s*RADIOS\s*PARA|15\s*RADIOS\s*BRASIL|\bBRASIL\b|\bPORTUGUES\b|\bPORTUGUESE\b|\bPT[-_\s]?BR\b|\bPT\b)/.test(combined);
  }

  function webTranslatableChannelRank(ch) {
    if (ch && ch.url && webCcDetectedUrls && webCcDetectedUrls[ch.url]) return 0;
    const g = String((ch && ch.group) || '').toUpperCase();
    if (/(06\s*FILMES|07\s*SERIES|08\s*INFANTIL)/.test(g)) return 1;
    return 2;
  }

  const WEB_TRANS_MAX = 400;
  const webTransCache = new Map();
  const webTransPending = new Map();
  let webLastOverlayCue = '';
  let webTrackCueCleanups = [];
  let webTrackAddListener = null;
  let webTrackRetryTimer = null;

  function shouldWebTranslateSub(lang) {
    if (typeof webUiPrefs !== 'undefined' && webUiPrefs.autoTranslateSubs === false) return false;
    const s = String(lang || '').trim();
    if (!s) return true;
    return webLangScorePt(s) === 0;
  }

  function parseWebGoogleTranslateJson(data) {
    try {
      if (!data || !Array.isArray(data[0])) return '';
      let out = '';
      for (let i = 0; i < data[0].length; i++) {
        if (data[0][i] && data[0][i][0]) out += String(data[0][i][0]);
      }
      return out.trim();
    } catch (_) {
      return '';
    }
  }

  function guessWebMyMemoryPair(lang) {
    const s = String(lang || '').toLowerCase();
    if (/(\bspa\b|\bes\b|spanish|espan)/.test(s)) return 'es|pt-BR';
    if (/(\bfra\b|\bfr\b|french|frances)/.test(s)) return 'fr|pt-BR';
    if (/(\bita\b|\bit\b|italian|italiano)/.test(s)) return 'it|pt-BR';
    if (/(\bdeu\b|\bger\b|\bde\b|german|alemao)/.test(s)) return 'de|pt-BR';
    return 'en|pt-BR';
  }

  function webTransCacheSet(key, val) {
    if (!webTransCache.has(key) && webTransCache.size >= WEB_TRANS_MAX) {
      const oldest = webTransCache.keys().next().value;
      if (oldest !== undefined) webTransCache.delete(oldest);
    }
    webTransCache.set(key, val);
  }

  async function fetchJsonWithTimeout(url, timeoutMs = 3500) {
    const hasAbort = typeof AbortController !== 'undefined';
    const ctrl = hasAbort ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, timeoutMs) : null;
    try {
      const resp = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      if (!resp.ok) return null;
      return await resp.json();
    } catch (_) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function translateWebToPtBR(text, sourceLang = '') {
    const clean = String(text || '').replace(/\r/g, '').trim();
    if (!clean || !/[A-Za-zÀ-ÿ]{2,}/.test(clean)) return Promise.resolve(clean);
    if (webTransCache.has(clean)) return Promise.resolve(webTransCache.get(clean));
    if (webTransPending.has(clean)) return webTransPending.get(clean);

    const p = (async () => {
      try {
        const gUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=pt&dt=t&q=${encodeURIComponent(clean)}`;
        const gData = await fetchJsonWithTimeout(gUrl, 3500);
        const gText = parseWebGoogleTranslateJson(gData);
        if (gText) {
          webTransCacheSet(clean, gText);
          return gText;
        }
        const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${encodeURIComponent(guessWebMyMemoryPair(sourceLang))}`;
        const mmData = await fetchJsonWithTimeout(mmUrl, 3500);
        const mmText = mmData && mmData.responseData && mmData.responseData.translatedText
          ? String(mmData.responseData.translatedText).trim()
          : '';
        const finalText = mmText || clean;
        webTransCacheSet(clean, finalText);
        return finalText;
      } catch (_) {
        webTransCacheSet(clean, clean);
        return clean;
      } finally {
        webTransPending.delete(clean);
      }
    })();

    webTransPending.set(clean, p);
    return p;
  }

  function renderWebSubOverlay(text) {
    const el = $('webSubOverlay');
    if (!el) return;
    const val = String(text || '');
    if (val === webLastOverlayCue) return;
    webLastOverlayCue = val;
    if (!val) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML = `<span class="web-sub-cue">${esc(val)}</span>`;
  }

  function renderWebCaptionMaybeTranslated(rawText, lang = '') {
    const clean = String(rawText || '').replace(/\r/g, '').trim();
    if (state.webSubFallbackTimer) { clearTimeout(state.webSubFallbackTimer); state.webSubFallbackTimer = null; }
    if (!clean) {
      renderWebSubOverlay('');
      return;
    }
    state.webSubTransSeq = (state.webSubTransSeq || 0) + 1;
    const mySeq = state.webSubTransSeq;
    const myTok = state.webSubFetchToken;

    if (!shouldWebTranslateSub(lang)) {
      renderWebSubOverlay(clean);
      return;
    }
    if (webTransCache.has(clean)) {
      renderWebSubOverlay(webTransCache.get(clean));
      return;
    }
    state.webSubFallbackTimer = setTimeout(() => {
      state.webSubFallbackTimer = null;
      if (state.webSubTransSeq === mySeq && state.webSubFetchToken === myTok) {
        renderWebSubOverlay(clean);
      }
    }, 350);

    translateWebToPtBR(clean, lang).then((translated) => {
      if (state.webSubTransSeq !== mySeq || state.webSubFetchToken !== myTok) return;
      if (state.webSubFallbackTimer) { clearTimeout(state.webSubFallbackTimer); state.webSubFallbackTimer = null; }
      renderWebSubOverlay(translated || clean);
    });
  }

  function cleanWebCueText(raw) {
    return String(raw || '')
      .replace(/\{\\[^}]*\}/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\r/g, '')
      .trim();
  }

  function parseWebSrtVttCues(rawText) {
    let raw = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    raw = raw.replace(/^WEBVTT[^\n]*\n+/, '');
    const blocks = raw.split(/\n{2,}/);
    const cues = [];
    for (const block of blocks) {
      const lines = block.split('\n');
      const tIdx = lines.findIndex((ln) => ln.includes('-->'));
      if (tIdx < 0) continue;
      const parts = lines[tIdx].split('-->');
      const start = parseWebCueSec(parts[0]);
      const end = parseWebCueSec(parts[1]);
      if (start < 0 || end <= start) continue;
      const body = cleanWebCueText(lines.slice(tIdx + 1).join('\n'));
      if (body) cues.push({ start, end, text: body });
    }
    cues.sort((a, b) => a.start - b.start);
    return cues;
  }

  function updateWebTranslatedCueForTime(sec) {
    const cues = state.webTranslatedCues;
    if (!cues || !cues.length) return;
    const t = sec + (state.webSubOffsetSec || 0);
    let lo = 0, hi = cues.length - 1, lastIdx = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (cues[mid].start <= t) { lastIdx = mid; lo = mid + 1; }
      else { hi = mid - 1; }
    }
    const active = [];
    if (lastIdx >= 0) {
      const minIdx = Math.max(0, lastIdx - 8);
      for (let i = lastIdx; i >= minIdx; i--) {
        if (cues[i].start <= t && t <= cues[i].end) active.push(cues[i].text);
      }
      active.reverse();
    }
    const joined = active.join('\n');
    if (joined !== state.webLastRawCueKey) {
      state.webLastRawCueKey = joined;
      renderWebCaptionMaybeTranslated(joined, state.webActiveSubLang || '');
      if (shouldWebTranslateSub(state.webActiveSubLang || '')) {
        const preStart = Math.max(0, lastIdx + 1);
        const preEnd = Math.min(cues.length, preStart + 4);
        for (let p = preStart; p < preEnd; p++) {
          if (cues[p] && cues[p].text && !webTransCache.has(cues[p].text)) {
            translateWebToPtBR(cues[p].text, state.webActiveSubLang || '');
          }
        }
      }
    }
  }

  function updateWebTransBtnChrome() {
    const btn = $('playerTransSubBtn');
    if (!btn) return;
    const isOn = typeof webUiPrefs === 'undefined' || webUiPrefs.autoTranslateSubs !== false;
    btn.classList.toggle('btn-cc-on', isOn);
    btn.textContent = isOn ? '🌐 Trad. PT' : '🌐 Trad. Off';
  }

  function detachWebTrackTranslationListener() {
    if (webTrackRetryTimer) { clearTimeout(webTrackRetryTimer); webTrackRetryTimer = null; }
    const v = $('videoEl');
    if (v && v.textTracks && webTrackAddListener) {
      try { v.textTracks.removeEventListener('addtrack', webTrackAddListener); } catch (_) {}
    }
    webTrackAddListener = null;
    for (const fn of webTrackCueCleanups) {
      try { fn(); } catch (_) {}
    }
    webTrackCueCleanups = [];
  }

  function attachWebTrackTranslationListener(lang = '') {
    detachWebTrackTranslationListener();
    const v = $('videoEl');
    if (!v || !v.textTracks) return;
    const effLang = String(lang || state.webActiveSubLang || '');
    const translate = shouldWebTranslateSub(effLang);
    if (!translate) {
      renderWebSubOverlay('');
      for (let i = 0; i < v.textTracks.length; i++) {
        const tt = v.textTracks[i];
        if (tt && (tt.kind === 'subtitles' || tt.kind === 'captions') && tt.mode === 'hidden') {
          tt.mode = 'showing';
        }
      }
      return;
    }

    const hookTrack = (tt) => {
      if (!tt || (tt.kind !== 'subtitles' && tt.kind !== 'captions')) return;
      if (tt.mode === 'disabled') return;
      if (tt.mode === 'showing') tt.mode = 'hidden';
      const onCueChange = () => {
        if (!shouldWebTranslateSub(effLang)) return;
        const activeList = tt.activeCues ? Array.from(tt.activeCues) : [];
        const text = activeList.map((c) => cleanWebCueText(c.text || '')).filter(Boolean).join('\n');
        if (text && state.currentPlaying && state.currentPlaying.kind !== 'movie' && state.currentPlaying.kind !== 'episode' && state.currentPlaying.url) {
          markWebCcDetected(state.currentPlaying.url);
        }
        renderWebCaptionMaybeTranslated(text, effLang);
      };
      tt.addEventListener('cuechange', onCueChange);
      webTrackCueCleanups.push(() => {
        try { tt.removeEventListener('cuechange', onCueChange); } catch (_) {}
      });
      onCueChange();
    };

    const scanAll = () => {
      const selVal = ($('subtitleTrackSelect') && $('subtitleTrackSelect').value) || '';
      if (selVal === '-1' || selVal.startsWith('ext:')) return;
      for (let i = 0; i < v.textTracks.length; i++) {
        const tt = v.textTracks[i];
        if (selVal.startsWith('native:')) {
          const targetIdx = parseInt(selVal.slice(7), 10);
          if (i !== targetIdx) continue;
          if (tt && tt.mode === 'disabled') tt.mode = 'hidden';
        }
        hookTrack(tt);
      }
    };

    scanAll();
    webTrackAddListener = () => scanAll();
    try { v.textTracks.addEventListener('addtrack', webTrackAddListener); } catch (_) {}
    webTrackRetryTimer = setTimeout(() => {
      webTrackRetryTimer = null;
      scanAll();
    }, 250);
  }

  function clearWebExternalTrack() {
    if (state.webSubBlobUrl) {
      try { URL.revokeObjectURL(state.webSubBlobUrl); } catch (_) {}
      state.webSubBlobUrl = '';
    }
    const v = $('videoEl');
    if (v) {
      v.querySelectorAll('track[data-rmf-ext="1"]').forEach((tr) => tr.remove());
    }
  }

  function disableAllWebSubtitles() {
    clearWebExternalTrack();
    detachWebTrackTranslationListener();
    if (state.webSubFallbackTimer) { clearTimeout(state.webSubFallbackTimer); state.webSubFallbackTimer = null; }
    state.webActiveExtSubIdx = -1;
    state.webActiveExtSubRaw = '';
    state.webTranslatedCues = [];
    state.webActiveSubLang = '';
    state.webLastRawCueKey = '';
    renderWebSubOverlay('');
    if (state.hlsInstance) {
      try { state.hlsInstance.subtitleTrack = -1; } catch (_) {}
    }
    const v = $('videoEl');
    if (v && v.textTracks) {
      for (let i = 0; i < v.textTracks.length; i++) v.textTracks[i].mode = 'disabled';
    }
    if ($('subtitleTrackSelect')) $('subtitleTrackSelect').value = '-1';
    if ($('playerCcToggleBtn')) $('playerCcToggleBtn').classList.remove('btn-cc-on');
    if ($('playerSubSyncBtn')) $('playerSubSyncBtn').style.display = 'none';
  }

  function populateWebSubSelect(hlsSubs, nativeTracks) {
    const sel = $('subtitleTrackSelect');
    if (!sel) return;
    const prev = sel.value;
    const opts = ['<option value="-1">Desativadas</option>'];
    const ext = state.webExtSubs || [];
    for (let i = 0; i < ext.length; i++) {
      opts.push(`<option value="ext:${i}">${esc(ext[i].label || ext[i].shortLabel || `Legenda ${i + 1}`)}</option>`);
    }
    const hlsList = hlsSubs || (state.hlsInstance && state.hlsInstance.subtitleTracks) || [];
    for (let j = 0; j < hlsList.length; j++) {
      const t = hlsList[j];
      opts.push(`<option value="hls:${j}">${esc(webFriendlyLang(t.lang || t.name, `CC ${j + 1}`))} (Stream)</option>`);
    }
    const natList = nativeTracks || [];
    for (let k = 0; k < natList.length; k++) {
      const nt = natList[k];
      opts.push(`<option value="native:${nt.idx}">${esc(nt.label)} (Vídeo)</option>`);
    }
    sel.innerHTML = opts.join('');
    if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
  }

  async function applyWebExternalSub(extIdx, reuseRaw = false) {
    const list = state.webExtSubs || [];
    const sub = list[extIdx];
    if (!sub || !sub.url) return;
    const myToken = state.webSubFetchToken;
    try {
      let rawText = reuseRaw ? state.webActiveExtSubRaw : '';
      if (!rawText) {
        const resp = await fetch(sub.url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const buf = await resp.arrayBuffer();
        if (state.webSubFetchToken !== myToken) return;
        rawText = decodeSubArrayBuffer(buf);
      }
      detachWebTrackTranslationListener();
      clearWebExternalTrack();
      state.webActiveExtSubRaw = rawText;
      state.webActiveExtSubIdx = extIdx;
      state.webActiveSubLang = sub.lang || '';
      state.webLastRawCueKey = '';
      renderWebSubOverlay('');

      if (state.hlsInstance) {
        try { state.hlsInstance.subtitleTrack = -1; } catch (_) {}
      }
      const v = $('videoEl');
      if (v && v.textTracks) {
        for (let i = 0; i < v.textTracks.length; i++) v.textTracks[i].mode = 'disabled';
      }

      const willTranslate = shouldWebTranslateSub(sub.lang || '');
      if (willTranslate) {
        const cues = parseWebSrtVttCues(rawText);
        state.webTranslatedCues = cues;
        if (v) updateWebTranslatedCueForTime(v.currentTime || 0);
        const preEnd = Math.min(cues.length, 4);
        for (let p = 0; p < preEnd; p++) {
          if (cues[p] && cues[p].text && !webTransCache.has(cues[p].text)) {
            translateWebToPtBR(cues[p].text, sub.lang || '');
          }
        }
      } else {
        state.webTranslatedCues = [];
        const vtt = srtToWebVtt(rawText, state.webSubOffsetSec || 0);
        const blob = new Blob([vtt], { type: 'text/vtt;charset=utf-8' });
        const blobUrl = URL.createObjectURL(blob);
        state.webSubBlobUrl = blobUrl;
        if (v) {
          const tr = document.createElement('track');
          tr.kind = 'subtitles';
          tr.srclang = 'pt-BR';
          tr.label = sub.shortLabel || 'PT-BR';
          tr.src = blobUrl;
          tr.default = true;
          tr.dataset.rmfExt = '1';
          v.appendChild(tr);
          setTimeout(() => {
            if (state.webSubFetchToken !== myToken) return;
            if (tr.track) tr.track.mode = 'showing';
          }, 40);
        }
      }
      populateWebSubSelect(null, []);
      if ($('subtitleTrackSelect')) $('subtitleTrackSelect').value = `ext:${extIdx}`;
      if ($('playerCcToggleBtn')) $('playerCcToggleBtn').classList.add('btn-cc-on');
      if ($('playerSubSyncBtn')) {
        const off = state.webSubOffsetSec || 0;
        $('playerSubSyncBtn').style.display = 'inline-flex';
        $('playerSubSyncBtn').textContent = `⏱ ${off >= 0 ? '+' : ''}${off.toFixed(1)}s`;
      }
      if (!reuseRaw) toast(`Legenda ativada: ${sub.label}${willTranslate ? ' → traduzindo para PT-BR' : ''}`);
    } catch (_) {
      if (state.webSubFetchToken === myToken) {
        toast('Não foi possível baixar esta legenda externa.', 'warn');
      }
    }
  }

  function stopPlayer() {
    state.webSubFetchToken = (state.webSubFetchToken || 0) + 1;
    if (state.webSubFallbackTimer) { clearTimeout(state.webSubFallbackTimer); state.webSubFallbackTimer = null; }
    clearWebExternalTrack();
    detachWebTrackTranslationListener();
    state.webExtSubs = [];
    state.webActiveExtSubIdx = -1;
    state.webActiveExtSubRaw = '';
    state.webTranslatedCues = [];
    state.webActiveSubLang = '';
    state.webLastRawCueKey = '';
    state.webSubOffsetSec = 0;
    renderWebSubOverlay('');
    if ($('playerSubSyncBtn')) $('playerSubSyncBtn').style.display = 'none';
    if ($('playerCcToggleBtn')) $('playerCcToggleBtn').classList.remove('btn-cc-on');
    if (state.hlsInstance) {
      try { state.hlsInstance.stopLoad(); } catch (_) {}
      try { state.hlsInstance.detachMedia(); } catch (_) {}
      try { state.hlsInstance.destroy(); } catch (_) {}
      state.hlsInstance = null;
    }
    const ytWrap = $('ytTrailerWrap');
    if (ytWrap) {
      ytWrap.innerHTML = '';
      ytWrap.style.display = 'none';
    }
    const v = $('videoEl');
    const a = $('audioEl');
    v.onerror = null;
    v.onloadedmetadata = null;
    v.pause();
    v.innerHTML = '';
    v.removeAttribute('src');
    v.load();
    a.pause();
    a.removeAttribute('src');
    a.load();
    state.currentPlaying = null;
    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.playbackState = 'none'; } catch (_) {}
    }
  }

  function openPlayer({
    title,
    subtitle = '',
    url = '',
    poster = '',
    isRadio = false,
    tvgId = '',
    kind = 'channel',
    id = '',
    youtubeId = '',
    seasonNum = 0,
    epNum = 0,
    nuvioKind = '',
    nuvioStreamId = '',
    embeddedSubs = [],
    fallbackStreams = [],
    fallbackIdx = 0,
  }) {
    stopPlayer();
    updateWebTransBtnChrome();
    state.webStreamFallbacks = Array.isArray(fallbackStreams) ? fallbackStreams : [];
    state.webStreamFallbackIdx = fallbackIdx || 0;
    if (!fallbackIdx) state.webBackupAddonTried = false;

    $('playerTitle').textContent = title;
    $('playerSubtitle').textContent = subtitle || (isRadio ? 'Rádio / Áudio' : 'Transmissão Autorizada');

    const ytWrap = $('ytTrailerWrap');
    const videoEl = $('videoEl');
    const audioEl = $('audioEl');
    const radioStage = $('radioStage');
    const controlsBar = $('playerControlsBar');
    const notice = $('playerNotice');
    notice.classList.remove('visible');
    notice.innerHTML = '';

    const favKey = id ? `${kind === 'episode' ? 'series' : kind}:${id}` : '';
    const favBtn = $('playerFavBtn');
    if (favKey && kind !== 'trailer') {
      favBtn.style.display = 'inline-flex';
      favBtn.dataset.toggleFav = favKey;
      favBtn.textContent = state.favorites.has(favKey) ? '★ Favorito' : '☆ Favoritar';
    } else {
      favBtn.style.display = 'none';
    }

    if (youtubeId && /^[A-Za-z0-9_-]{6,20}$/.test(youtubeId)) {
      const ytUrl = `https://www.youtube.com/watch?v=${youtubeId}`;
      const ccParams = (typeof webUiPrefs === 'undefined' || webUiPrefs.alwaysSubtitles !== false)
        ? '&cc_load_policy=1&cc_lang_pref=pt&hl=pt-BR'
        : '';
      state.currentPlaying = { title, url: ytUrl, poster, kind: 'trailer', id };
      $('playerUrlCode').textContent = ytUrl;
      videoEl.style.display = 'none';
      radioStage.style.display = 'none';
      controlsBar.style.display = 'none';
      if ($('playerEpgBox')) $('playerEpgBox').style.display = 'none';
      if ($('playerZapGroup')) $('playerZapGroup').style.display = 'none';
      if (ytWrap) {
        ytWrap.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0${ccParams}" style="width:100%;height:100%;border:0;" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
        ytWrap.style.display = 'block';
      }
      $('playerModal').classList.add('open');
      return;
    }

    state.currentPlaying = {
      title,
      url,
      poster,
      kind,
      id,
      seasonNum: parseInt(seasonNum, 10) || 0,
      epNum: parseInt(epNum, 10) || 0,
    };
    $('playerUrlCode').textContent = url;

    videoEl.removeAttribute('crossorigin');
    const audioSel = $('audioTrackSelect');
    const subSel = $('subtitleTrackSelect');
    audioSel.innerHTML = '<option value="-1">Padrão</option>';
    subSel.innerHTML = '<option value="-1">Desativadas</option>';

    const showPlaybackNotice = (msg) => {
      notice.innerHTML = `${esc(msg)} <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="color:#fff;text-decoration:underline;margin-left:6px;font-weight:700;">Abrir link direto ↗</a>`;
      notice.classList.add('visible');
    };

    const tryNextStreamFallback = (reasonMsg) => {
      const nextIdx = (state.webStreamFallbackIdx || 0) + 1;
      if (state.webStreamFallbacks && nextIdx < state.webStreamFallbacks.length && nextIdx <= 5) {
        const nextSt = state.webStreamFallbacks[nextIdx];
        if (nextSt && nextSt.url && nextSt.url !== url) {
          toast('Testando próxima fonte disponível...', 'ok');
          openPlayer({
            title,
            subtitle: nextSt.addonName || subtitle,
            url: nextSt.url,
            poster,
            isRadio,
            tvgId,
            kind,
            id,
            seasonNum,
            epNum,
            nuvioKind,
            nuvioStreamId,
            embeddedSubs: nextSt.embeddedSubs || embeddedSubs,
            fallbackStreams: state.webStreamFallbacks,
            fallbackIdx: nextIdx,
          });
          return true;
        }
      }
      if ((kind === 'ch' || kind === 'channel') && !state.webBackupAddonTried && window.RMFNuvio && window.RMFNuvio.resolveBackupChannelStream) {
        state.webBackupAddonTried = true;
        toast('Buscando Link 2 (Backup Stremio)...', 'ok');
        window.RMFNuvio.resolveBackupChannelStream(title).then((hit) => {
          if (hit && hit.url && hit.url !== url && state.currentPlaying && state.currentPlaying.url === url) {
            toast('⚡ Link 1 indisponível — passando para Link 2 (Backup)...', 'ok');
            openPlayer({
              title,
              subtitle: hit.addonName || 'Link 2 (Backup Stremio)',
              url: hit.url,
              poster,
              isRadio,
              tvgId,
              kind,
              id,
              fallbackStreams: state.webStreamFallbacks,
              fallbackIdx: state.webStreamFallbacks.length,
            });
          } else {
            showPlaybackNotice(reasonMsg);
          }
        }).catch(() => showPlaybackNotice(reasonMsg));
        return true;
      }
      showPlaybackNotice(reasonMsg);
      return false;
    };

    if (String(url || '').startsWith('stremio://') && window.RMFNuvio && window.RMFNuvio.resolveStremioTvItem) {
      const stItem = (state.stremioTvIndex && state.stremioTvIndex[url]) || null;
      $('playerModal').classList.add('open');
      $('playerSubtitle').textContent = 'Conectando ao Stremio...';
      window.RMFNuvio.resolveStremioTvItem(stItem).then((resolved) => {
        if (!state.currentPlaying || state.currentPlaying.url !== url) return;
        if (resolved && resolved.url) {
          const extras = (resolved.altUrls || []).slice(1).map((u, idx) => ({ url: u, addonName: `${resolved.addonName || 'Stremio'} #${idx + 2}` }));
          const mergedFallbacks = [
            { url: resolved.url, addonName: resolved.addonName || 'Stremio' },
            ...extras,
            ...(state.webStreamFallbacks || []).filter((f) => f && f.url && f.url !== url && f.url !== resolved.url),
          ];
          openPlayer({
            title,
            subtitle: resolved.addonName || subtitle,
            url: resolved.url,
            poster,
            isRadio,
            tvgId,
            kind,
            id,
            seasonNum,
            epNum,
            nuvioKind,
            nuvioStreamId,
            embeddedSubs,
            fallbackStreams: mergedFallbacks,
            fallbackIdx: 0,
          });
        } else {
          if (!tryNextStreamFallback('Canal Stremio sem sinal disponível no momento.')) {
            showPlaybackNotice('Canal Stremio sem sinal disponível no momento.');
          }
        }
      }).catch(() => {
        if (!state.currentPlaying || state.currentPlaying.url !== url) return;
        if (!tryNextStreamFallback('Falha ao conectar no addon Stremio.')) {
          showPlaybackNotice('Falha ao conectar no addon Stremio.');
        }
      });
      return;
    }

    if (location.protocol === 'https:' && url.startsWith('http://')) {
      showPlaybackNotice('Este stream usa HTTP em página HTTPS. Navegadores bloqueiam conteúdo misto — para servidor local ZimaOS/Stremio use https:// na porta 12470, libere "Conteúdo inseguro" nas permissões do site, abra no RMF PLAY da Smart TV / VLC ou clique em "Abrir link direto ↗".');
    }

    const looksAudio = isRadio || /\.(mp3|aac|ogg)(\?|$)/i.test(url);
    if (looksAudio) {
      videoEl.style.display = 'none';
      controlsBar.style.display = 'none';
      radioStage.style.display = 'flex';
      $('radioTitle').textContent = title;
      $('radioArtwork').innerHTML = poster ? `<img src="${esc(poster)}" />` : '<span class="logo-fallback">FM</span>';
      if (url.includes('.m3u8') && window.Hls && Hls.isSupported()) {
        const hls = new Hls({ maxBufferLength: 10, manifestLoadingTimeOut: 6000 });
        state.hlsInstance = hls;
        hls.loadSource(url);
        hls.attachMedia(audioEl);
        hls.on(Hls.Events.MANIFEST_PARSED, () => audioEl.play().catch(() => {}));
      } else {
        audioEl.src = url;
        audioEl.play().catch(() => {});
      }
    } else {
      radioStage.style.display = 'none';
      videoEl.style.display = 'block';
      controlsBar.style.display = 'flex';
      videoEl.volume = parseFloat($('volumeRange').value || '1');

      const saved = state.progress[url];
      const resumeAt = (kind === 'movie' || kind === 'episode') && saved && saved.time > 5 ? saved.time : 0;

      const isHlsUrl = /\.m3u8(\?|$)/i.test(url) || /m3u/i.test(url) || /jmp2\.uk\//i.test(url);
      const hasNativeHls = Boolean(videoEl.canPlayType && (videoEl.canPlayType('application/vnd.apple.mpegurl') || videoEl.canPlayType('application/x-mpegURL')));
      const isAppleOrTvNative = hasNativeHls && (/iPad|iPhone|iPod|Macintosh|Tizen|Web0S|webOS|SMART-TV|BRAVIA/i.test(navigator.userAgent || '') || !window.Hls || !Hls.isSupported());

      const tryNativePlay = (asHlsSource) => {
        videoEl.innerHTML = '';
        videoEl.removeAttribute('src');
        if (asHlsSource) {
          const srcEl = document.createElement('source');
          srcEl.src = url;
          srcEl.type = 'application/vnd.apple.mpegurl';
          videoEl.appendChild(srcEl);
        } else {
          videoEl.src = url;
        }
        videoEl.onloadedmetadata = () => {
          if (resumeAt && videoEl.duration && resumeAt < videoEl.duration - 10) {
            videoEl.currentTime = resumeAt;
          }
          // Native audio tracks (Safari / supported browsers)
          if (videoEl.audioTracks && videoEl.audioTracks.length) {
            const aList = Array.from(videoEl.audioTracks);
            audioSel.innerHTML = aList.map((t, i) => `<option value="${i}">${esc(webFriendlyLang(t.language || t.label, `Faixa ${i + 1}`))}</option>`).join('');
            if (typeof webUiPrefs === 'undefined' || webUiPrefs.preferPtAudio !== false) {
              let best = -1, bestSc = 0;
              for (let i = 0; i < aList.length; i++) {
                const sc = webLangScorePt(`${aList[i].language || ''} ${aList[i].label || ''}`);
                if (sc > bestSc) { bestSc = sc; best = i; }
              }
              if (best >= 0) {
                for (let i = 0; i < aList.length; i++) aList[i].enabled = (i === best);
                audioSel.value = String(best);
              }
            }
          }
          // Native non-external subtitle/CC tracks
          const natSubs = [];
          if (videoEl.textTracks && videoEl.textTracks.length) {
            for (let i = 0; i < videoEl.textTracks.length; i++) {
              const tt = videoEl.textTracks[i];
              if (!tt || (tt.label && state.webActiveExtSubIdx >= 0 && tt.kind === 'subtitles' && tt.language === 'pt-BR')) continue;
              if (tt.kind === 'subtitles' || tt.kind === 'captions') {
                natSubs.push({ idx: i, lang: `${tt.language || ''} ${tt.label || ''}`, label: webFriendlyLang(tt.language || tt.label, `CC ${natSubs.length + 1}`) });
              }
            }
          }
          populateWebSubSelect([], natSubs);
          if (natSubs.length > 0 && kind !== 'movie' && kind !== 'episode') {
            markWebCcDetected(url);
          }
          if ((typeof webUiPrefs === 'undefined' || webUiPrefs.alwaysSubtitles !== false) && state.webActiveExtSubIdx < 0 && natSubs.length > 0) {
            let best = 0, bestSc = 0;
            for (let i = 0; i < natSubs.length; i++) {
              const sc = webLangScorePt(natSubs[i].lang);
              if (sc > bestSc) { bestSc = sc; best = i; }
            }
            const trLang = natSubs[best].lang || '';
            state.webActiveSubLang = trLang;
            videoEl.textTracks[natSubs[best].idx].mode = shouldWebTranslateSub(trLang) ? 'hidden' : 'showing';
            subSel.value = `native:${natSubs[best].idx}`;
            if ($('playerCcToggleBtn')) $('playerCcToggleBtn').classList.add('btn-cc-on');
            attachWebTrackTranslationListener(trLang);
          }
        };
        videoEl.onerror = () => {
          tryNextStreamFallback('Este canal/vídeo tem restrição de região/CORS neste navegador. Tente o botão "Próximo ▶" ou abra no RMF PLAY da Smart TV / VLC.');
        };
        videoEl.load();
        videoEl.play().catch(() => {});
      };

      // On iPad, iPhone, Mac Safari, and native Smart TVs, prefer hardware native HLS WITHOUT crossorigin
      // so 302 redirected streams (like jmp2.uk Pluto/Samsung FAST) play directly without CORS blocks!
      if (isHlsUrl && isAppleOrTvNative) {
        tryNativePlay(true);
      } else if (isHlsUrl && window.Hls && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          startLevel: -1,
          capLevelToPlayerSize: true,
          maxBufferLength: 10,
          maxMaxBufferLength: 20,
          maxBufferHole: 0.5,
          manifestLoadingTimeOut: 6000,
          manifestLoadingMaxRetry: 1,
          levelLoadingTimeOut: 6000,
          levelLoadingMaxRetry: 1,
          fragLoadingTimeOut: 8000,
          fragLoadingMaxRetry: 2,
        });
        state.hlsInstance = hls;

        const syncHlsAudioTracks = (notifySwitch = false) => {
          if (!hls.audioTracks || !hls.audioTracks.length) return;
          audioSel.innerHTML = hls.audioTracks.map((t, i) => `<option value="${i}" ${i === hls.audioTrack ? 'selected' : ''}>${esc(webFriendlyLang(t.lang || t.name, `Faixa ${i + 1}`))}</option>`).join('');
          if (typeof webUiPrefs === 'undefined' || webUiPrefs.preferPtAudio !== false) {
            let best = -1, bestSc = 0;
            for (let i = 0; i < hls.audioTracks.length; i++) {
              const sc = webLangScorePt(`${hls.audioTracks[i].lang || ''} ${hls.audioTracks[i].name || ''}`);
              if (sc > bestSc) { bestSc = sc; best = i; }
            }
            if (best >= 0 && best !== hls.audioTrack) {
              hls.audioTrack = best;
              audioSel.value = String(best);
              if (notifySwitch) {
                toast(`Áudio em Português: ${webFriendlyLang(hls.audioTracks[best].lang || hls.audioTracks[best].name, 'PT-BR')}`);
              }
            }
          }
        };

        const syncHlsSubtitleTracks = () => {
          const subs = hls.subtitleTracks || [];
          populateWebSubSelect(subs, []);
          if (subs.length > 0 && kind !== 'movie' && kind !== 'episode') {
            markWebCcDetected(url);
          }
          if ((typeof webUiPrefs === 'undefined' || webUiPrefs.alwaysSubtitles !== false) && state.webActiveExtSubIdx < 0 && subs.length > 0) {
            let best = 0, bestSc = 0;
            for (let i = 0; i < subs.length; i++) {
              const sc = webLangScorePt(`${subs[i].lang || ''} ${subs[i].name || ''}`);
              if (sc > bestSc) { bestSc = sc; best = i; }
            }
            const trLang = `${subs[best].lang || ''} ${subs[best].name || ''}`;
            hls.subtitleTrack = best;
            state.webActiveSubLang = trLang;
            subSel.value = `hls:${best}`;
            if ($('playerCcToggleBtn')) $('playerCcToggleBtn').classList.add('btn-cc-on');
            attachWebTrackTranslationListener(trLang);
          }
        };

        hls.loadSource(url);
        hls.attachMedia(videoEl);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (resumeAt) videoEl.currentTime = resumeAt;
          videoEl.play().catch(() => {});
          syncHlsAudioTracks(true);
          syncHlsSubtitleTracks();
        });
        if (Hls.Events.AUDIO_TRACKS_UPDATED) {
          hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => syncHlsAudioTracks(true));
        }
        if (Hls.Events.SUBTITLE_TRACKS_UPDATED) {
          hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, () => syncHlsSubtitleTracks());
        }
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            if (hasNativeHls) {
              try { hls.destroy(); } catch (_) {}
              state.hlsInstance = null;
              tryNativePlay(true);
              return;
            }
            tryNextStreamFallback('Este stream bloqueia reprodução via navegador Chrome/Firefox (política CORS do servidor de origem). Ele abre normalmente no Safari, RMF PLAY da Smart TV ou VLC.');
          }
        });
      } else {
        tryNativePlay(false);
      }

      // Auto-fetch OpenSubtitles v3 / embedded subtitles for Movies & Series
      if (nuvioKind && nuvioStreamId && window.RMFNuvio && window.RMFNuvio.fetchSubtitles) {
        const mySubTok = state.webSubFetchToken;
        window.RMFNuvio.fetchSubtitles(nuvioKind, nuvioStreamId, embeddedSubs || []).then((list) => {
          if (state.webSubFetchToken !== mySubTok) return;
          state.webExtSubs = Array.isArray(list) ? list : [];
          populateWebSubSelect(null, []);
          if ((typeof webUiPrefs === 'undefined' || webUiPrefs.alwaysSubtitles !== false) && state.webExtSubs.length > 0) {
            applyWebExternalSub(0);
          }
        }).catch(() => {});
      }
    }

    // Register Bluetooth steering wheel & lock screen controls (Media Session API)
    updateMediaSession({ title, subtitle: subtitle || (isRadio ? 'Rádio / Áudio' : 'RMF PLAY'), poster });

    const zapGroup = $('playerZapGroup');
    if (zapGroup) {
      zapGroup.style.display = (kind === 'channel' || kind === 'ch' || kind === 'movie' || kind === 'episode') ? '' : 'none';
    }

    // EPG snippet + sleek bottom progress bar inside player modal
    if ($('playerResBadge')) $('playerResBadge').textContent = '';
    const epgBox = $('playerEpgBox');
    const epgBar = $('playerEpgBar');
    const epg = getNowAndNext(tvgId);
    if (epgBar) {
      if (epg && epg.upcoming && epg.upcoming.length) {
        const p0 = epg.upcoming[0];
        const p1 = epg.upcoming[1] || null;
        if ($('playerEpgNow')) $('playerEpgNow').textContent = `${formatTimeBR(p0.start)}  ${p0.title}`;
        if ($('playerEpgNext')) $('playerEpgNext').textContent = p1 ? `${formatTimeBR(p1.start)}  ${p1.title}` : '';
        if ($('playerProgressFill')) {
          const pct = (p0.stop > p0.start) ? Math.max(0, Math.min(100, Math.round(((Date.now() - p0.start) / (p0.stop - p0.start)) * 100))) : 100;
          $('playerProgressFill').style.width = `${pct}%`;
        }
        epgBar.style.display = 'block';
      } else if (kind === 'ch' || kind === 'channel') {
        if ($('playerEpgNow')) $('playerEpgNow').textContent = 'Transmissão ao vivo';
        if ($('playerEpgNext')) $('playerEpgNext').textContent = '';
        if ($('playerProgressFill')) $('playerProgressFill').style.width = '100%';
        epgBar.style.display = 'block';
      } else {
        epgBar.style.display = 'none';
      }
    }
    if (epg && epg.upcoming && epg.upcoming.length) {
      epgBox.style.display = 'block';
      epgBox.innerHTML = `
        <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">PROGRAMAÇÃO (EPG · UTC-3)</div>
        <div class="epg-prog-list">
          ${epg.upcoming.slice(0, 3).map((p, idx) => `
            <div class="epg-prog-row ${idx === 0 && epg.now ? 'now' : ''}">
              <span class="t">${formatTimeBR(p.start)}</span>
              <span>${esc(p.title)}</span>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      epgBox.style.display = 'none';
    }

    $('playerModal').classList.add('open');
    if (document.body.classList.contains('tv-mode')) {
      setTimeout(() => {
        const btn = $('fullscreenBtn') || $('playerModal').querySelector('[data-close]');
        if (btn) btn.focus();
      }, 60);
    }
  }

  // Track Continue Watching progress on video timeupdate
  let lastSavedSec = 0;
  $('videoEl').addEventListener('timeupdate', () => {
    const cp = state.currentPlaying;
    const v = $('videoEl');
    if (state.webTranslatedCues && state.webTranslatedCues.length > 0 && typeof updateWebTranslatedCueForTime === 'function') {
      updateWebTranslatedCueForTime(v.currentTime || 0);
    }
    if (!cp || (cp.kind !== 'movie' && cp.kind !== 'episode')) return;
    if (!v.duration || !isFinite(v.duration) || v.currentTime < 5) return;
    if (Math.abs(v.currentTime - lastSavedSec) < 5) return;
    lastSavedSec = v.currentTime;
    state.progress[cp.url] = {
      time: Math.floor(v.currentTime),
      duration: Math.floor(v.duration),
      title: cp.title,
      poster: cp.poster,
      kind: cp.kind,
      id: cp.id,
      seasonNum: cp.seasonNum || 0,
      epNum: cp.epNum || 0,
      updatedAt: Date.now(),
    };
    saveLocalPrefs();
  });

  // Auto-Next Episode (igual à Smart TV RMF PLAY)
  $('videoEl').addEventListener('ended', async () => {
    const cp = state.currentPlaying;
    if (cp && (cp.kind === 'ch' || cp.kind === 'channel')) {
      const now = Date.now();
      if (now - (state.lastLiveAutoSwitchAt || 0) < 2500) return;
      state.lastLiveAutoSwitchAt = now;
      const list = Array.isArray(state.webStreamFallbacks) ? state.webStreamFallbacks : [];
      if (list.length > 1) {
        const nextIdx = ((state.webStreamFallbackIdx || 0) + 1) % list.length;
        const nextSt = list[nextIdx];
        if (nextSt && nextSt.url && nextSt.url !== cp.url) {
          toast('⚡ Sinal encerrou — intercalando para link reserva...', 'ok');
          openPlayer({
            title: cp.title,
            subtitle: nextSt.addonName || cp.subtitle,
            url: nextSt.url,
            poster: cp.poster,
            isRadio: cp.isRadio,
            tvgId: cp.tvgId,
            kind: cp.kind,
            id: cp.id,
            fallbackStreams: list,
            fallbackIdx: nextIdx,
          });
          return;
        }
      }
      if (!state.webBackupAddonTried && window.RMFNuvio && window.RMFNuvio.resolveBackupChannelStream) {
        state.webBackupAddonTried = true;
        const hit = await window.RMFNuvio.resolveBackupChannelStream(cp.title).catch(() => null);
        if (hit && hit.url && hit.url !== cp.url && state.currentPlaying && state.currentPlaying.url === cp.url) {
          toast('⚡ Sinal encerrou — passando para Link Backup Stremio...', 'ok');
          openPlayer({
            title: cp.title,
            subtitle: hit.addonName || 'Link Backup Stremio',
            url: hit.url,
            poster: cp.poster,
            isRadio: cp.isRadio,
            tvgId: cp.tvgId,
            kind: cp.kind,
            id: cp.id,
            fallbackStreams: list,
            fallbackIdx: list.length,
          });
        }
      }
      return;
    }
    if (typeof webUiPrefs !== 'undefined' && webUiPrefs.autoNextEp === false) return;
    if (!cp || cp.kind !== 'episode' || !cp.id || !cp.seasonNum || !cp.epNum || !window.RMFNuvio) return;
    const s = findSeriesById(cp.id);
    if (!s || !Array.isArray(s.seasons) || !s.seasons.length) return;
    const sortedSeasons = [...s.seasons].sort((a, b) => a.number - b.number);
    const curSeaIdx = sortedSeasons.findIndex((se) => se.number === cp.seasonNum);
    if (curSeaIdx < 0) return;
    let nextSea = sortedSeasons[curSeaIdx];
    const sortedEps = [...(nextSea.episodes || [])].sort((a, b) => a.number - b.number);
    let nextEp = sortedEps.find((e) => e.number > cp.epNum);
    if (!nextEp && curSeaIdx + 1 < sortedSeasons.length) {
      nextSea = sortedSeasons[curSeaIdx + 1];
      const nextSeaEps = [...(nextSea.episodes || [])].sort((a, b) => a.number - b.number);
      nextEp = nextSeaEps[0];
    }
    if (!nextEp) return;
    const nextEpId = nextEp.id || `${s.nuvioId}:${nextSea.number}:${nextEp.number}`;
    const nextLabel = `${s.name} S${String(nextSea.number).padStart(2, '0')} E${String(nextEp.number).padStart(2, '0')} · ${nextEp.title || `Episódio ${nextEp.number}`}`;
    toast('Avançando para o próximo episódio...', 'ok');
    const streams = await window.RMFNuvio.fetchStreams('series', nextEpId, []);
    if (!streams || !streams.length) return;
    if (streams[0].youtubeId) {
      openPlayer({
        title: nextLabel,
        subtitle: streams[0].addonName || s.name,
        youtubeId: streams[0].youtubeId,
        poster: s.poster || '',
        kind: 'trailer',
        id: s.id,
      });
    } else {
      openPlayer({
        title: nextLabel,
        subtitle: streams[0].addonName || s.name,
        url: streams[0].url,
        poster: s.poster || '',
        kind: 'episode',
        id: s.id,
        seasonNum: nextSea.number,
        epNum: nextEp.number,
        nuvioKind: 'series',
        nuvioStreamId: nextEpId,
        embeddedSubs: streams[0].embeddedSubs || [],
        fallbackStreams: streams.filter((x) => x && !x.youtubeId && x.url),
        fallbackIdx: 0,
      });
    }
  });

  // =========================================================
  // GITHUB SAFE PUBLISH (Auto-backup + catalog.json + lista.m3u)
  // =========================================================
  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  async function ghPutFile(token, path, contentStr, message) {
    let sha = null;
    const getRes = await fetch(`${GH_API}/contents/${path}?ref=${BRANCH}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    });
    if (getRes.ok) {
      const info = await getRes.json();
      sha = info.sha;
    }
    const body = { message, content: toBase64Utf8(contentStr), branch: BRANCH };
    if (sha) body.sha = sha;
    const putRes = await fetch(`${GH_API}/contents/${path}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!putRes.ok) {
      const errTxt = await putRes.text();
      throw new Error(`GitHub ${putRes.status}: ${errTxt.slice(0, 140)}`);
    }
    return await putRes.json();
  }

  async function publishToGithub() {
    const token = $('ghTokenInput').value.trim();
    const commitMsg = $('ghCommitMsg').value.trim() || 'Atualiza lista.m3u via RMF PLAY';
    if (!token) return toast('Informe seu GitHub Fine-grained PAT para publicar.', 'err');
    localStorage.setItem('rmf_iptv_gh_pat', token);

    const prog = $('publishProgress');
    prog.style.display = 'block';
    const btn = $('confirmPublishBtn');
    btn.disabled = true;

    try {
      prog.textContent = '1/4 Validando estrutura M3U...';
      const m3uOut = serializeM3U();
      if (!m3uOut.startsWith('#EXTM3U')) throw new Error('Cabeçalho #EXTM3U inválido.');

      prog.textContent = '2/4 Criando backup automático da versão atual em backups/...';
      const currentRaw = await fetch(`${RAW_M3U_URL}?t=${Date.now()}`).then((r) => r.text());
      const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      await ghPutFile(token, `backups/lista_${ts}.m3u`, currentRaw, `backup: snapshot automatico antes de atualizar lista.m3u`);

      prog.textContent = '3/5 Atualizando catalog/catalog.json e docs/data/catalog.json...';
      state.catalog.updated_at = new Date().toISOString();
      const catJson = JSON.stringify(state.catalog, null, 2);
      await ghPutFile(token, 'catalog/catalog.json', catJson, `catalogo: ${commitMsg}`);
      await ghPutFile(token, 'docs/data/catalog.json', catJson, `docs: sincroniza catalog.json`);

      prog.textContent = '4/5 Publicando lista.m3u (preservando link RAW principal)...';
      await ghPutFile(token, 'lista.m3u', m3uOut, commitMsg);

      prog.textContent = '5/5 Sincronizando espelho local docs/data/lista.m3u...';
      await ghPutFile(token, 'docs/data/lista.m3u', m3uOut, `docs: sincroniza lista.m3u`);

      clearDirty();
      prog.textContent = 'Publicado com sucesso! URL RAW preservada.';
      toast('Backup criado e lista.m3u publicada no GitHub!');
      loadHistoryAndBackups();
      setTimeout(() => $('publishModal').classList.remove('open'), 1100);
    } catch (err) {
      prog.textContent = `Erro: ${err.message}`;
      toast(`Falha ao publicar: ${err.message}`, 'err');
    } finally {
      btn.disabled = false;
    }
  }

  // =========================================================
  // STREAMING GRÁTIS OFICIAL (HUB DE PLATAFORMAS LEGAIS)
  // =========================================================
  const FREE_STREAMING_PLATFORMS = [
    { name: 'Pluto TV Brasil', abbr: 'PLU', color: '#facc15', category: 'Filmes & Séries', region: 'Brasil · PT-BR', url: 'https://pluto.tv/br/', desc: 'Centenas de canais ao vivo e filmes/séries sob demanda 100% grátis em português (já integrado também à sua lista M3U).' },
    { name: 'Runtime TV Brasil', abbr: 'RUN', color: '#38bdf8', category: 'Filmes & Séries', region: 'Brasil · PT-BR', url: 'https://www.runtime.tv/pt-br', desc: 'Filmes e séries dublados/legendados grátis sob demanda e canais temáticos ao vivo (Ação, Comédia, Crime, Romance, CinEspanto).' },
    { name: 'Mercado Play', abbr: 'MP', color: '#fde047', category: 'Filmes & Séries', region: 'Brasil · PT-BR', url: 'https://play.mercadolivre.com.br/', desc: 'Streaming gratuito do Mercado Livre com filmes, séries, animações e conteúdos infantis sem precisar de assinatura.' },
    { name: '+SBT', abbr: '+SBT', color: '#60a5fa', category: 'TV Brasileira', region: 'Brasil · PT-BR', url: 'https://mais.sbt.com.br/', desc: 'Plataforma oficial gratuita do SBT com programação ao vivo, canais temáticos, novelas, jornalismo e acervo completo.' },
    { name: 'Globoplay (Plano Gratuito)', abbr: 'GP', color: '#f97316', category: 'TV Brasileira', region: 'Brasil · PT-BR', url: 'https://globoplay.globo.com/agora-na-tv/', desc: 'Sinal ao vivo da TV Globo (Agora na TV, em áreas cobertas), jornalismo, trechos e seleções gratuitas com conta Globo gratuita.' },
    { name: 'TV Brasil Play', abbr: 'TVB', color: '#34d399', category: 'TV Brasileira', region: 'Brasil · PT-BR', url: 'https://tvbrasilplay.ebc.com.br/', desc: 'Acervo oficial gratuito da EBC com filmes nacionais, documentários, jornalismo, cultura e programação infantil.' },
    { name: 'Bandplay', abbr: 'BND', color: '#fb923c', category: 'TV Brasileira', region: 'Brasil · PT-BR', url: 'https://bandplay.com/', desc: 'Programas da Band, esportes, MasterChef, jornalismo, rádios do Grupo Bandeirantes e filmes gratuitos.' },
    { name: 'Libreflix', abbr: 'LIB', color: '#a78bfa', category: 'Cultura & Cinema Nacional', region: 'Brasil · PT-BR', url: 'https://libreflix.org/', desc: 'Plataforma brasileira aberta e gratuita focada em filmes independentes, documentários e produções sob licença livre.' },
    { name: 'Itaú Cultural Play', abbr: 'ICP', color: '#fbbf24', category: 'Cultura & Cinema Nacional', region: 'Brasil · PT-BR', url: 'https://www.itauculturalplay.com.br/', desc: 'Streaming 100% gratuito dedicado ao cinema brasileiro, mostras, documentários, animações e séries nacionais.' },
    { name: 'AmazôniaFLIX', abbr: 'AMZ', color: '#2dd4bf', category: 'Cultura & Cinema Nacional', region: 'Brasil · Pará / Amazônia', url: 'https://amazoniaflix.com.br/', desc: 'Cinema, documentários e produções audiovisuais da Amazônia e do Norte do Brasil em acesso gratuito.' },
    { name: 'Sesc Digital', abbr: 'SESC', color: '#38bdf8', category: 'Cultura & Cinema Nacional', region: 'Brasil · PT-BR', url: 'https://sesc.digital/', desc: 'Cinema em Casa com filmes brasileiros e internacionais premiados, shows e espetáculos gratuitos do Sesc.' },
    { name: 'Bombozila', abbr: 'BMB', color: '#f472b6', category: 'Cultura & Cinema Nacional', region: 'Brasil · América Latina', url: 'https://bombozila.com/', desc: 'Documentários latino-americanos e cinema social independente com acesso gratuito e legendas em português.' },
    { name: 'Spcine Play', abbr: 'SPC', color: '#c084fc', category: 'Cultura & Cinema Nacional', region: 'Brasil · PT-BR', url: 'https://www.spcineplay.com.br/', desc: 'Streaming público brasileiro com mostras de cinema, festivais, curtas e longas nacionais gratuitos.' },
    { name: 'NetMovies', abbr: 'NETM', color: '#f87171', category: 'Filmes & Séries', region: 'Brasil · PT-BR', url: 'https://www.netmovies.com.br/', desc: 'Mais de 2.500 filmes completos dublados e legendados gratuitos, disponíveis no site oficial e no YouTube.' },
    { name: 'CazéTV (YouTube Oficial)', abbr: 'CAZÉ', color: '#fbbf24', category: 'Esportes', region: 'Brasil · PT-BR', url: 'https://www.youtube.com/@CazeTV', desc: 'Transmissões esportivas oficiais ao vivo e gratuitas: futebol, campeonatos internacionais, olimpíadas e lutas.' },
    { name: 'Plex Free Movies & TV', abbr: 'PLEX', color: '#e5a00d', category: 'FAST Internacional', region: 'Global · PT-BR / EN', url: 'https://watch.plex.tv/pt-BR', desc: 'Milhares de filmes sob demanda e canais FAST gratuitos ao vivo (parte já integrada à sua lista M3U).' },
    { name: 'Samsung TV Plus', abbr: 'STVP', color: '#60a5fa', category: 'FAST Internacional', region: 'Brasil / Global', url: 'https://www.samsungtvplus.com/', desc: 'Serviço FAST gratuito oficial da Samsung com canais de filmes, séries, notícias, documentários e esportes.' },
    { name: 'Rakuten TV Free', abbr: 'RAK', color: '#facc15', category: 'FAST Internacional', region: 'Europa / Global', url: 'https://www.rakuten.tv/', desc: 'Canais temáticos gratuitos de cinema (Ação, Comédia, Drama, Sci-Fi, Thrillers) já integrados à categoria FAST - RAKUTEN TV.' },
    { name: 'Xumo Play', abbr: 'XUMO', color: '#22d3ee', category: 'FAST Internacional', region: 'EUA / Global', url: 'https://www.xumo.com/', desc: 'Mais de 350 canais FAST gratuitos de filmes, notícias, esportes e natureza (já integrados à sua lista M3U).' },
    { name: 'Internet Archive (Domínio Público)', abbr: 'IA', color: '#94a3b8', category: 'Domínio Público', region: 'Global · Aberto', url: 'https://archive.org/details/feature_films', desc: 'Acervo mundial de filmes clássicos, desenhos e séries em Domínio Público (fonte oficial dos seus filmes e séries .mp4).' },
  ];

  let activeFreeCategory = 'Todas';

  function renderFreeStreamingView() {
    const chipsEl = $('freeStreamingCatChips');
    const gridEl = $('freeStreamingGrid');
    if (!chipsEl || !gridEl) return;

    const cats = ['Todas', ...new Set(FREE_STREAMING_PLATFORMS.map((p) => p.category))];
    chipsEl.innerHTML = cats
      .map((c) => `<button class="chip ${activeFreeCategory === c ? 'active' : ''}" data-free-cat="${esc(c)}">${esc(c)}</button>`)
      .join('');

    const q = (($('freeStreamingSearch') && $('freeStreamingSearch').value) || '').trim().toLowerCase();
    const list = FREE_STREAMING_PLATFORMS.filter((p) => {
      if (activeFreeCategory !== 'Todas' && p.category !== activeFreeCategory) return false;
      if (q && !`${p.name} ${p.category} ${p.region} ${p.desc}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const countEl = $('countFreeStreaming');
    if (countEl) countEl.textContent = String(FREE_STREAMING_PLATFORMS.length);

    if (!list.length) {
      gridEl.innerHTML = '<div class="panel-card"><p class="desc">Nenhuma plataforma encontrada para esse filtro.</p></div>';
      return;
    }

    gridEl.innerHTML = list.map((p) => {
      let domain = p.url;
      try { domain = new URL(p.url).hostname.replace(/^www\./, ''); } catch (_) {}
      return `
        <article class="free-card">
          <div class="free-card-head">
            <div class="free-card-icon" style="background:${p.color};">${esc(p.abbr)}</div>
            <div style="min-width:0;">
              <div class="free-card-title">${esc(p.name)}</div>
              <div class="free-card-meta">
                <span class="badge badge-info">${esc(p.category)}</span>
                <span class="badge">${esc(p.region)}</span>
              </div>
            </div>
          </div>
          <p class="free-card-desc">${esc(p.desc)}</p>
          <div class="free-card-footer">
            <span class="free-card-domain">${esc(domain)}</span>
            <a class="btn btn-primary btn-sm" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Abrir Oficial ↗</a>
          </div>
        </article>
      `;
    }).join('');
  }

  // =========================================================
  // RMF PLAY v3.0 — 9 LIVE THEMES, FAVORITOS & AJUSTES
  // =========================================================
  const WEB_THEMES = [
    { id: 'midnight', name: 'Midnight', desc: 'Cinematic dark · default', bg: '#0b1020', blk: 'rgba(255,255,255,0.09)', d1: '#4b82ff', d2: '#ec4899' },
    { id: 'obsidian', name: 'Obsidian', desc: 'True black · OLED-friendly', bg: '#000000', blk: 'rgba(255,255,255,0.09)', d1: '#4b82ff', d2: '#ec4899' },
    { id: 'daylight', name: 'Daylight', desc: 'Standard light mode', bg: '#f8fafc', blk: 'rgba(148,163,184,0.22)', d1: '#4b82ff', d2: '#ec4899' },
    { id: 'premium-dark', name: 'Premium Dark', desc: 'Futuristic · indigo · cyan', bg: '#0b0e17', blk: 'rgba(139,92,246,0.18)', d1: '#8b5cf6', d2: '#ec4899' },
    { id: 'cinema-red', name: 'Cinema Red', desc: 'Cinematic red · streaming mood', bg: '#141212', blk: 'rgba(255,255,255,0.08)', d1: '#dc2626', d2: '#ffffff' },
    { id: 'crystal-glass', name: 'Crystal Glass', desc: 'Glass · clean · elegant', bg: '#f8fafc', blk: 'rgba(148,163,184,0.20)', d1: '#0ea5e9', d2: '#22c55e' },
    { id: 'cyber-neon', name: 'Cyber Neon', desc: 'Energetic neon · gamer-style', bg: '#0b1120', blk: 'rgba(255,255,255,0.09)', d1: '#14f1b2', d2: '#ec4899' },
    { id: 'luxury-gold', name: 'Luxury Gold', desc: 'Gold accents · premium feel', bg: '#14120e', blk: 'rgba(255,255,255,0.09)', d1: '#eab308', d2: '#991b1b' },
    { id: 'calm-minimal', name: 'Calm Minimal', desc: 'Soft light · easy on the eyes', bg: '#f8fafc', blk: 'rgba(148,163,184,0.18)', d1: '#2563eb', d2: '#f59e0b' }
  ];

  let webUiPrefs = {
    theme: 'midnight',
    largeText: false,
    highContrast: false,
    clock12h: false,
    epgOffsetHours: 0,
    autoNextEp: true,
    preferPtAudio: true,
    alwaysSubtitles: true,
    autoTranslateSubs: true,
    subSize: 'grande',
    showHighlights: true,
    showHomeClock: true,
    pinEnabled: false,
    pinCode: '',
    hiddenCats: {},
    quickCats: [],
    customCats: [],
  };
  let webPinUnlocked = false;
  let webAddPlMode = 'm3u';
  let webClockTimer = null;

  try {
    const savedUi = JSON.parse(localStorage.getItem('rmfplay_web_prefs') || '{}');
    if (savedUi && typeof savedUi === 'object') {
      webUiPrefs = { ...webUiPrefs, ...savedUi };
    }
  } catch (_) {}
  if (!webUiPrefs.hiddenCats || typeof webUiPrefs.hiddenCats !== 'object' || Array.isArray(webUiPrefs.hiddenCats)) webUiPrefs.hiddenCats = {};
  if (!Array.isArray(webUiPrefs.quickCats)) webUiPrefs.quickCats = [];
  if (!Array.isArray(webUiPrefs.customCats)) webUiPrefs.customCats = [];
  webUiPrefs.epgOffsetHours = parseInt(webUiPrefs.epgOffsetHours, 10) || 0;
  webUiPrefs.pinCode = String(webUiPrefs.pinCode || '');
  if (webUiPrefs.autoTranslateSubs === undefined) webUiPrefs.autoTranslateSubs = true;
  if (!webUiPrefs.subSize) webUiPrefs.subSize = 'grande';

  function saveWebUiPrefs() {
    try { localStorage.setItem('rmfplay_web_prefs', JSON.stringify(webUiPrefs)); } catch (_) {}
  }

  function applyWebThemeAndA11y() {
    WEB_THEMES.forEach((t) => document.body.classList.remove(`theme-${t.id}`));
    document.body.classList.add(`theme-${webUiPrefs.theme || 'midnight'}`);
    document.body.classList.toggle('large-text', !!webUiPrefs.largeText);
    document.body.classList.toggle('high-contrast', !!webUiPrefs.highContrast);
    document.body.classList.remove('sub-size-normal', 'sub-size-grande', 'sub-size-extra');
    const sz = webUiPrefs.subSize || 'grande';
    document.body.classList.add(`sub-size-${sz === 'normal' || sz === 'extra' ? sz : 'grande'}`);
  }

  // === Playlists Manager (M3U / Conta Xtream Codes — igual à Smart TV) ===
  const DEFAULT_WEB_PLAYLIST = {
    id: 'rmf-default',
    name: 'RMF PLAY · Lista Oficial',
    m3u: RAW_M3U_URL,
    epg: '',
    type: 'official',
  };
  let webPlaylists = [{ ...DEFAULT_WEB_PLAYLIST }];
  let webActivePlaylistId = 'rmf-default';

  function loadWebPlaylists() {
    try {
      const saved = JSON.parse(localStorage.getItem('rmfplay_web_playlists') || '[]');
      if (Array.isArray(saved) && saved.length) {
        const hasDefault = saved.some((p) => p && p.id === 'rmf-default');
        webPlaylists = hasDefault ? saved.filter((p) => p && p.id && p.m3u) : [{ ...DEFAULT_WEB_PLAYLIST }, ...saved.filter((p) => p && p.id && p.m3u)];
      } else {
        webPlaylists = [{ ...DEFAULT_WEB_PLAYLIST }];
      }
      const act = localStorage.getItem('rmfplay_web_active_pl') || 'rmf-default';
      webActivePlaylistId = webPlaylists.some((p) => p.id === act) ? act : 'rmf-default';
    } catch (_) {
      webPlaylists = [{ ...DEFAULT_WEB_PLAYLIST }];
      webActivePlaylistId = 'rmf-default';
    }
  }
  loadWebPlaylists();

  function saveWebPlaylists() {
    safeStorageSet('rmfplay_web_playlists', JSON.stringify(webPlaylists));
    safeStorageSet('rmfplay_web_active_pl', webActivePlaylistId);
    if ($('countPlaylists')) $('countPlaylists').textContent = String(webPlaylists.length);
  }

  function updateWebClock() {
    const el = $('webTopClock');
    if (!el) return;
    if (webUiPrefs.showHomeClock === false) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
    const timeStr = now.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !!webUiPrefs.clock12h,
      timeZone: 'America/Sao_Paulo',
    });
    el.textContent = `${dateStr} · ${timeStr}`;
  }

  function renderPlaylistsView() {
    const listEl = $('webPlaylistsList');
    if ($('playlistsCountTop')) $('playlistsCountTop').textContent = `${webPlaylists.length} ${webPlaylists.length === 1 ? 'lista' : 'listas'}`;
    if ($('countPlaylists')) $('countPlaylists').textContent = String(webPlaylists.length);
    if ($('webTabPlM3u')) $('webTabPlM3u').classList.toggle('active', webAddPlMode === 'm3u');
    if ($('webTabPlXc')) $('webTabPlXc').classList.toggle('active', webAddPlMode === 'xc');
    if ($('webPanelPlM3u')) $('webPanelPlM3u').style.display = webAddPlMode === 'm3u' ? '' : 'none';
    if ($('webPanelPlXc')) $('webPanelPlXc').style.display = webAddPlMode === 'xc' ? '' : 'none';
    if (!listEl) return;

    listEl.innerHTML = webPlaylists.map((pl) => {
      const isAct = pl.id === webActivePlaylistId;
      const isDef = pl.type === 'official' || pl.id === 'rmf-default';
      const typeLabel = isDef ? 'OFICIAL' : (pl.type === 'xc' ? 'XTREAM XC' : 'M3U');
      const safePreview = pl.type === 'xc' ? `${pl.host || pl.m3u.split('?')[0]}` : pl.m3u;
      return `
        <div class="web-pl-card ${isAct ? 'active-pl' : ''}">
          <div class="web-pl-meta">
            <strong>
              ${esc(pl.name)}
              <span class="badge ${isAct ? 'badge-ok' : 'badge-info'}">${esc(typeLabel)}</span>
              ${isAct ? '<span class="badge badge-ok">ATIVA</span>' : ''}
            </strong>
            <span>${esc(safePreview)}</span>
          </div>
          <div class="web-pl-actions">
            <button type="button" class="btn ${isAct ? 'btn-secondary' : 'btn-primary'} btn-sm" data-web-pl-act="${esc(pl.id)}">${isAct ? '↻ Recarregar' : '✓ Ativar'}</button>
            ${isDef ? '' : `<button type="button" class="btn btn-danger btn-sm" data-web-pl-del="${esc(pl.id)}">Excluir</button>`}
          </div>
        </div>
      `;
    }).join('');
  }

  async function activateWebPlaylist(plId, silentOnFail = false) {
    const pl = webPlaylists.find((p) => p.id === plId);
    if (!pl) return false;
    try {
      let txt = '';
      if (pl.type === 'official' || pl.id === 'rmf-default') {
        txt = await fetchRepoText('lista.m3u');
      } else {
        if (location.protocol === 'https:' && /^http:\/\//i.test(pl.m3u || '')) {
          throw new Error('Navegadores HTTPS bloqueiam playlists http:// (conteúdo misto). Use uma URL https:// ou ative na Smart TV Samsung.');
        }
        const res = await fetch(pl.m3u, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        txt = await res.text();
      }
      const parsed = parseM3U(txt);
      if (!parsed.channels || !parsed.channels.length) {
        throw new Error('Nenhum canal válido encontrado nesta playlist.');
      }
      state.header = parsed.header;
      state.channels = parsed.channels;
      state.activeMainCategory = '';
      state.activeBrandCategory = '';
      state.activeSubGroup = '';
      state.page = 1;
      webActivePlaylistId = pl.id;
      saveWebPlaylists();
      populateCategoryNavs();
      populateSubGroupSelect();
      updateStats();
      renderPlaylistsView();
      if (state.activeView === 'home') renderHomeView();
      else if (state.activeView === 'channels') renderChannels();
      if (!silentOnFail) toast(`Lista "${pl.name}" carregada (${parsed.channels.length.toLocaleString('pt-BR')} canais).`);
      return true;
    } catch (err) {
      if (!silentOnFail) {
        toast(`Falha ao carregar "${pl.name}": ${err.message}`, 'err');
      }
      return false;
    }
  }

  function renderFavoritesView() {
    const body = $('favoritesPageBody');
    if (!body) return;
    const chRows = [];
    const vodCards = [];
    for (const key of state.favorites) {
      const ci = key.indexOf(':');
      const kind = ci >= 0 ? key.slice(0, ci) : key;
      const id = ci >= 0 ? key.slice(ci + 1) : '';
      if (kind === 'ch') {
        const ch = state.channels.find((x) => x.id === id);
        if (ch) {
          chRows.push(`
            <article class="ott-ch-row">
              <div class="ott-ch-logo" data-play-ch="${esc(ch.id)}">
                ${ch.logo ? `<img src="${esc(ch.logo)}" alt="${esc(ch.name)}" loading="lazy" onerror="this.remove()" />` : `<span class="logo-fallback">${esc(ch.name.slice(0, 2).toUpperCase())}</span>`}
              </div>
              <div class="ott-ch-mid" data-play-ch="${esc(ch.id)}">
                <div class="ott-ch-top"><span class="ott-ch-name">${esc(ch.name)}</span><span class="ott-ch-live"><span class="ott-red-dot"></span>AO VIVO</span></div>
                <div class="ott-ch-sub">${esc(ch.group)}</div>
              </div>
              <button class="ott-heart-btn fav" data-toggle-fav="ch:${esc(ch.id)}" title="Remover favorito">${renderHeartSvg(true)}</button>
            </article>
          `);
        }
      } else if (kind === 'movie') {
        const m = findMovieById(id);
        if (m) vodCards.push(renderPosterCard(m, 'movie'));
      } else if (kind === 'series') {
        const s = findSeriesById(id);
        if (s) vodCards.push(renderPosterCard(s, 'series'));
      }
    }
    const total = chRows.length + vodCards.length;
    if ($('favoritesCountTop')) $('favoritesCountTop').textContent = `${total} favoritos`;
    if ($('countFavs')) $('countFavs').textContent = total;
    if (!total) {
      body.innerHTML = '<div class="empty-state">Nenhum favorito salvo ainda. Toque no coração ♡ em qualquer canal, filme ou série para salvar aqui.</div>';
      return;
    }
    body.innerHTML =
      (chRows.length ? `<div class="ott-ch-list" style="margin-bottom:22px;">${chRows.join('')}</div>` : '') +
      (vodCards.length ? `<div class="poster-grid">${vodCards.join('')}</div>` : '');
  }

  function renderSettingsView() {
    const grid = $('webThemeGrid');
    if (grid) {
      grid.innerHTML = WEB_THEMES.map((t) => {
        const act = (webUiPrefs.theme || 'midnight') === t.id;
        return `
          <button class="ott-t-card ${act ? 'active' : ''}" data-web-theme="${t.id}">
            <div class="ott-t-prev" style="background:${t.bg};">
              <div class="ott-t-dots">
                <span class="ott-t-dot" style="background:${t.d1};"></span>
                <span class="ott-t-dot" style="background:${t.d2};"></span>
              </div>
              <div class="ott-t-blks">
                <span class="ott-t-b1" style="background:${t.blk};"></span>
                <span class="ott-t-b2" style="background:${t.blk};"></span>
              </div>
            </div>
            <div class="ott-t-nm"><span>${esc(t.name)}</span>${act ? '<span class="ott-chk">✓</span>' : ''}</div>
            <div class="ott-t-desc">${esc(t.desc)}</div>
          </button>
        `;
      }).join('');
    }
    if ($('webTogLargeText')) $('webTogLargeText').classList.toggle('on', !!webUiPrefs.largeText);
    if ($('webTogHighContrast')) $('webTogHighContrast').classList.toggle('on', !!webUiPrefs.highContrast);
    if ($('webTogTvMode')) $('webTogTvMode').classList.toggle('on', document.body.classList.contains('tv-mode'));
    if ($('webTogClock12')) $('webTogClock12').classList.toggle('on', !!webUiPrefs.clock12h);
    if ($('webTogHomeClock')) $('webTogHomeClock').classList.toggle('on', webUiPrefs.showHomeClock !== false);
    if ($('webTogHighlights')) $('webTogHighlights').classList.toggle('on', webUiPrefs.showHighlights !== false);
    if ($('webTogAutoNextEp')) $('webTogAutoNextEp').classList.toggle('on', webUiPrefs.autoNextEp !== false);
    if ($('webTogPreferPtAudio')) $('webTogPreferPtAudio').classList.toggle('on', webUiPrefs.preferPtAudio !== false);
    if ($('webTogAlwaysSubs')) $('webTogAlwaysSubs').classList.toggle('on', webUiPrefs.alwaysSubtitles !== false);
    if ($('webTogAutoTranslateSubs')) $('webTogAutoTranslateSubs').classList.toggle('on', webUiPrefs.autoTranslateSubs !== false);
    if (typeof updateWebTransBtnChrome === 'function') updateWebTransBtnChrome();
    if ($('webSubSizeSelect')) $('webSubSizeSelect').value = webUiPrefs.subSize || 'grande';
    if ($('webTogPinEnabled')) $('webTogPinEnabled').classList.toggle('on', !!webUiPrefs.pinEnabled);
    if ($('webEpgOffsetLbl')) {
      const off = parseInt(webUiPrefs.epgOffsetHours, 10) || 0;
      $('webEpgOffsetLbl').textContent = `${off >= 0 ? '+' : ''}${off}h`;
    }
    if ($('countPlaylists')) $('countPlaylists').textContent = String(webPlaylists.length);

    // Categories management (Quick pinned, Hidden, Custom)
    const grpCounts = new Map();
    for (const ch of state.channels) {
      if (ch.group) grpCounts.set(ch.group, (grpCounts.get(ch.group) || 0) + 1);
    }
    const sortedGroups = [...grpCounts.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g);

    const quickListEl = $('webQuickCatsList');
    if (quickListEl) {
      const allForPin = [...new Set([...(webUiPrefs.quickCats || []), ...sortedGroups.slice(0, 60)])];
      quickListEl.innerHTML = allForPin.length
        ? allForPin.map((g) => {
          const isPin = (webUiPrefs.quickCats || []).includes(g);
          return `<button type="button" class="web-cat-pill ${isPin ? 'active' : ''}" data-web-pin-cat="${esc(g)}">${isPin ? '📌 ' : ''}${esc(g)}</button>`;
        }).join('')
        : '<span style="font-size:12px;color:var(--text-secondary);">Nenhuma categoria carregada.</span>';
    }

    const manageListEl = $('webManageCatsList');
    if (manageListEl) {
      const allForHide = [...new Set([...Object.keys(webUiPrefs.hiddenCats || {}), ...sortedGroups.slice(0, 80)])];
      manageListEl.innerHTML = allForHide.length
        ? allForHide.map((g) => {
          const isHid = !!(webUiPrefs.hiddenCats && webUiPrefs.hiddenCats[g]);
          return `<button type="button" class="web-cat-pill ${isHid ? 'hidden-cat' : ''}" data-web-hide-cat="${esc(g)}">${isHid ? '🚫 ' : ''}${esc(g)}</button>`;
        }).join('')
        : '<span style="font-size:12px;color:var(--text-secondary);">Nenhuma categoria carregada.</span>';
    }

    const customListEl = $('webCustomCatsList');
    if (customListEl) {
      const cList = webUiPrefs.customCats || [];
      customListEl.innerHTML = cList.length
        ? cList.map((g) => `
          <div class="issue-item">
            <div><strong>${esc(g)}</strong></div>
            <button type="button" class="btn btn-danger btn-sm" data-web-del-custom-cat="${esc(g)}">Remover</button>
          </div>
        `).join('')
        : '<div style="font-size:12px;color:var(--text-secondary);">Nenhuma categoria personalizada criada ainda.</div>';
    }
  }

  // =========================================================
  // VIEW SWITCHING & EVENTS
  // =========================================================
  function switchView(view) {
    if (view === 'settings' && webUiPrefs.pinEnabled && webUiPrefs.pinCode && !webPinUnlocked) {
      const modal = $('webPinModal');
      if (modal) {
        modal.classList.add('open');
        const inp = $('webPinPromptInput');
        if (inp) {
          inp.value = '';
          setTimeout(() => inp.focus(), 50);
        }
        return;
      }
    }
    state.activeView = view;
    document.querySelectorAll('.view-panel').forEach((p) => p.classList.remove('active'));
    const target = $(`view-${view}`);
    if (target) target.classList.add('active');
    document.querySelectorAll('.sidebar .nav-btn[data-view]').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === view);
    });
    document.querySelectorAll('.mobile-bottom-nav .mobile-nav-btn[data-view]').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === view);
    });
    $('sidebar').classList.remove('open');
    $('sidebarOverlay').classList.remove('open');
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (view !== 'epg') stopEpgClock();
    if (view === 'home') renderHomeView();
    else if (view === 'channels') renderChannels();
    else if (view === 'movies') renderMoviesView();
    else if (view === 'series') renderSeriesView();
    else if (view === 'playlists') renderPlaylistsView();
    else if (view === 'favorites') renderFavoritesView();
    else if (view === 'settings') renderSettingsView();
    else if (view === 'epg') {
      ensureEPGLoaded();
      startEpgClock();
      renderEpgView(true);
    } else if (view === 'free-streaming') renderFreeStreamingView();
    else if (view === 'audit') renderAuditView();
    else if (view === 'history' && !historyLoaded) {
      historyLoaded = true;
      loadHistoryAndBackups();
    }
  }

  function downloadFile(filename, text, mime = 'audio/x-mpegurl') {
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function bindEvents() {
    // Mobile sidebar
    $('mobileMenuBtn').addEventListener('click', () => {
      $('sidebar').classList.toggle('open');
      $('sidebarOverlay').classList.toggle('open');
    });
    $('sidebarOverlay').addEventListener('click', () => {
      $('sidebar').classList.remove('open');
      $('sidebarOverlay').classList.remove('open');
    });

    if ($('webTogLargeText')) {
      $('webTogLargeText').addEventListener('click', () => {
        webUiPrefs.largeText = !webUiPrefs.largeText;
        saveWebUiPrefs();
        applyWebThemeAndA11y();
        renderSettingsView();
      });
    }
    if ($('webTogHighContrast')) {
      $('webTogHighContrast').addEventListener('click', () => {
        webUiPrefs.highContrast = !webUiPrefs.highContrast;
        saveWebUiPrefs();
        applyWebThemeAndA11y();
        renderSettingsView();
      });
    }
    if ($('webTogTvMode')) {
      $('webTogTvMode').addEventListener('click', () => {
        $('tvModeToggleBtn').click();
        renderSettingsView();
      });
    }
    if ($('webTogClock12')) {
      $('webTogClock12').addEventListener('click', () => {
        webUiPrefs.clock12h = !webUiPrefs.clock12h;
        saveWebUiPrefs();
        updateWebClock();
        renderSettingsView();
      });
    }
    if ($('webTogHomeClock')) {
      $('webTogHomeClock').addEventListener('click', () => {
        webUiPrefs.showHomeClock = webUiPrefs.showHomeClock === false;
        saveWebUiPrefs();
        updateWebClock();
        renderSettingsView();
      });
    }
    if ($('webTogHighlights')) {
      $('webTogHighlights').addEventListener('click', () => {
        webUiPrefs.showHighlights = webUiPrefs.showHighlights === false;
        saveWebUiPrefs();
        renderSettingsView();
        toast(webUiPrefs.showHighlights ? 'Continuar assistindo exibido no Início.' : 'Continuar assistindo ocultado.');
      });
    }
    if ($('webTogAutoNextEp')) {
      $('webTogAutoNextEp').addEventListener('click', () => {
        webUiPrefs.autoNextEp = webUiPrefs.autoNextEp === false;
        saveWebUiPrefs();
        renderSettingsView();
        toast(webUiPrefs.autoNextEp ? 'Avanço automático de episódio ativado.' : 'Avanço automático desativado.');
      });
    }
    if ($('webTogPreferPtAudio')) {
      $('webTogPreferPtAudio').addEventListener('click', () => {
        webUiPrefs.preferPtAudio = webUiPrefs.preferPtAudio === false;
        saveWebUiPrefs();
        renderSettingsView();
        toast(webUiPrefs.preferPtAudio ? 'Prioridade para áudio em Português ativada!' : 'Áudio padrão do stream.');
      });
    }
    if ($('webTogAlwaysSubs')) {
      $('webTogAlwaysSubs').addEventListener('click', () => {
        webUiPrefs.alwaysSubtitles = webUiPrefs.alwaysSubtitles === false;
        saveWebUiPrefs();
        renderSettingsView();
        toast(webUiPrefs.alwaysSubtitles ? 'Legendas sempre ativas (Acessibilidade / Surdos).' : 'Legendas automáticas desativadas.');
      });
    }
    if ($('webTogAutoTranslateSubs')) {
      $('webTogAutoTranslateSubs').addEventListener('click', () => {
        webUiPrefs.autoTranslateSubs = webUiPrefs.autoTranslateSubs === false;
        saveWebUiPrefs();
        renderSettingsView();
        updateWebTransBtnChrome();
        toast(webUiPrefs.autoTranslateSubs ? 'Tradução automática de legendas para PT-BR ativada!' : 'Tradução automática de legendas desativada.');
      });
    }
    if ($('webSubSizeSelect')) {
      $('webSubSizeSelect').addEventListener('change', (e) => {
        webUiPrefs.subSize = e.target.value || 'grande';
        saveWebUiPrefs();
        applyWebThemeAndA11y();
        toast(`Tamanho das legendas: ${webUiPrefs.subSize === 'extra' ? 'Extra Grande' : (webUiPrefs.subSize === 'normal' ? 'Normal' : 'Grande')}`);
      });
    }
    if ($('webEpgMinusBtn')) {
      $('webEpgMinusBtn').addEventListener('click', () => {
        webUiPrefs.epgOffsetHours = Math.max(-12, (parseInt(webUiPrefs.epgOffsetHours, 10) || 0) - 1);
        saveWebUiPrefs();
        renderSettingsView();
        toast(`Fuso do EPG: ${webUiPrefs.epgOffsetHours >= 0 ? '+' : ''}${webUiPrefs.epgOffsetHours}h`);
      });
    }
    if ($('webEpgPlusBtn')) {
      $('webEpgPlusBtn').addEventListener('click', () => {
        webUiPrefs.epgOffsetHours = Math.min(14, (parseInt(webUiPrefs.epgOffsetHours, 10) || 0) + 1);
        saveWebUiPrefs();
        renderSettingsView();
        toast(`Fuso do EPG: ${webUiPrefs.epgOffsetHours >= 0 ? '+' : ''}${webUiPrefs.epgOffsetHours}h`);
      });
    }
    if ($('webCreateCustomCatBtn')) {
      $('webCreateCustomCatBtn').addEventListener('click', () => {
        const inp = $('webNewCustomCatInput');
        const name = (inp ? inp.value : '').trim();
        if (!name) return toast('Digite o nome da nova categoria.', 'warn');
        if (!Array.isArray(webUiPrefs.customCats)) webUiPrefs.customCats = [];
        if (webUiPrefs.customCats.some((c) => c.toLowerCase() === name.toLowerCase())) {
          return toast('Essa categoria já existe.', 'warn');
        }
        webUiPrefs.customCats.push(name);
        saveWebUiPrefs();
        if (inp) inp.value = '';
        renderSettingsView();
        toast(`Categoria "${name}" criada e fixada!`);
      });
    }
    if ($('webTogPinEnabled')) {
      $('webTogPinEnabled').addEventListener('click', () => {
        if (!webUiPrefs.pinEnabled && !webUiPrefs.pinCode) {
          toast('Defina e salve um PIN de 4 dígitos antes de ativar.', 'warn');
          if ($('webPin1')) $('webPin1').focus();
          return;
        }
        webUiPrefs.pinEnabled = !webUiPrefs.pinEnabled;
        if (webUiPrefs.pinEnabled) webPinUnlocked = true;
        saveWebUiPrefs();
        renderSettingsView();
        toast(webUiPrefs.pinEnabled ? 'Bloqueio por PIN ativado.' : 'Bloqueio por PIN desativado.');
      });
    }
    if ($('webSavePinBtn')) {
      $('webSavePinBtn').addEventListener('click', () => {
        const p1 = (($('webPin1') && $('webPin1').value) || '').trim();
        const p2 = (($('webPin2') && $('webPin2').value) || '').trim();
        if (!/^\d{4}$/.test(p1)) return toast('O PIN deve ter exatamente 4 dígitos numéricos.', 'err');
        if (p1 !== p2) return toast('Os dois PINs digitados não coincidem.', 'err');
        webUiPrefs.pinCode = p1;
        webUiPrefs.pinEnabled = true;
        webPinUnlocked = true;
        saveWebUiPrefs();
        if ($('webPin1')) $('webPin1').value = '';
        if ($('webPin2')) $('webPin2').value = '';
        renderSettingsView();
        toast('PIN salvo e bloqueio dos Ajustes ativado!');
      });
    }
    const submitPinPrompt = () => {
      const val = (($('webPinPromptInput') && $('webPinPromptInput').value) || '').trim();
      if (val === webUiPrefs.pinCode) {
        webPinUnlocked = true;
        if ($('webPinModal')) $('webPinModal').classList.remove('open');
        switchView('settings');
      } else {
        toast('PIN incorreto.', 'err');
        if ($('webPinPromptInput')) {
          $('webPinPromptInput').value = '';
          $('webPinPromptInput').focus();
        }
      }
    };
    if ($('webPinConfirmBtn')) $('webPinConfirmBtn').addEventListener('click', submitPinPrompt);
    if ($('webPinPromptInput')) {
      $('webPinPromptInput').addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') submitPinPrompt();
      });
    }
    if ($('webPinCancelBtn')) {
      $('webPinCancelBtn').addEventListener('click', () => {
        if ($('webPinModal')) $('webPinModal').classList.remove('open');
      });
    }
    // Playlists M3U / XC tabs and save
    if ($('webTabPlM3u')) {
      $('webTabPlM3u').addEventListener('click', () => {
        webAddPlMode = 'm3u';
        renderPlaylistsView();
      });
    }
    if ($('webTabPlXc')) {
      $('webTabPlXc').addEventListener('click', () => {
        webAddPlMode = 'xc';
        renderPlaylistsView();
      });
    }
    if ($('webSavePlaylistBtn')) {
      $('webSavePlaylistBtn').addEventListener('click', async () => {
        let newPl = null;
        if (webAddPlMode === 'm3u') {
          const name = (($('webPlName') && $('webPlName').value) || '').trim();
          const url = (($('webPlM3uUrl') && $('webPlM3uUrl').value) || '').trim();
          const epg = (($('webPlEpgUrl') && $('webPlEpgUrl').value) || '').trim();
          if (!name || !/^https?:\/\//i.test(url)) {
            return toast('Informe um nome e uma URL M3U/M3U8 válida (http:// ou https://).', 'err');
          }
          newPl = { id: `pl-${Date.now()}`, name, m3u: url, epg, type: 'm3u' };
          if ($('webPlName')) $('webPlName').value = '';
          if ($('webPlM3uUrl')) $('webPlM3uUrl').value = '';
          if ($('webPlEpgUrl')) $('webPlEpgUrl').value = '';
        } else {
          const name = (($('webPlXcName') && $('webPlXcName').value) || '').trim();
          let host = (($('webPlXcHost') && $('webPlXcHost').value) || '').trim().replace(/\/+$/, '');
          const user = (($('webPlXcUser') && $('webPlXcUser').value) || '').trim();
          const pass = (($('webPlXcPass') && $('webPlXcPass').value) || '').trim();
          if (!name || !/^https?:\/\//i.test(host) || !user || !pass) {
            return toast('Preencha nome, servidor (http/https), usuário e senha XC.', 'err');
          }
          const m3u = `${host}/get.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}&type=m3u_plus&output=ts`;
          const epg = `${host}/xmltv.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}`;
          newPl = { id: `xc-${Date.now()}`, name, host, m3u, epg, type: 'xc' };
          if ($('webPlXcName')) $('webPlXcName').value = '';
          if ($('webPlXcHost')) $('webPlXcHost').value = '';
          if ($('webPlXcUser')) $('webPlXcUser').value = '';
          if ($('webPlXcPass')) $('webPlXcPass').value = '';
        }
        webPlaylists.push(newPl);
        saveWebPlaylists();
        renderPlaylistsView();
        toast(`Lista "${newPl.name}" salva! Clique em "Ativar" ou aguarde o carregamento...`);
        await activateWebPlaylist(newPl.id);
      });
    }
    if ($('webClrFavsBtn')) {
      $('webClrFavsBtn').addEventListener('click', () => {
        state.favorites.clear();
        saveLocalPrefs();
        if ($('countFavs')) $('countFavs').textContent = '0';
        toast('Favoritos limpos deste navegador.');
      });
    }
    if ($('webClrProgBtn')) {
      $('webClrProgBtn').addEventListener('click', () => {
        state.progress = {};
        saveLocalPrefs();
        toast('Histórico (Continuar assistindo) limpo.');
      });
    }
    if ($('webRestoreDefaultsBtn')) {
      $('webRestoreDefaultsBtn').addEventListener('click', async () => {
        const keepTheme = webUiPrefs.theme || 'midnight';
        webUiPrefs = {
          theme: keepTheme,
          largeText: false,
          highContrast: false,
          clock12h: false,
          epgOffsetHours: 0,
          autoNextEp: true,
          preferPtAudio: true,
          alwaysSubtitles: true,
          autoTranslateSubs: true,
          subSize: 'grande',
          showHighlights: true,
          showHomeClock: true,
          pinEnabled: false,
          pinCode: '',
          hiddenCats: {},
          quickCats: [],
          customCats: [],
        };
        webPinUnlocked = false;
        saveWebUiPrefs();
        applyWebThemeAndA11y();
        updateWebClock();
        if (window.RMFNuvio && window.RMFNuvio.resetDefaults) {
          window.RMFNuvio.resetDefaults();
        }
        webActivePlaylistId = 'rmf-default';
        saveWebPlaylists();
        await activateWebPlaylist('rmf-default', true);
        renderSettingsView();
        toast('Padrões restaurados (seu tema foi mantido)!');
      });
    }
    if ($('webClearLocalBtn')) {
      $('webClearLocalBtn').addEventListener('click', async () => {
        const keepTheme = webUiPrefs.theme || 'midnight';
        state.favorites.clear();
        state.progress = {};
        saveLocalPrefs();
        webPlaylists = [{ ...DEFAULT_WEB_PLAYLIST }];
        webActivePlaylistId = 'rmf-default';
        saveWebPlaylists();
        webUiPrefs = {
          theme: keepTheme,
          largeText: false,
          highContrast: false,
          clock12h: false,
          epgOffsetHours: 0,
          autoNextEp: true,
          preferPtAudio: true,
          alwaysSubtitles: true,
          autoTranslateSubs: true,
          subSize: 'grande',
          showHighlights: true,
          showHomeClock: true,
          pinEnabled: false,
          pinCode: '',
          hiddenCats: {},
          quickCats: [],
          customCats: [],
        };
        webPinUnlocked = false;
        saveWebUiPrefs();
        applyWebThemeAndA11y();
        updateWebClock();
        if ($('countFavs')) $('countFavs').textContent = '0';
        await activateWebPlaylist('rmf-default', true);
        renderSettingsView();
        toast('Todos os dados locais (favoritos, histórico, listas extras e ajustes) foram limpos.');
      });
    }

    // Global click delegation
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('button, [data-open-detail], [data-play-ch], [data-play-url], [data-nuvio-play-movie], [data-nuvio-ep-play], [data-play-yt], [data-scroll-rail], [data-nuvio-more-rail], [data-web-pl-act], [data-web-pl-del], [data-web-pin-cat], [data-web-hide-cat], [data-web-del-custom-cat], [data-quick-cat]');
      if (!btn) return;

      // Playlists actions
      if (btn.dataset.webPlAct) {
        await activateWebPlaylist(btn.dataset.webPlAct);
        return;
      }
      if (btn.dataset.webPlDel) {
        const delId = btn.dataset.webPlDel;
        webPlaylists = webPlaylists.filter((p) => p.id !== delId || p.type === 'official' || p.id === 'rmf-default');
        const wasActive = webActivePlaylistId === delId;
        if (wasActive) webActivePlaylistId = 'rmf-default';
        saveWebPlaylists();
        renderPlaylistsView();
        if (wasActive) await activateWebPlaylist('rmf-default', true);
        toast('Lista removida.', 'warn');
        return;
      }

      // Quick category pill inside Channels
      if (btn.dataset.quickCat !== undefined) {
        state.activeMainCategory = '';
        state.activeBrandCategory = '';
        state.activeSubGroup = btn.dataset.quickCat;
        state.page = 1;
        if ($('subGroupSelect')) $('subGroupSelect').value = state.activeSubGroup;
        renderChannels();
        return;
      }

      // Settings: pin / hide / delete custom categories
      if (btn.dataset.webPinCat) {
        const g = btn.dataset.webPinCat;
        if (!Array.isArray(webUiPrefs.quickCats)) webUiPrefs.quickCats = [];
        const idx = webUiPrefs.quickCats.indexOf(g);
        if (idx >= 0) webUiPrefs.quickCats.splice(idx, 1);
        else webUiPrefs.quickCats.push(g);
        saveWebUiPrefs();
        renderSettingsView();
        return;
      }
      if (btn.dataset.webHideCat) {
        const g = btn.dataset.webHideCat;
        if (!webUiPrefs.hiddenCats || typeof webUiPrefs.hiddenCats !== 'object') webUiPrefs.hiddenCats = {};
        if (webUiPrefs.hiddenCats[g]) delete webUiPrefs.hiddenCats[g];
        else webUiPrefs.hiddenCats[g] = true;
        saveWebUiPrefs();
        renderSettingsView();
        return;
      }
      if (btn.dataset.webDelCustomCat) {
        const g = btn.dataset.webDelCustomCat;
        webUiPrefs.customCats = (webUiPrefs.customCats || []).filter((c) => c !== g);
        saveWebUiPrefs();
        renderSettingsView();
        toast(`Categoria "${g}" removida.`, 'warn');
        return;
      }

      // RMF PLAY 9-theme live switcher
      if (btn.dataset.webTheme) {
        webUiPrefs.theme = btn.dataset.webTheme;
        saveWebUiPrefs();
        applyWebThemeAndA11y();
        renderSettingsView();
        toast(`Tema alterado: ${btn.dataset.webTheme}`);
        return;
      }

      // Jump directly to a subgroup from Home "Categorias" blue cards
      if (btn.dataset.jumpSubgroup) {
        state.activeMainCategory = '';
        state.activeBrandCategory = '';
        state.activeSubGroup = btn.dataset.jumpSubgroup;
        state.page = 1;
        if ($('subGroupSelect')) $('subGroupSelect').value = state.activeSubGroup;
        switchView('channels');
        return;
      }

      // Favorite toggle (stop propagation so card doesn't open detail)
      if (btn.dataset.toggleFav) {
        e.stopPropagation();
        const k = btn.dataset.toggleFav;
        if (state.favorites.has(k)) {
          state.favorites.delete(k);
          toast('Removido dos favoritos', 'warn');
        } else {
          state.favorites.add(k);
          toast('Adicionado aos favoritos!');
        }
        saveLocalPrefs();
        if ($('countFavs')) $('countFavs').textContent = state.favorites.size;
        if (btn.id === 'playerFavBtn') btn.textContent = state.favorites.has(k) ? '♥ Favorito' : '♡ Favoritar';
        if (state.activeView === 'home') renderHomeView();
        else if (state.activeView === 'channels') renderChannels();
        else if (state.activeView === 'movies') renderMoviesView();
        else if (state.activeView === 'series') renderSeriesView();
        else if (state.activeView === 'favorites') renderFavoritesView();
        else if (state.activeView === 'detail') renderDetailPage();
        return;
      }

      // Sidebar main view buttons
      if (btn.dataset.view) {
        state.activeMainCategory = '';
        state.activeBrandCategory = '';
        populateCategoryNavs();
        switchView(btn.dataset.view);
        return;
      }

      if (btn.dataset.gotoView) {
        switchView(btn.dataset.gotoView);
        return;
      }

      if (btn.dataset.gotoGenre) {
        state.activeMovieGenre = btn.dataset.gotoGenre;
        switchView('movies');
        return;
      }

      if (btn.dataset.freeCat) {
        activeFreeCategory = btn.dataset.freeCat;
        renderFreeStreamingView();
        return;
      }

      // Main category click
      if (btn.dataset.mainCat) {
        state.activeMainCategory = state.activeMainCategory === btn.dataset.mainCat ? '' : btn.dataset.mainCat;
        state.activeBrandCategory = '';
        state.page = 1;
        populateCategoryNavs();
        switchView('channels');
        return;
      }

      // Brand organizational category click
      if (btn.dataset.brandCat !== undefined) {
        state.activeBrandCategory = (!btn.dataset.brandCat || state.activeBrandCategory === btn.dataset.brandCat) ? '' : btn.dataset.brandCat;
        state.activeMainCategory = '';
        state.page = 1;
        populateCategoryNavs();
        switchView('channels');
        return;
      }

      // Series genre chip, Nuvio load-more, trailer embed, and direct play
      if (btn.dataset.sgenre !== undefined) {
        state.activeSeriesGenre = btn.dataset.sgenre;
        renderSeriesView();
        return;
      }
      if (btn.dataset.scrollRail) {
        const section = btn.closest('.carousel-section');
        const track = section ? section.querySelector('.carousel-track') : null;
        if (track) {
          const dir = parseInt(btn.dataset.scrollRail, 10) || 1;
          track.scrollBy({ left: dir * Math.max(280, Math.round(track.clientWidth * 0.75)), behavior: 'smooth' });
        }
        return;
      }
      if (btn.dataset.nuvioMoreRail && window.RMFNuvio) {
        const sep = btn.dataset.nuvioMoreRail.indexOf('|');
        const kind = sep >= 0 ? btn.dataset.nuvioMoreRail.slice(0, sep) : btn.dataset.nuvioMoreRail;
        const railKey = sep >= 0 ? btn.dataset.nuvioMoreRail.slice(sep + 1) : '';
        btn.disabled = true;
        const lblSpan = btn.querySelector('span');
        if (lblSpan) lblSpan.textContent = 'Carregando...';
        else btn.textContent = 'Carregando...';
        window.RMFNuvio.loadMore(kind, railKey).then((added) => {
          toast(added > 0 ? `+${added} novos títulos carregados!` : 'Sem novos títulos nesta página.');
        });
        return;
      }
      if (btn.dataset.nuvioMore && window.RMFNuvio) {
        const kind = btn.dataset.nuvioMore;
        btn.disabled = true;
        btn.textContent = 'Carregando...';
        window.RMFNuvio.loadMore(kind).then((added) => {
          toast(added > 0 ? `+${added} novos títulos carregados!` : 'Sem novos títulos nesta página.');
        });
        return;
      }
      if (btn.dataset.playYt) {
        openPlayer({
          title: btn.dataset.ytTitle || 'Trailer',
          subtitle: 'Trailer Oficial · RMF PLAY',
          youtubeId: btn.dataset.playYt,
          kind: 'trailer',
        });
        return;
      }
      if (btn.dataset.nuvioPlayMovie) {
        const m = findMovieById(btn.dataset.nuvioPlayMovie);
        if (!m || !window.RMFNuvio) return;
        toast('Buscando filme...', 'ok');
        const streams = await window.RMFNuvio.fetchStreams('movie', m.nuvioId, []);
        if (streams && streams.length > 0) {
          const box = $('webNuvioStreamsBox');
          if (box && state.currentDetail && state.currentDetail.id === m.id) {
            if (streams.length > 1) {
              box.innerHTML = renderWebNuvioStreamsHtml(streams, m.title, m.poster, 'movie', m.id, 'movie', m.nuvioId);
              box.style.display = 'flex';
            } else {
              box.innerHTML = '';
              box.style.display = 'none';
            }
          }
          if (streams[0].youtubeId) {
            openPlayer({
              title: m.title,
              subtitle: streams[0].addonName || 'Biblioteca Nuvio & Stremio',
              youtubeId: streams[0].youtubeId,
              poster: m.poster || '',
              kind: 'trailer',
              id: m.id,
            });
          } else {
            openPlayer({
              title: m.title,
              subtitle: streams[0].addonName || 'Biblioteca Nuvio & Stremio',
              url: streams[0].url,
              poster: m.poster || '',
              kind: 'movie',
              id: m.id,
              nuvioKind: 'movie',
              nuvioStreamId: m.nuvioId,
              embeddedSubs: streams[0].embeddedSubs || [],
              fallbackStreams: streams.filter((x) => x && !x.youtubeId && x.url),
              fallbackIdx: 0,
            });
          }
        } else {
          const hadTorrent = window.RMFNuvio.lastHadTorrentWithoutServer && window.RMFNuvio.lastHadTorrentWithoutServer();
          toast(hadTorrent
            ? 'Addon retornou torrent/infoHash. Configure o Servidor Stremio (ex: http://192.168.1.19:11470) em Ajustes → Integrações.'
            : 'Nenhuma fonte de vídeo conectada. Adicione seu servidor (manifest.json) ou conta Stremio em Ajustes → Integrações para assistir aqui dentro.', 'warn');
        }
        return;
      }
      if (btn.dataset.nuvioEpPlay) {
        const s = state.currentDetail && findSeriesById(state.currentDetail.id);
        if (!s || !window.RMFNuvio) return;
        const epLabel = btn.dataset.epLabel || s.name;
        const epSea = parseInt(btn.dataset.epSea, 10) || 0;
        const epNum = parseInt(btn.dataset.epNum, 10) || 0;
        const epStreamId = btn.dataset.nuvioEpPlay;
        const reqId = s.id;
        toast('Buscando episódio...', 'ok');
        const streams = await window.RMFNuvio.fetchStreams('series', epStreamId, []);
        const box = $('webNuvioStreamsBox');
        if (streams && streams.length > 0) {
          if (state.currentDetail && state.currentDetail.id === reqId && box) {
            if (streams.length > 1) {
              box.innerHTML = renderWebNuvioStreamsHtml(streams, epLabel, s.poster, 'episode', s.id, 'series', epStreamId, epSea, epNum);
              box.style.display = 'flex';
            } else {
              box.innerHTML = '';
              box.style.display = 'none';
            }
          }
          if (streams[0].youtubeId) {
            openPlayer({
              title: epLabel,
              subtitle: streams[0].addonName || s.name,
              youtubeId: streams[0].youtubeId,
              poster: s.poster || '',
              kind: 'trailer',
              id: s.id,
            });
          } else {
            openPlayer({
              title: epLabel,
              subtitle: streams[0].addonName || s.name,
              url: streams[0].url,
              poster: s.poster || '',
              kind: 'episode',
              id: s.id,
              seasonNum: epSea,
              epNum,
              nuvioKind: 'series',
              nuvioStreamId: epStreamId,
              embeddedSubs: streams[0].embeddedSubs || [],
              fallbackStreams: streams.filter((x) => x && !x.youtubeId && x.url),
              fallbackIdx: 0,
            });
          }
        } else {
          if (box) {
            box.innerHTML = '';
            box.style.display = 'none';
          }
          const hadTorrent = window.RMFNuvio.lastHadTorrentWithoutServer && window.RMFNuvio.lastHadTorrentWithoutServer();
          toast(hadTorrent
            ? 'Addon retornou torrent/infoHash. Configure o Servidor Stremio (ex: http://192.168.1.19:11470) em Ajustes → Integrações.'
            : 'Nenhuma fonte de vídeo conectada. Adicione seu servidor (manifest.json) ou conta Stremio em Ajustes → Integrações para assistir aqui dentro.', 'warn');
        }
        return;
      }

      // Movie genre chip
      if (btn.dataset.mgenre !== undefined) {
        state.activeMovieGenre = btn.dataset.mgenre;
        renderMoviesView();
        return;
      }

      // Quick filter chips
      if (btn.dataset.filter) {
        const f = btn.dataset.filter;
        if (state.activeFilters.has(f)) state.activeFilters.delete(f);
        else state.activeFilters.add(f);
        btn.classList.toggle('active', state.activeFilters.has(f));
        state.page = 1;
        renderChannels();
        return;
      }

      // Open Detail Page (movie or series)
      if (btn.dataset.openDetail) {
        openDetailPage(btn.dataset.openDetail, btn.dataset.id);
        return;
      }

      // Select Season tab on Series detail page
      if (btn.dataset.selectSeason) {
        state.currentDetail.seasonNum = parseInt(btn.dataset.selectSeason, 10);
        renderDetailPage();
        return;
      }

      // Play channel by ID
      if (btn.dataset.playCh) {
        const ch = state.channels.find((c) => c.id === btn.dataset.playCh);
        if (ch) openPlayer({ title: ch.name, subtitle: ch.group, url: ch.url, poster: ch.logo, isRadio: ch.isRadio, tvgId: ch.tvgId, kind: 'ch', id: ch.id, fallbackStreams: buildLiveFallbackStreams(ch), fallbackIdx: 0 });
        return;
      }

      // Play direct VOD URL
      if (btn.dataset.playUrl) {
        openPlayer({
          title: btn.dataset.playTitle || 'Reprodução',
          url: btn.dataset.playUrl,
          poster: btn.dataset.playPoster || '',
          kind: btn.dataset.playKind || 'movie',
          id: btn.dataset.playId || '',
          nuvioKind: btn.dataset.nuvioKind || '',
          nuvioStreamId: btn.dataset.nuvioSid || '',
          seasonNum: parseInt(btn.dataset.playSea, 10) || 0,
          epNum: parseInt(btn.dataset.playEp, 10) || 0,
        });
        return;
      }

      // Edit / Fill Pending / Toggle Active / Delete Channel
      if (btn.dataset.fillPending) {
        const p = (state.pendingChannels || []).find((x) => x.id === btn.dataset.fillPending);
        if (p) {
          openContentModal('channel', { name: p.name, url: p.url || '', group: p.category, tvgId: p.tvg_id || '', logo: p.logo || '', isRadio: false, active: true });
          state.editingContext.mode = 'add';
          $('contentModalTitle').textContent = `Completar Cadastro Pendente · ${p.name}`;
        }
        return;
      }
      if (btn.dataset.editCh) {
        const ch = state.channels.find((c) => c.id === btn.dataset.editCh);
        if (ch) openContentModal('channel', ch);
        return;
      }
      if (btn.dataset.toggleChActive) {
        const ch = state.channels.find((c) => c.id === btn.dataset.toggleChActive);
        if (ch) {
          ch.active = ch.active === false;
          markDirty('edited');
          updateStats();
          renderChannels();
          toast(ch.active ? `Canal "${ch.name}" ativado.` : `Canal "${ch.name}" desativado.`, 'warn');
        }
        return;
      }
      if (btn.dataset.delCh) {
        const ch = state.channels.find((c) => c.id === btn.dataset.delCh);
        if (ch && confirm(`Excluir o canal "${ch.name}"? (Só será publicado no GitHub após confirmar publicação com backup)`)) {
          state.channels = state.channels.filter((c) => c.id !== ch.id);
          markDirty('deleted');
          populateCategoryNavs();
          updateStats();
          renderChannels();
          toast(`Canal "${ch.name}" removido da sessão.`, 'warn');
        }
        return;
      }

      // Edit / Toggle / Delete Movie
      if (btn.dataset.editMovie) {
        const m = state.catalog.movies.find((x) => x.id === btn.dataset.editMovie);
        if (m) openContentModal('movie', m);
        return;
      }
      if (btn.dataset.toggleMovieActive) {
        const m = state.catalog.movies.find((x) => x.id === btn.dataset.toggleMovieActive);
        if (m) {
          m.active = m.active === false;
          syncVodItemToChannels({ name: m.title, url: m.url, logo: m.poster, group: m.source_group || 'FILMES VOD - CLASSICOS', mainCategory: 'FILMES', active: m.active });
          markDirty('edited');
          renderDetailPage();
          toast(m.active ? 'Filme ativado.' : 'Filme desativado.', 'warn');
        }
        return;
      }
      if (btn.dataset.delMovie) {
        const m = state.catalog.movies.find((x) => x.id === btn.dataset.delMovie);
        if (m && confirm(`Excluir o filme "${m.title}"?`)) {
          state.catalog.movies = state.catalog.movies.filter((x) => x.id !== m.id);
          state.channels = state.channels.filter((c) => c.url !== m.url);
          markDirty('deleted');
          updateStats();
          switchView('movies');
          toast(`Filme "${m.title}" removido.`, 'warn');
        }
        return;
      }

      // Edit / Toggle / Delete Series & Seasons & Episodes
      if (btn.dataset.editSeries) {
        const s = state.catalog.series.find((x) => x.id === btn.dataset.editSeries);
        if (s) openContentModal('series', s);
        return;
      }
      if (btn.dataset.toggleSeriesActive) {
        const s = state.catalog.series.find((x) => x.id === btn.dataset.toggleSeriesActive);
        if (s) {
          s.active = s.active === false;
          markDirty('edited');
          renderDetailPage();
          toast(s.active ? 'Série ativada.' : 'Série desativada.', 'warn');
        }
        return;
      }
      if (btn.dataset.delSeries) {
        const s = state.catalog.series.find((x) => x.id === btn.dataset.delSeries);
        if (s && confirm(`Excluir a série "${s.name}" e todos os seus episódios?`)) {
          const epUrls = new Set(s.seasons.flatMap((se) => se.episodes.map((ep) => ep.url)));
          state.catalog.series = state.catalog.series.filter((x) => x.id !== s.id);
          state.channels = state.channels.filter((c) => !epUrls.has(c.url));
          markDirty('deleted');
          updateStats();
          switchView('series');
          toast(`Série "${s.name}" removida.`, 'warn');
        }
        return;
      }
      if (btn.dataset.addSeasonFor) {
        const s = state.catalog.series.find((x) => x.id === btn.dataset.addSeasonFor);
        const nextSeason = s ? Math.max(0, ...s.seasons.map((se) => se.number)) + 1 : 1;
        openContentModal('season', { seriesId: btn.dataset.addSeasonFor, nextSeason });
        state.editingContext.mode = 'add';
        return;
      }
      if (btn.dataset.addEpisodeFor) {
        const s = state.catalog.series.find((x) => x.id === btn.dataset.addEpisodeFor);
        const sNum = parseInt(btn.dataset.season || '1', 10);
        const sea = s && s.seasons && s.seasons.find((se) => se.number === sNum);
        const nextEp = sea ? Math.max(0, ...sea.episodes.map((e) => e.number)) + 1 : 1;
        openContentModal('episode', { seriesId: btn.dataset.addEpisodeFor, seasonNum: sNum, ep: { number: nextEp } });
        state.editingContext.mode = 'add';
        return;
      }
      if (btn.dataset.editEp) {
        const [sid, sNumStr, eNumStr] = btn.dataset.editEp.split('|');
        const s = state.catalog.series.find((x) => x.id === sid);
        const sea = s && s.seasons && s.seasons.find((se) => se.number === parseInt(sNumStr, 10));
        const ep = sea && sea.episodes && sea.episodes.find((e) => e.number === parseInt(eNumStr, 10));
        if (ep) openContentModal('episode', { seriesId: sid, seasonNum: sea.number, ep });
        return;
      }
      if (btn.dataset.delEp) {
        const [sid, sNumStr, eNumStr] = btn.dataset.delEp.split('|');
        const s = state.catalog.series.find((x) => x.id === sid);
        const sea = s && s.seasons && s.seasons.find((se) => se.number === parseInt(sNumStr, 10));
        const ep = sea && sea.episodes && sea.episodes.find((e) => e.number === parseInt(eNumStr, 10));
        if (ep && confirm(`Excluir Episódio ${ep.number} (${ep.title})?`)) {
          sea.episodes = sea.episodes.filter((e) => e.number !== ep.number);
          state.channels = state.channels.filter((c) => c.url !== ep.url);
          markDirty('deleted');
          renderDetailPage();
          toast('Episódio removido.', 'warn');
        }
        return;
      }

      // Modal Type Picker pill
      if (btn.dataset.ctype) {
        state.editingContext = { ctype: btn.dataset.ctype, mode: 'add' };
        $('contentTypePicker').querySelectorAll('.type-pill').forEach((p) => p.classList.toggle('active', p === btn));
        renderContentForm(btn.dataset.ctype, null);
        return;
      }

      // Close modal
      if (btn.dataset.close) {
        const id = btn.dataset.close;
        if (id === 'playerModal') stopPlayer();
        $(id).classList.remove('open');
        return;
      }

      // Copy URL
      if (btn.dataset.copy) {
        navigator.clipboard.writeText(btn.dataset.copy).then(() => toast('Link copiado!'));
        return;
      }

      // Restore backup or commit into editor
      if (btn.dataset.restoreUrl) {
        const label = btn.dataset.restoreLabel;
        if (!confirm(`Carregar "${label}" no painel para pré-visualização/restauração? (Você ainda precisará clicar em "Publicar no GitHub" para gravar.)`)) return;
        try {
          const txt = await fetch(btn.dataset.restoreUrl).then((r) => r.text());
          const parsed = parseM3U(txt);
          state.header = parsed.header;
          state.channels = parsed.channels;
          markDirty('edited');
          populateCategoryNavs();
          populateSubGroupSelect();
          updateStats();
          switchView('channels');
          toast(`Versão "${label}" carregada (${parsed.channels.length} canais). Clique em "Publicar no GitHub" para efetivar.`, 'warn');
        } catch (err) {
          toast(`Falha ao carregar backup: ${err.message}`, 'err');
        }
      }
    });

    // Search input (debounced smart search across current view)
    let searchTimer = null;
    let nuvioSearchTimer = null;
    $('searchInput').addEventListener('input', (e) => {
      clearTimeout(searchTimer);
      clearTimeout(nuvioSearchTimer);
      searchTimer = setTimeout(() => {
        state.searchQuery = e.target.value;
        state.page = 1;
        if (state.activeView === 'home' && state.searchQuery.trim()) {
          switchView('channels');
        } else if (state.activeView === 'channels') renderChannels();
        else if (state.activeView === 'movies') {
          renderMoviesView();
          if (window.RMFNuvio) {
            const q = state.searchQuery.trim();
            if (q.length < 3) window.RMFNuvio.searchRemote('movie', '');
            else nuvioSearchTimer = setTimeout(() => window.RMFNuvio.searchRemote('movie', q), 350);
          }
        } else if (state.activeView === 'series') {
          renderSeriesView();
          if (window.RMFNuvio) {
            const q = state.searchQuery.trim();
            if (q.length < 3) window.RMFNuvio.searchRemote('series', '');
            else nuvioSearchTimer = setTimeout(() => window.RMFNuvio.searchRemote('series', q), 350);
          }
        }
      }, 180);
    });

    $('subGroupSelect').addEventListener('change', (e) => {
      state.activeSubGroup = e.target.value;
      state.page = 1;
      renderChannels();
    });

    $('epgSearchInput').addEventListener('input', () => {
      state.epgLimit = 60;
      renderEpgView(false);
    });
    if ($('epgCategoryPills')) {
      $('epgCategoryPills').addEventListener('click', (e) => {
        const pill = e.target.closest('[data-epg-cat]');
        if (!pill) return;
        state.epgCategory = pill.dataset.epgCat || 'ALL';
        state.epgLimit = 60;
        renderEpgView(true);
      });
    }
    if ($('epgPrevHourBtn')) {
      $('epgPrevHourBtn').addEventListener('click', () => {
        state.epgWindowOffsetHours = (state.epgWindowOffsetHours || 0) - 1;
        renderEpgView(false);
      });
    }
    if ($('epgNowBtn')) {
      $('epgNowBtn').addEventListener('click', () => {
        state.epgWindowOffsetHours = 0;
        renderEpgView(true);
      });
    }
    if ($('epgNextHourBtn')) {
      $('epgNextHourBtn').addEventListener('click', () => {
        state.epgWindowOffsetHours = (state.epgWindowOffsetHours || 0) + 1;
        renderEpgView(false);
      });
    }
    if ($('epgOnlyWithScheduleBtn')) {
      $('epgOnlyWithScheduleBtn').addEventListener('click', () => {
        state.epgOnlyWithSchedule = !state.epgOnlyWithSchedule;
        state.epgLimit = 60;
        renderEpgView(false);
      });
    }
    if ($('freeStreamingSearch')) $('freeStreamingSearch').addEventListener('input', () => renderFreeStreamingView());
    $('prevPageBtn').addEventListener('click', () => { if (state.page > 1) { state.page--; renderChannels(); scrollTo(0, 0); } });
    $('nextPageBtn').addEventListener('click', () => { state.page++; renderChannels(); scrollTo(0, 0); });
    $('toggleViewBtn').addEventListener('click', () => {
      state.viewMode = state.viewMode === 'grid' ? 'list' : 'grid';
      $('toggleViewBtn').textContent = state.viewMode === 'grid' ? 'Modo Lista' : 'Modo Grade';
      renderChannels();
    });
    $('reloadDataBtn').addEventListener('click', () => loadAllData().then(() => toast('Dados recarregados do GitHub!')));
    $('detailBackBtn').addEventListener('click', () => switchView(state.previousCatalogView || 'home'));

    // Quick add buttons
    if ($('newContentBtn')) $('newContentBtn').addEventListener('click', () => openContentModal('channel'));
    if ($('addMovieQuickBtn')) $('addMovieQuickBtn').addEventListener('click', () => openContentModal('movie'));
    if ($('addSeriesQuickBtn')) $('addSeriesQuickBtn').addEventListener('click', () => openContentModal('series'));
    if ($('addEpisodeQuickBtn')) $('addEpisodeQuickBtn').addEventListener('click', () => openContentModal('episode'));
    $('saveContentBtn').addEventListener('click', handleSaveContent);

    // Preview before saving inside content modal
    $('previewContentBtn').addEventListener('click', () => {
      const ctype = state.editingContext && state.editingContext.ctype;
      let url = '', title = 'Pré-visualização', poster = '', isRadio = false;
      if (ctype === 'channel') {
        url = ($('cfUrl') && $('cfUrl').value.trim()) || '';
        title = ($('cfName') && $('cfName').value.trim()) || 'Canal';
        poster = ($('cfLogo') && $('cfLogo').value.trim()) || '';
        isRadio = Boolean($('cfRadio') && $('cfRadio').value === 'true');
      } else if (ctype === 'movie') {
        url = ($('mfUrl') && $('mfUrl').value.trim()) || '';
        title = ($('mfTitle') && $('mfTitle').value.trim()) || 'Filme';
        poster = ($('mfPoster') && $('mfPoster').value.trim()) || '';
      } else if (ctype === 'episode') {
        url = ($('epUrl') && $('epUrl').value.trim()) || '';
        title = ($('epTitle') && $('epTitle').value.trim()) || 'Episódio';
      }
      if (!url.startsWith('http')) return toast('Informe uma URL válida antes de testar.', 'err');
      openPlayer({ title: `Teste · ${title}`, url, poster, isRadio });
    });

    // Player advanced controls
    $('volumeRange').addEventListener('input', (e) => {
      const v = parseFloat(e.target.value);
      $('videoEl').volume = v;
      $('audioEl').volume = v;
    });
    $('audioTrackSelect').addEventListener('change', (e) => {
      const idx = parseInt(e.target.value, 10);
      if (idx < 0) return;
      if (state.hlsInstance && state.hlsInstance.audioTracks && state.hlsInstance.audioTracks.length) {
        state.hlsInstance.audioTrack = idx;
      } else {
        const v = $('videoEl');
        if (v && v.audioTracks && v.audioTracks.length) {
          for (let i = 0; i < v.audioTracks.length; i++) v.audioTracks[i].enabled = (i === idx);
        }
      }
    });
    if ($('playerPtAudioBtn')) {
      $('playerPtAudioBtn').addEventListener('click', () => {
        const hls = state.hlsInstance;
        const v = $('videoEl');
        const list = (hls && hls.audioTracks && hls.audioTracks.length)
          ? hls.audioTracks.map((t, i) => ({ idx: i, lang: `${t.lang || ''} ${t.name || ''}`, label: webFriendlyLang(t.lang || t.name, `Faixa ${i + 1}`), kind: 'hls' }))
          : (v && v.audioTracks && v.audioTracks.length
            ? Array.from(v.audioTracks).map((t, i) => ({ idx: i, lang: `${t.language || ''} ${t.label || ''}`, label: webFriendlyLang(t.language || t.label, `Faixa ${i + 1}`), kind: 'native' }))
            : []);
        if (list.length === 0) {
          toast('Este vídeo possui apenas uma faixa de áudio (única). Se tiver legenda, ela será traduzida para PT-BR automaticamente!', 'warn');
          return;
        }
        let best = -1;
        let bestScore = 0;
        for (let i = 0; i < list.length; i++) {
          const sc = webLangScorePt(list[i].lang);
          if (sc > bestScore) { bestScore = sc; best = i; }
        }
        if (best >= 0) {
          const target = list[best];
          if (target.kind === 'hls' && hls) hls.audioTrack = target.idx;
          else if (v && v.audioTracks) {
            for (let i = 0; i < v.audioTracks.length; i++) v.audioTracks[i].enabled = (i === target.idx);
          }
          if ($('audioTrackSelect')) $('audioTrackSelect').value = String(target.idx);
          toast(`Áudio em Português: ${target.label}`);
        } else if (list.length === 1) {
          toast(`Este canal só transmite áudio em ${list[0].label} (sem faixa PT no sinal). Use o grupo 🇧🇷 Só Português ou ative 🌐 Trad. PT na legenda.`, 'warn');
        } else {
          const curVal = parseInt(($('audioTrackSelect') && $('audioTrackSelect').value) || '0', 10);
          const next = (curVal + 1) % list.length;
          if (list[next].kind === 'hls' && hls) hls.audioTrack = next;
          else if (v && v.audioTracks) {
            for (let i = 0; i < v.audioTracks.length; i++) v.audioTracks[i].enabled = (i === next);
          }
          if ($('audioTrackSelect')) $('audioTrackSelect').value = String(next);
          toast(`Faixa alterada: ${list[next].label} (nenhuma em PT encontrada).`, 'warn');
        }
      });
    }
    $('subtitleTrackSelect').addEventListener('change', (e) => {
      const val = String(e.target.value || '-1');
      if (val === '-1') {
        disableAllWebSubtitles();
        return;
      }
      if (val.startsWith('ext:')) {
        applyWebExternalSub(parseInt(val.slice(4), 10));
      } else if (val.startsWith('hls:')) {
        clearWebExternalTrack();
        detachWebTrackTranslationListener();
        state.webActiveExtSubIdx = -1;
        state.webActiveExtSubRaw = '';
        state.webTranslatedCues = [];
        state.webLastRawCueKey = '';
        renderWebSubOverlay('');
        if ($('playerSubSyncBtn')) $('playerSubSyncBtn').style.display = 'none';
        const idx = parseInt(val.slice(4), 10);
        if (state.hlsInstance) {
          state.hlsInstance.subtitleTrack = idx;
          const trObj = (state.hlsInstance.subtitleTracks || [])[idx];
          const trLang = trObj ? `${trObj.lang || ''} ${trObj.name || ''}` : '';
          state.webActiveSubLang = trLang;
          attachWebTrackTranslationListener(trLang);
        }
        if ($('playerCcToggleBtn')) $('playerCcToggleBtn').classList.add('btn-cc-on');
      } else if (val.startsWith('native:')) {
        clearWebExternalTrack();
        detachWebTrackTranslationListener();
        state.webActiveExtSubIdx = -1;
        state.webActiveExtSubRaw = '';
        state.webTranslatedCues = [];
        state.webLastRawCueKey = '';
        renderWebSubOverlay('');
        if ($('playerSubSyncBtn')) $('playerSubSyncBtn').style.display = 'none';
        const idx = parseInt(val.slice(7), 10);
        const v = $('videoEl');
        if (v && v.textTracks) {
          for (let i = 0; i < v.textTracks.length; i++) v.textTracks[i].mode = (i === idx) ? 'showing' : 'disabled';
          const tt = v.textTracks[idx];
          const trLang = tt ? `${tt.language || ''} ${tt.label || ''}` : '';
          state.webActiveSubLang = trLang;
          attachWebTrackTranslationListener(trLang);
        }
        if ($('playerCcToggleBtn')) $('playerCcToggleBtn').classList.add('btn-cc-on');
      }
    });
    if ($('playerCcToggleBtn')) {
      $('playerCcToggleBtn').addEventListener('click', () => {
        const isOn = $('playerCcToggleBtn').classList.contains('btn-cc-on');
        if (isOn) {
          disableAllWebSubtitles();
          toast('Legendas desativadas.');
          return;
        }
        if (state.webExtSubs && state.webExtSubs.length > 0) {
          applyWebExternalSub(0);
          return;
        }
        if (state.hlsInstance && state.hlsInstance.subtitleTracks && state.hlsInstance.subtitleTracks.length) {
          const subs = state.hlsInstance.subtitleTracks;
          let best = 0;
          let bestSc = 0;
          for (let i = 0; i < subs.length; i++) {
            const sc = webLangScorePt(`${subs[i].lang || ''} ${subs[i].name || ''}`);
            if (sc > bestSc) { bestSc = sc; best = i; }
          }
          const trLang = `${subs[best].lang || ''} ${subs[best].name || ''}`;
          state.hlsInstance.subtitleTrack = best;
          state.webActiveSubLang = trLang;
          attachWebTrackTranslationListener(trLang);
          if ($('subtitleTrackSelect')) $('subtitleTrackSelect').value = `hls:${best}`;
          $('playerCcToggleBtn').classList.add('btn-cc-on');
          const tradSuffix = shouldWebTranslateSub(trLang) ? ' → traduzindo para PT-BR' : '';
          toast(`Legenda ativada: ${webFriendlyLang(trLang, `CC ${best + 1}`)}${tradSuffix}`);
          return;
        }
        const v = $('videoEl');
        const natTracks = v && v.textTracks ? Array.from(v.textTracks) : [];
        if (natTracks.length > 0) {
          const trLang = `${natTracks[0].language || ''} ${natTracks[0].label || ''}`;
          natTracks[0].mode = 'showing';
          state.webActiveSubLang = trLang;
          attachWebTrackTranslationListener(trLang);
          if ($('subtitleTrackSelect')) $('subtitleTrackSelect').value = 'native:0';
          $('playerCcToggleBtn').classList.add('btn-cc-on');
          const tradSuffix = shouldWebTranslateSub(trLang) ? ' → traduzindo para PT-BR' : '';
          toast(`Legenda embutida ativada${tradSuffix}.`);
          return;
        }
        toast('Nenhuma legenda disponível neste stream ainda.', 'warn');
      });
    }
    if ($('playerTransSubBtn')) {
      $('playerTransSubBtn').addEventListener('click', () => {
        webUiPrefs.autoTranslateSubs = webUiPrefs.autoTranslateSubs === false;
        saveWebUiPrefs();
        updateWebTransBtnChrome();
        state.webLastRawCueKey = '';
        renderWebSubOverlay('');
        if (state.webActiveExtSubIdx >= 0 && state.webActiveExtSubRaw) {
          applyWebExternalSub(state.webActiveExtSubIdx, true);
        } else if (state.webActiveSubLang) {
          attachWebTrackTranslationListener(state.webActiveSubLang);
        }
        toast(`Tradução automática PT-BR: ${webUiPrefs.autoTranslateSubs ? 'Ativada' : 'Desativada'}`);
      });
    }
    if ($('playerSubSyncBtn')) {
      $('playerSubSyncBtn').addEventListener('click', () => {
        if (state.webActiveExtSubIdx < 0 || !state.webActiveExtSubRaw) return;
        const offsets = [0, 0.5, 1.0, 1.5, -0.5, -1.0, -1.5];
        const curIdx = offsets.indexOf(state.webSubOffsetSec || 0);
        state.webSubOffsetSec = offsets[(curIdx + 1) % offsets.length];
        state.webLastRawCueKey = '';
        applyWebExternalSub(state.webActiveExtSubIdx, true);
        toast(`Sincronia da legenda: ${state.webSubOffsetSec >= 0 ? '+' : ''}${state.webSubOffsetSec.toFixed(1)}s`);
      });
    }
    const copyTextSafe = (text, okMsg) => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => toast(okMsg)).catch(() => fallbackCopy(text, okMsg));
      } else {
        fallbackCopy(text, okMsg);
      }
    };
    const fallbackCopy = (text, okMsg) => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        toast(okMsg);
      } catch (_) {
        toast('Não foi possível copiar automaticamente neste navegador.', 'warn');
      }
    };

    const toggleFullscreen = () => {
      const v = $('videoEl');
      const stage = $('playerStage') || v;
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
      if (fsEl) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
        if (exit) exit.call(document);
        return;
      }
      if (v && v.webkitEnterFullscreen && /iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        v.webkitEnterFullscreen();
      } else if (stage.requestFullscreen) {
        stage.requestFullscreen().catch(() => { if (v.requestFullscreen) v.requestFullscreen(); });
      } else if (stage.webkitRequestFullscreen) {
        stage.webkitRequestFullscreen();
      } else if (v.webkitEnterFullscreen) {
        v.webkitEnterFullscreen();
      } else if (stage.mozRequestFullScreen) {
        stage.mozRequestFullScreen();
      } else if (stage.msRequestFullscreen) {
        stage.msRequestFullscreen();
      }
    };

    const zapChannel = (delta) => stepMedia(delta);

    // Sync Media Session playbackState when user pauses/resumes on screen or via Bluetooth
    ['videoEl', 'audioEl'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('play', () => {
        if ('mediaSession' in navigator) {
          try { navigator.mediaSession.playbackState = 'playing'; } catch (_) {}
        }
      });
      el.addEventListener('pause', () => {
        if ('mediaSession' in navigator && state.currentPlaying) {
          try { navigator.mediaSession.playbackState = 'paused'; } catch (_) {}
        }
      });
    });

    $('fullscreenBtn').addEventListener('click', toggleFullscreen);
    if ($('playerPrevChBtn')) $('playerPrevChBtn').addEventListener('click', () => stepMedia(-1));
    if ($('playerNextChBtn')) $('playerNextChBtn').addEventListener('click', () => stepMedia(1));

    // v3.18.0: Web VOD sidebar & sort controls
    if ($('webMovieSort')) {
      $('webMovieSort').addEventListener('change', (e) => {
        state.activeMovieSort = e.target.value || 'year';
        renderMoviesView();
      });
    }
    if ($('webSeriesSort')) {
      $('webSeriesSort').addEventListener('change', (e) => {
        state.activeSeriesSort = e.target.value || 'year';
        renderSeriesView();
      });
    }
    document.addEventListener('click', (e) => {
      const mBtn = e.target.closest('[data-wmcat]');
      if (mBtn) {
        state.activeMovieCat = mBtn.getAttribute('data-wmcat') || 'ALL';
        renderMoviesView();
        return;
      }
      const sBtn = e.target.closest('[data-wscat]');
      if (sBtn) {
        state.activeSeriesCat = sBtn.getAttribute('data-wscat') || 'ALL';
        renderSeriesView();
      }
    });

    // v3.18.0: Web player quick action buttons + live resolution badge
    const updateWebVideoRes = () => {
      const v = $('videoEl');
      const b = $('playerResBadge');
      if (v && b && v.videoWidth > 0 && v.videoHeight > 0) {
        b.textContent = `${v.videoWidth}x${v.videoHeight}`;
      }
    };
    const webVid = $('videoEl');
    if (webVid) {
      webVid.addEventListener('loadedmetadata', updateWebVideoRes);
      webVid.addEventListener('resize', updateWebVideoRes);
      webVid.addEventListener('playing', updateWebVideoRes);
    }
    if ($('playerGoEpgBtn')) {
      $('playerGoEpgBtn').addEventListener('click', () => {
        stopPlayer();
        $('playerModal').classList.remove('open');
        switchView('epg');
      });
    }
    if ($('playerGoMoviesBtn')) {
      $('playerGoMoviesBtn').addEventListener('click', () => {
        stopPlayer();
        $('playerModal').classList.remove('open');
        switchView('movies');
      });
    }
    if ($('playerGoSeriesBtn')) {
      $('playerGoSeriesBtn').addEventListener('click', () => {
        stopPlayer();
        $('playerModal').classList.remove('open');
        switchView('series');
      });
    }
    if ($('playerRefreshBtn')) {
      $('playerRefreshBtn').addEventListener('click', () => {
        if (!state.currentPlaying) return;
        const cp = { ...state.currentPlaying };
        toast('Atualizando sinal...', 'ok');
        openPlayer(cp);
      });
    }
    if ($('playerAspectBtn')) {
      $('playerAspectBtn').addEventListener('click', () => {
        state.webAspectMode = ((state.webAspectMode || 0) + 1) % 3;
        const modes = ['contain', 'cover', 'fill'];
        const labels = ['Original', 'Preencher', 'Esticar'];
        const v = $('videoEl');
        if (v) v.style.objectFit = modes[state.webAspectMode];
        $('playerAspectBtn').textContent = `⛶ ${labels[state.webAspectMode]}`;
        toast(`Ajuste de tela: ${labels[state.webAspectMode]}`, 'ok');
      });
    }
    $('copyPlayerUrlBtn').addEventListener('click', () => {
      copyTextSafe($('playerUrlCode').textContent, 'URL copiada!');
    });
    $('copyRawBtn').addEventListener('click', () => {
      copyTextSafe(RAW_M3U_URL, 'URL RAW principal copiada!');
    });

    // Mobile bottom navigation bar
    document.querySelectorAll('.mobile-bottom-nav .mobile-nav-btn[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.view === 'channels') {
          state.selectedCategory = 'ALL';
          state.selectedBrand = '';
        }
        switchView(btn.dataset.view);
      });
    });
    if ($('mobNavMenuBtn')) {
      $('mobNavMenuBtn').addEventListener('click', () => {
        $('sidebar').classList.toggle('open');
        $('sidebarOverlay').classList.toggle('open');
      });
    }

    // Smart TV Mode (auto-detection for any Smart TV brand + manual toggle)
    const TV_UA_RE = /Tizen|Web0S|webOS|SMART-TV|SmartTV|BRAVIA|VIDAA|NetCast|Android TV|AFT[A-Z]|FireTV|Silk|Roku|Viera|HbbTV|Opera TV|CrKey|Xbox|PlayStation/i;
    const applyTvMode = (enabled, silent = false) => {
      document.body.classList.toggle('tv-mode', enabled);
      const btn = $('tvModeToggleBtn');
      const lbl = $('tvModeLabel');
      if (btn) btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      if (lbl) lbl.textContent = enabled ? 'Modo TV ✓' : 'Modo TV';
      if (!silent) {
        toast(enabled ? 'Modo Smart TV ativado (controle remoto e letras grandes).' : 'Modo padrão (PC / Celular) ativado.');
      }
    };
    const savedTvPref = safeStorageGet('rmf_iptv_tv_mode', null);
    const autoTv = TV_UA_RE.test(navigator.userAgent || '');
    applyTvMode(savedTvPref === '1' || (savedTvPref === null && autoTv), true);
    if ($('tvModeToggleBtn')) {
      $('tvModeToggleBtn').addEventListener('click', () => {
        const next = !document.body.classList.contains('tv-mode');
        safeStorageSet('rmf_iptv_tv_mode', next ? '1' : '0');
        applyTvMode(next, false);
      });
    }

    // Universal Spatial Navigation (D-Pad Controle Remoto Smart TV + Teclado PC)
    const FOCUSABLE_SEL = 'button:not([disabled]):not([style*="display:none"]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]';
    const makeCardsFocusable = () => {
      document.querySelectorAll('.channel-card, .poster-card, .free-card, .episode-row').forEach((el) => {
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      });
    };
    makeCardsFocusable();
    const cardObserver = new MutationObserver(() => makeCardsFocusable());
    cardObserver.observe(document.body, { childList: true, subtree: true });

    const getVisibleFocusables = () => {
      const openModal = document.querySelector('.modal-backdrop.open');
      const root = openModal || document;
      return Array.from(root.querySelectorAll(FOCUSABLE_SEL)).filter((el) => {
        if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
    };

    const moveSpatialFocus = (dir) => {
      const candidates = getVisibleFocusables();
      if (!candidates.length) return;
      const cur = document.activeElement;
      if (!cur || !candidates.includes(cur)) {
        candidates[0].focus();
        candidates[0].scrollIntoView({ block: 'nearest', inline: 'nearest' });
        return;
      }
      const cr = cur.getBoundingClientRect();
      const cx = cr.left + cr.width / 2;
      const cy = cr.top + cr.height / 2;
      let best = null;
      let bestScore = Infinity;
      for (const el of candidates) {
        if (el === cur) continue;
        const r = el.getBoundingClientRect();
        const ex = r.left + r.width / 2;
        const ey = r.top + r.height / 2;
        const dx = ex - cx;
        const dy = ey - cy;
        let primary = 0, secondary = 0;
        if (dir === 'right') { if (dx <= 6) continue; primary = dx; secondary = Math.abs(dy); }
        else if (dir === 'left') { if (dx >= -6) continue; primary = -dx; secondary = Math.abs(dy); }
        else if (dir === 'down') { if (dy <= 6) continue; primary = dy; secondary = Math.abs(dx); }
        else if (dir === 'up') { if (dy >= -6) continue; primary = -dy; secondary = Math.abs(dx); }
        const score = primary + secondary * 2.4;
        if (score < bestScore) {
          bestScore = score;
          best = el;
        }
      }
      if (best) {
        best.focus();
        best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };

    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      const key = e.key;
      const code = e.keyCode || e.which;
      const playerOpen = $('playerModal').classList.contains('open');

      // Universal Back button (PC Esc/Backspace, LG webOS 461, Samsung Tizen 10009, Android TV XF86Back)
      const isBack = key === 'Escape' || key === 'XF86Back' || key === 'BrowserBack' || key === 'GoBack' ||
        code === 461 || code === 10009 || (key === 'Backspace' && !typing);
      if (isBack) {
        const openModal = document.querySelector('.modal-backdrop.open');
        if (openModal) {
          e.preventDefault();
          if (openModal.id === 'playerModal') stopPlayer();
          openModal.classList.remove('open');
          return;
        }
        if ($('sidebar').classList.contains('open')) {
          e.preventDefault();
          $('sidebar').classList.remove('open');
          $('sidebarOverlay').classList.remove('open');
          return;
        }
        if (state.activeView === 'detail') {
          e.preventDefault();
          switchView(state.previousCatalogView || 'home');
          return;
        }
        return;
      }

      // Player remote, keyboard & Bluetooth HID media hotkeys
      if (playerOpen && !typing) {
        if (key === ' ' || key === 'MediaPlayPause' || code === 179 || code === 415 || code === 19) {
          e.preventDefault();
          const media = getActiveMediaEl();
          if (media) {
            if (media.paused) media.play().catch(() => {}); else media.pause();
          }
          return;
        }
        if (key === 'MediaPlay') {
          e.preventDefault();
          const media = getActiveMediaEl();
          if (media) media.play().catch(() => {});
          return;
        }
        if (key === 'MediaPause') {
          e.preventDefault();
          const media = getActiveMediaEl();
          if (media) media.pause();
          return;
        }
        if (key === 'MediaStop' || code === 178 || code === 413) {
          e.preventDefault();
          stopPlayer();
          $('playerModal').classList.remove('open');
          return;
        }
        if (key === 'MediaTrackNext' || code === 176) { e.preventDefault(); stepMedia(1); return; }
        if (key === 'MediaTrackPrevious' || code === 177) { e.preventDefault(); stepMedia(-1); return; }
        if (key === 'f' || key === 'F') { e.preventDefault(); toggleFullscreen(); return; }
        if (key === 'm' || key === 'M') {
          e.preventDefault();
          const media = getActiveMediaEl();
          if (media) {
            media.muted = !media.muted;
            toast(media.muted ? 'Áudio silenciado' : 'Áudio ativado');
          }
          return;
        }
        if (key === 'ChannelUp' || key === 'PageUp' || code === 427) { e.preventDefault(); stepMedia(1); return; }
        if (key === 'ChannelDown' || key === 'PageDown' || code === 428) { e.preventDefault(); stepMedia(-1); return; }
      }

      // Quick search shortcut '/' on desktop
      if (key === '/' && !typing && !playerOpen) {
        e.preventDefault();
        $('searchInput').focus();
        return;
      }

      // D-Pad Arrow spatial navigation (outside text inputs)
      if (!typing && (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight')) {
        e.preventDefault();
        const dirMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
        moveSpatialFocus(dirMap[key]);
        return;
      }

      // Enter / OK on focused card triggers its primary play/open click
      if (key === 'Enter' && !typing && document.activeElement) {
        const ae = document.activeElement;
        if (ae.matches('.channel-card, .poster-card, .free-card, .episode-row')) {
          e.preventDefault();
          const primaryBtn = ae.querySelector('[data-play], [data-open-detail], a.btn, button.btn-primary, button');
          if (primaryBtn) primaryBtn.click();
          else ae.click();
        }
      }
    });

    // Audit actions
    $('runValidateBtn').addEventListener('click', () => { renderAuditView(); toast('Validação M3U executada!'); });
    $('dedupeUrlsBtn').addEventListener('click', () => {
      const seen = new Set();
      const before = state.channels.length;
      state.channels = state.channels.filter((c) => {
        if (seen.has(c.url)) return false;
        seen.add(c.url);
        return true;
      });
      const removed = before - state.channels.length;
      if (removed > 0) {
        markDirty('deleted');
        updateStats();
        renderAuditView();
        toast(`${removed} URL(s) exatamente duplicada(s) removida(s).`);
      } else {
        toast('Nenhuma URL duplicada encontrada.');
      }
    });

    // Import / Export M3U
    $('importFile').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) $('importText').value = await f.text();
    });
    $('doImportBtn').addEventListener('click', () => {
      const text = $('importText').value.trim();
      if (!text) return toast('Selecione um arquivo ou cole um conteúdo M3U.', 'err');
      const overrideGrp = $('importCategoryOverride').value;
      const parsed = parseM3U(text);
      const existingUrls = new Set(state.channels.map((c) => c.url));
      let added = 0, skippedDup = 0, skippedAdult = 0;
      for (const ch of parsed.channels) {
        if (ADULT_BLOCK_RE.test(`${ch.name} ${ch.group}`)) { skippedAdult++; continue; }
        if (existingUrls.has(ch.url)) { skippedDup++; continue; }
        existingUrls.add(ch.url);
        if (overrideGrp) {
          ch.group = overrideGrp;
          ch.mainCategory = mapMainCategory(overrideGrp, ch.isRadio);
        }
        ch.id = `ch-imp-${Date.now()}-${added}`;
        state.channels.unshift(ch);
        added++;
      }
      if (added > 0) {
        markDirty('added');
        populateCategoryNavs();
        populateSubGroupSelect();
        updateStats();
        renderChannels();
      }
      toast(`Importação concluída: +${added} novos · ${skippedDup} já existentes${skippedAdult ? ` · ${skippedAdult} bloqueados (+18)` : ''}.`);
    });
    $('exportFullBtn').addEventListener('click', () => downloadFile('lista.m3u', serializeM3U()));
    $('exportFilteredBtn').addEventListener('click', () => downloadFile('lista_filtrada.m3u', serializeM3U(getFilteredChannels())));
    $('exportCatalogJsonBtn').addEventListener('click', () => downloadFile('catalog.json', JSON.stringify(state.catalog, null, 2), 'application/json'));

    // Publish modal
    $('publishGithubBtn').addEventListener('click', () => {
      const savedPat = localStorage.getItem('rmf_iptv_gh_pat') || '';
      $('ghTokenInput').value = savedPat;
      $('publishProgress').style.display = 'none';
      const activeTotal = state.channels.filter((c) => c.active !== false).length;
      $('publishSummary').innerHTML = `
        <strong>Resumo antes de publicar:</strong><br/>
        • Canais/itens ativos em <code>lista.m3u</code>: <strong>${activeTotal.toLocaleString('pt-BR')}</strong><br/>
        • Catálogo VOD: <strong>${state.catalog.movies.length} filmes</strong> e <strong>${state.catalog.series.length} séries</strong><br/>
        • Alterações na sessão: <strong>+${state.statsDelta.added}</strong> adicionados · <strong>~${state.statsDelta.edited}</strong> editados · <strong>-${state.statsDelta.deleted}</strong> removidos
      `;
      $('publishModal').classList.add('open');
    });
    $('clearTokenBtn').addEventListener('click', () => {
      localStorage.removeItem('rmf_iptv_gh_pat');
      $('ghTokenInput').value = '';
      toast('Token removido deste navegador.', 'warn');
    });
    $('confirmPublishBtn').addEventListener('click', publishToGithub);
  }

  // Boot
  applyWebThemeAndA11y();
  updateWebClock();
  if (webClockTimer) clearInterval(webClockTimer);
  webClockTimer = setInterval(updateWebClock, 15000);
  if ($('countPlaylists')) $('countPlaylists').textContent = String(webPlaylists.length);
  bindEvents();
  window.addEventListener('rmf-nuvio-updated', () => {
    updateStats();
    if (state.activeView === 'home') renderHomeView();
    else if (state.activeView === 'movies') renderMoviesView();
    else if (state.activeView === 'series') renderSeriesView();
    else if (state.activeView === 'favorites') renderFavoritesView();
  });
  loadAllData().then(() => {
    if (webActivePlaylistId && webActivePlaylistId !== 'rmf-default') {
      const savedPl = webPlaylists.find((p) => p.id === webActivePlaylistId);
      if (savedPl && !(location.protocol === 'https:' && /^http:\/\//i.test(savedPl.m3u || ''))) {
        activateWebPlaylist(savedPl.id, true);
      }
    }
  });
})();
