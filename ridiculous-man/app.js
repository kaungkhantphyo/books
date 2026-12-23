(function () {
  "use strict";
  var B = window.BOOK, P = B.parts, G = B.glossary;
  var KEY = "ridiculousMan.v1";
  var S = load();

  function load() {
    try { return Object.assign({ done: {}, answers: {}, words: {}, hl: [], fs: 19, theme: "" }, JSON.parse(localStorage.getItem(KEY) || "{}")); }
    catch (e) { return { done: {}, answers: {}, words: {}, hl: [], fs: 19, theme: "" }; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dayOffset(s, n) { var d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  // ---- settings ----
  function applySettings() {
    document.documentElement.style.setProperty("--fs", S.fs + "px");
    var dark = S.theme ? S.theme === "dark" : window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  }
  document.getElementById("themeBtn").onclick = function () {
    S.theme = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"; save(); applySettings();
  };
  document.getElementById("smallerBtn").onclick = function () { S.fs = Math.max(14, S.fs - 1); save(); applySettings(); };
  document.getElementById("biggerBtn").onclick = function () { S.fs = Math.min(28, S.fs + 1); save(); applySettings(); };
  applySettings();

  // ---- progress ----
  function doneCount() { return Object.keys(S.done).length; }
  function nextPart() { for (var i = 0; i < P.length; i++) if (!S.done[P[i].n]) return P[i].n; return null; }
  function streak() {
    var days = {}; Object.keys(S.done).forEach(function (k) { days[S.done[k]] = 1; });
    var d = today(), n = 0;
    if (!days[d]) d = dayOffset(d, -1);
    while (days[d]) { n++; d = dayOffset(d, -1); }
    return n;
  }
  function minutes(w) { return Math.max(2, Math.round(w / 90)); }

  // ---- glossary highlighting ----
  var keys = Object.keys(G).sort(function (a, b) { return b.length - a.length; });
  var RX = new RegExp("\\b(" + keys.map(function (k) { return k.replace(/[-]/g, "\\-"); }).join("|") + ")\\b", "gi");
  function mark(text, seen) {
    return esc(text).replace(RX, function (m) {
      var k = m.toLowerCase();
      if (seen[k]) return m; seen[k] = 1;
      return '<span class="g' + (S.words[k] ? " saved" : "") + '" data-w="' + k + '">' + m + "</span>";
    });
  }
  function wordsIn(part) {
    var seen = {}, out = [], t = part.paras.join(" "), m;
    RX.lastIndex = 0;
    while ((m = RX.exec(t))) { var k = m[1].toLowerCase(); if (!seen[k]) { seen[k] = 1; out.push(k); } }
    return out;
  }

  function confirmRemove(m) {
    var id = m.getAttribute("data-id");
    pop.querySelector(".pop-word").textContent = "Highlight";
    pop.querySelector(".pop-def").textContent = "Remove this highlight?";
    var b = pop.querySelector(".pop-save"); b.textContent = "Remove";
    b.onclick = function (e) { e.stopPropagation(); S.hl = S.hl.filter(function (h) { return h.id !== id; }); save(); pop.hidden = true; var y = window.scrollY; part(currentPart, true); window.scrollTo(0, y); restoreSave(); };
    pop.hidden = false;
    var r = m.getBoundingClientRect();
    pop.style.left = Math.min(Math.max(8, r.left), window.innerWidth - pop.offsetWidth - 8) + "px";
    pop.style.top = (r.bottom + 8) + "px";
    return true;
  }
  function restoreSave() { pop.querySelector(".pop-save").onclick = saveWord; }
  // ---- popup ----
  var pop = document.getElementById("pop"), popWord = null;
  function showPop(el) {
    restoreSave();
    popWord = el.getAttribute("data-w");
    pop.querySelector(".pop-word").textContent = popWord;
    pop.querySelector(".pop-def").textContent = G[popWord];
    pop.querySelector(".pop-save").textContent = S.words[popWord] ? "★ Saved" : "☆ Save word";
    pop.hidden = false;
    var r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var x = Math.min(Math.max(8, r.left), window.innerWidth - pw - 8);
    var y = r.bottom + 8; if (y + ph > window.innerHeight - 8) y = r.top - ph - 8;
    pop.style.left = x + "px"; pop.style.top = y + "px";
  }
  function saveWord(e) {
    e.stopPropagation();
    if (S.words[popWord]) delete S.words[popWord]; else S.words[popWord] = today();
    save();
    document.querySelectorAll('.g[data-w="' + popWord + '"]').forEach(function (n) { n.classList.toggle("saved", !!S.words[popWord]); });
    pop.querySelector(".pop-save").textContent = S.words[popWord] ? "★ Saved" : "☆ Save word";
  }
  pop.querySelector(".pop-save").onclick = saveWord;
  document.addEventListener("click", function (e) {
    var g = e.target.closest && e.target.closest(".g");
    if (g) { showPop(g); return; }
    var m = e.target.closest && e.target.closest("mark.hl");
    if (m && window.getSelection().isCollapsed) {
      if (confirmRemove(m)) return;
    }
    if (!pop.contains(e.target)) pop.hidden = true;
  });
  window.addEventListener("scroll", function () { pop.hidden = true; }, { passive: true });


  // ---- highlights ----
  function hlFor(n, i) { return S.hl.filter(function (h) { return h.n === n && h.i === i; }).sort(function (a, b) { return a.s - b.s; }); }
  function renderPara(n, i, text, seen) {
    var hs = hlFor(n, i), out = "", pos = 0;
    hs.forEach(function (h) {
      if (h.s < pos) return;
      out += mark(text.slice(pos, h.s), seen);
      out += '<mark class="hl" data-id="' + h.id + '">' + mark(text.slice(h.s, h.e), seen) + "</mark>";
      pos = h.e;
    });
    return out + mark(text.slice(pos), seen);
  }
  var hlBtn = document.createElement("button");
  hlBtn.className = "hl-btn"; hlBtn.textContent = "Highlight"; hlBtn.hidden = true;
  document.body.appendChild(hlBtn);
  var pending = null;
  function offsetIn(p, node, off) {
    var r = document.createRange(); r.setStart(p, 0); r.setEnd(node, off); return r.toString().length;
  }
  document.addEventListener("selectionchange", function () {
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) { hlBtn.hidden = true; pending = null; return; }
    var rg = sel.getRangeAt(0);
    var a = rg.startContainer.parentElement && rg.startContainer.parentElement.closest(".text p[data-i]");
    var b = rg.endContainer.parentElement && rg.endContainer.parentElement.closest(".text p[data-i]");
    if (!a || a !== b) { hlBtn.hidden = true; pending = null; return; }
    var s0 = offsetIn(a, rg.startContainer, rg.startOffset), e0 = offsetIn(a, rg.endContainer, rg.endOffset);
    var txt = a.textContent;
    while (s0 < e0 && /\s/.test(txt[s0])) s0++;
    while (e0 > s0 && /\s/.test(txt[e0 - 1])) e0--;
    while (s0 > 0 && /[\w’'-]/.test(txt[s0 - 1])) s0--;
    while (e0 < txt.length && /[\w’'-]/.test(txt[e0])) e0++;
    if (e0 < txt.length && /[.!?…,;:”]/.test(txt[e0])) e0++;
    if (e0 - s0 < 2) { hlBtn.hidden = true; return; }
    pending = { n: currentPart, i: +a.getAttribute("data-i"), s: s0, e: e0 };
    var box = rg.getBoundingClientRect();
    hlBtn.hidden = false;
    var y = box.bottom + 10; if (y + 44 > window.innerHeight) y = box.top - 50;
    hlBtn.style.top = Math.max(60, y) + "px";
    hlBtn.style.left = Math.min(Math.max(8, box.left + box.width / 2 - 50), window.innerWidth - 110) + "px";
  });
  function addHl() {
    if (!pending) return;
    var P0 = P[pending.n - 1].paras[pending.i];
    S.hl = S.hl.filter(function (h) { return !(h.n === pending.n && h.i === pending.i && h.s < pending.e && h.e > pending.s); });
    S.hl.push({ id: Date.now().toString(36), n: pending.n, i: pending.i, s: pending.s, e: pending.e, t: P0.slice(pending.s, pending.e), d: today() });
    save(); window.getSelection().removeAllRanges(); hlBtn.hidden = true;
    var y = window.scrollY; part(pending.n, true); window.scrollTo(0, y); pending = null;
  }
  hlBtn.addEventListener("mousedown", function (e) { e.preventDefault(); });
  hlBtn.addEventListener("touchstart", function (e) { e.preventDefault(); addHl(); }, { passive: false });
  hlBtn.addEventListener("click", addHl);
  var currentPart = 0;

  // ---- views ----
  var app = document.getElementById("app");

  function home() {
    var n = nextPart(), d = doneCount(), pct = Math.round(d / P.length * 100);
    var html = '<h1>The Dream of a Ridiculous Man</h1><p class="sub">Fyodor Dostoevsky · ' + P.length + " short parts · about 5 minutes each</p>";
    html += '<div class="card"><div class="stats">' +
      '<div class="stat"><b>' + d + "/" + P.length + "</b><span>parts read</span></div>" +
      '<div class="stat"><b>' + streak() + "</b><span>day streak</span></div>" +
      '<div class="stat"><b>' + Object.keys(S.words).length + "</b><span>saved words</span></div></div>" +
      '<div class="bar"><i style="width:' + pct + '%"></i></div><div class="tip">' + pct + "% of the book</div>";
    if (n) {
      var p = P[n - 1];
      html += '<p style="margin-top:14px"><a class="btn" href="#/part/' + n + '">' + (d ? "Continue" : "Start") + ": Part " + n + "</a></p>" +
        '<p class="tip">' + esc(p.section) + " · about " + minutes(p.words) + " minutes</p>";
    } else {
      html += '<p class="done-msg" style="margin-top:14px">You finished The Dream of a Ridiculous Man. Well done!</p>';
    }
    html += "</div>";
    html += '<div class="card tip"><b>How to read:</b> one part a day is enough. Don\'t stop for every word you don\'t know. Guess and keep going. Dotted words have a short meaning: just tap them. To save a sentence you love, select it and tap Highlight. If a paragraph is too hard, tap \"Simple English\" under it, then read the original again. Missed a day? No problem. Just try not to miss two in a row.</div>';
    var sec = "";
    html += '<ul class="list">';
    P.forEach(function (p) {
      if (p.section !== sec) { sec = p.section; html += '</ul><h2>' + esc(sec) + '</h2><ul class="list">'; }
      var cls = S.done[p.n] ? "done" : (p.n === n ? "next" : "");
      html += '<li class="' + cls + '"><a href="#/part/' + p.n + '"><span class="t">Part ' + p.n + "</span><span class=\"m\">" + minutes(p.words) + " min</span></a></li>";
    });
    html += "</ul>";
    html += "<footer>Text: Constance Garnett translation (public domain). Your progress is saved only on this device.</footer>";
    app.innerHTML = html;
  }

  function part(n, keep) {
    var p = P[n - 1]; if (!p) return home(); currentPart = n;
    var ws = wordsIn(p);
    var html = '<div class="reader-head"><span>' + esc(p.section) + "</span><span>Part " + n + " of " + P.length + " · ~" + minutes(p.words) + " min</span></div>";
    html += '<div class="card before"><b>Before you read</b><p>' + esc(p.summary) + "</p></div>";
    var seen = {};
    if (p.simple) html += '<div class="simple-bar"><label><input type="checkbox" id="allSimple"' + (S.allSimple ? " checked" : "") + '> Show Simple English for every paragraph</label></div>';
    html += '<article class="text">' + p.paras.map(function (x, i) {
      var sp = p.simple && p.simple[i];
      return '<p data-i="' + i + '">' + renderPara(n, i, x, seen) + "</p>" + (sp ? '<details class="simple"' + (S.allSimple ? " open" : "") + '><summary>Simple English</summary><p>' + esc(sp) + "</p></details>" : "");
    }).join("") + "</article>";
    if (ws.length) {
      html += '<div class="card"><b>Words to help you</b> <span class="tip">(tap ☆ to save)</span><ul class="help">' +
        ws.slice(0, 12).map(function (w) { return '<li><span class="g' + (S.words[w] ? " saved" : "") + '" data-w="' + w + '"><b>' + esc(w) + "</b></span> — " + esc(G[w]) + "</li>"; }).join("") + "</ul></div>";
    }
    html += '<div class="card"><b>Think about it</b> <span class="tip">(try first, then compare; your answers stay on this device)</span>' +
      p.questions.map(function (q, i) {
        var k = n + "-" + i;
        return '<div class="q"><div>' + (i + 1) + ". " + esc(q) + '</div><textarea data-k="' + k + '" placeholder="Your answer…">' + esc(S.answers[k] || "") + "</textarea>" +
          (p.answers && p.answers[i] ? '<details class="ans"><summary>Show Claude\'s answer</summary><p>' + esc(p.answers[i]) + "</p></details>" : "") + "</div>";
      }).join("") + "</div>";
    html += '<div class="nav-row">' +
      (n > 1 ? '<a class="btn ghost" href="#/part/' + (n - 1) + '">← Part ' + (n - 1) + "</a>" : "<span></span>") +
      (S.done[n] ? '<span class="done-msg">✓ Read</span>' : '<button class="btn" id="doneBtn">✓ I read it</button>') +
      (n < P.length ? '<a class="btn ghost" href="#/part/' + (n + 1) + '">Part ' + (n + 1) + " →</a>" : "") + "</div>";
    app.innerHTML = html;
    if (!keep) window.scrollTo(0, 0);
    app.querySelectorAll("textarea").forEach(function (t) {
      t.addEventListener("input", function () { S.answers[t.getAttribute("data-k")] = t.value; save(); });
    });
    var as = document.getElementById("allSimple");
    if (as) as.onchange = function () { S.allSimple = as.checked; save(); app.querySelectorAll("details.simple").forEach(function (d) { d.open = as.checked; }); };
    var db = document.getElementById("doneBtn");
    if (db) db.onclick = function () {
      S.done[n] = today(); save();
      db.outerHTML = '<span class="done-msg">✓ Read. Streak: ' + streak() + " day" + (streak() === 1 ? "" : "s") + "</span>";
    };
  }

  function words() {
    var list = Object.keys(S.words).sort();
    var html = "<h1>My words</h1><p class=\"sub\">Words you saved while reading. Look at them for one minute before you read.</p>";
    if (!list.length) html += '<div class="card tip">No saved words yet. Tap a dotted word in the book, then tap ☆ Save word.</div>';
    else html += '<div class="card"><table class="words-table">' + list.map(function (w) {
      return "<tr><td>" + esc(w) + "</td><td>" + esc(G[w] || "") + '</td><td><button class="x" data-del="' + esc(w) + '" title="Remove">✕</button></td></tr>';
    }).join("") + "</table></div>";
    html += '<p><a href="#/">← Back to the book</a></p>';
    app.innerHTML = html;
    app.querySelectorAll("[data-del]").forEach(function (b) {
      b.onclick = function () { delete S.words[b.getAttribute("data-del")]; save(); words(); };
    });
  }

  function highlights() {
    var list = S.hl.slice().sort(function (a, b) { return a.n - b.n || a.i - b.i || a.s - b.s; });
    var html = "<h1>My highlights</h1><p class=\"sub\">Sentences you marked while reading.</p>";
    if (!list.length) html += '<div class="card tip">No highlights yet. In the book, select a sentence with your finger or mouse, then tap <b>Highlight</b>.</div>';
    var sec = "";
    list.forEach(function (h) {
      var p = P[h.n - 1];
      if (p.section !== sec) { sec = p.section; html += "<h2>" + esc(sec) + "</h2>"; }
      html += '<div class="card quote"><p>“' + esc(h.t) + '”</p><div class="tip"><a href="#/part/' + h.n + '">Part ' + h.n + '</a> · <button class="x" data-del="' + h.id + '">Remove</button></div></div>';
    });
    if (list.length) html += '<p><button class="btn ghost" id="copyHl">Copy all highlights</button> <span id="copied" class="tip"></span></p>';
    html += '<p><a href="#/">← Back to the book</a></p>';
    app.innerHTML = html;
    app.querySelectorAll("[data-del]").forEach(function (b) {
      b.onclick = function () { var id = b.getAttribute("data-del"); S.hl = S.hl.filter(function (h) { return h.id !== id; }); save(); highlights(); };
    });
    var c = document.getElementById("copyHl");
    if (c) c.onclick = function () {
      var t = list.map(function (h) { return "“" + h.t + "” (Part " + h.n + ")"; }).join("\n\n");
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { document.getElementById("copied").textContent = "Copied!"; }, function () { document.getElementById("copied").textContent = "Couldn't copy on this browser."; });
    };
  }

  function route() {
    pop.hidden = true; hlBtn.hidden = true;
    var h = location.hash.replace(/^#\/?/, "");
    var m = h.match(/^part\/(\d+)/);
    if (m) part(parseInt(m[1], 10));
    else if (h === "words") words();
    else if (h === "highlights") highlights();
    else home();
  }
  window.addEventListener("hashchange", route);
  route();

  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("../sw.js").catch(function () {});
})();
