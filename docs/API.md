# API Reference — AI Secure Browser

All modules expose a class-based API. Chrome Extension modules use `importScripts` / global assignment; Electron modules use CommonJS `require`.

---

## ThreatDetector

**File:** `chrome-extension/lib/threat-detector.js`  
**Depends on:** `RulesDatabase`

```js
const detector = new ThreatDetector(rulesDatabase);
```

### `analyzeURL(url)`

Analyses a URL and returns a structured threat assessment.

**Parameters**

| Name | Type | Description |
|------|------|-------------|
| `url` | `string` | The full URL to analyse (must include protocol) |

**Returns** `{ level, score, reasons, url }`

| Field | Type | Values |
|-------|------|--------|
| `level` | `string` | `'safe'` \| `'suspicious'` \| `'dangerous'` |
| `score` | `number` | 0–100 (higher = more dangerous) |
| `reasons` | `string[]` | Plain-language explanations for the user |
| `url` | `string` | The original input URL |

**Example**

```js
const result = detector.analyzeURL('http://paypal-secure-login.com/verify');
// → { level: 'dangerous', score: 100, reasons: ['This website is on the known dangerous sites list.', ...] }
```

### `checkMaliciousDomain(domain)`

Checks whether a domain is in the known-malicious list.

**Returns** `{ found: boolean }`

### `checkPhishingKeywords(url)`

Counts phishing-related keywords present in the URL.

**Returns** `{ count: number, keywords: string[] }`

### `checkTyposquatting(domain)`

Uses Levenshtein distance to detect domains that closely resemble trusted brands.

**Returns** `{ found: boolean, similarTo: string|null, distance: number }`

### `levenshtein(a, b)`

Calculates the edit distance between two strings.

**Returns** `number`

---

## KeywordFilter

**File:** `chrome-extension/lib/keyword-filter.js`  
**Depends on:** `RulesDatabase`

```js
const filter = new KeywordFilter(rulesDatabase);
```

### `analyzeContent(text)`

Scans page text for dangerous content patterns.

**Parameters**

| Name | Type | Description |
|------|------|-------------|
| `text` | `string` | The page body text to scan |

**Returns** `{ flagged: boolean, matches: string[], score: number }`

### `checkPasswordField(fieldContext)`

Analyses the context around a password input for phishing indicators.

**Returns** `{ suspicious: boolean, reasons: string[] }`

---

## PasswordChecker

**File:** `chrome-extension/lib/password-checker.js`  
**Depends on:** `RulesDatabase`

```js
const checker = new PasswordChecker(rulesDatabase);
```

### `evaluateStrength(password)`

Evaluates the overall strength of a password.

**Returns**

```js
{
  strength: 'weak' | 'medium' | 'strong',
  score: number,       // 0–100
  entropy: number,     // Shannon entropy in bits
  suggestions: string[], // Plain-language improvement tips
  checks: {
    hasUpperCase: boolean,
    hasLowerCase: boolean,
    hasNumbers: boolean,
    hasSpecialChars: boolean,
    isLongEnough: boolean,
    isVeryLong: boolean,
    notCommon: boolean,
    noRepeatingChars: boolean,
    noSequential: boolean
  }
}
```

### `calculateEntropy(password)`

Calculates Shannon entropy based on character pool size and password length.

**Returns** `number` (bits, rounded to 1 decimal place)

### `checkCommonPasswords(password)`

Checks whether the password appears in the common/weak passwords list.

**Returns** `boolean`

### `getWarningMessage(strength, language)`

Returns a user-friendly warning message.

**Parameters**

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `strength` | `'weak'\|'medium'\|'strong'` | — | Password strength label |
| `language` | `'en'\|'ar'` | `'en'` | Display language |

**Returns** `string`

### Helper predicates

| Method | Returns | Description |
|--------|---------|-------------|
| `hasUpperCase(password)` | `boolean` | At least one uppercase letter |
| `hasLowerCase(password)` | `boolean` | At least one lowercase letter |
| `hasNumbers(password)` | `boolean` | At least one digit |
| `hasSpecialChars(password)` | `boolean` | At least one special character |

---

## ThreatAnalyzer

**File:** `electron-app/src/security/threat-analyzer.js`

Self-contained URL threat analysis module for the Electron renderer process. Mirrors the Chrome Extension `ThreatDetector` but has all rules built in (no external dependency injection).

### `analyzeThreat(url, language)`

**Parameters**

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `url` | `string` | — | Full URL to analyse |
| `language` | `'en'\|'ar'` | `'en'` | Language for reason strings |

**Returns** `{ level, score, reasons, label }`

| Field | Type | Description |
|-------|------|-------------|
| `level` | `string` | `'safe'` \| `'suspicious'` \| `'dangerous'` |
| `score` | `number` | 0–100 |
| `reasons` | `string[]` | Localised explanations |
| `label` | `string` | Localised display label for the level |

---

## ContentAnalyzer

**File:** `electron-app/src/security/content-analyzer.js`

Analyses page content (HTML/text) for suspicious patterns after a page loads.

### `analyze(content, url)`

**Returns** `{ flagged: boolean, score: number, findings: string[] }`

---

## SecurityChecker

**File:** `electron-app/src/security/security-checker.js`

Orchestrates URL and content analysis and provides a unified result.

### `checkUrl(url, language)`

Runs full threat analysis on a URL.

**Returns** `Promise<{ level, score, reasons, label }>`

### `checkPageContent(content, url)`

Runs content analysis after page load.

**Returns** `Promise<{ flagged, score, findings }>`

---

## TipsEngine

**File:** `electron-app/src/tips/tips-engine.js`

Selects and schedules security tips for the user.

### `getNextTip(language, context)`

Returns the next appropriate security tip.

**Parameters**

| Name | Type | Description |
|------|------|-------------|
| `language` | `'en'\|'ar'` | Display language |
| `context` | `object` | Optional `{ threatLevel, category }` to select contextual tips |

**Returns** `{ id, category, text, icon }` or `null` if no tip is available

### `getTipsByCategory(category, language)`

Returns all tips for a given category.

**Parameters:** `category` — one of `'phishing'`, `'password'`, `'scam'`, `'malware'`, `'general'`

**Returns** `Array<{ id, category, text, icon }>`

### `markShown(tipId)`

Records that a tip has been displayed (prevents immediate repetition).

---

## i18n

**File:** `electron-app/src/i18n/i18n.js`

### `t(key)`

Looks up a translation string by dot-notation key.

```js
t('nav.back')               // → 'Back'  (en)  or  'رجوع'  (ar)
t('warnings.dangerous_title') // → '⛔ This website may be dangerous!'
```

**Returns** `string` — the translated string, or the key itself if not found

### `setLanguage(lang)`

Switches the active language and updates all `[data-i18n]` elements in the DOM.

**Parameters:** `lang` — `'en'` or `'ar'`

### `getLanguage()`

**Returns** `'en'` or `'ar'` — the currently active language

### `applyTranslations()`

Re-applies all translations to the current DOM (useful after dynamic content insertion).
