# Installation Guide — AI Secure Browser

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | 18 or later | [nodejs.org](https://nodejs.org) |
| npm | 9 or later | Included with Node.js |
| Git | Any recent | For cloning the repository |
| Google Chrome | 88 or later | For the extension only |

Verify your Node.js version:

```bash
node --version   # should print v18.x.x or higher
npm --version    # should print 9.x.x or higher
```

---

## Chrome Extension

### Step 1 — Clone the repository

```bash
git clone https://github.com/your-org/ai-secure-browser.git
cd ai-secure-browser
```

### Step 2 — Load the extension in Chrome

1. Open Google Chrome
2. Navigate to `chrome://extensions` in the address bar
3. Enable **Developer mode** using the toggle in the top-right corner
4. Click **Load unpacked**
5. Browse to and select the `chrome-extension/` directory inside the cloned repository
6. The **AI Secure Browser** extension icon will appear in your Chrome toolbar

### Step 3 — Verify the installation

1. Click the AI Secure Browser icon in the toolbar
2. The popup should open showing the safety status for the current tab
3. Navigate to a regular website (e.g. `https://www.google.com`)
4. The popup badge should display **Safe** in green

### Updating the extension

After pulling new code from the repository:

1. Go to `chrome://extensions`
2. Find AI Secure Browser
3. Click the **refresh** icon (↺) on the extension card

---

## Electron Browser

### Step 1 — Navigate to the app directory

```bash
cd electron-app
```

### Step 2 — Install dependencies

```bash
npm install
```

This installs Electron and all required packages. It may take a few minutes on first run.

### Step 3 — Start the application

```bash
npm start
```

The AI Secure Browser window will open. You can now browse the web with full protection enabled.

### Development mode

To start with DevTools open:

```bash
npm run dev
```

---

## Development Setup

### Install all project dependencies

The project has two separate `package.json` files — one for the Electron app and one for tests.

```bash
# Install Electron app dependencies
cd electron-app
npm install
cd ..

# No additional install needed for the Chrome extension (pure JS)
# No additional install needed for the test suite (uses Node built-ins)
```

### Run the tests

```bash
cd tests
node run-tests.js
```

Expected output:

```
Running AI Secure Browser Tests
================================

Running: tests/chrome-extension/test-threat-detector.js
  ✓ Returns safe for a known trusted domain
  ✓ Returns dangerous for a known malicious domain
  ✓ Returns suspicious for HTTP login page
  ...

Running: tests/chrome-extension/test-password-checker.js
  ✓ Detects weak password correctly
  ...

All tests passed (N/N)
```

---

## Troubleshooting

### "Cannot find module 'electron'"

Run `npm install` inside the `electron-app/` directory. Make sure you are not in the project root.

```bash
cd electron-app && npm install
```

### Extension not loading in Chrome

- Ensure Developer mode is enabled at `chrome://extensions`
- Check that you selected the `chrome-extension/` folder, not the project root
- Look at the Chrome error message on the extension card for details
- Verify `manifest.json` is present: `ls chrome-extension/manifest.json`

### "node: command not found"

Download and install Node.js 18+ from [nodejs.org](https://nodejs.org). Choose the LTS version.

### Electron window opens but is blank

This usually means the `index.html` path is wrong or a JavaScript error occurred at startup.

1. Run `npm run dev` to open with DevTools
2. Check the Console tab for errors
3. Check the Electron main process output in your terminal

### Tests fail with "Cannot find module"

Ensure you are running `node run-tests.js` from inside the `tests/` directory:

```bash
cd tests
node run-tests.js
```

### On Windows: `npm start` opens a command window and closes immediately

Try running from an elevated (Administrator) command prompt, or use PowerShell:

```powershell
cd electron-app
npm start
```

---

## Building a Distributable Package

> **Note:** Distribution builds require `electron-builder` (already listed as a dev dependency).

```bash
cd electron-app
npm run build
```

Output packages will be placed in `electron-app/dist/`.

| Platform | Output |
|----------|--------|
| Windows | `.exe` installer |
| macOS | `.dmg` disk image |
| Linux | `.AppImage` / `.deb` |
