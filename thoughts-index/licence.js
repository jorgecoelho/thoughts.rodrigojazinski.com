/* The site's licence in a box over the page (thoughts_prototype/licence.py): the footer's "Licence" opens it; its ×, Esc
   or a press outside it closes it. Without the script, or without <dialog>, the link opens LICENSE itself. */
(function () {
  "use strict";
  var box = document.querySelector("dialog.lic");
  if (!box || !box.showModal) return;
  var root = document.documentElement, body = box.querySelector(".lic-body"), from = null;
  function shut() {
    if (!box.open || box.classList.contains("closing")) return;
    var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.classList.add("closing");
    setTimeout(function () { box.classList.remove("closing"); box.close(); }, calm ? 0 : 210);
  }
  document.querySelectorAll("[data-licence]").forEach(function (a) {
    a.addEventListener("click", function (ev) {
      ev.preventDefault();
      from = a;
      root.classList.add("lic-open");
      box.showModal();
      body.scrollTop = 0;
      box.querySelector(".lic-x").focus({ preventScroll: true });
    });
  });
  box.addEventListener("close", function () { root.classList.remove("lic-open"); if (from) from.focus({ preventScroll: true }); });
  box.addEventListener("cancel", function (ev) { ev.preventDefault(); shut(); });   // Esc: closes with the same fade
  box.querySelector(".lic-x").addEventListener("click", shut);
  box.addEventListener("click", function (ev) { if (ev.target === box) shut(); });   // a press on the blurred page around it
})();
