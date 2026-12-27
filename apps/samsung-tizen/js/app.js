/* CENTRAL IPTV - RMF | Samsung Smart TV Tizen Application (100% ES5 / Tizen 2.4+ Safe) */
(function () {
  'use strict';

  var DEFAULT_M3U = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/lista.m3u';
  var DEFAULT_CAT = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/catalog/catalog.json';
  var DEFAULT_EPG = 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/epg.xml.gz';
  var FALLBACK_POSTER = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png';
  var PAGE_SIZE = 30;

  var KEYS = {
    LEFT: 37,
    UP: 38,
    RIGHT: 39,
    DOWN: 40,
    ENTER: 13,
    RETURN: 10009,
    ESC: 27,
    BACKSPACE: 8,
    PLAY: 415,
    PAUSE: 19,
    PLAY_PAUSE: 10252,
    STOP: 413,
    REWIND: 412,
    FF: 417,
    CH_UP: 427,
    CH_DOWN: 428,
    RED: 403,
    GREEN: 404,
    YELLOW: 405,
    BLUE: 406
  };

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function lsGet(k, def) {
    try {
      var v = window.localStorage && localStorage.getItem(k);
      return v !== null && v !== undefined ? v : def;
    } catch (e) {
      return def;
    }
  }

  function lsSet(k, v) {
    try {
      if (window.localStorage) localStorage.setItem(k, v);
    } catch (e) {}
  }

  function lsJson(k, def) {
    try {
      var raw = lsGet(k, '');
      return raw ? JSON.parse(raw) : def;
    } catch (e) {
      return def;
    }
  }

  var state = {
    urls: {
      m3u: lsGet('tizen_iptv_m3u', DEFAULT_M3U),
      cat: lsGet('tizen_iptv_cat', DEFAULT_CAT),
      epg: lsGet('tizen_iptv_epg', DEFAULT_EPG)
    },
    liveChannels: [],
    radioChannels: [],
    movies: [],
    series: [],
    epgMap: {},
    favorites: lsJson('tizen_iptv_favs', {}),
    progress: lsJson('tizen_iptv_prog', {}),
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
    toastTimer: null
  };

  // =========================================================
  // HELPERS: NETWORK, TIME, TOAST, STORAGE
  // =========================================================
  function showToast(msg) {
    var el = $('tvToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast visible';
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.className = 'toast';
    }, 3200);
  }

  function fmtClock() {
    var d = new Date();
    var hh = ('0' + d.getHours()).slice(-2);
    var mm = ('0' + d.getMinutes()).slice(-2);
    return hh + ':' + mm;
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
      xhr.timeout = 20000;
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300 && xhr.responseText) {
          onOk(xhr.responseText);
        } else {
          if (onErr) onErr('HTTP ' + xhr.status);
        }
      };
      xhr.onerror = function () { if (onErr) onErr('Erro de rede'); };
      xhr.ontimeout = function () { if (onErr) onErr('Tempo esgotado'); };
      xhr.send();
    } catch (e) {
      if (onErr) onErr(e.message || 'Erro XHR');
    }
  }

  function saveFavs() {
    lsSet('tizen_iptv_favs', JSON.stringify(state.favorites));
  }

  function saveProgress() {
    lsSet('tizen_iptv_prog', JSON.stringify(state.progress));
  }

  // =========================================================
  // M3U & CATALOG PARSING (ES5)
  // =========================================================
  function parseM3U(text) {
    var lines = text.split(/\r?\n/);
    var live = [];
    var radios = [];
    var vodMovies = [];
    var vodSeriesMap = {};
    var vodSeriesList = [];
    var i = 0;
    var idx = 1;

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
            var rawG = grp.replace(/^FILMES(?:\s+VOD)?\s*-\s*/i, '').trim() || 'Clássicos';
            vodMovies.push({
              id: 'm3u-mov-' + idx++,
              title: name,
              poster: logo || FALLBACK_POSTER,
              synopsis: 'Filme sob demanda disponível na lista principal.',
              year: '',
              genre: rawG,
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
      } else {
        i++;
      }
    }

    return {
      live: live,
      radios: radios,
      vodMovies: vodMovies,
      vodSeries: vodSeriesList
    };
  }

  function loadEPGOptional() {
    if (typeof window.DecompressionStream === 'undefined' || typeof window.fetch !== 'function') {
      return;
    }
    try {
      fetch(state.urls.epg + '?t=' + Date.now())
        .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
        .then(function (buf) {
          if (!buf) return null;
          var ds = new DecompressionStream('gzip');
          var stream = new Blob([buf]).stream().pipeThrough(ds);
          return new Response(stream).text();
        })
        .then(function (xmlText) {
          if (!xmlText) return;
          var doc = new DOMParser().parseFromString(xmlText, 'application/xml');
          var progs = doc.querySelectorAll('programme');
          var now = Date.now();
          var map = {};
          for (var i = 0; i < progs.length; i++) {
            var p = progs[i];
            var cid = p.getAttribute('channel');
            var s = parseXmlDate(p.getAttribute('start'));
            var e = parseXmlDate(p.getAttribute('stop'));
            if (!cid || !s || !e || e < now - 1800000 || s > now + 43200000) continue;
            var tEl = p.querySelector('title');
            var title = tEl && tEl.textContent ? tEl.textContent.trim() : '';
            if (!map[cid]) map[cid] = [];
            map[cid].push({ start: s, stop: e, title: title });
          }
          state.epgMap = map;
          if (state.activeView === 'live') renderLiveGrid();
        })
        .catch(function () {});
    } catch (e) {}
  }

  function parseXmlDate(str) {
    var m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{2})(\d{2}))?/.exec(str || '');
    if (!m) return 0;
    var tz = m[7] ? (m[7] + ':' + m[8]) : 'Z';
    return Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':' + m[6] + tz) || 0;
  }

  function getNowProgram(tvgId) {
    if (!tvgId || !state.epgMap[tvgId]) return '';
    var list = state.epgMap[tvgId];
    var now = Date.now();
    for (var i = 0; i < list.length; i++) {
      if (list[i].start <= now && list[i].stop > now) return list[i].title;
    }
    return '';
  }

  function syncAllData() {
    $('bootLoader').className = 'boot-loader';
    $('bootSub').textContent = 'Baixando lista.m3u e catálogo de filmes/séries...';
    $('syncStatus').textContent = 'Sincronizando...';

    var m3uDone = false;
    var catDone = false;
    var m3uParsed = null;
    var catObj = null;

    function finishBoot() {
      if (!m3uDone || !catDone) return;
      if (m3uParsed) {
        state.liveChannels = m3uParsed.live;
        state.radioChannels = m3uParsed.radios;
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

      updateCounts();
      $('bootLoader').className = 'boot-loader hidden';
      var total = state.liveChannels.length + state.radioChannels.length + state.movies.length;
      $('syncStatus').textContent = 'Sincronizado · ' + total + ' itens';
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

    httpGetText(state.urls.cat, function (txt) {
      try { catObj = JSON.parse(txt); } catch (e) { catObj = null; }
      catDone = true;
      finishBoot();
    }, function () {
      catDone = true;
      finishBoot();
    });
  }

  function updateCounts() {
    $('cntLive').textContent = state.liveChannels.length;
    $('cntMovies').textContent = state.movies.length;
    $('cntSeries').textContent = state.series.length;
    $('cntRadios').textContent = state.radioChannels.length;
    $('stLive').textContent = state.liveChannels.length;
    $('stMovies').textContent = state.movies.length;
    $('stSeries').textContent = state.series.length;
    $('stRadios').textContent = state.radioChannels.length;
  }

  // =========================================================
  // RENDERERS
  // =========================================================
  function posterCardHtml(item, kind) {
    var title = kind === 'movie' ? item.title : item.name;
    var sub = kind === 'movie'
      ? ((item.year ? item.year + ' · ' : '') + (item.genre || 'Filme'))
      : ((item.seasons ? item.seasons.length : 1) + ' temp.');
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

  function renderHome() {
    var hero = state.movies[1] || state.movies[0];
    if (hero) {
      $('heroSlot').innerHTML =
        '<div class="hero-card">' +
          '<div class="hero-left">' +
            '<div class="hero-eyebrow">DESTAQUE · CENTRAL IPTV SAMSUNG TV</div>' +
            '<div class="hero-title">' + esc(hero.title) + '</div>' +
            '<div class="hero-desc">' + esc(hero.synopsis || 'Assista gratuitamente em tela cheia na sua Samsung Smart TV.') + '</div>' +
            '<div class="hero-actions">' +
              '<button class="btn-tv btn-primary focusable" data-zone="content" data-play-movie="' + esc(hero.id) + '">▶ Assistir Agora</button>' +
              '<button class="btn-tv focusable" data-zone="content" data-detail-kind="movie" data-detail-id="' + esc(hero.id) + '">Mais Detalhes</button>' +
            '</div>' +
          '</div>' +
          '<img class="hero-poster" src="' + esc(hero.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
        '</div>';
    } else {
      $('heroSlot').innerHTML = '';
    }

    // Continue watching
    var progKeys = Object.keys(state.progress);
    var cw = [];
    for (var i = 0; i < progKeys.length; i++) {
      var p = state.progress[progKeys[i]];
      if (p && p.time > 10 && (!p.duration || p.time < p.duration * 0.95)) cw.push(p);
    }
    cw.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    if (cw.length) {
      var cwHtml = '<div class="row-section"><div class="row-title">Continuar Assistindo</div><div class="h-row">';
      for (var c = 0; c < Math.min(10, cw.length); c++) {
        var it = cw[c];
        cwHtml +=
          '<button class="poster-card focusable" data-zone="content" data-resume-url="' + esc(it.url) + '">' +
            '<div class="poster-img-box"><img src="' + esc(it.poster || FALLBACK_POSTER) + '" alt="" /></div>' +
            '<div class="poster-info"><div class="poster-title">' + esc(it.title) + '</div>' +
            '<div class="poster-sub">Retomar em ' + fmtSeconds(it.time) + '</div></div>' +
          '</button>';
      }
      cwHtml += '</div></div>';
      $('homeContinue').innerHTML = cwHtml;
    } else {
      $('homeContinue').innerHTML = '';
    }

    // Favorites
    var favKeys = Object.keys(state.favorites);
    if (favKeys.length) {
      var fHtml = '<div class="row-section"><div class="row-title">Seus Favoritos (' + favKeys.length + ')</div><div class="h-row">';
      for (var f = 0; f < Math.min(12, favKeys.length); f++) {
        var fv = state.favorites[favKeys[f]];
        if (!fv) continue;
        fHtml +=
          '<button class="poster-card focusable" data-zone="content" data-fav-play="' + esc(favKeys[f]) + '">' +
            '<div class="poster-img-box"><img src="' + esc(fv.logo || fv.poster || FALLBACK_POSTER) + '" alt="" /></div>' +
            '<div class="poster-info"><div class="poster-title">' + esc(fv.title) + '</div>' +
            '<div class="poster-sub">' + esc(fv.group || 'Favorito') + '</div></div>' +
          '</button>';
      }
      fHtml += '</div></div>';
      $('homeFavorites').innerHTML = fHtml;
    } else {
      $('homeFavorites').innerHTML = '';
    }

    // Movies row
    var mHtml = '<div class="row-section"><div class="row-title">Filmes em Destaque</div><div class="h-row">';
    for (var m = 0; m < Math.min(12, state.movies.length); m++) {
      mHtml += posterCardHtml(state.movies[m], 'movie');
    }
    mHtml += '</div></div>';
    $('homeMoviesRow').innerHTML = state.movies.length ? mHtml : '';

    // Series row
    var sHtml = '<div class="row-section"><div class="row-title">Séries em Destaque</div><div class="h-row">';
    for (var s = 0; s < Math.min(12, state.series.length); s++) {
      sHtml += posterCardHtml(state.series[s], 'series');
    }
    sHtml += '</div></div>';
    $('homeSeriesRow').innerHTML = state.series.length ? sHtml : '';
  }

  function getGroupCounts(list) {
    var order = [];
    var counts = {};
    for (var i = 0; i < list.length; i++) {
      var g = list[i].group || 'OUTROS';
      if (!counts[g]) {
        counts[g] = 0;
        order.push(g);
      }
      counts[g]++;
    }
    return { order: order, counts: counts };
  }

  function renderLiveView() {
    var meta = getGroupCounts(state.liveChannels);
    var html = '<button class="cat-btn focusable ' + (state.liveGroup === 'ALL' ? 'active' : '') + '" data-zone="cats" data-live-grp="ALL"><span>TODOS OS CANAIS</span><span class="cat-badge">' + state.liveChannels.length + '</span></button>';
    for (var i = 0; i < meta.order.length; i++) {
      var g = meta.order[i];
      html += '<button class="cat-btn focusable ' + (state.liveGroup === g ? 'active' : '') + '" data-zone="cats" data-live-grp="' + esc(g) + '"><span>' + esc(g) + '</span><span class="cat-badge">' + meta.counts[g] + '</span></button>';
    }
    $('liveCatList').innerHTML = html;
    renderLiveGrid();
  }

  function getLiveFiltered() {
    if (state.liveGroup === 'ALL') return state.liveChannels;
    return state.liveChannels.filter(function (c) { return c.group === state.liveGroup; });
  }

  function renderLiveGrid() {
    var list = getLiveFiltered();
    var totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.livePage > totalPages) state.livePage = totalPages;
    var start = (state.livePage - 1) * PAGE_SIZE;
    var slice = list.slice(start, start + PAGE_SIZE);

    $('liveGroupTitle').textContent = (state.liveGroup === 'ALL' ? 'Todos os Canais' : state.liveGroup) + ' (' + list.length + ')';
    $('livePageInfo').textContent = state.livePage + ' / ' + totalPages;

    if (!slice.length) {
      $('liveGrid').innerHTML = '<div class="empty-msg">Nenhum canal nesta categoria.</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < slice.length; i++) {
      var ch = slice[i];
      var epg = getNowProgram(ch.tvgId);
      html +=
        '<button class="ch-card focusable" data-zone="content" data-play-live="' + esc(ch.id) + '">' +
          '<img class="ch-logo" src="' + esc(ch.logo || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="ch-meta">' +
            '<div class="ch-name">' + esc(ch.name) + '</div>' +
            (epg ? '<div class="ch-epg">▶ ' + esc(epg) + '</div>' : '<div class="ch-grp">' + esc(ch.group) + '</div>') +
          '</div>' +
        '</button>';
    }
    $('liveGrid').innerHTML = html;
  }

  function renderRadioView() {
    var meta = getGroupCounts(state.radioChannels);
    var html = '<button class="cat-btn focusable ' + (state.radioGroup === 'ALL' ? 'active' : '') + '" data-zone="cats" data-radio-grp="ALL"><span>TODAS AS RÁDIOS</span><span class="cat-badge">' + state.radioChannels.length + '</span></button>';
    for (var i = 0; i < meta.order.length; i++) {
      var g = meta.order[i];
      html += '<button class="cat-btn focusable ' + (state.radioGroup === g ? 'active' : '') + '" data-zone="cats" data-radio-grp="' + esc(g) + '"><span>' + esc(g) + '</span><span class="cat-badge">' + meta.counts[g] + '</span></button>';
    }
    $('radioCatList').innerHTML = html;
    renderRadioGrid();
  }

  function getRadioFiltered() {
    if (state.radioGroup === 'ALL') return state.radioChannels;
    return state.radioChannels.filter(function (c) { return c.group === state.radioGroup; });
  }

  function renderRadioGrid() {
    var list = getRadioFiltered();
    var totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.radioPage > totalPages) state.radioPage = totalPages;
    var start = (state.radioPage - 1) * PAGE_SIZE;
    var slice = list.slice(start, start + PAGE_SIZE);

    $('radioGroupTitle').textContent = (state.radioGroup === 'ALL' ? 'Todas as Rádios e Podcasts' : state.radioGroup) + ' (' + list.length + ')';
    $('radioPageInfo').textContent = state.radioPage + ' / ' + totalPages;

    if (!slice.length) {
      $('radioGrid').innerHTML = '<div class="empty-msg">Nenhuma rádio nesta categoria.</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < slice.length; i++) {
      var ch = slice[i];
      html +=
        '<button class="ch-card focusable" data-zone="content" data-play-radio="' + esc(ch.id) + '">' +
          '<img class="ch-logo" src="' + esc(ch.logo || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="ch-meta">' +
            '<div class="ch-name">' + esc(ch.name) + '</div>' +
            '<div class="ch-grp">' + esc(ch.group) + '</div>' +
          '</div>' +
        '</button>';
    }
    $('radioGrid').innerHTML = html;
  }

  function renderMoviesView() {
    var genresMap = {};
    var genres = [''];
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

    var list = state.movies.filter(function (m) {
      return !state.movieGenre || (m.genre || 'Clássicos') === state.movieGenre;
    });
    if (!list.length) {
      $('moviesGrid').innerHTML = '<div class="empty-msg">Nenhum filme encontrado nesta categoria.</div>';
      return;
    }
    var html = '';
    for (var j = 0; j < list.length; j++) {
      html += posterCardHtml(list[j], 'movie');
    }
    $('moviesGrid').innerHTML = html;
  }

  function renderSeriesView() {
    if (!state.series.length) {
      $('seriesGrid').innerHTML = '<div class="empty-msg">Nenhuma série encontrada no catálogo.</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < state.series.length; i++) {
      html += posterCardHtml(state.series[i], 'series');
    }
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
      for (var i = 0; i < state.movies.length; i++) {
        if (state.movies[i].id === ctx.id) { m = state.movies[i]; break; }
      }
      if (!m) { switchView('movies', true); return; }
      var isFav = !!state.favorites['movie:' + m.id];
      var prog = state.progress[m.url];
      var btnTxt = prog && prog.time > 10 ? ('▶ Continuar (' + fmtSeconds(prog.time) + ')') : '▶ Assistir Filme';

      $('detailBody').innerHTML =
        '<div class="detail-hero">' +
          '<img class="detail-poster" src="' + esc(m.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="detail-meta">' +
            '<div class="detail-title">' + esc(m.title) + '</div>' +
            '<div class="badge-row">' +
              '<span class="badge badge-accent">' + esc(m.genre || 'Filmes') + '</span>' +
              '<span class="badge">' + esc(m.year || 'Clássico') + '</span>' +
              '<span class="badge">' + esc(m.rating || 'L') + '</span>' +
              (m.duration ? '<span class="badge">' + esc(m.duration) + '</span>' : '') +
            '</div>' +
            '<div class="detail-desc">' + esc(m.synopsis || 'Filme gratuito sob demanda.') + '</div>' +
            '<div class="detail-actions">' +
              '<button class="btn-tv btn-primary focusable" data-zone="content" data-play-movie="' + esc(m.id) + '">' + btnTxt + '</button>' +
              '<button class="btn-tv focusable" data-zone="content" data-toggle-fav-movie="' + esc(m.id) + '">' + (isFav ? '★ Nos Favoritos' : '☆ Favoritar') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      return;
    }

    var s = null;
    for (var j = 0; j < state.series.length; j++) {
      if (state.series[j].id === ctx.id) { s = state.series[j]; break; }
    }
    if (!s) { switchView('series', true); return; }
    var seasons = s.seasons || [];
    var curSea = seasons[0];
    for (var k = 0; k < seasons.length; k++) {
      if (seasons[k].number === ctx.seasonNum) { curSea = seasons[k]; break; }
    }
    var sFav = !!state.favorites['series:' + s.id];
    var html =
      '<div class="detail-hero">' +
        '<img class="detail-poster" src="' + esc(s.poster || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
        '<div class="detail-meta">' +
          '<div class="detail-title">' + esc(s.name) + '</div>' +
          '<div class="badge-row">' +
            '<span class="badge badge-accent">' + esc(s.genre || 'Séries') + '</span>' +
            '<span class="badge">' + esc(s.year || 'Clássica') + '</span>' +
            '<span class="badge">' + seasons.length + ' temporada(s)</span>' +
          '</div>' +
          '<div class="detail-desc">' + esc(s.description || 'Série sob demanda organizada por episódios.') + '</div>' +
          '<div class="detail-actions">' +
            '<button class="btn-tv focusable" data-zone="content" data-toggle-fav-series="' + esc(s.id) + '">' + (sFav ? '★ Nos Favoritos' : '☆ Favoritar') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (seasons.length > 1) {
      html += '<div class="genre-bar">';
      for (var t = 0; t < seasons.length; t++) {
        html += '<button class="chip-btn focusable ' + (seasons[t].number === curSea.number ? 'active' : '') + '" data-zone="content" data-season-switch="' + seasons[t].number + '">' + esc(seasons[t].title || ('Temporada ' + seasons[t].number)) + '</button>';
      }
      html += '</div>';
    }

    html += '<div class="row-title">' + esc(curSea ? curSea.title : 'Episódios') + '</div><div class="ep-grid">';
    var eps = (curSea && curSea.episodes) ? curSea.episodes : [];
    for (var e = 0; e < eps.length; e++) {
      var ep = eps[e];
      var epCode = 'S' + ('0' + curSea.number).slice(-2) + 'E' + ('0' + ep.number).slice(-2);
      html +=
        '<button class="ep-card focusable" data-zone="content" data-play-ep="' + esc(s.id) + '|' + curSea.number + '|' + ep.number + '">' +
          '<div class="ep-num">' + epCode + '</div>' +
          '<div class="ep-title">' + esc(ep.title || ('Episódio ' + ep.number)) + '</div>' +
        '</button>';
    }
    html += '</div>';
    $('detailBody').innerHTML = html;
  }

  function runSearch() {
    var q = ($('searchInput').value || '').trim().toLowerCase();
    if (q.length < 2) {
      $('searchSummary').textContent = 'Digite pelo menos 2 letras para buscar.';
      $('searchGrid').innerHTML = '';
      return;
    }
    var results = [];
    var i;
    for (i = 0; i < state.movies.length && results.length < 48; i++) {
      if ((state.movies[i].title || '').toLowerCase().indexOf(q) >= 0) {
        results.push({ type: 'movie', id: state.movies[i].id, title: state.movies[i].title, sub: 'Filme · ' + (state.movies[i].genre || ''), logo: state.movies[i].poster });
      }
    }
    for (i = 0; i < state.series.length && results.length < 48; i++) {
      if ((state.series[i].name || '').toLowerCase().indexOf(q) >= 0) {
        results.push({ type: 'series', id: state.series[i].id, title: state.series[i].name, sub: 'Série · ' + (state.series[i].genre || ''), logo: state.series[i].poster });
      }
    }
    for (i = 0; i < state.liveChannels.length && results.length < 48; i++) {
      if ((state.liveChannels[i].name || '').toLowerCase().indexOf(q) >= 0) {
        results.push({ type: 'live', id: state.liveChannels[i].id, title: state.liveChannels[i].name, sub: 'TV · ' + state.liveChannels[i].group, logo: state.liveChannels[i].logo });
      }
    }
    for (i = 0; i < state.radioChannels.length && results.length < 48; i++) {
      if ((state.radioChannels[i].name || '').toLowerCase().indexOf(q) >= 0) {
        results.push({ type: 'radio', id: state.radioChannels[i].id, title: state.radioChannels[i].name, sub: 'Rádio · ' + state.radioChannels[i].group, logo: state.radioChannels[i].logo });
      }
    }
    $('searchSummary').textContent = results.length + ' resultado(s) para "' + q + '"';
    if (!results.length) {
      $('searchGrid').innerHTML = '<div class="empty-msg">Nenhum resultado encontrado.</div>';
      return;
    }
    var html = '';
    for (i = 0; i < results.length; i++) {
      var r = results[i];
      var attr = r.type === 'live' ? ('data-play-live="' + esc(r.id) + '"')
        : (r.type === 'radio' ? ('data-play-radio="' + esc(r.id) + '"')
          : ('data-detail-kind="' + r.type + '" data-detail-id="' + esc(r.id) + '"'));
      html +=
        '<button class="ch-card focusable" data-zone="content" ' + attr + '>' +
          '<img class="ch-logo" src="' + esc(r.logo || FALLBACK_POSTER) + '" alt="" onerror="this.src=\'' + FALLBACK_POSTER + '\'" />' +
          '<div class="ch-meta"><div class="ch-name">' + esc(r.title) + '</div><div class="ch-grp">' + esc(r.sub) + '</div></div>' +
        '</button>';
    }
    $('searchGrid').innerHTML = html;
  }

  function renderSettings() {
    $('cfgM3u').value = state.urls.m3u;
    $('cfgCat').value = state.urls.cat;
    $('cfgEpg').value = state.urls.epg;
    $('settingsMeta').textContent = 'CENTRAL IPTV v1.0.0 · Motor: ' + window.TVPlayer.getEngineLabel();
  }

  // =========================================================
  // VIEW SWITCHER
  // =========================================================
  var VIEW_TITLES = {
    home: 'Início',
    live: 'TV ao Vivo',
    movies: 'Filmes VOD',
    series: 'Séries VOD',
    radios: 'Rádios & Podcasts',
    search: 'Buscar',
    settings: 'Ajustes',
    detail: 'Detalhes'
  };

  function switchView(view, focusContent) {
    state.activeView = view;
    $('viewTitle').textContent = VIEW_TITLES[view] || 'CENTRAL IPTV';

    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) {
      views[i].className = views[i].id === ('view-' + view) ? 'view active' : 'view';
    }
    var navs = document.querySelectorAll('.nav-item');
    for (var j = 0; j < navs.length; j++) {
      var isAct = navs[j].getAttribute('data-view') === view;
      navs[j].className = 'nav-item focusable' + (isAct ? ' active' : '');
    }

    if (view === 'home') renderHome();
    else if (view === 'live') renderLiveView();
    else if (view === 'movies') renderMoviesView();
    else if (view === 'series') renderSeriesView();
    else if (view === 'radios') renderRadioView();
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
    $('hudTitle').textContent = item.title || 'Reproduzindo';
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
    } else {
      $('radioStage').className = 'radio-stage';
    }

    updatePlayerFavButton();
    $('pPlayPauseBtn').textContent = '⏸ Pausar';
    showHud(true);

    var resumeSec = 0;
    if (item.isVod && state.progress[item.url] && state.progress[item.url].time > 10) {
      resumeSec = state.progress[item.url].time;
    }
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
    if (state.lastBeforePlayer && document.body.contains(state.lastBeforePlayer)) {
      setFocus(state.lastBeforePlayer);
    } else {
      var fallback = document.querySelector('#view-' + state.activeView + ' .focusable');
      setFocus(fallback || $('navHome'));
    }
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
    $('pFavBtn').textContent = state.favorites[key] ? '★ Favorito' : '☆ Favoritar';
  }

  function toggleCurrentFavorite() {
    var cp = state.currentPlay;
    if (!cp) return;
    var key = cp.favKey || ('ch:' + cp.url);
    if (state.favorites[key]) {
      delete state.favorites[key];
      showToast('Removido dos Favoritos');
    } else {
      state.favorites[key] = { title: cp.title, url: cp.url, logo: cp.logo || cp.poster || '', group: cp.group || '', isVod: !!cp.isVod, isRadio: !!cp.isRadio };
      showToast('Adicionado aos Favoritos');
    }
    saveFavs();
    updatePlayerFavButton();
  }

  // =========================================================
  // SPATIAL NAVIGATION (SAMSUNG TV D-PAD REMOTE)
  // =========================================================
  function getActiveFocusables() {
    var scope;
    if (state.exitModalOpen) {
      scope = $('exitModal');
    } else if (state.playerOpen) {
      scope = $('playerHud');
    } else {
      var list = [];
      var navs = document.querySelectorAll('#navRail .focusable');
      var viewEls = document.querySelectorAll('#view-' + state.activeView + ' .focusable');
      var i;
      for (i = 0; i < navs.length; i++) list.push(navs[i]);
      for (i = 0; i < viewEls.length; i++) list.push(viewEls[i]);
      return list.filter(isVisible);
    }
    var els = scope.querySelectorAll('.focusable');
    var out = [];
    for (var k = 0; k < els.length; k++) {
      if (isVisible(els[k])) out.push(els[k]);
    }
    return out;
  }

  function isVisible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function setFocus(el) {
    if (!el) return;
    if (state.focusedEl && state.focusedEl.classList) {
      state.focusedEl.classList.remove('tv-focused');
    }
    state.focusedEl = el;
    if (el.classList) el.classList.add('tv-focused');
    try { el.focus(); } catch (e) {}
    try {
      if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } catch (e) {
      try { el.scrollIntoView(false); } catch (e2) {}
    }
  }

  function moveFocus(dir) {
    var list = getActiveFocusables();
    if (!list.length) return;
    var cur = state.focusedEl;
    if (!cur || list.indexOf(cur) < 0) {
      setFocus(list[0]);
      return;
    }

    var cr = cur.getBoundingClientRect();
    var cx = cr.left + cr.width / 2;
    var cy = cr.top + cr.height / 2;
    var best = null;
    var bestScore = Infinity;

    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el === cur) continue;
      var r = el.getBoundingClientRect();
      var ex = r.left + r.width / 2;
      var ey = r.top + r.height / 2;
      var dx = ex - cx;
      var dy = ey - cy;

      if (dir === 'left' && dx >= -10) continue;
      if (dir === 'right' && dx <= 10) continue;
      if (dir === 'up' && dy >= -10) continue;
      if (dir === 'down' && dy <= 10) continue;

      var primary = (dir === 'left' || dir === 'right') ? Math.abs(dx) : Math.abs(dy);
      var secondary = (dir === 'left' || dir === 'right') ? Math.abs(dy) : Math.abs(dx);
      var score = primary + secondary * 2.6;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    if (best) setFocus(best);
  }

  // =========================================================
  // ELEMENT ACTIVATION & CLICK DISPATCH
  // =========================================================
  function activateElement(el) {
    if (!el) return;

    // Nav rail
    var navView = el.getAttribute('data-view');
    if (navView) {
      switchView(navView, false);
      return;
    }

    // Live category
    var liveGrp = el.getAttribute('data-live-grp');
    if (liveGrp !== null) {
      state.liveGroup = liveGrp;
      state.livePage = 1;
      renderLiveView();
      setFocus(document.querySelector('#liveCatList .cat-btn.active'));
      return;
    }

    // Radio category
    var radioGrp = el.getAttribute('data-radio-grp');
    if (radioGrp !== null) {
      state.radioGroup = radioGrp;
      state.radioPage = 1;
      renderRadioView();
      setFocus(document.querySelector('#radioCatList .cat-btn.active'));
      return;
    }

    // Movie genre chip
    var mGenre = el.getAttribute('data-mgenre');
    if (mGenre !== null) {
      state.movieGenre = mGenre;
      renderMoviesView();
      setFocus(document.querySelector('#movieGenreBar .chip-btn.active'));
      return;
    }

    // Open detail page
    var dKind = el.getAttribute('data-detail-kind');
    if (dKind) {
      openDetail(dKind, el.getAttribute('data-detail-id'), 1);
      return;
    }

    // Switch season
    var seaNum = el.getAttribute('data-season-switch');
    if (seaNum && state.detailCtx) {
      state.detailCtx.seasonNum = parseInt(seaNum, 10) || 1;
      renderDetail();
      setFocus(document.querySelector('#detailBody .focusable'));
      return;
    }

    // Play live channel
    var liveId = el.getAttribute('data-play-live');
    if (liveId) {
      var list = getLiveFiltered();
      var q = [];
      var idx = 0;
      for (var i = 0; i < list.length; i++) {
        q.push({ title: list[i].name, url: list[i].url, logo: list[i].logo, group: list[i].group, tvgId: list[i].tvgId, isVod: false, isRadio: false, favKey: 'ch:' + list[i].url });
        if (list[i].id === liveId) idx = i;
      }
      if (q.length) openPlayer(q[idx], q, idx);
      return;
    }

    // Play radio
    var radioId = el.getAttribute('data-play-radio');
    if (radioId) {
      var rList = getRadioFiltered();
      var rq = [];
      var rIdx = 0;
      for (var r = 0; r < rList.length; r++) {
        rq.push({ title: rList[r].name, url: rList[r].url, logo: rList[r].logo, group: rList[r].group, isVod: false, isRadio: true, favKey: 'ch:' + rList[r].url });
        if (rList[r].id === radioId) rIdx = r;
      }
      if (rq.length) openPlayer(rq[rIdx], rq, rIdx);
      return;
    }

    // Play movie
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

    // Play episode (with full season queue!)
    var epAttr = el.getAttribute('data-play-ep');
    if (epAttr) {
      var parts = epAttr.split('|');
      var sid = parts[0];
      var sN = parseInt(parts[1], 10);
      var eN = parseInt(parts[2], 10);
      for (var s = 0; s < state.series.length; s++) {
        if (state.series[s].id === sid) {
          var ser = state.series[s];
          var eq = [];
          var eIdx = 0;
          for (var sn = 0; sn < ser.seasons.length; sn++) {
            var sea = ser.seasons[sn];
            for (var en = 0; en < sea.episodes.length; en++) {
              var ep = sea.episodes[en];
              var code = 'S' + ('0' + sea.number).slice(-2) + 'E' + ('0' + ep.number).slice(-2);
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

    // Resume from Continue Watching
    var resUrl = el.getAttribute('data-resume-url');
    if (resUrl && state.progress[resUrl]) {
      var pr = state.progress[resUrl];
      openPlayer({ title: pr.title, url: pr.url, poster: pr.poster, logo: pr.poster, group: 'Continuar Assistindo', isVod: true, isRadio: false }, null, 0);
      return;
    }

    // Play from Favorites
    var favKey = el.getAttribute('data-fav-play');
    if (favKey && state.favorites[favKey]) {
      var fv = state.favorites[favKey];
      openPlayer({ title: fv.title, url: fv.url, logo: fv.logo, poster: fv.logo, group: fv.group || 'Favorito', isVod: !!fv.isVod, isRadio: !!fv.isRadio, favKey: favKey }, null, 0);
      return;
    }

    // Toggle movie/series favorite on detail page
    var favM = el.getAttribute('data-toggle-fav-movie');
    if (favM) {
      var mk = 'movie:' + favM;
      if (state.favorites[mk]) delete state.favorites[mk];
      else {
        for (var mi = 0; mi < state.movies.length; mi++) {
          if (state.movies[mi].id === favM) {
            state.favorites[mk] = { title: state.movies[mi].title, url: state.movies[mi].url, logo: state.movies[mi].poster, group: state.movies[mi].genre || 'Filme', isVod: true };
            break;
          }
        }
      }
      saveFavs();
      renderDetail();
      setFocus(document.querySelector('[data-toggle-fav-movie]'));
      return;
    }

    var favS = el.getAttribute('data-toggle-fav-series');
    if (favS) {
      var sk = 'series:' + favS;
      if (state.favorites[sk]) delete state.favorites[sk];
      else {
        for (var si = 0; si < state.series.length; si++) {
          if (state.series[si].id === favS) {
            var firstEp = state.series[si].seasons[0] && state.series[si].seasons[0].episodes[0];
            state.favorites[sk] = { title: state.series[si].name, url: firstEp ? firstEp.url : '', logo: state.series[si].poster, group: 'Série', isVod: true };
            break;
          }
        }
      }
      saveFavs();
      renderDetail();
      setFocus(document.querySelector('[data-toggle-fav-series]'));
      return;
    }

    // Standard ID buttons
    if (el.id === 'livePrevPage' && state.livePage > 1) { state.livePage--; renderLiveGrid(); return; }
    if (el.id === 'liveNextPage') { state.livePage++; renderLiveGrid(); return; }
    if (el.id === 'radioPrevPage' && state.radioPage > 1) { state.radioPage--; renderRadioGrid(); return; }
    if (el.id === 'radioNextPage') { state.radioPage++; renderRadioGrid(); return; }
    if (el.id === 'detailBackBtn') { switchView(state.prevView || 'movies', true); return; }
    if (el.id === 'searchGoBtn') { runSearch(); return; }
    if (el.id === 'searchClearBtn') { $('searchInput').value = ''; runSearch(); setFocus($('searchInput')); return; }
    if (el.id === 'btnSaveReload') {
      state.urls.m3u = $('cfgM3u').value.trim() || DEFAULT_M3U;
      state.urls.cat = $('cfgCat').value.trim() || DEFAULT_CAT;
      state.urls.epg = $('cfgEpg').value.trim() || DEFAULT_EPG;
      lsSet('tizen_iptv_m3u', state.urls.m3u);
      lsSet('tizen_iptv_cat', state.urls.cat);
      lsSet('tizen_iptv_epg', state.urls.epg);
      showToast('Links salvos! Recarregando lista...');
      syncAllData();
      return;
    }
    if (el.id === 'btnResetUrls') {
      state.urls = { m3u: DEFAULT_M3U, cat: DEFAULT_CAT, epg: DEFAULT_EPG };
      lsSet('tizen_iptv_m3u', DEFAULT_M3U);
      lsSet('tizen_iptv_cat', DEFAULT_CAT);
      lsSet('tizen_iptv_epg', DEFAULT_EPG);
      renderSettings();
      showToast('Links oficiais restaurados!');
      return;
    }
    if (el.id === 'btnClearPrefs') {
      state.favorites = {};
      state.progress = {};
      saveFavs();
      saveProgress();
      showToast('Favoritos e histórico limpos!');
      return;
    }

    // Player HUD buttons
    if (el.id === 'pPrevBtn') { stepPlayer(-1); return; }
    if (el.id === 'pNextBtn') { stepPlayer(1); return; }
    if (el.id === 'pPlayPauseBtn') {
      var paused = window.TVPlayer.togglePause();
      $('pPlayPauseBtn').textContent = paused ? '▶ Continuar' : '⏸ Pausar';
      showHud(false);
      return;
    }
    if (el.id === 'pFavBtn') { toggleCurrentFavorite(); showHud(false); return; }
    if (el.id === 'pAspectBtn') {
      var zoomed = window.TVPlayer.toggleAspect();
      showToast(zoomed ? 'Tela: Preencher (Zoom)' : 'Tela: Proporção Original');
      showHud(false);
      return;
    }
    if (el.id === 'pCloseBtn') { closePlayer(); return; }

    // Exit modal
    if (el.id === 'exitCancelBtn') {
      state.exitModalOpen = false;
      $('exitModal').className = 'modal-backdrop';
      setFocus($('navHome'));
      return;
    }
    if (el.id === 'exitConfirmBtn') {
      try {
        if (window.tizen && window.tizen.application) {
          window.tizen.application.getCurrentApplication().exit();
          return;
        }
      } catch (e) {}
      state.exitModalOpen = false;
      $('exitModal').className = 'modal-backdrop';
      showToast('No emulador web não fecha a janela — na TV Samsung encerra o app.');
    }
  }

  // =========================================================
  // KEYBOARD & SAMSUNG REMOTE HANDLER
  // =========================================================
  function handleBack() {
    if (state.exitModalOpen) {
      state.exitModalOpen = false;
      $('exitModal').className = 'modal-backdrop';
      setFocus($('navHome'));
      return;
    }
    if (state.playerOpen) {
      closePlayer();
      return;
    }
    if (state.activeView === 'detail') {
      switchView(state.prevView || 'movies', true);
      return;
    }
    if (state.activeView !== 'home') {
      switchView('home', true);
      return;
    }
    state.exitModalOpen = true;
    $('exitModal').className = 'modal-backdrop open';
    setFocus($('exitCancelBtn'));
  }

  function registerSamsungKeys() {
    try {
      if (window.tizen && window.tizen.tvinputdevice) {
        window.tizen.tvinputdevice.registerKeyBatch([
          'MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaStop',
          'MediaRewind', 'MediaFastForward',
          'ChannelUp', 'ChannelDown',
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

      if (code === KEYS.RETURN || code === KEYS.ESC || (!inInput && code === KEYS.BACKSPACE)) {
        ev.preventDefault();
        handleBack();
        return;
      }

      if (state.playerOpen) {
        if (code === KEYS.CH_UP) { ev.preventDefault(); stepPlayer(1); return; }
        if (code === KEYS.CH_DOWN) { ev.preventDefault(); stepPlayer(-1); return; }
        if (code === KEYS.PLAY || code === KEYS.PAUSE || code === KEYS.PLAY_PAUSE) {
          ev.preventDefault();
          var p = window.TVPlayer.togglePause();
          $('pPlayPauseBtn').textContent = p ? '▶ Continuar' : '⏸ Pausar';
          showHud(false);
          return;
        }
        if (code === KEYS.STOP) { ev.preventDefault(); closePlayer(); return; }
        if (code === KEYS.FF) { ev.preventDefault(); window.TVPlayer.seekBy(15); showHud(false); return; }
        if (code === KEYS.REWIND) { ev.preventDefault(); window.TVPlayer.seekBy(-15); showHud(false); return; }
        if (code === KEYS.RED) { ev.preventDefault(); toggleCurrentFavorite(); showHud(false); return; }
        if (code === KEYS.BLUE) { ev.preventDefault(); activateElement($('pAspectBtn')); return; }

        if (!state.hudVisible && (code === KEYS.ENTER || code === KEYS.UP || code === KEYS.DOWN || code === KEYS.LEFT || code === KEYS.RIGHT)) {
          ev.preventDefault();
          showHud(true);
          return;
        }
        showHud(false);
      } else {
        if (code === KEYS.GREEN) { ev.preventDefault(); showToast('Atualizando lista M3U...'); syncAllData(); return; }
        if (code === KEYS.YELLOW) { ev.preventDefault(); switchView('search', true); return; }
      }

      if (code === KEYS.LEFT) { if (!inInput) { ev.preventDefault(); moveFocus('left'); } }
      else if (code === KEYS.RIGHT) { if (!inInput) { ev.preventDefault(); moveFocus('right'); } }
      else if (code === KEYS.UP) { ev.preventDefault(); moveFocus('up'); }
      else if (code === KEYS.DOWN) { ev.preventDefault(); moveFocus('down'); }
      else if (code === KEYS.ENTER) {
        if (inInput && document.activeElement.id === 'searchInput') {
          ev.preventDefault();
          runSearch();
        } else if (!inInput) {
          ev.preventDefault();
          activateElement(state.focusedEl);
        }
      }
    });

    // Mouse / Pointer fallback (also works with Samsung Magic/Pointer & Desktop preview)
    document.addEventListener('click', function (ev) {
      var el = ev.target;
      while (el && el !== document.body) {
        if (el.classList && el.classList.contains('focusable')) {
          setFocus(el);
          activateElement(el);
          return;
        }
        el = el.parentNode;
      }
      if (state.playerOpen) showHud(true);
    });

    $('searchInput').addEventListener('input', function () {
      runSearch();
    });
  }

  // =========================================================
  // BOOT
  // =========================================================
  function init() {
    registerSamsungKeys();
    $('engineBadge').textContent = 'Motor: ' + window.TVPlayer.getEngineLabel();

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
        var pct = dur > 0 ? Math.min(100, Math.round((cur / dur) * 100)) : 0;
        $('hudProgressFill').style.width = pct + '%';
        if (cur > 0 && cur % 10 === 0) {
          state.progress[state.currentPlay.url] = {
            url: state.currentPlay.url,
            title: state.currentPlay.title,
            poster: state.currentPlay.poster || '',
            time: cur,
            duration: dur,
            updatedAt: Date.now()
          };
          saveProgress();
        }
      },
      onEnded: function () {
        if (state.playQueue && state.playIndex + 1 < state.playQueue.length) {
          showToast('Abrindo próximo episódio...');
          stepPlayer(1);
        } else {
          showToast('Reprodução finalizada.');
          showHud(true);
        }
      }
    });

    bindEvents();
    syncAllData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
