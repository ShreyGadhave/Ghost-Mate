// React App Bundle for Electron
// This file combines all React components for direct use in Electron

const { useState, useEffect, useCallback, useReducer, useContext, createContext, useRef } = React;

// ==================== App Context ====================
const initialState = {
    currentView: 'main',
    isRecording: false,
    sessionActive: false,
    startTime: null,
    statusText: '',
    selectedProfile: 'interview',
    selectedLanguage: 'en-US',
    selectedScreenshotInterval: '5',
    selectedImageQuality: 'medium',
    layoutMode: 'normal',
    responses: [],
    currentResponseIndex: -1,
    isClickThrough: false,
    isOnboarded: false,
    isStorageLoaded: false,
    backgroundColor: '#1e1e1e',
    backgroundTransparency: 0.8,
};

const ActionTypes = {
    SET_VIEW: 'SET_VIEW',
    SET_SESSION_ACTIVE: 'SET_SESSION_ACTIVE',
    SET_STATUS: 'SET_STATUS',
    SET_START_TIME: 'SET_START_TIME',
    SET_PREFERENCE: 'SET_PREFERENCE',
    ADD_RESPONSE: 'ADD_RESPONSE',
    UPDATE_RESPONSE: 'UPDATE_RESPONSE',
    SET_RESPONSE_INDEX: 'SET_RESPONSE_INDEX',
    CLEAR_RESPONSES: 'CLEAR_RESPONSES',
    SET_CLICK_THROUGH: 'SET_CLICK_THROUGH',
    LOAD_FROM_STORAGE: 'LOAD_FROM_STORAGE',
    SET_THEME: 'SET_THEME',
};

function appReducer(state, action) {
    switch (action.type) {
        case ActionTypes.SET_VIEW:
            return { ...state, currentView: action.payload };
        case ActionTypes.SET_SESSION_ACTIVE:
            return { ...state, sessionActive: action.payload };
        case ActionTypes.SET_STATUS:
            return { ...state, statusText: action.payload };
        case ActionTypes.SET_START_TIME:
            return { ...state, startTime: action.payload };
        case ActionTypes.SET_PREFERENCE:
            return { ...state, [action.key]: action.value };
        case ActionTypes.ADD_RESPONSE:
            return {
                ...state,
                responses: [...state.responses, action.payload],
                currentResponseIndex: state.responses.length,
            };
        case ActionTypes.UPDATE_RESPONSE:
            if (state.responses.length === 0) {
                return { ...state, responses: [action.payload], currentResponseIndex: 0 };
            }
            return { ...state, responses: [...state.responses.slice(0, -1), action.payload] };
        case ActionTypes.SET_RESPONSE_INDEX:
            return { ...state, currentResponseIndex: action.payload };
        case ActionTypes.CLEAR_RESPONSES:
            return { ...state, responses: [], currentResponseIndex: -1 };
        case ActionTypes.SET_CLICK_THROUGH:
            return { ...state, isClickThrough: action.payload };
        case ActionTypes.LOAD_FROM_STORAGE:
            return { ...state, ...action.payload, isStorageLoaded: true };
        case ActionTypes.SET_THEME:
            return {
                ...state,
                backgroundColor: action.backgroundColor ?? state.backgroundColor,
                backgroundTransparency: action.backgroundTransparency ?? state.backgroundTransparency,
            };
        default:
            return state;
    }
}

const AppContext = createContext(null);

