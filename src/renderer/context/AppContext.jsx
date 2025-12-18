import React, { createContext, useContext, useReducer, useCallback, useEffect } from 'react';

// Initial state
const initialState = {
    // Navigation
    currentView: 'main', // 'main' | 'assistant' | 'customize' | 'help' | 'history' | 'onboarding'

    // Session
    isRecording: false,
    sessionActive: false,
    startTime: null,
    statusText: '',

    // Preferences
    selectedProfile: 'interview',
    selectedLanguage: 'en-US',
    selectedScreenshotInterval: '5',
    selectedImageQuality: 'medium',
    layoutMode: 'normal',

    // AI Responses
    responses: [],
    currentResponseIndex: -1,

    // UI State
    isClickThrough: false,
    isOnboarded: false,
    isStorageLoaded: false,

    // Theme
    backgroundColor: '#1e1e1e',
    backgroundTransparency: 0.8,
};

// Action types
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

// Reducer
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
                return {
                    ...state,
                    responses: [action.payload],
                    currentResponseIndex: 0,
                };
            }
            return {
                ...state,
                responses: [...state.responses.slice(0, -1), action.payload],
            };

        case ActionTypes.SET_RESPONSE_INDEX:
            return { ...state, currentResponseIndex: action.payload };

        case ActionTypes.CLEAR_RESPONSES:
            return { ...state, responses: [], currentResponseIndex: -1 };

        case ActionTypes.SET_CLICK_THROUGH:
            return { ...state, isClickThrough: action.payload };

        case ActionTypes.LOAD_FROM_STORAGE:
            return {
                ...state,
                ...action.payload,
                isStorageLoaded: true,
            };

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

// Context
const AppContext = createContext(null);

// Provider
export function AppProvider({ children }) {
    const [state, dispatch] = useReducer(appReducer, initialState);

    // Navigation actions
    const navigateTo = useCallback((view) => {
        dispatch({ type: ActionTypes.SET_VIEW, payload: view });

        // Notify main process
        if (window.require) {
            const { ipcRenderer } = window.require('electron');
            ipcRenderer.send('view-changed', view);
        }
    }, []);

    const goBack = useCallback(() => {
        const backMap = {
            customize: 'main',
            help: 'main',
            history: 'main',
            assistant: 'main',
        };
        navigateTo(backMap[state.currentView] || 'main');
    }, [state.currentView, navigateTo]);

    // Session actions
    const startSession = useCallback(() => {
        dispatch({ type: ActionTypes.SET_SESSION_ACTIVE, payload: true });
        dispatch({ type: ActionTypes.SET_START_TIME, payload: Date.now() });
        dispatch({ type: ActionTypes.CLEAR_RESPONSES });
        navigateTo('assistant');
    }, [navigateTo]);

    const endSession = useCallback(async () => {
        dispatch({ type: ActionTypes.SET_SESSION_ACTIVE, payload: false });
        dispatch({ type: ActionTypes.SET_START_TIME, payload: null });

        if (window.cheatingDaddy) {
            window.cheatingDaddy.stopCapture();
        }

        if (window.require) {
            const { ipcRenderer } = window.require('electron');
            await ipcRenderer.invoke('close-session');
        }

        navigateTo('main');
    }, [navigateTo]);

    const setStatus = useCallback((text) => {
        dispatch({ type: ActionTypes.SET_STATUS, payload: text });
    }, []);

    // Preference actions
    const setPreference = useCallback(async (key, value) => {
        dispatch({ type: ActionTypes.SET_PREFERENCE, key, value });

        if (window.cheatingDaddy?.storage) {
            await window.cheatingDaddy.storage.updatePreference(key, value);
        }
    }, []);

    // Response actions
    const addResponse = useCallback((response) => {
        dispatch({ type: ActionTypes.ADD_RESPONSE, payload: response });
    }, []);

    const updateResponse = useCallback((response) => {
        dispatch({ type: ActionTypes.UPDATE_RESPONSE, payload: response });
    }, []);

    const setResponseIndex = useCallback((index) => {
        dispatch({ type: ActionTypes.SET_RESPONSE_INDEX, payload: index });
    }, []);

    // Theme actions
    const setTheme = useCallback((backgroundColor, backgroundTransparency) => {
        dispatch({
            type: ActionTypes.SET_THEME,
            backgroundColor,
            backgroundTransparency,
        });
    }, []);

    // Load from storage on mount
    useEffect(() => {
        async function loadFromStorage() {
            if (!window.cheatingDaddy?.storage) {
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

    const value = {
        state,
        dispatch,
        // Navigation
        navigateTo,
        goBack,
        // Session
        startSession,
        endSession,
        setStatus,
        // Preferences
        setPreference,
        // Responses
        addResponse,
        updateResponse,
        setResponseIndex,
        // Theme
        setTheme,
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
}

// Hook
export function useApp() {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
}

export default AppContext;
