// React App - Premium Edition (Plain JavaScript)
// Using React.createElement for all components

const { useState, useEffect, useCallback, useReducer, useContext, createContext, useRef } = React;
const h = React.createElement; // Shorthand for createElement

// ==================== App Context ====================
const initialState = {
    currentView: 'main',
    sessionActive: false,
    startTime: null,
    statusText: '',
    selectedProfile: 'interview',
    selectedLanguage: 'en-US',
    responses: [],
    currentResponseIndex: -1,
    isClickThrough: false,
    isStorageLoaded: false,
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
            return { ...state, responses: [...state.responses, action.payload], currentResponseIndex: state.responses.length };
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
        default:
            return state;
    }
}

const AppContext = createContext(null);

function AppProvider({ children }) {
    const [state, dispatch] = useReducer(appReducer, initialState);

    const navigateTo = useCallback((view) => {
        dispatch({ type: ActionTypes.SET_VIEW, payload: view });
        // Update window sizes
        if (window.require) {
            window.require('electron').ipcRenderer.invoke('update-sizes');
        }
    }, []);

    const goBack = useCallback(() => {
        navigateTo('main');
    }, [navigateTo]);

    const setStatus = useCallback((text) => {
        dispatch({ type: ActionTypes.SET_STATUS, payload: text });
    }, []);

    const startSession = useCallback(() => {
        dispatch({ type: ActionTypes.SET_SESSION_ACTIVE, payload: true });
        dispatch({ type: ActionTypes.SET_START_TIME, payload: Date.now() });
        dispatch({ type: ActionTypes.CLEAR_RESPONSES });
        navigateTo('assistant');
    }, [navigateTo]);

    const endSession = useCallback(async () => {
        dispatch({ type: ActionTypes.SET_SESSION_ACTIVE, payload: false });
        if (window.cheatingDaddy) window.cheatingDaddy.stopCapture();
        if (window.require) {
            await window.require('electron').ipcRenderer.invoke('close-session');
        }
        navigateTo('main');
    }, [navigateTo]);

    const addResponse = useCallback((response) => {
        dispatch({ type: ActionTypes.ADD_RESPONSE, payload: response });
    }, []);

    const updateResponse = useCallback((response) => {
        dispatch({ type: ActionTypes.UPDATE_RESPONSE, payload: response });
    }, []);

    const setResponseIndex = useCallback((index) => {
        dispatch({ type: ActionTypes.SET_RESPONSE_INDEX, payload: index });
    }, []);

    // Load from storage with retry
    useEffect(() => {
        let retryCount = 0;
        const maxRetries = 20;

        async function loadFromStorage() {
            if (!window.cheatingDaddy?.storage && retryCount < maxRetries) {
                retryCount++;
                setTimeout(loadFromStorage, 100);
                return;
            }

            try {
                if (window.cheatingDaddy?.storage) {
                    const [config, prefs] = await Promise.all([
                        window.cheatingDaddy.storage.getConfig(),
                        window.cheatingDaddy.storage.getPreferences()
                    ]);
                    dispatch({
                        type: ActionTypes.LOAD_FROM_STORAGE,
                        payload: {
                            currentView: config.onboarded ? 'main' : 'main',
                            selectedProfile: prefs.selectedProfile || 'interview',
                            selectedLanguage: prefs.selectedLanguage || 'en-US',
                        }
                    });
                } else {
                    dispatch({ type: ActionTypes.LOAD_FROM_STORAGE, payload: {} });
                }
            } catch (error) {
                console.error('Error loading from storage:', error);
                dispatch({ type: ActionTypes.LOAD_FROM_STORAGE, payload: {} });
            }
        }
        loadFromStorage();
    }, []);

    // Set up IPC listeners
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

    const value = { state, dispatch, navigateTo, goBack, startSession, endSession, addResponse, updateResponse, setResponseIndex, setStatus };
    return h(AppContext.Provider, { value }, children);
}

function useApp() {
    const context = useContext(AppContext);
    if (!context) throw new Error('useApp must be used within AppProvider');
    return context;
}

