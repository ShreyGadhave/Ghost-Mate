import React, { useCallback } from 'react';
import { useElectron } from '../hooks/useElectron';
import './HelpView.css';

// Keyboard shortcuts data
const SHORTCUTS = [
    {
        category: 'Session',
        items: [
            { keys: ['Ctrl/Cmd', 'Enter'], desc: 'Start session / Analyze screen' },
            { keys: ['Ctrl/Cmd', '\\'], desc: 'Hide/Show window' },
            { keys: ['Ctrl/Cmd', 'M'], desc: 'Toggle click-through mode' },
        ]
    },
    {
        category: 'Navigation',
        items: [
            { keys: ['←', '→'], desc: 'Previous/Next response' },
            { keys: ['↑', '↓'], desc: 'Scroll response up/down' },
            { keys: ['Ctrl/Cmd', 'Arrow'], desc: 'Move window position' },
        ]
    },
    {
        category: 'Window',
        items: [
            { keys: ['Ctrl/Cmd', '1-6'], desc: 'Resize window (presets)' },
            { keys: ['Esc'], desc: 'Close/Go back' },
        ]
    },
];

// Help links
const LINKS = [
    { id: 'api', label: 'Get API Key', url: 'https://aistudio.google.com/apikey', icon: '🔑' },
    { id: 'github', label: 'GitHub Repository', url: 'https://github.com/sohzm/cheating-daddy', icon: '💻' },
    { id: 'website', label: 'Official Website', url: 'https://cheatingdaddy.com', icon: '🌐' },
];

function HelpView() {
    const { invoke } = useElectron();

    const openLink = useCallback(async (url) => {
        await invoke('open-external', url);
    }, [invoke]);

    return (
        <div className="help-view">
            <div className="help-content">
                {/* Keyboard Shortcuts */}
                <section className="help-section">
                    <h2 className="section-title">
                        <span className="section-icon">⌨️</span>
                        Keyboard Shortcuts
                    </h2>

                    <div className="shortcuts-container">
                        {SHORTCUTS.map((group) => (
                            <div key={group.category} className="shortcut-group">
                                <h3 className="group-title">{group.category}</h3>
                                <div className="shortcut-list">
                                    {group.items.map((shortcut, idx) => (
                                        <div key={idx} className="shortcut-item">
                                            <div className="shortcut-keys">
                                                {shortcut.keys.map((key, keyIdx) => (
                                                    <React.Fragment key={keyIdx}>
                                                        <kbd className="key">{key}</kbd>
                                                        {keyIdx < shortcut.keys.length - 1 && (
                                                            <span className="key-separator">+</span>
                                                        )}
                                                    </React.Fragment>
                                                ))}
                                            </div>
                                            <span className="shortcut-desc">{shortcut.desc}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* How it Works */}
                <section className="help-section">
                    <h2 className="section-title">
                        <span className="section-icon">💡</span>
                        How it Works
                    </h2>

                    <div className="steps-container">
                        <div className="step">
                            <div className="step-number">1</div>
                            <div className="step-content">
                                <h4>Enter API Key</h4>
                                <p>Get a free Gemini API key from Google AI Studio</p>
                            </div>
                        </div>
                        <div className="step">
                            <div className="step-number">2</div>
                            <div className="step-content">
                                <h4>Start Session</h4>
                                <p>Choose your profile and click Start</p>
                            </div>
                        </div>
                        <div className="step">
                            <div className="step-number">3</div>
                            <div className="step-content">
                                <h4>Get AI Help</h4>
                                <p>The AI listens and provides real-time assistance</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Quick Links */}
                <section className="help-section">
                    <h2 className="section-title">
                        <span className="section-icon">🔗</span>
                        Quick Links
                    </h2>

                    <div className="links-container">
                        {LINKS.map((link) => (
                            <button
                                key={link.id}
                                className="link-card"
                                onClick={() => openLink(link.url)}
                            >
                                <span className="link-icon">{link.icon}</span>
                                <span className="link-label">{link.label}</span>
                                <span className="link-arrow">→</span>
                            </button>
                        ))}
                    </div>
                </section>

                {/* Tips */}
                <section className="help-section tips-section">
                    <h2 className="section-title">
                        <span className="section-icon">✨</span>
                        Pro Tips
                    </h2>

                    <ul className="tips-list">
                        <li>Position the window where it won't block important content</li>
                        <li>Use click-through mode to interact with apps behind the overlay</li>
                        <li>The AI responds to what it hears - speak clearly!</li>
                        <li>Press Ctrl+Enter to manually trigger screen analysis</li>
                    </ul>
                </section>
            </div>
        </div>
    );
}

export default HelpView;
