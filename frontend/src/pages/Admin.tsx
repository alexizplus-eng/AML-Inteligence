import { ResolutionSettings } from './IdentityReview'
import { useEffect, useRef, useState } from 'react'
import { Bot, Check, Download, HardDriveDownload, KeyRound, Lock, RefreshCw, ScrollText, ShieldCheck, Stethoscope, Upload } from 'lucide-react'
import { api, download, fmtDate, waitJob } from '../api'
import { useApp } from '../App'
import { Alert, Badge, Card, Col, Confirm, DataTable, Field, JobPanel, PageHead, Spinner, sourceTone, useToast } from '../ui'

export function ApiManagement() {
  const [cat, setCat] = useState<any>(null)
  const [lists, setLists] = useState<any>(null)
  const [settings, setSettings] = useState<any>(null)
  const [job, setJob] = useState<any>(null)
  const [keys, setKeys] = useState<Record<string, string>>({})
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const toast = useToast()
  const load = () => { api.get('/research/catalogue').then(setCat); api.get('/lists').then(setLists); api.get('/settings').then(setSettings) }
  useEffect(() => { load() }, [])
  if (!cat || !lists || !settings) return <div className="row"><Spinner /> Loading…</div>
  const toggle = async (name: string, on: boolean) => {
    const src = on ? [...settings.research_sources, name] : settings.research_sources.filter((x: string) => x !== name)
    setSettings(await api.put('/settings', { research_sources: src })); load()
  }
  const runJob = async (p: Promise<any>) => { try { const j = await p; setJob(j); await waitJob(j.id, setJob); load() } catch (e: any) { toast(e.message, 'bad') } }
  return <>
    <PageHead title="API management" desc="Configure screening and research connectors individually. Each connector can be enabled, disabled or replaced without affecting the rest of the application." />
    {job && <div style={{ marginBottom: 12 }}><JobPanel job={job} onCancel={() => api.post(`/jobs/${job.id}/cancel`)} /></div>}
    <Card title="Company registers (UBO Check)" icon={<KeyRound size={16} />} style={{ marginBottom: 14 }}>
      <div className="small" style={{ marginBottom: 8 }}><b>UK Companies House</b> — persons with significant control, read through the official Public Data API. <b>Free</b>: create an account at
        {' '}<a href="https://developer.company-information.service.gov.uk/" target="_blank" rel="noopener noreferrer">developer.company-information.service.gov.uk</a>, register an application and copy its REST API key.
        Only the company number is sent. <b>GLEIF</b> parent companies need no key. Other countries: one-click manual registry search.</div>
      <div className="row">{settings.secrets?.['Companies House (free key)'] ? <Badge tone="ok">Key stored</Badge> : <Badge tone="warn">No key</Badge>}
        <input className="input" style={{ maxWidth: 360 }} type="password" autoComplete="off" placeholder="Paste the Companies House API key" value={keys['Companies House (free key)'] || ''} onChange={e => setKeys({ ...keys, 'Companies House (free key)': e.target.value })} />
        <button className="btn sm" onClick={async () => { try { await api.put(`/settings/secret/${encodeURIComponent('Companies House (free key)')}`, { value: keys['Companies House (free key)'] || '' }); setKeys({ ...keys, 'Companies House (free key)': '' }); toast(keys['Companies House (free key)'] ? 'Key stored encrypted' : 'Key removed', 'ok'); load() } catch (e: any) { toast(e.message, 'bad') } }}>{keys['Companies House (free key)'] ? 'Save' : 'Clear'}</button>
        <span className="tiny muted">On a server you can set COMPANIES_HOUSE_API_KEY instead (it then overrides this field).</span></div>
    </Card>
    <Card title="Official sanctions lists" icon={<ShieldCheck size={16} />} pad={false} style={{ marginBottom: 14 }}>
      <table className="tbl"><thead><tr><th>List</th><th>Status</th><th>Records</th><th>Published</th><th>Retrieved</th><th>SHA-256</th><th>Actions</th></tr></thead><tbody>
        {Object.values(lists).map((l: any) => <tr key={l.key}><td><b>{l.label}</b><div className="tiny muted"><a href={l.page} target="_blank" rel="noopener noreferrer">Official page</a> · {l.coverage}</div></td>
          <td><Badge tone={!l.cached ? 'bad' : l.stale ? 'warn' : 'ok'}>{!l.cached ? 'Not downloaded' : l.stale ? 'Stale' : 'Current'}</Badge>{l.meta?.refresh_error && <div className="tiny muted">{l.meta.refresh_error}</div>}</td>
          <td>{l.meta?.count?.toLocaleString() ?? '—'}</td><td className="small">{l.meta?.published ?? '—'}</td><td className="small">{l.meta ? `${fmtDate(l.meta.retrieved_at)} · ${l.meta.mode}` : '—'}</td>
          <td className="mono tiny">{l.meta?.sha256?.slice(0, 12) ?? ''}</td>
          <td className="row nowrap"><button className="btn sm" onClick={() => runJob(api.post(`/lists/${l.key}/refresh`))}><RefreshCw size={13} />Download</button>
            <button className="btn sm" onClick={() => fileRefs.current[l.key]?.click()}><Upload size={13} />Import XML</button>
            <input type="file" hidden accept=".xml" ref={el => { fileRefs.current[l.key] = el }} onChange={async e => { const f = e.target.files?.[0]; if (!f) return; const fd = new FormData(); fd.append('file', f)
              try { await api.post(`/lists/${l.key}/import`, fd); toast(`${l.key} imported`, 'ok'); load() } catch (er: any) { toast(er.message, 'bad') } e.target.value = '' }} /></td></tr>)}
      </tbody></table>
    </Card>
    <Card title="Research connectors" icon={<KeyRound size={16} />} pad={false} actions={<button className="btn sm" onClick={() => runJob(api.post('/research/health', {}))}><Check size={14} />Health check enabled sources</button>}>
      <Alert tone="info">Free, keyless sources are enabled by default. Keyed services that may incur charges stay disabled until you store your own key and enable them. Health checks use the neutral term “United Nations” — no customer data.</Alert>
      <table className="tbl" style={{ marginTop: 8 }}><thead><tr><th>Enabled</th><th>Source</th><th>Category</th><th>Health</th><th>API key</th></tr></thead><tbody>
        {cat.sources.map((s: any) => { const h = cat.health[s.name]; return <tr key={s.name}>
          <td><input type="checkbox" aria-label={`Enable ${s.name}`} checked={s.enabled} disabled={s.requires_key && !s.has_key && !s.enabled} onChange={e => toggle(s.name, e.target.checked)} /></td>
          <td><b>{s.name}</b>{s.paid_possible && <Badge tone="warn">may incur cost</Badge>}<div className="tiny muted">{s.description}</div></td><td className="small">{s.category}</td>
          <td>{h ? <><Badge tone={sourceTone(h.status)}>{h.status}</Badge><div className="tiny muted">{fmtDate(h.checked_at)} {h.error}</div></> : <span className="tiny muted">not checked</span>}</td>
          <td>{s.requires_key ? <div className="row nowrap"><input className="input" type="password" placeholder={s.has_key ? '•••••• stored (encrypted)' : 'Paste key'} value={keys[s.name] || ''} onChange={e => setKeys({ ...keys, [s.name]: e.target.value })} style={{ maxWidth: 200 }} />
            <button className="btn sm" onClick={async () => { await api.put(`/settings/secret/${encodeURIComponent(s.name)}`, { value: keys[s.name] || '' }); setKeys({ ...keys, [s.name]: '' }); toast(keys[s.name] ? 'Key stored encrypted' : 'Key removed', 'ok'); load() }}>{keys[s.name] ? 'Save' : 'Clear'}</button></div> : <span className="tiny muted">No key needed</span>}</td></tr> })}
      </tbody></table>
      <div className="card-pad small muted">Google, Bing, Yahoo, DuckDuckGo, Brave and official registries without a licensed API are available as clearly-labelled <b>manual browser searches</b> in the research pages. They are never scraped or presented as automatic integrations. Authentication, CAPTCHAs, quotas and rate limits are never bypassed.</div>
    </Card>
  </>
}

