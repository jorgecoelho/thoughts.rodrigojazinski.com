/* Structure and Becoming, guided edition: the figures of the handheld cube (BRIEF.md section 3).
   Step 4 holds I14 (the face), I15 (modes as tilt), I16 (the chance engine) and I17 (the transition as the message).
   Each runs the state machine of hcs-state.js from the real clock through hcs-run.js, so a press is read by the rules of C.6,
   the seed and lines by C.4 and C.5, and the notes, times and filter by C.8, not by code written for the figure. Sound is off
   until the reader switches it on: pitches, times and filter are as specified; timbre and room are an illustration. */
(function (root) {
  "use strict";
  var FIG = root.HCS_FIGURES = root.HCS_FIGURES || {}, U = root.HCS_UI, L = root.HCS_LATTICE, H = root.HCS_FIGHELP, RUN = root.HCS_RUN, F = root.HCS_FACE, A = root.HCS_AUDIO, C, N, SEL;
  function boot() { U.init(); A.init(); C = root.HCS; N = root.HCS_NAMES; SEL = U.SEL; }
  function h() { return U.h.apply(null, arguments); }
  function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function hex(n) { return "0x" + (n >>> 0).toString(16).toUpperCase().padStart(8, "0"); }
  function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function kwList(l) { return l.map(C.kw); }
  var SOUND_NOTE = "Sound: pitches, timing and filter as specified; timbre and room are an illustration.";

  /* The figure runs only while it is open: start on opening, stop (and silence) on closing. */
  function lifecycle(body, start, stop) {
    var w = body.closest(".explore"); if (!w) { start(); return; }
    w._resume = start; w._stop = function () { stop(); if (A.ctx) A.silence(); };
  }
  /* A runner whose new events sound (when sound is on) at the exact times the state machine gives them. */
  function wireSound(R, o) {
    boot();
    A.context = function () { return { sector: R.set.sectorNow() }; };
    R.on(function (events) { if (R.mute || (o && o.notes === false)) return; if (A.ready() || A.vib !== "off") A.consume(events, A.clock(R.set.T, R.rate)); });
    R.on(function (events) {
      if (R.mute) return;
      events.forEach(function (e) {
        if (e.kind === "info" && e.what === "toggle") A.ui("toggle", e.row);
        if (e.kind === "info" && e.what === "cast press") A.ui("cast");
        if (e.kind === "msg" && e.type === "mark") A.ui("select", 64);
      });
    });
  }
  function setHtml(el, html) { if (el._h !== html) { el._h = html; el.innerHTML = html; } }
  function fmtSig(n) { return commas(n); }
  function padList(p) { return p.join(", "); }
  function setFaceFast(R, target) {
    boot();
    for (var r = 1; r <= 6; r++) if (C.line(R.set.handheld.face, r) !== C.line(target, r)) {
      R.input.pads = [C.pad(r, 1)]; R.fast(10); R.input.pads = []; R.fast(10);
    }
  }
  function pressureControl(host, R, ctx, o) {
    boot(); o = o || {};
    var wrap = h("div", { "class": "fx-controls" }), lab = h("label", { "class": "fx-range" }, "Pressure p "), inp = h("input", { type: "range", min: 0, max: 1, step: 0.001, value: R.input.p });   /* p is reported in thousandths (C.7) */
    var q = h("span", { "class": "fx-cap" }), use = h("button", { type: "button", "class": "fx-btn", "aria-pressed": "false" }, "Use touch pressure"), usePressure = false, live = null;
    lab.appendChild(inp); wrap.appendChild(lab); wrap.appendChild(q);
    if (window.PointerEvent && ("ontouchstart" in window || navigator.maxTouchPoints > 0)) wrap.appendChild(use);
    function sync() { var p = live != null && usePressure ? live : +inp.value; R.input.p = +p.toFixed(3); q.textContent = "level q = " + C.level(C.pressureFromP(R.input.p)) + " (⌊10p⌋); p = " + R.input.p.toFixed(3); if (o.onChange) o.onChange(R.input.p); }
    inp.addEventListener("input", sync);
    use.addEventListener("click", function () { usePressure = !usePressure; use.setAttribute("aria-pressed", String(usePressure)); sync(); });
    host.appendChild(wrap); sync();
    return { touchPressure: function (p) { live = p == null ? null : Math.max(live || 0, p); sync(); }, el: wrap, set: function (p) { inp.value = p; sync(); }, sync: sync };
  }

  /* ================================================================ I14. The face (5.1, Figure 14) */
  FIG.face = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var R = RUN.create({ programme: "casting", phi: 0, p: 0.5 }), pc, frets = false, casts = 0, last = null;
    var out = h("div", { "class": "fx-facts face-facts", "aria-live": "off" }), sig = h("p", { "class": "fx-sig" }), btns = h("div", { "class": "fx-controls" });
    var fc;
    cols2(body, function (l) {
      fc = F.face(l, { R: R, ctx: ctx, touchPressure: function (p) { pc.touchPressure(p); } });
      pc = pressureControl(l, R, ctx); l.appendChild(sig);
    }, function (r) { r.appendChild(out); r.appendChild(btns); });
    var fretBtn = H.button("Columns as frets", function () { frets = !frets; fretBtn.setAttribute("aria-pressed", String(frets)); fc.setFrets(frets); }); fretBtn.setAttribute("aria-pressed", "false");
    var shape = H.button("Figure 14's shape", function () {
      R.reset("casting"); R.input.p = pc ? R.input.p : 0.5; pc.sync(); frets = true; fretBtn.setAttribute("aria-pressed", "true"); fc.setFrets(true);
      R.start();
      var cols_ = [1, null, 3, 1, 1, 3], pads = []; cols_.forEach(function (c, i) { if (c) pads.push(C.pad(i + 1, c)); });
      R.press(pads, 0, 700);
      ctx.say("The five pads of Figure 14 are touched. When they are released, lines 1, 3, 4, 5 and 6 toggle, giving hexagram 13.");
    });
    var diag = H.button("Try the diagonal press", function () { R.start(); R.press(RUN.DIAG, 36, 50); ctx.say("A diagonal press of six rows, one pad every 36 milliseconds."); });
    var reset = H.button("Back to hexagram 2", function () { R.reset("casting"); casts = 0; last = null; R.start(); });
    /* the standard transport: Play sounds the chord of Figure 14 (frets E2, E3, G3, C4, G4) for 1.5 s; Stop cuts it short */
    var chordT = 0, chordLines = [1, 3, 4, 5, 6];
    function chordOff() { clearTimeout(chordT); chordT = 0; A.consume(chordLines.map(function (ln) { return { kind: "osc", addr: "/cube/note", args: [ln, 0, 0, 0], t: 0 }; }), A.clock(0, 1)); }
    var tp = A.transport(body, { label: "Play the chord of Figure 14", title: "Play the chord of Figure 14's shape", onPlay: function () {
      var s = R.set.sectorNow(), cols_ = { 1: 1, 3: 3, 4: 1, 5: 1, 6: 3 }, ev = [{ kind: "osc", addr: "/cube/timbre", args: [1], t: 0 }];
      chordLines.forEach(function (ln) { ev.push({ kind: "osc", addr: "/cube/note", args: [ln, C.note(ln, s, "P3", cols_[ln]), 64, 1], t: 0 }); });
      A.consume(ev, A.clock(0, 1));
      chordT = setTimeout(function () { chordOff(); tp.set(false); }, 1500);
    }, onStop: function () { chordOff(); } });
    [shape, diag, fretBtn, reset].forEach(function (b) { btns.appendChild(b); });
    function cols2(parent, a, b) { var d = h("div", { "class": "fx-cols fx-cols-wide" }), l = h("div", { "class": "fx-col fx-col-face" }), r = h("div", { "class": "fx-col" }); d.appendChild(l); d.appendChild(r); parent.appendChild(d); a(l); b(r); }
    U.guide(body, "<p>Touch a pad to touch its row; the row's line toggles when you let go. Drag one finger or the mouse down (or up) across all six rows to build a cast press: it fires once all six rows are touched, once per press, and a toggle that was under the press does not happen. Shift and click toggles one row without dragging. From the keyboard, press 1 to 6 to touch a row, or hold Space and press 1 to 6 in turn to build a press.</p><p>Below the face the press is written as it is built: the pads in the order they were first touched, and <i>w</i>, the time from the first touch to the trigger. <b>Figure 14's shape</b> touches the five pads of the figure; with <b>Columns as frets</b> each pad prints the pitch it would sound, and <b>Play</b>, at the top, sounds the chord of Figure 14's shape. Things to try: the diagonal press, which gives the signature 62,719 at <i>w</i> = 180 ms.</p>");
    R.on(function (events) {
      events.forEach(function (e) {
        if (e.kind === "info" && e.what === "seed") { casts++; last = e; }
      });
    });
    R.onTick(function (T) {
      fc.update(T);
      var H_ = R.set.handheld, press = H_.press, v = H_.face;
      setHtml(out, "<p class='fx-big'>" + U.label(v) + "</p><p>Casts fired: <b>" + casts + "</b>. " + (R.set.handheld.cur ? "A cast is playing as light; this figure does not sound it." : "") + "</p>");
      if (press && !press.triggered) sig.textContent = "Press so far: pads " + padList(press.order) + "; w = " + (T - press.start) + " ms.";
      else if (press && press.triggered && last) sig.textContent = "Cast press: pads " + padList(last.pads) + "; w = " + last.w + " ms; signature t = " + fmtSig(last.t) + ".";
      else if (last) sig.textContent = "Last cast press: pads " + padList(last.pads) + "; w = " + last.w + " ms; signature t = " + fmtSig(last.t) + ".";
      else sig.textContent = "Cast press: none yet.";
    });
    wireSound(R, { notes: false });                      /* in this figure a cast plays only as light (README, step 4) */
    fc.update(R.set.T);
    lifecycle(body, function () { R.start(); }, function () { R.stop(); });
    body.__run = R;
  };

  /* ================================================================ I15. Modes as tilt (5.2, Figure 15, Tables B1 to B3) */
  FIG.modes = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var R = RUN.create({ programme: "casting", phi: 0, p: 0.5 }), rule = "P2", col = 1, timer = null, lat, dl, fc;
    var T3 = ctx.essay.B3;
    var notesBox = h("div", { "class": "fx-facts" }), modeBox = h("div", { "class": "fx-facts" });
    function cols2(parent, a, b) { var d = h("div", { "class": "fx-cols fx-cols-wide" }), l = h("div", { "class": "fx-col" }), r = h("div", { "class": "fx-col" }); d.appendChild(l); d.appendChild(r); parent.appendChild(d); a(l); b(r); }
    cols2(body, function (l) { dl = F.dial(l, { R: R, ctx: ctx }); fc = F.face(l, { R: R, ctx: ctx }); }, function (r) {
      lat = L.create(r, { mapping: "B", tint: true, wrapCue: false, label: "The modes as hexagrams, on the " + N.displayCube + ": the route from hexagram 1 to hexagram 2." });
      lat.rest(true); r.appendChild(modeBox); r.appendChild(notesBox);
    });
    var ruleSeg = h("div", { "class": "hp-seg", role: "group", "aria-label": "Pitch rule" }), rbs = {};
    [["P2", "P2 (reference)"], ["P1", "P1 (prototype)"], ["P3", "P3 (columns as frets)"]].forEach(function (x) { var b = H.button(x[1], function () { rule = x[0]; draw(); }); ruleSeg.appendChild(b); rbs[x[0]] = b; });
    var colSel = h("select", { "class": "fx-select", "aria-label": "Column read as a fret (P3)" });
    [1, 2, 3, 4, 5, 6].forEach(function (c) { colSel.appendChild(h("option", { value: c }, "Column " + c + " (fret " + (c - 1) + ")")); });
    colSel.addEventListener("change", function () { col = +colSel.value; draw(); });
    var bar = h("div", { "class": "fx-controls" });
    bar.appendChild(ruleSeg); bar.appendChild(colSel);
    /* the standard transport: Play plays the modes one after another, or the chord of the mode the dial is in */
    var chordT = 0;
    var tp = A.transport(body, { label: "Play the modes", items: [["modes", "the modes"], ["chord", "the chord of this mode"]],
      onPlay: function (w) { if (w === "chord") { playChord(); clearTimeout(chordT); chordT = setTimeout(function () { tp.set(false); }, 1200); } else toggleWalk(); },
      onStop: function () { clearTimeout(chordT); stopWalk(); } });
    body.appendChild(bar);
    U.guide(body, "<p>Drag the cube round the dial, or press the arrow keys when it is focused, to tilt it; the margins of 5° either side of each boundary are shaded, and the sector changes only when the tilt is beyond them. The six notes are those of the six lines under the chosen pitch rule, and the mode is also written as a hexagram (Table B3): line <i>i</i> is yang when degree <i>i</i> + 1 takes its " + N.mode[6] + " form.</p><p><b>Play</b>, at the top, with “the modes” chosen, tilts from " + N.mode[6] + " to " + N.mode[0] + ", one sector at a time, and walks the route 1, 10, 58, 17, 51, 16, 2 on the lattice; each step changes one line by one semitone. Things to try: the hysteresis preset; P1, where " + N.mode[5] + " and " + N.mode[4] + " are identical on degrees 1 to 6.</p>");
    function degs(s) { return C.MODE[s]; }
    function modeKw(s) {
      var v = 0; for (var i = 1; i <= 6; i++) if (degs(s)[i] === degs(6)[i]) v |= 1 << (i - 1); return v;
    }
    function notesFor(s, r_) { var out = []; for (var ln = 1; ln <= 6; ln++) out.push(C.note(ln, s, r_, r_ === "P3" ? col : undefined, false)); return out; }
    function draw() {
      var s = R.set.sectorNow(), v = modeKw(s), kw = C.kw(v), nn = notesFor(s, rule).map(C.noteName);
      Object.keys(rbs).forEach(function (k) { rbs[k].setAttribute("aria-pressed", String(rule === k)); }); colSel.disabled = rule !== "P3";
      var row = T3.filter(function (r) { return r.mode === N.mode[s]; })[0];
      var agree = row && rule === "P2" && eq(nn, row.notes) && row.kw === kw && row.lines === C.lineString(v);
      var ion = notesFor(5, "P1").join(), mix = notesFor(4, "P1").join();
      setHtml(modeBox, "<p class='fx-big'>" + N.mode[s] + " is hexagram " + kw + ", lines " + C.lineString(v) + (agree ? " <span class='ok' title='Agrees with Table B3'>✓</span>" : "") + ".</p>" +
        "<p>Sector " + s + ", " + (C.boundary(s) === -90 ? "−90.0" : (C.boundary(s) >= 0 ? "+" : "−") + Math.abs(C.boundary(s)).toFixed(1)) + "° to " + ((C.boundary(s + 1) >= 0 ? "+" : "−") + Math.abs(C.boundary(s + 1)).toFixed(1)) + "°.</p>" +
        (rule === "P1" ? "<p class='fx-cap'>Under P1 (degree <i>i</i> on line <i>i</i>), " + N.mode[5] + " and " + N.mode[4] + " are " + (eq(C.MODE[5].slice(0, 6), C.MODE[4].slice(0, 6)) ? "identical on degrees 1 to 6" : "different") + " (" + C.MODE[5].slice(0, 6).join(", ") + "); the prototype's lists told them apart by putting " + N.mode[4] + "'s lowered seventh in its sixth place (" + C.PRIOR_MODE[4].join(", ") + ").</p>" : ""));
      setHtml(notesBox, "<table class='fx-table'><caption class='fx-cap'>The six lines under " + (rule === "P2" ? "P2" : rule === "P1" ? "P1" : "P3, column " + col) + "</caption><thead><tr><th>Line</th>" + [1, 2, 3, 4, 5, 6].map(function (i) { return "<th>" + i + "</th>"; }).join("") + "</tr></thead><tbody><tr><td>Note</td>" + nn.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr></tbody></table>");
      var spec = {}; spec[v] = { role: "route" }; lat.paint(spec);
    }
    function playChord() {
      if (!A.ready()) return;
      var s = R.set.sectorNow(), ev = [{ kind: "osc", addr: "/cube/timbre", args: [1], t: 0 }];
      for (var ln = 1; ln <= 6; ln++) ev.push({ kind: "osc", addr: "/cube/note", args: [ln, C.note(ln, s, rule, rule === "P3" ? col : undefined, false), 64, 1], t: 0 });
      A.consume(ev, A.clock(0, 1));
      setTimeout(function () { A.consume([1, 2, 3, 4, 5, 6].map(function (ln) { return { kind: "osc", addr: "/cube/note", args: [ln, 0, 0, 0], t: 1 }; }), A.clock(1, 1)); }, 1200);
    }
    var walk = null;
    function stopWalk() { if (timer) clearInterval(timer); timer = null; if (tp) tp.set(false); if (A.ctx) A.silence(); }
    function toggleWalk() {
      if (timer) { stopWalk(); return; }
      walk = 6;
      var trail = [];
      function go() {
        if (walk < 0) { stopWalk(); return; }
        dl.setPhi((C.boundary(walk) + C.boundary(walk + 1)) / 2);
        R.fast(20); trail.push(modeKw(walk));
        var spec = {}; trail.forEach(function (x) { spec[x] = { role: "cloud", level: C.LEVEL.cloud }; }); spec[modeKw(walk)] = { role: "route" }; lat.paint(spec);
        var ed = []; for (var i = 0; i < trail.length - 1; i++) ed.push({ a: trail[i], b: trail[i + 1], rgb: C.RGB.route, w: 3 }); lat.edges(ed);
        var prevS = walk + 1, changed = prevS <= 6 ? C.differing(modeKw(prevS), modeKw(walk))[0] : null;
        ctx.say(N.mode[walk] + ": hexagram " + C.kw(modeKw(walk)) + (changed ? ", line " + changed + " changed, one semitone lower" : "") + ".");
        if (A.ready()) playChord();
        draw(); lat.edges(ed); walk--;
      }
      go(); timer = setInterval(go, 1300);
    }
    R.onTick(function (T) { fc.update(T); dl.update(); draw(); });
    var started = false;
    R.set.scan({ phi: 0, p: 0.5 }); draw();
    lifecycle(body, function () { R.start(); }, function () { R.stop(); stopWalk(); });
    body.__run = R; body.__dial = dl;
  };

  /* ================================================================ I16. The chance engine, opened up (5.3, Table 6, C.4, C.5) */
  FIG.engine = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx); H.readParams(ctx, ["a"]);
    var o = +(ctx.params().o || 3), q = +(ctx.params().q || 5), t = +(ctx.params().t || 1234), eng = ctx.params().eng || "yarrow";
    if (["yarrow", "coins", "pressure"].indexOf(eng) < 0) eng = "yarrow";
    var R = RUN.create({ programme: "casting", phi: 0, p: 0.5 }), fc, dl, pc, last = null;
    var out = h("div", { "class": "fx-facts" }), presets = h("div", { "class": "fx-presets", role: "group", "aria-label": "Presets" }), t1c = ctx.essay.C1;
    var inputs = h("div", { "class": "fx-controls" }), picks = h("div", { "class": "fx-pick" });
    function num(label, min, max, get, set) {
      var l = h("label", { "class": "fx-range" }, label + " "), n = h("input", { type: "number", "class": "num", min: min, max: max, step: 1 }), r = h("input", { type: "range", min: min, max: max, step: 1 });
      function sync() { n.value = get(); r.value = get(); }
      n.addEventListener("change", function () { var v = Math.max(min, Math.min(max, parseInt(n.value, 10) || 0)); set(v); }); r.addEventListener("input", function () { set(+r.value); });
      l.appendChild(n); l.appendChild(r); inputs.appendChild(l); return sync;
    }
    var syncs = [num("o", 0, 6, function () { return o; }, function (v) { o = v; draw(); }), num("q", 0, 10, function () { return q; }, function (v) { q = v; draw(); }), num("t", 0, 65535, function () { return t; }, function (v) { t = v; draw(); })];
    var engSeg = h("div", { "class": "hp-seg", role: "group", "aria-label": "Engine" }), ebs = {};
    [["yarrow", N.programme.casting + ", yarrow"], ["coins", N.programme.casting + ", coins"], ["pressure", "Pressure engine"]].forEach(function (x) { var b = H.button(x[1], function () { eng = x[0]; draw(); }); engSeg.appendChild(b); ebs[x[0]] = b; });
    var live = H.button("Take o, q and t from the face, dial and pressure", function () { o = R.set.sectorNow(); q = C.level(C.pressureFromP(R.input.p)); if (last) t = last.t; draw(); ctx.say("Taken: o = " + o + ", q = " + q + ", t = " + t + "."); });
    inputs.appendChild(engSeg); inputs.appendChild(live);
    // the live instruments
    var liveBox = h("div", { "class": "fx-cols fx-cols-wide" }), lc = h("div", { "class": "fx-col fx-col-face" }), rc = h("div", { "class": "fx-col" });
    liveBox.appendChild(lc); liveBox.appendChild(rc);
    fc = F.face(lc, { R: R, ctx: ctx, touchPressure: function (p) { pc.touchPressure(p); } }); pc = pressureControl(lc, R, ctx); dl = F.dial(rc, { R: R, ctx: ctx });
    var tvar = h("p", { "class": "fx-sig" }); lc.appendChild(tvar);
    R.on(function (events) { events.forEach(function (e) { if (e.kind === "info" && e.what === "seed") { last = e; tvar.textContent = "Last cast press: t = " + fmtSig(e.t) + " (pads " + padList(e.pads) + ", w = " + e.w + " ms), o = " + e.o + ", q = " + e.q + "."; } }); });
    R.onTick(function (T) { fc.update(T); dl.update(); });
    body.appendChild(presets); body.appendChild(inputs); body.appendChild(picks); body.appendChild(out);
    var sh = h("details", { "class": "fx-details" }); sh.appendChild(h("summary", null, "Set o, q and t by touch: the face, the dial and the pressure")); sh.appendChild(liveBox); body.appendChild(sh);
    U.picker(picks, { keys: [{ key: "a", label: "Start" }], ctx: ctx });
    U.guide(body, "<p>The engine turns three readings into a seed and six draws. Type or slide <i>o</i> (the tilt sector), <i>q</i> (the pressure level) and <i>t</i> (the temporal signature of the press), or open the live face to make a press and take its readings. Each mixing step of C.4 is shown in hexadecimal, then the six draws, then the destination. The start hexagram is the one chosen in the picker.</p><p>The presets are every row of Table C1 and the three worked examples of section 5.3; a green tick says the result matches the essay's own table.</p>");
    function rowMatch(row, from1) {
      var s = C.seed(row.o, row.q, row.t);
      return s === row.seed && eq(C.castLines(s, C.val(1)), row.yarrow1) && eq(C.castLines(s, C.val(2)), row.yarrow2) && eq(C.castLines(s, C.val(1), C.COINS), row.coins1) &&
        eq(C.pressureLines(s, 5), row.pressure5) && eq(C.pressureLines(s, 10), row.pressure10);
    }
    t1c.forEach(function (row, i) {
      var b = H.button("Table C1, row " + (i + 1) + (rowMatch(row) ? " ✓" : " ✗"), function () { o = row.o; q = row.q; t = row.t; draw(); });
      b.setAttribute("title", "o = " + row.o + ", q = " + row.q + ", t = " + row.t); presets.appendChild(b);
    });
    var WE = ctx.N.e2e_casting_from_13;
    [["Section 5.3: level, p = 0.5", 0], ["Section 5.3: p = 0.2", 1], ["Section 5.3: tilted to sector 2", 2]].forEach(function (x) {
      var w = WE[x[1]], ok = C.seed(w[0], w[1], 62719) === w[2] && eq(C.castLines(w[2], C.val(13)), w[3]);
      var b = H.button(x[0] + (ok ? " ✓" : " ✗"), function () { o = w[0]; q = w[1]; t = 62719; eng = "yarrow"; SEL.set("a", C.val(13), true); SEL.emit("a"); draw(); }); presets.appendChild(b);
    });
    function hx(n) { return hex(n); }
    function draw() {
      syncs.forEach(function (s) { s(); }); Object.keys(ebs).forEach(function (k) { ebs[k].setAttribute("aria-pressed", String(eng === k)); });
      var x = o + 8 * q + 128 * t, x1 = (x ^ (x >>> 16)) >>> 0, x2 = Math.imul(x1, 0x7FEB352D) >>> 0, x3 = (x2 ^ (x2 >>> 15)) >>> 0, x4 = Math.imul(x3, 0x846CA68B) >>> 0, sd = (x4 ^ (x4 >>> 16)) >>> 0;
      var okSeed = sd === C.seed(o, q, t), start = SEL.get("a");
      var html = "<p class='fx-big'>Readings: o = " + o + ", q = " + q + ", t = " + commas(t) + ". Packing x = o + 8q + 128t = <b>" + commas(x) + "</b> (" + hx(x) + ").</p>";
      html += "<table class='fx-table'><caption class='fx-cap'>The mixing of C.4</caption><tbody><tr><td>x ⊕ (x ≫ 16)</td><td class='mono'>" + hx(x1) + "</td></tr><tr><td>× 0x7FEB352D</td><td class='mono'>" + hx(x2) + "</td></tr><tr><td>⊕ (x ≫ 15)</td><td class='mono'>" + hx(x3) + "</td></tr><tr><td>× 0x846CA68B</td><td class='mono'>" + hx(x4) + "</td></tr><tr><td>⊕ (x ≫ 16): <b>seed</b></td><td class='mono'><b>" + hx(sd) + "</b> = " + commas(sd) + (okSeed ? " <span class='ok'>✓</span>" : " <span class='bad'>✗</span>") + "</td></tr></tbody></table>";
      if (eng === "pressure") {
        var M = Math.min(6, Math.max(1, 1 + Math.floor(5 * q / 10))), s = C.next(sd), k = 1 + ((s >>> 16) % M), list = [1, 2, 3, 4, 5, 6], rows = "", kept = [];
        for (var n = 0; n < k; n++) { s = C.next(s); var idx = (s >>> 16) % list.length, ln = list.splice(idx, 1)[0]; kept.push(ln); rows += "<tr><td>" + (n + 1) + "</td><td class='mono'>" + hx(s) + "</td><td>" + (s >>> 16) + " mod " + (list.length + 1) + " = " + idx + "</td><td>" + ln + "</td></tr>"; }
        var lines = kept.slice().sort(function (a, b) { return a - b; }), dest = start; lines.forEach(function (i) { dest = C.flip(dest, i); });
        html += "<p>M = min(6, max(1, 1 + ⌊5q/10⌋)) = <b>" + M + "</b>; k = 1 + ((s ≫ 16) mod M) = <b>" + k + "</b> lines, drawn from the shrinking list.</p><table class='fx-table'><thead><tr><th>Draw</th><th>s</th><th>Index</th><th>Line kept</th></tr></thead><tbody>" + rows + "</tbody></table>";
        html += "<p class='fx-big'>Changing lines: " + (lines.join(", ") || "none") + (eq(lines, C.pressureLines(sd, q)) ? " <span class='ok'>✓</span>" : "") + ". Pressure engine, from " + U.short(start) + " to " + U.short(dest) + ".</p>";
      } else {
        var odds = eng === "coins" ? C.COINS : C.YARROW, s2 = sd, rows2 = "", ch = [];
        for (var i = 1; i <= 6; i++) {
          s2 = C.next(s2); var r = s2 >>> 28, yang = C.line(start, i), th = eng === "coins" ? odds.yang : (yang ? odds.yang : odds.yin), changed = r < th; if (changed) ch.push(i);
          rows2 += "<tr><td>" + i + "</td><td class='mono'>" + hx(s2) + "</td><td>" + r + "</td><td>" + (yang ? "yang" : "yin") + "</td><td>" + th + "</td><td>" + (changed ? "<b>changes</b>" : "stays") + "</td></tr>";
        }
        var dst = start; ch.forEach(function (i) { dst = C.flip(dst, i); });
        html += "<table class='fx-table'><thead><tr><th>Line</th><th>s</th><th>r = s ≫ 28</th><th>Line is</th><th>Changes if r &lt;</th><th></th></tr></thead><tbody>" + rows2 + "</tbody></table>";
        html += "<p class='fx-big'>" + (ch.length ? "Changing lines: " + ch.join(", ") + ". " : "No line changes: a still cast. ") + "From " + U.short(start) + " to " + U.short(dst) + (dst === start ? " (the same hexagram)" : "") + (eq(ch, C.castLines(sd, start, odds)) ? " <span class='ok'>✓</span>" : "") + ".</p>";
      }
      out.innerHTML = html;
      ctx.setState({ a: C.kw(start), o: o, q: q, t: t, eng: eng });
    }
    SEL.on(function (k) { if (k === "a" || !k) draw(); });
    draw();
    lifecycle(body, function () { R.start(); }, function () { R.stop(); });
    body.__run = R;
  };

  /* ================================================================ I17. The transition as the message (5.4 to 5.6, Figures 16 and 17) */
  var PRESETS = null;
  function presets() {
    boot(); if (PRESETS) return PRESETS;
    var W = RUN.findSpacing(RUN.ROWS_UP, function (t) { return eq(C.castLines(C.seed(3, 5, t), C.val(1)), [1, 3, 5]); });
    PRESETS = [
      { id: "worked", label: "1 → 64, p = 0.5, " + N.mode[3] + ", " + N.order.BOTTOM_UP, programme: "casting", phi: 0, p: 0.5, from: 1, pads: RUN.ROWS_UP, spacing: W },
      { id: "single", label: "13 → 49, a single note", programme: "casting", phi: 0, p: 0.5, from: 13, pads: RUN.DIAG, spacing: 36 },
      { id: "playing", label: N.programme.playing + ": 13 → 30 → 21", programme: "playing", phi: 20, p: 0.6, from: 13, pads: RUN.RDIAG, spacing: 48 },
      { id: "stop", label: "The stop of Table 8", programme: "casting", phi: 0, p: 0.5, from: 1, pads: RUN.ROWS_UP, spacing: W, stopAt: 1200 }
    ];
    return PRESETS;
  }
  FIG.transition = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var R = RUN.create({ programme: "casting", phi: 0, p: 0.5 }), pr = presets(), cur = pr[0], order = null, rule = null, slowed = false, loop = false, paused = true, ended = false, endT = 0, castNo = 0, plan = null, lit = {};
    var lat, fc, dl, pc;
    var main = h("div", { "class": "fx-cols fx-cols-wide" }), lc = h("div", { "class": "fx-col fx-col-face" }), rc = h("div", { "class": "fx-col fx-col-lat" });
    main.appendChild(lc); main.appendChild(rc);
    var strip = h("div", { "class": "tl" }), facts = h("div", { "class": "fx-facts" }), map = h("div", { "class": "fig17" });
    fc = F.face(lc, { R: R, ctx: ctx, touchPressure: function (p) { pc.touchPressure(p); } });
    dl = F.dial(lc, { R: R, ctx: ctx });
    pc = pressureControl(lc, R, ctx, { onChange: function () { } });
    lat = L.create(rc, { mapping: "B", wrapCue: false, tint: true, label: "The " + N.displayCube + " showing the transition as it is told by the messages." });
    var lbar = lat.toolbar(rc, { torus: false, mapping: true, labels: false, view: true });
    var pbtn = h("div", { "class": "fx-presets", role: "group", "aria-label": "Presets" });
    pr.forEach(function (p) { var b = H.button(p.label, function () { cur = p; prepare(); tp.say("Ready: press Play."); }); b.setAttribute("data-preset", p.id); pbtn.appendChild(b); });
    var ctl = h("div", { "class": "fx-controls" });
    var orderSel = h("select", { "class": "fx-select", "aria-label": "Route order" });
    [["", "Order: the programme's own"], ["BOTTOM_UP", "bottom-up"], ["TOUCH", "touch order"], ["TRIGRAM", "trigram order"], ["SEEDED", "seeded order"]].forEach(function (x) { orderSel.appendChild(h("option", { value: x[0] }, x[0] ? "Order: " + N.order[x[0]] : x[1])); });
    orderSel.addEventListener("change", function () { order = orderSel.value || null; prepare(); });
    var ruleSel = h("select", { "class": "fx-select", "aria-label": "Pitch rule" });
    [["", "Pitch rule: the programme's own"], ["P2", "Pitch rule P2"], ["P1", "Pitch rule P1"], ["P3", "Pitch rule P3"]].forEach(function (x) { ruleSel.appendChild(h("option", { value: x[0] }, x[1])); });
    ruleSel.addEventListener("change", function () { rule = ruleSel.value || null; prepare(); });
    /* the standard transport. Nothing plays when the figure opens: the preset is prepared (the face set, the press made, up to the end
       of the pressure window) and Play plays it from there; Stop pauses; Play again goes on, or starts again once the transition has ended. */
    var tp = A.transport(body, { label: "Play the transition", onPlay: function () {
      if (!plan && !R.set.handheld.cur && !R.set.handheld.pending || ended) prepare();
      paused = false; ended = false; R.start();
    }, onStop: function () { pause(); } });
    function pause() { paused = true; R.stop(); if (A.ctx) A.silence(); tp.set(false); }
    var stepB = H.button("Step", function () { pause(); stepOnce(); });
    var restart = H.button("Restart", function () { prepare(); if (A.ensure()) tp.say("Sound switched on. The speaker button turns it off."); tp.set(true); paused = false; R.start(); });
    var slowB = H.button("Slowed (×4, playback only)", function () { slowed = !slowed; slowB.setAttribute("aria-pressed", String(slowed)); R.setRate(slowed ? 0.25 : 1); slowLab.textContent = slowed ? "Slowed to a quarter of real time: an illustration of the playback; the times below are the instrument's." : ""; }); slowB.setAttribute("aria-pressed", "false");
    var slowLab = h("span", { "class": "fx-cap" });
    var loopB = H.button("Loop", function () { loop = !loop; loopB.setAttribute("aria-pressed", String(loop)); }); loopB.setAttribute("aria-pressed", "false");
    var again = H.button("Cast again now", function () {
      if (A.ensure()) tp.say("Sound switched on. The speaker button turns it off.");
      if (paused || !R.running) { paused = false; ended = false; tp.set(true); R.start(); }
      R.press(RUN.ROWS_UP, 40, 0, R.set.T + 10); ctx.say("A new cast press: six rows over 200 milliseconds. If the transition is still playing, it stops.");
    });
    var voices = h("label", { "class": "fx-range" }, "Voices per line (illustration) "), vi = h("input", { type: "checkbox" }); vi.addEventListener("change", function () { A.setPerLine(vi.checked); }); voices.appendChild(vi);
    [stepB, restart, again, slowB, loopB].forEach(function (b) { tp.add(b); }); ctl.appendChild(slowLab); ctl.appendChild(voices);
    var sel = h("div", { "class": "fx-controls" }); sel.appendChild(orderSel); sel.appendChild(ruleSel);
    body.appendChild(pbtn); body.appendChild(main); body.appendChild(ctl); body.appendChild(sel); body.appendChild(strip); body.appendChild(facts); body.appendChild(map);
    body.appendChild(h("p", { "class": "fx-cap" }, SOUND_NOTE));
    U.guide(body, "<p>A preset sets the face, the tilt and the pressure and makes a real press; <b>Play</b>, at the top, then plays what the set does: the face lights, the " + N.displayCube + " follows its messages, and (with sound on) each step sounds. The strip is Figure 16 made live: each step's hexagram, line, note and start time, the arrival at <i>k</i>·<i>d</i>, and the cutoff falling by equal musical intervals.</p><p>You can change the tilt on the dial while a transition plays: it changes the notes still to come, not the one sounding. <b>Cast again now</b> presses a new cast at this moment and shows the stop. Slowed plays the same events four times slower, and says so. The drawing at the foot lights each arrow when its input changes the sound.</p>");

    function prepare() {
      R.stop(); if (A.ctx) A.silence(); paused = true; ended = false; tp.set(false);
      R.reset(cur.programme); lit = {}; plan = null; castNo = 0;
      R.input.phi = cur.phi; R.input.p = cur.p; pc.set(cur.p); dl.setPhi(cur.phi);
      var o = R.set.handheld.options; if (order) o.order = order; if (rule) o.rule = rule;
      R.fast(30); setFaceFast(R, C.val(cur.from));
      R.press(cur.pads, cur.spacing, 50);
      R.fastUntil(function (s) { var pd = s.handheld.pending; return pd && s.T === pd.windowEnd; }, 20000);
      var T0 = R.set.handheld.pending ? R.set.handheld.pending.windowEnd : R.set.T;
      if (cur.stopAt) R.press(RUN.ROWS_UP, 40, 0, T0 + cur.stopAt - 200);
      R.setRate(slowed ? 0.25 : 1); R.refresh(); draw(R.set.T); ctx.say("Preset: " + cur.label + ". Press Play.");
      ctx.setState({ p: cur.id, order: order || "", rule: rule || "" });
    }
    function cutoffPath(w, hgt, k) {
      var pts = [], n = 60; for (var i = 0; i <= n; i++) { var f = 1 - i / n, hzv = C.cutoffHz(f), y = hgt - (Math.log(hzv / 200) / Math.log(40)) * hgt; pts.push((i / n * w).toFixed(1) + "," + y.toFixed(1)); }
      return pts.join(" ");
    }
    function buildPlan(c) {
      var route = C.routeOf(c.start, c.order), steps = [], k = c.k;
      for (var j = 1; j <= k; j++) steps.push({ j: j, line: c.order[j - 1], kw: C.kw(route[j]), t0: (j - 1) * c.d, note: null, planned: C.noteName(C.note(c.order[j - 1], R.set.sectorNow(), c.rule, c.rule === "P3" ? c.cols[c.order[j - 1]] : undefined, false)) });
      return { c: c, steps: steps, t0: R.set.display.cast ? null : null, k: k, d: c.d, castT: null };
    }
    function drawStrip(T) {
      var c = R.set.handheld.cur; if (!c) return;
      if (!plan || plan.c.no !== c.no) {
        plan = buildPlan(c); plan.castT = T; castNo = c.no;
        var tr = R.set.trace.filter(function (e) { return e.kind === "msg" && e.type === "cast" && e.cast === c.no; })[0]; plan.castT = tr ? tr.t : T;
      }
      var el = Math.max(0, T - plan.castT), k = plan.k, d = plan.d, total = Math.max(1, k * d);
      var html = "<div class='tl-head fx-cap'>Cast " + c.no + ": " + U.short(c.start) + " → " + U.short(c.dest) + ", " + (k ? "lines " + c.order.join(", ") : "a still cast") + "; " + d + " ms a step; velocity " + c.vel + "; pitch rule " + c.rule + "; arrival at " + commas(k * d || d) + " ms.</div><div class='tl-steps'>";
      if (!k) html += "<div class='tl-step' style='flex:1'><b>Six notes together</b><br><span class='fx-cap'>0 ms, " + d + " ms long, f = 0</span></div>";
      plan.steps.forEach(function (s) {
        var live = R.set.trace.filter(function (e) { return e.kind === "osc" && e.addr === "/cube/note" && e.args[3] === 1 && e.args[0] === s.line && e.t >= plan.castT; })[0];
        var nm = live ? C.noteName(live.args[1]) : s.planned, on = el >= s.t0 && el < s.t0 + d;
        html += "<div class='tl-step" + (on ? " is-on" : "") + (el >= s.t0 + d ? " is-done" : "") + "' style='flex:1'><b>" + s.kw + "</b> <span class='fx-cap'>line " + s.line + "</span><br>" + nm + "<br><span class='fx-cap'>" + commas(s.t0) + " ms</span></div>";
      });
      html += "</div>";
      var wd = 600, hd = 60, cx = Math.min(1, el / total) * wd;
      html += "<svg class='tl-curve' viewBox='0 0 " + (wd + 40) + " " + (hd + 26) + "' role='img' aria-label='The filter cutoff falls from 8,000 hertz to 200 hertz over the transition, by equal musical intervals.'><g transform='translate(20,6)'><polyline points='" + cutoffPath(wd, hd, k) + "' fill='none' stroke='var(--accent)' stroke-width='2'/><line x1='" + cx + "' x2='" + cx + "' y1='0' y2='" + hd + "' stroke='var(--ink)' stroke-width='1.5'/><text x='0' y='" + (hd + 14) + "' class='axis-p'>8,000 Hz at 0 ms</text><text x='" + wd + "' y='" + (hd + 14) + "' text-anchor='end' class='axis-p'>200 Hz at arrival</text></g></svg>";
      setHtml(strip, html);
    }
    function drawFacts() {
      var tr = R.set.trace, cast = tr.filter(function (e) { return e.kind === "msg" && e.type === "cast"; }), stops = tr.filter(function (e) { return e.kind === "msg" && e.type === "stop"; });
      setHtml(facts, "<p>Messages so far: " + ["cast", "route", "step", "stop"].map(function (t) { var n = tr.filter(function (e) { return e.kind === "msg" && e.type === t; }).length; return t + " " + n; }).join(", ") + ". " +
        (stops.length ? "<b>Stop:</b> cast " + stops[stops.length - 1].cast + " stopped after " + stops[stops.length - 1].completed + " completed " + (stops[stops.length - 1].completed === 1 ? "step" : "steps") + ", at " + stops[stops.length - 1].t + " ms. " : "") + "</p>");
    }
    function drawMap() {
      var items = [["line", "Changing line"], ["tilt", "Tilt sector"], ["press", "Pressure"], ["f", "Share still to come, f"]], outs = [["pitch", "Pitch"], ["loud", "Loudness"], ["speed", "Step length"], ["timbre", "Timbre"]];
      var arrows = [["line", "pitch"], ["tilt", "pitch"], ["press", "loud"], ["press", "speed"], ["f", "timbre"]];
      var svg = "<svg class='fig17-svg' viewBox='0 0 520 170' role='img' aria-label='What sets each property of the sound: the changing line and the tilt sector set the pitch, the pressure sets loudness and step length, and the share still to come sets the timbre.'>";
      items.forEach(function (x, i) { svg += "<rect x='4' y='" + (6 + i * 40) + "' width='150' height='30' rx='6' class='f17-box'/><text x='79' y='" + (26 + i * 40) + "' text-anchor='middle' class='f17-t'>" + x[1] + "</text>"; });
      outs.forEach(function (x, i) { svg += "<rect x='366' y='" + (6 + i * 40) + "' width='150' height='30' rx='6' class='f17-box'/><text x='441' y='" + (26 + i * 40) + "' text-anchor='middle' class='f17-t'>" + x[1] + "</text>"; });
      arrows.forEach(function (a) { var i = items.findIndex(function (x) { return x[0] === a[0]; }), j = outs.findIndex(function (x) { return x[0] === a[1]; }); svg += "<line data-arrow='" + a[0] + ">" + a[1] + "' class='f17-arrow" + (lit[a[0] + ">" + a[1]] ? " is-lit" : "") + "' x1='154' y1='" + (21 + i * 40) + "' x2='366' y2='" + (21 + j * 40) + "'/>"; });
      map.innerHTML = svg + "</svg><p class='fx-cap'>Nothing in the sound depends on which hexagram is sounding.</p>";
    }
    function flash(key) { lit[key] = true; setTimeout(function () { delete lit[key]; drawMap(); }, 700); drawMap(); }
    var lastSector = null;
    R.on(function (events) {
      events.forEach(function (e) {
        if (e.kind === "osc" && e.addr === "/cube/note" && e.args[3] === 1) { flash("line>pitch"); if (lastSector !== null && lastSector !== R.set.sectorNow()) flash("tilt>pitch"); lastSector = R.set.sectorNow(); }
        if (e.kind === "osc" && e.addr === "/cube/timbre") { if (!lit["f>timbre"]) flash("f>timbre"); }
        if (e.kind === "msg" && e.type === "cast") { flash("press>loud"); flash("press>speed"); }
        if (e.kind === "info" && e.what === "end") { if (loop) setTimeout(function () { if (loop && tp.playing) { prepare(); tp.set(true); paused = false; R.start(); } }, 900); else endT = setTimeout(function () { if (!R.set.handheld.cur && !R.set.handheld.pending) { ended = true; R.stop(); tp.set(false); } }, 400); }
      });
    });
    wireSound(R);
    R.onTick(function (T) { draw(T); });
    function draw(T) {
      fc.update(T); dl.update(); lat.paintView(R.set.display.view(T)); drawStrip(T); drawFacts();
    }
    function stepOnce() {
      var n = R.set.trace.filter(function (e) { return e.kind === "msg" && e.type === "step"; }).length, T = R.set.T;
      R.fastUntil(function (s) { return s.trace.filter(function (e) { return e.kind === "msg" && e.type === "step"; }).length > n || (!s.handheld.cur && !s.handheld.pending); }, 8000);
      draw(R.set.T); ctx.say("One step on.");
    }
    drawMap();
    /* opening prepares the preset and plays nothing; closing pauses */
    lifecycle(body, function () { if (!plan && !R.set.handheld.cur && !R.set.handheld.pending) prepare(); }, function () { pause(); });
    /* for the tests and the essay's deep links: choose a preset and play it, as a press on Play would */
    body.__launch = function (id) { cur = pr.filter(function (p) { return p.id === id; })[0]; prepare(); A.wake(); tp.set(true); paused = false; R.start(); };
    body.__run = R; body.__tp = tp;
  };
  root.HCS_SETHELP = { lifecycle: lifecycle, wireSound: wireSound, pressureControl: pressureControl, setFaceFast: setFaceFast, commas: commas, eq: eq, kwList: kwList, setHtml: setHtml, presets: presets, SOUND_NOTE: SOUND_NOTE, hex: hex, padList: padList };
})(this);
