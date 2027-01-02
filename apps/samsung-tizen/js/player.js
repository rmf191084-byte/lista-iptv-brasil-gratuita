/* RMF PLAY v3.8 - Samsung Tizen Native AVPlay + HTML5/HLS Dual Player Engine (100% ES5 safe) */
(function (global) {
  'use strict';

  var hasAVPlay = false;
  try {
    hasAVPlay = !!(global.webapis && global.webapis.avplay);
  } catch (e) {
    hasAVPlay = false;
  }

  var hlsInstance = null;
  var isPaused = false;
  var aspectMode = 0; // 0 = Original, 1 = Preencher (cover), 2 = Esticar (fill)
  var bufferSec = 6;
  var hwDecode = true;
  var liveEngine = 'native';
  var vodEngine = 'native';
  var streamFormat = 'auto';
  var activeEngine = 'html5';
  var activeMode = 'hidden';
  var activeIsVod = false;
  var currentUrl = '';
  var currentDurationMs = 0;
  var currentTimeMs = 0;
  var currentVolume = 100;
  var isMuted = false;
  var currentRect = { x: 0, y: 0, w: 1920, h: 1080 };
  var lastLogicalRect = null;
  var callbacks = {};
  var wasSuspendedByVisibility = false;
  var fallbackTried = false;
  var lastPlayArgs = null;
  var hasStartedPlaying = false;
  var TV_USER_AGENT = 'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.31 Safari/537.36';

  function tryCrossEngineFallback(reason) {
    if (fallbackTried || !lastPlayArgs || !currentUrl) return false;
    fallbackTried = true;
    var args = lastPlayArgs;
    if (activeEngine === 'native') {
      safeAvClose();
      notify('onStatus', 'Tentando player alternativo (HLS)...', true);
      playWithHtml5(args.url, args.startSec, args.mode, args.rect);
      return true;
    }
    if (activeEngine === 'html5' && hasAVPlay) {
      safeHtml5Stop();
      notify('onStatus', 'Tentando player nativo (AVPlay)...', true);
      playWithAVPlay(args.url, args.startSec, args.mode, args.rect);
      return true;
    }
    return false;
  }

  function getVideoEl() { return document.getElementById('html5-video'); }
  function getAvObj() { return document.getElementById('av-player'); }
  function getStageEl() { return document.getElementById('playerStage'); }

  function notify(name, arg1, arg2) {
    if (callbacks && typeof callbacks[name] === 'function') {
      try { callbacks[name](arg1, arg2); } catch (e) {}
    }
  }

  function langScorePt(str) {
    var s = String(str || '').toLowerCase();
    if (!s) return 0;
    if (/(pob|pt[-_\s]?br|ptbr|brazil|brasil|dublado|\bdub\b)/.test(s)) return 2;
    if (/(\bpor\b|\bpt\b|pt[-_\s]?pt|portug)/.test(s)) return 1;
    return 0;
  }

  function friendlyLang(code, fallback) {
    var raw = String(code || '').replace(/^\s+|\s+$/g, '');
    var s = raw.toLowerCase();
    if (!s) return fallback || 'Faixa';
    if (/(pob|pt[-_\s]?br|ptbr|brazil|brasil)/.test(s)) return 'Portugues (BR)';
    if (/(^por$|^pt$|pt[-_\s]?pt|portug)/.test(s)) return 'Portugues';
    if (/(^eng$|^en$|english|ingles)/.test(s)) return 'Ingles';
    if (/(^spa$|^es$|spanish|espanol|espanhol)/.test(s)) return 'Espanhol';
    if (/(^fre$|^fra$|^fr$|french|frances)/.test(s)) return 'Frances';
    if (/(^ita$|^it$|italian|italiano)/.test(s)) return 'Italiano';
    if (/(^ger$|^deu$|^de$|german|alemao)/.test(s)) return 'Alemao';
    if (/(^jpn$|^ja$|japanese|japones)/.test(s)) return 'Japones';
    if (/(^kor$|^ko$|korean|coreano)/.test(s)) return 'Coreano';
    return raw.length <= 18 ? raw : (fallback || raw.slice(0, 18));
  }

  function normRect(rect) {
    var vw = window.innerWidth || 1920;
    var vh = window.innerHeight || 1080;
    if (!rect || !rect.w || !rect.h) {
      return { x: 0, y: 0, w: 1920, h: 1080, cssX: 0, cssY: 0, cssW: vw, cssH: vh };
    }
    var sx = 1920 / vw;
    var sy = 1080 / vh;
    var x = Math.max(0, Math.round(rect.x * sx));
    var y = Math.max(0, Math.round(rect.y * sy));
    var w = Math.max(16, Math.round(rect.w * sx));
    var h = Math.max(16, Math.round(rect.h * sy));
    if (x + w > 1920) w = Math.max(16, 1920 - x);
    if (y + h > 1080) h = Math.max(16, 1080 - y);
    return {
      x: x,
      y: y,
      w: w,
      h: h,
      cssX: Math.round(rect.x),
      cssY: Math.round(rect.y),
      cssW: Math.round(rect.w),
      cssH: Math.round(rect.h)
    };
  }

  function getAspectClass() {
    if (aspectMode === 1) return 'player-surface zoom-fill';
    if (aspectMode === 2) return 'player-surface zoom-stretch';
    return 'player-surface';
  }

  function getAspectLabel() {
    if (aspectMode === 1) return 'Preencher';
    if (aspectMode === 2) return 'Esticar';
    return 'Original';
  }

  function readVideoResolution() {
    if (activeEngine === 'native' && hasAVPlay) {
      try {
        var info = global.webapis.avplay.getCurrentStreamInfo() || [];
        for (var i = 0; i < info.length; i++) {
          if (info[i] && info[i].type === 'VIDEO') {
            var extra = {};
            try { extra = JSON.parse(info[i].extra_info || '{}'); } catch (e) {}
            var aw = parseInt(extra.Width || extra.width || 0, 10);
            var ah = parseInt(extra.Height || extra.height || 0, 10);
            if (aw > 0 && ah > 0) return aw + 'x' + ah;
          }
        }
      } catch (e) {}
      return '';
    }
    var vid = getVideoEl();
    if (vid && vid.videoWidth > 0 && vid.videoHeight > 0) {
      return vid.videoWidth + 'x' + vid.videoHeight;
    }
    if (hlsInstance && hlsInstance.levels && hlsInstance.levels.length > 0) {
      var lvIdx = hlsInstance.currentLevel;
      if (lvIdx < 0 && hlsInstance.loadLevel >= 0) lvIdx = hlsInstance.loadLevel;
      var lv = lvIdx >= 0 ? hlsInstance.levels[lvIdx] : null;
      if (lv && lv.width > 0 && lv.height > 0) {
        return lv.width + 'x' + lv.height;
      }
    }
    return '';
  }

  function setAvDisplayMethod(av) {
    try {
      av.setDisplayMethod(aspectMode === 0 ? 'PLAYER_DISPLAY_MODE_AUTO_ASPECT_RATIO' : 'PLAYER_DISPLAY_MODE_FULL_SCREEN');
    } catch (e) {
      try {
        av.setDisplayMethod(aspectMode === 0 ? 'PLAYER_DISPLAY_MODE_LETTER_BOX' : 'PLAYER_DISPLAY_MODE_FULL_SCREEN');
      } catch (e2) {}
    }
  }

  function applySurfaceBounds(mode, rect) {
    activeMode = mode || 'fullscreen';
    if (activeMode === 'preview' && rect) {
      lastLogicalRect = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    }
    var avObj = getAvObj();
    var vid = getVideoEl();
    var stage = getStageEl();
    var r = (activeMode === 'preview')
      ? normRect(rect || lastLogicalRect)
      : { x: 0, y: 0, w: 1920, h: 1080, cssX: 0, cssY: 0, cssW: 0, cssH: 0 };
    currentRect = { x: r.x, y: r.y, w: r.w, h: r.h };

    if (stage) {
      if (activeMode === 'preview') stage.className = 'player-stage mode-preview';
      else if (activeMode === 'fullscreen') stage.className = 'player-stage mode-fullscreen';
      else stage.className = 'player-stage';
    }

    // CRITICAL FIX (Samsung Tizen AVPlay):
    // Always keep <object id="av-player"> anchored at 0,0,100%,100%.
    // Shifting its CSS left/top DOUBLE-OFFSETS the hardware plane and crops the video into a corner!
    if (avObj) {
      avObj.style.left = '0px';
      avObj.style.top = '0px';
      avObj.style.width = '100%';
      avObj.style.height = '100%';
    }

    // HTML5 <video> DOES use CSS left/top/width/height to align inside #livePreviewBox.
    if (vid) {
      if (activeMode === 'preview') {
        vid.style.left = r.cssX + 'px';
        vid.style.top = r.cssY + 'px';
        vid.style.width = r.cssW + 'px';
        vid.style.height = r.cssH + 'px';
      } else {
        vid.style.left = '0px';
        vid.style.top = '0px';
        vid.style.width = '100%';
        vid.style.height = '100%';
      }
    }

    if (activeEngine === 'native' && hasAVPlay) {
      try {
        var st = global.webapis.avplay.getState();
        if (st !== 'NONE') {
          global.webapis.avplay.setDisplayRect(r.x, r.y, r.w, r.h);
          setAvDisplayMethod(global.webapis.avplay);
        }
      } catch (e) {}
    }
  }

  function shouldUseAVPlay(isVod) {
    if (!hasAVPlay) return false;
    var pref = isVod ? vodEngine : liveEngine;
    if (pref === 'html5') return false;
    if (pref === 'native') return true;
    return hwDecode !== false;
  }

  function safeAvClose() {
    if (!hasAVPlay) return;
    try {
      var st = global.webapis.avplay.getState();
      if (st !== 'NONE' && st !== 'IDLE') global.webapis.avplay.stop();
    } catch (e) {}
    try { global.webapis.avplay.close(); } catch (e) {}
  }

  var html5TrackCleanups = [];
  var html5TrackAddFn = null;
  var html5TrackRetryTimer = null;

  function detachHtml5TrackBridge() {
    if (html5TrackRetryTimer) {
      clearTimeout(html5TrackRetryTimer);
      html5TrackRetryTimer = null;
    }
    var vid = getVideoEl();
    if (vid && vid.textTracks && html5TrackAddFn) {
      try { vid.textTracks.removeEventListener('addtrack', html5TrackAddFn); } catch (e) {}
    }
    html5TrackAddFn = null;
    for (var i = 0; i < html5TrackCleanups.length; i++) {
      try { html5TrackCleanups[i](); } catch (e) {}
    }
    html5TrackCleanups = [];
  }

  function attachHtml5TrackBridge(targetIdx) {
    detachHtml5TrackBridge();
    var vid = getVideoEl();
    if (!vid || !vid.textTracks) return;

    function hookTrack(tt) {
      if (!tt || (tt.kind && tt.kind !== 'subtitles' && tt.kind !== 'captions')) return;
      if (tt.mode === 'disabled') return;
      if (tt.mode === 'showing') tt.mode = 'hidden';
      var onCue = function () {
        var list = tt.activeCues || [];
        var parts = [];
        for (var c = 0; c < list.length; c++) {
          if (list[c] && list[c].text) parts.push(String(list[c].text));
        }
        notify('onSubtitle', parts.join('\n'), 5000);
      };
      if (tt.addEventListener) {
        tt.addEventListener('cuechange', onCue);
        html5TrackCleanups.push(function () {
          try { tt.removeEventListener('cuechange', onCue); } catch (e) {}
        });
      }
      onCue();
    }

    function scan() {
      if (!vid || !vid.textTracks) return;
      if (hlsInstance) {
        for (var i = 0; i < vid.textTracks.length; i++) {
          hookTrack(vid.textTracks[i]);
        }
      } else if (targetIdx >= 0 && targetIdx < vid.textTracks.length) {
        for (var j = 0; j < vid.textTracks.length; j++) {
          vid.textTracks[j].mode = (j === targetIdx) ? 'hidden' : 'disabled';
        }
        hookTrack(vid.textTracks[targetIdx]);
      }
    }

    scan();
    html5TrackAddFn = function () { scan(); };
    if (vid.textTracks.addEventListener) {
      try { vid.textTracks.addEventListener('addtrack', html5TrackAddFn); } catch (e) {}
    }
    html5TrackRetryTimer = setTimeout(function () {
      html5TrackRetryTimer = null;
      scan();
    }, 250);
  }

  function safeHtml5Stop() {
    detachHtml5TrackBridge();
    var vid = getVideoEl();
    if (hlsInstance) {
      try { hlsInstance.destroy(); } catch (e) {}
      hlsInstance = null;
    }
    if (vid) {
      try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e) {}
    }
  }

  function resolveStreamUrl(url) {
    var out = String(url || '');
    if (!out) return out;
    if (streamFormat === 'hls' && /\.ts(\?|$)/i.test(out)) {
      out = out.replace(/\.ts(\?|$)/i, '.m3u8$1');
    } else if (streamFormat === 'ts' && /\.m3u8(\?|$)/i.test(out) && /get\.php|live/i.test(out)) {
      out = out.replace(/\.m3u8(\?|$)/i, '.ts$1');
    }
    return out;
  }

  function applyTvVolume(vol) {
    currentVolume = Math.max(0, Math.min(100, Math.round(vol)));
    var vid = getVideoEl();
    if (vid) {
      vid.volume = isMuted ? 0 : (currentVolume / 100);
      vid.muted = isMuted;
    }
    try {
      if (global.tizen && global.tizen.tvaudiocontrol) {
        if (typeof global.tizen.tvaudiocontrol.setVolume === 'function') {
          global.tizen.tvaudiocontrol.setVolume(currentVolume);
        }
        if (typeof global.tizen.tvaudiocontrol.setMute === 'function') {
          global.tizen.tvaudiocontrol.setMute(isMuted);
        }
      }
    } catch (e) {}
  }

  function playWithAVPlay(url, startSec, mode, rect) {
    activeEngine = 'native';
    var avObj = getAvObj();
    var vid = getVideoEl();
    if (vid) vid.className = 'player-surface hidden';
    if (avObj) avObj.className = 'player-surface';

    safeHtml5Stop();
    safeAvClose();
    isPaused = false;
    currentTimeMs = 0;
    currentDurationMs = 0;

    applySurfaceBounds(mode, rect);

    try {
      var av = global.webapis.avplay;
      av.open(url);
      try { av.setStreamingProperty('USER_AGENT', TV_USER_AGENT); } catch (e) {}
      try {
        av.setDisplayRect(currentRect.x, currentRect.y, currentRect.w, currentRect.h);
      } catch (e) {
        try { av.setDisplayRect(0, 0, 1920, 1080); } catch (e2) {}
      }
      setAvDisplayMethod(av);
      try {
        av.setBufferingParam('PLAYER_BUFFER_FOR_PLAY', 'PLAYER_BUFFER_SIZE_IN_SECOND', bufferSec);
      } catch (e) {}
      try {
        av.setBufferingParam('PLAYER_BUFFER_FOR_RESUME', 'PLAYER_BUFFER_SIZE_IN_SECOND', Math.max(2, Math.floor(bufferSec / 2)));
      } catch (e) {}

      av.setListener({
        onbufferingstart: function () { notify('onStatus', 'Carregando stream...', true); },
        onbufferingprogress: function (pct) { notify('onStatus', 'Carregando ' + pct + '%...', true); },
        onbufferingcomplete: function () {
          hasStartedPlaying = true;
          notify('onStatus', '', false);
          try {
            currentDurationMs = av.getDuration() || 0;
            av.setDisplayRect(currentRect.x, currentRect.y, currentRect.w, currentRect.h);
          } catch (e) {}
          notify('onResolution', readVideoResolution());
        },
        oncurrentplaytime: function (ms) {
          hasStartedPlaying = true;
          currentTimeMs = ms || 0;
          notify('onTime', Math.floor(currentTimeMs / 1000), Math.floor(currentDurationMs / 1000));
          notify('onTimeMs', currentTimeMs, currentDurationMs);
        },
        onsubtitlechange: function (duration, text) {
          notify('onSubtitle', text || '', duration || 4500);
        },
        onstreamcompleted: function () { notify('onEnded'); },
        onerror: function (errType) {
          if (currentUrl !== url) return;
          if (!hasStartedPlaying && tryCrossEngineFallback(errType)) return;
          notify('onError', 'Sinal indisponivel na origem (' + errType + '). Pressione CH+/CH- para outro canal.');
        }
      });

      av.prepareAsync(function () {
        if (currentUrl !== url) return;
        try {
          currentDurationMs = av.getDuration() || 0;
          if (startSec && startSec > 5 && currentDurationMs > 0) {
            try { av.seekTo(startSec * 1000); } catch (e) {}
          }
          // Re-apply display rect and aspect after prepareAsync completes
          av.setDisplayRect(currentRect.x, currentRect.y, currentRect.w, currentRect.h);
          setAvDisplayMethod(av);
          av.play();
          notify('onStatus', '', false);
          notify('onReady');
          notify('onResolution', readVideoResolution());
          setTimeout(function () {
            if (currentUrl === url) {
              notify('onTracksReady');
              notify('onResolution', readVideoResolution());
            }
          }, 900);
          setTimeout(function () {
            if (currentUrl === url) {
              notify('onTracksReady');
              notify('onResolution', readVideoResolution());
            }
          }, 2600);
        } catch (e) {
          if (!hasStartedPlaying && tryCrossEngineFallback('play_error')) return;
          notify('onError', 'Falha ao iniciar reproducao AVPlay.');
        }
      }, function (err) {
        if (currentUrl !== url) return;
        if (tryCrossEngineFallback(err && err.message ? err.message : 'prepare_error')) return;
        notify('onError', 'Sinal indisponivel na origem. Pressione CH+/CH- para testar outra emissora.');
      });
    } catch (e) {
      if (tryCrossEngineFallback('open_error')) return;
      notify('onError', 'Erro ao abrir stream no AVPlay: ' + (e.message || e));
    }
  }

  function playWithHtml5(url, startSec, mode, rect) {
    activeEngine = 'html5';
    var avObj = getAvObj();
    var vid = getVideoEl();
    if (avObj) avObj.className = 'player-surface hidden';
    if (vid) vid.className = getAspectClass();

    safeAvClose();
    safeHtml5Stop();
    isPaused = false;
    applySurfaceBounds(mode, rect);

    if (!vid) { notify('onError', 'Elemento de video indisponivel.'); return; }
    vid.volume = isMuted ? 0 : (currentVolume / 100);
    vid.muted = isMuted;

    vid.onwaiting = function () { notify('onStatus', 'Carregando...', true); };
    vid.onplaying = function () {
      hasStartedPlaying = true;
      notify('onStatus', '', false);
      notify('onReady');
      notify('onResolution', readVideoResolution());
    };
    vid.onresize = function () {
      if (currentUrl === url) notify('onResolution', readVideoResolution());
    };
    vid.ontimeupdate = function () {
      var curMs = Math.floor((vid.currentTime || 0) * 1000);
      var cur = Math.floor(curMs / 1000);
      var dur = isFinite(vid.duration) ? Math.floor(vid.duration) : 0;
      currentTimeMs = curMs;
      currentDurationMs = dur * 1000;
      notify('onTime', cur, dur);
      notify('onTimeMs', curMs, currentDurationMs);
    };
    vid.onended = function () { notify('onEnded'); };
    vid.onerror = function () {
      if (currentUrl !== url) return;
      if (!hasStartedPlaying && tryCrossEngineFallback('html5_error')) return;
      notify('onError', 'Sinal indisponivel na origem. Pressione CH+/CH- para testar outra emissora.');
    };

    var isHls = /\.m3u8(\?|$)/i.test(url) || /jmp2\.uk\//i.test(url) || streamFormat === 'hls';
    if (isHls && global.Hls && global.Hls.isSupported()) {
      hlsInstance = new global.Hls({
        enableWorker: (typeof location === 'undefined' || location.protocol !== 'file:'),
        lowLatencyMode: false,
        maxBufferLength: Math.min(12, Math.max(6, bufferSec * 2)),
        maxMaxBufferLength: 18,
        backBufferLength: 4,
        maxBufferSize: 20 * 1000 * 1000
      });
      hlsInstance.loadSource(url);
      hlsInstance.attachMedia(vid);
      hlsInstance.on(global.Hls.Events.MANIFEST_PARSED, function () {
        if (currentUrl !== url) return;
        if (startSec && startSec > 5) { try { vid.currentTime = startSec; } catch (e) {} }
        var p = vid.play();
        if (p && p.catch) p.catch(function () {});
        notify('onReady');
        notify('onTracksReady');
        notify('onResolution', readVideoResolution());
      });
      if (global.Hls.Events.LEVEL_SWITCHED) {
        hlsInstance.on(global.Hls.Events.LEVEL_SWITCHED, function () {
          if (currentUrl === url) notify('onResolution', readVideoResolution());
        });
      }
      if (global.Hls.Events.AUDIO_TRACKS_UPDATED) {
        hlsInstance.on(global.Hls.Events.AUDIO_TRACKS_UPDATED, function () {
          if (currentUrl === url) notify('onTracksReady');
        });
      }
      if (global.Hls.Events.SUBTITLE_TRACKS_UPDATED) {
        hlsInstance.on(global.Hls.Events.SUBTITLE_TRACKS_UPDATED, function () {
          if (currentUrl === url) notify('onTracksReady');
        });
      }
      hlsInstance.on(global.Hls.Events.ERROR, function (_ev, data) {
        if (data && data.fatal && currentUrl === url) {
          var canNativeHls = !!(vid.canPlayType && (vid.canPlayType('application/vnd.apple.mpegurl') || vid.canPlayType('application/x-mpegURL')));
          if (canNativeHls && hlsInstance) {
            try { hlsInstance.destroy(); } catch (e) {}
            hlsInstance = null;
            vid.src = url;
            vid.onloadedmetadata = function () {
              if (currentUrl !== url) return;
              if (startSec && startSec > 5 && isFinite(vid.duration)) { try { vid.currentTime = startSec; } catch (e) {} }
              notify('onTracksReady');
              notify('onResolution', readVideoResolution());
            };
            var pn = vid.play();
            if (pn && pn.catch) pn.catch(function () {});
            return;
          }
          if (!hasStartedPlaying && tryCrossEngineFallback('hls_fatal')) return;
          notify('onError', 'Sinal indisponivel na origem. Pressione CH+/CH- para testar outra emissora.');
        }
      });
    } else {
      vid.src = url;
      vid.onloadedmetadata = function () {
        if (currentUrl !== url) return;
        if (startSec && startSec > 5 && isFinite(vid.duration)) { try { vid.currentTime = startSec; } catch (e) {} }
        notify('onTracksReady');
        notify('onResolution', readVideoResolution());
      };
      var p2 = vid.play();
      if (p2 && p2.catch) p2.catch(function () {});
    }
  }

  global.TVPlayer = {
    isNativeTizen: function () { return hasAVPlay; },
    getCurrentUrl: function () { return currentUrl; },
    isPlaying: function () { return !!currentUrl; },
    isPaused: function () { return isPaused; },
    getCurrentTimeSec: function () { return Math.floor(currentTimeMs / 1000); },
    getDisplayMode: function () { return activeMode; },
    getVolume: function () { return currentVolume; },
    isMuted: function () { return isMuted; },
    setVolume: function (v) { isMuted = false; applyTvVolume(v); return currentVolume; },
    toggleMute: function () { isMuted = !isMuted; applyTvVolume(currentVolume); return isMuted; },
    getEngineLabel: function (isVod) {
      var pref = isVod ? vodEngine : liveEngine;
      if (!hasAVPlay && global.RMFAndroidBridge) return 'Player Android TV (HLS/HTML5)';
      if (hasAVPlay && pref === 'native') return 'Player nativo (AVPlay)';
      if (pref === 'html5') return 'Player HTML5';
      return hasAVPlay ? 'Player nativo (AVPlay)' : 'Player HTML5 (Preview)';
    },
    setOptions: function (opts) {
      if (!opts) return;
      if (typeof opts.bufferSec === 'number') bufferSec = Math.max(2, Math.min(15, opts.bufferSec));
      if (typeof opts.hwDecode === 'boolean') {
        hwDecode = opts.hwDecode;
        if (!opts.liveEngine) liveEngine = hwDecode ? 'native' : 'html5';
        if (!opts.vodEngine) vodEngine = hwDecode ? 'native' : 'html5';
      }
      if (opts.liveEngine === 'native' || opts.liveEngine === 'html5') liveEngine = opts.liveEngine;
      if (opts.vodEngine === 'native' || opts.vodEngine === 'html5') vodEngine = opts.vodEngine;
      if (opts.streamFormat === 'auto' || opts.streamFormat === 'hls' || opts.streamFormat === 'ts') {
        streamFormat = opts.streamFormat;
      }
    },
    setCallbacks: function (cb) { callbacks = cb || {}; },
    setDisplayMode: function (mode, rect) {
      applySurfaceBounds(mode, rect);
    },
    play: function (url, optsOrStartSec) {
      var opts = {};
      if (typeof optsOrStartSec === 'number') {
        opts = { startSec: optsOrStartSec, isVod: false, mode: 'fullscreen' };
      } else if (optsOrStartSec && typeof optsOrStartSec === 'object') {
        opts = optsOrStartSec;
      }
      var finalUrl = resolveStreamUrl(url);
      currentUrl = finalUrl;
      activeIsVod = !!opts.isVod;
      var mode = opts.mode || 'fullscreen';
      var startSec = opts.startSec || 0;
      fallbackTried = false;
      hasStartedPlaying = false;
      lastPlayArgs = { url: finalUrl, startSec: startSec, mode: mode, rect: opts.rect };
      notify('onStatus', 'Conectando ao stream...', true);
      if (shouldUseAVPlay(activeIsVod)) {
        playWithAVPlay(finalUrl, startSec, mode, opts.rect);
      } else {
        playWithHtml5(finalUrl, startSec, mode, opts.rect);
      }
    },
    stop: function () {
      currentUrl = '';
      isPaused = false;
      activeMode = 'hidden';
      fallbackTried = false;
      hasStartedPlaying = false;
      lastPlayArgs = null;
      safeAvClose();
      safeHtml5Stop();
      var stage = getStageEl();
      if (stage) stage.className = 'player-stage';
    },
    setPaused: function (wantPaused) {
      if (wantPaused === isPaused) return isPaused;
      return global.TVPlayer.togglePause();
    },
    togglePause: function () {
      if (activeEngine === 'native' && hasAVPlay) {
        try {
          var st = global.webapis.avplay.getState();
          if (st === 'PLAYING') { global.webapis.avplay.pause(); isPaused = true; }
          else if (st === 'PAUSED') { global.webapis.avplay.play(); isPaused = false; }
        } catch (e) {}
      } else {
        var vid = getVideoEl();
        if (vid) {
          if (vid.paused) {
            var p = vid.play();
            if (p && p.catch) p.catch(function () {});
            isPaused = false;
          } else {
            vid.pause();
            isPaused = true;
          }
        }
      }
      return isPaused;
    },
    seekTo: function (sec) {
      sec = Math.max(0, Math.floor(sec || 0));
      if (activeEngine === 'native' && hasAVPlay) {
        try { global.webapis.avplay.seekTo(sec * 1000); } catch (e) {}
      } else {
        var vid = getVideoEl();
        if (vid && isFinite(vid.duration)) {
          vid.currentTime = Math.max(0, Math.min(vid.duration, sec));
        }
      }
    },
    seekBy: function (deltaSec) {
      if (activeEngine === 'native' && hasAVPlay) {
        try {
          if (deltaSec > 0) global.webapis.avplay.jumpForward(deltaSec * 1000);
          else global.webapis.avplay.jumpBackward(Math.abs(deltaSec) * 1000);
        } catch (e) {}
      } else {
        var vid = getVideoEl();
        if (vid && isFinite(vid.duration)) {
          vid.currentTime = Math.max(0, Math.min(vid.duration, (vid.currentTime || 0) + deltaSec));
        }
      }
    },
    getAudioTracks: function () {
      var list = [];
      if (activeEngine === 'native' && hasAVPlay) {
        try {
          var info = global.webapis.avplay.getTotalTrackInfo() || [];
          for (var i = 0; i < info.length; i++) {
            if (info[i] && info[i].type === 'AUDIO') {
              var extra = {};
              try { extra = JSON.parse(info[i].extra_info || '{}'); } catch (e) {}
              var lang = extra.language || extra.track_lang || '';
              list.push({
                index: info[i].index,
                lang: lang,
                label: friendlyLang(lang, 'Audio ' + (list.length + 1))
              });
            }
          }
        } catch (e) {}
      } else if (hlsInstance && hlsInstance.audioTracks) {
        for (var j = 0; j < hlsInstance.audioTracks.length; j++) {
          var at = hlsInstance.audioTracks[j] || {};
          var hLang = at.lang || at.name || '';
          list.push({
            index: j,
            lang: hLang,
            label: friendlyLang(hLang, 'Audio ' + (j + 1))
          });
        }
      } else {
        var vid = getVideoEl();
        if (vid && vid.audioTracks && vid.audioTracks.length) {
          for (var k = 0; k < vid.audioTracks.length; k++) {
            var vt = vid.audioTracks[k] || {};
            var vLang = vt.language || vt.label || '';
            list.push({
              index: k,
              lang: vLang,
              label: friendlyLang(vLang, 'Audio ' + (k + 1))
            });
          }
        }
      }
      return list;
    },
    setAudioTrack: function (idx) {
      if (idx === undefined || idx === null || idx < 0) return false;
      if (activeEngine === 'native' && hasAVPlay) {
        try { global.webapis.avplay.setSelectTrack('AUDIO', idx); return true; } catch (e) { return false; }
      } else if (hlsInstance) {
        try { hlsInstance.audioTrack = idx; return true; } catch (e) { return false; }
      } else {
        var vid = getVideoEl();
        if (vid && vid.audioTracks && vid.audioTracks.length) {
          try {
            for (var k = 0; k < vid.audioTracks.length; k++) {
              vid.audioTracks[k].enabled = (k === idx);
            }
            return true;
          } catch (e) { return false; }
        }
      }
      return false;
    },
    selectPreferredAudio: function (preferPt) {
      var tracks = this.getAudioTracks();
      if (!tracks || tracks.length === 0) {
        return { tracks: [], selectedPos: -1, switched: false, label: '' };
      }
      if (tracks.length === 1 || !preferPt) {
        return { tracks: tracks, selectedPos: 0, switched: false, label: tracks[0].label };
      }
      var bestPos = -1;
      var bestScore = 0;
      for (var i = 0; i < tracks.length; i++) {
        var sc = langScorePt((tracks[i].lang || '') + ' ' + (tracks[i].label || ''));
        if (sc > bestScore) {
          bestScore = sc;
          bestPos = i;
        }
      }
      if (bestPos >= 0) {
        this.setAudioTrack(tracks[bestPos].index);
        return { tracks: tracks, selectedPos: bestPos, switched: true, label: tracks[bestPos].label };
      }
      return { tracks: tracks, selectedPos: 0, switched: false, label: tracks[0].label };
    },
    getSubtitles: function () {
      var list = [];
      if (activeEngine === 'native' && hasAVPlay) {
        try {
          var info = global.webapis.avplay.getTotalTrackInfo() || [];
          for (var i = 0; i < info.length; i++) {
            if (info[i] && info[i].type === 'TEXT') {
              var extra = {};
              try { extra = JSON.parse(info[i].extra_info || '{}'); } catch (e) {}
              var lang = extra.track_lang || extra.language || '';
              list.push({
                index: info[i].index,
                lang: lang,
                label: friendlyLang(lang, 'Legenda ' + (list.length + 1))
              });
            }
          }
        } catch (e) {}
      } else if (hlsInstance && hlsInstance.subtitleTracks) {
        for (var j = 0; j < hlsInstance.subtitleTracks.length; j++) {
          var st = hlsInstance.subtitleTracks[j] || {};
          var hLang = st.lang || st.name || '';
          list.push({
            index: j,
            lang: hLang,
            label: friendlyLang(hLang, 'Legenda ' + (j + 1))
          });
        }
      } else {
        var vid = getVideoEl();
        if (vid && vid.textTracks && vid.textTracks.length) {
          for (var k = 0; k < vid.textTracks.length; k++) {
            var tt = vid.textTracks[k];
            if (!tt || (tt.kind && tt.kind !== 'subtitles' && tt.kind !== 'captions')) continue;
            var tLang = tt.language || tt.label || '';
            list.push({
              index: k,
              lang: tLang,
              label: friendlyLang(tLang, 'Legenda ' + (list.length + 1)),
              isHtml5TextTrack: true
            });
          }
        }
      }
      return list;
    },
    setSubtitleTrack: function (idx) {
      if (activeEngine === 'native' && hasAVPlay) {
        try {
          if (idx < 0) global.webapis.avplay.setSilentSubtitle(true);
          else {
            global.webapis.avplay.setSilentSubtitle(false);
            global.webapis.avplay.setSelectTrack('TEXT', idx);
          }
        } catch (e) {}
      } else {
        detachHtml5TrackBridge();
        if (idx < 0) {
          if (hlsInstance) { try { hlsInstance.subtitleTrack = -1; } catch (e) {} }
          var vidOff = getVideoEl();
          if (vidOff && vidOff.textTracks && vidOff.textTracks.length) {
            try {
              for (var m = 0; m < vidOff.textTracks.length; m++) {
                vidOff.textTracks[m].mode = 'disabled';
              }
            } catch (e) {}
          }
          notify('onSubtitle', '', 0);
        } else if (hlsInstance) {
          try { hlsInstance.subtitleTrack = idx; } catch (e) {}
          attachHtml5TrackBridge(-1);
        } else {
          var vid = getVideoEl();
          if (vid && vid.textTracks && vid.textTracks.length) {
            try {
              for (var k = 0; k < vid.textTracks.length; k++) {
                vid.textTracks[k].mode = (k === idx) ? 'hidden' : 'disabled';
              }
            } catch (e) {}
            attachHtml5TrackBridge(idx);
          }
        }
      }
    },
    getQualities: function () {
      var list = [{ index: -1, label: 'Auto' }];
      if (hlsInstance && hlsInstance.levels) {
        for (var i = 0; i < hlsInstance.levels.length; i++) {
          var lv = hlsInstance.levels[i];
          list.push({ index: i, label: lv.height ? (lv.height + 'p') : ('Nivel ' + (i + 1)) });
        }
      }
      return list;
    },
    setQuality: function (idx) {
      if (hlsInstance) {
        try { hlsInstance.currentLevel = idx; } catch (e) {}
      }
    },
    getVideoResolution: function () {
      return readVideoResolution();
    },
    getAspectLabel: function () {
      return getAspectLabel();
    },
    toggleAspect: function () {
      aspectMode = (aspectMode + 1) % 3;
      if (activeEngine === 'native' && hasAVPlay) {
        setAvDisplayMethod(global.webapis.avplay);
      } else {
        var vid = getVideoEl();
        if (vid) vid.className = getAspectClass();
      }
      return aspectMode;
    }
  };

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('resize', function () {
      if (activeMode === 'preview' && lastLogicalRect) {
        applySurfaceBounds('preview', lastLogicalRect);
      }
    });
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function () {
      if (!hasAVPlay || activeEngine !== 'native') return;
      try {
        var av = global.webapis.avplay;
        if (document.hidden) {
          var st = av.getState();
          if (st === 'PLAYING' || st === 'PAUSED' || st === 'READY') {
            av.suspend();
            wasSuspendedByVisibility = true;
          }
        } else if (wasSuspendedByVisibility) {
          wasSuspendedByVisibility = false;
          av.restore();
        }
      } catch (e) {}
    });
  }
})(window);