// Dedicated readers for known provider layouts. A report that matches none — or whose reader is off — goes through the general reader.
function ReportFormats() {
  const toast = useToast()
  const [f, setF] = useState<any[] | null>(null)
  useEffect(() => { api.get('/report-formats').then(setF).catch(() => {}) }, [])
  return <Card title="Report formats">
    <p className="small" style={{ marginTop: 0 }}>Every PDF is read by the <b>general reader</b>, which finds the customer details and each listed person and links to the page. A dedicated reader is used only when a report exactly matches that provider’s layout. Switch off any you do not use; new formats can be added later by a developer.</p>
    {f ? f.map(x => <label key={x.name} className="check"><input type="checkbox" checked={x.enabled} onChange={async e => {
      try { setF(await api.put('/report-formats', { name: x.name, enabled: e.target.checked })); toast('Saved', 'ok') } catch (er: any) { toast(er.message, 'bad') } }} /><span>{x.name}</span></label>) : <Spinner />}
  </Card>
}

export function AppSettings({ theme, setTheme }: { theme: string; setTheme: (t: string) => void }) {
  const [s, setS] = useState<any>(null)
  const [ai, setAi] = useState<any>(null)
  const [key, setKey] = useState('')
  const [models, setModels] = useState<string[]>([])
  const [testing, setTesting] = useState(false)
  const [logoBusy, setLogoBusy] = useState(false)
  const logoRef = useRef<HTMLInputElement>(null)
  const { reloadMeta } = useApp()
  const toast = useToast()
  useEffect(() => { api.get('/settings').then(setS); api.get('/ai').then(setAi) }, [])
  if (!s || !ai) return <div className="row"><Spinner /> Loading…</div>
  const save = async (b: any) => { try { setS(await api.put('/settings', b)); reloadMeta(); toast('Settings saved', 'ok') } catch (e: any) { toast(e.message, 'bad') } }
  const saveAi = async (b: any) => { try { setAi(await api.put('/ai', b)); toast('AI settings saved', 'ok') } catch (e: any) { toast(e.message, 'bad') } }
  return <>
    <PageHead title="Application settings" />
    <div className="grid g2" style={{ alignItems: 'start', marginBottom: 14 }}>
      <Card title="Everyday use">
        <div className="col">
          <label className="check"><input type="checkbox" checked={s.simple_mode === false} onChange={e => save({ simple_mode: !e.target.checked })} />
            <span><b>Expand the navigation menu</b> · Pin advanced tools to the sidebar. You can always find them in All tools.</span></label>
          <Field label="Your average minutes per case before this application" hint="Your own measurement, used only to compare with the time the application records. Leave empty if not measured.">
            <input className="input" type="number" min="1" value={s.baseline_minutes ?? ''} onChange={e => setS({ ...s, baseline_minutes: e.target.value })} onBlur={() => save({ baseline_minutes: s.baseline_minutes ? Number(s.baseline_minutes) : null })} /></Field>
        </div>
      </Card>
      <ReportFormats />
    </div>
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <Card title="General">
        <div className="col">
          <Field label="Theme"><div className="row"><button className={`chip ${theme === 'light' ? 'on' : ''}`} onClick={() => setTheme('light')}>Light</button><button className={`chip ${theme === 'dark' ? 'on' : ''}`} onClick={() => setTheme('dark')}>Dark</button></div></Field>
          <Field label="Sanctions name-similarity threshold" hint="0.60–0.99. Lower = more candidates to review. Not validated as a calibrated threshold — test with your own data before production use.">
            <input className="input" type="number" step="0.01" min="0.6" max="0.99" value={s.threshold} onChange={e => setS({ ...s, threshold: e.target.value })} onBlur={() => save({ threshold: Number(s.threshold) })} /></Field>
          <Field label="Internal target for working a new case (days)" hint="Your team's own target, shown in My work. Leave empty for no target. Not a legal deadline.">
            <input className="input" type="number" min="1" value={s.target_days ?? ''} onChange={e => setS({ ...s, target_days: e.target.value })} onBlur={() => save({ target_days: s.target_days ? Number(s.target_days) : null })} /></Field>
          <Field label="Default review period for new cases (days)"><input className="input" type="number" min="0" value={s.default_review_days} onChange={e => setS({ ...s, default_review_days: e.target.value })} onBlur={() => save({ default_review_days: Number(s.default_review_days) })} /></Field>
          <label className="check"><input type="checkbox" checked={s.ocr_enabled} onChange={e => save({ ocr_enabled: e.target.checked })} /><span>Enable local OCR by default</span></label>
          <label className="check"><input type="checkbox" checked={s.offline_mode} onChange={e => save({ offline_mode: e.target.checked })} /><span><b>Offline mode</b> — no external connections (cached sanctions lists only; research disabled)</span></label>
        </div>
      </Card>
      <Card title="Branding">
        <p className="small muted" style={{ marginTop: 0 }}>The official XM logo is downloaded from the image that xm.com publishes (XM CDN) — it is never redrawn. It appears in the sidebar and on every report.</p>
        <div className="row" style={{ marginTop: 10 }}>{s.logo && <span className="logo-pill" style={{ border: '1px solid var(--border)' }}><img src={`/logo.png?${Date.now()}`} alt="Current logo" /></span>}
          <button className="btn primary" disabled={logoBusy} onClick={async () => { setLogoBusy(true); try { await api.post('/logo/official'); await reloadMeta(); setS({ ...s, logo: true }); toast('Official XM logo installed', 'ok') } catch (e: any) { toast(e.message, 'bad') } finally { setLogoBusy(false) } }}>{logoBusy ? <Spinner /> : <Download size={15} />}Download official logo from xm.com</button>
          <button className="btn" onClick={() => logoRef.current?.click()}><Upload size={15} />Upload a file instead</button>
          {s.logo && <button className="btn" onClick={async () => { await api.del('/logo'); reloadMeta(); setS({ ...s, logo: null }) }}>Remove</button>}
          <input ref={logoRef} type="file" hidden accept="image/png,image/jpeg" onChange={async e => { const f = e.target.files?.[0]; if (!f) return; const fd = new FormData(); fd.append('file', f); try { await api.post('/logo', fd); reloadMeta(); setS({ ...s, logo: true }); toast('Logo uploaded', 'ok') } catch (er: any) { toast(er.message, 'bad') } }} /></div>
      </Card>
      <Card title="OpenAI (generative AI)" icon={<Bot size={16} />} style={{ gridColumn: '1 / -1' }}>
        <Alert tone="info" title="How to switch it on:">1) paste your OpenAI API key and Save · 2) Test connection (no case data is sent) and pick a model · 3) tick Enable and the authorisation box. Then use “AI evidence review” in the Match review. AI output is labelled as an interpretation, must cite the supplied evidence and can never make a compliance decision. The app works fully without it.</Alert>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn" disabled={!ai.has_key || testing} onClick={async () => { setTesting(true); try { const r = await api.post('/ai/test'); setModels(r.models); setAi(await api.get('/ai')); toast(`Connected — ${r.models.length} models available`, 'ok') } catch (e: any) { toast(e.message, 'bad') } finally { setTesting(false) } }}>{testing ? <Spinner /> : <Check size={15} />}Test connection</button>
          {ai.last_test && <span className="small muted">Last test {fmtDate(ai.last_test.at)} · {ai.last_test.models} models</span>}
          {ai.last_live_success ? <Badge tone="ok">Last successful AI review {fmtDate(ai.last_live_success)}</Badge> : <Badge tone="outline">No live AI review yet</Badge>}
        </div>
        <div className="grid g3" style={{ marginTop: 12 }}>
          <div className="col">
            <label className="check"><input type="checkbox" checked={ai.enabled} onChange={e => saveAi({ enabled: e.target.checked })} /><span>Enable OpenAI features</span></label>
            <label className="check"><input type="checkbox" checked={ai.authorised} onChange={e => saveAi({ authorised: e.target.checked })} /><span>I confirm organisational authorisation to send minimised case data to OpenAI</span></label>
            <label className="check"><input type="checkbox" checked={ai.send_customer_dob} onChange={e => saveAi({ send_customer_dob: e.target.checked })} /><span>Include customer date of birth (off = data minimisation)</span></label>
          </div>
          <div className="col">
            <Field label="Model" hint={models.length ? 'Models available to your key' : 'Run “Test connection” to list the models your key can use'}>
              {models.length ? <select className="input" value={ai.model} onChange={e => saveAi({ model: e.target.value })}>{models.map(m => <option key={m}>{m}</option>)}</select>
                : <input className="input" value={ai.model} onChange={e => setAi({ ...ai, model: e.target.value })} onBlur={() => saveAi({ model: ai.model })} />}</Field>
            <Field label="API key" hint={ai.has_key ? 'A key is stored (encrypted).' : 'Stored encrypted; never exported.'}><div className="row nowrap"><input className="input" type="password" value={key} onChange={e => setKey(e.target.value)} />
              <button className="btn" onClick={async () => { await api.put('/settings/secret/openai', { value: key }); setKey(''); setAi(await api.get('/ai')); toast(key ? 'Key stored' : 'Key removed', 'ok') }}>{key ? 'Save' : 'Clear'}</button></div></Field>
          </div>
          <div className="col">
            <Field label="Monthly spending limit (USD)"><input className="input" type="number" min="0" step="0.5" value={ai.monthly_limit_usd} onChange={e => setAi({ ...ai, monthly_limit_usd: e.target.value })} onBlur={() => saveAi({ monthly_limit_usd: Number(ai.monthly_limit_usd) })} /></Field>
            <div className="small">This month: <b>{ai.usage.requests}</b> request(s), {ai.usage.input_tokens + ai.usage.output_tokens} tokens, est. <b>${ai.usage.cost_usd.toFixed(4)}</b></div>
            <div className="tiny muted">Cost estimates use the per-million-token prices configured here (${ai.prices.input_per_million} in / ${ai.prices.output_per_million} out) — update them from your OpenAI price list.</div>
          </div>
        </div>
      </Card>
    </div>
  </>
}

