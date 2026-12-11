/* Structure and Becoming, guided edition: the interactive figures built on the Lattice (BRIEF.md section 3).
   Step 3 holds I9 (mappings A and B), I10 (symmetries as motions), I11 (line assignments), I12 (density), I13 (the King Wen
   sequence) and I21 (Appendix A as a living table). Each computes with hcs-core.js and adds no claim; every value the essay
   states is recomputed here and shown beside the essay's own, so that a disagreement would be visible. */
(function (root) {
  "use strict";
  var FIG = root.HCS_FIGURES = root.HCS_FIGURES || {}, U = root.HCS_UI, L = root.HCS_LATTICE, H = root.HCS_FIGHELP, C, N, SEL;
  function boot() { U.init(); C = root.HCS; N = root.HCS_NAMES; SEL = U.SEL; }
  function h() { return U.h.apply(null, arguments); }
  var AMBER = [255, 165, 0];
  function posFor(m) { return m === "A" ? C.posA : C.posB; }
  function cols(parent, a, b) { var d = h("div", { "class": "fx-cols fx-cols-wide" }), l = h("div", { "class": "fx-col fx-col-lat" }), r = h("div", { "class": "fx-col" }); d.appendChild(l); d.appendChild(r); parent.appendChild(d); a(l); b(r); }
  function seg(label, items, get, set) {
    var g = h("div", { "class": "hp-seg", role: "group", "aria-label": label }), bs = [];
    items.forEach(function (it) { var b = H.button(it[1], function () { set(it[0]); sync(); }); g.appendChild(b); bs.push([it[0], b]); });
    function sync() { bs.forEach(function (x) { x[1].setAttribute("aria-pressed", String(get() === x[0])); }); }
    sync(); g.sync = sync; return g;
  }
  function yes(b) { return b ? "yes" : "no"; }
  function pctOf(a, b) { return a + " of " + b; }

  /* ---- the counts of Table 5 for one mapping, recomputed here */
  var CACHE = {};
  function table5(m) {
    if (CACHE[m]) return CACHE[m];
    var pos = posFor(m), adjAll = 0, adj = 0, q6 = 0, q6grid = 0, q6torus = 0, wrap = 0, upperYin = true, boxes = 0, steps = [];
    for (var a = 0; a < 64; a++) for (var b = a + 1; b < 64; b++) {
      var man = C.manhattan(pos(a), pos(b)), ham = C.hamming(a, b);
      if (man === 1) { adjAll++; if (ham === 1) adj++; }
      if (ham === 1) {
        q6++; if (man === 1) q6grid++; if (C.torusDist(pos(a), pos(b)) === 1) q6torus++;
        if (C.isWrapStep(pos(a), pos(b))) { wrap++; var d = C.differing(a, b)[0]; if (!(d >= 4 && C.line(a, d - 3) === 0 && C.line(b, d - 3) === 0)) upperYin = false; }
      }
    }
    for (a = 0; a < 64; a++) for (b = 0; b < 64; b++) if (C.isBox(C.cloud(a, b).map(pos))) boxes++;
    C.routes(C.val(1), C.val(64)).forEach(function (r) { var s = 0; for (var i = 0; i < 3; i++) s += C.manhattan(pos(r.route[i]), pos(r.route[i + 1])); steps.push(s); });
    return (CACHE[m] = { adj: pctOf(adj, adjAll), grid: pctOf(q6grid, q6), torus: pctOf(q6torus, q6), boxes: pctOf(boxes, 4096).replace("4096", "4,096").replace(/^(\d)(\d{3}) /, "$1,$2 "), steps: steps, wrap: wrap, upperYin: upperYin });
  }
  function commas(s) { return s.replace(/(\d)(\d{3})(?=\D|$)/g, "$1,$2"); }

  /* ---- Figure 10's axis strip, drawn from the mapping */
  var GRAYINV = [[0, 0], [1, 0], [1, 1], [0, 1]];             /* position k of mapping B -> (lower, upper) */
  function axisStrip(m, ax) {
    var cells = [0, 1, 2, 3].map(function (k) { return m === "A" ? [k & 1, k >> 1] : GRAYINV[k]; });
    var svg = U.s("svg", { "class": "axis", viewBox: "0 0 360 130", role: "img", "aria-label": "Axis " + (ax + 1) + " under mapping " + m + ": its four cells, written (lower line, upper line)." });
    function ham(a, b) { return (a[0] ^ b[0]) + (a[1] ^ b[1]); }
    for (var k = 0; k < 4; k++) for (var j = k + 1; j < 4; j++) {
      if (ham(cells[k], cells[j]) !== 1) continue;
      var x1 = 45 + k * 90, x2 = 45 + j * 90;
      if (j - k > 1) {
        var wrap = m === "B", c = wrap ? "var(--route)" : "#C0392B";
        var pth = U.s("path", { d: "M" + x1 + " 38 Q" + (x1 + x2) / 2 + " " + (38 - 30 * (j - k)) + " " + x2 + " 38", fill: "none", stroke: c, "stroke-width": 2, "stroke-dasharray": "5 4" }, svg);
      }
    }
    for (k = 0; k < 4; k++) {
      var x = 45 + k * 90;
      var r = U.s("rect", { x: x - 30, y: 38, width: 60, height: 36, rx: 6, fill: "var(--paper)", stroke: "var(--ink-2)", "stroke-width": 1.5 }, svg);
      var t = U.s("text", { x: x, y: 61, "text-anchor": "middle", "class": "axis-t" }, svg); t.textContent = "(" + cells[k][0] + ", " + cells[k][1] + ")";
      var p = U.s("text", { x: x, y: 94, "text-anchor": "middle", "class": "axis-p" }, svg); p.textContent = "position " + k;
      if (k < 3) {
        var d = ham(cells[k], cells[k + 1]), mx = x + 45, ok = d === 1;
        var m_ = U.s("text", { x: mx, y: 111, "text-anchor": "middle", "class": "axis-p", fill: ok ? "var(--route)" : "#C0392B" }, svg);
        m_.textContent = ok ? "touch: 1 line" : "touch: " + d + " lines";
        m_.setAttribute("style", "fill:" + (ok ? "var(--route)" : "#C0392B") + ";font-weight:600");
      }
    }
    return svg;
  }

  function lit(spec, v, role, rgb) { spec[v] = rgb ? { rgb: rgb } : { role: role }; }

  /* ================================================================ I9. The display cube: mappings A and B (4.1, 4.2, Figures 9 to 11, Table 5) */
  FIG.lattice = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var prm = H.readParams(ctx, ["a"]);
    var m0 = ctx.params().map === "A" ? "A" : "B", edgesOn = ctx.params().edges === "1", extra = null, axis = 0;
    var lat, bar, facts = h("div", { "class": "fx-facts" }), tbl = h("div", { "class": "fx-count" }), strip = h("div", { "class": "axis-strip" });
    var edgeBtn = H.button("Edge view", function () { edgesOn = !edgesOn; edgeBtn.setAttribute("aria-pressed", String(edgesOn)); paint(); });
    edgeBtn.setAttribute("aria-pressed", String(edgesOn));
    var presets = h("div", { "class": "fx-presets", role: "group", "aria-label": "Presets" });
    var picks = h("div", { "class": "fx-pick" });
    var axSel = h("select", { "class": "fx-select", "aria-label": "Axis shown in the strip" });
    [["0", "Axis 1: lines 1 and 4"], ["1", "Axis 2: lines 2 and 5"], ["2", "Axis 3: lines 3 and 6"]].forEach(function (o) { axSel.appendChild(h("option", { value: o[0] }, o[1])); });
    axSel.addEventListener("change", function () { axis = +axSel.value; drawStrip(); });
    cols(body, function (l) {
      lat = L.create(l, { mapping: m0, label: "The " + N.displayCube + ": 64 cells in a 4 by 4 by 4 lattice, drawn under the chosen mapping." });
      bar = lat.toolbar(l, { mapping: true, torus: true, explode: true, tint: true, onMapping: function () { extra = null; paint(); } });
      l.appendChild(h("div", { "class": "fx-controls" })); l.lastChild.appendChild(edgeBtn);
    }, function (r) { r.appendChild(facts); r.appendChild(tbl); var sh = h("div", { "class": "fx-controls" }); sh.appendChild(h("span", { "class": "fx-cap" }, "Figure 10: one axis")); sh.appendChild(axSel); r.appendChild(sh); r.appendChild(strip); });
    function pos() { return posFor(lat.mapping()); }
    function setCase(kw, m, ex) { extra = ex || null; SEL.active = "a"; if (lat.mapping() !== m) { lat.setMapping(m); bar.sync(); } SEL.set("a", C.val(kw)); }
    presets.appendChild(H.button("Hexagram 2's neighbours, mapping A", function () { setCase(2, "A"); }));
    presets.appendChild(H.button("Hexagram 2's neighbours, mapping B", function () { setCase(2, "B"); }));
    presets.appendChild(H.button("The false adjacency of 24 and 16 (A)", function () { setCase(24, "A", C.val(16)); }));
    presets.appendChild(H.button("Hexagram 1 at the corner", function () { setCase(1, lat.mapping()); }));
    body.insertBefore(presets, body.firstChild); body.insertBefore(picks, presets.nextSibling);
    U.picker(picks, { keys: [{ key: "a", label: "Cell" }], ctx: ctx });
    U.guide(body, "<p>Choose a mapping to see where each of the 64 hexagrams sits; switching morphs the cells from one place to the other. <b>Torus</b> draws the 48 joins between opposite faces as arcs. <b>Edge view</b> draws every single-line change: green where the cells touch, dashed red where they do not (mapping A), dashed green where they join across the faces (mapping B).</p><p>The chosen cell is blue and its six neighbours in Q6 are amber where they touch it, red two cells away (A) and green across the face (B). Drag to turn the cube, pinch or hold Ctrl and scroll to zoom, or use the arrow keys, plus, minus and zero when it is focused. Things to try: hexagram 2's neighbours under A and then B; hexagram 24 under A, where 16 touches it though they differ in two lines.</p>");

    function paint() {
      var p = pos(), a = SEL.get("a"), spec = {};
      lit(spec, a, "dest");
      C.neighbours(a).forEach(function (n) {
        var touch = C.manhattan(p(a), p(n)) === 1, wr = C.isWrapStep(p(a), p(n));
        lit(spec, n, null, touch ? AMBER : (wr ? C.RGB.route : C.RGB.relation));
      });
      if (extra != null) lit(spec, extra, null, C.RGB.relation);
      lat.paint(spec);
      lat.edges(ed2(p));
      words_();
    }
    function ed2(p) {
      if (!edgesOn) return [];
      var out = [];
      for (var x = 0; x < 64; x++) for (var i = 1; i <= 6; i++) {
        var y = C.flip(x, i); if (y < x) continue;
        var tc = C.manhattan(p(x), p(y)) === 1, wr2 = C.isWrapStep(p(x), p(y));
        out.push({ a: x, b: y, rgb: (tc || wr2) ? C.RGB.route : C.RGB.relation, dash: !tc, w: 1.5, a_: 0.6 });
      }
      return out.map(function (e) { return { a: e.a, b: e.b, rgb: e.rgb, dash: e.dash, w: e.w }; });
    }
    function words_() {
      var m = lat.mapping(), p = pos(), a = SEL.get("a"), nb = C.neighbours(a), t = nb.filter(function (n) { return C.manhattan(p(a), p(n)) === 1; }),
        w = nb.filter(function (n) { return C.isWrapStep(p(a), p(n)); }), far = nb.filter(function (n) { return t.indexOf(n) < 0 && w.indexOf(n) < 0; });
      var k = function (l) { return l.map(C.kw).join(", ") || "none"; };
      facts.innerHTML = "<p class='fx-big'>" + U.label(a) + " is at (" + p(a).join(", ") + ") under mapping " + m + ".</p>" +
        "<p>Its six neighbours in Q6: touching (amber): " + k(t) + "; across a face (green): " + k(w) + "; two cells away (red): " + k(far) + ".</p>" +
        (extra != null ? "<p>" + C.kw(a) + " and " + C.kw(extra) + " touch under mapping " + m + (C.manhattan(p(a), p(extra)) === 1 ? "" : " not") + ", and differ in " + C.hamming(a, extra) + " lines.</p>" : "");
      ctx.say(U.words(a).replace(/;.*/, "") + " under mapping " + m + ": touching " + k(t) + "; across a face " + k(w) + "; two cells away " + k(far) + ".");
    }
    function drawCounts() {
      var T = ctx.essay.T5, cur = lat.mapping(), A = table5("A"), B = table5("B");
      function val(r) { return { A: r.A, B: r.B }; }
      var rows = [
        ["Adjacent cells that are single-line changes", A.adj, B.adj, T[0]],
        ["Single-line changes that are adjacent cells", A.grid, B.grid, T[1]],
        ["… with opposite faces treated as adjacent (torus)", A.torus, B.torus, T[2]],
        ["Transition clouds that are boxes on the torus (ordered pairs)", commas(A.boxes), commas(B.boxes), T[7]],
        ["Grid steps along each route of the worked example", A.steps.every(function (s) { return s === A.steps[0]; }) ? String(A.steps[0]) : A.steps.join("/"), B.steps.every(function (s) { return s === B.steps[0]; }) ? String(B.steps[0]) : B.steps.join("/"), T[8]]
      ];
      var ok = true, html = "<table class='fx-table'><caption class='fx-cap'>Table 5, recomputed in your browser</caption><thead><tr><th>Property</th><th>A</th><th>B</th><th></th></tr></thead><tbody>";
      rows.forEach(function (r) {
        var same = commas(r[3].A) === r[1] && commas(r[3].B) === r[2]; ok = ok && same;
        html += "<tr><td>" + r[0] + "</td><td" + (cur === "A" ? " class='is-cur'" : "") + ">" + r[1] + "</td><td" + (cur === "B" ? " class='is-cur'" : "") + ">" + r[2] + "</td><td>" + (same ? "<span class='ok' title='Agrees with Table 5'>✓</span>" : "<span class='bad'>✗ " + U.esc(r[3].A + " | " + r[3].B) + "</span>") + "</td></tr>";
      });
      html += "</tbody></table><p class='fx-cap'>Mapping B has " + B.wrap + " wrap edges" + (B.upperYin ? ", all of them changes of an upper line whose lower partner is yin" : "") + ". " + (ok ? "Every count agrees with Table 5." : "A count differs from Table 5.") + "</p>";
      tbl.innerHTML = html;
    }
    function drawStrip() { strip.innerHTML = ""; strip.appendChild(axisStrip(lat.mapping(), axis)); }
    lat.on("pick", function (v) { SEL.active = "a"; extra = null; SEL.set("a", v); });
    SEL.onHover(function (v) { lat.setHover(v); });
    SEL.on(function (k) { if (k === "a" || !k) { paint(); } });
    lat.on("hover", function () { });
    lat.on("view", function () { });
    bar.el.addEventListener("click", function () { setTimeout(function () { paint(); drawCounts(); drawStrip(); ctx.setState({ a: C.kw(SEL.get("a")), map: lat.mapping(), edges: edgesOn ? 1 : "" }); }, 0); });
    paint(); drawCounts(); drawStrip();
    H.stopOnClose(body, function () { lat.stop(); });
  };

  /* ================================================================ I10. Symmetries as motions of the torus (4.2, Table 5) */
  function motionText(m, op, pos) {
    var r = function (x) { return (4 - x) % 4; };
    function all(f) { for (var v = 0; v < 64; v++) if (!f(v)) return false; return true; }
    var f = op === "complement" ? C.complement : op === "inversion" ? C.inversion : C.exchange, rigid = C.isTorusMotion(pos, f), why;
    if (op === "complement") {
      if (m === "B" && all(function (v) { return pos(f(v)).every(function (x, i) { return x === (pos(v)[i] + 2) % 4; }); })) why = "a shift of two cells on every axis, round the torus";
      else if (m === "A" && all(function (v) { return pos(f(v)).every(function (x, i) { return x === 3 - pos(v)[i]; }); })) why = "a reflection through the centre";
    } else if (op === "inversion") {
      if (m === "B" && all(function (v) { var p = pos(v), q = pos(f(v)); return q[0] === r(p[2]) && q[1] === r(p[1]) && q[2] === r(p[0]); })) why = "an exchange of axes 1 and 3 and a reflection p → −p";
    } else if (m === "B" && all(function (v) { return pos(f(v)).every(function (x, i) { return x === r(pos(v)[i]); }); })) why = "the reflection p → −p on every axis";
    return { rigid: rigid, why: why, text: why ? "Mapping " + m + ": the " + op + " is " + why + "." : (rigid ? "Mapping " + m + ": the " + op + " is a rigid motion of the torus." : "Mapping " + m + ": the " + op + " is not a rigid motion, so the cells scatter.") };
  }
  FIG.motions = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var op = ctx.params().op || "complement", pair = ctx.params().pair || "1", applied = false;
    if (["complement", "inversion", "exchange"].indexOf(op) < 0) op = "complement";
    var lat, bar, facts = h("div", { "class": "fx-facts" });
    var fn = function () { return op === "complement" ? C.complement : op === "inversion" ? C.inversion : C.exchange; };
    var pairs = { "1": [1, 2], "63": [63, 64], "3": [3, 4] };
    var opSeg = seg("Operation", [["complement", "Complement"], ["inversion", "Inversion"], ["exchange", "Trigram exchange"]], function () { return op; }, function (o) { op = o; reset(); });
    var pairSeg = seg("Hexagrams followed", [["1", "1 and 2"], ["63", "63 and 64"], ["3", "3 and 4"]], function () { return pair; }, function (p) { pair = p; reset(); });
    var go = H.button("Apply the motion", function () {
      applied = !applied; go.textContent = applied ? "Put the cells back" : "Apply the motion";
      if (applied) { lat.moveBy(fn(), { mode: lat.mapping() === "B" ? "torus" : "linear", ms: 1800 }); ctx.say(motionText(lat.mapping(), op, posFor(lat.mapping())).text); }
      else lat.moveBy(function (v) { return v; }, { mode: lat.mapping() === "B" ? "torus" : "linear", ms: 900 });
    });
    cols(body, function (l) {
      lat = L.create(l, { mapping: ctx.params().map === "A" ? "A" : "B", label: "The " + N.displayCube + " during a motion: every cell moves to the place of its image under the operation." });
      bar = lat.toolbar(l, { mapping: true, torus: true, tint: true, onMapping: function () { reset(); } });
      lat.rest(true);
    }, function (r) {
      r.appendChild(opSeg); r.appendChild(pairSeg); var c = h("div", { "class": "fx-controls" }); c.appendChild(go); r.appendChild(c); r.appendChild(facts);
    });
    U.guide(body, "<p>Choose an operation and the pair of hexagrams to follow, then <b>Apply the motion</b>: every cell slides to the place of its image, so the cell of hexagram 1 ends where hexagram 2 was. Cells that leave one face come in at the opposite face, faded at the crossing. Switch the mapping to see the same operation under A, where only the complement is a rigid motion.</p><p>The sentence under the buttons is worked out in your browser for all 64 cells. Things to try: the inversion under B and under A; the exchange under B; the pair 3 and 4 under the inversion.</p>");
    function reset() {
      applied = false; go.textContent = "Apply the motion"; lat.setMapping(lat.mapping(), { instant: true, mode: lat.mapping() === "B" ? "torus" : "linear" });
      var s = {}, pr = pairs[pair]; s[C.val(pr[0])] = { role: "start" }; s[C.val(pr[1])] = { role: "dest" }; lat.paint(s);
      var mt = motionText(lat.mapping(), op, posFor(lat.mapping()));
      var im = pr.map(function (k) { return C.kw(fn()(C.val(k))); });
      facts.innerHTML = "<p class='fx-big'>" + mt.text + "</p><p>Here the " + op + " takes hexagram " + pr[0] + " to " + im[0] + " and hexagram " + pr[1] + " to " + im[1] + ".</p>" +
        "<p class='fx-cap'>Computed for all 64 hexagrams (the deposited scripts' <code>is_torus_motion</code> test, rewritten in the page).</p>";
      ctx.setState({ op: op, pair: pair, map: lat.mapping() });
    }
    bar.el.addEventListener("click", function () { setTimeout(reset, 0); });
    reset();
    H.stopOnClose(body, function () { lat.stop(); });
  };

  /* ================================================================ I11. Line assignments: why mapping B (4.2, Table 4, 8.6) */
  function bestMask(pairs) {
    var best = 0, score = -1;
    for (var m = 0; m < 8; m++) { var pr = C.positionsProps(C.assign(pairs, m)), s = (pr.q6 ? 1 : 0) + (pr.block ? 1 : 0) + (pr.inversion ? 1 : 0) + (pr.exchange ? 1 : 0); if (s > score) { score = s; best = m; } }
    return best;
  }
  function pairsText(pairs) { return pairs.map(function (p) { return p[0] + " and " + p[1]; }).join("; "); }
  FIG.assignments = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var T4 = ctx.essay.T4, sel = 0, op = "inversion", applied = false, allOn = false, fifteen = null;
    var lat, bar, facts = h("div", { "class": "fx-facts" }), tw = h("div", { "class": "table-wrap" }), allBox = h("div", { "class": "fx-facts" });
    var rowsData = T4.map(function (r) { var p = C.assignmentProps(r.pairs); return { name: r.name, pairs: r.pairs, props: p, essay: r }; });
    var opSeg = seg("Operation", [["complement", "Complement"], ["inversion", "Inversion"], ["exchange", "Trigram exchange"]], function () { return op; }, function (o) { op = o; applied = false; go.textContent = "Apply the motion"; show(sel); });
    var go = H.button("Apply the motion", function () {
      applied = !applied; go.textContent = applied ? "Put the cells back" : "Apply the motion";
      var f = op === "complement" ? C.complement : op === "inversion" ? C.inversion : C.exchange;
      if (applied) lat.moveBy(f, { mode: "torus", ms: 1800 }); else lat.moveBy(function (v) { return v; }, { mode: "torus", ms: 900 });
    });
    var allBtn = H.button("All fifteen", function () { allOn = !allOn; allBtn.setAttribute("aria-pressed", String(allOn)); drawAll(); }); allBtn.setAttribute("aria-pressed", "false");
    function cur() { return rowsData[sel]; }
    cols(body, function (l) {
      lat = L.create(l, { mapping: "B", tint: true, label: "The " + N.displayCube + " under the chosen assignment of lines to axes." });
      bar = lat.toolbar(l, { torus: true, tint: true, explode: true });
      lat.rest(true);
    }, function (r) {
      r.appendChild(tw); var c = h("div", { "class": "fx-controls" }); c.appendChild(allBtn); r.appendChild(c); r.appendChild(allBox);
      r.appendChild(opSeg); var c2 = h("div", { "class": "fx-controls" }); c2.appendChild(go); r.appendChild(c2); r.appendChild(facts);
    });
    U.guide(body, "<p>Each row is a way of sharing the six lines among the three axes (Table 4). Select a row to draw the lattice under it; the tint shows whether the upper trigram still picks out a 2×2×2 block. <b>All fifteen</b> lists every possible sharing. Then run an operation on the lattice: under Loly's assignment the inversion scatters the cells, and under Cullinane's the trigram exchange does.</p>");
    function mark(b) { return b ? "<span class='ok'>yes</span>" : "no"; }
    function drawTable() {
      var html = "<table class='fx-table'><thead><tr><th></th><th>Assignment</th><th>Lines on the axes</th><th>Torus is Q6</th><th>Block</th><th>Inversion</th><th>Exchange</th></tr></thead><tbody>";
      rowsData.forEach(function (r, i) {
        var same = r.props.block === r.essay.block && r.props.inversion === r.essay.inversion && r.props.exchange === r.essay.exchange;
        html += "<tr class='" + (i === sel ? "is-on" : "") + "'><td><button type='button' class='fx-chip' data-i='" + i + "' aria-pressed='" + (i === sel) + "'>Show</button></td><td>" + U.esc(r.name) + "</td><td>" + pairsText(r.pairs) + "</td><td>" + mark(r.props.q6) + "</td><td>" + mark(r.props.block) + "</td><td>" + mark(r.props.inversion) + "</td><td>" + mark(r.props.exchange) + (same ? " <span class='ok' title='Agrees with Table 4'>✓</span>" : " <span class='bad'>✗</span>") + "</td></tr>";
      });
      tw.innerHTML = html + "</tbody></table>";
      Array.prototype.forEach.call(tw.querySelectorAll("button"), function (b) { b.addEventListener("click", function () { show(+b.getAttribute("data-i")); }); });
    }
    function drawAll() {
      allBox.innerHTML = "";
      if (!allOn) return;
      if (!fifteen) fifteen = C.allPairings().map(function (p) { return { pairs: p, props: C.assignmentProps(p) }; });
      var nq = fifteen.filter(function (x) { return x.props.q6; }).length, nb = fifteen.filter(function (x) { return x.props.block; }).length,
        na = fifteen.filter(function (x) { return x.props.block && x.props.inversion && x.props.exchange; }).length;
      var html = "<p class='fx-big'>" + fifteen.length + " assignments: " + nq + " give Q6, " + nb + " keep the upper trigram a block, " + na + " have every property.</p><div class='table-wrap'><table class='fx-table'><thead><tr><th></th><th>Lines on the axes</th><th>Q6</th><th>Block</th><th>Inversion</th><th>Exchange</th></tr></thead><tbody>";
      fifteen.forEach(function (x, i) {
        html += "<tr><td><button type='button' class='fx-chip' data-j='" + i + "'>Show</button></td><td>" + pairsText(x.pairs) + "</td><td>" + yes(x.props.q6) + "</td><td>" + yes(x.props.block) + "</td><td>" + yes(x.props.inversion) + "</td><td>" + yes(x.props.exchange) + "</td></tr>";
      });
      allBox.innerHTML = html + "</tbody></table></div>";
      Array.prototype.forEach.call(allBox.querySelectorAll("button"), function (b) {
        b.addEventListener("click", function () { var x = fifteen[+b.getAttribute("data-j")]; rowsData.push({ name: "Sharing " + pairsText(x.pairs), pairs: x.pairs, props: x.props, essay: null, extraRow: true }); show(rowsData.length - 1, true); });
      });
    }
    function show(i, extra) {
      sel = i; applied = false; go.textContent = "Apply the motion";
      var r = cur(), mask = bestMask(r.pairs), pos = C.assign(r.pairs, mask);
      lat.setPosFn(pos, { mode: "torus" });
      var s = {}; lat.paint(s);
      var f = op === "complement" ? C.complement : op === "inversion" ? C.inversion : C.exchange, rigid = C.isTorusMotion(pos, f);
      facts.innerHTML = "<p class='fx-big'>" + U.esc(r.name) + ": lines " + pairsText(r.pairs) + " share axes.</p><p>The " + op + " is " + (rigid ? "a rigid motion of the torus" : "not a rigid motion: the cells scatter") + " under this assignment.</p>" +
        (r.extraRow ? "<p class='fx-cap'>Drawn from the survey of 4.2, not one of Table 4's rows.</p>" : "");
      if (!extra) drawTable(); else drawTable();
      ctx.say(r.name + ": the " + op + " is " + (rigid ? "a rigid motion" : "not a rigid motion") + ".");
      ctx.setState({ row: i });
    }
    drawTable(); show(+(ctx.params().row || 0) || 0);
    H.stopOnClose(body, function () { lat.stop(); });
  };

  /* ================================================================ I12. Clouds and route density (4.3, Figure 12) */
  FIG.density = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx); H.readParams(ctx, ["a", "b"]);
    var lat, bar, facts = h("div", { "class": "fx-facts" }), layers = h("div", { "class": "fx-facts" }), dens = true, ri = -1, timer = null, play;
    var picks = h("div", { "class": "fx-pick" }), presets = h("div", { "class": "fx-presets", role: "group", "aria-label": "Presets" });
    presets.appendChild(H.button("1 → 64, the worked example", function () { SEL.set("a", C.val(1), true); SEL.set("b", C.val(64)); }));
    presets.appendChild(H.button("1 → 2, all six lines", function () { SEL.set("a", C.val(1), true); SEL.set("b", C.val(2)); }));
    var dBtn = H.button("Brightness by route density", function () { dens = !dens; dBtn.setAttribute("aria-pressed", String(dens)); paint(); }); dBtn.setAttribute("aria-pressed", "true");
    var next = H.button("Next route", function () { stop(); step(); }), back = H.button("Previous route", function () { stop(); ri = ri - 1; if (ri < -1) ri = C.factorial(C.hamming(SEL.get("a"), SEL.get("b"))) - 1; paint(); });
    /* the standard transport (silent: the essay gives this figure no sound); Play lights every route in turn */
    play = ctx.reduce.matches ? null : root.HCS_AUDIO.transport(body, { label: "Play every route", title: "Play every route, one at a time", sound: false,
      onPlay: function () { step(); timer = setInterval(step, 1100); }, onStop: function () { stop(); } });
    function stop() { if (timer) clearInterval(timer); timer = null; if (play) play.set(false); }
    function step() { var n = C.factorial(C.hamming(SEL.get("a"), SEL.get("b"))); ri = (ri + 1) % n; paint(); ctx.say("Route " + (ri + 1) + " of " + n + "."); }
    cols(body, function (l) {
      lat = L.create(l, { mapping: ctx.params().map === "A" ? "A" : "B", tint: true, label: "The " + N.displayCube + " showing the transition cloud, brighter where more routes pass." });
      bar = lat.toolbar(l, { mapping: true, torus: true, tint: true, explode: true, onMapping: function () { paint(); } });
      lat.rest(true);
      var c = h("div", { "class": "fx-controls" }); c.appendChild(dBtn); if (!play) { c.appendChild(back); c.appendChild(next); } else { play.add(back); play.add(next); } l.appendChild(c);
    }, function (r) { r.appendChild(facts); r.appendChild(layers); });
    body.insertBefore(picks, body.firstChild); body.insertBefore(presets, body.firstChild);
    U.picker(picks, { keys: [{ key: "a", label: "A" }, { key: "b", label: "B" }], ctx: ctx });
    U.guide(body, "<p>Choose A and B. The lattice lights A, B and every hexagram in their transition cloud. With <b>Brightness by route density</b> on, each cloud cell glows in proportion to how many of the <i>k</i>! shortest routes pass through it: <i>j</i>!(<i>k</i> − <i>j</i>)! for a cell <i>j</i> steps from A. The table counts the routes cell by cell and checks the formula. <b>Play</b>, at the top, lights one route at a time, slowed so that it can be followed.</p><p>Things to try: 1 → 64 (each of the six intermediate hexagrams lies on two routes); 1 → 2 (720, 120, 48, 36, 48, 120, 720).</p>");
    lat.on("hover", function (v) { if (v == null) return; var c = counts(); lat.readout.innerHTML += (c.at[v] != null ? " · on " + c.at[v] + " of " + c.n + " routes" : " · outside the cloud"); });
    lat.reserveExtra(" · on 720 of 720 routes");          /* the longest addition: the readout keeps its height */
    function counts() {
      var a = SEL.get("a"), b = SEL.get("b"), rts = C.routes(a, b), at = {};
      rts.forEach(function (r) { r.route.forEach(function (v) { at[v] = (at[v] || 0) + 1; }); });
      return { rts: rts, at: at, n: rts.length, k: C.hamming(a, b) };
    }
    function paint() {
      var a = SEL.get("a"), b = SEL.get("b"), c = counts(), spec = {}, max = c.n, cur = ri >= 0 ? c.rts[ri % c.n].route : [], ed = [];
      Object.keys(c.at).forEach(function (v) { spec[v] = { role: "cloud", level: dens ? [c.at[v], max] : C.LEVEL.full }; });
      spec[a] = { role: "start" }; spec[b] = { role: "dest" };
      if (a === b) spec[a] = { role: "start" };
      cur.forEach(function (v) { if (v !== a && v !== b) spec[v] = { role: "route" }; });
      for (var i = 0; i < cur.length - 1; i++) ed.push({ a: cur[i], b: cur[i + 1], rgb: C.RGB.route, w: 4 });
      lat.paint(spec); lat.edges(ed);
      var k = c.k, lay = [], byJ = {};
      Object.keys(c.at).forEach(function (v) { var j = C.hamming(a, +v); (byJ[j] = byJ[j] || []).push(+v); });
      var okAll = true, html = "<p class='fx-big'>" + U.short(a) + " → " + U.short(b) + ": distance " + k + ", " + c.n + " routes, a cloud of " + (1 << k) + ".</p>" +
        (ri >= 0 ? "<p>Route " + (ri % c.n + 1) + " of " + c.n + ": <b>" + cur.map(C.kw).join(" → ") + "</b></p>" : "") +
        "<table class='fx-table'><caption class='fx-cap'>Routes through each cell, by distance j from A</caption><thead><tr><th>j</th><th>Cells</th><th>Routes through each</th><th>j!(k − j)!</th><th>Layer total</th></tr></thead><tbody>";
      for (var j = 0; j <= k; j++) {
        var vs = byJ[j] || [], counted = vs.length ? c.at[vs[0]] : 0, formula = C.routeDensity(j, k), same = vs.every(function (v) { return c.at[v] === formula; });
        okAll = okAll && same && vs.length * formula === c.n;
        html += "<tr><td>" + j + "</td><td>" + vs.length + " (" + vs.map(C.kw).join(", ") + ")</td><td>" + counted + "</td><td>" + formula + "</td><td>" + vs.length * counted + "</td></tr>";
      }
      layers.innerHTML = html + "</tbody></table><p class='fx-cap'>" + (okAll ? "The counts equal j!(k − j)! and each layer adds up to k! = " + c.n + "." : "A count differs from the formula.") + "</p>";
      facts.innerHTML = "";
      ctx.setState({ a: C.kw(a), b: C.kw(b), map: lat.mapping() });
    }
    SEL.on(function () { ri = -1; stop(); paint(); });
    SEL.onHover(function (v) { lat.setHover(v); });
    lat.on("pick", function (v) { SEL.set(SEL.active, v, true); if (SEL.active === "a") SEL.active = "b"; SEL.emit(); });
    bar.el.addEventListener("click", function () { setTimeout(paint, 0); });
    paint();
    H.stopOnClose(body, function () { stop(); lat.stop(); });
  };

  /* ================================================================ I13. The King Wen sequence as a trajectory (4.4, Figure 13) */
  FIG.kingwen = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var KW = []; for (var n = 1; n <= 64; n++) KW.push(C.val(n));
    var seq = KW.slice(), idx = parseInt(ctx.params().s, 10) || 0, ms = 500, timer = null, shuffled = false, looking = false;
    var NUM = ctx.N;
    var lat, bar, facts = h("div", { "class": "fx-facts" }), chart = h("div", { "class": "kw-chart" }), gauge = h("div", { "class": "kw-gauge" }), stats = h("div", { "class": "fx-facts" });
    var play = null, speed = h("select", { "class": "fx-select", "aria-label": "Time for each cell" });
    [["1000", "1 s a cell"], ["500", "0.5 s a cell"], ["250", "0.25 s a cell"]].forEach(function (o) { speed.appendChild(h("option", { value: o[0] }, o[1])); }); speed.value = "500";
    speed.addEventListener("change", function () { ms = +speed.value; if (timer) { stop(); start(); } });
    var prev = H.button("Previous", function () { stop(); go(idx - 1); }), next = H.button("Next", function () { stop(); go(idx + 1); });
    function start() { if (play) play.set(true); if (idx >= 63) go(0); timer = setInterval(function () { if (idx >= 63) { stop(); return; } go(idx + 1); }, ms); }
    function stop() { if (timer) clearInterval(timer); timer = null; if (play) play.set(false); }
    /* the standard transport (silent: the essay gives this figure no sound), with the speed beside Play */
    if (!ctx.reduce.matches) { play = root.HCS_AUDIO.transport(body, { label: "Play the sequence", sound: false, onPlay: function () { start(); }, onStop: function () { stop(); } }); }
    var shuf = H.button("Show a shuffle", function () {
      stop(); var pairs = []; for (var i = 0; i < 32; i++) pairs.push([KW[2 * i], KW[2 * i + 1]]);
      for (i = 31; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pairs[i]; pairs[i] = pairs[j]; pairs[j] = t; }
      seq = []; pairs.forEach(function (p) { seq.push(p[0], p[1]); }); shuffled = true; idx = 0; draw();
    });
    var orig = H.button("The King Wen sequence", function () { stop(); seq = KW.slice(); shuffled = false; idx = 0; draw(); });
    var lookBtn = H.button("The price of looking", function () { looking = !looking; lookBtn.setAttribute("aria-pressed", String(looking)); drawStats(); }); lookBtn.setAttribute("aria-pressed", "false");
    cols(body, function (l) {
      lat = L.create(l, { mapping: ctx.params().map === "A" ? "A" : "B", tint: true, label: "The " + N.displayCube + " with the walk of the sequence, one cell lit at a time." });
      bar = lat.toolbar(l, { mapping: true, torus: true, tint: true, onMapping: function () { draw(); } });
      lat.rest(true);
      var c = h("div", { "class": "fx-controls" }); if (play) { play.add(prev); play.add(next); play.add(speed); } else { c.appendChild(prev); c.appendChild(next); c.appendChild(speed); } if (c.firstChild) l.appendChild(c);
      var c2 = h("div", { "class": "fx-controls" }); c2.appendChild(orig); c2.appendChild(shuf); l.appendChild(c2);
    }, function (r) { r.appendChild(facts); r.appendChild(chart); });
    body.appendChild(stats); body.appendChild(gauge);
    var c3 = h("div", { "class": "fx-controls" }); c3.appendChild(lookBtn); body.appendChild(c3);
    U.guide(body, "<p>Play lights the sequence one cell at a time, as the " + N.displayCube + " would. The path is drawn as it goes: amber for a step within a pair (an inversion or a complement), blue for a step from one pair to the next. The charts below count each step; click a bar to jump to it.</p><p>The test is the one section 4.4 states, drawn from the essay's own values, with King Wen's 211 marked. No shuffling runs in the page except the single button, <b>Show a shuffle</b>, which draws one reordering of the 32 pairs as an example and is never a statistic. <b>The price of looking</b> adds the caution about choosing the test after looking.</p>");
    function dists(s) { var out = []; for (var i = 0; i < 63; i++) out.push(C.hamming(s[i], s[i + 1])); return out; }
    function latsteps(s, m) { var pos = posFor(m), out = []; for (var i = 0; i < 63; i++) out.push(C.manhattan(pos(s[i]), pos(s[i + 1]))); return out; }
    function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
    function tally(list) { var t = {}; list.forEach(function (x) { t[x] = (t[x] || 0) + 1; }); return t; }
    function fmt(t) { return Object.keys(t).sort().map(function (k) { return k + ": " + t[k]; }).join(", "); }
    function go(i) { idx = Math.max(0, Math.min(63, i)); draw(true); }
    function barsSvg(vals, kinds, maxV, title, cur) {
      var W = 640, Hh = 90, bw = W / 63, svg = U.s("svg", { viewBox: "0 0 " + W + " " + (Hh + 22), "class": "kw-bars", role: "img", "aria-label": title });
      vals.forEach(function (v, i) {
        var hh = v / maxV * Hh, x = i * bw, g = U.s("g", { "class": "kw-bar" + (i === cur ? " is-on" : ""), "data-i": i + 1, tabindex: "-1" }, svg);
        U.s("rect", { x: x + 1, y: Hh - hh, width: bw - 2, height: Math.max(hh, 0.5), fill: kinds[i] ? "var(--yang)" : "var(--up)" }, g);
        U.s("rect", { x: x, y: 0, width: bw, height: Hh, fill: "transparent" }, g);
        var tt = U.s("title", null, g); tt.textContent = "Step " + (i + 1) + ": " + C.kw(seq[i]) + " to " + C.kw(seq[i + 1]) + ", " + v;
      });
      var t = U.s("text", { x: 2, y: Hh + 18, "class": "axis-p" }, svg); t.textContent = title;
      return svg;
    }
    function draw(announce) {
      var m = lat.mapping(), pos = posFor(m), a = seq[idx], spec = {}, ed = [];
      for (var i = 0; i <= idx; i++) spec[seq[i]] = { role: "cloud", level: C.LEVEL.cloud };
      spec[a] = { role: "route" };
      for (i = 0; i < idx; i++) {
        var within = !shuffled ? i % 2 === 0 : i % 2 === 0;
        ed.push({ a: seq[i], b: seq[i + 1], rgb: (i % 2 === 0) ? AMBER : C.RGB.dest, w: 2, a_: 0.9 });
      }
      lat.paint(spec); lat.edges(ed.map(function (e) { return { a: e.a, b: e.b, rgb: e.rgb, w: e.w }; }));
      var kinds = []; for (i = 0; i < 63; i++) kinds.push(i % 2 === 0);
      var d = dists(seq), ls = latsteps(seq, m);
      chart.innerHTML = ""; chart.appendChild(barsSvg(d, kinds, 6, "Distance in lines, step by step (amber: within a pair; blue: between pairs)", idx - 1));
      chart.appendChild(barsSvg(ls, kinds, 9, "Steps between cells under mapping " + m + " (solid lattice)", idx - 1));
      Array.prototype.forEach.call(chart.querySelectorAll(".kw-bar"), function (g) { g.addEventListener("click", function () { stop(); go(+g.getAttribute("data-i")); }); });
      var step = idx > 0 ? "Step " + idx + " of 63: " + C.kw(seq[idx - 1]) + " to " + C.kw(a) + ", " + d[idx - 1] + " lines (" + (idx % 2 === 1 ? "within a pair" : "between pairs") + ")." : "At the start, hexagram " + C.kw(a) + ".";
      facts.innerHTML = "<p class='fx-big'>" + (shuffled ? "One reordering of the pairs (an example, not a statistic). " : "") + U.label(a) + "</p><p>" + step + "</p>" + (idx > 0 ? "<p>On the " + (m === "B" ? "solid lattice under mapping B" : "lattice under mapping A") + " the move takes " + ls[idx - 1] + " steps.</p>" : "");
      if (announce) ctx.say(step + " " + U.words(a));
      drawStats();
      ctx.setState({ s: idx || "", map: m });
    }
    function drawStats() {
      var NUMS = ctx.N, d = dists(seq), within = tally(d.filter(function (x, i) { return i % 2 === 0; })), between = tally(d.filter(function (x, i) { return i % 2 === 1; }));
      var tor = sum(d), la = sum(latsteps(seq, "A")), lb = sum(latsteps(seq, "B")), longer = latsteps(seq, "B").filter(function (x, i) { return x > d[i]; }).length;
      function eq(t, e) { return JSON.stringify(Object.keys(t).sort().map(function (k) { return [k, t[k]]; })) === JSON.stringify(Object.keys(e).sort().map(function (k) { return [k, e[k]]; })); }
      var html = "<table class='fx-table'><thead><tr><th></th><th>Computed here</th>" + (shuffled ? "" : "<th>The essay</th>") + "</tr></thead><tbody>";
      function row(name, mine, theirs) { html += "<tr><td>" + name + "</td><td>" + mine + "</td>" + (shuffled ? "" : "<td>" + theirs + (String(mine) === String(theirs) ? " <span class='ok'>✓</span>" : " <span class='bad'>✗</span>") + "</td>") + "</tr>"; }
      row("Distances within pairs", fmt(within), fmt(NUMS.kw_within_pair_distances));
      row("Distances between pairs", fmt(between), fmt(NUMS.kw_between_pair_distances));
      row("Length on the torus (lines changed)", tor, NUMS.kw_torus_length);
      row("Length on the lattice, mapping A", la, NUMS.kw_grid_length_mapA);
      row("Length on the lattice, mapping B", lb, NUMS.kw_grid_length_mapB);
      row("Steps longer on the lattice B than in lines", longer + " of 63", NUMS.kw_mapB_steps_longer_than_distance + " of 63");
      stats.innerHTML = html + "</tbody></table><p class='fx-cap'>" + (shuffled ? "These are for the one reordering shown." : "") + "</p>";
      var mu = NUMS.kw_torus_length_pairs_kept[0], sd = NUMS.kw_torus_length_pairs_kept[1], lo = 195, hi = 236, W = 640, X = function (v) { return 24 + (v - lo) / (hi - lo) * (W - 48); };
      var svg = U.s("svg", { viewBox: "0 0 " + W + " 110", "class": "kw-gauge-svg", role: "img", "aria-label": "Torus length of orderings that keep the pairs: mean " + mu + ", standard deviation " + sd + "; King Wen is " + NUMS.kw_torus_length + "." });
      U.s("rect", { x: X(mu - 2 * sd), y: 34, width: X(mu + 2 * sd) - X(mu - 2 * sd), height: 22, fill: "var(--in-shade)" }, svg);
      U.s("rect", { x: X(mu - sd), y: 30, width: X(mu + sd) - X(mu - sd), height: 22, fill: "var(--in-shade)" }, svg);
      U.s("line", { x1: 24, x2: W - 24, y1: 41, y2: 41, stroke: "var(--ink-2)", "stroke-width": 1 }, svg);
      [[mu, "mean " + mu], [mu - sd, "−1 sd"], [mu + sd, "+1 sd"], [mu - 2 * sd, "−2 sd"], [mu + 2 * sd, "+2 sd"]].forEach(function (t) {
        U.s("line", { x1: X(t[0]), x2: X(t[0]), y1: 34, y2: 48, stroke: "var(--ink)", "stroke-width": t[1].indexOf("mean") === 0 ? 2 : 1 }, svg);
        var x = U.s("text", { x: X(t[0]), y: 72, "text-anchor": "middle", "class": "axis-p" }, svg); x.textContent = t[1];
      });
      var kwx = X(NUMS.kw_torus_length); U.s("path", { d: "M" + kwx + " 26 l-6 -14 h12 z", fill: "var(--yang)", stroke: "var(--ink)" }, svg);
      var kt = U.s("text", { x: kwx, y: 9, "text-anchor": "middle", "class": "axis-t" }, svg); kt.textContent = "King Wen " + NUMS.kw_torus_length;
      if (shuffled) { var sx = X(Math.max(lo, Math.min(hi, tor))); U.s("path", { d: "M" + sx + " 60 l-6 14 h12 z", fill: "var(--up)", stroke: "var(--ink)" }, svg); var st = U.s("text", { x: sx, y: 92, "text-anchor": "middle", "class": "axis-p" }, svg); st.textContent = "this reordering " + tor; }
      gauge.innerHTML = ""; gauge.appendChild(h("p", { "class": "fx-cap" }, "On the torus a step's length is its number of changing lines. Orderings of the 32 pairs, pairs kept intact: mean " + mu + ", standard deviation " + sd + ". King Wen's path, " + NUMS.kw_torus_length + ", is shorter than about " + Math.round(NUMS.kw_torus_share_shorter_pairs_kept * 100) + " in 100 of them. The least any ordering that keeps the pairs can have is " + NUMS.kw_torus_length_min_pairs_kept_bound + "; a Gray-code ordering of the sixty-four has 63."));
      gauge.appendChild(svg);
      gauge.appendChild(h("p", { "class": "fx-cap" }, "The scale shows the mean and bands of one and two standard deviations; the shape of the distribution is not drawn. About " + Math.round(NUMS.kw_null_pairs_shuffled_p_no5 * 100) + " orderings in 100 that keep the pairs have no five-line step between pairs, as the King Wen sequence has none." +
        (looking ? " The test was chosen after looking: had any distance from one to five been the one noticed missing, about " + Math.round(NUMS.kw_null_pairs_shuffled_p_some_distance_1to5_absent * 100) + " orderings in 100 that keep the pairs would lack at least one of them." : "")));
    }
    SEL.onHover(function (v) { lat.setHover(v); });
    bar.el.addEventListener("click", function () { setTimeout(draw, 0); });
    draw();
    H.stopOnClose(body, function () { stop(); lat.stop(); });
  };

  /* ================================================================ I21. Appendix A as a living table */
  FIG.table = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var rows = C.TABLE().map(function (r) { return { r: r, v: r.value, ia: r.inversionKw, ca: r.complementKw, na: r.nuclearKw }; });
    var key = "kw", dir = 1, lowF = "", upF = "", q = "";
    var bar = h("div", { "class": "fx-controls" }), lo = h("select", { "class": "fx-select", "aria-label": "Lower trigram" }), up = h("select", { "class": "fx-select", "aria-label": "Upper trigram" });
    [lo, up].forEach(function (s, i) { s.appendChild(h("option", { value: "" }, (i ? "Any upper trigram" : "Any lower trigram"))); N.trigram.forEach(function (t, k) { s.appendChild(h("option", { value: t }, t)); }); });
    var search = h("input", { type: "search", "class": "num fx-search", placeholder: "Name or number", "aria-label": "Search by name or number" });
    var count = h("span", { "class": "fx-cap", "aria-live": "polite" });
    bar.appendChild(lo); bar.appendChild(up); bar.appendChild(search); bar.appendChild(count);
    var tw = h("div", { "class": "table-wrap fx-bigtable" }); body.appendChild(bar); body.appendChild(tw);
    U.guide(body, "<p>All 64 rows of Appendix A, rebuilt from the deposited table. Click a column heading to sort; filter by lower or upper trigram, or search by name or number. Hover or focus a row to light its cell on any open lattice; click a row to set A, or hold Shift to set B. Press Enter on a focused row to set A, Shift and Enter to set B.</p>");
    var COLS = [["kw", "KW"], ["pinyin", "Name"], ["lines", "Lines"], ["value", "Value"], ["lower", "Lower"], ["upper", "Upper"], ["posA", "A"], ["posB", "B"], ["inversionKw", "Inversion"], ["complementKw", "Complement"], ["nuclearKw", "Nuclear"]];
    function cmp(a, b) { var x = a.r[key], y = b.r[key]; return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * dir || a.r.kw - b.r.kw; }
    function draw() {
      var list = rows.filter(function (x) {
        return (!lowF || x.r.lower === lowF) && (!upF || x.r.upper === upF) &&
          (!q || String(x.r.kw) === q || (x.r.pinyin + " " + x.r.unicodeName).toLowerCase().indexOf(q.toLowerCase()) >= 0);
      }).sort(cmp);
      var html = "<table class='fx-table'><thead><tr>" + COLS.map(function (c) {
        return "<th aria-sort='" + (key === c[0] ? (dir > 0 ? "ascending" : "descending") : "none") + "'><button type='button' class='fx-sort' data-k='" + c[0] + "'>" + c[1] + (key === c[0] ? (dir > 0 ? " ▲" : " ▼") : "") + "</button></th>";
      }).join("") + "</tr></thead><tbody>" + list.map(function (x) {
        var r = x.r; return "<tr tabindex='0' data-v='" + x.v + "'><td>" + r.kw + "</td><td><i>" + U.esc(r.pinyin) + "</i> <span class='fx-cap'>" + U.esc(r.unicodeName) + "</span></td><td class='mono'>" + r.lines + "</td><td>" + r.value + "</td><td>" + U.esc(r.lower) + "</td><td>" + U.esc(r.upper) + "</td><td class='mono'>" + r.posA + "</td><td class='mono'>" + r.posB + "</td><td>" + r.inversionKw + "</td><td>" + r.complementKw + "</td><td>" + r.nuclearKw + "</td></tr>";
      }).join("") + "</tbody></table>";
      tw.innerHTML = html; count.textContent = list.length + " of 64 shown";
      Array.prototype.forEach.call(tw.querySelectorAll(".fx-sort"), function (b) { b.addEventListener("click", function () { var k = b.getAttribute("data-k"); if (key === k) dir = -dir; else { key = k; dir = 1; } draw(); }); });
      Array.prototype.forEach.call(tw.querySelectorAll("tbody tr"), function (tr) {
        var v = +tr.getAttribute("data-v");
        tr.addEventListener("mouseenter", function () { SEL.hover(v); }); tr.addEventListener("mouseleave", function () { SEL.hover(null); });
        tr.addEventListener("focus", function () { SEL.hover(v); }); tr.addEventListener("blur", function () { SEL.hover(null); });
        function pick(shift) { var k = shift ? "b" : "a"; SEL.active = k; SEL.set(k, v); ctx.say((shift ? "B" : "A") + ": " + U.words(v)); }
        tr.addEventListener("click", function (e) { pick(e.shiftKey); });
        tr.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); pick(e.shiftKey); } });
      });
    }
    lo.addEventListener("change", function () { lowF = lo.value; draw(); }); up.addEventListener("change", function () { upF = up.value; draw(); });
    search.addEventListener("input", function () { q = search.value.trim(); draw(); });
    draw();
  };
})(this);
