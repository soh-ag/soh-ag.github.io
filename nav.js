/*
 * nav.js (নতুন): সব পাতার নেভিগেশন।
 * মোবাইলে নিচে ৪টি ট্যাব, ডেস্কটপে (৯০০px+) উপরে মেনু। নিজের স্টাইল নিজেই যোগ করে,
 * তাই পুরোনো পাতার HTML বদলাতে হবে না: শুধু এই ফাইলটি আগেরটির জায়গায় বসান।
 * Roboto ফন্টও এখান থেকে লোড হয়। সাইন-ইন অবস্থা দেখাতে store.js লোড করে (না পেলে "সাইন-ইন" লেখা থাকে)।
 */
(function () {
  var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  var TABS = [
    { id: 'home', label: 'হোম', href: 'index.html',
      files: ['index.html'],
      icon: 'M3 11.5L12 4l9 7.5M5.5 10v9.5h13V10' },
    { id: 'dlg', label: 'সংলাপ', href: 'dialogues.html',
      files: ['dialogues.html', 'viewer.html'],
      icon: 'M4 5.5h16v10.5H9.5L4 20.5z' },
    { id: 'words', label: 'শব্দ', href: 'words.html',
      files: ['words.html', 'ism.html', 'fil.html', 'flashcards.html', 'quizzes.html', 'irab_quiz.html',
              'irab-quiz.html', 'kataba_quiz.html', 'sarf_quiz_2.html'],
      icon: 'M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM8.5 16.5H18' },
    { id: 'me', label: 'আমি', href: 'me.html',
      files: ['me.html', 'dashboard.html', 'login.html'],
      icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5' }
  ];

  var CSS = [
    '.sx-top{display:none}',
    '.sx-tabs{position:fixed;left:0;right:0;bottom:0;z-index:60;display:flex;background:rgba(255,255,255,.97);',
    '  -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-top:1.5px solid var(--mint-b,#8AB6B0);',
    '  padding-bottom:env(safe-area-inset-bottom)}',
    '.sx-tabs a{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;',
    '  min-height:58px;padding:6px 0 5px;text-decoration:none;color:var(--slate,#475569);font-size:12.5px;position:relative}',
    '.sx-tabs svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.sx-tabs a.on{color:var(--teal,#0F766E);font-weight:700}',
    '.sx-tabs a.on::before{content:"";position:absolute;top:0;width:30px;height:3px;border-radius:0 0 3px 3px;background:var(--teal,#0F766E)}',
    'body.sx-has-nav{padding-bottom:calc(64px + env(safe-area-inset-bottom))}',
    '@media (min-width:900px){',
    '  .sx-tabs{display:none}',
    '  body.sx-has-nav{padding-bottom:0}',
    '  .sx-top{display:block;position:sticky;top:0;z-index:60;background:rgba(246,249,248,.94);',
    '    -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-bottom:1.5px solid var(--mint-b,#8AB6B0)}',
    '  .sx-top-in{max-width:1040px;margin:0 auto;padding:8px 16px;display:flex;align-items:center;gap:20px}',
    '  .sx-brand{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:var(--ink,#0F2922);font-weight:700;font-size:16px}',
    '  .sx-brand i{font-style:normal;background:var(--teal,#0F766E);color:#fff;border-radius:8px;padding:0 8px;font-size:15px}',
    '  .sx-links{display:flex;gap:4px;flex:1}',
    '  .sx-links a{display:inline-flex;align-items:center;gap:6px;text-decoration:none;color:var(--ink,#0F2922);font-size:14.5px;',
    '    padding:7px 14px;border-radius:10px;border:1px solid transparent}',
    '  .sx-links svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '  .sx-links a:hover{background:var(--mint,#EEF6F5);border-color:var(--mint-b,#8AB6B0)}',
    '  .sx-links a.on{background:var(--teal,#0F766E);color:#fff;font-weight:700}',
    '}',
    '.sx-acct{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:var(--ink,#0F2922);font-size:14px;',
    '  border:1.5px solid var(--mint-b,#8AB6B0);border-radius:999px;padding:3px 12px 3px 4px;background:#fff}',
    '.sx-acct b{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;',
    '  background:var(--mint,#EEF6F5);color:var(--teal,#0F766E);font-size:13px}',
    '@media print{.sx-tabs,.sx-top{display:none!important}body.sx-has-nav{padding-bottom:0}}'
  ].join('\n');

  function svg(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function isOn(tab) { return tab.files.indexOf(file) >= 0; }

  function build() {
    if (document.querySelector('.sx-tabs')) return;

    var st = document.createElement('style');
    st.id = 'sx-nav-style'; st.textContent = CSS;
    document.head.appendChild(st);

    if (!document.querySelector('link[data-sx-roboto]')) {
      var lk = document.createElement('link');
      lk.rel = 'stylesheet'; lk.setAttribute('data-sx-roboto', '1');
      lk.href = 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap';
      document.head.appendChild(lk);
    }

    var links = TABS.map(function (t) {
      return '<a href="' + t.href + '" class="' + (isOn(t) ? 'on' : '') + '"' + (isOn(t) ? ' aria-current="page"' : '') + '>' + svg(t.icon) + t.label + '</a>';
    }).join('');

    var top = '<header class="sx-top"><div class="sx-top-in">' +
      '<a class="sx-brand" href="index.html"><i class="ar">ع</i> আরবি অনুশীলন</a>' +
      '<nav class="sx-links" aria-label="প্রধান নেভিগেশন">' + links + '</nav>' +
      '<a class="sx-acct" id="sxAcct" href="me.html"><b>?</b><span>সাইন-ইন</span></a>' +
      '</div></header>';
    var tabs = '<nav class="sx-tabs" aria-label="প্রধান নেভিগেশন">' + links + '</nav>';

    document.body.insertAdjacentHTML('afterbegin', top);
    document.body.insertAdjacentHTML('beforeend', tabs);
    document.body.classList.add('sx-has-nav');
  }

  function updateAcct() {
    var el = document.getElementById('sxAcct');
    if (!el) return;
    var u = window.Store && window.Store.user;
    var b = el.querySelector('b'), s = el.querySelector('span');
    if (u) {
      var nm = (u.name || u.email || '').trim();
      b.textContent = nm ? nm.charAt(0).toUpperCase() : '✓';
      s.textContent = nm.split(' ')[0] || 'আমি';
    } else { b.textContent = '?'; s.textContent = 'সাইন-ইন'; }
  }

  function boot() {
    build();
    try {
      import('./store.js').then(function () {
        window.addEventListener('store-auth', updateAcct);
        window.addEventListener('store-ready', updateAcct);
        if (window.Store && window.Store.ready) window.Store.ready.then(updateAcct);
      }).catch(function () { /* store.js না থাকলে নেভিগেশন তবু চলবে */ });
    } catch (e) { /* পুরোনো ব্রাউজারে ডায়নামিক import নেই */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
