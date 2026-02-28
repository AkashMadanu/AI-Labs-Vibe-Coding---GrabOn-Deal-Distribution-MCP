# Claude Desktop Configuration

## Quick Setup

Add this to your Claude Desktop config file:

| OS | Config File Location |
|----|---------------------|
| **Windows** | `%APPDATA%\Claude\claude_desktop_config.json` |
| **macOS** | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| **Linux** | `~/.config/Claude/claude_desktop_config.json` |

### Copy-Paste Config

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

**Replace** `/absolute/path/to/` with the actual path on your machine. Use double backslashes `\\` on Windows (e.g., `"d:\\Projects\\mcp-server\\server.py"`).

If the config file already has content (like `"preferences": {...}`), add `"mcpServers"` as a sibling key inside the same JSON object.

## Important: Fully Quit Before Editing

Claude Desktop reads the config **only at startup**. If you edit the file while Claude Desktop is running, it will overwrite your changes when it exits.

**Correct workflow:**
1. **Right-click Claude icon in system tray** (bottom-right, near clock)
2. Click **"Quit"** (not just close the window!)
3. Edit `claude_desktop_config.json` and save
4. Reopen Claude Desktop

## Verify

1. Open Claude Desktop in **Chat** mode
2. Click the **"+"** button at the bottom-left of the chat input
3. Click **"Connectors"**
4. You should see **"grabon-deal-distribution"** with a blue toggle (ON)

That's it — the 7 tools work behind the scenes. Claude calls them automatically when you ask about deals.

## Try These Prompts

| Prompt | What Claude Does |
|--------|-----------------|
| "What deals are available?" | Calls `get_deal_catalog` → lists all deals |
| "Create an Amazon deal with 40% off electronics" | Calls `create_deal` → creates deal on the fly, returns merchant_id |
| "Show me the Myntra deal" | Calls `get_deal_data` → full deal object |
| "What are the WhatsApp specs?" | Calls `get_channel_specs` → 160 char limit, casual tone |
| "Distribute the Myntra deal" | Calls `distribute_deal` with all 8 deal params + 54 generated strings → validates, triggers webhooks |
| "Check delivery for dist_abc123" | Calls `get_delivery_status` → per-channel attempt logs |
| "Show distribution history" | Calls `get_distribution_history` → all past distributions |

## Safety

The MCP server config is **100% local to your machine**:
- Does NOT sync to the cloud
- Does NOT affect other users on the same Claude account
- Only runs when Claude Desktop is open on YOUR machine
- The MCP server runs as a local Python process communicating via stdin/stdout
