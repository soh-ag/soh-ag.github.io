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
    { id: 'dlg', label: 'পড়াশোনা', href: 'dialogues.html',
      files: ['dialogues.html', 'viewer.html', 'study.html', 'flashcards.html', 'quizzes.html', 'irab_quiz.html',
              'irab-quiz.html', 'kataba_quiz.html', 'sarf_quiz_2.html'],
      icon: 'M3 9l9-4.5L21 9l-9 4.5zM7 11.2v4.3c0 1.2 2.3 2.5 5 2.5s5-1.3 5-2.5v-4.3' },
    { id: 'words', label: 'শব্দ', href: 'words.html',
      files: ['words.html', 'dict.html', 'ism.html', 'fil.html'],
      icon: 'M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM8.5 16.5H18' },
    { id: 'me', label: 'সাইন-ইন', href: 'me.html',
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
    '  .sx-links{display:flex;gap:4px;margin-left:auto}',
    '  .sx-links a{display:inline-flex;align-items:center;gap:6px;text-decoration:none;color:var(--ink,#0F2922);font-size:14.5px;',
    '    padding:7px 14px;border-radius:10px;border:1px solid transparent}',
    '  .sx-links svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '  .sx-links a:hover{background:var(--mint,#EEF6F5);border-color:var(--mint-b,#8AB6B0)}',
    '  .sx-links a.on{background:var(--teal,#0F766E);color:#fff;font-weight:700}',
    '}',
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
      var lab = t.id === 'me' ? '<span class="sx-me">' + meLabel() + '</span>' : t.label;
      return '<a href="' + t.href + '" class="' + (isOn(t) ? 'on' : '') + '"' + (isOn(t) ? ' aria-current="page"' : '') + '>' + svg(t.icon) + lab + '</a>';
    }).join('');

    var top = '<header class="sx-top"><div class="sx-top-in">' +
      '<a class="sx-brand" href="index.html"><i class="ar">ع</i> আরবি অনুশীলন</a>' +
      '<nav class="sx-links" aria-label="প্রধান নেভিগেশন">' + links + '</nav>' +
      '</div></header>';
    var tabs = '<nav class="sx-tabs" aria-label="প্রধান নেভিগেশন">' + links + '</nav>';

    document.body.insertAdjacentHTML('afterbegin', top);
    document.body.insertAdjacentHTML('beforeend', tabs);
    document.body.classList.add('sx-has-nav');
  }

  // সাইন-ইন থাকলে "আমি", না থাকলে "সাইন-ইন"। শেষ অবস্থা মনে রাখা হয়, যাতে পাতা খোলার সময় লেখা বদলে না যায়।
  function meLabel() {
    try { return localStorage.getItem('sx_in') === '1' ? 'আমি' : 'সাইন-ইন'; } catch (e) { return 'সাইন-ইন'; }
  }
  function updateAcct() {
    var S = window.Store;
    if (S && S.cloudAvailable === false) { try { localStorage.removeItem('sx_in'); } catch (e) {} return setLabel('আমি'); }
    var on = !!(S && S.user);
    try { if (on) localStorage.setItem('sx_in', '1'); else localStorage.removeItem('sx_in'); } catch (e) {}
    setLabel(on ? 'আমি' : 'সাইন-ইন');
  }
  function setLabel(t) {
    var els = document.querySelectorAll('.sx-me');
    for (var i = 0; i < els.length; i++) els[i].textContent = t;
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
