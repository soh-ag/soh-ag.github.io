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
