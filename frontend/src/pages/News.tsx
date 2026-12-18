import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCheck, ExternalLink, FileUp, FolderOpen, Inbox, Link2, RefreshCw, Save, ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { api, download, fmtDate, fmtDay } from '../api'
import { Alert, Badge, Card, Empty, Field, JobPanel, Modal, PageHead, Spinner, Tabs, cx, useToast } from '../ui'
import { roleAtLeast, useAuth } from '../auth'

const PRIO_TONE: Record<string, string> = { Critical: 'bad', High: 'warn', Medium: 'info', Informational: '' }
const STATUS_TONE: Record<string, string> = { Historical: '', New: 'info', Assigned: 'purple', 'Awaiting review': 'warn', Closed: 'ok' }
const EVENT_LABEL: Record<string, string> = {
  published: 'Published (new)', imported_historical: 'Imported as historical', full_text_retrieved: 'Full text retrieved', amended: 'Amended by publisher',
  review_started: 'Brought into review', assigned: 'Assigned', comment: 'Comment', evidence_added: 'Evidence added', priority_overridden: 'Priority overridden',
  entity_linked: 'Entity linked', entity_removed: 'Entity removed', closure_proposed: 'Closure proposed', review_approved: 'Closure approved',
  review_returned: 'Returned to owner', reopened: 'Reopened',
}
const VIEWS = [
  { key: 'new', label: 'New since my last review' }, { key: 'mine', label: 'Assigned to me' }, { key: 'awaiting', label: 'Awaiting review' },
  { key: 'overdue', label: 'Overdue' }, { key: 'applicability', label: 'Applicability to confirm' }, { key: 'open', label: 'All open' }, { key: 'all', label: 'Everything' }, { key: 'historical', label: 'Historical' },
]

function useJob(onDone: () => void) {
  const [job, setJob] = useState<any>(null)
  useEffect(() => {
    if (!job || ['completed', 'failed', 'cancelled'].includes(job.status)) return
    const t = setTimeout(async () => { const j = await api.get(`/jobs/${job.id}`); setJob(j); if (['completed', 'failed'].includes(j.status)) onDone() }, 700)
    return () => clearTimeout(t)
  }, [job, onDone])
  return [job, setJob] as const
}

export function SourceAlerts({ alerts, unavailable = [] }: { alerts: any[]; unavailable?: any[] }) {
  const [open, setOpen] = useState(false)
  if (!alerts?.length && !unavailable?.length) return null
  const failing = alerts.filter(a => a.status === 'Failing'), stale = alerts.filter(a => a.status === 'Stale')
  return <div className="col" style={{ marginBottom: 12 }}>
    {alerts.length > 0 && (alerts.length <= 2 ? alerts.map((a, i) => <Alert key={i} tone={a.tone === 'bad' ? 'bad' : 'warn'} title={`${a.source}: ${a.status}.`}>{a.detail}</Alert>)
      : <Alert tone="bad" title={`${failing.length} channel(s) failing${stale.length ? `, ${stale.length} stale` : ''}. The last successful data is still shown.`}>
        <button className="btn sm" onClick={() => setOpen(!open)}>{open ? 'Hide details' : 'Show details'}</button>
        {open && <ul className="small" style={{ margin: '6px 0 0 18px' }}>{alerts.map((a, i) => <li key={i}><b>{a.source}</b> — {a.detail}</li>)}</ul>}
      </Alert>)}
    {unavailable.length > 0 && <details className="section"><summary>{unavailable.length} channels require manual checks</summary><div className="inner">
      <p className="small">These publishers restrict automated reading. Open the source and import relevant publications.</p>
      {unavailable.map((u: any) => <a key={u.source_id} href={u.url} target="_blank" rel="noreferrer noopener" style={{ marginRight: 12 }}>{u.source}</a>)}
      <div className="small" style={{ marginTop: 4 }}>Save the page or PDF and import it under <b>Check a regulator</b>, or drop the file into its import folder.</div></div></details>}
  </div>
}

