(function (global) {
  "use strict";

  const BANNER_ID = "vv-holiday-banner";
  const DISMISSED_PREFIX = "vv_holiday_banner_dismissed_";
  const BODY_CLASS = "vv-holiday-banner-active";

  // Ключ — локальна дата у форматі MM-DD.
  const HOLIDAYS = {
    "12-30": { emoji: "✨", key: "dec30" },
    "12-31": { emoji: "🎆", key: "dec31" },
    "01-01": { emoji: "🎄", key: "jan1" },
    "02-14": { emoji: "💝", key: "feb14" },
    "03-08": { emoji: "🌷", key: "mar8" },
    "05-01": { emoji: "🌿", key: "may1" },
    "05-21": { emoji: "🧵", key: "may21" },
    "08-24": { emoji: "🇺🇦", key: "aug24" }
  };

  let currentBanner = null;
  let currentDateKey = "";
  let refreshHandler = null;

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function dateKeyFor(dateOrKey) {
    if (typeof dateOrKey === "string" && /^\d{2}-\d{2}$/.test(dateOrKey)) {
      return dateOrKey;
    }
    const isDate = dateOrKey instanceof Date ||
      Object.prototype.toString.call(dateOrKey) === "[object Date]";
    const value = isDate ? dateOrKey : new Date();
    return `${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }

  function dismissalKey(key, date) {
    const year = (date instanceof Date ? date : new Date()).getFullYear();
    return `${DISMISSED_PREFIX}${year}-${key}`;
  }

  function wasDismissed(key, date) {
    try {
      return global.localStorage?.getItem(dismissalKey(key, date)) === "1";
    } catch (e) {
      return false;
    }
  }

  function markDismissed(key, date) {
    try {
      global.localStorage?.setItem(dismissalKey(key, date), "1");
    } catch (e) {}
  }

  function tr(key, fallback) {
    const translated = global.t?.(key);
    return translated && translated !== key ? translated : fallback;
  }

  function syncBannerHeight() {
    if (!currentBanner || !document.body) return;
    document.body.style.setProperty(
      "--vv-holiday-banner-h",
      `${Math.ceil(currentBanner.getBoundingClientRect().height)}px`
    );
  }

  function updateText(holiday, fallbackTitle, fallbackText) {
    if (!currentBanner) return;
    const titleEl = currentBanner.querySelector(".vv-holiday-banner__title");
    const textEl = currentBanner.querySelector(".vv-holiday-banner__text");
    if (titleEl) titleEl.textContent = tr(`holiday-${holiday.key}-title`, fallbackTitle);
    if (textEl) textEl.textContent = tr(`holiday-${holiday.key}-text`, fallbackText);
    syncBannerHeight();
  }

  function dismiss(options) {
    const keepDismissed = options?.keepDismissed !== false;
    if (currentBanner) {
      if (keepDismissed && currentDateKey) {
        markDismissed(currentDateKey, new Date());
      }
      currentBanner.remove();
      currentBanner = null;
    }
    currentDateKey = "";
    if (document.body) {
      document.body.classList.remove(BODY_CLASS);
      document.body.style.removeProperty("--vv-holiday-banner-h");
    }
  }

  function show(dateOrKey, options) {
    const date = dateOrKey instanceof Date ? dateOrKey : new Date();
    const key = typeof dateOrKey === "string" ? dateOrKey : dateKeyFor(date);
    const holiday = HOLIDAYS[key];
    if (!holiday || typeof document === "undefined" || !document.body) {
      dismiss({ keepDismissed: false });
      return null;
    }

    if (options?.respectDismissal !== false && wasDismissed(key, date)) {
      dismiss({ keepDismissed: false });
      return null;
    }

    dismiss({ keepDismissed: false });
    currentDateKey = key;

    const fallbackTitle = {
      dec30: "Скоро Новий рік!",
      dec31: "Переддень Нового року!",
      jan1: "З Новим роком!",
      feb14: "З Днем закоханих!",
      mar8: "З Міжнародним жіночим днем!",
      may1: "З Днем праці та весни!",
      may21: "З Днем вишиванки!",
      aug24: "З Днем Незалежності України!"
    }[holiday.key];

    const fallbackText = {
      dec30: "Уже зовсім близько свято! Підготуйся до яскравого переддення й зустрічі Нового року разом із VideoVortex ✨",
      dec31: "Сьогодні прощаємося зі старим роком. Нехай завтра принесе радість, мир, натхнення та незабутні моменти з VideoVortex 🎆",
      jan1: "Нехай новий рік принесе радість, натхнення, нові можливості та незабутні моменти з VideoVortex ❄️",
      feb14: "Нехай поруч завжди будуть рідні й любі, а серце сповнюється теплом і радістю 💝",
      mar8: "Дякуємо за силу, ніжність і натхнення. Нехай цей день дарує квіти, посмішки та гарний настрій 🌷",
      may1: "Нехай весняне тепло супроводжує тебе, а кожна справа приносить задоволення 🌿",
      may21: "Носи свої кольори з гордістю — українська традиція завжди в моді 🧵",
      aug24: "Миру, єдності та яскравого майбутнього нашій країні. Слава Україні! 💙💛"
    }[holiday.key];

    const banner = document.createElement("div");
    banner.id = BANNER_ID;
    banner.className = "vv-holiday-banner";
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "polite");
    banner.dataset.holiday = holiday.key;

    const emoji = document.createElement("span");
    emoji.className = "vv-holiday-banner__emoji";
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = holiday.emoji;

    const content = document.createElement("div");
    content.className = "vv-holiday-banner__content";

    const title = document.createElement("strong");
    title.className = "vv-holiday-banner__title";
    title.textContent = tr(`holiday-${holiday.key}-title`, fallbackTitle);

    const text = document.createElement("span");
    text.className = "vv-holiday-banner__text";
    text.textContent = tr(`holiday-${holiday.key}-text`, fallbackText);

    const close = document.createElement("button");
    close.type = "button";
    close.className = "vv-holiday-banner__close";
    close.textContent = "×";
    close.setAttribute("aria-label", tr("holiday-banner-close", "Закрити банер"));
    close.addEventListener("click", () => dismiss());

    content.append(title, text);
    banner.append(emoji, content, close);

    const navbar = document.querySelector("nav.top-navbar");
    if (navbar && navbar.parentNode) {
      navbar.parentNode.insertBefore(banner, navbar);
    } else {
      document.body.prepend(banner);
    }

    currentBanner = banner;
    document.body.classList.add(BODY_CLASS);
    syncBannerHeight();
    global.requestAnimationFrame?.(syncBannerHeight);
    return banner;
  }

  function init() {
    if (typeof document === "undefined" || !document.body) return;

    const key = dateKeyFor(new Date());
    if (HOLIDAYS[key]) {
      show(new Date(), { respectDismissal: true });
    } else {
      dismiss({ keepDismissed: false });
    }

    if (!refreshHandler) {
      refreshHandler = () => {
        if (currentBanner && currentDateKey) {
          const holiday = HOLIDAYS[currentDateKey];
          if (!holiday) return;
          const close = currentBanner.querySelector(".vv-holiday-banner__close");
          if (close) close.setAttribute("aria-label", tr("holiday-banner-close", "Закрити банер"));
          const title = currentBanner.querySelector(".vv-holiday-banner__title");
          const text = currentBanner.querySelector(".vv-holiday-banner__text");
          if (title) title.textContent = tr(`holiday-${holiday.key}-title`, title.textContent);
          if (text) text.textContent = tr(`holiday-${holiday.key}-text`, text.textContent);
          syncBannerHeight();
        }
      };
      global.VVBus?.on?.("i18n:updated", refreshHandler);
    }

    global.addEventListener?.("resize", syncBannerHeight, { passive: true });
  }

  global.VVHolidayBanner = {
    init,
    show,
    dismiss,
    dateKeyFor,
    holidayForDate: (date) => HOLIDAYS[dateKeyFor(date)] || null,
    HOLIDAYS
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(window);
