import React, { useEffect } from 'react';
import { useApp } from './context/AppContext';
import Header from './components/Header';
import MainView from './components/MainView';
import AssistantView from './components/AssistantView';
import CustomizeView from './components/CustomizeView';
import HelpView from './components/HelpView';
import HistoryView from './components/HistoryView';
import OnboardingView from './components/OnboardingView';
import './App.css';

function App() {
    const { state } = useApp();
    const { currentView, isStorageLoaded, backgroundColor, backgroundTransparency } = state;

    // Apply background appearance
    useEffect(() => {
        if (!isStorageLoaded) return;

        const root = document.documentElement;
        const hexToRgb = (hex) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            } : { r: 18, g: 18, b: 24 };
        };

        const baseRgb = hexToRgb(backgroundColor);
        const alpha = backgroundTransparency;

        root.style.setProperty('--bg-primary', `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${alpha})`);
        root.style.setProperty('--bg-secondary', `rgba(${baseRgb.r + 10}, ${baseRgb.g + 10}, ${baseRgb.b + 12}, ${alpha})`);
        root.style.setProperty('--bg-tertiary', `rgba(${baseRgb.r + 20}, ${baseRgb.g + 20}, ${baseRgb.b + 24}, ${alpha})`);
    }, [isStorageLoaded, backgroundColor, backgroundTransparency]);

    // Render current view
    const renderView = () => {
        switch (currentView) {
            case 'onboarding':
                return <OnboardingView />;
            case 'main':
                return <MainView />;
            case 'assistant':
                return <AssistantView />;
            case 'customize':
                return <CustomizeView />;
            case 'help':
                return <HelpView />;
            case 'history':
                return <HistoryView />;
            default:
                return <MainView />;
        }
    };

    // Loading state
    if (!isStorageLoaded) {
        return (
            <div className="app-loading">
                <div className="loading-spinner"></div>
            </div>
        );
    }

    return (
        <div className="app-container">
            <Header />
            <main className={`main-content view-${currentView}`}>
                <div className="view-container animate-fade-in" key={currentView}>
                    {renderView()}
                </div>
            </main>
        </div>
    );
}

export default App;
