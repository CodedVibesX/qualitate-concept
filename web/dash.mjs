import * as engine from './study-engine.mjs'
import { meta, studies } from './study-data.mjs'

const reducers = Object.fromEntries(['setStudy','toggleFilter','setFilter','clearFilters','setRange','setTheme','setTab','advance','reset']
  .map(key => [key, engine[key]]))
let state = engine.defaultState()
let previousTab = 'research'
let mounted, paused = false
const listeners = new Set()
export const getState = () => state
export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function dispatch(name, ...args) {
  if (!Object.hasOwn(reducers, name)) throw new TypeError('Unknown study action')
  return commit(reducers[name](state, ...args))
}
function commit(next) {
  const previous = state
  state = next
  if (previous.tab !== 'report') previousTab = previous.tab
  for (const fn of listeners) fn(state, previous)
  return state
}
export function openInterviews(options) {
  mounted?.open(options)
}

function node(tag, cls, ...children) {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  el.append(...children)
  return el
}
const icons = {
  reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  fullscreen:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  'exit-fullscreen':'M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3',
  pause:'M8 5v14m8-14v14',resume:'M7 4v16l12-8Z'
}
function toolLabel(el,label,icon) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  const path = document.createElementNS(svg.namespaceURI,'path')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  path.setAttribute('d',icons[icon])
  svg.append(path)
  el.replaceChildren(svg,label)
}
function button(name, label, action, cls) {
  const el = node('button', cls, label)
  el.type = 'button'
  if (name) el.dataset.control = name
  if (icons[name]) toolLabel(el,label,name)
  el.onclick = action
  return el
}
function link(label, href, cls) {
  const el = node('a', cls, label)
  el.href = href
  return el
}
function metric(el, type, { k, n, pct, theme, kind, value, dim, week }) {
  el.dataset.metric = type
  for (const [key,v] of Object.entries({ k, n, pct, theme, kind, value, dim, week })) {
    if (v != null && n !== 0) el.dataset[key] = v
  }
  if (!n) el.dataset.withheld = 'empty'
  else if (n < engine.SMALL || (type === 'scope-n' && k < engine.SMALL)) el.dataset.withheld = 'small'
  return el
}
const count = engine.countText
function scopeCount({ n, baseN, matchLine }) {
  const el = metric(node('strong','dash-count',matchLine),'scope-n',{k:n,n:n?baseN:0})
  if (n && n < engine.SMALL) el.append(' · Small group')
  return el
}
function sample(label = meta.label, note = meta.note) {
  const b = node('b','',label)
  b.dataset.sampleLabel = ''
  return node('div','dash-sample',b,node('span','',note))
}
function audienceName(scope) {
  return scope.audience.parts.length ? scope.audience.label : 'All audiences'
}

// The instead payload can be a subgroup or a historical week. Run the
// engine over those exact records so the heading uses that group's base.
function insteadHeading(scope, ids, title) {
  const selected = new Set(ids)
  const interviews = scope.study.interviews.filter(row=>selected.has(row.id))
  const group = engine.createEngine([{...scope.study,interviews}])
  const {n} = group.scope({...state,range:'all',filters:{}})
  const theme = scope.study.themes.find(t=>t.label===title)
  const subject = theme ? 'names '+theme.label.toLowerCase() : 'gives this answer'
  return (n===1 ? 'This interview does not '+(theme?'name '+theme.label.toLowerCase():'give this answer')
    : 'None of these '+n+' interviews '+subject)+'. Here is what they said.'
}

