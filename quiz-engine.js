/* quiz-engine.js — নতুন কুইজ সিস্টেম (এক ইঞ্জিন, এক ফরম্যাট, দুই মোড)
 *
 *  পেজ:      quiz.html?set=<id>[&id=<সংলাপ>]
 *  রেজিস্ট্রি: quiz-sets.json  (কোন কুইজ কোন ফাইলে, কোন ফরম্যাটে)
 *  মোড:
 *    অনুশীলন — প্রতি উত্তরে সাথে সাথে ফিডব্যাক + ব্যাখ্যা
 *    পরীক্ষা — শেষে জমা; আগে পর্যন্ত উত্তর বদলানো যায়; ফলাফলে সব ব্যাখ্যা
 *  ফলাফল: টপিকভিত্তিক বিশ্লেষণ, "ভুলগুলো আবার দাও", দুর্বল প্রশ্নের তালিকা (স্পেসড রিপিটিশন-লাইট)
 *  সেটিং: ArQuizPrefs (ড্যাশবোর্ডের সাথে একই; কী: ar_quiz_prefs_v1)
 *
 *  প্রশ্নের স্ট্যান্ডার্ড ফরম্যাট:
 *   {id, type:"mcq"|"order", promptAr, promptBn, ask, options[], answer, explain, topics[], optAr}
 *   mcq   → answer = ১-ভিত্তিক অপশন নম্বর
 *   order → options = শব্দ-টুকরো (এলোমেলো), answer = সঠিক ক্রমের শব্দ-অ্যারে
 */
