import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Calculator, Copy, ExternalLink, FileUp, Landmark, RefreshCw, Trash2 } from 'lucide-react'
import { api, fmtDate, fmtDay, waitJob } from '../api'
import { Alert, Badge, Card, DataTable, Empty, Field, JobPanel, Modal, PageHead, Spinner, Tabs, useToast } from '../ui'
import { roleAtLeast, useAuth } from '../auth'

// FATF Monitoring. Official FATF information and this application's own risk scores are always shown apart:
// "Official FATF" labels what FATF published; "App score" labels the application's calculation (not a FATF rating).

const STATUS_TONE: Record<string, string> = { black: 'bad', grey: 'warn', removed: 'info', not_listed: '', unknown: 'purple' }
const BAND_TONE: Record<string, string> = { 'Very high': 'bad', High: 'bad', Medium: 'warn', Lower: 'ok', 'Not fully assessed': 'purple' }
const CHANGE_LABEL: Record<string, string> = {
  added_grey: 'Added to grey list', added_black: 'Added to black list', removed_grey: 'Removed from grey list', removed_black: 'Removed from black list',
  moved_to_black: 'Moved to black list', moved_to_grey: 'Moved to grey list', measures_changed: 'Required measures changed',
}

const Official = () => <Badge tone="info" title="Published by FATF">Official FATF</Badge>
const AppScore = () => <Badge tone="purple" title="Calculated by AML Intelligence with the methodology shown — not issued by FATF">App score — not FATF</Badge>

function Impact({ before, after }: { before?: number | null; after?: number | null }) {
  if (before == null || after == null) return <span className="muted">—</span>
  const d = after - before
  return <span>{before} → <b>{after}</b> {d !== 0 && <Badge tone={d > 0 ? 'bad' : 'ok'}>{d > 0 ? '+' : ''}{d}</Badge>}</span>
}

function ScoreCell({ r }: { r: any }) {
  if (r.score == null) return <span className="muted">—</span>
  return <span className="row nowrap" style={{ gap: 6 }}><b style={{ fontSize: 15 }}>{r.score}</b>
    <Badge tone={BAND_TONE[r.flags?.band] ?? ''} title={r.flags?.complete ? 'Fully assessed' : 'Some inputs are missing or out of date'}>{r.flags?.band}</Badge></span>
}

function Summary({ ov, reload }: { ov: any; reload: () => void }) {
  const [day, setDay] = useState('')
  const [s, setS] = useState<any>(ov.today)
  const toast = useToast()
  useEffect(() => { setS(ov.today) }, [ov])
  const pick = async (d: string) => { setDay(d); if (d) setS(await api.get(`/fatf/summary?day=${d}`)); else setS(ov.today) }
  const copy = async () => { const t = await api.get(`/fatf/summary${day ? `?day=${day}` : ''}`); await navigator.clipboard.writeText(t.text); toast('Summary copied', 'ok') }
  const tone = s.state === 'unknown' ? 'warn' : s.state === 'updates' ? 'info' : 'ok'
  return <div className="col">
    <Card title="Daily summary" actions={<div className="row nowrap"><input type="date" className="input" value={day} onChange={e => pick(e.target.value)} aria-label="Summary date" style={{ width: 160 }} />
      <button className="btn" onClick={copy}><Copy size={14} />Copy text</button></div>}>
      <Alert tone={tone as any} title={s.state === 'unknown' ? 'Result unknown' : s.state === 'none' ? 'No updates' : 'Updates'}>{s.message}</Alert>
      <p className="small muted" style={{ marginTop: 8 }}>“Checked” is when this application looked (UTC day {s.day}). “FATF published” is FATF’s own date. They are different dates.</p>
      {s.checks.length > 0 && <p className="small">Checks on this day: {s.checks.map((c: any) => <span key={c.id} style={{ marginRight: 10 }}>{fmtDate(c.started_at)} <Badge tone={c.status === 'ok' ? 'ok' : c.status === 'failed' ? 'bad' : 'info'}>{c.status}</Badge></span>)}</p>}
    </Card>
    {s.publications.length > 0 && <Card title="New publications">{s.publications.map((p: any) => <div key={p.url} className="work-item">
      <div><a href={p.url} target="_blank" rel="noreferrer">{p.title} <ExternalLink size={12} /></a><div className="small muted">FATF published {p.published ? fmtDay(p.published) : 'date not stated'} · checked {fmtDate(p.first_seen)}</div></div></div>)}</Card>}
    {s.listing_changes.length > 0 && <Card title="Listing changes"><ChangeTable rows={s.listing_changes} /></Card>}
    {s.score_changes.length > 0 && <Card title={<span className="row nowrap">Score changes <AppScore /></span>}>
      <DataTable rows={s.score_changes} search={false} cols={[
        { key: 'country', label: 'Country' },
        { key: 'score', label: 'Previous → current', render: (r: any) => <Impact before={r.previous} after={r.score} /> },
        { key: 'explanation', label: 'Why' }]} />
    </Card>}
    <Card title="Last check">
      {ov.last_check ? <div className="small col" style={{ gap: 4 }}>
        <div>Last attempt: {fmtDate(ov.last_check.started_at)} <Badge tone={ov.last_check.status === 'ok' ? 'ok' : 'bad'}>{ov.last_check.status}</Badge>
          {ov.last_check.detail?.errors?.length > 0 && <span className="muted"> — {ov.last_check.detail.errors.join('; ')}</span>}</div>
        <div>Last successful verification: {ov.last_success ? <>{fmtDate(ov.last_success.started_at)} {ov.last_success.detail?.method === 'import' ? '(from saved FATF pages)' : ov.last_success.detail?.method === 'fincen' ? '(automatic — FATF decisions as reported by FinCEN)' : '(automatic — fatf-gafi.org)'}</> : 'never'}</div>
        {ov.statements && <div>{ov.statements.reported_by ? `Read from ${ov.statements.reported_by}: ` : 'Statements read: '}{(['grey', 'black'] as const).map(k => ov.statements[k] && <a key={k} style={{ marginRight: 10 }} href={ov.statements[k].url} target="_blank" rel="noreferrer">
          {k === 'grey' ? 'Increased monitoring' : 'Call for action'} — FATF published {ov.statements[k].published ? fmtDay(ov.statements[k].published) : ov.statements[k].period} <ExternalLink size={11} /></a>)}</div>}
      </div> : <Empty title="Not checked yet">Press “Check FATF now”. The check reads only the official FATF website.</Empty>}
      <button className="btn ghost" style={{ marginTop: 8 }} onClick={reload}><RefreshCw size={14} />Refresh view</button>
    </Card>
  </div>
}