export function AuditTrail() {
  const [rows, setRows] = useState<any[] | null>(null)
  const [v, setV] = useState<any>(null)
  const { cases } = useApp()
  useEffect(() => { api.get('/audit?limit=2000').then(setRows); api.get('/audit/verify').then(setV) }, [])
  const refs = Object.fromEntries(cases.map(c => [c.id, c.ref]))
  const cols: Col<any>[] = [
    { key: 'id', label: '#', sort: r => r.id }, { key: 'ts', label: 'Time', render: r => <span className="small">{fmtDate(r.ts)}</span> },
    { key: 'actor', label: 'Actor' }, { key: 'action', label: 'Action', render: r => <span className="mono">{r.action}</span> },
    { key: 'case_id', label: 'Case', render: r => r.case_id ? <span className="mono small">{refs[r.case_id] || `#${r.case_id} (deleted)`}</span> : '—' },
    { key: 'detail', label: 'Detail (identifiers only)', render: r => <span className="mono tiny">{r.detail}</span> },
    { key: 'hash', label: 'Chain hash', render: r => <span className="mono tiny">{r.hash.slice(0, 10)}…</span> },
  ]
  return <>
    <PageHead title="Audit trail" desc="Append-only, tamper-evident log of every material action (keyed hash chain). Contains identifiers and action names only — no customer data."
      actions={<button className="btn" onClick={() => api.get('/audit/verify').then(setV)}><ShieldCheck size={15} />Verify chain</button>} />
    {v && <div style={{ marginBottom: 12 }}><Alert tone={v.ok ? 'ok' : 'bad'}>{v.message}</Alert></div>}
    <Card pad={false}>{rows ? <DataTable rows={rows} cols={cols} maxHeight="calc(100vh - 290px)" /> : <Spinner />}</Card>
  </>
}

