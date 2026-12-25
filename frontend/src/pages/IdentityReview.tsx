import React,{useEffect,useState} from 'react'
import {api,waitJob,download} from '../api'
import {Alert,Badge,Card,Modal,Spinner,useToast} from '../ui'
import {go} from '../App'
import {useAuth,roleAtLeast} from '../auth'
import {useDisclose} from '../disclosure'

const docs=['National ID front','National ID back','National ID both sides','Passport','Residence permit','Government ID','Customer photo','Source photo']
const labels:any={full_name:'Legal name',dob:'Birth date',father_name:'Father’s name',mother_name:'Mother’s name',place_of_birth:'Birthplace',birth_country:'Birth country',nationalities:'Nationality',address:'Address',residence_country:'Residence country',number:'Document number',gender:'Gender',occupation:'Occupation'}
const language:any={eng:'English',ell:'Greek',hin:'Hindi',urd:'Urdu',ara:'Arabic',rus:'Russian',fra:'French',deu:'German',spa:'Spanish',ben:'Bengali',chi_sim:'Chinese','eng+hin':'English and Hindi','eng+urd':'English and Urdu','eng+ara':'English and Arabic'}
const at=(s:string)=>new Date(s).toLocaleString()
const base=(c:any)=>'/cases/'+c.id
const explain=(r:any)=>r.checked+' records checked. '+r.automatic+' automatically excluded. '+r.awaiting+' awaiting approval.'+(r.reopened?' '+r.reopened+' reopened.':'')

function SecureImage({url,alt}:any){
  const [src,set]=useState('')
  const [err,error]=useState('')
  useEffect(()=>{
    let live=true,link=''
    set('');error('')
    api.raw(url).then(r=>r.blob()).then(blob=>{if(live){link=URL.createObjectURL(blob);set(link)}}).catch(e=>{if(live)error(e.message)})
    return ()=>{live=false;if(link)URL.revokeObjectURL(link)}
  },[url])
  return err?<Alert tone="warn">{err}</Alert>:src?<img src={src} style={{width:'100%',maxHeight:280,objectFit:'contain'}} alt={alt}/>:<Spinner/>
}

