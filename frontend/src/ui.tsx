import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Circle, CircleDot, Info, Loader2, Search, X, XCircle } from 'lucide-react'

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

export function Badge({ tone = '', children, title }: { tone?: string; children: React.ReactNode; title?: string }) {
  return <span className={cx('badge', tone)} title={title}>{children}</span>
}

// One status system for the whole application. Each colour has one meaning, with a word and an icon (never colour alone).
export type Status = 'not_started' | 'in_progress' | 'attention' | 'risk' | 'done'
export const STATUS: Record<Status, { label: string; tone: string; Icon: any; help: string }> = {
  not_started: { label: 'Not started', tone: '', Icon: Circle, help: 'Nothing has been done yet.' },
  in_progress: { label: 'In progress', tone: 'info', Icon: CircleDot, help: 'Work has started.' },
  attention: { label: 'Needs you', tone: 'warn', Icon: AlertTriangle, help: 'Waiting for your action.' },
  risk: { label: 'Risk / overdue', tone: 'bad', Icon: XCircle, help: 'A real risk, a failure or a missed target.' },
  done: { label: 'Done', tone: 'ok', Icon: CheckCircle2, help: 'Completed by a person.' },
}
export function StatusBadge({ status, children, title }: { status: Status; children?: React.ReactNode; title?: string }) {
  const st = STATUS[status] || STATUS.not_started
  const Icon = st.Icon
  return <span className={cx('badge', st.tone)} title={title || st.help}><Icon size={12} aria-hidden />{children ?? st.label}</span>
}
// Case status → one of the five statuses.
export const caseStatus = (s: string): Status => s === 'Closed' ? 'done' : s === 'Escalated' ? 'risk' : s === 'Awaiting information' ? 'attention' : s === 'In review' ? 'in_progress' : 'not_started'
export const RISK_TONE: Record<string, string> = { High: 'bad', Medium: 'warn', Low: 'info' }

export function Alert({ tone = 'info', children, title }: { tone?: 'info' | 'warn' | 'bad' | 'ok'; children: React.ReactNode; title?: string }) {
  const Icon = tone === 'bad' ? XCircle : tone === 'warn' ? AlertTriangle : tone === 'ok' ? CheckCircle2 : Info
  return <div className={cx('alert', tone)} role={tone === 'bad' ? 'alert' : 'status'}><Icon size={16} /><div>{title && <b>{title} </b>}{children}</div></div>
}

export function Card({ title, icon, actions, children, pad = true, className, style }: { title?: React.ReactNode; icon?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; pad?: boolean; className?: string; style?: React.CSSProperties }) {
  return <section className={cx('card', className)} style={style}>
    {title && <div className="card-head"><h3>{icon}{title}</h3><div className="row">{actions}</div></div>}
    <div className={pad ? 'card-pad' : ''}>{children}</div>
  </section>
}

export function PageHead({ title, desc, actions }: { title: React.ReactNode; desc?: React.ReactNode; actions?: React.ReactNode }) {
  return <div className="page-head"><div><h1>{title}</h1>{desc && <p>{desc}</p>}</div><div className="row">{actions}</div></div>
}

export function Field({ label, hint, required, children, style }: { label: string; hint?: React.ReactNode; required?: boolean; children: React.ReactNode; style?: React.CSSProperties }) {
  const generated=React.useId()
  const control=React.isValidElement<any>(children)&&typeof children.type==='string'&&['input','textarea','select'].includes(children.type)?children:null
  const id=control?.props.id||generated
  return <div className={cx('field',required&&'req')} style={style}><label htmlFor={control?id:undefined}>{label}</label>
    {control?React.cloneElement(control,{id,'aria-describedby':hint?id+'-hint':control.props['aria-describedby']}):children}
    {hint&&<span className="hint" id={id+'-hint'}>{hint}</span>}</div>
}

export function Empty({ icon, title, children }: { icon?: React.ReactNode; title: string; children?: React.ReactNode }) {
  return <div className="empty">{icon}<b>{title}</b>{children && <div className="small">{children}</div>}</div>
}

export function Spinner({ size = 16 }: { size?: number }) { return <Loader2 size={size} className="spin" /> }

