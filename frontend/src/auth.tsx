// Web version: sign-in, forced password change / MFA set-up, user menu and idle handling.
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { KeyRound, LogOut, ShieldCheck, UserCircle2 } from 'lucide-react'
import { api, MODE, setCsrf } from './api'
import { Alert, Badge, Field, Modal, Spinner, useToast } from './ui'

export type AuthState = { mode: 'web' | 'desktop'; user: any; csrf?: string; idle_minutes?: number; first_run?: boolean; require_mfa?: boolean;
  mfa_setup_required?: boolean; must_change_pw?: boolean }

const AuthCtx = React.createContext<{ auth: AuthState; refresh: () => Promise<void>; logout: () => Promise<void> }>(null as any)
export const useAuth = () => React.useContext(AuthCtx)
export const roleAtLeast = (user: any, role: 'Analyst' | 'Reviewer' | 'Admin') =>
  !user || MODE !== 'web' || ['Analyst', 'Reviewer', 'Admin'].indexOf(user.role) >= ['Analyst', 'Reviewer', 'Admin'].indexOf(role)

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(MODE === 'desktop' ? { mode: 'desktop', user: null } : null)
  const [notice, setNotice] = useState('')
  const refresh = useCallback(async () => {
    if (MODE !== 'web') return
    try { const s = await api.get('/auth/status'); setCsrf(s.csrf || ''); setAuth(s) } catch (e: any) { setNotice(e.message); setAuth({ mode: 'web', user: null }) }
  }, [])
  const logout = useCallback(async () => { try { await api.post('/auth/logout') } catch { /* already gone */ } setCsrf(''); setAuth({ mode: 'web', user: null }) }, [])
  useEffect(() => { refresh() }, [refresh])
  useEffect(() => {
    const h = (e: Event) => {
      const code = (e as CustomEvent).detail
      if (code === 'login_required') { setNotice('Your session ended after a period of inactivity. Sign in again.'); setCsrf(''); setAuth({ mode: 'web', user: null }) } else refresh()
    }
    window.addEventListener('aml-auth', h); return () => window.removeEventListener('aml-auth', h)
  }, [refresh])
  // Keep the server session alive while the person is actually working; it expires when they are away.
  const last = useRef(0)
  useEffect(() => {
    if (MODE !== 'web' || !auth?.user) return
    const ping = () => { const t = Date.now(); if (t - last.current > 120000) { last.current = t; api.get('/auth/status').then(s => { if (!s.user) { setNotice('Your session ended after a period of inactivity. Sign in again.'); setAuth(s) } }).catch(() => { /* surfaced on next call */ }) } }
    window.addEventListener('keydown', ping); window.addEventListener('mousedown', ping)
    return () => { window.removeEventListener('keydown', ping); window.removeEventListener('mousedown', ping) }
  }, [auth?.user])
  if (!auth) return <div style={{ padding: 40 }} className="row"><Spinner /> Loading…</div>
  if (auth.mode === 'web' && !auth.user) return <Login state={auth} notice={notice} onDone={s => { setNotice(''); setCsrf(s.csrf || ''); setAuth(s) }} />
  if (auth.mode === 'web' && auth.must_change_pw) return <Centered title="Choose your own password"><PasswordForm forced onDone={refresh} /></Centered>
  if (auth.mode === 'web' && auth.mfa_setup_required) return <Centered title="Set up two-factor authentication"><Alert tone="info">This server requires a code from an authenticator app (Microsoft Authenticator, Google Authenticator, Authy…) at every sign-in.</Alert><MfaSetup onDone={refresh} /></Centered>
  return <AuthCtx.Provider value={{ auth, refresh, logout }}>{children}</AuthCtx.Provider>
}

function Centered({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="login-wrap"><div className="card card-pad login-card"><div className="login-brand"><div className="brand-mark" aria-hidden>A</div><div><b>AML Intelligence</b><div className="small muted">Web version</div></div></div><h2>{title}</h2>{children}</div></div>
}

function Login({ state, notice, onDone }: { state: AuthState; notice: string; onDone: (s: AuthState) => void }) {
  const [f, setF] = useState({ username: '', password: '', code: '' })
  const [needCode, setNeedCode] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      const r = await fetch('/api/auth/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, code: needCode ? f.code : undefined }) })
      const j = await r.json()
      if (r.ok) onDone(j)
      else if (j.code === 'mfa_required') { if (needCode) setErr(j.detail); setNeedCode(true) }
      else setErr(j.detail || 'Sign-in failed')
    } catch (x: any) { setErr(x.message) } finally { setBusy(false) }
  }
  return <Centered title="Sign in">
    {notice && <Alert tone="warn">{notice}</Alert>}
    {state.first_run && <Alert tone="info" title="No account exists yet.">An administrator creates the first account on the server: <span className="mono">python -m aml_intel.admin create-user --role Admin</span> (the Windows start script does this for you).</Alert>}
    <form onSubmit={submit} className="col" style={{ gap: 10 }}>
      <Field label="Username"><input className="input" autoComplete="username" autoFocus value={f.username} onChange={e => setF({ ...f, username: e.target.value })} disabled={needCode} /></Field>
      <Field label="Password"><input className="input" type="password" autoComplete="current-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} disabled={needCode} /></Field>
      {needCode && <Field label="6-digit code from your authenticator app"><input className="input mono" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={7} value={f.code} onChange={e => setF({ ...f, code: e.target.value })} /></Field>}
      {err && <Alert tone="bad">{err}</Alert>}
      <button className="btn primary" disabled={busy || !f.username || !f.password}>{busy ? <Spinner /> : <KeyRound size={16} />}{needCode ? 'Verify code' : 'Sign in'}</button>
    </form>
    <p className="tiny muted" style={{ marginTop: 14 }}>Five wrong attempts lock the account for 15 minutes. Every sign-in is recorded in the audit trail with its IP address.</p>
  </Centered>
}

