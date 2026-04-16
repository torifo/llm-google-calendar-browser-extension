import type { ConflictEvent, EventFormValues, ParsedEventCandidate } from "~types/event"

import { ManualEventForm } from "~components/ManualEventForm"

interface EventPreviewProps {
  accessToken?: string
  candidate: ParsedEventCandidate
  conflicts?: ConflictEvent[]
  conflictError?: string
  isCheckingConflicts?: boolean
  values: EventFormValues
  disabled?: boolean
  onChange: (nextValues: EventFormValues) => void
  onSubmit: () => void
}

const LOW_CONFIDENCE_THRESHOLD = 0.5

export const EventPreview = ({
  accessToken,
  candidate,
  conflicts,
  conflictError,
  isCheckingConflicts,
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
      <div style={{ display: "grid", gap: 6, background: "#f8fafc", borderRadius: 8, padding: 10, fontSize: 12 }}>
        <strong>時間帯競合</strong>
        {isCheckingConflicts ? (
          <div style={{ color: "#475569" }}>被っている予定を確認中です...</div>
        ) : conflictError ? (
          <div style={{ color: "#b91c1c" }}>{conflictError}</div>
        ) : conflicts && conflicts.length > 0 ? (
          <>
            <div style={{ color: "#9a3412" }}>
              {conflicts.length === 1
                ? `この予定は「${conflicts[0].title}」と時間帯が重なっています。`
                : `この予定は ${conflicts.length} 件の予定と時間帯が重なっています。`}
            </div>
            {conflicts.map((conflict) => (
              <div key={conflict.id} style={{ color: "#9a3412" }}>
                {conflict.title}（{conflict.startTime}-{conflict.endTime}）
              </div>
            ))}
            <div style={{ color: "#475569" }}>重なっていても登録は可能です。</div>
          </>
        ) : (
          <div style={{ color: "#166534" }}>被っている予定はないです。</div>
        )}
      </div>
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
