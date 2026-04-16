import fs from "node:fs"
import path from "node:path"

const envPath = path.resolve(".env")

if (!fs.existsSync(envPath)) {
  console.error(".env が見つかりません。")
  process.exit(1)
}

const env = Object.fromEntries(
  fs
    .readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const index = line.indexOf("=")
      return [line.slice(0, index), line.slice(index + 1)]
    })
)

const errors = []
const warnings = []

const googleClientId = env.PLASMO_PUBLIC_GOOGLE_CLIENT_ID ?? env.GOOGLE_CLIENT_ID ?? ""
const jaiBaseUrl = env.JAPAN_AI_BASE_URL ?? env.PLASMO_PUBLIC_JAPAN_AI_BASE_URL ?? ""
const geminiBaseUrl = env.GEMINI_BASE_URL ?? env.PLASMO_PUBLIC_GEMINI_BASE_URL ?? ""

if (!googleClientId) {
  errors.push("PLASMO_PUBLIC_GOOGLE_CLIENT_ID が未設定です。")
} else if (/^[a-p]{32}$/.test(googleClientId)) {
  errors.push("PLASMO_PUBLIC_GOOGLE_CLIENT_ID に Chrome 拡張 ID が入っています。OAuth client ID を設定してください。")
} else if (!googleClientId.endsWith(".apps.googleusercontent.com")) {
  errors.push("PLASMO_PUBLIC_GOOGLE_CLIENT_ID は .apps.googleusercontent.com で終わる必要があります。")
}

if (!jaiBaseUrl) {
  errors.push("JAPAN AI の base URL が未設定です。")
} else if (!/^https:\/\/api\.japan-ai\.co\.jp\/?$/.test(jaiBaseUrl)) {
  warnings.push(`JAPAN AI の base URL が想定値ではありません: ${jaiBaseUrl}`)
}

if (geminiBaseUrl && geminiBaseUrl.includes("google.dev/gemini-api/docs")) {
  warnings.push("Gemini の base URL にドキュメント URL が設定されています。API エンドポイントを設定してください。")
}

if (env.JAPAN_AI_API_KEY) {
  warnings.push("JAPAN_AI_API_KEY は拡張の実行には使っていません。ユーザーごとの API Key は options 画面から保存します。")
}

if (errors.length > 0) {
  console.error("env validation failed")
  for (const error of errors) {
    console.error(`ERROR: ${error}`)
  }
  for (const warning of warnings) {
    console.error(`WARN: ${warning}`)
  }
  process.exit(1)
}

console.log("env validation passed")
for (const warning of warnings) {
  console.log(`WARN: ${warning}`)
}
