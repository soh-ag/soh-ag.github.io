/*
 * arkb.js: আরবি অন-স্ক্রিন কিবোর্ড (হরফ + হরকত)। যাদের ফোনে আরবি কিবোর্ড চালু নেই তাদের জন্য।
 * ব্যবহার: ArKb.mount(containerEl, inputEl)
 *  - ডেস্কটপে কিবোর্ড ইনপুটের নিচে ভাসে না, পাতার মধ্যেই খোলে।
 *  - ফোনে নিচে লেগে থাকে (নেভিগেশনের ওপরে) এবং খোলা থাকলে ফোনের নিজস্ব কিবোর্ড আসে না।
 *    "বন্ধ করুন" চাপলে ফোনের নিজস্ব কিবোর্ডে ফেরা যায়।
 * নিজের স্টাইল নিজেই যোগ করে।
 */
(function (root) {
  var ROWS = [
    'ض ص ث ق ف غ ع ه خ ح ج د'.split(' '),
    'ش س ي ب ل ا ت ن م ك ط'.split(' '),
    'ئ ء ؤ ر ى ة و ز ظ ذ'.split(' ')
  ];
  var MARKS = [['َ', 'فَتْحَة'], ['ِ', 'كَسْرَة'], ['ُ', 'ضَمَّة'], ['ْ', 'سُكُون'], ['ّ', 'شَدَّة'], ['ً', 'تَنْوِين فَتْح'], ['ٍ', 'تَنْوِين كَسْر'], ['ٌ', 'تَنْوِين ضَمّ']];
  var EXTRA = ['أ', 'إ', 'آ', 'لا'];

  var CSS = [
    '.ak{direction:rtl;background:#f1f6f5;border:1.5px solid var(--mint-b,#8AB6B0);border-radius:14px;padding:8px;user-select:none;-webkit-user-select:none;touch-action:manipulation}',
    '.ak[hidden]{display:none}',
    '.ak-r{display:flex;gap:4px;margin-bottom:4px;justify-content:center}',
    '.ak-r button{flex:1 1 0;min-width:0;height:42px;border:1px solid #cfe0dd;border-radius:8px;background:#fff;color:var(--ink,#0F2922);font-family:"AppFont","KFGQPC Uthman Taha Naskh","Amiri",serif;font-size:22px;line-height:1;padding:0;cursor:pointer}',
    '.ak-r button:active{background:var(--mint,#EEF6F5)}',
    '.ak-r.m button{background:#fff8e8;border-color:#ecd9a8;font-size:24px}',
    '.ak-r.f button{font-family:inherit;font-size:14px}',
    '.ak-r .sp{flex:4 1 0}',
    '.ak-r .bk{flex:1.6 1 0;background:#fdecec;border-color:#f0b9b9}',
    '.ak-r .cl{flex:1.6 1 0;background:var(--teal,#0F766E);border-color:var(--teal,#0F766E);color:#fff}',
    '@media (max-width:899px){.ak.fix{position:fixed;left:6px;right:6px;bottom:calc(64px + env(safe-area-inset-bottom));z-index:55;box-shadow:0 -6px 20px rgba(0,0,0,.18)}',
    ' body.ak-open{padding-bottom:calc(64px + 270px + env(safe-area-inset-bottom))!important}}',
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
    ROWS.forEach(function (rw) { var r = row(); rw.forEach(function (c) { key(r, c, c); }); });
    var rm = row('m'); MARKS.forEach(function (m) { key(rm, 'ـ' + m[0], m[0], '', m[1]); });
    var re = row(); EXTRA.forEach(function (c) { key(re, c, c); });
    key(re, '', ' ', 'sp', 'স্পেস');
    key(re, '⌫', function () { back(input); }, 'bk', 'মুছুন');
    var rf = row('f');
    key(rf, 'বন্ধ করুন', function () { toggle(false); input.focus(); }, 'cl');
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
