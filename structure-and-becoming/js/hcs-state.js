/* Structure and Becoming, guided edition: the set, scan by scan (BRIEF.md §1.4; the essay's Appendix C, C.3, C.6 to C.9).
   Two objects and a channel between them, as section 6.2 and Figure 18 require: the handheld cube owns the state,
   reads the gestures, plays and sends messages; the display cube keeps only what the messages tell it.

   Time. Inputs (pads, pressure, tilt) are read on 10 ms scans (C.6, C.7). Outputs carry exact milliseconds,
   because C.8 starts step j at (j - 1)d after the end of the pressure window and d is rarely a multiple of 10
   (833 ms at p = 0.5, Table 8). Time is advanced by the caller, scan by scan, so every test is exact and instant.
   Where BRIEF.md says "a counter of 10 ms scans", the essay's timings win (README, "Where the briefs and the
   essay differ").

   Every output is one event in set.trace, tagged with the clause it comes from (src), so that a page can link
   any event back to the essay: MIDI (kind "midi"), OSC ("osc"), messages ("msg": cast, step, route, stop, mark),
   lights ("row", "rowPulse", "pulse") and notes for the log that are not outputs ("info"). */
(function (root) {
  "use strict";

  var SCAN = 10;
  var RELATION_BY_SECTOR = ["kingWen", "nuclear", "exchange", "cloud", "neighbours", "complement", "inversion"];

  function create(C, NAMES, opts) {
    opts = opts || {};
    var trace = [], seq = 0, queue = [];
    var set = { T: 0, trace: trace };

    function emit(t, kind, data, src) {
      var e = { t: t, kind: kind, src: src };
      for (var k in data) e[k] = data[k];
      trace.push(e);
      return e;
    }
    /* ------------------------------------------------------------ the scheduler (exact ms) */
    function at(t, tag, fn, final) { queue.push({ t: t, seq: seq++, tag: tag, fn: fn, final: !!final }); }
    function takeDue(pred) {
      var due = queue.filter(pred).sort(function (a, b) { return a.t - b.t || a.seq - b.seq; });
      if (!due.length) return null;
      var it = due[0]; queue.splice(queue.indexOf(it), 1); return it;
    }
    function runWhile(pred) { var it; while ((it = takeDue(pred))) it.fn(it.t); }
    function cancel(tag) { queue = queue.filter(function (it) { return it.tag !== tag; }); }

    /* ============================================================ the channel */
    var channel = {
      send: function (t, msg, src) {
        var e = emit(t, "msg", msg, src);
        display.receive(t, e);
      }
    };

    /* ============================================================ the handheld cube */
    var H = {
      programme: opts.programme || "casting",           /* C.6 start-up: Casting */
      face: 0,                                            /* hexagram 2, all lines yin */
      P: 0,                                               /* pressure 0 */
      S: null,                                            /* no accepted tilt reading yet: sector 3 until then */
      castNo: 1,                                          /* the next cast is number 1 */
      prevPads: [], press: null, episode: [null, null, null, null, null, null, null],
      pending: null, cur: null, A: null, B: null,
      options: {                                          /* reference design; variants (Appendix F) override */
        order: null, engine: null, rule: null, ruleUp: false, hysteresis: 5,
        /* Appendix F variants; every default is the reference design */
        orientation: null,          /* D9: "eight" (the prototype's) or "six" face-up orientations and "no dominant axis" */
        axis: "rows",               /* D9: "columns" reads the tilt about the axis parallel to the columns */
        reverse: false,             /* D9: the face turned away from the player brighter */
        continuous: false,          /* D9: continuous tilt, each line gliding by a semitone (P2) */
        triggerRows: 6,             /* D5: a cast trigger of two to five rows (touch order completes the route) */
        playerOrder: [],            /* D5: an order chosen by the player before the cast (order "PLAYER") */
        positional: false           /* D3: trigram order read by the positional rule on the handheld cube */
      }
    };
    function sectorNow() { return H.S === null ? 3 : H.S; }
    function modeIdx(s) { return H.options.reverse ? 6 - s : s; }          /* D9: brightness reversed */
    function rowsOf(pads) { var r = [false, false, false, false, false, false, false]; pads.forEach(function (p) { r[C.padRow(p)] = true; }); return r; }
    function transitionActive() { return !!(H.pending || H.cur); }

    function rowState(T, rowN) {
      var c = H.cur;
      if (c && c.step && !c.step.silence && !c.step.still && c.step.line === rowN && T < c.step.endT)
        return C.line(H.face, rowN) ? "toYin" : "toYang";
      return C.line(H.face, rowN) ? "yang" : "yin";
    }
    function emitRows(t, rows, src) {
      rows.forEach(function (r) { emit(t, "row", { row: r, state: rowState(t, r) }, src || ["C.8"]); });
    }
    /* The face's lights at time T: a row is one band (C.8), before and after the global 0.7. */
    H.rows = function (T) {
      var out = [];
      for (var r = 1; r <= 6; r++) {
        var st = rowState(T, r), rgb = C.RGB[st], c = H.cur, val;
        if (c && c.step && c.step.still && T >= c.step.startT && T < c.step.endT) {
          val = pulseRgb(rgb, [C.LEVEL.global], T - c.step.startT, c.step.endT - c.step.startT);
        } else val = C.light(rgb, [C.LEVEL.global]);
        out.push({ row: r, state: st, rgb: val });
      }
      return out;
    };

    function sendMode(t) {
      var s = sectorNow();
      emit(t, "osc", { addr: "/cube/mode", args: [s, NAMES.mode[modeIdx(s)]] }, ["C.7", "C.8"]);
    }
    function sendMark(t) {
      channel.send(t, { type: "mark", A: H.A === null ? null : C.kw(H.A), B: H.B === null ? null : C.kw(H.B),
                        relation: RELATION_BY_SECTOR[sectorNow()] }, ["C.3", "C.9"]);
    }

    set.setProgramme = function (key) {               /* how a programme is chosen is open (D15) */
      H.programme = key;
      if (key === "exploring") { H.A = null; H.B = null; sendMark(set.T); }
    };

    /* ------------------------------------------------------------ one scan */
    set.scan = function (input) {
      input = input || {};
      var T = set.T;
      runWhile(function (it) { return it.t < T; });

      /* Tilt (C.7) */
      var phi = null, op = H.options, gravity = null;
      if (input.accel) {
        var a = input.accel;
        if (C.accelAccepted(a[0], a[1], a[2])) { phi = op.axis === "columns" ? C.phiFromAccelColumns(a[0], a[1], a[2]) : C.phiFromAccel(a[0], a[1], a[2]); gravity = a; }
      } else if (typeof input.phi === "number") { phi = input.phi; var rad = phi * Math.PI / 180; gravity = [0, Math.sin(rad), Math.cos(rad)]; }
      if (phi !== null) {
        var before = sectorNow();
        H.phi = phi;
        if (op.orientation) H.S = (op.orientation === "six" ? C.orientationSix : C.orientationEight)(gravity[0], gravity[1], gravity[2]).sector;   /* D9: no hysteresis */
        else H.S = C.sector(phi, H.S, op.hysteresis);
        if (sectorNow() !== before) {
          sendMode(T);
          if (H.programme === "exploring") sendMark(T);
        }
      }

      /* Pressure (C.7): the reported value, in thousandths */
      if (typeof input.P === "number") H.P = input.P;
      else if (typeof input.p === "number") H.P = C.pressureFromP(input.p);

      /* Touch (C.6) */
      var pads = (input.pads || []).slice().sort(function (x, y) { return x - y; });
      var nowRows = rowsOf(pads), prevRows = rowsOf(H.prevPads);
      if (pads.length && !H.press) {
        H.press = { start: T, order: [], seen: {}, rowFirst: {}, rowOrder: [], triggered: false, maxP: H.P };
      }
      if (H.press) {
        var pr = H.press;
        pads.forEach(function (p) {
          if (H.prevPads.indexOf(p) >= 0) return;
          if (!pr.seen[p]) { pr.seen[p] = true; pr.order.push(p); }
          var r = C.padRow(p), c = C.padCol(p);
          if (!pr.rowFirst[r]) { pr.rowFirst[r] = { t: T, col: c }; pr.rowOrder.push(r); }
          else if (pr.rowFirst[r].t === T && c < pr.rowFirst[r].col) pr.rowFirst[r].col = c;
        });
        pr.maxP = Math.max(pr.maxP, H.P);
      }
      if (H.pending) H.pending.maxP = Math.max(H.pending.maxP, H.P);

      for (var r = 1; r <= 6; r++) {
        if (nowRows[r] && !prevRows[r]) H.episode[r] = { cast: false, inTransition: transitionActive() };
        if (!nowRows[r] && prevRows[r]) {
          var ep = H.episode[r]; H.episode[r] = null;
          /* Setting: a row's line toggles on release, unless a cast was triggered while it was touched;
             during a transition setting touches toggle nothing (C.6). */
          if (ep && !ep.cast && !ep.inTransition && !transitionActive()) {
            H.face = C.flip(H.face, r);
            emit(T, "info", { what: "toggle", row: r, face: C.kw(H.face) }, ["C.6"]);
            emitRows(T, [r], ["C.6", "C.8"]);
          }
        }
      }
      var touchedRows = [1, 2, 3, 4, 5, 6].filter(function (x) { return nowRows[x]; }).length;
      if (H.press && !H.press.triggered && touchedRows >= H.options.triggerRows) {          /* D5: the reference trigger needs all six */
        H.press.triggered = true;
        for (var rr = 1; rr <= 6; rr++) if (H.episode[rr]) H.episode[rr].cast = true;
        trigger(T);
      }
      if (!pads.length) H.press = null;
      H.prevPads = pads;

      if (H.pending && T === H.pending.windowEnd) startCast(T);
      runWhile(function (it) { return it.t <= T; });
      set.T = T + SCAN;
      return T;
    };
    set.run = function (ms, input) { var end = set.T + ms; while (set.T < end) set.scan(input); };

    /* ------------------------------------------------------------ cast trigger, pressure window (C.6, C.7) */
    function trigger(T) {
      var pr = H.press;
      if (H.programme === "exploring") {                 /* a press marks instead of casting (C.3, 6.2) */
        if (H.A === null || H.B !== null) { H.A = H.face; H.B = null; } else H.B = H.face;
        sendMark(T);
        return;
      }
      if (H.pending) {                                    /* before the previous window ended: ignored */
        emit(T, "info", { what: "ignored press" }, ["C.6"]);
        return;
      }
      var c = H.cur;
      if (c && c.step && c.step.endT === T && c.step.final) runWhile(function (it) { return it.tag === c.no && it.t <= T; });
      if (H.cur) stop(T);
      H.pending = {
        triggerT: T, windowEnd: T + 100, maxP: pr.maxP, pads: pr.order.slice(), w: T - pr.start,
        rowOrder: pr.rowOrder.slice(), cols: (function () { var m = {}; for (var k in pr.rowFirst) m[k] = pr.rowFirst[k].col; return m; })()
      };
      emit(T, "info", { what: "cast press", pads: H.pending.pads, w: H.pending.w }, ["C.6"]);
    }

    function programmeSetup() {
      var o = H.options, p = H.programme;
      return {
        engine: o.engine || (p === "playing" ? "pressure" : p === "teaching" ? "coins" : "yarrow"),
        order: o.order || (o.triggerRows < 6 || p === "playing" ? "TOUCH" : "BOTTOM_UP"),
        rule: o.rule || (p === "playing" ? "P3" : "P2"),
        teaching: p === "teaching"
      };
    }

    function startCast(T) {
      var pd = H.pending; H.pending = null;
      var ps = programmeSetup();
      var P = pd.maxP, q = C.level(P), o = sectorNow(), t = C.signature(pd.pads, pd.w), sd = C.seed(o, q, t);
      var start = H.face, lines;
      if (ps.engine === "prototype") { var pe = C.oldEngine(o, q, t, q); sd = pe.seed; lines = pe.lines.slice(); }       /* D6, D7: the prototype's engine (C.11); every cast a change */
      else if (ps.engine === "pressure") lines = C.pressureLines(sd, q).slice();
      else lines = C.castLines(sd, start, ps.engine === "coins" ? C.COINS : C.YARROW);
      var dest = start; lines.forEach(function (i) { dest = C.flip(dest, i); });
      var kind = ps.order === "TRIGRAM" && H.options.positional ? "POSITIONAL" : ps.order;       /* D3: positional rule on the handheld cube */
      var ord = C.order(lines, kind, { touchRows: kind === "PLAYER" ? H.options.playerOrder : pd.rowOrder, seed: sd });
      var d = ps.teaching ? C.TEACHING_STEP_MS : C.stepMs(P);
      var c = H.cur = {
        no: H.castNo++, programme: H.programme, start: start, dest: dest, order: ord, k: ord.length, d: d,
        P: P, q: q, o: o, t: t, seed: sd, vel: C.velocity(P), rule: ps.rule, cols: pd.cols, teaching: ps.teaching,
        step: null, routeIndex: 0, routes: null
      };
      emit(T, "info", { what: "seed", P: P, q: q, o: o, t: t, w: pd.w, pads: pd.pads, seed: sd, lines: lines }, ["C.4", "C.5", "C.6", "C.7"]);
      /* d is not one of C.9's fields; the display cube needs it to end each step (README, "What could not be
         implemented exactly as written"). It travels as stepMs, marked as an addition. */
      channel.send(T, { type: "cast", cast: c.no, programme: c.programme, start: C.kw(start), dest: C.kw(dest),
                        order: ord.slice(), sector: o, level: q, seed: sd, stepMs: d }, ["C.9", "C.6"]);
      if (c.teaching) { c.routes = C.permutations(ord); startRoute(c, 0, T); }
      else playRoute(c, ord, T);
    }

    /* ------------------------------------------------------------ playing a route (C.8) */
    function playRoute(c, ord, T) {
      c.playing = ord; c.face0 = H.face;
      if (!ord.length) stillStep(c, T); else beginStep(c, 1, T);
    }
    function noteFor(c, ln) {
      if (H.options.continuous && c.rule === "P2" && typeof H.phi === "number") return C.noteContinuous(ln, H.phi);     /* D9: gliding, P2 */
      return C.note(ln, modeIdx(sectorNow()), c.rule, c.rule === "P3" ? c.cols[ln] : undefined, H.options.ruleUp);
    }
    function sendF(c, t, num, den) {
      emit(t, "midi", { type: "cc", ch: 1, cc: 74, value: C.cc74(num, den) }, ["C.8"]);
      emit(t, "osc", { addr: "/cube/timbre", args: [num / den] }, ["C.8"]);
    }
    function beginStep(c, j, T) {
      var k = c.playing.length, ln = c.playing[j - 1], d = c.d;
      sendF(c, T, k - j + 1, k);
      var n = noteFor(c, ln);
      c.step = { j: j, line: ln, note: n, startT: T, endT: T + d, final: false };
      emit(T, "midi", { type: "on", ch: 1, note: Math.round(n), vel: c.vel }, ["C.8"]);
      emit(T, "osc", { addr: "/cube/note", args: [ln, n, c.vel, 1] }, ["C.8"]);
      emitRows(T, [ln]);
      channel.send(T, { type: "step", cast: c.no, step: j, line: ln }, ["C.9", "C.8"]);
      for (var m = 1; 20 * m < d; m++) (function (m) {
        at(T + 20 * m, c.no, function (t) { sendF(c, t, (k - j + 1) * d - 20 * m, k * d); });
      })(m);
      c.step.final = (j === k) && !c.teaching;
      at(T + d, c.no, function (t) { endStep(c, j, t); }, c.step.final);
    }
    function endStep(c, j, T) {
      var k = c.playing.length, st = c.step;
      emit(T, "midi", { type: "off", ch: 1, note: Math.round(st.note) }, ["C.8"]);
      emit(T, "osc", { addr: "/cube/note", args: [st.line, st.note, 0, 0] }, ["C.8"]);
      H.face = C.flip(H.face, st.line);
      c.step = null;
      emitRows(T, [st.line]);
      if (j < k) beginStep(c, j + 1, T);
      else { sendF(c, T, 0, 1); routeEnd(c, T); }
    }
    function stillStep(c, T) {
      var d = c.d, notes = [];
      sendF(c, T, 0, 1);
      for (var ln = 1; ln <= 6; ln++) {
        var n = noteFor(c, ln); notes.push({ line: ln, note: n });
        emit(T, "midi", { type: "on", ch: 1, note: Math.round(n), vel: c.vel }, ["C.8"]);
        emit(T, "osc", { addr: "/cube/note", args: [ln, n, c.vel, 1] }, ["C.8"]);
      }
      c.step = { j: 1, still: true, notes: notes, startT: T, endT: T + d, final: !c.teaching };
      emit(T, "rowPulse", { dur: d }, ["C.8"]);
      for (var m = 1; 20 * m < d; m++) at(T + 20 * m, c.no, function (t) { sendF(c, t, 0, 1); });
      at(T + d, c.no, function (t) {
        notes.forEach(function (x) {
          emit(t, "midi", { type: "off", ch: 1, note: Math.round(x.note) }, ["C.8"]);
          emit(t, "osc", { addr: "/cube/note", args: [x.line, x.note, 0, 0] }, ["C.8"]);
        });
        c.step = null;
        sendF(c, t, 0, 1);
        routeEnd(c, t);
      }, c.step.final);
    }
    function routeEnd(c, T) {
      if (!c.teaching) { finish(c, T); return; }
      /* Teaching: one step of silence; no note, f = 0 with nothing sent, the face shows the start (C.3). */
      H.face = c.start;
      var last = c.routeIndex === c.routes.length - 1;
      c.step = { silence: true, startT: T, endT: T + c.d, final: last };
      emitRows(T, [1, 2, 3, 4, 5, 6], ["C.3"]);
      at(T + c.d, c.no, function (t) {
        c.step = null;
        if (last) { H.face = c.dest; emitRows(t, [1, 2, 3, 4, 5, 6], ["C.3"]); finish(c, t); }
        else startRoute(c, c.routeIndex + 1, t);
      }, last);
    }
    function startRoute(c, i, T) {
      c.routeIndex = i;
      channel.send(T, { type: "route", cast: c.no, route: i + 1, total: c.routes.length }, ["C.9", "C.3"]);
      playRoute(c, c.routes[i], T);
    }
    function finish(c, T) { if (H.cur === c) H.cur = null; emit(T, "info", { what: "end", cast: c.no }, ["C.8"]); }

    /* ------------------------------------------------------------ stop (C.6, C.8, Table 8) */
    function stop(T) {
      var c = H.cur, st = c.step, done;
      if (st && st.silence) done = c.playing.length;     /* of the route just played, which counts as played */
      else if (st && st.still) done = 0;
      else if (st) done = st.endT <= T ? st.j : st.j - 1;
      else done = 0;
      if (st && !st.silence) {
        var sounding = st.still ? st.notes : [{ line: st.line, note: st.note }];
        sounding.forEach(function (x) {
          emit(T, "midi", { type: "off", ch: 1, note: Math.round(x.note) }, ["C.6", "C.8"]);
          emit(T, "osc", { addr: "/cube/note", args: [x.line, x.note, 0, 0] }, ["C.6", "C.8"]);
        });
      }
      emit(T, "midi", { type: "cc", ch: 1, cc: 123, value: 0 }, ["C.6", "C.8"]);
      emit(T, "osc", { addr: "/cube/mute", args: [] }, ["C.6", "C.8"]);
      cancel(c.no);
      channel.send(T, { type: "stop", cast: c.no, completed: done }, ["C.9", "C.6"]);
      H.face = c.dest; c.step = null; H.cur = null;
      emitRows(T, [1, 2, 3, 4, 5, 6], ["C.6"]);
    }

    /* ============================================================ the display cube */
    var display = {
      mapping: opts.mapping || "B", cue: opts.cue !== false,
      received: {}, cast: null, prev: [], mark: null, lastValid: null, pulses: []
    };
    function pos(v) { return display.mapping === "A" ? C.posA(v) : C.posB(v); }
    function wraps(a, b) { return display.mapping !== "A" && display.cue && C.isWrapStep(pos(a), pos(b)); }

    display.receive = function (t, m) {
      if (m.type === "cast") {
        var start = C.val(m.start), dest = C.val(m.dest), D = C.differing(start, dest);
        var ok = m.order.length === D.length && D.every(function (x) { return m.order.indexOf(x) >= 0; });
        if (!ok) { emit(t, "info", { what: "rejected cast", cast: m.cast }, ["C.9"]); return; }
        display.received[m.cast] = true;
        var samePair = display.cast && display.cast.start === start && display.cast.dest === dest;
        if (samePair && !display.cast.teaching) display.prev = display.prev.concat([display.cast.played()]);
        else display.prev = [];
        display.mark = null;
        display.cast = castView(t, m, start, dest);
        return;
      }
      if (m.type === "mark") {
        var prevRel = display.mark && display.mark.relation;
        display.cast = null; display.prev = [];
        display.mark = { t: t, A: m.A === null ? null : C.val(m.A), B: m.B === null ? null : C.val(m.B), relation: m.relation,
                         kwStart: prevRel === "kingWen" && m.relation === "kingWen" ? display.mark.kwStart : t };
        return;
      }
      if (!display.received[m.cast] || !display.cast || display.cast.no !== m.cast) return;   /* not received: ignored */
      if (m.type === "step") display.cast.onStep(t, m);
      else if (m.type === "route") display.cast.onRoute(t, m);
      else if (m.type === "stop") display.cast.onStop(t, m);
    };

    /* What the display cube knows of a cast, from the messages alone (C.2, C.8, C.9). */
    function castView(t0, m, start, dest) {
      var cv = { no: m.cast, t0: t0, start: start, dest: dest, order: m.order, k: m.order.length, d: m.stepMs,
                 teaching: m.programme === "teaching", cloud: C.cloud(start, dest), steps: [], stopped: null,
                 route: C.routeOf(start, m.order), routes: null, routeNo: 0, routeT: null, playedRoutes: [] };
      if (cv.teaching) { cv.routes = C.permutations(m.order).map(function (o) { return C.routeOf(start, o); }); cv.d = C.TEACHING_STEP_MS; }
      cv.onStep = function (t, s) {
        cv.steps.push({ j: s.step, t: t, route: cv.routeNo });
        var r = cv.teaching ? cv.routes[cv.routeNo - 1] : cv.route;
        var a = r[s.step - 1], b = r[s.step];
        if (wraps(a, b)) { display.pulses.push({ t: t, cells: [a, b] }); emit(t, "pulse", { cells: [C.kw(a), C.kw(b)], dur: 150 }, ["C.1"]); }
      };
      cv.onRoute = function (t, r) { cv.routeNo = r.route; cv.routeT = t; cv.steps = []; };
      cv.onStop = function (t, s) { cv.stopped = { t: t, completed: s.completed }; };
      /* The end of the transition, from the messages and stepMs. */
      cv.endT = function () {
        if (cv.stopped) return cv.stopped.t;
        if (cv.teaching) return cv.routeNo === cv.routes.length ? cv.routeT + (Math.max(cv.k, 1) + 1) * cv.d : Infinity;
        return cv.t0 + Math.max(cv.k, 1) * cv.d;
      };
      /* The played route's cells between start and destination, once ended (C.8). */
      cv.played = function () {
        var n = cv.stopped ? cv.stopped.completed : cv.k;
        return cv.route.slice(1, n + 1).filter(function (v) { return v !== cv.dest; });
      };
      return cv;
    }

    function pulseRgb(rgb, factors, e, dur) {
      /* C.8: a pulse rises linearly to brightness 1.0, above the global 0.7, over the first half and falls back. */
      var num = 1, den = 1; factors.forEach(function (f) { num *= f[0]; den *= f[1]; });
      var half = dur / 2, x = e < half ? e : dur - e;     /* x / half in [0, 1] */
      return rgb.map(function (c) { return C.roundFrac(c * (num * half + (den - num) * x), den * half); });
    }
    function cell(role, rgb, lev) { return { role: role, rgb: rgb, level: lev }; }

    /* The display cube's lights at time T: 64 cells indexed by hexagram value. */
    display.view = function (T) {
      var out = [], v, G = C.LEVEL.global, i;
      function dimAll() { for (var x = 0; x < 64; x++) out[x] = cell("trigram", C.TRIGRAM_RGB[C.upper(x)], C.LEVEL.dim); }
      var mk = display.mark, cv = display.cast;
      if (mk && mk.relation === "kingWen") {
        for (v = 0; v < 64; v++) out[v] = cell("off", C.RGB.off, C.LEVEL.full);
        var e = (T - mk.kwStart) % 33500, idx = Math.min(63, Math.floor(e / 500));
        for (i = 1; i <= idx + 1; i++) out[C.val(i)] = cell("relation", C.RGB.relation, i === idx + 1 ? C.LEVEL.full : C.LEVEL.cloud);
      } else if (mk && mk.A !== null) {
        dimAll();
        var A = mk.A, lit = [A], rel = [];
        if (mk.relation === "cloud") {
          if (mk.B !== null) {
            C.cloud(A, mk.B).forEach(function (x) { out[x] = cell("cloud", C.RGB.cloud, C.LEVEL.cloud); lit.push(x); });
            out[mk.B] = cell("dest", C.RGB.dest, C.LEVEL.full);
          }
        } else if (mk.relation === "neighbours") rel = C.neighbours(A);
        else if (mk.relation === "complement") rel = [C.complement(A)];
        else if (mk.relation === "inversion") rel = [C.inversion(A)];
        else if (mk.relation === "exchange") rel = [C.exchange(A)];
        else if (mk.relation === "nuclear") rel = C.nuclearChain(A);
        rel.forEach(function (x) { out[x] = cell("relation", C.RGB.relation, C.LEVEL.full); lit.push(x); });
        out[A] = rel.indexOf(A) >= 0 ? cell("relation", C.RGB.relation, C.LEVEL.full) : cell("start", C.RGB.start, C.LEVEL.full);
        /* static wrap cue (C.1): pairs of lit cells joined only across a face, on appearance and every 3 s */
        var pairs = [];
        for (i = 0; i < lit.length; i++) for (var j = i + 1; j < lit.length; j++) if (wraps(lit[i], lit[j])) pairs.push([lit[i], lit[j]]);
        var ph = (T - mk.t) % 3000;
        if (ph < 150) pairs.forEach(function (p) { p.forEach(function (x) { out[x].pulse = ph; }); });
      } else if (cv) {
        dimAll();
        var endT = cv.endT(), ended = T >= endT;
        var seen = cv.steps.filter(function (s) { return s.t <= T; });   /* only the steps told by time T */
        var onPrev = [].concat.apply([], display.prev);
        cv.cloud.forEach(function (x) { out[x] = cell("cloud", C.RGB.cloud, ended ? C.LEVEL.dim : C.LEVEL.cloud); });
        onPrev.forEach(function (x) { out[x] = cell("route", C.RGB.route, C.LEVEL.cloud); });
        if (cv.teaching) {
          var played = cv.routes.slice(0, Math.max(0, cv.routeNo - 1));
          var curR = cv.routes[cv.routeNo - 1];
          var curDone = curR && (ended || T >= cv.routeT + Math.max(cv.k, 1) * cv.d);
          if (curDone) played = played.concat([cv.stopped && cv.stopped.completed < cv.k ? curR.slice(0, cv.stopped.completed + 1) : curR]);
          played.forEach(function (r) { r.forEach(function (x) { out[x] = cell("route", C.RGB.route, C.LEVEL.dim); }); });
          if (curR && !curDone) seen.forEach(function (s) {
            if (cv.stopped && s.j > cv.stopped.completed) return;
            var x = curR[s.j];
            if (cv.stopped) out[x] = cell("route", C.RGB.route, C.LEVEL.dim);
            else out[x] = cell("route", C.RGB.route, T < s.t + cv.d ? C.LEVEL.full : C.LEVEL.cloud);
          });
        } else {
          seen.forEach(function (s) {
            var x = cv.route[s.j];
            if (cv.stopped && s.j > cv.stopped.completed) return;      /* a step that is stopped leaves its cell off the route */
            if (!ended && T < s.t + cv.d) out[x] = cell("route", C.RGB.route, C.LEVEL.full);
            else out[x] = cell("route", C.RGB.route, C.LEVEL.cloud);
          });
        }
        /* start and destination at full; a cell that is both takes the start colour; the destination takes its
           own colour back when its step ends */
        var destStepLit = !ended && !cv.teaching && seen.some(function (s) { return s.j === cv.k && T < s.t + cv.d; });
        var destTeach = cv.teaching && !ended && out[cv.dest].role === "route" && out[cv.dest].level === C.LEVEL.full;
        if (!destStepLit && !destTeach) out[cv.dest] = cell("dest", C.RGB.dest, C.LEVEL.full);
        out[cv.start] = cell("start", C.RGB.start, C.LEVEL.full);
      } else dimAll();                                    /* start-up, and Exploring before A is marked */

      for (v = 0; v < 64; v++) {
        var o = out[v], f = [o.level, G];
        var p = display.pulses.filter(function (q) { return T >= q.t && T < q.t + 150 && q.cells.indexOf(v) >= 0; })[0];
        if (p) o.pulse = T - p.t;
        o.rgb = o.pulse !== undefined ? pulseRgb(o.rgb, f, o.pulse, 150) : C.light(o.rgb, f);
        o.kw = C.kw(v);
      }
      return out;
    };

    set.handheld = H; set.display = display; set.channel = channel;
    set.sendRaw = function (msg) { channel.send(set.T, msg, ["test"]); };
    set.sectorNow = sectorNow;
    return set;
  }

  var API = { create: create, SCAN: SCAN, RELATION_BY_SECTOR: RELATION_BY_SECTOR };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.HCS_STATE = API;
})(this);
