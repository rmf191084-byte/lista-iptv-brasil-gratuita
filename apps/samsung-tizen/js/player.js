/* RMF PLAY - Samsung Tizen Native AVPlay + HTML5/HLS Dual Player Engine (ES5 safe) */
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
  var currentUrl = '';
  var currentDurationMs = 0;
  var currentTimeMs = 0;
  var callbacks = {};

  function getVideoEl() { return document.getElementById('html5-video'); }
  function getAvObj() { return document.getElementById('av-player'); }

  function notify(name, arg1, arg2) {
    if (callbacks && typeof callbacks[name] === 'function') {
      try { callbacks[name](arg1, arg2); } catch (e) {}
    }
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

  function playWithAVPlay(url, startSec) {
    var avObj = getAvObj();
    var vid = getVideoEl();
    if (vid) vid.className = 'player-surface hidden';
    if (avObj) avObj.className = 'player-surface';

    safeAvClose();
    isPaused = false;
    currentTimeMs = 0;
    currentDurationMs = 0;

    try {
      var av = global.webapis.avplay;
      av.open(url);
      try { av.setDisplayRect(0, 0, 1920, 1080); } catch (e) {
        try { av.setDisplayRect(0, 0, window.innerWidth || 1920, window.innerHeight || 1080); } catch (e2) {}
      }
      try { av.setDisplayMethod(aspectZoom ? 'PLAYER_DISPLAY_MODE_FULL_SCREEN' : 'PLAYER_DISPLAY_MODE_LETTER_BOX'); } catch (e) {}
      try { av.setBufferingParam('PLAYER_BUFFER_FOR_PLAY', 'PLAYER_BUFFER_SIZE_IN_SECOND', bufferSec); } catch (e) {}
      try { av.setBufferingParam('PLAYER_BUFFER_FOR_RESUME', 'PLAYER_BUFFER_SIZE_IN_SECOND', Math.max(2, Math.floor(bufferSec / 2))); } catch (e) {}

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
        onerror: function (errType) { notify('onError', 'Erro AVPlay (' + errType + '). Pressione Próximo ou tente outro canal.'); }
      });

      av.prepareAsync(function () {
        try {
          currentDurationMs = av.getDuration() || 0;
          if (startSec && startSec > 5 && currentDurationMs > 0) {
            try { av.seekTo(startSec * 1000); } catch (e) {}
          }
          av.play();
          notify('onStatus', '', false);
        } catch (e) {
          notify('onError', 'Falha ao iniciar reprodução AVPlay.');
        }
      }, function (err) {
        notify('onError', 'Stream indisponível (' + (err && err.message ? err.message : 'erro') + ').');
      });
    } catch (e) {
      notify('onError', 'Erro ao abrir stream no AVPlay: ' + (e.message || e));
    }
  }

  function playWithHtml5(url, startSec) {
    var avObj = getAvObj();
    var vid = getVideoEl();
    if (avObj) avObj.className = 'player-surface hidden';
    if (vid) vid.className = aspectZoom ? 'player-surface zoom-fill' : 'player-surface';

    safeHtml5Stop();
    isPaused = false;
    if (!vid) { notify('onError', 'Elemento de vídeo indisponível.'); return; }

    vid.onwaiting = function () { notify('onStatus', 'Carregando...', true); };
    vid.onplaying = function () { notify('onStatus', '', false); };
    vid.ontimeupdate = function () {
      var cur = Math.floor(vid.currentTime || 0);
      var dur = isFinite(vid.duration) ? Math.floor(vid.duration) : 0;
      notify('onTime', cur, dur);
    };
    vid.onended = function () { notify('onEnded'); };
    vid.onerror = function () {
      notify('onError', 'Não foi possível abrir este stream no navegador (na TV Samsung usa AVPlay nativo).');
    };

    var isHls = /\.m3u8(\?|$)/i.test(url) || /jmp2\.uk\//i.test(url);
    if (isHls && global.Hls && global.Hls.isSupported()) {
      hlsInstance = new global.Hls({ enableWorker: true, lowLatencyMode: false, maxBufferLength: Math.max(10, bufferSec * 3) });
      hlsInstance.loadSource(url);
      hlsInstance.attachMedia(vid);
      hlsInstance.on(global.Hls.Events.MANIFEST_PARSED, function () {
        if (startSec && startSec > 5) { try { vid.currentTime = startSec; } catch (e) {} }
        var p = vid.play();
        if (p && p.catch) p.catch(function () {});
      });
      hlsInstance.on(global.Hls.Events.ERROR, function (_ev, data) {
        if (data && data.fatal) notify('onError', 'Stream offline ou bloqueado por CORS no navegador.');
      });
    } else {
      vid.src = url;
      vid.onloadedmetadata = function () {
        if (startSec && startSec > 5 && isFinite(vid.duration)) { try { vid.currentTime = startSec; } catch (e) {} }
      };
      var p2 = vid.play();
      if (p2 && p2.catch) p2.catch(function () {});
    }
  }

  global.TVPlayer = {
    isNativeTizen: function () { return hasAVPlay; },
    getEngineLabel: function () { return hasAVPlay ? ('Samsung AVPlay' + (hwDecode ? ' (HW)' : '')) : 'HTML5 / HLS (Preview)'; },
    setOptions: function (opts) {
      if (!opts) return;
      if (typeof opts.bufferSec === 'number') bufferSec = Math.max(2, Math.min(15, opts.bufferSec));
      if (typeof opts.hwDecode === 'boolean') hwDecode = opts.hwDecode;
    },
    setCallbacks: function (cb) { callbacks = cb || {}; },
    play: function (url, startSec) {
      currentUrl = url || '';
      notify('onStatus', 'Conectando ao stream...', true);
      if (hasAVPlay && hwDecode) playWithAVPlay(currentUrl, startSec || 0);
      else playWithHtml5(currentUrl, startSec || 0);
    },
    stop: function () { currentUrl = ''; isPaused = false; safeAvClose(); safeHtml5Stop(); },
    togglePause: function () {
      if (hasAVPlay && hwDecode) {
        try {
          var st = global.webapis.avplay.getState();
          if (st === 'PLAYING') { global.webapis.avplay.pause(); isPaused = true; }
          else if (st === 'PAUSED') { global.webapis.avplay.play(); isPaused = false; }
        } catch (e) {}
      } else {
        var vid = getVideoEl();
        if (vid) {
          if (vid.paused) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); isPaused = false; }
          else { vid.pause(); isPaused = true; }
        }
      }
      return isPaused;
    },
    seekBy: function (deltaSec) {
      if (hasAVPlay && hwDecode) {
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
      if (hasAVPlay && hwDecode) {
        try { global.webapis.avplay.setDisplayMethod(aspectZoom ? 'PLAYER_DISPLAY_MODE_FULL_SCREEN' : 'PLAYER_DISPLAY_MODE_LETTER_BOX'); } catch (e) {}
      } else {
        var vid = getVideoEl();
        if (vid) vid.className = aspectZoom ? 'player-surface zoom-fill' : 'player-surface';
      }
      return aspectZoom;
    }
  };

  var wasSuspendedByVisibility = false;
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function () {
      if (!hasAVPlay || !hwDecode) return;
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
