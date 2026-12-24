import { useEffect, useState, type CSSProperties } from "react"

import { AIEventForm } from "~components/AIEventForm"
import { CalendarSelector } from "~components/CalendarSelector"
import { EventPreview } from "~components/EventPreview"
import { ManualEventForm } from "~components/ManualEventForm"
import { createProvider } from "~lib/providers"
import { getRuntimeConfigIssues } from "~lib/runtime-config"
import { getAccessToken, clearToken } from "~lib/google-auth"
import { insertEvent, listCalendars, listConflictingEvents } from "~lib/google-calendar"
import { resolveDirectoryAttendees } from "~lib/google-people"
import { getSettings, updateSettings } from "~lib/storage"
import {
  buildCalendarEventPayload,
  candidateToFormValues,
  validateEventForm
} from "~lib/validation"
import {
  DEFAULT_EVENT_FORM,
  type ConflictEvent,
  type CalendarListItem,
  type EventFormValues,
  type ParsedEventCandidate,
  type InputMode
} from "~types/event"
import type { LLMProviderType } from "~types/provider"
import { ORGANIZATION_EMAIL_DOMAIN } from "~lib/config"

const containerStyle: CSSProperties = {
  width: 420,
  minHeight: 560,
  padding: 18,
  background: "linear-gradient(180deg, #fff 0%, #f8fafc 100%)",
  color: "#0f172a",
  display: "grid",
  gap: 14
}

const cardStyle: CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 14,
  padding: 14,
  display: "grid",
  gap: 12
}

