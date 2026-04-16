import { useEffect, useState } from "react"

import { ProviderSettings } from "~components/ProviderSettings"
import { getRuntimeConfigIssues } from "~lib/runtime-config"
import { getSettings, saveSettings, type StoredSettings } from "~lib/storage"

function OptionsPage() {
  const [settings, setSettings] = useState<StoredSettings>({
    defaultMode: "manual",
    aiProvider: "japan-ai",
    apiKeys: {}
  })
  const [statusMessage, setStatusMessage] = useState("")
  const [configIssues] = useState<string[]>(() => getRuntimeConfigIssues())

  useEffect(() => {
    void (async () => {
      const stored = await getSettings()
      setSettings({
        defaultMode: stored.defaultMode ?? "manual",
        aiProvider: stored.aiProvider ?? "japan-ai",
        apiKeys: stored.apiKeys ?? {},
        selectedCalendarId: stored.selectedCalendarId,
        japanAiUserId: stored.japanAiUserId
      })
    })()
  }, [])

  const handleSave = async () => {
    await saveSettings(settings)
    setStatusMessage("設定を保存しました。")
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)",
        color: "#0f172a"
      }}>
      <ProviderSettings
        settings={settings}
        onChange={setSettings}
        onSave={() => void handleSave()}
        statusMessage={statusMessage}
        configIssues={configIssues}
      />
    </main>
  )
}

export default OptionsPage
