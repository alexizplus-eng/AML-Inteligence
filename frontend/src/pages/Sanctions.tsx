import { useEffect, useState } from 'react'
import { ExternalLink, PlayCircle, RefreshCw, ShieldAlert, UserPlus } from 'lucide-react'
import { api, fmtDate, PRELIM_TONE, STATUS_TONE, waitJob } from '../api'
import { go, NeedCase, useApp } from '../App'
import { Alert, Badge, Card, Empty, JobPanel, Modal, PageHead, Spinner, sourceTone, useToast } from '../ui'
import { useDisclose } from '../disclosure'

export default function Sanctions({ id }: { id?: number }) {
  const [c, setC] = useState<any>(null)
  const [lists, setLists] = useState<any>(null)
  const [job, setJob] = useState<any>(null)
  const [srcs, setSrcs] = useState<string[]>(['OFAC', 'OFAC_CONS', 'UN', 'UK', 'EU'])
  const [refresh, setRefresh] = useState(false)
  const [hit, setHit] = useState<any>(null)
  const { meta } = useApp()
  const toast = useToast()
  const disclose = useDisclose()
  const load = () => { if (id) { api.get(`/cases/${id}`).then(setC); api.get('/lists').then(setLists) } }
  useEffect(() => { load() }, [id])
  if (!id) return <NeedCase page="sanctions" />
  if (!c || !lists) return <div className="row"><Spinner /> Loading…</div>
  const runs = c.runs.filter((r: any) => r.kind === 'sanctions')
  const run = runs[0]
  const start = async () => {
    try {
      const did = await disclose('sanctions', id, { sources: srcs.length ? srcs : null }); if (!did) return
      const j = await api.post(`/cases/${id}/sanctions`, { sources: srcs, refresh, disclosure_id: did }); setJob(j); const d = await waitJob(j.id, setJob); load(); if (d.status === 'completed') toast(d.result.complete ? `Screening complete — ${d.result.hits} potential match(es)` : `Screening INCOMPLETE — ${d.result.hits} potential match(es); see source status`, d.result.complete ? 'ok' : 'bad') }
    catch (e: any) { toast(e.message, 'bad') }
  }
  return <>
    <PageHead title="Sanctions screening" desc={<>Independent name screening of <b>{c.profile.full_name}</b> (and aliases) against official lists, matched locally. Complements — does not replace — your commercial screening provider.</>}
      actions={<button className="btn primary" onClick={start} disabled={!srcs.length || (job && ['queued', 'running'].includes(job.status))}><PlayCircle size={16} />Run screening</button>} />
    <div className="grid g2" style={{ marginBottom: 14 }}>
      <Card title="Official sources" icon={<ShieldAlert size={16} />}>
        <div className="col">{Object.values(lists).map((l: any) => <label key={l.key} className="check">
          <input type="checkbox" checked={srcs.includes(l.key)} onChange={e => setSrcs(e.target.checked ? [...srcs, l.key] : srcs.filter(x => x !== l.key))} />
          <span><b>{l.label}</b> <span className={`dot ${!l.cached ? 'bad' : l.stale ? 'warn' : 'ok'}`} /> <span className="small muted">{l.cached ? `${l.meta.count.toLocaleString()} records · published ${l.meta.published} · retrieved ${fmtDate(l.meta.retrieved_at)} (${l.meta.mode})` : 'Not downloaded yet — will download on first run'}</span>
            <div className="tiny muted">{l.coverage}</div></span></label>)}
          <label className="check"><input type="checkbox" checked={refresh} onChange={e => setRefresh(e.target.checked)} /><span className="small">Force re-download (otherwise lists older than 24 h are refreshed automatically)</span></label>
          {meta.settings.offline_mode && <Alert tone="warn">Offline mode is on: only cached lists are used.</Alert>}
          {c.is_demo && <Alert tone="info">Demonstration case: a small <b>SIMULATED fictional list</b> is screened in addition to the official lists, so the workflow can be shown offline.</Alert>}
        </div>
      </Card>
      <Card title="Coverage & limitations">
        <ul className="list-plain small">
          <li>Name and alias matching only (threshold {meta.settings.threshold}); identifiers are then compared by the identity engine.</li>
          <li>Unavailable sources are reported prominently. <b>Zero results never mean the customer is cleared.</b></li>
          <li>PEP, RCA and adverse-media coverage are separate (see the respective pages) and are not comprehensive.</li>
          <li>Lists are downloaded only from validated official HTTPS addresses with certificate checks; downloads are hashed (SHA-256).</li>
          <li>If downloads are blocked by your network, import the official XML in API Management.</li>
        </ul>
      </Card>
    </div>
    {job && <div style={{ marginBottom: 14 }}><JobPanel job={job} onCancel={() => api.post(`/jobs/${job.id}/cancel`)} /></div>}
    {!run ? <Card><Empty icon={<ShieldAlert size={30} />} title="Not screened yet" /></Card> : <>
      <Alert tone={run.complete ? 'info' : 'bad'} title={run.complete ? 'Screening complete.' : 'INCOMPLETE COVERAGE.'}>{run.summary} <span className="muted">Run {fmtDate(run.finished_at)}.</span></Alert>
      <div className="grid g4" style={{ margin: '12px 0' }}>{Object.entries(run.sources).map(([k, v]: any) => <div key={k} className="card card-pad">
        <div className="row"><b>{k}</b><Badge tone={sourceTone(v.status)}>{v.status}</Badge></div>
        <div className="small muted">{v.hits ?? 0} hit(s) · {v.elapsed ?? 0}s</div><div className="tiny muted">{v.message}</div></div>)}</div>
      {run.monitoring_diff && <Alert tone={run.monitoring_diff.new.length ? 'bad' : 'info'} title="Monitoring comparison:">{run.monitoring_diff.new.length} new and {run.monitoring_diff.removed.length} removed record(s). Last successful run by source: {Object.entries(run.monitoring_diff.baseline_runs || {}).map(([source, runId]) => source + ' #' + runId).join(', ') || 'No previous baseline'}.</Alert>}
      <Card title={`Potential name matches (${run.results.length})`} pad={false} style={{ marginTop: 12 }}>
        {run.results.length === 0 ? <Empty title="No names above the threshold in the completed sources">This is not a clearance — see coverage above.</Empty> :
          <table className="tbl"><thead><tr><th>Source</th><th>Record</th><th>Listed name</th><th>Matched on</th><th>Name similarity</th><th>Preliminary assessment</th><th></th></tr></thead><tbody>
            {run.results.map((h: any) => <tr key={h.source + h.uid} className="clickable" onClick={() => setHit(h)}>
              <td>{h.simulated ? <Badge tone="purple">SIMULATED</Badge> : <Badge>{h.source}</Badge>}</td><td className="mono">{h.uid}</td><td><b>{h.name}</b><div className="tiny muted">{h.kind} · {(h.programs || []).join(', ')}</div></td>
              <td className="small">{h.matched_name}</td><td>{h.name_similarity.toFixed(2)}<div className="tiny muted">string similarity — not a probability</div></td>
              <td><Badge tone={PRELIM_TONE[h.assessment.preliminary.key]}>{h.assessment.preliminary.label}</Badge></td><td><button className="btn sm">Details</button></td></tr>)}
          </tbody></table>}
      </Card>
      {runs.length > 1 && <p className="small muted">Earlier runs: {runs.slice(1, 8).map((r: any) => `${fmtDate(r.finished_at)} (${r.results.length} hits, ${r.complete ? 'complete' : 'incomplete'})`).join(' · ')}</p>}
    </>}
    {hit && <Modal title={`${hit.source_label} — ${hit.uid}`} wide onClose={() => setHit(null)} footer={<>
      <a className="btn" href={hit.search_url} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} />Official source page</a>
      <button className="btn primary" onClick={async () => { try { const k = await api.post(`/cases/${id}/sanctions/${run.id}/promote`, { source: hit.source, uid: hit.uid }); toast('Added as a candidate for analyst review', 'ok'); go(`match/${id}?c=${k.id}`) } catch (e: any) { toast(e.message, 'bad') } }}>
        <UserPlus size={15} />Review in Match review</button></>}>
      <p><b>{hit.name}</b> · {hit.kind} · matched “{hit.matched_name}” · {hit.name_note}</p>
      <table className="tbl"><thead><tr><th>Attribute</th><th>Customer</th><th>List record</th><th>Status</th></tr></thead><tbody>
        {hit.assessment.attributes.map((r: any) => <tr key={r.key}><td>{r.label}</td><td className="small">{r.customer_value || '—'}</td><td className="small">{r.candidate_values.join('; ') || '—'}</td>
          <td><Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge><div className="tiny muted">{r.explanation}</div></td></tr>)}</tbody></table>
      {hit.attributes.notes && <p className="small muted">{hit.attributes.notes[0].value}</p>}
    </Modal>}
  </>
}
export { RefreshCw }
