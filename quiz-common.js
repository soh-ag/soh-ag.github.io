/* quiz-common.js (v2) — সব কুইজের শেয়ার্ড ইঞ্জিন
 *  • অটো-নেক্সট (চালু/বন্ধ টগল + সময় কমানো/বাড়ানো; ডিফল্ট ১ সেকেন্ড) — কুইজ পেজ ও ড্যাশবোর্ড দুই জায়গা থেকেই বদলানো যায়
 *  • ভুল হলে: শুধু "ভুল" জানায়, উত্তর বদলানো যায়, "উত্তর দেখাও" বাটন, কাউন্টডাউন শেষে পরের প্রশ্ন
 *  • জমা বাটন; অসম্পূর্ণ কুইজ পরে এসে আগের জায়গা থেকে চালু (localStorage)
 *  • বাংলা অর্থ টগল (ডিফল্ট বন্ধ)
 *  • আইকন প্রিভিয়াস/নেক্সট, টাচ সোয়াইপ, কীবোর্ড ← →
 *
 *  ArQuiz.run({container, questions, title, scoreTitle, progressKey?, profile?, optAr?})
 *  ArQuiz.deck({host:'#quiz', card:'.q', legacyOpt:'.opt'})
 *  ArQuizPrefs.getDelay() / setDelay(ms)   (০ = বন্ধ) — ড্যাশবোর্ডের জন্য
 */
