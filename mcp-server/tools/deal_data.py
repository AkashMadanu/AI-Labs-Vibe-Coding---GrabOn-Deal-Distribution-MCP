"""MCP Tool: get_deal_data — Get full deal object by merchant_id."""
import json

from mcp.server.fastmcp import FastMCP

from data.deals import get_deal


def register(mcp: FastMCP) -> None:
    @mcp.tool()
    def get_deal_data(merchant_id: str) -> str:
        """Get the full deal object for a specific merchant.

        Returns all deal fields including discount, coupon code, expiry,
        terms, and constraints. Use this before calling distribute_deal.
        """
        deal = get_deal(merchant_id)
        if not deal:
            return f"Deal not found: '{merchant_id}'. Use get_deal_catalog to see available deals."

        return json.dumps(deal, indent=2)