export function Modal({ title, children, footer, onClose, wide }: { title: string; children: React.ReactNode; footer?: React.ReactNode; onClose: () => void; wide?: boolean }) {
  const box=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const prev=document.activeElement as HTMLElement
    if(!box.current?.contains(prev))box.current?.focus()
    return ()=>{if(prev.isConnected)prev.focus()}
  },[])
  useEffect(()=>{
    const h=(e:KeyboardEvent)=>{
      const dialogs=document.querySelectorAll('.modal[role=dialog]')
      if(dialogs[dialogs.length-1]!==box.current||!box.current)return
      if(e.key==='Escape'){e.preventDefault();onClose()}
      if(e.key==='Tab'){
        const targets=Array.from(box.current.querySelectorAll<HTMLElement>('a[href],button,input,textarea,select,summary,[tabindex="0"]')).filter(t=>t.offsetParent!==null&&!t.matches(':disabled'))
        const start=targets[0],end=targets[targets.length-1]
        if(document.activeElement===box.current||document.activeElement===(e.shiftKey?start:end)){
          e.preventDefault();(e.shiftKey?end:start)?.focus()
        }
      }
    }
    window.addEventListener('keydown',h)
    return ()=>window.removeEventListener('keydown',h)
  },[onClose])
  return <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div ref={box} tabIndex={-1} className={cx('modal', wide && 'wide')} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-head row"><h2>{title}</h2><span className="spacer" /><button className="btn ghost icon" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
      <div className="modal-body">{children}</div>
      {footer && <div className="modal-foot">{footer}</div>}
    </div>
  </div>
}

type Toast = { id: number; text: string; tone?: string }
const ToastCtx = createContext<(text: string, tone?: string) => void>(() => {})
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((text: string, tone?: string) => {
    const id = Date.now() + Math.random()
    setItems(x => [...x, { id, text, tone }])
    setTimeout(() => setItems(x => x.filter(t => t.id !== id)), tone === 'bad' ? 8000 : 4000)
  }, [])
  return <ToastCtx.Provider value={push}>{children}<div className="toasts" aria-live="polite">{items.map(t =>
    <div key={t.id} className={cx('toast', t.tone)}>{t.tone === 'bad' ? <XCircle size={16} /> : <CheckCircle2 size={16} />}<span>{t.text}</span></div>)}</div></ToastCtx.Provider>
}
export const useToast = () => useContext(ToastCtx)

export type Col<T> = { key: string; label: string; render?: (r: T) => React.ReactNode; sort?: (r: T) => string | number; width?: number | string }
export function DataTable<T extends { id?: any }>({ rows, cols, onRow, search = true, placeholder = 'Search…', selected, empty = 'No records', maxHeight, toolbar }:
  { rows: T[]; cols: Col<T>[]; onRow?: (r: T) => void; search?: boolean; placeholder?: string; selected?: any; empty?: string; maxHeight?: number | string; toolbar?: React.ReactNode }) {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null)
  const view = useMemo(() => {
    let r = rows
    if (q.trim()) {
      const t = q.toLowerCase()
      r = r.filter(x => JSON.stringify(x).toLowerCase().includes(t))
    }
    if (sort) {
      const c = cols.find(c => c.key === sort.key)
      const f = c?.sort || ((x: any) => String(x[sort.key] ?? ''))
      r = [...r].sort((a, b) => { const A = f(a), B = f(b); return (A < B ? -1 : A > B ? 1 : 0) * sort.dir })
    }
    return r
  }, [rows, q, sort, cols])
  return <div className="col" style={{ gap: 0 }}>
    {(search || toolbar) && <div className="row" style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
      {search && <div className="row nowrap" style={{ flex: 1, minWidth: 220, maxWidth: 380, position: 'relative' }}>
        <Search size={15} style={{ position: 'absolute', left: 9, color: 'var(--faint)' }} />
        <input className="input" style={{ paddingLeft: 30 }} placeholder={placeholder} value={q} onChange={e => setQ(e.target.value)} aria-label="Filter table" />
      </div>}
      <span className="small muted">{view.length} of {rows.length}</span><span className="spacer" />{toolbar}
    </div>}
    <div className="table-wrap" style={{ maxHeight }}>
      <table className="tbl">
        <thead><tr>{cols.map(c => <th key={c.key} style={{ width: c.width }} className="sortable" onClick={() => setSort(s => s?.key === c.key ? { key: c.key, dir: (s.dir * -1) as 1 | -1 } : { key: c.key, dir: 1 })}>
          <span className="row nowrap" style={{ gap: 4 }}>{c.label}{sort?.key === c.key && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</span></th>)}</tr></thead>
        <tbody>
          {view.map((r, i) => <tr key={(r as any).id ?? i} className={cx(onRow && 'clickable', selected !== undefined && (r as any).id === selected && 'selected')} onClick={() => onRow?.(r)}>
            {cols.map(c => <td key={c.key}>{c.render ? c.render(r) : String((r as any)[c.key] ?? '')}</td>)}</tr>)}
          {!view.length && <tr><td colSpan={cols.length}><div className="empty">{empty}</div></td></tr>}
        </tbody>
      </table>
    </div>
  </div>
}

