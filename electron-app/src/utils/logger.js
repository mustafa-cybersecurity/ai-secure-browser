/**
 * logger.js
 * Lightweight logging utility for the renderer process.
 * Stores recent log entries in memory and optionally prints to console.
 */

const MAX_LOG_ENTRIES = 1000;

/** @typedef {{ level: string, message: string, data: *, timestamp: string }} LogEntry */

class Logger {
  constructor() {
    /** @type {LogEntry[]} */
    this._entries = [];
    this._devMode = (
      typeof window !== 'undefined' &&
      window.location &&
      window.location.search.includes('dev')
    ) || (
      typeof process !== 'undefined' &&
      Array.isArray(process.argv) &&
      process.argv.includes('--dev')
    );
  }

  /**
   * Write a log entry.
   * @param {'info'|'warn'|'error'|'debug'} level
   * @param {string} message
   * @param {*} [data]
   */
  log(level, message, data = null) {
    const entry = {
      level,
      message,
      data,
      timestamp: new Date().toISOString(),
    };

    this._entries.push(entry);
    if (this._entries.length > MAX_LOG_ENTRIES) {
      this._entries.shift();
    }

    if (this._devMode || level === 'error' || level === 'warn') {
      const prefix = `[${level.toUpperCase()}] ${entry.timestamp}`;
      if (level === 'error') {
        console.error(prefix, message, data ?? '');
      } else if (level === 'warn') {
        console.warn(prefix, message, data ?? '');
      } else {
        console.log(prefix, message, data ?? '');
      }
    }
  }

  /**
   * Log an informational message.
   * @param {string} message
   * @param {*} [data]
   */
  info(message, data) {
    this.log('info', message, data);
  }

  /**
   * Log a warning.
   * @param {string} message
   * @param {*} [data]
   */
  warn(message, data) {
    this.log('warn', message, data);
  }

  /**
   * Log an error.
   * @param {string} message
   * @param {*} [data]
   */
  error(message, data) {
    this.log('error', message, data);
  }

  /**
   * Log a debug message (only visible in dev mode).
   * @param {string} message
   * @param {*} [data]
   */
  debug(message, data) {
    this.log('debug', message, data);
  }

  /**
   * Return a copy of all stored log entries.
   * @returns {LogEntry[]}
   */
  getLogs() {
    return [...this._entries];
  }

  /**
   * Clear all stored log entries.
   */
  clearLogs() {
    this._entries = [];
  }
}

// Export as singleton
const logger = new Logger();
export default logger;