export function Security() {
  const [s, setS] = useState<any>(null)
  const [settings, setSettings] = useState<any>(null)
  const [ret, setRet] = useState<any>(null)
  const toast = useToast()
  const load = () => { api.get('/security').then(setS); api.get('/settings').then(setSettings) }
  useEffect(() => { load() }, [])
  if (!s || !settings) return <div className="row"><Spinner /> Loading…</div>
  return <>
    <PageHead title="Security & data protection" desc="Security and privacy controls of this installation. Technical safeguards alone do not make a deployment GDPR- or AML-compliant." />
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <Card title="Protection in place" icon={<Lock size={16} />}><dl className="kv">
        <dt>Encryption at rest</dt><dd>Fernet (AES-128-CBC + HMAC-SHA256) for profiles, report text, candidates, findings, notes, API keys and stored PDFs</dd>
        <dt>Key protection</dt><dd>{s.encryption}</dd>
        <dt>Network exposure</dt><dd>{s.bind}</dd>
        <dt>Audit trail</dt><dd><Badge tone={s.audit.ok ? 'ok' : 'bad'}>{s.audit.ok ? 'Intact' : 'BROKEN'}</Badge> {s.audit.message}</dd>
        <dt>PDF handling</dt><dd>Size/page limits; extraction in an isolated, time-limited process; embedded instructions flagged and ignored</dd>
        <dt>External transfers</dt><dd>Customer searches require confirmation of recipients and terms. Uploaded photos stay local.</dd>
        <dt>Logging</dt><dd>Audit records contain identifiers only; diagnostic exports are redacted</dd>
        <dt>Data folder</dt><dd className="mono small">{s.data_dir}</dd></dl></Card>
      <Card title="Known limitations"><ul className="list-plain small">{s.limitations.map((l: string, i: number) => <li key={i}>{l}</li>)}</ul>
        <Alert tone="bad" title="Real customer data:">must not be used until organisational approval, security assessment, licensing review and data-protection requirements have been completed.</Alert></Card>
      <ResolutionSettings/>
      <FourEyes />
      <Card title="Backups" icon={<HardDriveDownload size={16} />}>
        <button className="btn" onClick={async () => { try { const r = await api.post('/security/backup'); toast('Backup created', 'ok'); load(); alert(r.note) } catch (e: any) { toast(e.message, 'bad') } }}><HardDriveDownload size={15} />Create backup now</button>
        <div className="col" style={{ marginTop: 10 }}>{s.backups.map((b: any) => <div key={b.name} className="small mono">{b.name} · {(b.size / 1024).toFixed(0)} KB · {fmtDate(b.created)}</div>)}{!s.backups.length && <span className="small muted">No backups yet.</span>}</div>
        <p className="tiny muted">Restore: close the application and copy a backup over aml_intelligence.sqlite3 (and its .documents folder over documents) in the data folder. Backups are only readable by the same Windows user (key protection).</p>
      </Card>
      <Card title="Retention & deletion">
        <Field label="Delete closed cases after (days, 0 = never)"><input className="input" type="number" min="0" value={settings.retention_days_closed} onChange={e => setSettings({ ...settings, retention_days_closed: e.target.value })}
          onBlur={async () => { await api.put('/settings', { retention_days_closed: Number(settings.retention_days_closed) }); toast('Retention period saved', 'ok') }} /></Field>
        <button className="btn" style={{ marginTop: 8 }} onClick={async () => { try { setRet(await api.post('/security/retention/apply', {})) } catch (e: any) { toast(e.message, 'bad') } }}>Preview retention deletion</button>
        {ret && <Confirm title="Apply retention" danger confirmLabel={`Delete ${ret.would_delete.length} case(s)`} disabled={!ret.would_delete.length} onClose={() => setRet(null)}
          onConfirm={async () => { const r = await api.post('/security/retention/apply', { confirm: 'DELETE' }); toast(`${r.deleted.length} case(s) deleted`, 'ok'); setRet(null) }}>
          <p>{ret.would_delete.length ? `These closed cases are older than the retention period and will be permanently deleted: ${ret.would_delete.join(', ')}` : 'No cases are due for deletion.'}</p></Confirm>}
      </Card>
    </div>
  </>
}

