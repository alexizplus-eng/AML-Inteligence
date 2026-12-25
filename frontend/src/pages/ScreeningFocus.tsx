import React, {useEffect, useRef, useState} from 'react'
import {ArrowLeft, ChevronRight, FileText, Globe, UserSearch} from 'lucide-react'
import {go} from '../App'
import {api, waitJob} from '../api'
import {Alert, Badge, Spinner, useToast} from '../ui'
import {useDisclose} from '../disclosure'
import {IdentityFiles} from './IdentityReview'
import {GroupReview} from './GroupReview'
import './screening.css'

const views = [
  ['review','Review first','Check the evidence before confirming a match.'],
  ['sensitive','Risk flags','Check priority alerts first. Verify the listing, the dates and whether a role belongs to the person or a relative.'],
  ['differences','Differences','A different parent name or a single conflicting detail cannot clear a record on its own. Check the original.'],
  ['evidence','Name only','These names have no corroborating identifier. Request evidence for a group or compare a record.'],
  ['confirmed','Positive matches','Identity confirmed through the review process.'],
  ['excluded','Excluded','Open the record to check the decision or reopen it.'],
]
const countryViews = [
  ['main','Review first','Shared countries, worldwide priority alerts, supporting identity evidence and cases requiring closer review.'],
  ['unclear','Country unclear','No reliable country comparison. Check the original or complete the customer profile. These records remain open.'],
  ['other','Other countries','Different reported countries. Check additional citizenships, past addresses and cross-border activity. These records remain open.'],
  ...views.slice(4),
]
const focus = (k:any) => k.resolution.focus
const label = (k:any) => {
  const x = k.resolution
  if(k.review.complete) return x.code==='positive'?'Positive Match':x.code==='auto'?'Auto-excluded':'Excluded'
  if(k.decision?.review_status==='Awaiting supervisor approval') return 'Awaiting approval'
  if(x.focus.priority) return 'Priority alert'
  if(x.code==='potential') return 'Possible Match'
  if(x.focus.links?.length) return 'Web lead'
  if(x.focus.chronology) return 'Check dates'
  if(x.focus.parent) return 'Check parent'
  if(x.focus.bucket==='sensitive') return 'Check role'
  return x.conflicts.length?'Details differ':'Needs evidence'
}

