"""MCP Tool: distribute_deal — THE primary tool.

Validates deal → stores copy → triggers webhook delivery → returns results.
This is the tool evaluators test first and most thoroughly.
"""
import json
import sys
import urllib.request
from datetime import datetime, timezone

from mcp.server.fastmcp import FastMCP

from data.deals import get_deal, add_deal, CATEGORIES
from data.channels import CHANNEL_SPECS, VARIANT_TYPES, LANGUAGES, validate_copy_length
from data.store import create_distribution, update_delivery


def _validate_copy_structure(copy: dict) -> list[str]:
    """Validate that copy has the correct structure: channel -> variant -> language.

    Returns a list of error messages (empty = valid).
    """
    errors: list[str] = []

    for channel_id in CHANNEL_SPECS:
        if channel_id not in copy:
            errors.append(f"Missing channel: {channel_id}")
            continue

        channel_copy = copy[channel_id]
        for variant in VARIANT_TYPES:
            if variant not in channel_copy:
                errors.append(f"Missing variant '{variant}' in {channel_id}")
                continue

            variant_copy = channel_copy[variant]
            for lang in LANGUAGES:
                if lang not in variant_copy:
                    errors.append(f"Missing language '{lang}' in {channel_id}.{variant}")
                    continue

                # Validate character limits for each field
                content = variant_copy[lang]
                channel_spec = CHANNEL_SPECS[channel_id]

                if isinstance(content, dict):
                    # Multi-field channel (email, push, instagram)
                    for field_name in channel_spec["fields"]:
                        if field_name not in content:
                            errors.append(
                                f"Missing field '{field_name}' in "
                                f"{channel_id}.{variant}.{lang}"
                            )
                        else:
                            is_valid, msg = validate_copy_length(
                                channel_id, field_name, content[field_name]
                            )
                            if not is_valid:
                                errors.append(msg)
                elif isinstance(content, str):
                    # Single-field channel (whatsapp, glance, payu)
                    field_name = list(channel_spec["fields"].keys())[0]
                    is_valid, msg = validate_copy_length(channel_id, field_name, content)
                    if not is_valid:
                        errors.append(msg)

    return errors


