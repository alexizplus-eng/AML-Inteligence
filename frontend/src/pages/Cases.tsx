import { CaseCheck } from './IdentityReview'
import React, { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CalendarClock, CheckSquare, FileText, FolderOpen, Gauge, ListChecks, Pencil, ShieldAlert, Trash2, Upload, UserSearch, Users } from 'lucide-react'
import { api, DECISION_TONE, download, fmtDate, fmtDay, PRELIM_TONE, PROVIDER_TONE } from '../api'
import { go, useApp } from '../App'
import { Alert, Badge, Card, caseStatus, Col, Confirm, DataTable, Empty, Field, Modal, PageHead, RISK_TONE, Spinner, StatusBadge, useToast } from '../ui'
import { roleAtLeast, useAuth } from '../auth'

const today = () => new Date().toISOString().slice(0, 10)
const workCols: Col<any>[] = [
  { key: 'assignee', label: 'Owner', render: r => r.assignee || <span className="muted small">Unassigned</span>, sort: r => r.assignee || '~' },
  { key: 'risk_level', label: 'Risk', render: r => r.risk_level ? <Badge tone={RISK_TONE[r.risk_level]}>{r.risk_level}</Badge> : <span className="muted small">Not set</span>, sort: r => ({ High: 0, Medium: 1, Low: 2 } as any)[r.risk_level] ?? 3 },
  { key: 'target_date', label: 'Target', render: r => r.target_date ? <span className="row nowrap">{fmtDay(r.target_date)}{r.target_date < today() && r.status !== 'Closed' && <StatusBadge status="risk">Missed</StatusBadge>}</span> : '—', sort: r => r.target_date || '9999' },
]

const LABELS: Record<string, string> = {
  full_name: 'Full legal name', first_name: 'First name', middle_name: 'Middle name', last_name: 'Last name', aliases: 'Aliases', maiden_name: 'Maiden name',
  birth_country:'Country of birth',father_name:'Father’s name',mother_name:'Mother’s name',employment_history:'Employment history',
  dob: 'Date of birth', place_of_birth: 'Place of birth', nationalities: 'Nationality', residence_country: 'Residence / address country', gender: 'Gender',
  occupation: 'Occupation', employer: 'Employer', address: 'Address', customer_ref: 'Customer reference', id_numbers: 'Identification', additional_info: 'Additional information',
  trading_names: 'Trading names', registration_number: 'Registration number', lei: 'LEI', incorporation_date: 'Incorporation date', jurisdiction: 'Jurisdiction',
  business_activity: 'Business activity', directors: 'Directors', shareholders: 'Shareholders', ubos: 'UBOs', subject_type: 'Subject type',
}
const fmtVal = (v: any) => Array.isArray(v) ? v.map(x => typeof x === 'object' ? `${x.type}: ${x.number}` : x).join('; ') : String(v)

export function ProfileView({ profile }: { profile: any }) {
  return <dl className="kv">{Object.entries(profile).filter(([k]) => k !== 'subject_type').map(([k, v]) => <React.Fragment key={k}><dt>{LABELS[k] || k}</dt><dd>{fmtVal(v)}</dd></React.Fragment>)}</dl>
}

