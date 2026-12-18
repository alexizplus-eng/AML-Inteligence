import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  Activity, Briefcase, Building2, ChevronLeft, ChevronRight, ClipboardList, Database, FileSearch, FileText, FolderOpen,
  Gauge, Globe, Flag, Inbox, KeyRound, Landmark, Power, ListTodo, BookUser, UserCog, PanelLeftClose, PanelLeftOpen, LayoutDashboard, Moon, Newspaper, PlusCircle, ScrollText, Settings, Shield, ShieldAlert, Stethoscope, Sun, Upload, UserSearch, Users, Scale, Search, Network,
} from 'lucide-react'
import { api, MODE, TOKEN } from './api'
import { AuthGate, UserMenu, roleAtLeast, useAuth } from './auth'
import { DisclosureProvider } from './disclosure'
import UsersPage from './pages/Users'
import QuickSearch from './pages/QuickSearch'
import UboCheck from './pages/UboCheck'
import MyWork from './pages/MyWork'
import { Alert, Badge, Spinner, ToastProvider, cx } from './ui'
import Dashboard from './pages/Dashboard'
import NewInvestigation from './pages/NewInvestigation'
import { ActiveCases, CaseManagement, CaseWorkspace, CustomerDatabase } from './pages/Cases'
import ReportAnalysis from './pages/ReportAnalysis'
import MatchCenter from './pages/MatchCenter'
import Sanctions from './pages/Sanctions'
import Research from './pages/Research'
import Evidence from './pages/Evidence'
import CriteriaCheck from './pages/CriteriaCheck'
import { Bulk, Monitoring } from './pages/Operations'
import Reports from './pages/Reports'
import { ApiManagement, AppSettings, AuditTrail, Diagnostics, Security } from './pages/Admin'
import { NewsInbox, SourceCatalogue } from './pages/News'
import FatfMonitoring from './pages/Fatf'

