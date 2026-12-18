// My work: everything waiting for the signed-in person in one list, each item with its status and the next action.
import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, CalendarClock, PlusCircle, RefreshCw, Timer, UserPlus, Users } from 'lucide-react'
import { api } from '../api'
import { go, useApp } from '../App'
import { Badge, Card, Empty, PageHead, RISK_TONE, STATUS, Spinner, Status, StatusBadge, useToast } from '../ui'

const GROUPS: [Status, string][] = [['risk', 'Overdue or at risk'], ['attention', 'Waiting for you'], ['in_progress', 'In progress'], ['not_started', 'Not started']]

export default function MyWork() {
  const { reloadCases,cases } = useApp()
  const toast = useToast()
  const [w, setW] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const [scope, setScope] = useState<'mine'|'all'|'unassigned'>('all')
  const [err,error]=useState("")
  const load = useCallback(async () => { try { setW(await api.get('/work'));error('') } catch (e: any) { error(e.message) } }, [toast])
  useEffect(() => { load() }, [load])
  if(err) return <div role="alert">{err} <button className="btn" onClick={load}>Try again</button></div>
  if (!w) return <div className="row"><Spinner />Loading your work…</div>

  const items = w.items.filter((i: any) => scope==='all'||(scope === 'unassigned' ? i.unassigned : !i.unassigned))
  const take = async (i: any) => {
    setBusy(true)
    try { await api.patch(`/cases/${i.case_id}/work`, { assignee: w.me, expected_assignee: null }); toast(`${i.case_ref} is now yours`, 'ok'); await load(); reloadCases() }
    catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) }
  }
  const openDemo = async (quick:boolean) => {
    const demo=cases.find(x=>x.is_demo&&x.profile.customer_ref===(quick?'DEMO-PRACTICE-02':'DEMO-CUST-0001'))
    if(demo){go('case/'+demo.id); return}
    if(!confirm('Create a clearly labelled fictional training case in this workspace?'))return
    setBusy(true)
    try {const r=await api.post(quick?'/demo/practice':'/demo/load');await reloadCases();go('case/'+r.case_id)}
    catch(e:any){toast(e.message,'bad')} finally {setBusy(false)}
  }
  return <div className="desk">
    <PageHead title="My work" desc="Screen customers, compare evidence and record your decisions." actions={<button className="btn primary" onClick={()=>go('new')}><PlusCircle size={17}/>New case</button>}/>
    <div className="home-layout">
      <div className="col">
        <div className="row"><h2>Work queue</h2><span className="spacer"/><button className="btn sm" onClick={load}><RefreshCw size={14}/>Refresh</button></div>
        <div className="queue-tabs">{(['all','mine','unassigned'] as const).map(x=><button key={x} aria-pressed={x===scope} onClick={()=>setScope(x)}>{x==='all'?'All':x==='mine'?'Mine':'Unassigned'} <b>{w.items.filter((i:any)=>x==='all'||!!i.unassigned===(x==='unassigned')).length}</b></button>)}</div>
        {items.length===0&&<Card><Empty title="No tasks in this view"><p>Open a case to continue or try a fictional screening.</p><button className="btn" onClick={()=>go('cases')}>Browse cases</button></Empty></Card>}
        {GROUPS.map(([k, label]) => {
          const g = items.filter((i: any) => i.status === k)
          if (!g.length) return null
          return <Card key={k} title={<span className="row nowrap"><StatusBadge status={k}>{label}</StatusBadge></span>} pad={false}>
            {g.map((i: any, n: number) => <div key={n} className="work-item">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="row nowrap" style={{ gap: 6 }}>
                  {i.case_ref && <span className="mono small">{i.case_ref}</span>}
                  <b className="ellipsis">{i.name || ''}</b>
                  {i.is_demo && <Badge tone="purple">DEMO</Badge>}
                  {i.risk_level && <Badge tone={RISK_TONE[i.risk_level]}>{i.risk_level} risk</Badge>}
                </div>
                <div className="small">{i.title}</div>
                {i.detail && <div className="tiny muted">{i.detail}</div>}
                <div className="tiny muted row" style={{ gap: 10 }}>
                  {i.age_days != null && <span>{i.age_days===0?'Opened today':'Open '+i.age_days+' days'}</span>}
                  {i.target_date && <span className="row nowrap" style={{ gap: 3 }}><CalendarClock size={12} />Target {i.target_date}{i.overdue && <b style={{ color: 'var(--bad)' }}> — missed</b>}</span>}
                </div>
              </div>
              <div className="row nowrap" style={{ gap: 6 }}>
                {i.unassigned && <button className="btn sm" disabled={busy} onClick={() => take(i)}><UserPlus size={14} />Assign to me</button>}
                <button className="btn sm primary" onClick={() => go(i.link)}>{i.action}<ArrowRight size={14} /></button>
              </div>
            </div>)}
          </Card>
        })}
        {cases.length>0&&<section style={{marginTop:14}}><h2>Recent cases</h2><div className="recent">{cases.slice(0,3).map(x=><button className="card card-pad" key={x.id} onClick={()=>go("case/"+x.id)}><b>{x.profile.full_name}</b><span>{x.ref} · {x.status} {x.is_demo&&"· Fictional"}</span></button>)}</div></section>}
      </div>
      <div className="col" style={{ gap: 14 }}>
      <section className="card card-pad walkthrough">
        <div className="eyebrow">Getting started</div><h2>Screen a customer</h2>
        <ol><li><b>Open a case</b><span>Choose a customer or enter their details.</span></li>
        <li><b>Add a report</b><span>Upload the PDF and check the extracted records.</span></li>
        <li><b>Compare identities</b><span>Check possible matches and resolve follow-up items.</span></li>
        <li><b>Record and report</b><span>Explain your decision, check approvals and export.</span></li></ol>
        <button className="btn" disabled={busy} onClick={()=>openDemo(true)}>Practise one fictional case <ArrowRight size={15}/></button>
        <button className="btn ghost sm" disabled={busy} onClick={()=>openDemo(false)}>Explore four similar names</button>
      </section>
      <details className="section"><summary>Team workload and timing</summary><TimeCard />
      <Card title={<span className="row nowrap"><Users size={15} />Team</span>}>
        {w.team.length === 0 ? <div className="small muted">No open cases.</div> :
          <table className="tbl"><thead><tr><th>Owner</th><th>Cases</th><th>Hits</th><th>Missed target</th></tr></thead><tbody>
            {w.team.map((t: any) => <tr key={t.name}><td className="small">{t.name === w.me ? <b>{t.name} (you)</b> : t.name}</td><td>{t.cases}</td><td>{t.hits}</td>
              <td>{t.overdue ? <StatusBadge status="risk">{t.overdue}</StatusBadge> : '0'}</td></tr>)}
          </tbody></table>}
        <div className="tiny muted" style={{ marginTop: 8 }}>{Object.entries(STATUS).map(([k, v]) => <div key={k} className="row nowrap" style={{ gap: 6, marginTop: 4 }}><StatusBadge status={k as Status} /><span>{v.help}</span></div>)}</div>
      </Card></details>
      </div>
    </div>

  </div>
}

