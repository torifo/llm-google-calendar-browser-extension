import {
  APP_TIME_ZONE,
  JAPAN_AI_BASE_URL,
  JAPAN_AI_MODEL,
  JAPAN_AI_USER_ID
} from "~lib/config"
import type { ParsedEventCandidate } from "~types/event"
import type { LLMProvider } from "~types/provider"

interface JapanAIChatResponse {
  status?: string
  chatMessage?: string
  errorMessage?: string
  message?: string
}

interface JapanAIProviderOptions {
  userId?: string
}

const SYSTEM_PROMPT = [
  "あなたは自然言語の予定文を Google Calendar 登録用の候補データへ変換するアシスタントです。",
  "出力は JSON のみとし、説明文・Markdown・コードブロックを付けないでください。",
  "JSON スキーマは次の通りです。",
  '{"title":"string","date":"YYYY-MM-DD","startTime":"HH:mm","endTime":"HH:mm","attendees":["email@example.com"],"location":"string","description":"string","confidence":{"title":0.0,"date":0.0,"startTime":0.0,"endTime":0.0,"attendees":0.0,"location":0.0,"description":0.0}}',
  "不明な項目は空文字、空配列、または省略で返してください。",
  "日付や時刻は日本時間で解釈してください。",
  "参加者はメールアドレスだけを配列に入れてください。"
].join("\n")

const buildPrompt = (input: string) =>
  [`timeZone: ${APP_TIME_ZONE}`, "以下の自然言語から予定候補を抽出してください。", input].join("\n\n")

const normalizeCandidate = (value: unknown): ParsedEventCandidate => {
  if (!value || typeof value !== "object") {
    return {}
  }

  const candidate = value as Record<string, unknown>
  const confidenceValue = candidate.confidence
  const confidence =
    confidenceValue && typeof confidenceValue === "object"
      ? Object.fromEntries(
          Object.entries(confidenceValue).filter(([, score]) => typeof score === "number")
        )
      : undefined

  return {
    title: typeof candidate.title === "string" ? candidate.title : undefined,
    date: typeof candidate.date === "string" ? candidate.date : undefined,
    startTime: typeof candidate.startTime === "string" ? candidate.startTime : undefined,
    endTime: typeof candidate.endTime === "string" ? candidate.endTime : undefined,
    attendees: Array.isArray(candidate.attendees)
      ? candidate.attendees.filter((item): item is string => typeof item === "string")
      : undefined,
    location: typeof candidate.location === "string" ? candidate.location : undefined,
    description: typeof candidate.description === "string" ? candidate.description : undefined,
    confidence
  }
}

const parseCandidateText = (chatMessage: string): ParsedEventCandidate => {
  const trimmed = chatMessage.trim()
  const jsonText = trimmed.startsWith("```")
    ? trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
    : trimmed

  const start = jsonText.indexOf("{")
  const end = jsonText.lastIndexOf("}")

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("JAPAN AI の応答を JSON として解釈できませんでした。")
  }

  const parsed = JSON.parse(jsonText.slice(start, end + 1)) as unknown
  return normalizeCandidate(parsed)
}

const buildJaiError = (data: JapanAIChatResponse): string => {
  const rawMessage = data.errorMessage || data.message || "JAPAN AI での解析に失敗しました。"

  if (rawMessage.includes("requires userId")) {
    return "この JAI API Key では userId が必要です。options で JAI User ID を設定してください。"
  }

  return rawMessage
}

export class JapanAIProvider implements LLMProvider {
  private readonly userId: string

  constructor(
    private readonly apiKey: string,
    options: JapanAIProviderOptions = {}
  ) {
    this.userId = options.userId?.trim() || JAPAN_AI_USER_ID.trim()
  }

  async parseEventText(input: string): Promise<ParsedEventCandidate> {
    if (!this.apiKey.trim()) {
      throw new Error("JAPAN AI の API Key が設定されていません。")
    }

    const response = await fetch(`${JAPAN_AI_BASE_URL.replace(/\/$/, "")}/chat/v2`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        Authorization: `Bearer ${this.apiKey}`,
        "x-api-key": this.apiKey
      },
      body: JSON.stringify({
        prompt: buildPrompt(input),
        systemPrompt: SYSTEM_PROMPT,
        model: JAPAN_AI_MODEL,
        stream: false,
        temperature: 0.1,
        ...(this.userId ? { userId: this.userId } : {})
      })
    })

    const data = (await response.json().catch(() => ({}))) as JapanAIChatResponse

    if (!response.ok || data.status === "failed") {
      throw new Error(buildJaiError(data))
    }

    if (!data.chatMessage) {
      throw new Error("JAPAN AI の応答本文が空でした。")
    }

    try {
      return parseCandidateText(data.chatMessage)
    } catch (error) {
      throw new Error(
        error instanceof Error
          ? `JAPAN AI の応答解析に失敗しました: ${error.message}`
          : "JAPAN AI の応答解析に失敗しました。"
      )
    }
  }
}