export function ActiveCases() {
  const { cases, setActiveCase } = useApp()
  const [who, setWho] = useState('all')
  const [me, setMe] = useState('')
  useEffect(() => { api.get('/work').then(w => setMe(w.me)).catch(() => {}) }, [])
  const open = cases.filter(c => c.status !== 'Closed')
  const rows = open.filter(c => who === 'all' || (who === 'mine' ? c.assignee?.toLowerCase() === me.toLowerCase() : !c.assignee))
  const cols: Col<any>[] = [
    { key: 'ref', label: 'Case', render: r => <span className="mono">{r.ref}</span> },
    { key: 'name', label: 'Customer', render: r => <b>{r.profile.full_name}</b>, sort: r => r.profile.full_name },
    { key: 'status', label: 'Status', render: r => <StatusBadge status={caseStatus(r.status)}>{r.status}</StatusBadge> },
    ...workCols,
    { key: 'candidate_count', label: 'Hits', sort: r => r.candidate_count },
    { key: 'review_due', label: 'Review due', render: r => fmtDay(r.review_due) },
    { key: 'updated_at', label: 'Last activity', render: r => fmtDate(r.updated_at) },
    { key: 'demo', label: '', render: r => r.is_demo ? <Badge tone="purple">DEMO</Badge> : null },
  ]
  return <>
    <PageHead title="Cases" desc="Open investigations with their owner, risk level and the team's internal target date." actions={<button className="btn primary" onClick={() => go('new')}>New case</button>} />
    <div className="chip-select" style={{ marginBottom: 10 }}>
      {[['all', `All open (${open.length})`], ['mine', `Mine (${open.filter(c => me && c.assignee?.toLowerCase() === me.toLowerCase()).length})`], ['none', `Unassigned (${open.filter(c => !c.assignee).length})`]].map(([k, l]) =>
        <button key={k} className={`chip ${who === k ? 'on' : ''}`} onClick={() => setWho(k)}>{l}</button>)}
    </div>
    <Card pad={false}><DataTable rows={rows} cols={cols} onRow={r => { setActiveCase(r.id); go(`case/${r.id}`) }} empty="No cases here." /></Card>
  </>
}

