import type { DeliveryRecord, ChannelId, ChannelCopy, Variant, Language, CopyContent } from "../types"
import { CHANNEL_IDS, CHANNEL_ICONS } from "../types"
import { CHANNEL_SPECS } from "../api/sampleData"

interface Props {
  deliveries: Record<string, DeliveryRecord>
  copy?: ChannelCopy | null
  variant?: Variant
  language?: Language
}

function statusColor(status: string): string {
  switch (status) {
    case "delivered": return "text-green-600 bg-green-50"
    case "failed": return "text-red-600 bg-red-50"
    case "retrying": return "text-amber-600 bg-amber-50"
    default: return "text-gray-500 bg-gray-50"
  }
}

function renderCopyContent(content: CopyContent, fields: [string, { max_chars: number }][]) {
  if (typeof content === "string") {
    return (
      <p className="text-xs text-gray-700 leading-relaxed bg-gray-50 rounded px-2 py-1.5 mt-1 break-words">
        {content}
      </p>
    )
  }
  return (
    <div className="mt-1 space-y-1">
      {fields.map(([fieldName]) => {
        const text = (content as Record<string, string>)[fieldName]
        if (!text) return null
        return (
          <div key={fieldName}>
            <span className="text-[10px] font-medium text-gray-400 uppercase">{fieldName}</span>
            <p className={`text-xs text-gray-700 leading-relaxed bg-gray-50 rounded px-2 py-1.5 break-words ${
              fieldName === "hashtags" ? "text-blue-600" : ""
            }`}>
              {text}
            </p>
          </div>
        )
      })}
    </div>
  )
}

export function DeliveryPanel({ deliveries, copy, variant, language }: Props) {
  const channels = CHANNEL_IDS.filter((id) => deliveries[id])

  if (channels.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
        <p className="text-gray-400 text-sm">No delivery data yet. Distribute a deal via the MCP server to see delivery statuses.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
        <h3 className="font-semibold text-sm text-gray-900">Delivery Status</h3>
      </div>
      <div className="divide-y divide-gray-100">
        {channels.map((channelId) => {
          const d = deliveries[channelId]
          const spec = CHANNEL_SPECS[channelId]
          return (
            <div key={channelId} className="px-4 py-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span>{CHANNEL_ICONS[channelId as ChannelId]}</span>
                  <span className="text-sm font-medium text-gray-900">{spec?.display_name ?? channelId}</span>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColor(d.status)}`}>
                  {d.status}
                </span>
              </div>
              {/* Attempt timeline */}
              {d.attempts.length > 0 && (
                <div className="ml-7 space-y-1">
                  {d.attempts.map((a) => (
                    <div key={a.attempt_number} className="flex items-center gap-3 text-xs">
                      <span className="text-gray-400 w-14">#{a.attempt_number}</span>
                      <span className={a.status === "success" ? "text-green-600" : "text-red-500"}>
                        {a.status === "success" ? "✓" : "✗"} {a.status_code ?? "—"}
                      </span>
                      {a.latency_ms != null && (
                        <span className="text-gray-400">{a.latency_ms}ms</span>
                      )}
                      {a.error && (
                        <span className="text-red-400 truncate max-w-[200px]">{a.error}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {/* Delivered copy content */}
              {copy && variant && language && (() => {
                const channelCopy = copy[channelId as ChannelId]
                const content = channelCopy?.[variant]?.[language]
                if (!content) return null
                const fields = Object.entries(spec?.fields ?? {}) as [string, { max_chars: number }][]
                return (
                  <div className="ml-7 mt-2 border-t border-gray-100 pt-2">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Delivered Content</span>
                    {renderCopyContent(content, fields)}
                  </div>
                )
              })()}
            </div>
          )
        })}
      </div>
      {/* Summary bar */}
      <div className="px-4 py-2 border-t border-gray-100 bg-gray-50 flex items-center gap-4 text-xs text-gray-500">
        <span>
          {channels.filter((c) => deliveries[c].status === "delivered").length}/{channels.length} delivered
        </span>
        <span>
          {channels.reduce((sum, c) => sum + deliveries[c].attempts.length, 0)} total attempts
        </span>
      </div>
    </div>
  )
}
