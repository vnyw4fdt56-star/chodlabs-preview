/**
 * ChodLabs Main Script — Hardened v1.2.0 (16DD)
 * Features:
 * - Safe localStorage wrapper (fails closed without throwing on restricted/private browsing)
 * - URL parameter theme support (?theme=light|dark)
 * - URL parameter language fallback (?lang=cs|en|de)
 * - Accessible mobile menu with Escape key and outside click handling
 * - Localized accessibility attributes (aria-label on theme button & mobile burger)
 * - Zero external tracking or network calls
 */

(function () {
  "use strict";

  // --- 0. SAFE STORAGE HELPERS ---
  function safeGetStorage(key) {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (e) {
      // Storage restricted or disabled (e.g. strict private mode)
    }
    return null;
  }

  function safeSetStorage(key, value) {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch (e) {
      // Storage restricted or quota exceeded
    }
  }

  // --- 1. LOCALIZED STRINGS FOR CONTROLS ---
  const I18N_LABELS = {
    themeLight: {
      cs: "Přepnout na světlý režim",
      en: "Switch to light mode",
      de: "Auf hellen Modus umschalten"
    },
    themeDark: {
      cs: "Přepnout na tmavý režim",
      en: "Switch to dark mode",
      de: "Auf dunklen Modus umschalten"
    },
    menuOpen: {
      cs: "Otevřít nabídku",
      en: "Open navigation menu",
      de: "Menü öffnen"
    },
    menuClose: {
      cs: "Zavřít nabídku",
      en: "Close navigation menu",
      de: "Menü schließen"
    }
  };

  // --- 2. THEME MANAGEMENT ---
  const THEME_STORAGE_KEY = "chodlabs-theme";

  function getPreferredTheme() {
    // 1. URL Query parameter override (?theme=light|dark)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const qTheme = urlParams.get("theme");
      if (qTheme === "light" || qTheme === "dark") {
        return qTheme;
      }
    } catch (e) {}

    // 2. localStorage
    const savedTheme = safeGetStorage(THEME_STORAGE_KEY);
    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    // 3. System preferences
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      const currentLang = document.documentElement.getAttribute("data-lang") || "cs";
      const labelText = theme === "dark" 
        ? (I18N_LABELS.themeLight[currentLang] || I18N_LABELS.themeLight.en)
        : (I18N_LABELS.themeDark[currentLang] || I18N_LABELS.themeDark.en);
      themeBtn.setAttribute("aria-label", labelText);
      themeBtn.innerHTML = theme === "dark" ? getSunIcon() : getMoonIcon();
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || getPreferredTheme();
    const next = current === "dark" ? "light" : "dark";
    safeSetStorage(THEME_STORAGE_KEY, next);
    applyTheme(next);
  }

  function getSunIcon() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
  }

  function getMoonIcon() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  }

  // --- 3. LANGUAGE MANAGEMENT ---
  const LANG_STORAGE_KEY = "chodlabs-lang";
  const SUPPORTED_LANGS = ["cs", "en", "de"];

  function getInitialLang() {
    // 1. URL Query parameter check (?lang=...)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const qLang = urlParams.get("lang");
      if (qLang && SUPPORTED_LANGS.includes(qLang.toLowerCase())) {
        return qLang.toLowerCase();
      }
    } catch (e) {}

    // 2. localStorage check
    const saved = safeGetStorage(LANG_STORAGE_KEY);
    if (saved && SUPPORTED_LANGS.includes(saved)) {
      return saved;
    }

    // 3. Browser navigator language fallback
    const navLang = (navigator.language || "cs").toLowerCase();
    if (navLang.startsWith("de")) return "de";
    if (navLang.startsWith("en")) return "en";
    return "cs";
  }

  function applyLanguage(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) lang = "cs";
    document.documentElement.setAttribute("data-lang", lang);
    document.documentElement.setAttribute("lang", lang);

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const btnLang = btn.getAttribute("data-set-lang");
      if (btnLang === lang) {
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
      } else {
        btn.classList.remove("active");
        btn.setAttribute("aria-pressed", "false");
      }
    });
  }

  function setLanguage(lang) {
    safeSetStorage(LANG_STORAGE_KEY, lang);
    applyLanguage(lang);
  }

  // --- 4. ACCESSIBLE MOBILE NAVIGATION ---
  function setupMobileMenu() {
    const burgerBtn = document.getElementById("mobile-menu-toggle");
    const mobileNav = document.getElementById("mobile-nav");
    if (!burgerBtn || !mobileNav) return;

    function closeMenu() {
      if (mobileNav.classList.contains("open")) {
        mobileNav.classList.remove("open");
        burgerBtn.setAttribute("aria-expanded", "false");
        const currentLang = document.documentElement.getAttribute("data-lang") || "cs";
        burgerBtn.setAttribute("aria-label", I18N_LABELS.menuOpen[currentLang] || I18N_LABELS.menuOpen.en);
      }
    }

    burgerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = mobileNav.classList.toggle("open");
      burgerBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      const currentLang = document.documentElement.getAttribute("data-lang") || "cs";
      const labelText = isOpen 
        ? (I18N_LABELS.menuClose[currentLang] || I18N_LABELS.menuClose.en)
        : (I18N_LABELS.menuOpen[currentLang] || I18N_LABELS.menuOpen.en);
      burgerBtn.setAttribute("aria-label", labelText);
    });

    // Close on Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" || e.key === "Esc") {
        closeMenu();
      }
    });

    // Close on click outside
    document.addEventListener("click", (e) => {
      if (!mobileNav.contains(e.target) && !burgerBtn.contains(e.target)) {
        closeMenu();
      }
    });

    // Close on menu link click
    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        closeMenu();
      });
    });
  }

  // --- 5. INITIALIZATION ---
  document.addEventListener("DOMContentLoaded", () => {
    // 1. Apply theme
    const theme = getPreferredTheme();
    applyTheme(theme);

    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", toggleTheme);
    }

    // 2. Apply language
    const lang = getInitialLang();
    applyLanguage(lang);

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const selectedLang = btn.getAttribute("data-set-lang");
        if (selectedLang) setLanguage(selectedLang);
      });
    });

    // 3. Setup accessible mobile menu
    setupMobileMenu();

    // 4. Listen to system color scheme changes
    if (window.matchMedia) {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
        if (!safeGetStorage(THEME_STORAGE_KEY)) {
          applyTheme(e.matches ? "dark" : "light");
        }
      });
    }
  });
})();