export function CaseWorkspace({ id }: { id: number }) {
  const [c, setC] = useState<any>(null)
  const [audit, setAudit] = useState<any[]>([])
  const [edit, setEdit] = useState(false)
  const [del, setDel] = useState(false)
  const [closing,closeForm]=useState(false)
  const [note,setNote]=useState('')
  const [loadError,issue]=useState('')
  const [confirmRef, setConfirmRef] = useState('')
  const [task, setTask] = useState({ title: '', due: '' })
  const [summary, setSummary] = useState<any>(null)
  const openSummary = async () => { try { setSummary(await api.get(`/cases/${id}/summary`)) } catch (e: any) { toast(e.message, 'bad') } }
  const { reloadCases, meta } = useApp()
  const toast = useToast()
  const load = () => { api.get(`/cases/${id}`).then(x=>{setC(x);issue('')}).catch(e => issue(e.message)); api.get(`/cases/${id}/audit`).then(setAudit).catch(e=>toast(e.message,"bad")) }
  useEffect(() => { if (id) load() }, [id])
  if (!id) return <Empty title="No case selected" />
  if (!c) return <div className="row"><Spinner /> Loading case…</div>
  const patch = async (b: any) => { try { setC(await api.patch(`/cases/${id}`, b)); reloadCases(); closeForm(false); setNote(''); toast('Case updated', 'ok') } catch (e: any) { toast(e.message, 'bad') } }
  const lastSanctions = c.runs.find((r: any) => r.kind === 'sanctions')
  const pendingK = c.candidates.filter((k:any)=>!k.review.complete)
  const matches = c.candidates.filter((k:any)=>(k.resolution?.queue||k.review.group)==='matches').sort((a:any,b:any)=>a.triage.rank-b.triage.rank||a.seq-b.seq)
  const count = (g:string)=>c.candidates.filter((k:any)=>(k.resolution?.queue||k.review.group)===g).length
  const outstanding = pendingK.find((k:any)=>(k.resolution?.queue||k.review.group)==='matches')||pendingK[0]
  const outstandingTasks = c.tasks.filter((t:any)=>!t.done).length
  const next = c.status==='Closed' ? null :
    !c.candidates.length ? {text:c.documents.length?'No records extracted. Check the original and add any missed records.':'Upload a screening report to compare identities.',label:'Screening reports',to:'analysis/'+id} :
    outstanding ? (matches.some((k:any)=>!k.review.complete)
      ? {text:matches.filter((k:any)=>!k.review.complete).length+' potential matches to investigate. Check the original identifiers.',label:'Review matches',to:'match/'+id}
      : {text:count('followup')+' unresolved records. Check priority alerts or request missing evidence for a group.',label:'Review other checks',to:'match/'+id+'?queue=followup'}) :
    outstandingTasks ? {text:'Finish the outstanding follow-up tasks.',label:'View tasks',to:'#tasks'} :
    lastSanctions&&!lastSanctions.complete ? {text:'The last sanctions check is incomplete.',label:'Review check',to:'sanctions/'+id} :
    {text:'Check all required research and approvals, export the report and set the status to Closed.',label:'Open reports',to:'reports?case='+id}
  const steps = [
    ['Customer','Profile saved','case/'+id],['Screening',c.documents.length+(c.documents.length===1?' report':' reports'),'analysis/'+id],
    ['Review',(c.candidates.length-pendingK.length)+' of '+c.candidates.length+' resolved','match/'+id],
    ['Sanctions',lastSanctions?(lastSanctions.complete?'Run complete':'Incomplete'):'Not run','sanctions/'+id],
    ['Report',c.status==='Closed'?'Case closed':'View exports','reports?case='+id]
  ]
  return <>
    <PageHead title={<span className="row">{c.profile.full_name} <span className="mono muted" style={{ fontSize: 14 }}>{c.ref}</span><StatusBadge status={caseStatus(c.status)}>{c.status}</StatusBadge>{c.risk_level && <Badge tone={RISK_TONE[c.risk_level]}>{c.risk_level} risk</Badge>}{c.is_demo && <Badge tone="purple">DEMO — fictional</Badge>}</span>}
      desc={`${c.subject_type === 'corporate' ? 'Corporate entity' : 'Individual'} · opened ${fmtDate(c.created_at)} by ${c.created_by}`}
      actions={<>
        <select className="input" style={{ width: 190 }} value={c.status} onChange={e=>e.target.value==='Closed'?closeForm(true):patch({status:e.target.value})} aria-label="Case status">{meta.case_statuses.map((s: string) => <option key={s}>{s}</option>)}</select>
        <input type="date" className="input" style={{ width: 160 }} value={c.review_due || ''} onChange={e => patch({ review_due: e.target.value })} aria-label="Review due date" title="Next review date" />
        <button className="btn" onClick={openSummary}><FileText size={16} />Case summary</button>
      </>} />
    {closing&&<Modal title={'Complete '+c.ref} onClose={()=>closeForm(false)} footer={<button className="btn primary" disabled={!!pendingK.length||(!c.candidates.length && note.trim().length<20)} onClick={()=>patch({status:'Closed',closure_note:note})}>Confirm completion</button>}>
      <p>Verify the evidence and required checks, finish outstanding tasks and save your report before closing.</p>
      {pendingK.length>0&&<Alert tone="warn">{pendingK.length} records still need a decision or approval.</Alert>}
      {!c.candidates.length&&<Alert tone="warn">No records were detected. Verify the original report and document why there are no records to review. An empty extraction is not clearance.</Alert>}
      <Field label="Completion note" required={!c.candidates.length} hint={!c.candidates.length?'Give at least 20 characters and cite the original source.':undefined}><textarea className="input" value={note} onChange={e=>setNote(e.target.value)}/></Field>
    </Modal>}
    {summary && <Modal title={`Case summary — ${c.ref}`} wide onClose={() => setSummary(null)} footer={<>
      <span className="tiny muted" style={{ marginRight: 'auto' }}>Suggested outcomes are for review; the analyst’s decisions are shown separately.</span>
      <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(summary.text); toast('Summary copied — paste it into your case system', 'ok') } catch { toast('Select the text and copy it with Ctrl+C', 'warn') } }}>Copy text</button>
      <button className="btn primary" onClick={() => download(`/cases/${id}/summary.pdf`, `Case_summary_${c.ref}.pdf`)}>Download PDF</button></>}>
      {summary.open_points.length > 0 && <Alert tone="warn" title="Open points:">{summary.open_points.join(' · ')}</Alert>}
      <pre className="summary-text">{summary.text}</pre>
    </Modal>}
    {!c.candidates.length&&!!c.documents.length&&<Alert tone="warn">Review all pages. Record any missed identities. If there are genuinely no results, choose Closed and explain your review.</Alert>}
    {c.is_demo&&c.profile.customer_ref==='DEMO-PRACTICE-02'&&<div className="next-action"><b>Fictional exercise</b> Compare the name, birth date and passport on page 1. Cite your evidence and decide. Return here to export the report and close the case.</div>}
    {next && <div className="next-step"><b>Next step</b><span>{next.text}</span><span className="spacer" />
      <button className="btn primary" onClick={() => next.to==='#tasks'?document.getElementById('tasks')?.scrollIntoView({block:'center'}):go(next.to)}>{next.label}<ArrowRight size={15} /></button></div>}
    <div className="case-steps card">{steps.map(([title,value,link],i)=><button key={link} onClick={()=>go(link)}><span>{i+1} · {title}</span><b>{value}</b></button>)}</div>
    <div className="case-layout">
      <div className="col">
        <Card title="Matches" icon={<UserSearch size={16}/>}>
          {matches.length===0&&<p>No positive or possible matches to show. Check outstanding records before closing.</p>}
          {matches.slice(0,6).map((k:any)=><button className="tool-link" key={k.id} onClick={()=>go('match/'+id+'?c='+k.id)}><strong>{k.name}</strong><span className="spacer"/><Badge tone={k.review.complete?'bad':'warn'}>{k.resolution?.code==='inconclusive'?'Name lead':k.resolution?.label||k.review.label}</Badge><ArrowRight size={14}/></button>)}
          <div className="row case-links"><button className="btn sm" onClick={()=>go('match/'+id)}>Matches ({matches.length})</button>
          <button className="btn sm" onClick={()=>go('match/'+id+'?queue=followup')}>Other checks ({count('followup')})</button>
          <button className="btn sm" onClick={()=>go('match/'+id+'?queue=excluded')}>Excluded ({count('excluded')})</button></div>
        </Card>
        <CaseCheck c={c} refresh={load}/>
        <Card title="Further checks"><div className="row">
          {Object.entries({criteria:'Client criteria',pep:'PEP & associates',adverse:'Adverse media',corporate:'Corporate research',evidence:'Evidence ('+c.findings.length+')'}).map(([k,l])=><button className="btn sm" key={k} onClick={()=>go(k+'/'+id)}>{l}</button>)}
        </div></Card>
        <Card title="Customer profile" actions={<button className="btn sm" onClick={() => setEdit(true)}><Pencil size={14} />Edit</button>}>
          <ProfileView profile={c.profile} />
          <p className="tiny muted" style={{ marginBottom: 0 }}>Editing the profile re-runs every identity comparison; previous analyst decisions are kept unchanged in the history.</p>
        </Card>
      </div>
      <div className="col" style={{ gap: 14 }}>
        <WorkCard c={c} onChanged={x => { setC(x); reloadCases() }} />
        <div id="tasks"/><Card title="Follow-up tasks" icon={<ListChecks size={16} />}>
          <div className="col">
            {c.tasks.length === 0 && <span className="small muted">No tasks.</span>}
            {c.tasks.map((t: any) => <label key={t.id} className="check"><input type="checkbox" checked={t.done} onChange={async e => { await api.patch(`/cases/${id}/tasks/${t.id}`, { done: e.target.checked }); load() }} />
              <span style={{ textDecoration: t.done ? 'line-through' : undefined }}>{t.title}{t.due && <span className="small muted"> · due {fmtDay(t.due)}</span>}</span></label>)}
            <form className="row nowrap" onSubmit={async e => { e.preventDefault(); try { await api.post(`/cases/${id}/tasks`, task); setTask({ title: '', due: '' }); load() } catch (er: any) { toast(er.message, 'bad') } }}>
              <input className="input" placeholder="New task" value={task.title} onChange={e => setTask({ ...task, title: e.target.value })} />
              <input className="input" type="date" style={{ width: 150 }} value={task.due} onChange={e => setTask({ ...task, due: e.target.value })} aria-label="Due date" />
              <button className="btn" disabled={!task.title.trim()}>Add</button></form>
          </div>
        </Card>
        {c.completions?.length>0&&<Card title="Completion notes">{c.completions.map((n:any,i:number)=><p key={i}><b>{n.by} · {fmtDate(n.at)}</b> {n.note}</p>)}</Card>}
        <Card title="Case timeline"  icon={<CalendarClock size={16} />}>
          <div className="timeline" style={{ maxHeight: 380, overflow: 'auto' }}>
            {audit.slice(0, 60).map(a => <div className="t" key={a.id}><div className="small"><b>{a.action.split('_').join(' ').split('.').join(' · ')}</b> · {a.actor}</div><div className="tiny muted">{fmtDate(a.ts)}</div></div>)}
          </div>
        </Card>
        <div className="row"><button className="btn" onClick={() => go(`reports?case=${id}`)}><FileText size={15} />Generate report</button><span className="spacer" />
          <button className="btn danger" onClick={() => setDel(true)}><Trash2 size={15} />Delete case</button></div>
      </div>
    </div>
    {edit && <EditProfile c={c} onClose={() => setEdit(false)} onSaved={x => { setC(x); setEdit(false); reloadCases(); toast('Profile saved; comparisons recalculated', 'ok') }} />}
    {del && <Confirm title={`Delete case ${c.ref}?`} danger confirmLabel="Delete permanently" disabled={confirmRef !== c.ref} onClose={() => setDel(false)}
      onConfirm={async () => { try { await api.del(`/cases/${id}?confirm=${encodeURIComponent(confirmRef)}`); await reloadCases(); toast('Case deleted', 'ok'); go('cases') } catch (e: any) { toast(e.message, 'bad') } }}>
      <p>This permanently deletes the case, its stored reports, candidates, decisions and evidence. The deletion itself is recorded in the audit trail.</p>
      <Field label={`Type ${c.ref} to confirm`}><input className="input" value={confirmRef} onChange={e => setConfirmRef(e.target.value)} /></Field>
    </Confirm>}
  </>
}