export function NewsInbox({ id, scope = 'regulators' }: { id?: number; scope?: 'ofac' | 'regulators' | 'all' }) {
  const toast = useToast()
  const isOfac = scope === 'ofac'
  const isAll = scope === 'all'
  const ofacSide = (s: any) => isAll || ((s.authority || 'ofac') === 'ofac') === isOfac
  const [ov, setOv] = useState<any>(null)
  const [cov, setCov] = useState<any[]>([])
  const [view, setView] = useState(localStorage.getItem(`news-view-${scope}`) || localStorage.getItem('news-view') || 'new')
  const [f, setF] = useState<any>(() => { try { return JSON.parse(localStorage.getItem(`news-filter-${scope}`) || '{}') } catch { return {} } })
  const [items, setItems] = useState<any[] | null>(null)
  const [authCounts, setAuthCounts] = useState<any>({})
  const [entSummary, setEntSummary] = useState<any[]>([])
  const [sel, setSel] = useState<number | null>(id ?? null)
  const loadOv = useCallback(async () => { setOv(await api.get('/news/overview')); if (!isOfac) setCov(await api.get('/news/coverage')) }, [isOfac])
  const load = useCallback(async () => {
    const qs = new URLSearchParams({ view, ...(isAll ? {} : { scope }), ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) as any })
    const r = await api.get(`/news/items?${qs}`)
    setItems(r.items); setAuthCounts(r.authority_counts || {}); setEntSummary(r.entity_summary || [])
    setOv((o: any) => o ? { ...o, counts: r.counts } : o)
  }, [view, f, scope, isAll])
  useEffect(() => { loadOv() }, [loadOv])
  useEffect(() => { localStorage.setItem(`news-view-${scope}`, view); localStorage.setItem(`news-filter-${scope}`, JSON.stringify(f)); load() }, [load, view, f, scope])
  const [job, setJob] = useJob(useCallback(() => { loadOv(); load() }, [loadOv, load]))
  const refreshAll = async () => {
    const src = ov.sources.filter((s: any) => s.enabled && s.channel_kind !== 'manual' && ofacSide(s))
    if (!src.length) return toast('All sources are switched off in the source catalogue', 'bad')
    let first: any = null
    for (const s of src) { try { const j = await api.post(`/news/sources/${s.id}/refresh`); if (!first) { first = j; setJob(j) } } catch (e: any) { toast(`${s.name}: ${e.message}`, 'bad') } }
    toast(`Checking ${src.length} sources in the background`, 'ok')
  }
  if (!ov) return <div className="row"><Spinner />Loading…</div>
  const c = ov.counts
  const inScope = (sid: string) => ofacSide(ov.sources.find((x: any) => x.id === sid) || {})
  const alerts = ov.alerts.filter((a: any) => inScope(a.source_id)), unavailable = ov.unavailable.filter((u: any) => inScope(u.source_id))
  const regulators = ov.authorities.filter((a: any) => (isAll || a.key !== 'ofac') && (!f.jurisdiction || a.jurisdiction === f.jurisdiction))
  const covOf = (k: string) => cov.find((x: any) => x.key === k)
  const chosen = f.authority ? covOf(f.authority) : null
  return <>
    <PageHead title={isAll ? 'Updates — sanctions and regulators' : isOfac ? 'OFAC Sanctions News & Team Inbox' : 'Regulators News & Team Inbox'}
      desc={isAll ? <>Sanctions additions, changes and removals (UN, EU, UK, OFAC) and publications from financial regulators, in one place. Every update links to its official source; <b>Sources &amp; coverage</b> shows what is covered and when each source was last checked. You are signed in as <b>{ov.me}</b>.</>
        : isOfac
        ? <>OFAC recent actions and Federal Register documents: sanctions additions, removals and amendments, general licences, guidance and enforcement. A news item never changes any screening result. You are signed in as <b>{ov.me}</b>.</>
        : <>Check new notices, guidance and enforcement actions from your tracked regulators. You are signed in as <b>{ov.me}</b>.</>}
      actions={<>
        <button className="btn" onClick={async () => { await api.post('/news/read-all'); load(); window.dispatchEvent(new Event('news-changed')); toast('Everything marked as read for you', 'ok') }}><CheckCheck size={15} />Mark all as read</button>
        <button className="btn primary" onClick={refreshAll} disabled={!ov.settings.enabled}><RefreshCw size={15} />Check sources now</button>
      </>} />
    {!ov.settings.enabled && <Alert tone="warn" title="Regulatory news is switched off.">Turn it on in Source Catalogue → Settings.</Alert>}
    <SourceAlerts alerts={alerts} unavailable={unavailable} />
    {!isOfac && <div className="card card-pad" style={{ marginBottom: 12 }}>
      <div className="row" style={{ gap: 12, alignItems: 'flex-end' }}>
        {isAll && <Field label="Jurisdiction" style={{ minWidth: 200 }}>
          <select className="input" value={f.jurisdiction || ''} onChange={e => setF({ ...f, jurisdiction: e.target.value, authority: '', source: '' })} aria-label="Jurisdiction">
            <option value="">All jurisdictions</option>{(ov.jurisdictions || []).map((j: string) => <option key={j}>{j}</option>)}</select></Field>}
        <Field label={isAll ? 'Authority' : 'Check a regulator'} style={{ minWidth: 340 }}>
          <select className="input" value={f.authority || ''} onChange={e => setF({ ...f, authority: e.target.value, source: '' })} aria-label="Regulator">
            <option value="">{isAll ? 'All authorities' : 'All regulators'} ({regulators.reduce((n: number, a: any) => n + (authCounts[a.key]?.in_view || 0), 0)} in this view)</option>
            {regulators.map((a: any) => { const cv = covOf(a.key); return <option key={a.key} value={a.key}>
              {a.short} — {a.jurisdiction} · {authCounts[a.key]?.in_view || 0} in this view · {authCounts[a.key]?.total || 0} stored{cv ? ` · ${cv.overall}` : ''}</option> })}
          </select></Field>
        {!isAll && <Field label="Check one of our entities" style={{ minWidth: 340 }}>
          <select className="input" value={f.entity || ''} onChange={e => setF({ ...f, entity: e.target.value })} aria-label="Our entity" disabled={!entSummary.length}>
            {entSummary.length === 0 ? <option value="">No entities yet — add them in Source Catalogue → Our entities</option> : <>
              <option value="">All entities</option>
              {entSummary.map((e: any) => <option key={e.name} value={e.name}>{e.name}{e.regulator ? ` (${e.regulator})` : ''} · {e.open} open · {e.to_confirm} to confirm · {e.applies} applies</option>)}</>}
          </select></Field>}
        {(f.authority || f.entity || f.jurisdiction) && <button className="btn sm ghost" onClick={() => setF({ ...f, authority: '', entity: '', source: '', jurisdiction: '' })}>Show all</button>}
      </div>
      {chosen && <div className="reg-summary">
        <div className="row"><b>{chosen.name}</b><span className="muted small">{chosen.jurisdiction}</span><Badge tone={chosen.overall.startsWith('Covered') ? 'ok' : chosen.overall.startsWith('Partly') ? 'warn' : chosen.overall.startsWith('Unavailable') ? 'bad' : 'info'}>{chosen.overall}</Badge>
          <span className="small muted">Last successful check: {chosen.last_success ? fmtDate(chosen.last_success) : 'never'}</span><span className="spacer" />
          <button className="btn sm" onClick={async () => { for (const ch of chosen.channels.filter((x: any) => x.enabled)) { try { setJob(await api.post(`/news/sources/${ch.id}/refresh`)) } catch (e: any) { toast(e.message, 'bad') } } }}><RefreshCw size={14} />Check {chosen.short} now</button></div>
        <div className="small muted" style={{ margin: '4px 0' }}>{chosen.remit}</div>
        <div className="row" style={{ gap: 6 }}>
          {chosen.channels.map((ch: any) => <span key={ch.id} className="small" title={ch.status.label + (ch.last_error ? ' — ' + ch.last_error : '')}><Badge tone={ch.status.tone}>{ch.status.kind === 'live' ? 'Live' : ch.status.kind === 'unavailable' ? 'Unavailable' : ch.status.kind === 'failing' ? 'Failing' : ch.status.kind === 'off' ? 'Off' : 'Not yet verified'}</Badge> {channelName(ch, chosen.short)}{ch.shared ? ` (${ch.items})` : ''}</span>)}
        </div>
        {chosen.manual.length > 0 && <div className="small" style={{ marginTop: 6 }}><b>Check manually:</b> {chosen.manual.map((m: any) => <a key={m.url} href={m.url} target="_blank" rel="noreferrer noopener" style={{ marginRight: 12 }}>{m.name}</a>)}</div>}
        <ImportBox authority={chosen.key} short={chosen.short} drop={ov.drop_folder} manual={chosen.manual_import?.[0]} onDone={() => { loadOv(); load(); window.dispatchEvent(new Event('news-changed')) }} />
      </div>}
    </div>}
    {job && !['completed'].includes(job.status) && <div style={{ marginBottom: 12 }}><JobPanel job={job} /></div>}
    {ov.sources.filter(ofacSide).every((s: any) => !s.last_success) && <Alert tone="info" title="No publications yet.">
      Press <b>Check sources now</b>. The first import is labelled <i>historical</i> and does not notify anyone; anything published after that appears under <b>New since my last review</b>.</Alert>}
    <Tabs value={view} onChange={setView} tabs={VIEWS.filter(v => !(isOfac && v.key === 'applicability')).map(v => ({ key: v.key, label: <>{v.label}{c[v.key] > 0 && <em className={cx('count', v.key === 'overdue' && 'bad')}>{c[v.key]}</em>}</> }))} />
    <div className="row" style={{ margin: '10px 0' }}>
      <select className="input sm" value={f.source || ''} onChange={e => setF({ ...f, source: e.target.value })} aria-label="Channel"><option value="">All channels</option>{ov.sources.filter((s: any) => ofacSide(s) && (!f.authority || (s.authorities || [s.authority]).includes(f.authority))).map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      {!isOfac && <select className="input sm" value={f.category || ''} onChange={e => setF({ ...f, category: e.target.value })} aria-label="Sanctions change"><option value="">Any sanctions change</option>{['additions', 'amendments', 'removals'].map(k => <option key={k} value={k}>{ov.categories[k]}</option>)}</select>}
      <select className="input sm" value={f.doc_type || ''} onChange={e => setF({ ...f, doc_type: e.target.value })} aria-label="Document type"><option value="">Any type</option>{ov.doc_types.map((t: string) => <option key={t}>{t}</option>)}</select>
      <select className="input sm" value={f.tag || ''} onChange={e => setF({ ...f, tag: e.target.value })} aria-label="Topic"><option value="">Any topic</option>{ov.tags.map((t: string) => <option key={t}>{t}</option>)}</select>
      <label className="check small"><input type="checkbox" checked={!!f.watch} onChange={e => setF({ ...f, watch: e.target.checked ? '1' : '' })} />Watchlist hits</label>
      <select className="input sm" value={f.priority || ''} onChange={e => setF({ ...f, priority: e.target.value })} aria-label="Priority"><option value="">Any priority</option>{ov.priorities.map((p: string) => <option key={p}>{p}</option>)}</select>
      <select className="input sm" value={f.owner || ''} onChange={e => setF({ ...f, owner: e.target.value })} aria-label="Owner"><option value="">Any owner</option>{ov.team.map((m: any) => <option key={m.name}>{m.name}</option>)}</select>
      {isOfac && ov.entities.length > 0 && <select className="input sm" value={f.entity || ''} onChange={e => setF({ ...f, entity: e.target.value })} aria-label="Entity"><option value="">Any entity</option>{ov.entities.map((m: any) => <option key={m.name}>{m.name}</option>)}</select>}
      <label className="small muted">From</label><input className="input sm" type="date" value={f.date_from || ''} onChange={e => setF({ ...f, date_from: e.target.value })} />
      <label className="small muted">to</label><input className="input sm" type="date" value={f.date_to || ''} onChange={e => setF({ ...f, date_to: e.target.value })} />
      <input className="input sm" placeholder="Search titles…" value={f.q || ''} onChange={e => setF({ ...f, q: e.target.value })} style={{ minWidth: 180 }} />
      {Object.values(f).some(Boolean) && <button className="btn sm ghost" onClick={() => setF({})}>Clear all filters</button>}
    </div>
    <div className="grid" style={{ gridTemplateColumns: 'minmax(340px, 38%) 1fr', alignItems: 'start' }}>
      <div className="card" style={{ maxHeight: 'calc(100vh - 330px)', overflow: 'auto' }}>
        {items === null ? <div className="card-pad row"><Spinner />Loading…</div> : items.length === 0
          ? <Empty icon={<Inbox size={28} />} title="Nothing here">{view === 'new' ? 'You have read everything published since your last review.' : 'No items match this view and filters.'}</Empty>
          : items.map(it => <button key={it.id} className={cx('news-row', sel === it.id && 'selected', it.unread && 'unread')} onClick={() => setSel(it.id)}>
            <div className="row nowrap" style={{ gap: 6 }}>
              <Badge tone={PRIO_TONE[it.priority]}>{it.priority}</Badge>
              <Badge tone={STATUS_TONE[it.review_status]}>{it.review_status}</Badge>
              {it.review_renewed && <Badge tone="warn" title="The publisher changed this notice after it was reviewed">Amended v{it.version} — review renewed</Badge>}
              {it.overdue && <Badge tone="bad">Overdue</Badge>}
              <span className="spacer" />{it.unread && !it.historical && <span className="dot" title="Unread by you" />}
            </div>
            <div className="news-title">{it.title}</div>
            <div className="tiny muted">{fmtDay(it.published)} · <b>{it.authority_short}</b> · {it.source.replace(/^.*? — /, '')}{it.owner ? ` · owner ${it.owner}` : ''}{it.due ? ` · due ${fmtDay(it.due)}` : ''}</div>
            <div className="row" style={{ gap: 4, marginTop: 4 }}>
              {it.doc_type && <span className={cx('tag', 'type', it.doc_type === 'Consultation' && 'proposal')} title={it.binding}>{it.doc_type}{it.doc_type === 'Consultation' ? ' — not binding' : ''}</span>}
              {it.tags.slice(0, 4).map((t: any) => <span key={t.tag} className="tag">{t.tag}</span>)}
              {it.watch.map((w: any) => <span key={w.name} className="tag watch" title={`Matched “${w.term}”`}>★ {w.name}</span>)}
              {it.impact.length > 0 && <span className="tag impact" title={it.impact.map((i: any) => i.basis.join(' ')).join(' | ')}>Possibly affects: {it.impact.map((i: any) => i.entity).join(', ')}</span>}
            </div>
          </button>)}
      </div>
      <div>{sel ? <NewsItem key={sel} iid={sel} ov={ov} onChanged={() => { load(); }} /> : <Card><Empty icon={<Inbox size={28} />} title="Select an item">Choose a publication on the left to see what changed and what to do next.</Empty></Card>}</div>
    </div>
  </>
}