// ==================== SVG Icons ====================
const SettingsIcon = h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', width: 20, height: 20 },
    h('path', { fillRule: 'evenodd', d: 'M7.84 1.804A1 1 0 0 1 8.82 1h2.36a1 1 0 0 1 .98.804l.331 1.652a6.993 6.993 0 0 1 1.929 1.115l1.598-.54a1 1 0 0 1 1.186.447l1.18 2.044a1 1 0 0 1-.205 1.251l-1.267 1.113a7.047 7.047 0 0 1 0 2.228l1.267 1.113a1 1 0 0 1 .206 1.25l-1.18 2.045a1 1 0 0 1-1.187.447l-1.598-.54a6.993 6.993 0 0 1-1.929 1.115l-.33 1.652a1 1 0 0 1-.98.804H8.82a1 1 0 0 1-.98-.804l-.331-1.652a6.993 6.993 0 0 1-1.929-1.115l-1.598.54a1 1 0 0 1-1.186-.447l-1.18-2.044a1 1 0 0 1 .205-1.251l1.267-1.114a7.05 7.05 0 0 1 0-2.227L1.821 7.773a1 1 0 0 1-.206-1.25l1.18-2.045a1 1 0 0 1 1.187-.447l1.598.54A6.992 6.992 0 0 1 7.51 3.456l.33-1.652ZM10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', clipRule: 'evenodd' })
);

const HelpIcon = h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', width: 20, height: 20 },
    h('path', { fillRule: 'evenodd', d: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM8.94 6.94a.75.75 0 1 1-1.061-1.061 3 3 0 1 1 2.871 5.026v.345a.75.75 0 0 1-1.5 0v-.5c0-.72.57-1.172 1.081-1.287A1.5 1.5 0 1 0 8.94 6.94ZM10 15a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z', clipRule: 'evenodd' })
);

const HistoryIcon = h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', width: 20, height: 20 },
    h('path', { fillRule: 'evenodd', d: 'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-13a.75.75 0 0 0-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 0 0 0-1.5h-3.25V5Z', clipRule: 'evenodd' })
);

const CloseIcon = h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', width: 20, height: 20 },
    h('path', { d: 'M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z' })
);

const MinimizeIcon = h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', width: 16, height: 16 },
    h('path', { d: 'M4 10a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1z' })
);

const MaximizeIcon = h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', width: 16, height: 16 },
    h('path', { fillRule: 'evenodd', d: 'M4.5 3A1.5 1.5 0 003 4.5v11A1.5 1.5 0 004.5 17h11a1.5 1.5 0 001.5-1.5v-11A1.5 1.5 0 0015.5 3h-11zM5 5.5a.5.5 0 01.5-.5h9a.5.5 0 01.5.5v9a.5.5 0 01-.5.5h-9a.5.5 0 01-.5-.5v-9z', clipRule: 'evenodd' })
);

const BackIcon = h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', width: 20, height: 20 },
    h('path', { fillRule: 'evenodd', d: 'M17 10a.75.75 0 0 1-.75.75H5.612l4.158 3.96a.75.75 0 1 1-1.04 1.08l-5.5-5.25a.75.75 0 0 1 0-1.08l5.5-5.25a.75.75 0 1 1 1.04 1.08L5.612 9.25H16.25A.75.75 0 0 1 17 10Z', clipRule: 'evenodd' })
);

// Eye icon for incognito mode
const EyeIcon = h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', width: 18, height: 18 },
    h('path', { d: 'M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z' }),
    h('path', { fillRule: 'evenodd', d: 'M.664 10.59a1.651 1.651 0 0 1 0-1.186A10.004 10.004 0 0 1 10 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0 1 10 17c-4.257 0-7.893-2.66-9.336-6.41ZM14 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', clipRule: 'evenodd' })
);

