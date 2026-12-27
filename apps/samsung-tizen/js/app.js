/* RMF PLAY v2.0 | Samsung Smart TV Tizen Application (100% ES5 / Tizen 2.4+ Safe) */
(function () {
  'use strict';

  var DEFAULT_NAME = 'RMF PLAY';
  var DEFAULT_M3U = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/lista.m3u';
  var DEFAULT_CAT = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/catalog/catalog.json';
  var DEFAULT_EPG = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/epg.xml.gz';
  var FALLBACK_POSTER = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png';
  var PAGE_SIZE = 30;

  var THEMES = [
    { id: 'midnight', name: 'Midnight', desc: 'Cinematic dark · padrão', bg: '#0c1222', d1: '#4f80ff', d2: '#ec4899' },
    { id: 'obsidian', name: 'Obsidian', desc: 'True black · OLED', bg: '#000000', d1: '#4f80ff', d2: '#ec4899' },
    { id: 'daylight', name: 'Daylight', desc: 'Modo claro padrão', bg: '#f1f5f9', d1: '#3b6ff8', d2: '#ec4899' },
    { id: 'premium-dark', name: 'Premium Dark', desc: 'Indigo · Cyan futurista', bg: '#0f1229', d1: '#8b5cf6', d2: '#06b6d4' },
    { id: 'cinema-red', name: 'Cinema Red', desc: 'Vermelho cinema', bg: '#160a0d', d1: '#e11d48', d2: '#f8fafc' },
    { id: 'crystal-glass', name: 'Crystal Glass', desc: 'Vidro claro elegante', bg: '#e0f2fe', d1: '#0284c7', d2: '#10b981' },
    { id: 'cyber-neon', name: 'Cyber Neon', desc: 'Neon gamer vibrante', bg: '#06121b', d1: '#10b981', d2: '#ec4899' },
    { id: 'luxury-gold', name: 'Luxury Gold', desc: 'Dourado premium', bg: '#171209', d1: '#f59e0b', d2: '#dc2626' },
    { id: 'calm-minimal', name: 'Calm Minimal', desc: 'Claro suave', bg: '#f8fafc', d1: '#2563eb', d2: '#f59e0b' }
  ];

  var QUALITIES = ['Auto', '4K UHD', '1080p HD', '720p', 'SD'];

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

  var state = {
    urls: {
      name: lsGet('rmfplay_name', DEFAULT_NAME),
      m3u: lsGet('rmfplay_m3u', DEFAULT_M3U),
      cat: lsGet('rmfplay_cat', DEFAULT_CAT),
      epg: lsGet('rmfplay_epg', DEFAULT_EPG)
    },
    prefs: lsJson('rmfplay_prefs', {
      theme: 'midnight',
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
    radioChannels: [],
    movies: [],
    series: [],
    epgMap: {},
    favorites: lsJson('rmfplay_favs', {}),
    progress: lsJson('rmfplay_prog', {}),
    activeView: 'home',
    prevView: 'home',
    liveGroup: 'ALL',
    livePage: 1,
    radioGroup: 'ALL',
    radioPage: 1,
    movieGenre: '',
    detailCtx: null,
    playerOpen: false,
    hudVisible: false,
    hudTimer: null,
    currentPlay: null,
    playQueue: [],
    playIndex: -1,
    focusedEl: null,
    lastBeforePlayer: null,
    exitModalOpen: false,
    pinModalOpen: false,
    pinUnlocked: false,
    toastTimer: null
  };

  function savePrefs() { lsSet('rmfplay_prefs', JSON.stringify(state.prefs)); }
  function saveFavs() { lsSet('rmfplay_favs', JSON.stringify(state.favorites)); updateCounts(); }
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
    if ($('engineBadge')) $('engineBadge').textContent = 'Motor: ' + window.TVPlayer.getEngineLabel();
  }

  function showToast(msg) {
    var el = $('tvToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast visible';
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.className = 'toast'; }, 3200);
  }

  function fmtClock() {
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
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
    var live = [], radios = [], vodMovies = [], vodSeriesMap = {}, vodSeriesList = [];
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
              duration: '',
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
            sea.episodes.push({ number: eNum, title: 'Episódio ' + ('0' + eNum).slice(-2), url: url, duration: '' });
          } else if (isRadio) {
            radios.push({ id: 'rad-' + idx++, name: name, url: url, logo: logo, group: grp, tvgId: tid, isRadio: true });
          } else {
            live.push({ id: 'tv-' + idx++, name: name, url: url, logo: logo, group: grp, tvgId: tid, isRadio: false });
          }
        }
        i = j + 1;
      } else { i++; }
    }

    return { live: live, radios: radios, vodMovies: vodMovies, vodSeries: vodSeriesList };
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

  function syncAllData() {
    $('bootLoader').className = 'boot-loader';
    $('bootSub').textContent = 'Sincronizando ' + state.urls.name + '...';
    $('syncStatus').textContent = 'Sincronizando...';
    $('activePlaylistBadge').textContent = state.urls.name || DEFAULT_NAME;

    var m3uDone = false, catDone = !state.urls.cat, m3uParsed = null, catObj = null;

    function finishBoot() {
      if (!m3uDone || !catDone) return;
      if (m3uParsed) {
        state.liveChannels = m3uParsed.live;
        state.radioChannels = m3uParsed.radios;
      }
      if (catObj && Array.isArray(catObj.movies) && catObj.movies.length > 0) {
        state.movies = catObj.movies.filter(function (m) { return m.active !== false; });
      } else if (m3uParsed) { state.movies = m3uParsed.vodMovies; }

      if (catObj && Array.isArray(catObj.series) && catObj.series.length > 0) {
        state.series = catObj.series.filter(function (s) { return s.active !== false; });
      } else if (m3uParsed) { state.series = m3uParsed.vodSeries; }

      updateCounts();
      $('bootLoader').className = 'boot-loader hidden';
      var total = state.liveChannels.length + state.radioChannels.length + state.movies.length;
      $('syncStatus').textContent = 'Online · ' + total + ' itens';
      switchView(state.activeView || 'home', true);
      loadEPGOptional();
    }

    httpGetText(state.urls.m3u, function (txt) {
      m3uParsed = parseM3U(txt);
      m3uDone = true;
      finishBoot();
    }, function (err) {
      m3uDone = true;
      showToast('Falha ao baixar lista M3U: ' + err);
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

  function updateCounts() {
    $('cntLive').textContent = state.liveChannels.length;
    $('cntMovies').textContent = state.movies.length;
    $('cntSeries').textContent = state.series.length;
    $('cntRadios').textContent = state.radioChannels.length;
    $('cntFavs').textContent = Object.keys(state.favorites).length;
  }

  // =========================================================
  // RENDERERS (OTT+ PREMIUM LAYOUT)
  // =========================================================
  function posterCardHtml(item, kind) {
    var title = kind === 'movie' ? item.title : item.name;
    var sub = kind === 'movie'
      ? ((item.year ? item.year + ' · ' : '') + (item.genre || 'Filmes VOD'))
      : ((item.seasons ? item.seasons.length : 1) + ' temp. · ' + (item.genre || 'Séries VOD'));
    return (
      '<button class="poster-card focusable" data-zone="content" data-detail-kind="' + kind + '" data-detail-id="' + esc(item.id) + '">' +
        '<div class="poster-img-box">' +
          '<img src="' + esc(item.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<span class="poster-tag">' + esc(item.rating || 'L') + '</span>' +
        '</div>' +
        '<div class="poster-info">' +
          '<div class="poster-title">' + esc(title) + '</div>' +
          '<div class="poster-sub">' + esc(sub) + '</div>' +
        '</div>' +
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
    var hero = state.movies[1] || state.movies[0];
    if (hero) {
      $('heroSlot').innerHTML =
        '<div class="hero-card">' +
          '<div class="hero-left">' +
            '<div class="hero-tag-row"><span class="hero-pill">EM DESTAQUE</span><span class="hero-genre">' + esc(hero.genre || 'FILMES VOD') + '</span></div>' +
            '<div class="hero-title">' + esc(hero.title) + '</div>' +
            '<div class="hero-desc">' + esc(hero.synopsis || 'Assista em alta definição no RMF PLAY para Samsung Smart TV.') + '</div>' +
            '<div class="hero-actions">' +
              '<button class="btn-tv btn-white focusable" data-zone="content" data-play-movie="' + esc(hero.id) + '">▶ Reproduzir</button>' +
              '<button class="btn-tv btn-glass focusable" data-zone="content" data-detail-kind="movie" data-detail-id="' + esc(hero.id) + '">ⓘ Info</button>' +
            '</div>' +
          '</div>' +
          '<img class="hero-poster" src="' + esc(hero.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
        '</div>';
    } else { $('heroSlot').innerHTML = ''; }

    // Ao vivo agora (16:9 tiles com ● AO VIVO igual IMG_2863)
    if (state.liveChannels.length) {
      var lHtml = '<div class="row-section"><div class="row-head"><div><div class="row-title">Ao vivo agora</div><div class="row-sub">Canais em tempo real</div></div></div><div class="h-row">';
      for (var li = 0; li < Math.min(10, state.liveChannels.length); li++) {
        var ch = state.liveChannels[li];
        lHtml +=
          '<button class="live-tile focusable" data-zone="content" data-play-live="' + esc(ch.id) + '">' +
            '<div class="live-tile-art">' +
              '<img src="' + esc(ch.logo || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
              '<span class="live-badge">● AO VIVO</span>' +
            '</div>' +
            '<div class="live-tile-body">' +
              '<div class="live-tile-name">' + esc(ch.name) + '</div>' +
              '<div class="live-tile-sub">' + esc(ch.group) + '</div>' +
            '</div>' +
          '</button>';
      }
      lHtml += '</div></div>';
      $('homeLiveNow').innerHTML = lHtml;
    } else { $('homeLiveNow').innerHTML = ''; }

    // Continuar Assistindo
    var progKeys = Object.keys(state.progress), cw = [];
    for (var pi = 0; pi < progKeys.length; pi++) {
      var pr = state.progress[progKeys[pi]];
      if (pr && pr.time > 10 && (!pr.duration || pr.time < pr.duration * 0.95)) cw.push(pr);
    }
    cw.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    if (cw.length) {
      var cwHtml = '<div class="row-section"><div class="row-head"><div><div class="row-title">Continuar assistindo</div><div class="row-sub">Retome de onde parou</div></div></div><div class="h-row">';
      for (var ci = 0; ci < Math.min(10, cw.length); ci++) {
        cwHtml +=
          '<button class="poster-card focusable" data-zone="content" data-resume-url="' + esc(cw[ci].url) + '">' +
            '<div class="poster-img-box"><img src="' + esc(cw[ci].poster || FALLBACK_POSTER) + '" alt="" /></div>' +
            '<div class="poster-info"><div class="poster-title">' + esc(cw[ci].title) + '</div>' +
            '<div class="poster-sub">Retomar em ' + fmtSeconds(cw[ci].time) + '</div></div>' +
          '</button>';
      }
      cwHtml += '</div></div>';
      $('homeContinue').innerHTML = cwHtml;
    } else { $('homeContinue').innerHTML = ''; }

    // Categorias (cards gradientes igual IMG_2864)
    var meta = getGroupCounts(state.liveChannels);
    var catHtml = '<div class="row-section"><div class="row-head"><div><div class="row-title">Categorias</div><div class="row-sub">Descobrir por gênero</div></div></div><div class="h-row">';
    for (var gi = 0; gi < Math.min(8, meta.order.length); gi++) {
      var g = meta.order[gi];
      catHtml +=
        '<button class="cat-tile focusable" data-zone="content" data-jump-live-grp="' + esc(g) + '">' +
          '<span class="cat-tile-count">' + meta.counts[g] + ' canais</span>' +
          '<span class="cat-tile-name">' + esc(g) + '</span>' +
        '</button>';
    }
    catHtml += '</div></div>';
    $('homeCategories').innerHTML = meta.order.length ? catHtml : '';

    // Em alta esta noite (Filmes VOD)
    if (state.movies.length) {
      var mHtml = '<div class="row-section"><div class="row-head"><div><div class="row-title">Em alta esta noite</div><div class="row-sub">Filmes sob demanda (' + state.movies.length + ')</div></div></div><div class="h-row">';
      for (var m = 0; m < Math.min(12, state.movies.length); m++) mHtml += posterCardHtml(state.movies[m], 'movie');
      mHtml += '</div></div>';
      $('homeMoviesRow').innerHTML = mHtml;
    } else { $('homeMoviesRow').innerHTML = ''; }

    // Séries para maratonar
    if (state.series.length) {
      var sHtml = '<div class="row-section"><div class="row-head"><div><div class="row-title">Séries para maratonar</div><div class="row-sub">Temporadas e episódios (' + state.series.length + ')</div></div></div><div class="h-row">';
      for (var s = 0; s < Math.min(12, state.series.length); s++) sHtml += posterCardHtml(state.series[s], 'series');
      sHtml += '</div></div>';
      $('homeSeriesRow').innerHTML = sHtml;
    } else { $('homeSeriesRow').innerHTML = ''; }
  }

  function getLiveFiltered() {
    if (state.liveGroup === 'ALL') return state.liveChannels;
    return state.liveChannels.filter(function (c) { return c.group === state.liveGroup; });
  }

  function renderLiveView() {
    var meta = getGroupCounts(state.liveChannels);
    var html = '<button class="chip-btn focusable ' + (state.liveGroup === 'ALL' ? 'active' : '') + '" data-zone="content" data-live-grp="ALL">Tudo (' + state.liveChannels.length + ')</button>';
    for (var i = 0; i < meta.order.length; i++) {
      var g = meta.order[i];
      html += '<button class="chip-btn focusable ' + (state.liveGroup === g ? 'active' : '') + '" data-zone="content" data-live-grp="' + esc(g) + '">' + esc(g) + '</button>';
    }
    $('liveCatChips').innerHTML = html;
    renderLiveList();
  }

  function renderLiveList() {
    var list = getLiveFiltered();
    var totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.livePage > totalPages) state.livePage = totalPages;
    var start = (state.livePage - 1) * PAGE_SIZE;
    var slice = list.slice(start, start + PAGE_SIZE);

    $('liveGroupTitle').textContent = list.length + ' canais';
    $('livePageInfo').textContent = state.livePage + ' / ' + totalPages;

    if (!slice.length) { $('liveList').innerHTML = '<div class="empty-msg">Nenhum canal nesta categoria.</div>'; return; }

    var html = '';
    for (var i = 0; i < slice.length; i++) {
      var ch = slice[i];
      var num = ('00' + (start + i + 1)).slice(-3);
      var epg = getNowProgram(ch.tvgId);
      var isFav = !!state.favorites['ch:' + ch.url];
      html +=
        '<button class="ch-row focusable" data-zone="content" data-play-live="' + esc(ch.id) + '" data-fav-key="ch:' + esc(ch.url) + '">' +
          '<img class="ch-row-logo" src="' + esc(ch.logo || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="ch-row-body">' +
            '<div class="ch-row-top"><span class="ch-num">' + num + '</span><span class="row-name">' + esc(ch.name) + '</span><span class="live-dot">● AO VIVO</span></div>' +
            '<div class="ch-row-epg">' + esc(epg || ('Agora ao vivo · ' + ch.group)) + '</div>' +
          '</div>' +
          '<span class="row-heart' + (isFav ? ' fav' : '') + '">' + (isFav ? '♥' : '♡') + '</span>' +
        '</button>';
    }
    $('liveList').innerHTML = html;
  }

  function getRadioFiltered() {
    if (state.radioGroup === 'ALL') return state.radioChannels;
    return state.radioChannels.filter(function (c) { return c.group === state.radioGroup; });
  }

  function renderRadioView() {
    var meta = getGroupCounts(state.radioChannels);
    var html = '<button class="chip-btn focusable ' + (state.radioGroup === 'ALL' ? 'active' : '') + '" data-zone="content" data-radio-grp="ALL">Tudo (' + state.radioChannels.length + ')</button>';
    for (var i = 0; i < meta.order.length; i++) {
      var g = meta.order[i];
      html += '<button class="chip-btn focusable ' + (state.radioGroup === g ? 'active' : '') + '" data-zone="content" data-radio-grp="' + esc(g) + '">' + esc(g) + '</button>';
    }
    $('radioCatChips').innerHTML = html;
    renderRadioList();
  }

  function renderRadioList() {
    var list = getRadioFiltered();
    var totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.radioPage > totalPages) state.radioPage = totalPages;
    var start = (state.radioPage - 1) * PAGE_SIZE;
    var slice = list.slice(start, start + PAGE_SIZE);

    $('radioGroupTitle').textContent = list.length + ' rádios';
    $('radioPageInfo').textContent = state.radioPage + ' / ' + totalPages;
    if (!slice.length) { $('radioList').innerHTML = '<div class="empty-msg">Nenhuma rádio nesta categoria.</div>'; return; }

    var html = '';
    for (var i = 0; i < slice.length; i++) {
      var ch = slice[i];
      var num = ('00' + (start + i + 1)).slice(-3);
      var isFav = !!state.favorites['ch:' + ch.url];
      html +=
        '<button class="ch-row focusable" data-zone="content" data-play-radio="' + esc(ch.id) + '" data-fav-key="ch:' + esc(ch.url) + '">' +
          '<img class="ch-row-logo" src="' + esc(ch.logo || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="ch-row-body">' +
            '<div class="ch-row-top"><span class="ch-num">' + num + '</span><span class="row-name">' + esc(ch.name) + '</span></div>' +
            '<div class="ch-row-epg">' + esc(ch.group) + '</div>' +
          '</div>' +
          '<span class="row-heart' + (isFav ? ' fav' : '') + '">' + (isFav ? '♥' : '♡') + '</span>' +
        '</button>';
    }
    $('radioList').innerHTML = html;
  }

  function renderFavoritesView() {
    var keys = Object.keys(state.favorites);
    $('favsSummary').textContent = 'Seus Favoritos (' + keys.length + ')';
    if (!keys.length) {
      $('favsList').innerHTML = '<div class="empty-msg">Nenhum favorito ainda. Aperte o botão Vermelho no controle ou ☆ no player para favoritar.</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < keys.length; i++) {
      var fv = state.favorites[keys[i]];
      if (!fv) continue;
      html +=
        '<button class="ch-row focusable" data-zone="content" data-fav-play="' + esc(keys[i]) + '">' +
          '<img class="ch-row-logo" src="' + esc(fv.logo || fv.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="ch-row-body">' +
            '<div class="ch-row-top"><span class="row-name">' + esc(fv.title) + '</span></div>' +
            '<div class="ch-row-epg">' + esc(fv.group || 'Favorito') + '</div>' +
          '</div>' +
          '<span class="row-heart fav">♥</span>' +
        '</button>';
    }
    $('favsList').innerHTML = html;
  }

  function renderMoviesView() {
    var genresMap = {}, genres = [''];
    for (var i = 0; i < state.movies.length; i++) {
      var g = state.movies[i].genre || 'Clássicos';
      if (!genresMap[g]) { genresMap[g] = true; genres.push(g); }
    }
    var gHtml = '';
    for (var k = 0; k < genres.length; k++) {
      var val = genres[k];
      gHtml += '<button class="chip-btn focusable ' + (state.movieGenre === val ? 'active' : '') + '" data-zone="content" data-mgenre="' + esc(val) + '">' + esc(val || 'Todos (' + state.movies.length + ')') + '</button>';
    }
    $('movieGenreBar').innerHTML = gHtml;

    var list = state.movies.filter(function (m) { return !state.movieGenre || (m.genre || 'Clássicos') === state.movieGenre; });
    if (!list.length) { $('moviesGrid').innerHTML = '<div class="empty-msg">Nenhum filme nesta categoria.</div>'; return; }
    var html = '';
    for (var j = 0; j < list.length; j++) html += posterCardHtml(list[j], 'movie');
    $('moviesGrid').innerHTML = html;
  }

  function renderSeriesView() {
    if (!state.series.length) { $('seriesGrid').innerHTML = '<div class="empty-msg">Nenhuma série encontrada.</div>'; return; }
    var html = '';
    for (var i = 0; i < state.series.length; i++) html += posterCardHtml(state.series[i], 'series');
    $('seriesGrid').innerHTML = html;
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
      var btnTxt = prog && prog.time > 10 ? ('▶ Continuar (' + fmtSeconds(prog.time) + ')') : '▶ Reproduzir Filme';
      $('detailBody').innerHTML =
        '<div class="detail-hero">' +
          '<img class="detail-poster" src="' + esc(m.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="detail-meta">' +
            '<div class="detail-title">' + esc(m.title) + '</div>' +
            '<div class="badge-row"><span class="badge badge-accent">' + esc(m.genre || 'Filmes') + '</span><span class="badge">' + esc(m.year || 'Clássico') + '</span><span class="badge">' + esc(m.rating || 'L') + '</span></div>' +
            '<div class="detail-desc">' + esc(m.synopsis || 'Filme gratuito sob demanda no RMF PLAY.') + '</div>' +
            '<div class="detail-actions">' +
              '<button class="btn-tv btn-primary focusable" data-zone="content" data-play-movie="' + esc(m.id) + '">' + btnTxt + '</button>' +
              '<button class="btn-tv focusable" data-zone="content" data-toggle-fav-movie="' + esc(m.id) + '">' + (isFav ? '♥ Nos Favoritos' : '♡ Favoritar') + '</button>' +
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
          '<div class="badge-row"><span class="badge badge-accent">' + esc(s.genre || 'Séries') + '</span><span class="badge">' + esc(s.year || 'Clássica') + '</span><span class="badge">' + seasons.length + ' temporada(s)</span></div>' +
          '<div class="detail-desc">' + esc(s.description || 'Série sob demanda organizada por episódios.') + '</div>' +
          '<div class="detail-actions"><button class="btn-tv focusable" data-zone="content" data-toggle-fav-series="' + esc(s.id) + '">' + (sFav ? '♥ Nos Favoritos' : '♡ Favoritar') + '</button></div>' +
        '</div>' +
      '</div>';

    if (seasons.length > 1) {
      html += '<div class="chip-strip">';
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

  function runSearch() {
    var q = ($('searchInput').value || '').trim().toLowerCase();
    if (q.length < 2) { $('searchSummary').textContent = 'Digite pelo menos 2 letras para buscar.'; $('searchList').innerHTML = ''; return; }
    var res = [], i;
    for (i = 0; i < state.movies.length && res.length < 48; i++) if ((state.movies[i].title || '').toLowerCase().indexOf(q) >= 0) res.push({ type: 'movie', id: state.movies[i].id, title: state.movies[i].title, sub: 'Filme · ' + (state.movies[i].genre || ''), logo: state.movies[i].poster });
    for (i = 0; i < state.series.length && res.length < 48; i++) if ((state.series[i].name || '').toLowerCase().indexOf(q) >= 0) res.push({ type: 'series', id: state.series[i].id, title: state.series[i].name, sub: 'Série · ' + (state.series[i].genre || ''), logo: state.series[i].poster });
    for (i = 0; i < state.liveChannels.length && res.length < 48; i++) if ((state.liveChannels[i].name || '').toLowerCase().indexOf(q) >= 0) res.push({ type: 'live', id: state.liveChannels[i].id, title: state.liveChannels[i].name, sub: 'TV · ' + state.liveChannels[i].group, logo: state.liveChannels[i].logo });
    for (i = 0; i < state.radioChannels.length && res.length < 48; i++) if ((state.radioChannels[i].name || '').toLowerCase().indexOf(q) >= 0) res.push({ type: 'radio', id: state.radioChannels[i].id, title: state.radioChannels[i].name, sub: 'Rádio · ' + state.radioChannels[i].group, logo: state.radioChannels[i].logo });

    $('searchSummary').textContent = res.length + ' resultado(s) para "' + q + '"';
    if (!res.length) { $('searchList').innerHTML = '<div class="empty-msg">Nenhum resultado encontrado.</div>'; return; }
    var html = '';
    for (i = 0; i < res.length; i++) {
      var r = res[i];
      var attr = r.type === 'live' ? ('data-play-live="' + esc(r.id) + '"')
        : (r.type === 'radio' ? ('data-play-radio="' + esc(r.id) + '"')
          : ('data-detail-kind="' + r.type + '" data-detail-id="' + esc(r.id) + '"'));
      html +=
        '<button class="ch-row focusable" data-zone="content" ' + attr + '>' +
          '<img class="ch-row-logo" src="' + esc(r.logo || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="ch-row-body"><div class="ch-row-top"><span class="row-name">' + esc(r.title) + '</span></div><div class="ch-row-epg">' + esc(r.sub) + '</div></div>' +
        '</button>';
    }
    $('searchList').innerHTML = html;
  }

  function renderSettings() {
    $('cfgName').value = state.urls.name || DEFAULT_NAME;
    $('cfgM3u').value = state.urls.m3u;
    $('cfgCat').value = state.urls.cat;
    $('cfgEpg').value = state.urls.epg;

    $('tabSrcM3u').className = 'seg-btn focusable' + (state.srcMode === 'm3u' ? ' active' : '');
    $('tabSrcXtream').className = 'seg-btn focusable' + (state.srcMode === 'xtream' ? ' active' : '');
    $('panelSrcM3u').style.display = state.srcMode === 'm3u' ? 'block' : 'none';
    $('panelSrcXtream').style.display = state.srcMode === 'xtream' ? 'block' : 'none';

    var tHtml = '';
    for (var i = 0; i < THEMES.length; i++) {
      var t = THEMES[i];
      var act = state.prefs.theme === t.id;
      tHtml +=
        '<button class="theme-card focusable' + (act ? ' active' : '') + '" data-zone="content" data-set-theme="' + t.id + '">' +
          '<div class="theme-swatch" style="background:' + t.bg + ';">' +
            '<span class="swatch-dot" style="background:' + t.d1 + ';"></span>' +
            '<span class="swatch-dot" style="background:' + t.d2 + ';"></span>' +
          '</div>' +
          '<div class="theme-name">' + esc(t.name) + (act ? ' ✓' : '') + '</div>' +
          '<div class="theme-desc">' + esc(t.desc) + '</div>' +
        '</button>';
    }
    $('themeGrid').innerHTML = tHtml;

    $('togHoverPreview').textContent = state.prefs.hoverPreview ? 'Ativado' : 'Desativado';
    $('togHoverPreview').className = 'toggle-pill focusable' + (state.prefs.hoverPreview ? ' on' : '');

    $('btnQualityCycle').textContent = (state.prefs.quality || 'Auto') + ' ⇅';
    $('bufSecVal').textContent = (state.prefs.bufferSec || 6) + 's';

    $('togHwDecode').textContent = state.prefs.hwDecode !== false ? 'Ativado' : 'Desativado';
    $('togHwDecode').className = 'toggle-pill focusable' + (state.prefs.hwDecode !== false ? ' on' : '');

    $('togPinLock').textContent = state.prefs.pinEnabled ? 'Ativado' : 'Desativado';
    $('togPinLock').className = 'toggle-pill focusable' + (state.prefs.pinEnabled ? ' on' : '');

    $('togLargeText').textContent = state.prefs.largeText ? 'Ativado' : 'Desativado';
    $('togLargeText').className = 'toggle-pill focusable' + (state.prefs.largeText ? ' on' : '');

    $('togHighContrast').textContent = state.prefs.highContrast ? 'Ativado' : 'Desativado';
    $('togHighContrast').className = 'toggle-pill focusable' + (state.prefs.highContrast ? ' on' : '');

    $('settingsMeta').textContent = 'RMF PLAY · Versão 2.0 · Motor: ' + window.TVPlayer.getEngineLabel();
  }

  // =========================================================
  // VIEW SWITCHER & PIN GUARD
  // =========================================================
  var VIEW_TITLES = {
    home: 'Escolha desta noite',
    live: 'TV ao vivo',
    movies: 'Filmes',
    series: 'Séries',
    radios: 'Rádios & Podcasts',
    favorites: 'Favoritos',
    search: 'Buscar',
    settings: 'Ajustes',
    detail: 'Detalhes'
  };

  function switchView(view, focusContent) {
    if (view === 'settings' && state.prefs.pinEnabled && state.prefs.pinCode && !state.pinUnlocked) {
      state.pinModalOpen = true;
      $('pinPromptInput').value = '';
      $('pinModal').className = 'modal-backdrop open';
      setFocus($('pinPromptInput'));
      return;
    }

    state.activeView = view;
    $('viewTitle').textContent = VIEW_TITLES[view] || 'RMF PLAY';

    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) {
      views[i].className = views[i].id === ('view-' + view) ? 'view active' : 'view';
    }
    var navs = document.querySelectorAll('.nav-item');
    for (var j = 0; j < navs.length; j++) {
      navs[j].className = 'nav-item focusable' + (navs[j].getAttribute('data-view') === view ? ' active' : '');
    }

    if (view === 'home') renderHome();
    else if (view === 'live') renderLiveView();
    else if (view === 'movies') renderMoviesView();
    else if (view === 'series') renderSeriesView();
    else if (view === 'radios') renderRadioView();
    else if (view === 'favorites') renderFavoritesView();
    else if (view === 'settings') renderSettings();
    else if (view === 'detail') renderDetail();

    if (focusContent) {
      var target = document.querySelector('#view-' + view + ' .focusable');
      setFocus(target || document.querySelector('.nav-item.active') || $('navHome'));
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
  // SPATIAL NAVIGATION (SAMSUNG TV D-PAD REMOTE)
  // =========================================================
  function isVisible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function getActiveFocusables() {
    var scope;
    if (state.pinModalOpen) scope = $('pinModal');
    else if (state.exitModalOpen) scope = $('exitModal');
    else if (state.playerOpen) scope = $('playerHud');
    else {
      var list = [], navs = document.querySelectorAll('#navRail .focusable'), viewEls = document.querySelectorAll('#view-' + state.activeView + ' .focusable'), i;
      for (i = 0; i < navs.length; i++) if (isVisible(navs[i])) list.push(navs[i]);
      for (i = 0; i < viewEls.length; i++) if (isVisible(viewEls[i])) list.push(viewEls[i]);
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
      var score = primary + secondary * 2.6;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) setFocus(best);
  }

  // =========================================================
  // ELEMENT ACTIVATION
  // =========================================================
  function activateElement(el) {
    if (!el) return;

    var navView = el.getAttribute('data-view');
    if (navView) { switchView(navView, false); return; }

    var jumpGrp = el.getAttribute('data-jump-live-grp');
    if (jumpGrp) { state.liveGroup = jumpGrp; state.livePage = 1; switchView('live', true); return; }

    var liveGrp = el.getAttribute('data-live-grp');
    if (liveGrp !== null) { state.liveGroup = liveGrp; state.livePage = 1; renderLiveView(); setFocus(document.querySelector('#liveCatChips .chip-btn.active')); return; }

    var radioGrp = el.getAttribute('data-radio-grp');
    if (radioGrp !== null) { state.radioGroup = radioGrp; state.radioPage = 1; renderRadioView(); setFocus(document.querySelector('#radioCatChips .chip-btn.active')); return; }

    var mGenre = el.getAttribute('data-mgenre');
    if (mGenre !== null) { state.movieGenre = mGenre; renderMoviesView(); setFocus(document.querySelector('#movieGenreBar .chip-btn.active')); return; }

    var themeId = el.getAttribute('data-set-theme');
    if (themeId) { state.prefs.theme = themeId; savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus(document.querySelector('[data-set-theme="' + themeId + '"]')); showToast('Tema alterado!'); return; }

    var dKind = el.getAttribute('data-detail-kind');
    if (dKind) { openDetail(dKind, el.getAttribute('data-detail-id'), 1); return; }

    var seaNum = el.getAttribute('data-season-switch');
    if (seaNum && state.detailCtx) { state.detailCtx.seasonNum = parseInt(seaNum, 10) || 1; renderDetail(); setFocus(document.querySelector('#detailBody .focusable')); return; }

    var liveId = el.getAttribute('data-play-live');
    if (liveId) {
      var list = getLiveFiltered(), q = [], idx = 0;
      for (var i = 0; i < list.length; i++) {
        q.push({ title: list[i].name, url: list[i].url, logo: list[i].logo, group: list[i].group, tvgId: list[i].tvgId, isVod: false, isRadio: false, favKey: 'ch:' + list[i].url });
        if (list[i].id === liveId) idx = i;
      }
      if (q.length) openPlayer(q[idx], q, idx);
      return;
    }

    var radioId = el.getAttribute('data-play-radio');
    if (radioId) {
      var rList = getRadioFiltered(), rq = [], rIdx = 0;
      for (var r = 0; r < rList.length; r++) {
        rq.push({ title: rList[r].name, url: rList[r].url, logo: rList[r].logo, group: rList[r].group, isVod: false, isRadio: true, favKey: 'ch:' + rList[r].url });
        if (rList[r].id === radioId) rIdx = r;
      }
      if (rq.length) openPlayer(rq[rIdx], rq, rIdx);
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
              eq.push({ title: ser.name + ' ' + code, url: ep.url, poster: ser.poster, logo: ser.poster, group: ser.name + ' · ' + (sea.title || 'Temp ' + sea.number), isVod: true, isRadio: false, favKey: 'series:' + ser.id });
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
      saveFavs(); renderDetail(); setFocus(document.querySelector('[data-toggle-fav-movie]')); return;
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
      saveFavs(); renderDetail(); setFocus(document.querySelector('[data-toggle-fav-series]')); return;
    }

    // Standard IDs
    if (el.id === 'livePrevPage' && state.livePage > 1) { state.livePage--; renderLiveList(); return; }
    if (el.id === 'liveNextPage') { state.livePage++; renderLiveList(); return; }
    if (el.id === 'radioPrevPage' && state.radioPage > 1) { state.radioPage--; renderRadioList(); return; }
    if (el.id === 'radioNextPage') { state.radioPage++; renderRadioList(); return; }
    if (el.id === 'detailBackBtn') { switchView(state.prevView || 'movies', true); return; }
    if (el.id === 'searchGoBtn') { runSearch(); return; }
    if (el.id === 'searchClearBtn') { $('searchInput').value = ''; runSearch(); setFocus($('searchInput')); return; }

    if (el.id === 'tabSrcM3u') { state.srcMode = 'm3u'; renderSettings(); setFocus($('tabSrcM3u')); return; }
    if (el.id === 'tabSrcXtream') { state.srcMode = 'xtream'; renderSettings(); setFocus($('tabSrcXtream')); return; }

    if (el.id === 'btnSaveReload') {
      if (state.srcMode === 'xtream') {
        var host = ($('cfgXtHost').value || '').trim().replace(/\/+$/, '');
        var user = ($('cfgXtUser').value || '').trim();
        var pass = ($('cfgXtPass').value || '').trim();
        if (!host || !user || !pass) { showToast('Preencha Servidor, Usuário e Senha Xtream.'); return; }
        state.urls.name = 'Xtream · ' + user;
        state.urls.m3u = host + '/get.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass) + '&type=m3u_plus&output=ts';
        state.urls.cat = '';
        state.urls.epg = host + '/xmltv.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass);
      } else {
        state.urls.name = ($('cfgName').value || '').trim() || DEFAULT_NAME;
        state.urls.m3u = ($('cfgM3u').value || '').trim() || DEFAULT_M3U;
        state.urls.cat = ($('cfgCat').value || '').trim();
        state.urls.epg = ($('cfgEpg').value || '').trim();
      }
      lsSet('rmfplay_name', state.urls.name);
      lsSet('rmfplay_m3u', state.urls.m3u);
      lsSet('rmfplay_cat', state.urls.cat);
      lsSet('rmfplay_epg', state.urls.epg);
      showToast('Lista salva! Recarregando...');
      syncAllData();
      return;
    }

    if (el.id === 'btnResetUrls') {
      state.srcMode = 'm3u';
      state.urls = { name: DEFAULT_NAME, m3u: DEFAULT_M3U, cat: DEFAULT_CAT, epg: DEFAULT_EPG };
      lsSet('rmfplay_name', DEFAULT_NAME); lsSet('rmfplay_m3u', DEFAULT_M3U);
      lsSet('rmfplay_cat', DEFAULT_CAT); lsSet('rmfplay_epg', DEFAULT_EPG);
      renderSettings();
      showToast('Lista oficial RMF PLAY restaurada!');
      return;
    }

    if (el.id === 'btnClearPrefs') {
      state.favorites = {}; state.progress = {};
      saveFavs(); saveProgress();
      showToast('Favoritos e histórico limpos!');
      return;
    }

    if (el.id === 'togHoverPreview') { state.prefs.hoverPreview = !state.prefs.hoverPreview; savePrefs(); renderSettings(); setFocus($('togHoverPreview')); return; }
    if (el.id === 'btnQualityCycle') {
      var qi = QUALITIES.indexOf(state.prefs.quality || 'Auto');
      state.prefs.quality = QUALITIES[(qi + 1) % QUALITIES.length];
      savePrefs(); renderSettings(); setFocus($('btnQualityCycle')); return;
    }
    if (el.id === 'btnBufMinus') { state.prefs.bufferSec = Math.max(2, (state.prefs.bufferSec || 6) - 2); savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('btnBufMinus')); return; }
    if (el.id === 'btnBufPlus') { state.prefs.bufferSec = Math.min(15, (state.prefs.bufferSec || 6) + 2); savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('btnBufPlus')); return; }
    if (el.id === 'togHwDecode') { state.prefs.hwDecode = !(state.prefs.hwDecode !== false); savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('togHwDecode')); return; }
    if (el.id === 'togPinLock') {
      if (!state.prefs.pinEnabled && !state.prefs.pinCode) { showToast('Defina e salve um PIN de 4 dígitos primeiro.'); return; }
      state.prefs.pinEnabled = !state.prefs.pinEnabled;
      savePrefs(); renderSettings(); setFocus($('togPinLock')); return;
    }
    if (el.id === 'btnSavePin') {
      var p1 = ($('cfgPin1').value || '').trim(), p2 = ($('cfgPin2').value || '').trim();
      if (!/^\d{4}$/.test(p1) || p1 !== p2) { showToast('Informe 4 números iguais nos dois campos.'); return; }
      state.prefs.pinCode = p1; state.prefs.pinEnabled = true; state.pinUnlocked = true;
      $('cfgPin1').value = ''; $('cfgPin2').value = '';
      savePrefs(); renderSettings(); showToast('PIN Parental salvo e ativado!'); return;
    }
    if (el.id === 'togLargeText') { state.prefs.largeText = !state.prefs.largeText; savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('togLargeText')); return; }
    if (el.id === 'togHighContrast') { state.prefs.highContrast = !state.prefs.highContrast; savePrefs(); applyThemeAndA11y(); renderSettings(); setFocus($('togHighContrast')); return; }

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
    if (el.id === 'pAspectBtn') { var zoomed = window.TVPlayer.toggleAspect(); showToast(zoomed ? 'Tela: Preencher (Zoom)' : 'Tela: Proporção Original'); showHud(false); return; }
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
        if (code === KEYS.YELLOW) { ev.preventDefault(); switchView('search', true); return; }
        if (code === KEYS.RED && state.focusedEl && state.focusedEl.getAttribute('data-fav-key')) {
          ev.preventDefault();
          var fk = state.focusedEl.getAttribute('data-fav-key');
          if (state.favorites[fk]) { delete state.favorites[fk]; showToast('Removido dos Favoritos'); }
          else {
            var nmEl = state.focusedEl.querySelector('.row-name');
            var imgEl = state.focusedEl.querySelector('img');
            state.favorites[fk] = { title: nmEl ? nmEl.textContent : 'Favorito', url: fk.replace(/^ch:/, ''), logo: imgEl ? imgEl.src : '', group: state.activeView === 'radios' ? 'Rádio' : 'TV ao Vivo', isRadio: state.activeView === 'radios' };
            showToast('Adicionado aos Favoritos');
          }
          saveFavs();
          if (state.activeView === 'live') renderLiveList();
          else if (state.activeView === 'radios') renderRadioList();
          return;
        }
      }

      if (code === KEYS.LEFT) { if (!inInput) { ev.preventDefault(); moveFocus('left'); } }
      else if (code === KEYS.RIGHT) { if (!inInput) { ev.preventDefault(); moveFocus('right'); } }
      else if (code === KEYS.UP) { ev.preventDefault(); moveFocus('up'); }
      else if (code === KEYS.DOWN) { ev.preventDefault(); moveFocus('down'); }
      else if (code === KEYS.ENTER) {
        if (inInput && document.activeElement.id === 'searchInput') { ev.preventDefault(); runSearch(); }
        else if (inInput && document.activeElement.id === 'pinPromptInput') { ev.preventDefault(); activateElement($('pinUnlockBtn')); }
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

    $('searchInput').addEventListener('input', function () { runSearch(); });
  }

  function init() {
    registerSamsungKeys();
    applyThemeAndA11y();

    var tickClock = function () {
      var t = fmtClock();
      $('tvClock').textContent = t;
      $('hudClock').textContent = t;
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