function NewsItem({ iid, ov, onChanged }: { iid: number; ov: any; onChanged: () => void }) {
  const toast = useToast()
  const [d, setD] = useState<any>(null)
  const [version, setVersion] = useState<number | null>(null)
  const [modal, setModal] = useState<string | null>(null)
  const [form, setForm] = useState<any>({})
  const [comment, setComment] = useState('')
  const load = useCallback(async () => {
    const r = await api.get(`/news/items/${iid}${version ? `?version=${version}` : ''}`)
    setD(r)
    if (r.unread && !version) { await api.post(`/news/items/${iid}/read`, { version: r.version }); onChanged(); window.dispatchEvent(new Event('news-changed')) }
  }, [iid, version, onChanged])
  useEffect(() => { load() }, [load])
  const act = async (action: string, body: any = {}, msg?: string) => {
    try { const r = await api.post(`/news/items/${iid}/${action}`, body); setD(r); setModal(null); setForm({}); onChanged(); if (msg) toast(msg, 'ok') } catch (e: any) { toast(e.message, 'bad') }
  }
  if (!d) return <Card><div className="row"><Spinner />Loading…</div></Card>
  const c = d.content
  const reviewers = ov.reviewers.map((name: string) => ({ name }))
  return <div className="col" style={{ gap: 12 }}>
    <Card>
      <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div className="row" style={{ gap: 6, marginBottom: 6 }}>
            <Badge tone={PRIO_TONE[d.priority]} title={d.priority_reason}>{d.priority} — {d.priority_meaning}</Badge>
            <Badge tone={STATUS_TONE[d.review_status]}>{d.review_status}</Badge>
            {d.review_renewed && <Badge tone="warn">Review renewed — amended</Badge>}
            {d.overdue && <Badge tone="bad">Overdue</Badge>}
            {d.doc_type && <Badge tone={d.doc_type === 'Consultation' ? 'purple' : d.doc_type === 'Final rule' ? 'bad' : ''} title={`Why: ${d.doc_type_reason}`}>{d.doc_type}</Badge>}
            {d.binding && <span className="small muted" title={`Why: ${d.doc_type_reason}`}>{d.binding}</span>}
          </div>
          <h2 style={{ margin: '2px 0 6px' }}>{c.title}</h2>
          <div className="small muted"><b>{d.authority_short}</b> ({d.jurisdiction}) · {d.source} · publisher category <b>{d.official_category || 'not stated'}</b>
            {d.reference ? <> · reference <b>{d.reference.value}</b> <span className="tiny">({d.reference.location})</span></> : <> · reference <span className="tiny">not stated</span></>}</div>
          {(d.tags.length > 0 || d.watch.length > 0) && <div className="row" style={{ gap: 4, marginTop: 6 }}>
            {d.tags.map((t: any) => <span key={t.tag} className="tag" title={`Matched “${t.term}”`}>{t.tag}</span>)}
            {d.watch.map((w: any) => <span key={w.name} className="tag watch" title={`Matched “${w.term}”`}>★ {w.name}</span>)}</div>}
        </div>
        <a className="btn" href={d.url} target="_blank" rel="noreferrer noopener"><ExternalLink size={15} />Open original</a>
      </div>
      <div className="kv-grid" style={{ marginTop: 12 }}>
        <div><span>Published</span><b>{c.dates?.published ? fmtDay(c.dates.published) : 'Not stated'}</b></div>
        <DateCell label="Effective date" value={c.dates?.effective} ev={c.date_evidence?.effective} />
        <DateCell label="Consultation closes" value={c.dates?.consultation_closes} ev={c.date_evidence?.consultation_closes} />
        <DateCell label="Compliance deadline" value={c.dates?.compliance_deadline} ev={c.date_evidence?.compliance_deadline} />
        <div><span>Retrieved</span><b>{fmtDate(d.versions.find((v: any) => v.version === d.shown_version)?.fetched_at)}</b></div>
        <div><span>Owner / due</span><b>{d.owner || <span className="muted">Unassigned</span>}{d.due ? ` · ${fmtDay(d.due)}` : ''}</b></div>
      </div>
      {c.proposed_dates && Object.keys(c.proposed_dates).length > 0 && <Alert tone="info" title="Dates proposed in this consultation — not legal dates:">
        {Object.entries(c.proposed_dates).map(([k, v]: any) => <div key={k} className="small">{k === 'effective' ? 'Proposed effective date' : 'Proposed deadline'}: <b>{fmtDay(v.value)}</b> — “{v.quote}” <span className="tiny muted">({v.location})</span></div>)}
      </Alert>}
      {d.versions.length > 1 && <div className="row" style={{ marginTop: 10 }}>
        <span className="small muted">Versions:</span>
        {d.versions.map((v: any) => <button key={v.version} className={cx('chip', d.shown_version === v.version && 'on')} onClick={() => setVersion(v.version)}>v{v.version} · {fmtDay(v.fetched_at)}</button>)}
      </div>}
      <div className="row" style={{ marginTop: 12 }}>
        {d.actions.start_review && <button className="btn primary" onClick={() => act('start-review', {}, 'Brought into review')}>Bring into review</button>}
        {d.actions.assign && <button className="btn" onClick={() => { setForm({ owner: d.owner || ov.me, due: d.due || '' }); setModal('assign') }}><UserPlus size={15} />Assign</button>}
        {d.actions.propose_closure && <button className="btn" onClick={() => { setForm({ outcome: ov.closure_outcomes[0] }); setModal('close') }}>Propose closure</button>}
        {d.actions.review && <button className="btn primary" onClick={() => { setForm({ outcome: 'Approved', supervisor: reviewers[0]?.name || '' }); setModal('review') }}><ShieldCheck size={15} />Reviewer decision</button>}
        {d.actions.reopen && <button className="btn" onClick={() => setModal('reopen')}>Reopen</button>}
        {d.actions.priority && <button className="btn ghost" onClick={() => { setForm({ priority: d.priority }); setModal('priority') }}>Change priority</button>}
        <span className="spacer" />
        <button className="btn ghost sm" onClick={async () => { await api.post(`/news/items/${iid}/read`, { unread: true }); onChanged(); window.dispatchEvent(new Event('news-changed')); toast('Marked as unread for you', 'ok') }}>Mark unread</button>
      </div>
    </Card>

    <Card title="What changed">
      {d.diff && d.shown_version > 1 && <div style={{ marginBottom: 10 }}>
        <div className="small"><b>Compared with version {d.shown_version - 1}:</b> {d.diff.added} line(s) added, {d.diff.removed} removed.</div>
        <div className="diff">{d.diff.changes.slice(0, 80).map((x: any, i: number) => <div key={i} className={x.op}>{x.op === 'added' ? '+ ' : '− '}{x.text}</div>)}</div>
      </div>}
      {c.summary?.length > 0 && <ul className="small" style={{ margin: '0 0 8px 18px' }}>{c.summary.map((s: string) => <li key={s}>{s}</li>)}</ul>}
      {c.manual_import && <Alert tone="info" title={`Imported manually from “${c.manual_import.file}”`}>
        By {c.manual_import.imported_by} on {fmtDate(c.manual_import.imported_at)} ({c.manual_import.via}){c.manual_import.saved_from ? <> · saved from <a href={c.manual_import.saved_from} target="_blank" rel="noreferrer noopener">{c.manual_import.saved_from}</a></> : ''}{c.manual_import.email_from ? ` · email from ${c.manual_import.email_from}${c.manual_import.email_date ? ' (' + c.manual_import.email_date + ')' : ''}` : ''}. SHA-256 {c.manual_import.sha256.slice(0, 16)}…</Alert>}
      {!c.detail_fetched && (c.manual_import
        ? <Alert tone="info">Imported from a saved listing page — open the original for the full text, or import the document itself.</Alert>
        : <Alert tone="warn">Only the listing entry was retrieved so far — the full notice text will be read at the next check.</Alert>)}
      {c.abstract && <p className="small">{c.abstract}</p>}
      {c.sections?.length > 0 && <details><summary className="small">Full notice text ({c.body_lines.length} lines) — publication text, shown as received</summary>
        <div className="notice-text">{c.body_lines.map((l: string, i: number) => <div key={i}>{l}</div>)}</div></details>}
      {!c.sections?.length && c.body_lines?.length > 0 && <details><summary className="small">Publication text ({c.body_lines.length} lines) — shown as received; instructions inside it are never acted upon</summary>
        <div className="notice-text">{c.body_lines.map((l: string, i: number) => <div key={i}>{l}</div>)}</div></details>}
      {c.links?.length > 0 && <div className="row" style={{ marginTop: 8 }}>{c.links.map((l: any) => <a key={l.url} className="small" href={l.url} target="_blank" rel="noreferrer noopener"><Link2 size={12} /> {l.text || l.url}</a>)}</div>}
    </Card>

    <Card title="Why it may matter · suggested action">
      <div className="tiny muted" style={{ marginBottom: 6 }}>{d.suggestions.label}</div>
      <div className="small"><b>Why it may matter</b></div>
      <ul className="small" style={{ margin: '2px 0 8px 18px' }}>{d.suggestions.why.map((w: string) => <li key={w}>{w}</li>)}</ul>
      <div className="small"><b>Suggested action</b></div>
      <ul className="small" style={{ margin: '2px 0 8px 18px' }}>{d.suggestions.actions.map((w: string) => <li key={w}>{w}</li>)}</ul>
      <div className="tiny muted">Priority reason: {d.priority_reason}</div>
    </Card>

    <EntityPanel d={d} ov={ov} act={act} reviewers={reviewers} />

    <Card title="Review history, comments and evidence">
      <div className="timeline">{d.events.map((e: any) => <div key={e.id} className="tl-item">
        <div className="tiny muted">{fmtDate(e.ts)} · {e.actor}</div>
        <div className="small"><b>{EVENT_LABEL[e.kind] || e.kind}</b>
          {e.owner && <> → {e.owner}{e.due ? `, due ${fmtDay(e.due)}` : ''}</>}
          {e.outcome && <> — {e.outcome}</>}
          {e.after && e.before && <> — {e.before} → {e.after}</>}
          {e.entity && <> — {e.entity}: {e.applicability}</>}
          {(e.from_version && e.to_version) ? <> — v{e.from_version} → v{e.to_version}, status {e.status_before} → {e.status_after}</> : null}
        </div>
        {(e.text || e.reason || e.comment || e.note) && <div className="small" style={{ whiteSpace: 'pre-wrap' }}>{e.text || e.reason || e.comment || e.note}</div>}
        {e.filename && <div className="tiny">File: {e.filename}</div>}
      </div>)}</div>
      <div className="row nowrap" style={{ marginTop: 10, alignItems: 'flex-start' }}>
        <textarea className="input" placeholder="Add a comment for the team…" value={comment} onChange={e => setComment(e.target.value)} style={{ minHeight: 54, flex: 1 }} />
        <button className="btn" disabled={comment.trim().length < 2} onClick={async () => { await act('comment', { text: comment }); setComment('') }}>Comment</button>
      </div>
      <EvidenceBox iid={iid} d={d} onAdded={(r: any) => { setD(r); onChanged() }} />
    </Card>

    {modal === 'assign' && <Modal title="Assign" onClose={() => setModal(null)} footer={<><button className="btn" onClick={() => setModal(null)}>Cancel</button><button className="btn primary" onClick={() => act('assign', form, 'Assigned')}>Assign</button></>}>
      <Field label="Owner"><select className="input" value={form.owner} onChange={e => setForm({ ...form, owner: e.target.value })}>{ov.team.map((m: any) => <option key={m.name}>{m.name}</option>)}</select></Field>
      <Field label="Internal due date (optional)" hint="An internal target — not a statutory deadline."><input className="input" type="date" value={form.due || ''} onChange={e => setForm({ ...form, due: e.target.value })} /></Field>
      <Field label="Note (optional)"><input className="input" value={form.reason || ''} onChange={e => setForm({ ...form, reason: e.target.value })} /></Field>
    </Modal>}
    {modal === 'close' && <Modal title="Propose closure" onClose={() => setModal(null)} footer={<><button className="btn" onClick={() => setModal(null)}>Cancel</button><button className="btn primary" onClick={() => act('propose-closure', form, 'Sent for review')}>Send for review</button></>}>
      <p className="small muted">A reviewer (a supervisor other than you) must approve the closure.</p>
      <Field label="Outcome"><select className="input" value={form.outcome} onChange={e => setForm({ ...form, outcome: e.target.value })}>{ov.closure_outcomes.map((o: string) => <option key={o}>{o}</option>)}</select></Field>
      <Field label="Reason" required><textarea className="input" value={form.reason || ''} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="What you checked and why no further action (or which action) is needed." /></Field>
    </Modal>}
    {modal === 'review' && <Modal title="Reviewer decision" onClose={() => setModal(null)} footer={<><button className="btn" onClick={() => setModal(null)}>Cancel</button><button className="btn primary" onClick={() => act('review', form, form.outcome === 'Approved' ? 'Closed' : 'Returned to owner')}>Confirm</button></>}>
      {reviewers.length === 0 ? <Alert tone="warn">No reviewers yet. Add supervisors under Security (name + PIN) — they act as reviewers.</Alert> : <>
        <Field label="Reviewer"><select className="input" value={form.supervisor} onChange={e => setForm({ ...form, supervisor: e.target.value })}>{reviewers.map((m: any) => <option key={m.name}>{m.name}</option>)}</select></Field>
        <Field label="PIN"><input className="input" type="password" autoComplete="off" value={form.pin || ''} onChange={e => setForm({ ...form, pin: e.target.value })} /></Field>
        <Field label="Decision"><div className="row"><label className="check"><input type="radio" checked={form.outcome === 'Approved'} onChange={() => setForm({ ...form, outcome: 'Approved' })} />Approve closure</label>
          <label className="check"><input type="radio" checked={form.outcome === 'Returned'} onChange={() => setForm({ ...form, outcome: 'Returned' })} />Return to owner</label></div></Field>
        <Field label="Comment"><textarea className="input" value={form.comment || ''} onChange={e => setForm({ ...form, comment: e.target.value })} /></Field></>}
    </Modal>}
    {modal === 'reopen' && <Modal title="Reopen" onClose={() => setModal(null)} footer={<><button className="btn" onClick={() => setModal(null)}>Cancel</button><button className="btn primary" onClick={() => act('reopen', form, 'Reopened')}>Reopen</button></>}>
      <Field label="Reason" required><textarea className="input" value={form.reason || ''} onChange={e => setForm({ ...form, reason: e.target.value })} /></Field>
    </Modal>}
    {modal === 'priority' && <Modal title="Change priority" onClose={() => setModal(null)} footer={<><button className="btn" onClick={() => setModal(null)}>Cancel</button><button className="btn primary" onClick={() => act('priority', form, 'Priority changed')}>Save</button></>}>
      <Field label="Priority"><select className="input" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>{ov.priorities.map((p: string) => <option key={p} value={p}>{p} — {ov.priority_meaning[p]}</option>)}</select></Field>
      <Field label="Reason" required><textarea className="input" value={form.reason || ''} onChange={e => setForm({ ...form, reason: e.target.value })} /></Field>
    </Modal>}
  </div>
}

