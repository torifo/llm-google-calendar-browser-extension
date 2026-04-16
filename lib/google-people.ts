import type { AttendeeOption } from "~types/event"

interface GooglePeopleResponse {
  people?: Array<{
    names?: Array<{ displayName?: string }>
    emailAddresses?: Array<{ value?: string }>
  }>
}

const PEOPLE_API_BASE = "https://people.googleapis.com/v1"

const readErrorMessage = async (response: Response, fallback: string): Promise<string> => {
  try {
    const data = (await response.json()) as { error?: { message?: string } }
    return data.error?.message ?? fallback
  } catch {
    return fallback
  }
}

export const searchDirectoryPeople = async (
  accessToken: string,
  query: string
): Promise<AttendeeOption[]> => {
  const trimmed = query.trim()
  if (!trimmed) {
    return []
  }

  const searchParams = new URLSearchParams()
  searchParams.set("query", trimmed)
  searchParams.set("readMask", "names,emailAddresses")
  searchParams.set("pageSize", "8")
  searchParams.append("sources", "DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE")
  searchParams.append("sources", "DIRECTORY_SOURCE_TYPE_DOMAIN_CONTACT")

  const response = await fetch(`${PEOPLE_API_BASE}/people:searchDirectoryPeople?${searchParams.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "参加者候補の取得に失敗しました。"))
  }

  const data = (await response.json()) as GooglePeopleResponse
  const unique = new Map<string, AttendeeOption>()

  for (const person of data.people ?? []) {
    const email = person.emailAddresses?.find((item) => item.value)?.value?.trim()
    if (!email) {
      continue
    }

    unique.set(email, {
      name: person.names?.find((item) => item.displayName)?.displayName?.trim() || email,
      email
    })
  }

  return [...unique.values()]
}

const normalizeEmailCandidate = (value: string, organizationEmailDomain?: string): string => {
  const trimmed = value.trim().replace(/^["']|["']$/g, "")
  const angleMatch = trimmed.match(/<([^>]+)>/)
  const extracted = angleMatch?.[1]?.trim() ?? trimmed

  if (extracted.includes("@")) {
    return extracted.toLowerCase()
  }

  if (!organizationEmailDomain) {
    return extracted.toLowerCase()
  }

  return `${extracted}@${organizationEmailDomain.replace(/^@/, "")}`.toLowerCase()
}

export const resolveDirectoryAttendees = async (
  accessToken: string,
  rawAttendees: string[],
  organizationEmailDomain?: string
): Promise<AttendeeOption[]> => {
  const resolved = new Map<string, AttendeeOption>()

  for (const rawAttendee of rawAttendees) {
    const query = normalizeEmailCandidate(rawAttendee, organizationEmailDomain)
    if (!query) {
      continue
    }

    const candidates = await searchDirectoryPeople(accessToken, query)
    const exactMatch =
      candidates.find((candidate) => candidate.email.toLowerCase() === query) ??
      candidates.find(
        (candidate) =>
          candidate.email.split("@")[0]?.toLowerCase() === rawAttendee.trim().toLowerCase()
      )

    if (exactMatch) {
      resolved.set(exactMatch.email, exactMatch)
    }
  }

  return [...resolved.values()]
}
