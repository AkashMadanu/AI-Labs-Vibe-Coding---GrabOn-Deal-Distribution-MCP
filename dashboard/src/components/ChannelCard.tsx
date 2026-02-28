import { useState } from "react"
import type { ChannelId, CopyContent, DeliveryRecord } from "../types"
import { CHANNEL_ICONS } from "../types"
import { CHANNEL_SPECS } from "../api/sampleData"
import { sendEmail } from "../api/client"

function getFullText(content: CopyContent | null, fields: [string, { max_chars: number }][]): string {
  if (!content) return ""
  if (typeof content === "string") return content
  return fields
    .map(([name]) => (content as Record<string, string>)[name] ?? "")
    .filter(Boolean)
    .join("\n\n")
}

function getDeepLink(channelId: ChannelId, content: CopyContent | null, _fields: [string, { max_chars: number }][]): { label: string; action: () => void } | null {
  if (!content) return null

  if (channelId === "email" && typeof content === "object") {
    const c = content as Record<string, string>
    return {
      label: "Open in Email",
      action: () => {
        const params = new URLSearchParams({
          subject: c.subject ?? "",
          body: (c.body ?? "").replace(/<[^>]*>/g, ""),
        })
        window.open(`mailto:?${params.toString()}`)
      },
    }
  }

  if (channelId === "whatsapp" && typeof content === "string") {
    return {
      label: "Send via WhatsApp",
      action: () => {
        window.open(`https://wa.me/?text=${encodeURIComponent(content)}`, "_blank")
      },
    }
  }

  if (channelId === "instagram" && typeof content === "object") {
    const c = content as Record<string, string>
    const text = [c.caption, c.hashtags].filter(Boolean).join("\n\n")
    return {
      label: "Open Instagram",
      action: () => {
        navigator.clipboard.writeText(text)
        window.open("https://www.instagram.com/", "_blank")
      },
    }
  }

  return null
}

interface Props {
  channelId: ChannelId
  content: CopyContent | null
  delivery?: DeliveryRecord
}

function charCount(text: string, max: number) {
  const len = text.length
  const exceeded = len > max
  const pct = (len / max) * 100
  const color = exceeded ? "text-red-600 font-semibold" : pct > 85 ? "text-amber-600" : "text-gray-400"
  return (
    <span className={`text-xs ${color}`}>
      {len}/{max}{exceeded && <span className="ml-1 px-1 bg-red-100 rounded">OVER</span>}
    </span>
  )
}

function StatusDot({ status }: { status?: string }) {
  const colors: Record<string, string> = {
    delivered: "bg-green-500",
    failed: "bg-red-500",
    retrying: "bg-amber-500 animate-pulse",
    pending: "bg-gray-300",
  }
  return (
    <span
      className={`inline-block w-2.5 h-2.5 rounded-full ${colors[status ?? "pending"] ?? colors.pending}`}
      title={status ?? "pending"}
    />
  )
}

