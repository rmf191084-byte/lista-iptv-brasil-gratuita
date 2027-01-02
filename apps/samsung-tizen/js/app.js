/* RMF PLAY v3.0 | Samsung Smart TV Tizen Controller (100% ES5 / Tizen 2.4+ Safe) */
(function () {
  'use strict';

  var DEFAULT_NAME = 'RMF PLAY';
  var DEFAULT_M3U_LITE = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/lista_tv_leve.m3u';
  var DEFAULT_M3U_FULL = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/lista.m3u';
  var DEFAULT_M3U = DEFAULT_M3U_FULL;
  var DEFAULT_CAT = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/catalog/catalog.json';
  var DEFAULT_EPG = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/epg.xml.gz';
  var DEFAULT_EPG_JSON = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/docs/data/epg_live.json';
  var BACKUP_STREMIO_MANIFEST = 'https://79-182-27-188.sslip.io/manifest.json';
  var DEFAULT_BACKUP_MIRRORS = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/docs/data/backup_mirrors.json';
  var TELECINE_LOGO = 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png';
  var TELECINE_PENDING_SLOTS = [
    { id: 'slot-telecine-premium', num: 501, numStr: '501', chno: '501', name: 'Telecine Premium', nameLower: 'telecine premium', group: '06 FILMES', tvgId: 'TelecinePremium.br', logo: TELECINE_LOGO, url: 'pending://telecine-premium', isRadio: false, isAdult: false, isPt: true, brandIds: ['REDE TELECINE', 'FILMES E SERIES'], isPendingSlot: true },
    { id: 'slot-telecine-touch', num: 503, numStr: '503', chno: '503', name: 'Telecine Touch', nameLower: 'telecine touch', group: '06 FILMES', tvgId: 'TelecineTouch.br', logo: TELECINE_LOGO, url: 'pending://telecine-touch', isRadio: false, isAdult: false, isPt: true, brandIds: ['REDE TELECINE', 'FILMES E SERIES'], isPendingSlot: true },
    { id: 'slot-telecine-fun', num: 504, numStr: '504', chno: '504', name: 'Telecine Fun', nameLower: 'telecine fun', group: '06 FILMES', tvgId: 'TelecineFun.br', logo: TELECINE_LOGO, url: 'pending://telecine-fun', isRadio: false, isAdult: false, isPt: true, brandIds: ['REDE TELECINE', 'FILMES E SERIES'], isPendingSlot: true },
    { id: 'slot-telecine-pipoca', num: 505, numStr: '505', chno: '505', name: 'Telecine Pipoca', nameLower: 'telecine pipoca', group: '06 FILMES', tvgId: 'TelecinePipoca.br', logo: TELECINE_LOGO, url: 'pending://telecine-pipoca', isRadio: false, isAdult: false, isPt: true, brandIds: ['REDE TELECINE', 'FILMES E SERIES'], isPendingSlot: true }
  ];
  var FALLBACK_POSTER = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png';
  var PAGE_SIZE = 18;

  function normName(s) {
    var str = String(s || '').toLowerCase();
    try {
      if (str.normalize) str = str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    } catch (e) {}
    str = str.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ');
    str = str.replace(/\b(fhd|uhd|hd|sd|4k|1080p|720p|hevc|h265|br|brasil|brazil|tv|ao vivo|live|plus)\b/gi, ' ');
    return str.replace(/[^a-z0-9]+/g, '');
  }

  var THEMES = [
    { id: 'midnight', name: 'Midnight', desc: 'Escuro cinematografico (padrao)', bg: 'radial-gradient(circle at 20% 20%, #1d3266 0%, #0b0e18 65%, #24132a 100%)', light: false },
    { id: 'obsidian', name: 'Obsidian', desc: 'Preto puro OLED', bg: 'linear-gradient(145deg, #000000 0%, #14151b 100%)', light: false },
    { id: 'daylight', name: 'Daylight', desc: 'Modo claro padrao', bg: 'linear-gradient(145deg, #f2f5fb 0%, #dce6f5 100%)', light: true },
    { id: 'premium-dark', name: 'Premium Dark', desc: 'Indigo e ciano futurista', bg: 'radial-gradient(circle at 20% 20%, #372578 0%, #090b15 65%, #12284a 100%)', light: false },
    { id: 'cinema-red', name: 'Cinema Red', desc: 'Vermelho cinema', bg: 'radial-gradient(circle at 20% 20%, #5c131d 0%, #0d0b0c 70%)', light: false },
    { id: 'crystal-glass', name: 'Crystal Glass', desc: 'Cristal claro elegante', bg: 'linear-gradient(145deg, #e0f2fe 0%, #f1f5f9 55%, #d1fae5 100%)', light: true },
    { id: 'cyber-neon', name: 'Cyber Neon', desc: 'Neon verde e azul', bg: 'radial-gradient(circle at 20% 20%, #0d594f 0%, #070b14 60%, #3b1047 100%)', light: false },
    { id: 'luxury-gold', name: 'Luxury Gold', desc: 'Dourado sofisticado', bg: 'radial-gradient(circle at 20% 20%, #523d0f 0%, #0d0b08 68%)', light: false },
    { id: 'calm-minimal', name: 'Calm Minimal', desc: 'Claro suave minimalista', bg: 'linear-gradient(145deg, #f8fafc 0%, #e2e8f0 100%)', light: true }
  ];

  var LANGUAGES = [
    { id: 'pt', name: 'Portugues (Brasil)' },
    { id: 'en', name: 'English' },
    { id: 'es', name: 'Espanol' }
  ];

  var STREAM_FORMATS = [
    { id: 'auto', name: 'Automatico (Recomendado)', desc: 'Mantem o formato original de cada canal' },
    { id: 'hls', name: 'HLS (.m3u8)', desc: 'Melhor estabilidade adaptativa na Smart TV' },
    { id: 'ts', name: 'MPEG-TS (.ts)', desc: 'Menor atraso em listas ao vivo compativeis' }
  ];

  var NUVIO_DEFAULT_ADDONS = [
    {
      id: 'com.linvo.cinemeta',
      name: 'Cinemeta (Catalogo Oficial Nuvio & Stremio)',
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
        { type: 'series', id: 'imdbRating', name: 'Featured' }
      ]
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
      catalogs: []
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
      catalogs: []
    }
  ];

  var STREMIO_GENRE_LIST = [
    { eng: 'Animation', pt: 'Animacao' },
    { eng: 'TV Movie', pt: 'Cinema TV' },
    { eng: 'History', pt: 'Historia' },
    { eng: 'Western', pt: 'Faroeste' },
    { eng: 'Music', pt: 'Musica' },
    { eng: 'Thriller', pt: 'Thriller' },
    { eng: 'Adventure', pt: 'Aventura' },
    { eng: 'Action', pt: 'Acao' },
    { eng: 'Comedy', pt: 'Comedia' },
    { eng: 'Crime', pt: 'Crime' },
    { eng: 'Documentary', pt: 'Documentario' },
    { eng: 'Drama', pt: 'Drama' },
    { eng: 'Family', pt: 'Familia' },
    { eng: 'Fantasy', pt: 'Fantasia' },
    { eng: 'Sci-Fi', pt: 'Ficcao Cientifica' },
    { eng: 'War', pt: 'Guerra' },
    { eng: 'Romance', pt: 'Romance' },
    { eng: 'Mystery', pt: 'Misterio' },
    { eng: 'Horror', pt: 'Terror' }
  ];

  var NUVIO_GENRE_PT = {
    'Action': 'Acao',
    'Adventure': 'Aventura',
    'Animation': 'Animacao',
    'Biography': 'Historia',
    'Comedy': 'Comedia',
    'Crime': 'Crime',
    'Documentary': 'Documentario',
    'Drama': 'Drama',
    'Family': 'Familia',
    'Fantasy': 'Fantasia',
    'History': 'Historia',
    'Horror': 'Terror',
    'Music': 'Musica',
    'Mystery': 'Misterio',
    'Romance': 'Romance',
    'Sci-Fi': 'Ficcao Cientifica',
    'Sport': 'Esportes',
    'TV Movie': 'Cinema TV',
    'Thriller': 'Thriller',
    'War': 'Guerra',
    'Western': 'Faroeste'
  };

  var TV_BRAND_SHOWCASE = [
    'DISCOVERY', 'HISTORY', 'NATIONAL GEOGRAPHIC', 'HBO', 'CINEMAX',
    'TELECINE', 'ESPN', 'SPORTV', 'WARNER', 'SONY', 'AXN', 'UNIVERSAL',
    'TNT', 'SPACE', 'CNN', 'BBC', 'CARTOON NETWORK', 'DISCOVERY KIDS'
  ];

  var ADULT_CHANNEL_RE = /(\+18|18\+|xxx|\badult[oa]s?\b|\bporn[oô]?\b|\ber[oó]tic[oa]?\b|\bsexy\b|\bsex\s*tv\b|\bplayboy\b|\bvenus\b|\bsextreme\b|\bpriv[eé]\b|\bhustler\b|\bbrazzers\b|\bpenthouse\b|\bnsfw\b|\bhot\s*tv\b|\bredlight\b|\bdorcel\b|\bsexy\s*hot\b)/i;

  var BUILTIN_GENERIC_GROUPS = {
    '02 TV ABERTA BRASIL': 1, '02 PORTUGUES': 1, '03 ESPANHOL': 1, '04 INGLES': 1,
    '05 OUTROS': 1, '06 FILMES': 1, '07 SERIES': 1, '08 INFANTIL': 1,
    '09 ESPORTES': 1, '10 DOCUMENTARIOS': 1, '11 NOTICIAS': 1, '12 MUSICA': 1,
    '13 RELIGIOSOS': 1, '14 RADIOS PARA': 1, '15 RADIOS BRASIL': 1,
    '16 RADIOS MUSICA': 1, '17 RADIOS NOTICIAS': 1, '18 PODCASTS': 1,
    '19 RADIOS MUNDO': 1
  };

  var SKY_BRAND_SUBCATS = [
    { id: 'GLOBOS', name: 'GLOBOS', re: /\bglobo\b|tv\s*globo|globoplay|tv bahia|rbstv|rbs\s*tv|inter\s*tv|rpc\s*tv|eptv|tv\s*vanguarda|tv\s*liberal|verdes\s*mares|anhanguera|mirante|rede\s*amazonica|tv\s*sergipe/i, notRe: /globo\s*news/i },
    { id: 'REALITY', name: 'REALITY', re: /\b(bbb|big\s*brother|fazenda|reality)\b/i },
    { id: 'RECORD', name: 'RECORD', re: /\brecord\b|recordtv|record\s*tv|sic\s*tv|tv\s*vila\s*real/i, notRe: /record\s*news/i },
    { id: 'SBT', name: 'SBT', re: /\bsbt\b|tv\s*aratu|jangadeiro|alterosa/i },
    { id: 'ABERTOS', name: 'ABERTOS', re: /\bband\b|rbatv|bandeirantes|rede\s*tv|\bcultura\b|rede\s*vida|can[cç][aã]o\s*nova|aparecida|\bcnt\b|tv\s*brasil|tv\s*c[aâ]mara|tv\s*senado|tv\s*justi[cç]a|canal\s*gov|\bfutura\b|rede\s*brasil|pai\s*eterno|\brbi\b|canal\s*rural|canal\s*do\s*boi|agro\s*canal|agro\s*mais|agrobrasil|terra\s*viva/i, notRe: /band\s*(news|sports)/i },
    { id: 'NOTICIAS', name: 'NOTICIAS', re: /globo\s*news|band\s*news|record\s*news|\bcnn\b|jovem\s*pan|bloomberg|\bbbc\b|\bdw\b|france\s*24|euronews|al\s*jazeera|cnbc|not[ií]cia|\bnews\b/i },
    { id: 'INFANTIL', name: 'INFANTIL', re: /cartoon\s*network|cartoonito|discovery\s*kids|\bgloob|nickelodeon|nick\s*jr|disney|tooncast|ra[\s-]*tim[\s-]*bum|zoomoo|\bkids\b|infantil|junior/i },
    { id: 'DOCUMENTARIOS', name: 'DOCUMENTARIOS', re: /\bhistory\b|\bh2\b|national\s*geographic|\bnat\s*geo\b|animal\s*planet|\btlc\b|travel\s*box|curiosity|document[aá]rio/i },
    { id: 'DISCOVERY', name: 'DISCOVERY', re: /discovery|investiga[cç][aã]o\s*discovery/i },
    { id: 'ESPORTES', name: 'ESPORTES', re: /sportv|\bespn\b|band\s*sports|\bcombate\b|fox\s*sport|sport\s*tv|bein\s*sport|eurosport|\bufc\b|\bwwe\b|esporte|sport/i },
    { id: 'PREMIERES', name: 'PREMIERES', re: /\bpremiere\b/i },
    { id: 'EVENTOS / STREAMING', name: 'EVENTOS / STREAMING', re: /amazon\s*prime|prime\s*video|paramount|libertadores|disney\+|hbo\s*max|eventos/i },
    { id: 'FUTEBOL PPV', name: 'FUTEBOL PPV', re: /\bdazn\b|nosso\s*futebol|caz[eé]\s*tv|eleven\s*sport|futebol\s*ppv|s[eé]rie\s*d\s*0|carioca\s*\d|paranaense\s*\d|pernambucano\s*\d|catarinense\s*\d/i },
    { id: 'NBA PASS LEAGUE', name: 'NBA PASS LEAGUE', re: /\bnba\b|league\s*pass/i },
    { id: 'FILMES E SERIES', name: 'FILMES E SERIES', re: /\ba&e\b|\bamc\b|\baxn\b|canal\s*brasil|cinemax|film\s*&\s*arts|megapix|\bsony\b|\bspace\b|star\s*channel|studio\s*universal|\bsyfy\b|\btcm\b|\btnt\b|universal|warner|pluto\s*tv.*(cine|filme|s[eé]rie)|cinema|filme/i },
    { id: 'REDE TELECINE', name: 'REDE TELECINE', re: /telecine/i },
    { id: 'REDE HBO', name: 'REDE HBO', re: /\bhbo\b/i, notRe: /hbo\s*max/i },
    { id: 'CINE SKY', name: 'CINE SKY', re: /cine\s*sky/i },
    { id: 'VARIEDADES', name: 'VARIEDADES', re: /arte\s*1|boa\s*vontade|\bcurta\b|dog\s*tv|\be!\b|eurochannel|fashion\s*tv|fish\s*tv|food\s*network|\bgnt\b|lifetime|modo\s*viagem|\bnhk\b|\boff\b|prime\s*box|trace\s*brazuca|\bviva\b|woohoo/i },
    { id: 'MUSICAS', name: 'MUSICAS', re: /\bbis\b|multishow|music\s*box|\bmtv\b|stingray|m[uú]sica|music|clipe|hits|concert/i },
    { id: 'DESENHOS 24H', name: 'DESENHOS 24H', re: /desenho|anime|cartoon\s*classics|24h|24\/7/i }
  ];

  var SETTINGS_ITEMS = [
    { id: 'info', label: 'Informacao Geral', type: 'section' },
    { id: 'integrations', label: 'Integracoes (Nuvio, TMDB & MDBList)', type: 'section' },
    { id: 'theme', label: 'Alterar Imagem De Fundo', type: 'section' },
    { id: 'lang', label: 'Mudar Idioma', type: 'section' },
    { id: 'format', label: 'Alterar Formato De Fluxo', type: 'section' },
    { id: 'manageCats', label: 'Gerenciar Categorias', type: 'section' },
    { id: 'quickCats', label: 'Categorias Rapidas', type: 'section' },
    { id: 'customCats', label: 'Categorias Personalizadas', type: 'section' },
    { id: 'pin', label: 'Alterar Codigo Pin', type: 'section' },
    { id: 'storage', label: 'Limpar Armazenamento', type: 'section' },
    { id: 'time', label: 'Ajustes De Tempo', type: 'section' },
    { id: 'highlights', label: 'Destaques Da Pagina Inicial', type: 'section' },
    { id: 'epgFocused', label: 'EPG Do Canal Focado', type: 'toggle', key: 'epgFocused' },
    { id: 'epgServerTime', label: 'EPG No Horario Do Servidor', type: 'toggle', key: 'epgServerTime' },
    { id: 'useTmdb', label: 'Usar API TMDB', type: 'toggle', key: 'useTmdb' },
    { id: 'autoNextEp', label: 'Proximo Episodio Automatico', type: 'toggle', key: 'autoNextEp' },
    { id: 'rtlMode', label: 'Modo RTL (Para Arabe)', type: 'toggle', key: 'rtlMode' },
    { id: 'useXmlEpg', label: 'Usar EPG XML', type: 'toggle', key: 'useXmlEpg' },
    { id: 'player', label: 'Ajustes Do Player', type: 'section' },
    { id: 'restore', label: 'Restaurar Padroes', type: 'section' }
  ];

  var KEYS = {
    LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13,
    RETURN: 10009, ESC: 27, BACKSPACE: 8,
    PLAY: 415, PAUSE: 19, PLAY_PAUSE: 10252, STOP: 413,
    REWIND: 412, FF: 417, CH_UP: 427, CH_DOWN: 428,
    RED: 403, GREEN: 404, YELLOW: 405, BLUE: 406
  };

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function lsGet(k, def) {
    try {
      var v = window.localStorage && localStorage.getItem(k);
      return v !== null && v !== undefined ? v : def;
    } catch (e) { return def; }
  }

  function lsSet(k, v) {
    try { if (window.localStorage) localStorage.setItem(k, v); } catch (e) {}
  }

  function lsJson(k, def) {
    try { var raw = lsGet(k, ''); return raw ? JSON.parse(raw) : def; } catch (e) { return def; }
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function fmtDateShort() {
    var d = new Date();
    var days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'];
    var months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return days[d.getDay()] + ', ' + ('0' + d.getDate()).slice(-2) + ' ' + months[d.getMonth()];
  }

  function fmtClock(use12h) {
    var d = new Date();
    var h = d.getHours();
    var m = ('0' + d.getMinutes()).slice(-2);
    if (use12h) {
      var suffix = h >= 12 ? ' PM' : ' AM';
      var h12 = h % 12;
      if (h12 === 0) h12 = 12;
      return ('0' + h12).slice(-2) + ':' + m + suffix;
    }
    return ('0' + h).slice(-2) + ':' + m;
  }

  function fmtTimeMs(ms, offsetH) {
    var t = ms + (offsetH || 0) * 3600000;
    var d = new Date(t);
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function fmtNum(n) {
    return String(n || 0).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function fmtSeconds(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    var mm = ('0' + m).slice(-2);
    var ss = ('0' + s).slice(-2);
    return h > 0 ? (h + ':' + mm + ':' + ss) : (mm + ':' + ss);
  }

  function initials(name) {
    var clean = String(name || 'TV').replace(/[^a-zA-Z0-9 ]/g, '').trim();
    var parts = clean.split(/\s+/);
    if (parts.length >= 2) return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    return clean.slice(0, 2).toUpperCase() || 'TV';
  }

  function logoHtml(logo, name) {
    var ini = esc(initials(name));
    if (logo && /^https?:\/\//i.test(logo)) {
      return '<div class="ch-logo-box"><img src="' + esc(logo) + '" alt="" loading="lazy" decoding="async" onerror="this.style.display=\'none\';if(this.nextSibling)this.nextSibling.style.display=\'inline\';" /><span style="display:none;">' + ini + '</span></div>';
    }
    return '<div class="ch-logo-box"><span>' + ini + '</span></div>';
  }

  var defaultPlaylists = [
    {
      id: 'rmf-default',
      name: 'RMF PLAY (Lista Oficial Verificada)',
      m3u: DEFAULT_M3U_FULL,
      cat: '',
      epg: DEFAULT_EPG,
      type: 'm3u',
      addedAt: todayIso(),
      updatedAt: todayIso(),
      liveCount: 0,
      movieCount: 0,
      seriesCount: 0
    },
    {
      id: 'rmf-lite',
      name: 'RMF PLAY TV Leve (SKY + Brasil)',
      m3u: DEFAULT_M3U_LITE,
      cat: '',
      epg: DEFAULT_EPG,
      type: 'm3u',
      addedAt: todayIso(),
      updatedAt: todayIso(),
      liveCount: 0,
      movieCount: 0,
      seriesCount: 0
    }
  ];

  var defaultPrefs = {
    theme: 'midnight',
    lang: 'pt',
    streamFormat: 'auto',
    liveEngine: 'native',
    vodEngine: 'native',
    bufferSec: 6,
    pinEnabled: false,
    pinCode: '0000',
    epgFocused: true,
    epgServerTime: false,
    useTmdb: false,
    tmdbApiKey: '',
    tmdbLang: 'pt-BR',
    tmdbPoster: true,
    tmdbSynopsis: true,
    tmdbExtras: true,
    useMdblist: false,
    mdblistApiKey: '',
    mdbAverage: true,
    mdbPercent: false,
    mdbProviders: {
      imdb: true, tomatoes: true, popcorn: true,
      metacritic: true, metacriticuser: true, trakt: true,
      letterboxd: true, tmdb: true
    },
    useNuvio: true,
    nuvioAddons: JSON.parse(JSON.stringify(NUVIO_DEFAULT_ADDONS)),
    stremioServerUrl: 'http://192.168.1.19:11470',
    autoNextEp: true,
    preferPtAudio: true,
    alwaysSubtitles: true,
    autoTranslateSubs: true,
    subSize: 'grande',
    rtlMode: false,
    useXmlEpg: true,
    epgOffsetHours: 0,
    clock12h: false,
    showHighlights: true,
    showHomeClock: true,
    showHomeFooter: true,
    largeText: false,
    highContrast: false,
    hiddenCats: {},
    quickCats: [],
    customCats: []
  };

  function mergeObj(base, extra) {
    var out = {}, k;
    for (k in base) if (base.hasOwnProperty(k)) out[k] = base[k];
    if (extra && typeof extra === 'object') {
      for (k in extra) if (extra.hasOwnProperty(k)) out[k] = extra[k];
    }
    return out;
  }

  var state = {
    playlists: lsJson('rmfplay_playlists', defaultPlaylists),
    activePlaylistId: lsGet('rmfplay_active_pl', 'rmf-default'),
    customVideos: lsJson('rmfplay_videos', []),
    prefs: mergeObj(defaultPrefs, lsJson('rmfplay_prefs', null)),
    favorites: lsJson('rmfplay_favs', {}),
    progress: lsJson('rmfplay_prog', {}),
    liveChannels: [],
    m3uLiveChannels: [],
    stremioTvChannels: [],
    stremioTvCache: {},
    stremioTvAltStreams: {},
    backupManifestRefreshed: false,
    backupMirrorsMap: { by_name: {}, by_tvg: {} },
    movies: [],
    series: [],
    nuvioMovies: [],
    nuvioSeries: [],
    nuvioMovieSkip: 0,
    nuvioSeriesSkip: 0,
    nuvioGenreSkips: {},
    railLastCard: {},
    nuvioLastHadTorrent: false,
    stremioImporting: false,
    genresSynced: false,
    nuvioMetaCache: {},
    nuvioStreamCache: {},
    nuvioSyncStatus: 'Aguardando sincronizacao...',
    nuvioLoading: false,
    nuvioInitialized: false,
    liveCacheRev: 0,
    liveCatCache: null,
    liveCatCacheRev: -1,
    liveFilterKey: '',
    epgMatchedCount: 0,
    epgLoaded: false,
    movieSource: 'all',
    seriesSource: 'all',
    seriesGenre: '',
    nuvioMovieSearchTimer: null,
    nuvioSeriesSearchTimer: null,
    nuvioSearchMovies: null,
    nuvioSearchSeries: null,
    detailStreamsList: [],
    detailStreamsCtx: null,
    audioIdx: -1,
    audioTrackCount: 0,
    audioLabel: '',
    externalSubs: [],
    activeSubIdx: -1,
    activeSubMode: 'none',
    activeSubCues: [],
    activeSubLang: '',
    activeSubLabel: '',
    subOffsetSec: 0,
    subFetchToken: 0,
    subTransSeq: 0,
    subClearTimer: null,
    subFallbackTimer: null,
    ccDetectedUrls: lsJson('rmfplay_cc_urls', {}),
    nuvioSubCache: {},
    epgMap: {},
    epgByName: {},
    tmdbCache: {},
    mdblistCache: {},
    focusUpdateTimer: null,
    syncRoom: '',
    syncWs: null,
    syncConnected: false,
    syncSubIdx: -1,
    syncQualIdx: -1,
    lastSyncEmitAt: 0,
    applyingRemoteSync: false,
    activeView: 'home',
    prevView: 'home',
    addSrcMode: 'm3u',
    livePaneMode: 'channels', // 'channels' | 'categories'
    liveGroup: 'ALL',
    liveSort: 'default', // 'default' | 'az' | 'za'
    liveQuery: '',
    livePage: 1,
    liveFiltered: [],
    liveCatList: [],
    liveFocusedCh: null,
    guideCat: 'ALL',
    guideOnlySched: false,
    guidePage: 1,
    guideOffsetH: 0,
    guideFiltered: [],
    guideClockTimer: null,
    numZapBuf: '',
    numZapTimer: null,
    movieGenre: '',
    movieCat: 'ALL',
    movieSort: 'year',
    moviePage: 1,
    movieAdultUnlocked: false,
    movieQuery: '',
    seriesCat: 'ALL',
    seriesSort: 'year',
    seriesPage: 1,
    seriesQuery: '',
    vodGenreFetched: {},
    detailCtx: null,
    settingsSection: 'info',
    playerMode: 'hidden', // 'hidden' | 'preview' | 'fullscreen'
    hudVisible: false,
    hudDockOpen: false,
    hudResText: '',
    hudTimer: null,
    currentPlay: null,
    playQueue: [],
    playIndex: -1,
    focusedEl: null,
    liveMenuOpen: false,
    notifOpen: false,
    pinModalOpen: false,
    pinUnlocked: false,
    pinPurpose: '',
    adultUnlocked: false,
    liveFailover: null,
    exitModalOpen: false,
    toastTimer: null,
    lastSyncMsg: 'Aguardando sincronizacao...'
  };

  if (!Array.isArray(state.playlists) || state.playlists.length === 0) {
    state.playlists = defaultPlaylists.slice();
    state.activePlaylistId = state.playlists[0].id;
  }
  if (lsGet('rmfplay_migrated_311', '') !== '1') {
    var hasFullPl = false;
    var migChanged = false;
    for (var mpi = 0; mpi < state.playlists.length; mpi++) {
      var mpl = state.playlists[mpi];
      if (!mpl) continue;
      if (mpl.id === 'rmf-default' && mpl.m3u === DEFAULT_M3U_FULL) {
        mpl.m3u = DEFAULT_M3U_LITE;
        mpl.name = 'RMF PLAY (TV Leve · SKY + Brasil)';
        mpl.cat = '';
        migChanged = true;
      }
      if (mpl.id === 'rmf-full') hasFullPl = true;
    }
    if (!hasFullPl) {
      state.playlists.push(JSON.parse(JSON.stringify(defaultPlaylists[1])));
      migChanged = true;
    }
    lsSet('rmfplay_migrated_311', '1');
    if (migChanged) {
      lsSet('rmfplay_playlists', JSON.stringify(state.playlists));
    }
  }
  if (lsGet('rmfplay_migrated_312', '') !== '1') {
    var hasLitePl = false;
    var mig312 = false;
    var keptPls = [];
    for (var m3 = 0; m3 < state.playlists.length; m3++) {
      var p3 = state.playlists[m3];
      if (!p3) continue;
      if (p3.id === 'rmf-full') {
        if (state.activePlaylistId === 'rmf-full') state.activePlaylistId = 'rmf-default';
        mig312 = true;
        continue;
      }
      if (p3.id === 'rmf-default') {
        p3.m3u = DEFAULT_M3U_FULL;
        p3.name = 'RMF PLAY (Completa · 11.575 canais)';
        p3.cat = '';
        mig312 = true;
      }
      if (p3.id === 'rmf-lite') hasLitePl = true;
      keptPls.push(p3);
    }
    if (!hasLitePl) {
      keptPls.push(JSON.parse(JSON.stringify(defaultPlaylists[1])));
      mig312 = true;
    }
    state.playlists = keptPls;
    if (!state.prefs.pinCode || !/^\d{4}$/.test(state.prefs.pinCode)) {
      state.prefs.pinCode = '0000';
      lsSet('rmfplay_prefs', JSON.stringify(state.prefs));
    }
    lsSet('rmfplay_migrated_312', '1');
    if (mig312) {
      lsSet('rmfplay_playlists', JSON.stringify(state.playlists));
      lsSet('rmfplay_active_pl', state.activePlaylistId);
    }
  }
  if (!state.prefs.pinCode || !/^\d{4}$/.test(state.prefs.pinCode)) {
    state.prefs.pinCode = '0000';
  }
  if (!state.prefs.hiddenCats || typeof state.prefs.hiddenCats !== 'object') state.prefs.hiddenCats = {};
  if (!state.prefs.mdbProviders || typeof state.prefs.mdbProviders !== 'object') {
    state.prefs.mdbProviders = { imdb: true, tomatoes: true, popcorn: true, metacritic: true, metacriticuser: true, trakt: true, letterboxd: true, tmdb: true };
  }
  if (!Array.isArray(state.prefs.nuvioAddons) || state.prefs.nuvioAddons.length === 0) {
    state.prefs.nuvioAddons = JSON.parse(JSON.stringify(NUVIO_DEFAULT_ADDONS));
  } else {
    var cleanAddons = [];
    var hasCinemeta = false;
    var hasOpenSub = false;
    for (var ai = 0; ai < state.prefs.nuvioAddons.length; ai++) {
      var cand = state.prefs.nuvioAddons[ai];
      if (!cand || cand.id === 'org.stremio.watchhub') continue;
      if (cand.id === 'com.linvo.cinemeta') hasCinemeta = true;
      if (cand.id === 'org.stremio.opensubtitlesv3') hasOpenSub = true;
      cleanAddons.push(cand);
    }
    if (!hasCinemeta) cleanAddons.unshift(JSON.parse(JSON.stringify(NUVIO_DEFAULT_ADDONS[0])));
    if (!hasOpenSub && NUVIO_DEFAULT_ADDONS[1]) cleanAddons.push(JSON.parse(JSON.stringify(NUVIO_DEFAULT_ADDONS[1])));
    state.prefs.nuvioAddons = cleanAddons;
  }
  if (lsGet('rmfplay_migrated_313', '') !== '1') {
    var hasBackup313 = false;
    for (var bi3 = 0; bi3 < state.prefs.nuvioAddons.length; bi3++) {
      var ba3 = state.prefs.nuvioAddons[bi3];
      if (ba3 && (ba3.url === BACKUP_STREMIO_MANIFEST || ba3.id === 'rmf.backup.sslip')) {
        hasBackup313 = true;
        break;
      }
    }
    if (!hasBackup313 && NUVIO_DEFAULT_ADDONS[2]) {
      state.prefs.nuvioAddons.push(JSON.parse(JSON.stringify(NUVIO_DEFAULT_ADDONS[2])));
      lsSet('rmfplay_prefs', JSON.stringify(state.prefs));
    }
    lsSet('rmfplay_migrated_313', '1');
  }
  if (lsGet('rmfplay_migrated_314', '') !== '1') {
    var mig314 = false;
    for (var mi4 = 0; mi4 < state.playlists.length; mi4++) {
      var p4 = state.playlists[mi4];
      if (!p4) continue;
      if (p4.id === 'rmf-default' && p4.name !== 'RMF PLAY (Lista Oficial Verificada)') {
        p4.name = 'RMF PLAY (Lista Oficial Verificada)';
        mig314 = true;
      } else if (p4.id === 'rmf-lite' && p4.name !== 'RMF PLAY TV Leve (SKY + Brasil)') {
        p4.name = 'RMF PLAY TV Leve (SKY + Brasil)';
        mig314 = true;
      }
    }
    if (mig314) lsSet('rmfplay_playlists', JSON.stringify(state.playlists));
    lsSet('rmfplay_migrated_314', '1');
  }
  if (lsGet('rmfplay_migrated_316', '') !== '1') {
    var hasBackup316 = false;
    for (var bi6 = 0; bi6 < state.prefs.nuvioAddons.length; bi6++) {
      var ba6 = state.prefs.nuvioAddons[bi6];
      if (ba6 && (ba6.url === BACKUP_STREMIO_MANIFEST || ba6.id === 'rmf.backup.sslip')) {
        ba6.url = BACKUP_STREMIO_MANIFEST;
        ba6.enabled = true;
        ba6.needsManifestFetch = true;
        hasBackup316 = true;
        break;
      }
    }
    if (!hasBackup316 && NUVIO_DEFAULT_ADDONS[2]) {
      var defBackup316 = JSON.parse(JSON.stringify(NUVIO_DEFAULT_ADDONS[2]));
      defBackup316.enabled = true;
      defBackup316.needsManifestFetch = true;
      state.prefs.nuvioAddons.push(defBackup316);
    }
    lsSet('rmfplay_prefs', JSON.stringify(state.prefs));
    lsSet('rmfplay_migrated_316', '1');
  }
  if (state.prefs.useNuvio === undefined) state.prefs.useNuvio = true;
  if (state.prefs.preferPtAudio === undefined) state.prefs.preferPtAudio = true;
  if (state.prefs.alwaysSubtitles === undefined) state.prefs.alwaysSubtitles = true;
  if (state.prefs.autoTranslateSubs === undefined) state.prefs.autoTranslateSubs = true;
  if (!state.ccDetectedUrls || typeof state.ccDetectedUrls !== 'object') state.ccDetectedUrls = {};
  if (!state.prefs.subSize) state.prefs.subSize = 'grande';
  if (!Array.isArray(state.prefs.quickCats)) state.prefs.quickCats = [];
  if (!Array.isArray(state.prefs.customCats)) state.prefs.customCats = [];
  if (!Array.isArray(state.customVideos)) state.customVideos = [];

  function invalidateLiveCaches() {
    state.liveCacheRev++;
    state.liveCatCache = null;
    state.liveCatCacheRev = -1;
    state.liveFilterKey = '';
  }

  function savePlaylists() { lsSet('rmfplay_playlists', JSON.stringify(state.playlists)); lsSet('rmfplay_active_pl', state.activePlaylistId); }
  function saveVideos() { lsSet('rmfplay_videos', JSON.stringify(state.customVideos)); }
  function savePrefs() { invalidateLiveCaches(); lsSet('rmfplay_prefs', JSON.stringify(state.prefs)); }
  function saveFavs() { invalidateLiveCaches(); lsSet('rmfplay_favs', JSON.stringify(state.favorites)); }
  function saveProgress() { lsSet('rmfplay_prog', JSON.stringify(state.progress)); }
  function saveCcDetected() { invalidateLiveCaches(); lsSet('rmfplay_cc_urls', JSON.stringify(state.ccDetectedUrls)); }

  function getActivePlaylist() {
    for (var i = 0; i < state.playlists.length; i++) {
      if (state.playlists[i].id === state.activePlaylistId) return state.playlists[i];
    }
    return state.playlists[0];
  }

  function applyThemeAndPrefs() {
    var cls = 'theme-' + (state.prefs.theme || 'midnight');
    if (state.prefs.largeText) cls += ' large-text';
    if (state.prefs.highContrast) cls += ' high-contrast';
    if (state.prefs.rtlMode) cls += ' rtl-mode';
    var sz = state.prefs.subSize || 'grande';
    cls += ' sub-size-' + (sz === 'normal' || sz === 'extra' ? sz : 'grande');
    if (state.activeView === 'live' && state.playerMode !== 'fullscreen') {
      cls += ' live-split-active';
      document.documentElement.className = 'live-split-active';
    } else {
      document.documentElement.className = '';
    }
    document.body.className = cls;

    if (window.TVPlayer) {
      window.TVPlayer.setOptions({
        bufferSec: state.prefs.bufferSec || 6,
        liveEngine: state.prefs.liveEngine || 'native',
        vodEngine: state.prefs.vodEngine || 'native',
        streamFormat: state.prefs.streamFormat || 'auto'
      });
    }
  }

  function showToast(msg) {
    var el = $('tvToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast visible';
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.className = 'toast'; }, 2800);
  }

  function httpGetText(url, onOk, onErr) {
    try {
      var xhr = new XMLHttpRequest();
      var sep = url.indexOf('?') >= 0 ? '&' : '?';
      xhr.open('GET', url + sep + 't=' + Date.now(), true);
      xhr.timeout = 24000;
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300 && xhr.responseText) onOk(xhr.responseText);
        else if (onErr) onErr('HTTP ' + xhr.status);
      };
      xhr.onerror = function () { if (onErr) onErr('Erro de rede'); };
      xhr.ontimeout = function () { if (onErr) onErr('Tempo esgotado'); };
      xhr.send();
    } catch (e) { if (onErr) onErr(e.message || 'Erro XHR'); }
  }

  function httpPostJson(url, payloadObj, onOk, onErr) {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      var cType = (String(url || '').indexOf('api.strem.io') >= 0) ? 'text/plain;charset=UTF-8' : 'application/json';
      xhr.setRequestHeader('Content-Type', cType);
      xhr.timeout = 24000;
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300 && xhr.responseText) onOk(xhr.responseText);
        else if (onErr) onErr('HTTP ' + xhr.status);
      };
      xhr.onerror = function () { if (onErr) onErr('Erro de rede'); };
      xhr.ontimeout = function () { if (onErr) onErr('Tempo esgotado'); };
      xhr.send(JSON.stringify(payloadObj || {}));
    } catch (e) { if (onErr) onErr(e.message || 'Erro XHR'); }
  }

  // =========================================================
  // M3U, CATALOG & EPG LOADERS (ES5)
  // =========================================================
  function classifyLiveChannel(ch) {
    if (!ch) return ch;
    var g = String(ch.group || '');
    var n = String(ch.name || '');
    var aName = String(ch.stremioAddonName || '');
    ch.isAdult = ADULT_CHANNEL_RE.test(g + ' ' + n + ' ' + aName);
    var bIds = [];
    if (!ch.isRadio && !ch.isAdult) {
      for (var bi = 0; bi < SKY_BRAND_SUBCATS.length; bi++) {
        var b = SKY_BRAND_SUBCATS[bi];
        if (b.re.test(n) && (!b.notRe || !b.notRe.test(n))) {
          bIds.push(b.id);
        }
      }
    }
    ch.brandIds = bIds;
    return ch;
  }

  function parseM3U(text) {
    var lines = text.split(/\r?\n/);
    var live = [], vodMovies = [], vodSeriesMap = {}, vodSeriesList = [];
    var i = 0, idx = 1;

    while (i < lines.length) {
      var line = (lines[i] || '').trim();
      if (line.indexOf('#EXTINF:') === 0) {
        var j = i + 1;
        while (j < lines.length && (lines[j] || '').trim().indexOf('#') === 0) j++;
        var url = (lines[j] || '').trim();
        if (url.indexOf('http://') === 0 || url.indexOf('https://') === 0) {
          var mId = line.match(/tvg-id="([^"]*)"/);
          var mLogo = line.match(/tvg-logo="([^"]*)"/);
          var mGrp = line.match(/group-title="([^"]*)"/);
          var comma = line.lastIndexOf(',');
          var name = comma >= 0 ? line.slice(comma + 1).trim() : 'Sem Nome';
          var tid = mId ? mId[1] : '';
          var logo = mLogo ? mLogo[1] : '';
          var grp = mGrp ? mGrp[1] : '02 PORTUGUES';
          var grpUp = grp.toUpperCase();
          var isVod = /\.(mp4|mkv|avi|mov)(\?|$)/i.test(url);
          var isRadio = /radio="true"/i.test(line) || grpUp.indexOf('RADIO') >= 0 || grpUp.indexOf('PODCAST') >= 0;

          if (isVod && /^FILMES(?:\s+VOD)?\s*-/i.test(grp)) {
            vodMovies.push({
              id: 'm3u-mov-' + idx++,
              title: name,
              poster: logo || FALLBACK_POSTER,
              synopsis: 'Filme sob demanda disponivel no catalogo RMF PLAY.',
              year: '',
              genre: grp.replace(/^FILMES(?:\s+VOD)?\s*-\s*/i, '').trim() || 'Classicos',
              group: grp,
              rating: '12',
              url: url
            });
          } else if (isVod && /^SERIES(?:\s+VOD)?\s*-/i.test(grp)) {
            var sm = /^(.*?)\s+S(\d+)\s*E(\d+)/i.exec(name);
            var sName = sm ? sm[1].trim() : name;
            var sNum = sm ? parseInt(sm[2], 10) : 1;
            var eNum = sm ? parseInt(sm[3], 10) : 1;
            if (!vodSeriesMap[sName]) {
              vodSeriesMap[sName] = {
                id: 'm3u-ser-' + (vodSeriesList.length + 1),
                name: sName,
                poster: logo || FALLBACK_POSTER,
                description: 'Serie sob demanda organizada por temporadas e episodios.',
                year: '',
                genre: grp.replace(/^SERIES(?:\s+VOD)?\s*-\s*/i, '').trim() || 'Classicos',
                group: grp,
                rating: '12',
                seasons: []
              };
              vodSeriesList.push(vodSeriesMap[sName]);
            }
            var serObj = vodSeriesMap[sName];
            var sea = null;
            for (var k = 0; k < serObj.seasons.length; k++) {
              if (serObj.seasons[k].number === sNum) { sea = serObj.seasons[k]; break; }
            }
            if (!sea) {
              sea = { number: sNum, title: 'Temporada ' + sNum, episodes: [] };
              serObj.seasons.push(sea);
            }
            sea.episodes.push({ number: eNum, title: 'Episodio ' + ('0' + eNum).slice(-2), url: url });
          } else {
            var mChno = line.match(/tvg-chno="([^"]*)"/);
            var chnoNum = mChno ? parseInt(mChno[1], 10) : 0;
            var finalNum = chnoNum > 0 ? chnoNum : (live.length + 1);
            var isPtCh = (grpUp.indexOf('03 ESPANHOL') < 0 && grpUp.indexOf('04 INGLES') < 0 &&
              /(01\s*PARA|02\s*TV\s*ABERTA|02\s*PORTUGUES|14\s*RADIOS\s*PARA|15\s*RADIOS\s*BRASIL|\bBRASIL\b|\bPORTUGUES\b|\bPORTUGUESE\b|\bPT[-_\s]?BR\b|\bPT\b)/.test(grpUp + ' ' + name.toUpperCase()));
            var isTransCh = (/jmp2\.uk\/(plu|stvp|rok)-/i.test(url) ||
              /live-content\.xumo\.com/i.test(url) ||
              /clusters\.pluto\.tv/i.test(url) ||
              /production-public\.tubi\.io/i.test(url) ||
              /[?&]subtitles=/i.test(url));
            live.push(classifyLiveChannel({
              num: finalNum,
              numStr: String(finalNum),
              id: 'ch-' + idx++,
              name: name,
              nameLower: name.toLowerCase(),
              url: url,
              logo: logo,
              group: grp,
              groupLower: grp.toLowerCase(),
              tvgId: tid,
              isRadio: isRadio,
              isSky: (chnoNum > 0 && chnoNum < 700),
              isPt: isPtCh,
              isTrans: isTransCh
            }));
          }
        }
        i = j + 1;
      } else { i++; }
    }

    return { live: live, vodMovies: vodMovies, vodSeries: vodSeriesList };
  }

  function parseXmlDate(str) {
    var m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{2})(\d{2}))?/.exec(str || '');
    if (!m) return 0;
    var tz = m[7] ? (m[7] + ':' + m[8]) : 'Z';
    return Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':' + m[6] + tz) || 0;
  }

  function parseEpgXmlText(xmlText) {
    if (!xmlText) return;
    try {
      var doc = new DOMParser().parseFromString(xmlText, 'application/xml');
      var progs = doc.querySelectorAll('programme');
      var now = Date.now(), map = {};
      for (var i = 0; i < progs.length; i++) {
        var p = progs[i];
        var cid = p.getAttribute('channel');
        var s = parseXmlDate(p.getAttribute('start'));
        var e = parseXmlDate(p.getAttribute('stop'));
        if (!cid || !s || !e || e < now - 1800000 || s > now + 86400000) continue;
        var tEl = p.querySelector('title');
        if (!map[cid]) map[cid] = [];
        map[cid].push({ start: s, stop: e, title: tEl && tEl.textContent ? tEl.textContent.trim() : '' });
      }
      for (var k in map) {
        if (map.hasOwnProperty(k)) {
          map[k].sort(function (a, b) { return a.start - b.start; });
        }
      }
      state.epgMap = map;
      state.epgLoaded = true;
      recomputeEpgMatchedCount();
      if (state.activeView === 'live') {
        renderLiveEpg(state.liveFocusedCh || (state.currentPlay && !state.currentPlay.isVod ? state.currentPlay : null));
      }
    } catch (e) {}
  }

  function loadEpgJsonFast(url, onDone) {
    httpGetText(url, function (txt) {
      try {
        var data = JSON.parse(txt);
        var byId = data && data.byId ? data.byId : {};
        var byName = data && data.byName ? data.byName : {};
        var map = {}, nMap = {}, k, arr, i;
        for (k in byId) {
          if (byId.hasOwnProperty(k)) {
            arr = byId[k];
            map[k.toLowerCase()] = [];
            for (i = 0; i < arr.length; i++) {
              map[k.toLowerCase()].push({ start: arr[i][0] * 1000, stop: arr[i][1] * 1000, title: arr[i][2] });
            }
          }
        }
        for (k in byName) {
          if (byName.hasOwnProperty(k)) {
            arr = byName[k];
            nMap[k] = [];
            for (i = 0; i < arr.length; i++) {
              nMap[k].push({ start: arr[i][0] * 1000, stop: arr[i][1] * 1000, title: arr[i][2] });
            }
          }
        }
        state.epgMap = map;
        state.epgByName = nMap;
        state.epgLoaded = true;
        recomputeEpgMatchedCount();
        if (state.activeView === 'live') {
          renderLiveEpg(state.liveFocusedCh || (state.currentPlay && !state.currentPlay.isVod ? state.currentPlay : null));
        }
        if (onDone) onDone(true);
      } catch (e) {
        if (onDone) onDone(false);
      }
    }, function () {
      if (onDone) onDone(false);
    });
  }

  function loadEPGOptional(epgUrl) {
    if (!state.prefs.useXmlEpg) {
      state.epgMap = {};
      state.epgByName = {};
      return;
    }
    var isDefaultEpg = !epgUrl || epgUrl === DEFAULT_EPG;
    if (isDefaultEpg) {
      loadEpgJsonFast(DEFAULT_EPG_JSON, function (ok) {
        if (!ok && epgUrl) {
          // Fallback to XMLTV gzip only if fast JSON fails
          if (typeof window.DecompressionStream !== 'undefined' && typeof window.fetch === 'function') {
            var sep0 = epgUrl.indexOf('?') >= 0 ? '&' : '?';
            fetch(epgUrl + sep0 + 't=' + Date.now())
              .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
              .then(function (buf) {
                if (!buf) return null;
                var ds = new DecompressionStream('gzip');
                return new Response(new Blob([buf]).stream().pipeThrough(ds)).text();
              })
              .then(parseEpgXmlText)
              .catch(function () {});
          }
        }
      });
      return;
    }

    var isGz = /\.gz(\?|$)/i.test(epgUrl);
    var sep = epgUrl.indexOf('?') >= 0 ? '&' : '?';
    var url = epgUrl + sep + 't=' + Date.now();

    if (isGz) {
      if (typeof window.DecompressionStream === 'undefined' || typeof window.fetch !== 'function') return;
      try {
        fetch(url)
          .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
          .then(function (buf) {
            if (!buf) return null;
            var ds = new DecompressionStream('gzip');
            return new Response(new Blob([buf]).stream().pipeThrough(ds)).text();
          })
          .then(parseEpgXmlText)
          .catch(function () {});
      } catch (e) {}
    } else {
      httpGetText(epgUrl, parseEpgXmlText, function () {});
    }
  }

  function getChannelAllPrograms(ch) {
    if (!ch) return [];
    var list = null;
    if (ch.tvgId) {
      var lowId = String(ch.tvgId).toLowerCase();
      var baseId = lowId.split('@')[0];
      list = state.epgMap[ch.tvgId] || state.epgMap[lowId] || (baseId ? state.epgMap[baseId] : null) || null;
    }
    if (!list && ch.name) {
      var nk = normName(ch.name);
      if (nk && state.epgByName[nk]) list = state.epgByName[nk];
    }
    return list || [];
  }

  function getChannelPrograms(ch, limit) {
    var list = getChannelAllPrograms(ch);
    if (!list || !list.length) return [];
    var now = Date.now();
    var out = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].stop >= now) {
        out.push(list[i]);
        if (out.length >= (limit || 4)) break;
      }
    }
    return out;
  }

  function recomputeEpgMatchedCount() {
    if (!state.epgLoaded) {
      state.epgMatchedCount = 0;
      return 0;
    }
    var cnt = 0;
    for (var i = 0; i < state.liveChannels.length; i++) {
      if (getChannelAllPrograms(state.liveChannels[i]).length > 0) cnt++;
    }
    state.epgMatchedCount = cnt;
    return cnt;
  }

  var BR_PRIORITY_BRANDS = {
    'GLOBOS': 1, 'REALITY': 1, 'RECORD': 1, 'SBT': 1, 'ABERTOS': 1,
    'NOTICIAS': 1, 'INFANTIL': 1, 'DOCUMENTARIOS': 1, 'DISCOVERY': 1,
    'ESPORTES': 1, 'PREMIERES': 1, 'EVENTOS / STREAMING': 1,
    'FUTEBOL PPV': 1, 'NBA PASS LEAGUE': 1, 'FILMES E SERIES': 1,
    'REDE TELECINE': 1, 'REDE HBO': 1, 'CINE SKY': 1, 'VARIEDADES': 1,
    'MUSICAS': 1, 'DESENHOS 24H': 1
  };

  var TELECINE_SLOT_META = {
    'telecinepremium': { num: 501, chno: '501', tvgId: 'TelecinePremium.br' },
    'telecinetouch': { num: 503, chno: '503', tvgId: 'TelecineTouch.br' },
    'telecinefun': { num: 504, chno: '504', tvgId: 'TelecineFun.br' },
    'telecinepipoca': { num: 505, chno: '505', tvgId: 'TelecinePipoca.br' }
  };

  function isBrazilianOrPtLiveChannel(ch) {
    if (!ch) return false;
    if (isPortugueseChannel(ch)) return true;
    if (ch.brandIds && ch.brandIds.length) {
      for (var i = 0; i < ch.brandIds.length; i++) {
        if (BR_PRIORITY_BRANDS[ch.brandIds[i]]) return true;
      }
    }
    return false;
  }

  function mergeBrandIdLists(a, b) {
    var out = [], seen = {}, i;
    if (a && a.length) {
      for (i = 0; i < a.length; i++) {
        if (a[i] && !seen[a[i]]) { seen[a[i]] = 1; out.push(a[i]); }
      }
    }
    if (b && b.length) {
      for (i = 0; i < b.length; i++) {
        if (b[i] && !seen[b[i]]) { seen[b[i]] = 1; out.push(b[i]); }
      }
    }
    return out;
  }

  function stremioMatchKey(name) {
    var nk = normName(name);
    if (!nk) return '';
    return nk + '|' + extractChannelDigits(name);
  }

  function rebuildCombinedLiveChannels() {
    var combined = [];
    var seen = {};
    var i, ch, stCh, key;
    var hasStremioTv = state.stremioTvChannels && state.stremioTvChannels.length > 0;

    if (!hasStremioTv) {
      // Fast-path at boot: zero regexes when Stremio TV channels haven't loaded yet
      for (i = 0; i < state.m3uLiveChannels.length; i++) {
        ch = state.m3uLiveChannels[i];
        if (!ch || !ch.url || seen[ch.url]) continue;
        seen[ch.url] = 1;
        combined.push(ch);
      }
    } else {
      var usedStremio = {};
      var stremioMap = {};

      // Index non-adult Stremio TV channels (prioritizing BACKUP_STREMIO_MANIFEST)
      for (i = 0; i < state.stremioTvChannels.length; i++) {
        stCh = state.stremioTvChannels[i];
        if (!stCh || !stCh.url || stCh.isAdult) continue;
        if (stCh._mKey === undefined) stCh._mKey = stremioMatchKey(stCh.name);
        key = stCh._mKey;
        if (!key) continue;
        if (!stremioMap[key] || (stCh.stremioAddonUrl === BACKUP_STREMIO_MANIFEST && stremioMap[key].stremioAddonUrl !== BACKUP_STREMIO_MANIFEST)) {
          stremioMap[key] = stCh;
        }
      }

      // Stage A: replace PT/BR live channels from lista.m3u with matching Stremio streams (keeping M3U as fallback)
      for (i = 0; i < state.m3uLiveChannels.length; i++) {
        ch = state.m3uLiveChannels[i];
        if (!ch || !ch.url) continue;
        var matchedSt = null;
        if (!ch.isAdult && !ch.isRadio && isBrazilianOrPtLiveChannel(ch)) {
          if (ch._mKey === undefined) ch._mKey = stremioMatchKey(ch.name);
          key = ch._mKey;
          if (key && stremioMap[key] && !usedStremio[stremioMap[key].url]) {
            matchedSt = stremioMap[key];
          }
        }
        if (matchedSt) {
          usedStremio[matchedSt.url] = 1;
          var mergedCh = {
            num: ch.num,
            numStr: ch.numStr || String(ch.num),
            chno: ch.chno || String(ch.num),
            id: ch.id,
            name: ch.name,
            nameLower: ch.nameLower || String(ch.name || '').toLowerCase(),
            url: matchedSt.url,
            fallbackM3uUrl: ch.url,
            logo: ch.logo || matchedSt.logo || '',
            group: ch.group,
            groupLower: ch.groupLower || String(ch.group || '').toLowerCase(),
            tvgId: ch.tvgId || '',
            isRadio: false,
            isSky: !!ch.isSky,
            isAdult: false,
            isPt: true,
            isTrans: !!ch.isTrans,
            brandIds: mergeBrandIdLists(ch.brandIds, matchedSt.brandIds),
            isStremioTv: true,
            stremioType: matchedSt.stremioType,
            stremioId: matchedSt.stremioId,
            stremioAddonUrl: matchedSt.stremioAddonUrl,
            stremioAddonName: matchedSt.stremioAddonName,
            directStreamUrl: matchedSt.directStreamUrl || ''
          };
          if (!seen[mergedCh.url]) {
            seen[mergedCh.url] = 1;
            combined.push(mergedCh);
          }
        } else {
          if (seen[ch.url]) continue;
          seen[ch.url] = 1;
          combined.push(ch);
        }
      }

      // Stage B: insert ALL remaining Stremio TV channels (including Telecine & missing PT channels; +18 stays isolated)
      for (i = 0; i < state.stremioTvChannels.length; i++) {
        stCh = state.stremioTvChannels[i];
        if (!stCh || !stCh.url || usedStremio[stCh.url] || seen[stCh.url]) continue;
        seen[stCh.url] = 1;
        var tcMeta = !stCh.isAdult ? TELECINE_SLOT_META[normName(stCh.name)] : null;
        if (tcMeta) {
          stCh = {
            num: tcMeta.num,
            numStr: tcMeta.chno,
            chno: tcMeta.chno,
            id: stCh.id,
            name: stCh.name,
            nameLower: stCh.nameLower || String(stCh.name || '').toLowerCase(),
            url: stCh.url,
            logo: stCh.logo || TELECINE_LOGO,
            group: '06 FILMES',
            groupLower: '06 filmes',
            tvgId: tcMeta.tvgId,
            isRadio: false,
            isSky: true,
            isAdult: false,
            isPt: true,
            isTrans: false,
            brandIds: mergeBrandIdLists(stCh.brandIds, ['REDE TELECINE', 'FILMES E SERIES']),
            isStremioTv: true,
            stremioType: stCh.stremioType,
            stremioId: stCh.stremioId,
            stremioAddonUrl: stCh.stremioAddonUrl,
            stremioAddonName: stCh.stremioAddonName,
            directStreamUrl: stCh.directStreamUrl || ''
          };
        }
        combined.push(stCh);
      }
    }

    // Stage C: keep TELECINE_PENDING_SLOTS only for Telecine channels not yet provided by M3U or Stremio
    var s, j, slot, hasReal;
    var telecineCandidates = [];
    for (j = 0; j < combined.length; j++) {
      var ec = combined[j];
      if (!ec || ec.isPendingSlot || ec.isAdult || ec.isRadio) continue;
      if ((ec.nameLower && ec.nameLower.indexOf('telecine') >= 0) || (ec.tvgId && String(ec.tvgId).toLowerCase().indexOf('telecine') >= 0)) {
        telecineCandidates.push(ec);
      }
    }
    for (s = 0; s < TELECINE_PENDING_SLOTS.length; s++) {
      slot = TELECINE_PENDING_SLOTS[s];
      if (!slot || seen[slot.url]) continue;
      hasReal = false;
      var slotNorm = normName(slot.name);
      var slotTvg = slot.tvgId ? String(slot.tvgId).toLowerCase().split('@')[0] : '';
      for (j = 0; j < telecineCandidates.length; j++) {
        var existing = telecineCandidates[j];
        var exTvg = existing.tvgId ? String(existing.tvgId).toLowerCase().split('@')[0] : '';
        if ((slotTvg && exTvg && slotTvg === exTvg) || (slotNorm && normName(existing.name) === slotNorm)) {
          hasReal = true;
          break;
        }
      }
      if (!hasReal) {
        seen[slot.url] = 1;
        combined.push(slot);
      }
    }

    state.liveChannels = combined;
    invalidateLiveCaches();
    recomputeEpgMatchedCount();
    updateHomeCounters();
    if (state.activeView === 'live') {
      renderLiveView();
    }
  }

  function loadBackupMirrorsOptional() {
    httpGetText(DEFAULT_BACKUP_MIRRORS, function (txt) {
      try {
        var doc = JSON.parse(txt);
        if (doc && typeof doc === 'object') {
          state.backupMirrorsMap = {
            by_name: (doc.by_name && typeof doc.by_name === 'object') ? doc.by_name : {},
            by_tvg: (doc.by_tvg && typeof doc.by_tvg === 'object') ? doc.by_tvg : {}
          };
        }
      } catch (e) {}
    }, function () {});
  }

  function bootstrapPendingAddons(onDone) {
    var addons = state.prefs.nuvioAddons || [];
    var pending = [];
    for (var i = 0; i < addons.length; i++) {
      var a = addons[i];
      if (!a || a.enabled === false || !a.url) continue;
      var isBackupSrv = (a.url === BACKUP_STREMIO_MANIFEST);
      var needsFetch = !!a.needsManifestFetch || ((!a.catalogs || a.catalogs.length === 0) && isBackupSrv) || (!state.backupManifestRefreshed && isBackupSrv);
      if (needsFetch) pending.push(a);
    }
    if (pending.length === 0) {
      if (onDone) onDone();
      return;
    }
    var done = 0;
    var updatedAny = false;
    function tick() {
      done++;
      if (done >= pending.length) {
        state.backupManifestRefreshed = true;
        if (updatedAny) savePrefs();
        if (onDone) onDone();
      }
    }
    for (var p = 0; p < pending.length; p++) {
      (function (addon) {
        httpGetText(addon.url, function (txt) {
          try {
            var manifest = JSON.parse(txt);
            if (manifest && manifest.id && manifest.name) {
              var merged = mergeAddonIntoPrefs(manifest, addon.url, false);
              if (merged) merged.needsManifestFetch = false;
              updatedAny = true;
            }
          } catch (e) {}
          tick();
        }, tick);
      })(pending[p]);
    }
  }

  function syncStremioTvChannels() {
    bootstrapPendingAddons(function () {
      runSyncStremioTvCatalogs();
    });
  }

  function runSyncStremioTvCatalogs() {
    var addons = (state.prefs.nuvioAddons || []).slice();
    // Prioritize BACKUP_STREMIO_MANIFEST first
    addons.sort(function (a, b) {
      var ab = (a && a.url === BACKUP_STREMIO_MANIFEST) ? 0 : 1;
      var bb = (b && b.url === BACKUP_STREMIO_MANIFEST) ? 0 : 1;
      return ab - bb;
    });

    var jobs = [];
    var seenJobUrls = {};
    var MAX_INITIAL_JOBS = 20;
    var MAX_TOTAL_JOBS = 28;
    var tvTypeMap = { tv: 1, channel: 1, channels: 1, live: 1, iptv: 1, adult: 1, xxx: 1 };
    var tvMetaRe = /(tv|live|iptv|canal|canais|channel|brasil|brazil|portug|\bpt\b|\bbr\b|telecine|filmes|esport|infantil|\+18|adult|xxx)/i;
    var priorityGenreRe = /(brasil|brazil|portug|\bpt\b|\bbr\b|telecine|filme|hbo|esport|sport|infantil|kids|notic|news|doc|variedad|abert|adult|\+18|xxx|all|todos)/i;
    var ptDetectRe = /(brasil|brazil|\bpt\b|\bbr\b|portugu|telecine|globo|record|sbt|band|redetv|cultura|sportv|premiere|combate|gnt|multishow|gloob|megapix|canal\s*brasil|jovem\s*pan|globonews|bandnews|rede\s*vida|cancao\s*nova|aparecida|tv\s*brasil|futura|agro|rural|boi|dublado|nacional|legenda|portugal|rtp|sic|tvi)/i;

    function pushJob(job) {
      if (jobs.length >= MAX_INITIAL_JOBS || seenJobUrls[job.url]) return;
      seenJobUrls[job.url] = 1;
      jobs.push(job);
    }

    for (var i = 0; i < addons.length; i++) {
      var a = addons[i];
      if (!a || a.enabled === false) continue;
      if (a.id === 'com.linvo.cinemeta' || a.id === 'org.stremio.opensubtitlesv3') continue;
      if (!a.catalogs || !a.catalogs.length) continue;
      var base = addonBaseUrl(a.url);
      var isBackupSrv = (a.url === BACKUP_STREMIO_MANIFEST);
      for (var c = 0; c < a.catalogs.length; c++) {
        var cat = a.catalogs[c];
        if (!cat || !cat.id || !cat.type) continue;
        var ctLow = String(cat.type).toLowerCase();
        var metaText = String(cat.id || '') + ' ' + String(cat.name || '');
        var isTvCat = !!tvTypeMap[ctLow] || tvMetaRe.test(metaText) || (isBackupSrv && ctLow !== 'movie' && ctLow !== 'series');
        if (!isTvCat) continue;

        var extras = Array.isArray(cat.extra) ? cat.extra : [];
        var genreExtra = null;
        var supportsSkip = false;
        for (var ex = 0; ex < extras.length; ex++) {
          var eo = extras[ex];
          if (!eo || !eo.name) continue;
          if (eo.name === 'genre' && Array.isArray(eo.options) && eo.options.length > 0) genreExtra = eo;
          if (eo.name === 'skip') supportsSkip = true;
        }

        var catBaseUrl = base + '/catalog/' + encodeURIComponent(cat.type) + '/' + encodeURIComponent(cat.id);
        var genreRequired = !!(genreExtra && genreExtra.isRequired);

        if (!genreRequired) {
          pushJob({
            addon: a,
            type: cat.type,
            catId: cat.id,
            catName: cat.name || a.name || 'Stremio TV',
            genre: '',
            page: 0,
            supportsSkip: supportsSkip,
            catBaseUrl: catBaseUrl,
            url: catBaseUrl + '.json'
          });
        }

        if (genreExtra) {
          var chosenOpts = [];
          var gOpts = genreExtra.options;
          var oi;
          for (oi = 0; oi < gOpts.length && chosenOpts.length < 24; oi++) {
            if (gOpts[oi] && priorityGenreRe.test(String(gOpts[oi]))) {
              chosenOpts.push(String(gOpts[oi]));
            }
          }
          if (genreRequired && chosenOpts.length === 0) {
            for (oi = 0; oi < gOpts.length && chosenOpts.length < 24; oi++) {
              if (gOpts[oi]) chosenOpts.push(String(gOpts[oi]));
            }
          }
          for (oi = 0; oi < chosenOpts.length; oi++) {
            var optStr = chosenOpts[oi];
            pushJob({
              addon: a,
              type: cat.type,
              catId: cat.id,
              catName: (cat.name || a.name || 'Stremio TV') + ' - ' + optStr,
              genre: optStr,
              page: 0,
              supportsSkip: supportsSkip,
              catBaseUrl: catBaseUrl,
              url: catBaseUrl + '/genre=' + encodeURIComponent(optStr) + '.json'
            });
          }
        }
        if (jobs.length >= MAX_INITIAL_JOBS) break;
      }
      if (jobs.length >= MAX_INITIAL_JOBS) break;
    }

    if (jobs.length === 0) {
      if (state.stremioTvChannels.length > 0) {
        state.stremioTvChannels = [];
        rebuildCombinedLiveChannels();
      }
      return;
    }

    var collected = [];
    var seenIds = {};
    var done = 0, nextIdx = 0, active = 0, MAX_CONC = 1;
    var seqNum = 90001;

    function finishJob() {
      done++;
      active--;
      if (done >= jobs.length && active === 0) {
        if (collected.length === 0 && state.stremioTvChannels.length === 0) return;
        state.stremioTvChannels = collected;
        rebuildCombinedLiveChannels();
        return;
      }
      setTimeout(runNext, 50);
    }

    function runNext() {
      while (active < MAX_CONC && nextIdx < jobs.length) {
        active++;
        (function (job) {
          httpGetText(job.url, function (txt) {
            try {
              var data = JSON.parse(txt);
              var metas = (data && Array.isArray(data.metas)) ? data.metas : [];
              for (var m = 0; m < metas.length; m++) {
                var meta = metas[m];
                if (!meta || !meta.id) continue;
                var mType = meta.type || job.type;
                var fakeUrl = 'stremio://' + mType + '/' + meta.id;
                if (seenIds[fakeUrl]) continue;
                seenIds[fakeUrl] = 1;
                var mName = String(meta.name || meta.title || meta.id).trim();
                var mLogo = meta.logo || meta.poster || meta.background || '';
                var mGrp = 'STREMIO: ' + job.catName;
                var chNum = seqNum++;
                var isPtCh = ptDetectRe.test(mGrp + ' ' + mName + ' ' + String(job.genre || '') + ' ' + String(job.addon.name || ''));

                var inlineUrls = [];
                if (meta.url && /^https?:\/\//i.test(String(meta.url))) {
                  inlineUrls.push(String(meta.url));
                }
                if (Array.isArray(meta.streams)) {
                  for (var ms = 0; ms < meta.streams.length; ms++) {
                    var mst = meta.streams[ms];
                    if (mst && mst.url && /^https?:\/\//i.test(String(mst.url))) {
                      if (inlineUrls.indexOf(String(mst.url)) < 0) inlineUrls.push(String(mst.url));
                    }
                  }
                }
                if (inlineUrls.length > 0) {
                  state.stremioTvAltStreams[fakeUrl] = inlineUrls;
                  state.stremioTvCache[fakeUrl] = inlineUrls[0];
                }

                collected.push(classifyLiveChannel({
                  num: chNum,
                  numStr: String(chNum),
                  id: 'st-ch-' + chNum,
                  name: mName,
                  nameLower: mName.toLowerCase(),
                  url: fakeUrl,
                  directStreamUrl: inlineUrls.length > 0 ? inlineUrls[0] : '',
                  logo: mLogo,
                  group: mGrp,
                  groupLower: mGrp.toLowerCase(),
                  tvgId: '',
                  isRadio: false,
                  isSky: false,
                  isPt: isPtCh,
                  isTrans: false,
                  isStremioTv: true,
                  stremioType: mType,
                  stremioId: String(meta.id),
                  stremioAddonUrl: job.addon.url,
                  stremioAddonName: job.addon.name || job.addon.id
                }));
              }

              // Auto-paginate up to 3 pages (skip=100, skip=200) if response returned >= 80 items
              if (metas.length >= 80 && job.page < 2 && jobs.length < MAX_TOTAL_JOBS) {
                var nextSkip = (job.page + 1) * 100;
                var nextExtra = job.genre
                  ? ('/genre=' + encodeURIComponent(job.genre) + '&skip=' + nextSkip + '.json')
                  : ('/skip=' + nextSkip + '.json');
                var nextUrl = job.catBaseUrl + nextExtra;
                if (!seenJobUrls[nextUrl]) {
                  seenJobUrls[nextUrl] = 1;
                  jobs.push({
                    addon: job.addon,
                    type: job.type,
                    catId: job.catId,
                    catName: job.catName,
                    genre: job.genre,
                    page: job.page + 1,
                    supportsSkip: job.supportsSkip,
                    catBaseUrl: job.catBaseUrl,
                    url: nextUrl
                  });
                }
              }
            } catch (e) {}
            finishJob();
          }, finishJob);
        })(jobs[nextIdx++]);
      }
    }
    runNext();
  }

  function resolveStremioTvStream(ch, onResolved) {
    if (!ch || !ch.isStremioTv) { onResolved(null); return; }
    if (ch.directStreamUrl && /^https?:\/\//i.test(ch.directStreamUrl)) {
      state.stremioTvCache[ch.url] = ch.directStreamUrl;
      onResolved(ch.directStreamUrl);
      return;
    }
    if (state.stremioTvCache[ch.url]) { onResolved(state.stremioTvCache[ch.url]); return; }
    var base = addonBaseUrl(ch.stremioAddonUrl);
    var sUrl = base + '/stream/' + encodeURIComponent(ch.stremioType || 'tv') + '/' + encodeURIComponent(ch.stremioId || '') + '.json';
    var serverBase = String(state.prefs.stremioServerUrl || '').replace(/^\s+|\s+$/g, '').replace(/\/+$/, '');
    httpGetText(sUrl, function (txt) {
      try {
        var data = JSON.parse(txt);
        var list = (data && Array.isArray(data.streams)) ? data.streams : [];
        var validUrls = [];
        for (var i = 0; i < list.length; i++) {
          var st = list[i];
          if (!st) continue;
          if (st.url && /^https?:\/\//i.test(st.url)) {
            if (validUrls.indexOf(st.url) < 0) validUrls.push(st.url);
          } else if (st.infoHash && serverBase && /^https?:\/\//i.test(serverBase)) {
            var fIdx = (typeof st.fileIdx === 'number' && st.fileIdx >= 0) ? st.fileIdx : 0;
            var tUrl = serverBase + '/' + encodeURIComponent(st.infoHash) + '/' + fIdx;
            if (validUrls.indexOf(tUrl) < 0) validUrls.push(tUrl);
          }
        }
        if (validUrls.length > 0) {
          state.stremioTvAltStreams[ch.url] = validUrls;
          state.stremioTvCache[ch.url] = validUrls[0];
          onResolved(validUrls[0]);
          return;
        }
      } catch (e) {}
      onResolved(null);
    }, function () {
      onResolved(null);
    });
  }

  function syncAllData(keepView) {
    var pl = getActivePlaylist();
    if (!pl) return;

    $('bootLoader').className = 'boot-loader';
    $('bootSub').textContent = 'Sincronizando ' + (pl.name || DEFAULT_NAME) + '...';

    var needCat = !!(pl.cat && pl.cat !== DEFAULT_CAT);
    var m3uDone = false, catDone = !needCat, m3uParsed = null, catObj = null;

    function finish() {
      if (!m3uDone || !catDone) return;
      if (m3uParsed) {
        state.m3uLiveChannels = m3uParsed.live;
        rebuildCombinedLiveChannels();
      }
      if (catObj && Array.isArray(catObj.movies) && catObj.movies.length > 0) {
        state.movies = catObj.movies.filter(function (m) { return m.active !== false; });
      } else if (m3uParsed) {
        state.movies = m3uParsed.vodMovies;
      }
      if (catObj && Array.isArray(catObj.series) && catObj.series.length > 0) {
        state.series = catObj.series.filter(function (s) { return s.active !== false; });
      } else if (m3uParsed) {
        state.series = m3uParsed.vodSeries;
      }

      pl.liveCount = state.liveChannels.length;
      pl.movieCount = state.movies.length;
      pl.seriesCount = state.series.length;
      pl.updatedAt = todayIso();
      savePlaylists();

      state.lastSyncMsg = 'Sincronizado em ' + todayIso() + ' (' + fmtNum(state.liveChannels.length) + ' canais e radios · Nuvio sob demanda).';

      $('bootLoader').className = 'boot-loader hidden';
      updateHomeCounters();
      if (keepView) switchView(state.activeView, true);
      else switchView('home', true);

      setTimeout(function () {
        loadEPGOptional(pl.epg);
      }, 1200);
      setTimeout(syncStremioTvChannels, 2500);
      setTimeout(loadBackupMirrorsOptional, 3500);
    }

    httpGetText(pl.m3u, function (txt) {
      m3uParsed = parseM3U(txt);
      m3uDone = true;
      finish();
    }, function (err) {
      m3uDone = true;
      state.lastSyncMsg = 'Falha ao sincronizar lista: ' + err;
      showToast('Erro ao baixar lista: ' + err);
      finish();
    });

    if (needCat) {
      httpGetText(pl.cat, function (txt) {
        try { catObj = JSON.parse(txt); } catch (e) { catObj = null; }
        catDone = true;
        finish();
      }, function () { catDone = true; finish(); });
    }
  }

  // =========================================================
  // CLOCK & HOME VIEW
  // =========================================================
  function updateClockUI() {
    var clk = fmtClock(!!state.prefs.clock12h);
    if ($('homeClock')) $('homeClock').textContent = clk;
    if ($('hudClock')) $('hudClock').textContent = clk;
    if ($('homeDate')) $('homeDate').textContent = fmtDateShort();
  }

  function updateHomeCounters() {
    var pl = getActivePlaylist();
    var mTotal = state.nuvioMovies.length;
    var sTotal = state.nuvioSeries.length;
    if ($('homePlaylistSub')) $('homePlaylistSub').textContent = pl ? pl.name : DEFAULT_NAME;
    if ($('tileLiveCount')) $('tileLiveCount').textContent = fmtNum(state.liveChannels.length) + ' canais';
    if ($('tileGuideCount')) {
      var epgCnt = state.epgMatchedCount || 0;
      $('tileGuideCount').textContent = epgCnt > 0 ? (fmtNum(epgCnt) + ' com grade') : 'Grade ao vivo';
    }
    if ($('tileMoviesCount')) $('tileMoviesCount').textContent = fmtNum(mTotal) + ' filmes';
    if ($('tileSeriesCount')) $('tileSeriesCount').textContent = fmtNum(sTotal) + ' series';
    if ($('tilePlaylistsCount')) $('tilePlaylistsCount').textContent = state.playlists.length + (state.playlists.length === 1 ? ' lista' : ' listas');
    if ($('tileVideosCount')) $('tileVideosCount').textContent = state.customVideos.length > 0 ? (state.customVideos.length + ' salvos') : 'VOD e links';
  }

  function renderHome() {
    updateHomeCounters();
    updateClockUI();
    if ($('homeDateTimeBlock')) $('homeDateTimeBlock').style.display = state.prefs.showHomeClock !== false ? 'block' : 'none';
    if ($('homeFooter')) $('homeFooter').style.display = state.prefs.showHomeFooter !== false ? 'flex' : 'none';

    var strip = $('homeHighlightsStrip');
    if (!strip) return;
    if (state.prefs.showHighlights === false) {
      strip.innerHTML = '';
      return;
    }
    var html = '';
    var keys = Object.keys(state.progress || {});
    if (keys.length > 0) {
      keys.sort(function (a, b) { return (state.progress[b].at || 0) - (state.progress[a].at || 0); });
      for (var i = 0; i < Math.min(2, keys.length); i++) {
        var pr = state.progress[keys[i]];
        html +=
          '<button class="hl-card focusable" data-zone="home" data-resume-url="' + esc(pr.url) + '">' +
            '<img class="hl-thumb" src="' + esc(pr.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
            '<div class="hl-meta">' +
              '<div class="hl-title">' + esc(pr.title) + '</div>' +
              '<div class="hl-sub">Continuar · ' + fmtSeconds(pr.sec || 0) + '</div>' +
            '</div>' +
          '</button>';
      }
    }
    strip.innerHTML = html;
  }

  // =========================================================
  // LIVE TV SPLIT-SCREEN + LIVE PREVIEW + EPG (IMG_2882 & 2886)
  // =========================================================
  function getPreviewRect() {
    var box = $('livePreviewBox');
    if (!box) return { x: 860, y: 110, w: 1020, h: 560 };
    var r = box.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }

  function buildCategoriesList() {
    if (state.liveCatCache && state.liveCatCacheRev === state.liveCacheRev) {
      state.liveCatList = state.liveCatCache;
      return state.liveCatCache;
    }

    var extraGroupCounts = {}, extraGroupOrder = [];
    var brandCounts = {};
    var publicTotal = 0;
    var adultCount = 0;
    var favCount = 0;
    var tradCount = 0;
    var ptCount = 0;
    var radioCount = 0;
    var stremioTvCount = 0;

    for (var i = 0; i < state.liveChannels.length; i++) {
      var ch = state.liveChannels[i];
      if (ch.isAdult) {
        adultCount++;
        continue;
      }
      publicTotal++;
      if (state.favorites['ch:' + ch.url]) favCount++;
      if (isTranslatableChannel(ch)) tradCount++;
      if (isPortugueseChannel(ch)) ptCount++;
      if (ch.isRadio) radioCount++;
      if (ch.isStremioTv) stremioTvCount++;
      if (ch.brandIds && ch.brandIds.length) {
        for (var bi = 0; bi < ch.brandIds.length; bi++) {
          var bid = ch.brandIds[bi];
          brandCounts[bid] = (brandCounts[bid] || 0) + 1;
        }
      }
      var g = ch.group || 'OUTROS';
      if (!BUILTIN_GENERIC_GROUPS[g] && g.indexOf('STREMIO:') !== 0) {
        if (!extraGroupCounts[g]) { extraGroupCounts[g] = 0; extraGroupOrder.push(g); }
        extraGroupCounts[g]++;
      }
    }

    var list = [
      { id: 'ALL', name: 'TUDO', count: publicTotal, isSpecial: true },
      { id: 'FAV', name: 'FAVORITOS', count: favCount, isSpecial: true },
      { id: 'PORTUGUES_BR', name: 'SO PORTUGUES (BR / PT)', count: ptCount, isSpecial: true },
      { id: 'TRADUZIVEIS_PT', name: 'CANAIS LEGENDADOS', count: tradCount, isSpecial: true }
    ];

    if (stremioTvCount > 0) {
      list.push({ id: 'STREMIO_TV', name: 'MEUS STREAMINGS (STREMIO)', count: stremioTvCount, isSpecial: true });
    }

    for (var s = 0; s < SKY_BRAND_SUBCATS.length; s++) {
      var sb = SKY_BRAND_SUBCATS[s];
      var sc = brandCounts[sb.id] || 0;
      if (sc > 0) {
        list.push({ id: 'BRAND:' + sb.id, name: sb.name, count: sc, isBrand: true });
      }
    }

    if (radioCount > 0) {
      list.push({ id: 'RADIOS_ALL', name: 'RADIOS & PODCASTS', count: radioCount, isSpecial: true });
    }

    // Custom categories
    for (var c = 0; c < state.prefs.customCats.length; c++) {
      var cc = state.prefs.customCats[c];
      list.push({ id: 'CUSTOM:' + cc.name, name: cc.name.toUpperCase(), count: (cc.urls || []).length, isCustom: true });
    }

    // Quick / pinned non-generic categories (e.g., 01 PARA TV or custom M3U/Xtream groups)
    var pinned = state.prefs.quickCats || [];
    for (var p = 0; p < pinned.length; p++) {
      var pg = pinned[p];
      if (extraGroupCounts[pg] && !state.prefs.hiddenCats[pg]) {
        list.push({ id: pg, name: pg, count: extraGroupCounts[pg], isPinned: true });
      }
    }

    for (var k = 0; k < extraGroupOrder.length; k++) {
      var gn = extraGroupOrder[k];
      if (state.prefs.hiddenCats[gn]) continue;
      if (pinned.indexOf(gn) >= 0) continue;
      list.push({ id: gn, name: gn, count: extraGroupCounts[gn] });
    }

    // Isolated PIN-protected +18 category always at bottom
    list.push({ id: 'ADULT_18', name: '+18 (ADULTO · PIN)', count: adultCount, isAdultCat: true });

    state.liveCatCache = list;
    state.liveCatCacheRev = state.liveCacheRev;
    state.liveCatList = list;
    return list;
  }

  function isTranslatableChannel(ch) {
    if (!ch || !ch.url) return false;
    if (state.ccDetectedUrls && state.ccDetectedUrls[ch.url]) return true;
    if (/legendad|\bleg\b|\bsub\b/i.test(String(ch.name || ''))) return true;
    if (ch.isTrans !== undefined) return !!ch.isTrans;
    var u = String(ch.url);
    return /jmp2\.uk\/(plu|stvp|rok)-/i.test(u) ||
      /live-content\.xumo\.com/i.test(u) ||
      /clusters\.pluto\.tv/i.test(u) ||
      /production-public\.tubi\.io/i.test(u) ||
      /[?&]subtitles=/i.test(u);
  }

  function isPortugueseChannel(ch) {
    if (!ch) return false;
    if (ch.isPt !== undefined) return !!ch.isPt;
    var g = String(ch.group || '').toUpperCase();
    if (g.indexOf('03 ESPANHOL') >= 0 || g.indexOf('04 INGLES') >= 0) return false;
    var combined = g + ' ' + String(ch.name || '').toUpperCase();
    return /(01\s*PARA|02\s*TV\s*ABERTA|02\s*PORTUGUES|14\s*RADIOS\s*PARA|15\s*RADIOS\s*BRASIL|\bBRASIL\b|\bPORTUGUES\b|\bPORTUGUESE\b|\bPT[-_\s]?BR\b|\bPT\b)/.test(combined);
  }

  function translatableChannelRank(ch) {
    if (state.ccDetectedUrls && state.ccDetectedUrls[ch.url]) return 0;
    var g = String(ch.group || '').toUpperCase();
    if (/(06\s*FILMES|07\s*SERIES|08\s*INFANTIL)/.test(g)) return 1;
    return 2;
  }

  function getFilteredChannels() {
    var q = (state.liveQuery || '').trim().toLowerCase();
    var grp = state.liveGroup || 'ALL';
    var cacheKey = grp + '|' + q + '|' + state.liveSort + '|' + (state.adultUnlocked ? '1' : '0') + '|' + state.liveCacheRev;
    if (state.liveFilterKey === cacheKey) {
      return state.liveFiltered;
    }

    if (grp === 'ADULT_18' && !state.adultUnlocked) {
      state.liveFiltered = [];
      state.liveFilterKey = cacheKey;
      return state.liveFiltered;
    }

    var customMap = null;
    var brandId = '';

    if (grp.indexOf('BRAND:') === 0) {
      brandId = grp.slice(6);
    } else if (grp.indexOf('CUSTOM:') === 0) {
      var cname = grp.slice(7);
      customMap = {};
      for (var c = 0; c < state.prefs.customCats.length; c++) {
        if (state.prefs.customCats[c].name === cname) {
          var arr = state.prefs.customCats[c].urls || [];
          for (var u = 0; u < arr.length; u++) customMap[arr[u]] = true;
          break;
        }
      }
    }

    var out = [];
    for (var i = 0; i < state.liveChannels.length; i++) {
      var ch = state.liveChannels[i];
      if (grp === 'ADULT_18') {
        if (!ch.isAdult) continue;
      } else {
        if (ch.isAdult) continue;
        if (grp === 'FAV' && !state.favorites['ch:' + ch.url]) continue;
        else if (grp === 'TRADUZIVEIS_PT' && !isTranslatableChannel(ch)) continue;
        else if (grp === 'PORTUGUES_BR' && !isPortugueseChannel(ch)) continue;
        else if (grp === 'STREMIO_TV' && !ch.isStremioTv) continue;
        else if (grp === 'RADIOS_ALL' && !ch.isRadio) continue;
        else if (brandId) {
          if (!ch.brandIds || ch.brandIds.indexOf(brandId) < 0) continue;
        }
        else if (customMap && !customMap[ch.url]) continue;
        else if (grp !== 'ALL' && grp !== 'FAV' && grp !== 'TRADUZIVEIS_PT' && grp !== 'PORTUGUES_BR' && grp !== 'STREMIO_TV' && grp !== 'RADIOS_ALL' && !brandId && !customMap && ch.group !== grp) continue;
      }
      if (q) {
        var nl = ch.nameLower || ch.name.toLowerCase();
        var ns = ch.numStr || String(ch.num);
        if (nl.indexOf(q) < 0 && ns.indexOf(q) < 0) continue;
      }
      out.push(ch);
    }

    if (q && /^\d+$/.test(q)) {
      out.sort(function (a, b) {
        var as = a.numStr || String(a.num);
        var bs = b.numStr || String(b.num);
        var ra = as === q ? 0 : (as.indexOf(q) === 0 ? 1 : 2);
        var rb = bs === q ? 0 : (bs.indexOf(q) === 0 ? 1 : 2);
        if (ra !== rb) return ra - rb;
        return (a.num || 999999) - (b.num || 999999);
      });
    } else if (state.liveSort === 'az') {
      out.sort(function (a, b) { return a.name.localeCompare(b.name); });
    } else if (state.liveSort === 'za') {
      out.sort(function (a, b) { return b.name.localeCompare(a.name); });
    } else if (brandId) {
      out.sort(function (a, b) {
        var sa = a.isSky ? 0 : 1;
        var sb = b.isSky ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return (a.num || 999999) - (b.num || 999999);
      });
    } else if (grp === 'TRADUZIVEIS_PT') {
      out.sort(function (a, b) {
        var ra = translatableChannelRank(a);
        var rb = translatableChannelRank(b);
        if (ra !== rb) return ra - rb;
        return (a.num || 0) - (b.num || 0);
      });
    }

    state.liveFiltered = out;
    state.liveFilterKey = cacheKey;
    return out;
  }

  function updateLivePreviewChrome(ch) {
    var ph = $('livePreviewPlaceholder');
    var hasActive = !!(state.currentPlay && !state.currentPlay.isVod && window.TVPlayer && window.TVPlayer.isPlaying());
    if (ph) {
      ph.className = hasActive ? 'preview-placeholder hidden' : 'preview-placeholder';
    }
    var target = ch || (state.currentPlay && !state.currentPlay.isVod ? state.currentPlay : null);
    if (!target) {
      if ($('livePreviewNum')) $('livePreviewNum').textContent = '';
      if ($('livePreviewLogoWrap')) $('livePreviewLogoWrap').innerHTML = '';
      if ($('livePreviewName')) $('livePreviewName').textContent = 'Previa ao vivo';
      return;
    }
    if ($('livePreviewNum')) $('livePreviewNum').textContent = target.num ? String(target.num) : '';
    if ($('livePreviewLogoWrap')) $('livePreviewLogoWrap').innerHTML = logoHtml(target.logo, target.name);
    if ($('livePreviewName')) $('livePreviewName').textContent = target.name;
    if ($('livePreviewBadge')) $('livePreviewBadge').textContent = target.isRadio ? 'RADIO' : 'AO VIVO';
  }

  function renderLiveEpg(ch) {
    var panel = $('liveEpgPanel');
    if (!panel) return;
    var progs = state.prefs.epgFocused !== false ? getChannelPrograms(ch, 4) : [];
    var offsetH = state.prefs.epgServerTime ? 0 : (parseInt(state.prefs.epgOffsetHours, 10) || 0);
    var html = '';
    if (progs.length > 0) {
      for (var i = 0; i < 4; i++) {
        var p = progs[i];
        if (p) {
          html +=
            '<div class="epg-row' + (i === 0 ? ' now' : '') + '">' +
              '<span class="epg-dot"></span>' +
              '<span class="epg-title">' + esc(p.title || 'Programa ao vivo') + '</span>' +
              '<span class="epg-time">' + fmtTimeMs(p.start, offsetH) + ' - ' + fmtTimeMs(p.stop, offsetH) + '</span>' +
            '</div>';
        } else {
          html +=
            '<div class="epg-row">' +
              '<span class="epg-dot"></span>' +
              '<span class="epg-title">Sem mais horarios na grade</span>' +
              '<span class="epg-time">--:--</span>' +
            '</div>';
        }
      }
    } else if (ch) {
      var rows = [
        { cls: ' now', t: 'Transmissao ao vivo · ' + ch.name, tm: ch.isRadio ? 'RADIO' : 'AO VIVO' },
        { cls: '', t: 'Categoria: ' + (ch.group || 'TV ao Vivo'), tm: ch.num ? ('Canal #' + ch.num) : '--' },
        { cls: '', t: 'Motor: ' + window.TVPlayer.getEngineLabel(false), tm: 'Buffer ' + (state.prefs.bufferSec || 6) + 's' },
        { cls: '', t: 'Sem grade EPG publicada por esta emissora', tm: '--:--' }
      ];
      for (var r = 0; r < rows.length; r++) {
        html +=
          '<div class="epg-row' + rows[r].cls + '">' +
            '<span class="epg-dot"></span>' +
            '<span class="epg-title">' + esc(rows[r].t) + '</span>' +
            '<span class="epg-time">' + esc(rows[r].tm) + '</span>' +
          '</div>';
      }
    } else {
      for (var e = 0; e < 4; e++) {
        html +=
          '<div class="epg-row">' +
            '<span class="epg-dot"></span>' +
            '<span class="epg-title">Selecione um canal para ver a programacao</span>' +
            '<span class="epg-time">--:--</span>' +
          '</div>';
      }
    }
    panel.innerHTML = html;
  }

  function renderLiveView(focusIndex) {
    var isCatsMode = (state.livePaneMode === 'categories');
    var cats = isCatsMode ? buildCategoriesList() : (state.liveCatCache || []);
    var chs = isCatsMode ? (state.liveFiltered || []) : getFilteredChannels();

    var headerTitle = isCatsMode
      ? 'CATEGORIAS'
      : (state.liveGroup === 'ADULT_18' ? '🔒 +18 (ADULTO)'
        : (state.liveGroup === 'STREMIO_TV' ? 'MEUS STREAMINGS (STREMIO)'
          : (state.liveGroup === 'RADIOS_ALL' ? 'RADIOS & PODCASTS'
            : (state.liveGroup === 'ALL' ? 'TUDO'
              : (state.liveGroup === 'FAV' ? 'FAVORITOS'
                : (state.liveGroup === 'TRADUZIVEIS_PT' ? 'CANAIS LEGENDADOS'
                  : (state.liveGroup === 'PORTUGUES_BR' ? 'SO PORTUGUES (BR / PT)'
                    : state.liveGroup.replace(/^(CUSTOM|BRAND):/, ''))))))));
    var headerCount = isCatsMode ? cats.length : chs.length;
    if ($('liveHeaderTitle')) $('liveHeaderTitle').textContent = headerTitle;
    if ($('liveHeaderCount')) $('liveHeaderCount').textContent = fmtNum(headerCount);
    if ($('liveSortTag')) {
      var sLabel = state.liveSort === 'az' ? 'A-Z' : (state.liveSort === 'za' ? 'Z-A' : 'Padrao');
      $('liveSortTag').textContent = 'Ordem: ' + sLabel;
    }

    var listEl = $('liveLeftList');
    if (!listEl) return;

    var html = '';
    if (isCatsMode) {
      $('livePageInfo').textContent = cats.length + ' categorias';
      for (var c = 0; c < cats.length; c++) {
        var cat = cats[c];
        var isAct = (state.liveGroup === cat.id);
        var prefix = cat.isAdultCat ? '🔒 '
          : (cat.id === 'STREMIO_TV' ? '🎬 '
            : (cat.id === 'RADIOS_ALL' ? '📻 '
              : (cat.id === 'FAV' ? '★ '
                : (cat.id === 'TRADUZIVEIS_PT' ? '🌐 '
                  : (cat.id === 'PORTUGUES_BR' ? '🇧🇷 '
                    : (cat.isBrand ? '📺 '
                      : (cat.isPinned ? '📌 ' : (cat.isCustom ? '📁 ' : ''))))))));
        html +=
          '<button class="cat-row focusable' + (isAct ? ' active-cat' : '') + '" data-zone="live" data-cat-id="' + esc(cat.id) + '">' +
            '<span class="cat-row-name">' + prefix + esc(cat.name) + '</span>' +
            '<span class="cat-row-count">' + fmtNum(cat.count) + '</span>' +
          '</button>';
      }
      listEl.innerHTML = html;
    } else {
      var totalPages = Math.max(1, Math.ceil(chs.length / PAGE_SIZE));
      if (state.livePage > totalPages) state.livePage = totalPages;
      if (state.livePage < 1) state.livePage = 1;
      var start = (state.livePage - 1) * PAGE_SIZE;
      var end = Math.min(chs.length, start + PAGE_SIZE);
      $('livePageInfo').textContent = 'Pag. ' + state.livePage + ' / ' + totalPages + ' (' + fmtNum(chs.length) + ')';

      if (chs.length === 0) {
        if (state.liveGroup === 'ADULT_18') {
          html = '<div class="cat-row"><span class="cat-row-name">Nenhum canal +18 encontrado na lista ativa. Adicione sua lista M3U/Xtream ou addon Stremio +18 em Listas ou Integracoes.</span></div>';
        } else if (state.liveGroup && state.liveGroup.indexOf('BRAND:') === 0) {
          html = '<div class="cat-row"><span class="cat-row-name">Emissora ' + esc(state.liveGroup.slice(6)) + ' em amostra — adicione um link .m3u8 autorizado pelo Painel Web.</span></div>';
        } else {
          html = '<div class="cat-row"><span class="cat-row-name">Nenhum canal encontrado nesta categoria.</span></div>';
        }
      } else {
        for (var i = start; i < end; i++) {
          var ch = chs[i];
          var isFav = !!state.favorites['ch:' + ch.url];
          var isPlaying = !!(state.currentPlay && (state.currentPlay.id === ch.id || state.currentPlay.url === ch.url) && !state.currentPlay.isVod);
          html +=
            '<button class="ch-row focusable' + (isPlaying ? ' is-playing' : '') + '" data-zone="live" data-ch-idx="' + i + '">' +
              '<span class="ch-row-num">' + ch.num + '</span>' +
              logoHtml(ch.logo, ch.name) +
              '<span class="ch-row-name">' + esc(ch.name) + '</span>' +
              (isPlaying ? '<span class="ch-row-live-dot"></span>' : '') +
              (ch.isPendingSlot ? '<span class="ch-row-fav" style="font-size:11px;opacity:0.85;">+LINK</span>' : '') +
              (isFav ? '<span class="ch-row-fav">★</span>' : '') +
            '</button>';
        }
      }
      listEl.innerHTML = html;
    }

    var focusCh = state.liveFocusedCh || (state.currentPlay && !state.currentPlay.isVod ? state.currentPlay : (chs[0] || null));
    updateLivePreviewChrome(focusCh);
    renderLiveEpg(focusCh);

    if (typeof focusIndex === 'number') {
      var rows = listEl.querySelectorAll('.focusable');
      if (rows.length > 0) {
        var idx = Math.max(0, Math.min(rows.length - 1, focusIndex));
        setFocus(rows[idx]);
      }
    }
  }

  function resetMediaSubState() {
    state.subFetchToken = (state.subFetchToken || 0) + 1;
    if (state.subClearTimer) { clearTimeout(state.subClearTimer); state.subClearTimer = null; }
    if (state.subFallbackTimer) { clearTimeout(state.subFallbackTimer); state.subFallbackTimer = null; }
    state.audioIdx = -1;
    state.audioTrackCount = 0;
    state.audioLabel = '';
    state.externalSubs = [];
    state.activeSubIdx = -1;
    state.activeSubMode = 'none';
    state.activeSubCues = [];
    state.activeSubLang = '';
    state.activeSubLabel = '';
    state.syncSubIdx = -1;
    state.subOffsetSec = 0;
    if (typeof lastRenderedCue !== 'undefined') lastRenderedCue = '';
    if (typeof lastExternalRawKey !== 'undefined') lastExternalRawKey = '';
    if ($('tvSubOverlay')) $('tvSubOverlay').innerHTML = '';
  }

  function extractChannelDigits(str) {
    var m = String(str || '').replace(/\b(4k|8k|1080p|720p|480p|576i|h265|h264|fhd|uhd|hd|sd|24\/7)\b/gi, ' ').match(/\d+/g);
    return m ? m.join('') : '';
  }

  function channelsMatchForBackup(primaryCh, cand) {
    if (!primaryCh || !cand || !cand.url) return false;
    if (!!cand.isAdult !== !!primaryCh.isAdult) return false;
    if (!!cand.isRadio !== !!primaryCh.isRadio) return false;
    if (primaryCh.tvgId && cand.tvgId) {
      var pBase = String(primaryCh.tvgId).toLowerCase().split('@')[0];
      var cBase = String(cand.tvgId).toLowerCase().split('@')[0];
      if (pBase && cBase && pBase === cBase) return true;
    }
    var n1 = normName(primaryCh.name);
    var n2 = normName(cand.name);
    if (!n1 || !n2) return false;
    if (extractChannelDigits(primaryCh.name) !== extractChannelDigits(cand.name)) return false;
    if (n1 === n2) return true;
    if (n1.length >= 4 && n2.length >= 4 && (n1.indexOf(n2) === 0 || n2.indexOf(n1) === 0)) return true;
    return false;
  }

  function findNextLiveBackup(primaryCh, triedUrls) {
    if (!primaryCh) return null;
    var i, cand;
    // Priority 0: additional streams returned by the same Stremio addon item
    if (primaryCh.isStremioTv && state.stremioTvAltStreams && state.stremioTvAltStreams[primaryCh.url]) {
      var altList = state.stremioTvAltStreams[primaryCh.url];
      for (i = 0; i < altList.length; i++) {
        var altUrl = altList[i];
        if (!altUrl || triedUrls[altUrl]) continue;
        return {
          id: 'st-alt-' + primaryCh.id + '-' + i,
          num: primaryCh.num,
          name: primaryCh.name,
          url: altUrl,
          logo: primaryCh.logo,
          group: primaryCh.group,
          tvgId: primaryCh.tvgId,
          isRadio: !!primaryCh.isRadio,
          isAdult: !!primaryCh.isAdult,
          isStremioTv: true
        };
      }
    }
    // Priority 1: original lista.m3u reserve URL when channel was upgraded to Stremio primary
    if (primaryCh.fallbackM3uUrl && !triedUrls[primaryCh.fallbackM3uUrl]) {
      return {
        id: 'm3u-fb-' + primaryCh.id,
        num: primaryCh.num,
        name: primaryCh.name,
        url: primaryCh.fallbackM3uUrl,
        logo: primaryCh.logo,
        group: primaryCh.group,
        tvgId: primaryCh.tvgId,
        isRadio: !!primaryCh.isRadio,
        isAdult: !!primaryCh.isAdult,
        isBackupMirror: true
      };
    }
    // Priority 2: if playing M3U primary, look in Stremio backup addon channels first
    if (!primaryCh.isStremioTv && state.stremioTvChannels && state.stremioTvChannels.length) {
      for (i = 0; i < state.stremioTvChannels.length; i++) {
        cand = state.stremioTvChannels[i];
        if (!cand || triedUrls[cand.url]) continue;
        if (channelsMatchForBackup(primaryCh, cand)) return cand;
      }
    }
    // Priority 2: verified-online reserve mirror pool (docs/data/backup_mirrors.json)
    if (!primaryCh.isAdult && state.backupMirrorsMap) {
      var bm = state.backupMirrorsMap;
      var pBase = primaryCh.tvgId ? String(primaryCh.tvgId).toLowerCase().split('@')[0] : '';
      var n1 = normName(primaryCh.name);
      var d1 = extractChannelDigits(primaryCh.name);
      var pools = [];
      if (pBase && bm.by_tvg && bm.by_tvg[pBase] && bm.by_tvg[pBase].length) pools.push(bm.by_tvg[pBase]);
      if (n1 && bm.by_name && bm.by_name[n1] && bm.by_name[n1].length) pools.push(bm.by_name[n1]);
      var pIdx, mIdx, item;
      for (pIdx = 0; pIdx < pools.length; pIdx++) {
        for (mIdx = 0; mIdx < pools[pIdx].length; mIdx++) {
          item = pools[pIdx][mIdx];
          if (!item || !item.u || triedUrls[item.u]) continue;
          if (pIdx > 0 && d1 !== String(item.d || '')) continue;
          return {
            id: 'bkp-m-' + primaryCh.id + '-' + pIdx + '-' + mIdx,
            num: primaryCh.num,
            name: item.n || primaryCh.name,
            url: item.u,
            logo: primaryCh.logo,
            group: primaryCh.group,
            tvgId: primaryCh.tvgId,
            isRadio: !!primaryCh.isRadio,
            isAdult: false,
            isBackupMirror: true
          };
        }
      }
    }
    // Priority 3: alternate M3U mirror streams
    if (state.m3uLiveChannels && state.m3uLiveChannels.length) {
      for (i = 0; i < state.m3uLiveChannels.length; i++) {
        cand = state.m3uLiveChannels[i];
        if (!cand || cand.isPendingSlot || triedUrls[cand.url]) continue;
        if (channelsMatchForBackup(primaryCh, cand)) return cand;
      }
    }
    // Priority 4: another Stremio backup channel if primary was already Stremio
    if (primaryCh.isStremioTv && state.stremioTvChannels && state.stremioTvChannels.length) {
      for (i = 0; i < state.stremioTvChannels.length; i++) {
        cand = state.stremioTvChannels[i];
        if (!cand || triedUrls[cand.url]) continue;
        if (channelsMatchForBackup(primaryCh, cand)) return cand;
      }
    }
    return null;
  }

  function tryNextLiveBackup(reason, allowCycle) {
    if (!state.currentPlay || state.currentPlay.isVod || !state.liveFailover) return false;
    var fo = state.liveFailover;
    if (fo.switching) return true;
    var now = Date.now();
    if (reason === 'stream_ended' && fo.lastSwitchAt && (now - fo.lastSwitchAt) < 1500 && fo.attempt >= fo.maxAttempts) {
      return false;
    }
    if (!allowCycle && fo.attempt >= fo.maxAttempts) return false;

    var nextCand = findNextLiveBackup(fo.primaryCh, fo.triedUrls);
    if (!nextCand && allowCycle) {
      if (reason === 'stream_ended' && fo.lastSwitchAt && (now - fo.lastSwitchAt) < 2500) {
        return false;
      }
      fo.triedUrls = {};
      if (state.currentPlay.url) fo.triedUrls[state.currentPlay.url] = true;
      fo.attempt = 0;
      nextCand = findNextLiveBackup(fo.primaryCh, fo.triedUrls);
    }
    if (!nextCand) return false;

    fo.switching = true;
    fo.lastSwitchAt = now;
    fo.attempt++;
    fo.triedUrls[nextCand.url] = true;
    var srcTag = nextCand.isStremioTv
      ? ('Link ' + fo.attempt + ' (Backup Stremio)')
      : (nextCand.isBackupMirror
        ? ('Link ' + fo.attempt + ' (Reserva Online)')
        : ('Link ' + fo.attempt + ' (Alternativo)'));
    fo.sourceLabel = srcTag;

    var msgTxt = (reason === 'manual')
      ? ('🔄 Alternando para ' + srcTag + '...')
      : (reason === 'stream_ended'
        ? ('⚡ Sinal caiu — intercalando para ' + srcTag + '...')
        : ('⚡ Sinal indisponivel — passando para ' + srcTag + '...'));
    showToast(msgTxt);

    if (nextCand.isStremioTv && String(nextCand.url || '').indexOf('stremio://') === 0) {
      resolveStremioTvStream(nextCand, function (resolvedUrl) {
        fo.switching = false;
        if (!resolvedUrl || fo.triedUrls[resolvedUrl]) {
          if (!tryNextLiveBackup(reason, false)) {
            showToast('Nenhum outro link disponivel para ' + fo.primaryCh.name + '.');
          }
          return;
        }
        fo.triedUrls[resolvedUrl] = true;
        playResolvedLiveChannel(nextCand, resolvedUrl, state.playerMode === 'fullscreen', true);
      });
    } else {
      fo.switching = false;
      playResolvedLiveChannel(nextCand, nextCand.url, state.playerMode === 'fullscreen', true);
    }
    return true;
  }

  function startLivePreview(ch, forceFullscreen) {
    if (!ch) return;
    state.liveFailover = {
      primaryCh: ch,
      triedUrls: {},
      attempt: 1,
      maxAttempts: 6,
      lastSwitchAt: Date.now(),
      switching: false,
      sourceLabel: ch.isStremioTv ? 'Link 1 (Stremio)' : (ch.isPendingSlot ? 'Aguardando Link' : 'Link 1 (Principal)')
    };
    state.liveFailover.triedUrls[ch.url] = true;

    if (ch.isPendingSlot) {
      var hitSlot = findNextLiveBackup(ch, state.liveFailover.triedUrls);
      if (hitSlot) {
        var foSlot = state.liveFailover;
        foSlot.attempt = 2;
        foSlot.triedUrls[hitSlot.url] = true;
        foSlot.sourceLabel = hitSlot.isStremioTv ? 'Link 2 (Backup Stremio)' : (hitSlot.isBackupMirror ? 'Link 2 (Reserva Online)' : 'Link 2 (Alternativo)');
        if (hitSlot.isStremioTv && String(hitSlot.url || '').indexOf('stremio://') === 0) {
          showToast('Buscando ' + ch.name + ' no ' + foSlot.sourceLabel + '...');
          resolveStremioTvStream(hitSlot, function (resolvedUrl) {
            if (!resolvedUrl) {
              showToast(ch.name + ' aguardando seu link — suba pelo Painel Web ou Link 2 Backup.');
              return;
            }
            foSlot.triedUrls[resolvedUrl] = true;
            playResolvedLiveChannel(hitSlot, resolvedUrl, forceFullscreen, true);
          });
        } else {
          showToast('Abrindo ' + ch.name + ' via ' + foSlot.sourceLabel + '...');
          playResolvedLiveChannel(hitSlot, hitSlot.url, forceFullscreen, true);
        }
      } else {
        showToast(ch.name + ' aguardando seu link — suba pelo Painel Web ou Link 2 Backup.');
      }
      return;
    }

    if (ch.isStremioTv && String(ch.url || '').indexOf('stremio://') === 0) {
      if (state.stremioTvCache[ch.url]) {
        playResolvedLiveChannel(ch, state.stremioTvCache[ch.url], forceFullscreen, false);
        return;
      }
      showToast('Conectando canal ' + ch.name + '...');
      resolveStremioTvStream(ch, function (resolvedUrl) {
        if (!resolvedUrl) {
          if (!tryNextLiveBackup('stremio_empty', false)) {
            showToast('Canal Stremio sem sinal disponivel no momento.');
          }
          return;
        }
        playResolvedLiveChannel(ch, resolvedUrl, forceFullscreen, false);
      });
      return;
    }
    playResolvedLiveChannel(ch, ch.url, forceFullscreen, false);
  }

  function playResolvedLiveChannel(ch, playUrl, forceFullscreen, isFailover) {
    if (!ch || !playUrl) return;
    if (state.liveFailover) state.liveFailover.triedUrls[playUrl] = true;
    var sameUrl = !!(state.currentPlay && state.currentPlay.url === playUrl && !state.currentPlay.isVod && window.TVPlayer.isPlaying());
    if (!isFailover && sameUrl && !forceFullscreen && state.playerMode === 'preview') {
      promoteToFullscreen();
      return;
    }

    var displayCh = (isFailover && state.liveFailover && state.liveFailover.primaryCh) ? state.liveFailover.primaryCh : ch;
    resetMediaSubState();
    state.hudResText = '';
    state.currentPlay = {
      num: displayCh.num,
      id: displayCh.id,
      name: displayCh.name,
      title: displayCh.name,
      url: playUrl,
      logo: displayCh.logo || ch.logo,
      group: displayCh.group,
      tvgId: displayCh.tvgId || ch.tvgId,
      isRadio: !!displayCh.isRadio,
      isVod: false
    };
    state.liveFocusedCh = state.currentPlay;
    state.playQueue = state.liveFiltered.length > 0 ? state.liveFiltered : state.liveChannels;
    state.playIndex = -1;
    for (var i = 0; i < state.playQueue.length; i++) {
      if (state.playQueue[i].id === displayCh.id || state.playQueue[i].url === displayCh.url) { state.playIndex = i; break; }
    }

    updateLivePreviewChrome(state.currentPlay);
    renderLiveEpg(state.currentPlay);

    if (forceFullscreen) {
      state.playerMode = 'fullscreen';
      state.hudDockOpen = false;
      applyThemeAndPrefs();
      $('playerOverlay').className = 'player-overlay open';
      $('radioStage').className = ch.isRadio ? 'radio-stage open' : 'radio-stage';
      updateHudChrome();
      window.TVPlayer.play(playUrl, { isVod: false, mode: 'fullscreen' });
      showHud(true, false);
      setFocus($('pExpandDockBtn'));
    } else {
      state.playerMode = 'preview';
      applyThemeAndPrefs();
      $('playerOverlay').className = 'player-overlay';
      var rect = getPreviewRect();
      window.TVPlayer.play(playUrl, { isVod: false, mode: 'preview', rect: rect });
      var rows = $('liveLeftList').querySelectorAll('.ch-row');
      for (var r = 0; r < rows.length; r++) {
        var cIdx = parseInt(rows[r].getAttribute('data-ch-idx'), 10);
        var isP = (state.liveFiltered[cIdx] && (state.liveFiltered[cIdx].id === ch.id || state.liveFiltered[cIdx].url === playUrl));
        rows[r].className = 'ch-row focusable' + (isP ? ' is-playing' : '') + (state.focusedEl === rows[r] ? ' focused' : '');
      }
    }
  }

  function promoteToFullscreen() {
    if (!state.currentPlay || !window.TVPlayer.isPlaying()) return;
    state.playerMode = 'fullscreen';
    state.hudDockOpen = false;
    applyThemeAndPrefs();
    window.TVPlayer.setDisplayMode('fullscreen');
    $('playerOverlay').className = 'player-overlay open';
    $('radioStage').className = state.currentPlay.isRadio ? 'radio-stage open' : 'radio-stage';
    updateHudChrome();
    showHud(true, false);
    setFocus($('pExpandDockBtn'));
  }

  function shrinkToPreview() {
    if (!state.currentPlay || state.currentPlay.isVod) {
      closePlayer();
      return;
    }
    state.playerMode = 'preview';
    state.hudDockOpen = false;
    $('playerOverlay').className = 'player-overlay';
    $('radioStage').className = 'radio-stage';
    if (state.activeView !== 'live') {
      state.activeView = 'live';
      showOnlyActiveView();
    }
    applyThemeAndPrefs();
    var rect = getPreviewRect();
    window.TVPlayer.setDisplayMode('preview', rect);
    updateLivePreviewChrome(state.currentPlay);
    renderLiveView();
    var playingRow = document.querySelector('#liveLeftList .ch-row.is-playing') || document.querySelector('#liveLeftList .focusable') || $('livePreviewBox');
    setFocus(playingRow);
  }

  function openVodPlayer(item, queue, queueIdx, startSec) {
    state.liveFailover = null;
    resetMediaSubState();
    state.hudResText = '';
    state.hudDockOpen = true;
    state.currentPlay = {
      title: item.title || item.name || 'Video',
      name: item.title || item.name || 'Video',
      url: item.url,
      logo: item.poster || item.logo || '',
      poster: item.poster || item.logo || '',
      group: item.group || 'VOD',
      nuvioKind: item.nuvioKind || '',
      nuvioStreamId: item.nuvioStreamId || '',
      isVod: true,
      isRadio: false
    };
    state.playQueue = queue || [item];
    state.playIndex = typeof queueIdx === 'number' ? queueIdx : 0;
    state.playerMode = 'fullscreen';
    applyThemeAndPrefs();
    $('playerOverlay').className = 'player-overlay open';
    $('radioStage').className = 'radio-stage';
    updateHudChrome();
    window.TVPlayer.play(item.url, { isVod: true, mode: 'fullscreen', startSec: startSec || 0 });
    if (item.nuvioKind && item.nuvioStreamId) {
      loadSubtitlesForVod(item.nuvioKind, item.nuvioStreamId, item.embeddedSubs || []);
    }
    showHud(true, true);
    setFocus($('pPlayPauseBtn'));
  }

  function closePlayer() {
    if (state.hudTimer) clearTimeout(state.hudTimer);
    state.liveFailover = null;
    state.hudResText = '';
    state.hudDockOpen = false;
    resetMediaSubState();
    window.TVPlayer.stop();
    state.playerMode = 'hidden';
    state.currentPlay = null;
    state.hudVisible = false;
    $('playerOverlay').className = 'player-overlay';
    $('radioStage').className = 'radio-stage';
    $('playerStatus').className = 'player-status';
    if ($('osdActionDock')) $('osdActionDock').className = 'osd-dock';
    if ($('osdVodExtras')) $('osdVodExtras').className = 'osd-vod-extras';
    if ($('tvSubOverlay')) $('tvSubOverlay').className = 'tv-sub-overlay';
    if ($('livePreviewStatus')) $('livePreviewStatus').style.display = 'none';
    applyThemeAndPrefs();
    updateLivePreviewChrome(null);
  }

  function updateHudChrome() {
    var cp = state.currentPlay;
    if (!cp) return;
    $('hudTitle').textContent = cp.title || cp.name || 'Canal';
    var resTxt = state.hudResText || (window.TVPlayer.getVideoResolution ? window.TVPlayer.getVideoResolution() : '');
    if ($('hudResolution')) $('hudResolution').textContent = resTxt;
    var subLbl = cp.group || (cp.isVod ? 'VOD' : '');
    if (!cp.isVod && state.liveFailover && state.liveFailover.sourceLabel) {
      subLbl = subLbl ? (subLbl + ' · ' + state.liveFailover.sourceLabel) : state.liveFailover.sourceLabel;
    }
    if ($('hudSub')) $('hudSub').textContent = subLbl;
    $('hudLogoWrap').innerHTML = logoHtml(cp.logo || cp.poster, cp.title || cp.name);
    if ($('hudLiveBadge')) {
      $('hudLiveBadge').textContent = cp.isVod ? 'VOD' : (cp.isRadio ? 'RADIO' : 'AO VIVO');
    }
    if ($('hudClock')) $('hudClock').textContent = fmtClock(!!state.prefs.clock12h);
    if ($('hudSyncBadge')) {
      var hasSync = !!(state.syncConnected && state.syncRoom);
      $('hudSyncBadge').style.display = hasSync ? 'inline-block' : 'none';
      $('hudSyncBadge').textContent = hasSync ? ('Sync: ' + state.syncRoom) : 'Sync Off';
      $('hudSyncBadge').className = hasSync ? 'hud-sync-pill' : 'hud-sync-pill off';
    }

    if ($('pPrevLbl')) $('pPrevLbl').textContent = cp.isVod ? 'Voltar 15s' : 'Canal anterior';
    if ($('pNextLbl')) $('pNextLbl').textContent = cp.isVod ? 'Avançar 15s' : 'Próximo canal';

    var isFav = !!(state.favorites[(cp.isVod ? 'vod:' : 'ch:') + cp.url]);
    if ($('pFavBtn')) {
      $('pFavBtn').className = 'osd-dock-btn focusable' + (isFav ? ' is-active' : '') + (state.focusedEl === $('pFavBtn') ? ' focused' : '');
    }
    if ($('pFavLbl')) $('pFavLbl').textContent = isFav ? 'Favorito ★' : 'Favoritos';

    if ($('pAspectLbl')) {
      var aLbl = window.TVPlayer.getAspectLabel ? window.TVPlayer.getAspectLabel() : 'Ajustar';
      $('pAspectLbl').textContent = (aLbl && aLbl !== 'Original') ? aLbl : 'Ajustar';
    }

    if ($('pAudioLbl')) {
      $('pAudioLbl').textContent = state.audioLabel ? state.audioLabel : 'Áudio';
    }
    if ($('pSubLbl')) {
      var isTranslating = state.activeSubMode !== 'none' && shouldTranslateSub(state.activeSubLang);
      $('pSubLbl').textContent = state.activeSubMode !== 'none' && state.activeSubLabel
        ? (isTranslating ? 'Leg. PT-BR' : state.activeSubLabel)
        : 'Legenda';
    }
    if ($('pSubBtn')) {
      $('pSubBtn').className = 'osd-dock-btn focusable' + (state.activeSubMode !== 'none' ? ' is-active' : '') + (state.focusedEl === $('pSubBtn') ? ' focused' : '');
    }

    if ($('pTransBtn')) {
      $('pTransBtn').textContent = state.prefs.autoTranslateSubs !== false ? '🌐 Trad. PT ✓' : '🌐 Trad. Off';
    }
    if ($('pSubSyncBtn')) {
      var off = state.subOffsetSec || 0;
      $('pSubSyncBtn').style.display = state.activeSubMode === 'external' ? 'inline-block' : 'none';
      $('pSubSyncBtn').textContent = '⏱ ' + (off >= 0 ? '+' : '') + off.toFixed(1) + 's';
    }
    if ($('pPlayPauseBtn')) {
      $('pPlayPauseBtn').textContent = window.TVPlayer.isPaused() ? '▶ Continuar' : '⏸ Pausar';
    }

    var epgNowEl = $('hudEpgNow');
    var epgNextEl = $('hudEpgNext');
    var fillEl = $('hudProgressFill');
    if (cp.isVod) {
      if (epgNowEl) epgNowEl.textContent = cp.title || '';
      if (epgNextEl) epgNextEl.textContent = fmtSeconds(window.TVPlayer.getCurrentTimeSec());
      if (fillEl) fillEl.style.width = fillEl.style.width || '0%';
    } else {
      var progs = getChannelPrograms(cp, 2);
      var p0 = progs[0] || null;
      var p1 = progs[1] || null;
      if (epgNowEl) {
        epgNowEl.textContent = p0 ? (fmtTimeMs(p0.start) + '  ' + p0.title) : 'Transmissão ao vivo';
      }
      if (epgNextEl) {
        epgNextEl.textContent = p1 ? (fmtTimeMs(p1.start) + '  ' + p1.title) : '';
      }
      if (fillEl) {
        if (p0 && p0.stop > p0.start) {
          var nowMs = Date.now();
          var livePct = Math.max(0, Math.min(100, Math.round(((nowMs - p0.start) / (p0.stop - p0.start)) * 100)));
          fillEl.style.width = livePct + '%';
        } else {
          fillEl.style.width = '100%';
        }
      }
    }

    if (cp.isRadio) {
      $('radioStageLogoWrap').innerHTML = logoHtml(cp.logo, cp.name);
      $('radioStageTitle').textContent = cp.name;
      $('radioStageSub').textContent = cp.group || 'Radio ao vivo';
    }
  }

  function showHud(autoHide, expandDock) {
    if (typeof expandDock === 'boolean') {
      state.hudDockOpen = expandDock;
    }
    state.hudVisible = true;
    $('playerHud').className = 'player-hud visible';
    var dockEl = $('osdActionDock');
    var extraEl = $('osdVodExtras');
    var icoEl = $('pExpandIco');
    if (dockEl) dockEl.className = state.hudDockOpen ? 'osd-dock open' : 'osd-dock';
    var showExtras = state.hudDockOpen && !!(state.currentPlay && (state.currentPlay.isVod || state.activeSubMode === 'external'));
    if (extraEl) extraEl.className = showExtras ? 'osd-vod-extras open' : 'osd-vod-extras';
    if (icoEl) icoEl.textContent = state.hudDockOpen ? '↑' : '↓';
    if ($('tvSubOverlay')) {
      $('tvSubOverlay').className = state.hudDockOpen ? 'tv-sub-overlay hud-up-dock' : 'tv-sub-overlay hud-up';
    }
    if (state.hudTimer) clearTimeout(state.hudTimer);
    if (autoHide !== false) {
      state.hudTimer = setTimeout(function () {
        state.hudVisible = false;
        state.hudDockOpen = false;
        $('playerHud').className = 'player-hud';
        if (dockEl) dockEl.className = 'osd-dock';
        if (extraEl) extraEl.className = 'osd-vod-extras';
        if (icoEl) icoEl.textContent = '↓';
        if ($('tvSubOverlay')) $('tvSubOverlay').className = 'tv-sub-overlay';
      }, state.hudDockOpen ? 7500 : 5200);
    }
  }

  function stepPlayer(delta) {
    if (!state.playQueue || state.playQueue.length === 0) return;
    var nextIdx = (state.playIndex + delta + state.playQueue.length) % state.playQueue.length;
    var nextItem = state.playQueue[nextIdx];
    if (!nextItem) return;
    state.playIndex = nextIdx;
    if (state.currentPlay && state.currentPlay.isVod) {
      openVodPlayer(nextItem, state.playQueue, nextIdx, 0);
    } else {
      startLivePreview(nextItem, state.playerMode === 'fullscreen');
    }
  }

  function toggleFavForChannel(ch) {
    if (!ch || !ch.url) return;
    var key = 'ch:' + ch.url;
    var added = false;
    if (state.favorites[key]) {
      delete state.favorites[key];
      showToast('Removido dos Favoritos: ' + ch.name);
    } else {
      state.favorites[key] = { title: ch.name, url: ch.url, logo: ch.logo, group: ch.group, isRadio: !!ch.isRadio };
      added = true;
      showToast('Adicionado aos Favoritos: ' + ch.name);
    }
    saveFavs();
    if (state.activeView === 'live') {
      if (state.liveGroup === 'FAV') {
        renderLiveView();
      } else {
        // Update favorite star in-place for zero-lag TV UI
        var rows = $('liveLeftList').querySelectorAll('.ch-row');
        for (var i = 0; i < rows.length; i++) {
          var idx = parseInt(rows[i].getAttribute('data-ch-idx'), 10);
          if (state.liveFiltered[idx] && state.liveFiltered[idx].url === ch.url) {
            var oldStar = rows[i].querySelector('.ch-row-fav');
            if (added && !oldStar) {
              var sp = document.createElement('span');
              sp.className = 'ch-row-fav';
              sp.textContent = '★';
              rows[i].appendChild(sp);
            } else if (!added && oldStar) {
              oldStar.parentNode.removeChild(oldStar);
            }
          }
        }
      }
    }
    if (state.playerMode === 'fullscreen') updateHudChrome();
  }

  // =========================================================
  // NUVIO LIBRARY ENGINE (STREMIO/NUVIO ADDON PROTOCOL · ES5)
  // =========================================================
  function isLocalHostOrIp(host) {
    var h = String(host || '').toLowerCase();
    return h === 'localhost' || h.indexOf('127.') === 0 || h.indexOf('192.168.') === 0 ||
      h.indexOf('10.') === 0 || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
  }

  function normalizeManifestUrl(raw) {
    var u = String(raw || '').replace(/^\s+|\s+$/g, '');
    if (!u) return '';
    if (u.indexOf('stremio://') === 0 || u.indexOf('nuvio://') === 0) {
      var rest = u.replace(/^(stremio|nuvio):\/\//i, '');
      var hostPart = rest.split('/')[0].split(':')[0];
      u = (isLocalHostOrIp(hostPart) ? 'http://' : 'https://') + rest;
    } else if (!/^https?:\/\//i.test(u)) {
      var hp = u.split('/')[0].split(':')[0];
      u = (isLocalHostOrIp(hp) ? 'http://' : 'https://') + u;
    }
    var qIdx = u.indexOf('?');
    var hashIdx = u.indexOf('#');
    var cut = qIdx >= 0 ? qIdx : (hashIdx >= 0 ? hashIdx : u.length);
    var pathPart = u.slice(0, cut);
    var tailPart = u.slice(cut);
    if (!/\.json$/i.test(pathPart)) {
      pathPart = pathPart.replace(/\/+$/, '') + '/manifest.json';
    }
    return pathPart + tailPart;
  }

  function addonBaseUrl(manifestUrl) {
    var clean = String(manifestUrl || '').split('?')[0].split('#')[0];
    return clean.replace(/\/manifest\.json$/i, '').replace(/\/+$/, '');
  }

  function addonHasResource(addon, resName, typeName) {
    var resources = (addon && addon.resources) || [];
    for (var i = 0; i < resources.length; i++) {
      var r = resources[i];
      if (typeof r === 'string') {
        if (r === resName) {
          if (!typeName || !addon.types || addon.types.indexOf(typeName) >= 0) return true;
        }
      } else if (r && r.name === resName) {
        if (!typeName || !r.types || r.types.indexOf(typeName) >= 0) return true;
      }
    }
    return false;
  }

  function addonMatchesId(addon, resName, typeName, itemId) {
    if (!addonHasResource(addon, resName, typeName)) return false;
    var resources = (addon && addon.resources) || [];
    var prefixes = null;
    for (var i = 0; i < resources.length; i++) {
      var r = resources[i];
      if (r && typeof r === 'object' && r.name === resName && (!typeName || !r.types || r.types.indexOf(typeName) >= 0)) {
        if (Array.isArray(r.idPrefixes) && r.idPrefixes.length > 0) prefixes = r.idPrefixes;
        break;
      }
    }
    if (!prefixes && Array.isArray(addon.idPrefixes) && addon.idPrefixes.length > 0) prefixes = addon.idPrefixes;
    if (!prefixes) return true;
    var sid = String(itemId || '');
    for (var p = 0; p < prefixes.length; p++) {
      if (sid.indexOf(prefixes[p]) === 0) return true;
    }
    return false;
  }

  function translateNuvioGenre(genresArr) {
    var arr = Array.isArray(genresArr) ? genresArr : (genresArr ? [genresArr] : []);
    for (var i = 0; i < arr.length; i++) {
      var raw = String(arr[i] || '').trim();
      if (NUVIO_GENRE_PT[raw]) return NUVIO_GENRE_PT[raw];
      if (raw) return raw;
    }
    return 'Geral';
  }

  function translateNuvioGenresAll(genresArr) {
    var arr = Array.isArray(genresArr) ? genresArr : (genresArr ? [genresArr] : []);
    var seen = {}, out = [];
    for (var i = 0; i < arr.length; i++) {
      var raw = String(arr[i] || '').trim();
      if (!raw) continue;
      var pt = NUVIO_GENRE_PT[raw] || raw;
      if (!seen[pt]) { seen[pt] = true; out.push(pt); }
    }
    return out;
  }

  function mapNuvioMetaToItem(meta, kind, addon, bucketKey) {
    var mid = String((meta && meta.id) || '');
    var rawGenres = (meta && (meta.genres || meta.genre)) || [];
    var yr = String((meta && (meta.releaseInfo || meta.year)) || '');
    var ratingNum = (meta && meta.imdbRating) ? String(meta.imdbRating) : '';
    var genresPt = translateNuvioGenresAll(rawGenres);
    var adUrl = String((addon && addon.url) || '').toLowerCase();
    var badge = (addon && (addon.id === 'com.linvo.cinemeta' || adUrl.indexOf('strem') >= 0)) ? 'STREMIO' : 'NUVIO';
    return {
      id: 'nuvio:' + kind + ':' + mid,
      isNuvio: true,
      nuvioId: mid,
      imdbId: /^tt\d+/i.test(mid) ? mid : '',
      title: (meta && meta.name) || 'Sem titulo',
      name: (meta && meta.name) || 'Sem titulo',
      poster: (meta && meta.poster) || FALLBACK_POSTER,
      background: (meta && meta.background) || '',
      synopsis: (meta && meta.description) || '',
      description: (meta && meta.description) || '',
      year: yr,
      genre: genresPt.length ? genresPt[0] : translateNuvioGenre(rawGenres),
      genres: Array.isArray(rawGenres) ? rawGenres : (rawGenres ? [rawGenres] : []),
      genresPt: genresPt,
      catalogBuckets: bucketKey ? [bucketKey] : [],
      sourceBadge: badge,
      rating: ratingNum ? ('IMDb ' + ratingNum) : '',
      imdbRating: ratingNum,
      runtime: (meta && meta.runtime) || '',
      addonBase: addonBaseUrl(addon.url),
      addonId: (addon && addon.id) || '',
      addonName: (addon && (addon.name || addon.id)) || 'Addon',
      url: '',
      seasons: []
    };
  }

  function mergeUniqueNuvio(targetArr, incoming) {
    var byId = {};
    for (var i = 0; i < targetArr.length; i++) byId[targetArr[i].nuvioId] = targetArr[i];
    var added = 0;
    for (var j = 0; j < incoming.length; j++) {
      var inc = incoming[j];
      var ex = byId[inc.nuvioId];
      if (!ex) {
        byId[inc.nuvioId] = inc;
        targetArr.push(inc);
        added++;
      } else {
        if (!Array.isArray(ex.catalogBuckets)) ex.catalogBuckets = [];
        var ib = inc.catalogBuckets || [];
        for (var b = 0; b < ib.length; b++) {
          if (ex.catalogBuckets.indexOf(ib[b]) < 0) ex.catalogBuckets.push(ib[b]);
        }
        if (!Array.isArray(ex.genresPt)) ex.genresPt = [];
        var ig = inc.genresPt || [];
        for (var g = 0; g < ig.length; g++) {
          if (ex.genresPt.indexOf(ig[g]) < 0) ex.genresPt.push(ig[g]);
        }
        if ((!ex.genre || ex.genre === 'Geral') && ig.length) ex.genre = ig[0];
        if (!ex.poster || ex.poster === FALLBACK_POSTER) { if (inc.poster) ex.poster = inc.poster; }
        if (!ex.imdbRating && inc.imdbRating) { ex.imdbRating = inc.imdbRating; ex.rating = inc.rating; }
      }
    }
    return added;
  }

  function rerenderCatalogPreservingFocus(kind) {
    var viewName = kind === 'series' ? 'series' : 'movies';
    if (state.activeView !== viewName) return;
    var fEl = state.focusedEl;
    var fId = fEl ? fEl.getAttribute('data-detail-id') : '';
    var fGrid = fEl ? fEl.getAttribute('data-grid-idx') : null;
    var catAttr = kind === 'series' ? 'data-scat' : 'data-mcat';
    var fCat = (fEl && fEl.hasAttribute(catAttr)) ? fEl.getAttribute(catAttr) : null;
    if (kind === 'series') renderSeriesView();
    else renderMoviesView();
    var container = $(kind === 'series' ? 'seriesGrid' : 'moviesGrid');
    if (fId && container) {
      var cards = container.querySelectorAll('[data-detail-id]');
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].getAttribute('data-detail-id') === fId) { setFocus(cards[i]); return; }
      }
    }
    if (fGrid !== null && container) {
      var same = container.querySelector('[data-grid-idx="' + fGrid + '"]');
      if (same) { setFocus(same); return; }
    }
    if (fCat !== null) {
      var side = $(kind === 'series' ? 'seriesCatList' : 'movieCatList');
      if (side) {
        var rows = side.querySelectorAll('.vod-cat-row');
        for (var c = 0; c < rows.length; c++) {
          if (rows[c].getAttribute(catAttr) === fCat) { setFocus(rows[c]); return; }
        }
      }
    }
  }

  function mergeAddonIntoPrefs(manifest, url, builtinFlag) {
    var newAddon = {
      id: String(manifest.id),
      name: String(manifest.name),
      url: url,
      enabled: true,
      builtin: !!builtinFlag,
      resources: Array.isArray(manifest.resources) ? manifest.resources : ['catalog', 'meta', 'stream'],
      types: Array.isArray(manifest.types) ? manifest.types : ['movie', 'series'],
      idPrefixes: Array.isArray(manifest.idPrefixes) ? manifest.idPrefixes : null,
      catalogs: Array.isArray(manifest.catalogs) ? manifest.catalogs : []
    };
    var replaced = false;
    for (var i = 0; i < state.prefs.nuvioAddons.length; i++) {
      if (state.prefs.nuvioAddons[i].url === url || state.prefs.nuvioAddons[i].id === newAddon.id) {
        if (state.prefs.nuvioAddons[i].builtin) newAddon.builtin = true;
        state.prefs.nuvioAddons[i] = newAddon;
        replaced = true;
        break;
      }
    }
    if (!replaced) state.prefs.nuvioAddons.push(newAddon);
    return newAddon;
  }

  function installNuvioAddonFromUrl(rawUrl, cb) {
    var url = normalizeManifestUrl(rawUrl);
    if (!url) { if (cb) cb('Informe a URL do manifest.json'); return; }
    httpGetText(url, function (txt) {
      var manifest = null;
      try { manifest = JSON.parse(txt); } catch (e) { manifest = null; }
      if (!manifest || !manifest.id || !manifest.name) {
        if (cb) cb('Manifesto JSON invalido (sem id ou name).');
        return;
      }
      var newAddon = mergeAddonIntoPrefs(manifest, url, false);
      state.prefs.useNuvio = true;
      savePrefs();
      syncNuvioLibrary(true);
      syncStremioTvChannels();
      if (cb) cb(null, newAddon);
    }, function (err) {
      if (cb) cb('Falha ao conectar no addon: ' + err);
    });
  }

  function importStremioAccountAddons(email, password, cb) {
    if (!email || !password) { if (cb) cb('Informe e-mail e senha da conta Stremio.'); return; }
    state.stremioImporting = true;
    state.nuvioSyncStatus = 'Conectando na conta Stremio...';
    if (state.activeView === 'settings') renderSettingsDetail();
    httpPostJson('https://api.strem.io/api/login', { type: 'Auth', email: email, password: password }, function (loginTxt) {
      var loginObj = null;
      try { loginObj = JSON.parse(loginTxt); } catch (e) { loginObj = null; }
      var authKey = loginObj && loginObj.result && loginObj.result.authKey;
      if (!authKey) {
        state.stremioImporting = false;
        var lErr = (loginObj && loginObj.error && loginObj.error.message) || 'Login Stremio recusado.';
        state.nuvioSyncStatus = 'Erro Stremio: ' + lErr;
        if (cb) cb(lErr);
        return;
      }
      httpPostJson('https://api.strem.io/api/addonCollectionGet', { type: 'AddonCollectionGet', authKey: authKey, update: true }, function (colTxt) {
        state.stremioImporting = false;
        var colObj = null;
        try { colObj = JSON.parse(colTxt); } catch (e) { colObj = null; }
        var list = colObj && colObj.result && Array.isArray(colObj.result.addons) ? colObj.result.addons : null;
        if (!list) {
          var cErr = (colObj && colObj.error && colObj.error.message) || 'Nao foi possivel ler addons da conta Stremio.';
          state.nuvioSyncStatus = 'Erro Stremio: ' + cErr;
          if (cb) cb(cErr);
          return;
        }
        var imported = 0;
        for (var i = 0; i < list.length; i++) {
          var entry = list[i];
          var m = entry && entry.manifest;
          var tUrl = normalizeManifestUrl(entry && entry.transportUrl);
          if (!m || !m.id || !tUrl) continue;
          if (m.id === 'org.stremio.watchhub' || m.id === 'org.stremio.local') continue;
          mergeAddonIntoPrefs(m, tUrl, m.id === 'com.linvo.cinemeta');
          imported++;
        }
        state.prefs.useNuvio = true;
        savePrefs();
        syncNuvioLibrary(true);
        syncStremioTvChannels();
        if (cb) cb(null, imported);
      }, function (err) {
        state.stremioImporting = false;
        state.nuvioSyncStatus = 'Erro ao buscar addons Stremio: ' + err;
        if (cb) cb('Erro ao buscar addons Stremio: ' + err);
      });
    }, function (err) {
      state.stremioImporting = false;
      state.nuvioSyncStatus = 'Erro no login Stremio: ' + err;
      if (cb) cb('Erro no login Stremio: ' + err);
    });
  }

  function findEnglishGenreForPt(ptName) {
    for (var i = 0; i < STREMIO_GENRE_LIST.length; i++) {
      if (STREMIO_GENRE_LIST[i].pt === ptName) return STREMIO_GENRE_LIST[i].eng;
    }
    return '';
  }

  function syncNuvioGenreFeeds() {
    if (!state.prefs.useNuvio || state.genresSynced) return;
    state.genresSynced = true;
    var cinemetaAddon = null;
    var addons = state.prefs.nuvioAddons || [];
    for (var i = 0; i < addons.length; i++) {
      if (addons[i] && addons[i].id === 'com.linvo.cinemeta' && addons[i].enabled !== false) { cinemetaAddon = addons[i]; break; }
    }
    if (!cinemetaAddon) return;
    var base = addonBaseUrl(cinemetaAddon.url);
    var feedGenres = ['Action', 'Comedy', 'Drama', 'Animation', 'Horror', 'Sci-Fi'];
    var kinds = ['movie', 'series'];
    var jobs = [];
    for (var ki = 0; ki < kinds.length; ki++) {
      for (var gi = 0; gi < feedGenres.length; gi++) {
        var eng = feedGenres[gi];
        var pt = NUVIO_GENRE_PT[eng] || eng;
        jobs.push({
          addon: cinemetaAddon,
          kind: kinds[ki],
          pt: pt,
          bucketKey: 'genre:' + pt,
          url: base + '/catalog/' + kinds[ki] + '/top/genre=' + encodeURIComponent(eng) + '.json'
        });
      }
    }
    var done = 0, addedM = 0, addedS = 0, nextIdx = 0, active = 0, MAX_CONC = 2;
    function finishJob() {
      done++;
      active--;
      if (done >= jobs.length) {
        if (addedM > 0 || addedS > 0) {
          updateHomeCounters();
          if (state.activeView === 'movies') rerenderCatalogPreservingFocus('movie');
          else if (state.activeView === 'series') rerenderCatalogPreservingFocus('series');
        }
        return;
      }
      runNext();
    }
    function runNext() {
      while (active < MAX_CONC && nextIdx < jobs.length) {
        active++;
        (function (job) {
          httpGetText(job.url, function (txt) {
            try {
              var data = JSON.parse(txt);
              var metas = (data && Array.isArray(data.metas)) ? data.metas : [];
              var mapped = [];
              for (var m = 0; m < metas.length; m++) {
                if (!metas[m] || !metas[m].id) continue;
                var item = mapNuvioMetaToItem(metas[m], job.kind, job.addon, job.bucketKey);
                if (item.genresPt.indexOf(job.pt) < 0) item.genresPt.push(job.pt);
                mapped.push(item);
              }
              if (job.kind === 'movie') addedM += mergeUniqueNuvio(state.nuvioMovies, mapped);
              else addedS += mergeUniqueNuvio(state.nuvioSeries, mapped);
            } catch (e) {}
            finishJob();
          }, finishJob);
        })(jobs[nextIdx++]);
      }
    }
    runNext();
  }

  function syncNuvioLibrary(forceReset) {
    state.nuvioInitialized = true;
    if (!state.prefs.useNuvio) {
      state.nuvioMovies = [];
      state.nuvioSeries = [];
      state.nuvioSearchMovies = null;
      state.nuvioSearchSeries = null;
      state.nuvioSyncStatus = 'Biblioteca Nuvio & Stremio desativada.';
      state.nuvioLoading = false;
      updateHomeCounters();
      if (state.activeView === 'movies') renderMoviesView();
      else if (state.activeView === 'series') renderSeriesView();
      else if (state.activeView === 'settings') renderSettingsDetail();
      return;
    }

    if (forceReset) {
      state.nuvioMovies = [];
      state.nuvioSeries = [];
      state.nuvioMovieSkip = 0;
      state.nuvioSeriesSkip = 0;
      state.nuvioGenreSkips = {};
      state.genresSynced = false;
      state.nuvioMetaCache = {};
      state.nuvioStreamCache = {};
    }

    var jobs = [];
    var addons = state.prefs.nuvioAddons || [];
    for (var i = 0; i < addons.length; i++) {
      var a = addons[i];
      if (!a || a.enabled === false) continue;
      if (!a.catalogs || !a.catalogs.length) continue;
      var base = addonBaseUrl(a.url);
      var mCount = 0, sCount = 0;
      for (var c = 0; c < a.catalogs.length; c++) {
        var cat = a.catalogs[c];
        if (!cat || !cat.id || !cat.type) continue;
        var bKey = a.id === 'com.linvo.cinemeta' ? cat.id : ('addon:' + a.id + ':' + cat.id);
        if (cat.type === 'movie' && mCount < 3) {
          mCount++;
          jobs.push({ addon: a, kind: 'movie', bucketKey: bKey, url: base + '/catalog/movie/' + encodeURIComponent(cat.id) + '.json' });
        } else if (cat.type === 'series' && sCount < 3) {
          sCount++;
          jobs.push({ addon: a, kind: 'series', bucketKey: bKey, url: base + '/catalog/series/' + encodeURIComponent(cat.id) + '.json' });
        }
      }
    }

    if (jobs.length === 0) {
      state.nuvioSyncStatus = 'Nenhum catalogo Nuvio/Stremio habilitado.';
      state.nuvioLoading = false;
      if (state.activeView === 'settings') renderSettingsDetail();
      return;
    }

    state.nuvioLoading = true;
    state.nuvioSyncStatus = 'Sincronizando ' + jobs.length + ' catalogos Nuvio & Stremio...';
    var done = 0;
    var okCount = 0;

    function checkDone() {
      done++;
      if (done < jobs.length) return;
      state.nuvioLoading = false;
      state.nuvioSyncStatus = okCount > 0
        ? ('Sincronizado: ' + fmtNum(state.nuvioMovies.length) + ' filmes · ' + fmtNum(state.nuvioSeries.length) + ' series (' + okCount + '/' + jobs.length + ' catalogos)')
        : 'Nao foi possivel carregar os catalogos Nuvio/Stremio agora.';
      updateHomeCounters();
      if (state.activeView === 'movies') rerenderCatalogPreservingFocus('movie');
      else if (state.activeView === 'series') rerenderCatalogPreservingFocus('series');
      else if (state.activeView === 'settings' && (state.settingsSection === 'integrations' || state.settingsSection === 'info')) {
        renderSettingsDetail();
      }
      if (state.activeView === 'movies' || state.activeView === 'series') {
        syncNuvioGenreFeeds();
      }
    }

    for (var j = 0; j < jobs.length; j++) {
      (function (job) {
        httpGetText(job.url, function (txt) {
          try {
            var data = JSON.parse(txt);
            var metas = (data && Array.isArray(data.metas)) ? data.metas : [];
            var mapped = [];
            for (var m = 0; m < metas.length; m++) {
              if (metas[m] && metas[m].id) mapped.push(mapNuvioMetaToItem(metas[m], job.kind, job.addon, job.bucketKey));
            }
            if (job.kind === 'movie') mergeUniqueNuvio(state.nuvioMovies, mapped);
            else mergeUniqueNuvio(state.nuvioSeries, mapped);
            okCount++;
          } catch (e) {}
          checkDone();
        }, function () { checkDone(); });
      })(jobs[j]);
    }
  }

  function loadMoreNuvio(kind, railKey) {
    if (!state.prefs.useNuvio) return;
    var addons = state.prefs.nuvioAddons || [];
    var jobs = [];
    var rk = String(railKey || '');
    var skipKey = kind + ':' + (rk || 'all');
    var skip = (state.nuvioGenreSkips[skipKey] || 0) + 50;
    state.nuvioGenreSkips[skipKey] = skip;

    if (rk.indexOf('genre:') === 0) {
      var ptName = rk.slice(6);
      var engName = findEnglishGenreForPt(ptName);
      var cinAddon = null;
      for (var ca = 0; ca < addons.length; ca++) {
        if (addons[ca] && addons[ca].id === 'com.linvo.cinemeta') { cinAddon = addons[ca]; break; }
      }
      if (engName && cinAddon) {
        jobs.push({
          addon: cinAddon,
          pt: ptName,
          bucketKey: rk,
          url: addonBaseUrl(cinAddon.url) + '/catalog/' + kind + '/top/genre=' + encodeURIComponent(engName) + '/skip=' + skip + '.json'
        });
      }
    } else if (rk === 'top' || rk === 'year' || rk === 'imdbRating') {
      for (var ci = 0; ci < addons.length; ci++) {
        if (addons[ci] && addons[ci].id === 'com.linvo.cinemeta' && addons[ci].enabled !== false) {
          jobs.push({
            addon: addons[ci],
            bucketKey: rk,
            url: addonBaseUrl(addons[ci].url) + '/catalog/' + kind + '/' + encodeURIComponent(rk) + '/skip=' + skip + '.json'
          });
          break;
        }
      }
    } else if (rk.indexOf('addon:') === 0) {
      var parts = rk.split(':');
      var targetAdId = parts[1];
      var targetCatId = parts.slice(2).join(':');
      for (var ai = 0; ai < addons.length; ai++) {
        if (addons[ai] && addons[ai].id === targetAdId && addons[ai].enabled !== false) {
          jobs.push({
            addon: addons[ai],
            bucketKey: rk,
            url: addonBaseUrl(addons[ai].url) + '/catalog/' + kind + '/' + encodeURIComponent(targetCatId) + '/skip=' + skip + '.json'
          });
          break;
        }
      }
    }

    if (jobs.length === 0) {
      if (kind === 'movie') state.nuvioMovieSkip += 50;
      else state.nuvioSeriesSkip += 50;
      var genSkip = kind === 'movie' ? state.nuvioMovieSkip : state.nuvioSeriesSkip;
      for (var i = 0; i < addons.length; i++) {
        var a = addons[i];
        if (!a || a.enabled === false || !a.catalogs) continue;
        for (var c = 0; c < a.catalogs.length; c++) {
          var cat = a.catalogs[c];
          if (cat && cat.type === kind && cat.id) {
            var bKey = a.id === 'com.linvo.cinemeta' ? cat.id : ('addon:' + a.id + ':' + cat.id);
            jobs.push({ addon: a, bucketKey: bKey, url: addonBaseUrl(a.url) + '/catalog/' + kind + '/' + encodeURIComponent(cat.id) + '/skip=' + genSkip + '.json' });
            break;
          }
        }
      }
    }

    if (!jobs.length) { showToast('Nenhum catalogo Nuvio/Stremio ativo.'); return; }
    showToast('Carregando mais ' + (kind === 'movie' ? 'filmes' : 'series') + '...');
    var done = 0, totalAdded = 0;
    for (var j = 0; j < jobs.length; j++) {
      (function (job) {
        httpGetText(job.url, function (txt) {
          try {
            var data = JSON.parse(txt);
            var metas = (data && Array.isArray(data.metas)) ? data.metas : [];
            var mapped = [];
            for (var m = 0; m < metas.length; m++) {
              if (!metas[m] || !metas[m].id) continue;
              var item = mapNuvioMetaToItem(metas[m], kind, job.addon, job.bucketKey);
              if (job.pt && item.genresPt.indexOf(job.pt) < 0) item.genresPt.push(job.pt);
              mapped.push(item);
            }
            if (kind === 'movie') totalAdded += mergeUniqueNuvio(state.nuvioMovies, mapped);
            else totalAdded += mergeUniqueNuvio(state.nuvioSeries, mapped);
          } catch (e) {}
          done++;
          if (done >= jobs.length) {
            updateHomeCounters();
            rerenderCatalogPreservingFocus(kind);
            showToast(totalAdded > 0 ? ('+' + totalAdded + ' novos titulos carregados!') : 'Sem novos titulos nesta pagina.');
          }
        }, function () {
          done++;
          if (done >= jobs.length) showToast('Fim dos resultados.');
        });
      })(jobs[j]);
    }
  }

  function searchNuvioRemote(kind, query) {
    if (!state.prefs.useNuvio) return;
    var q = String(query || '').trim();
    if (q.length < 3) {
      if (kind === 'movie') state.nuvioSearchMovies = null;
      else state.nuvioSearchSeries = null;
      return;
    }
    var addons = state.prefs.nuvioAddons || [];
    var jobs = [];
    for (var i = 0; i < addons.length; i++) {
      var a = addons[i];
      if (!a || a.enabled === false || !a.catalogs) continue;
      for (var c = 0; c < a.catalogs.length; c++) {
        var cat = a.catalogs[c];
        if (cat && cat.type === kind && cat.id) {
          jobs.push({ addon: a, url: addonBaseUrl(a.url) + '/catalog/' + kind + '/' + encodeURIComponent(cat.id) + '/search=' + encodeURIComponent(q) + '.json' });
          break;
        }
      }
    }
    if (!jobs.length) return;
    var acc = [], done = 0;
    for (var j = 0; j < jobs.length; j++) {
      (function (job) {
        httpGetText(job.url, function (txt) {
          try {
            var data = JSON.parse(txt);
            var metas = (data && Array.isArray(data.metas)) ? data.metas : [];
            for (var m = 0; m < metas.length; m++) {
              if (metas[m] && metas[m].id) acc.push(mapNuvioMetaToItem(metas[m], kind, job.addon, 'search'));
            }
          } catch (e) {}
          done++;
          if (done >= jobs.length) {
            if (kind === 'movie') {
              state.nuvioSearchMovies = acc;
              if (state.activeView === 'movies') renderMoviesView();
            } else {
              state.nuvioSearchSeries = acc;
              if (state.activeView === 'series') renderSeriesView();
            }
          }
        }, function () {
          done++;
          if (done >= jobs.length) {
            if (kind === 'movie') state.nuvioSearchMovies = acc;
            else state.nuvioSearchSeries = acc;
          }
        });
      })(jobs[j]);
    }
  }

  function buildSeasonsFromVideos(videos) {
    var map = {};
    var nums = [];
    for (var i = 0; i < videos.length; i++) {
      var v = videos[i];
      if (!v) continue;
      var sn = (typeof v.season === 'number') ? v.season : parseInt(v.season, 10);
      if (isNaN(sn)) sn = 1;
      if (!map[sn]) {
        map[sn] = { number: sn, title: sn === 0 ? 'Especiais' : ('Temporada ' + sn), episodes: [] };
        nums.push(sn);
      }
      var en = (typeof v.episode === 'number') ? v.episode : (typeof v.number === 'number' ? v.number : (map[sn].episodes.length + 1));
      map[sn].episodes.push({
        id: String(v.id || ''),
        number: en,
        title: v.name || v.title || ('Episodio ' + en),
        overview: v.overview || v.description || '',
        thumbnail: v.thumbnail || '',
        released: (v.released || v.firstAired || '').slice(0, 10),
        url: ''
      });
    }
    nums.sort(function (a, b) {
      if (a === 0 && b !== 0) return 1;
      if (b === 0 && a !== 0) return -1;
      return a - b;
    });
    var out = [];
    for (var k = 0; k < nums.length; k++) {
      var sea = map[nums[k]];
      sea.episodes.sort(function (x, y) { return (x.number || 0) - (y.number || 0); });
      out.push(sea);
    }
    return out;
  }

  function fetchNuvioMeta(item, onDone) {
    var cKey = item.id;
    if (state.nuvioMetaCache[cKey]) {
      onDone(state.nuvioMetaCache[cKey]);
      return;
    }
    var kind = item.id.indexOf('nuvio:series:') === 0 ? 'series' : 'movie';
    var cinUrl = 'https://v3-cinemeta.strem.io/meta/' + kind + '/' + encodeURIComponent(item.nuvioId) + '.json';
    var srcAddon = null;
    var addons = state.prefs.nuvioAddons || [];
    for (var i = 0; i < addons.length; i++) {
      if (addons[i] && addonBaseUrl(addons[i].url) === item.addonBase) { srcAddon = addons[i]; break; }
    }
    var primaryUrl = (srcAddon && addonHasResource(srcAddon, 'meta', kind))
      ? (item.addonBase + '/meta/' + kind + '/' + encodeURIComponent(item.nuvioId) + '.json')
      : cinUrl;

    function handleTxt(txt, allowFallback) {
      try {
        var data = JSON.parse(txt);
        var meta = data && data.meta;
        if (meta) {
          if (meta.description) { item.synopsis = meta.description; item.description = meta.description; }
          if (meta.poster) item.poster = meta.poster;
          if (meta.runtime) item.runtime = meta.runtime;
          if (meta.imdbRating) { item.imdbRating = String(meta.imdbRating); item.rating = 'IMDb ' + meta.imdbRating; }
          if (kind === 'series' && Array.isArray(meta.videos) && meta.videos.length > 0) {
            item.seasons = buildSeasonsFromVideos(meta.videos);
          }
          state.nuvioMetaCache[cKey] = meta;
          onDone(meta);
          return;
        }
      } catch (e) {}
      if (allowFallback && primaryUrl !== cinUrl) {
        httpGetText(cinUrl, function (t2) { handleTxt(t2, false); }, function () { onDone(null); });
      } else {
        onDone(null);
      }
    }

    httpGetText(primaryUrl, function (txt) {
      handleTxt(txt, true);
    }, function () {
      if (primaryUrl !== cinUrl) {
        httpGetText(cinUrl, function (t2) { handleTxt(t2, false); }, function () { onDone(null); });
      } else {
        onDone(null);
      }
    });
  }

  function findLocalStreamMatches(kind, title, seasonNum, epNum) {
    var normTarget = normName(title);
    if (!normTarget) return [];
    var out = [];
    if (kind === 'movie') {
      for (var i = 0; i < state.movies.length; i++) {
        var m = state.movies[i];
        if (!m.url) continue;
        if (normName(m.title) === normTarget) {
          out.push({
            addonName: 'RMF PLAY Local',
            title: m.title,
            meta: 'Catalogo local gratuito',
            url: m.url,
            externalUrl: '',
            isDirect: true
          });
        }
      }
    } else {
      for (var s = 0; s < state.series.length; s++) {
        var ser = state.series[s];
        if (normName(ser.name) !== normTarget) continue;
        var seas = ser.seasons || [];
        for (var si = 0; si < seas.length; si++) {
          if (seas[si].number !== seasonNum) continue;
          var eps = seas[si].episodes || [];
          for (var ei = 0; ei < eps.length; ei++) {
            if (eps[ei].number === epNum && eps[ei].url) {
              out.push({
                addonName: 'RMF PLAY Local',
                title: ser.name + ' S' + ('0' + seasonNum).slice(-2) + 'E' + ('0' + epNum).slice(-2),
                meta: eps[ei].title || 'Episodio local gratuito',
                url: eps[ei].url,
                externalUrl: '',
                isDirect: true
              });
            }
          }
        }
      }
    }
    return out;
  }

  function fetchNuvioStreams(kind, nuvioId, title, seasonNum, epNum, onDone) {
    var streamId = String(nuvioId || '');
    if (kind === 'series' && streamId.indexOf(':') < 0 && seasonNum !== undefined && epNum !== undefined) {
      streamId = streamId + ':' + seasonNum + ':' + epNum;
    }
    var cKey = kind + ':' + streamId;
    var localMatches = findLocalStreamMatches(kind, title, seasonNum, epNum);
    if (state.nuvioStreamCache[cKey]) {
      state.nuvioLastHadTorrent = false;
      onDone(localMatches.concat(state.nuvioStreamCache[cKey]));
      return;
    }

    var addons = state.prefs.nuvioAddons || [];
    var jobs = [];
    for (var i = 0; i < addons.length; i++) {
      var a = addons[i];
      if (!a || a.enabled === false) continue;
      if (!addonMatchesId(a, 'stream', kind, streamId)) continue;
      jobs.push({
        addon: a,
        url: addonBaseUrl(a.url) + '/stream/' + kind + '/' + encodeURIComponent(streamId) + '.json'
      });
    }

    if (jobs.length === 0) {
      state.nuvioLastHadTorrent = false;
      onDone(localMatches);
      return;
    }

    var serverBase = String(state.prefs.stremioServerUrl || '').replace(/^\s+|\s+$/g, '').replace(/\/+$/, '');
    var hasServer = /^https?:\/\//i.test(serverBase);
    var sawTorrentNoServer = false;
    var remote = [], done = 0;

    function ptStreamScore(st) {
      var hay = ((st.title || '') + ' ' + (st.meta || '') + ' ' + (st.addonName || '')).toLowerCase();
      if (hay.indexOf('\uD83C\uDDE7\uD83C\uDDF7') >= 0) return 0;
      if (/(pt[-_\s.]?br|dublado|\bdub\b|dual[-_\s.]?[aá]udio|portugu[eê]s|nacional|[aá]udio[-_\s.]?pt)/.test(hay)) return 0;
      return 1;
    }

    function finishStreams() {
      var preferPt = state.prefs.preferPtAudio !== false;
      remote.sort(function (a, b) {
        if (preferPt) {
          var pa = ptStreamScore(a);
          var pb = ptStreamScore(b);
          if (pa !== pb) return pa - pb;
        }
        if (a.priority !== b.priority) return a.priority - b.priority;
        if (a.notWebReady !== b.notWebReady) return a.notWebReady ? 1 : -1;
        var aPref = /\.(m3u8|mp4)(\?|$)/i.test(a.url) ? 0 : 1;
        var bPref = /\.(m3u8|mp4)(\?|$)/i.test(b.url) ? 0 : 1;
        return aPref - bPref;
      });
      state.nuvioLastHadTorrent = sawTorrentNoServer && remote.length === 0;
      if (remote.length > 0) state.nuvioStreamCache[cKey] = remote;
      onDone(localMatches.concat(remote));
    }

    for (var j = 0; j < jobs.length; j++) {
      (function (job) {
        httpGetText(job.url, function (txt) {
          try {
            var data = JSON.parse(txt);
            var list = (data && Array.isArray(data.streams)) ? data.streams : [];
            for (var k = 0; k < list.length; k++) {
              var st = list[k];
              if (!st) continue;
              var embSubs = Array.isArray(st.subtitles) ? st.subtitles : [];
              if (st.url && /^https?:\/\//i.test(st.url)) {
                remote.push({
                  addonName: job.addon.name || job.addon.id,
                  title: st.name || st.title || job.addon.name || 'Fonte',
                  meta: (st.title || st.description || 'Reproducao direta').replace(/\n+/g, ' · '),
                  url: st.url,
                  priority: 0,
                  notWebReady: !!(st.behaviorHints && st.behaviorHints.notWebReady),
                  embeddedSubs: embSubs,
                  isDirect: true
                });
              } else if (st.infoHash) {
                if (hasServer) {
                  var fIdx = (typeof st.fileIdx === 'number') ? st.fileIdx : 0;
                  remote.push({
                    addonName: job.addon.name || job.addon.id,
                    title: st.name || st.title || job.addon.name || 'Stremio Server',
                    meta: (st.title || st.description || 'Via Servidor Stremio Local').replace(/\n+/g, ' · '),
                    url: serverBase + '/' + encodeURIComponent(st.infoHash) + '/' + fIdx,
                    priority: 1,
                    notWebReady: false,
                    embeddedSubs: embSubs,
                    isDirect: true
                  });
                } else {
                  sawTorrentNoServer = true;
                }
              }
            }
          } catch (e) {}
          done++;
          if (done >= jobs.length) finishStreams();
        }, function () {
          done++;
          if (done >= jobs.length) finishStreams();
        });
      })(jobs[j]);
    }
  }

  // === v3.8.0 PURE-ES5 SUBTITLE ENGINE (DEAF ACCESSIBILITY / PT-BR) ===
  function httpGetArrayBuffer(url, onOk, onErr) {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.responseType = 'arraybuffer';
      xhr.timeout = 12000;
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        if (xhr.status >= 200 && xhr.status < 300 && xhr.response) {
          onOk(xhr.response);
        } else {
          if (onErr) onErr(xhr.status);
        }
      };
      xhr.onerror = function () { if (onErr) onErr(0); };
      xhr.ontimeout = function () { if (onErr) onErr(0); };
      xhr.send(null);
    } catch (e) {
      if (onErr) onErr(0);
    }
  }

  var WIN1252_80_9F = [
    0x20AC, 0x0081, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021,
    0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0x008D, 0x017D, 0x008F,
    0x0090, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014,
    0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0x009D, 0x017E, 0x0178
  ];

  function decodeSubBuffer(buf) {
    var bytes = new Uint8Array(buf);
    var start = 0;
    if (bytes.length >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) {
      start = 3;
    }
    var out = '';
    var i = start;
    var validUtf8 = true;
    while (i < bytes.length) {
      var b = bytes[i++];
      if (b < 0x80) {
        out += String.fromCharCode(b);
      } else if ((b & 0xE0) === 0xC0) {
        if (i >= bytes.length) { validUtf8 = false; break; }
        var b2 = bytes[i++];
        if ((b2 & 0xC0) !== 0x80) { validUtf8 = false; break; }
        out += String.fromCharCode(((b & 0x1F) << 6) | (b2 & 0x3F));
      } else if ((b & 0xF0) === 0xE0) {
        if (i + 1 >= bytes.length) { validUtf8 = false; break; }
        var c2 = bytes[i++], c3 = bytes[i++];
        if ((c2 & 0xC0) !== 0x80 || (c3 & 0xC0) !== 0x80) { validUtf8 = false; break; }
        out += String.fromCharCode(((b & 0x0F) << 12) | ((c2 & 0x3F) << 6) | (c3 & 0x3F));
      } else if ((b & 0xF8) === 0xF0) {
        if (i + 2 >= bytes.length) { validUtf8 = false; break; }
        var d2 = bytes[i++], d3 = bytes[i++], d4 = bytes[i++];
        if ((d2 & 0xC0) !== 0x80 || (d3 & 0xC0) !== 0x80 || (d4 & 0xC0) !== 0x80) { validUtf8 = false; break; }
        var cp = ((b & 0x07) << 18) | ((d2 & 0x3F) << 12) | ((d3 & 0x3F) << 6) | (d4 & 0x3F);
        if (cp > 0xFFFF) {
          cp -= 0x10000;
          out += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 0x3FF));
        } else {
          out += String.fromCharCode(cp);
        }
      } else {
        validUtf8 = false;
        break;
      }
    }
    if (validUtf8) return out;
    var wOut = '';
    for (var j = 0; j < bytes.length; j++) {
      var x = bytes[j];
      if (x >= 0x80 && x <= 0x9F) wOut += String.fromCharCode(WIN1252_80_9F[x - 0x80]);
      else wOut += String.fromCharCode(x);
    }
    return wOut;
  }

  function cleanCueText(raw) {
    return String(raw || '')
      .replace(/\{\\[^}]*\}/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&nbsp;/gi, ' ')
      .replace(/\r/g, '')
      .replace(/^\s+|\s+$/g, '');
  }

  function parseCueTime(tStr) {
    var m = /(?:(\d{1,2}):)?(\d{2}):(\d{2})[,.](\d{1,3})/.exec(String(tStr || ''));
    if (!m) return -1;
    var h = m[1] ? parseInt(m[1], 10) : 0;
    var mi = parseInt(m[2], 10);
    var s = parseInt(m[3], 10);
    var ms = parseInt((m[4] + '000').slice(0, 3), 10);
    return h * 3600 + mi * 60 + s + ms / 1000;
  }

  function parseSrtVtt(text) {
    var raw = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    raw = raw.replace(/^WEBVTT[^\n]*\n+/, '');
    var blocks = raw.split(/\n{2,}/);
    var cues = [];
    for (var i = 0; i < blocks.length; i++) {
      var lines = blocks[i].split('\n');
      var timeLineIdx = -1;
      for (var li = 0; li < lines.length; li++) {
        if (lines[li].indexOf('-->') >= 0) { timeLineIdx = li; break; }
      }
      if (timeLineIdx < 0) continue;
      var parts = lines[timeLineIdx].split('-->');
      var start = parseCueTime(parts[0]);
      var end = parseCueTime(parts[1]);
      if (start < 0 || end <= start) continue;
      var body = cleanCueText(lines.slice(timeLineIdx + 1).join('\n'));
      if (body) cues.push({ start: start, end: end, text: body });
    }
    cues.sort(function (a, b) { return a.start - b.start; });
    return cues;
  }

  var lastRenderedCue = '';
  var lastExternalRawKey = '';
  var subTransCache = {};
  var subTransOrder = [];
  var subTransPending = {};
  var SUB_TRANS_MAX = 400;

  function renderTvSubText(text) {
    var el = $('tvSubOverlay');
    if (!el) return;
    var val = String(text || '');
    if (val === lastRenderedCue) return;
    lastRenderedCue = val;
    if (!val) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML = '<span class="tv-sub-cue">' + esc(val) + '</span>';
  }

  function shouldTranslateSub(lang) {
    if (state.prefs.autoTranslateSubs === false) return false;
    var s = String(lang || '').replace(/^\s+|\s+$/g, '');
    if (!s) return true;
    return subLangPriority(s) > 1;
  }

  function parseGoogleTranslateJson(raw) {
    try {
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data[0])) return '';
      var out = '';
      for (var i = 0; i < data[0].length; i++) {
        if (data[0][i] && data[0][i][0]) out += String(data[0][i][0]);
      }
      return out.replace(/^\s+|\s+$/g, '');
    } catch (e) {
      return '';
    }
  }

  function subTransCacheSet(key, val) {
    if (!subTransCache.hasOwnProperty(key)) {
      subTransOrder.push(key);
      if (subTransOrder.length > SUB_TRANS_MAX) {
        var oldest = subTransOrder.shift();
        delete subTransCache[oldest];
      }
    }
    subTransCache[key] = val;
  }

  function guessMyMemoryPair(lang) {
    var s = String(lang || '').toLowerCase();
    if (/(\bspa\b|\bes\b|spanish|espan)/.test(s)) return 'es|pt-BR';
    if (/(\bfra\b|\bfr\b|french|frances)/.test(s)) return 'fr|pt-BR';
    if (/(\bita\b|\bit\b|italian|italiano)/.test(s)) return 'it|pt-BR';
    if (/(\bdeu\b|\bger\b|\bde\b|german|alemao)/.test(s)) return 'de|pt-BR';
    return 'en|pt-BR';
  }

  function xhrGetTextTimeout(url, timeoutMs, onOk, onErr) {
    var done = false;
    var xhr = new XMLHttpRequest();
    try {
      xhr.open('GET', url, true);
      xhr.timeout = timeoutMs || 3500;
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4 || done) return;
        done = true;
        if (xhr.status >= 200 && xhr.status < 300 && xhr.responseText) {
          onOk(xhr.responseText);
        } else {
          if (onErr) onErr(xhr.status);
        }
      };
      xhr.onerror = function () { if (!done) { done = true; if (onErr) onErr(-1); } };
      xhr.ontimeout = function () { if (!done) { done = true; if (onErr) onErr(-2); } };
      xhr.send();
    } catch (e) {
      if (!done) { done = true; if (onErr) onErr(-3); }
    }
  }

  function translateToPtBR(text, sourceLang, onDone) {
    var clean = String(text || '').replace(/\r/g, '').replace(/^\s+|\s+$/g, '');
    if (!clean || !/[A-Za-zÀ-ÿ]{2,}/.test(clean)) {
      if (onDone) onDone(clean);
      return;
    }
    var key = clean;
    if (subTransCache.hasOwnProperty(key)) {
      if (onDone) onDone(subTransCache[key]);
      return;
    }
    if (subTransPending[key]) {
      if (onDone) subTransPending[key].push(onDone);
      return;
    }
    subTransPending[key] = onDone ? [onDone] : [];

    function finish(result) {
      var finalText = (result && String(result).replace(/^\s+|\s+$/g, '')) ? String(result).replace(/^\s+|\s+$/g, '') : clean;
      subTransCacheSet(key, finalText);
      var cbs = subTransPending[key] || [];
      delete subTransPending[key];
      for (var i = 0; i < cbs.length; i++) {
        try { cbs[i](finalText); } catch (e) {}
      }
    }

    var gUrl = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=pt&dt=t&q=' + encodeURIComponent(clean);
    xhrGetTextTimeout(gUrl, 3500, function (raw) {
      var parsed = parseGoogleTranslateJson(raw);
      if (parsed) {
        finish(parsed);
      } else {
        tryMyMemory();
      }
    }, function () {
      tryMyMemory();
    });

    function tryMyMemory() {
      var mmUrl = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(clean) + '&langpair=' + encodeURIComponent(guessMyMemoryPair(sourceLang));
      xhrGetTextTimeout(mmUrl, 3500, function (raw) {
        try {
          var data = JSON.parse(raw);
          var tr = data && data.responseData && data.responseData.translatedText ? String(data.responseData.translatedText) : '';
          finish(tr || clean);
        } catch (e) {
          finish(clean);
        }
      }, function () {
        finish(clean);
      });
    }
  }

  function scheduleSubClear(clearAfterMs) {
    if (state.subClearTimer) { clearTimeout(state.subClearTimer); state.subClearTimer = null; }
    if (clearAfterMs && clearAfterMs > 0) {
      state.subClearTimer = setTimeout(function () {
        state.subClearTimer = null;
        renderTvSubText('');
      }, clearAfterMs);
    }
  }

  function renderCaptionMaybeTranslated(rawText, lang, clearAfterMs) {
    var clean = String(rawText || '').replace(/\r/g, '').replace(/^\s+|\s+$/g, '');
    if (state.subFallbackTimer) { clearTimeout(state.subFallbackTimer); state.subFallbackTimer = null; }
    if (!clean) {
      scheduleSubClear(0);
      renderTvSubText('');
      return;
    }
    state.subTransSeq = (state.subTransSeq || 0) + 1;
    var mySeq = state.subTransSeq;
    var myTok = state.subFetchToken;
    scheduleSubClear(clearAfterMs || 0);

    if (!shouldTranslateSub(lang)) {
      renderTvSubText(clean);
      return;
    }
    if (subTransCache.hasOwnProperty(clean)) {
      renderTvSubText(subTransCache[clean]);
      return;
    }
    state.subFallbackTimer = setTimeout(function () {
      state.subFallbackTimer = null;
      if (state.subTransSeq === mySeq && state.subFetchToken === myTok) {
        renderTvSubText(clean);
      }
    }, 350);

    translateToPtBR(clean, lang, function (translated) {
      if (state.subTransSeq !== mySeq || state.subFetchToken !== myTok) return;
      if (state.subFallbackTimer) { clearTimeout(state.subFallbackTimer); state.subFallbackTimer = null; }
      renderTvSubText(translated || clean);
    });
  }

  function updateExternalSubForTime(sec) {
    var cues = state.activeSubCues;
    if (!cues || !cues.length) return;
    var t = sec + (state.subOffsetSec || 0);
    var lo = 0, hi = cues.length - 1, lastIdx = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (cues[mid].start <= t) { lastIdx = mid; lo = mid + 1; }
      else { hi = mid - 1; }
    }
    var active = [];
    if (lastIdx >= 0) {
      var minIdx = Math.max(0, lastIdx - 8);
      for (var i = lastIdx; i >= minIdx; i--) {
        if (cues[i].start <= t && t <= cues[i].end) active.push(cues[i].text);
      }
      active.reverse();
    }
    var joined = active.join('\n');
    if (joined !== lastExternalRawKey) {
      lastExternalRawKey = joined;
      renderCaptionMaybeTranslated(joined, state.activeSubLang, 0);
      if (shouldTranslateSub(state.activeSubLang)) {
        var preStart = Math.max(0, lastIdx + 1);
        var preEnd = Math.min(cues.length, preStart + 4);
        for (var p = preStart; p < preEnd; p++) {
          if (cues[p] && cues[p].text && !subTransCache.hasOwnProperty(cues[p].text)) {
            translateToPtBR(cues[p].text, state.activeSubLang, null);
          }
        }
      }
    }
  }

  function subLangPriority(lang) {
    var s = String(lang || '').toLowerCase();
    if (/(pob|pt[-_\s]?br|ptbr|brazil|brasil)/.test(s)) return 0;
    if (/(\bpor\b|\bpt\b|pt[-_\s]?pt|portug)/.test(s)) return 1;
    if (/(\bspa\b|\bes\b|spanish|espan)/.test(s)) return 2;
    if (/(\beng\b|\ben\b|english|ingles)/.test(s)) return 3;
    return 4;
  }

  function subLangLabel(lang, addonName) {
    var p = subLangPriority(lang);
    var base = p === 0 ? 'PT-BR' : (p === 1 ? 'Portugues' : (p === 2 ? 'Espanhol' : (p === 3 ? 'Ingles' : String(lang || 'Legenda').toUpperCase().slice(0, 12))));
    return { shortLabel: base, label: base + (addonName ? ' (' + addonName + ')' : '') };
  }

  function fetchNuvioSubtitles(kind, streamId, streamEmbeddedSubs, onDone) {
    var sId = String(streamId || '');
    var cKey = kind + ':' + sId;
    var emb = Array.isArray(streamEmbeddedSubs) ? streamEmbeddedSubs : [];
    var collected = [];
    var seenUrl = {};

    function pushSub(obj, addonName) {
      if (!obj || !obj.url || !/^https?:\/\//i.test(obj.url)) return;
      if (seenUrl[obj.url]) return;
      seenUrl[obj.url] = true;
      var lang = String(obj.lang || '');
      var lbls = subLangLabel(lang, addonName);
      collected.push({
        url: obj.url,
        lang: lang,
        priority: subLangPriority(lang),
        shortLabel: lbls.shortLabel,
        label: lbls.label
      });
    }

    for (var ei = 0; ei < emb.length; ei++) pushSub(emb[ei], 'Stream');

    if (state.nuvioSubCache[cKey] && state.nuvioSubCache[cKey].length > 0) {
      for (var ci = 0; ci < state.nuvioSubCache[cKey].length; ci++) {
        var cs = state.nuvioSubCache[cKey][ci];
        if (cs && cs.url && !seenUrl[cs.url]) {
          seenUrl[cs.url] = true;
          collected.push(cs);
        }
      }
      collected.sort(function (a, b) { return a.priority - b.priority; });
      onDone(collected.slice(0, 16));
      return;
    }

    var addons = state.prefs.nuvioAddons || [];
    var jobs = [];
    for (var i = 0; i < addons.length; i++) {
      var a = addons[i];
      if (!a || a.enabled === false) continue;
      if (!addonMatchesId(a, 'subtitles', kind, sId)) continue;
      jobs.push({
        addon: a,
        url: addonBaseUrl(a.url) + '/subtitles/' + kind + '/' + encodeURIComponent(sId) + '.json'
      });
    }
    if (jobs.length === 0) {
      collected.sort(function (a, b) { return a.priority - b.priority; });
      onDone(collected.slice(0, 16));
      return;
    }
    var done = 0;
    var remoteOnly = [];
    for (var j = 0; j < jobs.length; j++) {
      (function (job) {
        httpGetText(job.url, function (txt) {
          try {
            var data = JSON.parse(txt);
            var list = (data && Array.isArray(data.subtitles)) ? data.subtitles : [];
            for (var k = 0; k < list.length; k++) {
              var sItem = list[k];
              if (!sItem || !sItem.url || !/^https?:\/\//i.test(sItem.url)) continue;
              var lbls = subLangLabel(sItem.lang || '', job.addon.name || job.addon.id);
              remoteOnly.push({
                url: sItem.url,
                lang: String(sItem.lang || ''),
                priority: subLangPriority(sItem.lang || ''),
                shortLabel: lbls.shortLabel,
                label: lbls.label
              });
              pushSub(sItem, job.addon.name || job.addon.id);
            }
          } catch (e) {}
          done++;
          if (done >= jobs.length) {
            remoteOnly.sort(function (a, b) { return a.priority - b.priority; });
            if (remoteOnly.length > 0) state.nuvioSubCache[cKey] = remoteOnly.slice(0, 16);
            collected.sort(function (a, b) { return a.priority - b.priority; });
            onDone(collected.slice(0, 16));
          }
        }, function () {
          done++;
          if (done >= jobs.length) {
            collected.sort(function (a, b) { return a.priority - b.priority; });
            onDone(collected.slice(0, 16));
          }
        });
      })(jobs[j]);
    }
  }

  function activateExternalSub(extIdx) {
    var list = state.externalSubs || [];
    var sub = list[extIdx];
    if (!sub || !sub.url) return;
    var myTok = state.subFetchToken;
    httpGetArrayBuffer(sub.url, function (buf) {
      if (state.subFetchToken !== myTok) return;
      var txt = decodeSubBuffer(buf);
      var cues = parseSrtVtt(txt);
      if (!cues.length) {
        showToast('Legenda vazia ou formato nao suportado.');
        return;
      }
      state.activeSubMode = 'external';
      state.activeSubIdx = extIdx;
      state.activeSubCues = cues;
      state.activeSubLang = sub.lang || '';
      state.activeSubLabel = sub.shortLabel || 'PT-BR';
      state.syncSubIdx = -1;
      lastRenderedCue = '';
      lastExternalRawKey = '';
      if (window.TVPlayer && window.TVPlayer.setSubtitleTrack) {
        window.TVPlayer.setSubtitleTrack(-1);
      }
      updateHudChrome();
      showToast('Legenda ativada: ' + sub.label);
    }, function () {
      if (state.subFetchToken !== myTok) return;
      showToast('Nao foi possivel baixar esta legenda.');
    });
  }

  function loadSubtitlesForVod(kind, streamId, embeddedSubs) {
    var myTok = state.subFetchToken;
    fetchNuvioSubtitles(kind, streamId, embeddedSubs, function (list) {
      if (state.subFetchToken !== myTok) return;
      state.externalSubs = list || [];
      if (state.prefs.alwaysSubtitles !== false && state.externalSubs.length > 0) {
        activateExternalSub(0);
      } else {
        updateHudChrome();
      }
    });
  }

  function playDirectNuvioStream(streamObj, title, poster, nuvioKind, nuvioStreamId) {
    if (!streamObj || !streamObj.url) return false;
    var saved = state.progress[streamObj.url];
    openVodPlayer({
      title: title || streamObj.title || 'Video',
      url: streamObj.url,
      poster: poster || FALLBACK_POSTER,
      group: streamObj.addonName || 'Biblioteca Nuvio & Stremio',
      nuvioKind: nuvioKind || '',
      nuvioStreamId: nuvioStreamId || '',
      embeddedSubs: streamObj.embeddedSubs || []
    }, null, 0, saved && saved.sec > 20 ? saved.sec : 0);
    return true;
  }

  function playNuvioSeriesEpisode(targetSer, seaNum, selEp) {
    if (!targetSer || !selEp) return;
    var epNum = selEp.number || 1;
    var epLabel = 'T' + seaNum + 'E' + ('0' + epNum).slice(-2) + ' · ' + (selEp.title || ('Episodio ' + epNum));
    var streamId = selEp.id || (targetSer.nuvioId + ':' + seaNum + ':' + epNum);
    var reqId = targetSer.id;
    showToast('Buscando episodio...');
    fetchNuvioStreams('series', streamId, targetSer.name, seaNum, epNum, function (streams) {
      if (!state.detailCtx || state.detailCtx.id !== reqId) return;
      state.detailStreamsList = streams || [];
      state.detailStreamsCtx = { kind: 'series', streamId: streamId };
      var box = $('detailNuvioStreams');
      var hintEl = $('detailPlayHint');
      if (streams && streams.length > 0) {
        if (hintEl) hintEl.textContent = '✓ Pronto para reproduzir no player interno (' + streams.length + ' fonte(s))';
        if (box) {
          if (streams.length > 1) {
            box.innerHTML = renderNuvioStreamsHtml(streams, epLabel);
            box.style.display = 'flex';
          } else {
            box.innerHTML = '';
            box.style.display = 'none';
          }
        }
        playDirectNuvioStream(streams[0], targetSer.name + ' · ' + epLabel, targetSer.poster, 'series', streamId);
      } else {
        if (box) {
          box.innerHTML = '';
          box.style.display = 'none';
        }
        var msg = state.nuvioLastHadTorrent
          ? 'Addon retornou torrent/infoHash. Configure o Servidor Stremio (ex: http://192.168.1.19:11470) em Ajustes -> Integracoes.'
          : 'Nenhuma fonte de video conectada. Adicione seu servidor (manifest.json) ou conta Stremio em Ajustes -> Integracoes.';
        if (hintEl) hintEl.textContent = msg;
        showToast(msg);
      }
    });
  }

  function getCombinedMovies() {
    var q = (state.movieQuery || '').trim();
    var nuvioList = (q.length >= 3 && Array.isArray(state.nuvioSearchMovies)) ? state.nuvioSearchMovies : state.nuvioMovies;
    return nuvioList.slice();
  }

  function getCombinedSeries() {
    var q = (state.seriesQuery || '').trim();
    var nuvioList = (q.length >= 3 && Array.isArray(state.nuvioSearchSeries)) ? state.nuvioSearchSeries : state.nuvioSeries;
    return nuvioList.slice();
  }

  function findMovieById(id) {
    var i;
    for (i = 0; i < state.movies.length; i++) if (state.movies[i].id === id) return state.movies[i];
    for (i = 0; i < state.nuvioMovies.length; i++) if (state.nuvioMovies[i].id === id) return state.nuvioMovies[i];
    if (state.nuvioSearchMovies) {
      for (i = 0; i < state.nuvioSearchMovies.length; i++) if (state.nuvioSearchMovies[i].id === id) return state.nuvioSearchMovies[i];
    }
    return null;
  }

  function findSeriesById(id) {
    var i;
    for (i = 0; i < state.series.length; i++) if (state.series[i].id === id) return state.series[i];
    for (i = 0; i < state.nuvioSeries.length; i++) if (state.nuvioSeries[i].id === id) return state.nuvioSeries[i];
    if (state.nuvioSearchSeries) {
      for (i = 0; i < state.nuvioSearchSeries.length; i++) if (state.nuvioSearchSeries[i].id === id) return state.nuvioSearchSeries[i];
    }
    return null;
  }

  function renderNuvioStreamsHtml(streams, targetLabel) {
    state.detailStreamsList = streams || [];
    if (!streams || streams.length <= 1) {
      return '';
    }
    var html = '<div class="nuvio-streams-heading">Trocar fonte / qualidade (' + streams.length + ')' + (targetLabel ? ' · ' + esc(targetLabel) : '') + '</div>';
    for (var i = 0; i < Math.min(streams.length, 20); i++) {
      var st = streams[i];
      html +=
        '<button class="nuvio-stream-btn focusable primary-stream" data-zone="detail" data-nuvio-stream-idx="' + i + '">' +
          '<span class="nuvio-stream-title">▶ ' + esc(st.addonName) + ' · ' + esc(st.title) + '</span>' +
          '<span class="nuvio-stream-meta">' + esc(st.meta) + '</span>' +
        '</button>';
    }
    return html;
  }

  // =========================================================
  // MOVIES, SERIES, DETAIL, PLAYLISTS, VIDEOS
  // =========================================================
  function posterCardHtml(item, kind, railIdx, cardIdx) {
    var title = kind === 'movie' ? item.title : item.name;
    var subParts = [];
    if (item.year) subParts.push(item.year);
    subParts.push(item.genre || (kind === 'movie' ? 'Filme' : 'Serie'));
    var sub = subParts.join(' · ');
    var badges = '';
    if (item.isNuvio) {
      var bLabel = item.sourceBadge || 'NUVIO';
      var bCls = (bLabel === 'STREMIO') ? 'poster-src-pill stremio' : 'poster-src-pill nuvio';
      badges = '<div class="poster-src-badge">' +
        '<span class="' + bCls + '">' + esc(bLabel) + '</span>' +
        (item.imdbRating ? '<span class="poster-rate-pill">★ ' + esc(item.imdbRating) + '</span>' : '') +
      '</div>';
    }
    var railAttrs = (typeof railIdx === 'number' && typeof cardIdx === 'number')
      ? (' data-rail-idx="' + railIdx + '" data-card-idx="' + cardIdx + '"')
      : '';
    return (
      '<button class="poster-card focusable" data-zone="' + (kind === 'movie' ? 'movies' : 'series') + '" data-detail-kind="' + kind + '" data-detail-id="' + esc(item.id) + '"' + railAttrs + '>' +
        '<div class="poster-img-box">' +
          '<img src="' + esc(item.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          badges +
        '</div>' +
        '<div class="poster-title">' + esc(title) + '</div>' +
        '<div class="poster-sub">' + esc(sub) + '</div>' +
      '</button>'
    );
  }

  function uniqueItemsById(list) {
    var seen = {}, out = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (!it || !it.id || seen[it.id]) continue;
      seen[it.id] = true;
      out.push(it);
    }
    return out;
  }

  function filterItemsByBucket(items, bucketKey) {
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var bk = items[i].catalogBuckets;
      if (Array.isArray(bk) && bk.indexOf(bucketKey) >= 0) out.push(items[i]);
    }
    return uniqueItemsById(out);
  }

  function filterItemsByGenrePt(items, ptName) {
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var gp = items[i].genresPt;
      if ((Array.isArray(gp) && gp.indexOf(ptName) >= 0) || items[i].genre === ptName) {
        out.push(items[i]);
      }
    }
    return uniqueItemsById(out);
  }

  function buildCatalogRails(kind, allItems, activeGenre, query) {
    var rails = [];
    var q = String(query || '').trim().toLowerCase();
    if (q.length >= 2) {
      var found = [];
      for (var i = 0; i < allItems.length; i++) {
        var it = allItems[i];
        var nm = String(kind === 'movie' ? it.title : it.name || '').toLowerCase();
        var inSearch = Array.isArray(it.catalogBuckets) && it.catalogBuckets.indexOf('search') >= 0;
        if (nm.indexOf(q) >= 0 || inSearch) found.push(it);
      }
      found = uniqueItemsById(found);
      if (found.length) rails.push({ title: 'Resultados para "' + String(query || '').trim() + '"', items: found, moreKey: '' });
      return rails;
    }

    if (activeGenre) {
      var gItems = filterItemsByGenrePt(allItems, activeGenre);
      if (gItems.length) rails.push({ title: activeGenre, items: gItems, moreKey: 'genre:' + activeGenre });
      return rails;
    }

    var topList = filterItemsByBucket(allItems, 'top');
    if (!topList.length && allItems.length) topList = uniqueItemsById(allItems.slice(0, 40));
    if (topList.length) rails.push({ title: 'Em Alta · Nuvio & Stremio', items: topList, moreKey: 'top' });

    var yearList = filterItemsByBucket(allItems, 'year');
    if (yearList.length) rails.push({ title: 'Lancamentos', items: yearList, moreKey: 'year' });

    var ratedList = filterItemsByBucket(allItems, 'imdbRating');
    if (ratedList.length) rails.push({ title: 'Mais Bem Avaliados (IMDb)', items: ratedList, moreKey: 'imdbRating' });

    var addons = state.prefs.nuvioAddons || [];
    for (var ai = 0; ai < addons.length; ai++) {
      var ad = addons[ai];
      if (!ad || ad.enabled === false || ad.id === 'com.linvo.cinemeta' || !Array.isArray(ad.catalogs)) continue;
      for (var ci = 0; ci < ad.catalogs.length; ci++) {
        var cat = ad.catalogs[ci];
        if (!cat || cat.type !== kind || !cat.id) continue;
        var bKey = 'addon:' + ad.id + ':' + cat.id;
        var adItems = filterItemsByBucket(allItems, bKey);
        if (adItems.length) {
          var rTitle = (ad.name || ad.id) + (cat.name ? (' · ' + cat.name) : '');
          rails.push({ title: rTitle, items: adItems, moreKey: bKey });
        }
      }
    }

    var genreOrder = ['Acao', 'Aventura', 'Animacao', 'Comedia', 'Drama', 'Ficcao Cientifica', 'Suspense', 'Terror', 'Romance', 'Fantasia', 'Documentarios', 'Familia', 'Classicos'];
    for (var gi = 0; gi < genreOrder.length; gi++) {
      var gName = genreOrder[gi];
      var gList = filterItemsByGenrePt(allItems, gName);
      if (gList.length) rails.push({ title: gName, items: gList, moreKey: 'genre:' + gName });
    }

    if (!rails.length && allItems.length) {
      rails.push({ title: 'Biblioteca Nuvio & Stremio', items: uniqueItemsById(allItems.slice(0, 40)), moreKey: 'top' });
    }
    return rails;
  }

  function collectGenreChipOrder(baseList) {
    var seen = {}, order = [];
    for (var si = 0; si < STREMIO_GENRE_LIST.length; si++) {
      var spt = STREMIO_GENRE_LIST[si].pt;
      if (!seen[spt]) { seen[spt] = true; order.push(spt); }
    }
    for (var i = 0; i < baseList.length; i++) {
      var gp = baseList[i].genresPt;
      if (Array.isArray(gp)) {
        for (var j = 0; j < gp.length; j++) {
          if (gp[j] && !seen[gp[j]]) { seen[gp[j]] = true; order.push(gp[j]); }
        }
      } else if (baseList[i].genre && !seen[baseList[i].genre]) {
        seen[baseList[i].genre] = true;
        order.push(baseList[i].genre);
      }
    }
    return order;
  }

  function renderCatalogRailsHtml(kind, rails) {
    var zone = kind === 'movie' ? 'movies' : 'series';
    var html = '';
    for (var r = 0; r < rails.length; r++) {
      var rail = rails[r];
      var cards = '';
      for (var c = 0; c < rail.items.length; c++) {
        cards += posterCardHtml(rail.items[c], kind, r, c);
      }
      if (rail.moreKey) {
        cards +=
          '<button class="rail-more-card focusable" data-zone="' + zone + '" data-rail-idx="' + r + '" data-card-idx="' + rail.items.length + '" data-rail-more-kind="' + kind + '" data-rail-more-key="' + esc(rail.moreKey) + '">' +
            '<span class="rail-more-plus">+</span>' +
            '<span class="rail-more-lbl">Carregar<br/>mais</span>' +
          '</button>';
      }
      html +=
        '<div class="cat-rail" data-rail-row="' + r + '">' +
          '<div class="cat-rail-head">' +
            '<div class="cat-rail-title">' + esc(rail.title) + '</div>' +
            '<div class="cat-rail-count">' + fmtNum(rail.items.length) + ' itens · ◀ ▶</div>' +
          '</div>' +
          '<div class="cat-rail-track" data-rail-track="' + r + '">' + cards + '</div>' +
        '</div>';
    }
    return html;
  }

  var VOD_PAGE_SIZE = 25;

  var MOVIE_SIDEBAR_CATS = [
    { id: 'RESUME', label: 'Retomar para Assistir' },
    { id: 'ALL', label: 'Tudo' },
    { id: 'FAV', label: 'Favoritos' },
    { id: 'ANIMACAO', label: 'Filmes - Animação', genrePt: 'Animacao', engGenre: 'Animation' },
    { id: 'CINEMA_TV', label: 'Filmes - Cinema TV', genrePt: 'Cinema TV', engGenre: 'TV Movie' },
    { id: 'HISTORIA', label: 'Filmes - História', genrePt: 'Historia', engGenre: 'History' },
    { id: 'FAROESTE', label: 'Filmes - Faroeste', genrePt: 'Faroeste', engGenre: 'Western' },
    { id: 'MUSICA', label: 'Filmes - Música', genrePt: 'Musica', engGenre: 'Music' },
    { id: 'THRILLER', label: 'Filmes - Thriller', genrePt: 'Thriller', engGenre: 'Thriller' },
    { id: 'LANCAMENTO', label: 'Filmes - Lançamento' },
    { id: 'AVENTURA', label: 'Filmes - Aventura', genrePt: 'Aventura', engGenre: 'Adventure' },
    { id: 'ACAO', label: 'Filmes - Ação', genrePt: 'Acao', engGenre: 'Action' },
    { id: 'COMEDIA', label: 'Filmes - Comédia', genrePt: 'Comedia', engGenre: 'Comedy' },
    { id: 'CRIME', label: 'Filmes - Crime', genrePt: 'Crime', engGenre: 'Crime' },
    { id: 'DOCUMENTARIO', label: 'Filmes - Documentário', genrePt: 'Documentario', engGenre: 'Documentary' },
    { id: 'DRAMA', label: 'Filmes - Drama', genrePt: 'Drama', engGenre: 'Drama' },
    { id: 'VARIADOS', label: 'Filmes - Variados' },
    { id: 'FAMILIA', label: 'Filmes - Família', genrePt: 'Familia', engGenre: 'Family' },
    { id: 'FANTASIA', label: 'Filmes - Fantasia', genrePt: 'Fantasia', engGenre: 'Fantasy' },
    { id: 'FICCAO', label: 'Filmes - Ficção científica', genrePt: 'Ficcao Cientifica', engGenre: 'Sci-Fi' },
    { id: 'GUERRA', label: 'Filmes - Guerra', genrePt: 'Guerra', engGenre: 'War' },
    { id: 'LEGENDADO', label: 'Filmes - Legendado' },
    { id: 'ROMANCE', label: 'Filmes - Romance', genrePt: 'Romance', engGenre: 'Romance' },
    { id: 'MISTERIO', label: 'Filmes - Mistério', genrePt: 'Misterio', engGenre: 'Mystery' },
    { id: 'TERROR', label: 'Filmes - Terror', genrePt: 'Terror', engGenre: 'Horror' },
    { id: 'ADULTOS', label: 'Filmes - Adultos 🔒' }
  ];

  var SERIES_SIDEBAR_CATS = [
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
    { id: 'NOVELAS_TURCAS', label: 'Series - Novelas Turcas', re: /turc|turkish|türkiye/i },
    { id: 'PARAMOUNT', label: 'Series - Paramount+', re: /paramount/i },
    { id: 'PRIME', label: 'Series - Prime Video', re: /prime\s*video|amazon/i },
    { id: 'VARIADOS', label: 'Series - Variados' },
    { id: 'NOVELAS_MEX', label: 'Series - Novelas Mexicanas', re: /mexic|televisa/i },
    { id: 'ANIMACAO', label: 'Series - Animação', genrePt: 'Animacao', engGenre: 'Animation' },
    { id: 'ANIMES', label: 'Series - Animes', re: /\banime\b|crunchyroll|naruto|one\s*piece|dragon\s*ball|jujutsu|attack\s*on\s*titan|bleach|demon\s*slayer/i },
    { id: 'NOVELAS_IND', label: 'Series - Novelas Indianas', re: /indian|bollywood/i },
    { id: 'LANCAMENTO', label: 'Series - Lançamento' }
  ];

  function isAdultVodItem(it) {
    if (!it) return false;
    var hay = String((it.title || it.name || '') + ' ' + (it.genre || '') + ' ' + (it.sourceAddonName || ''));
    return ADULT_CHANNEL_RE.test(hay);
  }

  function itemHasGenrePt(it, ptName) {
    if (!it || !ptName) return false;
    if (Array.isArray(it.genresPt) && it.genresPt.indexOf(ptName) >= 0) return true;
    return it.genre === ptName;
  }

  function findVodCatDef(kind, catId) {
    var list = kind === 'series' ? SERIES_SIDEBAR_CATS : MOVIE_SIDEBAR_CATS;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === catId) return list[i];
    }
    return list[1];
  }

  function getResumeItemsForKind(kind, baseList) {
    var out = [], seen = {};
    var progKeys = Object.keys(state.progress || {});
    for (var p = 0; p < progKeys.length; p++) {
      var pr = state.progress[progKeys[p]];
      if (!pr || !pr.url) continue;
      var matched = null;
      for (var i = 0; i < baseList.length; i++) {
        if (baseList[i].url && baseList[i].url === pr.url) { matched = baseList[i]; break; }
      }
      if (matched && !seen[matched.id]) {
        seen[matched.id] = 1;
        out.push(matched);
      } else if (!matched && kind === 'movie' && !seen[pr.url]) {
        seen[pr.url] = 1;
        out.push({
          id: 'resume:' + pr.url,
          title: pr.title || 'Continuar',
          name: pr.title || 'Continuar',
          url: pr.url,
          poster: pr.poster || FALLBACK_POSTER,
          genre: 'Retomar',
          year: '',
          isResumeDirect: true
        });
      }
    }
    return out;
  }

  function itemMatchesVodCat(kind, it, catDef) {
    if (!it || !catDef) return false;
    var cid = catDef.id;
    var adult = isAdultVodItem(it);
    if (cid === 'ADULTOS') return adult;
    if (adult) return false;
    if (cid === 'ALL') return true;
    if (cid === 'FAV') {
      var fk = it.isNuvio ? ('nuvio:' + it.id) : ('vod:' + (it.url || ''));
      return !!state.favorites[fk];
    }
    if (cid === 'LANCAMENTO') {
      var yr = parseInt(String(it.year || '').slice(0, 4), 10);
      var inYearBucket = Array.isArray(it.catalogBuckets) && it.catalogBuckets.indexOf('year') >= 0;
      return (yr >= 2024) || inYearBucket;
    }
    if (cid === 'LEGENDADO') {
      var txt = String((it.title || it.name || '') + ' ' + (it.sourceAddonName || '') + ' ' + (it.synopsis || '')).toLowerCase();
      return /legend|\bleg\b|\bsub\b/.test(txt) || !!it.isNuvio;
    }
    if (cid === 'VARIADOS') {
      return !Array.isArray(it.genresPt) || it.genresPt.length === 0 || (it.genre === 'Filme' || it.genre === 'Serie' || it.genre === 'Variados');
    }
    if (catDef.genrePt && itemHasGenrePt(it, catDef.genrePt)) return true;
    if (catDef.re) {
      var hay = String((it.title || it.name || '') + ' ' + (it.sourceAddonName || '') + ' ' + (it.synopsis || '') + ' ' + (Array.isArray(it.catalogBuckets) ? it.catalogBuckets.join(' ') : ''));
      if (catDef.re.test(hay)) return true;
    }
    return false;
  }

  function filterVodByCategory(kind, items, catId) {
    var catDef = findVodCatDef(kind, catId);
    if (catDef.id === 'RESUME') return getResumeItemsForKind(kind, items);
    var out = [];
    for (var i = 0; i < items.length; i++) {
      if (itemMatchesVodCat(kind, items[i], catDef)) out.push(items[i]);
    }
    return out;
  }

  function sortVodItems(items, sortMode, kind) {
    var copy = items.slice();
    copy.sort(function (a, b) {
      if (sortMode === 'az') {
        var na = String(kind === 'movie' ? (a.title || a.name) : (a.name || a.title) || '').toLowerCase();
        var nb = String(kind === 'movie' ? (b.title || b.name) : (b.name || b.title) || '').toLowerCase();
        if (na < nb) return -1;
        if (na > nb) return 1;
        return 0;
      }
      if (sortMode === 'rating') {
        var ra = parseFloat(a.imdbRating || a.rating || 0) || 0;
        var rb = parseFloat(b.imdbRating || b.rating || 0) || 0;
        if (rb !== ra) return rb - ra;
      }
      var ya = parseInt(String(a.year || '').slice(0, 4), 10) || 0;
      var yb = parseInt(String(b.year || '').slice(0, 4), 10) || 0;
      if (yb !== ya) return yb - ya;
      var r2a = parseFloat(a.imdbRating || a.rating || 0) || 0;
      var r2b = parseFloat(b.imdbRating || b.rating || 0) || 0;
      return r2b - r2a;
    });
    return copy;
  }

  function vodSortLabel(sortMode) {
    if (sortMode === 'az') return 'Ordem alfabética (A-Z) ▾';
    if (sortMode === 'rating') return 'Melhor avaliados ▾';
    return 'Ordem por lançamento ▾';
  }

  function vodPosterCardHtml(item, kind, gridIdx) {
    var title = kind === 'movie' ? (item.title || item.name) : (item.name || item.title);
    var zone = kind === 'movie' ? 'movies' : 'series';
    var badges = '';
    if (item.isNuvio) {
      var bLabel = item.sourceBadge || 'NUVIO';
      var bCls = (bLabel === 'STREMIO') ? 'poster-src-pill stremio' : 'poster-src-pill nuvio';
      badges = '<div class="vod-card-badges">' +
        '<span class="' + bCls + '">' + esc(bLabel) + '</span>' +
        (item.imdbRating ? '<span class="poster-rate-pill">★ ' + esc(item.imdbRating) + '</span>' : '') +
      '</div>';
    }
    var actionAttr = item.isResumeDirect
      ? ('data-resume-url="' + esc(item.url) + '"')
      : ('data-detail-kind="' + kind + '" data-detail-id="' + esc(item.id) + '"');
    return (
      '<button class="vod-card focusable" data-zone="' + zone + '" data-grid-idx="' + gridIdx + '" ' + actionAttr + '>' +
        '<img class="vod-card-img" src="' + esc(item.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
        badges +
        '<div class="vod-card-title">' + esc(title) + '</div>' +
      '</button>'
    );
  }

  function maybeFetchStremioGenreForCat(kind, catDef) {
    if (!state.prefs.useNuvio || !catDef || !catDef.engGenre) return;
    var key = kind + ':' + catDef.id;
    if (state.vodGenreFetched[key]) return;
    state.vodGenreFetched[key] = true;
    var addons = state.prefs.nuvioAddons || [];
    var cinAddon = null;
    for (var i = 0; i < addons.length; i++) {
      if (addons[i] && addons[i].id === 'com.linvo.cinemeta' && addons[i].enabled !== false) { cinAddon = addons[i]; break; }
    }
    if (!cinAddon) return;
    var url = addonBaseUrl(cinAddon.url) + '/catalog/' + kind + '/top/genre=' + encodeURIComponent(catDef.engGenre) + '.json';
    httpGetText(url, function (txt) {
      try {
        var data = JSON.parse(txt);
        var metas = (data && Array.isArray(data.metas)) ? data.metas : [];
        var mapped = [];
        for (var m = 0; m < metas.length; m++) {
          if (!metas[m] || !metas[m].id) continue;
          var item = mapNuvioMetaToItem(metas[m], kind, cinAddon, 'genre:' + (catDef.genrePt || catDef.engGenre));
          if (catDef.genrePt && item.genresPt.indexOf(catDef.genrePt) < 0) item.genresPt.push(catDef.genrePt);
          mapped.push(item);
        }
        var added = (kind === 'movie') ? mergeUniqueNuvio(state.nuvioMovies, mapped) : mergeUniqueNuvio(state.nuvioSeries, mapped);
        if (added > 0) {
          updateHomeCounters();
          rerenderCatalogPreservingFocus(kind);
        }
      } catch (e) {}
    }, function () {});
  }

  function renderVodSection(kind) {
    var isMovie = kind === 'movie';
    var baseList = isMovie ? getCombinedMovies() : getCombinedSeries();
    var cats = isMovie ? MOVIE_SIDEBAR_CATS : SERIES_SIDEBAR_CATS;
    var activeCat = isMovie ? (state.movieCat || 'ALL') : (state.seriesCat || 'ALL');
    var sortMode = isMovie ? (state.movieSort || 'year') : (state.seriesSort || 'year');
    var query = String(isMovie ? (state.movieQuery || '') : (state.seriesQuery || '')).trim().toLowerCase();
    var zone = isMovie ? 'movies' : 'series';
    var catAttr = isMovie ? 'data-mcat' : 'data-scat';
    var sideEl = $(isMovie ? 'movieCatList' : 'seriesCatList');
    var gridEl = $(isMovie ? 'moviesGrid' : 'seriesGrid');
    var moreEl = $(isMovie ? 'moviesLoadMoreWrap' : 'seriesLoadMoreWrap');
    var topCountEl = $(isMovie ? 'moviesTotalTop' : 'seriesTotalTop');
    var sortBtnEl = $(isMovie ? 'btnMovieSort' : 'btnSeriesSort');
    var metaEl = $(isMovie ? 'moviesGridMeta' : 'seriesGridMeta');

    var counts = {};
    var resumeCount = getResumeItemsForKind(kind, baseList).length;
    var ci;
    for (ci = 0; ci < cats.length; ci++) counts[cats[ci].id] = 0;
    counts.RESUME = resumeCount;
    for (var bi = 0; bi < baseList.length; bi++) {
      var bit = baseList[bi];
      for (ci = 0; ci < cats.length; ci++) {
        if (cats[ci].id === 'RESUME') continue;
        if (itemMatchesVodCat(kind, bit, cats[ci])) counts[cats[ci].id]++;
      }
    }

    var sideHtml = '';
    for (ci = 0; ci < cats.length; ci++) {
      var cd = cats[ci];
      var isAct = cd.id === activeCat;
      sideHtml +=
        '<button class="vod-cat-row focusable' + (isAct ? ' active' : '') + '" data-zone="' + zone + '" ' + catAttr + '="' + cd.id + '">' +
          '<span class="vod-cat-name">' + esc(cd.label) + '</span>' +
          '<span class="vod-cat-count">' + fmtNum(counts[cd.id] || 0) + '</span>' +
        '</button>';
    }
    if (sideEl) sideEl.innerHTML = sideHtml;
    if (sortBtnEl) sortBtnEl.textContent = vodSortLabel(sortMode);
    if (topCountEl) topCountEl.textContent = fmtNum(counts.ALL || 0) + (isMovie ? ' filmes' : ' séries');

    if (isMovie && activeCat === 'ADULTOS' && !state.movieAdultUnlocked) {
      if (metaEl) metaEl.textContent = 'Bloqueado · PIN';
      if (gridEl) {
        gridEl.innerHTML =
          '<div class="vod-adult-box">' +
            '<h3>🔒 Filmes - Adultos (+18)</h3>' +
            '<p>Esta pasta é protegida por senha (PIN padrão: 0000). Conteúdos +18 são carregados exclusivamente dos seus próprios addons conectados.</p>' +
            '<button class="pill-action-btn primary focusable" data-zone="movies" id="btnUnlockMovieAdult">Desbloquear com PIN</button>' +
          '</div>';
      }
      if (moreEl) moreEl.innerHTML = '';
      return;
    }

    var filtered = filterVodByCategory(kind, baseList, activeCat);
    if (query.length >= 2) {
      var qOut = [];
      for (var qi = 0; qi < filtered.length; qi++) {
        var qit = filtered[qi];
        var qnm = String((qit.title || qit.name || '') + ' ' + (qit.genre || '')).toLowerCase();
        var inSearch = Array.isArray(qit.catalogBuckets) && qit.catalogBuckets.indexOf('search') >= 0;
        if (qnm.indexOf(query) >= 0 || inSearch) qOut.push(qit);
      }
      filtered = qOut;
    }

    var catDef = findVodCatDef(kind, activeCat);
    if (filtered.length < 10 && catDef && catDef.engGenre && !query) {
      maybeFetchStremioGenreForCat(kind, catDef);
    }

    var sorted = sortVodItems(filtered, sortMode, kind);
    var totalPages = Math.max(1, Math.ceil(sorted.length / VOD_PAGE_SIZE));
    var curPage = isMovie ? (state.moviePage || 1) : (state.seriesPage || 1);
    if (curPage > totalPages) curPage = totalPages;
    if (curPage < 1) curPage = 1;
    if (isMovie) state.moviePage = curPage;
    else state.seriesPage = curPage;

    var start = (curPage - 1) * VOD_PAGE_SIZE;
    var slice = sorted.slice(start, start + VOD_PAGE_SIZE);
    if (metaEl) metaEl.textContent = fmtNum(sorted.length) + ' itens · Pág. ' + curPage + '/' + totalPages;

    var cardsHtml = '';
    for (var s = 0; s < slice.length; s++) {
      cardsHtml += vodPosterCardHtml(slice[s], kind, s);
    }
    if (gridEl) {
      gridEl.innerHTML = cardsHtml || ('<div class="vod-empty-msg">' + (state.nuvioLoading ? 'Carregando biblioteca Nuvio & Stremio...' : (activeCat === 'RESUME' ? 'Nenhum título em andamento ainda.' : (activeCat === 'FAV' ? 'Nenhum favorito salvo nesta aba.' : 'Nenhum título encontrado nesta pasta.'))) + '</div>');
    }

    if (moreEl) {
      var pHtml = '<div class="vod-pager-row">';
      if (totalPages > 1) {
        if (curPage > 1) pHtml += '<button class="pill-btn-sm focusable" data-zone="' + zone + '" id="' + (isMovie ? 'btnMoviePrevPage' : 'btnSeriesPrevPage') + '">← Anterior</button>';
        pHtml += '<span class="vod-grid-meta">Página ' + curPage + ' / ' + totalPages + '</span>';
        if (curPage < totalPages) pHtml += '<button class="pill-btn-sm focusable" data-zone="' + zone + '" id="' + (isMovie ? 'btnMovieNextPage' : 'btnSeriesNextPage') + '">Próxima →</button>';
      }
      if (state.prefs.useNuvio && !query && activeCat !== 'RESUME' && activeCat !== 'FAV' && activeCat !== 'ADULTOS') {
        pHtml += '<button class="pill-action-btn secondary focusable" data-zone="' + zone + '" id="' + (isMovie ? 'btnLoadMoreNuvioMovies' : 'btnLoadMoreNuvioSeries') + '">+ Carregar mais do Stremio/Nuvio</button>';
      }
      pHtml += '</div>';
      moreEl.innerHTML = pHtml;
    }
  }

  function renderMoviesView() {
    renderVodSection('movie');
  }

  function renderSeriesView() {
    renderVodSection('series');
  }

  function renderDetailView() {
    var ctx = state.detailCtx;
    if (!ctx) return;
    state.detailStreamsList = [];
    if (ctx.kind === 'movie') {
      var m = findMovieById(ctx.id);
      if (!m) return;
      $('detailTopTitle').textContent = m.title;
      var saved = m.url ? state.progress[m.url] : null;
      var favKey = m.isNuvio ? ('nuvio:' + m.id) : ('vod:' + m.url);
      var actionsHtml =
        '<button class="pill-action-btn primary focusable" data-zone="detail" id="btnDetailPlayMovie">▶ ' + (saved && saved.sec > 20 ? 'Continuar (' + fmtSeconds(saved.sec) + ')' : 'Assistir agora') + '</button>' +
        '<button class="pill-action-btn secondary focusable" data-zone="detail" id="btnDetailFavMovie">' + (state.favorites[favKey] ? '★ Favoritado' : '☆ Favoritar') + '</button>';

      $('detailBody').innerHTML =
        '<div class="detail-layout">' +
          '<img class="detail-poster" src="' + esc(m.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="detail-info">' +
            '<div class="detail-title">' + esc(m.title) + (m.isNuvio ? '<span class="nuvio-tag">' + esc(m.sourceBadge || 'NUVIO') + '</span>' : '') + '</div>' +
            '<div class="detail-meta">' + esc(m.genre || 'Filme') + (m.year ? ' · ' + esc(m.year) : '') + (m.runtime ? ' · ' + esc(m.runtime) : '') + (m.rating ? ' · ' + esc(m.rating) : '') + '</div>' +
            '<div class="detail-extra-meta" id="detailMetaExtra"></div>' +
            '<div class="ratings-bar" id="detailRatingsBar"></div>' +
            '<div class="detail-desc">' + esc(m.synopsis || (m.isNuvio ? 'Carregando sinopse na Biblioteca Nuvio & Stremio...' : 'Disponivel para reproducao sob demanda no RMF PLAY.')) + '</div>' +
            '<div class="detail-actions">' + actionsHtml + '</div>' +
            '<div class="set-pane-sub" id="detailPlayHint" style="margin-top:8px;"></div>' +
            (m.isNuvio ? '<div class="nuvio-streams-box" id="detailNuvioStreams" style="display:none;"></div>' : '') +
          '</div>' +
        '</div>';

      maybeEnrichWithTmdb('movie', m.title, m.id, m.imdbId);

      if (m.isNuvio) {
        var reqMovieId = m.id;
        fetchNuvioMeta(m, function (meta) {
          if (!state.detailCtx || state.detailCtx.id !== reqMovieId || !meta) return;
          var descEl = document.querySelector('#detailBody .detail-desc');
          var extraEl = $('detailMetaExtra');
          if (descEl && meta.description && !state.prefs.useTmdb) descEl.textContent = meta.description;
          if (extraEl) {
            var bits = [];
            if (Array.isArray(meta.director) && meta.director.length) bits.push('Direcao: ' + meta.director.slice(0, 2).join(', '));
            if (Array.isArray(meta.cast) && meta.cast.length) bits.push('Elenco: ' + meta.cast.slice(0, 4).join(', '));
            extraEl.textContent = bits.join(' · ');
          }
        });
        fetchNuvioStreams('movie', m.nuvioId, m.title, 0, 0, function (streams) {
          if (!state.detailCtx || state.detailCtx.id !== reqMovieId) return;
          state.detailStreamsList = streams || [];
          state.detailStreamsCtx = { kind: 'movie', streamId: m.nuvioId };
          var hintEl = $('detailPlayHint');
          if (hintEl) {
            if (streams && streams.length > 0) {
              hintEl.textContent = '✓ Pronto para reproduzir no player interno (' + streams.length + ' fonte(s))';
            } else if (state.nuvioLastHadTorrent) {
              hintEl.textContent = 'Addon retornou torrent: configure o Servidor Stremio Local em Ajustes -> Integracoes.';
            } else {
              hintEl.textContent = 'Catalogo oficial (capas e sinopses). Para assistir direto, conecte seu servidor Nuvio (manifest.json) ou conta Stremio em Ajustes -> Integracoes.';
            }
          }
          var box = $('detailNuvioStreams');
          if (box) {
            if (streams && streams.length > 1) {
              box.innerHTML = renderNuvioStreamsHtml(streams, m.title);
              box.style.display = 'flex';
            } else {
              box.innerHTML = '';
              box.style.display = 'none';
            }
          }
        });
      }
    } else {
      var s = findSeriesById(ctx.id);
      if (!s) return;
      $('detailTopTitle').textContent = s.name;
      var seasons = s.seasons || [];
      var sIdx = ctx.seasonIdx || 0;
      if (sIdx >= seasons.length) sIdx = 0;
      var curSea = seasons[sIdx];
      var firstEp = (curSea && curSea.episodes && curSea.episodes.length) ? curSea.episodes[0] : null;
      var sFavKey = s.isNuvio ? ('nuvio:' + s.id) : ('vod:' + s.id);
      var playSerLabel = firstEp
        ? ('▶ Assistir agora (T' + curSea.number + 'E' + ('0' + firstEp.number).slice(-2) + ')')
        : '▶ Assistir agora (T1E01)';
      var serActionsHtml =
        '<button class="pill-action-btn primary focusable" data-zone="detail" id="btnDetailPlaySeries">' + playSerLabel + '</button>' +
        '<button class="pill-action-btn secondary focusable" data-zone="detail" id="btnDetailFavSeries">' + (state.favorites[sFavKey] ? '★ Favoritada' : '☆ Favoritar') + '</button>';
      var seaTabs = '';
      for (var t = 0; t < seasons.length; t++) {
        seaTabs += '<button class="chip-btn focusable' + (t === sIdx ? ' active' : '') + '" data-zone="detail" data-sea-idx="' + t + '">' + esc(seasons[t].title || ('Temporada ' + seasons[t].number)) + '</button>';
      }
      var epsHtml = '';
      if (curSea && curSea.episodes) {
        for (var e = 0; e < curSea.episodes.length; e++) {
          var ep = curSea.episodes[e];
          epsHtml += '<button class="ep-card focusable" data-zone="detail" data-ep-idx="' + e + '">▶ ' + esc(ep.number ? ('E' + ('0' + ep.number).slice(-2) + ' · ') : '') + esc(ep.title || 'Episodio') + '</button>';
        }
      }
      $('detailBody').innerHTML =
        '<div class="detail-layout">' +
          '<img class="detail-poster" src="' + esc(s.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="detail-info">' +
            '<div class="detail-title">' + esc(s.name) + (s.isNuvio ? '<span class="nuvio-tag">' + esc(s.sourceBadge || 'NUVIO') + '</span>' : '') + '</div>' +
            '<div class="detail-meta">' + esc(s.genre || 'Serie') + (s.year ? ' · ' + esc(s.year) : '') + (seasons.length ? (' · ' + seasons.length + ' temp.') : '') + (s.rating ? ' · ' + esc(s.rating) : '') + '</div>' +
            '<div class="detail-extra-meta" id="detailMetaExtra"></div>' +
            '<div class="ratings-bar" id="detailRatingsBar"></div>' +
            '<div class="detail-desc">' + esc(s.description || (s.isNuvio ? 'Carregando temporadas e episodios na Biblioteca Nuvio & Stremio...' : 'Organizada por temporadas e episodios no RMF PLAY.')) + '</div>' +
            '<div class="detail-actions">' + serActionsHtml + '</div>' +
            '<div class="set-pane-sub" id="detailPlayHint" style="margin-top:8px;"></div>' +
            '<div class="chip-strip" id="detailSeriesSeasons">' + seaTabs + '</div>' +
            '<div class="episodes-grid" id="detailSeriesEpisodes">' + (epsHtml || (s.isNuvio ? '<div class="set-pane-sub">Carregando episodios...</div>' : '')) + '</div>' +
            (s.isNuvio ? '<div class="nuvio-streams-box" id="detailNuvioStreams" style="display:none;"></div>' : '') +
          '</div>' +
        '</div>';

      maybeEnrichWithTmdb('series', s.name, s.id, s.imdbId);

      if (s.isNuvio && seasons.length === 0) {
        var reqSeriesId = s.id;
        fetchNuvioMeta(s, function (meta) {
          if (!state.detailCtx || state.detailCtx.id !== reqSeriesId) return;
          if (meta && s.seasons && s.seasons.length > 0) {
            renderDetailView();
            setFocus($('btnDetailPlaySeries') || document.querySelector('#detailSeriesEpisodes .focusable') || $('detailBackBtn'));
          } else if ($('detailSeriesEpisodes')) {
            $('detailSeriesEpisodes').innerHTML = '<div class="set-pane-sub">Nenhum episodio listado para esta serie.</div>';
          }
        });
      }
    }
  }

  function renderPlaylistsView() {
    var html = '';
    for (var i = 0; i < state.playlists.length; i++) {
      var pl = state.playlists[i];
      var isAct = (pl.id === state.activePlaylistId);
      html +=
        '<div class="pl-card' + (isAct ? ' active-pl' : '') + '">' +
          '<div class="pl-card-left">' +
            '<div class="pl-ico"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg></div>' +
            '<div>' +
              '<div class="pl-name">' + esc(pl.name) + '</div>' +
              '<div class="pl-stats">' + fmtNum(pl.liveCount || 0) + ' canais &nbsp;&nbsp; ' + fmtNum(pl.movieCount || 0) + ' filmes &nbsp;&nbsp; ' + fmtNum(pl.seriesCount || 0) + ' series</div>' +
              '<div class="pl-dates">Adicionado: ' + esc(pl.addedAt || todayIso()) + ' &nbsp;&nbsp; Ultima atualizacao: ' + esc(pl.updatedAt || todayIso()) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pl-actions">' +
            (isAct ? '<span class="pl-active-badge">ATIVA</span>' : '') +
            '<button class="pill-btn-sm primary focusable" data-zone="playlists" data-pl-activate="' + esc(pl.id) + '">' + (isAct ? 'Atualizar' : 'Usar lista') + '</button>' +
            (pl.id !== 'rmf-default' ? '<button class="pill-btn-sm danger focusable" data-zone="playlists" data-pl-delete="' + esc(pl.id) + '">Remover</button>' : '') +
          '</div>' +
        '</div>';
    }
    $('playlistsList').innerHTML = html;
  }

  function renderVideosView() {
    var html = '';
    for (var i = 0; i < state.customVideos.length; i++) {
      var v = state.customVideos[i];
      html +=
        '<div class="pl-card">' +
          '<div class="pl-card-left">' +
            '<div class="pl-ico">▶</div>' +
            '<div>' +
              '<div class="pl-name">' + esc(v.name) + '</div>' +
              '<div class="pl-dates">' + esc(v.url) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pl-actions">' +
            '<button class="pill-btn-sm primary focusable" data-zone="videos" data-vid-play="' + i + '">Assistir</button>' +
            '<button class="pill-btn-sm danger focusable" data-zone="videos" data-vid-del="' + i + '">Remover</button>' +
          '</div>' +
        '</div>';
    }
    if (!html) {
      html =
        '<div class="pl-card">' +
          '<div class="pl-card-left">' +
            '<div class="pl-ico">🎬</div>' +
            '<div>' +
              '<div class="pl-name">Nenhum video personalizado ainda</div>' +
              '<div class="pl-dates">Clique em "+ Adicionar video" para salvar links diretos MP4, MKV ou M3U8.</div>' +
            '</div>' +
          '</div>' +
          '<div class="pl-actions">' +
            '<button class="pill-btn-sm primary focusable" data-zone="videos" id="btnVideosJumpMovies">Abrir Filmes</button>' +
          '</div>' +
        '</div>';
    }
    $('videosList').innerHTML = html;
  }

  // =========================================================
  // SETTINGS 2-COLUMN SPLIT (IMG_2875..2879)
  // =========================================================
  function renderSettingsMenu(keepFocusId) {
    var html = '';
    for (var i = 0; i < SETTINGS_ITEMS.length; i++) {
      var it = SETTINGS_ITEMS[i];
      var isAct = (state.settingsSection === it.id);
      var toggleHtml = '';
      if (it.type === 'toggle') {
        var on = !!state.prefs[it.key];
        toggleHtml = '<span class="toggle-pill' + (on ? ' on' : '') + '"><span class="toggle-knob"></span></span>';
      }
      html +=
        '<button class="set-menu-row focusable' + (isAct ? ' active-section' : '') + '" data-zone="settings-menu" data-set-id="' + it.id + '" id="setMenu_' + it.id + '">' +
          '<span class="set-menu-lbl">' + esc(it.label) + '</span>' +
          toggleHtml +
        '</button>';
    }
    $('settingsMenuList').innerHTML = html;
    renderSettingsDetail();
    if (keepFocusId && $(keepFocusId)) setFocus($(keepFocusId));
  }

  function collectAllGroupNames() {
    var map = {}, order = [];
    for (var i = 0; i < state.liveChannels.length; i++) {
      var g = state.liveChannels[i].group || 'OUTROS';
      if (!map[g]) { map[g] = true; order.push(g); }
    }
    return order;
  }

  function renderSettingsDetail() {
    var pane = $('settingsDetailPane');
    if (!pane) return;
    var id = state.settingsSection || 'info';
    var pl = getActivePlaylist();
    var html = '';

    if (id === 'info') {
      html =
        '<div class="set-pane-section">' +
          '<div class="set-pane-heading">Informacoes do RMF PLAY</div>' +
          '<div class="info-kv-table">' +
            '<div class="info-kv-row"><span>Criado por</span><span>Robson Miranda</span></div>' +
            '<div class="info-kv-row"><span>Licenca</span><span>100% Livre e Gratuito</span></div>' +
            '<div class="info-kv-row"><span>Dispositivos</span><span>Todos os dispositivos</span></div>' +
            '<div class="info-kv-row"><span>Versao do aplicativo</span><span>' + (window.RMFAndroidBridge ? '3.18.0 · Android TV' : '3.18.0 · Samsung Tizen') + '</span></div>' +
            '<div class="info-kv-row"><span>Playlist ativa</span><span>' + esc(pl ? pl.name : DEFAULT_NAME) + '</span></div>' +
            '<div class="info-kv-row"><span>Canais e Radios</span><span>' + fmtNum(state.liveChannels.length) + '</span></div>' +
            '<div class="info-kv-row"><span>Biblioteca Nuvio &amp; Stremio</span><span>' + fmtNum(state.nuvioMovies.length) + ' filmes · ' + fmtNum(state.nuvioSeries.length) + ' series</span></div>' +
            '<div class="info-kv-row"><span>Motor de video</span><span>' + esc(window.TVPlayer.getEngineLabel(false)) + '</span></div>' +
          '</div>' +
        '</div>';
    } else if (id === 'theme') {
      html = '<div class="set-pane-section"><div class="set-pane-heading">Escolha o tema (tema atual mantido)</div><div class="theme-cards-grid">';
      for (var t = 0; t < THEMES.length; t++) {
        var th = THEMES[t];
        var isCur = (state.prefs.theme || 'midnight') === th.id;
        html +=
          '<button class="theme-card focusable' + (isCur ? ' active-theme' : '') + (th.light ? ' light-card' : '') + '" data-zone="settings-right" data-theme-id="' + th.id + '" style="background:' + th.bg + ';">' +
            (isCur ? '<span class="theme-card-badge">TEMA ATUAL ✓</span>' : '') +
            '<div class="theme-card-name">' + esc(th.name) + '</div>' +
            '<div class="theme-card-desc">' + esc(th.desc) + '</div>' +
          '</button>';
      }
      html += '</div></div>';
    } else if (id === 'lang') {
      html = '<div class="set-pane-section"><div class="set-pane-heading">Idioma do aplicativo</div>';
      for (var l = 0; l < LANGUAGES.length; l++) {
        var lg = LANGUAGES[l];
        var sel = (state.prefs.lang || 'pt') === lg.id;
        html += '<button class="set-option-bar focusable' + (sel ? ' selected' : '') + '" data-zone="settings-right" data-lang-id="' + lg.id + '"><span>' + esc(lg.name) + '</span><span class="set-check">' + (sel ? '✓' : '') + '</span></button>';
      }
      html += '</div>';
    } else if (id === 'format') {
      html = '<div class="set-pane-section"><div class="set-pane-heading">Formato de fluxo (stream)</div>';
      for (var f = 0; f < STREAM_FORMATS.length; f++) {
        var fm = STREAM_FORMATS[f];
        var fs = (state.prefs.streamFormat || 'auto') === fm.id;
        html += '<button class="set-option-bar focusable' + (fs ? ' selected' : '') + '" data-zone="settings-right" data-fmt-id="' + fm.id + '"><span>' + esc(fm.name) + '</span><span class="set-check">' + (fs ? '✓' : '') + '</span></button>';
      }
      html += '</div>';
    } else if (id === 'manageCats') {
      var groups = collectAllGroupNames();
      html = '<div class="set-pane-section"><div class="set-pane-heading">Ocultar ou exibir categorias</div>';
      for (var g = 0; g < groups.length; g++) {
        var gn = groups[g];
        var visible = !state.prefs.hiddenCats[gn];
        html += '<button class="set-option-bar focusable' + (visible ? ' selected' : '') + '" data-zone="settings-right" data-toggle-cat-vis="' + esc(gn) + '"><span>' + esc(gn) + '</span><span class="set-check">' + (visible ? 'Visivel ✓' : 'Oculta') + '</span></button>';
      }
      html += '</div>';
    } else if (id === 'quickCats') {
      var qgroups = collectAllGroupNames();
      html = '<div class="set-pane-section"><div class="set-pane-heading">Fixar categorias rapidas no topo</div>';
      for (var q = 0; q < qgroups.length; q++) {
        var qn = qgroups[q];
        var pinned = state.prefs.quickCats.indexOf(qn) >= 0;
        html += '<button class="set-option-bar focusable' + (pinned ? ' selected' : '') + '" data-zone="settings-right" data-toggle-cat-pin="' + esc(qn) + '"><span>' + esc(qn) + '</span><span class="set-check">' + (pinned ? 'Fixada 📌' : 'Fixar') + '</span></button>';
      }
      html += '</div>';
    } else if (id === 'customCats') {
      html =
        '<div class="set-pane-section">' +
          '<div class="pin-fields-row">' +
            '<input type="text" id="newCustomCatInput" class="form-bar-input focusable" data-zone="settings-right" placeholder="Nome da nova categoria..." />' +
            '<button class="pill-action-btn primary focusable" data-zone="settings-right" id="btnCreateCustomCat">+ Criar categoria</button>' +
          '</div>';
      for (var c = 0; c < state.prefs.customCats.length; c++) {
        var cc = state.prefs.customCats[c];
        html +=
          '<div class="set-option-bar">' +
            '<span>📁 ' + esc(cc.name) + ' (' + (cc.urls || []).length + ' canais)</span>' +
            '<button class="pill-btn-sm danger focusable" data-zone="settings-right" data-del-custom-cat="' + c + '">Remover</button>' +
          '</div>';
      }
      if (state.prefs.customCats.length === 0) {
        html += '<div class="set-pane-sub">Crie categorias personalizadas para organizar seus canais favoritos.</div>';
      }
      html += '</div>';
    } else if (id === 'pin') {
      html =
        '<div class="set-pane-section">' +
          '<div class="set-pane-heading">Bloqueio Parental por PIN</div>' +
          '<div class="set-pane-sub">PIN padrao da categoria +18: 0000. Altere abaixo para cadastrar sua propria senha de 4 digitos.</div>' +
          '<button class="set-option-bar focusable' + (state.prefs.pinEnabled ? ' selected' : '') + '" data-zone="settings-right" id="btnTogglePinPref"><span>Ativar bloqueio dos Ajustes</span><span class="set-check">' + (state.prefs.pinEnabled ? 'Ativo ✓' : 'Desativado') + '</span></button>' +
          '<div class="pin-fields-row">' +
            '<input type="password" maxlength="4" id="cfgPin1" class="form-bar-input focusable" data-zone="settings-right" placeholder="Novo PIN (4 digitos)" />' +
            '<input type="password" maxlength="4" id="cfgPin2" class="form-bar-input focusable" data-zone="settings-right" placeholder="Confirmar PIN" />' +
          '</div>' +
          '<button class="pill-action-btn primary focusable" data-zone="settings-right" id="btnSavePin">Salvar PIN</button>' +
        '</div>';
    } else if (id === 'storage') {
      html =
        '<div class="set-pane-section">' +
          '<div class="set-pane-heading">Armazenamento Local da TV</div>' +
          '<button class="set-option-bar focusable" data-zone="settings-right" id="btnClrFavs"><span>Limpar Favoritos</span><span class="set-check">' + Object.keys(state.favorites).length + ' itens</span></button>' +
          '<button class="set-option-bar focusable" data-zone="settings-right" id="btnClrProg"><span>Limpar Historico (Continuar assistindo)</span><span class="set-check">' + Object.keys(state.progress).length + ' itens</span></button>' +
          '<button class="set-option-bar focusable" data-zone="settings-right" id="btnClrVids"><span>Limpar Videos Personalizados</span><span class="set-check">' + state.customVideos.length + ' itens</span></button>' +
          '<button class="pill-action-btn danger focusable" data-zone="settings-right" id="btnClrAll">Limpar todos os dados locais</button>' +
        '</div>';
    } else if (id === 'time') {
      var off = parseInt(state.prefs.epgOffsetHours, 10) || 0;
      html =
        '<div class="set-pane-section">' +
          '<div class="set-pane-heading">Ajustes de Tempo e EPG</div>' +
          '<div class="buffer-row">' +
            '<button class="pill-btn-sm focusable" data-zone="settings-right" id="btnEpgOffMinus">− 1h</button>' +
            '<div class="set-option-bar" style="flex:1;justify-content:center;">Fuso EPG: ' + (off >= 0 ? '+' : '') + off + 'h</div>' +
            '<button class="pill-btn-sm focusable" data-zone="settings-right" id="btnEpgOffPlus">+ 1h</button>' +
          '</div>' +
          '<button class="set-option-bar focusable' + (state.prefs.clock12h ? ' selected' : '') + '" data-zone="settings-right" id="btnToggleClock12"><span>Formato 12 horas (AM/PM)</span><span class="set-check">' + (state.prefs.clock12h ? 'Ativo ✓' : '24h') + '</span></button>' +
        '</div>';
    } else if (id === 'highlights') {
      html =
        '<div class="set-pane-section">' +
          '<div class="set-pane-heading">Destaques da Pagina Inicial</div>' +
          '<button class="set-option-bar focusable' + (state.prefs.showHighlights !== false ? ' selected' : '') + '" data-zone="settings-right" id="btnTogHlStrip"><span>Mostrar faixa Continuar Assistindo</span><span class="set-check">' + (state.prefs.showHighlights !== false ? 'Ativo ✓' : 'Oculto') + '</span></button>' +
          '<button class="set-option-bar focusable' + (state.prefs.showHomeClock !== false ? ' selected' : '') + '" data-zone="settings-right" id="btnTogHomeClock"><span>Mostrar data e relogio no topo</span><span class="set-check">' + (state.prefs.showHomeClock !== false ? 'Ativo ✓' : 'Oculto') + '</span></button>' +
          '<button class="set-option-bar focusable' + (state.prefs.showHomeFooter !== false ? ' selected' : '') + '" data-zone="settings-right" id="btnTogHomeFooter"><span>Mostrar rodape informativo</span><span class="set-check">' + (state.prefs.showHomeFooter !== false ? 'Ativo ✓' : 'Oculto') + '</span></button>' +
        '</div>';
    } else if (id === 'player') {
      var le = state.prefs.liveEngine || 'native';
      var ve = state.prefs.vodEngine || 'native';
      html =
        '<div class="set-pane-section">' +
          '<div class="set-pane-heading">Player de canal</div>' +
          '<button class="set-option-bar focusable' + (le === 'html5' ? ' selected' : '') + '" data-zone="settings-right" data-live-eng="html5"><span>Player HTML5</span><span class="set-check">' + (le === 'html5' ? '✓' : '') + '</span></button>' +
          '<button class="set-option-bar focusable' + (le === 'native' ? ' selected' : '') + '" data-zone="settings-right" data-live-eng="native"><span>Player nativo</span><span class="set-check">' + (le === 'native' ? '✓' : '') + '</span></button>' +
          '<div class="set-pane-heading" style="margin-top:16px;">Player VOD</div>' +
          '<button class="set-option-bar focusable' + (ve === 'html5' ? ' selected' : '') + '" data-zone="settings-right" data-vod-eng="html5"><span>Player HTML5</span><span class="set-check">' + (ve === 'html5' ? '✓' : '') + '</span></button>' +
          '<button class="set-option-bar focusable' + (ve === 'native' ? ' selected' : '') + '" data-zone="settings-right" data-vod-eng="native"><span>Player nativo</span><span class="set-check">' + (ve === 'native' ? '✓' : '') + '</span></button>' +
          '<div class="set-pane-heading" style="margin-top:16px;">Buffer do Player</div>' +
          '<div class="buffer-row">' +
            '<button class="pill-btn-sm focusable" data-zone="settings-right" id="btnBufMinus">− 1s</button>' +
            '<div class="set-option-bar" style="flex:1;justify-content:center;">Tamanho do buffer: ' + (state.prefs.bufferSec || 6) + 's</div>' +
            '<button class="pill-btn-sm focusable" data-zone="settings-right" id="btnBufPlus">+ 1s</button>' +
          '</div>' +
          '<div class="set-pane-heading" style="margin-top:16px;">Audio &amp; Legendas (Acessibilidade / Surdos)</div>' +
          '<button class="set-option-bar focusable' + (state.prefs.preferPtAudio !== false ? ' selected' : '') + '" data-zone="settings-right" id="btnTogPreferPtAudio"><span>Priorizar Audio em Portugues (PT-BR / Dublado)</span><span class="set-check">' + (state.prefs.preferPtAudio !== false ? 'Ativo ✓' : 'Off') + '</span></button>' +
          '<button class="set-option-bar focusable' + (state.prefs.alwaysSubtitles !== false ? ' selected' : '') + '" data-zone="settings-right" id="btnTogAlwaysSubs"><span>Legendas Sempre Ativas (Acessibilidade / Surdos)</span><span class="set-check">' + (state.prefs.alwaysSubtitles !== false ? 'Ativo ✓' : 'Off') + '</span></button>' +
          '<button class="set-option-bar focusable' + (state.prefs.autoTranslateSubs !== false ? ' selected' : '') + '" data-zone="settings-right" id="btnTogAutoTransSubs"><span>Traduzir Legendas para Portugues (Automatico)</span><span class="set-check">' + (state.prefs.autoTranslateSubs !== false ? 'Ativo ✓' : 'Off') + '</span></button>' +
          '<div class="set-pane-heading" style="margin-top:12px;">Tamanho da Legenda</div>' +
          '<button class="set-option-bar focusable' + ((state.prefs.subSize || 'grande') === 'normal' ? ' selected' : '') + '" data-zone="settings-right" data-sub-size="normal"><span>Normal</span><span class="set-check">' + ((state.prefs.subSize || 'grande') === 'normal' ? '✓' : '') + '</span></button>' +
          '<button class="set-option-bar focusable' + ((state.prefs.subSize || 'grande') === 'grande' ? ' selected' : '') + '" data-zone="settings-right" data-sub-size="grande"><span>Grande (Padrao)</span><span class="set-check">' + ((state.prefs.subSize || 'grande') === 'grande' ? '✓' : '') + '</span></button>' +
          '<button class="set-option-bar focusable' + ((state.prefs.subSize || 'grande') === 'extra' ? ' selected' : '') + '" data-zone="settings-right" data-sub-size="extra"><span>Extra Grande (Alto Contraste)</span><span class="set-check">' + ((state.prefs.subSize || 'grande') === 'extra' ? '✓' : '') + '</span></button>' +
        '</div>';
    } else if (id === 'restore') {
      html =
        '<div class="set-pane-section">' +
          '<div class="set-pane-heading">Restaurar Padroes do RMF PLAY</div>' +
          '<div class="set-pane-sub">Restaura a lista oficial RMF PLAY e as configuracoes padrao (tema Midnight mantido).</div>' +
          '<button class="pill-action-btn primary focusable" data-zone="settings-right" id="btnRestoreDefaults">Restaurar e atualizar agora</button>' +
        '</div>';
    } else if (id === 'integrations' || id === 'useTmdb') {
      var nuvOn = !!state.prefs.useNuvio;
      var nuvAddons = state.prefs.nuvioAddons || [];
      var nuvListHtml = '';
      for (var na = 0; na < nuvAddons.length; na++) {
        var ad = nuvAddons[na];
        var adOn = ad.enabled !== false;
        nuvListHtml +=
          '<div class="nuvio-addon-row">' +
            '<div class="nuvio-addon-meta">' +
              '<div class="nuvio-addon-title">' + esc(ad.name || ad.id) + '</div>' +
              '<div class="nuvio-addon-sub">' + esc(ad.url) + '</div>' +
            '</div>' +
            '<div class="nuvio-addon-actions">' +
              '<button class="pill-btn-sm focusable' + (adOn ? ' active' : '') + '" data-zone="settings-right" data-nuvio-toggle="' + na + '">' + (adOn ? 'Ativo ✓' : 'Off') + '</button>' +
              (!ad.builtin ? '<button class="pill-btn-sm danger focusable" data-zone="settings-right" data-nuvio-del="' + na + '">Remover</button>' : '') +
            '</div>' +
          '</div>';
      }
      var tmOn = !!state.prefs.useTmdb;
      var mdOn = !!state.prefs.useMdblist;
      var pMap = state.prefs.mdbProviders || {};
      var provDefs = [
        { k: 'imdb', label: 'IMDb' },
        { k: 'tomatoes', label: 'Rotten Tomatoes' },
        { k: 'popcorn', label: 'RT Publico' },
        { k: 'metacritic', label: 'Metacritic' },
        { k: 'metacriticuser', label: 'Metacritic Publico' },
        { k: 'trakt', label: 'Trakt' },
        { k: 'letterboxd', label: 'Letterboxd' },
        { k: 'tmdb', label: 'TMDB' }
      ];
      var provHtml = '';
      for (var pv = 0; pv < provDefs.length; pv++) {
        var pd = provDefs[pv];
        var pAct = pMap[pd.k] !== false;
        provHtml += '<button class="set-option-bar focusable' + (pAct ? ' selected' : '') + '" data-zone="settings-right" data-mdb-prov="' + pd.k + '"><span>' + pd.label + '</span><span class="set-check">' + (pAct ? '✓' : 'Off') + '</span></button>';
      }
      html =
        '<div class="set-pane-section">' +
          '<div class="set-pane-heading">Integracoes</div>' +
          '<div class="integ-group-card">' +
            '<div class="integ-head">' +
              '<div class="integ-ico integ-ico-nuvio">NS</div>' +
              '<div class="integ-head-text">' +
                '<div class="integ-title">Biblioteca Nuvio &amp; Stremio (Addons + Conta Stremio)</div>' +
                '<div class="integ-sub">Filmes vao para Filmes e Series vao para Series · Carrosseis por categoria</div>' +
              '</div>' +
            '</div>' +
            '<div class="set-pane-heading" style="margin-top:4px;">Configuracao Rapida pelo PC ou Celular (sem digitar no controle!)</div>' +
            '<div class="set-pane-sub" id="tvIntegSyncStatus">' + esc(state.syncRoom ? ((state.syncConnected ? 'Conectado! Digite o codigo ' + state.syncRoom + ' no PC ou Celular.' : 'Conectando sala ' + state.syncRoom + '...')) : 'Gere um codigo e envie seus addons e servidor pelo Painel Web ou PowerShell.') + '</div>' +
            (state.syncRoom ? '<div class="set-option-bar selected"><span>Codigo da TV</span><span class="set-check" style="font-size:22px;letter-spacing:0.08em;">' + esc(state.syncRoom) + '</span></div>' : '') +
            '<button class="pill-action-btn primary focusable" data-zone="settings-right" id="btnStartIntegSync">' + (state.syncRoom ? '🔄 Gerar Novo Codigo' : '📡 Gerar Codigo para Receber do PC/Celular') + '</button>' +
            '<button class="set-option-bar focusable' + (nuvOn ? ' selected' : '') + '" data-zone="settings-right" data-toggle-pref="useNuvio" style="margin-top:10px;"><span>Ativar Biblioteca Nuvio &amp; Stremio</span><span class="set-check">' + (nuvOn ? 'Ativo ✓' : 'Desativado') + '</span></button>' +
            '<div class="set-pane-sub">' + esc(state.nuvioSyncStatus) + '</div>' +
            '<input type="text" id="cfgNuvioAddonUrl" class="form-bar-input focusable" data-zone="settings-right" placeholder="http://SEU_IP:PORTA/manifest.json ou https://.../manifest.json" value="" />' +
            '<div class="pin-fields-row">' +
              '<button class="pill-action-btn primary focusable" data-zone="settings-right" id="btnInstallNuvioAddon">+ Instalar Addon</button>' +
              '<button class="pill-action-btn secondary focusable" data-zone="settings-right" id="btnSyncNuvioNow">Sincronizar Biblioteca</button>' +
            '</div>' +
            '<button class="pill-action-btn secondary focusable" data-zone="settings-right" id="btnAddStremioPubDomain">+ Stremio Oficial: Public Domain Movies</button>' +
            '<div class="set-pane-heading" style="margin-top:12px;">Importar Addons da Conta Stremio</div>' +
            '<div class="pin-fields-row">' +
              '<input type="text" id="cfgStremioEmail" class="form-bar-input focusable" data-zone="settings-right" placeholder="E-mail da conta Stremio" value="" />' +
              '<input type="password" id="cfgStremioPass" class="form-bar-input focusable" data-zone="settings-right" placeholder="Senha (nao e salva)" value="" />' +
            '</div>' +
            '<button class="pill-action-btn primary focusable" data-zone="settings-right" id="btnImportStremioAccount">' + (state.stremioImporting ? 'Importando...' : 'Importar addons Stremio') + '</button>' +
            '<div class="set-pane-heading" style="margin-top:12px;">Servidor Stremio Local (torrents / infoHash)</div>' +
            '<input type="text" id="cfgStremioServerUrl" class="form-bar-input focusable" data-zone="settings-right" placeholder="http://192.168.1.19:11470 (ZimaOS 24h)" value="' + esc(state.prefs.stremioServerUrl || '') + '" />' +
            '<div class="pin-fields-row">' +
              '<button class="pill-action-btn secondary focusable" data-zone="settings-right" id="btnSaveStremioServer">Salvar Servidor Stremio</button>' +
              '<button class="pill-action-btn secondary focusable" data-zone="settings-right" id="btnUseDefaultPcStremio">Usar ZimaOS (192.168.1.19:11470)</button>' +
            '</div>' +
            '<div class="nuvio-addon-list">' + nuvListHtml + '</div>' +
          '</div>' +
          '<div class="integ-group-card">' +
            '<div class="integ-head">' +
              '<div class="integ-ico integ-ico-tmdb">THE<br/>MOVIE<br/>DB</div>' +
              '<div class="integ-head-text">' +
                '<div class="integ-title">Enriquecimento do TMDB</div>' +
                '<div class="integ-sub">Controles de enriquecimento de metadados</div>' +
              '</div>' +
            '</div>' +
            '<button class="set-option-bar focusable' + (tmOn ? ' selected' : '') + '" data-zone="settings-right" data-toggle-pref="useTmdb"><span>Ativar TMDB</span><span class="set-check">' + (tmOn ? 'Ativo ✓' : 'Desativado') + '</span></button>' +
            '<input type="text" id="cfgTmdbKey" class="form-bar-input focusable" data-zone="settings-right" placeholder="TMDB API Key (v3 gratuita de themoviedb.org)" value="' + esc(state.prefs.tmdbApiKey || '') + '" />' +
            '<div class="pin-fields-row">' +
              '<button class="pill-action-btn secondary focusable" data-zone="settings-right" id="btnCycleTmdbLang">Idioma: ' + esc(state.prefs.tmdbLang || 'pt-BR') + '</button>' +
              '<button class="pill-action-btn primary focusable" data-zone="settings-right" id="btnSaveIntegTmdb">Salvar TMDB</button>' +
            '</div>' +
            '<div class="integ-chip-grid">' +
              '<button class="set-option-bar focusable' + (state.prefs.tmdbPoster !== false ? ' selected' : '') + '" data-zone="settings-right" data-toggle-pref="tmdbPoster"><span>Capas / Posteres</span><span class="set-check">' + (state.prefs.tmdbPoster !== false ? '✓' : 'Off') + '</span></button>' +
              '<button class="set-option-bar focusable' + (state.prefs.tmdbSynopsis !== false ? ' selected' : '') + '" data-zone="settings-right" data-toggle-pref="tmdbSynopsis"><span>Sinopses</span><span class="set-check">' + (state.prefs.tmdbSynopsis !== false ? '✓' : 'Off') + '</span></button>' +
            '</div>' +
            '<button class="set-option-bar focusable' + (state.prefs.tmdbExtras !== false ? ' selected' : '') + '" data-zone="settings-right" data-toggle-pref="tmdbExtras"><span>Generos, ano e nota TMDB</span><span class="set-check">' + (state.prefs.tmdbExtras !== false ? '✓' : 'Off') + '</span></button>' +
          '</div>' +
          '<div class="integ-group-card">' +
            '<div class="integ-head">' +
              '<div class="integ-ico integ-ico-mdblist">M</div>' +
              '<div class="integ-head-text">' +
                '<div class="integ-title">Notas do MDBList</div>' +
                '<div class="integ-sub">Provedores externos de notas</div>' +
              '</div>' +
            '</div>' +
            '<button class="set-option-bar focusable' + (mdOn ? ' selected' : '') + '" data-zone="settings-right" data-toggle-pref="useMdblist"><span>Ativar notas MDBList</span><span class="set-check">' + (mdOn ? 'Ativo ✓' : 'Desativado') + '</span></button>' +
            '<input type="text" id="cfgMdbKey" class="form-bar-input focusable" data-zone="settings-right" placeholder="MDBList API Key (gratuita em mdblist.com)" value="' + esc(state.prefs.mdblistApiKey || '') + '" />' +
            '<button class="pill-action-btn primary focusable" data-zone="settings-right" id="btnSaveIntegMdb">Salvar MDBList</button>' +
            '<div class="integ-chip-grid">' +
              '<button class="set-option-bar focusable' + (state.prefs.mdbAverage !== false ? ' selected' : '') + '" data-zone="settings-right" data-toggle-pref="mdbAverage"><span>Exibir Media Geral</span><span class="set-check">' + (state.prefs.mdbAverage !== false ? '✓' : 'Off') + '</span></button>' +
              '<button class="set-option-bar focusable' + (state.prefs.mdbPercent ? ' selected' : '') + '" data-zone="settings-right" data-toggle-pref="mdbPercent"><span>Normalizar em %</span><span class="set-check">' + (state.prefs.mdbPercent ? '✓' : 'Off') + '</span></button>' +
            '</div>' +
            '<div class="integ-chip-grid">' + provHtml + '</div>' +
          '</div>' +
        '</div>';
    } else {
      var found = null;
      for (var s = 0; s < SETTINGS_ITEMS.length; s++) if (SETTINGS_ITEMS[s].id === id) { found = SETTINGS_ITEMS[s]; break; }
      if (found && found.type === 'toggle') {
        var isOn = !!state.prefs[found.key];
        html =
          '<div class="set-pane-section">' +
            '<div class="set-pane-heading">' + esc(found.label) + '</div>' +
            '<button class="set-option-bar focusable' + (isOn ? ' selected' : '') + '" data-zone="settings-right" data-toggle-pref="' + found.key + '">' +
              '<span>Status atual: ' + (isOn ? 'ATIVADO' : 'DESATIVADO') + '</span>' +
              '<span class="set-check">' + (isOn ? '✓' : '') + '</span>' +
            '</button>' +
          '</div>';
      }
    }

    pane.innerHTML = html;
  }

  // =========================================================
  // VIEW: GUIA DE TV ESTILO TELEON (100% ES5 + D-PAD)
  // =========================================================
  var GUIDE_CATEGORIES = [
    { id: 'ALL', label: 'Todos' },
    { id: '02 TV ABERTA BRASIL', label: 'TV Aberta' },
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
    { id: 'INTL', label: 'Internacionais' }
  ];

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function updateGuideClock() {
    var el = $('guideLiveClock');
    if (!el) return;
    var d = new Date();
    el.textContent = pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' +
      pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function startGuideClock() {
    updateGuideClock();
    if (state.guideClockTimer) clearInterval(state.guideClockTimer);
    state.guideClockTimer = setInterval(updateGuideClock, 15000);
  }

  function stopGuideClock() {
    if (state.guideClockTimer) {
      clearInterval(state.guideClockTimer);
      state.guideClockTimer = null;
    }
  }

  function isRadioChannel(ch) {
    var g = String((ch && ch.group) || '').toUpperCase();
    return !!(ch && ch.isRadio) || g.indexOf('RADIO') >= 0 || g.indexOf('PODCAST') >= 0;
  }

  function guideMatchCategory(ch, catId) {
    var g = String((ch && ch.group) || '');
    if (!catId || catId === 'ALL') return true;
    if (catId === 'INTL') {
      return g.indexOf('03 ESPANHOL') === 0 || g.indexOf('04 INGLES') === 0 || g.indexOf('05 OUTROS') === 0;
    }
    return g === catId;
  }

  function guideChannelRank(ch, hasSched) {
    var g = String((ch && ch.group) || '');
    if (g.indexOf('01 PARA') === 0) return hasSched ? 0 : 4;
    if (g.indexOf('02 TV ABERTA') === 0) return hasSched ? 1 : 5;
    if (g.indexOf('02 PORTUGUES') === 0) return hasSched ? 2 : 6;
    return hasSched ? 3 : 7;
  }

  function fmtGuideTime(ms, offsetH) {
    var d = new Date(ms + (offsetH || 0) * 3600000);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function renderGuideView(keepFocusId) {
    var catStrip = $('guideCatStrip');
    var board = $('guideBoard');
    var activeCat = state.guideCat || 'ALL';
    var onlySched = !!state.guideOnlySched;
    var i;

    if (catStrip) {
      var catHtml = '';
      for (i = 0; i < GUIDE_CATEGORIES.length; i++) {
        var c = GUIDE_CATEGORIES[i];
        catHtml += '<button class="guide-cat-pill focusable' + (activeCat === c.id ? ' active' : '') + '" data-zone="guide" data-guide-cat="' + esc(c.id) + '" id="guideCat_' + i + '">' + esc(c.label) + '</button>';
      }
      catStrip.innerHTML = catHtml;
    }

    var onlyBtn = $('btnGuideOnlySched');
    if (onlyBtn) {
      onlyBtn.className = 'guide-btn focusable' + (onlySched ? ' active-toggle' : '');
    }

    var filtered = [];
    for (i = 0; i < state.liveChannels.length; i++) {
      var ch = state.liveChannels[i];
      if (ch.isAdult) continue;
      if (isRadioChannel(ch)) continue;
      if (!guideMatchCategory(ch, activeCat)) continue;
      var progs = getChannelAllPrograms(ch);
      var hasSched = progs.length > 0;
      if (onlySched && !hasSched) continue;
      filtered.push({
        ch: ch,
        progs: progs,
        hasSched: hasSched,
        rank: guideChannelRank(ch, hasSched)
      });
    }

    filtered.sort(function (a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return String(a.ch.name || '').localeCompare(String(b.ch.name || ''));
    });

    state.guideFiltered = [];
    for (i = 0; i < filtered.length; i++) state.guideFiltered.push(filtered[i].ch);

    var PAGE_ROWS = 8;
    var totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_ROWS));
    if (state.guidePage > totalPages) state.guidePage = totalPages;
    if (state.guidePage < 1) state.guidePage = 1;

    var heading = $('guideHeading');
    if (heading) {
      var label = 'Guia de TV do Brasil';
      for (i = 0; i < GUIDE_CATEGORIES.length; i++) {
        if (GUIDE_CATEGORIES[i].id === activeCat && activeCat !== 'ALL') {
          label = 'Guia de TV · ' + GUIDE_CATEGORIES[i].label;
          break;
        }
      }
      heading.textContent = label + ' (' + fmtNum(filtered.length) + ' canais)';
    }
    if ($('guidePageInfo')) {
      $('guidePageInfo').textContent = 'Pagina ' + state.guidePage + ' / ' + totalPages + ' (' + fmtNum(filtered.length) + ' canais)';
    }
    updateGuideClock();

    if (!board) return;
    if (!filtered.length) {
      board.innerHTML = '<div class="tv-epg-empty">Nenhum canal encontrado neste filtro. Desative "So com grade" ou escolha outra categoria.</div>';
      if (keepFocusId && $(keepFocusId)) setFocus($(keepFocusId));
      return;
    }

    var nowMs = Date.now();
    var slotMs = 10 * 60000;
    var totalSlots = 21; // 210 minutes (3h30m)
    var totalMin = totalSlots * 10;
    var pxPerMin = 7.5; // 75px per 10-min slot -> 1575px track
    var offsetH = state.prefs.epgServerTime ? 0 : (parseInt(state.prefs.epgOffsetHours, 10) || 0);
    var winStartMs = Math.floor((nowMs + ((state.guideOffsetH || 0) * 60 - 30) * 60000) / slotMs) * slotMs;
    var winEndMs = winStartMs + totalMin * 60000;
    var curSlotMs = Math.floor(nowMs / slotMs) * slotMs;
    var showNow = nowMs >= winStartMs && nowMs <= winEndMs;
    var nowLeftPct = showNow ? (((nowMs - winStartMs) / (totalMin * 60000)) * 100) : 0;

    var rulerHtml = '';
    for (var s = 0; s < totalSlots; s++) {
      var tMs = winStartMs + s * slotMs;
      rulerHtml += '<div class="tv-epg-slot' + (tMs === curSlotMs ? ' is-now-slot' : '') + '">' + fmtGuideTime(tMs, offsetH) + '</div>';
    }

    var startIdx = (state.guidePage - 1) * PAGE_ROWS;
    var endIdx = Math.min(filtered.length, startIdx + PAGE_ROWS);
    var rowsHtml = '';

    for (i = startIdx; i < endIdx; i++) {
      var item = filtered[i];
      var chObj = item.ch;
      var plist = item.progs;
      var initials = String(chObj.name || 'TV').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'TV';
      var logoHtml = chObj.logo
        ? '<img src="' + esc(chObj.logo) + '" alt="" onerror="this.style.display=\'none\';this.nextSibling.style.display=\'inline\'" /><span style="display:none">' + esc(initials) + '</span>'
        : '<span>' + esc(initials) + '</span>';
      var shortGrp = String(chObj.group || '').replace(/^\d+\s+/, '');

      var trackHtml = '';
      if (item.hasSched) {
        for (var p = 0; p < plist.length; p++) {
          var pr = plist[p];
          if (pr.stop <= winStartMs || pr.start >= winEndMs) continue;
          var clipStart = pr.start < winStartMs ? winStartMs : pr.start;
          var clipStop = pr.stop > winEndMs ? winEndMs : pr.stop;
          var leftPct = ((clipStart - winStartMs) / (totalMin * 60000)) * 100;
          var widthPct = ((clipStop - clipStart) / (totalMin * 60000)) * 100;
          if (widthPct < 4.5) widthPct = 4.5;
          var isNow = pr.start <= nowMs && pr.stop > nowMs;
          var leftMin = Math.max(1, Math.ceil((pr.stop - nowMs) / 60000));
          var progPct = isNow ? Math.min(100, Math.max(0, ((nowMs - pr.start) / Math.max(1, pr.stop - pr.start)) * 100)) : 0;
          trackHtml +=
            '<div class="tv-epg-prog' + (isNow ? ' is-now' : '') + '" style="left:' + leftPct.toFixed(2) + '%;width:calc(' + widthPct.toFixed(2) + '% - 6px);">' +
              '<div class="tv-epg-prog-top">' +
                (isNow ? '<span class="tv-epg-now-badge">AGORA</span>' : '<span class="tv-epg-prog-time">' + fmtGuideTime(pr.start, offsetH) + '</span>') +
              '</div>' +
              '<div class="tv-epg-prog-title">' + esc(pr.title || 'Programa ao vivo') + '</div>' +
              '<div class="tv-epg-prog-foot">' +
                (isNow ? '<span class="tv-epg-left-txt">' + leftMin + 'm restantes</span><div class="tv-epg-bar"><div class="tv-epg-bar-fill" style="width:' + progPct.toFixed(1) + '%"></div></div>' : '') +
              '</div>' +
            '</div>';
        }
      }

      if (!trackHtml) {
        var fbLeft = showNow ? Math.max(0, nowLeftPct - 10) : 1;
        var fbWidth = Math.min(34, 98 - fbLeft);
        trackHtml =
          '<div class="tv-epg-prog is-live-fb" style="left:' + fbLeft.toFixed(2) + '%;width:' + fbWidth.toFixed(2) + '%;">' +
            '<div class="tv-epg-prog-top"><span class="tv-epg-now-badge">AO VIVO</span><span class="tv-epg-prog-time">' + fmtGuideTime(nowMs, offsetH) + '</span></div>' +
            '<div class="tv-epg-prog-title">Transmissao ao Vivo 24h</div>' +
            '<div class="tv-epg-prog-foot"><span class="tv-epg-left-txt">Pressione OK para assistir</span></div>' +
          '</div>';
      }

      rowsHtml +=
        '<button class="tv-epg-row focusable" data-zone="guide" data-guide-ch-idx="' + i + '" id="guideRow_' + i + '">' +
          '<div class="tv-epg-ch">' +
            '<div class="tv-epg-logo">' + logoHtml + '</div>' +
            '<div class="tv-epg-ch-meta">' +
              '<div class="tv-epg-ch-name"><span class="tv-epg-num">' + esc(chObj.num) + '</span>' + esc(chObj.name) + '</div>' +
              '<div class="tv-epg-ch-grp">' + esc(shortGrp) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="tv-epg-track">' + trackHtml + '</div>' +
        '</button>';
    }

    var nowLineStyle = 'left:calc(260px + (100% - 260px) * ' + (nowLeftPct / 100).toFixed(4) + ');';
    board.innerHTML =
      '<div class="tv-epg-ruler">' +
        '<div class="tv-epg-corner">CANAL</div>' +
        '<div class="tv-epg-slots">' + rulerHtml + '</div>' +
      '</div>' +
      '<div class="tv-epg-body">' +
        rowsHtml +
        (showNow ? '<div class="tv-epg-now-line" style="' + nowLineStyle + '"></div>' : '') +
      '</div>';

    if (keepFocusId && $(keepFocusId)) setFocus($(keepFocusId));
  }

  // =========================================================
  // VIEW SWITCHING & FOCUS ENGINE
  // =========================================================
  function showOnlyActiveView() {
    var views = ['home', 'live', 'guide', 'movies', 'series', 'detail', 'playlists', 'add-playlist', 'videos', 'add-video', 'settings'];
    for (var i = 0; i < views.length; i++) {
      var v = views[i];
      var el = $('view-' + v);
      if (el) {
        el.className = (v === state.activeView ? 'view active' : 'view') +
          (v === 'live' ? ' view-live' : '') +
          (v === 'guide' ? ' view-guide' : '') +
          ((v === 'movies' || v === 'series') ? ' view-vod' : '');
      }
    }
  }

  function openPinModal(purpose) {
    state.pinPurpose = purpose || 'settings';
    state.pinModalOpen = true;
    var tEl = $('pinModalTitle');
    var dEl = $('pinModalDesc');
    if (state.pinPurpose === 'adult' || state.pinPurpose === 'movie_adult') {
      if (tEl) tEl.textContent = 'Conteudo +18 Protegido';
      if (dEl) dEl.textContent = 'Digite o PIN de 4 digitos para acessar +18 (padrao: 0000).';
    } else {
      if (tEl) tEl.textContent = 'Bloqueio Parental';
      if (dEl) dEl.textContent = 'Digite o PIN de 4 digitos para acessar os Ajustes.';
    }
    $('pinModal').className = 'modal-backdrop open';
    $('pinPromptInput').value = '';
    setFocus($('pinPromptInput'));
  }

  function switchView(viewName, skipFocusReset) {
    if (viewName === 'settings' && state.prefs.pinEnabled && (state.prefs.pinCode || '0000') && !state.pinUnlocked) {
      openPinModal('settings');
      return;
    }

    if (viewName !== 'live' && state.adultUnlocked) {
      state.adultUnlocked = false;
      invalidateLiveCaches();
    }
    if (viewName !== 'movies' && state.movieAdultUnlocked) {
      state.movieAdultUnlocked = false;
    }

    if (viewName !== 'detail' && state.activeView !== viewName) {
      state.prevView = state.activeView;
    }
    if (viewName !== 'live' && state.playerMode === 'preview') {
      closePlayer();
    }
    if (viewName !== 'guide') {
      stopGuideClock();
    }

    state.activeView = viewName;
    showOnlyActiveView();
    applyThemeAndPrefs();

    if (viewName === 'home') renderHome();
    else if (viewName === 'live') renderLiveView();
    else if (viewName === 'guide') { startGuideClock(); renderGuideView(); }
    else if (viewName === 'movies') {
      if (state.prefs.useNuvio && !state.nuvioInitialized && !state.nuvioLoading) syncNuvioLibrary(false);
      renderMoviesView();
    }
    else if (viewName === 'series') {
      if (state.prefs.useNuvio && !state.nuvioInitialized && !state.nuvioLoading) syncNuvioLibrary(false);
      renderSeriesView();
    }
    else if (viewName === 'detail') renderDetailView();
    else if (viewName === 'playlists') renderPlaylistsView();
    else if (viewName === 'videos') renderVideosView();
    else if (viewName === 'settings') {
      if (state.settingsSection === 'integrations' && state.prefs.useNuvio && !state.nuvioInitialized && !state.nuvioLoading) syncNuvioLibrary(false);
      renderSettingsMenu();
    }

    if (!skipFocusReset) {
      if (viewName === 'home') setFocus($('tileLive'));
      else if (viewName === 'live') {
        var first = document.querySelector('#liveLeftList .focusable') || $('liveCatHeaderBtn');
        setFocus(first);
      } else if (viewName === 'guide') setFocus(document.querySelector('#guideBoard .tv-epg-row.focusable') || $('guideBackBtn'));
      else if (viewName === 'movies') setFocus(document.querySelector('#movieCatList .vod-cat-row.active') || document.querySelector('#moviesGrid .vod-card.focusable') || $('moviesBackBtn'));
      else if (viewName === 'series') setFocus(document.querySelector('#seriesCatList .vod-cat-row.active') || document.querySelector('#seriesGrid .vod-card.focusable') || $('seriesBackBtn'));
      else if (viewName === 'detail') setFocus(document.querySelector('#detailBody .focusable') || $('detailBackBtn'));
      else if (viewName === 'playlists') setFocus(document.querySelector('#playlistsList .focusable') || $('btnOpenAddPlaylistView'));
      else if (viewName === 'add-playlist') setFocus($('tabAddM3u'));
      else if (viewName === 'videos') setFocus(document.querySelector('#videosList .focusable') || $('btnOpenAddVideoView'));
      else if (viewName === 'add-video') setFocus($('vidNameInput'));
      else if (viewName === 'settings') setFocus($('setMenu_' + (state.settingsSection || 'info')));
    }
  }

  function findAncestorByClass(el, cls) {
    var node = el ? el.parentNode : null;
    while (node && node.nodeType === 1) {
      if (node.classList && node.classList.contains(cls)) return node;
      node = node.parentNode;
    }
    return null;
  }

  function scrollRailIntoView(el) {
    if (!el) return;
    if (el.classList && el.classList.contains('vod-cat-row')) {
      var side = findAncestorByClass(el, 'vod-sidebar');
      if (side) {
        var sMargin = 16;
        var sTop = el.offsetTop;
        var sBot = sTop + el.offsetHeight;
        if (sTop - sMargin < side.scrollTop) side.scrollTop = Math.max(0, sTop - sMargin);
        else if (sBot + sMargin > side.scrollTop + side.clientHeight) side.scrollTop = sBot + sMargin - side.clientHeight;
      }
      return;
    }
    if (el.classList && el.classList.contains('vod-card')) {
      var gScroll = findAncestorByClass(el, 'vod-grid-scroll');
      if (gScroll) {
        var gMargin = 18;
        var gTop = el.offsetTop;
        var gBot = gTop + el.offsetHeight;
        if (gTop - gMargin < gScroll.scrollTop) gScroll.scrollTop = Math.max(0, gTop - gMargin);
        else if (gBot + gMargin > gScroll.scrollTop + gScroll.clientHeight) gScroll.scrollTop = gBot + gMargin - gScroll.clientHeight;
      }
      return;
    }
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
  }

  function setFocus(el) {
    if (!el) return;
    if (state.focusedEl && state.focusedEl !== el) {
      state.focusedEl.classList.remove('focused');
    }
    state.focusedEl = el;
    el.classList.add('focused');
    scrollRailIntoView(el);

    // Live TV focus side-effects: debounced 70ms for ultra-fluid D-pad scrolling
    if (state.activeView === 'live') {
      var chIdxAttr = el.getAttribute('data-ch-idx');
      if (chIdxAttr !== null && chIdxAttr !== undefined && chIdxAttr !== '') {
        var ch = state.liveFiltered[parseInt(chIdxAttr, 10)];
        if (ch) {
          state.liveFocusedCh = ch;
          if (state.focusUpdateTimer) clearTimeout(state.focusUpdateTimer);
          state.focusUpdateTimer = setTimeout(function () {
            renderLiveEpg(ch);
            updateLivePreviewChrome(ch);
          }, 70);
        }
      }
    }

    // Settings left menu focus side-effect: update right pane immediately (IMG_2875..2879)
    if (state.activeView === 'settings') {
      var setId = el.getAttribute('data-set-id');
      if (setId && setId !== state.settingsSection) {
        state.settingsSection = setId;
        var mRows = $('settingsMenuList').querySelectorAll('.set-menu-row');
        for (var i = 0; i < mRows.length; i++) {
          var rid = mRows[i].getAttribute('data-set-id');
          if (rid === setId) mRows[i].classList.add('active-section');
          else mRows[i].classList.remove('active-section');
        }
        renderSettingsDetail();
      }
    }
  }

  function getActiveFocusableList() {
    if (state.exitModalOpen) return $('exitModal').querySelectorAll('.focusable');
    if (state.pinModalOpen) return $('pinModal').querySelectorAll('.focusable');
    if (state.notifOpen) return $('notifModal').querySelectorAll('.focusable');
    if (state.liveMenuOpen) return $('liveMenuModal').querySelectorAll('.focusable');
    if (state.playerMode === 'fullscreen') return $('playerHud').querySelectorAll('.focusable');
    var v = $('view-' + state.activeView);
    return v ? v.querySelectorAll('.focusable') : [];
  }

  function pickClosestByX(nodes, targetX) {
    if (!nodes || !nodes.length) return null;
    var bestNode = nodes[0], bestDist = 1e12;
    for (var i = 0; i < nodes.length; i++) {
      var r = nodes[i].getBoundingClientRect();
      if (!r || r.width === 0) continue;
      var cx = r.left + r.width / 2;
      var dist = Math.abs(cx - targetX);
      if (dist < bestDist) { bestDist = dist; bestNode = nodes[i]; }
    }
    return bestNode;
  }

  function moveFocus(dir) {
    // Fullscreen player OSD dock & extras navigation
    if (state.playerMode === 'fullscreen' && state.hudVisible && state.hudDockOpen && state.focusedEl) {
      var fZone = state.focusedEl.getAttribute('data-zone');
      if (fZone === 'player-dock') {
        var dockBtns = $('osdActionDock') ? $('osdActionDock').querySelectorAll('.osd-dock-btn') : [];
        var dPos = -1;
        for (var di = 0; di < dockBtns.length; di++) if (dockBtns[di] === state.focusedEl) { dPos = di; break; }
        if (dir === 'left' && dPos > 0) { setFocus(dockBtns[dPos - 1]); return; }
        if (dir === 'right' && dPos >= 0 && dPos < dockBtns.length - 1) { setFocus(dockBtns[dPos + 1]); return; }
        if (dir === 'up') { showHud(true, false); setFocus($('pExpandDockBtn')); return; }
        if (dir === 'down') {
          var extBox = $('osdVodExtras');
          if (extBox && extBox.classList && extBox.classList.contains('open')) {
            var extList = extBox.querySelectorAll('.focusable');
            for (var ei = 0; ei < extList.length; ei++) {
              if (extList[ei].offsetParent !== null) { setFocus(extList[ei]); return; }
            }
          }
          return;
        }
        return;
      }
      if (fZone === 'player-extra') {
        var extraBtnsRaw = $('osdVodExtras') ? $('osdVodExtras').querySelectorAll('.focusable') : [];
        var extraBtns = [];
        for (var ex = 0; ex < extraBtnsRaw.length; ex++) {
          if (extraBtnsRaw[ex].offsetParent !== null) extraBtns.push(extraBtnsRaw[ex]);
        }
        var ePos = -1;
        for (var ep = 0; ep < extraBtns.length; ep++) if (extraBtns[ep] === state.focusedEl) { ePos = ep; break; }
        if (dir === 'left' && ePos > 0) { setFocus(extraBtns[ePos - 1]); return; }
        if (dir === 'right' && ePos >= 0 && ePos < extraBtns.length - 1) { setFocus(extraBtns[ePos + 1]); return; }
        if (dir === 'up') { setFocus($('pRefreshBtn')); return; }
        return;
      }
    }

    // Smart 2-column VOD sidebar + 5-column poster grid navigation in Filmes / Series
    if ((state.activeView === 'movies' || state.activeView === 'series') && state.playerMode !== 'fullscreen' && state.focusedEl) {
      var isSeriesView = state.activeView === 'series';
      var sideRoot = $(isSeriesView ? 'seriesCatList' : 'movieCatList');
      var gridRoot = $(isSeriesView ? 'seriesGrid' : 'moviesGrid');
      var sortBtn = $(isSeriesView ? 'btnSeriesSort' : 'btnMovieSort');
      var backBtn = $(isSeriesView ? 'seriesBackBtn' : 'moviesBackBtn');
      var searchInp = $(isSeriesView ? 'seriesSearchInput' : 'movieSearchInput');
      var moreWrap = $(isSeriesView ? 'seriesLoadMoreWrap' : 'moviesLoadMoreWrap');
      var viewEl = $('view-' + state.activeView);
      var activeCatRow = sideRoot ? (sideRoot.querySelector('.vod-cat-row.active') || sideRoot.querySelector('.vod-cat-row')) : null;
      var COLS = 5;

      // Topbar tabs & search
      if (state.focusedEl.classList && (state.focusedEl.classList.contains('vod-tab-btn') || state.focusedEl === searchInp)) {
        var topItems = viewEl ? viewEl.querySelectorAll('.vod-topbar .focusable') : [];
        var tPos = -1;
        for (var ti = 0; ti < topItems.length; ti++) if (topItems[ti] === state.focusedEl) { tPos = ti; break; }
        if (dir === 'left' && tPos > 0) { setFocus(topItems[tPos - 1]); return; }
        if (dir === 'right' && tPos >= 0 && tPos < topItems.length - 1) { setFocus(topItems[tPos + 1]); return; }
        if (dir === 'down') {
          if (state.focusedEl === searchInp && sortBtn) setFocus(sortBtn);
          else if (activeCatRow) setFocus(activeCatRow);
          else if (sortBtn) setFocus(sortBtn);
          return;
        }
        return;
      }

      // Left category sidebar
      if (sideRoot && state.focusedEl.classList && state.focusedEl.classList.contains('vod-cat-row')) {
        var sRows = sideRoot.querySelectorAll('.vod-cat-row');
        var sPos = -1;
        for (var sr = 0; sr < sRows.length; sr++) if (sRows[sr] === state.focusedEl) { sPos = sr; break; }
        if (dir === 'down') { if (sPos >= 0 && sPos < sRows.length - 1) setFocus(sRows[sPos + 1]); return; }
        if (dir === 'up') {
          if (sPos > 0) setFocus(sRows[sPos - 1]);
          else if (backBtn) setFocus(backBtn);
          return;
        }
        if (dir === 'right') {
          var firstCard = gridRoot ? (gridRoot.querySelector('.vod-card') || gridRoot.querySelector('.focusable')) : null;
          setFocus(firstCard || sortBtn || (moreWrap ? moreWrap.querySelector('.focusable') : null));
          return;
        }
        return;
      }

      // Sort button
      if (state.focusedEl === sortBtn) {
        if (dir === 'up') { setFocus(searchInp || backBtn); return; }
        if (dir === 'left') { if (activeCatRow) setFocus(activeCatRow); return; }
        if (dir === 'down') {
          var gFirst = gridRoot ? (gridRoot.querySelector('[data-grid-idx="0"]') || gridRoot.querySelector('.focusable')) : null;
          if (!gFirst && moreWrap) gFirst = moreWrap.querySelector('.focusable');
          if (gFirst) setFocus(gFirst);
          return;
        }
        return;
      }

      // 5-column poster grid
      if (gridRoot && state.focusedEl.hasAttribute('data-grid-idx')) {
        var gIdx = parseInt(state.focusedEl.getAttribute('data-grid-idx'), 10);
        var gCards = gridRoot.querySelectorAll('.vod-card');
        if (dir === 'left') {
          if (gIdx % COLS === 0) { if (activeCatRow) setFocus(activeCatRow); }
          else if (gCards[gIdx - 1]) setFocus(gCards[gIdx - 1]);
          return;
        }
        if (dir === 'right') {
          if (gIdx + 1 < gCards.length) setFocus(gCards[gIdx + 1]);
          return;
        }
        if (dir === 'up') {
          if (gIdx >= COLS && gCards[gIdx - COLS]) setFocus(gCards[gIdx - COLS]);
          else if (sortBtn) setFocus(sortBtn);
          return;
        }
        if (dir === 'down') {
          if (gIdx + COLS < gCards.length) setFocus(gCards[gIdx + COLS]);
          else if (moreWrap) {
            var mBtn = moreWrap.querySelector('.focusable');
            if (mBtn) setFocus(mBtn);
          }
          return;
        }
        return;
      }

      // Pager / Load more row below grid
      if (moreWrap && moreWrap.contains(state.focusedEl)) {
        var mBtns = moreWrap.querySelectorAll('.focusable');
        var mp = -1;
        for (var mi = 0; mi < mBtns.length; mi++) if (mBtns[mi] === state.focusedEl) { mp = mi; break; }
        if (dir === 'left' && mp > 0) { setFocus(mBtns[mp - 1]); return; }
        if (dir === 'right' && mp >= 0 && mp < mBtns.length - 1) { setFocus(mBtns[mp + 1]); return; }
        if (dir === 'up') {
          var cardsUp = gridRoot ? gridRoot.querySelectorAll('.vod-card') : [];
          if (cardsUp.length) setFocus(cardsUp[cardsUp.length - 1]);
          else if (sortBtn) setFocus(sortBtn);
          return;
        }
        return;
      }

      // Unlock adult movie button
      if (state.focusedEl.id === 'btnUnlockMovieAdult' && dir === 'left' && activeCatRow) {
        setFocus(activeCatRow);
        return;
      }
    }

    // Smart Up/Down auto-pagination inside Live TV channel list
    if (state.activeView === 'live' && state.playerMode !== 'fullscreen' && !state.liveMenuOpen && state.focusedEl && state.focusedEl.parentNode === $('liveLeftList')) {
      var rows = $('liveLeftList').querySelectorAll('.focusable');
      var curPos = -1;
      for (var i = 0; i < rows.length; i++) if (rows[i] === state.focusedEl) { curPos = i; break; }
      if (dir === 'down' && curPos >= 0) {
        if (curPos < rows.length - 1) { setFocus(rows[curPos + 1]); return; }
        if (state.livePaneMode === 'channels') {
          var maxP = Math.max(1, Math.ceil(state.liveFiltered.length / PAGE_SIZE));
          if (state.livePage < maxP) { state.livePage++; renderLiveView(0); return; }
        }
        return;
      }
      if (dir === 'up' && curPos >= 0) {
        if (curPos > 0) { setFocus(rows[curPos - 1]); return; }
        if (state.livePaneMode === 'channels' && state.livePage > 1) {
          state.livePage--;
          renderLiveView(PAGE_SIZE - 1);
          return;
        }
        setFocus($('liveCatHeaderBtn'));
        return;
      }
      if (dir === 'right') { setFocus($('livePreviewBox')); return; }
      if (dir === 'left' && state.livePaneMode === 'channels') {
        state.livePaneMode = 'categories';
        renderLiveView(0);
        return;
      }
    }

    // Smart Left/Right between Settings columns
    if (state.activeView === 'settings' && state.focusedEl && !state.pinModalOpen) {
      var zone = state.focusedEl.getAttribute('data-zone');
      if (dir === 'right' && zone === 'settings-menu') {
        var rFirst = $('settingsDetailPane').querySelector('.focusable');
        if (rFirst) { setFocus(rFirst); return; }
      }
      if (dir === 'left' && zone === 'settings-right') {
        var activeLeft = $('setMenu_' + state.settingsSection);
        if (activeLeft) { setFocus(activeLeft); return; }
      }
    }

    // Spatial nearest-neighbor search across visible focusable elements
    var all = getActiveFocusableList();
    if (!all || all.length === 0) return;
    if (!state.focusedEl || !state.focusedEl.getBoundingClientRect) {
      setFocus(all[0]);
      return;
    }

    var curRect = state.focusedEl.getBoundingClientRect();
    var cx = curRect.left + curRect.width / 2;
    var cy = curRect.top + curRect.height / 2;
    var best = null, bestScore = 1e12;

    for (var j = 0; j < all.length; j++) {
      var cand = all[j];
      if (cand === state.focusedEl) continue;
      if (cand.offsetParent === null) continue;
      var r = cand.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      var nx = r.left + r.width / 2;
      var ny = r.top + r.height / 2;
      var dx = nx - cx;
      var dy = ny - cy;
      var primary = 0, secondary = 0;

      if (dir === 'left') { if (dx >= -4) continue; primary = -dx; secondary = Math.abs(dy); }
      else if (dir === 'right') { if (dx <= 4) continue; primary = dx; secondary = Math.abs(dy); }
      else if (dir === 'up') { if (dy >= -4) continue; primary = -dy; secondary = Math.abs(dx); }
      else if (dir === 'down') { if (dy <= 4) continue; primary = dy; secondary = Math.abs(dx); }

      var score = primary + secondary * 2.4;
      if (score < bestScore) { bestScore = score; best = cand; }
    }

    if (best) setFocus(best);
  }

  // =========================================================
  // ACTION DISPATCHER
  // =========================================================
  function openLiveMenu() {
    state.liveMenuOpen = true;
    $('liveMenuModal').className = 'modal-backdrop open';
    setFocus($('lmSearchBtn'));
  }

  function closeLiveMenu() {
    state.liveMenuOpen = false;
    $('liveMenuModal').className = 'modal-backdrop';
  }

  function openNotifModal() {
    state.notifOpen = true;
    $('notifModalList').innerHTML =
      '<div class="notif-item">' + esc(state.lastSyncMsg) + '</div>' +
      '<div class="notif-item">Dica: Em Canais, pressione OK uma vez para ver a previa ao vivo e OK novamente para tela cheia.</div>' +
      '<div class="notif-item">Use os botoes coloridos do controle: Vermelho = Organizar, Verde = Categoria, Amarelo = Favoritos, Azul = Cardapio.</div>';
    $('notifModal').className = 'modal-backdrop open';
    setFocus($('notifCloseBtn'));
  }

  function activateElement(el) {
    if (!el) return;
    if (el.tagName === 'INPUT') { try { el.focus(); } catch (e) {} return; }

    var go = el.getAttribute('data-go');
    if (go) { switchView(go); return; }

    var gCat = el.getAttribute('data-guide-cat');
    if (gCat !== null && gCat !== undefined && gCat !== '') {
      var keepCatId = el.id || '';
      state.guideCat = gCat;
      state.guidePage = 1;
      renderGuideView(keepCatId);
      return;
    }

    var gChIdx = el.getAttribute('data-guide-ch-idx');
    if (gChIdx !== null && gChIdx !== undefined && gChIdx !== '') {
      var gCh = state.guideFiltered[parseInt(gChIdx, 10)];
      if (gCh) startLivePreview(gCh, true);
      return;
    }

    var chIdx = el.getAttribute('data-ch-idx');
    if (chIdx !== null && chIdx !== undefined && chIdx !== '') {
      startLivePreview(state.liveFiltered[parseInt(chIdx, 10)], false);
      return;
    }

    var catId = el.getAttribute('data-cat-id');
    if (catId !== null && catId !== undefined && catId !== '') {
      if (catId === 'ADULT_18') {
        if (!state.adultUnlocked) {
          openPinModal('adult');
          return;
        }
      } else if (state.adultUnlocked) {
        state.adultUnlocked = false;
        invalidateLiveCaches();
      }
      state.liveGroup = catId;
      state.livePage = 1;
      state.livePaneMode = 'channels';
      renderLiveView(0);
      return;
    }

    var resumeUrl = el.getAttribute('data-resume-url');
    if (resumeUrl && state.progress[resumeUrl]) {
      var pr = state.progress[resumeUrl];
      openVodPlayer({ title: pr.title, url: pr.url, poster: pr.poster, group: 'Continuar Assistindo' }, null, 0, pr.sec || 0);
      return;
    }

    var appPkg = el.getAttribute('data-open-app-pkg');
    if (appPkg) {
      var appUrl = el.getAttribute('data-open-app-url') || '';
      var appName = el.getAttribute('data-open-app-name') || appPkg;
      try {
        if (window.RMFAndroidBridge && window.RMFAndroidBridge.openExternalApp) {
          window.RMFAndroidBridge.openExternalApp(appPkg, appUrl);
          showToast('Abrindo ' + appName + '...');
          return;
        }
      } catch (e) {}
      showToast(appName + ': abra o app oficial na TV ou acesse ' + appUrl);
      return;
    }

    var dKind = el.getAttribute('data-detail-kind');
    var dId = el.getAttribute('data-detail-id');
    if (dKind && dId) {
      state.detailCtx = { kind: dKind, id: dId, seasonIdx: 0 };
      switchView('detail');
      return;
    }

    var moreKind = el.getAttribute('data-rail-more-kind');
    var moreKey = el.getAttribute('data-rail-more-key');
    if (moreKind && moreKey !== null && moreKey !== undefined) {
      loadMoreNuvio(moreKind, moreKey);
      return;
    }

    var sCat = el.getAttribute('data-scat');
    if (sCat !== null && sCat !== undefined && sCat !== '') {
      state.seriesCat = sCat;
      state.seriesPage = 1;
      renderSeriesView();
      setFocus(document.querySelector('#seriesCatList .vod-cat-row.active') || $('seriesBackBtn'));
      return;
    }

    var mCat = el.getAttribute('data-mcat');
    if (mCat !== null && mCat !== undefined && mCat !== '') {
      if (mCat === 'ADULTOS' && !state.movieAdultUnlocked) {
        state.movieCat = 'ADULTOS';
        state.moviePage = 1;
        renderMoviesView();
        openPinModal('movie_adult');
        return;
      }
      if (mCat !== 'ADULTOS' && state.movieAdultUnlocked) {
        state.movieAdultUnlocked = false;
      }
      state.movieCat = mCat;
      state.moviePage = 1;
      renderMoviesView();
      setFocus(document.querySelector('#movieCatList .vod-cat-row.active') || $('moviesBackBtn'));
      return;
    }

    var nuvStreamIdx = el.getAttribute('data-nuvio-stream-idx');
    if (nuvStreamIdx !== null && nuvStreamIdx !== undefined && nuvStreamIdx !== '') {
      var stObj = state.detailStreamsList[parseInt(nuvStreamIdx, 10)];
      if (stObj && stObj.url) {
        var dTitle = $('detailTopTitle') ? $('detailTopTitle').textContent : stObj.title;
        var dPoster = FALLBACK_POSTER;
        if (state.detailCtx) {
          var dItem = state.detailCtx.kind === 'movie' ? findMovieById(state.detailCtx.id) : findSeriesById(state.detailCtx.id);
          if (dItem && dItem.poster) dPoster = dItem.poster;
        }
        var sCtx = state.detailStreamsCtx || null;
        playDirectNuvioStream(stObj, dTitle, dPoster, sCtx ? sCtx.kind : '', sCtx ? sCtx.streamId : '');
      }
      return;
    }

    var seaIdx = el.getAttribute('data-sea-idx');
    if (seaIdx !== null && seaIdx !== undefined && state.detailCtx) {
      state.detailCtx.seasonIdx = parseInt(seaIdx, 10);
      renderDetailView();
      return;
    }

    var epIdx = el.getAttribute('data-ep-idx');
    if (epIdx !== null && epIdx !== undefined && state.detailCtx && state.detailCtx.kind === 'series') {
      var targetSer = findSeriesById(state.detailCtx.id);
      if (targetSer) {
        var sea = targetSer.seasons && targetSer.seasons[state.detailCtx.seasonIdx || 0];
        if (sea && sea.episodes) {
          var eNum = parseInt(epIdx, 10);
          var selEp = sea.episodes[eNum];
          if (targetSer.isNuvio && selEp) {
            playNuvioSeriesEpisode(targetSer, sea.number, selEp);
          } else {
            var q = [];
            for (var ei = 0; ei < sea.episodes.length; ei++) {
              q.push({ title: targetSer.name + ' - ' + sea.episodes[ei].title, url: sea.episodes[ei].url, poster: targetSer.poster, group: targetSer.genre || 'Serie' });
            }
            openVodPlayer(q[eNum], q, eNum, 0);
          }
        }
      }
      return;
    }

    var plAct = el.getAttribute('data-pl-activate');
    if (plAct) {
      state.activePlaylistId = plAct;
      savePlaylists();
      showToast('Atualizando playlist selecionada...');
      syncAllData(false);
      return;
    }

    var plDel = el.getAttribute('data-pl-delete');
    if (plDel) {
      var nextPls = [];
      for (var pi = 0; pi < state.playlists.length; pi++) {
        if (state.playlists[pi].id !== plDel) nextPls.push(state.playlists[pi]);
      }
      state.playlists = nextPls;
      if (state.activePlaylistId === plDel) state.activePlaylistId = state.playlists[0].id;
      savePlaylists();
      renderPlaylistsView();
      showToast('Playlist removida.');
      return;
    }

    var vPlay = el.getAttribute('data-vid-play');
    if (vPlay !== null && vPlay !== undefined && vPlay !== '') {
      var vv = state.customVideos[parseInt(vPlay, 10)];
      if (vv) openVodPlayer({ title: vv.name, url: vv.url, group: 'Video' }, null, 0, 0);
      return;
    }

    var vDel = el.getAttribute('data-vid-del');
    if (vDel !== null && vDel !== undefined && vDel !== '') {
      state.customVideos.splice(parseInt(vDel, 10), 1);
      saveVideos();
      renderVideosView();
      updateHomeCounters();
      return;
    }

    // Settings actions
    var setId = el.getAttribute('data-set-id');
    if (setId) {
      state.settingsSection = setId;
      for (var smi = 0; smi < SETTINGS_ITEMS.length; smi++) {
        if (SETTINGS_ITEMS[smi].id === setId && SETTINGS_ITEMS[smi].type === 'toggle') {
          var key = SETTINGS_ITEMS[smi].key;
          state.prefs[key] = !state.prefs[key];
          savePrefs();
          applyThemeAndPrefs();
          if (key === 'useXmlEpg' && state.prefs.useXmlEpg) loadEPGOptional(getActivePlaylist().epg);
          renderSettingsMenu('setMenu_' + setId);
          return;
        }
      }
      renderSettingsMenu('setMenu_' + setId);
      return;
    }

    var themeId = el.getAttribute('data-theme-id');
    if (themeId) {
      state.prefs.theme = themeId;
      savePrefs();
      applyThemeAndPrefs();
      renderSettingsDetail();
      showToast('Tema aplicado!');
      return;
    }

    var langId = el.getAttribute('data-lang-id');
    if (langId) {
      state.prefs.lang = langId;
      savePrefs();
      renderSettingsDetail();
      showToast('Idioma salvo.');
      return;
    }

    var fmtId = el.getAttribute('data-fmt-id');
    if (fmtId) {
      state.prefs.streamFormat = fmtId;
      savePrefs();
      applyThemeAndPrefs();
      renderSettingsDetail();
      showToast('Formato de fluxo atualizado.');
      return;
    }

    var liveEng = el.getAttribute('data-live-eng');
    if (liveEng) {
      state.prefs.liveEngine = liveEng;
      savePrefs();
      applyThemeAndPrefs();
      renderSettingsDetail();
      showToast('Player de canal: ' + (liveEng === 'native' ? 'Player nativo' : 'Player HTML5'));
      return;
    }

    var vodEng = el.getAttribute('data-vod-eng');
    if (vodEng) {
      state.prefs.vodEngine = vodEng;
      savePrefs();
      applyThemeAndPrefs();
      renderSettingsDetail();
      showToast('Player VOD: ' + (vodEng === 'native' ? 'Player nativo' : 'Player HTML5'));
      return;
    }

    var subSizeVal = el.getAttribute('data-sub-size');
    if (subSizeVal) {
      state.prefs.subSize = subSizeVal;
      savePrefs();
      applyThemeAndPrefs();
      renderSettingsDetail();
      showToast('Tamanho da legenda: ' + (subSizeVal === 'extra' ? 'Extra Grande' : (subSizeVal === 'normal' ? 'Normal' : 'Grande')));
      return;
    }

    var mdbProv = el.getAttribute('data-mdb-prov');
    if (mdbProv) {
      if (!state.prefs.mdbProviders) state.prefs.mdbProviders = {};
      state.prefs.mdbProviders[mdbProv] = !(state.prefs.mdbProviders[mdbProv] !== false);
      savePrefs();
      renderSettingsDetail();
      return;
    }

    var nuvTog = el.getAttribute('data-nuvio-toggle');
    if (nuvTog !== null && nuvTog !== undefined && nuvTog !== '') {
      var ti = parseInt(nuvTog, 10);
      if (state.prefs.nuvioAddons && state.prefs.nuvioAddons[ti]) {
        state.prefs.nuvioAddons[ti].enabled = !(state.prefs.nuvioAddons[ti].enabled !== false);
        savePrefs();
        syncNuvioLibrary(true);
        renderSettingsDetail();
      }
      return;
    }

    var nuvDel = el.getAttribute('data-nuvio-del');
    if (nuvDel !== null && nuvDel !== undefined && nuvDel !== '') {
      var di = parseInt(nuvDel, 10);
      if (state.prefs.nuvioAddons && state.prefs.nuvioAddons[di] && !state.prefs.nuvioAddons[di].builtin) {
        var rName = state.prefs.nuvioAddons[di].name || 'Addon';
        state.prefs.nuvioAddons.splice(di, 1);
        savePrefs();
        syncNuvioLibrary(true);
        renderSettingsDetail();
        showToast('Addon removido: ' + rName);
      }
      return;
    }

    var tPref = el.getAttribute('data-toggle-pref');
    if (tPref) {
      state.prefs[tPref] = !state.prefs[tPref];
      savePrefs();
      applyThemeAndPrefs();
      if (tPref === 'useNuvio') syncNuvioLibrary(false);
      renderSettingsMenu();
      return;
    }

    var catVis = el.getAttribute('data-toggle-cat-vis');
    if (catVis) {
      if (state.prefs.hiddenCats[catVis]) delete state.prefs.hiddenCats[catVis];
      else state.prefs.hiddenCats[catVis] = true;
      savePrefs();
      renderSettingsDetail();
      return;
    }

    var catPin = el.getAttribute('data-toggle-cat-pin');
    if (catPin) {
      var idxPin = state.prefs.quickCats.indexOf(catPin);
      if (idxPin >= 0) state.prefs.quickCats.splice(idxPin, 1);
      else state.prefs.quickCats.push(catPin);
      savePrefs();
      renderSettingsDetail();
      return;
    }

    var delCC = el.getAttribute('data-del-custom-cat');
    if (delCC !== null && delCC !== undefined && delCC !== '') {
      state.prefs.customCats.splice(parseInt(delCC, 10), 1);
      savePrefs();
      renderSettingsDetail();
      return;
    }

    // Specific IDs
    var id = el.id;
    if (id === 'btnHomeRefresh') { showToast('Atualizando lista RMF PLAY...'); syncAllData(true); return; }
    if (id === 'btnHomeSettings') { switchView('settings'); return; }
    if (id === 'btnHomeNotif') { openNotifModal(); return; }
    if (id === 'notifCloseBtn') { state.notifOpen = false; $('notifModal').className = 'modal-backdrop'; setFocus($('btnHomeNotif')); return; }

    if (id === 'moviesBackBtn' || id === 'seriesBackBtn' || id === 'playlistsBackBtn' || id === 'videosBackBtn' || id === 'settingsBackBtn') {
      switchView('home'); return;
    }
    if (id === 'detailBackBtn') { switchView(state.prevView || 'movies'); return; }
    if (id === 'btnVideosJumpMovies') { switchView('movies'); return; }

    if (id === 'liveCatHeaderBtn' || id === 'btnLiveGreen') {
      state.livePaneMode = (state.livePaneMode === 'categories' ? 'channels' : 'categories');
      renderLiveView(0);
      return;
    }
    if (id === 'btnLiveRed') {
      state.liveSort = state.liveSort === 'default' ? 'az' : (state.liveSort === 'az' ? 'za' : 'default');
      state.livePage = 1;
      renderLiveView(0);
      showToast('Ordem: ' + (state.liveSort === 'az' ? 'A-Z' : (state.liveSort === 'za' ? 'Z-A' : 'Padrao')));
      return;
    }
    if (id === 'btnLiveYellow') {
      if (state.liveFocusedCh) toggleFavForChannel(state.liveFocusedCh);
      else { state.liveGroup = 'FAV'; state.livePaneMode = 'channels'; renderLiveView(0); }
      return;
    }
    if (id === 'btnLiveBlue') { openLiveMenu(); return; }
    if (id === 'livePreviewBox') {
      if (state.currentPlay && window.TVPlayer.isPlaying()) promoteToFullscreen();
      else if (state.liveFocusedCh) startLivePreview(state.liveFocusedCh, false);
      return;
    }
    if (id === 'btnLiveSearchClear') {
      state.liveQuery = '';
      $('liveSearchInput').value = '';
      $('liveSearchWrap').style.display = 'none';
      state.livePage = 1;
      renderLiveView(0);
      return;
    }

    // Live menu modal
    if (id === 'lmSearchBtn') {
      closeLiveMenu();
      $('liveSearchWrap').style.display = 'flex';
      setFocus($('liveSearchInput'));
      try { $('liveSearchInput').focus(); } catch (e) {}
      return;
    }
    if (id === 'lmFullscreenBtn') {
      closeLiveMenu();
      if (state.currentPlay && window.TVPlayer.isPlaying()) promoteToFullscreen();
      else if (state.liveFocusedCh) startLivePreview(state.liveFocusedCh, true);
      return;
    }
    if (id === 'lmToggleCatsBtn') { closeLiveMenu(); state.livePaneMode = state.livePaneMode === 'categories' ? 'channels' : 'categories'; renderLiveView(0); return; }
    if (id === 'lmFavFilterBtn') { closeLiveMenu(); state.liveGroup = 'FAV'; state.livePaneMode = 'channels'; state.livePage = 1; renderLiveView(0); return; }
    if (id === 'lmSettingsBtn') { closeLiveMenu(); switchView('settings'); return; }
    if (id === 'lmHomeBtn') { closeLiveMenu(); switchView('home'); return; }
    if (id === 'lmCloseBtn') { closeLiveMenu(); setFocus(document.querySelector('#liveLeftList .focusable') || $('liveCatHeaderBtn')); return; }

    // Detail actions
    if (id === 'btnDetailPlayMovie' && state.detailCtx) {
      var mv = findMovieById(state.detailCtx.id);
      if (!mv) return;
      if (mv.url) {
        var sv = state.progress[mv.url];
        openVodPlayer(mv, [mv], 0, sv ? sv.sec : 0);
      } else if (state.detailStreamsList && state.detailStreamsList.length > 0) {
        playDirectNuvioStream(state.detailStreamsList[0], mv.title, mv.poster, 'movie', mv.nuvioId);
      } else if (mv.isNuvio) {
        var reqMovId = mv.id;
        showToast('Buscando filme...');
        fetchNuvioStreams('movie', mv.nuvioId, mv.title, 0, 0, function (streams) {
          if (!state.detailCtx || state.detailCtx.id !== reqMovId) return;
          state.detailStreamsList = streams || [];
          state.detailStreamsCtx = { kind: 'movie', streamId: mv.nuvioId };
          var box = $('detailNuvioStreams');
          if (streams && streams.length > 0) {
            if (box) {
              if (streams.length > 1) {
                box.innerHTML = renderNuvioStreamsHtml(streams, mv.title);
                box.style.display = 'flex';
              } else {
                box.innerHTML = '';
                box.style.display = 'none';
              }
            }
            playDirectNuvioStream(streams[0], mv.title, mv.poster, 'movie', mv.nuvioId);
          } else {
            if (box) {
              box.innerHTML = '';
              box.style.display = 'none';
            }
            showToast(state.nuvioLastHadTorrent
              ? 'Addon retornou torrent/infoHash. Configure o Servidor Stremio (ex: http://192.168.1.19:11470) em Ajustes -> Integracoes.'
              : 'Nenhuma fonte de video conectada. Adicione seu servidor (manifest.json) ou conta Stremio em Ajustes -> Integracoes.');
          }
        });
      }
      return;
    }
    if (id === 'btnDetailFavMovie' && state.detailCtx) {
      var fm = findMovieById(state.detailCtx.id);
      if (fm) {
        var mk = fm.isNuvio ? ('nuvio:' + fm.id) : ('vod:' + fm.url);
        if (state.favorites[mk]) delete state.favorites[mk];
        else state.favorites[mk] = { title: fm.title, url: fm.url || '', logo: fm.poster, group: fm.genre || 'Filme', isVod: true, isNuvio: !!fm.isNuvio };
        saveFavs(); renderDetailView();
        setFocus($('btnDetailFavMovie'));
      }
      return;
    }
    if (id === 'btnDetailPlaySeries' && state.detailCtx && state.detailCtx.kind === 'series') {
      var ps = findSeriesById(state.detailCtx.id);
      if (!ps) return;
      var pSea = ps.seasons && ps.seasons[state.detailCtx.seasonIdx || 0];
      var pEp = (pSea && pSea.episodes && pSea.episodes.length) ? pSea.episodes[0] : null;
      if (ps.isNuvio) {
        var pSeaNum = pSea ? pSea.number : 1;
        var targetEp = pEp || { number: 1, title: 'Episodio 1', id: ps.nuvioId + ':1:1' };
        playNuvioSeriesEpisode(ps, pSeaNum, targetEp);
      } else if (pSea && pSea.episodes && pSea.episodes.length > 0) {
        var sq = [];
        for (var sqi = 0; sqi < pSea.episodes.length; sqi++) {
          sq.push({ title: ps.name + ' - ' + pSea.episodes[sqi].title, url: pSea.episodes[sqi].url, poster: ps.poster, group: ps.genre || 'Serie' });
        }
        openVodPlayer(sq[0], sq, 0, 0);
      }
      return;
    }
    if (id === 'btnDetailFavSeries' && state.detailCtx && state.detailCtx.kind === 'series') {
      var fs = findSeriesById(state.detailCtx.id);
      if (fs) {
        var sk = fs.isNuvio ? ('nuvio:' + fs.id) : ('vod:' + fs.id);
        if (state.favorites[sk]) delete state.favorites[sk];
        else state.favorites[sk] = { title: fs.name, url: '', logo: fs.poster, group: fs.genre || 'Serie', isVod: true, isNuvio: !!fs.isNuvio };
        saveFavs(); renderDetailView();
        setFocus($('btnDetailFavSeries'));
      }
      return;
    }
    if (id === 'btnUnlockMovieAdult') { openPinModal('movie_adult'); return; }
    if (id === 'btnMovieSort') {
      var mOrders = ['year', 'az', 'rating'];
      state.movieSort = mOrders[(mOrders.indexOf(state.movieSort || 'year') + 1) % mOrders.length];
      state.moviePage = 1;
      renderMoviesView();
      setFocus($('btnMovieSort'));
      return;
    }
    if (id === 'btnSeriesSort') {
      var sOrders = ['year', 'az', 'rating'];
      state.seriesSort = sOrders[(sOrders.indexOf(state.seriesSort || 'year') + 1) % sOrders.length];
      state.seriesPage = 1;
      renderSeriesView();
      setFocus($('btnSeriesSort'));
      return;
    }
    if (id === 'btnMoviePrevPage') { state.moviePage = Math.max(1, (state.moviePage || 1) - 1); renderMoviesView(); setFocus(document.querySelector('#moviesGrid .vod-card') || $('btnMovieSort')); return; }
    if (id === 'btnMovieNextPage') { state.moviePage = (state.moviePage || 1) + 1; renderMoviesView(); setFocus(document.querySelector('#moviesGrid .vod-card') || $('btnMovieSort')); return; }
    if (id === 'btnSeriesPrevPage') { state.seriesPage = Math.max(1, (state.seriesPage || 1) - 1); renderSeriesView(); setFocus(document.querySelector('#seriesGrid .vod-card') || $('btnSeriesSort')); return; }
    if (id === 'btnSeriesNextPage') { state.seriesPage = (state.seriesPage || 1) + 1; renderSeriesView(); setFocus(document.querySelector('#seriesGrid .vod-card') || $('btnSeriesSort')); return; }
    if (id === 'btnLoadMoreNuvioMovies') {
      var mDef = findVodCatDef('movie', state.movieCat || 'ALL');
      loadMoreNuvio('movie', (mDef && mDef.genrePt) ? ('genre:' + mDef.genrePt) : '');
      return;
    }
    if (id === 'btnLoadMoreNuvioSeries') {
      var sDef = findVodCatDef('series', state.seriesCat || 'ALL');
      loadMoreNuvio('series', (sDef && sDef.genrePt) ? ('genre:' + sDef.genrePt) : '');
      return;
    }

    // Add Playlist
    if (id === 'btnOpenAddPlaylistView') { switchView('add-playlist'); return; }
    if (id === 'btnCancelAddPlaylist') { switchView('playlists'); return; }
    if (id === 'tabAddM3u') {
      state.addSrcMode = 'm3u';
      $('tabAddM3u').className = 'seg-pill-btn focusable active focused';
      $('tabAddXc').className = 'seg-pill-btn focusable';
      $('panelAddM3u').style.display = 'flex';
      $('panelAddXc').style.display = 'none';
      return;
    }
    if (id === 'tabAddXc') {
      state.addSrcMode = 'xc';
      $('tabAddXc').className = 'seg-pill-btn focusable active focused';
      $('tabAddM3u').className = 'seg-pill-btn focusable';
      $('panelAddM3u').style.display = 'none';
      $('panelAddXc').style.display = 'flex';
      return;
    }
    if (id === 'btnSaveAddPlaylist') {
      var newPl = null;
      if (state.addSrcMode === 'xc') {
        var host = ($('cfgXtHost').value || '').trim().replace(/\/+$/, '');
        var user = ($('cfgXtUser').value || '').trim();
        var pass = ($('cfgXtPass').value || '').trim();
        if (!host || !user || !pass) { showToast('Preencha URL, Usuario e Senha.'); return; }
        newPl = {
          id: 'pl-' + Date.now(),
          name: ($('cfgXtName').value || '').trim() || ('Conta XC · ' + user),
          m3u: host + '/get.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass) + '&type=m3u_plus&output=ts',
          cat: '',
          epg: host + '/xmltv.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass),
          type: 'xc', addedAt: todayIso(), updatedAt: todayIso(), liveCount: 0, movieCount: 0, seriesCount: 0
        };
      } else {
        var urlIn = ($('cfgM3u').value || '').trim();
        if (!urlIn) { showToast('Informe a URL da lista M3U.'); return; }
        newPl = {
          id: 'pl-' + Date.now(),
          name: ($('cfgName').value || '').trim() || 'Minha Lista',
          m3u: urlIn,
          cat: (urlIn === DEFAULT_M3U) ? DEFAULT_CAT : '',
          epg: ($('cfgEpg').value || '').trim(),
          type: 'm3u', addedAt: todayIso(), updatedAt: todayIso(), liveCount: 0, movieCount: 0, seriesCount: 0
        };
      }
      state.playlists.push(newPl);
      state.activePlaylistId = newPl.id;
      savePlaylists();
      showToast('Lista salva! Carregando...');
      syncAllData(false);
      return;
    }

    // Add Video
    if (id === 'btnOpenAddVideoView') { switchView('add-video'); return; }
    if (id === 'btnCancelAddVideo') { switchView('videos'); return; }
    if (id === 'btnSaveAddVideo') {
      var vn = ($('vidNameInput').value || '').trim() || 'Video';
      var vu = ($('vidUrlInput').value || '').trim();
      if (!vu) { showToast('Informe a URL do video.'); return; }
      state.customVideos.push({ name: vn, url: vu, addedAt: todayIso() });
      saveVideos();
      $('vidNameInput').value = '';
      $('vidUrlInput').value = '';
      showToast('Video adicionado!');
      switchView('videos');
      return;
    }

    // Settings right actions
    if (id === 'btnCreateCustomCat') {
      var cName = ($('newCustomCatInput').value || '').trim();
      if (!cName) { showToast('Digite o nome da categoria.'); return; }
      state.prefs.customCats.push({ name: cName, urls: [] });
      savePrefs();
      renderSettingsDetail();
      showToast('Categoria criada: ' + cName);
      return;
    }
    if (id === 'btnTogglePinPref') {
      if (!state.prefs.pinEnabled && !state.prefs.pinCode) { showToast('Salve um PIN de 4 digitos abaixo primeiro.'); return; }
      state.prefs.pinEnabled = !state.prefs.pinEnabled;
      savePrefs(); renderSettingsDetail(); return;
    }
    if (id === 'btnSavePin') {
      var p1 = ($('cfgPin1').value || '').trim(), p2 = ($('cfgPin2').value || '').trim();
      if (!/^\d{4}$/.test(p1) || p1 !== p2) { showToast('Digite 4 numeros iguais nos dois campos.'); return; }
      state.prefs.pinCode = p1; state.pinUnlocked = true;
      savePrefs(); renderSettingsDetail(); showToast('PIN salvo! Ele ja protege a categoria +18.'); return;
    }
    if (id === 'btnClrFavs') { state.favorites = {}; saveFavs(); renderSettingsDetail(); showToast('Favoritos limpos!'); return; }
    if (id === 'btnClrProg') { state.progress = {}; saveProgress(); renderSettingsDetail(); showToast('Historico limpo!'); return; }
    if (id === 'btnClrVids') { state.customVideos = []; saveVideos(); renderSettingsDetail(); showToast('Videos limpos!'); return; }
    if (id === 'btnClrAll') {
      state.favorites = {}; state.progress = {}; state.customVideos = [];
      saveFavs(); saveProgress(); saveVideos(); renderSettingsDetail();
      showToast('Todos os dados locais foram limpos!'); return;
    }
    if (id === 'guideBackBtn') { switchView('home'); return; }
    if (id === 'btnGuidePrevH') { state.guideOffsetH = (state.guideOffsetH || 0) - 1; renderGuideView('btnGuidePrevH'); return; }
    if (id === 'btnGuideNow') { state.guideOffsetH = 0; renderGuideView('btnGuideNow'); return; }
    if (id === 'btnGuideNextH') { state.guideOffsetH = (state.guideOffsetH || 0) + 1; renderGuideView('btnGuideNextH'); return; }
    if (id === 'btnGuideOnlySched') { state.guideOnlySched = !state.guideOnlySched; state.guidePage = 1; renderGuideView('btnGuideOnlySched'); return; }
    if (id === 'btnGuidePrevPage') { if (state.guidePage > 1) { state.guidePage--; } renderGuideView('btnGuidePrevPage'); return; }
    if (id === 'btnGuideNextPage') {
      var gTotP = Math.max(1, Math.ceil((state.guideFiltered || []).length / 8));
      if (state.guidePage < gTotP) { state.guidePage++; }
      renderGuideView('btnGuideNextPage');
      return;
    }
    if (id === 'btnEpgOffMinus') { state.prefs.epgOffsetHours = Math.max(-12, (state.prefs.epgOffsetHours || 0) - 1); savePrefs(); renderSettingsDetail(); return; }
    if (id === 'btnEpgOffPlus') { state.prefs.epgOffsetHours = Math.min(12, (state.prefs.epgOffsetHours || 0) + 1); savePrefs(); renderSettingsDetail(); return; }
    if (id === 'btnToggleClock12') { state.prefs.clock12h = !state.prefs.clock12h; savePrefs(); updateClockUI(); renderSettingsDetail(); return; }
    if (id === 'btnTogHlStrip') { state.prefs.showHighlights = !(state.prefs.showHighlights !== false); savePrefs(); renderSettingsDetail(); return; }
    if (id === 'btnTogHomeClock') { state.prefs.showHomeClock = !(state.prefs.showHomeClock !== false); savePrefs(); renderSettingsDetail(); return; }
    if (id === 'btnTogHomeFooter') { state.prefs.showHomeFooter = !(state.prefs.showHomeFooter !== false); savePrefs(); renderSettingsDetail(); return; }
    if (id === 'btnBufMinus') { state.prefs.bufferSec = Math.max(2, (state.prefs.bufferSec || 6) - 1); savePrefs(); applyThemeAndPrefs(); renderSettingsDetail(); return; }
    if (id === 'btnBufPlus') { state.prefs.bufferSec = Math.min(15, (state.prefs.bufferSec || 6) + 1); savePrefs(); applyThemeAndPrefs(); renderSettingsDetail(); return; }
    if (id === 'btnTogPreferPtAudio') {
      state.prefs.preferPtAudio = !(state.prefs.preferPtAudio !== false);
      savePrefs();
      renderSettingsDetail();
      showToast(state.prefs.preferPtAudio ? 'Prioridade para Audio PT-BR ativada!' : 'Audio padrao do stream.');
      return;
    }
    if (id === 'btnTogAlwaysSubs') {
      state.prefs.alwaysSubtitles = !(state.prefs.alwaysSubtitles !== false);
      savePrefs();
      renderSettingsDetail();
      showToast(state.prefs.alwaysSubtitles ? 'Legendas sempre ativas (acessibilidade).' : 'Legendas automaticas desativadas.');
      return;
    }
    if (id === 'btnTogAutoTransSubs') {
      state.prefs.autoTranslateSubs = !(state.prefs.autoTranslateSubs !== false);
      savePrefs();
      renderSettingsDetail();
      showToast(state.prefs.autoTranslateSubs ? 'Traducao automatica para PT-BR ativada!' : 'Traducao automatica desativada.');
      return;
    }
    if (id === 'btnRestoreDefaults') {
      state.prefs = mergeObj(defaultPrefs, { theme: state.prefs.theme || 'midnight' });
      state.prefs.nuvioAddons = JSON.parse(JSON.stringify(NUVIO_DEFAULT_ADDONS));
      state.playlists = defaultPlaylists.slice();
      state.activePlaylistId = 'rmf-default';
      savePrefs(); savePlaylists(); applyThemeAndPrefs();
      showToast('Padroes restaurados! Atualizando...');
      syncAllData(false);
      syncNuvioLibrary(true);
      return;
    }
    if (id === 'btnSaveTmdbKey' || id === 'btnSaveIntegTmdb') {
      state.prefs.tmdbApiKey = ($('cfgTmdbKey').value || '').trim();
      state.prefs.useTmdb = !!state.prefs.tmdbApiKey;
      state.tmdbCache = {};
      savePrefs();
      renderSettingsMenu('setMenu_' + state.settingsSection);
      showToast(state.prefs.tmdbApiKey ? 'TMDB salvo e ativado!' : 'Chave TMDB removida.');
      return;
    }
    if (id === 'btnSaveIntegMdb') {
      state.prefs.mdblistApiKey = ($('cfgMdbKey').value || '').trim();
      state.prefs.useMdblist = !!state.prefs.mdblistApiKey;
      state.mdblistCache = {};
      savePrefs();
      renderSettingsMenu('setMenu_' + state.settingsSection);
      showToast(state.prefs.mdblistApiKey ? 'MDBList salvo e ativado!' : 'Chave MDBList removida.');
      return;
    }
    if (id === 'btnInstallNuvioAddon') {
      var rawManifest = $('cfgNuvioAddonUrl') ? ($('cfgNuvioAddonUrl').value || '').trim() : '';
      if (!rawManifest) { showToast('Informe a URL do manifest.json'); return; }
      showToast('Verificando manifesto Nuvio...');
      installNuvioAddonFromUrl(rawManifest, function (err, addon) {
        if (err) { showToast(err); return; }
        if ($('cfgNuvioAddonUrl')) $('cfgNuvioAddonUrl').value = '';
        renderSettingsDetail();
        showToast('Addon instalado: ' + (addon.name || addon.id));
      });
      return;
    }
    if (id === 'btnSyncNuvioNow') {
      state.prefs.useNuvio = true;
      savePrefs();
      showToast('Sincronizando Biblioteca Nuvio & Stremio...');
      syncNuvioLibrary(true);
      renderSettingsDetail();
      return;
    }
    if (id === 'btnAddStremioPubDomain') {
      showToast('Instalando Public Domain Movies (Stremio)...');
      installNuvioAddonFromUrl('https://caching.stremio.net/publicdomainmovies.now.sh/manifest.json', function (err, addon) {
        if (err) { showToast(err); return; }
        renderSettingsDetail();
        setFocus($('btnAddStremioPubDomain'));
        showToast('Addon Stremio instalado: ' + (addon.name || addon.id));
      });
      return;
    }
    if (id === 'btnImportStremioAccount') {
      var stEmail = $('cfgStremioEmail') ? ($('cfgStremioEmail').value || '').trim() : '';
      var stPass = $('cfgStremioPass') ? ($('cfgStremioPass').value || '') : '';
      if ($('cfgStremioPass')) $('cfgStremioPass').value = '';
      if (!stEmail || !stPass) { showToast('Informe e-mail e senha da conta Stremio.'); return; }
      showToast('Importando addons da conta Stremio...');
      importStremioAccountAddons(stEmail, stPass, function (err, count) {
        renderSettingsDetail();
        if (err) { showToast(err); return; }
        showToast(count + ' addon(s) importado(s) da conta Stremio!');
      });
      return;
    }
    if (id === 'btnSaveStremioServer') {
      var srvRaw = $('cfgStremioServerUrl') ? ($('cfgStremioServerUrl').value || '').trim().replace(/\/+$/, '') : '';
      if (srvRaw && !/^https?:\/\//i.test(srvRaw)) {
        showToast('Use http:// ou https:// (ex: http://192.168.1.19:11470)');
        return;
      }
      state.prefs.stremioServerUrl = srvRaw;
      state.nuvioStreamCache = {};
      state.nuvioLastHadTorrent = false;
      savePrefs();
      renderSettingsDetail();
      setFocus($('btnSaveStremioServer'));
      showToast(srvRaw ? ('Servidor Stremio salvo: ' + srvRaw) : 'Servidor Stremio removido.');
      return;
    }
    if (id === 'btnUseDefaultPcStremio') {
      state.prefs.stremioServerUrl = 'http://192.168.1.19:11470';
      state.nuvioStreamCache = {};
      state.nuvioLastHadTorrent = false;
      savePrefs();
      renderSettingsDetail();
      setFocus($('btnUseDefaultPcStremio'));
      showToast('Servidor Stremio ZimaOS definido: http://192.168.1.19:11470');
      return;
    }
    if (id === 'btnStartIntegSync') {
      var pairCode = generatePairingCode();
      connectTvSync(pairCode);
      renderSettingsDetail();
      setFocus($('btnStartIntegSync'));
      showToast('Codigo gerado: ' + pairCode + ' — digite no PC ou Celular!');
      return;
    }
    if (id === 'btnCycleTmdbLang') {
      var langs = ['pt-BR', 'en-US', 'es-ES'];
      var li = langs.indexOf(state.prefs.tmdbLang || 'pt-BR');
      state.prefs.tmdbLang = langs[(li + 1) % langs.length];
      state.tmdbCache = {};
      savePrefs();
      renderSettingsDetail();
      return;
    }
    if (id === 'btnTvSyncJoin') {
      var codeIn = ($('tvSyncRoomInput').value || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
      if (!codeIn) {
        codeIn = 'RMF-' + Math.floor(1000 + Math.random() * 9000);
        $('tvSyncRoomInput').value = codeIn;
      }
      connectTvSync(codeIn);
      return;
    }
    if (id === 'btnTvSyncLeave') {
      disconnectTvSync();
      return;
    }

    // Player OSD buttons (clean bottom bar + expandable 8-icon dock)
    if (id === 'pExpandDockBtn') {
      var opening = !state.hudDockOpen;
      showHud(true, opening);
      setFocus(opening ? $('pRefreshBtn') : $('pExpandDockBtn'));
      return;
    }
    if (id === 'pPrevBtn') {
      if (state.currentPlay && state.currentPlay.isVod) {
        window.TVPlayer.seekBy(-15);
        emitTvSync('seek');
        showHud(true, false);
      } else {
        stepPlayer(-1);
      }
      return;
    }
    if (id === 'pNextBtn') {
      if (state.currentPlay && state.currentPlay.isVod) {
        window.TVPlayer.seekBy(15);
        emitTvSync('seek');
        showHud(true, false);
      } else {
        stepPlayer(1);
      }
      return;
    }
    if (id === 'pEpgBtn') {
      closePlayer();
      switchView('guide');
      return;
    }
    if (id === 'pMoviesBtn') {
      closePlayer();
      switchView('movies');
      return;
    }
    if (id === 'pSeriesBtn') {
      closePlayer();
      switchView('series');
      return;
    }
    if (id === 'pRefreshBtn') {
      if (state.currentPlay && state.currentPlay.isVod) {
        var curT = window.TVPlayer.getCurrentTimeSec();
        showToast('Atualizando vídeo...');
        openVodPlayer(state.currentPlay, state.playQueue, state.playIndex, curT);
      } else if (state.currentPlay) {
        if (!tryNextLiveBackup('manual', true)) {
          showToast('Atualizando sinal...');
          startLivePreview(state.currentPlay, true);
        }
      }
      return;
    }
    if (id === 'pRewBtn') {
      window.TVPlayer.seekBy(-10);
      emitTvSync('seek');
      showHud(true); return;
    }
    if (id === 'pFfBtn') {
      window.TVPlayer.seekBy(10);
      emitTvSync('seek');
      showHud(true); return;
    }
    if (id === 'pAudioBtn') {
      var aTracks = window.TVPlayer.getAudioTracks ? window.TVPlayer.getAudioTracks() : [];
      if (aTracks.length === 0) {
        showToast('Faixa de audio unica ou ainda carregando...');
      } else if (aTracks.length === 1) {
        var singlePrio = subLangPriority((aTracks[0].lang || '') + ' ' + (aTracks[0].label || ''));
        if (singlePrio > 1) {
          showToast('Este canal so transmite audio em ' + aTracks[0].label + ' (sem faixa PT no sinal). ' + (state.activeSubMode !== 'none' ? 'Legenda em PT-BR ativa!' : 'Ative Legenda para traduzir.'));
        } else {
          showToast('Audio unico disponivel: ' + aTracks[0].label);
        }
      } else {
        var nextAudio = (state.audioIdx + 1) % aTracks.length;
        state.audioIdx = nextAudio;
        state.audioLabel = aTracks[nextAudio].label;
        if (window.TVPlayer.setAudioTrack) window.TVPlayer.setAudioTrack(aTracks[nextAudio].index);
        showToast('Audio: ' + aTracks[nextAudio].label);
      }
      updateHudChrome();
      showHud(true); return;
    }
    if (id === 'pTransBtn') {
      state.prefs.autoTranslateSubs = !(state.prefs.autoTranslateSubs !== false);
      savePrefs();
      if (typeof lastExternalRawKey !== 'undefined') lastExternalRawKey = '';
      if (typeof lastRenderedCue !== 'undefined') lastRenderedCue = '';
      showToast('Traducao automatica para PT-BR: ' + (state.prefs.autoTranslateSubs ? 'Ativada' : 'Desativada'));
      updateHudChrome();
      showHud(true); return;
    }
    if (id === 'pSubSyncBtn') {
      var offsets = [0, 0.5, 1.0, 1.5, -0.5, -1.0, -1.5];
      var curOffIdx = offsets.indexOf(state.subOffsetSec || 0);
      var nextOff = offsets[(curOffIdx + 1) % offsets.length];
      state.subOffsetSec = nextOff;
      showToast('Sincronia da legenda: ' + (nextOff >= 0 ? '+' : '') + nextOff.toFixed(1) + 's');
      updateHudChrome();
      showHud(true); return;
    }
    if (id === 'pSubBtn') {
      var extList = state.externalSubs || [];
      var embList = window.TVPlayer.getSubtitles ? window.TVPlayer.getSubtitles() : [];
      var totalOpts = extList.length + embList.length;
      if (totalOpts === 0) {
        showToast('Nenhuma legenda encontrada para este conteudo.');
      } else {
        var curSlot = -1;
        if (state.activeSubMode === 'external' && state.activeSubIdx >= 0) curSlot = state.activeSubIdx;
        else if (state.activeSubMode === 'embedded' && state.syncSubIdx >= 0) curSlot = extList.length + state.syncSubIdx;
        var nextSlot = curSlot + 1;
        if (nextSlot >= totalOpts) {
          state.activeSubMode = 'none';
          state.activeSubIdx = -1;
          state.syncSubIdx = -1;
          state.activeSubCues = [];
          state.activeSubLang = '';
          state.activeSubLabel = '';
          window.TVPlayer.setSubtitleTrack(-1);
          renderTvSubText('');
          showToast('Legendas desativadas');
        } else if (nextSlot < extList.length) {
          activateExternalSub(nextSlot);
        } else {
          var embIdx = nextSlot - extList.length;
          state.activeSubMode = 'embedded';
          state.activeSubIdx = embIdx;
          state.syncSubIdx = embIdx;
          state.activeSubCues = [];
          state.activeSubLang = embList[embIdx].lang || '';
          state.activeSubLabel = embList[embIdx].label || ('CC #' + (embIdx + 1));
          renderTvSubText('');
          window.TVPlayer.setSubtitleTrack(embList[embIdx].index);
          showToast('Legenda embutida: ' + state.activeSubLabel);
        }
      }
      updateHudChrome();
      showHud(true); return;
    }
    if (id === 'pPlayPauseBtn') {
      var paused = window.TVPlayer.togglePause();
      $('pPlayPauseBtn').textContent = paused ? '▶ Continuar' : '⏸ Pausar';
      emitTvSync(paused ? 'pause' : 'play');
      showHud(true); return;
    }
    if (id === 'pFavBtn' && state.currentPlay) {
      if (state.currentPlay.isVod) {
        var vk = 'vod:' + state.currentPlay.url;
        if (state.favorites[vk]) delete state.favorites[vk];
        else state.favorites[vk] = { title: state.currentPlay.title, url: state.currentPlay.url, logo: state.currentPlay.poster, isVod: true };
        saveFavs(); updateHudChrome();
      } else { toggleFavForChannel(state.currentPlay); }
      showHud(true); return;
    }
    if (id === 'pAspectBtn') {
      window.TVPlayer.toggleAspect();
      var aLabel = window.TVPlayer.getAspectLabel ? window.TVPlayer.getAspectLabel() : 'Original';
      showToast('Ajuste de tela: ' + aLabel);
      updateHudChrome();
      showHud(true); return;
    }
    if (id === 'pCloseBtn') { closePlayer(); return; }

    // PIN modal
    if (id === 'pinCancelBtn') {
      state.pinModalOpen = false;
      $('pinModal').className = 'modal-backdrop';
      if (state.pinPurpose === 'adult') {
        setFocus(document.querySelector('#liveLeftList .focusable') || $('liveCatHeaderBtn'));
      } else if (state.pinPurpose === 'movie_adult') {
        setFocus(document.querySelector('#movieCatList .vod-cat-row.active') || $('btnUnlockMovieAdult') || $('moviesBackBtn'));
      } else {
        setFocus($('btnHomeSettings'));
      }
      return;
    }
    if (id === 'pinUnlockBtn') {
      var expectedPin = (state.prefs.pinCode && /^\d{4}$/.test(state.prefs.pinCode)) ? state.prefs.pinCode : '0000';
      if (($('pinPromptInput').value || '').trim() === expectedPin) {
        state.pinModalOpen = false;
        $('pinModal').className = 'modal-backdrop';
        if (state.pinPurpose === 'adult') {
          state.adultUnlocked = true;
          invalidateLiveCaches();
          state.liveGroup = 'ADULT_18';
          state.livePage = 1;
          state.livePaneMode = 'channels';
          renderLiveView(0);
          showToast('Categoria +18 desbloqueada.');
        } else if (state.pinPurpose === 'movie_adult') {
          state.movieAdultUnlocked = true;
          state.movieCat = 'ADULTOS';
          state.moviePage = 1;
          renderMoviesView();
          setFocus(document.querySelector('#movieCatList .vod-cat-row.active') || $('moviesBackBtn'));
          showToast('Pasta Filmes - Adultos desbloqueada.');
        } else {
          state.pinUnlocked = true;
          switchView('settings');
        }
      } else {
        showToast('PIN incorreto.');
        $('pinPromptInput').value = '';
      }
      return;
    }

    // Exit modal
    if (id === 'exitCancelBtn') { state.exitModalOpen = false; $('exitModal').className = 'modal-backdrop'; setFocus($('tileLive')); return; }
    if (id === 'exitConfirmBtn') {
      try { if (window.tizen && window.tizen.application) { window.tizen.application.getCurrentApplication().exit(); return; } } catch (e) {}
      try { if (window.RMFAndroidBridge && window.RMFAndroidBridge.exitApp) { window.RMFAndroidBridge.exitApp(); return; } } catch (e) {}
      state.exitModalOpen = false; $('exitModal').className = 'modal-backdrop';
      showToast('Na Smart TV encerra o RMF PLAY.');
    }
  }

  function handleBack() {
    if (state.liveMenuOpen) { closeLiveMenu(); setFocus(document.querySelector('#liveLeftList .focusable') || $('liveCatHeaderBtn')); return; }
    if (state.notifOpen) { state.notifOpen = false; $('notifModal').className = 'modal-backdrop'; setFocus($('btnHomeNotif')); return; }
    if (state.pinModalOpen) {
      state.pinModalOpen = false;
      $('pinModal').className = 'modal-backdrop';
      if (state.pinPurpose === 'adult') {
        setFocus(document.querySelector('#liveLeftList .focusable') || $('liveCatHeaderBtn'));
      } else if (state.pinPurpose === 'movie_adult') {
        setFocus(document.querySelector('#movieCatList .vod-cat-row.active') || $('btnUnlockMovieAdult') || $('moviesBackBtn'));
      } else {
        setFocus($('btnHomeSettings'));
      }
      return;
    }
    if (state.exitModalOpen) { state.exitModalOpen = false; $('exitModal').className = 'modal-backdrop'; setFocus($('tileLive')); return; }

    if (state.playerMode === 'fullscreen') {
      if (state.hudDockOpen) {
        showHud(true, false);
        setFocus($('pExpandDockBtn'));
        return;
      }
      if (state.currentPlay && !state.currentPlay.isVod && state.activeView === 'live') shrinkToPreview();
      else closePlayer();
      return;
    }

    if (state.activeView === 'live') {
      if ($('liveSearchWrap').style.display !== 'none') {
        $('liveSearchWrap').style.display = 'none';
        return;
      }
      if (state.livePaneMode === 'channels') {
        state.livePaneMode = 'categories';
        renderLiveView(0);
        return;
      }
      closePlayer();
      switchView('home');
      return;
    }

    if (state.activeView === 'detail') { switchView(state.prevView || 'movies'); return; }
    if (state.activeView === 'add-playlist') { switchView('playlists'); return; }
    if (state.activeView === 'add-video') { switchView('videos'); return; }
    if (state.activeView !== 'home') { switchView('home'); return; }

    state.exitModalOpen = true;
    $('exitModal').className = 'modal-backdrop open';
    setFocus($('exitCancelBtn'));
  }

  function findChannelByNum(n) {
    if (!n || n <= 0) return null;
    for (var i = 0; i < state.liveChannels.length; i++) {
      if (state.liveChannels[i].isAdult) continue;
      if (state.liveChannels[i].num === n) return state.liveChannels[i];
    }
    return null;
  }

  function clearNumZap() {
    if (state.numZapTimer) {
      clearTimeout(state.numZapTimer);
      state.numZapTimer = null;
    }
    state.numZapBuf = '';
    var osd = $('numZapOsd');
    if (osd) osd.style.display = 'none';
  }

  function commitNumZap() {
    var raw = state.numZapBuf;
    clearNumZap();
    var targetNum = parseInt(raw, 10);
    if (!targetNum) return;
    var ch = findChannelByNum(targetNum);
    if (ch) {
      showToast('Canal ' + ch.num + ' · ' + ch.name);
      startLivePreview(ch, true);
    } else {
      showToast('Canal ' + targetNum + ' nao encontrado');
    }
  }

  function handleNumKey(digit) {
    if (state.numZapBuf.length >= 5) state.numZapBuf = '';
    state.numZapBuf += String(digit);
    var targetNum = parseInt(state.numZapBuf, 10);
    var found = findChannelByNum(targetNum);
    var osd = $('numZapOsd');
    var codeEl = $('numZapCode');
    var nameEl = $('numZapName');
    if (osd && codeEl && nameEl) {
      codeEl.textContent = 'Canal ' + state.numZapBuf;
      nameEl.textContent = found ? found.name : 'Digite OK ou aguarde...';
      osd.style.display = 'block';
    }
    if (state.numZapTimer) clearTimeout(state.numZapTimer);
    state.numZapTimer = setTimeout(commitNumZap, 1300);
  }

  function registerSamsungKeys() {
    try {
      if (window.tizen && window.tizen.tvinputdevice) {
        window.tizen.tvinputdevice.registerKeyBatch([
          'MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaStop',
          'MediaRewind', 'MediaFastForward', 'ChannelUp', 'ChannelDown',
          'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue',
          '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'
        ]);
      }
    } catch (e) {}
  }

  function bindEvents() {
    document.addEventListener('keydown', function (ev) {
      var code = ev.keyCode;
      var activeTag = document.activeElement && document.activeElement.tagName;
      var inInput = (activeTag === 'INPUT' || activeTag === 'TEXTAREA');

      if (inInput && code === KEYS.BACKSPACE) return;
      if (code === KEYS.RETURN || code === KEYS.ESC || (!inInput && code === KEYS.BACKSPACE)) {
        if (state.numZapBuf) { ev.preventDefault(); clearNumZap(); return; }
        ev.preventDefault(); handleBack(); return;
      }

      // Digitos 0-9 no modal de PIN (+18 / Ajustes) sem acionar numZap
      if (state.pinModalOpen) {
        var pinDigit = -1;
        if (code >= 48 && code <= 57) pinDigit = code - 48;
        else if (code >= 96 && code <= 105) pinDigit = code - 96;
        if (pinDigit >= 0 && !inInput) {
          ev.preventDefault();
          var pInp = $('pinPromptInput');
          if (pInp && pInp.value.length < 4) {
            pInp.value += String(pinDigit);
            if (pInp.value.length === 4) activateElement($('pinUnlockBtn'));
          }
          return;
        }
        if (code === KEYS.ENTER && inInput && document.activeElement.id === 'pinPromptInput') {
          ev.preventDefault(); activateElement($('pinUnlockBtn')); return;
        }
        if (code === KEYS.LEFT) { if (!inInput) { ev.preventDefault(); moveFocus('left'); } }
        else if (code === KEYS.RIGHT) { if (!inInput) { ev.preventDefault(); moveFocus('right'); } }
        else if (code === KEYS.UP) { ev.preventDefault(); moveFocus('up'); }
        else if (code === KEYS.DOWN) { ev.preventDefault(); moveFocus('down'); }
        else if (code === KEYS.ENTER && !inInput) { ev.preventDefault(); activateElement(state.focusedEl); }
        return;
      }

      // Teclado numerico 0-9 (zapping estilo SKY por numero)
      if (!inInput && (state.playerMode === 'fullscreen' || state.activeView === 'live' || state.activeView === 'guide' || state.activeView === 'home')) {
        if (code >= 48 && code <= 57) {
          ev.preventDefault(); handleNumKey(code - 48); return;
        }
        if (code >= 96 && code <= 105) {
          ev.preventDefault(); handleNumKey(code - 96); return;
        }
        if (code === KEYS.ENTER && state.numZapBuf) {
          ev.preventDefault(); commitNumZap(); return;
        }
      }

      if (state.playerMode === 'fullscreen') {
        if (code === KEYS.CH_UP) { ev.preventDefault(); stepPlayer(1); return; }
        if (code === KEYS.CH_DOWN) { ev.preventDefault(); stepPlayer(-1); return; }
        if (code === KEYS.PLAY || code === KEYS.PAUSE || code === KEYS.PLAY_PAUSE) {
          ev.preventDefault();
          var p = window.TVPlayer.togglePause();
          if ($('pPlayPauseBtn')) $('pPlayPauseBtn').textContent = p ? '▶ Continuar' : '⏸ Pausar';
          showHud(true); return;
        }
        if (code === KEYS.STOP) { ev.preventDefault(); closePlayer(); return; }
        if (code === KEYS.FF) { ev.preventDefault(); window.TVPlayer.seekBy(15); showHud(true, false); return; }
        if (code === KEYS.REWIND) { ev.preventDefault(); window.TVPlayer.seekBy(-15); showHud(true, false); return; }
        if (code === KEYS.BLUE) { ev.preventDefault(); activateElement($('pEpgBtn')); return; }
        if (code === KEYS.RED) { ev.preventDefault(); activateElement($('pMoviesBtn')); return; }
        if (code === KEYS.GREEN) { ev.preventDefault(); activateElement($('pSeriesBtn')); return; }
        if (code === KEYS.YELLOW) { ev.preventDefault(); activateElement($('pFavBtn')); return; }

        if (!state.hudVisible) {
          if (code === KEYS.LEFT) { ev.preventDefault(); activateElement($('pPrevBtn')); showHud(true, false); setFocus($('pExpandDockBtn')); return; }
          if (code === KEYS.RIGHT) { ev.preventDefault(); activateElement($('pNextBtn')); showHud(true, false); setFocus($('pExpandDockBtn')); return; }
          if (code === KEYS.DOWN) { ev.preventDefault(); showHud(true, true); setFocus($('pRefreshBtn')); return; }
          if (code === KEYS.UP || code === KEYS.ENTER) { ev.preventDefault(); showHud(true, false); setFocus($('pExpandDockBtn')); return; }
        } else if (!state.hudDockOpen) {
          if (code === KEYS.DOWN) { ev.preventDefault(); showHud(true, true); setFocus($('pRefreshBtn')); return; }
          if (code === KEYS.LEFT) { ev.preventDefault(); activateElement($('pPrevBtn')); showHud(true, false); return; }
          if (code === KEYS.RIGHT) { ev.preventDefault(); activateElement($('pNextBtn')); showHud(true, false); return; }
          if (code === KEYS.UP) {
            ev.preventDefault();
            if (state.hudTimer) clearTimeout(state.hudTimer);
            state.hudVisible = false;
            $('playerHud').className = 'player-hud';
            if ($('tvSubOverlay')) $('tvSubOverlay').className = 'tv-sub-overlay';
            return;
          }
          if (code === KEYS.ENTER) { ev.preventDefault(); activateElement($('pExpandDockBtn')); return; }
        } else {
          showHud(true);
        }
      } else if (state.activeView === 'live' && !state.liveMenuOpen) {
        if (code === KEYS.CH_UP) { ev.preventDefault(); stepPlayer(1); return; }
        if (code === KEYS.CH_DOWN) { ev.preventDefault(); stepPlayer(-1); return; }
        if (code === KEYS.RED) { ev.preventDefault(); activateElement($('btnLiveRed')); return; }
        if (code === KEYS.GREEN) { ev.preventDefault(); activateElement($('btnLiveGreen')); return; }
        if (code === KEYS.YELLOW) { ev.preventDefault(); activateElement($('btnLiveYellow')); return; }
        if (code === KEYS.BLUE) { ev.preventDefault(); activateElement($('btnLiveBlue')); return; }
      }

      if (code === KEYS.LEFT) { if (!inInput) { ev.preventDefault(); moveFocus('left'); } }
      else if (code === KEYS.RIGHT) { if (!inInput) { ev.preventDefault(); moveFocus('right'); } }
      else if (code === KEYS.UP) { ev.preventDefault(); moveFocus('up'); }
      else if (code === KEYS.DOWN) { ev.preventDefault(); moveFocus('down'); }
      else if (code === KEYS.ENTER) {
        if (inInput && document.activeElement.id === 'pinPromptInput') { ev.preventDefault(); activateElement($('pinUnlockBtn')); }
        else if (inInput && document.activeElement.id === 'liveSearchInput') { ev.preventDefault(); document.activeElement.blur(); setFocus(document.querySelector('#liveLeftList .focusable')); }
        else if (!inInput) { ev.preventDefault(); activateElement(state.focusedEl); }
      }
    });

    document.addEventListener('click', function (ev) {
      var el = ev.target;
      while (el && el !== document.body) {
        if (el.classList && el.classList.contains('focusable')) { setFocus(el); activateElement(el); return; }
        el = el.parentNode;
      }
      if (state.playerMode === 'fullscreen') showHud(true);
    });

    $('liveSearchInput').addEventListener('input', function () {
      state.liveQuery = this.value || '';
      state.livePage = 1;
      renderLiveView();
    });
    $('movieSearchInput').addEventListener('input', function () {
      var val = this.value || '';
      state.movieQuery = val;
      state.moviePage = 1;
      if (state.nuvioMovieSearchTimer) clearTimeout(state.nuvioMovieSearchTimer);
      if (val.trim().length < 3) {
        state.nuvioSearchMovies = null;
        renderMoviesView();
      } else {
        renderMoviesView();
        state.nuvioMovieSearchTimer = setTimeout(function () { searchNuvioRemote('movie', val); }, 450);
      }
    });
    $('seriesSearchInput').addEventListener('input', function () {
      var val = this.value || '';
      state.seriesQuery = val;
      state.seriesPage = 1;
      if (state.nuvioSeriesSearchTimer) clearTimeout(state.nuvioSeriesSearchTimer);
      if (val.trim().length < 3) {
        state.nuvioSearchSeries = null;
        renderSeriesView();
      } else {
        renderSeriesView();
        state.nuvioSeriesSearchTimer = setTimeout(function () { searchNuvioRemote('series', val); }, 450);
      }
    });
  }

  function applyAutoAudioAndSubs() {
    if (!state.currentPlay || !window.TVPlayer) return;
    if ((state.audioIdx < 0 || (state.audioTrackCount || 0) < 2) && window.TVPlayer.selectPreferredAudio) {
      var res = window.TVPlayer.selectPreferredAudio(state.prefs.preferPtAudio !== false);
      if (res && res.tracks && res.tracks.length > 0) {
        var prevCount = state.audioTrackCount || 0;
        state.audioTrackCount = res.tracks.length;
        if (state.audioIdx < 0 || res.switched || res.tracks.length !== prevCount) {
          state.audioIdx = res.selectedPos >= 0 ? res.selectedPos : 0;
          state.audioLabel = res.label || '';
          if (res.switched) showToast('Audio em Portugues: ' + res.label);
        }
      }
    }
    if (state.prefs.alwaysSubtitles !== false && state.activeSubMode === 'none' && window.TVPlayer.getSubtitles) {
      var subs = window.TVPlayer.getSubtitles() || [];
      if (subs.length > 0) {
        if (!state.currentPlay.isVod && state.currentPlay.url && !state.ccDetectedUrls[state.currentPlay.url]) {
          state.ccDetectedUrls[state.currentPlay.url] = true;
          saveCcDetected();
        }
        var bestPos = 0;
        var bestScore = 99;
        for (var i = 0; i < subs.length; i++) {
          var sc = subLangPriority((subs[i].lang || '') + ' ' + (subs[i].label || ''));
          if (sc < bestScore) { bestScore = sc; bestPos = i; }
        }
        window.TVPlayer.setSubtitleTrack(subs[bestPos].index);
        state.syncSubIdx = bestPos;
        state.activeSubMode = 'embedded';
        state.activeSubIdx = bestPos;
        state.activeSubLang = subs[bestPos].lang || '';
        state.activeSubLabel = subs[bestPos].label || ('CC #' + (bestPos + 1));
      }
    }
    if (state.playerMode === 'fullscreen') updateHudChrome();
  }

  function initPlayerCallbacks() {
    window.TVPlayer.setCallbacks({
      onStatus: function (msg, loading) {
        if (state.playerMode === 'preview') {
          var box = $('livePreviewStatus');
          if (!box) return;
          if (loading && msg) {
            box.style.display = 'flex';
            $('livePreviewStatusText').textContent = msg;
          } else {
            box.style.display = 'none';
          }
        } else {
          var st = $('playerStatus');
          if (!st) return;
          if (loading && msg) {
            st.className = 'player-status visible';
            $('playerStatusText').textContent = msg;
          } else {
            st.className = 'player-status';
          }
        }
      },
      onReady: function () {
        applyAutoAudioAndSubs();
      },
      onTracksReady: function () {
        applyAutoAudioAndSubs();
      },
      onSubtitle: function (text, durMs) {
        if (state.activeSubMode !== 'embedded') return;
        var cleaned = cleanCueText(text || '');
        if (cleaned && state.currentPlay && !state.currentPlay.isVod && state.currentPlay.url && !state.ccDetectedUrls[state.currentPlay.url]) {
          state.ccDetectedUrls[state.currentPlay.url] = true;
          saveCcDetected();
        }
        renderCaptionMaybeTranslated(cleaned, state.activeSubLang, durMs || 4500);
      },
      onError: function (msg) {
        if (state.currentPlay && !state.currentPlay.isVod && tryNextLiveBackup(msg, false)) {
          return;
        }
        if (state.playerMode === 'preview') {
          var box = $('livePreviewStatus');
          if (box) {
            box.style.display = 'flex';
            $('livePreviewStatusText').textContent = msg;
          }
        } else {
          showToast(msg);
          $('playerStatus').className = 'player-status';
        }
      },
      onResolution: function (res) {
        if (res && res !== state.hudResText) {
          state.hudResText = res;
          if (state.playerMode === 'fullscreen') updateHudChrome();
        }
      },
      onTime: function (cur, dur) {
        if (!state.currentPlay || !state.currentPlay.isVod) return;
        if ($('hudEpgNext')) {
          $('hudEpgNext').textContent = fmtSeconds(cur) + (dur > 0 ? (' / ' + fmtSeconds(dur)) : '');
        }
        var pct = dur > 0 ? Math.min(100, Math.round((cur / dur) * 100)) : 0;
        if ($('hudProgressFill')) $('hudProgressFill').style.width = pct + '%';
        if (cur > 10 && cur % 5 === 0) {
          state.progress[state.currentPlay.url] = {
            title: state.currentPlay.title,
            url: state.currentPlay.url,
            poster: state.currentPlay.poster,
            sec: cur,
            dur: dur,
            at: Date.now()
          };
          saveProgress();
        }
      },
      onTimeMs: function (curMs) {
        if (state.activeSubMode === 'external' && state.activeSubCues && state.activeSubCues.length > 0) {
          updateExternalSubForTime((curMs || 0) / 1000);
        }
      },
      onEnded: function () {
        if (state.currentPlay && !state.currentPlay.isVod) {
          if (tryNextLiveBackup('stream_ended', true)) return;
        }
        if (state.currentPlay && state.currentPlay.isVod && state.prefs.autoNextEp !== false && state.playIndex + 1 < state.playQueue.length) {
          showToast('Avancando para o proximo episodio...');
          stepPlayer(1);
        }
      }
    });
  }

  // =========================================================
  // LIVE SYNC WATCHING (MQTT v3.1.1 over WebSocket - pure ES5)
  // Compatible with docs/media-manager.js room topic rmfplay/sync/<ROOM>
  // =========================================================
  var syncSenderId = 'tv-' + Math.floor(100000 + Math.random() * 899999);
  var syncPingTimer = null;

  function utf8Bytes(str) {
    var out = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function bytesToStr(bytes, start, end) {
    var out = '', i = start;
    while (i < end) {
      var b = bytes[i++];
      if (b < 0x80) out += String.fromCharCode(b);
      else if ((b & 0xe0) === 0xc0 && i < end) out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i++] & 0x3f));
      else if ((b & 0xf0) === 0xe0 && i + 1 < end) {
        var b2 = bytes[i++], b3 = bytes[i++];
        out += String.fromCharCode(((b & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
      }
    }
    return out;
  }

  function encodeVarLen(len) {
    var out = [];
    do {
      var d = len % 128;
      len = Math.floor(len / 128);
      if (len > 0) d = d | 128;
      out.push(d);
    } while (len > 0);
    return out;
  }

  function mqttStr(s) {
    var b = utf8Bytes(s);
    return [(b.length >> 8) & 0xff, b.length & 0xff].concat(b);
  }

  function mqttPacket(typeByte, body) {
    var pkt = [typeByte].concat(encodeVarLen(body.length), body);
    return new Uint8Array(pkt).buffer;
  }

  function updateSyncBadges() {
    var label = state.syncConnected && state.syncRoom ? ('Sync: ' + state.syncRoom) : 'Offline';
    var cls = state.syncConnected && state.syncRoom ? 'hud-sync-pill' : 'hud-sync-pill off';
    if ($('tvSyncBadge')) { $('tvSyncBadge').textContent = label; $('tvSyncBadge').className = cls; }
    if ($('hudSyncBadge')) { $('hudSyncBadge').textContent = state.syncConnected && state.syncRoom ? label : 'Sync Off'; $('hudSyncBadge').className = cls; }
  }

  function disconnectTvSync() {
    if (syncPingTimer) { clearInterval(syncPingTimer); syncPingTimer = null; }
    if (state.syncWs) {
      try { state.syncWs.close(); } catch (e) {}
      state.syncWs = null;
    }
    state.syncConnected = false;
    state.syncRoom = '';
    updateSyncBadges();
    showToast('Live Sync desconectado.');
  }

  function generatePairingCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = 'RMF-';
    for (var i = 0; i < 6; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function connectTvSync(roomCode) {
    disconnectTvSync();
    if (typeof window.WebSocket === 'undefined' || typeof window.Uint8Array === 'undefined') {
      showToast('Live Sync indisponivel neste navegador.');
      return;
    }
    state.syncRoom = roomCode;
    var topic = 'rmfplay/sync/' + roomCode;
    var ws;
    try {
      ws = new WebSocket('wss://broker.emqx.io:8084/mqtt', 'mqtt');
      ws.binaryType = 'arraybuffer';
    } catch (e) {
      showToast('Erro ao abrir sala Live Sync.');
      return;
    }
    state.syncWs = ws;

    ws.onopen = function () {
      var connectBody = [0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x3c].concat(mqttStr('rmf_' + syncSenderId));
      ws.send(mqttPacket(0x10, connectBody));
    };

    ws.onmessage = function (ev) {
      var data = new Uint8Array(ev.data);
      if (data.length < 2) return;
      var ptype = data[0] & 0xf0;
      if (ptype === 0x20) {
        // CONNACK -> SUBSCRIBE to room topic
        state.syncConnected = true;
        updateSyncBadges();
        var subBody = [0x00, 0x01].concat(mqttStr(topic), [0x00]);
        ws.send(mqttPacket(0x82, subBody));
        if (syncPingTimer) clearInterval(syncPingTimer);
        syncPingTimer = setInterval(function () {
          try { if (state.syncWs && state.syncWs.readyState === 1) state.syncWs.send(new Uint8Array([0xc0, 0x00]).buffer); } catch (e) {}
        }, 25000);
        if ($('tvIntegSyncStatus')) {
          $('tvIntegSyncStatus').textContent = 'Conectado! Digite o codigo ' + roomCode + ' no PC ou Celular.';
        }
        showToast('Live Sync conectado na sala ' + roomCode + '!');
      } else if (ptype === 0x30) {
        // PUBLISH
        var pos = 1, mult = 1, rem = 0, byte;
        do {
          if (pos >= data.length) return;
          byte = data[pos++];
          rem += (byte & 127) * mult;
          mult *= 128;
        } while ((byte & 128) !== 0);
        var headerEnd = pos;
        if (pos + 2 > data.length) return;
        var tLen = (data[pos] << 8) | data[pos + 1];
        pos += 2 + tLen;
        var endPos = Math.min(data.length, headerEnd + rem);
        if (pos > endPos) return;
        var payload = bytesToStr(data, pos, endPos);
        try {
          var msg = JSON.parse(payload);
          handleRemoteSync(msg);
        } catch (e) {}
      }
    };

    ws.onerror = function () {
      state.syncConnected = false;
      updateSyncBadges();
      if ($('tvIntegSyncStatus')) {
        $('tvIntegSyncStatus').textContent = 'Falha ao conectar no canal de pareamento.';
      }
    };
    ws.onclose = function () {
      if (syncPingTimer) { clearInterval(syncPingTimer); syncPingTimer = null; }
      state.syncConnected = false;
      updateSyncBadges();
    };
  }

  function emitTvSync(action) {
    if (!state.syncConnected || !state.syncWs || state.syncWs.readyState !== 1 || state.applyingRemoteSync) return;
    if (!state.currentPlay || !state.currentPlay.url) return;
    var now = Date.now();
    if (action === 'seek' && now - state.lastSyncEmitAt < 300) return;
    state.lastSyncEmitAt = now;
    var msg = JSON.stringify({
      sender: syncSenderId,
      action: action,
      url: state.currentPlay.url,
      title: state.currentPlay.title || state.currentPlay.name || 'Video',
      sec: window.TVPlayer.getCurrentTimeSec ? window.TVPlayer.getCurrentTimeSec() : 0,
      paused: window.TVPlayer.isPaused ? window.TVPlayer.isPaused() : false,
      ts: now
    });
    var topic = 'rmfplay/sync/' + state.syncRoom;
    var body = mqttStr(topic).concat(utf8Bytes(msg));
    try { state.syncWs.send(mqttPacket(0x30, body)); } catch (e) {}
  }

  function handleRemoteSync(msg) {
    if (!msg || msg.sender === syncSenderId) return;
    if (msg.action === 'sync_integrations') {
      var addedCount = 0;
      var incomingAddons = Array.isArray(msg.addons) ? msg.addons : [];
      for (var ai = 0; ai < incomingAddons.length; ai++) {
        var entry = incomingAddons[ai];
        if (!entry || !entry.id || !entry.url) continue;
        var aId = String(entry.id);
        if (aId === 'org.stremio.watchhub' || aId === 'org.stremio.local') continue;
        var tUrl = normalizeManifestUrl(entry.url);
        if (!tUrl || !/^https?:\/\//i.test(tUrl)) continue;
        mergeAddonIntoPrefs({
          id: aId,
          name: String(entry.name || aId),
          resources: Array.isArray(entry.resources) ? entry.resources : ['catalog', 'meta', 'stream'],
          types: Array.isArray(entry.types) ? entry.types : ['movie', 'series'],
          idPrefixes: Array.isArray(entry.idPrefixes) ? entry.idPrefixes : null,
          catalogs: Array.isArray(entry.catalogs) ? entry.catalogs : []
        }, tUrl, aId === 'com.linvo.cinemeta');
        addedCount++;
      }
      if (typeof msg.stremioServerUrl === 'string') {
        var srv = msg.stremioServerUrl.replace(/^\s+|\s+$/g, '').replace(/\/+$/, '');
        if (!srv || /^https?:\/\//i.test(srv)) {
          state.prefs.stremioServerUrl = srv;
        }
      }
      state.prefs.useNuvio = true;
      state.nuvioStreamCache = {};
      state.nuvioLastHadTorrent = false;
      savePrefs();
      syncNuvioLibrary(true);
      syncStremioTvChannels();
      if (state.activeView === 'settings') renderSettingsDetail();
      var okMsg = '✓ Recebido do PC/Celular: ' + addedCount + ' addon(s)' + (state.prefs.stremioServerUrl ? ' + Servidor Stremio!' : '!');
      if ($('tvIntegSyncStatus')) $('tvIntegSyncStatus').textContent = okMsg;
      showToast(okMsg);
      return;
    }
    state.applyingRemoteSync = true;
    try {
      if (msg.url && (!state.currentPlay || state.currentPlay.url !== msg.url)) {
        openVodPlayer({ title: msg.title || 'Live Sync', url: msg.url, group: 'Live Sync · ' + state.syncRoom }, null, 0, msg.sec || 0);
        showToast('Live Sync: abrindo ' + (msg.title || 'video'));
      } else if (state.currentPlay) {
        if (typeof msg.sec === 'number' && window.TVPlayer.getCurrentTimeSec) {
          var cur = window.TVPlayer.getCurrentTimeSec();
          if (Math.abs(cur - msg.sec) > 2 && window.TVPlayer.seekTo) {
            window.TVPlayer.seekTo(msg.sec);
          }
        }
        if (typeof msg.paused === 'boolean' && window.TVPlayer.setPaused) {
          window.TVPlayer.setPaused(msg.paused);
          if ($('pPlayPauseBtn')) $('pPlayPauseBtn').textContent = msg.paused ? '▶ Continuar' : '⏸ Pausar';
        }
      }
    } catch (e) {}
    setTimeout(function () { state.applyingRemoteSync = false; }, 250);
  }

  // =========================================================
  // TMDB ENRICHMENT + MDBLIST RATINGS (Nuvio Integrations)
  // =========================================================
  var MDB_LABELS = {
    imdb: 'IMDb',
    tomatoes: 'RT',
    popcorn: 'Publico',
    metacritic: 'MC',
    metacriticuser: 'MC User',
    trakt: 'Trakt',
    letterboxd: 'Letterboxd',
    tmdb: 'TMDB'
  };

  function ratingClassForScore(score) {
    if (score >= 61) return 'pos';
    if (score >= 40) return 'mid';
    return 'neg';
  }

  function renderMdblistRatings(data, idKey) {
    if (!state.activeView || state.activeView !== 'detail' || !state.detailCtx || state.detailCtx.id !== idKey) return;
    var bar = $('detailRatingsBar');
    if (!bar) return;
    var ratings = (data && data.ratings) ? data.ratings : [];
    var pMap = state.prefs.mdbProviders || {};
    var html = '';
    var sum = 0, count = 0;

    for (var i = 0; i < ratings.length; i++) {
      var r = ratings[i];
      if (!r || !r.source) continue;
      var src = String(r.source).toLowerCase();
      if (pMap[src] === false) continue;
      if (!MDB_LABELS[src]) continue;
      var val = r.value;
      var score = (typeof r.score === 'number') ? r.score : null;
      if (val === null || val === undefined || val === 0) continue;
      if (score === null) {
        if (src === 'imdb' || src === 'tmdb' || src === 'metacriticuser') score = val * 10;
        else if (src === 'letterboxd') score = val * 20;
        else score = val;
      }
      sum += score;
      count++;
      var display = state.prefs.mdbPercent ? (Math.round(score) + '%') : (src === 'tomatoes' || src === 'popcorn' || src === 'metacritic' || src === 'trakt' ? (Math.round(score) + '%') : String(val));
      html += '<span class="rating-pill ' + ratingClassForScore(score) + '"><span class="rp-src">' + esc(MDB_LABELS[src]) + '</span><span>' + esc(display) + '</span></span>';
    }

    if (state.prefs.mdbAverage !== false && count > 1) {
      var avg = Math.round(sum / count);
      html = '<span class="rating-pill avg ' + ratingClassForScore(avg) + '"><span class="rp-src">Media</span><span>' + avg + '%</span></span>' + html;
    }
    bar.innerHTML = html;
  }

  function maybeFetchMdblistRatings(kind, title, idKey, tmdbId, imdbId) {
    if (!state.prefs.useMdblist || !state.prefs.mdblistApiKey) return;
    if (state.mdblistCache[idKey]) {
      renderMdblistRatings(state.mdblistCache[idKey], idKey);
      return;
    }
    var mType = kind === 'series' ? 'show' : 'movie';
    var key = state.prefs.mdblistApiKey;

    if (imdbId && /^tt\d+/i.test(imdbId)) {
      var imdbUrl = 'https://api.mdblist.com/imdb/' + mType + '/' + encodeURIComponent(imdbId) + '?apikey=' + encodeURIComponent(key);
      httpGetText(imdbUrl, function (txt) {
        try {
          var data = JSON.parse(txt);
          if (data && data.ratings) {
            state.mdblistCache[idKey] = data;
            renderMdblistRatings(data, idKey);
          }
        } catch (e) {}
      }, function () {});
      return;
    }

    if (tmdbId) {
      var directUrl = 'https://api.mdblist.com/tmdb/' + mType + '/' + encodeURIComponent(tmdbId) + '?apikey=' + encodeURIComponent(key);
      httpGetText(directUrl, function (txt) {
        try {
          var data = JSON.parse(txt);
          if (data && data.ratings) {
            state.mdblistCache[idKey] = data;
            renderMdblistRatings(data, idKey);
          }
        } catch (e) {}
      }, function () {});
      return;
    }

    var cleanTitle = String(title || '').replace(/\([^)]*\)/g, '').replace(/\s+\d{4}$/, '').trim();
    if (!cleanTitle) return;
    var searchUrl = 'https://mdblist.com/api/?apikey=' + encodeURIComponent(key) + '&s=' + encodeURIComponent(cleanTitle) + '&m=' + mType;
    httpGetText(searchUrl, function (txt) {
      try {
        var res = JSON.parse(txt);
        var hit = res && res.search && res.search[0];
        if (hit && hit.imdbid) {
          var byImdb = 'https://api.mdblist.com/imdb/' + mType + '/' + encodeURIComponent(hit.imdbid) + '?apikey=' + encodeURIComponent(key);
          httpGetText(byImdb, function (t2) {
            try {
              var d2 = JSON.parse(t2);
              if (d2 && d2.ratings) {
                state.mdblistCache[idKey] = d2;
                renderMdblistRatings(d2, idKey);
              }
            } catch (e2) {}
          }, function () {});
        }
      } catch (e) {}
    }, function () {});
  }

  function applyTmdbToDom(item, idKey) {
    if (state.activeView !== 'detail' || !state.detailCtx || state.detailCtx.id !== idKey) return;
    var descEl = document.querySelector('#detailBody .detail-desc');
    var metaEl = document.querySelector('#detailBody .detail-meta');
    var postEl = document.querySelector('#detailBody .detail-poster');
    if (state.prefs.tmdbSynopsis !== false && descEl && item.overview) descEl.textContent = item.overview;
    if (state.prefs.tmdbPoster !== false && postEl && item.poster_path) postEl.src = 'https://image.tmdb.org/t/p/w500' + item.poster_path;
    if (state.prefs.tmdbExtras !== false && metaEl && item.vote_average && metaEl.textContent.indexOf('TMDB') < 0) {
      var yr = (item.release_date || item.first_air_date || '').slice(0, 4);
      metaEl.textContent += (yr ? ' · ' + yr : '') + ' · TMDB ★ ' + Number(item.vote_average).toFixed(1);
    }
  }

  function maybeEnrichWithTmdb(kind, title, idKey, imdbId) {
    var cleanTitle = String(title || '').replace(/\([^)]*\)/g, '').replace(/\s+\d{4}$/, '').trim();
    if (!cleanTitle) return;

    if (state.tmdbCache[idKey]) {
      var cached = state.tmdbCache[idKey];
      if (state.prefs.useTmdb) applyTmdbToDom(cached, idKey);
      maybeFetchMdblistRatings(kind, title, idKey, cached.id, imdbId);
      return;
    }

    if (!state.prefs.useTmdb || !state.prefs.tmdbApiKey) {
      maybeFetchMdblistRatings(kind, title, idKey, null, imdbId);
      return;
    }

    var endpoint = kind === 'series' ? 'tv' : 'movie';
    var lang = state.prefs.tmdbLang || 'pt-BR';
    var url = 'https://api.themoviedb.org/3/search/' + endpoint +
      '?api_key=' + encodeURIComponent(state.prefs.tmdbApiKey) +
      '&language=' + encodeURIComponent(lang) +
      '&query=' + encodeURIComponent(cleanTitle);
    httpGetText(url, function (txt) {
      try {
        var res = JSON.parse(txt);
        if (res && res.results && res.results[0]) {
          var item = res.results[0];
          state.tmdbCache[idKey] = item;
          applyTmdbToDom(item, idKey);
          maybeFetchMdblistRatings(kind, title, idKey, item.id, imdbId);
        } else {
          maybeFetchMdblistRatings(kind, title, idKey, null, imdbId);
        }
      } catch (e) {
        maybeFetchMdblistRatings(kind, title, idKey, null, imdbId);
      }
    }, function () {
      maybeFetchMdblistRatings(kind, title, idKey, null, imdbId);
    });
  }

  function init() {
    registerSamsungKeys();
    applyThemeAndPrefs();
    initPlayerCallbacks();
    bindEvents();
    updateClockUI();
    updateSyncBadges();
    setInterval(updateClockUI, 15000);
    syncAllData(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
