# Architecture — AI Secure Browser

## System Overview

AI Secure Browser is structured as two deployable products sharing a common security philosophy: all threat detection is performed **locally** with no external network calls, ensuring privacy and offline functionality.

```
┌──────────────────────────────────────────────────────────────────┐
│                       AI Secure Browser                          │
│                                                                  │
│   ┌─────────────────────────┐  ┌──────────────────────────────┐ │
│   │   Chrome Extension      │  │    Electron Browser          │ │
│   │   (Phase 1)             │  │    (Phase 2 & 3)             │ │
│   │                         │  │                              │ │
│   │  ┌─────────────────┐    │  │  ┌──────────────────────┐   │ │
│   │  │ ThreatDetector  │    │  │  │  ThreatAnalyzer      │   │ │
│   │  │ PasswordChecker │    │  │  │  ContentAnalyzer     │   │ │
│   │  │ KeywordFilter   │    │  │  │  SecurityChecker     │   │ │
│   │  │ RulesDatabase   │    │  │  │  TipsEngine          │   │ │
│   │  └─────────────────┘    │  │  │  i18n                │   │ │
│   │                         │  │  └──────────────────────┘   │ │
│   └─────────────────────────┘  └──────────────────────────────┘ │
│                                                                  │
│              ┌────────────────────────┐                         │
│              │  Shared Security Rules │                         │
│              │  (mirrored in both)    │                         │
│              └────────────────────────┘                         │
└──────────────────────────────────────────────────────────────────┘
```

---

## Phase 1: Chrome Extension Architecture

```
chrome-extension/
│
├── manifest.json          MV3 manifest: permissions, CSP, service worker
│
├── background.js          Service worker
│   └── Listens for tab navigation events
│   └── Calls ThreatDetector.analyzeURL()
│   └── Sends results to content-script via chrome.tabs.sendMessage
│
├── content-script.js      Injected into every page
│   └── Listens for messages from background
│   └── Shows warning overlay for dangerous/suspicious pages
│   └── Monitors password input fields
│   └── Calls PasswordChecker on password fields
│   └── Calls KeywordFilter on page body text
│
├── popup.js / popup.html  Toolbar popup
│   └── Displays current page safety status
│   └── Shows password strength checker UI
│
└── lib/
    ├── rules-database.js  Central rules (malicious domains, patterns, etc.)
    ├── threat-detector.js Analyses URLs; returns { level, score, reasons }
    ├── password-checker.js Evaluates password entropy and strength
    └── keyword-filter.js  Scans page text for dangerous content patterns
```

### Message Flow (Chrome Extension)

```
 User navigates to URL
        │
        ▼
 background.js (service worker)
   ThreatDetector.analyzeURL(url)
        │
        ├── safe ──────────────────► (no action)
        │
        ├── suspicious ────────────► content-script: show banner
        │
        └── dangerous ─────────────► content-script: show blocking overlay
                                      + chrome.action badge update
```

---

## Phase 2: Electron Browser Architecture

```
electron-app/
│
├── main.js                Main process (Node.js)
│   └── Creates BrowserWindow with preload script
│   └── Listens for IPC messages (security checks, settings)
│   └── Manages app lifecycle and menus
│
├── preload.js             Context bridge
│   └── Exposes safe IPC channels to renderer via contextBridge
│   └── window.electronAPI: { analyzeUrl, checkContent, getSettings, … }
│
├── index.html             Renderer process shell
│   └── Browser chrome: address bar, nav buttons, tab bar
│   └── Embeds <webview> for actual web content
│
└── src/
    ├── security/
    │   ├── threat-analyzer.js   Self-contained URL scoring (mirrors MV3 lib)
    │   ├── content-analyzer.js  Analyses loaded page content
    │   └── security-checker.js  Orchestrates all security checks
    │
    ├── tips/
    │   ├── tips-database.js     All security tips, tagged by category
    │   ├── tips-engine.js       Selects and schedules tips
    │   └── tips-ui.js           Renders the tips sidebar
    │
    ├── i18n/
    │   ├── i18n.js              Runtime translation engine
    │   ├── locales/             en.json, ar.json — structured UI strings
    │   └── translations/        alerts.json, tips.json, ui.json
    │
    ├── ui/
    │   ├── address-bar.js       URL input with safety indicator
    │   ├── browser-window.js    Webview wrapper and event handling
    │   ├── navigation-controls.js  Back/forward/refresh/home
    │   ├── safety-status.js     Colour-coded risk display
    │   └── tab-manager.js       Multi-tab state management
    │
    └── utils/
        ├── config.js            User settings persistence
        └── logger.js            Structured logging
```