function ChangeTable({ rows }: { rows: any[] }) {
  return <DataTable rows={rows} search={false} cols={[
    { key: 'country', label: 'Country', render: r => <b>{r.country}</b> },
    { key: 'change', label: 'Change', render: r => <Badge tone={r.change.startsWith('added') || r.change === 'moved_to_black' ? 'bad' : r.change.startsWith('removed') ? 'ok' : 'warn'}>{CHANGE_LABEL[r.change] || r.change}</Badge> },
    { key: 'published', label: 'FATF published', render: r => r.published ? fmtDay(r.published) : <span className="muted">not stated</span> },
    { key: 'checked_at', label: 'Checked', render: r => fmtDay(r.checked_at) + (r.origin === 'baseline' ? ' (first check)' : '') },
    { key: 'summary', label: 'Summary' },
    { key: 'score', label: 'Score impact (app)', render: r => <Impact before={r.score_before} after={r.score_after} /> },
    { key: 'source_url', label: 'Source', render: r => r.source_url ? <a href={r.source_url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>FATF <ExternalLink size={11} /></a> : '—' },
  ]} />
}

function ListTab({ listing, onOpen, changes }: { listing: 'grey' | 'black'; onOpen: (c: string) => void; changes: any[] }) {
  const [rows, setRows] = useState<any[] | null>(null)
  const [removed, setRemoved] = useState<any[]>([])
  useEffect(() => { api.get(`/fatf/countries?listing=${listing}`).then(setRows); if (listing === 'grey') api.get('/fatf/countries?listing=removed').then(setRemoved) }, [listing])
  const mine = changes.filter(c => listing === 'grey' ? /grey|moved/.test(c.change) : /black|moved|measures/.test(c.change))
  if (!rows) return <Spinner />
  return <div className="col">
    <Card pad={false} title={<span className="row nowrap">{listing === 'grey' ? 'Jurisdictions under increased monitoring' : 'High-risk jurisdictions subject to a call for action'} <Official /></span>}>
      {!rows.length ? <div style={{ padding: 16 }}><Empty title="No verified list yet">Run a FATF check. Until then the list is unknown — not empty.</Empty></div> :
        <DataTable rows={rows} onRow={r => onOpen(r.code)} cols={[
          { key: 'name', label: 'Country', render: r => <b>{r.name}</b> },
          ...(listing === 'black' ? [{ key: 'measures', label: 'Measures FATF calls for', render: (r: any) => <Badge tone={r.official.measures === 'countermeasures' ? 'bad' : 'warn'}>{r.official.measures}</Badge> }] : []),
          { key: 'published', label: 'FATF published', render: r => r.official.published ? fmtDay(r.official.published) : '—' },
          { key: 'verified', label: 'Last verified', render: r => fmtDate(r.official.last_verified) },
          { key: 'score', label: 'App score', render: r => <ScoreCell r={r} />, sort: r => r.score ?? -1 },
          { key: 'source', label: 'Source', render: r => r.official.source_url ? <a href={r.official.source_url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>Statement <ExternalLink size={11} /></a> : '—' },
        ]} />}
    </Card>
    {listing === 'grey' && removed.length > 0 && <Card pad={false} title={<span className="row nowrap">Removed from FATF lists <Official /></span>}>
      <DataTable rows={removed} search={false} onRow={r => onOpen(r.code)} cols={[
        { key: 'name', label: 'Country', render: r => <b>{r.name}</b> },
        { key: 'published', label: 'Removal published', render: r => r.official.published ? fmtDay(r.official.published) : '—' },
        { key: 'score', label: 'App score', render: r => <ScoreCell r={r} /> },
        { key: 'source', label: 'Source', render: r => r.official.source_url ? <a href={r.official.source_url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>Statement <ExternalLink size={11} /></a> : '—' }]} />
    </Card>}
    <Card pad={false} title="Additions, removals and progress recorded">
      {mine.length ? <ChangeTable rows={mine} /> : <div style={{ padding: 16 }} className="small muted">No changes recorded yet. Progress text for each country is in the FATF statement (Source link).</div>}
    </Card>
  </div>
}

const TOPIC = 'https://www.fatf-gafi.org/en/topics/high-risk-and-other-monitored-jurisdictions.html'

function ImportStatements({ blocked, onDone }: { blocked: boolean; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<any>(null)
  const toast = useToast()
  const send = async (files: FileList | null) => {
    if (!files?.length) return
    const fd = new FormData(); Array.from(files).forEach(f => fd.append('files', f))
    setBusy(true)
    try { const r = await api.post('/fatf/import', fd); setRes(r); toast(r.status === 'ok' ? 'FATF lists verified from your saved pages' : 'One statement imported — import the other one too', r.status === 'ok' ? 'ok' : 'bad'); onDone() }
    catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) }
  }
  return <Card title={<span className="row nowrap"><FileUp size={16} />Import saved FATF pages</span>}>
    {blocked && <Alert tone="warn" title="The FATF website blocked the automatic check">fatf-gafi.org answered with an anti-bot browser check. The application does not get around these checks, so the lists are verified from pages you open and save yourself.</Alert>}
    <ol className="small" style={{ margin: '8px 0', paddingLeft: 18, lineHeight: 1.7 }}>
      <li>Open <a href={TOPIC} target="_blank" rel="noreferrer">FATF — High-risk and other monitored jurisdictions <ExternalLink size={11} /></a> in your browser.</li>
      <li>Open the latest <b>Jurisdictions under Increased Monitoring</b> statement and save it: <b>Ctrl+S</b> → “Webpage, HTML only” (or “Single file”). Do the same for the latest <b>High-Risk Jurisdictions subject to a Call for Action</b> statement. A PDF of the statement also works.</li>
      <li>Choose both files here. The application checks that each file is a FATF statement saved from www.fatf-gafi.org, then updates the lists and scores.</li>
    </ol>
    <label className="btn primary" style={{ cursor: busy ? 'wait' : 'pointer' }}>{busy ? <Spinner /> : <FileUp size={14} />}Choose saved statement(s)
      <input type="file" multiple accept=".html,.htm,.mhtml,.mht,.pdf" style={{ display: 'none' }} disabled={busy} onChange={e => { send(e.target.files); e.target.value = '' }} /></label>
    {res && <div className="small" style={{ marginTop: 10 }}>
      <Badge tone={res.status === 'ok' ? 'ok' : 'warn'}>{res.status === 'ok' ? 'Verified' : 'Partly verified'}</Badge>{' '}
      {res.grey != null && <>Grey list: {res.grey} · </>}{res.black != null && <>Black list: {res.black} · </>}{res.changes} change{res.changes === 1 ? '' : 's'} recorded
      {res.notes?.map((n: string, i: number) => <div key={i} className="muted">{n}</div>)}
    </div>}
  </Card>
}

const EFF_TONE: Record<string, string> = { HE: 'ok', SE: 'info', ME: 'warn', LE: 'bad' }
const TC_TONE: Record<string, string> = { C: 'ok', LC: 'info', PC: 'warn', NC: 'bad', 'N/A': '' }
const IMP_TONE: Record<string, string> = { high: 'bad', medium: 'warn', low: 'info' }
const RATINGS_PAGE = 'https://www.fatf-gafi.org/en/publications/Mutualevaluations/Assessment-ratings.html'

function Chip({ v, tone, title }: { v?: string | null; tone: Record<string, string>; title?: string }) {
  return <span className={`badge ${v ? tone[v] ?? '' : ''}`} title={title} style={{ minWidth: 30, justifyContent: 'center', padding: '1px 5px', fontSize: 11 }}>{v || '—'}</span>
}

function RatingsDetail({ j, cur, onClose }: { j: any; cur: any; onClose: () => void }) {
  return <Modal wide title={`${j.name} — FATF ratings (${j.report_type} ${j.report_date})`} onClose={onClose}>
    <div className="col">
      <div className="row"><Official /><span className="small">Assessed by {j.body || '—'} · FATF file of {cur.fatf_updated ? fmtDay(cur.fatf_updated) : 'date not stated'}</span>
        {j.link && <a className="small" href={j.link} target="_blank" rel="noreferrer">Report on fatf-gafi.org <ExternalLink size={11} /></a>}</div>
      <Card title="Effectiveness — 11 Immediate Outcomes">
        <table className="tbl"><tbody>{Object.entries(j.effectiveness).map(([k, v]: any) => <tr key={k}><td style={{ width: 60 }}><b>{k}</b></td>
          <td>{cur.io_short[k]}<div className="small muted">{cur.labels[k]}</div></td><td style={{ width: 150 }}><Chip v={v} tone={EFF_TONE} /> {cur.eff_label[v] || ''}</td></tr>)}</tbody></table>
      </Card>
      <Card title="Technical compliance — 40 Recommendations">
        <table className="tbl"><tbody>{Object.entries(j.technical).map(([k, v]: any) => <tr key={k}><td style={{ width: 60 }}><b>{k}</b></td>
          <td>{cur.labels[k] || ''}{cur.key_recs[k] && <Badge tone="purple">key for customer due diligence</Badge>}</td><td style={{ width: 190 }}><Chip v={v} tone={TC_TONE} /> {cur.tc_label[v] || ''}</td></tr>)}</tbody></table>
      </Card>
      <p className="small muted">Weakness index {j.index}/100 is this application’s calculation from FATF’s ratings — not a FATF score.</p>
    </div>
  </Modal>
}

function MutualEvaluations() {
  const [d, setD] = useState<any>(null)
  const [open, setOpen] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const { auth } = useAuth()
  const toast = useToast()
  const load = () => api.get('/fatf/ratings').then(setD)
  useEffect(() => { load() }, [])
  const upload = async (f?: File) => {
    if (!f) return
    const fd = new FormData(); fd.append('file', f); setBusy(true)
    try { const r = await api.post('/fatf/ratings/import', fd); toast(r.status === 'imported' ? 'FATF ratings imported' : r.message, 'ok'); load() }
    catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) }
  }
  const scan = async () => {
    try { const r = await api.post('/fatf/ratings/scan'); toast(r.results.length ? r.results.map((x: any) => `${x.file}: ${x.status}${x.message ? ' — ' + x.message : ''}`).join('; ') : 'No new FATF ratings file in the folder', r.results.some((x: any) => x.status === 'refused') ? 'bad' : 'ok'); load() }
    catch (e: any) { toast(e.message, 'bad') }
  }
  const setFolder = async () => {
    const f = window.prompt('Folder to watch for FATF’s ratings file (leave empty for Downloads):', d.folder)
    if (f === null) return
    try { await api.put('/fatf/ratings/folder', { folder: f }); load() } catch (e: any) { toast(e.message, 'bad') }
  }
  if (!d) return <Spinner />
  const cur = d.current
  return <div className="col">
    <Card title={<span className="row nowrap">FATF consolidated assessment ratings <Official /></span>} actions={<div className="row nowrap">
      {d.folder_watched && <button className="btn" onClick={scan}><RefreshCw size={14} />Check folder now</button>}
      <label className="btn primary" style={{ cursor: busy ? 'wait' : 'pointer' }}>{busy ? <Spinner /> : <FileUp size={14} />}Upload file
        <input type="file" accept=".xlsx" style={{ display: 'none' }} onChange={e => { upload(e.target.files?.[0]); e.target.value = '' }} /></label></div>}>
      <p className="small" style={{ marginTop: 0 }}>FATF does not allow programs to download this file (its robots.txt closes that folder, and the site blocks automated requests).
        When FATF updates it, download the Excel file from <a href={RATINGS_PAGE} target="_blank" rel="noreferrer">FATF — Consolidated assessment ratings <ExternalLink size={11} /></a>.
        {d.folder_watched ? <> The application finds it by itself in <b>{d.folder}</b> {roleAtLeast(auth?.user, 'Admin') && <button className="btn ghost" style={{ padding: '0 6px' }} onClick={setFolder}>change</button>} (checked every minute while the application is open, and by the daily FATF task), reads it and shows what changed.</> : <> Then upload it here.</>}</p>
      {cur ? <div className="small">FATF’s version: <b>{cur.fatf_updated ? fmtDay(cur.fatf_updated) : 'date not stated'}</b> · imported {fmtDate(cur.imported_at)} ({cur.via}, {cur.filename}) · {cur.jurisdictions.length} jurisdictions · versions kept: {d.versions ?? d.history.length}
        {cur.previous && <> · compared with FATF’s version of {cur.previous.fatf_updated ? fmtDay(cur.previous.fatf_updated) : '—'}</>}
        {cur.unrecognised?.length > 0 && <Alert tone="warn">Not matched to a country: {cur.unrecognised.join(', ')}</Alert>}</div>
        : <Empty title="No ratings file yet">Download FATF’s Excel file — the application picks it up from {d.folder_watched ? d.folder : 'an upload'}.</Empty>}
    </Card>
    {cur && <Card title={cur.previous ? `Important notices — what changed since FATF’s version of ${cur.previous.fatf_updated ? fmtDay(cur.previous.fatf_updated) : 'the previous file'}` : 'Important notices — first version recorded'}>
      {!cur.notices.length ? <Alert tone="ok">No rating changed between the two versions.</Alert> : cur.notices.map((n: any, i: number) =>
        <div key={i} className="work-item" style={{ alignItems: 'flex-start' }}>
          <Badge tone={IMP_TONE[n.importance]}>{n.importance === 'high' ? 'Important' : n.importance === 'medium' ? 'Note' : 'For information'}</Badge>
          <div style={{ flex: 1 }}><b>{n.title}</b><div className="small">{n.detail}</div>
            {n.changes?.length > 0 && <div className="row" style={{ marginTop: 4, flexWrap: 'wrap', gap: 4 }}>{n.changes.map((c: any) => <span key={c.item} className="small" title={c.label}>
              <b>{c.item}</b> <Chip v={c.before} tone={c.item.startsWith('IO') ? EFF_TONE : TC_TONE} /> → <Chip v={c.after} tone={c.item.startsWith('IO') ? EFF_TONE : TC_TONE} /></span>)}</div>}
          </div>
          {n.index_after != null && <span className="small nowrap">Index {n.index_before != null && <>{n.index_before} → </>}<b>{n.index_after}</b></span>}
          {n.link && <a className="small" href={n.link} target="_blank" rel="noreferrer">Report <ExternalLink size={11} /></a>}
        </div>)}
    </Card>}
    {cur && <Card pad={false} title="Ratings by jurisdiction">
      <DataTable rows={cur.jurisdictions} onRow={(r: any) => setOpen(r)} cols={[
        { key: 'name', label: 'Jurisdiction', render: (r: any) => <b>{r.name}</b> },
        { key: 'report', label: 'Report', render: (r: any) => <span className="small">{r.report_type} {r.report_date}<div className="muted">{r.body}</div></span>, sort: (r: any) => r.report_date },
        { key: 'eff', label: 'Effectiveness IO1–IO11', render: (r: any) => <span className="row nowrap" style={{ gap: 2 }}>{Object.entries(r.effectiveness).map(([k, v]: any) => <Chip key={k} v={v} tone={EFF_TONE} title={`${k} ${cur.io_short[k]}`} />)}</span> },
        { key: 'tc', label: 'Technical compliance (40)', render: (r: any) => { const c: Record<string, number> = {}; Object.values(r.technical).forEach((v: any) => { c[v || '—'] = (c[v || '—'] || 0) + 1 }); return <span className="row nowrap" style={{ gap: 3 }}>{['C', 'LC', 'PC', 'NC'].map(k => <span key={k} className="small"><Chip v={k} tone={TC_TONE} /> {c[k] || 0}</span>)}</span> } },
        { key: 'key', label: 'Key recommendations PC/NC', render: (r: any) => <span className="small">{r.key_weak.join(', ') || '—'}</span> },
        { key: 'index', label: 'Weakness index (app)', render: (r: any) => <span><b>{r.index}</b>{r.index_previous != null && r.index_previous !== r.index && <span className="small muted"> (was {r.index_previous})</span>}</span>, sort: (r: any) => r.index },
      ]} />
      <p className="small muted" style={{ padding: '8px 12px' }}>{cur.method.how} {cur.method.score}</p>
    </Card>}
    {open && <RatingsDetail j={open} cur={cur} onClose={() => setOpen(null)} />}
  </div>
}

