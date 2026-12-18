// Quick Search inside the application: the same page as AML_Quick_Search.html, shown in a frame.
// The searches open in new tabs from the analyst's own browser (manual search, no automatic screening).
// Each search the analyst opens is recorded in the audit trail.
import { useCallback, useEffect, useRef, useState } from 'react'
import { UserCheck } from 'lucide-react'
import { api } from '../api'
import { useApp } from '../App'
import { Alert, PageHead, useToast } from '../ui'

function first(v: any): string {
  if (Array.isArray(v)) return String(v[0] || '')
  return String(v || '').split(/[,;/]/)[0].trim()
}

export default function QuickSearch() {
  const { cases, activeCase } = useApp()
  const toast = useToast()
  const frame = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)
  const [linked, setLinked] = useState<number | null>(null)
  const [wrong, setWrong] = useState(false)
  const [serverVersion, setServerVersion] = useState('')
  useEffect(() => { if (wrong) api.get('/health').then(h => setServerVersion(h.version || '')).catch(() => setServerVersion('')) }, [wrong])
  const c = cases.find(x => x.id === activeCase)

  const fill = useCallback(() => {
    if (!c || !frame.current?.contentWindow) return
    const p = c.profile || {}
    const company = c.subject_type === 'corporate'
    frame.current.contentWindow.postMessage({
      type: 'aml-qs-prefill', name: p.full_name || '', kind: company ? 'company' : 'individual',
      dob: company ? '' : (p.dob || ''), country: first(company ? p.jurisdiction : (p.residence_country || p.nationalities)),
    }, window.location.origin)
    setLinked(c.id)
  }, [c])

  useEffect(() => {
    const onMsg = async (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || !e.data) return
      if (e.data.type === 'aml-qs-ready') { setReady(true); setLinked(null); return }
      if (e.data.type === 'aml-qs-open') {
        try {
          await api.post('/quicksearch/opened', { url: e.data.url, label: e.data.label, name: e.data.name, kind: e.data.kind, country: e.data.country, case_id: linked })
        } catch (err: any) { toast('The search opened, but it could not be recorded in the audit trail: ' + err.message, 'bad') }
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [linked, toast])

  return <div>
    <PageHead title="Quick Search (manual)"
      desc={<>One-click manual searches: 8 search engines, official sanctions lists, OpenSanctions, GLEIF, ICIJ and company registries. Each search opens in a new tab; you review it yourself. Every search you open is recorded in the audit trail{linked && c ? <> and linked to case <b>{c.ref}</b></> : null}.</>}
      actions={c ? <button className="btn" disabled={!ready} onClick={fill} title="Fill in the name, date of birth and country from the active case">
        <UserCheck size={16} /> Use active case: {c.profile.full_name}
      </button> : undefined} />
    {wrong && <Alert tone="bad" title="Quick Search could not be loaded.">
      The AML Intelligence server did not return the Quick Search page. This usually means the server is still running an older version:
      close the black server window, start <b>START_WEB.bat</b> (or START_AML.bat) again and refresh this page with Ctrl + F5.
      {serverVersion && <> The server that answered is version <b>{serverVersion}</b>; Quick Search needs <b>1.7.1 or later</b>.</>}
      {' '}If it still appears after restarting, an old server is still running in the background: open Task Manager → Details → select
      <b> python.exe</b> → End task, then start again. Meanwhile you can use <b>AML_Quick_Search.html</b> from the AML_Intelligence folder.
    </Alert>}
    <iframe ref={frame} onLoad={() => {
      // Never show the application inside itself: accept only the real Quick Search page.
      let ok = false
      try { ok = !!frame.current?.contentDocument?.getElementById('banner') && frame.current?.contentDocument?.title.includes('Quick Search') } catch { ok = false }
      setWrong(!ok)
      if (!ok && frame.current) frame.current.src = 'about:blank'
    }} src="/quick-search.html" title="AML Quick Search" allow="clipboard-write"
      style={{ display: wrong ? 'none' : 'block', width: '100%', height: 'calc(100vh - 190px)', minHeight: 520, border: '1px solid var(--line)', borderRadius: 12, background: '#fff' }} />
  </div>
}
