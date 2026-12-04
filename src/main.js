const DISPATCH_EMAIL = 'guardianexpresscourier.service@gmail.com';
const DISPATCH_PHONE = '+15874395001';
const MAX_CALENDAR_MONTHS_AHEAD = 12;

const MONTH_FULL_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const LEGAL_TIME_SLOTS = [
  { label: '8:00 AM (Morning Court Run)', hour: 8, minute: 0, afterHours: false },
  { label: '9:00 AM', hour: 9, minute: 0, afterHours: false },
  { label: '10:00 AM', hour: 10, minute: 0, afterHours: false },
  { label: '11:00 AM', hour: 11, minute: 0, afterHours: false },
  { label: '12:00 PM (Midday Run)', hour: 12, minute: 0, afterHours: false },
  { label: '1:00 PM', hour: 13, minute: 0, afterHours: false },
  { label: '2:00 PM', hour: 14, minute: 0, afterHours: false },
  { label: '3:00 PM (Afternoon Run)', hour: 15, minute: 0, afterHours: false },
  { label: '4:00 PM', hour: 16, minute: 0, afterHours: false },
  { label: '5:00 PM', hour: 17, minute: 0, afterHours: false },
  { label: '6:00 PM (Evening Serve)', hour: 18, minute: 0, afterHours: true },
  { label: 'Rush / After-Hours Serve', hour: 19, minute: 0, afterHours: true },
];

const PHARM_TIME_SLOTS = [
  { label: '8:00 AM (Morning Route)', hour: 8, minute: 0, afterHours: false },
  { label: '9:00 AM', hour: 9, minute: 0, afterHours: false },
  { label: '10:00 AM', hour: 10, minute: 0, afterHours: false },
  { label: '11:00 AM', hour: 11, minute: 0, afterHours: false },
  { label: '12:00 PM (Midday Run)', hour: 12, minute: 0, afterHours: false },
  { label: '1:00 PM', hour: 13, minute: 0, afterHours: false },
  { label: '2:00 PM', hour: 14, minute: 0, afterHours: false },
  { label: '3:00 PM (Afternoon Run)', hour: 15, minute: 0, afterHours: false },
  { label: '4:00 PM', hour: 16, minute: 0, afterHours: false },
  { label: '5:00 PM', hour: 17, minute: 0, afterHours: false },
  { label: '6:00 PM (Evening Route)', hour: 18, minute: 0, afterHours: true },
  { label: 'Stat Emergency (After Hours)', hour: 19, minute: 0, afterHours: true },
];

// ---------------------------------------------------------------------------
// Date Utilities
// ---------------------------------------------------------------------------
function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatLongDate(date) {
  return `${MONTH_FULL_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function formatShortDate(date) {
  return `${WEEKDAY_SHORT[date.getDay()]}, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
}