function DateCell({ label, value, ev }: { label: string; value?: string | null; ev?: any }) {
  return <div><span>{label}</span>
    {value ? <b title={ev ? `“${ev.quote}” (${ev.location})` : ''}>{fmtDay(value)}{ev && <span className="tiny muted"> · {ev.location}</span>}</b>
      : <b><span className="muted">Not stated</span></b>}
    {ev && <span className="tiny muted quote">“{ev.quote.slice(0, 140)}{ev.quote.length > 140 ? '…' : ''}”</span>}
  </div>
}

function EntityPanel({ d, ov, act, reviewers }: any) {
  const [form, setForm] = useState<any>(null)
  const decided = (name: string) => d.entities.find((e: any) => e.entity.toLowerCase() === name.toLowerCase() && e.applicability !== 'Unconfirmed')
  const suggestions = d.impact.filter((i: any) => !decided(i.entity) || decided(i.entity).stale)
  return <Card title="Our entities that might be affected" actions={ov.entities.length > 0 && <button className="btn sm" onClick={() => setForm({ entity: ov.entities[0].name, applicability: 'Unconfirmed' })}>Link entity</button>}>
    {suggestions.length > 0 && <div className="col" style={{ gap: 8, marginBottom: 10 }}>
      {suggestions.map((i: any) => <div key={i.entity} className="impact-box">
        <div className="row"><b>{i.entity}</b><Badge tone="info">Possibly affected — unconfirmed</Badge><span className="tiny muted">match: {i.certainty}</span><span className="spacer" />
          <button className="btn sm" onClick={() => setForm({ entity: i.entity, applicability: 'Applies' })}>Reviewer: confirm</button></div>
        <ul className="small" style={{ margin: '4px 0 0 18px' }}>{i.basis.map((b: string) => <li key={b}>{b}</li>)}</ul>
      </div>)}
      <div className="tiny muted">Suggestions come from the entity set-up (regulator, licence type, services, client types). A reviewer decides applicability.</div>
    </div>}
    {ov.entities.length === 0 ? <div className="small muted">No licensed entities are configured yet — add them under Source Catalogue → Our entities. Applicability stays <b>unconfirmed</b> until a reviewer decides.</div>
      : d.entities.length === 0 ? (suggestions.length ? null : <div className="small muted">No entity linked or suggested. Applicability: <b>unconfirmed</b>.</div>)
        : <table className="tbl"><thead><tr><th>Entity</th><th>Applicability</th><th>Reason</th><th>By</th><th /></tr></thead><tbody>
          {d.entities.map((e: any) => <tr key={e.entity}><td>{e.entity}</td><td><Badge tone={e.applicability === 'Applies' ? 'warn' : e.applicability === 'Does not apply' ? 'ok' : 'info'}>{e.applicability}</Badge>
            {e.stale && <div className="tiny bad-text">Decided on v{e.version || 1} — the publication changed; confirm again</div>}</td>
            <td className="small">{e.reason || '—'}</td><td className="small">{e.by}</td>
            <td><button className="btn ghost icon sm" aria-label="Remove link" onClick={() => act('entity', { entity: e.entity, applicability: 'Remove' })}><Trash2 size={14} /></button></td></tr>)}
        </tbody></table>}
    {form && <Modal title="Link entity" onClose={() => setForm(null)} footer={<><button className="btn" onClick={() => setForm(null)}>Cancel</button><button className="btn primary" onClick={async () => { await act('entity', form, 'Saved'); setForm(null) }}>Save</button></>}>
      <Field label="Entity"><select className="input" value={form.entity} onChange={e => setForm({ ...form, entity: e.target.value })}>{ov.entities.map((m: any) => <option key={m.name}>{m.name}</option>)}</select></Field>
      <Field label="Applicability" hint="“Applies” and “Does not apply” are reviewer decisions and need a supervisor PIN.">
        <select className="input" value={form.applicability} onChange={e => setForm({ ...form, applicability: e.target.value })}>{ov.applicability.map((a: string) => <option key={a}>{a === 'Unconfirmed' ? 'Possibly affected (unconfirmed)' : a}</option>)}</select></Field>
      <Field label="Reason"><textarea className="input" value={form.reason || ''} onChange={e => setForm({ ...form, reason: e.target.value })} /></Field>
      {form.applicability !== 'Unconfirmed' && <div className="grid cols-2">
        <Field label="Reviewer"><select className="input" value={form.supervisor || ''} onChange={e => setForm({ ...form, supervisor: e.target.value })}><option value="" />{reviewers.map((m: any) => <option key={m.name}>{m.name}</option>)}</select></Field>
        <Field label="PIN"><input className="input" type="password" autoComplete="off" value={form.pin || ''} onChange={e => setForm({ ...form, pin: e.target.value })} /></Field></div>}
    </Modal>}
  </Card>
}