const EyeSlashIcon = h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', width: 18, height: 18 },
    h('path', { fillRule: 'evenodd', d: 'M3.28 2.22a.75.75 0 0 0-1.06 1.06l14.5 14.5a.75.75 0 1 0 1.06-1.06l-1.745-1.745a10.029 10.029 0 0 0 3.3-4.38 1.651 1.651 0 0 0 0-1.185A10.004 10.004 0 0 0 9.999 3a9.956 9.956 0 0 0-4.744 1.194L3.28 2.22ZM7.752 6.69l1.092 1.092a2.5 2.5 0 0 1 3.374 3.373l1.091 1.092a4 4 0 0 0-5.557-5.557Z', clipRule: 'evenodd' }),
    h('path', { d: 'm10.748 13.93 2.523 2.523a9.987 9.987 0 0 1-3.27.547c-4.258 0-7.894-2.66-9.337-6.41a1.651 1.651 0 0 1 0-1.186A10.007 10.007 0 0 1 2.839 6.02L6.07 9.252a4 4 0 0 0 4.678 4.678Z' })
);

// ==================== Header Component ====================
function Header() {
    const { state, navigateTo, goBack, endSession } = useApp();
    const { currentView, statusText, startTime, isClickThrough } = state;
    const [elapsedTime, setElapsedTime] = useState('');
    const [isMaximized, setIsMaximized] = useState(false);
    const [isIncognito, setIsIncognito] = useState(false);

    const viewTitles = {
        main: 'GhostMate',
        customize: 'Settings',
        help: 'Help & Shortcuts',
        history: 'Session History',
        assistant: 'Live Session',
    };

    const title = viewTitles[currentView] || 'GhostMate';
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

    const handleMinimize = useCallback(() => {
        if (window.require) window.require('electron').ipcRenderer.invoke('window-minimize');
    }, []);

    const handleMaximize = useCallback(async () => {
        if (window.require) {
            const result = await window.require('electron').ipcRenderer.invoke('window-toggle-maximize');
            setIsMaximized(result?.isMaximized || false);
        }
    }, []);

    const handleClose = useCallback(() => {
        if (isNavigationView) goBack();
        else if (currentView === 'assistant') endSession();
        else if (window.require) window.require('electron').ipcRenderer.invoke('quit-application');
    }, [currentView, isNavigationView, goBack, endSession]);

    const handleIncognitoToggle = useCallback(() => {
        if (window.require) {
            window.require('electron').ipcRenderer.invoke('toggle-window-visibility');
            setIsIncognito(!isIncognito);
        }
    }, [isIncognito]);

    return h('header', { className: 'header' },
        h('div', { className: 'header-title' }, title),
        h('div', { className: 'header-actions' },
            currentView === 'assistant' && elapsedTime && h('span', { className: 'status-time' }, `⏱ ${elapsedTime}`),
            currentView === 'assistant' && statusText && h('span', { className: 'status-text' }, statusText),
            currentView === 'assistant' && isClickThrough && h('span', { className: 'click-through-badge' }, '👆 Click-through'),
            // Incognito toggle button - shown in assistant view
            currentView === 'assistant' && h('button', {
                className: `btn-icon incognito-btn ${isIncognito ? 'active' : ''}`,
                onClick: handleIncognitoToggle,
                title: isIncognito ? 'Show window (Ctrl+\\)' : 'Go incognito (Ctrl+\\)'
            }, isIncognito ? EyeSlashIcon : EyeIcon),
            currentView === 'main' && h('button', { className: 'btn-icon', onClick: () => navigateTo('history'), title: 'History' }, HistoryIcon),
            currentView === 'main' && h('button', { className: 'btn-icon', onClick: () => navigateTo('customize'), title: 'Settings' }, SettingsIcon),
            currentView === 'main' && h('button', { className: 'btn-icon', onClick: () => navigateTo('help'), title: 'Help' }, HelpIcon),
            isNavigationView && h('button', { className: 'btn-icon', onClick: goBack, title: 'Back' }, BackIcon),
            h('div', { className: 'window-controls' },
                h('button', { className: 'btn-icon window-btn close-button', onClick: handleClose, title: isNavigationView ? 'Back' : currentView === 'assistant' ? 'End Session' : 'Close' }, CloseIcon)
            )
        )
    );
}

