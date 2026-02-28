import type { Deal, ChannelCopy, ChannelSpec } from "../types"

// Sample deals (matches mcp-server/data/deals.py)
export const SAMPLE_DEALS: Deal[] = [
  { merchant_id: "myntra_001", merchant_name: "Myntra", category: "fashion", discount_value: 40, discount_type: "percentage", coupon_code: "STYLE40", expiry_timestamp: "", min_order_value: 799, max_redemptions: 50000, exclusive_flag: false, terms: "Valid on select styles." },
  { merchant_id: "ajio_001", merchant_name: "AJIO", category: "fashion", discount_value: 500, discount_type: "flat", coupon_code: "AJIO500", expiry_timestamp: "", min_order_value: 1999, max_redemptions: 20000, exclusive_flag: true, terms: "Exclusive on GrabOn." },
  { merchant_id: "zomato_001", merchant_name: "Zomato", category: "food", discount_value: 60, discount_type: "percentage", coupon_code: "ZOMATO60", expiry_timestamp: "", min_order_value: 199, max_redemptions: 100000, exclusive_flag: false, terms: "Up to ₹120 off." },
  { merchant_id: "swiggy_001", merchant_name: "Swiggy", category: "food", discount_value: 150, discount_type: "flat", coupon_code: "SWIGGY150", expiry_timestamp: "", min_order_value: 499, max_redemptions: 75000, exclusive_flag: false, terms: "Select cities only." },
  { merchant_id: "makemytrip_001", merchant_name: "MakeMyTrip", category: "travel", discount_value: 2400, discount_type: "flat", coupon_code: "MMTGO", expiry_timestamp: "", min_order_value: 8000, max_redemptions: 30000, exclusive_flag: false, terms: "Domestic flights only." },
  { merchant_id: "goibibo_001", merchant_name: "Goibibo", category: "travel", discount_value: 25, discount_type: "percentage", coupon_code: "GOHOTEL25", expiry_timestamp: "", min_order_value: 3000, max_redemptions: 25000, exclusive_flag: false, terms: "Hotel bookings only." },
  { merchant_id: "boat_001", merchant_name: "boAt", category: "electronics", discount_value: 30, discount_type: "percentage", coupon_code: "BOAT30", expiry_timestamp: "", min_order_value: 999, max_redemptions: 40000, exclusive_flag: false, terms: "Headphones & speakers." },
  { merchant_id: "croma_001", merchant_name: "Croma", category: "electronics", discount_value: 3000, discount_type: "flat", coupon_code: "CROMA3K", expiry_timestamp: "", min_order_value: 15000, max_redemptions: 15000, exclusive_flag: false, terms: "Laptops & tablets only." },
  { merchant_id: "nykaa_001", merchant_name: "Nykaa", category: "health", discount_value: 20, discount_type: "percentage", coupon_code: "NYKAA20", expiry_timestamp: "", min_order_value: 599, max_redemptions: 60000, exclusive_flag: false, terms: "Beauty & wellness." },
  { merchant_id: "pharmeasy_001", merchant_name: "PharmEasy", category: "health", discount_value: 25, discount_type: "percentage", coupon_code: "PHARM25", expiry_timestamp: "", min_order_value: 750, max_redemptions: 50000, exclusive_flag: false, terms: "Medicines & health devices." },
]

// Channel specs (matches mcp-server/data/channels.py)
export const CHANNEL_SPECS: Record<string, ChannelSpec> = {
  email: { channel_id: "email", display_name: "Email", fields: { subject: { max_chars: 60, required: true }, body: { max_chars: 500, required: true }, cta: { max_chars: 30, required: true } }, supports_html: true, supports_emoji: false, tone: "professional", description: "Email campaign" },
  whatsapp: { channel_id: "whatsapp", display_name: "WhatsApp", fields: { message: { max_chars: 160, required: true } }, supports_html: false, supports_emoji: true, tone: "casual-conversational", description: "WhatsApp message" },
  push_notification: { channel_id: "push_notification", display_name: "Push Notification", fields: { title: { max_chars: 50, required: true }, body: { max_chars: 100, required: true } }, supports_html: false, supports_emoji: true, tone: "attention-grabbing", description: "Mobile push notification" },
  glance_lockscreen: { channel_id: "glance_lockscreen", display_name: "Glance Lock Screen", fields: { card_text: { max_chars: 160, required: true } }, supports_html: false, supports_emoji: false, tone: "zero-context", description: "Lock screen card" },
  payu_checkout_banner: { channel_id: "payu_checkout_banner", display_name: "PayU Checkout", fields: { banner_text: { max_chars: 40, required: true } }, supports_html: false, supports_emoji: false, tone: "action-oriented", description: "Checkout banner" },
  instagram: { channel_id: "instagram", display_name: "Instagram", fields: { caption: { max_chars: 300, required: true }, hashtags: { max_chars: 200, required: true } }, supports_html: false, supports_emoji: true, tone: "social-engaging", description: "Instagram post" },
}

// Cache for loaded sample copy
const copyCache: Record<string, ChannelCopy> = {}

export async function loadSampleCopy(merchantId: string): Promise<ChannelCopy | null> {
  if (copyCache[merchantId]) return copyCache[merchantId]
  try {
    const res = await fetch(`/data/${merchantId}.json`)
    if (!res.ok) return null
    const data = await res.json()
    copyCache[merchantId] = data.copy
    return data.copy
  } catch {
    return null
  }
}
