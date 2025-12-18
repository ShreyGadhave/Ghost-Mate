import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useStorage, useElectron } from '../hooks/useElectron';
import './AssistantView.css';

// Icons
const Icons = {
    ChevronLeft: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 6L9 12L15 18" />
        </svg>
    ),
    ChevronRight: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6L15 12L9 18" />
        </svg>
    ),
    Sparkles: () => (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path d="M15.98 1.804a1 1 0 0 0-1.96 0l-.24 1.192a1 1 0 0 1-.784.785l-1.192.238a1 1 0 0 0 0 1.962l1.192.238a1 1 0 0 1 .785.785l.238 1.192a1 1 0 0 0 1.962 0l.238-1.192a1 1 0 0 1 .785-.785l1.192-.238a1 1 0 0 0 0-1.962l-1.192-.238a1 1 0 0 1-.785-.785l-.238-1.192ZM6.949 5.684a1 1 0 0 0-1.898 0l-.683 2.051a1 1 0 0 1-.633.633l-2.051.683a1 1 0 0 0 0 1.898l2.051.684a1 1 0 0 1 .633.632l.683 2.051a1 1 0 0 0 1.898 0l.683-2.051a1 1 0 0 1 .633-.633l2.051-.683a1 1 0 0 0 0-1.898l-2.051-.683a1 1 0 0 1-.633-.633L6.95 5.684ZM13.949 13.684a1 1 0 0 0-1.898 0l-.184.551a1 1 0 0 1-.632.633l-.551.183a1 1 0 0 0 0 1.898l.551.183a1 1 0 0 1 .633.633l.183.551a1 1 0 0 0 1.898 0l.184-.551a1 1 0 0 1 .632-.633l.551-.183a1 1 0 0 0 0-1.898l-.551-.184a1 1 0 0 1-.633-.632l-.183-.551Z" />
        </svg>
    ),
};

// Profile display names
const PROFILE_NAMES = {
    interview: 'Job Interview',
    sales: 'Sales Call',
    meeting: 'Business Meeting',
    presentation: 'Presentation',
    negotiation: 'Negotiation',
    exam: 'Exam Assistant',
};

