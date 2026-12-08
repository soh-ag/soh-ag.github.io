/*
 * content.js: শব্দ ও সংলাপ পড়া (সবার জন্য) এবং লেখা (শুধু এডমিন)।
 * ডেটা থাকে Firestore-এর `content` সংগ্রহে:
 *   content/meta        {rev, shards, dialogues:[{id,title,order,lines}]}
 *   content/words_0..N  {items:[শব্দ...]}    (প্রতিটিতে ১৫০টি শব্দ, তাই পড়ার খরচ কম)
 *   content/dlg_<id>    {id,title,order,lines:[{ar,bn,tokens:[{t,w}]}]}
 * Firestore না চললে content-seed.json (এডমিন পাতা থেকে এক্সপোর্ট করা ব্যাকআপ) থেকে পড়ে।
 * ব্যবহার: import { Content } from './content.js';  await Content.load();
 */
import './content-core.js';
import './store.js';

const CC = globalThis.ContentCore;
const CACHE_KEY = 'soh_content_v1';
let loaded = null;

function cloud() { return window.Store && window.Store.cloud; }
async function ready() { if (window.Store && window.Store.ready) await window.Store.ready; return cloud(); }

function readCache() { try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch (e) { return null; } }
function writeCache(c) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch (e) { /* ভরা থাকলে চলবে */ } }
const DCACHE = 'soh_dlg_v1_';
function readD(id) { try { return JSON.parse(localStorage.getItem(DCACHE + id)); } catch (e) { return null; } }
function writeD(id, d) { try { localStorage.setItem(DCACHE + id, JSON.stringify(d)); } catch (e) { /* ignore */ } }
function indexed(res) { res.byId = {}; res.words.forEach(function (w) { res.byId[w.id] = w; }); return res; }

async function fromCloud(c) {
  const metaSnap = await c.getDoc(c.doc(c.db, 'content', 'meta'));
  if (!metaSnap.exists()) return null;
  const meta = metaSnap.data();
  const cache = readCache();
  if (cache && cache.rev === meta.rev && cache.words) { writeCache({ rev: meta.rev, words: cache.words, dialogues: meta.dialogues || [] }); return { rev: meta.rev, words: cache.words, dialogues: meta.dialogues || [], from: 'cache' }; }
  const parts = await Promise.all(Array.from({ length: meta.shards || 0 }, (_, i) => c.getDoc(c.doc(c.db, 'content', 'words_' + i))));
  const words = [];
  parts.forEach(function (p) { if (p.exists()) words.push.apply(words, p.data().items || []); });
  writeCache({ rev: meta.rev, words: words, dialogues: meta.dialogues || [] });
  return { rev: meta.rev, words: words, dialogues: meta.dialogues || [], from: 'cloud' };
}

async function fromSeed() {
  try {
    const r = await fetch('content-seed.json', { cache: 'no-cache' });
    if (!r.ok) return null;
    const j = await r.json();
    return { rev: j.rev || 0, words: j.words || [], dialogues: (j.dialogues || []).map(function (d) { return { id: d.id, title: d.title, order: d.order, lines: (d.lines || []).length }; }), seed: j, from: 'seed' };
  } catch (e) { return null; }
}

