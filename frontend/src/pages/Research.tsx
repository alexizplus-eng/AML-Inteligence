import { useEffect, useMemo, useState } from 'react'
import { Building2, ExternalLink, Globe, Newspaper, Scale } from 'lucide-react'
import { api, waitJob } from '../api'
import { NeedCase, useApp } from '../App'
import { Alert, Badge, Card, Empty, JobPanel, PageHead, Spinner, useToast } from '../ui'
import { ConsentModal, FindingCard } from './MatchCenter'

const MODES: Record<string, { title: string; icon: any; cats: string[]; desc: string; limits: string[] }> = {
  pep: { title: 'PEP & RCA research', icon: Scale, cats: ['PEP', 'RCA', 'Public information'],
    desc: 'Public-source discovery of public roles and reported family links for individual candidates.',
    limits: ['Sources: UK Parliament members, Wikidata position-held claims and Wikidata family links to public-role holders, plus encyclopedia search.',
      'This is NOT comprehensive global PEP or RCA screening. Absence of results does not mean a person is not a PEP or RCA.',
      'A public role or a family link is a lead; confirm office, dates, jurisdiction and the applicable PEP/RCA definition from original sources.'] },
  adverse: { title: 'Adverse media', icon: Newspaper, cats: ['Adverse media', 'News', 'Official / regulatory', 'Search engine'],
    desc: 'Targeted news and official-source searches for financial-crime topics, with multilingual (English/Greek) adverse keywords.',
    limits: ['GDELT covers roughly the last three months of indexed news; RSS sources cover recent items only. Optional keyed APIs are off until you enable them.',
      'Topic and legal-stage labels are keyword hints. Distinguish allegation, investigation, charge, conviction and acquittal by reading the original article.',
      'Negative news about a similarly named person is not adverse information about the customer unless identity is established.'] },
  corporate: { title: 'Corporate intelligence', icon: Building2, cats: ['Corporate', 'Official / regulatory', 'Public information'],
    desc: 'Legal-entity records (GLEIF LEI), official notices and registry lookups for corporate candidates and customers.',
    limits: ['GLEIF covers entities that hold an LEI. Company registries without an open API are offered as manual browser searches only.',
      'Directors, shareholders and UBOs must be verified in the official registry of the relevant jurisdiction.'] },
}

