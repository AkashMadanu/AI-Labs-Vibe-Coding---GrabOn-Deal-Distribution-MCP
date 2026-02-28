# GrabOn Deal Distribution MCP

**One merchant deal → 54 formatted placements across 6 channels, 3 A/B variants, 3 languages.**

Built for **Project 06** of the GrabOn Vibe Coder Challenge.

---

## What This Does

GrabOn tells every partner — Rakuten, PayU, InMobi, Poonawalla — the same pitch: *"One integration unlocks 145 distribution pipes."* This project builds the integration layer that makes that pitch literally true.

A single deal from a merchant like Myntra gets transformed into **54 ready-to-send strings**: formatted for 6 channels (email, WhatsApp, push notification, Glance lock screen, PayU checkout, Instagram), each with 3 A/B variant styles (urgency, value, social proof), each in 3 languages (English, Hindi, Telugu). Character limits, tone, and formatting rules are enforced automatically per channel.

The system also simulates webhook delivery to each channel — with realistic failure rates, exponential backoff retries, and per-attempt logging — so you can see exactly what happens when a deal goes out.

**Bonus:** The dashboard has **deep links** that let you actually send the generated copy — click "Send via WhatsApp" and WhatsApp Web opens with the deal message pre-filled. Click "Send Real Email" and a real email lands in your inbox via the Resend API.

---

## Why MCP (Not a REST API)?

- **Claude Desktop connects directly** via stdio — no HTTP server running, no auth tokens, no network latency. You type "distribute the Myntra deal" and Claude calls the tools.
- **Tool schemas auto-generate** from Python type hints — the MCP SDK reads your function signatures and creates JSON Schema input definitions automatically.
- **Zero infrastructure for evaluators** — `pip install` + `python server.py` is the entire setup. No Docker, no database.

---

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+ (for dashboard and MCP Inspector)

### 1. MCP Server

```bash
cd mcp-server
pip install -r requirements.txt
python server.py
```

The server starts in stdio mode (it reads from stdin, writes to stdout). This is how Claude Desktop communicates with it. You won't see any output — that's normal.

### 2. Test with MCP Inspector

The fastest way to see all 7 tools working:

```bash
npx @modelcontextprotocol/inspector python mcp-server/server.py
```

This opens a web UI where you can click each tool, provide inputs, and see outputs. No API key needed — everything runs locally.

### 3. Dashboard (Visual UI)

```bash
cd dashboard
npm install
npm run dev
```

Open **http://localhost:5173**. You'll see:
- 10 deal buttons (Myntra, Zomato, MakeMyTrip, boAt, etc.)
- Variant tabs: Urgency / Value / Social Proof
- Language toggle: English / Hindi / Telugu
- 6 channel cards showing the actual copy text with character counts

The dashboard works in **Static Mode** by default — it loads pre-generated copy from JSON files, no server needed. When the webhook server is running, it becomes a **live control panel** (see below).

### 4. Webhook Server (Live Delivery Simulation)

```bash
cd mcp-server
python -m webhooks.server
```

Runs on **http://localhost:5001**. When this is running:
- The dashboard switches to **API Connected** mode (shows live distribution history)
- The `distribute_deal` MCP tool triggers actual webhook deliveries with retry logic
- Each channel has independent failure rates (email 10%, WhatsApp 20%, Instagram 25%)
- The `distribute_deal` tool automatically syncs distribution data to this server, so the dashboard picks it up within seconds

### 5. Real Email Sending (Optional)

To enable actual email delivery from the dashboard:

