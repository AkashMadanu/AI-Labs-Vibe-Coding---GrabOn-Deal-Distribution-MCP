"""MCP Tool: get_channel_specs — Get channel constraints."""
import json
from typing import Optional

from mcp.server.fastmcp import FastMCP

from data.channels import get_all_channels, get_channel


def register(mcp: FastMCP) -> None:
    @mcp.tool()
    def get_channel_specs(channel_id: Optional[str] = None) -> str:
        """Get formatting constraints for distribution channels.

        Returns character limits, supported formats (HTML, emoji),
        tone guidelines, and field requirements for each channel.
        If channel_id is provided, returns specs for that channel only.
        Channels: email, whatsapp, push_notification, glance_lockscreen,
        payu_checkout_banner, instagram.
        """
        if channel_id:
            channel = get_channel(channel_id)
            if not channel:
                valid = [c["channel_id"] for c in get_all_channels()]
                return f"Unknown channel: '{channel_id}'. Valid channels: {', '.join(valid)}"
            return json.dumps(channel, indent=2)

        channels = get_all_channels()
        lines = ["All 6 distribution channels:\n"]
        for ch in channels:
            fields_str = ", ".join(
                f"{f} (max {spec['max_chars']} chars)"
                for f, spec in ch["fields"].items()
            )
            lines.append(
                f"• {ch['display_name']} [{ch['channel_id']}]\n"
                f"  Fields: {fields_str}\n"
                f"  HTML: {'Yes' if ch['supports_html'] else 'No'} | "
                f"Emoji: {'Yes' if ch['supports_emoji'] else 'No'} | "
                f"Tone: {ch['tone']}"
            )

        return "\n".join(lines)