function AssistantView() {
    const { state, setResponseIndex } = useApp();
    const { getTodayLimits } = useStorage();
    const { on } = useElectron();

    const { responses, currentResponseIndex, selectedProfile } = state;
    const responseContainerRef = useRef(null);
    const textInputRef = useRef(null);

    const [textInput, setTextInput] = useState('');
    const [flashCount, setFlashCount] = useState(0);
    const [flashLiteCount, setFlashLiteCount] = useState(0);

    // Load limits on mount
    useEffect(() => {
        async function loadLimits() {
            const limits = await getTodayLimits();
            setFlashCount(limits.flash?.count || 0);
            setFlashLiteCount(limits.flashLite?.count || 0);
        }
        loadLimits();
    }, [getTodayLimits]);

    // Get current response
    const currentResponse = responses.length > 0 && currentResponseIndex >= 0
        ? responses[currentResponseIndex]
        : `Hey, I'm listening to your ${PROFILE_NAMES[selectedProfile] || 'session'}...`;

    // Render markdown
    const renderMarkdown = useCallback((content) => {
        if (typeof window !== 'undefined' && window.marked) {
            try {
                window.marked.setOptions({
                    breaks: true,
                    gfm: true,
                    sanitize: false,
                });
                return window.marked.parse(content);
            } catch (error) {
                console.warn('Error parsing markdown:', error);
                return content;
            }
        }
        return content;
    }, []);

    // Update response content when it changes
    useEffect(() => {
        if (responseContainerRef.current) {
            responseContainerRef.current.innerHTML = renderMarkdown(currentResponse);
        }
    }, [currentResponse, renderMarkdown]);

    // Navigation handlers
    const navigatePrev = useCallback(() => {
        if (currentResponseIndex > 0) {
            setResponseIndex(currentResponseIndex - 1);
        }
    }, [currentResponseIndex, setResponseIndex]);

    const navigateNext = useCallback(() => {
        if (currentResponseIndex < responses.length - 1) {
            setResponseIndex(currentResponseIndex + 1);
        }
    }, [currentResponseIndex, responses.length, setResponseIndex]);

    // Keyboard navigation from main process
    useEffect(() => {
        const cleanupPrev = on('navigate-previous-response', navigatePrev);
        const cleanupNext = on('navigate-next-response', navigateNext);

        const cleanupScrollUp = on('scroll-response-up', () => {
            if (responseContainerRef.current) {
                responseContainerRef.current.scrollTop -= responseContainerRef.current.clientHeight * 0.3;
            }
        });

        const cleanupScrollDown = on('scroll-response-down', () => {
            if (responseContainerRef.current) {
                responseContainerRef.current.scrollTop += responseContainerRef.current.clientHeight * 0.3;
            }
        });

        return () => {
            cleanupPrev();
            cleanupNext();
            cleanupScrollUp();
            cleanupScrollDown();
        };
    }, [on, navigatePrev, navigateNext]);

    // Send text message
    const handleSendText = useCallback(async () => {
        if (!textInput.trim()) return;

        const message = textInput.trim();
        setTextInput('');

        if (window.cheatingDaddy?.sendTextMessage) {
            const result = await window.cheatingDaddy.sendTextMessage(message);
            if (!result.success) {
                console.error('Failed to send message:', result.error);
            }
        }
    }, [textInput]);

    // Handle Enter key
    const handleKeyDown = useCallback((e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendText();
        }
    }, [handleSendText]);

    // Manual screenshot
    const handleScreenAnalyze = useCallback(() => {
        if (window.captureManualScreenshot) {
            window.captureManualScreenshot();
            // Reload limits after a delay
            setTimeout(async () => {
                const limits = await getTodayLimits();
                setFlashCount(limits.flash?.count || 0);
                setFlashLiteCount(limits.flashLite?.count || 0);
            }, 1000);
        }
    }, [getTodayLimits]);

    const totalUsed = flashCount + flashLiteCount;
    const totalAvailable = 40;
    const responseCounter = responses.length > 0
        ? `${currentResponseIndex + 1}/${responses.length}`
        : '';

    return (
        <div className="assistant-view">
            {/* Response Display */}
            <div
                ref={responseContainerRef}
                className="response-container markdown-content"
            />

            {/* Input Bar */}
            <div className="input-bar">
                {/* Navigation */}
                <button
                    className="nav-btn"
                    onClick={navigatePrev}
                    disabled={currentResponseIndex <= 0}
                >
                    <Icons.ChevronLeft />
                </button>

                {responseCounter && (
                    <span className="response-counter">{responseCounter}</span>
                )}

                <button
                    className="nav-btn"
                    onClick={navigateNext}
                    disabled={currentResponseIndex >= responses.length - 1}
                >
                    <Icons.ChevronRight />
                </button>

                {/* Text Input */}
                <input
                    ref={textInputRef}
                    type="text"
                    className="text-input"
                    placeholder="Type a message to the AI..."
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                />

                {/* Analyze Button */}
                <div className="analyze-btn-wrapper">
                    <div className="analyze-tooltip">
                        <div className="tooltip-row">
                            <span className="tooltip-label">Flash</span>
                            <span className="tooltip-value">{flashCount}/20</span>
                        </div>
                        <div className="tooltip-row">
                            <span className="tooltip-label">Flash Lite</span>
                            <span className="tooltip-value">{flashLiteCount}/20</span>
                        </div>
                        <div className="tooltip-note">Resets every 24 hours</div>
                    </div>
                    <button className="analyze-btn" onClick={handleScreenAnalyze}>
                        <Icons.Sparkles />
                        <span>Analyze screen</span>
                        <span className="usage-count">({totalUsed}/{totalAvailable})</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AssistantView;