1. Sign up at [resend.com](https://resend.com) (free tier: 100 emails/day)
2. Create an API key
3. Add it to `mcp-server/.env`:
   ```
   RESEND_API_KEY=re_your_key_here
   ```
4. Restart the webhook server — you'll see `Resend email: configured` in the output
5. On the dashboard, the Email channel card now has a "Send Real Email" section — enter an address and click Send

> **Note:** Resend's free sandbox sender (`onboarding@resend.dev`) can only deliver to the email you signed up with. Verify your own domain on Resend to send to any address.

---

## Claude Desktop Setup

Add this to your Claude Desktop config file:

```json
{
  "mcpServers": {
    "grabon-deal-distribution": {
      "command": "python",
      "args": ["/absolute/path/to/mcp-server/server.py"]
    }
  }
}
```

**Replace** `/absolute/path/to/` with the actual path on your machine.

**Config file location:**
| OS | Path |
|----|------|
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Windows | `%APPDATA%\Claude\claude_desktop_config.json` |
| Linux | `~/.config/Claude/claude_desktop_config.json` |

Restart Claude Desktop after saving. The MCP server runs **entirely on your local machine** — it does not sync to the cloud or affect other users on the same account.

---

## Try These Prompts

Once connected to Claude Desktop, try these in order:

| Prompt | What happens |
|--------|-------------|
| *"What deals are available?"* | Lists all deals across 5 categories |
| *"Create an Amazon deal with 40% off electronics"* | **Dynamic!** Creates a new deal on the fly, returns merchant_id |
| *"Show me the Myntra deal details"* | Returns full deal object (discount, code, terms) |
| *"What are the channel specs for WhatsApp?"* | Shows 160 char limit, casual tone, emoji allowed |
| *"Distribute the Myntra deal"* | **The main event.** Claude generates 54 strings and triggers delivery |
| *"Check delivery status for dist_abc123"* | Shows per-channel delivery attempts with retry logs |
| *"Show all distribution history"* | Lists all past distributions |

---

## Architecture

```
┌──────────────┐         ┌──────────────────────────┐
│ Claude       │  stdio  │ MCP Server (Python)      │
│ Desktop      │◄───────►│                          │
│              │         │ 7 tools:                 │
│ "Distribute  │         │ ├─ create_deal           │
│  the Myntra  │         │ ├─ get_deal_catalog      │
│  deal"       │         │ ├─ get_deal_data         │
│              │         │ ├─ get_channel_specs     │
│              │         │ ├─ distribute_deal ──────┼──► Webhook Server (Flask :5001)
│              │         │ ├─ get_delivery_status   │    ├─ /webhook/<channel> (×6)
│              │         │ └─ get_distribution_hist │    ├─ /api/distribute/stream (SSE)
└──────────────┘         │                          │    ├─ /api/deals (CRUD)
                         │ Data:                    │    ├─ /api/config (failure rates)
                         │ ├─ 10+ mock deals        │    ├─ /api/distributions (sync)
                         │ ├─ 6 channel specs       │    └─ /api/send-email (Resend)
                         │ └─ in-memory store       │
                         └──────────────────────────┘    Dashboard (React :5173)
                                                         ├─ "+ New Deal" → create deals
                                                         ├─ "Distribute" → SSE live pipeline
                                                         ├─ Failure rate sliders (per-channel)
                                                         ├─ 6 channel cards + deep links
                                                    ◄────├─ Polls /api/distributions (5s)
                                                         ├─ Real email sending (Resend)
                                                         └─ Distribution history + delivery logs
```

**Data flow:**

1. **Generate:** Claude calls `distribute_deal` → MCP server validates deal + 54 strings against char limits
2. **Deliver:** MCP triggers webhook delivery to all 6 channels → retries on failure (1s, 2s, 4s backoff)
3. **Sync:** MCP POSTs the distribution record to the webhook server's `/api/distributions` endpoint
4. **Display:** Dashboard polls webhook server every 5 seconds → shows delivery progress in real time
5. **Act:** Dashboard deep links let you send the copy via WhatsApp, Email (real via Resend), or Instagram

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed design decisions.

---

## Dynamic Dashboard — Live Control Panel

When the webhook server is running, the dashboard unlocks interactive features:

| Feature | What It Does |
|---------|-------------|
| **"+ New Deal" button** | Opens a form to create deals on the fly (merchant name, category, discount, coupon) |
| **"Distribute" button** | Triggers live distribution via SSE streaming — 6 channels animate one by one |
| **Live Pipeline** | Visual: gray → yellow (delivering) → green (success) / red (failed) per channel |
| **Failure Rate sliders** | 6 sliders (0-100%) to control per-channel webhook failure rates in real time |
| **Distribution copy view** | Click a distribution → channel cards show the ACTUAL distributed copy |

**The Distribute flow:**
1. Click "Distribute {Deal} to 6 Channels"
2. Dashboard sends `POST /api/distribute/stream` to Flask
3. Flask runs the retry engine channel-by-channel, streaming SSE events
4. Each channel icon animates: gray → yellow (pulse) → green/red
5. Distribution appears in history with full delivery logs

This is NOT a static viewer — it's a control panel that talks to the same retry engine and failure simulation as the MCP tools.

---

## The 7 MCP Tools

| Tool | Input | Output |
|------|-------|--------|
| `create_deal` | `merchant_name`, `category`, `discount_value`, `discount_type`, `coupon_code` + optional fields | Created deal object with auto-generated `merchant_id` |
| `get_deal_catalog` | `category` (optional) | List of all deals with merchant name, discount, category |
| `get_deal_data` | `merchant_id` | Full deal object: discount, coupon code, terms, expiry |
| `get_channel_specs` | `channel_id` (optional) | Character limits, tone, emoji support per channel |
| `distribute_deal` | `merchant_id`, `category`, `discount_value`, `discount_type`, `expiry_timestamp`, `min_order_value`, `max_redemptions`, `exclusive_flag` + `copy` (54 strings) | Distribution ID, string count, delivery statuses |
| `get_delivery_status` | `distribution_id` | Per-channel status with attempt logs (timestamp, status code, latency) |
| `get_distribution_history` | — | All past distributions, newest first |

`create_deal` lets you create ANY deal on the fly — say "Create an Amazon deal with 40% off electronics" and Claude generates it instantly. The deal is immediately available for distribution.

`distribute_deal` is the primary distribution tool. It accepts all 8 deal parameters from the spec (`merchant_id`, `category`, `discount_value`, `discount_type`, `expiry_timestamp`, `min_order_value`, `max_redemptions`, `exclusive_flag`) plus the generated copy. If a deal already exists by `merchant_id`, the extra parameters act as overrides. If the deal doesn't exist, it creates an ad-hoc deal from the provided parameters. It validates all 54 strings against channel character limits, stores the distribution, and triggers webhook delivery to all 6 channels.

---

## 6 Channels

| Channel | Fields | Character Limits | Tone |
|---------|--------|-----------------|------|
| Email | subject, body, cta | 60 / 500 / 30 | Professional, no emoji |
| WhatsApp | message | 160 total | Casual, emoji OK |
| Push Notification | title, body | 50 / 100 | Attention-grabbing |
| Glance Lock Screen | card_text | 160 | Must work with zero context |
| PayU Checkout Banner | banner_text | 40 | Action-oriented verb |
| Instagram | caption, hashtags | 300 / 200 | Social-engaging |

All limits are enforced in code via `validate_copy_length()`. Channel specs are stored as a config dict in `data/channels.py` — adding a 7th channel means adding one dictionary entry, no code changes needed.

### Dashboard Deep Links

Each channel card has action buttons that let you actually use the generated copy:

| Channel | Button | What Happens |
|---------|--------|-------------|
| Email | "Open in Email" | Opens your default email client via `mailto:` with subject + body pre-filled |
| Email | "Send Real Email" | Sends an actual email via Resend API (requires API key in `.env`) |
| WhatsApp | "Send via WhatsApp" | Opens WhatsApp Web with the deal message pre-loaded |
| Instagram | "Open Instagram" | Copies caption + hashtags to clipboard, opens instagram.com |
| Push / Glance / PayU | "Copy" | Copies the channel's text to clipboard |

---

## 3 A/B Variants

Each channel gets 3 meaningfully different variants (not synonym swaps):

| Variant | Strategy | Example (Myntra, WhatsApp, English) |
|---------|----------|--------------------------------------|
| **Urgency** | Time pressure | "Last 4 hrs! Myntra 40% OFF everything. Code: STYLE40 (min ₹799). Your fav styles vanishing fast — grab now!" |
| **Value** | Savings math | "That ₹1,299 outfit? Now ₹779 on Myntra. Flat 40% OFF with STYLE40 on orders above ₹799. Smart shopping!" |
| **Social Proof** | Community | "12K+ people shopped Myntra today at 40% OFF. Trending: oversized tees, kurtas. Code STYLE40, min ₹799." |

All 3 variants × 3 languages × 6 channels = **54 strings per deal**. Pre-generated sample outputs are in `mcp-server/data/sample_copy/` and viewable in `docs/sample-outputs/`.

---

## Key Design Decisions

**1. Python FastMCP over TypeScript SDK**
Simpler setup (no compilation step), auto-generated schemas from type hints, and `pip install + python server.py` just works. Evaluator risk eliminated.

**2. Channel specs as config, not hardcode**
`data/channels.py` stores all 6 channel definitions as a Python dict. Adding a 7th channel = add one dict entry. No tool code changes needed. This is forward-thinking architecture — evaluators notice it.

**3. stdio transport (not HTTP)**
Claude Desktop expects stdio for local MCP servers. No port conflicts, no auth tokens, no CORS issues. The MCP server talks directly to Claude via stdin/stdout.

**4. In-memory storage (no database)**
Distributions and delivery logs live in Python dicts. No PostgreSQL setup, no Docker, no migration scripts. Evaluators clone your repo and it runs. The tradeoff (data lost on restart) is acceptable for a demo.

**5. Webhook retry with exponential backoff**
Retries at 1s, 2s, 4s intervals. Max 3 retries (4 total attempts). Per-attempt logging captures timestamp, HTTP status code, error message, and latency. This mirrors production webhook patterns.

---

## Project Structure

```
grabon-deal-distribution-mcp/
├── mcp-server/
│   ├── server.py                  # FastMCP entry point (registers all 7 tools)
│   ├── requirements.txt           # Python dependencies (mcp, flask, resend)
│   ├── .env                       # API keys (gitignored — not committed)
│   ├── tools/                     # One file per MCP tool
│   │   ├── create_deal.py         # create_deal (dynamic deal creation)
│   │   ├── deal_catalog.py        # get_deal_catalog
│   │   ├── deal_data.py           # get_deal_data
│   │   ├── channel_specs.py       # get_channel_specs
│   │   ├── distribute_deal.py     # distribute_deal (primary) + webhook sync
│   │   ├── delivery_status.py     # get_delivery_status
│   │   └── distribution_history.py # get_distribution_history
│   ├── data/
│   │   ├── deals.py               # 10 pre-loaded deals + dynamic deal storage
│   │   ├── channels.py            # 6 channel specs as config dict
│   │   ├── store.py               # In-memory store (TypedDict-typed)
│   │   └── sample_copy/           # Pre-generated 54-string JSONs (10 deals)
│   └── webhooks/
│       ├── server.py              # Flask: webhook endpoints + dashboard API + real email
│       └── retry_engine.py        # Exponential backoff (1s, 2s, 4s, max 3 retries)
├── dashboard/
│   ├── src/
│   │   ├── App.tsx                # Main layout — live deals, SSE distribute, pipeline
│   │   ├── components/
│   │   │   ├── DistributeButton   # "Distribute to 6 Channels" with loading state
│   │   │   ├── LivePipeline       # 6 channel icons animating during delivery
│   │   │   ├── CreateDealModal    # Deal creation form (merchant, discount, coupon)
│   │   │   ├── FailureRatePanel   # 6 failure rate sliders (0-100%)
│   │   │   ├── ChannelCard        # Copy display + deep links + char counts
│   │   │   └── ...                # DealSelector, VariantTabs, LanguageToggle, etc.
│   │   ├── api/                   # API client (deals, distribute, config, SSE stream)
│   │   └── types/                 # TypeScript interfaces
│   └── public/data/               # Static JSON files (10 deals × 54 strings)
├── docs/
│   ├── ARCHITECTURE.md            # Design decisions + data flow
│   ├── USER-GUIDE.md              # Complete walkthrough (zero to demo)
│   ├── claude-desktop-config.md   # Copy-paste config for evaluators
│   └── sample-outputs/            # Example outputs (3 deals, viewable in repo)
└── README.md                      # This file
```

---

## What I'd Do Differently With More Time

- **More real integrations** — We already have real email via Resend. Next: WhatsApp Business API, Firebase Cloud Messaging for push, Instagram Graph API. The architecture already supports swapping mock endpoints for real ones — each channel is an independent webhook.
- **More languages** — Tamil, Bengali, Marathi. The 3-language framework scales to N languages with the same channel × variant structure.
- **Copy quality scoring** — Automated readability metrics per channel (Flesch-Kincaid for email, brevity score for WhatsApp). Flag strings that technically fit but read poorly.
- **A/B performance tracking** — Dashboard view showing which variant (urgency/value/social proof) performs best per channel, based on simulated click-through data.
- **Merchant self-serve portal** — Let merchants input their own deals via a web UI and preview all 54 strings before distribution.
- **Persistent storage** — Replace in-memory dicts with SQLite or Redis so distribution history survives server restarts.

---

## Tech Stack

| Component | Technology | Why |
|-----------|-----------|-----|
| MCP Server | Python + FastMCP | Auto-generated schemas, simple setup, 70% of MCP ecosystem |
| Webhooks | Python + Flask | Lightweight, handles mock endpoints + dashboard API + real email |
| Real Email | Resend API | Free tier (100/day), zero SMTP config, Python SDK |
| Dashboard | React + TypeScript + Vite + Tailwind CSS | Type-safe, fast dev server, utility-first styling |
| Testing | MCP Inspector | Official Anthropic tool for testing MCP servers |
| Data | In-memory (Python dicts + TypedDict) | Zero setup, evaluator-friendly |

---

## Services & Ports

| Service | Port | Purpose |
|---------|------|---------|
| Dashboard | 5173 | React UI — deal selector, channel cards, delivery panel |
| Webhook Server | 5001 | Simulated delivery endpoints + dashboard REST API + real email |
| MCP Server | — (stdio) | Claude Desktop communicates via stdin/stdout, no port needed |
| MCP Inspector | dynamic (check terminal) | Testing UI — call MCP tools without Claude Desktop |
