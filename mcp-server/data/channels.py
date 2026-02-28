"""Channel specifications — stored as config, not hardcoded in tool logic.

Adding a 7th channel = add one dict entry here. No code changes needed.
"""

CHANNEL_SPECS: dict[str, dict] = {
    "email": {
        "channel_id": "email",
        "display_name": "Email",
        "fields": {
            "subject": {"max_chars": 60, "required": True},
            "body": {"max_chars": 500, "required": True},
            "cta": {"max_chars": 30, "required": True},
        },
        "supports_html": True,
        "supports_emoji": False,
        "tone": "professional",
        "description": "Email campaign with subject line, HTML body, and call-to-action button.",
    },
    "whatsapp": {
        "channel_id": "whatsapp",
        "display_name": "WhatsApp",
        "fields": {
            "message": {"max_chars": 160, "required": True},
        },
        "supports_html": False,
        "supports_emoji": True,
        "tone": "casual-conversational",
        "description": "WhatsApp message. Must fit 160 chars including emoji. Casual tone.",
    },
    "push_notification": {
        "channel_id": "push_notification",
        "display_name": "Push Notification",
        "fields": {
            "title": {"max_chars": 50, "required": True},
            "body": {"max_chars": 100, "required": True},
        },
        "supports_html": False,
        "supports_emoji": True,
        "tone": "attention-grabbing",
        "description": "Mobile push notification. Title grabs attention, body delivers the deal.",
    },
    "glance_lockscreen": {
        "channel_id": "glance_lockscreen",
        "display_name": "Glance Lock Screen",
        "fields": {
            "card_text": {"max_chars": 160, "required": True},
        },
        "supports_html": False,
        "supports_emoji": False,
        "tone": "zero-context-compelling",
        "description": "Lock screen card. User has ZERO context — must be self-explanatory and compelling.",
    },
    "payu_checkout_banner": {
        "channel_id": "payu_checkout_banner",
        "display_name": "PayU Checkout Banner",
        "fields": {
            "banner_text": {"max_chars": 40, "required": True},
        },
        "supports_html": False,
        "supports_emoji": False,
        "tone": "action-oriented",
        "description": "Checkout page banner. Ultra-short (40 chars). Action verb required.",
    },
    "instagram": {
        "channel_id": "instagram",
        "display_name": "Instagram",
        "fields": {
            "caption": {"max_chars": 300, "required": True},
            "hashtags": {"max_chars": 200, "required": True},
        },
        "supports_html": False,
        "supports_emoji": True,
        "tone": "social-engaging",
        "description": "Instagram post with engaging caption and relevant hashtags.",
    },
}

VARIANT_TYPES = ["urgency", "value", "social_proof"]

LANGUAGES = ["en", "hi", "te"]

LANGUAGE_NAMES = {
    "en": "English",
    "hi": "Hindi",
    "te": "Telugu",
}


def get_all_channels() -> list[dict]:
    """Return all channel specs as a list."""
    return list(CHANNEL_SPECS.values())


def get_channel(channel_id: str) -> dict | None:
    """Return a single channel spec by ID, or None."""
    return CHANNEL_SPECS.get(channel_id)


def validate_copy_length(channel_id: str, field: str, text: str) -> tuple[bool, str]:
    """Check if text fits within the channel's character limit for a field.

    Returns (is_valid, message).
    """
    channel = CHANNEL_SPECS.get(channel_id)
    if not channel:
        return False, f"Unknown channel: {channel_id}"

    field_spec = channel["fields"].get(field)
    if not field_spec:
        return False, f"Unknown field '{field}' for channel '{channel_id}'"

    max_chars = field_spec["max_chars"]
    actual = len(text)
    if actual > max_chars:
        return False, f"{channel_id}.{field}: {actual}/{max_chars} chars (over by {actual - max_chars})"

    return True, f"{channel_id}.{field}: {actual}/{max_chars} chars OK"