function isWeekendDate(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

function getNextWeekday(fromDate) {
  const d = startOfDay(fromDate);
  d.setDate(d.getDate() + 1);
  while (isWeekendDate(d)) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

function escapeIcsText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsLocalDateTime(date, hour, minute) {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(hour).padStart(2, '0');
  const mi = String(minute).padStart(2, '0');
  return `${y}${mo}${d}T${h}${mi}00`;
}

function downloadIcsFile({ filename, title, dateKey, hour, minute, location, description }) {
  const dateObj = parseDateKey(dateKey);
  const startStamp = formatIcsLocalDateTime(dateObj, hour, minute);
  const endHour = Math.min(23, hour + 1);
  const endStamp = formatIcsLocalDateTime(dateObj, endHour, minute);
  const nowUtc = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const uid = `guardian-${dateKey}-${Date.now()}@guardianexpress.ca`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Guardian Express Courier Corp//Dispatch Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART:${startStamp}`,
    `DTEND:${endStamp}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------------------
// App State
// ---------------------------------------------------------------------------
let activeDivision = 'legal';
const mobileMenuState = {
  legal: false,
  medical: false,
  contact: false,
  company: false,
};
const servicesDropdownState = {
  legal: false,
  medical: false,
  contact: false,
  company: false,
};
const pricingDropdownState = {
  legal: false,
  medical: false,
  contact: false,
  company: false,
};

// ---------------------------------------------------------------------------
// Smart Hide-on-Scroll-Down / Reveal-on-Scroll-Up Header Controller
// ---------------------------------------------------------------------------
const smartHeaderControllers = {};

function createSmartHeaderController(division) {
  const spacer = document.querySelector(`[data-smart-header-spacer="${division}"]`);
  const header = document.querySelector(`[data-smart-header="${division}"]`);
  if (!spacer || !header) return null;

  let isFixed = false;
  let isVisible = true;
  let canAnimate = false;
  let headerHeight = 117;
  let lastScrollY = window.scrollY;

  function applyStyles() {
    const keepVisible =
      mobileMenuState[division] ||
      servicesDropdownState[division] ||
      pricingDropdownState[division];
    const effectiveVisible = keepVisible ? true : isVisible;

    spacer.style.height = isFixed ? `${headerHeight}px` : 'auto';

    header.classList.toggle('fixed', isFixed);
    header.classList.toggle('top-0', isFixed);
    header.classList.toggle('left-0', isFixed);
    header.classList.toggle('right-0', isFixed);
    header.classList.toggle('relative', !isFixed);

    header.classList.toggle('transition-transform', canAnimate);
    header.classList.toggle('duration-300', canAnimate);
    header.classList.toggle('ease-in-out', canAnimate);

    header.classList.toggle('translate-y-0', effectiveVisible);
    header.classList.toggle('-translate-y-full', !effectiveVisible);
  }

  function measureHeight() {
    const h = header.offsetHeight;
    if (h > 0) {
      headerHeight = h;
      if (isFixed) {
        spacer.style.height = `${headerHeight}px`;
      }
    }
  }

  function reset() {
    isFixed = false;
    isVisible = true;
    canAnimate = false;
    lastScrollY = Math.max(0, window.scrollY);
    measureHeight();
    applyStyles();
  }

  function onScroll() {
    if (activeDivision !== division) return;

    const currentY = Math.max(0, window.scrollY);
    const delta = currentY - lastScrollY;
    const height = headerHeight || 117;

    if (currentY <= 2) {
      isFixed = false;
      isVisible = true;
      canAnimate = false;
      applyStyles();
    } else if (!isFixed) {
      if (currentY > height) {
        isFixed = true;
        isVisible = false;
        canAnimate = false;
        applyStyles();
        requestAnimationFrame(() => {
          canAnimate = true;
          applyStyles();
        });
      }
    } else {
      if (delta > 4) {
        canAnimate = true;
        isVisible = false;
        applyStyles();
      } else if (delta < -4) {
        canAnimate = true;
        isVisible = true;
        applyStyles();
      }
    }

    lastScrollY = currentY;
  }

  const resizeObserver = new ResizeObserver(measureHeight);
  resizeObserver.observe(header);
  measureHeight();
  applyStyles();

  return { onScroll, reset, applyStyles };
}

// ---------------------------------------------------------------------------
// Mobile Menu Controller
// ---------------------------------------------------------------------------
function setMobileMenu(division, open) {
  mobileMenuState[division] = open;
  const prefix =
    division === 'legal'
      ? 'legal'
      : division === 'medical'
        ? 'pharm'
        : division === 'company'
          ? 'company'
          : 'contact';
  const btn = document.getElementById(`${prefix}-mobile-menu-btn`);
  const menu = document.getElementById(`${prefix}-mobile-menu`);
  if (!btn || !menu) return;

  menu.classList.toggle('hidden', !open);
  btn.setAttribute('aria-expanded', String(open));

  const openIcon = btn.querySelector('.menu-icon-open');
  const closeIcon = btn.querySelector('.menu-icon-close');
  if (openIcon) openIcon.classList.toggle('hidden', open);
  if (closeIcon) closeIcon.classList.toggle('hidden', !open);

  if (smartHeaderControllers[division]) {
    smartHeaderControllers[division].applyStyles();
  }
}

function initMobileMenus() {
  [
    { division: 'legal', prefix: 'legal' },
    { division: 'medical', prefix: 'pharm' },
    { division: 'contact', prefix: 'contact' },
    { division: 'company', prefix: 'company' },
  ].forEach(({ division, prefix }) => {
    const btn = document.getElementById(`${prefix}-mobile-menu-btn`);
    if (btn) {
      btn.addEventListener('click', () => {
        setMobileMenu(division, !mobileMenuState[division]);
      });
    }

    document.querySelectorAll(`[data-close-mobile="${division}"]`).forEach((el) => {
      el.addEventListener('click', () => setMobileMenu(division, false));
    });
  });
}

// ---------------------------------------------------------------------------
// Unified Header Dropdowns (Services & Pricing) & Mobile Accordions
// ---------------------------------------------------------------------------
const HEADER_DROPDOWN_TYPES = [
  { type: 'services', state: servicesDropdownState },
  { type: 'pricing', state: pricingDropdownState },
];

function setHeaderDropdown(type, division, open) {
  const entry = HEADER_DROPDOWN_TYPES.find((item) => item.type === type);
  if (!entry) return;
  entry.state[division] = open;

  const toggle = document.querySelector(`[data-${type}-toggle="${division}"]`);
  const menu = document.querySelector(`[data-${type}-menu="${division}"]`);
  if (!toggle || !menu) return;

  menu.classList.toggle('hidden', !open);
  toggle.setAttribute('aria-expanded', String(open));

  const chevron = toggle.querySelector(`[data-${type}-chevron]`);
  if (chevron) {
    chevron.classList.toggle('rotate-180', open);
  }

  const activeTextClass = division === 'medical' ? 'text-[#003B71]' : 'text-[#C5A059]';
  toggle.classList.toggle(activeTextClass, open);

  if (smartHeaderControllers[division]) {
    smartHeaderControllers[division].applyStyles();
  }
}

function closeAllServicesDropdowns(exceptType = '', exceptDivision = '') {
  HEADER_DROPDOWN_TYPES.forEach(({ type, state }) => {
    ['legal', 'medical', 'contact', 'company'].forEach((division) => {
      if ((type !== exceptType || division !== exceptDivision) && state[division]) {
        setHeaderDropdown(type, division, false);
      }
    });
  });
}

function initServicesDropdowns() {
  const divisions = ['legal', 'medical', 'contact', 'company'];

  HEADER_DROPDOWN_TYPES.forEach(({ type, state }) => {
    divisions.forEach((division) => {
      const toggle = document.querySelector(`[data-${type}-toggle="${division}"]`);
      if (toggle) {
        toggle.addEventListener('click', (event) => {
          event.stopPropagation();
          const nextOpen = !state[division];
          closeAllServicesDropdowns(type, division);
          setHeaderDropdown(type, division, nextOpen);
        });
      }

      const mobileToggle = document.querySelector(`[data-mobile-${type}-toggle="${division}"]`);
      const mobilePanel = document.querySelector(`[data-mobile-${type}-panel="${division}"]`);
      if (mobileToggle && mobilePanel) {
        mobileToggle.addEventListener('click', () => {
          const isExpanded = mobileToggle.getAttribute('aria-expanded') === 'true';
          const nextExpanded = !isExpanded;
          mobileToggle.setAttribute('aria-expanded', String(nextExpanded));
          mobilePanel.classList.toggle('hidden', !nextExpanded);
          const chevron = mobileToggle.querySelector(`[data-mobile-${type}-chevron]`);
          if (chevron) {
            chevron.classList.toggle('rotate-180', nextExpanded);
          }
        });
      }
    });

    document.querySelectorAll(`[data-close-${type}]`).forEach((item) => {
      item.addEventListener('click', () => {
        closeAllServicesDropdowns();
      });
    });
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (
      !(target instanceof Element) ||
      (!target.closest('[data-services-dropdown]') && !target.closest('[data-pricing-dropdown]'))
    ) {
      closeAllServicesDropdowns();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    let openEntry = null;
    for (const { type, state } of HEADER_DROPDOWN_TYPES) {
      const openDivision = divisions.find((division) => state[division]);
      if (openDivision) {
        openEntry = { type, division: openDivision };
        break;
      }
    }
    if (!openEntry) return;
    closeAllServicesDropdowns();
    const trigger = document.querySelector(
      `[data-${openEntry.type}-toggle="${openEntry.division}"]`
    );
    if (trigger instanceof HTMLElement) {
      trigger.focus();
    }
  });
}

const DIVISION_FADE_CONFIG = {
  legal: {
    heroId: 'home',
    fadeSelector: '#view-legal [data-main-fade]',
    scrollContentSelector: '#view-legal [data-hero-scroll-content]',
  },
  medical: {
    heroId: 'pharm-home',
    fadeSelector: '#view-medical [data-pharm-fade]',
    scrollContentSelector: '#view-medical [data-pharm-scroll-backdrop]',
  },
};

function replayDivisionFade(division) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const config = DIVISION_FADE_CONFIG[division];
  if (!config) return;

  const heroContent = document.querySelector(config.scrollContentSelector);
  if (heroContent instanceof HTMLElement) {
    heroContent.style.opacity = '';
    heroContent.style.transform = '';
  }

  document.querySelectorAll(config.fadeSelector).forEach((el) => {
    if (!(el instanceof HTMLElement)) return;
    el.style.animation = 'none';
    // Trigger reflow to restart the CSS fade keyframes cleanly
    void el.offsetWidth;
    el.style.animation = '';
  });
}

function initMainPageFadeEffect() {
  const entries = Object.entries(DIVISION_FADE_CONFIG)
    .map(([division, config]) => ({
      division,
      heroSection: document.getElementById(config.heroId),
      heroContent: document.querySelector(config.scrollContentSelector),
    }))
    .filter((entry) => entry.heroSection && entry.heroContent instanceof HTMLElement);

  if (entries.length === 0) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let rafId = 0;

  function applyScrollFade() {
    rafId = 0;
    const scrollY = Math.max(0, window.scrollY);

    entries.forEach(({ division, heroSection, heroContent }) => {
      if (!(heroContent instanceof HTMLElement) || !heroSection) return;

      if (activeDivision !== division || reducedMotion.matches) {
        heroContent.style.opacity = '';
        heroContent.style.transform = '';
        return;
      }

      const heroHeight = heroSection.offsetHeight || 600;
      const progress = Math.min(1, scrollY / (heroHeight * 0.85));

      if (progress <= 0.005) {
        heroContent.style.opacity = '';
        heroContent.style.transform = '';
        return;
      }

      const easedOpacity = Math.max(0.12, 1 - progress * 0.88);
      const translateY = progress * 30;
      heroContent.style.opacity = easedOpacity.toFixed(3);
      heroContent.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0)`;
    });
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!rafId) {
        rafId = requestAnimationFrame(applyScrollFade);
      }
    },
    { passive: true }
  );

  applyScrollFade();
}

