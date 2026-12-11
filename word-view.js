/*
 * word-view.js: একটি শব্দের "গঠন-গল্প" (অ্যানিমেশন) তৈরির শেয়ার্ড কোড।
 * শব্দ পাতা ও সংলাপ পাতা দুটোই এটি ব্যবহার করে, তাই একটি জায়গায় বদলালে দুই জায়গায় বদলায়।
 * দরকার: content-core.js, sarf-core.js, sarf-anim.js আগে লোড হতে হবে।
 */
(function (root) {
  const S = root.SarfCore, A = root.SarfAnim, CC = root.ContentCore, esc = A.esc;
  function gen(w) { return w.type === 'fil' && w.root && w.bab ? S.generateVerb(w.root, w.bab, { masdar: w.masdar }) : { ok: false }; }

  function storyFor(w, pick) {
    if (w.type === 'ism') {
      const t = S.nounTable(w), pl = t.plural.forms ? t.plural.forms.rafa : t.plural.rafa, word = t.sing.rafa;
      const cl = word.match(/[\u0621-\u064A][\u064B-\u0652\u0670\u0640]*/g) || [word];
      const base = (c) => c.charAt(0).replace(/[أإآٱ]/, 'ا');
      const LONG = /^[اويى]$/;
      let root = S.parseRoot(w.root) || null, guess = false;
      if (!root) { const g = S.guessRoot(w); if (g && g.root) { root = S.parseRoot(g.root); guess = !!root; } }
      const rl = root ? root.map((c) => c.replace(/[أإآٱ]/, 'ا')) : [];
      let ri = 0;
      const segs = cl.map((c, i) => {
        const b = base(c);
        if (b === 'ة') return { t: c, k: 'extra', n: 'ة = স্ত্রীলিঙ্গের চিহ্ন' };
        if (rl.length && ri < rl.length && b === rl[ri] && !(i === 0 && cl.length > 3 && b === 'م' && rl[0] !== 'م')) { ri++; return { t: c, k: 'root' }; }
        if (rl.length) return { t: c, k: 'extra', n: i === 0 ? 'শুরুর বাড়তি হরফ (ওজনের অংশ)' : 'ওজনের বাড়তি হরফ' };
        return { t: c, k: 'plain' };
      });
      const tn = /[\u064B-\u064D]$/.test(word) ? ['শেষের তানবীন: নাকিরা (অনির্দিষ্ট)'] : [];
      return { segs, root: rl.length ? root : null, rootGuess: guess, extraNotes: tn, meaning: w.bn,
        core: [{ key: 'sing', l: 'একবচন', ar: word }, { key: 'dual', l: 'দ্বিবচন', ar: t.dual.rafa }, { key: 'plural', l: 'বহুবচন', ar: pl }] };
    }
    const g = gen(w);
    if (!g.ok) return null;
    pick = pick || {};
    const hasKey = pick.key && (g.forms[pick.key] || (g.kabir && g.kabir[pick.key]));
    const d = S.storyData(g, hasKey ? pick.key : 'madi', hasKey ? (pick.idx || 0) : 0);
    d.core = d.core.map((c) => c.key === 'masdar' ? c : c);
    if (!d.core.some((c) => c.key === 'masdar') && w.masdar) d.core.push({ key: 'masdar', l: 'মাসদার', ar: w.masdar });
    d.meaning = w.bn;
    return d;
  }
  function buildAnim(w, el, pick, hl) {
    const d = storyFor(w, pick);
    if (d) {
      el.innerHTML = '<div class="p-story"></div><div class="p-grid" hidden></div>';
      A.story(el.querySelector('.p-story'), d, {});
      if (w.type === 'fil') {
        const g = gen(w), gridEl = el.querySelector('.p-grid');
        gridEl.hidden = false;
        gridEl.innerHTML = '<h3 style="font-size:15px;margin:12px 0 4px">সরফ সগির</h3><div class="sg"></div>';
        A.sagir(gridEl.querySelector('.sg'), g, { highlight: hl && hl.key });
      }
      return;
    }
    A.inject();
    const names = [['madi', 'মাদী'], ['mudari', 'মুদারি\''], ['fail', 'ফাইলুন'], ['masdar', 'মাসদার'], ['amr', 'আমর'], ['nahi', 'নাহি']];
    el.innerHTML = '<p class="dc-tag warn" style="display:inline-block">এই ধাতুর (দুর্বল, হামযাযুক্ত বা মুদ্দাআফ) রূপ অটো-তৈরি হয় না; নিচে ডিকশনারির দেওয়া রূপ।</p><div class="sa-grid">' +
      names.map((n) => w[n[0]] ? '<div class="sa-card"><div class="l">' + n[1] + '</div><div class="f ar">' + esc(w[n[0]]) + '</div></div>' : '').join('') + '</div>';
  }

  // ---- বাক্যের একটি টোকেন থেকে ডিকশনারির শব্দ ও রূপ বের করা ----
  const PRE = /^(?:[\u0648\u0641\u0628\u0644\u0643\u0633][\u064B-\u0652]*|\u0627[\u064B-\u0652]*\u0644[\u064B-\u0652]*)(?=[\u0621-\u064A])/;
  function variants(tok) {
    const out = [tok]; let cur = tok;
    for (let i = 0; i < 2; i++) { const n = cur.replace(PRE, ''); if (n === cur || !n) break; out.push(n); cur = n; }
    return out;
  }
  // টোকেন → ডিকশনারির শব্দ ও রূপ। শুধু সংলাপে সংরক্ষিত মিল (given = শব্দের id) বিশ্বাস করা হয়;
  // নিজে নিজে অনুমান করে মেলানো হয় না, কারণ তাতে ভুল মিল হয় (যেমন الْقَدَمِ "পা" কে قَدِمَ "আসা" ভাবা)।
  // ফেরত: { w, pick:{key,idx}|null, label } অথবা null
  // sfx: শেষে যুক্ত সর্বনাম (যেমন 'ي'); থাকলে সেটি বাদ দিয়ে মূল অংশ বিশ্লেষণ হয়
  function dropSfx(tok, sfx) {
    if (!sfx) return tok;
    const us = S.units(tok), n = sfx.length;
    return us.length > n ? S.str(us.slice(0, us.length - n)) : tok;
  }
  function resolve(tok, words, given, sfx) {
    if (!given) return null;
    const w = words.filter((x) => x.id === given)[0];
    if (!w) return null;
    const base = dropSfx(String(tok).replace(/[.,!?؟،:;"“”()]/g, ''), sfx);
    const cands = variants(base).concat(sfx && /ت$/.test(S.strip(base)) ? variants(base.replace(/(ت)([\u064B-\u0652]*)$/, 'ة')) : []);
    for (const c of cands) {
      if (w.type === 'fil') {
        const v = S.analyze(c, [w]).filter((r) => r.wordId)[0];
        if (v) return { w, pick: { key: v.key, idx: v.idx }, label: v.label, sfx };
      } else {
        const n = S.analyzeNoun(c, [w])[0];
        if (n) return { w, pick: null, label: n.label, sfx };
      }
    }
    return { w, pick: null, label: '', sfx };
  }

  root.WordView = { gen, storyFor, buildAnim, resolve, variants };
})(typeof window !== 'undefined' ? window : this);
