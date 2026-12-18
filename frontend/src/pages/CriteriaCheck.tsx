import { useEffect, useRef, useState } from 'react'
import { Bot, CheckCircle2, Download, ExternalLink, FileText, FileUp, Globe, HelpCircle, ListChecks, PlayCircle, XCircle } from 'lucide-react'
import { api, download, fmtDate, waitJob } from '../api'
import { NeedCase, useApp } from '../App'
import { Alert, Badge, Card, Empty, Field, JobPanel, Modal, PageHead, Spinner, useToast } from '../ui'
import { useDisclose } from '../disclosure'
import { PageViewer } from './MatchCenter'

const TONE: Record<string, string> = { 'Matches': 'ok', 'Does not match': 'bad', 'Insufficient information': 'warn' }
const ICON: Record<string, any> = { 'Matches': CheckCircle2, 'Does not match': XCircle, 'Insufficient information': HelpCircle }
const EXAMPLE = `At least 3 years of experience in AML compliance
Holds a CySEC advanced certificate
Must not be a politically exposed person
Annual turnover above EUR 1 million`

const webLink = (url: string, quote: string) => `${url}#:~:text=${encodeURIComponent(quote.split(/\s+/).slice(0, 10).join(' '))}`

export default function CriteriaCheck({ id }: { id?: number }) {
  const [c, setC] = useState<any>(null)
  const [criteria, setCriteria] = useState('')
  const [docs, setDocs] = useState<number[]>([])
  const [urls, setUrls] = useState('')
  const [withFindings, setWithFindings] = useState(false)
  const [useAi, setUseAi] = useState(false)
  const [job, setJob] = useState<any>(null)
  const [runId, setRunId] = useState<number | null>(null)
  const [view, setView] = useState<any>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const { meta } = useApp()
  const toast = useToast()
  const disclose = useDisclose()
  const load = async () => {
    if (!id) return
    const x = await api.get(`/cases/${id}`); setC(x)
    setDocs(d => d.length ? d.filter(i => x.documents.some((y: any) => y.id === i)) : x.documents.map((y: any) => y.id))
    const last = x.runs.find((r: any) => r.kind === 'criteria')
    if (last) { setRunId(r => r ?? last.id); setCriteria(t => t || last.criteria_text) }
  }
  useEffect(() => { setC(null); setRunId(null); setCriteria(''); setDocs([]); load() }, [id])
  if (!id) return <NeedCase page="criteria" />
  if (!c) return <div className="row"><Spinner /> Loading…</div>
  const runs = c.runs.filter((r: any) => r.kind === 'criteria')
  const run = runs.find((r: any) => r.id === runId)
  const busy = job && ['queued', 'running'].includes(job.status)

  const upload = async (files: File[]) => {
    const fd = new FormData(); files.forEach(f => fd.append('files', f)); fd.append('ocr_enabled', 'true')
    try { const j = await api.post(`/cases/${id}/documents`, fd); setJob(j); await waitJob(j.id, setJob); setDocs([]); await load() } catch (e: any) { toast(e.message, 'bad') }
  }
  const start = async () => {
    try {
      const ulist = urls.split(/\s+/).filter(Boolean)
      let did: string | undefined
      if (ulist.length || useAi || withFindings) {   // nothing leaves the server otherwise — the documents are read locally
        const d = await disclose('criteria', id, { urls: ulist, include_findings: withFindings, use_ai: useAi, criteria }); if (!d) return
        did = d
      }
      const j = await api.post(`/cases/${id}/criteria`, { criteria, document_ids: docs, urls: ulist, include_findings: withFindings, use_ai: useAi, disclosure_id: did })
      setJob(j); const d = await waitJob(j.id, setJob)
      if (d.status === 'completed') { await load(); setRunId(d.result.run_id); toast('Criteria check complete', 'ok') } else if (d.error) toast(d.error, 'bad')
    } catch (e: any) { toast(e.message, 'bad') }
  }

  return <>
    <PageHead title={<span className="row"><ListChecks size={20} />Client criteria check</span>}
      desc={<>Write the client's requirements in plain language. Each one is checked against the PDF(s) and web pages and marked <b>Matches</b>, <b>Does not match</b> or <b>Insufficient information</b> — always with the quote and its page or link so you can verify it.</>} />
    <div className="grid" style={{ gridTemplateColumns: 'minmax(320px, 1fr) minmax(0, 2.2fr)', alignItems: 'start' }}>
      <div className="col" style={{ gap: 14 }}>
        <Card title="1 · Client criteria">
          <Field label="One requirement per line" hint="Numbers are compared exactly (e.g. “five years” ≥ “3 years”). Vague wording such as “experienced” is flagged as missing the figure.">
            <textarea className="input" style={{ minHeight: 150 }} value={criteria} onChange={e => setCriteria(e.target.value)} placeholder={EXAMPLE} /></Field>
          {!criteria && <button className="btn sm" onClick={() => setCriteria(EXAMPLE)}>Insert example</button>}
        </Card>
        <Card title="2 · Evidence">
          <div className="col">
            <h4>PDF documents in this case</h4>
            {c.documents.map((d: any) => <label key={d.id} className="check"><input type="checkbox" checked={docs.includes(d.id)} onChange={e => setDocs(e.target.checked ? [...docs, d.id] : docs.filter(x => x !== d.id))} />
              <span className="small">{d.filename} <span className="muted">· {d.page_count} pages</span></span></label>)}
            {!c.documents.length && <span className="small muted">No PDFs yet.</span>}
            <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => fileRef.current?.click()}><FileUp size={14} />Upload PDF</button>
            <input ref={fileRef} type="file" hidden multiple accept=".pdf,application/pdf" onChange={e => { upload(Array.from(e.target.files || [])); e.target.value = '' }} />
            <Field label="Web pages (optional, one URL per line)" hint="Fetched from your PC; only the page is downloaded — nothing about the client is sent."><textarea className="input" style={{ minHeight: 70 }} value={urls} onChange={e => setUrls(e.target.value)} placeholder="https://www.example.com/about-us" /></Field>
            <label className="check"><input type="checkbox" checked={withFindings} onChange={e => setWithFindings(e.target.checked)} /><span className="small">Also read the web sources already recorded in this case ({c.findings.filter((f: any) => f.url && !f.is_simulated).length})</span></label>
            <label className="check" title={meta.ai?.enabled ? '' : 'Enable OpenAI in Application Settings'}><input type="checkbox" checked={useAi} disabled={!meta.ai?.enabled} onChange={e => setUseAi(e.target.checked)} />
              <span className="small"><Bot size={13} /> Use OpenAI for wording-based criteria{!meta.ai?.enabled && <span className="muted"> (off — enable in Settings)</span>}. Its answers are kept only if the quote it cites is found in the source.</span></label>
          </div>
        </Card>
        <button className="btn primary" disabled={!criteria.trim() || (!docs.length && !urls.trim() && !withFindings) || busy} onClick={start}><PlayCircle size={16} />Check criteria</button>
      </div>
      <div className="col" style={{ gap: 12 }}>
        {job && <JobPanel job={job} onCancel={() => api.post(`/jobs/${job.id}/cancel`)} />}
        {!run ? <Card><Empty icon={<ListChecks size={30} />} title="No criteria check yet">Enter criteria, choose the evidence and press “Check criteria”.</Empty></Card> : <>
          <div className="row">
            {runs.length > 1 && <select className="input" style={{ maxWidth: 260 }} value={runId ?? ''} onChange={e => setRunId(Number(e.target.value))} aria-label="Previous checks">
              {runs.map((r: any) => <option key={r.id} value={r.id}>Check of {fmtDate(r.finished_at)}</option>)}</select>}
            <span className="small muted">{run.passages_searched} passages searched{run.used_ai ? ' · OpenAI assisted' : ' · rule-based'}</span><span className="spacer" />
            <button className="btn" onClick={() => download(`/cases/${id}/criteria/${run.id}/dashboard.html`)}><Download size={15} />Export HTML dashboard</button>
          </div>
          <div className="grid g3">{['Matches', 'Does not match', 'Insufficient information'].map(v => { const I = ICON[v]; return <div key={v} className="metric" style={{ cursor: 'default' }}>
            <span className="label"><I size={15} />{v}</span><span className="value">{run.summary[v]}</span></div> })}</div>
          <Card pad={false}>
            <table className="tbl"><thead><tr><th style={{ width: '24%' }}>Criterion</th><th style={{ width: '15%' }}>Result</th><th>Explanation</th><th style={{ width: '32%' }}>Evidence — click to verify</th></tr></thead><tbody>
              {run.results.map((r: any) => { const I = ICON[r.verdict]; return <tr key={r.criterion.id}>
                <td><b className="small">{r.criterion.text}</b></td>
                <td><Badge tone={TONE[r.verdict]}><I size={12} />{r.verdict}</Badge><div className="tiny muted" style={{ marginTop: 3 }}>{r.method === 'ai' ? 'AI + verified quote' : 'Rule-based'}</div></td>
                <td className="small">{r.explanation}{r.disagreement && <div className="tiny" style={{ color: 'var(--warn)', marginTop: 4 }}>{r.disagreement}</div>}</td>
                <td>{r.citations.length === 0 ? <span className="tiny muted">No source passage</span> : r.citations.map((x: any, i: number) => <div key={i} className="small" style={{ borderLeft: '3px solid #f0c36a', paddingLeft: 8, marginBottom: 6 }}>
                  “{x.quote}”
                  <div>{x.kind === 'pdf'
                    ? <button className="pg" onClick={() => setView({ doc: c.documents.find((d: any) => d.id === x.document_id), page: x.page, text: x.quote })}><FileText size={11} /><b>p.{x.page}</b><span className="ellipsis" style={{ maxWidth: 220 }}>{x.document}</span></button>
                    : <a className="pg" href={webLink(x.url, x.quote)} target="_blank" rel="noopener noreferrer"><Globe size={11} /><span className="ellipsis" style={{ maxWidth: 240 }}>{x.title || x.url}</span><ExternalLink size={10} /></a>}
                    {x.note && <span className="tiny muted"> {x.note}</span>}{!x.verified && <Badge tone="bad">unverified</Badge>}</div></div>)}</td>
              </tr> })}
            </tbody></table>
          </Card>
          <details className="section"><summary>Sources searched ({run.sources.length})</summary><div className="inner">{run.sources.map((s: any, i: number) => <div key={i} className="small">{s.kind === 'web' ? <Globe size={12} /> : <FileText size={12} />} {s.label} — <span className="muted">{s.status}</span></div>)}</div></details>
          <Alert tone="info">“Matches” and “Does not match” are shown only when the quoted text was found in the cited source. Everything else is “Insufficient information” — missing evidence is never treated as a pass or a fail.</Alert>
        </>}
      </div>
    </div>
    {view && view.doc && <Modal title={`${view.doc.filename} — page ${view.page}`} wide onClose={() => setView(null)}>
      <PageViewer caseId={id} doc={view.doc} page={view.page} text={view.text} setPage={p => setView({ ...view, page: p, text: undefined })} candPages={[]} />
    </Modal>}
  </>
}
