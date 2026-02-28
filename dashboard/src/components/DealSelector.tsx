import type { Deal } from "../types"

interface Props {
  deals: Deal[]
  selected: string
  onSelect: (merchantId: string) => void
  onCreateDeal?: () => void
}

const CATEGORY_COLORS: Record<string, string> = {
  fashion: "bg-pink-100 text-pink-700",
  food: "bg-orange-100 text-orange-700",
  travel: "bg-blue-100 text-blue-700",
  electronics: "bg-purple-100 text-purple-700",
  health: "bg-green-100 text-green-700",
}

export function DealSelector({ deals, selected, onSelect, onCreateDeal }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {onCreateDeal && (
        <button
          onClick={onCreateDeal}
          className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-semibold border-2 border-dashed border-blue-300 text-blue-600 hover:bg-blue-50 hover:border-blue-400 transition-all"
        >
          + New Deal
        </button>
      )}
      {deals.map((deal) => {
        const active = deal.merchant_id === selected
        return (
          <button
            key={deal.merchant_id}
            onClick={() => onSelect(deal.merchant_id)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
              transition-all duration-150 border
              ${active
                ? "bg-gray-900 text-white border-gray-900 shadow-md"
                : "bg-white text-gray-700 border-gray-200 hover:border-gray-400"
              }
            `}
          >
            <span>{deal.merchant_name}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${CATEGORY_COLORS[deal.category] ?? "bg-gray-100 text-gray-600"}`}>
              {deal.category}
            </span>
            <span className="text-xs opacity-60">
              {deal.discount_type === "percentage" ? `${deal.discount_value}%` : `₹${deal.discount_value}`}
            </span>
          </button>
        )
      })}
    </div>
  )
}
