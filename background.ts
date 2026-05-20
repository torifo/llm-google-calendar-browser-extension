import { fetchJapanAiKeysFromActiveTab } from "~lib/japan-ai-key-flow"

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if ((message as { type?: string }).type !== "fetch-japan-ai-keys") {
    return false
  }

  fetchJapanAiKeysFromActiveTab()
    .then((result) => sendResponse({ status: "ok", ...result }))
    .catch((error: unknown) =>
      sendResponse({
        status: "error",
        message:
          error instanceof Error ? error.message : "APIキーの自動取得に失敗しました。"
      })
    )

  return true
})
