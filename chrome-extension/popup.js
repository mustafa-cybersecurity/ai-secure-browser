/**
 * popup.js
 * UI controller for the AI Secure Browser extension popup.
 *
 * Responsibilities:
 *  - Load current tab analysis from chrome.storage / background.js
 *  - Display safety status with colour coding
 *  - Show expandable threat details and risk score bar
 *  - Real-time password strength checker
 *  - Language switching (English ↔ Arabic) with RTL support
 *  - Rotating security tips with prev/next navigation
 *  - Re-analyse button to request a fresh scan
 */

(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Translation strings
  // ---------------------------------------------------------------------------
  const TRANSLATIONS = {
    en: {
      headerTitle:       'AI Secure Browser',
      headerSubtitle:    'Security Shield',
      langToggle:        '🌐 AR',
      langToggleAria:    'Switch language to Arabic',
      statusChecking:    'Checking…',
      statusAnalysing:   'Analysing this website',
      statusSafe:        '✅ This website is SAFE',
      statusSafeDetail:  'No threats detected',
      statusSuspicious:  '⚠️ This website looks SUSPICIOUS',
      statusSuspDetail:  'Proceed with caution',
      statusDangerous:   '🚨 This website is DANGEROUS',
      statusDangDetail:  'Visiting this site is not recommended',
      statusUnknown:     '🔍 Status Unknown',
      statusUnkDetail:   'We could not analyse this page',
      urlLabel:          'Website:',
      threatSummary:     '⚠️ Threat Details',
      noThreats:         'No threats detected on this page.',
      threatScoreLabel:  'Risk Score:',
      passwordSummary:   '🔑 Password Safety Check',
      passwordIntro:     'Type a password below to check how strong it is. We do not save or send your password anywhere.',
      passwordLabel:     'Enter password to check:',
      passwordPlaceholder: 'Type a password…',
      showPassword:      'Show password',
      hidePassword:      'Hide password',
      pwdEmpty:          'Enter a password above to see how strong it is.',
      pwdWeak:           '⚠️ Weak password',
      pwdMedium:         '🔶 Moderate password',
      pwdStrong:         '✅ Strong password',
      tipsHeading:       '💡 Security Tip',
      reanalyze:         'Re-check This Site',
      settings:          'Settings',
      footer:            'AI Secure Browser v1.0.0 — Protecting you online',
      errorLoad:         'Could not load safety status for this page.',
      reanalyzing:       'Re-checking…',
      score:             'Score'
    },
    ar: {
      headerTitle:       'متصفح الذكاء الاصطناعي الآمن',
      headerSubtitle:    'درع الأمان',
      langToggle:        '🌐 EN',
      langToggleAria:    'Switch language to English',
      statusChecking:    'جارٍ الفحص…',
      statusAnalysing:   'جارٍ تحليل هذا الموقع',
      statusSafe:        '✅ هذا الموقع آمن',
      statusSafeDetail:  'لم يتم اكتشاف أي تهديدات',
      statusSuspicious:  '⚠️ هذا الموقع يبدو مشبوهاً',
      statusSuspDetail:  'تابع بحذر',
      statusDangerous:   '🚨 هذا الموقع خطير',
      statusDangDetail:  'لا يُنصح بزيارة هذا الموقع',
      statusUnknown:     '🔍 الحالة غير معروفة',
      statusUnkDetail:   'لم نتمكن من تحليل هذه الصفحة',
      urlLabel:          'الموقع:',
      threatSummary:     '⚠️ تفاصيل التهديد',
      noThreats:         'لم يتم اكتشاف أي تهديدات على هذه الصفحة.',
      threatScoreLabel:  'درجة الخطر:',
      passwordSummary:   '🔑 فحص أمان كلمة المرور',
      passwordIntro:     'اكتب كلمة المرور أدناه للتحقق من قوتها. نحن لا نحفظ أو نرسل كلمة مرورك إلى أي مكان.',
      passwordLabel:     'أدخل كلمة المرور للفحص:',
      passwordPlaceholder: 'اكتب كلمة مرور…',
      showPassword:      'إظهار كلمة المرور',
      hidePassword:      'إخفاء كلمة المرور',
      pwdEmpty:          'أدخل كلمة مرور أعلاه لمعرفة مدى قوتها.',
      pwdWeak:           '⚠️ كلمة مرور ضعيفة',
      pwdMedium:         '🔶 كلمة مرور متوسطة',
      pwdStrong:         '✅ كلمة مرور قوية',
      tipsHeading:       '💡 نصيحة أمنية',
      reanalyze:         'إعادة فحص هذا الموقع',
      settings:          'الإعدادات',
      footer:            'متصفح الذكاء الاصطناعي الآمن v1.0.0 — يحميك على الإنترنت',
      errorLoad:         'تعذّر تحميل حالة الأمان لهذه الصفحة.',
      reanalyzing:       'جارٍ إعادة الفحص…',
      score:             'الدرجة'
    }
  };

  // ---------------------------------------------------------------------------
  // Security tips
  // ---------------------------------------------------------------------------
  const SECURITY_TIPS = {
    en: [
      'Never enter your password on a website unless you typed the address yourself.',
      'If a website asks for your bank details unexpectedly, close the tab immediately.',
      'Real companies never ask you to pay using gift cards.',
      'Look for a padlock icon (🔒) in your address bar — it means the connection is secure.',
      'If you receive an urgent email asking you to act immediately, pause and verify first.',
      'No government agency will contact you asking for immediate online payment.',
      'Never share your passwords or PIN numbers — not even with family members.',
      'If something looks too good to be true, it usually is.',
      'Keep your browser and computer updated to stay protected.',
      'When in doubt, call the company directly using their official phone number.'
    ],
    ar: [
      'لا تُدخل كلمة مرورك على أي موقع إلا إذا كتبت العنوان بنفسك.',
      'إذا طلب منك موقع ما بياناتك المصرفية بشكل غير متوقع، أغلق النافذة فوراً.',
      'الشركات الحقيقية لن تطلب منك الدفع عبر بطاقات الهدايا.',
      'ابحث عن رمز القفل (🔒) في شريط العنوان — يعني أن الاتصال آمن.',
      'إذا تلقيت بريداً إلكترونياً عاجلاً يطلب منك التصرف فوراً، توقف وتحقق أولاً.',
      'لن تتصل بك أي جهة حكومية طالبةً الدفع الفوري عبر الإنترنت.',
      'لا تشارك كلمات المرور أو أرقام التعريف — حتى مع أفراد الأسرة.',
      'إذا بدا الأمر جيداً أكثر من اللازم، فمن المرجح أنه كذلك.',
      'حافظ على تحديث متصفحك وجهاز الكمبيوتر لحماية نفسك.',
      'عند الشك، اتصل بالشركة مباشرةً على رقمها الرسمي.'
    ]
  };

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  let currentLang = 'en';
  let currentTipIndex = 0;
  let currentTab = null;
  let currentAnalysis = null;
  let passwordVisible = false;

  // ---------------------------------------------------------------------------
  // DOM references (populated after DOMContentLoaded)
  // ---------------------------------------------------------------------------
  const $ = id => document.getElementById(id);

  // ---------------------------------------------------------------------------
  // Initialisation
  // ---------------------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', async () => {
    // Load saved language preference.
    const settings = await getSettings();
    currentLang = settings.language || 'en';
    applyLanguage(currentLang);

    // Load current tab.
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      currentTab = tab;

      if (tab) {
        displayURL(tab.url);
        await loadAnalysis(tab.id, tab.url);
      } else {
        setStatusDisplay('unknown', currentLang);
      }
    } catch (err) {
      console.error('[Popup] init error:', err);
      setStatusDisplay('unknown', currentLang);
    }

    // Start tip display.
    displayTip();

    // Attach event listeners.
    attachListeners();
  });

  // ---------------------------------------------------------------------------
  // Analysis loading
  // ---------------------------------------------------------------------------

  /** Request analysis data from background.js via chrome.storage or message. */
  async function loadAnalysis(tabId, url) {
    try {
      // First try storage directly (fastest).
      const storageKey = `asbx-tab-${tabId}`;
      const stored = await chrome.storage.local.get(storageKey);
      const data = stored[storageKey];

      if (data && data.analysis) {
        currentAnalysis = data.analysis;
        renderAnalysis(data.analysis, url);
        return;
      }

      // Fallback: ask background.
      chrome.runtime.sendMessage(
        { type: 'ASBX_GET_ANALYSIS', tabId },
        (response) => {
          if (chrome.runtime.lastError) return;
          if (response && response.success && response.data) {
            currentAnalysis = response.data.analysis;
            renderAnalysis(response.data.analysis, url);
          } else {
            setStatusDisplay('unknown', currentLang);
          }
        }
      );
    } catch (err) {
      console.error('[Popup] loadAnalysis error:', err);
      setStatusDisplay('unknown', currentLang);
    }
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  /** Render the full analysis result into the popup UI. */
  function renderAnalysis(analysis, url) {
    if (!analysis) {
      setStatusDisplay('unknown', currentLang);
      return;
    }

    const t = TRANSLATIONS[currentLang];
    const level = analysis.level || 'unknown';

    setStatusDisplay(level, currentLang);

    // Threat details.
    const reasons = analysis.reasons || [];
    const reasonsList = $('threat-reasons-list');
    if (reasons.length > 0) {
      const ul = document.createElement('ul');
      reasons.forEach(r => {
        const li = document.createElement('li');
        li.textContent = r;
        ul.appendChild(li);
      });
      reasonsList.innerHTML = '';
      reasonsList.appendChild(ul);
    } else {
      reasonsList.innerHTML = `<p class="no-threats-msg">${t.noThreats}</p>`;
    }

    // Score bar.
    const score = analysis.score || 0;
    const scoreFill = $('threat-score-fill');
    const scoreValue = $('threat-score-value');
    if (scoreFill) {
      scoreFill.style.width = `${score}%`;
      scoreFill.style.background = scoreToColour(score);
    }
    if (scoreValue) {
      scoreValue.textContent = `${score} / 100`;
    }

    // Auto-expand threat details if threats found.
    if (level !== 'safe' && reasons.length > 0) {
      const detailsEl = $('threat-details-section');
      if (detailsEl) detailsEl.setAttribute('open', '');
    }
  }

  /** Update the status card icon, label, and background colour. */
  function setStatusDisplay(level, lang) {
    const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
    const statusCard = document.querySelector('.status-card');
    const statusIcon = $('status-icon');
    const statusLabel = $('txt-status-label');
    const statusDetail = $('status-level-text');

    const configs = {
      safe:       { icon: '✅', label: t.statusSafe,       detail: t.statusSafeDetail },
      suspicious: { icon: '⚠️', label: t.statusSuspicious, detail: t.statusSuspDetail },
      dangerous:  { icon: '🚨', label: t.statusDangerous,  detail: t.statusDangDetail },
      unknown:    { icon: '🔍', label: t.statusUnknown,    detail: t.statusUnkDetail  }
    };
    const cfg = configs[level] || configs.unknown;

    if (statusIcon)  statusIcon.textContent  = cfg.icon;
    if (statusLabel) statusLabel.textContent = cfg.label;
    if (statusDetail) statusDetail.textContent = cfg.detail;
    if (statusCard)  statusCard.setAttribute('data-level', level);
  }

  /** Display the current tab URL, truncated if needed. */
  function displayURL(url) {
    const el = $('current-url-display');
    if (!el || !url) return;
    try {
      const parsed = new URL(url);
      const display = parsed.hostname + (parsed.pathname !== '/' ? parsed.pathname : '');
      el.textContent = display;
      el.title = url;
    } catch {
      el.textContent = url.substring(0, 60);
      el.title = url;
    }
  }

  /** Convert a 0–100 threat score to a colour. */
  function scoreToColour(score) {
    if (score >= 60) return '#dc3545';
    if (score >= 25) return '#ffc107';
    return '#28a745';
  }

  // ---------------------------------------------------------------------------
  // Security tips
  // ---------------------------------------------------------------------------

  function displayTip() {
    const tips = SECURITY_TIPS[currentLang] || SECURITY_TIPS.en;
    const tipEl = $('tip-text-display');
    const counter = $('tip-counter');
    if (tipEl) tipEl.textContent = tips[currentTipIndex];
    if (counter) counter.textContent = `${currentTipIndex + 1} / ${tips.length}`;
  }

  // ---------------------------------------------------------------------------
  // Language switching
  // ---------------------------------------------------------------------------

  /** Apply all translated strings to the DOM. */
  function applyLanguage(lang) {
    const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
    const html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');

    // Header
    setText('txt-header-title',    t.headerTitle);
    setText('txt-header-subtitle', t.headerSubtitle);

    // Lang toggle button
    const langBtn = $('lang-toggle-btn');
    if (langBtn) {
      langBtn.textContent = t.langToggle;
      langBtn.setAttribute('aria-label', t.langToggleAria);
    }

    // Status card
    if (currentAnalysis) {
      setStatusDisplay(currentAnalysis.level || 'unknown', lang);
    } else {
      setText('txt-status-label', t.statusChecking);
      setText('status-level-text', t.statusAnalysing);
    }

    // URL label
    setText('txt-url-label', t.urlLabel);

    // Threat section
    setText('txt-threat-summary-text', t.threatSummary);
    setText('txt-threat-score-label', t.threatScoreLabel);
    if (!currentAnalysis || !currentAnalysis.reasons || currentAnalysis.reasons.length === 0) {
      setText('txt-no-threats', t.noThreats);
    }

    // Password section
    setText('txt-password-summary',   t.passwordSummary);
    setText('txt-password-intro',     t.passwordIntro);
    setText('txt-password-label',     t.passwordLabel);
    const pwdInput = $('popup-password-input');
    if (pwdInput) pwdInput.placeholder = t.passwordPlaceholder;

    // Tips
    setText('txt-tips-heading', t.tipsHeading);
    displayTip();

    // Buttons
    setText('txt-reanalyze', t.reanalyze);
    setText('txt-settings', t.settings);

    // Footer
    setText('txt-footer', t.footer);

    // Re-render password feedback if there's a value
    const pwd = pwdInput && pwdInput.value;
    if (pwd) evaluatePasswordUI(pwd);
  }

  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  // ---------------------------------------------------------------------------
  // Password checking in popup
  // ---------------------------------------------------------------------------

  /** Evaluate a password and update the popup password UI. */
  function evaluatePasswordUI(password) {
    if (!password) {
      $('pwd-bar-fill').style.width = '0%';
      $('pwd-strength-text').textContent = TRANSLATIONS[currentLang].pwdEmpty;
      $('pwd-suggestions').innerHTML = '';
      return;
    }

    chrome.runtime.sendMessage(
      { type: 'ASBX_CHECK_PASSWORD', password },
      (response) => {
        if (chrome.runtime.lastError || !response || !response.success) return;
        const result = response.result;
        const t = TRANSLATIONS[currentLang];

        const colours = { weak: '#dc3545', medium: '#ffc107', strong: '#28a745' };
        const labels = {
          weak:   `${t.pwdWeak} (${result.score}/100)`,
          medium: `${t.pwdMedium} (${result.score}/100)`,
          strong: `${t.pwdStrong} (${result.score}/100)`
        };

        const fill = $('pwd-bar-fill');
        const text = $('pwd-strength-text');
        const suggs = $('pwd-suggestions');

        if (fill) {
          fill.style.width = `${result.score}%`;
          fill.style.background = colours[result.strength] || colours.weak;
        }
        if (text) {
          text.textContent = labels[result.strength] || labels.weak;
          text.style.color = colours[result.strength] || colours.weak;
        }
        if (suggs) {
          suggs.innerHTML = (result.suggestions || [])
            .map(s => `<li>${escHtml(s)}</li>`)
            .join('');
        }
      }
    );
  }

  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // ---------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------

  async function getSettings() {
    try {
      const result = await chrome.storage.local.get('asbx-settings');
      return result['asbx-settings'] || {};
    } catch {
      return {};
    }
  }

  async function saveSettings(updates) {
    try {
      const current = await getSettings();
      await chrome.storage.local.set({ 'asbx-settings': { ...current, ...updates } });
    } catch (err) {
      console.error('[Popup] saveSettings error:', err);
    }
  }

  // ---------------------------------------------------------------------------
  // Event listeners
  // ---------------------------------------------------------------------------

  function attachListeners() {
    // Language toggle
    const langBtn = $('lang-toggle-btn');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        currentLang = currentLang === 'en' ? 'ar' : 'en';
        currentTipIndex = 0;
        applyLanguage(currentLang);
        saveSettings({ language: currentLang });
      });
    }

    // Tip navigation
    const prevBtn = $('prev-tip-btn');
    const nextBtn = $('next-tip-btn');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const tips = SECURITY_TIPS[currentLang] || SECURITY_TIPS.en;
        currentTipIndex = (currentTipIndex - 1 + tips.length) % tips.length;
        displayTip();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const tips = SECURITY_TIPS[currentLang] || SECURITY_TIPS.en;
        currentTipIndex = (currentTipIndex + 1) % tips.length;
        displayTip();
      });
    }

    // Password input
    const pwdInput = $('popup-password-input');
    if (pwdInput) {
      let debounce = null;
      pwdInput.addEventListener('input', () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => evaluatePasswordUI(pwdInput.value), 300);
      });
    }

    // Toggle password visibility
    const eyeBtn = $('toggle-password-visibility');
    if (eyeBtn && pwdInput) {
      eyeBtn.addEventListener('click', () => {
        passwordVisible = !passwordVisible;
        pwdInput.type = passwordVisible ? 'text' : 'password';
        eyeBtn.setAttribute('aria-label',
          passwordVisible
            ? TRANSLATIONS[currentLang].hidePassword
            : TRANSLATIONS[currentLang].showPassword
        );
        eyeBtn.textContent = passwordVisible ? '🙈' : '👁️';
      });
    }

    // Re-analyse button
    const reanalyzeBtn = $('reanalyze-btn');
    if (reanalyzeBtn) {
      reanalyzeBtn.addEventListener('click', async () => {
        if (!currentTab) return;
        const t = TRANSLATIONS[currentLang];
        reanalyzeBtn.disabled = true;
        setText('txt-reanalyze', t.reanalyzing);

        chrome.runtime.sendMessage(
          { type: 'ASBX_REANALYZE', tabId: currentTab.id },
          (response) => {
            reanalyzeBtn.disabled = false;
            setText('txt-reanalyze', t.reanalyze);
            if (response && response.success && response.analysis) {
              currentAnalysis = response.analysis;
              renderAnalysis(response.analysis, currentTab.url);
            }
          }
        );
      });
    }

    // Settings button (opens chrome settings page for the extension)
    const settingsBtn = $('settings-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => {
        chrome.runtime.openOptionsPage
          ? chrome.runtime.openOptionsPage()
          : chrome.tabs.create({ url: 'settings.html' });
      });
    }
  }

})();
