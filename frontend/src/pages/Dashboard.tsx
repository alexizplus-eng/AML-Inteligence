import { useEffect, useState } from 'react'
import { AlertTriangle, CalendarClock, CheckCircle2, CircleDashed, FolderOpen, HelpCircle, Hourglass, PlayCircle, PlusCircle, ShieldAlert, ShieldCheck, UserCheck, XCircle } from 'lucide-react'
import { api, fmtDate, fmtDay } from '../api'
import { go, useApp } from '../App'
import { Alert, Badge, Card, Empty, PageHead, Spinner, sourceTone, useToast } from '../ui'

export default function Dashboard() {
  const [d, setD] = useState<any>(null)
  const [open, setOpen] = useState<string | null>(null)
  const { reloadCases, setActiveCase, meta, reloadMeta } = useApp()
  const toast = useToast()
  const [loadingDemo, setLoadingDemo] = useState(false)
  const load = () => api.get('/dashboard').then(setD)
  const [news, setNews] = useState<any>(null)
  useEffect(() => { load(); api.get('/news/overview').then(setNews).catch(() => setNews(null)) }, [])
  if (!d) return <div className="row"><Spinner /> Loading dashboard…</div>

  const loadDemo = async () => {
    setLoadingDemo(true)
    try { const r = await api.post('/demo/load'); await reloadCases(); await reloadMeta(); setActiveCase(r.case_id); toast('Fictional demonstration case loaded', 'ok'); go(`match/${r.case_id}`) }
    catch (e: any) { toast(e.message, 'bad') } finally { setLoadingDemo(false) }
  }
  const metrics: { key: string; label: string; icon: any; items: any[]; tone?: string; sub: string }[] = [
    { key: 'active', label: 'Active investigations', icon: FolderOpen, items: d.active_cases, sub: 'Open, in review, awaiting info or escalated' },
    { key: 'pending', label: 'Pending reviews', icon: Hourglass, items: d.pending_reviews, sub: 'Candidates without an analyst decision' },
    { key: 'confirmed', label: 'Positive matches', icon: UserCheck, items: d.confirmed, sub: 'Analyst decision: Positive Match' },
    { key: 'possible', label: 'Possible matches', icon: HelpCircle, items: d.possible, sub: 'Evidence or analyst review points to a possible identity' },
    { key: 'excluded', label: 'Excluded matches', icon: XCircle, items: d.excluded, sub: 'Analyst decision: False Positive' },
    { key: 'escalated', label: 'Escalated', icon: AlertTriangle, items: d.escalated, sub: 'Awaiting additional review' },
    { key: 'awaiting', label: 'Awaiting information', icon: CircleDashed, items: d.awaiting, sub: 'Cases waiting for customer / KYC input' },
    { key: 'approval', label: 'Awaiting supervisor approval', icon: UserCheck, items: d.awaiting_approval || [], sub: 'Four-eyes review pending' },
    { key: 'reviews', label: 'Upcoming review dates', icon: CalendarClock, items: d.upcoming_reviews, sub: 'Due within 60 days (incl. overdue)' },
  ]
  const lists = Object.values(d.lists) as any[]
  const listsOk = lists.filter(l => l.cached && !l.stale).length
  const sel = metrics.find(m => m.key === open)
  const openItem = (it: any) => {
    if (it.candidate_id) { setActiveCase(it.case_id); go(`match/${it.case_id}?c=${it.candidate_id}`) }
    else { setActiveCase(it.id ?? it.case_id); go(`case/${it.id ?? it.case_id}`) }
  }
  return <>
    <PageHead title="Dashboard" desc="Operational overview. Counts reflect analyst decisions and case status — never automated clearance."
      actions={<>
        <button className="btn" onClick={loadDemo} disabled={loadingDemo}>{loadingDemo ? <Spinner /> : <PlayCircle size={16} />}{meta.demo_loaded ? 'Resume fictional case' : 'Load practice case'}</button>
        <button className="btn primary" onClick={() => go('new')}><PlusCircle size={16} />New case</button></>} />
    {d.active_cases.length === 0 && <div style={{ marginBottom: 14 }}><Alert tone="info" title="Getting started.">Create a new investigation, or load the fictional practice case to see the complete workflow (works offline).</Alert></div>}
    <div className="grid" style={{ marginBottom: 14, gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
      {metrics.map(m => <button key={m.key} className="metric" onClick={() => setOpen(open === m.key ? null : m.key)} aria-expanded={open === m.key}>
        <span className="label"><m.icon size={15} />{m.label}</span><span className="value">{m.items.length}</span><span className="sub">{m.sub}</span>
      </button>)}
    </div>
    {sel && <Card title={sel.label} actions={<button className="btn sm" onClick={() => setOpen(null)}>Close</button>} pad={false} style={{ marginBottom: 14 }}>
      {sel.items.length === 0 ? <Empty title="Nothing here" /> :
        <table className="tbl"><tbody>{sel.items.map((it: any, i: number) => <tr key={i} className="clickable" onClick={() => openItem(it)}>
          <td className="mono">{it.case_ref || it.ref}</td><td><b>{it.name}</b></td>
          <td>{it.review_due ? <Badge tone={it.overdue ? 'bad' : 'warn'}>{it.overdue ? 'Overdue ' : 'Due '}{fmtDay(it.review_due)}</Badge> : it.status ? <Badge>{it.status}</Badge> : <Badge tone="info">Open in Match review</Badge>}</td>
          <td>{it.is_demo && <Badge tone="purple">DEMO</Badge>}</td></tr>)}</tbody></table>}
    </Card>}
    {news && <Card title="Regulatory change" icon={<CalendarClock size={16} />} style={{ marginBottom: 14 }}>
      {[['ofac', 'OFAC sanctions news'], ['regulators', 'Seven regulators']].map(([scope, label]) => { const c = news.counts_by_scope[scope]; return <div key={scope} className="row" style={{ gap: 14, marginBottom: 6 }}>
        <b style={{ width: 170 }}>{label}</b>
        {[['new', 'New since my last review'], ['mine', 'Assigned to me'], ['awaiting', 'Awaiting review'], ['overdue', 'Overdue'], ...(scope === 'regulators' ? [['applicability', 'Applicability to confirm']] : [])].map(([k, l]) =>
          <button key={k} className="btn ghost sm" onClick={() => { localStorage.setItem(`news-view-${scope}`, k); go(scope) }}><b style={{ fontSize: 16 }}>{c[k]}</b><span className="small">{l}</span></button>)}
        <span className="spacer" /><button className="btn sm" onClick={() => go(scope)}>Open</button></div> })}
      <div className="row" style={{ marginTop: 4 }}><span className="small"><Badge tone="ok">{news.sources.filter((s: any) => s.channel_status.kind === 'live').length} live</Badge> <Badge tone="warn">{news.sources.filter((s: any) => s.channel_status.kind === 'unavailable').length} unavailable (publisher refuses)</Badge> <Badge tone="bad">{news.sources.filter((s: any) => s.channel_status.kind === 'failing').length} failing</Badge> <Badge tone="info">{news.sources.filter((s: any) => s.channel_status.kind === 'unverified').length} not yet verified</Badge> channels</span></div>
      {news.alerts.length > 0 && <Alert tone="bad" title={`${news.alerts.length} channel(s) failing or stale — the last successful data is still shown.`}>See Source Catalogue → Coverage for the reasons.</Alert>}
    </Card>}
    <div className="grid g3">
      <Card title="Recent investigations" icon={<FolderOpen size={16} />} pad={false}>
        {d.recent.length === 0 ? <Empty title="No investigations yet" /> :
          <table className="tbl"><tbody>{d.recent.map((c: any) => <tr key={c.id} className="clickable" onClick={() => openItem(c)}>
            <td><div><b>{c.name}</b> {c.is_demo && <Badge tone="purple">DEMO</Badge>}</div><div className="small muted mono">{c.ref}</div></td>
            <td><Badge>{c.status}</Badge><div className="tiny muted">{fmtDate(c.updated_at)}</div></td></tr>)}</tbody></table>}
      </Card>
      <Card title="Evidence quality" icon={<ShieldCheck size={16} />}>
        <div className="col" style={{ gap: 12 }}>
          <div className="row"><CheckCircle2 size={16} color="var(--ok)" /><b>{d.findings.verified}</b><span>verified original sources</span></div>
          <div className="row"><AlertTriangle size={16} color="var(--warn)" /><b>{d.findings.unverified}</b><span>unverified leads (snippets, secondary, inaccessible)</span></div>
          <div className="divider" />
          <h4>Review policy</h4>
          <p className="small muted">Possible matches need investigation. Positive matches require an analyst’s decision and any required approval.</p>
        </div>
      </Card>
      <Card title="Screening source availability" icon={<ShieldAlert size={16} />} actions={<button className="btn sm" onClick={() => go('api')}>Manage</button>}>
        <div className="col" style={{ gap: 8 }}>
          {lists.map(l => <div key={l.key} className="row nowrap"><span className={`dot ${!l.cached ? 'bad' : l.stale ? 'warn' : 'ok'}`} />
            <span className="ellipsis" style={{ flex: 1 }}>{l.label}</span>
            <span className="small muted">{!l.cached ? 'Not downloaded' : l.stale ? `Stale (${l.age_hours} h)` : `${l.meta.count.toLocaleString()} records`}</span></div>)}
          {listsOk < lists.length && <Alert tone="warn">{lists.length - listsOk} official list(s) not current. Screening against them will be reported as incomplete — never as clear.</Alert>}
          <div className="divider" />
          <h4>Public research API health</h4>
          {Object.keys(d.api).length === 0 ? <span className="small muted">Not checked yet — run a health check in API Management.</span> :
            Object.entries(d.api).slice(0, 8).map(([k, v]: any) => <div key={k} className="row nowrap small"><span className={`dot ${sourceTone(v.status)}`} /><span className="ellipsis" style={{ flex: 1 }}>{k}</span><span className="muted">{v.status}</span></div>)}
        </div>
      </Card>
    </div>
  </>
}
