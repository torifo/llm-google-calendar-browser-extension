import { useEffect, useMemo, useState, type CSSProperties } from "react"

import { searchDirectoryPeople } from "~lib/google-people"
import type { AttendeeOption } from "~types/event"

interface AttendeeSelectorProps {
  accessToken?: string
  disabled?: boolean
  hint?: string
  values: AttendeeOption[]
  onChange: (nextValues: AttendeeOption[]) => void
}

const inputStyle: CSSProperties = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid #cbd5e1"
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const AttendeeSelector = ({
  accessToken,
  disabled,
  hint,
  values,
  onChange
}: AttendeeSelectorProps) => {
  const [query, setQuery] = useState("")
  const [options, setOptions] = useState<AttendeeOption[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const selectedEmails = useMemo(() => new Set(values.map((item) => item.email)), [values])

  useEffect(() => {
    if (!accessToken || disabled || query.trim().length < 2) {
      setOptions([])
      setErrorMessage("")
      return
    }

    const timer = window.setTimeout(() => {
      void (async () => {
        setIsSearching(true)
        setErrorMessage("")

        try {
          const nextOptions = await searchDirectoryPeople(accessToken, query)
          setOptions(nextOptions.filter((item) => !selectedEmails.has(item.email)))
        } catch (error) {
          setOptions([])
          setErrorMessage(error instanceof Error ? error.message : "参加者候補の取得に失敗しました。")
        } finally {
          setIsSearching(false)
        }
      })()
    }, 250)

    return () => window.clearTimeout(timer)
  }, [accessToken, disabled, query, selectedEmails])

  const addAttendee = (attendee: AttendeeOption) => {
    if (selectedEmails.has(attendee.email)) {
      return
    }

    onChange([...values, attendee])
    setQuery("")
    setOptions([])
  }

  const removeAttendee = (email: string) => {
    onChange(values.filter((item) => item.email !== email))
  }

  const addManualAttendee = () => {
    const trimmed = query.trim()
    if (!EMAIL_PATTERN.test(trimmed) || selectedEmails.has(trimmed)) {
      return
    }

    addAttendee({
      name: trimmed,
      email: trimmed
    })
  }

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {values.map((attendee) => (
          <div
            key={attendee.email}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 8px",
              borderRadius: 999,
              background: "#e2e8f0",
              fontSize: 12
            }}>
            <span>{attendee.name === attendee.email ? attendee.email : `${attendee.name} <${attendee.email}>`}</span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => removeAttendee(attendee.email)}
              style={{ border: "none", background: "transparent", cursor: "pointer", color: "#475569" }}>
              ×
            </button>
          </div>
        ))}
      </div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        disabled={disabled}
        placeholder="名前・ローマ字・メールアドレスで検索"
        style={inputStyle}
      />
      {hint ? <div style={{ fontSize: 12, color: "#475569" }}>{hint}</div> : null}
      {EMAIL_PATTERN.test(query.trim()) ? (
        <button
          type="button"
          disabled={disabled}
          onClick={addManualAttendee}
          style={{
            justifySelf: "start",
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #cbd5e1",
            background: "#fff"
          }}>
          メールアドレスを直接追加
        </button>
      ) : null}
      {isSearching ? <div style={{ fontSize: 12, color: "#475569" }}>候補を検索中です...</div> : null}
      {errorMessage ? <div style={{ fontSize: 12, color: "#b91c1c" }}>{errorMessage}</div> : null}
      {options.length > 0 ? (
        <div style={{ display: "grid", gap: 6, border: "1px solid #e2e8f0", borderRadius: 8, padding: 8 }}>
          {options.map((option) => (
            <button
              key={option.email}
              type="button"
              disabled={disabled}
              onClick={() => addAttendee(option)}
              style={{
                textAlign: "left",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #e2e8f0",
                background: "#fff"
              }}>
              {option.name} {"<"}
              {option.email}
              {">"}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
