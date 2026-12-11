/* Structure and Becoming, guided edition: sound (BRIEF.md section 2.6, EXPERIENCE.md section 6).
   Web Audio only; no audio files. Sound is off until the reader switches it on, and the first gesture unlocks the context.
   Specified by the essay (exact): pitch, note-on and note-off times, velocity, and the filter law of C.8 (cutoff 200 x 40^f,
   f falling linearly in time, so an exponential fall in hertz). The timbre of the voices, the reverb, the room and the
   interface sounds are an illustration and are labelled so. Events come from the state machine's trace
   (/cube/note, /cube/timbre, /cube/mute) at the exact times it gives them. */
(function (root) {
  "use strict";
  var C;
  var VOICES = [["reference", "Reference (a sawtooth through the C.8 filter)"], ["glass", "Glass"], ["reed", "Reed"], ["bow", "Bow"], ["bell", "Bell"], ["air", "Air"], ["pluck", "Pluck (Karplus–Strong)"]];
  var A = { stats: { voices: 0, ui: 0, last: 0 }, enabled: false, iface: false, volume: 0.7, voice: "reference", perLine: false, voiceMode: "one", segment: 1, tonic: "fixed", vib: "off", room: "auto", context: null, vibLog: [], vibSubs: [], ctx: null, subs: [], voices: {}, lastF: 0, nodes: null, ready: false };

  function emit() { A.subs.forEach(function (f) { f(A); }); }
  function stateWord() { return A.enabled ? "Sound on" : "Sound off"; }

  function impulse(ctx) {                                  /* 2.2 s of decaying stereo noise, low-passed near 6 kHz, 12 ms pre-delay */
    var sr = ctx.sampleRate, len = Math.floor(2.2 * sr), pre = Math.floor(0.012 * sr), buf = ctx.createBuffer(2, len + pre, sr);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch), lp = 0;
      for (var i = 0; i < len; i++) { var n = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); lp += 0.55 * (n - lp); d[i + pre] = lp; }
    }
    return buf;
  }
  /* The graph every voice plays into: bus -> limiter -> master -> output, with a reverb send. The same graph is built for the live
     context and for an offline render (A.render), so a take's WAV is the same synthesis as what is heard. */
  function graph(ctx, volume) {
    var n = {};
    n.master = ctx.createGain(); n.master.gain.value = volume;
    n.limiter = ctx.createDynamicsCompressor();
    n.limiter.threshold.value = -6; n.limiter.ratio.value = 20; n.limiter.attack.value = 0.003; n.limiter.release.value = 0.12; n.limiter.knee.value = 0;
    n.bus = ctx.createGain(); n.bus.connect(n.limiter); n.limiter.connect(n.master); n.master.connect(ctx.destination);
    n.rev = ctx.createConvolver(); n.rev.buffer = impulse(ctx); n.send = ctx.createGain(); n.send.gain.value = 0; n.send.connect(n.rev); n.rev.connect(n.bus);
    return n;
  }
  function build() {
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return false;
    A.ctx = new AC(); A.nodes = graph(A.ctx, A.volume);
    return true;
  }
  /* A tap on the master bus, for the play page's oscilloscope, spectrum and level meter. It listens only; it changes nothing heard. */
  A.analyser = function () {
    if (!A.ctx || !A.nodes) return null;
    if (!A.nodes.an) { var an = A.ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.6; A.nodes.master.connect(an); A.nodes.an = an; }
    return A.nodes.an;
  };
  /* An offline render of trace events (a take of the play page): the same voices, filter law and graph as the live sound, at the
     exact times the state machine gave. `events` are trace events; times are taken from `t0` (ms). Random parts of the
     illustration voices (the reverb's noise, Air, Pluck) are drawn from a fixed seed, so the same take renders the same file.
     Resolves with an AudioBuffer (stereo, 44,100 samples a second). Interface sounds and vibration are not rendered. */
  A.render = function (events, o) {
    o = o || {};
    var OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext; if (!OAC) return Promise.reject(new Error("This browser cannot render audio offline."));
    var sr = o.sampleRate || 44100, lead = 0.05, t0 = o.t0 || 0, dur = (o.durMs || 0) / 1000 + lead + (o.tail === undefined ? 1.5 : o.tail);
    var off = new OAC(2, Math.max(1, Math.ceil(dur * sr)), sr);
    var keep = { ctx: A.ctx, nodes: A.nodes, voices: A.voices, lastF: A.lastF, segment: A.segment, cast: A.cast, enabled: A.enabled, vib: A.vib, context: A.context, stats: A.stats };
    var rnd = Math.random, s = 2463534242;
    Math.random = function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    var sector = o.sector == null ? 3 : o.sector;
    try {
      A.ctx = off; A.nodes = graph(off, o.volume == null ? A.volume : o.volume); A.voices = {}; A.lastF = 0; A.segment = 1; A.cast = null; A.enabled = true; A.vib = "off";
      A.stats = { voices: 0, ui: 0, last: 0 };
      A.context = function () { return { sector: sector }; };
      var at = function (t) { return lead + (t - t0) / 1000; };
      events.forEach(function (e) {
        if (e.kind === "osc" && e.addr === "/cube/mode") sector = e.args[0];
        handle(e, at, true);
      });
      Object.keys(A.voices).forEach(function (k) { releaseVoice(A.voices[k], lead + (o.durMs || 0) / 1000); });   /* a note still sounding when the take ends */
    } finally {
      Math.random = rnd;
      A.ctx = keep.ctx; A.nodes = keep.nodes; A.voices = keep.voices; A.lastF = keep.lastF; A.segment = keep.segment; A.cast = keep.cast; A.enabled = keep.enabled; A.vib = keep.vib; A.context = keep.context; A.stats = keep.stats;
    }
    return off.startRendering();
  };
  function hz(note) { return C.noteHz(note); }

  /* ---- voices: one per line; every voice goes through the C.8 low-pass (Q = 0.5) */
  /* D11: which instrument plays a note. One voice for every line (reference); a voice for each line; each step of a route to the
     next voice in turn (by route segment); one voice for each tilt sector (by mode). The essay names no timbres: an illustration. */
  function voiceKind(line) {
    var n = VOICES.length;
    if (A.voiceMode === "line") return VOICES[(line - 1) % n][0];
    if (A.voiceMode === "segment") return VOICES[(A.segment - 1 + n) % n][0];
    if (A.voiceMode === "mode") { var cx = A.context ? A.context() : null; return VOICES[((cx && cx.sector != null ? cx.sector : 3)) % n][0]; }
    return A.voice;
  }
  function makeVoice(line, note, vel, when) {
    var ctx = A.ctx, n = A.nodes, kind = voiceKind(line), f = hz(note), srcs = [], extra = [];
    var filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.Q.value = 0.5;
    var g = ctx.createGain(), peak = vel / 127 * 0.25, attack = 0.005, pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    function osc(type, freq, gain, detune) {
      var o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; if (detune) o.detune.value = detune;
      var og = ctx.createGain(); og.gain.value = gain; o.connect(og); og.connect(filt); srcs.push(o); return o;
    }
    if (kind === "reference") osc("sawtooth", f, 1);
    else if (kind === "glass") { osc("sine", f, 1); osc("sine", f * 2, 0.2); attack = 0.003; }
    else if (kind === "reed") { osc("sawtooth", f, 0.7); osc("square", f, 0.5); }
    else if (kind === "bow") { osc("sawtooth", f, 0.6, 4); osc("sawtooth", f, 0.6, -4); attack = 0.04; }
    else if (kind === "bell") {
      var car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), cg = ctx.createGain();
      car.frequency.value = f; mod.frequency.value = f * 3.5; mg.gain.setValueAtTime(4 * f, when); mg.gain.exponentialRampToValueAtTime(0.5 * f, when + 1.5);
      mod.connect(mg); mg.connect(car.frequency); car.connect(cg); cg.gain.value = 1; cg.connect(filt); srcs.push(car, mod);
    } else if (kind === "air") {
      var nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = nb.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      var ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true; var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = 30;
      var bg = ctx.createGain(); bg.gain.value = 6; ns.connect(bp); bp.connect(bg); bg.connect(filt); srcs.push(ns); osc("sine", f, 0.3);
    }
    else if (kind === "pluck") {                           /* Karplus–Strong, computed into a buffer: damping set from velocity */
      var sr = ctx.sampleRate, len = Math.floor(sr * 2.2), p = Math.max(2, Math.round(sr / f)), buf = ctx.createBuffer(1, len, sr), dd = buf.getChannelData(0), damp = 0.990 + 0.009 * (vel / 127);
      for (var k = 0; k < p; k++) dd[k] = Math.random() * 2 - 1;
      for (k = p; k < len; k++) dd[k] = damp * 0.5 * (dd[k - p] + dd[k - p + 1 < k ? k - p + 1 : k - p]);
      var ps = ctx.createBufferSource(); ps.buffer = buf; var pg = ctx.createGain(); pg.gain.value = 1.4; ps.connect(pg); pg.connect(filt); srcs.push(ps); attack = 0.001;
    }
    filt.frequency.setValueAtTime(C.cutoffHz(A.lastF), when);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + attack);
    filt.connect(g);
    if (pan) { pan.pan.value = -0.5 + (line - 1) * 0.2; g.connect(pan); pan.connect(n.bus); } else g.connect(n.bus);
    var wet = A.room === "on" || (A.room === "auto" && kind !== "reference"); if (wet) { var sg = ctx.createGain(); sg.gain.value = 0.126; (pan || g).connect(sg); sg.connect(n.send); n.send.gain.value = 1; extra.push(sg); }
    srcs.forEach(function (s) { s.start(when); });
    A.stats.voices++; A.stats.last = when;
    return { line: line, note: note, g: g, filt: filt, srcs: srcs, peak: peak, kind: kind };
  }
  function releaseVoice(v, when) {
    var tail = v.kind === "glass" ? 0.6 : (v.kind === "pluck" ? 0.12 : 0.03);
    v.g.gain.cancelScheduledValues(when); v.g.gain.setValueAtTime(v.peak, when); v.g.gain.linearRampToValueAtTime(0.0001, when + tail);
    v.srcs.forEach(function (s) { try { s.stop(when + tail + 0.05); } catch (e) { /* already stopped */ } });
  }

  /* ---- events from the trace; `at(tms)` gives the audio time of a trace time */
  function handle(e, at, noVib) {
    if (e.kind === "msg" && e.type === "step") A.segment = e.step;
    if (e.kind === "msg" && e.type === "cast") A.cast = { k: e.order.length, start: e.start, order: e.order.slice() };
    if (A.vib === "edition" && !noVib && (e.kind === "msg" || e.kind === "info")) { editionVib(e, at); return; }
    if (e.kind !== "osc") return;
    var tnow = A.ctx ? A.ctx.currentTime : 0, when = Math.max(tnow + 0.005, at(e.t));
    if (e.addr === "/cube/timbre") A.lastF = e.args[0];
    if (A.vib !== "off" && A.vib !== "edition" && !noVib) vibrate(e, when, tnow);
    if (!A.enabled || !A.ctx) return;
    if (e.addr === "/cube/note") {
      var line = e.args[0], note = e.args[1], vel = e.args[2], on = e.args[3];
      if (on) { if (A.voices[line]) releaseVoice(A.voices[line], when); A.voices[line] = makeVoice(line, note, vel, when); }
      else if (A.voices[line]) { releaseVoice(A.voices[line], when); delete A.voices[line]; }
    } else if (e.addr === "/cube/timbre") {
      var hzv = Math.max(20, C.cutoffHz(A.lastF));
      Object.keys(A.voices).forEach(function (k) { A.voices[k].filt.frequency.exponentialRampToValueAtTime(hzv, when); });
    } else if (e.addr === "/cube/mute") A.silence(when);
  }
  /* ---- vibration (decision D13 is open; the variants are an illustration): the essay names no actuator and no pattern.
     Per step: one pulse at each note, its length set by velocity. Per line: as many pulses as the line's number.
     Following the filter: one pulse at each note, its length set by f, so that it shortens as the change goes on.
     On a phone that allows navigator.vibrate it buzzes; everywhere the indicator shows the pattern. */
  function vibratePattern(e) {
    if (e.addr === "/cube/mute") return [0];
    if (e.addr !== "/cube/note" || !e.args[3]) return null;
    var ln = e.args[0], vel = e.args[2], pat = [];
    if (A.vib === "step") pat = [Math.round(20 + 80 * vel / 127)];
    else if (A.vib === "line") { for (var i = 0; i < ln; i++) { pat.push(30); if (i < ln - 1) pat.push(40); } }
    else if (A.vib === "filter") pat = [Math.round(20 + 80 * A.lastF)];
    return pat;
  }
  /* The edition's own pattern (EXPERIENCE.md section 7): touch 8 ms; cast triggered 20; each step 12 plus 6 for each changing line
     remaining after it; a still cast 30, 40, 30; a wrap step 10, 30, 10 after the step's pulse. It follows the step clock. */
  function editionVib(e, at) {
    var pat = null, tnow = A.ctx ? A.ctx.currentTime : 0, when = Math.max(tnow + 0.005, at(e.t));
    if (e.kind === "info" && e.what === "cast press") pat = [20];
    else if (e.kind === "msg" && e.type === "cast" && e.order.length === 0) pat = [30, 40, 30];
    else if (e.kind === "msg" && e.type === "step" && A.cast) {
      var rem = A.cast.k - e.step; pat = [12 + 6 * rem];
      var C_ = root.HCS, route = C_.routeOf(C_.val(A.cast.start), A.cast.order);
      if (C_.isWrapStep(C_.posB(route[e.step - 1]), C_.posB(route[e.step]))) pat = pat.concat([30, 10, 30, 10]);
    }
    if (pat) fire(pat, when, tnow);
  }
  function fire(pat, when, tnow) {
    setTimeout(function () {
      A.vibLog.push(pat.slice()); if (A.vibLog.length > 200) A.vibLog.shift();
      try { if (navigator.vibrate) navigator.vibrate(pat); } catch (x) { /* none */ }
      A.vibSubs.forEach(function (f) { f(pat); });
    }, Math.max(0, (when - tnow) * 1000));
  }
  /* A touch on the face (EXPERIENCE.md section 7): 8 ms, when the edition's pattern is on. */
  A.touchVib = function () { if (A.vib === "edition") fire([8], 0, 0); };
  function vibrate(e, when, tnow) {
    var pat = vibratePattern(e); if (!pat) return;
    if (e.addr === "/cube/note" && A.vibLog.length > 200) A.vibLog.shift();
    setTimeout(function () {
      if (pat[0] === 0) { try { if (navigator.vibrate) navigator.vibrate(0); } catch (x) { /* none */ } return; }
      A.vibLog.push(pat.slice()); try { if (navigator.vibrate) navigator.vibrate(pat); } catch (x) { /* none */ }
      A.vibSubs.forEach(function (f) { f(pat); });
    }, Math.max(0, (when - tnow) * 1000));
  }
  A.consume = function (events, at, o) { events.forEach(function (e) { handle(e, at, o && o.noVib); }); };
  A.silence = function (when) {
    var t = when || (A.ctx ? A.ctx.currentTime : 0);
    Object.keys(A.voices).forEach(function (k) { releaseVoice(A.voices[k], t); }); A.voices = {};
  };
  /* Audio time for a trace time: `base` is the trace time that plays now, `rate` the clock rate. */
  A.clock = function (baseT, rate) { var a0 = A.ctx ? A.ctx.currentTime + 0.06 : 0; return function (t) { return a0 + (t - baseT) / (rate || 1) / 1000; }; };

  /* ---- interface sounds (an illustration, off by default, 18 dB under a note at velocity 64) */
  A.tonicNote = function (row) {
    var cx = A.context ? A.context() : null, s = cx && cx.sector != null ? cx.sector : 3, r = row || 1;
    if (A.tonic === "line1") return C.note(1, s, "P2") + 24;
    if (A.tonic === "touched") return C.note(r, s, "P2") + 24;
    if (A.tonic === "root") return C.ROOTS[r - 1] + 24;
    return 64;
  };
  A.ui = function (kind, arg) {
    var note = arg;
    if (!A.enabled || !A.iface || !A.ctx) return;
    var ctx = A.ctx, t = ctx.currentTime + 0.005, g = ctx.createGain(); g.connect(A.nodes.bus); A.stats.ui++;
    function tone(freq, t0, dur, amp, type) {
      var o = ctx.createOscillator(), og = ctx.createGain(); o.type = type || "sine"; o.frequency.value = freq;
      og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(amp, t0 + 0.002); og.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(og); og.connect(g); o.start(t0); o.stop(t0 + dur + 0.02);
    }
    var tonic = hz(kind === "select" ? 64 : A.tonicNote(arg)), amp = 0.25 * 64 / 127 * 0.126;
    if (kind === "pad") tone(tonic * 2, t, 0.008, amp * 0.5);
    else if (kind === "toggle") { tone(tonic, t, 0.04, amp); tone(tonic * 1.5, t + 0.04, 0.04, amp); }
    else if (kind === "select") tone(hz(note || A.tonicNote(1)), t, 0.15, amp * 2);
    else if (kind === "cast") {
      var nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate), d = nb.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
      var ns = ctx.createBufferSource(); ns.buffer = nb; var ng = ctx.createGain(); ng.gain.value = amp * 2; ns.connect(ng); ng.connect(g); ns.start(t);
    }
  };

  /* ---- switching on, volume, voice */
  A.enable = function () {
    if (!A.ctx && !build()) return false;
    A.wake();
    A.enabled = true; emit(); return true;
  };
  /* A context the browser suspended (autoplay policy, a tab put to sleep, iOS "interrupted") is resumed on every gesture that plays. */
  A.wake = function () { if (A.ctx && A.ctx.state !== "running" && A.ctx.resume) { try { A.ctx.resume(); } catch (e) { /* none */ } } };
  /* Pressing Play in a figure: sound is switched on if it was off (the decision of 7 December 2026, README), inside the gesture.
     Returns true when this press switched it on, so that the figure can say so. */
  A.ensure = function () { if (A.enabled && A.ctx) { A.wake(); return false; } return A.enable(); };
  A.disable = function () { A.silence(); A.enabled = false; emit(); };
  A.toggle = function () { return A.enabled ? A.disable() : A.enable(); };
  A.setVolume = function (v) { A.volume = v; if (A.nodes) A.nodes.master.gain.value = v; emit(); };
  A.setVoice = function (k) { A.voice = k; emit(); };
  A.setPerLine = function (b) { A.setVoiceMode(b ? "line" : "one"); };
  A.setVoiceMode = function (m) { A.voiceMode = m; A.perLine = m === "line"; emit(); };
  A.setIface = function (b) { A.iface = b; emit(); };
  A.setTonic = function (m) { A.tonic = m; emit(); };
  A.setVib = function (m) { A.vib = m; if (m === "off") { try { if (navigator.vibrate) navigator.vibrate(0); } catch (x) { /* none */ } } emit(); };
  A.setRoom = function (m) { A.room = m; emit(); };
  A.on = function (fn) { A.subs.push(fn); };
  A.ready = function () { return !!(A.enabled && A.ctx); };
  A.illustration = function () { return A.voice !== "reference" || A.voiceMode !== "one" || A.room === "on"; };

  /* ---- the speaker control (fixed in the page header); each figure's transport (below) shows the same state */
  var SPK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z"/><path class="spk-on" d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.7a6 6 0 0 1 0 8.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path class="spk-off" d="M11 5.5l4 5M15 5.5l-4 5" stroke="currentColor" stroke-width="1.4"/></svg>';
  A.mount = function (host) {
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "tool tool-sound"; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-haspopup", "dialog");
    var lab = document.createElement("span"); lab.className = "tool-sound-label";
    btn.innerHTML = SPK; btn.appendChild(lab);
    var pop = document.createElement("div"); pop.className = "sound-pop"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Sound");
    /* On a phone the settings open as a sheet from the bottom of the screen, with their own close button (device tests, 8 December 2026). */
    var head = document.createElement("div"); head.className = "sound-head"; head.innerHTML = "<span class='sound-h'>Sound</span>";
    var xb = document.createElement("button"); xb.type = "button"; xb.className = "sound-x"; xb.setAttribute("aria-label", "Close the sound settings"); xb.textContent = "\u00d7"; head.appendChild(xb); pop.appendChild(head);
    function row(label, input) { var l = document.createElement("label"); l.className = "sound-row"; l.appendChild(document.createTextNode(label + " ")); l.appendChild(input); pop.appendChild(l); return input; }
    function check(label, get, set) { var i = document.createElement("input"); i.type = "checkbox"; i.addEventListener("change", function () { set(i.checked); }); row(label, i); return function () { i.checked = get(); }; }
    var s1 = check("Sound", function () { return A.enabled; }, function (b) { if (b) { if (!A.enable()) { alert("This browser has no Web Audio."); } } else A.disable(); });
    var s2 = check("Interface sounds (illustration)", function () { return A.iface; }, function (b) { A.setIface(b); });
    var vol = document.createElement("input"); vol.type = "range"; vol.min = 0; vol.max = 1; vol.step = 0.01; vol.addEventListener("input", function () { A.setVolume(+vol.value); }); row("Volume", vol);
    var vs = document.createElement("select"); VOICES.forEach(function (v) { var o = document.createElement("option"); o.value = v[0]; o.textContent = v[1]; vs.appendChild(o); }); vs.addEventListener("change", function () { A.setVoice(vs.value); }); row("Voice", vs);
    function sel(label, opts_, get, set) { var s = document.createElement("select"); opts_.forEach(function (o) { var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; s.appendChild(op); }); s.addEventListener("change", function () { set(s.value); }); row(label, s); return function () { s.value = get(); }; }
    var s3 = sel("Instruments (illustration)", [["one", "One voice for every line"], ["line", "A different voice for each line"], ["segment", "By route segment: each step to the next voice"], ["mode", "By mode: one voice for each tilt sector"]], function () { return A.voiceMode; }, A.setVoiceMode);
    var t1 = sel("Interface sounds tuned to", [["fixed", "Fixed: E4"], ["line1", "Line 1's note in the current mode"], ["touched", "The touched line's note in the current mode"], ["root", "The touched line's open string"]], function () { return A.tonic; }, A.setTonic);
    var t2 = sel("Room", [["auto", "Reverb on the illustration voices only"], ["on", "Reverb on every voice"], ["off", "No reverb"]], function () { return A.room; }, A.setRoom);
    var t3 = sel("Vibration (illustration)", [["off", "Off"], ["edition", "The edition's pattern: touch, cast, each step, still cast, wrap step"], ["step", "One pulse per step, by velocity"], ["line", "As many pulses as the line's number"], ["filter", "One pulse, shortening with the filter"]], function () { return A.vib; }, A.setVib);
    var dot0 = A.dot(); dot0.classList.add("vib-dot-panel"); pop.appendChild(dot0);
    var note = document.createElement("p"); note.className = "sound-note"; note.textContent = "Sound: pitches, timing and filter as specified; timbre, room and interface sounds are an illustration. Vibration: the essay names no actuator and no pattern (decision D13 is open), so these three patterns are an illustration; they buzz where the browser allows it (Android), and the box above shows the pattern everywhere. Nothing is stored."; pop.appendChild(note);
    host.appendChild(btn); host.appendChild(pop);
    function sync() { lab.textContent = stateWord(); btn.setAttribute("aria-label", stateWord() + ". Open the sound settings."); btn.classList.toggle("is-on", A.enabled); s1(); s2(); s3(); t1(); t2(); t3(); vol.value = A.volume; vs.value = A.voice; }
    /* The settings close with the button, with Esc (focus goes back to the button) and with a click or tap anywhere outside them. */
    function close(refocus) { if (pop.hidden) return; pop.hidden = true; btn.setAttribute("aria-expanded", "false"); if (refocus) btn.focus(); }
    xb.addEventListener("click", function () { close(true); });
    btn.addEventListener("click", function () { if (pop.hidden) { pop.hidden = false; btn.setAttribute("aria-expanded", "true"); } else close(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) { e.preventDefault(); close(true); } });
    document.addEventListener("pointerdown", function (e) { if (!pop.hidden && !host.contains(e.target)) close(false); }, true);
    document.addEventListener("focusin", function (e) { if (!pop.hidden && !host.contains(e.target)) close(false); });
    A.on(sync); sync();
  };
  /* The vibration indicator: shows the pattern when one fires, whether or not the device can buzz. */
  A.dot = function () {
    var d = document.createElement("span"); d.className = "vib-dot"; d.setAttribute("role", "status"); d.setAttribute("aria-live", "off");
    function idle() { d.classList.remove("is-on"); d.textContent = A.vib === "off" ? "" : "Vibration: " + ({ edition: "touch, cast, each step, still cast and wrap step", step: "one pulse per step", line: "pulses by line number", filter: "shortening with the filter" }[A.vib]) + (navigator.vibrate ? "" : " (this device cannot buzz; the pattern is shown)"); d.hidden = A.vib === "off"; }
    var to = 0;
    A.vibSubs.push(function (pat) { d.hidden = false; d.classList.add("is-on"); d.textContent = "buzz " + pat.join(" · ") + " ms"; clearTimeout(to); to = setTimeout(idle, pat.reduce(function (a, b) { return a + b; }, 0) + 250); });
    A.on(idle); idle(); return d;
  };
  /* ---- the transport: one playback control for every interactive figure (the author's review, 7 December 2026).
     The same markup, icons and labels everywhere, at the top left of the figure: Play/Stop first, then the figure's own step,
     rate and loop controls, then the sound state. Nothing plays when a figure opens; only Play (or a control in the transport) plays.
     Pressing Play switches sound on if it was off, inside the press, and says so; the speaker button beside it (the same state as the
     header's) switches it off again. A figure the essay gives no sound has the same Play button and says "No sound" instead. */
  var TP_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="tp-i-play" d="M4.5 2.8v10.4l8.6-5.2z"/><rect class="tp-i-stop" x="3.5" y="3.5" width="9" height="9" rx="1"/></svg>';
  A.transport = function (body, o) {
    o = o || {};
    var doc = root.document, bar = doc.createElement("div"); bar.className = "tp"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", o.label || "Playback");
    var api = { el: bar, playing: false }, play = null, what = null, msgT = 0;
    var extra = doc.createElement("span"); extra.className = "tp-extra";
    var msg = doc.createElement("span"); msg.className = "tp-msg"; msg.setAttribute("role", "status"); msg.setAttribute("aria-live", "polite");
    api.set = function (b) {
      api.playing = !!b; if (!play) return;
      play.setAttribute("aria-pressed", String(api.playing)); play.classList.toggle("is-playing", api.playing);
      play.querySelector(".tp-l").textContent = api.playing ? "Stop" : "Play";
    };
    api.say = function (m) { msg.textContent = m; clearTimeout(msgT); msgT = setTimeout(function () { msg.textContent = ""; }, 6000); };
    api.add = function (node) { extra.appendChild(node); return node; };
    api.what = function () { return what ? what.value : null; };
    api.play = function () { if (play && !api.playing) play.click(); };
    if (o.onPlay) {
      play = doc.createElement("button"); play.type = "button"; play.className = "fx-btn tp-play"; play.setAttribute("aria-pressed", "false"); play.innerHTML = TP_ICON + '<span class="tp-l">Play</span>';
      if (o.title) play.title = o.title;
      play.addEventListener("click", function () {
        if (api.playing) { api.set(false); if (o.onStop) o.onStop(); return; }
        if (o.sound !== false && A.ensure()) api.say("Sound switched on. The speaker button turns it off.");
        api.set(true); o.onPlay(api.what());
      });
      bar.appendChild(play);
    }
    if (o.items) {
      what = doc.createElement("select"); what.className = "fx-select tp-what"; what.setAttribute("aria-label", "What Play plays");
      o.items.forEach(function (it) { var op = doc.createElement("option"); op.value = it[0]; op.textContent = it[1]; what.appendChild(op); });
      what.addEventListener("change", function () { if (api.playing) { api.set(false); if (o.onStop) o.onStop(); } });
      bar.appendChild(what);
    }
    bar.appendChild(extra);
    if (o.sound !== false) {
      var sb = doc.createElement("button"); sb.type = "button"; sb.className = "fx-btn tp-sound";
      sb.innerHTML = SPK + '<span class="tp-sl"></span>';
      var sync = function () { sb.setAttribute("aria-pressed", String(A.enabled)); sb.classList.toggle("is-on", A.enabled); sb.querySelector(".tp-sl").textContent = A.enabled ? "Sound on" : "Sound off"; sb.title = A.enabled ? "Sound is on: switch it off" : "Sound is off: switch it on (Play also switches it on)"; };
      sb.addEventListener("click", function () { if (A.enabled) A.disable(); else if (!A.enable()) api.say("This browser has no Web Audio."); });
      A.on(sync); sync(); bar.appendChild(sb); bar.appendChild(A.dot());
    } else {
      var ns = doc.createElement("span"); ns.className = "tp-silent"; ns.textContent = o.silent || "No sound: the essay gives this figure none."; bar.appendChild(ns);
    }
    bar.appendChild(msg);
    /* at the top of the figure, after its "?" guide if it has one already (a guide added later goes above it) */
    var g = body.querySelector(":scope > .guide-box"); body.insertBefore(bar, g ? g.nextSibling : body.firstChild);
    return api;
  };
  A.init = function () { C = root.HCS; };
  if (typeof module !== "undefined" && module.exports) module.exports = A; else root.HCS_AUDIO = A;
})(this);
