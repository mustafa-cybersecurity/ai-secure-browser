# AI Secure Browser

> **Safe Browsing for Everyone** — An AI-powered, accessible web browser and Chrome extension designed to protect elderly and vulnerable users from online threats.

![Status: Active](https://img.shields.io/badge/status-active-brightgreen)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Languages: EN | AR](https://img.shields.io/badge/languages-EN%20%7C%20AR-orange)
![Node: 18+](https://img.shields.io/badge/node-18%2B-green)

---

## What is this?

AI Secure Browser protects users who may be unfamiliar with online threats — phishing, malware, scams — by automatically analysing every website visited and providing plain-language warnings. It comes in two forms:

- **Chrome Extension** — adds real-time protection to your existing Chrome browser
- **Electron Browser** — a fully standalone, accessible browser with all protections built in

All threat detection is performed **locally** — no data is sent to external servers.

---

## Features

| Feature | Extension | Electron Browser |
|---------|-----------|-----------------|
| Real-time URL threat analysis | ✅ | ✅ |
| Known malicious domain blocking | ✅ | ✅ |
| Phishing pattern detection | ✅ | ✅ |
| Typosquatting detection | ✅ | ✅ |
| Password strength checker | ✅ | ✅ |
| Page content keyword filtering | ✅ | ✅ |
| Plain-language warnings | ✅ | ✅ |
| English & Arabic (RTL) UI | ✅ | ✅ |
| Multi-tab support | — | ✅ |
| Rotating security tips | — | ✅ |
| Large-text accessibility mode | — | ✅ |
| High-contrast mode | — | ✅ |
| Configurable home page | — | ✅ |

---

## Quick Start

### Chrome Extension

```bash
git clone https://github.com/your-org/ai-secure-browser.git
```

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select `chrome-extension/`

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
├── chrome-extension/          Chrome Extension (Manifest V3)
│   └── lib/                   Threat detection, password checker, keyword filter
├── electron-app/              Standalone Electron browser
│   └── src/
│       ├── i18n/              Locale files (en, ar) + translation files
│       ├── security/          URL & content analysis modules
│       ├── tips/              Security tips engine
│       └── ui/                Browser UI components
├── docs/                      Project documentation
└── tests/                     Automated test suite (137 tests, Node.js only)
```

---

## Technology Stack

- **Chrome Extension:** Manifest V3, Vanilla JS
- **Desktop Browser:** Electron 28, Chromium webview
- **Threat Detection:** Local heuristic engine (no API key, no cloud)
- **Internationalisation:** Custom i18n system with JSON locale files
- **Testing:** Node.js built-in assertions (no external framework)

---

## Documentation

| Document | Description |
|----------|-------------|
| [docs/README.md](docs/README.md) | Full project overview |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design and component diagrams |
| [docs/INSTALLATION.md](docs/INSTALLATION.md) | Detailed installation instructions |
| [docs/API.md](docs/API.md) | API reference for all modules |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Contributing and extending the project |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Completed phases and future plans |

---

## Running Tests

```bash
cd tests
node run-tests.js
```

---

## Contributing

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for the full contributing guide.

---

## License

MIT — see [LICENSE](LICENSE) for details.

---

_Built with ❤️ to make the internet safer for everyone._
