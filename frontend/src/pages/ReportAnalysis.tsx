import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Eye, FileUp, FileWarning, PlusCircle, ShieldX, UserSearch } from 'lucide-react'
import { api, fileUrl, fmtDate, waitJob } from '../api'
import { go, NeedCase } from '../App'
import { Alert, Badge, Card, Empty, Field, JobPanel, Modal, PageHead, Spinner, useToast } from '../ui'
import { takePending } from './NewInvestigation'

export default function ReportAnalysis({ id }: { id?: number }) {
  const [c, setC] = useState<any>(null)
  const [job, setJob] = useState<any>(null)
  const [ocr, setOcr] = useState(true)
  const [lang, setLang] = useState('eng')
  const [over, setOver] = useState(false)
  const [viewDoc, setViewDoc] = useState<any>(null)
  const [manual, setManual] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  const active = useRef(id)
  useEffect(()=>{active.current=id;return ()=>{active.current=undefined}},[id])
  const toast = useToast()
  const [issue,report]=useState('')
  const [uploading,start]=useState(false)
  const load=()=>id&&api.get('/cases/'+id).then(setC).catch(e=>report(e.message))
  const upload = async (files: File[], useOcr = ocr) => {
    if (!files.length || !id || uploading) return
    if(files.some(f=>!f.size||!f.name.toLowerCase().endsWith('.pdf'))){report('Choose non-empty PDF files. No files were added.');return}
    report(''); start(true)
    const fd = new FormData()
    files.forEach(f => fd.append('files', f)); fd.append('ocr_enabled', String(useOcr)); fd.append('ocr_lang', lang)
    try {
      const j = await api.post(`/cases/${id}/documents`, fd); setJob(j)
      const done = await waitJob(j.id, setJob)
      if(active.current!==id)return
      await load()
      if(active.current!==id)return
      const results=Array.isArray(done.result)?done.result:[]
      if(done.status!=='completed'||results.length!==files.length||results.some((r:any)=>r.error)){
        report('Some reports could not be processed. Check the files listed below and retry only missing reports.');return
      }
      const n=results.reduce((a:number,r:any)=>a+Number(r.candidates||0),0)
      if(!n)report('No records were detected. Check the original PDF and add any missed candidates manually.')
      else {
        toast(n+' records compared. Review the evidence.','ok')
        go('match/'+id+'?screen=import')
      }
    } catch(e:any){ report(e.message);await load() } finally {start(false)}
  }
  useEffect(() => { load(); const p = id ? takePending(id) : null; if (p) upload(p.files, p.ocr) }, [id])
  if (!id) return <NeedCase page="analysis" />
  if (!c && issue) return <Alert tone="bad">{issue} <button className="btn" onClick={()=>load()}>Try again</button></Alert>
  if (!c) return <div className="row"><Spinner /> Loading…</div>
  return <>
    {issue&&<Alert tone="warn">{issue}</Alert>}
    {uploading&&<div role="status"><Spinner/> Reading reports and comparing identities. Keep this page open.</div>}
    <PageHead title="Screening reports"  desc={<>Import provider reports for <b>{c.profile.full_name}</b> ({c.ref}). Candidates are identified automatically with page-level evidence; check every extraction against the original page.</>}
      actions={<><button className="btn" onClick={() => setManual(true)}><PlusCircle size={16} />Add candidate manually</button>
        <button className="btn primary" onClick={() => go(`match/${id}`)} disabled={uploading||!c.candidates.length}><UserSearch size={16} />Review matches</button></>} />
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(280px, 1fr)', alignItems: 'start', marginBottom: 14 }}>
      <div className={`dropzone ${over ? 'over' : ''}`} onClick={() => ref.current?.click()} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); upload(Array.from(e.dataTransfer.files)) }} role="button" tabIndex={0} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();ref.current?.click()}}}>
        <FileUp size={28} /><div><b>Drop screening report PDFs here or click to browse</b></div>
        <div className="small muted">Text PDFs are read directly; scanned pages use local OCR when available. Files are encrypted at rest.</div>
        <input ref={ref} type="file" multiple hidden accept=".pdf,application/pdf" onChange={e => { upload(Array.from(e.target.files || [])); e.target.value = '' }} />
      </div>
      <Card title="Import options">
        <label className="check"><input type="checkbox" checked={ocr} onChange={e => setOcr(e.target.checked)} /><span>Local OCR for scanned pages</span></label>
        <Field label="OCR language" hint="Requires the Tesseract language pack"><select className="input" value={lang} onChange={e => setLang(e.target.value)}>
          {[['eng', 'English'], ['eng+ell', 'English + Greek'], ['ell', 'Greek'], ['eng+rus', 'English + Russian'], ['eng+ara', 'English + Arabic']].map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      </Card>
    </div>
    {job && <div style={{ marginBottom: 14 }}><JobPanel job={job} onCancel={() => api.post(`/jobs/${job.id}/cancel`)} /></div>}
    {c.documents.length === 0 ? <Card><Empty icon={<FileUp size={30} />} title="No reports imported yet" /></Card> :
      <div className="col" style={{ gap: 14 }}>{c.documents.map((d: any) => {
        const declared = d.declared_counts?.length ? Math.max(...d.declared_counts) : null
        const cands = c.candidates.filter((k: any) => k.document_id === d.id)
        const reconciled = declared !== null && declared === d.extracted_count
        return <Card key={d.id} title={<span className="row">{d.filename}<Badge tone={d.warnings.length ? 'warn' : 'ok'}>{d.status}</Badge>{d.provider_hint && <Badge tone="info">Detected: {d.provider_hint}</Badge>}</span>}
          actions={<><button className="btn sm" onClick={() => setViewDoc(d)}><Eye size={14} />Extracted text</button><a className="btn sm" href={fileUrl(`/cases/${id}/documents/${d.id}/file`)} target="_blank" rel="noreferrer">Original PDF</a></>}>
          <div className="grid g4" style={{ marginBottom: 12 }}>
            <div><h4>Pages</h4><b>{d.page_count}</b>{d.ocr_pages?.length > 0 && <div className="small muted">OCR on page(s) {d.ocr_pages.join(', ')}</div>}</div>
            <div><h4>Candidate count</h4><b>{d.extracted_count}</b> extracted{declared !== null ? <> · report states <b>{declared}</b></> : <div className="small muted">Report does not state a count</div>}
              <div>{declared !== null && <Badge tone={reconciled ? 'ok' : 'bad'}>{reconciled ? 'Reconciled' : 'Count mismatch — review'}</Badge>}</div></div>
            <div><h4>Imported</h4>{fmtDate(d.uploaded_at)}<div className="mono tiny muted">SHA-256 {d.sha256.slice(0, 16)}…</div></div>
            <div><h4>Security</h4>{d.injection?.length ? <Badge tone="bad"><ShieldX size={12} />{d.injection.length} instruction-like line(s) ignored</Badge> : <Badge tone="ok">No embedded instructions found</Badge>}</div>
          </div>
          {d.report_customer && Object.keys(d.report_customer).length > 0 && <div className="card" style={{ padding: '10px 12px', marginBottom: 10, background: 'var(--surface-2)' }}>
            <div className="row"><b className="small">Customer data this report was screened with</b><span className="spacer" />
              {(d.consistency || []).some((x: any) => x.level === 'info') && <button className="btn sm" onClick={async () => { try { const r = await api.post(`/cases/${id}/documents/${d.id}/apply-customer`); toast(`Added to profile: ${r.added.join(', ')}`, 'ok'); load() } catch (e: any) { toast(e.message, 'bad') } }}>Fill missing profile fields</button>}</div>
            <div className="small" style={{ margin: '4px 0' }}>{Object.entries(d.report_customer).filter(([k]) => k !== 'subject_type').map(([k, v]: any) => <span key={k} style={{ marginRight: 14 }}><span className="muted">{k.replace(/_/g, ' ')}:</span> {Array.isArray(v) ? v.map((x: any) => `${x.type} ${x.number}`).join(', ') : v}</span>)}</div>
            <div className="row" style={{ gap: 6 }}>{(d.consistency || []).filter((x: any) => x.level !== 'info').map((x: any, i: number) => <Badge key={i} tone={x.level === 'ok' ? 'ok' : 'bad'}>{x.field}: {x.level === 'ok' ? 'matches case' : 'DIFFERS from case'}</Badge>)}</div>
          </div>}
          {d.warnings.length > 0 && <div className="col" style={{ marginBottom: 10 }}>{d.warnings.map((w: string, i: number) => <Alert key={i} tone={/mismatch|states \d+ candidate|missing|No candidate|instruction/i.test(w) ? 'bad' : 'warn'}>{w}</Alert>)}</div>}
          {d.injection?.length > 0 && <details className="section" style={{ marginBottom: 10 }}><summary><AlertTriangle size={15} />Instruction-like text found in the report (not executed)</summary><div className="inner lines">
            {d.injection.map((l: any, i: number) => <div key={i} className="hit"><span className="ln">p{l.page}:{l.line}</span><span>{l.text}</span></div>)}</div></details>}
          {d.unassigned?.length > 0 && <details className="section" style={{ marginBottom: 10 }}><summary><FileWarning size={15} />{d.unassigned.length} labelled line(s) outside any candidate record</summary><div className="inner lines">
            {d.unassigned.map((l: any, i: number) => <div key={i}><span className="ln">p{l.page}:{l.line}</span><span>{l.text}</span></div>)}</div></details>}
          <details className="section" open={cands.length<10}><summary>{cands.length} records checked · {cands.filter((k:any)=>(k.resolution?.queue||k.review.group)==='matches').length} potential or confirmed · Show extraction details</summary>
          <table className="tbl"><thead><tr><th>#</th><th>Candidate</th><th>Pages</th><th>Provider classification</th><th>Provider score</th><th>Fields</th><th>Notes</th></tr></thead><tbody>
            {cands.map((k: any) => <tr key={k.id} className="clickable" onClick={() => go(`match/${id}?c=${k.id}`)}>
              <td>{k.seq}</td><td><b>{k.name}</b></td><td>{(k.pages || []).join(', ')}</td><td>{k.provider_classification}</td><td>{k.provider_score ?? '—'}</td>
              <td>{Object.keys(k.attributes).length}</td><td className="small">{k.warnings?.map((w: string, i: number) => <div key={i} className="muted">{w}</div>)}</td></tr>)}
            {!cands.length && <tr><td colSpan={7}><Empty title="No candidates recognised in this file">Add them manually from the original pages.</Empty></td></tr>}
          </tbody></table></details>
        </Card>
      })}</div>}
    {viewDoc && <PagesModal caseId={id} doc={viewDoc} onClose={() => setViewDoc(null)} />}
    {manual && <ManualCandidate caseId={id} docs={c.documents} onClose={() => setManual(false)} onDone={() => { setManual(false); load(); toast('Candidate added', 'ok') }} />}
  </>
}

