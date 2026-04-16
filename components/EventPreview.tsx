import type { EventFormValues, ParsedEventCandidate } from "~types/event"

import { ManualEventForm } from "~components/ManualEventForm"

interface EventPreviewProps {
  accessToken?: string
  candidate: ParsedEventCandidate
  values: EventFormValues
  disabled?: boolean
  onChange: (nextValues: EventFormValues) => void
  onSubmit: () => void
}

const LOW_CONFIDENCE_THRESHOLD = 0.5

export const EventPreview = ({
  accessToken,
  candidate,
  values,
  disabled,
  onChange,
  onSubmit
}: EventPreviewProps) => {
  const confidenceEntries = Object.entries(candidate.confidence ?? {}).filter(
    ([, score]) => typeof score === "number" && score < LOW_CONFIDENCE_THRESHOLD
  )

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {confidenceEntries.length > 0 ? (
        <div style={{ background: "#fff7ed", color: "#9a3412", borderRadius: 8, padding: 10, fontSize: 12 }}>
          要確認: {confidenceEntries.map(([key, score]) => `${key}(${score.toFixed(2)})`).join(", ")}
        </div>
      ) : null}
      <ManualEventForm
        accessToken={accessToken}
        values={values}
        disabled={disabled}
        submitLabel="確認して登録"
        onChange={onChange}
        onSubmit={onSubmit}
      />
    </div>
  )
}
