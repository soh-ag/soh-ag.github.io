/*
 * sarf-core.js: সরফ ইঞ্জিন (Firebase ও পাতা ছাড়া, তাই আলাদাভাবে পরীক্ষা করা যায়)।
 *  - সুস্থ (সহীহ সালিম) ত্রিমূল ধাতুর ক্রিয়া: ধাতু + বাব থেকে সরফ সগির (৯ রূপ) ও সরফ কবির (১৪ সিগাহ) তৈরি।
 *  - ইসমের নিয়মিত রূপ: দ্বিবচন, বহুবচন, লিঙ্গান্তর, ই'রাবের তিন অবস্থা।
 *  - যেকোনো শব্দ খোঁজা: ডিকশনারি ও তৈরি করা রূপের সঙ্গে মিলিয়ে বিশ্লেষণ (সম্ভাবনার তালিকা দেয়, একটিকে চাপায় না)।
 * দুর্বল ধাতু, হামযাযুক্ত ও মুদ্দাআফ ক্রিয়ায় অটো-তৈরি বন্ধ; সেগুলো ডিকশনারির হাতে-দেওয়া তথ্য থেকে আসবে।
 * প্রতিটি রূপ ইউনিটের তালিকা: {t: অক্ষর+হরকত, k: 'root' | 'extra'} — এনিমেশনে মূল ও অতিরিক্ত হরফের রঙ আলাদা করতে।
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SarfCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  var MARKS = '[\\u064B-\\u065F\\u0670]';
  var SHADDA = 'ّ', SUKUN = 'ْ';

  // ---------- অক্ষর-ইউনিট ----------
  function units(s, kind) {
    var out = [], re = new RegExp('([\\u0621-\\u064A\\u0671\\u0660-\\u0669 ])(' + MARKS + '*)', 'g'), m;
    while ((m = re.exec(s))) out.push({ c: m[1], m: canonMarks(m[2]), k: kind || 'extra' });
    return out;
  }
  function canonMarks(m) { // শাদ্দা আগে, তারপর হরকত
    if (m.indexOf(SHADDA) < 0) return m;
    return SHADDA + m.replace(SHADDA, '');
  }
  function str(us) { return us.map(function (u) { return u.c + u.m; }).join(''); }
  function segs(us) { return us.map(function (u) { var o = { t: u.c + u.m, k: u.k }; if (u.n) o.n = u.n; return o; }); }
  function clone(us) { return us.map(function (u) { return { c: u.c, m: u.m, k: u.k }; }); }
  function canon(s) { return str(units(s)); }
  function strip(s) {
    return String(s == null ? '' : s).replace(/[ً-ٰٟۖ-ۭـ]/g, '')
      .replace(/[آأإٱ]/g, 'ا').replace(/ى/g, 'ي').trim();
  }
  // তুলনার জন্য: সুকুন ও রূপভেদ উপেক্ষা (দীর্ঘস্বরের পরের ০ নিয়ে লেখকভেদ আছে)
  function soft(s) { return canon(String(s || '')).replace(/ْ/g, '').replace(/[ـ]/g, '').replace(/ٰ/g, ''); }

  // ---------- বাব ----------
  var BABS = {
    n1: { name: 'নাসারা (ن)', v: 'ُ', madi: 'َ' },   // فَعَلَ يَفْعُلُ
    n2: { name: 'দারাবা (ض)', v: 'ِ', madi: 'َ' },   // فَعَلَ يَفْعِلُ
    n3: { name: 'ফাতাহা (ف)', v: 'َ', madi: 'َ' },   // فَعَلَ يَفْعَلُ
    n4: { name: 'সামি\'আ (س)', v: 'َ', madi: 'ِ' },  // فَعِلَ يَفْعَلُ
    n5: { name: 'কারুমা (ك)', v: 'ُ', madi: 'ُ' },   // فَعُلَ يَفْعُلُ
    n6: { name: 'হাসিবা (ح)', v: 'ِ', madi: 'ِ' },   // فَعِلَ يَفْعِلُ
    m1: { name: 'ইফ\'আল', t: ['أَفْعَلَ', 'يُفْعِلُ', 'أَفْعِلْ', 'إِفْعَالٌ', 'مُفْعِلٌ', 'مُفْعَلٌ', 'أُفْعِلَ', 'يُفْعَلُ'] },
    m2: { name: 'তাফ\'ঈল', t: ['فَعَّلَ', 'يُفَعِّلُ', 'فَعِّلْ', 'تَفْعِيلٌ', 'مُفَعِّلٌ', 'مُفَعَّلٌ', 'فُعِّلَ', 'يُفَعَّلُ'] },
    m3: { name: 'মুফা\'আলা', t: ['فَاعَلَ', 'يُفَاعِلُ', 'فَاعِلْ', 'مُفَاعَلَةٌ', 'مُفَاعِلٌ', 'مُفَاعَلٌ', 'فُوعِلَ', 'يُفَاعَلُ'] },
    m4: { name: 'তাফাঊল', t: ['تَفَعَّلَ', 'يَتَفَعَّلُ', 'تَفَعَّلْ', 'تَفَعُّلٌ', 'مُتَفَعِّلٌ', 'مُتَفَعَّلٌ', 'تُفُعِّلَ', 'يُتَفَعَّلُ'] },
    m5: { name: 'তাফা\'উল', t: ['تَفَاعَلَ', 'يَتَفَاعَلُ', 'تَفَاعَلْ', 'تَفَاعُلٌ', 'مُتَفَاعِلٌ', 'مُتَفَاعَلٌ', 'تُفُوعِلَ', 'يُتَفَاعَلُ'] },
    m6: { name: 'ইনফি\'আল', t: ['اِنْفَعَلَ', 'يَنْفَعِلُ', 'اِنْفَعِلْ', 'اِنْفِعَالٌ', 'مُنْفَعِلٌ', 'مُنْفَعَلٌ', 'اُنْفُعِلَ', 'يُنْفَعَلُ'] },
    m7: { name: 'ইফতি\'আল', t: ['اِفْتَعَلَ', 'يَفْتَعِلُ', 'اِفْتَعِلْ', 'اِفْتِعَالٌ', 'مُفْتَعِلٌ', 'مُفْتَعَلٌ', 'اُفْتُعِلَ', 'يُفْتَعَلُ'] },
    m8: { name: 'ইস্তিফ\'আল', t: ['اِسْتَفْعَلَ', 'يَسْتَفْعِلُ', 'اِسْتَفْعِلْ', 'اِسْتِفْعَالٌ', 'مُسْتَفْعِلٌ', 'مُسْتَفْعَلٌ', 'اُسْتُفْعِلَ', 'يُسْتَفْعَلُ'] }
  };
  var BAB_NAMES = {
    'نصر': 'n1', 'ضرب': 'n2', 'فتح': 'n3', 'سمع': 'n4', 'كرم': 'n5', 'حسب': 'n6',
    'افعال': 'm1', 'تفعيل': 'm2', 'مفاعلة': 'm3', 'فاعل': 'm3', 'تفعل': 'm4', 'تفاعل': 'm5', 'انفعال': 'm6', 'افتعال': 'm7', 'استفعال': 'm8'
  };
  // "سَمِعَ (س)" বা "إِفْعَال" বা "n4" → বাব-কি
  function parseBab(s) {
    s = String(s || '').trim();
    if (BABS[s]) return s;
    var t = strip(s).replace(/\(.*?\)/g, ' ').replace(/باب/g, ' ').trim().split(/\s+/)[0];
    return BAB_NAMES[t] || null;
  }

  // ---------- ধাতু ----------
  var WEAK = 'وياءأإآؤئىٱ';
  function parseRoot(r) {
    var letters = strip(String(r || '')).replace(/[\s,\-ـ]+/g, '').split('');
    // "هـ" টাটউইল সরানোর পর ه থাকে; স্পেসসহ ধাতু ("ك ت ب") ও জোড়া-লেখা ("كتب") দুটোই চলে
    return letters.length === 3 ? letters : null;
  }
  function isSound(letters) {
    if (!letters || letters.length !== 3) return false;
    for (var i = 0; i < 3; i++) if (WEAK.indexOf(letters[i]) >= 0) return false;
    return letters[1] !== letters[2];
  }

  // টেমপ্লেট (ف ع ل = ধাতুর ১ম, ২য়, ৩য় অক্ষর) থেকে ইউনিট
  function fill(template, r, extraNote) {
    var map = { 'ف': r[0], 'ع': r[1], 'ل': r[2] };
    return units(template).map(function (u) {
      if (map[u.c]) { return { c: map[u.c], m: u.m, k: 'root' }; }
      if (extraNote) u.n = extraNote;
      return u;
    });
  }

  function thulathiTemplates(b) {
    var B = BABS[b], v = B.v, mv = B.madi;
    var hv = (v === 'ُ') ? 'ُ' : 'ِ';
    return ['فَ' + 'ع' + mv + 'لَ', 'يَفْ' + 'ع' + v + 'لُ', 'ا' + hv + 'فْ' + 'ع' + v + 'لْ', null, 'فَاعِلٌ', 'مَفْعُولٌ', 'فُعِلَ', 'يُفْعَلُ'];
  }

  // রূপের ইউনিট-সংযোজন
  function conj(base, lastMark, extra, prefix, pn, sn) {
    var us = clone(base);
    if (prefix) { us[0] = { c: prefix, m: us[0].m, k: 'extra', n: pn || '' }; }
    us[us.length - 1].m = lastMark;
    var ex = units(extra, 'extra');
    if (sn) ex.forEach(function (u) { u.n = sn; });
    return us.concat(ex);
  }

  var PERSONS = [
    { ar: 'هُوَ', bn: 'সে (পুং)' }, { ar: 'هُمَا', bn: 'তারা দুজন (পুং)' }, { ar: 'هُمْ', bn: 'তারা (পুং)' },
    { ar: 'هِيَ', bn: 'সে (স্ত্রী)' }, { ar: 'هُمَا', bn: 'তারা দুজন (স্ত্রী)' }, { ar: 'هُنَّ', bn: 'তারা (স্ত্রী)' },
    { ar: 'أَنْتَ', bn: 'তুমি (পুং)' }, { ar: 'أَنْتُمَا', bn: 'তোমরা দুজন (পুং)' }, { ar: 'أَنْتُمْ', bn: 'তোমরা (পুং)' },
    { ar: 'أَنْتِ', bn: 'তুমি (স্ত্রী)' }, { ar: 'أَنْتُمَا', bn: 'তোমরা দুজন (স্ত্রী)' }, { ar: 'أَنْتُنَّ', bn: 'তোমরা (স্ত্রী)' },
    { ar: 'أَنَا', bn: 'আমি' }, { ar: 'نَحْنُ', bn: 'আমরা' }
  ];
  var PERSONS_IMP = PERSONS.slice(6, 12);

  var MADI_SFX = [['َ', ''], ['َ', 'ا'], ['ُ', 'وا'], ['َ', 'تْ'], ['َ', 'تَا'], [SUKUN, 'نَ'],
    [SUKUN, 'تَ'], [SUKUN, 'تُمَا'], [SUKUN, 'تُمْ'], [SUKUN, 'تِ'], [SUKUN, 'تُمَا'], [SUKUN, 'تُنَّ'], [SUKUN, 'تُ'], [SUKUN, 'نَا']];
  // মুদারির (প্রিফিক্স, শেষ-হরকত, অতিরিক্ত)
  var MUD_SFX = [['ي', 'ُ', ''], ['ي', 'َ', 'انِ'], ['ي', 'ُ', 'ونَ'], ['ت', 'ُ', ''], ['ت', 'َ', 'انِ'], ['ي', SUKUN, 'نَ'],
    ['ت', 'ُ', ''], ['ت', 'َ', 'انِ'], ['ت', 'ُ', 'ونَ'], ['ت', 'ِ', 'ينَ'], ['ت', 'َ', 'انِ'], ['ت', SUKUN, 'نَ'],
    ['أ', 'ُ', ''], ['ن', 'ُ', '']];
  var IMP_SFX = [[SUKUN, ''], ['َ', 'ا'], ['ُ', 'وا'], ['ِ', 'ي'], ['َ', 'ا'], [SUKUN, 'نَ']];
  var NAHI_SFX = IMP_SFX;


  var MADI_N = ['', 'দ্বিবচনের চিহ্ন', 'বহুবচন পুংলিঙ্গের চিহ্ন', 'স্ত্রীলিঙ্গের চিহ্ন', 'স্ত্রী দ্বিবচনের চিহ্ন', 'স্ত্রী বহুবচনের চিহ্ন',
    'তুমি (পুং)-এর চিহ্ন', 'তোমরা দুজনের চিহ্ন', 'তোমরা (পুং)-এর চিহ্ন', 'তুমি (স্ত্রী)-এর চিহ্ন', 'তোমরা দুজনের চিহ্ন', 'তোমরা (স্ত্রী)-এর চিহ্ন', 'আমি-র চিহ্ন', 'আমরা-র চিহ্ন'];
  var MUD_N = ['', 'দ্বিবচনের চিহ্ন', 'বহুবচন পুংলিঙ্গের চিহ্ন', '', 'দ্বিবচনের চিহ্ন', 'স্ত্রী বহুবচনের চিহ্ন', '', 'দ্বিবচনের চিহ্ন', 'বহুবচন পুংলিঙ্গের চিহ্ন',
    'একবচন স্ত্রীলিঙ্গের চিহ্ন', 'দ্বিবচনের চিহ্ন', 'স্ত্রী বহুবচনের চিহ্ন', '', ''];
  var MUD_PN = { 'ي': 'মুদারি\' (সে/তারা)', 'ت': 'মুদারি\' (তুমি/সে স্ত্রী)', 'أ': 'মুদারি\' (আমি)', 'ن': 'মুদারি\' (আমরা)' };
  var IMP_N = ['', 'দ্বিবচনের চিহ্ন', 'বহুবচনের চিহ্ন', 'স্ত্রীলিঙ্গের চিহ্ন', 'দ্বিবচনের চিহ্ন', 'স্ত্রী বহুবচনের চিহ্ন'];

  function paradigm(base, table, mudari) {
    return table.map(function (s, i) {
      var us;
      if (mudari) us = conj(base, s[1], s[2], s[0], MUD_PN[s[0]], MUD_N[i]);
      else us = conj(base, s[0], s[1], null, '', MADI_N[i]);
      return { p: PERSONS[i], segs: segs(us), ar: str(us) };
    });
  }

  // ---------- ক্রিয়া তৈরি ----------
  // ফেরত: { ok, reason?, babKey, babName, root, forms:{madi,mudari,fail,masdar,madiM,mudariM,mafool,amr,nahi}, kabir:{...}, auto:true }
  function generateVerb(rootInput, babInput, opts) {
    opts = opts || {};
    var r = Array.isArray(rootInput) ? rootInput : parseRoot(rootInput);
    var b = BABS[babInput] ? babInput : parseBab(babInput);
    if (!r) return { ok: false, reason: 'ধাতু তিন অক্ষরের হতে হবে' };
    if (!b) return { ok: false, reason: 'বাব চেনা যায়নি' };
    if (!isSound(r)) return { ok: false, reason: 'এই ধাতুটি সুস্থ (সহীহ) নয়: অটো-তৈরি এখনো নেই' };
    var t = BABS[b].t ? ['', ''].concat([]) : null, T;
    if (BABS[b].t) {
      var x = BABS[b].t; T = [x[0], x[1], x[2], x[3], x[4], x[5], x[6], x[7]];
    } else T = thulathiTemplates(b);
    var U = T.map(function (s, i) { return s ? fill(s, r, (BABS[b].t && i < 4 && i !== 1 ? 'বাবের অতিরিক্ত হরফ' : (BABS[b].t && i === 1 ? 'বাবের অতিরিক্ত হরফ' : ''))) : null; });
    var madi = U[0], mud = U[1], amr = U[2];
    var masdarGiven = opts.masdar ? units(canon(opts.masdar), 'plain') : null;
    var forms = {
      madi: segs(madi), mudari: segs(mud), fail: segs(U[4]), mafool: segs(U[5]), madiM: segs(U[6]), mudariM: segs(U[7]),
      amr: segs(amr), masdar: U[3] ? segs(U[3]) : (masdarGiven ? segs(masdarGiven) : null), masdarAuto: !!U[3]
    };
    // নাহি: لَا + মুদারি'র তুমি (পুং) জযম রূপ
    var nahiBase = conj(mud, SUKUN, '', 'ت');
    forms.nahi = segs(units('لَا ', 'extra').concat(nahiBase));
    var kabir = {
      madi: paradigm(madi, MADI_SFX, false),
      mudari: paradigm(mud, MUD_SFX, true),
      amr: IMP_SFX.map(function (s, i) { var us = conj(amr, s[0], s[1], null, '', IMP_N[i]); return { p: PERSONS_IMP[i], segs: segs(us), ar: str(us) }; }),
      nahi: NAHI_SFX.map(function (s, i) {
        var us = units('لَا ', 'extra').map(function (u) { u.n = 'নিষেধের লা'; return u; }).concat(conj(mud, s[0], s[1], 'ت', 'মুদারি\' (তুমি)', IMP_N[i]));
        return { p: PERSONS_IMP[i], segs: segs(us), ar: str(us) };
      }),
      madiM: paradigm(U[6], MADI_SFX, false),
      mudariM: paradigm(U[7], MUD_SFX, true)
    };
    return { ok: true, auto: true, babKey: b, babName: BABS[b].name, root: r, forms: forms, kabir: kabir };
  }

  function formStr(segList) { return segList ? segList.map(function (s) { return s.t; }).join('') : ''; }


  // গল্পের উপাদান: একটি রূপকে ভেঙে (উপসর্গ/ধাতু/প্রত্যয়) দেখানোর জন্য
  // ফেরত: { segs:[{t,k,n}], root:[...], core:[{l, ar, key}] }
  function storyData(gen, key, idx) {
    var list = KABIR_KEYS.indexOf(key) >= 0 ? gen.kabir[key][idx || 0].segs : gen.forms[key];
    var core = [
      { key: 'madi', l: 'মাদী' }, { key: 'mudari', l: 'মুদারি\'' }, { key: 'fail', l: 'ফাইলুন' }, { key: 'masdar', l: 'মাসদার' }
    ].map(function (c) { return { key: c.key, l: c.l, ar: gen.forms[c.key] ? formStr(gen.forms[c.key]) : '' }; }).filter(function (c) { return c.ar; });
    return { segs: list, root: gen.root, core: core };
  }

  // সরফ সগিরের ৯ রূপ, নির্দিষ্ট ক্রমে
  var SAGIR = [
    { key: 'madi', ar: 'الْمَاضِي الْمَعْرُوفُ', bn: 'মাদী মারুফ' },
    { key: 'mudari', ar: 'الْمُضَارِعُ الْمَعْرُوفُ', bn: 'মুদারি\' মারুফ' },
    { key: 'fail', ar: 'اِسْمُ الْفَاعِلِ', bn: 'ইসমুল ফা\'ইল' },
    { key: 'masdar', ar: 'الْمَصْدَرُ', bn: 'মাসদার' },
    { key: 'madiM', ar: 'الْمَاضِي الْمَجْهُولُ', bn: 'মাদী মাজহুল' },
    { key: 'mudariM', ar: 'الْمُضَارِعُ الْمَجْهُولُ', bn: 'মুদারি\' মাজহুল' },
    { key: 'mafool', ar: 'اِسْمُ الْمَفْعُولِ', bn: 'ইসমুল মাফ\'উল' },
    { key: 'amr', ar: 'الْأَمْرُ', bn: 'আমর' },
    { key: 'nahi', ar: 'النَّهْيُ', bn: 'নাহি' }
  ];
  var KABIR = [
    { key: 'madi', ar: 'الْمَاضِي الْمَعْرُوفُ', bn: 'মাদী মারুফ' }, { key: 'mudari', ar: 'الْمُضَارِعُ الْمَعْرُوفُ', bn: 'মুদারি\' মারুফ' },
    { key: 'amr', ar: 'الْأَمْرُ', bn: 'আমর' }, { key: 'nahi', ar: 'النَّهْيُ', bn: 'নাহি' },
    { key: 'madiM', ar: 'الْمَاضِي الْمَجْهُولُ', bn: 'মাদী মাজহুল' }, { key: 'mudariM', ar: 'الْمُضَارِعُ الْمَجْهُولُ', bn: 'মুদারি\' মাজহুল' }
  ];

  // ---------- ইসম ----------
  var FA = 'َ', DA = 'ُ', KA = 'ِ', TF = 'ً', TD = 'ٌ', TK = 'ٍ';
  function splitEnd(s) { // শব্দ → {base, end}: end = শেষের তানউইন/হরকত
    s = canon(s);
    var last = s.charAt(s.length - 1);
    if ('ًٌٍَُِ'.indexOf(last) >= 0) return { base: s.slice(0, -1), end: last };
    return { base: s, end: '' };
  }
  function noAlifEnd(b) { return /[ةء]$/.test(b); }
  // একবচনের তিন অবস্থা। শেষে ু (তানউইন ছাড়া) থাকলে গাইরে মুনসারিফ ধরা হয়
  function stateForms(word) {
    var sp = splitEnd(word), b = sp.base;
    if (sp.end === DA) return { rafa: b + DA, nasb: b + FA, jarr: b + FA, diptote: true };
    return { rafa: b + TD, nasb: b + TF + (noAlifEnd(b) ? '' : 'ا'), jarr: b + TK, diptote: false };
  }
  function nounDual(sing) {
    var b = splitEnd(sing).base;
    if (/ة$/.test(b)) { var s = b.slice(0, -1); return { rafa: s + 'ت' + FA + 'ان' + KA, nasbJarr: s + 'ت' + FA + 'يْن' + KA }; }
    return { rafa: b + FA + 'ان' + KA, nasbJarr: b + FA + 'يْن' + KA };
  }
  function soundMascPlural(sing) { var b = splitEnd(sing).base; return { rafa: b + DA + 'ون' + FA, nasbJarr: b + KA + 'ين' + FA }; }
  function soundFemPlural(sing) { var b = splitEnd(sing).base; if (/ة$/.test(b)) b = b.slice(0, -1); return { rafa: b + FA + 'ات' + TD, nasbJarr: b + FA + 'ات' + TK }; }
  function otherGender(sing) {
    var b = splitEnd(sing).base;
    if (/ة$/.test(b)) { var m = b.slice(0, -1); if ('ًٌٍَُِ'.indexOf(m.charAt(m.length - 1)) >= 0) m = m.slice(0, -1); return { gender: 'পুংলিঙ্গ', ar: m + TD }; }
    return { gender: 'স্ত্রীলিঙ্গ', ar: b + FA + 'ة' + TD };
  }

  /* ইসমের পূর্ণ ছক: ডিকশনারির দেওয়া রূপ আগে, না থাকলে নিয়মিত রূপ (auto চিহ্নসহ) */
  function nounTable(w) {
    var sing = w.sing || w.ar, fem = /স্ত্রী/.test(w.gender || '') || /ة$/.test(splitEnd(sing).base);
    var out = { sing: stateForms(sing), gender: w.gender || (fem ? 'স্ত্রীলিঙ্গ' : 'পুংলিঙ্গ'), auto: {} };
    if (w.dual) {
      var d = canon(w.dual);
      out.dual = /َانِ$/.test(d) ? { rafa: d, nasbJarr: d.replace(/َانِ$/, 'َيْنِ') } : { rafa: d, nasbJarr: d };
    } else { out.dual = nounDual(sing); out.auto.dual = true; }
    if (w.plural) {
      var pl = canon(w.plural), pb = splitEnd(pl).base;
      if (/ُونَ$/.test(pl)) out.plural = { rafa: pl, nasbJarr: pl.replace(/ُونَ$/, 'ِينَ'), kind: 'সালিম পুংলিঙ্গ' };
      else if (/ات[ٌٍ]$/.test(pl)) out.plural = { rafa: pb + TD, nasbJarr: pb + TK, kind: 'সালিম স্ত্রীলিঙ্গ' };
      else { var ps = stateForms(pl); out.plural = { forms: ps, kind: 'জম\' তাকসির (ভাঙা বহুবচন)' + (ps.diptote ? ', গাইরে মুনসারিফ' : '') }; }
    } else {
      out.plural = Object.assign(fem ? soundFemPlural(sing) : soundMascPlural(sing), { kind: fem ? 'সালিম স্ত্রীলিঙ্গ' : 'সালিম পুংলিঙ্গ' });
      out.auto.plural = true;
    }
    var og = otherGender(sing);
    out.other = { gender: og.gender, sing: stateForms(og.ar), dual: nounDual(og.ar),
      plural: /ة/.test(og.ar) ? soundFemPlural(og.ar) : soundMascPlural(og.ar), auto: true };
    return out;
  }

  // ---------- বিশ্লেষণ ----------
  var LABELS = {
    madi: 'মাদী মারুফ', mudari: 'মুদারি\' মারুফ', amr: 'আমর', nahi: 'নাহি', madiM: 'মাদী মাজহুল', mudariM: 'মুদারি\' মাজহুল',
    fail: 'ইসমুল ফা\'ইল', mafool: 'ইসমুল মাফ\'উল', masdar: 'মাসদার'
  };
  var KABIR_KEYS = ['madi', 'mudari', 'amr', 'nahi', 'madiM', 'mudariM'];

  // এক ক্রিয়ার সব রূপ (খোঁজার সূচকের জন্য): [{ar, key, idx, kind}]
  function allForms(gen) {
    var out = [];
    KABIR_KEYS.forEach(function (k) { gen.kabir[k].forEach(function (f, i) { out.push({ ar: f.ar, key: k, idx: i }); }); });
    ['fail', 'mafool', 'masdar'].forEach(function (k) { if (gen.forms[k]) out.push({ ar: formStr(gen.forms[k]), key: k, idx: 0 }); });
    return out;
  }

  var BAB_KEYS = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'];

  function hasHarakat(s) { return new RegExp(MARKS).test(s || ''); }

  /*
   * analyze(input, words): ডিকশনারির ক্রিয়া (ধাতু+বাব আছে এমন) ও অটো-খোঁজা মিলিয়ে সম্ভাবনার তালিকা।
   * ফল: [{wordId?, root, babKey, key, idx, label, ar, source:'dict'|'auto', exact:boolean}]
   * হরকতসহ ইনপুটে হরকত মিলিয়ে দেখা হয়; হরকত ছাড়া হলে সব মিলে যাওয়া সম্ভাবনা দেখায়।
   */
  function analyze(input, words, opts) {
    opts = opts || {};
    var withH = hasHarakat(input), q = withH ? soft(input) : strip(input), res = [], seen = {};
    function norm(s) { return withH ? soft(s) : strip(s); }
    function push(r) { var k = r.root.join('') + r.babKey + r.key + r.idx; if (!seen[k]) { seen[k] = 1; res.push(r); } }
    // ১) ডিকশনারির ক্রিয়া
    var dictRoots = {};
    (words || []).forEach(function (w) {
      if (w.type !== 'fil') return;
      var r = parseRoot(w.root), b = parseBab(w.bab);
      if (!r || !b) return;
      dictRoots[r.join('')] = 1;
      var g = generateVerb(r, b, { masdar: w.masdar });
      if (!g.ok) return;
      allForms(g).forEach(function (f) {
        if (norm(f.ar) === q) push({ wordId: w.id, root: r, babKey: b, key: f.key, idx: f.idx, label: LABELS[f.key], ar: f.ar, source: 'dict', exact: true });
      });
      // ডিকশনারিতে হাতে দেওয়া রূপ (মাদী, মুদারি' ইত্যাদি)
      ['madi', 'mudari', 'fail', 'masdar', 'amr', 'nahi'].forEach(function (k) {
        if (w[k] && norm(w[k]) === q) push({ wordId: w.id, root: r, babKey: b, key: k, idx: 0, label: LABELS[k], ar: w[k], source: 'dict', exact: true });
      });
    });
    if (res.length && !opts.alwaysAuto) return rank(res);
    // ২) অটো: ইনপুটের অক্ষর থেকে সম্ভাব্য ধাতু বসিয়ে, তৈরি রূপের সঙ্গে মিলিয়ে দেখা (মিলে গেলেই কেবল গ্রহণ)
    var letters = strip(input).replace(/[^ء-ي]/g, '').split('');
    var cand = {};
    for (var i = 0; i < letters.length; i++) for (var j = i + 1; j < letters.length; j++) for (var k2 = j + 1; k2 < letters.length; k2++) {
      var r2 = [letters[i], letters[j], letters[k2]];
      if (isSound(r2)) cand[r2.join('')] = r2;
    }
    Object.keys(cand).forEach(function (key) {
      var r3 = cand[key];
      BAB_KEYS.forEach(function (b2) {
        var g2 = generateVerb(r3, b2);
        if (!g2.ok) return;
        allForms(g2).forEach(function (f2) {
          if (norm(f2.ar) === q) push({ root: r3, babKey: b2, key: f2.key, idx: f2.idx, label: LABELS[f2.key], ar: f2.ar, source: 'auto', exact: withH, knownRoot: !!dictRoots[key] });
        });
      });
    });
    return rank(res);
  }

  // ইসমের সব রূপ (খোঁজার জন্য): [{ar, label}]
  function nounForms(w) {
    var t = nounTable(w), out = [];
    function add(ar, label) { if (ar) out.push({ ar: ar, label: label }); }
    add(t.sing.rafa, 'একবচন (রফা\')'); add(t.sing.nasb, 'একবচন (নসব)'); add(t.sing.jarr, 'একবচন (জর)');
    add(t.dual.rafa, 'দ্বিবচন (রফা\')'); add(t.dual.nasbJarr, 'দ্বিবচন (নসব/জর)');
    if (t.plural.forms) { add(t.plural.forms.rafa, 'বহুবচন (রফা\')'); add(t.plural.forms.nasb, 'বহুবচন (নসব)'); add(t.plural.forms.jarr, 'বহুবচন (জর)'); }
    else { add(t.plural.rafa, 'বহুবচন (রফা\')'); add(t.plural.nasbJarr, 'বহুবচন (নসব/জর)'); }
    return out;
  }
  var NOUN_PREFIX = ['', 'ال', 'وال', 'فال', 'بال', 'كال', 'لل', 'و', 'ف', 'ب', 'ل', 'ك'];
  function nounCandidates(q) {
    var out = {};
    NOUN_PREFIX.forEach(function (p) {
      if (!p) { out[q] = 1; return; }
      if (q.indexOf(p) === 0 && q.length > p.length + (p.length === 1 ? 2 : 1)) { out[q.slice(p.length)] = 1; if (p === 'لل') out['ال' + q.slice(2)] = 1; }
    });
    return Object.keys(out);
  }
  // ইসমের রূপ ডিকশনারি থেকে খোঁজা। ফল: [{wordId, label, ar}]
  function analyzeNoun(input, words) {
    var cands = nounCandidates(strip(input)), res = [], seen = {};
    (words || []).forEach(function (w) {
      if (w.type !== 'ism') return;
      nounForms(w).forEach(function (f) {
        if (cands.indexOf(strip(f.ar)) >= 0 && !seen[w.id + f.label]) { seen[w.id + f.label] = 1; res.push({ wordId: w.id, label: f.label, ar: f.ar, source: 'dict' }); }
      });
    });
    return res;
  }


  // ---------- ধাতু অনুমান ----------
  // ফল: { root:'ك ت ب', sure:true/false, why:'কারণ' } বা null। sure=false মানে মানুষের দেখা দরকার।
  var LONGV = /^[اويى]$/;
  function hb(c) { return c.replace(/[أإآٱ]/g, 'أ').replace(/[ؤئء]/g, 'أ').replace(/ى/g, 'ي'); }
  function fmtRoot(ls) { return ls.map(function (c) { return c === 'ه' ? 'هـ' : c; }).join(' '); }
  function verbLetters(s, expand) {   // শব্দ → মূল-অক্ষরের তালিকা; expand হলে শাদ্দা = দুই অক্ষর
    var out = [];
    units(canon(s)).forEach(function (u) {
      if (u.c === ' ') return;
      out.push(u.c);
      if (expand && u.m.indexOf(SHADDA) >= 0) out.push(u.c);
    });
    return out;
  }
  function isA(c) { return /[اأإآٱ]/.test(c || ''); }
  var MAZID_DROP = {   // বাব → বাদ যাবে এমন অবস্থান/অক্ষর
    m1: function (l) { return isA(l[0]) ? l.slice(1) : l; },
    m2: function (l) { return l; },
    m3: function (l) { return l[1] === 'ا' ? l.slice(0, 1).concat(l.slice(2)) : l; },
    m4: function (l) { return l[0] === 'ت' ? l.slice(1) : l; },
    m5: function (l) { return l[0] === 'ت' && l[2] === 'ا' ? [l[1]].concat(l.slice(3)) : l; },
    m6: function (l) { return isA(l[0]) && l[1] === 'ن' ? l.slice(2) : l; },
    m7: function (l) { return isA(l[0]) && l[2] === 'ت' ? [l[1]].concat(l.slice(3)) : l; },
    m8: function (l) { return isA(l[0]) && l[1] === 'س' && l[2] === 'ت' ? l.slice(3) : l; }
  };
  function mudariCore(mud) {   // মুদারি' থেকে প্রথম হরফ বাদ দিয়ে অক্ষর
    var l = verbLetters(mud, false);
    return l.slice(1);
  }
  function guessVerbRoot(w) {
    var madi = w.madi || w.ar || '', bab = parseBab(w.bab || '');
    if (!madi) return null;
    var thul = bab && /^n/.test(bab), mz = bab && /^m/.test(bab);
    var L;
    if (mz) { L = MAZID_DROP[bab](verbLetters(madi, bab !== 'm2' && bab !== 'm4')); }
    else L = verbLetters(madi, true);
    var why = bab ? '' : 'বাব দেওয়া নেই, তাই কেবল অক্ষর গুনে';
    var sure = !!bab;
    if (L.length !== 3) {
      if (!bab) { // বাব ছাড়া: ৪+ অক্ষর হলে অনুমান করা যায় না
        return null;
      }
      return { root: '', sure: false, why: 'বাব অনুযায়ী ৩ অক্ষর মেলেনি (' + L.join('') + ')' };
    }
    // দুর্বল অক্ষর
    var mud = mudariCore(w.mudari || '');
    if (thul && mud.length >= 3) {
      if (L[1] === 'ا') { var mid = mud[mud.length - 2]; if (mid === 'و' || mid === 'ي') { L[1] = mid; why = 'মুদারি\' থেকে মধ্য হরফ'; } else { L[1] = 'و'; sure = false; why = 'মধ্য হরফ ا: و ধরা হয়েছে'; } }
      if (L[2] === 'ا' || L[2] === 'ي') { var lst = mud[mud.length - 1]; if (lst === 'و' || lst === 'ي') { L[2] = lst; why = why || 'মুদারি\' থেকে শেষ হরফ'; } else if (L[2] === 'ا') { L[2] = 'ي'; sure = false; why = 'শেষ হরফ ا: ي ধরা হয়েছে'; } }
    } else {
      if (L[1] === 'ا') { L[1] = 'و'; sure = false; why = 'মধ্য হরফ ا: و ধরা হয়েছে, দেখে নিন'; }
      if (L[2] === 'ا') { L[2] = 'ي'; sure = false; why = 'শেষ হরফ ا: ي ধরা হয়েছে, দেখে নিন'; }
    }
    var root = L.map(hb);
    // সুস্থ ধাতু হলে বাব দিয়ে ক্রিয়া বানিয়ে মিলিয়ে দেখি
    if (bab && isSound(root)) {
      var g = generateVerb(root, bab, {});
      if (g.ok) {
        var a = strip(formStr(g.forms.madi)).replace(/[ءؤئ]/g, 'ا'), b = strip(madi).replace(/[ءؤئ]/g, 'ا');
        if (a === b) why = 'বাব দিয়ে ক্রিয়া বানিয়ে মিলেছে';
        else { sure = false; why = 'বানানো ক্রিয়া (' + formStr(g.forms.madi) + ') মেলেনি'; }
      }
    } else if (!why) why = 'দ্বিত্ব/দুর্বল ধাতু: ছাঁচ দেখে';
    return { root: fmtRoot(root), sure: sure, why: why };
  }
  function guessIsmRoot(w, words) {
    var word = w.sing || w.ar || '';
    if (!word) return null;
    // আগে: এই শব্দ কোনো ক্রিয়ার মাসদার/ফা'ইল কি না
    var key = strip(word);
    var hit = (words || []).filter(function (x) { return x.type === 'fil' && x.root && [x.masdar, x.fail, x.ar].some(function (y) { return y && strip(y) === key; }); })[0];
    if (hit) return { root: hit.root, sure: true, why: 'ক্রিয়া ' + (hit.madi || hit.ar) + '-এর সাথে মিলেছে' };
    var us = units(canon(word)).filter(function (u) { return u.c !== ' '; });
    if (us.length > 4 && us[0].c === 'ا' && us[1] && us[1].c === 'ل') us = us.slice(2);
    var cl = us.map(function (u) { return { b: u.c.replace(/[أإآٱ]/, 'ا'), m: u.m }; });
    var n0 = cl.length;
    if (n0 > 3 && cl[0].b === 'م' && /[َُِ]/.test(cl[0].m)) cl = cl.slice(1);
    var VOW = { 'ا': 'َ', 'و': 'ُ', 'ي': 'ِ' };
    cl = cl.filter(function (x, k) {
      if (x.b === 'ة') return false;
      if (k > 0 && LONGV.test(x.b)) {
        var mm = x.m.replace(/[ًٌٍ]/g, '');
        if (!/[َُِّْ]/.test(mm)) return false;
        if (mm === 'ْ' && cl[k - 1].m.slice(-1) === VOW[x.b]) return false;
      }
      return true;
    });
    var ex = []; cl.forEach(function (x) { ex.push(x); if (x.m.indexOf(SHADDA) >= 0 && cl.length === 2) ex.push(x); });
    if (ex.length === 3) return { root: fmtRoot(ex.map(function (x) { return hb(x.b); })), sure: false, why: 'শব্দের গড়ন দেখে অনুমান' };
    return { root: '', sure: false, why: 'গড়ন থেকে বোঝা গেল না' };
  }
  // w: স্বাভাবিক করা শব্দ; words: পুরো ডিকশনারি (ঐচ্ছিক)
  function guessRoot(w, words) {
    if (w.type === 'fil') return guessVerbRoot(w);
    if (w.type === 'ism') return guessIsmRoot(w, words);
    return null;
  }

  function rank(res) {
    return res.sort(function (a, b) {
      return (a.source === 'dict' ? 0 : 1) - (b.source === 'dict' ? 0 : 1) || (b.knownRoot ? 1 : 0) - (a.knownRoot ? 1 : 0) ||
        (a.babKey < b.babKey ? -1 : 1);
    });
  }

  return {
    BABS: BABS, SAGIR: SAGIR, KABIR: KABIR, PERSONS: PERSONS, LABELS: LABELS,
    units: units, str: str, segs: segs, canon: canon, soft: soft, strip: strip,
    parseBab: parseBab, parseRoot: parseRoot, isSound: isSound,
    generateVerb: generateVerb, guessRoot: guessRoot, formStr: formStr, storyData: storyData, nounTable: nounTable, nounForms: nounForms, analyzeNoun: analyzeNoun, stateForms: stateForms, analyze: analyze
  };
});
