// UBO Check — beneficial ownership, separate from company screening.
// Owners declared by the client ↔ owners on the public register; effective shares through company layers; threshold;
// sanctions screening of every owner; PEP & adverse media for people; analyst review, sign-off and a separate PDF report.
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Building2, CheckCircle2, Download, FileDown, Landmark, Pencil, PlayCircle, Plus, RotateCcw, Search, ShieldAlert, Trash2, User, Users } from 'lucide-react'
import { api, download, fmtDate, waitJob } from '../api'
import { go, useApp } from '../App'
import { roleAtLeast, useAuth } from '../auth'
import { useDisclose } from '../disclosure'
import { Alert, Badge, Card, Empty, Field, JobPanel, Modal, PageHead, Spinner, useToast } from '../ui'

const fmt = (r: number[] | null | undefined) => {
  if (!r) return 'unknown'
  const f = (x: number) => (Math.round(x * 100) / 100).toString()
  return Math.abs(r[1] - r[0]) < 1e-9 ? `${f(r[0])} %` : `${f(r[0])}–${f(r[1])} %`
}
const FLAG_TONE: Record<string, string> = { ubo: 'bad', maybe: 'warn', control: 'bad', unknown: 'warn', company: 'purple', below: '' }
const CMP_TONE = (s: string) => s === 'Matches' ? 'ok' : s === 'Differs' ? 'bad' : s.startsWith('Register not') ? '' : 'warn'
const F_TONE: Record<string, string> = { 'Search snippet only': 'warn', 'Original opened': 'info', Verified: 'bad', 'False positive': 'ok', 'Needs review': 'warn' }

export default function UboCheck({ id }: { id?: number }) {
  return id ? <CheckView id={id} /> : <CheckList />
}

// ------------------------------------------------------------------ list
function CheckList() {
  const [list, setList] = useState<any[] | null>(null)
  const [create, setCreate] = useState(false)
  const toast = useToast()
  const load = () => api.get('/ubo').then(setList).catch(e => toast(e.message, 'bad'))
  useEffect(() => { load() }, [])
  return <div>
    <PageHead title="UBO Check" desc="Beneficial ownership, separate from company screening: owners declared by the client compared with the public register, effective shares through company layers, screening of every owner, and the analyst’s sign-off."
      actions={<>
        <button className="btn" onClick={async () => { try { const c = await api.post('/ubo/demo'); go(`ubo/${c.id}`) } catch (e: any) { toast(e.message, 'bad') } }}><PlayCircle size={16} />Load fictional demo</button>
        <button className="btn primary" onClick={() => setCreate(true)}><Plus size={16} />New UBO check</button></>} />
    <Card pad={false}>
      {!list ? <div className="card-pad row"><Spinner /> Loading…</div> : list.length === 0 ? <Empty icon={<Users size={28} />} title="No UBO checks yet">Start a new check, or load the fictional demo to see every outcome.</Empty> :
        <div className="table-wrap"><table className="tbl"><thead><tr><th>Reference</th><th>Company</th><th>Jurisdiction</th><th>Declared</th><th>Register</th><th>Status</th><th>Updated</th></tr></thead><tbody>
          {list.map(c => <tr key={c.id} className="clickable" onClick={() => go(`ubo/${c.id}`)}>
            <td className="mono">{c.ref}</td><td><b>{c.company.name}</b> {c.is_demo && <Badge tone="purple">DEMO</Badge>}</td><td>{c.company.jurisdiction || '—'}</td>
            <td>{c.owners_declared}</td><td>{c.owners_register}</td><td><Badge tone={c.status === 'Signed off' ? 'ok' : 'info'}>{c.status}</Badge></td><td className="small">{fmtDate(c.updated_at)}</td></tr>)}
        </tbody></table></div>}
    </Card>
    {create && <CompanyModal onClose={() => setCreate(false)} onSaved={c => go(`ubo/${c.id}`)} />}
  </div>
}

function useJurisdictions() {
  const [j, setJ] = useState<any[]>([])
  useEffect(() => { api.get('/ubo/jurisdictions').then(setJ).catch(() => setJ([])) }, [])
  return j
}