// ==================== MainView Component ====================
function MainView() {
    const { startSession } = useApp();
    const [apiKey, setApiKey] = useState('');
    const [isInitializing, setIsInitializing] = useState(false);
    const [showError, setShowError] = useState(false);
    const isMac = typeof process !== 'undefined' && process.platform === 'darwin';

    useEffect(() => {
        async function loadApiKey() {
            if (window.cheatingDaddy?.storage) {
                const key = await window.cheatingDaddy.storage.getApiKey();
                if (key) setApiKey(key);
            }
        }
        loadApiKey();
    }, []);

    // Expose handleStart for global shortcut
    useEffect(() => {
        window.cheatingDaddy = window.cheatingDaddy || {};
        window.cheatingDaddy.element = () => ({ handleStart });
    }, [apiKey, isInitializing]);

    const handleInputChange = useCallback(async (e) => {
        const value = e.target.value;
        setApiKey(value);
        if (window.cheatingDaddy?.storage) await window.cheatingDaddy.storage.setApiKey(value);
        if (showError) setShowError(false);
    }, [showError]);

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
                // Initialize Gemini first
                const success = await window.cheatingDaddy.initializeGemini(prefs.selectedProfile || 'interview', prefs.selectedLanguage || 'en-US');
                console.log('Gemini initialized:', success);

                // Navigate to assistant view BEFORE starting capture
                // This way the user sees the assistant view while selecting screen
                startSession();

                // Start capture after navigation (this will show screen picker)
                try {
                    await window.cheatingDaddy.startCapture(prefs.selectedScreenshotInterval || '5', prefs.selectedImageQuality || 'medium');
                } catch (captureError) {
                    console.warn('Screen capture cancelled or failed:', captureError.message);
                    // Don't end session - user can still use text input
                }
            } else {
                startSession();
            }
        } catch (error) {
            console.error('Failed to start session:', error);
            setIsInitializing(false);
        }
    }, [apiKey, isInitializing, startSession]);

    const handleApiKeyHelp = useCallback(() => {
        if (window.require) window.require('electron').ipcRenderer.invoke('open-external', 'https://aistudio.google.com/apikey');
    }, []);

    return h('div', { className: 'main-view' },
        h('div', { className: 'main-view-content' },
            h('div', { className: 'hero-section' },
                h('div', { className: 'hero-icon' },
                    h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', fill: 'currentColor', width: 38, height: 38 },
                        h('path', { d: 'M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z' })
                    )
                ),
                h('h1', { className: 'hero-title' }, 'Welcome to ', h('span', { className: 'text-gradient' }, 'GhostMate')),
                h('p', { className: 'hero-subtitle' }, 'Your AI-powered assistant for interviews, presentations, meetings and more')
            ),
            h('div', { className: 'input-section' },
                h('div', { className: `api-key-input-wrapper ${showError ? 'error' : ''}` },
                    h('input', { type: 'password', placeholder: 'Enter your Gemini API Key', value: apiKey, onChange: handleInputChange, className: 'api-key-input', autoComplete: 'off' })
                ),
                h('button', { className: `start-button ${isInitializing ? 'initializing' : ''}`, onClick: handleStart, disabled: isInitializing },
                    h('span', { className: 'start-button-text' }, isInitializing ? '⏳ Starting...' : '✨ Start Session'),
                    !isInitializing && h('span', { className: 'start-button-shortcut' }, `${isMac ? 'Cmd' : 'Ctrl'}+Enter`)
                )
            ),
            h('p', { className: 'help-text' }, "Don't have an API key? ",
                h('button', { className: 'help-link', onClick: handleApiKeyHelp }, 'Get one from Google AI Studio →')
            ),
            h('div', { className: 'features-section' },
                h('div', { className: 'feature-card' },
                    h('div', { className: 'feature-icon' }, '🎤'),
                    h('div', { className: 'feature-text' },
                        h('h3', null, 'Audio Capture'),
                        h('p', null, 'Listens to your conversations')
                    )
                ),
                h('div', { className: 'feature-card' },
                    h('div', { className: 'feature-icon' }, '🖥️'),
                    h('div', { className: 'feature-text' },
                        h('h3', null, 'Screen Analysis'),
                        h('p', null, 'Understands what you see')
                    )
                ),
                h('div', { className: 'feature-card' },
                    h('div', { className: 'feature-icon' }, '⚡'),
                    h('div', { className: 'feature-text' },
                        h('h3', null, 'Real-time AI'),
                        h('p', null, 'Instant helpful responses')
                    )
                )
            )
        )
    );
}

