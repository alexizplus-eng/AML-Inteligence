import { ResolutionPanel } from './IdentityReview'
import { ScreeningFocus } from './ScreeningFocus'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle, Bot, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ExternalLink, FileText, Globe, Keyboard, Link2, Merge, Pencil,
  Plus, Scissors, Search, ShieldCheck, Sparkles, UserSearch, ZoomIn, ZoomOut,
} from 'lucide-react'
import { api, download, DECISION_TONE, fileUrl, fmtDate, PRELIM_TONE, PROVIDER_TONE, STATUS_TONE, VERIF_TONE, waitJob } from '../api'
import { GroupReview, BirthEvidence } from './GroupReview'
import { go, NeedCase, useApp } from '../App'
import { Alert, Badge, cx, Empty, Field, JobPanel, Modal, Spinner, Tabs, useSplit, useToast } from '../ui'
import { useDisclose } from '../disclosure'
import { roleAtLeast, useAuth } from '../auth'

type Draft = { decision: string; rationale: string; references: string[]; follow_up: string; dirty?: boolean; savedAt?: string; apply_to_linked?: boolean; factors?: Record<string, string> }
const DECISIONS: [string, string, string][] = [
  ['Positive Match', 'Positive Match', 'identity confirmed by analyst'],
  ['Possible Match', 'Possible Match', 'further investigation required'],
  ['False Positive', 'False Positive', 'identity excluded by analyst'],
  ['Insufficient Information', 'Request more evidence', 'cannot be determined from available evidence'],
  ['Escalated', 'Escalated for Additional Review', 'refer to supervisor / MLRO'],
  ['Pending Review', 'Pending Review', 'no conclusion yet'],
]

const blank = (): Draft => ({decision:'', rationale:'', references:[], follow_up:''})
const queues = [['matches','Matches'], ['followup','Other checks'], ['excluded','Excluded']]