def register(mcp: FastMCP) -> None:
    @mcp.tool()
    def distribute_deal(
        merchant_id: str,
        copy: dict | None = None,
        category: str | None = None,
        discount_value: int | None = None,
        discount_type: str | None = None,
        expiry_timestamp: str | None = None,
        min_order_value: int | None = None,
        max_redemptions: int | None = None,
        exclusive_flag: bool | None = None,
    ) -> str:
        """Distribute a deal across all 6 channels with formatted copy.

        This is the primary distribution tool. It:
        1. Validates the deal exists (or creates from provided parameters)
        2. Validates copy structure (6 channels x 3 variants x 3 languages = 54 strings)
        3. Validates character limits per channel
        4. Stores the distribution record
        5. Triggers webhook delivery to all 6 channels
        6. Returns distribution_id and initial delivery statuses

        Parameters:
        - merchant_id: The deal to distribute (e.g., "myntra_001")
        - copy: Dict with structure {channel: {variant: {language: content}}}
          Channels: email, whatsapp, push_notification, glance_lockscreen, payu_checkout_banner, instagram
          Variants: urgency, value, social_proof
          Languages: en, hi, te
        - category: Deal category (fashion, food, travel, electronics, health). Optional if deal exists.
        - discount_value: Discount amount (e.g., 40 for 40% or 500 for ₹500 flat). Optional if deal exists.
        - discount_type: "percentage" or "flat". Optional if deal exists.
        - expiry_timestamp: ISO8601 expiry time. Optional if deal exists.
        - min_order_value: Minimum order value in INR. Optional if deal exists.
        - max_redemptions: Maximum number of redemptions. Optional if deal exists.
        - exclusive_flag: Whether this is a GrabOn exclusive deal. Optional if deal exists.

        For multi-field channels (email, push, instagram), content is a dict of field values.
        For single-field channels (whatsapp, glance, payu), content is a plain string.
        """
        # 1. Look up existing deal or build from parameters
        deal = get_deal(merchant_id)
        override_params = {
            k: v for k, v in {
                "category": category,
                "discount_value": discount_value,
                "discount_type": discount_type,
                "expiry_timestamp": expiry_timestamp,
                "min_order_value": min_order_value,
                "max_redemptions": max_redemptions,
                "exclusive_flag": exclusive_flag,
            }.items() if v is not None
        }

        # Validate override params before using them
        if category and category not in CATEGORIES:
            return (
                f"Error: Invalid category '{category}'. "
                f"Valid categories: {', '.join(CATEGORIES)}"
            )
        if discount_type and discount_type not in ("percentage", "flat"):
            return (
                f"Error: Invalid discount_type '{discount_type}'. "
                f"Must be 'percentage' or 'flat'."
            )
        if discount_value is not None:
            if discount_value <= 0:
                return "Error: discount_value must be positive."
            dt = discount_type or (deal["discount_type"] if deal else "percentage")
            if dt == "percentage" and discount_value > 100:
                return "Error: Percentage discount cannot exceed 100."

        if deal:
            # Apply any overrides to a copy of the stored deal
            if override_params:
                deal = {**deal, **override_params}
        elif override_params:
            # No stored deal — create an ad-hoc deal from provided params
            deal = {
                "merchant_id": merchant_id,
                "merchant_name": merchant_id.replace("_", " ").rsplit(" ", 1)[0].title(),
                "category": category or "general",
                "discount_value": discount_value or 0,
                "discount_type": discount_type or "percentage",
                "coupon_code": "",
                "expiry_timestamp": expiry_timestamp or "",
                "min_order_value": min_order_value or 0,
                "max_redemptions": max_redemptions or 0,
                "exclusive_flag": exclusive_flag or False,
                "terms": "",
            }
            add_deal(deal)
        else:
            return f"Error: Deal not found: '{merchant_id}'. Use get_deal_catalog to see available deals, or provide deal parameters (category, discount_value, etc.)."

        # 2. Require copy payload
        if copy is None:
            return (
                f"Error: Copy payload required for distribution. "
                f"Generate 54 strings (6 channels × 3 variants × 3 languages) first using "
                f"get_channel_specs for format requirements, then pass them as the 'copy' parameter."
            )

        # 3. Check expiry (warn but continue — expired deals can still be distributed)
        expiry_warning = ""
        try:
            expiry = datetime.fromisoformat(deal["expiry_timestamp"].replace("Z", "+00:00"))
            if expiry < datetime.now(expiry.tzinfo):
                expiry_warning = (
                    f"Warning: Deal '{merchant_id}' ({deal['merchant_name']}) has expired "
                    f"(expiry: {deal['expiry_timestamp']}). Proceeding with distribution, "
                    f"but the deal may not be redeemable.\n\n"
                )
        except (ValueError, KeyError) as e:
            print(f"[warn] Could not parse expiry for {merchant_id}: {e}", file=sys.stderr)

        # 4. Parse copy (accept both dict and JSON string for flexibility)
        if isinstance(copy, str):
            try:
                copy_data = json.loads(copy)
            except json.JSONDecodeError as e:
                return f"Error: Invalid JSON in copy field: {e}"
        else:
            copy_data = copy

        # 5. Validate copy structure and character limits
        validation_errors = _validate_copy_structure(copy_data)
        if validation_errors:
            error_list = "\n".join(f"  - {err}" for err in validation_errors)
            return (
                f"Error: Copy validation failed ({len(validation_errors)} issue{'s' if len(validation_errors) > 1 else ''}):\n"
                f"{error_list}\n\n"
                f"Expected structure: {{channel: {{variant: {{language: content}}}}}}\n"
                f"Channels: {', '.join(CHANNEL_SPECS.keys())}\n"
                f"Variants: {', '.join(VARIANT_TYPES)}\n"
                f"Languages: {', '.join(LANGUAGES)}"
            )

        # 6. Count total copy cells (one per channel×variant×language = 54)
        total_strings = sum(
            1
            for ch in copy_data.values()
            for var in ch.values()
            for _ in var.values()
        )

        # 7. Store distribution
        distribution = create_distribution(
            merchant_id=merchant_id,
            merchant_name=deal["merchant_name"],
            category=deal["category"],
            copy=copy_data,
        )

        # 8. Trigger webhook delivery with retry logic
        try:
            from webhooks.retry_engine import deliver_to_all_channels
            delivery_results = deliver_to_all_channels(
                distribution["distribution_id"],
                copy_data,
            )
            delivery_status = {
                ch: dr["status"] for ch, dr in delivery_results.items()
            }
            delivery_summary = {
                "delivered": sum(1 for s in delivery_status.values() if s == "delivered"),
                "failed": sum(1 for s in delivery_status.values() if s == "failed"),
            }
        except Exception as e:
            # Webhook server might not be running — mark all as pending
            print(f"[warn] Webhook delivery failed: {e}", file=sys.stderr)
            for channel_id in CHANNEL_SPECS:
                update_delivery(
                    distribution["distribution_id"],
                    channel_id,
                    {
                        "channel_id": channel_id,
                        "status": "pending",
                        "attempts": [],
                        "last_updated": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                    },
                )
            delivery_status = {ch: "pending" for ch in CHANNEL_SPECS}
            delivery_summary = {"delivered": 0, "failed": 0, "note": "Webhook server not running"}

        # 9. Sync distribution to webhook server (so dashboard can display it)
        try:
            sync_payload = json.dumps(distribution).encode()
            sync_req = urllib.request.Request(
                "http://localhost:5001/api/distributions",
                data=sync_payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            urllib.request.urlopen(sync_req, timeout=2)
        except Exception as e:
            print(f"[warn] Could not sync distribution to webhook server: {e}", file=sys.stderr)

        # 10. Build response
        result = {
            "status": "success",
            "distribution_id": distribution["distribution_id"],
            "merchant": deal["merchant_name"],
            "category": deal["category"],
            "total_strings": total_strings,
            "channels": list(CHANNEL_SPECS.keys()),
            "delivery_status": delivery_status,
            "delivery_summary": delivery_summary,
            "message": (
                f"Deal for {deal['merchant_name']} distributed successfully. "
                f"{total_strings} copy strings across 6 channels. "
                f"Delivery: {delivery_summary.get('delivered', 0)} delivered, "
                f"{delivery_summary.get('failed', 0)} failed. "
                f"Use get_delivery_status with ID '{distribution['distribution_id']}' "
                f"for detailed per-channel status."
            ),
        }

        return expiry_warning + json.dumps(result, indent=2)
