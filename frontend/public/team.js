// A small, keyboard-accessible companion for both the focused and full menus.
// It exists only while the signed-in application shell is mounted.
const web = document.querySelector('meta[name="aml-mode"]').content === 'web'
const token = document.querySelector('meta[name="aml-token"]').content
const element = (tag, cls, text) => {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text) node.textContent = text
  return node
}
const button = (label, cls, fn) => {
  const b = element('button', cls, label)
  b.type = 'button'
  b.addEventListener('click', fn)
  return b
}
const actions = [
  ['work','My work','Pick up an unassigned case or continue your queue','01'],
  ['new','New case','Add a customer and upload a screening report','02'],
  ['cases','All cases','Find an investigation or change ownership','03'],
  ['analysis','Screening reports','Upload and check extraction against the PDF','04'],
  ['match','Match review','Compare identifiers, inspect evidence and record a decision','05'],
  ['sanctions','Sanctions check','Verify coverage and view possible matches','06'],
  ['evidence','Evidence','Review findings and their original sources','07'],
  ['reports','Reports','Export an investigation report','08'],
  ['updates','Updates','Check sanctions and regulatory changes','09'],
  ['fatf','FATF monitoring','View official statements and internal risk scores','10'],
  ['monitoring','Ongoing monitoring','Rescreen due cases and review changes','11'],
  ['ubo','Beneficial owners','Review ownership and control','12'],
  ['quicksearch','Quick Search','Open manual research tools','13'],
  ['bulk','Bulk screening','Check a spreadsheet of customers','14'],
  ['sources','Sources and coverage','Check source availability and freshness','15']
]
const caseTools = new Set(['analysis','match','sanctions','evidence'])
const questions = [
  'What distinguishes an alias from a transliteration? Give an example.',
  'How can I verify a partial date of birth without assuming an exact match?',
  'What evidence helps resolve similar company names? Give a short checklist.'
]
const help = [
  ['1. Choose a case','Start in My work. Claim an unassigned case or open one already assigned to you. For a new customer, use New case.','work'],
  ['2. Check the original report','Upload the report, confirm the customer details and compare the number of extracted records with the original. Check pages flagged for manual review.','analysis'],
  ['3. Compare the evidence','Review names, dates, identifiers and source links. Missing information needs verification. A name match alone cannot establish identity.','match'],
  ['4. Verify list coverage','Run the selected lists and check the date and status for each one. Refresh stale sources. Treat incomplete coverage as an open issue.','sanctions'],
  ['5. Document your reasoning','Record the decision for each record with supporting evidence. Resolve returned decisions and complete any required supervisor review before closing.','match'],
  ['6. Export and close','Open Reports to export the case. Return to the case, finish follow-up tasks and choose Closed in the status menu.','reports']
]
class TeamTools extends HTMLElement {
  connectedCallback() {
    this.session = new AbortController()
    this.messages = []
    this.caseList = []
    this.user = null
    this.dialog = element('dialog', 'aml-tools-dialog')
    this.dialog.setAttribute('aria-label', 'Workspace tools')
    this.dialog.addEventListener('close', () => {this.caseList = []; this.epoch++})
    this.epoch = 0
    this.findButton = button('Find', 'tool-launch', () => this.open('Find'))
    this.findButton.append(element('kbd','','Ctrl K'))
    this.findButton.title = 'Find a case or tool (Ctrl+K)'
    this.findButton.setAttribute('aria-keyshortcuts', 'Control+K Meta+K')
    const ask = button('Guide', 'tool-launch tool-gpt', () => this.open('Guide'))
    ask.title = 'Open the local guide or ask a question'
    this.replaceChildren(this.findButton, ask, this.dialog)
    window.addEventListener('keydown', ev => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault()
        this.open('Find')
      }
    }, {signal:this.session.signal})
    window.addEventListener('aml-auth', () => this.reset(), {signal:this.session.signal})
    window.addEventListener('hashchange', () => this.dialog.close(), {signal:this.session.signal})
  }
  reset() {
    this.messages = []
    this.user = null
    this.caseList = []
    this.draft = ''
    this.include = false
    this.dialog.close()
    this.dialog.replaceChildren()
  }
  disconnectedCallback() {this.session.abort(); this.reset()}
  async request(path, data) {
    const headers = web ? {} : {'X-AML-Token': token === '__AML_TOKEN__' ? localStorage.getItem('aml-dev-token') || '' : token}
    if (data) {
      headers['Content-Type'] = 'application/json'
      if (web) headers['X-AML-CSRF'] = this.csrf
    }
    const r = await fetch('/api/' + path, {headers, credentials:'same-origin', method:data ? 'POST':'GET',
      body:data ? JSON.stringify(data):undefined, signal:this.session.signal})
    const result = await r.json()
    if (!r.ok) {
      if (r.status === 401) window.dispatchEvent(new CustomEvent('aml-auth', {detail:'login_required'}))
      throw Error(typeof result.detail === 'string' ? result.detail : 'Could not load this tool. Try again.')
    }
    return result
  }
  go(route) {
    const cid = Number(this.getAttribute('case-id'))
    if (caseTools.has(route)) route = cid ? route + '/' + cid : 'cases'
    this.dialog.close()
    location.hash = '#/' + route
  }
  async open(tab) {
    const epoch = ++this.epoch
    const nav = element('div','tool-tabs')
    for (const name of ['Find','Ask GPT','Guide']) {
      const t = button(name,'',() => this.open(name))
      t.setAttribute('aria-pressed',String(name === tab))
      nav.append(t)
    }
    const close = button('×','tool-close', () => this.dialog.close())
    close.setAttribute('aria-label','Close workspace tools')
    nav.append(close)
    const panel = element('div','tool-body')
    panel.setAttribute('aria-live','polite')
    panel.append(element('p','muted','Loading…'))
    this.dialog.replaceChildren(nav, panel)
    if (!this.dialog.open) this.dialog.showModal()
    try {
      const auth = await this.request('auth/status')
      if (this.epoch !== epoch) return
      if (!auth.user || (this.user && auth.user.username !== this.user.username)) {
        this.reset()
        window.dispatchEvent(new CustomEvent('aml-auth', {detail:'login_required'}))
        return
      }
      this.csrf = auth.csrf
      this.user = auth.user
      if (tab === 'Find') {
        const cases = await this.request('team/case-index')
        if (epoch !== this.epoch) return
        this.caseList = cases
        this.find(panel)
      } else if (tab === 'Guide') this.guide(panel)
      else {
        const state = await this.request('assistant')
        if (epoch === this.epoch) this.chat(panel, state)
      }
    } catch (e) {
      panel.replaceChildren(element('p','tool-error',e.message), button('Retry','btn', () => this.open(tab)))
    }
  }
  guide(panel) {
    panel.replaceChildren(element('h2','','From report to decision'),element('p','muted','Local guide · available without an API key'))
    for (const [title, body, route] of help) {
      const b = button(title,'tool-item guide-step', () => this.go(route))
      b.append(element('span','',body))
      panel.append(b)
    }
    panel.append(element('p','muted','Use Ctrl+K to find a page or case. In Match review, use Alt+↑ or Alt+↓ to move between records.'))
  }
  find(panel) {
    const input = element('input','input tool-query')
    input.placeholder = 'Search cases, owners and tools'
    input.setAttribute('aria-label',input.placeholder)
    input.autocomplete = 'off'
    const list = element('div','tool-results')
    const render = () => {
      const q = input.value.toLocaleLowerCase().trim()
      list.replaceChildren()
      const rows = [...actions]
      if (this.user.role === 'Admin') rows.push(['settings','Settings','Manage preferences and OpenAI','16'],['users','Users and access','Manage team accounts','17'])
      const matches = text => q.split(/\s+/).every(word => text.toLocaleLowerCase().includes(word))
      const add = (title, items) => {
        if (!items.length) return
        list.append(element('h4','',title))
        for (const [route, label, detail, no] of items) {
          const b = button('','tool-item', () => this.go(route))
          const col = element('span','tool-text')
          col.append(element('strong','',label), element('span','',detail))
          b.append(element('span','tool-no',no), col, element('span','tool-arrow','→'))
          list.append(b)
        }
      }
      const cases = this.caseList.filter(c => matches([c.ref,c.name,c.owner,c.status].join(' '))).slice(0,q ? 12:3)
        .map(c => ['case/'+c.id, c.name, [c.ref,c.owner || 'Unassigned',c.status].join(' · '),c.demo?'Demo':'Case'])
      if (q) add('Cases',cases)
      add('Tools',rows.filter(row => matches(row.slice(0,3).join(' '))).slice(0,q ? 20:6))
      if (!q) {
        add('Recently updated',cases)
        add('More tools',rows.slice(6))
      }
      if (!list.childElementCount) list.append(element('p','muted','No matches. Try a case reference or a shorter word.'))
    }
    input.oninput = render
    panel.onkeydown = e => {
      const rows = [input, ...list.querySelectorAll('button')]
      const i = rows.indexOf(document.activeElement)
      if (e.key === 'Enter' && i === 0) rows[1]?.click()
      if (['ArrowDown','ArrowUp'].includes(e.key)) {
        e.preventDefault()
        rows[Math.max(0,Math.min(rows.length-1, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus()
      }
    }
    panel.replaceChildren(input,list)
    render()
    input.focus()
  }
  chat(panel, state) {
    const head = element('div','tool-heading')
    head.append(element('h2','','Ask GPT'),button('Clear chat','btn sm', () => {
      this.messages = []; this.draft = ''; this.include = false; this.chat(panel,state)
    }))
    panel.replaceChildren(head,element('p','muted','General guidance from OpenAI · No live list lookup or access to case files. Verify answers with official sources.'))
    if (!state.ready) {
      panel.append(element('p','tool-notice',state.reason))
      if (this.user.role === 'Admin') panel.append(button('Open settings','btn',() => this.go('settings')))
      panel.append(button('Use the local guide','btn primary',() => this.open('Guide')))
      panel.append(element('h3','local-title','Quick answers · written for this guide'))
      const local = [
        'An alias is another name used by the same person. Transliteration writes a name in a different script. Check original spelling, order, additional names and identifiers against the source before drawing conclusions.',
        'Keep the precision of the original date. A matching year is partial evidence. Check the original document, consider day and month ambiguity and look for another independent identifier.',
        'Compare registration numbers and issuing jurisdictions, the legal entity identifier and incorporation dates. Check the original registry entry. Trading names or matching legal suffixes alone cannot establish identity.'
      ]
      questions.forEach((q,i) => {
        const row = element('details','tool-local')
        row.append(element('summary','',q),element('p','',local[i]))
        panel.append(row)
      })
      return
    }
    const feed = element('div','tool-feed')
    feed.setAttribute('role','log')
    for (const m of this.messages) {
      const bubble = element('div','tool-bubble')
      bubble.append(element('strong','','You'),element('p','',m.q),element('strong','',m.model+' · AI guidance'),element('p','',m.a))
      const copy = button('Copy answer','btn sm',async () => {
        try { await navigator.clipboard.writeText(m.a); copy.textContent='Copied' } catch {copy.textContent='Select the text to copy'}
      })
      bubble.append(copy)
      feed.append(bubble)
    }
    const input = element('textarea','input tool-question')
    input.rows = 3
    input.maxLength = 4000
    input.placeholder = 'Ask a general AML question…'
    input.setAttribute('aria-label','General AML question')
    input.value = this.draft || ''
    input.oninput = () => { this.draft = input.value }
    if (!this.messages.length) for (const q of questions) {
      feed.append(button(q,'tool-example',() => {input.value = this.draft = q; input.focus()}))
    }
    const hint = element('p','muted','Leave out names, customer details and confidential information. Check the exact text before sending.')
    const label = element('label','tool-context')
    const include = element('input')
    include.type='checkbox'
    include.checked=!!this.include
    include.onchange=() => { this.include=include.checked }
    label.append(include,document.createTextNode(' Include the last question and answer'))
    const error = element('div','tool-error')
    error.setAttribute('role','alert')
    const review = button('Review before sending','btn primary',async () => {
      const q = input.value.trim()
      if (q.length < 3) {error.textContent='Enter a question first.'; input.focus(); return}
      const last = this.messages.at(-1)
      const question = last && include.checked ? ['Earlier question',last.q,'Earlier answer',last.a,'Follow-up',q].join('\n') : q
      review.disabled = input.disabled = include.disabled = true
      try {
        const preview = await this.request('disclosure/preview',{action:'assistant',params:{question}})
        if (!panel.isConnected) return
        const send = button('Confirm and send','btn primary', async () => {
          if (this.sending) return
          this.sending = send.disabled = edit.disabled = true
          send.textContent = 'Waiting for OpenAI…'
          try {
            const response = await this.request('assistant',{question,disclosure_id:preview.id})
            if (!this.isConnected || !this.user) return
            this.messages = [...this.messages.slice(-7),{q,a:response.answer,model:response.model}]
            this.draft = ''
            this.include = false
            if (panel.isConnected) this.chat(panel,state)
          } catch(e) {
            error.textContent = e.message
            send.textContent = 'Review again to retry'
            edit.disabled = false
          } finally {
            this.sending = false
            if (this.dialog.open && !panel.isConnected && this.dialog.querySelector('.tool-question')) this.open('Ask GPT')
          }
        })
        const edit = button('Edit question','btn',() => this.chat(panel,state))
        panel.replaceChildren(element('h2','','Send to OpenAI?'),element('p','muted','api.openai.com · '+state.model+' · Uses the team API budget.'),
          element('p','tool-preview',preview.items[0].data[0].value),element('p','muted',preview.note),error,edit,send)
        edit.focus()
      } catch(e) { error.textContent=e.message; review.disabled = input.disabled = include.disabled = false }
    })
    if (this.sending) {review.disabled = true; review.textContent='Waiting for your previous answer…'}
    panel.append(feed,hint,input)
    if (this.messages.length) panel.append(label)
    panel.append(error,review)
    input.focus()
    feed.scrollTop = feed.scrollHeight
  }
}
customElements.define('aml-tools', TeamTools)