function insteadOptions(title, scope, note) {
  return {instead:scope.records.map(r=>r.id),title,note}
}
function findingOptions(f, title, {note,scope=engine.scope(state)}={}) {
  if (!f.k) return insteadOptions(title,scope,note)
  if (f.kind==='outcome') {
    const yes = scope.study.outcome.values.find(v=>v.id==='yes')
    return {title:title+' · '+yes.label, outcome:yes.id, ids:f.ids, count:engine.count(f)}
  }
  return {title,note,ids:f.ids,theme:f.theme,count:engine.count(f),
    exceptions:f.kind==='against'?[]:f.againstIds}
}
// A contrast names its two roles in the engine sentence, in comparison order.
function contrastRoles(study, finding) {
  const text = finding.text.toLowerCase()
  const roles = study.dims.role
  return [roles.find(r=>text.startsWith(r.label.toLowerCase())),
    roles.find(r=>text.includes(' for '+r.label.toLowerCase()+'.'))]
}
function findingButton(f, title, extra = {}) {
  const el = button('open-interviews','', () => openInterviews(findingOptions(f,title,extra)), 'dash-finding')
  const parts = f.text.split(/(\d+ of \d+ interviews?(?: \(\d+%\))?)/g)
  parts.forEach((p,i) => el.append(i%2 ? node('mark','',p) : p))
  el.append(node('span','dash-read','Open the interviews'))
  return metric(el,'finding',f)
}
function clearAudience() {
  dispatch('clearFilters')
}
function emptyScope() {
  return node('div','dash-empty',node('p','','No interviews match this audience and date range.'),
    button('clear-filters','Clear filters',clearAudience))
}
const ui = { contrastRoles, insteadOptions, node, button, link, metric, count, scopeCount, sample, findingButton, citation, emptyScope }

function metadata(row) {
  return node('div','dash-by',row.role+' · '+row.industry+' · '+row.size,
    node('span','dash-date',row.weekLabel))
}
function disclosure(row, outcome=false) {
  const details = node('details','',node('summary','','More from this interview'))
  const passages = outcome ? [row.passage,...row.others] : row.others
  for (const p of passages.filter(Boolean)) {
    details.append(node('div','dash-by',p.sideLabel),node('q','',p.text))
  }
  if (!outcome) details.append(node('div','dash-by',studies.find(s=>s.id===state.study).outcome.label),node('q','',row.plan.text))
  return details
}
function citation(row, contrary=false) {
  const el = node('div','dash-cite')
  el.append(node('b','',contrary ? 'Points the other way' : row.passage.sideLabel))
  const details = disclosure(row)
  details.children[0].after(metadata(row))
  el.append(node('div','dash-by',row.title+' · '+row.company),node('q','',row.passage.text),details)
  return el
}
function excerpt(row, {outcome,interview,instead}={}, preview=false) {
  const el = node('article','dash-excerpt')
  el.dataset.interview = row.id
  el.dataset.week = row.week
  if (!interview) el.append(node('div','dash-by',row.title+' · '+row.company))
  const details = disclosure(row,outcome)
  if (preview) details.firstChild.after(metadata(row))
  else el.append(metadata(row))
  if (instead) el.append(node('b','',row.passage.sideLabel))
  const quote = outcome ? row.plan : row.passage
  if (quote) el.append(node('q','',quote.text))
  details.open = !!interview
  el.append(details)
  return el
}
function evidenceList(rows, purpose, options) {
  const list = node('div','dash-list')
  list.dataset.interviews = options.instead ? 'instead' : purpose
  const {count:totals,outcome,instead} = options
  const heading = purpose==='exceptions' ? 'Interviews that point the other way'
    : instead ? options.heading : outcome ? 'Stated plans'
    : rows[0].passage?.sideLabel || 'Interviews'
  const head = node('div','dash-list-head',node('b','',heading))
  if (totals) head.append(metric(node('span','',totals.text),'interview-count',totals))
  list.append(head)
  const first = 6
  for (const row of rows.slice(0,first)) list.append(excerpt(row,options))
  if (rows.length > first) {
    const more = button('show-all','Show all', () => {
      const added = rows.slice(first).map(row=>excerpt(row,options))
      more.replaceWith(...added)
      added[0].tabIndex = -1
      added[0].focus({preventScroll:true})
    })
    list.append(more)
  }
  return list
}

