import { useDisclose } from '../disclosure'
import { useEffect, useRef, useState } from 'react'
import { BookUser, Building2, FileUp, User, X } from 'lucide-react'
import { api } from '../api'
import { go, useApp } from '../App'
import { Alert, Badge, Card, Field, Modal, PageHead, Spinner, useToast } from '../ui'

export let pendingUploads: { caseId: number; files: File[]; ocr: boolean } | null = null
export const takePending = (id: number) => { if (pendingUploads?.caseId === id) { const p = pendingUploads; pendingUploads = null; return p } return null }

const IND = [
  ['full_name', 'Full legal name', true], ['first_name', 'First name'], ['middle_name', 'Middle name(s)'], ['last_name', 'Last name / surname'],
  ['aliases', 'Alternative names / aliases', false, 'Separate with ;'], ['maiden_name', 'Maiden / former name'], ['dob', 'Date of birth', false, 'YYYY-MM-DD, DD/MM/YYYY, MM/YYYY or YYYY'],
  ['birth_country','Country of birth'], ['father_name','Father’s name'], ['mother_name','Mother’s name'], ['employment_history','Employment history'],
  ['place_of_birth', 'Place of birth'], ['nationalities', 'Nationality / citizenship', false, 'Several? Separate with ;'], ['residence_country', 'Country of residence'],
  ['gender', 'Gender', false, 'Only where lawfully relevant'], ['occupation', 'Occupation'], ['employer', 'Employer'], ['address', 'Address'], ['customer_ref', 'Internal customer reference'],
] as const
const CORP = [
  ['full_name', 'Legal company name', true], ['trading_names', 'Trading names', false, 'Separate with ;'], ['aliases', 'Former / alternative names', false, 'Separate with ;'],
  ['registration_number', 'Registration number'], ['lei', 'Legal Entity Identifier (LEI)', false, '20 characters'], ['incorporation_date', 'Incorporation date'],
  ['jurisdiction', 'Jurisdiction of incorporation'], ['residence_country', 'Registered address country'], ['address', 'Registered address'],
  ['business_activity', 'Business activity'], ['directors', 'Directors', false, 'Separate with ;'], ['shareholders', 'Shareholders', false, 'Separate with ;'],
  ['ubos', 'Ultimate beneficial owners', false, 'Separate with ;'], ['customer_ref', 'Internal customer reference'],
] as const