export function IdentityFiles({c,close,changed,initial}:any){
  const [files,list]=useState<any[]>([])
  const [kind,pick]=useState('National ID front')
  const [lang,setLang]=useState('eng')
  const [url,setUrl]=useState('')
  const [kid,select]=useState(initial||'')
  const [busy,wait]=useState(false)
  const [error,issue]=useState('')
  const [focus,show]=useState<number>()
  const [used,useFiles]=useState<number[]>([])
  const [values,set]=useState<any>({})
  const [selected,tick]=useState<string[]>([])
  const [type,chooseType]=useState('National ID')
  const [confirm,verify]=useState(false)
  const path=base(c)+'/identity'
  const load=()=>api.get(path).then(x=>list(x)).catch(e=>issue(e.message))
  useEffect(()=>{void load()},[c.id])
  const active=files.find(f=>f.id===focus)
  const customer=files.find(f=>f.kind==='Customer photo')
  const photos=files.filter(f=>f.kind==='Source photo'&&(!initial||f.candidate_id===initial))
  const photo=kind.endsWith('photo')
  const open=(items:any[])=>{
    const v:any={}
    for(const f of items)for(const [k,rows] of Object.entries(f.fields) as [string,any[]][])if(!v[k])v[k]=rows[0].value
    set(v);tick([]);verify(false);useFiles(items.map(f=>f.id));show(items[0].id)
    chooseType(items[0].kind.startsWith('National ID')?'National ID':items[0].kind==='Government ID'?'Other':items[0].kind)
  }
  const upload=async(raw:FileList|null)=>{
    if(!raw?.length)return
    const arr=Array.from(raw)
    if(arr.length>(kind==='National ID both sides'?2:1)||arr.some(f=>f.size>12*1024*1024)){issue('Choose one file up to 12 MB, or up to two files for both sides.');return}
    const uploaded=[]
    issue('');wait(true)
    try{
      for(const f of arr){
        const body=new FormData()
        body.append('file',f);body.append('kind',kind);body.append('language',lang)
        if(kind==='Source photo'){body.append('source',url);body.append('candidate_id',kid)}
        uploaded.push(await api.post(path,body))
      }
      if(!photo)open(uploaded)
      else show(undefined)
    }catch(e:any){issue(e.message)}finally{await load();wait(false)}
  }
  const save=async()=>{
    issue('');wait(true)
    try{
      await api.post(path+'/apply',{confirm,assets:used,profile_key:c.resolution.profile_key,number_type:type,values:Object.fromEntries(selected.map(k=>[k,values[k]]))})
      changed()
    }catch(e:any){issue(e.message)}finally{wait(false)}
  }
  const readPdf=async(id:number)=>{
    try{
      const data=await api.raw(path+'/'+id+'/file')
      const href=URL.createObjectURL(await data.blob())
      const link=document.createElement('a');link.href=href;link.target='_blank';link.rel='noopener noreferrer';link.click()
      setTimeout(()=>URL.revokeObjectURL(href),120000)
    }catch(e:any){issue(e.message)}
  }
  return <Modal title={'Identity evidence · '+c.profile.full_name} wide onClose={()=>{if(!busy)close()}}>
    <fieldset className="decision-form col" disabled={busy}>
      {c.status!=='Closed'&&<>
        <div className="small">Optional. Use authorised documents only. Review every field against the original. Photos stay local and never change a score.</div>
        <div className="row"><label>Document<select className="input" value={kind} onChange={e=>pick(e.target.value)}>{docs.map(v=><option key={v}>{v}</option>)}</select></label>
        {!photo&&<label>OCR language<select className="input" value={lang} onChange={e=>setLang(e.target.value)}>{Object.entries(language).map(([v,n])=><option key={v} value={v}>{String(n)}</option>)}</select></label>}
        {kind==='Source photo'&&<><label>Listed person<select className="input" value={kid} onChange={e=>select(e.target.value)}><option value="">Select a record</option>{c.candidates.map((k:any)=><option key={k.id} value={k.id}>#{k.seq} {k.name}</option>)}</select></label>
        <label>Original photo link<input className="input" type="url" placeholder="https://" value={url} onChange={e=>setUrl(e.target.value)}/></label></>}
        <label className="file-pick">Add {kind==='National ID both sides'?'both sides':'file'}<input type="file" accept={photo?'image/png,image/jpeg,image/webp':'application/pdf,image/png,image/jpeg,image/webp'} multiple={kind==='National ID both sides'} disabled={kind==='Source photo'&&(!kid||!url)} onChange={e=>{void upload(e.target.files);e.target.value=''}}/></label></div>
        <span className="small muted">JPEG, PNG, WebP {photo?'':'or PDF · up to four pages '}· 12 MB per file. OCR needs a matching Windows or Tesseract language pack.</span>
      </>}
      {busy&&<div role="status"><Spinner/> Processing evidence locally…</div>}
      {error&&<Alert tone="bad">{error}</Alert>}
      <div className="row">{files.filter(f=>!f.kind.endsWith('photo')).map(f=><button key={f.id} className={'btn sm '+(used.includes(f.id)&&focus?'primary':'')} onClick={()=>open([f])}>{f.kind} · #{f.id}</button>)}</div>
      {active&&<>
        {files.filter(f=>used.includes(f.id)).map(f=><section key={f.id}>
          <div className="row"><b>{f.kind} · #{f.id}</b><span className="small muted">{f.methods.join(' · ')} · {at(f.at)}</span>
            {f.mime==='application/pdf'&&<button className="btn sm" onClick={()=>readPdf(f.id)}>View PDF</button>}</div>
          {f.mime!=='application/pdf'&&<SecureImage url={path+'/'+f.id+'/file'} alt={f.kind}/>}
          {f.notes.map((v:string)=><Alert key={v} tone="warn">{v}</Alert>)}
        </section>)}
        <div className="compare-wrap"><table className="tbl"><thead><tr><th>Use</th><th>Field</th><th>Current customer</th><th>Verified value</th></tr></thead><tbody>
          {Object.keys(labels).filter(k=>values[k]!==undefined).map(k=><tr key={k}>
            <td><input aria-label={'Use '+labels[k]} type="checkbox" checked={selected.includes(k)} onChange={e=>{tick(e.target.checked?[...selected,k]:selected.filter(v=>v!==k));verify(false)}}/></td>
            <td>{labels[k]}{k==='number'&&<select className="input" value={type} onChange={e=>{chooseType(e.target.value);verify(false)}}>{['Passport','National ID','Residence permit','Other'].map(t=><option key={t}>{t}</option>)}</select>}</td>
            <td>{k==='number'?c.profile.id_numbers?.map((x:any)=>x.type+' •••'+x.number.slice(-4)).join(', ')||'—':String(c.profile[k]||'—')}</td>
            <td><input className="input" aria-label={labels[k]} autoComplete="off" value={values[k]||''} onChange={e=>{set({...values,[k]:e.target.value});verify(false)}}/>
              {files.filter(f=>used.includes(f.id)).flatMap(f=>(f.fields[k]||[]).map((v:any)=><button key={f.id+v.value} className="pg" onClick={()=>{set({...values,[k]:v.value});verify(false)}}>#{f.id} {v.source} · {v.value}</button>))}
            </td></tr>)}</tbody></table></div>
        {c.status!=='Closed'&&<>
          <select className="input" aria-label="Add missing field" value="" onChange={e=>{if(e.target.value)set({...values,[e.target.value]:''})}}><option value="">Add a field from the original…</option>{Object.keys(labels).filter(k=>values[k]===undefined).map(k=><option key={k} value={k}>{labels[k]}</option>)}</select>
          <label className="check"><input type="checkbox" checked={confirm} onChange={e=>verify(e.target.checked)}/>I checked the selected fields against the original. Changes reopen previous decisions for review.</label>
          <button className="btn primary" disabled={!selected.length||!confirm} onClick={save}>Use verified fields and recheck ({selected.length})</button>
        </>}
      </>}
      {(customer||photos.length>0)&&<><h3>Visual comparison</h3><div className="grid g2">
        <div>Latest customer photo{customer?<SecureImage url={path+'/'+customer.id+'/file'} alt="Customer"/>:<p>Not supplied</p>}</div>
        <div>{photos.length===0?'Add a source photo to compare.':photos.map(f=><section key={f.id}><a href={f.source} target="_blank" rel="noopener noreferrer">Original source · record #{c.candidates.find((k:any)=>k.id===f.candidate_id)?.seq}</a>
          <SecureImage url={path+'/'+f.id+'/file'} alt="Public source"/>
          {f.near_copy&&<span className="small">Possible copy of the same image. Verify provenance.</span>}</section>)}</div>
      </div><div className="small muted">Only image layout is compared for possible duplicate files. Review manually. No facial recognition or public image upload.</div></>}
    </fieldset>
  </Modal>
}


export function CaseCheck({c,refresh}:any){
  const {auth}=useAuth()
  const disclose=useDisclose()
  const [dialog,open]=useState(false)
  const [busy,wait]=useState('')
  const [note,set]=useState('')
  const [err,error]=useState('')
  const [ref,cite]=useState('')
  const [doc,choose]=useState('')
  const [confirmed,check]=useState(false)
  const r=c.resolution
  const canEdit=c.status!=='Closed'
  const launch=async(action:string)=>{
    set('');error('');wait(action)
    try{
      if(action==='search'){
        const id=await disclose('customer_research',c.id,{token:r.search_token})
        if(!id)return
        const job=await api.post(base(c)+'/customer-research',{disclosure_id:id,token:r.search_token})
        const done=await waitJob(job.id,j=>wait(j.message||'Checking public sources…'))
        if(done.status!=='completed')throw new Error(done.error||'Search interrupted. Try again.')
        set('Search finished. Review each original source.')
      }else{
        const res=await api.post(base(c)+'/resolution/'+action,action==='verify'?{document:Number(doc)||null,source:ref,confirmed,scheme:r.scheme,profile_key:r.profile_key,sha256:c.documents.find((d:any)=>d.id===Number(doc))?.sha256}:{})
        set(explain(res)+' '+res.blockers.slice(0,3).join(' '))
        check(false);cite('')
      }
      refresh()
    }catch(e:any){error(e.message)}finally{wait('')}
  }
  useEffect(()=>{
    let live=true
    api.get('/jobs').then((jobs:any)=>{
      const job=Array.isArray(jobs)&&jobs.find((j:any)=>j.case_id===c.id&&j.kind==='customer_research')
      if(job&&live){
        wait('Searching public sources…')
        waitJob(job.id,j=>{if(live)wait(j.message||'Searching…')}).then(done=>{
          if(live){wait('');if(done.status!=='completed')error(done.error||'Search incomplete.');refresh()}
        }).catch((e:any)=>{if(live){wait('');error(e.message)}})
      }
    }).catch(()=>{})
    return ()=>{live=false}
  },[c.id])
  if(!r)return null
  return <Card title="Identity and public checks">
    <div className="col">
      <div className="row"><Badge tone={r.local?.complete&&!r.local?.stale&&!r.local?.hits?'ok':'warn'}>{!r.local?'Lists not checked':r.local.stale?'Recheck lists':r.local.hits?r.local.hits+' list hits':r.local.complete?'Local lists checked':'List coverage incomplete'}</Badge>
        <span className="small">{r.search.unfinished?'Search unfinished · retry if interrupted':r.search.stale?'Search needs updating':r.search.at?(r.search.leads+' public leads · '+(r.search.complete?'Search finished':'Partial coverage')):'Public search not run'}</span></div>
      {canEdit&&<div className="row">
        <button className="btn sm" disabled={!!busy} onClick={()=>launch('run')}>Recheck case</button>
        {c.subject_type==='individual'&&<button className="btn sm" onClick={()=>open(true)}>ID and photos {r.assets?'('+r.assets+')':'· optional'}</button>}
        {r.search_token&&<button className="btn sm" disabled={!!busy} onClick={()=>launch('search')}>Search public sources</button>}
        <button className="btn sm" onClick={()=>go('sanctions/'+c.id)}>Check lists</button></div>}
      {!canEdit&&r.assets>0&&<button className="btn sm" onClick={()=>open(true)}>View identity files</button>}
      {busy&&<div role="status"><Spinner/> {busy==='run'||busy==='verify'?'Checking records…':busy}</div>}
      {note&&<Alert tone="info">{note}</Alert>}{err&&<Alert tone="bad">{err}</Alert>}
      <details className="section"><summary>Coverage and sources</summary><div className="inner small">
        <p>{r.local?.summary||'Run a local recheck or open Sanctions.'}</p>
        {!r.search_token&&<p>No live search is available for this profile. Check privacy settings, demo mode, the name and configured sources.</p>}
        {r.search.at&&<><b>Customer search · {at(r.search.at)}</b>
          {Object.entries(r.search.sources||{}).map(([name,v]:any)=><p key={name}>{name} · {v.status} · {v.results}<br/><span className="muted">{r.search.queries[name]?.join(' · ')}</span></p>)}
          {(r.search.items||[]).map((v:any)=><p key={v.id}><a href={v.url} rel="noreferrer" target="_blank">{v.title}</a> · {v.source} · unverified
            {v.links?.map((link:any)=><button className="pg" key={link.candidate_id} onClick={()=>go('match/'+c.id+'?c='+link.candidate_id)}>#{link.seq} · {link.fields.join(', ')}</button>)}</p>)}</>}
        <p>Search results are leads. Missing results do not exclude an identity.</p>
      </div></details>
      {r.automatic&&canEdit&&roleAtLeast(auth.user,'Reviewer')&&<details className="section"><summary>Verify sources for automatic exclusions</summary><div className="inner col">
        <p>Review originals for permanent national identifiers issued under {r.scheme}. Verify customer details first. Only use an independent official report for listed people.</p>
        <select className="input" value={doc} onChange={e=>{choose(e.target.value);check(false);cite('')}}><option value="">Customer ID and date of birth</option>{c.documents.map((d:any)=><option key={d.id} value={d.id}>{d.filename}</option>)}</select>
        <input className="input" placeholder="Issuing authority and evidence reference" value={ref} onChange={e=>{cite(e.target.value);check(false)}}/>
        <label className="check"><input type="checkbox" checked={confirmed} onChange={e=>check(e.target.checked)}/>I verified the original, record boundaries, birth dates and permanent identifier scheme. I authorise the configured rules to run.</label>
        <button className="btn sm" disabled={!!busy||!confirmed||ref.trim().length<8} onClick={()=>launch('verify')}>Verify source and evaluate</button>
      </div></details>}
    </div>
    {dialog&&<IdentityFiles c={c} close={()=>{open(false);refresh()}} changed={()=>{open(false);refresh()}}/>}
  </Card>
}

export function ResolutionPanel({c,k,evidence,refresh}:any){
  const [show,open]=useState(false)
  const [log,history]=useState<any[]>([])
  const [err,error]=useState('')
  const [reason,write]=useState('')
  const [loaded,done]=useState(false)
  const x=k.resolution
  if(!x)return null
  const path=base(c)+'/candidates/'+k.id
  const refs=(c.resolution.search.items||[]).filter((i:any)=>i.links?.some((l:any)=>l.candidate_id===k.id))
  const reopen=async()=>{
    try{const item=await api.post(path+'/reopen',{decision_id:k.decision.id,reason});refresh(item)}catch(e:any){error(e.message)}
  }
  return <section className="card context-panel">
    <div className="row"><h3>Identity evidence</h3><span className="spacer"/><Badge tone="info">Agreement {x.grade} / 4</Badge></div>
    <p>{x.explanation}</p>
    <button className="btn sm" onClick={()=>download(base(c)+'/report?format=pdf&candidates='+k.id,'Evidence.pdf').catch(e=>error(e.message))}>Download evidence report</button>
    {err&&!loaded&&<Alert tone="bad">{err}</Alert>}
    {x.comparisons.length>0&&<div className="compare-wrap"><table className="tbl"><thead><tr><th>Detail</th><th>Customer</th><th>Listed person</th><th>Interpretation</th></tr></thead><tbody>
      {x.comparisons.map((v:any)=><tr key={v.key}><td>{v.label}</td><td>{v.customer||'—'}</td><td>{v.listed||'—'} {v.evidence.map((s:any,i:number)=>s.page?<button key={i} className="pg" onClick={()=>evidence(k.document_id,s.page,s.quote)}>p.{s.page}</button>:null)}</td><td>{v.why}</td></tr>)}</tbody></table></div>}
    {x.timeline.map((v:any,i:number)=><div className="next-action" key={i}><b>{v.date} · {v.age==='Before birth'||Number(v.age)<0?'Before birth':'Age '+v.age}</b>{v.description} {v.basis} {v.page&&<button className="pg" onClick={()=>evidence(k.document_id,v.page,v.quote)}>p.{v.page}</button>}</div>)}
    {refs.length>0&&<details><summary>{refs.length} related public leads</summary>{refs.map((v:any)=><p key={v.id}><a href={v.url} target="_blank" rel="noreferrer">{v.title}</a> · {v.source} · unverified</p>)}</details>}
    <details className="section" onToggle={e=>{if(e.currentTarget.open&&!loaded){done(true);api.get(path+'/resolution').then(history).catch(e=>error(e.message))}}}>
      <summary>Rules, history and overrides</summary>
      <div className="inner small"><p>Agreement ranges from 0 to 4. A name alone scores 1, supporting details 2, one strong identifier 3 and two or more 4. This measures agreement, not probability. Contradictions and source quality are checked separately.</p>
      {log.map(v=><div key={v.id}><b>{at(v.at)} · {v.actor||v.by}</b> {v.data.trigger||v.kind}
        {v.data.record&&<p>{v.data.record.evaluation.label} · {v.data.record.evaluation.explanation} · {v.data.version} · Minimum year gap {v.data.policy.year_gap} · Required differences {v.data.policy.min_conflicts}<br/>{v.data.blockers.join(' ')}</p>}
        {v.data.reason&&<p>{v.data.reason}</p>}{v.data.record?.manual_reason&&<p>{v.data.record.manual_reason}</p>}{v.data.review&&<div><p>{v.data.review.scoring?.summary}</p>{[...v.data.review.result.points,...v.data.review.result.contradictions].map((p:any,i:number)=><p key={i}>{p.statement} · {p.citations.join(', ')}</p>)}<p>{v.data.review.result.uncertainty}</p></div>}
      </div>)}
      {k.decision&&k.decision.decision!=='Pending Review'&&c.status!=='Closed'&&<>
        <input className="input" value={reason} onChange={e=>write(e.target.value)} placeholder="Why does the decision need another review?"/>
        <button className="btn sm" disabled={reason.trim().length<10} onClick={reopen}>Reopen for manual review</button>
      </>}{err&&<Alert tone="bad">{err}</Alert>}</div>
    </details>
    {c.subject_type==='individual'&&<button className="btn sm" onClick={()=>open(true)}>Compare photos or check ID</button>}
    {show&&<IdentityFiles initial={k.id} c={c} close={()=>{open(false);refresh(k)}} changed={()=>{open(false);refresh(k)}}/>}
  </section>
}

export function ResolutionSettings(){
  const [cfg,save]=useState<any>()
  const [approved,accept]=useState(false)
  const [err,error]=useState('')
  const toast=useToast()
  useEffect(()=>{api.get('/admin/resolution').then(save).catch(e=>error(e.message))},[])
  const set=(k:string,v:any)=>{save({...cfg,[k]:v});accept(false)}
  const submit=async()=>{
    try{save(await api.put('/admin/resolution',{...cfg,authorised:approved}));accept(false);toast('Resolution rules saved','ok');error('')}catch(e:any){error(e.message)}
  }
  const purge=async()=>{
    try{const s=await api.post('/admin/identity-retention')
      if(!s.count){toast('No expired copies to remove.','ok');return}
      if(confirm('Permanently remove '+s.count+' expired ID and photo copies from closed cases? Evidence history and backups remain.')){
        const r=await api.post('/admin/identity-retention',{confirm:true});toast(r.count+' copies removed','ok')
      }
    }catch(e:any){error(e.message)}
  }
  return <Card title="Screening and automatic exclusions" style={{gridColumn:'1 / -1'}}>
    {err&&<Alert tone="bad">{err}</Alert>}
    {cfg&&<div className="col">
      <label className="check"><input type="checkbox" checked={cfg.prompt_search} onChange={e=>set('prompt_search',e.target.checked)}/>Offer a customer search when a case is created. Show recipients and terms first.</label>
      <label className="check"><input type="checkbox" checked={cfg.enabled} onChange={e=>set('enabled',e.target.checked)}/>Automatically exclude eligible low-risk records after verification</label>
      <p className="small">Only verified original dates and permanent identifiers from the same scheme can qualify. Sensitive roles, sanctions, prior decisions, open drafts and missing or mixed evidence block automation. Supervisor rules still apply. Changing policy reopens automated decisions in open cases.</p>
      <div className="grid g2">
        <label>Approved permanent ID scheme<input className="input" placeholder="XX-CIVIL" value={cfg.scheme} onChange={e=>set('scheme',e.target.value)}/></label>
        <label>Required differences<select className="input" value={cfg.min_conflicts} onChange={e=>set('min_conflicts',Number(e.target.value))}><option value="2">Birth date and permanent national ID</option><option value="3">Also require a different parent name</option></select></label>
        <label>Minimum birth year difference<input className="input" type="number" min="1" max="40" value={cfg.year_gap} onChange={e=>set('year_gap',Number(e.target.value))}/></label>
        <label>Potential match threshold<select className="input" value={cfg.match_grade} onChange={e=>set('match_grade',Number(e.target.value))}><option value="2">Supporting evidence · 2</option><option value="3">Strong identifier · 3</option></select></label>
        <label>Approved local Ollama model for ID text<input className="input" value={cfg.local_model} placeholder="Blank disables local AI" onChange={e=>set('local_model',e.target.value)}/></label>
        <label>Days to keep ID files after closure · 0 keeps copies<input className="input" type="number" min="0" max="3650" value={cfg.retention_days} onChange={e=>set('retention_days',Number(e.target.value))}/></label>
      </div>
      <label className="check"><input type="checkbox" checked={cfg.require_search} onChange={e=>set('require_search',e.target.checked)}/>Require a completed public search before automatic exclusion</label>
      {cfg.enabled&&<label className="check"><input type="checkbox" checked={approved} onChange={e=>accept(e.target.checked)}/>I have approval for this rule and the selected identifier scheme.</label>}
      <div className="row"><button className="btn primary" disabled={cfg.enabled&&!approved} onClick={submit}>Save screening rules</button><button className="btn" onClick={purge}>Review expired copies</button></div>
    </div>}
  </Card>
}