(function () {
  "use strict";

  var PK = "ar_quiz_prefs_v1", PROG = "ar_quiz_progress_v1:";
  var DEFAULT_MS = 1000, DEFAULT_WRONG_MS = 3000, MAX_MS = 10000;
  var BD = "০১২৩৪৫৬৭৮৯";
  function toBn(n) { return String(n).replace(/[0-9]/g, function (d) { return BD[d]; }); }
  function num(v, d) { if (v == null) return d; v = Number(v); return isFinite(v) && v >= 0 ? v : d; }

  /* ---------- সেটিং ---------- */
  var DEF = { autoOn: true, autoDelayMs: DEFAULT_MS, wrongOn: true, wrongDelayMs: 3000, showBn: false };
  function readPrefs() {
    try { var p = JSON.parse(localStorage.getItem(PK) || "null"); return p && typeof p === "object" ? p : {}; }
    catch (e) { return {}; }
  }
  function writePrefs(p) {
    try { localStorage.setItem(PK, JSON.stringify(p)); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("arQuizPrefs", { detail: p })); } catch (e) {}
  }
  function clampMs(v, d) { v = Number(v); if (!isFinite(v) || v < 0) return d; return Math.min(v, MAX_MS); }
  var Prefs = {
    DEFAULT_MS: DEFAULT_MS,
    MAX_MS: MAX_MS,
    get: function (k) { var v = readPrefs()[k]; return v == null ? DEF[k] : v; },
    set: function (k, v) { var p = readPrefs(); p[k] = v; writePrefs(p); return v; },
    // সঠিক উত্তরের পর অটো-নেক্সট (০ = বন্ধ)
    getDelay: function () { return Prefs.get("autoOn") ? clampMs(Prefs.get("autoDelayMs"), DEFAULT_MS) : 0; },
    // ভুল উত্তরের পর কাউন্টডাউন (০ = বন্ধ)
    getWrongDelay: function () { return Prefs.get("wrongOn") ? clampMs(Prefs.get("wrongDelayMs"), DEF.wrongDelayMs) : 0; },
    // ড্যাশবোর্ড থেকে: ০ দিলে বন্ধ, আগের সময়টা মনে থাকে
    setDelay: function (ms) {
      ms = Math.max(0, Math.min(MAX_MS, Math.round(Number(ms) || 0)));
      var p = readPrefs();
      if (ms === 0) p.autoOn = false; else { p.autoOn = true; p.autoDelayMs = ms; }
      writePrefs(p); return ms;
    },
    isOn: function () { return !!Prefs.get("autoOn"); },
    rawDelay: function () { return clampMs(Prefs.get("autoDelayMs"), DEFAULT_MS); },
    setOn: function (b) { Prefs.set("autoOn", !!b); },
    setWrongDelay: function (ms) {
      ms = Math.max(0, Math.min(MAX_MS, Math.round(Number(ms) || 0)));
      var p = readPrefs();
      if (ms === 0) p.wrongOn = false; else { p.wrongOn = true; p.wrongDelayMs = ms; }
      writePrefs(p); return ms;
    },
    getShowBn: function () { return !!Prefs.get("showBn"); },
    setShowBn: function (b) { Prefs.set("showBn", !!b); },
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
    ".qc-sub{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;font-size:13px;color:var(--slate,#475569)}",
    ".qc-sub .qc-link{color:var(--teal,#0F766E);background:none;border:0;padding:0;font:inherit;cursor:pointer;text-decoration:underline}",
    ".qc-sub .qc-submit{padding:7px 18px;font-weight:700;font-size:14px}",
    ".qc-set{margin-top:8px;background:#fff;border:1.5px solid var(--mint-b,#8AB6B0);border-radius:12px;padding:8px 14px;font-size:14px}",
    ".qc-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;flex-wrap:wrap}",
    ".qc-row+.qc-row{border-top:1px dashed var(--mint-b,#8AB6B0)}",
    ".qc-step{display:inline-flex;align-items:center;gap:8px}",
    ".qc-step button{padding:1px 13px;font-size:19px;line-height:1.35}",
    ".qc-step button:disabled{opacity:.35}",
    ".qc-step b{min-width:84px;text-align:center}",
    ".qc-card{max-width:720px;margin-left:auto;margin-right:auto}",
    ".qc-head{display:flex;justify-content:space-between;font-size:.92em;color:#475569}",
    ".qc-bn-btn{display:block;margin:2px auto 6px;padding:3px 12px;font-size:12.5px;background:#fff;color:var(--teal,#0F766E);border:1.5px solid var(--teal,#0F766E);border-radius:999px}",
    ".qc-bn-btn.on{background:var(--teal,#0F766E);color:#fff}",
    ".qc-card .q-opt-btn.ar{font-size:1.5em;line-height:1.7}",
    ".qc-card .q-opt-btn{touch-action:manipulation}",
    ".qc-card .q-explain{line-height:1.75}",
    ".qc-card .q-explain .ar{font-size:1.25em}",
    ".qc-card .q-ask .ar{font-size:1.3em}",
    ".qc-wrong{margin-top:12px;padding:10px 14px;border-radius:10px;background:#fef2f2;border:1px solid #fca5a5;color:#991b1b}",
    ".qc-wrong .qc-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px}",
    ".qc-wrong .qc-actions button{padding:5px 14px;font-size:14px}",
    ".qc-cd{color:var(--slate,#475569);font-size:.92em}",
    ".qc-note{max-width:720px;margin:0 auto 8px;text-align:center}",
    ".qc-modal{position:fixed;inset:0;background:rgba(15,41,34,.5);display:flex;align-items:center;justify-content:center;z-index:1000;padding:16px}",
    ".qc-modal-box{background:#fff;border-radius:16px;max-width:460px;width:100%;padding:20px;max-height:85vh;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.25)}",
    ".qc-modal-box h3{margin:0 0 10px;font-size:18px}",
    ".qc-modal-act{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;justify-content:flex-end}",
    ".qc-chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}",
    ".qc-chips button{min-width:40px;padding:4px 10px;border-radius:999px;background:var(--cream,#FDF8F0);color:var(--ink,#0F2922);border:1.5px solid var(--cream-b,#D4B483)}",
    ".qc-card .q-opt-btn:disabled:not(.correct):not(.wrong){opacity:.55;cursor:default}",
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

  /* ---------- সহায়ক ---------- */
  var ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  var settingsOpen = false;

  // সাধারণ পপআপ: modal({title, html, actions:[{label, cls, fn}], onMount(box, close)})
  function modal(o) {
    var ov = document.createElement("div"); ov.className = "qc-modal";
    ov.innerHTML = '<div class="qc-modal-box" role="dialog" aria-modal="true"><h3>' + (o.title || "") + "</h3><div>" + (o.html || "") +
      '</div><div class="qc-modal-act"></div></div>';
    var box = ov.firstChild, act = box.querySelector(".qc-modal-act");
    function close() { document.removeEventListener("keydown", esc); if (ov.parentNode) ov.parentNode.removeChild(ov); }
    function esc(e) { if (e.key === "Escape") close(); }
    (o.actions || []).forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a.label; if (a.cls) b.className = a.cls;
      b.onclick = function () { close(); if (a.fn) a.fn(); }; act.appendChild(b);
    });
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    document.addEventListener("keydown", esc);
    document.body.appendChild(ov);
    if (o.onMount) o.onMount(box, close);
    return close;
  }

  function $(x) { return typeof x === "string" ? document.querySelector(x) : x; }

  // kind: "run" | "deck"
  function navHtml(kind) {
    var run = kind === "run";
    return '<div class="qc-wrap"><div class="qc-bar">' +
      '<button type="button" class="qc-ic qc-prev" aria-label="আগের প্রশ্ন" title="আগের প্রশ্ন">' + ICON_PREV + '</button>' +
      '<div class="qc-mid"><span class="qc-count"></span><div class="qc-timer"><i></i></div></div>' +
      '<button type="button" class="qc-ic qc-next" aria-label="পরের প্রশ্ন" title="পরের প্রশ্ন">' + ICON_NEXT + '</button>' +
      '</div><div class="qc-sub"><button type="button" class="qc-link qc-gear">⚙ সেটিং</button>' +
      (run ? '<span class="qc-done"></span><button type="button" class="qc-submit teacher-btn">জমা দাও</button>'
           : '<button type="button" class="qc-link qc-all">☰ সব প্রশ্ন একসাথে দেখো</button>') +
      '</div><div class="qc-set" style="display:none">' +
      '<div class="qc-row"><label><input type="checkbox" class="qc-on"> অটো-নেক্সট চালু</label></div>' +
      '<div class="qc-row"><span>' + (run ? "সঠিক উত্তরের পর" : "উত্তর দেওয়ার পর") + '</span><span class="qc-step"><button type="button" data-d="d-">−</button><b class="qc-dv"></b><button type="button" data-d="d+">+</button></span></div>' +
      (run ? '<div class="qc-row"><span>ভুল হলে কাউন্টডাউন</span><span class="qc-step"><button type="button" data-d="w-">−</button><b class="qc-wv"></b><button type="button" data-d="w+">+</button></span></div>' +
             '<div class="qc-row"><button type="button" class="alt qc-reset">নতুন করে শুরু করো</button></div>' : "") +
      '</div></div>';
  }
  function bindSettings(root, onReset) {
    var gear = root.querySelector(".qc-gear"), box = root.querySelector(".qc-set");
    var on = root.querySelector(".qc-on"), dv = root.querySelector(".qc-dv"), wv = root.querySelector(".qc-wv");
    function paint() {
      box.style.display = settingsOpen ? "" : "none";
      on.checked = Prefs.isOn();
      dv.textContent = Prefs.label(Prefs.rawDelay());
      root.querySelectorAll('[data-d]').forEach(function (b) { b.disabled = !Prefs.isOn() && b.dataset.d[0] === "d"; });
      if (wv) wv.textContent = Prefs.label(Prefs.getWrongDelay());
    }
    gear.onclick = function () { settingsOpen = !settingsOpen; paint(); };
    on.onchange = function () { Prefs.setOn(on.checked); paint(); };
    root.querySelectorAll("[data-d]").forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.d;
        if (k === "d-") Prefs.setDelay(Math.max(500, Prefs.rawDelay() - 500));
        else if (k === "d+") Prefs.setDelay(Math.min(MAX_MS, Prefs.rawDelay() + 500));
        else if (k === "w-") Prefs.setWrongDelay(Prefs.getWrongDelay() - 1000);
        else if (k === "w+") Prefs.setWrongDelay(Prefs.getWrongDelay() + 1000);
        paint();
      };
    });
    var rs = root.querySelector(".qc-reset"); if (rs && onReset) rs.onclick = onReset;
    paint();
  }

  function Auto(getRoot) {
    var t = null, iv = null;
    function bar() { var r = getRoot(); return r && r.querySelector(".qc-timer i"); }
    return {
      start: function (fn, ms, onTick) {
        this.stop();
        if (ms == null) ms = Prefs.getDelay();
        if (!ms) return false;
        var b = bar();
        if (b) { b.style.transition = "none"; b.style.width = "0"; void b.offsetWidth; b.style.transition = "width " + ms + "ms linear"; b.style.width = "100%"; }
        var end = Date.now() + ms;
        if (onTick) { onTick(Math.ceil(ms / 1000)); iv = setInterval(function () { onTick(Math.max(1, Math.ceil((end - Date.now()) / 1000))); }, 200); }
        t = setTimeout(function () { t = null; if (iv) { clearInterval(iv); iv = null; } fn(); }, ms);
        return true;
      },
      stop: function () {
        if (t) { clearTimeout(t); t = null; }
        if (iv) { clearInterval(iv); iv = null; }
        var b = bar(); if (b) { b.style.transition = "none"; b.style.width = "0"; }
        var r = getRoot(), cd = r && r.querySelector(".qc-cd"); if (cd) cd.textContent = "";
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
   * ১) ArQuiz.run — একটা একটা করে MCQ
   * ===================================================== */
  function run(o) {
    var C = $(o.container); if (!C) return null;
    if (C.__qcCtl) C.__qcCtl.destroy();
    var Qs = o.questions || [], n = Qs.length;
    var title = o.title || "কুইজ";
    var pk = PROG + (o.progressKey || o.scoreTitle || title) + "#" + n;
    var idx = 0, ans = new Array(n).fill(0), wrongs = [], shown = new Array(n).fill(false), locked = new Array(n).fill(false), pending = false;
    var submitted = false, dir = 0, dead = false, note = "";
    for (var z = 0; z < n; z++) wrongs.push([]);
    var auto = Auto(function () { return C.querySelector(".qc-root"); });

    // আগের অগ্রগতি ফেরত আনা
    try {
      var sv = JSON.parse(localStorage.getItem(pk) || "null");
      if (sv && sv.n === n) {
        ans = sv.ans || ans; wrongs = sv.wrongs || wrongs; shown = sv.shown || shown; locked = sv.locked || locked; submitted = !!sv.submitted;
        idx = Math.max(0, Math.min(submitted ? n : n - 1, sv.idx || 0));
        if (submitted) idx = n;
        else if (ans.some(Boolean) || shown.some(Boolean)) note = "আগের জায়গা থেকে আবার শুরু হয়েছে (প্রশ্ন " + toBn(idx + 1) + ")।";
      }
    } catch (e) {}
    function save() {
      try { localStorage.setItem(pk, JSON.stringify({ n: n, idx: idx, ans: ans, wrongs: wrongs, shown: shown, locked: locked, submitted: submitted })); } catch (e) {}
    }

    function right(i) { return Number(Qs[i].answer); }
    function isRight(i) { return ans[i] === right(i) && !shown[i]; }
    function score() { var s = 0; for (var i = 0; i < n; i++) if (isRight(i)) s++; return s; }
    function firstTry() { var c = 0; for (var i = 0; i < n; i++) if (isRight(i) && !wrongs[i].length) c++; return c; }
    function doneCount() { var c = 0; for (var i = 0; i < n; i++) if (ans[i] || shown[i]) c++; return c; }
    function active() { return !dead && !!C.querySelector(".qc-root"); }

    function maxIdx() { return submitted ? n : n - 1; }
    // ভুল উত্তর দিয়ে পরের প্রশ্নে চলে গেলে সেটা আর বদলানো যাবে না
    function leave() { if (idx < n && ans[idx] && ans[idx] !== right(idx) && !shown[idx]) locked[idx] = true; }
    function go(d) {
      var t = idx + d;
      if (t < 0 || t > maxIdx()) return;
      leave(); dir = d; idx = t; save(); draw();
    }
    function unansweredList() { var u = []; for (var i = 0; i < n; i++) if (!ans[i] && !shown[i]) u.push(i); return u; }
    function nextTarget() {
      if (pending) {
        var u = unansweredList().filter(function (x) { return x !== idx; });
        var after = u.filter(function (x) { return x > idx; });
        if (after.length) return after[0];
        if (u.length) return u[0];
        pending = false;
      }
      return idx < n - 1 ? idx + 1 : -1;
    }
    function goAuto() {
      var t = nextTarget(); if (t < 0) return;
      leave(); dir = t > idx ? 1 : -1; idx = t; save(); draw();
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

    function doReset() {
      auto.stop(); ans = new Array(n).fill(0); shown = new Array(n).fill(false); locked = new Array(n).fill(false); wrongs = [];
      for (var i = 0; i < n; i++) wrongs.push([]);
      submitted = false; pending = false; idx = 0; dir = 0; note = ""; save(); draw(); window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function reset() {
      modal({ title: "নতুন করে শুরু?", html: "<p>এ পর্যন্ত দেওয়া সব উত্তর মুছে যাবে।</p>",
        actions: [{ label: "না", cls: "alt" }, { label: "হ্যাঁ, নতুন করে শুরু", fn: doReset }] });
    }

    function bindNav(root) {
      bindSettings(root, reset);
      var p = root.querySelector(".qc-prev"), nx = root.querySelector(".qc-next"), cnt = root.querySelector(".qc-count");
      p.disabled = idx === 0; nx.disabled = idx >= maxIdx();
      cnt.textContent = idx < n ? toBn(idx + 1) + " / " + toBn(n) : "ফলাফল";
      root.querySelector(".qc-done").textContent = "উত্তর: " + toBn(doneCount()) + "/" + toBn(n);
      var sb = root.querySelector(".qc-submit");
      sb.style.display = submitted ? "none" : "";
      sb.onclick = submit;
      p.onclick = function () { prev(); };
      nx.onclick = function () { next(); };
    }

    function doSubmit() {
      auto.stop(); pending = false; submitted = true; idx = n; dir = 1; saveScore(score()); save(); draw();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function submit() {
      auto.stop();
      var u = unansweredList();
      if (!u.length) {
        modal({ title: "জমা দেবে?", html: "<p>জমা দেওয়ার পর আর উত্তর বদলানো যাবে না।</p>",
          actions: [{ label: "আরেকটু দেখি", cls: "alt" }, { label: "জমা দাও", fn: doSubmit }] });
        return;
      }
      modal({
        title: toBn(u.length) + "টি প্রশ্নের উত্তর দেওয়া হয়নি",
        html: "<p>নিচের প্রশ্নগুলো বাদ পড়েছে। কোনোটায় চাপলে সরাসরি সেখানে যাবে:</p><div class=\"qc-chips\">" +
          u.map(function (i) { return '<button type="button" data-i="' + i + '">' + toBn(i + 1) + "</button>"; }).join("") +
          '</div><p class="hint">এখন জমা দিলে এগুলো ভুল/বাকি ধরা হবে, আর উত্তর বদলানো যাবে না।</p>',
        actions: [{ label: "তবুও জমা দাও", cls: "alt", fn: doSubmit },
                  { label: "বাকিগুলো দিতে চাই", fn: function () { pending = true; leave(); dir = u[0] > idx ? 1 : -1; idx = u[0]; save(); draw(); } }],
        onMount: function (box, close) {
          box.querySelectorAll(".qc-chips button").forEach(function (b) {
            b.onclick = function () { var t = Number(b.dataset.i); close(); pending = true; leave(); dir = t > idx ? 1 : -1; idx = t; save(); draw(); };
          });
        }
      });
    }

    function paintQ(root) {
      var q = Qs[idx], a = ans[idx], r = right(idx), sh = shown[idx] || submitted, ok = a === r && !shown[idx];
      var btns = root.querySelectorAll(".q-opt-btn");
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i], k = Number(b.dataset.opt);
        b.classList.remove("correct", "wrong");
        if (wrongs[idx].indexOf(k) >= 0 || (sh && a === k && a !== r)) b.classList.add("wrong");
        if ((ok || sh) && k === r) b.classList.add("correct");
        b.disabled = ok || sh || locked[idx];
      }
      var fb = root.querySelector("#qFeedback");
      if (ok) {
        fb.innerHTML = '<div class="q-explain"><b>সঠিক!</b> ' + (q.explain || "") + "</div>";
      } else if (sh) {
        fb.innerHTML = '<div class="q-explain"><b>' + (a ? "ভুল হয়েছে।" : "উত্তর দেওয়া হয়নি।") + "</b> " + (q.explain || "") + "</div>";
      } else if (a) {
        fb.innerHTML = '<div class="qc-wrong"><b>উত্তর ভুল।</b>' + (locked[idx] ? '' : ' অন্য অপশন বেছে নিয়ে বদলাতে পারো।') +
          '<div class="qc-actions"><button type="button" class="alt qc-show">উত্তর দেখাও</button><span class="qc-cd"></span></div></div>';
        fb.querySelector(".qc-show").onclick = function () { auto.stop(); shown[idx] = true; save(); paintQ(root); bindCounts(root); };
      } else fb.innerHTML = "";
    }
    function bindCounts(root) {
      root.querySelector(".qc-done").textContent = "উত্তর: " + toBn(doneCount()) + "/" + toBn(n);
    }

    function draw() {
      auto.stop();
      if (!n) { C.innerHTML = '<div class="panel"><p class="msg">এই কুইজের জন্য প্রশ্ন নেই।</p></div>'; return; }
      if (idx >= n) { drawResult(); return; }
      var q = Qs[idx], optAr = q.optAr != null ? q.optAr : !!o.optAr;
      var long = (q.promptAr || "").length > 22, bnOn = Prefs.getShowBn(), useBn = !!o.bnToggle;
      C.innerHTML = '<div class="qc-root">' + (note ? '<p class="hint qc-note">' + note + "</p>" : "") +
        '<div class="quiz-box-card qc-card ' + (dir > 0 ? "qc-in-next" : dir < 0 ? "qc-in-prev" : "") + '">' +
        '<div class="qc-head"><span>প্রশ্ন ' + toBn(idx + 1) + " / " + toBn(n) + "</span></div>" +
        (q.promptAr ? '<div class="q-prompt-ar ar"' + (long ? ' style="font-size:1.7em;line-height:1.9"' : "") + ">" + q.promptAr + "</div>" : "") +
        (q.promptBn ? (useBn ? '<button type="button" class="qc-bn-btn' + (bnOn ? " on" : "") + '">বাংলা অর্থ ' + (bnOn ? "লুকাও" : "দেখো") + '</button>' : "") +
          '<div class="q-prompt-bn"' + (useBn && !bnOn ? ' style="display:none"' : "") + ">" + q.promptBn + "</div>" : "") +
        '<div class="q-ask">' + q.ask + "</div>" +
        '<div class="q-options" id="qOpts">' +
        (q.options || []).map(function (opt, i) { return '<button type="button" class="q-opt-btn' + (optAr ? " ar" : "") + '" data-opt="' + (i + 1) + '">' + opt + "</button>"; }).join("") +
        '</div><div id="qFeedback"></div></div>' + navHtml("run") + "</div>";
      note = "";
      var root = C.querySelector(".qc-root");
      bindNav(root);
      paintQ(root);
      var bb = root.querySelector(".qc-bn-btn");
      if (bb) bb.onclick = function () {
        var on = !Prefs.getShowBn(); Prefs.setShowBn(on);
        root.querySelector(".q-prompt-bn").style.display = on ? "" : "none";
        bb.classList.toggle("on", on); bb.textContent = "বাংলা অর্থ " + (on ? "লুকাও" : "দেখো");
      };
      root.querySelectorAll(".q-opt-btn").forEach(function (b) {
        b.addEventListener("click", function () {
          if (b.disabled) return;
          auto.stop();
          var k = Number(b.dataset.opt); ans[idx] = k;
          if (k !== right(idx) && wrongs[idx].indexOf(k) < 0) wrongs[idx].push(k);
          save(); paintQ(root); bindCounts(root);
          if (nextTarget() < 0) return;
          var at = idx;
          if (k === right(idx)) auto.start(function () { if (active() && idx === at) goAuto(); });
          else {
            var cd = root.querySelector(".qc-cd");
            auto.start(function () { if (active() && idx === at) goAuto(); }, Prefs.getWrongDelay(), function (s) { if (cd) cd.textContent = "পরের প্রশ্ন " + toBn(s) + " সেকেন্ডে… (অন্য উত্তর বা বাটনে চাপলে থামবে)"; });
          }
        });
      });
    }

    function drawResult() {
      var sc = score(), un = n - doneCount(), bad = n - sc - un;
      C.innerHTML = '<div class="qc-root"><div class="quiz-box-card qc-card qc-result ' + (dir > 0 ? "qc-in-next" : "") + '" style="text-align:center">' +
        "<h2>" + title + " সম্পন্ন হয়েছে!</h2>" +
        '<p style="font-size:1.25em;margin:12px 0">আপনার স্কোর: <b>' + toBn(sc) + "</b> / <b>" + toBn(n) + "</b></p>" +
        (un ? '<p class="hint">' + toBn(un) + "টি প্রশ্নের উত্তর দেওয়া হয়নি।</p>" : "") +
        '<p class="hint">প্রথমবারেই সঠিক: <b>' + toBn(firstTry()) + "</b> টি</p>" +
        '<p class="hint">"উত্তর দেখাও" চেপে দেখা প্রশ্নে নম্বর ধরা হয়নি।</p>' +
        '<div class="actions" style="justify-content:center">' +
        '<button type="button" class="teacher-btn" id="qcRestart">আবার কুইজ দিন</button>' +
        (bad + un > 0 ? '<button type="button" class="alt" id="qcReview">ভুল / বাকি প্রশ্নগুলো দেখো</button>' : "") +
        "</div></div>" + navHtml("run") + "</div>";
      var root = C.querySelector(".qc-root");
      bindNav(root);
      root.querySelector("#qcRestart").onclick = reset;
      var rv = root.querySelector("#qcReview");
      if (rv) rv.onclick = function () {
        for (var i = 0; i < n; i++) if (!isRight(i)) { idx = i; dir = -1; save(); draw(); return; }
      };
    }

    var unbind = bindInput(C, next, prev, active);
    var ctl = {
      goto: function (i) { leave(); idx = Math.max(0, Math.min(maxIdx(), i)); dir = 0; save(); draw(); },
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
    wrap.innerHTML = navHtml("deck");
    var root = wrap.firstChild;
    host.insertAdjacentElement("afterend", root);
    var auto = Auto(function () { return root; });
    var prevB = root.querySelector(".qc-prev"), nextB = root.querySelector(".qc-next");
    var cnt = root.querySelector(".qc-count"), allB = root.querySelector(".qc-all");
    bindSettings(root, null);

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

    var api = { goto: function (k) { auto.stop(); i = k; dir = 0; show(); }, refresh: show };
    host.__qcDeck = api;
    show();
    return api;
  }

  window.ArQuizPrefs = Prefs;
  window.ArQuiz = { Prefs: Prefs, run: run, deck: deck };
})();