export default function NewInvestigation() {
  const disclose=useDisclose()
  const [more,setMore]=useState(false)
  const generation=useRef(0)
  const [type, setType] = useState<'individual' | 'corporate'>('individual')
  const [p, setP] = useState<Record<string, string>>({})
  const [ids, setIds] = useState<{ type: string; number: string }[]>([])
  const [files, setFiles] = useState<File[]>([])
  const [ocr, setOcr] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const saveKey=useRef('')
  const [uncertain,setUncertain]=useState(false)
  const [dups, setDups] = useState<any[] | null>(null)
  const [over, setOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const { reloadCases, setActiveCase } = useApp()
  const toast = useToast()
  const fields = type === 'individual' ? IND : CORP
  const set = (k: string, v: string) => setP(x => ({ ...x, [k]: v }))
  const [looking,setLooking]=useState(false)
  const [acct, setAcct] = useState('')
  const [riskLevel, setRiskLevel] = useState('')
  const [fromRegister, setFromRegister] = useState('')
  // Fill the form from the customer register (the firm's KYC record). The register is the source of truth, so its values replace what is in the form.
  const useRegister = (found: any) => {
    const prof = found.profile || {}
    setType(prof.subject_type === 'corporate' ? 'corporate' : 'individual')
    setP(Object.fromEntries(Object.entries(prof).filter(([k,v])=>!['id_numbers','subject_type'].includes(k)&&v!=null).map(([k,v])=>[k,String(v)])))
    setIds(prof.id_numbers||[])
    setMore(true)
    setRiskLevel(found.risk_level || '')
    setFromRegister(prof.customer_ref || '')
    toast('Customer loaded from the register', 'ok')
  }
  useEffect(() => {
    const saved = sessionStorage.getItem('register-profile')
    if (saved) { sessionStorage.removeItem('register-profile'); try { useRegister(JSON.parse(saved)) } catch { /* ignore */ } }
  }, [])
  const lookup = async () => {
    if(looking||busy||acct.trim().length<2)return
    if((Object.values(p).some(Boolean)||ids.length)&&!confirm('Replace the current profile with the register entry?'))return
    setLooking(true)
    try { const r = await api.get(`/register/lookup?account=${encodeURIComponent(acct)}`); if (r.found) useRegister(r); else toast('No customer with this number in the register', 'warn') }
    catch (e: any) { toast(e.message, 'bad') } finally {setLooking(false)}
  }

  const submit = async (allow = false) => {
    if(busy||reading||looking)return
    if(!p.full_name?.trim()){setErr('Enter the customer’s legal name.');return}
    if(!allow && preview && (preview.conflicts.length || preview.reports.some((r:any)=>r.customer?.full_name&&r.customer.full_name.toLowerCase()!==p.full_name.trim().toLowerCase())) && !confirm('Customer details differ. Have you verified that every report belongs to this customer?'))return
    setErr(''); setBusy(true)
    try {
      const profile: any = { subject_type: type, ...Object.fromEntries(Object.entries(p).filter(([k, v]) => v?.trim() && (k==='additional_info'||fields.some(f => f[0] === k)))) }
      if (type === 'individual' && ids.some(i => i.number.trim())) profile.id_numbers = ids.filter(i => i.number.trim())
      if(!saveKey.current) saveKey.current=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
      const r = await api.post('/cases', { profile, allow_duplicate: allow, risk_level: riskLevel || null, request_id:saveKey.current })
      setUncertain(false)
      if(r.check_warning)toast('Case '+r.ref+' saved. '+r.check_warning,'warn')
      if(r.already_saved){
        await reloadCases();setActiveCase(r.id)
        toast('Reconnected to saved case '+r.ref+'. Check the report list after processing.','ok')
        if(files.length){
          pendingUploads={caseId:r.id,files,ocr}
          go('analysis/'+r.id)
        }else go('case/'+r.id)
        return
      }
      if (r.duplicates) { setDups(r.duplicates); return }
      if(r.search_token){
        try{
          const permit=await disclose('customer_research',r.id,{token:r.search_token})
          if(permit)await api.post('/cases/'+r.id+'/customer-research',{token:r.search_token,disclosure_id:permit})
        }catch(e:any){toast('Case saved. Public search needs attention. '+e.message,'warn')}
      }
      await reloadCases(); setActiveCase(r.id)
      toast(`Case ${r.ref} created`, 'ok')
      if (files.length) { pendingUploads = { caseId: r.id, files, ocr }; go(`analysis/${r.id}`) } else go(`case/${r.id}`)
    } catch (e: any) {
      if(e.status===0||e.status>=500||!e.status){
        setUncertain(true)
        setErr('Save could not be confirmed. Your details and files are still in this form. Retry here to check the same submission. If the service has stopped, reopen AML Intelligence and check Cases first.')
      }else setErr(e.message)
    } finally { setBusy(false) }
  }
  const [preview, setPreview] = useState<any>(null)
  const [reading, setReading] = useState(false)
  const addFiles = async (fl: FileList | null) => {
    if (!fl) return
    const add = Array.from(fl).filter(x => x.name.toLowerCase().endsWith('.pdf'))
    if(add.length!==fl.length) toast('Only PDF reports can be added.','warn')
    const all = [...files, ...add]
    setFiles(all)
    if (!add.length) return
    const n=++generation.current; setPreview(null); setReading(true)
    try {
      const fd = new FormData(); all.forEach(f => fd.append('files', f))
      const pv = await api.post('/reports/preview', fd); if(n===generation.current)setPreview(pv)
    } catch (e: any) { if(n===generation.current)toast('Preview unavailable. '+e.message,'bad') } finally { if(n===generation.current)setReading(false) }
  }
  const switchType=(t:'individual'|'corporate')=>{
    if(t===type)return
    if((Object.values(p).some(Boolean)||ids.length)&&!confirm('Clear the current profile and start a different customer type?'))return
    setP({});setIds([]);setType(t);setRiskLevel('');setFromRegister('');setAcct('');setMore(false)
  }

  return <>
    <PageHead title="New case" desc="Record only the information needed for this authorised investigation. Leave unknown fields blank — nothing is inferred." />
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 3fr) minmax(300px, 2fr)', alignItems: 'start' }}>
      <Card title="1 · Customer profile" actions={<div className="row">
        <button className={`btn sm ${type === 'individual' ? 'dark' : ''}`} onClick={() => switchType('individual')}><User size={14} />Individual</button>
        <button className={`btn sm ${type === 'corporate' ? 'dark' : ''}`} onClick={() => switchType('corporate')}><Building2 size={14} />Corporate entity</button></div>}>
        <form className="row nowrap" style={{ marginBottom: 12 }} onSubmit={e => { e.preventDefault(); lookup() }}>
          <input className="input" disabled={looking||busy} value={acct} onChange={e => setAcct(e.target.value)} placeholder="Account or customer number" aria-label="Account number" />
          {looking&&<Spinner/>}<button className="btn" style={{flexShrink:0}} disabled={looking||busy||acct.trim().length < 2}><BookUser size={15} />Load from register</button>
        </form>
        {fromRegister && <div style={{ marginBottom: 10 }}><Alert tone="info">Filled from the customer register (account {fromRegister}){riskLevel ? `; register risk rating: ${riskLevel}` : ''}. Check anything you change against the KYC file.</Alert></div>}
        <form onSubmit={e => { e.preventDefault(); submit() }} className="grid g2">
          {fields.filter(([k])=>more||['full_name','customer_ref','dob','father_name','mother_name','nationalities','residence_country','registration_number','jurisdiction'].includes(k)).map(([k, label, req, hint]) => <Field key={k} label={label} required={!!req} hint={hint as string | undefined} style={k === 'address' ? { gridColumn: '1 / -1' } : undefined}>
            <input className="input" value={p[k] || ''} onChange={e => set(k, e.target.value)} required={!!req} autoComplete="off" />
          </Field>)}
          <button type="button" className="btn sm" style={{gridColumn:'1 / -1',justifySelf:'start'}} aria-expanded={more} onClick={()=>setMore(!more)}>{more?'Hide additional details':'More customer details'}</button>
          {type === 'individual' && <div style={{ gridColumn: '1 / -1' }} className="col">
            <div className="small muted">Local lists are checked on creation. You can add ID scans and photos in Case overview after saving.</div>
            <label className="small" style={{ fontWeight: 600 }}>Identification numbers · optional</label>
            {ids.map((it, i) => <div key={i} className="row nowrap">
              <select className="input" style={{ maxWidth: 200 }} value={it.type} onChange={e => setIds(ids.map((x, j) => j === i ? { ...x, type: e.target.value } : x))}>
                {['Passport', 'National ID', 'Residence permit', 'Tax ID', 'Other'].map(t => <option key={t}>{t}</option>)}</select>
              <input className="input" placeholder="Number" value={it.number} onChange={e => setIds(ids.map((x, j) => j === i ? { ...x, number: e.target.value } : x))} />
              <button type="button" className="btn ghost icon" onClick={() => setIds(ids.filter((_, j) => j !== i))} aria-label="Remove"><X size={15} /></button></div>)}
            <div><button type="button" className="btn sm" onClick={() => setIds([...ids, { type: 'Passport', number: '' }])}>Add identification number</button></div>
          </div>}
          {more&&<Field label="Additional identifying information" style={{ gridColumn: '1 / -1' }}><textarea className="input" style={{ minHeight: 60 }} value={p.additional_info || ''} onChange={e => set('additional_info', e.target.value)} /></Field>}
          {err && <div style={{ gridColumn: '1 / -1' }}><Alert tone="bad">{err}</Alert></div>}
          <div className="row" style={{ gridColumn: '1 / -1' }}><button className="btn primary" disabled={busy||reading||looking}>{busy && <Spinner />}{uncertain?'Retry this save':'Create case'}{files.length ? ` and analyse ${files.length} report(s)` : ''}</button>
            <span className="small muted">A unique case reference is assigned automatically. Duplicate customers are detected before saving.</span></div>
        </form>
      </Card>
      <div className="col" style={{ gap: 14 }}>
        <Card title="2 · Screening reports" icon={<FileUp size={16} />}>
          <div className={`dropzone ${over ? 'over' : ''}`} onClick={() => fileRef.current?.click()} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
            onDrop={e => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files) }} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && fileRef.current?.click()}>
            <FileUp size={26} /><div><b>Choose or drop PDF reports</b></div><div className="small muted">Add reports now for automatic analysis, or save the case and upload later.</div>
          </div>
          <input ref={fileRef} type="file" accept="application/pdf,.pdf" multiple hidden onChange={e => {addFiles(e.target.files);e.target.value=""}} />
          {reading && <div className="row small" style={{ marginTop: 8 }}><Spinner />Reading report(s)…</div>}
          {preview && <div className="col" style={{ marginTop: 10, gap: 6 }}>
            {preview.reports.map((r: any, i: number) => <div key={i} className="small"><Badge tone={r.provider === 'Not recognised' ? '' : 'info'}>{r.provider}</Badge> {r.file} — {r.candidates.length} listed record(s)
              {Object.keys(r.customer).length > 0 ? <span className="muted"> · screened for <b>{r.customer.full_name}</b>{r.customer.dob ? `, DOB ${r.customer.dob}` : ''}</span> : <span className="muted"> · no customer details in this format</span>}</div>)}
            {preview.conflicts.map((c: string, i: number) => <Alert key={i} tone="bad">{c}</Alert>)}
            {Object.keys(preview.profile).length > 0 && <Alert tone="info">Verify these details against the customer file. {type==='individual'&&!fromRegister&&!preview.conflicts.length&&!Object.values(p).some(Boolean)&&!ids.length&&<button type="button" className="btn sm" onClick={()=>{const {id_numbers,subject_type,...rest}=preview.profile;setP(Object.fromEntries(Object.entries(rest).filter(([,v])=>v!=null).map(([k,v])=>[k,String(v)])));setIds(id_numbers||[]);setMore(true)}}>Use report details</button>}</Alert>}
            {preview.register?.found && <Alert tone={preview.register.differences.length ? 'warn' : 'info'} title="This account is in the customer register.">
              {preview.register.differences.length ? <>The register differs from the report on: {preview.register.differences.join(', ')}. Check which is right. </> : <>Its KYC data (full date of birth, occupation, ID) usually settles a year-only match. </>}
              <button type="button" className="btn sm" style={{ marginLeft: 6 }} onClick={() => useRegister(preview.register)}>Use the register’s KYC data</button></Alert>}
            {preview.register && !preview.register.found && <span className="tiny muted">The report’s account number is not in the customer register.</span>}
          </div>}
          {files.map((f, i) => <div key={i} className="row nowrap" style={{ marginTop: 8 }}><Badge>PDF</Badge><span className="ellipsis" style={{ flex: 1 }}>{f.name}</span><span className="small muted">{(f.size / 1024).toFixed(0)} KB</span>
            <button className="btn ghost icon" onClick={() => {generation.current++;setReading(false);setPreview(null);setFiles(files.filter((_, j) => j !== i))}} aria-label="Remove file"><X size={14} /></button></div>)}
          <label className="check" style={{ marginTop: 10 }}><input type="checkbox" checked={ocr} onChange={e => setOcr(e.target.checked)} /><span className="small">Use local OCR for scanned pages (if Tesseract is installed). Files are processed by your AML server.</span></label>
        </Card>
        <Alert tone="info" title="Uploaded reports are untrusted data.">They are processed locally in an isolated process; any instructions embedded in a report are ignored and flagged.</Alert>
      </div>
    </div>
    {dups && <Modal title="Possible duplicate customer" onClose={() => setDups(null)} footer={<>
      <button className="btn" onClick={() => setDups(null)}>Go back</button>
      <button className="btn primary" onClick={() => { setDups(null); submit(true) }}>Create a separate case anyway</button></>}>
      <p>These cases may describe this customer. Open an existing case to check its reports. Opening it does not apply the new form or attach these files.</p>
      {dups.map(d => <div key={d.id} className="row" style={{ padding: '6px 0' }}><span className="mono">{d.ref}</span><b>{d.name}</b><Badge>{d.status}</Badge><span className="small muted">{d.reason}</span>
        <button className="btn sm" onClick={() => { setActiveCase(d.id); go(`case/${d.id}`) }}>Open</button></div>)}
    </Modal>}
  </>
}
