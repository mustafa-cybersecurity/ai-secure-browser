# Roadmap — AI Secure Browser

## Released

### ✅ Phase 1 — Chrome Extension

**Goal:** Provide an immediately usable safety layer for Chrome users.

| Feature | Status |
|---------|--------|
| URL threat analysis (phishing, malware, typosquatting) | ✅ Done |
| Password strength checker with plain-language feedback | ✅ Done |
| Keyword-based content filtering | ✅ Done |
| Visual safety badge on every page | ✅ Done |
| Blocking overlay for dangerous sites | ✅ Done |
| Warning banner for suspicious sites | ✅ Done |
| Bilingual UI (English & Arabic) | ✅ Done |
| Manifest V3 compliance | ✅ Done |

---

### ✅ Phase 2 — Electron Standalone Browser

**Goal:** Deliver a full, accessible browser that requires zero configuration.

| Feature | Status |
|---------|--------|
| Electron browser shell with Chromium webview | ✅ Done |
| Integrated safety status bar | ✅ Done |
| Multi-tab support with per-tab threat tracking | ✅ Done |
| Large-button accessible navigation controls | ✅ Done |
| Settings panel (text size, high contrast, language, home page) | ✅ Done |
| Persistent user settings via localStorage | ✅ Done |
| IPC bridge between main and renderer processes | ✅ Done |
| Structured security logging | ✅ Done |

---

### ✅ Phase 3 — AI Heuristics & Bilingual Support

**Goal:** Elevate threat detection and make the UI fully accessible in two languages.

| Feature | Status |
|---------|--------|
| Heuristic AI threat scoring (0–100 risk scale) | ✅ Done |
| 9-stage URL analysis pipeline | ✅ Done |
| Levenshtein-based typosquatting detection | ✅ Done |
| Brand impersonation pattern matching | ✅ Done |
| Rotating security tips engine | ✅ Done |
| Tips sidebar with contextual tip selection | ✅ Done |
| Full Arabic localisation (RTL layout) | ✅ Done |
| Structured JSON locale and translation files | ✅ Done |
| Content analysis post page-load | ✅ Done |
| Accessibility: high contrast, font scaling, screen reader support | ✅ Done |

---

## Planned

### 🔜 Phase 4 — Enhanced Detection

| Feature | Priority | Notes |
|---------|----------|-------|
| Certificate transparency log checking | High | Detect newly-registered domains used for phishing |
| Safe Browsing API integration (optional) | Medium | Opt-in; respects privacy |
| IDN homograph attack detection | High | e.g. `pаypal.com` with Cyrillic 'а' |
| URL reputation caching | Medium | Avoid re-analysing the same URL |
| Enhanced content analysis (form action inspection) | High | Detect forms submitting to external domains |

---

### 🔜 Phase 5 — Voice & Accessibility

| Feature | Priority | Notes |
|---------|----------|-------|
| Voice alerts for dangerous sites | High | Read warning text aloud using Web Speech API |
| Voice command navigation | Medium | "Go to Google", "Go back" |
| Screen magnifier integration | Medium | System-level zoom integration |
| Simplified "safe mode" UI | High | Single-column layout, even larger text |
| Family/carer dashboard | Medium | Remote monitoring and configuration |

---

### 🔜 Phase 6 — Machine Learning

| Feature | Priority | Notes |
|---------|----------|-------|
| On-device ML threat scoring | Medium | TensorFlow Lite model, no cloud required |
| Adaptive phishing keyword learning | Medium | Update keyword weights based on new threats |
| Anomaly detection for page structure | Low | Detect unusual login page layouts |
| Federated learning for rule updates | Low | Community-contributed threat intelligence, privacy-preserving |

---

### 🔜 Phase 7 — Multi-Language Expansion

| Language | Priority |
|----------|----------|
| French | Medium |
| Spanish | Medium |
| Urdu | Medium |
| Turkish | Low |
| Persian (Farsi) | Low |
| Hindi | Low |

---

## Non-Goals

The following are explicitly out of scope for this project:

- **Cloud-based threat scanning** — all detection remains local to protect user privacy
- **Browser history sync** — no user data leaves the device
- **Advertising or monetisation** — this is a public-benefit, open-source project
- **Social media integration** — out of scope for the target use case

---

## Contributing to the Roadmap

If you have a feature request or see a threat type not covered by the current rules:

1. Open an issue with the label `roadmap`
2. Describe the threat, who it targets, and how it should be detected
3. If you can implement it, link your PR to the issue

Community-contributed threat rules are particularly welcome. See the [Development Guide](DEVELOPMENT.md) for how to add new security rules.