function interviewPanel(root, grid, view, phone) {
  const panel = node('aside','dash-panel')
  panel.tabIndex = -1
  panel.dataset.interviewPanel = ''
  panel.setAttribute('aria-labelledby','dash-evidence-title')
  grid.append(panel)
  let opener, embedded, savedPreview, place
  function clear() {
    savedPreview = null
    if (opener) {
      opener.removeAttribute('data-dash-selected')
      opener = null
    }
    if (panel.parentNode !== grid) grid.append(panel)
    embedded?.remove()
    embedded = null
    panel.hidden = true
    panel.replaceChildren()
    delete panel.dataset.open
    grid.classList.remove('dash-split')
  }
  function close() {
    const back = opener
    const restore = savedPreview
    clear()
    if (restore) {
      panel.replaceChildren(...restore)
      panel.hidden = false
      position()
    }
    if (back?.isConnected) {
      back.focus({preventScroll:true})
      if (root.dataset.fullscreen) root.scrollTop = place
      else window.scrollTo({top:place,behavior:'instant'})
    } else root.querySelector('[aria-selected=true]')?.focus()
  }
  function position() {
    if (panel.hidden) return
    if (panel.parentNode !== grid) grid.append(panel)
    embedded?.remove()
    embedded = null
    const inline = phone.matches && view.contains(opener) && !panel.contains(opener)
    grid.classList.toggle('dash-split', !phone.matches)
    if (phone.matches && state.tab==='monitor' && !panel.dataset.open) {
      view.querySelector('.chartWeeks')?.after(panel)
    }
    if (!inline) return
    const tr = opener.closest('tr')
    if (tr) {
      const td = node('td','',panel)
      td.colSpan = tr.cells.length
      embedded = node('tr','dash-inline',td)
      tr.after(embedded)
    } else {
      const row = opener.closest('.chartWeeks') || opener.closest('.dash-answer, [data-metric]') || opener
      row.after(panel)
    }
  }
  panel.addEventListener('keydown',event=>{
    if (event.key==='Tab' && event.shiftKey && opener &&
        (event.target===panel || event.target===panel.querySelector('[data-control=close-interviews]'))) {
      event.preventDefault()
      close()
    }
  })
  function open(options, preview=false) {
    const {title,note,ids=[],theme,exceptions=[],count:totals,interview,from,instead,outcome} = options
    const scope = engine.scope(state)
    const source = document.activeElement
    const nested = panel.contains(source) && opener
    const back = nested || source
    const previous = !panel.hidden && !panel.dataset.open ? [...panel.children] : savedPreview
    if (!preview && !nested) place = root.dataset.fullscreen ? root.scrollTop : window.scrollY
    clear()
    if (!preview) savedPreview = previous
    if (!preview && back !== document.body) {
      opener = back
      if (!previous?.some(el=>el.contains(back))) opener.dataset.dashSelected = 'true'
    }
    const rows = instead ? engine.instead(state,instead) : interview ?
      engine.evidence(state,[interview],from.theme) : engine.evidence(state,ids,theme)
    const contrary = engine.evidence(state,exceptions,theme)
    const first = rows[0]
    const opposite = totals && exceptions.length ? engine.againstCount({...totals,againstIds:exceptions}) : undefined
    const heading = instead && first && insteadHeading(scope,instead,title)
    const h = node('h3','',interview && first ? first.title+' · '+first.company : title || 'Interviews')
    h.id = 'dash-evidence-title'
    const head = node('div',interview?'dash-panel-head dash-person':'dash-panel-head',h)
    if (!preview) {
      panel.dataset.open = 'true'
      head.append(button('close-interviews',back?.closest('[data-dash-compact]')?'Back to finding':'Close',close))
    }
    panel.hidden = false
    panel.append(head)
    if (interview && first) {
      // Only attach a count to the full list if the engine identifies this exact finding.
      const finding = engine.sentence(state,from.theme)
      const totals = finding?.text===from.text ? engine.count(finding) : undefined
      const context = from.text
      panel.append(node('p','dash-by',context),
        button('open-interviews','Open the interviews',()=>open({
          title:from.title,ids:from.ids,theme:from.theme,count:totals,exceptions:totals?finding.againstIds:[]
        }),'dash-read'),excerpt(first,options))
    } else {
      panel.append(node('div','dash-by',note?.replace(scope.study.subject,audienceName(scope)) || audienceName(scope)+' · '+scope.period.label))
      if (!first) {
        const empty = node('div','dash-list','No interviews match this selection.')
        empty.dataset.interviews = 'evidence'
        panel.append(empty)
      } else if (preview) {
        if (totals && state.tab!=='monitor') {
          const read = button('open-interviews',totals.text,()=>open(options),'dash-peek')
          read.setAttribute('aria-label',totals.text+' Open the interviews.')
          head.append(metric(read,'interview-count',totals))
        }
        if (instead) panel.append(node('b','',heading))
        const previewRows = [first,state.tab==='monitor' && contrary.length ? contrary[0] : rows[1]].filter(Boolean)
        for (const row of previewRows) {
          const item = excerpt(row,options,true)
          if (!instead && !outcome && (state.tab==='monitor' || row.stance==='against'))
            item.prepend(node('b','',row.passage.sideLabel))
          panel.append(item)
        }
        const actions = node('div','dash-preview-actions')
        if (state.tab!=='research' || instead) {
          const all = button('open-interviews','Open the interviews',()=>open(options),'dash-read')
          if (totals && state.tab==='monitor') {
            all.append(node('span','',totals.text))
            metric(all,'interview-count',totals)
          }
          actions.append(all)
        }
        if (contrary.length) {
          const against = button('open-interviews','Interviews that point the other way',()=>open({
            title,note,theme,ids:exceptions,count:opposite
          }),'dash-read')
          if (opposite) {
            against.append(node('span','',opposite.text))
            metric(against,'interview-count',opposite)
          }
          actions.append(against)
        }
        if (actions.childElementCount) panel.append(actions)
      } else {
        panel.append(evidenceList(rows,'evidence',{...options,heading}))
        if (contrary.length) panel.append(evidenceList(contrary,'exceptions',{count:opposite}))
      }
    }
    panel.append(node('div','dash-foot',link('Book a demo','#/book-a-demo','dash-cta')))
    position()
    if (!preview) {
      panel.focus({preventScroll:true})
      panel.scrollIntoView({block:'start',behavior:'instant'})
    }
  }
  return {panel, clear, close, open, position}
}