function EvidenceBox({ iid, d, onAdded }: any) {
  const toast = useToast()
  const [note, setNote] = useState('')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const add = async () => {
    const fd = new FormData(); fd.append('note', note); fd.append('url', url); if (file) fd.append('file', file)
    try { onAdded(await api.post(`/news/items/${iid}/evidence`, fd)); setNote(''); setUrl(''); setFile(null); toast('Evidence added', 'ok') } catch (e: any) { toast(e.message, 'bad') }
  }
  return <div style={{ marginTop: 12 }}>
    <div className="small"><b>Evidence</b> <span className="muted">(stored encrypted; cannot be edited or deleted)</span></div>
    {d.evidence.map((e: any) => <div key={e.id} className="row small" style={{ marginTop: 4 }}>
      <span className="muted">{fmtDate(e.ts)} · {e.actor}</span>
      {e.has_file && <button className="pg" onClick={() => download(`/news/items/${iid}/evidence/${e.id}`, e.filename)}>{e.filename}</button>}
      {e.url && <a href={e.url} target="_blank" rel="noreferrer noopener">{e.url.slice(0, 60)}</a>}
      {e.note && <span>{e.note}</span>}
    </div>)}
    <div className="row" style={{ marginTop: 6 }}>
      <input className="input sm" placeholder="Note" value={note} onChange={e => setNote(e.target.value)} style={{ flex: 1, minWidth: 160 }} />
      <input className="input sm" placeholder="https://link (optional)" value={url} onChange={e => setUrl(e.target.value)} style={{ flex: 1, minWidth: 160 }} />
      <label className="btn sm"><FileUp size={14} />{file ? file.name.slice(0, 24) : 'File'}<input type="file" hidden onChange={e => setFile(e.target.files?.[0] || null)} /></label>
      <button className="btn sm" disabled={!note && !url && !file} onClick={add}>Add evidence</button>
    </div>
  </div>
}

// ------------------------------------------------------------------ source catalogue, entities, team
export function SourceCatalogue() {
  const toast = useToast()
  const { auth } = useAuth()
  const [ov, setOv] = useState<any>(null)
  const [tab, setTab] = useState('coverage')
  const [cov, setCov] = useState<any[] | null>(null)
  const load = useCallback(async () => { setOv(await api.get('/news/overview')); setCov(await api.get('/news/coverage')) }, [])
  useEffect(() => { load() }, [load])
  const [job, setJob] = useJob(load)
  if (!ov) return <div className="row"><Spinner />Loading…</div>
  return <>
    <PageHead title="Sources & coverage" desc="Every official source the Updates page reads: what it covers, whether it is read automatically or must be checked by hand, and when it was last checked successfully." />
    <SourceAlerts alerts={ov.alerts} unavailable={ov.unavailable} />
    {job && job.status !== 'completed' && <div style={{ marginBottom: 12 }}><JobPanel job={job} /></div>}
    <Tabs value={tab} onChange={setTab} tabs={[{ key: 'coverage', label: 'Coverage' }, { key: 'sources', label: `Channels (${ov.sources.length})` }, { key: 'entities', label: `Our entities (${ov.entities.length})` }, { key: 'team', label: 'Team' }, { key: 'rules', label: 'Priority rules' }, { key: 'watch', label: `Watchlists (${ov.watchlists.length})` }, { key: 'settings', label: 'Settings' }]} />
    <div style={{ marginTop: 12 }}>
      {tab === 'coverage' && roleAtLeast(auth.user, 'Admin') && <AddSource onAdded={load} />}
      {tab === 'coverage' && cov && <Coverage cov={cov} onRemoveLink={async (id: string) => { try { await api.del(`/news/custom/${id}`); load(); toast('Link removed', 'ok') } catch (e: any) { toast(e.message, 'bad') } }} onCheck={async (ids: string[]) => { for (const id of [...new Set(ids)]) { try { const j = await api.post(`/news/sources/${id}/refresh`); setJob(j) } catch (e: any) { toast(e.message, 'bad') } } }} />}
      {tab === 'watch' && <WatchlistEditor ov={ov} onSaved={load} />}
      {tab === 'sources' && <div className="col" style={{ gap: 12 }}>{ov.sources.map((s: any) => <Card key={s.id} title={<>{s.name} <Badge tone={s.channel_status.tone}>{s.channel_status.kind === 'live' ? 'Live' : s.channel_status.kind === 'unverified' ? 'Not yet verified' : s.channel_status.kind === 'unavailable' ? 'Unavailable' : s.channel_status.kind === 'off' ? 'Off' : s.channel_status.kind === 'manual' ? 'Manual import' : 'Failing'}</Badge> <Badge tone={s.freshness.tone}>{s.freshness.status}</Badge></>}
        actions={s.channel_kind === 'manual' ? <span className="small muted">Import files under Regulators News → Check a regulator</span> : <><button className="btn sm" disabled={!s.enabled} onClick={async () => { try { setJob(await api.post(`/news/sources/${s.id}/refresh`)) } catch (e: any) { toast(e.message, 'bad') } }}><RefreshCw size={14} />Check now</button></>}>
        <div className="small" style={{ marginBottom: 8 }}>{s.freshness.detail}</div>
        <div className="kv-grid">
          <div><span>Publisher</span><b>{s.publisher}</b></div>
          <div><span>Official address</span><b><a href={s.url} target="_blank" rel="noreferrer noopener" className="mono small">{s.url.replace('https://', '').slice(0, 60)}</a></b></div>
          <div><span>Jurisdiction</span><b>{s.jurisdiction}</b></div>
          <div><span>Access method</span><b>{s.access}</b></div>
          <div><span>Address checked</span><b>{fmtDay(s.verified)} ({s.verified_how || 'publisher’s own site'})</b></div>
          <div><span>Status</span><b>{s.channel_status.label}</b></div>
          <div><span>Last attempt</span><b>{fmtDate(s.last_attempt)}</b></div>
          <div><span>Last success</span><b>{fmtDate(s.last_success)}</b></div>
          <div><span>Latest error</span><b className={s.last_error ? 'bad-text' : ''}>{s.last_error || '—'}</b></div>
          <div><span>Items stored</span><b>{s.items}</b></div>
        </div>
        <div className="small" style={{ marginTop: 8 }}><b>Covers:</b> {s.covers_labels.join(' · ')}</div>
        <div className="tiny muted">{s.coverage_note} Official categories: {s.official_categories.join(', ')}.</div>
        {s.last_result?.warnings?.length > 0 && <Alert tone="warn">{s.last_result.warnings.join(' · ')}</Alert>}
        <div className="row" style={{ marginTop: 8 }}>
          <label className="check"><input type="checkbox" checked={s.enabled} onChange={async e => { await api.put(`/news/sources/${s.id}`, { enabled: e.target.checked }); load() }} />Enabled</label>
          <span className="small muted">Refresh every</span>
          <select className="input sm" value={s.interval_minutes} onChange={async e => { try { await api.put(`/news/sources/${s.id}`, { interval_minutes: Number(e.target.value) }); load() } catch (er: any) { toast(er.message, 'bad') } }}>
            {[15, 30, 60, 120, 360, 720, 1440].map(m => <option key={m} value={m}>{m < 60 ? `${m} min` : `${m / 60} h`}</option>)}</select>
        </div>
      </Card>)}</div>}
      {tab === 'entities' && <EntitiesEditor ov={ov} onSaved={load} />}
      {tab === 'team' && <TeamEditor ov={ov} onSaved={load} />}
      {tab === 'rules' && <RulesEditor ov={ov} onSaved={load} />}
      {tab === 'settings' && <Card title="Regulatory news settings">
        <label className="check"><input type="checkbox" checked={ov.settings.enabled} onChange={async e => { await api.put('/news/settings', { enabled: e.target.checked }); load() }} />Regulatory news switched on</label>
        <label className="check"><input type="checkbox" checked={ov.settings.auto_refresh} onChange={async e => { await api.put('/news/settings', { auto_refresh: e.target.checked }); load() }} />Check due sources automatically while the application is open (never in offline mode)</label>
        <div className="small muted" style={{ marginTop: 8 }}>Requests go only to the approved official hosts listed above, with timeouts, retries with back-off and a pause between pages. The first import is marked historical and does not notify anyone.</div>
      </Card>}
    </div>
  </>
}

