"""MCP Tool: get_distribution_history — List all past distributions."""
from mcp.server.fastmcp import FastMCP

from data.store import get_all_distributions


def register(mcp: FastMCP) -> None:
    @mcp.tool()
    def get_distribution_history() -> str:
        """List all past deal distributions, newest first.

        Shows distribution ID, merchant, category, creation time,
        and delivery summary for each distribution.
        """
        distributions = get_all_distributions()

        if not distributions:
            return "No distributions yet. Use distribute_deal to create one."

        lines = [f"Found {len(distributions)} distribution(s):\n"]
        for dist in distributions:
            deliveries = dist.get("deliveries", {})
            delivered = sum(1 for d in deliveries.values() if d.get("status") == "delivered")
            failed = sum(1 for d in deliveries.values() if d.get("status") == "failed")
            pending = sum(1 for d in deliveries.values() if d.get("status") in ("pending", "retrying"))

            lines.append(
                f"• {dist['distribution_id']} — {dist['merchant_name']} ({dist['category']})\n"
                f"  Created: {dist['created_at']}\n"
                f"  Delivery: {delivered} delivered, {failed} failed, {pending} pending"
            )

        return "\n".join(lines)