function fullScreen(root, toggle, signal) {
  let native = false, pageY
  function reflect(on) {
    toggle.dataset.control = on ? 'exit-fullscreen' : 'fullscreen'
    toolLabel(toggle,on?'Exit full screen':'Full screen',toggle.dataset.control)
    if (on) root.dataset.fullscreen = 'true'
    else delete root.dataset.fullscreen
  }
  function exit() {
    if (!root.dataset.fullscreen) {
      if (document.fullscreenElement===root) document.exitFullscreen().catch(()=>{})
      return
    }
    native = false
    reflect(false)
    const restore = ()=>{
      if (!root.isConnected || signal.aborted || root.dataset.fullscreen) return
      toggle.focus({preventScroll:true})
      window.scrollTo({top:pageY,behavior:'instant'})
    }
    restore()
    requestAnimationFrame(restore)
    if (document.fullscreenElement === root) document.exitFullscreen().then(restore,restore)
  }
  toggle.onclick = async () => {
    if (root.dataset.fullscreen) return exit()
    pageY = window.scrollY
    reflect(true)
    try {
      await root.requestFullscreen()
      native = true
      if (!root.dataset.fullscreen || signal.aborted) exit()
    } catch {
      // Keep the same fixed, scrollable root when native full screen is unavailable.
    }
  }
  document.addEventListener('fullscreenchange',()=>{
    if (native && document.fullscreenElement !== root) exit()
  },{signal})
  root.addEventListener('click',e=>{ if (e.target.closest('a[href]')) exit() },{signal})
  return exit
}

