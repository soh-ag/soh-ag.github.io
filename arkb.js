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
    [['ض', 'َ'], ['ص', 'ً'], ['ث', 'ُ'], ['ق', 'ٌ'], ['ف', 'لإ'], ['غ', 'إ'], ['ع', '‘'], ['ه', '÷'], ['خ', '×'], ['ح', '؛'], ['ج', '<'], ['د', '>']],
    [['ش', 'ِ'], ['س', 'ٍ'], ['ي', ']'], ['ب', '['], ['ل', 'لأ'], ['ا', 'أ'], ['ت', 'ـ'], ['ن', '،'], ['م', '/'], ['ك', ':'], ['ط', '"']],
    [['ئ', '~'], ['ء', 'ْ'], ['ؤ', '}'], ['ر', '{'], ['لا', 'لآ'], ['ى', 'آ'], ['ة', '’'], ['و', ','], ['ز', '.'], ['ظ', '؟'], ['ذ', 'ّ']]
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
    
    '.ak-r .sp{flex:5 1 0}','.ak-r .sh{flex:1.5 1 0;display:flex;align-items:center;justify-content:center}.ak-r button svg{pointer-events:none}.ak-r.d button{font-family:inherit}.ak-r[hidden]{display:none}','.ak-r .sh.on{background:var(--teal,#0F766E);color:#fff}','.ak-r .go{flex:2 1 0;display:flex;align-items:center;justify-content:center;background:var(--teal,#0F766E);border-color:var(--teal,#0F766E);color:#fff}',
    '.ak-r .bk{flex:1.6 1 0;display:flex;align-items:center;justify-content:center;background:#fdecec;border-color:#f0b9b9;color:#9b1c1c}',
    '.ak-r .cl{flex:1.6 1 0;display:flex;align-items:center;justify-content:center;background:#fff;border-color:var(--teal,#0F766E);color:var(--teal,#0F766E)}',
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
    var ICON = {
      shift: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l-7 8h4v7h6v-7h4z"/></svg>',
      back: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h11v14H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>',
      down: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="11" rx="2"/><path d="M7 8h.01M11 8h.01M15 8h.01M8 12h8M9 19l3 2 3-2"/></svg>',
      find: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>'
    };
    function key(r, label, txt, cls, aria, icon) {
      var b = document.createElement('button'); b.type = 'button';
      if (icon) b.innerHTML = ICON[icon]; else b.textContent = label;
      if (cls) b.className = cls; if (aria) { b.setAttribute('aria-label', aria); b.title = aria; }
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // ইনপুটের ফোকাস না হারাতে
      b.addEventListener('click', function () { if (typeof txt === 'function') txt(); else { insert(input, txt); } });
      r.appendChild(b); return b;
    }
    var shift = false, shiftBtn, letterKeys = [], rm, rd;
    function setShift(on) {
      shift = on; shiftBtn.classList.toggle('on', on);
      rm.hidden = on; rd.hidden = !on;                       // শিফটে হরকতের সারির জায়গায় আরবি সংখ্যা
      letterKeys.forEach(function (k) { var t = on && k.s && !COMB.test(k.s) ? k.s : k.n; k.b.textContent = t; k.b.dataset.v = t; });
    }
    rm = row('m'); MARKS.forEach(function (m) { key(rm, 'ـ' + m[0], m[0], '', m[1]); });
    rd = row('m d'); rd.hidden = true; '١٢٣٤٥٦٧٨٩٠'.split('').forEach(function (d) { key(rd, d, function () { insert(input, d); setShift(false); }); });
    ROWS.forEach(function (rw, i) {
      var r = row();
      if (i === 2) { shiftBtn = key(r, '', function () { setShift(!shift); }, 'sh', 'শিফট (আরবি সংখ্যা)', 'shift'); }
      rw.forEach(function (c) {
        var b = key(r, c[0], function () { insert(input, b.dataset.v || c[0]); if (shift) setShift(false); });
        b.dataset.v = c[0]; letterKeys.push({ b: b, n: c[0], s: c[1] });
      });
      if (i === 2) key(r, '', function () { back(input); }, 'bk', 'মুছুন', 'back');
    });
    var re = row('f');
    key(re, '', function () { toggle(false); input.focus(); }, 'cl', 'কিবোর্ড বন্ধ', 'down');
    ['أ', 'إ', 'آ'].forEach(function (c) { key(re, c, c); });
    key(re, '', ' ', 'sp', 'স্পেস');
    key(re, '', function () { if (opt.onEnter) opt.onEnter(); }, 'go', 'খুঁজুন', 'find');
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
    // কিবোর্ডের বাইরে (ইনপুট ও ignore-তালিকার বাইরে) চাপলে বন্ধ। স্ক্রল করলে 'click' হয় না, তাই নিরাপদ।
    if (opt.outsideClose !== false) document.addEventListener('click', function (e) {
      if (kb.hidden) return;
      var t = e.target;
      if (kb.contains(t) || t === input || (opt.ignore || []).some(function (x) { return x && x.contains(t); })) return;
      toggle(false);
    });
    return { toggle: toggle, el: kb, isOpen: function () { return !kb.hidden; } };
  }
  root.ArKb = { mount: mount };
})(window);