function Popup() {
  const [settingsLoaded, setSettingsLoaded] = useState(false)
  const [mode, setMode] = useState<InputMode>("manual")
  const [provider, setProvider] = useState<LLMProviderType>("japan-ai")
  const [accessToken, setAccessToken] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [calendars, setCalendars] = useState<CalendarListItem[]>([])
  const [selectedCalendarId, setSelectedCalendarId] = useState("")
  const [manualForm, setManualForm] = useState<EventFormValues>(DEFAULT_EVENT_FORM)
  const [previewCandidate, setPreviewCandidate] = useState<ParsedEventCandidate | null>(null)
  const [conflicts, setConflicts] = useState<ConflictEvent[]>([])
  const [conflictError, setConflictError] = useState("")
  const [isCheckingConflicts, setIsCheckingConflicts] = useState(false)
  const [aiInput, setAiInput] = useState("")
  const [apiKeys, setApiKeys] = useState<Partial<Record<LLMProviderType, string>>>({})
  const [japanAiUserId, setJapanAiUserId] = useState("")
  const [configIssues] = useState<string[]>(() => getRuntimeConfigIssues())

  const hasApiKey = Boolean(apiKeys[provider]?.trim())

  const applySettings = async () => {
    const settings = await getSettings()
    setMode(settings.defaultMode ?? "manual")
    setProvider(settings.aiProvider ?? "japan-ai")
    setApiKeys(settings.apiKeys ?? {})
    setJapanAiUserId(settings.japanAiUserId ?? "")
    setSelectedCalendarId(settings.selectedCalendarId ?? "")
    setSettingsLoaded(true)
  }

  const loadCalendars = async (token: string) => {
    const items = await listCalendars(token)
    setCalendars(items)

    if (!selectedCalendarId && items.length > 0) {
      const nextCalendarId = items.find((item) => item.primary)?.id ?? items[0].id
      setSelectedCalendarId(nextCalendarId)
      await updateSettings((current) => ({
        ...current,
        selectedCalendarId: nextCalendarId
      }))
    }
  }

  useEffect(() => {
    void applySettings()
  }, [])

  useEffect(() => {
    void (async () => {
      try {
        const token = await getAccessToken(false)
        setAccessToken(token)
      } catch {
        // Ignore silent auth failures and keep the explicit login flow.
      }
    })()
  }, [])

  useEffect(() => {
    if (!accessToken) {
      return
    }

    void (async () => {
      try {
        await loadCalendars(accessToken)
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "カレンダー一覧の取得に失敗しました。")
      }
    })()
  }, [accessToken])

  useEffect(() => {
    if (!settingsLoaded) {
      return
    }

    void updateSettings((current) => ({
      ...current,
      defaultMode: mode,
      aiProvider: provider
    }))
  }, [mode, provider, settingsLoaded])

  const handleLogin = async () => {
    setErrorMessage("")
    setStatusMessage("")
    setIsLoading(true)

    try {
      const token = await getAccessToken(true)
      setAccessToken(token)
      setStatusMessage("Google にログインしました。")
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Google ログインに失敗しました。")
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = async () => {
    setErrorMessage("")

    try {
      await clearToken(accessToken)
    } catch {
      setErrorMessage("ログアウトできませんでした。通信を確かめて、もう一度押してください。")
      return
    }

    setAccessToken("")
    setCalendars([])
    setSelectedCalendarId("")
    setStatusMessage("ログアウトしました。")
  }

  const submitEvent = async (values: EventFormValues) => {
    const validation = validateEventForm(values)
    if (validation.errors.length > 0) {
      setErrorMessage(validation.errors.join("\n"))
      return
    }

    if (!selectedCalendarId) {
      setErrorMessage("登録先カレンダーを選択してください。")
      return
    }

    if (!accessToken) {
      setErrorMessage("先に Google ログインしてください。")
      return
    }

    setErrorMessage("")
    setStatusMessage("")
    setIsLoading(true)

    try {
      const result = await insertEvent(accessToken, selectedCalendarId, buildCalendarEventPayload(values))
      setStatusMessage(`予定を登録しました。${result.summary ?? values.title}`)
      setManualForm(DEFAULT_EVENT_FORM)
      setPreviewCandidate(null)
      setConflicts([])
      setConflictError("")
      setAiInput("")
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "予定の登録に失敗しました。")
    } finally {
      setIsLoading(false)
    }
  }

  const handleParse = async () => {
    if (!aiInput.trim()) {
      setErrorMessage("自然言語入力を入力してください。")
      return
    }

    const apiKey = apiKeys[provider] ?? ""
    setErrorMessage("")
    setStatusMessage("")
    setIsLoading(true)

    try {
      const llmProvider = createProvider(provider, apiKey, { japanAiUserId })
      const candidate = await llmProvider.parseEventText(aiInput)
      const resolvedAttendees =
        accessToken && candidate.attendees && candidate.attendees.length > 0
          ? await resolveDirectoryAttendees(accessToken, candidate.attendees, ORGANIZATION_EMAIL_DOMAIN)
          : []
      const nextCandidate: ParsedEventCandidate =
        resolvedAttendees.length > 0 || candidate.attendees?.length
          ? {
              ...candidate,
              attendees: resolvedAttendees.map((attendee) => attendee.email)
            }
          : candidate

      setPreviewCandidate(nextCandidate)
      setManualForm(candidateToFormValues(nextCandidate))
      setStatusMessage(
        resolvedAttendees.length > 0
          ? `仮予定を作成しました。参加者 ${resolvedAttendees.length} 件を社内ユーザーとして反映しました。内容を確認してから登録してください。`
          : "仮予定を作成しました。被っている予定を確認しながら内容を確認してください。"
      )
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "AI 解析に失敗しました。")
    } finally {
      setIsLoading(false)
    }
  }

  const handleCalendarChange = async (calendarId: string) => {
    setSelectedCalendarId(calendarId)
    await updateSettings((current) => ({
      ...current,
      selectedCalendarId: calendarId
    }))
  }

  const openOptions = () => {
    void chrome.runtime.openOptionsPage()
  }

  const handleProviderChange = (nextProvider: LLMProviderType) => {
    setProvider(nextProvider)
    setPreviewCandidate(null)
    setConflicts([])
    setConflictError("")
  }

  useEffect(() => {
    if (!previewCandidate || !accessToken || !selectedCalendarId) {
      setConflicts([])
      setConflictError("")
      setIsCheckingConflicts(false)
      return
    }

    if (!manualForm.date || !manualForm.startTime || !manualForm.endTime) {
      setConflicts([])
      setConflictError("")
      setIsCheckingConflicts(false)
      return
    }

    setIsCheckingConflicts(true)
    setConflictError("")

    void (async () => {
      try {
        const nextConflicts = await listConflictingEvents(
          accessToken,
          selectedCalendarId,
          manualForm.date,
          manualForm.startTime,
          manualForm.endTime
        )
        setConflicts(nextConflicts)
      } catch (error) {
        setConflicts([])
        setConflictError(error instanceof Error ? error.message : "競合予定の確認に失敗しました。")
      } finally {
        setIsCheckingConflicts(false)
      }
    })()
  }, [
    accessToken,
    manualForm.date,
    manualForm.endTime,
    manualForm.startTime,
    previewCandidate,
    selectedCalendarId
  ])

  return (
    <main style={containerStyle}>
      <header style={{ display: "grid", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h1 style={{ margin: 0, fontSize: 20 }}>Calendar AI Helper</h1>
          <button type="button" onClick={openOptions} style={{ border: "none", background: "transparent", color: "#0f766e" }}>
            Settings
          </button>
        </div>
        <div style={{ fontSize: 13, color: "#475569" }}>
          Google Calendar に予定を追加します。AI を使う場合も、登録前に必ず確認画面を通します。
        </div>
      </header>

      <section style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 700 }}>Google ログイン</div>
            <div style={{ fontSize: 12, color: "#475569" }}>
              {accessToken ? "ログイン済みです。" : "Google アカウントで認証してください。"}
            </div>
          </div>
          {accessToken ? (
            <button type="button" onClick={() => void handleLogout()} disabled={isLoading}>
              ログアウト
            </button>
          ) : (
            <button type="button" onClick={() => void handleLogin()} disabled={isLoading}>
              ログイン
            </button>
          )}
        </div>
        <CalendarSelector
          calendars={calendars}
          selectedCalendarId={selectedCalendarId}
          disabled={isLoading || !accessToken}
          onChange={(calendarId) => void handleCalendarChange(calendarId)}
        />
      </section>

      <section style={cardStyle}>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={() => setMode("manual")}
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 10,
              border: mode === "manual" ? "none" : "1px solid #cbd5e1",
              background: mode === "manual" ? "#0f766e" : "#fff",
              color: mode === "manual" ? "#fff" : "#0f172a"
            }}>
            手入力
          </button>
          <button
            type="button"
            onClick={() => setMode("ai")}
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 10,
              border: mode === "ai" ? "none" : "1px solid #cbd5e1",
              background: mode === "ai" ? "#0f766e" : "#fff",
              color: mode === "ai" ? "#fff" : "#0f172a"
            }}>
            AI で入力
          </button>
        </div>

        {mode === "manual" ? (
          <ManualEventForm
            accessToken={accessToken}
            values={manualForm}
            disabled={isLoading}
            submitLabel="そのまま登録"
            onChange={setManualForm}
            onSubmit={() => void submitEvent(manualForm)}
          />
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            <AIEventForm
              input={aiInput}
              provider={provider}
              hasApiKey={hasApiKey}
              disabled={isLoading}
              isParsing={isLoading}
              onInputChange={setAiInput}
              onProviderChange={handleProviderChange}
              onParse={() => void handleParse()}
            />
            {previewCandidate ? (
              <EventPreview
                accessToken={accessToken}
                candidate={previewCandidate}
                conflicts={conflicts}
                conflictError={conflictError}
                isCheckingConflicts={isCheckingConflicts}
                values={manualForm}
                disabled={isLoading}
                onChange={setManualForm}
                onSubmit={() => void submitEvent(manualForm)}
              />
            ) : null}
          </div>
        )}
      </section>

      {statusMessage ? (
        <section style={{ ...cardStyle, color: "#166534", background: "#f0fdf4" }}>{statusMessage}</section>
      ) : null}
      {errorMessage ? (
        <section
          style={{
            ...cardStyle,
            color: "#991b1b",
            background: "#fef2f2",
            whiteSpace: "pre-wrap"
          }}>
          {errorMessage}
        </section>
      ) : null}
      {configIssues.length > 0 ? (
        <section
          style={{
            ...cardStyle,
            color: "#92400e",
            background: "#fffbeb"
          }}>
          <div style={{ fontWeight: 700 }}>設定確認</div>
          <div style={{ display: "grid", gap: 4, fontSize: 13 }}>
            {configIssues.map((issue) => (
              <div key={issue}>- {issue}</div>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  )
}

export default Popup