export type Route = { page: string; id?: number; query: URLSearchParams }
function parseRoute(): Route {
  const h = window.location.hash.replace(/^#\/?/, '')
  const [path, qs] = h.split('?')
  const [page, id] = path.split('/')
  return { page: page || 'work', id: id ? Number(id) : undefined, query: new URLSearchParams(qs || '') }
}
export const go = (path: string) => { window.location.hash = '#/' + path.replace(/^\//, '') }

type Ctx = {
  meta: any; reloadMeta: () => Promise<void>; cases: any[]; reloadCases: () => Promise<void>
  activeCase: number | null; setActiveCase: (id: number | null) => void; route: Route
}
const AppCtx = createContext<Ctx>(null as any)
export const useApp = () => useContext(AppCtx)

// The menu follows the analyst's day: my work → customers and cases → the open case → regulatory change → oversight → admin.
// Case tools appear only when a case is open, under that case's reference.
const NAV: { group: string; role?: 'Reviewer' | 'Admin'; caseTools?: boolean; items: { key: string; label: string; icon: any; needsCase?: boolean; role?: 'Reviewer' | 'Admin'; web?: boolean }[] }[] = [
  { group: 'MY WORK', items: [
    { key: 'work', label: 'My work', icon: ListTodo },
    { key: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  ] },
  { group: 'CUSTOMERS & CASES', items: [
    { key: 'new', label: 'New case', icon: PlusCircle },
    { key: 'cases', label: 'Cases', icon: FolderOpen },
    { key: 'customers', label: 'Customers', icon: BookUser },
    { key: 'ubo', label: 'UBO Check', icon: Network },
    { key: 'quicksearch', label: 'Quick Search (manual)', icon: Search },
  ] },
  { group: 'CASE', caseTools: true, items: [
    { key: 'case', label: 'Case overview', icon: Briefcase, needsCase: true },
    { key: 'analysis', label: 'Screening reports', icon: Upload, needsCase: true },
    { key: 'match', label: 'Match review', icon: UserSearch, needsCase: true },
    { key: 'sanctions', label: 'Sanctions screening', icon: ShieldAlert, needsCase: true },
    { key: 'pep', label: 'PEP & RCA research', icon: Scale, needsCase: true },
    { key: 'adverse', label: 'Adverse media', icon: Newspaper, needsCase: true },
    { key: 'corporate', label: 'Corporate intelligence', icon: Building2, needsCase: true },
    { key: 'criteria', label: 'Client criteria check', icon: ClipboardList, needsCase: true },
    { key: 'evidence', label: 'Evidence & sources', icon: FileSearch, needsCase: true },
  ] },
  { group: 'REGULATORY CHANGE', items: [
    { key: 'ofac', label: 'OFAC sanctions news', icon: Inbox },
    { key: 'regulators', label: 'Regulators news', icon: Landmark },
    { key: 'fatf', label: 'FATF Monitoring', icon: Flag },
    { key: 'sources', label: 'Source catalogue', icon: Globe },
  ] },
  { group: 'OVERSIGHT', items: [
    { key: 'casemgmt', label: 'Case management', icon: Users },
    { key: 'reports', label: 'Reports', icon: FileText },
    { key: 'bulk', label: 'Bulk screening', icon: Database },
    { key: 'monitoring', label: 'Ongoing monitoring', icon: Activity },
    { key: 'audit', label: 'Audit trail', icon: ScrollText, role: 'Reviewer' },
  ] },
  { group: 'ADMINISTRATION', role: 'Admin', items: [
    { key: 'users', label: 'Users & access', icon: UserCog, web: true },
    { key: 'api', label: 'API management', icon: KeyRound },
    { key: 'settings', label: 'Application settings', icon: Settings },
    { key: 'security', label: 'Security & review policy', icon: Shield },
    { key: 'diagnostics', label: 'Diagnostics', icon: Stethoscope },
  ] },
]

const SIMPLE_NAV:typeof NAV=[
  {group:'WORKSPACE',items:[NAV[0].items[0],...NAV[1].items.slice(0,3)]},
  {...NAV[2],items:NAV[2].items.slice(0,3)},
  {group:'RESOURCES',items:[NAV[4].items[1],{key:'updates',label:'Regulatory news',icon:Inbox},{key:'tools',label:'All tools',icon:LayoutDashboard}]},
]
function Tools(){
  const {activeCase}=useApp()
  const {auth}=useAuth()
  const [query,search]=useState('')
  const groups=NAV.filter(g=>roleAtLeast(auth.user,g.role||'Analyst')).map(g=>({...g,items:g.items.filter(i=>
    roleAtLeast(auth.user,i.role||'Analyst') && (!i.web||MODE==='web') &&
    (i.label+' '+i.key+' '+g.group).toLowerCase().includes(query.trim().toLowerCase())
  )})).filter(g=>g.items.length)
  return <div className="col"><h1>All tools</h1><p className="muted">Case tools use the customer selected above. Switch cases before starting a check.</p>
    <input type="search" className="input" placeholder="Find a tool or setting" aria-label="Find a tool" value={query} onChange={e=>search(e.target.value)}/>
    {!groups.length&&<p>No tools found. Try a shorter name.</p>}
    <div className="tools-grid">{groups.map(g=><section className="card card-pad" key={g.group}><h3 className="eyebrow">{g.group}</h3>
      {g.items.map(i=><button className="tool-link" key={i.key} onClick={()=>go(i.needsCase&&activeCase?i.key+'/'+activeCase:i.key)}><i.icon size={17}/>{i.label}<span className="spacer"/><ChevronRight size={14}/></button>)}</section>)}</div></div>
}

export let logoVersion = Date.now()
function Sidebar({ route, collapsed, setCollapsed, pending, logo, newsCount, workCount }: { route: Route; collapsed: boolean; setCollapsed: (b: boolean) => void; pending: number; logo: boolean; newsCount: Record<string, number>; workCount: number }) {
  const { activeCase, cases, meta } = useApp()
  const active = cases.find(x => x.id === activeCase)
  const menu = meta?.settings?.simple_mode === false ? [...NAV,{group:'',items:[SIMPLE_NAV[2].items[2]]}] : SIMPLE_NAV
  const { auth } = useAuth()
  const visible = menu.filter(g => roleAtLeast(auth.user, g.role || 'Analyst') && (!g.caseTools || active))
    .map(g => ({ ...g, items: g.items.filter(it => roleAtLeast(auth.user, it.role || 'Analyst') && (!it.web || MODE === 'web')) }))
  const [small, setSmall] = useState(() => window.matchMedia('(max-width: 1100px)').matches)
  useEffect(() => { const m = window.matchMedia('(max-width: 1100px)'); const h = () => setSmall(m.matches); m.addEventListener('change', h); return () => m.removeEventListener('change', h) }, [])
  collapsed = collapsed && !small        // on tablets the menu slides in at full width
  return <aside className={cx('sidebar', collapsed && 'collapsed')} aria-label="Main navigation">
    <div className="brand">
      {logo && !collapsed ? <span className="logo-pill"><img src={`/logo.png?v=${logoVersion}`} alt="XM" /></span> : <div className="brand-mark" aria-hidden><Shield size={21}/></div>}
      {!collapsed && <div className="brand-text"><b>AML Intelligence</b><small>Screening workspace</small></div>}
    </div>
    <button className="sidebar-toggle" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} title={collapsed ? 'Show menu labels' : 'Hide menu labels'}>
      {collapsed ? <PanelLeftOpen size={18} /> : <><PanelLeftClose size={18} /><span>Collapse menu</span></>}
    </button>
    <nav className="nav">
      {visible.map(g => <div key={g.group} className={g.caseTools ? 'nav-case' : undefined}><div className="nav-group" title={g.caseTools ? active?.profile.full_name : undefined}>
        {g.caseTools ? <>CASE {active?.ref}</> : g.group}</div>
        {g.items.map(it => {
          const Icon = it.icon
          const target = it.needsCase && activeCase ? `${it.key}/${activeCase}` : it.key
          return <button key={it.key} className={cx('nav-item', route.page === it.key && 'active')} onClick={() => go(target)} title={collapsed ? it.label : undefined}>
            <Icon size={17} /><span>{it.label}</span>{it.key === 'work' && workCount > 0 && <em className="count" title="Items waiting for you or past their target">{workCount}</em>}{it.key === 'match' && pending > 0 && <em className="count">{pending}</em>}{(it.key === 'ofac' || it.key === 'regulators' || it.key === 'updates') && newsCount[it.key] > 0 && <em className="count" title="New since your last review">{newsCount[it.key]}</em>}
          </button>
        })}
      </div>)}
    </nav>
    {!collapsed && <div className="sidebar-foot row nowrap">
      <span>Case review · {meta.version}</span>

    </div>}
  </aside>
}

function CaseSwitcher() {
  const { cases, activeCase, setActiveCase, route } = useApp()
  const c = cases.find(x => x.id === activeCase)
  const [open, setOpen] = useState(false)
  const menu=React.useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const outside=(e:PointerEvent)=>{if(!menu.current?.contains(e.target as Node)) setOpen(false)}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[])
  return <div ref={menu} onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}} style={{minWidth:0, position: 'relative' }}>
    <button className="case-pill" onClick={() => setOpen(!open)}  aria-expanded={open}>
      <Briefcase size={15} />
      {c ? <><span className="mono">{c.ref}</span><b>{c.profile.full_name}</b>{c.is_demo && <Badge tone="purple">DEMO</Badge>}</> : <span className="muted">No active case — select one</span>}
    </button>
    {open && <div className="card" style={{ position: 'absolute', top: 40, left: 0, width: 'min(440px, 78vw)', maxHeight: 420, overflow: 'auto', zIndex: 40 }} >
      {cases.length === 0 && <div className="card-pad muted">No cases yet.</div>}
      {cases.map(x => <button style={{display:"block",width:"100%",textAlign:"left"}} key={x.id} className="cand" onClick={() => {
        setActiveCase(x.id); setOpen(false)
        const NEEDS = ['analysis', 'match', 'sanctions', 'pep', 'adverse', 'corporate', 'evidence', 'case', 'criteria']
        if(!NEEDS.includes(route.page)) go("case/"+x.id); else go(`${route.page}/${x.id}`)
      }}>
        <div className="name"><span className="mono small">{x.ref}</span> {x.profile.full_name} {x.is_demo && <Badge tone="purple">DEMO</Badge>}</div>
        <div className="small muted">{x.status} · {x.candidate_count} candidate(s) · {x.subject_type}</div>
      </button>)}
    </div>}
  </div>
}