// ==================== AssistantView Component ====================
function AssistantView() {
    const { state, setResponseIndex } = useApp();
    const { responses, currentResponseIndex, selectedProfile } = state;
    const responseContainerRef = useRef(null);
    const [textInput, setTextInput] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    const PROFILE_NAMES = { interview: 'Job Interview', sales: 'Sales Call', meeting: 'Business Meeting', exam: 'Exam Helper', presentation: 'Presentation', negotiation: 'Negotiation' };
    const currentResponse = responses.length > 0 && currentResponseIndex >= 0
        ? responses[currentResponseIndex]
        : `🎧 Listening to your ${PROFILE_NAMES[selectedProfile] || 'session'}...\n\nI'm analyzing audio from your conversation. Ask questions or press **Analyze Screen** to get help with what's on your screen.`;

    useEffect(() => {
        if (responseContainerRef.current) {
            if (window.marked) {
                responseContainerRef.current.innerHTML = window.marked.parse(currentResponse);
                // Apply syntax highlighting if available
                if (window.hljs) {
                    responseContainerRef.current.querySelectorAll('pre code').forEach(block => {
                        window.hljs.highlightElement(block);
                    });
                }
            } else {
                responseContainerRef.current.textContent = currentResponse;
            }
        }
    }, [currentResponse]);

    // Reset analyzing state when new response arrives
    useEffect(() => {
        if (responses.length > 0 && isAnalyzing) {
            setIsAnalyzing(false);
        }
    }, [responses.length]);

    const navigatePrev = useCallback(() => { if (currentResponseIndex > 0) setResponseIndex(currentResponseIndex - 1); }, [currentResponseIndex, setResponseIndex]);
    const navigateNext = useCallback(() => { if (currentResponseIndex < responses.length - 1) setResponseIndex(currentResponseIndex + 1); }, [currentResponseIndex, responses.length, setResponseIndex]);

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
        if (isAnalyzing) return;
        setIsAnalyzing(true);
        if (window.captureManualScreenshot) {
            window.captureManualScreenshot();
        }
        // Fallback timeout in case response doesn't arrive
        setTimeout(() => setIsAnalyzing(false), 10000);
    }, [isAnalyzing]);

    const responseCounter = responses.length > 0 ? `${currentResponseIndex + 1}/${responses.length}` : '0/0';

    return h('div', { className: 'assistant-view' },
        h('div', { ref: responseContainerRef, className: 'response-container markdown-content' }),
        h('div', { className: 'input-bar' },
            h('button', { className: 'nav-btn', onClick: navigatePrev, disabled: currentResponseIndex <= 0, title: 'Previous response' }, '◀'),
            h('span', { className: 'response-counter' }, responseCounter),
            h('button', { className: 'nav-btn', onClick: navigateNext, disabled: currentResponseIndex >= responses.length - 1, title: 'Next response' }, '▶'),
            h('input', { type: 'text', className: 'text-input', placeholder: 'Type a message to the AI...', value: textInput, onChange: (e) => setTextInput(e.target.value), onKeyDown: handleKeyDown }),
            h('button', {
                className: `analyze-btn ${isAnalyzing ? 'analyzing' : ''}`,
                onClick: handleScreenAnalyze,
                disabled: isAnalyzing
            },
                isAnalyzing ? h('span', { className: 'analyze-spinner' }) : null,
                isAnalyzing ? ' Analyzing...' : '✨ Analyze Screen'
            )
        )
    );
}

