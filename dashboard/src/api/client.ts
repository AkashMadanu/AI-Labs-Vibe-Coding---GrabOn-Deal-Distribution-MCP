import type { Deal, Distribution } from "../types"

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:5001/api"

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`)
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${await res.text()}`)
  }
  return res.json()
}

export async function fetchDistributions() {
  return fetchJson<Distribution[]>("/distributions")
}

export async function fetchDistribution(id: string) {
  return fetchJson<Distribution>(`/distributions/${id}`)
}

export async function fetchConfig() {
  return fetchJson<Record<string, number>>("/config")
}

export async function updateConfig(rates: Record<string, number>) {
  const res = await fetch(`${API_BASE}/config`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(rates),
  })
  if (!res.ok) throw new Error(`Config update failed: ${res.status}`)
  return res.json() as Promise<Record<string, number>>
}

export async function sendEmail(to: string, subject: string, body: string) {
  const res = await fetch(`${API_BASE}/send-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, subject, body }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? `Send failed: ${res.status}`)
  return data as { status: string; id: string }
}

export async function fetchDeals(): Promise<Deal[]> {
  return fetchJson<Deal[]>("/deals")
}

export async function createDeal(deal: Record<string, unknown>): Promise<{ status: string; deal: Deal }> {
  const res = await fetch(`${API_BASE}/deals`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(deal),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? `Create failed: ${res.status}`)
  return data
}

export async function triggerDistribution(merchantId: string): Promise<Distribution> {
  const res = await fetch(`${API_BASE}/distribute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ merchant_id: merchantId }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? `Distribute failed: ${res.status}`)
  return data
}

export interface StreamEvent {
  event: "channel_start" | "channel_done" | "complete"
  channel?: string
  status?: string
  attempts?: number
  distribution_id?: string
}

export function streamDistribution(
  merchantId: string,
  onEvent: (event: StreamEvent) => void,
  onError: (err: Error) => void,
): () => void {
  const controller = new AbortController()

  fetch(`${API_BASE}/distribute/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ merchant_id: merchantId }),
    signal: controller.signal,
  })
    .then(async (res) => {
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? `Stream failed: ${res.status}`)
      }
      const body = res.body
      if (!body) { onError(new Error("Streaming not supported")); return }
      const reader = body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const parts = buffer.split("\n\n")
        buffer = parts.pop()!
        for (const part of parts) {
          if (part.startsWith("data: ")) {
            try {
              const evt = JSON.parse(part.slice(6))
              if (evt.event === "error") { onError(new Error(evt.message ?? "Stream error")); return }
              onEvent(evt)
            } catch { /* skip malformed event */ }
          }
        }
      }
    })
    .catch((err) => {
      if (err.name !== "AbortError") onError(err)
    })

  return () => controller.abort()
}
