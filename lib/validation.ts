import { APP_TIME_ZONE } from "~lib/config"
import type {
  AttendeeOption,
  CalendarEventPayload,
  EventFormValues,
  ParsedEventCandidate,
  ValidationResult
} from "~types/event"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const validateAttendees = (attendees: AttendeeOption[]): string[] =>
  attendees.map((attendee) => attendee.email).filter((email) => !EMAIL_PATTERN.test(email))

export const validateEventForm = (values: EventFormValues): ValidationResult => {
  const errors: string[] = []

  if (!values.date) {
    errors.push("日付を入力してください。")
  }

  if (!values.startTime) {
    errors.push("開始時刻を入力してください。")
  }

  if (!values.endTime) {
    errors.push("終了時刻を入力してください。")
  }

  if (!values.title.trim()) {
    errors.push("タイトルを入力してください。")
  }

  if (values.date && values.startTime && values.endTime && values.startTime >= values.endTime) {
    errors.push("終了時刻は開始時刻より後にしてください。")
  }

  const invalidEmails = validateAttendees(values.attendees)
  if (invalidEmails.length > 0) {
    errors.push(`メールアドレスの形式が正しくありません: ${invalidEmails.join(", ")}`)
  }

  return { errors }
}

export const candidateToFormValues = (candidate: ParsedEventCandidate): EventFormValues => ({
  title: candidate.title ?? "",
  date: candidate.date ?? "",
  startTime: candidate.startTime ?? "",
  endTime: candidate.endTime ?? "",
  attendees:
    candidate.attendees?.map((email) => ({
      name: email,
      email
    })) ?? [],
  location: candidate.location ?? "",
  description: candidate.description ?? ""
})

export const buildCalendarEventPayload = (values: EventFormValues): CalendarEventPayload => {
  const attendees = values.attendees
    .map((attendee) => attendee.email.trim())
    .filter(Boolean)
    .map((email) => ({ email }))

  return {
    summary: values.title.trim(),
    location: values.location.trim() || undefined,
    description: values.description.trim() || undefined,
    start: {
      dateTime: `${values.date}T${values.startTime}:00+09:00`,
      timeZone: APP_TIME_ZONE
    },
    end: {
      dateTime: `${values.date}T${values.endTime}:00+09:00`,
      timeZone: APP_TIME_ZONE
    },
    attendees: attendees.length > 0 ? attendees : undefined
  }
}
