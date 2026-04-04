/**
 * background.js
 * Background service worker for AI Secure Browser - Security Shield.
 *
 * Responsibilities:
 *  - Intercept tab navigations and analyse destination URLs
 *  - Block navigation to dangerous sites and redirect to built-in warning page
 *  - Store analysis results in chrome.storage.local
 *  - Update the extension badge (green / yellow / red)
 *  - Show Chrome notifications for threats
 *  - Respond to messages from popup.js and content-script.js
 */

importScripts(
  'lib/rules-database.js',
  'lib/threat-detector.js',
  'lib/keyword-filter.js',
  'lib/password-checker.js'
);

// ---------------------------------------------------------------------------
// Module initialisation
// ---------------------------------------------------------------------------
const detector = new ThreatDetector(RulesDatabase);
const keywordFilter = new KeywordFilter(RulesDatabase);
const passwordChecker = new PasswordChecker(RulesDatabase);

// In-memory cache: tabId → last analysis result (cleared on tab close)
const tabAnalysisCache = new Map();

// ---------------------------------------------------------------------------
// Badge helpers
// ---------------------------------------------------------------------------

/** Update the browser-action badge to reflect threat level. */
function setBadge(tabId, level) {
  const configs = {
    safe:       { text: '✓',  color: '#28a745' },
    suspicious: { text: '!',  color: '#ffc107' },
    dangerous:  { text: '✕',  color: '#dc3545' },
    unknown:    { text: '?',  color: '#6c757d' }
  };
  const cfg = configs[level] || configs.unknown;
  chrome.action.setBadgeText({ text: cfg.text, tabId });
  chrome.action.setBadgeBackgroundColor({ color: cfg.color, tabId });
}

// ---------------------------------------------------------------------------
// Notification helpers
// ---------------------------------------------------------------------------

/** Show a Chrome notification for suspicious or dangerous sites. */
function showThreatNotification(tabId, analysis) {
  const { level, reasons, url } = analysis;
  if (level === 'safe') return;

  const titles = {
    suspicious: '⚠️ Suspicious Website Detected',
    dangerous:  '🚨 DANGEROUS Website Blocked!'
  };
  const title = titles[level] || 'Security Alert';

  // Use the first reason or a generic message.
  const message = reasons.length > 0
    ? reasons[0]
    : 'This website may not be safe. Please be careful.';

  chrome.notifications.create(`asbx-threat-${tabId}-${Date.now()}`, {
    type: 'basic',
    iconUrl: 'icons/icon-48.png',
    title,
    message,
    priority: level === 'dangerous' ? 2 : 1,
    requireInteraction: level === 'dangerous'
  });
}

// ---------------------------------------------------------------------------
// Core analysis flow
// ---------------------------------------------------------------------------

/**
 * Analyse a URL and persist the result, then update badge and optionally
 * redirect the tab to the warning page.
 */
async function analyzeAndRespond(tabId, url) {
  try {
    // Skip non-HTTP(S) pages and internal Chrome pages.
    if (!url || !url.startsWith('http')) {
      setBadge(tabId, 'unknown');
      return;
    }

    const analysis = detector.analyzeURL(url);
    const keywordResult = keywordFilter.scanURL(url);

    // Merge keyword findings into the analysis.
    if (keywordResult.found && keywordResult.keywords.length > 0) {
      if (analysis.level === 'safe' && keywordResult.severity !== 'low') {
        analysis.level = 'suspicious';
        analysis.score = Math.max(analysis.score, 30);
      }
      analysis.keywordFindings = keywordResult;
    }

    // Store result for this tab.
    const storageKey = `asbx-tab-${tabId}`;
    const storageData = {
      url,
      analysis,
      timestamp: Date.now()
    };
    tabAnalysisCache.set(tabId, storageData);
    await chrome.storage.local.set({ [storageKey]: storageData });

    // Update badge.
    setBadge(tabId, analysis.level);

    // Show notification for threats.
    if (analysis.level !== 'safe') {
      showThreatNotification(tabId, analysis);
    }

    // Block navigation for dangerous sites by redirecting to warning page.
    if (analysis.level === 'dangerous') {
      const warningUrl = buildWarningPageURL(url, analysis);
      // Use a small delay to allow the tab to finish loading before redirect.
      setTimeout(() => {
        chrome.tabs.update(tabId, { url: warningUrl }).catch(() => {});
      }, 100);
    }

    // Inform the content script running in that tab.
    chrome.tabs.sendMessage(tabId, {
      type: 'ASBX_ANALYSIS_RESULT',
      analysis,
      url
    }).catch(() => {
      // Content script may not be ready yet — ignore.
    });

    return analysis;
  } catch (err) {
    console.error('[Background] analyzeAndRespond error:', err);
    setBadge(tabId, 'unknown');
  }
}

