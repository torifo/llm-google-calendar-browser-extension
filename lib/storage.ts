import type { InputMode } from "~types/event"
import type { LLMProviderType } from "~types/provider"

export type StoredSettings = {
  selectedCalendarId?: string
  defaultMode?: InputMode
  aiProvider?: LLMProviderType
  apiKeys?: Partial<Record<LLMProviderType, string>>
  japanAiUserId?: string
}

const SETTINGS_KEY = "settings"

export const getSettings = async (): Promise<StoredSettings> => {
  const result = await chrome.storage.local.get(SETTINGS_KEY)

  return (result[SETTINGS_KEY] as StoredSettings | undefined) ?? {}
}

export const saveSettings = async (nextSettings: StoredSettings): Promise<void> => {
  await chrome.storage.local.set({ [SETTINGS_KEY]: nextSettings })
}

export const updateSettings = async (
  updater: (current: StoredSettings) => StoredSettings
): Promise<StoredSettings> => {
  const current = await getSettings()
  const next = updater(current)
  await saveSettings(next)

  return next
}
