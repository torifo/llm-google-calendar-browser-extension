import { GOOGLE_CLIENT_ID } from "~lib/config"

const CHROME_EXTENSION_ID_PATTERN = /^[a-p]{32}$/

const withRuntimeError = (message: string) => {
  const runtimeMessage = chrome.runtime.lastError?.message
  return runtimeMessage ? `${message}: ${runtimeMessage}` : message
}

export const assertGoogleClientId = (): void => {
  if (!GOOGLE_CLIENT_ID) {
    throw new Error("Google OAuth client ID is missing. Set PLASMO_PUBLIC_GOOGLE_CLIENT_ID in .env.")
  }

  if (CHROME_EXTENSION_ID_PATTERN.test(GOOGLE_CLIENT_ID)) {
    throw new Error(
      "PLASMO_PUBLIC_GOOGLE_CLIENT_ID に Chrome 拡張 ID が設定されています。Google OAuth client ID (.apps.googleusercontent.com) を設定してください。"
    )
  }

  if (!GOOGLE_CLIENT_ID.endsWith(".apps.googleusercontent.com")) {
    throw new Error(
      "PLASMO_PUBLIC_GOOGLE_CLIENT_ID の形式が不正です。.apps.googleusercontent.com で終わる OAuth client ID を設定してください。"
    )
  }
}

export const getAccessToken = async (interactive = true): Promise<string> => {
  assertGoogleClientId()

  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive }, (token) => {
      if (chrome.runtime.lastError || !token) {
        reject(new Error(withRuntimeError("Failed to get Google access token")))
        return
      }

      resolve(token)
    })
  })
}

export const clearToken = async (token?: string): Promise<void> => {
  if (!token) {
    return
  }

  // Revoke the grant: dropping only the cached token signs the user back in silently on the next open
  await fetch("https://oauth2.googleapis.com/revoke", {
    method: "POST",
    mode: "no-cors",
    body: new URLSearchParams({ token })
  })

  await new Promise<void>((resolve, reject) => {
    chrome.identity.removeCachedAuthToken({ token }, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(withRuntimeError("Failed to clear cached token")))
        return
      }

      resolve()
    })
  })
}