### IPC Data Flow (Electron)

```
 Renderer (index.html)              Main Process (main.js)
        │                                    │
        │  window.electronAPI.analyzeUrl(url)│
        │ ─────────────────────────────────► │
        │                                    │  ThreatAnalyzer.analyze(url)
        │                                    │  ContentAnalyzer.check(content)
        │                                    │  SecurityChecker.run()
        │                                    │
        │  { level, score, reasons }         │
        │ ◄───────────────────────────────── │
        │                                    │
  SafetyStatus.update(result)               │
  (show badge / overlay / banner)           │
```

---

## Security Layer

Every URL analysis passes through a multi-stage pipeline:

```
URL Input
   │
   ▼
┌──────────────────────────────────────────────┐
│  Stage 1: Whitelist Check                    │
│  Is the domain in SAFE_DOMAINS?              │
│  → YES: return { level: 'safe', score: 0 }   │
└──────────────────────┬───────────────────────┘
                       │ NO
                       ▼
┌──────────────────────────────────────────────┐
│  Stage 2: Blacklist Check                    │
│  Is the domain in MALICIOUS_DOMAINS?         │
│  → YES: score += 100                         │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│  Stage 3: Protocol Check                     │
│  HTTP (not HTTPS)? → score += 20             │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│  Stage 4: Pattern Matching                   │
│  - IP address URL?     → score += 35         │
│  - Excess subdomains?  → score += 25         │
│  - Brand impersonation?→ score += 50         │
│  - Overly long domain? → score += 30         │
│  - Many hyphens?       → score += 20         │
│  - Sensitive URL params?→ score += 25        │
│  - URL shortener?      → score += 15         │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│  Stage 5: Phishing Keywords in URL           │
│  e.g. "login", "verify", "account"           │
│  → score += 15 per keyword (max 3)           │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│  Stage 6: Suspicious TLD                     │
│  e.g. .xyz, .top, .tk, .ml                   │
│  → score += 20                               │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│  Stage 7: Typosquatting (Levenshtein)        │
│  Close to a brand domain? → score += 50      │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
   Score → Level mapping:
   ≥ 70  → dangerous
   ≥ 30  → suspicious
   < 30  → safe
```

---

## i18n System

```
i18n.js (runtime)
   │
   ├── Loads locale from localStorage ('en' or 'ar')
   │
   ├── Applies translations to all DOM elements with [data-i18n] attributes
   │     e.g. <button data-i18n="nav.go">Go</button>
   │
   ├── Sets document.dir = 'rtl' for Arabic, 'ltr' for English
   │
   └── Provides t(key) helper for dynamic string lookup
          e.g. t('warnings.dangerous_title') → "⛔ This website may be dangerous!"

Locale files (locales/):
   en.json  — English UI strings (structured by section)
   ar.json  — Arabic UI strings (same key structure)

Translation files (translations/):
   alerts.json — Alert messages per language
   tips.json   — Security tips per language
   ui.json     — General UI labels per language
```

---

## Tips System Architecture

```
tips-database.js
   └── Array of tip objects: { id, category, en, ar, icon }
   └── Categories: phishing, password, scam, malware, general

tips-engine.js
   └── Selects tips based on:
         - Current page threat context (contextual tips)
         - Time since last tip (periodic tips)
         - Tips already shown (avoids repetition)
   └── Provides: getNextTip(), getTipsByCategory(), markShown()

tips-ui.js
   └── Renders the collapsible tips sidebar
   └── Supports language switching mid-session
   └── Shows tip history panel
```

---

## Technology Choices

| Decision | Rationale |
|----------|-----------|
| No external threat API | Privacy-first; works offline; no API key required |
| Electron over NW.js | Larger community, better security model, active maintenance |
| Manifest V3 | Required by Chrome; future-proof extension platform |
| Vanilla JS (no framework) | Minimal dependencies; easier for contributors; smaller bundle |
| Local JSON locale files | Simple to extend; no build step required for translations |
| Heuristic scoring | Transparent, auditable, no ML model required for v1 |