// ==================== CustomizeView Component ====================
function CustomizeView() {
    const [preferences, setPreferences] = useState({
        selectedProfile: 'interview',
        selectedLanguage: 'en-US',
        audioMode: 'speaker_only',
        googleSearchEnabled: true,
    });

    useEffect(() => {
        async function loadPrefs() {
            if (window.cheatingDaddy?.storage) {
                const prefs = await window.cheatingDaddy.storage.getPreferences();
                setPreferences(prev => ({ ...prev, ...prefs }));
            }
        }
        loadPrefs();
    }, []);

    const updatePref = useCallback(async (key, value) => {
        setPreferences(prev => ({ ...prev, [key]: value }));
        if (window.cheatingDaddy?.storage) {
            await window.cheatingDaddy.storage.updatePreference(key, value);
        }
    }, []);

    const profiles = [
        { value: 'interview', label: '💼 Job Interview', desc: 'Perfect for technical and behavioral interviews' },
        { value: 'sales', label: '📈 Sales Call', desc: 'Helps with objection handling and pitching' },
        { value: 'meeting', label: '🤝 Business Meeting', desc: 'Assists with discussions and presentations' },
        { value: 'exam', label: '📝 Exam Helper', desc: 'Quick answers for exams and quizzes' },
        { value: 'presentation', label: '🎤 Presentation', desc: 'Supports public speaking and Q&A' },
        { value: 'negotiation', label: '💰 Negotiation', desc: 'Strategic responses for deal-making' },
    ];

    const audioModes = [
        { value: 'speaker_only', label: '🔊 Speaker Only', desc: 'Captures system audio' },
        { value: 'mic_only', label: '🎤 Microphone Only', desc: 'Captures your voice' },
        { value: 'both', label: '🎧 Both', desc: 'Captures all audio' },
    ];

    return h('div', { className: 'customize-view' },
        h('div', { className: 'customize-content' },
            // Profile Selection
            h('section', { className: 'settings-section' },
                h('h2', { className: 'section-title' }, h('span', { className: 'section-icon' }, '🎯'), 'Assistant Profile'),
                h('div', { className: 'session-list' },
                    profiles.map(p =>
                        h('div', {
                            key: p.value,
                            className: `session-card ${preferences.selectedProfile === p.value ? 'active' : ''}`,
                            onClick: () => updatePref('selectedProfile', p.value),
                            style: preferences.selectedProfile === p.value ? { borderColor: 'var(--text-accent)', background: 'var(--bg-glass-strong)' } : {}
                        },
                            h('div', { className: 'session-info' },
                                h('h4', null, p.label),
                                h('p', null, p.desc)
                            ),
                            preferences.selectedProfile === p.value && h('div', { className: 'session-meta' }, h('span', { style: { color: 'var(--success)' } }, '✓'))
                        )
                    )
                )
            ),
            // Audio Mode
            h('section', { className: 'settings-section' },
                h('h2', { className: 'section-title' }, h('span', { className: 'section-icon' }, '🎧'), 'Audio Mode'),
                h('div', { className: 'session-list' },
                    audioModes.map(m =>
                        h('div', {
                            key: m.value,
                            className: `session-card`,
                            onClick: () => updatePref('audioMode', m.value),
                            style: preferences.audioMode === m.value ? { borderColor: 'var(--text-accent)', background: 'var(--bg-glass-strong)' } : {}
                        },
                            h('div', { className: 'session-info' },
                                h('h4', null, m.label),
                                h('p', null, m.desc)
                            ),
                            preferences.audioMode === m.value && h('div', { className: 'session-meta' }, h('span', { style: { color: 'var(--success)' } }, '✓'))
                        )
                    )
                )
            ),
            // Google Search Toggle
            h('section', { className: 'settings-section' },
                h('h2', { className: 'section-title' }, h('span', { className: 'section-icon' }, '🔍'), 'Google Search'),
                h('div', {
                    className: 'session-card',
                    onClick: () => updatePref('googleSearchEnabled', !preferences.googleSearchEnabled),
                    style: { cursor: 'pointer' }
                },
                    h('div', { className: 'session-info' },
                        h('h4', null, 'Enable Google Search'),
                        h('p', null, 'Allow AI to search for current information')
                    ),
                    h('div', { className: 'session-meta' },
                        h('span', { style: { fontSize: '20px' } }, preferences.googleSearchEnabled ? '✅' : '⬜')
                    )
                )
            )
        )
    );
}