// Owner, internal target date and customer risk level. The risk level drives the risk-based review policy, so a reviewer sets it, with a reason.
function WorkCard({ c, onChanged }: { c: any; onChanged: (x: any) => void }) {
  const toast = useToast()
  const { auth } = useAuth()
  const [team, setTeam] = useState<any[]>([])
  const [risk, setRisk] = useState<{ level: string; reason: string } | null>(null)
  useEffect(() => { api.get('/team').then(setTeam).catch(() => {}) }, [])
  const names = Array.from(new Set([...team.map(t => t.name), ...(c.assignee ? [c.assignee] : [])]))
  const work = async (b: any) => { try { onChanged(await api.patch(`/cases/${c.id}/work`, b)); toast('Saved', 'ok') } catch (e: any) { toast(e.message, 'bad') } }
  const canRisk = roleAtLeast(auth.user, 'Reviewer')
  return <Card title="Ownership and risk" icon={<Gauge size={16} />}>
    <div className="grid g2">
      <Field label="Owner"><select className="input" value={c.assignee || ''} onChange={e => work({ assignee: e.target.value || null, expected_assignee: c.assignee || null })}>
        <option value="">Unassigned</option>{names.map(n => <option key={n}>{n}</option>)}</select></Field>
      <Field label="Internal target date" hint="Your team's target, not a legal deadline."><input type="date" className="input" value={c.target_date || ''} onChange={e => work({ target_date: e.target.value || null })} /></Field>
    </div>
    <div className="row" style={{ marginTop: 6 }}>
      <span className="small">Customer risk level:</span>{c.risk_level ? <Badge tone={RISK_TONE[c.risk_level]}>{c.risk_level}</Badge> : <span className="small muted">Not set</span>}
      <span className="spacer" />
      {canRisk ? <button className="btn sm" onClick={() => setRisk({ level: c.risk_level || '', reason: '' })}>Change…</button> : <span className="tiny muted">Set by a reviewer</span>}
    </div>
    <div className="tiny muted">With the risk-based review policy on, every decision on a high-risk customer goes to a second person.</div>
    {risk && <Modal title="Customer risk level" onClose={() => setRisk(null)} footer={<><button className="btn" onClick={() => setRisk(null)}>Cancel</button>
      <button className="btn primary" disabled={risk.reason.trim().length < 10} onClick={async () => {
        try { onChanged(await api.put(`/cases/${c.id}/risk`, { risk_level: risk.level || null, reason: risk.reason })); setRisk(null); toast('Risk level saved', 'ok') } catch (e: any) { toast(e.message, 'bad') }
      }}>Save</button></>}>
      <Field label="Risk level"><select className="input" value={risk.level} onChange={e => setRisk({ ...risk, level: e.target.value })}>
        <option value="">Not set</option><option>Low</option><option>Medium</option><option>High</option></select></Field>
      <Field label="Reason" required hint="For example: PEP relative, high-risk country, EDD completed. Kept encrypted with the case."><textarea className="input" value={risk.reason} onChange={e => setRisk({ ...risk, reason: e.target.value })} /></Field>
    </Modal>}
  </Card>
}

