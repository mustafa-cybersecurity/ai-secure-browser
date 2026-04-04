/**
 * i18n.js
 * Internationalisation system supporting English (en) and Arabic (ar).
 * Manages language switching and DOM updates for all [data-i18n] elements.
 */

const TRANSLATIONS = {
  en: {
    // Navigation
    back: 'Back',
    forward: 'Forward',
    refresh: 'Refresh',
    home: 'Home',
    newTab: 'New Tab',
    closeTab: 'Close Tab',

    // Address bar
    addressPlaceholder: 'Type a web address or search here…',
    go: 'Go',
    secureConnection: 'Secure Connection',
    notSecure: 'Not Secure',

    // Safety status
    statusSafe: 'Safe',
    statusSuspicious: 'Caution',
    statusDangerous: 'Dangerous',
    statusUnknown: 'Checking…',
    safetyScore: 'Risk Score',

    // Toolbar buttons
    settings: 'Settings',
    languageToggle: 'عربي',

    // Warning overlay
    warningTitle: '⚠️ This Website May Be Dangerous',
    warningSubtitle: 'We detected that this website might be trying to steal your personal information or harm your device.',
    warningSiteLabel: 'Website:',
    warningReasonsTitle: 'Why we blocked it:',
    warningGoBack: '◀ Go Back to Safety',
    warningProceed: 'I understand the risk — continue anyway',

    // Suspicious banner
    warnSuspicious: 'Be careful — this website looks suspicious. Do not enter personal information.',

    // Settings modal
    settingsTitle: '⚙ Settings',
    settingsLanguage: 'Language',
    settingsTextSize: 'Text Size',
    settingsTextSmall: 'Normal',
    settingsTextLarge: 'Large',
    settingsTextXL: 'Extra Large',
    settingsHomeUrl: 'Home Page',
    settingsShowTips: 'Show security tips while browsing',
    settingsBlockDangerous: 'Block dangerous websites automatically',
    settingsWarnSuspicious: 'Warn me about suspicious websites',
    settingsHighContrast: 'High contrast mode',
    settingsSave: 'Save Settings',
    settingsCancel: 'Cancel',

    // Tips sidebar
    tipsPanelTitle: '💡 Safety Tips',
    tipsHistoryTitle: 'Tips You\'ve Seen',
    tipsDismiss: 'Got it',
    tipsNext: 'Next Tip',

    // Password checker
    passwordCheckerTitle: '🔑 Password Strength Check',
    passwordCheckerLabel: 'Enter a password to check:',
    passwordVeryWeak: 'Very Weak',
    passwordWeak: 'Weak',
    passwordFair: 'Fair',
    passwordGood: 'Good',
    passwordStrong: 'Strong',
    passwordVeryStrong: 'Very Strong',

    // Status bar
    statusBarTips: 'Tips shown today:',
    statusBarSafe: 'You are browsing safely',

    // General
    loading: 'Loading…',
    error: 'Something went wrong. Please try again.',
    close: 'Close',
    ok: 'OK',
    cancel: 'Cancel',
    yes: 'Yes',
    no: 'No',

    // Alerts
    alertDangerousTitle: 'Dangerous Website Blocked',
    alertSuspiciousTitle: 'Suspicious Website',
    alertSafeTitle: 'Safe Website',

    // Recommendations
    recSafe: 'This website appears to be safe. Always stay alert.',
    recSuspicious: 'Be careful — double-check the address and do not enter personal information unless you are certain.',
    recDangerous: 'This website is dangerous. We strongly recommend you go back immediately.',
  },

  ar: {
    // Navigation
    back: 'رجوع',
    forward: 'تقدم',
    refresh: 'تحديث',
    home: 'الرئيسية',
    newTab: 'تبويب جديد',
    closeTab: 'إغلاق التبويب',

    // Address bar
    addressPlaceholder: 'اكتب عنوان الموقع أو ابحث هنا…',
    go: 'اذهب',
    secureConnection: 'اتصال آمن',
    notSecure: 'غير آمن',

    // Safety status
    statusSafe: 'آمن',
    statusSuspicious: 'تنبّه',
    statusDangerous: 'خطير',
    statusUnknown: 'جارٍ الفحص…',
    safetyScore: 'درجة الخطر',

    // Toolbar buttons
    settings: 'الإعدادات',
    languageToggle: 'English',

    // Warning overlay
    warningTitle: '⚠️ هذا الموقع قد يكون خطيرًا',
    warningSubtitle: 'اكتشفنا أن هذا الموقع قد يحاول سرقة معلوماتك الشخصية أو إلحاق الضرر بجهازك.',
    warningSiteLabel: 'الموقع:',
    warningReasonsTitle: 'لماذا تم حظره:',
    warningGoBack: '◀ عُد إلى الأمان',
    warningProceed: 'أفهم الخطر — المتابعة على أي حال',

    // Suspicious banner
    warnSuspicious: 'كن حذرًا — يبدو هذا الموقع مشبوهًا. لا تدخل أي معلومات شخصية.',

    // Settings modal
    settingsTitle: '⚙ الإعدادات',
    settingsLanguage: 'اللغة',
    settingsTextSize: 'حجم الخط',
    settingsTextSmall: 'عادي',
    settingsTextLarge: 'كبير',
    settingsTextXL: 'كبير جدًا',
    settingsHomeUrl: 'الصفحة الرئيسية',
    settingsShowTips: 'عرض نصائح الأمان أثناء التصفح',
    settingsBlockDangerous: 'حجب المواقع الخطيرة تلقائيًا',
    settingsWarnSuspicious: 'تحذيري من المواقع المشبوهة',
    settingsHighContrast: 'وضع التباين العالي',
    settingsSave: 'حفظ الإعدادات',
    settingsCancel: 'إلغاء',

    // Tips sidebar
    tipsPanelTitle: '💡 نصائح الأمان',
    tipsHistoryTitle: 'النصائح التي شاهدتها',
    tipsDismiss: 'فهمت',
    tipsNext: 'النصيحة التالية',

    // Password checker
    passwordCheckerTitle: '🔑 فحص قوة كلمة المرور',
    passwordCheckerLabel: 'أدخل كلمة مرور للفحص:',
    passwordVeryWeak: 'ضعيفة جدًا',
    passwordWeak: 'ضعيفة',
    passwordFair: 'مقبولة',
    passwordGood: 'جيدة',
    passwordStrong: 'قوية',
    passwordVeryStrong: 'قوية جدًا',

    // Status bar
    statusBarTips: 'النصائح المعروضة اليوم:',
    statusBarSafe: 'أنت تتصفح بأمان',

    // General
    loading: 'جارٍ التحميل…',
    error: 'حدث خطأ ما. يُرجى المحاولة مرة أخرى.',
    close: 'إغلاق',
    ok: 'موافق',
    cancel: 'إلغاء',
    yes: 'نعم',
    no: 'لا',

    // Alerts
    alertDangerousTitle: 'تم حجب موقع خطير',
    alertSuspiciousTitle: 'موقع مشبوه',
    alertSafeTitle: 'موقع آمن',

    // Recommendations
    recSafe: 'يبدو هذا الموقع آمنًا. ابقَ يقظًا دائمًا.',
    recSuspicious: 'كن حذرًا — تحقق من العنوان ولا تدخل معلومات شخصية إلا إذا كنت متأكدًا.',
    recDangerous: 'هذا الموقع خطير. نوصي بشدة بالعودة فورًا.',
  },
};