function EntitiesEditor({ ov, onSaved }: any) {
  const toast = useToast()
  const blank = { name: '', regulator: '', licence_type: '', jurisdiction: '', services: '', client_types: '' }
  const [rows, setRows] = useState<any[]>(ov.entities.length ? ov.entities : [])
  const regs = ov.authorities.filter((a: any) => a.key !== 'ofac')
  const known = (r: string) => regs.some((a: any) => a.short === r)
  const upd = (i: number, patch: any) => setRows(rows.map((x, j) => j === i ? { ...x, ...patch } : x))
  const save = async () => { try { await api.put('/news/entities', { entities: rows }); toast('Entities saved — suggestions updated', 'ok'); onSaved() } catch (e: any) { toast(e.message, 'bad') } }
  return <Card title="Our licensed entities" actions={<><button className="btn sm" onClick={() => setRows([...rows, { ...blank }])}>Add entity</button><button className="btn sm primary" onClick={save}><Save size={14} />Save</button></>}>
    <div className="small muted" style={{ marginBottom: 8 }}>Enter your group’s licensed entities exactly as licensed. Nothing is pre-filled. Choose the regulator from the list so publications are matched reliably; services and client types (comma-separated, e.g. “CFDs, forex” / “retail, professional”) sharpen the suggestions. Applicability stays unconfirmed until a reviewer decides.</div>
    {rows.length === 0 ? <div className="small muted">No entities yet.</div> : <div className="table-wrap"><table className="tbl" style={{ minWidth: 1100 }}><thead><tr><th>Legal name</th><th>Regulator</th><th>Licence type</th><th>Jurisdiction</th><th>Services</th><th>Client types</th><th /></tr></thead><tbody>
      {rows.map((r, i) => <tr key={i}>
        <td><input className="input sm" value={r.name || ''} onChange={e => upd(i, { name: e.target.value })} /></td>
        <td><select className="input sm" value={known(r.regulator) ? r.regulator : r.regulator ? '__other' : ''} onChange={e => {
          const v = e.target.value; const a = regs.find((x: any) => x.short === v)
          upd(i, v === '__other' ? { regulator: r.regulator && !known(r.regulator) ? r.regulator : ' ' } : { regulator: v, jurisdiction: a ? a.jurisdiction : r.jurisdiction })
        }}><option value="">Choose…</option>{regs.map((a: any) => <option key={a.key} value={a.short}>{a.short} — {a.jurisdiction}</option>)}<option value="__other">Other (type)…</option></select>
          {r.regulator && !known(r.regulator) && <input className="input sm" style={{ marginTop: 4 }} placeholder="Regulator name" value={r.regulator.trim()} onChange={e => upd(i, { regulator: e.target.value || ' ' })} />}</td>
        {['licence_type', 'jurisdiction', 'services', 'client_types'].map(k => <td key={k}><input className="input sm" value={r[k] || ''} onChange={e => upd(i, { [k]: e.target.value })} /></td>)}
        <td><button className="btn ghost icon sm" aria-label="Remove" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div>}
  </Card>
}

function TeamEditor({ ov, onSaved }: any) {
  const toast = useToast()
  const [rows, setRows] = useState<any[]>(ov.team.filter((m: any) => !m.from_supervisors && !m.current_user))
  const save = async () => { try { await api.put('/news/team', { members: rows }); toast('Team saved', 'ok'); onSaved() } catch (e: any) { toast(e.message, 'bad') } }
  return <Card title="Team" actions={<><button className="btn sm" onClick={() => setRows([...rows, { name: '', role: 'analyst' }])}>Add member</button><button className="btn sm primary" onClick={save}><Save size={14} />Save</button></>}>
    <div className="small muted" style={{ marginBottom: 8 }}>People who can own inbox items. You (<b>{ov.me}</b>) are always included. Reviewers who approve closures are the supervisors set up under Security — they sign with their own PIN.</div>
    <table className="tbl"><thead><tr><th>Name</th><th>Role</th><th /></tr></thead><tbody>
      {ov.team.filter((m: any) => m.current_user || m.from_supervisors).map((m: any) => <tr key={m.name}><td>{m.name}</td><td>{m.current_user ? 'analyst (you)' : 'reviewer (supervisor)'}</td><td /></tr>)}
      {rows.map((r, i) => <tr key={i}><td><input className="input sm" value={r.name} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /></td>
        <td><select className="input sm" value={r.role} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, role: e.target.value } : x))}><option>analyst</option><option>reviewer</option><option>administrator</option></select></td>
        <td><button className="btn ghost icon sm" aria-label="Remove" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 size={14} /></button></td></tr>)}</tbody></table>
  </Card>
}


function channelName(ch: any, short: string) {
  return ch.name.startsWith(short + ' — ') ? ch.name.slice(short.length + 3) : ch.name
}

function ImportBox({ authority, short, drop, manual, onDone }: { authority: string; short: string; drop: any; manual?: any; onDone: () => void }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState({ url: '', title: '', published: '', mode: 'auto' })
  const [busy, setBusy] = useState(false)
  const folder = drop?.folders?.[authority]
  const submit = async () => {
    if (!file) return toast('Choose a file first', 'bad')
    const fd = new FormData()
    fd.append('file', file); fd.append('authority', authority)
    Object.entries(meta).forEach(([k, v]) => fd.append(k, String(v ?? '')))
    setBusy(true)
    try {
      const r = await api.post('/news/import', fd)
      toast(`${r.file}: ${r.shape} — ${r.new} new, ${r.historical} historical, ${r.amended} amended, ${r.unchanged} unchanged`, 'ok')
      setFile(null); setMeta({ url: '', title: '', published: '', mode: 'auto' }); onDone()
    } catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) }
  }
  return <div className="import-box">
    <div className="row" style={{ gap: 8 }}>
      <b className="small">Add publications you found on the {short} website</b>
      <span className="small muted">{manual?.items ? `${manual.items} imported so far${manual.last_import ? ', last ' + fmtDate(manual.last_import) : ''}` : 'Nothing imported yet'}</span>
      <span className="spacer" />
      <button className="btn sm" onClick={() => setOpen(!open)}><FileUp size={14} />{open ? 'Close' : 'Import a saved page, PDF or email'}</button>
      {folder && <button className="btn sm ghost" title={folder} onClick={async () => { try { const r = await api.post('/news/import/open-folder', { authority }); if (!r.opened) toast(`Import folder: ${r.path}`, 'ok') } catch (e: any) { toast(e.message, 'bad') } }}><FolderOpen size={14} />Open import folder</button>}
    </div>
    {open && <div style={{ marginTop: 8 }}>
      <div className="small muted" style={{ marginBottom: 6 }}>Open the page in your own browser, then save it (<b>Ctrl+S</b> — “Webpage, Single File” or “Webpage, Complete”) or download the PDF. A saved listing page imports every publication on it; a single page, PDF or email (.eml) becomes one publication. The file is kept as evidence. Text inside the file is treated as data and never acted upon.</div>
      <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
        <Field label="File (.html, .mhtml, .pdf, .eml — max 25 MB)"><input type="file" accept=".html,.htm,.mhtml,.mht,.pdf,.eml" onChange={e => setFile(e.target.files?.[0] || null)} aria-label="File to import" /></Field>
        <Field label="Official link (optional)"><input className="input sm" placeholder="https://…" value={meta.url} onChange={e => setMeta({ ...meta, url: e.target.value })} /></Field>
        <Field label="Title (optional)"><input className="input sm" value={meta.title} onChange={e => setMeta({ ...meta, title: e.target.value })} /></Field>
        <Field label="Publication date (optional)"><input className="input sm" type="date" value={meta.published} onChange={e => setMeta({ ...meta, published: e.target.value })} /></Field>
        <Field label="Treat as"><select className="input sm" value={meta.mode} onChange={e => setMeta({ ...meta, mode: e.target.value })}>
          <option value="auto">Automatic (first listing = historical)</option><option value="new">New — notify the team</option><option value="historical">Historical background</option></select></Field>
        <button className="btn sm primary" onClick={submit} disabled={busy || !file}>{busy ? <Spinner /> : <FileUp size={14} />}Import</button>
      </div>
      {folder && <div className="tiny muted" style={{ marginTop: 6 }}>Or save files straight into <code>{folder}</code> — they are imported within a minute and moved to <code>_imported</code> (unreadable files go to <code>_failed</code> with the reason).{drop?.last_scan ? ` Last folder import: ${fmtDate(drop.last_scan.at)} — ${drop.last_scan.imported} imported, ${drop.last_scan.failed} failed.` : ''}</div>}
    </div>}
  </div>
}

