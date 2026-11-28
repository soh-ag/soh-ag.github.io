document.addEventListener("DOMContentLoaded", function () {
  const navHTML = `
    <nav class="top-nav" aria-label="প্রধান নেভিগেশন">
      <div class="top-nav-in">
        <a class="nav-brand" href="index.html"><span class="ar">ع</span> আরবি কুইজ</a>
        <div class="nav-links">
          <a href="index.html">হোম</a>
          <a href="irab-quiz.html">ই'রাব কুইজ</a>
          <a href="kataba_quiz.html">কা-তা-বা কুইজ</a>
          <a href="sarf_quiz_2.html">সরফ কুইজ ২</a>
          <a href="teacher_results.html" class="nav-teacher">শিক্ষক ফলাফল</a>
        </div>
      </div>
    </nav>
  `;

  document.body.insertAdjacentHTML("afterbegin", navHTML);

  const currentFile = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll(".top-nav .nav-links a").forEach((link) => {
    const targetFile = (link.getAttribute("href") || "").split("/").pop().toLowerCase();
    link.classList.toggle("active", targetFile === currentFile);
  });
});