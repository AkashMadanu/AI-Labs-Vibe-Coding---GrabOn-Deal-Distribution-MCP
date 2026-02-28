"""MCP Tool: get_deal_catalog — Browse available deals."""
from typing import Optional

from mcp.server.fastmcp import FastMCP

from data.deals import get_all_deals, get_deals_by_category, CATEGORIES


def register(mcp: FastMCP) -> None:
    @mcp.tool()
    def get_deal_catalog(category: Optional[str] = None) -> str:
        """Browse available deals in the GrabOn catalog.

        Returns a list of deals, optionally filtered by category.
        Categories: fashion, food, travel, electronics, health.
        """
        if category:
            if category not in CATEGORIES:
                return f"Invalid category: '{category}'. Valid categories: {', '.join(CATEGORIES)}"
            deals = get_deals_by_category(category)
        else:
            deals = get_all_deals()

        if not deals:
            return f"No deals found{' in category: ' + category if category else ''}."

        lines = [f"Found {len(deals)} deal(s){' in ' + category if category else ''}:\n"]
        for d in deals:
            exclusive = " [EXCLUSIVE]" if d["exclusive_flag"] else ""
            if d["discount_type"] == "percentage":
                discount_str = f"{d['discount_value']}% off"
            else:
                discount_str = f"₹{d['discount_value']} off"
            lines.append(
                f"• {d['merchant_name']} — {discount_str} | "
                f"Code: {d['coupon_code']} | "
                f"Min order: ₹{d['min_order_value']}{exclusive}\n"
                f"  ID: {d['merchant_id']}"
            )

        return "\n".join(lines)
