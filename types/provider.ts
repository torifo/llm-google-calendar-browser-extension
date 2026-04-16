import type { ParsedEventCandidate } from "~types/event"

export type LLMProviderType = "japan-ai" | "gemini"

export interface LLMProvider {
  parseEventText(input: string, options?: Record<string, unknown>): Promise<ParsedEventCandidate>
}
