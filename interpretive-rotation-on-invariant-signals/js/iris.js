/* Interpretive Rotation on Invariant Signals (IRIS) — web edition 2.2.0
   Reading engine adapted from the first thought; figures specific to IRIS.
   Plain JavaScript, no dependencies. Works from file:// and any static host.
   Without this script the page reads as one continuous essay. */
(function () {
  "use strict";

  var D = JSON.parse(document.getElementById("iris-data").textContent);
  var CITE = document.getElementById("iris-cite").textContent;
  var PAGE = D.page || { slug: "interpretive-rotation-on-invariant-signals", title: "Interpretive Rotation on Invariant Signals", paper: "" };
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
      document.title = (id === "cover" ? "" : p.querySelector(".spine-label").textContent + " — ") + PAGE.title;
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
      (r.site ? '<a href="' + escHtml(r.site) + '">Guided edition on this site</a>' : "") +
      '<a href="#ref-' + key + '" data-close>In the references</a></div>' +
      '<div class="pop-note">' + escHtml(search ? "No verified open link was found for this work." : "Link: " + r.note + ".") + "</div>");
  }

  function gradeChip(g) { return '<span class="grade grade-' + g + '">' + g + "</span>"; }

  function showClaim(a, id) {
    var c = D.ledger.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    showPop(a,
      '<div class="pop-kind">' + escHtml(c.kind) + " " + id + ", claims ledger</div>" +
      '<div class="pop-entry">' + escHtml(c.claim) + "</div>" +
      '<p class="pop-grade">' + gradeChip(c.short_grade) + (c.grade !== c.short_grade ? " " + escHtml(c.grade) : "") + "</p>" +
      (c.principal_residual_confound && c.principal_residual_confound !== "—" ? '<div class="pop-note">Principal residual confound: ' + escHtml(c.principal_residual_confound) + "</div>" : "") +
      '<div class="pop-actions"><a class="primary" href="' + PAGE.paper + "#claim-" + id + '">See it in the paper’s Table 5 →</a></div>');
  }

  function showGloss(span) {
    var term = span.getAttribute("data-gl");
    var t = D.terms[term];
    if (!t) return;
    showPop(span, '<div class="pop-kind">Glossary, in the paper’s words</div><dfn>' + escHtml(term) + '</dfn><div class="pop-entry">' + escHtml(t.quote) + "</div>" +
      '<div class="pop-actions"><a href="' + PAGE.paper + "#" + t.id + '">' + (PAGE.paper ? "In the method paper’s Glossary" : "In the Glossary") + "</a></div>");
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

  /* ------------------------------------------------------------ settings, citation */
  var themeBtn = $("[data-theme-toggle]");
  themeBtn.addEventListener("click", function () {
    var root = document.documentElement;
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    store.set("iris-theme", root.dataset.theme);
    store.set("site-theme", root.dataset.theme);   // one choice for the whole site: the index, things.html and every guided edition
  });
  $("[data-size-toggle]").addEventListener("click", function () {
    var root = document.documentElement;
    var next = { "": "l", l: "xl", xl: "" }[root.dataset.size || ""];
    if (next) root.dataset.size = next; else delete root.dataset.size;
    store.set("iris-size", next);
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
  var BM_KEY = "bookmark:" + PAGE.slug;
  store.del("iris-last");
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
  var W = D.worked;
  function q(s) { return "<q>" + escHtml(s) + "</q>"; }
  function md(s) { return escHtml(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\\\|/g, "|"); }
  function grClass(g) { return "gr-" + g.id; }

  /* Section 2: the grammar tuple, with E and the optional parameters */
  builders.tuple = function (box) {
    box.innerHTML = '<div class="tuple-keys" role="group" aria-label="Parameters">' + D.params.map(function (p) {
      return '<button type="button" class="tuple-key' + (p.optional ? " optional" : "") + (p.key === "E" ? " required-set" : "") + '" data-k="' + p.key + '" title="' + escHtml(p.name) + '" aria-pressed="false">' + p.key + "</button>";
    }).join("") + '</div><p class="tuple-legend"><span>V S W C A</span> the five parameters · <span>E</span> the excluded-signal set, required · <span>K T F</span> optional</p><p class="tuple-def" aria-live="polite"></p><div class="tuple-cols"></div>';
    var def = box.querySelector(".tuple-def"), cols = box.querySelector(".tuple-cols");
    function render(k) {
      $$(".tuple-key", box).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-k") === k ? "true" : "false"); });
      var p = D.params.filter(function (x) { return x.key === k; })[0];
      def.innerHTML = "<strong>" + escHtml(p.name) + " (" + k + ")" + (p.optional ? " · optional" : k === "E" ? " · required" : "") + "</strong>" + q(D.paramDefs[k]);
      cols.innerHTML = D.table1[k] ? W.grammars.map(function (g, i) {
        return '<div class="tuple-col ' + grClass(g) + '"><h5>' + escHtml(g.name) + "</h5><p>" + escHtml(D.table1[k][i]) + "</p></div>";
      }).join("") : '<p class="tuple-none">' + q(D.optionalNote) + "</p>";
    }
    box.querySelector(".tuple-keys").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) render(b.getAttribute("data-k")); });
    render("V");
  };

  /* Section 5: rotate the grammar */
  builders.rotate = function (box) {
    var BADGE = { highest: "weighted highest", second: "ranked second (Table 1)", third: "ranked third (Table 1)", subordinated: "admitted, subordinated", measured: "weighted by measurability", unstated: "weight not stated" };
    var RANK = { highest: 0, second: 1, measured: 1, third: 2, unstated: 3, subordinated: 4 };
    var state = { g: 0, mode: "rotate" };
    box.innerHTML = '<div class="mode-row"><div class="gr-tabs" role="group" aria-label="Choose a grammar">' + W.grammars.map(function (g, i) {
      return '<button type="button" class="gr-tab ' + grClass(g) + '" data-g="' + i + '" aria-pressed="false"><span class="gr-dot"></span>' + escHtml(g.name) + "</button>";
    }).join("") + '</div><div class="seg" role="group" aria-label="View"><button type="button" data-m="rotate">Rotate</button><button type="button" data-m="gilens">Follow one signal</button><button type="button" data-m="speech">Follow an excluded signal</button></div></div><div class="rot-view" aria-live="polite"></div>';
    var view = box.querySelector(".rot-view");

    function sigCard(s, w) {
      return '<div class="sig w-' + w + '" data-sig="' + s.id + '"><div class="sig-head"><span class="sig-label"><span class="sig-id">(' + s.id + ")</span> " + escHtml(s.label) +
        '</span><span class="sig-badge">' + BADGE[w] + "</span></div>" + q(s.quote) + "</div>";
    }
    function rotateView() {
      var g = W.grammars[state.g];
      var sigs = W.signals.slice().sort(function (a, b) { return RANK[g.weights[a.id]] - RANK[g.weights[b.id]]; });
      var weighting = g.weights_quote + (g.weights_quote_2 ? " " + g.weights_quote_2 : "");
      return '<div class="rot ' + grClass(g) + '"><div class="rot-signals">' + sigs.map(function (s) { return sigCard(s, g.weights[s.id]); }).join("") +
        '<div class="sig excluded"><div class="sig-head"><span class="sig-label">' + escHtml(W.excluded.label) + '</span><span class="sig-badge">excluded (E)</span></div>' + q(W.excluded.quote) + "</div></div>" +
        '<div class="rot-out"><div class="label">Constitutes the object</div><p class="rot-object">“' + escHtml(g.object) + '”</p><dl>' +
        "<dt>Processed as</dt><dd>" + q(g.processed) + "</dd>" +
        "<dt>Closure, under this grammar</dt><dd>" + q(g.closure) + ' <span class="within">within A: ' + escHtml(g.within) + "</span></dd>" +
        "<dt>Weighting</dt><dd>" + q(weighting) + '<span class="w-rule">Table 1, W: ' + md(D.table1.W[state.g]) + "</span></dd>" +
        "<dt>Excluded signals (E, Table 1)</dt><dd>" + md(D.table1.E[state.g]) + "</dd></dl></div></div>";
    }
    function followView(kind) {
      var gil = W.signals[2];
      var intro = kind === "gilens"
        ? '<p class="follow-intro">Signal (iii), ' + escHtml(gil.label) + ", enters all three grammars: " + q(gil.quote) + ".</p>"
        : '<p class="follow-intro">' + escHtml(W.excluded.label) + ": " + q(W.excluded.quote) + ". Three grammars, three different reasons for suppressing it.</p>";
      return intro + '<div class="follow">' + W.grammars.map(function (g) {
        return '<div class="follow-card ' + grClass(g) + '"><div class="label">' + escHtml(g.name) + "</div>" +
          (kind === "gilens" ? '<p class="follow-role">' + escHtml(g.gilens_role) + "</p>" + q(g.gilens_quote) : '<p class="follow-role">Excluded</p>' + q(g.exclusion_quote)) + "</div>";
      }).join("") + "</div>";
    }
    function render() {
      $$(".gr-tab", box).forEach(function (b) { b.setAttribute("aria-pressed", state.mode === "rotate" && +b.getAttribute("data-g") === state.g ? "true" : "false"); b.disabled = state.mode !== "rotate"; });
      $$(".seg button", box).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-m") === state.mode ? "true" : "false"); });
      var before = {};
      $$(".sig[data-sig]", view).forEach(function (el) { before[el.getAttribute("data-sig")] = el.getBoundingClientRect().top; });
      view.innerHTML = state.mode === "rotate" ? rotateView() : followView(state.mode);
      $$(".sig[data-sig]", view).forEach(function (el) {   /* FLIP: signals glide to their new rank */
        var id = el.getAttribute("data-sig");
        if (before[id] == null) return;
        var dy = before[id] - el.getBoundingClientRect().top;
        if (!dy) return;
        el.style.transition = "none"; el.style.transform = "translateY(" + dy + "px)";
        requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transition = ""; el.style.transform = ""; }); });
      });
    }
    box.querySelector(".gr-tabs").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b && !b.disabled) { state.g = +b.getAttribute("data-g"); render(); } });
    box.querySelector(".seg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { state.mode = b.getAttribute("data-m"); render(); } });
    render();
  };

  /* Section 5: when each grammar reaches closure */
  builders.aging = function (box) {
    var POS = { immediate: 6, slower: 50, open: 93 };
    var order = W.grammars.slice().sort(function (a, b) { return POS[a.aging] - POS[b.aging]; });
    box.innerHTML = '<div class="aging"><div class="aging-track">' + order.map(function (g) {
      return '<button type="button" class="aging-mark ' + grClass(g) + (g.aging === "open" ? " open" : "") + '" style="left:' + POS[g.aging] + '%" data-g="' + g.id + '" aria-label="' + escHtml(g.name) + '"><span>' + escHtml(g.name) + "</span></button>";
    }).join("") + '</div><div class="aging-ends"><span>Evidence available</span><span>Further evidence accumulates</span></div><div class="aging-detail" aria-live="polite"></div></div>';
    var detail = box.querySelector(".aging-detail");
    function show(id) {
      var g = W.grammars.filter(function (x) { return x.id === id; })[0];
      detail.className = "aging-detail " + grClass(g);
      detail.innerHTML = '<span class="gr-dot"></span><strong>' + escHtml(g.name) + "</strong>. " + q(g.aging_quote);
    }
    box.addEventListener("click", function (e) { var b = e.target.closest(".aging-mark"); if (b) show(b.getAttribute("data-g")); });
    show("structural");
  };

  /* Section 4: the seven steps, Step 0 at the centre */
  builders.protocol = function (box) {
    var steps = D.protocol, cx = 160, cy = 160, r = 118, svg = ['<svg viewBox="0 0 320 320" role="img" aria-label="The protocol, Steps 0 to 6"><circle class="ring" cx="160" cy="160" r="118"/>'];
    var ring = steps.filter(function (s) { return s[0] !== "0"; });
    ring.forEach(function (s, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / ring.length;
      svg.push('<g class="node" tabindex="0" role="button" data-k="' + s[0] + '" aria-label="Step ' + s[0] + ": " + escHtml(s[1]) + '"><circle cx="' + (cx + r * Math.cos(a)).toFixed(1) + '" cy="' + (cy + r * Math.sin(a)).toFixed(1) + '" r="24"/><text x="' + (cx + r * Math.cos(a)).toFixed(1) + '" y="' + (cy + r * Math.sin(a)).toFixed(1) + '">' + s[0] + "</text></g>");
    });
    svg.push('<g class="node" tabindex="0" role="button" data-k="0" aria-label="Step 0: Reflexive declaration"><circle cx="160" cy="160" r="30"/><text x="160" y="160">0</text></g>');
    svg.push('<text class="centre" x="160" y="208">declare first</text></svg>');
    box.innerHTML = '<div class="proto">' + svg.join("") + '<div class="proto-text" aria-live="polite"></div></div>';
    var text = box.querySelector(".proto-text");
    function show(k) {
      var s = steps.filter(function (x) { return x[0] === k; })[0];
      $$(".node", box).forEach(function (n) { n.classList.toggle("on", n.getAttribute("data-k") === k); });
      text.innerHTML = "<h5>Step " + k + " — " + escHtml(s[1]) + "</h5><p>" + escHtml(s[2]) + '</p><p class="proto-link"><a href="#step-' + k + '">In the text</a></p>';
    }
    $$(".node", box).forEach(function (n) {
      n.addEventListener("click", function () { show(n.getAttribute("data-k")); });
      n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(n.getAttribute("data-k")); } });
    });
    show("0");
  };

  /* Section 6: the nineteen runs, from the deposited run table */
  builders.runs = function (box) {
    var R = D.runs, rows = R.rows.filter(function (r) { return r.run_id !== "Extra"; }), extra = R.rows.filter(function (r) { return r.run_id === "Extra"; })[0];
    var LENS = [
      ["", "No highlight"],
      ["audit_flagged", "Flagged by the audit"],
      ["audit_sensitivity_excluded", "Outside the sensitivity set"],
      ["briefing_summarises_earlier_results", "Summarised earlier Marks"],
      ["asks_maximal_divergence", "Asked for maximal divergence"],
      ["asks_ontological_check", "Asked for an ontological check"],
      ["asks_emergent_flag", "Asked to flag emerging grammars"],
      ["asks_closure_timing", "Asked about closure timing"],
      ["asks_self_reference", "Asked if the instance was implicated"]
    ];
    var ASKS = [["asks_three_grammars", "three grammars"], ["asks_maximal_divergence", "maximal divergence"], ["asks_ontological_check", "an ontological check"],
      ["asks_emergent_flag", "a flag for emerging grammars"], ["asks_closure_timing", "a closure-timing comparison"], ["asks_home_grammar", "a home-grammar question"],
      ["asks_self_reference", "whether the instance was itself implicated"], ["briefing_summarises_earlier_results", "a summary of earlier results (given)"]];
    function yes(v) { return /^(yes|partly)/.test(v || ""); }
    function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
    var state = { lens: "", sel: 0 };
    box.innerHTML = '<div class="arch-stats">' + [[rows.length, "runs"], [R.domains, "domains"], [5, "Marks"], ["about " + (Math.round(R.words / 10000) / 100) + " million", "words of output"]].map(function (s) {
      return '<div class="arch-stat"><b>' + escHtml(s[0]) + "</b><span>" + escHtml(s[1]) + "</span></div>";
    }).join("") + '</div><div class="runs-lens"><label>Highlight <select>' + LENS.map(function (l) { return '<option value="' + l[0] + '">' + escHtml(l[1]) + "</option>"; }).join("") +
      '</select></label><span class="runs-count" aria-live="polite"></span></div><div class="arch-grid">' + [1, 2, 3, 4, 5].map(function (m) {
      var mine = rows.filter(function (r) { return +r.mark === m; });
      return '<div class="arch-col"><h5>Mark ' + m + '</h5><p class="arch-meta">' + mine.length + (mine.length === 1 ? " run" : " runs") + " · pool of " + mine[0].instances_deployed + "<br>prompt " + escHtml(mine[0].prompt_version.replace(/ \(.*\)/, "")) + '</p><div class="arch-cases">' +
        mine.map(function (r) {
          return '<button type="button" class="arch-case" data-i="' + rows.indexOf(r) + '" aria-pressed="false">' + escHtml(r.domains) + "<small>" + escHtml(r.run_id.length === 1 ? "Case " + r.run_id : r.run_id) + "</small></button>";
        }).join("") + "</div></div>";
    }).join("") + '</div><div class="arch-detail" aria-live="polite"></div>' +
      (extra ? '<p class="runs-extra">Not counted as a run: the exploratory extra, ' + escHtml(extra.domains) + ", one instance, " + escHtml(extra.prompt_version) + ".</p>" : "");
    var detail = box.querySelector(".arch-detail"), chips = $$(".arch-case", box), count = box.querySelector(".runs-count");
    function render() {
      var n = 0;
      chips.forEach(function (c) {
        var r = rows[+c.getAttribute("data-i")], hit = state.lens && yes(r[state.lens]);
        if (hit) n++;
        c.classList.toggle("hit", !!hit);
        c.classList.toggle("dim", !!state.lens && !hit);
        c.setAttribute("aria-pressed", +c.getAttribute("data-i") === state.sel ? "true" : "false");
      });
      count.textContent = state.lens ? n + " of " + rows.length + " runs" : "";
      var r = rows[state.sel];
      var asked = ASKS.filter(function (a) { return yes(r[a[0]]); }).map(function (a) { return a[1]; });
      var notes = [];
      if (r.case_section_names_content !== "no") notes.push("The case section " + escHtml(r.case_section_names_content.replace(/^(yes|partly) \(/, "").replace(/\)$/, "")) + ".");
      if (r.audit_flagged === "yes") notes.push("<strong>Flagged</strong>: the audit reports this run separately.");
      if (yes(r.audit_sensitivity_excluded)) notes.push("<strong>Outside the sensitivity set</strong>: " + escHtml(r.audit_sensitivity_excluded.replace(/^(yes|partly) \(/, "").replace(/\)$/, "")) + ".");
      var file = "briefing_" + r.briefing_file;
      detail.innerHTML = "<h5>" + escHtml(r.run_id.length === 1 ? "Case " + r.run_id : r.run_id) + ": " + escHtml(r.case) + "</h5>" +
        "<p>Mark " + r.mark + " · prompt " + escHtml(r.prompt_version) + " · " + r.instances_deployed + " instances deployed · about " + fmt(r.words_approx) + " words · " + escHtml(r.run_dates) + "</p>" +
        "<p><strong>The briefing asked for</strong> " + escHtml(asked.join("; ")) + ".</p>" + (notes.length ? "<p>" + notes.join(" ") + "</p>" : "") +
        ((D.briefingQuotes || {})[r.run_id] ? '<div class="runs-quotes"><p class="label">Quoted from the briefing (Case Studies)</p><ul>' + D.briefingQuotes[r.run_id].map(function (t) { return "<li>" + q(t) + "</li>"; }).join("") + "</ul></div>" : "") +
        '<p class="runs-file"><a href="' + escHtml(D.archive.zenodo) + "/files/" + escHtml(file) + '?download=1">The briefing as sent (' + escHtml(file) + ")</a>, in the Complete Archive</p>";
    }
    box.querySelector("select").addEventListener("change", function (e) { state.lens = e.target.value; render(); });
    box.addEventListener("click", function (e) { var b = e.target.closest(".arch-case"); if (b) { state.sel = +b.getAttribute("data-i"); render(); } });
    render();
  };

  /* Section 6: the grading ladder (Table 2), with the ledger's entries placed on it (Table 5) */
  builders.ladder = function (box) {
    var counts = {};
    D.ledger.forEach(function (c) { counts[c.short_grade] = (counts[c.short_grade] || []).concat(c.id); });
    box.innerHTML = '<div class="ladder">' + D.grades.map(function (g, i) {
      var ids = counts[g.grade] || [];
      return '<button type="button" class="rung grade-row-' + g.grade + (g.grade === "Contested" ? " below" : "") + '" data-i="' + i + '" aria-pressed="false"><span class="grade grade-' + g.grade + '">' + g.grade + '</span><span class="rung-ids">' +
        (ids.length ? ids.map(function (id) { return "<i>" + id + "</i>"; }).join("") : '<span class="rung-none">no entry</span>') + "</span></button>";
    }).join("") + '</div><div class="ladder-detail" aria-live="polite"></div>';
    var detail = box.querySelector(".ladder-detail");
    function show(i) {
      $$(".rung", box).forEach(function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-i") === i ? "true" : "false"); });
      var g = D.grades[i], ids = counts[g.grade] || [];
      detail.innerHTML = '<h5><span class="grade grade-' + g.grade + '">' + g.grade + "</span></h5><p>" + md(g.criteria) + "</p>" +
        (ids.length ? '<p class="ladder-n">' + ids.length + " of the " + D.ledger.length + " ledger entries stand here in this version.</p>" : "");
    }
    box.addEventListener("click", function (e) { var b = e.target.closest(".rung"); if (b) show(+b.getAttribute("data-i")); });
    show(D.grades.map(function (g) { return g.grade; }).indexOf("Open"));
  };

  /* Section 7: what the briefings asked for, Mark by Mark (from the run table) */
  builders.asked = function (box) {
    var rows = D.runs.rows.filter(function (r) { return r.run_id !== "Extra"; });
    var ITEMS = [["asks_three_grammars", "Three grammars"], ["asks_maximal_divergence", "Maximal divergence"], ["briefing_summarises_earlier_results", "Summarised earlier Marks"],
      ["asks_ontological_check", "An ontological check"], ["asks_emergent_flag", "A flag for emerging grammars"], ["asks_closure_timing", "A closure-timing comparison"],
      ["asks_home_grammar", "A home-grammar question"], ["asks_self_reference", "Whether the instance was implicated"]];
    function yes(v) { return /^yes/.test(v || ""); }
    var head = '<tr><th scope="col">Briefings asked for…</th>' + [1, 2, 3, 4, 5].map(function (m) { return '<th scope="col"><span class="vh">Mark </span>M' + m + "</th>"; }).join("") + "</tr>";
    var body = ITEMS.map(function (it) {
      return '<tr><th scope="row">' + escHtml(it[1]) + "</th>" + [1, 2, 3, 4, 5].map(function (m) {
        var mine = rows.filter(function (r) { return +r.mark === m; }), n = mine.filter(function (r) { return yes(r[it[0]]); }).length;
        var cls = n === 0 ? "none" : n === mine.length ? "all" : "some";
        var label = n === 0 ? '<span aria-hidden="true">–</span><span class="vh">not asked</span>' : n === mine.length ? (mine.length === 1 ? "asked" : "all " + mine.length) : n + "/" + mine.length;
        return '<td class="ask-' + cls + '">' + label + "</td>";
      }).join("") + "</tr>";
    }).join("");
    box.innerHTML = '<div class="asked-wrap"><table class="asked"><thead>' + head + "</thead><tbody>" + body + '</tbody></table></div><p class="asked-key"><span class="ask-all">every run</span> <span class="ask-some">some runs</span> <span class="ask-none">–</span> none · M1 to M5 are the Marks; “1/3” is one of the Mark’s three runs</p>';
  };

  /* Section 9: the claims ledger, entry by entry (deposited CSV; predictions from Table 6) */
  builders.ledger = function (box) {
    var state = { kind: "all", sel: 0 };
    box.innerHTML = '<div class="ledger-tools"><div class="row"><span>Show</span>' + [["all", "All fourteen"], ["Observation", "Observations L1–L9"], ["Prediction", "Predictions F1–F5"]].map(function (k) {
      return '<button type="button" class="chip" data-k="' + k[0] + '" aria-pressed="false">' + k[1] + "</button>";
    }).join("") + '</div></div><div class="ledger-list"></div>';
    var list = box.querySelector(".ledger-list");
    function detailHtml(c) {
      var dl = [["Grade", c.grade], ["Principal residual confound", c.principal_residual_confound], ["Where the evidence lies", c.evidence], ["What would raise the grade", c.what_would_raise_the_grade]];
      if (c.test) dl = dl.concat([["Test (Table 6)", c.test], ["Counts against (Table 6)", c.against]]);
      return '<div class="ledger-detail"><p class="ledger-kind">' + escHtml(c.kind) + " " + c.id + " · Section " + escHtml(c.section) + "</p><dl>" +
        dl.filter(function (d) { return d[1] && d[1] !== "—"; }).map(function (d) { return "<dt>" + d[0] + "</dt><dd>" + md(d[1]) + "</dd>"; }).join("") +
        '</dl><p class="proto-link"><a href="#claim-' + c.id + '">In Table 5</a></p></div>';
    }
    function render() {
      $$(".chip", box).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-k") === state.kind ? "true" : "false"); });
      var shown = D.ledger.filter(function (c) { return state.kind === "all" || c.kind === state.kind; });
      if (state.sel >= 0 && shown.indexOf(D.ledger[state.sel]) < 0) state.sel = D.ledger.indexOf(shown[0]);
      list.innerHTML = shown.map(function (c) {
        var i = D.ledger.indexOf(c), on = i === state.sel;
        return '<div class="ledger-row' + (on ? " on" : "") + '"><button type="button" class="ledger-item" data-i="' + i + '" aria-expanded="' + on + '"><b>' + c.id + "</b><span>" + escHtml(c.claim) + '</span><span class="grade grade-' + c.short_grade + '">' + c.short_grade + "</span></button>" + (on ? detailHtml(c) : "") + "</div>";
      }).join("");
    }
    box.addEventListener("click", function (e) {
      var k = e.target.closest(".chip"), it = e.target.closest(".ledger-item");
      if (k) { state.kind = k.getAttribute("data-k"); render(); }
      if (it) { var i = +it.getAttribute("data-i"); state.sel = state.sel === i ? -1 : i; render(); }
    });
    render();
  };

  /* ------------------------------------------------------------ companions: forms kept on the page, saved only on request */
  function download(name, text, type) {
    var a = el("a", { href: URL.createObjectURL(new Blob([text], { type: type || "text/csv;charset=utf-8" })), download: name });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csvCell(s) { s = String(s == null ? "" : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function saved(key) { try { return JSON.parse(store.get(key) || "null"); } catch (e) { return null; } }
  function saveBar(key, getState, onForget) {
    var bar = el("div", { "class": "save-bar" });
    bar.innerHTML = '<button type="button" class="chip" data-save>Save in this browser</button><button type="button" class="chip" data-forget>Forget</button><span class="save-state" aria-live="polite"></span>';
    var st = bar.querySelector(".save-state");
    function status(t) { st.textContent = t; }
    status(saved(key) ? "Saved in this browser." : "Not saved: kept on this page until you leave it.");
    bar.querySelector("[data-save]").addEventListener("click", function () { store.set(key, JSON.stringify(getState())); status("Saved in this browser only."); });
    bar.querySelector("[data-forget]").addEventListener("click", function () { store.del(key); onForget(); status("Forgotten. Nothing is saved."); });
    return { bar: bar, dirty: function () { if (saved(key)) status("Changed since you saved."); } };
  }

  /* Toolkit, Appendix A and Part II: one checklist, shown whole and step by step */
  var CK_KEY = "iris-checklist";
  var ck = { done: (saved(CK_KEY) || {}).done || {}, views: [] };
  function ckRender() { ck.views.forEach(function (f) { f(); }); }
  function ckItems(box, filter) {
    var list = el("ul", { "class": "ck-list" });
    box.appendChild(list);
    function render() {
      list.innerHTML = D.checklist.map(function (c, i) {
        if (filter && !filter(c)) return "";
        return '<li><label><input type="checkbox" data-i="' + i + '"' + (ck.done[i] ? " checked" : "") + '> <span class="ck-step">' + escHtml(c.step) + "</span> " + escHtml(c.item) + "</label></li>";
      }).join("");
    }
    list.addEventListener("change", function (e) { var i = e.target.getAttribute("data-i"); if (e.target.checked) ck.done[i] = true; else delete ck.done[i]; ckRender(); if (ck.save) ck.save.dirty(); });
    ck.views.push(render);
    render();
  }
  builders.steplist = function (box) {
    var panel = box.closest(".panel").id, k = panel.replace("step", "");
    box.innerHTML = "";
    ckItems(box, function (c) { return c.step === k || (k === "6" && c.step === "after 6"); });
    box.appendChild(el("p", { "class": "ck-note" }, 'Ticks are shared with the full <a href="#checklist">checklist in Appendix A</a>, where they can be saved or exported.'));
  };
  builders.checklist = function (box) {
    box.innerHTML = "";
    var count = el("p", { "class": "ck-count", "aria-live": "polite" });
    box.appendChild(count);
    ck.views.push(function () { var n = Object.keys(ck.done).length; count.textContent = n + " of " + D.checklist.length + " items ticked"; });
    ckItems(box);
    ck.save = saveBar(CK_KEY, function () { return { done: ck.done }; }, function () { ck.done = {}; ckRender(); });
    var exp = el("button", { type: "button", "class": "chip" }, "Export as CSV");
    exp.addEventListener("click", function () {
      download("iris_toolkit_checklist.csv", "step,item,done\n" + D.checklist.map(function (c, i) { return [c.step, c.item, ck.done[i] ? "x" : ""].map(csvCell).join(","); }).join("\n") + "\n");
    });
    ck.save.bar.insertBefore(exp, ck.save.bar.firstChild);
    box.appendChild(ck.save.bar);
    ckRender();
  };

  /* Toolkit, Appendix B: grammar specifications, one per grammar */
  builders.spec = function (box) {
    var KEY = "iris-specs", F = D.fields;
    var st = { specs: (saved(KEY) || {}).specs || [{}], cur: 0 };
    function nameOf(s, i) { return (s["Grammar name"] || "").trim() || "Grammar " + (i + 1); }
    function fromExample() {
      var s = {};
      F.forEach(function (f) {
        var key = Object.keys(D.example).filter(function (k) { return k === f || (k.length > 3 && f.indexOf(k) === 0); })[0];
        if (key) s[f] = D.example[key];
      });
      return s;
    }
    box.innerHTML = '<div class="spec-tabs" role="tablist"></div><div class="spec-form"></div><div class="spec-actions"></div>';
    var tabs = box.querySelector(".spec-tabs"), form = box.querySelector(".spec-form"), acts = box.querySelector(".spec-actions");
    var save = saveBar(KEY, function () { return { specs: st.specs }; }, function () { st.specs = [{}]; st.cur = 0; render(); });
    function render() {
      tabs.innerHTML = st.specs.map(function (s, i) { return '<button type="button" role="tab" class="chip" data-i="' + i + '" aria-selected="' + (i === st.cur) + '" aria-pressed="' + (i === st.cur) + '">' + escHtml(nameOf(s, i)) + "</button>"; }).join("") +
        '<button type="button" class="chip chip-add" data-add>+ Add a grammar</button>';
      var s = st.specs[st.cur];
      form.innerHTML = F.map(function (f, j) {
        var opt = /\((optional|recommended)\)/.test(f);
        return '<label class="spec-field' + (opt ? " opt" : "") + '"><span>' + escHtml(f) + '</span><textarea rows="' + (j === 0 ? 1 : 2) + '" data-f="' + escHtml(f) + '">' + escHtml(s[f] || "") + "</textarea></label>";
      }).join("");
    }
    acts.innerHTML = '<button type="button" class="chip" data-ex>Start from the worked example</button><button type="button" class="chip" data-csv>Export this grammar (CSV)</button><button type="button" class="chip" data-md>Export all (Markdown)</button><button type="button" class="chip" data-del>Remove this grammar</button>';
    acts.appendChild(save.bar);
    tabs.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-add")) { st.specs.push({}); st.cur = st.specs.length - 1; } else st.cur = +b.getAttribute("data-i");
      render();
    });
    form.addEventListener("input", function (e) {
      var f = e.target.getAttribute("data-f"); if (!f) return;
      st.specs[st.cur][f] = e.target.value; save.dirty();
      if (f === "Grammar name") tabs.querySelector('[data-i="' + st.cur + '"]').textContent = nameOf(st.specs[st.cur], st.cur);
    });
    acts.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var s = st.specs[st.cur];
      if (b.hasAttribute("data-ex")) { st.specs.push(fromExample()); st.cur = st.specs.length - 1; render(); save.dirty(); }
      if (b.hasAttribute("data-del")) { st.specs.splice(st.cur, 1); if (!st.specs.length) st.specs = [{}]; st.cur = Math.max(0, st.cur - 1); render(); save.dirty(); }
      if (b.hasAttribute("data-csv")) download(nameOf(s, st.cur).replace(/[^\w-]+/g, "_") + "_specification.csv", "field,entry\n" + F.map(function (f) { return csvCell(f) + "," + csvCell(s[f]); }).join("\n") + "\n");
      if (b.hasAttribute("data-md")) download("grammar_specifications.md", st.specs.map(function (sp, i) {
        return "## " + nameOf(sp, i) + "\n\n| Field | Entry |\n|----|----|\n" + F.map(function (f) { return "| " + f + " | " + String(sp[f] || "").replace(/\|/g, "\\|").replace(/\n/g, " ") + " |"; }).join("\n");
      }).join("\n\n") + "\n", "text/markdown;charset=utf-8");
    });
    render();
  };

  /* Toolkit, Part V: the twelve families */
  builders.families = function (box) {
    box.innerHTML = '<div class="fam-grid">' + D.families.map(function (f) {
      return '<button type="button" class="fam" aria-expanded="false"><span class="fam-name">' + escHtml(f.family) + '</span><span class="fam-var">' + escHtml(f.variable) + '</span><span class="fam-more"><b>Typical signals</b>' + escHtml(f.signals) +
        "<b>Closure range</b>" + escHtml(f.closure) + "</span></button>";
    }).join("") + "</div>";
    box.addEventListener("click", function (e) { var b = e.target.closest(".fam"); if (b) b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") === "true" ? "false" : "true"); });
  };

  /* Case Studies, Section 1: who took part, Mark by Mark */
  builders.who = function (box) {
    function marks(s) { var m = s.match(/(\d)(?:–(\d))?/), a = +m[1], b = +(m[2] || m[1]), o = []; for (var i = a; i <= b; i++) o.push(i); return o; }
    var pools = [1, 2, 3, 4, 5].map(function (m) { return D.runs.rows.filter(function (r) { return +r.mark === m && r.run_id !== "Extra"; })[0].instances_deployed; });
    box.innerHTML = '<div class="asked-wrap"><table class="asked who"><thead><tr><th scope="col">Service</th>' + [1, 2, 3, 4, 5].map(function (m) { return '<th scope="col"><span class="vh">Mark </span>M' + m + "</th>"; }).join("") + "</tr></thead><tbody>" +
      D.instances.map(function (s) {
        var on = marks(s.marks);
        return '<tr><th scope="row">' + escHtml(s.instance) + "<small>" + escHtml(s.developer) + " · " + escHtml(s.kind_of_service) + "</small></th>" + [1, 2, 3, 4, 5].map(function (m) {
          return on.indexOf(m) >= 0 ? '<td class="ask-all"><span aria-hidden="true">●</span><span class="vh">took part</span></td>' : '<td class="ask-none"><span aria-hidden="true">–</span><span class="vh">not in this Mark</span></td>';
        }).join("") + "</tr>";
      }).join("") + '</tbody><tfoot><tr><th scope="row">Pool</th>' + pools.map(function (p) { return "<td><b>" + p + "</b></td>"; }).join("") + "</tr></tfoot></table></div>";
  };

  /* Case Studies, Section 8: grammar names by service or by domain */
  builders.names = function (box) {
    var N = D.names, services = [], domains = [];
    N.forEach(function (r) { if (services.indexOf(r.service) < 0) services.push(r.service); if (domains.indexOf(r.domain) < 0) domains.push(r.domain); });
    var order = D.instances.map(function (i) { return i.instance; });
    services.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    var st = { mode: "service", service: services[0], domain: domains[0] };
    box.innerHTML = '<div class="mode-row"><div class="seg" role="group" aria-label="View"><button type="button" data-m="service">By service</button><button type="button" data-m="domain">By domain</button></div><label class="names-pick"><span class="vh">Choose</span><select></select></label></div><div class="names-view" aria-live="polite"></div>' +
      '<p class="names-ai">Names as each service gave them: AI-generated output, attributed to the service.</p>';
    var sel = box.querySelector("select"), view = box.querySelector(".names-view");
    function runLabel(r) { return (r.run.length === 1 ? "Case " + r.run : r.run) + " · Mark " + r.mark; }
    function render() {
      $$(".seg button", box).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-m") === st.mode ? "true" : "false"); });
      var opts = st.mode === "service" ? services : domains, cur = st.mode === "service" ? st.service : st.domain;
      sel.innerHTML = opts.map(function (o) { return "<option" + (o === cur ? " selected" : "") + ">" + escHtml(o) + "</option>"; }).join("");
      var rows = N.filter(function (r) { return st.mode === "service" ? r.service === st.service : r.domain === st.domain; });
      var head = st.mode === "service" ? "Run · domain" : "Run · instance";
      view.innerHTML = '<div class="asked-wrap"><table class="names-table"><thead><tr><th scope="col">' + head + '</th><th scope="col">Grammar 1</th><th scope="col">Grammar 2</th><th scope="col">Grammar 3</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><th scope="row"><a href="#case-' + escHtml(r.run) + '">' + escHtml(runLabel(r)) + "</a><small>" + escHtml(st.mode === "service" ? r.domain : r.instance) + "</small></th>" +
            r.names.map(function (n) { return "<td>" + (n ? md(n) : '<span class="muted">–</span>') + "</td>"; }).join("") + "</tr>";
        }).join("") + "</tbody></table></div>" +
        '<p class="names-n">' + rows.length + (rows.length === 1 ? " row" : " rows") + (st.mode === "service" ? " for " + escHtml(st.service) + ", as named in each table: " + escHtml(rows.map(function (r) { return r.instance; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", ")) : "") + ".</p>";
    }
    box.querySelector(".seg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { st.mode = b.getAttribute("data-m"); render(); } });
    sel.addEventListener("change", function () { if (st.mode === "service") st.service = sel.value; else st.domain = sel.value; render(); });
    render();
  };

  /* copy buttons on the prompt and briefing texts */
  $$(".prose pre").forEach(function (pre) {
    var b = el("button", { type: "button", "class": "copy-pre" }, "Copy");
    b.addEventListener("click", function () {
      var t = pre.textContent, done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () { window.prompt("Copy the text", t); }); else window.prompt("Copy the text", t);
    });
    pre.classList.add("has-copy");
    pre.parentNode.insertBefore(b, pre);
  });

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