class I18n {
  constructor() {
    /** @type {'en'|'ar'} */
    this._language = 'en';
  }

  /**
   * Switch the UI language and update all [data-i18n] elements.
   * @param {'en'|'ar'} lang
   */
  setLanguage(lang) {
    if (lang !== 'en' && lang !== 'ar') return;
    this._language = lang;

    // Update document direction for RTL support
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    const langBtn = document.getElementById('btn-language');
    if (langBtn) langBtn.textContent = this.t('languageToggle');

    this.updateDOM();
  }

  /**
   * Get a translation string by key.
   * Falls back to English if the key is missing in the current language.
   * @param {string} key
   * @returns {string}
   */
  t(key) {
    const dict = TRANSLATIONS[this._language] || TRANSLATIONS.en;
    return dict[key] ?? TRANSLATIONS.en[key] ?? key;
  }

  /**
   * Return the current language code.
   * @returns {'en'|'ar'}
   */
  getCurrentLanguage() {
    return this._language;
  }

  /**
   * Update all DOM elements that carry a [data-i18n] attribute.
   * The attribute value is used as the translation key.
   */
  updateDOM() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key) {
        const translation = this.t(key);
        // Use placeholder attribute for inputs
        if (el.tagName === 'INPUT' && el.type !== 'submit' && el.type !== 'button') {
          el.placeholder = translation;
        } else {
          el.textContent = translation;
        }
      }
    });

    // Update aria-labels
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.dataset.i18nAria;
      if (key) el.setAttribute('aria-label', this.t(key));
    });
  }

  /**
   * Interpolate a translation string with named parameters.
   * Uses {{key}} syntax.
   * @param {string} key
   * @param {object} params
   * @returns {string}
   */
  formatMessage(key, params = {}) {
    let msg = this.t(key);
    for (const [param, value] of Object.entries(params)) {
      msg = msg.replace(new RegExp(`\\{\\{${param}\\}\\}`, 'g'), String(value));
    }
    return msg;
  }
}

// Export as singleton
const i18n = new I18n();
export default i18n;
