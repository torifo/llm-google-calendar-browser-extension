import type { CalendarListItem } from "~types/event"

interface CalendarSelectorProps {
  calendars: CalendarListItem[]
  selectedCalendarId?: string
  disabled?: boolean
  onChange: (calendarId: string) => void
}

export const CalendarSelector = ({
  calendars,
  selectedCalendarId,
  disabled,
  onChange
}: CalendarSelectorProps) => (
  <label style={{ display: "grid", gap: 6 }}>
    <span style={{ fontWeight: 600 }}>登録先カレンダー</span>
    <select
      value={selectedCalendarId ?? ""}
      disabled={disabled || calendars.length === 0}
      onChange={(event) => onChange(event.target.value)}
      style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1" }}>
      <option value="" disabled>
        カレンダーを選択
      </option>
      {calendars.map((calendar) => (
        <option key={calendar.id} value={calendar.id}>
          {calendar.primary ? `${calendar.summary} (primary)` : calendar.summary}
        </option>
      ))}
    </select>
  </label>
)