export function ScreeningFocus({c,pick,refresh,full,afterUpload}:any){
  const [dialog,setDialog]=useState('')
  const [busy,wait]=useState('')
  const [issue,warn]=useState('')
  const [choice,choose]=useState('')
  const [filter,search]=useState('')
  const [limit,more]=useState(25)
  const disclose=useDisclose(),toast=useToast()
  const started=useRef(false)
  const web=c.resolution.report_search||{}, profile=c.profile, closed=c.status==='Closed'
  const rows:any[]=c.candidates
  const [useCountry,setCountry]=useState(true)
  const countries=rows[0]?focus(rows[0]).country?.customer:''
  const byCountry=useCountry&&!!countries
  const checks=new Set(c.documents.filter((d:any)=>d.ocr_pages?.length||d.injection?.length||
    d.consistency?.some((v:any)=>v.level==='bad')||
    d.warnings?.some((w:string)=>/missing|states |unreadable|not checked|differ|boundaries|no (embedded )?text|multiple profile|not be separated|extraction error/i.test(w))).map((d:any)=>d.id))
  const open=rows.filter(k=>!k.review.complete).length
  const priority=rows.filter(k=>focus(k).priority&&!k.review.complete).length
  const groupOf=(k:any)=>!byCountry||k.review.complete?focus(k).bucket:
    (checks.has(k.document_id)||focus(k).links?.length?'main':focus(k).country?.route||'main')
  const contains=(k:any,b:string)=>b==='alerts'?focus(k).priority&&!k.review.complete:groupOf(k)===b
  const count=(b:string)=>rows.filter(k=>contains(k,b)).length
  const navigation=[...(byCountry?countryViews:views)]
  if(choice==='alerts'&&priority)navigation.push(['alerts','Priority alerts','Worldwide priority alerts, including sanctions and terrorism, regardless of country.'])
  const selected=navigation.some(([b])=>choice===b)?choice:
    byCountry&&open?'main':navigation.find(([b])=>count(b))?.[0]||navigation[0][0]
  const bucket=navigation.find(([b])=>b===selected)!
  const records=rows.filter(k=>contains(k,selected)&&
    [k.name,k.seq,k.document_name,focus(k).reason,focus(k).country?.summary,...(k.attributes.reference_id||[]).map((v:any)=>v.value)]
       .join(' ').toLowerCase().includes(filter.trim().toLowerCase()))
    .sort((a,b)=>Number(focus(b).priority)-Number(focus(a).priority)||b.resolution.grade-a.resolution.grade||Number(!!focus(b).links)-Number(!!focus(a).links)||a.seq-b.seq)
  const groups=new Map<string,any[]>()
  for(const k of records){
    // These are expandable display groups only. No identity or decision is shared.
    const group=['evidence','sensitive','differences','other','unclear','main','alerts'].includes(selected)&&!k.draft&&!k.decision&&!k.finding_count&&!k.warnings?.length&&k.resolution.code!=='potential'&&(!byCountry||!focus(k).priority)
    const key=group?JSON.stringify([k.name.toLowerCase(),focus(k).priority,k.triage.reason?.value,k.triage.risk_line?.text,focus(k).reason,focus(k).country?.summary,
      focus(k).country?.sources.map((s:any)=>[s.label,s.value]),k.document_id,label(k)]):'id'+k.id
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push(k)
  }
  const action=async(kind:string)=>{
    if(busy||closed)return
    warn('')
    try{
      if(kind==='web'){
        wait('Preparing the search terms…')
        const params={token:web.token}
        const consent=await disclose('report_research',c.id,params)
        if(!consent)return
        wait('Starting Google checks…')
        const job=await api.post('/cases/'+c.id+'/report-research',{...params,disclosure_id:consent})
        const done=await waitJob(job.id,j=>wait(j.message||'Checking public sources…'))
        if(done.status!=='completed'||done.result?.error)warn(done.result?.error||done.error||'Search incomplete. Review sources and try again.')
        else toast(done.result.leads+' web leads saved. Check original sources.','ok')
      }else{
        wait('Comparing the report with verified details…')
        const r=await api.post('/cases/'+c.id+'/resolution/run',{})
        toast(r.checked+' checked · '+r.automatic+' automatic decisions · '+r.awaiting+' awaiting approval','ok')
        if(r.blockers?.length)warn(r.blockers.join(' '))
      }
    }catch(e:any){warn(e.message)}
    finally{wait('');await refresh()}
  }
  useEffect(()=>{
    if(afterUpload&&web.token&&!closed&&!started.current&&c.resolution.ask&&history.state?.reportPrompt!==web.token){
      started.current=true
      history.replaceState({...history.state,reportPrompt:web.token},'')
      void action('web')
    }
  },[afterUpload,web.token])
  const close=()=>setDialog('')
  const finished=async(msg?:string)=>{close();if(msg)toast(msg,'ok');await refresh();choose('')}
  const row=(k:any)=><div className="screen-line" key={k.id}>
    <div><strong>{k.name}</strong><div className="muted small">#{k.seq} · {k.document_name||'Manual entry'} {k.pages?.length?' · p. '+k.pages.join(', '):''}</div></div>
    <div><Badge tone={k.review.complete?'info':focus(k).priority?'bad':k.resolution.code==='potential'?'warn':'muted'}>{label(k)}</Badge>
      <p>{k.review.complete?k.decision?.rationale:focus(k).reason}</p>
      {focus(k).country?.summary&&<small>{focus(k).country.summary}</small>}
      {focus(k).links?.map((link:any)=><a className="screen-source" key={link.id} target="_blank" rel="noopener noreferrer" href={link.url}>Unverified · {link.title}</a>)}</div>
    <button className="btn sm" onClick={()=>pick(k)}>Compare <ChevronRight size={14}/></button>
  </div>
  return <div className="screen-focus"><div className="screen-inner">
    <div className="row"><button className="btn sm" onClick={()=>go('case/'+c.id)}><ArrowLeft size={15}/>Case</button>
      <span className="muted small">{c.ref}</span><span className="spacer"/>
      <button className="btn ghost sm" onClick={()=>go('analysis/'+c.id)}><FileText size={16}/>Reports</button>
      <button className="btn sm" onClick={full}>All review tools</button></div>
    <section className="screen-title"><div><h1>{profile.full_name}</h1>
      <p className="muted">{[profile.dob,profile.nationalities,profile.father_name&&'Father · '+profile.father_name,profile.mother_name&&'Mother · '+profile.mother_name].filter(Boolean).join('   /   ')||'Add identifying details for a stronger comparison.'}</p>
      <p><b>{rows.length}</b> records · <b>{open}</b> open · <b>{c.resolution.counts.auto||0}</b> automatically excluded</p></div>
      {!closed&&<div className="row"><button className="btn" disabled={!!busy} onClick={()=>setDialog('id')}>Check ID document</button>
        <button className="btn primary" disabled={!!busy} onClick={()=>action('local')}><UserSearch size={16}/>Recheck case</button></div>}</section>
    {c.documents.some((d:any)=>d.warnings?.length||d.injection?.length)&&<Alert tone="warn">Some report pages need verification. <button className="btn sm" onClick={()=>go('analysis/'+c.id)}>Check reports</button></Alert>}
    {countries&&<label className="row small"><input type="checkbox" checked={byCountry} onChange={e=>{setCountry(e.target.checked);choose('');search('');more(25)}}/> Country focus · {countries}</label>}
    {priority>0&&selected!=='alerts'&&<Alert tone="warn">{priority} worldwide priority {priority===1?'alert needs':'alerts need'} attention. <button className="btn sm" onClick={()=>{choose('alerts');search('');more(25)}}>Check alerts</button></Alert>}
    <section className="card screen-search"><Globe size={19}/><div>
      <b>Google search</b> {web.leads>0&&<button className="btn sm" onClick={()=>go('evidence/'+c.id)}>{web.leads} unverified leads · {web.linked} linked records</button>}
      <div className="small muted">{web.stale?'The case changed or the search expired. ':web.interrupted?'The previous check is incomplete. ':''}
        {web.reason||((web.pending||0)+' distinct queries remaining. Review the search terms before sending.')}
        {web.skipped>0?' '+web.skipped+' records could not be searched.':''} {web.checked_at&&!web.leads&&!web.stale?'No leads recorded. This does not clear a record.':''}</div>
      {web.error&&<div>{web.error}</div>}</div>
      {web.token?<button className="btn sm" disabled={!!busy} onClick={()=>action('web')}>Check Google ({web.batch_size})</button>:
        web.reason?.includes('Serper')?<button className="btn sm" onClick={()=>go('api')}>API management</button>:null}
    </section>
    {busy&&<div role="status"><Spinner/> {busy}</div>}
    {issue&&<Alert tone="warn">{issue}</Alert>}
    <section className="screen-work">
      <nav aria-label="Screening groups">{navigation.map(([key,title])=>
        <button key={key} aria-pressed={selected===key} onClick={()=>{choose(key);search('');more(25)}}>{title}<b>{count(key)}</b></button>)}</nav>
      <div className="card screen-list">
        <div className="screen-tools"><div className="row"><h2>{bucket[1]}</h2><span className="spacer"/>
          {!closed&&rows.some(k=>k.triage.action)&&<button className="btn sm" onClick={()=>setDialog('group')}>Review a group</button>}</div>
          <p className="muted small">{bucket[2]}</p>
          {count(selected)>6&&<input className="input" type="search" aria-label="Filter this group" placeholder="Find name, record number or reason" value={filter} onChange={e=>{search(e.target.value);more(25)}}/>}
        </div>
        {Array.from(groups.entries()).slice(0,limit).map(([key,items])=>items.length===1?row(items[0]):
          <details className="screen-cluster" key={key}><summary>{focus(items[0]).priority&&<Badge tone="bad">Priority alert</Badge>} <strong>{items[0].name} · {items.length} records</strong><p>{focus(items[0]).reason}</p><small>{focus(items[0]).country?.summary} Expand to check each source separately</small></summary>{items.map(row)}</details>)}
        {!groups.size&&<p className="screen-tools">{filter?'Nothing matches this filter.':open?'No records here. Other checks remain open.':'No records in this group.'}</p>}
        {limit<groups.size&&<button className="btn" onClick={()=>more(limit+25)}>Show more ({groups.size-limit} left)</button>}
      </div>
    </section>
    {dialog==='id'&&<IdentityFiles c={c} close={()=>finished()} changed={()=>finished()}/>}
    {dialog==='group'&&<GroupReview c={c} onDone={finished} onClose={close} onPick={pick}/>}
  </div></div>
}
