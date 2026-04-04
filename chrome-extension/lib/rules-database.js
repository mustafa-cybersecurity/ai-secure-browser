/**
 * rules-database.js
 * Central security rules database for AI Secure Browser.
 * Contains all threat signatures, patterns, and whitelists used
 * by the threat detector, keyword filter, and password checker.
 */

const RulesDatabase = {

  // ---------------------------------------------------------------------------
  // Known malicious / phishing domains
  // These are example patterns; a real deployment would pull from a live feed.
  // ---------------------------------------------------------------------------
  MALICIOUS_DOMAINS: [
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
    'romance-scam-portal.net'
  ],

  // ---------------------------------------------------------------------------
  // Keywords that appear in URLs and suggest phishing attempts
  // ---------------------------------------------------------------------------
  PHISHING_KEYWORDS: [
    'login',
    'signin',
    'verify',
    'update',
    'confirm',
    'account',
    'secure',
    'banking',
    'password',
    'credential',
    'validate',
    'authenticate',
    'recover',
    'suspended',
    'unlock',
    'reset',
    'urgent',
    'alert',
    'warning',
    'prize',
    'winner',
    'claim',
    'lottery',
    'refund'
  ],

  // ---------------------------------------------------------------------------
  // Regex patterns for structurally suspicious URLs
  // ---------------------------------------------------------------------------
  SUSPICIOUS_URL_PATTERNS: [
    // IP address used as hostname (e.g. http://192.168.1.1/login)
    /https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/,
    // Excessive subdomains (4+) that often mask brand names
    /https?:\/\/([a-zA-Z0-9-]+\.){4,}/,
    // URL contains a known brand name before a different TLD
    /https?:\/\/(.*)(paypal|apple|microsoft|google|amazon|facebook|netflix|chase|wellsfargo|bankofamerica)(.*)\.(net|info|biz|xyz|top|club|online|site|website|tech)/i,
    // Long hostnames (over 40 chars) — often encoded phishing
    /https?:\/\/[a-zA-Z0-9-]{40,}\./,
    // Multiple hyphens in domain — typosquatting indicator
    /https?:\/\/[a-zA-Z0-9]*-[a-zA-Z0-9]*-[a-zA-Z0-9]*-[a-zA-Z0-9]*/,
    // Login or verify path on a non-HTTPS URL
    /^http:\/\/.*\/(login|signin|verify|account|secure)/i,
    // Encoded characters in hostname
    /https?:\/\/[^/]*%[0-9a-fA-F]{2}/,
    // Suspicious query params
    /[?&](token|key|auth|pass|pwd|password)=/i,
    // URL shorteners (can mask destinations)
    /https?:\/\/(bit\.ly|tinyurl\.com|goo\.gl|ow\.ly|t\.co|is\.gd|buff\.ly|adf\.ly|short\.link)/i
  ],

  // ---------------------------------------------------------------------------
  // Threat keywords found inside visible page content
  // ---------------------------------------------------------------------------
  SECURITY_THREAT_KEYWORDS: [
    'enter your password',
    'verify your account',
    'update payment',
    'urgent action required',
    'your account has been suspended',
    'click here to verify',
    'confirm your identity',
    'your card will be charged',
    'your computer is infected',
    'call microsoft immediately',
    'call apple support now',
    'your social security number',
    'wire transfer required',
    'gift card payment',
    'send bitcoin',
    'you have been selected',
    'claim your prize',
    'act now or lose access',
    'verify now to avoid suspension',
    'your password has expired',
    'enter your credit card',
    'provide your bank details',
    'limited time offer',
    'you are a winner',
    'unusual activity detected',
    'immediate action required',
    'your account will be closed',
    'free money',
    'guaranteed return',
    'make money from home'
  ],

  // ---------------------------------------------------------------------------
  // General restricted keywords (content policy)
  // ---------------------------------------------------------------------------
  RESTRICTED_KEYWORDS: [
    'scam',
    'fraud',
    'hack',
    'exploit',
    'malware',
    'ransomware',
    'spyware',
    'phishing',
    'trojan',
    'keylogger',
    'botnet',
    'darkweb',
    'dark web',
    'illegal download',
    'crack software',
    'serial key generator',
    'warez',
    'pirated',
    'stolen credit card',
    'carding forum'
  ],

  // ---------------------------------------------------------------------------
  // Trusted (whitelisted) domains — never flagged as suspicious
  // ---------------------------------------------------------------------------
  SAFE_DOMAINS: [
    'google.com',
    'facebook.com',
    'youtube.com',
    'wikipedia.org',
    'microsoft.com',
    'apple.com',
    'amazon.com',
    'twitter.com',
    'instagram.com',
    'linkedin.com',
    'reddit.com',
    'github.com',
    'stackoverflow.com',
    'cnn.com',
    'bbc.com',
    'nytimes.com',
    'washingtonpost.com',
    'yahoo.com',
    'bing.com',
    'duckduckgo.com',
    'paypal.com',
    'ebay.com',
    'netflix.com',
    'spotify.com',
    'dropbox.com',
    'icloud.com',
    'outlook.com',
    'office.com',
    'live.com',
    'irs.gov',
    'ssa.gov',
    'medicare.gov',
    'cdc.gov',
    'nih.gov',
    'who.int',
    'bankofamerica.com',
    'chase.com',
    'wellsfargo.com',
    'citibank.com',
    'usbank.com',
    'zoom.us',
    'skype.com',
    'whatsapp.com',
    'telegram.org',
    'signal.org',
    'protonmail.com',
    'gmail.com',
    'aol.com'
  ],

  // ---------------------------------------------------------------------------
  // Common / weak passwords to warn users about
  // ---------------------------------------------------------------------------
  PASSWORD_WEAK_PATTERNS: [
    '123456',
    'password',
    '12345678',
    'qwerty',
    '123456789',
    '12345',
    '1234',
    '111111',
    '1234567',
    'sunshine',
    'princess',
    'iloveyou',
    'admin',
    'welcome',
    'monkey',
    'login',
    'abc123',
    'starwars',
    'dragon',
    'master',
    'password1',
    'password123',
    'letmein',
    '654321',
    '123321',
    'batman',
    'superman',
    'qwerty123',
    'pass',
    'pass123',
    'hello',
    'football',
    'baseball',
    'soccer',
    'shadow',
    'qazwsx',
    'michael',
    'jennifer',
    'thomas',
    'charlie',
    '000000',
    '121212',
    'donald',
    'freedom',
    'summer',
    'trustno1'
  ],

  // ---------------------------------------------------------------------------
  // Top-level domains frequently abused in phishing campaigns
  // ---------------------------------------------------------------------------
  PHISHING_TLD_PATTERNS: [
    '.xyz',
    '.top',
    '.club',
    '.online',
    '.site',
    '.website',
    '.tech',
    '.info',
    '.biz',
    '.click',
    '.link',
    '.live',
    '.stream',
    '.download',
    '.win',
    '.loan',
    '.review',
    '.trade',
    '.party',
    '.date',
    '.faith',
    '.racing',
    '.cricket',
    '.science',
    '.gq',
    '.cf',
    '.ga',
    '.ml',
    '.tk'
  ],

  // ---------------------------------------------------------------------------
  // Similarity threshold for typosquatting detection (Levenshtein distance)
  // A value of 0.8 means domains 80% similar to a trusted domain are flagged.
  // ---------------------------------------------------------------------------
  DOMAIN_SIMILARITY_THRESHOLD: 0.8,

  // ---------------------------------------------------------------------------
  // Severity weight table — multipliers used by the threat scorer
  // ---------------------------------------------------------------------------
  SEVERITY_WEIGHTS: {
    maliciousDomain: 100,
    suspiciousPattern: 40,
    phishingKeywordInUrl: 15,
    suspiciousTld: 20,
    domainSimilarity: 50,
    contentThreatKeyword: 30,
    noHttps: 20,
    ipAddress: 35,
    excessiveSubdomains: 25
  }
};

// Support both ES module (background/popup via type:module) and
// CommonJS-style evaluation inside the extension via importScripts / inline.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RulesDatabase;
} else if (typeof window !== 'undefined') {
  window.RulesDatabase = RulesDatabase;
}
