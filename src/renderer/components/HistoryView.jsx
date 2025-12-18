import React, { useState, useEffect, useCallback } from 'react';
import { useStorage } from '../hooks/useElectron';
import './HistoryView.css';

function HistoryView() {
    const { getAllSessions, getSession, deleteSession, deleteAllSessions } = useStorage();

    const [sessions, setSessions] = useState([]);
    const [selectedSession, setSelectedSession] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Load sessions
    useEffect(() => {
        async function loadSessions() {
            setIsLoading(true);
            const allSessions = await getAllSessions();
            setSessions(allSessions || []);
            setIsLoading(false);
        }
        loadSessions();
    }, [getAllSessions]);

    // View session details
    const handleViewSession = useCallback(async (sessionId) => {
        const session = await getSession(sessionId);
        setSelectedSession(session);
    }, [getSession]);

    // Delete single session
    const handleDeleteSession = useCallback(async (sessionId, e) => {
        e.stopPropagation();
        await deleteSession(sessionId);
        setSessions(prev => prev.filter(s => s.id !== sessionId));
        if (selectedSession?.id === sessionId) {
            setSelectedSession(null);
        }
    }, [deleteSession, selectedSession]);

    // Delete all sessions
    const handleDeleteAll = useCallback(async () => {
        if (window.confirm('Are you sure you want to delete all session history?')) {
            await deleteAllSessions();
            setSessions([]);
            setSelectedSession(null);
        }
    }, [deleteAllSessions]);

    // Format date
    const formatDate = (timestamp) => {
        if (!timestamp) return 'Unknown date';
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    // Get session preview
    const getPreview = (session) => {
        if (session.conversationHistory?.length > 0) {
            const lastMessage = session.conversationHistory[session.conversationHistory.length - 1];
            return lastMessage?.content?.substring(0, 100) + '...' || 'No preview';
        }
        return 'No conversation data';
    };

    if (isLoading) {
        return (
            <div className="history-view">
                <div className="loading-state">
                    <div className="loading-spinner"></div>
                    <p>Loading history...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="history-view">
            <div className="history-content">
                {/* Header */}
                <div className="history-header">
                    <h2 className="history-title">
                        <span className="title-icon">📜</span>
                        Session History
                    </h2>
                    {sessions.length > 0 && (
                        <button className="delete-all-btn" onClick={handleDeleteAll}>
                            Clear All
                        </button>
                    )}
                </div>

                {/* Session List */}
                {sessions.length === 0 ? (
                    <div className="empty-state">
                        <span className="empty-icon">🕐</span>
                        <h3>No sessions yet</h3>
                        <p>Your conversation history will appear here</p>
                    </div>
                ) : (
                    <div className="sessions-container">
                        {/* Session List */}
                        <div className="sessions-list">
                            {sessions.map((session) => (
                                <div
                                    key={session.id}
                                    className={`session-card ${selectedSession?.id === session.id ? 'active' : ''}`}
                                    onClick={() => handleViewSession(session.id)}
                                >
                                    <div className="session-info">
                                        <div className="session-profile">
                                            {session.profile || 'interview'}
                                        </div>
                                        <div className="session-date">
                                            {formatDate(session.timestamp || session.startTime)}
                                        </div>
                                    </div>
                                    <div className="session-preview">
                                        {getPreview(session)}
                                    </div>
                                    <button
                                        className="delete-btn"
                                        onClick={(e) => handleDeleteSession(session.id, e)}
                                        title="Delete session"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* Session Detail */}
                        {selectedSession && (
                            <div className="session-detail">
                                <div className="detail-header">
                                    <h3>Session Details</h3>
                                    <span className="detail-date">
                                        {formatDate(selectedSession.timestamp || selectedSession.startTime)}
                                    </span>
                                </div>
                                <div className="detail-content markdown-content">
                                    {selectedSession.conversationHistory?.map((msg, idx) => (
                                        <div key={idx} className={`message ${msg.role}`}>
                                            <div className="message-role">
                                                {msg.role === 'user' ? '👤 You' : '🤖 AI'}
                                            </div>
                                            <div className="message-content">
                                                {msg.content}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default HistoryView;
