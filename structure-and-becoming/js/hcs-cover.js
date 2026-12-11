/* Structure and Becoming, guided edition: the cover (EXPERIENCE.md 5.3) and the guide (BRIEF.md section 4).
   The cover sequence, about six seconds, on every visit, skipped by any key, click or scroll (no button):
   one cell lights (hexagram 1); the other 63 form around it as shells; the worked example, 1 to 64, is played by the set itself,
   with sound only if sound is already on; the cloud opens around the route; the title and author fade in. Under reduced motion
   only the last frame is shown. Scrolling past the cover pulls the camera back. The essay's text is never animated by scroll.
   The guide is three screens, skippable, reopened with the ? in the top bar; the only thing kept is that it was closed, and only when
   the reader presses Skip or Done. */
(function () {
  "use strict";
  var C = window.HCS, U = window.HCS_UI, L = window.HCS_LATTICE, RUN = window.HCS_RUN, A = window.HCS_AUDIO, S = window.HCS_SETHELP, N = window.HCS_NAMES;
  var hero = document.getElementById("cover-hero"), stage = document.getElementById("cover-stage");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* ---------------------------------------------------------------- the guide */
  var SCREENS = [
    "This is the essay as deposited. Interactive figures open beneath the essay's own figures; they compute everything in your browser by the essay's rules, and say which rules.",
    "Choose two hexagrams anywhere and they follow you through the page.",
    "Sound is off until you switch it on."
  ];
  var dlg = document.createElement("dialog"), idx = 0;
  dlg.className = "guide-dlg"; dlg.setAttribute("aria-labelledby", "guide-title");
  dlg.innerHTML = '<h2 id="guide-title" class="guide-h">How this page works <span class="guide-n"></span></h2><p class="guide-p"></p><div class="guide-bar"><button type="button" class="btn" data-g="back">Back</button><button type="button" class="btn btn-primary" data-g="next">Next</button><button type="button" class="btn" data-g="skip">Skip</button></div>';
  document.body.appendChild(dlg);
  function show() {
    dlg.querySelector(".guide-p").textContent = SCREENS[idx]; dlg.querySelector(".guide-n").textContent = "(" + (idx + 1) + " of " + SCREENS.length + ")";
    dlg.querySelector("[data-g=back]").hidden = idx === 0; dlg.querySelector("[data-g=next]").textContent = idx === SCREENS.length - 1 ? "Done" : "Next"; dlg.querySelector("[data-g=skip]").hidden = idx === SCREENS.length - 1;
  }
  function openGuide() { idx = 0; show(); if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", ""); }
  function closeGuide(seen) { if (seen) store("hcs-guide-seen", "1"); if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  dlg.addEventListener("click", function (e) {
    var g = e.target.getAttribute && e.target.getAttribute("data-g");
    if (g === "back") { idx = Math.max(0, idx - 1); show(); } else if (g === "next") { if (idx === SCREENS.length - 1) closeGuide(true); else { idx++; show(); } } else if (g === "skip") closeGuide(true);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-guide-open]"), function (b) { b.addEventListener("click", openGuide); });

  /* ---------------------------------------------------------------- the stage */
  if (!hero || !stage || !L || !C) return;
  var lat = L.create(stage, { mapping: "B", wrapCue: false, tint: true, label: "The " + N.displayCube + ": the worked example, hexagram 1 to hexagram 64." });
  lat.canvas.style.pointerEvents = "none"; lat.canvas.setAttribute("tabindex", "-1"); lat.readout.hidden = true; lat.rest(true);
  var R = null, timers = [], raf = 0, finished = false, soundLine = hero.querySelector(".cover-sound");
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function finalFrame() {                                             /* the cloud around the route, start and destination at full */
    var a = C.val(1), b = C.val(64), spec = {};
    C.cloud(a, b).forEach(function (v) { spec[v] = { role: "cloud", level: C.LEVEL.cloud }; });
    C.routes(a, b)[0].route.forEach(function (v) { spec[v] = { role: "route", level: C.LEVEL.cloud }; });
    spec[a] = { role: "start" }; spec[b] = { role: "dest" };
    lat.setOnly(null); lat.setExplode(1); lat.paint(spec);
  }
  function finish() {
    if (finished) return; finished = true;
    timers.forEach(clearTimeout); cancelAnimationFrame(raf);
    if (R) { R.stop(); R = null; } if (A && A.ctx) A.silence();
    finalFrame(); hero.classList.remove("seq"); hero.classList.add("seq-done"); syncSound();
    window.removeEventListener("keydown", skip, true); hero.removeEventListener("click", skip); window.removeEventListener("wheel", skip);
    if (!read("hcs-guide-seen")) setTimeout(openGuide, reduce.matches ? 400 : 1300);
  }
  function skip(e) { if (e && e.type === "keydown" && (e.key === "Tab" || e.metaKey || e.ctrlKey || e.altKey)) return; finish(); }
  function syncSound() { if (soundLine) soundLine.hidden = !!(A && A.enabled); }
  if (A) A.on(syncSound);

  if (reduce.matches) { finish(); }
  else {
    hero.classList.add("seq"); var skipBtn = hero.querySelector(".cover-skip"); if (skipBtn) { skipBtn.hidden = false; skipBtn.addEventListener("click", function (e) { e.stopPropagation(); finish(); }); }
    window.addEventListener("keydown", skip, true); hero.addEventListener("click", skip); window.addEventListener("wheel", skip, { passive: true });
    var start = C.val(1), spec1 = {}; spec1[start] = { role: "start" };
    lat.setOnly([start]); lat.setExplode(1.6); lat.paint(spec1);                    /* 1. one cell lights: hexagram 1 */
    later(function () {                                                              /* 2. the other 63 appear as shells, the lattice forming around it */
      lat.setOnly(null); var t0 = performance.now();
      (function form(now) { var t = Math.min(1, (now - t0) / 1200), e = 1 - Math.pow(1 - t, 3); lat.setExplode(1.6 - 0.6 * e); if (t < 1 && !finished) raf = requestAnimationFrame(form); })(t0);
    }, 1300);
    later(function () {                                                              /* 3. the worked example is played, one step per beat */
      var P = S.presets()[0], a = C.val(1);
      R = RUN.create({ programme: "casting", phi: 0, p: 0.5 }); R.stop(); R.fast(30); S.setFaceFast(R, a); R.press(P.pads, P.spacing, 50);
      R.fastUntil(function (s) { var pd = s.handheld.pending; return pd && s.T === pd.windowEnd; }, 20000);
      A.context = function () { return { sector: R ? R.set.sectorNow() : 3 }; };
      R.on(function (events) { if (A.ready() && R) A.consume(events, A.clock(R.set.T, R.rate), { noVib: true }); });   /* sound only if it is already on; the cover never vibrates */
      R.onTick(function (T) { if (finished) return; lat.paintView(R.set.display.view(T)); });
      R.on(function (events) { events.forEach(function (e) { if (e.kind === "info" && e.what === "end") later(function () { if (R) R.stop(); lat.setOnly(null); }, 100); }); });
      R.start();
    }, 2700);
    later(function () { finalFrame(); }, 2700 + 2499 + 200);                         /* 4. the cloud opens around the route */
    later(finish, 2700 + 2499 + 1300);                                               /* the title and author fade in */
  }

  /* scrolling past the cover pulls the camera back (the essay's text is not touched) */
  if (!reduce.matches) {
    var sc = document.querySelector("#cover .panel-scroll");
    var onScroll = function () {
      if (!finished) return; var y = sc && sc.scrollTop > 0 ? sc.scrollTop : window.scrollY, p = Math.max(0, Math.min(1, y / Math.max(1, hero.offsetHeight)));
      lat.setView(-0.62 + p * 0.7, 0.38 - p * 0.15, 1 - 0.38 * p);
    };
    window.addEventListener("scroll", onScroll, { passive: true }); if (sc) sc.addEventListener("scroll", onScroll, { passive: true });
  }
})();
