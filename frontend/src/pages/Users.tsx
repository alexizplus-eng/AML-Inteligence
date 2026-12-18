// Web version — Admin: user accounts, roles, MFA status, lockouts and active sessions.
import { useEffect, useState } from 'react'
import { KeyRound, LockOpen, ShieldOff, UserPlus } from 'lucide-react'
import { api, fmtDate } from '../api'
import { Alert, Badge, Card, Field, Modal, PageHead, Spinner, useToast } from '../ui'
import { useAuth } from '../auth'

const ROLES = ['Analyst', 'Reviewer', 'Admin']
const ROLE_HELP: Record<string, string> = {
  Analyst: 'Cases, screening, research, evidence, reports, regulatory inbox.',
  Reviewer: 'Everything an Analyst can do, plus four-eyes approvals and the audit trail.',
  Admin: 'Everything, plus users, settings, API keys, security and diagnostics.',
}

export default function Users() {
  const toast = useToast()
  const { auth } = useAuth()
  const [d, setD] = useState<any>(null)
  const [add, setAdd] = useState(false)
  const [f, setF] = useState({ username: '', display_name: '', role: 'Analyst', password: '' })
  const [reset, setReset] = useState<any>(null)
  const [tmp, setTmp] = useState('')
  const load = () => api.get('/admin/users').then(setD).catch(e => toast(e.message, 'bad'))
  useEffect(() => { load() }, [])
  const patch = async (u: any, body: any, ok: string) => { try { await api.patch(`/admin/users/${u.id}`, body); toast(ok, 'ok'); load() } catch (e: any) { toast(e.message, 'bad') } }
  if (!d) return <div className="row"><Spinner /> Loading…</div>
  return <>
    <PageHead title="Users & Access" desc="Accounts for the web version. Passwords are stored only as scrypt hashes; two-factor secrets are encrypted. Every change is in the audit trail."
      actions={<button className="btn primary" onClick={() => setAdd(true)}><UserPlus size={16} />Add user</button>} />
    <div className="grid g3" style={{ marginBottom: 14 }}>
      {ROLES.map(r => <Card key={r}><b>{r}</b><div className="small muted">{ROLE_HELP[r]}</div></Card>)}
    </div>
    <Card title="Accounts" pad={false}>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>User</th><th>Role</th><th>Two-factor</th><th>Status</th><th>Last sign-in</th><th>Actions</th></tr></thead><tbody>
        {d.users.map((u: any) => <tr key={u.id}>
          <td><b>{u.username}</b><div className="small muted">{u.display_name}</div></td>
          <td><select className="input sm" value={u.role} disabled={u.username === auth.user?.username} onChange={e => patch(u, { role: e.target.value }, 'Role changed')} aria-label={`Role of ${u.username}`}>
            {ROLES.map(r => <option key={r}>{r}</option>)}</select></td>
          <td>{u.mfa_enabled ? <Badge tone="ok">On</Badge> : <Badge tone={d.require_mfa ? 'bad' : ''}>Off</Badge>}</td>
          <td>{!u.active ? <Badge tone="bad">Deactivated</Badge> : u.locked_until && new Date(u.locked_until) > new Date() ? <Badge tone="warn">Locked</Badge> : u.must_change_pw ? <Badge tone="info">Temporary password</Badge> : <Badge tone="ok">Active</Badge>}</td>
          <td className="small">{u.last_login ? <>{fmtDate(u.last_login)}<div className="muted mono">{u.last_login_ip}</div></> : 'never'}</td>
          <td><div className="row" style={{ gap: 4 }}>
            <button className="btn sm" onClick={() => { setReset(u); setTmp('') }}><KeyRound size={13} />Reset password</button>
            {u.mfa_enabled && <button className="btn sm" onClick={() => patch(u, { reset_mfa: true }, 'Two-factor reset — the user sets it up again')}><ShieldOff size={13} />Reset 2FA</button>}
            {u.locked_until && <button className="btn sm" onClick={() => patch(u, { unlock: true }, 'Unlocked')}><LockOpen size={13} />Unlock</button>}
            {u.username !== auth.user?.username && <button className={`btn sm ${u.active ? 'danger' : ''}`} onClick={() => patch(u, { active: !u.active }, u.active ? 'Deactivated — sessions ended' : 'Reactivated')}>{u.active ? 'Deactivate' : 'Reactivate'}</button>}
          </div></td></tr>)}
      </tbody></table></div>
    </Card>
    <Card title={`Signed in now (${d.sessions.length})`} pad={false} style={{ marginTop: 14 }}>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>User</th><th>IP address</th><th>Signed in</th><th>Last activity</th><th>Browser</th></tr></thead><tbody>
        {d.sessions.map((s: any, i: number) => <tr key={i}><td>{s.user}</td><td className="mono">{s.ip}</td><td>{fmtDate(s.created)}</td><td>{fmtDate(s.last_seen)}</td><td className="small muted">{s.user_agent}</td></tr>)}
      </tbody></table></div>
    </Card>
    <Alert tone="info" title="Server policy (set in the server’s .env file)">Sessions end after {d.idle_minutes} minutes without activity and after {d.max_hours} hours in any case. Two-factor authentication is {d.require_mfa ? <b>required for everyone</b> : 'optional (AML_REQUIRE_MFA=true makes it mandatory)'}. Five wrong attempts lock an account for 15 minutes.</Alert>
    {add && <Modal title="Add user" onClose={() => setAdd(false)} footer={<button className="btn primary" disabled={!f.username || !f.password} onClick={async () => {
      try { await api.post('/admin/users', f); toast(`${f.username} created — they choose their own password at first sign-in`, 'ok'); setAdd(false); setF({ username: '', display_name: '', role: 'Analyst', password: '' }); load() } catch (e: any) { toast(e.message, 'bad') }
    }}>Create</button>}>
      <div className="col" style={{ gap: 10 }}>
        <Field label="Username" hint="3–64 letters, digits, . _ - or @"><input className="input" value={f.username} onChange={e => setF({ ...f, username: e.target.value })} /></Field>
        <Field label="Full name"><input className="input" value={f.display_name} onChange={e => setF({ ...f, display_name: e.target.value })} /></Field>
        <Field label="Role" hint={ROLE_HELP[f.role]}><select className="input" value={f.role} onChange={e => setF({ ...f, role: e.target.value })}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></Field>
        <Field label="Temporary password" hint="At least 12 characters. Give it to the person through a separate channel; they must change it at first sign-in."><input className="input" type="password" autoComplete="new-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></Field>
      </div></Modal>}
    {reset && <Modal title={`Reset password — ${reset.username}`} onClose={() => setReset(null)} footer={<button className="btn primary" disabled={tmp.length < 12} onClick={async () => { await patch(reset, { reset_password: tmp }, 'Password reset — their sessions were ended'); setReset(null) }}>Reset</button>}>
      <Field label="Temporary password" hint="They must change it at the next sign-in. Their open sessions end now."><input className="input" type="password" autoComplete="new-password" value={tmp} onChange={e => setTmp(e.target.value)} /></Field></Modal>}
  </>
}
