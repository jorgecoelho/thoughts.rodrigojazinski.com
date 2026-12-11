/* Shaped at the Threshold — web edition 0.0.8
   Plain JavaScript, no dependencies. Works from file:// and any static host.
   Without this script the page reads as one continuous essay. */
(function () {
  "use strict";

  var D = JSON.parse(document.getElementById("essay-data").textContent);
  var CITE = document.getElementById("essay-cite").textContent;
  var panels = Array.prototype.slice.call(document.querySelectorAll(".panel"));
  var ids = panels.map(function (p) { return p.id; });
  var narrow = window.matchMedia("(max-width: 899px)");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var pop = document.getElementById("popover");
  var bar = document.querySelector(".progress span");
  var current = null;
  var TITLE = "Shaped at the Threshold";
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } }
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function escHtml(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function scroller(p) { return p.querySelector(".panel-scroll"); }
  function gradeClass(g) { return g === "Open (untested)" ? "openu" : /^Open/.test(g) ? "open" : g === "Not graded" ? "none" : g.toLowerCase(); }
  function gradeChip(g) { return '<span class="grade grade-' + gradeClass(g) + '">' + escHtml(g) + "</span>"; }
  function lnk(id) { return '<a class="lnk" href="#link-' + id + '" data-link="' + id + '">' + id + "</a>"; }
  function predA(id) { return '<a class="pred" href="#pred-' + id + '" data-pred="' + id + '">' + id + "</a>"; }
  function cite(key, label) { return '<a class="cite" href="#ref-' + key + '" data-ref="' + key + '">' + label + "</a>"; }
  function xref(id, label) { return '<a class="xref" href="#' + id + '">' + label + "</a>"; }
  /* plain text from the paper's tables, escaped, with ledger links, predictions and sections made into links */
  function linkify(s) {
    return escHtml(s)
      .replace(/(^|[^\w-])(L\d{1,2}[ab]?)(?![\w])/g, function (m, pre, id) { return D.links[id] ? pre + lnk(id) : m; })
      .replace(/(^|[^\w.\-])([67][a-h])(?![\w])/g, function (m, pre, id) { return D.preds[id] ? pre + predA(id) : m; })
      .replace(/\b(sections? )(\d{1,2})(?:\.(\d))?\b/g, function (m, w, a, b) { var id = "s" + a + (b ? "-" + b : ""); return document.getElementById(id) ? w + xref(id, a + (b ? "." + b : "")) : m; });
  }

  /* ------------------------------------------------------------ drawers */
  function openPanel(id, opts) {
    opts = opts || {};
    var p = document.getElementById(id);
    if (!p || !p.classList.contains("panel")) return;
    if (current !== p) {
      panels.forEach(function (q) {
        var on = q === p;
        q.classList.toggle("open", on);
        q.querySelector(".spine").setAttribute("aria-expanded", on ? "true" : "false");
      });
      current = p;
      if (!opts.keepScroll) scroller(p).scrollTop = 0;
      document.title = (id === "cover" ? "" : p.querySelector(".spine-label").textContent + " — ") + TITLE;
    }
    if (narrow.matches && !opts.noScroll) {
      p.scrollIntoView({ block: "start", behavior: opts.instant ? "auto" : "smooth" });
    } else if (!narrow.matches && !opts.noShelfScroll) {
      var shelf = document.getElementById("shelf");
      var left = p.offsetLeft;
      if (left < shelf.scrollLeft || left + 300 > shelf.scrollLeft + shelf.clientWidth) shelf.scrollTo({ left: Math.max(0, left - 46 * 2), behavior: "smooth" });
    }
    if (opts.focus) {
      var h = p.querySelector("h1, h2");
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
    updateProgress();
    hidePop();
  }

  function setHash(h) {
    if (location.hash !== "#" + h) history.replaceState(null, "", "#" + h);
  }

  function flash(node) {
    node.classList.remove("flash");
    void node.offsetWidth;
    node.classList.add("flash");
    setTimeout(function () { node.classList.remove("flash"); }, 2400);
  }

  function goTo(target, opts) {
    opts = opts || {};
    if (!target) return;
    var node = document.getElementById(target);
    if (!node) return;
    var panel = node.classList.contains("panel") ? node : node.closest(".panel");
    if (!panel) return;
    openPanel(panel.id, { focus: opts.focus, instant: opts.instant, noScroll: node !== panel });
    setHash(target);
    if (node !== panel) {
      requestAnimationFrame(function () {
        setTimeout(function () {
          var sc = scroller(panel);
          if (narrow.matches) node.scrollIntoView({ block: "center", behavior: "smooth" });
          else sc.scrollTo({ top: node.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 90, behavior: opts.instant ? "auto" : "smooth" });
          flash(node);
        }, narrow.matches ? 60 : 380);
      });
    }
  }

  panels.forEach(function (p) {
    p.querySelector(".spine").addEventListener("click", function () {
      if (narrow.matches && current === p) {
        p.classList.remove("open");
        p.querySelector(".spine").setAttribute("aria-expanded", "false");
        current = null;
        return;
      }
      openPanel(p.id, { focus: false });
      setHash(p.id);
    });
    scroller(p).addEventListener("scroll", function () { if (p === current) updateProgress(); hidePop(); }, { passive: true });
  });

  function updateProgress() {
    if (!bar || !current) return;
    var sc = narrow.matches ? document.scrollingElement : scroller(current);
    var max = sc.scrollHeight - sc.clientHeight;
    bar.style.width = (max > 0 ? Math.min(100, (sc.scrollTop / max) * 100) : 0) + "%";
  }
  window.addEventListener("scroll", function () { if (narrow.matches) updateProgress(); }, { passive: true });

  /* ------------------------------------------------------------ links */
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (a.classList.contains("demo")) { e.preventDefault(); return; }
    if (a.classList.contains("cite")) { e.preventDefault(); showCite(a); return; }
    if (a.classList.contains("lnk")) { e.preventDefault(); showLink(a, a.getAttribute("data-link")); return; }
    if (a.classList.contains("pred")) { e.preventDefault(); showPred(a, a.getAttribute("data-pred")); return; }
    var href = a.getAttribute("href") || "";
    if (href.charAt(0) === "#" && href.length > 1) {
      e.preventDefault();
      goTo(href.slice(1), { focus: a.closest(".panel-nav") != null });
    }
  });

  window.addEventListener("hashchange", function () { goTo(location.hash.slice(1)); });

  /* ------------------------------------------------------------ keyboard */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { hidePop(true); return; }
    var t = e.target;
    if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    if (t.closest && t.closest(".explore, .seg")) return;
    var i = current ? ids.indexOf(current.id) : 0;
    var j = e.key === "ArrowRight" ? Math.min(ids.length - 1, i + 1) : Math.max(0, i - 1);
    if (j !== i) { e.preventDefault(); openPanel(ids[j]); setHash(ids[j]); }
  });

  /* ------------------------------------------------------------ popover */
  var popAnchor = null;
  function showPop(anchor, html) {
    if (popAnchor === anchor && !pop.hidden) { hidePop(true); return; }
    if (popAnchor) popAnchor.removeAttribute("aria-expanded");
    popAnchor = anchor;
    anchor.setAttribute("aria-expanded", "true");
    pop.innerHTML = '<button class="close" type="button" aria-label="Close">×</button>' + html;
    pop.hidden = false;
    var r = anchor.getBoundingClientRect();
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 8);
    var top = r.bottom + 8;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 8);
    pop.style.left = left + "px";
    pop.style.top = top + "px";
    pop.querySelector(".close").addEventListener("click", function () { hidePop(true); });
  }
  function hidePop(refocus) {
    if (pop.hidden) return;
    pop.hidden = true;
    if (popAnchor) {
      popAnchor.removeAttribute("aria-expanded");
      if (refocus === true) popAnchor.focus({ preventScroll: true });
    }
    popAnchor = null;
  }
  document.addEventListener("click", function (e) {
    if (!pop.hidden && !pop.contains(e.target) && e.target !== popAnchor && !(popAnchor && popAnchor.contains(e.target))) hidePop();
  });
  window.addEventListener("resize", function () { hidePop(); });
  pop.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (!a) return;
    if (a.classList.contains("lnk") || a.classList.contains("pred") || a.classList.contains("cite")) return;
    if ((a.getAttribute("href") || "").charAt(0) === "#") hidePop();
  });

  function showCite(a) {
    var key = a.getAttribute("data-ref");
    var r = D.refs[key];
    if (!r) return;
    var search = r.kind === "search";
    showPop(a,
      '<div class="pop-kind">Reference</div>' +
      '<div class="pop-entry">' + r.entry + "</div>" +
      '<div class="pop-actions">' +
      '<a class="primary" href="' + escHtml(r.url) + '" target="_blank" rel="noopener">' + (search ? "Search for this work" : "Open the source") + ' ↗</a>' +
      '<a href="#ref-' + key + '">In the references</a></div>' +
      '<div class="pop-note">' + escHtml(search ? "No verified open link was found for this work." : "Link: " + r.note + ".") + "</div>");
  }

  function showLink(a, id) {
    var c = D.links[id];
    if (!c) return;
    showPop(a,
      '<div class="pop-kind">Evidence ledger · ' + id + "</div>" +
      '<div class="pop-entry">' + escHtml(c.link) + "</div>" +
      '<p class="pop-meta">' + gradeChip(c.grade) + ' <span class="eff eff-' + c.effect.toLowerCase() + '">' + escHtml(c.effect) + '</span> <span class="dist">' + escHtml(c.code) + "</span></p>" +
      '<p class="pop-small"><strong>Sources and designs.</strong> ' + escHtml(c.sources) + "</p>" +
      '<p class="pop-small"><strong>Distance from the albums.</strong> ' + escHtml(c.distance) + "</p>" +
      '<div class="pop-actions"><a class="primary" href="#link-' + id + '">See it in the ledger →</a></div>');
  }

  function showPred(a, id) {
    var p = D.preds[id];
    if (!p) return;
    showPop(a,
      '<div class="pop-kind">Prediction ' + escHtml(p.label) + " · " + (p.album === "tomze" ? "Com Defeito de Fabricação" : "Biophilia") + "</div>" +
      '<div class="pop-entry">' + escHtml(p.text) + "</div>" +
      '<p class="pop-small"><strong>Fails if.</strong> ' + escHtml(p.fails) + "</p>" +
      '<div class="pop-actions"><a class="primary" href="#pred-' + id + '">See it in the table →</a><a href="#contrasts" data-choose="' + id + '">What tests it</a></div>');
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-choose]");
    if (!a) return;
    var fig = document.getElementById("contrasts");
    if (fig && fig._choose) fig._choose(a.getAttribute("data-choose"));
  }, true);

  function showGloss(span) {
    var term = span.getAttribute("data-gl");
    var def = D.glossary[term];
    if (!def) return;
    var slug = term.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    showPop(span, '<div class="pop-kind">Glossary</div><dfn>' + escHtml(term) + "</dfn><div>" + def + '</div><div class="pop-actions"><a href="#gl-' + slug + '">All terms</a></div>');
  }
  var glTimer = null;
  $$(".gl:not(.demo)").forEach(function (s) {
    s.setAttribute("role", "button");
    s.addEventListener("click", function () { showGloss(s); });
    s.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showGloss(s); } });
    s.addEventListener("mouseenter", function () { if (!narrow.matches) glTimer = setTimeout(function () { if (popAnchor !== s) showGloss(s); }, 350); });
    s.addEventListener("mouseleave", function () { clearTimeout(glTimer); });
  });

  /* ------------------------------------------------------------ settings, citation */
  $("[data-theme-toggle]").addEventListener("click", function () {
    var root = document.documentElement;
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    store.set("sat-theme", root.dataset.theme);
    store.set("site-theme", root.dataset.theme);   // one choice for the whole site: the index, things.html and every guided edition
  });
  $("[data-size-toggle]").addEventListener("click", function () {
    var root = document.documentElement;
    var next = { "": "l", l: "xl", xl: "" }[root.dataset.size || ""];
    if (next) root.dataset.size = next; else delete root.dataset.size;
    store.set("sat-size", next);
  });
  $$("[data-copy-cite]").forEach(function (b) {
    b.addEventListener("click", function () {
      var done = function () { var t = b.textContent; b.textContent = "Copied"; setTimeout(function () { b.textContent = t; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(CITE).then(done, function () { window.prompt("Citation", CITE); });
      else window.prompt("Citation", CITE);
    });
  });
  /* ------------------------------------------------------------ bookmark
     One ribbon per thought, placed only when the reader presses it. Stored under
     "bookmark:<slug>" so the index can show it too. Added at run time: the built
     page, and so the paper's text, is unchanged. */
  var BM_KEY = "bookmark:shaped-at-the-threshold";
  store.del("sat-last");
  var bmNodes = $$(".panel:not(#cover) .prose p, .panel:not(#cover) .prose li").filter(function (n) {
    return !n.closest("figure, table, nav, .explore, .ledger-tools") && !(n.tagName === "LI" && n.querySelector("p"));
  });
  var ribbon = el("button", { "class": "bm", type: "button" });
  ribbon.innerHTML = '<svg viewBox="0 0 12 18" aria-hidden="true"><path d="M1 1h10v16l-5-4-5 4z"/></svg>';
  var bmHost = null, marked = null;
  function snip(n) { return n.textContent.replace(/\s+/g, " ").trim().slice(0, 60); }
  function inPanel(p) { return bmNodes.filter(function (n) { return n.closest(".panel") === p; }); }
  function bmSet(node, save) {
    if (marked) {
      marked.classList.remove("bm-on");
      if (marked.id === "bookmark") marked.removeAttribute("id");
      var old = marked.closest(".panel");
      old.classList.remove("bm-panel");
      var sr = old.querySelector(".bm-sr"); if (sr) sr.remove();
    }
    marked = node;
    var resume = $(".resume");
    if (!node) {
      if (save) store.del(BM_KEY);
      if (resume) resume.hidden = true;
      bmLabel();
      return;
    }
    var p = node.closest(".panel"), list = inPanel(p);
    node.classList.add("bm-on");
    if (!node.id) node.id = "bookmark";
    p.classList.add("bm-panel");
    p.querySelector(".spine").appendChild(el("span", { "class": "bm-sr" }, " (bookmarked)"));
    var label = p.querySelector(".spine-label").textContent + ", paragraph " + (list.indexOf(node) + 1);
    if (save) store.set(BM_KEY, JSON.stringify({ panel: p.id, n: list.indexOf(node), snip: snip(node), anchor: node.id, label: label }));
    if (resume) {
      resume.hidden = false;
      resume.querySelector("a").setAttribute("href", "#" + node.id);
      resume.querySelector("span").textContent = label;
    }
    bmLabel();
  }
  function bmLabel() {
    var on = bmHost && bmHost === marked;
    ribbon.setAttribute("aria-label", on ? "Remove bookmark" : "Bookmark this paragraph");
    ribbon.setAttribute("aria-pressed", on ? "true" : "false");
  }
  function bmShow(node) {
    if (bmHost === node) return;
    bmHost = node;
    node.appendChild(ribbon);
    bmLabel();
  }
  function bmToggle(node) { bmSet(node === marked ? null : node, true); if (bmHost !== node) bmShow(node); bmLabel(); }
  bmNodes.forEach(function (n) { n.classList.add("bm-able"); });
  document.addEventListener("mouseover", function (e) {
    var n = e.target.closest && e.target.closest(".bm-able");
    if (n) bmShow(n);
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest(".bm")) { e.preventDefault(); bmToggle(bmHost); return; }
    var n = e.target.closest(".bm-able");
    if (!n || e.target.closest("a, button, input, select, textarea, .gl")) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed) return;
    bmShow(n);
  });
  /* keyboard: B bookmarks the paragraph with the ribbon, or the first one in view */
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (e.key !== "b" && e.key !== "B") return;
    if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
    if (!current || current.id === "cover") return;
    var node = bmHost && bmHost.closest(".panel") === current ? bmHost : null;
    if (!node) node = inPanel(current).filter(function (n) { var r = n.getBoundingClientRect(); return r.bottom > 80 && r.top < window.innerHeight; })[0];
    if (!node) return;
    e.preventDefault();
    bmToggle(node);
    ribbon.focus({ preventScroll: true });
  });
  (function () {
    var saved;
    try { saved = JSON.parse(store.get(BM_KEY) || "null"); } catch (err) { saved = null; }
    if (!saved) return;
    var p = document.getElementById(saved.panel), list = p && p.classList.contains("panel") ? inPanel(p) : [];
    var node = list[saved.n] && snip(list[saved.n]) === saved.snip ? list[saved.n] : list.filter(function (n) { return snip(n) === saved.snip; })[0];
    if (node) bmSet(node, !!(saved.anchor !== (node.id || "bookmark"))); else store.del(BM_KEY);
  })();

  /* ------------------------------------------------------------ sound: one recording at a time */
  var player = { audio: null, stop: null };
  function stopSound() {
    if (player.audio) { player.audio.pause(); player.audio = null; }
    if (player.stop) { var f = player.stop; player.stop = null; f(); }
  }

  /* ------------------------------------------------------------ explorables */
  var builders = {};

  /* Try it yourself: the listening demonstrations, drawn as the notes in each file */
  var STEPS = {
    dowling: [
      { file: "try-1", title: "Listen", show: "grey",
        text: "Listen. Is there a tune in it? Which?" },
      { file: "try-2", title: "The tune alone", show: "tune",
        text: "The tune alone. It is “Twinkle, Twinkle, Little Star”." },
      { file: "try-3", title: "Named", show: "grey", reveal: "Show the tune's notes",
        text: "The same audio as the first, sample for sample. Now listen for “Twinkle, Twinkle”. Nothing in the signal has changed, only the cue: if you hear it now, that is an access effect (" + xref("s2-1", "section 2.1") + ")." },
      { file: "try-4", title: "An octave above", show: "both",
        text: "The tune moved an octave above the distractors, with no name given. In " + cite("dowling-1973", "Dowling (1973)") + ", six practised listeners could not pick the tunes out while the ranges overlapped. Here they no longer overlap (" + xref("s4-2", "section 4.2") + ", the detectability hypothesis)." },
      { file: "try-5", title: "A catch trial", show: "grey", reveal: "Reveal",
        text: "Listen for “Twinkle, Twinkle” again.",
        after: "It is not there; a different familiar tune, “Frère Jacques”, is. Did you hear the named tune anyway (a false report, " + lnk("L11b") + "), or miss the tune that is there (" + lnk("L10") + ")? Dowling's six listeners did not report the absent tune, and none noticed the substitute." },
      { file: "try-6", title: "White noise", show: "noise", reveal: "Reveal",
        text: "Thirty seconds of white noise. Listen for “White Christmas”, and stop the moment you hear it.",
        after: "There is nothing in the file but noise. In " + cite("merckelbach-2001", "Merckelbach and van de Ven (2001)") + ", 14 of 44 students given this instruction pressed a button at least once (" + lnk("L11a") + "). False recognition may depend on how much structure the signal offers for a name to fasten on (" + xref("s4-3", "section 4.3") + ")." }
    ],
    weakmask: [
      { file: "try-7", title: "Weak", show: "amp", reveal: "Show the tune",
        text: "The tune, very quiet, under a louder line well above it. Knowing what to listen for may help, but there is little signal to follow." },
      { file: "try-8", title: "Masked", show: "amp", reveal: "Show the tune",
        text: "The tune at full level among three competing notes in its own range at every step. The signal is all there; the task is to follow the right line. A cue may help with masking, by telling the listener which of several competing streams to follow, more than with weakness (" + xref("s4-2", "section 4.2") + ")." }
    ]
  };
  builders["try"] = function (box) {
    var set = box.closest("figure").getAttribute("data-set");
    var steps = STEPS[set];
    var step = 0, revealed = false, raf = null;
    box.innerHTML = '<div class="try">' +
      '<div class="try-steps" role="tablist">' + steps.map(function (s, i) { return '<button type="button" role="tab" data-i="' + i + '"><b>' + (set === "dowling" ? i + 1 : "") + "</b> " + escHtml(s.title) + "</button>"; }).join("") + "</div>" +
      '<div class="try-main"><div class="try-roll"></div>' +
      '<div class="try-side"><div class="try-controls"><button type="button" class="try-play" aria-label="Play"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="i-play" d="M4 2.5v11l9-5.5z"/><path class="i-stop" d="M3.5 3.5h9v9h-9z"/></svg><span>Play</span></button>' +
      '<span class="try-time" aria-live="off"></span></div><p class="try-text"></p><button type="button" class="try-reveal"></button><p class="try-after" aria-live="polite"></p>' +
      '<div class="try-nav"><button type="button" data-d="-1">← Previous</button><button type="button" data-d="1">Next →</button></div></div></div></div>';
    var roll = $(".try-roll", box), playBtn = $(".try-play", box), timeEl = $(".try-time", box);
    function draw() {
      var s = steps[step], d = D.demo[s.file];
      var W = 640, H = 240, padL = 8, padR = 8, padT = 12, padB = 22;
      var out = ['<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + escHtml(s.title + ": " + (s.show === "noise" ? "white noise, no notes" : "the notes in the recording, one repetition")) + '">'];
      if (s.show === "noise") {
        var seed = 7;
        var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        for (var k = 0; k < 900; k++) out.push('<rect class="speck" x="' + (padL + rnd() * (W - padL - padR)).toFixed(1) + '" y="' + (padT + rnd() * (H - padT - padB)).toFixed(1) + '" width="2" height="2" opacity="' + (0.15 + rnd() * 0.5).toFixed(2) + '"/>');
        out.push('<text class="roll-axis" x="' + padL + '" y="' + (H - 6) + '">30 seconds of noise; no notes</text>');
      } else {
        var ms = d.notes.map(function (n) { return n.m; });
        var lo = Math.min.apply(null, ms) - 1, hi = Math.max.apply(null, ms) + 1;
        var x = function (t) { return padL + t / d.rep * (W - padL - padR); };
        var y = function (m) { return H - padB - (m - lo) / (hi - lo) * (H - padT - padB); };
        for (var m = lo; m <= hi; m++) out.push('<line class="roll-line' + (m % 12 === 0 ? " c" : "") + '" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(m).toFixed(1) + '" y2="' + y(m).toFixed(1) + '"/>');
        var bh = Math.max(4, (H - padT - padB) / (hi - lo) * 0.72);
        d.notes.forEach(function (n, i) {
          var cls = "note" + (n.tune ? " t" : " o");
          out.push('<rect class="' + cls + '" data-i="' + i + '" x="' + x(n.t).toFixed(1) + '" y="' + (y(n.m) - bh / 2).toFixed(1) + '" width="' + Math.max(3, x(n.t + n.d) - x(n.t) - 2).toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="' + (bh / 2).toFixed(1) + '" style="--a:' + (0.25 + 0.75 * n.a).toFixed(2) + '"/>');
        });
        out.push('<text class="roll-axis" x="' + padL + '" y="' + (H - 6) + '">one repetition, ' + d.rep + " s" + (d.repeats > 1 ? " (plays " + d.repeats + " times)" : "") + '</text><text class="roll-axis" x="' + (W - padR) + '" y="' + (H - 6) + '" text-anchor="end">pitch ↑ · time →</text>');
      }
      out.push('<line class="playhead" x1="0" x2="0" y1="' + padT + '" y2="' + (H - padB) + '" style="opacity:0"/></svg>');
      roll.innerHTML = out.join("");
      roll.className = "try-roll show-" + s.show + (revealed ? " revealed" : "");
    }
    function render() {
      var s = steps[step];
      $$(".try-steps button", box).forEach(function (b, i) { b.setAttribute("aria-selected", i === step ? "true" : "false"); b.classList.toggle("seen", i < step); });
      $(".try-text", box).innerHTML = s.text;
      var rv = $(".try-reveal", box);
      rv.hidden = !s.reveal;
      rv.textContent = revealed ? (s.after ? "Hide" : "Hide the tune") : (s.reveal || "");
      rv.setAttribute("aria-pressed", revealed ? "true" : "false");
      $(".try-after", box).innerHTML = revealed && s.after ? s.after : "";
      $("[data-d='-1']", box).disabled = step === 0;
      $("[data-d='1']", box).disabled = step === steps.length - 1;
      timeEl.textContent = "";
      draw();
    }
    function setPlaying(on) {
      box.classList.toggle("playing", on);
      $("span", playBtn).textContent = on ? "Stop" : "Play";
      playBtn.setAttribute("aria-label", on ? "Stop" : "Play");
    }
    function tick() {
      if (!player.audio || player.owner !== box) return;
      var s = steps[step], d = D.demo[s.file], t = player.audio.currentTime;
      timeEl.textContent = t.toFixed(1) + " s";
      var ph = $(".playhead", roll);
      var cyc = d.rep + d.gap, pos = d.repeats > 1 ? t % cyc : t;
      if (s.show !== "noise" && ph) {
        var W = 640, x = 8 + Math.min(pos, d.rep) / d.rep * (W - 16);
        ph.setAttribute("x1", x); ph.setAttribute("x2", x); ph.style.opacity = pos <= d.rep ? 1 : 0;
        $$(".note", roll).forEach(function (r) {
          var n = d.notes[+r.getAttribute("data-i")];
          r.classList.toggle("on", pos >= n.t && pos < n.t + n.d);
        });
      } else if (ph) {
        var W2 = 640; ph.setAttribute("x1", 8 + t / 30 * (W2 - 16)); ph.setAttribute("x2", 8 + t / 30 * (W2 - 16)); ph.style.opacity = 1;
      }
      raf = requestAnimationFrame(tick);
    }
    function play() {
      if (player.audio && player.owner === box) { stopSound(); return; }
      stopSound();
      var a = new Audio(D.demo[steps[step].file].file);
      player.audio = a; player.owner = box;
      player.stop = function () { setPlaying(false); cancelAnimationFrame(raf); var ph = $(".playhead", roll); if (ph) ph.style.opacity = 0; $$(".note.on", roll).forEach(function (r) { r.classList.remove("on"); }); };
      a.addEventListener("ended", function () { if (player.audio === a) stopSound(); });
      a.addEventListener("error", function () { if (player.audio === a) stopSound(); timeEl.textContent = "Recording unavailable"; });
      setPlaying(true);
      a.play().then(function () { raf = requestAnimationFrame(tick); }, function () { stopSound(); });
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (b === playBtn) return play();
      if (b.classList.contains("try-reveal")) { revealed = !revealed; render(); return; }
      var i = b.hasAttribute("data-i") ? +b.getAttribute("data-i") : b.hasAttribute("data-d") ? step + +b.getAttribute("data-d") : null;
      if (i === null || i === step || i < 0 || i >= steps.length) return;
      if (player.owner === box) stopSound();
      step = i; revealed = false; render();
    });
    render();
  };

  /* Figure 1, interactive */
  builders.levels = function (box) {
    var F = D.fig1, cols = F.columns;
    var band = { availability: "Availability", access: "Access effects", framing: "Framing effects" };
    box.innerHTML = '<div class="lv">' +
      '<div class="lv-bands"><span class="b-av">' + band.availability + '</span><span class="b-ac">' + band.access + '</span><span class="b-fr">' + band.framing + "</span></div>" +
      '<div class="lv-grid">' + cols.map(function (c) {
        return '<div class="lv-col lv-' + c.band + '" data-col="' + c.id + '"><div class="lv-head"><b>' + escHtml(c.head) + "</b><span>" + escHtml(c.sub) + "</span></div>" +
          '<div class="lv-level"><b>' + escHtml(c.level) + "</b><span>" + escHtml(c.means) + "</span></div>" +
          '<button type="button" class="lv-mat" data-col="' + c.id + '" aria-pressed="false"><b>' + escHtml(c.material) + "</b><span>" + escHtml(c.acts) + "</span></button>" +
          '<div class="lv-measure"><i>Measured by</i> ' + escHtml(c.measure) + "</div></div>";
      }).join("") + '<div class="lv-search" aria-hidden="true"><span>sets the search</span></div></div>' +
      '<div class="lv-detail" aria-live="polite"></div></div>';
    var detail = $(".lv-detail", box);
    function select(id) {
      var c = cols.filter(function (x) { return x.id === id; })[0];
      $$(".lv-col", box).forEach(function (el) { el.classList.toggle("on", el.getAttribute("data-col") === id); });
      $$(".lv-mat", box).forEach(function (el) { el.setAttribute("aria-pressed", el.getAttribute("data-col") === id ? "true" : "false"); });
      box.querySelector(".lv").classList.toggle("search-on", id === "report" || id === "uptake");
      var fs = F.functions.filter(function (f) { return f.level === id; });
      var h = "<h4>" + escHtml(c.material) + ' <span class="arrow">→</span> ' + escHtml(c.head.toLowerCase()) + "</h4>";
      if (c.table) h += '<dl class="lv-dl"><dt>' + escHtml(c.table.term) + "</dt><dd>" + escHtml(c.table.means) + "</dd><dt>Typical measure</dt><dd>" + escHtml(c.table.measure) + "</dd></dl>";
      if (id === "signal") h += "<p>" + linkify(F.caption) + " The question then moves from what is accessible to what is available: see the boundary case in " + xref("s7-5", "section 7.5") + ".</p>";
      if (id === "judgement") h += '<p class="muted">Judgement is the fourth level that Figure 1 adds to the three of section 2.1: how the sound is liked, imagined or explained. Changes here are framing effects.</p>';
      if (id === "report") h += '<p class="muted">The credit also sets the search that uptake carries out: the dashed link in the figure.</p>';
      fs.forEach(function (f) {
        h += '<div class="lv-fn"><div class="lv-fn-head"><b>' + escHtml(f.name) + '</b> <span class="muted">' + escHtml(f.mechanism) + " · " + escHtml(f.effect) + "</span></div>" +
          '<div class="lv-links">' + f.links.map(function (i) { return '<span class="lv-link">' + lnk(i) + gradeChip(D.links[i].grade) + "</span>"; }).join("") +
          (f.costs.length ? '<span class="lv-cost">attentional costs:</span>' + f.costs.map(function (i) { return '<span class="lv-link">' + lnk(i) + gradeChip(D.links[i].grade) + "</span>"; }).join("") : "") + "</div></div>";
      });
      detail.innerHTML = h;
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".lv-mat, .lv-col");
      if (b && !e.target.closest("a")) select(b.getAttribute("data-col"));
    });
    select("report");
  };

  /* Hits and false alarms */
  function zinv(p) { /* inverse of the standard normal distribution (Acklam) */
    var a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924],
        b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857],
        c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878],
        d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742], q, r;
    if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - 0.02425) return -zinv(1 - p);
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  function fmt(x) { var s = x.toFixed(2); return (s === "-0.00" ? "0.00" : s).replace("-", "−"); }
  builders.sdt = function (box) {
    var rows = D.sdt;
    box.innerHTML = '<div class="sdt"><div class="sdt-ctrl">' +
      '<div class="sdt-presets">' + rows.map(function (r, i) { return '<button type="button" class="chip" data-p="' + i + '">' + escHtml(r.cond) + "</button>"; }).join("") + "</div>" +
      '<label class="sl"><span>Hits <output data-o="h"></output> of 10 passages with the borrowing</span><input type="range" min="1" max="9" step="1" data-k="h"></label>' +
      '<label class="sl"><span>False alarms <output data-o="f"></output> of 10 passages without it</span><input type="range" min="1" max="9" step="1" data-k="f"></label>' +
      '<div class="sdt-out"><div><span>Sensitivity (d′)</span><b data-o="d"></b></div><div><span>Criterion</span><b data-o="c"></b></div></div>' +
      '<p class="sdt-reading" aria-live="polite"></p></div><div class="sdt-plot"></div></div>';
    var hIn = $("[data-k=h]", box), fIn = $("[data-k=f]", box), plot = $(".sdt-plot", box), base = rows[0];
    var zb = { d: zinv(base.hits / 10) - zinv(base.fa / 10), c: -(zinv(base.hits / 10) + zinv(base.fa / 10)) / 2 };
    function pdf(x, m) { return Math.exp(-0.5 * (x - m) * (x - m)) / Math.sqrt(2 * Math.PI); }
    function draw(dp, k) {
      var W = 520, H = 230, x0 = -3.6, x1 = 5.2, pb = 26;
      var X = function (v) { return (v - x0) / (x1 - x0) * W; }, Y = function (v) { return H - pb - v / 0.42 * (H - pb - 14); };
      function curve(m, from) {
        var p = [], v;
        for (v = (from == null ? x0 : from); v <= x1 + 1e-9; v += 0.05) p.push(X(v).toFixed(1) + "," + Y(pdf(v, m)).toFixed(1));
        return p;
      }
      var noise = curve(0), sig = curve(dp);
      var fa = curve(0, k), hit = curve(dp, k);
      var area = function (pts) { return "M" + X(k).toFixed(1) + "," + Y(0) + " L" + pts.join(" L") + " L" + X(x1) + "," + Y(0) + "Z"; };
      plot.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Two distributions, without and with the borrowing, separated by d′; the criterion marks where the listener starts saying yes">' +
        '<path class="a-fa" d="' + area(fa) + '"/><path class="a-hit" d="' + area(hit) + '"/>' +
        '<polyline class="c-noise" points="' + noise.join(" ") + '"/><polyline class="c-sig" points="' + sig.join(" ") + '"/>' +
        '<line class="axis" x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>' +
        '<line class="crit" x1="' + X(k) + '" x2="' + X(k) + '" y1="10" y2="' + Y(0) + '"/><text class="lab l-crit" x="' + (X(k) + 5) + '" y="' + (Y(0) - 6) + '">criterion</text>' +
        '<text class="lab l-noise" x="' + (X(0) - 34) + '" y="' + Y(0.2) + '" text-anchor="end">without the borrowing</text>' +
        '<text class="lab l-sig" x="' + (X(dp) + 34) + '" y="' + Y(0.2) + '" text-anchor="start">with it</text>' +
        '<line class="dbar" x1="' + X(0) + '" x2="' + X(dp) + '" y1="' + (H - 10) + '" y2="' + (H - 10) + '"/><text class="lab" x="' + ((X(0) + X(dp)) / 2) + '" y="' + (H - 13) + '" text-anchor="middle">d′</text></svg>' +
        '<p class="sdt-legend">The listener says yes to anything right of the criterion: <span class="sw sw-hit"></span>hits <span class="sw sw-fa"></span>false alarms</p>';
    }
    function update(preset) {
      var h = +hIn.value, f = +fIn.value, zh = zinv(h / 10), zf = zinv(f / 10), dp = zh - zf, c = -(zh + zf) / 2;
      $("[data-o=h]", box).textContent = h; $("[data-o=f]", box).textContent = f;
      $("[data-o=d]", box).textContent = fmt(dp); $("[data-o=c]", box).textContent = fmt(c);
      var match = rows.map(function (r, i) { return r.hits === h && r.fa === f ? i : -1; }).filter(function (i) { return i >= 0; });
      var pi = preset != null ? preset : (match.length ? match[0] : -1);
      $$(".sdt-presets button", box).forEach(function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-p") === pi ? "true" : "false"); });
      var rd = $(".sdt-reading", box);
      if (pi >= 0) rd.innerHTML = "<strong>" + escHtml(rows[pi].cond) + ".</strong> " + escHtml(rows[pi].reading) + (pi > 0 ? "." : ".");
      else rd.innerHTML = "Against no credit (6 hits, 3 false alarms): d′ " + (dp - zb.d >= 0 ? "+" : "−") + Math.abs(dp - zb.d).toFixed(2) + ", criterion " + (c - zb.c >= 0 ? "+" : "−") + Math.abs(c - zb.c).toFixed(2) + ". Only a rise in d′ shows that the listener separates borrowed passages from clean ones better; a fall in the criterion alone means saying yes more readily.";
      draw(dp, -zf);
    }
    box.addEventListener("input", function () { update(null); });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-p]");
      if (!b) return;
      var r = rows[+b.getAttribute("data-p")];
      hIn.value = r.hits; fIn.value = r.fa; update(+b.getAttribute("data-p"));
    });
    hIn.value = base.hits; fIn.value = base.fa; update(0);
  };

  /* Three relations between material and recording */
  builders.carrier = function (box) {
    var C = D.carrier, names = ["Supplementary", "Embedded", "Operative"];
    var wave = function (x, y, w, cut) {
      var s = "", n = 22, i, h;
      for (i = 0; i < n; i++) {
        h = 6 + 16 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6));
        var cls = cut && (i % 5 === 3 || i > 17) ? "wv off" : "wv";
        s += '<rect class="' + cls + '" x="' + (x + i * w / n).toFixed(1) + '" y="' + (y - h / 2).toFixed(1) + '" width="' + (w / n * 0.55).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1"/>';
      }
      return s;
    };
    var art = {
      Supplementary: '<svg viewBox="0 0 200 110" aria-hidden="true">' + wave(12, 55, 110) + '<rect class="mat" x="138" y="22" width="50" height="66" rx="3"/><line class="txt" x1="146" x2="180" y1="36" y2="36"/><line class="txt" x1="146" x2="176" y1="46" y2="46"/><line class="txt" x1="146" x2="180" y1="56" y2="56"/><line class="txt" x1="146" x2="168" y1="66" y2="66"/><text x="12" y="104">recording</text><text x="138" y="104">booklet</text></svg>',
      Embedded: '<svg viewBox="0 0 200 110" aria-hidden="true"><rect class="mat" x="8" y="10" width="184" height="80" rx="6"/><circle class="dot" cx="24" cy="24" r="3"/><circle class="dot" cx="176" cy="78" r="2"/><circle class="dot" cx="160" cy="22" r="2.5"/>' + wave(42, 52, 116) + '<text x="8" y="104">the recording inside the material</text></svg>',
      Operative: '<svg viewBox="0 0 200 110" aria-hidden="true"><rect class="mat" x="8" y="10" width="184" height="80" rx="6"/>' + wave(42, 52, 116, true) + '<circle class="knob" cx="170" cy="74" r="9"/><line class="knob-l" x1="170" y1="74" x2="176" y2="68"/><text x="8" y="104">the material changes what plays</text></svg>'
    };
    var where = { Supplementary: [["tz", "Com Defeito de Fabricação", C.albums[0]]], Embedded: [["bj", "Biophilia", C.albums[1]]], Operative: [["bj", "Biophilia", C.albums[2]]] };
    box.innerHTML = '<div class="car"><div class="car-row">' + names.map(function (n) {
      return '<button type="button" class="car-card" data-n="' + n + '" aria-pressed="false">' + art[n] + "<b>" + n + "</b>" +
        where[n].map(function (w) { return '<span class="album album-' + w[0] + '">' + escHtml(w[1]) + "</span>"; }).join("") + "</button>";
    }).join("") + '</div><div class="car-detail" aria-live="polite"></div></div>';
    function select(n) {
      $$(".car-card", box).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-n") === n ? "true" : "false"); });
      var i = names.indexOf(n);
      $(".car-detail", box).innerHTML = "<p><strong>" + n + ".</strong> " + escHtml(C.defs[n]) + "</p><p>" + escHtml(C.can[i]) + "</p>" +
        where[n].map(function (w) { return '<p class="album-line album-' + w[0] + '">' + linkify(w[2]) + "</p>"; }).join("");
    }
    box.addEventListener("click", function (e) { var b = e.target.closest(".car-card"); if (b) select(b.getAttribute("data-n")); });
    select("Supplementary");
  };

  /* The fourteen defects */
  builders.defects = function (box) {
    var T = D.tracks, codes = ["Specific work", "Composer or performer", "Style, genre or tradition", "Non-musical"];
    var kind = { "Specific work": "retrieval", "Composer or performer": "schema", "Style, genre or tradition": "category", "Non-musical": "frame only" };
    var cls = function (c) { return "code-" + codes.indexOf(c); };
    var count = function (c) { return T.filter(function (t) { return t.code === c; }).length; };
    var srcAbbr = { "Official site": "S", "Costa, Oliveira Filho and Maia (2008)": "C", "Freire (2013)": "F", "Rollefson (2007)": "R" };
    box.innerHTML = '<div class="df">' +
      '<div class="df-strip" aria-hidden="true">' + T.map(function (t) { return '<span class="' + cls(t.code) + '" style="flex:1" title="' + t.n + " " + escHtml(t.name) + '"></span>'; }).join("") + "</div>" +
      '<div class="df-filter">' + codes.map(function (c) { return '<button type="button" class="chip ' + cls(c) + '" data-c="' + escHtml(c) + '" aria-pressed="false"><span class="dot"></span>' + escHtml(c) + '<span class="n">' + count(c) + "</span></button>"; }).join("") + "</div>" +
      '<ol class="df-list">' + T.map(function (t) {
        return '<li class="df-item" data-code="' + escHtml(t.code) + '"><button type="button" class="df-row" aria-expanded="false"><span class="df-n">Defeito ' + t.n + '</span><span class="df-name">' + escHtml(t.name) + '</span><span class="df-credit">' + escHtml(t.credit) + '</span><span class="df-code ' + cls(t.code) + '">' + escHtml(t.code) + "</span>" +
          '<span class="df-src" title="' + escHtml(t.sources.join("; ")) + '">' + t.sources.map(function (s) { return "<i>" + srcAbbr[s] + "</i>"; }).join("") + "</span></button>" +
          '<div class="df-more" hidden><p><strong>What kind of cue:</strong> ' + kind[t.code] + ". " + escHtml(D.cues[t.code].charAt(0).toUpperCase() + D.cues[t.code].slice(1)) + ".</p>" +
          "<p><strong>Attested by</strong> " + escHtml(t.sources.join("; ")) + (t.sources.length > 1 ? " (more than one source, and they agree)." : " (a single source).") + "</p>" +
          (t.listen ? '<p><a href="' + escHtml(t.listen) + '">Official audio ↗</a></p>' : "") + "</div></li>";
      }).join("") + "</ol>" +
      '<p class="df-key">Sources: <i>S</i> official site · <i>C</i> Costa, Oliveira Filho and Maia (2008) · <i>F</i> Freire (2013) · <i>R</i> Rollefson (2007)</p></div>';
    var state = null;
    box.addEventListener("click", function (e) {
      var c = e.target.closest("[data-c]");
      if (c) {
        state = state === c.getAttribute("data-c") ? null : c.getAttribute("data-c");
        $$("[data-c]", box).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-c") === state ? "true" : "false"); });
        $$(".df-item", box).forEach(function (li) { li.classList.toggle("dim", !!state && li.getAttribute("data-code") !== state); });
        return;
      }
      var r = e.target.closest(".df-row");
      if (r) {
        var more = r.nextElementSibling, open = r.getAttribute("aria-expanded") === "true";
        r.setAttribute("aria-expanded", open ? "false" : "true");
        more.hidden = open;
      }
    });
  };

  /* Biophilia's ten songs */
  builders.starfield = function (box) {
    var S = D.songs, W = 620, H = 340;
    var pos = { Cosmogony: [310, 170] };
    var ring = S.filter(function (s) { return s.song !== "Cosmogony"; });
    ring.forEach(function (s, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / ring.length, rx = 235 + (i % 2) * 22, ry = 118 + (i % 3) * 12;
      pos[s.song] = [310 + rx * Math.cos(a), 170 + ry * Math.sin(a)];
    });
    var seed = 11, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, bg = "";
    for (var k = 0; k < 140; k++) bg += '<circle class="bgstar" cx="' + (rnd() * W).toFixed(1) + '" cy="' + (rnd() * H).toFixed(1) + '" r="' + (0.4 + rnd() * 1.1).toFixed(2) + '"/>';
    var lines = ring.map(function (s) { return '<line class="thread" x1="310" y1="170" x2="' + pos[s.song][0].toFixed(1) + '" y2="' + pos[s.song][1].toFixed(1) + '"/>'; }).join("");
    var stars = S.map(function (s) {
      var p = pos[s.song], big = s.song === "Cosmogony";
      return '<g class="star' + (s.fixed ? " fixed" : "") + (s.boundary ? " boundary" : "") + '" tabindex="0" role="button" data-s="' + escHtml(s.song) + '" aria-label="' + escHtml(s.song) + '" transform="translate(' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')">' +
        '<circle class="halo" r="' + (big ? 20 : 13) + '"/><circle class="core" r="' + (big ? 7 : 4.5) + '"/><text y="' + (big ? 36 : 27) + '" text-anchor="middle">' + escHtml(s.song) + "</text></g>";
    }).join("");
    box.innerHTML = '<div class="sf"><div class="sf-sky"><svg viewBox="0 0 ' + W + " " + H + '" role="group" aria-label="The ten songs of Biophilia">' + bg + lines + stars + "</svg>" +
      '<p class="sf-legend"><span class="lg fixed"></span>fixed version in the app <span class="lg boundary"></span>boundary case</p></div><div class="sf-card" aria-live="polite"></div></div>';
    function select(name) {
      var s = S.filter(function (x) { return x.song === name; })[0];
      $$(".star", box).forEach(function (g) { g.classList.toggle("on", g.getAttribute("data-s") === name); });
      $(".sf-card", box).innerHTML = "<h4>" + escHtml(s.song) + '</h4><dl><dt>Natural phenomenon</dt><dd>' + escHtml(s.phenomenon) + "</dd><dt>Musical concept</dt><dd>" + escHtml(s.concept) + "</dd></dl>" +
        (s.fixed ? '<p class="badge fixed">Fixed version in the app</p>' : "") + (s.boundary ? '<p class="badge boundary">Boundary case (' + xref("s7-5", "section 7.5") + ")</p>" : "") +
        s.notes.map(function (n) { return "<p>" + linkify(n.charAt(0).toUpperCase() + n.slice(1)) + (/[.)]$/.test(n) ? "" : ".") + "</p>"; }).join("") +
        (s.links.length ? '<p class="sf-links">' + s.links.map(function (l) { return '<a href="' + escHtml(l[1]) + '">' + escHtml(l[0]) + " ↗</a>"; }).join(" · ") + "</p>" : "") +
        (s.fixed ? "" : '<p class="muted">' + escHtml(D.fixed) + "</p>");
    }
    box.addEventListener("click", function (e) { var g = e.target.closest(".star"); if (g) select(g.getAttribute("data-s")); });
    box.addEventListener("keydown", function (e) { var g = e.target.closest(".star"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(g.getAttribute("data-s")); } });
    select("Cosmogony");
  };

  /* Where the evidence is */
  builders.evidence = function (box) {
    var cols = ["Direct", "Near", "Analogical", "Context", "None located"];
    var fns = D.fig1.functions;
    var role = function (r) { return r ? '<span class="role role-' + r + '">' + r + "</span>" : '<span class="role role-none">—</span>'; };
    var h = '<div class="ev"><div class="ev-table" role="table"><div class="ev-row ev-headrow" role="row"><div role="columnheader">Function</div>' + cols.map(function (c) { return '<div role="columnheader">' + c + "</div>"; }).join("") + "</div>";
    fns.forEach(function (f) {
      var r81 = D.f81[f.name] || {};
      h += '<div class="ev-row" role="row"><div class="ev-fn" role="rowheader"><b>' + escHtml(f.name) + '</b><span class="eff eff-' + (/^Access/.test(f.effect) ? "access" : "framing") + '">' + escHtml(f.effect.split(";")[0]) + "</span>" +
        '<span class="ev-roles"><span class="album album-tz">Tom Zé</span>' + role(r81.tomze_role) + '<span class="album album-bj">Biophilia</span>' + role(r81.bjork_role) + "</span></div>";
      cols.forEach(function (c) {
        var dots = f.links.concat(f.costs).filter(function (i) { return D.links[i].code === c; });
        h += '<div class="ev-cell" role="cell" data-label="' + c + '">' + dots.map(function (i) {
          var L = D.links[i];
          return '<a class="ev-dot grade-' + gradeClass(L.grade) + (f.costs.indexOf(i) >= 0 ? " cost" : "") + '" href="#link-' + i + '" data-link="' + i + '" title="' + escHtml(i + ": " + L.link + " (" + L.grade + ")") + '">' + i + "</a>";
        }).join("") + "</div>";
      });
      h += "</div>";
    });
    h += '</div><p class="ev-legend">' + ["Strong", "Suggestive", "Contested", "Open (null)", "Open (untested)"].map(function (g) { return '<span><i class="ev-dot grade-' + gradeClass(g) + '"></i>' + g + "</span>"; }).join("") +
      '<span><i class="ev-dot cost"></i>attentional cost</span></p></div>';
    box.innerHTML = h;
    $$(".ev-dot[data-link]", box).forEach(function (a) { a.classList.add("lnk"); });
  };

  /* Predictions, contrasts and designs */
  builders.contrasts = function (box) {
    var fig = box.closest("figure");
    fig.id = "contrasts";
    var P = D.preds, ids6 = Object.keys(P).filter(function (k) { return k[0] === "6"; }), ids7 = Object.keys(P).filter(function (k) { return k[0] === "7"; });
    var chips = function (ks) { return ks.map(function (k) { return '<button type="button" class="chip pc pc-' + P[k].kind + '" data-k="' + k + '" aria-pressed="false">' + k + "</button>"; }).join(""); };
    box.innerHTML = '<div class="ct"><div class="ct-pick"><p><span class="album album-tz">Com Defeito de Fabricação</span></p><div>' + chips(ids6) + '</div><p><span class="album album-bj">Biophilia</span></p><div>' + chips(ids7) + "</div>" +
      '<p class="ct-key"><span class="pc-key pc-access"></span>access <span class="pc-key pc-exploratory"></span>exploratory <span class="pc-key pc-framing"></span>framing</p></div><div class="ct-card" aria-live="polite"></div></div>';
    function choose(k) {
      var p = P[k];
      $$(".pc", box).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-k") === k ? "true" : "false"); });
      var cs = D.contrasts.filter(function (c) { return c.preds.indexOf(k) >= 0; });
      var ds = D.designs.filter(function (d) { return d.preds.indexOf(k) >= 0; });
      var th = D.threats[p.album];
      var alts = D.alts.filter(function (a) { return th.alts.indexOf(a.alt) >= 0; });
      $(".ct-card", box).innerHTML = '<h4><span class="ct-id">' + escHtml(p.label) + "</span> " + escHtml(p.text) + "</h4>" +
        '<dl class="ct-dl"><dt>Measure and comparison</dt><dd>' + linkify(p.measure) + "</dd><dt>Fails if</dt><dd>" + linkify(p.fails) + "</dd><dt>Basis</dt><dd>" + linkify(p.basis) + "</dd></dl>" +
        "<h5>Contrasts that test it (" + xref("s9-2", "section 9.2") + ")</h5>" + (cs.length ? '<ul class="ct-list">' + cs.map(function (c) { return "<li><b>" + escHtml(c.contrast) + ".</b> " + escHtml(c.estimates) + "</li>"; }).join("") + "</ul>" : '<p class="muted">None named in the table.</p>') +
        "<h5>Designs that carry it (" + xref("s9-1", "section 9.1") + ")</h5>" + (ds.length ? '<p class="ct-designs">' + ds.map(function (d) { return xref("design-" + d.n, "Design " + d.n + ": " + escHtml(d.name)); }).join(" · ") + "</p>" : '<p class="muted">None named.</p>') +
        "<h5>Main threats for this album (" + xref("s9-3", "section 9.3") + ")</h5><p>" + escHtml(th.text) + '</p><ul class="ct-list">' + alts.map(function (a) { return "<li><b>" + escHtml(a.alt) + ".</b> " + escHtml(a.mimic) + ". <i>Control:</i> " + escHtml(a.control) + "</li>"; }).join("") + "</ul>";
    }
    fig._choose = function (k) { choose(k); };
    box.addEventListener("click", function (e) { var b = e.target.closest(".pc"); if (b) choose(b.getAttribute("data-k")); });
    choose("6a");
  };

  /* Evidence ledger filters */
  builders.ledger = function (box) {
    var rows = $$('tr[id^="link-"]');
    if (!rows.length) return;
    var grades = ["Strong", "Suggestive", "Contested", "Open (null)", "Open (untested)", "Not graded"];
    var effects = ["Access", "Framing", "Other"], dists = ["Direct", "Near", "Analogical", "Context", "None located"];
    var count = function (attr, v) { return rows.filter(function (r) { return r.getAttribute(attr) === v; }).length; };
    var chips = function (f, attr, vs) { return vs.map(function (v) { return '<button type="button" class="chip" data-f="' + f + '" data-v="' + escHtml(v) + '" aria-pressed="false">' + (f === "grade" ? '<span class="dot grade-' + gradeClass(v) + '"></span>' : "") + escHtml(v) + '<span class="n">' + count(attr, v) + "</span></button>"; }).join(""); };
    box.innerHTML = '<div class="lg-bar" aria-hidden="true">' + grades.map(function (g) { var n = count("data-grade", g); return n ? '<span class="grade-' + gradeClass(g) + '" style="flex:' + n + '">' + n + "</span>" : ""; }).join("") + "</div>" +
      '<div class="row"><span>Grade</span>' + chips("grade", "data-grade", grades) + "</div>" +
      '<div class="row"><span>Effect</span>' + chips("effect", "data-effect", effects) + "</div>" +
      '<div class="row"><span>Distance</span>' + chips("dist", "data-dist", dists) + "</div>" +
      '<div class="row"><span>Search</span><input type="search" placeholder="e.g. credit, Dowling, white noise" aria-label="Search the ledger"> <span class="ledger-count" aria-live="polite"></span></div>';
    rows.forEach(function (r) {
      var g = r.getAttribute("data-grade");
      $$("td", r).forEach(function (td) { if (td.textContent.trim() === g) td.innerHTML = gradeChip(g); });
    });
    var state = { grade: null, effect: null, dist: null, q: "" };
    var attr = { grade: "data-grade", effect: "data-effect", dist: "data-dist" };
    var counter = $(".ledger-count", box);
    function apply() {
      var shown = 0;
      rows.forEach(function (r) {
        var ok = ["grade", "effect", "dist"].every(function (f) { return !state[f] || r.getAttribute(attr[f]) === state[f]; }) && (!state.q || r.textContent.toLowerCase().indexOf(state.q) >= 0);
        r.classList.toggle("hidden-row", !ok);
        if (ok) shown++;
      });
      counter.textContent = "Showing " + shown + " of " + rows.length + " links";
      $$(".chip", box).forEach(function (c) { c.setAttribute("aria-pressed", state[c.getAttribute("data-f")] === c.getAttribute("data-v") ? "true" : "false"); });
    }
    box.addEventListener("click", function (e) {
      var c = e.target.closest(".chip");
      if (!c) return;
      var f = c.getAttribute("data-f"), v = c.getAttribute("data-v");
      state[f] = state[f] === v ? null : v;
      apply();
    });
    $("input", box).addEventListener("input", function (e) { state.q = e.target.value.trim().toLowerCase(); apply(); });
    apply();
  };

  $$("[data-explore]").forEach(function (fig) {
    var kind = fig.getAttribute("data-explore");
    var box = fig.classList.contains("ledger-tools") ? fig : fig.querySelector(".explore-body");
    if (builders[kind]) {
      try { builders[kind](box); } catch (err) { box.innerHTML = "<p>This interactive figure could not be shown.</p>"; if (window.console) console.error(err); }
    }
  });
  panels.forEach(function (p) { p.querySelector(".spine").addEventListener("click", stopSound); });

  /* ------------------------------------------------------------ start */
  var start = location.hash.slice(1);
  if (start && document.getElementById(start)) goTo(start, { instant: true });
  else openPanel("cover", { instant: true, noScroll: true });
  /* ------------------------------------------------------------ highlights (the same block in every guided edition's script)
     The reader selects words in the text and picks a colour. Kept as "highlights:<slug>" when the reader makes one, each as
     its words and their place (section, paragraph, characters), so a new version keeps it where the words are unchanged and
     drops it otherwise, never misplaced. Marks are added at run time: the page's text is unchanged. A highlight copies with
     its citation, or as a link to the passage; the top bar exports them all as a .txt file in the reader's citation style
     ("cite-style") or as W3C Web Annotations (.jsonld). export.py checks that this block is the same in every edition. */
  (function () {
    var HL_KEY = "highlights:" + BM_KEY.slice("bookmark:".length), STYLE_KEY = "cite-style";
    var COLOURS = [["yellow", "Yellow"], ["green", "Green"], ["blue", "Blue"], ["pink", "Pink"]];
    var STYLES = [["apa", "APA (7th edition)"], ["chicago", "Chicago (18th edition, notes and bibliography)"], ["mla", "MLA (9th edition)"], ["harvard", "Harvard (Cite Them Right)"], ["bibtex", "BibTeX"]];
    /* the paragraphs that can be highlighted: those that can be bookmarked, and the cover's too (its abstract; author,
       6 December 2026: highlighting belongs to the whole guided edition). The cover's come last, so a highlight saved
       elsewhere keeps its place. */
    var coverParas = Array.prototype.slice.call(document.querySelectorAll("#cover .prose p, #cover .prose li")).filter(function (n) { return !n.closest("figure, table, nav, .explore, .cover-actions") && !(n.tagName === "LI" && n.querySelector("p")); });
    var paras = bmNodes.concat(coverParas), list = [], bar, pop, tool, menu, pending = null, popFor = null;
    var COPY_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 1.5h7.5A1.5 1.5 0 0 1 14 3v8.5h-1.5V3H5z"/><path d="M3.5 4.5h6A1.5 1.5 0 0 1 11 6v7.5A1.5 1.5 0 0 1 9.5 15h-6A1.5 1.5 0 0 1 2 13.5V6a1.5 1.5 0 0 1 1.5-1.5zm0 1.5v7.5h6V6z"/></svg>';
    var PEN_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.9 1.4l3.7 3.7-7.4 7.4H3.5V8.8z"/><path d="M1.5 14h13v1.5h-13z" opacity=".55"/></svg>';
    var LINK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.7 10.3a.75.75 0 0 1 0-1.06l3.54-3.54a.75.75 0 1 1 1.06 1.06l-3.54 3.54a.75.75 0 0 1-1.06 0z"/><path d="M8.2 3.6l1.3-1.3a3.25 3.25 0 0 1 4.6 4.6l-1.8 1.8a3.25 3.25 0 0 1-4.6 0 .75.75 0 0 1 1.06-1.06 1.75 1.75 0 0 0 2.48 0l1.8-1.8a1.75 1.75 0 0 0-2.48-2.48l-1.3 1.3A.75.75 0 0 1 8.2 3.6z"/><path d="M7.8 12.4l-1.3 1.3a3.25 3.25 0 0 1-4.6-4.6l1.8-1.8a3.25 3.25 0 0 1 4.6 0 .75.75 0 0 1-1.06 1.06 1.75 1.75 0 0 0-2.48 0l-1.8 1.8a1.75 1.75 0 0 0 2.48 2.48l1.3-1.3a.75.75 0 0 1 1.06 1.06z"/></svg>';
    function make(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; }
    function txt(s) { return document.createTextNode(s); }
    function panelOf(p) { return p.closest(".panel"); }
    function inSame(p) { var pa = panelOf(p); return paras.filter(function (n) { return panelOf(n) === pa; }); }
    function label(p) { var l = panelOf(p).querySelector(".spine-label"); return l ? l.textContent.replace(/\s+/g, " ").trim() : ""; }
    function save() { if (list.length) store.set(HL_KEY, JSON.stringify(list)); else store.del(HL_KEY); }

    /* ---- the citation: parsed from the page's own suggested citation (APA) and its citation_ meta tags */
    var REC = (function () {
      var meta = function (n) { var m = document.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute("content") : ""; };
      var c = CITE.replace(/\s+/g, " ").trim();
      var m = c.match(/^(.+?) \((\d{4})\)\. (.+?) \(([^()]*version [^()]*)\)\. (?:In (.+?) \(([^()]*)\)\. )?(.+?)\.(?: (https?:\/\/\S+))?$/);
      var name = meta("citation_author") || "Jazinski, Rodrigo", parts = name.split(/,\s*/);
      var canon = document.querySelector('link[rel="canonical"]'), d = (meta("citation_publication_date") || "").split("/");
      var r = { apa: c, family: parts[0], given: parts[1] || "", year: m ? m[2] : (d[0] || ""), month: +d[1] || 0, day: +d[2] || 0,
                title: m ? m[3] : meta("citation_title"), desc: m ? m[4] : "", container: m && m[5] ? m[5] : "", ctype: m && m[6] ? m[6] : "",
                publisher: m ? m[7] : "", link: m && m[8] ? m[8] : (canon ? canon.href : location.href), page: canon ? canon.href : location.href };
      var v = r.desc.match(/version ([^,)\s]+)/); r.version = v ? v[1] : "";
      r.type = r.desc.replace(/,?\s*version [^,)\s]+/, "").trim();   // "Working paper", "Dataset", "Toolkit" … ("" for a catalogue, whose type is the container's)
      r.doi = (r.link.match(/doi\.org\/(.+)$/) || [])[1] || "";
      return r;
    })();
    var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    var MLA_MON = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
    function today() { var t = new Date(); return t.getDate() + " " + MON[t.getMonth()] + " " + t.getFullYear(); }
    function sentence(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function where(h) {   // the place of a highlight: its section and paragraph(s)
      var ns = h.parts.map(function (p) { return p.n + 1; }), a = Math.min.apply(null, ns), b = Math.max.apply(null, ns);
      return { section: h.parts[0].label, para: a === b ? "para. " + a : "paras. " + a + "–" + b, mlaPara: a === b ? "par. " + a : "pars. " + a + "–" + b, n: a === b ? String(a) : a + "–" + b };
    }
    var R = REC, inits = R.given.split(/[\s-]+/).filter(Boolean).map(function (g) { return g.charAt(0) + "."; }).join(" ");
    var KEY = (R.family + R.year + (R.title.match(/[A-Za-z]+/) || ["x"])[0]).toLowerCase().replace(/[^a-z0-9]/g, "");
    var REF = {
      apa: R.apa,
      chicago: R.family + ", " + R.given + ". " + (R.container ? "“" + R.title + ".” In " + R.container + (R.ctype ? " (" + R.ctype.toLowerCase() + ")" : "") + ", version " + R.version
               : /^dataset$/i.test(R.type) ? "“" + R.title + "” (dataset). Version " + R.version : "“" + R.title + ".” " + (R.type ? sentence(R.type) + ", version " : "Version ") + R.version) +
               ". " + R.publisher + ", " + R.year + ". " + R.link + ".",   // as Taylor & Francis's CMOS models: the year only
      mla: R.family + ", " + R.given + ". " + (R.container ? "“" + R.title + ".” " + R.container + ", version " + R.version : R.title + ". Version " + R.version) +
           ", " + R.publisher + ", " + (R.day ? R.day + " " : "") + (R.month ? MLA_MON[R.month - 1] + " " : "") + R.year + ", " + R.link + ".",
      harvard: R.family + ", " + inits + " (" + R.year + ") " + R.title + ". " + (R.container ? "In: " + R.container + (R.ctype ? " (" + R.ctype + ")" : "") + ". " : "") +
               (R.type ? sentence(R.type) + ", version " : "Version ") + R.version + ". " + R.publisher + ". Available at: " + R.link + " (Accessed: " + today() + ").",
      bibtex: "@misc{" + KEY + ",\n  author = {" + R.family + ", " + R.given + "},\n  title = {{" + R.title + "}},\n  year = {" + R.year + "},\n" +
              (R.version ? "  version = {" + R.version + "},\n" : "") + "  publisher = {" + R.publisher + "},\n" + (R.doi ? "  doi = {" + R.doi + "},\n" : "") +
              "  url = {" + R.link + "},\n" + "  note = {" + (R.container ? "In: " + R.container + (R.ctype ? " (" + R.ctype + ")" : "") : sentence(R.type || "online")) + (R.version ? ", version " + R.version : "") + "}\n}"
    };
    function inText(style, h, first) {
      var w = where(h);
      if (style === "apa") return "(" + R.family + ", " + R.year + ", " + w.section + " section, " + w.para + ")";
      if (style === "harvard") return "(" + R.family + ", " + R.year + ")";
      if (style === "mla") return "(" + R.family + ")";
      if (style === "bibtex") return "\\cite[" + w.section + ", " + w.para + "]{" + KEY + "}";
      var short = R.title.split(":")[0];   // Chicago: a full note the first time, a short note after
      return first ? R.given + " " + R.family + ", “" + R.title + ",” " + (R.type ? R.type.toLowerCase() + ", " : "") + "version " + R.version + " (" + R.publisher + ", " + R.year + "), “" + w.section + ",” " + w.para + ", " + R.link + "."
                   : R.family + ", “" + short + ",” “" + w.section + ",” " + w.para + ".";
    }
    function style() { var s = store.get(STYLE_KEY); return STYLES.some(function (x) { return x[0] === s; }) ? s : "apa"; }
    function styleName(s) { return STYLES.filter(function (x) { return x[0] === s; })[0][1]; }
    function quoteOf(h) { return h.parts.map(function (p) { return p.t; }).join(" […] "); }
    function colourName(c) { return COLOURS.filter(function (x) { return x[0] === c; })[0][1]; }
    function oneText(h) {
      var s = style(), w = where(h);
      return "“" + quoteOf(h) + "”\n" + inText(s, h, true) + "\nLocation: " + w.section + ", paragraph " + w.n + "\n\n" + (s === "chicago" ? "Bibliography\n" : s === "mla" ? "Work Cited\n" : s === "bibtex" ? "" : "Reference\n") + REF[s] + "\n";
    }
    function allText() {
      var s = style(), out = [];
      out.push("Highlights from: " + R.title);
      out.push(R.page);
      out.push("Exported " + today() + " · Citation style: " + styleName(s));
      if (s !== "bibtex") out.push("Titles that the style sets in italics appear here as plain text.");
      out.push("");
      order().forEach(function (h, i) {
        var w = where(h);
        out.push((i + 1) + ". [" + colourName(h.c) + "] “" + quoteOf(h) + "”");
        out.push("   " + inText(s, h, i === 0));
        out.push("   Location: " + w.section + ", paragraph " + w.n);
        out.push("   Link: " + passageLink(h));
        out.push("");
      });
      out.push(s === "chicago" ? "Bibliography" : s === "mla" ? "Work Cited" : s === "bibtex" ? "BibTeX entry" : "Reference");
      out.push(REF[s]);
      return out.join("\n") + "\n";
    }
    function order() {   // in reading order
      return list.slice().sort(function (a, b) {
        var pa = paras.indexOf(nodeOf(a.parts[0])), pb = paras.indexOf(nodeOf(b.parts[0]));
        return pa - pb || a.parts[0].s - b.parts[0].s;
      });
    }
    function copy(text, btn) {
      var done = function () { if (!btn) return; btn.classList.add("hl-done"); setTimeout(function () { btn.classList.remove("hl-done"); }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { window.prompt("Copy", text); });
      else window.prompt("Copy", text);
    }
    function download(text, type, ext) {
      var blob = new Blob([text], { type: type }), a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = HL_KEY.slice("highlights:".length) + "-highlights" + ext;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }

    /* ---- a link to the passage: the section's id, so this page opens the section, then a text directive for the words
       (WICG, URL Fragment Text Directives: "#id:~:text=[prefix-,]start[,end][,-suffix]"). The words are widened to whole
       words; a long passage gives its first and last four; the words before and after are added only when the start also
       occurs elsewhere on the page, as browsers match case-insensitively across the whole page. */
    function around(p) {   // a part widened to whole words, with the words of its paragraph before and after it
      var n = nodeOf(p), full = n ? plain(n).replace(/\s/g, " ") : p.t, s = n ? p.s : 0, e = n ? p.e : full.length;
      while (s > 0 && full.charAt(s - 1) !== " ") s--;
      while (e < full.length && full.charAt(e) !== " ") e++;
      var words = function (x) { return x.split(" ").filter(Boolean); };
      return { words: words(full.slice(s, e)), before: words(full.slice(0, s)), after: words(full.slice(e)) };
    }
    function pageText() {
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (t) { return t.parentNode.closest("script, style, .bm, .hl-ui") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), out = [], t;
      while ((t = w.nextNode())) out.push(t.nodeValue);
      return out.join("").replace(/\s+/g, " ").toLowerCase();
    }
    function directive(s) { return encodeURIComponent(s).replace(/-/g, "%2D").replace(/,/g, "%2C"); }
    function passageLink(h) {
      var ps = h.parts.filter(function (p) { return p.panel === h.parts[0].panel; }), a = around(ps[0]), z = around(ps[ps.length - 1]);
      var start = a.words.join(" "), end = "";
      if (ps.length > 1 || a.words.length > 8) { start = a.words.slice(0, 4).join(" "); end = z.words.slice(-4).join(" "); }
      var text = pageText(), at = text.indexOf(start.toLowerCase()), once = at >= 0 && text.indexOf(start.toLowerCase(), at + 1) < 0;
      var prefix = once ? "" : a.before.slice(-3).join(" "), suffix = once ? "" : z.after.slice(0, 3).join(" ");
      return R.page.split("#")[0] + "#" + ps[0].panel + ":~:text=" + (prefix ? directive(prefix) + "-," : "") + directive(start) +
             (end ? "," + directive(end) : "") + (suffix ? ",-" + directive(suffix) : "");
    }

    /* ---- the same highlights as W3C Web Annotations (Web Annotation Data Model, Recommendation, 23 February 2017): one
       AnnotationCollection with its one page embedded, as in the model's Example 40. Each highlight is an Annotation with the
       motivation "highlighting" and one target per part: its section (a fragment selector, the section's id) refined by the
       quoted words with up to 32 characters either side. Ids are name-based UUIDs (version 5, URL namespace) made from the
       page's address and the highlight's own id, so they are the same in every export. Character positions are left out: the
       model counts code points in the whole text, the page counts code units within a paragraph. The two addresses below are
       identifiers the model requires in the file; nothing is fetched from them. */
    var ANNO_CONTEXT = "http://www.w3.org/ns/anno.jsonld", HTML_FRAGMENT = "http://tools.ietf.org/rfc/rfc3236";
    var SWATCH = { yellow: "rgba(255, 213, 0, .42)", green: "rgba(72, 196, 110, .32)", blue: "rgba(70, 150, 255, .28)", pink: "rgba(255, 95, 170, .28)" };
    function rol(x, n) { return x << n | x >>> (32 - n); }
    function sha1(m) {   // FIPS 180-4; m and the result are arrays of bytes
      var bits = m.length * 8, H = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0], w = [], i, j, t;
      m = m.concat([0x80]); while (m.length % 64 !== 56) m.push(0);
      for (i = 7; i >= 0; i--) m.push(i > 3 ? 0 : bits >>> (i * 8) & 255);
      for (i = 0; i < m.length; i += 64) {
        for (j = 0; j < 80; j++) w[j] = j < 16 ? m[i + 4 * j] << 24 | m[i + 4 * j + 1] << 16 | m[i + 4 * j + 2] << 8 | m[i + 4 * j + 3] : rol(w[j - 3] ^ w[j - 8] ^ w[j - 14] ^ w[j - 16], 1);
        var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4];
        for (j = 0; j < 80; j++) {
          t = rol(a, 5) + (j < 20 ? b & c | ~b & d : j < 40 ? b ^ c ^ d : j < 60 ? b & c | b & d | c & d : b ^ c ^ d) + e + w[j] +
              (j < 20 ? 0x5A827999 : j < 40 ? 0x6ED9EBA1 : j < 60 ? 0x8F1BBCDC : 0xCA62C1D6) | 0;
          e = d; d = c; c = rol(b, 30); b = a; a = t;
        }
        H = [H[0] + a | 0, H[1] + b | 0, H[2] + c | 0, H[3] + d | 0, H[4] + e | 0];
      }
      var out = []; H.forEach(function (x) { out.push(x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255); }); return out;
    }
    function uuid5(name, ns) {   // RFC 9562, version 5; the URL namespace unless another is given
      var hex = (ns || "6ba7b811-9dad-11d1-80b4-00c04fd430c8").replace(/-/g, ""), bytes = [];
      for (var i = 0; i < 32; i += 2) bytes.push(parseInt(hex.substr(i, 2), 16));
      var u = sha1(bytes.concat(Array.prototype.slice.call(new TextEncoder().encode(name)))).slice(0, 16);
      u[6] = u[6] & 0x0f | 0x50; u[8] = u[8] & 0x3f | 0x80;
      var s = u.map(function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join("");
      return s.slice(0, 8) + "-" + s.slice(8, 12) + "-" + s.slice(12, 16) + "-" + s.slice(16, 20) + "-" + s.slice(20);
    }
    function annotations() {
      var page = R.page.split("#")[0], hs = order();
      var items = hs.map(function (h) {
        return { id: "urn:uuid:" + uuid5(page + "#" + h.id), type: "Annotation", motivation: "highlighting",
          stylesheet: { type: "CssStylesheet", value: ".hl-" + h.c + " { background-color: " + SWATCH[h.c] + "; }" },
          target: h.parts.map(function (p) {
            var n = nodeOf(p), full = n ? plain(n) : "", q = { type: "TextQuoteSelector", exact: p.t };
            var pre = full.slice(Math.max(0, p.s - 32), p.s).replace(/\s+/g, " "), post = full.slice(p.e, p.e + 32).replace(/\s+/g, " ");
            if (pre) q.prefix = pre; if (post) q.suffix = post;
            return { source: page, styleClass: "hl-" + h.c, selector: { type: "FragmentSelector", conformsTo: HTML_FRAGMENT, value: p.panel, refinedBy: q } };
          }) };
      });
      var id = "urn:uuid:" + uuid5(page + "#highlights:" + hs.map(function (h) { return h.id; }).join(","));
      return { "@context": ANNO_CONTEXT, id: id, type: "AnnotationCollection", label: "Highlights from: " + R.title, total: items.length,
               first: { id: "urn:uuid:" + uuid5(id + "#page-1"), type: "AnnotationPage", startIndex: 0, items: items } };
    }

    /* ---- marks in the text */
    function nodeOf(p) {
      var pa = document.getElementById(p.panel), ns = pa ? paras.filter(function (n) { return panelOf(n) === pa; }) : [];
      return ns[p.n] || null;
    }
    function texts(node) {
      var w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, { acceptNode: function (t) { return t.parentNode.closest(".bm, .hl-ui") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), out = [], t;
      while ((t = w.nextNode())) out.push(t);
      return out;
    }
    function plain(node) { return texts(node).map(function (t) { return t.nodeValue; }).join(""); }
    function wrap(node, s, e, h) {
      var pos = 0;
      texts(node).forEach(function (t) {
        var a = pos, b = pos + t.nodeValue.length; pos = b;
        if (b <= s || a >= e) return;
        var from = Math.max(s, a) - a, to = Math.min(e, b) - a;
        if (to < t.nodeValue.length) t.splitText(to);
        var mid = from > 0 ? t.splitText(from) : t;
        var mk = make("mark", "hl hl-" + h.c); mk.setAttribute("data-hl", h.id);
        mid.parentNode.insertBefore(mk, mid); mk.appendChild(mid);
      });
    }
    function unwrap(id) {
      Array.prototype.slice.call(document.querySelectorAll('mark.hl[data-hl="' + id + '"]')).forEach(function (mk) {
        var par = mk.parentNode;
        while (mk.firstChild) par.insertBefore(mk.firstChild, mk);
        par.removeChild(mk); par.normalize();
      });
    }
    function paint(h) { h.parts.forEach(function (p) { var n = nodeOf(p); if (n) wrap(n, p.s, p.e, h); }); }
    function recolour(h) { Array.prototype.slice.call(document.querySelectorAll('mark.hl[data-hl="' + h.id + '"]')).forEach(function (mk) { mk.className = "hl hl-" + h.c; }); }
    function overlaps(a, b) { return a.parts.some(function (p) { return b.parts.some(function (q) { return p.panel === q.panel && p.n === q.n && p.s < q.e && q.s < p.e; }); }); }
    function add(parts, c) {
      var h = { id: "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), c: c, parts: parts };
      list.filter(function (o) { return overlaps(o, h); }).forEach(remove);   // a new highlight takes the place of any it covers
      list.push(h); paint(h); save(); refresh();
      return h;
    }
    function remove(h) { unwrap(h.id); list = list.filter(function (o) { return o !== h; }); }
    function find(id) { return list.filter(function (h) { return h.id === id; })[0]; }

    /* ---- the selection: one part per paragraph it touches, trimmed of spaces */
    function partsOf(range) {
      var out = [];
      paras.forEach(function (n) {
        if (!range.intersectsNode(n)) return;
        var full = plain(n), s = 0, e = full.length;
        if (n.contains(range.startContainer)) { var r1 = document.createRange(); r1.setStart(n, 0); r1.setEnd(range.startContainer, range.startOffset); s = textLen(r1, n); }
        if (n.contains(range.endContainer)) { var r2 = document.createRange(); r2.setStart(n, 0); r2.setEnd(range.endContainer, range.endOffset); e = textLen(r2, n); }
        while (s < e && /\s/.test(full.charAt(s))) s++;
        while (e > s && /\s/.test(full.charAt(e - 1))) e--;
        if (e - s < 1) return;
        var pa = panelOf(n);
        out.push({ panel: pa.id, n: inSame(n).indexOf(n), s: s, e: e, t: full.slice(s, e).replace(/\s+/g, " "), label: label(n) });
      });
      return out;
    }
    function textLen(r, n) {   // characters of the paragraph's own text before a point (the ribbon and the highlight controls left out)
      var frag = r.cloneContents(), drop = frag.querySelectorAll ? frag.querySelectorAll(".bm, .hl-ui") : [];
      Array.prototype.forEach.call(drop, function (d) { d.parentNode.removeChild(d); });
      return frag.textContent.length;
    }

    /* ---- the colour bar over a selection */
    bar = make("div", "hl-ui hl-bar");
    bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Highlight the selected text");
    COLOURS.forEach(function (c) {
      var b = make("button", "hl-sw hl-" + c[0]); b.type = "button"; b.setAttribute("data-c", c[0]);
      b.setAttribute("aria-label", "Highlight " + c[1].toLowerCase()); b.title = "Highlight: " + c[1].toLowerCase();
      bar.appendChild(b);
    });
    bar.hidden = true; document.body.appendChild(bar);
    bar.addEventListener("mousedown", function (e) { e.preventDefault(); });   // keep the selection
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-c]"); if (!b || !pending) return;
      add(pending, b.getAttribute("data-c"));
      pending = null; bar.hidden = true;
      var sel = window.getSelection(); if (sel) sel.removeAllRanges();
    });
    var coarse = window.matchMedia("(pointer: coarse)").matches, selTimer;
    function onSelect() {
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) { bar.hidden = true; pending = null; return; }
      var range = sel.getRangeAt(0), parts = partsOf(range);
      if (!parts.length) { bar.hidden = true; pending = null; return; }
      pending = parts; hidePop();
      var rect = range.getBoundingClientRect(), rs = range.getClientRects(), last = rs.length ? rs[rs.length - 1] : rect;
      bar.hidden = false;
      var bw = bar.offsetWidth, bh = bar.offsetHeight, x, y;
      if (coarse) { x = last.right - bw / 2; y = last.bottom + 10; }   // under the selection: the phone's own menu sits above it
      else { x = rect.left + rect.width / 2 - bw / 2; y = rect.top - bh - 8; if (y < 56) y = rect.bottom + 8; }
      bar.style.left = Math.max(8, Math.min(window.innerWidth - bw - 8, x)) + "px";
      bar.style.top = Math.max(8, Math.min(window.innerHeight - bh - 8, y)) + "px";
    }
    document.addEventListener("selectionchange", function () { clearTimeout(selTimer); selTimer = setTimeout(onSelect, coarse ? 350 : 120); });
    /* the controls sit over the screen, not the page: a scroll (of the window or of a section) moves the bar with its text */
    addEventListener("scroll", function (e) { if (e.target.closest && e.target.closest(".hl-menu")) return; if (!bar.hidden) onSelect(); if (popFor) hidePop(); }, true);

    /* ---- over a highlight: copy it with its citation, change its colour, or remove it */
    pop = make("div", "hl-ui hl-pop");
    pop.setAttribute("role", "group"); pop.setAttribute("aria-label", "Highlight");
    var cp = make("button", "hl-copy", COPY_SVG); cp.type = "button"; cp.setAttribute("aria-label", "Copy with citation"); cp.title = "Copy with citation";
    pop.appendChild(cp);
    var ln = make("button", "hl-link", LINK_SVG); ln.type = "button"; ln.setAttribute("aria-label", "Copy link to this passage"); ln.title = "Copy link to this passage";
    pop.appendChild(ln);
    COLOURS.forEach(function (c) {
      var b = make("button", "hl-sw hl-sm hl-" + c[0]); b.type = "button"; b.setAttribute("data-c", c[0]);
      b.setAttribute("aria-label", "Change to " + c[1].toLowerCase()); b.title = c[1];
      pop.appendChild(b);
    });
    var rm = make("button", "hl-rm", "×"); rm.type = "button"; rm.setAttribute("aria-label", "Remove highlight"); rm.title = "Remove highlight";
    pop.appendChild(rm);
    pop.hidden = true; document.body.appendChild(pop);
    var hideTimer;
    function showPop(mk) {
      var h = find(mk.getAttribute("data-hl")); if (!h) return;
      clearTimeout(hideTimer);
      popFor = h;
      Array.prototype.forEach.call(pop.querySelectorAll("[data-c]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-c") === h.c ? "true" : "false"); });
      pop.hidden = false;
      var r = mk.getClientRects()[0] || mk.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
      var x = r.left, y = r.top - ph - 4;
      if (y < 56) y = r.bottom + 4;
      pop.style.left = Math.max(8, Math.min(window.innerWidth - pw - 8, x)) + "px";
      pop.style.top = y + "px";
    }
    function hidePop() { pop.hidden = true; popFor = null; }
    document.addEventListener("mouseover", function (e) {
      if (coarse) return;
      var mk = e.target.closest && e.target.closest("mark.hl");
      if (mk && bar.hidden) showPop(mk);
      else if (e.target.closest && e.target.closest(".hl-pop")) clearTimeout(hideTimer);
      else if (!pop.hidden) { clearTimeout(hideTimer); hideTimer = setTimeout(hidePop, 400); }
    });
    document.addEventListener("click", function (e) {
      var mk = e.target.closest("mark.hl");
      if (mk && !e.target.closest("a, button")) {
        var sel = window.getSelection(); if (sel && !sel.isCollapsed) return;
        showPop(mk); return;
      }
      if (!e.target.closest(".hl-pop")) hidePop();
    });
    pop.addEventListener("click", function (e) {
      var h = popFor; if (!h) return;
      if (e.target.closest(".hl-copy")) { copy(oneText(h), cp); return; }
      if (e.target.closest(".hl-link")) { copy(passageLink(h), ln); return; }
      if (e.target.closest(".hl-rm")) { remove(h); save(); refresh(); hidePop(); return; }
      var b = e.target.closest("[data-c]");
      if (b) { h.c = b.getAttribute("data-c"); recolour(h); save(); showPop(document.querySelector('mark.hl[data-hl="' + h.id + '"]')); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { hidePop(); bar.hidden = true; closeMenu(); } });

    /* ---- the top bar: shown when this page has highlights; export them all, choose the style, or forget them */
    var theme = document.querySelector("[data-theme-toggle]");
    tool = make("button", (theme ? theme.className + " " : "") + "hl-tool", PEN_SVG + '<span class="hl-count"></span>');
    tool.type = "button"; tool.setAttribute("aria-haspopup", "true"); tool.setAttribute("aria-expanded", "false");
    tool.hidden = true;
    if (theme) theme.parentNode.insertBefore(tool, theme);
    menu = make("div", "hl-ui hl-menu");
    menu.setAttribute("role", "dialog"); menu.setAttribute("aria-label", "Your highlights");
    menu.hidden = true; document.body.appendChild(menu);
    function refresh() {
      tool.hidden = !list.length;
      tool.querySelector(".hl-count").textContent = list.length;
      tool.setAttribute("aria-label", "Your highlights (" + list.length + ")"); tool.title = "Your highlights: export, citation style";
      if (!list.length) closeMenu(); else if (!menu.hidden) fillMenu();
    }
    function fillMenu() {
      var s = style();
      menu.innerHTML = "";
      menu.appendChild(make("p", "hl-menu-h", "Your highlights <span>" + list.length + "</span>"));
      var fs = make("fieldset", "hl-styles"); fs.appendChild(make("legend", "", "Citation style"));
      STYLES.forEach(function (x) {
        var lab = make("label"), r = make("input"); r.type = "radio"; r.name = "hl-style"; r.value = x[0]; r.checked = x[0] === s;
        lab.appendChild(r); lab.appendChild(txt(" " + x[1])); fs.appendChild(lab);
      });
      menu.appendChild(fs);
      var ex = make("button", "hl-act hl-export", "Export as .txt"); ex.type = "button"; menu.appendChild(ex);
      var ja = make("button", "hl-act hl-jsonld", "Export as Web Annotation (.jsonld)"); ja.type = "button"; ja.setAttribute("aria-describedby", "hl-jsonld-hint"); menu.appendChild(ja);
      var hint = make("p", "hl-hint", "Citation style does not apply."); hint.id = "hl-jsonld-hint"; menu.appendChild(hint);
      var cpa = make("button", "hl-act hl-copyall", "Copy all"); cpa.type = "button"; menu.appendChild(cpa);
      var fg = make("button", "hl-act hl-forget", "Forget my highlights"); fg.type = "button"; menu.appendChild(fg);
      menu.appendChild(make("p", "hl-note", "Kept in this browser only. Select words in the text to add more."));
    }
    function openMenu() {
      fillMenu(); menu.hidden = false; tool.setAttribute("aria-expanded", "true");
      var r = tool.getBoundingClientRect(), mw = menu.offsetWidth;
      menu.style.left = Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw)) + "px";
      menu.style.top = r.bottom + 6 + "px";
      var f = menu.querySelector("input:checked"); if (f) f.focus();
    }
    function closeMenu() { if (!menu || menu.hidden) return; menu.hidden = true; tool.setAttribute("aria-expanded", "false"); }
    tool.addEventListener("click", function () { if (menu.hidden) openMenu(); else closeMenu(); });
    document.addEventListener("click", function (e) { if (!menu.hidden && !e.target.closest(".hl-menu, .hl-tool")) closeMenu(); });
    menu.addEventListener("change", function (e) { if (e.target.name === "hl-style") store.set(STYLE_KEY, e.target.value); });
    menu.addEventListener("click", function (e) {
      if (e.target.closest(".hl-export")) download(allText(), "text/plain;charset=utf-8", ".txt");
      else if (e.target.closest(".hl-jsonld")) download(JSON.stringify(annotations(), null, 2) + "\n", 'application/ld+json;profile="' + ANNO_CONTEXT + '"', ".jsonld");
      else if (e.target.closest(".hl-copyall")) copy(allText(), e.target.closest(".hl-copyall"));
      else if (e.target.closest(".hl-forget")) {
        var b = e.target.closest(".hl-forget");
        if (!b.classList.contains("hl-sure")) { b.classList.add("hl-sure"); b.textContent = "Forget all " + list.length + "? Press again"; return; }
        list.slice().forEach(remove); save(); refresh();
      }
    });

    /* ---- what was kept: each part where its words still are (its paragraph, or elsewhere in its section), or dropped */
    (function () {
      var kept;
      try { kept = JSON.parse(store.get(HL_KEY) || "[]"); } catch (err) { kept = []; }
      if (!Array.isArray(kept)) kept = [];
      var changed = false;
      kept.forEach(function (h) {
        var ok = h && h.parts && h.parts.length && h.parts.every(function (p) {
          var n = nodeOf(p), full = n ? plain(n) : "";
          if (n && full.slice(p.s, p.e).replace(/\s+/g, " ") === p.t) return true;
          var pa = document.getElementById(p.panel), ns = pa ? paras.filter(function (q) { return panelOf(q) === pa; }) : [];
          for (var i = 0; i < ns.length; i++) {
            var f = plain(ns[i]), at = f.replace(/\s+/g, " ") === f ? f.indexOf(p.t) : -1;
            if (at >= 0) { p.n = i; p.s = at; p.e = at + p.t.length; p.label = label(ns[i]); changed = true; return true; }
          }
          return false;
        });
        if (ok && COLOURS.some(function (c) { return c[0] === h.c; })) { list.push(h); paint(h); } else changed = true;
      });
      if (changed) save();
      refresh();
    })();
  })();
  /* ------------------------------------------------------------ end of the highlights block */

  narrow.addEventListener("change", function () { if (current) openPanel(current.id, { keepScroll: true, noScroll: true }); });
})();
