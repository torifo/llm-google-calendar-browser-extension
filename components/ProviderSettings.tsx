import type { CSSProperties, ChangeEvent } from "react"
import { useState } from "react"

import { GEMINI_PORTAL_URL, JAPAN_AI_PORTAL_URL } from "~lib/config"
import type { StoredSettings } from "~lib/storage"
import type { InputMode } from "~types/event"
import type { LLMProviderType } from "~types/provider"

interface ProviderSettingsProps {
  settings: StoredSettings
  onChange: (nextSettings: StoredSettings) => void
  onSave: () => void
  statusMessage?: string
  configIssues?: string[]
}

const inputStyle: CSSProperties = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid #cbd5e1"
}

const linkStyle: CSSProperties = {
  color: "#0f766e",
  textDecoration: "underline"
}

export const ProviderSettings = ({
  settings,
  onChange,
  onSave,
  statusMessage,
  configIssues
}: ProviderSettingsProps) => {
  const [autoFetching, setAutoFetching] = useState(false)
  const [autoFetchMessage, setAutoFetchMessage] = useState("")

  const handleAutoFetch = async () => {
    setAutoFetching(true)
    setAutoFetchMessage("")

    const response = await chrome.runtime.sendMessage({ type: "fetch-japan-ai-keys" }) as {
      status: string
      apiKey?: string
      userId?: string
      message?: string
    }

    if (response.status === "ok" && response.apiKey) {
      onChange({
        ...settings,
        apiKeys: { ...settings.apiKeys, "japan-ai": response.apiKey },
        japanAiUserId: response.userId ?? settings.japanAiUserId
      })
      setAutoFetchMessage("APIキーとJAI User IDを自動取得しました。「設定を保存」で確定してください。")
    } else {
      setAutoFetchMessage(response.message ?? "自動取得に失敗しました。")
    }

    setAutoFetching(false)
  }

  const updateApiKey =
    (provider: LLMProviderType) => (event: ChangeEvent<HTMLInputElement>) => {
      onChange({
        ...settings,
        apiKeys: {
          ...settings.apiKeys,
          [provider]: event.target.value
        }
      })
    }

  const updateDefaultMode = (event: ChangeEvent<HTMLSelectElement>) => {
    onChange({
      ...settings,
      defaultMode: event.target.value as InputMode
    })
  }

  const updateProvider = (event: ChangeEvent<HTMLSelectElement>) => {
    onChange({
      ...settings,
      aiProvider: event.target.value as LLMProviderType
    })
  }

  const updateJapanAiUserId = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({
      ...settings,
      japanAiUserId: event.target.value
    })
  }

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 24, display: "grid", gap: 16 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>LLM Google Calendar Extension 設定</h1>
        <p style={{ color: "#475569" }}>
          Google ログイン後、JAPAN AI を使って自然言語から予定候補を作成できます。AI の解析結果は仮予定として確認後にのみ登録されます。
        </p>
      </div>
      {configIssues && configIssues.length > 0 ? (
        <div
          style={{
            display: "grid",
            gap: 6,
            padding: 12,
            borderRadius: 10,
            background: "#fffbeb",
            color: "#92400e",
            border: "1px solid #fcd34d"
          }}>
          <strong>環境変数の確認事項</strong>
          {configIssues.map((issue) => (
            <div key={issue}>{issue}</div>
          ))}
        </div>
      ) : null}
      <label style={{ display: "grid", gap: 6 }}>
        <span>既定モード</span>
        <select value={settings.defaultMode ?? "manual"} onChange={updateDefaultMode} style={inputStyle}>
          <option value="manual">手入力</option>
          <option value="ai">AI で入力</option>
        </select>
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span>既定 Provider</span>
        <select value={settings.aiProvider ?? "japan-ai"} onChange={updateProvider} style={inputStyle}>
          <option value="japan-ai">JAPAN AI</option>
          <option value="gemini">Gemini（補助用）</option>
        </select>
      </label>
      <div style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            onClick={() => void handleAutoFetch()}
            disabled={autoFetching}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #0f766e",
              background: autoFetching ? "#e2e8f0" : "#f0fdfa",
              color: "#0f766e",
              fontWeight: 600,
              cursor: autoFetching ? "default" : "pointer",
              whiteSpace: "nowrap"
            }}>
            {autoFetching ? "取得中…" : "Japan AI から自動取得"}
          </button>
          <span style={{ fontSize: 12, color: "#475569" }}>
            現在の Japan AI タブからAPIキーとUser IDを自動で読み込みます。
          </span>
        </div>
        {autoFetchMessage ? (
          <div
            style={{
              fontSize: 12,
              color: autoFetchMessage.includes("失敗") ? "#991b1b" : "#166534"
            }}>
            {autoFetchMessage}
          </div>
        ) : null}
        <label style={{ display: "grid", gap: 6 }}>
          <span>JAPAN AI API Key</span>
          <input
            type="password"
            value={settings.apiKeys?.["japan-ai"] ?? ""}
            onChange={updateApiKey("japan-ai")}
            style={inputStyle}
          />
        </label>
        <div style={{ fontSize: 12, color: "#475569" }}>
          JAI のトップページの左下のアカウント → 設定 → 左下の Chat API で新規発行を選び、適当な名前を付けて
          {" "}
          <a href={JAPAN_AI_PORTAL_URL} target="_blank" rel="noreferrer" style={linkStyle}>
            API Key
          </a>
          {" "}
          を発行してください。発行されたら Key をコピーしてここに貼り付けてください。
        </div>
        <label style={{ display: "grid", gap: 6 }}>
          <span>JAI User ID（personal API Key の場合）</span>
          <input
            type="text"
            value={settings.japanAiUserId ?? ""}
            onChange={updateJapanAiUserId}
            style={inputStyle}
          />
        </label>
        <div style={{ fontSize: 12, color: "#475569" }}>
          personal API Key で `requires userId` エラーが出る場合に設定してください。
        </div>
        <label style={{ display: "grid", gap: 6 }}>
          <span>Gemini API Key（補助用）</span>
          <input
            type="password"
            value={settings.apiKeys?.gemini ?? ""}
            onChange={updateApiKey("gemini")}
            style={inputStyle}
          />
        </label>
        <div style={{ fontSize: 12, color: "#475569" }}>
          JAI が使えない場合や一時的に切り替えたい場合に設定します。Gemini は補助・代替手段です。
          {" "}
          <a href={GEMINI_PORTAL_URL} target="_blank" rel="noreferrer" style={linkStyle}>
            API Key
          </a>
          {" "}
          を開いて設定してください。
        </div>
      </div>
      <div style={{ fontSize: 12, color: "#475569" }}>
        API Key は `chrome.storage.local` に保存されます。拡張機能側ではユーザーが入力した API Key のみを設定として保持します。
      </div>
      <button
        type="button"
        onClick={onSave}
        style={{
          width: 180,
          padding: "10px 12px",
          borderRadius: 10,
          border: "none",
          background: "#0f766e",
          color: "#fff",
          fontWeight: 700
        }}>
        設定を保存
      </button>
      {statusMessage ? <div style={{ color: "#166534", fontSize: 14 }}>{statusMessage}</div> : null}
    </div>
  )
}
