// =================================================================
// MÚSICA DE FONDO
// Apagada por defecto. El botón de la nota la enciende y la pausa.
// Al cambiar de página, la canción sigue por donde iba: se guarda el momento exacto
// y la nueva página la retoma. (Las páginas se recargan al navegar, así que hay un
// corte muy breve; en iPhone/Safari puede hacer falta tocar la pantalla para que siga.)
// No se carga en Bridoku ni en GROOM, que tienen su propio sonido.
// =================================================================
(function () {
  var SRC = "assets/cancion.mp3";
  var KEY = "musica";            // sessionStorage: { on: true/false, t: segundos }
  var audio = null, pendingStart = false;

  function readState() {
    try { return JSON.parse(sessionStorage.getItem(KEY) || "null") || { on: false, t: 0 }; }
    catch (e) { return { on: false, t: 0 }; }
  }
  function writeState(on) {
    try { sessionStorage.setItem(KEY, JSON.stringify({ on: on, t: audio ? audio.currentTime : 0 })); } catch (e) {}
  }
  function getAudio() {
    if (!audio) {
      audio = new Audio(SRC);
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = 0.6;
    }
    return audio;
  }
  function buttons() { return document.querySelectorAll("[data-musica]"); }
  function paint(on) {
    buttons().forEach(function (b) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      var en = window.I18N && window.I18N.lang === "en";
      b.setAttribute("aria-label", on ? (en ? "Turn music off" : "Apagar la música") : (en ? "Turn music on" : "Poner música"));
      b.title = b.getAttribute("aria-label");
    });
  }

  function start(fromTime) {
    var a = getAudio();
    if (fromTime) { try { a.currentTime = fromTime; } catch (e) {} }
    var p = a.play();
    paint(true);
    writeState(true);
    if (p && p.catch) p.catch(function () {
      // El navegador no deja sonar sin un toque en esta página: se arranca en el primero.
      pendingStart = true;
      document.body.classList.add("musica-esperando");
    });
  }
  function stop() {
    pendingStart = false;
    document.body.classList.remove("musica-esperando");
    if (audio) audio.pause();
    paint(false);
    writeState(false);
  }
  function toggle() {
    var on = audio && !audio.paused;
    if (on || pendingStart) stop(); else start(readState().t);
  }

  function firstGesture(e) {
    if (!pendingStart) return;
    if (e.target.closest && e.target.closest("[data-musica]")) return; // el propio botón ya decide
    pendingStart = false;
    document.body.classList.remove("musica-esperando");
    getAudio().play().catch(function () {});
  }

  function init() {
    buttons().forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); toggle(); }); });
    document.addEventListener("pointerdown", firstGesture, true);
    document.addEventListener("keydown", firstGesture, true);
    var st = readState();
    paint(false);
    if (st.on) start(st.t);
    // Guardar el momento de la canción al salir de la página, para retomarla en la siguiente.
    window.addEventListener("pagehide", function () { if (audio) writeState(!audio.paused || pendingStart); });
    setInterval(function () { if (audio && !audio.paused) writeState(true); }, 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
