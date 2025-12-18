import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { useStorage, useElectron } from '../hooks/useElectron';
import './CustomizeView.css';

// Profile options
const PROFILES = [
    { id: 'interview', name: 'Job Interview', icon: '💼', desc: 'Technical and behavioral interview help' },
    { id: 'sales', name: 'Sales Call', icon: '📞', desc: 'Sales techniques and objection handling' },
    { id: 'meeting', name: 'Business Meeting', icon: '🤝', desc: 'Professional meeting assistance' },
    { id: 'presentation', name: 'Presentation', icon: '📊', desc: 'Public speaking and presenting' },
    { id: 'negotiation', name: 'Negotiation', icon: '⚖️', desc: 'Negotiation strategies' },
    { id: 'exam', name: 'Exam Assistant', icon: '📝', desc: 'Test and exam help' },
];

// Language options
const LANGUAGES = [
    { id: 'en-US', name: 'English (US)' },
    { id: 'en-GB', name: 'English (UK)' },
    { id: 'es', name: 'Spanish' },
    { id: 'fr', name: 'French' },
    { id: 'de', name: 'German' },
    { id: 'it', name: 'Italian' },
    { id: 'pt', name: 'Portuguese' },
    { id: 'ja', name: 'Japanese' },
    { id: 'ko', name: 'Korean' },
    { id: 'zh', name: 'Chinese' },
];

// Screenshot interval options
const INTERVALS = [
    { id: 'manual', name: 'Manual Only' },
    { id: '3', name: 'Every 3 seconds' },
    { id: '5', name: 'Every 5 seconds' },
    { id: '10', name: 'Every 10 seconds' },
    { id: '15', name: 'Every 15 seconds' },
];

// Image quality options
const QUALITIES = [
    { id: 'low', name: 'Low', desc: 'Faster, less detail' },
    { id: 'medium', name: 'Medium', desc: 'Balanced' },
    { id: 'high', name: 'High', desc: 'Best quality' },
];

