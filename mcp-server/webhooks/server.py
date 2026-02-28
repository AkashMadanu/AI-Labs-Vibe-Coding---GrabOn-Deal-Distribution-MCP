"""Webhook simulation server — 6 endpoints with configurable failure rates.

Each channel has an independent failure rate. Endpoints accept POST requests
with deal copy and return success/failure based on the configured probability.
"""
import json
import os
import random
import re
import sys
import time
from datetime import datetime, timedelta, timezone
from flask import Flask, request, jsonify, Response, stream_with_context
from flask_cors import CORS

# Add mcp-server to path for data module imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

# Load .env file (simple approach — no extra dependency)
_env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
if os.path.exists(_env_path):
    with open(_env_path) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, val = line.split("=", 1)
                os.environ.setdefault(key.strip(), val.strip())

app = Flask(__name__)
CORS(app)


# Ensure ALL errors return JSON, not HTML
@app.errorhandler(400)
@app.errorhandler(404)
@app.errorhandler(405)
@app.errorhandler(500)
def handle_error(e):
    return jsonify({"error": str(e)}), getattr(e, "code", 500)


# Local in-memory store for distributions synced from MCP server
_distributions_store: dict[str, dict] = {}

# Configurable failure rates per channel (evaluators can see these)
FAILURE_RATES: dict[str, float] = {
    "email": 0.10,              # 10% failure
    "whatsapp": 0.20,           # 20% failure
    "push_notification": 0.15,  # 15% failure
    "glance_lockscreen": 0.05,  # 5% failure
    "payu_checkout_banner": 0.10,  # 10% failure
    "instagram": 0.25,          # 25% failure
}


@app.route("/", methods=["GET"])
def index():
    """Root status page — confirms server is running."""
    return jsonify({
        "service": "GrabOn Webhook Simulation Server",
        "status": "running",
        "endpoints": {
            "webhooks": "POST /webhook/<channel_id> — 6 channels (email, whatsapp, push_notification, glance_lockscreen, payu_checkout_banner, instagram)",
            "config": "GET/POST /api/config — view/update failure rates",
            "distributions": "GET/POST /api/distributions — synced distribution records",
            "send_email": "POST /api/send-email — send real email via Resend",
            "deals": "GET /api/deals — list all deals",
            "channels": "GET /api/channels — list channel specs",
        },
        "failure_rates": FAILURE_RATES,
    })


def _simulate_delivery(channel_id: str) -> tuple[bool, int, str | None]:
    """Simulate a webhook delivery. Returns (success, status_code, error_message)."""
    rate = FAILURE_RATES.get(channel_id, 0.10)
    if random.random() < rate:
        errors = [
            (503, "Service temporarily unavailable"),
            (500, "Internal server error"),
            (429, "Rate limit exceeded"),
            (502, "Bad gateway"),
        ]
        code, msg = random.choice(errors)
        return False, code, msg
    return True, 200, None


@app.route("/webhook/<channel_id>", methods=["POST"])
def webhook_endpoint(channel_id: str):
    """Receive deal copy for a channel. Simulates delivery success/failure."""
    if channel_id not in FAILURE_RATES:
        return jsonify({"error": f"Unknown channel: {channel_id}"}), 404

    success, status_code, error = _simulate_delivery(channel_id)

    if success:
        return jsonify({
            "status": "delivered",
            "channel": channel_id,
            "message": f"Copy delivered to {channel_id} successfully",
        }), 200
    else:
        return jsonify({
            "status": "failed",
            "channel": channel_id,
            "error": error,
        }), status_code


@app.route("/api/config", methods=["GET"])
def get_config():
    """Return current failure rate configuration (for dashboard)."""
    return jsonify(FAILURE_RATES)


@app.route("/api/config", methods=["POST"])
def update_config():
    """Update failure rates (for demo/testing)."""
    data = request.get_json()
    if not data:
        return jsonify({"error": "No JSON body provided"}), 400
    for channel_id, rate in data.items():
        if channel_id in FAILURE_RATES and isinstance(rate, (int, float)):
            FAILURE_RATES[channel_id] = max(0.0, min(1.0, float(rate)))
    return jsonify(FAILURE_RATES)


# ── Dashboard API endpoints ──────────────────────────────

@app.route("/api/distributions", methods=["GET"])
def list_distributions():
    """List all distributions (for dashboard)."""
    distributions = sorted(
        _distributions_store.values(),
        key=lambda d: d.get("created_at", ""),
        reverse=True,
    )
    return jsonify(distributions)


