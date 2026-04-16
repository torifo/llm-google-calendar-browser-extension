import { GEMINI_BASE_URL, GOOGLE_CLIENT_ID, JAPAN_AI_BASE_URL, JAPAN_AI_MODEL } from "~lib/config"

const CHROME_EXTENSION_ID_PATTERN = /^[a-p]{32}$/

export const getRuntimeConfigIssues = (): string[] => {
  const issues: string[] = []

  if (!GOOGLE_CLIENT_ID) {
    issues.push("Google OAuth client ID が未設定です。")
  } else if (CHROME_EXTENSION_ID_PATTERN.test(GOOGLE_CLIENT_ID)) {
    issues.push("Google OAuth client ID に Chrome 拡張 ID が入っています。OAuth client ID を設定してください。")
  } else if (!GOOGLE_CLIENT_ID.endsWith(".apps.googleusercontent.com")) {
    issues.push("Google OAuth client ID の形式が不正です。")
  }

  if (!JAPAN_AI_BASE_URL) {
    issues.push("JAPAN AI の base URL が未設定です。")
  } else if (!/^https:\/\/api\.japan-ai\.co\.jp\/?$/.test(JAPAN_AI_BASE_URL)) {
    issues.push(`JAPAN AI の base URL が想定値ではありません: ${JAPAN_AI_BASE_URL}`)
  }

  if (!JAPAN_AI_MODEL) {
    issues.push("JAPAN AI の model が未設定です。")
  }

  if (GEMINI_BASE_URL.includes("google.dev/gemini-api/docs")) {
    issues.push("Gemini の base URL にドキュメント URL が設定されています。API エンドポイントを設定してください。")
  }

  return issues
}
