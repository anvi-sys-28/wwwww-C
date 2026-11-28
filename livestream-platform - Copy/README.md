# LiveStream Browser – Real-Time Web Data Monitoring & Transfer Platform

A desktop browser application built with **Electron + Chromium** that monitors selected webpage elements (using **MutationObserver**) and authorized network activity (via **Chrome DevTools Protocol**), detects changes in real-time, standardizes and deduplicates the events, and streams updates via **Socket.IO** to a destination dashboard built with **React + Vite + Tailwind CSS**.

The primary demonstration use case is **live cricket match information**, capturing permitted score information and forwarding updates to the destination dashboard without manual page refreshes.

---

## 🏗️ Architecture Overview

The platform consists of three main components and a local authorized demonstration source:

```
                                 ┌────────────────────────────────────────┐
                                 │       Test Source / Website            │
                                 │  http://localhost:4000/cricket-live    │
                                 └──────────────────┬─────────────────────┘
                                                    │
                                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Application A: LiveStream Browser (Desktop Electron App)               │
│  - Chromium rendering with multi-tab navigation                        │
│  - DOM Monitoring Engine (MutationObserver + Interactive Picker)        │
│  - Network Monitoring Engine (CDP - Chrome DevTools Protocol)           │
│  - Data Processing Engine (Sequencing, Deduplication, Standardization)  │
│  - Developer Monitoring Panel (DOM, Network, Extractor, Console)        │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTP POST /api/events & Socket.IO
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Application B: Backend Server (Node.js + Express + MongoDB + Socket.IO) │
│  - Event validation & duplicate filtering                               │
│  - MongoDB Persistence (Sources, Matches, Configs, Events)              │
│  - Real-time Socket.IO room broadcasting                                │
│  - In-memory state manager & REST API                                   │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ WebSocket Broadcasts
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Application C: Destination Website (React + Vite Dashboard)             │
│  - Overview: Connected sources, active sessions, events received        │
│  - Live Matches: Real-time scores, overs, run rate with visual flash    │
│  - Live Event Console: Sequenced JSON event stream with search & filters│
│  - Source Management: Add, edit, toggle authorized origins              │
│  - Monitoring Configuration: Visual selector mapping & schema builder   │
│  - Settings: Endpoint configs, retention policies & security rules      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🔒 Security & Privacy Guarantees

- **No Remote Code Execution:** Chromium web contents are isolated (`contextIsolation: true`, `nodeIntegration: false`, sandboxed).
- **Strict Network Header Sanitizer:** All `Cookie`, `Set-Cookie`, `Authorization`, and session tokens are strictly stripped and redacted before network metadata is displayed or transferred.
- **Sensitive DOM Input Protection:** Password fields, hidden authentication tokens, and credit card inputs are ignored by the DOM observer.
- **Configurable Domain Allowlist:** Diagnostics and network observation are restricted to explicitly authorized hostnames (e.g. `localhost`, `127.0.0.1`).

---

## 📁 Repository Structure

```
livestream-platform/
├── desktop-browser/           # Application A: Electron Browser App
│   ├── src/
│   │   ├── main/              # Main process, tab manager, IPC handlers
│   │   ├── preload/           # Preload script, injected observer & picker
│   │   ├── renderer/          # Browser chrome UI (tabs, address bar, dev panel)
│   │   ├── monitoring/        # DOM observer, CDP network monitor, data processor
│   │   └── config/            # Default selectors & backend URLs
│   └── package.json
│
├── backend/                   # Application B: Express + MongoDB + Socket.IO Server
│   ├── src/
│   │   ├── config/            # DB connector (supports MongoDB URI or in-memory)
│   │   ├── controllers/       # Event, match, source, config controllers
│   │   ├── models/            # Mongoose models (Source, Match, Config, Event)
│   │   ├── routes/            # REST API route endpoints
│   │   ├── services/          # Event processor, state manager, match updater
│   │   ├── sockets/           # Socket.IO connection & event handlers
│   │   ├── validators/        # Schema validators & payload normalizers
│   │   └── server.js          # Main entrypoint
│   └── package.json
│
├── dashboard/                 # Application C: React + Vite Destination Dashboard
│   ├── src/
│   │   ├── components/        # MatchScoreCard, StatCard, Header, Sidebar, Modal
│   │   ├── context/           # LiveDataContext with Socket.IO client
│   │   ├── pages/             # Overview, LiveMatches, Console, Sources, Config, Settings
│   │   ├── services/          # REST API client
│   │   └── layouts/           # Responsive dashboard layout
│   └── package.json
│
├── test-source/               # Authorized Live Cricket Match Test Server
│   ├── public/                # Live cricket match scorecard page with auto-play
│   ├── server.js              # Express static server & live score API endpoint
│   └── package.json
│
└── package.json               # Root monorepo orchestration scripts
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** v18+ (tested on v22.13.1)
- **npm** (v10+)