function Publications() {
  const [rows, setRows] = useState<any[] | null>(null)
  const toast = useToast()
  const load = () => api.get('/fatf/publications').then(setRows)
  useEffect(() => { load() }, [])
  const imp = async (f?: File) => {
    if (!f) return
    const fd = new FormData(); fd.append('file', f)
    try { await api.post('/fatf/publications/import', fd); toast('Publication added', 'ok'); load() } catch (e: any) { toast(e.message, 'bad') }
  }
  if (!rows) return <Spinner />
  return <Card pad={false} title={<span className="row nowrap">FATF guidance, reports and statements <Official /></span>}
    actions={<label className="btn" title="If fatf-gafi.org blocks the automatic check: open the publication in your browser, save it (Ctrl+S) or download its PDF, and add it here">
      <FileUp size={14} />Add saved publication<input type="file" accept=".html,.htm,.mhtml,.mht,.pdf" style={{ display: 'none' }} onChange={e => { imp(e.target.files?.[0]); e.target.value = '' }} /></label>}>
    {!rows.length ? <div style={{ padding: 16 }}><Empty title="Nothing collected yet">Run a FATF check. Publications are read from fatf-gafi.org once a day.</Empty></div> :
      <DataTable rows={rows} cols={[
        { key: 'title', label: 'Publication', render: r => <a href={r.url} target="_blank" rel="noreferrer">{r.title} <ExternalLink size={11} /></a> },
        { key: 'doc_type', label: 'Type', render: r => <Badge>{r.doc_type || '—'}</Badge> },
        { key: 'published', label: 'FATF published', render: r => r.published ? fmtDay(r.published) : <span className="muted">not stated</span>, sort: r => r.published || '' },
        { key: 'first_seen', label: 'First seen by the app', render: r => fmtDate(r.first_seen) + (r.historical ? ' (existing at first check)' : '') },
      ]} />}
    <p className="small muted" style={{ padding: '8px 12px' }}>These also appear in Updates, where they can be assigned and reviewed like any other regulatory update.</p>
  </Card>
}