function AppProvider({ children }) {
    const [state, dispatch] = useReducer(appReducer, initialState);

    const navigateTo = useCallback((view) => {
        dispatch({ type: ActionTypes.SET_VIEW, payload: view });
        if (window.require) {
            const { ipcRenderer } = window.require('electron');
            ipcRenderer.send('view-changed', view);
        }
    }, []);

    const goBack = useCallback(() => {
        const backMap = { customize: 'main', help: 'main', history: 'main', assistant: 'main' };
        navigateTo(backMap[state.currentView] || 'main');
    }, [state.currentView, navigateTo]);

    const startSession = useCallback(() => {
        dispatch({ type: ActionTypes.SET_SESSION_ACTIVE, payload: true });
        dispatch({ type: ActionTypes.SET_START_TIME, payload: Date.now() });
        dispatch({ type: ActionTypes.CLEAR_RESPONSES });
        navigateTo('assistant');
    }, [navigateTo]);

    const endSession = useCallback(async () => {
        dispatch({ type: ActionTypes.SET_SESSION_ACTIVE, payload: false });
        dispatch({ type: ActionTypes.SET_START_TIME, payload: null });
        if (window.cheatingDaddy) window.cheatingDaddy.stopCapture();
        if (window.require) {
            const { ipcRenderer } = window.require('electron');
            await ipcRenderer.invoke('close-session');
        }
        navigateTo('main');
    }, [navigateTo]);

    const setStatus = useCallback((text) => {
        dispatch({ type: ActionTypes.SET_STATUS, payload: text });
    }, []);

    const setPreference = useCallback(async (key, value) => {
        dispatch({ type: ActionTypes.SET_PREFERENCE, key, value });
        if (window.cheatingDaddy?.storage) {
            await window.cheatingDaddy.storage.updatePreference(key, value);
        }
    }, []);

    const addResponse = useCallback((response) => {
        dispatch({ type: ActionTypes.ADD_RESPONSE, payload: response });
    }, []);

    const updateResponse = useCallback((response) => {
        dispatch({ type: ActionTypes.UPDATE_RESPONSE, payload: response });
    }, []);

    const setResponseIndex = useCallback((index) => {
        dispatch({ type: ActionTypes.SET_RESPONSE_INDEX, payload: index });
    }, []);

    useEffect(() => {
        let retryCount = 0;
        const maxRetries = 20; // 2 seconds max wait

        async function loadFromStorage() {
            // Wait for cheatingDaddy to be available (renderer.js needs to load first)
            if (!window.cheatingDaddy?.storage && retryCount < maxRetries) {
                retryCount++;
                setTimeout(loadFromStorage, 100);
                return;
            }

            // If still not available after retries, load with defaults
            if (!window.cheatingDaddy?.storage) {
                console.log('Storage not available, using defaults');
                dispatch({ type: ActionTypes.LOAD_FROM_STORAGE, payload: {} });
                return;
            }

            try {
                const [config, prefs] = await Promise.all([
                    window.cheatingDaddy.storage.getConfig(),
                    window.cheatingDaddy.storage.getPreferences(),
                ]);
                dispatch({
                    type: ActionTypes.LOAD_FROM_STORAGE,
                    payload: {
                        currentView: config.onboarded ? 'main' : 'onboarding',
                        isOnboarded: config.onboarded,
                        layoutMode: config.layout || 'normal',
                        selectedProfile: prefs.selectedProfile || 'interview',
                        selectedLanguage: prefs.selectedLanguage || 'en-US',
                        selectedScreenshotInterval: prefs.selectedScreenshotInterval || '5',
                        selectedImageQuality: prefs.selectedImageQuality || 'medium',
                        backgroundColor: prefs.backgroundColor || '#1e1e1e',
                        backgroundTransparency: prefs.backgroundTransparency ?? 0.8,
                    },
                });
            } catch (error) {
                console.error('Error loading from storage:', error);
                dispatch({ type: ActionTypes.LOAD_FROM_STORAGE, payload: {} });
            }
        }
        loadFromStorage();
    }, []);

    useEffect(() => {
        if (!window.require) return;
        const { ipcRenderer } = window.require('electron');

        const handleNewResponse = (_, response) => addResponse(response);
        const handleUpdateResponse = (_, response) => updateResponse(response);
        const handleUpdateStatus = (_, status) => setStatus(status);
        const handleClickThrough = (_, isEnabled) => {
            dispatch({ type: ActionTypes.SET_CLICK_THROUGH, payload: isEnabled });
        };

        ipcRenderer.on('new-response', handleNewResponse);
        ipcRenderer.on('update-response', handleUpdateResponse);
        ipcRenderer.on('update-status', handleUpdateStatus);
        ipcRenderer.on('click-through-toggled', handleClickThrough);

        return () => {
            ipcRenderer.removeListener('new-response', handleNewResponse);
            ipcRenderer.removeListener('update-response', handleUpdateResponse);
            ipcRenderer.removeListener('update-status', handleUpdateStatus);
            ipcRenderer.removeListener('click-through-toggled', handleClickThrough);
        };
    }, [addResponse, updateResponse, setStatus]);

    const value = {
        state, dispatch, navigateTo, goBack, startSession, endSession,
        setStatus, setPreference, addResponse, updateResponse, setResponseIndex,
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

function useApp() {
    const context = useContext(AppContext);
    if (!context) throw new Error('useApp must be used within an AppProvider');
    return context;
}

// ==================== Custom Hooks ====================
function useElectron() {
    const ipcRef = useRef(null);

    useEffect(() => {
        if (window.require) ipcRef.current = window.require('electron').ipcRenderer;
    }, []);

    const invoke = useCallback(async (channel, ...args) => {
        if (!ipcRef.current) return null;
        try { return await ipcRef.current.invoke(channel, ...args); }
        catch (error) { console.error(`IPC error (${channel}):`, error); throw error; }
    }, []);

    const send = useCallback((channel, ...args) => {
        if (ipcRef.current) ipcRef.current.send(channel, ...args);
    }, []);

    const on = useCallback((channel, handler) => {
        if (!ipcRef.current) return () => { };
        ipcRef.current.on(channel, handler);
        return () => ipcRef.current?.removeListener(channel, handler);
    }, []);

    const platform = {
        isMacOS: typeof process !== 'undefined' && process.platform === 'darwin',
        isWindows: typeof process !== 'undefined' && process.platform === 'win32',
    };

    return { invoke, send, on, isElectron: !!window.require, platform };
}

function useStorage() {
    const { invoke } = useElectron();

    const getConfig = useCallback(async () => {
        const r = await invoke('storage:get-config');
        return r?.success ? r.data : {};
    }, [invoke]);

    const getApiKey = useCallback(async () => {
        const r = await invoke('storage:get-api-key');
        return r?.success ? r.data : '';
    }, [invoke]);

    const setApiKey = useCallback(async (key) => invoke('storage:set-api-key', key), [invoke]);

    const getPreferences = useCallback(async () => {
        const r = await invoke('storage:get-preferences');
        return r?.success ? r.data : {};
    }, [invoke]);

    const updatePreference = useCallback(async (key, value) =>
        invoke('storage:update-preference', key, value), [invoke]);

    const updateConfig = useCallback(async (key, value) =>
        invoke('storage:update-config', key, value), [invoke]);

    const getAllSessions = useCallback(async () => {
        const r = await invoke('storage:get-all-sessions');
        return r?.success ? r.data : [];
    }, [invoke]);

    const getSession = useCallback(async (id) => {
        const r = await invoke('storage:get-session', id);
        return r?.success ? r.data : null;
    }, [invoke]);

    const deleteSession = useCallback(async (id) => invoke('storage:delete-session', id), [invoke]);
    const deleteAllSessions = useCallback(async () => invoke('storage:delete-all-sessions'), [invoke]);

    const getTodayLimits = useCallback(async () => {
        const r = await invoke('storage:get-today-limits');
        return r?.success ? r.data : { flash: { count: 0 }, flashLite: { count: 0 } };
    }, [invoke]);

    return {
        getConfig, getApiKey, setApiKey, getPreferences, updatePreference, updateConfig,
        getAllSessions, getSession, deleteSession, deleteAllSessions, getTodayLimits
    };
}

// ==================== Icons ====================
const Icons = {
    Settings: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7.84 1.804A1 1 0 0 1 8.82 1h2.36a1 1 0 0 1 .98.804l.331 1.652a6.993 6.993 0 0 1 1.929 1.115l1.598-.54a1 1 0 0 1 1.186.447l1.18 2.044a1 1 0 0 1-.205 1.251l-1.267 1.113a7.047 7.047 0 0 1 0 2.228l1.267 1.113a1 1 0 0 1 .206 1.25l-1.18 2.045a1 1 0 0 1-1.187.447l-1.598-.54a6.993 6.993 0 0 1-1.929 1.115l-.33 1.652a1 1 0 0 1-.98.804H8.82a1 1 0 0 1-.98-.804l-.331-1.652a6.993 6.993 0 0 1-1.929-1.115l-1.598.54a1 1 0 0 1-1.186-.447l-1.18-2.044a1 1 0 0 1 .205-1.251l1.267-1.114a7.05 7.05 0 0 1 0-2.227L1.821 7.773a1 1 0 0 1-.206-1.25l1.18-2.045a1 1 0 0 1 1.187-.447l1.598.54A6.992 6.992 0 0 1 7.51 3.456l.33-1.652ZM10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" clipRule="evenodd" /></svg>,
    Help: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM8.94 6.94a.75.75 0 1 1-1.061-1.061 3 3 0 1 1 2.871 5.026v.345a.75.75 0 0 1-1.5 0v-.5c0-.72.57-1.172 1.081-1.287A1.5 1.5 0 1 0 8.94 6.94ZM10 15a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd" /></svg>,
    History: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-13a.75.75 0 0 0-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 0 0 0-1.5h-3.25V5Z" clipRule="evenodd" /></svg>,
    Close: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" /></svg>,
    Sparkles: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M15.98 1.804a1 1 0 0 0-1.96 0l-.24 1.192a1 1 0 0 1-.784.785l-1.192.238a1 1 0 0 0 0 1.962l1.192.238a1 1 0 0 1 .785.785l.238 1.192a1 1 0 0 0 1.962 0l.238-1.192a1 1 0 0 1 .785-.785l1.192-.238a1 1 0 0 0 0-1.962l-1.192-.238a1 1 0 0 1-.785-.785l-.238-1.192ZM6.949 5.684a1 1 0 0 0-1.898 0l-.683 2.051a1 1 0 0 1-.633.633l-2.051.683a1 1 0 0 0 0 1.898l2.051.684a1 1 0 0 1 .633.632l.683 2.051a1 1 0 0 0 1.898 0l.683-2.051a1 1 0 0 1 .633-.633l2.051-.683a1 1 0 0 0 0-1.898l-2.051-.683a1 1 0 0 1-.633-.633L6.95 5.684Z" /></svg>,
    ChevronLeft: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M15 6L9 12L15 18" /></svg>,
    ChevronRight: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M9 6L15 12L9 18" /></svg>,
};

// ==================== Header Component ====================
function Header() {
    const { state, navigateTo, goBack, endSession } = useApp();
    const { invoke, platform } = useElectron();
    const { currentView, statusText, startTime, isClickThrough } = state;

    const [updateAvailable, setUpdateAvailable] = useState(false);
    const [elapsedTime, setElapsedTime] = useState('');

    const viewTitles = {
        onboarding: 'Welcome to Cheating Daddy',
        main: 'Cheating Daddy',
        customize: 'Customize',
        help: 'Help & Shortcuts',
        history: 'Conversation History',
        assistant: 'Cheating Daddy',
    };

    const title = viewTitles[currentView] || 'Cheating Daddy';
    const isNavigationView = ['customize', 'help', 'history'].includes(currentView);

    useEffect(() => {
        if (currentView !== 'assistant' || !startTime) { setElapsedTime(''); return; }
        const updateTimer = () => {
            const elapsed = Math.floor((Date.now() - startTime) / 1000);
            setElapsedTime(elapsed >= 60 ? `${Math.floor(elapsed / 60)}m ${elapsed % 60}s` : `${elapsed}s`);
        };
        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, [currentView, startTime]);

    const handleClose = useCallback(async () => {
        if (isNavigationView) goBack();
        else if (currentView === 'assistant') await endSession();
        else await invoke('quit-application');
    }, [currentView, isNavigationView, goBack, endSession, invoke]);

    const handleHideToggle = useCallback(async () => {
        await invoke('toggle-window-visibility');
    }, [invoke]);

    const modKey = platform.isMacOS ? 'Cmd' : 'Ctrl';

    return (
        <header className="header">
            <div className="header-title">{title}</div>
            <div className="header-actions">
                {currentView === 'assistant' && (
                    <>
                        {elapsedTime && <span className="status-time">{elapsedTime}</span>}
                        {statusText && <span className="status-text">{statusText}</span>}
                        {isClickThrough && <span className="click-through-badge">click-through</span>}
                    </>
                )}
                {currentView === 'main' && (
                    <>
                        <button className="btn-icon" onClick={() => navigateTo('history')} title="History"><Icons.History /></button>
                        <button className="btn-icon" onClick={() => navigateTo('customize')} title="Settings"><Icons.Settings /></button>
                        <button className="btn-icon" onClick={() => navigateTo('help')} title="Help"><Icons.Help /></button>
                    </>
                )}
                {currentView === 'assistant' && (
                    <button className="hide-button" onClick={handleHideToggle}>
                        Hide&nbsp;&nbsp;<span className="key-badge">{modKey}</span>&nbsp;&nbsp;<span className="key-badge">\</span>
                    </button>
                )}
                <button className="btn-icon close-button" onClick={handleClose} title={isNavigationView ? 'Back' : 'Close'}><Icons.Close /></button>
            </div>
        </header>
    );
}

// ==================== MainView Component ====================
function MainView() {
    const { startSession } = useApp();
    const { getApiKey, setApiKey } = useStorage();
    const { invoke, platform } = useElectron();

    const [apiKey, setApiKeyState] = useState('');
    const [isInitializing, setIsInitializing] = useState(false);
    const [showError, setShowError] = useState(false);

    useEffect(() => {
        async function loadApiKey() {
            const key = await getApiKey();
            if (key) setApiKeyState(key);
        }
        loadApiKey();
    }, [getApiKey]);

    const handleInputChange = useCallback(async (e) => {
        const value = e.target.value;
        setApiKeyState(value);
        await setApiKey(value);
        if (showError) setShowError(false);
    }, [setApiKey, showError]);

    const handleStart = useCallback(async () => {
        if (isInitializing) return;
        if (!apiKey || apiKey.trim() === '') {
            setShowError(true);
            setTimeout(() => setShowError(false), 1000);
            return;
        }
        setIsInitializing(true);
        try {
            if (window.cheatingDaddy) {
                const prefs = await window.cheatingDaddy.storage.getPreferences();
                await window.cheatingDaddy.initializeGemini(prefs.selectedProfile || 'interview', prefs.selectedLanguage || 'en-US');
                window.cheatingDaddy.startCapture(prefs.selectedScreenshotInterval || '5', prefs.selectedImageQuality || 'medium');
            }
            startSession();
        } catch (error) {
            console.error('Failed to start session:', error);
            setIsInitializing(false);
        }
    }, [apiKey, isInitializing, startSession]);

    useEffect(() => {
        const handleKeydown = (e) => {
            const isStartShortcut = platform.isMacOS ? e.metaKey && e.key === 'Enter' : e.ctrlKey && e.key === 'Enter';
            if (isStartShortcut) { e.preventDefault(); handleStart(); }
        };
        document.addEventListener('keydown', handleKeydown);
        return () => document.removeEventListener('keydown', handleKeydown);
    }, [handleStart, platform.isMacOS]);

    const handleApiKeyHelp = useCallback(async () => {
        await invoke('open-external', 'https://aistudio.google.com/apikey');
    }, [invoke]);

    const shortcutKey = platform.isMacOS ? 'Cmd' : 'Ctrl';

    return (
        <div className="main-view">
            <div className="main-view-content">
                <div className="hero-section">
                    <div className="hero-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                        </svg>
                    </div>
                    <h1 className="hero-title">Welcome to <span className="text-gradient">Cheating Daddy</span></h1>
                    <p className="hero-subtitle">Your AI-powered assistant for interviews, presentations, and meetings</p>
                </div>
                <div className="input-section">
                    <div className={`api-key-input-wrapper ${showError ? 'error' : ''}`}>
                        <input type="password" placeholder="Enter your Gemini API Key" value={apiKey} onChange={handleInputChange} className="api-key-input" autoComplete="off" />
                    </div>
                    <button className={`start-button ${isInitializing ? 'initializing' : ''}`} onClick={handleStart} disabled={isInitializing}>
                        <span className="start-button-text">Start Session</span>
                        <span className="start-button-shortcut">{shortcutKey}+Enter</span>
                    </button>
                </div>
                <p className="help-text">Don't have an API key? <button className="help-link" onClick={handleApiKeyHelp}>Get one from Google AI Studio →</button></p>
                <div className="features-section">
                    <div className="feature-card"><div className="feature-icon">🎤</div><div className="feature-text"><h3>Audio Capture</h3><p>Listens to your conversations</p></div></div>
                    <div className="feature-card"><div className="feature-icon">🖥️</div><div className="feature-text"><h3>Screen Analysis</h3><p>Understands what you see</p></div></div>
                    <div className="feature-card"><div className="feature-icon">⚡</div><div className="feature-text"><h3>Real-time AI</h3><p>Instant helpful responses</p></div></div>
                </div>
            </div>
        </div>
    );
}

// ==================== AssistantView Component ====================
const PROFILE_NAMES = { interview: 'Job Interview', sales: 'Sales Call', meeting: 'Business Meeting', presentation: 'Presentation', negotiation: 'Negotiation', exam: 'Exam Assistant' };

function AssistantView() {
    const { state, setResponseIndex } = useApp();
    const { getTodayLimits } = useStorage();
    const { on } = useElectron();

    const { responses, currentResponseIndex, selectedProfile } = state;
    const responseContainerRef = useRef(null);
    const [textInput, setTextInput] = useState('');
    const [flashCount, setFlashCount] = useState(0);
    const [flashLiteCount, setFlashLiteCount] = useState(0);

    useEffect(() => {
        async function loadLimits() {
            const limits = await getTodayLimits();
            setFlashCount(limits.flash?.count || 0);
            setFlashLiteCount(limits.flashLite?.count || 0);
        }
        loadLimits();
    }, [getTodayLimits]);

    const currentResponse = responses.length > 0 && currentResponseIndex >= 0
        ? responses[currentResponseIndex]
        : `Hey, I'm listening to your ${PROFILE_NAMES[selectedProfile] || 'session'}...`;

    const renderMarkdown = useCallback((content) => {
        if (typeof window !== 'undefined' && window.marked) {
            try { window.marked.setOptions({ breaks: true, gfm: true }); return window.marked.parse(content); }
            catch (e) { return content; }
        }
        return content;
    }, []);

    useEffect(() => {
        if (responseContainerRef.current) responseContainerRef.current.innerHTML = renderMarkdown(currentResponse);
    }, [currentResponse, renderMarkdown]);

    const navigatePrev = useCallback(() => { if (currentResponseIndex > 0) setResponseIndex(currentResponseIndex - 1); }, [currentResponseIndex, setResponseIndex]);
    const navigateNext = useCallback(() => { if (currentResponseIndex < responses.length - 1) setResponseIndex(currentResponseIndex + 1); }, [currentResponseIndex, responses.length, setResponseIndex]);

    useEffect(() => {
        const cleanupPrev = on('navigate-previous-response', navigatePrev);
        const cleanupNext = on('navigate-next-response', navigateNext);
        return () => { cleanupPrev(); cleanupNext(); };
    }, [on, navigatePrev, navigateNext]);

    const handleSendText = useCallback(async () => {
        if (!textInput.trim()) return;
        const message = textInput.trim();
        setTextInput('');
        if (window.cheatingDaddy?.sendTextMessage) await window.cheatingDaddy.sendTextMessage(message);
    }, [textInput]);

    const handleKeyDown = useCallback((e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendText(); }
    }, [handleSendText]);

    const handleScreenAnalyze = useCallback(() => {
        if (window.captureManualScreenshot) window.captureManualScreenshot();
    }, []);

    const totalUsed = flashCount + flashLiteCount;
    const responseCounter = responses.length > 0 ? `${currentResponseIndex + 1}/${responses.length}` : '';

    return (
        <div className="assistant-view">
            <div ref={responseContainerRef} className="response-container markdown-content" />
            <div className="input-bar">
                <button className="nav-btn" onClick={navigatePrev} disabled={currentResponseIndex <= 0}><Icons.ChevronLeft /></button>
                {responseCounter && <span className="response-counter">{responseCounter}</span>}
                <button className="nav-btn" onClick={navigateNext} disabled={currentResponseIndex >= responses.length - 1}><Icons.ChevronRight /></button>
                <input type="text" className="text-input" placeholder="Type a message to the AI..." value={textInput} onChange={(e) => setTextInput(e.target.value)} onKeyDown={handleKeyDown} />
                <button className="analyze-btn" onClick={handleScreenAnalyze}><Icons.Sparkles /><span>Analyze screen</span><span className="usage-count">({totalUsed}/40)</span></button>
            </div>
        </div>
    );
}

// ==================== Simple Views ====================
function CustomizeView() {
    return <div className="customize-view"><div className="customize-content"><section className="settings-section"><h2 className="section-title"><span className="section-icon">⚙️</span>Settings</h2><p className="section-desc">Customize your experience in the Settings panel</p></section></div></div>;
}

function HelpView() {
    return <div className="help-view"><div className="help-content"><section className="help-section"><h2 className="section-title"><span className="section-icon">⌨️</span>Keyboard Shortcuts</h2><p>Ctrl+Enter - Start session / Analyze screen</p><p>Ctrl+\ - Hide/Show window</p><p>Ctrl+M - Toggle click-through mode</p></section></div></div>;
}

function HistoryView() {
    return <div className="history-view"><div className="history-content"><div className="empty-state"><span className="empty-icon">📜</span><h3>Session History</h3><p>Your conversation history will appear here</p></div></div></div>;
}

function OnboardingView() {
    const { navigateTo } = useApp();
    const { updateConfig } = useStorage();

    const handleGetStarted = useCallback(async () => {
        await updateConfig('onboarded', true);
        navigateTo('main');
    }, [updateConfig, navigateTo]);

    return (
        <div className="onboarding-view">
            <div className="onboarding-container">
                <div className="step-content">
                    <div className="step-icon">✨</div>
                    <h1 className="step-title">Welcome to Cheating Daddy</h1>
                    <p className="step-subtitle">Your AI-powered assistant</p>
                    <p className="step-description">Get real-time help during interviews, meetings, and presentations.</p>
                </div>
                <button className="nav-btn primary" onClick={handleGetStarted}>Get Started</button>
            </div>
        </div>
    );
}

// ==================== App Component ====================
function App() {
    const { state } = useApp();
    const { currentView, isStorageLoaded, backgroundColor, backgroundTransparency } = state;

    useEffect(() => {
        if (!isStorageLoaded) return;
        const hexToRgb = (hex) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) } : { r: 18, g: 18, b: 24 };
        };
        const baseRgb = hexToRgb(backgroundColor);
        const alpha = backgroundTransparency;
        const root = document.documentElement;
        root.style.setProperty('--bg-primary', `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${alpha})`);
        root.style.setProperty('--bg-secondary', `rgba(${baseRgb.r + 10}, ${baseRgb.g + 10}, ${baseRgb.b + 12}, ${alpha})`);
    }, [isStorageLoaded, backgroundColor, backgroundTransparency]);

    const renderView = () => {
        switch (currentView) {
            case 'onboarding': return <OnboardingView />;
            case 'main': return <MainView />;
            case 'assistant': return <AssistantView />;
            case 'customize': return <CustomizeView />;
            case 'help': return <HelpView />;
            case 'history': return <HistoryView />;
            default: return <MainView />;
        }
    };

    if (!isStorageLoaded) {
        return <div className="app-loading"><div className="loading-spinner"></div></div>;
    }

    return (
        <div className="app-container">
            <Header />
            <main className={`main-content view-${currentView}`}>
                <div className="view-container animate-fade-in" key={currentView}>{renderView()}</div>
            </main>
        </div>
    );
}

// ==================== Render ====================
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<AppProvider><App /></AppProvider>);
