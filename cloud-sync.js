/* cloud-sync.js — Google সাইন-ইন + Firestore সিঙ্ক (কুইজের অগ্রগতি, স্ট্যাটস, সেটিং)
 *
 *  • firebase-config.js-এ আসল মান থাকলেই চালু হয়; না থাকলে ArCloud.enabled = false এবং সবকিছু আগের মতো।
 *  • ডেটা: users/{uid}/kv/{কী}  →  { k, v (JSON টেক্সট), t (সময়) }
 *  • মার্জ: সাধারণ কী → নতুনটা জেতে; স্ট্যাটস → প্রশ্নভিত্তিক ও হিস্ট্রি মিলিয়ে একত্র (দুই ডিভাইসের ডেটা হারায় না)
 *
 *  API: ArCloud.enabled, .state(), .signIn(), .signOut(), .sync(), .touch(key), .onChange(cb)
 */
(function () {
  "use strict";

  var TSK = "ar_cloud_ts_v1";
  var SYNCED = ["ar_quiz_prefs_v1", "ar_quiz_stats_v2:", "ar_quiz_sess_v2:"];
  var FB_VER = "10.14.1";

  function isSynced(k) { return SYNCED.some(function (p) { return k === p || k.indexOf(p) === 0; }); }
  function readTs() { try { return JSON.parse(localStorage.getItem(TSK) || "{}") || {}; } catch (e) { return {}; } }
  function writeTs(o) { try { localStorage.setItem(TSK, JSON.stringify(o)); } catch (e) {} }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function parse(s) { try { return JSON.parse(s); } catch (e) { return null; } }

  var backend = null, timer = null, lastSyncAt = 0;
  var pending = {};
  var listeners = [];
  var S = { user: null, status: "idle", last: 0, err: "" };

  function emit() { listeners.slice().forEach(function (f) { try { f(S); } catch (e) {} }); }
  function setStatus(st, err) { S.status = st; S.err = err || ""; if (st === "ok") S.last = Date.now(); emit(); }

  /* ---------- মার্জ ---------- */
  function mergeStats(a, b) {
    var q = {}, ka = a.q || {}, kb = b.q || {};
    Object.keys(ka).concat(Object.keys(kb)).forEach(function (k) {
      if (q[k]) return;
      var x = ka[k], y = kb[k];
      if (!x) q[k] = y; else if (!y) q[k] = x;
      else q[k] = (y.last || 0) > (x.last || 0) || ((y.last || 0) === (x.last || 0) && (y.seen || 0) > (x.seen || 0)) ? y : x;
    });
    var seen = {}, hist = [];
    (a.hist || []).concat(b.hist || []).forEach(function (h) { var id = h.date + ":" + h.score + ":" + h.total; if (!seen[id]) { seen[id] = 1; hist.push(h); } });
    hist.sort(function (x, y) { return y.date - x.date; });
    return { q: q, hist: hist.slice(0, 20) };
  }
  function merge(k, lv, lt, rv, rt) {
    if (lv === rv) return { v: lv, t: Math.max(lt, rt) };
    if (k.indexOf("ar_quiz_stats_v2:") === 0) {
      var a = parse(lv), b = parse(rv);
      if (a && b) {
        var m = JSON.stringify(mergeStats(a, b));
        if (m === lv) return { v: lv, t: lt || rt };
        if (m === rv) return { v: rv, t: rt };
        return { v: m, t: Date.now() };
      }
    }
    return rt > lt ? { v: rv, t: rt } : { v: lv, t: lt || Date.now() };
  }

  /* ---------- সিঙ্ক ---------- */
  function sync() {
    if (!backend || !S.user) return Promise.resolve();
    var uid = S.user.uid;
    setStatus("syncing");
    return backend.list(uid).then(function (remote) {
      var ts = readTs(), jobs = [], changed = false, keys = {};
      Object.keys(remote).forEach(function (k) { if (isSynced(k)) keys[k] = 1; });
      for (var i = 0; i < localStorage.length; i++) { var lk = localStorage.key(i); if (lk && isSynced(lk)) keys[lk] = 1; }
      Object.keys(keys).forEach(function (k) {
        var lv = lsGet(k), lt = ts[k] || 0, r = remote[k];
        if (!r) { if (lv != null) { ts[k] = lt || Date.now(); jobs.push(backend.set(uid, k, lv, ts[k])); } return; }
        if (lv == null) { lsSet(k, r.v); ts[k] = r.t; changed = true; return; }
        var m = merge(k, lv, lt, r.v, r.t);
        if (m.v !== lv) { lsSet(k, m.v); changed = true; }
        ts[k] = m.t;
        if (m.v !== r.v) jobs.push(backend.set(uid, k, m.v, m.t));
      });
      writeTs(ts);
      return Promise.all(jobs).then(function () { return changed; });
    }).then(function (changed) {
      lastSyncAt = Date.now(); setStatus("ok");
      if (changed) { try { window.dispatchEvent(new CustomEvent("arCloudSynced")); } catch (e) {} }
    }).catch(function (e) { setStatus("error", (e && (e.code || e.message)) || String(e)); });
  }

  function flush() {
    timer = null;
    if (!backend || !S.user) return;
    var uid = S.user.uid, ts = readTs(), keys = Object.keys(pending); pending = {};
    keys.forEach(function (k) {
      var v = lsGet(k); if (v == null || v.length > 400000) return;
      backend.set(uid, k, v, ts[k] || Date.now()).then(function () { setStatus("ok"); }, function (e) { pending[k] = 1; setStatus("error", (e && (e.code || e.message)) || String(e)); });
    });
  }
  function touch(k) {
    if (!isSynced(k)) return;
    var ts = readTs(); ts[k] = Date.now(); writeTs(ts);
    if (!backend || !S.user) return;
    pending[k] = 1; if (timer) clearTimeout(timer); timer = setTimeout(flush, 1500);
  }

  /* ---------- ব্যাকএন্ড ---------- */
  function attach(b) {
    backend = b; api.enabled = true;
    b.onAuth(function (u, err) {
      S.user = u || null;
      if (err) { setStatus("error", err.message || String(err)); return; }
      emit();
      if (u) sync();
    });
  }

  function firebaseBackend(cfg) {
    var base = "https://www.gstatic.com/firebasejs/" + FB_VER + "/", mods = null;
    function load() {
      if (!mods) mods = Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]).then(function (m) {
        var app = m[0].initializeApp(cfg);
        return { A: m[1], F: m[2], auth: m[1].getAuth(app), db: m[2].getFirestore(app) };
      });
      return mods;
    }
    return {
      onAuth: function (cb) {
        load().then(function (M) {
          M.A.onAuthStateChanged(M.auth, function (u) { cb(u ? { uid: u.uid, name: u.displayName || "", email: u.email || "", photo: u.photoURL || "" } : null); });
        }).catch(function (e) { cb(null, e); });
      },
      signIn: function () { return load().then(function (M) { return M.A.signInWithPopup(M.auth, new M.A.GoogleAuthProvider()); }); },
      signOut: function () { return load().then(function (M) { return M.A.signOut(M.auth); }); },
      list: function (uid) {
        return load().then(function (M) { return M.F.getDocs(M.F.collection(M.db, "users", uid, "kv")); }).then(function (snap) {
          var o = {}; snap.forEach(function (d) { var x = d.data(); if (x && x.k) o[x.k] = { v: x.v, t: x.t || 0 }; }); return o;
        });
      },
      set: function (uid, k, v, t) {
        return load().then(function (M) { return M.F.setDoc(M.F.doc(M.db, "users", uid, "kv", encodeURIComponent(k)), { k: k, v: v, t: t }); });
      }
    };
  }

  var api = {
    enabled: false,
    state: function () { return S; },
    signIn: function () { if (!backend) return Promise.reject(new Error("সিঙ্ক চালু নেই")); return backend.signIn(); },
    signOut: function () { if (!backend) return Promise.resolve(); return backend.signOut(); },
    sync: sync,
    touch: touch,
    onChange: function (cb) { listeners.push(cb); return function () { listeners = listeners.filter(function (f) { return f !== cb; }); }; },
    _attach: attach
  };
  window.ArCloud = api;

  var cfg = window.AR_FIREBASE;
  if (cfg && cfg.apiKey && cfg.projectId && !/YOUR_/.test(cfg.apiKey + cfg.projectId)) attach(firebaseBackend(cfg));

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && S.user && Date.now() - lastSyncAt > 30000) sync();
  });
})();
