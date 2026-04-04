'use strict';

const {
  app,
  BrowserWindow,
  ipcMain,
  session,
  shell,
} = require('electron');
const path = require('path');

// ---------------------------------------------------------------------------
// In-memory stores (replace with electron-store in production)
// ---------------------------------------------------------------------------
let appSettings = {
  language: 'en',
  showTips: true,
  tipsFrequency: 'medium',
  blockDangerous: true,
  warnSuspicious: true,
  textSize: 'large',
  highContrast: false,
  homeUrl: 'https://www.google.com',
};

/** @type {Array<{url: string, title: string, visitedAt: string}>} */
const visitHistory = [];

// ---------------------------------------------------------------------------
// Known malicious/suspicious domains for quick main-process blocking
// ---------------------------------------------------------------------------
const MALICIOUS_DOMAINS = new Set([
  'phishing-site.com',
  'malware-download.net',
  'fake-paypal.com',
  'paypal-secure-login.com',
  'bankofamerica-secure.net',
  'apple-id-verify.com',
  'microsoft-support-alert.com',
  'google-account-recover.com',
  'amazon-prize-claim.com',
  'irs-refund-online.com',
  'social-security-update.net',
  'medicare-enrollment-form.com',
  'netflix-billing-update.net',
  'wellsfargo-securelogin.com',
  'chase-bank-verify.com',
  'login-facebook-verify.com',
  'secure-dropbox-login.com',
  'icloud-account-locked.com',
  'crypto-wallet-verify.net',
  'free-prize-winner.com',
  'account-suspended-alert.net',
  'urgent-security-notice.com',
  'update-your-billing.net',
  'confirm-identity-now.com',
  'limited-time-offer-click.com',
  'virus-detected-callnow.com',
  'tech-support-scam.net',
  'grandparent-scam-site.com',
  'lottery-winner-claim.com',
  'romance-scam-portal.net',
]);

const SUSPICIOUS_URL_PATTERNS = [
  /https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/,
  /https?:\/\/([a-zA-Z0-9-]+\.){4,}/,
  /https?:\/\/(.*)(paypal|apple|microsoft|google|amazon|facebook|netflix|chase|wellsfargo|bankofamerica)(.*)\.(net|info|biz|xyz|top|club|online|site|website|tech)/i,
  /https?:\/\/[a-zA-Z0-9-]{40,}\./,
  /https?:\/\/[a-zA-Z0-9]*-[a-zA-Z0-9]*-[a-zA-Z0-9]*-[a-zA-Z0-9]*/,
  /^http:\/\/.*\/(login|signin|verify|account|secure)/i,
  /https?:\/\/[^/]*%[0-9a-fA-F]{2}/,
  /[?&](token|key|auth|pass|pwd|password)=/i,
  /https?:\/\/(bit\.ly|tinyurl\.com|goo\.gl|ow\.ly|t\.co|is\.gd|buff\.ly|adf\.ly|short\.link)/i,
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extract the hostname from a URL string, returning null on failure.
 * @param {string} url
 * @returns {string|null}
 */
function getHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Return true if the URL should be blocked outright.
 * @param {string} url
 * @returns {boolean}
 */
function isDangerous(url) {
  const host = getHostname(url);
  if (host && MALICIOUS_DOMAINS.has(host)) return true;
  return SUSPICIOUS_URL_PATTERNS.some((re) => re.test(url));
}

// ---------------------------------------------------------------------------
// Password-strength checker
// ---------------------------------------------------------------------------

const COMMON_PASSWORDS = new Set([
  '123456', 'password', '123456789', '12345678', '12345', '1234567',
  '1234567890', 'qwerty', 'abc123', '111111', 'password1', 'iloveyou',
  'admin', 'welcome', 'monkey', 'login', 'letmein', 'dragon', 'master',
  'pass', 'pass123', 'hello', 'shadow', 'trustno1',
]);

/**
 * Evaluate password strength and return a structured report.
 * @param {string} password
 * @returns {{ score: number, label: string, feedback: string[] }}
 */
function evaluatePassword(password) {
  const feedback = [];
  let score = 0;

  if (password.length >= 8) score += 1; else feedback.push('Use at least 8 characters.');
  if (password.length >= 12) score += 1; else if (password.length >= 8) feedback.push('12+ characters is even better.');
  if (/[A-Z]/.test(password)) score += 1; else feedback.push('Add an uppercase letter.');
  if (/[a-z]/.test(password)) score += 1; else feedback.push('Add a lowercase letter.');
  if (/[0-9]/.test(password)) score += 1; else feedback.push('Add a number.');
  if (/[^A-Za-z0-9]/.test(password)) score += 1; else feedback.push('Add a special character (e.g. ! @ # $).');
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    score = 0;
    feedback.unshift('This is a very common password — please choose a different one.');
  }

  const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
  return { score, label: labels[Math.min(score, labels.length - 1)], feedback };
}

