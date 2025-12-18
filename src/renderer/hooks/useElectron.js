import { useCallback, useEffect, useRef } from 'react';

/**
 * Custom hook for Electron IPC communication
 * Provides type-safe wrappers around electron ipcRenderer
 */
export function useElectron() {
    const ipcRenderer = useRef(null);

    // Get ipcRenderer reference
    useEffect(() => {
        if (window.require) {
            ipcRenderer.current = window.require('electron').ipcRenderer;
        }
    }, []);

    /**
     * Invoke an IPC handler in the main process
     * @param {string} channel - IPC channel name
     * @param {...any} args - Arguments to pass to the handler
     * @returns {Promise<any>} - Result from the main process
     */
    const invoke = useCallback(async (channel, ...args) => {
        if (!ipcRenderer.current) {
            console.warn('Electron IPC not available');
            return null;
        }
        try {
            return await ipcRenderer.current.invoke(channel, ...args);
        } catch (error) {
            console.error(`IPC invoke error (${channel}):`, error);
            throw error;
        }
    }, []);

    /**
     * Send a message to the main process (fire and forget)
     * @param {string} channel - IPC channel name
     * @param {...any} args - Arguments to send
     */
    const send = useCallback((channel, ...args) => {
        if (!ipcRenderer.current) {
            console.warn('Electron IPC not available');
            return;
        }
        ipcRenderer.current.send(channel, ...args);
    }, []);

    /**
     * Listen for messages from the main process
     * @param {string} channel - IPC channel name
     * @param {Function} handler - Callback function
     * @returns {Function} - Cleanup function
     */
    const on = useCallback((channel, handler) => {
        if (!ipcRenderer.current) {
            console.warn('Electron IPC not available');
            return () => { };
        }

        ipcRenderer.current.on(channel, handler);

        return () => {
            if (ipcRenderer.current) {
                ipcRenderer.current.removeListener(channel, handler);
            }
        };
    }, []);

    /**
     * Check if running in Electron
     */
    const isElectron = !!window.require;

    /**
     * Platform detection
     */
    const platform = {
        isMacOS: typeof process !== 'undefined' && process.platform === 'darwin',
        isWindows: typeof process !== 'undefined' && process.platform === 'win32',
        isLinux: typeof process !== 'undefined' && process.platform === 'linux',
    };

    return {
        invoke,
        send,
        on,
        isElectron,
        platform,
    };
}

/**
 * Hook for storage operations via IPC
 */
export function useStorage() {
    const { invoke } = useElectron();

    // Config operations
    const getConfig = useCallback(async () => {
        const result = await invoke('storage:get-config');
        return result?.success ? result.data : {};
    }, [invoke]);

    const updateConfig = useCallback(async (key, value) => {
        return invoke('storage:update-config', key, value);
    }, [invoke]);

    // API Key operations
    const getApiKey = useCallback(async () => {
        const result = await invoke('storage:get-api-key');
        return result?.success ? result.data : '';
    }, [invoke]);

    const setApiKey = useCallback(async (apiKey) => {
        return invoke('storage:set-api-key', apiKey);
    }, [invoke]);

    // Preferences operations
    const getPreferences = useCallback(async () => {
        const result = await invoke('storage:get-preferences');
        return result?.success ? result.data : {};
    }, [invoke]);

    const updatePreference = useCallback(async (key, value) => {
        return invoke('storage:update-preference', key, value);
    }, [invoke]);

    // Keybinds operations
    const getKeybinds = useCallback(async () => {
        const result = await invoke('storage:get-keybinds');
        return result?.success ? result.data : null;
    }, [invoke]);

    const setKeybinds = useCallback(async (keybinds) => {
        return invoke('storage:set-keybinds', keybinds);
    }, [invoke]);

    // Session/History operations
    const getAllSessions = useCallback(async () => {
        const result = await invoke('storage:get-all-sessions');
        return result?.success ? result.data : [];
    }, [invoke]);

    const getSession = useCallback(async (sessionId) => {
        const result = await invoke('storage:get-session', sessionId);
        return result?.success ? result.data : null;
    }, [invoke]);

    const deleteSession = useCallback(async (sessionId) => {
        return invoke('storage:delete-session', sessionId);
    }, [invoke]);

    const deleteAllSessions = useCallback(async () => {
        return invoke('storage:delete-all-sessions');
    }, [invoke]);

    // Limits operations
    const getTodayLimits = useCallback(async () => {
        const result = await invoke('storage:get-today-limits');
        return result?.success ? result.data : { flash: { count: 0 }, flashLite: { count: 0 } };
    }, [invoke]);

    return {
        // Config
        getConfig,
        updateConfig,
        // API Key
        getApiKey,
        setApiKey,
        // Preferences
        getPreferences,
        updatePreference,
        // Keybinds
        getKeybinds,
        setKeybinds,
        // Sessions
        getAllSessions,
        getSession,
        deleteSession,
        deleteAllSessions,
        // Limits
        getTodayLimits,
    };
}

export default useElectron;
