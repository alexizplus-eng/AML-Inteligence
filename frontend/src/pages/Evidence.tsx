import { useEffect, useState } from 'react'
import { ExternalLink, FilePlus2, FileText } from 'lucide-react'
import { api, fileUrl, fmtDate, VERIF_TONE } from '../api'
import { NeedCase, useApp } from '../App'
import { Alert, Badge, Card, Col, DataTable, Field, Modal, PageHead, Spinner, useToast } from '../ui'
import { FindingCard } from './MatchCenter'

export default function Evidence({ id }: { id?: number }) {
  const [c, setC] = useState<any>(null)
  const [sel, setSel] = useState<any>(null)
  const [add, setAdd] = useState(false)
  const [vf, setVf] = useState('')
  const { meta } = useApp()
  const load = () => id && api.get(`/cases/${id}`).then(x => { setC(x); if (sel) setSel(x.findings.find((f: any) => f.id === sel.id) || null) })
  useEffect(() => { load() }, [id])
  if (!id) return <NeedCase page="evidence" />
  if (!c) return <div className="row"><Spinner /> Loading…</div>
  const cname = (kid: number) => kid ? `#${c.candidates.find((k: any) => k.id === kid)?.seq ?? '?'} ${c.candidates.find((k: any) => k.id === kid)?.name ?? '(superseded)'}` : 'Case-level'
  const rows = c.findings.filter((f: any) => !vf || f.verification === vf)
  const cols: Col<any>[] = [
    { key: 'title', label: 'Source title', render: f => <div><div className="row">{f.is_simulated && <Badge tone="purple">SIMULATED</Badge>}<b>{f.title}</b></div><div className="tiny muted">{f.publisher || f.source}</div></div> },
    { key: 'candidate', label: 'Candidate', render: f => <span className="small">{cname(f.candidate_id)}</span>, sort: f => cname(f.candidate_id) },
    { key: 'published_at', label: 'Published', render: f => <span className="small">{f.published_at || '—'}</span> },
    { key: 'retrieved_at', label: 'Retrieved', render: f => <span className="small">{fmtDate(f.retrieved_at)}</span> },
    { key: 'source_type', label: 'Type', render: f => <span className="small">{f.source_type}</span> },
    { key: 'verification', label: 'Verification', render: f => <Badge tone={VERIF_TONE[f.verification]}>{f.verification}</Badge> },
    { key: 'url', label: '', render: f => f.url ? <a href={f.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="btn sm"><ExternalLink size={13} /></a> : null },
  ]
  const counts = meta.verification.map((v: string) => [v, c.findings.filter((f: any) => f.verification === v).length])
  return <>
    <PageHead title="Evidence & sources" desc="Every external finding with provenance: title, publisher, URL, dates, query, extract, candidate association and verification status."
      actions={<button className="btn primary" onClick={() => setAdd(true)}><FilePlus2 size={16} />Record evidence manually</button>} />
    <Alert tone="info">A search result alone is not verified evidence. Mark a finding as <b>Verified original source</b> only after opening and reading the original publication.</Alert>
    <div className="chip-select" style={{ margin: '12px 0' }}><button className={`chip ${!vf ? 'on' : ''}`} onClick={() => setVf('')}>All ({c.findings.length})</button>
      {counts.map(([v, n]: any) => <button key={v} className={`chip ${vf === v ? 'on' : ''}`} onClick={() => setVf(v)}>{v} ({n})</button>)}</div>
    <div className="grid" style={{ gridTemplateColumns: sel ? 'minmax(0, 3fr) minmax(360px, 2fr)' : '1fr', alignItems: 'start' }}>
      <Card pad={false}><DataTable rows={rows} cols={cols} onRow={setSel} selected={sel?.id} empty="No external evidence recorded." /></Card>
      {sel && <div className="col"><FindingCard key={sel.id + sel.updated_at} f={sel} caseId={id} verification={meta.verification} onChanged={load} showCandidate={cname(sel.candidate_id)} />
        <Card title="Provenance & history">
          <div className="small"><b>Search query:</b> <span className="mono">{sel.query || '—'}</span></div>
          {(sel.provenance || []).map((p: any, i: number) => <div key={i} className="tiny muted">{p.source} · {fmtDate(p.retrieved_at)} · {p.query}</div>)}
          {(sel.history || []).length > 0 && <><div className="divider" />{sel.history.map((h: any, i: number) => <div key={i} className="tiny muted">{fmtDate(h.ts)} {h.by}: was “{h.verification}”{h.comment ? ` — ${h.comment}` : ''}</div>)}</>}
          <div className="divider" />
          <Field label="Associated candidate"><select className="input" value={sel.candidate_id || ''} onChange={async e => { await api.patch(`/cases/${id}/findings/${sel.id}`, { candidate_id: e.target.value ? Number(e.target.value) : null }); load() }}>
            <option value="">Case-level (no candidate)</option>{c.candidates.map((k: any) => <option key={k.id} value={k.id}>#{k.seq} {k.name}</option>)}</select></Field>
        </Card></div>}
    </div>
    <Card title="Screening report documents" icon={<FileText size={16} />} style={{ marginTop: 14 }} pad={false}>
      <table className="tbl"><thead><tr><th>File</th><th>Pages</th><th>Imported</th><th>SHA-256</th><th></th></tr></thead><tbody>
        {c.documents.map((d: any) => <tr key={d.id}><td>{d.filename}</td><td>{d.page_count}</td><td>{fmtDate(d.uploaded_at)}</td><td className="mono tiny">{d.sha256}</td>
          <td><a className="btn sm" href={fileUrl(`/cases/${id}/documents/${d.id}/file`)} target="_blank" rel="noreferrer">Open</a></td></tr>)}
        {!c.documents.length && <tr><td colSpan={5} className="muted small">No documents.</td></tr>}</tbody></table>
    </Card>
    {add && <AddEvidence c={c} verification={meta.verification} onClose={() => setAdd(false)} onDone={() => { setAdd(false); load() }} />}
  </>
}

function AddEvidence({ c, verification, onClose, onDone }: { c: any; verification: string[]; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState<any>({ verification: 'Unverified claim', source_type: 'News article' })
  const [err, setErr] = useState('')
  const toast = useToast()
  const set = (k: string, v: any) => setF({ ...f, [k]: v })
  return <Modal title="Record evidence manually" wide onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button>
    <button className="btn primary" disabled={!f.title} onClick={async () => { try { await api.post(`/cases/${c.id}/findings`, { ...f, candidate_id: f.candidate_id ? Number(f.candidate_id) : null }); toast('Evidence recorded', 'ok'); onDone() } catch (e: any) { setErr(e.message) } }}>Save</button></>}>
    <div className="grid g2">
      <Field label="Original source title" required style={{ gridColumn: '1 / -1' }}><input className="input" value={f.title || ''} onChange={e => set('title', e.target.value)} /></Field>
      <Field label="Original URL" hint="http(s) only"><input className="input" value={f.url || ''} onChange={e => set('url', e.target.value)} /></Field>
      <Field label="Publisher"><input className="input" value={f.publisher || ''} onChange={e => set('publisher', e.target.value)} /></Field>
      <Field label="Publication date"><input className="input" type="date" value={f.published_at || ''} onChange={e => set('published_at', e.target.value)} /></Field>
      <Field label="Source type"><select className="input" value={f.source_type} onChange={e => set('source_type', e.target.value)}>{['News article', 'Official / regulatory', 'Court record', 'Company registry', 'Search result', 'Other'].map(x => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Search query used"><input className="input" value={f.query || ''} onChange={e => set('query', e.target.value)} /></Field>
      <Field label="Candidate"><select className="input" value={f.candidate_id || ''} onChange={e => set('candidate_id', e.target.value)}><option value="">Case-level</option>{c.candidates.map((k: any) => <option key={k.id} value={k.id}>#{k.seq} {k.name}</option>)}</select></Field>
      <Field label="Relevant supporting extract" style={{ gridColumn: '1 / -1' }} hint="Short extract in your own words or a brief quotation"><textarea className="input" value={f.extract || ''} onChange={e => set('extract', e.target.value)} /></Field>
      <Field label="Verification status"><select className="input" value={f.verification} onChange={e => set('verification', e.target.value)}>{verification.filter(v => v !== 'AI-generated interpretation').map(v => <option key={v}>{v}</option>)}</select></Field>
      <Field label="Legal stage"><select className="input" value={f.legal_stage || ''} onChange={e => set('legal_stage', e.target.value)}><option value="">Not applicable</option>{['Allegation', 'Investigation', 'Charged / indicted', 'Conviction', 'Acquittal / dismissed', 'Other outcome'].map(x => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Analyst comment" style={{ gridColumn: '1 / -1' }}><input className="input" value={f.analyst_comment || ''} onChange={e => set('analyst_comment', e.target.value)} /></Field>
    </div>
    {err && <div style={{ marginTop: 10 }}><Alert tone="bad">{err}</Alert></div>}
  </Modal>
}
