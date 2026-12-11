/* Structure and Becoming, guided edition: Face and TiltDial (BRIEF.md sections 2.4 and 2.5).
   The face is the handheld cube's 6 x 6 touch face drawn at real proportion; the dial is its tilt, seven sectors (Table B2).
   Both read and write the runner's inputs, so the gestures are read by the rules of C.6 and C.7 in hcs-state.js, not here.
   Pad numbers are (row - 1) * 6 + (column - 1); row 1 is at the bottom, nearest the player. */
(function (root) {
  "use strict";
  var C, U, N, A;
  function boot() { C = root.HCS; U = root.HCS_UI; N = root.HCS_NAMES; A = root.HCS_AUDIO; }
  var PW = 40, PH = 36, GAP = 3, X0 = 46, Y0 = 6, W = X0 + 6 * (PW + GAP) + 4, H = Y0 + 6 * (PH + GAP) + 4;

  function face(container, o) {
    boot(); o = o || {};
    var R = o.R, ctx = o.ctx, frets = false, ptrs = {}, kb = {}, spaceHeld = false;
    var wrap = U.h("div", { "class": "face-stage" });
    var svg = U.s("svg", { "class": "face", viewBox: "0 0 " + W + " " + H, role: "group", tabindex: "0",
      "aria-label": "The face of the " + N.handheldCube + ": six rows of six pads. Press 1 to 6 to touch a row, or hold Space and press 1 to 6 to build a cast press." });
    var bands = [], marks = [], pads = [], texts = [];
    for (var r = 1; r <= 6; r++) {
      var y = Y0 + (6 - r) * (PH + GAP);
      bands[r] = U.s("rect", { "class": "face-band", x: X0 - 3, y: y - 1.5, width: 6 * (PW + GAP) + 2, height: PH + 3, rx: 4 }, svg);
      marks[r] = U.s("g", { "class": "face-mark", transform: "translate(6," + (y + PH / 2 - 3) + ")" }, svg);
      var t = U.s("text", { "class": "face-line", x: 36, y: y + PH / 2 + 4, "text-anchor": "end" }, svg); t.textContent = r;
      for (var c = 1; c <= 6; c++) {
        var p = (r - 1) * 6 + (c - 1), x = X0 + (c - 1) * (PW + GAP);
        pads[p] = U.s("rect", { "class": "face-pad", x: x, y: y, width: PW, height: PH, rx: 5, "data-pad": p }, svg);
        texts[p] = U.s("text", { "class": "face-fret", x: x + PW / 2, y: y + PH / 2 + 4, "text-anchor": "middle" }, svg);
      }
    }
    var grp = U.s("g", { "class": "face-group", "aria-hidden": "true" }, svg);
    function setGrouping(kind) {                          /* D3: how the lines are grouped, as the rule reads them */
      grp.innerHTML = "";
      function bracket(r1, r2, cls) { var y1 = Y0 + (6 - r2) * (PH + GAP) - 1, y2 = Y0 + (6 - r1) * (PH + GAP) + PH + 1; U.s("path", { "class": "face-br " + cls, d: "M" + (X0 - 8) + " " + y1 + "h-5v" + (y2 - y1) + "h5" }, grp); }
      if (kind === "trigram") { bracket(1, 3, "br-lo"); bracket(4, 6, "br-up"); }
      else if (kind === "positional") { bracket(2, 5, "br-in"); bracket(1, 1, "br-out"); bracket(6, 6, "br-out"); }
      svg.setAttribute("data-grouping", kind || "");
    }
    wrap.appendChild(svg); container.appendChild(wrap);
    function padAt(e) {
      var b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H;
      var c = Math.floor((x - X0) / (PW + GAP)), r = 6 - Math.floor((y - Y0) / (PH + GAP));
      if (c < 0 || c > 5 || r < 1 || r > 6) return null;
      return (r - 1) * 6 + c;
    }
    function rowOf(p) { return Math.floor(p / 6) + 1; }
    function touched() {
      var s = [];
      Object.keys(ptrs).forEach(function (k) { ptrs[k].pads.forEach(function (p) { if (s.indexOf(p) < 0) s.push(p); }); });
      Object.keys(kb).forEach(function (k) { if (s.indexOf(kb[k]) < 0) s.push(kb[k]); });
      return s;
    }
    function push(e) { if (R.setPads) R.setPads(touched(), e && e.timeStamp); else R.input.pads = touched(); }
    function addPad(ptr, p) {
      if (p == null) return;
      var row = rowOf(p), have = ptr.pads.some(function (q) { return rowOf(q) === row; });
      if (!have) { ptr.pads.push(p); if (A) { A.ui("pad", row); A.touchVib(); } }
    }
    svg.addEventListener("pointerdown", function (e) {
      var p = padAt(e); if (p == null) return;
      svg.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { pads: [], shift: e.shiftKey };
      addPad(ptrs[e.pointerId], p);
      if (o.touchPressure && e.pointerType !== "mouse" && e.pressure > 0) o.touchPressure(e.pressure);
      push(e); e.preventDefault();
    });
    svg.addEventListener("pointermove", function (e) {
      var ptr = ptrs[e.pointerId]; if (!ptr) return;
      if (o.touchPressure && e.pointerType !== "mouse" && e.pressure > 0) o.touchPressure(e.pressure);
      if (ptr.shift) return;                              /* shift + click toggles one row, no dragging */
      addPad(ptr, padAt(e)); push(e);
    });
    function up(e) { if (ptrs[e.pointerId]) { delete ptrs[e.pointerId]; push(e); if (o.touchPressure) o.touchPressure(null); } }
    svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
    svg.addEventListener("keydown", function (e) {
      if (e.key === " ") { spaceHeld = true; e.preventDefault(); return; }
      if (/^[1-6]$/.test(e.key) && !e.repeat) {
        var r = +e.key, p = (r - 1) * 6;
        if (kb[r] != null) { if (spaceHeld) delete kb[r]; } else { kb[r] = p; if (A) { A.ui("pad", r); A.touchVib(); } }
        push(e); e.preventDefault();
      }
    });
    svg.addEventListener("keyup", function (e) {
      if (e.key === " ") { spaceHeld = false; kb = {}; push(e); return; }
      if (/^[1-6]$/.test(e.key) && !spaceHeld) { delete kb[+e.key]; push(e); }
    });
    svg.addEventListener("blur", function () { spaceHeld = false; kb = {}; push(); });

    function markGlyph(g, yang, rgb) {
      g.innerHTML = "";
      if (yang) U.s("rect", { x: 0, y: 0, width: 32, height: 6, rx: 2, fill: "currentColor" }, g);
      else { U.s("rect", { x: 0, y: 0, width: 13, height: 6, rx: 2, fill: "currentColor" }, g); U.s("rect", { x: 19, y: 0, width: 13, height: 6, rx: 2, fill: "currentColor" }, g); }
    }
    function update(T) {
      var rows = R.set.handheld.rows(T), tp = touched();
      if (o.showInput && R.lastPads) R.lastPads.forEach(function (q) { if (tp.indexOf(q) < 0) tp.push(q); });   /* pads a replay or a take touches (the play page) */
      rows.forEach(function (rw) {
        var rgb = rw.rgb; bands[rw.row].setAttribute("fill", "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")");
        var yang = rw.state === "yang" || rw.state === "toYin";
        if (marks[rw.row]._yang !== yang) { marks[rw.row]._yang = yang; markGlyph(marks[rw.row], yang); }
      });
      var sector = R.set.sectorNow();
      pads.forEach(function (el, p) {
        var on = tp.indexOf(p) >= 0; if (el._on !== on) { el._on = on; el.setAttribute("class", "face-pad" + (on ? " is-touched" : "")); }
        var t = texts[p];
        if (frets) { var op = R.set.handheld.options || {}, n = C.noteName(C.note(rowOf(p), op.reverse ? 6 - sector : sector, "P3", p % 6 + 1, op.ruleUp)); if (t._n !== n) { t._n = n; t.textContent = n; } }   /* P3, as the state machine reads it (D8, D9 variants included) */
        else if (t._n) { t._n = null; t.textContent = ""; }
      });
    }
    return { el: wrap, svg: svg, update: update, setGrouping: setGrouping, setFrets: function (b) { frets = b; svg.classList.toggle("has-frets", b); }, touched: touched, wrap: wrap };
  }

  /* ---------------------------------------------------------------- the dial */
  function dial(container, o) {
    boot(); o = o || {};
    var R = o.R, ctx = o.ctx, phi = R.input.phi || 0, cx = 150, cy = 150, rad = 118, rin = 78;
    var svg = U.s("svg", { "class": "dial", viewBox: "0 0 300 176", role: "slider", tabindex: "0", "aria-valuemin": -90, "aria-valuemax": 90, "aria-label": "Tilt in degrees about the cube's long axis, from -90 to +90. Arrow keys change it by 1 degree." });
    function pt(deg, r) { var a = deg * Math.PI / 180; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; }
    var secs = [], T = N.mode.length;
    for (var s = 0; s < 7; s++) {
      var a0 = C.boundary(s), a1 = C.boundary(s + 1), p0 = pt(a0, rad), p1 = pt(a1, rad), q1 = pt(a1, rin), q0 = pt(a0, rin);
      var path = U.s("path", { "class": "dial-sec", d: "M" + p0[0] + " " + p0[1] + "A" + rad + " " + rad + " 0 0 1 " + p1[0] + " " + p1[1] + "L" + q1[0] + " " + q1[1] + "A" + rin + " " + rin + " 0 0 0 " + q0[0] + " " + q0[1] + "Z" }, svg);
      secs.push(path);
      var m = pt((a0 + a1) / 2, rad + 11), tx = U.s("text", { "class": "dial-mode", x: m[0], y: m[1] + 3, "text-anchor": "middle" }, svg); tx.textContent = N.mode[s];
      var mid = pt((a0 + a1) / 2, (rad + rin) / 2), nn = U.s("text", { "class": "dial-n", x: mid[0], y: mid[1] + 4, "text-anchor": "middle" }, svg); nn.textContent = s;
    }
    for (var b = 1; b < 7; b++) {
      var bd = C.boundary(b);
      [[bd - 5, bd + 5]].forEach(function (mg) { var u0 = pt(mg[0], rad), u1 = pt(mg[1], rad), v1 = pt(mg[1], rin), v0 = pt(mg[0], rin);
        U.s("path", { "class": "dial-margin", d: "M" + u0[0] + " " + u0[1] + "A" + rad + " " + rad + " 0 0 1 " + u1[0] + " " + u1[1] + "L" + v1[0] + " " + v1[1] + "A" + rin + " " + rin + " 0 0 0 " + v0[0] + " " + v0[1] + "Z" }, svg); });
      var near = Math.abs(bd) < 20, lp = pt(bd, rin - 10), lt = U.s("text", { "class": "dial-b", x: lp[0] + (near ? (bd < 0 ? -2 : 2) : 0), y: lp[1] + 3, "text-anchor": near ? (bd < 0 ? "end" : "start") : "middle" }, svg); lt.textContent = bd.toFixed(1) + "°";   /* inside the ring, clear of the sector numbers and of each other */
    }
    var needle = U.s("g", { "class": "dial-needle" }, svg);
    U.s("rect", { x: -26, y: -10, width: 52, height: 20, rx: 4, "class": "dial-cube" }, needle); U.s("line", { x1: 0, y1: -10, x2: 0, y2: -(rin - 14), "class": "dial-hand" }, needle);
    var cubeShadow = U.s("line", { x1: cx - rad - 8, y1: cy, x2: cx + rad + 8, y2: cy, "class": "dial-base" }, svg);
    var read = U.h("p", { "class": "fx-big dial-read" }), hyst = U.h("p", { "class": "fx-cap dial-hyst" });
    var wrap = U.h("div", { "class": "dial-wrap" });
    wrap.appendChild(svg); wrap.appendChild(read); wrap.appendChild(hyst);
    var bar = U.h("div", { "class": "fx-controls" }); wrap.appendChild(bar);
    container.appendChild(wrap);

    function setPhi(v, say) {
      phi = Math.max(-90, Math.min(90, v)); R.input.accel = null; R.input.phi = phi; R.input.deviceTilt = false; update();
      if (say && ctx) setTimeout(function () { ctx.say(words()); }, 40);   /* the sector is taken at the next 10 ms scan (C.7) */
    }
    function words() { var s = R.set.sectorNow(); return "Tilt " + (phi >= 0 ? "+" : "−") + Math.abs(Math.round(phi)) + "°: sector " + s + ", " + N.mode[s] + "."; }
    function fromPointer(e) {
      var b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 300, y = (e.clientY - b.top) / b.height * 176;
      var deg = Math.atan2(x - cx, cy - y) * 180 / Math.PI; return Math.max(-90, Math.min(90, deg));
    }
    var drag = false;
    svg.addEventListener("pointerdown", function (e) { drag = true; svg.setPointerCapture(e.pointerId); setPhi(fromPointer(e), true); e.preventDefault(); });
    svg.addEventListener("pointermove", function (e) { if (drag) setPhi(fromPointer(e)); });
    svg.addEventListener("pointerup", function () { if (drag && ctx) setTimeout(function () { ctx.say(words()); }, 40); drag = false; });
    svg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") { setPhi(Math.round(phi) + 1, true); e.preventDefault(); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { setPhi(Math.round(phi) - 1, true); e.preventDefault(); }
    });
    function update() {
      var s = R.set.sectorNow(), pp = pt(phi, 0);
      needle.setAttribute("transform", "translate(" + cx + " " + cy + ") rotate(" + phi + ")");
      secs.forEach(function (el, i) { el.setAttribute("class", "dial-sec" + (i === s ? " is-on" : "")); });
      svg.setAttribute("aria-valuenow", Math.round(phi)); svg.setAttribute("aria-valuetext", words());
      read.textContent = words();
    }
    /* C.7's example: from sector 3, 15.0, 18.5, 62.0 and 44.0 degrees give 3, 4, 4 and 5 */
    var HY = [15.0, 18.5, 62.0, 44.0], hi = 0;
    var tryBtn = U.h("button", { type: "button", "class": "fx-btn" }, "Try the hysteresis");
    tryBtn.addEventListener("click", function () {
      if (hi === 0) { R.input.phi = 0; R.input.accel = null; }
      var v = HY[hi % 4]; hi++; setPhi(v, false);
      setTimeout(function () { var res = [], prev = 3; HY.forEach(function (x) { prev = C.sector(x, prev, 5); res.push(x.toFixed(1) + "° → " + prev); });
        hyst.textContent = "C.7's example, from sector 3: " + res.join(", ") + ". (Taken from the page's rule: a new sector needs the reading more than 5° from each of its boundaries.)"; if (ctx) ctx.say(words()); }, 60);
    });
    bar.appendChild(tryBtn);
    var tilt = null;
    if (root.DeviceMotionEvent && location.protocol !== "file:" && root.isSecureContext) {
      tilt = U.h("button", { type: "button", "class": "fx-btn", "aria-pressed": "false" }, "Use device tilt");
      var on = false;
      function handler(ev) {
        var g = ev.accelerationIncludingGravity; if (!g || g.x == null) return;
        /* the phone's tilt about its long axis (y): cube ay := phone ax, az := phone az, ax := phone ay; g = 9.80665 m/s2 */
        R.input.accel = [g.y / 9.80665, g.x / 9.80665, g.z / 9.80665]; R.input.deviceTilt = true;
        var a = R.input.accel; if (C.accelAccepted(a[0], a[1], a[2])) { phi = C.phiFromAccel(a[0], a[1], a[2]); update(); }
      }
      tilt.addEventListener("click", function () {
        if (on) { root.removeEventListener("devicemotion", handler); on = false; R.input.accel = null; tilt.setAttribute("aria-pressed", "false"); return; }
        function go() { root.addEventListener("devicemotion", handler); on = true; tilt.setAttribute("aria-pressed", "true"); }
        if (root.DeviceMotionEvent.requestPermission) root.DeviceMotionEvent.requestPermission().then(function (s) { if (s === "granted") go(); }).catch(function () { });
        else go();
      });
      bar.appendChild(tilt);
    }
    update();
    return { el: wrap, update: update, setPhi: setPhi, phi: function () { return phi; }, words: words };
  }

  root.HCS_FACE = { face: face, dial: dial };
  if (typeof module !== "undefined" && module.exports) module.exports = root.HCS_FACE;
})(this);
