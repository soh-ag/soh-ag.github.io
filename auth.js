(function () {
  const STORAGE_KEY = "ar_quiz_user_v1";

  function getUser() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.name || !parsed.phone) return null;
      if (!Array.isArray(parsed.scores)) parsed.scores = [];
      if (!Array.isArray(parsed.bookmarks)) parsed.bookmarks = [];
      if (!Array.isArray(parsed.notes)) parsed.notes = [];
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function saveUser(user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent("arAuthChange", { detail: user }));
  }

  function loginOrRegister(name, phone, password) {
    const cleanName = (name || "").trim();
    const cleanPhone = (phone || "").trim();
    const cleanPass = String(password || "");
    if (!cleanName || !cleanPhone || !cleanPass) {
      return { ok: false, error: "নাম, মোবাইল নম্বর এবং পাসওয়ার্ড—সবগুলো দিন।" };
    }

    const existing = getUser();
    if (existing && existing.phone === cleanPhone) {
      if (existing.password && existing.password !== cleanPass) {
        return { ok: false, error: "এই মোবাইল নম্বরের পাসওয়ার্ড সঠিক নয়।" };
      }
      existing.name = cleanName;
      existing.password = cleanPass;
      existing.lastLogin = new Date().toISOString();
      saveUser(existing);
      return { ok: true, user: existing, isReturning: true };
    }

    const newUser = {
      id: "usr_" + Date.now(),
      name: cleanName,
      phone: cleanPhone,
      password: cleanPass,
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
      scores: [],
      bookmarks: [],
      notes: []
    };
    saveUser(newUser);
    return { ok: true, user: newUser, isReturning: false };
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent("arAuthChange", { detail: null }));
  }

  function addScore(entry) {
    const user = getUser();
    if (!user) return false;
    user.scores.unshift({
      id: "sc_" + Date.now(),
      title: entry.title || "কুইজ",
      category: entry.category || "quiz",
      score: entry.score,
      total: entry.total,
      date: new Date().toISOString()
    });
    saveUser(user);
    return true;
  }

  function toggleBookmark(item) {
    const user = getUser();
    if (!user) return false;
    const idx = user.bookmarks.findIndex((b) => b.key === item.key);
    if (idx >= 0) {
      user.bookmarks.splice(idx, 1);
    } else {
      user.bookmarks.unshift({
        key: item.key,
        type: item.type || "item",
        title: item.title || "",
        ar: item.ar || "",
        bn: item.bn || "",
        savedAt: new Date().toISOString()
      });
    }
    saveUser(user);
    return true;
  }

  function addNote(text, tag) {
    const user = getUser();
    if (!user || !(text || "").trim()) return false;
    user.notes.unshift({
      id: "nt_" + Date.now(),
      text: text.trim(),
      tag: (tag || "সাধারণ").trim(),
      createdAt: new Date().toISOString()
    });
    saveUser(user);
    return true;
  }

  function deleteNote(noteId) {
    const user = getUser();
    if (!user) return false;
    user.notes = user.notes.filter((n) => n.id !== noteId);
    saveUser(user);
    return true;
  }

  window.ArAuth = {
    getUser,
    saveUser,
    loginOrRegister,
    logout,
    addScore,
    toggleBookmark,
    addNote,
    deleteNote
  };
})();