// ---------------------------------------------------------------------------
// Security tips
// ---------------------------------------------------------------------------
const TIPS = [
  { id: 't1', category: 'phishing', title: 'Watch for Fake Emails', content: 'Criminals send emails that look real but are not. Never click links in unexpected emails — go directly to the website instead.' },
  { id: 't2', category: 'password', title: 'Use Strong Passwords', content: 'A strong password is at least 12 characters long and mixes letters, numbers, and symbols. Never reuse passwords across sites.' },
  { id: 't3', category: 'scams', title: 'Too Good to Be True', content: "If a prize, deal, or opportunity seems too good to be true, it almost certainly is. Don't share personal information for prizes." },
  { id: 't4', category: 'general', title: 'Look for the Lock', content: 'Always check for a padlock icon and "https://" in the address bar before entering any personal information.' },
  { id: 't5', category: 'malware', title: 'Keep Software Updated', content: 'Software updates fix security holes. Enable automatic updates on your device and browser to stay protected.' },
];

/**
 * Get tips filtered by category.
 * @param {string|undefined} category
 * @returns {object[]}
 */
function getTipsForCategory(category) {
  if (!category || category === 'all') return TIPS;
  return TIPS.filter((t) => t.category === category);
}

// ---------------------------------------------------------------------------
// Window management
// ---------------------------------------------------------------------------
/** @type {BrowserWindow|null} */
let mainWindow = null;

/**
 * Create the main application window.
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1200,
    minHeight: 800,
    title: 'AI Secure Browser',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webviewTag: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // Open DevTools in dev mode
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ---------------------------------------------------------------------------
// Session & request handling
// ---------------------------------------------------------------------------

/**
 * Configure the default session: set CSP headers and deny sensitive
 * permission requests.
 */
function configureSession() {
  const ses = session.defaultSession;

  // Set Content-Security-Policy on all responses
  ses.webRequest.onHeadersReceived((details, callback) => {
    const headers = { ...details.responseHeaders };
    // Only set CSP for the shell (renderer) — not for webview guest pages
    if (details.resourceType === 'mainFrame' && details.url.startsWith('file://')) {
      headers['Content-Security-Policy'] = [
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; frame-src *;",
      ];
    }
    callback({ responseHeaders: headers });
  });

  // Deny permissions that aren't needed
  ses.setPermissionRequestHandler((_webContents, permission, callback) => {
    const DENIED = new Set(['media', 'geolocation', 'notifications', 'midiSysex', 'pointerLock', 'fullscreen']);
    callback(!DENIED.has(permission));
  });
}

/**
 * Block navigation to dangerous URLs in the main renderer window.
 * Webview guest content is handled by the webview's will-navigate event
 * (fired in the renderer) so we only guard the host shell here.
 */
function setupNavigationGuard() {
  app.on('web-contents-created', (_event, contents) => {
    // Prevent the shell renderer from navigating away from index.html
    if (contents.getType() === 'window') {
      contents.on('will-navigate', (event, url) => {
        if (!url.startsWith('file://')) {
          event.preventDefault();
        }
      });
    }

    // Handle new window / popup attempts — open in system browser instead
    contents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://') || url.startsWith('http://')) {
        shell.openExternal(url);
      }
      return { action: 'deny' };
    });
  });
}

// ---------------------------------------------------------------------------
// IPC handlers
// ---------------------------------------------------------------------------

/**
 * Register all IPC handlers for renderer ↔ main communication.
 */