(function () {
  "use strict";

  /* ---------- সহায়ক ---------- */
  var BD = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BD[d]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var Store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
      if (window.ArCloud && window.ArCloud.touch) { try { window.ArCloud.touch(k); } catch (e) {} }
    },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fmtTime(ms) { var s = Math.round(ms / 1000), m = Math.floor(s / 60); return m ? bn(m) + " মি " + bn(s % 60) + " সে" : bn(s) + " সেকেন্ড"; }

  /* ---------- সেটিং (ড্যাশবোর্ডের সাথে একই API) ---------- */
  var PK = "ar_quiz_prefs_v1", MAX_MS = 10000;
  var DEF = { autoOn: true, autoDelayMs: 1000, wrongOn: false, wrongDelayMs: 3000, showBn: false };
  function readP() { var p = Store.get(PK, {}); return p && typeof p === "object" ? p : {}; }
  function writeP(p) { Store.set(PK, p); try { window.dispatchEvent(new CustomEvent("arQuizPrefs", { detail: p })); } catch (e) {} }
  function clamp(v, d) { v = Number(v); return isFinite(v) && v >= 0 ? Math.min(v, MAX_MS) : d; }
  var Prefs = {
    get: function (k) { var v = readP()[k]; return v == null ? DEF[k] : v; },
    set: function (k, v) { var p = readP(); p[k] = v; writeP(p); },
    getDelay: function () { return Prefs.get("autoOn") ? clamp(Prefs.get("autoDelayMs"), 1000) : 0; },
    getWrongDelay: function () { return Prefs.get("wrongOn") ? clamp(Prefs.get("wrongDelayMs"), 3000) : 0; },
    setDelay: function (ms) {
      ms = Math.max(0, Math.min(MAX_MS, Math.round(Number(ms) || 0)));
      var p = readP(); if (ms === 0) p.autoOn = false; else { p.autoOn = true; p.autoDelayMs = ms; } writeP(p); return ms;
    },
    setWrongDelay: function (ms) {
      ms = Math.max(0, Math.min(MAX_MS, Math.round(Number(ms) || 0)));
      var p = readP(); if (ms === 0) p.wrongOn = false; else { p.wrongOn = true; p.wrongDelayMs = ms; } writeP(p); return ms;
    },
    rawDelay: function () { return clamp(Prefs.get("autoDelayMs"), 1000); },
    rawWrong: function () { return clamp(Prefs.get("wrongDelayMs"), 3000); },
    label: function (ms) { return ms === 0 ? "বন্ধ" : bn(ms / 1000) + " সেকেন্ড"; }
  };

  /* ---------- ডেটা অ্যাডাপ্টার: পুরোনো ফরম্যাট → স্ট্যান্ডার্ড ---------- */
  function adapt(def, raw) {
    var list, title = def.title;
    if (def.format === "dialogue") {
      list = raw[def.field] || [];
      if (raw.titleBn) title = raw.titleBn + " — " + def.title;
      return { title: title, questions: list.map(function (q, i) {
        return { id: q.id != null ? q.id : i + 1, type: "mcq", promptAr: q.promptAr || "", promptBn: q.promptBn || "", bnShow: true,
          ask: q.ask || "", options: q.options || [], answer: Number(q.answer), explain: q.explain || "", topics: q.topics || [], optAr: def.optAr != null ? def.optAr : !!q.optAr };
      }) };
    }
    list = Array.isArray(raw) ? raw : (raw.questions || []);
    if (raw && raw.quiz_title && !Array.isArray(raw)) title = raw.quiz_title;
    if (def.format === "irab") {
      return { title: title, questions: list.map(function (it, i) {
        var opts = it.options || it.o || [], ans = Number(it.correct_option || it.a || 1);
        var t = it.target_term_arabic || it.t || "", r = it.target_term_bangla || it.r || "";
        return { id: i + 1, type: "mcq", promptAr: it.arabic_sentence || it.s || "", promptBn: "অর্থ: " + (it.bangla_meaning || it.b || ""),
          ask: 'এই বাক্যে <b class="ar">' + esc(t) + "</b> (" + esc(r) + ") কোনটি?", options: opts, answer: ans, optAr: true,
          explain: 'সঠিক উত্তর: <b class="ar">' + esc(opts[ans - 1] || "") + "</b> — এটিই " + esc(r) + "।", topics: r ? [r] : [] };
      }) };
    }
    return { title: title, questions: list.map(function (q, i) {
      return { id: q.id != null ? q.id : i + 1, type: q.type || "mcq", promptAr: q.promptAr || "", promptBn: q.promptBn || "",
        ask: q.ask || "", options: q.options || [], answer: q.answer, explain: q.explain || "", topics: q.topics || [], optAr: q.optAr != null ? q.optAr : !!def.optAr };
    }) };
  }

  /* ---------- সাইটের নিচের নেভিগেশন (ফিক্সড) থাকলে আমাদের বার তার ওপরে বসাই ---------- */
  var dockLast = 0;
  function measureDock(force) {
    var now = Date.now(); if (!force && now - dockLast < 400) return; dockLast = now;
    var vh = window.innerHeight, h = 0, list = [];
    [].forEach.call(document.body.children, function (c) { list.push(c); [].forEach.call(c.children || [], function (d) { list.push(d); }); });
    list.forEach(function (e) {
      if (e.id === "quizApp" || (e.classList && e.classList.contains("qe-modal"))) return;
      var cs = getComputedStyle(e);
      if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden") return;
      var r = e.getBoundingClientRect();
      if (r.height > 20 && r.height < 180 && r.top > vh * 0.5 && r.bottom >= vh - 2) h = Math.max(h, Math.round(vh - r.top));
    });
    var st = document.documentElement.style;
    st.setProperty("--qe-dock", h + "px"); st.setProperty("--qe-safe", h ? "0px" : "env(safe-area-inset-bottom)");
  }

  /* ---------- পপআপ ---------- */
  function modal(o) {
    var ov = document.createElement("div"); ov.className = "qe-modal";
    ov.innerHTML = '<div class="qe-modal-box" role="dialog" aria-modal="true"><h3>' + (o.title || "") + "</h3><div class=\"qe-m-body\">" + (o.html || "") + '</div><div class="qe-modal-act"></div></div>';
    var box = ov.firstChild, act = $(".qe-modal-act", box);
    function close() { document.removeEventListener("keydown", esc2); if (ov.parentNode) ov.parentNode.removeChild(ov); if (o.onClose) o.onClose(); }
    function esc2(e) { if (e.key === "Escape") close(); }
    (o.actions || []).forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a.label; b.className = a.primary ? "qe-primary" : "qe-ghost";
      b.onclick = function () { if (!a.keep) close(); if (a.fn) a.fn(); }; act.appendChild(b);
    });
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    document.addEventListener("keydown", esc2);
    document.body.appendChild(ov);
    if (o.onMount) o.onMount(box, close);
    var f = $("button.qe-primary", box) || $("button", box); if (f) f.focus();
    return close;
  }

  var ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  var ICON_DONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  /* =====================================================
   *  অ্যাপ
   * ===================================================== */
  function start(rootSel, opts) {
    var root = $(rootSel); if (!root) return;
    opts = opts || {};
    var params = new URLSearchParams(opts.search != null ? opts.search : location.search);
    var setId = params.get("set") || "jumla", dlgId = params.get("id") || "family-home";
    var regUrl = opts.registry || "quiz-sets.json";

    var def, meta, Q = [], setKey, skey, hkey;
    var sess = null, view = "start", dir = 0, pending = false;
    var cfg = { count: 0, shuffle: false };
    var autoT = null;
    var unbind = [];

    root.innerHTML = '<div class="qe"><p class="qe-muted">লোড হচ্ছে…</p></div>';

    fetch(regUrl + "?v=" + Date.now()).then(function (r) { if (!r.ok) throw new Error("registry"); return r.json(); }).then(function (reg) {
      def = reg[setId]; if (!def) throw new Error("set");
      var src = def.src.replace("{id}", encodeURIComponent(dlgId));
      return fetch(src + (src.indexOf("?") < 0 ? "?v=" + Date.now() : "")).then(function (r) { if (!r.ok) throw new Error("data"); return r.json(); });
    }).then(function (raw) {
      meta = adapt(def, raw); Q = meta.questions;
      if (!Q.length) throw new Error("empty");
      setKey = setId + (def.src.indexOf("{id}") >= 0 ? ":" + dlgId : "");
      skey = "ar_quiz_sess_v2:" + setKey; hkey = "ar_quiz_stats_v2:" + setKey;
      document.title = meta.title + " — আরবি কুইজ";
      sess = Store.get(skey, null);
      if (sess && (sess.v !== 2 || sess.n !== Q.length)) sess = null;
      view = "start"; render();
      bindGlobal();
      measureDock(true); setTimeout(function () { measureDock(true); }, 500); setTimeout(function () { measureDock(true); }, 1800);
      window.addEventListener("resize", function () { measureDock(true); });
      if (window.ArCloud) {
        window.ArCloud.onChange(function () { if (view === "start") renderStart(); });
        window.addEventListener("arCloudSynced", function () {
          var s2 = Store.get(skey, null);
          if (view !== "quiz") { sess = s2 && s2.v === 2 && s2.n === Q.length ? s2 : null; }
          if (view === "start") renderStart();
        });
      }
    }).catch(function () {
      root.innerHTML = '<div class="qe"><div class="qe-sec"><b>কুইজ লোড করা যায়নি।</b><p class="qe-muted">GitHub Pages-এ আপলোড করলে চলবে; কম্পিউটারে দেখতে লোকাল সার্ভার (Live Server) লাগবে। <code>quiz-sets.json</code> ও ডেটা ফাইল একই জায়গায় আছে কিনা দেখো।</p><a class="qe-ghost" href="quizzes.html">← সব কুইজ</a></div></div>';
    });

    /* ---------- তথ্য ---------- */
    function qid(i) { return String(Q[i].id); }
    function stats() { return Store.get(hkey, { q: {}, hist: [] }); }
    function weakList() { var s = stats().q; return Q.map(function (_, i) { return i; }).filter(function (i) { var r = s[qid(i)]; return r && r.wrong > 0 && r.box < 3; }); }
    function curQi() { return sess.order[sess.pos]; }
    function ansOf(qi) { return sess.a[qi]; }
    function isAnswered(qi) {
      var a = sess.a[qi], q = Q[qi]; if (!a) return false;
      if (q.type === "order") return !!a.sel && a.sel.length === q.options.length;
      return a.sel != null && a.sel > 0;
    }
    function grade(qi) {
      var a = sess.a[qi], q = Q[qi]; if (!a || !isAnswered(qi)) return false;
      if (q.type === "order") return a.sel.map(function (i) { return q.options[i]; }).join("\u0001") === q.answer.join("\u0001");
      return a.sel === Number(q.answer);
    }
    function locked(qi) { var a = sess.a[qi]; return !!sess.submitted || (sess.mode === "practice" && !!a && !!a.done); }
    function unansweredPos() { var u = []; sess.order.forEach(function (qi, p) { if (!isAnswered(qi)) u.push(p); }); return u; }
    function tick() { var now = Date.now(); sess.elapsed += Math.min(now - sess.tick, 60000); sess.tick = now; }
    function save() { if (!sess) return; tick(); Store.set(skey, sess); }

    /* ---------- অটো-নেক্সট ---------- */
    function stopAuto() {
      if (autoT) { clearTimeout(autoT); autoT = null; }
      var b = $(".qe-timer i"); if (b) { b.style.transition = "none"; b.style.width = "0"; }
    }
    function startAuto(ms, fn) {
      stopAuto(); if (!ms) return;
      var b = $(".qe-timer i");
      if (b) { b.style.transition = "none"; b.style.width = "0"; void b.offsetWidth; b.style.transition = "width " + ms + "ms linear"; b.style.width = "100%"; }
      autoT = setTimeout(function () { autoT = null; fn(); }, ms);
    }
    function nextTarget() {
      if (pending) {
        var u = unansweredPos().filter(function (p) { return p !== sess.pos; });
        var after = u.filter(function (p) { return p > sess.pos; });
        if (after.length) return after[0];
        if (u.length) return u[0];
        pending = false;
      }
      return sess.pos < sess.order.length - 1 ? sess.pos + 1 : -1;
    }
    function afterAnswer(qi, ok) {
      if (sess.submitted) return;
      var t = nextTarget(); if (t < 0) return;
      var ms = sess.mode === "practice" ? (ok ? Prefs.getDelay() : Prefs.getWrongDelay()) : Prefs.getDelay();
      startAuto(ms, function () { if (view === "quiz" && curQi() === qi && !sess.submitted) goPos(t); });
    }

    /* ---------- নেভিগেশন ---------- */
    function goPos(p) {
      if (p < 0 || p >= sess.order.length) return;
      stopAuto(); dir = p > sess.pos ? 1 : p < sess.pos ? -1 : 0; sess.pos = p; save(); renderQuiz();
      var dot = $(".qe-dot.cur"); if (dot && dot.scrollIntoView) { try { dot.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) {} }
    }
    function step(d) {
      var p = sess.pos + d;
      if (d > 0 && p >= sess.order.length) { if (sess.submitted) { view = "result"; render(); } else finish(); return; }
      goPos(p);
    }

    /* ---------- সেশন শুরু ---------- */
    function begin(mode, subset, round) {
      var base = subset || Q.map(function (_, i) { return i; });
      if (!subset && (cfg.shuffle || cfg.count)) base = shuffle(base);
      if (!subset && cfg.count && cfg.count < base.length) base = base.slice(0, cfg.count);
      if (subset && cfg.shuffle) base = shuffle(base);
      sess = { v: 2, n: Q.length, mode: mode, round: round || "all", order: base, pos: 0, a: {}, flags: {}, submitted: false, elapsed: 0, tick: Date.now(), startedAt: Date.now() };
      pending = false; dir = 0; save(); view = "quiz"; render();
      window.scrollTo({ top: 0 });
    }

    /* ---------- উত্তর ---------- */
    function pick(qi, k) {
      if (locked(qi)) return;
      var a = sess.a[qi] || (sess.a[qi] = {});
      if (sess.mode === "exam" && a.sel === k) { a.sel = null; save(); stopAuto(); renderQuiz(true); return; }
      a.sel = k; dir = 0;
      if (sess.mode === "practice") { a.done = true; a.ok = grade(qi); }
      save(); renderQuiz(true);
      afterAnswer(qi, sess.mode === "practice" ? a.ok : true);
    }
    function orderAdd(qi, i) {
      if (locked(qi)) return;
      var a = sess.a[qi] || (sess.a[qi] = { sel: [] }); a.sel = a.sel || [];
      if (a.sel.indexOf(i) >= 0) return; a.sel.push(i); save(); renderQuiz(true);
      if (sess.mode === "exam" && isAnswered(qi)) afterAnswer(qi, true);
    }
    function orderRemove(qi, pos) {
      if (locked(qi)) return; var a = sess.a[qi]; if (!a || !a.sel) return; a.sel.splice(pos, 1); stopAuto(); save(); renderQuiz(true);
    }
    function orderCheck(qi) {
      var a = sess.a[qi]; if (!a || !isAnswered(qi)) return; a.done = true; a.ok = grade(qi); save(); renderQuiz(true); afterAnswer(qi, a.ok);
    }
    function toggleFlag(qi) { sess.flags[qi] = !sess.flags[qi]; if (!sess.flags[qi]) delete sess.flags[qi]; save(); renderQuiz(true); }

    /* ---------- জমা / শেষ ---------- */
    function finish() {
      stopAuto();
      var u = unansweredPos(), fl = Object.keys(sess.flags).length;
      var label = sess.mode === "exam" ? "জমা দাও" : "শেষ করো";
      if (!u.length) {
        if (sess.mode === "practice" && !fl) { doFinish(); return; }
        modal({ title: sess.mode === "exam" ? "জমা দেবে?" : "শেষ করবে?",
          html: "<p>" + (sess.mode === "exam" ? "জমা দেওয়ার পর আর উত্তর বদলানো যাবে না।" : "") + (fl ? " চিহ্নিত " + bn(fl) + "টি প্রশ্ন আছে।" : "") + "</p>",
          actions: [{ label: "আরেকটু দেখি" }, { label: label, primary: true, fn: doFinish }] });
        return;
      }
      modal({
        title: bn(u.length) + "টি প্রশ্নের উত্তর দেওয়া হয়নি",
        html: "<p>নিচের প্রশ্নগুলো বাদ পড়েছে। কোনোটায় চাপলে সেখানে যাবে:</p><div class=\"qe-modal-chips\">" +
          u.map(function (p) { return '<button type="button" data-p="' + p + '">' + bn(p + 1) + "</button>"; }).join("") + '</div><p class="qe-muted">এখন ' + label + " দিলে এগুলো ভুল ধরা হবে।</p>",
        actions: [{ label: "তবুও " + label, fn: doFinish }, { label: "বাকিগুলো দিতে চাই", primary: true, fn: function () { pending = true; goPos(u[0]); } }],
        onMount: function (box, close) { $$(".qe-modal-chips button", box).forEach(function (b) { b.onclick = function () { close(); pending = true; goPos(Number(b.dataset.p)); }; }); }
      });
    }
    function doFinish() {
      stopAuto(); pending = false;
      sess.submitted = true; sess.pos = 0; save();
      var res = result(); sess.res = { score: res.score, total: res.total };
      var st = stats(), now = Date.now();
      sess.order.forEach(function (qi) {
        var k = qid(qi), r = st.q[k] || (st.q[k] = { seen: 0, wrong: 0, box: 0 });
        if (!isAnswered(qi)) return;
        r.seen++; r.last = now;
        if (grade(qi)) r.box = Math.min(3, r.box + 1); else { r.wrong++; r.box = 1; }
      });
      st.hist.unshift({ date: now, mode: sess.mode, round: sess.round, score: res.score, total: res.total, ms: sess.elapsed });
      st.hist = st.hist.slice(0, 20); Store.set(hkey, st);
      if (window.ArAuth && window.ArAuth.getUser && window.ArAuth.getUser()) {
        try { window.ArAuth.addScore({ title: meta.title + (sess.mode === "exam" ? " (পরীক্ষা)" : " (অনুশীলন)"), category: "quiz", score: res.score, total: res.total }); } catch (e) {}
      }
      Store.set(skey, sess);
      view = "result"; render(); window.scrollTo({ top: 0 });
    }
    function result() {
      var total = sess.order.length, score = 0, wrong = [], skipped = [], topics = {};
      sess.order.forEach(function (qi, p) {
        var ok = grade(qi), ans = isAnswered(qi);
        if (ok) score++; else if (ans) wrong.push(p); else skipped.push(p);
        Q[qi].topics.forEach(function (t) { var o = topics[t] || (topics[t] = { ok: 0, n: 0 }); o.n++; if (ok) o.ok++; });
      });
      return { score: score, total: total, wrong: wrong, skipped: skipped, topics: topics };
    }

    /* =====================================================
     *  রেন্ডার
     * ===================================================== */
    function render() {
      stopAuto();
      if (view === "start") renderStart(); else if (view === "quiz") renderQuiz(); else renderResult();
      measureDock();
    }

    function renderStart() {
      var tset = {}; Q.forEach(function (q) { q.topics.forEach(function (t) { tset[t] = (tset[t] || 0) + 1; }); });
      var topics = Object.keys(tset);
      var st = stats(), weak = weakList(), hist = st.hist.slice(0, 3);
      var resumable = sess && !sess.submitted && sess.order && Object.keys(sess.a).length > 0;
      var h = '<div class="qe"><div class="qe-top"><a class="qe-ghost" href="quizzes.html" aria-label="সব কুইজ">←</a><div class="qe-title">' + esc(meta.title) + '</div><button type="button" class="qe-ghost qe-gear" aria-label="সেটিং">⚙</button></div>';
      h += '<div class="qe-sec"><div class="qe-chips"><span class="qe-chip"><b>' + bn(Q.length) + '</b>টি প্রশ্ন</span>' + topics.map(function (t) { return '<span class="qe-chip">' + esc(t) + " · " + bn(tset[t]) + "</span>"; }).join("") + "</div></div>";
      if (resumable) {
        var done = sess.order.filter(function (qi) { return isAnswered(qi); }).length;
        h += '<div class="qe-resume"><div><b>অসম্পূর্ণ ' + (sess.mode === "exam" ? "পরীক্ষা" : "অনুশীলন") + '</b><div class="qe-muted">' + bn(done) + "/" + bn(sess.order.length) + "টির উত্তর দেওয়া হয়েছে</div></div>" +
          '<button type="button" class="qe-primary qe-resume-btn">চালিয়ে যাও</button></div>';
      } else if (sess && sess.submitted && sess.res) {
        h += '<div class="qe-resume"><div><b>শেষ ফলাফল: ' + bn(sess.res.score) + "/" + bn(sess.res.total) + '</b></div><button type="button" class="qe-ghost qe-last-btn">ফলাফল দেখো</button></div>';
      }
      if (Q.length > 10) {
        h += '<div class="qe-sec"><h2>কতগুলো প্রশ্ন?</h2><div class="qe-chips">' +
          [10, 20, 0].filter(function (c) { return c === 0 || c < Q.length; }).map(function (c) { return '<button type="button" class="qe-chip btn' + (cfg.count === c ? " on" : "") + '" data-c="' + c + '">' + (c ? bn(c) + "টি (এলোমেলো)" : "সবগুলো (" + bn(Q.length) + ")") + "</button>"; }).join("") +
          '</div><label class="qe-toggle" style="margin-top:10px"><input type="checkbox" class="qe-shuf"' + (cfg.shuffle ? " checked" : "") + "> প্রশ্ন এলোমেলো করো</label></div>";
      }
      h += '<div class="qe-modes"><button type="button" class="qe-mode" data-m="practice"><b>অনুশীলন</b><span>প্রতি উত্তরের পরেই সঠিক-ভুল ও ব্যাখ্যা দেখাবে। শেখার জন্য সেরা।</span></button>' +
        '<button type="button" class="qe-mode" data-m="exam"><b>পরীক্ষা</b><span>শেষে জমা দিলে ফল। জমার আগে উত্তর বদলানো যায়।</span></button></div>';
      if (weak.length) h += '<div class="qe-sec"><h2>দুর্বল প্রশ্ন (' + bn(weak.length) + 'টি)</h2><p class="qe-muted">আগে যেগুলো ভুল করেছো আর এখনো পাকা হয়নি।</p><button type="button" class="qe-ghost qe-weak-btn">শুধু এগুলো অনুশীলন করো</button></div>';
      if (hist.length) h += '<div class="qe-sec"><h2>সাম্প্রতিক চেষ্টা</h2>' + hist.map(function (x) {
        return '<div class="qe-hist"><span>' + new Date(x.date).toLocaleDateString("bn-BD") + " · " + (x.mode === "exam" ? "পরীক্ষা" : "অনুশীলন") + (x.round && x.round !== "all" ? " (" + (x.round === "retry" ? "ভুল-রাউন্ড" : "দুর্বল") + ")" : "") + "</span><b>" + bn(x.score) + "/" + bn(x.total) + "</b></div>"; }).join("") + "</div>";
      h += cloudHtml();
      h += "</div>";
      root.innerHTML = h;
      var si = $(".qe-signin", root); if (si) si.onclick = function () { var m = $(".qe-cloud-msg", root); if (m) m.textContent = "সাইন-ইন হচ্ছে…"; window.ArCloud.signIn().catch(function (e) { var mm = $(".qe-cloud-msg", root); if (mm) mm.textContent = "সাইন-ইন হয়নি (" + ((e && (e.code || e.message)) || "ত্রুটি") + ")। পপআপ ব্লক করা থাকলে অনুমতি দাও।"; }); };
      var so = $(".qe-signout", root); if (so) so.onclick = function () { window.ArCloud.signOut(); };
      $(".qe-gear", root).onclick = openSettings;
      $$(".qe-mode", root).forEach(function (b) { b.onclick = function () { begin(b.dataset.m); }; });
      $$(".qe-chip.btn", root).forEach(function (b) { b.onclick = function () { cfg.count = Number(b.dataset.c); renderStart(); }; });
      var sh = $(".qe-shuf", root); if (sh) sh.onchange = function () { cfg.shuffle = sh.checked; };
      var rb = $(".qe-resume-btn", root); if (rb) rb.onclick = function () { sess.tick = Date.now(); view = "quiz"; render(); };
      var lb = $(".qe-last-btn", root); if (lb) lb.onclick = function () { view = "result"; render(); };
      var wb = $(".qe-weak-btn", root); if (wb) wb.onclick = function () { begin("practice", weak, "weak"); };
    }

    function cloudHtml() {
      var C = window.ArCloud; if (!C || !C.enabled) return "";
      var s = C.state();
      if (!s.user) return '<div class="qe-sec qe-cloud"><h2>☁ সব ডিভাইসে অগ্রগতি</h2><p class="qe-muted">Google দিয়ে সাইন-ইন করলে অগ্রগতি, দুর্বল প্রশ্ন ও সেটিং ফোন-কম্পিউটার সবখানে মিলবে। সাইন-ইন ছাড়াও কুইজ দেওয়া যায়।</p>' +
        '<button type="button" class="qe-primary qe-signin">Google দিয়ে সাইন-ইন</button><div class="qe-muted qe-cloud-msg" style="margin-top:8px"></div></div>';
      var stx = s.status === "syncing" ? "সিঙ্ক হচ্ছে…" : s.status === "error" ? "সিঙ্ক হয়নি (" + esc(s.err) + ")" : s.last ? "সিঙ্ক হয়েছে ✓" : "";
      return '<div class="qe-sec qe-cloud"><h2>☁ সিঙ্ক চালু</h2><div class="qe-hist"><span>' + esc(s.user.name || s.user.email) + '</span><span class="qe-muted">' + stx + '</span></div>' +
        '<button type="button" class="qe-ghost qe-signout" style="margin-top:6px">সাইন-আউট</button></div>';
    }

    function dotClass(p) {
      var qi = sess.order[p], a = sess.a[qi], c = "qe-dot";
      if (p === sess.pos) c += " cur";
      if (sess.submitted || (sess.mode === "practice" && a && a.done)) { if (!isAnswered(qi)) c += ""; else c += grade(qi) ? " ok" : " bad"; }
      else if (isAnswered(qi)) c += " ans";
      if (sess.flags[qi]) c += " flag";
      return c;
    }

    function renderQuiz(inPlace) {
      var qi = curQi(), q = Q[qi], a = sess.a[qi] || {}, reveal = locked(qi);
      var total = sess.order.length, answeredN = sess.order.filter(isAnswered).length;
      var bnOn = Prefs.get("showBn"), useToggle = q.promptBn && !q.bnShow;
      var animCls = !inPlace && dir ? (dir > 0 ? " qe-in-next" : " qe-in-prev") : "";
      var long = (q.promptAr || "").length > 22;
      var h = '<div class="qe"><div class="qe-top"><button type="button" class="qe-ghost qe-exit" aria-label="বাইরে যাও">←</button><div class="qe-title qe-hide-sm">' + esc(meta.title) + "</div>" +
        '<button type="button" class="qe-ghost qe-gear" aria-label="সেটিং">⚙</button>' +
        (sess.submitted ? '<button type="button" class="qe-primary qe-fin">ফলাফল</button>' : '<button type="button" class="qe-primary qe-fin">' + (sess.mode === "exam" ? "জমা দাও" : "শেষ করো") + "</button>") + "</div>";
      h += '<div class="qe-prog"><i style="width:' + (answeredN / total * 100) + '%"></i></div>';
      h += '<div class="qe-dots" role="navigation" aria-label="প্রশ্ন তালিকা">' + sess.order.map(function (_, p) { return '<button type="button" class="' + dotClass(p) + '" data-p="' + p + '" aria-label="প্রশ্ন ' + bn(p + 1) + '">' + bn(p + 1) + "</button>"; }).join("") + "</div>";
      h += '<div class="qe-card' + animCls + '"><div class="qe-card-head"><span>প্রশ্ন ' + bn(sess.pos + 1) + " / " + bn(total) + (q.topics[0] ? ' · <span class="qe-badge">' + esc(q.topics.join(" + ")) + "</span>" : "") + "</span>" +
        (sess.submitted ? "" : '<button type="button" class="qe-flagbtn' + (sess.flags[qi] ? " on" : "") + '">⚑ ' + (sess.flags[qi] ? "চিহ্নিত" : "চিহ্নিত করো") + "</button>") + "</div>";
      if (q.promptAr) h += '<div class="qe-prompt ar' + (long ? " long" : "") + '">' + q.promptAr + "</div>";
      if (q.promptBn) {
        if (useToggle) h += '<button type="button" class="qe-bn' + (bnOn ? " on" : "") + '">বাংলা অর্থ ' + (bnOn ? "লুকাও" : "দেখো") + '</button><div class="qe-bn-text"' + (bnOn ? "" : ' style="display:none"') + ">" + q.promptBn + "</div>";
        else h += '<div class="qe-bn-text">' + q.promptBn + "</div>";
      }
      h += '<div class="qe-ask">' + q.ask + "</div>";

      if (q.type === "order") {
        var sel = a.sel || [];
        h += '<div class="qe-line" aria-label="তোমার সাজানো বাক্য">' + sel.map(function (i, pos) { return '<button type="button" class="qe-tok ar" data-rm="' + pos + '"' + (reveal ? " disabled" : "") + ">" + q.options[i] + "</button>"; }).join("") + "</div>";
        h += '<div class="qe-pool">' + q.options.map(function (w, i) { return '<button type="button" class="qe-tok ar" data-add="' + i + '"' + (reveal || sel.indexOf(i) >= 0 ? " disabled" : "") + ">" + w + "</button>"; }).join("") + "</div>";
        if (!reveal && sess.mode === "practice") h += '<button type="button" class="qe-primary qe-check qe-continue"' + (isAnswered(qi) ? "" : " disabled") + ">যাচাই করো</button>";
      } else {
        h += '<div class="qe-opts" role="group">' + q.options.map(function (o, i) {
          var k = i + 1, c = "qe-opt" + (q.optAr ? " ar" : "");
          if (reveal) c += k === Number(q.answer) ? " ok" : (a.sel === k ? " bad" : " dim"); else if (a.sel === k) c += " sel";
          return '<button type="button" class="' + c + '" data-k="' + k + '"' + (reveal ? " disabled" : "") + '><span class="qe-key">' + bn(k) + '</span><span class="qe-opt-t">' + o + "</span></button>";
        }).join("") + "</div>";
      }

      h += '<div class="qe-live" aria-live="polite">';
      if (reveal) {
        var ans = isAnswered(qi), ok = ans && grade(qi);
        var corr = q.type === "order" ? '<div class="ar" style="font-size:1.4em;margin:4px 0">' + q.answer.join(" ") + "</div>" : "";
        h += '<div class="qe-fb ' + (ok ? "ok" : ans ? "bad" : "") + '"><b>' + (ok ? "✔ সঠিক!" : ans ? "✘ ভুল হয়েছে" : "— উত্তর দেওয়া হয়নি") + "</b>" + (ok ? "" : corr) + (q.explain || "") + "</div>";
        if (!sess.submitted && sess.mode === "practice") {
          var last = sess.pos === total - 1;
          h += '<button type="button" class="qe-primary qe-continue qe-go">' + (last ? "ফলাফল দেখো" : "পরবর্তী প্রশ্ন →") + "</button>";
        }
      }
      h += "</div></div>";

      var atLast = sess.pos === total - 1;
      h += '<div class="qe-bar"><div class="qe-bar-in"><button type="button" class="qe-ic qe-prev" aria-label="আগের প্রশ্ন"' + (sess.pos === 0 ? " disabled" : "") + ">" + ICON_PREV + "</button>" +
        '<div class="qe-mid">' + bn(sess.pos + 1) + " / " + bn(total) + '<div class="qe-timer"><i></i></div></div>' +
        '<button type="button" class="qe-ic qe-next" aria-label="' + (atLast ? (sess.submitted ? "ফলাফল" : "শেষ") : "পরের প্রশ্ন") + '">' + (atLast ? ICON_DONE : ICON_NEXT) + "</button></div></div></div>";

      root.innerHTML = h;
      bindQuiz(qi, q);
    }

    function bindQuiz(qi, q) {
      $(".qe-exit", root).onclick = function () { stopAuto(); save(); view = "start"; render(); };
      $(".qe-gear", root).onclick = openSettings;
      $(".qe-fin", root).onclick = function () { if (sess.submitted) { view = "result"; render(); } else finish(); };
      $$(".qe-dot", root).forEach(function (b) { b.onclick = function () { goPos(Number(b.dataset.p)); }; });
      $(".qe-prev", root).onclick = function () { step(-1); };
      $(".qe-next", root).onclick = function () { step(1); };
      $$(".qe-opt", root).forEach(function (b) { b.onclick = function () { pick(qi, Number(b.dataset.k)); }; });
      $$("[data-add]", root).forEach(function (b) { b.onclick = function () { orderAdd(qi, Number(b.dataset.add)); }; });
      $$("[data-rm]", root).forEach(function (b) { b.onclick = function () { orderRemove(qi, Number(b.dataset.rm)); }; });
      var ck = $(".qe-check", root); if (ck) ck.onclick = function () { orderCheck(qi); };
      var fl = $(".qe-flagbtn", root); if (fl) fl.onclick = function () { toggleFlag(qi); };
      var go = $(".qe-go", root); if (go) go.onclick = function () { step(1); };
      var bb = $(".qe-bn", root); if (bb) bb.onclick = function () {
        var on = !Prefs.get("showBn"); Prefs.set("showBn", on);
        $(".qe-bn-text", root).style.display = on ? "" : "none"; bb.classList.toggle("on", on); bb.textContent = "বাংলা অর্থ " + (on ? "লুকাও" : "দেখো");
      };
    }

    function renderResult() {
      var r = result(), pc = Math.round(r.score / r.total * 100);
      var msg = pc >= 90 ? "চমৎকার! 🎉" : pc >= 70 ? "ভালো হয়েছে 👍" : pc >= 50 ? "আরেকটু অনুশীলন দরকার" : "ভুলগুলো থেকেই শেখা হয় — আবার চেষ্টা করো";
      var h = '<div class="qe"><div class="qe-top"><a class="qe-ghost" href="quizzes.html" aria-label="সব কুইজ">←</a><div class="qe-title">' + esc(meta.title) + "</div></div>";
      h += '<div class="qe-sec qe-score"><big>' + bn(r.score) + " / " + bn(r.total) + '</big><div>' + bn(pc) + "% · " + msg + '</div><div class="qe-stats"><span class="qe-stat">✔ সঠিক ' + bn(r.score) + '</span><span class="qe-stat">✘ ভুল ' + bn(r.wrong.length) + "</span>" +
        (r.skipped.length ? '<span class="qe-stat">— বাদ ' + bn(r.skipped.length) + "</span>" : "") + '<span class="qe-stat">⏱ ' + fmtTime(sess.elapsed) + "</span></div></div>";
      var tk = Object.keys(r.topics);
      if (tk.length > 1) {
        tk.sort(function (x, y) { return r.topics[x].ok / r.topics[x].n - r.topics[y].ok / r.topics[y].n; });
        h += '<div class="qe-sec"><h2>টপিকভিত্তিক ফল</h2>' + tk.map(function (t) {
          var o = r.topics[t], p = Math.round(o.ok / o.n * 100), cls = p < 60 ? "low" : p < 80 ? "mid" : "";
          return '<div class="qe-topic"><span>' + esc(t) + (p < 60 ? ' <span class="qe-weak">দুর্বল</span>' : "") + '</span><span class="qe-meter"><i class="' + cls + '" style="width:' + p + '%"></i></span><b>' + bn(o.ok) + "/" + bn(o.n) + "</b></div>"; }).join("") + "</div>";
      }
      h += '<div class="qe-sec"><h2>প্রশ্ন ধরে ধরে দেখো</h2><div class="qe-dots" style="flex-wrap:wrap;overflow:visible">' + sess.order.map(function (_, p) {
        var qi = sess.order[p], c = "qe-dot" + (isAnswered(qi) ? (grade(qi) ? " ok" : " bad") : "");
        return '<button type="button" class="' + c + '" data-p="' + p + '" aria-label="প্রশ্ন ' + bn(p + 1) + '">' + bn(p + 1) + "</button>"; }).join("") + "</div></div>";
      var bad = r.wrong.concat(r.skipped);
      h += '<div class="qe-acts">' + (bad.length ? '<button type="button" class="qe-primary qe-retry">ভুল/বাদ ' + bn(bad.length) + "টি আবার দাও</button>" : "") +
        '<button type="button" class="qe-ghost qe-review">সব উত্তর পর্যালোচনা</button><button type="button" class="qe-ghost qe-again">নতুন করে শুরু</button><a class="qe-ghost" href="quizzes.html">সব কুইজ</a></div></div>';
      root.innerHTML = h;
      $$(".qe-dot", root).forEach(function (b) { b.onclick = function () { sess.pos = Number(b.dataset.p); dir = 0; view = "quiz"; render(); }; });
      var rt = $(".qe-retry", root); if (rt) rt.onclick = function () { begin("practice", bad.map(function (p) { return sess.order[p]; }), "retry"); };
      $(".qe-review", root).onclick = function () { sess.pos = 0; dir = 0; view = "quiz"; render(); };
      $(".qe-again", root).onclick = function () { view = "start"; render(); };
    }

    /* ---------- সেটিং ---------- */
    function openSettings() {
      var box;
      function body() {
        var on = Prefs.get("autoOn"), won = Prefs.get("wrongOn");
        return '<div class="qe-row"><label class="qe-toggle"><input type="checkbox" data-t="autoOn"' + (on ? " checked" : "") + "> সঠিক উত্তরের পর অটো-নেক্সট</label></div>" +
          '<div class="qe-row"><span>সময়</span><span class="qe-step"><button type="button" data-s="d-"' + (on ? "" : " disabled") + '>−</button><b>' + Prefs.label(Prefs.rawDelay()) + '</b><button type="button" data-s="d+"' + (on ? "" : " disabled") + ">+</button></span></div>" +
          '<div class="qe-row"><label class="qe-toggle"><input type="checkbox" data-t="wrongOn"' + (won ? " checked" : "") + "> ভুল উত্তরের পরও অটো-নেক্সট (অনুশীলন)</label></div>" +
          '<div class="qe-row"><span>সময়</span><span class="qe-step"><button type="button" data-s="w-"' + (won ? "" : " disabled") + '>−</button><b>' + Prefs.label(Prefs.rawWrong()) + '</b><button type="button" data-s="w+"' + (won ? "" : " disabled") + ">+</button></span></div>" +
          '<p class="qe-muted">ভুল উত্তরে ব্যাখ্যা পড়ার সময় দিতে সাধারণত নিজে "পরবর্তী" চাপাই ভালো।</p>';
      }
      function paint() {
        $(".qe-m-body", box).innerHTML = body();
        $$("[data-t]", box).forEach(function (c) { c.onchange = function () { Prefs.set(c.dataset.t, c.checked); paint(); }; });
        $$("[data-s]", box).forEach(function (b) {
          b.onclick = function () {
            var k = b.dataset.s;
            if (k === "d-") Prefs.setDelay(Math.max(500, Prefs.rawDelay() - 500)); else if (k === "d+") Prefs.setDelay(Math.min(MAX_MS, Prefs.rawDelay() + 500));
            else if (k === "w-") Prefs.setWrongDelay(Math.max(500, Prefs.rawWrong() - 500)); else Prefs.setWrongDelay(Math.min(MAX_MS, Prefs.rawWrong() + 500));
            paint();
          };
        });
      }
      modal({ title: "⚙ সেটিং", html: "", actions: [{ label: "ঠিক আছে", primary: true }], onMount: function (b) { box = b; paint(); } });
    }

    /* ---------- সোয়াইপ ও কীবোর্ড ---------- */
    function bindGlobal() {
      var x0 = 0, y0 = 0, ok = false;
      root.addEventListener("touchstart", function (e) {
        if (view !== "quiz" || !e.touches || e.touches.length !== 1 || (e.target.closest && e.target.closest(".qe-dots,.qe-line,.qe-pool,input"))) { ok = false; return; }
        ok = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
      }, { passive: true });
      root.addEventListener("touchend", function (e) {
        if (!ok) return; ok = false;
        var c = e.changedTouches[0], dx = c.clientX - x0, dy = c.clientY - y0;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
      }, { passive: true });
      document.addEventListener("keydown", function (e) {
        if (view !== "quiz" || e.altKey || e.ctrlKey || e.metaKey || document.querySelector(".qe-modal")) return;
        var t = e.target; if (t && t.closest && t.closest("input,textarea,select")) return;
        var q = Q[curQi()];
        if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1);
        else if (q.type === "mcq" && /^[1-9]$/.test(e.key) && Number(e.key) <= q.options.length) pick(curQi(), Number(e.key));
        else if (e.key === "Enter" && $(".qe-go", root)) step(1);
      });
    }
  }

  window.ArQuizPrefs = Prefs;
  window.ArQuizApp = { start: start, adapt: adapt };
})();
