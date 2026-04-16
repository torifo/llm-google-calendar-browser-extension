import type {
  CalendarEventPayload,
  CalendarListItem,
  ConflictEvent,
  CreatedCalendarEvent
} from "~types/event"

const CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3"

interface CalendarApiEvent {
  id?: string
  summary?: string
  start?: {
    dateTime?: string
    date?: string
  }
  end?: {
    dateTime?: string
    date?: string
  }
}

const readErrorMessage = async (response: Response, fallback: string): Promise<string> => {
  try {
    const data = (await response.json()) as { error?: { message?: string } }
    return data.error?.message ?? fallback
  } catch {
    return fallback
  }
}

export const listCalendars = async (accessToken: string): Promise<CalendarListItem[]> => {
  const response = await fetch(`${CALENDAR_API_BASE}/users/me/calendarList`, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Failed to load calendars"))
  }

  const data = (await response.json()) as { items?: CalendarListItem[] }
  return data.items ?? []
}

export const insertEvent = async (
  accessToken: string,
  calendarId: string,
  event: CalendarEventPayload
): Promise<CreatedCalendarEvent> => {
  const response = await fetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(event)
    }
  )

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Failed to create calendar event"))
  }

  return (await response.json()) as CreatedCalendarEvent
}

const formatTime = (dateTime: string): string =>
  new Date(dateTime).toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  })

const getEventBounds = (
  item: CalendarApiEvent
): { start: Date; end: Date; isAllDay: boolean } | null => {
  if (item.start?.dateTime && item.end?.dateTime) {
    return {
      start: new Date(item.start.dateTime),
      end: new Date(item.end.dateTime),
      isAllDay: false
    }
  }

  if (item.start?.date && item.end?.date) {
    return {
      start: new Date(`${item.start.date}T00:00:00+09:00`),
      end: new Date(`${item.end.date}T00:00:00+09:00`),
      isAllDay: true
    }
  }

  return null
}

export const listConflictingEvents = async (
  accessToken: string,
  calendarId: string,
  date: string,
  startTime: string,
  endTime: string
): Promise<ConflictEvent[]> => {
  const dayStart = `${date}T00:00:00+09:00`
  const dayEnd = `${date}T23:59:59+09:00`
  const draftStart = new Date(`${date}T${startTime}:00+09:00`)
  const draftEnd = new Date(`${date}T${endTime}:00+09:00`)

  const query = new URLSearchParams({
    singleEvents: "true",
    orderBy: "startTime",
    timeMin: dayStart,
    timeMax: dayEnd
  })

  const response = await fetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events?${query.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  )

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "競合予定の取得に失敗しました。"))
  }

  const data = (await response.json()) as { items?: CalendarApiEvent[] }

  return (data.items ?? [])
    .map((item) => {
      const bounds = getEventBounds(item)
      return bounds ? { item, bounds } : null
    })
    .filter((entry): entry is { item: CalendarApiEvent; bounds: { start: Date; end: Date; isAllDay: boolean } } =>
      Boolean(entry)
    )
    .filter(({ bounds }) => {
      return bounds.start < draftEnd && bounds.end > draftStart
    })
    .map(({ item, bounds }) => ({
      id:
        item.id ??
        `${item.summary ?? "event"}-${item.start?.dateTime ?? item.start?.date ?? ""}`,
      title: item.summary ?? "無題の予定",
      startTime: bounds.isAllDay ? "終日" : formatTime(item.start!.dateTime!),
      endTime: bounds.isAllDay ? "終日" : formatTime(item.end!.dateTime!),
      isAllDay: bounds.isAllDay
    }))
}