function CompanyModal({ check, onClose, onSaved }: { check?: any; onClose: () => void; onSaved: (c: any) => void }) {
  const { cases } = useApp()
  const juris = useJurisdictions()
  const corp = cases.filter(c => c.subject_type === 'corporate')
  const [f, setF] = useState<any>(check ? { ...check.company, threshold: check.threshold, case_id: check.case_id ?? '' } : { name: '', jurisdiction: '', registration_number: '', lei: '', threshold: 25, case_id: '', import_from_case: true })
  const [busy, setBusy] = useState(false)
  const [found, setFound] = useState<any>(null)
  const [finding, setFinding] = useState(false)
  const disclose = useDisclose()
  const toast = useToast()
  const find = async () => {
    const name = (f.name || '').trim()
    const did = await disclose('ubo_find', null, { name }); if (!did) return
    setFinding(true)
    try { setFound(await api.post('/ubo/find', { name, disclosure_id: did })) } catch (e: any) { toast(e.message, 'bad') } finally { setFinding(false) }
  }
  const pick = (r: any) => {
    const code = juris.some(x => x.code === r.jurisdiction) ? r.jurisdiction : f.jurisdiction
    setF({ ...f, name: r.name || f.name, jurisdiction: code, registration_number: r.registration_number || '', lei: r.lei || f.lei || '' })
    setFound(null); toast('Company details filled in from ' + r.source, 'ok')
  }
  const pickCase = (v: string) => {
    const c = corp.find(x => String(x.id) === v)
    setF({ ...f, case_id: v, ...(c && !check ? { name: f.name || c.profile.full_name, registration_number: f.registration_number || c.profile.registration_number || '', lei: f.lei || c.profile.lei || '' } : {}) })
  }
  const save = async () => {
    setBusy(true)
    try {
      const company = { name: f.name, jurisdiction: f.jurisdiction, registration_number: f.registration_number, lei: f.lei }
      const case_id = f.case_id === '' ? null : Number(f.case_id)
      const c = check ? await api.put(`/ubo/${check.id}`, { company, threshold: f.threshold, case_id })
        : await api.post('/ubo', { company, threshold: f.threshold, case_id, import_from_case: f.import_from_case })
      onSaved(c); onClose()
    } catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) }
  }
  const j = juris.find(x => x.code === f.jurisdiction)
  return <Modal wide title={check ? 'Company and threshold' : 'New UBO check'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy || !f.name} onClick={save}>{busy ? <Spinner /> : null}{check ? 'Save' : 'Create'}</button></>}>
    {found && <div style={{ marginBottom: 12 }}>
      <div className="row small" style={{ marginBottom: 6 }}><b>Results for “{found.query}”</b>
        {Object.entries(found.sources).map(([k, v]: any) => <Badge key={k} tone={v.status === 'Completed' ? 'ok' : v.status === 'Not configured' ? '' : 'warn'} title={v.message}>{k}: {v.status}</Badge>)}
        <button className="btn sm" onClick={() => setFound(null)}>Close</button></div>
      {Object.values(found.sources).filter((v: any) => v.status !== 'Completed').map((v: any, i: number) => <div key={i} className="tiny muted">{v.message}</div>)}
      {found.results.length === 0 ? <div className="small muted">No company found with this name. Check the spelling, or choose the country and enter the number yourself.</div> :
        <div className="table-wrap" style={{ maxHeight: 300, overflow: 'auto' }}><table className="tbl"><thead><tr><th>Company</th><th>Country</th><th>Number</th><th>LEI</th><th>Status</th><th>Source</th><th></th></tr></thead><tbody>
          {found.results.map((r: any, i: number) => <tr key={i}><td><b>{r.name}</b><div className="tiny muted">{r.address}</div></td><td>{r.jurisdiction || '—'}</td>
            <td className="mono small">{r.registration_number || '—'}</td><td className="mono tiny">{r.lei || '—'}</td><td className="small">{r.status || '—'}</td>
            <td className="tiny">{r.source}{r.url && <div><a href={r.url} target="_blank" rel="noopener noreferrer">open</a></div>}</td>
            <td><button className="btn sm primary" onClick={() => pick(r)}>Use this</button></td></tr>)}
        </tbody></table></div>}
      <div className="tiny muted" style={{ marginTop: 4 }}>Check that you picked the right company (number, address, status). GLEIF lists only companies that hold an LEI.</div>
    </div>}
    <div className="grid cols-2">
      <Field label="Company legal name" required hint="Only the name is needed: press Find by name to fill in the country, number and LEI from the registers.">
        <div className="row nowrap"><input className="input" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} onKeyDown={e => { if (e.key === 'Enter' && f.name.trim().length >= 2) find() }} />
          <button className="btn" disabled={finding || (f.name || '').trim().length < 2} onClick={find} title="Search Companies House (UK) and the GLEIF LEI index (worldwide) by name">{finding ? <Spinner /> : <Search size={15} />}Find by name</button></div></Field>
      <Field label="Country of registration" hint={j ? (j.api ? `Owners read automatically from the ${j.api} (free key).` : j.registry ? `No free official API — one-click manual search: ${j.registry}.` : 'No verified registry address — manual search.') : undefined}>
        <select className="input" value={f.jurisdiction || ''} onChange={e => setF({ ...f, jurisdiction: e.target.value })}><option value="">— choose —</option>
          {juris.map(x => <option key={x.code} value={x.code}>{x.name}</option>)}</select></Field>
      <Field label="Registration number" hint="UK: the 8-character company number (e.g. 01234567, SC123456)."><input className="input" value={f.registration_number || ''} onChange={e => setF({ ...f, registration_number: e.target.value })} /></Field>
      <Field label="LEI (optional)" hint="Used for GLEIF parent-company records."><input className="input mono" value={f.lei || ''} onChange={e => setF({ ...f, lei: e.target.value })} /></Field>
      <Field label="UBO threshold" hint="Owners at or above this effective share are flagged as UBOs. Persons with other control are flagged too.">
        <select className="input" value={[25, 10].includes(Number(f.threshold)) ? String(f.threshold) : 'custom'} onChange={e => setF({ ...f, threshold: e.target.value === 'custom' ? 20 : Number(e.target.value) })}>
          <option value="25">25 %</option><option value="10">10 % (enhanced due diligence)</option><option value="custom">Other…</option></select>
        {![25, 10].includes(Number(f.threshold)) && <input className="input" style={{ marginTop: 6 }} type="number" min={1} max={100} value={f.threshold} onChange={e => setF({ ...f, threshold: e.target.value })} />}</Field>
      <Field label="Linked company case (optional)" hint="The UBO check stays separate; the link only connects the two.">
        <select className="input" value={f.case_id} onChange={e => pickCase(e.target.value)}><option value="">— not linked —</option>
          {corp.map(c => <option key={c.id} value={c.id}>{c.ref} — {c.profile.full_name}</option>)}</select>
        {!check && f.case_id !== '' && <label className="row small" style={{ marginTop: 6 }}><input type="checkbox" checked={f.import_from_case} onChange={e => setF({ ...f, import_from_case: e.target.checked })} />Import the owners listed in that case as “declared”</label>}</Field>
    </div>
  </Modal>
}