function EditProfile({ c, onClose, onSaved }: { c: any; onClose: () => void; onSaved: (x: any) => void }) {
  const keys = c.subject_type === 'corporate'
    ? ['full_name', 'trading_names', 'aliases', 'registration_number', 'lei', 'incorporation_date', 'jurisdiction', 'residence_country', 'address', 'business_activity', 'directors', 'shareholders', 'ubos', 'customer_ref', 'additional_info']
    : ['full_name', 'first_name', 'middle_name', 'last_name', 'aliases', 'maiden_name', 'dob', 'place_of_birth', 'birth_country', 'father_name', 'mother_name', 'employment_history', 'nationalities', 'residence_country', 'gender', 'occupation', 'employer', 'address', 'customer_ref', 'additional_info']
  const [p, setP] = useState<any>({ ...c.profile })
  const [err, setErr] = useState('')
  return <Modal title="Edit customer profile" wide onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button>
    <button className="btn primary" onClick={async () => { try { onSaved(await api.put(`/cases/${c.id}/profile`, p)) } catch (e: any) { setErr(e.message) } }}>Save & recalculate</button></>}>
    <div className="grid g2">{keys.map(k => <Field key={k} label={LABELS[k]} required={k === 'full_name'}><input className="input" value={typeof p[k] === 'string' ? p[k] : p[k] ? fmtVal(p[k]) : ''} disabled={Array.isArray(p[k])} onChange={e => setP({ ...p, [k]: e.target.value })} /></Field>)}</div>
    {err && <div style={{ marginTop: 10 }}><Alert tone="bad">{err}</Alert></div>}
  </Modal>
}