export const Content = {
  CC: CC,
  async load(force) {
    if (loaded && !force) return loaded;
    let res = null;
    const c = await ready();
    if (c) { try { res = await fromCloud(c); } catch (e) { console.warn('কনটেন্ট পড়া যায়নি:', e); } }
    if (!res) {
      const cache = readCache();
      res = (cache && cache.words) ? { rev: cache.rev, words: cache.words, dialogues: [], from: 'cache' } : null;
    }
    if (!res || !res.words.length) res = (await fromSeed()) || res || { rev: 0, words: [], dialogues: [], from: 'none' };
    res.byId = {}; res.words.forEach(function (w) { res.byId[w.id] = w; });
    loaded = res;
    return res;
  },
  // দ্রুত লোড: আগে দেখা কনটেন্ট ব্রাউজারে থাকলে সঙ্গে সঙ্গে সেটি দেয়, পেছনে নতুন কিছু থাকলে onUpdate(নতুন) ডাকে।
  // প্রথমবার (কিছু জমা নেই) content-seed.json আগে এলে সেটি দেখায়, Firebase এলে বদলে দেয়।
  cached() {
    const c = readCache();
    if (!c || !c.words || !c.words.length || !c.dialogues) return null;
    return indexed({ rev: c.rev, words: c.words, dialogues: c.dialogues, from: 'cache' });
  },
  async loadFast(onUpdate) {
    if (loaded) return loaded;
    let early = this.cached();
    const same = function (a, b) { return JSON.stringify(a.words) === JSON.stringify(b.words) && JSON.stringify(a.dialogues) === JSON.stringify(b.dialogues); };
    const sync = this.load().then(function (r) { if (early && onUpdate && !same(r, early)) onUpdate(r); return r; });
    if (early) { sync.catch(function () {}); return early; }
    const seed = fromSeed().then(function (r) { return r && r.words.length ? indexed(r) : new Promise(function () {}); });
    const first = await Promise.race([sync, seed]);
    if (first.from === 'seed') early = first;
    return first;
  },
  async dialogue(id, onUpdate) {
    const self = this, cached = readD(id);
    const fresh = async function () {
      const c = await ready();
      if (c) {
        try { const s = await c.getDoc(c.doc(c.db, 'content', 'dlg_' + id)); if (s.exists()) { const d = s.data(); writeD(id, d); return d; } } catch (e) { console.warn(e); }
      }
      const l = await self.load();
      return l.seed && (l.seed.dialogues || []).find(function (d) { return d.id === id; }) || null;
    };
    if (cached) {
      if (onUpdate) fresh().then(function (d) { if (d && JSON.stringify(d) !== JSON.stringify(cached)) onUpdate(d); }).catch(function () {});
      return cached;
    }
    return fresh();
  },

  // ---------- এডমিন ----------
  async isAdmin() {
    const c = await ready();
    const u = window.Store.user;
    if (!c || !u) return false;
    try { return (await c.getDoc(c.doc(c.db, 'admins', u.uid))).exists(); } catch (e) { return false; }
  },
  // সব শব্দ লিখে ফেলা (শার্ড ভাগ করে) এবং meta বাড়ানো
  async saveAllWords(list) {
    const c = await ready();
    const old = await c.getDoc(c.doc(c.db, 'content', 'meta'));
    const meta = old.exists() ? old.data() : { rev: 0, shards: 0, dialogues: [] };
    const shards = CC.shard(list);
    for (let i = 0; i < shards.length; i++) await c.setDoc(c.doc(c.db, 'content', 'words_' + i), { items: shards[i] });
    for (let i = shards.length; i < (meta.shards || 0); i++) await c.setDoc(c.doc(c.db, 'content', 'words_' + i), { items: [] });
    await c.setDoc(c.doc(c.db, 'content', 'meta'), { rev: Date.now(), shards: Math.max(shards.length, 0), dialogues: meta.dialogues || [] });
    loaded = null; try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* ignore */ }
  },
  async upsertWords(incoming) {
    const cur = (await this.load(true)).words;
    const r = CC.upsert(cur, incoming);
    await this.saveAllWords(r.list);
    return r;
  },
  async deleteWords(ids) {
    const cur = (await this.load(true)).words.filter(function (w) { return ids.indexOf(w.id) < 0; });
    await this.saveAllWords(cur);
  },
  async saveDialogue(d) {
    const c = await ready();
    await c.setDoc(c.doc(c.db, 'content', 'dlg_' + d.id), d);
    const m = await c.getDoc(c.doc(c.db, 'content', 'meta'));
    const meta = m.exists() ? m.data() : { rev: 0, shards: 0, dialogues: [] };
    const list = (meta.dialogues || []).filter(function (x) { return x.id !== d.id; });
    list.push({ id: d.id, title: d.title, order: d.order || 0, lines: (d.lines || []).length });
    list.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    await c.setDoc(c.doc(c.db, 'content', 'meta'), { rev: meta.rev || Date.now(), shards: meta.shards || 0, dialogues: list });
    writeD(d.id, d); loaded = null;
  },
  async deleteDialogue(id) {
    const c = await ready();
    await c.deleteDoc(c.doc(c.db, 'content', 'dlg_' + id));
    const m = await c.getDoc(c.doc(c.db, 'content', 'meta'));
    const meta = m.data();
    await c.setDoc(c.doc(c.db, 'content', 'meta'), { rev: meta.rev || Date.now(), shards: meta.shards || 0, dialogues: (meta.dialogues || []).filter(function (x) { return x.id !== id; }) });
    try { localStorage.removeItem(DCACHE + id); } catch (e) { /* ignore */ } loaded = null;
  },
  // ব্যাকআপ: সব কনটেন্ট এক JSON-এ (এটাই content-seed.json)
  async exportAll() {
    const l = await this.load(true);
    const dialogues = [];
    for (const d of l.dialogues) { const full = await this.dialogue(d.id); if (full) dialogues.push(full); }
    return { rev: l.rev, words: l.words, dialogues: dialogues };
  },
  async importAll(j) {
    await this.saveAllWords(j.words || []);
    for (const d of (j.dialogues || [])) await this.saveDialogue(d);
  },

  // ---------- শিক্ষার্থীর জমা (পার্সোনাল ডিকশনারি → এডমিন) ----------
  async submit(words) {
    const c = await ready(); const u = window.Store.user;
    if (!c || !u) throw new Error('sign-in-required');
    const id = u.uid + '_' + Date.now();
    await c.setDoc(c.doc(c.db, 'submissions', id), { uid: u.uid, name: u.name, items: words, status: 'pending', at: Date.now() });
    return id;
  },
  async pendingSubmissions() {
    const c = await ready();
    const snap = await c.getDocs(c.collection(c.db, 'submissions'));
    const out = []; snap.forEach(function (d) { const x = d.data(); if (x.status === 'pending') out.push(Object.assign({ id: d.id }, x)); });
    return out.sort(function (a, b) { return a.at - b.at; });
  },
  async resolveSubmission(id, status) {
    const c = await ready();
    const ref = c.doc(c.db, 'submissions', id);
    const s = await c.getDoc(ref);
    await c.setDoc(ref, Object.assign({}, s.data(), { status: status, done: Date.now() }));
  }
};
window.Content = Content;
