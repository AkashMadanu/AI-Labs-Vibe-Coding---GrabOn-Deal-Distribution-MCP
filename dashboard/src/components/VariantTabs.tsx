import type { Variant } from "../types"
import { VARIANTS, VARIANT_LABELS } from "../types"

interface Props {
  selected: Variant
  onSelect: (v: Variant) => void
}

const VARIANT_COLORS: Record<Variant, { active: string; idle: string }> = {
  urgency: { active: "bg-red-600 text-white", idle: "text-red-600 hover:bg-red-50" },
  value: { active: "bg-emerald-600 text-white", idle: "text-emerald-600 hover:bg-emerald-50" },
  social_proof: { active: "bg-blue-600 text-white", idle: "text-blue-600 hover:bg-blue-50" },
}

export function VariantTabs({ selected, onSelect }: Props) {
  return (
    <div className="inline-flex rounded-lg border border-gray-200 p-1 bg-white">
      {VARIANTS.map((v) => {
        const active = v === selected
        const colors = VARIANT_COLORS[v]
        return (
          <button
            key={v}
            onClick={() => onSelect(v)}
            className={`
              px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-150
              ${active ? colors.active : colors.idle}
            `}
          >
            {VARIANT_LABELS[v]}
          </button>
        )
      })}
    </div>
  )
}
