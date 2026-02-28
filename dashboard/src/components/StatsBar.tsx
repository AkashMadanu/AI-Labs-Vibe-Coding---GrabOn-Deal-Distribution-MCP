import type { ChannelCopy, Variant, Language } from "../types"
import { CHANNEL_IDS } from "../types"

interface Props {
  copy: ChannelCopy | null
  variant: Variant
  language: Language
  dealName: string
  totalDeals: number
}

export function StatsBar({ copy, variant, language, dealName, totalDeals }: Props) {
  if (!copy) return null

  let totalStrings = 0
  let totalChars = 0
  let channelsWithCopy = 0

  for (const channelId of CHANNEL_IDS) {
    const content = copy[channelId]?.[variant]?.[language]
    if (!content) continue
    channelsWithCopy++
    if (typeof content === "string") {
      totalStrings++
      totalChars += content.length
    } else {
      const values = Object.values(content)
      totalStrings += values.length
      totalChars += values.reduce((s, v) => s + v.length, 0)
    }
  }

  return (
    <div className="flex items-center gap-6 text-xs text-gray-500 bg-white rounded-lg border border-gray-200 px-4 py-2">
      <span>
        <strong className="text-gray-900">{dealName}</strong>
      </span>
      <span>{channelsWithCopy}/6 channels</span>
      <span>{totalStrings} fields</span>
      <span>{totalChars.toLocaleString()} chars total</span>
      <span className="ml-auto text-gray-400">54 strings per deal × {totalDeals} deals = {54 * totalDeals} total</span>
    </div>
  )
}
