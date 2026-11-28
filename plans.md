# Master Project Plans & Architecture Options

*Last updated: 13-Nov-2026*

---

## Architecture Options Index

| Option | Architecture Model | Key Strengths | Status | Reference Docs |
| :--- | :--- | :--- | :--- | :--- |
| **Option 1** | **Offshore Bare-Metal + Cloudflare Edge Cloak** | Maximum personal anonymity, zero open ports, due-process hosting (Netherlands/Swiss), unmetered high-speed video/WebSockets, crypto-funded. | ⭐ **Permanent Production Plan** | • [needed_platforms.md](file:///c:/Users/jashw/Downloads/wwww/needed_platforms.md)<br>• [deployment_flow.md](file:///c:/Users/jashw/Downloads/wwww/deployment_flow.md)<br>• [main.md](file:///c:/Users/jashw/Downloads/wwww/main.md)<br>• [hardware_support.md](file:///c:/Users/jashw/Downloads/wwww/hardware_support.md) |
| **Option 2** | **Fast-Launch Cloud Stack (Vercel + Railway + CLI Manager)** | Instant launch (1–2 months), disposable moving-target URLs, 100% automated via Vercel/Railway CLI tools, Headless Cricket worker. | 🚀 **1–2 Month Launch Plan** | • Documented in Sections 4 & 5 below<br>• [hardware_support.md](file:///c:/Users/jashw/Downloads/wwww/hardware_support.md) |

---

## 1. Option 1: Multi-Server Distributed Architecture (Game-per-Server Microservices)

### Goal:
Decouple the entire platform so that **every single game runs on its own dedicated server**. If one game undergoes maintenance or high traffic, no other game, cricket match, or lobby is impacted. New games can be plugged in horizontally as standalone services.

```
                    ┌───────────────────────────────────────────────┐
                    │               CLIENT BROWSER                  │
                    └───────┬───────────────┬───────────────┬───────┘
                            │               │               │
            ┌───────────────┴───────────────┼───────────────┴───────────────┐
            ▼                               ▼                               ▼
    ┌────────────────┐              ┌───────────────┐               ┌────────────────┐
    │ SERVER 1: MAIN │              │   SERVER 2:   │               │   SERVER 3:    │
    │  /play PORTAL  │              │    CRICKET    │               │    ROULETTE    │
    │  (Hub & Auth)  │              │(Scores & CREX)│               │  (Game Node 1) │
    └───────┬────────┘              └───────┬───────┘               └────────┬───────┘
            │                               │                                │
            │               ┌───────────────┴───────────────┐                │
            │               ▼                               ▼                │
            │       ┌────────────────┐              ┌────────────────┐       │
            │       │   SERVER 4:    │              │   SERVER N:    │       │
            │       │  ANDAR BAHAR   │              │  FUTURE GAMES  │       │
            │       │  (Game Node 2) │              │(Teen Patti/etc)│       │
            │       └───────┬────────┘              └───────┬────────┘       │
            │               │                               │                │
            └───────────────┼───────────────────────────────┼────────────────┘
                            ▼                               ▼
                    ┌───────────────────────────────────────────────┐
                    │            CENTRAL SHARED DATA CORE           │
                    │   • Global MongoDB (Master User & Wallet)     │
                    │   • JWT Single Sign-On (Unified Player Token) │
                    │   • Real-Time Coin Balance & Payout Ledger    │
                    └───────────────────────────────────────────────┘
```

---

### Dedicated Server Breakdown:

#### **Server 1: Main Platform Gateway & `/play` Lobby**
* **Primary Role**: The front door for all players and sports fans.
* **Responsibilities**:
  * User Registration, Login & JWT Single Sign-On issuance.
  * Central Wallet & Coin Ledger (deposits, manual coin allotments, withdrawal requests).
  * Main navigation, left sidebar, game catalog launcher, and universal user profile.
  * Multi-sportsbook betting slip management.

#### **Server 2: Live Cricket Service**
* **Primary Role**: High-speed live sports intelligence & score engine.
* **Responsibilities**:
  * Real-time match data feeds, ball-by-ball events, and commentary.
  * CREX cartoon player cards with caricatures, bat/ball indicators, partnership stats, and last wicket.
  * Fixtures, tournament standings, and cricket match result histories.

#### **Server 3: Dedicated Roulette Server (Game Node 1)**
* **Primary Role**: Independent live European Roulette engine.
* **Responsibilities**:
  * Dedicated WebSocket game room for Roulette rounds (`BETTING` -> `SPINNING` -> `RESULT` -> `PAYOUT`).
  * Video playback stream synchronization (seamless landing clips, `start.mp4` loops).
  * 3D slanting betting board and wheel view rendering.
  * Dedicated admin control: predetermined winning pocket (e.g. #22), auto-cycle, and payout dispatch.
  * Isolated traffic: 1,000 players betting on Roulette will not slow down any other game.

#### **Server 4: Dedicated Andar Bahar Server (Game Node 2)**
* **Primary Role**: Independent live Andar Bahar card game engine.
* **Responsibilities**:
  * Real-time card dealing state machine, deck shuffle algorithms, and streak history.
  * Dedicated WebSocket room for card deals, side bets (Andar vs. Bahar), and multiplier cards.
  * Dedicated admin control: manual winning side selection or auto-fair dealing distribution.
  * Isolated compute: can be restarted or updated without affecting Roulette or Cricket.

#### **Server 5..N: Future Game Servers (Plug-and-Play Scalability)**
* Any new game (e.g., Teen Patti, Blackjack, Baccarat, Aviator/Crash) is added as its own isolated server.
* Simply connects to the Central Wallet API and registers its entry URL in the Main Lobby.

---

### Shared Core Infrastructure:
1. **Unified Authentication (SSO / JWT)**:
   * A player logs in once on Server 1 and receives a cryptographic JWT token.
   * Server 2 and Server 3 validate this token without needing re-login.
2. **Central Balance Ledger (Atomic Wallet Transactions)**:
   * Every bet placed on Server 3 calls the central wallet API to debit coins atomically (`$inc: { balance: -betAmount }`).
   * When a player wins, the payout is credited back immediately with full audit logging in MongoDB.
3. **Inter-Service Communication**:
   * Internal REST APIs or Redis Pub/Sub for fast event notifications across servers.

---

## 2. High-Anonymity & Privacy-Preserving Architecture

To achieve deep anonymity across the platform and protect both server infrastructure and player identities, the system is designed around three core pillars:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       1. ORIGIN SERVER IP SHIELDING                         │
│   • Client never connects to real server IP                                 │
│   • Multi-layer Reverse Proxies (Cloudflare, Anycast CDN, Nginx Edge)       │
│   • Direct backend access blocked via Firewall (UFW / AWS Security Groups)  │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    2. ZERO-LOG DATABASE & PLAYER PRIVACY                    │
│   • Strict Zero-IP Logging: Strip req.ip, X-Forwarded-For, and User-Agents  │
│   • Non-Custodial / Pseudonymous Accounts: Burner Usernames or Web3 Wallets │
│   • Crypto Rail Integration: USDT (TRC-20), BTC, Monero (No KYC / Phone)    │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    3. ROTATING EGRESS PROXIES (IP SWITCHING)                │
│   • Outbound crawler/feed requests routed through rotating proxy pool       │
│   • Dynamic IP switching per request to prevent rate limits & fingerprinting│
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### Pillar 1: Origin Server IP Concealment & Edge Shielding
1. **Reverse Proxy Masking**:
   * The actual IP addresses of Server 1 (Lobby), Server 2 (Cricket), Server 3 (Roulette), and Server 4 (Andar Bahar) are hidden behind reverse proxy layers (Cloudflare or Anycast Nginx edges).
   * External users and network sniffers only ever see edge IPs, which rotate and distribute automatically worldwide.
2. **Strict Firewall Ingress Control**:
   * The origin servers accept incoming connections **only** from designated proxy IPs. Direct HTTP/WebSocket requests to the server's raw IP are dropped immediately at the firewall (`iptables` / `UFW`).

---

### Pillar 2: Player Privacy & Zero-Knowledge Data Handling
1. **Zero-Log Infrastructure**:
   * Disable web server access logs and database IP storage.
   * Strip `clientIp`, `x-forwarded-for`, and browser user-agent strings before saving user sessions or betting records.
2. **Anonymous Accounts**:
   * Support self-custody sign-ins (Web3 MetaMask, Phantom, or 12-word recovery seeds) and randomized player IDs without requiring names, email verification, or phone numbers.
3. **Decentralized Payment Rails**:
   * Support crypto deposits/withdrawals (USDT on Tron / Polygon, BTC, etc.) through automated wallet address generation per user, removing the need for banking identity verification.

---

### Pillar 3: Dynamic IP Switching for External Requests (Egress Rotation)
1. **Rotating Outbound Proxy Gateway**:
   * For backend worker processes that scrape or fetch external third-party data (e.g. cricket feeds, live odds), route outgoing HTTP/WebSocket traffic through a rotating proxy pool (e.g. BrightData, Oxylabs, or self-hosted Squid proxy cluster).
   * Automatically switch the outbound IP on every request or on set intervals to avoid rate limits, blocks, or network origin tracking.

---

## 3. High-Security, Anti-Takedown & 24/7 Resilient Deployment (OpSec & Defense)

### The Threat Model:
In high-competition gaming and betting markets, aggressive competitors and bad actors frequently use:
1. **Volumetric DDoS & Layer 7 Floods**: Overwhelming your servers so users think the platform crashed or cheated.
2. **Frivolous Abuse Reports & Registrar Complaints**: Trying to get your domain suspended or hosting account shut down through automated fake reports.
3. **Exploits & Race Conditions (Balance Theft)**: Sending rapid concurrent API requests to double-spend coins or tamper with client-side bets.
4. **Origin Discovery & IP Targeting**: Port-scanning and packet-tracing to find the physical server IP and attack it directly.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       LAYER 1: DOMAIN & DNS RESILIENCE                      │
│   • Privacy-first Domain Registrars (Full WHOIS masking, DNSSEC)            │
│   • Multi-DNS & Hot Mirror Domains (Failover in < 5 seconds)                │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    LAYER 2: BULLETPROOF ORIGIN CLOAKING                     │
│   • Cloudflare Tunnel (cloudflared): NO open inbound ports on origin servers│
│   • Enterprise WAF & Layer 7 DDoS Mitigation                                │
│   • Origin IP never touches public DNS or pingable routes                   │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                 LAYER 3: NEUTRAL JURISDICTIONS & DUAL-HOSTING               │
│   • Hosting in digital-neutral jurisdictions (Switzerland, Netherlands, etc)│
│   • Active-Active Multi-Cloud / Multi-Host Replication                      │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                 LAYER 4: ZERO-TRUST APPLICATION HARDENING                   │
│   • Server-Authoritative Logic: 100% of game & bet math verified on backend │
│   • Atomic DB Balance Locks: Eliminates double-spending & race conditions   │
│   • Multi-Sig Cold/Warm Treasury for Coin & Fund Security                   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### Step-by-Step Security Blueprint:

#### 1. Bulletproof Domain & DNS Architecture
* **Privacy Registrar**: Register domains through privacy-respecting registrars (e.g., Njalla, Namecheap, or Porkbun) with full ownership shielding and two-factor authentication.
* **DNSSEC & Anycast DNS**: Protect against DNS spoofing, cache poisoning, and route hijacking.
* **Standby Mirror Domains (Hot Standbys)**: Maintain 2-3 alternate mirror domains configured with identical TLS certificates. If a primary domain experiences any registrar dispute or DNS routing disruption, the platform switches seamlessly to the backup mirror with zero downtime for users.

#### 2. Bulletproof Origin Cloaking (Cloudflare Tunnel / Zero Open Ports)
* **No Public Ports on Origin**: Traditional servers leave ports 80, 443, and 5000 open to the world. In this hardened architecture, **zero inbound ports are opened**.
* **Cloudflare Tunnel (`cloudflared`)**: The game servers establish an encrypted, outbound-only tunnel to Cloudflare's Anycast edge network. 
* **The Result**: Nobody can find your real server IP address through port scanning, SSL certificate fingerprinting, or DNS inspection—because the server has no public-facing listening port at all.
* **Automatic Layer 3/4/7 DDoS Scrubbing**: All malicious floods (SYN floods, UDP reflection, HTTP request storms) are absorbed and discarded at the edge before ever reaching your game nodes.

#### 3. Jurisdiction Selection & Multi-Server Redundancy
* **Neutral Infrastructure**: Deploy origin servers with hosting providers in tech-neutral jurisdictions that uphold due process and do not arbitrarily freeze accounts based on automated competitor complaints.
* **Dual-Host Standby (Geographic Redundancy)**: Keep a live replica of the database and game images on a secondary provider. If Provider A suffers a hardware failure, traffic routes immediately to Provider B.

#### 4. Anti-Fraud & In-Game Financial Security
* **Server-Authoritative State Engine**: The frontend only renders graphics and collects user clicks. Every single bet amount, chip validation, round timer, roulette pocket result, and card deal is verified and determined by the server. Even if a user tampers with browser code, the server rejects invalid bets.
* **Atomic MongoDB Mutex / Balance Locks**:
  ```javascript
  // Guaranteed atomic deduction: impossible to double-spend even with simultaneous requests
  const updatedUser = await User.findOneAndUpdate(
    { _id: userId, balance: { $gte: betAmount } },
    { $inc: { balance: -betAmount } },
    { new: true }
  );
  if (!updatedUser) {
    throw new Error("Insufficient funds or concurrent transaction blocked");
  }
  ```
* **Rate-Limiting & Bot Shields**: Strict per-IP and per-session token rate limiters on bet placement, login, and coin request endpoints to block automated scripts and credential-stuffing bots.

#### 5. Operator OpSec & Secure Administration
* **Admin Dashboard Isolation**: The `/casino/admin` panel is completely hidden from public paths and accessible only through a secure Zero-Trust Access gateway (e.g. Cloudflare Access with 2FA email/token verification).
* **Multi-Signature Wallet Governance**: Any real financial settlement or treasury balances are protected by multi-signature vaults (Gnosis Safe / MPC) requiring multiple approvals, ensuring no single compromised account can alter or drain funds.

---

## 4. Option 2: Fast-Launch Cloud Stack (Vercel + Railway + Headless Worker)

### Goal:
A high-velocity, disposable cloud architecture designed for the initial **1 to 2-month phase**. It allows launching in minutes, rotating frontend URLs at will, and managing the entire lifecycle through command-line tools without touching cloud web dashboards.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                 1. FRONTEND: VERCEL (EPHEMERAL / MOVING TARGET)             │
│   • Vite/React static build deployed via `vercel deploy --prod`             │
│   • Instant rotating URLs (e.g. xy-play-01.vercel.app -> xy-play-02)        │
│   • Free Anycast Edge CDN distribution with automated SSL                   │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                        [ HTTPS / WSS WebSockets ]
                        [ CORS: *.vercel.app Allowlist ]
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                2. BACKEND & SCRAPER: RAILWAY.APP (DOCKER)                   │
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │                 RAILWAY CONTAINERIZED SERVICE                       │   │
│   │                                                                     │   │
│   │   [Node.js + Socket.IO Server (Port 5000)]                          │   │
│   │   • Roulette 3D table, video sync & round state engine              │   │
│   │   • Andar Bahar card dealing engine & streak ledger                 │   │
│   │   • Coin wallet ledger & REST APIs                                  │   │
│   │                                                                     │   │
│   │   [Headless Multi-Tab Cricket Worker (Puppeteer)]                   │   │
│   │   • Runs silently in background inside same container               │   │
│   │   • Auto-opens virtual tabs for live matches (CREX)                 │   │
│   │   • Emits real-time ball-by-ball events to backend                  │   │
│   │                                                                     │   │
│   │   [Railway 1-Click MongoDB Plugin]                                  │   │
│   │   • Dedicated private database instance                             │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Interactive Deployment & Operations CLI Tool (`deploy-manager.bat`)

Both Vercel (`vercel` CLI) and Railway (`railway` CLI) provide official command-line tools. An interactive Windows Batch / Node.js terminal manager allows executing full lifecycle operations with a single keypress.

### Menu Interface Mockup:
```
================================================================================
           🚀 LIVE PLATFORM CLOUD OPERATIONS MANAGER (Vercel + Railway)         
================================================================================
  [1] 📋 List All Active Deployments & Live URLs
  [2] 🚀 Deploy Fresh Project (Auto-generate new project name & URL)
  [3] 🔗 Auto-Wire Connection (Inject Railway API/WSS URL -> Vercel Env)
  [4] 🌐 Bind / Rotate Custom Domain (Cloudflare / Namecheap alias)
  [5] 🧹 Nuke / Terminate Old Deployments (Purge previous URLs & history)
  [6] 📜 Stream Live Backend & Scraper Logs (Real-time Railway logs)
  [7] 🏏 Cricket Scraper Controller (View active live match tabs / Add match)
  [8] ❌ Exit
================================================================================
Enter your choice [1-8]: 
```

### Action Breakdown:

#### **[1] List All Active Deployments & Live URLs**
* Executes: `vercel project ls` and `railway status`
* Outputs all active frontend and backend URLs, uptime, and deployment IDs in a clean terminal table.

#### **[2] Deploy Fresh Project (New Disposable URL)**
* Generates a randomized project name (e.g. `xy-arena-v12`).
* Builds the Vite frontend (`npm run build`).
* Deploys frontend to Vercel: `vercel --name xy-arena-v12 --prod --yes`.
* Deploys backend to Railway: `railway up --detach`.
* Generates brand-new active URLs in under 60 seconds.

#### **[3] Auto-Wire Connection (Zero Manual Copy-Pasting)**
* Queries the newly generated Railway backend domain (`your-backend.up.railway.app`).
* Automatically injects `VITE_API_URL` and `VITE_SOCKET_URL` into the Vercel project via CLI:
  ```bash
  vercel env add VITE_API_URL production https://your-backend.up.railway.app
  vercel env add VITE_SOCKET_URL production https://your-backend.up.railway.app
  ```
* Rebuilds the frontend with the active backend link seamlessly.

#### **[4] Bind / Rotate Custom Domain**
* Binds an external custom domain or subdomain (e.g. `play.mydomain.com`) to the latest Vercel deployment:
  ```bash
  vercel alias set <deployment-url> play.mydomain.com
  ```
* Allows changing which deployment is live on your public domain instantly.

#### **[5] Nuke / Terminate Old Deployments**
* Cleans up digital footprints and deletes abandoned projects:
  ```bash
  vercel remove <old-project-name> --yes
  ```
* Leaves zero stale endpoints or legacy builds lingering.

#### **[6] Stream Live Logs**
* Streams live backend and scraper terminal output in real time:
  ```bash
  railway logs
  ```

---

## 6. Upcoming Ideas & Feature Backlog
*(Add your next ideas below as we brainstorm!)*

- [ ] **Idea 2**: *(Awaiting input...)*
- [ ] **Idea 3**: *(Awaiting input...)*
- [ ] **Idea 4**: *(Awaiting input...)*

---

## 3. Implementation Steps & Milestones
- **Phase 1**: Architecture planning & API boundary definition.
- **Phase 2**: Central Auth & Wallet API abstraction.
- **Phase 3**: Standalone Game Server extraction (Roulette service).
- **Phase 4**: Standalone Cricket Server extraction.
- **Phase 5**: Independent deployment configuration (Docker / PM2 / Nginx Reverse Proxy / Cloud).
