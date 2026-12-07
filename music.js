// =================================================================
// MÚSICA DE FONDO
// Apagada por defecto. El botón de la nota la enciende y la pausa.
//
// Para que la canción no se corte al cambiar de página (sobre todo en iPhone, donde
// Safari no deja que una página nueva empiece a sonar sola), mientras suena la música
// las páginas se abren dentro de un "marco" que ocupa toda la pantalla. La canción vive
// en la página de fuera, que no se recarga, y sigue sonando sin interrupciones.
// La dirección y el título de la pestaña se mantienen al día con la página que se ve.
//
// Si se recarga la página o se abre en otra pestaña, se retoma por donde iba
// (en iPhone, al primer toque en la pantalla).
// No suena en Bridoku ni en GROOM, que tienen su propio sonido.
// =================================================================
(function () {
  var SRC = "/assets/cancion.mp3";
  var KEY = "musica";                 // sessionStorage: { on: true/false, t: segundos }
  var GAMES = /^\/(groom|bridoku)(\/|$)/;

  function buttons() { return document.querySelectorAll("[data-musica]"); }
  function paint(on, waiting) {
    var en = window.I18N && window.I18N.lang === "en";
    buttons().forEach(function (b) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", on ? (en ? "Turn music off" : "Apagar la música") : (en ? "Turn music on" : "Poner música"));
      b.title = b.getAttribute("aria-label");
    });
    if (document.body) document.body.classList.toggle("musica-esperando", !!waiting);
  }
  function onReady(fn) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn); else fn(); }

  // ¿Esta página está dentro del marco de la música? Entonces la canción la lleva la de fuera.
  var shell = null;
  try { if (window.parent !== window && window.parent.__musicShell) shell = window.parent.__musicShell; } catch (e) {}

  if (shell) {
    onReady(function () {
      var update = function (s) { paint(s.on, s.waiting); };
      var unsubscribe = shell.subscribe(update);
      window.addEventListener("pagehide", unsubscribe);
      buttons().forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); shell.toggle(); }); });
      // Los juegos con sonido propio y las webs de fuera se abren fuera del marco.
      document.addEventListener("click", function (e) {
        var a = e.target.closest && e.target.closest("a[href]");
        if (!a || (a.target && a.target !== "_self")) return;
        var url;
        try { url = new URL(a.href, location.href); } catch (err) { return; }
        if (!/^https?:$/.test(url.protocol)) return;
        if (url.origin !== location.origin || GAMES.test(url.pathname)) a.target = "_top";
      }, true);
    });
    return;
  }

  // ---------- Página normal (o la de fuera del marco) ----------
  var audio = null, pendingStart = false, resumeAt = 0, started = false, frame = null;
  var listeners = [];

  function readState() {
    try { return JSON.parse(sessionStorage.getItem(KEY) || "null") || { on: false, t: 0 }; }
    catch (e) { return { on: false, t: 0 }; }
  }
  function currentTime() { return audio && started ? audio.currentTime : resumeAt; }
  function writeState(on) {
    try { sessionStorage.setItem(KEY, JSON.stringify({ on: on, t: currentTime() })); } catch (e) {}
  }
  function isOn() { return !!(audio && !audio.paused) || pendingStart; }
  function notify() {
    var s = { on: isOn(), waiting: pendingStart };
    if (!frame) paint(s.on, s.waiting);
    listeners.slice().forEach(function (fn) { try { fn(s); } catch (e) {} });
  }
  function getAudio() {
    if (!audio) {
      audio = new Audio(SRC);
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = 0.6;
      audio.addEventListener("playing", function () { started = true; });
      audio.addEventListener("play", notify);
      audio.addEventListener("pause", notify);
    }
    return audio;
  }
  // Ir al segundo t. En iPhone no se puede antes de que el audio empiece a cargar,
  // así que se repite cuando ya se sabe su duración.
  function seek(t) {
    var a = getAudio();
    resumeAt = t || 0;
    if (!resumeAt) return;
    var go = function () { try { if (Math.abs(a.currentTime - resumeAt) > 0.5) a.currentTime = resumeAt; } catch (e) {} };
    if (a.readyState >= 1) go(); else a.addEventListener("loadedmetadata", go, { once: true });
  }
  function play() {
    var a = getAudio();
    var p = a.play();
    pendingStart = false;
    if (p && p.catch) p.catch(function () {
      // El navegador no deja sonar sin un toque en esta página: se arranca en el primero.
      pendingStart = true;
      notify();
    });
    if (!started) seek(resumeAt);
    notify();
  }
  function start(fromTime) { seek(fromTime); play(); writeState(true); }
  function stop() {
    pendingStart = false;
    if (audio) audio.pause();
    writeState(false);
    notify();
  }
  function toggle() { if (isOn()) stop(); else start(currentTime() || readState().t); }

  function firstGesture(e) {
    if (!pendingStart) return;
    if (e.target && e.target.closest && e.target.closest("[data-musica]")) return; // el propio botón ya decide
    play();
  }

  // ---------- El marco ----------
  window.__musicShell = {
    toggle: toggle,
    isOn: isOn,
    time: function () { return currentTime(); },
    subscribe: function (fn) {
      listeners.push(fn);
      fn({ on: isOn(), waiting: pendingStart });
      return function () { listeners = listeners.filter(function (x) { return x !== fn; }); };
    }
  };

  function pagePath(url) { return url.pathname + url.search + url.hash; }
  function syncFromFrame() {
    if (!frame) return;
    try {
      var w = frame.contentWindow, loc = w.location;
      if (loc.origin !== location.origin) return;
      if (GAMES.test(loc.pathname)) { location.href = loc.href; return; }
      var path = loc.pathname + loc.search + loc.hash;
      if (path !== location.pathname + location.search + location.hash) history.replaceState(null, "", path);
      if (w.document && w.document.title && w.document.title !== document.title) document.title = w.document.title;
    } catch (e) {}
  }

  // La primera vez se carga en el marco la página actual y, después, la de destino.
  // Así el botón "atrás" vuelve a la página en la que se estaba.
  function enterShell(target) {
    frame = document.createElement("iframe");
    frame.className = "marco-musica";
    frame.title = document.title;
    frame.setAttribute("allow", "autoplay; fullscreen; clipboard-write");
    frame.setAttribute("allowfullscreen", "");
    var step = 0;
    frame.addEventListener("load", function () {
      if (step === 0) {
        step = 1;
        try { frame.contentWindow.scrollTo(window.scrollX, window.scrollY); } catch (e) {}
        frame.contentWindow.location.href = target;
        return;
      }
      if (step === 1) {
        step = 2;
        // Ya se ve la página nueva: la de fuera queda oculta debajo (sus scripts siguen sin estorbar).
        frame.classList.add("marco-musica--listo");
        document.documentElement.classList.add("con-marco");
      }
      syncFromFrame();
    });
    frame.src = location.pathname + location.search;
    document.body.appendChild(frame);
    setInterval(syncFromFrame, 700);
  }

  function interceptLinks(e) {
    if (frame || !isOn() || e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin || GAMES.test(url.pathname)) return;
    if (/\.(?!html?$)[a-z0-9]{2,5}$/i.test(url.pathname)) return;            // archivos (mp3, pdf...)
    if (url.pathname === location.pathname && url.search === location.search) return; // mismo sitio (#ancla)
    e.preventDefault();
    enterShell(pagePath(url));
  }

  function init() {
    buttons().forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); toggle(); }); });
    document.addEventListener("pointerdown", firstGesture, true);
    document.addEventListener("keydown", firstGesture, true);
    document.addEventListener("click", interceptLinks);
    var st = readState();
    resumeAt = st.t || 0;
    paint(false);
    if (st.on) { seek(st.t); play(); }
    // Guardar el momento de la canción, por si se recarga o se sale de la web.
    window.addEventListener("pagehide", function () { if (audio || pendingStart) writeState(isOn()); });
    setInterval(function () { if (audio && !audio.paused) writeState(true); }, 1000);
  }
  onReady(init);
})();
