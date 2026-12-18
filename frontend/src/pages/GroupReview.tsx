import React, { useState } from 'react'
import { api, download } from '../api'
import { Alert, Badge, Modal } from '../ui'

const actions:any = {
  request: ['Request evidence', 'Record one follow-up for the selected records. They stay open and no message is sent.'],
  reuse: ['Previous exclusions', 'Check that each earlier exclusion still applies. Select only records you have verified.'],
  verify_dob: ['Verify different birth dates', 'Select only records you can exclude using the original dates and independent evidence. A different birth date alone is inconclusive.'],
}
const details:any = {
  full:'Only the full name or alias agrees. A matching identifier is still needed.',
  partial:'Some parts of the name agree. Check additional names and identifiers together.',
  priority:'These records contain sensitive terms or research findings. Check them individually before deciding.',
  different:'The evidence contains differences that need investigation.',
  other:'The reported names need further verification.'
}

export function GroupReview({c,onDone,onClose,onPick}:any) {
  const available = c.candidates.filter((k:any)=>k.triage.action)
  const count = (a:string)=>available.filter((k:any)=>k.triage.action===a).length
  const [action,choose] = useState(count('reuse')?'reuse':count('verify_dob')?'verify_dob':'request')
  const [code,group] = useState('')
  const [selected,select] = useState<number[]>([])
  const [note,write] = useState('')
  const [source,cite] = useState('')
  const [confirm,check] = useState(false)
  const [busy,wait] = useState(false)
  const [error,issue] = useState('')
  const candidates = available.filter((k:any)=>k.triage.action===action)
  const groups = Array.from(new Set<string>(candidates.map((k:any)=>k.triage.code)))
    .sort((a,b)=>candidates.filter((k:any)=>k.triage.code===b).length-candidates.filter((k:any)=>k.triage.code===a).length)
  const active = code || groups[0]
  const batch = action==='request'?candidates.filter((k:any)=>k.triage.code===active):candidates
  const reset = ()=>{select([]);write('');check(false);cite('');issue('')}
  const submit = async()=>{
    if(busy)return
    wait(true);issue('')
    try {
      const r=await api.post('/cases/'+c.id+'/group-review',{ids:selected,snapshot:c.triage.snapshot,action,rationale:note,source,confirm})
      await onDone((action==='request'?r.count+' follow-ups recorded. All remain open.':r.excluded+' excluded.')+(r.awaiting?' '+r.awaiting+' awaiting supervisor review.':''))
    } catch(e:any) {issue(e.message)} finally { wait(false) }
  }
  return <Modal wide title="Review a group" onClose={()=>{if(!busy)onClose()}}>
    {!available.length?<p>No group actions available. Open a record to review new evidence, existing decisions or drafts.</p>:
    <fieldset className="decision-form col" disabled={busy}>
      <div className="row">{['reuse','verify_dob','request'].filter(a=>count(a)).map(a=>
        <button key={a} className={'btn sm '+(action===a?'primary':'')} onClick={()=>{choose(a);group('');reset()}}>{actions[a][0]} ({count(a)})</button>)}</div>
      {action==='request'&&<label className="col">Which records need evidence?
        <select className="input" value={active} onChange={e=>{group(e.target.value);reset()}}>{groups.map(g=>{
          const rows=candidates.filter((k:any)=>k.triage.code===g)
          return <option key={g} value={g}>{rows[0].triage.title} ({rows.length})</option>
        })}</select></label>}
      <div className="small">{action==='request'&&details[active]} {actions[action][1]}</div>
      <div className="row"><b>{selected.length} of {batch.length} selected</b><span className="spacer"/>
        {action==='request'&&<button className="btn sm" onClick={()=>{select(batch.map((k:any)=>k.id));check(false)}}>Select group</button>}
        <button className="btn sm" onClick={()=>{select([]);check(false)}}>Deselect all</button></div>
      <div className="batch-table"><table className="tbl"><thead><tr><th>Include</th><th>Record</th><th>Source</th><th>{action==='reuse'?'Previous rationale':action==='verify_dob'?'Birth dates':'Listing details'}</th></tr></thead>
        <tbody>{batch.map((k:any)=><tr key={k.id}><td><input aria-label={'Include record '+k.seq} type="checkbox" checked={selected.includes(k.id)}
          onChange={e=>{select(e.target.checked?[...selected,k.id]:selected.filter(i=>i!==k.id));check(false)}}/></td>
          <td><button className="pg" onClick={()=>onPick(k)}>#{k.seq} {k.name}</button>{k.triage.sensitive&&<Badge tone="warn">Priority</Badge>}</td>
          <td>{k.document_name||'Manual'} {k.pages?.length?'p. '+k.pages.join(', '):''}<br/>{k.attributes.reference_id?.[0]?.value}</td>
          <td>{action==='reuse'?<>{k.prior_clearance.case_ref} · {k.prior_clearance.rationale}</>:action==='verify_dob'?<>Customer {c.profile.dob} · Listed {k.attributes.dob[0].value}<br/>{k.attributes.dob[0].evidence}</>:k.attributes.reason_listed?.[0]?.value||k.triage.title}</td></tr>)}</tbody></table></div>
      {action==='verify_dob'&&<label>Independent evidence reference<input className="input" value={source} maxLength={500} onChange={e=>{cite(e.target.value);check(false)}} placeholder="Document name and relevant pages"/></label>}
      <label>{action==='request'?'What evidence is needed and who will obtain it?':'What rules out this customer for every selected record?'}
        <textarea className="input" value={note} rows={2} maxLength={4000} onChange={e=>{write(e.target.value);check(false)}} placeholder="Enter at least 20 characters"/></label>
      <label className="check"><input type="checkbox" checked={confirm} onChange={e=>check(e.target.checked)}/>{action==='request'?'I confirm this follow-up applies to every selected record.':'I verified the evidence for each selected person and confirm these exclusions.'}</label>
      {error&&<Alert tone="bad">{error}</Alert>}
      <div className="row"><span className="muted small">Normal approval rules apply to each record.</span><span className="spacer"/>
       <button className="btn primary" disabled={!selected.length||!confirm||note.trim().length<20||(action==='verify_dob'&&source.trim().length<8)} onClick={submit}>{busy?'Saving…':(action==='request'?'Record follow-up':'Submit exclusions')+' ('+selected.length+')'}</button></div>
    </fieldset>}
  </Modal>
}

