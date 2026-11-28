# Production Deployment Flow & Infrastructure Blueprint

*Created: 13-Nov-2026*
*Purpose: End-to-end operational guide for deploying the platform with maximum personal anonymity, bulletproof anti-takedown resilience, 24/7 uptime, and game-per-server microservices.*

---

## 1. The Infrastructure Decision: Cloud vs. Physical Server

| Hosting Model | Verdict | Analysis for This Platform |
| :--- | :--- | :--- |
| **Big Tech Cloud**<br>*(AWS, Azure, Google Cloud)* | ❌ **Rejected** | Requires personal credit card, ID verification, and phone number. Automated trust bots freeze accounts upon receiving competitor abuse notices. Exorbitant bandwidth charges for live video and WebSockets. |
| **Home / Office Physical**<br>*(Self-hosted hardware)* | ❌ **Rejected** | Exposes personal residential ISP IP and physical home/office address. Vulnerable to power outages and consumer router crashes; a single DDoS attack knocks out home internet. |
| **Offshore Dedicated Bare-Metal**<br>*(Netherlands / Switzerland / Iceland)* | ✅ **Chosen (Winning Solution)** | Rented 100% anonymously using cryptocurrency (USDT / BTC / XMR). No KYC or personal identity required. Enterprise hardware with unmetered 1Gbps/10Gbps ports. Due-process jurisdictions ignore frivolous competitor claims. |

---

## 2. The Hybrid Architecture Model

The production environment combines **Cloud Anycast Edge Shielding** (for DDoS protection and domain cloaking) with **Offshore Dedicated Bare-Metal Servers** (for raw computing power, database speed, and anonymous operation).

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       STAGE 1: GLOBAL EDGE SHIELD                           │
│   • Cloudflare Enterprise / Anycast WAF                                     │
│   • Absorbs all Layer 3, 4, and 7 DDoS floods                               │
│   • Terminates SSL / TLS encryption                                         │
│   • Origin server IP is 100% hidden from the public internet                │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                    [ Encrypted Outbound Tunnel Only ]
                    [ Zero Open Inbound Ports on Host ]
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│             STAGE 2: OFFSHORE DEDICATED HOST (NETHERLANDS/SWISS)            │
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │               INTERNAL DOCKER MICROSERVICES NETWORK                 │   │
│   │                                                                     │   │
│   │   [Container 1: Lobby]      [Container 2: Cricket]                  │   │
│   │   Main /play Portal         Scores, CREX Cards, Commentary          │   │
│   │   Port: 3000                Port: 3001                              │   │
│   │                                                                     │   │
│   │   [Container 3: Roulette]   [Container 4: Andar Bahar]              │   │
│   │   Video Sync & Sockets      Card State Engine & Streaks             │   │
│   │   Port: 5001                Port: 5002                              │   │
│   │                                                                     │   │
│   │   [Container 5: Database]   [Cloudflare Tunnel Client]              │   │
│   │   High-Speed MongoDB NVMe   cloudflared Daemon (Zero Inbound Ports) │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Step-by-Step Production Deployment Flow

### Step 1: Anonymous Procurement (Zero Personal Footprint)
1. **Domain Acquisition**:
   * Purchase primary domain and 2 hot standby mirror domains using a privacy registrar (e.g. **Njalla**, **Porkbun**).
   * Pay using cryptocurrency (USDT / BTC / Monero).
   * Ensure registrar privacy proxy is enabled so WHOIS records show no personal data.
2. **Dedicated Server Rental**:
   * Rent a high-spec bare-metal server (e.g. AMD Ryzen 9 / Intel Xeon, 64GB-128GB RAM, NVMe SSD, 1Gbps unmetered) in the **Netherlands**, **Switzerland**, or **Iceland**.
   * Providers that accept crypto with no KYC: **FlokiNET**, **AlexHost**, **PQ.Hosting**.
   * Never provide personal names, personal phone numbers, or personal billing addresses.

---

### Step 2: Server Hardening & Zero-Port Firewall Configuration
1. **Operating System**:
   * Deploy minimal **Debian 12** or **Ubuntu 22.04 LTS**.
2. **Strict Ingress Firewall (UFW / iptables)**:
   * Block all public incoming traffic:
     ```bash
     ufw default deny incoming
     ufw default allow outgoing
     # Allow SSH only from your trusted management VPN or via Cloudflare Access
     ufw enable
     ```
   * **Crucial Security Note**: Do **NOT** open ports 80, 443, or 5000 to the public. All user traffic will flow through the outbound Cloudflare Tunnel.

---

### Step 3: Containerized Microservices Setup (Docker)
Package each platform component into independent Docker containers so every game runs in complete isolation.

