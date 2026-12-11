/* Structure and Becoming, guided edition: the play page (structure-and-becoming-interact.html), a workstation for the set.
   The set of section 6 on its own, laid out like an instrument's workstation: a transport bar across the top, the handheld cube on
   the left, the display cube in the centre, an inspector on the right and a dock beneath (takes, messages, sound outputs, variants).
   It builds the same figure as the essay page, HCS_FIGURES.set, into the workstation's slots; every rule stays in hcs-core.js and
   hcs-state.js. What this file adds are the edition's tools, not the essay's: takes (record, play back, download as WAV, MIDI, CSV
   and JSON), Stop, the rate, the oscilloscope, spectrum and level meter, the inspector's readouts, saved set-ups and the keyboard
   shortcuts. A take keeps the inputs the set read at every scan and plays them back through the same rules, so that a playback is
   exact. A link of the form #play?p=casting&from=13&o=3&q=5&t=62719 replays that cast (BRIEF.md I18). Nothing is stored except
   the reader's theme and the set-ups they save. */
(function () {
  "use strict";
  var C = window.HCS, A = window.HCS_AUDIO, FIG = window.HCS_FIGURES, N = window.HCS_NAMES, U = window.HCS_UI, S = window.HCS_SETHELP;
  var $ = function (id) { return document.getElementById(id); };
  /* The start screen's loading bar follows the real steps of setting up the workstation, as each completes; it never waits on a
     timer, and the buttons are enabled at most about 300 ms after the last step (the bar's own easing). */
  var SPLASH_STEPS = 8, splashDone = 0, splashReady = false, splashEl = $("lab-splash");
  function splashStep(words) {
    splashDone = Math.min(SPLASH_STEPS, splashDone + 1);
    if (!splashEl) return;
    var pc = Math.round(splashDone / SPLASH_STEPS * 100), bar = splashEl.querySelector(".lab-splash-bar");
    bar.setAttribute("aria-valuenow", String(pc)); bar.querySelector("span").style.width = pc + "%";
    $("lab-splash-st").textContent = words;
  }
  splashStep("Scripts loaded");
  var HD = JSON.parse(document.getElementById("hcs-data").textContent);
  C.load(HD.table);
  splashStep("The hexagram tables read: 64 hexagrams, their lines, trigrams and positions");
  var live = $("live"), reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function say(m) { if (!live) return; live.textContent = ""; setTimeout(function () { live.textContent = m; }, 30); }
  function darkNow() { var t = document.documentElement.dataset.theme; return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode: nothing is kept */ } }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function h(tag, attrs, html) { var e = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]); }); if (html !== undefined) e.innerHTML = html; return e; }
  function esc(s) { return U.esc(String(s)).replace(/"/g, "&quot;"); }
  var commas = S.commas;
  Array.prototype.forEach.call(document.querySelectorAll("[data-theme-toggle]"), function (b) {
    b.addEventListener("click", function () { var t = darkNow() ? "light" : "dark"; document.documentElement.dataset.theme = t; store("site-theme", t); store("hcs-theme", t); });
  });
  function parseHash() {
    var hs = decodeURIComponent(location.hash.slice(1)), q = hs.indexOf("?"), id = q < 0 ? hs : hs.slice(0, q), params = {};
    if (q >= 0) hs.slice(q + 1).split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) params[kv.slice(0, i)] = kv.slice(i + 1); });
    return { id: id, params: params };
  }
  var labEl = $("set-body"), hashAtLoad = parseHash();       /* read before the set writes its programme into the address */
  if (!labEl || !FIG || !FIG.set) return;
  var phone = window.matchMedia("(max-width: 899px), (max-height: 559px)");
  var compact = window.matchMedia("(max-width: 1339px), (max-height: 559px)");   /* the bar folds its tools into ⋯ (hcs-lab.css, same query) */

  /* ================================================================ panels: the dock's tabs and, on a phone, the panel tabs */
  var dockTabs = Array.prototype.slice.call(document.querySelectorAll(".lab-dock-tabs [role=tab]"));
  function dockTab(id, focus) {
    dockTabs.forEach(function (t) {
      var on = t.id === "lab-t-" + id; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = !on; if (on && focus) t.focus();
    });
    $("lab-msgs-tools").hidden = id !== "msgs";
    if (id === "takes") drawTakes();
  }
  dockTabs.forEach(function (t, i) {
    t.addEventListener("click", function () { dockTab(t.id.slice(6)); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
      e.preventDefault(); dockTab(dockTabs[(i + d + dockTabs.length) % dockTabs.length].id.slice(6), true);
    });
  });
  var panelBtns = Array.prototype.slice.call(document.querySelectorAll(".lab-tabs [data-tab]"));
  function panel(id) {
    labEl.setAttribute("data-tab", id);
    panelBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-tab") === id)); });
    if (api && api.lat) setTimeout(function () { api.lat.resize(); }, 0);
    if (id === "insp") drawSignal(true);
  }
  panelBtns.forEach(function (b) { b.addEventListener("click", function () { panel(b.getAttribute("data-tab")); }); });
  var more = $("lab-more"), tools = $("lab-tools");
  function closeMore() { tools.classList.remove("is-open"); more.setAttribute("aria-expanded", "false"); }
  more.addEventListener("click", function () { var o = !tools.classList.contains("is-open"); tools.classList.toggle("is-open", o); more.setAttribute("aria-expanded", String(o)); });
  document.addEventListener("pointerdown", function (e) { if (tools.classList.contains("is-open") && !tools.contains(e.target) && e.target !== more) closeMore(); }, true);

  /* ================================================================ the set, built into the workstation's slots */
  var api = null, hookEvents = [], hookChange = [];
  var slots = {
    programme: $("lab-prog"), rack: $("lab-rack-body"), centre: $("lab-cube"), status: $("lab-status"), msgs: $("lab-p-msgs"), snd: $("lab-p-snd"),
    variants: $("lab-p-var"), replay: h("div", { "class": "lab-replay" }), guide: $("lab-guide"), clear: $("lab-msgs-tools"),
    onEvents: function (ev) { hookEvents.forEach(function (f) { f(ev); }); },
    onChange: function (what, v) { hookChange.forEach(function (f) { f(what, v); }); },
    beforeReplay: function () { endTakeWork(); }
  };
  var ctx = {
    C: C, N: HD.numbers, essay: HD.essay, NAMES: N, say: say, reduce: reduce, playUrl: "structure-and-becoming-interact.html", essayUrl: "structure-and-becoming.html", full: true, slots: slots,
    params: function () { var p = parseHash(); return p.id === "play" ? p.params : {}; },
    setState: function (o) {
      var q = Object.keys(o).filter(function (k) { return o[k] !== null && o[k] !== undefined && o[k] !== ""; }).map(function (k) { return k + "=" + encodeURIComponent(o[k]); }).join("&");
      try { history.replaceState(null, "", "#play" + (q ? "?" + q : "")); } catch (e) { /* file:// in some browsers */ }
    }
  };
  try { FIG.set(labEl, ctx); } catch (err) { labEl.insertAdjacentHTML("afterbegin", "<p>The set could not be shown.</p>"); if (window.console) console.error(err); return; }
  splashStep("The face, the tilt dial and the pressure built; the state machine of the set ready");
  api = labEl.__api; var R = api.R, H = function () { return R.set.handheld; };
  /* the handheld cube's rack: Reset in its heading */
  api.resetButton.classList.add("lab-h-btn"); api.resetButton.title = "Restore the start-up of section 1.4: Casting, hexagram 2, cast number 1"; $("lab-rack-h").appendChild(api.resetButton);
  api.resetButton.addEventListener("click", function () { endTakeWork(); }, true);

  /* ================================================================ sound: the header control (voice, room, vibration) and a level meter */
  A.init();
  var sndHost = h("span", { "class": "sound-host" }); $("lab-snd").appendChild(sndHost); A.mount(sndHost);
  splashStep("Sound prepared, and silent until you switch it on");
  var meter = h("span", { "class": "lab-meter", role: "meter", "aria-label": "Level of the page's sound, peak in dBFS", "aria-valuemin": "-60", "aria-valuemax": "0", "aria-valuenow": "-60", title: "Level of the page's sound (peak, dBFS)" });
  var meterFill = h("span", { "class": "lab-meter-fill" }), meterPeak = h("span", { "class": "lab-meter-peak" }); meter.appendChild(meterFill); meter.appendChild(meterPeak);
  $("lab-snd").appendChild(meter);

  /* ================================================================ the transport */
  var ICON = {
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4l8.6-5.2z"/></svg>',
    stop: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="3.5" width="9" height="9" rx="1"/></svg>',
    rec: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="4.6"/></svg>'
  };
  var tpEl = $("lab-tp");
  function tbtn(cls, icon, label, title, fn) { var b = h("button", { type: "button", "class": "lab-tbtn " + cls, "aria-label": label, title: title }, icon + '<span class="lab-tbtn-l">' + esc(label) + "</span>"); b.addEventListener("click", fn); tpEl.appendChild(b); return b; }
  /* Play and Stop. The page opens at rest: the set's clock at 0 and not running. Play starts the live set (or, with a take selected,
     plays the take); Stop pauses everything: the clock stops, the sound is silenced, and a transition under way waits where it is
     until Play resumes it. A press on the face, or a change of programme, while the set is stopped starts it as well. */
  function playPressed() { if (R.running) stopAll(); else if (selTake()) playTake(selTake()); else goLive(true); }
  var playB = tbtn("lab-play", ICON.play, "Play", "Play: start the set (P)", playPressed);
  var stopB = tbtn("lab-stop", ICON.stop, "Stop", "Stop: pause the set and silence it (S)", function () { stopAll(); });
  var recB = tbtn("lab-rec", ICON.rec, "Record", "Record a take (R)", function () { toggleRecord(); });
  playB.setAttribute("aria-pressed", "false"); recB.setAttribute("aria-pressed", "false");
  var rateL = h("label", { "class": "lab-rate", title: "The whole set's clock, live touch included" }, "<span>Rate</span> "), rateS = h("select", { "class": "fx-select", "aria-label": "Rate of the set's clock" });
  [["1", "1×"], ["0.5", "½×"], ["0.25", "¼×"]].forEach(function (o) { rateS.appendChild(h("option", { value: o[0] }, o[1])); });
  rateS.addEventListener("change", function () { R.setRate(+rateS.value); say(+rateS.value === 1 ? "Rate 1: real time." : "Slowed: the set's clock runs at " + rateS.value + " of real time, live touch included."); syncTransport(); });
  rateL.appendChild(rateS); tpEl.appendChild(rateL);
  var lcd = h("div", { "class": "lab-lcd", role: "timer", "aria-label": "Time" }), lcdT = h("span", { "class": "lab-lcd-t" }, "00:00.00"), lcdL = h("span", { "class": "lab-lcd-l" }, "set");
  lcd.appendChild(lcdL); lcd.appendChild(lcdT); tpEl.appendChild(lcd);
  function fmtTime(ms) { ms = Math.max(0, Math.floor(ms)); var m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, cs = Math.floor(ms / 10) % 100; return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s + "." + (cs < 10 ? "0" : "") + cs; }
  function syncTransport() {
    var t = selTake(), on = !!R.running;
    playB.disabled = false; playB.setAttribute("aria-pressed", String(on)); playB.classList.toggle("is-on", on);
    playB.title = on ? (pb ? "Stop playing " + pb.tk.name + " (P)" : "The set is running: press to stop it (P)") : (t ? "Play " + t.name + " (P)" : "Play: start the set (P)");
    stopB.disabled = !on && !rec;
    lcd.classList.toggle("is-stopped", !on); labEl.classList.toggle("is-stopped", !on);
    recB.setAttribute("aria-pressed", String(!!rec)); recB.classList.toggle("is-on", !!rec); recB.classList.toggle("is-finishing", !!(rec && rec.finishing));
    recB.title = rec ? (rec.finishing ? "Finishing the take as the transition ends; press again to end it now (R)" : "End the take (R)") : "Record a take (R)";
    recB.querySelector(".lab-tbtn-l").textContent = rec ? (rec.finishing ? "Finishing" : "Recording") : "Record";
    labEl.classList.toggle("is-recording", !!rec); labEl.classList.toggle("is-playing-take", !!pb);
    lcd.classList.toggle("is-rec", !!rec); lcd.classList.toggle("is-slow", +rateS.value !== 1);
    Array.prototype.forEach.call($("lab-prog").querySelectorAll("button"), function (b) { b.disabled = !!pb; });
    api.busy(!!(rec || pb));
  }

  /* ================================================================ takes */
  var takes = [], sel = -1, rec = null, pb = null, takeNo = 1, lastF = 0;
  function selTake() { return takes[sel] || null; }       /* a take is selected only when chosen (or just recorded); none: Play starts the live set */
  var KEEP = { msg: 1, midi: 1, osc: 1, info: 1 };
  function snapshot(inp) { var o = { pads: inp.pads.slice().sort(function (a, b) { return a - b; }) }; if (inp.accel) o.accel = inp.accel.slice(); else o.phi = inp.phi; if (typeof inp.P === "number") o.P = inp.P; else o.p = inp.p; return o; }
  function startRecording() {
    if (pb) stopPlayback(false);
    var Hh = H(), st = { programme: api.programme(), face: C.kw(Hh.face), phi: typeof R.input.phi === "number" ? R.input.phi : 0, p: R.input.p, accel: R.input.accel ? R.input.accel.slice() : null };
    if (A.ctx) A.silence();
    var i0 = api.rearm(st);
    rec = { T0: R.set.T, i0: typeof i0 === "number" ? i0 : R.set.trace.length, inputs: [], progs: [], last: "", st: st, variants: api.variants(), order: api.playerOrder(), sector0: R.set.sectorNow(), finishing: false, capT: 0 };
    R.tap = function (T, inp) {
      var sn = snapshot(inp), k = JSON.stringify(sn); if (k === rec.last) return;
      rec.last = k; sn.t = T - rec.T0; rec.inputs.push(sn);
    };
    lastF = 0; syncTransport(); say("Recording a take. The set starts afresh from hexagram " + st.face + ". Press Record again to end it.");
  }
  function toggleRecord() {
    if (!rec) { startRecording(); return; }
    var Hh = H();
    if (!rec.finishing && (Hh.cur || Hh.pending)) { rec.finishing = true; rec.capT = R.set.T + 60000; syncTransport(); say("The take ends when the transition ends. Press Record again to end it now."); return; }
    finishRecording();
  }
  function finishRecording() {
    if (!rec) return;
    var Hh = H(), T1 = R.set.T, r = rec; rec = null; R.tap = null;
    /* The trace keeps a seed's temporal signature in the field t (hcs-state.js); its time is that of the cast message sent with it. */
    var tr = R.set.trace, evs = [];
    for (var i = r.i0; i < tr.length; i++) {
      var e = tr[i]; if (!KEEP[e.kind]) continue;
      var o = {}; Object.keys(e).forEach(function (k) { o[k] = e[k]; });
      if (e.kind === "info" && e.what === "seed") { o.sig = e.t; o.t = tr[i + 1] ? tr[i + 1].t : T1; }
      if (o.t >= T1) continue;
      o.t -= r.T0; evs.push(o);
    }
    var tk = { format: "hcs-take-1", name: "Take " + (takeNo++), created: new Date().toISOString(), programme: r.st.programme, start: { face: r.st.face, phi: r.st.phi, p: r.st.p, accel: r.st.accel }, sector0: r.sector0,
      variants: r.variants, playerOrder: r.order, durMs: T1 - r.T0, setT0: r.T0, cut: !!(Hh.cur || Hh.pending), inputs: r.inputs, programmes: r.progs, events: evs };
    summarise(tk); takes.push(tk); sel = takes.length - 1; saveTake(tk);
    syncTransport(); drawTakes(); dockTab("takes");
    say(tk.name + " recorded: " + fmtTime(tk.durMs) + ", " + tk.casts.length + (tk.casts.length === 1 ? " cast." : " casts.") + " Play plays it back.");
  }
  /* what a clip shows: each cast, its route of hexagrams, and the pressure and tilt that a replay link needs */
  function summarise(tk) {
    var casts = [], seed = null, inputAt = function (t) { var s = null; tk.inputs.forEach(function (x) { if (x.t <= t) s = x; }); return s; };
    tk.events.forEach(function (e) {
      if (e.kind === "info" && e.what === "seed") seed = e;
      if (e.kind === "msg" && e.type === "cast") {
        var inp = inputAt(e.t), c = { no: e.cast, t: e.t, programme: e.programme, start: e.start, dest: e.dest, order: e.order.slice(), sector: e.sector, level: e.level, seed: e.seed, stepMs: e.stepMs,
          sig: seed ? seed.sig : null, P: seed ? seed.P : null, phi: inp && typeof inp.phi === "number" ? inp.phi : null, route: C.routeOf(C.val(e.start), e.order).map(C.kw), completed: null };
        casts.push(c);
      }
      if (e.kind === "msg" && e.type === "stop") casts.forEach(function (c) { if (c.no === e.cast) c.completed = e.completed; });
    });
    tk.casts = casts;
    tk.notes = tk.events.filter(function (e) { return e.kind === "midi" && (e.type === "on" || e.type === "off"); }).length;
  }
  function takeLink(tk) {
    var c = tk.casts[0]; if (!c || c.sig === null) return "";
    return api.linkFor({ _prog: c.programme, start: c.start, sector: c.sector, level: c.level, _sig: c.sig, _P: c.P, _phi: c.phi }, tk.variants);
  }
  function playTake(tk) {
    if (rec) finishRecording();
    if (pb) stopPlayback(false);
    if (A.ensure()) say("Sound switched on. The speaker button turns it off.");
    api.setVariants(tk.variants || {}, tk.playerOrder || [], true);
    api.rearm({ programme: tk.programme, face: tk.start.face, phi: tk.start.phi, p: tk.start.p, accel: tk.start.accel });
    var T0 = R.set.T, i = 0, j = 0;
    pb = { tk: tk, T0: T0 };
    R.feed = function (T) {
      var rel = T - T0, x;
      while (i < tk.inputs.length && tk.inputs[i].t <= rel) {
        x = tk.inputs[i++]; R.input.pads = x.pads.slice();
        if (x.accel) R.input.accel = x.accel.slice(); else { R.input.accel = null; R.input.phi = x.phi; }
        if (typeof x.P === "number") R.input.P = x.P; else { R.input.P = null; R.input.p = x.p; }
      }
      while (j < tk.programmes.length && tk.programmes[j].t <= rel) api.setProgramme(tk.programmes[j++].k);
      if (rel >= tk.durMs) { R.feed = null; R.input.pads = []; setTimeout(function () { endPlayback(); }, 0); }
    };
    syncTransport(); drawTakes(); say("Now playing " + tk.name + ".");
  }
  /* A take plays to its end and the set stops there, as the take did (a take ended during a transition stops with it). */
  function endPlayback() {
    if (!pb) return; var tk = pb.tk; pb = null; R.stop(); if (A.ctx) A.silence();
    syncTransport(); drawTakes(); say(tk.name + " played to its end. The set is stopped.");
  }
  function stopPlayback(sayIt) {
    if (!pb) return; var tk = pb.tk; pb = null; R.feed = null; R.input.pads = []; R.stop(); if (A.ctx) A.silence();
    syncTransport(); drawTakes(); if (sayIt) say("Stopped " + tk.name + ".");
  }
  /* Stop: the set's clock pauses, so nothing advances (a transition, Teaching's routes, the King Wen sequence) and nothing is
     sent; the sounding note is silenced. Play resumes from the same scan: the transition goes on, and its next steps sound. */
  function stopAll() {
    if (rec) finishRecording();
    if (pb) { stopPlayback(true); return; }
    var was = R.running; R.stop(); R.input.pads = []; R.queue = []; if (A.ctx) A.silence();
    syncTransport(); drawInspector();
    var Hh = H(); say(was ? "Stopped." + (Hh.cur || Hh.pending ? " The transition waits where it is; Play resumes it." : "") : "The set is already stopped.");
  }
  function goLive(fromPlay) {
    if (R.running) return; if (pb) return;
    if (fromPlay && A.ensure()) say("Sound switched on. The speaker button turns it off.");
    R.start(); syncTransport();
  }
  /* anything that resets the set (Reset, a replay link, a set-up) ends a take first, so that a take never spans a reset */
  function endTakeWork() { if (rec) finishRecording(); if (pb) { pb = null; R.feed = null; R.input.pads = []; syncTransport(); } }
  hookChange.push(function (what, v) { if (what === "programme" && rec && !pb) rec.progs.push({ t: R.set.T - rec.T0, k: v }); });
  var quietProg = false;
  hookChange.push(function (what) { if (what === "programme" && !quietProg && !R.running && !pb) goLive(false); });   /* a programme chosen while stopped starts the set */
  /* a press on the face while the set is stopped starts it, before the face reads the touch */
  ["pointerdown", "keydown"].forEach(function (t) {
    $("lab-rack-body").addEventListener(t, function (e) {
      if (!e.target.closest || !e.target.closest("svg.face")) return;
      if (t === "keydown" && !/^[1-6 ]$/.test(e.key)) return;
      if (!R.running && !pb) { goLive(false); say("The set is running."); }
    }, true);
  });
  /* the transport follows the runner whoever starts or stops it (a replay link, Reset, a take) */
  var rStart = R.start, rStop = R.stop;
  R.start = function () { rStart(); if (api) setTimeout(function () { syncTransport(); drawInspector(); }, 0); };
  R.stop = function () { rStop(); if (api) setTimeout(function () { syncTransport(); drawInspector(); }, 0); };

  /* ---------------------------------------------------------------- the Takes panel */
  var takesP = $("lab-p-takes");
  var takesBar = h("div", { "class": "fx-controls lab-takes-bar" });
  var recB2 = h("button", { type: "button", "class": "fx-btn lab-rec2" }, ICON.rec + " Record a take"); recB2.addEventListener("click", function () { toggleRecord(); }); takesBar.appendChild(recB2);
  var loadL = h("label", { "class": "fx-btn lab-load" }, "Open a take (JSON)"), loadI = h("input", { type: "file", accept: ".json,application/json", "class": "visually-hidden" });
  loadL.appendChild(loadI); takesBar.appendChild(loadL);
  loadI.addEventListener("change", function () {
    var f = loadI.files && loadI.files[0]; if (!f) return;
    var rd = new FileReader(); rd.onload = function () { try { addLoaded(JSON.parse(rd.result)); } catch (e) { say("That file is not a take saved from this page."); takeMsg.textContent = "That file is not a take saved from this page."; } loadI.value = ""; }; rd.readAsText(f);
  });
  var takeMsg = h("span", { "class": "fx-cap lab-take-msg", role: "status" }); takesBar.appendChild(takeMsg);
  takesP.appendChild(takesBar);
  var takeList = h("ol", { "class": "lab-takes", "aria-label": "Takes" }); takesP.appendChild(takeList);
  var rpWrap = h("div", { "class": "lab-replay-wrap" }, "<p class='fx-cap'>Replay a cast from a link (each cast in the log has <b>Copy link</b>):</p>"); rpWrap.appendChild(slots.replay); takesP.appendChild(rpWrap);
  function addLoaded(o) {
    var tk = o && o.take ? o.take : o;
    if (!tk || tk.format !== "hcs-take-1" || !Array.isArray(tk.inputs) || !Array.isArray(tk.events) || !tk.start || typeof tk.durMs !== "number") throw new Error("not a take");
    tk.name = (tk.name || "Take") + " (opened)"; tk.programmes = tk.programmes || []; tk.id = newId(); summarise(tk); takes.push(tk); sel = takes.length - 1; saveTake(tk); drawTakes(); syncTransport();
    takeMsg.textContent = tk.name + " added."; say(tk.name + " added. Play plays it back.");
  }
  function drawTakes() {
    var n = takes.length; $("lab-takes-n").textContent = n ? String(n) : "";
    recB2.innerHTML = ICON.rec + (rec ? (rec.finishing ? " Finishing…" : " End the take") : " Record a take"); recB2.classList.toggle("is-on", !!rec);
    if (!n) { takeList.innerHTML = "<li class='lab-empty'>No takes yet. Press <b>Record</b> (or R), play the face, then press it again. A take can be played back exactly, and downloaded as sound (WAV), MIDI, CSV or JSON.</li>"; return; }
    takeList.innerHTML = "";
    takes.forEach(function (tk, i) {
      var li = h("li", { "class": "lab-take" + (i === sel ? " is-sel" : "") + (pb && pb.tk === tk ? " is-playing" : "") });
      var head = h("div", { "class": "lab-take-head" });
      var name = h("button", { type: "button", "class": "lab-take-name", "aria-pressed": String(i === sel), title: "Select this take, so that Play plays it; press again to deselect" }, esc(tk.name));
      name.addEventListener("click", function () { sel = sel === i ? -1 : i; drawTakes(); syncTransport(); say(sel === i ? tk.name + " selected: Play plays it." : "No take selected: Play starts the live set."); });
      var vk = Object.keys(tk.variants || {});
      head.appendChild(name);
      head.appendChild(h("span", { "class": "lab-take-meta" }, esc(N.programme[tk.programme] || tk.programme) + " · " + fmtTime(tk.durMs) + " · " + tk.casts.length + (tk.casts.length === 1 ? " cast" : " casts") + " · " + Math.floor(tk.notes / 2) + " notes" + (vk.length ? " · " + vk.length + " variant" + (vk.length > 1 ? "s" : "") : "") + (tk.cut ? " · ended during a transition" : "")));
      li.appendChild(head);
      var cv = h("canvas", { "class": "lab-roll", "aria-hidden": "true", width: "600", height: "56" }); li.appendChild(cv);
      var route = h("p", { "class": "lab-take-route" });
      route.innerHTML = tk.casts.length ? tk.casts.slice(0, 6).map(function (c) { var r = c.completed !== null ? c.route.slice(0, c.completed + 1) : c.route; return "<span class='lab-route'>" + r.map(function (x, k) { return "<b" + (k === 0 ? " class='is-a'" : (k === r.length - 1 && c.completed === null ? " class='is-b'" : "")) + ">" + x + "</b>"; }).join("<i>→</i>") + (c.completed !== null ? "<em> stopped</em>" : "") + "</span>"; }).join(" ") + (tk.casts.length > 6 ? " <span class='fx-cap'>and " + (tk.casts.length - 6) + " more</span>" : "") : "<span class='fx-cap'>No cast in this take" + (tk.programme === "exploring" ? " (" + esc(N.programme.exploring) + " marks; it does not cast)" : "") + ".</span>";
      li.appendChild(route);
      var act = h("div", { "class": "lab-take-act" });
      function ab(label, title, fn, cls) { var b = h("button", { type: "button", "class": "fx-btn" + (cls ? " " + cls : ""), title: title }, label); b.addEventListener("click", fn); act.appendChild(b); return b; }
      ab(pb && pb.tk === tk ? ICON.stop + " Stop" : ICON.play + " Play", "Play the take back exactly", function () { sel = i; if (pb && pb.tk === tk) stopPlayback(true); else playTake(tk); }, "lab-take-play");
      ab("WAV", "Download the take's sound (WAV, rendered in your browser)", function (e) { downloadWav(tk, e.currentTarget); }, "lab-dl");
      ab("MIDI", "Download the take's MIDI outputs (standard MIDI file)", function () { saveFile(fileName(tk, "mid"), new Blob([midiFile(tk)], { type: "audio/midi" })); }, "lab-dl");
      ab("CSV", "Download every message and output (CSV)", function () { saveFile(fileName(tk, "csv"), new Blob([csvFile(tk)], { type: "text/csv;charset=utf-8" })); }, "lab-dl");
      ab("JSON", "Download the take (JSON; it can be opened here again)", function () { saveFile(fileName(tk, "json"), new Blob([JSON.stringify(jsonFile(tk), null, 1)], { type: "application/json" })); }, "lab-dl");
      var link = takeLink(tk);
      if (link) ab("Link", "Copy a link that replays the take's first cast", function () { copyText(link); }, "lab-link");
      ab("Delete", "Remove the take from this page", function () { if (pb && pb.tk === tk) stopPlayback(false); takes.splice(i, 1); dropTake(tk); sel = sel === i ? -1 : (sel > i ? sel - 1 : sel); drawTakes(); syncTransport(); }, "lab-del");
      li.appendChild(act);
      takeList.appendChild(li);
      drawRoll(cv, tk);
    });
  }
  function copyText(t) {
    takeMsg.textContent = t;
    try { navigator.clipboard.writeText(t).then(function () { takeMsg.textContent = "Link copied: " + t; say("Link copied."); }, function () { say("Link shown beside the buttons; copy it."); }); } catch (x) { say("Link shown beside the buttons; copy it."); }
  }
  /* a clip: the take's notes as bars (time across, pitch up), the share still to come, f, as a line, and a tick at each cast */
  function cssVar(n, fb) { var v = getComputedStyle(labEl).getPropertyValue(n).trim(); return v || fb; }
  function drawRoll(cv, tk) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth || 600, hh = cv.clientHeight || 56; cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr);
    var g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, hh);
    var dur = Math.max(1, tk.durMs), on = {}, bars = [], lo = 127, hi = 0;
    tk.events.forEach(function (e) {
      if (e.kind !== "osc" || e.addr !== "/cube/note") return;
      var key = e.args[0] + ":" + e.args[1];
      if (e.args[3]) on[key] = e.t; else if (on[key] !== undefined) { bars.push([on[key], e.t, e.args[1]]); delete on[key]; }
    });
    Object.keys(on).forEach(function (k) { bars.push([on[k], dur, +k.split(":")[1]]); });
    bars.forEach(function (b) { lo = Math.min(lo, b[2]); hi = Math.max(hi, b[2]); });
    g.fillStyle = cssVar("--lab-roll-bg", "#0d1014"); g.fillRect(0, 0, w, hh);
    if (lo > hi) { lo = 40; hi = 80; }
    var span = Math.max(12, hi - lo + 4), base = lo - 2, y = function (n) { return hh - 6 - (n - base) / span * (hh - 12); };
    g.strokeStyle = cssVar("--lab-roll-f", "rgba(160,170,180,.5)"); g.lineWidth = 1; g.beginPath(); var started = false;
    tk.events.forEach(function (e) { if (e.kind === "osc" && e.addr === "/cube/timbre") { var x = e.t / dur * w, yy = hh - 3 - e.args[0] * (hh - 8); if (!started) { g.moveTo(x, yy); started = true; } else g.lineTo(x, yy); } });
    g.stroke();
    g.fillStyle = cssVar("--lab-roll-note", "#4FC3D0");
    bars.forEach(function (b) { var x0 = b[0] / dur * w, x1 = Math.max(x0 + 2, b[1] / dur * w); g.fillRect(x0, y(b[2]) - 2, x1 - x0, 4); });
    g.fillStyle = cssVar("--lab-roll-cast", "#E6C44A");
    tk.casts.forEach(function (c) { g.fillRect(c.t / dur * w, 0, 1.5, hh); });
    cv._dur = dur;
  }
  function drawPlayhead() {
    if (!pb) return; var li = takeList.querySelector(".lab-take.is-playing canvas"); if (!li) return;
    var ph = li.parentNode.querySelector(".lab-playhead"); if (!ph) { ph = h("span", { "class": "lab-playhead", "aria-hidden": "true" }); li.parentNode.appendChild(ph); }
    var x = Math.min(1, (R.set.T - pb.T0) / Math.max(1, pb.tk.durMs)); ph.style.left = (li.offsetLeft + x * li.clientWidth) + "px"; ph.style.top = li.offsetTop + "px"; ph.style.height = li.clientHeight + "px";
  }

  /* ---------------------------------------------------------------- files */
  function fileName(tk, ext) { return "structure-and-becoming-" + tk.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "." + ext; }
  function saveFile(name, blob) {
    var a = h("a", { href: URL.createObjectURL(blob), download: name }); a.style.display = "none"; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); takeMsg.textContent = "Saved " + name + ".";
  }
  function voiceWords() {
    var v = { reference: "the reference voice (a sawtooth through the C.8 filter)" }[A.voice] || ("the " + A.voice + " voice (an illustration)");
    return v + (A.voiceMode !== "one" ? ", instruments " + A.voiceMode + " (an illustration)" : "") + ", room " + A.room;
  }
  function downloadWav(tk, btn) {
    btn.disabled = true; var was = btn.textContent; btn.textContent = "Rendering…"; takeMsg.textContent = "Rendering " + tk.name + " in your browser…";
    A.render(tk.events, { t0: 0, durMs: tk.durMs, sector: tk.sector0 }).then(function (buf) {
      var info = { INAM: "Structure and Becoming, the set: " + tk.name, IART: "Rodrigo Jazinski (essay); the guided edition's synthesis", ICOP: "Copyright 2026 Rodrigo Jazinski. CC BY 4.0",
        ICMT: "The page's synthesis of the set's outputs: pitches, timing and filter as specified (Appendix C.8); timbre and room are an illustration. Voice: " + voiceWords() + ". Rendered offline in the browser from the take's events.",
        ISFT: "structure-and-becoming-interact.html", ICRD: tk.created.slice(0, 10) };
      saveFile(fileName(tk, "wav"), new Blob([wavFile(buf, info)], { type: "audio/wav" }));
    }, function (err) { takeMsg.textContent = "The sound could not be rendered: " + err.message; }).then(function () { btn.disabled = false; btn.textContent = was; });
  }
  /* WAV: 16-bit PCM, with a LIST INFO chunk that says what the sound is */
  function wavFile(buf, info) {
    var ch = buf.numberOfChannels, sr = buf.sampleRate, n = buf.length, data = n * ch * 2, chunks = [];
    Object.keys(info).forEach(function (k) { var s = String(info[k]).replace(/[^\x20-\x7E]/g, "-") + "\0"; if (s.length % 2) s += "\0"; chunks.push([k, s]); });
    var listLen = 4 + chunks.reduce(function (a, c) { return a + 8 + c[1].length; }, 0);
    var ab = new ArrayBuffer(44 + 8 + listLen + data), dv = new DataView(ab), o = 0;
    function str(s) { for (var i = 0; i < s.length; i++) dv.setUint8(o++, s.charCodeAt(i)); }
    function u32(v) { dv.setUint32(o, v, true); o += 4; } function u16(v) { dv.setUint16(o, v, true); o += 2; }
    str("RIFF"); u32(ab.byteLength - 8); str("WAVE");
    str("fmt "); u32(16); u16(1); u16(ch); u32(sr); u32(sr * ch * 2); u16(ch * 2); u16(16);
    str("LIST"); u32(listLen); str("INFO"); chunks.forEach(function (c) { str(c[0]); u32(c[1].length); str(c[1]); });
    str("data"); u32(data);
    var chans = []; for (var c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    for (var i = 0; i < n; i++) for (c = 0; c < ch; c++) { var x = Math.max(-1, Math.min(1, chans[c][i])); dv.setInt16(o, x < 0 ? Math.round(x * 32768) : Math.round(x * 32767), true); o += 2; }
    return ab;
  }
  /* MIDI: a standard MIDI file, format 0, one track; 500 ticks a quarter note at 120 beats a minute, so one tick is one millisecond.
     The notes and controllers are the set's own MIDI outputs (C.8); the messages between the cubes (C.9) are markers. */
  function ascii(s) { return String(s).replace(/→/g, "->").replace(/[^\x20-\x7E]/g, "-"); }
  function msgText(e) {
    var f = { cast: function () { return "cast " + e.cast + ": " + (N.programme[e.programme] || e.programme) + ", " + e.start + " -> " + e.dest + ", order [" + e.order.join(" ") + "], sector " + e.sector + ", level " + e.level + ", seed " + e.seed; },
      step: function () { return "step: cast " + e.cast + ", step " + e.step + ", line " + e.line; }, route: function () { return "route: cast " + e.cast + ", route " + e.route + " of " + e.total; },
      stop: function () { return "stop: cast " + e.cast + ", " + e.completed + " steps completed"; }, mark: function () { return "mark: A " + (e.A === null ? "empty" : e.A) + ", B " + (e.B === null ? "empty" : e.B) + ", relation " + (N.relation[e.relation] || e.relation); } };
    return (f[e.type] ? f[e.type]() : e.type) + " (C.9)";
  }
  function midiFile(tk) {
    var ev = [], seq = 0, sounding = {};
    function meta(t, type, text) { var b = []; for (var i = 0; i < text.length; i++) b.push(text.charCodeAt(i) & 127); ev.push({ t: t, s: seq++, bytes: [0xFF, type].concat(vlq(b.length), b) }); }
    meta(0, 0x03, ascii("Structure and Becoming, the set: " + tk.name));
    ["The set's MIDI outputs (Appendix C.8): note-on and note-off on channel 1, controller 74 (the filter, round(127f)) and controller 123 (silence, sent when a cast press stops a transition).",
     "Markers: the messages between the cubes (Appendix C.9). One tick = 1 ms from the start of the take. Made by the guided edition's play page (an edition's tool, not the essay's)."].forEach(function (x) { meta(0, 0x01, ascii(x)); });
    ev.push({ t: 0, s: seq++, bytes: [0xFF, 0x51, 0x03, 0x07, 0xA1, 0x20] });
    tk.events.forEach(function (e) {
      if (e.kind === "midi") {
        var chn = (e.ch || 1) - 1;
        if (e.type === "on") { ev.push({ t: e.t, s: seq++, bytes: [0x90 | chn, e.note & 127, e.vel & 127] }); sounding[e.note] = (sounding[e.note] || 0) + 1; }
        else if (e.type === "off") { ev.push({ t: e.t, s: seq++, bytes: [0x80 | chn, e.note & 127, 0] }); sounding[e.note] = Math.max(0, (sounding[e.note] || 0) - 1); }
        else ev.push({ t: e.t, s: seq++, bytes: [0xB0 | chn, e.cc & 127, e.value & 127] });
      } else if (e.kind === "msg") meta(e.t, 0x06, ascii(msgText(e)));
    });
    var held = Object.keys(sounding).filter(function (k) { return sounding[k] > 0; });
    if (held.length) { meta(tk.durMs, 0x06, "take ends during a transition: these note-offs are the edition's, not the set's"); held.forEach(function (k) { ev.push({ t: tk.durMs, s: seq++, bytes: [0x80, +k & 127, 0] }); }); }
    ev.sort(function (a, b) { return a.t - b.t || a.s - b.s; });
    var trk = [], last = 0;
    ev.forEach(function (x) { trk = trk.concat(vlq(Math.max(0, Math.round(x.t - last))), x.bytes); last = Math.max(last, Math.round(x.t)); });
    trk = trk.concat(vlq(Math.max(0, Math.round(tk.durMs - last))), [0xFF, 0x2F, 0x00]);
    var head = [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0x01, 0xF4], tl = trk.length;
    var out = new Uint8Array(head.length + 8 + tl); out.set(head, 0);
    out.set([0x4D, 0x54, 0x72, 0x6B, (tl >>> 24) & 255, (tl >>> 16) & 255, (tl >>> 8) & 255, tl & 255], head.length); out.set(trk, head.length + 8);
    return out;
  }
  function vlq(n) { var b = [n & 127]; n >>>= 7; while (n) { b.unshift((n & 127) | 128); n >>>= 7; } return b; }
  /* CSV and JSON: every event of the take, one row each, with the clause it comes from */
  var COLS = [
    ["t_ms", "time from the start of the take, in ms"], ["set_t_ms", "time on the set's own clock, in ms"],
    ["source", "msg: a message between the cubes (C.9); midi: a MIDI output (C.8); osc: an Open Sound Control output (C.8); info: a step of the " + N.handheldCube + " that is not an output (C.4 to C.7), kept so that the take can be checked"],
    ["name", "the message (cast, step, route, stop, mark), the MIDI event (note-on, note-off, controller), the OSC address, or the step (cast press, seed, toggle, ignored press, rejected cast, end)"],
    ["cast", "cast number (C.9)"], ["programme", "programme (C.9, Table 7)"], ["start", "start, King Wen number (C.9)"], ["dest", "destination, King Wen number (C.9)"],
    ["order", "the changing lines in the order they change, separated by spaces (C.9, C.3)"], ["sector", "tilt sector 0 to 6 (C.9, C.7)"], ["level", "pressure level 0 to 10 (C.9, C.7)"], ["seed", "seed (C.9, C.4)"],
    ["step_ms_addition", "step length in ms: not a C.9 field; the page's set adds it to cast so that the " + N.displayCube + " can end each step (see the page's notes)"],
    ["step", "step reached, 1 to k (C.9)"], ["line", "line changed (C.9)"], ["route", "route number (C.9, " + N.programme.teaching + ")"], ["total", "number of routes, k! (C.9, " + N.programme.teaching + ")"], ["completed", "steps completed (C.9, stop)"],
    ["A", "hexagram A, King Wen number (C.9, mark)"], ["B", "hexagram B, King Wen number (C.9, mark)"], ["relation", "relation shown (C.9, mark)"],
    ["midi_channel", "MIDI channel (C.8)"], ["midi_note", "MIDI note number (C.8)"], ["note_name", "the note's name (Appendix B)"], ["velocity", "velocity, round(127p) clamped to 1 to 127 (C.8)"],
    ["controller", "MIDI controller: 74 the filter, 123 silence (C.8)"], ["value", "controller value; for 74, round(127f) (C.8)"], ["osc_args", "OSC arguments, separated by spaces (C.8)"],
    ["pads", "pads of the cast press in the order first touched, separated by spaces (C.6)"], ["w_ms", "w, ms from the first touch to the trigger (C.6)"], ["signature", "temporal signature t (C.6)"],
    ["pressure_thousandths", "P, the cast's pressure in thousandths (C.7)"], ["lines", "changing lines chosen by the chance engine (C.5)"], ["face", "hexagram on the face after a toggle, King Wen number (C.6)"],
    ["clauses", "the clauses of Appendix C the event comes from"]
  ];
  function row(e) {
    var r = { t_ms: e.t, set_t_ms: e.t + (e._T0 || 0), source: e.kind, clauses: (e.src || []).join(" ") };
    if (e.kind === "msg") {
      r.name = e.type;
      ["cast", "start", "dest", "sector", "level", "seed", "step", "line", "route", "total", "completed"].forEach(function (k) { if (e[k] !== undefined) r[k] = e[k]; });
      if (e.programme) r.programme = N.programme[e.programme] || e.programme;
      if (e.order) r.order = e.order.join(" ");
      if (e.stepMs !== undefined) r.step_ms_addition = e.stepMs;
      if (e.type === "mark") { r.A = e.A === null ? "" : e.A; r.B = e.B === null ? "" : e.B; r.relation = N.relation[e.relation] || e.relation; }
    } else if (e.kind === "midi") {
      r.name = e.type === "on" ? "note-on" : e.type === "off" ? "note-off" : "controller"; r.midi_channel = e.ch;
      if (e.note !== undefined) { r.midi_note = e.note; r.note_name = C.noteName(e.note); }
      if (e.vel !== undefined) r.velocity = e.vel;
      if (e.cc !== undefined) { r.controller = e.cc; r.value = e.value; }
    } else if (e.kind === "osc") { r.name = e.addr; r.osc_args = e.args.join(" "); }
    else if (e.kind === "info") {
      r.name = e.what;
      if (e.pads) r.pads = e.pads.join(" ");
      if (e.w !== undefined) r.w_ms = e.w;
      if (e.what === "seed") { r.signature = e.sig; r.pressure_thousandths = e.P; r.sector = e.o; r.level = e.q; r.seed = e.seed; r.lines = e.lines.join(" "); }
      if (e.what === "toggle") { r.line = e.row; r.face = e.face; }
      if (e.cast !== undefined) r.cast = e.cast;
    }
    return r;
  }
  function rows(tk) { return tk.events.map(function (e) { var r = row(e); r.set_t_ms = e.t + (tk.setT0 || 0); return r; }); }
  function csvCell(v) { if (v === undefined || v === null) return ""; var s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function readme(tk) {
    return ["Structure and Becoming, guided edition: the set, " + tk.name + ", recorded " + tk.created + ".",
      "One row per event, in the order the set produced them; " + tk.events.length + " events over " + tk.durMs + " ms. Programme at the start: " + (N.programme[tk.programme] || tk.programme) + "; the face at hexagram " + tk.start.face + ".",
      "Variants of Appendix F: " + (Object.keys(tk.variants || {}).length ? Object.keys(tk.variants).map(function (k) { return k + " " + tk.variants[k]; }).join(", ") : "none (the reference design)") + ".",
      "Takes and this file are the edition's tools, not the essay's. The values are the set's, computed by the essay's rules (Appendix C)."];
  }
  function csvFile(tk) {
    var lines = readme(tk).map(function (x) { return "# " + x; });
    lines.push("# Columns:"); COLS.forEach(function (c) { lines.push("#   " + c[0] + ": " + c[1]); });
    lines.push(COLS.map(function (c) { return c[0]; }).join(","));
    rows(tk).forEach(function (r) { lines.push(COLS.map(function (c) { return csvCell(r[c[0]]); }).join(",")); });
    return "﻿" + lines.join("\r\n") + "\r\n";
  }
  function jsonFile(tk) {
    var fields = {}; COLS.forEach(function (c) { fields[c[0]] = c[1]; });
    return { about: readme(tk), fields: fields, casts: tk.casts.map(function (c) { return { cast: c.no, t_ms: c.t, programme: N.programme[c.programme] || c.programme, start: c.start, dest: c.dest, order: c.order, sector: c.sector, level: c.level, seed: c.seed, step_ms_addition: c.stepMs, signature: c.sig, pressure_thousandths: c.P, route: c.route, completed: c.completed, replay_link: c === tk.casts[0] ? takeLink(tk) : undefined }; }),
      events: rows(tk).map(function (r) { var o = {}; COLS.forEach(function (c) { if (r[c[0]] !== undefined && r[c[0]] !== "") o[c[0]] = r[c[0]]; }); return o; }),
      take: { format: tk.format, name: tk.name, created: tk.created, programme: tk.programme, start: tk.start, sector0: tk.sector0, variants: tk.variants, playerOrder: tk.playerOrder, durMs: tk.durMs, cut: tk.cut,
        inputs: tk.inputs, programmes: tk.programmes, events: tk.events, about_inputs: "inputs: what the set read at each 10 ms scan where something changed (pads touched, tilt phi in degrees or the accelerometer, pressure p); playing the take feeds them to the same rules." } };
  }

  /* ================================================================ the inspector */
  var insp = $("lab-insp-body");
  insp.innerHTML = "<div class='insp-hex'><div class='insp-glyph' aria-hidden='true'></div><div class='insp-id'><p class='insp-kw'><span class='insp-n'></span> <span class='insp-py'></span></p><p class='insp-en'></p><p class='insp-bits mono'></p></div></div>" +
    "<dl class='insp-grid'></dl>" +
    "<div class='insp-sig'><h3 class='lab-h3'>Signal <span class='lab-h-note'>the page's sound, master bus</span></h3><canvas class='insp-scope' aria-label='Oscilloscope of the page sound'></canvas><canvas class='insp-spec' aria-label='Spectrum of the page sound'></canvas><p class='insp-sig-cap fx-cap'></p></div>";
  var iGlyph = insp.querySelector(".insp-glyph"), iN = insp.querySelector(".insp-n"), iPy = insp.querySelector(".insp-py"), iEn = insp.querySelector(".insp-en"), iBits = insp.querySelector(".insp-bits"), iGrid = insp.querySelector(".insp-grid");
  var scope = insp.querySelector(".insp-scope"), spec = insp.querySelector(".insp-spec"), sigCap = insp.querySelector(".insp-sig-cap");
  var lastMsg = null, lastFace = -1;
  hookEvents.push(function (ev) {
    ev.forEach(function (e) { if (e.kind === "msg") lastMsg = e; if (e.kind === "osc" && e.addr === "/cube/timbre") lastF = e.args[0]; });
    if (rec) { var Hh = H(); if (rec.finishing && !Hh.cur && !Hh.pending) finishRecording(); else if (rec.finishing && R.set.T >= rec.capT) finishRecording(); }
  });
  function stateWords(Hh, T) {
    if (!R.running) return "Stopped: the set's clock is paused" + (Hh.cur || Hh.pending ? "; the transition waits where it is" : "") + ". Play, a press on the face or a programme starts it";
    var c = Hh.cur;
    if (Hh.programme === "exploring") return "Marking: A " + (Hh.A === null ? "empty" : C.kw(Hh.A)) + ", B " + (Hh.B === null ? "empty" : C.kw(Hh.B)) + "; nothing is cast";
    if (Hh.pending) return "Pressure window: the cast press (w = " + Hh.pending.w + " ms) is read until " + (Hh.pending.windowEnd - Hh.pending.triggerT) + " ms after the trigger";
    if (!c) return "Waiting for a press";
    var st = c.step, rt = c.teaching ? " · route " + (c.routeIndex + 1) + " of " + c.routes.length : "";
    if (!st) return "Transition" + rt;
    if (st.silence) return "Step of silence" + rt;
    if (st.still) return "Still cast: six notes for one step" + rt;
    return "Step " + st.j + " of " + c.playing.length + " · line " + st.line + " · " + C.noteName(Math.round(st.note)) + rt;
  }
  function dd(k, v, title) { return "<dt" + (title ? " title='" + esc(title) + "'" : "") + ">" + k + "</dt><dd>" + v + "</dd>"; }
  function drawInspector() {
    var Hh = H(), T = R.set.T, v = Hh.face, kw = C.kw(v), rw = C.row(kw), s = R.set.sectorNow(), P = R.running ? Hh.P : C.pressureFromP(R.input.p), c = Hh.cur;   /* stopped: the pressure the next scan will read */
    if (v !== lastFace) {
      lastFace = v; iGlyph.innerHTML = ""; iGlyph.appendChild(U.glyph(v, { w: 54, lh: 7, gap: 5, colour: "state" }));
      iN.textContent = kw; iPy.textContent = rw.pinyin; iEn.textContent = rw.unicodeName; iBits.textContent = "lines " + C.lineString(v) + " (line 1 first) · index " + v + " · " + rw.lower + " below " + rw.upper;
    }
    var phi = R.running && typeof Hh.phi === "number" ? Hh.phi : R.input.phi, d = Hh.programme === "teaching" ? C.TEACHING_STEP_MS : C.stepMs(P);
    var html = dd("Programme", esc(N.programme[Hh.programme])) +
      dd("Tilt", (typeof phi === "number" ? (phi >= 0 ? "+" : "−") + Math.abs(phi).toFixed(1) + "° · " : "") + "sector " + s + ", " + esc(N.mode[Hh.options.reverse ? 6 - s : s]), "C.7: the sector takes a new value only more than the hysteresis from its boundaries") +
      dd("Pressure", "p " + (P / 1000).toFixed(3) + " · level " + C.level(P) + " · " + commas(d) + " ms a step · velocity " + C.velocity(P), "At this pressure: q = ⌊10p⌋ (C.7), d = ⌊500,000 / (P + 100)⌋ ms (C.3; " + N.programme.teaching + " 2,000 ms), velocity round(127p) (C.8)") +
      dd("State", esc(stateWords(Hh, T)));
    if (c) {
      var route = C.routeOf(c.start, c.teaching && c.routes ? c.routes[c.routeIndex] : c.order).map(C.kw);
      html += dd("Cast", "No. " + c.no + " · " + C.kw(c.start) + " → " + C.kw(c.dest) + " · order " + (c.order.length ? c.order.join(", ") : "none (still)") + " · sector " + c.o + " · level " + c.q, "The cast message (C.9)") +
        dd("Seed", commas(c.seed) + " · t = " + commas(c.t) + " · P = " + c.P, "Seed from o, q and t (C.4); signature t (C.6); pressure in thousandths (C.7)") +
        dd("Route", "<span class='lab-route'>" + route.map(function (x, k) { return "<b" + (k === 0 ? " class='is-a'" : k === route.length - 1 ? " class='is-b'" : "") + ">" + x + "</b>"; }).join("<i>→</i>") + "</span>") +
        dd("Filter", "f " + lastF.toFixed(3) + " · cutoff " + commas(Math.round(C.cutoffHz(lastF))) + " Hz", "C.8: f is the share of the change still to come; cutoff 200 × 40^f Hz");
    }
    html += dd("Messages", lastMsg ? "<b>" + esc(lastMsg.type) + "</b> at " + commas(lastMsg.t) + " ms" : "none yet", "The last message the " + N.handheldCube + " sent (C.9)");
    S.setHtml(iGrid, html);
    var t = rec ? T - rec.T0 : pb ? T - pb.T0 : T; lcdT.textContent = fmtTime(t); lcdL.textContent = rec ? "take" : pb ? "playback" : "set clock"; lcd.setAttribute("aria-label", (rec ? "Take time " : pb ? "Playback time " : "Set clock ") + lcdT.textContent + (R.running ? "" : ", stopped"));
    drawPlayhead();
  }
  var rafI = 0;
  R.onTick(function () { if (!rafI) rafI = requestAnimationFrame(function () { rafI = 0; drawInspector(); }); });
  setInterval(function () { if (!R.running) drawInspector(); }, 400);           /* stopped: Reset, a set-up or a variant still shows */

  /* ---------------------------------------------------------------- the oscilloscope, the spectrum and the level meter */
  var td = null, fd = null, peakHold = -60, peakT = 0, sigOn = false;
  function sigVisible() { var r = insp.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !document.hidden; }
  function fitCanvas(cv) { var dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth || 260, hh = cv.clientHeight || 80; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); } var g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); return [g, w, hh]; }
  function drawSignal(force) {
    var an = A.enabled ? A.analyser() : null, now = performance.now(), vis = sigVisible();
    if (!vis && !an) return;
    var gs = fitCanvas(scope), g = gs[0], w = gs[1], hh = gs[2], bg = cssVar("--lab-lcd", "#0a0c0f"), ink = cssVar("--lab-trace", "#4FC3D0"), grid = cssVar("--lab-grid", "rgba(255,255,255,.08)"), txt = cssVar("--lab-lcd-ink", "#9fb0bf");
    g.fillStyle = bg; g.fillRect(0, 0, w, hh); g.strokeStyle = grid; g.lineWidth = 1; g.beginPath(); g.moveTo(0, hh / 2); g.lineTo(w, hh / 2); for (var gx = 1; gx < 8; gx++) { g.moveTo(gx * w / 8, 0); g.lineTo(gx * w / 8, hh); } g.stroke();
    var gs2 = fitCanvas(spec), g2 = gs2[0], w2 = gs2[1], h2 = gs2[2], nyq = A.ctx ? A.ctx.sampleRate / 2 : 24000, fx = function (f) { return Math.log(f / 20) / Math.log(nyq / 20) * w2; };
    g2.fillStyle = bg; g2.fillRect(0, 0, w2, h2); g2.strokeStyle = grid; g2.beginPath(); [100, 1000, 10000].forEach(function (f) { g2.moveTo(fx(f), 0); g2.lineTo(fx(f), h2); }); g2.stroke();
    g2.fillStyle = txt; g2.font = "9px " + (getComputedStyle(document.body).getPropertyValue("--mono") || "monospace"); [["100", 100], ["1k", 1000], ["10k", 10000]].forEach(function (x) { g2.fillText(x[0], fx(x[1]) + 2, h2 - 3); });
    var peakDb = -60;
    if (an) {
      if (!td || td.length !== an.fftSize) { td = new Float32Array(an.fftSize); fd = new Float32Array(an.frequencyBinCount); }
      an.getFloatTimeDomainData(td); an.getFloatFrequencyData(fd);
      var start = 0; for (var i = 1; i < td.length / 2; i++) if (td[i - 1] < 0 && td[i] >= 0) { start = i; break; }
      var shown = Math.min(td.length - start, 1024), pk = 0;
      for (i = 0; i < td.length; i++) pk = Math.max(pk, Math.abs(td[i]));
      var gain = pk > 0.001 ? Math.min(32, 0.9 / pk) : 1;      /* scaled to fit, and the scale is printed */
      g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath();
      for (i = 0; i < shown; i++) { var x = i / (shown - 1) * w, y = hh / 2 - td[start + i] * gain * (hh / 2); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
      g.fillStyle = txt; g.font = "10px " + (getComputedStyle(document.body).getPropertyValue("--mono") || "monospace");
      g.fillText(pk > 0.001 ? "peak " + Math.round(20 * Math.log10(pk)) + " dBFS · shown ×" + gain.toFixed(gain < 10 ? 1 : 0) : "silence", 6, 12);
      g2.fillStyle = ink; g2.globalAlpha = 0.85; var binHz = nyq / fd.length;
      for (i = 1; i < fd.length; i++) { var f0 = i * binHz; if (f0 < 20) continue; var db = Math.max(-110, Math.min(-10, fd[i])), yy = h2 - (db + 110) / 100 * h2, x0 = fx(f0), x1 = fx(f0 + binHz); g2.fillRect(x0, yy, Math.max(1, x1 - x0), h2 - yy); }
      g2.globalAlpha = 1;
      peakDb = pk > 0 ? Math.max(-60, 20 * Math.log10(pk)) : -60;
    } else { g.fillStyle = txt; g.font = "11px " + (getComputedStyle(document.body).getPropertyValue("--sans") || "sans-serif"); g.fillText(A.enabled ? "Waiting for sound" : "Sound is off", 8, 16); }
    /* the set's own values on the spectrum: the C.8 cutoff for the latest f, and the note of the step that sounds */
    var Hh = H(), c = Hh.cur, notes = [];
    if (c && c.step && !c.step.silence) notes = c.step.still ? c.step.notes.map(function (x) { return x.note; }) : [c.step.note];
    var cut = C.cutoffHz(lastF);
    g2.strokeStyle = cssVar("--lab-cut", "#E6C44A"); g2.setLineDash([3, 3]); g2.beginPath(); g2.moveTo(fx(cut), 0); g2.lineTo(fx(cut), h2); g2.stroke(); g2.setLineDash([]);
    g2.strokeStyle = cssVar("--lab-note", "#3FD068"); notes.forEach(function (n) { var f = C.noteHz(n); g2.beginPath(); g2.moveTo(fx(f), 0); g2.lineTo(fx(f), h2); g2.stroke(); });
    var cap = "Dashed: cutoff " + commas(Math.round(cut)) + " Hz for f = " + lastF.toFixed(2) + " (C.8)." + (notes.length ? " Solid: " + notes.map(function (n) { return C.noteName(Math.round(n)) + " " + C.noteHz(n).toFixed(1) + " Hz"; }).join(", ") + "." : "") + " Timbre is an illustration.";
    if (sigCap._t !== cap) { sigCap._t = cap; sigCap.textContent = cap; }
    if (peakDb > peakHold || now - peakT > 1200) { peakHold = peakDb; peakT = now; }
    var pct = (peakDb + 60) / 60 * 100, ph = (peakHold + 60) / 60 * 100;
    meterFill.style.width = pct.toFixed(1) + "%"; meterPeak.style.left = "calc(" + ph.toFixed(1) + "% - 2px)"; meterPeak.hidden = peakHold <= -59.5; meter.classList.toggle("is-hot", peakHold > -3);
    meter.setAttribute("aria-valuenow", String(Math.round(peakDb))); meter.setAttribute("aria-valuetext", A.enabled ? Math.round(peakDb) + " dBFS" : "Sound off");
    if (force) return;
  }
  var sigLast = 0;
  /* while sound is on, every frame; otherwise twice a second, on a timer, so that a stopped page stays idle */
  function sigLoop() {
    drawSignal(); var on = A.enabled; sigOn = on;
    if (on && !document.hidden) requestAnimationFrame(sigLoop); else setTimeout(sigLoop, 500);
  }
  setTimeout(sigLoop, 0);

  /* ================================================================ set-ups: saved in this browser only (localStorage), never sent */
  var SKEY = "hcs-lab-setups", setHost = $("lab-setups-host");
  var setBtn = h("button", { type: "button", "class": "lab-tool", "aria-expanded": "false", "aria-haspopup": "dialog" }, "Set-ups"), setPop = h("div", { "class": "lab-pop", role: "dialog", "aria-label": "Set-ups", hidden: "" });
  setHost.appendChild(setBtn); setHost.appendChild(setPop);
  function setups() { try { var x = JSON.parse(load(SKEY) || "[]"); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
  function currentSetup(name) {
    var L = api.lat, st = L.state;
    return { name: name, saved: new Date().toISOString(), programme: api.programme(), phi: typeof R.input.phi === "number" ? Math.round(R.input.phi * 10) / 10 : 0, p: R.input.p,
      variants: api.variants(), playerOrder: api.playerOrder(), view: { yaw: +st.yaw.toFixed(3), pitch: +st.pitch.toFixed(3), zoom: +st.zoom.toFixed(3), torus: !!st.torus, label: st.label, tint: !!st.rest } };
  }
  function recall(su) {
    endTakeWork();
    api.setVariants(su.variants || {}, su.playerOrder || []);
    if (su.programme && N.programme[su.programme]) { quietProg = true; api.setProgramme(su.programme); quietProg = false; }
    if (typeof su.phi === "number") api.dial.setPhi(su.phi);
    if (typeof su.p === "number") api.pressure.set(su.p);
    var v = su.view || {}, L = api.lat; L.setView(v.yaw, v.pitch, v.zoom); if (v.torus !== undefined) L.setTorus(!!v.torus); if (v.label) L.setLabel(v.label); if (v.tint !== undefined) L.rest(!!v.tint);
    if (api.lbar) api.lbar.sync();
    syncLabelSelect(v.label);
    say("Set-up recalled: " + su.name + ".");
  }
  function syncLabelSelect(lab) { if (!lab) return; var s = api.lbar.el.querySelector("select"); if (s) s.value = lab; }
  function drawSetups() {
    var list = setups(), html = "<button type='button' class='lab-x lab-pop-x' aria-label='Close the set-ups'>\u00d7</button><p class='lab-pop-h'>Set-ups</p><p class='fx-cap'>Programme, tilt, pressure, view and variants, by name. Kept in this browser only, with the rest of your work.</p><form class='lab-su-form'><input type='text' class='fx-search' maxlength='40' placeholder='Name' aria-label='Name of the set-up' required><button type='submit' class='fx-btn'>Save</button></form><ul class='lab-su-list'>";
    if (!list.length) html += "<li class='fx-cap'>None saved yet.</li>";
    list.forEach(function (su, i) { html += "<li><span class='lab-su-n'>" + esc(su.name) + "</span><span class='lab-su-m'>" + esc(N.programme[su.programme] || "") + (Object.keys(su.variants || {}).length ? " · " + Object.keys(su.variants).length + " variants" : "") + "</span><button type='button' class='fx-btn' data-recall='" + i + "'>Recall</button><button type='button' class='fx-btn' data-del='" + i + "' aria-label='Delete " + esc(su.name) + "'>×</button></li>"; });
    setPop.innerHTML = html + "</ul><p class='lab-su-data'><button type='button' class='lab-splash-link' data-your-data-pop>Your data: export, import or reset everything</button></p>";
    setPop.querySelector(".lab-pop-x").addEventListener("click", function () { closeSetups(true); });
    setPop.querySelector("[data-your-data-pop]").addEventListener("click", function () { closeSetups(false); closeMore(); openData(); });
    var form = setPop.querySelector("form"), inp = form.querySelector("input");
    inp.value = N.programme[api.programme()] + " " + (list.length + 1);
    form.addEventListener("submit", function (e) { e.preventDefault(); var nm = inp.value.trim(); if (!nm) return; var l = setups(); l.push(currentSetup(nm)); store(SKEY, JSON.stringify(l)); drawSetups(); say("Set-up saved: " + nm + "."); });
    Array.prototype.forEach.call(setPop.querySelectorAll("[data-recall]"), function (b) { b.addEventListener("click", function () { recall(setups()[+b.getAttribute("data-recall")]); closeSetups(true); }); });
    Array.prototype.forEach.call(setPop.querySelectorAll("[data-del]"), function (b) { b.addEventListener("click", function () { var l = setups(); l.splice(+b.getAttribute("data-del"), 1); store(SKEY, JSON.stringify(l)); drawSetups(); }); });
  }
  function closeSetups(refocus) { if (setPop.hidden) return; setPop.hidden = true; tools.classList.remove("has-pop"); setBtn.setAttribute("aria-expanded", "false"); if (compact.matches) { closeMore(); if (refocus) more.focus(); } else if (refocus) setBtn.focus(); }
  setBtn.addEventListener("click", function () { if (setPop.hidden) { drawSetups(); setPop.hidden = false; tools.classList.add("has-pop"); setBtn.setAttribute("aria-expanded", "true"); var i = setPop.querySelector("input"); if (i) i.focus(); } else closeSetups(false); });
  document.addEventListener("pointerdown", function (e) { if (!setPop.hidden && !setHost.contains(e.target)) closeSetups(false); }, true);

  /* ================================================================ dialogs: About and the keyboard shortcuts */
  var KEYS = [
    ["Anywhere outside a control", [["?", "these shortcuts"], ["R", "record a take, or end it"], ["P", "Play: start the set, or play the selected take; again to stop"], ["S", "Stop: pause the set and silence it"],
      ["[ and ]", "the previous or next programme"], [", and .", "tilt to the centre of the next sector down or up (C.7 still applies)"], ["- and =", "pressure down or up by 0.05"], ["M", "sound on or off"],
      ["F", "go to the face"], ["D", "go to the tilt dial"], ["V", "go to the " + N.displayCube], ["I", "About"], ["T", "the tour of the workstation"], ["Esc", "close a panel"]]],
    ["On the face (once it has focus)", [["1 to 6", "touch row 1 to 6 (released when the key is let go: the row's line toggles)"], ["Space held, then 1 to 6", "build a press across the rows; all six cast"]]],
    ["On the tilt dial", [["← → or ↑ ↓", "tilt by 1°"]]],
    ["On the " + N.displayCube, [["Arrow keys", "turn it by 15°"], ["+ and −", "zoom"], ["0", "reset the view"]]]
  ];
  $("lab-keys-body").innerHTML = KEYS.map(function (g) { return "<h3>" + esc(g[0]) + "</h3><dl class='lab-keys'>" + g[1].map(function (k) { return "<dt>" + k[0].split(" and ").map(function (x) { return x.split(" or ").map(function (y) { return "<kbd>" + esc(y) + "</kbd>"; }).join(" or "); }).join(" and ") + "</dt><dd>" + esc(k[1]) + "</dd>"; }).join("") + "</dl>"; }).join("") +
    "<p class='fx-cap'>The face, the dial and the cube keep their own keys when they have focus, so the shortcuts above do not act there.</p>";
  function openDlg(id) {
    var d = $(id); if (!d) return; closeMore(); closeSetups(false);
    if (d.open) return;
    d._from = document.activeElement;
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
    var x = d.querySelector("[data-close]"); if (x) x.focus();
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-open]"), function (b) { b.addEventListener("click", function () { openDlg(b.getAttribute("data-open")); }); });
  Array.prototype.forEach.call(document.querySelectorAll("dialog.lab-dlg"), function (d) {
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    Array.prototype.forEach.call(d.querySelectorAll("[data-close]"), function (b) { b.addEventListener("click", function () { d.close(); }); });
    d.addEventListener("close", function () { if (d._from && d._from.focus) d._from.focus(); });
  });

  /* ================================================================ keyboard shortcuts (never inside the face, dial, cube or a form control) */
  function inOwnKeys(t) { return !!(t && t.closest && t.closest("svg.face, svg.dial, .lat-overlay, input, select, textarea, [contenteditable], dialog .lab-su-form")); }
  document.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") { closeMore(); closeSetups(true); return; }
    if (tOn) return;
    var sp = $("lab-splash"); if (sp && !sp.hidden) return;   /* the start screen keeps its own keys */
    if (inOwnKeys(e.target)) return;
    if (document.querySelector("dialog.lab-dlg[open]") && e.key !== "?") return;
    var k = e.key, used = true, progs = ["casting", "exploring", "playing", "teaching"];
    if (k === "?") openDlg("lab-keys");
    else if (k === "r" || k === "R") toggleRecord();
    else if (k === "p" || k === "P") playPressed();
    else if (k === "s" || k === "S") stopAll();
    else if (k === "[" || k === "]") { if (pb) return; var i = progs.indexOf(api.programme()); api.setProgramme(progs[(i + (k === "]" ? 1 : 3)) % 4]); }
    else if (k === "," || k === ".") { var sct = R.set.sectorNow(), ns = Math.max(0, Math.min(6, sct + (k === "." ? 1 : -1))); api.dial.setPhi((C.boundary(ns) + C.boundary(ns + 1)) / 2, true); }
    else if (k === "-" || k === "=" || k === "+") api.pressure.set(Math.max(0, Math.min(1, Math.round((R.input.p + (k === "-" ? -0.05 : 0.05)) * 100) / 100)));
    else if (k === "m" || k === "M") { if (A.enabled) A.disable(); else A.enable(); say(A.enabled ? "Sound on." : "Sound off."); }
    else if (k === "f" || k === "F") { if (phone.matches) panel("face"); api.face.svg.focus(); }
    else if (k === "d" || k === "D") { if (phone.matches) panel("face"); var dsv = document.querySelector("#lab-rack svg.dial"); if (dsv) dsv.focus(); }
    else if (k === "v" || k === "V") { if (phone.matches) panel("cube"); api.lat.canvas.focus(); }
    else if (k === "i" || k === "I") openDlg("lab-about");
    else if (k === "t" || k === "T") tourOpen();
    else used = false;
    if (used) e.preventDefault();
  });

  /* ================================================================ the set and the essay (the author, 8 December 2026): each part of the
     page that implements something the essay states carries a § mark that opens its passage, word for word, with where to check it.
     The references, titles and quotations come from the essay's Markdown at build (hcs-links; check_site.py checks each against the
     Markdown, the deposited PDF and the guided edition's anchors). Parts without a mark are this edition's tools. */
  var LINKS = [], LBY = {};
  try { LINKS = JSON.parse($("hcs-links").textContent); } catch (e) { LINKS = []; }
  LINKS.forEach(function (l) { LBY[l.id] = l; });
  function refShort(ref) { var m = /^(?:Appendix|Section)\s+([A-Z0-9.]+)/i.exec(ref || ""); return m ? m[1] : ref; }
  function quoteHtml(t) { var a = /^[a-z]/.test(t) ? "… " : "", z = /[.:;)]$/.test(t) ? "" : " …"; return "“" + a + esc(t) + z + "”"; }
  function cardHtml(l) {
    var h = "<section class='lab-cardsec' data-link='" + l.id + "'><p class='lab-mark'><span class='lab-sec-glyph' aria-hidden='true'>§</span> In the essay · " + esc(l.ref) + "</p><h3>" + esc(l.short) + "</h3><p class='lab-card-title'>" + esc(l.title) + "</p>";
    l.quotes.forEach(function (q) { h += "<blockquote class='lab-quote'><p>" + quoteHtml(q.text) + "</p>" + (q.head !== l.title ? "<cite>" + esc(q.head) + "</cite>" : "") + "</blockquote>"; });
    if (l.rows) h += "<table class='lab-rows'><thead><tr><th>No.</th><th>Decision</th><th>Reference design</th><th>Variants disclosed</th></tr></thead><tbody>" + l.rows.map(function (r) { return "<tr><td><a href='" + ctx.essayUrl + "#" + r.anchor + "' target='_blank' rel='noopener'>" + esc(r.no) + "</a></td><td>" + esc(r.decision) + "</td><td>" + esc(r.reference) + "</td><td>" + esc(r.variants) + "</td></tr>"; }).join("") + "</tbody></table>";
    h += "<p class='lab-card-page'><b>On this page:</b> " + esc(l.page) + "</p>";
    h += "<p class='lab-card-check'><b>Check it:</b> <a href='" + ctx.essayUrl + "#" + l.anchor + "' target='_blank' rel='noopener'>read " + esc(l.ref.split(" · ")[0]) + " in the guided edition<span aria-hidden='true'> ↗</span></a></p>";
    if (l.checks.length) h += "<p class='lab-card-build'>Checked at build by <code>verify_core.mjs</code> against the essay's own values (and, where the deposited scripts compute them, <code>analysis.py</code>): " + l.checks.map(function (g) { return "“" + esc(g) + "”"; }).join("; ") + ".</p>";
    return h + "</section>";
  }
  function openCard(ids) {
    ids = (ids || []).filter(function (i) { return LBY[i]; }); if (!ids.length) return;
    $("lab-card-h").textContent = ids.length === 1 ? LBY[ids[0]].short : "In the essay";
    $("lab-card-body").innerHTML = ids.map(function (i) { return cardHtml(LBY[i]); }).join("");
    var d = $("lab-card"); if (d.open) { d.querySelector(".lab-dlg-body").scrollTop = 0; return; }
    openDlg("lab-card");
  }
  function badge(ids, where) {
    var l = LBY[ids[0]]; if (!l) return null;
    var refs = ids.map(function (i) { return LBY[i] && LBY[i].ref.split(" · ")[0]; }).filter(Boolean).join(", ");
    var b = h("button", { type: "button", "class": "lab-sec", "data-links": ids.join(" "), "aria-label": "In the essay: " + refs + ". Show the passage", title: "In the essay: " + refs }, "<span aria-hidden='true'>§</span> " + esc(refShort(l.ref)));
    b.addEventListener("click", function (e) { e.stopPropagation(); openCard(ids); });
    if (where) where.appendChild(b);
    return b;
  }
  function placeBadges() {
    badge(["programmes", "casting"], $("lab-prog"));
    var rh = $("lab-rack-h"); rh.insertBefore(badge(["face"]), api.resetButton);
    var dbar = document.querySelector("#lab-rack .dial-wrap > .fx-controls"); if (dbar) badge(["tilt"], dbar);
    var pr = document.querySelector("#lab-rack .fx-range"); if (pr && pr.parentNode) badge(["pressure"], pr.parentNode);
    badge(["display", "cloud", "lights"], $("lab-centre-h"));
    badge(["inspector"], $("lab-insp-h"));
    /* Sound's mark sits on the caption that names the C.8 cutoff and the note's pitch (Appendix B), the values the essay fixes;
       the oscilloscope and spectrum around it are the edition's instruments (decision of 8 December 2026, README "The set and the essay") */
    var sc = document.querySelector(".insp-sig-cap"); if (sc) { var sf = h("div", { "class": "insp-sig-foot" }); sc.parentNode.insertBefore(sf, sc); sf.appendChild(badge(["sound"])); sf.appendChild(sc); }
    [["lab-p-msgs", ["messages", "replay"]], ["lab-p-snd", ["outputs"]], ["lab-p-var", ["variants"]]].forEach(function (x) {
      var pnl = $(x[0]), row = h("p", { "class": "lab-panel-sec" }); badge(x[1], row);
      row.appendChild(document.createTextNode(" " + x[1].map(function (i) { return LBY[i].short; }).join(", ") + ": the passage in the essay"));
      pnl.insertBefore(row, pnl.firstChild);
    });
    var rw = document.querySelector(".lab-replay-wrap > p"); if (rw) badge(["replay"], rw);
    var ul = $("lab-links");
    if (ul) LINKS.forEach(function (l) {
      var li = h("li"), b = h("button", { type: "button", "class": "lab-link-btn", "data-links": l.id }, "<span class='lab-sec-glyph' aria-hidden='true'>§</span> <b>" + esc(l.short) + "</b> <span class='lab-link-ref'>" + esc(l.ref) + "</span>");
      b.addEventListener("click", function () { openCard([l.id]); }); li.appendChild(b); ul.appendChild(li);
    });
  }
  placeBadges();

  /* ================================================================ the tour: the workstation, area by area (the edition's, not the essay's).
     Shown once on a first visit; "seen" is kept in this browser (hcs-lab-tour) only when the reader finishes or skips it.
     Tour (in the bar, under ⋯ on a phone) and About show it again. Esc closes it; the arrow keys move through it. */
  var TKEY = "hcs-lab-tour", HC = N.handheldCube, DC = N.displayCube;
  var STEPS = [
    { t: "The set, as a workstation", x: "Both cubes of the essay as one set, run by its own rules (Appendix C). Parts marked In the essay are the essay's own rules, with the passage to check them against; the rest are this edition's tools for working with the set. Next and Back move through the tour, Skip closes it; the arrow keys and Esc work too." },
    { sel: ".lab-prog", links: ["programmes", "casting"], t: "Programmes", x: "The four programmes of Table 7: " + [N.programme.casting, N.programme.exploring, N.programme.playing, N.programme.teaching].join(", ") + ". Each reads a press on the face its own way; About, under How to play, says how." },
    { sel: ".lab-play, .lab-stop", box: ".lab-tp", t: "Play and Stop", x: "The page opens stopped, its clock at 0. Play starts the set (or plays the take you have selected); a press on the face, or choosing a programme, starts it too. Stop pauses everything and silences the sound; Play resumes from the same moment." },
    { sel: ".lab-rec", t: "Record", x: "Record keeps a take: the inputs the set reads at every 10 ms scan, and every message and output it gives. A take plays back exactly, because the same inputs meet the same rules." },
    { sel: ".lab-lcd", box: ".lab-lcd", t: "Time and rate", x: "The counter says which clock it shows: the set's clock, a take's time while recording, or a playback's. Rate slows the whole clock, live touch included; slowed is marked." },
    { sel: "#lab-snd", links: ["sound"], t: "Sound", x: "Sound is off until you switch it on here, or press Play. Its settings hold the voice, the room and vibration; pitches, timing and filter are the essay's, timbre and room an illustration. The meter shows the level of the page's sound." },
    { sel: "#lab-rack .face-stage", panel: "face", links: ["face"], t: "The face of the " + HC, x: "Six rows of six pads, line 1 at the bottom. Touch a row and let go to change its line. Touch all six rows at once to cast: drag down the rows, or hold Space and press 1 to 6 when the face has focus." },
    { sel: "#lab-rack .dial-wrap", panel: "face", links: ["tilt"], t: "Tilt", x: "The tilt chooses the mode: seven sectors, and a new sector is taken only more than 5° inside it (C.7). Drag the dial, or use the arrow keys on it." },
    { sel: "#lab-rack .fx-range", panel: "face", links: ["pressure"], t: "Pressure", x: "Pressure sets the cast's level q = ⌊10p⌋, its step length and its velocity (C.3, C.7, C.8). Reset the set, above, restores the start-up." },
    { sel: "#lab-centre", panel: "cube", links: ["display", "cloud", "lights"], t: "The " + DC, x: "The 64 cells, driven only by the messages the " + HC + " sends: the start, the destination, the cloud and the route as each step is told. Drag to turn it; point at a cell to read its hexagram." },
    { sel: "#lab-insp .insp-hex, #lab-insp .insp-grid", box: "#lab-insp", panel: "insp", links: ["inspector"], t: "Inspector", x: "The set as it runs: the hexagram on the face, the tilt sector and mode, the pressure and what it gives, the state, the cast with its seed and route, and the filter's share still to come, f." },
    { sel: "#lab-insp .insp-sig", panel: "insp", t: "Signal", x: "An oscilloscope and a spectrum of the page's sound. On the spectrum the dashed line is the cutoff for the current f (C.8) and the solid line the note sounding." },
    { sel: "#lab-t-takes", panel: "dock", dock: "takes", t: "Takes", x: "Each take as a clip, with its notes and route. Play it back, copy its replay link, or download it: WAV (the page's synthesis), MIDI (the set's MIDI outputs), CSV or JSON. A JSON take can be opened here again." },
    { sel: "#lab-t-msgs", panel: "dock", dock: "msgs", links: ["messages", "replay"], t: "Messages", x: "Every message between the cubes (C.9) as it is sent, linked to its clause. Each cast has Copy link, a link that replays it." },
    { sel: "#lab-t-snd", panel: "dock", dock: "snd", links: ["outputs"], t: "Sound outputs", x: "The MIDI and OSC events of C.8, at the millisecond the set gives them." },
    { sel: "#lab-t-var", panel: "dock", dock: "var", links: ["variants"], t: "Variants", x: "One decision of Appendix F at a time switched to a variant the essay discloses, each labelled. The reference design is the default.", note: "Under D9's orientation variants the mode follows the direction of gravity, not a tilt about one axis, so the tilt dial alone reaches only some of the orientations. The Gravity choice, which appears in the rack while such a variant is on, sets one of Table B4's directions, so that the variant can be played in full. It is this edition's addition; the essay does not specify it." },
    { sel: ".lab-setups-host", more: true, t: "Set-ups", x: "Save the programme, tilt, pressure, view and variants by name, and recall them later. They are kept only in this browser." },
    { sel: "[data-open=lab-about], [data-open=lab-keys], .lab-tools [data-tour]", more: true, t: "About, Keys and Tour", x: "About holds the page's notes, its sources and How to play. Keys lists the shortcuts (or press ?). Tour shows this again." }
  ];
  var tourEl = h("div", { "class": "lab-tour", hidden: "" }), spot = h("div", { "class": "lab-tour-spot", "aria-hidden": "true" }), card = h("div", { "class": "lab-tour-card", role: "dialog", "aria-modal": "true", "aria-labelledby": "lab-tour-t", "aria-describedby": "lab-tour-x" });
  card.innerHTML = "<p class='lab-tour-n' id='lab-tour-n'></p><p class='lab-mark lab-tour-mark' id='lab-tour-mark' hidden></p><h2 id='lab-tour-t'></h2><p id='lab-tour-x'></p><p class='lab-tour-note' id='lab-tour-note' hidden></p><div class='lab-tour-links' id='lab-tour-links' hidden></div><div class='lab-tour-btns'><button type='button' class='fx-btn lab-tour-skip'>Skip</button><span></span><button type='button' class='fx-btn lab-tour-back'>Back</button><button type='button' class='fx-btn lab-tour-next'>Next</button></div>";
  tourEl.appendChild(spot); tourEl.appendChild(card); document.body.appendChild(tourEl);
  var tStep = 0, tFrom = null, tOn = false;
  function tourPlace() {
    if (!tOn) return;
    var st = STEPS[tStep], els = st.sel ? Array.prototype.slice.call(document.querySelectorAll(st.box || st.sel)).filter(function (e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) : [];
    if (els[0] && els[0].scrollIntoView && !tourPlace._scrolled) { tourPlace._scrolled = true; els[0].scrollIntoView({ block: "nearest", inline: "nearest" }); }   /* inside its panel's own scroll */
    var W = window.innerWidth, Hh = window.innerHeight, pad = 6, r = null;
    els.forEach(function (e) { var b = e.getBoundingClientRect(); r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; });
    if (r) { spot.hidden = false; spot.style.left = (r.l - pad) + "px"; spot.style.top = (r.t - pad) + "px"; spot.style.width = (r.r - r.l + 2 * pad) + "px"; spot.style.height = (r.b - r.t + 2 * pad) + "px"; }
    else { spot.hidden = false; spot.style.left = W / 2 + "px"; spot.style.top = Hh / 2 + "px"; spot.style.width = "0px"; spot.style.height = "0px"; }
    var cw = Math.min(360, W - 24), chh = card.offsetHeight || 180, x, y;
    card.style.width = cw + "px";
    if (!r) { x = (W - cw) / 2; y = (Hh - chh) / 2; }
    else {
      x = Math.max(12, Math.min(W - cw - 12, r.l));
      if (r.b + pad + 12 + chh <= Hh - 8) y = r.b + pad + 12;
      else if (r.t - pad - 12 - chh >= 8) y = r.t - pad - 12 - chh;
      else { y = Math.max(8, Hh - chh - 8); if (r.r + 12 + cw <= W) { x = r.r + 12; y = Math.max(8, Math.min(Hh - chh - 8, r.t)); } else if (r.l - 12 - cw >= 0) { x = r.l - 12 - cw; y = Math.max(8, Math.min(Hh - chh - 8, r.t)); } }
    }
    card.style.left = Math.round(x) + "px"; card.style.top = Math.round(y) + "px";
  }
  function tourShow(i) {
    tStep = Math.max(0, Math.min(STEPS.length - 1, i));
    var st = STEPS[tStep];
    if (phone.matches && st.panel) panel(st.panel);
    if (st.dock) dockTab(st.dock);
    if (compact.matches) { if (st.more) { tools.classList.add("is-open"); more.setAttribute("aria-expanded", "true"); } else closeMore(); }
    $("lab-tour-n").textContent = (tStep + 1) + " of " + STEPS.length;
    $("lab-tour-t").textContent = st.t; $("lab-tour-x").textContent = st.x; var tn = $("lab-tour-note"); tn.hidden = !st.note; tn.innerHTML = st.note ? "<span class='lab-tour-note-h'>Edition note</span> " + esc(st.note) : "";   /* an annotation: the edition's reason for something it adds, distinct from the In the essay mark */
    var lk = (st.links || []).filter(function (i) { return LBY[i]; }), mk = $("lab-tour-mark"), tl = $("lab-tour-links");
    card.classList.toggle("is-essay", lk.length > 0); card.setAttribute("data-kind", lk.length ? "essay" : "edition");
    mk.hidden = !lk.length; tl.hidden = !lk.length; tl.innerHTML = "";
    if (lk.length) {
      mk.innerHTML = "<span class='lab-sec-glyph' aria-hidden='true'>§</span> In the essay · " + esc(lk.map(function (i) { return LBY[i].ref.split(" · ")[0]; }).filter(function (v, k, a) { return a.indexOf(v) === k; }).join(" · "));
      var sb = h("button", { type: "button", "class": "fx-btn lab-show" }, "Show in the essay"); sb.addEventListener("click", function () { openCard(lk); }); tl.appendChild(sb);
    }
    card.querySelector(".lab-tour-back").disabled = tStep === 0;
    card.querySelector(".lab-tour-next").textContent = tStep === STEPS.length - 1 ? "Done" : "Next";
    card.querySelector(".lab-tour-skip").hidden = tStep === STEPS.length - 1;
    say(st.t + ". " + st.x);
    tourPlace._scrolled = false; requestAnimationFrame(function () { tourPlace(); requestAnimationFrame(tourPlace); });
  }
  function tourOpen() {
    if (tOn) return; closeMore(); closeSetups(false);
    Array.prototype.forEach.call(document.querySelectorAll("dialog.lab-dlg[open]"), function (d) { d.close(); });
    tFrom = document.activeElement; tOn = true; tourEl.hidden = false; labEl.setAttribute("aria-hidden", "true");
    tourShow(0); setTimeout(function () { card.querySelector(".lab-tour-next").focus(); }, 0);
  }
  function tourClose(remember) {
    if (!tOn) return; tOn = false; tourEl.hidden = true; labEl.removeAttribute("aria-hidden"); closeMore();
    if (remember) store(TKEY, "1");
    if (phone.matches) panel("cube");
    dockTab("msgs");
    var f = tFrom && tFrom.focus && document.contains(tFrom) && tFrom !== document.body ? tFrom : playB; f.focus();
  }
  card.querySelector(".lab-tour-next").addEventListener("click", function () { if (tStep === STEPS.length - 1) tourClose(true); else tourShow(tStep + 1); });
  card.querySelector(".lab-tour-back").addEventListener("click", function () { tourShow(tStep - 1); });
  card.querySelector(".lab-tour-skip").addEventListener("click", function () { tourClose(true); });
  tourEl.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); tourClose(true); }
    else if (e.key === "ArrowRight") { e.preventDefault(); card.querySelector(".lab-tour-next").click(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); if (tStep > 0) tourShow(tStep - 1); }
    else if (e.key === "Tab") {                       /* focus stays in the card */
      var f = Array.prototype.filter.call(card.querySelectorAll("button"), function (b) { return !b.disabled && !b.hidden; }), i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  });
  tourEl.addEventListener("pointerdown", function (e) { if (!card.contains(e.target)) e.preventDefault(); });
  window.addEventListener("resize", tourPlace);
  Array.prototype.forEach.call(document.querySelectorAll("[data-tour]"), function (b) { b.addEventListener("click", function () { tourOpen(); }); });

  /* ================================================================ start */
  dockTab("msgs"); panel(labEl.getAttribute("data-tab") || "cube"); syncTransport(); drawTakes(); drawInspector();
  /* ================================================================ what the workstation keeps (the author's decision, 7 December 2026:
     "the DAW needs to remember everything the user does and the user should be able to reset or export its full data").
     In this browser only, nothing sent anywhere, no cookies: the current set-up (hcs-lab-state, written as it changes and on leaving),
     the saved set-ups (hcs-lab-setups), the tour's "seen" (hcs-lab-tour) in localStorage, and every take in IndexedDB (database
     hcs-lab, store takes). Every call is in try/catch; where the browser refuses (private browsing, or a page opened from a file)
     the page says so quietly and keeps working for the visit. Your data (About, Set-ups, the start screen) exports, imports or resets. */
  var STKEY = "hcs-lab-state", DBNAME = "hcs-lab", KEYS_ALL = [STKEY, SKEY, TKEY, "hcs-lab-last", "hcs-lab-remember"], autosave = false, lastWritten = "", lsWorks = (function () { try { localStorage.setItem("hcs-lab-probe", "1"); localStorage.removeItem("hcs-lab-probe"); return true; } catch (e) { return false; } })();
  try { localStorage.removeItem("hcs-lab-last"); localStorage.removeItem("hcs-lab-remember"); } catch (e) { /* none */ }   /* the opt-in of earlier the same day, replaced */
  var DB = { db: null, ok: null };
  DB.open = function () {
    return new Promise(function (res) {
      if (DB.db) { res(DB.db); return; }
      try {
        var rq = window.indexedDB.open(DBNAME, 1);
        rq.onupgradeneeded = function () { try { rq.result.createObjectStore("takes", { keyPath: "id" }); } catch (e) { /* none */ } };
        rq.onsuccess = function () { DB.db = rq.result; DB.ok = true; res(DB.db); };
        rq.onerror = function () { DB.ok = false; res(null); }; rq.onblocked = function () { DB.ok = false; res(null); };
      } catch (e) { DB.ok = false; res(null); }
    });
  };
  function dbDo(mode, fn) {
    return DB.open().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) { try { var tx = db.transaction("takes", mode), st = tx.objectStore("takes"), out = fn(st); tx.oncomplete = function () { res(out && out.result !== undefined ? out.result : true); }; tx.onerror = tx.onabort = function () { res(null); }; } catch (e) { res(null); } });
    }, function () { return null; });
  }
  function plainTake(tk) { var o = {}; ["id", "format", "name", "created", "programme", "start", "sector0", "variants", "playerOrder", "durMs", "setT0", "cut", "inputs", "programmes", "events"].forEach(function (k) { if (tk[k] !== undefined) o[k] = tk[k]; }); return JSON.parse(JSON.stringify(o)); }
  function newId() { return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function saveTake(tk) { if (!tk.id) tk.id = newId(); dbDo("readwrite", function (st) { return st.put(plainTake(tk)); }).then(function (r) { if (r === null) storeNotice(); }); }
  function dropTake(tk) { if (tk.id) dbDo("readwrite", function (st) { return st.delete(tk.id); }); }
  function readTakes() { return dbDo("readonly", function (st) { return st.getAll(); }).then(function (r) { return Array.isArray(r) ? r : []; }); }
  function storeNotice() {
    var words = !lsWorks ? "This browser does not let the page keep anything (private browsing, or storage switched off): your work lasts until you close the page. Export it under Your data to keep it." :
      (DB.ok === false ? "This browser does not let the page keep takes between visits (private browsing, or a page opened from a file): takes last until you close the page; download them, or export Your data, to keep them." : "");
    Array.prototype.forEach.call(document.querySelectorAll(".lab-store-note"), function (n) { n.textContent = words; n.hidden = !words; });
  }
  function currentState() {
    var o = currentSetup("When you left"); delete o.saved;
    var tabEl = document.querySelector(".lab-dock-tabs [aria-selected=true]");
    o.dock = tabEl ? tabEl.id.slice(6) : "msgs"; o.rate = +rateS.value;
    o.sound = { voice: A.voice, voiceMode: A.voiceMode, room: A.room, iface: A.iface, tonic: A.tonic, vib: A.vib, volume: A.volume };
    return o;
  }
  function applyState(st) {
    recall(st);
    if (st.dock && $("lab-t-" + st.dock)) dockTab(st.dock);
    if (st.rate && [1, 0.5, 0.25].indexOf(+st.rate) >= 0) { rateS.value = String(st.rate); R.setRate(+st.rate); }
    var so = st.sound || {};
    if (so.voice) A.setVoice(so.voice); if (so.voiceMode) A.setVoiceMode(so.voiceMode); if (so.room) A.setRoom(so.room); if (so.tonic) A.setTonic(so.tonic);
    if (typeof so.iface === "boolean") A.setIface(so.iface); if (so.vib) A.setVib(so.vib); if (typeof so.volume === "number") A.setVolume(so.volume);
    syncTransport();
  }
  function savedState() { try { var x = JSON.parse(load(STKEY) || "null"); return x && x.programme ? x : null; } catch (e) { return null; } }
  function writeState(force) {
    if (!autosave && !force) return;
    var j; try { j = JSON.stringify(currentState()); } catch (e) { return; }
    if (j !== lastWritten) { lastWritten = j; store(STKEY, j); }
  }
  setInterval(function () { writeState(false); }, 700);            /* written as it changes, at most every 0.7 s */
  window.addEventListener("pagehide", function () { writeState(false); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) writeState(false); });
  /* takes kept between visits: read at start (the start screen waits for this), written when made, opened or deleted */
  var takesRead = readTakes().then(function (list) {
    list.sort(function (a, b) { return String(a.created).localeCompare(String(b.created)); });
    list.forEach(function (tk) { if (tk && tk.format === "hcs-take-1" && Array.isArray(tk.events)) { tk.programmes = tk.programmes || []; summarise(tk); takes.push(tk); var m = /^Take (\d+)/.exec(tk.name || ""); if (m) takeNo = Math.max(takeNo, +m[1] + 1); } });
    drawTakes(); syncTransport(); storeNotice(); return list.length;
  }, function () { storeNotice(); return 0; });

  /* ---------------------------------------------------------------- Your data: export, import, reset (in About; reached from Set-ups and the start screen) */
  var dataEl = $("lab-data");
  function dataSummary() { var su = setups().length; return (savedState() ? "Your current set-up" : "No current set-up") + ", " + su + " saved set-up" + (su === 1 ? "" : "s") + ", " + takes.length + " take" + (takes.length === 1 ? "" : "s") + (load(TKEY) === "1" ? ", and the tour marked as seen." : "."); }
  function exportAll() {
    writeState(true);
    var out = { format: "hcs-lab-data-1", about: ["Structure and Becoming, guided edition: everything the play page's workstation keeps in this browser, exported " + new Date().toISOString() + ".",
        "Made by the guided edition's workstation (structure-and-becoming-interact.html), an edition's tool, not the essay's. It can be imported again under Your data.",
        "state: the current set-up (programme, tilt, pressure, view, variants, dock tab, rate, sound settings); setups: the saved set-ups; takes: every take with its inputs and events (see a take's own JSON for its fields); tour_seen: whether the tour has been finished or skipped."],
      exported: new Date().toISOString(), state: savedState(), setups: setups(), tour_seen: load(TKEY) === "1", takes: takes.map(plainTake) };
    saveFile("structure-and-becoming-workstation-data.json", new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
    dataMsg("Exported: " + dataSummary());
  }
  function validData(o) { return o && o.format === "hcs-lab-data-1" && Array.isArray(o.setups) && Array.isArray(o.takes) && o.takes.every(function (t) { return t && t.format === "hcs-take-1" && Array.isArray(t.events) && Array.isArray(t.inputs) && t.start && typeof t.durMs === "number"; }); }
  var pendingImport = null;
  function importData(o, how) {
    if (how === "replace") { takes.slice().forEach(dropTake); takes.length = 0; sel = -1; store(SKEY, "[]"); }
    var su = setups(), addedSu = 0, addedTk = 0;
    o.setups.forEach(function (x) { if (x && x.programme && !su.some(function (y) { return y.name === x.name && y.saved === x.saved; })) { su.push(x); addedSu++; } });
    store(SKEY, JSON.stringify(su));
    o.takes.forEach(function (t0) { var tk = JSON.parse(JSON.stringify(t0)); if (!tk.id || takes.some(function (x) { return x.id === tk.id; })) tk.id = newId(); tk.programmes = tk.programmes || []; summarise(tk); takes.push(tk); saveTake(tk); addedTk++; });
    if (o.tour_seen) store(TKEY, "1");
    var st = how === "replace" && o.state ? o.state : null;
    if (st) { applyState(st); writeState(true); }
    drawTakes(); syncTransport();
    dataMsg("Imported (" + (how === "replace" ? "replacing what was here" : "merged with what was here") + "): " + addedSu + " set-up" + (addedSu === 1 ? "" : "s") + ", " + addedTk + " take" + (addedTk === 1 ? "" : "s") + (st ? ", and the current set-up" : "") + (o.tour_seen ? "; the tour marked as seen" : "") + ".");
  }
  function resetAll() {
    endTakeWork(); if (R.running) stopAll();
    autosave = false; KEYS_ALL.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* none */ } });
    try { if (DB.db) { DB.db.close(); DB.db = null; } var rq = window.indexedDB.deleteDatabase(DBNAME); rq.onsuccess = rq.onerror = rq.onblocked = function () { DB.ok = null; }; } catch (e) { /* none */ }
    takes.length = 0; sel = -1; takeNo = 1; lastWritten = "";
    api.setVariants({}, []); quietProg = true; api.setProgramme("casting"); quietProg = false; api.dial.setPhi(0); api.pressure.set(0.5);
    api.lat.reset(); api.lat.setTorus(false); api.lat.setLabel("kw"); if (api.lbar) api.lbar.sync(); syncLabelSelect("kw");
    rateS.value = "1"; R.setRate(1); dockTab("msgs"); drawTakes(); syncTransport();
    var d = $("lab-about"); if (d && d.open) d.close();
    splashEl = $("lab-splash"); splashShow(false);
    say("Everything the workstation kept in this browser is deleted. The start screen and the tour are as on a first visit.");
  }
  function dataMsg(m) { var e = dataEl && dataEl.querySelector(".lab-data-msg"); if (e) e.textContent = m; say(m); }
  function drawData() {
    if (!dataEl) return;
    dataEl.innerHTML = "<p class='lab-data-sum'></p><p class='lab-store-note fx-cap' hidden></p><div class='lab-data-btns'><button type='button' class='fx-btn' data-act='export'>Export all my data</button>" +
      "<label class='fx-btn lab-load'>Import data<input type='file' accept='.json,application/json' class='visually-hidden'></label><button type='button' class='fx-btn lab-danger' data-act='reset'>Reset everything</button></div>" +
      "<div class='lab-data-ask' hidden></div><p class='lab-data-msg' role='status' aria-live='polite'></p>";
    dataEl.querySelector(".lab-data-sum").textContent = "Kept now: " + dataSummary();
    storeNotice();
    var ask = dataEl.querySelector(".lab-data-ask");
    function askFor(html, acts) {
      ask.innerHTML = html; ask.hidden = false;
      Object.keys(acts).forEach(function (k) { var b = ask.querySelector("[data-a=" + k + "]"); b.addEventListener("click", function () { ask.hidden = true; acts[k](); }); });
      var f = ask.querySelector("button"); if (f) f.focus();
    }
    dataEl.querySelector("[data-act=export]").addEventListener("click", exportAll);
    dataEl.querySelector("[data-act=reset]").addEventListener("click", function () {
      askFor("<p><b>Delete everything the workstation keeps in this browser?</b> Your current set-up, " + setups().length + " saved set-ups, " + takes.length + " takes and the tour's mark. This cannot be undone; export first to keep a copy.</p><button type='button' class='fx-btn lab-danger' data-a='yes'>Yes, delete everything</button> <button type='button' class='fx-btn' data-a='no'>Cancel</button>",
        { yes: resetAll, no: function () { dataMsg("Nothing was deleted."); } });
    });
    var fi = dataEl.querySelector("input[type=file]");
    fi.addEventListener("change", function () {
      var f = fi.files && fi.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () {
        var o = null; try { o = JSON.parse(rd.result); } catch (e) { o = null; } fi.value = "";
        if (!validData(o)) { dataMsg("That file is not the workstation's data (it should be a file made by Export all my data)."); return; }
        pendingImport = o;
        askFor("<p><b>The file holds</b> " + o.setups.length + " set-ups, " + o.takes.length + " takes" + (o.state ? ", a current set-up" : "") + (o.tour_seen ? " and the tour's mark" : "") + ". Merge it with what is here, or replace what is here?</p><button type='button' class='fx-btn' data-a='merge'>Merge</button> <button type='button' class='fx-btn' data-a='replace'>Replace</button> <button type='button' class='fx-btn' data-a='no'>Cancel</button>",
          { merge: function () { importData(pendingImport, "merge"); drawDataSum(); }, replace: function () { importData(pendingImport, "replace"); drawDataSum(); }, no: function () { dataMsg("Nothing was imported."); } });
      }; rd.readAsText(f);
    });
  }
  function drawDataSum() { var e = dataEl && dataEl.querySelector(".lab-data-sum"); if (e) e.textContent = "Kept now: " + dataSummary(); }
  function openData() { drawData(); openDlg("lab-about"); var hd = $("lab-data-h"); if (hd) setTimeout(function () { hd.scrollIntoView({ block: "start" }); var b = dataEl.querySelector("button"); if (b) b.focus(); }, 30); }
  drawData();
  Array.prototype.forEach.call(document.querySelectorAll("[data-open=lab-about]"), function (b) { b.addEventListener("click", function () { drawData(); }); });

  /* ---------------------------------------------------------------- the start screen (the edition's): a window over the workstation
     with the name, the versions, the loading bar and Start or Continue. Continue appears when something is kept in this browser
     (the current set-up, saved set-ups or takes) and restores it all; Start fresh opens the default set-up and keeps what is saved.
     The start screen never starts the set: the page stays stopped. A replay link or a link to a variant goes straight to the set. */
  var goB = $("lab-splash-go"), freshB = $("lab-splash-fresh"), splashFrom = null;
  function lastSaved() {
    var st = savedState(), su = setups(), n = takes.length;
    if (!st && !su.length && !n) return null;
    var bits = []; if (st) bits.push("your set-up (" + (N.programme[st.programme] || st.programme) + ")"); if (n) bits.push(n + " take" + (n === 1 ? "" : "s")); if (su.length) bits.push(su.length + " saved set-up" + (su.length === 1 ? "" : "s"));
    return { st: st || su[su.length - 1], words: "Continue restores " + bits.join(", ").replace(/, ([^,]*)$/, " and $1") + "." };
  }
  function splashSync() {
    var sv = lastSaved(); goB.textContent = sv ? "Continue" : "Start"; freshB.hidden = !sv;
    $("lab-splash-saved").hidden = !sv; $("lab-splash-saved").textContent = sv ? sv.words : "";
  }
  function splashClose(kind) {
    if (!splashEl || splashEl.hidden || !splashReady) return;
    var sv = lastSaved(); splashEl.hidden = true; labEl.removeAttribute("aria-hidden");
    if (kind === "go" && sv) applyState(sv.st);
    autosave = true; writeState(false);
    say((kind === "go" && sv ? "Continued. " : "") + "The set is stopped: Play, or a press on the face, starts it.");
    if (kind === "tour") { tourOpen(); return; }
    if (kind === "about") { openDlg("lab-about"); return; }
    if (kind === "data") { openData(); return; }
    if (!sv && load(TKEY) !== "1" && kind !== "fresh-quiet") setTimeout(tourOpen, 150);   /* a first visit: the tour after Start */
    else (splashFrom && document.contains(splashFrom) && splashFrom !== document.body ? splashFrom : playB).focus();
  }
  function splashShow(again) {
    if (!splashEl) return; splashSync(); splashFrom = again ? document.activeElement : null;
    splashEl.hidden = false; labEl.setAttribute("aria-hidden", "true");
    Array.prototype.forEach.call(document.querySelectorAll("dialog.lab-dlg[open]"), function (d) { d.close(); });
    if (splashReady) setTimeout(function () { goB.focus(); }, 0); else splashEl.focus();
  }
  if (splashEl) {
    goB.addEventListener("click", function () { splashClose("go"); });
    freshB.addEventListener("click", function () { splashClose("fresh-quiet"); });
    splashEl.querySelector("[data-splash-about]").addEventListener("click", function () { splashClose("about"); });
    splashEl.querySelector("[data-splash-tour]").addEventListener("click", function () { splashClose("tour"); });
    splashEl.querySelector("[data-splash-data]").addEventListener("click", function () { splashClose("data"); });
    splashEl.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); if (splashReady) goB.click(); return; }
      if (e.key === "Enter" && splashReady && !(e.target.tagName === "BUTTON" || e.target.tagName === "INPUT")) { e.preventDefault(); goB.click(); return; }
      if (e.key === "Tab") {
        var f = Array.prototype.filter.call(splashEl.querySelectorAll("button, input"), function (b) { return !b.disabled && !b.hidden; }), i = f.indexOf(document.activeElement);
        e.preventDefault(); if (f.length) f[(i + (e.shiftKey ? f.length - 1 : 1) + f.length) % f.length].focus();
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-splash-show]"), function (b) { b.addEventListener("click", function () { splashShow(true); }); });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-your-data]"), function (b) { b.addEventListener("click", function () { closeSetups(false); closeMore(); openData(); }); });
  var hp0 = hashAtLoad;
  if (splashEl && (hp0.params.p && hp0.params.from && hp0.params.t || hp0.params.open)) { splashEl.hidden = true; splashEl = null; autosave = true; }   /* straight to the replay, or to the variant */
  else if (splashEl) { splashSync(); labEl.setAttribute("aria-hidden", "true"); splashEl.focus(); }
  else { autosave = true; if (load(TKEY) !== "1") setTimeout(tourOpen, 500); }
  /* the last steps are asynchronous: the lattice's first frame, the start screen's picture, and the work kept in this browser */
  var latKind = api.lat.kind && api.lat.kind();
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    splashStep("The " + N.displayCube + " drawn (" + (latKind === "webgl2" ? "WebGL2" : "Canvas 2D") + ")");
    var img = splashEl && splashEl.querySelector(".lab-splash-art img"), left = 2;
    var one = function (words) { splashStep(words); if (--left) return; splashStep("The workstation is ready. The set is stopped until you play."); if (splashEl) splashSync(); setTimeout(function () { splashReady = true; goB.disabled = false; if (splashEl && !splashEl.hidden) goB.focus(); }, 220); };
    if (!img || img.complete) one("The start-screen picture loaded"); else { var dn = false, f1 = function () { if (!dn) { dn = true; one("The start-screen picture loaded"); } }; img.addEventListener("load", f1); img.addEventListener("error", f1); }
    takesRead.then(function (n) { one(DB.ok === false ? "Your work could not be read: this browser does not let the page keep takes" : "Your work read from this browser: " + n + " take" + (n === 1 ? "" : "s")); });
  }); });
  window.addEventListener("resize", function () { if ($("lab-p-takes").hidden) return; drawTakes(); });
  var prm = hashAtLoad.params;
  if (prm.open) { dockTab("var"); if (phone.matches) panel("dock"); }
  window.addEventListener("hashchange", function () {
    var hp = parseHash(); if (hp.id !== "play") return;
    if (hp.params.p && hp.params.from && hp.params.t) { endTakeWork(); api.replay(hp.params); }
    else if (hp.params.open && labEl.__open) { dockTab("var"); if (phone.matches) panel("dock"); labEl.__open(hp.params.open); }
  });
  /* for the tests: the workstation's own state */
  labEl.__lab = { takes: takes, rec: function () { return rec; }, pb: function () { return pb; }, toggleRecord: toggleRecord, playTake: playTake, stopAll: stopAll, files: { wav: wavFile, midi: midiFile, csv: csvFile, json: jsonFile }, splash: { show: function () { splashShow(true); }, ready: function () { return splashReady; } }, data: { exportAll: exportAll, importData: importData, reset: resetAll, open: openData, state: currentState, saved: savedState, db: function () { return DB.ok; } }, links: { all: LINKS, open: openCard }, tour: { steps: STEPS, open: tourOpen, close: tourClose, on: function () { return tOn; }, step: function () { return tStep; }, n: STEPS.length }, addLoaded: addLoaded, dockTab: dockTab, panel: panel, recall: recall, setups: setups, currentSetup: currentSetup };
})();
