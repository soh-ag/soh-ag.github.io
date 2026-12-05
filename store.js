/*
 * store.js: অগ্রগতির সংরক্ষণ। সাইন-ইন না থাকলে ব্রাউজারে (localStorage), সাইন-ইন থাকলে Firebase-এ সিঙ্ক।
 * ব্যবহার (ES মডিউল): <script type="module" src="store.js"></script>
 * এরপর যেকোনো স্ক্রিপ্টে window.Store পাওয়া যায়, আর তৈরি হলে "store-ready" ইভেন্ট আসে।
 *
 * Firebase ঠিকমতো না চললে (কনফিগ নেই, নেট নেই, CDN বন্ধ) সাইট ব্রাউজার-সংরক্ষণে চলতে থাকে।
 */
import './store-core.js';

const C = globalThis.StoreCore;
const LS_KEY = 'soh_progress_v1';
const FIREBASE_VERSION = '13.4.0';
const CDN = 'https://www.gstatic.com/firebasejs/' + FIREBASE_VERSION + '/';

let state = load();
let user = null;
let cloud = null;      // Firebase ফাংশনগুলোর সংগ্রহ, চালু না হলে null
let unsubSnap = null;
const listeners = { change: [], auth: [] };

function load() {
  try { return C.normalize(JSON.parse(localStorage.getItem(LS_KEY))); }
  catch (e) { return C.emptyState(); }
}
function persist() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* ব্লক থাকলে স্মৃতিতেই চলবে */ }
}
function emit(type, detail) {
  (listeners[type] || []).forEach(function (f) { try { f(detail); } catch (e) { console.error(e); } });
  try { window.dispatchEvent(new CustomEvent('store-' + type, { detail: detail })); } catch (e) { /* ignore */ }
}
function setState(next) {
  if (C.equal(next, state)) return false;
  state = next;
  persist();
  emit('change', state);
  return true;
}

function publicUser() {
  return user ? { uid: user.uid, name: user.displayName || '', email: user.email || '', photo: user.photoURL || '' } : null;
}

// একটি এন্ট্রি ক্লাউডে লেখা। অফলাইনে Firestore নিজেই লাইনে রেখে পরে পাঠায়।
async function pushItem(section, id) {
  if (!cloud || !cloud.ref) return;
  try {
    const data = {}; data[section] = {}; data[section][id] = state[section][id];
    await cloud.setDoc(cloud.ref, data, { mergeFields: [new cloud.FieldPath(section, id)] });
  } catch (e) { console.warn('সিঙ্ক লেখা ব্যর্থ:', e); }
}
async function pushProfile() {
  if (!cloud || !cloud.ref) return;
  try { await cloud.setDoc(cloud.ref, { profile: state.profile }, { mergeFields: ['profile'] }); }
  catch (e) { console.warn('সিঙ্ক লেখা ব্যর্থ:', e); }
}

function handleAuth(u) {
  if (unsubSnap) { unsubSnap(); unsubSnap = null; }
  user = u || null;
  if (!user) { cloud.ref = null; emit('auth', publicUser()); return; }
  cloud.ref = cloud.doc(cloud.db, 'users', user.uid);
  unsubSnap = cloud.onSnapshot(cloud.ref, function (snap) {
    const remote = C.normalize(snap.exists() ? snap.data() : null);
    const merged = C.merge(state, remote);
    setState(merged);
    // স্থানীয় ডেটায় ক্লাউডের চেয়ে বেশি কিছু থাকলে (প্রথম সাইন-ইন বা অফলাইন কাজ) ক্লাউডে পাঠানো
    if (!C.equal(merged, remote)) {
      cloud.setDoc(cloud.ref, merged, { merge: true }).catch(function (e) { console.warn('সিঙ্ক ব্যর্থ:', e); });
    }
    emit('auth', publicUser());
  }, function (err) { console.warn('সিঙ্ক শোনা ব্যর্থ:', err); });
}

async function initCloud() {
  let cfg;
  try { cfg = (await import('./firebase-config.js')).default; } catch (e) { return false; }
  if (!cfg || !cfg.apiKey || String(cfg.apiKey).indexOf('PASTE') === 0) return false;
  try {
    const mods = await Promise.all([
      import(CDN + 'firebase-app.js'),
      import(CDN + 'firebase-auth.js'),
      import(CDN + 'firebase-firestore.js')
    ]);
    const A = mods[0], Au = mods[1], F = mods[2];
    const app = A.initializeApp(cfg);
    const auth = Au.getAuth(app);
    const db = F.initializeFirestore(app, {
      localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() })
    });
    cloud = {
      auth: auth, db: db, ref: null,
      GoogleAuthProvider: Au.GoogleAuthProvider, signInWithPopup: Au.signInWithPopup, signOut: Au.signOut,
      doc: F.doc, setDoc: F.setDoc, onSnapshot: F.onSnapshot, FieldPath: F.FieldPath,
      getDoc: F.getDoc, getDocs: F.getDocs, collection: F.collection, deleteDoc: F.deleteDoc
    };
    Au.onAuthStateChanged(auth, handleAuth);
    return true;
  } catch (e) {
    console.warn('ক্লাউড চালু হয়নি, ব্রাউজার-সংরক্ষণে চলছে:', e);
    cloud = null;
    return false;
  }
}

const Store = {
  get state() { return state; },
  get user() { return publicUser(); },
  get cloudAvailable() { return !!cloud; },
  get cloud() { return cloud; },   // content.js ও admin.html-এর জন্য

  items: function (section) { return C.items(state, section); },
  get: function (section, id) { const v = state[section] && state[section][id]; return v && !v.del ? v : null; },

  put: function (section, id, value) {
    setState(C.put(state, section, id, value, Date.now()));
    return pushItem(section, id);
  },
  remove: function (section, id) {
    setState(C.remove(state, section, id, Date.now()));
    return pushItem(section, id);
  },
  setProfile: function (obj) {
    setState(C.setProfile(state, obj, Date.now()));
    return pushProfile();
  },

  on: function (type, fn) {
    listeners[type].push(fn);
    return function () { listeners[type] = listeners[type].filter(function (f) { return f !== fn; }); };
  },

  signIn: async function () {
    if (!cloud) throw new Error('cloud-disabled');
    await cloud.signInWithPopup(cloud.auth, new cloud.GoogleAuthProvider());
  },
  // keepLocal=false (ডিফল্ট): সাইন-আউটে এই ডিভাইস থেকে অগ্রগতি মুছে যায় (ক্লাউডে থাকে), যাতে ফোন অন্যের হাতে গেলে ডেটা না থাকে
  signOut: async function (opts) {
    if (!cloud) return;
    await cloud.signOut(cloud.auth);
    if (!(opts && opts.keepLocal)) setState(C.emptyState());
  }
};

Store.ready = initCloud().then(function (ok) {
  window.Store = Store;
  emit('ready', ok);
  return ok;
});
window.Store = Store;
