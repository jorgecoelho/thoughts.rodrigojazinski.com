/* Structure and Becoming, guided edition: the Lattice (BRIEF.md section 2.3, EXPERIENCE.md section 4).
   The display cube in 3D: 64 cells of side 0.78 at spacing 1.15, axis 1 to the right, axis 2 up, axis 3 towards the viewer.
   One scene description, projected and picked on the CPU, drawn by plain WebGL2 or, when that is unavailable, the context
   is lost or the page is opened with ?render=2d, by Canvas 2D. No library. Both renderers draw the same faces, lines
   and glows, so behaviour never depends on the renderer. Colours are the essay's (C.8), passed through light(). */
(function (root) {
  "use strict";
  var C, U, N;
  function boot() { C = root.HCS; U = root.HCS_UI; N = root.HCS_NAMES; }
  var SIDE = 0.78, GAP = 1.15, DIST = 11, PI = Math.PI;
  /* A cube's six faces: outward normal and corner offsets; the third value of FACE_K sets how strongly each face is drawn. */
  var FACES = [
    { n: [1, 0, 0], q: [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], k: 0.8 },
    { n: [-1, 0, 0], q: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], k: 0.8 },
    { n: [0, 1, 0], q: [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]], k: 1.0 },
    { n: [0, -1, 0], q: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], k: 0.8 },
    { n: [0, 0, 1], q: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], k: 0.9 },
    { n: [0, 0, -1], q: [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]], k: 0.9 }
  ];
  function flag2d() { try { return /render=2d/.test(location.search + "&" + location.hash); } catch (e) { return false; } }
  /* A cell's face with its corners rounded: the edge radius is 8 % of the side (EXPERIENCE.md 4.2). Each corner of the projected quad
     becomes three points of a quadratic curve through the corner; the result is a flat list x0, y0, x1, y1, ... */
  function roundQuad(p, f) {
    var out = [], n = 4;
    for (var i = 0; i < n; i++) {
      var cx = p[i * 2], cy = p[i * 2 + 1], px = p[((i + n - 1) % n) * 2], py = p[((i + n - 1) % n) * 2 + 1], nx = p[((i + 1) % n) * 2], ny = p[((i + 1) % n) * 2 + 1];
      var ax = cx + (px - cx) * f, ay = cy + (py - cy) * f, bx = cx + (nx - cx) * f, by = cy + (ny - cy) * f;
      out.push(ax, ay, 0.25 * ax + 0.5 * cx + 0.25 * bx, 0.25 * ay + 0.5 * cy + 0.25 * by, bx, by);
    }
    return out;
  }
  function mod(a, n) { return ((a % n) + n) % n; }
  function ease(t) { return t * t * (3 - 2 * t); }
  function ratio(l) { return l[0] / l[1]; }

  /* ---------------------------------------------------------------- the two renderers */
  function Renderer2D(canvas) {
    var g = canvas.getContext("2d");
    return {
      kind: "2d", canvas: canvas,
      draw: function (f, dpr) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, f.W, f.H);
        f.faces.forEach(function (q) {
          g.beginPath(); g.moveTo(q.pts[0], q.pts[1]); for (var i = 2; i < q.pts.length; i += 2) g.lineTo(q.pts[i], q.pts[i + 1]); g.closePath();
          g.fillStyle = "rgba(" + q.rgb[0] + "," + q.rgb[1] + "," + q.rgb[2] + "," + q.a.toFixed(3) + ")"; g.fill();
          g.strokeStyle = "rgba(255,255,255," + q.edge.toFixed(3) + ")"; g.lineWidth = 1; g.stroke();
        });
        f.lines.forEach(function (l) {
          g.beginPath(); g.moveTo(l.pts[0], l.pts[1]); for (var i = 2; i < l.pts.length; i += 2) g.lineTo(l.pts[i], l.pts[i + 1]);
          g.strokeStyle = "rgba(" + l.rgb[0] + "," + l.rgb[1] + "," + l.rgb[2] + "," + l.a.toFixed(3) + ")"; g.lineWidth = l.w; g.lineCap = "round"; g.stroke();
        });
        g.globalCompositeOperation = "lighter";
        f.glows.forEach(function (o) {
          var r = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
          r.addColorStop(0, "rgba(" + o.rgb[0] + "," + o.rgb[1] + "," + o.rgb[2] + "," + o.a.toFixed(3) + ")");
          r.addColorStop(1, "rgba(" + o.rgb[0] + "," + o.rgb[1] + "," + o.rgb[2] + ",0)");
          g.fillStyle = r; g.fillRect(o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
        });
        g.globalCompositeOperation = "source-over";
      }
    };
  }

  var VS = "#version 300 es\nin vec2 a_pos; in vec4 a_col; in vec2 a_uv; in float a_k; uniform vec2 u_res; out vec4 v_col; out vec2 v_uv; out float v_k;\n" +
    "void main(){ vec2 p = a_pos / u_res * 2.0 - 1.0; gl_Position = vec4(p.x, -p.y, 0.0, 1.0); v_col = a_col; v_uv = a_uv; v_k = a_k; }";
  var FS = "#version 300 es\nprecision mediump float; in vec4 v_col; in vec2 v_uv; in float v_k; out vec4 o;\n" +
    "void main(){ float a = v_col.a; if (v_k > 0.5) { float f = 1.0 - clamp(length(v_uv), 0.0, 1.0); a *= f * f; } o = vec4(v_col.rgb * a, a); }";

  var BVS = "#version 300 es\nout vec2 v_uv; void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); v_uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }";
  var BFS = "#version 300 es\nprecision mediump float; in vec2 v_uv; uniform sampler2D u_tex; uniform vec2 u_step; uniform float u_gain; out vec4 o;\n" +
    "void main(){ vec4 s = vec4(0.0); float ws = 0.0; for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) / 18.0); s += texture(u_tex, v_uv + u_step * float(i)) * w; ws += w; } o = s / ws * u_gain; }";

  function RendererGL(canvas, onLost) {
    var gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return null;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var prog;
    try {
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { return null; }
    gl.useProgram(prog);
    var buf = gl.createBuffer(), STRIDE = 9 * 4, locs = {};
    ["a_pos", "a_col", "a_uv", "a_k"].forEach(function (n) { locs[n] = gl.getAttribLocation(prog, n); });
    var uRes = gl.getUniformLocation(prog, "u_res");
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (onLost) onLost(); });
    /* The bloom (EXPERIENCE.md 4.3): lit cells drawn to a half-resolution buffer, blurred by two separable Gaussian passes
       (radius about 6 px), and added back at 40 %. */
    var bprog = null, fbo = [], tex = [], bw = 0, bh = 0, uTex, uStep, uGain;
    try {
      bprog = gl.createProgram(); gl.attachShader(bprog, sh(gl.VERTEX_SHADER, BVS)); gl.attachShader(bprog, sh(gl.FRAGMENT_SHADER, BFS)); gl.linkProgram(bprog);
      if (!gl.getProgramParameter(bprog, gl.LINK_STATUS)) bprog = null; else { uTex = gl.getUniformLocation(bprog, "u_tex"); uStep = gl.getUniformLocation(bprog, "u_step"); uGain = gl.getUniformLocation(bprog, "u_gain"); }
    } catch (e) { bprog = null; }
    function ensureBuffers(w, h) {
      if (bw === w && bh === h && fbo.length) return;
      bw = w; bh = h;
      for (var i = 0; i < 2; i++) {
        if (!tex[i]) { tex[i] = gl.createTexture(); fbo[i] = gl.createFramebuffer(); }
        gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[i]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex[i], 0);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    function vert(a, x, y, c, al, u, v, k) { a.push(x, y, c[0] / 255, c[1] / 255, c[2] / 255, al, u, v, k); }
    function quad(a, x1, y1, x2, y2, w, c, al) {
      var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = dy / L * w / 2, ny = -dx / L * w / 2;
      vert(a, x1 + nx, y1 + ny, c, al, 0, 0, 0); vert(a, x1 - nx, y1 - ny, c, al, 0, 0, 0); vert(a, x2 + nx, y2 + ny, c, al, 0, 0, 0);
      vert(a, x2 + nx, y2 + ny, c, al, 0, 0, 0); vert(a, x1 - nx, y1 - ny, c, al, 0, 0, 0); vert(a, x2 - nx, y2 - ny, c, al, 0, 0, 0);
    }
    function flush(a, additive) {
      if (!a.length) return;
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STREAM_DRAW);
      gl.blendFunc(gl.ONE, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, a.length / 9);
    }
    return {
      kind: "webgl2", canvas: canvas,
      draw: function (f, dpr) {
        if (gl.isContextLost()) return;
        gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND); gl.useProgram(prog); gl.uniform2f(uRes, f.W, f.H);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(locs.a_pos); gl.vertexAttribPointer(locs.a_pos, 2, gl.FLOAT, false, STRIDE, 0);
        gl.enableVertexAttribArray(locs.a_col); gl.vertexAttribPointer(locs.a_col, 4, gl.FLOAT, false, STRIDE, 8);
        gl.enableVertexAttribArray(locs.a_uv); gl.vertexAttribPointer(locs.a_uv, 2, gl.FLOAT, false, STRIDE, 24);
        gl.enableVertexAttribArray(locs.a_k); gl.vertexAttribPointer(locs.a_k, 1, gl.FLOAT, false, STRIDE, 32);
        var a = [];
        f.faces.forEach(function (q) {
          var p = q.pts, n = p.length / 2;
          for (var k = 1; k + 1 < n; k++) { vert(a, p[0], p[1], q.rgb, q.a, 0, 0, 0); vert(a, p[k * 2], p[k * 2 + 1], q.rgb, q.a, 0, 0, 0); vert(a, p[k * 2 + 2], p[k * 2 + 3], q.rgb, q.a, 0, 0, 0); }
          for (var i = 0; i < n; i++) { var j = (i + 1) % n; quad(a, p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1], 1, [255, 255, 255], q.edge); }
        });
        f.lines.forEach(function (l) { for (var i = 0; i + 3 < l.pts.length; i += 2) quad(a, l.pts[i], l.pts[i + 1], l.pts[i + 2], l.pts[i + 3], l.w, l.rgb, l.a); });
        flush(a, false);
        if (!bprog || !f.litFaces.length) return;
        var hw = Math.max(2, canvas.width >> 1), hh = Math.max(2, canvas.height >> 1), b = [];
        ensureBuffers(hw, hh);
        f.litFaces.forEach(function (q) {
          var p = q.pts, al = Math.min(1, q.glow), n = p.length / 2;
          for (var k = 1; k + 1 < n; k++) { vert(b, p[0], p[1], q.rgb, al, 0, 0, 0); vert(b, p[k * 2], p[k * 2 + 1], q.rgb, al, 0, 0, 0); vert(b, p[k * 2 + 2], p[k * 2 + 3], q.rgb, al, 0, 0, 0); }
        });
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[0]); gl.viewport(0, 0, hw, hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog); gl.uniform2f(uRes, f.W, f.H); flush(b, false);
        gl.useProgram(bprog); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(uTex, 0); gl.uniform1f(uGain, 1);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1]); gl.viewport(0, 0, hw, hh); gl.bindTexture(gl.TEXTURE_2D, tex[0]); gl.uniform2f(uStep, 1 / hw, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[0]); gl.bindTexture(gl.TEXTURE_2D, tex[1]); gl.uniform2f(uStep, 0, 1 / hh); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindTexture(gl.TEXTURE_2D, tex[0]); gl.uniform1f(uGain, 0.4 * 2.2); gl.uniform2f(uStep, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      }
    };
  }

  /* ---------------------------------------------------------------- the Lattice */
  function create(container, opts) {
    boot(); opts = opts || {};
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var S = {
      mapping: opts.mapping || "B", torus: false, rest: !!opts.tint, explode: 1, label: "kw",
      yaw: -0.62, pitch: 0.38, zoom: 1, hover: null, posFn: null, mode: "linear",
      cur: [], from: [], to: [], fade: [], morphT: 1, morphStart: 0, morphDur: 700,
      paint: [], edges: [], pulses: [], cueTimer: 0, subs: { pick: [], hover: [], view: [] }, W: 0, H: 0, dpr: 1,
      dirty: true, raf: 0, visible: true, frame: null, wrapCue: opts.wrapCue !== false, rings: [], frameCue: false, framePairs: [], only: null
    };
    var root_ = U.h("div", { "class": "lat" });
    var stage = U.h("div", { "class": "lat-stage" });
    var overlay = U.h("canvas", { "class": "lat-overlay", tabindex: "0", role: "img" });
    var hint = U.h("p", { "class": "visually-hidden", id: "lat-hint-" + Math.random().toString(36).slice(2, 8) }, "Drag to turn the " + N.displayCube + ". Arrow keys turn it by 15 degrees, plus and minus zoom, zero resets the view.");
    overlay.setAttribute("aria-describedby", hint.id);
    var readout = U.h("p", { "class": "lat-readout", "aria-live": "off" }, "Point at a cell, or tap it, to read its hexagram."), remeasure = function () { };
    var r = null, glCanvas = null;
    function newRenderer(forceTwoD) {
      if (glCanvas && glCanvas.parentNode) glCanvas.parentNode.removeChild(glCanvas);
      glCanvas = U.h("canvas", { "class": "lat-canvas", "aria-hidden": "true" });
      stage.insertBefore(glCanvas, overlay);
      r = (!forceTwoD && !flag2d() && RendererGL(glCanvas, function () { newRenderer(true); resize(); invalidate(); })) || Renderer2D(glCanvas);
      root_.setAttribute("data-renderer", r.kind);
    }
    stage.appendChild(overlay); newRenderer(false);
    root_.appendChild(stage); root_.appendChild(hint); root_.appendChild(readout);
    container.appendChild(root_);
    remeasure = U.reserve(readout, readoutAll);
    var og = overlay.getContext("2d");

    function posOf(v) { return S.posFn(v); }
    function setPosFn(fn, o) {
      o = o || {};
      S.posFn = fn;
      for (var v = 0; v < 64; v++) {
        S.from[v] = (S.cur[v] || fn(v)).slice(); S.to[v] = fn(v).slice();
        if (!S.cur[v]) S.cur[v] = fn(v).slice();
      }
      S.mode = o.mode || "linear";
      if (o.instant || mq.matches || !S.morphed) { S.morphed = true; for (v = 0; v < 64; v++) { S.cur[v] = S.to[v].slice(); S.fade[v] = 1; } S.morphT = 1; }
      else { S.morphT = 0; S.morphStart = performance.now(); S.morphDur = o.ms || 700; }
      armCue(); invalidate(); remeasure();
    }
    /* Move each cell to the position of another cell's hexagram (op maps a hexagram to the one whose place it takes). */
    function moveBy(op, o) {
      o = o || {};
      for (var v = 0; v < 64; v++) { S.from[v] = S.cur[v].slice(); S.to[v] = S.posFn(op(v)).slice(); }
      S.mode = o.mode || "linear";
      if (mq.matches) { for (v = 0; v < 64; v++) { S.cur[v] = S.to[v].slice(); S.fade[v] = 1; } S.morphT = 1; }
      else { S.morphT = 0; S.morphStart = performance.now(); S.morphDur = o.ms || 1400; }
      invalidate();
    }
    function stepMorph(now) {
      if (S.morphT >= 1) return;
      var t = Math.min(1, (now - S.morphStart) / S.morphDur), e = ease(t);
      for (var v = 0; v < 64; v++) {
        var f = 1;
        for (var a = 0; a < 3; a++) {
          var x0 = S.from[v][a], x1 = S.to[v][a];
          if (S.mode === "torus") {
            var d = mod(x1 - x0 + 2, 4) - 2, raw = x0 + d * e, w = mod(raw + 0.5, 4) - 0.5;
            S.cur[v][a] = w; var out = Math.max(0, -w, w - 3); f = Math.min(f, 1 - Math.min(1, out / 0.5));
          } else S.cur[v][a] = x0 + (x1 - x0) * e;
        }
        S.fade[v] = f;
      }
      S.morphT = t;
      if (t >= 1) { for (v = 0; v < 64; v++) { S.cur[v] = S.to[v].slice(); S.fade[v] = 1; } armCue(); }
    }
    function mapFn(m) { return m === "A" ? C.posA : C.posB; }
    function setMapping(m, o) { S.mapping = m; setPosFn(mapFn(m), o || { mode: m === "B" ? "torus" : "linear" }); }

    /* ---- what is lit */
    function look(spec, v) {
      var rgb = spec.rgb || C.RGB[spec.role], level = spec.level || C.LEVEL.full;
      if (spec.role === "dim") { rgb = C.TRIGRAM_RGB[C.upper(v)]; level = C.LEVEL.dim; }
      var q = ratio(level);
      return { rgb: C.light(rgb, [level]), a: q >= 0.99 ? 0.9 : (q >= 0.39 ? 0.8 : 0.45), glow: q >= 0.39 ? q : 0, lit: q >= 0.39, spec: spec };
    }
    function paint(map) {
      S.paint = [];
      if (map) Object.keys(map).forEach(function (k) { if (map[k]) S.paint[+k] = look(map[k], +k); });
      armCue(); invalidate();
    }
    /* Paint from the display cube's own state (hcs-state.js display.view): each cell's final RGB and level. */
    function paintView(cells) {
      S.paint = []; S.rings = []; S.framePairs = [];
      cells.forEach(function (c, v) { var q = ratio(c.level); S.paint[v] = { rgb: c.rgb, a: q >= 0.99 ? 0.9 : (q >= 0.39 ? 0.8 : 0.45), glow: q >= 0.39 ? q : 0, lit: q >= 0.39, spec: { role: c.role } }; });
      if (S.frameCue) {                                   /* D4: a mark on the frame at each face where a lit wrap joins two cells */
        var lit = []; S.paint.forEach(function (p, v) { if (p && p.lit) lit.push(v); });
        for (var i = 0; i < lit.length; i++) for (var j = i + 1; j < lit.length; j++)
          if (C.hamming(lit[i], lit[j]) === 1 && C.isWrapStep(S.to[lit[i]], S.to[lit[j]])) S.framePairs.push([lit[i], lit[j]]);
      }
      invalidate();
    }
    function edges(list) { S.edges = list || []; invalidate(); }
    function rest(on) { S.rest = !!on; invalidate(); }
    function pulse(list) { var t = performance.now(); (list || []).forEach(function (v) { S.pulses.push({ v: v, t0: t }); }); invalidate(); }
    /* C.1: pairs of lit cells joined only across a face pulse on appearance and then every 3 s. */
    function armCue() {
      clearTimeout(S.cueTimer); S.cueTimer = 0; S.rings = [];
      if (!S.wrapCue || !S.posFn) return;
      var lit = []; S.paint.forEach(function (p, v) { if (p && p.lit) lit.push(v); });
      var pairs = [];
      for (var i = 0; i < lit.length; i++) for (var j = i + 1; j < lit.length; j++)
        if (C.hamming(lit[i], lit[j]) === 1 && C.isWrapStep(S.to[lit[i]] || posOf(lit[i]), S.to[lit[j]] || posOf(lit[j]))) pairs.push(lit[i], lit[j]);
      if (!pairs.length) return;
      if (mq.matches) { S.rings = pairs; invalidate(); return; }
      pulse(pairs);
      S.cueTimer = setTimeout(function fire() { if (!S.visible) { S.cueTimer = setTimeout(fire, 3000); return; } pulse(pairs); S.cueTimer = setTimeout(fire, 3000); }, 3000);
    }

    /* ---- the frame: projection, visible faces, lines, glows */
    function rot(x, y, z) {
      var cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), x1 = x * cy + z * sy, z1 = -x * sy + z * cy, cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
      return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
    }
    function worldOf(p) { var s = GAP * S.explode; return [(p[0] - 1.5) * s, (p[1] - 1.5) * s, (p[2] - 1.5) * s]; }
    function build(now) {
      var W = S.W, H = S.H, f = Math.min(W, H) * 0.5 * 0.72 / 2.6 * DIST * S.zoom, cx = W / 2, cy = H / 2, half = SIDE / 2;
      function scr(vv) { var d = DIST - vv[2], k = f / d; return [cx + vv[0] * k, cy - vv[1] * k, d, k]; }
      var faces = [], lines = [], glows = [], cells = [], pulseOf = {};
      S.pulses = S.pulses.filter(function (p) { var t = (now - p.t0) / 150; if (t >= 1) return false; var e = t < 0.5 ? t * 2 : (1 - t) * 2; pulseOf[p.v] = Math.max(pulseOf[p.v] || 0, e); return true; });
      for (var v = 0; v < 64; v++) {
        if (S.only && !S.only[v]) { cells.push({ v: v, sc: [0, 0, DIST, 1], glow: 0, r: [0, 0, 0], k: 1 }); continue; }   /* the cover shows one cell first */
        var w = worldOf(S.cur[v]), vc = rot(w[0], w[1], w[2]), sc = scr(vc);
        var spec = S.paint[v], lk = spec || (S.rest ? { rgb: C.light(C.TRIGRAM_RGB[C.upper(v)], [C.LEVEL.dim]), a: 0.45, glow: 0, lit: false } : { rgb: [255, 255, 255], a: 0.06, glow: 0, lit: false, shell: true });
        var pu = pulseOf[v] || 0, fade = S.fade[v] == null ? 1 : S.fade[v];
        var a0 = lk.a + (1 - lk.a) * pu, depthK = 1 - 0.35 * Math.max(0, Math.min(1, (sc[2] - (DIST - 3.2)) / 6.4));
        cells.push({ v: v, sc: sc, glow: Math.max(lk.glow, pu), r: lk.rgb, k: sc[3] });
        FACES.forEach(function (fc, fi) {
          var nv = rot(fc.n[0], fc.n[1], fc.n[2]), cc = [vc[0] + nv[0] * half, vc[1] + nv[1] * half, vc[2] + nv[2] * half];
          if (nv[0] * (0 - cc[0]) + nv[1] * (0 - cc[1]) + nv[2] * (DIST - cc[2]) <= 0) return;
          var pts = [];
          fc.q.forEach(function (o) { var p = scr(rot(w[0] + o[0] * half, w[1] + o[1] * half, w[2] + o[2] * half)); pts.push(p[0], p[1]); });
          var fa = Math.max(0, Math.min(1, a0 * fc.k * depthK * fade));
          var tc = [-cc[0], -cc[1], DIST - cc[2]], tl = Math.sqrt(tc[0] * tc[0] + tc[1] * tc[1] + tc[2] * tc[2]) || 1, facing = Math.max(0, Math.min(1, (nv[0] * tc[0] + nv[1] * tc[1] + nv[2] * tc[2]) / tl)), fres = 1 - facing;
          /* the shell's edges catch light at grazing angles (a fresnel term), its faces stay clear */
          var fq = { v: v, pts: roundQuad(pts, 0.08), rgb: lk.rgb, a: fa, edge: Math.min(0.95, (lk.shell ? 0.2 : (lk.lit ? 0.4 : 0.26)) * (1 + 1.6 * fres) * depthK * fade), d: DIST - cc[2], glow: (lk.glow > 0 && !lk.shell) ? Math.min(1, 0.7 * lk.glow + 0.3 * pu) * fade : 0 };
          faces.push(fq);
        });
        if (lk.glow > 0 && !lk.shell) {
          var gr = SIDE * sc[3] * (1.5 + 0.8 * pu);
          glows.push({ x: sc[0], y: sc[1], r: gr, rgb: lk.rgb, a: Math.min(1, 0.55 * lk.glow + 0.45 * pu) * fade });
        }
      }
      faces.sort(function (a, b) { return b.d - a.d; });
      function centre(v) { return rot.apply(null, worldOf(S.cur[v])); }
      S.framePairs.forEach(function (pr) {
        pr.forEach(function (v, k) {
          var o = S.to[pr[1 - k]], ax = 0; for (var a = 0; a < 3; a++) if (S.to[v][a] !== o[a]) ax = a;
          var sign = S.to[v][ax] < 1.5 ? -1 : 1, w = worldOf(S.cur[v]), n = [0, 0, 0]; n[ax] = sign;
          var fc = FACES.filter(function (f) { return f.n[0] === n[0] && f.n[1] === n[1] && f.n[2] === n[2]; })[0], pts = [];
          fc.q.concat([fc.q[0]]).forEach(function (q) { var p = scr(rot(w[0] + q[0] * half * 1.14 + n[0] * half * 0.14, w[1] + q[1] * half * 1.14 + n[1] * half * 0.14, w[2] + q[2] * half * 1.14 + n[2] * half * 0.14)); pts.push(p[0], p[1]); });
          lines.push({ pts: pts, rgb: [255, 255, 255], a: 0.95, w: 3 });
        });
      });
      S.edges.forEach(function (e) {
        var pa = scr(centre(e.a)), pb = scr(centre(e.b)), pts = e.dash ? dashify([pa[0], pa[1], pb[0], pb[1]]) : [[pa[0], pa[1], pb[0], pb[1]]];
        pts.forEach(function (seg) { lines.push({ pts: seg, rgb: e.rgb, a: e.a == null ? 0.85 : e.a, w: e.w || 2 }); });
      });
      if (S.torus) wrapArcs(scr, lines);
      return { W: W, H: H, faces: faces, lines: lines, glows: glows, litFaces: faces.filter(function (q) { return q.glow > 0; }), cells: cells, scr: scr };
    }
    function dashify(p) {
      var out = [], dx = p[2] - p[0], dy = p[3] - p[1], L = Math.sqrt(dx * dx + dy * dy), on = 7, off = 5, t = 0;
      while (t < L) { var t2 = Math.min(L, t + on); out.push([p[0] + dx * t / L, p[1] + dy * t / L, p[0] + dx * t2 / L, p[1] + dy * t2 / L]); t += on + off; }
      return out;
    }
    /* Torus mode: the 48 wrap adjacencies (3 axes, 16 each) as arcs outside the cube, between the faces they join. */
    function wrapArcs(scr, lines) {
      var at = {}; for (var v = 0; v < 64; v++) at[S.to[v].join("")] = v;
      for (var a = 0; a < 3; a++) for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
        var p = [0, 0, 0], o = [(a + 1) % 3, (a + 2) % 3]; p[o[0]] = i; p[o[1]] = j;
        var p0 = p.slice(), p3 = p.slice(); p0[a] = 0; p3[a] = 3;
        var v0 = at[p0.join("")], v3 = at[p3.join("")]; if (v0 == null || v3 == null) continue;
        var w0 = worldOf(p0), w3 = worldOf(p3), rad = [0, 0, 0]; rad[o[0]] = i - 1.5; rad[o[1]] = j - 1.5;
        var L = Math.sqrt(rad[o[0]] * rad[o[0]] + rad[o[1]] * rad[o[1]]) || 1; for (var k = 0; k < 3; k++) rad[k] /= L;
        var h = SIDE / 2, pts = [], bulge = 0.8 + 0.25 * Math.abs(i - 1.5) + 0.25 * Math.abs(j - 1.5);
        for (var s = 0; s <= 14; s++) {
          var t = s / 14, q = [0, 0, 0];
          for (k = 0; k < 3; k++) {
            var e0 = w0[k] + (k === a ? -h : 0), e3 = w3[k] + (k === a ? h : 0);
            q[k] = e0 + (e3 - e0) * t + rad[k] * bulge * Math.sin(PI * t) * GAP;
          }
          var sp = scr(rot(q[0], q[1], q[2])); pts.push(sp[0], sp[1]);
        }
        var single = C.hamming(v0, v3) === 1;
        lines.push({ pts: pts, rgb: single ? C.RGB.route : [200, 200, 205], a: single ? 0.7 : 0.35, w: 1.5 });
      }
    }

    /* ---- drawing and the loop */
    function draw(now) {
      var f = build(now); S.frame = f; r.draw(f, S.dpr);
      og.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); og.clearRect(0, 0, S.W, S.H);
      og.lineWidth = 2; og.strokeStyle = "rgba(255,255,255,0.9)";
      S.rings.forEach(function (v) { var c = f.cells[v]; og.beginPath(); og.arc(c.sc[0], c.sc[1], SIDE * c.k * 0.62, 0, PI * 2); og.stroke(); });
      if (S.hover != null) {
        var c = f.cells[S.hover], txt = labelOf(S.hover);
        og.lineWidth = 1.5; og.strokeStyle = "rgba(255,255,255,0.95)"; og.beginPath(); og.arc(c.sc[0], c.sc[1], SIDE * c.k * 0.66, 0, PI * 2); og.stroke();
        og.font = "600 12px system-ui, sans-serif"; og.textAlign = "center"; og.textBaseline = "middle";
        og.lineWidth = 3; og.strokeStyle = "rgba(0,0,0,0.75)"; og.strokeText(txt, c.sc[0], c.sc[1]); og.fillStyle = "#fff"; og.fillText(txt, c.sc[0], c.sc[1]);
      }
    }
    function labelOf(v) {
      var p = S.to[v] || posOf(v);
      return S.label === "kw" ? String(C.kw(v)) : S.label === "index" ? String(v) : S.label === "lines" ? C.lineString(v) : p.join(", ");
    }
    function loop(now) {
      S.raf = 0; stepMorph(now);
      if (S.visible && S.W) draw(now);
      if (S.morphT < 1 || S.pulses.length) S.raf = requestAnimationFrame(loop);
    }
    function invalidate() { if (!S.raf) S.raf = requestAnimationFrame(loop); }

    function resize() {
      var w = stage.clientWidth || 320, h = stage.clientHeight || 240, dpr = Math.min(window.devicePixelRatio || 1, 2);
      S.W = w; S.H = h; S.dpr = dpr;
      [glCanvas, overlay].forEach(function (c) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
      invalidate();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener("resize", resize);
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { S.visible = es[0].isIntersecting; if (S.visible) invalidate(); }).observe(stage);

    /* ---- picking (CPU, front to back) and the pointer */
    function pick(x, y) {
      var f = S.frame; if (!f) return null;
      for (var i = f.faces.length - 1; i >= 0; i--) {
        var q = f.faces[i], p = q.pts, inside = false, nn = p.length / 2;
        for (var a = 0, b = nn - 1; a < nn; b = a++) {
          var xi = p[a * 2], yi = p[a * 2 + 1], xj = p[b * 2], yj = p[b * 2 + 1];
          if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
        }
        if (inside && q.a > 0.02) return q.v;
      }
      return null;
    }
    var IDLE = "Point at a cell, or tap it, to read its hexagram.";
    function readoutHtml(v, at) {
      if (v == null) return IDLE;
      var rw = C.row(C.kw(v)), p = at || posOf(v);
      return "<b>" + C.kw(v) + " <i>" + U.esc(rw.pinyin) + "</i></b> · " + U.esc(rw.unicodeName) + " · lines " + C.lineString(v) + " · index " + v + " · " + U.esc(rw.lower) + " below " + U.esc(rw.upper) + " · position (" + p.join(", ") + ")";
    }
    /* every text the readout can hold (each cell, with the longest addition a figure makes to it), so that it never changes height */
    function readoutAll() { var out = [IDLE], ex = S.readoutExtra || ""; if (S.posFn) for (var v = 0; v < 64; v++) out.push(readoutHtml(v) + ex); return out; }
    function emit(k, a) { S.subs[k].forEach(function (f) { f(a); }); }
    function setHover(v, quiet) {
      if (S.hover === v) return; S.hover = v; invalidate();
      readout.innerHTML = readoutHtml(v, S.to[v]);
      if (!quiet) emit("hover", v);
    }
    var ptrs = {}, drag = null, pinch = 0;
    function local(e) { var b = overlay.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    overlay.style.touchAction = "pan-y";
    overlay.addEventListener("pointerdown", function (e) {
      overlay.setPointerCapture(e.pointerId); ptrs[e.pointerId] = local(e);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, touch: e.pointerType === "touch", at: local(e) };
      if (Object.keys(ptrs).length === 2) { var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    });
    overlay.addEventListener("pointermove", function (e) {
      var pt = local(e);
      if (ptrs[e.pointerId]) ptrs[e.pointerId] = pt;
      if (Object.keys(ptrs).length === 2 && pinch) {
        var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        S.zoom = Math.max(0.5, Math.min(2.5, S.zoom * d / pinch)); pinch = d; invalidate(); emit("view"); return;
      }
      if (drag && drag.id === e.pointerId) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
        if (drag.moved > 4) {
          S.yaw += dx * 0.01; if (!drag.touch) S.pitch = Math.max(-1.4, Math.min(1.4, S.pitch + dy * 0.01));
          invalidate(); emit("view");
        }
      } else if (e.pointerType !== "touch") setHover(pick(pt[0], pt[1]));
    });
    function up(e) {
      var d = drag; delete ptrs[e.pointerId]; if (Object.keys(ptrs).length < 2) pinch = 0;
      if (d && d.id === e.pointerId && d.moved <= 4) { var v = pick(d.at[0], d.at[1]); if (v != null) { setHover(v); emit("pick", v); } else if (d.touch) setHover(null); }
      if (d && d.id === e.pointerId) drag = null;
    }
    overlay.addEventListener("pointerup", up); overlay.addEventListener("pointercancel", up);
    overlay.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch" && !drag) setHover(null); });
    overlay.addEventListener("wheel", function (e) {
      if (!(e.ctrlKey || e.metaKey || document.activeElement === overlay)) return;
      e.preventDefault(); S.zoom = Math.max(0.5, Math.min(2.5, S.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); invalidate(); emit("view");
    }, { passive: false });
    overlay.addEventListener("keydown", function (e) {
      var s15 = 15 * PI / 180, used = true;
      if (e.key === "ArrowLeft") S.yaw -= s15; else if (e.key === "ArrowRight") S.yaw += s15;
      else if (e.key === "ArrowUp") S.pitch = Math.max(-1.4, S.pitch - s15); else if (e.key === "ArrowDown") S.pitch = Math.min(1.4, S.pitch + s15);
      else if (e.key === "+" || e.key === "=") S.zoom = Math.min(2.5, S.zoom * 1.12); else if (e.key === "-") S.zoom = Math.max(0.5, S.zoom / 1.12);
      else if (e.key === "0") reset(); else used = false;
      if (used) { e.preventDefault(); invalidate(); emit("view"); }
    });
    function reset() { S.yaw = -0.62; S.pitch = 0.38; S.zoom = 1; S.explode = 1; invalidate(); emit("view"); }

    /* ---- the toolbar every figure may use (BRIEF.md 2.3, display options) */
    function toolbar(host, spec) {
      var bar = U.h("div", { "class": "lat-bar" }), sync = [];
      function seg(label, opts_, get, set) {
        var g = U.h("div", { "class": "hp-seg", role: "group", "aria-label": label }), bs = [];
        opts_.forEach(function (o) {
          var b = U.h("button", { type: "button", "class": "fx-btn", "aria-pressed": "false" }, o[1]);
          b.addEventListener("click", function () { set(o[0]); sync.forEach(function (f) { f(); }); }); g.appendChild(b); bs.push([o[0], b]);
        });
        sync.push(function () { bs.forEach(function (x) { x[1].setAttribute("aria-pressed", String(get() === x[0])); }); });
        bar.appendChild(g);
      }
      function toggle(text, get, set) {
        var b = U.h("button", { type: "button", "class": "fx-btn", "aria-pressed": "false" }, text);
        b.addEventListener("click", function () { set(!get()); sync.forEach(function (f) { f(); }); });
        sync.push(function () { b.setAttribute("aria-pressed", String(!!get())); }); bar.appendChild(b);
      }
      function range(text, min, max, step, get, set) {
        var l = U.h("label", { "class": "fx-range" }, text + " "), i = U.h("input", { type: "range", min: min, max: max, step: step });
        i.addEventListener("input", function () { set(+i.value); }); l.appendChild(i); bar.appendChild(l);
        sync.push(function () { i.value = get(); });
      }
      if (spec.mapping) seg("Mapping", [["A", "Mapping A"], ["B", "Mapping B"]], function () { return S.mapping; }, function (m) { setMapping(m); if (spec.onMapping) spec.onMapping(m); });
      if (spec.torus) seg("Solid or torus", [[false, "Solid"], [true, "Torus"]], function () { return S.torus; }, function (t) { S.torus = t; invalidate(); if (spec.onTorus) spec.onTorus(t); });
      if (spec.tint) toggle("Tint by upper trigram", function () { return S.rest; }, function (t) { rest(t); });
      if (spec.explode) range("Spacing", 1, 1.6, 0.02, function () { return S.explode; }, function (x) { S.explode = x; invalidate(); });
      if (spec.view !== false) {
        range("Turn", -180, 180, 1, function () { return Math.round(S.yaw * 180 / PI); }, function (d) { S.yaw = d * PI / 180; invalidate(); });
        range("Tilt", -80, 80, 1, function () { return Math.round(S.pitch * 180 / PI); }, function (d) { S.pitch = d * PI / 180; invalidate(); });
      }
      if (spec.labels !== false) {
        var l = U.h("label", { "class": "fx-range" }, "Label "), sel = U.h("select", { "class": "fx-select" });
        [["kw", "King Wen number"], ["index", "Index 0 to 63"], ["lines", "Lines"], ["xyz", "x, y, z"]].forEach(function (o) { sel.appendChild(U.h("option", { value: o[0] }, o[1])); });
        sel.addEventListener("change", function () { S.label = sel.value; invalidate(); }); l.appendChild(sel); bar.appendChild(l);
      }
      var rb = U.h("button", { type: "button", "class": "fx-btn" }, "Reset view"); rb.addEventListener("click", function () { reset(); sync.forEach(function (f) { f(); }); }); bar.appendChild(rb);
      S.subs.view.push(function () { sync.forEach(function (f) { f(); }); });
      host.appendChild(bar); sync.forEach(function (f) { f(); });
      return { el: bar, sync: function () { sync.forEach(function (f) { f(); }); } };
    }

    setMapping(S.mapping, { instant: true });
    overlay.setAttribute("aria-label", opts.label || ("The " + N.displayCube + ": 64 cells in a 4 by 4 by 4 lattice."));
    var api = {
      el: root_, stage: stage, canvas: overlay, kind: function () { return r.kind; },
      setMapping: setMapping, setPosFn: setPosFn, moveBy: moveBy, paint: paint, paintView: paintView, edges: edges, rest: rest, pulse: pulse, toolbar: toolbar, reset: reset,
      setOnly: function (list) { if (!list) S.only = null; else { S.only = {}; list.forEach(function (v) { S.only[v] = true; }); } invalidate(); }, setExplode: function (x) { S.explode = x; invalidate(); }, setView: function (yaw, pitch, zoom) { if (yaw != null) S.yaw = yaw; if (pitch != null) S.pitch = pitch; if (zoom != null) S.zoom = zoom; invalidate(); }, view: function () { return { yaw: S.yaw, pitch: S.pitch, zoom: S.zoom }; },
      setTorus: function (t) { S.torus = t; invalidate(); }, setFrameCue: function (on) { S.frameCue = !!on; invalidate(); }, setLabel: function (m) { S.label = m; invalidate(); },
      setHover: function (v) { setHover(v, true); }, readout: readout,
      reserveExtra: function (html) { S.readoutExtra = html; remeasure(); },
      pos: function (v) { return (S.to[v] || posOf(v)).slice(); }, mapping: function () { return S.mapping; },
      state: S, cellScreen: function (v) { return S.frame && S.frame.cells[v] ? S.frame.cells[v].sc : null; },
      on: function (k, fn) { S.subs[k].push(fn); }, invalidate: invalidate, resize: resize,
      morphing: function () { return S.morphT < 1; },
      stop: function () { clearTimeout(S.cueTimer); S.cueTimer = 0; }
    };
    resize();
    root_.__lat = api;
    return api;
  }

  var LAT = { create: create };
  if (typeof module !== "undefined" && module.exports) module.exports = LAT; else root.HCS_LATTICE = LAT;
})(this);
