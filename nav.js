document.addEventListener("DOMContentLoaded", function () {
  const navHTML = `
    <nav class="top-nav" aria-label="প্রধান নেভিগেশন">
      <div class="top-nav-in">
        <a class="nav-brand" href="index.html"><span class="ar">ع</span> আরবি কুইজ</a>
        <div class="nav-links">
          <a href="index.html">হোম</a>
          <a href="irab_quiz.html">ই'রাব কুইজ</a>
          <a href="kataba_quiz.html">কা-তা-বা কুইজ</a>
          <a href="sarf_quiz_2.html">সরফ কুইজ ২</a>
          <a href="dialogue_2.html">সংলাপ ২</a>
          <a href="dialogue_2_nouns.html">নাউন (اسم)</a>
          <a href="dialogue_2_verbs.html">ভার্ব (فعل)</a>
          <a href="teacher_results.html" class="nav-teacher">শিক্ষক ফলাফল</a>
        </div>
      </div>
    </nav>
  `;

  document.body.insertAdjacentHTML("afterbegin", navHTML);

  const normalizeSlug = (str) =>
    (str || "")
      .split("?")[0]
      .split("#")[0]
      .replace(/\/+$/, "")
      .split("/")
      .pop()
      .toLowerCase()
      .replace(/\.html$/, "")
      .replace(/-/g, "_");

  let currentSlug = normalizeSlug(location.pathname);
  if (!currentSlug) currentSlug = "index";

  document.querySelectorAll(".top-nav .nav-links a").forEach((link) => {
    const targetSlug = normalizeSlug(link.getAttribute("href"));
    link.classList.toggle("active", targetSlug === currentSlug);
  });
});
// ১. সংলাপের তালিকায় নতুন আইটেম যুক্ত করুন
const FAMILY_HOME_DIALOGUE = {
  id: "family-home",
  titleBn: "ঘর ও পরিবার (বাবা ও আহমাদ)",
  titleAr: "الْأُسْرَةُ وَالْبَيْتُ",
  href: "dialogue_family_home.html",
  nounsHref: "dialogue_family_home_nouns.html",
  verbsHref: "dialogue_family_home_verbs.html",
  counts: {
    turns: 22,
    nouns: 26,
    verbs: 11,
    nounQuiz: 26,
    verbQuiz: 33
  }
};

// ২. যদি nav.js-এ সংলাপগুলোর অ্যারে থাকে (যেমন dialoguesList), তবে এভাবে পুশ করুন:
if (typeof dialoguesList !== "undefined" && Array.isArray(dialoguesList)) {
  const exists = dialoguesList.some(item => item.href === FAMILY_HOME_DIALOGUE.href);
  if (!exists) {
    dialoguesList.push(FAMILY_HOME_DIALOGUE);
  }
}

// ৩. বর্তমান পেজ কোন সংলাপের অন্তর্ভুক্ত তা শনাক্ত করে সাব-ট্যাব বা ব্রেডক্র্যাম্ব হাইলাইট করার হেল্পার:
(function highlightFamilyHomeNav() {
  const currentFile = window.location.pathname.split("/").pop() || "index.html";
  const relatedFiles = [
    "dialogue_family_home.html",
    "dialogue_family_home_nouns.html",
    "dialogue_family_home_verbs.html"
  ];

  if (!relatedFiles.includes(currentFile)) return;

  document.querySelectorAll("nav a, .sub-tabs a, .sidebar a").forEach(link => {
    const href = (link.getAttribute("href") || "").split("/").pop();
    if (href === currentFile) {
      link.classList.add("active", "cur");
      link.setAttribute("aria-current", "page");
    }
  });
})();