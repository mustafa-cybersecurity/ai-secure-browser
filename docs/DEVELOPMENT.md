# Development Guide — AI Secure Browser

## Development Environment Setup

### 1. Clone and explore

```bash
git clone https://github.com/your-org/ai-secure-browser.git
cd ai-secure-browser
```

### 2. Install dependencies

```bash
cd electron-app && npm install && cd ..
```

### 3. Start the Electron browser in development mode

```bash
cd electron-app && npm run dev
```

This starts Electron with DevTools open.

### 4. Load the Chrome Extension

1. Open `chrome://extensions`
2. Enable Developer mode
3. Click **Load unpacked** → select `chrome-extension/`

---

## Project Structure Walkthrough

```
ai-secure-browser/
│
├── chrome-extension/          Browser extension (MV3)
│   ├── lib/                   Shared security modules (no browser APIs)
│   │   ├── rules-database.js  All threat rules — edit this to add rules
│   │   ├── threat-detector.js URL analysis engine
│   │   ├── password-checker.js Password strength evaluator
│   │   └── keyword-filter.js  Content scanner
│   ├── background.js          Service worker — navigation event listener
│   ├── content-script.js      Page-level script — shows warnings
│   ├── popup.html/js/css       Toolbar popup
│   └── manifest.json          Extension manifest
│
├── electron-app/
│   ├── main.js                Electron main process — window & IPC setup
│   ├── preload.js             Context bridge API exposed to renderer
│   ├── index.html             Browser shell UI
│   ├── src/
│   │   ├── security/          Self-contained security modules for renderer
│   │   ├── tips/              Tips database, engine, and UI renderer
│   │   ├── i18n/              Translation system and locale files
│   │   ├── ui/                UI component modules
│   │   └── utils/             Config and logger utilities
│   └── styles/                CSS stylesheets
│
├── docs/                      Project documentation
└── tests/                     Test suite
    ├── chrome-extension/      Tests for extension modules
    ├── electron-app/          Tests for Electron modules
    └── run-tests.js           Test runner
```

---

## How to Add New Security Rules

### Adding a malicious domain

Edit `chrome-extension/lib/rules-database.js` and add the domain to `MALICIOUS_DOMAINS`:

```js
MALICIOUS_DOMAINS: [
  // ... existing entries ...
  'new-phishing-site.com',  // ← add here
],
```

Also update the mirrored list in `electron-app/src/security/threat-analyzer.js`:

```js
const MALICIOUS_DOMAINS = new Set([
  // ... existing entries ...
  'new-phishing-site.com',  // ← add here
]);
```

### Adding a suspicious URL pattern

Edit `SUSPICIOUS_URL_PATTERNS` in both files:

```js
{
  re: /your-regex-pattern/,
  weight: 30,  // points added to threat score
  reason: 'Plain-language explanation shown to the user.'
},
```

Weight guidelines:
- **10–20**: Minor indicator (e.g., URL shortener)
- **25–40**: Moderate risk (e.g., sensitive params in URL)
- **50–100**: High confidence indicator (e.g., brand impersonation)

### Adding a phishing keyword

Add to `PHISHING_KEYWORDS` in both rule files:

```js
PHISHING_KEYWORDS: [
  // ... existing ...
  'newkeyword',
],
```

---

## How to Add New Translations

### Step 1 — Add a new language locale file

Create `electron-app/src/i18n/locales/<lang-code>.json` following the same key structure as `en.json`:

```json
{
  "app": {
    "title": "...",
    "subtitle": "..."
  },
  "nav": { ... },
  ...
}
```

### Step 2 — Add translations for alerts, tips, and UI

Add the new language key to each translation file in `electron-app/src/i18n/translations/`:

```json
{
  "en": { ... },
  "ar": { ... },
  "fr": {           ← new language
    "malicious_site": "Ce site Web a été identifié comme dangereux..."
  }
}
```