export function PasswordForm({ forced, onDone }: { forced?: boolean; onDone: () => void }) {
  const toast = useToast()
  const [f, setF] = useState({ old: '', new: '', again: '' })
  const [err, setErr] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (f.new !== f.again) return setErr('The new passwords do not match.')
    try { await api.post('/auth/password', { old: f.old, new: f.new }); toast('Password changed', 'ok'); onDone() } catch (x: any) { setErr(x.message) }
  }
  return <form onSubmit={submit} className="col" style={{ gap: 10 }}>
    {forced && <Alert tone="info">Your password was set by an administrator. Choose your own before continuing.</Alert>}
    <Field label="Current password"><input className="input" type="password" autoComplete="current-password" value={f.old} onChange={e => setF({ ...f, old: e.target.value })} /></Field>
    <Field label="New password" hint="At least 12 characters; not containing your username. A short sentence works well."><input className="input" type="password" autoComplete="new-password" value={f.new} onChange={e => setF({ ...f, new: e.target.value })} /></Field>
    <Field label="Repeat new password"><input className="input" type="password" autoComplete="new-password" value={f.again} onChange={e => setF({ ...f, again: e.target.value })} /></Field>
    {err && <Alert tone="bad">{err}</Alert>}
    <button className="btn primary" disabled={!f.old || !f.new}>Change password</button>
  </form>
}

export function MfaSetup({ onDone }: { onDone: () => void }) {
  const toast = useToast()
  const [s, setS] = useState<any>(null)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => { api.post('/auth/mfa/begin').then(setS).catch(e => setErr(e.message)) }, [])
  const confirm = async () => { setErr(''); try { await api.post('/auth/mfa/confirm', { code }); toast('Two-factor authentication is on', 'ok'); onDone() } catch (e: any) { setErr(e.message) } }
  if (!s) return err ? <Alert tone="bad">{err}</Alert> : <div className="row"><Spinner /> Preparing…</div>
  return <div className="col" style={{ gap: 10 }}>
    <ol className="small" style={{ margin: 0, paddingLeft: 18 }}><li>Open your authenticator app and add an account.</li><li>Scan the code, or type the key below.</li><li>Enter the 6-digit code the app shows.</li></ol>
    {/* The QR code is generated on the server from the secret; nothing is loaded from other websites. */}
    {s.qr_svg && <div className="qr" dangerouslySetInnerHTML={{ __html: s.qr_svg }} />}
    <div className="small">Key: <span className="mono">{s.secret}</span></div>
    <Field label="6-digit code"><input className="input mono" inputMode="numeric" maxLength={7} value={code} onChange={e => setCode(e.target.value)} /></Field>
    {err && <Alert tone="bad">{err}</Alert>}
    <button className="btn primary" onClick={confirm} disabled={code.replace(/\s/g, '').length !== 6}><ShieldCheck size={16} />Turn on</button>
  </div>
}

export function UserMenu() {
  const { auth, refresh, logout } = useAuth()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [dlg, setDlg] = useState<'' | 'password' | 'mfa' | 'mfa-off'>('')
  const [pw, setPw] = useState('')
  if (auth.mode !== 'web' || !auth.user) return null
  const u = auth.user
  return <div style={{ position: 'relative' }}>
    <button className="btn ghost sm user-pill" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}><UserCircle2 size={17} /><span className="hide-sm">{u.display_name || u.username}</span><Badge tone={u.role === 'Admin' ? 'purple' : u.role === 'Reviewer' ? 'info' : ''}>{u.role}</Badge></button>
    {open && <div className="card menu" role="menu" onMouseLeave={() => setOpen(false)}>
      <div className="small muted" style={{ padding: '8px 12px' }}>Signed in as <b>{u.username}</b> · sessions end after {auth.idle_minutes} min without activity</div>
      <button className="menu-item" onClick={() => { setDlg('password'); setOpen(false) }}><KeyRound size={15} />Change password</button>
      {u.mfa_enabled ? <button className="menu-item" onClick={() => { setDlg('mfa-off'); setOpen(false) }} disabled={auth.require_mfa}><ShieldCheck size={15} />Two-factor: on{auth.require_mfa ? ' (required)' : ' — turn off'}</button>
        : <button className="menu-item" onClick={() => { setDlg('mfa'); setOpen(false) }}><ShieldCheck size={15} />Set up two-factor authentication</button>}
      <button className="menu-item" onClick={logout}><LogOut size={15} />Sign out</button>
    </div>}
    {dlg === 'password' && <Modal title="Change password" onClose={() => setDlg('')}><PasswordForm onDone={() => setDlg('')} /></Modal>}
    {dlg === 'mfa' && <Modal title="Two-factor authentication" onClose={() => setDlg('')}><MfaSetup onDone={() => { setDlg(''); refresh() }} /></Modal>}
    {dlg === 'mfa-off' && <Modal title="Turn off two-factor authentication" onClose={() => setDlg('')} footer={<button className="btn danger" onClick={async () => { try { await api.post('/auth/mfa/disable', { password: pw }); toast('Two-factor turned off', 'ok'); setDlg(''); refresh() } catch (e: any) { toast(e.message, 'bad') } }}>Turn off</button>}>
      <Field label="Your password"><input className="input" type="password" value={pw} onChange={e => setPw(e.target.value)} /></Field></Modal>}
  </div>
}
