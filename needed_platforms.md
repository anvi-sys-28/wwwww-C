# Required Platforms Directory (OpSec & Infrastructure)

*Created: 13-Nov-2026*
*Purpose: Verified directory of external platforms and services required to deploy and run the platform with maximum personal anonymity, bulletproof anti-takedown resilience, 24/7 uptime, and cryptocurrency funding.*

---

## 1. Quick Setup Order (Crucial OpSec Rule)

To guarantee that **no personal email, phone number, real name, or bank card is ever linked to your platform**, create accounts in this exact sequence:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 1. CREATE ENCRYPTED EMAIL (Proton Mail / Tuta)                              │
│    • Never use personal Gmail, Outlook, or iCloud                           │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 2. FUND NON-CUSTODIAL WALLET (TronLink / Exodus / Trust Wallet)             │
│    • Fund with USDT (TRC-20) or Bitcoin for low-fee anonymous payments      │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 3. REGISTER DOMAINS (Njalla / Porkbun)                                      │
│    • Purchase primary + 2 standby mirror domains using Crypto               │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 4. RENT OFFSHORE DEDICATED SERVERS (PQ.Hosting / AlexHost / FlokiNET)        │
│    • Choose Netherlands, Switzerland, or Iceland data centers               │
│    • Pay anonymously with USDT / Crypto                                     │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 5. CONFIGURE CLOUDFLARE EDGE SHIELD (Cloudflare.com)                        │
│    • Set up DNSSEC, WAF DDoS scrubbing, and Cloudflare Tunnel (cloudflared) │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Platform Directory by Category

### Category 1: Anonymous Encrypted Email (Step 0)
*Use this email exclusively to sign up for all other platform services.*

| Platform | Official URL | Jurisdiction | Payment | Why Use It |
| :--- | :--- | :--- | :--- | :--- |
| **Proton Mail** | [proton.me](https://proton.me) | Switzerland | Free / Crypto | Zero-access encryption, strict Swiss privacy laws. Does not require a phone number when registering over a clean browser session. |
| **Tuta Mail** | [tuta.com](https://tuta.com) | Germany | Free / Crypto | Fully encrypted inbox and contacts, zero tracking, strict German GDPR privacy standards. |

---

### Category 2: Privacy Domain Registrars (Step 1)
*Purchase primary domain (`play-xy.com`) and backup mirror domains (`xy-live1.net`, `xy-app.org`) here.*

| Platform | Official URL | Payment Methods | Key Advantages |
| :--- | :--- | :--- | :--- |
| **Njalla** | [njal.la](https://njal.la) | Bitcoin, Monero, Litecoin | ⭐ **Best for Anonymity**: Operates as a privacy proxy. Njalla purchases the domain on your behalf; your personal name, email, or country never touches ICANN/WHOIS public records. |
| **Porkbun** | [porkbun.com](https://porkbun.com) | Crypto, Cards, PayPal | Free lifetime WHOIS privacy, automated DNSSEC, clean modern interface, very low annual renewal rates. |
| **Namecheap** | [namecheap.com](https://namecheap.com) | Bitcoin (BitPay), Cards | Established global registrar, free lifetime domain privacy shield, wide selection of TLD extensions. |

---

### Category 3: Offshore Dedicated & VPS Hosting (Step 2)
*Rent your backend bare-metal server or high-performance NVMe VPS here.*

| Platform | Official URL | Recommended Locations | Payment Methods | Key Advantages |
| :--- | :--- | :--- | :--- | :--- |
| **PQ.Hosting** | [pq.hosting](https://pq.hosting) | **Netherlands**, **Switzerland**, Germany | USDT (TRC-20), BTC, ETH, 20+ cryptos | ⭐ **Easiest & Fastest Setup**: Blazing fast NVMe SSD storage, instant automated setup, no KYC or phone verification. |
| **AlexHost** | [alexhost.com](https://alexhost.com) | **Netherlands**, Moldova | USDT, Bitcoin, WebMoney | Operates independent data centers. Known for strict adherence to legal due process and ignoring automated competitor abuse notices. Excellent unmetered bandwidth for video streaming. |
| **FlokiNET** | [flokinet.is](https://flokinet.is) | **Iceland**, Romania, Finland | Bitcoin, Monero, Dash | ⭐ **Maximum Freedom of Speech**: Specifically engineered for high-privacy operations, whistleblowers, and legal resilience. |
| **1984 Hosting** | [1984hosting.com](https://1984hosting.com) | **Iceland** | Bitcoin, Cards | Operates in Iceland under the world's strongest digital privacy and freedom-of-information laws. |

---

### Category 4: Edge Shielding, DDoS Scrubbing & Zero-Port Tunnels (Step 3)
*Sits in front of your servers to absorb attacks and hide your real server IPs.*

| Platform | Official URL | Pricing | What to Use Inside |
| :--- | :--- | :--- | :--- |
| **Cloudflare** | [cloudflare.com](https://cloudflare.com) | Free tier available | • **Cloudflare Anycast WAF**: Absorbs Layer 3, 4, and 7 DDoS floods.<br>• **Cloudflare Tunnel (`cloudflared`)**: Outbound-only encrypted tunnel to connect your servers with **zero open public ports**.<br>• **Cloudflare Zero-Trust Access**: Locks your `/casino/admin` panel behind a private hardware/email key screen. |

---

### Category 5: Non-Custodial Cryptocurrency Wallets (Step 4)
*Used to fund server rentals and domain purchases without bank accounts or credit cards.*

| Wallet | Official URL | Best For | Key Features |
| :--- | :--- | :--- | :--- |
| **TronLink** | [tronlink.org](https://tronlink.org) | **USDT (TRC-20)** | Near-instant transaction speeds and ultra-low network gas fees ($1–$2). Non-custodial, no KYC. |
| **Exodus** | [exodus.com](https://exodus.com) | Multi-Chain (BTC, USDT, ETH) | Beautiful desktop & mobile interface, built-in non-custodial exchange, 12-word recovery phrase. |
| **Trust Wallet** | [trustwallet.com](https://trustwallet.com) | Mobile Multi-Chain | Widely supported mobile wallet, non-custodial, open-source core. |

---

### Category 6: Encrypted Off-Site Backup Storage (Step 5)
*For automated hourly encrypted database dumps (`.tar.gz.gpg`).*

| Platform | Official URL | Pricing | Protocol |
| :--- | :--- | :--- | :--- |
| **Backblaze B2** | [backblaze.com/b2](https://backblaze.com/b2) | ~$0.006 / GB / month | S3-compatible, ultra-low cost, high durability. |
| **Wasabi** | [wasabi.com](https://wasabi.com) | ~$0.0069 / GB / month | S3-compatible, zero egress fees, fast read/write speeds. |

---

## 3. Account Setup Checklist

- [ ] **Account 1**: Proton Mail account created (e.g. `platform-ops@proton.me`).
- [ ] **Account 2**: Non-custodial wallet set up with USDT (TRC-20) or BTC.
- [ ] **Account 3**: Njalla or Porkbun account created (using Proton Mail).
- [ ] **Account 4**: PQ.Hosting or AlexHost account created (using Proton Mail).
- [ ] **Account 5**: Cloudflare account created (using Proton Mail).
- [ ] **Account 6**: Backblaze B2 or Wasabi account for automated backups.
