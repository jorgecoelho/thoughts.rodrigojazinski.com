/* Structure and Becoming, guided edition: the runner (BRIEF.md section 1.4).
   The page advances the state machine of hcs-state.js from the real clock, scan by scan; the tests advance it directly.
   The runner owns the inputs (pads, pressure, tilt), accepts scripted presses (so that presets and "Cast again now" are
   real presses, read by the same C.6 rules), and tells its listeners which trace events are new. `rate` scales the clock for
   playback ("slowed" is rate 0.25 and is always labelled as slowed); live touch is read at rate 1. */
(function (root) {
  "use strict";
  var C, S, N;
  function boot() { C = root.HCS; S = root.HCS_STATE; N = root.HCS_NAMES; }

  function create(opts) {
    boot(); opts = opts || {};
    var R = { rate: 1, running: false, feed: null, tap: null, lastPads: [], subs: [], ticks: [], script: [], input: { phi: opts.phi === undefined ? 0 : opts.phi, p: opts.p === undefined ? 0 : opts.p, pads: [] }, seen: 0, timer: 0, t0: 0, base: 0, last: 0 };
    function fresh(programme, over) {
      R.set = S.create(C, N, Object.assign({ programme: programme || opts.programme || "casting", mapping: opts.mapping || "B" }, over || {}));
      R.seen = 0; R.script = [];
    }
    fresh();
    function padsAt(T) {
      var pads = R.input.pads.slice();
      R.script.forEach(function (s) { if (T >= s.from && T < s.to && pads.indexOf(s.pad) < 0) pads.push(s.pad); });
      R.script = R.script.filter(function (s) { return s.to > T; });
      return pads;
    }
    /* Touches arrive as events between ticks. Each is placed at the scan its time stamp falls in, and a touch that begins is held
       for at least one scan, so that a slow frame (the page catching up several scans at once) neither loses a short tap nor
       moves a touch to another scan, which would change the temporal signature (C.6). */
    function takeQueued(T) {
      while (R.queue.length && R.queue[0].T <= T) {
        var q = R.queue.shift(), added = q.pads.some(function (p) { return R.input.pads.indexOf(p) < 0; });
        R.input.pads = q.pads;
        if (added) break;                                 /* what follows is read at the next scan */
      }
    }
    R.queue = [];
    R.setPads = function (pads, stamp) {
      if (R.feed) return;                                /* a take is playing: its own inputs are read, not the face's */
      var now = performance.now();
      if (!R.running || typeof stamp !== "number" || stamp > now + 50 || stamp < now - 5000) { if (!R.running) { R.queue = []; R.input.pads = pads; return; } stamp = now; }
      var T = Math.max(R.set.T, R.base + (stamp - R.t0) * R.rate);
      if (R.queue.length && R.queue[R.queue.length - 1].T > T) T = R.queue[R.queue.length - 1].T;
      R.queue.push({ T: T, pads: pads.slice() });
    };
    function scan() {
      if (R.feed) R.feed(R.set.T);                     /* a take being played back sets the inputs of this scan (the play page) */
      else if (R.queue.length) takeQueued(R.set.T);
      var inp = { pads: padsAt(R.set.T) };
      if (R.input.accel) inp.accel = R.input.accel; else if (typeof R.input.phi === "number") inp.phi = R.input.phi;
      if (R.input.P != null) inp.P = R.input.P; else inp.p = R.input.p;
      R.lastPads = inp.pads;
      if (R.tap) R.tap(R.set.T, inp);                  /* a take being recorded keeps the inputs of every scan (the play page) */
      R.set.scan(inp);
    }
    function flush() {
      var tr = R.set.trace;
      if (tr.length > R.seen) { var ev = tr.slice(R.seen); R.seen = tr.length; R.subs.forEach(function (f) { f(ev, R); }); }
      R.ticks.forEach(function (f) { f(R.set.T, R); });
    }
    function tick() {
      var now = performance.now();
      if (document.hidden || now - R.last > 2000) R.t0 += now - R.last - 10;     /* a hidden or suspended tab: do not catch up; a slow frame is not a pause */
      R.last = now;
      var target = R.base + (now - R.t0) * R.rate, n = 0;
      while (R.set.T <= target && n++ < 400) scan();
      flush();
    }
    R.on = function (fn) { R.subs.push(fn); };
    R.onTick = function (fn) { R.ticks.push(fn); };
    R.start = function () {
      if (R.running) return;
      R.running = true; R.base = R.set.T; R.t0 = performance.now(); R.last = R.t0;
      R.timer = setInterval(tick, 10);
    };
    R.stop = function () { R.running = false; clearInterval(R.timer); R.timer = 0; };
    R.setRate = function (r) { R.base = R.set.T; R.t0 = performance.now(); R.rate = r; };
    /* Run at once, without waiting: preparation that is not part of what is shown (setting the face, the press itself). */
    R.fast = function (ms) { var end = R.set.T + ms; while (R.set.T < end) scan(); R.seen = R.set.trace.length; };
    R.fastUntil = function (pred, maxMs) { var end = R.set.T + (maxMs || 20000); while (!pred(R.set) && R.set.T < end) scan(); R.seen = R.set.trace.length; };
    /* A press: pads touched in turn, spacing ms apart, held hold ms after the last. Set time, from `from` (default: now). */
    R.press = function (pads, spacing, hold, from) {
      var T0 = from === undefined ? R.set.T : from, last = T0 + spacing * (pads.length - 1), end = last + Math.max(10, hold === undefined ? 50 : hold);
      pads.forEach(function (p, i) { R.script.push({ pad: p, from: T0 + i * spacing, to: end }); });
      return last;
    };
    R.reset = function (programme, over) { var was = R.running; R.stop(); R.queue = []; fresh(programme, over); if (was) R.start(); };
    R.refresh = function () { flush(); };
    return R;
  }

  /* A press (rows 1 to 6, column 1) that gives a wanted result, found by searching the spacing as verify_core.mjs does. */
  function findSpacing(pads, pred) {
    boot();
    for (var s = 10; s <= 10000; s += 10) if (pred(C.signature(pads, s * (pads.length - 1)), s)) return s;
    return null;
  }
  var RUN = { create: create, findSpacing: findSpacing, ROWS_UP: [0, 6, 12, 18, 24, 30], DIAG: [0, 7, 14, 21, 28, 35], RDIAG: [35, 28, 21, 14, 7, 0] };
  if (typeof module !== "undefined" && module.exports) module.exports = RUN; else root.HCS_RUN = RUN;
})(this);
