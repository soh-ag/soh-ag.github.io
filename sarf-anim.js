/*
 * sarf-anim.js: সরফ ও ইসমের এনিমেশন (SarfCore-এর ফল দেখায়)।
 *  SarfAnim.sagir(el, gen, {highlight:'mudari', input:'يَكْتُبُ'})  সরফ সগির: ৯ রূপ ডান থেকে বামে একটি একটি করে
 *  SarfAnim.kabir(el, gen, {highlight:{key:'mudari', idx:0}})        সরফ কবির: ছয় ছক, ১৪ সিগাহ
 *  SarfAnim.noun(el, table, {highlight:'dual'})                      ইসম: একবচন → দ্বিবচন → বহুবচন
 * কন্ট্রোল: Play / Pause / পরের ধাপ / আবার, স্বাভাবিক ও ধীর গতি। কমানো-গতি সেটিং থাকলে সব একসঙ্গে দেখায়।
 */
(function (root) {
  var CSS = [
    '.sa{font-size:15px}',
    '.sa-ctl{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:2px 0 10px}',
    '.sa-ctl button{font:inherit;font-size:13.5px;min-height:34px;padding:0 12px;border-radius:999px;border:1.5px solid var(--mint-b,#8AB6B0);background:#fff;color:var(--ink,#0F2922);cursor:pointer}',
    '.sa-ctl button.on{background:var(--teal,#0F766E);border-color:var(--teal,#0F766E);color:#fff}',
    '.sa-ctl .sp{margin-inline-start:auto;display:flex;gap:4px}',
    '.sa-word{display:flex;justify-content:center;align-items:baseline;gap:0;direction:rtl;font-size:34px;line-height:2;min-height:70px;flex-wrap:wrap}',
    '.sa-u{display:inline-block;transition:opacity .5s ease,max-width .6s ease,transform .5s ease;max-width:2em;overflow:hidden;white-space:pre}',
    '.sa-u.root{color:var(--teal,#0F766E);font-weight:700}',
    '.sa-u.extra{color:var(--amber,#B45309)}',
    '.sa-drop .sa-u.extra{opacity:0;max-width:0;transform:scale(.4)}',
    '.sa-roots{display:flex;justify-content:center;gap:16px;direction:rtl;font-size:40px;color:var(--teal,#0F766E);font-weight:700;line-height:1.8}',
    '.sa-roots span{background:var(--mint,#EEF6F5);border:1.5px solid var(--mint-b,#8AB6B0);border-radius:14px;padding:0 16px}',
    '.sa-hide{opacity:0;transform:translateX(18px)}',
    '.sa-show{opacity:1;transform:none;transition:opacity .45s ease,transform .45s ease}',
    '.sa-note{text-align:center;color:var(--slate,#475569);font-size:13.5px;min-height:1.6em;margin:2px 0 8px}',
    '.sa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;direction:rtl}',
    '.sa-card{border:1.5px solid var(--mint-b,#8AB6B0);border-radius:14px;padding:8px 10px;background:#fff;text-align:center;cursor:pointer}',
    '.sa-card.hl{border-color:var(--teal,#0F766E);box-shadow:0 0 0 3px rgba(15,118,110,.18);background:var(--mint,#EEF6F5)}',
    '.sa-card .l{font-size:12.5px;color:var(--slate,#475569);direction:ltr}',
    '.sa-card .f{font-size:26px;line-height:1.9;direction:rtl}',
    '.sa-card .f .root{color:var(--teal,#0F766E);font-weight:700}',
    '.sa-card .f .extra{color:var(--amber,#B45309)}',
    '.sa-card .n{font-size:12.5px;color:var(--slate,#475569);min-height:1.2em;direction:ltr}',
    '.sa-key{display:flex;gap:14px;justify-content:center;font-size:13px;color:var(--slate,#475569);margin:8px 0}',
    '.sa-key i{font-style:normal;font-weight:700}.sa-key .r{color:var(--teal,#0F766E)}.sa-key .e{color:var(--amber,#B45309)}',
    '.sk-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}',
    '.sk-tabs button{font:inherit;font-size:13.5px;min-height:34px;padding:0 12px;border-radius:999px;border:1.5px solid var(--mint-b,#8AB6B0);background:#fff;cursor:pointer;color:var(--ink,#0F2922)}',
    '.sk-tabs button.on{background:var(--teal,#0F766E);border-color:var(--teal,#0F766E);color:#fff}',
    '.sk-table{width:100%;border-collapse:collapse}',
    '.sk-table td{border-bottom:1px solid #e3ece9;padding:4px 8px;vertical-align:middle}',
    '.sk-table td.p{width:44%;font-size:13.5px;color:var(--slate,#475569)}',
    '.sk-table td.p b{display:block;font-weight:400;font-size:17px;color:var(--ink,#0F2922)}',
    '.sk-table td.f{text-align:right;direction:rtl;font-size:24px;line-height:1.8}',
    '.sk-table td.f .root{color:var(--teal,#0F766E);font-weight:700}.sk-table td.f .extra{color:var(--amber,#B45309)}',
    '.sk-table tr.hl td{background:var(--mint,#EEF6F5)}',
    '.sn-row{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;direction:rtl}',
    '.sn-card{border:1.5px solid var(--mint-b,#8AB6B0);border-radius:14px;padding:8px;text-align:center;background:#fff}',
    '.sn-card.hl{border-color:var(--teal,#0F766E);background:var(--mint,#EEF6F5);box-shadow:0 0 0 3px rgba(15,118,110,.18)}',
    '.sn-card .l{font-size:13px;color:var(--slate,#475569)}',
    '.sn-card .f{font-size:26px;line-height:1.9;direction:rtl}',
    '.sn-card .f .e{color:var(--amber,#B45309);font-weight:700}',
    '.sn-card .n{font-size:12px;color:var(--slate,#475569)}',
    '@media(max-width:420px){.sn-card .f{font-size:22px}.sa-word{font-size:28px}}',
    '@media(prefers-reduced-motion:reduce){.sa-u,.sa-show{transition:none!important}}'
  ].join('\n');
  function inject() {
    if (document.getElementById('sa-style')) return;
    var s = document.createElement('style'); s.id = 'sa-style'; s.textContent = CSS; document.head.appendChild(s);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function segHtml(segs, cls) {
    return segs.map(function (g) { return '<span class="' + (cls || '') + ' ' + (g.k === 'root' ? 'root' : 'extra') + '">' + esc(g.t) + '</span>'; }).join('');
  }
  var reduce = false;
  try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }

  // সময়-রেখা: groups = [{run: fn, note: 'লেখা'}]
  function timeline(el, groups, noteEl) {
    var idx = 0, timer = null, slow = false;
    var ctl = el.querySelector('.sa-ctl');
    function play() {
      if (idx >= groups.length) reset();
      pause(); mark();
      timer = setInterval(function () { if (idx >= groups.length) { pause(); return; } step(); }, slow ? 2200 : 1100);
      step();
    }
    function step() {
      if (idx >= groups.length) return;
      var g = groups[idx++]; g.run();
      if (noteEl) noteEl.textContent = g.note || '';
      if (idx >= groups.length) pause();
    }
    function pause() { if (timer) { clearInterval(timer); timer = null; } mark(); }
    function reset() { groups.forEach(function (g) { if (g.undo) g.undo(); }); idx = 0; if (noteEl) noteEl.textContent = ''; }
    function mark() { var p = ctl.querySelector('[data-a=play]'); if (p) p.textContent = timer ? '⏸ থামান' : '▶ চালান'; }
    ctl.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'play') { timer ? pause() : play(); }
      else if (a === 'next') { pause(); step(); }
      else if (a === 'again') { pause(); reset(); play(); }
      else if (a === 'normal' || a === 'slow') {
        slow = a === 'slow';
        ctl.querySelectorAll('[data-a=normal],[data-a=slow]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-a') === a); });
        if (timer) { pause(); play(); }
      }
    });
    if (reduce) { while (idx < groups.length) { groups[idx++].run(); } } else setTimeout(play, 250);
    return { play: play, pause: pause };
  }
  function ctlHtml() {
    return '<div class="sa-ctl"><button type="button" data-a="play">⏸ থামান</button><button type="button" data-a="next">পরের ধাপ ▸</button>' +
      '<button type="button" data-a="again">↻ আবার</button><span class="sp"><button type="button" class="on" data-a="normal">স্বাভাবিক</button><button type="button" data-a="slow">ধীরে</button></span></div>';
  }
  function reveal(e) { e.classList.remove('sa-hide'); e.classList.add('sa-show'); }
  function hide(e) { e.classList.remove('sa-show'); e.classList.add('sa-hide'); }

  // ---- সরফ সগির ----
  function sagir(el, gen, o) {
    inject(); o = o || {};
    var S = root.SarfCore, hl = o.highlight || '';
    var src = gen.forms.madi;
    var html = '<div class="sa">' + ctlHtml() +
      '<div class="sa-word" id="w">' + segHtml(src, 'sa-u') + '</div>' +
      '<div class="sa-roots sa-hide" id="r">' + gen.root.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' +
      '<div class="sa-note" id="n"></div>' +
      '<div class="sa-key"><span><i class="r">●</i> মূল হরফ</span><span><i class="e">●</i> অতিরিক্ত হরফ</span></div>' +
      '<div class="sa-grid">' + S.SAGIR.map(function (m) {
        var f = gen.forms[m.key];
        var body = f ? segHtml(f) : '<span style="color:#94a3b8;font-size:16px">ডিকশনারি থেকে দিন</span>';
        var note = (m.key === 'masdar' && f && !gen.forms.masdarAuto) ? 'ডিকশনারির রূপ' : '';
        return '<div class="sa-card sa-hide' + (hl === m.key ? ' hl' : '') + '" data-k="' + m.key + '"><div class="l">' + esc(m.bn) + '</div><div class="f">' + body + '</div><div class="n">' + note + '</div></div>';
      }).join('') + '</div></div>';
    el.innerHTML = html;
    var word = el.querySelector('#w'), roots = el.querySelector('#r'), cards = el.querySelectorAll('.sa-card');
    var groups = [
      { note: 'শব্দ থেকে অতিরিক্ত হরফ আলাদা করি…', run: function () { word.classList.add('sa-drop'); }, undo: function () { word.classList.remove('sa-drop'); } },
      { note: 'বাকি থাকল মূল হরফ', run: function () { reveal(roots); }, undo: function () { hide(roots); } }
    ];
    cards.forEach(function (c) {
      var m = S.SAGIR.filter(function (x) { return x.key === c.getAttribute('data-k'); })[0];
      groups.push({ note: m.bn + ' (' + m.ar + ')', run: function () { reveal(c); }, undo: function () { hide(c); } });
    });
    cards.forEach(function (c) { c.addEventListener('click', function () { if (o.onPick) o.onPick(c.getAttribute('data-k')); }); });
    return timeline(el.firstChild, groups, el.querySelector('#n'));
  }

  // ---- সরফ কবির ----
  function kabir(el, gen, o) {
    inject(); o = o || {}; var S = root.SarfCore, hl = o.highlight || {}, cur = hl.key || 'madi';
    function draw() {
      var rows = gen.kabir[cur];
      el.innerHTML = '<div class="sa"><div class="sk-tabs">' + S.KABIR.map(function (k) {
        return '<button type="button" data-t="' + k.key + '" class="' + (k.key === cur ? 'on' : '') + '">' + esc(k.bn) + '</button>';
      }).join('') + '</div><table class="sk-table">' + rows.map(function (r, i) {
        return '<tr class="' + (hl.key === cur && hl.idx === i ? 'hl' : '') + '"><td class="p"><b>' + esc(r.p.ar) + '</b>' + esc(r.p.bn) + '</td><td class="f">' + segHtml(r.segs) + '</td></tr>';
      }).join('') + '</table></div>';
      el.querySelectorAll('.sk-tabs button').forEach(function (b) { b.onclick = function () { cur = b.getAttribute('data-t'); draw(); }; });
    }
    draw();
  }

  // ---- ইসম ----
  function common(a, b) { var i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; }
  function noun(el, t, o) {
    inject(); o = o || {};
    var sing = t.sing.rafa, dual = t.dual.rafa, pl = t.plural.forms ? t.plural.forms.rafa : t.plural.rafa;
    function colored(base, w) { var n = common(base, w); return esc(w.slice(0, n)) + '<span class="e">' + esc(w.slice(n)) + '</span>'; }
    var plKind = t.plural.kind || '';
    var cards = [
      { k: 'sing', l: 'একবচন', f: esc(sing), n: t.gender },
      { k: 'dual', l: 'দ্বিবচন', f: colored(sing, dual), n: t.auto.dual ? 'অনুমান, যাচাই বাকি' : '' },
      { k: 'plural', l: 'বহুবচন', f: t.plural.forms ? esc(pl) : colored(sing, pl), n: plKind + (t.auto.plural ? ' · অনুমান, যাচাই বাকি' : '') }
    ];
    el.innerHTML = '<div class="sa">' + ctlHtml() + '<div class="sn-row">' + cards.map(function (c) {
      return '<div class="sn-card sa-hide' + (o.highlight === c.k ? ' hl' : '') + '" data-k="' + c.k + '"><div class="l">' + c.l + '</div><div class="f">' + c.f + '</div><div class="n">' + esc(c.n) + '</div></div>';
    }).join('') + '</div><div class="sa-note" id="n"></div></div>';
    var els = el.querySelectorAll('.sn-card');
    var groups = []; els.forEach(function (c, i) { groups.push({ note: cards[i].l, run: function () { reveal(c); }, undo: function () { hide(c); } }); });
    return timeline(el.firstChild, groups, el.querySelector('#n'));
  }

  root.SarfAnim = { sagir: sagir, kabir: kabir, noun: noun, esc: esc };
})(typeof globalThis !== 'undefined' ? globalThis : this);
