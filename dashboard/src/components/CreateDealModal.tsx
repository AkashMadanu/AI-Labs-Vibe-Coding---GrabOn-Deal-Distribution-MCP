import { useState } from "react"
import { createDeal } from "../api/client"

interface Props {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

const CATEGORIES = ["fashion", "food", "travel", "electronics", "health"]

export function CreateDealModal({ open, onClose, onCreated }: Props) {
  const [name, setName] = useState("")
  const [category, setCategory] = useState("fashion")
  const [discountValue, setDiscountValue] = useState(20)
  const [discountType, setDiscountType] = useState<"percentage" | "flat">("percentage")
  const [couponCode, setCouponCode] = useState("")
  const [minOrder, setMinOrder] = useState(0)
  const [terms, setTerms] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  if (!open) return null

  const handleSubmit = async () => {
    if (!name.trim() || !couponCode.trim()) {
      setError("Name and coupon code are required")
      return
    }
    if (discountValue <= 0) {
      setError("Discount must be positive")
      return
    }
    if (discountType === "percentage" && discountValue > 100) {
      setError("Percentage discount cannot exceed 100")
      return
    }
    setSubmitting(true)
    setError("")
    try {
      await createDeal({
        merchant_name: name.trim(),
        category,
        discount_value: discountValue,
        discount_type: discountType,
        coupon_code: couponCode.trim(),
        min_order_value: minOrder,
        terms,
      })
      setName("")
      setCouponCode("")
      setTerms("")
      setDiscountValue(20)
      setDiscountType("percentage")
      setMinOrder(0)
      setCategory("fashion")
      onCreated()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create deal")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-gray-900">Create New Deal</h2>

        <div className="space-y-3">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Merchant name (e.g., Amazon)" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />

          <div className="flex gap-3">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="flex-1 px-3 py-2 border rounded-lg text-sm bg-white">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
            </select>
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as "percentage" | "flat")} className="px-3 py-2 border rounded-lg text-sm bg-white">
              <option value="percentage">Percentage</option>
              <option value="flat">Flat (₹)</option>
            </select>
          </div>

          <div className="flex gap-3">
            <input type="number" value={discountValue} onChange={(e) => setDiscountValue(Number(e.target.value))} placeholder="Discount" className="flex-1 px-3 py-2 border rounded-lg text-sm" />
            <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Coupon code" className="flex-1 px-3 py-2 border rounded-lg text-sm" />
          </div>

          <div className="flex gap-3">
            <input type="number" value={minOrder} onChange={(e) => setMinOrder(Number(e.target.value))} placeholder="Min order ₹" className="flex-1 px-3 py-2 border rounded-lg text-sm" />
            <input value={terms} onChange={(e) => setTerms(e.target.value)} placeholder="Terms (optional)" className="flex-1 px-3 py-2 border rounded-lg text-sm" />
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={handleSubmit} disabled={submitting} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50">
            {submitting ? "Creating..." : "Create Deal"}
          </button>
        </div>
      </div>
    </div>
  )
}
