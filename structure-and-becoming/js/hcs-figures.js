/* Structure and Becoming, guided edition: the interactive figures (BRIEF.md section 3).
   Each is a function (body, ctx) registered in HCS_FIGURES under the name the page's Explore control carries.
   Step 2 holds I3, I4, I5, I7 and I8. Every figure computes with hcs-core.js and adds no claim: what it shows is the
   essay's own tables and rules, and anything beyond them is labelled an illustration in the figure's note. */
(function (root) {
  "use strict";
  var FIG = root.HCS_FIGURES = root.HCS_FIGURES || {}, U = root.HCS_UI, C, N, SEL;
  function boot() { U.init(); C = root.HCS; N = root.HCS_NAMES; SEL = U.SEL; }
  var h = function () { return U.h.apply(null, arguments); };
  /* A figure that is closed neither writes the URL nor speaks when the shared selection changes. */
  function wrap(body, ctx) {
    var vis = function () { var pn = body.closest(".explore-panel"); return !pn || !pn.hidden; };
    return { C: ctx.C, N: ctx.N, essay: ctx.essay, fixtures: ctx.fixtures, NAMES: ctx.NAMES, store: ctx.store, playUrl: ctx.playUrl, essayUrl: ctx.essayUrl, full: ctx.full, reduce: ctx.reduce, params: ctx.params,
      say: function (m) { if (vis()) ctx.say(m); }, setState: function (o) { if (vis()) ctx.setState(o); } };
  }

  function times(n) { return n === 0 ? "no times" : n === 1 ? "once" : n === 2 ? "twice" : n + " times"; }
  function csv(list) { return list.join(", "); }
  function joinAnd(list) { return list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]; }
  function lineWord(list) { return list.length ? (list.length === 1 ? "line " : "lines ") + joinAnd(list) : "no line"; }
  /* Read the shared selection from the URL fragment, once, when a figure is built (BRIEF.md section 0.8). */
  function readParams(ctx, keys) {
    boot();
    var p = ctx.params();
    keys.forEach(function (k) { var n = parseInt(p[k], 10); if (n >= 1 && n <= 64) SEL.set(k, C.val(n), true); });
    return p;
  }
  function rowHtml(items) { var d = h("div", { "class": "fx-row" }); items.forEach(function (i) { d.appendChild(i); }); return d; }
  function button(text, fn, cls) { var b = h("button", { type: "button", "class": "fx-btn" + (cls ? " " + cls : "") }, text); b.addEventListener("click", fn); return b; }
  function stopOnClose(body, fn) { var w = body.closest(".explore"); if (w) w._stop = fn; }

  /* ================================================================ I3. Six bits and the trigram cube (3.1, Figure 4) */
  FIG.trigram = function (body, ctx) {
    boot(); ctx = wrap(body, ctx); readParams(ctx, ["a"]);
    var yaw = 38, pitch = 24, mode = "lower", timer = null;
    var top = h("div", { "class": "fx-cols" }), left = h("div", { "class": "fx-col" }), right = h("div", { "class": "fx-col" });
    var stage = h("div", { "class": "fx-glyph" }), facts = h("div", { "class": "fx-facts" });
    left.appendChild(stage); left.appendChild(facts);
    var cube = U.s("svg", { "class": "tc", viewBox: "0 0 360 320", role: "group", "aria-label": "The eight trigrams at the corners of a cube. Each corner is a button." });
    right.appendChild(cube);
    var ctl = h("div", { "class": "fx-controls" });
    var seg = h("div", { "class": "hp-seg", role: "group", "aria-label": "Which half a click on a corner sets" });
    var bLo = button("Corner sets the lower trigram", function () { mode = "lower"; draw(); }), bUp = button("Corner sets the upper trigram", function () { mode = "upper"; draw(); });
    seg.appendChild(bLo); seg.appendChild(bUp);
    var rng = h("input", { type: "range", min: 0, max: 359, value: yaw, "aria-label": "Turn the cube" }), rl = h("label", { "class": "fx-range" }, "Turn the cube ");
    rl.appendChild(rng);
    ctl.appendChild(seg); ctl.appendChild(rl);
    var spin = null;
    if (!ctx.reduce.matches) {
      spin = button("Rotate", function () {
        if (timer) { stopSpin(); return; }
        spin.setAttribute("aria-pressed", "true"); spin.textContent = "Stop rotating";
        timer = setInterval(function () { yaw = (yaw + 1) % 360; rng.value = yaw; drawCube(); }, 33);
      });
      spin.setAttribute("aria-pressed", "false"); ctl.appendChild(spin);
    }
    function stopSpin() { if (timer) clearInterval(timer); timer = null; if (spin) { spin.setAttribute("aria-pressed", "false"); spin.textContent = "Rotate"; } }
    stopOnClose(body, stopSpin);
    rng.addEventListener("input", function () { yaw = +rng.value; drawCube(); });
    var pick = h("div", { "class": "fx-pick" });
    U.picker(pick, { keys: [{ key: "a", label: "A" }], ctx: ctx });
    body.appendChild(top); top.appendChild(left); top.appendChild(right); body.appendChild(ctl); body.appendChild(pick);
    U.guide(body, "<p>Turn lines over by clicking them, or press 1 to 6 while the lines are focused. Click a corner of the cube to set the lower or upper trigram. Or type a King Wen number, or use the grid.</p><p>Things to try: turn line 1 over and watch the corner move along an edge; set both trigrams to the same corner (hexagrams 1, 2, 29, 30, 51, 52, 57 and 58 are doubled trigrams); find the corner opposite the lower trigram, which is the complement of its three lines.</p>");

    function trig(t) { return N.trigram[t]; }
    function proj(t) {
      var x = (t & 1) * 2 - 1, y = ((t >> 1) & 1) * 2 - 1, z = ((t >> 2) & 1) * 2 - 1, a = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
      var x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a);
      var y2 = y * Math.cos(p) - z1 * Math.sin(p), z2 = y * Math.sin(p) + z1 * Math.cos(p);
      return { x: 180 + x1 * 80, y: 150 - y2 * 80, d: z2 };
    }
    function drawCube() {
      var v = SEL.get("a"), lo = C.lower(v), up = C.upper(v), P = [];
      for (var t = 0; t < 8; t++) P[t] = proj(t);
      cube.innerHTML = "";
      for (var a = 0; a < 8; a++) for (var i = 1; i <= 3; i++) {
        var b = a ^ (1 << (i - 1)); if (b < a) continue;
        U.s("line", { "class": "tc-edge", x1: P[a].x, y1: P[a].y, x2: P[b].x, y2: P[b].y }, cube);
        var m = U.s("text", { "class": "tc-ax", x: (P[a].x + P[b].x) / 2, y: (P[a].y + P[b].y) / 2 - 3, "text-anchor": "middle" }, cube); m.textContent = i;
      }
      var order = [0, 1, 2, 3, 4, 5, 6, 7].sort(function (x, y) { return P[x].d - P[y].d; });
      order.forEach(function (t) {
        var tag = (t === lo ? "lower" : "") + (t === lo && t === up ? " and " : "") + (t === up ? "upper" : "");
        var g = U.s("g", { "class": "tc-node" + (t === lo ? " is-lo" : "") + (t === up ? " is-up" : ""), transform: "translate(" + P[t].x + " " + P[t].y + ")", tabindex: "0", role: "button",
          "aria-label": trig(t) + ", value " + t + (tag ? ", the " + tag + " trigram" : "") + ". Sets the " + mode + " trigram." }, cube);
        U.s("circle", { r: 17 }, g);
        var tg = U.trigramGlyph(t, 0.9); tg.setAttribute("x", -10.8); tg.setAttribute("y", -7.2); tg.setAttribute("width", 21.6); tg.setAttribute("height", 14.4); g.appendChild(tg);
        var lab = U.s("text", { "class": "tc-name", y: 30, "text-anchor": "middle" }, g); lab.textContent = trig(t) + (tag ? " (" + (t === lo && t === up ? "L, U" : t === lo ? "L" : "U") + ")" : "");
        function set() { SEL.active = "a"; SEL.set("a", mode === "lower" ? C.hexOf(t, up) : C.hexOf(lo, t)); }
        g.addEventListener("click", set);
        g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(); } });
      });
    }
    function draw() {
      var v = SEL.get("a"), lo = C.lower(v), up = C.upper(v);
      stage.innerHTML = "";
      stage.appendChild(U.glyph(v, { w: 110, lh: 12, gap: 8, numbers: true, brackets: true, colour: "trigram",
        toggle: function (i) { SEL.set("a", C.flip(v, i)); ctx.say("Line " + i + " turned over. " + U.words(SEL.get("a"))); } }));
      facts.innerHTML = "<p class='fx-big'>" + U.label(v) + "</p>" +
        "<p>Lines 1 to 6, bottom first: <b class='mono'>" + C.lineString(v) + "</b> (yang is 1, yin is 0).</p>" +
        "<p>Lower trigram (lines 1 to 3): " + trig(lo) + ", value " + lo + ". Upper trigram (lines 4 to 6): " + trig(up) + ", value " + up + ".</p>" +
        "<p>Value: " + lo + " + 8 × " + up + " = <b>" + v + "</b>, of the 0 to 63 that six bits can hold.</p>";
      bLo.setAttribute("aria-pressed", String(mode === "lower")); bUp.setAttribute("aria-pressed", String(mode === "upper"));
      drawCube();
      ctx.setState({ a: C.kw(v) });
    }
    SEL.on(function (k) { if (k === "a" || !k) draw(); });
    draw();
  };

  /* ================================================================ I4. Distance, routes and clouds (3.2, Figure 5) */
  FIG.routes = function (body, ctx) {
    boot(); ctx = wrap(body, ctx); var p = readParams(ctx, ["a", "b"]);
    var ri = Math.max(0, parseInt(p.r, 10) || 0), all = p.all === "1";
    var picks = h("div", { "class": "fx-pick" }), ctl = h("div", { "class": "fx-controls" }), main = h("div", { "class": "fx-cols fx-cols-wide" });
    var gcol = h("div", { "class": "fx-col" }), tcol = h("div", { "class": "fx-col" });
    var graph = U.q6(gcol, { onPick: function (v) { var k = SEL.active; SEL.set(k, v, true); if (k === "a") SEL.active = "b"; SEL.emit(k); } });
    var facts = h("div", { "class": "fx-facts" }), list = h("div", { "class": "fx-list", tabindex: "0", role: "group", "aria-label": "The routes" });
    tcol.appendChild(facts); tcol.appendChild(list);
    var presets = h("div", { "class": "fx-presets", role: "group", "aria-label": "The essay's four changes from hexagram 1" });
    [[44, "1 → 44"], [11, "1 → 11"], [12, "1 → 12"], [2, "1 → 2"]].forEach(function (pr) {
      presets.appendChild(button(pr[1], function () { SEL.set("a", C.val(1), true); SEL.set("b", C.val(pr[0])); ri = 0; }));
    });
    var next = button("Next route", function () { var n = C.factorial(C.hamming(SEL.get("a"), SEL.get("b"))); ri = (ri + 1) % n; draw(true); });
    var allBtn = button("Show all routes", function () { all = !all; draw(); }); allBtn.setAttribute("aria-pressed", String(all));
    ctl.appendChild(next); ctl.appendChild(allBtn);
    U.picker(picks, { keys: [{ key: "a", label: "A" }, { key: "b", label: "B" }], ctx: ctx });
    body.appendChild(presets); body.appendChild(picks); body.appendChild(main); main.appendChild(gcol); main.appendChild(tcol); body.appendChild(ctl);
    U.guide(body, "<p>Choose A and B with the numbers, the grid or by clicking a node of the graph. The lines between them are the single-line changes; solid edges change lines 1 to 3 inside a ring, dashed edges change lines 4 to 6 between rings.</p><p>Buttons set the essay's four changes from hexagram 1. <b>Next route</b> steps through the <i>k</i>! shortest routes; <b>Show all routes</b> draws every one at once, each edge as strong as the number of routes that use it. Things to try: 1 → 11, then 1 → 12, and compare the two clouds; then 1 → 2, where the cloud is the whole space.</p>");

    function cloudOrder(a, b) {
      var D = C.differing(a, b), out = [];
      for (var m = 0; m < (1 << D.length); m++) { var v = a; for (var j = 0; j < D.length; j++) if ((m >> j) & 1) v = C.flip(v, D[j]); out.push({ v: v, pc: C.popcount(m), m: m }); }
      /* The essay lists a cloud by distance from A: single changes by line, the rest by King Wen number (1 to 11: 1, 9, 14, 43, 5, 26, 34, 11). */
      out.sort(function (x, y) { return x.pc - y.pc || (x.pc <= 1 ? x.m - y.m : C.kw(x.v) - C.kw(y.v)); });
      return out.map(function (x) { return x.v; });
    }
    function draw(announce) {
      var a = SEL.get("a"), b = SEL.get("b"), k = C.hamming(a, b), rts = C.routes(a, b), cl = cloudOrder(a, b);
      if (ri >= rts.length) ri = 0;
      var r = rts[ri], kws = function (list) { return list.map(C.kw); };
      graph.update({ a: a, b: b, cloud: cl, route: r.route, density: all ? U.routeDensity(a, b) : null });
      allBtn.setAttribute("aria-pressed", String(all)); next.disabled = rts.length < 2;
      facts.innerHTML = "<p class='fx-big'>" + U.short(a) + " → " + U.short(b) + "</p>" +
        "<p>Distance <i>k</i> = <b>" + k + "</b>" + (k ? " (" + lineWord(C.differing(a, b)) + " differ)" : " (the same hexagram)") + ". Routes: <i>k</i>! = <b>" + C.factorial(k) + "</b>. Cloud: 2<sup><i>k</i></sup> = <b>" + (1 << k) + "</b> hexagrams.</p>" +
        "<p>Cloud: " + csv(kws(cl)) + ".</p>" +
        "<p class='fx-route'>Route " + (ri + 1) + " of " + rts.length + (r.order.length ? " (lines changed in order " + csv(r.order) + ")" : "") + ": <b>" + kws(r.route).join(" → ") + "</b></p>";
      list.innerHTML = "";
      var ol = h("ol", { "class": "fx-routes" });
      rts.forEach(function (rt, i) {
        var li = h("li"), bt = h("button", { type: "button", "class": "fx-chip" + (i === ri ? " is-on" : ""), "aria-pressed": String(i === ri) }, (rt.order.length ? csv(rt.order) + ": " : "") + kws(rt.route).join(" → "));
        bt.addEventListener("click", function () { ri = i; draw(true); }); li.appendChild(bt); ol.appendChild(li);
      });
      list.appendChild(ol);
      var on = ol.querySelector(".is-on"); if (on && rts.length > 6 && list.scrollHeight > list.clientHeight) list.scrollTop = Math.max(0, on.offsetTop - 40);
      if (announce) ctx.say("Route " + (ri + 1) + " of " + rts.length + ": " + kws(r.route).join(", then ") + ".");
      ctx.setState({ a: C.kw(a), b: C.kw(b), r: ri || "", all: all ? 1 : "" });
    }
    SEL.on(function () { ri = 0; draw(); ctx.say(U.short(SEL.get("a")).replace(/<[^>]+>/g, "") + " to " + U.short(SEL.get("b")).replace(/<[^>]+>/g, "") + ": " + C.factorial(C.hamming(SEL.get("a"), SEL.get("b"))) + " routes, a cloud of " + (1 << C.hamming(SEL.get("a"), SEL.get("b"))) + "."); });
    draw();
  };

  /* ================================================================ I5. Three operations and the nuclear hexagram (3.3, Figures 6 and 7) */
  FIG.operations = function (body, ctx) {
    boot(); ctx = wrap(body, ctx); var p = readParams(ctx, ["a"]);
    var pair = 0, SELF = [], COIN = [], k;
    for (k = 1; k <= 64; k++) { var v0 = C.val(k); if (C.inversion(v0) === v0) SELF.push(k); if (C.inversion(v0) === C.complement(v0)) COIN.push(k); }
    var picks = h("div", { "class": "fx-pick" }), cards = h("div", { "class": "fx-cards" }), facts = h("div", { "class": "fx-facts" }), chain = h("div", { "class": "fx-chain" }),
      walk = h("div", { "class": "fx-controls" }), filt = h("div", { "class": "fx-filters" }), chips = h("div", { "class": "fx-chips" });
    U.picker(picks, { keys: [{ key: "a", label: "A" }], ctx: ctx });
    body.appendChild(picks); body.appendChild(cards); body.appendChild(facts); body.appendChild(chain); body.appendChild(walk); body.appendChild(filt); body.appendChild(chips);
    var pairInfo = h("p", { "class": "fx-pair", "aria-live": "off" });
    var prev = button("Previous pair", function () { pair = (pair + 31) % 32; goPair(); }), nxt = button("Next pair", function () { pair = (pair + 1) % 32; goPair(); });
    walk.appendChild(button("Walk the King Wen pairs", function () { goPair(); }, "fx-primary")); walk.appendChild(prev); walk.appendChild(nxt); walk.appendChild(pairInfo);
    var fSelf = button("The eight that read the same upside down", function () { showChips("self"); }), fCoin = button("Where inversion and complement coincide", function () { showChips("coin"); });
    filt.appendChild(fSelf); filt.appendChild(fCoin);
    U.guide(body, "<p>Pick a hexagram. The four cards show it, its inversion, its complement and its trigram exchange, with the lower trigram's lines in amber and the upper's in blue so that each can be followed, as in Figure 6. The King Wen partner is marked.</p><p>The nuclear chain below follows the nuclear hexagram until it repeats. <b>Walk the King Wen pairs</b> steps through the 32 pairs and says which operation makes each. The two filters list hexagrams to click. Things to try: hexagram 3; the pair 27 and 28; hexagram 63.</p>");

    function partner(kw) { return kw % 2 ? kw + 1 : kw - 1; }
    function opOf(v) {
      var q = C.val(partner(C.kw(v)));
      return C.inversion(v) === q ? "inversion" : (C.complement(v) === q ? "complement" : null);
    }
    function card(title, v, origin, extra) {
      var d = h("div", { "class": "fx-card" + (extra ? " is-partner" : "") });
      d.appendChild(h("div", { "class": "fx-card-t" }, title));
      d.appendChild(U.glyph(v, { w: 70, lh: 8, gap: 6, colour: "origin", origin: origin, numbers: false }));
      d.appendChild(h("div", { "class": "fx-card-c" }, U.label(v)));
      if (extra) d.appendChild(h("div", { "class": "fx-badge" }, extra));
      return d;
    }
    function draw() {
      var v = SEL.get("a"), kw = C.kw(v), pk = partner(kw), pv = C.val(pk), op = opOf(v);
      var inv = C.inversion(v), com = C.complement(v), exc = C.exchange(v);
      var org = function (i) { return i <= 3 ? "lo" : "up"; };
      cards.innerHTML = "";
      cards.appendChild(card("Hexagram", v, org));
      cards.appendChild(card(N.operation.inversion, inv, function (i) { return org(7 - i); }, inv === pv ? "King Wen partner" : ""));
      cards.appendChild(card(N.operation.complement, com, org, com === pv ? "King Wen partner" : ""));
      cards.appendChild(card(N.operation.exchange, exc, function (i) { return i <= 3 ? "up" : "lo"; }));
      facts.innerHTML = "<p>King Wen partner of " + kw + ": hexagram <b>" + pk + "</b>, " + (op === "inversion" ? "its inversion" : "its complement") +
        (inv === com ? " (here the inversion and the complement are the same hexagram)" : (inv === v ? " (the inversion would leave it unchanged)" : "")) + ".</p>";
      var ch = C.nuclearChain(v).map(C.kw), last = ch[ch.length - 1], lv = C.val(last), nx = C.kw(C.nuclear(lv));
      chain.innerHTML = "<p><b>" + N.operation.nuclear + ":</b> " + [kw].concat(ch).join(" → ") + ", " +
        (nx === last ? "which is its own nuclear hexagram." : "which alternates with " + nx + ".") +
        " The 64 hexagrams have <b>" + uniq(function (x) { return C.nuclear(x); }, 64) + "</b> nuclear hexagrams, and those have <b>" + uniq(function (x) { return C.nuclear(C.nuclear(x)); }, 64) + "</b>: 64 → 16 → 4.</p>";
      ctx.setState({ a: kw });
    }
    function uniq(fn, n) { var s = {}; for (var i = 0; i < n; i++) s[fn(i)] = 1; return Object.keys(s).length; }
    function goPair() {
      var a = pair * 2 + 1, v = C.val(a), kind = opOf(v);
      SEL.set("a", v);
      var t = "Pair " + (pair + 1) + " of 32: " + a + " and " + (a + 1) + ", the second is the " + kind + " of the first.";
      pairInfo.textContent = t; ctx.say(t);
    }
    function showChips(which) {
      chips.innerHTML = "";
      var list = which === "self" ? SELF : COIN;
      chips.appendChild(h("p", { "class": "fx-cap" }, which === "self"
        ? "Inversion leaves these hexagrams unchanged (" + list.length + "), so their King Wen partner is the complement:"
        : "Inversion and complement are the same hexagram for these (" + list.length + "), so each pair of King Wen partners is one such pair:"));
      list.forEach(function (n) { var b = h("button", { type: "button", "class": "fx-chip" }, String(n)); b.addEventListener("click", function () { SEL.set("a", C.val(n)); }); chips.appendChild(b); });
      ctx.say(chips.firstChild.textContent + " " + list.join(", ") + ".");
    }
    SEL.on(function (k) { if (k === "a" || !k) draw(); });
    draw();
  };

  /* ================================================================ I7. Inside and outside (3.5, Figure 8) */
  FIG.inside = function (body, ctx) {
    boot(); ctx = wrap(body, ctx); readParams(ctx, ["a", "b"]);
    var picks = h("div", { "class": "fx-pick" }), presets = h("div", { "class": "fx-presets", role: "group", "aria-label": "Presets" }), cols = h("div", { "class": "fx-cols" });
    presets.appendChild(button("Hexagram 3, one line turned", function () { SEL.set("a", C.val(3), true); SEL.set("b", C.flip(C.val(3), 1)); }));
    presets.appendChild(button("The worked example, 1 → 64", function () { SEL.set("a", C.val(1), true); SEL.set("b", C.val(64)); }));
    U.picker(picks, { keys: [{ key: "a", label: "A" }, { key: "b", label: "B" }], ctx: ctx });
    body.appendChild(presets); body.appendChild(picks); body.appendChild(cols);
    U.guide(body, "<p>The same hexagram is divided two ways. The <b>trigram rule</b> (decision D3) makes lines 1 to 3 inner and lines 4 to 6 outer. The <b>positional rule</b> of the nuclear hexagram makes lines 2 to 5 inner and lines 1 and 6 outer. Inner lines are shaded; each line that differs between A and B is a change, and is classed under each rule.</p><p>Click a line of B to turn it over. Things to try: turn line 1, then line 4, of hexagram 3, and see the classes swap; then the worked example, 1 → 64.</p>");
    var rules = [
      { key: "trigram", inner: function (i) { return i <= 3; }, text: "inner: lines 1 to 3; outer: lines 4 to 6" },
      { key: "positional", inner: function (i) { return i >= 2 && i <= 5; }, text: "inner: lines 2 to 5; outer: lines 1 and 6" }
    ];
    function draw() {
      var a = SEL.get("a"), b = SEL.get("b"), D = C.differing(a, b);
      cols.innerHTML = "";
      rules.forEach(function (r) {
        var col = h("div", { "class": "fx-col fx-rule" });
        col.appendChild(h("h4", null, N.rule[r.key].charAt(0).toUpperCase() + N.rule[r.key].slice(1)));
        col.appendChild(h("p", { "class": "fx-cap" }, r.text.charAt(0).toUpperCase() + r.text.slice(1) + "."));
        var gl = h("div", { "class": "fx-pair-glyphs" });
        [[a, "A", false], [b, "B", true]].forEach(function (x) {
          var w = h("div", { "class": "fx-gl" });
          w.appendChild(U.glyph(x[0], { w: 70, lh: 8, gap: 6, numbers: true, colour: "state", shade: function (i) { return r.inner(i) ? "in" : "out"; }, changing: D,
            toggle: x[2] ? function (i) { SEL.set("b", C.flip(SEL.get("b"), i)); ctx.say("Line " + i + " of B turned over. " + U.words(SEL.get("b"))); } : null }));
          w.appendChild(h("div", { "class": "fx-gl-c" }, "<b>" + x[1] + "</b> " + C.kw(x[0])));
          gl.appendChild(w);
        });
        col.appendChild(gl);
        var inn = D.filter(r.inner), out = D.filter(function (i) { return !r.inner(i); });
        col.appendChild(h("p", null, D.length ? "Changes: " + D.map(function (i) { return "line " + i + " (" + (r.inner(i) ? N.inner : N.outer) + ")"; }).join(", ") + "." : "No line differs between A and B."));
        if (D.length) col.appendChild(h("p", { "class": "fx-big" }, "Falling " + times(inn.length) + " " + N.inner + " (" + lineWord(inn) + ") and " + times(out.length) + " " + N.outer + " (" + lineWord(out) + ")."));
        cols.appendChild(col);
      });
      var nuc = C.kw(C.nuclear(a));
      cols.appendChild(h("p", { "class": "fx-cap fx-wide" }, "Under the positional rule the inside of " + C.kw(a) + " (lines 2 to 5) is the nuclear hexagram " + nuc + "."));
      ctx.setState({ a: C.kw(a), b: C.kw(b) });
    }
    SEL.on(draw);
    draw();
  };

  /* ================================================================ I8. The worked example, walked through (3.6, Table 3) */
  FIG.worked = function (body, ctx) {
    boot(); ctx = wrap(body, ctx); var p = ctx.params();
    var L = root.HCS_LATTICE, RUN = root.HCS_RUN, A = root.HCS_AUDIO, S = root.HCS_SETHELP, F = root.HCS_FACE;
    var A_ = C.val(1), B_ = C.val(64), rts = C.routes(A_, B_), ri = Math.min(5, Math.max(0, (parseInt(p.r, 10) || 1) - 1)), step = Math.max(0, Math.min(3, parseInt(p.s, 10) || 0)), running = false, R = null;
    var cast = h("p", { "class": "fx-cap" }, "The cast is <b>9, 7, 9, 7, 9, 7</b> from line 1 upwards: " + U.label(A_) + ", with lines 1, 3 and 5 changing, becoming " + U.label(B_) + ".");
    var main = h("div", { "class": "fx-cols fx-cols-wide" }), gcol = h("div", { "class": "fx-col" }), lcol = h("div", { "class": "fx-col" });
    var graph = U.q6(gcol), lat = L.create(lcol, { mapping: "B", wrapCue: false, tint: true, label: "The " + root.HCS_NAMES.displayCube + " during the worked example." }); lat.rest(true);
    var tcol = h("div", { "class": "fx-col" }), tbl = h("table", { "class": "fx-table" }), strip = h("div", { "class": "fx-strip" }), say1 = h("p", { "class": "fx-big" });
    tbl.innerHTML = "<thead><tr><th>Order of change</th><th>Route (King Wen numbers)</th><th></th></tr></thead>";
    var tb = h("tbody"); tbl.appendChild(tb);
    function stepOf() { if (!R) return step; var f = R.set.handheld.face, r = rts[ri].route, i = r.indexOf(f); return i < 0 ? step : i; }
    function stop() { if (R) R.stop(); running = false; if (tp) tp.set(false); if (root.HCS_AUDIO.ctx) root.HCS_AUDIO.silence(); }
    stopOnClose(body, stop);
    var back = button("Step back", function () { stop(); step = Math.max(0, step - 1); draw(true); }), fwd = button("Step forward", function () { stop(); step = Math.min(3, step + 1); draw(true); });
    /* Play runs the set itself: the press that casts 1 to 64 is made, the route of the chosen row is the order, and the steps last as long
       as the cube's do (833 ms at pressure 0.5): light on the lattice, the notes of the sound, the filter. */
    function launch() {
      stop(); S = root.HCS_SETHELP; R = RUN.create({ programme: "casting", phi: 0, p: 0.5 }); R.stop();
      var P = S.presets()[0], o = R.set.handheld.options; o.order = "PLAYER"; o.playerOrder = rts[ri].order.slice();
      R.fast(30); S.setFaceFast(R, A_); R.press(P.pads, P.spacing, 50);
      R.fastUntil(function (s) { var pd = s.handheld.pending; return pd && s.T === pd.windowEnd; }, 20000);
      S.wireSound(R); R.onTick(function (T) { if (running) draw(false, T); if (running && !R.set.handheld.cur && !R.set.handheld.pending && R.set.T > 500) { running = false; if (tp) tp.set(false); } });
      running = true; step = 0; R.start(); if (tp) tp.set(true);
    }
    /* the standard transport: Play/Stop (not under reduced motion), then the steps; nothing plays until Play is pressed */
    var tp = root.HCS_AUDIO.transport(body, { label: "Play the chosen route", onPlay: ctx.reduce.matches ? null : function () { launch(); }, onStop: function () { stop(); } });
    var restart = button("Restart", function () { stop(); R = null; step = 0; draw(true); });
    tp.add(back); tp.add(fwd); tp.add(restart);
    tcol.appendChild(h("div", { "class": "table-wrap" })); tcol.firstChild.appendChild(tbl);
    main.appendChild(gcol); main.appendChild(lcol);
    body.appendChild(cast); body.appendChild(main); body.appendChild(tcol); tcol.appendChild(strip); tcol.appendChild(say1);
    body.appendChild(h("p", { "class": "fx-cap" }, "Play uses the set's own step length, " + C.stepMs(500) + " ms at pressure 0.5 (section 5.4), and sounds the notes of pitch rule P2 in " + root.HCS_NAMES.mode[3] + ". Sound: pitches, timing and filter as specified; timbre and room are an illustration."));
    U.guide(body, "<p>Each row of Table 3 is one of the six shortest routes from hexagram 1 to hexagram 64; each changes lines 1, 3 and 5 once. Choose a row, then <b>Play</b>: the set makes the press that casts 1 to 64 and plays that route as its own steps, lit on the lattice and, with sound on, sounded. Or move one step at a time. The graph draws the route as far as the step reached, and the strip shows each hexagram with the line that has just changed.</p><p>Things to try: compare 1, 3, 5 with 5, 3, 1, and notice which hexagrams the two routes share: 6, 38, 44, 50, 10 and 14 each lie on two routes.</p>");
    rts.forEach(function (r, i) {
      var tr = h("tr", { "data-route": i }), pick = h("button", { type: "button", "class": "fx-chip" }, i === ri ? "Chosen" : "Choose");
      tr.innerHTML = "<td>" + csv(r.order) + "</td><td>" + r.route.map(C.kw).join(" → ") + "</td>"; var td = h("td"); td.appendChild(pick); tr.appendChild(td); tb.appendChild(tr);
      pick.addEventListener("click", function () { stop(); R = null; ri = i; step = 0; draw(true); });
    });
    function draw(announce, T) {
      var r = rts[ri], st = running && R ? stepOf() : step, v = r.route[st];
      graph.update({ a: A_, b: B_, cloud: C.cloud(A_, B_), route: r.route, upto: st });
      if (running && R) lat.paintView(R.set.display.view(T === undefined ? R.set.T : T));
      else { var sp = {}; C.cloud(A_, B_).forEach(function (x) { sp[x] = { role: "cloud", level: C.LEVEL.cloud }; }); sp[A_] = { role: "start" }; sp[B_] = { role: "dest" }; r.route.forEach(function (x, i) { if (i <= st && x !== A_ && x !== B_) sp[x] = { role: "route" }; }); lat.paint(sp); }
      $$("tr", tb).forEach(function (tr, i) { tr.classList.toggle("is-on", i === ri); tr.querySelector("button").textContent = i === ri ? "Chosen" : "Choose"; tr.querySelector("button").setAttribute("aria-pressed", String(i === ri)); });
      var html = "";
      r.route.forEach(function (x, i) { html += "<div class='fx-step" + (i === st ? " is-on" : "") + (i > st ? " is-later" : "") + "'>" + U.glyph(x, { w: 44, lh: 5, gap: 4, colour: "state", changing: i > 0 && i <= st ? [r.order[i - 1]] : [] }).outerHTML + "<div class='fx-gl-c'>" + (i === 0 ? "start " : (i === 3 ? "end " : "")) + C.kw(x) + "</div></div>"; });
      if (strip._h !== html) { strip._h = html; strip.innerHTML = html; }
      var msg = st === 0 ? "At hexagram " + C.kw(v) + ", the start." : "Line " + r.order[st - 1] + " changes: hexagram " + C.kw(v) + (st === 3 ? ", the end." : ".");
      var txt = "Route " + (ri + 1) + ", step " + st + " of 3. " + msg; if (say1.textContent !== txt) say1.textContent = txt;
      back.disabled = st === 0 || running; fwd.disabled = st === 3 || running;
      if (announce) ctx.say(txt);
      if (!running) ctx.setState({ r: ri + 1, s: step || "" });
    }
    function $$(sel, root_) { return Array.prototype.slice.call(root_.querySelectorAll(sel)); }
    body.__run = function () { return R; }; body.__launch = launch;
    draw();
  };

  root.HCS_FIGHELP = { wrap: wrap, button: button, stopOnClose: stopOnClose, readParams: readParams, lineWord: lineWord, joinAnd: joinAnd, csv: csv, times: times };
})(this);