function CustomizeView() {
    const { state, setPreference } = useApp();
    const { getPreferences, updatePreference } = useStorage();
    const { invoke } = useElectron();

    const [customPrompt, setCustomPrompt] = useState('');
    const [audioMode, setAudioMode] = useState('speaker_only');

    const {
        selectedProfile,
        selectedLanguage,
        selectedScreenshotInterval,
        selectedImageQuality,
        layoutMode
    } = state;

    // Load additional preferences
    useEffect(() => {
        async function loadPrefs() {
            const prefs = await getPreferences();
            setCustomPrompt(prefs.customPrompt || '');
            setAudioMode(prefs.audioMode || 'speaker_only');
        }
        loadPrefs();
    }, [getPreferences]);

    // Handlers
    const handleProfileChange = useCallback((profileId) => {
        setPreference('selectedProfile', profileId);
    }, [setPreference]);

    const handleLanguageChange = useCallback((e) => {
        setPreference('selectedLanguage', e.target.value);
    }, [setPreference]);

    const handleIntervalChange = useCallback((e) => {
        setPreference('selectedScreenshotInterval', e.target.value);
    }, [setPreference]);

    const handleQualityChange = useCallback((qualityId) => {
        setPreference('selectedImageQuality', qualityId);
    }, [setPreference]);

    const handleLayoutChange = useCallback(async (layout) => {
        setPreference('layoutMode', layout);
        await invoke('update-sizes');

        if (layout === 'compact') {
            document.documentElement.classList.add('compact-layout');
        } else {
            document.documentElement.classList.remove('compact-layout');
        }
    }, [setPreference, invoke]);

    const handleCustomPromptChange = useCallback(async (e) => {
        const value = e.target.value;
        setCustomPrompt(value);
        await updatePreference('customPrompt', value);
    }, [updatePreference]);

    const handleAudioModeChange = useCallback(async (mode) => {
        setAudioMode(mode);
        await updatePreference('audioMode', mode);
    }, [updatePreference]);

    return (
        <div className="customize-view">
            <div className="customize-content">
                {/* Profile Selection */}
                <section className="settings-section">
                    <h2 className="section-title">
                        <span className="section-icon">🎯</span>
                        Profile
                    </h2>
                    <p className="section-desc">Choose the type of assistance you need</p>

                    <div className="profile-grid">
                        {PROFILES.map((profile) => (
                            <button
                                key={profile.id}
                                className={`profile-card ${selectedProfile === profile.id ? 'active' : ''}`}
                                onClick={() => handleProfileChange(profile.id)}
                            >
                                <span className="profile-icon">{profile.icon}</span>
                                <span className="profile-name">{profile.name}</span>
                                <span className="profile-desc">{profile.desc}</span>
                            </button>
                        ))}
                    </div>
                </section>

                {/* Language Selection */}
                <section className="settings-section">
                    <h2 className="section-title">
                        <span className="section-icon">🌐</span>
                        Language
                    </h2>
                    <select
                        className="select-input"
                        value={selectedLanguage}
                        onChange={handleLanguageChange}
                    >
                        {LANGUAGES.map((lang) => (
                            <option key={lang.id} value={lang.id}>
                                {lang.name}
                            </option>
                        ))}
                    </select>
                </section>

                {/* Screenshot Settings */}
                <section className="settings-section">
                    <h2 className="section-title">
                        <span className="section-icon">📸</span>
                        Screenshot
                    </h2>

                    <div className="setting-row">
                        <label className="setting-label">Capture Interval</label>
                        <select
                            className="select-input"
                            value={selectedScreenshotInterval}
                            onChange={handleIntervalChange}
                        >
                            {INTERVALS.map((interval) => (
                                <option key={interval.id} value={interval.id}>
                                    {interval.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="setting-row">
                        <label className="setting-label">Image Quality</label>
                        <div className="quality-options">
                            {QUALITIES.map((quality) => (
                                <button
                                    key={quality.id}
                                    className={`quality-btn ${selectedImageQuality === quality.id ? 'active' : ''}`}
                                    onClick={() => handleQualityChange(quality.id)}
                                >
                                    {quality.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Audio Settings */}
                <section className="settings-section">
                    <h2 className="section-title">
                        <span className="section-icon">🎤</span>
                        Audio Capture
                    </h2>
                    <div className="audio-options">
                        <button
                            className={`audio-btn ${audioMode === 'speaker_only' ? 'active' : ''}`}
                            onClick={() => handleAudioModeChange('speaker_only')}
                        >
                            Speaker Only
                        </button>
                        <button
                            className={`audio-btn ${audioMode === 'mic_only' ? 'active' : ''}`}
                            onClick={() => handleAudioModeChange('mic_only')}
                        >
                            Mic Only
                        </button>
                        <button
                            className={`audio-btn ${audioMode === 'both' ? 'active' : ''}`}
                            onClick={() => handleAudioModeChange('both')}
                        >
                            Both
                        </button>
                    </div>
                </section>

                {/* Layout Settings */}
                <section className="settings-section">
                    <h2 className="section-title">
                        <span className="section-icon">📐</span>
                        Layout
                    </h2>
                    <div className="layout-options">
                        <button
                            className={`layout-btn ${layoutMode === 'normal' ? 'active' : ''}`}
                            onClick={() => handleLayoutChange('normal')}
                        >
                            Normal
                        </button>
                        <button
                            className={`layout-btn ${layoutMode === 'compact' ? 'active' : ''}`}
                            onClick={() => handleLayoutChange('compact')}
                        >
                            Compact
                        </button>
                    </div>
                </section>

                {/* Custom Prompt */}
                <section className="settings-section">
                    <h2 className="section-title">
                        <span className="section-icon">✏️</span>
                        Custom Instructions
                    </h2>
                    <p className="section-desc">Add custom instructions for the AI</p>
                    <textarea
                        className="custom-prompt-input"
                        placeholder="e.g., Focus on Python code examples, keep responses concise..."
                        value={customPrompt}
                        onChange={handleCustomPromptChange}
                        rows={3}
                    />
                </section>
            </div>
        </div>
    );
}

export default CustomizeView;
