import { useState, useEffect, useCallback, useRef } from "react"
import type { Variant, Language, ChannelCopy, Distribution, ChannelId, Deal } from "./types"
import { CHANNEL_IDS } from "./types"
import { SAMPLE_DEALS, loadSampleCopy } from "./api/sampleData"
import { fetchDistributions, fetchDeals, streamDistribution } from "./api/client"
import type { StreamEvent } from "./api/client"
import { DealSelector } from "./components/DealSelector"
import { VariantTabs } from "./components/VariantTabs"
import { LanguageToggle } from "./components/LanguageToggle"
import { ChannelCard } from "./components/ChannelCard"
import { DeliveryPanel } from "./components/DeliveryPanel"
import { DistributionHistory } from "./components/DistributionHistory"
import { StatsBar } from "./components/StatsBar"
import { DistributeButton } from "./components/DistributeButton"
import { LivePipeline, type PipelineStatus } from "./components/LivePipeline"
import { CreateDealModal } from "./components/CreateDealModal"
import { FailureRatePanel } from "./components/FailureRatePanel"

export function App() {
  const [selectedDeal, setSelectedDeal] = useState("myntra_001")
  const [variant, setVariant] = useState<Variant>("urgency")
  const [language, setLanguage] = useState<Language>("en")
  const [copy, setCopy] = useState<ChannelCopy | null>(null)
  const [loading, setLoading] = useState(true)
  const [copyError, setCopyError] = useState(false)

  // Live deals from API (falls back to static)
  const [deals, setDeals] = useState<Deal[]>(SAMPLE_DEALS)

  // Live distribution data from webhook server
  const [distributions, setDistributions] = useState<Distribution[]>([])
  const [selectedDistId, setSelectedDistId] = useState<string | null>(null)
  const [apiAvailable, setApiAvailable] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  // Distribution pipeline state
  const [distributing, setDistributing] = useState(false)
  const [pipeline, setPipeline] = useState<PipelineStatus>({})
  const [distError, setDistError] = useState("")

  // Create deal modal
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Load live deals from API
  const refreshDeals = useCallback(async () => {
    try {
      const data = await fetchDeals()
      setDeals(data)
    } catch {
      // Keep static fallback
    }
  }, [])

  useEffect(() => { refreshDeals() }, [refreshDeals])

  // Load sample copy when deal changes
  useEffect(() => {
    setLoading(true)
    setCopyError(false)
    loadSampleCopy(selectedDeal).then((data) => {
      setCopy(data)
      if (data === null) setCopyError(true)
      setLoading(false)
    })
  }, [selectedDeal])

  // Poll distributions from webhook API
  const refreshDistributions = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true)
    try {
      const data = await fetchDistributions()
      setDistributions(data)
      setApiAvailable(true)
    } catch {
      setApiAvailable(false)
    } finally {
      if (manual) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    refreshDistributions()
    const interval = setInterval(refreshDistributions, 5000)
    return () => clearInterval(interval)
  }, [refreshDistributions])

  // SSE stream cancellation ref
  const cancelStreamRef = useRef<(() => void) | null>(null)

  // Cancel active stream on unmount
  useEffect(() => () => { cancelStreamRef.current?.() }, [])

  // Handle distribution via SSE streaming
  const handleDistribute = () => {
    cancelStreamRef.current?.()
    setDistributing(true)
    setPipeline({})
    setDistError("")

    const cancel = streamDistribution(
      selectedDeal,
      (event: StreamEvent) => {
        if (event.event === "channel_start") {
          setPipeline((prev) => ({ ...prev, [event.channel!]: "delivering" }))
        } else if (event.event === "channel_done") {
          const status = event.status === "delivered" ? "delivered" : "failed"
          setPipeline((prev) => ({ ...prev, [event.channel!]: status }))
        } else if (event.event === "complete") {
          setDistributing(false)
          setSelectedDistId(event.distribution_id ?? null)
          refreshDistributions(true)
        }
      },
      (err: Error) => {
        setDistError(err.message)
        setDistributing(false)
      },
    )
    cancelStreamRef.current = cancel
  }

  const selectedDistribution = distributions.find(
    (d) => d.distribution_id === selectedDistId
  )

  // Show distribution copy if a distribution is selected, otherwise static copy
  const activeCopy = selectedDistribution?.copy ?? copy

  const currentDeal = deals.find((d) => d.merchant_id === selectedDeal)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                GrabOn Deal Distribution
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                1 deal → 54 placements (6 channels × 3 variants × 3 languages)
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs px-2 py-1 rounded-full ${
                apiAvailable
                  ? "bg-green-50 text-green-600"
                  : "bg-gray-100 text-gray-400"
              }`}>
                {apiAvailable ? "API Connected" : "Static Mode"}
              </span>
              <button
                onClick={() => refreshDistributions(true)}
                disabled={refreshing}
                className={`text-xs px-2 py-1 rounded border ${
                  refreshing
                    ? "text-gray-400 border-gray-200 cursor-wait"
                    : "text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-800"
                }`}
              >
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Deal selector */}
        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Select Deal
          </h2>
          <DealSelector
            deals={deals}
            selected={selectedDeal}
            onSelect={(id) => { setSelectedDeal(id); setSelectedDistId(null) }}
            onCreateDeal={apiAvailable ? () => setShowCreateModal(true) : undefined}
          />
        </section>

        {/* Controls row + Distribute button */}
        <section className="flex flex-wrap items-center gap-4">
          <VariantTabs selected={variant} onSelect={setVariant} />
          <LanguageToggle selected={language} onSelect={setLanguage} />
          <div className="ml-auto">
            <DistributeButton
              onClick={handleDistribute}
              distributing={distributing}
              disabled={!apiAvailable || (copyError && !selectedDistribution)}
              dealName={currentDeal?.merchant_name ?? selectedDeal}
            />
          </div>
        </section>

        {distError && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            <p className="text-sm text-red-700">{distError}</p>
          </div>
        )}

        {/* Live pipeline visualization */}
        <LivePipeline status={pipeline} visible={distributing || Object.keys(pipeline).length > 0} />

        {/* Stats */}
        <StatsBar
          copy={activeCopy}
          variant={variant}
          language={language}
          dealName={currentDeal?.merchant_name ?? selectedDeal}
          totalDeals={deals.length}
        />

        {/* Source indicator when viewing distribution copy */}
        {selectedDistribution && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 flex items-center justify-between">
            <p className="text-sm text-blue-700">
              Viewing copy from distribution <span className="font-mono font-semibold">{selectedDistribution.distribution_id}</span>
            </p>
            <button
              onClick={() => setSelectedDistId(null)}
              className="text-xs text-blue-600 hover:text-blue-800 underline"
            >
              Show static copy
            </button>
          </div>
        )}

        {/* Channel grid */}
        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Channel Copy — {currentDeal?.merchant_name}
          </h2>
          {copyError && !selectedDistribution && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3 mb-4">
              <p className="text-sm text-yellow-700">
                No pre-generated copy for this deal. To distribute it, use Claude Desktop and say: <span className="font-semibold">"Distribute the {currentDeal?.merchant_name ?? selectedDeal} deal"</span> — Claude will generate all 54 strings and trigger delivery automatically.
              </p>
            </div>
          )}
          {loading && !selectedDistribution ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CHANNEL_IDS.map((id) => (
                <div key={id} className="bg-white rounded-xl border border-gray-200 h-48 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CHANNEL_IDS.map((channelId) => {
                const content = activeCopy?.[channelId]?.[variant]?.[language] ?? null
                const delivery = selectedDistribution?.deliveries?.[channelId]
                return (
                  <ChannelCard
                    key={channelId}
                    channelId={channelId as ChannelId}
                    content={content}
                    delivery={delivery}
                  />
                )
              })}
            </div>
          )}
        </section>

        {/* Distribution data + failure rates */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div>
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Distribution History
            </h2>
            <DistributionHistory
              distributions={distributions}
              selected={selectedDistId}
              onSelect={setSelectedDistId}
            />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Delivery Details
            </h2>
            <DeliveryPanel
              deliveries={selectedDistribution?.deliveries ?? {}}
              copy={selectedDistribution?.copy}
              variant={variant}
              language={language}
            />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Failure Simulation
            </h2>
            <FailureRatePanel />
          </div>
        </section>
      </div>

      {/* Create Deal Modal */}
      <CreateDealModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={refreshDeals}
      />
    </div>
  )
}
