export type InputMode = "manual" | "ai"

export interface AttendeeOption {
  name: string
  email: string
}

export interface EventFormValues {
  title: string
  date: string
  startTime: string
  endTime: string
  attendees: AttendeeOption[]
  location: string
  description: string
}

export interface ParsedEventCandidate {
  title?: string
  date?: string
  startTime?: string
  endTime?: string
  attendees?: string[]
  location?: string
  description?: string
  confidence?: Record<string, number>
}

export interface CalendarEventPayload {
  summary: string
  location?: string
  description?: string
  start: {
    dateTime: string
    timeZone: string
  }
  end: {
    dateTime: string
    timeZone: string
  }
  attendees?: Array<{ email: string }>
}

export interface CalendarListItem {
  id: string
  summary: string
  primary?: boolean
  accessRole?: string
}

export interface ConflictEvent {
  id: string
  title: string
  startTime: string
  endTime: string
  isAllDay?: boolean
}

export interface CreatedCalendarEvent {
  id: string
  htmlLink?: string
  summary?: string
}

export interface ValidationResult {
  errors: string[]
}

export const DEFAULT_EVENT_FORM: EventFormValues = {
  title: "",
  date: "",
  startTime: "",
  endTime: "",
  attendees: [],
  location: "",
  description: ""
}
