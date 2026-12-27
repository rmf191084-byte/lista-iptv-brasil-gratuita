/* RMF PLAY v3.0 | Samsung Smart TV Tizen Application (100% ES5 / Tizen 2.4+ Safe) */
(function () {
  'use strict';

  var DEFAULT_NAME = 'RMF PLAY';
  var DEFAULT_M3U = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/lista.m3u';
  var DEFAULT_CAT = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/catalog/catalog.json';
  var DEFAULT_EPG = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/epg.xml.gz';
  var FALLBACK_POSTER = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png';
  var PAGE_SIZE = 30;

  var THEMES = [
    { id: 'midnight', name: 'Midnight', desc: 'Cinematic dark · default', bg: '#0b1020', blk: 'rgba(255,255,255,0.09)', d1: '#4b82ff', d2: '#ec4899' },
    { id: 'obsidian', name: 'Obsidian', desc: 'True black · OLED-friendly', bg: '#000000', blk: 'rgba(255,255,255,0.09)', d1: '#4b82ff', d2: '#ec4899' },
    { id: 'daylight', name: 'Daylight', desc: 'Standard light mode', bg: '#f8fafc', blk: 'rgba(148,163,184,0.22)', d1: '#4b82ff', d2: '#ec4899' },
    { id: 'premium-dark', name: 'Premium Dark', desc: 'Futuristic · indigo · cyan', bg: '#0b0e17', blk: 'rgba(139,92,246,0.16)', d1: '#8b5cf6', d2: '#ec4899' },
    { id: 'cinema-red', name: 'Cinema Red', desc: 'Cinematic red · streaming mood', bg: '#141212', blk: 'rgba(255,255,255,0.08)', d1: '#dc2626', d2: '#ffffff' },
    { id: 'crystal-glass', name: 'Crystal Glass', desc: 'Glass · clean · elegant', bg: '#f8fafc', blk: 'rgba(148,163,184,0.20)', d1: '#0ea5e9', d2: '#22c55e' },
    { id: 'cyber-neon', name: 'Cyber Neon', desc: 'Energetic neon · gamer-style', bg: '#0b1120', blk: 'rgba(255,255,255,0.09)', d1: '#14f1b2', d2: '#ec4899' },
    { id: 'luxury-gold', name: 'Luxury Gold', desc: 'Gold accents · premium feel', bg: '#14120e', blk: 'rgba(255,255,255,0.09)', d1: '#eab308', d2: '#991b1b' },
    { id: 'calm-minimal', name: 'Calm Minimal', desc: 'Soft light · easy on the eyes', bg: '#f8fafc', blk: 'rgba(148,163,184,0.18)', d1: '#2563eb', d2: '#f59e0b' }
  ];

  var LANGUAGES = [
    { id: 'auto', flag: '🌐', native: 'Auto', sub: 'Automatic' },
    { id: 'en', flag: '🇬🇧', native: 'English', sub: 'English' },
    { id: 'ar', flag: '🇸🇦', native: 'العربية', sub: 'Arabic' },
    { id: 'fr', flag: '🇫🇷', native: 'Français', sub: 'French' },
    { id: 'de', flag: '🇩🇪', native: 'Deutsch', sub: 'German' },
    { id: 'nl', flag: '🇳🇱', native: 'Nederlands', sub: 'Dutch' },
    { id: 'hi', flag: '🇮🇳', native: 'हिन्दी', sub: 'Hindi' },
    { id: 'id', flag: '🇮🇩', native: 'Bahasa Indonesia', sub: 'Indonesian' },
    { id: 'es', flag: '🇪🇸', native: 'Español', sub: 'Spanish' },
    { id: 'pt', flag: '🇧🇷', native: 'Português', sub: 'Portuguese' },
    { id: 'it', flag: '🇮🇹', native: 'Italiano', sub: 'Italian' },
    { id: 'tr', flag: '🇹🇷', native: 'Türkçe', sub: 'Turkish' },
    { id: 'ru', flag: '🇷🇺', native: 'Русский', sub: 'Russian' }
  ];

  var QUALITIES = ['Auto', '4K UHD', '1080p HD', '720p', 'SD'];
  var REGIONS = ['Mundo', 'Brasil / Pará', 'Rádios'];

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

  function heartSvg(filled) {
    if (filled) {
      return '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  }

  var state = {
    urls: {
      name: lsGet('rmfplay_name', DEFAULT_NAME),
      m3u: lsGet('rmfplay_m3u', DEFAULT_M3U),
      cat: lsGet('rmfplay_cat', DEFAULT_CAT),
      epg: lsGet('rmfplay_epg', DEFAULT_EPG)
    },
    prefs: lsJson('rmfplay_prefs', {
      theme: 'midnight',
      lang: 'auto',
      hoverPreview: true,
      quality: 'Auto',
      bufferSec: 6,
      hwDecode: true,
      pinEnabled: false,
      pinCode: '',
      largeText: false,
      highContrast: false
    }),
    srcMode: 'm3u',
    liveChannels: [],
    movies: [],
    series: [],
    epgMap: {},
    favorites: lsJson('rmfplay_favs', {}),
    progress: lsJson('rmfplay_prog', {}),
    activeView: 'home',
    prevView: 'home',
    heroIdx: 0,
    liveGroup: 'ALL',
    liveRegion: 'Mundo',
    liveQuery: '',
    livePage: 1,
    movieGenre: '',
    movieQuery: '',
    seriesQuery: '',
    detailCtx: null,
    playerOpen: false,
    hudVisible: false,
    hudTimer: null,
    currentPlay: null,
    playQueue: [],
    playIndex: -1,
    focusedEl: null,
    lastBeforePlayer: null,
    addModalOpen: false,
    exitModalOpen: false,
    pinModalOpen: false,
    pinUnlocked: false,
    toastTimer: null
  };

  function savePrefs() { lsSet('rmfplay_prefs', JSON.stringify(state.prefs)); }
  function saveFavs() { lsSet('rmfplay_favs', JSON.stringify(state.favorites)); }
  function saveProgress() { lsSet('rmfplay_prog', JSON.stringify(state.progress)); }

  function applyThemeAndA11y() {
    var cls = 'theme-' + (state.prefs.theme || 'midnight');
    if (state.prefs.largeText) cls += ' large-text';
    if (state.prefs.highContrast) cls += ' high-contrast';
    document.body.className = cls;
    window.TVPlayer.setOptions({
      bufferSec: state.prefs.bufferSec || 6,
      hwDecode: state.prefs.hwDecode !== false
    });
  }

  function showToast(msg) {
    var el = $('tvToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast visible';
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.className = 'toast'; }, 3000);
  }

  function fmtClock() {
    var d = new Date();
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

  function httpGetText(url, onOk, onErr) {
    try {
      var xhr = new XMLHttpRequest();
      var sep = url.indexOf('?') >= 0 ? '&' : '?';
      xhr.open('GET', url + sep + 't=' + Date.now(), true);
      xhr.timeout = 22000;
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300 && xhr.responseText) onOk(xhr.responseText);
        else if (onErr) onErr('HTTP ' + xhr.status);
      };
      xhr.onerror = function () { if (onErr) onErr('Erro de rede'); };
      xhr.ontimeout = function () { if (onErr) onErr('Tempo esgotado'); };
      xhr.send();
    } catch (e) { if (onErr) onErr(e.message || 'Erro XHR'); }
  }

  // =========================================================
  // M3U & CATALOG PARSER (ES5)
  // =========================================================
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
              synopsis: 'Filme sob demanda disponível no catálogo RMF PLAY.',
              year: '',
              genre: grp.replace(/^FILMES(?:\s+VOD)?\s*-\s*/i, '').trim() || 'Clássicos',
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
                description: 'Série sob demanda organizada por temporadas e episódios.',
                year: '',
                genre: grp.replace(/^SERIES(?:\s+VOD)?\s*-\s*/i, '').trim() || 'Clássicos',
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
            sea.episodes.push({ number: eNum, title: 'Episódio ' + ('0' + eNum).slice(-2), url: url });
          } else {
            live.push({ id: 'ch-' + idx++, name: name, url: url, logo: logo, group: grp, tvgId: tid, isRadio: isRadio });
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

  function loadEPGOptional() {
    if (!state.urls.epg || typeof window.DecompressionStream === 'undefined' || typeof window.fetch !== 'function') return;
    try {
      fetch(state.urls.epg + (state.urls.epg.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now())
        .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
        .then(function (buf) {
          if (!buf) return null;
          var ds = new DecompressionStream('gzip');
          return new Response(new Blob([buf]).stream().pipeThrough(ds)).text();
        })
        .then(function (xmlText) {
          if (!xmlText) return;
          var doc = new DOMParser().parseFromString(xmlText, 'application/xml');
          var progs = doc.querySelectorAll('programme');
          var now = Date.now(), map = {};
          for (var i = 0; i < progs.length; i++) {
            var p = progs[i], cid = p.getAttribute('channel');
            var s = parseXmlDate(p.getAttribute('start')), e = parseXmlDate(p.getAttribute('stop'));
            if (!cid || !s || !e || e < now - 1800000 || s > now + 43200000) continue;
            var tEl = p.querySelector('title');
            if (!map[cid]) map[cid] = [];
            map[cid].push({ start: s, stop: e, title: tEl && tEl.textContent ? tEl.textContent.trim() : '' });
          }
          state.epgMap = map;
          if (state.activeView === 'live') renderLiveList();
        })
        .catch(function () {});
    } catch (e) {}
  }

  function getNowProgram(tvgId) {
    if (!tvgId || !state.epgMap[tvgId]) return '';
    var list = state.epgMap[tvgId], now = Date.now();
    for (var i = 0; i < list.length; i++) {
      if (list[i].start <= now && list[i].stop > now) return list[i].title;
    }
    return '';
  }

  function syncPlaylistLabels() {
    var nm = state.urls.name || DEFAULT_NAME;
    var ids = ['homePlaylistName', 'livePlaylistName', 'moviesPlaylistName', 'seriesPlaylistName', 'favsPlaylistName'];
    for (var i = 0; i < ids.length; i++) {
      if ($(ids[i])) $(ids[i]).textContent = nm;
    }
  }

  function syncAllData() {
    syncPlaylistLabels();
    if (!state.urls.m3u) {
      $('bootLoader').className = 'boot-loader hidden';
      state.liveChannels = [];
      state.movies = [];
      state.series = [];
      switchView('home', true);
      return;
    }

    $('bootLoader').className = 'boot-loader';
    $('bootSub').textContent = 'Sincronizando ' + (state.urls.name || DEFAULT_NAME) + '...';

    var m3uDone = false, catDone = !state.urls.cat, m3uParsed = null, catObj = null;

    function finishBoot() {
      if (!m3uDone || !catDone) return;
      if (m3uParsed) state.liveChannels = m3uParsed.live;
      if (catObj && Array.isArray(catObj.movies) && catObj.movies.length > 0) {
        state.movies = catObj.movies.filter(function (m) { return m.active !== false; });
      } else if (m3uParsed) { state.movies = m3uParsed.vodMovies; }

      if (catObj && Array.isArray(catObj.series) && catObj.series.length > 0) {
        state.series = catObj.series.filter(function (s) { return s.active !== false; });
      } else if (m3uParsed) { state.series = m3uParsed.vodSeries; }

      $('bootLoader').className = 'boot-loader hidden';
      switchView(state.activeView || 'home', true);
      loadEPGOptional();
    }

    httpGetText(state.urls.m3u, function (txt) {
      m3uParsed = parseM3U(txt);
      m3uDone = true;
      finishBoot();
    }, function (err) {
      m3uDone = true;
      showToast('Erro ao baixar lista: ' + err);
      finishBoot();
    });

    if (state.urls.cat) {
      httpGetText(state.urls.cat, function (txt) {
        try { catObj = JSON.parse(txt); } catch (e) { catObj = null; }
        catDone = true;
        finishBoot();
      }, function () { catDone = true; finishBoot(); });
    }
  }

  // =========================================================
  // RENDERERS (EXACT PRINT-A-PRINT MATCH TO IMG_2856..2866)
  // =========================================================
  function posterCardHtml(item, kind) {
    var title = kind === 'movie' ? item.title : item.name;
    var sub = kind === 'movie'
      ? (item.group || ('FILMES VOD - ' + (item.genre || 'CLASSICOS')))
      : (item.group || ('SERIES VOD - ' + (item.genre || 'CLASSICOS')));
    return (
      '<button class="poster-card focusable" data-zone="content" data-detail-kind="' + kind + '" data-detail-id="' + esc(item.id) + '">' +
        '<div class="poster-img-box">' +
          '<img src="' + esc(item.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
        '</div>' +
        '<div class="poster-title">' + esc(title) + '</div>' +
        '<div class="poster-sub">' + esc(sub) + '</div>' +
      '</button>'
    );
  }

  function getGroupCounts(list) {
    var order = [], counts = {};
    for (var i = 0; i < list.length; i++) {
      var g = list[i].group || 'OUTROS';
      if (!counts[g]) { counts[g] = 0; order.push(g); }
      counts[g]++;
    }
    return { order: order, counts: counts };
  }

  function renderHome() {
    var hasData = state.liveChannels.length > 0 || state.movies.length > 0 || state.series.length > 0;
    if (!hasData) {
      $('homeEmptySlot').style.display = 'block';
      $('homeContentSlot').style.display = 'none';
      $('homeEmptySlot').innerHTML =
        '<div class="onboarding-card">' +
          '<div class="app-blue-badge">' +
            '<svg viewBox="0 0 24 24" width="44" height="44" fill="none"><rect x="2" y="4" width="20" height="14" rx="3" fill="#fff"/><polygon points="10,8 16,11 10,14" fill="#4b82ff"/><line x1="8" y1="21" x2="16" y2="21" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>' +
          '</div>' +
          '<div class="onboarding-title">Adicione sua lista IPTV</div>' +
          '<div class="onboarding-desc">Conecte sua URL M3U ou conta Xtream Codes para começar. Canais, filmes e séries serão carregados automaticamente.</div>' +
          '<div class="onboarding-actions">' +
            '<button class="btn-pill-blue focusable" data-zone="content" id="btnEmptyAddList">⊕ Adicionar lista</button>' +
            '<button class="glass-btn focusable" data-zone="content" id="btnEmptyDemo">✦ Carregar lista RMF PLAY</button>' +
          '</div>' +
        '</div>';
      return;
    }

    $('homeEmptySlot').style.display = 'none';
    $('homeContentSlot').style.display = 'block';

    // Hero Featured Carousel (IMG_2863)
    var featuredList = state.movies.slice(0, 5);
    if (!featuredList.length && state.liveChannels.length) {
      featuredList = [{ id: state.liveChannels[0].id, title: state.liveChannels[0].name, genre: state.liveChannels[0].group, poster: state.liveChannels[0].logo, _isLive: true }];
    }
    if (featuredList.length) {
      var hi = state.heroIdx % featuredList.length;
      var hero = featuredList[hi];
      var dotsHtml = '';
      for (var d = 0; d < featuredList.length; d++) {
        dotsHtml += '<button class="hero-dot focusable' + (d === hi ? ' active' : '') + '" data-zone="content" data-hero-dot="' + d + '" aria-label="Destaque ' + (d + 1) + '"></button>';
      }
      var playAttr = hero._isLive ? ('data-play-live="' + esc(hero.id) + '"') : ('data-play-movie="' + esc(hero.id) + '"');
      var infoAttr = hero._isLive ? ('data-jump-view="live"') : ('data-detail-kind="movie" data-detail-id="' + esc(hero.id) + '"');
      $('heroSlot').innerHTML =
        '<div class="hero-banner">' +
          '<img class="hero-bg-art" src="' + esc(hero.poster || FALLBACK_POSTER) + '" alt="" onerror="this.style.display=\'none\'" />' +
          '<div class="hero-vignette"></div>' +
          '<div class="hero-inner">' +
            '<div class="hero-tag-row">' +
              '<span class="featured-pill">FEATURED MOVIE</span>' +
              '<span class="hero-cat-lbl">' + esc(hero.group || hero.genre || '06 FILMES') + '</span>' +
            '</div>' +
            '<div class="hero-title">' + esc(hero.title) + '</div>' +
            '<div class="hero-bottom-bar">' +
              '<div class="hero-btns">' +
                '<button class="btn-hero-white focusable" data-zone="content" ' + playAttr + '>▶ Reproduzir</button>' +
                '<button class="btn-hero-glass focusable" data-zone="content" ' + infoAttr + '>ⓘ Info</button>' +
              '</div>' +
              '<div class="hero-dots">' + dotsHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
    } else { $('heroSlot').innerHTML = ''; }

    // 1. Ao vivo agora (IMG_2863 & IMG_2864)
    var tvOnly = state.liveChannels.filter(function (c) { return !c.isRadio; });
    if (tvOnly.length) {
      var lHtml =
        '<div class="row-section">' +
          '<div class="row-head">' +
            '<div><div class="row-title">Ao vivo agora</div><div class="row-sub">Canais em tempo real</div></div>' +
            '<button class="see-all-btn focusable" data-zone="content" data-jump-view="live">Ver tudo ›</button>' +
          '</div><div class="h-row">';
      for (var li = 0; li < Math.min(10, tvOnly.length); li++) {
        var ch = tvOnly[li];
        lHtml +=
          '<button class="live-tile focusable" data-zone="content" data-play-live="' + esc(ch.id) + '">' +
            '<div class="live-tile-art">' +
              '<img src="' + esc(ch.logo || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
              '<span class="live-pill-badge"><span class="live-dot-circle"></span> AO VIVO</span>' +
            '</div>' +
            '<div class="live-tile-name">' + esc(ch.name) + '</div>' +
            '<div class="live-tile-sub">Live</div>' +
          '</button>';
      }
      lHtml += '</div></div>';
      $('homeLiveNow').innerHTML = lHtml;
    } else { $('homeLiveNow').innerHTML = ''; }

    // Continuar assistindo (se houver progresso)
    var progKeys = Object.keys(state.progress), cw = [];
    for (var pi = 0; pi < progKeys.length; pi++) {
      var pr = state.progress[progKeys[pi]];
      if (pr && pr.time > 10 && (!pr.duration || pr.time < pr.duration * 0.95)) cw.push(pr);
    }
    cw.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    if (cw.length) {
      var cwHtml = '<div class="row-section"><div class="row-head"><div><div class="row-title">Continuar assistindo</div><div class="row-sub">Retome de onde parou</div></div></div><div class="h-row">';
      for (var ci = 0; ci < Math.min(8, cw.length); ci++) {
        cwHtml +=
          '<button class="poster-card focusable" data-zone="content" data-resume-url="' + esc(cw[ci].url) + '">' +
            '<div class="poster-img-box"><img src="' + esc(cw[ci].poster || FALLBACK_POSTER) + '" alt="" /></div>' +
            '<div class="poster-title">' + esc(cw[ci].title) + '</div>' +
            '<div class="poster-sub">Retomar · ' + fmtSeconds(cw[ci].time) + '</div>' +
          '</button>';
      }
      cwHtml += '</div></div>';
      $('homeContinue').innerHTML = cwHtml;
    } else { $('homeContinue').innerHTML = ''; }

    // 2. Em alta esta noite (IMG_2864)
    if (state.movies.length) {
      var trHtml =
        '<div class="row-section">' +
          '<div class="row-head">' +
            '<div><div class="row-title">Em alta esta noite</div><div class="row-sub">Mais bem avaliados</div></div>' +
            '<button class="see-all-btn focusable" data-zone="content" data-jump-view="movies">Ver tudo ›</button>' +
          '</div><div class="h-row">';
      for (var ti = 0; ti < Math.min(10, state.movies.length); ti++) trHtml += posterCardHtml(state.movies[ti], 'movie');
      trHtml += '</div></div>';
      $('homeTrending').innerHTML = trHtml;
    } else { $('homeTrending').innerHTML = ''; }

    // 3. Categorias (IMG_2864 & IMG_2865 — royal-blue cards with tag watermark)
    var meta = getGroupCounts(state.liveChannels);
    if (meta.order.length) {
      var catHtml =
        '<div class="row-section">' +
          '<div class="row-head">' +
            '<div><div class="row-title">Categorias</div><div class="row-sub">Descobrir por gênero</div></div>' +
            '<button class="see-all-btn focusable" data-zone="content" data-jump-view="live">Ver tudo ›</button>' +
          '</div><div class="h-row">';
      var tagSvg = '<svg class="cat-tile-watermark" viewBox="0 0 24 24" width="68" height="68" fill="#fff"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>';
      for (var gi = 0; gi < Math.min(10, meta.order.length); gi++) {
        var g = meta.order[gi];
        catHtml +=
          '<button class="cat-tile focusable" data-zone="content" data-jump-live-grp="' + esc(g) + '">' +
            tagSvg +
            '<span class="cat-tile-name">' + esc(g) + '</span>' +
          '</button>';
      }
      catHtml += '</div></div>';
      $('homeCategories').innerHTML = catHtml;
    } else { $('homeCategories').innerHTML = ''; }

    // 4. Adicionados recentemente (IMG_2865)
    if (state.movies.length > 4) {
      var recHtml =
        '<div class="row-section">' +
          '<div class="row-head">' +
            '<div><div class="row-title">Adicionados recentemente</div><div class="row-sub">Novo na sua biblioteca</div></div>' +
            '<button class="see-all-btn focusable" data-zone="content" data-jump-view="movies">Ver tudo ›</button>' +
          '</div><div class="h-row">';
      var recList = state.movies.slice(-10).reverse();
      for (var ri = 0; ri < recList.length; ri++) recHtml += posterCardHtml(recList[ri], 'movie');
      recHtml += '</div></div>';
      $('homeRecent').innerHTML = recHtml;
    } else { $('homeRecent').innerHTML = ''; }

    // 5. Séries para maratonar (IMG_2865)
    if (state.series.length) {
      var sHtml =
        '<div class="row-section">' +
          '<div class="row-head">' +
            '<div><div class="row-title">Séries para maratonar</div><div class="row-sub">Programas aclamados</div></div>' +
            '<button class="see-all-btn focusable" data-zone="content" data-jump-view="series">Ver tudo ›</button>' +
          '</div><div class="h-row">';
      for (var si = 0; si < Math.min(12, state.series.length); si++) sHtml += posterCardHtml(state.series[si], 'series');
      sHtml += '</div></div>';
      $('homeSeriesRow').innerHTML = sHtml;
    } else { $('homeSeriesRow').innerHTML = ''; }
  }

  // TV AO VIVO (IMG_2866)
  function getLiveFiltered() {
    var q = (state.liveQuery || '').trim().toLowerCase();
    return state.liveChannels.filter(function (c) {
      if (state.liveRegion === 'Brasil / Pará') {
        var gu = (c.group || '').toUpperCase();
        if (gu.indexOf('PARA') < 0 && gu.indexOf('PORTUGUES') < 0 && gu.indexOf('BRASIL') < 0 && gu.indexOf('RADIO') < 0) return false;
      } else if (state.liveRegion === 'Rádios') {
        if (!c.isRadio) return false;
      }
      if (state.liveGroup !== 'ALL' && c.group !== state.liveGroup) return false;
      if (q && (c.name || '').toLowerCase().indexOf(q) < 0 && (c.group || '').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }

  function renderLiveView() {
    $('regionFilterLbl').textContent = state.liveRegion;
    $('liveSearchInput').value = state.liveQuery;
    var meta = getGroupCounts(state.liveChannels);
    var html = '';
    for (var i = 0; i < meta.order.length; i++) {
      var g = meta.order[i];
      html += '<button class="chip-btn focusable ' + (state.liveGroup === g ? 'active' : '') + '" data-zone="content" data-live-grp="' + esc(g) + '">' + esc(g) + '</button>';
    }
    $('liveCatChips').innerHTML = html;
    $('btnLiveAllChip').className = 'filter-pill-btn chip-all-pin focusable' + (state.liveGroup === 'ALL' ? ' active' : '');
    renderLiveList();
  }

  function renderLiveList() {
    var list = getLiveFiltered();
    $('liveTotalTop').textContent = fmtNum(list.length) + ' canais';
    var totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.livePage > totalPages) state.livePage = totalPages;
    var start = (state.livePage - 1) * PAGE_SIZE;
    var slice = list.slice(start, start + PAGE_SIZE);
    $('livePageInfo').textContent = state.livePage + ' / ' + totalPages;
    $('livePagerBar').style.display = totalPages > 1 ? 'flex' : 'none';

    if (!slice.length) {
      $('liveList').innerHTML = '<div class="empty-msg">Nenhum canal encontrado.</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < slice.length; i++) {
      var ch = slice[i];
      var num = ('00' + (start + i + 1)).slice(-3);
      var epg = getNowProgram(ch.tvgId);
      var fKey = 'ch:' + ch.url;
      var isFav = !!state.favorites[fKey];
      html +=
        '<div class="ch-row">' +
          '<button class="ch-logo-box focusable" style="padding:6px;border:2px solid transparent;" data-zone="content" data-play-live="' + esc(ch.id) + '" data-fav-key="' + esc(fKey) + '">' +
            '<img src="' + esc(ch.logo || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '</button>' +
          '<button class="ch-row-body focusable" style="background:transparent;border:2px solid transparent;border-radius:12px;padding:6px 10px;text-align:left;color:inherit;cursor:pointer;" data-zone="content" data-play-live="' + esc(ch.id) + '" data-fav-key="' + esc(fKey) + '">' +
            '<div class="ch-row-top">' +
              '<span class="ch-num">' + num + '</span>' +
              '<span class="ch-name">' + esc(ch.name) + '</span>' +
              '<span class="ch-live-tag"><span class="live-dot-circle"></span> ' + (ch.isRadio ? 'RÁDIO' : 'AO VIVO') + '</span>' +
            '</div>' +
            '<div class="ch-row-epg">' + esc(epg || 'Agora ao vivo') + '</div>' +
          '</button>' +
          '<button class="ch-heart-btn focusable' + (isFav ? ' fav' : '') + '" data-zone="content" data-toggle-ch-fav="' + esc(ch.id) + '" aria-label="Favoritar">' + heartSvg(isFav) + '</button>' +
        '</div>';
    }
    $('liveList').innerHTML = html;
  }

  function renderMoviesView() {
    $('movieSearchInput').value = state.movieQuery;
    var genresMap = {}, genres = [''];
    for (var i = 0; i < state.movies.length; i++) {
      var g = state.movies[i].genre || 'Clássicos';
      if (!genresMap[g]) { genresMap[g] = true; genres.push(g); }
    }
    var gHtml = '';
    for (var k = 0; k < genres.length; k++) {
      var val = genres[k];
      gHtml += '<button class="chip-btn focusable ' + (state.movieGenre === val ? 'active' : '') + '" data-zone="content" data-mgenre="' + esc(val) + '">' + esc(val || 'Tudo') + '</button>';
    }
    $('movieGenreBar').innerHTML = gHtml;

    var q = (state.movieQuery || '').trim().toLowerCase();
    var list = state.movies.filter(function (m) {
      if (state.movieGenre && (m.genre || 'Clássicos') !== state.movieGenre) return false;
      if (q && (m.title || '').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    $('moviesTotalTop').textContent = fmtNum(list.length) + ' filmes';
    if (!list.length) { $('moviesGrid').innerHTML = '<div class="empty-msg">Nenhum filme encontrado.</div>'; return; }
    var html = '';
    for (var j = 0; j < list.length; j++) html += posterCardHtml(list[j], 'movie');
    $('moviesGrid').innerHTML = html;
  }

  function renderSeriesView() {
    $('seriesSearchInput').value = state.seriesQuery;
    var q = (state.seriesQuery || '').trim().toLowerCase();
    var list = state.series.filter(function (s) {
      return !q || (s.name || '').toLowerCase().indexOf(q) < 0 ? (!q) : true;
    });
    $('seriesTotalTop').textContent = fmtNum(list.length) + ' séries';
    if (!list.length) { $('seriesGrid').innerHTML = '<div class="empty-msg">Nenhuma série encontrada.</div>'; return; }
    var html = '';
    for (var i = 0; i < list.length; i++) html += posterCardHtml(list[i], 'series');
    $('seriesGrid').innerHTML = html;
  }

  function renderFavoritesView() {
    var keys = Object.keys(state.favorites);
    $('favsSummary').textContent = keys.length + ' favoritos';
    if (!keys.length) {
      $('favsList').innerHTML = '<div class="empty-msg">Nenhum favorito salvo ainda. Toque no coração ♡ em qualquer canal, filme ou série.</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < keys.length; i++) {
      var fv = state.favorites[keys[i]];
      if (!fv) continue;
      html +=
        '<div class="ch-row">' +
          '<div class="ch-logo-box"><img src="' + esc(fv.logo || fv.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" /></div>' +
          '<button class="ch-row-body focusable" style="background:transparent;border:2px solid transparent;border-radius:12px;padding:6px 10px;text-align:left;color:inherit;cursor:pointer;" data-zone="content" data-fav-play="' + esc(keys[i]) + '">' +
            '<div class="ch-row-top"><span class="ch-name">' + esc(fv.title) + '</span></div>' +
            '<div class="ch-row-epg">' + esc(fv.group || 'Favorito') + '</div>' +
          '</button>' +
          '<button class="ch-heart-btn fav focusable" data-zone="content" data-remove-fav="' + esc(keys[i]) + '">' + heartSvg(true) + '</button>' +
        '</div>';
    }
    $('favsList').innerHTML = html;
  }

  function openDetail(kind, id, seasonNum) {
    state.prevView = state.activeView === 'detail' ? state.prevView : state.activeView;
    state.detailCtx = { kind: kind, id: id, seasonNum: seasonNum || 1 };
    switchView('detail', true);
  }

  function renderDetail() {
    var ctx = state.detailCtx;
    if (!ctx) return;
    if (ctx.kind === 'movie') {
      var m = null;
      for (var i = 0; i < state.movies.length; i++) if (state.movies[i].id === ctx.id) { m = state.movies[i]; break; }
      if (!m) { switchView('movies', true); return; }
      var isFav = !!state.favorites['movie:' + m.id];
      var prog = state.progress[m.url];
      var btnTxt = prog && prog.time > 10 ? ('▶ Continuar (' + fmtSeconds(prog.time) + ')') : '▶ Reproduzir';
      $('detailBody').innerHTML =
        '<div class="detail-hero">' +
          '<img class="detail-poster" src="' + esc(m.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="detail-meta">' +
            '<div class="detail-title">' + esc(m.title) + '</div>' +
            '<div class="badge-row"><span class="badge badge-accent">' + esc(m.genre || 'Filmes VOD') + '</span><span class="badge">' + esc(m.year || 'HD') + '</span><span class="badge">' + esc(m.rating || 'L') + '</span></div>' +
            '<div class="detail-desc">' + esc(m.synopsis || 'Disponível no RMF PLAY.') + '</div>' +
            '<div class="detail-actions">' +
              '<button class="btn-hero-white focusable" data-zone="content" data-play-movie="' + esc(m.id) + '">' + btnTxt + '</button>' +
              '<button class="glass-btn focusable" data-zone="content" data-toggle-fav-movie="' + esc(m.id) + '">' + (isFav ? '♥ Nos Favoritos' : '♡ Favoritar') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      return;
    }

    var s = null;
    for (var j = 0; j < state.series.length; j++) if (state.series[j].id === ctx.id) { s = state.series[j]; break; }
    if (!s) { switchView('series', true); return; }
    var seasons = s.seasons || [], curSea = seasons[0];
    for (var k = 0; k < seasons.length; k++) if (seasons[k].number === ctx.seasonNum) { curSea = seasons[k]; break; }
    var sFav = !!state.favorites['series:' + s.id];
    var html =
      '<div class="detail-hero">' +
        '<img class="detail-poster" src="' + esc(s.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
        '<div class="detail-meta">' +
          '<div class="detail-title">' + esc(s.name) + '</div>' +
          '<div class="badge-row"><span class="badge badge-accent">' + esc(s.genre || 'Séries VOD') + '</span><span class="badge">' + seasons.length + ' temporada(s)</span></div>' +
          '<div class="detail-desc">' + esc(s.description || 'Série disponível no RMF PLAY.') + '</div>' +
          '<div class="detail-actions"><button class="glass-btn focusable" data-zone="content" data-toggle-fav-series="' + esc(s.id) + '">' + (sFav ? '♥ Nos Favoritos' : '♡ Favoritar') + '</button></div>' +
        '</div>' +
      '</div>';
    if (seasons.length > 1) {
      html += '<div class="chip-strip standalone-chips">';
      for (var t = 0; t < seasons.length; t++) {
        html += '<button class="chip-btn focusable ' + (seasons[t].number === curSea.number ? 'active' : '') + '" data-zone="content" data-season-switch="' + seasons[t].number + '">' + esc(seasons[t].title || ('Temporada ' + seasons[t].number)) + '</button>';
      }
      html += '</div>';
    }
    html += '<div class="row-title" style="margin-bottom:14px;">' + esc(curSea ? curSea.title : 'Episódios') + '</div><div class="ep-grid">';
    var eps = (curSea && curSea.episodes) ? curSea.episodes : [];
    for (var e = 0; e < eps.length; e++) {
      var ep = eps[e], epCode = 'S' + ('0' + curSea.number).slice(-2) + 'E' + ('0' + ep.number).slice(-2);
      html +=
        '<button class="ep-card focusable" data-zone="content" data-play-ep="' + esc(s.id) + '|' + curSea.number + '|' + ep.number + '">' +
          '<div class="ep-num">' + epCode + '</div><div class="ep-title">' + esc(ep.title || ('Episódio ' + ep.number)) + '</div>' +
        '</button>';
    }
    html += '</div>';
    $('detailBody').innerHTML = html;
  }

  // AJUSTES (PRINTS 3-7)
  function renderSettings() {
    var totalAll = state.liveChannels.length + state.movies.length + state.series.length;
    $('settingsPlaylistStatus').textContent = state.urls.m3u
      ? ((state.urls.name || DEFAULT_NAME) + ' — ' + fmtNum(totalAll) + ' itens sincronizados')
      : 'Sem listas — adicione sua URL M3U ou Xtream Codes.';

    // 9 Theme cards (exact 2 top-right dots + 2 bottom-left mini-blocks)
    var tHtml = '';
    for (var i = 0; i < THEMES.length; i++) {
      var t = THEMES[i];
      var act = (state.prefs.theme || 'midnight') === t.id;
      tHtml +=
        '<button class="theme-card focusable' + (act ? ' active' : '') + '" data-zone="content" data-set-theme="' + t.id + '">' +
          '<div class="theme-screen-preview" style="background:' + t.bg + ';">' +
            '<div class="theme-dots-top">' +
              '<span class="theme-dot" style="background:' + t.d1 + ';"></span>' +
              '<span class="theme-dot" style="background:' + t.d2 + ';"></span>' +
            '</div>' +
            '<div class="theme-blocks-bottom">' +
              '<span class="theme-blk-wide" style="background:' + t.blk + ';"></span>' +
              '<span class="theme-blk-sq" style="background:' + t.blk + ';"></span>' +
            '</div>' +
          '</div>' +
          '<div class="theme-name-row"><span>' + esc(t.name) + '</span>' + (act ? '<span class="check-badge">✓</span>' : '') + '</div>' +
          '<div class="theme-desc">' + esc(t.desc) + '</div>' +
        '</button>';
    }
    $('themeGrid').innerHTML = tHtml;

    // 13 Language cards
    var lHtml = '';
    for (var li = 0; li < LANGUAGES.length; li++) {
      var lg = LANGUAGES[li];
      var lAct = (state.prefs.lang || 'auto') === lg.id;
      lHtml +=
        '<button class="lang-card focusable' + (lAct ? ' active' : '') + '" data-zone="content" data-set-lang="' + lg.id + '">' +
          '<span class="lang-left">' +
            '<span class="lang-flag-box">' + lg.flag + '</span>' +
            '<span><div class="lang-native">' + esc(lg.native) + '</div><div class="lang-sub">' + esc(lg.sub) + '</div></span>' +
          '</span>' +
          (lAct ? '<span class="check-badge">✓</span>' : '') +
        '</button>';
    }
    $('langGrid').innerHTML = lHtml;

    // Switches & Slider
    $('togHoverPreview').className = 'ios-switch focusable' + (state.prefs.hoverPreview ? ' on' : '');
    $('btnQualityCycle').textContent = (state.prefs.quality || 'Auto') + ' ⇅';
    var buf = state.prefs.bufferSec || 6;
    var pct = Math.max(0, Math.min(100, Math.round(((buf - 2) / 13) * 100)));
    $('bufSecVal').textContent = buf + 's';
    $('bufSliderFill').style.width = pct + '%';
    $('bufSliderThumb').style.left = pct + '%';

    $('togHwDecode').className = 'ios-switch focusable' + (state.prefs.hwDecode !== false ? ' on' : '');
    $('togPinLock').className = 'ios-switch focusable' + (state.prefs.pinEnabled ? ' on' : '');
    $('togLargeText').className = 'ios-switch focusable' + (state.prefs.largeText ? ' on' : '');
    $('togHighContrast').className = 'ios-switch focusable' + (state.prefs.highContrast ? ' on' : '');
    $('settingsMeta').textContent = 'Versão 2.0 · Samsung Smart TV (' + window.TVPlayer.getEngineLabel() + ')';
  }

  // MODAL ADICIONAR LISTA (PRINT 2)
  function openAddListModal() {
    state.addModalOpen = true;
    $('cfgName').value = state.urls.name || '';
    $('cfgM3u').value = state.urls.m3u || '';
    $('cfgEpg').value = state.urls.epg || '';
    updateAddModalMode();
    $('addListModal').className = 'modal-backdrop open';
    setFocus($('tabSrcM3u'));
  }

  function closeAddListModal() {
    state.addModalOpen = false;
    $('addListModal').className = 'modal-backdrop';
    setFocus(document.querySelector('#view-' + state.activeView + ' .focusable') || $('navHome'));
  }

  function updateAddModalMode() {
    $('tabSrcM3u').className = 'seg-btn focusable' + (state.srcMode === 'm3u' ? ' active' : '');
    $('tabSrcXtream').className = 'seg-btn focusable' + (state.srcMode === 'xtream' ? ' active' : '');
    $('panelSrcM3u').style.display = state.srcMode === 'm3u' ? 'block' : 'none';
    $('panelSrcXtream').style.display = state.srcMode === 'xtream' ? 'block' : 'none';
  }

  // =========================================================
  // VIEW SWITCHER & PIN GUARD
  // =========================================================
  function switchView(view, focusContent) {
    if (view === 'settings' && state.prefs.pinEnabled && state.prefs.pinCode && !state.pinUnlocked) {
      state.pinModalOpen = true;
      $('pinPromptInput').value = '';
      $('pinModal').className = 'modal-backdrop open';
      setFocus($('pinPromptInput'));
      return;
    }

    state.activeView = view;
    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) {
      views[i].className = views[i].id === ('view-' + view) ? 'view active' : 'view';
    }
    var navs = document.querySelectorAll('.dock-item');
    for (var j = 0; j < navs.length; j++) {
      navs[j].className = 'dock-item focusable' + (navs[j].getAttribute('data-view') === view ? ' active' : '');
    }

    if (view === 'home') renderHome();
    else if (view === 'live') renderLiveView();
    else if (view === 'movies') renderMoviesView();
    else if (view === 'series') renderSeriesView();
    else if (view === 'favorites') renderFavoritesView();
    else if (view === 'settings') renderSettings();
    else if (view === 'detail') renderDetail();

    if (focusContent) {
      var target = document.querySelector('#view-' + view + ' .focusable');
      setFocus(target || document.querySelector('.dock-item.active') || $('navHome'));
    }
  }

  // =========================================================
  // FULLSCREEN PLAYER CONTROLLER
  // =========================================================
  function openPlayer(item, queue, idx) {
    state.lastBeforePlayer = state.focusedEl;
    state.currentPlay = item;
    state.playQueue = queue || [item];
    state.playIndex = typeof idx === 'number' ? idx : 0;
    state.playerOpen = true;

    $('playerOverlay').className = 'player-overlay open';
    $('hudTitle').textContent = item.title || 'RMF PLAY';
    $('hudSub').textContent = item.group || '';
    $('hudLogo').src = item.logo || item.poster || FALLBACK_POSTER;
    $('hudLiveBadge').textContent = item.isVod ? 'VOD' : (item.isRadio ? 'RÁDIO' : 'AO VIVO');
    $('hudProgressWrap').className = item.isVod ? 'hud-progress-wrap visible' : 'hud-progress-wrap';

    var epgNow = item.tvgId ? getNowProgram(item.tvgId) : '';
    $('hudEpg').textContent = epgNow ? ('Agora: ' + epgNow) : '';

    if (item.isRadio) {
      $('radioStage').className = 'radio-stage active';
      $('radioStageLogo').src = item.logo || FALLBACK_POSTER;
      $('radioStageTitle').textContent = item.title;
      $('radioStageSub').textContent = item.group || 'Rádio ao Vivo';
    } else { $('radioStage').className = 'radio-stage'; }

    updatePlayerFavButton();
    $('pPlayPauseBtn').textContent = '⏸ Pausar';
    showHud(true);

    var resumeSec = (item.isVod && state.progress[item.url] && state.progress[item.url].time > 10) ? state.progress[item.url].time : 0;
    window.TVPlayer.play(item.url, resumeSec);
  }

  function closePlayer() {
    window.TVPlayer.stop();
    state.playerOpen = false;
    state.currentPlay = null;
    $('playerOverlay').className = 'player-overlay';
    $('playerStatus').className = 'player-status';
    $('radioStage').className = 'radio-stage';
    if (state.hudTimer) clearTimeout(state.hudTimer);
    if (state.lastBeforePlayer && document.body.contains(state.lastBeforePlayer)) setFocus(state.lastBeforePlayer);
    else setFocus(document.querySelector('#view-' + state.activeView + ' .focusable') || $('navHome'));
  }

  function stepPlayer(delta) {
    if (!state.playQueue || state.playQueue.length <= 1) return;
    var nextIdx = (state.playIndex + delta + state.playQueue.length) % state.playQueue.length;
    openPlayer(state.playQueue[nextIdx], state.playQueue, nextIdx);
  }

  function showHud(focusPlayBtn) {
    state.hudVisible = true;
    $('playerHud').className = 'player-hud visible';
    if (focusPlayBtn) setFocus($('pPlayPauseBtn'));
    if (state.hudTimer) clearTimeout(state.hudTimer);
    state.hudTimer = setTimeout(function () {
      if (state.playerOpen && !(state.currentPlay && state.currentPlay.isRadio)) {
        state.hudVisible = false;
        $('playerHud').className = 'player-hud';
      }
    }, 6000);
  }

  function updatePlayerFavButton() {
    var cp = state.currentPlay;
    if (!cp) return;
    var key = cp.favKey || ('ch:' + cp.url);
    $('pFavBtn').textContent = state.favorites[key] ? '♥ Favorito' : '♡ Favoritar';
  }

  function toggleCurrentFavorite() {
    var cp = state.currentPlay;
    if (!cp) return;
    var key = cp.favKey || ('ch:' + cp.url);
    if (state.favorites[key]) { delete state.favorites[key]; showToast('Removido dos Favoritos'); }
    else {
      state.favorites[key] = { title: cp.title, url: cp.url, logo: cp.logo || cp.poster || '', group: cp.group || '', isVod: !!cp.isVod, isRadio: !!cp.isRadio };
      showToast('Adicionado aos Favoritos');
    }
    saveFavs();
    updatePlayerFavButton();
  }

  // =========================================================
  // SPATIAL NAVIGATION (SAMSUNG TV REMOTE D-PAD)
  // =========================================================
  function isVisible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function getActiveFocusables() {
    var scope;
    if (state.addModalOpen) scope = $('addListModal');
    else if (state.pinModalOpen) scope = $('pinModal');
    else if (state.exitModalOpen) scope = $('exitModal');
    else if (state.playerOpen) scope = $('playerHud');
    else {
      var list = [], viewEls = document.querySelectorAll('#view-' + state.activeView + ' .focusable'), navs = document.querySelectorAll('#bottomDock .focusable'), i;
      for (i = 0; i < viewEls.length; i++) if (isVisible(viewEls[i])) list.push(viewEls[i]);
      for (i = 0; i < navs.length; i++) if (isVisible(navs[i])) list.push(navs[i]);
      return list;
    }
    var els = scope.querySelectorAll('.focusable'), out = [];
    for (var k = 0; k < els.length; k++) if (isVisible(els[k])) out.push(els[k]);
    return out;
  }

  function setFocus(el) {
    if (!el) return;
    if (state.focusedEl && state.focusedEl.classList) state.focusedEl.classList.remove('tv-focused');
    state.focusedEl = el;
    if (el.classList) el.classList.add('tv-focused');
    try { el.focus(); } catch (e) {}
    try { if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    catch (e) { try { el.scrollIntoView(false); } catch (e2) {} }
  }

  function moveFocus(dir) {
    var list = getActiveFocusables();
    if (!list.length) return;
    var cur = state.focusedEl;
    if (!cur || list.indexOf(cur) < 0) { setFocus(list[0]); return; }
    var cr = cur.getBoundingClientRect(), cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
    var best = null, bestScore = Infinity;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el === cur) continue;
      var r = el.getBoundingClientRect(), dx = (r.left + r.width / 2) - cx, dy = (r.top + r.height / 2) - cy;
      if (dir === 'left' && dx >= -10) continue;
      if (dir === 'right' && dx <= 10) continue;
      if (dir === 'up' && dy >= -10) continue;
      if (dir === 'down' && dy <= 10) continue;
      var primary = (dir === 'left' || dir === 'right') ? Math.abs(dx) : Math.abs(dy);
      var secondary = (dir === 'left' || dir === 'right') ? Math.abs(dy) : Math.abs(dx);
      var score = primary + secondary * 2.5;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) setFocus(best);
  }

  // =========================================================
  // ACTIVATION HANDLER
  // =========================================================
  function activateElement(el) {
    if (!el) return;

    var navView = el.getAttribute('data-view');
    if (navView) { switchView(navView, false); return; }

    var jumpV = el.getAttribute('data-jump-view');
    if (jumpV) { switchView(jumpV, true); return; }

    var heroDot = el.getAttribute('data-hero-dot');
    if (heroDot !== null) { state.heroIdx = parseInt(heroDot, 10) || 0; renderHome(); return; }

    var jumpGrp = el.getAttribute('data-jump-live-grp');
    if (jumpGrp) { state.liveGroup = jumpGrp; state.livePage = 1; switchView('live', true); return; }

    var liveGrp = el.getAttribute('data-live-grp');
    if (liveGrp !== null) { state.liveGroup = liveGrp; state.livePage = 1; renderLiveView(); setFocus(document.querySelector('#liveCatChips .chip-btn.active')); return; }

    var mGenre = el.getAttribute('data-mgenre');
    if (mGenre !== null) { state.movieGenre = mGenre; renderMoviesView(); setFocus(document.querySelector('#movieGenreBar .chip-btn.active')); return; }

    var themeId = el.getAttribute('data-set-theme');
    if (themeId) { state.prefs.theme = themeId; savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus(document.querySelector('[data-set-theme="' + themeId + '"]')); showToast('Tema: ' + themeId); return; }

    var langId = el.getAttribute('data-set-lang');
    if (langId) { state.prefs.lang = langId; savePrefs(); renderSettings(); setFocus(document.querySelector('[data-set-lang="' + langId + '"]')); showToast('Idioma atualizado!'); return; }

    var legalMsg = el.getAttribute('data-legal');
    if (legalMsg) { showToast(legalMsg); return; }

    var dKind = el.getAttribute('data-detail-kind');
    if (dKind) { openDetail(dKind, el.getAttribute('data-detail-id'), 1); return; }

    var seaNum = el.getAttribute('data-season-switch');
    if (seaNum && state.detailCtx) { state.detailCtx.seasonNum = parseInt(seaNum, 10) || 1; renderDetail(); setFocus(document.querySelector('#detailBody .focusable')); return; }

    var toggleChId = el.getAttribute('data-toggle-ch-fav');
    if (toggleChId) {
      for (var c = 0; c < state.liveChannels.length; c++) {
        if (state.liveChannels[c].id === toggleChId) {
          var ch = state.liveChannels[c], fk = 'ch:' + ch.url;
          if (state.favorites[fk]) { delete state.favorites[fk]; showToast('Removido dos Favoritos'); }
          else { state.favorites[fk] = { title: ch.name, url: ch.url, logo: ch.logo, group: ch.group, isRadio: ch.isRadio }; showToast('Adicionado aos Favoritos'); }
          saveFavs(); renderLiveList(); return;
        }
      }
      return;
    }

    var remFav = el.getAttribute('data-remove-fav');
    if (remFav) { delete state.favorites[remFav]; saveFavs(); renderFavoritesView(); showToast('Removido dos Favoritos'); return; }

    var liveId = el.getAttribute('data-play-live');
    if (liveId) {
      var list = getLiveFiltered(), q = [], idx = -1;
      for (var i = 0; i < list.length; i++) {
        q.push({ title: list[i].name, url: list[i].url, logo: list[i].logo, group: list[i].group, tvgId: list[i].tvgId, isVod: false, isRadio: !!list[i].isRadio, favKey: 'ch:' + list[i].url });
        if (list[i].id === liveId) idx = i;
      }
      if (idx < 0) {
        for (var a = 0; a < state.liveChannels.length; a++) {
          if (state.liveChannels[a].id === liveId) {
            var cItem = state.liveChannels[a];
            openPlayer({ title: cItem.name, url: cItem.url, logo: cItem.logo, group: cItem.group, tvgId: cItem.tvgId, isVod: false, isRadio: !!cItem.isRadio, favKey: 'ch:' + cItem.url }, null, 0);
            return;
          }
        }
      } else if (q.length) { openPlayer(q[idx], q, idx); }
      return;
    }

    var movId = el.getAttribute('data-play-movie');
    if (movId) {
      for (var m = 0; m < state.movies.length; m++) {
        if (state.movies[m].id === movId) {
          var mv = state.movies[m];
          openPlayer({ title: mv.title, url: mv.url, poster: mv.poster, logo: mv.poster, group: mv.genre || 'Filmes VOD', isVod: true, isRadio: false, favKey: 'movie:' + mv.id }, null, 0);
          return;
        }
      }
      return;
    }

    var epAttr = el.getAttribute('data-play-ep');
    if (epAttr) {
      var parts = epAttr.split('|'), sid = parts[0], sN = parseInt(parts[1], 10), eN = parseInt(parts[2], 10);
      for (var s = 0; s < state.series.length; s++) {
        if (state.series[s].id === sid) {
          var ser = state.series[s], eq = [], eIdx = 0;
          for (var sn = 0; sn < ser.seasons.length; sn++) {
            var sea = ser.seasons[sn];
            for (var en = 0; en < sea.episodes.length; en++) {
              var ep = sea.episodes[en], code = 'S' + ('0' + sea.number).slice(-2) + 'E' + ('0' + ep.number).slice(-2);
              eq.push({ title: ser.name + ' ' + code, url: ep.url, poster: ser.poster, logo: ser.poster, group: ser.name, isVod: true, isRadio: false, favKey: 'series:' + ser.id });
              if (sea.number === sN && ep.number === eN) eIdx = eq.length - 1;
            }
          }
          if (eq.length) openPlayer(eq[eIdx], eq, eIdx);
          return;
        }
      }
      return;
    }

    var resUrl = el.getAttribute('data-resume-url');
    if (resUrl && state.progress[resUrl]) {
      var pr = state.progress[resUrl];
      openPlayer({ title: pr.title, url: pr.url, poster: pr.poster, logo: pr.poster, group: 'Continuar Assistindo', isVod: true, isRadio: false }, null, 0);
      return;
    }

    var favKey = el.getAttribute('data-fav-play');
    if (favKey && state.favorites[favKey]) {
      var fv = state.favorites[favKey];
      openPlayer({ title: fv.title, url: fv.url, logo: fv.logo, poster: fv.logo, group: fv.group || 'Favorito', isVod: !!fv.isVod, isRadio: !!fv.isRadio, favKey: favKey }, null, 0);
      return;
    }

    var favM = el.getAttribute('data-toggle-fav-movie');
    if (favM) {
      var mk = 'movie:' + favM;
      if (state.favorites[mk]) delete state.favorites[mk];
      else {
        for (var mi = 0; mi < state.movies.length; mi++) if (state.movies[mi].id === favM) {
          state.favorites[mk] = { title: state.movies[mi].title, url: state.movies[mi].url, logo: state.movies[mi].poster, group: state.movies[mi].genre || 'Filme', isVod: true };
          break;
        }
      }
      saveFavs(); renderDetail(); return;
    }

    var favS = el.getAttribute('data-toggle-fav-series');
    if (favS) {
      var sk = 'series:' + favS;
      if (state.favorites[sk]) delete state.favorites[sk];
      else {
        for (var si = 0; si < state.series.length; si++) if (state.series[si].id === favS) {
          var firstEp = state.series[si].seasons[0] && state.series[si].seasons[0].episodes[0];
          state.favorites[sk] = { title: state.series[si].name, url: firstEp ? firstEp.url : '', logo: state.series[si].poster, group: 'Série', isVod: true };
          break;
        }
      }
      saveFavs(); renderDetail(); return;
    }

    // Specific Button IDs
    if (el.id === 'homePlaylistBtn' || el.id === 'livePlaylistBtn' || el.id === 'moviesPlaylistBtn' || el.id === 'seriesPlaylistBtn' || el.id === 'favsPlaylistBtn' || el.id === 'btnOpenAddList' || el.id === 'btnEmptyAddList') {
      openAddListModal(); return;
    }
    if (el.id === 'btnCloseAddList') { closeAddListModal(); return; }
    if (el.id === 'btnQrInfo') { showToast('Abra Ajustes → Listas → QR no dispositivo de origem.'); return; }
    if (el.id === 'btnCrownInfo') { showToast('RMF PLAY v2.0 · Lista Oficial Unificada Ativa'); return; }
    if (el.id === 'btnEmptyDemo' || el.id === 'btnResetUrls') {
      state.urls = { name: DEFAULT_NAME, m3u: DEFAULT_M3U, cat: DEFAULT_CAT, epg: DEFAULT_EPG };
      lsSet('rmfplay_name', DEFAULT_NAME); lsSet('rmfplay_m3u', DEFAULT_M3U);
      lsSet('rmfplay_cat', DEFAULT_CAT); lsSet('rmfplay_epg', DEFAULT_EPG);
      showToast('Carregando lista oficial RMF PLAY...');
      syncAllData(); return;
    }
    if (el.id === 'btnRefreshNow') { showToast('Atualizando RMF PLAY...'); syncAllData(); return; }

    if (el.id === 'tabSrcM3u') { state.srcMode = 'm3u'; updateAddModalMode(); return; }
    if (el.id === 'tabSrcXtream') { state.srcMode = 'xtream'; updateAddModalMode(); return; }

    if (el.id === 'btnSaveReload') {
      if (state.srcMode === 'xtream') {
        var host = ($('cfgXtHost').value || '').trim().replace(/\/+$/, '');
        var user = ($('cfgXtUser').value || '').trim();
        var pass = ($('cfgXtPass').value || '').trim();
        if (!host || !user || !pass) { showToast('Preencha Server URL, Username e Password.'); return; }
        state.urls.name = ($('cfgXtName').value || '').trim() || ('Xtream · ' + user);
        state.urls.m3u = host + '/get.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass) + '&type=m3u_plus&output=ts';
        state.urls.cat = '';
        state.urls.epg = host + '/xmltv.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass);
      } else {
        var urlIn = ($('cfgM3u').value || '').trim();
        if (!urlIn) { showToast('Cole a URL M3U da sua lista.'); return; }
        state.urls.name = ($('cfgName').value || '').trim() || DEFAULT_NAME;
        state.urls.m3u = urlIn;
        state.urls.cat = (urlIn === DEFAULT_M3U) ? DEFAULT_CAT : '';
        state.urls.epg = ($('cfgEpg').value || '').trim();
      }
      lsSet('rmfplay_name', state.urls.name);
      lsSet('rmfplay_m3u', state.urls.m3u);
      lsSet('rmfplay_cat', state.urls.cat);
      lsSet('rmfplay_epg', state.urls.epg);
      closeAddListModal();
      showToast('Lista salva! Sincronizando...');
      syncAllData();
      return;
    }

    if (el.id === 'btnRegionFilter') {
      var ri = REGIONS.indexOf(state.liveRegion);
      state.liveRegion = REGIONS[(ri + 1) % REGIONS.length];
      state.livePage = 1;
      renderLiveView(); return;
    }
    if (el.id === 'btnLiveAllChip') { state.liveGroup = 'ALL'; state.livePage = 1; renderLiveView(); return; }
    if (el.id === 'livePrevPage' && state.livePage > 1) { state.livePage--; renderLiveList(); return; }
    if (el.id === 'liveNextPage') { state.livePage++; renderLiveList(); return; }
    if (el.id === 'detailBackBtn') { switchView(state.prevView || 'movies', true); return; }

    // Settings controls
    if (el.id === 'togHoverPreview') { state.prefs.hoverPreview = !state.prefs.hoverPreview; savePrefs(); renderSettings(); setFocus($('togHoverPreview')); return; }
    if (el.id === 'btnQualityCycle') {
      var qi = QUALITIES.indexOf(state.prefs.quality || 'Auto');
      state.prefs.quality = QUALITIES[(qi + 1) % QUALITIES.length];
      savePrefs(); renderSettings(); setFocus($('btnQualityCycle')); return;
    }
    if (el.id === 'btnBufMinus') { state.prefs.bufferSec = Math.max(2, (state.prefs.bufferSec || 6) - 1); savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('btnBufMinus')); return; }
    if (el.id === 'btnBufPlus') { state.prefs.bufferSec = Math.min(15, (state.prefs.bufferSec || 6) + 1); savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('btnBufPlus')); return; }
    if (el.id === 'togHwDecode') { state.prefs.hwDecode = !(state.prefs.hwDecode !== false); savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('togHwDecode')); return; }
    if (el.id === 'togPinLock') {
      if (!state.prefs.pinEnabled && !state.prefs.pinCode) { showToast('Defina um PIN de 4 dígitos abaixo primeiro.'); return; }
      state.prefs.pinEnabled = !state.prefs.pinEnabled;
      savePrefs(); renderSettings(); setFocus($('togPinLock')); return;
    }
    if (el.id === 'btnSavePin') {
      var p1 = ($('cfgPin1').value || '').trim(), p2 = ($('cfgPin2').value || '').trim();
      if (!/^\d{4}$/.test(p1) || p1 !== p2) { showToast('Digite 4 números iguais nos dois campos.'); return; }
      state.prefs.pinCode = p1; state.prefs.pinEnabled = true; state.pinUnlocked = true;
      $('cfgPin1').value = ''; $('cfgPin2').value = '';
      savePrefs(); renderSettings(); showToast('PIN Parental salvo!'); return;
    }
    if (el.id === 'togLargeText') { state.prefs.largeText = !state.prefs.largeText; savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('togLargeText')); return; }
    if (el.id === 'togHighContrast') { state.prefs.highContrast = !state.prefs.highContrast; savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('togHighContrast')); return; }
    if (el.id === 'btnClearPrefs') { state.favorites = {}; state.progress = {}; saveFavs(); saveProgress(); showToast('Favoritos e histórico limpos!'); return; }

    // PIN modal
    if (el.id === 'pinCancelBtn') { state.pinModalOpen = false; $('pinModal').className = 'modal-backdrop'; setFocus($('navHome')); return; }
    if (el.id === 'pinUnlockBtn') {
      if (($('pinPromptInput').value || '').trim() === state.prefs.pinCode) {
        state.pinModalOpen = false; state.pinUnlocked = true;
        $('pinModal').className = 'modal-backdrop';
        switchView('settings', true);
      } else { showToast('PIN incorreto.'); $('pinPromptInput').value = ''; }
      return;
    }

    // Player HUD
    if (el.id === 'pPrevBtn') { stepPlayer(-1); return; }
    if (el.id === 'pNextBtn') { stepPlayer(1); return; }
    if (el.id === 'pPlayPauseBtn') { var paused = window.TVPlayer.togglePause(); $('pPlayPauseBtn').textContent = paused ? '▶ Continuar' : '⏸ Pausar'; showHud(false); return; }
    if (el.id === 'pFavBtn') { toggleCurrentFavorite(); showHud(false); return; }
    if (el.id === 'pAspectBtn') { var zoomed = window.TVPlayer.toggleAspect(); showToast(zoomed ? 'Tela: Zoom' : 'Tela: Original'); showHud(false); return; }
    if (el.id === 'pCloseBtn') { closePlayer(); return; }

    // Exit modal
    if (el.id === 'exitCancelBtn') { state.exitModalOpen = false; $('exitModal').className = 'modal-backdrop'; setFocus($('navHome')); return; }
    if (el.id === 'exitConfirmBtn') {
      try { if (window.tizen && window.tizen.application) { window.tizen.application.getCurrentApplication().exit(); return; } } catch (e) {}
      state.exitModalOpen = false; $('exitModal').className = 'modal-backdrop';
      showToast('Na TV Samsung encerra o RMF PLAY.');
    }
  }

  function handleBack() {
    if (state.addModalOpen) { closeAddListModal(); return; }
    if (state.pinModalOpen) { state.pinModalOpen = false; $('pinModal').className = 'modal-backdrop'; setFocus($('navHome')); return; }
    if (state.exitModalOpen) { state.exitModalOpen = false; $('exitModal').className = 'modal-backdrop'; setFocus($('navHome')); return; }
    if (state.playerOpen) { closePlayer(); return; }
    if (state.activeView === 'detail') { switchView(state.prevView || 'movies', true); return; }
    if (state.activeView !== 'home') { switchView('home', true); return; }
    state.exitModalOpen = true;
    $('exitModal').className = 'modal-backdrop open';
    setFocus($('exitCancelBtn'));
  }

  function registerSamsungKeys() {
    try {
      if (window.tizen && window.tizen.tvinputdevice) {
        window.tizen.tvinputdevice.registerKeyBatch([
          'MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaStop',
          'MediaRewind', 'MediaFastForward', 'ChannelUp', 'ChannelDown',
          'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue'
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
      if (code === KEYS.RETURN || code === KEYS.ESC || (!inInput && code === KEYS.BACKSPACE)) { ev.preventDefault(); handleBack(); return; }

      if (state.playerOpen) {
        if (code === KEYS.CH_UP) { ev.preventDefault(); stepPlayer(1); return; }
        if (code === KEYS.CH_DOWN) { ev.preventDefault(); stepPlayer(-1); return; }
        if (code === KEYS.PLAY || code === KEYS.PAUSE || code === KEYS.PLAY_PAUSE) {
          ev.preventDefault();
          var p = window.TVPlayer.togglePause();
          $('pPlayPauseBtn').textContent = p ? '▶ Continuar' : '⏸ Pausar';
          showHud(false); return;
        }
        if (code === KEYS.STOP) { ev.preventDefault(); closePlayer(); return; }
        if (code === KEYS.FF) { ev.preventDefault(); window.TVPlayer.seekBy(15); showHud(false); return; }
        if (code === KEYS.REWIND) { ev.preventDefault(); window.TVPlayer.seekBy(-15); showHud(false); return; }
        if (code === KEYS.RED) { ev.preventDefault(); toggleCurrentFavorite(); showHud(false); return; }
        if (code === KEYS.BLUE) { ev.preventDefault(); activateElement($('pAspectBtn')); return; }
        if (!state.hudVisible && (code === KEYS.ENTER || code === KEYS.UP || code === KEYS.DOWN || code === KEYS.LEFT || code === KEYS.RIGHT)) {
          ev.preventDefault(); showHud(true); return;
        }
        showHud(false);
      } else {
        if (code === KEYS.GREEN) { ev.preventDefault(); showToast('Atualizando RMF PLAY...'); syncAllData(); return; }
        if (code === KEYS.BLUE) { ev.preventDefault(); setFocus(document.querySelector('.dock-item.active') || $('navHome')); return; }
        if (code === KEYS.RED && state.focusedEl && state.focusedEl.getAttribute('data-fav-key')) {
          ev.preventDefault();
          var chId = state.focusedEl.getAttribute('data-play-live');
          if (chId) {
            var fakeEl = { getAttribute: function (k) { return k === 'data-toggle-ch-fav' ? chId : null; } };
            activateElement(fakeEl);
          }
          return;
        }
      }

      if (code === KEYS.LEFT) { if (!inInput) { ev.preventDefault(); moveFocus('left'); } }
      else if (code === KEYS.RIGHT) { if (!inInput) { ev.preventDefault(); moveFocus('right'); } }
      else if (code === KEYS.UP) { ev.preventDefault(); moveFocus('up'); }
      else if (code === KEYS.DOWN) { ev.preventDefault(); moveFocus('down'); }
      else if (code === KEYS.ENTER) {
        if (inInput && document.activeElement.id === 'pinPromptInput') { ev.preventDefault(); activateElement($('pinUnlockBtn')); }
        else if (!inInput) { ev.preventDefault(); activateElement(state.focusedEl); }
      }
    });

    document.addEventListener('click', function (ev) {
      var el = ev.target;
      while (el && el !== document.body) {
        if (el.classList && el.classList.contains('focusable')) { setFocus(el); activateElement(el); return; }
        el = el.parentNode;
      }
      if (state.playerOpen) showHud(true);
    });

    $('liveSearchInput').addEventListener('input', function () { state.liveQuery = this.value || ''; state.livePage = 1; renderLiveList(); });
    $('movieSearchInput').addEventListener('input', function () { state.movieQuery = this.value || ''; renderMoviesView(); });
    $('seriesSearchInput').addEventListener('input', function () { state.seriesQuery = this.value || ''; renderSeriesView(); });

    $('bufSliderTrack').addEventListener('click', function (ev) {
      var rect = this.getBoundingClientRect();
      var ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      state.prefs.bufferSec = Math.round(2 + ratio * 13);
      savePrefs(); applyThemeAndA11y(); renderSettings();
    });
  }

  function init() {
    registerSamsungKeys();
    applyThemeAndA11y();

    var tickClock = function () {
      var t = fmtClock();
      if ($('tvClock')) $('tvClock').textContent = t;
      if ($('hudClock')) $('hudClock').textContent = t;
    };
    tickClock();
    setInterval(tickClock, 15000);

    window.TVPlayer.setCallbacks({
      onStatus: function (msg, visible) {
        $('playerStatusText').textContent = msg || '';
        $('playerStatus').className = visible ? 'player-status visible' : 'player-status';
      },
      onError: function (msg) {
        $('playerStatusText').textContent = msg;
        $('playerStatus').className = 'player-status visible';
        showHud(true);
      },
      onTime: function (cur, dur) {
        if (!state.currentPlay || !state.currentPlay.isVod) return;
        $('hudTimeCur').textContent = fmtSeconds(cur);
        $('hudTimeDur').textContent = fmtSeconds(dur);
        $('hudProgressFill').style.width = (dur > 0 ? Math.min(100, Math.round((cur / dur) * 100)) : 0) + '%';
        if (cur > 0 && cur % 10 === 0) {
          state.progress[state.currentPlay.url] = { url: state.currentPlay.url, title: state.currentPlay.title, poster: state.currentPlay.poster || '', time: cur, duration: dur, updatedAt: Date.now() };
          saveProgress();
        }
      },
      onEnded: function () {
        if (state.playQueue && state.playIndex + 1 < state.playQueue.length) { showToast('Abrindo próximo episódio...'); stepPlayer(1); }
        else { showToast('Reprodução finalizada.'); showHud(true); }
      }
    });

    bindEvents();
    syncAllData();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
