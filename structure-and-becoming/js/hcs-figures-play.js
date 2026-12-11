/* Structure and Becoming, guided edition: the set, the pipeline and the register (BRIEF.md section 3).
   Step 5 holds I18 (the set: both cubes, all four programmes), I23 (the handheld cube as a pipeline, Figure 19) and
   I22 (the decision register, Appendix F). I18 is also the play page, structure-and-becoming-interact.html, which shares these
   scripts. The handheld cube holds the state and the display cube is driven only by the messages (hcs-state.js, section 1.4);
   this file draws both and the channel between them. Nothing here re-implements a rule. */
(function (root) {
  "use strict";
  var FIG = root.HCS_FIGURES = root.HCS_FIGURES || {}, U = root.HCS_UI, L = root.HCS_LATTICE, H = root.HCS_FIGHELP, RUN = root.HCS_RUN, F = root.HCS_FACE, A = root.HCS_AUDIO, S = root.HCS_SETHELP, C, N, SEL;
  function boot() { U.init(); A.init(); C = root.HCS; N = root.HCS_NAMES; SEL = U.SEL; }
  function h() { return U.h.apply(null, arguments); }
  function fill(s) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { var M = { HC: N.handheldCube, DC: N.displayCube, CASTING: N.programme.casting, EXPLORING: N.programme.exploring, PLAYING: N.programme.playing, TEACHING: N.programme.teaching, LYDIAN: N.mode[6], BOTTOM: N.order.BOTTOM_UP, TOUCH: N.order.TOUCH }; return M[k] !== undefined ? M[k] : m; }); }
  var eq = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };

  /* ---------------------------------------------------------------- the variants that the state machine can play (Appendix F) */
  var UNPLAYABLE = [
    "D3: the positional rule on both cubes (the lattice is built from trigrams, so the {DC} has no inner and outer choice to vary: section 3.5)",
    "D11: instruments by cube (the {DC} is silent: section 4.5)"
  ];
  function variantDefs() {
    var pair = C.allPairings(), d4 = [["", "Reference: mapping B, with the wrap cue"], ["A", "Mapping A"], ["Bnocue", "Mapping B without a cue"], ["frame", "Mapping B with a mark on the frame at each face the wrap joins"], ["loly", "Loly's assignment"], ["mirror", "The mirror pairing"]];
    pair.forEach(function (p, i) { d4.push(["p" + i, "Assignment: lines " + p.map(function (x) { return x[0] + " and " + x[1]; }).join("; ")]); });
    return [
      { id: "D3", n: 3, title: "Inside and outside on the {HC}", opts: [["", "Reference: the trigram rule"], ["positional", "The positional rule: inner lines 2 to 5, outer 1 and 6 (trigram order reads inner first; the face is marked)"]] },
      { id: "D4", n: 4, title: "Display-cube mapping and the wrap", opts: d4 },
      { id: "D5", n: 5, title: "Which route the {HC} plays", opts: [["", "Reference: {BOTTOM}, {TOUCH} in {PLAYING}"], ["TRIGRAM", "Trigram order"], ["SEEDED", "Seeded order"], ["PLAYER", "Chosen by the player before the cast"]] },
      { id: "D5r", n: 5, title: "Rows that cast", opts: [["", "Reference: all six rows"], ["2", "Two rows (touch order completes the route)"], ["3", "Three rows"], ["4", "Four rows"], ["5", "Five rows"]] },
      { id: "D6", n: 6, title: "Chance engine in the {CASTING} programme", opts: [["", "Reference: the casting engine, yarrow odds"], ["coins", "The casting engine with coin probabilities"], ["pressure", "The pressure engine"], ["prototype", "The prototype's engine (C.11, superseded)"]] },
      { id: "D7", n: 7, title: "Changing lines in the {CASTING} programme", opts: [["", "Reference: yarrow odds for each line's state; still casts allowed"], ["coins", "Coin probabilities"], ["prototype", "Every cast a change (the prototype)"]] },
      { id: "D8", n: 8, title: "Pitch rule and the meaning of columns", opts: [["", "Reference: P2, and P3 in {PLAYING}"], ["P1", "P1, the prototype's"], ["P3up", "P3 with each fret moved up"], ["P3all", "P3 in the other programmes"]] },
      { id: "D9", n: 9, title: "Hysteresis of the tilt", opts: [["", "Reference: 5 degrees"], ["0", "0 degrees"], ["2", "2 degrees"], ["10", "10 degrees"]] },
      { id: "D9o", n: 9, title: "Orientations", opts: [["", "Reference: seven tilt sectors"], ["eight", "The prototype's eight orientations, {LYDIAN} repeated (the page's thresholds)"], ["six", "Six face-up orientations and a seventh for no dominant axis (the page's thresholds and seventh mode)"]] },
      { id: "D9a", n: 9, title: "Axis of the tilt", opts: [["", "Reference: about the axis parallel to the rows"], ["columns", "About the axis parallel to the columns (read from device tilt)"]] },
      { id: "D9r", n: 9, title: "Brightness", opts: [["", "Reference: the face turned towards the player brighter"], ["reverse", "The face turned away from the player brighter"]] },
      { id: "D9c", n: 9, title: "Sectors", opts: [["", "Reference: seven sectors"], ["continuous", "Continuous tilt: each line glides by a semitone (P2)"]] },
      { id: "D11", n: 11, title: "Instrumentation", opts: [["", "Reference: one voice for every line"], ["line", "A different voice for each line (illustration)"], ["segment", "By route segment: each step to the next voice (illustration)"], ["mode", "By mode: one voice for each tilt sector (illustration)"]] }
    ];
  }
  var GUIDE = "<p><b>The two cubes.</b> The {HC} (left) holds the state, reads the gestures, plays and sends messages. The {DC} (right) keeps only what the messages tell it: it recomputes the cloud and the route from the start, the destination and the order, and rejects a <b>cast</b> whose destination does not differ from the start in exactly the lines of its order. The log beneath shows every message as it is sent, and, in its second tab, the sound outputs.</p>" +
    "<p><b>Programmes.</b> <i>{CASTING}</i>: a six-row press casts with the yarrow odds and plays the change bottom-up. <i>{EXPLORING}</i>: presses mark A, then B, then a new A; the tilt sector chooses what is shown (sector 3 the cloud, 4 the six neighbours, 5 the complement, 6 the inversion, 2 the trigram exchange, 1 the nuclear hexagram, 0 the King Wen sequence); nothing is cast. <i>{PLAYING}</i>: the pressure engine, touch order, and the columns read as frets; casts can be chained, each stopping the last. <i>{TEACHING}</i>: coin odds, 2,000 ms a step, every route of the cloud in turn, each followed by a step of silence.</p>" +
    "<p><b>Gestures.</b> Touch a pad and let go to toggle its row. Drag one finger or the mouse down (or up) across all six rows to cast; from the keyboard, hold Space and press 1 to 6. Pressure is the slider (or the touch pressure on a phone that reports it); tilt is the dial, or the device itself where the browser allows it. <b>Stopping a transition:</b> cast again while it plays; the stop is logged with the steps completed, and the new cast starts from the old destination.</p>" +
    "<p><b>Replay.</b> Each cast in the log has <b>Copy link</b>: a link holding the programme, the start, the tilt sector, the pressure level and the temporal signature, which replays that cast exactly. <b>Variants</b> switches one decision of Appendix F at a time to a disclosed variant, so that the variants can be played; each is labelled, and the panel lists what differs from the reference design.</p>";

  function clauseLink(src, base, blank) {
    return (src || []).map(function (s) { var m = /^C\.(\d+)$/.exec(s); return m ? "<a class='lg-src' href='" + base + "#appC-" + m[1] + "'" + (blank ? " target='_blank' rel='noopener'" : "") + ">" + s + "</a>" : "<span class='lg-src'>" + s + "</span>"; }).join(" ");
  }
  function msgFields(e) {
    var o = [];
    ["cast", "programme", "start", "dest", "order", "sector", "level", "seed", "stepMs", "step", "line", "route", "total", "completed", "A", "B", "relation"].forEach(function (k) {
      if (e[k] === undefined) return;
      var v = Array.isArray(e[k]) ? "[" + e[k].join(", ") + "]" : (e[k] === null ? "empty" : e[k]);
      if (k === "programme" && N.programme[v]) v = N.programme[v];          /* the essay's names, as C.9 and Table 7 print them */
      if (k === "relation" && N.relation[v]) v = N.relation[v];
      o.push(k + " " + (k === "seed" ? S.commas(v) : v) + (k === "stepMs" ? " <i title='" + fill("Not a C.9 field: the {DC} needs it to end each step (README)") + "'>(an addition)</i>" : ""));
    });
    return o.join(", ");
  }
  function soundText(e) {
    if (e.kind === "midi") {
      if (e.type === "on") return "note-on ch " + e.ch + " " + e.note + " (" + C.noteName(e.note) + ") velocity " + e.vel;
      if (e.type === "off") return "note-off ch " + e.ch + " " + e.note + " (" + C.noteName(e.note) + ")";
      return "controller " + e.cc + " = " + e.value + " ch " + e.ch;
    }
    return e.addr + " [" + e.args.join(", ") + "]";
  }

  /* ---- a press whose signature is t: found by search, so that a link can replay a cast exactly (section 1.3) */
  function craftPress(t) {
    var s = (t * 2654435761 + 12345) >>> 0;
    function rnd() { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 3266489909) >>> 0; return s / 4294967296; }
    for (var tries = 0; tries < 200000; tries++) {
      var rows = [1, 2, 3, 4, 5, 6];
      for (var i = 5; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = rows[i]; rows[i] = rows[j]; rows[j] = x; }
      var pads = rows.map(function (r) { return C.pad(r, 1 + Math.floor(rnd() * 6)); }), g = 0;
      pads.forEach(function (p) { g = (37 * g + p + 1) % 65536; });
      var w = (t ^ g);
      if (w % 10 === 0 && w >= 50 && w <= 4000) {
        var times = [0]; for (i = 1; i < 5; i++) times.push(Math.round(w / 5 * i / 10) * 10 + 0); times.push(w);
        for (i = 1; i < 6; i++) if (times[i] <= times[i - 1]) times[i] = times[i - 1] + 10;
        if (times[5] !== w) continue;
        return { pads: pads, times: times, w: w };
      }
    }
    return null;
  }

  /* ================================================================ I18. The set (section 6, Figure 18, Table 7, C.9) */
  FIG.set = function (body, ctx) {
    var slots0 = ctx.slots || null;
    boot(); ctx = H.wrap(body, ctx); ctx.slots = slots0; ctx.playUrl = ctx.playUrl; ctx.full = ctx.full;
    /* On the play page (the workstation) the parts go into the slots it gives, ctx.slots; on the essay page they go into the figure. */
    var lab = ctx.slots || null, busy = false;
    var prm = ctx.params(), R = RUN.create({ programme: "casting", phi: 0, p: 0.5 }), programme = "casting", playerOrder = [], variants = {}, defs = variantDefs(), lat, fc, dl, pc, castInfo = {}, logMsgs = [], logSnd = [], showCC = false, tab = "msgs";
    var base = ctx.playUrl || "structure-and-becoming-interact.html", essayUrl = ctx.essayUrl || "structure-and-becoming.html";
    var main = h("div", { "class": "fx-cols fx-cols-wide set-main" }), lc = h("div", { "class": "fx-col fx-col-face" }), rc = h("div", { "class": "fx-col fx-col-lat" });
    main.appendChild(lc); main.appendChild(rc);
    if (lab) { lc = lab.rack; rc = lab.centre; }
    var progSeg = h("div", { "class": "hp-seg", role: "group", "aria-label": "Programme" }), pbs = {};
    ["casting", "exploring", "playing", "teaching"].forEach(function (k) {
      var b = H.button(N.programme[k], function () { setProgramme(k); }); progSeg.appendChild(b); pbs[k] = b;
    });
    fc = F.face(lc, { R: R, ctx: ctx, showInput: !!lab, touchPressure: function (p) { pc.touchPressure(p); } });
    dl = F.dial(lc, { R: R, ctx: ctx }); pc = S.pressureControl(lc, R, ctx);
    /* D9's orientation variants read the direction of gravity, not the tilt about one axis, so the dial alone reaches only some of
       them: this chooses a direction of gravity directly (Table B4's keys; one g along the axis, or both axes for a diagonal). */
    var GV = { "-Z": [0, 0, -1], "+X": [1, 0, 0], "-X": [-1, 0, 0], "+Y": [0, 1, 0], "-Y": [0, -1, 0], "+X+Y": [Math.SQRT1_2, Math.SQRT1_2, 0], "-X-Y": [-Math.SQRT1_2, -Math.SQRT1_2, 0], "+Z": [0, 0, 1] };
    var orientRow = h("label", { "class": "fx-range orient-row", hidden: "" }, "Gravity (" + N.variant(9) + ") "), orientSel = h("select", { "class": "fx-select" });
    orientRow.appendChild(orientSel); lc.appendChild(orientRow);
    /* the reason for the choice, beside it (author, 8 December 2026: "a clear note on the reason and rationale") */
    var orientNote = h("p", { "class": "fx-cap edition-note", hidden: "" }, "<b>Edition note.</b> " + "Under D9's orientation variants the mode follows the direction of gravity, not a tilt about one axis, so the tilt dial alone reaches only some of the orientations. The Gravity choice, which appears in the rack while such a variant is on, sets one of Table B4's directions, so that the variant can be played in full. It is this edition's addition; the essay does not specify it."); lc.appendChild(orientNote);
    function drawOrient() {
      var kind = R.set.handheld.options.orientation; orientRow.hidden = !kind; orientNote.hidden = !kind; if (!kind) return;
      var html = "<option value=''>Follow the dial</option>";
      C.B4.forEach(function (o) { var v = GV[o.key], r = (kind === "six" ? C.orientationSix : C.orientationEight)(v[0], v[1], v[2]); html += "<option value='" + o.key + "'>" + o.key + ": " + (r.key === "none" ? "no dominant axis" : N.trigram[o.trigram]) + ", sector " + r.sector + " (" + N.mode[r.sector] + ")</option>"; });
      if (orientSel._h !== html) { orientSel._h = html; orientSel.innerHTML = html; }
      var cur = ""; if (R.input.accel) Object.keys(GV).forEach(function (k) { if (GV[k].join() === R.input.accel.join()) cur = k; });
      orientSel.value = cur;
    }
    orientSel.addEventListener("change", function () { if (busy) return; R.input.accel = orientSel.value ? GV[orientSel.value].slice() : null; if (!R.input.accel) dl.setPhi(dl.phi()); });
    lat = L.create(rc, { mapping: "B", wrapCue: false, tint: true, label: "The " + N.displayCube + ", driven only by the messages it receives." });
    var lbar = lat.toolbar(rc, { torus: true, tint: false, labels: true, view: true });
    var ctl = h("div", { "class": "fx-controls" });
    var resetB = H.button("Reset the set", function () { startUp(); });
    ctl.appendChild(resetB);
    /* the standard transport, in the same place as every figure's: the set is played by touch, so it holds only the sound state */
    var tp = lab ? { say: function (m) { ctx.say(m); } } : A.transport(body, { label: "Sound for the set" });
    if (!ctx.full && ctx.playUrl) { var full = h("a", { "class": "btn", href: base }, "Open full screen"); ctl.appendChild(full); }
    var status = h("p", { "class": "fx-big set-status", "aria-live": "off" }), hint = h("p", { "class": "fx-cap" });
    // the log
    var logBox = h("details", { "class": "fx-details set-log", open: "" }), sum = h("summary", null, "Messages and outputs");
    if (!lab) logBox.appendChild(sum);
    var tabs = h("div", { "class": "hp-seg", role: "tablist", "aria-label": "Log" }), tm = H.button("Messages (C.9)", function () { tab = "msgs"; drawLog(); }), ts = H.button("Sound outputs", function () { tab = "snd"; drawLog(); });
    tm.setAttribute("role", "tab"); ts.setAttribute("role", "tab"); tabs.appendChild(tm); tabs.appendChild(ts);
    var ccL = h("label", { "class": "fx-range" }, "Show controller 74 and /cube/timbre "), ccI = h("input", { type: "checkbox" }); ccI.addEventListener("change", function () { showCC = ccI.checked; drawLog(); }); ccL.appendChild(ccI);
    var clr = H.button("Clear", function () { logMsgs = []; logSnd = []; drawLog(); });
    var lbarTop = h("div", { "class": "fx-controls" }); lbarTop.appendChild(tabs); lbarTop.appendChild(ccL); lbarTop.appendChild(clr);
    var list = h("ol", { "class": "lg-list", tabindex: "0", "aria-label": "Log" }), list2 = lab ? h("ol", { "class": "lg-list lg-snd", tabindex: "0", "aria-label": "Sound outputs" }) : null, copyOut = h("input", { type: "text", readonly: "", "class": "num lg-copy", "aria-label": "Link to replay a cast", hidden: "" });
    logBox.appendChild(lbarTop); logBox.appendChild(list); logBox.appendChild(copyOut);
    if (lab) {                                           /* the workstation's dock: messages and sound outputs in tabs of their own */
      list.setAttribute("aria-label", "Messages (C.9)");
      var bar2 = h("div", { "class": "fx-controls lg-tools" }); bar2.appendChild(ccL);
      lab.msgs.appendChild(list); lab.msgs.appendChild(copyOut);
      lab.snd.appendChild(bar2); lab.snd.appendChild(list2);
      if (lab.clear) lab.clear.appendChild(clr);
    } else if (window.matchMedia("(max-width: 700px)").matches) logBox.removeAttribute("open");
    // the variants switchboard
    var vb = h("details", { "class": "fx-details set-var" }), vsum = h("summary", null, "Variants (Appendix F)"); vb.appendChild(vsum);
    var vbody = h("div"), vdiff = h("div", { "class": "fx-facts" }), vsel = {};
    vb.appendChild(h("p", { "class": "fx-cap" }, "Closed by default. Each switch changes one decision to a variant the essay discloses, so that the variants can be played. A variant is never mixed into the reference display silently."));
    defs.forEach(function (d) {
      var l = h("label", { "class": "fx-range var-row" }, "<b>" + d.id.replace(/[a-z]$/, "") + "</b> " + U.esc(fill(d.title)) + " "), s = h("select", { "class": "fx-select", "data-var": d.id });
      d.opts.forEach(function (o) { s.appendChild(h("option", { value: o[0] }, fill(o[1]))); });
      s.addEventListener("change", function () { if (busy) { s.value = variants[d.id] || ""; return; } variants[d.id] = s.value; applyVariants(); startUp(true); if (lab && lab.onChange) lab.onChange("variants"); });
      l.appendChild(s); vbody.appendChild(l); vsel[d.id] = s;
    });
    vb.appendChild(vbody);
    var orderRow = h("div", { "class": "fx-controls", hidden: "" }), orderTxt = h("span", { "class": "fx-cap" }), orderChips = [];
    orderRow.appendChild(h("span", { "class": "fx-cap" }, "Your route, line by line (lines you leave out follow in ascending order):"));
    for (var r_ = 1; r_ <= 6; r_++) (function (r) { var b = H.button("Line " + r, function () { var i = playerOrder.indexOf(r); if (i >= 0) playerOrder.splice(i, 1); else playerOrder.push(r); applyVariants(); }); b.setAttribute("aria-pressed", "false"); orderChips[r] = b; orderRow.appendChild(b); })(r_);
    orderRow.appendChild(H.button("Clear", function () { playerOrder = []; applyVariants(); })); orderRow.appendChild(orderTxt);
    function drawOrder() { for (var r = 1; r <= 6; r++) orderChips[r].setAttribute("aria-pressed", String(playerOrder.indexOf(r) >= 0)); orderTxt.textContent = playerOrder.length ? "Order: " + playerOrder.join(", ") : "No order chosen yet."; }
    vb.appendChild(orderRow); vb.appendChild(vdiff);
    vb.appendChild(h("p", { "class": "fx-cap" }, "Not yet playable here: " + fill(UNPLAYABLE.join("; ")) + ". D10, D12 and D14's variants are not behaviours of the face and are text only; D13, D15 and D16 are open."));
    var replayRow = h("div", { "class": "fx-controls replay-row" }), rin = h("input", { type: "text", "class": "num lg-copy", placeholder: "Paste a replay link", "aria-label": "Paste a replay link" }), rgo = H.button("Replay", function () { var m = /#play\?(.*)$/.exec(rin.value.trim()); if (m) { var q = {}; m[1].split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); }); if (lab && lab.beforeReplay) lab.beforeReplay(); if (A.ensure()) tp.say("Sound switched on. The speaker button turns it off."); replay(q); } else ctx.say("That is not a replay link."); });
    replayRow.appendChild(rin); replayRow.appendChild(rgo);
    var top = h("div", { "class": "fx-controls" }); top.appendChild(progSeg);
    if (lab) {
      lab.programme.appendChild(progSeg); lab.status.appendChild(status); vb.setAttribute("open", ""); lab.variants.appendChild(vb); lab.replay.appendChild(replayRow);
      if (lab.guide) lab.guide.innerHTML = fill(GUIDE);
    } else {
      body.appendChild(top); body.appendChild(main); body.appendChild(ctl); body.appendChild(status); body.appendChild(logBox); body.appendChild(vb); body.appendChild(replayRow);
      body.appendChild(h("p", { "class": "fx-cap" }, S.SOUND_NOTE));
      U.guide(body, fill(GUIDE));
    }

    function applyVariants() {
      var o = R.set.handheld.options, d = R.set.display, v = variants, eng = v.D7 || v.D6;
      o.order = v.D5 || null; o.playerOrder = playerOrder.slice(); o.positional = v.D3 === "positional"; o.triggerRows = v.D5r ? +v.D5r : 6;
      o.engine = programme === "casting" && (eng === "coins" || eng === "pressure" || eng === "prototype") ? eng : null;
      o.rule = v.D8 === "P1" ? "P1" : (v.D8 === "P3all" ? "P3" : null);
      o.ruleUp = v.D8 === "P3up";
      o.hysteresis = v.D9 === "" || v.D9 === undefined ? 5 : +v.D9;
      o.orientation = v.D9o || null; o.axis = v.D9a === "columns" ? "columns" : "rows"; o.reverse = v.D9r === "reverse"; o.continuous = v.D9c === "continuous";
      A.setVoiceMode(v.D11 || "one");
      fc.setGrouping(v.D3 === "positional" ? "positional" : null);
      var isB = !v.D4 || v.D4 === "Bnocue" || v.D4 === "frame";
      d.cue = !v.D4; d.mapping = v.D4 === "A" ? "A" : "B";
      lat.setFrameCue(v.D4 === "frame");
      var pos = v.D4 === "A" ? C.posA : (v.D4 === "loly" ? bestAssign([[1, 4], [2, 3], [5, 6]]) : v.D4 === "mirror" ? bestAssign([[1, 6], [2, 5], [3, 4]]) : /^p\d+$/.test(v.D4 || "") ? bestAssign(C.allPairings()[+v.D4.slice(1)]) : C.posB);
      lat.setPosFn(pos, { instant: true });
      orderRow.hidden = v.D5 !== "PLAYER"; drawOrder(); drawOrient();
      fc.setFrets((o.rule || (programme === "playing" ? "P3" : "P2")) === "P3");   /* the columns are frets where P3 is the rule in effect (Table 7, D8) */
      drawDiff();
    }
    function bestAssign(pairs) { var best = 0, sc = -1; for (var m = 0; m < 8; m++) { var p = C.positionsProps(C.assign(pairs, m)), s = (p.q6 ? 1 : 0) + (p.block ? 1 : 0) + (p.inversion ? 1 : 0) + (p.exchange ? 1 : 0); if (s > sc) { sc = s; best = m; } } return C.assign(pairs, best); }
    function drawDiff() {
      var rows = [];
      defs.forEach(function (d) { var v = variants[d.id]; if (v) { var lab = fill(d.opts.filter(function (o) { return o[0] === v; })[0][1]); rows.push("<li><b>" + N.variant(d.n) + ":</b> " + U.esc(lab) + "</li>"); } });
      if (variants.D5 === "PLAYER" && playerOrder.length) rows.push("<li><b>" + N.variant(5) + ":</b> your order " + playerOrder.join(", ") + "</li>");
      vdiff.innerHTML = rows.length ? "<p class='fx-big'>Differs from the reference design:</p><ul>" + rows.join("") + "</ul>" : "<p class='fx-cap'>Every setting is the reference design's.</p>";
      vsum.textContent = "Variants (Appendix F)" + (rows.length ? ": " + rows.length + " set" : "");
    }
    function setProgramme(k) {
      programme = k; R.set.setProgramme(k); applyVariants();
      Object.keys(pbs).forEach(function (x) { pbs[x].setAttribute("aria-pressed", String(x === k)); });
      hint.textContent = { casting: "A six-row press casts: yarrow odds, bottom-up, P2.", exploring: "Presses mark A, then B, then a new A; tilt chooses the relation; nothing is cast.", playing: "A six-row press casts with the pressure engine, touch order and the columns as frets; chain casts to stop the last.", teaching: "A six-row press plays every route of the cloud in turn, 2,000 ms a step, each followed by a step of silence." }[k];
      ctx.say(N.programme[k] + ". " + hint.textContent); ctx.setState({ p: k });
      if (lab && lab.onChange) lab.onChange("programme", k);
    }
    function startUp(keepProg) {
      var k = keepProg ? programme : programme, wasRunning = R.running; R.stop(); if (A.ctx) A.silence();
      R.reset(k, { mapping: variants.D4 === "A" ? "A" : "B" }); R.input.pads = []; R.input.phi = 0; R.input.p = 0.5; dl.setPhi(0); pc.set(0.5);
      logMsgs = []; logSnd = []; castInfo = {};
      if (k === "exploring") R.set.setProgramme("exploring");
      applyVariants(); Object.keys(pbs).forEach(function (x) { pbs[x].setAttribute("aria-pressed", String(x === k)); });
      if (!lab || wasRunning) R.start(); drawAll(R.set.T);   /* on the play page a reset keeps the set running or stopped */
    }
    // log events
    R.on(function (events) {
      events.forEach(function (e) {
        if (e.kind === "info" && e.what === "seed") castInfo = { sig: e.t, at: e.t, P: e.P, phi: R.set.handheld.phi };
        if (e.kind === "msg") logMsgs.push(e);
        if (e.kind === "midi" || (e.kind === "osc" && e.addr !== "/cube/mode")) logSnd.push(e); else if (e.kind === "osc") logSnd.push(e);
        if (e.kind === "msg" && e.type === "cast") { e._sig = castInfo.sig; e._prog = programme; e._from = e.start; e._P = castInfo.P; e._phi = castInfo.phi; }
      });
      if (logMsgs.length > 400) logMsgs = logMsgs.slice(-400); if (logSnd.length > 800) logSnd = logSnd.slice(-800);
      drawLog();
      if (lab && lab.onEvents) lab.onEvents(events);
    });
    S.wireSound(R);
    /* A replay link: programme, start, sector o, level q and signature t (the seed's three readings), and the variants. Two
       additions, only when needed: P, the cast's pressure in thousandths, when it is not 100q (the step length and the velocity
       follow P, not q: C.3, C.8); phi, the tilt reading, under a variant whose notes or sector follow the reading itself (D9). */
    function linkFor(e, vars) {
      vars = vars || variants;
      var q = "p=" + e._prog + "&from=" + e.start + "&o=" + e.sector + "&q=" + e.level + "&t=" + e._sig, v = Object.keys(vars).filter(function (k) { return vars[k]; }).map(function (k) { return k + "-" + vars[k]; }).join(".");
      if (typeof e._P === "number" && e._P !== 100 * e.level) q += "&P=" + e._P;
      if ((vars.D9c === "continuous" || vars.D9o) && typeof e._phi === "number") q += "&phi=" + (Math.round(e._phi * 10) / 10);
      return new URL(base, location.href).href.split("#")[0] + "#play?" + q + (v ? "&var=" + v : "");
    }
    function drawLog() {
      tm.setAttribute("aria-pressed", String(tab === "msgs")); ts.setAttribute("aria-pressed", String(tab === "snd")); tm.setAttribute("aria-selected", String(tab === "msgs")); ts.setAttribute("aria-selected", String(tab === "snd"));
      var rows = tab === "msgs" ? logMsgs : logSnd.filter(function (e) { return showCC || !(e.cc === 74 || e.addr === "/cube/timbre"); }), html = "";
      rows.slice(-120).forEach(function (e, i) {
        if (tab === "msgs") html += "<li><span class='lg-t'>" + S.commas(e.t) + " ms</span> <b>" + e.type + "</b> " + msgFields(e) + " " + clauseLink(e.src, essayUrl, ctx.full) + (e.type === "cast" && e._sig !== undefined ? " <button type='button' class='fx-chip lg-copyb' data-i='" + logMsgs.indexOf(e) + "'>Copy link</button>" : "") + "</li>";
        else html += "<li><span class='lg-t'>" + S.commas(e.t) + " ms</span> " + U.esc(soundText(e)) + " " + clauseLink(e.src, essayUrl, ctx.full) + "</li>";
      });
      if (lab) {
        var h2 = "";
        logSnd.filter(function (e) { return showCC || !(e.cc === 74 || e.addr === "/cube/timbre"); }).slice(-120).forEach(function (e) { h2 += "<li><span class='lg-t'>" + S.commas(e.t) + " ms</span> " + U.esc(soundText(e)) + " " + clauseLink(e.src, essayUrl, true) + "</li>"; });
        S.setHtml(list2, h2 || "<li class='fx-cap'>Nothing yet.</li>"); list2.scrollTop = list2.scrollHeight;
      }
      S.setHtml(list, html || "<li class='fx-cap'>Nothing yet.</li>");
      Array.prototype.forEach.call(list.querySelectorAll(".lg-copyb"), function (b) {
        if (b._on) return; b._on = true;
        b.addEventListener("click", function () {
          var e = logMsgs[+b.getAttribute("data-i")]; if (!e) return; var url = linkFor(e); copyOut.hidden = false; copyOut.value = url; copyOut.focus(); copyOut.select();
          try { navigator.clipboard.writeText(url).then(function () { ctx.say("Link copied."); }, function () { ctx.say("Link shown below; copy it."); }); } catch (x) { ctx.say("Link shown below; copy it."); }
        });
      });
      list.scrollTop = list.scrollHeight;
    }
    function drawAll(T) {
      fc.update(T); dl.update(); if (R.set.handheld.options.orientation) drawOrient(); lat.paintView(R.set.display.view(T));
      var H_ = R.set.handheld, c = H_.cur, kwf = C.kw(H_.face);
      S.setHtml(status, N.programme[H_.programme] + ". " + (c ? "Cast " + c.no + ": " + U.short(c.start).replace(/<[^>]+>/g, "") + " → " + U.short(c.dest).replace(/<[^>]+>/g, "") + (c.teaching ? "; route " + (c.routeIndex + 1) + " of " + c.routes.length : "") + "." : "Face: hexagram " + kwf + ".") + (H_.programme === "exploring" ? " A " + (H_.A === null ? "empty" : C.kw(H_.A)) + ", B " + (H_.B === null ? "empty" : C.kw(H_.B)) + "." : ""));
    }
    R.onTick(function (T) { drawAll(T); });

    // replay of a cast from a link, exactly (the temporal signature is reproduced by a press found by search)
    function replay(q) {
      var from = +q.from, o = +q.o, qq = +q.q, t = +q.t, prog = ["casting", "playing", "teaching"].indexOf(q.p) >= 0 ? q.p : "casting";
      if (!(from >= 1 && from <= 64 && o >= 0 && o <= 6 && qq >= 0 && qq <= 10 && t >= 0 && t <= 65535)) { ctx.say("The link does not hold a valid cast."); return; }
      if (q.var) q.var.split(".").forEach(function (x) { var i = x.indexOf("-"), id = x.slice(0, i), v = x.slice(i + 1); if (vsel[id] && Array.prototype.some.call(vsel[id].options, function (op) { return op.value === v; })) { variants[id] = v; vsel[id].value = v; } });
      var cp = craftPress(t); if (!cp) { ctx.say("No press reproduces that signature."); return; }
      programme = prog; R.stop(); if (A.ctx) A.silence(); R.reset(prog, { mapping: variants.D4 === "A" ? "A" : "B" });
      logMsgs = []; logSnd = []; applyVariants();
      var PP = +q.P, pq = q.P !== undefined && PP >= 0 && PP <= 1000 && Math.floor(PP) === PP && C.level(PP) === qq ? PP / 1000 : qq / 10;
      var phi = phiFor(o, q.phi), acc = null, opt = R.set.handheld.options;
      if (opt.orientation && sectorFirst(phi) !== o) Object.keys(GV).some(function (k) { var v = GV[k]; if ((opt.orientation === "six" ? C.orientationSix : C.orientationEight)(v[0], v[1], v[2]).sector === o) { acc = v.slice(); return true; } return false; });
      dl.setPhi(phi); R.input.phi = phi; R.input.accel = acc; pc.set(pq); R.input.p = pq;
      R.fast(30); S.setFaceFast(R, C.val(from));
      var T0 = R.set.T; cp.pads.forEach(function (p, i) { R.script.push({ pad: p, from: T0 + cp.times[i], to: T0 + cp.w + 50 }); });
      R.fastUntil(function (s) { var pd = s.handheld.pending; return pd && s.T === pd.windowEnd; }, 20000);
      Object.keys(pbs).forEach(function (x) { pbs[x].setAttribute("aria-pressed", String(x === prog)); });
      R.start(); drawAll(R.set.T); drawLog(); drawDiff(); ctx.say("Replaying the cast: " + prog + " from hexagram " + from + ", sector " + o + ", level " + qq + ", signature " + t + ".");
    }
    /* A tilt reading whose first sector is o: the link's own reading when it gives o, else the sector's centre, else the nearest
       reading that gives o (under the orientation variants of D9 the sector follows the direction of gravity, not the centre). */
    function sectorFirst(x) {
      var opt = R.set.handheld.options;
      if (opt.orientation) { var r = x * Math.PI / 180; return (opt.orientation === "six" ? C.orientationSix : C.orientationEight)(0, Math.sin(r), Math.cos(r)).sector; }
      return C.sector(x, null, opt.hysteresis);
    }
    function phiFor(o, given) {
      var first = sectorFirst;
      var g = +given; if (given !== undefined && given !== "" && g >= -90 && g <= 90 && first(g) === o) return g;
      var c = (C.boundary(o) + C.boundary(o + 1)) / 2; if (first(c) === o) return c;
      for (var dd = 0.5; dd <= 180; dd += 0.5) { if (c - dd >= -90 && first(c - dd) === o) return c - dd; if (c + dd <= 90 && first(c + dd) === o) return c + dd; }
      return c;
    }
    body.__open = function (id) { vb.setAttribute("open", ""); if (vsel[id]) { vsel[id].focus(); } };
    body.__run = R; body.__replay = replay; body.__variants = function (v) { Object.keys(v).forEach(function (k) { variants[k] = v[k]; if (vsel[k]) vsel[k].value = v[k]; }); applyVariants(); startUp(true); };
    /* The workstation's handle on the set (the play page): it records, plays back and exports takes through this, never by
       reaching into the rules. rearm() starts the set afresh from a face, a tilt and a pressure, so that a take begins from a
       state that its playback can reproduce exactly. */
    body.__api = {
      R: R, lat: lat, lbar: lbar, face: fc, dial: dl, pressure: pc, defs: defs, resetButton: resetB, linkFor: linkFor, replay: replay,
      programme: function () { return programme; }, setProgramme: setProgramme,
      variants: function () { var o = {}; Object.keys(variants).forEach(function (k) { if (variants[k]) o[k] = variants[k]; }); return o; },
      playerOrder: function () { return playerOrder.slice(); },
      setVariants: function (v, order, keepSet) {
        Object.keys(vsel).forEach(function (k) { variants[k] = v && v[k] ? v[k] : ""; vsel[k].value = variants[k]; });
        playerOrder = (order || []).slice(); applyVariants(); if (!keepSet) startUp(true);
      },
      busy: function (b) { busy = !!b; Object.keys(vsel).forEach(function (k) { vsel[k].disabled = busy; }); resetB.disabled = busy; rgo.disabled = busy; },
      rearm: function (o) {
        o = o || {}; R.stop(); if (A.ctx) A.silence();
        if (o.programme) programme = o.programme;
        R.reset(programme, { mapping: variants.D4 === "A" ? "A" : "B" }); R.feed = null; R.tap = null;
        R.input.pads = []; R.input.accel = o.accel || null; R.input.phi = typeof o.phi === "number" ? o.phi : 0; R.input.p = typeof o.p === "number" ? o.p : 0.5; R.input.P = null;
        logMsgs = []; logSnd = []; castInfo = {};
        applyVariants(); R.fast(30); S.setFaceFast(R, C.val(o.face || 2)); R.fast(30);
        var i0 = R.set.trace.length;                    /* the first event of what follows (a take keeps from here) */
        if (programme === "exploring") R.set.setProgramme("exploring");
        dl.setPhi(R.input.phi); if (o.accel) R.input.accel = o.accel; pc.set(R.input.p);
        Object.keys(pbs).forEach(function (x) { pbs[x].setAttribute("aria-pressed", String(x === programme)); });
        if (o.run !== false) R.start(); drawAll(R.set.T); drawLog();
        return i0;
      },
      drawAll: function () { drawAll(R.set.T); }, clearLog: function () { logMsgs = []; logSnd = []; drawLog(); },
      log: function () { return { msgs: logMsgs.slice(), snd: logSnd.slice() }; }
    };
    // open the switchboard for one decision from the register
    if (prm.open) { body.__open(prm.open); }
    S.lifecycle(body, function () { if (!lab) R.start(); }   /* the play page opens at rest: its own Play starts the set */, function () { R.stop(); });
    drawLog(); applyVariants(); setProgramme("casting"); drawAll(R.set.T);
    if (prm.p && prm.from && prm.t) { setTimeout(function () { replay(prm); }, 0); }
    else if (prm.var) { var vv = {}; prm.var.split(".").forEach(function (x) { var i = x.indexOf("-"); vv[x.slice(0, i)] = x.slice(i + 1); }); body.__variants(vv); }
  };

  /* ================================================================ I23. The handheld cube as a pipeline (7.3, Figure 19) */
  FIG.pipeline = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var R = RUN.create({ programme: "casting", phi: 0, p: 0.5 }), pr = S.presets(), cur = null, info = null, cast = null, stage = 0, lit = {}, live = true, notes = [], rowsSeen = 0;
    var NUMS = ctx.N, eqv = S.eq;
    var pbtn = h("div", { "class": "fx-presets", role: "group", "aria-label": "Presets" }), ctl = h("div", { "class": "fx-controls" }), box = h("div", { "class": "pipe" });
    /* A preset is prepared, not played: Play runs it live (with sound), Next stage steps through it silently. */
    [["cast", "Section 5.3: from 13, o = 3, q = 5, t = 62,719"], ["worked", "The worked timeline of Table 8"]].forEach(function (x) { var b = H.button(x[1], function () { live = false; launch(x[0]); tp.say("Ready: press Play, or Next stage."); }); b.setAttribute("data-preset", x[0]); pbtn.appendChild(b); });
    var nextB = H.button("Next stage", function () { if (!cur) { live = false; launch("cast"); } live = false; R.stop(); if (A.ctx) A.silence(); tp.set(false); stage = Math.min(6, stage + 1); draw(); });
    var endT = 0;
    var tp = A.transport(body, { label: "Run the pipeline live", title: "Run live: play the transition as it happens", onPlay: function () { live = true; stage = 6; launch(cur || "cast"); },
      onStop: function () { R.stop(); if (A.ctx) A.silence(); } });
    tp.add(nextB);
    body.appendChild(pbtn); body.appendChild(box);
    body.appendChild(h("p", { "class": "fx-cap" }, "The core, at the centre of Figure 19, knows nothing of which inputs and outputs are attached. Vibration is shown as an output with no pattern: decision D13 is open. " + S.SOUND_NOTE));
    U.guide(body, "<p>Figure 19 made live. Choose a preset; the cube's press is made for you and each stage of the pipeline lights, with the value it produced, as that event passes. <b>Next stage</b> steps through the six stages one at a time after the press; <b>Play</b>, at the top, runs it live: the transition as it happens. A green tick says the stage's value equals the essay's.</p>");
    function launch(id) {
      cur = id; R.stop(); if (A.ctx) A.silence();
      var P = id === "cast" ? pr.filter(function (x) { return x.id === "single"; })[0] : pr.filter(function (x) { return x.id === "worked"; })[0];
      R.reset("casting"); info = null; cast = null; lit = {}; notes = []; stage = live ? 6 : 0;
      R.input.phi = P.phi; R.input.p = P.p; R.fast(30); S.setFaceFast(R, C.val(P.from)); R.press(P.pads, P.spacing, 50);
      R.fastUntil(function (s) { var pd = s.handheld.pending; return pd && s.T === pd.windowEnd; }, 20000);
      if (live) R.start();
      else { var n0 = R.set.trace.length; R.mute = true; R.fast(80); R.seen = n0; R.refresh(); R.mute = false; tp.set(false); }   /* the scans that read the press, without sound */
      draw(); ctx.say("Preset: " + (id === "cast" ? "the casting example of section 5.3" : "the worked timeline of Table 8") + ".");
    }
    function flash(k) { lit[k] = true; setTimeout(function () { delete lit[k]; draw(); }, 900); }
    R.on(function (events) {
      events.forEach(function (e) {
        if (e.kind === "info" && e.what === "seed") { info = e; flash("read"); flash("press"); flash("seed"); flash("engine"); }
        if (e.kind === "msg" && e.type === "cast") { cast = e; flash("transition"); flash("out"); }
        if (e.kind === "osc" && e.addr === "/cube/note" && e.args[3] === 1) { notes.push(e.args[1]); flash("out"); }
        if (e.kind === "row") rowsSeen++;
        if (e.kind === "info" && e.what === "end") { clearTimeout(endT); endT = setTimeout(function () { if (!R.set.handheld.cur && !R.set.handheld.pending) { R.stop(); tp.set(false); } }, 400); }
      });
      draw();
    });
    S.wireSound(R);
    function stageDefs() {
      var i = info, c = cast || (R.set.trace.filter(function (e) { return e.kind === "msg" && e.type === "cast"; })[0]);
      var d = [];
      d.push({ k: "read", name: "Touch, pressure and tilt, read and quantised", val: i ? "pads " + S.padList(i.pads) + "; p = " + (i.P / 1000).toFixed(3) + ", q = " + i.q + "; sector o = " + i.o : "waiting for a press", ok: i && cur === "cast" ? eqv([i.o, i.q], [NUMS.e2e_casting_from_13[0][0], NUMS.e2e_casting_from_13[0][1]]) : null });
      d.push({ k: "press", name: "Setting touches toggle; a six-row press casts", val: i ? "cast press: w = " + i.w + " ms" : "", ok: i && cur === "cast" ? i.w === 180 : null });
      d.push({ k: "seed", name: "The three readings seed the engine", val: i ? "t = " + S.commas(i.t) + "; seed = " + S.commas(i.seed) : "", ok: i && cur === "cast" ? (i.t === NUMS.e2e_signature_diagonal && i.seed === NUMS.e2e_casting_from_13[0][2]) : null });
      d.push({ k: "engine", name: "The chance engine chooses the changing lines", val: i ? "changing lines " + (i.lines.length ? i.lines.join(", ") : "none") + (c ? "; destination " + c.dest : "") : "", ok: i && cur === "cast" ? (eqv(i.lines, NUMS.e2e_casting_from_13[0][3]) && c && c.dest === NUMS.e2e_casting_from_13[0][4]) : null });
      d.push({ k: "transition", name: "The transition engine orders the changes", val: c ? "order " + (c.order.length ? c.order.join(", ") : "none (a still cast)") + "; " + c.stepMs + " ms a step" : "", ok: c && cur === "worked" ? (c.stepMs === NUMS.e2e_timeline.step_ms) : (c && cur === "cast" ? c.stepMs === 833 : null) });
      var rows = R.set.trace.filter(function (e) { return e.kind === "row"; }).length;
      d.push({ k: "out", name: "Lights, sound, vibration and the shared state", val: c ? "lights: " + rows + " row changes; sound: " + (notes.map(C.noteName).join(", ") || "none yet") + "; vibration: an output with no pattern (D13 is open); state: cast " + c.cast + " announced" : "", ok: cur === "worked" && notes.length === 3 ? eqv(notes, NUMS.e2e_timeline.note_ons.map(function (x) { return x[1]; })) : null });
      return d;
    }
    function draw() {
      var d = stageDefs(), html = "<ol class='pipe-list'>";
      d.forEach(function (s, idx) {
        var shown = idx < stage || live || stage === 0 && false;
        html += "<li class='pipe-stage" + (lit[s.k] ? " is-lit" : "") + "'><span class='pipe-n'>" + (idx + 1) + "</span><div><b>" + s.name + "</b><br><span class='pipe-v'>" + (shown || live ? U.esc(s.val) : "") + "</span>" + (shown && s.ok === true ? " <span class='ok' title=\"Equals the essay's value\">✓</span>" : (shown && s.ok === false ? " <span class='bad'>✗</span>" : "")) + "</div></li>";
      });
      S.setHtml(box, html + "</ol>");
    }
    draw();
    S.lifecycle(body, function () { }, function () { R.stop(); tp.set(false); });
    body.__run = R; body.__launch = launch; body.__stage = function () { return stageDefs(); }; body.__mode = function (b) { live = b; };
  };

  /* ================================================================ I22. The decision register (Appendix F) */
  FIG.register = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var rows = Array.prototype.slice.call(document.querySelectorAll("#appF tr[id^='dec-D']")), base = ctx.playUrl || "structure-and-becoming-interact.html";
    var TRY = { 4: 1, 5: 1, 6: 1, 8: 1, 9: 1, 11: 1 }, TEXT = { 1: 1, 2: 1, 10: 1, 12: 1, 14: 1 }, grid = h("div", { "class": "reg-grid" });
    rows.forEach(function (tr) {
      var c = tr.children, n = parseInt(tr.id.replace("dec-D", ""), 10), open = c[2].textContent.trim() === "Open";
      var card = h("article", { "class": "reg-card" + (open ? " is-open" : "") });
      card.innerHTML = "<h4><span class='reg-n'>D" + n + "</span> " + c[1].innerHTML + "</h4><p class='reg-k'>Reference design</p><p>" + c[2].innerHTML + "</p><p class='reg-k'>Variants disclosed</p><p>" + c[3].innerHTML + "</p><p class='reg-k'>Where</p><p>" + c[4].innerHTML + "</p>";
      var foot = h("p", { "class": "reg-foot" });
      if (open && n === 13) foot.textContent = "Open. The three vibration patterns in the Sound settings are an illustration of its variants; the essay chooses none.";
      else if (open) foot.textContent = "Open: no interactive.";
      else if (TRY[n]) foot.innerHTML = "<a class='btn' href='" + base + "#play?open=D" + n + "'>Try the variants</a>";
      else if (n === 3) foot.innerHTML = "<a class='btn' href='" + base + "#play?open=D3'>Try the variants</a> One of them plays: the positional rule on the " + N.handheldCube + " with the trigram rule on the " + N.displayCube + ". The others are not behaviours the set can play (section 3.5).";
      else if (TEXT[n]) foot.textContent = "Shown as text only: not a behaviour of the face.";
      card.appendChild(foot); grid.appendChild(card);
    });
    body.appendChild(grid);
    body.appendChild(h("p", { "class": "fx-cap" }, "Sixteen decisions: " + (rows.filter(function (tr) { return tr.children[2].textContent.trim() === "Open"; }).length) + " still open (D13, D15, D16). The register is Appendix F, read from the page above."));
    U.guide(body, "<p>The register as cards. A decided row shows the reference design's choice and the variants the essay discloses; <b>Try the variants</b> opens the set with that decision's switch ready. Open rows are marked open and have no interactive.</p>");
  };
})(this);
