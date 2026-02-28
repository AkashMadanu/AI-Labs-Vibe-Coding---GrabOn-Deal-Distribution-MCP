// ── Channel specs ────────────────────────────────────
export interface FieldSpec {
  max_chars: number
  required: boolean
}

export interface ChannelSpec {
  channel_id: string
  display_name: string
  fields: Record<string, FieldSpec>
  supports_html: boolean
  supports_emoji: boolean
  tone: string
  description: string
}

// ── Deal ─────────────────────────────────────────────
export interface Deal {
  merchant_id: string
  merchant_name: string
  category: string
  discount_value: number
  discount_type: "percentage" | "flat"
  coupon_code: string
  expiry_timestamp: string
  min_order_value: number
  max_redemptions: number
  exclusive_flag: boolean
  terms: string
}

// ── Copy structure ───────────────────────────────────
export type CopyContent = string | Record<string, string>
export type LanguageMap = Record<Language, CopyContent>
export type VariantMap = Record<Variant, LanguageMap>
export type ChannelCopy = Record<ChannelId, VariantMap>

// ── Delivery ─────────────────────────────────────────
export interface DeliveryAttempt {
  attempt_number: number
  timestamp: string
  status: string
  status_code: number | null
  error: string | null
  latency_ms: number | null
}

export interface DeliveryRecord {
  channel_id: string
  status: "delivered" | "failed" | "pending" | "retrying"
  attempts: DeliveryAttempt[]
  last_updated: string
}

// ── Distribution ─────────────────────────────────────
export interface Distribution {
  distribution_id: string
  merchant_id: string
  merchant_name: string
  category: string
  created_at: string
  copy: ChannelCopy
  deliveries: Record<string, DeliveryRecord>
}

// ── Enums ────────────────────────────────────────────
export type ChannelId =
  | "email"
  | "whatsapp"
  | "push_notification"
  | "glance_lockscreen"
  | "payu_checkout_banner"
  | "instagram"

export type Variant = "urgency" | "value" | "social_proof"
export type Language = "en" | "hi" | "te"

export const CHANNEL_IDS: ChannelId[] = [
  "email",
  "whatsapp",
  "push_notification",
  "glance_lockscreen",
  "payu_checkout_banner",
  "instagram",
]

export const VARIANTS: Variant[] = ["urgency", "value", "social_proof"]
export const LANGUAGES: Language[] = ["en", "hi", "te"]

export const VARIANT_LABELS: Record<Variant, string> = {
  urgency: "Urgency",
  value: "Value",
  social_proof: "Social Proof",
}

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  hi: "Hindi",
  te: "Telugu",
}

export const CHANNEL_ICONS: Record<ChannelId, string> = {
  email: "📧",
  whatsapp: "💬",
  push_notification: "🔔",
  glance_lockscreen: "📱",
  payu_checkout_banner: "💳",
  instagram: "📸",
}
