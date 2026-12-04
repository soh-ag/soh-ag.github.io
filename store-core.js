/*
 * store-core.js: শিক্ষার্থীর অগ্রগতির ডেটা-যুক্তি (Firebase ছাড়া, তাই আলাদাভাবে পরীক্ষা করা যায়)।
 *
 * প্রতিটি এন্ট্রির মধ্যে u (সর্বশেষ বদলানোর সময়, মিলিসেকেন্ড) থাকে।
 * দুই ডিভাইসের ডেটা মেলানোর সময় প্রতিটি এন্ট্রির মধ্যে যেটির u বেশি সেটি জেতে।
 * মুছে ফেলা এন্ট্রি {del:true, u} হয়ে থাকে, যাতে অন্য ডিভাইসে মুছে ফেলা ঠিকভাবে পৌঁছায়।
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StoreCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // অগ্রগতির বিভাগ। নতুন কিছু যোগ করতে চাইলে শুধু এই তালিকায় নাম বসান।
  var SECTIONS = ['words', 'dialogues', 'quizResults', 'bookmarks', 'notes'];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function emptyState() {
    var s = { v: 1, profile: {} };
    SECTIONS.forEach(function (k) { s[k] = {}; });
    return s;
  }

  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }

  function normalize(x) {
    var s = emptyState();
    if (!isObj(x)) return s;
    if (isObj(x.profile)) s.profile = clone(x.profile);
    SECTIONS.forEach(function (k) { if (isObj(x[k])) s[k] = clone(x[k]); });
    return s;
  }

  function sortKeys(v) {
    if (Array.isArray(v)) return v.map(sortKeys);
    if (isObj(v)) {
      var o = {};
      Object.keys(v).sort().forEach(function (k) { o[k] = sortKeys(v[k]); });
      return o;
    }
    return v;
  }

  function canon(v) { return JSON.stringify(sortKeys(v)); }
  function equal(a, b) { return canon(normalize(a)) === canon(normalize(b)); }

  function put(state, section, id, value, now) {
    if (SECTIONS.indexOf(section) < 0) throw new Error('অজানা বিভাগ: ' + section);
    var s = normalize(state);
    var item = clone(value || {});
    delete item.del;
    item.u = now;
    s[section][id] = item;
    return s;
  }

  function remove(state, section, id, now) {
    if (SECTIONS.indexOf(section) < 0) throw new Error('অজানা বিভাগ: ' + section);
    var s = normalize(state);
    s[section][id] = { del: true, u: now };
    return s;
  }

  function setProfile(state, obj, now) {
    var s = normalize(state);
    s.profile = Object.assign({}, s.profile, clone(obj || {}), { u: now });
    return s;
  }

  // দুটির মধ্যে নতুনটি; সময় সমান হলে বিষয়বস্তু দেখে নির্ধারিত (যাতে a,b উল্টালেও একই ফল হয়)
  function newer(x, y) {
    var ux = x.u || 0, uy = y.u || 0;
    if (ux !== uy) return ux > uy ? x : y;
    return canon(x) >= canon(y) ? x : y;
  }

  function merge(a, b) {
    a = normalize(a); b = normalize(b);
    var out = emptyState();
    out.profile = clone(newer(a.profile, b.profile));
    SECTIONS.forEach(function (k) {
      var ids = {};
      Object.keys(a[k]).forEach(function (i) { ids[i] = 1; });
      Object.keys(b[k]).forEach(function (i) { ids[i] = 1; });
      Object.keys(ids).forEach(function (id) {
        var x = a[k][id], y = b[k][id];
        out[k][id] = clone(!x ? y : !y ? x : newer(x, y));
      });
    });
    return out;
  }

  // মুছে ফেলা ছাড়া এন্ট্রির তালিকা: [{id, ...fields}]
  function items(state, section) {
    var s = normalize(state);
    return Object.keys(s[section]).filter(function (id) { return !s[section][id].del; })
      .map(function (id) { return Object.assign({ id: id }, s[section][id]); });
  }

  return {
    SECTIONS: SECTIONS, emptyState: emptyState, normalize: normalize, put: put, remove: remove,
    setProfile: setProfile, merge: merge, items: items, equal: equal
  };
});
