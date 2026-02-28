import { CHANNEL_IDS, CHANNEL_ICONS, type ChannelId } from "../types"

export type PipelineStatus = Record<string, "idle" | "delivering" | "delivered" | "failed">

interface Props {
  status: PipelineStatus
  visible: boolean
}

const STATUS_STYLES: Record<string, string> = {
  idle: "bg-gray-100 text-gray-400 border-gray-200",
  delivering: "bg-yellow-50 text-yellow-600 border-yellow-300 animate-pulse",
  delivered: "bg-green-50 text-green-600 border-green-300",
  failed: "bg-red-50 text-red-600 border-red-300",
}

export function LivePipeline({ status, visible }: Props) {
  if (!visible) return null

  const delivered = Object.values(status).filter((s) => s === "delivered").length
  const failed = Object.values(status).filter((s) => s === "failed").length
  const total = Object.values(status).filter((s) => s !== "idle").length

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700">Live Delivery Pipeline</h3>
        {total > 0 && (
          <span className="text-xs text-gray-500">
            {delivered} delivered, {failed} failed, {CHANNEL_IDS.length - total} pending
          </span>
        )}
      </div>
      <div className="flex gap-2">
        {CHANNEL_IDS.map((channelId: ChannelId) => {
          const s = status[channelId] ?? "idle"
          return (
            <div
              key={channelId}
              className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-lg border-2 transition-all duration-300 ${STATUS_STYLES[s]}`}
            >
              <span className="text-xl">{CHANNEL_ICONS[channelId]}</span>
              <span className="text-[10px] font-medium leading-tight text-center">
                {channelId.replace(/_/g, " ").replace("payu checkout banner", "PayU")}
              </span>
              <span className="text-[10px] capitalize">{s === "idle" ? "—" : s}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
