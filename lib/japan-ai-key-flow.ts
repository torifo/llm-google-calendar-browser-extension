const TARGET_HOST = "app.japan-ai.co.jp"
const HOME_URL = `https://${TARGET_HOST}/`
const API_SETTINGS_SUFFIX = "/api-settings/chat/api"
const MY_PAGE_SUFFIX = "/my-page"
const WORKSPACE_ID_CACHE_KEY = "japanAiWorkspaceId"

export interface AutoKeyResult {
  apiKey: string
  userId: string
}

export async function fetchJapanAiKeysFromActiveTab(): Promise<AutoKeyResult> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) throw new Error("現在のタブを取得できませんでした。")

  const workspaceId = await resolveWorkspaceId(tab.id, tab.url ?? "")
  const apiUrl = `https://${TARGET_HOST}/${workspaceId}${API_SETTINGS_SUFFIX}`

  if (!sameUrl(tab.url ?? "", apiUrl)) {
    await chrome.tabs.update(tab.id, { url: apiUrl })
    await waitForTabLoaded(tab.id, apiUrl)
  }

  await ensureContentScript(tab.id)
  const keyResult = await chrome.tabs.sendMessage(tab.id, {
    type: "japan-ai-scraper-get-api-key"
  })

  if (keyResult.status !== "api-key-found" || !keyResult.apiKey) {
    throw new Error(keyResult.message || "APIキーを取得できませんでした。")
  }

  const myPageUrl = `https://${TARGET_HOST}/${workspaceId}${MY_PAGE_SUFFIX}`
  await chrome.tabs.update(tab.id, { url: myPageUrl })
  await waitForTabLoaded(tab.id, myPageUrl)
  await ensureContentScript(tab.id)

  const userResult = await chrome.tabs.sendMessage(tab.id, {
    type: "japan-ai-scraper-get-user-id",
    apiKey: keyResult.apiKey
  })

  if (userResult.status !== "done") {
    throw new Error(userResult.message || "JAI User IDを取得できませんでした。")
  }

  return { apiKey: userResult.apiKey as string, userId: userResult.userId as string }
}

async function resolveWorkspaceId(tabId: number, tabUrl: string): Promise<string> {
  const fromUrl = extractWorkspaceId(tabUrl)
  if (fromUrl) {
    await chrome.storage.local.set({ [WORKSPACE_ID_CACHE_KEY]: fromUrl })
    return fromUrl
  }

  const cached = (await chrome.storage.local.get(WORKSPACE_ID_CACHE_KEY))[WORKSPACE_ID_CACHE_KEY]
  if (typeof cached === "string" && cached) return cached

  await chrome.tabs.update(tabId, { url: HOME_URL })
  const resolvedUrl = await waitForJapanAiWorkspaceUrl(tabId)
  const resolved = extractWorkspaceId(resolvedUrl)
  if (!resolved) throw new Error("ワークスペースIDを取得できませんでした。ログイン状態を確認してください。")

  await chrome.storage.local.set({ [WORKSPACE_ID_CACHE_KEY]: resolved })
  return resolved
}

function extractWorkspaceId(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.hostname !== TARGET_HOST) return null
    const first = parsed.pathname.split("/").filter(Boolean)[0] ?? null
    return first && first.includes("-") ? first : null
  } catch {
    return null
  }
}

async function ensureContentScript(tabId: number): Promise<void> {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "japan-ai-scraper-ping" })
    return
  } catch {
    // content script not yet loaded — inject via scripting API
  }

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["contents/japan-ai-scraper.js"]
  })

  await waitForContentScript(tabId)
}

async function waitForContentScript(tabId: number): Promise<void> {
  const start = Date.now()
  while (Date.now() - start < 5_000) {
    try {
      await chrome.tabs.sendMessage(tabId, { type: "japan-ai-scraper-ping" })
      return
    } catch {
      await sleep(200)
    }
  }
  throw new Error("ページ側の処理を開始できませんでした。ページを再読み込みしてから再試行してください。")
}

function waitForTabLoaded(tabId: number, expectedUrl: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener)
      reject(new Error("ページ読み込み待ちがタイムアウトしました。"))
    }, 15_000)

    function listener(
      updatedTabId: number,
      changeInfo: chrome.tabs.TabChangeInfo,
      tab: chrome.tabs.Tab
    ) {
      if (updatedTabId !== tabId || changeInfo.status !== "complete") return
      if (tab.url && tab.url !== expectedUrl) return
      clearTimeout(timeoutId)
      chrome.tabs.onUpdated.removeListener(listener)
      setTimeout(resolve, 700)
    }

    chrome.tabs.onUpdated.addListener(listener)
  })
}

function waitForJapanAiWorkspaceUrl(tabId: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener)
      reject(new Error("Japan AIトップページからワークスペースへの移動待ちがタイムアウトしました。"))
    }, 20_000)

    function listener(
      updatedTabId: number,
      changeInfo: chrome.tabs.TabChangeInfo,
      tab: chrome.tabs.Tab
    ) {
      if (updatedTabId !== tabId || changeInfo.status !== "complete") return
      if (!extractWorkspaceId(tab.url ?? "")) return
      clearTimeout(timeoutId)
      chrome.tabs.onUpdated.removeListener(listener)
      setTimeout(() => resolve(tab.url!), 700)
    }

    chrome.tabs.onUpdated.addListener(listener)
  })
}

function sameUrl(a: string, b: string): boolean {
  try {
    return new URL(a).toString() === new URL(b).toString()
  } catch {
    return false
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
