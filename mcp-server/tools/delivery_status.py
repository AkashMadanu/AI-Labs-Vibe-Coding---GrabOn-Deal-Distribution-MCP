"""MCP Tool: get_delivery_status — Check delivery progress."""
from mcp.server.fastmcp import FastMCP

from data.store import get_distribution


def register(mcp: FastMCP) -> None:
    @mcp.tool()
    def get_delivery_status(distribution_id: str) -> str:
        """Check the delivery status of a distribution across all channels.

        Shows per-channel delivery status, attempt count, and any errors.
        Use after calling distribute_deal to monitor delivery progress.
        """
        dist = get_distribution(distribution_id)
        if not dist:
            return f"Distribution not found: '{distribution_id}'."

        lines = [
            f"Distribution: {dist['distribution_id']}",
            f"Merchant: {dist['merchant_name']} ({dist['merchant_id']})",
            f"Created: {dist['created_at']}\n",
            "Channel Delivery Status:",
        ]

        deliveries = dist.get("deliveries", {})
        if not deliveries:
            lines.append("  No deliveries recorded yet.")
            return "\n".join(lines)

        for channel_id, delivery in deliveries.items():
            attempts = delivery.get("attempts", [])
            status = delivery["status"]
            status_icon = {
                "delivered": "✅",
                "failed": "❌",
                "pending": "⏳",
                "retrying": "🔄",
            }.get(status, "❓")

            lines.append(
                f"\n  {status_icon} {channel_id}: {status} "
                f"({len(attempts)} attempt{'s' if len(attempts) != 1 else ''})"
            )

            for attempt in attempts:
                a_status = attempt["status"]
                latency = f" [{attempt['latency_ms']}ms]" if attempt.get("latency_ms") else ""
                error = f" — {attempt['error']}" if attempt.get("error") else ""
                lines.append(
                    f"     #{attempt['attempt_number']}: {a_status}{latency}{error}"
                )

        return "\n".join(lines)