// ---------------------------------------------------------------------------
// Division Switcher & Hash Navigation
// ---------------------------------------------------------------------------
function setDivision(division, options = {}) {
  const { updateHash = false, scrollToTop = false, scrollTarget = '' } = options;
  const previousDivision = activeDivision;
  activeDivision = division;

  const legalView = document.getElementById('view-legal');
  const medicalView = document.getElementById('view-medical');
  const contactView = document.getElementById('view-contact');
  const companyView = document.getElementById('view-company');

  if (legalView) legalView.classList.toggle('hidden', division !== 'legal');
  if (medicalView) medicalView.classList.toggle('hidden', division !== 'medical');
  if (contactView) contactView.classList.toggle('hidden', division !== 'contact');
  if (companyView) companyView.classList.toggle('hidden', division !== 'company');

  closeAllServicesDropdowns();
  setMobileMenu('legal', false);
  setMobileMenu('medical', false);
  setMobileMenu('contact', false);
  setMobileMenu('company', false);

  if (
    (division === 'legal' || division === 'medical') &&
    previousDivision !== division &&
    !scrollTarget
  ) {
    replayDivisionFade(division);
  }

  if (updateHash) {
    if (scrollTarget) {
      window.location.hash = `#${scrollTarget}`;
    } else if (division === 'medical') {
      window.location.hash = '#pharmacare';
    } else if (division === 'contact') {
      window.location.hash = '#contact';
    } else if (division === 'company') {
      window.location.hash = '#company-profile';
    } else {
      window.location.hash = '#home';
    }
  }

  if (scrollTarget) {
    requestAnimationFrame(() => {
      const targetEl = document.getElementById(scrollTarget);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  } else if (scrollToTop) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  requestAnimationFrame(() => {
    if (smartHeaderControllers[division]) {
      smartHeaderControllers[division].reset();
    }
  });
}

function getDivisionFromHash() {
  const hash = window.location.hash.toLowerCase();
  if (hash.includes('company') || hash.includes('profile') || hash.includes('about') || hash.includes('faq')) {
    return 'company';
  }
  if (hash.includes('contact')) {
    return 'contact';
  }
  if (hash.includes('medical') || hash.includes('pharm')) {
    return 'medical';
  }
  return 'legal';
}

// ---------------------------------------------------------------------------
// Local Storage Helper for Scheduled Calendar Runs
// ---------------------------------------------------------------------------
function loadSavedBookings(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedBookings(storageKey, items) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    // Storage unavailable in restricted browser contexts
  }
}

// ---------------------------------------------------------------------------
// Reusable Dynamic Booking Calendar & Dispatch Controller (Legal + Pharmacare)
// ---------------------------------------------------------------------------
function buildSummaryFragment(parts) {
  const frag = document.createDocumentFragment();
  parts.forEach((part) => {
    if (part.bold) {
      const strong = document.createElement('strong');
      if (part.className) strong.className = part.className;
      strong.textContent = part.text;
      frag.appendChild(strong);
    } else {
      frag.appendChild(document.createTextNode(part.text));
    }
  });
  return frag;
}

function initBookingFlow(config) {
  const {
    prefix,
    theme,
    storageKey,
    timeSlots,
    errorPrompt,
    copyConfirmationText,
    icsFilePrefix,
    getPrimaryLabel,
    getSecondaryLabel,
    getRateSummary,
    getOrganizationLabel,
    getLocationSummary,
    onDateOrTimeChange,
    buildEmailPayload,
    buildClipboardText,
    buildNotificationPayload,
    buildSmsText,
  } = config;

  const isLegalTheme = theme === 'legal';

  const form = document.getElementById(`${prefix}-booking-form`);
  const monthLabel = document.getElementById(`${prefix}-current-month`);
  const selectedDateLabel = document.getElementById(`${prefix}-selected-date-label`);
  const dayNoteLabel = document.getElementById(`${prefix}-calendar-day-note`);
  const prevBtn = document.getElementById(`${prefix}-prev-month`);
  const nextBtn = document.getElementById(`${prefix}-next-month`);
  const calendarGrid = document.getElementById(`${prefix}-calendar-grid`);
  const timeGrid = document.getElementById(`${prefix}-time-grid`);
  const summaryBox = document.getElementById(`${prefix}-summary-box`);
  const summaryText = document.getElementById(`${prefix}-summary-text`);
  const copyInlineBtn = document.getElementById(`${prefix}-copy-inline`);
  const icsInlineBtn = document.getElementById(`${prefix}-ics-inline`);
  const successAlert = document.getElementById(`${prefix}-submit-success`);
  const successTitle = document.getElementById(`${prefix}-success-title`);
  const successDetail = document.getElementById(`${prefix}-success-detail`);
  const emailFallbackLink = document.getElementById(`${prefix}-email-fallback`);
  const smsFallbackLink = document.getElementById(`${prefix}-sms-fallback`);
  const copySuccessBtn = document.getElementById(`${prefix}-copy-success`);
  const icsSuccessBtn = document.getElementById(`${prefix}-ics-success`);
  const submitBtn = document.getElementById(`${prefix}-submit-btn`);
  const scheduledList = document.getElementById(`${prefix}-scheduled-list`);
  const scheduledCount = document.getElementById(`${prefix}-scheduled-count`);

  if (!form || !calendarGrid || !timeGrid) return;

  const today = startOfDay(new Date());
  const todayKey = toDateKey(today);

  let monthOffset = 0;
  let selectedDateKey = todayKey;
  let selectedSlot = null;
  let showTimeError = false;
  let copyTimer = null;
  let isSubmitting = false;
  let savedBookings = loadSavedBookings(storageKey);

  function getDisplayedYearMonth() {
    const d = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  }

  function getSelectedDateObj() {
    return parseDateKey(selectedDateKey);
  }

  function jumpToDate(targetDate) {
    const clean = startOfDay(targetDate);
    if (clean < today) return;

    const monthsDiff =
      (clean.getFullYear() - today.getFullYear()) * 12 + (clean.getMonth() - today.getMonth());
    monthOffset = Math.max(0, Math.min(MAX_CALENDAR_MONTHS_AHEAD, monthsDiff));
    selectedDateKey = toDateKey(clean);
    showTimeError = false;

    if (onDateOrTimeChange) {
      onDateOrTimeChange({ date: clean, slot: selectedSlot });
    }

    renderCalendar();
    renderTimeSlots();
    updateSummary();
  }

  function renderCalendar() {
    const { year, month } = getDisplayedYearMonth();
    const selectedDateObj = getSelectedDateObj();

    if (monthLabel) {
      monthLabel.textContent = `${MONTH_FULL_NAMES[month]} ${year}`;
    }
    if (selectedDateLabel) {
      selectedDateLabel.textContent = formatShortDate(selectedDateObj);
    }
    if (dayNoteLabel) {
      if (isWeekendDate(selectedDateObj)) {
        dayNoteLabel.textContent = isLegalTheme ? 'Weekend (+$50 tier)' : 'Weekend route';
      } else if (selectedDateKey === todayKey) {
        dayNoteLabel.textContent = 'Same-day available';
      } else {
        dayNoteLabel.textContent = 'Standard weekday';
      }
    }

    if (prevBtn) prevBtn.disabled = monthOffset <= 0;
    if (nextBtn) nextBtn.disabled = monthOffset >= MAX_CALENDAR_MONTHS_AHEAD;

    const bookedDateKeys = new Set(savedBookings.map((b) => b.dateKey));

    calendarGrid.textContent = '';

    const firstOfMonth = new Date(year, month, 1);
    const firstWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

    const dayClass = isLegalTheme ? 'calendar-day-legal' : 'calendar-day';

    for (let cellIdx = 0; cellIdx < totalCells; cellIdx += 1) {
      let cellDate;
      let inCurrentMonth = true;

      if (cellIdx < firstWeekday) {
        const dayNum = daysInPrevMonth - (firstWeekday - 1 - cellIdx);
        cellDate = new Date(year, month - 1, dayNum);
        inCurrentMonth = false;
      } else if (cellIdx >= firstWeekday + daysInMonth) {
        const dayNum = cellIdx - (firstWeekday + daysInMonth) + 1;
        cellDate = new Date(year, month + 1, dayNum);
        inCurrentMonth = false;
      } else {
        const dayNum = cellIdx - firstWeekday + 1;
        cellDate = new Date(year, month, dayNum);
      }

      const key = toDateKey(cellDate);
      const isPast = cellDate < today;
      const isDisabled = isPast || !inCurrentMonth;
      const isSelected = key === selectedDateKey && !isDisabled;
      const isTodayCell = key === todayKey && inCurrentMonth;
      const hasBooking = bookedDateKeys.has(key) && inCurrentMonth;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = isDisabled;
      btn.dataset.dateKey = key;
      btn.setAttribute('aria-label', formatLongDate(cellDate));
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.className = `${dayClass}${isDisabled ? ' disabled' : ''}${isTodayCell ? ' today' : ''}${
        isSelected ? ' active' : ''
      }`;
      btn.textContent = String(cellDate.getDate());

      if (hasBooking) {
        const dot = document.createElement('span');
        dot.className = 'calendar-day-dot';
        dot.style.backgroundColor = isSelected
          ? isLegalTheme
            ? '#121212'
            : '#ffffff'
          : isLegalTheme
            ? '#C5A059'
            : '#003B71';
        btn.appendChild(dot);
      }

      if (!isDisabled) {
        btn.addEventListener('click', () => {
          selectedDateKey = key;
          showTimeError = false;
          if (onDateOrTimeChange) {
            onDateOrTimeChange({ date: cellDate, slot: selectedSlot });
          }
          renderCalendar();
          renderTimeSlots();
          updateSummary();
        });
      }

      calendarGrid.appendChild(btn);
    }
  }

  function renderTimeSlots() {
    timeGrid.textContent = '';

    timeSlots.forEach((slot) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = selectedSlot && selectedSlot.label === slot.label;

      if (isLegalTheme) {
        btn.className = isActive
          ? 'w-full border text-left px-3.5 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between border-[#C5A059] bg-[#C5A059]/15 text-[#E2C889] font-semibold tabular-nums'
          : 'w-full border text-left px-3.5 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between bg-[#121212] border-gray-800 text-gray-300 hover:border-[#C5A059]/70 hover:text-white tabular-nums';
      } else {
        btn.className = isActive
          ? 'w-full border text-left px-3.5 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between border-[#003B71] bg-blue-50 text-[#003B71] font-semibold tabular-nums'
          : 'w-full border text-left px-3.5 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between bg-white border-gray-200 text-gray-700 hover:border-[#003B71] tabular-nums';
      }

      const labelSpan = document.createElement('span');
      labelSpan.textContent = slot.label;
      btn.appendChild(labelSpan);

      if (isActive) {
        const checkSpan = document.createElement('span');
        checkSpan.className = isLegalTheme ? 'text-[#C5A059]' : 'text-[#003B71]';
        checkSpan.textContent = '✓';
        btn.appendChild(checkSpan);
      }

      btn.addEventListener('click', () => {
        selectedSlot = slot;
        showTimeError = false;
        if (onDateOrTimeChange) {
          onDateOrTimeChange({ date: getSelectedDateObj(), slot: selectedSlot });
        }
        renderTimeSlots();
        updateSummary();
      });

      timeGrid.appendChild(btn);
    });
  }

  function renderScheduledBookings() {
    if (!scheduledList || !scheduledCount) return;

    const upcoming = savedBookings
      .slice()
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey) || a.hour - b.hour);

    scheduledCount.textContent = `${upcoming.length} booked`;
    scheduledList.textContent = '';

    if (upcoming.length === 0) {
      const empty = document.createElement('p');
      empty.className = isLegalTheme ? 'text-gray-500 text-xs leading-relaxed' : 'text-gray-500 text-xs leading-relaxed';
      empty.textContent = isLegalTheme
        ? 'No legal bookings scheduled yet. Choose a date and dispatch window above to reserve a run.'
        : 'No medical bookings scheduled yet. Choose a date and clinical window above to reserve a run.';
      scheduledList.appendChild(empty);
      return;
    }

    upcoming.forEach((item) => {
      const card = document.createElement('div');
      card.className = isLegalTheme
        ? 'p-3 rounded-lg bg-[#121212] border border-gray-800 space-y-1.5'
        : 'p-3 rounded-lg bg-gray-50 border border-gray-200 space-y-1.5';

      const headerRow = document.createElement('div');
      headerRow.className = 'flex items-center justify-between gap-2';

      const dateEl = document.createElement('button');
      dateEl.type = 'button';
      dateEl.className = isLegalTheme
        ? 'text-xs font-semibold text-[#E2C889] hover:underline text-left cursor-pointer tabular-nums'
        : 'text-xs font-semibold text-[#003B71] hover:underline text-left cursor-pointer tabular-nums';
      dateEl.textContent = `${formatShortDate(parseDateKey(item.dateKey))} · ${item.timeLabel}`;
      dateEl.addEventListener('click', () => {
        jumpToDate(parseDateKey(item.dateKey));
      });
      headerRow.appendChild(dateEl);

      if (item.rateSummary) {
        const rateEl = document.createElement('span');
        rateEl.className = isLegalTheme
          ? 'text-xs font-semibold text-white tabular-nums shrink-0'
          : 'text-xs font-semibold text-gray-800 tabular-nums shrink-0';
        rateEl.textContent = item.rateSummary;
        headerRow.appendChild(rateEl);
      }

      card.appendChild(headerRow);

      const serviceEl = document.createElement('div');
      serviceEl.className = isLegalTheme ? 'text-xs text-gray-200 font-medium' : 'text-xs text-gray-800 font-medium';
      serviceEl.textContent = item.service;
      card.appendChild(serviceEl);

      if (item.organization) {
        const orgEl = document.createElement('div');
        orgEl.className = isLegalTheme ? 'text-[11px] text-gray-400' : 'text-[11px] text-gray-500';
        orgEl.textContent = item.organization;
        card.appendChild(orgEl);
      }

      const actionsRow = document.createElement('div');
      actionsRow.className = 'flex items-center gap-3 pt-1 text-[11px]';

      const icsBtn = document.createElement('button');
      icsBtn.type = 'button';
      icsBtn.className = isLegalTheme
        ? 'text-[#C5A059] hover:text-[#E2C889] font-medium underline cursor-pointer'
        : 'text-[#003B71] hover:text-black font-medium underline cursor-pointer';
      icsBtn.textContent = 'Download .ics';
      icsBtn.addEventListener('click', () => {
        downloadIcsFile({
          filename: `${icsFilePrefix}-${item.dateKey}.ics`,
          title: `${item.service}${item.organization ? ` — ${item.organization}` : ''}`,
          dateKey: item.dateKey,
          hour: item.hour,
          minute: item.minute,
          location: item.location || 'Calgary, AB',
          description: item.clipboardText || item.service,
        });
      });
      actionsRow.appendChild(icsBtn);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = isLegalTheme
        ? 'text-gray-500 hover:text-red-400 cursor-pointer'
        : 'text-gray-500 hover:text-red-600 cursor-pointer';
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => {
        savedBookings = savedBookings.filter((b) => b.id !== item.id);
        persistSavedBookings(storageKey, savedBookings);
        renderScheduledBookings();
        renderCalendar();
      });
      actionsRow.appendChild(removeBtn);

      card.appendChild(actionsRow);
      scheduledList.appendChild(card);
    });
  }

  function updateSummary() {
    if (!summaryBox || !summaryText) return;

    const selectedDateLong = formatLongDate(getSelectedDateObj());
    const rateSummary = getRateSummary ? getRateSummary() : '';

    summaryBox.classList.remove(
      'border-red-500',
      'bg-red-50',
      'bg-red-950/40',
      'text-red-700',
      'text-red-200',
      'border-[#003B71]',
      'bg-blue-50',
      'text-blue-900',
      'border-[#C5A059]',
      'bg-[#C5A059]/10',
      'text-gray-100',
      'border-gray-300',
      'border-gray-700',
      'bg-gray-50',
      'bg-[#121212]',
      'text-gray-600',
      'text-gray-300'
    );

    summaryText.textContent = '';

    if (showTimeError) {
      if (isLegalTheme) {
        summaryBox.classList.add('border-red-500', 'bg-red-950/40', 'text-red-200');
      } else {
        summaryBox.classList.add('border-red-500', 'bg-red-50', 'text-red-700');
      }
      summaryText.appendChild(
        buildSummaryFragment([
          {
            text: errorPrompt,
            bold: true,
            className: isLegalTheme ? 'text-red-200' : 'text-red-700',
          },
        ])
      );
      if (copyInlineBtn) copyInlineBtn.classList.add('hidden');
      if (icsInlineBtn) icsInlineBtn.classList.add('hidden');
    } else if (selectedDateKey && selectedSlot) {
      if (isLegalTheme) {
        summaryBox.classList.add('border-[#C5A059]', 'bg-[#C5A059]/10', 'text-gray-100');
      } else {
        summaryBox.classList.add('border-[#003B71]', 'bg-blue-50', 'text-blue-900');
      }

      const parts = [
        {
          text: 'Dispatch Ready: ',
          bold: true,
          className: isLegalTheme ? 'text-[#E2C889]' : 'text-[#003B71]',
        },
        { text: getPrimaryLabel(), bold: true },
        { text: ` (${getSecondaryLabel()}) on ` },
        { text: selectedDateLong, bold: true },
        { text: ' at ' },
        { text: selectedSlot.label, bold: true },
      ];

      if (rateSummary) {
        parts.push({ text: ' · Est. ' });
        parts.push({
          text: rateSummary,
          bold: true,
          className: isLegalTheme ? 'text-[#E2C889] tabular-nums' : 'text-[#003B71] tabular-nums',
        });
      }

      parts.push({ text: '.' });
      summaryText.appendChild(buildSummaryFragment(parts));

      if (copyInlineBtn) copyInlineBtn.classList.remove('hidden');
      if (icsInlineBtn) icsInlineBtn.classList.remove('hidden');
    } else {
      if (isLegalTheme) {
        summaryBox.classList.add('border-gray-700', 'bg-[#121212]', 'text-gray-300');
      } else {
        summaryBox.classList.add('border-gray-300', 'bg-gray-50', 'text-gray-600');
      }
      summaryText.appendChild(
        buildSummaryFragment([
          { text: 'Selected Date: ' },
          { text: selectedDateLong, bold: true },
          { text: ' — pick a dispatch window on the left to complete your schedule.' },
        ])
      );
      if (copyInlineBtn) copyInlineBtn.classList.add('hidden');
      if (icsInlineBtn) icsInlineBtn.classList.add('hidden');
    }
  }

  function exportCurrentSelectionIcs() {
    if (!selectedSlot) {
      showTimeError = true;
      updateSummary();
      return;
    }
    const selectedDateLong = formatLongDate(getSelectedDateObj());
    const clipboardText = buildClipboardText({
      selectedDate: selectedDateLong,
      selectedTime: selectedSlot.label,
    });
    const org = getOrganizationLabel ? getOrganizationLabel() : '';
    const location = getLocationSummary ? getLocationSummary() : 'Calgary, AB';

    downloadIcsFile({
      filename: `${icsFilePrefix}-${selectedDateKey}.ics`,
      title: `${getPrimaryLabel()}${org ? ` — ${org}` : ''}`,
      dateKey: selectedDateKey,
      hour: selectedSlot.hour,
      minute: selectedSlot.minute,
      location,
      description: clipboardText,
    });
  }

  function copyDispatchText() {
    const selectedDateLong = formatLongDate(getSelectedDateObj());
    const text = buildClipboardText({
      selectedDate: selectedDateLong,
      selectedTime: selectedSlot ? selectedSlot.label : '',
    });
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }

    if (copyInlineBtn) {
      copyInlineBtn.textContent = copyConfirmationText;
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyInlineBtn.textContent = 'Copy Request';
      }, 3000);
    }
  }

  // Month Navigation
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (monthOffset > 0) {
        monthOffset -= 1;
        renderCalendar();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (monthOffset < MAX_CALENDAR_MONTHS_AHEAD) {
        monthOffset += 1;
        renderCalendar();
      }
    });
  }

  // Quick Date Shortcuts
  document.querySelectorAll(`[data-calendar-prefix="${prefix}"][data-quick-date]`).forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-quick-date');
      if (mode === 'today') {
        jumpToDate(today);
      } else if (mode === 'tomorrow') {
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        jumpToDate(tomorrow);
      } else if (mode === 'next-weekday') {
        jumpToDate(getNextWeekday(today));
      }
    });
  });

  // Form Controls Updating Live Summary
  form.querySelectorAll('select, input[type="checkbox"]').forEach((control) => {
    control.addEventListener('change', updateSummary);
  });

  if (copyInlineBtn) copyInlineBtn.addEventListener('click', copyDispatchText);
  if (copySuccessBtn) copySuccessBtn.addEventListener('click', copyDispatchText);
  if (icsInlineBtn) icsInlineBtn.addEventListener('click', exportCurrentSelectionIcs);
  if (icsSuccessBtn) icsSuccessBtn.addEventListener('click', exportCurrentSelectionIcs);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (!selectedSlot) {
      showTimeError = true;
      updateSummary();
      summaryBox?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    isSubmitting = true;
    const defaultSubmitText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending Email & SMS Dispatch Alert...';
    }

    try {
      const selectedDateLong = formatLongDate(getSelectedDateObj());
      const clipboardText = buildClipboardText({
        selectedDate: selectedDateLong,
        selectedTime: selectedSlot.label,
      });

      // Save booking to local calendar schedule
      const bookingRecord = {
        id: `${prefix}-${Date.now()}`,
        dateKey: selectedDateKey,
        timeLabel: selectedSlot.label,
        hour: selectedSlot.hour,
        minute: selectedSlot.minute,
        service: getPrimaryLabel(),
        organization: getOrganizationLabel ? getOrganizationLabel() : '',
        location: getLocationSummary ? getLocationSummary() : 'Calgary, AB',
        rateSummary: getRateSummary ? getRateSummary() : '',
        clipboardText,
      };

      savedBookings.push(bookingRecord);
      persistSavedBookings(storageKey, savedBookings);
      renderScheduledBookings();
      renderCalendar();

      const { subject, body } = buildEmailPayload({
        selectedDate: selectedDateLong,
        selectedTime: selectedSlot.label,
      });
      const mailtoLink = `mailto:${DISPATCH_EMAIL}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(body)}`;
      const smsMessage = buildSmsText
        ? buildSmsText({
            selectedDate: selectedDateLong,
            selectedTime: selectedSlot.label,
          })
        : clipboardText.slice(0, 480);
      const smsLink = `sms:${DISPATCH_PHONE}?&body=${encodeURIComponent(smsMessage)}`;

      let bookingRef = '';
      let emailMode = 'not_configured';
      let smsMode = 'not_configured';
      let serverError = '';

      if (buildNotificationPayload) {
        try {
          const payload = buildNotificationPayload({
            selectedDate: selectedDateLong,
            selectedTime: selectedSlot.label,
          });
          const response = await fetch('/api/bookings/notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await response.json().catch(() => null);

          if (response.ok && data && data.ok) {
            bookingRef = typeof data.bookingRef === 'string' ? data.bookingRef : '';
            emailMode = data.email?.mode || 'not_configured';
            smsMode = data.sms?.mode || 'not_configured';
          } else if (data && typeof data.error === 'string') {
            serverError = data.error;
          }
        } catch {
          serverError = 'Could not reach the dispatch notification server.';
        }
      }

      const emailSent = emailMode === 'sent';
      const smsSent = smsMode === 'sent';
      const refTag = bookingRef ? ` (${bookingRef})` : '';
      const divisionWord = isLegalTheme ? 'Legal' : 'Medical';

      if (emailFallbackLink) {
        emailFallbackLink.setAttribute('href', mailtoLink);
        emailFallbackLink.classList.toggle('hidden', emailSent);
      }
      if (smsFallbackLink) {
        smsFallbackLink.setAttribute('href', smsLink);
        smsFallbackLink.classList.toggle('hidden', smsSent);
      }

      if (successTitle && successDetail) {
        if (emailSent && smsSent) {
          successTitle.textContent = `${divisionWord} booking confirmed${refTag} — Email & SMS notifications sent.`;
          successDetail.textContent =
            'Dispatch has been automatically alerted via email (guardianexpresscourier.service@gmail.com) and SMS text message (587-439-5001).';
        } else if (emailSent && !smsSent) {
          successTitle.textContent = `${divisionWord} booking confirmed${refTag} — Dispatch email sent.`;
          successDetail.textContent =
            'Email alert was delivered automatically. Automated SMS text alerts are not active yet — use "Send SMS Text (587-439-5001)" below if you also want to text dispatch immediately.';
        } else if (!emailSent && smsSent) {
          successTitle.textContent = `${divisionWord} booking confirmed${refTag} — Dispatch SMS text sent.`;
          successDetail.textContent =
            'SMS alert was delivered to 587-439-5001 automatically. Automated email alerts are not active yet — use "Send Dispatch Email" below to send the full email summary.';
        } else {
          successTitle.textContent = `${divisionWord} booking added to calendar${refTag}.`;
          successDetail.textContent = serverError
            ? `${serverError} Use the Send Dispatch Email or Send SMS Text buttons below to notify dispatch directly.`
            : 'Automated server email & SMS alerts activate once SMTP and Twilio secrets are added. Use the quick Send Dispatch Email and Send SMS Text (587-439-5001) buttons below right now.';
        }
      }

      if (successAlert) {
        successAlert.classList.remove('hidden');
        successAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultSubmitText;
      }
      isSubmitting = false;
    }
  });

  renderCalendar();
  renderTimeSlots();
  renderScheduledBookings();
  updateSummary();
}