export default function Research({ id, mode }: { id?: number; mode: 'pep' | 'adverse' | 'corporate' }) {
  const M = MODES[mode]
  const [c, setC] = useState<any>(null)
  const [cat, setCat] = useState<any>(null)
  const [picked, setPicked] = useState<number[]>([])
  const [consent, setConsent] = useState(false)
  const [job, setJob] = useState<any>(null)
  const [links, setLinks] = useState<{ name: string; items: any[] } | null>(null)
  const [topic, setTopic] = useState('')
  const { meta } = useApp()
  const toast = useToast()
  const load = () => id && api.get(`/cases/${id}`).then(x => {
    setC(x)
    setPicked(p => p.length ? p : x.candidates.filter((k: any) => ['Positive Match', 'Possible Match'].includes(k.decision?.decision || k.provider_classification)).map((k: any) => k.id))
  })
  useEffect(() => { load(); api.get('/research/catalogue').then(setCat) }, [id])
  const catOf = useMemo(() => Object.fromEntries((cat?.sources || []).map((s: any) => [s.name, s.category])), [cat])
  if (!id) return <NeedCase page={mode} />
  if (!c || !cat) return <div className="row"><Spinner /> Loading…</div>
  const findings = c.findings.filter((f: any) => M.cats.includes(catOf[f.source] || '') || (f.is_simulated && (mode === 'adverse' ? f.source_type !== 'Corporate' : mode === 'corporate' ? f.source_type === 'Corporate' : false))
    || (mode === 'adverse' && (f.topic || []).length > 0))
  const topics = Array.from(new Set(findings.flatMap((f: any) => [...(f.topic || []), ...(f.legal_stage ? [f.legal_stage] : [])]))) as string[]
  const shown = topic ? findings.filter((f: any) => (f.topic || []).includes(topic) || f.legal_stage === topic) : findings
  const candName = (kid: number) => c.candidates.find((k: any) => k.id === kid)?.name
  const pepSkip = mode === 'pep' && c.subject_type === 'corporate'
  return <>
    <PageHead title={<span className="row"><M.icon size={20} />{M.title}</span>} desc={<>{M.desc} Case <b>{c.ref}</b> — {c.profile.full_name}.</>}
      actions={<button className="btn primary" disabled={!picked.length || pepSkip || meta.settings.offline_mode} onClick={() => setConsent(true)}><Globe size={16} />Research {picked.length} candidate(s)</button>} />
    <div className="grid" style={{ gridTemplateColumns: 'minmax(280px, 1fr) minmax(0, 2.4fr)', alignItems: 'start' }}>
      <div className="col" style={{ gap: 14 }}>
        <Card title="Candidates to research">
          <div className="col">{c.candidates.map((k: any) => <label key={k.id} className="check"><input type="checkbox" checked={picked.includes(k.id)} onChange={e => setPicked(e.target.checked ? [...picked, k.id] : picked.filter(x => x !== k.id))} />
            <span className="small"><b>{k.name}</b> <span className="muted">#{k.seq} · {k.decision?.decision || k.provider_classification}</span>
              <button className="btn ghost sm" style={{ minHeight: 20, padding: '0 4px' }} onClick={async e => { e.preventDefault(); setLinks({ name: k.name, items: await api.get(`/research/links?name=${encodeURIComponent(k.name)}`) }) }}>manual links</button></span></label>)}
            {!c.candidates.length && <span className="small muted">No candidates. Import a screening report first.</span>}
          </div>
          <p className="tiny muted">Pre-selected: candidates classified Positive or Possible Match by the provider or the analyst.</p>
        </Card>
        <Card title="Coverage & limitations"><ul className="list-plain small">{M.limits.map((l, i) => <li key={i}>{l}</li>)}</ul>
          {pepSkip && <Alert tone="info">This is a corporate case — PEP/RCA connectors apply to individuals and are skipped.</Alert>}
          {meta.settings.offline_mode && <Alert tone="warn">Offline mode is on (Settings): external research is disabled.</Alert>}</Card>
        {mode === 'corporate' && c.subject_type === 'corporate' && <Card title="Ownership & control (from customer profile)">
          {['directors', 'shareholders', 'ubos'].map(k => <div key={k} className="small" style={{ marginBottom: 6 }}><b>{({ directors: 'Directors', shareholders: 'Shareholders', ubos: 'UBOs' } as any)[k]}:</b> {c.profile[k] || <span className="muted">not recorded</span>}</div>)}
          <p className="tiny muted">Screen each director/UBO as a separate individual investigation where required by your procedures.</p></Card>}
        {links && <Card title={`Manual searches — ${links.name}`}><div className="col" style={{ gap: 4 }}>
          {links.items.filter(l => mode !== 'corporate' || /Official|Corporate|Companies|Open|GLEIF/i.test(l.engine + l.topic)).map((l, i) => <a key={i} className="small" href={l.url} target="_blank" rel="noopener noreferrer">{l.engine} — {l.topic} <ExternalLink size={11} /></a>)}
          <span className="tiny muted">Manual browser searches — not automatic integrations. Record relevant results in Evidence & Sources.</span></div></Card>}
      </div>
      <div className="col" style={{ gap: 12 }}>
        {job && <JobPanel job={job} onCancel={() => api.post(`/jobs/${job.id}/cancel`)} />}
        {topics.length > 0 && <div className="chip-select"><button className={`chip ${!topic ? 'on' : ''}`} onClick={() => setTopic('')}>All ({findings.length})</button>
          {topics.map(t => <button key={t} className={`chip ${topic === t ? 'on' : ''}`} onClick={() => setTopic(t)}>{t}</button>)}</div>}
        {shown.length === 0 ? <Card><Empty icon={<M.icon size={28} />} title="No findings recorded for this category">Run research for selected candidates. Failed or skipped sources are shown in the run panel — never as “no results”.</Empty></Card> :
          shown.map((f: any) => <FindingCard key={f.id} f={f} caseId={id} verification={meta.verification} onChanged={load} showCandidate={f.candidate_id ? `candidate: ${candName(f.candidate_id)}` : 'case-level'} />)}
        {c.runs.filter((r: any) => r.kind === 'research').slice(0, 3).map((r: any) => <details key={r.id} className="section"><summary>Research run for “{r.candidate_name}” — {r.lead_count} lead(s), {r.errors.length} error(s)</summary>
          <div className="inner"><table className="tbl"><tbody>{Object.entries(r.statuses).map(([s, v]: any) => <tr key={s}><td className="small">{s}</td><td><Badge tone={/Completed/.test(v.status) ? 'ok' : /Unavailable|Error/.test(v.status) ? 'bad' : 'warn'}>{v.status}</Badge></td><td className="small">{v.results}</td></tr>)}</tbody></table>
            {r.errors.map((e: any, i: number) => <div key={i} className="tiny muted">{e.source}: {e.error}</div>)}</div></details>)}
      </div>
    </div>
    {consent && <ConsentModal caseId={id} cands={c.candidates.filter((k: any) => picked.includes(k.id))} subjectType={c.subject_type} defaultCategories={M.cats} onClose={() => setConsent(false)}
      onStarted={async j => { setConsent(false); setJob(j); const d = await waitJob(j.id, setJob); load(); if (d.status === 'completed') toast('Research complete — results are unverified leads', 'ok') }} />}
  </>
}
