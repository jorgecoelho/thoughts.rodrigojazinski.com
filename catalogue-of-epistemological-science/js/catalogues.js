/* Catalogues of Scientific Methods and Epistemological Science, and their Register — web edition 0.0.8
   One script for the three pages of one dataset. Plain JavaScript, no dependencies.
   Works from file:// and any static host. Without this script each page reads as one
   continuous document.

   Modules (each a self-contained block, reusable by copying):
     frame       spines, drawers, links, keyboard, popover, glossary, settings, bookmark
     record      M1 record layer and M2 codes with their reasons ("why this code")
     fingerprint M4 small glyphs of a work's codes beside each entry heading
     trail       M12 entries opened in this visit; remembered only when the reader asks
     field       M3 every work as one mark, with lenses (M5) and the 30 shared works outlined
     matrix, concordance, sensitivity, axes, families, questions   (Catalogue of Scientific Methods)
     threads, modes                                                (Catalogue of Epistemological Science)
     compare     M11 two to four works side by side
     genealogy   M8 the register's links over time (Register; each catalogue's own links)
     browse      the works by any facet: section, tradition, period, codes, type, check
     sections, tally, sequence, ledger, search, statuses */
(function () {
  "use strict";

  var D = JSON.parse(document.getElementById("cat-data").textContent);
  var CITE = document.getElementById("cat-cite").textContent;
  var DOC = D.doc, R = D.reg, SLUG = D.slugs[DOC];
  var panels = Array.prototype.slice.call(document.querySelectorAll(".panel"));
  var ids = panels.map(function (p) { return p.id; });
  var narrow = window.matchMedia("(max-width: 899px)");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var pop = document.getElementById("popover");
  var bar = document.querySelector(".progress span");
  var current = null;
  var TITLE = D.names[DOC];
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

  /* ------------------------------------------------------------ the register */
  var AX = D.axes;                       /* [name, pole A, pole B] */
  var POLE = { A: "a", B: "b", X: "x", "-": "na" };
  var GROUPS = { carrier: ["mind", "experience", "language", "body"], arrangement: ["practice", "community", "institution", "network", "system"],
                 position: ["relation", "situated", "tradition", "plural"] };
  var LOCG = {};
  Object.keys(GROUPS).forEach(function (g) { GROUPS[g].forEach(function (c) { LOCG[c] = g; }); });
  var ALL = Object.keys(R).sort();
  function inM(id) { return R[id].m.indexOf("M") >= 0; }
  function inE(id) { return R[id].m.indexOf("E") >= 0; }
  function inDoc(id) { return DOC === "R" || R[id].m.indexOf(DOC) >= 0; }
  function hrefFor(id) {
    if (inDoc(id)) return "#" + id;
    return D.slugs[R[id].m.charAt(0)] + ".html#" + id;
  }
  function md(s) { return escHtml(s).replace(/\*([^*]+)\*/g, "<em>$1</em>"); }
  function linkIds(html) {
    return html.replace(/(^|[^\w-])(R-\d{4})(?![\w-])/g, function (m, pre, id) {
      return R[id] ? pre + '<a class="rid" href="' + hrefFor(id) + '" data-rid="' + id + '">' + id + "</a>" : m;
    }).replace(/(^|[^\w-])(C-\d{2})(?![\w-])/g, function (m, pre, id) {
      return D.claims[id] ? pre + '<a class="cid" href="' + claimHref(id) + '" data-cid="' + id + '">' + id + "</a>" : m;
    });
  }
  function claimHref(id) {
    var c = D.claims[id];
    return DOC === "R" || c.maps.indexOf(DOC) >= 0 ? "#" + id : D.slugs[c.maps[0]] + ".html#" + id;
  }
  /* "Popper 1934", "Collins & Evans 2007", "Oreskes et al. 1994", as the catalogues cite them */
  function shortName(id) {
    var w = R[id], a = w.a.replace(/\s*\(Eds?\.\)/, "");
    if (a.indexOf(",") < 0) return a + " " + w.y;
    var parts = a.split(/,\s*(?:&\s*)?|\s+&\s+/).filter(Boolean);
    var n = Math.ceil(parts.length / 2);
    var name = n > 2 || /et al\./.test(a) ? parts[0] + " et al." : n === 2 ? parts[0] + " & " + parts[2] : parts[0];
    return name + " " + w.y;
  }
  function ridChip(id) { return '<a class="rid" href="' + hrefFor(id) + '" data-rid="' + id + '">' + escHtml(shortName(id)) + ", " + id + "</a>"; }
  function poleName(i, c) { return { A: AX[i][1], B: AX[i][2], X: AX[i][1] + " and " + AX[i][2].toLowerCase(), "-": "n/a" }[c]; }
  function knowing(id) { var k = R[id].kn.split("|"); return { loc: k[0], who: k[1], how: k[2] }; }
  function fpM(id, big) {
    var s = R[id].ax, h = "";
    for (var i = 0; i < 6; i++) h += '<i class="c-' + POLE[s.charAt(i)] + '" title="' + escHtml(AX[i][0] + ": " + poleName(i, s.charAt(i))) + '"></i>';
    return '<span class="fp fp-m' + (big ? " big" : "") + '" role="img" aria-label="Codes on the six axes: ' + escHtml(s.split("").map(function (c, i) { return poleName(i, c); }).join(", ")) + '">' + h + "</span>";
  }
  function fpE(id) {
    var k = knowing(id);
    return '<span class="fp fp-e" role="img" aria-label="Location ' + k.loc + ", knower " + k.who + ", decision " + k.how + '">' +
      '<b class="lg-' + LOCG[k.loc] + '">' + k.loc + "</b><b>" + k.who + "</b><b>" + k.how + "</b></span>";
  }

  /* ------------------------------------------------------------ frame: drawers */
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
      place(id);
    }
    if (narrow.matches && !opts.noScroll) {
      p.scrollIntoView({ block: "start", behavior: opts.instant ? "auto" : "smooth" });
    } else if (!narrow.matches && !opts.noShelfScroll) {
      var shelf = document.getElementById("shelf");
      var left = p.offsetLeft;
      if (left < shelf.scrollLeft || left + 300 > shelf.scrollLeft + shelf.clientWidth) shelf.scrollTo({ left: Math.max(0, left - 40 * 2), behavior: "smooth" });
    }
    if (opts.focus) {
      var h = p.querySelector("h1, h2");
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
    updateProgress();
    hidePop();
    p.dispatchEvent(new CustomEvent("panelopen"));
  }
  function setHash(h) { if (location.hash !== "#" + h) history.replaceState(null, "", "#" + h); }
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
      if (/^R-\d{4}$/.test(target)) place(panel.id, target);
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

  /* ------------------------------------------------------------ frame: links and keyboard */
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (a.classList.contains("demo")) { e.preventDefault(); return; }
    if (a.hasAttribute("data-rid") && !a.closest(".popover .pop-actions")) { e.preventDefault(); showRecord(a, a.getAttribute("data-rid")); return; }
    if (a.hasAttribute("data-cid") && !a.closest(".popover .pop-actions")) { e.preventDefault(); showClaim(a, a.getAttribute("data-cid")); return; }
    var href = a.getAttribute("href") || "";
    if (href.charAt(0) === "#" && href.length > 1) {
      e.preventDefault();
      hidePop();
      goTo(href.slice(1), { focus: a.closest(".panel-nav") != null });
    }
  });
  window.addEventListener("hashchange", function () { goTo(location.hash.slice(1)); });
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

  /* ------------------------------------------------------------ frame: popover */
  var popAnchor = null;
  function showPop(anchor, html, wide) {
    if (popAnchor === anchor && !pop.hidden) { hidePop(true); return; }
    if (popAnchor) popAnchor.removeAttribute("aria-expanded");
    popAnchor = anchor;
    anchor.setAttribute("aria-expanded", "true");
    pop.className = "popover" + (wide ? " wide" : "");
    pop.innerHTML = '<button class="close" type="button" aria-label="Close">×</button>' + html;
    pop.hidden = false;
    pop.scrollTop = 0;
    if (narrow.matches && wide) {
      pop.style.left = ""; pop.style.top = "";
    } else {
      var r = anchor.getBoundingClientRect();
      var pw = pop.offsetWidth, ph = pop.offsetHeight;
      var left = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 8);
      var top = r.bottom + 8;
      if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 8);
      if (top + ph > window.innerHeight - 8) top = Math.max(8, window.innerHeight - ph - 8);
      pop.style.left = left + "px";
      pop.style.top = top + "px";
    }
    pop.querySelector(".close").addEventListener("click", function () { hidePop(true); });
  }
  function hidePop(refocus) {
    if (pop.hidden) return;
    pop.hidden = true;
    if (popAnchor) {
      popAnchor.removeAttribute("aria-expanded");
      if (refocus === true && popAnchor.focus) popAnchor.focus({ preventScroll: true });
    }
    popAnchor = null;
  }
  document.addEventListener("click", function (e) {
    if (!pop.hidden && !pop.contains(e.target) && e.target !== popAnchor && !(popAnchor && popAnchor.contains(e.target))) hidePop();
  });
  window.addEventListener("resize", function () { hidePop(); });
  pop.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-rid], a[data-cid]");
    if (a && !a.closest(".pop-actions")) {
      e.preventDefault(); e.stopPropagation();
      var keep = popAnchor;
      if (a.hasAttribute("data-rid")) { popAnchor = null; showRecord(keep, a.getAttribute("data-rid")); }
      else { popAnchor = null; showClaim(keep, a.getAttribute("data-cid")); }
    }
  });

  /* ------------------------------------------------------------ record: M1 entry cards, M2 codes with reasons */
  var RELS = { extends: "extends", critiques: "critiques", answers: "answers" };
  function changedAxes(id) {
    var rep = R[id].rep || {}, out = [];
    if (rep.method_axes) for (var i = 0; i < 6; i++) if (rep.method_axes.charAt(i) !== R[id].ax.charAt(i)) out.push({ q: AX[i][0], was: poleName(i, rep.method_axes.charAt(i)), now: poleName(i, R[id].ax.charAt(i)) });
    if (rep.knowing) {
      var a = rep.knowing.split("|"), b = R[id].kn.split("|"), names = ["location", "knower", "decision"];
      for (var j = 0; j < 3; j++) if (a[j] !== b[j]) out.push({ q: names[j], was: a[j], now: b[j] });
    }
    return out;
  }
  function recordHtml(id) {
    var w = R[id], both = w.m.length === 2;
    var where = both ? "in both catalogues" : (w.m === "M" ? D.names.M : D.names.E) + " only";
    var h = '<div class="pop-kind">Register · ' + id + " · " + escHtml(where) + "</div>";
    h += '<div class="rec-title">' + escHtml(w.a) + " (" + escHtml(w.y) + "). <em>" + md(w.t).replace(/<\/?em>/g, "") + "</em></div>";
    h += '<p class="rec-meta">' + [w.tr, w.pe, w.ty, "claim type: " + w.ct].map(escHtml).join(" · ") + "</p>";
    h += '<p class="rec-in"><span>In</span> ' + Object.keys(w.s).map(function (k) {
      return '<a href="' + (k === DOC ? "#" + id : D.slugs[k] + ".html#" + id) + '"><em>' + escHtml(D.names[k]) + "</em>, §" + escHtml(D.sections[w.s[k]] || "") + "</a>";
    }).join("; ") + "</p>";
    var codes = "";
    if (inM(id)) {
      codes += '<div class="rec-codes"><div class="rec-codes-h">Six axes ' + fpM(id, true) + "</div><ol class=\"rec-axes\">";
      for (var i = 0; i < 6; i++) codes += '<li><span>' + escHtml(AX[i][0]) + '</span> <b class="pole c-' + POLE[w.ax.charAt(i)] + '">' + escHtml(poleName(i, w.ax.charAt(i))) + "</b></li>";
      codes += "</ol></div>";
    }
    if (inE(id)) {
      var k = knowing(id);
      codes += '<div class="rec-codes"><div class="rec-codes-h">Three questions</div><ol class="rec-axes">' +
        "<li><span>Where is knowledge located?</span> <b class=\"ans lg-" + LOCG[k.loc] + '">' + k.loc + "</b></li>" +
        "<li><span>Who counts as a knower?</span> <b class=\"ans\">" + k.who + "</b></li>" +
        "<li><span>How are rival claims decided?</span> <b class=\"ans\">" + k.how + "</b></li></ol></div>";
    }
    h += '<div class="rec-codegrid' + (both ? " two" : "") + '">' + codes + "</div>";
    var ch = changedAxes(id);
    h += '<details class="rec-why"><summary>Why these codes</summary><p>' + linkIds(md(w.why)) + "</p>" +
      (ch.length ? '<p class="rec-changed"><strong>Changed in the coding review:</strong> ' + ch.map(function (c) { return escHtml(c.q) + ", " + escHtml(c.was) + " → " + escHtml(c.now); }).join("; ") + ".</p>" : "") +
      '<p class="pop-note">From the coding log, published with the register: one paragraph per entry.</p></details>';
    h += '<p class="rec-sum"><strong>Summary.</strong> ' + linkIds(md(w.sum)) + "</p>";
    if (w.sb && w.sb !== "the work") h += '<p class="rec-small"><strong>Summary basis.</strong> ' + linkIds(md(w.sb)) + "</p>";
    h += '<p class="rec-small"><strong>Reading</strong> (the author\'s interpretation). ' + linkIds(md(w.rd.replace(/^A reading: (.)/, function (m, c) { return c.toUpperCase(); }))) + "</p>";
    if (w.ln.length) h += '<p class="rec-small"><strong>Links.</strong> ' + w.ln.map(function (l) { return RELS[l[1]] + " " + ridChip(l[0]); }).join("; ") + "</p>";
    if (w.lf.length) h += '<p class="rec-small"><strong>Linked from.</strong> ' + w.lf.map(function (l) { return ridChip(l[0]) + " (" + RELS[l[1]] + ")"; }).join("; ") + "</p>";
    h += '<p class="pop-note">Bibliographic check: ' + escHtml(w.chk) + ".</p>";
    var acts = [];
    if (inDoc(id) && document.getElementById(id)) acts.push('<a class="primary" href="#' + id + '">Go to the entry</a>');
    Object.keys(w.s).forEach(function (k) { if (k !== DOC) acts.push('<a' + (acts.length ? "" : ' class="primary"') + ' href="' + D.slugs[k] + ".html#" + id + '">Read it in ' + D.numbers[k] + " " + escHtml(D.names[k].replace("Catalogue of ", "")) + " →</a>"); });
    if (DOC !== "R") acts.push('<a href="' + D.slugs.R + ".html#" + id + '">In the register</a>');
    acts.push('<a href="' + proposeHref(id) + '">Propose a change</a>');
    h += '<div class="pop-actions">' + acts.join("") + "</div>";
    return h;
  }
  function proposeHref(id) {
    var w = R[id];
    var lines = ["Entry: " + id + " · " + w.a + " (" + w.y + "). " + w.t.replace(/\*/g, ""), "Version: " + D.version, ""];
    if (inM(id)) lines.push("Six axes as coded: " + w.ax.split("").map(function (c, i) { return poleName(i, c); }).join(" · "));
    if (inE(id)) lines.push("Three questions as coded: " + w.kn.replace(/\|/g, " · "));
    lines.push("", "What I propose (a code, the summary, the record, a link), and why:", "", "");
    return "mailto:" + D.propose + "?subject=" + encodeURIComponent("Register " + id + ": a proposed change (version " + D.version + ")") + "&body=" + encodeURIComponent(lines.join("\n"));
  }
  function showRecord(anchor, id) {
    if (!R[id]) return;
    showPop(anchor, recordHtml(id), true);
    trailAdd(id);
  }
  function showClaim(anchor, id) {
    var c = D.claims[id];
    if (!c) return;
    showPop(anchor,
      '<div class="pop-kind">Claims ledger · ' + id + "</div>" +
      '<p class="pop-meta"><span class="status">' + escHtml(c.status) + '</span> <span class="grade-t">Grade: ' + escHtml(c.grade) + "</span></p>" +
      '<div class="pop-entry">' + linkIds(md(c.st)) + "</div>" +
      (c.basis.length ? '<p class="pop-small"><strong>Basis.</strong> ' + c.basis.map(function (b) { return R[b] ? ridChip(b) : escHtml(b); }).join("; ") + "</p>" : "") +
      (c.change ? '<p class="pop-small"><strong>What would change it.</strong> ' + linkIds(md(c.change)) + "</p>" : "") +
      '<div class="pop-actions"><a class="primary" href="' + claimHref(id) + '">' + (claimHref(id).charAt(0) === "#" ? "See it in the ledger →" : "See it in the other catalogue →") + "</a></div>", true);
  }

  /* glossary */
  function showGloss(span) {
    var term = span.getAttribute("data-gl");
    var def = D.glossary[term];
    if (!def) return;
    var slug = term.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    showPop(span, '<div class="pop-kind">Glossary</div><dfn>' + escHtml(term) + "</dfn><div>" + linkIds(def) + '</div><div class="pop-actions"><a href="#gl-' + slug + '">All terms</a></div>');
  }
  var glTimer = null;
  $$(".gl:not(.demo)").forEach(function (s) {
    s.setAttribute("role", "button");
    s.addEventListener("click", function () { showGloss(s); });
    s.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showGloss(s); } });
    s.addEventListener("mouseenter", function () { if (!narrow.matches) glTimer = setTimeout(function () { if (popAnchor !== s) showGloss(s); }, 350); });
    s.addEventListener("mouseleave", function () { clearTimeout(glTimer); });
  });

  /* ------------------------------------------------------------ frame: settings, citation */
  $("[data-theme-toggle]").addEventListener("click", function () {
    var root = document.documentElement;
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    store.set("cat-theme", root.dataset.theme);
    store.set("site-theme", root.dataset.theme);   // one choice for the whole site: the index, things.html and every guided edition
  });
  $("[data-size-toggle]").addEventListener("click", function () {
    var root = document.documentElement;
    var next = { "": "l", l: "xl", xl: "" }[root.dataset.size || ""];
    if (next) root.dataset.size = next; else delete root.dataset.size;
    store.set("cat-size", next);
  });
  $$("[data-copy-cite]").forEach(function (b) {
    b.addEventListener("click", function () {
      var done = function () { var t = b.textContent; b.textContent = "Copied"; setTimeout(function () { b.textContent = t; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(CITE).then(done, function () { window.prompt("Citation", CITE); });
      else window.prompt("Citation", CITE);
    });
  });

  /* ------------------------------------------------------------ fingerprint: M4 beside each entry heading (added at run time; the text is unchanged) */
  $$(".prose h3[id^='R-']").forEach(function (h) {
    var id = h.id;
    if (!R[id]) return;
    var g = "";
    if ((DOC === "M" || DOC === "R") && inM(id)) g += fpM(id);
    if ((DOC === "E" || DOC === "R") && inE(id)) g += fpE(id);
    if (R[id].m.length === 2) g += '<span class="fp-both" title="In both catalogues">both</span>';
    var b = el("button", { "class": "fp-btn", type: "button", "aria-label": "Codes of " + id + ", with the reasons" }, g);
    b.addEventListener("click", function () { showRecord(b, id); });
    h.appendChild(b);
  });

  /* ------------------------------------------------------------ bookmark
     One ribbon per page, placed only when the reader presses it ("bookmark:<slug>", shown by the index). */
  var BM_KEY = "bookmark:" + SLUG;
  var bmNodes = $$(".panel:not(#cover) .prose p, .panel:not(#cover) .prose li").filter(function (n) {
    return !n.closest("figure, table, nav, .explore") && !(n.tagName === "LI" && n.querySelector("p"));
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

  /* ------------------------------------------------------------ trail: M12
     The entries opened in this visit, across the three pages of the dataset. Kept in memory
     only, unless the reader presses "Remember": then the trail, and where the reader stopped,
     are kept in this browser under "cat-trail" until they press "Forget". */
  var TRAIL_KEY = "cat-trail";
  var trail = { remember: false, items: [], place: null };
  (function () {
    var saved;
    try { saved = JSON.parse(store.get(TRAIL_KEY) || "null"); } catch (err) { saved = null; }
    if (saved && saved.remember) trail = { remember: true, items: (saved.items || []).filter(function (x) { return R[x]; }), place: saved.place || null };
  })();
  var lastPlace = trail.place;
  function trailSave() {
    if (trail.remember) store.set(TRAIL_KEY, JSON.stringify(trail));
    var n = $(".trail-n");
    if (n) n.textContent = trail.items.length;
  }
  function trailAdd(id) {
    trail.items = trail.items.filter(function (x) { return x !== id; });
    trail.items.unshift(id);
    if (trail.items.length > 60) trail.items.length = 60;
    trail.place = { doc: DOC, anchor: id, label: id + " · " + shortName(id), at: Date.now(), page: hrefFor(id).charAt(0) === "#" ? SLUG + ".html#" + id : hrefFor(id) };
    trailSave();
  }
  function place(panelId, anchor) {
    if (panelId === "cover" && !anchor) return;
    var p = document.getElementById(panelId);
    if (!p) return;
    trail.place = { doc: DOC, anchor: anchor || panelId, label: D.names[DOC].replace("Catalogue of ", "") + " · " + (anchor ? anchor + " · " + shortName(anchor) : p.querySelector(".spine-label").textContent), at: Date.now(), page: SLUG + ".html#" + (anchor || panelId) };
    trailSave();
  }
  function trailHtml() {
    var h = '<div class="pop-kind">Your trail through the register</div>';
    if (!trail.items.length) h += '<p class="pop-small">Entries you open, on any of the three pages, are listed here, newest first.</p>';
    else h += '<ol class="trail-list">' + trail.items.map(function (x) { return "<li>" + ridChip(x) + ' <span class="trail-where">' + (R[x].m.length === 2 ? "both" : R[x].m === "M" ? D.numbers.M : D.numbers.E) + "</span></li>"; }).join("") + "</ol>";
    h += '<div class="trail-tools"><button type="button" class="chip" data-trail-remember aria-pressed="' + trail.remember + '">' + (trail.remember ? "Remembered in this browser" : "Remember in this browser") + '</button>' +
      '<button type="button" class="chip" data-trail-forget>Forget</button></div>' +
      '<p class="pop-note">' + (trail.remember ? "Your trail and where you stopped are kept in this browser only, until you press Forget." : "Kept only while this page is open. Press Remember to keep the trail, and where you stopped, in this browser.") + "</p>";
    return h;
  }
  var trailBtn = $("[data-trail]");
  trailBtn.addEventListener("click", function () { showPop(trailBtn, trailHtml(), true); });
  pop.addEventListener("click", function (e) {
    if (e.target.closest("[data-trail-remember]")) {
      trail.remember = !trail.remember;
      if (trail.remember) trailSave(); else store.del(TRAIL_KEY);
      popAnchor = null; showPop(trailBtn, trailHtml(), true);
    } else if (e.target.closest("[data-trail-forget]")) {
      trail = { remember: false, items: [], place: null };
      store.del(TRAIL_KEY); trailSave();
      popAnchor = null; showPop(trailBtn, trailHtml(), true);
    }
  });
  trailSave();
  (function () {
    var r = $(".trail-resume");
    if (!r || !lastPlace || !trail.remember) return;
    r.hidden = false;
    var a = r.querySelector("a");
    a.setAttribute("href", lastPlace.doc === DOC ? "#" + lastPlace.anchor : lastPlace.page);
    a.querySelector("span").textContent = lastPlace.label;
  })();

  /* ------------------------------------------------------------ explorables */
  var builders = {};
  function seg(options, value, onChange) {
    var s = el("div", { "class": "seg", role: "group" });
    options.forEach(function (o) {
      var b = el("button", { type: "button", "aria-pressed": String(o[0] === value) }, o[1]);
      b.addEventListener("click", function () {
        $$("button", s).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        onChange(o[0]);
      });
      s.appendChild(b);
    });
    return s;
  }
  function select(options, value, onChange, label) {
    var w = el("label", { "class": "sel" }, label ? '<span>' + escHtml(label) + "</span>" : "");
    var s = el("select");
    options.forEach(function (o) { var op = el("option", { value: o[0] }, escHtml(o[1])); if (o[0] === value) op.selected = true; s.appendChild(op); });
    s.addEventListener("change", function () { onChange(s.value); });
    w.appendChild(s);
    return w;
  }
  function chipList(list) { return '<p class="chips">' + list.map(ridChip).join(" ") + "</p>"; }
  function yearOf(id) {
    var s = R[id].y, bce = /BCE/.test(s), m;
    if ((m = s.match(/(\d+)(?:st|nd|rd|th)(?:–(\d+)(?:st|nd|rd|th))? c\./))) {
      var a = +m[1], b = m[2] ? +m[2] : a;
      return bce ? [-a * 100, -(b - 1) * 100] : [(a - 1) * 100, b * 100];
    }
    var n = (s.match(/\d{2,4}/g) || []).map(Number);
    if (!n.length) return [0, 0];
    var lo = Math.min.apply(null, n), hi = Math.max.apply(null, n);
    return bce ? [-hi, -lo] : [lo, hi];
  }
  function periodOf(id) {
    var y = yearOf(id)[0];
    return y < 1600 ? "Before 1600" : y < 1800 ? "1600–1799" : y < 1900 ? "1800–1899" : y < 1950 ? "1900–1949" : y < 1980 ? "1950–1979" : y < 2000 ? "1980–1999" : "2000 onwards";
  }

  /* ---- field: M3 every work as one mark; lenses rearrange the same marks (M5) */
  builders.field = function (box, fig) {
    var start = fig.getAttribute("data-lens") || "R";
    var lens = start === "R" ? "R" : start;
    var groupBy = { R: "member", M: "sec", E: "sec" };
    var hilite = "";
    var GBY = {
      R: [["member", "Catalogue"], ["tradition", "Tradition"], ["period", "Period of first publication"], ["type", "Type of work"], ["check", "Bibliographic check"]],
      M: [["sec", "Section"]].concat(AX.map(function (a, i) { return ["ax" + i, "Axis " + (i + 1) + ": " + a[0]]; })),
      E: [["sec", "Section"], ["q0", "Where is knowledge located?"], ["q1", "Who counts as a knower?"], ["q2", "How are rival claims decided?"]]
    };
    var HL = {
      R: [["", "Highlight nothing"], ["shared", "Highlight the 30 works in both"]],
      M: [["", "Highlight nothing"]].concat((D.m ? D.m.families : []).map(function (f, i) { return ["fam" + i, "Family: " + f.name]; })),
      E: [["", "Highlight nothing"]].concat((D.e ? D.e.modes : []).map(function (m, i) { return ["mode" + i, "Mode (works that fit it): " + m.name]; }))
    };
    var head = el("div", { "class": "field-tools" });
    var lensSeg = seg([["R", "Register · " + ALL.length], ["M", D.numbers.M + " Methods · " + ALL.filter(inM).length], ["E", D.numbers.E + " Epistemology · " + ALL.filter(inE).length]], lens, function (v) { lens = v; hilite = ""; tools(); paint(); layout(); });
    head.appendChild(lensSeg);
    var opts = el("div", { "class": "field-opts" });
    head.appendChild(opts);
    var key = el("div", { "class": "field-key" });
    var stage = el("div", { "class": "field", role: "group", "aria-label": "Works in the register; use the arrow keys to move between them" });
    var hint = el("p", { "class": "field-hint" });
    box.appendChild(head); box.appendChild(key); box.appendChild(stage); box.appendChild(hint);
    var marks = {}, labels = [];
    ALL.forEach(function (id, n) {
      var b = el("button", { "class": "mk" + (R[id].m.length === 2 ? " sh" : ""), type: "button", tabindex: n ? "-1" : "0", "data-id": id, "aria-label": id + " " + shortName(id) });
      b.addEventListener("click", function () { showRecord(b, id); });
      b.addEventListener("mouseenter", function () { hint.innerHTML = '<b>' + id + "</b> · " + escHtml(R[id].a) + " (" + escHtml(R[id].y) + "). <em>" + md(R[id].t).replace(/<\/?em>/g, "") + "</em>"; });
      marks[id] = b; stage.appendChild(b);
    });
    function tools() {
      opts.innerHTML = "";
      opts.appendChild(select(GBY[lens], groupBy[lens], function (v) { groupBy[lens] = v; layout(); }, "Group by"));
      opts.appendChild(select(HL[lens], hilite, function (v) { hilite = v; paint(); }, ""));
    }
    function inLens(id) { return lens === "R" || R[id].m.indexOf(lens) >= 0; }
    function highlighted(id) {
      if (!hilite) return null;
      if (hilite === "shared") return R[id].m.length === 2;
      if (hilite.indexOf("fam") === 0) return D.m.families[+hilite.slice(3)].reps.indexOf(id) >= 0;
      if (hilite.indexOf("mode") === 0) {
        var md_ = D.e.modes[+hilite.slice(4)], k = R[id].kn.split("|");
        return inE(id) && md_.answers.every(function (s, i) { return s.indexOf(k[i]) >= 0; });
      }
      return null;
    }
    function paint() {
      var nH = 0;
      ALL.forEach(function (id) {
        var b = marks[id], w = R[id], h = "";
        if (lens === "M" && inM(id)) h = w.ax.split("").map(function (c) { return '<i class="c-' + POLE[c] + '"></i>'; }).join("");
        else if (lens === "E" && inE(id)) h = '<i class="lg-' + LOCG[w.kn.split("|")[0]] + '"></i>';
        else if (lens === "R") h = w.m === "ME" ? '<i class="cat-M"></i><i class="cat-E"></i>' : '<i class="cat-' + w.m + '"></i>';
        b.innerHTML = h;
        var hl = highlighted(id);
        if (hl) nH++;
        b.classList.toggle("out", !inLens(id) || hl === false);
        b.classList.toggle("hl", !!hl);
      });
      key.innerHTML = lens === "M" ? '<span class="k c-a">Pole A</span><span class="k c-b">Pole B</span><span class="k c-x">Both</span><span class="k c-na">Not applicable</span><span>Each mark: axes 1–6, left to right</span>'
        : lens === "E" ? '<span class="k lg-carrier">Location: what carries it</span><span class="k lg-arrangement">what arrangement produces it</span><span class="k lg-position">from what position</span>'
        : '<span class="k cat-M">' + escHtml(D.names.M) + '</span><span class="k cat-E">' + escHtml(D.names.E) + "</span>";
      key.innerHTML += '<span class="k-sh">Outlined: in both catalogues</span>' + (hilite ? '<span class="k-hl">' + nH + " highlighted</span>" : "");
    }
    function groupKey(id) {
      var w = R[id], g = groupBy[lens];
      if (g === "member") return w.m === "M" ? "Only in the " + D.names.M : w.m === "E" ? "Only in the " + D.names.E : "In both catalogues";
      if (g === "tradition") return w.tr;
      if (g === "period") return periodOf(id);
      if (g === "type") return w.ty;
      if (g === "check") return w.chk;
      if (g === "sec") return "§" + D.sections[w.s[lens]];
      if (g.charAt(0) === "a") { var i = +g.slice(2), c = w.ax.charAt(i); return { A: AX[i][1], B: AX[i][2], X: "Both", "-": "Not applicable" }[c]; }
      return w.kn.split("|")[+g.slice(1)];
    }
    function groups() {
      var out = {}, order = [];
      ALL.forEach(function (id) {
        if (!inLens(id)) return;
        var k = groupKey(id);
        if (!out[k]) { out[k] = []; order.push(k); }
        out[k].push(id);
      });
      var g = groupBy[lens];
      if (g === "member") order = ["Only in the " + D.names.M, "In both catalogues", "Only in the " + D.names.E];
      else if (g === "sec") order.sort(function (a, b) { return parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10); });
      else if (g === "period") order = ["Before 1600", "1600–1799", "1800–1899", "1900–1949", "1950–1979", "1980–1999", "2000 onwards"].filter(function (k) { return out[k]; });
      else if (g.charAt(0) === "a") { var i = +g.slice(2); order = [AX[i][1], AX[i][2], "Both", "Not applicable"].filter(function (k) { return out[k]; }); }
      else if (g === "check") order = ["verified", "standard record", "partly"].filter(function (k) { return out[k]; });
      else order.sort(function (a, b) { return out[b].length - out[a].length || (a < b ? -1 : 1); });
      var res = order.map(function (k) { return [k, out[k]]; });
      if (lens !== "R") res.push(["Not in this catalogue", ALL.filter(function (id) { return !inLens(id); })]);
      return res;
    }
    var order = [];
    function layout() {
      var w = stage.clientWidth || box.clientWidth || 600;
      var sw = w < 520 ? 18 : 24, sh = w < 520 ? 11 : 14, gap = 3;
      var per = Math.max(1, Math.floor((w + gap) / (sw + gap)));
      stage.style.setProperty("--mw", sw + "px"); stage.style.setProperty("--mh", sh + "px");
      labels.forEach(function (l) { l.remove(); }); labels = [];
      var y = 0; order = [];
      groups().forEach(function (g) {
        var l = el("div", { "class": "fl" + (g[0] === "Not in this catalogue" ? " out" : "") }, "<b>" + escHtml(g[0]) + "</b> · " + g[1].length);
        l.style.transform = "translate(0," + y + "px)";
        stage.appendChild(l); labels.push(l);
        y += 22;
        g[1].forEach(function (id, n) {
          marks[id].style.transform = "translate(" + (n % per) * (sw + gap) + "px," + (y + Math.floor(n / per) * (sh + gap)) + "px)";
          order.push(id);
        });
        y += Math.ceil(g[1].length / per) * (sh + gap) + 14;
      });
      stage.style.height = y + "px";
    }
    stage.addEventListener("keydown", function (e) {
      var b = e.target.closest(".mk");
      if (!b) return;
      var i = order.indexOf(b.getAttribute("data-id")), j = i;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") j = Math.min(order.length - 1, i + 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = Math.max(0, i - 1);
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = order.length - 1;
      else return;
      e.preventDefault(); e.stopPropagation();
      b.setAttribute("tabindex", "-1");
      var nb = marks[order[j]];
      nb.setAttribute("tabindex", "0"); nb.focus();
      nb.dispatchEvent(new Event("mouseenter"));
    });
    tools(); paint();
    hint.textContent = "Point at a mark to see the work; choose it to open its entry.";
    var p = fig.closest(".panel");
    /* marks move only when the reader changes the lens or the grouping; layouts caused by
       opening the panel or resizing the window place them at once */
    function relayout() {
      if (!stage.offsetParent) return;
      stage.classList.add("still");
      layout();
      void stage.offsetWidth;
      stage.classList.remove("still");
    }
    if (p) p.addEventListener("panelopen", function () { setTimeout(relayout, 30); setTimeout(relayout, 480); });
    window.addEventListener("resize", relayout);
    relayout();
    setTimeout(relayout, 450);
  };
  builders.checks = function (box, fig) {
    fig.setAttribute("data-lens", "R");
    builders.field(box, fig);
    var s = $("select", box);
    if (s) { s.value = "check"; s.dispatchEvent(new Event("change")); }
  };

  /* ---- axes (§3): choose a pole, see its works */
  builders.axes = function (box) {
    var M = ALL.filter(inM), sel = null;
    var grid = el("div", { "class": "axes-grid" }), out = el("div", { "class": "axes-out" });
    AX.forEach(function (a, i) {
      var n = { A: 0, B: 0, X: 0, "-": 0 };
      M.forEach(function (id) { n[R[id].ax.charAt(i)]++; });
      var row = el("div", { "class": "axes-row" });
      row.innerHTML = '<span class="axes-name">' + (i + 1) + " " + escHtml(a[0]) + "</span>";
      [["A", a[1]], ["X", "Both"], ["B", a[2]], ["-", "n/a"]].forEach(function (p) {
        var b = el("button", { type: "button", "class": "pole-btn c-" + POLE[p[0]], "aria-pressed": "false" }, escHtml(p[1]) + ' <span class="n">' + n[p[0]] + "</span>");
        b.addEventListener("click", function () {
          var same = sel && sel[0] === i && sel[1] === p[0];
          $$(".pole-btn", grid).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
          sel = same ? null : [i, p[0]];
          if (sel) b.setAttribute("aria-pressed", "true");
          show();
        });
        row.appendChild(b);
      });
      grid.appendChild(row);
    });
    function show() {
      if (!sel) { out.innerHTML = '<p class="muted">Choose a pole on any axis.</p>'; return; }
      var list = M.filter(function (id) { return R[id].ax.charAt(sel[0]) === sel[1]; });
      out.innerHTML = "<p><strong>" + escHtml(AX[sel[0]][0]) + ": " + escHtml(poleName(sel[0], sel[1])) + "</strong> · " + list.length + " works</p>" +
        '<ul class="worklist">' + list.map(function (id) { return "<li>" + fpM(id) + " " + ridChip(id) + "</li>"; }).join("") + "</ul>";
    }
    box.appendChild(grid); box.appendChild(out); show();
  };

  /* ---- matrix (§14.1): works × axes, sortable (Bertin) */
  builders.matrix = function (box) {
    var M = ALL.filter(inM), sortAxis = -1;
    var rank = { A: 0, X: 1, B: 2, "-": 3 };
    var tools = el("div", { "class": "matrix-tools" }, "<span>Sort by</span>");
    var wrap = el("div", { "class": "matrix-wrap" });
    var opts = [["-1", "Register order"]].concat(AX.map(function (a, i) { return [String(i), "Axis " + (i + 1)]; }));
    tools.appendChild(seg(opts, "-1", function (v) { sortAxis = +v; draw(); }));
    function draw() {
      var rows = M.slice();
      if (sortAxis >= 0) rows.sort(function (x, y) {
        var a = R[x].ax, b = R[y].ax;
        var k = rank[a.charAt(sortAxis)] - rank[b.charAt(sortAxis)];
        if (k) return k;
        for (var i = 0; i < 6; i++) { var d = rank[a.charAt(i)] - rank[b.charAt(i)]; if (d) return d; }
        return x < y ? -1 : 1;
      });
      var h = '<table class="matrix"><thead><tr><th>Work</th>' + AX.map(function (a, i) { return '<th title="' + escHtml(a[0]) + '"' + (i === sortAxis ? ' class="on"' : "") + ">" + (i + 1) + "</th>"; }).join("") + "</tr></thead><tbody>";
      var prev = null;
      rows.forEach(function (id) {
        var s = R[id].ax;
        h += "<tr" + (sortAxis >= 0 && prev === s ? ' class="same"' : "") + "><th>" + ridChip(id) + "</th>" + s.split("").map(function (c, i) { return '<td class="c-' + POLE[c] + '" title="' + escHtml(AX[i][0] + ": " + poleName(i, c)) + '">' + (c === "-" ? "" : c) + "</td>"; }).join("") + "</tr>";
        prev = s;
      });
      h += "</tbody><tfoot>" + ["A", "B", "X", "-"].map(function (c) {
        return "<tr><th>" + { A: "Pole A", B: "Pole B", X: "Both", "-": "Not applicable" }[c] + "</th>" + AX.map(function (a, i) { return "<td>" + M.filter(function (id) { return R[id].ax.charAt(i) === c; }).length + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tfoot></table>";
      wrap.innerHTML = h;
    }
    box.appendChild(tools); box.appendChild(wrap); draw();
  };

  /* ---- concordance (§14.1): pairs of axes */
  builders.concordance = function (box) {
    var M = ALL.filter(inM), sel = null;
    var grid = el("div", { "class": "conc" }), out = el("div", { "class": "conc-out" });
    var h = '<table class="conc-t"><thead><tr><th></th>' + AX.map(function (a, j) { return j ? '<th title="' + escHtml(a[0]) + '">' + (j + 1) + "</th>" : ""; }).join("") + "</tr></thead><tbody>";
    for (var i = 0; i < 5; i++) {
      h += '<tr><th title="' + escHtml(AX[i][0]) + '">' + (i + 1) + "</th>";
      for (var j = 1; j < 6; j++) {
        if (j <= i) { h += "<td></td>"; continue; }
        var b = pairs(i, j), sh = b.length ? Math.round(100 * b.same.length / b.length) : 0;
        h += '<td><button type="button" class="conc-cell" data-i="' + i + '" data-j="' + j + '" style="--share:' + sh + '%" aria-label="Axes ' + (i + 1) + " and " + (j + 1) + ": " + b.same.length + " of " + b.length + ' same pole"><b>' + sh + '%</b><span>' + b.same.length + "/" + b.length + "</span></button></td>";
      }
      h += "</tr>";
    }
    grid.innerHTML = h + "</tbody></table>";
    function pairs(i, j) {
      var r = M.filter(function (id) { var a = R[id].ax.charAt(i), b = R[id].ax.charAt(j); return "AB".indexOf(a) >= 0 && "AB".indexOf(b) >= 0 && a && b; });
      var res = r.slice();
      res.same = r.filter(function (id) { return R[id].ax.charAt(i) === R[id].ax.charAt(j); });
      res.opp = r.filter(function (id) { return R[id].ax.charAt(i) !== R[id].ax.charAt(j); });
      return res;
    }
    grid.addEventListener("click", function (e) {
      var b = e.target.closest(".conc-cell");
      if (!b) return;
      $$(".conc-cell", grid).forEach(function (x) { x.classList.toggle("on", x === b); });
      var i = +b.getAttribute("data-i"), j = +b.getAttribute("data-j"), p = pairs(i, j);
      function by(list, a, c) { return list.filter(function (id) { return R[id].ax.charAt(i) === a && R[id].ax.charAt(j) === c; }); }
      function block(label, list) { return list.length ? "<p><strong>" + escHtml(label) + "</strong> · " + list.length + "</p>" + chipList(list) : ""; }
      out.innerHTML = "<p><strong>Axis " + (i + 1) + " (" + escHtml(AX[i][0]) + ") × axis " + (j + 1) + " (" + escHtml(AX[j][0]) + ")</strong>: " + p.length + " works coded on a pole of both; " + p.same.length + " on the same pole, " + p.opp.length + " on opposite poles.</p>" +
        block(AX[i][1] + " and " + AX[j][1].toLowerCase(), by(p, "A", "A")) + block(AX[i][2] + " and " + AX[j][2].toLowerCase(), by(p, "B", "B")) +
        block(AX[i][1] + " but " + AX[j][2].toLowerCase(), by(p, "A", "B")) + block(AX[i][2] + " but " + AX[j][1].toLowerCase(), by(p, "B", "A"));
    });
    out.innerHTML = '<p class="muted">Choose a cell. The share is the share of works on the same pole, as in the table above.</p>';
    box.appendChild(grid); box.appendChild(out);
  };

  /* ---- sensitivity (§14.1): recode "both" */
  builders.sensitivity = function (box) {
    var M = ALL.filter(inM), mode = "as";
    var out = el("div", { "class": "sens" });
    box.appendChild(seg([["as", "As coded"], ["A", "Every “both” as pole A"], ["B", "Every “both” as pole B"]], mode, function (v) { mode = v; draw(); }));
    box.appendChild(out);
    function draw() {
      var h = "";
      AX.forEach(function (a, i) {
        var n = { A: 0, B: 0, X: 0 };
        M.forEach(function (id) { var c = R[id].ax.charAt(i); if (n[c] != null) n[c]++; });
        var A = n.A + (mode === "A" ? n.X : 0), B = n.B + (mode === "B" ? n.X : 0), X = mode === "as" ? n.X : 0, tot = n.A + n.B + n.X;
        h += '<div class="sens-row"><span class="sens-name">' + (i + 1) + " " + escHtml(a[0]) + '</span><div class="sens-bar">' +
          '<i class="c-a" style="width:' + (100 * A / tot) + '%">' + escHtml(a[1]) + " " + A + "</i>" + (X ? '<i class="c-x" style="width:' + (100 * X / tot) + '%">' + X + "</i>" : "") +
          '<i class="c-b" style="width:' + (100 * B / tot) + '%">' + escHtml(a[2]) + " " + B + "</i></div>" +
          '<span class="sens-v">' + ((n.A + n.X > n.B) === (n.A > n.B + n.X) ? "Larger pole unchanged" : "Larger pole depends on the recoding") + "</span></div>";
      });
      out.innerHTML = h + '<p class="muted">Works coded not applicable (' + "on each axis, as in the table) are not shown and not recoded.</p>";
    }
    draw();
  };

  /* ---- families (§14.2) */
  builders.families = function (box) {
    var F = D.m.families, sel = 0;
    var list = el("div", { "class": "fam-list" }), out = el("div", { "class": "fam-out" });
    F.forEach(function (f, i) {
      var b = el("button", { type: "button", "class": "chip", "aria-pressed": String(i === sel) }, escHtml(f.name));
      b.addEventListener("click", function () { sel = i; $$(".chip", list).forEach(function (x, k) { x.setAttribute("aria-pressed", String(k === i)); }); show(); });
      list.appendChild(b);
    });
    function show() {
      var f = F[sel];
      out.innerHTML = '<h4>' + escHtml(f.name) + '</h4><p><span class="muted">Typical position:</span> ' + escHtml(f.typical) + "</p>" +
        '<table class="mini"><thead><tr><th>Representative entry</th>' + AX.map(function (a, i) { return '<th title="' + escHtml(a[0]) + '">' + (i + 1) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        f.reps.map(function (id) { return "<tr><th>" + ridChip(id) + "</th>" + R[id].ax.split("").map(function (c, i) { return '<td class="c-' + POLE[c] + '" title="' + escHtml(poleName(i, c)) + '">' + escHtml(c === "-" ? "n/a" : poleName(i, c)) + "</td>"; }).join("") + "</tr>"; }).join("") +
        "</tbody></table>" +
        '<div class="fam-two"><p><span class="muted">What it makes visible</span><br>' + escHtml(f.visible) + '</p><p><span class="muted">What it leaves to other families</span><br>' + escHtml(f.leaves) + "</p></div>";
    }
    box.appendChild(list); box.appendChild(out); show();
  };

  /* ---- test questions (§14.4) */
  builders.questions = function (box) {
    var Q = D.m.tq, q = "qa", sel = 0;
    var top = el("div", { "class": "q-top" });
    var qtext = el("p", { "class": "q-text" });
    top.appendChild(seg([["qa", "Q-A · number words and arithmetic"], ["qb", "Q-B · accompanying material and listening"]], q, function (v) { q = v; show(); }));
    var list = el("div", { "class": "fam-list" }), out = el("div", { "class": "q-out" });
    Q.forEach(function (m, i) {
      var b = el("button", { type: "button", "class": "chip", "aria-pressed": String(i === sel) }, escHtml(m.method.replace(/\s*\(.*\)$/, "")));
      b.addEventListener("click", function () { sel = i; $$(".chip", list).forEach(function (x, k) { x.setAttribute("aria-pressed", String(k === i)); }); show(); });
      list.appendChild(b);
    });
    function show() {
      qtext.innerHTML = "<strong>" + (q === "qa" ? "Q-A." : "Q-B.") + "</strong> " + escHtml(q === "qa" ? D.m.qa : D.m.qb);
      var m = Q[sel], emph = {};
      m.axes.forEach(function (a) { emph[a[0] - 1] = a[1]; });
      out.innerHTML = '<p class="q-method"><strong>' + escHtml(m.method) + "</strong></p><p>" + escHtml(m[q]) + "</p>" +
        '<div class="q-axes">' + AX.map(function (a, i) {
          var e = emph[i];
          return '<div class="q-ax' + (e ? " on" : "") + '"><span>' + (i + 1) + " " + escHtml(a[0]) + "</span>" + (e ? '<b class="pole c-' + POLE[e] + '">' + escHtml(e === "A" ? a[1] : a[2]) + "</b>" : '<b class="pole none">not emphasised</b>') + "</div>";
        }).join("") + "</div>" + (m.ids.length ? chipList(m.ids) : "");
    }
    box.appendChild(top); box.appendChild(qtext); box.appendChild(list); box.appendChild(out); show();
  };

  /* ---- compare: M11 two to four works side by side */
  builders.compare = function (box, fig) {
    var preset = fig.getAttribute("data-preset");
    var pool = ALL.filter(inDoc).sort(function (a, b) { return shortName(a) < shortName(b) ? -1 : 1; });
    var showM = DOC === "M", showE = DOC === "E";
    var presets = [];
    if (preset === "tensions") (DOC === "M" ? D.m.tensions : D.e.tensions).forEach(function (t) { presets.push([DOC === "M" ? t.label + ": " + t.question : t.name, t.pair]); });
    if (preset === "examples") presets.push(["The four examples", D.e.examples]);
    var cur = presets.length ? presets[0][1].slice() : pool.slice(0, 2);
    var top = el("div", { "class": "cmp-top" }), pickers = el("div", { "class": "cmp-pick" }), out = el("div", { "class": "cmp-out" });
    if (presets.length > 1) top.appendChild(select(presets.map(function (p, i) { return [String(i), p[0]]; }), "0", function (v) { cur = presets[+v][1].slice(); draw(); }, preset === "tensions" ? "Tension" : ""));
    function draw() {
      pickers.innerHTML = "";
      cur.forEach(function (id, k) {
        pickers.appendChild(select(pool.map(function (x) { return [x, shortName(x) + " · " + x]; }), id, function (v) { cur[k] = v; draw(); }, "Work " + (k + 1)));
      });
      var rows = [];
      if (showM) AX.forEach(function (a, i) { rows.push([a[0], cur.map(function (id) { return R[id].ax.charAt(i); }), function (c) { return '<b class="pole c-' + POLE[c] + '">' + escHtml(poleName(i, c)) + "</b>"; }]); });
      if (showE) ["Where is knowledge located?", "Who counts as a knower?", "How are rival claims decided?"].forEach(function (qq, i) {
        rows.push([qq, cur.map(function (id) { return R[id].kn.split("|")[i]; }), function (c) { return '<b class="ans' + (i === 0 ? " lg-" + LOCG[c] : "") + '">' + escHtml(c) + "</b>"; }]);
      });
      var h = '<table class="cmp"><thead><tr><th></th>' + cur.map(function (id) { return "<th>" + ridChip(id) + "</th>"; }).join("") + "<th></th></tr></thead><tbody>";
      var agree = 0;
      rows.forEach(function (r) {
        var same = r[1].every(function (c) { return c === r[1][0]; });
        if (same) agree++;
        h += "<tr" + (same ? ' class="agree"' : "") + "><th>" + escHtml(r[0]) + "</th>" + r[1].map(function (c) { return "<td>" + r[2](c) + "</td>"; }).join("") + '<td class="cmp-mark">' + (same ? "same" : "") + "</td></tr>";
      });
      out.innerHTML = h + "</tbody></table><p class=\"muted\">" + (cur.length > 2 ? "All " + cur.length + " works agree" : "The two works agree") + " on " + agree + " of " + rows.length + (showM ? " axes" : " questions") + ".</p>";
    }
    box.appendChild(top); box.appendChild(pickers); box.appendChild(out); draw();
  };

  /* ---- threads: M7 three questions as parallel sets */
  builders.threads = function (box) {
    var E = ALL.filter(inE), sel = null;
    var cols = [[], [], []];
    var count = [{}, {}, {}];
    E.forEach(function (id) { R[id].kn.split("|").forEach(function (c, q) { count[q][c] = (count[q][c] || 0) + 1; }); });
    cols[0] = ["carrier", "arrangement", "position"].reduce(function (a, g) { return a.concat(GROUPS[g].filter(function (c) { return count[0][c]; }).sort(function (x, y) { return count[0][y] - count[0][x]; })); }, []);
    cols[1] = Object.keys(count[1]).sort(function (x, y) { return count[1][y] - count[1][x]; });
    cols[2] = Object.keys(count[2]).sort(function (x, y) { return count[2][y] - count[2][x]; });
    var W = 660, unit = 3.2, gap = 6, X = [130, 290, 480], NW = [10, 110, 10];
    var H = 0, pos = [{}, {}, {}];
    cols.forEach(function (c, q) {
      var y = 24;
      c.forEach(function (code) { pos[q][code] = { y: y, h: count[q][code] * unit }; y += count[q][code] * unit + gap; });
      H = Math.max(H, y);
    });
    var wrap = el("div", { "class": "threads-wrap" }), out = el("div", { "class": "threads-out" });
    box.appendChild(el("p", { "class": "threads-hint" }, "Swipe sideways inside the figure to see the third question."));
    box.appendChild(wrap); box.appendChild(out);
    function bands(q, filter) {
      var map = {}, keys = [];
      E.forEach(function (id) {
        if (filter && !filter(id)) return;
        var k = R[id].kn.split("|"), key = k[q] + "→" + k[q + 1];
        if (!map[key]) { map[key] = 0; keys.push(key); }
        map[key]++;
      });
      return { map: map, keys: keys };
    }
    function draw() {
      var all = [bands(0), bands(1)];
      var f = sel ? function (id) { return R[id].kn.split("|")[sel[0]] === sel[1]; } : null;
      var part = f ? [bands(0, f), bands(1, f)] : null;
      var s = '<svg class="threads" viewBox="0 0 ' + W + " " + (H + 10) + '" role="img" aria-label="Answers to the three questions, joined work by work">';
      ["Where is knowledge located?", "Who counts as a knower?", "How are rival claims decided?"].forEach(function (t, q) {
        s += '<text class="th-h" x="' + (q === 0 ? 4 : q === 1 ? X[1] + NW[1] / 2 : X[2]) + '" y="12" text-anchor="' + (q === 1 ? "middle" : "start") + '">' + t + "</text>";
      });
      [0, 1].forEach(function (q) {
        var outOff = {}, inOff = {};
        var keys = all[q].keys.slice().sort(function (a, b) {
          var A = a.split("→"), B = b.split("→");
          return (cols[q].indexOf(A[0]) - cols[q].indexOf(B[0])) || (cols[q + 1].indexOf(A[1]) - cols[q + 1].indexOf(B[1]));
        });
        var inOrder = keys.slice().sort(function (a, b) {
          var A = a.split("→"), B = b.split("→");
          return (cols[q + 1].indexOf(A[1]) - cols[q + 1].indexOf(B[1])) || (cols[q].indexOf(A[0]) - cols[q].indexOf(B[0]));
        });
        var yIn = {};
        inOrder.forEach(function (k) { var t = k.split("→")[1]; inOff[t] = inOff[t] || 0; yIn[k] = pos[q + 1][t].y + inOff[t]; inOff[t] += all[q].map[k] * unit; });
        keys.forEach(function (k) {
          var p = k.split("→"), n = all[q].map[k], w = n * unit;
          outOff[p[0]] = outOff[p[0]] || 0;
          var y0 = pos[q][p[0]].y + outOff[p[0]] + w / 2, y1 = yIn[k] + w / 2;
          outOff[p[0]] += w;
          var x0 = X[q] + NW[q], x1 = X[q + 1], mx = (x0 + x1) / 2;
          var d = "M" + x0 + "," + y0 + " C" + mx + "," + y0 + " " + mx + "," + y1 + " " + x1 + "," + y1;
          var grp = q === 0 ? LOCG[p[0]] : "";
          s += '<path class="band' + (grp ? " lg-" + grp : "") + (sel ? " dim" : "") + '" d="' + d + '" stroke-width="' + Math.max(1, w - 0.6) + '"><title>' + p[0] + " → " + p[1] + ": " + n + "</title></path>";
          if (part && part[q].map[k]) s += '<path class="band sel" d="' + d + '" stroke-width="' + Math.max(1, part[q].map[k] * unit - 0.6) + '"></path>';
        });
      });
      cols.forEach(function (c, q) {
        c.forEach(function (code) {
          var p = pos[q][code], on = sel && sel[0] === q && sel[1] === code;
          s += '<g class="node' + (on ? " on" : "") + '" data-q="' + q + '" data-c="' + code + '" tabindex="0" role="button" aria-label="' + code + ", " + count[q][code] + ' works">' +
            '<rect x="' + X[q] + '" y="' + p.y + '" width="' + NW[q] + '" height="' + Math.max(2, p.h) + '" class="' + (q === 0 ? "lg-" + LOCG[code] : "") + '"></rect>' +
            '<text x="' + (q === 0 ? X[q] - 6 : q === 1 ? X[q] + 6 : X[q] + NW[q] + 6) + '" y="' + (p.y + Math.max(p.h, 10) / 2 + 4) + '" text-anchor="' + (q === 0 ? "end" : "start") + '">' + code + ' <tspan class="n">' + count[q][code] + "</tspan></text></g>";
        });
      });
      wrap.innerHTML = s + "</svg>";
      if (!sel) { out.innerHTML = '<p class="muted">Choose an answer in any column.</p>'; return; }
      var list = E.filter(f);
      var names = ["location", "knower", "decision"];
      out.innerHTML = "<p><strong>" + names[sel[0]] + ": " + escHtml(sel[1]) + "</strong> · " + list.length + " works</p>" +
        '<ul class="worklist">' + list.map(function (id) { return "<li>" + fpE(id) + " " + ridChip(id) + "</li>"; }).join("") + "</ul>";
    }
    wrap.addEventListener("click", function (e) {
      var g = e.target.closest(".node");
      if (!g) return;
      var q = +g.getAttribute("data-q"), c = g.getAttribute("data-c");
      sel = sel && sel[0] === q && sel[1] === c ? null : [q, c];
      draw();
    });
    wrap.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".node")) { e.preventDefault(); e.target.closest(".node").dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
    draw();
  };

  /* ---- modes (§13.4, §13.5) */
  builders.modes = function (box) {
    var MO = D.e.modes, sel = 0, E = ALL.filter(inE);
    var list = el("div", { "class": "fam-list" }), out = el("div", { "class": "fam-out" });
    MO.forEach(function (m, i) {
      var b = el("button", { type: "button", "class": "chip", "aria-pressed": String(i === sel) }, escHtml(m.name));
      b.addEventListener("click", function () { sel = i; $$(".chip", list).forEach(function (x, k) { x.setAttribute("aria-pressed", String(k === i)); }); show(); });
      list.appendChild(b);
    });
    function fits(m, id) { var k = R[id].kn.split("|"); return m.answers.every(function (s, i) { return s.indexOf(k[i]) >= 0; }); }
    function show() {
      var m = MO[sel], fit = E.filter(function (id) { return fits(m, id); });
      var none = E.filter(function (id) { return !MO.some(function (x) { return fits(x, id); }); }).length;
      out.innerHTML = "<h4>" + escHtml(m.name) + "</h4>" +
        '<div class="mode-ans">' + ["Location", "Knower", "Decision"].map(function (t, i) { return '<p><span class="muted">' + t + "</span><br>" + m.answers[i].map(function (c) { return '<b class="ans' + (i === 0 ? " lg-" + LOCG[c] : "") + '">' + c + "</b>"; }).join(" ") + "</p>"; }).join("") + "</div>" +
        '<div class="fam-two"><p><span class="muted">What it makes easy to ask</span><br>' + escHtml(m.easy) + '</p><p><span class="muted">What it leaves to other modes</span><br>' + escHtml(m.leaves) + "</p></div>" +
        '<p class="mode-case"><span class="muted">In the worked case (§13.5)</span><br>' + escHtml(m.case) + "</p>" +
        "<p><strong>Representative entries</strong></p>" + chipList(m.reps) +
        "<p><strong>Works that fit this mode, read strictly</strong> · " + fit.length + "</p>" +
        '<ul class="worklist">' + fit.map(function (id) { return "<li>" + fpE(id) + " " + ridChip(id) + "</li>"; }).join("") + "</ul>" +
        '<p class="muted">Applying the rule to all ' + E.length + " works: no work fits two modes; " + none + " fit none, and are read from the answers they share with one or more modes.</p>";
    }
    box.appendChild(list); box.appendChild(out); show();
  };

  /* ---- genealogy: M8 the register's links over time */
  builders.genealogy = function (box, fig) {
    var scope = fig.getAttribute("data-scope") || "R";
    var ALL = scopeWorks(scope);
    var SEG = [[-450, 1000, 70], [1000, 1600, 60], [1600, 1800, 90], [1800, 1900, 110], [1900, 1950, 170], [1950, 1980, 230], [1980, 2000, 230], [2000, 2025, 160]];
    var W = SEG.reduce(function (a, s) { return a + s[2]; }, 0) + 40, base = 210, H = 420;
    function x(y) {
      var off = 20;
      for (var i = 0; i < SEG.length; i++) {
        var s = SEG[i];
        if (y <= s[1] || i === SEG.length - 1) return off + Math.max(0, Math.min(1, (y - s[0]) / (s[1] - s[0]))) * s[2];
        off += s[2];
      }
      return off;
    }
    var rel = { extends: true, critiques: true, answers: true }, sel = null;
    var tools = el("div", { "class": "gen-tools" });
    ["extends", "critiques", "answers"].forEach(function (r) {
      var n = 0; ALL.forEach(function (id) { R[id].ln.forEach(function (l) { if (l[1] === r && ALL.indexOf(l[0]) >= 0) n++; }); });
      var b = el("button", { type: "button", "class": "chip rel-" + r, "aria-pressed": "true" }, '<span class="dot"></span>' + r + ' <span class="n">' + n + "</span>");
      b.addEventListener("click", function () { rel[r] = !rel[r]; b.setAttribute("aria-pressed", String(rel[r])); draw(); });
      tools.appendChild(b);
    });
    var wrap = el("div", { "class": "gen-wrap" }), out = el("div", { "class": "gen-out" });
    box.appendChild(tools); box.appendChild(wrap); box.appendChild(out);
    function draw() {
      var s = '<svg class="gen" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Links between works, by year of first publication">';
      var off = 20;
      SEG.forEach(function (sg, i) {
        s += '<line class="gen-tick" x1="' + off + '" x2="' + off + '" y1="' + (base - 190) + '" y2="' + (base + 190) + '"></line><text class="gen-y" x="' + (off + 3) + '" y="' + (H - 4) + '">' + (sg[0] < 0 ? Math.abs(sg[0]) + " BCE" : sg[0]) + "</text>";
        off += sg[2];
      });
      s += '<line class="gen-base" x1="20" x2="' + (W - 20) + '" y1="' + base + '" y2="' + base + '"></line>';
      var focus = sel ? [sel].concat(R[sel].ln.map(function (l) { return l[0]; }), R[sel].lf.map(function (l) { return l[0]; })) : null;
      ALL.forEach(function (id) {
        R[id].ln.forEach(function (l) {
          if (!rel[l[1]] || ALL.indexOf(l[0]) < 0) return;
          var a = x(yearOf(id)[0]), b = x(yearOf(l[0])[0]), up = l[1] === "extends";
          var r = Math.abs(a - b) / 2, h = Math.min(185, Math.max(8, r * 0.9));
          var on = sel && (id === sel || l[0] === sel);
          s += '<path class="arc rel-' + l[1] + (sel ? (on ? " on" : " dim") : "") + '" d="M' + a + "," + base + " C" + a + "," + (base + (up ? -h : h) * 1.33) + " " + b + "," + (base + (up ? -h : h) * 1.33) + " " + b + "," + base + '"></path>';
        });
      });
      ALL.forEach(function (id) {
        var yy = yearOf(id), a = x(yy[0]), b = x(yy[1]);
        var cls = R[id].m === "ME" ? "both" : "cat-" + R[id].m;
        var dim = focus && focus.indexOf(id) < 0;
        if (b - a > 2) s += '<line class="gen-span' + (dim ? " dim" : "") + '" x1="' + a + '" x2="' + b + '" y1="' + base + '" y2="' + base + '"></line>';
        s += '<circle class="gen-dot ' + cls + (dim ? " dim" : "") + (id === sel ? " on" : "") + '" cx="' + a + '" cy="' + base + '" r="' + (id === sel ? 5.5 : 3.6) + '" data-id="' + id + '" tabindex="-1"><title>' + id + " " + escHtml(shortName(id)) + "</title></circle>";
      });
      s += '<text class="gen-lab" x="24" y="18">above: extends</text><text class="gen-lab" x="24" y="' + (H - 22) + '">below: critiques, answers</text>';
      wrap.innerHTML = s + "</svg>";
    }
    wrap.addEventListener("click", function (e) {
      var c = e.target.closest(".gen-dot");
      if (!c) return;
      var id = c.getAttribute("data-id");
      sel = sel === id ? null : id;
      draw();
      out.innerHTML = sel ? "<p>" + ridChip(sel) + " · links " + R[sel].ln.length + ", linked from " + R[sel].lf.length + '</p><p><button type="button" class="chip" data-open="' + sel + '">Open the entry</button></p>' : "";
    });
    out.addEventListener("click", function (e) { var b = e.target.closest("[data-open]"); if (b) showRecord(b, b.getAttribute("data-open")); });
    out.innerHTML = '<p class="muted">Choose a dot to follow one work\'s links. Dots: blue, the Catalogue of Scientific Methods; plum, the Catalogue of Epistemological Science; both colours, in both.</p>';
    draw();
  };

  /* ---- shared helpers for the browse, tally and sections modules */
  function scopeWorks(scope) { return ALL.filter(function (id) { return scope === "R" || R[id].m.indexOf(scope) >= 0; }); }
  function secLabel(id, k) { return (DOC === "R" ? D.numbers[k] + " " : "") + "§" + D.sections[R[id].s[k]]; }
  function workLine(id) {
    var g = "";
    if (inM(id) && DOC !== "E") g += fpM(id);
    if (inE(id) && DOC !== "M") g += " " + fpE(id);
    return "<li>" + g + " " + ridChip(id) + ' <span class="wl-meta">' + escHtml(R[id].tr) + "</span></li>";
  }
  function listBlock(title, list) {
    return "<p><strong>" + title + "</strong> · " + list.length + (list.length === 1 ? " work" : " works") + '</p><ul class="worklist">' + list.map(workLine).join("") + "</ul>";
  }
  function goToNode(node) {
    var panel = node.closest(".panel");
    if (!panel) return;
    openPanel(panel.id, { noScroll: true });
    setTimeout(function () {
      if (narrow.matches) node.scrollIntoView({ block: "center", behavior: "smooth" });
      else { var sc = scroller(panel); sc.scrollTo({ top: node.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 90, behavior: "smooth" }); }
      flash(node);
    }, narrow.matches ? 60 : 380);
  }

  /* ---- browse: the works by any facet (topics, codes, sections, traditions, periods) */
  builders.browse = function (box, fig) {
    var scope = fig.getAttribute("data-scope") || DOC, works = scopeWorks(scope);
    var F = [];
    if (scope === "R") F.push({ k: "cat", name: "Catalogue", val: function (id) { return [R[id].m === "ME" ? "In both" : R[id].m === "M" ? "Only " + D.numbers.M + " Scientific Methods" : "Only " + D.numbers.E + " Epistemological Science"]; } });
    F.push({ k: "sec", name: "Section", val: function (id) { return Object.keys(R[id].s).filter(function (k) { return scope === "R" || k === scope; }).map(function (k) { return secLabel(id, k); }); } });
    F.push({ k: "tr", name: "Tradition", val: function (id) { return [R[id].tr]; } });
    F.push({ k: "pe", name: "Period of first publication", val: function (id) { return [periodOf(id)]; } });
    if (scope !== "E") AX.forEach(function (a, i) { F.push({ k: "ax" + i, name: "Axis " + (i + 1) + ": " + a[0], val: function (id) { return inM(id) ? [{ A: a[1], B: a[2], X: "Both", "-": "Not applicable" }[R[id].ax.charAt(i)]] : []; } }); });
    if (scope !== "M") ["Where is knowledge located?", "Who counts as a knower?", "How are rival claims decided?"].forEach(function (q, i) { F.push({ k: "q" + i, name: q, val: function (id) { return inE(id) ? [R[id].kn.split("|")[i]] : []; } }); });
    F.push({ k: "ct", name: "Claim type", val: function (id) { return [R[id].ct]; } });
    F.push({ k: "ty", name: "Type of work", val: function (id) { return [R[id].ty]; } });
    if (scope === "R") F.push({ k: "chk", name: "Bibliographic check", val: function (id) { return [R[id].chk]; } });
    var sel = {}, q = "", sort = "reg", showAll = false;
    var top = el("div", { "class": "br-top" });
    var input = el("input", { type: "search", placeholder: "Filter by name, title or words in the summary", "aria-label": "Filter the works" });
    top.appendChild(input);
    top.appendChild(select([["reg", "Register order"], ["year", "Year of first publication"], ["name", "Author"]], sort, function (v) { sort = v; draw(); }, "Sort"));
    var clear = el("button", { type: "button", "class": "chip" }, "Clear all");
    top.appendChild(clear);
    var facets = el("div", { "class": "br-facets" }), out = el("div", { "class": "br-out" });
    box.appendChild(top); box.appendChild(facets); box.appendChild(out);
    var open = {};
    function textOk(id) {
      if (!q) return true;
      var hay = norm(id + " " + R[id].a + " " + R[id].y + " " + R[id].t + " " + R[id].sum);
      return q.split(/\s+/).every(function (t) { return hay.indexOf(t) >= 0; });
    }
    function passes(id, except) {
      if (!textOk(id)) return false;
      return F.every(function (f) {
        if (f.k === except || !sel[f.k] || !sel[f.k].length) return true;
        var v = f.val(id);
        return sel[f.k].some(function (x) { return v.indexOf(x) >= 0; });
      });
    }
    function draw() {
      facets.innerHTML = "";
      F.forEach(function (f) {
        var counts = {}, order = [];
        works.forEach(function (id) { if (!passes(id, f.k)) return; f.val(id).forEach(function (v) { if (!(v in counts)) { counts[v] = 0; order.push(v); } counts[v]++; }); });
        var all = {};
        works.forEach(function (id) { f.val(id).forEach(function (v) { all[v] = 1; }); });
        var vals = Object.keys(all);
        if (f.k === "sec") vals.sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); });
        else if (f.k === "pe") vals = ["Before 1600", "1600–1799", "1800–1899", "1900–1949", "1950–1979", "1980–1999", "2000 onwards"].filter(function (v) { return all[v]; });
        else vals.sort(function (a, b) { return (counts[b] || 0) - (counts[a] || 0) || (a < b ? -1 : 1); });
        var n = (sel[f.k] || []).length;
        var d = el("details", { "class": "br-facet" });
        if (open[f.k] || n) d.open = true;
        d.addEventListener("toggle", function () { open[f.k] = d.open; });
        d.innerHTML = "<summary>" + escHtml(f.name) + (n ? ' <span class="br-n">' + n + " chosen</span>" : "") + "</summary>";
        var wrap = el("div", { "class": "br-chips" });
        vals.forEach(function (v) {
          var on = (sel[f.k] || []).indexOf(v) >= 0, c = counts[v] || 0;
          var b = el("button", { type: "button", "class": "chip" + (c ? "" : " zero"), "aria-pressed": String(on) }, escHtml(v) + ' <span class="n">' + c + "</span>");
          b.addEventListener("click", function () {
            sel[f.k] = sel[f.k] || [];
            var i = sel[f.k].indexOf(v);
            if (i >= 0) sel[f.k].splice(i, 1); else sel[f.k].push(v);
            showAll = false; draw();
          });
          wrap.appendChild(b);
        });
        d.appendChild(wrap);
        facets.appendChild(d);
      });
      var res = works.filter(function (id) { return passes(id); });
      if (sort === "year") res.sort(function (a, b) { return yearOf(a)[0] - yearOf(b)[0] || (a < b ? -1 : 1); });
      if (sort === "name") res.sort(function (a, b) { return shortName(a).localeCompare(shortName(b)); });
      var chosen = F.filter(function (f) { return sel[f.k] && sel[f.k].length; }).map(function (f) { return escHtml(f.name) + ": " + sel[f.k].map(escHtml).join(" or "); });
      var shown = showAll ? res : res.slice(0, 60);
      out.innerHTML = '<p class="br-count"><strong>' + res.length + "</strong> of " + works.length + " works" + (chosen.length ? " · " + chosen.join(" · ") : "") + (q ? " · words: “" + escHtml(input.value) + "”" : "") + "</p>" +
        '<ul class="worklist">' + shown.map(workLine).join("") + "</ul>" +
        (res.length > shown.length ? '<p><button type="button" class="chip" data-more>Show all ' + res.length + "</button></p>" : "");
    }
    out.addEventListener("click", function (e) { if (e.target.closest("[data-more]")) { showAll = true; draw(); } });
    input.addEventListener("input", function () { q = norm(input.value.trim()); showAll = false; draw(); });
    clear.addEventListener("click", function () { sel = {}; q = ""; input.value = ""; draw(); });
    draw();
  };

  /* ---- sections at a glance */
  builders.sections = function (box, fig) {
    var scope = fig.getAttribute("data-scope"), works = scopeWorks(scope), by = {};
    works.forEach(function (id) { var s = R[id].s[scope]; (by[s] = by[s] || []).push(id); });
    var keys = Object.keys(by).sort(function (a, b) { return parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10); });
    var grid = el("div", { "class": "sec-grid" });
    keys.forEach(function (k) {
      var list = by[k], name = D.sections[k], num = parseInt(name, 10);
      var ys = list.map(yearOf), lo = Math.min.apply(null, ys.map(function (y) { return y[0]; })), hi = Math.max.apply(null, ys.map(function (y) { return y[1]; }));
      var tr = {};
      list.forEach(function (id) { tr[R[id].tr] = (tr[R[id].tr] || 0) + 1; });
      var top = Object.keys(tr).sort(function (a, b) { return tr[b] - tr[a]; }).slice(0, 3);
      var shared = list.filter(function (id) { return R[id].m.length === 2; }).length;
      var marks = list.map(function (id) {
        return scope === "M" ? '<i class="sm">' + R[id].ax.split("").map(function (c) { return '<b class="c-' + POLE[c] + '"></b>'; }).join("") + "</i>"
          : '<i class="sm one lg-' + LOCG[R[id].kn.split("|")[0]] + '"></i>';
      }).join("");
      var fmt = function (y) { return y < 0 ? -y + " BCE" : String(y); };
      var a = el("a", { "class": "sec-card", href: "#s" + num });
      a.innerHTML = '<span class="sec-num">§' + num + '</span><span class="sec-name">' + escHtml(name.replace(/^\d+ /, "")) + "</span>" +
        '<span class="sec-facts"><b>' + list.length + "</b> works · " + fmt(lo) + "–" + fmt(hi) + (shared ? " · " + shared + " shared" : "") + "</span>" +
        '<span class="sec-marks" aria-hidden="true">' + marks + "</span>" +
        '<span class="sec-tr">' + top.map(function (t) { return escHtml(t) + " " + tr[t]; }).join(" · ") + "</span>";
      grid.appendChild(a);
    });
    box.appendChild(grid);
  };

  /* ---- tally: works under each code, as bars */
  builders.tally = function (box, fig) {
    var dim = fig.getAttribute("data-dim"), scope = fig.getAttribute("data-scope"), out = el("div", { "class": "tally-out" }), wrap = el("div", { "class": "tally" });
    box.appendChild(wrap); box.appendChild(out);
    out.innerHTML = '<p class="muted">Choose a bar to list its works.</p>';
    var rows = [];
    function show(title, list, node) {
      $$(".on", wrap).forEach(function (x) { x.classList.remove("on"); });
      if (node) node.classList.add("on");
      out.innerHTML = listBlock(escHtml(title), list);
    }
    if (dim === "axes") {
      var M = ALL.filter(inM);
      AX.forEach(function (a, i) {
        var row = el("div", { "class": "tally-row" }, '<span class="tally-name">' + (i + 1) + " " + escHtml(a[0]) + "</span>");
        var bar = el("div", { "class": "tally-stack" });
        [["A", a[1]], ["X", "Both"], ["B", a[2]], ["-", "Not applicable"]].forEach(function (p) {
          var list = M.filter(function (id) { return R[id].ax.charAt(i) === p[0]; });
          if (!list.length) return;
          var s = el("button", { type: "button", "class": "c-" + POLE[p[0]], style: "flex:" + list.length, title: p[1] + ": " + list.length }, '<span>' + escHtml(p[1]) + " " + list.length + "</span>");
          s.addEventListener("click", function () { show(a[0] + ": " + p[1], list, s); });
          bar.appendChild(s);
        });
        row.appendChild(bar); wrap.appendChild(row);
      });
      return;
    }
    var works, groups;
    if (dim === "q") {
      works = ALL.filter(inE);
      groups = ["Where is knowledge located?", "Who counts as a knower?", "How are rival claims decided?"].map(function (t, i) { return { title: t, val: function (id) { return R[id].kn.split("|")[i]; }, loc: i === 0 }; });
    } else {
      works = ALL;
      groups = [{ title: dim === "tradition" ? "Tradition" : "Claim type", val: function (id) { return dim === "tradition" ? R[id].tr : R[id].ct; }, split: true }];
    }
    groups.forEach(function (g) {
      var counts = {};
      works.forEach(function (id) { var v = g.val(id); (counts[v] = counts[v] || []).push(id); });
      var keys = Object.keys(counts).sort(function (a, b) { return counts[b].length - counts[a].length || (a < b ? -1 : 1); });
      if (g.loc) keys.sort(function (a, b) { return ["carrier", "arrangement", "position"].indexOf(LOCG[a]) - ["carrier", "arrangement", "position"].indexOf(LOCG[b]) || counts[b].length - counts[a].length; });
      var max = Math.max.apply(null, keys.map(function (k) { return counts[k].length; }));
      var block = el("div", { "class": "tally-group" }, "<h4>" + escHtml(g.title) + "</h4>");
      keys.forEach(function (k) {
        var list = counts[k];
        var b = el("button", { type: "button", "class": "tally-bar" + (g.loc ? " lg-" + LOCG[k] : "") });
        var fill = g.split ? '<i class="cat-M" style="width:' + (100 * list.filter(inM).filter(function (x) { return !inE(x); }).length / max) + '%"></i><i class="both" style="width:' + (100 * list.filter(function (x) { return R[x].m.length === 2; }).length / max) + '%"></i><i class="cat-E" style="width:' + (100 * list.filter(inE).filter(function (x) { return !inM(x); }).length / max) + '%"></i>'
          : '<i style="width:' + (100 * list.length / max) + '%"></i>';
        b.innerHTML = '<span class="tb-label">' + escHtml(k) + '</span><span class="tb-bar">' + fill + '</span><span class="tb-n">' + list.length + "</span>";
        b.addEventListener("click", function () { show(g.title + ": " + k, list, b); });
        block.appendChild(b);
      });
      wrap.appendChild(block);
    });
    if (groups[0].split) wrap.insertAdjacentHTML("afterbegin", '<p class="field-key"><span class="k cat-M">Only ' + escHtml(D.names.M) + '</span><span class="k both-k">In both</span><span class="k cat-E">Only ' + escHtml(D.names.E) + "</span></p>");
  };

  /* ---- sequence (−01 §13.3): location codes, section by section */
  builders.sequence = function (box) {
    var E = ALL.filter(inE), by = {}, out = el("div", { "class": "tally-out" }), wrap = el("div", { "class": "seq" });
    E.forEach(function (id) { var s = R[id].s.E; (by[s] = by[s] || []).push(id); });
    var codes = GROUPS.carrier.concat(GROUPS.arrangement, GROUPS.position);
    var maxN = Math.max.apply(null, Object.keys(by).map(function (k) { return by[k].length; }));
    Object.keys(by).sort(function (a, b) { return parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10); }).forEach(function (k) {
      var list = by[k], name = D.sections[k];
      var row = el("div", { "class": "seq-row" }, '<span class="seq-name">§' + escHtml(name) + ' <span class="muted">' + list.length + "</span></span>");
      var bar = el("div", { "class": "tally-stack", style: "width:" + (100 * list.length / maxN) + "%" });
      codes.forEach(function (c) {
        var l = list.filter(function (id) { return R[id].kn.split("|")[0] === c; });
        if (!l.length) return;
        var s = el("button", { type: "button", "class": "lg-" + LOCG[c], style: "flex:" + l.length, title: c + ": " + l.length }, "<span>" + c + " " + l.length + "</span>");
        s.addEventListener("click", function () { $$(".on", wrap).forEach(function (x) { x.classList.remove("on"); }); s.classList.add("on"); out.innerHTML = listBlock("§" + escHtml(name) + ": " + c, l); });
        bar.appendChild(s);
      });
      row.appendChild(bar); wrap.appendChild(row);
    });
    box.appendChild(el("p", { "class": "field-key" }, '<span class="k lg-carrier">What carries it</span><span class="k lg-arrangement">What arrangement produces it</span><span class="k lg-position">From what position</span>'));
    box.appendChild(wrap); box.appendChild(out);
  };

  /* ---- ledger: filter the claims in this panel */
  builders.ledger = function (box, fig) {
    var panel = fig.closest(".panel"), heads = $$("h4[id^='C-']", panel), blocks = [];
    heads.forEach(function (h) {
      var b = el("div", { "class": "claim-block" });
      h.parentNode.insertBefore(b, h);
      var n = h;
      while (n && !(n !== h && /^H[234]$/.test(n.tagName))) { var next = n.nextElementSibling; b.appendChild(n); n = next; }
      blocks.push([h.id, b]);
    });
    var facets = [["status", "Status"], ["grade", "Grade"]].concat(DOC === "R" ? [["maps", "Catalogue"]] : []);
    var sel = {};
    function val(id, f) { var c = D.claims[id]; return f === "maps" ? c.maps.map(function (m) { return D.numbers[m] + " " + D.names[m].replace("Catalogue of ", ""); }) : [c[f]]; }
    var tools = el("div", { "class": "ledger-tools" }), count = el("p", { "class": "br-count" });
    facets.forEach(function (f) {
      var vals = {};
      blocks.forEach(function (b) { val(b[0], f[0]).forEach(function (v) { vals[v] = (vals[v] || 0) + 1; }); });
      var row = el("div", { "class": "row" }, "<span>" + f[1] + "</span>");
      Object.keys(vals).forEach(function (v) {
        var c = el("button", { type: "button", "class": "chip", "aria-pressed": "false" }, escHtml(v) + ' <span class="n">' + vals[v] + "</span>");
        c.addEventListener("click", function () { sel[f[0]] = sel[f[0]] === v ? null : v; $$(".chip", row).forEach(function (x) { x.setAttribute("aria-pressed", String(x === c && sel[f[0]] === v)); }); apply(); });
        row.appendChild(c);
      });
      tools.appendChild(row);
    });
    function apply() {
      var shown = 0;
      blocks.forEach(function (b) {
        var ok = facets.every(function (f) { return !sel[f[0]] || val(b[0], f[0]).indexOf(sel[f[0]]) >= 0; });
        b[1].hidden = !ok; if (ok) shown++;
      });
      count.textContent = "Showing " + shown + " of " + blocks.length + " claims";
    }
    box.appendChild(tools); box.appendChild(count); apply();
  };

  /* ---- search: works, this page's text, glossary terms, claims */
  function norm(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[‘’]/g, "'").toLowerCase(); }
  (function () {
    var btn = el("button", { "class": "tool search-btn", type: "button", "aria-label": "Search (press /)", title: "Search (press /)" },
      '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m10.3 10.3 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>');
    var tools = $(".topbar-tools");
    tools.insertBefore(btn, tools.firstChild);
    var dlg = el("div", { "class": "search", role: "dialog", "aria-modal": "true", "aria-label": "Search", hidden: "" });
    dlg.innerHTML = '<div class="search-box"><div class="search-head"><input type="search" placeholder="Search works, codes, this page’s text, glossary and claims" aria-label="Search"><button type="button" class="close" aria-label="Close search">×</button></div><div class="search-res" role="listbox"></div><p class="search-foot">Works come from the whole register; text, glossary and claims from this page. <kbd>↑</kbd> <kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close.</p></div>';
    document.body.appendChild(dlg);
    var input = $("input", dlg), res = $(".search-res", dlg), idx = null, hits = [], cur = -1;
    function build() {
      idx = { works: ALL.map(function (id) {
        var w = R[id], codes = "";
        if (inM(id)) codes += w.ax.split("").map(function (c, i) { return poleName(i, c); }).join(" ");
        if (inE(id)) codes += " " + w.kn.replace(/\|/g, " ");
        return { id: id, head: norm(id + " " + w.a + " " + w.y + " " + w.t), rest: norm(w.tr + " " + w.ty + " " + w.ct + " " + codes + " " + w.sum + " " + w.rd) };
      }), nodes: $$(".panel .prose h2, .panel .prose h3, .panel .prose h4, .panel .prose p, .panel .prose li, .panel .prose td").filter(function (n) {
        return !n.closest("figure, .explore, nav") && !(n.tagName === "LI" && n.querySelector("p")) && n.textContent.trim().length > 2;
      }).map(function (n) { return { n: n, t: norm(n.textContent), raw: n.textContent.replace(/\s+/g, " ").trim() }; }) };
    }
    function snippet(raw, toks) {
      var t = norm(raw), i = t.indexOf(toks[0]), start = Math.max(0, i - 60);
      var s = (start ? "…" : "") + raw.slice(start, start + 200) + (start + 200 < raw.length ? "…" : "");
      var h = escHtml(s);
      toks.forEach(function (tk) {
        var re = new RegExp("(" + tk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
        h = h.replace(re, "<mark>$1</mark>");
      });
      return h;
    }
    function run() {
      var q = norm(input.value.trim());
      hits = []; cur = -1;
      if (q.length < 2) { res.innerHTML = '<p class="muted">Type at least two letters: an author, a title, a code such as <em>situated</em> or <em>coherence</em>, a tradition, or any words in the text.</p>'; return; }
      if (!idx) build();
      var toks = q.split(/\s+/);
      var works = idx.works.map(function (w) {
        var sc = 0;
        for (var i = 0; i < toks.length; i++) { var t = toks[i]; if (w.head.indexOf(t) >= 0) sc += 3; else if (w.rest.indexOf(t) >= 0) sc += 1; else return null; }
        return [sc, w.id];
      }).filter(Boolean).sort(function (a, b) { return b[0] - a[0] || (a[1] < b[1] ? -1 : 1); });
      var gl = Object.keys(D.glossary).filter(function (k) { return toks.every(function (t) { return norm(k + " " + D.glossary[k]).indexOf(t) >= 0; }); });
      var cl = Object.keys(D.claims).filter(function (k) { return (DOC === "R" || D.claims[k].maps.indexOf(DOC) >= 0) && toks.every(function (t) { return norm(k + " " + D.claims[k].st).indexOf(t) >= 0; }); });
      var nodes = idx.nodes.filter(function (x) { return toks.every(function (t) { return x.t.indexOf(t) >= 0; }); });
      var h = "";
      if (works.length) {
        h += '<h3 class="sr-h">Works in the register · ' + works.length + "</h3>";
        works.slice(0, 25).forEach(function (w) { hits.push({ kind: "work", id: w[1] }); h += '<button type="button" class="sr" data-i="' + (hits.length - 1) + '">' + (inM(w[1]) ? fpM(w[1]) : fpE(w[1])) + ' <span class="sr-t">' + escHtml(shortName(w[1])) + " · " + w[1] + "</span><span class=\"sr-s\">" + escHtml(R[w[1]].t.replace(/\*/g, "")) + " · " + (R[w[1]].m.length === 2 ? "both catalogues" : D.numbers[R[w[1]].m]) + "</span></button>"; });
      }
      if (gl.length) {
        h += '<h3 class="sr-h">Glossary · ' + gl.length + "</h3>";
        gl.slice(0, 8).forEach(function (k) { hits.push({ kind: "gl", id: k }); h += '<button type="button" class="sr" data-i="' + (hits.length - 1) + '"><span class="sr-t">' + escHtml(k) + '</span><span class="sr-s">' + escHtml(D.glossary[k].replace(/<[^>]+>/g, "").slice(0, 140)) + "</span></button>"; });
      }
      if (cl.length) {
        h += '<h3 class="sr-h">Claims · ' + cl.length + "</h3>";
        cl.forEach(function (k) { hits.push({ kind: "claim", id: k }); h += '<button type="button" class="sr" data-i="' + (hits.length - 1) + '"><span class="sr-t">' + k + '</span><span class="sr-s">' + snippet(D.claims[k].st.replace(/\*/g, ""), toks) + "</span></button>"; });
      }
      if (nodes.length) {
        h += '<h3 class="sr-h">On this page · ' + nodes.length + (nodes.length > 40 ? ", first 40 shown" : "") + "</h3>";
        nodes.slice(0, 40).forEach(function (x) { hits.push({ kind: "node", n: x.n }); var p = x.n.closest(".panel"); h += '<button type="button" class="sr" data-i="' + (hits.length - 1) + '"><span class="sr-t">' + escHtml(p ? p.querySelector(".spine-label").textContent : "") + '</span><span class="sr-s">' + snippet(x.raw, toks) + "</span></button>"; });
      }
      res.innerHTML = h || '<p class="muted">Nothing found.</p>';
    }
    function openHit(i) {
      var x = hits[i];
      if (!x) return;
      close();
      if (x.kind === "node") { goToNode(x.n); return; }
      if (x.kind === "gl") { var slug = x.id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); var g = document.getElementById("gl-" + slug); if (g) goToNode(g); return; }
      if (x.kind === "claim") { var c = document.getElementById(x.id); if (c) goToNode(c); return; }
      var anchor = document.getElementById(x.id) || btn;
      if (anchor !== btn) { goToNode(anchor); setTimeout(function () { showRecord(anchor.querySelector(".fp-btn") || anchor, x.id); }, narrow.matches ? 500 : 800); }
      else showRecord(btn, x.id);
    }
    function open() { hidePop(); dlg.hidden = false; input.focus(); input.select(); run(); }
    function close() { dlg.hidden = true; }
    btn.addEventListener("click", open);
    $(".close", dlg).addEventListener("click", function () { close(); btn.focus(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); var b = e.target.closest(".sr"); if (b) openHit(+b.getAttribute("data-i")); });
    input.addEventListener("input", run);
    input.addEventListener("keydown", function (e) {
      var items = $$(".sr", res);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        cur = Math.max(0, Math.min(items.length - 1, cur + (e.key === "ArrowDown" ? 1 : -1)));
        items.forEach(function (b, i) { b.classList.toggle("cur", i === cur); });
        if (items[cur]) items[cur].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") { e.preventDefault(); openHit(cur >= 0 ? cur : 0); }
      else if (e.key === "Escape") { close(); btn.focus(); }
    });
    document.addEventListener("keydown", function (e) {
      var t = e.target;
      if (e.key !== "/" || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
      e.preventDefault(); open();
    });
  })();

  /* ---- statuses and section notes: the text's own labels, made visible (classes only; the words are unchanged) */
  var STATUS = /^(Checkable claim|Proposal|Direction|Question|Illustration)\b/;
  $$(".prose em, .prose strong").forEach(function (n) {
    if (n.closest("figure, h2, h3, h4, table")) return;
    var m = n.textContent.trim().match(STATUS);
    if (m && n.textContent.trim().length < 60) n.classList.add("st", "st-" + m[1].split(" ")[0].toLowerCase());
  });
  $$(".prose p > strong:first-child").forEach(function (s) {
    if (/^(What this section adds|Closing)\.?$/.test(s.textContent.trim())) s.parentNode.classList.add("adds");
  });

  $$("[data-explore]").forEach(function (fig) {
    var kind = fig.getAttribute("data-explore");
    var box = fig.querySelector(".explore-body");
    if (builders[kind]) {
      try { box.innerHTML = ""; builders[kind](box, fig); } catch (err) { box.innerHTML = "<p>This interactive figure could not be shown.</p>"; if (window.console) console.error(err); }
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
