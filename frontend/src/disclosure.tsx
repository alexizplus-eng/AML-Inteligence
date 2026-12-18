// "What will be sent, and where" — shown before every external request about a case. The server builds the list; the request
// then runs only with the single-use confirmation it returns.
import React, { useCallback, useContext, useRef, useState } from 'react'
import { Globe2, Lock, Send } from 'lucide-react'
import { api } from './api'
import { Alert, Badge, Modal, Spinner } from './ui'

type Resolver = (id: string | null) => void
const Ctx = React.createContext<(action: string, caseId: number | null, params: any) => Promise<string | null>>(null as any)
export const useDisclose = () => useContext(Ctx)

export function DisclosureProvider({ children }: { children: React.ReactNode }) {
  const [p, setP] = useState<any>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const res = useRef<Resolver | null>(null)
  const disclose = useCallback(async (action: string, caseId: number | null, params: any) => {
    setErr(''); setBusy(true); setP({ loading: true })
    try { setP(await api.post('/disclosure/preview', { action, case_id: caseId, params })) } catch (e: any) { setErr(e.message); setP({ error: true }) } finally { setBusy(false) }
    return new Promise<string | null>(r => { res.current = r })
  }, [])
  const close = (id: string | null) => { res.current?.(id); res.current = null; setP(null) }
  return <Ctx.Provider value={disclose}>{children}
    {p && <Modal wide title="Before anything is sent — please review" onClose={() => close(null)} footer={<>
      <button className="btn" onClick={() => close(null)}>Cancel — send nothing</button>
      <button className="btn primary" disabled={busy || !p.id} onClick={() => close(p.id)}><Send size={15} />{p.nothing_personal_sent ? 'Continue' : 'Send exactly this and run'}</button></>}>
      {busy && <div className="row"><Spinner /> Working out what would be sent…</div>}
      {err && <Alert tone="bad">{err}</Alert>}
      {p.items && <>
        <Alert tone={p.nothing_personal_sent ? 'ok' : 'warn'} title={p.nothing_personal_sent ? 'No personal data leaves the server.' : 'The values below will leave this server.'}>{p.note}</Alert>
        <div className="disclosure-list">
          {p.items.map((it: any, i: number) => <div key={i} className="disclosure-item">
            <div className="row" style={{ gap: 8 }}><Globe2 size={15} /><b>{it.destination}</b>{it.hosts.map((h: string) => <span key={h} className="mono tiny host">{h}</span>)}<span className="spacer" />
              {it.personal ? <Badge tone="warn">sends case data</Badge> : <Badge tone="ok"><Lock size={11} /> no personal data</Badge>}</div>
            <div className="small muted">{it.purpose}</div>
            {it.data.length > 0 && <table className="tbl small" style={{ marginTop: 6 }}><tbody>
              {it.data.map((d: any, j: number) => <tr key={j}><td style={{ width: 190 }} className="muted">{d.field}</td><td>{String(d.value).length > 400
                ? <details><summary>{String(d.value).slice(0, 160)}… ({String(d.value).length} characters — show all)</summary><pre className="pre-wrap">{d.value}</pre></details>
                : <span className="mono">{d.value}</span>}</td></tr>)}</tbody></table>}
          </div>)}
        </div>
        <div className="tiny muted" style={{ marginTop: 8 }}>Your confirmation, the destinations, the field names and a fingerprint of the values are recorded in the audit trail. This confirmation is valid for 10 minutes and only for exactly this request.</div>
      </>}
    </Modal>}
  </Ctx.Provider>
}
