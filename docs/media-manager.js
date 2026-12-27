/* RMF PLAY — Media Manager (Streama-inspired), TMDB API, Live Sync Watching & Netflix-Style HTML5 Player
 * Criado por Robson Miranda · 100% Livre e Gratuito para todos os dispositivos
 */
(function () {
  'use strict';

  const LS_TMDB_KEY = 'rmf_tmdb_api_key';
  const LS_MEDIA_ITEMS = 'rmf_media_manager_items';
  const BROKER_URL = 'wss://broker.emqx.io:8084/mqtt';
  const SENDER_ID = 'web-' + Math.floor(100000 + Math.random() * 899999);

  const mmState = {
    tmdbKey: localStorage.getItem(LS_TMDB_KEY) || '',
    items: loadItems(),
    activeItem: null,
    subUrl: '',
    roomCode: '',
    bc: null,
    ws: null,
    wsConnected: false,
    pingTimer: null,
    applyingRemote: false,
    lastSeekEmit: 0
  };

  function $(id) { return document.getElementById(id); }

  function loadItems() {
    try {
      const raw = localStorage.getItem(LS_MEDIA_ITEMS);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  function saveItems() {
    try {
      const serializable = mmState.items.filter((x) => !x.isLocalBlob);
      localStorage.setItem(LS_MEDIA_ITEMS, JSON.stringify(serializable));
    } catch {}
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtSec(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function srtToVtt(srt) {
    return 'WEBVTT\n\n' + srt.replace(/\r+/g, '').replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
  }

  function mmToast(msg) {
    const el = $('mmStatusBar');
    if (el) el.textContent = msg;
  }

  // Minimal MQTT v3.1.1 over WebSocket helpers (same topic as Samsung TV app!)
  function utf8Bytes(str) {
    return Array.from(new TextEncoder().encode(str));
  }
  function encodeVarLen(len) {
    const out = [];
    do {
      let d = len % 128;
      len = Math.floor(len / 128);
      if (len > 0) d |= 128;
      out.push(d);
    } while (len > 0);
    return out;
  }
  function mqttStr(s) {
    const b = utf8Bytes(s);
    return [(b.length >> 8) & 0xff, b.length & 0xff, ...b];
  }
  function mqttPacket(typeByte, body) {
    return new Uint8Array([typeByte, ...encodeVarLen(body.length), ...body]).buffer;
  }

  function updateSyncUi() {
    const badge = $('mmSyncBadge');
    const urlInput = $('mmSyncShareUrl');
    if (mmState.roomCode) {
      const share = `${window.location.origin}${window.location.pathname}?sync=${encodeURIComponent(mmState.roomCode)}`;
      if (urlInput) urlInput.value = share;
      if (badge) {
        badge.textContent = mmState.wsConnected ? `Ao vivo: ${mmState.roomCode} (Online)` : `Sala: ${mmState.roomCode} (Local)`;
        badge.className = 'mm-sync-badge online';
      }
    } else {
      if (urlInput) urlInput.value = '';
      if (badge) {
        badge.textContent = 'Sync Desconectado';
        badge.className = 'mm-sync-badge';
      }
    }
  }

  function disconnectSync() {
    if (mmState.pingTimer) { clearInterval(mmState.pingTimer); mmState.pingTimer = null; }
    if (mmState.ws) { try { mmState.ws.close(); } catch {} mmState.ws = null; }
    if (mmState.bc) { try { mmState.bc.close(); } catch {} mmState.bc = null; }
    mmState.wsConnected = false;
    mmState.roomCode = '';
    updateSyncUi();
    mmToast('Live Sync Watching desconectado.');
  }

  function connectSync(code) {
    disconnectSync();
    const room = (code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || ('RMF-' + Math.floor(1000 + Math.random() * 9000));
    mmState.roomCode = room;
    if ($('mmSyncRoomInput')) $('mmSyncRoomInput').value = room;
    updateSyncUi();

    if (typeof BroadcastChannel !== 'undefined') {
      mmState.bc = new BroadcastChannel('rmfplay_sync_' + room);
      mmState.bc.onmessage = (ev) => applyRemoteSync(ev.data);
    }

    const topic = 'rmfplay/sync/' + room;
    try {
      const ws = new WebSocket(BROKER_URL, 'mqtt');
      ws.binaryType = 'arraybuffer';
      mmState.ws = ws;
      ws.onopen = () => {
        const body = [0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x3c, ...mqttStr('rmf_' + SENDER_ID)];
        ws.send(mqttPacket(0x10, body));
      };
      ws.onmessage = (ev) => {
        const data = new Uint8Array(ev.data);
        if (data.length < 2) return;
        const ptype = data[0] & 0xf0;
        if (ptype === 0x20) {
          mmState.wsConnected = true;
          updateSyncUi();
          ws.send(mqttPacket(0x82, [0x00, 0x01, ...mqttStr(topic), 0x00]));
          mmState.pingTimer = setInterval(() => {
            if (mmState.ws && mmState.ws.readyState === 1) mmState.ws.send(new Uint8Array([0xc0, 0x00]).buffer);
          }, 25000);
          mmToast(`Live Sync conectado na sala ${room}! Compartilhe o codigo com TV/celular/PC.`);
        } else if (ptype === 0x30) {
          let pos = 1, mult = 1, rem = 0, byte;
          do {
            if (pos >= data.length) return;
            byte = data[pos++];
            rem += (byte & 127) * mult;
            mult *= 128;
          } while ((byte & 128) !== 0);
          if (pos + 2 > data.length) return;
          const tLen = (data[pos] << 8) | data[pos + 1];
          pos += 2 + tLen;
          const text = new TextDecoder().decode(data.slice(pos));
          try { applyRemoteSync(JSON.parse(text)); } catch {}
        }
      };
      ws.onclose = () => {
        mmState.wsConnected = false;
        updateSyncUi();
      };
    } catch {
      mmToast(`Sala local ${room} ativa (sem WebSocket externo).`);
    }
  }

  function emitSync(action) {
    if (!mmState.roomCode || mmState.applyingRemote) return;
    const video = $('mmVideo');
    if (!video || !mmState.activeItem) return;
    const now = Date.now();
    if (action === 'seek' && now - mmState.lastSeekEmit < 250) return;
    mmState.lastSeekEmit = now;

    const payload = {
      sender: SENDER_ID,
      action,
      url: mmState.activeItem.isLocalBlob ? '' : (video.currentSrc || mmState.activeItem.url),
      title: mmState.activeItem.title || 'Video',
      sec: Math.floor(video.currentTime || 0),
      paused: video.paused,
      ts: now
    };
    if (mmState.bc) { try { mmState.bc.postMessage(payload); } catch {} }
    if (mmState.wsConnected && mmState.ws && mmState.ws.readyState === 1 && payload.url) {
      const body = [...mqttStr('rmfplay/sync/' + mmState.roomCode), ...utf8Bytes(JSON.stringify(payload))];
      try { mmState.ws.send(mqttPacket(0x30, body)); } catch {}
    }
  }

  function applyRemoteSync(msg) {
    if (!msg || msg.sender === SENDER_ID) return;
    const video = $('mmVideo');
    if (!video) return;
    mmState.applyingRemote = true;
    try {
      if (msg.url && (!mmState.activeItem || mmState.activeItem.url !== msg.url)) {
        playItem({ title: msg.title || 'Live Sync', url: msg.url, sources: [{ label: 'Padrao', url: msg.url }] }, false);
      }
      if (typeof msg.sec === 'number' && Math.abs((video.currentTime || 0) - msg.sec) > 2) {
        video.currentTime = msg.sec;
      }
      if (typeof msg.paused === 'boolean') {
        if (msg.paused && !video.paused) video.pause();
        else if (!msg.paused && video.paused) video.play().catch(() => {});
      }
      mmToast(`Sync (${msg.action}): ${msg.title || 'Video'} @ ${fmtSec(msg.sec || 0)}`);
    } finally {
      setTimeout(() => { mmState.applyingRemote = false; }, 250);
    }
  }

  // TMDB search (themoviedb.org)
  async function searchTmdb() {
    const q = ($('mmTmdbQuery').value || '').trim();
    const key = ($('mmTmdbKey').value || '').trim();
    if (!key) { mmToast('Informe sua chave gratuita da API do themoviedb.org (TMDB).'); return; }
    if (!q) { mmToast('Digite o nome de um filme ou serie para buscar.'); return; }
    mmState.tmdbKey = key;
    localStorage.setItem(LS_TMDB_KEY, key);

    const grid = $('mmTmdbResults');
    grid.innerHTML = '<div style="color:var(--text-secondary);">Buscando no TMDB...</div>';
    try {
      const resp = await fetch(`https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(key)}&language=pt-BR&query=${encodeURIComponent(q)}`);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      const results = (data.results || []).filter((r) => r.media_type === 'movie' || r.media_type === 'tv').slice(0, 8);
      if (!results.length) {
        grid.innerHTML = '<div style="color:var(--text-secondary);">Nenhum resultado encontrado no TMDB.</div>';
        return;
      }
      grid.innerHTML = results.map((r, idx) => {
        const title = r.title || r.name || 'Sem titulo';
        const year = (r.release_date || r.first_air_date || '').slice(0, 4);
        const poster = r.poster_path ? `https://image.tmdb.org/t/p/w300${r.poster_path}` : '';
        return `
          <button type="button" class="mm-tmdb-card" data-tmdb-idx="${idx}">
            ${poster ? `<img src="${esc(poster)}" alt="" />` : `<div class="mm-tmdb-noimg">🎬</div>`}
            <div class="mm-tmdb-info">
              <strong>${esc(title)}</strong>
              <span>${r.media_type === 'tv' ? 'Serie' : 'Filme'} ${year ? '· ' + year : ''} ${r.vote_average ? '· ★ ' + Number(r.vote_average).toFixed(1) : ''}</span>
            </div>
          </button>`;
      }).join('');
      grid.querySelectorAll('.mm-tmdb-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = results[Number(btn.dataset.tmdbIdx)];
          $('mmTitle').value = r.title || r.name || '';
          $('mmYear').value = (r.release_date || r.first_air_date || '').slice(0, 4);
          $('mmRating').value = r.vote_average ? Number(r.vote_average).toFixed(1) : '';
          $('mmPoster').value = r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : '';
          $('mmSynopsis').value = r.overview || '';
          $('mmKind').value = r.media_type === 'tv' ? 'series' : 'movie';
          mmToast(`Informacoes do TMDB preenchidas: ${$('mmTitle').value}!`);
        });
      });
    } catch (err) {
      grid.innerHTML = `<div style="color:#ff6b6b;">Erro ao consultar TMDB: ${esc(err.message)}</div>`;
    }
  }

  // Streama/Netflix-style HTML5 Player controller
  function attachSubtitle(fileOrUrl, label) {
    const video = $('mmVideo');
    if (!video) return;
    Array.from(video.querySelectorAll('track')).forEach((t) => t.remove());
    if (!fileOrUrl) return;
    const tr = document.createElement('track');
    tr.kind = 'subtitles';
    tr.label = label || 'Legenda';
    tr.srclang = 'pt';
    tr.src = fileOrUrl;
    tr.default = true;
    video.appendChild(tr);
    if (video.textTracks && video.textTracks[0]) video.textTracks[0].mode = 'showing';
    $('mmCcBtn').classList.add('active');
    mmToast(`Legenda carregada: ${label || 'PT-BR'}`);
  }

  function playItem(item, shouldEmit) {
    const video = $('mmVideo');
    if (!video || !item) return;
    mmState.activeItem = item;
    $('mmNowPlayingTitle').textContent = item.title || 'Reproduzindo';
    $('mmNowPlayingMeta').textContent = [item.year, item.rating ? '★ ' + item.rating : '', item.kind === 'series' ? 'Serie' : 'Filme'].filter(Boolean).join(' · ') || 'RMF PLAY Streama Player';

    const sel = $('mmQualitySelect');
    const sources = (item.sources && item.sources.length) ? item.sources : [{ label: 'Auto', url: item.url }];
    sel.innerHTML = sources.map((s, i) => `<option value="${i}">${esc(s.label)}</option>`).join('');
    loadSourceUrl(sources[0].url, item.poster || '');

    if (item.subtitleUrl) attachSubtitle(item.subtitleUrl, 'Legenda');
    if (shouldEmit !== false) emitSync('load');
  }

  function loadSourceUrl(url, poster) {
    const video = $('mmVideo');
    if (!video) return;
    if (poster) video.poster = poster;
    if (window.mmHls) { try { window.mmHls.destroy(); } catch {} window.mmHls = null; }
    if (/\.m3u8(\?|$)/i.test(url) && window.Hls && window.Hls.isSupported()) {
      window.mmHls = new window.Hls();
      window.mmHls.loadSource(url);
      window.mmHls.attachMedia(video);
      window.mmHls.on(window.Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}));
    } else {
      video.src = url;
      video.play().catch(() => {});
    }
  }

  function renderLibrary() {
    const list = $('mmLibraryList');
    if (!list) return;
    if (!mmState.items.length) {
      list.innerHTML = '<div style="color:var(--text-secondary);padding:12px;">Arraste arquivos de video (.mp4/.webm/.mkv) acima ou adicione pelo TMDB + URL.</div>';
      return;
    }
    list.innerHTML = mmState.items.map((it, idx) => `
      <div class="mm-lib-card">
        <div class="mm-lib-thumb">${it.poster ? `<img src="${esc(it.poster)}" alt="" />` : '<span>🎬</span>'}</div>
        <div class="mm-lib-body">
          <strong>${esc(it.title)}</strong>
          <span>${it.isLocalBlob ? 'Arquivo local' : esc(it.url.slice(0, 48))}${it.year ? ' · ' + esc(it.year) : ''}${it.rating ? ' · ★ ' + esc(it.rating) : ''}</span>
        </div>
        <div class="mm-lib-actions">
          <button type="button" class="btn btn-primary btn-sm" data-mm-play="${idx}">▶ Assistir</button>
          <button type="button" class="btn btn-secondary btn-sm" data-mm-del="${idx}">🗑</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('[data-mm-play]').forEach((b) => {
      b.addEventListener('click', () => playItem(mmState.items[Number(b.dataset.mmPlay)], true));
    });
    list.querySelectorAll('[data-mm-del]').forEach((b) => {
      b.addEventListener('click', () => {
        mmState.items.splice(Number(b.dataset.mmDel), 1);
        saveItems();
        renderLibrary();
      });
    });
  }

  function handleDroppedFiles(fileList) {
    Array.from(fileList || []).forEach((file) => {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ext === 'vtt' || ext === 'srt') {
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '');
          const vtt = ext === 'srt' ? srtToVtt(text) : text;
          const blobUrl = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }));
          mmState.subUrl = blobUrl;
          attachSubtitle(blobUrl, file.name);
        };
        reader.readAsText(file);
      } else if (['mp4', 'webm', 'mkv', 'mov', 'm4v'].includes(ext) || file.type.startsWith('video/')) {
        const url = URL.createObjectURL(file);
        const item = {
          id: 'local-' + Date.now(),
          title: file.name.replace(/\.[^.]+$/, ''),
          url,
          sources: [{ label: 'Local (' + ext.toUpperCase() + ')', url }],
          isLocalBlob: true,
          kind: 'movie'
        };
        mmState.items.unshift(item);
        renderLibrary();
        playItem(item, false);
        mmToast(`Video local pronto no player: ${item.title}`);
      }
    });
  }

  function bindMediaManager() {
    if (!$('view-media-manager')) return;
    if ($('mmTmdbKey')) $('mmTmdbKey').value = mmState.tmdbKey;

    const drop = $('mmDropZone');
    const fileInput = $('mmFileInput');
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('dragover'); handleDroppedFiles(e.dataTransfer.files); });
    drop.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => handleDroppedFiles(fileInput.files));

    $('mmTmdbSearchBtn').addEventListener('click', searchTmdb);
    $('mmTmdbQuery').addEventListener('keydown', (e) => { if (e.key === 'Enter') searchTmdb(); });

    $('mmAddItemBtn').addEventListener('click', () => {
      const title = ($('mmTitle').value || '').trim();
      const url = ($('mmUrl').value || '').trim();
      if (!title || !url) { mmToast('Preencha pelo menos Titulo e URL do video.'); return; }
      const url720 = ($('mmUrl720').value || '').trim();
      const sources = [{ label: 'Principal (HD)', url }];
      if (url720) sources.push({ label: 'Alternativo (720p/SD)', url: url720 });
      const item = {
        id: 'mm-' + Date.now(),
        title,
        kind: $('mmKind').value || 'movie',
        year: ($('mmYear').value || '').trim(),
        rating: ($('mmRating').value || '').trim(),
        poster: ($('mmPoster').value || '').trim(),
        synopsis: ($('mmSynopsis').value || '').trim(),
        url,
        sources,
        subtitleUrl: mmState.subUrl || ''
      };
      mmState.items.unshift(item);
      saveItems();
      renderLibrary();
      playItem(item, true);
      mmToast(`Adicionado ao Media Manager: ${title}`);
    });

    // Live Sync buttons
    $('mmSyncCreateBtn').addEventListener('click', () => connectSync('RMF-' + Math.floor(1000 + Math.random() * 9000)));
    $('mmSyncJoinBtn').addEventListener('click', () => connectSync($('mmSyncRoomInput').value));
    $('mmSyncLeaveBtn').addEventListener('click', disconnectSync);
    $('mmSyncCopyBtn').addEventListener('click', () => {
      const u = $('mmSyncShareUrl').value;
      if (u && navigator.clipboard) {
        navigator.clipboard.writeText(u).then(() => mmToast('Link da sala copiado!')).catch(() => {});
      }
    });

    // Netflix-style Streama HTML5 Player controls
    const video = $('mmVideo');
    const playBtn = $('mmPlayBtn');
    const seekBar = $('mmSeekBar');
    const timeLbl = $('mmTimeLbl');

    playBtn.addEventListener('click', () => {
      if (video.paused) { video.play().catch(() => {}); }
      else { video.pause(); }
    });
    $('mmRewBtn').addEventListener('click', () => { video.currentTime = Math.max(0, (video.currentTime || 0) - 10); emitSync('seek'); });
    $('mmFwdBtn').addEventListener('click', () => { video.currentTime = Math.min(video.duration || 0, (video.currentTime || 0) + 10); emitSync('seek'); });
    $('mmVolSlider').addEventListener('input', (e) => { video.volume = Number(e.target.value); video.muted = false; });
    $('mmMuteBtn').addEventListener('click', () => { video.muted = !video.muted; $('mmMuteBtn').textContent = video.muted ? '🔇' : '🔊'; });
    $('mmCcBtn').addEventListener('click', () => {
      if (video.textTracks && video.textTracks[0]) {
        const show = video.textTracks[0].mode !== 'showing';
        video.textTracks[0].mode = show ? 'showing' : 'hidden';
        $('mmCcBtn').classList.toggle('active', show);
      } else {
        $('mmSubInput').click();
      }
    });
    $('mmSubInput').addEventListener('change', (e) => handleDroppedFiles(e.target.files));
    $('mmQualitySelect').addEventListener('change', (e) => {
      if (!mmState.activeItem) return;
      const src = (mmState.activeItem.sources || [])[Number(e.target.value)];
      if (!src) return;
      const pos = video.currentTime || 0;
      const wasPaused = video.paused;
      loadSourceUrl(src.url, mmState.activeItem.poster);
      video.addEventListener('loadedmetadata', function onMeta() {
        video.removeEventListener('loadedmetadata', onMeta);
        video.currentTime = pos;
        if (wasPaused) video.pause();
      });
    });
    $('mmFsBtn').addEventListener('click', () => {
      const wrap = $('mmPlayerWrap');
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {});
    });

    seekBar.addEventListener('input', () => {
      if (isFinite(video.duration)) {
        video.currentTime = (Number(seekBar.value) / 1000) * video.duration;
        emitSync('seek');
      }
    });

    video.addEventListener('play', () => { playBtn.textContent = '⏸'; emitSync('play'); });
    video.addEventListener('pause', () => { playBtn.textContent = '▶'; emitSync('pause'); });
    video.addEventListener('seeked', () => emitSync('seek'));
    video.addEventListener('timeupdate', () => {
      const cur = video.currentTime || 0;
      const dur = isFinite(video.duration) ? video.duration : 0;
      if (dur > 0) seekBar.value = Math.round((cur / dur) * 1000);
      timeLbl.textContent = `${fmtSec(cur)} / ${fmtSec(dur)}`;
    });

    // Auto-join room if ?sync=CODE is in the URL
    const params = new URLSearchParams(window.location.search);
    if (params.get('sync')) connectSync(params.get('sync'));

    renderLibrary();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindMediaManager);
  else bindMediaManager();
})();

/* === UNIFIED NUVIO-STYLE INTEGRATIONS (TMDB ENRICHMENT + MDBLIST RATINGS) === */
(function () {
  'use strict';

  const LS_INTEG = 'rmf_integrations_v1';
  const LS_TMDB_KEY = 'rmf_tmdb_api_key';
  const MDB_LABELS = {
    imdb: 'IMDb', tomatoes: 'RT', popcorn: 'Público',
    metacritic: 'MC', metacriticuser: 'MC User',
    trakt: 'Trakt', letterboxd: 'Letterboxd', tmdb: 'TMDB'
  };

  const defaults = {
    useTmdb: false,
    tmdbKey: localStorage.getItem(LS_TMDB_KEY) || '',
    tmdbLang: 'pt-BR',
    tmdbPoster: true,
    tmdbSynopsis: true,
    tmdbExtras: true,
    useMdblist: false,
    mdblistKey: '',
    mdbAverage: true,
    mdbPercent: false,
    mdbProviders: {
      imdb: true, tomatoes: true, popcorn: true,
      metacritic: true, metacriticuser: true,
      trakt: true, letterboxd: true, tmdb: true
    }
  };

  const cache = { tmdb: {}, mdb: {} };
  let cfg = loadCfg();
  let lastDetailTitle = '';

  function $(id) { return document.getElementById(id); }

  function loadCfg() {
    try {
      const raw = localStorage.getItem(LS_INTEG);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        ...defaults,
        ...parsed,
        mdbProviders: { ...defaults.mdbProviders, ...(parsed.mdbProviders || {}) }
      };
    } catch { return { ...defaults }; }
  }

  function saveCfg() {
    try {
      localStorage.setItem(LS_INTEG, JSON.stringify(cfg));
      localStorage.setItem(LS_TMDB_KEY, cfg.tmdbKey || '');
      const mmKey = $('mmTmdbKey');
      if (mmKey && mmKey.value !== (cfg.tmdbKey || '')) mmKey.value = cfg.tmdbKey || '';
    } catch {}
  }

  function status(msg) {
    const el = $('webIntegStatus');
    if (el) el.textContent = msg;
  }

  function ratingClass(score) {
    if (score >= 61) return 'pos';
    if (score >= 40) return 'mid';
    return 'neg';
  }

  function buildRatingsHtml(data) {
    const ratings = (data && data.ratings) ? data.ratings : [];
    let html = '', sum = 0, count = 0;
    for (const r of ratings) {
      if (!r || !r.source) continue;
      const src = String(r.source).toLowerCase();
      if (cfg.mdbProviders[src] === false || !MDB_LABELS[src]) continue;
      const val = r.value;
      if (val === null || val === undefined || val === 0) continue;
      let score = typeof r.score === 'number' ? r.score : null;
      if (score === null) {
        if (src === 'imdb' || src === 'tmdb' || src === 'metacriticuser') score = val * 10;
        else if (src === 'letterboxd') score = val * 20;
        else score = val;
      }
      sum += score;
      count++;
      const disp = cfg.mdbPercent
        ? Math.round(score) + '%'
        : (['tomatoes', 'popcorn', 'metacritic', 'trakt'].includes(src) ? Math.round(score) + '%' : String(val));
      html += `<span class="rating-pill ${ratingClass(score)}"><span class="rp-src">${MDB_LABELS[src]}</span><span>${disp}</span></span>`;
    }
    if (cfg.mdbAverage && count > 1) {
      const avg = Math.round(sum / count);
      html = `<span class="rating-pill avg ${ratingClass(avg)}"><span class="rp-src">Média</span><span>${avg}%</span></span>` + html;
    }
    return html;
  }

  async function fetchRatingsFor(title, kind, tmdbId, imdbId) {
    if (!cfg.useMdblist || !cfg.mdblistKey) return null;
    const mType = kind === 'series' ? 'show' : 'movie';
    const cKey = `${mType}:${imdbId || tmdbId || title.toLowerCase()}`;
    if (cache.mdb[cKey]) return cache.mdb[cKey];

    try {
      if (imdbId && /^tt\d+/i.test(imdbId)) {
        const ri = await fetch(`https://api.mdblist.com/imdb/${mType}/${encodeURIComponent(imdbId)}?apikey=${encodeURIComponent(cfg.mdblistKey)}`);
        if (ri.ok) {
          const di = await ri.json();
          if (di && di.ratings) { cache.mdb[cKey] = di; return di; }
        }
      }
      if (tmdbId) {
        const resp = await fetch(`https://api.mdblist.com/tmdb/${mType}/${encodeURIComponent(tmdbId)}?apikey=${encodeURIComponent(cfg.mdblistKey)}`);
        if (!resp.ok) return null;
        const data = await resp.json();
        if (data && data.ratings) { cache.mdb[cKey] = data; return data; }
      }
      const clean = title.replace(/\([^)]*\)/g, '').replace(/\s+\d{4}$/, '').trim();
      const sr = await fetch(`https://mdblist.com/api/?apikey=${encodeURIComponent(cfg.mdblistKey)}&s=${encodeURIComponent(clean)}&m=${mType}`);
      if (!sr.ok) return null;
      const sdata = await sr.json();
      const hit = sdata && sdata.search && sdata.search[0];
      if (!hit || !hit.imdbid) return null;
      const r2 = await fetch(`https://api.mdblist.com/imdb/${mType}/${encodeURIComponent(hit.imdbid)}?apikey=${encodeURIComponent(cfg.mdblistKey)}`);
      if (!r2.ok) return null;
      const d2 = await r2.json();
      if (d2 && d2.ratings) { cache.mdb[cKey] = d2; return d2; }
    } catch {}
    return null;
  }

  async function enrichDetailView(container) {
    const titleEl = container.querySelector('h1, h2, .detail-title');
    if (!titleEl) return;
    const title = (titleEl.textContent || '').trim();
    if (!title || title === lastDetailTitle) return;
    lastDetailTitle = title;

    let bar = container.querySelector('.web-detail-ratings');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'ratings-bar web-detail-ratings';
      bar.style.margin = '10px 0';
      titleEl.insertAdjacentElement('afterend', bar);
    }
    bar.innerHTML = '';

    const clean = title.replace(/\([^)]*\)/g, '').replace(/\s+\d{4}$/, '').trim();
    const isSeries = /temporada|epis[oó]dio|s[eé]rie/i.test(container.textContent || '');
    const kind = isSeries ? 'series' : 'movie';
    const imdbHolder = container.querySelector('[data-imdb-id]');
    const imdbId = imdbHolder ? (imdbHolder.getAttribute('data-imdb-id') || '') : '';
    let tmdbId = null;

    if (cfg.useTmdb && cfg.tmdbKey) {
      try {
        const ep = isSeries ? 'tv' : 'movie';
        const cKey = `${ep}:${clean.toLowerCase()}:${cfg.tmdbLang}`;
        let item = cache.tmdb[cKey];
        if (!item) {
          const resp = await fetch(`https://api.themoviedb.org/3/search/${ep}?api_key=${encodeURIComponent(cfg.tmdbKey)}&language=${encodeURIComponent(cfg.tmdbLang)}&query=${encodeURIComponent(clean)}`);
          if (resp.ok) {
            const data = await resp.json();
            item = data && data.results && data.results[0];
            if (item) cache.tmdb[cKey] = item;
          }
        }
        if (item) {
          tmdbId = item.id;
          if (cfg.tmdbPoster && item.poster_path) {
            const img = container.querySelector('img');
            if (img) img.src = `https://image.tmdb.org/t/p/w500${item.poster_path}`;
          }
          if (cfg.tmdbSynopsis && item.overview) {
            const p = container.querySelector('p');
            if (p) p.textContent = item.overview;
          }
        }
      } catch {}
    }

    const mdbData = await fetchRatingsFor(title, kind, tmdbId, imdbId);
    if (mdbData) bar.innerHTML = buildRatingsHtml(mdbData);
  }

  function bindIntegrationsUi() {
    if ($('webTmdbEnabled')) $('webTmdbEnabled').checked = !!cfg.useTmdb;
    if ($('webTmdbKey')) $('webTmdbKey').value = cfg.tmdbKey || '';
    if ($('webTmdbLang')) $('webTmdbLang').value = cfg.tmdbLang || 'pt-BR';
    if ($('webTmdbPoster')) $('webTmdbPoster').checked = cfg.tmdbPoster !== false;
    if ($('webTmdbSynopsis')) $('webTmdbSynopsis').checked = cfg.tmdbSynopsis !== false;
    if ($('webTmdbExtras')) $('webTmdbExtras').checked = cfg.tmdbExtras !== false;

    if ($('webMdbEnabled')) $('webMdbEnabled').checked = !!cfg.useMdblist;
    if ($('webMdbKey')) $('webMdbKey').value = cfg.mdblistKey || '';
    if ($('webMdbAverage')) $('webMdbAverage').checked = cfg.mdbAverage !== false;
    if ($('webMdbPercent')) $('webMdbPercent').checked = !!cfg.mdbPercent;

    document.querySelectorAll('#webMdbProviders input[data-wmdb]').forEach((cb) => {
      cb.checked = cfg.mdbProviders[cb.dataset.wmdb] !== false;
      cb.addEventListener('change', () => {
        cfg.mdbProviders[cb.dataset.wmdb] = cb.checked;
        saveCfg();
        status('Provedores MDBList atualizados!');
      });
    });

    const syncChecks = [
      ['webTmdbEnabled', 'useTmdb'], ['webTmdbPoster', 'tmdbPoster'],
      ['webTmdbSynopsis', 'tmdbSynopsis'], ['webTmdbExtras', 'tmdbExtras'],
      ['webMdbEnabled', 'useMdblist'], ['webMdbAverage', 'mdbAverage'],
      ['webMdbPercent', 'mdbPercent']
    ];
    syncChecks.forEach(([id, key]) => {
      const el = $(id);
      if (el) el.addEventListener('change', () => { cfg[key] = el.checked; saveCfg(); });
    });

    if ($('webTmdbLang')) {
      $('webTmdbLang').addEventListener('change', (e) => {
        cfg.tmdbLang = e.target.value;
        cache.tmdb = {};
        saveCfg();
      });
    }
    if ($('webSaveTmdbBtn')) {
      $('webSaveTmdbBtn').addEventListener('click', () => {
        cfg.tmdbKey = ($('webTmdbKey').value || '').trim();
        cfg.useTmdb = !!cfg.tmdbKey;
        if ($('webTmdbEnabled')) $('webTmdbEnabled').checked = cfg.useTmdb;
        cache.tmdb = {};
        saveCfg();
        status(cfg.tmdbKey ? 'TMDB salvo e ativado!' : 'Chave TMDB removida.');
      });
    }
    if ($('webSaveMdbBtn')) {
      $('webSaveMdbBtn').addEventListener('click', () => {
        cfg.mdblistKey = ($('webMdbKey').value || '').trim();
        cfg.useMdblist = !!cfg.mdblistKey;
        if ($('webMdbEnabled')) $('webMdbEnabled').checked = cfg.useMdblist;
        cache.mdb = {};
        saveCfg();
        status(cfg.mdblistKey ? 'MDBList salvo e ativado!' : 'Chave MDBList removida.');
      });
    }

    // Auto-enrich #view-detail when opened in the web panel
    const detailPanel = $('view-detail');
    if (detailPanel && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(() => {
        if (detailPanel.classList.contains('active')) {
          enrichDetailView(detailPanel);
        } else {
          lastDetailTitle = '';
        }
      });
      obs.observe(detailPanel, { attributes: true, childList: true, subtree: true });
    }

    // Also show MDBList ratings inside Media Manager when a title plays
    const mmTitleEl = $('mmNowPlayingTitle');
    if (mmTitleEl && typeof MutationObserver !== 'undefined') {
      const obs2 = new MutationObserver(async () => {
        const bar = $('mmSelectedRatings');
        const t = (mmTitleEl.textContent || '').trim();
        if (!bar || !t || t === 'Streama Player (HTML5)') return;
        const mdb = await fetchRatingsFor(t, 'movie', null);
        if (mdb) bar.innerHTML = buildRatingsHtml(mdb);
      });
      obs2.observe(mmTitleEl, { childList: true, characterData: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindIntegrationsUi);
  else bindIntegrationsUi();
})();
