/**
 * password-checker.js
 * Password strength evaluation module for AI Secure Browser.
 *
 * Provides detailed, plain-language feedback designed for elderly users.
 * Uses Shannon entropy, character-class checks, and a common-password list.
 *
 * Depends on: lib/rules-database.js
 */

class PasswordChecker {
  constructor(rulesDatabase) {
    if (!rulesDatabase) {
      throw new Error('PasswordChecker requires a RulesDatabase instance.');
    }
    this.db = rulesDatabase;
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  /**
   * Evaluate the overall strength of a password.
   * @param {string} password
   * @returns {{
   *   strength: 'weak'|'medium'|'strong',
   *   score: 0-100,
   *   entropy: number,
   *   suggestions: string[],
   *   checks: object
   * }}
   */
  evaluateStrength(password) {
    const result = {
      strength: 'weak',
      score: 0,
      entropy: 0,
      suggestions: [],
      checks: {}
    };

    try {
      if (!password || typeof password !== 'string') {
        result.suggestions.push('Please enter a password to check.');
        return result;
      }

      const checks = {
        hasUpperCase: this.hasUpperCase(password),
        hasLowerCase: this.hasLowerCase(password),
        hasNumbers: this.hasNumbers(password),
        hasSpecialChars: this.hasSpecialChars(password),
        isLongEnough: password.length >= 12,
        isVeryLong: password.length >= 16,
        notCommon: !this.checkCommonPasswords(password),
        noRepeatingChars: !this._hasExcessiveRepeats(password),
        noSequential: !this._hasSequentialChars(password)
      };
      result.checks = checks;

      // Calculate entropy.
      result.entropy = this.calculateEntropy(password);

      // Build score from weighted checks.
      let score = 0;

      if (checks.hasUpperCase) score += 10;
      if (checks.hasLowerCase) score += 10;
      if (checks.hasNumbers) score += 10;
      if (checks.hasSpecialChars) score += 15;
      if (checks.isLongEnough) score += 15;
      if (checks.isVeryLong) score += 10;
      if (checks.notCommon) score += 15;
      if (checks.noRepeatingChars) score += 8;
      if (checks.noSequential) score += 7;

      // Entropy bonus (max 20 extra points).
      score += Math.min(20, Math.floor(result.entropy / 3));

      // Length bonuses/penalties.
      if (password.length < 6) score = Math.min(score, 20);
      if (password.length < 8) score = Math.min(score, 35);
      if (!checks.notCommon) score = Math.min(score, 15);

      result.score = Math.min(100, Math.max(0, score));

      // Map score to strength label.
      if (result.score >= 70) {
        result.strength = 'strong';
      } else if (result.score >= 40) {
        result.strength = 'medium';
      } else {
        result.strength = 'weak';
      }

      // Build suggestions.
      result.suggestions = this._buildSuggestions(password, checks);
    } catch (err) {
      console.error('[PasswordChecker] evaluateStrength error:', err);
    }

    return result;
  }

  /**
   * Calculate the Shannon entropy of a password (bits).
   * Higher entropy = harder to guess by brute force.
   * @param {string} password
   * @returns {number}
   */
  calculateEntropy(password) {
    try {
      if (!password || password.length === 0) return 0;

      // Determine the character pool size.
      let poolSize = 0;
      if (this.hasLowerCase(password)) poolSize += 26;
      if (this.hasUpperCase(password)) poolSize += 26;
      if (this.hasNumbers(password)) poolSize += 10;
      if (this.hasSpecialChars(password)) poolSize += 32;

      if (poolSize === 0) poolSize = 26; // Fallback.

      // Entropy = length × log₂(poolSize)
      const entropy = password.length * Math.log2(poolSize);
      return Math.round(entropy * 10) / 10;
    } catch {
      return 0;
    }
  }

  /**
   * Check whether a password is in the common/weak passwords list.
   * @param {string} password
   * @returns {boolean} true if the password is dangerously common
   */
  checkCommonPasswords(password) {
    try {
      if (!password) return false;
      const lower = password.toLowerCase().trim();
      return this.db.PASSWORD_WEAK_PATTERNS.some(
        p => p.toLowerCase() === lower
      );
    } catch {
      return false;
    }
  }

  /** @returns {boolean} true if password contains at least one uppercase letter */
  hasUpperCase(password) {
    return /[A-Z]/.test(password);
  }

  /** @returns {boolean} true if password contains at least one lowercase letter */
  hasLowerCase(password) {
    return /[a-z]/.test(password);
  }

  /** @returns {boolean} true if password contains at least one digit */
  hasNumbers(password) {
    return /[0-9]/.test(password);
  }

  /** @returns {boolean} true if password contains at least one special character */
  hasSpecialChars(password) {
    return /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password);
  }