function Scores({ onOpen }: { onOpen: (c: string) => void }) {
  const [rows, setRows] = useState<any[] | null>(null)
  const [only, setOnly] = useState('')
  useEffect(() => { api.get('/fatf/countries').then(setRows) }, [])
  const view = useMemo(() => (rows || []).filter(r => !only || (only === 'incomplete' ? !r.flags.complete : only === 'changed' ? r.previous != null : r.official.status === only)), [rows, only])
  if (!rows) return <Spinner />
  const incomplete = rows.filter(r => !r.flags.complete).length
  return <div className="col">
    <Alert tone="warn" title="These scores are calculated by this application — they are not FATF ratings">FATF publishes listing decisions, not numeric scores. A country that is not on a FATF list is not treated as low risk: its band shows “Not fully assessed” until the team has entered the other factors. {incomplete} of {rows.length} countries are not fully assessed.</Alert>
    <Card pad={false} title={<span className="row nowrap">Country risk scores <AppScore /></span>}>
      <DataTable rows={view} onRow={r => onOpen(r.code)} toolbar={<select className="input" style={{ width: 210 }} value={only} onChange={e => setOnly(e.target.value)} aria-label="Show">
        <option value="">All countries</option><option value="black">Black list</option><option value="grey">Grey list</option><option value="removed">Removed</option>
        <option value="incomplete">Not fully assessed</option><option value="changed">Score has changed</option></select>} cols={[
        { key: 'name', label: 'Country', render: r => <b>{r.name}</b> },
        { key: 'status', label: 'FATF status (official)', render: r => <Badge tone={STATUS_TONE[r.official.status]}>{r.official.status_label}</Badge>, sort: r => r.official.status },
        { key: 'score', label: 'App score (0–100)', render: r => <ScoreCell r={r} />, sort: r => r.score ?? -1 },
        { key: 'previous', label: 'Previous', render: r => r.previous ?? '—' },
        { key: 'explanation', label: 'Last change', render: r => <span className="small">{r.previous != null ? r.explanation : 'First calculation'}</span> },
        { key: 'missing', label: 'Missing / outdated', render: r => <span className="small muted">{[...(r.flags.missing || []), ...(r.flags.outdated || [])].join('; ') || '—'}</span> },
        { key: 'verified', label: 'Last verified', render: r => fmtDay(r.official.last_verified) },
      ]} />
    </Card>
  </div>
}

