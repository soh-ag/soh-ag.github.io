document.addEventListener("DOMContentLoaded", function () {
  const user = window.ArAuth ? window.ArAuth.getUser() : null;
  const currentFile = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  const authLinksHtml = user
    ? `
      <a href="dashboard.html" class="nav-dash ${currentFile === "dashboard.html" ? "active" : ""}">ড্যাশবোর্ড (${user.name})</a>
      <button type="button" id="navLogoutBtn" class="nav-logout-btn">লগআউট</button>
    `
    : `
      <a href="login.html" class="nav-login-btn ${currentFile === "login.html" ? "active" : ""}">লগইন / একাউন্ট</a>
    `;

  const navHTML = `
    <nav class="top-nav" aria-label="প্রধান নেভিগেশন">
      <div class="top-nav-in">
        <a class="nav-brand" href="index.html"><span class="ar">ع</span> আরবি কুইজ</a>
        <div class="nav-links">
          <a href="index.html" class="${currentFile === "index.html" ? "active" : ""}">হোম</a>
          <a href="dialogues.html" class="${currentFile === "dialogues.html" ? "active" : ""}">সংলাপ</a>
          <a href="quizzes.html" class="${currentFile === "quizzes.html" ? "active" : ""}">কুইজ</a>
          <a href="ism.html" class="${currentFile === "ism.html" ? "active" : ""}">ইসম (اسم)</a>
          <a href="fil.html" class="${currentFile === "fil.html" ? "active" : ""}">ফি'ল (فعل)</a>
          ${authLinksHtml}
          <a href="teacher_results.html" class="nav-teacher ${currentFile === "teacher_results.html" ? "active" : ""}">শিক্ষক ফলাফল</a>
        </div>
      </div>
    </nav>
  `;

  document.body.insertAdjacentHTML("afterbegin", navHTML);

  const logoutBtn = document.getElementById("navLogoutBtn");
  if (logoutBtn && window.ArAuth) {
    logoutBtn.addEventListener("click", function () {
      window.ArAuth.logout();
      location.href = "index.html";
    });
  }
});
