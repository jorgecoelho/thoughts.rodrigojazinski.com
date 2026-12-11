/* Cognitive effects at the interfaces — web edition 1.0.0
   Plain JavaScript, no dependencies. Works from file:// and any static host.
   Without this script the page reads as one continuous essay. */
(function () {
  "use strict";

  var D = JSON.parse(document.getElementById("essay-data").textContent);
  var CITE = document.getElementById("essay-cite").textContent;
  var panels = Array.prototype.slice.call(document.querySelectorAll(".panel"));
  var ids = panels.map(function (p) { return p.id; });
  var narrow = window.matchMedia("(max-width: 899px)");
  var pop = document.getElementById("popover");
  var bar = document.querySelector(".progress span");
  var current = null;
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
      document.title = (id === "cover" ? "" : p.querySelector(".spine-label").textContent + " — ") + "Cognitive effects at the interfaces";
    }
    if (narrow.matches && !opts.noScroll) {
      p.scrollIntoView({ block: "start", behavior: opts.instant ? "auto" : "smooth" });
    } else if (!narrow.matches && !opts.noShelfScroll) {
      var shelf = document.getElementById("shelf");
      var left = p.offsetLeft - Math.max(0, (ids.indexOf(id) - 1)) * 0;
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
    if (a.classList.contains("cite") && !a.classList.contains("demo")) {
      e.preventDefault();
      showCite(a);
      return;
    }
    if (a.classList.contains("claim")) {
      e.preventDefault();
      showClaim(a, a.getAttribute("data-claim"));
      return;
    }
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
      '<a href="#ref-' + key + '" data-close>In the references</a></div>' +
      '<div class="pop-note">' + escHtml(search ? "No verified open link was found for this work." : "Link: " + r.note + ".") + "</div>");
  }

  function gradeChip(g) { return '<span class="grade grade-' + g + '">' + g + "</span>"; }

  function showClaim(a, id) {
    var c = D.claims[id];
    if (!c) return;
    showPop(a,
      '<div class="pop-kind">Ledger claim ' + id + "</div>" +
      '<div class="pop-entry">' + escHtml(c.claim) + "</div>" +
      '<p style="margin:.6rem 0 0">' + gradeChip(c.grade) + ' <span style="color:var(--muted)">Mechanism: ' + escHtml(c.mechanism) + " · " + escHtml(c.status) + "</span></p>" +
      '<div class="pop-actions"><a class="primary" href="#claim-' + id + '">See it in the ledger →</a></div>');
  }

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
  pop.addEventListener("click", function (e) { if (e.target.closest("a[href^='#']")) hidePop(); });

  /* ------------------------------------------------------------ audio */
  var playing = null;
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".say");
    if (!b) return;
    e.preventDefault();
    var item = D.audio[b.getAttribute("data-audio")];
    if (!item) return;
    if (playing) { playing.audio.pause(); playing.btn.classList.remove("playing"); }
    var audio = new Audio(item.file);
    playing = { audio: audio, btn: b };
    b.classList.add("playing");
    audio.addEventListener("ended", function () { b.classList.remove("playing"); });
    audio.addEventListener("error", function () { b.classList.remove("playing"); b.title = "Recording unavailable"; });
    audio.play().catch(function () { b.classList.remove("playing"); });
  });

  /* ------------------------------------------------------------ settings, citation */
  var themeBtn = $("[data-theme-toggle]");
  themeBtn.addEventListener("click", function () {
    var root = document.documentElement;
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    store.set("cei-theme", root.dataset.theme);
    store.set("site-theme", root.dataset.theme);   // one choice for the whole site: the index, things.html and every guided edition
  });
  $("[data-size-toggle]").addEventListener("click", function () {
    var root = document.documentElement;
    var next = { "": "l", l: "xl", xl: "" }[root.dataset.size || ""];
    if (next) root.dataset.size = next; else delete root.dataset.size;
    store.set("cei-size", next);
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
  var BM_KEY = "bookmark:cognitive-effects-at-the-interfaces";
  store.del("cei-last");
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

  /* ------------------------------------------------------------ explorables */
  var builders = {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Figure 1: the chain */
  builders.chain = function (box) {
    var C = D.chain;
    var W = 900, H = 470, colX = [40, 335, 630], bw = 230, bh = 40;
    var ys = function (n) { var top = 92, span = 330; return Array.apply(null, Array(n)).map(function (_, i) { return top + (n === 1 ? 0 : i * span / (n - 1)); }); };
    var cols = [
      { key: "level", head: "LEVEL", sub: "where the feature lives", items: C.levels.map(function (l) { return l.name; }) },
      { key: "mech", head: "CANDIDATE MECHANISM", sub: "how it might act", items: C.mechanisms.map(function (m) { return m.name; }) },
      { key: "out", head: "OUTCOME", sub: "what is affected", items: C.outcomes.map(function (o, i) { return (i + 1) + ". " + o.name; }) }
    ];
    var svg = ['<svg class="chain-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Figure 1: five levels, six candidate mechanisms, five outcomes">'];
    var pos = cols.map(function (c) { return ys(c.items.length); });
    for (var a = 0; a < 2; a++) {
      pos[a].forEach(function (y1, i) {
        pos[a + 1].forEach(function (y2, j) {
          svg.push('<line class="edge" data-from="' + a + "-" + i + '" data-to="' + (a + 1) + "-" + j + '" x1="' + (colX[a] + bw) + '" y1="' + y1 + '" x2="' + colX[a + 1] + '" y2="' + y2 + '"/>');
        });
      });
    }
    cols.forEach(function (c, ci) {
      svg.push('<text class="colhead" x="' + colX[ci] + '" y="38">' + c.head + '</text><text class="colsub" x="' + colX[ci] + '" y="58">' + c.sub + "</text>");
      c.items.forEach(function (name, i) {
        var y = pos[ci][i];
        svg.push('<g class="node" tabindex="0" role="button" data-node="' + ci + "-" + i + '" aria-label="' + escHtml(name) + '"><rect x="' + colX[ci] + '" y="' + (y - bh / 2) + '" width="' + bw + '" height="' + bh + '" rx="6"/><text x="' + (colX[ci] + 14) + '" y="' + (y + 4.5) + '">' + escHtml(name) + "</text></g>");
      });
    });
    svg.push("</svg>");
    box.innerHTML = svg.join("") + '<div class="chain-detail" aria-live="polite"></div>';
    var detail = box.querySelector(".chain-detail");
    var nodes = $$(".node", box), edges = $$(".edge", box);

    function highlight(on, edgeTest) {
      nodes.forEach(function (n) { n.classList.toggle("on", on.indexOf(n.getAttribute("data-node")) >= 0); });
      edges.forEach(function (e) { e.classList.toggle("on", edgeTest(e.getAttribute("data-from"), e.getAttribute("data-to"))); });
    }
    function select(key) {
      var ci = +key.split("-")[0], i = +key.split("-")[1];
      if (ci === 1) {
        var m = C.mechanisms[i];
        highlight([key], function (f, t) { return t === key || f === key; });
        var name = m.name.toLowerCase();
        var claims = Object.keys(D.claims).filter(function (id) { return D.claims[id].mechanism.toLowerCase().indexOf(name) >= 0; });
        detail.innerHTML = "<h4>" + escHtml(m.name) + "</h4><p>" + escHtml(m.means) + ". Example: " + escHtml(m.example) + ".</p>" +
          (claims.length ? "<p>" + claims.length + " ledger claim" + (claims.length > 1 ? "s" : "") + " name this mechanism:</p><ul>" + claims.map(function (id) {
            var c = D.claims[id];
            return '<li><a class="claim" href="#claim-' + id + '" data-claim="' + id + '">' + id + "</a> " + gradeChip(c.grade) + " <span>" + escHtml(c.claim) + "</span></li>";
          }).join("") + "</ul>" : "<p>No ledger claim names this mechanism.</p>");
      } else if (ci === 0) {
        var l = C.levels[i];
        highlight([key], function (f) { return f === key; });
        detail.innerHTML = "<h4>" + escHtml(l.name) + "</h4><p><strong>What varies:</strong> " + escHtml(l.varies) + ".</p><p><strong>Examples from the sample:</strong> " + escHtml(l.examples.replace(/\*/g, "")) + ".</p>";
      } else {
        var o = C.outcomes[i];
        highlight([key], function (f, t) { return t === key; });
        detail.innerHTML = "<h4>" + escHtml(o.name) + "</h4><p>" + escHtml(o.means.replace(/\*/g, "")) + "</p>";
      }
    }
    function bestPath() {
      highlight(["0-0", "1-3", "2-1"], function (f, t) { return (f === "0-0" && t === "1-3") || (f === "1-3" && t === "2-1"); });
      detail.innerHTML = "<h4>The best-evidenced path</h4><p>Number-word inversion (numeral lexicon) acts through <strong>alignment</strong> on <strong>formalisation</strong>: children writing numbers from dictation make order-specific transcoding errors (claim <a class=\"claim\" href=\"#claim-A2\" data-claim=\"A2\">A2</a>, Strong). Choose any box to explore.</p>";
    }
    nodes.forEach(function (n) {
      n.addEventListener("click", function () { select(n.getAttribute("data-node")); });
      n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(n.getAttribute("data-node")); } });
    });
    bestPath();
  };

  /* Table A: the anatomy of four numbers */
  builders.anatomy = function (box) {
    var nums = ["11", "35", "53", "97"];
    var audioFor = { "English|11": ["en-us-eleven", "en-au-eleven"], "Turkish|11": ["tr-on-bir"], "Turkish|35": ["tr-otuz"], "Basque|11": ["eu-hamaika"] };
    function order(lang, n) {
      var L = lang.toLowerCase();
      if (/traditional/.test(L)) return { tag: "units first, base twenty", cls: "reversed", first: -1 };
      if (/basque/.test(L)) return n === "11" ? { tag: "opaque word", cls: "other", first: -1 } : { tag: "base twenty", cls: "other", first: -1 };
      if (/arabic/.test(L)) return { tag: "units first", cls: "reversed", first: 1 };
      if (/english/.test(L)) return n === "11" ? { tag: "opaque word", cls: "other", first: -1 } : { tag: "tens first", cls: "aligned", first: 0 };
      if (/russian/.test(L)) return n === "11" ? { tag: "units first (teen)", cls: "reversed", first: 1 } : { tag: "tens first", cls: "aligned", first: 0 };
      return { tag: "tens first", cls: "aligned", first: 0 };
    }
    box.innerHTML = '<div class="seg" role="group" aria-label="Choose a number">' + nums.map(function (n) { return '<button type="button" data-n="' + n + '">' + n + "</button>"; }).join("") +
      '</div><button type="button" class="anat-dictate">Dictate <span aria-hidden="true">▶</span></button><div class="anat-grid"></div><p class="anat-legend">Highlighted digit: the part of the written number that the spoken form says first. Base-twenty forms do not map onto the written tens and units, so no digit is highlighted. <strong>Dictate</strong> writes each number down in the order it is heard.</p>';
    var grid = box.querySelector(".anat-grid"), shown = "35", timers = [];
    function render(n) {
      shown = n;
      $$(".seg button", box).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-n") === n ? "true" : "false"); });
      grid.innerHTML = D.anatomy.map(function (row) {
        var f = row.forms[n] || { form: "", gloss: "" };
        var o = order(row.language, n);
        var digits = n.split("").map(function (d, i) { return '<span class="' + (i === o.first ? "first" : "") + '">' + d + "</span>"; }).join("");
        var key = (row.language.indexOf("English") === 0 ? "English" : row.language.split(",")[0]) + "|" + n;
        var aud = (audioFor[key] || []).map(function (id) {
          var it = D.audio[id];
          return it ? '<button class="say" type="button" data-audio="' + id + '" aria-label="Play ' + escHtml(it.label) + '" title="' + escHtml(it.label) + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6h2.5L9 3v10L5.5 10H3z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.6 3.8a6 6 0 0 1 0 8.4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>' : "";
        }).join("");
        var gloss = f.gloss.replace(/^"/, "\u201c").replace(/"$/, "\u201d").replace(/" /g, "\u201d ").replace(/ "/g, " \u201c");
        return '<div class="anat-card"><div class="anat-lang">' + escHtml(row.language) + '</div><div class="anat-form">' + escHtml(f.form) + aud + '</div><div class="anat-gloss">' + escHtml(gloss) +
          '</div><div class="anat-order"><span class="digits" aria-label="digits" data-first="' + o.first + '">' + digits + '</span><span class="anat-tag tag-' + o.cls + '">' + o.tag + "</span></div></div>";
      }).join("");
    }
    /* Dictation: the digit heard first is written first. Tens-first forms fill left to right,
       units-first forms right to left; opaque and base-twenty forms arrive whole. */
    function dictate() {
      timers.forEach(clearTimeout); timers = [];
      render(shown);
      var fast = reduce.matches, t1 = fast ? 0 : 500, t2 = fast ? 0 : 1250;
      $$(".digits", grid).forEach(function (d, k) {
        var spans = $$("span", d), first = +d.getAttribute("data-first");
        spans.forEach(function (sp) { sp.classList.add("wait"); });
        var show = function (sp, cls) { sp.classList.remove("wait"); sp.classList.add(cls); };
        var lag = fast ? 0 : k * 60;
        if (first < 0) timers.push(setTimeout(function () { spans.forEach(function (sp) { show(sp, "land-whole"); }); }, t2 + lag));
        else {
          timers.push(setTimeout(function () { show(spans[first], "land"); }, t1 + lag));
          timers.push(setTimeout(function () { show(spans[1 - first], "land"); }, t2 + lag));
        }
      });
    }
    box.querySelector(".anat-dictate").addEventListener("click", dictate);
    box.querySelector(".seg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { timers.forEach(clearTimeout); render(b.getAttribute("data-n")); } });
    render("35");
  };

  /* Russian: noun form after a numeral */
  builders.russian = function (box) {
    var forms = { 1: ["стол", "nominative singular", "f1"], 2: ["стола", "genitive singular", "f2"], 3: ["столов", "genitive plural", "f3"] };
    function cls(n) {
      var t = n % 100, u = n % 10;
      if (t >= 11 && t <= 14) return 3;
      if (u === 1) return 1;
      if (u >= 2 && u <= 4) return 2;
      return 3;
    }
    function why(n) {
      var t = n % 100, u = n % 10;
      if (t >= 11 && t <= 14) return "The last two digits are " + t + ", one of the exceptions 11 to 14, so the noun takes the third form.";
      return "The remainder after dividing by ten (n mod 10) is " + u + ". " + (u === 1 ? "A last digit of 1 takes the first form." : u >= 2 && u <= 4 ? "A last digit of 2 to 4 takes the second form." : "A last digit of 0 or 5 to 9 takes the third form.");
    }
    var strip = "";
    for (var i = 0; i <= 31; i++) strip += '<button type="button" class="f' + cls(i) + '" data-n="' + i + '">' + i + "</button>";
    [101, 111, 112, 121, 214, 222].forEach(function (k) { strip += '<button type="button" class="f' + cls(k) + '" data-n="' + k + '">' + k + "</button>"; });
    box.innerHTML = '<div class="ru-top"><label class="ru-input">Number <button type="button" data-d="-1" aria-label="One less">−</button><input type="number" min="0" max="9999" value="21" aria-label="Number"><button type="button" data-d="1" aria-label="One more">+</button></label>' +
      '<div class="ru-out" aria-live="polite"></div></div><p class="ru-why"></p><div class="ru-strip"></div><div class="ru-legend">' +
      [1, 2, 3].map(function (k) { return '<span><i class="f' + k + '"></i>' + forms[k][0] + " · " + forms[k][1] + "</span>"; }).join("") + "</div>";
    box.querySelector(".ru-strip").innerHTML = strip;
    var input = box.querySelector("input"), out = box.querySelector(".ru-out"), w = box.querySelector(".ru-why");
    function render() {
      var n = Math.max(0, Math.min(9999, parseInt(input.value, 10) || 0));
      var f = forms[cls(n)];
      out.innerHTML = n + ' <span class="noun">' + f[0] + "</span>";
      w.textContent = why(n) + " (" + f[1] + ")";
      $$(".ru-strip button", box).forEach(function (b) { b.classList.toggle("on", +b.getAttribute("data-n") === n); });
    }
    input.addEventListener("input", render);
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-d")) input.value = Math.max(0, (parseInt(input.value, 10) || 0) + +b.getAttribute("data-d"));
      else if (b.hasAttribute("data-n")) input.value = b.getAttribute("data-n");
      render();
    });
    render();
  };

  /* Quantifier scope: the raffle */
  builders.scope = function (box) {
    var person = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z"/></svg>';
    var readings = {
      a: { nums: [7, 7, 7, 7, 7], label: "(2a) one shared number", f: "∃<i>n</i> ∀<i>s</i> Has(<i>s</i>, <i>n</i>): there is one number that every student has." },
      b: { nums: [3, 8, 1, 5, 9], label: "(2b) a number for each", f: "∀<i>s</i> ∃<i>n</i> Has(<i>s</i>, <i>n</i>): every student has some number, possibly a different one." }
    };
    box.innerHTML = '<p style="margin:0 0 .7rem">A teacher hands out raffle tickets. The sentence is true in both pictures; logic separates them by the order of ∀ (“for every”) and ∃ (“there is”).</p>' +
      '<div class="seg" role="group" aria-label="Choose a reading"><button type="button" data-r="a">' + readings.a.label + '</button><button type="button" data-r="b">' + readings.b.label + "</button></div>" +
      '<div class="scope-row">' + [1, 2, 3, 4, 5].map(function (i) { return '<div class="student">' + person + '<span class="ticket">7</span>Student ' + i + "</div>"; }).join("") + "</div>" +
      '<div class="scope-formula" aria-live="polite"></div>';
    var tickets = $$(".ticket", box), formula = box.querySelector(".scope-formula");
    function render(r) {
      $$(".seg button", box).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-r") === r ? "true" : "false"); });
      tickets.forEach(function (t, i) {
        t.classList.add("flip");
        setTimeout(function () { t.textContent = readings[r].nums[i]; t.classList.remove("flip"); }, 150 + i * 40);
      });
      formula.innerHTML = readings[r].f;
    }
    box.querySelector(".seg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) render(b.getAttribute("data-r")); });
    render("a");
  };

  /* ---- drawing helpers shared by the notation figures. Strokes carry their
     length (--len) and a delay (--d) so a place that changes can draw itself in;
     with reduced motion the animation is off and the strokes simply appear. */
  function ln(x1, y1, x2, y2, i, cls) {
    var len = Math.round(Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) + 1);
    return '<line class="ink' + (cls ? " " + cls : "") + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="--len:' + len + ";--d:" + (i || 0) * 0.05 + 's"/>';
  }
  function blob(d, i) { return '<path class="blob" d="' + d + '" style="--d:' + (i || 0) * 0.05 + 's"/>'; }
  function hit(x, y, w, h) { return '<rect class="hit" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>'; }
  function gap(x, y, w, h) { return '<rect class="gap" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4"/>'; }
  function digitsOf(n, base) { var out = []; do { out.unshift(n % base); n = Math.floor(n / base); } while (n > 0); return out; }

  /* Kaktovik digit after the description in Section 10: strokes for fives above,
     strokes for units below; drawn in a 120 x 140 box. */
  function kakGlyph(v) {
    var fives = Math.floor(v / 5), units = v % 5, s = [], k = 0;
    if (v === 0) return '<path class="ink" d="M38 70 L60 48 L82 70 L60 92 Z" style="--len:130;--d:0s"/>';
    for (var i = 0; i < fives; i++) s.push(ln(26, 24 + i * 15, 94, 24 + i * 15, k++));
    for (var j = 0; j < units; j++) { var x = 60 - (units - 1) * 9 + j * 18; s.push(ln(x, fives ? 76 : 44, x, fives ? 118 : 96, k++)); }
    return s.join("");
  }
  /* A row of Kaktovik digits; returns svg markup and width at the given scale. */
  function kakRow(ds, scale, changed) {
    var w = 120 * scale, out = [];
    ds.forEach(function (d, i) {
      out.push('<g data-p="' + (ds.length - 1 - i) + '" class="place' + (changed && changed(i) ? " new" : "") + '" transform="translate(' + (i * w) + ' 0) scale(' + scale + ')">' +
        '<rect class="cell" x="4" y="4" width="112" height="132" rx="8"/>' + kakGlyph(d) + "</g>");
    });
    return { svg: out.join(""), w: ds.length * w, h: 140 * scale };
  }

  /* Babylonian: base sixty, tens wedges then unit wedges, an empty place left as a gap. */
  function babPlace(d, x0) {
    var t = Math.floor(d / 10), u = d % 10, s = [], k = 0, x, y;
    if (d === 0) return { svg: gap(x0, 14, 26, 72), w: 26 };
    for (var i = 0; i < t; i++) {
      x = x0 + (i % 3) * 17; y = 26 + Math.floor(i / 3) * 30;
      s.push(blob("M" + x + " " + y + "l8 -5v10z", k), ln(x + 6, y - 4, x + 15, y - 11, k), ln(x + 6, y + 4, x + 15, y + 11, k)); k++;
    }
    var ux = x0 + (t ? Math.min(t, 3) * 17 + 6 : 0);
    for (var j = 0; j < u; j++) {
      x = ux + (j % 3) * 12 + 5; y = 10 + Math.floor(j / 3) * 28;
      s.push(blob("M" + (x - 5) + " " + y + "h10l-5 7z", k), ln(x, y + 6, x, y + 24, k)); k++;
    }
    return { svg: s.join(""), w: (t ? Math.min(t, 3) * 17 + 6 : 0) + (u ? Math.min(u, 3) * 12 : 0) };
  }
  /* Maya: base twenty, written top to bottom; bars for five, dots for one, a shell for zero. */
  function mayaPlace(d, y0) {
    var b = Math.floor(d / 5), c = d % 5, s = [], k = 0;
    if (d === 0) return '<path class="ink shell" d="M14 ' + (y0 + 26) + 'q18 -16 36 0q-18 14 -36 0zM20 ' + (y0 + 26) + 'q12 -6 24 0M24 ' + (y0 + 31) + 'q8 -3 16 0" style="--len:120;--d:0s"/>';
    for (var i = 0; i < b; i++) s.push(ln(8, y0 + 40 - i * 11, 56, y0 + 40 - i * 11, k++, "bar"));
    var dy = y0 + 40 - b * 11 - (b ? 1 : -2);
    for (var j = 0; j < c; j++) { var cx = 32 - (c - 1) * 6.5 + j * 13; s.push(blob("M" + (cx - 4.5) + " " + dy + "a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0", k++)); }
    return s.join("");
  }
  /* Chinese rod numerals: units upright, tens lying down, alternating by place; an empty place left as a gap. */
  function rodPlace(d, x0, upright) {
    var s = [], k = 0, i;
    if (d === 0) return gap(x0 + 4, 8, 36, 52);
    if (upright) {
      var n = d > 5 ? d - 5 : d, xs = 22 - (n - 1) * 3.5;
      if (d > 5) s.push(ln(x0 + 6, 12, x0 + 38, 12, k++));
      for (i = 0; i < n; i++) s.push(ln(x0 + xs + i * 7, d > 5 ? 20 : 12, x0 + xs + i * 7, 56, k++));
    } else {
      var m = d > 5 ? d - 5 : d, top = d > 5 ? 34 : 34 - (m - 1) * 4;
      if (d > 5) s.push(ln(x0 + 22, 8, x0 + 22, 28, k++));
      for (i = 0; i < m; i++) s.push(ln(x0 + 6, top + i * 7, x0 + 38, top + i * 7, k++));
    }
    return s.join("");
  }

  /* Section 12, question 15: one number in five notations */
  builders.notation = function (box) {
    var MAX = 9999, prev = {}, timer = null;
    var systems = [
      { id: "ha", name: "Hindu-Arabic", base: 10, note: "Ten digits and a zero; shown also in Devanagari." },
      { id: "rod", name: "Chinese rod numerals", base: 10, note: "Units upright, tens lying down, alternating by place." },
      { id: "bab", name: "Babylonian", base: 60, note: "Base sixty, built from tens and units inside each place." },
      { id: "maya", name: "Maya", base: 20, note: "Base twenty, read from the top down." },
      { id: "kak", name: "Kaktovik Iñupiaq", base: 20, note: "Base twenty, each digit built from fives and units." }
    ];
    var presets = [11, 35, 53, 97, 60, 400, 3600, 2026];
    box.innerHTML = '<div class="nt-top"><label class="ru-input">Number <button type="button" data-d="-1" aria-label="One less">−</button><input type="number" min="1" max="' + MAX + '" value="35" aria-label="Number from 1 to ' + MAX + '"><button type="button" data-d="1" aria-label="One more">+</button></label>' +
      '<button type="button" class="nt-count" aria-pressed="false">Count up <span aria-hidden="true">▶</span></button>' +
      '<div class="nt-presets" role="group" aria-label="Examples">' + presets.map(function (p) { return '<button type="button" data-n="' + p + '">' + p + "</button>"; }).join("") + "</div></div>" +
      '<input class="nt-range" type="range" min="1" max="' + MAX + '" value="35" aria-label="Number">' +
      '<p class="nt-hint">Try 60, 400 and 3600: each is a round number in one system and not in the others. Hover a place to see its value in the sum.</p>' +
      '<div class="nt-grid">' + systems.map(function (y) {
        return '<div class="nt-card" data-sys="' + y.id + '"><div class="nt-head"><span class="nt-name">' + y.name + '</span><span class="nt-base">base ' + y.base + '</span></div><div class="nt-glyph"></div><div class="nt-sum" aria-live="polite"></div><div class="nt-note">' + y.note + "</div></div>";
      }).join("") + "</div>" + worldStrip();
    var input = box.querySelector('input[type="number"]'), range = box.querySelector(".nt-range"), countBtn = box.querySelector(".nt-count");

    function worldStrip() {
      var ids = ["rods", "maya-red", "nishapur"].filter(function (id) { return D.figures && D.figures[id]; });
      if (!ids.length) return "";
      return '<div class="nt-world"><p class="label">In the world</p><div class="nt-world-row">' + ids.map(function (id) {
        var f = D.figures[id];
        return '<figure><img src="' + escHtml(f.file) + '" alt="' + escHtml(f.caption) + '" loading="lazy"><figcaption>' + escHtml(f.caption) + ' · <a href="#credits">credit</a></figcaption></figure>';
      }).join("") + "</div></div>";
    }
    function sum(ds, base) {
      return ds.map(function (d, i) {
        var pv = Math.pow(base, ds.length - 1 - i);
        return '<span data-p="' + (ds.length - 1 - i) + '">' + (pv === 1 ? d : d + " × " + pv.toLocaleString("en-GB")) + "</span>";
      }).join(" + ");
    }
    function changedFn(id, ds) {
      var old = prev[id] || [];
      prev[id] = ds.slice();
      return function (i) { var p = ds.length - 1 - i, o = old.length - 1 - p; return o < 0 || old[o] !== ds[i]; };
    }
    function render(n) {
      n = Math.max(1, Math.min(MAX, n | 0));
      input.value = n; range.value = n;
      systems.forEach(function (y) {
        var card = box.querySelector('[data-sys="' + y.id + '"]'), g = card.querySelector(".nt-glyph");
        var ds = digitsOf(n, y.base), ch = changedFn(y.id, ds), html = "";
        if (y.id === "ha") {
          html = '<div class="nt-ha">' + ds.map(function (d, i) {
            return '<span data-p="' + (ds.length - 1 - i) + '" class="place' + (ch(i) ? " new" : "") + '"><b>' + d + "</b><i>" + String.fromCharCode(0x966 + d) + "</i></span>";
          }).join("") + "</div>";
        } else if (y.id === "rod") {
          html = '<svg viewBox="0 0 ' + ds.length * 46 + ' 64" style="width:' + ds.length * 46 * 0.9 + 'px" aria-hidden="true">' + ds.map(function (d, i) {
            var p = ds.length - 1 - i;
            return '<g data-p="' + p + '" class="place' + (ch(i) ? " new" : "") + '">' + hit(i * 46, 0, 46, 64) + rodPlace(d, i * 46, p % 2 === 0) + "</g>";
          }).join("") + "</svg>";
        } else if (y.id === "bab") {
          var x = 0, parts = ds.map(function (d, i) {
            var r = babPlace(d, x), out = '<g data-p="' + (ds.length - 1 - i) + '" class="place' + (ch(i) ? " new" : "") + '">' + hit(x - 6, 0, r.w + 12, 100) + r.svg + "</g>";
            x += r.w + 20; return out;
          });
          html = '<svg viewBox="-2 0 ' + (x - 16) + ' 100" style="width:' + (x - 16) * 0.82 + 'px" aria-hidden="true">' + parts.join("") + "</svg>";
        } else if (y.id === "maya") {
          html = '<svg viewBox="0 0 64 ' + ds.length * 56 + '" style="height:' + ds.length * 56 * 0.72 + 'px" aria-hidden="true">' + ds.map(function (d, i) {
            return '<g data-p="' + (ds.length - 1 - i) + '" class="place' + (ch(i) ? " new" : "") + '">' + hit(0, i * 56, 64, 56) + (i ? '<line class="sep" x1="4" x2="60" y1="' + i * 56 + '" y2="' + i * 56 + '"/>' : "") + mayaPlace(d, i * 56) + "</g>";
          }).join("") + "</svg>";
        } else {
          var row = kakRow(ds, 0.42, ch);
          html = '<svg viewBox="0 0 ' + row.w + " " + row.h + '" style="width:' + row.w + 'px" aria-hidden="true">' + row.svg + "</svg>";
        }
        g.innerHTML = html;
        card.querySelector(".nt-sum").innerHTML = "= " + sum(ds, y.base);
      });
    }
    function stop() { clearInterval(timer); timer = null; countBtn.setAttribute("aria-pressed", "false"); countBtn.firstChild.textContent = "Count up "; }
    countBtn.addEventListener("click", function () {
      if (timer) return stop();
      countBtn.setAttribute("aria-pressed", "true"); countBtn.firstChild.textContent = "Stop ";
      timer = setInterval(function () { var n = +input.value + 1; if (n > MAX) return stop(); render(n); }, reduce.matches ? 400 : 160);
    });
    input.addEventListener("input", function () { if (input.value) render(+input.value); });
    range.addEventListener("input", function () { render(+range.value); });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b || b === countBtn) return;
      if (b.hasAttribute("data-d")) render(+input.value + +b.getAttribute("data-d"));
      else if (b.hasAttribute("data-n")) { stop(); render(+b.getAttribute("data-n")); }
    });
    box.addEventListener("mouseover", function (e) {
      var t = e.target.closest("[data-p]"), card = e.target.closest(".nt-card");
      $$(".hl", box).forEach(function (el) { el.classList.remove("hl"); });
      if (t && card) $$('[data-p="' + t.getAttribute("data-p") + '"]', card).forEach(function (el) { el.classList.add("hl"); });
    });
    render(35);
  };

  /* Kaktovik: digits and place value in base twenty */
  builders.kaktovik = function (box) {
    var prev = [];
    box.innerHTML = '<div class="kak"><svg aria-hidden="true"></svg><div><div class="kak-n" aria-live="polite"></div><div class="kak-sum"></div>' +
      '<input type="range" min="0" max="399" value="18" aria-label="Number from 0 to 399"><p class="kak-hint">Below 20 a number is one digit. From 20, a second digit counts the twenties, as the Iñupiaq words do.</p></div></div>';
    var svg = box.querySelector("svg"), range = box.querySelector("input"), n = box.querySelector(".kak-n"), sum = box.querySelector(".kak-sum");
    function render() {
      var v = +range.value, ds = digitsOf(v, 20), old = prev;
      prev = ds.slice();
      var row = kakRow(ds, 1, function (i) { var o = old.length - ds.length + i; return o < 0 || old[o] !== ds[i]; });
      svg.setAttribute("viewBox", "0 0 " + row.w + " 140");
      svg.style.width = row.w + "px";
      svg.innerHTML = row.svg;
      n.textContent = v;
      var parts = function (d) { var f = Math.floor(d / 5), u = d % 5; return d === 0 ? "zero" : (f ? f + " × five" : "") + (f && u ? " + " : "") + (u ? u + " unit" + (u > 1 ? "s" : "") : ""); };
      sum.innerHTML = ds.length === 1 ? (v === 0 ? "Zero has its own symbol (shown schematically)." : parts(v)) +
        (v === 18 ? ' — Iñupiaq <em>akimiaq piŋasut</em>, “fifteen three”' : "") :
        ds[0] + " twent" + (ds[0] > 1 ? "ies" : "y") + " + " + ds[1] + " &nbsp;<span class=\"kak-parts\">(" + parts(ds[0]) + " | " + parts(ds[1]) + ")</span>";
    }
    range.addEventListener("input", render);
    render();
  };

  /* Kaktovik long division, worked step by step: 30,561 ÷ 61 = 501 */
  builders.kakdiv = function (box) {
    var C = 0.36, W = 120 * C, H = 140 * C, X0 = 4, LINE = 6;
    // rows: [step shown from, first column, digits, kind]
    var rows = [
      [0, 0, [3, 16, 8, 1], "num"],
      [1, 0, [3, 1], "sub"], [1, 1, [15, 8], "rem"],
      [2, 1, [15, 5], "sub"], [2, 2, [3, 1], "rem"],
      [3, 2, [3, 1], "sub"], [3, 3, [0], "rem"]
    ];
    var quotient = [[1, 1], [2, 5], [3, 1]];  // [column, digit], one per step
    var text = [
      "30,561 ÷ 61 in base twenty. The dividend has four Kaktovik digits (3, 16, 8, 1: 3 × 8,000 + 16 × 400 + 8 × 20 + 1) and the divisor two (3, 1: 3 × 20 + 1).",
      "Step 1. The first two digits make 3 × 20 + 16 = 76. The divisor goes into 76 once: write 1 above, subtract 61, leaving 15, and bring down the next digit.",
      "Step 2. 15 × 20 + 8 = 308. The divisor goes into 308 five times (5 × 61 = 305, written 15, 5): write 5 above, subtract, leaving 3, and bring down the last digit.",
      "Step 3. 3 × 20 + 1 = 61, the divisor itself, so it goes in once with nothing left. The quotient is 1, 5, 1 in base twenty: 400 + 5 × 20 + 1 = 501."
    ];
    var step = 0, seen = 0;
    box.innerHTML = '<div class="kd"><svg aria-hidden="true"></svg><div class="kd-side"><p class="kd-text" aria-live="polite"></p><div class="kd-btns"><button type="button" data-s="-1">← Back</button><button type="button" data-s="1">Next step →</button></div></div></div>';
    var svg = box.querySelector("svg"), txt = box.querySelector(".kd-text");
    function render() {
      var out = [], top = H + 18, divW = 2 * W + 26, x0 = X0 + divW;
      // divisor and bracket
      out.push('<g class="place" transform="translate(' + X0 + " " + top + ')">' + kakRow([3, 1], C).svg + "</g>");
      out.push('<path class="frame" d="M' + (divW - 10) + " " + (top + H + 6) + " q10 " + (-H / 2) + " 0 " + (-H - 6) + " h" + (4 * W + 10) + '"/>');
      quotient.forEach(function (q, i) {
        if (step > i) out.push('<g class="place' + (step === i + 1 && seen < step ? " new" : "") + '" transform="translate(' + (x0 + q[0] * W) + ' 0)">' + kakRow([q[1]], C).svg + "</g>");
      });
      var y = top;
      rows.forEach(function (r) {
        if (r[0] > step) return;
        var g = kakRow(r[2], C);
        out.push('<g class="place' + (r[0] === step && seen < step ? " new" : "") + (r[0] === step && step ? " cur" : "") + '" transform="translate(' + (x0 + r[1] * W) + " " + y + ')">' + g.svg + "</g>");
        if (r[3] === "sub") out.push('<line class="rule" x1="' + (x0 + r[1] * W - 4) + '" x2="' + (x0 + (r[1] + r[2].length) * W + 4) + '" y1="' + (y + H + LINE / 2) + '" y2="' + (y + H + LINE / 2) + '"/><text class="minus" x="' + (x0 + r[1] * W - 14) + '" y="' + (y + H / 2 + 5) + '">−</text>');
        y += H + LINE;
      });
      var w = x0 + 4 * W + 8, h = top + 7 * (H + LINE);
      svg.setAttribute("viewBox", "0 0 " + w + " " + h);
      svg.style.width = w + "px";
      svg.innerHTML = out.join("");
      txt.textContent = text[step];
      seen = Math.max(seen, step);
      box.querySelector('[data-s="-1"]').disabled = step === 0;
      box.querySelector('[data-s="1"]').disabled = step === 3;
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-s]");
      if (!b) return;
      step = Math.max(0, Math.min(3, step + +b.getAttribute("data-s")));
      if (+b.getAttribute("data-s") < 0) seen = step;
      render();
    });
    render();
  };

  /* Section 8: the rotation task, top-down */
  builders.rotation = function (box) {
    var objs = [["sq", "M-9 -9h18v18h-18z"], ["ci", "M-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0"], ["tr", "M0 -11l11 19h-22z"]];
    var T1 = 70, T2 = 250, xs = [130, 190, 250];
    box.innerHTML = '<div class="rot"><svg viewBox="0 0 380 320" role="img" aria-label="Top-down view of the rotation task: two tables, a person between them, and a fixed uphill direction">' +
      '<defs><marker id="rot-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs>' +
      '<rect class="table" x="100" y="' + (T1 - 26) + '" width="180" height="52" rx="8"/><text class="lbl" x="190" y="' + (T1 - 34) + '">Table 1: the row as seen</text>' +
      '<rect class="table" x="100" y="' + (T2 - 26) + '" width="180" height="52" rx="8"/><text class="lbl" x="190" y="' + (T2 + 44) + '">Table 2: the row rebuilt</text>' +
      '<line class="axis" x1="44" y1="160" x2="336" y2="160" marker-start="url(#rot-arrow)" marker-end="url(#rot-arrow)"/><text class="lbl ax" x="40" y="150" text-anchor="start">downhill</text><text class="lbl ax" x="340" y="150" text-anchor="end">uphill</text>' +
      objs.map(function (o, i) { return '<g class="obj o-' + o[0] + '" transform="translate(' + xs[i] + " " + T1 + ')"><path d="' + o[1] + '"/></g>'; }).join("") +
      objs.map(function (o, i) { return '<g class="obj ghost o-' + o[0] + '" data-i="' + i + '" style="transform:translate(' + xs[i] + "px," + T1 + 'px)"><path d="' + o[1] + '"/></g>'; }).join("") +
      '<g class="viewer" style="transform:translate(190px,160px)"><g class="turn"><circle r="15"/><path class="nose" d="M-7 -12 L0 -24 L7 -12"/></g></g><text class="hand hw" x="148" y="194">your left</text><text class="hand he" x="232" y="194">your right</text>' +
      '</svg><div class="rot-side"><div class="rot-btns"><button type="button" data-a="turn">1. Turn around</button><button type="button" data-a="rel" disabled>2a. Rebuild by left and right</button><button type="button" data-a="abs" disabled>2b. Rebuild by uphill and downhill</button><button type="button" data-a="reset">Start again</button></div><p class="rot-text" aria-live="polite"></p></div></div>';
    var turn = box.querySelector(".turn"), ghosts = $$(".ghost", box), txt = box.querySelector(".rot-text"), turned = false;
    var say = {
      start: "You face Table 1. The square is on your left and towards downhill; the triangle is on your right and towards uphill.",
      turn: "You have turned 180 degrees to face Table 2. Your left now points uphill. Rebuild the row: which description do you keep?",
      rel: "Kept by left and right: the square is still on your left, so by the fixed bearings the row is reversed. Dutch speakers tended to rebuild the row this way.",
      abs: "Kept by uphill and downhill: the square is still towards downhill, so it is now on your right. Tzeltal speakers tended to rebuild the row this way."
    };
    function hands(back) {
      box.querySelector(".hw").textContent = back ? "your right" : "your left";
      box.querySelector(".he").textContent = back ? "your left" : "your right";
    }
    function place(order) {
      ghosts.forEach(function (g, i) { g.style.transform = "translate(" + order[i] + "px," + T2 + "px)"; g.classList.add("on"); });
    }
    function reset() {
      turned = false; turn.classList.remove("back"); hands(false);
      ghosts.forEach(function (g, i) { g.classList.remove("on"); g.style.transform = "translate(" + xs[i] + "px," + T1 + "px)"; });
      $$("[data-a=rel],[data-a=abs]", box).forEach(function (b) { b.disabled = true; b.setAttribute("aria-pressed", "false"); });
      txt.textContent = say.start;
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-a]");
      if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "reset") return reset();
      if (a === "turn") { turned = true; turn.classList.add("back"); hands(true); $$("[data-a=rel],[data-a=abs]", box).forEach(function (x) { x.disabled = false; }); txt.textContent = say.turn; return; }
      if (!turned) return;
      $$("[data-a=rel],[data-a=abs]", box).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      // Facing Table 2 (south), the viewer's left is uphill (east). Relative keeps the square on the left; absolute keeps it downhill (west).
      place(a === "rel" ? [xs[2], xs[1], xs[0]] : xs.slice());
      txt.textContent = say[a];
    });
    reset();
  };

  /* Evidence ledger filters */
  builders.ledger = function (box) {
    var rows = $$('tr[id^="claim-"]');
    if (!rows.length) return;
    var grades = ["Strong", "Moderate", "Suggestive", "Contested", "Open"];
    var domains = { A: "Arithmetic", L: "Logic", G: "Geometry and space", N: "Notation" };
    var count = function (attr, v) { return rows.filter(function (r) { return r.getAttribute(attr) === v; }).length; };
    box.innerHTML = '<div class="row"><span>Grade</span>' + grades.map(function (g) {
      return '<button type="button" class="chip" data-f="grade" data-v="' + g + '" aria-pressed="false"><span class="dot" style="background:var(--g-' + g.toLowerCase() + ')"></span>' + g + '<span class="n">' + count("data-grade", g) + "</span></button>";
    }).join("") + '</div><div class="row"><span>Domain</span>' + Object.keys(domains).map(function (k) {
      return '<button type="button" class="chip" data-f="domain" data-v="' + k + '" aria-pressed="false">' + domains[k] + '<span class="n">' + count("data-domain", k) + "</span></button>";
    }).join("") + '</div><div class="row"><span>Search</span><input type="search" placeholder="e.g. transparency, Pirahã, Mandarin" aria-label="Search the ledger"> <span class="ledger-count" aria-live="polite"></span></div>';
    rows.forEach(function (r) {
      var g = r.getAttribute("data-grade");
      var cells = r.querySelectorAll("td");
      cells.forEach(function (td) { if (td.textContent.trim() === g) td.innerHTML = gradeChip(g); });
    });
    var state = { grade: null, domain: null, q: "" };
    var counter = box.querySelector(".ledger-count");
    function apply() {
      var shown = 0;
      rows.forEach(function (r) {
        var ok = (!state.grade || r.getAttribute("data-grade") === state.grade) && (!state.domain || r.getAttribute("data-domain") === state.domain) &&
          (!state.q || r.textContent.toLowerCase().indexOf(state.q) >= 0);
        r.classList.toggle("hidden-row", !ok);
        if (ok) shown++;
      });
      counter.textContent = "Showing " + shown + " of " + rows.length + " claims";
      $$(".chip", box).forEach(function (c) { c.setAttribute("aria-pressed", state[c.getAttribute("data-f")] === c.getAttribute("data-v") ? "true" : "false"); });
    }
    box.addEventListener("click", function (e) {
      var c = e.target.closest(".chip");
      if (!c) return;
      var f = c.getAttribute("data-f"), v = c.getAttribute("data-v");
      state[f] = state[f] === v ? null : v;
      apply();
    });
    box.querySelector("input").addEventListener("input", function (e) { state.q = e.target.value.trim().toLowerCase(); apply(); });
    apply();
  };

  $$("[data-explore]").forEach(function (fig) {
    var kind = fig.getAttribute("data-explore");
    var box = fig.classList.contains("ledger-tools") ? fig : fig.querySelector(".explore-body");
    if (builders[kind]) {
      try { builders[kind](box); } catch (err) { box.innerHTML = "<p>This interactive figure could not be shown.</p>"; if (window.console) console.error(err); }
    }
  });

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
