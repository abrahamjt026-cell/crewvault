(() => {
  const KEY = "cv_theme_mode";
  const html = document.documentElement;

  function getMode() {
    try {
      const v = localStorage.getItem(KEY);
      if (v === "light" || v === "dark") return v;
    } catch {}
    return html.getAttribute("data-cv-theme") === "light" ? "light" : "dark";
  }

  function setMode(mode) {
    const next = mode === "light" ? "light" : "dark";
    html.setAttribute("data-cv-theme", next);
    try { localStorage.setItem(KEY, next); } catch {}
    const btn = document.getElementById("cvThemeBtn");
    if (btn) btn.textContent = next === "light" ? "Dark Mode" : "Light Mode";
  }

  setMode(getMode());
  document.addEventListener("DOMContentLoaded", () => {
    setMode(getMode());
    const btn = document.getElementById("cvThemeBtn");
    if (btn) btn.addEventListener("click", () => setMode(getMode() === "light" ? "dark" : "light"));
  });
})();