@app.route("/api/distributions", methods=["POST"])
def receive_distribution():
    """Receive a distribution record synced from the MCP server."""
    data = request.get_json()
    if not data or "distribution_id" not in data:
        return jsonify({"error": "Invalid distribution data"}), 400
    _distributions_store[data["distribution_id"]] = data
    return jsonify({"status": "stored", "id": data["distribution_id"]}), 201


@app.route("/api/distributions/<distribution_id>", methods=["GET"])
def get_distribution_detail(distribution_id: str):
    """Get a single distribution with full delivery logs (for dashboard)."""
    dist = _distributions_store.get(distribution_id)
    if not dist:
        return jsonify({"error": f"Not found: {distribution_id}"}), 404
    return jsonify(dist)


@app.route("/api/deals", methods=["GET"])
def list_deals():
    """List all available deals (for dashboard)."""
    from data.deals import get_all_deals
    return jsonify(get_all_deals())


@app.route("/api/deals", methods=["POST"])
def create_deal_api():
    """Create a new deal from the dashboard."""
    from data.deals import add_deal, DEALS, CATEGORIES

    data = request.get_json()
    if not data:
        return jsonify({"error": "No JSON body"}), 400

    required = ["merchant_name", "category", "discount_value", "discount_type", "coupon_code"]
    missing = [f for f in required if f not in data]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    if data["category"] not in CATEGORIES:
        return jsonify({"error": f"Invalid category. Valid: {', '.join(CATEGORIES)}"}), 400

    if data["discount_type"] not in ("percentage", "flat"):
        return jsonify({"error": "discount_type must be 'percentage' or 'flat'"}), 400

    # Validate discount value
    try:
        dv = int(data["discount_value"])
    except (ValueError, TypeError):
        return jsonify({"error": "discount_value must be a number"}), 400
    if dv <= 0:
        return jsonify({"error": "discount_value must be positive"}), 400
    if data["discount_type"] == "percentage" and dv > 100:
        return jsonify({"error": "Percentage discount cannot exceed 100"}), 400

    # Validate merchant_name length
    if len(data["merchant_name"].strip()) > 100:
        return jsonify({"error": "merchant_name too long (max 100 chars)"}), 400

    # Auto-generate merchant_id
    base = data["merchant_name"].lower().replace(" ", "_").replace("-", "_")
    base = "".join(c for c in base if c.isalnum() or c == "_") or "deal"
    counter = 1
    while f"{base}_{counter:03d}" in DEALS:
        counter += 1
    merchant_id = f"{base}_{counter:03d}"

    try:
        deal = {
            "merchant_id": merchant_id,
            "merchant_name": data["merchant_name"].strip(),
            "category": data["category"],
            "discount_value": dv,
            "discount_type": data["discount_type"],
            "coupon_code": data.get("coupon_code", "").strip().upper(),
            "expiry_timestamp": (datetime.now(timezone.utc) + timedelta(days=int(data.get("expiry_days", 7)))).strftime("%Y-%m-%dT%H:%M:%S") + "Z",
            "min_order_value": int(data.get("min_order_value", 0)),
            "max_redemptions": int(data.get("max_redemptions", 10000)),
            "exclusive_flag": bool(data.get("exclusive_flag", False)),
            "terms": data.get("terms", ""),
        }
    except (ValueError, TypeError) as e:
        return jsonify({"error": f"Invalid field value: {e}"}), 400

    add_deal(deal)
    return jsonify({"status": "created", "deal": deal}), 201


@app.route("/api/distribute", methods=["POST"])
def distribute_deal_api():
    """Trigger a deal distribution from the dashboard — synchronous."""
    from data.deals import get_deal
    from data.store import create_distribution
    from webhooks.retry_engine import deliver_to_all_channels

    data = request.get_json()
    merchant_id = data.get("merchant_id") if data else None
    if not merchant_id:
        return jsonify({"error": "Missing merchant_id"}), 400

    deal = get_deal(merchant_id)
    if not deal:
        return jsonify({"error": f"Deal not found: {merchant_id}"}), 404

    # Load copy: try request body first, then sample_copy file
    copy_data = data.get("copy")
    if not copy_data:
        copy_path = os.path.join(os.path.dirname(__file__), "..", "data", "sample_copy", f"{merchant_id}.json")
        if os.path.exists(copy_path):
            with open(copy_path, encoding="utf-8") as f:
                loaded = json.load(f)
                copy_data = loaded.get("copy", loaded)

    if not copy_data:
        return jsonify({"error": f"No copy available for {merchant_id}. Generate copy via Claude Desktop first."}), 400

    distribution = create_distribution(
        merchant_id=merchant_id,
        merchant_name=deal["merchant_name"],
        category=deal["category"],
        copy=copy_data,
    )

    delivery_results = deliver_to_all_channels(distribution["distribution_id"], copy_data)
    distribution["deliveries"] = delivery_results
    _distributions_store[distribution["distribution_id"]] = distribution

    return jsonify(distribution), 200


