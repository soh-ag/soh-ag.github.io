/*
 * arkb.js: আরবি অন-স্ক্রিন কিবোর্ড (হরফ + হরকত)। যাদের ফোনে আরবি কিবোর্ড চালু নেই তাদের জন্য।
 * ব্যবহার: ArKb.mount(containerEl, inputEl)
 *  - ডেস্কটপে কিবোর্ড ইনপুটের নিচে ভাসে না, পাতার মধ্যেই খোলে।
 *  - ফোনে নিচে লেগে থাকে (নেভিগেশনের ওপরে) এবং খোলা থাকলে ফোনের নিজস্ব কিবোর্ড আসে না।
 *    "বন্ধ করুন" চাপলে ফোনের নিজস্ব কিবোর্ডে ফেরা যায়।
 * নিজের স্টাইল নিজেই যোগ করে।
 */
(function (root) {
  // উইন্ডোজ আরবি (101) লেআউট: বাম থেকে ডানে সাজানো, ض বামে। [সাধারণ, Shift]
  var ROWS = [
    [['ذ', 'ّ'], ['١', '!'], ['٢', '@'], ['٣', '#'], ['٤', '$'], ['٥', '٪'], ['٦', '^'], ['٧', '&'], ['٨', '*'], ['٩', ')'], ['٠', '('], ['-', '_'], ['=', '+']],
    [['ض', 'َ'], ['ص', 'ً'], ['ث', 'ُ'], ['ق', 'ٌ'], ['ف', 'لإ'], ['غ', 'إ'], ['ع', '‘'], ['ه', '÷'], ['خ', '×'], ['ح', '؛'], ['ج', '<'], ['د', '>']],
    [['ش', 'ِ'], ['س', 'ٍ'], ['ي', ']'], ['ب', '['], ['ل', 'لأ'], ['ا', 'أ'], ['ت', 'ـ'], ['ن', '،'], ['م', '/'], ['ك', ':'], ['ط', '"']],
    [['ئ', '~'], ['ء', 'ْ'], ['ؤ', '}'], ['ر', '{'], ['لا', 'لآ'], ['ى', 'آ'], ['ة', '’'], ['و', ','], ['ز', '.'], ['ظ', '؟']]
  ];
  var MARKS = [['َ', 'فَتْحَة'], ['ِ', 'كَسْرَة'], ['ُ', 'ضَمَّة'], ['ْ', 'সুকুন'], ['ّ', 'শাদ্দা'], ['ً', 'তানউইন ফাতহ'], ['ٍ', 'তানউইন কাসর'], ['ٌ', 'তানউইন দাম্ম']];
  var COMB = /^[\u064B-\u0652\u0640]$/;

  var CSS = [
    '.ak{direction:ltr;background:#f1f6f5;border:1.5px solid var(--mint-b,#8AB6B0);border-radius:14px;padding:8px;user-select:none;-webkit-user-select:none;touch-action:manipulation}',
    '.ak[hidden]{display:none}',
    '.ak-r{display:flex;gap:4px;margin-bottom:4px;justify-content:center}',
    '.ak-r button{flex:1 1 0;min-width:0;height:40px;border:1px solid #cfe0dd;border-radius:8px;background:#fff;color:var(--ink,#0F2922);font-family:"AppFont","KFGQPC Uthman Taha Naskh","Amiri",serif;font-size:21px;line-height:1;padding:0;cursor:pointer}',
    '.ak-r button:active{background:var(--mint,#EEF6F5)}',
    '.ak-r.m button{background:#fff8e8;border-color:#ecd9a8;font-size:24px}',
    '.ak-r.f button{font-family:inherit;font-size:14px}',
    '.ak-r .sp{flex:5 1 0}','.ak-r .sh{flex:1.5 1 0;font-family:inherit;font-size:15px}','.ak-r .sh.on{background:var(--teal,#0F766E);color:#fff}','.ak-r .go{flex:2 1 0;background:var(--teal,#0F766E);border-color:var(--teal,#0F766E);color:#fff;font-family:inherit;font-size:15px}','.ak-r .cl{font-family:inherit;font-size:14px}',
    '.ak-r .bk{flex:1.6 1 0;background:#fdecec;border-color:#f0b9b9}',
    '.ak-r .cl{flex:1.6 1 0;background:var(--teal,#0F766E);border-color:var(--teal,#0F766E);color:#fff}',
    '@media (max-width:899px){.ak.fix{position:fixed;left:6px;right:6px;bottom:calc(64px + env(safe-area-inset-bottom));z-index:55;box-shadow:0 -6px 20px rgba(0,0,0,.18)}',
    ' body.ak-open{padding-bottom:calc(64px + 300px + env(safe-area-inset-bottom))!important}}',
    '@media (min-width:900px){.ak{max-width:620px;margin:6px 0}.ak-r button{height:40px}}'
  ].join('');

  function once() { if (document.getElementById('ak-style')) return; var s = document.createElement('style'); s.id = 'ak-style'; s.textContent = CSS; document.head.appendChild(s); }

  function insert(input, txt) {
    var a = input.selectionStart, z = input.selectionEnd;
    if (a == null) { input.value += txt; } else { input.setRangeText(txt, a, z, 'end'); }
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function back(input) {
    var a = input.selectionStart, z = input.selectionEnd;
    if (a == null) { input.value = input.value.slice(0, -1); }
    else if (a !== z) { input.setRangeText('', a, z, 'end'); }
    else if (a > 0) { input.setRangeText('', a - 1, a, 'end'); }
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function mount(box, input, opt) {
    once(); opt = opt || {};
    var kb = document.createElement('div'); kb.className = 'ak fix'; kb.hidden = true; kb.setAttribute('aria-label', 'আরবি কিবোর্ড');
    function row(cls) { var r = document.createElement('div'); r.className = 'ak-r ' + (cls || ''); kb.appendChild(r); return r; }
    function key(r, label, txt, cls, aria) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; if (aria) b.setAttribute('aria-label', aria);
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // ইনপুটের ফোকাস না হারাতে
      b.addEventListener('click', function () { if (typeof txt === 'function') txt(); else { insert(input, txt); } });
      r.appendChild(b); return b;
    }
    var shift = false, shiftBtn, letterKeys = [];
    function setShift(on) { shift = on; shiftBtn.classList.toggle('on', on); letterKeys.forEach(function (k) { var t = on ? k.s : k.n; k.b.textContent = COMB.test(t) ? 'ـ' + t : t; k.b.dataset.v = t; }); }
    ROWS.forEach(function (rw, i) {
      var r = row();
      if (i === 3) { shiftBtn = key(r, 'Shift', function () { setShift(!shift); }, 'sh', 'শিফট'); }
      rw.forEach(function (c) {
        var b = key(r, c[0], function () { insert(input, b.dataset.v || c[0]); if (shift) setShift(false); });
        b.dataset.v = c[0]; letterKeys.push({ b: b, n: c[0], s: c[1] });
      });
      if (i === 3) key(r, '⌫', function () { back(input); }, 'bk', 'মুছুন');
    });
    var rm = row('m'); MARKS.forEach(function (m) { key(rm, 'ـ' + m[0], m[0], '', m[1]); });
    var re = row('f');
    key(re, 'বন্ধ', function () { toggle(false); input.focus(); }, 'cl', 'কিবোর্ড বন্ধ');
    ['أ', 'إ', 'آ'].forEach(function (c) { key(re, c, c); });
    key(re, '', ' ', 'sp', 'স্পেস');
    key(re, '🔍 খুঁজুন', function () { if (opt.onEnter) opt.onEnter(); }, 'go', 'খুঁজুন');
    box.appendChild(kb);

    var coarse = !!(root.matchMedia && root.matchMedia('(pointer:coarse)').matches);
    function sync() { document.body.classList.toggle('ak-open', !kb.hidden && root.innerWidth < 900); }
    function toggle(on) {
      kb.hidden = on === undefined ? !kb.hidden : !on;
      if (!kb.hidden) { if (coarse) input.setAttribute('inputmode', 'none'); input.focus(); }   // ফোনে নিজস্ব কিবোর্ড আসবে না
      else input.removeAttribute('inputmode');                                                  // বন্ধ করলে ফোনের কিবোর্ড আবার কাজ করে
      sync();
      if (opt.onToggle) opt.onToggle(!kb.hidden);
    }
    root.addEventListener('resize', sync);
    return { toggle: toggle, el: kb, isOpen: function () { return !kb.hidden; } };
  }
  root.ArKb = { mount: mount };
})(window);
