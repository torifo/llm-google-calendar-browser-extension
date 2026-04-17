import type { LLMProviderType } from "~types/provider"

interface AIEventFormProps {
  input: string
  provider: LLMProviderType
  hasApiKey: boolean
  disabled?: boolean
  isParsing?: boolean
  onInputChange: (value: string) => void
  onProviderChange: (provider: LLMProviderType) => void
  onParse: () => void
}

export const AIEventForm = ({
  input,
  provider,
  hasApiKey,
  disabled,
  isParsing,
  onInputChange,
  onProviderChange,
  onParse
}: AIEventFormProps) => (
  <div style={{ display: "grid", gap: 10 }}>
    {!hasApiKey ? (
      <div
        style={{
          fontSize: 12,
          color: "#92400e",
          background: "#fef3c7",
          padding: 10,
          borderRadius: 8
        }}>
        AIで入力を使う場合は、右上の Setting から LLM API の設定を行う必要があります。
      </div>
    ) : null}
    <label style={{ display: "grid", gap: 6 }}>
      <span>Provider</span>
      <select
        value={provider}
        disabled={disabled}
        onChange={(event) => onProviderChange(event.target.value as LLMProviderType)}
        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1" }}>
        <option value="japan-ai">JAPAN AI</option>
        <option value="gemini">Gemini（補助用）</option>
      </select>
    </label>
    <div
      style={{
        fontSize: 12,
        color: hasApiKey ? "#166534" : "#92400e",
        background: hasApiKey ? "#dcfce7" : "#fef3c7",
        padding: 10,
        borderRadius: 8
      }}>
      {hasApiKey
        ? "API Key 設定済みです。解析結果はレビュー後にのみ登録できます。"
        : provider === "japan-ai"
          ? "JAI API Key を設定してください。右上の Setting から貼り付けると使えます。"
          : "JAI が使えない場合の補助手段として Gemini API Key を options で設定してください。"}
    </div>
    <label style={{ display: "grid", gap: 6 }}>
      <span>自然言語入力</span>
      <textarea
        value={input}
        disabled={disabled}
        onChange={(event) => onInputChange(event.target.value)}
        rows={5}
        placeholder="例: 来週火曜 15時から16時 渋谷オフィスでakito.shojiと打ち合わせ"
        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1", resize: "vertical" }}
      />
    </label>
    <div style={{ fontSize: 12, color: "#475569", display: "grid", gap: 4 }}>
      <div>日付、開始時間、終了時間、または所要時間のいずれかを入れることを推奨します。</div>
      <div>参加者名を含める場合は、ひらがなまたはローマ字で入力してください。確認画面で参加者を検索・修正できます。</div>
      <div>説明に入れたい内容がある場合は、改行して入力すると整理されやすくなります。</div>
    </div>
    <button
      type="button"
      disabled={disabled || !hasApiKey || !input.trim()}
      onClick={onParse}
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid #334155",
        background: "#fff",
        color: "#0f172a",
        fontWeight: 700
      }}>
      {isParsing ? "解析中..." : "解析して仮予定を作成"}
    </button>
  </div>
)
