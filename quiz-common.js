/* quiz-common.js — সব কুইজের শেয়ার্ড ইঞ্জিন
 *  • অটো-নেক্সট ডিলে (ডিফল্ট ১ সেকেন্ড; ড্যাশবোর্ড থেকে বদলানো যায়; ০ = বন্ধ)
 *  • আইকন বাটন: আগের / পরের প্রশ্ন
 *  • টাচ সোয়াইপ (বামে = পরের, ডানে = আগের) + কীবোর্ড ← →
 *
 *  ব্যবহার:
 *   ArQuiz.run({container, questions, title})  → একটা একটা করে প্রশ্ন (ism/fil/জুমলা কুইজ)
 *   ArQuiz.deck({host:'#quiz', card:'.q', legacyOpt:'.opt'}) → গ্রিডে সব প্রশ্ন থাকা পেজকে একটা-একটা করে দেখানো
 *   ArQuizPrefs.getDelay() / setDelay(ms)    → ড্যাশবোর্ডের সেটিং
 */
(function () {
  "use strict";

  var PK = "ar_quiz_prefs_v1";
  var DEFAULT_MS = 1000, MAX_MS = 10000;
  var BD = "০১২৩৪৫৬৭৮৯";
  function toBn(n) { return String(n).replace(/[0-9]/g, function (d) { return BD[d]; }); }

  /* ---------- সেটিং ---------- */
  function readPrefs() {
    try { var p = JSON.parse(localStorage.getItem(PK) || "null"); return p && typeof p === "object" ? p : {}; }
    catch (e) { return {}; }
  }
  var Prefs = {
    DEFAULT_MS: DEFAULT_MS,
    MAX_MS: MAX_MS,
    getDelay: function () {
      var v = readPrefs().autoDelayMs;
      if (v == null) return DEFAULT_MS;
      v = Number(v);
      if (!isFinite(v) || v < 0) return DEFAULT_MS;
      return Math.min(v, MAX_MS);
    },
    setDelay: function (ms) {
      ms = Math.max(0, Math.min(MAX_MS, Math.round(Number(ms) || 0)));
      var p = readPrefs(); p.autoDelayMs = ms;
      try { localStorage.setItem(PK, JSON.stringify(p)); } catch (e) {}
      try { window.dispatchEvent(new CustomEvent("arQuizPrefs", { detail: p })); } catch (e) {}
      return ms;
    },
    label: function (ms) { return ms === 0 ? "বন্ধ" : toBn(ms / 1000) + " সেকেন্ড"; }
  };

  /* ---------- স্টাইল ---------- */
  var css = [
    ".qc-wrap{max-width:720px;margin:14px auto 6px}",
    ".qc-bar{display:flex;align-items:center;gap:12px}",
    ".qc-bar .qc-ic{flex:none;width:48px;height:48px;border-radius:50%;padding:0;display:inline-flex;align-items:center;justify-content:center;background:var(--teal,#0F766E);color:#fff;border:0;cursor:pointer;touch-action:manipulation}",
    ".qc-bar .qc-ic:disabled{opacity:.3;cursor:default}",
    ".qc-bar .qc-ic svg{width:24px;height:24px}",
    ".qc-mid{flex:1;text-align:center;font-size:14.5px;color:var(--slate,#475569);font-weight:700}",
    ".qc-timer{height:4px;border-radius:9px;background:var(--mint,#EEF6F5);margin-top:7px;overflow:hidden}",
    ".qc-timer i{display:block;height:100%;width:0;background:var(--amber,#D97706)}",
    ".qc-sub{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;font-size:12.5px}",
    ".qc-sub a,.qc-sub .qc-link{color:var(--teal,#0F766E);text-decoration:none;background:none;border:0;padding:0;font:inherit;cursor:pointer}",
    ".qc-sub .qc-link{text-decoration:underline}",
    ".qc-card{max-width:720px;margin-left:auto;margin-right:auto}",
    ".qc-head{display:flex;justify-content:space-between;font-size:.92em;color:#475569}",
    ".qc-card .q-opt-btn.ar{font-size:1.5em;line-height:1.7}",
    ".qc-card .q-opt-btn{touch-action:manipulation}",
    ".qc-card .q-explain{line-height:1.75}",
    ".qc-card .q-explain .ar{font-size:1.25em}",
    ".qc-card .q-ask .ar{font-size:1.3em}",
    ".qc-single{display:block!important}",
    ".qc-single>.q{max-width:720px;margin:0 auto}",
    ".qc-single .opts{grid-template-columns:repeat(2,1fr)}",
    ".qc-single .opt b{font-size:24px}",
    ".qc-single .sent{font-size:28px}",
    "@keyframes qcInNext{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}",
    "@keyframes qcInPrev{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}",
    ".qc-in-next{animation:qcInNext .22s ease-out}",
    ".qc-in-prev{animation:qcInPrev .22s ease-out}",
    "@media (prefers-reduced-motion:reduce){.qc-in-next,.qc-in-prev{animation:none}}",
    "@media (max-width:480px){.qc-single .opts{grid-template-columns:1fr}}"
  ].join("\n");
  (function () {
    if (document.getElementById("qc-style")) return;
    var s = document.createElement("style"); s.id = "qc-style"; s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  })();

  /* ---------- ছোট সহায়ক ---------- */
  var ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  function $(x) { return typeof x === "string" ? document.querySelector(x) : x; }

  function navHtml(withList) {
    return '<div class="qc-wrap"><div class="qc-bar">' +
      '<button type="button" class="qc-ic qc-prev" aria-label="আগের প্রশ্ন" title="আগের প্রশ্ন">' + ICON_PREV + '</button>' +
      '<div class="qc-mid"><span class="qc-count"></span><div class="qc-timer"><i></i></div></div>' +
      '<button type="button" class="qc-ic qc-next" aria-label="পরের প্রশ্ন" title="পরের প্রশ্ন">' + ICON_NEXT + '</button>' +
      '</div><div class="qc-sub"><a class="qc-auto" href="dashboard.html#quizsettings" title="ড্যাশবোর্ড থেকে বদলাও"></a>' +
      (withList ? '<button type="button" class="qc-link qc-all">☰ সব প্রশ্ন একসাথে দেখো</button>' : "") +
      '</div></div>';
  }
  function setAutoLabel(root) {
    var a = root && root.querySelector(".qc-auto");
    if (a) a.textContent = "⏱ অটো-নেক্সট: " + Prefs.label(Prefs.getDelay());
  }

  function Auto(getRoot) {
    var t = null;
    function bar() { var r = getRoot(); return r && r.querySelector(".qc-timer i"); }
    return {
      start: function (fn) {
        this.stop();
        var ms = Prefs.getDelay();
        if (!ms) return false;
        var b = bar();
        if (b) { b.style.transition = "none"; b.style.width = "0"; void b.offsetWidth; b.style.transition = "width " + ms + "ms linear"; b.style.width = "100%"; }
        t = setTimeout(function () { t = null; fn(); }, ms);
        return true;
      },
      stop: function () {
        if (t) { clearTimeout(t); t = null; }
        var b = bar(); if (b) { b.style.transition = "none"; b.style.width = "0"; }
      }
    };
  }

  function bindInput(el, onNext, onPrev, active) {
    var x0 = 0, y0 = 0, ok = false;
    function ts(e) {
      if (!active() || !e.touches || e.touches.length !== 1) { ok = false; return; }
      if (e.target.closest && e.target.closest("input,textarea,select")) { ok = false; return; }
      ok = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }
    function te(e) {
      if (!ok) return; ok = false;
      var c = e.changedTouches[0], dx = c.clientX - x0, dy = c.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) onNext(); else onPrev(); }
    }
    function kd(e) {
      if (!active() || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target; if (t && t.closest && t.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") onNext(); else if (e.key === "ArrowLeft") onPrev();
    }
    el.addEventListener("touchstart", ts, { passive: true });
    el.addEventListener("touchend", te, { passive: true });
    document.addEventListener("keydown", kd);
    return function () {
      el.removeEventListener("touchstart", ts); el.removeEventListener("touchend", te);
      document.removeEventListener("keydown", kd);
    };
  }

  /* =====================================================
   * ১) ArQuiz.run — একটা একটা করে MCQ (ব্যাখ্যাসহ)
   * ===================================================== */
  function run(o) {
    var C = $(o.container); if (!C) return null;
    if (C.__qcCtl) C.__qcCtl.destroy();
    var Qs = o.questions || [], n = Qs.length;
    var title = o.title || "কুইজ";
    var idx = 0, ans = new Array(n).fill(0), saved = false, dir = 0, dead = false;
    var auto = Auto(function () { return C.querySelector(".qc-root"); });

    function right(q) { return Number(q.answer); }
    function score() { return ans.reduce(function (s, a, i) { return s + (a && a === right(Qs[i]) ? 1 : 0); }, 0); }
    function active() { return !dead && !!C.querySelector(".qc-root"); }

    function go(d) {
      var t = idx + d;
      if (t < 0 || t > n) return;
      dir = d; idx = t; draw();
    }
    function next() { go(1); }
    function prev() { go(-1); }

    function saveScore(sc) {
      try {
        var key = o.scoreKey || "irab_quiz_scores_v1";
        var list = JSON.parse(localStorage.getItem(key) || "[]");
        list.unshift({ quiz: o.scoreTitle || title, score: sc, total: n, date: new Date().toISOString() });
        localStorage.setItem(key, JSON.stringify(list.slice(0, 50)));
      } catch (e) {}
      if (o.profile && window.ArAuth && window.ArAuth.getUser && window.ArAuth.getUser()) {
        try { window.ArAuth.addScore({ title: o.scoreTitle || title, category: "quiz", score: sc, total: n }); } catch (e) {}
      }
    }

    function bindNav(root) {
      setAutoLabel(root);
      var p = root.querySelector(".qc-prev"), nx = root.querySelector(".qc-next"), cnt = root.querySelector(".qc-count");
      p.disabled = idx === 0; nx.disabled = idx >= n;
      cnt.textContent = idx < n ? toBn(idx + 1) + " / " + toBn(n) : "ফলাফল";
      p.onclick = function () { prev(); };
      nx.onclick = function () { next(); };
    }

    function paintAnswered(root, q) {
      var a = ans[idx], r = right(q);
      var btns = root.querySelectorAll(".q-opt-btn");
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i], k = Number(b.dataset.opt);
        b.disabled = true;
        if (k === r) b.classList.add("correct"); else if (k === a) b.classList.add("wrong");
      }
      var ok = a === r;
      root.querySelector("#qFeedback").innerHTML = '<div class="q-explain"><b>' + (ok ? "সঠিক!" : "ভুল হয়েছে।") + "</b> " + (q.explain || "") + "</div>";
      root.querySelector(".qc-score").textContent = "স্কোর: " + toBn(score());
    }

    function draw() {
      auto.stop();
      if (!n) { C.innerHTML = '<div class="panel"><p class="msg">এই কুইজের জন্য প্রশ্ন নেই।</p></div>'; return; }
      if (idx >= n) { drawResult(); return; }
      var q = Qs[idx], optAr = q.optAr != null ? q.optAr : !!o.optAr;
      var long = (q.promptAr || "").length > 22;
      C.innerHTML = '<div class="qc-root"><div class="quiz-box-card qc-card ' + (dir > 0 ? "qc-in-next" : dir < 0 ? "qc-in-prev" : "") + '">' +
        '<div class="qc-head"><span>প্রশ্ন ' + toBn(idx + 1) + " / " + toBn(n) + '</span><span class="qc-score">স্কোর: ' + toBn(score()) + "</span></div>" +
        (q.promptAr ? '<div class="q-prompt-ar ar"' + (long ? ' style="font-size:1.7em;line-height:1.9"' : "") + ">" + q.promptAr + "</div>" : "") +
        '<div class="q-prompt-bn">' + (q.promptBn || "") + "</div>" +
        '<div class="q-ask">' + q.ask + "</div>" +
        '<div class="q-options" id="qOpts">' +
        (q.options || []).map(function (opt, i) { return '<button type="button" class="q-opt-btn' + (optAr ? " ar" : "") + '" data-opt="' + (i + 1) + '">' + opt + "</button>"; }).join("") +
        '</div><div id="qFeedback"></div></div>' + navHtml(false) + "</div>";
      var root = C.querySelector(".qc-root");
      bindNav(root);
      if (ans[idx]) paintAnswered(root, q);
      else {
        root.querySelectorAll(".q-opt-btn").forEach(function (b) {
          b.addEventListener("click", function () {
            if (ans[idx]) return;
            ans[idx] = Number(b.dataset.opt);
            paintAnswered(root, q);
            auto.start(function () { if (active()) next(); });
          });
        });
      }
    }

    function drawResult() {
      var sc = score(), un = ans.filter(function (a) { return !a; }).length, bad = n - sc - un;
      if (!saved) { saved = true; saveScore(sc); }
      C.innerHTML = '<div class="qc-root"><div class="quiz-box-card qc-card qc-result ' + (dir > 0 ? "qc-in-next" : "") + '" style="text-align:center">' +
        "<h2>" + title + " সম্পন্ন হয়েছে!</h2>" +
        '<p style="font-size:1.25em;margin:12px 0">আপনার স্কোর: <b>' + toBn(sc) + "</b> / <b>" + toBn(n) + "</b></p>" +
        (un ? '<p class="hint">' + toBn(un) + "টি প্রশ্নের উত্তর দেওয়া হয়নি।</p>" : "") +
        '<div class="actions" style="justify-content:center">' +
        '<button type="button" class="teacher-btn" id="qcRestart">আবার কুইজ দিন</button>' +
        (bad + un > 0 ? '<button type="button" class="alt" id="qcReview">ভুল / বাকি প্রশ্নগুলো দেখো</button>' : "") +
        "</div></div>" + navHtml(false) + "</div>";
      var root = C.querySelector(".qc-root");
      bindNav(root);
      root.querySelector("#qcRestart").onclick = function () { ans = new Array(n).fill(0); saved = false; idx = 0; dir = 0; draw(); window.scrollTo({ top: 0, behavior: "smooth" }); };
      var rv = root.querySelector("#qcReview");
      if (rv) rv.onclick = function () {
        for (var i = 0; i < n; i++) if (ans[i] !== right(Qs[i])) { idx = i; dir = -1; draw(); return; }
      };
    }

    var unbind = bindInput(C, next, prev, active);
    var ctl = {
      goto: function (i) { idx = Math.max(0, Math.min(n, i)); dir = 0; draw(); },
      destroy: function () { dead = true; auto.stop(); unbind(); if (C.__qcCtl === ctl) C.__qcCtl = null; }
    };
    C.__qcCtl = ctl;
    draw();
    return ctl;
  }

  /* =====================================================
   * ২) ArQuiz.deck — গ্রিডে সব প্রশ্ন থাকা পেজকে এক-এক-করে দেখানো
   * ===================================================== */
  function deck(o) {
    var host = $(o.host); if (!host) return null;
    if (host.__qcDeck) return host.__qcDeck;
    var sel = o.card || ".q", optSel = o.legacyOpt || ".opt";
    var i = 0, all = false, dir = 0;

    var wrap = document.createElement("div");
    wrap.innerHTML = navHtml(true);
    var root = wrap.firstChild;
    host.insertAdjacentElement("afterend", root);
    var auto = Auto(function () { return root; });
    var prevB = root.querySelector(".qc-prev"), nextB = root.querySelector(".qc-next");
    var cnt = root.querySelector(".qc-count"), allB = root.querySelector(".qc-all");
    setAutoLabel(root);

    function cards() { return [].filter.call(host.children, function (c) { return c.matches(sel); }); }
    function show() {
      var cs = cards(), n = cs.length;
      if (i > n - 1) i = Math.max(0, n - 1);
      host.classList.toggle("qc-single", !all);
      cs.forEach(function (c, k) {
        var on = all || k === i;
        c.style.display = on ? "" : "none";
        c.classList.remove("qc-in-next", "qc-in-prev");
        if (on && !all && dir) { void c.offsetWidth; c.classList.add(dir > 0 ? "qc-in-next" : "qc-in-prev"); }
      });
      root.style.display = n ? "" : "none";
      prevB.disabled = all || i <= 0; nextB.disabled = all || i >= n - 1;
      cnt.textContent = all ? "সব প্রশ্ন" : toBn(Math.min(i + 1, n)) + " / " + toBn(n);
      allB.textContent = all ? "▭ একটা একটা করে দেখো" : "☰ সব প্রশ্ন একসাথে দেখো";
    }
    function go(d) {
      var n = cards().length, t = i + d;
      if (all || t < 0 || t > n - 1) return;
      auto.stop(); dir = d; i = t; show();
    }
    prevB.onclick = function () { go(-1); };
    nextB.onclick = function () { go(1); };
    allB.onclick = function () { auto.stop(); all = !all; dir = 0; show(); };

    host.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(optSel) : null; if (!b) return;
      var c = b.closest(sel); if (!c) return;
      if (!all && c.querySelector(optSel + ".sel")) {
        auto.start(function () { if (cards()[i] === c) go(1); });
      } else auto.stop();
    });

    new MutationObserver(function () { show(); }).observe(host, { childList: true });
    // "জমা দাও" চাপার পর উত্তরহীন প্রশ্ন হাইলাইট হলে সেখানে যাওয়া
    new MutationObserver(function (recs) {
      if (all) return;
      var cs = cards(), cur = cs[i];
      for (var r = 0; r < recs.length; r++) {
        var t = recs[r].target;
        if (t.classList && t.classList.contains("unanswered") && (recs[r].oldValue || "").indexOf("unanswered") < 0) {
          var k = cs.indexOf(t);
          if (k >= 0 && cur !== t) { auto.stop(); dir = 0; i = k; show(); }
          return;
        }
      }
    }).observe(host, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });

    bindInput(host, function () { go(1); }, function () { go(-1); }, function () { return !all && cards().length > 0; });
    window.addEventListener("arQuizPrefs", function () { setAutoLabel(root); });

    var api = { goto: function (k) { auto.stop(); i = k; dir = 0; show(); }, refresh: show };
    host.__qcDeck = api;
    show();
    return api;
  }

  window.ArQuizPrefs = Prefs;
  window.ArQuiz = { Prefs: Prefs, run: run, deck: deck };
})();
