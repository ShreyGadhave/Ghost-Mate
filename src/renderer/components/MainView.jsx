import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { useStorage, useElectron } from '../hooks/useElectron';
import './MainView.css';

function MainView() {
    const { startSession, navigateTo } = useApp();
    const { getApiKey, setApiKey } = useStorage();
    const { invoke, platform } = useElectron();

    const [apiKey, setApiKeyState] = useState('');
    const [isInitializing, setIsInitializing] = useState(false);
    const [showError, setShowError] = useState(false);

    // Load API key on mount
    useEffect(() => {
        async function loadApiKey() {
            const key = await getApiKey();
            if (key) setApiKeyState(key);
        }
        loadApiKey();
    }, [getApiKey]);

    // Handle input change
    const handleInputChange = useCallback(async (e) => {
        const value = e.target.value;
        setApiKeyState(value);
        await setApiKey(value);
        if (showError) setShowError(false);
    }, [setApiKey, showError]);

    // Handle start session
    const handleStart = useCallback(async () => {
        if (isInitializing) return;

        if (!apiKey || apiKey.trim() === '') {
            setShowError(true);
            setTimeout(() => setShowError(false), 1000);
            return;
        }

        setIsInitializing(true);

        try {
            // Initialize Gemini via renderer.js global
            if (window.cheatingDaddy) {
                const prefs = await window.cheatingDaddy.storage.getPreferences();
                await window.cheatingDaddy.initializeGemini(
                    prefs.selectedProfile || 'interview',
                    prefs.selectedLanguage || 'en-US'
                );
                window.cheatingDaddy.startCapture(
                    prefs.selectedScreenshotInterval || '5',
                    prefs.selectedImageQuality || 'medium'
                );
            }

            startSession();
        } catch (error) {
            console.error('Failed to start session:', error);
            setIsInitializing(false);
        }
    }, [apiKey, isInitializing, startSession]);

    // Keyboard shortcut (Ctrl/Cmd + Enter)
    useEffect(() => {
        const handleKeydown = (e) => {
            const isStartShortcut = platform.isMacOS
                ? e.metaKey && e.key === 'Enter'
                : e.ctrlKey && e.key === 'Enter';

            if (isStartShortcut) {
                e.preventDefault();
                handleStart();
            }
        };

        document.addEventListener('keydown', handleKeydown);
        return () => document.removeEventListener('keydown', handleKeydown);
    }, [handleStart, platform.isMacOS]);

    // Handle API key help
    const handleApiKeyHelp = useCallback(async () => {
        await invoke('open-external', 'https://aistudio.google.com/apikey');
    }, [invoke]);

    const shortcutKey = platform.isMacOS ? 'Cmd' : 'Ctrl';

    return (
        <div className="main-view">
            <div className="main-view-content">
                {/* Hero Section */}
                <div className="hero-section">
                    <div className="hero-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                        </svg>
                    </div>
                    <h1 className="hero-title">
                        Welcome to <span className="text-gradient">Cheating Daddy</span>
                    </h1>
                    <p className="hero-subtitle">
                        Your AI-powered assistant for interviews, presentations, and meetings
                    </p>
                </div>

                {/* API Key Input */}
                <div className="input-section">
                    <div className={`api-key-input-wrapper ${showError ? 'error' : ''}`}>
                        <input
                            type="password"
                            placeholder="Enter your Gemini API Key"
                            value={apiKey}
                            onChange={handleInputChange}
                            className="api-key-input"
                            autoComplete="off"
                        />
                        <div className="input-glow"></div>
                    </div>

                    <button
                        className={`start-button ${isInitializing ? 'initializing' : ''}`}
                        onClick={handleStart}
                        disabled={isInitializing}
                    >
                        <span className="start-button-text">Start Session</span>
                        <span className="start-button-shortcut">
                            {shortcutKey}+Enter
                        </span>
                    </button>
                </div>

                {/* Help Link */}
                <p className="help-text">
                    Don't have an API key?{' '}
                    <button className="help-link" onClick={handleApiKeyHelp}>
                        Get one from Google AI Studio →
                    </button>
                </p>

                {/* Features */}
                <div className="features-section">
                    <div className="feature-card">
                        <div className="feature-icon">🎤</div>
                        <div className="feature-text">
                            <h3>Audio Capture</h3>
                            <p>Listens to your conversations</p>
                        </div>
                    </div>
                    <div className="feature-card">
                        <div className="feature-icon">🖥️</div>
                        <div className="feature-text">
                            <h3>Screen Analysis</h3>
                            <p>Understands what you see</p>
                        </div>
                    </div>
                    <div className="feature-card">
                        <div className="feature-icon">⚡</div>
                        <div className="feature-text">
                            <h3>Real-time AI</h3>
                            <p>Instant helpful responses</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default MainView;
