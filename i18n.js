// =================================================================
// IDIOMA (español / inglés)
// La web está escrita en español. En inglés, cada texto se busca en el diccionario
// i18n-en.js y se sustituye. También se traducen los textos que aparecen después
// (formularios, mensajes, juegos), porque se vigilan los cambios de la página.
// Para traducir algo nuevo: añadid la frase en español y su traducción a i18n-en.js.
// Lo que lleve data-no-i18n no se traduce (nombres, respuestas de los invitados...).
// =================================================================
(function () {
  var KEY = "lang";
  function detect() {
    try { var s = localStorage.getItem(KEY); if (s === "es" || s === "en") return s; } catch (e) {}
    return (navigator.language || "es").toLowerCase().indexOf("es") === 0 ? "es" : "en";
  }
  var lang = detect();
  var root = document.documentElement;
  root.lang = lang;

  var DICT = window.I18N_EN || {};
  var PATTERNS = (window.I18N_EN_PATTERNS || []).map(function (p) { return [new RegExp(p[0]), p[1]]; });
  var norm = function (s) { return String(s).replace(/\s+/g, " ").trim(); };

  function t(s) {
    if (lang !== "en" || s == null) return s;
    var k = norm(s);
    if (Object.prototype.hasOwnProperty.call(DICT, k)) return DICT[k];
    for (var i = 0; i < PATTERNS.length; i++) {
      if (PATTERNS[i][0].test(k)) return k.replace(PATTERNS[i][0], PATTERNS[i][1]);
    }
    return s;
  }
  function lookup(s) {
    var k = norm(s);
    if (!k || !/[A-Za-zÁÉÍÓÚÑáéíóúñ¿¡]/.test(k)) return null;
    var r = t(k);
    if (r === k && window.__i18nMissing) window.__i18nMissing.add(k);
    return r === k ? null : r;
  }

  var INLINE = { STRONG: 1, EM: 1, B: 1, I: 1, A: 1, SPAN: 1, BR: 1, S: 1, CODE: 1, SMALL: 1, U: 1 };
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, svg: 1, SVG: 1, VIDEO: 1, AUDIO: 1 };
  var ATTRS = ["placeholder", "aria-label", "alt", "title"];

  function attrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute && el.getAttribute(ATTRS[i]);
      if (v) { var r = lookup(v); if (r != null) el.setAttribute(ATTRS[i], r); }
    }
  }
  function leafish(el) {
    for (var i = 0; i < el.children.length; i++) {
      var c = el.children[i];
      if (!INLINE[c.tagName] || c.hasAttribute("data-no-i18n") || c.id) return false;
    }
    return true;
  }
  function hasOwnText(el) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 && /[A-Za-zÁÉÍÓÚÑáéíóúñ¿¡]/.test(n.nodeValue)) return true;
    }
    return false;
  }
  function walk(el) {
    if (!el || el.nodeType !== 1 || SKIP[el.tagName] || el.hasAttribute("data-no-i18n")) return;
    attrs(el);
    // Un bloque con texto propio mezclado con negritas/enlaces se traduce entero (la frase completa);
    // si solo contiene otros elementos, se traduce cada uno por separado.
    if (el.children.length && leafish(el) && hasOwnText(el)) {
      var r = lookup(el.innerHTML);
      if (r != null) { el.innerHTML = r; return; }
    }
    var kids = Array.prototype.slice.call(el.childNodes);
    for (var i = 0; i < kids.length; i++) {
      var n = kids[i];
      if (n.nodeType === 3) {
        var tr = lookup(n.nodeValue);
        if (tr != null) {
          var lead = /^\s/.test(n.nodeValue) ? " " : "", trail = /\s$/.test(n.nodeValue) ? " " : "";
          n.nodeValue = lead + tr + trail;
        }
      } else if (n.nodeType === 1) walk(n);
    }
  }

  function translatePage() {
    if (lang !== "en") return;
    var parts = document.title.split(" — ");
    document.title = parts.map(function (p) { return lookup(p) || p; }).join(" — ");
    walk(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        // Se traduce el bloque que ha cambiado (no cada trozo por separado), para que
        // una frase con un enlace dentro se reconozca entera.
        if (m.type === "childList") { if (m.addedNodes.length) walk(m.target); } else if (m.type === "characterData" && m.target.parentElement) walk(m.target.parentElement);
        else if (m.type === "attributes") attrs(m.target);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  // Cambiar de idioma: se guarda la elección (también para Bridoku y GROOM) y se recarga.
  function setLang(l) {
    try {
      localStorage.setItem(KEY, l);
      localStorage.setItem("mdk.lang", JSON.stringify(l));   // Bridoku
      localStorage.setItem("groom.lang", l);                  // GROOM
    } catch (e) {}
    location.reload();
  }
  // Si nunca se ha elegido idioma en los juegos, que abran en el de la web.
  try {
    if (!localStorage.getItem("mdk.lang")) localStorage.setItem("mdk.lang", JSON.stringify(lang));
    if (!localStorage.getItem("groom.lang")) localStorage.setItem("groom.lang", lang);
  } catch (e) {}

  function paintButtons() {
    document.querySelectorAll("[data-idioma]").forEach(function (b) {
      var other = lang === "en" ? "es" : "en";
      b.textContent = other.toUpperCase();
      b.setAttribute("lang", other);
      b.setAttribute("aria-label", other === "en" ? "Switch to English" : "Ver en español");
      b.title = b.getAttribute("aria-label");
      b.onclick = function () { setLang(other); };
    });
  }

  window.I18N = { lang: lang, t: t, setLang: setLang };

  // En inglés se oculta la página hasta traducirla, para que no se vea el español un instante.
  if (lang === "en") root.classList.add("i18n-pending");
  function ready() {
    try { translatePage(); } finally { root.classList.remove("i18n-pending"); }
    paintButtons();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
  setTimeout(function () { root.classList.remove("i18n-pending"); }, 1500);
})();
