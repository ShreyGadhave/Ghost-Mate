// Preload script for Electron context bridge
// This provides a secure bridge between the main process and renderer

const { contextBridge, ipcRenderer } = require('electron');

// Note: Currently contextIsolation is disabled in window.js
// This preload script is prepared for future security improvements
// When contextIsolation is enabled, uncomment the contextBridge.exposeInMainWorld section below

/*
contextBridge.exposeInMainWorld('electronAPI', {
    // Storage operations
    storage: {
        getConfig: () => ipcRenderer.invoke('storage:get-config'),
        setConfig: (config) => ipcRenderer.invoke('storage:set-config', config),
        updateConfig: (key, value) => ipcRenderer.invoke('storage:update-config', key, value),
        getCredentials: () => ipcRenderer.invoke('storage:get-credentials'),
        setCredentials: (creds) => ipcRenderer.invoke('storage:set-credentials', creds),
        getApiKey: () => ipcRenderer.invoke('storage:get-api-key'),
        setApiKey: (key) => ipcRenderer.invoke('storage:set-api-key', key),
        getPreferences: () => ipcRenderer.invoke('storage:get-preferences'),
        setPreferences: (prefs) => ipcRenderer.invoke('storage:set-preferences', prefs),
        updatePreference: (key, value) => ipcRenderer.invoke('storage:update-preference', key, value),
        getKeybinds: () => ipcRenderer.invoke('storage:get-keybinds'),
        setKeybinds: (keybinds) => ipcRenderer.invoke('storage:set-keybinds', keybinds),
        getAllSessions: () => ipcRenderer.invoke('storage:get-all-sessions'),
        getSession: (id) => ipcRenderer.invoke('storage:get-session', id),
        saveSession: (id, data) => ipcRenderer.invoke('storage:save-session', id, data),
        deleteSession: (id) => ipcRenderer.invoke('storage:delete-session', id),
        deleteAllSessions: () => ipcRenderer.invoke('storage:delete-all-sessions'),
        getTodayLimits: () => ipcRenderer.invoke('storage:get-today-limits'),
        clearAll: () => ipcRenderer.invoke('storage:clear-all'),
    },

    // Gemini operations
    gemini: {
        initialize: (apiKey, prompt, profile, lang) => ipcRenderer.invoke('initialize-gemini', apiKey, prompt, profile, lang),
        sendAudio: (data) => ipcRenderer.invoke('send-audio-content', data),
        sendMicAudio: (data) => ipcRenderer.invoke('send-mic-audio-content', data),
        sendImage: (data) => ipcRenderer.invoke('send-image-content', data),
        sendText: (text) => ipcRenderer.invoke('send-text-message', text),
        closeSession: () => ipcRenderer.invoke('close-session'),
    },

    // Window operations
    window: {
        minimize: () => ipcRenderer.invoke('window-minimize'),
        toggleMaximize: () => ipcRenderer.invoke('window-toggle-maximize'),
        toggleVisibility: () => ipcRenderer.invoke('toggle-window-visibility'),
        updateSizes: () => ipcRenderer.invoke('update-sizes'),
    },

    // General operations
    app: {
        getVersion: () => ipcRenderer.invoke('get-app-version'),
        quit: () => ipcRenderer.invoke('quit-application'),
        openExternal: (url) => ipcRenderer.invoke('open-external', url),
    },

    // Event listeners
    on: (channel, callback) => {
        const validChannels = [
            'update-status',
            'new-response',
            'update-response',
            'click-through-toggled',
            'session-initializing',
            'reconnect-failed',
            'save-conversation-turn',
            'save-session-context',
            'save-screen-analysis',
            'clear-sensitive-data',
            'navigate-previous-response',
            'navigate-next-response',
            'scroll-response-up',
            'scroll-response-down',
        ];
        if (validChannels.includes(channel)) {
            ipcRenderer.on(channel, (event, ...args) => callback(...args));
        }
    },

    removeListener: (channel, callback) => {
        ipcRenderer.removeListener(channel, callback);
    },
});
*/

// For now, just log that preload is loaded
console.log('Preload script loaded');
