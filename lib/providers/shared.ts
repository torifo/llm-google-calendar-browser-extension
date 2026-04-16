import type { ParsedEventCandidate } from "~types/event"

export interface ProviderRequestOptions {
  apiKey: string
  baseUrl: string
  input: string
  providerLabel: string
}

const extractCandidate = (data: unknown): ParsedEventCandidate => {
  if (!data || typeof data !== "object") {
    return {}
  }

  const candidate =
    "candidate" in data && typeof data.candidate === "object" && data.candidate
      ? (data.candidate as ParsedEventCandidate)
      : "event" in data && typeof data.event === "object" && data.event
        ? (data.event as ParsedEventCandidate)
        : (data as ParsedEventCandidate)

  return {
    title: candidate.title,
    date: candidate.date,
    startTime: candidate.startTime,
    endTime: candidate.endTime,
    attendees: Array.isArray(candidate.attendees) ? candidate.attendees : undefined,
    location: candidate.location,
    description: candidate.description,
    confidence:
      candidate.confidence && typeof candidate.confidence === "object"
        ? candidate.confidence
        : undefined
  }
}

const readResponseError = async (response: Response, fallback: string): Promise<string> => {
  try {
    const data = (await response.json()) as { error?: string; message?: string }
    return data.error || data.message || fallback
  } catch {
    return fallback
  }
}

export const requestStructuredCandidate = async ({
  apiKey,
  baseUrl,
  input,
  providerLabel
}: ProviderRequestOptions): Promise<ParsedEventCandidate> => {
  if (!apiKey) {
    throw new Error(`${providerLabel} の API Key が設定されていません。`)
  }

  if (!baseUrl) {
    throw new Error(`${providerLabel} の base URL が設定されていません。`)
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/parse-event`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      input,
      responseFormat: "calendar-event-candidate",
      timeZone: "Asia/Tokyo"
    })
  })

  if (!response.ok) {
    throw new Error(await readResponseError(response, `${providerLabel} での解析に失敗しました。`))
  }

  return extractCandidate(await response.json())
}