/**
 * Build a data: URI warning page URL with the threat details encoded.
 * Using a data URI avoids needing a bundled HTML page.
 */
function buildWarningPageURL(blockedUrl, analysis) {
  const reasons = (analysis.reasons || [])
    .map(r => `<li>${escapeHtml(r)}</li>`)
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>⛔ Dangerous Website Blocked</title>
  <style>
    body{font-family:Arial,sans-serif;background:#fee;margin:0;padding:40px;text-align:center}
    .container{max-width:600px;margin:0 auto;background:#fff;border-radius:12px;
      padding:40px;box-shadow:0 4px 20px rgba(220,53,69,.3)}
    h1{color:#dc3545;font-size:32px;margin-bottom:8px}
    .shield{font-size:80px;margin-bottom:16px}
    .url{word-break:break-all;background:#f8d7da;padding:12px;border-radius:8px;
      font-size:14px;color:#721c24;margin:16px 0}
    ul{text-align:left;color:#555;font-size:16px;line-height:1.8}
    .go-back{display:inline-block;margin-top:24px;padding:14px 32px;
      background:#28a745;color:#fff;border-radius:8px;text-decoration:none;
      font-size:18px;font-weight:bold}
    .go-back:hover{background:#218838}
    p{font-size:18px;color:#333;line-height:1.6}
  </style>
</head>
<body>
  <div class="container">
    <div class="shield">🛡️</div>
    <h1>Dangerous Website Blocked!</h1>
    <p>For your safety, AI Secure Browser has stopped you from visiting this website:</p>
    <div class="url">${escapeHtml(blockedUrl)}</div>
    <p><strong>Why was this blocked?</strong></p>
    <ul>${reasons || '<li>This website matches known dangerous site patterns.</li>'}</ul>
    <p>If you believe this is a mistake, please contact a family member or trusted person for help.</p>
    <a class="go-back" href="javascript:history.back()">← Go Back to Safety</a>
  </div>
</body>
</html>`;

  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}

/** Simple HTML escaping for user-facing strings. */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------------------------------------------------------------------
// Chrome event listeners
// ---------------------------------------------------------------------------

/** Analyse URL when a tab finishes loading. */
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    analyzeAndRespond(tabId, tab.url);
  }
});

/** Analyse URL when a new tab is created with a URL. */
chrome.tabs.onCreated.addListener((tab) => {
  if (tab.url && tab.url.startsWith('http')) {
    analyzeAndRespond(tab.id, tab.url);
  }
});

/** Intercept early-stage navigation before the page loads. */
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  // Only act on the main frame (not iframes).
  if (details.frameId !== 0) return;

  const url = details.url;
  if (!url || !url.startsWith('http')) return;

  try {
    // Quick check: is this a confirmed dangerous domain?
    let parsed;
    try { parsed = new URL(url); } catch { return; }

    const domain = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const maliciousCheck = detector.checkMaliciousDomain(domain);

    if (maliciousCheck.found) {
      // Confirmed dangerous — redirect immediately before the page loads.
      const analysis = {
        level: 'dangerous',
        score: 100,
        reasons: [`The website "${domain}" is on the known dangerous sites list.`]
      };
      const warningUrl = buildWarningPageURL(url, analysis);
      chrome.tabs.update(details.tabId, { url: warningUrl }).catch(() => {});
    }
  } catch (err) {
    console.error('[Background] onBeforeNavigate error:', err);
  }
});

/** Clean up storage when a tab is closed. */
chrome.tabs.onRemoved.addListener((tabId) => {
  tabAnalysisCache.delete(tabId);
  chrome.storage.local.remove(`asbx-tab-${tabId}`);
});

/** Handle messages from popup.js and content-script.js. */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type } = message;

  // Popup requesting current tab analysis
  if (type === 'ASBX_GET_ANALYSIS') {
    const tabId = message.tabId;
    const cached = tabAnalysisCache.get(tabId);
    if (cached) {
      sendResponse({ success: true, data: cached });
    } else {
      // Fetch from storage.
      chrome.storage.local.get(`asbx-tab-${tabId}`, (result) => {
        const data = result[`asbx-tab-${tabId}`] || null;
        sendResponse({ success: true, data });
      });
      return true; // Keep channel open for async response.
    }
    return true;
  }

  // Popup requesting fresh re-analysis
  if (type === 'ASBX_REANALYZE') {
    chrome.tabs.get(message.tabId, async (tab) => {
      if (chrome.runtime.lastError || !tab) {
        sendResponse({ success: false, error: 'Tab not found.' });
        return;
      }
      const analysis = await analyzeAndRespond(tab.id, tab.url);
      sendResponse({ success: true, analysis });
    });
    return true;
  }

  // Content script reporting page content for keyword scanning
  if (type === 'ASBX_PAGE_CONTENT') {
    // Use sender.tab.id (authoritative) rather than trusting the message field.
    const tabId = sender.tab && sender.tab.id;
    const { url, title, content } = message;
    if (!tabId) {
      sendResponse({ success: false, error: 'Could not determine tab ID.' });
      return true;
    }
    try {
      const filterResult = keywordFilter.getFilterResult(url, title, content);

      // Merge findings with existing analysis in storage.
      const storageKey = `asbx-tab-${tabId}`;
      chrome.storage.local.get(storageKey, (items) => {
        const existing = items[storageKey] || {};
        const updatedAnalysis = existing.analysis || { level: 'safe', reasons: [], score: 0 };

        if (filterResult.found) {
          updatedAnalysis.keywordFindings = filterResult;

          if (filterResult.severity === 'high' && updatedAnalysis.level === 'safe') {
            updatedAnalysis.level = 'suspicious';
            updatedAnalysis.score = Math.max(updatedAnalysis.score, 40);
            updatedAnalysis.reasons = updatedAnalysis.reasons || [];
            updatedAnalysis.reasons.push(filterResult.summary);
          }

          setBadge(tabId, updatedAnalysis.level);
          chrome.storage.local.set({ [storageKey]: { ...existing, analysis: updatedAnalysis } });

          // Inform content script if level changed.
          if (updatedAnalysis.level !== 'safe') {
            chrome.tabs.sendMessage(tabId, {
              type: 'ASBX_ANALYSIS_RESULT',
              analysis: updatedAnalysis,
              url
            }).catch(() => {});
          }
        }
      });

      sendResponse({ success: true, filterResult });
    } catch (err) {
      sendResponse({ success: false, error: err.message });
    }
    return true;
  }

  // Content script reporting password field interaction
  if (type === 'ASBX_CHECK_PASSWORD') {
    const { password } = message;
    try {
      const result = passwordChecker.evaluateStrength(password);
      sendResponse({ success: true, result });
    } catch (err) {
      sendResponse({ success: false, error: err.message });
    }
    return true;
  }

  // Default — unrecognised message type
  sendResponse({ success: false, error: 'Unknown message type.' });
  return true;
});

// ---------------------------------------------------------------------------
// Extension install / update handler
// ---------------------------------------------------------------------------
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Set default settings on first install.
    chrome.storage.local.set({
      'asbx-settings': {
        language: 'en',
        notificationsEnabled: true,
        blockDangerousSites: true,
        showPasswordStrength: true
      }
    });

    // Welcome notification.
    chrome.notifications.create('asbx-welcome', {
      type: 'basic',
      iconUrl: 'icons/icon-48.png',
      title: '🛡️ AI Secure Browser is active!',
      message: 'Your security shield is now protecting you. Click the extension icon for details.',
      priority: 1
    });
  }
});
