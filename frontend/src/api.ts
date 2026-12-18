// Thin API client.
// Desktop: a per-launch session token is injected into index.html by the local server.
// Web version: the server sets an HttpOnly session cookie at sign-in; state-changing requests carry the CSRF token.
const meta = document.querySelector('meta[name="aml-token"]') as HTMLMetaElement | null
const modeMeta = document.querySelector('meta[name="aml-mode"]') as HTMLMetaElement | null
export const MODE: 'web' | 'desktop' = modeMeta?.content === 'web' ? 'web' : 'desktop'
export const TOKEN = MODE === 'web' ? '' : ((meta?.content && meta.content !== '__AML_TOKEN__') ? meta.content : (localStorage.getItem('aml-dev-token') || ''))
let CSRF = ''
export const setCsrf = (v: string) => { CSRF = v || '' }

export class ApiError extends Error { status: number; constructor(m: string, s: number) { super(m); this.status = s } }

async function req<T>(method: string, path: string, body?: unknown, raw = false): Promise<T> {
  const headers: Record<string, string> = MODE === 'web' ? (method === 'GET' ? {} : { 'X-AML-CSRF': CSRF }) : { 'X-AML-Token': TOKEN }
  let payload: BodyInit | undefined
  if (body instanceof FormData) payload = body
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }
  let r:Response
  try {
    r = await fetch('/api' + path, { method, headers, body: payload, credentials: 'same-origin' })
  } catch {
    const where = MODE==='desktop' ? 'The local AML service is unreachable. Open AML Intelligence once from your usual launcher.' : 'The AML server is unreachable. Check your connection.'
    throw new ApiError(where + (method==='GET'?'':' Check whether your changes were saved before trying again.'),0)
  }
  if (!r.ok) {
    let msg = r.statusText
    let code = ''
    try { const j = await r.json(); msg = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail); code = j.code || '' } catch { /* ignore */ }
    if (MODE === 'web' && ['login_required', 'password_change_required', 'mfa_setup_required'].includes(code) && !path.startsWith('/auth/'))
      window.dispatchEvent(new CustomEvent('aml-auth', { detail: code }))
    throw new ApiError(msg || `Request failed (${r.status})`, r.status)
  }
  if (raw) return r as unknown as T
  const ct = r.headers.get('content-type') || ''
  return (ct.includes('json') ? r.json() : r.text()) as Promise<T>
}

export const api = {
  get: <T = any>(p: string) => req<T>('GET', p),
  post: <T = any>(p: string, b?: unknown) => req<T>('POST', p, b ?? {}),
  put: <T = any>(p: string, b?: unknown) => req<T>('PUT', p, b ?? {}),
  patch: <T = any>(p: string, b?: unknown) => req<T>('PATCH', p, b ?? {}),
  del: <T = any>(p: string) => req<T>('DELETE', p),
  raw: (p: string) => req<Response>('GET', p, undefined, true),
}

export const fileUrl = (p: string) => MODE === 'web' ? `/api${p}` : `/api${p}${p.includes('?') ? '&' : '?'}t=${encodeURIComponent(TOKEN)}`

export async function download(path: string, fallbackName = 'download') {
  const r = await api.raw(path)
  const blob = await r.blob()
  const cd = r.headers.get('content-disposition') || ''
  const m = /filename="([^"]+)"/.exec(cd)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = m ? m[1] : fallbackName
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

export async function waitJob(id: string, onUpdate?: (j: any) => void, signal?: { stop: boolean }): Promise<any> {
  for (;;) {
    const j = await api.get(`/jobs/${id}`)
    onUpdate?.(j)
    if (!['queued', 'running'].includes(j.status) || signal?.stop) return j
    await new Promise(r => setTimeout(r, 700))
  }
}

export const STATUS_TONE: Record<string, string> = {
  'Exact agreement': 'ok', 'Partial agreement': 'ok', 'Possible variation': 'warn', 'Contradictory information': 'bad',
  'Missing information': '', 'Not comparable': '', 'Requires verification': 'warn',
}
export const PRELIM_TONE: Record<string, string> = { strong: 'bad', possible: 'warn', conflicting: 'purple', insufficient: '' }
export const DECISION_TONE: Record<string, string> = {
  'Positive Match': 'bad', 'Possible Match': 'warn', 'False Positive': 'ok', 'Insufficient Information': '', 'Pending Review': 'info', 'Escalated': 'purple',
}
export const PROVIDER_TONE: Record<string, string> = { 'Positive Match': 'bad', 'Possible Match': 'warn', 'False Positive': 'ok', 'Pending Review': 'info' }
export const VERIF_TONE: Record<string, string> = {
  'Verified original source': 'ok', 'Secondary source': 'info', 'Search snippet only': 'warn', 'Inaccessible source': 'bad', 'Unverified claim': 'warn', 'AI-generated interpretation': 'purple',
}
export const fmtDate = (s?: string | null) => s ? new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'
export const fmtDay = (s?: string | null) => s ? new Date(s.length === 10 ? s + 'T00:00:00' : s).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—'
