# AI Secure Browser

> **Safe Browsing for Everyone** — An accessible, AI-powered web browser designed to protect elderly and vulnerable users from online threats.

![Status: Active](https://img.shields.io/badge/status-active-brightgreen)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Languages: EN | AR](https://img.shields.io/badge/languages-EN%20%7C%20AR-orange)

---

## Overview

AI Secure Browser is an open-source project that provides a safe, easy-to-use web browsing experience for elderly users and people who are unfamiliar with online threats. It combines a Chrome Extension and a standalone Electron-based browser, both equipped with real-time threat detection, plain-language warnings, and proactive security tips.

### Goals

- **Protect** users from phishing, malware, and scam websites automatically
- **Educate** users with friendly, jargon-free security tips
- **Accessibility-first** design with large text, high-contrast mode, and bilingual support (English & Arabic)
- **No technical knowledge required** — works out of the box with sensible defaults

---

## Target Users

- Elderly individuals browsing the web independently
- Users with limited digital literacy
- Families seeking to protect vulnerable relatives online
- Schools and community centres supporting digital inclusion

---

## Features

### Phase 1 — Chrome Extension
- Real-time URL threat analysis (phishing, malware, typosquatting)
- Password strength checker with plain-language feedback
- Keyword-based content filtering
- Visual safety badge on every page
- Warning overlay for dangerous sites
- Bilingual UI (English & Arabic)

### Phase 2 — Electron Browser
- Full standalone browser built on Chromium via Electron
- Integrated safety status bar with colour-coded risk levels
- Multi-tab support with per-tab threat tracking
- Accessible navigation controls (large buttons, clear labels)
- Configurable settings: text size, high-contrast, home page, language
- Persistent security logs

### Phase 3 — AI & Bilingual Support
- Heuristic AI threat scoring (0–100 risk scale)
- Rotating security tips sidebar with topic-based categorisation
- Complete Arabic localisation with RTL layout support
- Accessibility enhancements: screen-reader friendly, keyboard navigation
- Structured JSON locale and translation files

---

## Screenshots

> _Screenshots will be added once the UI is finalised._

```
[ Address Bar with Safety Badge ]   [ Warning Overlay ]   [ Settings Modal ]
```

---

## Quick Start

### Chrome Extension

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** and select the `chrome-extension/` directory
4. The AI Secure Browser icon will appear in your toolbar

### Electron Browser

```bash
cd electron-app
npm install
npm start
```

---

## Directory Structure

```
ai-secure-browser/
├── chrome-extension/          # Phase 1: Chrome Extension
│   ├── lib/                   # Core security modules
│   │   ├── threat-detector.js
│   │   ├── password-checker.js
│   │   ├── keyword-filter.js
│   │   └── rules-database.js
│   ├── background.js
│   ├── content-script.js
│   ├── popup.html / popup.js / popup.css
│   └── manifest.json
│
├── electron-app/              # Phase 2 & 3: Standalone Browser
│   ├── main.js                # Electron main process
│   ├── preload.js             # Context bridge (IPC)
│   ├── index.html             # Browser UI shell
│   ├── src/
│   │   ├── i18n/              # Internationalisation
│   │   │   ├── i18n.js
│   │   │   ├── locales/       # en.json, ar.json
│   │   │   └── translations/  # alerts.json, tips.json, ui.json
│   │   ├── security/          # Threat analysis
│   │   │   ├── threat-analyzer.js
│   │   │   ├── content-analyzer.js
│   │   │   └── security-checker.js
│   │   ├── tips/              # Security tips engine
│   │   │   ├── tips-database.js
│   │   │   ├── tips-engine.js
│   │   │   └── tips-ui.js
│   │   ├── ui/                # UI components
│   │   └── utils/             # Config & logger
│   ├── styles/                # CSS stylesheets
│   └── assets/icons/          # App icons
│
├── docs/                      # Project documentation
├── tests/                     # Test suite
└── README.md
```

---

## Technology Stack

| Component | Technology |
|-----------|-----------|
| Chrome Extension | Manifest V3, Vanilla JS |
| Desktop Browser | Electron 28, Chromium |
| Threat Detection | Heuristic rules engine (no external API) |
| Internationalisation | Custom i18n system (EN/AR) |
| Styling | CSS3 with accessibility utilities |
| Testing | Node.js built-in test runner |

---

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — System design and component overview
- [Installation](docs/INSTALLATION.md) — Detailed setup instructions
- [API Reference](docs/API.md) — Module APIs
- [Development Guide](docs/DEVELOPMENT.md) — Contributing and extending the project
- [Roadmap](docs/ROADMAP.md) — Planned features and future work

---

## Contributing

Contributions are welcome! Please read the [Development Guide](docs/DEVELOPMENT.md) before opening a pull request.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Make your changes and add tests
4. Run `cd tests && node run-tests.js` to verify
5. Submit a pull request with a clear description

---

## License

This project is released under the [MIT License](LICENSE).

---

_Built with ❤️ to make the internet safer for everyone._