function PagesModal({ caseId, doc, onClose }: { caseId: number; doc: any; onClose: () => void }) {
  const [pages, setPages] = useState<any[] | null>(null)
  const [p, setP] = useState(1)
  useEffect(() => { api.get(`/cases/${caseId}/documents/${doc.id}/pages`).then(setPages) }, [])
  const page = pages?.find(x => x.page === p)
  return <Modal title={`${doc.filename} — extracted text`} wide onClose={onClose}>
    {!pages ? <Spinner /> : <>
      <div className="row" style={{ marginBottom: 8 }}>{pages.map(x => <button key={x.page} className={`chip ${x.page === p ? 'on' : ''}`} onClick={() => setP(x.page)}>Page {x.page}{x.method.startsWith('local OCR') ? ' (OCR)' : ''}</button>)}</div>
      {page && <>
        <div className="small muted" style={{ marginBottom: 6 }}>Method: {page.method}{page.confidence != null && ` · OCR confidence ${page.confidence}% — verify against the image`}</div>
        <div className="lines card" style={{ maxHeight: 460, overflow: 'auto' }}>{page.text.split('\n').map((l: string, i: number) => <div key={i}><span className="ln">{i + 1}</span><span>{l || ' '}</span></div>)}
          {!page.text.trim() && <Empty title="No text on this page">It may be an image. Use OCR or transcribe manually.</Empty>}</div></>}
    </>}
  </Modal>
}

