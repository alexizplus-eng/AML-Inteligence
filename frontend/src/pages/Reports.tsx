import { useEffect, useState } from 'react'
import { Download, FileJson, FileSpreadsheet, FileText, FileType2, Globe } from 'lucide-react'
import { api, download } from '../api'
import { go, useApp } from '../App'
import { Alert, Card, Field, PageHead, Spinner, useToast } from '../ui'

const FORMATS = [
  ['pdf', 'PDF', FileText, 'Formatted report for the case file'], ['docx', 'Microsoft Word', FileType2, 'Editable report'],
  ['xlsx', 'Excel', FileSpreadsheet, 'Sheets for candidates, comparison and sources'], ['html', 'HTML', Globe, 'Clickable source links; printable'],
  ['json', 'JSON', FileJson, 'Structured data for other AML systems'],
] as const

export default function Reports() {
  const { cases, activeCase, setActiveCase, route } = useApp()
  const [cid, setCid] = useState<number | null>(Number(route.query.get('case')) || activeCase)
  const [c, setC] = useState<any>(null)
  const [detailed, setDetailed] = useState(true)
  const [scope,setScope] = useState('all')
  const [picked, setPicked] = useState<number[]>([])
  const [busy, setBusy] = useState('')
  const toast = useToast()
  const [error,setError]=useState('')
  useEffect(()=>{
    let current=true
    setC(null);setPicked([]);setScope('all');setError('')
    if(cid)api.get('/cases/'+cid).then(x=>{if(current)setC(x)}).catch(e=>{if(current)setError(e.message)})
    return ()=>{current=false}
  },[cid])
  useEffect(()=>{if(!cid&&activeCase)setCid(activeCase)},[activeCase])
  const gen = async (fmt: string) => {
    if(!c||cid!==c.id||busy)return
    setBusy(fmt)
    try { await download(`/cases/${cid}/report?format=${fmt}&detailed=${detailed}&scope=${scope}&candidates=${picked.join(',')}`); toast('Report generated and recorded in the audit trail', 'ok') }
    catch (e: any) { toast(e.message, 'bad') } finally { setBusy('') }
  }
  const undecided = c ? c.candidates.filter((k: any) => !k.review.complete).length : 0
  return <>
    <PageHead title="Reports" desc="Choose a case and export the comparison, evidence and decision history. Review unresolved items before issuing a final report." />
    <div className="grid" style={{ gridTemplateColumns: 'minmax(300px, 1fr) minmax(0, 2fr)', alignItems: 'start' }}>
      <Card title="Report scope">
        <div className="col">
          <Field label="Case"><select className="input" value={cid || ''} onChange={e => {const target=Number(e.target.value)||null;setCid(target);if(target)setActiveCase(target)}}><option value="">Select…</option>
            {cases.map(x => <option key={x.id} value={x.id}>{x.ref} — {x.profile.full_name}{x.is_demo ? ' (DEMO)' : ''}</option>)}</select></Field>
          <div className="row"><button className={`chip ${detailed ? 'on' : ''}`} onClick={() => setDetailed(true)}>Detailed investigation report</button><button className={`chip ${!detailed ? 'on' : ''}`} onClick={() => setDetailed(false)}>Summary report</button></div>
          {c&&<Field label="Include records"><select className="input" value={scope} onChange={e=>{setScope(e.target.value);setPicked([])}}>
            <option value="all">All records or custom selection</option>
            <option value="significant" disabled={!c.candidates.some((k:any)=>['potential','positive'].includes(k.resolution?.code))}>Potential and confirmed matches ({c.candidates.filter((k:any)=>['potential','positive'].includes(k.resolution?.code)).length})</option>
            <option value="shortlist" disabled={!c.candidates.some((k:any)=>k.review.group==='matches')}>All review leads including name matches ({c.candidates.filter((k:any)=>k.review.group==='matches').length})</option>
            <option value="positive" disabled={!c.triage.groups.positive}>Positive Matches only ({c.triage.groups.positive||0})</option>
          </select></Field>}
          {c && scope==='all' && <><details className="section"><summary>{picked.length?picked.length+" records selected":"All records included"} · Edit scope</summary>
            {c.candidates.map((k: any) => <label key={k.id} className="check"><input type="checkbox" checked={picked.includes(k.id)} onChange={e => setPicked(e.target.checked ? [...picked, k.id] : picked.filter(x => x !== k.id))} />
              <span className="small">#{k.seq} {k.name} <span className="muted">· {k.decision?.decision || 'no decision'}</span></span></label>)}</details></>}
        </div>
      </Card>
      <div className="col" style={{ gap: 12 }}>
        {!cid ? <Alert tone="info">Select a case.</Alert> : error?<Alert tone="bad">{error}</Alert>: !c ? <Spinner /> : <>
          <div className="row"><button className="btn sm" onClick={()=>go('case/'+cid)}>Back to case</button><span className="muted small">{c.profile.full_name} · {c.status}</span></div>
          {!c.candidates.length&&<Alert tone="warn">No records detected. Verify the source before finalising.</Alert>}
          {undecided > 0 && <Alert tone="warn">{undecided} unresolved records. This is a working report.</Alert>}
          {c.is_demo && <Alert tone="info">Demonstration case: the report is marked “DEMONSTRATION — FICTIONAL DATA” and simulated results are labelled.</Alert>}
          <div className="grid g2">{FORMATS.map(([k, l, Icon, d]) => <button key={k} className="metric" onClick={() => gen(k)} disabled={!!busy}>
            <span className="label"><Icon size={16} />{l}</span><span className="sub">{d}</span><span className="row small">{busy === k ? <Spinner /> : <Download size={14} />}Generate & download</span></button>)}</div>
          <p className="small muted">Each report receives a unique ID and a SHA-256 content fingerprint that is written to the audit trail. Exported files leave the encrypted store — handle them under your data-protection policy.</p>
        </>}
      </div>
    </div>
  </>
}