const tabs = {research:'Research Agent', interviews:'AI Interviews', monitor:'Continuous Monitoring', report:'Report'}
const explanations = {
  "research": "The real Research Agent answers a question from interviews and cites its sources. This sample shows that last step for one prepared question: findings counted from sample interviews, each with its excerpts.",
  "interviews": "In the real product an AI interviewer talks with vetted experts and adapts its follow up questions. This sample starts after that: the finished interviews, who was interviewed and what they named.",
  "monitor": "The real product follows new interviews on a schedule and sends alerts and briefings. This sample adds one week at a time and applies one simple sample rule.",
  "report": "A plain summary of the sample study. It is not the format of the company's own briefings."
}
const platform = {research:'research-agent',interviews:'ai-moderated-interviews',monitor:'continuous-monitoring'}
function explain(host,tab) {
  host.replaceChildren(node('span','',explanations[tab]))
  if (!platform[tab]) return
  const source = link('Qualitate (opens another site in a new tab)','https://www.qualitate.io/platform/'+platform[tab])
  source.target = '_blank'
  source.rel = 'noopener noreferrer'
  host.append(source)
}

const dimensions = {role:'All roles', industry:'All industries', size:'All sizes'}
const ranges = {all:'All weeks so far',last4:'Last four weeks',latest:'Latest week'}

function select(name, label, onChange) {
  const el = node('select')
  el.dataset.control = name
  el.setAttribute('aria-label',label)
  el.onchange = () => onChange(el.value)
  return el
}
function controls(root, grid) {
  const toggle = button('fullscreen','Full screen')
  const motion = button('motion','Pause motion')
  const tools = node('div','dash-tools',motion,button('reset','Reset',()=>dispatch('reset')),toggle)
  const title = node('h2','dash-title')
  title.tabIndex = -1
  const study = select('study','Study question',v=>dispatch('setStudy',v))
  for (const s of studies) study.add(new Option(s.title,s.id))
  const picker = node('div','dash-picker',title,study)
  const tablist = node('div','dash-tabs')
  tablist.setAttribute('role','tablist')
  tablist.setAttribute('aria-label','Working sample')
  const buttons = Object.entries(tabs).map(([key,label])=>{
    const b = button('tab',label,()=>dispatch('setTab',key))
    b.id = 'dash-tab-'+key
    b.dataset.value = key
    b.setAttribute('role','tab')
    b.setAttribute('aria-controls',grid.id)
    return b
  })
  tablist.append(...buttons)
  tablist.onkeydown = e=>{
    const i = buttons.indexOf(e.target)
    const next = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:-1}[e.key]
    if (next == null) return
    e.preventDefault()
    const b = buttons.at(next % buttons.length)
    b.focus()
    b.click()
  }
  const filters = node('div','dash-fields',node('b','','Audience'))
  filters.id = 'dash-audience'
  const dropdowns = Object.keys(dimensions).map(dim=>{
    const el = select('filter-'+dim,dim==='size'?'Company size':dim==='role'?'Role':'Industry',
      v=>dispatch('setFilter',dim,v?[v]:[]))
    filters.append(el)
    return {dim,el}
  })
  const range = select('range','Date range',v=>dispatch('setRange',v))
  for (const [key,label] of Object.entries(ranges)) range.add(new Option(label,key))
  filters.append(range)
  const clear = button('clear-filters','Clear filters',clearAudience)
  const info = node('div','dash-info')
  const total = node('div','dash-total')
  const live = node('div','dash-sr')
  live.setAttribute('aria-live','polite')
  live.setAttribute('aria-atomic','true')
  const rail = node('div','dash-filters',filters,total,clear,info)
  const label = sample()
  label.firstChild.after(node('span','','A working sample for this study. It is not the Qualitate product.'))
  const about = node('div','dash-about')
  root.append(node('div','dash-top',label,tools),picker,node('div','dash-nav',tablist),about,
    node('div','dash-board',rail,grid),live)
  let lastStudy
  function update(scope, previous) {
    if (state.tab!==previous?.tab) explain(about,state.tab)
    title.textContent = scope.study.title
    study.value = state.study
    for (const b of buttons) {
      const active = b.dataset.value===state.tab
      b.setAttribute('aria-selected',active)
      b.tabIndex = active ? 0 : -1
      if (active) grid.setAttribute('aria-labelledby',b.id)
    }
    for (const {dim,el} of dropdowns) {
      if (lastStudy !== study.value) {
        el.replaceChildren(new Option(dimensions[dim],''),
          ...scope.study.dims[dim].map(v=>new Option(v.label,v.id)))
      }
      el.querySelector('[data-combined]')?.remove()
      const selected = state.filters[dim]
      if (selected.length>1) {
        const combined = new Option(scope.study.dims[dim].filter(v=>selected.includes(v.id)).map(v=>v.label).join(' or '),'combined')
        combined.dataset.combined = ''
        combined.disabled = true
        el.add(combined)
      }
      el.value = selected.length>1 ? 'combined' : selected[0] || ''
    }
    lastStudy = study.value
    range.options[0].text = engine.scope(engine.setRange(state,'all')).period.label
    range.value = state.range
    const countEl = scopeCount(scope)
    total.replaceChildren(countEl)
    info.replaceChildren(audienceName(scope),node('span','dash-date',scope.period.label))
    clear.hidden = !Object.values(state.filters).some(v=>v.length)
    if (!previous) return
    const advanced = previous.study===state.study && state.week>previous.week
    const changed = previous.study!==state.study || previous.range!==state.range ||
      previous.week!==state.week || JSON.stringify(previous.filters)!==JSON.stringify(state.filters)
    if (!changed) return
    const alerts = advanced ? engine.alerts(state).filter(a=>a.week===state.week) : []
    const week = advanced ? [engine.change(state).cur.label,...alerts.map(a=>'New alert. '+a.text)] : []
    live.textContent = [...week,'Audience. '+countEl.textContent,audienceName(scope),scope.period.label].join(' · ')
  }
  return {update, toggle, motion, buttons}
}