const MANUAL_FIELDS: [string, string][] = [['entity_type', 'Entity type'], ['dob', 'Date of birth'], ['nationality', 'Nationality'], ['residence', 'Country of residence'], ['place_of_birth', 'Place of birth'],
  ['gender', 'Gender'], ['occupation', 'Occupation'], ['registration_number', 'Registration number'], ['lei', 'LEI'], ['reference_id', 'Reference ID'], ['reason_listed', 'Reason listed'], ['risk_category', 'Risk category'], ['provider_classification', 'Provider classification'], ['provider_score', 'Provider score']]

function ManualCandidate({ caseId, docs, onClose, onDone }: { caseId: number; docs: any[]; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState('')
  const [attrs, setAttrs] = useState<Record<string, string>>({})
  const [doc, setDoc] = useState<string>(docs[0]?.id ? String(docs[0].id) : '')
  const [page, setPage] = useState('')
  const [err, setErr] = useState('')
  return <Modal title="Add candidate manually" wide onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button>
    <button className="btn primary" disabled={!name.trim()} onClick={async () => { try { await api.post(`/cases/${caseId}/candidates`, { name, attributes: attrs, page: page ? Number(page) : null, document_id: doc ? Number(doc) : null }); onDone() } catch (e: any) { setErr(e.message) } }}>Add candidate</button></>}>
    <Alert tone="info">Transcribe values exactly as printed. Do not enter source/listing dates as dates of birth. The candidate is labelled as manually entered.</Alert>
    <div className="grid g3" style={{ marginTop: 12 }}>
      <Field label="Candidate name" required style={{ gridColumn: 'span 2' }}><input className="input" value={name} onChange={e => setName(e.target.value)} /></Field>
      <div className="row nowrap"><Field label="Report"><select className="input" value={doc} onChange={e => setDoc(e.target.value)}><option value="">None</option>{docs.map(d => <option key={d.id} value={d.id}>{d.filename}</option>)}</select></Field>
        <Field label="Page"><input className="input" type="number" min={1} style={{ width: 80 }} value={page} onChange={e => setPage(e.target.value)} /></Field></div>
      {MANUAL_FIELDS.map(([k, l]) => <Field key={k} label={l}><input className="input" value={attrs[k] || ''} onChange={e => setAttrs({ ...attrs, [k]: e.target.value })} /></Field>)}
    </div>
    {err && <div style={{ marginTop: 10 }}><Alert tone="bad">{err}</Alert></div>}
  </Modal>
}