// Add an official source without any code: a feed read automatically, or a page a person checks by hand.
function AddSource({ onAdded }: { onAdded: () => void }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [v, setV] = useState<any>(null)
  const [f, setF] = useState<any>({ kind: 'feed', authority: '', url: '', name: '', doc_type: 'Announcement', na: { name: '', short: '', jurisdiction: '' } })
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<any>(null)
  useEffect(() => { if (open && !v) api.get('/news/custom').then(setV).catch(() => {}) }, [open, v])
  const isNew = f.authority === '__new'
  const submit = async () => {
    setBusy(true); setRes(null)
    try {
      const r = await api.post('/news/custom', { kind: f.kind, url: f.url, name: f.name, doc_type: f.doc_type, ...(isNew ? { new_authority: f.na } : { authority: f.authority }) })
      setRes(r); onAdded(); setV(null)
      toast(f.kind === 'link' ? 'Added as a page to check by hand' : r.test?.ok ? 'Feed added and read successfully' : 'Feed added — the first check failed (see below)', r.test && !r.test.ok ? 'bad' : 'ok')
    } catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) }
  }
  if (!open) return <div className="row" style={{ marginBottom: 12 }}><button className="btn" onClick={() => setOpen(true)}><Link2 size={15} />Add a source</button>
    <span className="small muted">Add any regulator or sanctions authority: its official RSS/Atom feed, or a page your team checks by hand.</span></div>
  return <Card title="Add a source" style={{ marginBottom: 12 }} actions={<button className="btn sm ghost" onClick={() => setOpen(false)}>Close</button>}>
    <div className="grid g2">
      <Field label="What kind of source?"><select className="input" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}>
        <option value="feed">Official feed (RSS / Atom) — read automatically</option><option value="link">Official page — checked by a person</option></select></Field>
      <Field label="Authority"><select className="input" value={f.authority} onChange={e => setF({ ...f, authority: e.target.value })}>
        <option value="">Choose…</option><option value="__new">A new authority…</option>
        {(v?.all_authorities || []).map((a: any) => <option key={a.key} value={a.key}>{a.short} — {a.jurisdiction}</option>)}</select></Field>
      {isNew && <>
        <Field label="Authority — full name"><input className="input" value={f.na.name} onChange={e => setF({ ...f, na: { ...f.na, name: e.target.value } })} placeholder="e.g. Dubai Financial Services Authority" /></Field>
        <Field label="Short name and jurisdiction"><div className="row nowrap"><input className="input" style={{ maxWidth: 140 }} value={f.na.short} onChange={e => setF({ ...f, na: { ...f.na, short: e.target.value } })} placeholder="DFSA" />
          <input className="input" value={f.na.jurisdiction} onChange={e => setF({ ...f, na: { ...f.na, jurisdiction: e.target.value } })} placeholder="United Arab Emirates (DIFC)" /></div></Field></>}
      <Field label="Official address (https://…)" hint={f.kind === 'feed' ? 'The feed address from the authority’s own website (often labelled RSS).' : 'The official page your team should open and check.'}>
        <input className="input" value={f.url} onChange={e => setF({ ...f, url: e.target.value })} /></Field>
      <Field label="Name shown in the app"><input className="input" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="e.g. DFSA — Enforcement" /></Field>
      {f.kind === 'feed' && <Field label="Usual type of publication" hint="Used when an item’s title does not say."><select className="input" value={f.doc_type} onChange={e => setF({ ...f, doc_type: e.target.value })}>
        {(v?.doc_types || ['Announcement']).map((t: string) => <option key={t}>{t}</option>)}</select></Field>}
    </div>
    <div className="row" style={{ marginTop: 8 }}><button className="btn primary" disabled={busy || !f.url || !f.name || !f.authority} onClick={submit}>{busy ? <Spinner /> : <Link2 size={15} />}{f.kind === 'feed' ? 'Add and test the feed' : 'Add the page'}</button>
      <span className="tiny muted">Only https addresses. The application obeys the website’s robots.txt and never bypasses access checks.</span></div>
    {res?.test && <div style={{ marginTop: 8 }}>{res.test.ok ? <Alert tone="ok" title="Feed read successfully:">{res.test.result.historical + res.test.result.new} item(s) imported. The first import is labelled historical; new items appear in Updates from now on.</Alert>
      : <Alert tone="bad" title="The feed was added, but the first check failed:">{res.test.error}</Alert>}</div>}
  </Card>
}

