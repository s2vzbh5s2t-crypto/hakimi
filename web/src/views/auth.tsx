import { useState } from "react"
import { Button, TextInput, Tile } from "@carbon/react"
import { MagicWand } from "@carbon/icons-react"
import { toast } from "@/components/toast"
import { api } from "@/lib/api"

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
      <Tile className="hakimi-auth__tile">
        <div className="hakimi-auth__brand">
          <span className="hakimi-auth__logo">
            <MagicWand size={24} />
          </span>
          <div>
            <h1 className="hakimi-auth__title">Hakimi</h1>
            <p className="hakimi-auth__subtitle">单人节点中枢</p>
          </div>
        </div>

        <form className="hakimi-auth__form" onSubmit={submit}>
          {!configured && (
            <>
              <TextInput
                id="p1"
                type="password"
                labelText="设置管理密码（至少 8 位）"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />
              <TextInput
                id="p2"
                type="password"
                labelText="确认密码"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
              />
            </>
          )}
          {configured && (
            <TextInput
              id="p"
              type="password"
              labelText="管理密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          )}
          <Button type="submit" size="lg" disabled={busy}>
            {configured ? "登录" : "创建并登录"}
          </Button>
        </form>
      </Tile>
    </div>
  )
}
