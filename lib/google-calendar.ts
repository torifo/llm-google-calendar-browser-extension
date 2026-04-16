import type {
  CalendarEventPayload,
  CalendarListItem,
  CreatedCalendarEvent
} from "~types/event"

const CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3"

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
