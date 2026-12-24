// Menú móvil: el botón de tres rayas abre y cierra el panel de enlaces.
(function () {
  var btn = document.querySelector(".nav-toggle");
  var panel = document.getElementById("navlinks");
  if (!btn || !panel) return;
  function set(open) {
    panel.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  }
  btn.addEventListener("click", function (e) { e.stopPropagation(); set(!panel.classList.contains("open")); });
  document.addEventListener("click", function (e) {
    if (panel.classList.contains("open") && !panel.contains(e.target)) set(false);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
})();

// Menú de escritorio en una sola línea: si los enlaces no caben (pantallas medianas,
// con sesión iniciada aparecen "Novedades" y el nombre de usuario, o el inglés, que es más largo),
// se usa el menú de tres rayas en lugar de partirlo en dos líneas.
(function () {
  var nav = document.querySelector(".nav-wide"), root = document.documentElement;
  if (!nav) return;
  function check() {
    root.classList.remove("menu-compacto");
    if (getComputedStyle(nav).display === "none") return;          // móvil: ya usa las tres rayas
    var ys = [];
    for (var i = 0; i < nav.children.length; i++) {
      var r = nav.children[i].getBoundingClientRect();
      if (r.width) ys.push(r.top + r.height / 2);
    }
    if (ys.length && Math.max.apply(null, ys) - Math.min.apply(null, ys) > 12) root.classList.add("menu-compacto");
  }
  var pending = 0;
  function later() { cancelAnimationFrame(pending); pending = requestAnimationFrame(check); }
  check();
  window.addEventListener("resize", later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  new MutationObserver(later).observe(nav, { childList: true, subtree: true, characterData: true });
})();