// ==================== HelpView Component ====================
function HelpView() {
    const isMac = typeof process !== 'undefined' && process.platform === 'darwin';
    const mod = isMac ? 'Cmd' : 'Ctrl';

    const shortcuts = [
        { action: 'Start Session / Analyze Screen', keys: [mod, 'Enter'] },
        { action: 'Toggle Window Visibility', keys: [mod, '\\'] },
        { action: 'Toggle Click-Through Mode', keys: [mod, 'M'] },
        { action: 'Previous Response', keys: [mod, '['] },
        { action: 'Next Response', keys: [mod, ']'] },
        { action: 'Scroll Up', keys: [mod, 'Shift', '↑'] },
        { action: 'Scroll Down', keys: [mod, 'Shift', '↓'] },
        { action: 'Emergency Erase', keys: [mod, 'Shift', 'E'] },
        { action: 'Move Window', keys: [isMac ? 'Alt' : 'Ctrl', '↑/↓/←/→'] },
    ];

    const handleOpenDocs = useCallback(() => {
        if (window.require) window.require('electron').ipcRenderer.invoke('open-external', 'https://github.com/sohzm/cheating-daddy');
    }, []);

    return h('div', { className: 'help-view' },
        h('div', { className: 'help-content' },
            h('section', { className: 'help-section' },
                h('h2', { className: 'section-title' }, h('span', { className: 'section-icon' }, '⌨️'), 'Keyboard Shortcuts'),
                h('div', { className: 'keyboard-shortcuts' },
                    shortcuts.map((s, i) =>
                        h('div', { key: i, className: 'shortcut-row' },
                            h('span', { className: 'shortcut-label' }, s.action),
                            h('div', { className: 'shortcut-keys' },
                                s.keys.map((k, j) => h('span', { key: j, className: 'key' }, k))
                            )
                        )
                    )
                )
            ),
            h('section', { className: 'help-section' },
                h('h2', { className: 'section-title' }, h('span', { className: 'section-icon' }, '💡'), 'Tips'),
                h('div', { className: 'section-desc' },
                    h('p', null, '• Use Click-Through mode to interact with apps behind the window'),
                    h('p', null, '• The AI listens to audio and provides real-time suggestions'),
                    h('p', null, '• Press Analyze Screen for visual context on any screen'),
                    h('p', null, '• Emergency Erase instantly closes and clears all data')
                )
            ),
            h('section', { className: 'help-section' },
                h('h2', { className: 'section-title' }, h('span', { className: 'section-icon' }, '📚'), 'Resources'),
                h('button', { className: 'start-button', onClick: handleOpenDocs, style: { marginTop: '12px' } },
                    h('span', null, 'View Documentation on GitHub')
                )
            )
        )
    );
}

