export const APP_TIME_ZONE = "Asia/Tokyo"
export const ORGANIZATION_EMAIL_DOMAIN =
  process.env.ORG_EMAIL_DOMAIN ?? process.env.PLASMO_PUBLIC_ORG_EMAIL_DOMAIN ?? ""

export const GOOGLE_CLIENT_ID =
  process.env.PLASMO_PUBLIC_GOOGLE_CLIENT_ID ?? process.env.GOOGLE_CLIENT_ID ?? ""

export const JAPAN_AI_BASE_URL =
  process.env.JAPAN_AI_BASE_URL ??
  process.env.PLASMO_PUBLIC_JAPAN_AI_BASE_URL ??
  "https://api.japan-ai.co.jp"
export const JAPAN_AI_MODEL =
  process.env.JAPAN_AI_MODEL ?? process.env.PLASMO_PUBLIC_JAPAN_AI_MODEL ?? "gpt-4o"
export const JAPAN_AI_USER_ID =
  process.env.JAPAN_AI_USER_ID ?? process.env.PLASMO_PUBLIC_JAPAN_AI_USER_ID ?? ""
export const JAPAN_AI_PORTAL_URL =
  process.env.PLASMO_PUBLIC_JAPAN_AI_PORTAL_URL ??
  "https://app.japan-ai.co.jp/b7d5263b-d13e-4609-a762-512cfadd58d3/api-settings/chat/api"
export const GEMINI_BASE_URL =
  process.env.GEMINI_BASE_URL ??
  process.env.PLASMO_PUBLIC_GEMINI_BASE_URL ??
  "https://generativelanguage.googleapis.com"
export const GEMINI_PORTAL_URL =
  process.env.PLASMO_PUBLIC_GEMINI_PORTAL_URL ?? "https://aistudio.google.com/app/apikey"

export const PROVIDER_BASE_URLS = {
  "japan-ai": JAPAN_AI_BASE_URL,
  gemini: GEMINI_BASE_URL,
} as const