export function CustomerDatabase() {
  const { cases, setActiveCase } = useApp()
  const [showDemo, setShowDemo] = useState(true)
  const rows = useMemo(() => cases.filter(c => showDemo || !c.is_demo).map(c => ({ id: c.id, ...c, name: c.profile.full_name })), [cases, showDemo])
  const dupNames = useMemo(() => { const m: Record<string, number> = {}; rows.forEach(r => { const k = r.name.toLowerCase().replace(/\s+/g, ' '); m[k] = (m[k] || 0) + 1 }); return m }, [rows])
  const cols: Col<any>[] = [
    { key: 'name', label: 'Customer', render: r => <span className="row"><b>{r.name}</b>{dupNames[r.name.toLowerCase().replace(/\s+/g, ' ')] > 1 && <Badge tone="warn">Possible duplicate</Badge>}{r.is_demo && <Badge tone="purple">DEMO</Badge>}</span> },
    { key: 'subject_type', label: 'Type' },
    { key: 'dob', label: 'DOB / incorporation', render: r => r.profile.dob || r.profile.incorporation_date || '—' },
    { key: 'nat', label: 'Nationality / jurisdiction', render: r => r.profile.nationalities || r.profile.jurisdiction || '—' },
    { key: 'cref', label: 'Customer ref', render: r => r.profile.customer_ref || '—' },
    { key: 'ref', label: 'Case', render: r => <span className="mono">{r.ref}</span> },
    { key: 'status', label: 'Status', render: r => <Badge>{r.status}</Badge> },
  ]
  return <>
    <PageHead title="Customers & register" desc="The customer register (your KYC records, imported from the back office) and every customer with a case. Demonstration data is clearly separated."
      actions={<label className="check"><input type="checkbox" checked={showDemo} onChange={e => setShowDemo(e.target.checked)} /><span>Show demonstration data</span></label>} />
    <RegisterCard />
    <h3 style={{ margin: '16px 0 8px' }}>Customers with a case</h3>
    <Card pad={false}><DataTable rows={rows} cols={cols} onRow={r => { setActiveCase(r.id); go(`case/${r.id}`) }} placeholder="Search name, reference, nationality…" empty="No customers yet." /></Card>
  </>
}