export function Diagnostics() {
  const [d, setD] = useState<any>(null)
  useEffect(() => { api.get('/diagnostics').then(setD) }, [])
  if (!d) return <div className="row"><Spinner /> Running diagnostics…</div>
  const row = (k: string, v: any, ok?: boolean) => <tr key={k}><td>{k}</td><td>{ok !== undefined && <span className={`dot ${ok ? 'ok' : 'bad'}`} style={{ marginRight: 6 }} />}{v}</td></tr>
  return <>
    <PageHead title="Diagnostics" desc="Environment and health checks. The export is redacted: no customer data, names, keys or document content."
      actions={<button className="btn" onClick={() => download('/diagnostics/export')}><Download size={15} />Export redacted diagnostics</button>} />
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <SelfTest />
      <Card title="Environment" icon={<Stethoscope size={16} />} pad={false}><table className="tbl"><tbody>
        {row('Application', d.version)}{row('Python', d.python)}{row('Platform', d.platform)}{row('SQLite', d.sqlite)}{row('Schema version', d.schema_version)}
        {row('Database integrity', d.db_integrity, d.db_integrity === 'ok')}{row('Audit chain', d.audit.message, d.audit.ok)}{row('PDF engine', `PDFium ${d.pdfium}`)}
        {row('Local OCR', d.ocr.available ? `Tesseract (${(d.ocr.languages || []).join(', ')})` : d.ocr.message, d.ocr.available)}{row('Encryption', d.encryption)}</tbody></table></Card>
      <Card title="Records" pad={false}><table className="tbl"><tbody>{Object.entries(d.counts).map(([k, v]: any) => row(k, v))}</tbody></table></Card>
      <Card title="Sanctions lists" pad={false}><table className="tbl"><tbody>{Object.values(d.lists).map((l: any) => row(l.label, l.cached ? `${l.meta.count} records · ${l.age_hours} h old` : 'not downloaded', l.cached && !l.stale))}</tbody></table></Card>
      <Card title="Research sources (last health check)" pad={false}><table className="tbl"><tbody>{Object.keys(d.source_health).length === 0 ? row('—', 'No health check run yet (API Management)') :
        Object.entries(d.source_health).map(([k, v]: any) => row(k, `${v.status} ${v.error || ''}`, v.status === 'OK'))}</tbody></table></Card>
      {d.recent_failed_jobs.length > 0 && <Card title="Recent failed background jobs" style={{ gridColumn: '1 / -1' }}>{d.recent_failed_jobs.map((j: any) => <div key={j.id} className="small">{j.kind}: {j.error}</div>)}</Card>}
    </div>
  </>
}
export { ScrollText }