### Step 3 — Register the language in i18n.js

Update `electron-app/src/i18n/i18n.js` to include the new locale:

```js
const SUPPORTED_LANGUAGES = ['en', 'ar', 'fr'];
```

And add to the settings UI (in `index.html` and the settings modal):

```html
<option value="fr">Français</option>
```

### Step 4 — For RTL languages

If the new language is right-to-left, ensure `i18n.js` sets `dir="rtl"` for it:

```js
const RTL_LANGUAGES = ['ar', 'he', 'fa', 'ur'];
```

---

## How to Add New Security Tips

Edit `electron-app/src/tips/tips-database.js` and add an entry to the tips array:

```js
{
  id: 'phishing_tip_9',
  category: 'phishing',      // phishing | password | scam | malware | general
  en: 'Your English tip text here.',
  ar: 'نص نصيحتك هنا.',       // Arabic translation
  icon: '🎣'                  // Emoji icon for visual context
},
```

Also add the tip text to `electron-app/src/i18n/translations/tips.json` for consistency:

```json
{
  "en": {
    "phishing_tip_9": "Your English tip text here."
  },
  "ar": {
    "phishing_tip_9": "نص نصيحتك هنا."
  }
}
```

Tip writing guidelines:
- Write at an 8th-grade reading level (plain, jargon-free)
- Keep tips to 1–2 sentences
- Start with an action verb where possible
- Avoid technical terms — write for a non-technical elderly user

---

## Testing Approach

The test suite uses **Node.js built-in assertions** only — no external test framework is required.

```bash
cd tests
node run-tests.js
```

### Test file structure

Each test file exports a `runTests()` async function that returns `{ passed, failed, total }`:

```js
// tests/chrome-extension/test-my-module.js

async function runTests() {
  let passed = 0, failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ ${message}`);
      passed++;
    } else {
      console.error(`  ✗ ${message}`);
      failed++;
    }
  }

  // Write your tests here
  assert(1 + 1 === 2, 'Basic sanity check');

  return { passed, failed, total: passed + failed };
}

module.exports = { runTests };
```

### Adding a new test file

1. Create `tests/chrome-extension/test-<module-name>.js` or `tests/electron-app/test-<module-name>.js`
2. Implement and export `runTests()`
3. The test runner automatically discovers and runs all `test-*.js` files in subdirectories

---

## Code Style Guidelines

- **Language:** ES2020+ JavaScript (no TypeScript, no transpilation)
- **Classes:** Use `class` syntax for all modules
- **Comments:** JSDoc on all public methods; inline comments for complex logic only
- **Error handling:** Wrap all public methods in `try/catch` — never let exceptions propagate to user-facing UI
- **Naming:** `camelCase` for variables and methods, `PascalCase` for classes, `UPPER_SNAKE_CASE` for constants
- **No external runtime dependencies** — all security logic is self-contained
- **Exports:** Use dual export pattern to support both browser and Node.js environments:

```js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MyClass;
} else if (typeof window !== 'undefined') {
  window.MyClass = MyClass;
}
```

---

## Pull Request Process

1. **Fork** the repository and create a branch:
   ```bash
   git checkout -b feature/my-feature
   ```

2. **Make your changes** following the code style guidelines above

3. **Add tests** for any new logic in the `tests/` directory

4. **Run the test suite** and ensure all tests pass:
   ```bash
   cd tests && node run-tests.js
   ```

5. **Update documentation** if you changed or added any public APIs

6. **Commit** with a descriptive message:
   ```bash
   git commit -m "feat: add new phishing pattern detection for IDN homograph attacks"
   ```

7. **Open a Pull Request** with:
   - A clear description of what changed and why
   - Reference to any related issues
   - Test evidence (copy the test output)

### Commit message format

```
<type>: <short description>

<longer explanation if needed>
```

Types: `feat`, `fix`, `docs`, `test`, `refactor`, `style`, `chore`
