import type { Distribution } from "../types"

interface Props {
  distributions: Distribution[]
  selected: string | null
  onSelect: (id: string) => void
}

export function DistributionHistory({ distributions, selected, onSelect }: Props) {
  if (distributions.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
        <p className="text-gray-400 text-sm">No distributions yet. Use the MCP server to distribute a deal.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
        <h3 className="font-semibold text-sm text-gray-900">Distribution History</h3>
      </div>
      <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
        {distributions.map((dist) => {
          const deliveredCount = Object.values(dist.deliveries).filter(
            (d) => d.status === "delivered"
          ).length
          const totalChannels = Object.keys(dist.deliveries).length
          const active = dist.distribution_id === selected
          return (
            <button
              key={dist.distribution_id}
              onClick={() => onSelect(dist.distribution_id)}
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
                active ? "bg-blue-50 border-l-4 border-blue-600" : "border-l-4 border-transparent"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-900">{dist.merchant_name}</span>
                  <span className="text-xs text-gray-400 ml-2">{dist.distribution_id}</span>
                </div>
                {totalChannels > 0 && (
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    deliveredCount === totalChannels
                      ? "bg-green-50 text-green-600"
                      : "bg-amber-50 text-amber-600"
                  }`}>
                    {deliveredCount}/{totalChannels}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {new Date(dist.created_at).toLocaleString("en-IN")}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}
