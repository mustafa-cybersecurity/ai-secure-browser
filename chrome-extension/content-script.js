/**
 * content-script.js
 * Injected into every page by the AI Secure Browser extension.
 *
 * Responsibilities:
 *  - Scan visible page content for threat keywords
 *  - Show inline warning banners when threats are detected
 *  - Detect password fields and display real-time strength indicators
 *  - Listen for analysis results from background.js
 *  - Use MutationObserver for dynamically added password fields
 */

(() => {
  'use strict';

  // Guard: prevent double-injection on navigations within an SPA.
  if (window.__asbxInjected) return;
  window.__asbxInjected = true;

  // ---------------------------------------------------------------------------
  // Constants
  // ---------------------------------------------------------------------------
  const ASBX_PREFIX = 'asbx';
  const BANNER_ID = `${ASBX_PREFIX}-alert-banner`;
  const STRENGTH_CLASS = `${ASBX_PREFIX}-strength-indicator`;
  const TIP_SHOW_DELAY = 2000; // ms before tip appears on suspicious pages

  // ---------------------------------------------------------------------------
  // Utility: escape HTML
  // ---------------------------------------------------------------------------
  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------------------------------------------------------------------------
  // Banner rendering
  // ---------------------------------------------------------------------------

  /**
   * Create and inject a dismissible alert banner at the top of the page.
   * @param {'dangerous'|'suspicious'|'safe'} level
   * @param {string} title
   * @param {string[]} reasons
   */
  function showAlertBanner(level, title, reasons) {
    // Remove any existing banner first.
    removeAlertBanner();

    const banner = document.createElement('div');
    banner.id = BANNER_ID;
    banner.setAttribute('role', 'alert');
    banner.setAttribute('aria-live', 'assertive');
    banner.className = `${ASBX_PREFIX}-alert-banner ${ASBX_PREFIX}-alert-${level}`;

    const icon = level === 'dangerous' ? '🚨' : level === 'suspicious' ? '⚠️' : '✅';
    const reasonsHTML = reasons.length > 0
      ? `<ul class="${ASBX_PREFIX}-reasons">${reasons.map(r => `<li>${escHtml(r)}</li>`).join('')}</ul>`
      : '';

    banner.innerHTML = `
      <div class="${ASBX_PREFIX}-banner-inner">
        <span class="${ASBX_PREFIX}-banner-icon" aria-hidden="true">${icon}</span>
        <div class="${ASBX_PREFIX}-banner-content">
          <strong class="${ASBX_PREFIX}-banner-title">${escHtml(title)}</strong>
          ${reasonsHTML}
        </div>
        <button class="${ASBX_PREFIX}-close-btn" aria-label="Dismiss security alert" title="Close">✕</button>
      </div>
    `;

    banner.querySelector(`.${ASBX_PREFIX}-close-btn`).addEventListener('click', removeAlertBanner);

    // Insert as the very first child of body so it sits above everything.
    if (document.body) {
      document.body.insertBefore(banner, document.body.firstChild);
      // Offset the page body slightly to prevent banner overlap.
      document.body.style.paddingTop = `${banner.offsetHeight + 8}px`;
    }
  }

  function removeAlertBanner() {
    const existing = document.getElementById(BANNER_ID);
    if (existing) {
      existing.remove();
      // Restore body padding.
      document.body.style.paddingTop = '';
    }
  }

  // ---------------------------------------------------------------------------
  // Security tip popup
  // ---------------------------------------------------------------------------

  const SECURITY_TIPS = [
    'Never enter your password on a website unless you typed the address yourself.',
    'If a website asks for your bank details unexpectedly, close the tab immediately.',
    'Real companies never ask for gift cards as payment.',
    'When in doubt, call the company directly using the phone number on their official website.',
    'Look for a padlock icon (🔒) in your address bar — it means the connection is secure.',
    'If you receive an urgent email asking you to act immediately, take a moment to pause and verify.',
    'No government agency will contact you asking for immediate payment.',
    'Never share your passwords or PIN numbers — not even with family members.',
    'Keep your browser and computer updated to stay protected.',
    'If something looks too good to be true, it usually is.'
  ];

  function showSecurityTip() {
    const existing = document.getElementById(`${ASBX_PREFIX}-tip`);
    if (existing) return;

    const tip = SECURITY_TIPS[Math.floor(Math.random() * SECURITY_TIPS.length)];
    const tipEl = document.createElement('div');
    tipEl.id = `${ASBX_PREFIX}-tip`;
    tipEl.className = `${ASBX_PREFIX}-security-tip-popup`;
    tipEl.innerHTML = `
      <span class="${ASBX_PREFIX}-tip-icon" aria-hidden="true">💡</span>
      <span class="${ASBX_PREFIX}-tip-text">${escHtml(tip)}</span>
      <button class="${ASBX_PREFIX}-tip-close" aria-label="Close tip">✕</button>
    `;
    tipEl.querySelector(`.${ASBX_PREFIX}-tip-close`).addEventListener('click', () => tipEl.remove());
    document.body && document.body.appendChild(tipEl);
  }

  // ---------------------------------------------------------------------------
  // Password strength indicator
  // ---------------------------------------------------------------------------

  /**
   * Build and insert the password strength indicator element after a password field.
   * @param {HTMLInputElement} input
   * @returns {HTMLElement} The indicator element
   */
  function createStrengthIndicator(input) {
    const wrapper = document.createElement('div');
    wrapper.className = `${ASBX_PREFIX}-strength-wrapper`;
    wrapper.setAttribute('aria-live', 'polite');

    const bar = document.createElement('div');
    bar.className = `${ASBX_PREFIX}-strength-bar-track`;
    const barFill = document.createElement('div');
    barFill.className = `${ASBX_PREFIX}-strength-bar-fill`;
    bar.appendChild(barFill);

    const label = document.createElement('span');
    label.className = `${ASBX_PREFIX}-strength-label`;
    label.textContent = 'Password strength: enter a password to check';

    const suggestions = document.createElement('div');
    suggestions.className = `${ASBX_PREFIX}-strength-suggestions`;

    wrapper.appendChild(bar);
    wrapper.appendChild(label);
    wrapper.appendChild(suggestions);

    // Insert after the input (or after its parent label).
    const insertAfter = input.parentElement || input;
    insertAfter.insertAdjacentElement('afterend', wrapper);

    return { wrapper, barFill, label, suggestions };
  }

  /**
   * Update the strength indicator UI based on evaluation result.
   */
  function updateStrengthIndicator(elements, evalResult) {
    const { barFill, label, suggestions } = elements;
    const { strength, score } = evalResult;

    const colours = { weak: '#dc3545', medium: '#ffc107', strong: '#28a745' };
    const labels = {
      weak: `⚠️ Weak password (${score}/100) — please make it stronger`,
      medium: `🔶 Moderate password (${score}/100) — could be better`,
      strong: `✅ Strong password (${score}/100) — great choice!`
    };

    barFill.style.width = `${score}%`;
    barFill.style.background = colours[strength] || colours.weak;
    label.textContent = labels[strength] || labels.weak;
    label.style.color = colours[strength] || colours.weak;

    // Show top suggestion if any.
    const topSuggestion = (evalResult.suggestions || []).find(s => s.startsWith('❌') || s.startsWith('⚠️'));
    suggestions.textContent = topSuggestion || '';
  }

  /**
   * Attach real-time strength checking to a password input field.
   * @param {HTMLInputElement} passwordInput
   */
  function attachPasswordChecker(passwordInput) {
    // Skip if already instrumented.
    if (passwordInput.dataset.asbxChecked) return;
    passwordInput.dataset.asbxChecked = 'true';

    const elements = createStrengthIndicator(passwordInput);

    // Throttled input handler.
    let debounceTimer = null;
    passwordInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const pwd = passwordInput.value;
        if (!pwd) {
          elements.barFill.style.width = '0';
          elements.label.textContent = 'Password strength: enter a password to check';
          elements.suggestions.textContent = '';
          return;
        }

        // Request evaluation from background (avoids duplicating library in content script).
        chrome.runtime.sendMessage(
          { type: 'ASBX_CHECK_PASSWORD', password: pwd },
          (response) => {
            if (chrome.runtime.lastError || !response || !response.success) return;
            updateStrengthIndicator(elements, response.result);
          }
        );
      }, 300);
    });
  }

  /**
   * Find and instrument all visible password fields on the page.
   */
  function findAndAttachPasswordCheckers() {
    const fields = document.querySelectorAll('input[type="password"]');
    fields.forEach(f => attachPasswordChecker(f));
  }

  // ---------------------------------------------------------------------------
  // Page content scanning
  // ---------------------------------------------------------------------------

  /**
   * Extract visible text content from the page (up to 50 kB to stay efficient).
   */
  function extractPageContent() {
    try {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            const parent = node.parentElement;
            if (!parent) return NodeFilter.FILTER_REJECT;
            const style = window.getComputedStyle(parent);
            if (style.display === 'none' || style.visibility === 'hidden') {
              return NodeFilter.FILTER_REJECT;
            }
            const tag = parent.tagName.toLowerCase();
            if (['script', 'style', 'noscript', 'iframe'].includes(tag)) {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
        }
      );

      const parts = [];
      let totalLen = 0;
      let node;
      while ((node = walker.nextNode()) && totalLen < 50000) {
        const text = node.nodeValue.trim();
        if (text) {
          parts.push(text);
          totalLen += text.length;
        }
      }
      return parts.join(' ');
    } catch {
      return '';
    }
  }

  /**
   * Send page content to background.js for keyword scanning.
   */
  function sendPageContentForAnalysis() {
    const content = extractPageContent();
    if (!content) return;

    chrome.runtime.sendMessage({
      type: 'ASBX_PAGE_CONTENT',
      tabId: undefined, // background will use sender.tab.id
      url: window.location.href,
      title: document.title,
      content
    }).catch(() => {});
  }

  // ---------------------------------------------------------------------------
  // Message handler (from background.js)
  // ---------------------------------------------------------------------------

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type !== 'ASBX_ANALYSIS_RESULT') return false;

    const { analysis } = message;
    if (!analysis) return false;

    if (analysis.level === 'dangerous') {
      showAlertBanner(
        'dangerous',
        '🚨 DANGER: This website has been flagged as dangerous!',
        analysis.reasons || []
      );
      setTimeout(showSecurityTip, TIP_SHOW_DELAY);

    } else if (analysis.level === 'suspicious') {
      showAlertBanner(
        'suspicious',
        '⚠️ Caution: This website looks suspicious.',
        analysis.reasons || []
      );
      setTimeout(showSecurityTip, TIP_SHOW_DELAY);

    } else {
      // Safe — remove any leftover banners.
      removeAlertBanner();
    }
  });

  // ---------------------------------------------------------------------------
  // MutationObserver — watch for dynamically added password fields
  // ---------------------------------------------------------------------------

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        // Check the added node itself.
        if (node.tagName === 'INPUT' && node.type === 'password') {
          attachPasswordChecker(node);
        }
        // Check descendants.
        node.querySelectorAll && node.querySelectorAll('input[type="password"]')
          .forEach(f => attachPasswordChecker(f));
      }
    }
  });

  // ---------------------------------------------------------------------------
  // Initialisation (runs after DOM is ready)
  // ---------------------------------------------------------------------------

  function init() {
    // Instrument any password fields already in the DOM.
    findAndAttachPasswordCheckers();

    // Watch for future password fields (SPAs, dynamic forms).
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    // Send page content for keyword analysis with a short delay to allow
    // the page to finish rendering its visible text.
    setTimeout(sendPageContentForAnalysis, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
