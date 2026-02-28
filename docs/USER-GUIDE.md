# How to Use GrabOn Deal Distribution MCP — Complete Walkthrough

This guide assumes you have **zero experience** with MCP, Python servers, or React dashboards. It explains everything from scratch — what each piece is, why you need it, what you'll see on screen, and how to interact with every element.

---

## Table of Contents

1. [What Is This Project?](#1-what-is-this-project)
2. [The 3 Pieces You Need to Know](#2-the-3-pieces-you-need-to-know)
3. [Step-by-Step: Setting Everything Up](#3-step-by-step-setting-everything-up)
4. [The Dashboard — Every Element Explained](#4-the-dashboard--every-element-explained)
5. [Connecting to Claude Desktop](#5-connecting-to-claude-desktop)
6. [Testing with MCP Inspector](#6-testing-with-mcp-inspector)
7. [The Full Demo Flow (Start to Finish)](#7-the-full-demo-flow-start-to-finish)
8. [Troubleshooting Common Problems](#8-troubleshooting-common-problems)

---

## 1. What Is This Project?

### The Problem It Solves

Imagine you work at GrabOn and a merchant like Myntra gives you a deal: **"40% off, code STYLE40, minimum order Rs.799."**

Now you need to send this deal to 6 different places:
- An **email** to subscribers
- A **WhatsApp** message
- A **push notification** on phones
- A **Glance lock screen** card (the ads you see on your phone's lock screen)
- A **PayU checkout banner** (the deal you see when paying online)
- An **Instagram** post

But here's the catch — each place has different rules:
- Email subjects can be max 60 characters. Email body can be 500.
- WhatsApp messages can only be 160 characters total.
- PayU checkout banner? Only 40 characters. That's about 7-8 words.
- Instagram allows 300 characters for caption + 200 for hashtags.

And for each of these 6 channels, you want to test 3 different styles:
- **Urgency style:** "Last 4 hours! Grab it now!"
- **Value style:** "Save Rs.520 on your next order"
- **Social Proof style:** "12,000 people already bought this today"

And you want all of this in 3 languages: **English, Hindi, and Telugu.**

**6 channels x 3 styles x 3 languages = 54 different text strings.** For ONE deal.

Doing this manually would take 6-10 hours per deal. GrabOn has 3,500+ deals per year. It's impossible.

### What This Project Does

This project builds an **automated pipeline** that:
1. Takes one deal as input (e.g., "Myntra 40% off")
2. Generates all 54 formatted text strings (respecting each channel's character limits and tone)
3. Validates every string against the rules (too long? rejected.)
4. Delivers them to each channel via webhooks (with retry logic if delivery fails)
5. Shows everything on a visual dashboard

### What is MCP?

MCP stands for **Model Context Protocol**. Think of it like this:

- You know how you can install apps on your phone that give your phone new abilities? (Camera app lets it take photos, Maps app lets it navigate)
- MCP is the same concept, but for **Claude** (the AI). MCP servers are like "apps" for Claude that give it new abilities.

Our MCP server gives Claude 7 abilities (called "tools"):
1. **Create a new deal** (dynamic — any merchant, any category)
2. Browse available deals
3. Get details of a specific deal
4. See channel rules (character limits, tone, etc.)
5. **Distribute a deal** (the main one — validates and delivers all 54 strings)
6. Check delivery status
7. See distribution history

When you connect this MCP server to Claude Desktop, you can literally type **"Distribute the Myntra deal"** in plain English, and Claude will use these tools to do all the work.

---

## 2. The 3 Pieces You Need to Know

This project has 3 separate pieces that run independently. Think of them as 3 different apps.

```
┌─────────────────────┐
│  PIECE 1:           │    You don't see this on screen.
│  MCP Server         │    It runs silently in a terminal.
│  (Python)           │    Claude Desktop talks to it.
│                     │    This is the "brain."
└────────┬────────────┘
         │
         │ sends deal copy to...
         ▼
┌─────────────────────┐
│  PIECE 2:           │    Also runs in a terminal.
│  Webhook Server     │    Simulates delivery to channels.
│  (Python + Flask)   │    Has an API the dashboard reads.
│  localhost:5001     │    Also serves data to dashboard.
└────────┬────────────┘
         │
         │ dashboard reads from...
         ▼
┌─────────────────────┐
│  PIECE 3:           │    THIS is what you see in the browser.
│  Dashboard          │    Open http://localhost:5173
│  (React)            │    Shows deals, copy, delivery status.
│  localhost:5173     │    Works even without the other 2!
└─────────────────────┘
```

### Do I need all 3 running?

| What you want to do | What needs to be running |
|---|---|
| Just see the dashboard with pre-made copy | Dashboard only (Piece 3) |
| See live delivery status with retries | Dashboard + Webhook Server (Pieces 2 + 3) |
| Have Claude generate and distribute deals | All 3 pieces |
| Test MCP tools without Claude Desktop | MCP Inspector (replaces Piece 1) |

**The dashboard works on its own.** It has pre-generated copy for all 10 deals saved as JSON files. You can browse deals, switch variants, switch languages — all without any server running. This is called **"Static Mode."**

When the Webhook Server is also running, the dashboard upgrades to **"API Connected"** mode and shows live delivery data with retry logs.

---

## 3. Step-by-Step: Setting Everything Up

### Prerequisites (install these first)

You need two things installed on your computer:

1. **Python 3.10 or higher**
   - Check: Open a terminal, type `python --version`
   - You should see something like `Python 3.11.5`
   - If not installed: Download from https://www.python.org/downloads/

2. **Node.js 18 or higher**
   - Check: Open a terminal, type `node --version`
   - You should see something like `v20.10.0`
   - If not installed: Download from https://nodejs.org/

### Step 1: Open a Terminal

On Windows: Press `Win + R`, type `cmd`, press Enter. Or open "Terminal" from Start menu.

Navigate to the project folder:
```bash
cd d:\Edu\Vibe
```

### Step 2: Install Python Dependencies

```bash
cd mcp-server
pip install -r requirements.txt
```

**What this does:** Installs 4 Python packages:
- `mcp` — The framework that lets us build MCP servers
- `flask` — A web framework for the webhook server
- `flask-cors` — Lets the dashboard talk to the webhook server (browsers block cross-port requests by default)
- `resend` — Python SDK for sending real emails via Resend API (optional feature)

**What you'll see:** A bunch of lines downloading packages. When it's done, you'll see "Successfully installed..."

### Step 3: Install Dashboard Dependencies

Open a **new terminal window** (keep the first one open) and run:
```bash
cd d:\Edu\Vibe\dashboard
npm install
```

**What this does:** Downloads all the JavaScript libraries the dashboard needs (React, TypeScript, Tailwind CSS, Vite).

**What you'll see:** A progress bar, then "added 200+ packages." This creates a `node_modules` folder (it's big, ~200MB — that's normal).

### Step 4: Start the Dashboard

In the same terminal:
```bash
npm run dev
```

**What you'll see:**
```
  VITE v7.3.1  ready in 500ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
```

Now open your browser and go to **http://localhost:5173**

You should see the dashboard! It's working in **Static Mode** — showing pre-generated copy for all 10 deals. (You'll see a gray "Static Mode" badge in the top-right corner.)

### Step 5: Start the Webhook Server (Optional — for live delivery data)

Open **another new terminal** and run:
```bash
cd d:\Edu\Vibe\mcp-server
python -m webhooks.server
```

**What you'll see:**
```
Webhook simulation server starting on http://localhost:5001
Failure rates: {"email": 0.1, "whatsapp": 0.2, ...}
Resend email: configured          ← (or "NOT configured" if no API key)
 * Running on http://127.0.0.1:5001
```

If you see `Resend email: configured`, the "Send Real Email" feature on the Email card will work.

If you see `Resend email: NOT configured`, you can still use all other features — real email sending is optional.

**To enable real email:** Create a file `mcp-server/.env` with:
```
RESEND_API_KEY=re_your_key_here
```
Sign up at [resend.com](https://resend.com) (free, takes 30 seconds) to get a key.

Now go back to your browser and refresh the dashboard. The badge in the top-right should change from "Static Mode" to a green **"API Connected"** badge. The bottom section (Distribution History + Delivery Details) will now work with live data.

### Step 6: Start the MCP Server (Only needed for Claude Desktop)

Open **yet another terminal** and run:
```bash
cd d:\Edu\Vibe\mcp-server
python server.py
```

**What you'll see:** Nothing. Literally a blank line. **This is correct!** The MCP server communicates via stdin/stdout (standard input/output), not via a web page. It's waiting silently for Claude Desktop to connect to it.

Press `Ctrl+C` to stop it when done. (You'll configure Claude Desktop to run it automatically later.)

---

## 4. The Dashboard — Every Element Explained

Open **http://localhost:5173** in your browser. Here's everything you see, from top to bottom:

### 4.1 Header Bar (Top of the page)

```
┌──────────────────────────────────────────────────────────────────┐
│  GrabOn Deal Distribution                          [Static Mode] │
│  1 deal → 54 placements (6 channels × 3 variants × 3 languages) │
└──────────────────────────────────────────────────────────────────┘
```

**What it shows:**
- Project title on the left
- Status badge on the right:
  - Gray **"Static Mode"** = Dashboard is running alone (pre-loaded data only)
  - Green **"API Connected"** = Webhook server is running and dashboard is getting live data

**What to do with it:** Nothing to click here. It's informational. But the status badge tells you whether you need to start the webhook server.

### 4.2 Deal Selector (Row of buttons)

```
[Myntra fashion 40%] [AJIO fashion ₹500] [Zomato food 60%] [Swiggy food ₹150] ...
```

**What it shows:** 10 clickable buttons, one for each merchant deal. Each button shows:
- Merchant name (e.g., "Myntra")
- Category badge with color (e.g., "fashion" in pink)
- Discount amount (e.g., "40%" or "₹500")

**Category colors:**
| Category | Color |
|---|---|
| fashion | Pink |
| food | Orange |
| travel | Blue |
| electronics | Purple |
| health | Green |

**What to do with it:**
- **Click any deal** to load that merchant's copy across all channels
- The selected deal turns **black with white text**
- Unselected deals are white with gray borders
- When you click a new deal, all 6 channel cards below update instantly

**The 10 deals available:**

| # | Name | Category | Discount | Coupon Code |
|---|---|---|---|---|
| 1 | Myntra | Fashion | 40% off | STYLE40 |
| 2 | AJIO | Fashion | Flat ₹500 off | AJIO500 |
| 3 | Zomato | Food | 60% off | ZOMATO60 |
| 4 | Swiggy | Food | Flat ₹150 off | SWIGGY150 |
| 5 | MakeMyTrip | Travel | Flat ₹2,400 off | MMTGO |
| 6 | Goibibo | Travel | 25% off | GOHOTEL25 |
| 7 | boAt | Electronics | 30% off | BOAT30 |
| 8 | Croma | Electronics | Flat ₹3,000 off | CROMA3K |
| 9 | Nykaa | Health | 20% off | NYKAA20 |
| 10 | PharmEasy | Health | 25% off | PHARM25 |

### 4.3 Variant Tabs (Left side of controls row)

```
[Urgency]  [Value]  [Social Proof]
```

**What it shows:** 3 tabs for the 3 A/B testing styles. These represent 3 fundamentally different marketing approaches.

**What each variant means:**

| Variant | Strategy | Example |
|---|---|---|
| **Urgency** | Create time pressure | "Last 4 hrs! 40% OFF everything. Grab now!" |
| **Value** | Show the savings math | "That ₹1,299 outfit? Now ₹779. Flat 40% OFF." |
| **Social Proof** | Show what others are doing | "12K+ people shopped today at 40% OFF." |

**Tab colors when active:**
- Urgency = Red background
- Value = Green background
- Social Proof = Blue background

**What to do with it:**
- **Click any tab** to switch all 6 channel cards to show that variant's copy
- This is how you compare: "Does the urgency version work better for WhatsApp? Does the value version fit the PayU 40-char limit better?"
- The idea is that in a real scenario, you'd A/B test all 3 variants to see which gets more clicks

### 4.4 Language Toggle (Right side of controls row)

```
[English]  [Hindi]  [Telugu]
```

**What it shows:** 3 language buttons.

**What to do with it:**
- **Click any language** to switch all 6 channel cards to that language
- English is the default
- Hindi and Telugu are **culturally adapted** — they are NOT Google Translate outputs. They use local idioms and phrasing that native speakers would actually use.
- Example (WhatsApp, Urgency variant):
  - English: "Last 4 hrs! Myntra 40% OFF everything. Code: STYLE40..."
  - Hindi: "बस 4 घंटे बचे! Myntra पर 40% छूट। कोड: STYLE40..."
  - Telugu: "కేవలం 4 గంటలే! Myntra లో 40% తగ్గింపు..."

**The active language** has a black background with white text. Inactive ones are gray.

### 4.5 Stats Bar (Below controls)

```
┌──────────────────────────────────────────────────────────────────┐
│  Myntra  |  6/6 channels  |  9 fields  |  1,847 chars total  |  54 strings per deal × 10 deals = 540 total │
└──────────────────────────────────────────────────────────────────┘
```

**What it shows:** Quick summary numbers for what you're currently viewing:
- **Deal name** — Which deal is selected
- **X/6 channels** — How many channels have copy loaded (should always be 6/6)
- **N fields** — Total number of text fields across all channels (e.g., email has 3 fields: subject, body, CTA)
- **N chars total** — Sum of all characters across all fields
- **54 × 10 = 540** — Reminder of the total scale (54 strings per deal, 10 deals)

**What to do with it:** Nothing to click. It's a quick health check — if it says "4/6 channels" instead of "6/6", something's missing.

### 4.6 Channel Cards (The Main Grid — 6 Cards)

This is the most important part of the dashboard. You see 6 cards arranged in a grid (3 columns on a wide screen, 2 on tablet, 1 on phone).

Each card represents one distribution channel. Here's what a single card looks like:

```
┌─────────────────────────────────────────┐
│  📧 Email                          🟢   │  ← channel icon + name + delivery status dot
│─────────────────────────────────────────│
│  SUBJECT                        47/60   │  ← field name + character count
│  ┌─────────────────────────────────┐    │
│  │ Last chance! Myntra 40% OFF —  │    │  ← the actual copy text
│  │ Use code STYLE40 today         │    │
│  └─────────────────────────────────┘    │
│                                         │
│  BODY                          312/500  │
│  ┌─────────────────────────────────┐    │
│  │ Dear Shopper,                  │    │
│  │ Myntra's biggest sale ends...  │    │
│  └─────────────────────────────────┘    │
│                                         │
│  CTA                            18/30   │
│  ┌─────────────────────────────────┐    │
│  │ Shop 40% OFF Now              │    │
│  └─────────────────────────────────┘    │
│─────────────────────────────────────────│
│  No emoji  |  professional              │  ← emoji support + tone
└─────────────────────────────────────────┘
```

**Understanding each part:**

**Channel icon + name** (top-left of card):
| Icon | Channel |
|---|---|
| 📧 | Email |
| 💬 | WhatsApp |
| 🔔 | Push Notification |
| 📱 | Glance Lock Screen |
| 💳 | PayU Checkout Banner |
| 📸 | Instagram |

**Delivery status dot** (top-right of card):
- 🟢 Green = Delivered successfully
- 🔴 Red = All retries failed
- 🟡 Amber (pulsing/animated) = Currently retrying
- ⚪ Gray = Pending / not attempted yet
- This dot only appears when you've selected a distribution from the history panel (bottom section)

**Field names** (e.g., SUBJECT, BODY, CTA):
- Each channel has different fields:
  - **Email:** subject (60 chars), body (500 chars), cta (30 chars)
  - **WhatsApp:** message (160 chars)
  - **Push Notification:** title (50 chars), body (100 chars)
  - **Glance Lock Screen:** card_text (160 chars)
  - **PayU Checkout Banner:** banner_text (40 chars)
  - **Instagram:** caption (300 chars), hashtags (200 chars)

**Character counter** (top-right of each field):
- Shows `current/maximum` (e.g., "47/60")
- **Gray text** = Safely within limit
- **Amber text** = Getting close (above 85% of limit) — a warning
- **Red text + "OVER" badge** = Exceeded the limit — this is a problem!

**Copy text** (the gray box):
- This is the actual marketing text that would be sent to this channel
- Changes when you switch deal, variant, or language
- This is what Claude generates (or what we've pre-generated for the demo)

**Footer** (bottom of card):
- Shows whether this channel supports emoji: "Emoji ✓" (yellow badge) or "No emoji" (gray badge)
- Shows the tone: "professional", "casual-conversational", "attention-grabbing", "zero-context-compelling", "action-oriented", "social-engaging"
- **"Copy" button** — Copies all text from this card to your clipboard
- **Deep link button** (channel-specific) — Lets you actually send the copy:

| Channel | Button | What Happens When You Click |
|---|---|---|
| Email | "Open in Email" | Opens your default email app (Outlook, Gmail, etc.) with subject + body pre-filled |
| WhatsApp | "Send via WhatsApp" | Opens WhatsApp Web with the deal message ready to send |
| Instagram | "Open Instagram" | Copies caption + hashtags to clipboard, then opens Instagram in a new tab |
| Push / Glance / PayU | "Copy" | Copies the text to clipboard (no deep link for these) |

**Send Real Email section** (Email card only):
- Below the action buttons, the Email card has a special blue section labeled "Send Real Email"
- Enter a recipient email address and click "Send"
- This sends an **actual email** using the Resend API — not a simulation!
- The button shows: "Send" → "Sending..." → "Sent!" (green) or "Failed" (red)
- **Requires:** Resend API key configured in `mcp-server/.env` and webhook server running
- **Free tier limit:** Resend's sandbox sender can only deliver to the email you signed up with

**What to do with it:**
- Read and compare copy across channels — notice how the same deal sounds different in each channel
- Check character counts — are any fields over limit?
- Switch variants (top tabs) to see how urgency vs. value vs. social proof changes the copy
- Switch languages to see English vs. Hindi vs. Telugu versions
- Click "Send via WhatsApp" to see the deal message in WhatsApp Web — impressive in a demo!
- Click "Send Real Email" and enter your email — getting an actual email with deal copy is a wow moment
- If you selected a distribution from the history panel, check the delivery status dots

### 4.7 Distribution History Panel (Bottom-left)

```
┌──────────────────────────────────────┐
│  Distribution History                 │
│──────────────────────────────────────│
│ ▎ Myntra       dist_abc123    [5/6]  │  ← selected (blue left border)
│ ▎ 27/2/2026, 2:30:45 pm             │
│──────────────────────────────────────│
│   Zomato       dist_def456    [6/6]  │  ← not selected
│   27/2/2026, 1:15:22 pm             │
│──────────────────────────────────────│
│   MakeMyTrip   dist_ghi789    [4/6]  │
│   27/2/2026, 12:00:01 pm            │
└──────────────────────────────────────┘
```

**What it shows:** A list of all past deal distributions (every time someone used the MCP server to distribute a deal). Newest at the top.

**Each row shows:**
- **Merchant name** — Which deal was distributed
- **Distribution ID** — A unique identifier (like a receipt number)
- **Fraction badge** — How many channels were delivered successfully out of 6
  - Green badge (e.g., "6/6") = All channels delivered
  - Amber badge (e.g., "4/6") = Some channels failed
- **Timestamp** — When it was distributed (formatted in Indian locale)

**What to do with it:**
- **Click any row** to select it — it gets a blue left border and light blue background
- When you click a row, the **Delivery Details panel** (on the right) updates to show that distribution's delivery logs
- The delivery status dots on the channel cards also update

**When empty:** Shows "No distributions yet. Use the MCP server to distribute a deal." This means no one has used the `distribute_deal` MCP tool yet in this session.

**Auto-refresh:** This panel updates itself every 5 seconds. If someone distributes a deal while you're watching, it appears here automatically.

### 4.8 Delivery Details Panel (Bottom-right)

```
┌───────────────────────────────────────────────────┐
│  Delivery Status                                   │
│───────────────────────────────────────────────────│
│  📧 Email                              delivered   │  ← green badge
│     #1  ✓ 200                    23ms              │  ← attempt 1: success
│───────────────────────────────────────────────────│
│  💬 WhatsApp                           delivered   │
│     #1  ✗ 503  Service unavailable     45ms        │  ← attempt 1: failed
│     #2  ✗ 429  Rate limit exceeded     67ms        │  ← attempt 2: failed
│     #3  ✓ 200                          31ms        │  ← attempt 3: success!
│───────────────────────────────────────────────────│
│  📸 Instagram                          failed      │  ← red badge
│     #1  ✗ 503  Service unavailable     52ms        │
│     #2  ✗ 500  Internal server error   89ms        │
│     #3  ✗ 502  Bad gateway             41ms        │
│     #4  ✗ 429  Rate limit exceeded     55ms        │  ← all 4 attempts failed
│───────────────────────────────────────────────────│
│  4/6 delivered  |  12 total attempts               │  ← summary
└───────────────────────────────────────────────────┘
```

**What it shows:** The detailed delivery log for whichever distribution you clicked in the History panel.

**For each channel:**
- **Channel icon + name** on the left
- **Status badge** on the right:
  - Green "delivered" = At least one attempt succeeded
  - Red "failed" = All attempts failed after retrying
  - Amber "retrying" = Currently in the middle of retry attempts
  - Gray "pending" = Hasn't been attempted yet

**Attempt timeline** (expanded under each channel):
- **#1, #2, #3, #4** = Attempt number
- **✓ or ✗** = Success or failure
- **HTTP status code:**
  - 200 = Success
  - 503 = Service temporarily unavailable
  - 500 = Internal server error
  - 429 = Rate limit exceeded (too many requests)
  - 502 = Bad gateway
- **Latency** = How long the attempt took (in milliseconds)
- **Error message** = What went wrong (only shown for failures)

**Summary bar** at the bottom:
- "X/6 delivered" = How many channels got their copy successfully
- "N total attempts" = Total number of tries across all channels (will be more than 6 if retries happened)

**What to do with it:**
- Click different distributions in the History panel to see their delivery logs
- Look for channels that needed multiple retries — this demonstrates the retry logic
- Instagram (25% failure rate) and WhatsApp (20%) are most likely to show retries
- Glance Lock Screen (5% failure rate) almost always delivers on the first try

**When empty:** Shows "No delivery data yet. Distribute a deal via the MCP server to see delivery statuses."

### 4.9 Dynamic Features (API Connected Mode)

When the webhook server is running, the dashboard unlocks interactive features:

#### "+" New Deal Button (in Deal Selector)

A dashed border button labeled **"+ New Deal"** appears at the start of the deal selector row. Click it to open the Create Deal modal.

**The Create Deal modal has:**
- Merchant name (required)
- Category dropdown: fashion, food, travel, electronics, health
- Discount type toggle: Percentage / Flat (₹)
- Discount value (number)
- Coupon code (auto-uppercased, required)
- Min order value (optional)
- Terms (optional)

Click **Create Deal** → the deal is created via `POST /api/deals` → it immediately appears in the deal selector.

#### "Distribute" Button (green, top-right)

A green gradient button labeled **"Distribute {DealName} to 6 Channels"**. This triggers live delivery via SSE streaming.

**What happens when you click it:**
1. Button turns yellow and pulses ("Distributing...")
2. The **Live Pipeline** panel appears below
3. Each channel icon lights up one by one:
   - **Gray** → waiting
   - **Yellow (pulsing)** → currently delivering
   - **Green** → delivered successfully
   - **Red** → all retries failed
4. Pipeline shows a summary: "3 delivered, 1 failed, 2 pending"
5. When done, the distribution appears in History

**Important:** The deal must have pre-generated copy (sample JSON file) for the Distribute button to work from the dashboard. For deals created via "+ New Deal", the button is disabled — use Claude Desktop to generate and distribute those (say "Distribute the {DealName} deal" and Claude generates all 54 strings automatically).

#### Failure Simulation Panel (bottom-right)

Six sliders, one per channel. Each controls that channel's failure rate from 0% to 100%.

- Drag a slider → the rate updates immediately on the server
- Next distribution uses the new rates
- Color-coded: green (<20%), yellow (20-50%), red (>50%)

**Demo tip:** Crank Instagram to 80%, distribute, and watch the retries happen in the Live Pipeline.

#### Viewing Distribution Copy

When you click a distribution in the History panel, two things happen:
1. The **Delivery Details** panel shows per-channel attempt logs
2. The **Channel Cards** switch from static JSON copy to the ACTUAL distributed copy

A blue banner appears: *"Viewing copy from distribution dist_xxx"* with a link to switch back to static copy.

---

## 5. Connecting to Claude Desktop

This is how you make Claude Desktop able to use your MCP tools. **This setup is 100% local to your computer** — it does NOT affect anyone else on your Claude account.

### Step 1: Find Your Config File

| Your OS | Config file location |
|---|---|
| **Windows** | `%APPDATA%\Claude\claude_desktop_config.json` |
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Linux | `~/.config/Claude/claude_desktop_config.json` |

On Windows, press `Win + R`, type `%APPDATA%\Claude`, and press Enter. You'll see a folder. Look for `claude_desktop_config.json`. If it doesn't exist, create it.

### Step 2: Add Your MCP Server Config

Open `claude_desktop_config.json` in any text editor (Notepad works fine) and put this in it:

```json
{
  "mcpServers": {
    "grabon-deal-distribution": {
      "command": "python",
      "args": ["d:\\Edu\\Vibe\\mcp-server\\server.py"]
    }
  }
}
```

**IMPORTANT:** Replace `d:\\Edu\\Vibe\\mcp-server\\server.py` with the **actual absolute path** to `server.py` on your machine. Use double backslashes `\\` on Windows.

If the file already has other MCP servers configured, just add the `"grabon-deal-distribution"` entry inside the existing `"mcpServers"` object.

### Step 3: Fully Quit and Restart Claude Desktop

**Important:** Closing the window is NOT enough — Claude Desktop keeps running in the system tray. You must fully quit it:

- **Right-click the Claude icon in the system tray** (bottom-right of taskbar, near the clock)
- Click **"Quit"**
- Wait a few seconds, then reopen Claude Desktop

Claude Desktop reads the config file **only at startup**. If you don't fully quit, it won't pick up the changes.

### Step 4: Verify It Works

In Claude Desktop, make sure you're in **Chat** mode (click "Chat" at the top — not "Code" or "Cowork").

1. Click the **"+"** button at the bottom-left of the chat input area
2. Click **"Connectors"** in the menu that appears
3. You should see **"grabon-deal-distribution"** listed with a **blue toggle** (ON)

That's it — the MCP server is connected. You won't see individual tools listed anywhere. The 7 tools work behind the scenes — Claude calls them automatically based on what you type.

If you don't see "grabon-deal-distribution" under Connectors:
- Is the path in the config correct? (Must be absolute path, use forward slashes or double backslashes)
- Did you fully quit Claude Desktop (not just close the window)?
- Is Python installed and accessible from the command line? (`python --version` should work)
- Check the logs at `%APPDATA%\Claude\logs\` for error messages

### Step 5: Talk to Claude

Now you can type natural English and Claude will use the tools behind the scenes:

| What you type | What Claude does |
|---|---|
| "What deals are available?" | Calls `get_deal_catalog` → Shows list of all deals |
| "Create an Amazon deal with 40% off electronics" | Calls `create_deal` → Creates a new deal on the fly, returns merchant_id |
| "Show me the Myntra deal" | Calls `get_deal_data(merchant_id="myntra_001")` → Shows full deal details |
| "What are the WhatsApp specs?" | Calls `get_channel_specs(channel_id="whatsapp")` → Shows 160 char limit, casual tone, emoji allowed |
| "Distribute the Myntra deal" | Calls `distribute_deal` → Claude generates all 54 strings, MCP validates them, triggers webhook delivery |
| "Check delivery for dist_abc123" | Calls `get_delivery_status` → Shows per-channel delivery attempts |
| "Show distribution history" | Calls `get_distribution_history` → Lists all past distributions |

### What "Distribute the Myntra deal" Actually Does (Step by Step)

This is the most important command. Here's exactly what happens behind the scenes:

1. You type "Distribute the Myntra deal" in Claude Desktop
2. Claude calls `get_deal_data("myntra_001")` to get the deal details
3. Claude calls `get_channel_specs()` to learn each channel's rules
4. Claude **generates 54 text strings** using its AI — formatted for each channel, variant, and language
5. Claude calls `distribute_deal` with the merchant ID, deal parameters (category, discount_value, discount_type, etc.), and all 54 strings
6. The MCP server **validates every string** against character limits
   - If any string is too long → returns an error listing which ones failed
   - If all pass → continues
7. The MCP server stores the distribution (assigns a unique ID like `dist_abc123`)
8. The MCP server calls the webhook server to deliver copy to all 6 channels
9. For each channel:
   - If delivery succeeds (HTTP 200) → marked as "delivered"
   - If delivery fails → retry after 1 second, then 2 seconds, then 4 seconds
   - If all 4 attempts fail → marked as "failed"
10. Claude returns the distribution ID and delivery summary to you
11. The dashboard (if open) shows the new distribution in the history panel within 5 seconds

### Is This Safe for My Shared Claude Account?

**Yes, 100% safe.** The MCP server config lives in a file on YOUR computer only. It:
- Does NOT upload anything to the cloud
- Does NOT sync to other devices
- Does NOT affect other people on your Claude account
- Only runs when Claude Desktop is open on YOUR machine
- Only your Claude Desktop session can access these tools

Think of it like installing a browser extension — it only affects your browser, not anyone else's.

---

## 6. Testing with MCP Inspector

MCP Inspector is a testing tool by Anthropic. It lets you call MCP tools **without needing Claude Desktop**. It's like a control panel where you can click buttons to test each tool.

### How to Open It

```bash
npx @modelcontextprotocol/inspector python mcp-server/server.py
```

Run this from the project root (`d:\Edu\Vibe`). It opens a web page in your browser.

**What you'll see:** A page with a sidebar listing your 7 tools. Click any tool to test it.

### Testing Each Tool

**Tool 1: get_deal_catalog**
- Click the tool name in the sidebar
- Optionally enter a category: `fashion`, `food`, `travel`, `electronics`, or `health`
- Click "Run"
- You'll see a list of deals (all 10, or filtered by category)
- Try it with no input (returns all 10), then with `category: "food"` (returns Zomato + Swiggy)

**Tool 2: get_deal_data**
- Click the tool
- Enter `merchant_id`: `myntra_001`
- Click "Run"
- You'll see the full Myntra deal object: discount 40%, code STYLE40, min order ₹799, expiry date, terms
- Try with an invalid ID like `fake_001` — you should get an error: "Deal not found: fake_001"

**Tool 3: get_channel_specs**
- Click the tool
- Leave empty to see ALL 6 channels, or enter `channel_id`: `whatsapp` for just one
- Click "Run"
- You'll see: WhatsApp → message field, 160 chars max, casual-conversational tone, emoji supported

**Tool 4: distribute_deal** (the big one)
- Accepts all 8 deal parameters from the spec: `merchant_id`, `category`, `discount_value`, `discount_type`, `expiry_timestamp`, `min_order_value`, `max_redemptions`, `exclusive_flag` — plus a `copy` object with all 54 strings
- If the deal already exists (e.g., `myntra_001`), the extra parameters are optional overrides
- If the deal doesn't exist, provide the parameters to create an ad-hoc deal on the fly
- The `copy` field is required — it contains the 54 formatted strings. Claude generates these automatically
- This is hard to test manually because you'd need to type all 54 strings
- In practice, Claude generates the copy — you don't type it yourself
- But you can paste a pre-made JSON payload for testing

**Tool 5: get_delivery_status**
- Enter a `distribution_id` (you get this after running distribute_deal)
- Click "Run"
- Shows per-channel delivery status with attempt logs

**Tool 6: get_distribution_history**
- No input needed
- Click "Run"
- Shows all past distributions (empty if none have been done yet)

---

## 7. The Full Demo Flow (Start to Finish)

Here's exactly how to demonstrate this project from scratch — the order matters.

### Preparation (Do this before the demo)

1. Open **3 terminal windows** (you'll need them all)
2. Make sure Python and Node.js are installed
3. Make sure `pip install -r requirements.txt` and `npm install` are already done

### Demo Step 1: Start the Webhook Server

In Terminal 1:
```bash
cd d:\Edu\Vibe\mcp-server
python -m webhooks.server
```
You'll see: `Running on http://127.0.0.1:5001`

### Demo Step 2: Start the Dashboard

In Terminal 2:
```bash
cd d:\Edu\Vibe\dashboard
npm run dev
```
Open http://localhost:5173 in your browser.

Confirm the badge says **"API Connected"** (green).

### Demo Step 3: Walk Through Static Copy

1. **Click "Myntra"** → 6 channel cards with copy
2. **Point out character counts** → "WhatsApp is 158/160 — within the limit."
3. **Click "Value" tab** → Savings-focused copy instead of urgency
4. **Click "Hindi"** → Culturally adapted, not Google Translate
5. **Click "Telugu"** → Different idioms from Hindi
6. **Click "Zomato"** → Different category, different copy style

### Demo Step 4: Create a Deal + Distribute (Dashboard)

1. **Click "+" New Deal** → Fill in Amazon, electronics, 40%, BIGBILLION40
2. **Click "Create Deal"** → Amazon appears in the deal selector
3. **Select Myntra** (it has pre-generated copy)
4. **Click "Distribute Myntra to 6 Channels"** → Watch the Live Pipeline animate
5. **Watch channels light up:** yellow → green/red, one by one
6. **Click the distribution in History** → Channel cards show distributed copy
7. **Scroll to Failure Simulation** → Drag Instagram slider to 80%
8. **Distribute again** → Watch Instagram fail and retry

### Demo Step 5: Deep Links (Actually Sending Copy)

1. **WhatsApp card → "Send via WhatsApp"** → WhatsApp Web opens with message pre-loaded
2. **Email card → "Open in Email"** → Default email app with subject + body
3. **Email card → "Send Real Email"** → Enter your email → actual email via Resend
4. **Any card → "Copy"** → Clipboard copy, shows "Copied!"

### Demo Step 6: Claude Desktop (Live)

1. Type: **"What deals are available?"** → Claude shows all deals
2. Type: **"Create a Flipkart deal with 50% off fashion"** → Dynamic deal creation
3. Type: **"Distribute the Flipkart deal"** → Claude generates 54 strings + delivers
4. Switch to dashboard → Distribution appears automatically
5. Click it → See delivery details with retry attempts

### Demo Step 7: Show Architecture Understanding

This is what impresses evaluators:
- "Channel specs are stored as config — I can add a 7th channel by adding one dictionary entry, no code changes"
- "Each channel has an independent failure rate — that's how real webhook systems work"
- "Retry uses exponential backoff (1s, 2s, 4s) — same pattern as AWS SQS and Stripe webhooks"
- "The dashboard works in two modes — static for instant demo, API-connected for live data"
- "The MCP server and webhook server are separate processes — they sync via HTTP POST, just like microservices in production"
- "We integrated a real email API (Resend) — you can actually send deal copy to a real inbox"
- "Deep links let you test the copy directly in WhatsApp Web and your email client — no copy-paste needed"

---

## 8. Troubleshooting Common Problems

### "The dashboard is blank / shows an error"

- Make sure you ran `npm install` in the `dashboard/` folder
- Make sure you're running `npm run dev` (not `npm start` or anything else)
- Check the terminal for errors
- Try opening http://localhost:5173 in a different browser

### "Static Mode badge even though webhook server is running"

- Is the webhook server actually running? Check Terminal 1 for errors
- Is it running on port 5001? The output should say `Running on http://127.0.0.1:5001`
- Try refreshing the dashboard page (F5)
- Open http://localhost:5001/api/deals in your browser — you should see JSON data

### "Character count shows OVER for some fields"

- This means the pre-generated copy for that specific field exceeds the channel's limit
- In a real scenario, Claude would regenerate that string to fit
- It's not a bug — it's the validation system working correctly (catching violations)

### "No distributions in history"

- You need to actually distribute a deal using the MCP server (via Claude Desktop or MCP Inspector)
- The pre-loaded JSON files are just static copy — they don't create "distributions"
- Try using Claude Desktop: "Distribute the Myntra deal"

### "Claude Desktop doesn't show the MCP tools"

- Check your config file path (see Section 5)
- Make sure the path to `server.py` is correct and uses double backslashes on Windows
- Make sure Python is in your system PATH (`python --version` should work in any terminal)
- Restart Claude Desktop completely (close, wait 5 seconds, reopen)
- Check Claude Desktop logs for errors (Settings → Developer → Open Log Folder)

### "pip install fails"

- Make sure Python 3.10+ is installed: `python --version`
- Try `pip3 install -r requirements.txt` instead of `pip`
- On Windows, try `py -m pip install -r requirements.txt`

### "npm install fails"

- Make sure Node.js 18+ is installed: `node --version`
- Delete the `node_modules` folder and `package-lock.json`, then try `npm install` again
- On Windows, run the terminal as Administrator

### "Port already in use"

- If port 5001 is busy: Another program is using it. Find and stop it, or check if you already have the webhook server running
- If port 5173 is busy: You might have another Vite dev server running. Close other terminal windows running `npm run dev`

### "500 Internal Server Error when clicking Distribute"

- This was a Windows-specific encoding issue — Python defaults to cp1252 on Windows instead of UTF-8
- The fix (already applied): all file reads use `encoding="utf-8"` explicitly
- If you still see this: **restart the webhook server** (`Ctrl+C` then `python -m webhooks.server`)
- The server must be restarted after any code changes — it doesn't auto-reload

### "Distribution delivery shows all failed"

- This can happen due to random failure rates. Try distributing again — different results each time
- If it happens EVERY time, check that the webhook server is running
- The webhook server must be running BEFORE you distribute (the MCP server sends to localhost:5001)

---

## Quick Reference Card

| I want to... | Do this |
|---|---|
| See the dashboard | `cd dashboard && npm run dev` → open http://localhost:5173 |
| See live delivery data | Also run `cd mcp-server && python -m webhooks.server` |
| Create a deal from dashboard | Click "+ New Deal" → fill form → Create Deal |
| Distribute a deal (dashboard) | Select a deal → click "Distribute to 6 Channels" → watch pipeline |
| Distribute a deal (Claude) | Type "Distribute the Myntra deal" in Claude Desktop |
| Control failure rates | Scroll to Failure Simulation → drag sliders (0-100%) |
| Test tools without Claude | `npx @modelcontextprotocol/inspector python mcp-server/server.py` |
| Switch variant / language | Click Urgency/Value/Social Proof tabs or English/Hindi/Telugu |
| Send deal via WhatsApp | Click "Send via WhatsApp" on the WhatsApp card |
| Send a real email | Enter email in the Email card's "Send Real Email" box, click Send |
| See delivery retry logs | Click a distribution in history → look at delivery panel |
| Enable real email | Add `RESEND_API_KEY=re_xxx` to `mcp-server/.env`, restart webhook server |
| Stop everything | Press Ctrl+C in each terminal window |