// Time from opening a case to its last hit decision — the measure of whether the application saves time.
function TimeCard() {
  const [m, setM] = useState<any>(null)
  useEffect(() => { api.get('/metrics/time').then(setM).catch(() => {}) }, [])
  if (!m) return null
  const max = Math.max(1, ...m.weeks.map((w: any) => w.median || 0), m.baseline_minutes || 0)
  const last = m.last_30_days
  return <Card title={<span className="row nowrap"><Timer size={15} />Time to decision</span>}>
    <div className="row" style={{ alignItems: 'baseline', gap: 6 }}>
      <span style={{ fontSize: 26, fontWeight: 700 }}>{last.median != null ? `${last.median} min` : '—'}</span>
      <span className="small muted">median, last 30 days ({last.cases} case{last.cases === 1 ? '' : 's'})</span>
    </div>
    {m.baseline_minutes ? <div className="small">Before the application: <b>{m.baseline_minutes} min</b> (your own measurement)</div>
      : <div className="tiny muted">Enter your current average in Settings to compare.</div>}
    <div className="week-bars" aria-label="Median minutes per week">
      {m.weeks.map((w: any) => <div key={w.week} className="week-bar" title={`Week of ${w.week}: ${w.cases} case(s)${w.median != null ? `, median ${w.median} min` : ''}`}>
        <div className="fill" style={{ height: `${Math.round(((w.median || 0) / max) * 100)}%` }} /><span>{w.week.slice(5)}</span></div>)}
    </div>
    <div className="tiny muted">{m.note}</div>
  </Card>
}