export function Tabs({ tabs, value, onChange }: { tabs: { key: string; label: React.ReactNode }[]; value: string; onChange: (k: string) => void }) {
  return <div className="tabs" role="tablist">{tabs.map(t => <button key={t.key} role="tab" aria-selected={value === t.key} className={cx('tab', value === t.key && 'active')} onClick={() => onChange(t.key)}>{t.label}</button>)}</div>
}

export function JobPanel({ job, onCancel }: { job: any; onCancel?: () => void }) {
  if (!job) return null
  const running = ['queued', 'running'].includes(job.status)
  return <div className="card card-pad col" style={{ gap: 10 }}>
    <div className="row"><b>{job.label}</b>
      <Badge tone={job.status === 'completed' ? 'ok' : job.status === 'failed' ? 'bad' : job.status === 'cancelled' ? 'warn' : 'info'}>{running && <Spinner size={12} />}{job.status}</Badge>
      <span className="muted small">{job.elapsed}s</span><span className="spacer" />
      {running && onCancel && <button className="btn sm" onClick={onCancel} disabled={job.cancel_requested}>{job.cancel_requested ? 'Cancelling…' : 'Cancel'}</button>}
    </div>
    {running && <div className="progress"><div style={{ width: `${Math.max(4, job.progress)}%` }} /></div>}
    {job.message && <div className="small muted">{job.message}</div>}
    {job.sources?.length > 0 && <div className="table-wrap" style={{ maxHeight: 260 }}><table className="tbl"><thead><tr><th>Source</th><th>Status</th><th>Results</th><th>Time</th><th>Detail</th></tr></thead><tbody>
      {job.sources.map((s: any) => <tr key={s.name}><td>{s.name}</td><td><Badge tone={sourceTone(s.status)}>{s.status}</Badge></td><td>{s.results ?? s.hits ?? ''}</td><td className="muted">{s.elapsed}s</td><td className="small muted">{s.detail}</td></tr>)}
    </tbody></table></div>}
    {job.error && <Alert tone="bad" title="Failed.">{job.error}</Alert>}
  </div>
}

export const sourceTone = (s = '') => /^(Completed|OK|Ready)/.test(s) ? 'ok' : /Unavailable|Error|Failed/.test(s) ? 'bad' : /Partial|Deferred|Skipped|Cancel|cached|SIMULATED/.test(s) ? 'warn' : 'info'

export function useSplit(key: string, initial: number, min = 200, max = 900) {
  const [w, setW] = useState<number>(() => Number(localStorage.getItem('split:' + key)) || initial)
  const drag = useRef<{ x: number; w: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const onDown = (e: React.MouseEvent, invert = false) => {
    e.preventDefault(); drag.current = { x: e.clientX, w }; setDragging(true)
    const move = (ev: MouseEvent) => { if (!drag.current) return; const d = (ev.clientX - drag.current.x) * (invert ? -1 : 1); setW(Math.min(max, Math.max(min, drag.current.w + d))) }
    const up = () => { drag.current = null; setDragging(false); window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up)
  }
  useEffect(() => { localStorage.setItem('split:' + key, String(w)) }, [key, w])
  return { w, onDown, dragging }
}

export function Confirm({ title, children, confirmLabel = 'Confirm', danger, onConfirm, onClose, disabled }: { title: string; children: React.ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onClose: () => void; disabled?: boolean }) {
  return <Modal title={title} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className={cx('btn', danger ? 'danger' : 'primary')} onClick={onConfirm} disabled={disabled}>{confirmLabel}</button></>}>{children}</Modal>
}
