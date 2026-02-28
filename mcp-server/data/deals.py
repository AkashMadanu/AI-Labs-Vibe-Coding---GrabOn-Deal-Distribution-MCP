"""Mock deal catalog — 10+ deals across 5 categories."""
from datetime import datetime, timedelta, timezone


def _expiry(days: int = 7) -> str:
    """Generate an ISO8601 expiry timestamp N days from now."""
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat().replace("+00:00", "Z")


DEALS: dict[str, dict] = {
    # ── Fashion ──────────────────────────────────────────
    "myntra_001": {
        "merchant_id": "myntra_001",
        "merchant_name": "Myntra",
        "category": "fashion",
        "discount_value": 40,
        "discount_type": "percentage",
        "coupon_code": "STYLE40",
        "expiry_timestamp": _expiry(5),
        "min_order_value": 799,
        "max_redemptions": 50000,
        "exclusive_flag": False,
        "terms": "Valid on select styles. Not applicable on luxury brands.",
    },
    "ajio_001": {
        "merchant_id": "ajio_001",
        "merchant_name": "AJIO",
        "category": "fashion",
        "discount_value": 500,
        "discount_type": "flat",
        "coupon_code": "AJIO500",
        "expiry_timestamp": _expiry(3),
        "min_order_value": 1999,
        "max_redemptions": 20000,
        "exclusive_flag": True,
        "terms": "Exclusive on GrabOn. Valid on AJIO own brands only.",
    },

    # ── Food ─────────────────────────────────────────────
    "zomato_001": {
        "merchant_id": "zomato_001",
        "merchant_name": "Zomato",
        "category": "food",
        "discount_value": 60,
        "discount_type": "percentage",
        "coupon_code": "ZOMATO60",
        "expiry_timestamp": _expiry(2),
        "min_order_value": 199,
        "max_redemptions": 100000,
        "exclusive_flag": False,
        "terms": "Up to ₹120 off. Valid on select restaurants.",
    },
    "swiggy_001": {
        "merchant_id": "swiggy_001",
        "merchant_name": "Swiggy",
        "category": "food",
        "discount_value": 150,
        "discount_type": "flat",
        "coupon_code": "SWIGGY150",
        "expiry_timestamp": _expiry(4),
        "min_order_value": 499,
        "max_redemptions": 75000,
        "exclusive_flag": False,
        "terms": "Valid on orders above ₹499. Select cities only.",
    },

    # ── Travel ───────────────────────────────────────────
    "makemytrip_001": {
        "merchant_id": "makemytrip_001",
        "merchant_name": "MakeMyTrip",
        "category": "travel",
        "discount_value": 2400,
        "discount_type": "flat",
        "coupon_code": "MMTGO",
        "expiry_timestamp": _expiry(10),
        "min_order_value": 8000,
        "max_redemptions": 30000,
        "exclusive_flag": True,
        "terms": "Valid on domestic flights. One use per customer.",
    },
    "goibibo_001": {
        "merchant_id": "goibibo_001",
        "merchant_name": "Goibibo",
        "category": "travel",
        "discount_value": 25,
        "discount_type": "percentage",
        "coupon_code": "GOHOTEL25",
        "expiry_timestamp": _expiry(7),
        "min_order_value": 3000,
        "max_redemptions": 15000,
        "exclusive_flag": False,
        "terms": "Valid on hotel bookings. Max discount ₹5,000.",
    },

    # ── Electronics ──────────────────────────────────────
    "boat_001": {
        "merchant_id": "boat_001",
        "merchant_name": "boAt",
        "category": "electronics",
        "discount_value": 30,
        "discount_type": "percentage",
        "coupon_code": "BOAT30",
        "expiry_timestamp": _expiry(6),
        "min_order_value": 999,
        "max_redemptions": 25000,
        "exclusive_flag": False,
        "terms": "Valid on headphones and speakers. Excludes new launches.",
    },
    "croma_001": {
        "merchant_id": "croma_001",
        "merchant_name": "Croma",
        "category": "electronics",
        "discount_value": 3000,
        "discount_type": "flat",
        "coupon_code": "CROMA3K",
        "expiry_timestamp": _expiry(5),
        "min_order_value": 15000,
        "max_redemptions": 10000,
        "exclusive_flag": True,
        "terms": "Valid on laptops and tablets. One per customer.",
    },

    # ── Health & Beauty ──────────────────────────────────
    "nykaa_001": {
        "merchant_id": "nykaa_001",
        "merchant_name": "Nykaa",
        "category": "health",
        "discount_value": 20,
        "discount_type": "percentage",
        "coupon_code": "NYKAA20",
        "expiry_timestamp": _expiry(4),
        "min_order_value": 599,
        "max_redemptions": 40000,
        "exclusive_flag": False,
        "terms": "Valid on beauty and wellness products. Excludes luxury.",
    },
    "pharmeasy_001": {
        "merchant_id": "pharmeasy_001",
        "merchant_name": "PharmEasy",
        "category": "health",
        "discount_value": 25,
        "discount_type": "percentage",
        "coupon_code": "PHARM25",
        "expiry_timestamp": _expiry(14),
        "min_order_value": 750,
        "max_redemptions": 60000,
        "exclusive_flag": False,
        "terms": "Valid on medicines and health devices. Prescription required for Rx items.",
    },
}


def get_all_deals() -> list[dict]:
    """Return all deals as a list."""
    return list(DEALS.values())


def get_deal(merchant_id: str) -> dict | None:
    """Return a single deal by merchant_id, or None."""
    return DEALS.get(merchant_id)


def get_deals_by_category(category: str) -> list[dict]:
    """Return all deals matching a category."""
    return [d for d in DEALS.values() if d["category"] == category]


def add_deal(deal: dict) -> None:
    """Add a new deal to the in-memory catalog."""
    DEALS[deal["merchant_id"]] = deal


CATEGORIES = ["fashion", "food", "travel", "electronics", "health"]
