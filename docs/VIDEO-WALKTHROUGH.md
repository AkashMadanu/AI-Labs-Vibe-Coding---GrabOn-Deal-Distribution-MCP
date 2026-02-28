# Video Walkthrough Script — GrabOn Deal Distribution MCP

Use this as your reference while recording. Keep it open on a second monitor. Target: **10-12 minutes** (brief says 10-15).

---

## Services & URLs

| Service | URL | Start Command | What You See |
|---------|-----|---------------|-------------|
| Webhook Server | **http://localhost:5001** | `cd mcp-server && python -m webhooks.server` | JSON status page with endpoints + failure rates |
| Dashboard | **http://localhost:5173** | `cd dashboard && npm run dev` | Dynamic control panel — deal selector, distribute button, live pipeline, channel cards |
| MCP Inspector | **http://localhost:6274** (check terminal) | `npx @modelcontextprotocol/inspector python mcp-server/server.py` | Tool testing UI — 7 tools in sidebar |
| Claude Desktop | Desktop app | Already configured | Chat → type natural language → Claude calls tools |

> **Start order:** Webhook Server first (dashboard needs it), then Dashboard, then Inspector/Claude Desktop.

---

## Scene 1: The Problem (30 seconds)

**What to say:**
> "GrabOn processes 3,500+ merchant deals every year. Each deal needs to be distributed to 6 channels — email, WhatsApp, push notification, Glance lock screen, PayU checkout, and Instagram. Each channel has different rules — WhatsApp is 160 characters, PayU is just 40. Then we create 3 A/B variants and localize into 3 languages. That's 6×3×3 = 54 unique strings per deal. Manually? 6-10 hours. This MCP server automates the entire thing."

---

## Scene 2: Dashboard Overview — Static Copy (1 minute)

**URL:** http://localhost:5173

Show that the dashboard loads pre-generated copy from JSON files. This proves output quality.

| Step | What to click | What to say |
|------|--------------|-------------|
| 1 | Click **Myntra** | "10 pre-loaded deals across 5 categories. Each has all 54 strings pre-generated." |
| 2 | Point to **Email** card | "Email has 3 fields — subject (60 chars), body (500), CTA (30). Character counts shown live." |
| 3 | Point to **PayU** card | "PayU checkout — 40 characters. About 7 words. Every word counts." |
| 4 | Click **Value** tab | "Switching to Value variant — savings-focused. 'Save ₹520' instead of 'Last 4 hours.'" |
| 5 | Click **Hindi** | "Hindi copy is culturally adapted — native idioms, not Google Translate." |
| 6 | Click **Telugu** | "Telugu is different from Hindi — different idioms and expressions." |
| 7 | Switch to **English**, click **Zomato** | "Works across all categories. Completely different copy style for food." |

---

## Scene 3: Create a Deal from Dashboard (1 minute)

**This is new. Shows the dashboard is not just a viewer — it's a control panel.**

| Step | What to click | What to say |
|------|--------------|-------------|
| 1 | Click **"+ New Deal"** button | "I can create deals directly from the dashboard. Click the plus button." |
| 2 | Fill in: Amazon, Electronics, 40%, Percentage, BIGBILLION40 | "Amazon, electronics category, 40% off, coupon code BIGBILLION40." |
| 3 | Click **Create Deal** | "Hit Create — and Amazon appears in the deal selector immediately." |
| 4 | Click the new **Amazon** deal | "The deal is live. But it doesn't have pre-generated copy yet — that's what distribution is for." |

**Key line:**
> "I didn't touch any code or config file. The dashboard talks to the Flask API, which stores the deal in memory. Same deal schema as the MCP tools use."

---

## Scene 4: Distribute — Watch 6 Channels Light Up (1.5 minutes)

**This is the showstopper. SSE streaming makes channels animate one by one.**

| Step | What to click | What to say |
|------|--------------|-------------|
| 1 | Select **Myntra** (it has pre-generated copy) | "Let me distribute Myntra — it already has copy for all 54 strings." |
| 2 | Click **"Distribute Myntra to 6 Channels"** (green button) | "Click Distribute — and watch the pipeline." |
| 3 | Watch the **Live Pipeline** — channels go yellow → green/red | "Each channel lights up one by one. Yellow means delivering. Green means success. Red means all retries failed." |
| 4 | Point to channels as they animate | "Email — delivered. WhatsApp — delivered. Push — delivered. Instagram — look, it failed first try, retrying... and it's green now." |
| 5 | Pipeline finishes, distribution appears in **History** | "Done. The distribution appears in the history panel with a timestamp. Summary shows 6/6 delivered — 100% success rate." |
| 6 | Click the distribution in History | "Click it — and the delivery details show the ACTUAL message text delivered to each channel, plus attempt logs with status codes and latency." |

**Key line:**
> "This isn't a static mockup. The dashboard sends an HTTP request to Flask, Flask runs the retry engine with real failure simulation, and streams each channel's result back via SSE. The animation you're seeing is real delivery happening."

---

## Scene 5: Failure Rate Sliders (30 seconds)

| Step | What to click | What to say |
|------|--------------|-------------|
| 1 | Scroll to **Failure Simulation** panel | "I can control webhook failure rates per channel." |
| 2 | Drag **Instagram** slider to ~80% | "Crank Instagram to 80% failure. In production, Instagram's API does rate-limit aggressively." |
| 3 | Click **Distribute** again | "Now distribute again — watch Instagram struggle." |
| 4 | Watch pipeline — Instagram shows retries | "Instagram failed, retrying... failed again... third try... and it either makes it or gives up after 4 attempts." |

**Key line:**
> "This simulates real-world reliability. Each channel has independent failure rates, exponential backoff retries at 1s, 2s, 4s. Every attempt is logged with timestamp, status code, and latency."