function getInputValue(id) {
  const el = document.getElementById(id);
  return el && 'value' in el ? String(el.value).trim() : '';
}

function isChecked(id) {
  const el = document.getElementById(id);
  return Boolean(el && 'checked' in el && el.checked);
}

// ---------------------------------------------------------------------------
// Legal Rate Calculator
// ---------------------------------------------------------------------------
function computeLegalEstimate() {
  const serviceSelect = document.getElementById('legal-service');
  const urgencySelect = document.getElementById('legal-urgency');
  const rateOutput = document.getElementById('legal-rate-estimate');

  if (!serviceSelect || !urgencySelect) return '';

  const selectedServiceOption = serviceSelect.options[serviceSelect.selectedIndex];
  const selectedUrgencyOption = urgencySelect.options[urgencySelect.selectedIndex];

  const baseRaw = selectedServiceOption?.getAttribute('data-price') || '0';
  const surcharge = Number(selectedUrgencyOption?.getAttribute('data-surcharge') || '0');
  const addon4th = isChecked('legal-addon-4th') ? 35 : 0;
  const addonPerson = isChecked('legal-addon-person') ? 45 : 0;
  const addonChequeClient = isChecked('legal-addon-cheque-client') ? 30 : 0;

  let displayText = '';
  if (baseRaw === 'call') {
    const extras = surcharge + addon4th + addonPerson + addonChequeClient;
    displayText = extras > 0 ? `Call for Rate (+$${extras})` : 'Call for Rate';
  } else {
    const total = Number(baseRaw) + surcharge + addon4th + addonPerson + addonChequeClient;
    displayText = `$${total}`;
  }

  if (rateOutput) {
    rateOutput.textContent = displayText;
  }
  return displayText;
}

