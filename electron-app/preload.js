'use strict';

const { contextBridge, ipcRenderer } = require('electron');

/**
 * Expose a safe, limited API to the renderer process via contextBridge.
 * No direct Node.js or Electron internals are exposed.
 */
contextBridge.exposeInMainWorld('electronAPI', {
  /** Navigate the active webview to the given URL. */
  navigate: (url) => ipcRenderer.invoke('navigate-url', url),

  /** Go back in the webview's navigation history. */
  goBack: () => ipcRenderer.invoke('go-back'),

  /** Go forward in the webview's navigation history. */
  goForward: () => ipcRenderer.invoke('go-forward'),

  /** Reload the current page in the webview. */
  reload: () => ipcRenderer.invoke('reload'),

  /** Perform a URL security analysis and return a threat report. */
  analyzeUrl: (url) => ipcRenderer.invoke('analyze-url', url),

  /** Check the strength of a password and return feedback. */
  checkPassword: (password) => ipcRenderer.invoke('check-password', password),

  /** Get security tips, optionally filtered by category. */
  getTips: (category) => ipcRenderer.invoke('get-tips', category),

  /** Retrieve persisted application settings. */
  getSettings: () => ipcRenderer.invoke('get-settings'),

  /** Persist application settings. */
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),

  /** Log a URL visit to the local history store. */
  logVisit: (data) => ipcRenderer.invoke('log-visit', data),

  /** Retrieve the browsing history log. */
  getHistory: () => ipcRenderer.invoke('get-history'),

  /**
   * Register a callback that fires whenever the main process pushes a
   * safety-update event (e.g. after completing an async URL analysis).
   */
  onSafetyUpdate: (callback) =>
    ipcRenderer.on('safety-update', (_, data) => callback(data)),

  /**
   * Register a callback for tip-notification events pushed from main.
   */
  onTipNotification: (callback) =>
    ipcRenderer.on('tip-notification', (_, data) => callback(data)),

  /** Remove all safety-update listeners to avoid memory leaks. */
  removeSafetyUpdateListener: () =>
    ipcRenderer.removeAllListeners('safety-update'),
});
