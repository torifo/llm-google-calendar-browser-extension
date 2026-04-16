import type { CSSProperties, ChangeEvent } from "react"

import { AttendeeSelector } from "~components/AttendeeSelector"
import type { EventFormValues } from "~types/event"

interface ManualEventFormProps {
  accessToken?: string
  values: EventFormValues
  disabled?: boolean
  submitLabel: string
  onChange: (nextValues: EventFormValues) => void
  onSubmit: () => void
}

const fieldStyle: CSSProperties = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid #cbd5e1"
}

const update =
  (values: EventFormValues, onChange: (nextValues: EventFormValues) => void) =>
  (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange({
      ...values,
      [event.target.name]: event.target.value
    })
  }

export const ManualEventForm = ({
  accessToken,
  values,
  disabled,
  submitLabel,
  onChange,
  onSubmit
}: ManualEventFormProps) => {
  const handleChange = update(values, onChange)

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span>タイトル</span>
        <input name="title" value={values.title} onChange={handleChange} disabled={disabled} style={fieldStyle} />
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span>日付</span>
          <input
            name="date"
            type="date"
            value={values.date}
            onChange={handleChange}
            disabled={disabled}
            style={fieldStyle}
          />
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label style={{ display: "grid", gap: 6 }}>
            <span>開始</span>
            <input
              name="startTime"
              type="time"
              value={values.startTime}
              onChange={handleChange}
              disabled={disabled}
              style={fieldStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 6 }}>
            <span>終了</span>
            <input
              name="endTime"
              type="time"
              value={values.endTime}
              onChange={handleChange}
              disabled={disabled}
              style={fieldStyle}
            />
          </label>
        </div>
      </div>
      <label style={{ display: "grid", gap: 6 }}>
        <span>参加者</span>
        <AttendeeSelector
          accessToken={accessToken}
          disabled={disabled}
          values={values.attendees}
          onChange={(attendees) =>
            onChange({
              ...values,
              attendees
            })
          }
          hint="社内の名前・ローマ字・メールアドレスで候補検索できます。候補がない場合はメールアドレスを直接追加できます。"
        />
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span>場所</span>
        <input name="location" value={values.location} onChange={handleChange} disabled={disabled} style={fieldStyle} />
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span>説明</span>
        <textarea
          name="description"
          value={values.description}
          onChange={handleChange}
          disabled={disabled}
          rows={4}
          style={{ ...fieldStyle, resize: "vertical" }}
        />
      </label>
      <button
        type="button"
        disabled={disabled}
        onClick={onSubmit}
        style={{
          padding: "10px 12px",
          borderRadius: 10,
          border: "none",
          background: "#0f766e",
          color: "#fff",
          fontWeight: 700
        }}>
        {submitLabel}
      </button>
    </div>
  )
}