export default function MatchCenter({ id }: { id?: number }) {
  const { route, reloadCases } = useApp()
  const toast = useToast()
  const [c,setCase] = useState<any>()
  const [error,setError] = useState('')
  const [sel,select] = useState<number>()
  const [overview,table] = useState(false)
  const [summary,showSummary] = useState(false)
  const [subset,narrow] = useState('')
  const [group,queue] = useState('matches')
  const [q,search] = useState('')
  const [onlyOpen,filter] = useState(false)
  const [mode,show] = useState('')
  const [ev,setEv] = useState<any>({})
  const [merge,mark] = useState<number[]>([])
  const [notes,setNotes] = useState<string[]>([])
  const [busy,setBusy] = useState(false)
  const [savingError,saveIssue] = useState('')
  const serial = useRef(0)
  const loadCase = useCallback(async () => {
    if (!id) return
    const n = ++serial.current
    try {
      const x = await api.get('/cases/'+id)
      if (n === serial.current) { setCase(x); setError(''); return x }
    } catch (e:any) { if (n===serial.current) setError(e.message) }
  },[id])
  const pick = (k:any) => { showSummary(false);saveIssue('');table(false);narrow('');queue((k.resolution?.queue||k.review.group)); select(k.id); show(''); search(''); filter(false) }
  useEffect(() => {
    narrow('');search('');filter(false);show('')
    loadCase().then(x => {
      if (!x) return
      const k = x.candidates.find((v:any) => v.id===Number(route.query.get('c')))
      const largeFollowup=route.query.get('queue')==='followup' && x.candidates.length>12 &&
        !x.candidates.some((v:any)=>v.resolution.focus.bucket==='review' && v.resolution.queue!=='followup')
      showSummary(!k && x.candidates.length>0 && (x.candidates.length>12 || route.query.has('screen') || !x.is_demo) && (!route.query.has('queue')||largeFollowup))
      if (k) pick(k)
      else { table(x.candidates.length>12); queue(queues.find(a=>a[0]===route.query.get('queue'))?.[0] || 'matches'); select(undefined) }
    })
  },[route.query,loadCase])
  const records:any[] = c?.candidates || []
  const priorities = records.filter(k=>k.triage.sensitive&&!k.review.complete)
  const list = records.filter(k=>(subset==='sensitive'?priorities.includes(k):(k.resolution?.queue||k.review.group)===group && (!subset||k.triage.code===subset)) && (!onlyOpen || !k.review.complete)
    && [k.name,k.seq,k.document_name,...(k.attributes.reference_id||[]).map((v:any)=>v.value),k.triage.full_name?.value].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a,b)=>Number(b.resolution?.code==='positive')-Number(a.resolution?.code==='positive')||(b.resolution?.grade||0)-(a.resolution?.grade||0)||a.triage.rank-b.triage.rank||a.seq-b.seq)
  const cand = list.find(k=>k.id===sel) || list.find(k=>!k.review.complete) || list[0]
  const idx = list.indexOf(cand)
  const kid = cand?.id
  const path = (key:number) => '/cases/'+id+'/candidates/'+key
  const drafts = useRef(new Map<number,Draft>())
  const pending = useRef(new Map<number,Promise<void>>())
  const timers = useRef(new Map<number,number>())
  const [failed,fail] = useState<Record<number,string>>({})
  const [,refresh] = useState(0)
  const initial=cand?.draft
  const draft:Draft = drafts.current.get(kid) || {decision:initial?.decision||'',rationale:initial?.rationale||'',references:initial?.references||[],follow_up:initial?.follow_up||'',factors:initial?.factors||{},savedAt:initial?.updated_at}
  // Each record has an independent debounce timer and ordered writes.
  const flush = (key:number) => {
    clearTimeout(timers.current.get(key)); timers.current.delete(key)
    const snapshot = drafts.current.get(key)
    if (!snapshot?.dirty) return pending.current.get(key) || Promise.resolve()
    const baseId = records.find(k=>k.id===key)?.decision?.id ?? null
    const task = (pending.current.get(key) || Promise.resolve()).then(async ()=>{
      if (drafts.current.get(key)!==snapshot || !snapshot.dirty) return
      try {
        const r = await api.put(path(key)+'/draft',{...snapshot, expected_decision_id:baseId})
        if (drafts.current.get(key)===snapshot) {
          drafts.current.set(key,{...snapshot,dirty:false,savedAt:r.saved_at})
          fail(f=>({...f,[key]:''})); refresh(i=>i+1)
        }
      } catch(e:any) { fail(f=>({...f,[key]:e.message})); toast('Draft unsaved. '+e.message,'bad') }
    })
    pending.current.set(key,task)
    return task
  }
  const change = (patch:Partial<Draft>) => {
    saveIssue('')
    drafts.current.set(kid,{...(drafts.current.get(kid) || draft),...patch,dirty:true})
    refresh(i=>i+1)
    clearTimeout(timers.current.get(kid))
    timers.current.set(kid,window.setTimeout(()=>flush(kid),550))
  }
  useEffect(()=>()=>{
    if (kid && timers.current.has(kid)) void flush(kid)
  },[kid,mode])
  useEffect(()=>{
    const warn = (e:BeforeUnloadEvent) => {
      if (Array.from(drafts.current.values()).some(d=>d.dirty)) {e.preventDefault(); e.returnValue=''}
    }
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[])
  const changed = async (k:any) => {
    const x = await loadCase()
    const current = x?.candidates.find((v:any)=>v.id===k.id)
    if(current) pick(current)
    reloadCases()
  }
  const save = async () => {
    if (busy || !draft.decision || (draft.decision!=='Pending Review' && draft.rationale.trim().length<20)) return
    if (draft.decision==='Positive Match') {
      if(!draft.references.length) {saveIssue('Select an evidence reference for this identity confirmation.'); return}
      if(!confirm('Confirm that you have verified this identity against sufficient supporting evidence for '+c.profile.full_name+'?')) return
    }
    saveIssue('');setBusy(true)
    try {
      await flush(kid)
      const k = await api.post(path(kid)+'/decisions',{...draft,expected_decision_id:cand.decision?.id??null,expected_revision:cand.review_revision,apply_to_linked:false})
      drafts.current.set(kid,blank()); fail(f=>({...f,[kid]:''})); show('')
      setNotes(k.decision_check||[]); toast('Decision recorded · '+k.review.label,'ok')
      if(((k.resolution?.queue||k.review.group)!==group && subset!=='sensitive') || (subset&&subset!=='sensitive'&&k.triage.code!==subset) || (subset==='sensitive'&&k.review.complete)){
        const next=list.slice(idx+1).concat(list.slice(0,idx)).find(v=>!v.review.complete)
        const x=await loadCase()
        if(x){select(next?.id);if(!next)view(group);reloadCases()}
      }else await changed(k)
    } catch(e:any) {saveIssue(e.message);toast(e.message,'bad')} finally {setBusy(false)}
  }
  const move = (n:number) => {if(list[idx+n]) select(list[idx+n].id)}
  useEffect(()=>{
    const key = (e:KeyboardEvent)=>{
      if (mode==='decision' && (e.ctrlKey||e.metaKey) && e.key==='Enter' && document.querySelectorAll('[role=dialog]').length===1) { e.preventDefault(); void save() }
      if(summary || overview || mode || document.querySelector('[role=dialog]')) return
      if(e.altKey && ['ArrowDown','ArrowUp'].includes(e.key)) { e.preventDefault(); move(e.key==='ArrowDown'?1:-1) }
    }
    window.addEventListener('keydown',key); return ()=>window.removeEventListener('keydown',key)
  })
  const focus = useRef<HTMLDivElement>(null)
  useEffect(()=>{ if(focus.current) focus.current.scrollTop=0 },[kid])
  const evidence = (doc?:number,page?:number,text?:string,tab='page') => {
    setEv({doc:doc??cand.document_id,page:page??cand.pages?.[0]??1,text,tab}); show('evidence')
  }
  const close = ()=>{ if(!busy){saveIssue('');show('')} }
  if(!id) return <NeedCase page="match"/>
  if(error) return <Alert tone="bad">{error} <button className="btn" onClick={()=>loadCase()}>Try again</button></Alert>
  if(!c) return <div className="row card-pad"><Spinner/> Opening records…</div>
  const count = (g:string)=>records.filter(k=>(k.resolution?.queue||k.review.group)===g).length
  const view = (g:string,code='')=>{table(records.length>12);queue(g);narrow(code);select(undefined);search('');filter(false)}
  const finishGroup = async (msg:string)=>{
    show('');view('matches');toast(msg,'ok')
    await loadCase();reloadCases()
  }
  const showTable = overview&&records.length>12
  const toDetail = (k:any,source=false)=>{
    table(false);select(k.id);show('')
    if(source){
      setEv({doc:k.document_id,page:k.attributes.name?.[0]?.page||k.pages?.[0]||1,text:k.attributes.name?.[0]?.evidence,tab:k.document_id?'page':'record'})
      show('evidence')
    }
  }
  const openBatch=async(target:string)=>{
    setBusy(true)
    try{
      await Promise.all([...drafts.current.keys()].map(flush))
      if([...drafts.current.values()].some(d=>d.dirty)){toast('Save the current draft first.','bad');return}
      if(await loadCase())show(target)
    }finally{setBusy(false)}
  }
  const buckets = new Map<string,any[]>()
  for (const k of records.filter(k=>(k.resolution?.queue||k.review.group)===group).sort((a,b)=>a.triage.rank-b.triage.rank)) {
    const code=k.triage.code
    if(!buckets.has(code))buckets.set(code,[])
    buckets.get(code)!.push(k)
  }
  const grouped = new Map<string,any[]>()
  for (const k of list) {
    const ref = k.attributes.reference_id?.[0]?.value?.trim()
    const key = ref && k.document_id ? JSON.stringify([k.document_id,ref,k.name,k.review.label]) : String(k.id)
    grouped.set(key,[...(grouped.get(key)||[]),k])
  }
  const option = (k:any) => <button key={k.id} className="result-item" aria-pressed={kid===k.id} onClick={()=>select(k.id)}>
    <strong>{k.name}</strong><span>#{k.seq} {k.pages?.length ? ' · p. '+k.pages.join(', ') : ''}</span>
    <div><Badge tone={k.review.label==='Positive Match'?'bad':k.review.complete?'ok':group==='matches'?'warn':'info'}>{k.triage.code==='full'&&k.resolution?.queue==='followup'?'Full name only':k.resolution?.code==='likely'?'Likely false positive':k.review.label}</Badge>
    {k.triage.sensitive&&!k.review.complete&&<span className="sensitive-label">Priority</span>}
    {(drafts.current.get(k.id)?.rationale || (!drafts.current.has(k.id)&&k.draft)) && ' Draft'}</div></button>
  const a = cand?.assessment
  if(summary && records.length && c.id===id) return <ScreeningFocus key={id} c={c} pick={pick}
    afterUpload={route.query.get('screen')==='import'} full={()=>{showSummary(false);view('matches')}}
    refresh={async()=>{await loadCase();reloadCases()}}/>
  return <div className="review-shell">
    <div className="row"><button className="btn sm" onClick={()=>go('case/'+id)}><ChevronLeft size={15}/>Case</button>
      <h2>Match review</h2>{!!records.length&&<button className="btn sm" onClick={()=>showSummary(true)}>Screening summary</button>}
      <span className="muted small">{records.length} records checked for {c.profile.full_name}</span>
      <span className="spacer"/>
      {c.status!=='Closed'&&records.length>0&&<>
        {records.length>1&&<button className="btn ghost sm" onClick={()=>{mark([]);show('merge')}}><Merge size={14}/>Merge</button>}
        {c.profile.subject_type==='individual'&&c.triage.missing_dob>0&&<button className="btn sm" disabled={busy} onClick={()=>openBatch('dates')}>Check birth dates</button>}
        {records.some(k=>k.triage.action)&&<button className="btn primary sm" disabled={busy} onClick={()=>openBatch('batch')}>Review a group</button>}
      </>}</div>
    <div className="queue-tabs">{queues.map(([g,label])=><button key={g} aria-pressed={g===group && subset!=='sensitive'} onClick={()=>view(g)}>{label} <b>{count(g)}</b></button>)}
      {records.length>12&&<button onClick={()=>table(!overview)}>{overview?'Compare one':'View table'}</button>}
      {priorities.length>0&&<button className="priority-tab" aria-pressed={subset==='sensitive'} onClick={()=>view('followup','sensitive')}><AlertTriangle size={14}/> Priority <b>{priorities.length}</b></button>}
    </div>
    {records.length>0&&<div className="review-stats small">
      {subset==='sensitive'?<>These open records contain sensitive terms or need a record boundary check. They are also counted in the other tabs. Verify the original wording.</>:
      <><b>{c.triage.groups.positive||0} confirmed</b><span>{c.resolution?.counts?.potential||0} potential</span><span>{c.resolution?.counts?.auto||0} automatically excluded</span><span>{c.triage.matching_identifier} with a matching strong identifier</span>
      {!!c.triage.groups.full&&<span>{c.triage.groups.full} full-name or alias leads only</span>}
      {c.profile.subject_type==='individual'&&c.triage.missing_dob>0&&<span>{c.triage.missing_dob} missing a listed birth date</span>}
      <span>{records.filter(k=>!k.review.complete).length} open</span></>}
    </div>}
    {mode==='batch'&&<GroupReview c={c} onDone={finishGroup} onPick={pick} onClose={close}/>}
    {mode==='dates'&&<BirthEvidence c={c} onDone={finishGroup} onClose={close}/>}
    {Object.entries(failed).map(([key,msg])=>msg&&<Alert key={key} tone="bad">Unsaved draft for {records.find(k=>k.id===Number(key))?.name}. {msg} <button className="btn sm" onClick={()=>flush(Number(key))}>Retry save</button></Alert>)}
    {showTable?<section className="card triage-board">
      <div className="row board-tools">
        <h3>{subset==='sensitive'?'Priority checks':group==='matches'?'Potential and confirmed matches':group==='excluded'?'Excluded records':'Other checks'}</h3>
        <span className="muted small">{list.length} shown</span>
        {group==='matches'&&count('matches')>0&&<button className="btn sm" title="Excel file with every positive and possible match, including any hidden by filters" disabled={busy} onClick={async()=>{
          setBusy(true)
          try{await download('/cases/'+id+'/report?format=xlsx&scope=significant');toast('Matches exported. Outstanding checks remain open.','ok')}catch(e:any){toast(e.message,'bad')}finally{setBusy(false)}
        }}>Export matches ({count('matches')})</button>}
        <span className="spacer"/>
        {count(group)>0&&subset!=='sensitive'&&<select className="input" aria-label="Filter by reason" value={subset} onChange={e=>{narrow(e.target.value);select(undefined)}}>
          <option value="">All reasons</option>{Array.from(buckets.entries()).map(([code,rows])=><option key={code} value={code}>{rows[0].triage.title} ({rows.length})</option>)}</select>}
        {(count(group)>0||subset==='sensitive')&&<input type="search" className="input" aria-label="Find a listed record" value={q} placeholder="Find name or reference" onChange={e=>search(e.target.value)}/>}
      </div>
      {group==='followup'&&c.triage.groups.full>0&&<div className="board-hint">A full name or alias is a lead. Check a date of birth or official ID before confirming identity.</div>}
      {group==='matches'&&!count('matches')&&count('followup')>0?<div className="card-pad col">
        <h3>No potential or confirmed matches</h3>
        <p>{count('followup')} records need more evidence. The case is still open.</p>
        {!!priorities.length&&<button className="tool-link" onClick={()=>view('followup','sensitive')}><strong>Check priority alerts first</strong><span className="spacer"/>{priorities.length} records ›</button>}
        {!!c.triage.groups.full&&<button className="tool-link" onClick={()=>view('followup','full')}><strong>Compare full names and aliases</strong><span className="spacer"/>{c.triage.groups.full} leads ›</button>}
        {c.profile.subject_type==='individual'&&c.triage.missing_dob>0&&<button className="tool-link" disabled={busy} onClick={()=>openBatch('dates')}><strong>Import verified birth dates together</strong><span className="spacer"/>{c.triage.missing_dob} missing dates ›</button>}
        <div className="row"><button className="btn sm" onClick={()=>view('followup')}>All outstanding checks</button><button className="btn sm" onClick={()=>go('case/'+id)}>Add ID or check public sources</button></div>
      </div>:list.length===0?<Empty title={group==='matches'&&!count('matches')?'No potential or confirmed matches':'No records in this view'}>
        {group==='matches'&&count('followup')>0&&<p>{count('followup')} records still need evidence or review. They remain open.</p>}
        {q||subset?<button className="btn sm" onClick={()=>view(group)}>Reset filters</button>:count('followup')>0&&group!=='followup'?<button className="btn" onClick={()=>view('followup')}>Review other checks</button>:<button className="btn" onClick={()=>view('matches')}>View matches</button>}</Empty>:
      <div className="board-scroll"><table className="tbl"><thead><tr>
        <th>Person or entity</th><th>Why review</th><th>Listed country</th><th>Listing and role</th><th>Source</th></tr></thead>
        <tbody>{Array.from(grouped.values()).map(rows=><BoardRow key={rows[0].id} rows={rows} onOpen={toDetail}/>)}</tbody>
      </table></div>}
    </section>:<div className="review-body">
      <aside className="card results"><div className="result-filter"><input className="input" type="search" aria-label="Filter records" placeholder="Name or reference" value={q} onChange={e=>search(e.target.value)}/>
      {buckets.size>1&&subset!=='sensitive'&&<select className="input bucket-select" aria-label="Filter by reason" value={subset} onChange={e=>view(group,e.target.value)}>
        <option value="">All reasons</option>{Array.from(buckets.entries()).map(([code,rows])=><option key={code} value={code}>{rows[0].triage.title} ({rows.length})</option>)}</select>}
      {group==='matches'&&<label className="check small"><input type="checkbox" checked={onlyOpen} onChange={e=>filter(e.target.checked)}/>Unresolved only</label>}</div>
      <div className="result-list">{Array.from(grouped.values()).map(rows=>rows.length===1 ? option(rows[0]) : <details key={rows[0].id} open={rows.includes(cand)}><summary>{rows[0].name} · {rows.length} records with same reference</summary>{rows.map(option)}</details>)}</div></aside>
      {!cand ? <div className="card card-pad"><Empty title={!records.length?'No screening records yet':q||onlyOpen?'No records fit this filter':'No records in this view'}>
        {!records.length?<button className="btn primary" onClick={()=>go('analysis/'+id)}>Add screening report</button>: q||onlyOpen?<button className="btn" onClick={()=>{search('');filter(false)}}>Clear filters</button>:count('followup')>0&&group!=='followup'?<><p>Unresolved records still require review. The case has not been cleared.</p><button className="btn primary" onClick={()=>view('followup')}>Review follow-up ({count('followup')})</button></>:<button className="btn" onClick={()=>go('case/'+id)}>Check case progress</button>}</Empty></div> :
      <div className="review-focus col" ref={focus} key={kid}>
        <section className="card review-lead">
          <div className="row"><h2>{cand.name}</h2><Badge tone={cand.review.label==='Positive Match'?'bad':cand.review.complete?'ok':'warn'}>{cand.resolution?.label||cand.review.label}</Badge><span className="spacer"/>
            <button className="btn sm icon" aria-label="Previous record" title="Previous · Alt + Up" disabled={idx<1} onClick={()=>move(-1)}><ChevronLeft size={16}/></button>{idx+1} of {list.length}<button className="btn sm icon" aria-label="Next record" title="Next · Alt + Down" disabled={idx===list.length-1} onClick={()=>move(1)}><ChevronRight size={16}/></button></div>
          <div className="small muted">Customer · {c.profile.full_name} &nbsp; / &nbsp; Record #{cand.seq} · {cand.document_name || 'Manual entry'}</div>
          <p><b>Why it appeared</b> &nbsp; {cand.triage.detail||a.preliminary.rationale}</p>
          {cand.resolution?.focus?.country?.summary&&<div className="small">
            <strong>{cand.resolution.focus.country.summary}</strong>
            {cand.resolution.focus.country.sources.map((v:any,i:number)=><div key={i}>{v.label} · {v.value} {v.page&&
              <button className="btn sm" onClick={()=>evidence(cand.document_id,v.page)}>p. {v.page}</button>}</div>)}
          </div>}
          {(cand.resolution?.focus?.parent||cand.resolution?.focus?.chronology||cand.resolution?.focus?.extra_name)&&<Alert tone="warn">
            {cand.resolution.focus.reason} {cand.resolution.focus.page&&<button className="btn sm" onClick={()=>evidence(cand.document_id,cand.resolution.focus.page)}>Check page {cand.resolution.focus.page}</button>}
          </Alert>}
          {cand.triage.check_boundary&&<Alert tone="warn">Earlier extraction includes text from another entry. Verify the record boundary on the original page before deciding.</Alert>}
          <Listing k={cand} evidence={evidence}/>
          {cand.decision&&<p><b>{cand.decision.analyst} · {cand.decision.label}</b> &nbsp;{cand.decision.rationale} {cand.decision.reviews?.[cand.decision.reviews.length-1]?.comment}</p>}
          <div className="next-action"><b>Next step</b> {cand.review.next}</div>
          <div className="row"><button className="btn sm" onClick={()=>evidence(undefined,undefined,undefined,cand.document_id?'page':'record')}><FileText size={15}/>{cand.document_id?'View original':'View record'}</button>
            <button className="btn sm" onClick={()=>evidence(undefined,undefined,undefined,'sources')}><Globe size={15}/>Research ({cand.finding_count})</button><span className="spacer"/>
            <button className="btn primary" onClick={()=>{saveIssue('');show('decision')}}><ShieldCheck size={16}/>{c.status==='Closed'?'Decision history':draft.savedAt||draft.dirty?'Resume draft':cand.decision?'Review decision':'Record decision'}</button></div>
        </section>
        {cand.decision?.review_status==='Awaiting supervisor approval'&&<SupervisorReview caseId={id} cand={cand} onDone={changed}/>}
        {cand.prior_clearance && <PriorClearance caseId={id} cand={cand} onDone={changed}/>}
        {cand.warnings?.map((w:string,i:number)=><Alert key={i} tone="warn">{w}</Alert>)}
        {cand.links?.length>0&&<div className="row">Related records {cand.links.map((l:any)=><button key={l.id} className="pg" onClick={()=>pick(records.find(k=>k.id===l.id))}>#{l.seq} · {l.reason}</button>)}</div>}
        <Comparison caseId={id} cand={cand} onEvidence={evidence} onChanged={changed}/>
        <ResolutionPanel key={cand.id+':'+cand.review_revision+':'+(cand.decision?.id||0)} c={c} k={cand} evidence={evidence} refresh={changed}/>
        <details className="section"><summary>Provider checks and verification steps</summary><div className="inner">
          <p>{cand.provider_classification} {cand.provider_score ? '· Similarity score '+cand.provider_score+' does not prove identity.' : ''}</p>
          {a.provider_check&&<ProviderCheck caseId={id} cand={cand} onEvidence={evidence} onChanged={changed}/>}
          <div className="grid g2"><EvidenceList title="Supporting evidence" tone="ok" items={a.supporting}/><EvidenceList title="Contradictions" tone="bad" items={a.contradictory}/><EvidenceList title="Check further" tone="warn" items={a.ambiguous}/><EvidenceList title="Missing" tone="" items={a.missing}/></div>
          <ol>{a.verification_steps.map((s:string,i:number)=><li key={i}>{s}</li>)}</ol><p>{a.disclaimer}</p></div></details>
        {mode==='evidence'&&<Modal wide title={'Evidence · '+cand.name} onClose={close}><div className="source-view"><EvidencePanel caseId={id} cand={cand} c={c} ev={ev} setEv={setEv} onChanged={()=>loadCase()} onSplit={ids=>changed(ids[0])}/></div></Modal>}
        {mode==='decision'&&<Modal wide title={'Decision · '+cand.name} onClose={close}>
          {savingError&&<Alert tone="bad">{savingError}</Alert>}
          {failed[kid]&&<Alert tone="bad">{failed[kid]} <button className="btn sm" onClick={()=>flush(kid)}>Retry draft</button></Alert>}
          <fieldset disabled={busy||c.status==='Closed'} className="decision-form"><DecisionPanel caseId={id} cand={cand} c={c} draft={draft} setDraft={change} onSave={save} onResearch={()=>evidence(undefined,undefined,undefined,'sources')}/></fieldset>
          {busy&&<div role="status">Saving decision…</div>}</Modal>}
      </div>}
    </div>}
    {mode==='merge'&&<Modal title="Merge parts of one record" onClose={close} footer={<button className="btn primary" disabled={busy||merge.length<2} onClick={async()=>{
      if(!confirm('Merge the selected records? The originals will remain in history.'))return
      setBusy(true)
      try {const r = await api.post('/cases/'+id+'/candidates/merge',{ids:merge}); await changed(r[0])}catch(e:any){toast(e.message,'bad')}finally{setBusy(false)}
    }}>Merge selected</button>}><p>Only combine parts that belong to the same entry in the source.</p>{records.map(k=><label key={k.id} className="check"><input type="checkbox" checked={merge.includes(k.id)} onChange={e=>mark(e.target.checked?[...merge,k.id]:merge.filter(i=>i!==k.id))}/>#{k.seq} {k.name} · {k.document_name} · {k.pages?.join(', ')}</label>)}</Modal>}
    {notes.length>0&&<Modal title="Decision saved · check these details" onClose={()=>setNotes([])}>{notes.map(n=><Alert key={n} tone="warn">{n}</Alert>)}</Modal>}
  </div>
}


function BoardRow({rows,onOpen}:any){
  const k=rows[0], t=k.triage
  const role=k.attributes.occupation?.[0]||t.extra.find((v:any)=>v.key==='occupation')
  const listing=t.reason||k.attributes.reason_listed?.[0]||k.attributes.risk_category?.[0]
  const labels=k.assessment.attributes.filter((r:any)=>r.key!=='entity_type'&&r.strength==='strong'&&['exact','partial','variation','contradictory'].includes(r.status_key))
  const page=k.attributes.name?.[0]?.page||k.pages?.[0]
  return <tr>
    <td><button className="record-link" onClick={()=>onOpen(k)}>{k.name}</button>
      {t.full_name?.value&&t.full_name.value!==k.name&&<div>Alias · {t.full_name.value}</div>}
      <div className="muted tiny">#{k.seq} {k.attributes.reference_id?.[0]?.value&&'· Ref '+k.attributes.reference_id[0].value}</div>
      {rows.length>1&&<details><summary>{rows.length} records</summary>{rows.slice(1).map((v:any)=><button className="pg" key={v.id} onClick={()=>onOpen(v)}>#{v.seq}</button>)}</details>}</td>
    <td><Badge tone={t.code==='positive'?'bad':t.code==='excluded'?'ok':(k.resolution?.queue||k.review.group)==='matches'?'warn':'info'}>{k.resolution?.label||t.title}</Badge>
      {k.resolution&&<div className="tiny">Agreement {k.resolution.grade}/4 · {t.title}</div>}
      {k.resolution?.timeline[0]&&<div className="tiny">{k.resolution.timeline[0].date} · Age {k.resolution.timeline[0].age}</div>}
      {t.sensitive&&!k.review.complete&&<div className="tiny"><b>{t.check_boundary?'Check original page':'Priority check'}</b></div>}
      {labels.map((r:any)=><div className="tiny" key={r.key}>{r.label} · {r.status}</div>)}
      {k.draft&&<span className="tiny">Saved draft</span>}</td>
    <td>{(k.attributes.residence||[]).map((x:any)=>x.value).join(', ')||'—'}</td>
    <td><div>{listing?.value||'—'}</div>{role&&<div className="role-text muted">{role.value}</div>}</td>
    <td><button className="pg" onClick={()=>onOpen(k,true)} title={k.document_name||'Open record'}>{page?'p. '+page:'View'}</button></td>
  </tr>
}

function Listing({k,evidence}:any){
  const first=(key:string)=>k.attributes[key]?.[0]||k.triage.extra.find((v:any)=>v.key===key)
  const data = [
    ['Full name or alias',k.triage.code==='full'&&k.triage.full_name],
    ['Listing reason',k.triage.reason||first('reason_listed')||first('risk_category')],
    ['Listed country',first('residence')],
    ['Priority term',k.triage.risk_line&&{value:k.triage.risk_line.text.match(/sanction\w*|terror\w*|watch.?list|proliferation|wanted|sdn|ofac|interpol/i)?.[0],page:k.triage.risk_line.page,evidence:k.triage.risk_line.text}],
    ['Listed role',first('occupation')]
  ].filter(([,v])=>v)
  return data.length?<div className="listing">{data.map(([label,v])=><div key={label}><span>{label}</span>
    {v.page?<button className="pg" onClick={()=>evidence(v.document,v.page,v.evidence)}>{v.value} · p.{v.page}</button>:v.value}</div>)}</div>:null
}

function PriorClearance({ caseId, cand, onDone }: { caseId: number; cand: any; onDone: (k: any) => void }) {
  const toast = useToast()
  const { auth } = useAuth()
  const [revoke, setRevoke] = useState(false)
  const [reason, setReason] = useState('')
  const pc = cand.prior_clearance
  const decided = cand.decision && cand.decision.decision !== 'Pending Review'
  const unchanged = pc.status === 'unchanged'
  return <div className="prior-clear">
    <div className="row" style={{ gap: 6 }}>
      <b className="small">Cleared before for this customer</b>
      <Badge tone={unchanged ? 'info' : 'warn'}>{unchanged ? 'Listed record unchanged' : 'Review required'}</Badge>
      {pc.review_status === 'Awaiting supervisor approval' && <Badge tone="warn">Earlier clearance still awaiting approval</Badge>}
      <span className="spacer" />
      <button className="btn sm" onClick={() => go(`match/${pc.case_id}`)}>Open {pc.case_ref}</button>
    </div>
    <div className="small" style={{ marginTop: 4 }}>Excluded on {fmtDate(pc.cleared_at)} by <b>{pc.cleared_by}</b> in case {pc.case_ref}.</div>
    {pc.rationale && <div className="tiny muted" style={{ whiteSpace: 'pre-wrap', marginTop: 2 }}>Reasons then: {pc.rationale}</div>}
    {!unchanged && <Alert tone="warn" title="Review again:">the earlier clearance needs review ({pc.changed.join(', ')}). The earlier clearance cannot be re-used.</Alert>}
    {unchanged && !decided && <div className="row" style={{ marginTop: 6 }}>
      <button className="btn sm primary" onClick={async () => {
        try { onDone(await api.post(`/cases/${caseId}/candidates/${cand.id}/reuse-clearance`, { clearance_id: pc.id })); toast('Recorded as False Positive, re-using the earlier clearance', 'ok') } catch (e: any) { toast(e.message, 'bad') }
      }}><ShieldCheck size={14} />The earlier reasons still apply — record False Positive</button>
      <span className="tiny muted">Saved as your decision, with a reference to the earlier one. The review policy still applies.</span>
    </div>}
    {roleAtLeast(auth.user, 'Reviewer') && <div style={{ marginTop: 6 }}>
      {!revoke ? <button className="btn sm ghost" onClick={() => setRevoke(true)}>Stop offering this clearance…</button> :
        <div className="row nowrap"><input className="input" placeholder="Reason (at least 10 characters)" value={reason} onChange={e => setReason(e.target.value)} />
          <button className="btn sm danger" disabled={reason.trim().length < 10} onClick={async () => {
            try { await api.post(`/clearances/${pc.id}/revoke`, { reason }); onDone(await api.get(`/cases/${caseId}/candidates/${cand.id}`)); toast('Clearance will no longer be offered', 'ok') } catch (e: any) { toast(e.message, 'bad') }
          }}>Stop offering</button><button className="btn sm" onClick={() => setRevoke(false)}>Cancel</button></div>}
    </div>}
  </div>
}

function EvidenceList({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  return <div className="card" style={{ padding: '10px 12px' }}><div className="row" style={{ marginBottom: 4 }}><Badge tone={tone}>{items.length}</Badge><b className="small">{title}</b></div>
    {items.length ? <ul className="list-plain small">{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <span className="tiny muted">None</span>}</div>
}

function Comparison({ caseId, cand, onEvidence, onChanged }: { caseId: number; cand: any; onEvidence: (d?: number, p?: number, t?: string) => void; onChanged: (k: any) => void }) {
  const [edit, setEdit] = useState<{ key: string; index: number | null; value: string; label: string } | null>(null)
  const [reason, setReason] = useState('')
  const toast = useToast()
  const [correct,corrections] = useState(false)
  const [all,expand] = useState(false)
  const keyOf = (k: string) => k === 'name' ? 'name' : k
  const attrs = {...cand.attributes} as Record<string, any[]>
  for(const x of cand.triage.extra)attrs[x.key]=[...(attrs[x.key]||[]),{...x,recovered:true}]
  return <>
    <div className="row"><h3>Identity comparison</h3><span className="spacer"/><button className="btn sm" onClick={()=>corrections(!correct)}>{correct?'Finish corrections':'Correct values'}</button>
    <button className="btn sm" onClick={()=>expand(!all)}>{all?'Show key fields':'All fields'}</button></div>
    <div className="card compare-wrap">
      <table className="tbl cmp">
        <thead><tr><th style={{ width: '18%' }}>Attribute</th><th style={{ width: '22%' }}>Customer</th><th style={{ width: '27%' }}>Screening candidate</th><th>Status</th></tr></thead>
        <tbody>{cand.assessment.attributes.map((r: any) => {
          const vals = (attrs[keyOf(r.key)] || []).concat(r.key === 'name' ? (attrs.aliases || []).map((a: any) => ({ ...a, alias: true })) : [])
          if (!all && !correct && !vals.length && !r.customer_value && !['name','strong'].includes(r.strength)) return null
          return <tr key={r.key}>
            <td><b className="small">{r.label}</b><div className="tiny muted">{r.key==='entity_type'?'Record type':r.strength === 'strong' ? 'Strong identifier' : r.strength === 'name' ? 'Name' : 'Supporting indicator'}</div></td>
            <td className="small">{r.customer_value || <span className="faint">Not supplied</span>}</td>
            <td className="small"><div className="val">
              {vals.length === 0 && <span className="faint">Not reported</span>}
              {vals.map((v: any, i: number) => <div key={i} className="row nowrap" style={{ gap: 5 }}>
                <span style={{ overflowWrap: 'break-word', minWidth: 0 }}>{v.alias && <span className="tiny muted">aka </span>}{v.value}</span>
                {v.source?.startsWith('analyst') && <span className="edited" title={v.original_value ? `Original: ${v.original_value}` : 'Entered by analyst'}>{v.original_value ? 'corrected' : 'analyst'}</span>}
                {v.page && <button className="pg" onClick={() => onEvidence(v.document, v.page, v.evidence)} title={v.evidence}><Link2 size={10} />p.{v.page}</button>}
                {v.source==='analyst-verified'&&<div className="tiny muted">Source · {v.evidence}</div>}
                {correct && !v.alias && !v.recovered && <button className="btn ghost icon" style={{ minHeight: 22, padding: 2 }} onClick={() => { setEdit({ key: keyOf(r.key), index: i, value: v.value, label: r.label }); setReason('') }} aria-label={`Correct ${r.label}`}><Pencil size={11} /></button>}
              </div>)}
              {correct && <button className="btn ghost sm" style={{ alignSelf: 'flex-start', minHeight: 22, padding: '0 4px', fontSize: 11.5 }} onClick={() => { setEdit({ key: keyOf(r.key), index: null, value: '', label: r.label }); setReason('') }}><Plus size={11} />add value</button>}
            </div></td>
            <td><Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge><div className="tiny muted" style={{ marginTop: 3 }}>{all?r.explanation:r.explanation.split(' Best pair:')[0]}</div></td>
          </tr>
        })}</tbody>
      </table>
    </div>
    {cand.assessment.context.length > 0 && <div className="card" style={{ marginTop: 10, padding: '10px 12px' }}>
      <h4 style={{ marginBottom: 6 }}>Context (never used to establish identity)</h4>
      {cand.assessment.context.map((x: any) => <div key={x.key} className="small" style={{ marginBottom: 4 }}><b>{x.label}:</b> {x.values.join('; ')}
        {x.evidence?.[0]?.page && <button className="pg" style={{ marginLeft: 6 }} onClick={() => onEvidence(undefined, x.evidence[0].page, x.evidence[0].evidence)}>p.{x.evidence[0].page}</button>}
        <div className="tiny muted">{x.explanation}</div></div>)}
    </div>}
    {edit && <Modal title={`${edit.index === null ? 'Add' : 'Correct'} candidate value — ${edit.label}`} onClose={() => setEdit(null)} footer={<>
      {edit.index !== null && <button className="btn danger" onClick={async () => { try { onChanged(await api.patch(`/cases/${caseId}/candidates/${cand.id}/attributes`, { key: edit.key, index: edit.index, value: '', reason })); setEdit(null); toast('Value removed (original kept in history)', 'ok') } catch (e: any) { toast(e.message, 'bad') } }}>Remove value</button>}
      <span className="spacer" /><button className="btn" onClick={() => setEdit(null)}>Cancel</button>
      <button className="btn primary" disabled={!edit.value.trim() || !reason.trim()} onClick={async () => { try { onChanged(await api.patch(`/cases/${caseId}/candidates/${cand.id}/attributes`, { key: edit.key, index: edit.index, value: edit.value, reason })); setEdit(null); toast('Saved — assessment recalculated', 'ok') } catch (e: any) { toast(e.message, 'bad') } }}>Save</button></>}>
      <div className="col">
        <Alert tone="info">The original extracted value and its page reference are preserved; your correction is labelled and recorded in the audit trail.</Alert>
        <Field label="Value"><input className="input" value={edit.value} onChange={e => setEdit({ ...edit, value: e.target.value })} autoFocus /></Field>
        <Field label="Reason / source of correction" required hint="e.g. 'OCR misread 8 as 3 — see page 2 image'"><input className="input" value={reason} onChange={e => setReason(e.target.value)} /></Field>
      </div>
    </Modal>}
  </>
}

function DecisionPanel({ caseId, c, cand, draft, setDraft, onSave, onResearch }: { caseId: number; c: any; cand: any; draft?: Draft; setDraft: (p: Partial<Draft>) => void; onSave: () => void; onResearch: () => void }) {
  const toast = useToast()
  const [source,describe]=useState('')
  const [ai, setAi] = useState<any>(null)
  const [aiBusy, setAiBusy] = useState(false)
  const disclose = useDisclose()
  if (!draft) return null
  const refs = Array.from(new Set<string>([
    ...(cand.pages || []).map((p: number) => `${cand.document_name || 'Report'} p.${p}`),
    ...cand.assessment.attributes.filter((r: any) => r.status_key !== 'missing').map((r: any) => `${r.label}: ${r.status}`),
    ...c.findings.filter((f: any) => f.candidate_id === cand.id).slice(0, 8).map((f: any) => `Source: ${f.title} (${f.verification})`),
    ...draft.references,
  ]))
  const needsRationale = draft.decision && draft.decision !== 'Pending Review'
  const tooShort = needsRationale && draft.rationale.trim().length < 20
  return <div style={{ padding: 14 }} className="col">
    <div className="row"><h3>Analyst decision</h3><span className="small muted">{draft.dirty ? 'Saving draft…' : draft.savedAt ? `Draft saved ${fmtDate(draft.savedAt)}` : ''}</span><span className="spacer" />
      <button className="btn sm" onClick={async () => { try { const r = await api.get(`/cases/${caseId}/candidates/${cand.id}/draft-comment`); setDraft({ rationale: (draft.rationale ? draft.rationale + '\n\n' : '') + r.text }); toast(r.label) } catch(e:any){toast(e.message,'bad')} }}><FileText size={14} />Insert evidence-based draft</button>
      <button className="btn sm" disabled={aiBusy} title="OpenAI is disabled by default — enable in Settings" onClick={async () => { const did = await disclose('ai_review', caseId, { candidate_id: cand.id }); if (!did) return; setAiBusy(true); try { setAi(await api.post(`/cases/${caseId}/candidates/${cand.id}/ai-review`, { disclosure_id: did })) } catch (e: any) { toast(e.message, 'bad') } finally { setAiBusy(false) } }}><Bot size={14} />AI evidence review</button>
    </div>
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', alignItems: 'start' }}>
      <div className="col" style={{ gap: 6 }}>
        {tooShort && <span className="tiny" style={{ color: 'var(--bad)' }}>Rationale of at least 20 characters required.</span>}
        <div className="col" style={{ gap: 6 }} role="radiogroup" aria-label="Decision">{[DECISIONS.slice(0,2), DECISIONS.slice(2)].map((items,i)=>{const choices=items.map(([k, l, d]) => <label key={k} className={cx('decision-opt', draft.decision === k && 'sel')}>
        <input type="radio" name={`dec-${cand.id}`} checked={draft.decision === k} onChange={() => setDraft({ decision: k })} />
        <div><div className="small"><b>{l}</b></div><div className="tiny muted">{d}</div></div></label>)
          return i?<details className="section" key={i} open={items.some(x=>x[0]===draft.decision)}><summary>Exclude, escalate or defer</summary><div className="inner col">{choices}</div></details>:<React.Fragment key={i}>{choices}</React.Fragment>})}</div></div>
      <div className="col">
        <Field label="Supporting rationale" required={!!needsRationale} hint={tooShort ? 'At least 20 characters are required for a substantive decision.' : 'Reference identifiers, pages and sources. Based only on available evidence.'}>
          <textarea className="input" style={{ minHeight: 110 }} value={draft.rationale} onChange={e => setDraft({ rationale: e.target.value })} placeholder="e.g. Full DOB and passport number on p.1 agree with KYC documents; nationality overlaps…" /></Field>
        <div className="row" style={{ gap: 10 }}>
          <Field label="Photograph (if the source has one)"><select className="input" value={draft.factors?.photo || ''} onChange={e => setDraft({ factors: { ...(draft.factors || {}), photo: e.target.value } })}>
            <option value="">Not checked</option><option>Match</option><option>Mismatch</option><option>Not available</option></select></Field>
          <Field label="Context (occupation, location, story)"><select className="input" value={draft.factors?.context || ''} onChange={e => setDraft({ factors: { ...(draft.factors || {}), context: e.target.value } })}>
            <option value="">Not checked</option><option>Supports a match</option><option>Against a match</option><option>Unclear</option></select></Field>
        </div>
        <Field label="Follow-up actions"><input className="input" value={draft.follow_up} onChange={e => setDraft({ follow_up: e.target.value })} placeholder="e.g. Request certified passport copy" /></Field>
        <details className="section" open={draft.decision==='Positive Match'}><summary className="small">Evidence references ({draft.references.length} selected)</summary><div className="inner chip-select">{refs.map(r => <button key={r} type="button" className={cx('chip', draft.references.includes(r) && 'on')}
          onClick={() => setDraft({ references: draft.references.includes(r) ? draft.references.filter(x => x !== r) : [...draft.references, r] })}>{r}</button>)}</div>
          <div className="row"><input aria-label="Additional evidence reference" className="input" value={source} placeholder="Document reference and page" onChange={e=>describe(e.target.value)}/><button type="button" className="btn sm" disabled={!source.trim()} onClick={()=>{setDraft({references:Array.from(new Set([...draft.references,source.trim()]))});describe('')}}>Add reference</button></div></details>
        {['Positive Match', 'Possible Match'].includes(cand.decision?.decision) && <div><button className="btn sm" onClick={onResearch}><Globe size={14} />Run supplementary public-source research</button></div>}
      </div>
    </div>
    <div className="row save-bar"><span className="small muted">{draft.decision==='Positive Match'&&!draft.references.length?'Choose or add evidence below the rationale.':draft.dirty?'Saving draft…':draft.savedAt?'Draft saved':''}</span><span className="spacer"/><button className="btn primary" disabled={!draft.decision||!!tooShort||(draft.decision==='Positive Match'&&!draft.references.length)} onClick={onSave}><ShieldCheck size={16}/>Save decision</button></div>
    {cand.decision_history.length > 0 && <details className="section"><summary>Decision history ({cand.decision_history.length}) — previous decisions are never overwritten</summary><div className="inner timeline">
      {[...cand.decision_history].reverse().map((h: any) => <div className="t" key={h.id}><div className="small"><Badge tone={DECISION_TONE[h.decision]}>{h.label}</Badge> <b>{h.analyst}</b> · {fmtDate(h.created_at)}{h.supersedes_id && <span className="tiny muted"> · amends #{h.supersedes_id}</span>}
        {h.review_status !== 'Not required' && <> · <Badge tone={h.review_status === 'Approved' ? 'ok' : h.review_status === 'Returned to analyst' ? 'bad' : 'info'}>{h.review_status}</Badge></>}</div>
        {(h.reviews || []).map((r: any) => <div key={r.id} className="tiny muted">Supervisor {r.supervisor}: {r.outcome} · {fmtDate(r.created_at)}{r.comment ? ` — ${r.comment}` : ''}</div>)}
        <div className="small" style={{ whiteSpace: 'pre-wrap' }}>{h.rationale}</div>{h.references?.length > 0 && <div className="tiny muted">Refs: {h.references.join(' · ')}</div>}</div>)}</div></details>}
    {ai && <Modal title="AI-generated interpretation" wide onClose={() => setAi(null)}>
      <Alert tone="warn">{ai.label} Model {ai.model} · est. cost ${ai.cost_usd}</Alert>
      {ai.scoring&&<p><b>Agreement {ai.scoring.agreement}/4</b> · {ai.scoring.summary} The grade uses the recorded identifiers. AI interpretation cannot clear or confirm a record.</p>}
      <ul>{ai.result.points.map((p: any, i: number) => <li key={i}>{p.statement} <Badge>{p.kind}</Badge> <span className="mono tiny">{p.citations.join(', ')}</span></li>)}</ul>
      {ai.result.contradictions.length > 0 && <><h4>Contradictions</h4><ul>{ai.result.contradictions.map((p: any, i: number) => <li key={i}>{p.statement} <span className="mono tiny">{p.citations.join(', ')}</span></li>)}</ul></>}
      <details className="section"><summary>Cited evidence key</summary><div className="inner small">{Object.entries(ai.evidence_ids||{}).map(([key,v]:any)=><p key={key}><b>{key}</b> · {v[0]} · {v[1]}{v[2]?' · p.'+v[2]:''}</p>)}</div></details>
      <p className="small"><b>Uncertainty:</b> {ai.result.uncertainty}</p>
    </Modal>}
  </div>
}

function EvidencePanel({ caseId, c, cand, ev, setEv, onChanged, onSplit }: { caseId: number; c: any; cand: any; ev: any; setEv: (f: (e: any) => any) => void; onChanged: () => void; onSplit: (ids: any[]) => void }) {
  const docs = c.documents
  const doc = docs.find((d: any) => d.id === ev.doc) || docs.find((d: any) => d.id === cand.document_id)
  const findings = c.findings.filter((f: any) => f.candidate_id === cand.id)
  return <>
    <Tabs value={ev.tab} onChange={k => setEv((e: any) => ({ ...e, tab: k }))} tabs={[
      { key: 'page', label: 'Original page' }, { key: 'text', label: 'Extracted text' },
      { key: 'sources', label: <>Public sources <Badge>{findings.length}</Badge></> }, { key: 'record', label: 'Record & edits' }]} />
    <div className="pane-body">
      {ev.tab === 'page' && (doc ? <PageViewer caseId={caseId} doc={doc} page={ev.page || 1} text={ev.text} setPage={(p: number) => setEv((e: any) => ({ ...e, page: p, text: undefined }))} candPages={cand.pages} /> : <Empty title="Manual candidate — no source document" />)}
      {ev.tab === 'text' && (doc ? <TextViewer caseId={caseId} doc={doc} page={ev.page || 1} text={ev.text} cand={cand} onSplit={onSplit} setPage={(p: number) => setEv((e: any) => ({ ...e, page: p }))} /> : <Empty title="No extracted text" />)}
      {ev.tab === 'sources' && <SourcesTab caseId={caseId} c={c} cand={cand} findings={findings} onChanged={onChanged} />}
      {ev.tab === 'record' && <div style={{ padding: 12 }} className="col">
        <h4>Raw record lines (as extracted)</h4>
        <div className="lines card">{(cand.lines || []).map((l: any, i: number) => <div key={i}><span className="ln">p{l.page}:{l.line}</span><span>{l.text}</span></div>)}{!(cand.lines || []).length && <div className="muted small" style={{ padding: 8 }}>Manual entry — no raw lines.</div>}</div>
        <h4>Analyst edits</h4>
        {(cand.history || []).length === 0 ? <span className="small muted">No edits.</span> : (cand.history || []).map((h: any, i: number) => <div key={i} className="small">{fmtDate(h.ts)} · <b>{h.by}</b> {h.op} <span className="mono">{h.key}</span>{h.reason && ` — ${h.reason}`}</div>)}
        {cand.parent_ids?.length > 0 && <Alert tone="info">Derived from candidate record(s) {cand.parent_ids.join(', ')} ({cand.origin}). Originals are preserved as superseded records.</Alert>}
      </div>}
    </div>
  </>
}

export function PageViewer({ caseId, doc, page, text, setPage, candPages }: { caseId: number; doc: any; page: number; text?: string; setPage: (p: number) => void; candPages: number[] }) {
  const [boxes, setBoxes] = useState<any[]>([])
  const [zoom, setZoom] = useState(() => Number(localStorage.getItem('pdf-zoom')) || 0.62)
  const [loaded, setLoaded] = useState(false)
  const [imageError,failedImage]=useState(false)
  const [nat, setNat] = useState(952)
  useEffect(() => { localStorage.setItem('pdf-zoom', String(zoom)) }, [zoom])
  useEffect(() => {
    let live=true; setBoxes([])
    if (text) api.get(`/cases/${caseId}/documents/${doc.id}/pages/${page}/highlight?text=${encodeURIComponent(text)}`).then(x=>{if(live)setBoxes(x)}).catch(()=>{})
    return ()=>{live=false}
  }, [doc.id, page, text])
  useEffect(()=>{setLoaded(false);failedImage(false)},[doc.id,page])
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (boxes.length && loaded) ref.current?.querySelector('.hl')?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [boxes, loaded])
  return <div>
    <div className="row" style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, background: 'var(--surface)', zIndex: 2 }}>
      <button className="btn icon sm" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={15} /></button>
      <span className="small">Page <b>{page}</b> / {doc.page_count}</span>
      <button className="btn icon sm" disabled={page >= doc.page_count} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={15} /></button>
      {candPages?.length > 0 && <span className="tiny muted">candidate: p.{candPages.join(', ')}</span>}
      <span className="spacer" />
      <button className="btn icon sm" onClick={() => setZoom(z => Math.max(0.3, z - 0.1))} aria-label="Zoom out"><ZoomOut size={15} /></button>
      <button className="btn icon sm" onClick={() => setZoom(z => Math.min(1.6, z + 0.1))} aria-label="Zoom in"><ZoomIn size={15} /></button>
      <a className="btn sm" href={fileUrl(`/cases/${caseId}/documents/${doc.id}/file`) + `#page=${page}`} target="_blank" rel="noreferrer" title="Open the original PDF"><ExternalLink size={14} /></a>
    </div>
    {text && <div className="tiny muted" style={{ padding: '6px 10px' }}>{boxes.length?"Highlighted":"Source text"} · “{text}” {loaded && !boxes.length && <Badge tone="warn">exact text not located on the image — see Extracted text</Badge>}</div>}
    {imageError&&<Alert tone="warn">Page preview unavailable. Open the original PDF above or switch to Extracted text.</Alert>}
    <div ref={ref} style={{ overflow: 'auto', textAlign: 'center', background: 'var(--surface-3)', minHeight: 300 }}>
      <div className="page-view" style={{ transformOrigin: 'top left' }}>
        <img onError={()=>failedImage(true)} src={fileUrl(`/cases/${caseId}/documents/${doc.id}/pages/${page}.png`)} alt={`Page ${page} of ${doc.filename}`} style={{ width: nat * zoom }} onLoad={e => { setNat((e.target as HTMLImageElement).naturalWidth || 952); setLoaded(true) }} />
        {boxes.map((b, i) => <div key={i} className="hl" style={{ left: b.x * zoom, top: b.y * zoom, width: b.w * zoom, height: b.h * zoom }} />)}
      </div>
    </div>
  </div>
}

function TextViewer({ caseId, doc, page, text, cand, onSplit, setPage }: { caseId: number; doc: any; page: number; text?: string; cand: any; onSplit: (ids: any[]) => void; setPage: (p: number) => void }) {
  const [pages, setPages] = useState<any[] | null>(null)
  const toast = useToast()
  const [problem,setProblem]=useState('')
  useEffect(()=>{
    let live=true; setPages(null);setProblem('')
    api.get('/cases/'+caseId+'/documents/'+doc.id+'/pages').then(data=>{if(live)setPages(data)}).catch(e=>{if(live)setProblem(e.message)})
    return ()=>{live=false}
  },[caseId, doc.id])
  if(problem||pages?.length===0)return <Alert tone="warn">{problem||'No extracted text. Open the original page.'}</Alert>
  const candLines = new Map<string, number>((cand.lines || []).map((l: any, i: number) => [`${l.page}:${l.line}`, i]))
  if (!pages) return <div style={{ padding: 12 }}><Spinner /></div>
  const p = pages.find(x => x.page === page) || pages[0]
  return <div>
    <div className="row" style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>{pages.map(x => <button key={x.page} className={cx('chip', x.page === p.page && 'on')} onClick={() => setPage(x.page)}>p.{x.page}</button>)}</div>
    <div className="tiny muted" style={{ padding: '6px 10px' }}>{p.method}{p.confidence != null && ` · OCR confidence ${p.confidence}% — verify against the page image`} · Lines in this candidate's record are marked; use ✂ to split a wrongly combined record.</div>
    <div className="lines">{p.text.split('\n').map((l: string, i: number) => {
      const key = `${p.page}:${i + 1}`
      const inRec = candLines.has(key)
      const hit = text && l.trim() && text.includes(l.trim())
      return <div key={i} className={cx(hit && 'hit')} style={inRec && !hit ? { borderLeftColor: 'var(--info)' } : undefined}>
        <span className="ln">{i + 1}</span><span style={{ flex: 1 }}>{l || ' '}</span>
        {inRec && (candLines.get(key) as number) > 0 && <button className="btn ghost icon" style={{ minHeight: 18, padding: 1 }} title="Split the candidate record before this line" aria-label="Split here"
          onClick={async () => { if (!confirm('Split this candidate into two records at this line? The original is preserved as superseded.')) return; try { onSplit(await api.post(`/cases/${caseId}/candidates/${cand.id}/split`, { at_line: candLines.get(key) })); toast('Record split', 'ok') } catch (e: any) { toast(e.message, 'bad') } }}><Scissors size={11} /></button>}
      </div>
    })}</div>
  </div>
}

function SourcesTab({ caseId, c, cand, findings, onChanged }: { caseId: number; c: any; cand: any; findings: any[]; onChanged: () => void }) {
  const [consent, setConsent] = useState(false)
  const [job, setJob] = useState<any>(null)
  const [links, setLinks] = useState<any[] | null>(null)
  const toast = useToast()
  const { meta } = useApp()
  return <div style={{ padding: 12 }} className="col">
    <div className="row"><button className="btn primary sm" onClick={() => setConsent(true)}><Globe size={14} />Run public-source research</button>
      <button className="btn sm" onClick={async () => setLinks(await api.get(`/research/links?name=${encodeURIComponent(cand.name)}`))}><Search size={14} />Manual search links</button></div>
    {job && <JobPanel job={job} onCancel={() => api.post(`/jobs/${job.id}/cancel`)} />}
    {links && <details className="section" open><summary>Manual browser searches (not automatic integrations)</summary><div className="inner col" style={{ gap: 4 }}>
      {links.map((l, i) => <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className="small">{l.engine} — {l.topic} <ExternalLink size={11} /></a>)}</div></details>}
    {findings.length === 0 && <Empty title="No external findings for this candidate">Research results and manually recorded evidence appear here.</Empty>}
    {Array.from(findings.reduce((m:Map<string,any[]>,f:any)=>{
       const key=f.url?JSON.stringify([f.url,f.title,f.extract,f.verification,f.is_simulated,f.analyst_comment,f.legal_stage]):String(f.id)
       m.set(key,[...(m.get(key)||[]),f]); return m
    },new Map<string,any[]>()).values()).map(rows=>{
      const cards=rows.map(f=><FindingCard key={f.id} f={f} caseId={caseId} verification={meta.verification} onChanged={onChanged}/>)
      return rows.length===1 ? cards[0] : <div key={rows[0].id}>{cards[0]}<details className="section"><summary>{rows.length-1} repeated captures of this source</summary>{cards.slice(1)}</details></div>
    })}
    {consent && <ConsentModal caseId={caseId} cands={[cand]} subjectType={c.subject_type} onClose={() => setConsent(false)} onStarted={async j => {
      setConsent(false); setJob(j); const done = await waitJob(j.id, setJob); onChanged(); if (done.status === 'completed') toast('Research finished — results are unverified leads', 'ok')
    }} />}
  </div>
}

export function FindingCard({ f, caseId, verification, onChanged, showCandidate }: { f: any; caseId: number; verification: string[]; onChanged: () => void; showCandidate?: string }) {
  const [comment, setComment] = useState(f.analyst_comment || '')
  const toast = useToast()
  const save = async (b: any) => { try { await api.patch(`/cases/${caseId}/findings/${f.id}`, b); onChanged(); toast('Evidence updated', 'ok') } catch (e: any) { toast(e.message, 'bad') } }
  return <div className="card" style={{ padding: '10px 12px' }}>
    <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="row">{f.is_simulated && <Badge tone="purple">SIMULATED</Badge>}<b style={{ overflowWrap: 'anywhere' }}>{f.title}</b></div>
        <div className="tiny muted">{f.publisher || f.source} · {f.published_at ? `${f.date_type || 'date'}: ${f.published_at}` : 'date not provided'} · retrieved {fmtDate(f.retrieved_at)}{showCandidate && ` · ${showCandidate}`}</div>
      </div>
      {f.url && <a className="btn sm" href={f.url} target="_blank" rel="noopener noreferrer" title={f.url}><ExternalLink size={13} />Open</a>}
    </div>
    {f.extract && <p className="small" style={{ margin: '6px 0' }}>{f.extract}</p>}
    <div className="row" style={{ gap: 5 }}>
      <Badge tone={VERIF_TONE[f.verification]}>{f.verification}</Badge>{f.legal_stage && <Badge tone="info">Keyword hint: {f.legal_stage}</Badge>}
      {(f.topic || []).map((t: string) => <Badge key={t} tone="outline">{t}</Badge>)}{f.relevance && <Badge tone="outline">{f.relevance}</Badge>}
      {f.query && <span className="tiny muted mono">q: {f.query}</span>}
    </div>
    <div className="row nowrap" style={{ marginTop: 8 }}>
      <select className="input" style={{ maxWidth: 230 }} value={f.verification} onChange={e => save({ verification: e.target.value })} aria-label="Verification status">{verification.map(v => <option key={v}>{v}</option>)}</select>
      <input className="input" placeholder="Analyst comment (relevance, identity evidence, legal outcome)" value={comment} onChange={e => setComment(e.target.value)} />
      <button className="btn sm" disabled={comment === (f.analyst_comment || '')} onClick={() => save({ analyst_comment: comment })}>Save</button>
    </div>
    {f.provenance?.length > 1 && <div className="tiny muted" style={{ marginTop: 4 }}>Also returned by: {f.provenance.slice(1).map((p: any) => p.source).join(', ')}</div>}
  </div>
}

export function ConsentModal({ caseId, cands, subjectType, onClose, onStarted, defaultCategories }: { caseId: number; cands: any[]; subjectType: string; onClose: () => void; onStarted: (j: any) => void; defaultCategories?: string[] }) {
  const [cat, setCat] = useState<any>(null)
  const [srcs, setSrcs] = useState<string[]>([])
  const [ok, setOk] = useState(false)
  const toast = useToast()
  const disclose = useDisclose()
  useEffect(() => { api.get('/research/catalogue').then(x => { setCat(x); setSrcs(x.sources.filter((s: any) => s.enabled && (!defaultCategories || defaultCategories.includes(s.category))).map((s: any) => s.name)) }) }, [])
  return <Modal title="Confirm external data transfer" wide onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button>
    <button className="btn primary" disabled={!ok || !srcs.length} onClick={async () => { try { const ids = cands.map(k => k.id); const did = await disclose('research', caseId, { candidate_ids: ids, sources: srcs }); if (!did) return; onStarted(await api.post(`/cases/${caseId}/research`, { candidate_ids: ids, sources: srcs, disclosure_id: did })) } catch (e: any) { toast(e.message, 'bad') } }}>Review what is sent…</button></>}>
    {!cat ? <Spinner /> : <div className="col">
      <Alert tone="warn" title="What will be sent:">only the candidate name(s) {cands.map(k => `“${k.name}”`).join(', ')} and simple variations, to the sources selected below. No customer profile data, report text or case identifiers are sent.</Alert>
      <div className="grid g2">{cat.sources.map((s: any) => <label key={s.name} className="check" title={s.description}>
        <input type="checkbox" checked={srcs.includes(s.name)} disabled={s.requires_key && !s.has_key} onChange={e => setSrcs(e.target.checked ? [...srcs, s.name] : srcs.filter(x => x !== s.name))} />
        <span className="small"><b>{s.name}</b> <span className="muted">· {s.category}{s.requires_key && (s.has_key ? ' · key stored' : ' · needs key (API Management)')}{s.paid_possible && ' · may incur cost'}</span></span></label>)}</div>
      {subjectType === 'corporate' && <span className="tiny muted">PEP/RCA sources are skipped automatically for corporate cases; GLEIF runs only for corporate cases.</span>}
      <label className="check"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} /><span>I confirm this external search is authorised for this investigation and permitted under our data-protection rules.</span></label>
      <span className="tiny muted">Results are unverified leads (“Search snippet only”) until you open and verify the original source. Rate limits are respected; failed sources are reported, never treated as “no results”.</span>
    </div>}
  </Modal>
}

function SupervisorReview({ caseId, cand, onDone }: { caseId: number; cand: any; onDone: (k: any) => void }) {
  const [sups, setSups] = useState<any[]>([])
  const [f, setF] = useState({ supervisor: '', pin: '', comment: '' })
  const toast = useToast()
  useEffect(() => { api.get('/four-eyes').then(x => { setSups(x.supervisors); setF(v => ({ ...v, supervisor: x.supervisors[0]?.name || '' })) }) }, [])
  const send = async (outcome: string) => {
    try { onDone(await api.post(`/cases/${caseId}/decisions/${cand.decision.id}/review`, { ...f, outcome })); toast(`Supervisor review recorded: ${outcome}`, 'ok') }
    catch (e: any) { toast(e.message, 'bad') }
  }
  return <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', background: 'var(--info-bg)' }} className="col">
    <div className="row"><ShieldCheck size={16} /><b>Supervisor approval required</b><span className="small muted">“{cand.decision.label}” by {cand.decision.analyst}. A different, authorised person must approve or return it.</span></div>
    <div className="row nowrap">
      <select className="input" style={{ maxWidth: 200 }} value={f.supervisor} onChange={e => setF({ ...f, supervisor: e.target.value })} aria-label="Supervisor">{sups.map(x => <option key={x.name}>{x.name}</option>)}</select>
      <input className="input" type="password" placeholder="Supervisor PIN" style={{ maxWidth: 160 }} value={f.pin} onChange={e => setF({ ...f, pin: e.target.value })} autoComplete="off" />
      <input className="input" placeholder="Comment (required when returning)" value={f.comment} onChange={e => setF({ ...f, comment: e.target.value })} />
      <button className="btn primary" disabled={!f.pin} onClick={() => send('Approved')}>Approve</button>
      <button className="btn danger" disabled={!f.pin} onClick={() => send('Returned to analyst')}>Return</button>
    </div>
  </div>
}


const ORDER = ['incorrect', 'conflict', 'overstated', 'incomplete', 'clarified', 'confirmed']
const VERDICT_TONE: Record<string, string> = { confirmed: 'ok', overstated: 'warn', incorrect: 'bad', incomplete: 'warn', clarified: 'info', conflict: 'bad' }

function ProviderCheck({ caseId, cand, onEvidence, onChanged }: { caseId: number; cand: any; onEvidence: (d?: number, p?: number, t?: string) => void; onChanged: (k: any) => void }) {
  const pc = cand.assessment.provider_check
  const toast = useToast()
  const disclose = useDisclose()
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const urls = (cand.attributes.urls || []).map((u: any) => u.value).filter((u: string) => u.startsWith('http') && !u.includes('worldcompliance.com/metawatch'))
  const run = async () => {
    setAsk(false)
    const did = await disclose('source_ages', caseId, { candidate_id: cand.id }); if (!did) return
    setBusy(true)
    try {
      const r = await api.post(`/cases/${caseId}/candidates/${cand.id}/source-ages`, { disclosure_id: did })
      const found = r.results.filter((x: any) => x.ages?.length).length
      toast(found ? `Age found in ${found} source article(s)` : 'No age stated in the reachable source articles', found ? 'ok' : 'info')
      onChanged(r.candidate)
    } catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) }
  }
  const checks = cand.source_age_checks || []
  return <details className="section" open style={{ marginBottom: 12 }}>
    <summary><ShieldCheck size={15} />Provider result check — {pc.provider}
      <span className="spacer" />{pc.needs_review ? <Badge tone={pc.counts.incorrect ? 'bad' : 'warn'}>{pc.counts.incorrect ? 'Provider result contradicted' : 'Provider result overstated'}</Badge> : <Badge tone="ok">Consistent</Badge>}</summary>
    <div className="inner">
      <div className="small" style={{ marginBottom: 8 }}><b>{pc.headline}.</b> <span className="muted">Each mark, score or age printed by the provider is re-checked against the values printed next to it.</span></div>
      <div className="col" style={{ gap: 6 }}>{[...pc.items].sort((x: any, y: any) => ORDER.indexOf(x.verdict) - ORDER.indexOf(y.verdict)).map((it: any, i: number) =>
        <div key={i} style={{ border: '1px solid var(--border)', borderLeft: `3px solid var(--${VERDICT_TONE[it.verdict] === 'info' ? 'border' : VERDICT_TONE[it.verdict]})`, borderRadius: 8, padding: '7px 10px', background: 'var(--surface)' }}>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}><b className="small">{it.field}</b>{it.provider !== pc.provider && <span className="tiny muted">{it.provider}</span>}
            <Badge tone={VERDICT_TONE[it.verdict]}>{it.label}</Badge><span className="spacer" />
            {it.url ? <a className="tiny" href={it.url} target="_blank" rel="noreferrer noopener">open article</a>
              : it.page ? <button className="pg" onClick={() => onEvidence(cand.document_id, it.page)}>p.{it.page}</button> : null}</div>
          <div className="tiny mono muted" style={{ margin: '3px 0', wordBreak: 'break-word' }}>Provider shows: {it.provider_says}</div>
          <div className="small">{it.finding}</div>
        </div>)}</div>
      {urls.length > 0 && <div className="row" style={{ marginTop: 10 }}>
        <button className="btn sm" disabled={busy} onClick={() => setAsk(true)}>{busy ? <Spinner /> : null}Check ages in the source articles ({Math.min(urls.length, 6)})</button>
        <span className="tiny muted">News reports often give the person’s age (“Name, 24,”). With the article date this gives a birth period to compare with your customer.</span>
      </div>}
      {checks.length > 0 && <div className="col" style={{ marginTop: 8, gap: 4 }}>{checks.map((x: any, i: number) => <div key={i} className="tiny">
        <Badge tone={x.ages?.length ? 'info' : x.status === 'not reachable' ? 'bad' : ''}>{x.status}</Badge> <a href={x.final_url || x.url} target="_blank" rel="noreferrer noopener">{(x.final_url || x.url).replace(/^https?:\/\//, '').slice(0, 80)}</a>
        {x.published && <span className="muted"> · published {x.published}</span>}{x.error && <span className="muted"> · {x.error}</span>}</div>)}</div>}
      {ask && <Modal title="Open the source articles?" onClose={() => setAsk(false)}
        footer={<><button className="btn" onClick={() => setAsk(false)}>Cancel</button><button className="btn primary" onClick={run}>Open and check</button></>}>
        <p className="small">The application will open these public links printed in the screening report and look for an age stated next to the listed person’s name. <b>No customer data is sent</b> — only the pages are downloaded.</p>
        <ul className="small">{urls.slice(0, 6).map((u: string) => <li key={u} className="mono" style={{ wordBreak: 'break-all' }}>{u}</li>)}</ul>
      </Modal>}
    </div>
  </details>
}
