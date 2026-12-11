/* Structure and Becoming, guided edition: the shared components (BRIEF.md section 2).
   HexGlyph (2.1), HexPicker (2.2) and Q6Graph (2.7), with the selection every figure shares. Plain JavaScript, no
   dependencies. Rules come from hcs-core.js; printed names from hcs-names.js. */
(function (root) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var C, N;

  function init() { C = root.HCS; N = root.HCS_NAMES; }
  function h(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function s(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function rgb(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------------------------------------------------------------- names and words */
  function name(v) { var r = C.row(C.kw(v)); return r.pinyin; }
  function place(v) { var r = C.row(C.kw(v)); return r.lower + " below " + r.upper; }
  /* "Hexagram 3, Zhun, Thunder below Water" as HTML (pinyin in italics, BRIEF.md section 0.7) */
  function label(v) { return "Hexagram " + C.kw(v) + ", <i>" + esc(name(v)) + "</i>, " + esc(place(v)); }
  function words(v) { return "Hexagram " + C.kw(v) + ", " + name(v) + ", " + place(v) + "; lines " + C.lineString(v) + "."; }
  function short(v) { return C.kw(v) + " <i>" + esc(name(v)) + "</i>"; }

  /* ---------------------------------------------------------------- the selection every figure shares (2.2) */
  var SEL = {
    a: null, b: null, active: "a", subs: [],
    ready: function () { if (this.a === null) { this.a = C.val(1); this.b = C.val(64); } },
    get: function (k) { this.ready(); return this[k]; },
    set: function (k, v, quiet) {
      this.ready();
      if (v === null || v === undefined || v < 0 || v > 63) return;
      this[k] = v; if (!quiet) this.emit(k);
    },
    on: function (fn) { this.subs.push(fn); },
    hoverSubs: [],
    onHover: function (fn) { this.hoverSubs.push(fn); },
    hover: function (v) { this.hoverSubs.forEach(function (f) { f(v); }); },
    emit: function (k) { this.subs.slice().forEach(function (f) { f(k); }); }
  };

  /* ---------------------------------------------------------------- HexGlyph (2.1) */
  /* Six lines, line 1 at the bottom. Yang is one unbroken bar, yin two bars with a gap of 16 % of the width.
     opts: w, lh, gap; colour ("state": amber and indigo; "trigram": lower and upper halves; "origin": by origin(line) -> "lo" | "up", as Figure 6; none: monochrome);
     changing: [line numbers] (a dot); numbers; brackets; shade: function (line) -> "in" | "out";
     toggle: function (line) (clicking a line, or keys 1 to 6 when focused); title: false to leave out the words. */
  function glyph(v, opts) {
    var o = opts || {}, w = o.w || 64, lh = o.lh || 7, gap = o.gap || 5, pad = 14;
    var H = 6 * lh + 5 * gap, left = o.numbers ? 16 : (o.brackets ? 10 : 2), right = (o.changing || o.brackets) ? 16 : 2;
    var el = s("svg", { "class": "hg", viewBox: "0 0 " + (left + w + right) + " " + H, width: (left + w + right) * (o.scale || 1), height: H * (o.scale || 1),
      role: "img", "aria-label": words(v) });
    var bit = C.bits(v);
    for (var i = 1; i <= 6; i++) {
      var y = (6 - i) * (lh + gap), cls = "hg-line " + (bit[i - 1] ? "hg-yang" : "hg-yin") + (o.colour === "trigram" ? (i <= 3 ? " hg-lo" : " hg-up") : (o.colour === "origin" ? (o.origin(i) === "lo" ? " hg-lo" : " hg-up") : ""));
      var g = s("g", { "class": cls, "data-line": i }, el);
      if (o.shade) {
        s("rect", { "class": "hg-shade hg-" + o.shade(i), x: left - 2, y: y - gap / 2, width: w + 4, height: lh + gap, rx: 2 }, g);
      }
      if (bit[i - 1]) s("rect", { x: left, y: y, width: w, height: lh, rx: 1.5 }, g);
      else {
        var seg = w * (1 - 0.16) / 2;
        s("rect", { x: left, y: y, width: seg, height: lh, rx: 1.5 }, g);
        s("rect", { x: left + w - seg, y: y, width: seg, height: lh, rx: 1.5 }, g);
      }
      if (o.numbers) { var t = s("text", { "class": "hg-num", x: left - 4, y: y + lh - 0.5, "text-anchor": "end" }, g); t.textContent = i; }
      if (o.changing && o.changing.indexOf(i) >= 0) s("circle", { "class": "hg-dot", cx: left + w + 8, cy: y + lh / 2, r: 3.2 }, g);
      if (o.toggle) s("rect", { "class": "hg-hit", x: 0, y: y - gap / 2, width: left + w + right, height: lh + gap, fill: "transparent", "data-line": i }, g);
    }
    if (o.brackets) {
      [[1, 3], [4, 6]].forEach(function (b, k) {
        var y1 = (6 - b[1]) * (lh + gap), y2 = (6 - b[0]) * (lh + gap) + lh;
        s("path", { "class": "hg-bracket hg-b" + k, d: "M" + (left + w + 6) + " " + y1 + "h4v" + (y2 - y1) + "h-4" }, el);
      });
    }
    if (o.toggle) {
      el.setAttribute("tabindex", "0"); el.setAttribute("role", "group");
      el.setAttribute("aria-label", words(v) + " Press 1 to 6 to turn a line over.");
      el.addEventListener("click", function (e) { var n = e.target.getAttribute && e.target.getAttribute("data-line"); if (n) o.toggle(+n); });
      el.addEventListener("keydown", function (e) { if (/^[1-6]$/.test(e.key)) { e.preventDefault(); o.toggle(+e.key); } });
    }
    return el;
  }

  /* A trigram as three lines (for the picker's headings and the trigram cube). */
  function trigramGlyph(t, scale) {
    var el = s("svg", { "class": "hg hg-tri", viewBox: "0 0 24 16", width: 24 * (scale || 1), height: 16 * (scale || 1), "aria-hidden": "true", focusable: "false" });
    for (var i = 1; i <= 3; i++) {
      var y = (3 - i) * 6, yang = (t >> (i - 1)) & 1, g = s("g", { "class": "hg-line " + (yang ? "hg-yang" : "hg-yin") }, el);
      if (yang) s("rect", { x: 1, y: y, width: 22, height: 4, rx: 1 }, g);
      else { s("rect", { x: 1, y: y, width: 9, height: 4, rx: 1 }, g); s("rect", { x: 14, y: y, width: 9, height: 4, rx: 1 }, g); }
    }
    return el;
  }

  /* ---------------------------------------------------------------- HexPicker (2.2) */
  /* Three ways to choose: type a King Wen number, toggle six lines, or pick from the 8 by 8 grid (rows by upper
     trigram, columns by lower trigram). keys: [{key: "a", label: "A"}, ...] share the selection SEL. */
  function picker(container, opts) {
    var keys = opts.keys, ctx = opts.ctx, fields = {}, cells = {};
    var box = h("div", { "class": "hp" });
    var top = h("div", { "class": "hp-top" }), seg = h("div", { "class": "hp-seg", role: "group", "aria-label": "Which hexagram the grid sets" });
    keys.forEach(function (k) {
      var f = h("div", { "class": "hp-field hp-" + k.key });
      var lab = h("label", { "class": "hp-lab" }, "<span class='hp-badge'>" + k.label + "</span> King Wen number");
      var inp = h("input", { type: "number", min: 1, max: 64, step: 1, "class": "num", inputmode: "numeric" });
      lab.appendChild(inp);
      var gl = h("span", { "class": "hp-glyph" }), cap = h("span", { "class": "hp-cap" });
      f.appendChild(lab); f.appendChild(gl); f.appendChild(cap);
      top.appendChild(f);
      fields[k.key] = { input: inp, glyph: gl, cap: cap };
      inp.addEventListener("change", function () {
        var n = parseInt(inp.value, 10);
        if (n >= 1 && n <= 64) { SEL.active = k.key; SEL.set(k.key, C.val(n)); announce(k); } else inp.value = C.kw(SEL.get(k.key));
      });
      var b = h("button", { type: "button", "class": "hp-set", "aria-pressed": "false" }, "Set " + k.label + " from the grid");
      b.addEventListener("click", function () { SEL.active = k.key; sync(); });
      seg.appendChild(b); fields[k.key].setBtn = b;
    });
    box.appendChild(top);
    if (keys.length > 1) box.appendChild(seg);
    var grid = h("div", { "class": "hp-grid", role: "group", "aria-label": "The 64 hexagrams: rows by upper trigram, columns by lower trigram" });
    var corner = h("span", { "class": "hp-corner", "aria-hidden": "true" }, "upper ↓ lower →");
    grid.appendChild(corner);
    for (var c0 = 0; c0 < 8; c0++) { var hc = h("span", { "class": "hp-head", title: N.trigram[c0] + " below" }); hc.appendChild(trigramGlyph(c0)); grid.appendChild(hc); }
    var focusV = null;
    for (var u = 0; u < 8; u++) {
      var hr = h("span", { "class": "hp-head", title: N.trigram[u] + " above" }); hr.appendChild(trigramGlyph(u)); grid.appendChild(hr);
      for (var l = 0; l < 8; l++) {
        (function (v) {
          var b = h("button", { type: "button", "class": "hp-cell", "data-v": v, tabindex: "-1" });
          var g = glyph(v, { w: 18, lh: 2, gap: 1.6, scale: 1 }); g.setAttribute("aria-hidden", "true"); g.removeAttribute("role");
          b.appendChild(g); b.appendChild(h("span", { "class": "hp-n" }, C.kw(v)));
          b.setAttribute("aria-label", words(v));
          b.title = "Hexagram " + C.kw(v) + ", " + name(v);
          b.addEventListener("click", function () {
            var k = SEL.active; SEL.set(k, v);
            if (keys.length > 1 && keys[0].key === k) SEL.active = keys[1].key;
            focusV = v; sync(); announce(keys.filter(function (x) { return x.key === k; })[0]);
          });
          grid.appendChild(b); cells[v] = b;
        })(C.hexOf(l, u));
      }
    }
    grid.addEventListener("keydown", function (e) {
      var t = e.target.closest && e.target.closest(".hp-cell"); if (!t) return;
      var v = +t.getAttribute("data-v"), lo = C.lower(v), up = C.upper(v);
      if (e.key === "ArrowRight") lo = Math.min(7, lo + 1); else if (e.key === "ArrowLeft") lo = Math.max(0, lo - 1);
      else if (e.key === "ArrowDown") up = Math.min(7, up + 1); else if (e.key === "ArrowUp") up = Math.max(0, up - 1); else return;
      e.preventDefault(); var n = cells[C.hexOf(lo, up)]; setRoving(n); n.focus();
    });
    function setRoving(n) { Object.keys(cells).forEach(function (v) { cells[v].tabIndex = -1; }); n.tabIndex = 0; }
    function announce(k) { if (ctx && ctx.say) ctx.say(k.label + ": " + words(SEL.get(k.key))); }
    function sync() {
      keys.forEach(function (k) {
        var v = SEL.get(k.key), f = fields[k.key];
        f.input.value = C.kw(v);
        f.glyph.innerHTML = ""; f.glyph.appendChild(glyph(v, { w: 40, lh: 5, gap: 3.5, colour: "state" }));
        f.cap.innerHTML = label(v);
        f.setBtn.setAttribute("aria-pressed", String(SEL.active === k.key));
      });
      Object.keys(cells).forEach(function (v) {
        var c = cells[v], tags = "";
        keys.forEach(function (k) { if (SEL.get(k.key) === +v) tags += k.label; });
        c.classList.toggle("is-a", SEL.get("a") === +v); c.classList.toggle("is-b", keys.length > 1 && SEL.get("b") === +v);
        var old = c.querySelector(".hp-tag"); if (old) old.remove();
        if (tags) c.appendChild(h("span", { "class": "hp-tag" }, tags));
      });
      var cur = cells[SEL.get(SEL.active)]; if (cur && focusV === null) setRoving(cur);
      else if (focusV !== null) { setRoving(cells[focusV]); }
    }
    box.appendChild(grid);
    SEL.on(sync);
    container.appendChild(box);
    sync();
    return { el: box, sync: sync };
  }

  /* ---------------------------------------------------------------- Q6Graph (2.7) */
  /* Figure 5 live: eight rings of eight. Each ring is the trigram cube of the lower trigram; rings are arranged by upper
     trigram, in Table 1 order clockwise from the top, as the deposited Figure 5 places them. 192 edges: lines 1 to 3
     inside the rings (solid), lines 4 to 6 between the rings (dashed). */
  var RINGORD = [0, 1, 2, 3, 4, 5, 6, 7];
  function q6(container, opts) {
    var o = opts || {}, W = 640, cx = W / 2, cy = W / 2, R = 232, sz = 40, sh = 19;
    var el = s("svg", { "class": "q6", viewBox: "0 0 " + W + " " + W, role: "img", "aria-label": "The six-dimensional cube: 64 hexagrams in eight rings of eight, joined by 192 edges." });
    var pos = {}, ringAt = {};
    RINGORD.forEach(function (u, i) { ringAt[u] = i; });
    for (var v = 0; v < 64; v++) {
      var lo = C.lower(v), up = C.upper(v), ang = (-90 + 45 * ringAt[up]) * Math.PI / 180;
      var x = lo & 1, y = (lo >> 1) & 1, z = (lo >> 2) & 1;
      pos[v] = { x: cx + R * Math.cos(ang) + (x - 0.5) * sz + (z - 0.5) * sh, y: cy + R * Math.sin(ang) + (0.5 - y) * sz - (z - 0.5) * sh };
    }
    var gEdges = s("g", { "class": "q6-edges" }, el), edges = {};
    for (var a = 0; a < 64; a++) for (var i = 1; i <= 6; i++) {
      var b = C.flip(a, i); if (b < a) continue;
      var ln = s("line", { "class": "q6-edge" + (i > 3 ? " q6-up" : ""), x1: pos[a].x, y1: pos[a].y, x2: pos[b].x, y2: pos[b].y }, gEdges);
      edges[a + "-" + b] = ln;
    }
    var gNodes = s("g", { "class": "q6-nodes" }, el), nodes = {};
    for (var n = 0; n < 64; n++) (function (v) {
      var g = s("g", { "class": "q6-node", transform: "translate(" + pos[v].x + " " + pos[v].y + ")", "data-v": v }, gNodes);
      var t = s("title", null, g); t.textContent = "Hexagram " + C.kw(v) + ", " + name(v) + ", " + place(v);
      s("circle", { "class": "q6-hit", r: 13 }, g);
      s("circle", { "class": "q6-dot", r: 6 }, g);
      var tx = s("text", { "class": "q6-lab", y: -11, "text-anchor": "middle" }, g);
      nodes[v] = { g: g, text: tx };
      g.addEventListener("click", function () { if (o.onPick) o.onPick(v); });
    })(n);
    container.appendChild(el);

    /* state: a, b, cloud [values], route [values], upto (number of steps drawn), density {edgeKey: count}, show (set of values to label) */
    function update(st) {
      var cloud = st.cloud || [], inCloud = {}, route = st.route || [], onRoute = {};
      cloud.forEach(function (v) { inCloud[v] = true; });
      var upto = st.upto == null ? route.length - 1 : st.upto;
      route.forEach(function (v, i) { if (i <= upto) onRoute[v] = true; });
      var routeEdge = {};
      for (var i = 0; i < route.length - 1 && i < upto; i++) routeEdge[Math.min(route[i], route[i + 1]) + "-" + Math.max(route[i], route[i + 1])] = true;
      var maxd = 0; if (st.density) Object.keys(st.density).forEach(function (k) { if (st.density[k] > maxd) maxd = st.density[k]; });
      Object.keys(edges).forEach(function (k) {
        var e = edges[k], d = st.density && st.density[k];
        e.setAttribute("class", "q6-edge" + (e.getAttribute("class").indexOf("q6-up") >= 0 ? " q6-up" : "") + (routeEdge[k] ? " is-route" : (d ? " is-dense" : "")));
        if (d && !routeEdge[k]) e.style.strokeOpacity = (0.18 + 0.62 * d / maxd).toFixed(2); else e.style.strokeOpacity = "";
      });
      Object.keys(nodes).forEach(function (k) {
        var v = +k, nd = nodes[k], cls = "q6-node";
        if (inCloud[v]) cls += " is-cloud";
        if (onRoute[v]) cls += " is-route";
        if (v === st.a) cls += " is-a"; if (v === st.b) cls += " is-b";
        nd.g.setAttribute("class", cls);
        var lab = "";
        if (v === st.a) lab = "A " + C.kw(v); else if (v === st.b) lab = "B " + C.kw(v);
        else if (cloud.length <= 16 && inCloud[v]) lab = String(C.kw(v));
        nd.text.textContent = lab;
      });
    }
    return { el: el, update: update, nodeCount: 64, edgeCount: Object.keys(edges).length };
  }
  /* The edge key used by Q6Graph for a step between two hexagrams. */
  function edgeKey(a, b) { return Math.min(a, b) + "-" + Math.max(a, b); }

  /* How many of the k! shortest routes from a to b pass along each edge (drawn as the line's strength by "show all routes"). */
  function routeDensity(a, b) {
    var d = {};
    C.routes(a, b).forEach(function (r) { for (var i = 0; i < r.route.length - 1; i++) { var k = edgeKey(r.route[i], r.route[i + 1]); d[k] = (d[k] || 0) + 1; } });
    return d;
  }

  /* ---------------------------------------------------------------- the "?" guide that every interactive carries (section 4) */
  function guide(container, html) {
    var btn = h("button", { type: "button", "class": "guide-btn", "aria-expanded": "false", "aria-label": "How to use this figure" }, "?");
    var box = h("div", { "class": "guide-box", hidden: "" }, html);
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open)); box.hidden = open;
    });
    container.insertBefore(box, container.firstChild); container.insertBefore(btn, container.firstChild);   /* at the top, beside the ?: the help opens where the button is */
  }
  /* A readout that changes as the pointer moves (a hover or focus readout) keeps the height of the longest text it can show,
     measured at its own width and again whenever the width changes, so that nothing below it moves (the author's review,
     7 December 2026). `list` is the array of every HTML it can hold, or a function returning it. */
  function reserve(el, list) {
    var lastW = -1;
    function measure() {
      var w = el.clientWidth; if (!w || !el.parentNode) return;
      lastW = w;
      var probe = el.cloneNode(false); probe.removeAttribute("id"); probe.removeAttribute("aria-live"); probe.removeAttribute("role"); probe.setAttribute("aria-hidden", "true");
      probe.style.position = "absolute"; probe.style.visibility = "hidden"; probe.style.pointerEvents = "none"; probe.style.left = "0"; probe.style.top = "0";
      probe.style.minHeight = "0"; probe.style.height = "auto"; probe.style.width = w + "px";
      el.parentNode.appendChild(probe);
      var max = 0, items = typeof list === "function" ? list() : list;
      items.forEach(function (html) { probe.innerHTML = html; max = Math.max(max, probe.getBoundingClientRect().height); });
      el.parentNode.removeChild(probe);
      el.style.minHeight = Math.ceil(max) + "px";
    }
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(function () { if (el.clientWidth !== lastW) measure(); }).observe(el);
    measure();
    return measure;
  }
  function note(container, html) { container.appendChild(h("p", { "class": "fig-foot" }, html)); }

  var UI = { init: init, h: h, s: s, rgb: rgb, esc: esc, SEL: SEL, glyph: glyph, trigramGlyph: trigramGlyph, picker: picker, q6: q6,
    edgeKey: edgeKey, routeDensity: routeDensity, name: name, place: place, label: label, words: words, short: short, guide: guide, reserve: reserve, note: note, RINGORD: RINGORD };
  if (typeof module !== "undefined" && module.exports) module.exports = UI; else root.HCS_UI = UI;
})(this);