// ==================== HistoryView Component ====================
function HistoryView() {
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadSessions() {
            if (window.cheatingDaddy?.storage) {
                const data = await window.cheatingDaddy.storage.getAllSessions();
                setSessions(data || []);
            }
            setLoading(false);
        }
        loadSessions();
    }, []);

    const formatDate = (timestamp) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        return date.toLocaleDateString();
    };

    const handleDeleteSession = useCallback(async (sessionId, e) => {
        e.stopPropagation();
        if (window.cheatingDaddy?.storage) {
            await window.cheatingDaddy.storage.deleteSession(sessionId);
            setSessions(prev => prev.filter(s => s.sessionId !== sessionId));
        }
    }, []);

    const handleClearAll = useCallback(async () => {
        if (window.cheatingDaddy?.storage) {
            await window.cheatingDaddy.storage.deleteAllSessions();
            setSessions([]);
        }
    }, []);

    if (loading) {
        return h('div', { className: 'history-view' },
            h('div', { className: 'history-content' },
                h('div', { className: 'empty-state' },
                    h('div', { className: 'loading-spinner' })
                )
            )
        );
    }

    return h('div', { className: 'history-view' },
        h('div', { className: 'history-content' },
            sessions.length === 0
                ? h('div', { className: 'empty-state' },
                    h('span', { className: 'empty-icon' }, '📜'),
                    h('h3', null, 'No Sessions Yet'),
                    h('p', null, 'Your conversation history will appear here after your first session')
                )
                : h('div', null,
                    h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' } },
                        h('h3', { style: { margin: 0, color: 'var(--text-primary)' } }, `${sessions.length} Session${sessions.length === 1 ? '' : 's'}`),
                        h('button', {
                            onClick: handleClearAll,
                            style: {
                                background: 'rgba(248, 113, 113, 0.15)',
                                border: '1px solid rgba(248, 113, 113, 0.3)',
                                color: 'var(--error)',
                                padding: '8px 16px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontWeight: '600'
                            }
                        }, '🗑️ Clear All')
                    ),
                    h('div', { className: 'session-list' },
                        sessions.map(session =>
                            h('div', { key: session.sessionId, className: 'session-card' },
                                h('div', { className: 'session-info' },
                                    h('h4', null, `${session.profile ? session.profile.charAt(0).toUpperCase() + session.profile.slice(1) : 'Interview'} Session`),
                                    h('p', null, formatDate(session.createdAt))
                                ),
                                h('div', { className: 'session-meta' },
                                    h('div', { className: 'count' }, `${session.messageCount || 0} messages`),
                                    h('button', {
                                        onClick: (e) => handleDeleteSession(session.sessionId, e),
                                        style: { background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', marginTop: '4px' },
                                        title: 'Delete session'
                                    }, '🗑️')
                                )
                            )
                        )
                    )
                )
        )
    );
}

// ==================== App Component ====================
function App() {
    const { state } = useApp();
    const { currentView, isStorageLoaded } = state;

    const renderView = () => {
        switch (currentView) {
            case 'main': return h(MainView, null);
            case 'assistant': return h(AssistantView, null);
            case 'customize': return h(CustomizeView, null);
            case 'help': return h(HelpView, null);
            case 'history': return h(HistoryView, null);
            default: return h(MainView, null);
        }
    };

    if (!isStorageLoaded) {
        return h('div', { className: 'app-loading' }, h('div', { className: 'loading-spinner' }));
    }

    return h('div', { className: 'app-container' },
        h(Header, null),
        h('main', { className: `main-content view-${currentView}` },
            h('div', { className: 'view-container animate-fade-in', key: currentView }, renderView())
        )
    );
}

// ==================== Global Functions for Shortcuts ====================
window.cheatingDaddy = window.cheatingDaddy || {};
window.cheatingDaddy.getCurrentView = () => {
    // This will be overridden by React's state
    return 'main';
};
window.cheatingDaddy.getLayoutMode = () => 'normal';
window.cheatingDaddy.handleShortcut = (shortcutKey) => {
    if (shortcutKey === 'ctrl+enter' || shortcutKey === 'cmd+enter') {
        if (window.cheatingDaddy.element && typeof window.cheatingDaddy.element().handleStart === 'function') {
            window.cheatingDaddy.element().handleStart();
        } else if (window.captureManualScreenshot) {
            window.captureManualScreenshot();
        }
    }
};

// ==================== Render ====================
console.log('🚀 GhostMate Loading...');
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(h(AppProvider, null, h(App, null)));
console.log('✅ GhostMate Rendered!');