function RegisterCard() {
  const toast = useToast()
  const { auth } = useAuth()
  const [sum, setSum] = useState<any>(null)
  const [res, setRes] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const [acct, setAcct] = useState('')
  const [found, setFound] = useState<any>(null)
  const load = () => api.get('/register').then(setSum).catch(() => {})
  useEffect(() => { load() }, [])
  const admin = roleAtLeast(auth.user, 'Admin')
  return <Card title="Customer register" icon={<Users size={16} />}>
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 16 }}>
      <div className="col">
        <div className="small">{sum ? <><b>{sum.count.toLocaleString()}</b> customer record(s){sum.last_import && <> · last import {fmtDate(sum.last_import)}</>}</> : <Spinner />}</div>
        <div className="tiny muted">Import a CSV or Excel export from your back office. Needed columns: an account / customer number and a name. Also read when present: date of birth, nationality, country, occupation, employer, address, ID number, customer type and risk rating.
          Records are stored encrypted on this computer and never sent anywhere. Use fictional data until your organisation has approved this.</div>
        {admin ? <div className="row">
          <label className="btn">{busy ? <Spinner /> : <Upload size={15} />}Import CSV / Excel<input type="file" accept=".csv,.txt,.xlsx" hidden disabled={busy} onChange={async e => {
            const f = e.target.files?.[0]; e.target.value = ''; if (!f) return
            setBusy(true)
            try { const fd = new FormData(); fd.append('file', f); const r = await api.post('/register/import', fd); setRes(r); setSum(r.summary); toast(`${r.added} added, ${r.updated} updated, ${r.rejected} rejected`, r.rejected ? 'warn' : 'ok') }
            catch (er: any) { toast(er.message, 'bad') } finally { setBusy(false) }
          }} /></label>
          {sum?.count > 0 && <button className="btn ghost danger" onClick={async () => { if (!confirm('Delete every record in the customer register? Cases are not affected.')) return; setSum(await api.del('/register')); toast('Register emptied', 'ok') }}><Trash2 size={14} />Empty register</button>}
        </div> : <span className="tiny muted">An administrator imports the register.</span>}
        {res && <div className="small">
          {res.rejected > 0 && <Alert tone="warn">{Object.entries(res.rejection_reasons).map(([k, v]) => `${v} row(s): ${k}`).join(' · ')}</Alert>}
          <div className="tiny muted">Columns: {res.columns.map((x: any) => `${x.header} → ${x.field || 'ignored'}`).join(' · ')}</div></div>}
      </div>
      <form className="col" onSubmit={async e => { e.preventDefault(); try { setFound(await api.get(`/register/lookup?account=${encodeURIComponent(acct)}`)) } catch (er: any) { toast(er.message, 'bad') } }}>
        <Field label="Look up a customer by account number"><div className="row nowrap"><input className="input" value={acct} onChange={e => setAcct(e.target.value)} placeholder="e.g. ACC-0001" /><button className="btn" disabled={acct.trim().length < 2}>Find</button></div></Field>
        {found && (found.found ? <div className="small"><ProfileView profile={found.profile} />{found.risk_level && <Badge tone={RISK_TONE[found.risk_level]}>Register risk: {found.risk_level}</Badge>}
          <div className="row" style={{ marginTop: 6 }}><button type="button" className="btn sm primary" onClick={() => { sessionStorage.setItem('register-profile', JSON.stringify(found)); go('new') }}>Start a new investigation for this customer</button></div></div>
          : <span className="small muted">No customer with this number in the register.</span>)}
      </form>
    </div>
  </Card>
}

