"""Retry engine — exponential backoff with per-attempt tracking.

Delivers copy to webhook endpoints with retry logic:
- Max 3 retries (4 total attempts)
- Exponential backoff: 1s, 2s, 4s
- Per-attempt logging (timestamp, status, latency, error)
"""
import time
import requests
from datetime import datetime, timezone

from data.channels import CHANNEL_SPECS
from data.store import update_delivery, DeliveryAttempt, DeliveryRecord

WEBHOOK_BASE_URL = "http://localhost:5001"
MAX_RETRIES = 3
BASE_DELAY = 1  # seconds


def deliver_to_channel(
    distribution_id: str,
    channel_id: str,
    copy_data: dict,
) -> DeliveryRecord:
    """Deliver copy to a single channel webhook with retry logic.

    Attempts delivery up to MAX_RETRIES + 1 times with exponential backoff.
    Records every attempt in the delivery log.
    """
    attempts: list[DeliveryAttempt] = []
    status = "pending"

    for attempt_num in range(1, MAX_RETRIES + 2):  # 1 to 4
        timestamp = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        start = time.time()

        try:
            response = requests.post(
                f"{WEBHOOK_BASE_URL}/webhook/{channel_id}",
                json={"distribution_id": distribution_id, "copy": copy_data},
                timeout=10,
            )
            latency_ms = int((time.time() - start) * 1000)

            if response.status_code == 200:
                attempts.append({
                    "attempt_number": attempt_num,
                    "timestamp": timestamp,
                    "status": "success",
                    "status_code": 200,
                    "error": None,
                    "latency_ms": latency_ms,
                })
                status = "delivered"
                break
            else:
                error_data = response.json() if response.headers.get("content-type", "").startswith("application/json") else {}
                attempts.append({
                    "attempt_number": attempt_num,
                    "timestamp": timestamp,
                    "status": "failed",
                    "status_code": response.status_code,
                    "error": error_data.get("error", f"HTTP {response.status_code}"),
                    "latency_ms": latency_ms,
                })
                status = "retrying"

        except requests.RequestException as e:
            latency_ms = int((time.time() - start) * 1000)
            attempts.append({
                "attempt_number": attempt_num,
                "timestamp": timestamp,
                "status": "failed",
                "status_code": None,
                "error": str(e),
                "latency_ms": latency_ms,
            })
            status = "retrying"

        # Exponential backoff before retry (skip if last attempt)
        if attempt_num <= MAX_RETRIES:
            delay = BASE_DELAY * (2 ** (attempt_num - 1))  # 1s, 2s, 4s
            time.sleep(delay)

    # If all retries exhausted and still failing
    if status == "retrying":
        status = "failed"

    delivery: DeliveryRecord = {
        "channel_id": channel_id,
        "status": status,
        "attempts": attempts,
        "last_updated": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }

    update_delivery(distribution_id, channel_id, delivery)
    return delivery


def deliver_to_all_channels(
    distribution_id: str,
    copy_data: dict,
) -> dict[str, DeliveryRecord]:
    """Deliver copy to all 6 channels sequentially.

    Returns a dict of channel_id -> DeliveryRecord.
    """
    results: dict[str, DeliveryRecord] = {}

    for channel_id in CHANNEL_SPECS:
        channel_copy = copy_data.get(channel_id, {})
        results[channel_id] = deliver_to_channel(
            distribution_id, channel_id, channel_copy
        )

    return results