function AppInner() {
  const [route, setRoute] = useState<Route>(parseRoute())
  const [meta, setMeta] = useState<any>(null)
  const [cases, setCases] = useState<any[]>([])
  const [error, setError] = useState('')
  const [collapsed, setCollapsed] = useState(localStorage.getItem('sidebar-user-choice')==='1' && localStorage.getItem('sidebar') === '1')
  const [activeCase, setActive] = useState<number | null>(Number(localStorage.getItem('activeCase')) || null)
  const [caseError,caseFailure]=useState('')
  const [disconnected,setDisconnected]=useState(false)
  const [retry,retryConnection]=useState(0)
  const request=React.useRef(0)
  const [newsCount, setNewsCount] = useState<Record<string, number>>({})

  const [serverVersion, setServerVersion] = useState('')
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light')
  const [navOpen, setNavOpen] = useState(false)
  useEffect(() => { setNavOpen(false) }, [route.page])

  const reloadMeta = useCallback(async () => { try { logoVersion = Date.now(); setMeta(await api.get('/meta')); setError("") } catch (e: any) { setError(e.message) } }, [])
  // The official logo is fetched in the background at first start; refresh once it has arrived.
  useEffect(() => { if (meta && !meta.settings.logo && meta.settings.auto_official_logo) { const t = setTimeout(reloadMeta, 6000); return () => clearTimeout(t) } }, [meta, reloadMeta])
  const reloadCases = useCallback(async () => {
    const n=++request.current
    try {const cs=await api.get('/cases'); if(n===request.current){setCases(cs);caseFailure('')}}
    catch(e:any){if(n===request.current)caseFailure(e.message)}
  },[])
  useEffect(()=>{reloadMeta()},[reloadMeta])
  // Chromium can pass a new app window to another browser process. The live
  // window owns this authenticated connection, independent of the launcher PID.
  useEffect(()=>{
    if(MODE!=='desktop'||!meta?.desktop_presence||!TOKEN)return
    let disposed=false, pending=false, failed=false
    let later:number|undefined
    const controller=new AbortController()
    async function connect(){
      if(disposed||pending)return
      pending=true
      try{
        const r=await fetch('/api/desktop/window',{headers:{'X-AML-Token':TOKEN},signal:controller.signal,cache:'no-store'})
        if(!r.ok||!r.body)throw new Error()
        const reader=r.body.getReader()
        while(!disposed){
          const part=await reader.read()
          if(part.done)break
          if(disposed)break
          setDisconnected(false)
          if(failed){failed=false;void reloadCases()}
        }
      }catch{ /* A new read will be attempted. Never replay a form submission here. */ }
      finally{
        pending=false
        if(!disposed){
          failed=true
          setDisconnected(true)
          later=window.setTimeout(connect,2500)
        }
      }
    }
    void connect()
    return ()=>{disposed=true;controller.abort();window.clearTimeout(later)}
  },[meta?.desktop_presence,retry,reloadCases])
  useEffect(() => {
    const upd = async () => { try { const n = await api.get('/news/overview'); setNewsCount({ ofac: n.counts_by_scope.ofac.new, regulators: n.counts_by_scope.regulators.new, updates: n.counts.new }) } catch { /* ignore */ } }
    upd(); const t = setInterval(upd, 60000); window.addEventListener('news-changed', upd)
    return () => { clearInterval(t); window.removeEventListener('news-changed', upd) }
  }, [])
  useEffect(() => { const h = () => setRoute(parseRoute()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h) }, [])
  // Tell the user when the server runs a different version from the page they have open (an update arrived, or an old server is running).
  useEffect(() => {
    const check = async () => { try { setServerVersion((await api.get('/health')).version || '') } catch { /* server stopped: shown elsewhere */ } }
    check(); const t = setInterval(check, 60000); return () => clearInterval(t)
  }, [])
  useEffect(() => { reloadCases() }, [route.page])
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme) }, [theme])
  useEffect(() => { localStorage.setItem('sidebar', collapsed ? '1' : '0') }, [collapsed])
  const toggleSidebar = (v: boolean) => { localStorage.setItem('sidebar-user-choice', '1'); setCollapsed(v) }
  useEffect(() => { if (route.id && ['case', 'analysis', 'match', 'sanctions', 'pep', 'adverse', 'corporate', 'evidence', 'criteria'].includes(route.page)) setActive(route.id) }, [route])
  useEffect(() => { if (activeCase) localStorage.setItem('activeCase', String(activeCase)); else localStorage.removeItem('activeCase') }, [activeCase])
  useEffect(() => {
    if (activeCase && cases.length && !cases.some(c => c.id === activeCase)) setActive(null)
    else if (!activeCase && cases.length) setActive(cases[0].id)  // most recently updated case
  }, [cases, activeCase])

  const ctx = useMemo(() => ({ meta, reloadMeta, cases, reloadCases, activeCase, setActiveCase: setActive, route }), [meta, cases, activeCase, route, reloadMeta, reloadCases])

  if (MODE === 'desktop' && !TOKEN) return <div style={{ padding: 40 }}><Alert tone="bad" title="Session token missing.">Open AML Intelligence using START_AML.bat (or <span className="mono">python backend/launcher.py</span>).</Alert></div>
  if (error && !meta) return <div style={{ padding: 40 }}><Alert tone="bad" title={MODE === 'web' ? 'Cannot reach the AML Intelligence server.' : 'Cannot reach the local AML Intelligence service.'}>{error} <button className="btn" onClick={reloadMeta}>Retry</button></Alert></div>
  if (!meta) return <div style={{ padding: 40 }} className="row"><Spinner /> Loading AML Intelligence…</div>

  const caseId = route.id ?? activeCase ?? undefined
  const pages: Record<string, React.ReactNode> = {
    tools:<Tools/>, work: <MyWork />, dashboard: <Dashboard />, new: <NewInvestigation />, cases: <ActiveCases />, case: <CaseWorkspace id={caseId!} />,
    analysis: <ReportAnalysis id={caseId} />, match: <MatchCenter id={caseId} />, sanctions: <Sanctions id={caseId} />,
    pep: <Research id={caseId} mode="pep" />, adverse: <Research id={caseId} mode="adverse" />, corporate: <Research id={caseId} mode="corporate" />,
    evidence: <Evidence id={caseId} />, criteria: <CriteriaCheck id={caseId} />, customers: <CustomerDatabase />, casemgmt: <CaseManagement />, bulk: <Bulk />, monitoring: <Monitoring />,
    reports: <Reports />, audit: <AuditTrail />, users: <UsersPage />, quicksearch: <QuickSearch />, ubo: <UboCheck key={route.id ?? 'list'} id={route.id} />, news: <NewsInbox key="reg" scope="regulators" />, ofac: <NewsInbox key="ofac" scope="ofac" />, updates: <NewsInbox key="all" scope="all" />, regulators: <NewsInbox key="reg" scope="regulators" />, sources: <SourceCatalogue />, fatf: <FatfMonitoring />, api: <ApiManagement />, settings: <AppSettings theme={theme} setTheme={setTheme} />, security: <Security />, diagnostics: <Diagnostics />,
  }
  const flush = route.page === 'match'
  return <AppCtx.Provider value={ctx}>
    <div className={cx('shell', navOpen && 'nav-open')}>
      <div className="nav-scrim" onClick={() => setNavOpen(false)} aria-hidden />
      <Sidebar route={route} collapsed={collapsed} setCollapsed={toggleSidebar} pending={0} logo={!!meta.settings.logo} newsCount={newsCount} workCount={0} />
      <div className="main">
        <header className="topbar">
          <button className="btn ghost icon nav-burger" onClick={() => setNavOpen(!navOpen)} aria-label="Menu"><PanelLeftOpen size={18} /></button>
          <CaseSwitcher />
          <span className="spacer" />
          {meta.four_eyes?.enabled && <Badge tone="info" title="Supervisor approval required for selected decisions">Four-eyes on</Badge>}
          {MODE === 'web' && <Badge tone="info" title="Web version — signed-in session">Web</Badge>}
          {React.createElement('aml-tools', { 'case-id': caseId })}
          <button className="btn ghost icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle dark mode" title="Toggle light / dark theme">{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
          <UserMenu />
          {meta.can_quit && <button className="btn ghost icon" title="Quit AML Intelligence" aria-label="Quit AML Intelligence" onClick={async () => {
            if (!confirm('Stop AML Intelligence for all open windows? Save work in each window first. To close only this window, use its X button.')) return
            try{await api.post('/shutdown')}catch{setDisconnected(true);return} document.body.innerHTML = '<div style="padding:60px;font:16px Segoe UI,sans-serif">AML Intelligence has stopped. You can close this window.</div>'
          }}><Power size={17} /></button>}
        </header>
        {serverVersion && serverVersion !== meta.version && <div className="version-banner" role="status">
          The server is running AML Intelligence <b>{serverVersion}</b> but this page is version <b>{meta.version}</b>.
          <button className="btn sm" onClick={() => window.location.reload()}>Reload the page</button>
          <span className="tiny">If it still shows the old version, close every AML Intelligence window and start it again.</span></div>}
        {disconnected&&<Alert tone="warn">Connection lost. Keep this window open while it reconnects. If the service stopped, start AML Intelligence once and check Cases before submitting again. <button className="btn sm" onClick={()=>{retryConnection(n=>n+1);void reloadCases()}}>Reconnect</button></Alert>}
        {!disconnected&&caseError&&<Alert tone="warn">Case list unavailable. {caseError} <button className="btn sm" onClick={reloadCases}>Retry</button></Alert>}
        <main key={route.page+':'+(NAV[2].items.some(i=>i.key===route.page)?caseId:'')} className={cx('content', flush && 'flush')} id="main">{pages[route.page] ?? <MyWork />}</main>
      </div>
    </div>
  </AppCtx.Provider>
}

export default function App() {
  return <ToastProvider><AuthGate><DisclosureProvider><AppInner /></DisclosureProvider></AuthGate></ToastProvider>
}

export function NeedCase({ page }: { page: string }) {
  const { cases } = useApp()
  return <div className="card card-pad" style={{ maxWidth: 720 }}>
    <h2>Select a case</h2>
    <p className="muted">This workspace works on one investigation at a time. Choose a case below or start a new investigation.</p>
    <div className="col">{cases.slice(0, 12).map(c => <button key={c.id} className="btn" style={{ justifyContent: 'flex-start' }} onClick={() => go(`${page}/${c.id}`)}>
      <span className="mono">{c.ref}</span> {c.profile.full_name} {c.is_demo && <Badge tone="purple">DEMO</Badge>}</button>)}</div>
    <div className="row" style={{ marginTop: 12 }}><button className="btn primary" onClick={() => go('new')}><PlusCircle size={16} />New case</button></div>
  </div>
}
// re-export icons used across pages
export { ClipboardList }
