import { useEffect, useRef, useState } from 'react'
import { Activity, Database, Download, FileUp, PlayCircle } from 'lucide-react'
import { api, download, fmtDate, fmtDay, waitJob } from '../api'
import { go, useApp } from '../App'
import { Alert, Badge, Card, Col, DataTable, Empty, JobPanel, PageHead, useToast } from '../ui'
import { useDisclose } from '../disclosure'

export function Bulk() {
  const [job, setJob] = useState<any>(null)
  const [info, setInfo] = useState<any>(null)
  const ref = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const disclose = useDisclose()
  const run = async (f: File) => {
    const did = await disclose('bulk', null, {}); if (!did) return
    const fd = new FormData(); fd.append('file', f); fd.append('disclosure_id', did)
    try { const j = await api.post('/bulk', fd); setInfo(j); setJob(j); await waitJob(j.id, setJob) } catch (e: any) { toast(e.message, 'bad') }
  }
  const results: any[] = job?.result?.results || []
  const cols: Col<any>[] = [
    { key: 'row', label: 'Row', sort: r => r.row }, { key: 'name', label: 'Name', render: r => <b>{r.name}</b> }, { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status', render: r => <Badge tone={r.status === 'Complete' ? 'ok' : /Duplicate/.test(r.status) ? '' : 'bad'}>{r.status}</Badge> },
    { key: 'hits', label: 'Potential matches', render: r => r.hits?.length ? <Badge tone="warn">{r.hits.length}</Badge> : <span className="muted">0</span>, sort: r => r.hits?.length || 0 },
    { key: 'detail', label: 'Detail', render: r => <div className="tiny">{(r.hits || []).slice(0, 3).map((h: any) => <div key={h.source + h.uid}>{h.source} {h.uid}: {h.name} ({h.similarity.toFixed(2)})</div>)}
      {r.sources && Object.entries(r.sources).filter(([, v]: any) => !String(v).startsWith('Completed')).map(([k]) => <div key={k} className="muted">{k} not completed</div>)}</div> },
  ]
  return <>
    <PageHead title="Bulk sanctions screening" desc="Authorised batch name screening against the cached official lists (OFAC, UN, UK, EU). CSV or Excel, up to 2,000 rows."
      actions={job?.status === 'completed' && <><button className="btn" onClick={() => download(`/bulk/${job.id}/export?format=csv`)}><Download size={15} />CSV</button><button className="btn" onClick={() => download(`/bulk/${job.id}/export?format=xlsx`)}><Download size={15} />Excel</button></>} />
    <div className="grid g2" style={{ marginBottom: 14 }}>
      <div className="dropzone" onClick={() => ref.current?.click()} role="button" tabIndex={0}><FileUp size={26} /><div><b>Choose a CSV or XLSX file</b></div>
        <div className="small muted">Columns: name (required), type, dob, nationality, residence, aliases, registration, lei, reference</div>
        <input ref={ref} type="file" hidden accept=".csv,.xlsx" onChange={e => { const f = e.target.files?.[0]; if (f) run(f); e.target.value = '' }} /></div>
      <Card title="How bulk results should be read"><ul className="list-plain small">
        <li>Sanctions lists only — no PEP, adverse media or PDF analysis in bulk mode.</li>
        <li>Only identical screening rows share a result. Different aliases and customer references are checked separately.</li>
        <li>Rows with incomplete list coverage are flagged. A row with zero hits is <b>not</b> cleared.</li>
        <li>Open individual investigations for any row requiring review.</li></ul></Card>
    </div>
    {info?.invalid?.length > 0 && <Alert tone="warn" title={`${info.invalid.length} invalid row(s) skipped:`}>{info.invalid.map((r: any) => `row ${r.row}: ${r.error}`).join('; ')}</Alert>}
    {job && <div style={{ margin: '12px 0' }}><JobPanel job={job} onCancel={() => api.post(`/jobs/${job.id}/cancel`)} /></div>}
    {results.length > 0 && <Card pad={false}><DataTable rows={results.map(r => ({ id: r.row, ...r }))} cols={cols} /></Card>}
    {!job && <Card><Empty icon={<Database size={28} />} title="No batch run in this session">A fictional sample file is included in the samples folder.</Empty></Card>}
  </>
}

export function Monitoring() {
  const [m, setM] = useState<any>(null)
  const [job, setJob] = useState<any>(null)
  const { meta, reloadMeta, setActiveCase } = useApp()
  const toast = useToast()
  const load = () => api.get('/monitoring').then(setM)
  useEffect(() => { load() }, [])
  if (!m) return null
  const run = async (ids?: number[]) => { try { const j = await api.post('/monitoring/run', { case_ids: ids }); setJob(j); await waitJob(j.id, setJob); load() } catch (e: any) { toast(e.message, 'bad') } }
  return <>
    <PageHead title="Ongoing monitoring" desc="Scheduled rescreening of cases against official sanctions lists, with differences recorded per case."
      actions={<button className="btn primary" onClick={() => run()} disabled={!m.due.length}><PlayCircle size={16} />Rescreen {m.due.length} due case(s) now</button>} />
    <Alert tone="info" title="When monitoring runs:">(1) on demand with the button above, (2) at every application start if enabled, (3) daily in the background via Windows Task Scheduler — even when the app is closed — if scheduled below. Start-up status: {m.on_start ? 'due cases are rescreened automatically each time the application starts' : 'manual only'}.
      <button className="btn sm" style={{ marginLeft: 8 }} onClick={async () => { await api.put('/settings', { monitoring_on_start: !m.on_start }); reloadMeta(); load(); toast('Setting saved', 'ok') }}>{m.on_start ? 'Disable start-up rescreen' : 'Enable start-up rescreen'}</button></Alert>
    {job && <div style={{ margin: '12px 0' }}><JobPanel job={job} /></div>}
    {job?.result?.alerts?.length > 0 && <Card title="Changes detected" style={{ margin: '12px 0' }}>{job.result.alerts.map((a: any) => <div key={a.case_id} className="row small"><span className="mono">{a.ref}</span>
      <Badge tone="bad">{a.new.length} new</Badge><Badge>{a.removed.length} removed</Badge>{a.not_comparable.length > 0 && <Badge tone="warn">not comparable: {a.not_comparable.join(', ')}</Badge>}
      <button className="btn sm" onClick={() => { setActiveCase(a.case_id); go(`sanctions/${a.case_id}`) }}>Review</button></div>)}</Card>}
    <Schedule />
    <div className="grid g2" style={{ marginTop: 12 }}>
      <Card title={`Due for rescreening (${m.due.length})`} icon={<Activity size={16} />} pad={false}>
        {m.due.length === 0 ? <Empty title="Nothing due" /> : <table className="tbl"><tbody>{m.due.map((c: any) => <tr key={c.id}><td className="mono">{c.ref}</td><td>{c.name}</td><td><Badge tone="bad">{fmtDay(c.review_due)}</Badge></td>
          <td><button className="btn sm" onClick={() => run([c.id])}>Rescreen</button></td></tr>)}</tbody></table>}
      </Card>
      <Card title="Scheduled" pad={false}>
        {m.scheduled.length === 0 ? <Empty title="No scheduled reviews" /> : <table className="tbl"><tbody>{m.scheduled.map((c: any) => <tr key={c.id}><td className="mono">{c.ref}</td><td>{c.name}</td><td>{fmtDay(c.review_due)}</td></tr>)}</tbody></table>}
      </Card>
    </div>
    <Card title="Run log" style={{ marginTop: 14 }}>{m.log.length === 0 ? <span className="small muted">No monitoring runs yet.</span> : m.log.map((l: any, i: number) => <div key={i} className="small">{fmtDate(l.at)} — {l.cases} case(s), {l.alerts} with changes{l.incomplete != null ? ` · ${l.incomplete} incomplete` : ''}</div>)}</Card>
  </>
}

function Schedule() {
  const [st, setSt] = useState<any>(null)
  const [time, setTime] = useState('07:30')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  useEffect(() => { api.get('/monitoring/schedule').then(setSt) }, [])
  if (!st) return null
  const set = async (enabled: boolean) => { setBusy(true); try { setSt(await api.put('/monitoring/schedule', { enabled, time })); toast(enabled ? 'Daily monitoring scheduled' : 'Schedule removed', 'ok') } catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) } }
  return <Card title="Background schedule (Windows Task Scheduler)" style={{ marginTop: 12 }}>
    {!st.supported ? <Alert tone="warn">{st.message}</Alert> : <div className="row">
      <Badge tone={st.enabled ? 'ok' : 'outline'}>{st.enabled ? 'Scheduled' : 'Not scheduled'}</Badge>
      {st.enabled && <span className="small muted">Next run: {st.next_run || '—'} · Last run: {st.last_run || '—'} (result {st.last_result || '—'})</span>}
      <span className="spacer" />
      <input className="input" type="time" style={{ width: 130 }} value={time} onChange={e => setTime(e.target.value)} aria-label="Daily run time" />
      <button className="btn primary" disabled={busy} onClick={() => set(true)}>{st.enabled ? 'Update schedule' : 'Schedule daily rescreen'}</button>
      {st.enabled && <button className="btn" disabled={busy} onClick={() => set(false)}>Remove</button>}
    </div>}
    <p className="tiny muted" style={{ marginBottom: 0 }}>The scheduled task rescreens due cases against the official lists without opening a window, records differences and logs the run here. It runs while you are logged on to Windows and the PC is on.</p>
  </Card>
}
