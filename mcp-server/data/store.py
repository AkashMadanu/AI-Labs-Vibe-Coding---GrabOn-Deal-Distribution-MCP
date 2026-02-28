"""In-memory data store for distributions and delivery logs.

No database — all state lives in Python dicts. Fast, simple, evaluator-friendly.
"""
import uuid
from datetime import datetime, timezone
from typing import TypedDict


class DeliveryAttempt(TypedDict):
    attempt_number: int
    timestamp: str
    status: str          # "success" | "failed" | "pending"
    status_code: int | None
    error: str | None
    latency_ms: int | None


class DeliveryRecord(TypedDict):
    channel_id: str
    status: str          # "delivered" | "failed" | "pending" | "retrying"
    attempts: list[DeliveryAttempt]
    last_updated: str


class DistributionRecord(TypedDict):
    distribution_id: str
    merchant_id: str
    merchant_name: str
    category: str
    created_at: str
    copy: dict           # channel -> variant -> language -> string(s)
    deliveries: dict[str, DeliveryRecord]  # channel_id -> DeliveryRecord


# ── In-memory stores ────────────────────────────────────
_distributions: dict[str, DistributionRecord] = {}


def create_distribution(
    merchant_id: str,
    merchant_name: str,
    category: str,
    copy: dict,
) -> DistributionRecord:
    """Create a new distribution record and return it."""
    dist_id = f"dist_{uuid.uuid4().hex[:8]}"
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")

    record: DistributionRecord = {
        "distribution_id": dist_id,
        "merchant_id": merchant_id,
        "merchant_name": merchant_name,
        "category": category,
        "created_at": now,
        "copy": copy,
        "deliveries": {},
    }
    _distributions[dist_id] = record
    return record


def get_distribution(distribution_id: str) -> DistributionRecord | None:
    """Get a distribution by ID."""
    return _distributions.get(distribution_id)


def get_all_distributions() -> list[DistributionRecord]:
    """Get all distributions, newest first."""
    return sorted(
        _distributions.values(),
        key=lambda d: d["created_at"],
        reverse=True,
    )


def update_delivery(
    distribution_id: str,
    channel_id: str,
    delivery: DeliveryRecord,
) -> None:
    """Update the delivery record for a channel within a distribution."""
    dist = _distributions.get(distribution_id)
    if dist:
        dist["deliveries"][channel_id] = delivery
