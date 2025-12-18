# GhostMate 👻

**Your Invisible AI Meeting Assistant**

GhostMate is a powerful desktop application that provides real-time AI assistance during interviews, meetings, presentations, and more. It runs as an invisible overlay, capturing system audio, microphone input, and screen content to provide contextual help while remaining completely undetectable.

![GhostMate](https://img.shields.io/badge/version-1.0.0-blue) ![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey) ![License](https://img.shields.io/badge/license-MIT-green)

---

## 🏗️ System Architecture & Workflow

GhostMate operates using a dual-process architecture (Electron Main & Renderer) integrated with Google's Gemini Multimodal AI.

```mermaid
graph TD
    User["User"] -->|Interacts| UI["Electron Renderer (React)"]
    User -->|Voice| Mic["Microphone"]
    User -->|Visuals| Screen["Screen Capture"]

    subgraph "Electron Application"
        direction TB
        UI -->|Controls & Settings| IPC["IPC Bridge"]
        
        subgraph "Main Process"
            IPC
            AudioMgr["Audio Manager"]
            GeminiMgr["Gemini Integration"]
        end
    end

    subgraph "Google Cloud AI"
        GenAILive["Gemini Live API (WebSocket)"]
        GenAIContent["Gemini Content API (HTTP)"]
    end

    Mic -->|Audio Stream| UI
    UI -->|Forward Audio| AudioMgr
    Screen -->|Capture Image| UI
    UI -->|Forward Image| GeminiMgr
    
    AudioMgr -->|PCM Audio Chunks| GeminiMgr
    GeminiMgr -->|Realtime Audio Stream| GenAILive
    GeminiMgr -->|Image + Prompt| GenAIContent

    GenAILive -->|Live Video/Audio Response| GeminiMgr
    GenAIContent -->|Visual Analysis| GeminiMgr

    GeminiMgr -->|Text Response & Transcripts| IPC
    IPC -->|Update Overlay| UI
```

1.  **Capture**: The app captures your microphone input and takes snapshots of your screen based on your commands.
2.  **Process**: Data is securely passed from the UI (Renderer) to the backend (Main Process).
3.  **Analyze**:
    *   **Audio**: Streamed in real-time to Google's Gemini Live API for low-latency conversational understanding.
    *   **Visuals**: Sent to Gemini's Multimodal API for context-aware screen analysis.
4.  **Respond**: The AI generates text responses which are streamed back to the invisible overlay window.

---

## ✨ Key Features

- **🎤 Real-time Audio Analysis** - Listens to conversations (both yours and the output audio) and provides contextual help.
- **🖥️ Smart Screen Capture** - Analyzes shared screens, presentation slides, or coding problems for visual context.
- **👻 True Incognito Mode** - Toggle the window's visibility instantly. Ideally suited for discreet usage.
- **⚡ Low-Latency Responses** - Powered by Gemini Flash 2.5 for near-instant answers.
- **🎯 Scenario Profiles** - Pre-prompted modes for Interviews, Sales Calls, Exams, and Negotiations.
- **🔍 Live Web Search** - The AI can browse the web to fetch up-to-date information during your session.

---

## 🚀 Quick Start

### Prerequisites

- **Node.js**: v18 or higher
- **Gemini API Key**: Get yours from [Google AI Studio](https://aistudio.google.com/apikey).

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/ShreyGadhave/Ghost-Mate.git
    cd Ghost-Mate
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Start the Application**
    ```bash
    npm start
    ```
    *This will launch the Electron app in development mode.*

---

## 🎮 Usage Guide

1.  **Setup**: Launch GhostMate. Paste your **Gemini API Key** in the settings input.
2.  **Select Profile**: Choose a mode (e.g., "Job Interview" or "Sales Call") to prime the AI's personality.
3.  **Start Session**: Click "Start" to begin real-time listening.
4.  **Interact**:
    -   **Contextual Help**: The AI will automatically transcribe audio and offer suggestions.
    -   **Visual Help**: Press `Ctrl+Enter` to snap the screen and ask about what's visible.
5.  **Stealth Controls**: Use shortcuts to hide/show the interface.

### ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Enter` | **Analyze Screen** (Send screenshot + prompt) |
| `Ctrl+\` | **Incognito Mode** (Toggle visibility) |
| `Ctrl+M` | **Click-Through Mode** (Interact with windows behind app) |
| `Ctrl+Shift+E` | **Emergency Escape** (Close app & wipe session) |
| `Ctrl+[` / `Ctrl+]`| **Navigate History** (Previous/Next response) |

---

## 📁 Project Structure

```
cheating-daddy/
├── src/
│   ├── assets/           # Static assets (icons, images)
│   ├── components/       # Reusable React UI components
│   ├── renderer/         # Frontend React Application
│   │   ├── App.jsx       # Main UI Component
│   │   └── index.css     # Global Styling (Tailwind/CSS)
│   ├── utils/
│   │   ├── gemini.js     # Google GenAI API Integration logic
│   │   └── prompts.js    # System prompts for different profiles
│   ├── index.js          # Electron Main Process (Backend)
│   ├── preload.js        # Context Bridge (Secure IPC)
│   ├── audioUtils.js     # Audio buffer & format utilities
│   └── storage.js        # Local settings management
├── package.json          # Dependencies & Scripts
└── README.md             # Documentation
```

---

## 🛠️ Tech Stack

- **Framework**: [Electron](https://www.electronjs.org/) (Desktop Integration)
- **Frontend**: [React 18](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Styling**: CSS / Tailwind (planned)
- **AI Backend**: [Google Gemini Multimodal Live API](https://deepmind.google/technologies/gemini/)
- **Audio**: Native node buffers & PCM streaming

---

## 🔒 Privacy & Security

- **Local Storage**: Your API key is stored locally on your machine.
- **Transient Data**: Audio and screen captures are streamed to the API and not permanently stored by GhostMate.
- **Emergency Wipe**: The `Ctrl+Shift+E` shortcut instantly terminates the process and clears session memory.

---

## 🤝 Contributing

Contributions are welcome! Please follow the code standards outlined in `AGENTS.md`.

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the Branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

**Disclaimer**: This tool is designed as a personal productivity assistant. The developers utilize generative AI and are not responsible for misuse in academic or professional settings where such tools may be prohibited.