export function ChannelCard({ channelId, content, delivery }: Props) {
  const spec = CHANNEL_SPECS[channelId]
  const [copied, setCopied] = useState(false)
  const [emailTo, setEmailTo] = useState("")
  const [emailStatus, setEmailStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")
  const [emailError, setEmailError] = useState("")
  if (!spec) return null

  const fields = Object.entries(spec.fields)
  const icon = CHANNEL_ICONS[channelId]
  const deepLink = getDeepLink(channelId, content, fields)

  const handleCopy = () => {
    const text = getFullText(content, fields)
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSendEmail = async () => {
    if (!emailTo || !content || typeof content !== "object") return
    const c = content as Record<string, string>
    setEmailStatus("sending")
    setEmailError("")
    try {
      await sendEmail(emailTo, c.subject ?? "GrabOn Deal", c.body ?? "")
      setEmailStatus("sent")
      setTimeout(() => setEmailStatus("idle"), 3000)
    } catch (err) {
      setEmailStatus("error")
      setEmailError(err instanceof Error ? err.message : "Send failed")
      setTimeout(() => setEmailStatus("idle"), 4000)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <span className="font-semibold text-sm text-gray-900">{spec.display_name}</span>
        </div>
        <div className="flex items-center gap-2">
          {delivery && (
            <span className="text-xs text-gray-500">
              {delivery.attempts.length} attempt{delivery.attempts.length !== 1 ? "s" : ""}
            </span>
          )}
          <StatusDot status={delivery?.status} />
        </div>
      </div>

      {/* Copy content */}
      <div className="px-4 py-3 space-y-3">
        {content === null ? (
          <p className="text-sm text-gray-400 italic">No copy loaded</p>
        ) : typeof content === "string" ? (
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                {fields[0]?.[0] ?? "text"}
              </span>
              {charCount(content, fields[0]?.[1]?.max_chars ?? 160)}
            </div>
            <p className="text-sm text-gray-800 leading-relaxed bg-gray-50 rounded-lg p-3">
              {content}
            </p>
          </div>
        ) : (
          fields.map(([fieldName, fieldSpec]) => {
            const text = typeof content === "object" && content !== null
              ? (content as Record<string, string>)[fieldName]
              : undefined
            if (!text) return (
              <div key={fieldName} className="text-xs text-gray-300 italic">Missing: {fieldName}</div>
            )
            return (
              <div key={fieldName}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    {fieldName}
                  </span>
                  {charCount(text, fieldSpec.max_chars)}
                </div>
                <p className={`text-sm text-gray-800 leading-relaxed bg-gray-50 rounded-lg p-3 ${
                  fieldName === "hashtags" ? "text-blue-600" : ""
                }`}>
                  {text}
                </p>
              </div>
            )
          })
        )}
      </div>

      {/* Channel meta + action buttons */}
      <div className="px-4 py-2 border-t border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className={`text-xs px-2 py-0.5 rounded-full ${spec.supports_emoji ? "bg-yellow-50 text-yellow-700" : "bg-gray-50 text-gray-500"}`}>
            {spec.supports_emoji ? "Emoji ✓" : "No emoji"}
          </span>
          <span className="text-xs text-gray-400">{spec.tone}</span>
        </div>
        {content && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="text-xs px-2 py-1 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
            {deepLink && (
              <button
                onClick={deepLink.action}
                className="text-xs px-2 py-1 rounded border border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-800 font-medium"
              >
                {deepLink.label}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Real email sending (email channel only) */}
      {channelId === "email" && content && typeof content === "object" && (
        <div className="px-4 py-3 border-t border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
          <p className="text-xs font-medium text-blue-700 mb-2">Send Real Email</p>
          <div className="flex gap-2">
            <input
              type="email"
              placeholder="recipient@example.com"
              value={emailTo}
              onChange={(e) => setEmailTo(e.target.value)}
              className="flex-1 text-xs px-2 py-1.5 rounded border border-blue-200 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
            />
            <button
              onClick={handleSendEmail}
              disabled={!emailTo || emailStatus === "sending"}
              className={`text-xs px-3 py-1.5 rounded font-medium transition-colors ${
                emailStatus === "sent"
                  ? "bg-green-500 text-white"
                  : emailStatus === "error"
                  ? "bg-red-500 text-white"
                  : emailStatus === "sending"
                  ? "bg-blue-300 text-white cursor-wait"
                  : "bg-blue-600 text-white hover:bg-blue-700"
              }`}
            >
              {emailStatus === "sending" ? "Sending..." : emailStatus === "sent" ? "Sent!" : emailStatus === "error" ? "Failed" : "Send"}
            </button>
          </div>
          {emailStatus === "error" && emailError && (
            <p className="text-xs text-red-600 mt-1">{emailError}</p>
          )}
          {emailStatus === "sent" && (
            <p className="text-xs text-green-600 mt-1">Email delivered to {emailTo}!</p>
          )}
        </div>
      )}
    </div>
  )
}