  /**
   * Get a user-friendly warning message based on password strength.
   * Supports English ('en') and Arabic ('ar').
   * @param {'weak'|'medium'|'strong'} strength
   * @param {'en'|'ar'} language
   * @returns {string}
   */
  getWarningMessage(strength, language = 'en') {
    const messages = {
      en: {
        weak: '⚠️ This password is very easy to guess! Please use a longer password with a mix of letters, numbers, and symbols. Examples: "MyDog@Home2024!" or "BlueSky#Rain99".',
        medium: '🔶 This password is okay but could be stronger. Try adding more symbols or making it longer (at least 16 characters is best).',
        strong: '✅ Great! This is a strong password. Make sure to store it somewhere safe, like a written note kept in a secure place.'
      },
      ar: {
        weak: '⚠️ كلمة المرور هذه سهلة التخمين جداً! يرجى استخدام كلمة مرور أطول تحتوي على أحرف وأرقام ورموز.',
        medium: '🔶 كلمة المرور هذه مقبولة ولكن يمكن تحسينها. حاول إضافة المزيد من الرموز أو جعلها أطول.',
        strong: '✅ ممتاز! هذه كلمة مرور قوية. تأكد من تخزينها في مكان آمن.'
      }
    };

    const lang = messages[language] || messages.en;
    return lang[strength] || lang.weak;
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  /** Build a list of actionable, plain-language suggestions. */
  _buildSuggestions(password, checks) {
    const suggestions = [];

    if (!checks.notCommon) {
      suggestions.push('❌ This is one of the most commonly used passwords. Please choose a completely different one — attackers try these first.');
    }

    if (password.length < 8) {
      suggestions.push('❌ Your password is too short. Use at least 12 characters for good security.');
    } else if (password.length < 12) {
      suggestions.push('⚠️ Your password should be at least 12 characters. Longer passwords are much harder to crack.');
    }

    if (!checks.hasUpperCase) {
      suggestions.push('⚠️ Add at least one CAPITAL LETTER (e.g., A, B, C).');
    }

    if (!checks.hasLowerCase) {
      suggestions.push('⚠️ Add at least one small letter (e.g., a, b, c).');
    }

    if (!checks.hasNumbers) {
      suggestions.push('⚠️ Add at least one number (e.g., 1, 2, 3).');
    }

    if (!checks.hasSpecialChars) {
      suggestions.push('⚠️ Add at least one special character like !, @, #, $, or %.');
    }

    if (!checks.noRepeatingChars) {
      suggestions.push('⚠️ Avoid repeating the same character many times (e.g., "aaaa" or "1111").');
    }

    if (!checks.noSequential) {
      suggestions.push('⚠️ Avoid simple sequences like "1234", "abcd", or "qwerty".');
    }

    if (suggestions.length === 0) {
      suggestions.push('✅ Your password meets all the security requirements. Well done!');
    }

    return suggestions;
  }

  /** Detect excessive character repetition (e.g. "aaaa", "1111"). */
  _hasExcessiveRepeats(password) {
    return /(.)\1{3,}/.test(password);
  }

  /** Detect simple sequential characters (e.g. "1234", "abcd", "qwerty"). */
  _hasSequentialChars(password) {
    const sequences = [
      'abcdefghijklmnopqrstuvwxyz',
      '0123456789',
      'qwertyuiop',
      'asdfghjkl',
      'zxcvbnm'
    ];
    const lower = password.toLowerCase();
    for (const seq of sequences) {
      for (let i = 0; i <= seq.length - 4; i++) {
        const chunk = seq.substring(i, i + 4);
        if (lower.includes(chunk)) return true;
        // Also check reversed sequences.
        if (lower.includes(chunk.split('').reverse().join(''))) return true;
      }
    }
    return false;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PasswordChecker;
} else if (typeof window !== 'undefined') {
  window.PasswordChecker = PasswordChecker;
}