---

## Scene 6: MCP Inspector — Testing 7 Tools (1.5 minutes)

**URL:** http://localhost:6274

| Step | Tool | Input | What to say |
|------|------|-------|-------------|
| 1 | `get_deal_catalog` | (empty) | "10+ deals across 5 categories." |
| 2 | `get_deal_data` | `myntra_001` | "Full deal object — discount, coupon, terms, expiry." |
| 3 | `get_channel_specs` | (empty) | "6 channels with constraints. Stored as config — adding a 7th channel = one dict entry, zero code changes." |
| 4 | `create_deal` | Amazon, electronics, 40%, percentage, AMAZON40 | "Dynamic deal creation. Auto-generated merchant_id 'amazon_001'. Didn't exist 5 seconds ago." |
| 5 | `create_deal` | category: sports | "Invalid category — blocked with a clear error. Every input is validated." |
| 6 | `create_deal` | discount_value: 150, discount_type: percentage | "150% discount? Blocked. Percentage capped at 100." |
| 7 | `distribute_deal` | merchant_id: myntra_001 (no copy) | "distribute_deal accepts all 8 deal parameters from the spec — merchant_id, category, discount_value, discount_type, and more. Without copy, it tells you to generate 54 strings first." |

---

## Scene 7: Claude Desktop — Live Demo (3 minutes)

**This is what evaluators test LIVE. Brief requires 3+ deals processed end-to-end.**

| Step | What to type | What to say |
|------|-------------|-------------|
| 1 | "What deals are available?" | "Plain English. Claude calls get_deal_catalog behind the scenes." |
| 2 | "Create a Flipkart deal with 50% off fashion, code FLIP50, valid 7 days" | "Dynamic deal creation through natural language. Claude figured out all parameters." |
| 3 | "Distribute the Flipkart deal across all channels with urgency, value, and social proof in English, Hindi, and Telugu" | "THIS is the main event. Claude generates 54 strings, passes all 8 deal parameters plus copy to distribute_deal, respects every character limit, and triggers delivery." |
| 4 | "Check delivery status" | "Per-channel delivery with retry attempts — timestamps, status codes, latency." |
| 5 | "Now distribute the Zomato deal the same way — all channels, all variants, English Hindi Telugu" | "Second deal, completely different category — food. Watch how the copy changes. No more 'fashion styles', now it's 'order tonight' and 'free delivery'. Same 54 strings, totally different content." |
| 6 | Switch to dashboard | "Both distributions appeared on the dashboard automatically. The MCP server syncs to Flask, dashboard polls every 5 seconds." |

> **End-to-end deal count:** Myntra (Scene 4 via dashboard), Flipkart (step 3 via Claude), Zomato (step 5 via Claude) = **3 deals processed end-to-end** as required by the brief.

**Key line:**
> "I didn't write a single line of those 54 strings. Claude generated all of them — respecting 160 chars for WhatsApp, 40 for PayU, professional tone for email, casual with emoji for WhatsApp. That's the power of MCP — Claude doesn't just chat, it takes action through tools."

---

## Scene 8: Architecture + Wrap-up (1 minute)

**Show in VSCode:**

| File | What to point at | What to say |
|------|-----------------|-------------|
| `server.py` | 7 tool registrations | "7 tools, each in its own file. FastMCP with stdio transport." |
| `data/channels.py` | CHANNEL_SPECS dict | "Channel specs as config. Add a 7th channel = one dict entry." |
| `webhooks/retry_engine.py` | Retry loop | "Exponential backoff — 1s, 2s, 4s. Every attempt logged." |

**Closing line:**
> "One deal becomes 54 formatted strings across 6 channels, 3 variants, 3 languages. The dashboard is a live control panel — create deals, trigger distribution, watch delivery happen in real time, control failure rates. Two commands to set up — pip install, python server.py. Thank you."

---

## Q&A Cheat Sheet

| Question | Answer |
|----------|--------|
| "Why MCP instead of REST?" | "Claude Desktop expects stdio. Zero infrastructure — no port, no auth, no CORS. Tool schemas auto-generate from Python type hints." |
| "Why Python?" | "No compilation. pip install + python server.py just works. 70% of MCP ecosystem is Python." |
| "How do you add a new channel?" | "One dict entry in data/channels.py. No tool code changes." |
| "What happens when delivery fails?" | "Exponential backoff — 1s, 2s, 4s. Max 3 retries. Every attempt logged with timestamp, status code, latency." |
| "How does the dashboard talk to the MCP server?" | "They're separate processes. MCP uses stdio, dashboard uses HTTP via Flask. After distribute_deal, MCP POSTs to Flask. Dashboard polls Flask every 5 seconds. The dashboard can also trigger distributions directly via SSE streaming." |
| "What parameters does distribute_deal accept?" | "All 8 from the spec: merchant_id, category, discount_value, discount_type, expiry_timestamp, min_order_value, max_redemptions, exclusive_flag — plus copy. If the deal exists, the extra params are optional overrides. If it doesn't exist, they create an ad-hoc deal." |
| "Is the copy good quality?" | "Claude generates it using channel specs. Hindi and Telugu are culturally adapted with local idioms." |
| "Why in-memory, not a database?" | "Zero setup for evaluators. Clone and run. With more time, I'd add SQLite." |
| "Can you actually send real emails?" | "Yes. Resend API. Free tier, 100 emails/day." |
| "What makes variants different?" | "Urgency = time pressure. Value = savings math. Social proof = community numbers. Completely different persuasion strategies, not synonym swaps." |
| "What would you improve?" | "Real channel APIs (WhatsApp Business, Firebase push, Instagram Graph). SQLite for persistence. More languages (Tamil, Bengali)." |
