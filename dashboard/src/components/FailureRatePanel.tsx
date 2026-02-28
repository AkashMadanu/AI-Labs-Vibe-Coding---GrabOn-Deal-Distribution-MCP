import { useState, useEffect, useRef } from "react"
import { fetchConfig, updateConfig } from "../api/client"
import { CHANNEL_IDS, CHANNEL_ICONS, type ChannelId } from "../types"

export function FailureRatePanel() {
  const [rates, setRates] = useState<Record<string, number>>({})
  const [loaded, setLoaded] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    fetchConfig().then((r) => { setRates(r); setLoaded(true) }).catch(() => {})
  }, [])

  const handleChange = (channelId: string, value: number) => {
    const newRates = { ...rates, [channelId]: value / 100 }
    setRates(newRates)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      updateConfig(newRates).catch(() => {})
    }, 300)
  }

  if (!loaded) return null

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">Webhook Failure Rates</h3>
      <div className="space-y-2">
        {CHANNEL_IDS.map((channelId: ChannelId) => {
          const pct = Math.round((rates[channelId] ?? 0) * 100)
          return (
            <div key={channelId} className="flex items-center gap-3">
              <span className="text-sm w-6 text-center">{CHANNEL_ICONS[channelId]}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={pct}
                onChange={(e) => handleChange(channelId, Number(e.target.value))}
                className="flex-1 h-1.5 accent-red-500"
              />
              <span className={`text-xs font-mono w-10 text-right ${pct > 50 ? "text-red-600" : pct > 20 ? "text-yellow-600" : "text-gray-500"}`}>
                {pct}%
              </span>
            </div>
          )
        })}
      </div>
      <p className="text-[10px] text-gray-400 mt-2">Drag sliders to simulate delivery failures. Changes apply immediately.</p>
    </div>
  )
}
