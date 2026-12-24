// =================================================================
// PÁGINA DE JUEGOS: cómic de introducción y elección de juego
// Para cambiar un texto del cómic, editad GUION y también su traducción en i18n-en.js.
// =================================================================
(function () {
  var GUION = [
    [["", "Salamanca, 24 de abril, a la una."]],
    [["CURA", "Amigos y familiares, estamos hoy aquí reunidos para celebrar la unión de María y Sabas."]],
    [["CURA", "María, repite conmigo."], ["MARÍA", "Yo, María, te tomo a ti, Sabas..."]],
    [["MARÍA", "...como legítimo esposo, en la salud y en la enfermedad, hasta que la muerte nos separe."]],
    [["CURA", "Y ahora tú, Sabas."], ["SABAS", "Yo, Sabas, te tomo a ti, Rachel..."]],
    [["SABAS", "¡Uy, perdona! A ti, María, como legítima esposa..."]],
    [["SABAS", "...en la salud y en la enfermedad... ¿María?"]],
    [["SABAS", "¡Era una broma, como en Friends! ¡Lo siento, María!"]],
    [["SABAS", "¡María, espera!"]]
  ];
  var VELOCIDAD = 34;   // ms por letra
  var PAUSA = 600;      // ms antes de que hable la segunda persona
  var PIE = {
    "": "Elige un juego",
    bridoku: "¿Quién mató a Sabas? Un caso nuevo cada día.",
    groom: "Sobrevive a los invitados zombi en la catedral.",
    sinpc: "GROOM solo se puede jugar en ordenador, con teclado y ratón."
  };

  var t = function (s) { return window.I18N ? window.I18N.t(s) : s; };
  var $ = function (s) { return document.querySelector(s); };
  var comic = $("[data-fase]"), final = $(".px-final"), caja = $(".px-texto"), lineas = $(".px-lineas");
  var siguiente = $(".px-siguiente"), pie = $("[data-pie]"), anterior = $("[data-anterior]");
  var planos = document.querySelectorAll(".px-plano"), puntos = $(".px-puntos");
  var quieto = matchMedia("(prefers-reduced-motion: reduce)");
  var movil = matchMedia("(max-width: 760px)"), tactil = matchMedia("(hover: none) and (pointer: coarse)");
  var FIN = GUION.length, i = 0, n = 0, total = 0, partes = [], reloj = 0, sel = "";

  for (var k = 0; k <= FIN; k++) puntos.appendChild(document.createElement("i"));

  // ---------- Corte en escalera entre dos viñetas ----------
  // s: posición (%), k: inclinación, tumbado: una encima de otra (móvil)
  function corte(el, s, k, tumbado) {
    var g = tumbado ? 1.5 : 1, f = tumbado ? 0.7 : 0.5, N = 24;
    function borde(h) {
      var p = [];
      for (var j = 0; j < N; j++) {
        var c = (s + k - (2 * k * j) / (N - 1) + h).toFixed(2) + "%";
        var a = ((100 * j) / N).toFixed(2) + "%", b = ((100 * (j + 1)) / N).toFixed(2) + "%";
        if (tumbado) p.push(a + " " + c, b + " " + c); else p.push(c + " " + a, c + " " + b);
      }
      return p;
    }
    var poli = function (p) { return "polygon(" + p.join(", ") + ")"; };
    el.style.setProperty("--a", poli(["0% 0%"].concat(borde(-g), [tumbado ? "100% 0%" : "0% 100%"])));
    el.style.setProperty("--b", poli(borde(g).concat(["100% 100%", tumbado ? "0% 100%" : "100% 0%"])));
    el.style.setProperty("--linea", poli(borde(-f).concat(borde(f).reverse())));
  }
  corte($(".px-doble"), 50, 6, false);

  // ---------- Cómic ----------
  function pinta() {
    var q = n;
    partes.forEach(function (p) {
      var v = Math.max(0, Math.min(p.txt.length, q));
      if (p.quien) p.quien.style.opacity = q > 0 ? 1 : 0;
      p.dicho.textContent = p.txt.slice(0, v);
      p.falta.textContent = p.txt.slice(v);
      q -= p.txt.length;
    });
    siguiente.classList.toggle("listo", n >= total);
  }
  function escribe() {
    clearTimeout(reloj);
    if (n >= total) return;
    if (quieto.matches) { n = total; pinta(); return; }
    var relevo = partes.length > 1 && n === partes[0].txt.length;
    reloj = setTimeout(function () { n++; pinta(); escribe(); }, relevo ? PAUSA : VELOCIDAD);
  }
  function span(clase, txt) { var e = document.createElement("span"); e.className = clase; e.textContent = txt || ""; return e; }
  function muestra(num, entero) {
    clearTimeout(reloj);
    i = num;
    comic.dataset.fase = i < FIN ? "comic" : "final";
    if (i >= FIN) { elige(""); return; }
    planos.forEach(function (p, j) { p.classList.toggle("visible", j === i); p.setAttribute("aria-hidden", j === i ? "false" : "true"); });
    lineas.textContent = ""; partes = []; total = 0;
    var lectura = [];
    GUION[i].forEach(function (l) {
      var fila = document.createElement("span"), p = { txt: t(l[1]), dicho: span(""), falta: span("px-falta") };
      if (l[0]) { p.quien = span("px-quien", t(l[0])); fila.appendChild(p.quien); }
      fila.appendChild(p.dicho); fila.appendChild(p.falta); lineas.appendChild(fila);
      partes.push(p); total += p.txt.length;
      lectura.push((l[0] ? t(l[0]) + ": " : "") + p.txt);
    });
    siguiente.firstElementChild.textContent = t(i === FIN - 1 ? "A jugar" : "Siguiente");
    caja.setAttribute("aria-label", lectura.join(" ") + " " + siguiente.firstElementChild.textContent);
    anterior.style.visibility = i ? "visible" : "hidden";
    puntos.querySelectorAll("i").forEach(function (d, j) { d.classList.toggle("hecho", j <= i); });
    n = entero ? total : 0;
    pinta(); escribe();
  }
  function avanza() { if (n < total) { clearTimeout(reloj); n = total; pinta(); } else muestra(i + 1); }

  // ---------- Elegir juego ----------
  // GROOM necesita teclado y ratón: en móvil o pantalla táctil sale en gris y no se puede abrir.
  var groom = $("[data-juego=groom]"), hrefGroom = groom.getAttribute("href");
  function sinPC() { return movil.matches || tactil.matches; }
  function elige(id) {
    var no = sinPC(), m = movil.matches;
    sel = no ? "bridoku" : id;
    final.dataset.sel = sel;
    comic.classList.toggle("sin-pc", no);
    if (no) groom.removeAttribute("href"); else groom.setAttribute("href", hrefGroom);
    corte(final, m ? 56 : sel === "bridoku" ? 74 : sel === "groom" ? 26 : 50, m ? 4 : sel ? 8 : 6, m);
    pie.textContent = t(PIE[no ? "sinpc" : sel]);
  }
  document.querySelectorAll("[data-juego]").forEach(function (a) {
    var id = a.dataset.juego;
    a.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") elige(id); });
    a.addEventListener("focus", function () { if (a.matches(":focus-visible")) elige(id); });
    // Solo se entra en un juego si su viñeta ya está ampliada (pantallas táctiles con ratón).
    a.addEventListener("click", function (e) { if (sel !== id) { e.preventDefault(); elige(id); } });
  });
  final.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") elige(""); });
  [movil, tactil].forEach(function (m) { m.addEventListener("change", function () { elige(""); }); });

  caja.addEventListener("click", avanza);
  $(".px-avanzar").addEventListener("click", avanza);
  anterior.addEventListener("click", function () { if (i) muestra(i - 1, true); });
  $("[data-saltar]").addEventListener("click", function () { muestra(FIN); });
  $("[data-repetir]").addEventListener("click", function () { muestra(0); });

  // Las viñetas 2 en adelante se cargan cuando la primera ya está.
  function carga() { document.querySelectorAll("img[data-src]").forEach(function (x) { x.src = x.dataset.src; x.removeAttribute("data-src"); }); }
  if (document.readyState === "complete") carga(); else window.addEventListener("load", carga);

  elige("");
  muestra(0);
})();
