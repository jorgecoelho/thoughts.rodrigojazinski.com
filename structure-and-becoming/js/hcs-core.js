/* Structure and Becoming, guided edition: every rule of the essay as pure functions (BRIEF.md §1.1).
   No access to the page. Each function names the clause it transcribes. Hexagram values are integers 0 to 63,
   line i = bit i - 1, yang = 1 (section 3.1, C.1). Lines are numbered 1 to 6 wherever a function takes or
   returns lines. Pressure is held as an integer number of thousandths, P = round(1,000p), so that every
   rule that depends on it (level, velocity, step duration) is integer arithmetic, as C.3 and the C preamble
   require. Names are never spelt here: they come from hcs-names.js. */
(function (root) {
  "use strict";

  /* ---------------------------------------------------------------- the table (Appendix A) */
  /* Loaded at build from hcs_hexagrams_v1_0_0.csv: rows of {kw, pinyin, unicodeName, lines, value, lower,
     upper, posA, posB, inversionKw, complementKw, nuclearKw}. */
  var TABLE = [], KW_TO_VALUE = [], VALUE_TO_KW = [];
  function load(rows) {
    TABLE = rows.slice().sort(function (a, b) { return a.kw - b.kw; });
    KW_TO_VALUE = [undefined]; VALUE_TO_KW = [];
    TABLE.forEach(function (r) { KW_TO_VALUE[r.kw] = r.value; VALUE_TO_KW[r.value] = r.kw; });
  }
  function kw(v) { return VALUE_TO_KW[v]; }
  function val(n) { return KW_TO_VALUE[n]; }
  function row(n) { return TABLE[n - 1]; }

  /* ---------------------------------------------------------------- 3.1 lines, trigrams, hexagrams */
  function lower(v) { return v & 7; }
  function upper(v) { return v >> 3; }
  function bits(v) { var b = []; for (var i = 0; i < 6; i++) b.push((v >> i) & 1); return b; }
  function lineString(v) { return bits(v).join(""); }                       /* bottom first: 100010 is 3 */
  function fromLineString(s) { var v = 0; for (var i = 0; i < 6; i++) if (s[i] === "1") v |= 1 << i; return v; }
  function line(v, i) { return (v >> (i - 1)) & 1; }
  function hexOf(lowerT, upperT) { return lowerT | (upperT << 3); }

  /* ---------------------------------------------------------------- 3.3 operations */
  function complement(v) { return v ^ 63; }
  function inversion(v) { var r = 0; for (var i = 0; i < 6; i++) r |= ((v >> i) & 1) << (5 - i); return r; }
  function exchange(v) { return upper(v) | (lower(v) << 3); }
  function nuclear(v) { return ((v >> 1) & 7) | (((v >> 2) & 7) << 3); }   /* lines 2-4 below, 3-5 above */
  /* The chain from the nuclear hexagram down to 1, 2 or the pair 63 and 64 (3.3, C.3 Exploring). */
  function nuclearChain(v) {
    var out = [], x = nuclear(v);
    while (out.indexOf(x) < 0) { out.push(x); x = nuclear(x); }
    return out;
  }

  /* ---------------------------------------------------------------- 3.2 change and distance, C.2 */
  function popcount(x) { var n = 0; while (x) { n += x & 1; x >>>= 1; } return n; }
  function hamming(a, b) { return popcount(a ^ b); }
  function differing(a, b) { var d = []; for (var i = 1; i <= 6; i++) if (((a ^ b) >> (i - 1)) & 1) d.push(i); return d; }
  function flip(v, i) { return v ^ (1 << (i - 1)); }
  function neighbours(v) { var n = []; for (var i = 1; i <= 6; i++) n.push(flip(v, i)); return n; }
  /* All orderings of a list of lines, in lexicographic order of the sequences (C.3, Teaching). */
  function permutations(list) {
    var xs = list.slice().sort(function (a, b) { return a - b; });
    if (xs.length <= 1) return [xs];
    var out = [];
    xs.forEach(function (x, i) {
      permutations(xs.slice(0, i).concat(xs.slice(i + 1))).forEach(function (p) { out.push([x].concat(p)); });
    });
    return out;
  }
  function routeOf(a, orderLines) { var r = [a], v = a; orderLines.forEach(function (i) { v = flip(v, i); r.push(v); }); return r; }
  /* C.2: each of the k! orderings of D gives one route from a; returned as {order, route} in lexicographic order. */
  function routes(a, b) { return permutations(differing(a, b)).map(function (o) { return { order: o, route: routeOf(a, o) }; }); }
  /* C.2: the cloud, every hexagram that agrees with a outside D: 2^k hexagrams (ascending values). */
  function cloud(a, b) {
    var D = differing(a, b), out = [];
    for (var m = 0; m < (1 << D.length); m++) {
      var v = a;
      for (var j = 0; j < D.length; j++) if ((m >> j) & 1) v = flip(v, D[j]);
      out.push(v);
    }
    return out.sort(function (x, y) { return x - y; });
  }
  function factorial(k) { var f = 1; for (var i = 2; i <= k; i++) f *= i; return f; }
  /* 4.3: the number of shortest routes through a cell j steps from a, of k: j!(k - j)!. */
  function routeDensity(j, k) { return factorial(j) * factorial(k - j); }

  /* ---------------------------------------------------------------- C.1 mappings */
  var GRAY = [[0, 3], [1, 2]];                /* GRAY[l][u]: (0,0)->0, (1,0)->1, (1,1)->2, (0,1)->3 */
  function posA(v) { var p = []; for (var i = 1; i <= 3; i++) p.push(line(v, i) + 2 * line(v, i + 3)); return p; }
  function posB(v) { var p = []; for (var i = 1; i <= 3; i++) p.push(GRAY[line(v, i)][line(v, i + 3)]); return p; }
  function fromPosA(p) { var v = 0; for (var i = 0; i < 3; i++) { v |= (p[i] & 1) << i; v |= (p[i] >> 1) << (i + 3); } return v; }
  /* C.1: the inverse of mapping B reads u as 1 at positions 2 and 3, and l as 1 at positions 1 and 2. */
  function fromPosB(p) {
    var v = 0;
    for (var i = 0; i < 3; i++) {
      if (p[i] === 1 || p[i] === 2) v |= 1 << i;
      if (p[i] === 2 || p[i] === 3) v |= 1 << (i + 3);
    }
    return v;
  }
  function posString(p) { return p.join(""); }
  function gridNeighbours(p) {
    var out = [];
    for (var a = 0; a < 3; a++) for (var d = -1; d <= 1; d += 2) {
      var q = p.slice(); q[a] += d; if (q[a] >= 0 && q[a] <= 3) out.push(q);
    }
    return out;
  }
  function torusNeighbours(p) {
    var out = [];
    for (var a = 0; a < 3; a++) for (var d = -1; d <= 1; d += 2) { var q = p.slice(); q[a] = (q[a] + d + 4) % 4; out.push(q); }
    return out;
  }
  function manhattan(p, q) { var s = 0; for (var i = 0; i < 3; i++) s += Math.abs(p[i] - q[i]); return s; }
  function torusDist(p, q) { var s = 0; for (var i = 0; i < 3; i++) { var d = Math.abs(p[i] - q[i]); s += Math.min(d, 4 - d); } return s; }
  /* C.1, 4.2: a step that joins position 0 with position 3 on one axis, the other two axes equal. */
  function isWrapStep(p, q) {
    var diff = 0, wrap = false;
    for (var i = 0; i < 3; i++) if (p[i] !== q[i]) { diff++; wrap = (p[i] === 0 && q[i] === 3) || (p[i] === 3 && q[i] === 0); }
    return diff === 1 && wrap;
  }
  /* Table 5: a set of cells is a box on the torus when on each axis it occupies one cell, two neighbouring
     cells or the whole axis, and it is the full product of those ranges. */
  function isBox(cells) {
    var size = 1;
    for (var a = 0; a < 3; a++) {
      var s = [];
      cells.forEach(function (c) { if (s.indexOf(c[a]) < 0) s.push(c[a]); });
      s.sort();
      if (!(s.length === 1 || s.length === 4 || (s.length === 2 && ((s[1] - s[0]) % 4 === 1 || (s[1] - s[0]) % 4 === 3)))) return false;
      size *= s.length;
    }
    return size === cells.length;
  }

  /* ---------------------------------------------------------------- 4.2, Table 4: line assignments */
  /* An assignment is three pairs of lines sharing an axis, each axis Gray-ordered as in mapping B. Its
     positions depend on which line of a pair is read first; the properties depend only on the pairing
     (any reading of each axis), as Table 4 states them. */
  function assign(pairs, flipMask) {
    flipMask = flipMask || 0;
    return function (v) {
      return pairs.map(function (pr, a) {
        var f = (flipMask >> a) & 1, l = line(v, pr[f]), u = line(v, pr[1 - f]);
        return GRAY[l][u];
      });
    };
  }
  /* True if op, read through positions pos, is a permutation of the axes followed by an isometry of the cycle
     of four on each axis (a rigid motion of the torus). */
  function isTorusMotion(pos, op) {
    var perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    for (var pi = 0; pi < 6; pi++) {
      var perm = perms[pi], ok = true;
      for (var ax = 0; ax < 3 && ok; ax++) {
        var m = {};
        for (var v = 0; v < 64 && ok; v++) {
          var from = pos(v)[perm[ax]], to = pos(op(v))[ax];
          if (m[from] === undefined) m[from] = to; else if (m[from] !== to) ok = false;
        }
        if (!ok) break;
        for (var k = 0; k < 4 && ok; k++) {
          if (m[k] === undefined || m[(k + 1) % 4] === undefined) { ok = false; break; }
          var d = Math.abs(m[(k + 1) % 4] - m[k]);
          if (Math.min(d, 4 - d) !== 1) ok = false;
        }
      }
      if (ok) return true;
    }
    return false;
  }
  function positionsProps(pos) {
    var q6 = true;
    for (var a = 0; a < 64 && q6; a++) for (var b = 0; b < 64; b++) {
      if (a !== b && ((torusDist(pos(a), pos(b)) === 1) !== (hamming(a, b) === 1))) { q6 = false; break; }
    }
    var block = true;
    for (var u = 0; u < 8 && block; u++) {
      var seen = null;
      for (var v = 0; v < 64; v++) if (upper(v) === u) {
        var key = pos(v).map(function (c) { return c >> 1; }).join("");
        if (seen === null) seen = key; else if (seen !== key) { block = false; break; }
      }
    }
    return { q6: q6, block: block, inversion: isTorusMotion(pos, inversion),
             exchange: isTorusMotion(pos, exchange), complement: isTorusMotion(pos, complement) };
  }
  function assignmentProps(pairs) {
    var out = { q6: false, block: false, inversion: false, exchange: false, complement: false };
    for (var m = 0; m < 8; m++) {
      var p = positionsProps(assign(pairs, m));
      for (var k in out) out[k] = out[k] || p[k];
    }
    return out;
  }
  /* The fifteen ways of sharing six lines among three axes (4.2). */
  function allPairings() {
    function rec(ls) {
      if (!ls.length) return [[]];
      var a = ls[0], out = [];
      ls.slice(1).forEach(function (b) {
        rec(ls.filter(function (x) { return x !== a && x !== b; })).forEach(function (rest) { out.push([[a, b]].concat(rest)); });
      });
      return out;
    }
    return rec([1, 2, 3, 4, 5, 6]);
  }

  /* ---------------------------------------------------------------- C.4 seed and generator */
  function mix32(x) {
    x = x >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    x = Math.imul(x, 0x7FEB352D) >>> 0;
    x = (x ^ (x >>> 15)) >>> 0;
    x = Math.imul(x, 0x846CA68B) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    return x;
  }
  function next(s) { return (Math.imul(1664525, s >>> 0) + 1013904223) >>> 0; }
  function seed(o, q, t) { return mix32(o + 8 * q + 128 * t); }

  /* ---------------------------------------------------------------- C.6 temporal signature, pads */
  function signature(pads, w) {
    var g = 0;
    pads.forEach(function (pad) { g = (37 * g + pad + 1) % 65536; });
    return ((w % 65536) ^ g) >>> 0;
  }
  function pad(rowN, col) { return 6 * (rowN - 1) + (col - 1); }   /* rows and columns 1 to 6 */
  function padRow(p) { return Math.floor(p / 6) + 1; }
  function padCol(p) { return (p % 6) + 1; }

  /* ---------------------------------------------------------------- C.5 chance engines */
  var YARROW = { yang: 6, yin: 2 }, COINS = { yang: 4, yin: 4 };
  function castLines(sd, h, odds) {
    odds = odds || YARROW;
    var s = sd >>> 0, out = [];
    for (var i = 1; i <= 6; i++) {
      s = next(s);
      var r = s >>> 28;
      if (r < (line(h, i) ? odds.yang : odds.yin)) out.push(i);
    }
    return out;
  }
  function maxChanges(q) { return Math.min(6, Math.max(1, 1 + Math.floor(5 * q / 10))); }
  /* Returns the kept lines in increasing order; drawn gives the order they were drawn (C.5, Table C1 caption). */
  function pressureLines(sd, q) {
    var M = maxChanges(q), s = next(sd >>> 0), k = 1 + ((s >>> 16) % M), list = [1, 2, 3, 4, 5, 6], drawn = [];
    for (var n = 0; n < k; n++) { s = next(s); drawn.push(list.splice((s >>> 16) % list.length, 1)[0]); }
    var lines = drawn.slice().sort(function (a, b) { return a - b; });
    lines.drawn = drawn;
    return lines;
  }

  /* ---------------------------------------------------------------- C.11 the prototype's engine (I19 only) */
  function oldSeed(o, q, t) {
    q = Math.max(0, Math.min(9, q));                       /* clamped to 0 to 9 for the seed */
    var h = o & 255;
    h = (31 * h + (q & 255)) & 0xFFFF;
    h = (31 * h + (t & 0xFFFF)) & 0xFFFFFF;
    h = (h ^ (h >>> 12)) >>> 0;
    h = (Math.imul(h, 73244475) & 0xFFFFFF) >>> 0;         /* low 24 bits of the product are exact */
    h = (h ^ (h >>> 16)) >>> 0;
    return h;
  }
  function oldLines(h, level) {
    level = Math.max(0, Math.min(10, level));
    var M = maxChanges(level), s = next(h), k = 1 + (s % M), list = [1, 2, 3, 4, 5, 6], out = [];
    for (var n = 0; n < k; n++) { s = next(s); out.push(list.splice(s % list.length, 1)[0]); }
    return out.sort(function (a, b) { return a - b; });
  }
  function oldEngine(o, q, t, level) { var h = oldSeed(o, q, t); return { seed: h, lines: oldLines(h, level) }; }

  /* ---------------------------------------------------------------- C.3 transition engine */
  /* kind: BOTTOM_UP, TOUCH (ctx.touchRows: rows in order of first touch, ties already in increasing order),
     TRIGRAM, SEEDED (ctx.seed). */
  function order(D, kind, ctx) {
    var d = D.slice().sort(function (a, b) { return a - b; });
    /* Variants (Appendix F): PLAYER is an order chosen by the player before the cast, read like touch order;
       POSITIONAL is trigram order under D3's positional rule: the inner lines 2 to 5 first, then the outer lines 1 and 6. */
    if (kind === "POSITIONAL") return d.filter(function (x) { return x >= 2 && x <= 5; }).concat(d.filter(function (x) { return x === 1 || x === 6; }));
    if (kind === "TOUCH" || kind === "PLAYER") {
      var out = (ctx.touchRows || []).filter(function (r) { return d.indexOf(r) >= 0; });
      d.forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); });
      return out;
    }
    if (kind === "TRIGRAM") return d.filter(function (x) { return x <= 3; }).concat(d.filter(function (x) { return x > 3; }));
    if (kind === "SEEDED") {
      var s = ctx.seed >>> 0;
      for (var i = d.length - 1; i >= 1; i--) {
        s = next(s);
        var j = (s >>> 16) % (i + 1), tmp = d[i]; d[i] = d[j]; d[j] = tmp;
      }
      return d;
    }
    return d;
  }
  function pressureFromP(p) { return Math.floor(p * 1000 + 0.5); }      /* p reported to three decimals */
  function level(P) { return Math.max(0, Math.min(10, Math.floor(P / 100))); }   /* q = floor(10p) */
  function stepMs(P) { return Math.floor(500000 / (P + 100)); }                   /* C.3 */
  var TEACHING_STEP_MS = 2000;

  /* ---------------------------------------------------------------- C (preamble), C.8 numbers */
  /* round(num/den), halves upwards, for non-negative integers. */
  function roundFrac(num, den) { return Math.floor((2 * num + den) / (2 * den)); }
  function velocity(P) { return Math.max(1, Math.min(127, roundFrac(127 * P, 1000))); }
  /* f as a fraction num/den; controller 74 = round(127f). */
  function cc74(num, den) { return roundFrac(127 * num, den); }
  function cutoffHz(f) { return 200 * Math.pow(40, f); }
  function noteHz(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  /* Brightness factors, held as fractions (C preamble: the product computed exactly, rounded once). */
  var LEVEL = { full: [1, 1], cloud: [40, 100], dim: [18, 100], global: [7, 10] };
  function light(rgb, factors) {
    var num = 1, den = 1;
    (factors || []).forEach(function (f) { num *= f[0]; den *= f[1]; });
    return rgb.map(function (c) { return roundFrac(c * num, den); });
  }
  /* C.8 colours, before the global brightness. */
  var RGB = {
    yang: [255, 165, 0], yin: [0, 0, 50], toYang: [150, 0, 200], toYin: [0, 180, 50],
    start: [230, 196, 74], dest: [74, 158, 255], route: [46, 204, 80], cloud: [155, 89, 182], relation: [231, 76, 60],
    off: [0, 0, 0]
  };
  /* Indexed by trigram value: Earth, Thunder, Water, Lake, Mountain, Fire, Wind, Heaven. */
  var TRIGRAM_RGB = [[160, 120, 40], [240, 140, 20], [30, 60, 180], [60, 180, 200],
                     [110, 90, 70], [220, 50, 40], [120, 200, 80], [230, 230, 230]];

  /* ---------------------------------------------------------------- Appendix B, C.7: modes and tilt */
  /* Table B1 by tilt sector (Table B2): 0 Locrian ... 6 Lydian; degrees 1 to 7. */
  var MODE = [
    [0, 1, 3, 5, 6, 8, 10], [0, 1, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10],
    [0, 2, 4, 5, 7, 9, 10], [0, 2, 4, 5, 7, 9, 11], [0, 2, 4, 6, 7, 9, 11]
  ];
  /* The prototype's six-entry lists (Table B1 caption): degrees 1 to 6, except Mixolydian's sixth = degree 7. */
  var PRIOR_MODE = [
    [0, 1, 3, 5, 6, 8], [0, 1, 3, 5, 7, 8], [0, 2, 3, 5, 7, 8], [0, 2, 3, 5, 7, 9],
    [0, 2, 4, 5, 7, 10], [0, 2, 4, 5, 7, 9], [0, 2, 4, 6, 7, 9]
  ];
  var ROOTS = [40, 45, 50, 55, 60, 65];                  /* E2 A2 D3 G3 C4 F4 */
  var SECTORS = 7;
  /* rule: "P2" (reference), "P3" (col = column first touched, 1 to 6; up = the variant), "P1" (prototype). */
  function note(ln, sector, rule, col, up) {
    var r = ROOTS[ln - 1], m = MODE[sector];
    if (rule === "P1") return r + PRIOR_MODE[sector][ln - 1];
    if (rule === "P3" && col) {
      var fret = col - 1, d;
      if (up) { for (d = 0; d < 7; d++) if (m[d] >= fret) return r + m[d]; return r + m[6]; }
      for (d = 6; d >= 0; d--) if (m[d] <= fret) return r + m[d];
    }
    return r + m[ln];                                     /* P2: degree i + 1 */
  }
  var PITCH = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  function noteName(n) { return PITCH[n % 12] + (Math.floor(n / 12) - 1); }
  function boundary(b) { return -90 + 180 * b / 7; }      /* b = 0..7 */
  function clampPhi(phi) { return Math.max(-90, Math.min(90, phi)); }
  /* Table B2: o = min(6, floor((phi + 90) / (180/7))), phi clamped. */
  function sectorOf(phi) { return Math.min(6, Math.floor(7 * (clampPhi(phi) + 90) / 180)); }
  /* C.7: the new sector s is taken only when phi lies more than 5 degrees from every boundary of s other than
     +-90, however many boundaries were crossed. prev null: the first accepted reading, without hysteresis. */
  function sector(phi, prev, margin) {
    margin = margin === undefined ? 5 : margin;
    phi = clampPhi(phi);
    var s = sectorOf(phi);
    if (prev === null || prev === undefined) return s;
    if (s === prev) return prev;
    for (var b = s; b <= s + 1; b++) {
      if (b === 0 || b === 7) continue;
      if (!(Math.abs(phi - boundary(b)) > margin)) return prev;
    }
    return s;
  }
  /* C.7: phi = atan2(ay, az) in degrees, clamped; a face turned downwards clamps to the end its sign gives. */
  function phiFromAccel(ax, ay, az) { return clampPhi(Math.atan2(ay, az) * 180 / Math.PI); }
  function accelAccepted(ax, ay, az) { return !(Math.abs(Math.sqrt(ax * ax + ay * ay + az * az) - 1) > 0.15); }
  /* C.7 pressure filter (the sensor model; the simulation normally takes the reported p directly). */
  function pressureStep(p, v, v0, v1) {
    var raw = v1 <= v0 ? 0 : Math.max(0, Math.min(1, (v - v0) / (v1 - v0)));
    var np = p + 0.3 * (raw - p);
    return { p: np, reported: Math.round(np * 1000) / 1000 };
  }

  /* ---------------------------------------------------------------- 3.4 casting probabilities */
  /* Exact counts out of 4,096 of k changing lines, either method (Table 2): C(6,k) 3^(6-k), p = 1/4. */
  function changingLinesExact4096() { var out = []; for (var k = 0; k <= 6; k++) out.push(comb(6, k) * Math.pow(3, 6 - k)); return out; }
  function comb(n, k) { return factorial(n) / (factorial(k) * factorial(n - k)); }

  /* ---------------------------------------------------------------- D9 variants: orientations (Table B4) and continuous tilt */
  /* The prototype's eight orientations (Table B4, superseded), by the direction of gravity (ax, ay, az in g, C.7's frame).
     The essay gives the table but not the thresholds, so these are the page's own: an axis dominates at 0.8 g or more; the
     diagonal cases need both components at 0.5 g or more; anything else is "no dominant axis". Each orientation gives
     the mode's sector, which is also the orientation reading o the prototype passed to its seed (C.11), with Lydian
     recovered once, so that Lake and Heaven gave the same seed. */
  var B4 = [
    { key: "-Z", trigram: 0, sector: 0 }, { key: "+X", trigram: 4, sector: 1 }, { key: "-X", trigram: 2, sector: 2 },
    { key: "+Y", trigram: 6, sector: 3 }, { key: "-Y", trigram: 1, sector: 4 }, { key: "+X+Y", trigram: 5, sector: 5 },
    { key: "-X-Y", trigram: 3, sector: 6 }, { key: "+Z", trigram: 7, sector: 6 }
  ];
  var DOMINANT = 0.8, DIAGONAL = 0.5;
  function gravityAxis(ax, ay, az) {
    if (az >= DOMINANT) return "+Z"; if (az <= -DOMINANT) return "-Z";
    if (ax >= DOMINANT) return "+X"; if (ax <= -DOMINANT) return "-X";
    if (ay >= DOMINANT) return "+Y"; if (ay <= -DOMINANT) return "-Y";
    if (ax >= DIAGONAL && ay >= DIAGONAL) return "+X+Y"; if (ax <= -DIAGONAL && ay <= -DIAGONAL) return "-X-Y";
    return "none";
  }
  /* kind "eight": the prototype's table, "no dominant axis" taking Wind and Dorian as Table B4 says. */
  function orientationEight(ax, ay, az) {
    var k = gravityAxis(ax, ay, az), r = B4.filter(function (o) { return o.key === (k === "none" ? "+Y" : k); })[0];
    return { key: k, trigram: r.trigram, sector: r.sector };
  }
  /* kind "six": six face-up orientations and a seventh for "no dominant axis"; the diagonal cases are "no dominant axis".
     The essay names this variant without a table, so the seventh mode, the one the six leave out, is the page's choice. */
  function orientationSix(ax, ay, az) {
    var k = gravityAxis(ax, ay, az);
    if (k === "none" || k === "+X+Y" || k === "-X-Y") return { key: "none", trigram: null, sector: 5 };
    var r = B4.filter(function (o) { return o.key === k; })[0];
    return { key: k, trigram: r.trigram, sector: r.sector };
  }
  /* Continuous tilt (D9): line i's pitch glides by a semitone between the centres of the two sectors on either side of the
     boundary where its degree changes (P2). u = (phi + 90) / (180 / 7) - 1/2 is the tilt in sector-centre units. */
  function noteContinuous(ln, phi) {
    var u = Math.max(0, Math.min(6, (clampPhi(phi) + 90) / (180 / 7) - 0.5)), a = Math.floor(u), b = Math.min(6, a + 1), f = u - a;
    return ROOTS[ln - 1] + MODE[a][ln] + (MODE[b][ln] - MODE[a][ln]) * f;
  }
  /* The tilt about the axis parallel to the columns (D9): the same rule with a_x in place of a_y. */
  function phiFromAccelColumns(ax, ay, az) { return clampPhi(Math.atan2(ax, az) * 180 / Math.PI); }

  var HCS = {
    load: load, TABLE: function () { return TABLE; }, kw: kw, val: val, row: row,
    lower: lower, upper: upper, bits: bits, lineString: lineString, fromLineString: fromLineString, line: line, hexOf: hexOf,
    complement: complement, inversion: inversion, exchange: exchange, nuclear: nuclear, nuclearChain: nuclearChain,
    popcount: popcount, hamming: hamming, differing: differing, flip: flip, neighbours: neighbours,
    permutations: permutations, routeOf: routeOf, routes: routes, cloud: cloud, factorial: factorial, comb: comb,
    routeDensity: routeDensity,
    posA: posA, posB: posB, fromPosA: fromPosA, fromPosB: fromPosB, posString: posString,
    gridNeighbours: gridNeighbours, torusNeighbours: torusNeighbours, manhattan: manhattan, torusDist: torusDist,
    isWrapStep: isWrapStep, isBox: isBox,
    assign: assign, isTorusMotion: isTorusMotion, positionsProps: positionsProps, assignmentProps: assignmentProps,
    allPairings: allPairings,
    mix32: mix32, next: next, seed: seed, signature: signature, pad: pad, padRow: padRow, padCol: padCol,
    YARROW: YARROW, COINS: COINS, castLines: castLines, maxChanges: maxChanges, pressureLines: pressureLines,
    oldSeed: oldSeed, oldLines: oldLines, oldEngine: oldEngine,
    order: order, pressureFromP: pressureFromP, level: level, stepMs: stepMs, TEACHING_STEP_MS: TEACHING_STEP_MS,
    roundFrac: roundFrac, velocity: velocity, cc74: cc74, cutoffHz: cutoffHz, noteHz: noteHz,
    LEVEL: LEVEL, light: light, RGB: RGB, TRIGRAM_RGB: TRIGRAM_RGB,
    MODE: MODE, PRIOR_MODE: PRIOR_MODE, ROOTS: ROOTS, SECTORS: SECTORS, note: note, noteName: noteName,
    boundary: boundary, sectorOf: sectorOf, sector: sector, phiFromAccel: phiFromAccel, accelAccepted: accelAccepted,
    pressureStep: pressureStep, changingLinesExact4096: changingLinesExact4096,
    B4: B4, gravityAxis: gravityAxis, orientationEight: orientationEight, orientationSix: orientationSix, noteContinuous: noteContinuous, phiFromAccelColumns: phiFromAccelColumns
  };
  if (typeof module !== "undefined" && module.exports) module.exports = HCS;
  else root.HCS = HCS;
})(this);
