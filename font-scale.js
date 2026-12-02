// Global Font Size Control (A- / Reset / A+) across all pages
(function () {
  const STORAGE_KEY = "irab_font_scale_v1";
  const MIN_SCALE = 0.85;
  const MAX_SCALE = 1.45;
  const STEP = 0.1;

  function getScale() {
    const raw = parseFloat(localStorage.getItem(STORAGE_KEY));
    if (Number.isNaN(raw)) return 1;
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(raw.toFixed(2))));
  }

  function applyScale(scale) {
    const clamped = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(scale.toFixed(2))));
    localStorage.setItem(STORAGE_KEY, String(clamped));
    document.documentElement.style.setProperty("--font-scale", String(clamped));
    document.documentElement.style.fontSize = `${(clamped * 100).toFixed(1)}%`;

    const pct = `${Math.round(clamped * 100)}%`;
    document.querySelectorAll("[data-font-scale-label]").forEach((el) => {
      el.textContent = pct;
    });
  }

  function ensureStyles() {
    if (document.getElementById("irabFontScaleStyle")) return;
    const style = document.createElement("style");
    style.id = "irabFontScaleStyle";
    style.textContent = `
      :root {
        --font-scale: 1;
      }
      .font-size-bar {
        position: fixed;
        bottom: 16px;
        right: 16px;
        z-index: 9999;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.96);
        border: 1.5px solid #cbd5e1;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.14);
        backdrop-filter: blur(8px);
        font-family: 'Tiro Bangla', system-ui, sans-serif;
        font-size: 13px;
      }
      .font-size-bar .fs-title {
        color: #334155;
        font-weight: 600;
        padding: 0 4px;
        white-space: nowrap;
      }
      .font-size-bar button {
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #0f172a;
        border-radius: 999px;
        min-width: 30px;
        height: 28px;
        padding: 0 8px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .font-size-bar button:hover {
        background: #0f766e;
        border-color: #0f766e;
        color: #ffffff;
      }
      .font-size-bar .fs-val {
        min-width: 42px;
        text-align: center;
        font-weight: 700;
        color: #0f766e;
        font-variant-numeric: tabular-nums;
      }
      @media print {
        .font-size-bar { display: none !important; }
      }
      @media (max-width: 600px) {
        .font-size-bar {
          bottom: 12px;
          right: 12px;
          padding: 5px 8px;
          gap: 4px;
        }
        .font-size-bar .fs-title { display: none; }
      }
    `;
    document.head.appendChild(style);
  }

  function mountWidget() {
    if (document.getElementById("irabFontSizeBar")) return;
    ensureStyles();

    const bar = document.createElement("div");
    bar.id = "irabFontSizeBar";
    bar.className = "font-size-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "ফন্ট সাইজ নিয়ন্ত্রণ");

    const labelSpan = document.createElement("span");
    labelSpan.className = "fs-title";
    labelSpan.textContent = "ফন্ট:";

    const decBtn = document.createElement("button");
    decBtn.type = "button";
    decBtn.title = "ফন্ট ছোট করুন";
    decBtn.textContent = "A-";
    decBtn.addEventListener("click", () => applyScale(getScale() - STEP));

    const valSpan = document.createElement("span");
    valSpan.className = "fs-val";
    valSpan.setAttribute("data-font-scale-label", "true");
    valSpan.textContent = `${Math.round(getScale() * 100)}%`;

    const incBtn = document.createElement("button");
    incBtn.type = "button";
    incBtn.title = "ফন্ট বড় করুন";
    incBtn.textContent = "A+";
    incBtn.addEventListener("click", () => applyScale(getScale() + STEP));

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.title = "স্বাভাবিক ফন্ট সাইজে ফিরুন (১০০%)";
    resetBtn.textContent = "রিসেট";
    resetBtn.addEventListener("click", () => applyScale(1));

    bar.append(labelSpan, decBtn, valSpan, incBtn, resetBtn);
    document.body.appendChild(bar);
    applyScale(getScale());
  }

  applyScale(getScale());

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountWidget);
  } else {
    mountWidget();
  }
})();
