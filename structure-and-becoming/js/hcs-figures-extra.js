/* Structure and Becoming, guided edition: the remaining figures (BRIEF.md section 3).
   Step 6 holds I1 (a reading and the passage it leaves out), I2 (the symbolic cube's pairing and its repair), I6 (casting
   probabilities), I19 (two faults, found and fixed) and I20 (the rebuild test, run in your browser). Each computes with
   hcs-core.js and hcs-state.js and adds no claim; every value the essay states is recomputed and shown beside the essay's own. */
(function (root) {
  "use strict";
  var FIG = root.HCS_FIGURES = root.HCS_FIGURES || {}, U = root.HCS_UI, H = root.HCS_FIGHELP, C, N, SEL;
  function boot() { U.init(); C = root.HCS; N = root.HCS_NAMES; SEL = U.SEL; }
  function h() { return U.h.apply(null, arguments); }
  function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function yes(b) { return b ? "<span class='ok'>✓</span>" : "<span class='bad'>✗</span>"; }
  function seg(label, items, get, set) {
    var g = h("div", { "class": "hp-seg", role: "group", "aria-label": label }), bs = [];
    items.forEach(function (it) { var b = H.button(it[1], function () { set(it[0]); sync(); }); g.appendChild(b); bs.push([it[0], b]); });
    function sync() { bs.forEach(function (x) { x[1].setAttribute("aria-pressed", String(get() === x[0])); }); }
    sync(); g.sync = sync; return g;
  }

  /* ================================================================ I1. A reading, and the passage it leaves out (1, 3.4, Table 2, C.2) */
  /* One line of a cast: three operations, as section 3.4 describes them; the browser's random numbers (the only non-seeded draw). */
  function castLine(method, rnd) {
    rnd = rnd || Math.random;
    var a, b, c;
    if (method === "coins") { a = rnd() < 0.5 ? 2 : 3; b = rnd() < 0.5 ? 2 : 3; c = rnd() < 0.5 ? 2 : 3; }
    else { a = rnd() < 0.75 ? 3 : 2; b = rnd() < 0.5 ? 2 : 3; c = rnd() < 0.5 ? 2 : 3; }     /* yarrow: the first operation is biased, the others even */
    return { ops: [a, b, c], value: a + b + c };
  }
  FIG.reading = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var method = ctx.params().method === "yarrow" ? "yarrow" : "coins", lines = [], revealed = false, graph, entered = false;
    var main = h("div", { "class": "fx-cols fx-cols-wide" }), lc = h("div", { "class": "fx-col" }), rc = h("div", { "class": "fx-col" });
    var list = h("ol", { "class": "rd-lines" }), result = h("div", { "class": "fx-facts" }), passage = h("div", { "class": "fx-facts" }), gbox = h("div");
    lc.appendChild(list); rc.appendChild(result); rc.appendChild(passage); rc.appendChild(gbox); main.appendChild(lc); main.appendChild(rc);
    var mseg = seg("Method", [["coins", "Three coins"], ["yarrow", "Yarrow stalks"]], function () { return method; }, function (m) { method = m; lines = []; revealed = false; draw(); });
    var one = H.button("Cast one line", function () { if (lines.length < 6) { lines.push(castLine(method)); entered = false; draw(true); } }), all = H.button("Cast all", function () { lines = []; for (var i = 0; i < 6; i++) lines.push(castLine(method)); entered = false; draw(true); });
    var clear = H.button("Clear", function () { lines = []; revealed = false; draw(); });
    var worked = H.button("9, 7, 9, 7, 9, 7", function () { setValues([9, 7, 9, 7, 9, 7]); });
    var inp = h("input", { type: "text", "class": "num rd-input", "aria-label": "Enter a cast: six values, from line 1 upwards", placeholder: "9 7 9 7 9 7", size: 14 }), go = H.button("Enter this cast", function () {
      var v = inp.value.split(/[^6-9]+/).filter(Boolean).map(Number); if (v.length === 6) setValues(v); else ctx.say("Enter six values, each 6, 7, 8 or 9.");
    });
    var reveal = H.button("Reveal the passage", function () { revealed = true; draw(true); });
    var bar = h("div", { "class": "fx-controls" }); bar.appendChild(mseg); bar.appendChild(one); bar.appendChild(all); bar.appendChild(clear); bar.appendChild(worked);
    var bar2 = h("div", { "class": "fx-controls" }); bar2.appendChild(inp); bar2.appendChild(go); bar2.appendChild(reveal);
    body.appendChild(bar); body.appendChild(bar2); body.appendChild(main);
    body.appendChild(h("p", { "class": "fx-cap" }, "This is the one place in the edition where an unseeded random number is drawn, by the browser, to make a cast. It gives no reading: the essay leaves the meaning of a hexagram and of its lines to the tradition (section 1.4)."));
    U.guide(body, "<p>Cast a line at a time or all six, by coins or by yarrow stalks. Each line is the sum of three operations: with coins, three throws of 2 or 3; with yarrow, a first operation that gives 3 with probability 3/4 and 2 with 1/4, then two even ones. The six values (6, 7, 8 or 9) give the first hexagram; the changing lines (6 and 9) are turned over to give the second.</p><p><b>Reveal the passage</b> shows what the reading leaves out: every hexagram on a shortest route between the two, and the routes. Or type a cast, such as 9, 7, 9, 7, 9, 7, the worked example.</p>");
    function setValues(v) { lines = v.map(function (x) { return { ops: null, value: x }; }); entered = true; draw(true); }
    function hexOf(vals, second) { var v = 0; vals.forEach(function (x, i) { var yang = x === 7 || x === 9; if (second && (x === 6 || x === 9)) yang = !yang; if (yang) v |= 1 << i; }); return v; }
    function draw(announce) {
      var done = lines.length === 6, html = "";
      lines.forEach(function (l, i) { html += "<li>Line " + (i + 1) + ": " + (l.ops ? l.ops.join(" + ") + " = " : "") + "<b>" + l.value + "</b> (" + (l.value === 7 || l.value === 9 ? "yang" : "yin") + (l.value === 6 || l.value === 9 ? ", changing" : ", stable") + ")</li>"; });
      list.innerHTML = html || "<li class='fx-cap'>No line cast yet.</li>"; list.className = "rd-lines";
      if (!done) { result.innerHTML = lines.length ? "<p class='fx-cap'>" + lines.length + " of 6 lines cast.</p>" : ""; passage.innerHTML = ""; gbox.innerHTML = ""; reveal.disabled = true; return; }
      var vals = lines.map(function (l) { return l.value; }), a = hexOf(vals, false), b = hexOf(vals, true), ch = []; vals.forEach(function (x, i) { if (x === 6 || x === 9) ch.push(i + 1); });
      result.innerHTML = "<p class='fx-big'>" + U.label(a) + "</p><div class='fx-pair-glyphs'></div><p>" + (ch.length ? "Changing " + (ch.length === 1 ? "line " : "lines ") + ch.join(", ") + ", becoming:" : "No line changes.") + "</p><p class='fx-big'>" + U.label(b) + "</p>";
      var g = result.querySelector(".fx-pair-glyphs"); g.appendChild(U.glyph(a, { w: 56, lh: 6, gap: 5, colour: "state", numbers: true, changing: ch })); g.appendChild(U.glyph(b, { w: 56, lh: 6, gap: 5, colour: "state", numbers: true }));
      reveal.disabled = false; passage.innerHTML = ""; gbox.innerHTML = "";
      if (revealed) {
        var k = C.hamming(a, b), rts = C.routes(a, b), cl = C.cloud(a, b);
        passage.innerHTML = "<p class='fx-big'>The passage the reading leaves out</p><p>Distance <i>k</i> = <b>" + k + "</b>: <b>" + C.factorial(k) + "</b> shortest routes through a cloud of <b>" + (1 << k) + "</b> hexagrams: " + cl.map(C.kw).join(", ") + ".</p>";
        graph = U.q6(gbox, {}); graph.update({ a: a, b: b, cloud: cl, route: rts[0].route, density: k > 1 ? U.routeDensity(a, b) : null });
      }
      if (announce) ctx.say("First hexagram " + C.kw(a) + ", second hexagram " + C.kw(b) + (ch.length ? ", changing lines " + ch.join(", ") : "") + ".");
      ctx.setState({ method: method, cast: vals.join("") });
    }
    var q = ctx.params().cast; if (q && /^[6-9]{6}$/.test(q)) setValues(q.split("").map(Number));
    body.__sample = function (m, n) { var c = { 6: 0, 7: 0, 8: 0, 9: 0 }; for (var i = 0; i < n; i++) c[castLine(m).value]++; return c; };
    body.__state = function () { return { lines: lines.slice(), method: method }; };
    draw();
  };

  /* ================================================================ I2. The symbolic cube's pairing, and its repair (2.2, Figure 3, D12) */
  FIG.neck = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var rule = "repaired", whole = false, hover = null, ROOTS = C.ROOTS, PC = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
    var cells = h("div", { "class": "nk-grid", role: "grid", "aria-label": "The all-fourths neck: strings from the bottom, frets from the left" }), facts = h("div", { "class": "fx-facts" }), checks = h("div", { "class": "fx-facts" });
    var rseg = seg("Rule", [["orig", "The early pairing (a fifth above)"], ["alt", "The alternation along each string"], ["repaired", "The repaired rule"]], function () { return rule; }, function (r) { rule = r; draw(); });
    var wbtn = H.button("Show the whole neck", function () { whole = !whole; wbtn.setAttribute("aria-pressed", String(whole)); draw(); }); wbtn.setAttribute("aria-pressed", "false");
    var bar = h("div", { "class": "fx-controls" }); bar.appendChild(rseg); bar.appendChild(wbtn);
    body.appendChild(bar); body.appendChild(cells); body.appendChild(facts); body.appendChild(checks);
    body.appendChild(h("p", { "class": "fx-cap" }, "A record of the early model (decision D12). Nothing in the set depends on this pairing, the folded face or propagation."));
    U.guide(body, "<p>The all-fourths neck: six strings, E2 A2 D3 G3 C4 F4, and frets 0 to 5. The window of Figure 3 is the three strings and three frets from E2. Choose a rule, then hover, tap or focus a pad to see its partner.</p><p><b>The early pairing</b> pairs each pitch class with the next on the circle of fifths, which is one cycle of twelve, not pairs: apply it twice and you do not return. <b>The alternation</b> marks outside and inside along each string, starting outside at every string's first position. <b>The repaired rule</b> pairs each even pitch class with the one a fifth above and each odd one with the one a fifth below; it is its own inverse, and it is the parity of the pitch class, so the alternation and the pairing are one rule.</p>");
    function midi(s, f) { return ROOTS[s] + f; }
    function parityOut(m) { return m % 2 === 0; }
    function partner(pc) { return pc % 2 === 0 ? (pc + 7) % 12 : (pc + 5) % 12; }                 /* the repaired rule: an even class with the class a fifth above, an odd one with the class a fifth below */
    function outside(s, f) {
      if (rule === "repaired") return parityOut(midi(s, f));
      if (rule === "alt") return f % 2 === 0;                                                      /* outside first on every string */
      return null;
    }
    function draw() {
      var S = whole ? 6 : 3, F = whole ? 6 : 3, html = "";
      cells.style.setProperty("--nk-cols", F); cells.innerHTML = "";
      for (var s = S - 1; s >= 0; s--) for (var f = 0; f < F; f++) {
        var m = midi(s, f), out = outside(s, f), pc = m % 12, b = h("button", { type: "button", "class": "nk-pad" + (out === true ? " is-out" : out === false ? " is-in" : "") + (hover != null && partnerSet(hover).indexOf(pc) >= 0 ? " is-partner" : "") + (hover === pc ? " is-hover" : ""), "data-pc": pc, "data-s": s, "data-f": f,
          "aria-label": C.noteName(m) + (out === true ? ", outside" : out === false ? ", inside" : "") + ", string " + (s + 1) + ", fret " + f }, "<b>" + C.noteName(m) + "</b><span>" + (out === true ? "outside" : out === false ? "inside" : "") + "</span>");
        (function (b, pc) { var on = function () { hover = pc; describe(pc); markPartners(); }; b.addEventListener("mouseenter", on); b.addEventListener("focus", on); b.addEventListener("click", on); b.addEventListener("mouseleave", function () { hover = null; facts.innerHTML = idleHtml(); markPartners(); }); })(b, pc);
        cells.appendChild(b);
      }
      drawChecks();
    }
    function partnerSet(pc) { return rule === "orig" ? [(pc + 7) % 12, (pc + 5) % 12] : rule === "repaired" ? [partner(pc)] : []; }
    function markPartners() { Array.prototype.forEach.call(cells.querySelectorAll(".nk-pad"), function (b) { var pc = +b.getAttribute("data-pc"); b.classList.toggle("is-partner", hover != null && partnerSet(hover).indexOf(pc) >= 0); b.classList.toggle("is-hover", hover === pc); }); }
    /* The readout keeps the height of its longest text (every pitch class under every rule), so that nothing below moves. */
    var IDLE = "Point at a pad, tap it or focus it to see its partner.";
    function idleHtml() { return "<p class='fx-big'>" + IDLE + "</p>"; }
    function describe(pc) { var t = textFor(pc, rule); facts.innerHTML = "<p class='fx-big'>" + U.esc(t) + "</p>"; ctx.say(t); }
    function allTexts() { var out = [idleHtml()]; ["orig", "alt", "repaired"].forEach(function (r) { for (var i = 0; i < 12; i++) out.push("<p class='fx-big'>" + U.esc(textFor(i, r)) + "</p>"); }); return out; }
    function textFor(pc, rule) {
      var t;
      if (rule === "orig") { var f1 = (pc + 7) % 12, f2 = (f1 + 7) % 12; t = PC[pc] + " is paired with " + PC[f1] + " (a fifth above), but " + PC[f1] + " is paired with " + PC[f2] + ", not back with " + PC[pc] + ": applied twice the rule adds fourteen semitones, not zero. Each pitch class also has a neighbour a fifth below, " + PC[(pc + 5) % 12] + ": two neighbours, so it does not pair."; }
      else if (rule === "alt") t = PC[pc] + " is " + (pc % 2 === 0 ? "even" : "odd") + ". The alternation marks outside and inside along a string but says nothing of a partner; on a string whose open note is odd it starts at the wrong end of the parity rule.";
      else t = PC[pc] + " (" + (pc % 2 === 0 ? "even, outside" : "odd, inside") + ") is paired with " + PC[partner(pc)] + ", a fifth " + (pc % 2 === 0 ? "above" : "below") + "; and " + PC[partner(pc)] + " is paired back with " + PC[partner(partner(pc))] + ".";
      return t;
    }
    function drawChecks() {
      var inv = true, par = true, board = true, pcs = {}, i, j, S = 6, F = 6;
      for (i = 0; i < 12; i++) if (partner(partner(i)) !== i || partner(i) === i) inv = false;
      var origInv = true; for (i = 0; i < 12; i++) if ((i + 14) % 12 !== i) origInv = false;
      for (i = 0; i < S; i++) for (j = 0; j < F; j++) {
        var m = midi(i, j), o = parityOut(m); pcs[m] = 1;
        if (o !== (partner(m % 12) % 2 === 1)) par = false;                                       /* an outside pitch's partner is odd, an inside pitch's partner is even */
        if (j + 1 < F && parityOut(midi(i, j + 1)) === o) board = false; if (i + 1 < S && parityOut(midi(i + 1, j)) === o) board = false;
      }
      var win = []; for (i = 0; i < 3; i++) { var r = []; for (j = 0; j < 3; j++) r.push(parityOut(midi(i, j))); win.push(r); }
      checks.innerHTML = "<table class='fx-table'><caption class='fx-cap'>Computed in your browser, from the tuning E2 A2 D3 G3 C4 F4</caption><tbody>" +
        "<tr><td>The early rule, <i>x</i> + 7, applied twice returns each pitch class</td><td>" + (origInv ? yes(true) : "no: it adds 14 semitones, not 0") + "</td></tr>" +
        "<tr><td>The repaired rule is an involution on the twelve pitch classes</td><td>" + yes(inv) + "</td></tr>" +
        "<tr><td>Its outside pitches are the even ones (it is the parity rule)</td><td>" + yes(par) + "</td></tr>" +
        "<tr><td>The 6 × 6 neck is a checkerboard of outside and inside</td><td>" + yes(board) + "</td></tr>" +
        "<tr><td>The 6 × 6 window holds " + Object.keys(pcs).length + " different pitches</td><td>" + yes(Object.keys(pcs).length === ctx.N.six_by_six_distinct_pitches) + " (the essay: " + ctx.N.six_by_six_distinct_pitches + ")</td></tr>" +
        "<tr><td>The 3 × 3 window from E2 matches Figure 3</td><td>" + yes(eq(win, ctx.N.outside_cells_3x3_from_E2)) + "</td></tr></tbody></table>";
    }
    body.__checks = function () { return checks.innerText; };
    draw(); facts.innerHTML = idleHtml(); U.reserve(facts, allTexts);
  };

  /* ================================================================ I6. Casting probabilities (3.4, Table 2) */
  FIG.casting = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx); H.readParams(ctx, ["a", "b"]);
    var method = ctx.params().method === "coins" ? "coins" : "yarrow";
    var mseg = seg("Method", [["yarrow", "Yarrow stalks"], ["coins", "Three coins"]], function () { return method; }, function (m) { method = m; draw(); });
    var picks = h("div", { "class": "fx-pick" }), out = h("div", { "class": "fx-facts" }), bars = h("div", { "class": "cs-bars" }), tab = h("div", { "class": "table-wrap" });
    var presets = h("div", { "class": "fx-presets" }); presets.appendChild(H.button("The worked example, 1 → 64", function () { SEL.set("a", C.val(1), true); SEL.set("b", C.val(64)); }));
    var bar = h("div", { "class": "fx-controls" }); bar.appendChild(mseg);
    body.appendChild(bar); body.appendChild(presets); body.appendChild(picks); body.appendChild(out); body.appendChild(bars); body.appendChild(tab);
    U.picker(picks, { keys: [{ key: "a", label: "First" }, { key: "b", label: "Second" }], ctx: ctx });
    U.guide(body, "<p>Under both methods a line is yang with probability one half, so every first hexagram is equally likely. They differ in what happens next: with yarrow a yang line changes three times as often as a yin line (3/8 against 1/8); with coins every line changes with probability 1/4. The bars give the exact chance of each number of changing lines, over all 4,096 casts; below, the chance for the first hexagram you choose, and of the particular change from it to the second.</p><p>Things to try: hexagram 1 against hexagram 2 under yarrow; the worked example, 1 → 64.</p>");
    function pLine(yang, m) { return m === "coins" ? 0.25 : (yang ? 3 / 8 : 1 / 8); }
    function dist(a, m) {
      var p = [1, 0, 0, 0, 0, 0, 0];
      for (var i = 1; i <= 6; i++) { var q = pLine(C.line(a, i), m), n = [0, 0, 0, 0, 0, 0, 0]; for (var k = 0; k <= 6; k++) { n[k] += p[k] * (1 - q); if (k < 6) n[k + 1] += p[k] * q; } p = n; }
      return p;
    }
    function draw() {
      var a = SEL.get("a"), b = SEL.get("b"), d = dist(a, method), mean = d.reduce(function (s, x, k) { return s + x * k; }, 0), ex = C.changingLinesExact4096(), D = C.differing(a, b), pc = 1;
      for (var i = 1; i <= 6; i++) { var q = pLine(C.line(a, i), method); pc *= D.indexOf(i) >= 0 ? q : 1 - q; }
      var y = 0; for (i = 1; i <= 6; i++) y += C.line(a, i);
      out.innerHTML = "<p class='fx-big'>From " + U.short(a) + " under " + (method === "yarrow" ? "yarrow stalks" : "three coins") + ": on average <b>" + mean.toFixed(2) + "</b> lines change; no line changes in <b>" + d[0].toFixed(4) + "</b> of casts (about " + Math.round(d[0] * 100) + " in 100).</p>" +
        "<p>The change to " + U.short(b) + " (" + (D.length ? "lines " + D.join(", ") : "no line") + ", the others staying): <b>" + pc.toFixed(5) + "</b>, 1 in <b>" + (1 / pc).toFixed(1) + "</b>.</p>";
      var mx = Math.max.apply(null, d), html = "";
      html += "<div class='cs-title fx-cap'>Chance of each number of changing lines (exact, from the line probabilities; the essay's totals for a first hexagram chosen at random: " + ex.join(", ") + " in 4,096)</div>";
      d.forEach(function (x, k) { html += "<div class='cs-row'><span class='cs-k'>" + k + "</span><span class='cs-bar' style='width:" + (x / mx * 100).toFixed(1) + "%'></span><span class='cs-v'>" + x.toFixed(4) + "</span></div>"; });
      bars.innerHTML = html;
      var rows = [[6, "yin", "yes, becomes yang", "1/8", "1/16", "yin: 1/8"], [7, "yang", "no", "3/8", "5/16", "yang: 3/8"], [8, "yin", "no", "3/8", "7/16", "yin: 1/8"], [9, "yang", "yes, becomes yin", "1/8", "3/16", "yang: 3/8"]];
      tab.innerHTML = "<table class='fx-table'><caption class='fx-cap'>Table 2, recomputed from the operations</caption><thead><tr><th>Value</th><th>Line</th><th>Changing</th><th>Coins</th><th>Yarrow</th><th>Chance a line of this kind changes (yarrow)</th></tr></thead><tbody>" +
        rows.map(function (r) { return "<tr><td>" + r.join("</td><td>") + "</td></tr>"; }).join("") + "</tbody></table>";
      ctx.setState({ a: C.kw(a), b: C.kw(b), method: method });
    }
    body.__figures = function () { var a = SEL.get("a"), b = SEL.get("b"); function f(m) { var D = C.differing(a, b), pc = 1; for (var i = 1; i <= 6; i++) { var q = pLine(C.line(a, i), m); pc *= D.indexOf(i) >= 0 ? q : 1 - q; } return pc; } return { y: dist(a, "yarrow"), c: dist(a, "coins"), pYarrow: f("yarrow"), pCoins: f("coins") }; };
    SEL.on(function () { draw(); });
    draw();
  };

  /* ================================================================ I19. Two faults, found and fixed (7.2, C.11, Table C3) */
  var FAULTY = { 1: 4, 4: 1, 3: 6, 6: 3 };                                                         /* the prototype's trigram values: Thunder, Mountain, Lake and Wind reversed (7.2) */
  FIG.faults = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var tab = "canonical", lvl = 2, which = "old", result = null, busy = false, fixtures = (ctx.fixtures || {}).drawn || {};
    function linesOf(row, faulty) {
      var lo = N.trigram.indexOf(row.lower), up = N.trigram.indexOf(row.upper);
      if (faulty) { lo = FAULTY[lo] !== undefined ? FAULTY[lo] : lo; up = FAULTY[up] !== undefined ? FAULTY[up] : up; }
      return C.lineString(lo | (up << 3));
    }
    function inv(s) { return s.split("").reverse().join(""); }
    function comp(s) { return s.split("").map(function (c) { return c === "1" ? "0" : "1"; }).join(""); }
    var tbox = h("div", { "class": "fx-facts" }), ebox = h("div", { "class": "fx-facts" }), grid = h("div", { "class": "ft-grid" });
    var tseg = seg("Trigram table", [["prototype", "The prototype's table"], ["canonical", "The canonical table"]], function () { return tab; }, function (t) { tab = t; drawTable(); });
    var eseg = seg("Engine", [["old", "The prototype's engine (C.11)"], ["new", "The reference pressure engine"]], function () { return which; }, function (w) { which = w; drawEngine(); });
    var run = H.button("Run the enumeration", function () { runEnum(); }), status = h("span", { "class": "fx-cap" });
    var lvlSel = h("select", { "class": "fx-select", "aria-label": "Pressure level" }); for (var q = 0; q <= 10; q++) lvlSel.appendChild(h("option", { value: q }, "Level " + q)); lvlSel.value = String(lvl); lvlSel.addEventListener("change", function () { lvl = +lvlSel.value; drawEngine(); });
    var b1 = h("div", { "class": "fx-controls" }); b1.appendChild(tseg);
    var b2 = h("div", { "class": "fx-controls" }); b2.appendChild(eseg); b2.appendChild(lvlSel); b2.appendChild(run); b2.appendChild(status);
    body.appendChild(h("h4", { "class": "fx-h" }, "The trigram table")); body.appendChild(b1); body.appendChild(tbox);
    body.appendChild(h("h4", { "class": "fx-h" }, "The chance engine")); body.appendChild(b2); body.appendChild(ebox); body.appendChild(grid);
    body.appendChild(h("p", { "class": "fx-cap" }, "Both faults passed tests that asked whether the program was consistent and none that asked whether it was right (section 7.2)."));
    U.guide(body, "<p><b>The trigram table.</b> Switch between the prototype's table, which numbered " + [N.trigram[1], N.trigram[4], N.trigram[3], N.trigram[6]].join(", ") + " the wrong way round, and the canonical one. The pairing check of the King Wen sequence passes on both, as 7.2 explains, because turning those four trigrams over everywhere does not disturb it. The drawn-hexagram check, which compares ten hexagrams with the received text, passes only on the canonical table.</p><p><b>The chance engine.</b> <b>Run the enumeration</b> computes, in your browser, every cast set each engine can produce at each pressure level. Choose a level to see the 64 sets of changing lines, reached or not.</p>");
    function drawTable() {
      var faulty = tab === "prototype", T = C.TABLE(), changed = 0, rows = {}, pairsOk = 0;
      T.forEach(function (r) { var l = linesOf(r, faulty); rows[r.kw] = l; if (l !== r.lines) changed++; });
      for (var i = 1; i <= 64; i += 2) { var a = rows[i], b = rows[i + 1]; if (b === inv(a) || b === comp(a)) pairsOk++; }
      var drawn = Object.keys(fixtures), dOk = drawn.filter(function (k) { return rows[k] === fixtures[k]; }).length;
      tbox.innerHTML = "<p class='fx-big'>" + (faulty ? "The prototype's table: " + changed + " of 64 hexagrams are drawn with other lines, with the same names." : "The canonical table: every hexagram is drawn as in Appendix A.") + "</p>" +
        "<table class='fx-table'><tbody><tr><td>The King Wen pairing check (inversion, or complement where inversion leaves it unchanged)</td><td>" + pairsOk + " of 32 pairs " + yes(pairsOk === 32) + "</td></tr>" +
        "<tr><td>The drawn-hexagram check (" + drawn.join(", ") + ")</td><td>" + dOk + " of " + drawn.length + " " + yes(dOk === drawn.length) + "</td></tr></tbody></table>" +
        (faulty ? "<p class='fx-cap'>The sixteen hexagrams built only from the four trigrams that read the same either way up (" + [N.trigram[7], N.trigram[0], N.trigram[2], N.trigram[5]].join(", ") + ") are not affected: " + (64 - changed) + " are unchanged.</p>" : "");
      body.__table = { tab: tab, changed: changed, pairs: pairsOk, drawn: dOk, of: drawn.length };
    }
    /* the enumeration, in chunks so that the page stays responsive */
    function runEnum() {
      if (busy) return; busy = true; run.disabled = true; var t0 = performance.now();
      var oldSeen = new Uint8Array(1 << 24), seeds = [], oldReach = [], newReach = [], i, q, mk = function () { var a = []; for (var l = 0; l <= 10; l++) a.push(new Uint8Array(64)); return a; };
      oldReach = mk(); newReach = mk();
      var o = 0, qq = 0, step = 0, total = 8 * 10 + 7 * 11, job = [];
      for (o = 0; o < 8; o++) for (qq = 0; qq < 10; qq++) job.push(["old", o, qq]);
      for (o = 0; o < 7; o++) for (qq = 0; qq <= 10; qq++) job.push(["new", o, qq]);
      function maskOf(l) { var m = 0; l.forEach(function (x) { m |= 1 << (x - 1); }); return m; }
      function chunk() {
        var end = performance.now() + 25;
        while (step < job.length && performance.now() < end) {
          var j = job[step++], oo = j[1], q2 = j[2];
          if (j[0] === "old") { for (var t = 0; t < 65536; t++) { var sd = C.oldSeed(oo, q2, t); if (!oldSeen[sd]) { oldSeen[sd] = 1; seeds.push(sd); } } }
          else { for (var t2 = 0; t2 < 65536; t2++) { var s2 = C.seed(oo, q2, t2); newReach[q2][maskOf(C.pressureLines(s2, q2)) - 0] = 1; } }
        }
        status.textContent = "Enumerating… " + Math.round(step / job.length * 100) + " %";
        if (step < job.length) setTimeout(chunk, 0);
        else {
          for (var l = 0; l <= 10; l++) seeds.forEach(function (sd) { oldReach[l][maskOf(C.oldLines(sd, l))] = 1; });
          result = { distinct: seeds.length, old: oldReach, neu: newReach, ms: Math.round(performance.now() - t0) };
          busy = false; run.disabled = false; status.textContent = "Done in " + (result.ms / 1000).toFixed(1) + " s."; drawEngine(); body.__enum = result;
        }
      }
      chunk();
    }
    function drawEngine() {
      eseg.sync(); grid.innerHTML = ""; lvlSel.value = String(lvl);
      if (!result) { ebox.innerHTML = "<p class='fx-cap'>Press <b>Run the enumeration</b> (about a second or two). The prototype's engine has " + commas(ctx.N.engine_distinct_seeds) + " distinct seeds in the essay's count; the page counts them.</p>" + c3(); return; }
      var reach = which === "old" ? result.old : result.neu, gaps = [], cnt = 0, M = function (l) { return Math.min(6, Math.max(1, 1 + Math.floor(5 * l / 10))); };
      for (var l = 0; l <= 10; l++) { var miss = 0; for (var m = 1; m < 64; m++) { var size = C.popcount(m); if (size <= M(l) && !reach[l][m]) miss++; } if (miss) gaps.push(l); }
      for (var m2 = 1; m2 < 64; m2++) if (reach[lvl][m2]) cnt++;
      var single = []; for (var ln = 1; ln <= 6; ln++) if (reach[10][1 << (ln - 1)]) single.push(ln);
      ebox.innerHTML = "<p class='fx-big'>" + (which === "old" ? "The prototype's engine: " + commas(result.distinct) + " distinct seeds " + yes(result.distinct === ctx.N.engine_distinct_seeds) + " (the essay: " + commas(ctx.N.engine_distinct_seeds) + "); levels with sets it cannot reach: " + (gaps.join(", ") || "none") + " " + yes(eq(gaps, ctx.N.engine_pressures_with_unreachable_sets)) + "; at full pressure its single-line casts reach lines " + single.join(", ") + " " + yes(eq(single, ctx.N.engine_full_pressure_single_lines)) + "." : "The reference pressure engine: every allowed set reached at every level " + yes(gaps.length === 0) + " (levels with gaps: " + (gaps.join(", ") || "none") + "); at full pressure single-line casts reach lines " + single.join(", ") + ".") + "</p>" +
        "<p>At level " + lvl + " (at most " + M(lvl) + " changing " + (M(lvl) === 1 ? "line" : "lines") + "): " + cnt + " of the " + (function () { var n = 0; for (var m3 = 1; m3 < 64; m3++) if (C.popcount(m3) <= M(lvl)) n++; return n; })() + " allowed sets are reached.</p>" + c3();
      for (var s = 1; s < 64; s++) {
        var allowed = C.popcount(s) <= M(lvl), cell = h("div", { "class": "ft-cell" + (reach[lvl][s] ? " is-reached" : (allowed ? " is-gap" : " is-na")), title: "Lines " + C.differing(0, s).join(", ") + (reach[lvl][s] ? ": reached" : (allowed ? ": not reached" : ": above the level's maximum")) }, C.differing(0, s).join("")); grid.appendChild(cell);
      }
    }
    function c3() {
      var rows = ctx.essay.C3, okAll = rows.every(function (r) { var e5 = C.oldEngine(r.o, r.q, r.t, 5), e2 = C.oldEngine(r.o, r.q, r.t, 2), e10 = C.oldEngine(r.o, r.q, r.t, 10); return e5.seed === r.seed && eq(e2.lines, r.l2) && eq(e5.lines, r.l5) && eq(e10.lines, r.l10); });
      return "<p class='fx-cap'>Table C3: the prototype's engine reproduces all " + rows.length + " rows (seed, and lines at ℓ = 2, 5 and 10) " + yes(okAll) + ".</p>";
    }
    drawTable(); drawEngine();
    body.__runEnum = runEnum;
  };

  /* ================================================================ I20. The rebuild test, run in your browser (7.4, Table 8) */
  FIG.rebuild = function (body, ctx) {
    boot(); ctx = H.wrap(body, ctx);
    var RUN = root.HCS_RUN, STATE = root.HCS_STATE, T8 = ctx.essay.T8, NUMS = ctx.N, rowsEl = [], results = [], busy = false, own = null;
    var list = h("ol", { "class": "rb-list" }), bar = h("div", { "class": "fx-controls" }), status = h("p", { "class": "fx-big" }), prog = h("progress", { max: 100, value: 0, hidden: "" });
    T8.forEach(function (r, i) { var li = h("li", { "class": "rb-row" }, "<span class='rb-mark' aria-hidden='true'>○</span><div><b>" + (i + 1) + ".</b> " + md(r.check) + "<br><span class='fx-cap'>" + md(r.expected) + "</span></div>"); list.appendChild(li); rowsEl.push(li); });
    function md(s) { return U.esc(s).replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/\^(.+?)\^/g, "<sup>$1</sup>"); }
    var runB = H.button("Run the test", function () { runAll(true); }), noSweep = H.button("Run without the sweep (rows 15 to 17)", function () { runAll(false); });
    bar.appendChild(runB); bar.appendChild(noSweep); bar.appendChild(prog);
    var ownBox = h("details", { "class": "fx-details" }), ownTa = h("textarea", { "class": "rb-ta", rows: 8, "aria-label": "Your rebuild's outputs as JSON", spellcheck: "false" }), ownOut = h("div", { "class": "fx-facts" });
    ownBox.appendChild(h("summary", null, "Test your own rebuild")); ownBox.appendChild(h("p", { "class": "fx-cap" }, "Paste a JSON object of your implementation's outputs for the same inputs; the page compares it with Table 8 row by row. Keys not given are skipped. Start from the template."));
    var tplB = H.button("Fill in the template", function () { ownTa.value = JSON.stringify(template(), null, 1); }), cmpB = H.button("Compare", function () { compare(); });
    var ownBar = h("div", { "class": "fx-controls" }); ownBar.appendChild(tplB); ownBar.appendChild(cmpB); ownBox.appendChild(ownTa); ownBox.appendChild(ownBar); ownBox.appendChild(ownOut);
    body.appendChild(bar); body.appendChild(status); body.appendChild(list); body.appendChild(ownBox);
    U.guide(body, "<p>Table 8 is the test that lets anyone check a rebuild of the set. <b>Run the test</b> runs each of its nineteen rows against this page's own copy of the rules and of the set, one after the other, and ticks it. Rows 15 to 17 enumerate every sensor reading (5,046,272 of them); that takes a few seconds, so you can <b>run without the sweep</b>. <b>Test your own rebuild</b> compares a JSON object of your outputs with the table.</p>");
    function V(kw) { return C.val(kw); }
    function mk(programme) { return STATE.create(C, N, { programme: programme }); }
    function pressSet(R, pads, spacing) { R.press(pads, spacing, 50); }
    var W = null; function worked() {
      if (W) return W;
      var sp = RUN.findSpacing(RUN.ROWS_UP, function (t) { return eq(C.castLines(C.seed(3, 5, t), V(1)), [1, 3, 5]); });
      function go(stopAt) {
        var R = RUN.create({ programme: "casting", phi: 0, p: 0.5 }); R.stop(); R.fast(20);
        for (var r = 1; r <= 6; r++) if (C.line(R.set.handheld.face, r) !== C.line(V(1), r)) { R.input.pads = [C.pad(r, 1)]; R.fast(10); R.input.pads = []; R.fast(10); }
        R.press(RUN.ROWS_UP, sp, 50); R.fastUntil(function (s) { var pd = s.handheld.pending; return pd && s.T === pd.windowEnd; }, 20000);
        var T0 = R.set.handheld.pending.windowEnd; if (stopAt) R.press(RUN.ROWS_UP, 40, 0, T0 + stopAt - 200); R.fast(4000); return { R: R, T0: T0 };
      }
      return (W = { plain: go(), stop: go(1200) });
    }
    function castFrom(face, pads, spacing, o, P, programme) {
      var R = RUN.create({ programme: programme || "casting", phi: (C.boundary(o) + C.boundary(o + 1)) / 2, p: P / 1000 }); R.stop(); R.input.P = P; R.fast(20);
      for (var r = 1; r <= 6; r++) if (C.line(R.set.handheld.face, r) !== C.line(face, r)) { R.input.pads = [C.pad(r, 1)]; R.fast(10); R.input.pads = []; R.fast(10); }
      R.press(pads, spacing, 50); R.fast(spacing * pads.length + 600); var tr = R.set.trace;
      return { cast: tr.filter(function (e) { return e.kind === "msg" && e.type === "cast"; })[0], info: tr.filter(function (e) { return e.what === "seed"; })[0], R: R };
    }
    var ROW = [
      function () { var A = ctx.essay.A1; return C.TABLE().every(function (r) { return C.lineString(r.value) === A[r.kw - 1].lines && r.lines === A[r.kw - 1].lines; }); },
      function () { var d = (ctx.fixtures || {}).drawn || {}; return Object.keys(d).length === 10 && Object.keys(d).every(function (k) { return C.lineString(V(+k)) === d[k]; }); },
      function () { var A = ctx.essay.A1; return C.TABLE().every(function (r) { return C.posString(C.posA(r.value)) === A[r.kw - 1].posA && C.posString(C.posB(r.value)) === A[r.kw - 1].posB; }); },
      function () {
        var out = [];["A", "B"].forEach(function (m) { var pos = m === "A" ? C.posA : C.posB, adj = 0, ham1 = 0, torus = 0, g = 0; for (var a = 0; a < 64; a++) for (var b = a + 1; b < 64; b++) { var man = C.manhattan(pos(a), pos(b)); if (man === 1) { g++; if (C.hamming(a, b) === 1) adj++; } if (C.hamming(a, b) === 1) { ham1++; if (C.torusDist(pos(a), pos(b)) === 1) torus++; } } out.push([adj, g, ham1, torus]); });
        return eq(out[0].slice(0, 2), [96, 144]) && eq(out[1].slice(0, 2), [144, 144]) && out[0][3] === 96 && out[1][3] === 192;
      },
      function () { for (var a = 0; a < 64; a += 3) for (var b = 0; b < 64; b++) { var k = C.hamming(a, b); if (C.routes(a, b).length !== C.factorial(k) || C.cloud(a, b).length !== (1 << k)) return false; } return true; },
      function () { return C.signature([0, 13, 20, 31], 412) === 4728; },
      function () { return C.signature(RUN.DIAG, 180) === 62719; },
      function () {
        var a = castFrom(V(13), RUN.DIAG, 36, 3, 500), b = castFrom(V(13), RUN.DIAG, 36, 3, 200), c = castFrom(V(13), RUN.DIAG, 36, 2, 500);
        return a.cast.seed === 3713893831 && eq(a.cast.order, [6]) && a.cast.dest === 49 && b.cast.seed === 1534351388 && eq(b.cast.order, [4, 5, 6]) && b.cast.dest === 36 && c.cast.dest === 13 && c.cast.order.length === 0;
      },
      function () {
        var x = castFrom(V(13), RUN.RDIAG, 48, 4, 600, "playing"), pn = x.R.set.trace.filter(function (e) { return e.kind === "midi" && e.type === "on"; });
        x.R.fast(2000); var on = x.R.set.trace.filter(function (e) { return e.kind === "midi" && e.type === "on"; });
        return x.info.t === 27503 && x.cast.seed === 1793003413 && eq(x.cast.order, [5, 3]) && on.length === 2 && C.noteName(on[0].note) === "E4" && C.noteName(on[1].note) === "E3" && on[1].t - on[0].t === 714;
      },
      function () { return eq([0, 500, 600, 1000].map(function (p) { return C.stepMs(C.pressureFromP(p / 1000)); }), [5000, 833, 714, 454]); },
      function () { return eq(C.order([1, 3, 5], "SEEDED", { seed: 0 }), [3, 1, 5]) && eq(C.order([1, 3, 5], "SEEDED", { seed: 576961581 }), [5, 3, 1]); },
      function () { var w = worked().plain, tr = w.R.set.trace, T0 = w.T0, on = tr.filter(function (e) { return e.kind === "midi" && e.type === "on"; }).map(function (e) { return [e.t - T0, e.note, e.vel]; }), off = tr.filter(function (e) { return e.kind === "midi" && e.type === "off"; }).map(function (e) { return [e.t - T0, e.note]; }); return eq(on, [[0, 42, 64], [833, 55, 64], [1666, 69, 64]]) && eq(off, [[833, 42], [1666, 55], [2499, 69]]); },
      function () { var w = worked().stop, tr = w.R.set.trace, T0 = w.T0, st = tr.filter(function (e) { return e.kind === "msg" && e.type === "stop"; })[0], cs = tr.filter(function (e) { return e.kind === "msg" && e.type === "cast"; }); return st && st.t - T0 === 1200 && st.completed === 1 && cs.length === 2 && cs[1].start === 64 && cs[1].t - T0 === 1300 && tr.some(function (e) { return e.cc === 123 && e.t - T0 === 1200; }) && tr.some(function (e) { return e.kind === "midi" && e.type === "off" && e.note === 55 && e.t - T0 === 1200; }); },
      function () { return ctx.essay.C1.every(function (r) { var s = C.seed(r.o, r.q, r.t); return s === r.seed && eq(C.castLines(s, V(1)), r.yarrow1) && eq(C.castLines(s, V(2)), r.yarrow2) && eq(C.castLines(s, V(1), C.COINS), r.coins1) && eq(C.pressureLines(s, 5), r.pressure5) && eq(C.pressureLines(s, 10), r.pressure10); }); },
      "sweep", "sweep", "sweep",
      function () { return ctx.essay.B3.every(function (r) { var s = N.mode.indexOf(r.mode); return eq(Array.apply(null, Array(6)).map(function (_, i) { return C.noteName(C.note(i + 1, s, "P2")); }), r.notes); }); },
      function () { return [1, 2, 3, 4, 5, 6].every(function (b) { return Math.abs(C.boundary(b) - (-90 + 180 * b / 7)) < 1e-9; }) && eq([1, 2, 3].map(function (b) { return Math.round(Math.abs(C.boundary(3 + b)) * 10) / 10; }), [12.9, 38.6, 64.3]); }
    ];
    function mark(i, st, note) { rowsEl[i].className = "rb-row is-" + st; rowsEl[i].querySelector(".rb-mark").textContent = st === "ok" ? "✓" : st === "bad" ? "✗" : st === "skip" ? "–" : st === "run" ? "…" : "○"; rowsEl[i].querySelector(".rb-mark").className = "rb-mark" + (st === "ok" ? " ok" : st === "bad" ? " bad" : ""); if (note) rowsEl[i].setAttribute("data-note", note); }
    function runAll(sweep) {
      if (busy) return; busy = true; runB.disabled = true; noSweep.disabled = true; results = []; W = null; var t0 = performance.now(), i = 0;
      rowsEl.forEach(function (_, k) { mark(k, "idle"); });
      function next() {
        if (i >= ROW.length) return finish();
        var k = i++, fn = ROW[k];
        if (fn === "sweep") { if (!sweep) { mark(k, "skip"); results[k] = null; return setTimeout(next, 0); } mark(k, "run"); return doSweep(function () { return next(); }); }
        mark(k, "run"); setTimeout(function () { var ok = false; try { ok = !!fn(); } catch (e) { ok = false; if (window.console) console.error(e); } results[k] = ok; mark(k, ok ? "ok" : "bad"); status.textContent = "Row " + (k + 1) + " of " + ROW.length + "…"; next(); }, 30);
      }
      function finish() {
        var ran = results.filter(function (x) { return x !== null && x !== undefined; }), good = ran.filter(Boolean).length;
        status.innerHTML = good + " of " + ran.length + " rows ticked" + (ran.length < ROW.length ? " (the sweep, rows 15 to 17, was not run)" : "") + ". " + (good === ran.length ? "<span class='ok'>All green.</span>" : "<span class='bad'>Some rows failed.</span>") + " (" + ((performance.now() - t0) / 1000).toFixed(1) + " s)";
        busy = false; runB.disabled = false; noSweep.disabled = false; prog.hidden = true; ctx.say(status.textContent); body.__results = results.slice();
      }
      next();
    }
    /* rows 15 to 17: every sensor reading (o 0 to 6, q 0 to 10, t 0 to 65,535), in chunks */
    function doSweep(done) {
      prog.hidden = false; var total = 7 * 11, step = 0, seeds = new Uint32Array(5046272), n = 0, sets = { h1: new Uint8Array(64), h2: new Uint8Array(64), h64: new Uint8Array(64) }, yang = 0, yin = 0, pr = []; for (var l = 0; l <= 10; l++) pr.push(new Uint8Array(64));
      var o = 0, q = 0;
      function mask(l) { var m = 0; l.forEach(function (x) { m |= 1 << (x - 1); }); return m; }
      function chunk() {
        var end = performance.now() + 25;
        while (step < total && performance.now() < end) {
          o = Math.floor(step / 11); q = step % 11; step++;
          for (var t = 0; t < 65536; t++) {
            var s = C.seed(o, q, t); seeds[n++] = s;
            if (q === 5) {                                                      /* the casting engine does not use q: its seed is the whole input, so every seed is cast once */
              var l1 = C.castLines(s, V(1)), l2 = C.castLines(s, V(2)), l64 = C.castLines(s, V(64)); sets.h1[mask(l1)] = 1; sets.h2[mask(l2)] = 1; sets.h64[mask(l64)] = 1; yang += l1.length; yin += l2.length;
            }
            pr[q][mask(C.pressureLines(s, q))] = 1;
          }
        }
        prog.value = Math.round(step / total * 100);
        if (step < total) return setTimeout(chunk, 0);
        var sorted = seeds.slice().sort(), distinct = true; for (var i2 = 1; i2 < sorted.length; i2++) if (sorted[i2] === sorted[i2 - 1]) { distinct = false; break; }
        var all64 = function (a) { return a.every(function (x) { return x === 1; }); };
        var ok15 = distinct && n === 5046272, yangShare = yang / (6 * 7 * 65536), yinShare = yin / (6 * 7 * 65536);
        var ok16 = all64(sets.h1) && all64(sets.h2) && all64(sets.h64) && Math.abs(yangShare - 0.375) < 0.005 && Math.abs(yinShare - 0.125) < 0.005;
        var ok17 = pr.every(function (a, lv) { var M = Math.min(6, Math.max(1, 1 + Math.floor(5 * lv / 10))); for (var m = 1; m < 64; m++) if ((C.popcount(m) <= M) !== !!a[m]) return false; return true; });
        results[14] = ok15; results[15] = ok16; results[16] = ok17; mark(14, ok15 ? "ok" : "bad"); mark(15, ok16 ? "ok" : "bad"); mark(16, ok17 ? "ok" : "bad");
        rowsEl[15].setAttribute("data-note", "a yang line changes in " + yangShare.toFixed(4) + ", a yin line in " + yinShare.toFixed(4)); done();
      }
      chunk();
    }
    /* ---- the second mode */
    function template() {
      var w = worked().plain, tr = w.R.set.trace, T0 = w.T0;
      return {
        _readme: "Fill in your implementation's outputs; keys you leave out are skipped.",
        row1_lines: C.TABLE().map(function (r) { return r.lines; }), row3_posA: C.TABLE().map(function (r) { return C.posString(C.posA(r.value)); }), row3_posB: C.TABLE().map(function (r) { return C.posString(C.posB(r.value)); }),
        row6_signature_4728: C.signature([0, 13, 20, 31], 412), row7_signature_diagonal: C.signature(RUN.DIAG, 180), row10_stepMs: [0, 500, 600, 1000].map(function (p) { return C.stepMs(C.pressureFromP(p / 1000)); }),
        row11_seeded: [C.order([1, 3, 5], "SEEDED", { seed: 0 }), C.order([1, 3, 5], "SEEDED", { seed: 576961581 })],
        row12_note_ons: tr.filter(function (e) { return e.kind === "midi" && e.type === "on"; }).map(function (e) { return [e.t - T0, e.note, e.vel]; }), row14_seeds_C1: ctx.essay.C1.map(function (r) { return C.seed(r.o, r.q, r.t); }),
        row18_B3_notes: ctx.essay.B3.map(function (r) { return Array.apply(null, Array(6)).map(function (_, i) { return C.noteName(C.note(i + 1, N.mode.indexOf(r.mode), "P2")); }); }), row19_boundaries: [1, 2, 3].map(function (b) { return Math.round(Math.abs(C.boundary(3 + b)) * 10) / 10; })
      };
    }
    function compare() {
      var j; try { j = JSON.parse(ownTa.value); } catch (e) { ownOut.innerHTML = "<p class='bad'>That is not valid JSON: " + U.esc(e.message) + "</p>"; return; }
      var ref = template(), rows = [];
      Object.keys(ref).forEach(function (k) { if (k === "_readme" || !(k in j)) return; rows.push([k, eq(j[k], ref[k])]); });
      ownOut.innerHTML = rows.length ? "<table class='fx-table'><tbody>" + rows.map(function (r) { return "<tr><td>" + U.esc(r[0]) + "</td><td>" + yes(r[1]) + "</td></tr>"; }).join("") + "</tbody></table><p class='fx-cap'>" + rows.filter(function (r) { return r[1]; }).length + " of " + rows.length + " given rows match Table 8.</p>" : "<p class='fx-cap'>No known key was given.</p>";
      body.__compare = rows;
    }
    body.__run = function (sw) { return new Promise(function (res) { runAll(sw); var iv = setInterval(function () { if (!busy) { clearInterval(iv); res(results.slice()); } }, 100); }); };
  };
})(this);
