/* RMF PLAY v3.0 - Samsung Tizen Native AVPlay + HTML5/HLS Dual Player Engine (100% ES5 safe) */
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
  var aspectZoom = false;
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
  var currentRect = { x: 0, y: 0, w: 1920, h: 1080 };
  var callbacks = {};
  var wasSuspendedByVisibility = false;

  function getVideoEl() { return document.getElementById('html5-video'); }
  function getAvObj() { return document.getElementById('av-player'); }
  function getStageEl() { return document.getElementById('playerStage'); }

  function notify(name, arg1, arg2) {
    if (callbacks && typeof callbacks[name] === 'function') {
      try { callbacks[name](arg1, arg2); } catch (e) {}
    }
  }

  function normRect(rect) {
    var vw = window.innerWidth || 1920;
    var vh = window.innerHeight || 1080;
    if (!rect || !rect.w || !rect.h) {
      return { x: 0, y: 0, w: 1920, h: 1080, cssX: 0, cssY: 0, cssW: vw, cssH: vh };
    }
    var sx = 1920 / vw;
    var sy = 1080 / vh;
    return {
      x: Math.max(0, Math.round(rect.x * sx)),
      y: Math.max(0, Math.round(rect.y * sy)),
      w: Math.max(16, Math.round(rect.w * sx)),
      h: Math.max(16, Math.round(rect.h * sy)),
      cssX: Math.round(rect.x),
      cssY: Math.round(rect.y),
      cssW: Math.round(rect.w),
      cssH: Math.round(rect.h)
    };
  }

  function applySurfaceBounds(mode, rect) {
    activeMode = mode || 'fullscreen';
    var avObj = getAvObj();
    var vid = getVideoEl();
    var stage = getStageEl();
    var r = (activeMode === 'preview') ? normRect(rect) : { x: 0, y: 0, w: 1920, h: 1080, cssX: 0, cssY: 0, cssW: 0, cssH: 0 };
    currentRect = { x: r.x, y: r.y, w: r.w, h: r.h };

    if (stage) {
      if (activeMode === 'preview') {
        stage.className = 'player-stage mode-preview';
      } else if (activeMode === 'fullscreen') {
        stage.className = 'player-stage mode-fullscreen';
      } else {
        stage.className = 'player-stage';
      }
    }

    var targetStyle = function (el) {
      if (!el) return;
      if (activeMode === 'preview') {
        el.style.left = r.cssX + 'px';
        el.style.top = r.cssY + 'px';
        el.style.width = r.cssW + 'px';
        el.style.height = r.cssH + 'px';
      } else {
        el.style.left = '0px';
        el.style.top = '0px';
        el.style.width = '100%';
        el.style.height = '100%';
      }
    };

    targetStyle(avObj);
    targetStyle(vid);

    if (activeEngine === 'native' && hasAVPlay) {
      try {
        var st = global.webapis.avplay.getState();
        if (st !== 'NONE') {
          global.webapis.avplay.setDisplayRect(r.x, r.y, r.w, r.h);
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

  function safeHtml5Stop() {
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
      try {
        av.setDisplayRect(currentRect.x, currentRect.y, currentRect.w, currentRect.h);
      } catch (e) {
        try { av.setDisplayRect(0, 0, 1920, 1080); } catch (e2) {}
      }
      try {
        av.setDisplayMethod(aspectZoom ? 'PLAYER_DISPLAY_MODE_FULL_SCREEN' : 'PLAYER_DISPLAY_MODE_LETTER_BOX');
      } catch (e) {}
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
          notify('onStatus', '', false);
          try { currentDurationMs = av.getDuration() || 0; } catch (e) {}
        },
        oncurrentplaytime: function (ms) {
          currentTimeMs = ms || 0;
          notify('onTime', Math.floor(currentTimeMs / 1000), Math.floor(currentDurationMs / 1000));
        },
        onstreamcompleted: function () { notify('onEnded'); },
        onerror: function (errType) {
          notify('onError', 'Erro AVPlay (' + errType + '). Pressione Proximo ou tente outro canal.');
        }
      });

      av.prepareAsync(function () {
        if (currentUrl !== url) return;
        try {
          currentDurationMs = av.getDuration() || 0;
          if (startSec && startSec > 5 && currentDurationMs > 0) {
            try { av.seekTo(startSec * 1000); } catch (e) {}
          }
          av.setDisplayRect(currentRect.x, currentRect.y, currentRect.w, currentRect.h);
          av.play();
          notify('onStatus', '', false);
        } catch (e) {
          notify('onError', 'Falha ao iniciar reproducao AVPlay.');
        }
      }, function (err) {
        if (currentUrl !== url) return;
        notify('onError', 'Stream indisponivel (' + (err && err.message ? err.message : 'erro') + ').');
      });
    } catch (e) {
      notify('onError', 'Erro ao abrir stream no AVPlay: ' + (e.message || e));
    }
  }

  function playWithHtml5(url, startSec, mode, rect) {
    activeEngine = 'html5';
    var avObj = getAvObj();
    var vid = getVideoEl();
    if (avObj) avObj.className = 'player-surface hidden';
    if (vid) vid.className = aspectZoom ? 'player-surface zoom-fill' : 'player-surface';

    safeAvClose();
    safeHtml5Stop();
    isPaused = false;
    applySurfaceBounds(mode, rect);

    if (!vid) { notify('onError', 'Elemento de video indisponivel.'); return; }

    vid.onwaiting = function () { notify('onStatus', 'Carregando...', true); };
    vid.onplaying = function () { notify('onStatus', '', false); };
    vid.ontimeupdate = function () {
      var cur = Math.floor(vid.currentTime || 0);
      var dur = isFinite(vid.duration) ? Math.floor(vid.duration) : 0;
      notify('onTime', cur, dur);
    };
    vid.onended = function () { notify('onEnded'); };
    vid.onerror = function () {
      notify('onError', 'Nao foi possivel abrir este stream no player HTML5.');
    };

    var isHls = /\.m3u8(\?|$)/i.test(url) || /jmp2\.uk\//i.test(url) || streamFormat === 'hls';
    if (isHls && global.Hls && global.Hls.isSupported()) {
      hlsInstance = new global.Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: Math.max(10, bufferSec * 3)
      });
      hlsInstance.loadSource(url);
      hlsInstance.attachMedia(vid);
      hlsInstance.on(global.Hls.Events.MANIFEST_PARSED, function () {
        if (currentUrl !== url) return;
        if (startSec && startSec > 5) { try { vid.currentTime = startSec; } catch (e) {} }
        var p = vid.play();
        if (p && p.catch) p.catch(function () {});
      });
      hlsInstance.on(global.Hls.Events.ERROR, function (_ev, data) {
        if (data && data.fatal && currentUrl === url) {
          notify('onError', 'Stream offline ou bloqueado por CORS no player HTML5.');
        }
      });
    } else {
      vid.src = url;
      vid.onloadedmetadata = function () {
        if (currentUrl !== url) return;
        if (startSec && startSec > 5 && isFinite(vid.duration)) { try { vid.currentTime = startSec; } catch (e) {} }
      };
      var p2 = vid.play();
      if (p2 && p2.catch) p2.catch(function () {});
    }
  }

  global.TVPlayer = {
    isNativeTizen: function () { return hasAVPlay; },
    getCurrentUrl: function () { return currentUrl; },
    isPlaying: function () { return !!currentUrl; },
    getDisplayMode: function () { return activeMode; },
    getEngineLabel: function (isVod) {
      var pref = isVod ? vodEngine : liveEngine;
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
      safeAvClose();
      safeHtml5Stop();
      var stage = getStageEl();
      if (stage) stage.className = 'player-stage';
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
    toggleAspect: function () {
      aspectZoom = !aspectZoom;
      if (activeEngine === 'native' && hasAVPlay) {
        try {
          global.webapis.avplay.setDisplayMethod(aspectZoom ? 'PLAYER_DISPLAY_MODE_FULL_SCREEN' : 'PLAYER_DISPLAY_MODE_LETTER_BOX');
        } catch (e) {}
      } else {
        var vid = getVideoEl();
        if (vid) vid.className = aspectZoom ? 'player-surface zoom-fill' : 'player-surface';
      }
      return aspectZoom;
    }
  };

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