function FourEyes() {
  const [f, setF] = useState<any>(null)
  const [n, setN] = useState({ name: '', pin: '' })
  const { reloadMeta, meta } = useApp()
  const toast = useToast()
  useEffect(() => { api.get('/four-eyes').then(setF) }, [])
  if (!f) return null
  const save = async (b: any) => { try { setF(await api.put('/four-eyes', { enabled: f.enabled, decisions: f.decisions, ...b })); reloadMeta(); toast('Four-eyes settings saved', 'ok') } catch (e: any) { toast(e.message, 'bad') } }
  return <Card title="Supervisor approval (four-eyes)" icon={<ShieldCheck size={16} />} style={{ gridColumn: '1 / -1' }}>
    <div className="grid g2">
      <div className="col">
        <label className="check"><input type="checkbox" checked={f.enabled} onChange={e => save({ enabled: e.target.checked })} /><span><b>Require supervisor approval</b> for these analyst decisions:</span></label>
        <div className="chip-select">{Object.keys(meta.decisions).filter(d => d !== 'Pending Review').map(d => <button key={d} className={`chip ${f.decisions.includes(d) ? 'on' : ''}`}
          onClick={() => save({ decisions: f.decisions.includes(d) ? f.decisions.filter((x: string) => x !== d) : [...f.decisions, d] })}>{d}</button>)}</div>
        <p className="tiny muted">The supervisor approves or returns the decision in the Match review with their own PIN. The supervisor must be a different person from the analyst; every review is audited.</p>
        <div className="policy-box">
          <label className="check"><input type="checkbox" checked={!!f.risk_based} onChange={e => save({ risk_based: e.target.checked })} /><span><b>Risk-based review</b> — spend reviewers’ time where the risk is</span></label>
          <ul className="tiny" style={{ margin: '4px 0 6px 18px', padding: 0 }}>
            <li>Every decision on a <b>high-risk</b> customer goes to a supervisor.</li>
            <li>The decisions selected above (other than False Positive) go to a supervisor for every customer.</li>
            <li><b>False positives</b> on other customers: a random quality sample of
              <input className="input" type="number" min={0} max={100} style={{ width: 70, display: 'inline-block', margin: '0 6px' }} value={f.sample_rate ?? 10}
                onChange={e => setF({ ...f, sample_rate: e.target.value })} onBlur={() => save({ sample_rate: Number(f.sample_rate) })} disabled={!f.risk_based} />%.</li>
          </ul>
          <span className="tiny muted">The customer risk level is set by a reviewer on each case, with a reason. The reason why each decision went to review is shown with the decision and recorded in the audit trail.</span>
        </div>
      </div>
      <div className="col">
        <h4>Authorised supervisors</h4>
        {f.supervisors.length === 0 && <span className="small muted">None yet.</span>}
        {f.supervisors.map((x: any) => <div key={x.name} className="row small"><b>{x.name}</b><span className="muted">added {fmtDate(x.added_at)}</span><span className="spacer" />
          <button className="btn sm" onClick={async () => { setF({ ...f, supervisors: await api.del(`/supervisors?name=${encodeURIComponent(x.name)}`) }) }}>Remove</button></div>)}
        <form className="row nowrap" onSubmit={async e => { e.preventDefault(); try { const l = await api.post('/supervisors', n); setF({ ...f, supervisors: l }); setN({ name: '', pin: '' }); toast('Supervisor added', 'ok') } catch (er: any) { toast(er.message, 'bad') } }}>
          <input className="input" placeholder="Supervisor name" value={n.name} onChange={e => setN({ ...n, name: e.target.value })} />
          <input className="input" type="password" placeholder="PIN (min. 6)" value={n.pin} onChange={e => setN({ ...n, pin: e.target.value })} autoComplete="new-password" />
          <button className="btn" disabled={!n.name || n.pin.length < 6}>Add</button></form>
        <span className="tiny muted">PINs are stored only as salted PBKDF2 hashes. Five wrong attempts lock the supervisor for 10 minutes.</span>
      </div>
    </div>
  </Card>
}

