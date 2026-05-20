import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["https://app.japan-ai.co.jp/*"],
  run_at: "document_idle"
}

const CONTENT_VERSION = "1.0.0"
const GUARD_KEY = "__llmGcalJapanAiScraperVersion"

if ((globalThis as Record<string, unknown>)[GUARD_KEY] !== CONTENT_VERSION) {
  ;(globalThis as Record<string, unknown>)[GUARD_KEY] = CONTENT_VERSION

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const type = (message as { type?: string }).type

    if (type === "japan-ai-scraper-ping") {
      sendResponse({ status: "ok", version: CONTENT_VERSION })
      return false
    }

    if (type === "japan-ai-scraper-get-api-key") {
      runGetApiKeyFlow()
        .then(sendResponse)
        .catch((error: unknown) =>
          sendResponse({
            status: "error",
            message:
              error instanceof Error ? error.message : "APIキー取得に失敗しました。"
          })
        )
      return true
    }

    if (type === "japan-ai-scraper-get-user-id") {
      const { apiKey } = message as { apiKey: string }
      runGetUserIdFlow(apiKey)
        .then(sendResponse)
        .catch((error: unknown) =>
          sendResponse({
            status: "error",
            message:
              error instanceof Error ? error.message : "User ID取得に失敗しました。"
          })
        )
      return true
    }

    return false
  })
}

async function runGetApiKeyFlow(): Promise<{
  status: string
  apiKey?: string
  message?: string
}> {
  let input = findApiKeyInput()

  if (!input) {
    await createApiKey()
    input = await waitFor(findApiKeyInput, 20_000)
  }

  const apiKey = input?.value?.trim()
  if (!apiKey) {
    throw new Error("作成後のAPIキーを見つけられませんでした。")
  }

  return { status: "api-key-found", apiKey }
}

async function runGetUserIdFlow(apiKey: string): Promise<{
  status: string
  apiKey: string
  userId: string
  message?: string
}> {
  const userId = await waitFor(findEmailAddress, 15_000)
  if (!userId) {
    throw new Error("JAI User IDが見つかりませんでした。")
  }

  return { status: "done", apiKey, userId }
}

async function createApiKey(): Promise<void> {
  const addButton = findButtonByText("新規API追加")
  if (!addButton) throw new Error("新規API追加ボタンが見つかりません。")
  if (isDisabled(addButton)) throw new Error("新規API追加ボタンが無効です。")

  addButton.click()
  await sleep(300)
  fillEmptyNameField()

  const createButton = await waitFor(findCreateButton, 10_000)
  if (!createButton) throw new Error("作成ボタンが見つかりません。")

  if (isDisabled(createButton)) {
    fillEmptyNameField()
    await waitFor(() => (isDisabled(createButton) ? null : createButton), 5_000)
  }

  createButton.click()
}

function findApiKeyInput(): HTMLInputElement | null {
  return (
    [...document.querySelectorAll<HTMLInputElement>("input")].find((input) => {
      const value = input.value?.trim()
      return input.type === "password" && value && value.length >= 20
    }) ?? null
  )
}

function findEmailAddress(): string | null {
  const pattern = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i

  const fromField = [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")]
    .map((f) => f.value?.trim())
    .find((v) => v && pattern.test(v))

  if (fromField) return fromField.match(pattern)![0]

  const match = (document.body.innerText ?? "").match(pattern)
  return match?.[0] ?? null
}

function findCreateButton(): HTMLButtonElement | null {
  const candidates = [...document.querySelectorAll<HTMLButtonElement>("button")]
    .filter(isVisible)
    .filter((btn) => {
      const text = btn.textContent?.trim() ?? ""
      return /^(作成|保存|追加)$/.test(text) || text.includes("作成する")
    })
  return candidates.find((btn) => !isDisabled(btn)) ?? candidates[0] ?? null
}

function findButtonByText(text: string): HTMLButtonElement | null {
  return (
    [...document.querySelectorAll<HTMLButtonElement>("button")].find(
      (btn) => isVisible(btn) && btn.textContent?.trim().includes(text)
    ) ?? null
  )
}

function fillEmptyNameField(): void {
  const root = document.querySelector<HTMLElement>('[role="dialog"]') ?? document.body
  const field = [...root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'input:not([type="hidden"]):not([type="password"]), textarea'
  )]
    .filter(isVisible)
    .find((f) => !f.value?.trim() && !f.disabled && !f.readOnly)

  if (!field) return

  field.focus()
  field.value = "Chat API"
  field.dispatchEvent(new Event("input", { bubbles: true }))
  field.dispatchEvent(new Event("change", { bubbles: true }))
}

function isVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect()
  const style = getComputedStyle(el)
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    style.visibility !== "hidden" &&
    style.display !== "none"
  )
}

function isDisabled(el: HTMLButtonElement): boolean {
  return (
    el.disabled ||
    el.getAttribute("aria-disabled") === "true" ||
    el.classList.contains("Mui-disabled")
  )
}

function waitFor<T>(check: () => T | null | undefined, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now()
    const tick = () => {
      const result = check()
      if (result != null) {
        resolve(result)
        return
      }
      if (Date.now() - startedAt >= timeoutMs) {
        reject(new Error("画面の更新待ちがタイムアウトしました。"))
        return
      }
      setTimeout(tick, 250)
    }
    tick()
  })
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