function getLegalAddonLabels() {
  const addons = [];
  if (isChecked('legal-addon-4th')) addons.push('4th Attempt (+$35)');
  if (isChecked('legal-addon-person')) addons.push('Additional Person, Same Address (+$45)');
  if (isChecked('legal-addon-cheque-client')) addons.push('Different Client Deposit, Same Bank (+$30)');
  return addons;
}

// ---------------------------------------------------------------------------
// Contact Us Page Copy & Inquiry Form
// ---------------------------------------------------------------------------
function copyTextSafe(text) {
  const fallbackCopy = () => {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(fallbackCopy);
  }
  fallbackCopy();
  return Promise.resolve();
}

function initContactPage() {
  // Quick Copy Buttons (Address, Phone, Email)
  document.querySelectorAll('[data-copy-value]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.getAttribute('data-copy-value') || '';
      const defaultLabel = btn.getAttribute('data-copy-label') || 'Copy';
      if (!value) return;
      copyTextSafe(value)
        .then(() => {
          btn.textContent = 'Copied ✓';
          setTimeout(() => {
            btn.textContent = defaultLabel;
          }, 1800);
        })
        .catch(() => {});
    });
  });

  const form = document.getElementById('contact-inquiry-form');
  const feedbackEl = document.getElementById('contact-form-feedback');
  const feedbackTextEl = document.getElementById('contact-form-feedback-text');
  const copyBtn = document.getElementById('contact-copy-inquiry');

  function buildContactText() {
    const division = getInputValue('contact-division') || 'General Inquiry';
    const name = getInputValue('contact-name') || 'Not provided';
    const org = getInputValue('contact-org') || 'Not provided';
    const phone = getInputValue('contact-phone') || 'Not provided';
    const email = getInputValue('contact-email') || 'Not provided';
    const message = getInputValue('contact-message') || 'No message entered.';

    return `GUARDIAN EXPRESS COURIER CORP. — CONTACT INQUIRY
Department: ${division}
Name: ${name}
Organization: ${org}
Phone: ${phone}
Email: ${email}

Message:
${message}`;
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const division = getInputValue('contact-division') || 'General Inquiry';
      const name = getInputValue('contact-name') || 'Client';
      const subject = `GUARDIAN EXPRESS CONTACT (${division}) — ${name}`;
      const body = buildContactText();

      window.location.href = `mailto:${DISPATCH_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      if (feedbackEl && feedbackTextEl) {
        feedbackTextEl.textContent =
          'Email drafted to guardianexpresscourier.service@gmail.com. Review and send in your email client, or copy the message using the button below.';
        feedbackEl.classList.remove('hidden');
      }
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const text = buildContactText();
      copyTextSafe(text)
        .then(() => {
          copyBtn.textContent = 'Copied ✓';
          if (feedbackEl && feedbackTextEl) {
            feedbackTextEl.textContent =
              'Inquiry details copied to clipboard. You can paste and send to guardianexpresscourier.service@gmail.com.';
            feedbackEl.classList.remove('hidden');
          }
          setTimeout(() => {
            copyBtn.textContent = 'Copy Inquiry Text';
          }, 2000);
        })
        .catch(() => {});
    });
  }
}

// ---------------------------------------------------------------------------
// Company Profile Interactive FAQ Accordions & Category Filter
// ---------------------------------------------------------------------------
function initCompanyProfilePage() {
  const companyView = document.getElementById('view-company');
  if (!companyView) return;

  const filterButtons = Array.from(companyView.querySelectorAll('[data-faq-filter]'));
  const faqGroups = Array.from(companyView.querySelectorAll('[data-faq-group]'));
  const toggleButtons = Array.from(companyView.querySelectorAll('[data-faq-toggle]'));
  const toggleAllBtn = document.getElementById('faq-toggle-all-btn');

  function setFaqItemOpen(btn, isOpen) {
    const item = btn.closest('.faq-item');
    const panel = item ? item.querySelector('.faq-panel') : null;
    const chevron = btn.querySelector('.faq-chevron');

    btn.setAttribute('aria-expanded', String(isOpen));
    if (panel) panel.classList.toggle('hidden', !isOpen);
    if (chevron) chevron.classList.toggle('rotate-180', isOpen);
  }

  function syncToggleAllLabel() {
    if (!toggleAllBtn) return;
    const visibleToggles = toggleButtons.filter((btn) => {
      const group = btn.closest('[data-faq-group]');
      return !group || !group.classList.contains('hidden');
    });
    const allOpen =
      visibleToggles.length > 0 &&
      visibleToggles.every((btn) => btn.getAttribute('aria-expanded') === 'true');
    toggleAllBtn.textContent = allOpen ? 'Collapse All Answers' : 'Expand All Answers';
  }

  toggleButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const isCurrentlyOpen = btn.getAttribute('aria-expanded') === 'true';
      setFaqItemOpen(btn, !isCurrentlyOpen);
      syncToggleAllLabel();
    });
  });

  if (toggleAllBtn) {
    toggleAllBtn.addEventListener('click', () => {
      const visibleToggles = toggleButtons.filter((btn) => {
        const group = btn.closest('[data-faq-group]');
        return !group || !group.classList.contains('hidden');
      });
      const shouldOpenAll = !visibleToggles.every(
        (btn) => btn.getAttribute('aria-expanded') === 'true'
      );
      visibleToggles.forEach((btn) => setFaqItemOpen(btn, shouldOpenAll));
      syncToggleAllLabel();
    });
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetFilter = btn.getAttribute('data-faq-filter') || 'all';

      filterButtons.forEach((other) => {
        const isActive = other === btn;
        other.setAttribute('aria-pressed', String(isActive));
        other.classList.toggle('bg-[#C5A059]', isActive);
        other.classList.toggle('text-[#121212]', isActive);
        other.classList.toggle('font-bold', isActive);
        other.classList.toggle('text-gray-300', !isActive);
        other.classList.toggle('font-semibold', !isActive);
      });

      faqGroups.forEach((group) => {
        const groupKey = group.getAttribute('data-faq-group');
        const showGroup = targetFilter === 'all' || groupKey === targetFilter;
        group.classList.toggle('hidden', !showGroup);
      });

      syncToggleAllLabel();
    });
  });

  syncToggleAllLabel();
}

// ---------------------------------------------------------------------------
// Bootstrap Application
// ---------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Smart Headers
  smartHeaderControllers.legal = createSmartHeaderController('legal');
  smartHeaderControllers.medical = createSmartHeaderController('medical');
  smartHeaderControllers.contact = createSmartHeaderController('contact');
  smartHeaderControllers.company = createSmartHeaderController('company');

  window.addEventListener(
    'scroll',
    () => {
      if (smartHeaderControllers.legal) smartHeaderControllers.legal.onScroll();
      if (smartHeaderControllers.medical) smartHeaderControllers.medical.onScroll();
      if (smartHeaderControllers.contact) smartHeaderControllers.contact.onScroll();
      if (smartHeaderControllers.company) smartHeaderControllers.company.onScroll();
    },
    { passive: true }
  );

  // Initialize Mobile Menus, Unified Services Dropdowns & Main Page Fade Effect
  initMobileMenus();
  initServicesDropdowns();
  initMainPageFadeEffect();

  // Initialize Contact Us & Company Profile Page Interactions
  initContactPage();
  initCompanyProfilePage();

  // Initialize Division Switch Buttons
  document.querySelectorAll('[data-switch-division]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-switch-division');
      const scrollTarget = btn.getAttribute('data-scroll-target') || '';
      if (
        target === 'legal' ||
        target === 'medical' ||
        target === 'contact' ||
        target === 'company'
      ) {
        setDivision(target, {
          updateHash: true,
          scrollToTop: !scrollTarget,
          scrollTarget,
        });
      }
    });
  });

  // Initialize Print / PDF Download Buttons
  document.querySelectorAll('[data-print-btn]').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });

  // Sync URL Hash Changes
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.toLowerCase();
    if (hash.includes('company') || hash.includes('profile') || hash.includes('about') || hash.includes('faq')) {
      if (activeDivision !== 'company') setDivision('company');
    } else if (hash.includes('contact')) {
      if (activeDivision !== 'contact') setDivision('contact');
    } else if (hash.includes('medical') || hash.includes('pharm')) {
      if (activeDivision !== 'medical') setDivision('medical');
    } else if (
      hash.includes('legal') ||
      hash.includes('court') ||
      hash.includes('pricing') ||
      hash.includes('booking') ||
      hash.includes('home') ||
      hash === ''
    ) {
      if (activeDivision !== 'legal') setDivision('legal');
    }
  });

  // Set Initial Division from Hash
  setDivision(getDivisionFromHash());

  // Initialize Legal Booking Calendar & Dispatch Form
  computeLegalEstimate();
  initBookingFlow({
    prefix: 'legal',
    theme: 'legal',
    storageKey: 'guardian_legal_bookings_v1',
    timeSlots: LEGAL_TIME_SLOTS,
    errorPrompt: 'Please select a dispatch time window on the calendar before submitting.',
    copyConfirmationText: 'Copied legal dispatch!',
    icsFilePrefix: 'guardian-legal-dispatch',
    getPrimaryLabel: () => getInputValue('legal-service') || 'Process Serving',
    getSecondaryLabel: () => getInputValue('legal-urgency') || 'Standard Business Hours',
    getRateSummary: () => computeLegalEstimate(),
    getOrganizationLabel: () => getInputValue('legal-firm') || getInputValue('legal-name'),
    getLocationSummary: () => {
      const pickup = getInputValue('legal-pickup');
      const delivery = getInputValue('legal-delivery');
      if (pickup && delivery) return `${pickup} -> ${delivery}`;
      return delivery || pickup || 'Calgary, AB';
    },
    onDateOrTimeChange: ({ date, slot }) => {
      const urgencySelect = document.getElementById('legal-urgency');
      if (!urgencySelect) return;
      const isOffHours = isWeekendDate(date) || Boolean(slot && slot.afterHours);
      if (isOffHours && urgencySelect.selectedIndex === 0) {
        urgencySelect.selectedIndex = 1;
      }
      computeLegalEstimate();
    },
    buildEmailPayload: ({ selectedDate, selectedTime }) => {
      const service = getInputValue('legal-service');
      const urgency = getInputValue('legal-urgency');
      const addons = getLegalAddonLabels();
      const estimate = computeLegalEstimate();
      const payment = getInputValue('legal-payment');
      const matter = getInputValue('legal-matter');
      const name = getInputValue('legal-name');
      const firm = getInputValue('legal-firm');
      const email = getInputValue('legal-email');
      const phone = getInputValue('legal-phone');
      const pickup = getInputValue('legal-pickup');
      const delivery = getInputValue('legal-delivery');
      const details = getInputValue('legal-details');

      const subject = `GUARDIAN EXPRESS LEGAL DISPATCH: ${firm || 'Firm Request'} - ${selectedDate}`;

      let body = `GUARDIAN EXPRESS LEGAL COURIER BOOKING\n`;
      body += `======================================\n\n`;
      body += `LEGAL SERVICE & SCHEDULE\n`;
      body += `Service: ${service}\n`;
      body += `Window / Surcharge Tier: ${urgency}\n`;
      if (addons.length > 0) body += `Add-Ons: ${addons.join(', ')}\n`;
      body += `Estimated Rate: ${estimate}\n`;
      body += `Date: ${selectedDate}\n`;
      body += `Time Window: ${selectedTime}\n`;
      body += `Payment: ${payment}\n`;
      if (matter) body += `Court File / Matter #: ${matter}\n`;
      body += `\n`;
      body += `FIRM / CLIENT CONTACT\n`;
      body += `Contact Name: ${name}\n`;
      body += `Law Firm / Organization: ${firm}\n`;
      body += `Email: ${email}\n`;
      body += `Phone: ${phone}\n\n`;
      body += `LOGISTICS ROUTING\n`;
      body += `Pickup Location: ${pickup}\n`;
      body += `Delivery / Service Destination: ${delivery}\n\n`;
      body += `SERVICE INSTRUCTIONS & DEADLINE\n`;
      body += `${details || 'No additional notes provided.'}\n`;

      return { subject, body };
    },
    buildClipboardText: ({ selectedDate, selectedTime }) => {
      const matter = getInputValue('legal-matter');
      const addons = getLegalAddonLabels();
      const estimate = computeLegalEstimate();
      return `GUARDIAN EXPRESS LEGAL COURIER REQUEST
Service: ${getInputValue('legal-service')}
Window / Tier: ${getInputValue('legal-urgency')}${addons.length ? `\nAdd-Ons: ${addons.join(', ')}` : ''}
Estimated Rate: ${estimate}
Date: ${selectedDate}
Time Window: ${selectedTime || 'Not specified'}
Payment: ${getInputValue('legal-payment')}${matter ? `\nCourt File / Matter #: ${matter}` : ''}
Firm / Organization: ${getInputValue('legal-firm')}
Contact: ${getInputValue('legal-name')}
Phone: ${getInputValue('legal-phone')}
Email: ${getInputValue('legal-email')}
Pickup: ${getInputValue('legal-pickup')}
Delivery / Service Address: ${getInputValue('legal-delivery')}
Notes: ${getInputValue('legal-details') || 'None'}`;
    },
    buildNotificationPayload: ({ selectedDate, selectedTime }) => ({
      division: 'legal',
      service: getInputValue('legal-service'),
      secondaryOption: getInputValue('legal-urgency'),
      addons: getLegalAddonLabels(),
      estimatedRate: computeLegalEstimate(),
      date: selectedDate,
      timeWindow: selectedTime,
      paymentMethod: getInputValue('legal-payment'),
      referenceCode: getInputValue('legal-matter'),
      customerName: getInputValue('legal-name'),
      organization: getInputValue('legal-firm'),
      customerEmail: getInputValue('legal-email'),
      customerPhone: getInputValue('legal-phone'),
      pickupAddress: getInputValue('legal-pickup'),
      deliveryAddress: getInputValue('legal-delivery'),
      notes: getInputValue('legal-details'),
    }),
    buildSmsText: ({ selectedDate, selectedTime }) => {
      const estimate = computeLegalEstimate();
      return `Guardian Express LEGAL Booking: ${getInputValue('legal-service')} | ${selectedDate} ${selectedTime} | ${getInputValue('legal-name')} (${getInputValue('legal-firm') || 'Client'}) | Tel: ${getInputValue('legal-phone')} | From: ${getInputValue('legal-pickup')} -> To: ${getInputValue('legal-delivery')} | Est: ${estimate}`;
    },
  });

  // Initialize Pharmacare Booking Calendar & Dispatch Form
  initBookingFlow({
    prefix: 'pharm',
    theme: 'medical',
    storageKey: 'guardian_pharm_bookings_v1',
    timeSlots: PHARM_TIME_SLOTS,
    errorPrompt: 'Please select a clinical time window on the calendar before submitting dispatch.',
    copyConfirmationText: 'Copied medical dispatch!',
    icsFilePrefix: 'pharmacare-medical-dispatch',
    getPrimaryLabel: () => getInputValue('pharm-service') || 'Prescription Delivery',
    getSecondaryLabel: () => getInputValue('pharm-temp') || 'Ambient (15°C – 25°C)',
    getRateSummary: () => '',
    getOrganizationLabel: () => getInputValue('pharm-clinic') || getInputValue('pharm-name'),
    getLocationSummary: () => {
      const pickup = getInputValue('pharm-pickup');
      const delivery = getInputValue('pharm-delivery');
      if (pickup && delivery) return `${pickup} -> ${delivery}`;
      return delivery || pickup || 'Calgary, AB';
    },
    buildEmailPayload: ({ selectedDate, selectedTime }) => {
      const service = getInputValue('pharm-service');
      const temp = getInputValue('pharm-temp');
      const payment = getInputValue('pharm-payment');
      const rx = getInputValue('pharm-rx');
      const name = getInputValue('pharm-name');
      const clinic = getInputValue('pharm-clinic');
      const email = getInputValue('pharm-email');
      const phone = getInputValue('pharm-phone');
      const pickup = getInputValue('pharm-pickup');
      const delivery = getInputValue('pharm-delivery');
      const details = getInputValue('pharm-details');

      const subject = `PHARMACARE MEDICAL DISPATCH: ${clinic || 'Clinic Request'} - ${selectedDate}`;

      let body = `PHARMACARE MEDICAL COURIER BOOKING\n`;
      body += `===================================\n\n`;
      body += `CLINICAL SERVICE & PROTOCOL\n`;
      body += `Service: ${service}\n`;
      body += `Temperature Regimen: ${temp}\n`;
      body += `Date: ${selectedDate}\n`;
      body += `Time Window: ${selectedTime}\n`;
      body += `Payment: ${payment}\n`;
      if (rx) body += `Requisition / Rx #: ${rx}\n`;
      body += `\n`;
      body += `CLINIC / PHARMACY CONTACT\n`;
      body += `Contact Name: ${name}\n`;
      body += `Facility / Pharmacy: ${clinic}\n`;
      body += `Email: ${email}\n`;
      body += `Phone: ${phone}\n\n`;
      body += `LOGISTICS ROUTING\n`;
      body += `Pickup Location: ${pickup}\n`;
      body += `Delivery Destination: ${delivery}\n\n`;
      body += `SPECIMEN / RX DETAILS & REQUISITION\n`;
      body += `${details || 'No additional notes provided.'}\n`;

      return { subject, body };
    },
    buildClipboardText: ({ selectedDate, selectedTime }) => {
      const rx = getInputValue('pharm-rx');
      return `PHARMACARE MEDICAL COURIER REQUEST
Service: ${getInputValue('pharm-service')}
Temperature: ${getInputValue('pharm-temp')}
Date: ${selectedDate}
Time Window: ${selectedTime || 'Not specified'}
Payment: ${getInputValue('pharm-payment')}${rx ? `\nRequisition / Rx #: ${rx}` : ''}
Facility: ${getInputValue('pharm-clinic')}
Contact: ${getInputValue('pharm-name')}
Phone: ${getInputValue('pharm-phone')}
Email: ${getInputValue('pharm-email')}
Pickup: ${getInputValue('pharm-pickup')}
Delivery: ${getInputValue('pharm-delivery')}
Notes: ${getInputValue('pharm-details') || 'None'}`;
    },
    buildNotificationPayload: ({ selectedDate, selectedTime }) => ({
      division: 'medical',
      service: getInputValue('pharm-service'),
      secondaryOption: getInputValue('pharm-temp'),
      addons: [],
      estimatedRate: '',
      date: selectedDate,
      timeWindow: selectedTime,
      paymentMethod: getInputValue('pharm-payment'),
      referenceCode: getInputValue('pharm-rx'),
      customerName: getInputValue('pharm-name'),
      organization: getInputValue('pharm-clinic'),
      customerEmail: getInputValue('pharm-email'),
      customerPhone: getInputValue('pharm-phone'),
      pickupAddress: getInputValue('pharm-pickup'),
      deliveryAddress: getInputValue('pharm-delivery'),
      notes: getInputValue('pharm-details'),
    }),
    buildSmsText: ({ selectedDate, selectedTime }) =>
      `Pharmacare MEDICAL Booking: ${getInputValue('pharm-service')} (${getInputValue('pharm-temp')}) | ${selectedDate} ${selectedTime} | ${getInputValue('pharm-name')} (${getInputValue('pharm-clinic') || 'Facility'}) | Tel: ${getInputValue('pharm-phone')} | From: ${getInputValue('pharm-pickup')} -> To: ${getInputValue('pharm-delivery')}`,
  });
});