export function SelfTest() {
  const [job, setJob] = useState<any>(null)
  const [last, setLast] = useState<any>(null)
  const toast = useToast()
  const { reloadMeta } = useApp()
  useEffect(() => { api.get('/selftest/last').then(setLast) }, [])
  const run = async () => { try { const j = await api.post('/selftest'); setJob(j); const d = await waitJob(j.id, setJob); if (d.result) setLast(d.result); reloadMeta() } catch (e: any) { toast(e.message, 'bad') } }
  const ok = last?.at ? [...Object.values(last.lists || {}), ...Object.values(last.research || {})].filter((v: any) => v.ok).length : 0
  const total = last?.at ? Object.keys(last.lists || {}).length + Object.keys(last.research || {}).length : 0
  return <Card title="Live self-test" icon={<Stethoscope size={16} />} style={{ gridColumn: '1 / -1' }} actions={<button className="btn primary" onClick={run} disabled={job && ['queued', 'running'].includes(job.status)}><RefreshCw size={15} />Run live self-test</button>}>
    <p className="small muted" style={{ marginTop: 0 }}>Downloads every official sanctions list, queries every enabled research source with the neutral term “United Nations”, checks the OpenAI key (if stored), the XM logo and OCR. No customer data is sent. Takes 1–3 minutes.</p>
    {job && <JobPanel job={job} onCancel={() => api.post(`/jobs/${job.id}/cancel`)} />}
    {!job && last?.at && <Alert tone={ok === total ? 'ok' : 'warn'}>Last run {fmtDate(last.at)}: {ok}/{total} live sources working{last.openai ? ` · OpenAI ${last.openai.ok ? 'OK' : 'failed'}` : ''}.</Alert>}
  </Card>
}