@app.route("/api/distribute/stream", methods=["POST"])
def distribute_deal_stream():
    """Trigger distribution with SSE streaming — channels light up one by one."""
    try:
        from data.deals import get_deal
        from data.channels import CHANNEL_SPECS
        from data.store import create_distribution
        from webhooks.retry_engine import deliver_to_channel
    except Exception as e:
        print(f"[error] distribute/stream import failed: {e}", file=sys.stderr)
        return jsonify({"error": f"Server import error: {e}"}), 500

    data = request.get_json()
    merchant_id = data.get("merchant_id") if data else None
    if not merchant_id:
        return jsonify({"error": "Missing merchant_id"}), 400

    deal = get_deal(merchant_id)
    if not deal:
        return jsonify({"error": f"Deal not found: {merchant_id}"}), 404

    copy_data = data.get("copy")
    if not copy_data:
        copy_path = os.path.join(os.path.dirname(__file__), "..", "data", "sample_copy", f"{merchant_id}.json")
        if os.path.exists(copy_path):
            with open(copy_path, encoding="utf-8") as f:
                loaded = json.load(f)
                copy_data = loaded.get("copy", loaded)

    if not copy_data:
        return jsonify({"error": f"No copy available for {merchant_id}. Generate copy via Claude Desktop first."}), 400

    try:
        distribution = create_distribution(
            merchant_id=merchant_id,
            merchant_name=deal["merchant_name"],
            category=deal["category"],
            copy=copy_data,
        )
        _distributions_store[distribution["distribution_id"]] = distribution
    except Exception as e:
        print(f"[error] distribute/stream setup failed: {e}", file=sys.stderr)
        return jsonify({"error": f"Distribution setup failed: {e}"}), 500

    def generate():
        try:
            for channel_id in CHANNEL_SPECS:
                channel_copy = copy_data.get(channel_id, {})
                yield f"data: {json.dumps({'event': 'channel_start', 'channel': channel_id})}\n\n"

                result = deliver_to_channel(distribution["distribution_id"], channel_id, channel_copy)
                distribution["deliveries"][channel_id] = result
                _distributions_store[distribution["distribution_id"]] = distribution

                yield f"data: {json.dumps({'event': 'channel_done', 'channel': channel_id, 'status': result['status'], 'attempts': len(result['attempts'])})}\n\n"

            yield f"data: {json.dumps({'event': 'complete', 'distribution_id': distribution['distribution_id']})}\n\n"
        except Exception as e:
            print(f"[error] SSE stream failed: {e}", file=sys.stderr)
            import traceback
            traceback.print_exc(file=sys.stderr)
            yield f"data: {json.dumps({'event': 'error', 'message': str(e)})}\n\n"

    return Response(stream_with_context(generate()), mimetype="text/event-stream")


@app.route("/api/channels", methods=["GET"])
def list_channels():
    """List all channel specs (for dashboard)."""
    from data.channels import get_all_channels
    return jsonify(get_all_channels())


# ── Real Email Sending (Resend) ──────────────────────────

@app.route("/api/send-email", methods=["POST"])
def send_real_email():
    """Send a real email using Resend API. Requires RESEND_API_KEY env var."""
    api_key = os.environ.get("RESEND_API_KEY")
    if not api_key:
        return jsonify({"error": "RESEND_API_KEY not configured"}), 500

    data = request.get_json()
    if not data:
        return jsonify({"error": "No JSON body provided"}), 400

    to_email = data.get("to")
    subject = data.get("subject", "GrabOn Deal")
    body_html = data.get("body", "")

    if not to_email:
        return jsonify({"error": "Missing 'to' email address"}), 400

    try:
        import resend
        resend.api_key = api_key

        result = resend.Emails.send({
            "from": "GrabOn Deals <onboarding@resend.dev>",
            "to": [to_email],
            "subject": subject,
            "html": body_html,
        })
        return jsonify({"status": "sent", "id": result.get("id", "unknown")}), 200
    except Exception as e:
        return jsonify({"error": f"Failed to send: {str(e)}"}), 500


if __name__ == "__main__":
    print("Webhook simulation server starting on http://localhost:5001")
    print(f"Failure rates: {json.dumps(FAILURE_RATES, indent=2)}")
    resend_key = os.environ.get("RESEND_API_KEY")
    print(f"Resend email: {'configured' if resend_key else 'NOT configured (set RESEND_API_KEY in .env)'}")
    app.run(host="0.0.0.0", port=5001, debug=False, threaded=True)