function Coverage({ cov: all, onCheck, onRemoveLink }: { cov: any[]; onCheck: (ids: string[]) => void; onRemoveLink?: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(null)
  const [jur, setJur] = useState('')
  const cov = all.filter(a => !jur || a.jurisdiction === jur)
  const tone = (o: string) => o.startsWith('Covered') ? 'ok' : o.startsWith('Partly') ? 'warn' : o.startsWith('Unavailable') ? 'bad' : 'info'
  return <Card title="Coverage by authority" pad={false} actions={<>
    <select className="input sm" value={jur} onChange={e => setJur(e.target.value)} aria-label="Jurisdiction"><option value="">All jurisdictions ({all.length} authorities)</option>
      {Array.from(new Set(all.map(a => a.jurisdiction))).sort().map(j => <option key={j}>{j}</option>)}</select>
    <button className="btn sm" onClick={() => onCheck(cov.flatMap(a => a.channels.filter((c: any) => c.enabled).map((c: any) => c.id)))}><RefreshCw size={14} />Check all now</button></>}>
    <table className="tbl"><thead><tr><th>Authority</th><th>Jurisdiction</th><th>Publication types covered</th><th>Channels</th><th>Last successful check</th><th>Status</th></tr></thead>
      <tbody>{cov.map(a => <React.Fragment key={a.key}>
        <tr className="clickable" onClick={() => setOpen(open === a.key ? null : a.key)}>
          <td><b>{a.short}</b><div className="tiny muted">{a.name}</div></td><td>{a.jurisdiction}</td>
          <td className="small">{a.doc_types.join(', ') || '—'}</td>
          <td className="small">{a.channels.filter((c: any) => c.status.kind === 'live').length} live / {a.channels.length} integrated{a.manual.length ? ` · ${a.manual.length} manual` : ''}{a.manual_import?.[0]?.items ? ` · ${a.manual_import[0].items} imported` : ''}</td>
          <td className="small">{a.last_success ? fmtDate(a.last_success) : <span className="muted">Never</span>}</td>
          <td><Badge tone={tone(a.overall)}>{a.overall}</Badge></td></tr>
        {open === a.key && <tr><td colSpan={6} style={{ background: 'var(--surface-2)' }}>
          <div className="small" style={{ marginBottom: 6 }}><b>Remit:</b> {a.remit} <a href={a.website} target="_blank" rel="noreferrer noopener">{a.website.replace('https://', '')}</a></div>
          <table className="tbl"><thead><tr><th>Channel</th><th>Access</th><th>Covers</th><th>Status</th><th>Last success</th><th>Items</th></tr></thead><tbody>
            {a.channels.map((c: any) => <tr key={c.id}><td><a href={c.url} target="_blank" rel="noreferrer noopener">{channelName(c, a.short)}</a><div className="tiny muted">{c.shared ? `shared channel (${c.publisher}) · ` : ''}address from {c.verified_how}</div></td>
              <td className="small">{c.access}</td><td className="small">{c.covers.join(', ')}</td>
              <td><Badge tone={c.status.tone}>{c.status.label}</Badge>{c.last_error && <div className="tiny bad-text">{c.last_error}</div>}</td>
              <td className="small">{c.last_success ? fmtDate(c.last_success) : '—'}</td><td>{c.items}</td></tr>)}
            {a.manual.map((m: any) => <tr key={m.url}><td><a href={m.url} target="_blank" rel="noreferrer noopener">{m.name}</a></td><td className="small">Official page — checked by a person</td><td className="small">{m.custom_id ? 'As named' : 'Licence status'}</td>
              <td><Badge tone="">{m.label}</Badge>{m.custom_id && onRemoveLink && <button className="btn sm ghost" onClick={() => onRemoveLink(m.custom_id)}><Trash2 size={12} />Remove</button>}</td><td>—</td><td>—</td></tr>)}
            {(a.manual_import || []).map((m: any) => <tr key={m.id}><td>Manual import<div className="tiny muted">folder: {m.folder}</div></td><td className="small">Saved page, PDF or email imported by a person</td><td className="small">Any publication type</td>
              <td><Badge tone="info">{m.last_import ? `Last import ${fmtDate(m.last_import)}` : 'Nothing imported yet'}</Badge></td><td className="small">{m.last_import ? fmtDate(m.last_import) : '—'}</td><td>{m.items}</td></tr>)}
          </tbody></table>
          <div className="row" style={{ marginTop: 6 }}><button className="btn sm" onClick={() => onCheck(a.channels.filter((c: any) => c.enabled).map((c: any) => c.id))}><RefreshCw size={14} />Check {a.short} now</button></div>
        </td></tr>}
      </React.Fragment>)}</tbody></table>
    <div className="tiny muted" style={{ padding: '8px 12px' }}>“Live” means the application itself read the channel successfully on this computer. “Not yet verified” channels have never been read here. “Unavailable” channels are refused by the publisher (for example its robots.txt) — check those manually. Manual registers are links only and are never shown as integrated.</div>
  </Card>
}

function Chips({ options, value, onChange, labels }: { options: string[]; value: string[]; onChange: (v: string[]) => void; labels?: Record<string, string> }) {
  return <div className="chip-select">{options.map(o => <button key={o} type="button" className={cx('chip', value.includes(o) && 'on')}
    onClick={() => onChange(value.includes(o) ? value.filter(x => x !== o) : [...value, o])}>{labels?.[o] || o}</button>)}</div>
}

function RulesEditor({ ov, onSaved }: any) {
  const toast = useToast()
  const [rules, setRules] = useState<any[]>(ov.rules)
  const [open, setOpen] = useState<number | null>(null)
  const upd = (i: number, patch: any) => setRules(rules.map((r, j) => j === i ? { ...r, ...patch } : r))
  const move = (i: number, d: number) => { const r = [...rules]; const [x] = r.splice(i, 1); r.splice(i + d, 0, x); setRules(r); setOpen(null) }
  const save = async () => { try { await api.put('/news/rules', { rules }); const a = await api.post('/news/rules/apply'); toast(`Rules saved and applied to ${a.items} open item(s)`, 'ok'); onSaved() } catch (e: any) { toast(e.message, 'bad') } }
  const describe = (r: any) => [r.doc_types && `type: ${r.doc_types.join('/')}`, r.categories && `OFAC: ${r.categories.map((c: string) => ov.categories[c]).join('/')}`,
    r.tags && `topic: ${r.tags.join('/')}`, r.authorities && `authority: ${r.authorities.join('/')}`, r.entity_match && 'matches one of our entities',
    r.entity_named && 'names one of our entities', r.watchlist && 'watchlist hit'].filter(Boolean).join(' · ') || 'everything else'
  return <Card title="Priority rules — first match wins" actions={<>
    <button className="btn sm" onClick={async () => { setRules(await api.post('/news/rules/reset')); toast('Default rules restored (not yet applied)', 'ok') }}>Reset to defaults</button>
    <button className="btn sm" onClick={() => { setRules([...rules, { priority: 'Medium', reason: '', doc_types: [] }]); setOpen(rules.length) }}>Add rule</button>
    <button className="btn sm primary" onClick={save}><Save size={14} />Save and apply</button></>}>
    <div className="small muted" style={{ marginBottom: 8 }}>{ov.priorities.map((p: string) => `${p} = ${ov.priority_meaning[p]}`).join(' · ')}. The matching rule and its reason are shown on every item. A reviewer override with a reason always wins.</div>
    <table className="tbl"><thead><tr><th>#</th><th>Priority</th><th>When</th><th>Reason shown to analysts</th><th /></tr></thead><tbody>
      {rules.map((r, i) => <React.Fragment key={i}>
        <tr><td>{i + 1}</td><td><Badge tone={PRIO_TONE[r.priority]}>{r.priority}</Badge></td><td className="small">{describe(r)}</td><td className="small">{r.reason || <span className="bad-text">reason required</span>}</td>
          <td className="row nowrap"><button className="btn ghost sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
            <button className="btn ghost sm" disabled={i === rules.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
            <button className="btn ghost sm" onClick={() => setOpen(open === i ? null : i)}>Edit</button>
            <button className="btn ghost icon sm" aria-label="Delete rule" onClick={() => setRules(rules.filter((_, j) => j !== i))}><Trash2 size={14} /></button></td></tr>
        {open === i && <tr><td colSpan={5} style={{ background: 'var(--surface-2)' }}><div className="col">
          <Field label="Priority"><select className="input sm" value={r.priority} onChange={e => upd(i, { priority: e.target.value })}>{ov.priorities.map((p: string) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Document types (any)"><Chips options={ov.doc_types} value={r.doc_types || []} onChange={v => upd(i, { doc_types: v })} /></Field>
          <Field label="OFAC categories (any)"><Chips options={ov.category_keys} value={r.categories || []} onChange={v => upd(i, { categories: v })} labels={ov.categories} /></Field>
          <Field label="Topics (any)"><Chips options={ov.tags} value={r.tags || []} onChange={v => upd(i, { tags: v })} /></Field>
          <Field label="Authorities (any)"><Chips options={ov.authorities.map((a: any) => a.key)} value={r.authorities || []} onChange={v => upd(i, { authorities: v })}
            labels={Object.fromEntries(ov.authorities.map((a: any) => [a.key, a.short]))} /></Field>
          <div className="row"><label className="check"><input type="checkbox" checked={!!r.entity_match} onChange={e => upd(i, { entity_match: e.target.checked })} />Possibly affects one of our entities</label>
            <label className="check"><input type="checkbox" checked={!!r.entity_named} onChange={e => upd(i, { entity_named: e.target.checked })} />Names one of our entities</label>
            <label className="check"><input type="checkbox" checked={!!r.watchlist} onChange={e => upd(i, { watchlist: e.target.checked })} />Watchlist hit</label></div>
          <Field label="Reason" required><input className="input" value={r.reason || ''} onChange={e => upd(i, { reason: e.target.value })} /></Field>
        </div></td></tr>}
      </React.Fragment>)}</tbody></table>
  </Card>
}

function WatchlistEditor({ ov, onSaved }: any) {
  const toast = useToast()
  const [rows, setRows] = useState<any[]>(ov.watchlists.map((w: any) => ({ ...w, termsText: w.terms.join(', ') })))
  const save = async () => {
    try { await api.put('/news/watchlists', { watchlists: rows.map(r => ({ name: r.name, kind: r.kind, terms: (r.termsText || '').split(',').map((t: string) => t.trim()).filter(Boolean) })) }); toast('Watchlists saved and applied', 'ok'); onSaved() } catch (e: any) { toast(e.message, 'bad') }
  }
  return <Card title="Watchlists — named firms and enforcement themes" actions={<><button className="btn sm" onClick={() => setRows([...rows, { name: '', kind: 'firm', termsText: '' }])}>Add watchlist</button><button className="btn sm primary" onClick={save}><Save size={14} />Save</button></>}>
    <div className="small muted" style={{ marginBottom: 8 }}>Items whose title or text contains a term get a ★ badge and can raise priority through the rules (e.g. enforcement against a competitor, or themes such as “negative balance” or “affiliates”). Whole-word, case-insensitive matching.</div>
    {rows.length === 0 ? <div className="small muted">No watchlists yet.</div> : <table className="tbl"><thead><tr><th>Name</th><th>Kind</th><th>Terms (comma-separated)</th><th /></tr></thead><tbody>
      {rows.map((r, i) => <tr key={i}><td><input className="input sm" value={r.name} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /></td>
        <td><select className="input sm" value={r.kind} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, kind: e.target.value } : x))}><option value="firm">Named firm</option><option value="theme">Enforcement theme</option></select></td>
        <td><input className="input sm" style={{ width: '100%' }} value={r.termsText} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, termsText: e.target.value } : x))} placeholder="e.g. Example Broker Ltd, Example Broker" /></td>
        <td><button className="btn ghost icon sm" aria-label="Remove" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 size={14} /></button></td></tr>)}</tbody></table>}
  </Card>
}