// ------------------------------------------------------------------ one check
function CheckView({ id }: { id: number }) {
  const [c, setC] = useState<any>(null)
  const [job, setJob] = useState<any>(null)
  const [edit, setEdit] = useState(false)
  const [owner, setOwner] = useState<any>(null)        // declared owner being added/edited
  const [regOwner, setRegOwner] = useState(false)      // owner found on a register by manual search
  const { auth } = useAuth()
  const disclose = useDisclose()
  const toast = useToast()
  const load = useCallback(() => api.get(`/ubo/${id}`).then(setC).catch(e => toast(e.message, 'bad')), [id, toast])
  useEffect(() => { load() }, [load])
  if (!c) return <div className="row"><Spinner /> Loading…</div>
  const locked = c.status === 'Signed off'
  const act = async (p: Promise<any>, ok?: string) => { try { const r = await p; if (r && r.id === c.id && r.analysis) setC(r); else await load(); if (ok) toast(ok, 'ok') } catch (e: any) { toast(e.message, 'bad') } }
  const runJob = async (path: string, action: string | null, params: any = {}, body: any = {}) => {
    try {
      let did = null
      if (action) { did = await disclose(action, null, params); if (!did) return }
      const j = await api.post(path, { ...body, ...(did ? { disclosure_id: did } : {}) })
      setJob(j); const done = await waitJob(j.id, setJob)
      if (done.status === 'failed') toast(done.error || 'Failed', 'bad')
      await load()
    } catch (e: any) { toast(e.message, 'bad') }
  }
  const byD = Object.fromEntries(c.declared.map((o: any) => [o.id, o]))
  const reg = c.registry
  const findingsOf = (k: string) => c.findings.filter((f: any) => f.party === k)
  return <div>
    <PageHead title={<span className="row">UBO Check <span className="mono muted" style={{ fontSize: '0.7em' }}>{c.ref}</span> {c.is_demo && <Badge tone="purple">DEMO — FICTIONAL</Badge>}</span>}
      desc={<><b>{c.company.name}</b> · {c.company.jurisdiction || 'country not set'}{c.company.registration_number ? ` · no. ${c.company.registration_number}` : ''} · threshold {fmt([c.threshold, c.threshold])}
        {c.case_id ? <> · linked case <a href={`#/case/${c.case_id}`}>#{c.case_id}</a></> : ''} · <Badge tone={locked ? 'ok' : 'info'}>{c.status}</Badge></>}
      actions={<>
        <button className="btn" onClick={() => go('ubo')}>All UBO checks</button>
        {!locked && <button className="btn" onClick={() => setEdit(true)}><Pencil size={15} />Company & threshold</button>}
        <button className="btn" onClick={() => download(`/ubo/${c.id}/report.pdf`, `${c.ref}_UBO_report.pdf`).catch(e => toast(e.message, 'bad'))}><FileDown size={15} />UBO report (PDF)</button>
        {roleAtLeast(auth.user, 'Admin') && <button className="btn danger" onClick={() => { if (confirm(`Delete ${c.ref}? The audit trail keeps the record of the check.`)) act(api.del(`/ubo/${c.id}`)).then(() => go('ubo')) }}><Trash2 size={15} /></button>}
      </>} />
    {c.completeness.complete ? <Alert tone="ok" title="All sources checked and every owner screened.">The conclusion remains the analyst’s decision.</Alert> :
      <NextSteps c={c} locked={locked} onFind={() => setEdit(true)} onAddOwner={() => setOwner({ kind: 'person', name: '', share: '' })}
        onRegister={() => runJob(`/ubo/${c.id}/registry`, c.registry_plan.length ? 'ubo_registry' : null, { check_id: c.id })}
        onSanctions={() => runJob(`/ubo/${c.id}/sanctions`, 'ubo_sanctions', { check_id: c.id })}
        onResearch={() => runJob(`/ubo/${c.id}/research`, 'ubo_research', { check_id: c.id, sources: null })} />}
    {job && <div style={{ margin: '12px 0' }}><JobPanel job={job} onCancel={() => api.post(`/jobs/${job.id}/cancel`)} /></div>}

    <div className="grid" style={{ marginTop: 14 }}>
      {/* 1 — declared */}
      <Card title="1. Owners declared by the client" icon={<User size={16} />} pad={false}
        actions={!locked && <span className="row">{c.case_id && <button className="btn sm" onClick={() => act(api.post(`/ubo/${c.id}/import-from-case`), 'Owners imported from the case')}>Import from case</button>}
          <button className="btn sm primary" onClick={() => setOwner({ kind: 'person', name: '', share: '' })}><Plus size={13} />Add owner</button></span>}>
        {c.declared.length === 0 ? <div className="card-pad muted small">Enter the owners from the client’s documents (structure chart, register of members, UBO declaration). Add companies too, then the people behind them (“holds through”).</div> :
          <div className="table-wrap"><table className="tbl ubo-tbl"><thead><tr><th>Owner</th><th>Type</th><th>Share</th><th>Holds through</th><th>Born / registered</th><th>Nationality</th><th>Control</th><th>Source</th><th></th></tr></thead><tbody>
            {c.declared.map((o: any) => <tr key={o.id}><td><b>{o.name}</b></td><td>{o.kind === 'company' ? <Badge tone="purple">Company</Badge> : 'Person'}</td>
              <td>{o.share != null ? `${o.share} %` : '—'}</td><td className="small">{o.parent ? byD[o.parent]?.name : 'Directly'}</td>
              <td className="small">{o.kind === 'person' ? o.dob || '—' : `${o.jurisdiction || ''} ${o.registration_number || ''}`}</td><td>{o.nationality || '—'}</td>
              <td className="small">{o.control || '—'}</td><td className="tiny muted">{o.source}</td>
              <td className="row nowrap">{!locked && <><button className="btn sm icon" title="Edit" onClick={() => setOwner(o)}><Pencil size={13} /></button>
                <button className="btn sm icon" title="Remove" onClick={() => act(api.del(`/ubo/${c.id}/owners/${o.id}`))}><Trash2 size={13} /></button></>}</td></tr>)}
          </tbody></table></div>}
      </Card>

      {/* 2 — register */}
      <Card title="2. Owners on the public register" icon={<Landmark size={16} />} pad={false}
        actions={!locked && <span className="row"><button className="btn sm" onClick={() => setRegOwner(true)}><Plus size={13} />Add owner found by manual search</button>
          <button className="btn sm primary" onClick={() => runJob(`/ubo/${c.id}/registry`, c.registry_plan.length ? 'ubo_registry' : null, { check_id: c.id })}><Search size={13} />Check the register</button></span>}>
        <div className="card-pad small">
          {c.registry_plan.length ? <>Sent: only {c.registry_plan.map((p: any) => `${p.data[0].field} to ${p.source}`).join(' and ')} (you confirm first).</> :
            c.is_demo ? <>Demonstration: the register is <b>SIMULATED</b> — nothing is sent.</> :
              !c.company.jurisdiction ? <>Country not set yet — open <b>Company & threshold</b> and press <b>Find by name</b> (only the name is needed).</> :
              c.company.jurisdiction === 'GB' ? <>UK company number missing — open <b>Company & threshold</b> and press <b>Find by name</b>.</> :
              <>No register with a free official API applies to this company — the check gives you the official registry link for a manual search{c.company.lei ? '' : ' (add the LEI via Find by name to also read GLEIF parent companies)'}.</>}
        </div>
        {reg && <>
          <div className="table-wrap"><table className="tbl"><thead><tr><th>Source</th><th>Status</th><th>Retrieved</th><th>Detail</th></tr></thead><tbody>
            {Object.entries(reg.sources || {}).map(([k, v]: any) => <tr key={k}><td><b>{k}</b></td><td><Badge tone={v.status.startsWith('Completed') ? 'ok' : v.status === 'Manual search' ? 'info' : 'warn'}>{v.status}</Badge></td>
              <td className="small">{v.retrieved_at ? (v.retrieved_at === 'SIMULATED' ? 'SIMULATED' : fmtDate(v.retrieved_at)) : '—'}</td>
              <td className="small">{v.message}{v.url && <> · <a href={v.url} target="_blank" rel="noopener noreferrer">register page</a></>}
                {(v.links || []).map((l: any) => <div key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a> <Badge tone={l.status === 'verified' ? 'ok' : 'warn'}>{l.status === 'verified' ? 'address verified' : l.status === 'to_verify' ? 'address to verify' : l.status}</Badge> <span className="tiny muted">Manual search</span></div>)}</td></tr>)}
          </tbody></table></div>
          {(reg.statements || []).map((s: any, i: number) => <div key={i} className="card-pad tiny"><AlertTriangle size={12} /> Register statement ({s.company}): {s.statement}</div>)}
          {reg.owners.length > 0 && <div className="table-wrap"><table className="tbl ubo-tbl"><thead><tr><th>Owner on the register</th><th>Type</th><th>Share (band)</th><th>Control</th><th>Born</th><th>Nationality</th><th>Source</th><th></th></tr></thead><tbody>
            {reg.owners.map((o: any) => <tr key={o.rid}><td><b>{o.name}</b>{o.parent && <div className="tiny muted">through {reg.owners.find((x: any) => x.rid === o.parent)?.name}</div>}{o.layer_note && <div className="tiny" style={{ color: 'var(--warn)' }}>{o.layer_note}</div>}</td>
              <td>{o.kind === 'company' ? <Badge tone="purple">Company</Badge> : 'Person'}</td><td>{fmt(o.share)}</td><td className="small">{(o.control || []).join('; ') || '—'}</td>
              <td className="small">{o.dob || '—'}</td><td>{o.nationality || '—'}</td><td className="tiny muted">{o.source}{o.url && <> · <a href={o.url} target="_blank" rel="noopener noreferrer">open</a></>}</td>
              <td>{!locked && String(o.rid).startsWith('m:') && <button className="btn sm icon" title="Remove" onClick={() => act(api.del(`/ubo/${c.id}/register-owners/${encodeURIComponent(o.rid)}`))}><Trash2 size={13} /></button>}</td></tr>)}
          </tbody></table></div>}
        </>}
      </Card>

      {/* 3 — comparison */}
      <Card title="3. Comparison and effective ownership" icon={<Building2 size={16} />} pad={false}>
        {c.analysis.length === 0 ? <div className="card-pad muted small">Owners appear here once declared or found on the register.</div> :
          <div className="table-wrap"><table className="tbl ubo-tbl"><thead><tr><th>Owner</th><th>Declared</th><th>Register</th><th>Comparison</th><th>Threshold ({fmt([c.threshold, c.threshold])})</th></tr></thead><tbody>
            {c.analysis.map((r: any) => <tr key={r.key}><td><b>{r.name}</b> {r.kind === 'company' && <Badge tone="purple">Company</Badge>}
              {r.register_name && r.register_name !== r.name && <div className="tiny muted">register: {r.register_name}</div>}{r.layers > 0 && <div className="tiny muted">{r.layers} company layer(s) above</div>}</td>
              <td>{fmt(r.effective_declared)}</td><td>{fmt(r.effective_register)}</td>
              <td style={{ maxWidth: 420 }}><Badge tone={CMP_TONE(r.status) + ' wrap'}>{r.status}</Badge>{r.differences.map((x: string, i: number) => <div key={i} className="small" style={{ color: 'var(--bad)' }}>• {x}</div>)}
                {r.notes.map((x: string, i: number) => <div key={i} className="tiny muted">• {x}</div>)}</td>
              <td style={{ maxWidth: 300 }}><Badge tone={FLAG_TONE[r.flag.key] + ' wrap'}>{r.flag.label}</Badge></td></tr>)}
          </tbody></table></div>}
        <div className="card-pad tiny muted">Effective share = share in the company checked, multiplied through every company layer. Register shares are ranges because registers record bands (e.g. 25–50 %).</div>
      </Card>

      {/* 4 — screening */}
      <Card title="4. Screen each owner" icon={<ShieldAlert size={16} />} pad={false}
        actions={!locked && c.analysis.length > 0 && <span className="row">
          <button className="btn sm primary" onClick={() => runJob(`/ubo/${c.id}/sanctions`, 'ubo_sanctions', { check_id: c.id })}><ShieldAlert size={13} />Sanctions lists — all owners</button>
          <button className="btn sm" onClick={() => runJob(`/ubo/${c.id}/research`, 'ubo_research', { check_id: c.id, sources: null })}><Search size={13} />PEP & adverse media — people</button></span>}>
        <div className="card-pad tiny muted">Sanctions: every owner (people and companies) is compared with the official lists on the server — nothing about them is sent. PEP & adverse media: only the people’s names are sent, after you confirm. No result never means “clear”.</div>
        {c.analysis.map((r: any) => {
          const s = c.screening[r.key], rs = c.research[r.key], rv = c.reviews[r.key], fs = findingsOf(r.key)
          return <div key={r.key} className="card-pad" style={{ borderTop: '1px solid var(--border)' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}><b>{r.name}</b>
              <span className="row">
                <Badge tone={(!s ? 'warn' : !s.complete ? 'warn' : s.hits ? 'bad' : 'info') + ' wrap'}>{!s ? 'Sanctions: not screened' : !s.complete ? `Sanctions: INCOMPLETE (${s.incomplete.join(', ')})` : s.hits ? `Sanctions: ${s.hits} possible match(es)` : 'Sanctions: no list hits — not a clearance'}</Badge>
                {r.kind === 'person' && <Badge tone={(!rs ? 'warn' : rs.failed.length ? 'warn' : 'info') + ' wrap'}>{!rs ? 'PEP / media: not run' : rs.failed.length ? `PEP / media: INCOMPLETE (${rs.failed.length} source(s))` : `PEP / media: ${rs.leads} lead(s)`}</Badge>}
              </span></div>
            {s && <div className="tiny muted">{s.summary} · {fmtDate(s.at)} by {s.by}</div>}
            {fs.length > 0 && <div className="table-wrap" style={{ marginTop: 6 }}><table className="tbl"><thead><tr><th>Finding</th><th>Source</th><th>Retrieved</th><th>Snippet</th><th>Status (analyst)</th></tr></thead><tbody>
              {fs.map((f: any) => <FindingRow key={f.id} f={f} statuses={c.finding_statuses} locked={locked} onSave={(status, note) => act(api.put(`/ubo/${c.id}/findings/${f.id}`, { status, note }), 'Saved')} />)}
            </tbody></table></div>}
            <div className="row" style={{ marginTop: 8 }}><span className="small">Analyst review of this owner:</span>
              <select className="input sm" disabled={locked} value={rv?.status || 'Not reviewed'} onChange={e => act(api.put(`/ubo/${c.id}/reviews/${encodeURIComponent(r.key)}`, { status: e.target.value, note: rv?.note || '' }), 'Saved')}>
                {c.owner_reviews.map((x: string) => <option key={x}>{x}</option>)}</select>
              <input className="input sm" style={{ flex: 1, minWidth: 200 }} disabled={locked} placeholder="Note (e.g. passport copy seen, register extract obtained)" defaultValue={rv?.note || ''}
                onBlur={e => { if ((rv?.note || '') !== e.target.value) act(api.put(`/ubo/${c.id}/reviews/${encodeURIComponent(r.key)}`, { status: rv?.status || 'Not reviewed', note: e.target.value }), 'Saved') }} />
              {rv && <span className="tiny muted">{rv.by}, {fmtDate(rv.at)}</span>}</div>
          </div>
        })}
      </Card>

      {/* 5 — sign-off */}
      <SignOff c={c} onDone={setC} />
    </div>

    {edit && <CompanyModal check={c} onClose={() => setEdit(false)} onSaved={setC} />}
    {owner && <OwnerModal check={c} owner={owner} onClose={() => setOwner(null)} onSaved={setC} />}
    {regOwner && <OwnerModal check={c} owner={{ kind: 'person', name: '', share: '' }} register onClose={() => setRegOwner(false)} onSaved={setC} />}
  </div>
}

// What to do next, with one button per step. The check stays INCOMPLETE until every point is resolved.
function NextSteps({ c, locked, onFind, onAddOwner, onRegister, onSanctions, onResearch }: { c: any; locked: boolean; onFind: () => void; onAddOwner: () => void; onRegister: () => void; onSanctions: () => void; onResearch: () => void }) {
  const comp = c.company
  const identified = !!(comp.lei || comp.registration_number)
  const steps: { done: boolean; text: React.ReactNode; action?: React.ReactNode }[] = [
    { done: identified && !!comp.jurisdiction, text: <>Identify the company on the register (country, registration number, LEI) — <b>only the name is needed</b>.</>,
      action: <button className="btn sm primary" onClick={onFind}><Search size={13} />Find by name</button> },
    { done: !!c.registry, text: <>Check the public register{comp.jurisdiction && comp.jurisdiction !== 'GB' ? ' (for this country: GLEIF parents if there is an LEI, plus the official registry link for a manual search)' : ''}.</>,
      action: <button className="btn sm primary" onClick={onRegister}><Landmark size={13} />Check the register</button> },
    { done: c.declared.length > 0, text: <>Enter the owners the client declared (from the structure chart / UBO declaration).</>,
      action: <button className="btn sm primary" onClick={onAddOwner}><Plus size={13} />Add owner</button> },
    { done: c.analysis.length > 0 && c.analysis.every((r: any) => c.screening[r.key]), text: <>Screen every owner against the sanctions lists.</>,
      action: c.analysis.length > 0 ? <button className="btn sm primary" onClick={onSanctions}><ShieldAlert size={13} />Screen owners</button> : undefined },
    { done: c.analysis.filter((r: any) => r.kind === 'person').length > 0 && c.analysis.filter((r: any) => r.kind === 'person').every((r: any) => c.research[r.key]),
      text: <>PEP and adverse-media research for the people.</>,
      action: c.analysis.some((r: any) => r.kind === 'person') ? <button className="btn sm" onClick={onResearch}><Search size={13} />Run research</button> : undefined },
  ]
  const todo = steps.filter(x => !x.done)
  const fresh = !c.registry && c.declared.length === 0
  return <Alert tone={fresh ? 'info' : 'warn'} title={fresh ? 'Next steps — this new check is INCOMPLETE until they are done' : `INCOMPLETE — ${c.completeness.reasons.length} open point(s)`}>
    {!locked && <ol className="small" style={{ margin: '6px 0', paddingLeft: 18 }}>
      {steps.map((x, i) => <li key={i} style={{ marginBottom: 6, opacity: x.done ? 0.55 : 1 }}>
        <span className="row">{x.done ? <CheckCircle2 size={14} color="var(--ok)" /> : null}<span style={{ textDecoration: x.done ? 'line-through' : 'none' }}>{x.text}</span>{!x.done && x.action}</span></li>)}
    </ol>}
    {todo.length === 0 && <div className="small">All steps started — remaining open points:</div>}
    <details><summary className="small">Show every open point ({c.completeness.reasons.length})</summary><ul className="small">{c.completeness.reasons.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul></details>
  </Alert>
}

function FindingRow({ f, statuses, locked, onSave }: { f: any; statuses: string[]; locked: boolean; onSave: (s: string, n: string) => void }) {
  const [st, setSt] = useState(f.status)
  const [note, setNote] = useState(f.note || '')
  const dirty = st !== f.status || note !== (f.note || '')
  return <tr><td className="small">{f.simulated && <Badge tone="purple">SIMULATED</Badge>} <b>{f.title}</b>{f.kind === 'sanctions' && <div><Badge tone="bad">sanctions list</Badge></div>}</td>
    <td className="small">{f.source}{f.url ? <div><a href={f.url} target="_blank" rel="noopener noreferrer">open original</a></div> : f.simulated && <div className="tiny muted">No real source — fictional demonstration list</div>}</td>
    <td className="tiny">{f.retrieved_at && f.retrieved_at !== 'n/a' ? fmtDate(f.retrieved_at) : '—'}</td><td className="tiny" style={{ maxWidth: 360 }}>{f.snippet}</td>
    <td style={{ minWidth: 230 }}><select className="input sm" disabled={locked} value={st} onChange={e => setSt(e.target.value)}>{statuses.map(x => <option key={x}>{x}</option>)}</select>
      <input className="input sm" style={{ width: '100%', marginTop: 4 }} disabled={locked} placeholder="Reason (required for Verified / False positive)" value={note} onChange={e => setNote(e.target.value)} />
      {dirty && !locked && <button className="btn sm primary" style={{ marginTop: 4 }} onClick={() => onSave(st, note)}>Save</button>}
      {f.reviewed_by && <div className="tiny muted"><Badge tone={F_TONE[f.status]}>{f.status}</Badge> {f.reviewed_by}, {fmtDate(f.reviewed_at)}</div>}</td></tr>
}

function OwnerModal({ check, owner, register, onClose, onSaved }: { check: any; owner: any; register?: boolean; onClose: () => void; onSaved: (c: any) => void }) {
  const [f, setF] = useState<any>({ ...owner })
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const companies = register ? (check.registry?.owners || []).filter((o: any) => o.kind === 'company').map((o: any) => ({ id: o.rid, name: o.name }))
    : check.declared.filter((o: any) => o.kind === 'company' && o.id !== owner.id).map((o: any) => ({ id: o.id, name: o.name }))
  const save = async () => {
    setBusy(true)
    try {
      const c = register ? await api.post(`/ubo/${check.id}/register-owners`, f)
        : owner.id ? await api.put(`/ubo/${check.id}/owners/${owner.id}`, f) : await api.post(`/ubo/${check.id}/owners`, f)
      onSaved(c); onClose()
    } catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) }
  }
  const person = f.kind !== 'company'
  return <Modal title={register ? 'Owner found on the register (manual search)' : owner.id ? 'Edit declared owner' : 'Add declared owner'} onClose={onClose} wide
    footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy || !f.name} onClick={save}>{busy && <Spinner />}Save</button></>}>
    {register && <Alert tone="info" title="Register without an API">Enter the owner exactly as the official registry shows it, and say where you found it (registry name and link).</Alert>}
    <div className="grid cols-2">
      <Field label="Type"><select className="input" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option value="person">Person</option><option value="company">Company</option></select></Field>
      <Field label={person ? 'Full name' : 'Company name'} required><input className="input" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Share held (%)" hint="Of the company it holds directly. Leave empty if unknown."><input className="input" type="number" min={0} max={100} step="any" value={f.share ?? ''} onChange={e => setF({ ...f, share: e.target.value })} /></Field>
      <Field label="Holds through" hint="Choose the company it owns, if not the checked company directly.">
        <select className="input" value={f.parent || ''} onChange={e => setF({ ...f, parent: e.target.value || null })}><option value="">Directly (the checked company)</option>
          {companies.map((o: any) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
      {person ? <>
        <Field label="Date of birth" hint="YYYY-MM-DD, MM/YYYY or YYYY"><input className="input" value={f.dob || ''} onChange={e => setF({ ...f, dob: e.target.value })} /></Field>
        <Field label="Nationality"><input className="input" value={f.nationality || ''} onChange={e => setF({ ...f, nationality: e.target.value })} /></Field>
        <Field label="Country of residence"><input className="input" value={f.residence || ''} onChange={e => setF({ ...f, residence: e.target.value })} /></Field>
      </> : <>
        <Field label="Country of registration"><input className="input" value={f.jurisdiction || ''} placeholder="e.g. MH, CY, GB" onChange={e => setF({ ...f, jurisdiction: e.target.value })} /></Field>
        <Field label="Registration number"><input className="input" value={f.registration_number || ''} onChange={e => setF({ ...f, registration_number: e.target.value })} /></Field>
      </>}
      <Field label="Voting rights (%)"><input className="input" type="number" min={0} max={100} step="any" value={f.votes ?? ''} onChange={e => setF({ ...f, votes: e.target.value })} /></Field>
      <Field label="Other control" hint="e.g. right to appoint directors, significant influence, trustee"><input className="input" value={f.control || ''} onChange={e => setF({ ...f, control: e.target.value })} /></Field>
      <Field label={register ? 'Where found (registry and link)' : 'Source'} required={register}><input className="input" value={f.source || ''} placeholder={register ? 'e.g. https://… certificate of shareholders' : 'e.g. UBO declaration form, 12 Nov'} onChange={e => setF({ ...f, source: e.target.value })} /></Field>
    </div>
  </Modal>
}

function SignOff({ c, onDone }: { c: any; onDone: (c: any) => void }) {
  const [conclusion, setConclusion] = useState(c.conclusions[0])
  const [rationale, setRationale] = useState('')
  const [reason, setReason] = useState('')
  const toast = useToast()
  const so = c.signoff
  return <Card title="5. Conclusion and sign-off" icon={<CheckCircle2 size={16} />}>
    {so ? <>
      <Alert tone={so.complete ? 'ok' : 'warn'} title={so.conclusion}>{so.rationale}<div className="tiny muted" style={{ marginTop: 6 }}>Signed off by {so.by}, {fmtDate(so.at)}{!so.complete && ` — while INCOMPLETE (${so.incomplete_reasons.length} open point(s), listed in the report)`}</div></Alert>
      <div className="row" style={{ marginTop: 10 }}><input className="input" style={{ flex: 1 }} placeholder="Reason for re-opening (e.g. new structure chart received)" value={reason} onChange={e => setReason(e.target.value)} />
        <button className="btn" onClick={async () => { try { onDone(await api.post(`/ubo/${c.id}/reopen`, { reason })); setReason('') } catch (e: any) { toast(e.message, 'bad') } }}><RotateCcw size={14} />Re-open</button></div>
    </> : <>
      {c.open_sanctions_findings > 0 && <Alert tone="warn" title={`${c.open_sanctions_findings} sanctions-list finding(s) still open`}>Mark each one Verified or False positive (with a reason) before signing off.</Alert>}
      {!c.completeness.complete && <div className="small muted" style={{ marginBottom: 8 }}>You can sign off an incomplete check; the report then states that it was signed off while INCOMPLETE and lists every open point.</div>}
      <Field label="Conclusion"><select className="input" value={conclusion} onChange={e => setConclusion(e.target.value)}>{c.conclusions.map((x: string) => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Rationale" hint="At least 20 characters: what you verified, which documents, how differences were resolved."><textarea className="input" value={rationale} onChange={e => setRationale(e.target.value)} /></Field>
      <button className="btn primary" disabled={c.open_sanctions_findings > 0 || rationale.trim().length < 20}
        onClick={async () => { try { onDone(await api.post(`/ubo/${c.id}/signoff`, { conclusion, rationale })); toast('UBO check signed off', 'ok') } catch (e: any) { toast(e.message, 'bad') } }}><CheckCircle2 size={15} />Sign off</button>
      <span className="tiny muted" style={{ marginLeft: 10 }}><Download size={11} /> The PDF report can be downloaded at any time (top right).</span>
    </>}
  </Card>
}
