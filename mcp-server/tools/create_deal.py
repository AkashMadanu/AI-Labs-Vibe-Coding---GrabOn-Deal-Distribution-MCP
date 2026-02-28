"""MCP Tool: create_deal — Create new deals dynamically.

Lets users create ANY deal on the fly via Claude Desktop.
The deal is immediately available to all other tools (get_deal_catalog,
get_deal_data, distribute_deal) since it's stored in the same in-memory dict.
"""
import json
import re
from datetime import datetime, timedelta, timezone

from mcp.server.fastmcp import FastMCP

from data.deals import DEALS, CATEGORIES, add_deal


def _generate_merchant_id(merchant_name: str) -> str:
    """Generate a unique merchant_id from the merchant name.

    Examples: "Amazon" -> "amazon_001", if taken -> "amazon_002".
    """
    base = merchant_name.lower().replace(" ", "_").replace("-", "_")
    # Strip non-alphanumeric/underscore chars
    base = "".join(c for c in base if c.isalnum() or c == "_")
    if not base:
        base = "deal"

    counter = 1
    while f"{base}_{counter:03d}" in DEALS:
        counter += 1
    return f"{base}_{counter:03d}"


def register(mcp: FastMCP) -> None:
    @mcp.tool()
    def create_deal(
        merchant_name: str,
        category: str,
        discount_value: int,
        discount_type: str,
        coupon_code: str,
        min_order_value: int = 0,
        max_redemptions: int = 10000,
        exclusive_flag: bool = False,
        terms: str = "",
        expiry_days: int = 7,
    ) -> str:
        """Create a new merchant deal dynamically.

        The deal is added to the in-memory catalog and is immediately available
        for distribution via distribute_deal, browsing via get_deal_catalog,
        and lookup via get_deal_data.

        Parameters:
        - merchant_name: Name of the merchant (e.g., "Amazon", "Flipkart")
        - category: One of: fashion, food, travel, electronics, health
        - discount_value: Discount amount (e.g., 40 for 40% or 500 for flat ₹500)
        - discount_type: "percentage" or "flat"
        - coupon_code: The coupon code (e.g., "BIGBILLION40")
        - min_order_value: Minimum order value in ₹ (default 0)
        - max_redemptions: Maximum number of redemptions (default 10000)
        - exclusive_flag: Whether this is a GrabOn exclusive deal (default False)
        - terms: Terms and conditions text (default "")
        - expiry_days: Days until the deal expires (default 7)

        Returns the created deal object with auto-generated merchant_id.
        """
        # Validate merchant_name
        if not merchant_name or not merchant_name.strip():
            return "Error: merchant_name cannot be empty."

        # Validate category
        if category not in CATEGORIES:
            return (
                f"Error: Invalid category '{category}'. "
                f"Valid categories: {', '.join(CATEGORIES)}"
            )

        # Validate discount_type
        if discount_type not in ("percentage", "flat"):
            return (
                f"Error: Invalid discount_type '{discount_type}'. "
                f"Must be 'percentage' or 'flat'."
            )

        # Validate discount_value
        if discount_value <= 0:
            return "Error: discount_value must be greater than 0."

        if discount_type == "percentage" and discount_value > 100:
            return "Error: percentage discount_value cannot exceed 100."

        # Validate coupon_code format
        clean_code = coupon_code.strip().upper()
        if not re.match(r'^[A-Z0-9_\-]{1,30}$', clean_code):
            return (
                "Error: coupon_code must be 1-30 alphanumeric characters "
                "(hyphens and underscores allowed)."
            )

        # Validate expiry_days
        if expiry_days < 1 or expiry_days > 365:
            return "Error: expiry_days must be between 1 and 365."

        # Validate min_order_value
        if min_order_value < 0:
            return "Error: min_order_value cannot be negative."

        # Auto-generate merchant_id
        merchant_id = _generate_merchant_id(merchant_name.strip())

        # Build deal object
        deal = {
            "merchant_id": merchant_id,
            "merchant_name": merchant_name.strip(),
            "category": category,
            "discount_value": discount_value,
            "discount_type": discount_type,
            "coupon_code": clean_code,
            "expiry_timestamp": (
                datetime.now(timezone.utc) + timedelta(days=expiry_days)
            ).strftime("%Y-%m-%dT%H:%M:%S") + "Z",
            "min_order_value": min_order_value,
            "max_redemptions": max_redemptions,
            "exclusive_flag": exclusive_flag,
            "terms": terms,
        }

        # Store it
        add_deal(deal)

        result = {
            "status": "created",
            "merchant_id": merchant_id,
            "deal": deal,
            "message": (
                f"Deal for {merchant_name.strip()} created successfully with ID '{merchant_id}'. "
                f"You can now distribute it using distribute_deal with merchant_id='{merchant_id}'. "
                f"The deal is also visible in get_deal_catalog and get_deal_data."
            ),
        }

        return json.dumps(result, indent=2)
