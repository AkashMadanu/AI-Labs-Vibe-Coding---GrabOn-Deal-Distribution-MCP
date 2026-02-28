"""GrabOn Deal Distribution MCP Server — Entry Point.

One deal input → 54 formatted placements across 6 channels.
Uses FastMCP with stdio transport for Claude Desktop integration.
"""
import sys
import os

# Add the mcp-server directory to path so tool imports work
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from mcp.server.fastmcp import FastMCP

mcp = FastMCP("grabon-deal-distribution")

# Register all 7 tools
from tools.deal_catalog import register as register_deal_catalog
from tools.deal_data import register as register_deal_data
from tools.channel_specs import register as register_channel_specs
from tools.distribute_deal import register as register_distribute_deal
from tools.delivery_status import register as register_delivery_status
from tools.distribution_history import register as register_distribution_history
from tools.create_deal import register as register_create_deal

register_deal_catalog(mcp)
register_deal_data(mcp)
register_channel_specs(mcp)
register_distribute_deal(mcp)
register_delivery_status(mcp)
register_distribution_history(mcp)
register_create_deal(mcp)

if __name__ == "__main__":
    mcp.run(transport="stdio")
