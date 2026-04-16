import { PROVIDER_BASE_URLS } from "~lib/config"
import { requestStructuredCandidate } from "~lib/providers/shared"
import type { LLMProvider } from "~types/provider"

export class GeminiProvider implements LLMProvider {
  constructor(private readonly apiKey: string) {}

  async parseEventText(input: string): Promise<import("~types/event").ParsedEventCandidate> {
    return requestStructuredCandidate({
      apiKey: this.apiKey,
      baseUrl: PROVIDER_BASE_URLS.gemini,
      input,
      providerLabel: "Gemini"
    })
  }
}
