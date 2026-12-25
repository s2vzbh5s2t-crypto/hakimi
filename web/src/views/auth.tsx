import { useState } from "react"
import {
  Button,
  Card,
  Field,
  Input,
  Tooltip,
} from "@fluentui/react-components"
import {
  WandRegular,
  WeatherMoonRegular,
  WeatherSunnyRegular,
} from "@fluentui/react-icons"
import { toast } from "@/components/toast"
import { api } from "@/lib/api"
import { useThemeMode } from "@/lib/theme"

export function AuthView({
  configured,
  onAuthed,
}: {
  configured: boolean
  onAuthed: () => void
}) {
  const [password, setPassword] = useState("")
  const [password2, setPassword2] = useState("")
  const [busy, setBusy] = useState(false)
  const { mode, toggleMode } = useThemeMode()
  const themeLabel = mode === "dark" ? "切换到浅色模式" : "切换到深色模式"

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      if (!configured) {
        if (password.length < 8) throw new Error("密码至少 8 位")
        if (password !== password2) throw new Error("两次密码不一致")
        await api("/api/admin/setup", { method: "POST", body: { password } })
      }
      await api("/api/admin/login", { method: "POST", body: { password } })
      onAuthed()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="hakimi-auth">
      <div className="hakimi-auth__top-actions">
        <Tooltip content={themeLabel} relationship="label">
          <Button
            appearance="subtle"
            shape="circular"
            icon={
              mode === "dark" ? (
                <WeatherSunnyRegular />
              ) : (
                <WeatherMoonRegular />
              )
            }
            aria-label={themeLabel}
            onClick={toggleMode}
          />
        </Tooltip>
      </div>

      <Card className="hakimi-auth__tile">
        <div className="hakimi-auth__brand">
          <span className="hakimi-auth__logo">
            <WandRegular />
          </span>
          <div>
            <h1 className="hakimi-auth__title">Hakimi</h1>
            <p className="hakimi-auth__subtitle">
              {configured ? "登录以管理你的节点中枢" : "初始化管理员密码"}
            </p>
          </div>
        </div>

        <form className="hakimi-auth__form" onSubmit={submit}>
          {!configured && (
            <>
              <Field label="设置管理密码（至少 8 位）">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus
                />
              </Field>
              <Field label="确认密码">
                <Input
                  type="password"
                  value={password2}
                  onChange={(e) => setPassword2(e.target.value)}
                />
              </Field>
            </>
          )}
          {configured && (
            <Field label="管理密码">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />
            </Field>
          )}
          <Button
            type="submit"
            appearance="primary"
            size="large"
            disabled={busy}
          >
            {configured ? "登录" : "创建并登录"}
          </Button>
        </form>
      </Card>
    </div>
  )
}