function registerIpcHandlers() {
  // Navigation — renderer manages webview DOM directly; these are pass-through
  // acknowledgements so the renderer knows the call reached main.
  ipcMain.handle('navigate-url', (_event, url) => ({ ok: true, url }));
  ipcMain.handle('go-back', () => ({ ok: true }));
  ipcMain.handle('go-forward', () => ({ ok: true }));
  ipcMain.handle('reload', () => ({ ok: true }));

  // Settings
  ipcMain.handle('get-settings', () => ({ ...appSettings }));
  ipcMain.handle('save-settings', (_event, settings) => {
    appSettings = { ...appSettings, ...settings };
    return { ok: true };
  });

  // Security analysis
  ipcMain.handle('analyze-url', (_event, url) => analyzeUrlSecurity(url));
  ipcMain.handle('check-password', (_event, password) => evaluatePassword(password));

  // Tips
  ipcMain.handle('get-tips', (_event, category) => getTipsForCategory(category));

  // History
  ipcMain.handle('log-visit', (_event, data) => {
    visitHistory.push({ ...data, visitedAt: new Date().toISOString() });
    if (visitHistory.length > 500) visitHistory.shift();
    return { ok: true };
  });
  ipcMain.handle('get-history', () => [...visitHistory]);
}

/**
 * Perform a comprehensive URL security analysis.
 * @param {string} url
 * @returns {{ level: string, score: number, reasons: string[], details: object }}
 */
function analyzeUrlSecurity(url) {
  const reasons = [];
  let score = 0;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { level: 'dangerous', score: 100, reasons: ['Invalid URL format'], details: {} };
  }

  const hostname = parsed.hostname.replace(/^www\./, '');
  const fullUrl = url;

  // Check malicious domain list
  if (MALICIOUS_DOMAINS.has(hostname)) {
    score += 100;
    reasons.push('This website is on a known dangerous list.');
  }

  // HTTPS check
  if (parsed.protocol !== 'https:') {
    score += 20;
    reasons.push('This website does not use a secure connection (no HTTPS).');
  }

  // Suspicious patterns
  let patternHits = 0;
  for (const pattern of SUSPICIOUS_URL_PATTERNS) {
    if (pattern.test(fullUrl)) {
      patternHits++;
    }
  }
  if (patternHits > 0) {
    score += patternHits * 20;
    reasons.push(`The web address has ${patternHits} suspicious feature(s).`);
  }

  // Phishing keywords in URL
  const PHISHING_KEYWORDS = ['login', 'signin', 'verify', 'update', 'confirm', 'account', 'secure', 'banking', 'password', 'credential', 'validate', 'authenticate', 'recover', 'suspended', 'unlock', 'reset', 'urgent', 'alert', 'warning', 'prize', 'winner', 'claim', 'lottery', 'refund'];
  const lowerUrl = fullUrl.toLowerCase();
  const kwHits = PHISHING_KEYWORDS.filter((kw) => lowerUrl.includes(kw));
  if (kwHits.length >= 2) {
    score += kwHits.length * 10;
    reasons.push(`The address contains words often used in scams: ${kwHits.slice(0, 3).join(', ')}.`);
  }

  // Suspicious TLDs
  const PHISHING_TLDS = ['.xyz', '.top', '.club', '.online', '.site', '.website', '.tech', '.info', '.biz', '.click', '.link', '.live', '.stream', '.download', '.win', '.loan', '.gq', '.cf', '.ga', '.ml', '.tk'];
  for (const tld of PHISHING_TLDS) {
    if (hostname.endsWith(tld)) {
      score += 20;
      reasons.push(`The website uses an unusual address ending (${tld}).`);
      break;
    }
  }

  score = Math.min(score, 100);
  const level = score >= 70 ? 'dangerous' : score >= 30 ? 'suspicious' : 'safe';
  return { level, score, reasons, details: { hostname, protocol: parsed.protocol } };
}

// ---------------------------------------------------------------------------
// Certificate error handling
// ---------------------------------------------------------------------------

/**
 * Block connections with invalid TLS certificates.
 */
function handleCertificateErrors() {
  app.on('certificate-error', (event, _webContents, _url, _error, _cert, callback) => {
    // Always reject invalid certificates
    event.preventDefault();
    callback(false);
  });
}

// ---------------------------------------------------------------------------
// App lifecycle
// ---------------------------------------------------------------------------

app.whenReady().then(() => {
  configureSession();
  setupNavigationGuard();
  handleCertificateErrors();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
