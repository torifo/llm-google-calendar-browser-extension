import { GeminiProvider } from "~lib/providers/gemini"
import { JapanAIProvider } from "~lib/providers/japan-ai"
import type { LLMProvider, LLMProviderType } from "~types/provider"

export interface ProviderCreationOptions {
  japanAiUserId?: string
}

export const createProvider = (
  providerType: LLMProviderType,
  apiKey: string,
  options: ProviderCreationOptions = {}
): LLMProvider => {
  switch (providerType) {
    case "japan-ai":
      return new JapanAIProvider(apiKey, { userId: options.japanAiUserId })
    case "gemini":
      return new GeminiProvider(apiKey)
    default:
      throw new Error(`Unsupported provider: ${providerType}`)
  }
}
