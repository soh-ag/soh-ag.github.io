/*
 * content-core.js: শব্দ ও সংলাপের ডেটা-যুক্তি (Firebase ছাড়া, তাই আলাদাভাবে পরীক্ষা করা যায়)।
 * শব্দ-তালিকা এক সমতল টেবিল: প্রতিটি শব্দ এক সারি, এক্সেলের মতো। ইসম ও ফি'ল একই কাঠামোয়, কলাম আলাদা।
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ContentCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  // কলামের তালিকা: key, বাংলা শিরোনাম, কোন ধরনে দেখাবে (both/ism/fil)। নতুন কলাম লাগলে শুধু এখানে এক সারি যোগ করুন।
  var COLUMNS = [
    { key: 'type',   label: 'ধরন',          kind: 'both', hint: 'ইসম / ফি\'ল / হরফ / সর্বনাম / নাম' },
    { key: 'ar',     label: 'আরবি',         kind: 'both' },
    { key: 'bn',     label: 'অর্থ',          kind: 'both' },
    { key: 'sing',   label: 'একবচন',        kind: 'ism' },
    { key: 'dual',   label: 'দ্বিবচন',       kind: 'ism' },
    { key: 'plural', label: 'বহুবচন',       kind: 'ism' },
    { key: 'gender', label: 'লিঙ্গ',         kind: 'ism' },
    { key: 'madi',   label: 'মাদী',         kind: 'fil' },
    { key: 'mudari', label: 'মুদারি\'',     kind: 'fil' },
    { key: 'fail',   label: 'ফাইলুন',       kind: 'fil' },
    { key: 'masdar', label: 'মাসদার',       kind: 'fil' },
    { key: 'amr',    label: 'আমর',          kind: 'fil' },
    { key: 'nahi',   label: 'নাহি',          kind: 'fil' },
    { key: 'bab',    label: 'বাব',           kind: 'fil' },
    { key: 'root',   label: 'ধাতু',          kind: 'both' },
    { key: 'exAr',   label: 'বাক্য (আরবি)',   kind: 'both' },
    { key: 'exBn',   label: 'বাক্যের অর্থ',    kind: 'both' },
    { key: 'v',      label: 'যাচাই',         kind: 'both', hint: '১ = যাচাই হয়েছে' }
  ];
  var KEYS = COLUMNS.map(function (c) { return c.key; });

  // শিরোনামের বিকল্প নাম (এক্সেল/CSV-র ওপরের সারি বাংলা বা ইংরেজি যেকোনোটি হতে পারে)
  var ALIASES = {
    type: ['type', 'ধরন', 'টাইপ', 'প্রকার'],
    ar: ['ar', 'আরবি', 'শব্দ', 'arabic', 'word'],
    bn: ['bn', 'অর্থ', 'meaning', 'বাংলা'],
    sing: ['sing', 'singular', 'একবচন'],
    dual: ['dual', 'দ্বিবচন', 'দুইবচন'],
    plural: ['plural', 'বহুবচন'],
    gender: ['gender', 'লিঙ্গ', 'লিংগ'],
    madi: ['madi', 'মাদী', 'মাযী', 'মাজি'],
    mudari: ['mudari', 'মুদারি', 'মুযারি', 'মুদারে', 'মুজারি'],
    fail: ['fail', 'ফাইলুন', 'ফায়েল', 'ফাইল'],
    masdar: ['masdar', 'মাসদার', 'মাছদার'],
    amr: ['amr', 'আমর', 'আমার'],
    nahi: ['nahi', 'নাহি', 'নাহী'],
    bab: ['bab', 'বাব'],
    root: ['root', 'ধাতু', 'মূল', 'মাদ্দাহ'],
    exAr: ['exar', 'বাক্য', 'বাক্যআরবি', 'উদাহরণ', 'উদাহরণআরবি', 'বাক্য(আরবি)'],
    exBn: ['exbn', 'বাক্যেরঅর্থ', 'উদাহরণেরঅর্থ', 'বাক্যবাংলা', 'বাক্যঅর্থ'],
    v: ['v', 'যাচাই', 'verified']
  };

  function str(x) { return x == null ? '' : String(x).replace(/\s+/g, ' ').trim(); }

  function hkey(h) { return str(h).toLowerCase().replace(/[\s'’`ʼ\-_().]/g, ''); }

  // আরবি থেকে হারাকাত ও রূপভেদ সরিয়ে তুলনার রূপ
  function strip(s) {
    return str(s)
      .replace(/[ً-ٰٟۖ-ۭـ]/g, '')
      .replace(/[آأإٱ]/g, 'ا')
      .replace(/ى/g, 'ي');
  }

  function normType(t) {
    var k = hkey(t);
    if (!k) return '';
    if (['ism', 'ইসম', 'noun', 'اسم', 'اِسم', 'নাউন'].indexOf(k) >= 0 || k === strip('اِسْمٌ')) return 'ism';
    if (['fil', 'fiil', 'ফিল', 'ফেল', 'verb', 'فعل', 'ক্রিয়া'].indexOf(k) >= 0 || k === strip('فِعْلٌ')) return 'fil';
    if (['harf', 'হরফ', 'particle', 'حرف', 'حَرْف'].indexOf(k) >= 0 || k === strip('حَرْفٌ')) return 'harf';
    if (['zamir', 'সর্বনাম', 'pronoun', 'ضمير', 'ضَمِير'].indexOf(k) >= 0 || k === strip('ضَمِيرٌ')) return 'zamir';
    if (['nam', 'নাম', 'name', 'علم', 'عَلَم', 'নামবাচক'].indexOf(k) >= 0 || k === strip('عَلَمٌ')) return 'nam';
    return '';
  }

  function makeId(type, ar) {
    return type + '_' + strip(ar).replace(/\s+/g, '_');
  }

  // এক সারি (key→মান) থেকে পরিষ্কার শব্দ। বাদ গেলে {error} ফেরত।
  function normalizeWord(row) {
    var w = {};
    KEYS.forEach(function (k) { w[k] = str(row[k]); });
    w.type = normType(w.type);
    if (!w.type) {
      // ধরন না থাকলে কলাম দেখে অনুমান: মাদী/মুদারি' থাকলে ফি'ল, নইলে ইসম
      w.type = (w.madi || w.mudari || w.masdar) ? 'fil' : 'ism';
    }
    if (!w.ar) w.ar = w.type === 'fil' ? w.madi : (w.type === 'ism' ? w.sing : '');
    if (!w.ar) return { error: 'আরবি শব্দ নেই' };
    if (w.type === 'fil' && !w.madi) w.madi = w.ar;
    if (w.type === 'ism' && !w.sing) w.sing = w.ar;
    w.v = (w.v === '1' || w.v === '১' || w.v.toLowerCase() === 'true' || w.v === 'হ্যাঁ' || w.v === '✓') ? 1 : 0;
    w.id = makeId(w.type, w.ar);
    return { word: w };
  }

  // টেবিল (সারির সারি, প্রথম সারি শিরোনাম বা শিরোনাম ছাড়া) → শব্দ
  function parseTable(rows) {
    rows = (rows || []).filter(function (r) { return r && r.some(function (c) { return str(c); }); });
    if (!rows.length) return { words: [], errors: [] };
    var map = {}, first = rows[0], hits = 0;
    first.forEach(function (h, i) {
      var k = hkey(h);
      for (var key in ALIASES) if (ALIASES[key].map(hkey).indexOf(k) >= 0) { map[i] = key; hits++; break; }
    });
    var body;
    if (hits >= 2) body = rows.slice(1);
    else { map = {}; KEYS.forEach(function (k, i) { map[i] = k; }); body = rows; } // শিরোনাম নেই: ডিফল্ট ক্রম
    var words = [], errors = [];
    body.forEach(function (r, n) {
      var o = {};
      Object.keys(map).forEach(function (i) { if (r[i] != null) o[map[i]] = r[i]; });
      var res = normalizeWord(o);
      if (res.error) errors.push({ row: n + (hits >= 2 ? 2 : 1), msg: res.error });
      else words.push(res.word);
    });
    return { words: words, errors: errors };
  }

  // পেস্ট করা সারি আসলে শিরোনাম কিনা (দুটির বেশি ঘর শিরোনামের নামের সঙ্গে মেলে)
  function isHeaderRow(cells) {
    var n = 0;
    (cells || []).forEach(function (c) {
      var k = hkey(c);
      if (!k) return;
      for (var key in ALIASES) if (ALIASES[key].map(hkey).indexOf(k) >= 0) { n++; break; }
    });
    return n >= 2;
  }

  // সরল CSV/TSV পার্সার (উদ্ধৃতিচিহ্নসহ)
  function parseDelimited(text) {
    text = String(text || '').replace(/^﻿/, '');
    var delim = (text.split('\n')[0].split('\t').length > 1) ? '\t' : ',';
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (c !== '\r') cur += c;
    }
    row.push(cur); rows.push(row);
    return rows;
  }

  // নতুন শব্দ মিলিয়ে দেওয়া: একই id থাকলে নতুনটি পুরোনোটিকে বদলায়
  function upsert(list, incoming) {
    var idx = {}, out = list.slice();
    out.forEach(function (w, i) { idx[w.id] = i; });
    var added = 0, updated = 0;
    incoming.forEach(function (w) {
      if (w.id in idx) { out[idx[w.id]] = w; updated++; }
      else { idx[w.id] = out.length; out.push(w); added++; }
    });
    return { list: out, added: added, updated: updated };
  }

  function shard(list, size) {
    size = size || 150;
    var out = [];
    for (var i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
  }

  // সংলাপের শব্দ মেলানো: সূচক = প্রতিটি রূপ (হারাকাত ছাড়া) → শব্দের id
  var FORM_KEYS = ['ar', 'sing', 'dual', 'plural', 'madi', 'mudari', 'fail', 'masdar', 'amr', 'nahi'];
  function buildIndex(words) {
    var idx = {};
    words.forEach(function (w) {
      FORM_KEYS.forEach(function (k) {
        // এক ঘরে একাধিক রূপ থাকতে পারে (/ বা ، দিয়ে আলাদা)
        str(w[k]).split(/[\/،,؛;]/).forEach(function (part) {
          var s = strip(part);
          if (s && !(s in idx)) idx[s] = w.id;
        });
      });
    });
    return idx;
  }

  var PREFIXES = ['', 'ال', 'و', 'وال', 'ف', 'فال', 'ب', 'بال', 'ل', 'لل', 'ك', 'كال'];
  function matchToken(tok, idx) {
    var s = strip(tok).replace(/[.,!?؟،:;"“”()]/g, '');
    if (!s) return null;
    for (var i = 0; i < PREFIXES.length; i++) {
      var p = PREFIXES[i];
      if (p && s.indexOf(p) === 0 && s.length > p.length + 1) {
        var rest = s.slice(p.length);
        if (rest in idx) return idx[rest];
        if (p.slice(-2) === 'لل' && ('ل' + rest) in idx) return idx['ل' + rest];
      }
      if (!p && s in idx) return idx[s];
    }
    return null;
  }


  // ---- যুক্ত সর্বনাম (أَبِي = أَبٌ + ي) ----
  var SFX = ['كما', 'هما', 'كم', 'كن', 'هم', 'هن', 'ها', 'نا', 'ني', 'ي', 'ك', 'ه'];
  var SFX_BN = { 'ي': 'আমার', 'ني': 'আমাকে', 'ك': 'তোমার / তোমাকে', 'ه': 'তার / তাকে', 'ها': 'তার (স্ত্রী) / তাকে', 'هم': 'তাদের', 'هن': 'তাদের (স্ত্রী)', 'كم': 'তোমাদের', 'كن': 'তোমাদের (স্ত্রী)', 'كما': 'তোমাদের দুজনের', 'هما': 'তাদের দুজনের', 'نا': 'আমাদের / আমাদেরকে' };
  // টোকেনের শেষে সর্বনাম থাকলে সেটি বাদ দিয়ে ডিকশনারিতে খোঁজে। ফল {w, s, weak} বা null।
  // weak = মূল অংশ ২ অক্ষরের (ভুল মিলের ঝুঁকি বেশি), তাই ডিফল্টে টিক দেওয়া হয় না।
  function matchSuffix(tok, idx) {
    var s = strip(tok).replace(/[.,!?؟،:;"“”()]/g, '');
    if (!s) return null;
    for (var i = 0; i < SFX.length; i++) {
      var f = SFX[i];
      if (s.length > f.length + 1 && s.slice(-f.length) === f) {
        var base = s.slice(0, -f.length), tries = [base];
        if (/ت$/.test(base)) tries.push(base.slice(0, -1) + 'ة');
        for (var k = 0; k < tries.length; k++) {
          var w = matchToken(tries[k], idx);
          if (w) return { w: w, s: f, weak: base.replace(/^(ال|و|ف|ب|ل|ك)+/, '').length < 3 };
        }
      }
    }
    return null;
  }
  // টোকেন থেকে ক্লিটিক উপসর্গ (و ف ب ل ك ال) সরানো, হারাকাত রেখে। ডিকশনারিতে যোগের প্রস্তাবের জন্য।
  var PRE_RE = /^(?:[وفبلك][ً-ْ]*)?ا[ً-ْ]*ل[ً-ْ]*(?=[ء-ي])/;   // শুধু "ال"-সহ উপসর্গ (ভুল কাটার ঝুঁকি কম)
  function cleanCore(tok) {
    var t = String(tok || '').replace(/[.,!?؟،:;"“”()]/g, '').trim();
    var n = t.replace(PRE_RE, '');
    return n && strip(n).length >= 3 ? n : t;
  }

  // "বক্তা: কথা" থেকে বক্তা আলাদা করা (বক্তার নাম সর্বোচ্চ ৩ শব্দ)
  function splitSpeaker(t) {
    var m = /^([^:：]{1,40}?)\s*[:：]\s*(.+)$/.exec(t);
    if (m && m[1].trim().split(/\s+/).length <= 3) return { speaker: m[1].trim(), text: m[2].trim() };
    return { speaker: '', text: t };
  }
  var RE_AR = /[\u0600-\u06FF]/, RE_BN = /[\u0980-\u09FF]/;

  // "আরবি | বাংলা" লাইন → সংলাপের লাইন, প্রতিটি শব্দ ডিকশনারির সঙ্গে মেলানো
  // সতর্কতা: আরবি অংশে বাংলা বা বাংলা অংশে আরবি থাকলে (সাধারণত | ভুল জায়গায় পড়েছে)
  function parseDialogue(text, words) {
    var idx = buildIndex(words || []);
    var lines = [], unmatched = {}, warnings = [];
    String(text || '').split(/\r?\n/).forEach(function (raw, n) {
      var line = raw.trim();
      if (!line) return;
      var parts = line.split('|');
      var ar = str(parts[0]), bn = str(parts.slice(1).join(' | '));
      if (!ar) return;
      if (RE_BN.test(ar)) warnings.push({ line: n + 1, msg: 'আরবি অংশে বাংলা অক্ষর আছে' });
      if (RE_AR.test(bn)) warnings.push({ line: n + 1, msg: 'বাংলা অংশে আরবি অক্ষর আছে ( | চিহ্ন ভুল জায়গায়?)' });
      var sp = splitSpeaker(ar), spb = splitSpeaker(bn);
      var toks = sp.text.split(' ').filter(Boolean).map(function (t) {
        var w = matchToken(t, idx);
        if (!w) unmatched[strip(t).replace(/[.,!?؟،:;]/g, '')] = t;
        return w ? { t: t, w: w } : { t: t };
      });
      lines.push({ speaker: sp.speaker, speakerBn: spb.speaker, ar: sp.text, bn: spb.text, tokens: toks });
    });
    return { lines: lines, unmatched: Object.keys(unmatched).map(function (k) { return unmatched[k]; }), warnings: warnings };
  }

  return {
    COLUMNS: COLUMNS, KEYS: KEYS, strip: strip, normType: normType, makeId: makeId,
    isHeaderRow: isHeaderRow, splitSpeaker: splitSpeaker, normalizeWord: normalizeWord, parseTable: parseTable, parseDelimited: parseDelimited,
    upsert: upsert, shard: shard, buildIndex: buildIndex, matchToken: matchToken, matchSuffix: matchSuffix, cleanCore: cleanCore, SFX_BN: SFX_BN, parseDialogue: parseDialogue
  };
});