export function CaseManagement() {
  const { cases, setActiveCase, meta } = useApp()
  const [status, setStatus] = useState('')
  const [tasks, setTasks] = useState<any[]>([])
  useEffect(() => { api.get('/tasks').then(setTasks) }, [])
  const rows = cases.filter(c => !status || c.status === status)
  const cols: Col<any>[] = [
    { key: 'ref', label: 'Case', render: r => <span className="mono">{r.ref}</span> },
    { key: 'name', label: 'Customer', render: r => <span className="row"><b>{r.profile.full_name}</b>{r.is_demo && <Badge tone="purple">DEMO</Badge>}</span>, sort: r => r.profile.full_name },
    { key: 'status', label: 'Status', render: r => <StatusBadge status={caseStatus(r.status)}>{r.status}</StatusBadge> },
    ...workCols,
    { key: 'candidate_count', label: 'Hits', sort: r => r.candidate_count },
    { key: 'review_due', label: 'Review due', render: r => <span className={r.review_due && r.review_due < new Date().toISOString().slice(0, 10) ? 'row' : ''}>{fmtDay(r.review_due)}{r.review_due && r.review_due < new Date().toISOString().slice(0, 10) && r.status !== 'Closed' && <Badge tone="bad">Overdue</Badge>}</span> },
    { key: 'created_by', label: 'Opened by' }, { key: 'updated_at', label: 'Last activity', render: r => fmtDate(r.updated_at) },
  ]
  const counts = meta.case_statuses.map((s: string) => [s, cases.filter(c => c.status === s).length])
  return <>
    <PageHead title="Case management" desc="All investigations, statuses, review deadlines and follow-up tasks." />
    <div className="row" style={{ marginBottom: 12 }}>
      <button className={`chip ${!status ? 'on' : ''}`} onClick={() => setStatus('')}>All ({cases.length})</button>
      {counts.map(([s, n]: any) => <button key={s} className={`chip ${status === s ? 'on' : ''}`} onClick={() => setStatus(s)}>{s} ({n})</button>)}
    </div>
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 3fr) minmax(280px, 1fr)', alignItems: 'start' }}>
      <Card pad={false}><DataTable rows={rows} cols={cols} onRow={r => { setActiveCase(r.id); go(`case/${r.id}`) }} /></Card>
      <Card title="Open tasks" icon={<CheckSquare size={16} />}>
        <div className="col">{tasks.filter(t => !t.done).length === 0 && <span className="small muted">No open tasks.</span>}
          {tasks.filter(t => !t.done).map(t => <div key={t.id} className="cand" onClick={() => { setActiveCase(t.case_id); go(`case/${t.case_id}`) }}>
            <div>{t.title}</div><div className="tiny muted"><span className="mono">{t.case_ref}</span>{t.due && ` · due ${fmtDay(t.due)}`}</div></div>)}</div>
      </Card>
    </div>
  </>
}
export { FolderOpen, Users }