function Methodology() {
  const [m, setM] = useState<any>(null)
  useEffect(() => { api.get('/fatf/methodology').then(setM) }, [])
  if (!m) return <Spinner />
  return <Card title={<span className="row nowrap"><Calculator size={16} />{m.title} — version {m.version}</span>}>
    <Alert tone="warn">{m.not_fatf}</Alert>
    <p>{m.scale}</p>
    <table className="tbl"><thead><tr><th>Component</th><th>Points</th><th>Input</th></tr></thead><tbody>
      {m.components.map((c: any) => <tr key={c.key}><td>{c.label}{c.why && <div className="small muted">{c.why}</div>}</td><td>{typeof c.points === 'number' ? `+${c.points}` : c.points}</td>
        <td>{c.official_input ? <Official /> : c.team_input ? <Badge>Entered by the team, with source and date</Badge> : <Badge>Method</Badge>}</td></tr>)}
    </tbody></table>
    <p>{m.cap} Bands: {m.bands.map((b: any) => `${b.label} ≥ ${b.min}`).join(' · ')}.</p>
    <p>{m.completeness}</p>
    <p className="small muted">{m.sources}</p>
  </Card>
}

function CountryModal({ code, onClose, canEdit, onSaved }: { code: string; onClose: () => void; canEdit: boolean; onSaved: () => void }) {
  const [c, setC] = useState<any>(null)
  const [m, setM] = useState<any>(null)
  const [f, setF] = useState<any>({ factor: 'eu_high_risk', value: 'no', source: '', as_of: new Date().toISOString().slice(0, 10), reason: '' })
  const toast = useToast()
  useEffect(() => { api.get(`/fatf/countries/${code}`).then(setC); api.get('/fatf/methodology').then(setM) }, [code])
  if (!c || !m) return <Modal title="Country" onClose={onClose}><Spinner /></Modal>
  const meta = m.factors[f.factor]
  const save = async () => {
    try { setC(await api.put(`/fatf/countries/${code}/factors`, f)); toast('Saved — score recalculated', 'ok'); onSaved() } catch (e: any) { toast(e.message, 'bad') }
  }
  const del = async (factor: string) => { setC(await api.del(`/fatf/countries/${code}/factors/${factor}`)); onSaved() }
  return <Modal wide title={`${c.name} (${c.code})`} onClose={onClose}>
    <div className="col">
      <Card title={<span className="row nowrap">FATF listing status <Official /></span>}>
        <div className="row"><Badge tone={STATUS_TONE[c.official.status]}>{c.official.status_label}</Badge>{c.official.status === 'black' && c.official.measures && <span>Measures FATF calls for: <b>{c.official.measures}</b></span>}{c.official.status === 'removed' && c.official.measures && <span>{c.official.measures}</span>}</div>
        <div className="small" style={{ marginTop: 6 }}>FATF published: {c.official.published ? fmtDay(c.official.published) : '—'} · Last verified: {fmtDate(c.official.last_verified)}{c.official.verified_how && <> ({c.official.verified_how})</>}
          {c.official.source_url && <> · <a href={c.official.source_url} target="_blank" rel="noreferrer">Source <ExternalLink size={11} /></a></>}</div>
      </Card>
      <Card title={<span className="row nowrap">Risk score <AppScore /></span>}>
        <div className="row"><ScoreCell r={c} /><span className="small muted">Previous: {c.previous ?? '—'}</span></div>
        {c.previous != null && <p className="small">Why it changed: {c.explanation}</p>}
        {(c.flags.missing?.length > 0 || c.flags.outdated?.length > 0) && <Alert tone="warn" title="Missing or outdated">{[...c.flags.missing, ...c.flags.outdated].join('; ')}</Alert>}
        <table className="tbl" style={{ marginTop: 8 }}><thead><tr><th>Component</th><th>Points</th><th>Source</th><th>Dated</th></tr></thead><tbody>
          {c.components.map((x: any, i: number) => <tr key={i}><td>{x.label}{x.detail && <div className="small muted">{x.detail}</div>}</td><td>{x.points > 0 ? '+' : ''}{x.points}</td>
            <td className="small">{x.kind === 'official' ? 'FATF' : x.kind === 'team' ? 'Team' : 'Method'}{x.source && <> — {/^https:\/\//.test(x.source) ? <a href={x.source} target="_blank" rel="noreferrer">link</a> : x.source}</>}</td>
            <td className="small">{x.as_of ? fmtDay(x.as_of) : '—'}</td></tr>)}
        </tbody></table>
      </Card>
      {c.ratings && <Card title={<span className="row nowrap">FATF mutual evaluation ratings <Official /></span>}>
        <div className="small">{c.ratings.report_type} {c.ratings.report_date} by {c.ratings.body} · FATF file of {c.ratings.fatf_updated ? fmtDay(c.ratings.fatf_updated) : '—'}
          {c.ratings.link && <> · <a href={c.ratings.link} target="_blank" rel="noreferrer">Report <ExternalLink size={11} /></a></>}</div>
        <div className="row" style={{ gap: 2, marginTop: 6 }}>{Object.entries(c.ratings.effectiveness).map(([k, v]: any) => <span key={k} className="small" title={c.ratings.labels[k]}>{k} <Chip v={v} tone={EFF_TONE} /></span>)}</div>
        {c.ratings.key_weak.length > 0 && <p className="small">Key recommendations rated PC/NC: {c.ratings.key_weak.map((k: string) => `${k} (${c.ratings.technical[k]})`).join(', ')}</p>}
      </Card>}
      <Card title="Team factors">
        {c.factors.length ? c.factors.map((x: any) => <div key={x.factor} className="row" style={{ marginBottom: 4 }}><b>{x.label}:</b> {x.value} <span className="small muted">— {x.source}, dated {x.as_of}, by {x.entered_by}</span>
          {canEdit && <button className="btn ghost" onClick={() => del(x.factor)} aria-label="Remove factor"><Trash2 size={13} /></button>}</div>) : <p className="small muted">None entered yet.</p>}
        {canEdit ? <div className="col" style={{ marginTop: 10 }}>
          <div className="row">
            <Field label="Factor"><select className="input" value={f.factor} onChange={e => { const k = e.target.value; setF({ ...f, factor: k, value: m.factors[k].values ? m.factors[k].values[m.factors[k].values.length - 1] : '0' }) }}>
              {Object.entries(m.factors).map(([k, v]: any) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
            <Field label="Value">{meta.values ? <select className="input" value={f.value} onChange={e => setF({ ...f, value: e.target.value })}>{meta.values.map((v: string) => <option key={v}>{v}</option>)}</select>
              : <input className="input" type="number" min={meta.min} max={meta.max} value={f.value} onChange={e => setF({ ...f, value: e.target.value })} />}</Field>
            <Field label="Date of the information" required><input className="input" type="date" value={f.as_of} onChange={e => setF({ ...f, as_of: e.target.value })} /></Field>
          </div>
          <Field label="Source you checked" required><input className="input" value={f.source} onChange={e => setF({ ...f, source: e.target.value })} placeholder="Official list name or https:// address" /></Field>
          {f.factor === 'team_adjustment' && <Field label="Reason" required><textarea className="input" rows={2} value={f.reason} onChange={e => setF({ ...f, reason: e.target.value })} /></Field>}
          <p className="small muted">{meta.help}</p>
          <div><button className="btn primary" onClick={save}>Save and recalculate</button></div>
        </div> : <p className="small muted">A Reviewer or Admin enters team factors.</p>}
      </Card>
      {c.changes.length > 0 && <Card title="FATF listing history"><ChangeTable rows={c.changes.map((x: any) => ({ ...x, country: c.name }))} /></Card>}
      {c.history.length > 0 && <Card title="Score history (app)">{c.history.map((h: any, i: number) => <div key={i} className="small">{fmtDate(h.changed_at)} — {h.previous ?? '—'} → <b>{h.score}</b>: {h.explanation}</div>)}</Card>}
    </div>
  </Modal>
}

export default function FatfMonitoring() {
  const [tab, setTab] = useState('summary')
  const [ov, setOv] = useState<any>(null)
  const [changes, setChanges] = useState<any[]>([])
  const [job, setJob] = useState<any>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)
  const [showImport, setShowImport] = useState(false)
  const { auth } = useAuth()
  const toast = useToast()
  const load = useCallback(async () => { setOv(await api.get('/fatf/overview')); setChanges(await api.get('/fatf/changes')); setNonce(n => n + 1) }, [])
  useEffect(() => { load() }, [load])
  const run = async () => {
    try {
      const j = await api.post('/fatf/check'); setJob(j)
      const done = await waitJob(j.id, setJob)
      toast(done.status === 'completed' ? 'FATF checked' : (done.error || 'FATF check failed'), done.status === 'completed' ? 'ok' : 'bad')
      if (done.status === 'completed') setJob(null)
      load()
    } catch (e: any) { toast(e.message, 'bad') }
  }
  if (!ov) return <Spinner />
  return <div className="col" style={{ gap: 14 }}>
    <PageHead title={<span className="row nowrap"><Landmark size={20} />FATF Monitoring</span>}
      desc="Official FATF lists and publications, checked once a day, with this application’s own country risk scores shown separately."
      actions={<div className="row nowrap"><button className="btn" onClick={() => setShowImport(v => !v)}><FileUp size={14} />Import saved pages (optional)</button><button className="btn primary" onClick={run} disabled={job && ['queued', 'running'].includes(job.status)}><RefreshCw size={14} />Check FATF now</button></div>} />
    {job && job.status !== 'completed' && <div style={{ marginBottom: 12 }}><JobPanel job={job} /></div>}
    {ov.outdated && <Alert tone="warn" title={ov.last_success ? 'FATF data is out of date' : 'FATF has not been checked yet'}>
      {ov.last_success ? `The last successful check was ${ov.days_since_success} days ago.` : 'No FATF list has been verified on this computer yet.'} Scores are marked “Not fully assessed” until a check succeeds.
      Daily checks run while the application is open; to check without opening it, use CHECK_FATF_DAILY.bat (see the user guide). If fatf-gafi.org blocks the automatic check, the application uses FinCEN’s report of the FATF decisions instead.</Alert>}
    <div className="row" style={{ margin: '10px 0' }}>
      <Badge tone="bad">Black list: {ov.counts.black}</Badge><Badge tone="warn">Grey list: {ov.counts.grey}</Badge><Badge tone="info">Removed: {ov.counts.removed}</Badge>
      <span className="small muted">Last verified: {ov.last_success ? fmtDate(ov.last_success.started_at) + (ov.last_success.detail?.method === 'import' ? ' (saved pages)' : ov.last_success.detail?.method === 'fincen' ? ' (automatic, via FinCEN)' : ' (automatic)') : 'never'} · Scores: methodology {ov.methodology_version}</span>
    </div>
    {ov.last_success?.detail?.method === 'fincen' && <Alert tone="info" title="Lists updated automatically from FinCEN">fatf-gafi.org blocks automated access (an anti-bot browser check that the application does not get around), so the lists come from FinCEN’s (U.S. Treasury) report of each FATF plenary decision, published on the same day. They are still FATF’s decisions; each country shows where its status came from. FATF guidance and reports cannot be collected automatically while the block lasts.</Alert>}
    {ov.statement_stale && <Alert tone="warn" title="The latest FATF statement on record may be out of date">The newest statement recorded is from {fmtDay(ov.latest_statement)}. FATF meets in February, June and October — a later decision may not be reflected yet.</Alert>}
    {showImport && <ImportStatements blocked={!!ov.last_check?.detail?.blocked} onDone={load} />}
    <Tabs value={tab} onChange={setTab} tabs={[{ key: 'summary', label: 'Daily summary' }, { key: 'pubs', label: 'Guidance & Publications' }, { key: 'grey', label: 'Grey List' },
      { key: 'black', label: 'Black List' }, { key: 'ratings', label: 'Mutual Evaluation Ratings' }, { key: 'scores', label: 'Country Risk Scores' }, { key: 'method', label: 'Methodology' }]} />
    <div style={{ marginTop: 12 }} key={nonce}>
      {tab === 'summary' && <Summary ov={ov} reload={load} />}
      {tab === 'pubs' && <Publications />}
      {(tab === 'grey' || tab === 'black') && <ListTab listing={tab} onOpen={setOpen} changes={changes} />}
      {tab === 'ratings' && <MutualEvaluations />}
      {tab === 'scores' && <Scores onOpen={setOpen} />}
      {tab === 'method' && <Methodology />}
    </div>
    {open && <CountryModal code={open} onClose={() => setOpen(null)} canEdit={roleAtLeast(auth?.user, 'Reviewer')} onSaved={() => setNonce(n => n + 1)} />}
  </div>
}