export function BirthEvidence({c,onDone,onClose}:any) {
  const [csv,read] = useState('')
  const [preview,set] = useState<any>()
  const [busy,wait] = useState(false)
  const [error,issue] = useState('')
  const url='/cases/'+c.id+'/birth-evidence'
  const upload = async(file?:File)=>{
    issue('');wait(true)
    try {
      if(file) {
        set(undefined)
        if(file.size>4000000) throw new Error('Choose a CSV smaller than 4 MB.')
        const content=await file.text()
        read(content)
        set(await api.post(url,{csv:content,snapshot:c.triage.snapshot}))
      } else {
        const r=await api.post(url,{csv,snapshot:c.triage.snapshot,token:preview.token,confirm:true})
        await onDone('Compared '+r.count+' verified dates. No final decisions were made.')
      }
    } catch(e:any) {issue(e.message)} finally {wait(false)}
  }
  return <Modal wide title="Check birth dates together" onClose={()=>{if(!busy)onClose()}}>
    <fieldset className="decision-form col" disabled={busy}>
    <p>Use a trusted source that gives the listed person’s date of birth. The template includes open records with a unique provider reference and no birth date. Keep the file in approved storage.</p>
    <div><button className="btn" onClick={()=>download(url,'AML_birth_evidence.csv').catch(e=>issue(e.message))}>Download CSV template</button></div>
    <p>Keep Record, Reference and Key unchanged. Fill in Birth_date as YYYY-MM-DD and Source with a document or page reference. Leave both blank for unknown dates. Save as UTF-8 CSV.</p>
    <label>Preview completed file<input type="file" className="input" accept=".csv" onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f);e.target.value=''}}/></label>
    {preview&&<><div className="batch-table"><table className="tbl"><thead><tr><th>Record</th><th>Birth date</th><th>Source</th><th>Comparison</th></tr></thead><tbody>
      {preview.rows.map((r:any)=><tr key={r.seq}><td>#{r.seq} {r.name}</td><td>{r.dob}</td><td>{r.source}</td><td>{r.status}</td></tr>)}</tbody></table></div>
      <div>Verify each date against the cited source. This saves the new evidence and reopens any affected follow-up for comparison.</div>
      <button className="btn primary" onClick={()=>upload()}>Confirm verified dates and recheck ({preview.rows.length})</button></>}
    {busy&&<div role="status">Checking records…</div>}
    {error&&<Alert tone="bad">{error}</Alert>}
    </fieldset>
  </Modal>
}