### 2. Quick Setup

Install all subproject dependencies:
```bash
# In the root or inside each directory:
cd livestream-platform/test-source && npm install
cd ../backend && npm install
cd ../dashboard && npm install
cd ../desktop-browser && npm install
```

---

## 🏃 Running the Applications

### Step 1: Start the Authorized Cricket Test Source
Serves the live cricket scorecard at `http://localhost:4000/cricket-live` and authorized feed endpoint at `http://localhost:4000/api/feed/score`.
```bash
cd livestream-platform/test-source
npm start
```

### Step 2: Start the Backend Server
Starts Express API and Socket.IO on port 5000.
```bash
cd livestream-platform/backend
npm start
```
*Note: If no external MongoDB instance is running, the server automatically connects to an embedded MongoDB memory instance for zero-configuration development.*

### Step 3: Start the React + Vite Dashboard
Launches the destination dashboard at `http://localhost:5173`.
```bash
cd livestream-platform/dashboard
npm run dev
```

### Step 4: Launch the LiveStream Desktop Browser
Launches the Electron application.
```bash
cd livestream-platform/desktop-browser
npm start
```

---

## 🏏 End-to-End Demonstration Workflow

1. Open the **React + Vite Dashboard** at `http://localhost:5173`. Notice the top header indicates `Socket.IO: Live` with a glowing green status indicator.
2. Launch the **LiveStream Desktop Browser**. It opens with the default authorized cricket test feed (`http://localhost:4000/cricket-live`).
3. Notice the **Developer Monitoring Panel** on the right side of the browser:
   - **DOM Monitors Tab:** Displays 8 configured score targets (`#score-runs`, `#score-wickets`, `#score-overs`, `#run-rate`, etc.).
   - **Network Inspector Tab:** Captures and displays permitted CDP network requests, automatically redacting any sensitive headers.
   - **Data Extractor Tab:** Shows the live schema mapping and current extracted JSON.
   - **Event Console Tab:** Streams dispatched standardized events in real-time.
4. On the cricket test page, click buttons such as **"+1 Single"**, **"Four!"**, **"SIX!"**, or **"Wicket!"** (or leave auto-play on).
5. Watch the real-time pipeline in action:
   - The browser's `MutationObserver` detects the exact changed element.
   - The Data Processor validates, deduplicates, and formats a standardized JSON event.
   - The event is transmitted via HTTP POST / Socket.IO to the Backend.
   - The Backend persists the event to MongoDB and broadcasts a `score_update` event via Socket.IO.
   - The **React Dashboard** immediately pulses the score card and updates the runs, wickets, overs, and run rate without a page refresh!

---

## 📡 REST API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/events` | Ingest standardized monitoring event (rate-limited, validated) |
| `GET` | `/api/events` | List events with pagination (`?matchId=&limit=&page=`) |
| `GET` | `/api/events/:matchId` | List events for a specific match |
| `GET` | `/api/matches` | List all monitored matches and current scores |
| `GET` | `/api/matches/:id` | Get details for a single match |
| `GET` | `/api/sources` | List authorized data sources with connection health |
| `POST` | `/api/sources` | Register a new authorized data source |
| `PATCH` | `/api/sources/:id` | Update source status or configuration |
| `DELETE` | `/api/sources/:id` | Delete a source |
| `GET` | `/api/configurations` | List monitoring selector configurations |
| `POST` | `/api/configurations` | Create new selector configuration |
| `GET` | `/api/monitoring/status` | Real-time overview counts and session health |
| `GET` | `/api/health` | Service uptime and database status |

---

## 🔌 Socket.IO Event Reference

| Event | Direction | Payload | Description |
|---|---|---|---|
| `source_connected` | Server -> Clients | `{ sourceId, name, timestamp }` | Broadcast when browser source connects |
| `source_disconnected` | Server -> Clients | `{ sourceId, reason }` | Broadcast when source disconnects |
| `monitoring_started` | Server -> Clients | `{ sessionId, sourceId, matchId }` | Browser started a monitoring session |
| `monitoring_stopped` | Server -> Clients | `{ sessionId }` | Browser stopped a monitoring session |
| `score_update` | Server -> Clients | Standardized score event + match document | Live score change notification |
| `match_status_update` | Server -> Clients | Standardized match status event | Match state change (e.g. INNINGS BREAK) |
| `initial_state` | Server -> New Client | Snapshot of overview, matches & events | Instant initial hydration on connect |