const views = new Map()
let charts
async function load(tab) {
  try {
    const [module, library] = await Promise.all([
      import('./dash-'+tab+'.mjs'),
      charts || import('./charts.mjs').catch(()=>null)
    ])
    charts = library
    views.set(tab,module)
  } catch {
    // The rest of the frame stays interactive during a partial installation.
  }
}

export function mountDashboard(el, {tab}={}) {
  mounted?.destroy()
  if (tab) dispatch('setTab',tab)
  const cleanup = new AbortController()
  const {signal} = cleanup
  const phone = matchMedia('(max-width: 900px)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const root = node('section','dash')
  root.dataset.dash = ''
  root.tabIndex = -1
  root.setAttribute('aria-label','Working sample')
  const view = node('div','dash-view')
  const grid = node('div','dash-grid',view)
  grid.id = 'dash-content'
  grid.setAttribute('role','tabpanel')
  grid.tabIndex = 0
  const bar = controls(root,grid)
  const evidence = interviewPanel(root,grid,view,phone)
  const exit = fullScreen(root,bar.toggle,signal)
  el.replaceChildren(root)

  // A tall preview must flow with the page so its last action stays reachable.
  const top = root.querySelector('.dash-top')
  function fitPreview() {
    const inset = root.dataset.fullscreen ? top.offsetHeight : 0
    const panel = evidence.panel
    panel.classList.toggle('dash-fits',panel.offsetHeight+inset+20<=window.innerHeight)
  }
  const observer = new ResizeObserver(fitPreview)
  observer.observe(evidence.panel)
  observer.observe(top)
  window.addEventListener('resize',fitPreview,{signal})
  document.addEventListener('fullscreenchange',fitPreview,{signal})

  function motion() {
    const off = paused || reduced.matches
    root.dataset.motion = off?'off':'on'
    if (reduced.matches) bar.motion.textContent = 'Motion off by device setting'
    else toolLabel(bar.motion,off?'Resume motion':'Pause motion',off?'resume':'pause')
    bar.motion.disabled = reduced.matches
    bar.motion.title = reduced.matches ? 'Motion is off in your device settings.' : ''
    root.dispatchEvent(new CustomEvent('dash-motion',{bubbles:true,detail:{motion:!off}}))
  }
  bar.motion.onclick = () => { paused = !paused; motion() }
  reduced.addEventListener('change',motion,{signal})
  motion()
  // Safari and programmatic clicks may leave focus on the previous control.
  document.addEventListener('click',event=>{
    const trigger = event.target.closest('[data-control="open-interviews"]')
    if (trigger && (root.contains(trigger) || trigger.closest('[data-dash-compact]'))) trigger.focus({preventScroll:true})
  },{capture:true,signal})
  document.addEventListener('keydown',event=>{
    if (event.key!=='Escape' || event.defaultPrevented) return
    if (evidence.panel.dataset.open) evidence.close()
    else if (root.dataset.fullscreen) { exit(); bar.toggle.focus() }
    else return
    event.preventDefault()
  },{signal})
  document.addEventListener('focusin',e=>{
    if (root.dataset.fullscreen && !root.contains(e.target)) bar.toggle.focus()
  },{signal})

  function preview(finding,title,note,group) {
    evidence.clear()
    if (!['monitor','interviews','research'].includes(state.tab)) return
    const scope = engine.scope(state)
    if (state.tab==='monitor') {
      const change = engine.change(state)
      if (!change.cur.n) return
      const title = scope.study.themes.find(t=>t.id===change.theme).label
      const note = audienceName(scope)+' · '+change.cur.label
      evidence.open(change.cur.k ? {title,theme:change.theme,count:engine.count(change.cur),ids:change.newForIds,
        exceptions:change.newAgainstIds,note} : {instead:change.newIds,title,note},true)
      return
    }
    const first = finding ?? engine.findings(state)[0]
    if (!first) return
    const row = scope.study.themes.find(t=>t.id===first.theme)
    const context = audienceName(scope)+' · '+scope.period.label
    evidence.open(findingOptions(first,title ?? row?.label ?? scope.study.outcome.label,{note:note ?? context,scope:group}),true)
  }
  phone.addEventListener('change',()=>{
    evidence.position()
  },{signal})

  let revision = 0, current
  // Reinvoke render on each change. A view may return a destroy method for its listeners.
  async function paint(s,previous) {
    const ticket = ++revision
    const scope = engine.scope(s)
    const focus = document.activeElement
    const inView = view.contains(focus)
    const key = focus?.dataset.control
    const value = focus?.dataset.value
    const returning = evidence.panel.contains(focus) || (inView && previous?.tab!==s.tab)
    root.dataset.state = JSON.stringify(s)
    bar.update(scope,previous)
    if (key==='clear-filters' && (inView || focus.hidden)) {
      root.querySelector('[data-control=filter-role]').focus()
    }
    current?.destroy?.()
    evidence.clear()
    view.replaceChildren()
    delete view.dataset.view
    if (returning) bar.buttons.find(b=>b.tabIndex===0).focus()
    if (!views.has(s.tab) || !charts) {
      view.textContent = 'Loading '+tabs[s.tab]+'…'
      await load(s.tab)
      if (signal.aborted || ticket!==revision) return
    }
    if (!views.has(s.tab)) {
      view.textContent = 'This view could not load. Choose another tab.'
      return
    }
    view.replaceChildren()
    view.dataset.view = s.tab
    const ctx = {state:s,engine,dispatch,openInterviews,charts,motion:root.dataset.motion!=='off',
      ui,previousTab,preview,pickerIndex:studies.indexOf(scope.study)}
    current = views.get(s.tab).render(view,ctx)
    if (evidence.panel.hidden) preview()
    if (inView && !returning && document.activeElement===document.body) {
      const target = [...view.querySelectorAll('[data-control]')].find(el=>
        el.dataset.control===key && el.dataset.value===value && !el.disabled)
      ;(target || grid).focus({preventScroll:true})
    }
  }
  const unsubscribe = subscribe(paint)
  function destroy() {
    observer.disconnect()
    cleanup.abort()
    unsubscribe()
    current?.destroy?.()
    exit()
    root.remove()
    if (mounted?.destroy===destroy) mounted = null
  }
  mounted = {open:evidence.open,destroy}
  paint(state)
  return {destroy}
}
