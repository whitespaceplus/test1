/*
  Lightweight i18n for a multi-page static site.
  - Language picker UI (dropdown)
  - Persists choice in localStorage
  - Optional ?lang= param support for sharing
  - Translates elements with [data-i18n]
  - Keeps internal links in the chosen language
*/

(() => {
  const SUPPORTED = [
    { code: "zh-Hant", label: "繁體" },
    { code: "zh-Hans", label: "简体" },
    { code: "en", label: "EN" },
    { code: "ms", label: "BM" },
  ];

  // Core dictionary (expand as you add more [data-i18n] keys)
  const DICT = {
    "zh-Hant": {
      nav_home: "首頁",
      nav_services: "服務",
      nav_projects: "作品",
      nav_about: "關於",
      nav_insights: "洞察",
      nav_contact: "聯繫",
      nav_cta: "開始合作",
      lang_label: "繁體",
    },
    "zh-Hans": {
      nav_home: "首页",
      nav_services: "服务",
      nav_projects: "作品",
      nav_about: "关于",
      nav_insights: "洞察",
      nav_contact: "联系",
      nav_cta: "开始合作",
      lang_label: "简体",
    },
    "en": {
      nav_home: "Home",
      nav_services: "Services",
      nav_projects: "Work",
      nav_about: "About",
      nav_insights: "Insights",
      nav_contact: "Contact",
      nav_cta: "Start",
      lang_label: "EN",
    },
    "ms": {
      nav_home: "Utama",
      nav_services: "Perkhidmatan",
      nav_projects: "Kerja",
      nav_about: "Tentang",
      nav_insights: "Wawasan",
      nav_contact: "Hubungi",
      nav_cta: "Mulakan",
      lang_label: "BM",
    },
  };

  const STORAGE_KEY = "whitespace_lang";

  const getUrlLang = () => {
    const p = new URLSearchParams(location.search);
    const v = (p.get("lang") || "").trim();
    return SUPPORTED.some(s => s.code === v) ? v : "";
  };

  const getStoredLang = () => {
    try {
      const v = (localStorage.getItem(STORAGE_KEY) || "").trim();
      return SUPPORTED.some(s => s.code === v) ? v : "";
    } catch {
      return "";
    }
  };

  const getDefaultLang = () => {
    // Use <html lang> first, then browser preference
    const htmlLang = (document.documentElement.getAttribute("lang") || "").trim();
    if (SUPPORTED.some(s => s.code === htmlLang)) return htmlLang;
    const nav = (navigator.language || "").toLowerCase();
    if (nav.startsWith("zh")) {
      // Heuristic: if browser prefers zh-Hans/zh-CN -> Simplified
      if (nav.includes("hans") || nav.includes("cn")) return "zh-Hans";
      return "zh-Hant";
    }
    if (nav.startsWith("ms")) return "ms";
    return "en";
  };

  const setLang = (lang) => {
    if (!SUPPORTED.some(s => s.code === lang)) return;

    // Persist
    try { localStorage.setItem(STORAGE_KEY, lang); } catch {}

    // Update <html lang>
    document.documentElement.setAttribute("lang", lang);

    // Translate text nodes
    const dict = DICT[lang] || {};
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (!key) return;
      const val = dict[key];
      if (typeof val !== "string") return;
      el.textContent = val;
    });

    // Update picker label
    const ui = document.querySelector("[data-lang-switch]");
    if (ui) {
      const label = ui.querySelector("[data-lang-label]");
      if (label) label.textContent = (DICT[lang]?.lang_label) || (SUPPORTED.find(s => s.code === lang)?.label) || lang;
      ui.setAttribute("data-lang", lang);
    }

    // Keep internal links in the same language for multi-page navigation.
    // We add ?lang=xx to same-origin relative links (excluding anchors only).
    document.querySelectorAll("a[href]").forEach((a) => {
      const href = a.getAttribute("href") || "";
      if (!href) return;
      if (href.startsWith("#")) return;
      if (/^(mailto:|tel:|javascript:)/i.test(href)) return;
      if (/^https?:\/\//i.test(href)) return;
      // Relative link: preserve hash, merge query
      const parts = href.split("#");
      const base = parts[0];
      const hash = parts[1] ? `#${parts[1]}` : "";
      const [path, qs] = base.split("?");
      const params = new URLSearchParams(qs || "");
      params.set("lang", lang);
      a.setAttribute("href", `${path}?${params.toString()}${hash}`);
    });
  };

  const setupPicker = () => {
    const root = document.querySelector("[data-lang-switch]");
    if (!root) return;

    const btn = root.querySelector(".lang__btn");
    const menu = root.querySelector(".lang__panel");
    if (!btn || !menu) return;

    const close = () => {
      root.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
    };
    const open = () => {
      root.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      menu.focus?.();
    };
    const toggle = () => (root.classList.contains("is-open") ? close() : open());

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      toggle();
    });

    menu.addEventListener("click", (e) => {
      const t = e.target;
      const opt = t?.closest?.("[data-lang]");
      if (!opt) return;
      const lang = opt.getAttribute("data-lang");
      if (lang) setLang(lang);
      close();
    });

    document.addEventListener("click", (e) => {
      if (!root.classList.contains("is-open")) return;
      if (e.target && root.contains(e.target)) return;
      close();
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  };

  const boot = () => {
    setupPicker();
    const lang = getUrlLang() || getStoredLang() || getDefaultLang();
    setLang(lang);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
