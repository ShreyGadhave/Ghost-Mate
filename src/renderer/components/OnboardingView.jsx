import React, { useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { useStorage, useElectron } from '../hooks/useElectron';
import './OnboardingView.css';

// Onboarding steps
const STEPS = [
    {
        id: 'welcome',
        icon: '✨',
        title: 'Welcome to Cheating Daddy',
        subtitle: 'Your AI-powered assistant for interviews and more',
        content: 'Get real-time help during video calls, interviews, presentations, and meetings.',
    },
    {
        id: 'permissions',
        icon: '🔐',
        title: 'Permissions Required',
        subtitle: 'We need a few permissions to help you',
        content: 'Screen recording and audio access are required for the AI to understand your context.',
    },
    {
        id: 'api-key',
        icon: '🔑',
        title: 'Get Your API Key',
        subtitle: 'Free from Google AI Studio',
        content: 'You\'ll need a Gemini API key to use the AI features. It\'s free to create!',
    },
    {
        id: 'ready',
        icon: '🚀',
        title: 'You\'re All Set!',
        subtitle: 'Start your first session',
        content: 'Position the window, enter your API key, and click Start to begin.',
    },
];

function OnboardingView() {
    const { navigateTo } = useApp();
    const { updateConfig } = useStorage();
    const { invoke } = useElectron();

    const [currentStep, setCurrentStep] = useState(0);

    const isLastStep = currentStep === STEPS.length - 1;
    const step = STEPS[currentStep];

    // Handle next step
    const handleNext = useCallback(async () => {
        if (isLastStep) {
            // Complete onboarding
            await updateConfig('onboarded', true);
            navigateTo('main');
        } else {
            setCurrentStep(prev => prev + 1);
        }
    }, [isLastStep, updateConfig, navigateTo]);

    // Handle back
    const handleBack = useCallback(() => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    }, [currentStep]);

    // Handle skip
    const handleSkip = useCallback(async () => {
        await updateConfig('onboarded', true);
        navigateTo('main');
    }, [updateConfig, navigateTo]);

    // Open API key page
    const openApiKeyPage = useCallback(async () => {
        await invoke('open-external', 'https://aistudio.google.com/apikey');
    }, [invoke]);

    return (
        <div className="onboarding-view">
            <div className="onboarding-container">
                {/* Progress */}
                <div className="progress-bar">
                    {STEPS.map((_, idx) => (
                        <div
                            key={idx}
                            className={`progress-dot ${idx <= currentStep ? 'active' : ''} ${idx === currentStep ? 'current' : ''}`}
                        />
                    ))}
                </div>

                {/* Content */}
                <div className="step-content animate-fade-in" key={step.id}>
                    <div className="step-icon">{step.icon}</div>
                    <h1 className="step-title">{step.title}</h1>
                    <p className="step-subtitle">{step.subtitle}</p>
                    <p className="step-description">{step.content}</p>

                    {/* API Key Step - Extra Button */}
                    {step.id === 'api-key' && (
                        <button className="api-key-btn" onClick={openApiKeyPage}>
                            <span>🔗</span>
                            Open Google AI Studio
                        </button>
                    )}
                </div>

                {/* Navigation */}
                <div className="step-navigation">
                    <button
                        className="nav-btn secondary"
                        onClick={handleSkip}
                    >
                        Skip
                    </button>

                    <div className="nav-right">
                        {currentStep > 0 && (
                            <button
                                className="nav-btn secondary"
                                onClick={handleBack}
                            >
                                Back
                            </button>
                        )}
                        <button
                            className="nav-btn primary"
                            onClick={handleNext}
                        >
                            {isLastStep ? 'Get Started' : 'Next'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default OnboardingView;