> [!TIP]
> **One-Click Cloud Manager Available**: You can also manage Vercel and Railway deployments, domain bindings, and wipes using our interactive terminal tool: [deploy-manager.bat](file:///c:/Users/jashw/Downloads/wwww/deploy-manager.bat) (or run `node deploy-manager.js`).

#### Example `docker-compose.yml` Architecture:
```yaml
version: '3.8'

services:
  # Central Database
  mongodb:
    image: mongo:7.0
    restart: always
    volumes:
      - mongo-data:/data/db
    networks:
      - platform-net

  # Service 1: Main Platform & Lobby (/play)
  lobby-service:
    build: ./livestream-platform/backend
    restart: always
    environment:
      - PORT=3000
      - MONGO_URI=mongodb://mongodb:27017/livestream_db
      - SERVICE_ROLE=LOBBY
    networks:
      - platform-net
    depends_on:
      - mongodb

  # Service 2: Live Cricket Engine
  cricket-service:
    build: ./livestream-platform/backend
    restart: always
    environment:
      - PORT=3001
      - MONGO_URI=mongodb://mongodb:27017/livestream_db
      - SERVICE_ROLE=CRICKET
    networks:
      - platform-net
    depends_on:
      - mongodb

  # Service 3: Dedicated Roulette Engine
  roulette-service:
    build: ./livestream-platform/backend
    restart: always
    environment:
      - PORT=5001
      - MONGO_URI=mongodb://mongodb:27017/livestream_db
      - SERVICE_ROLE=ROULETTE
    networks:
      - platform-net
    depends_on:
      - mongodb

  # Service 4: Dedicated Andar Bahar Engine
  andar-bahar-service:
    build: ./livestream-platform/backend
    restart: always
    environment:
      - PORT=5002
      - MONGO_URI=mongodb://mongodb:27017/livestream_db
      - SERVICE_ROLE=ANDAR_BAHAR
    networks:
      - platform-net
    depends_on:
      - mongodb

  # Cloudflare Ingress Tunnel (No public open ports)
  cloudflared:
    image: cloudflare/cloudflared:latest
    restart: always
    command: tunnel --no-autoupdate run
    environment:
      - TUNNEL_TOKEN=${CLOUDFLARE_TUNNEL_TOKEN}
    networks:
      - platform-net

volumes:
  mongo-data:

networks:
  platform-net:
    driver: bridge
```

---

### Step 4: Routing Traffic via Cloudflare Tunnel
Configure Cloudflare Tunnel routes in the dashboard to map your domains directly to your internal Docker service ports:

| Public URL / Route | Routes Internally To | Description |
| :--- | :--- | :--- |
| `play.yourdomain.com` | `http://lobby-service:3000` | Main lobby, wallet, and account center |
| `cricket.yourdomain.com` | `http://cricket-service:3001` | Live scores, CREX cards, and commentary |
| `roulette.yourdomain.com` | `http://roulette-service:5001` | Roulette 3D table, video sync, WebSocket room |
| `andar.yourdomain.com` | `http://andar-bahar-service:5002` | Andar Bahar card state engine and streaks |

*Because Cloudflare initiates the tunnel from inside the server outwards, the server has **zero public IP exposure**.*

---

### Step 5: Automated Off-Site Encrypted Backups
To protect against hardware failure or data corruption, run an automated cron job that dumps and encrypts MongoDB every hour:

```bash
# Automated hourly encrypted backup script
mongodump --out=/backup/dump-$(date +%F-%H)
tar -czf - /backup/dump-$(date +%F-%H) | gpg -c --passphrase "$BACKUP_KEY" | rclone rcat remote-storage:backups/backup-$(date +%F-%H).tar.gz.gpg
rm -rf /backup/dump-*
```

---

### Step 6: 24/7 Failover & Standby Mirrors (Anti-Takedown)
1. **Mirror Domain Setup**: Configure your secondary domains (`play-xy2.com`, `xy-mirror.net`) on Cloudflare pointing to the exact same Cloudflare Tunnel.
2. **Instant Failover**: If any regional ISP blocks your primary domain, simply share the mirror link or let your PWA (Progressive Web App) automatically switch to the active mirror. Players experience zero loss of balance or session continuity.

---

## 4. Key Security & Operational Checklist

- [ ] Domain registered via privacy registrar (Njalla/Porkbun) using Crypto.
- [ ] Dedicated server rented in Switzerland / Netherlands / Iceland using Crypto.
- [ ] Inbound firewall set to `default deny incoming` (zero open ports).
- [ ] Cloudflare Tunnel configured and running inside Docker.
- [ ] MongoDB balance updates use strict atomic `$inc` with `{ $gte: betAmount }` checks.
- [ ] Automated hourly encrypted database backups active.
- [ ] Standby mirror domains configured and tested.
