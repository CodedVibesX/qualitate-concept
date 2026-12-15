import { countText as count } from './study-engine.mjs'
export { count }

// Selection callbacks receive the original row (or point), then the group for groups().
export function node(tag, cls, text) {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (text != null) el.textContent = text
  if (tag === 'button') el.type = 'button'
  return el
}


export function metric(el, name, row, extra = {}) {
  const d = el.dataset
  d.metric = name
  for (const [key, value] of Object.entries(extra)) if (value != null) d[key] = value
  if (!row.n) d.withheld = 'empty'
  else {
    d.k = row.k
    d.n = row.n
    if (row.pct == null) d.withheld = 'small'
    else d.pct = row.pct
  }
  return el
}

export function arrow() {
  const a = node('span', 'chartArrow')
  a.setAttribute('aria-hidden', 'true')
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 16 16')
  for (const d of ['M2 8h12m-5-5 5 5-5 5','M2 8l4 4 8-9']) {
    const path = document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d',d)
    svg.append(path)
  }
  a.append(svg)
  return a
}

export function track(row) {
  const bar = node('span', 'chartTrack')
  bar.setAttribute('aria-hidden', 'true')
  const fill = node('i')
  fill.style.setProperty('width', 100 * row.k / row.n + '%')
  bar.append(fill)
  return bar
}

export function selectMark(el) {
  const area = el.closest('.chartView') || el.closest('.chartBox')
  for (const b of area?.querySelectorAll('.chartSelected') || []) {
    b.classList.remove('chartSelected')
    b.removeAttribute('aria-current')
  }
  el.setAttribute('aria-current','true')
  el.classList.add('chartSelected')
}

export function arrows(box) {
  box.addEventListener('keydown', e => {
    const items = [...box.querySelectorAll('[data-chart-mark]')].filter(b=>!b.closest('details:not([open])'))
    const i = items.indexOf(e.target)
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return
    const next = { ArrowDown:i+1, ArrowRight:i+1, ArrowLeft:i-1, ArrowUp:i-1,
      Home:0, End:items.length-1 }[e.key]
    if (next == null) return
    e.preventDefault()
    items[(next + items.length) % items.length].focus()
  })
}

// The readout is outside the buttons, so it never changes the count or accessible name.
function readout(box) {
  const tip = node('div', 'chartTip')
  tip.setAttribute('aria-hidden','true')
  tip.hidden = true
  box.append(tip)
  function show(e) {
    const b = e.target.closest('[data-chart-mark]')
    if (!b) return
    tip.replaceChildren(node('strong', '', b.dataset.amount), node('span', '', b.dataset.detail))
    tip.hidden = false
    const area = box.getBoundingClientRect()
    const target = (e.target.closest('.chartSlot') || b).getBoundingClientRect()
    const top = target.top > tip.offsetHeight + 10 ? target.top - tip.offsetHeight - 6 : target.bottom + 6
    tip.style.setProperty('top', top - area.top + 'px')
  }
  const hide = () => { tip.hidden = true }
  box.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') show(e) })
  box.addEventListener('pointerout', hide)
  box.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) show(e) })
  box.addEventListener('focusout', hide)
  box.addEventListener('click', hide)
  box.addEventListener('keydown', e => { if (e.key === 'Escape') hide() })
}

function chart(el, initial, draw) {
  let box, options = initial
  function update(data) {
    options = { ...options, ...data }
    const old = box && [...box.querySelectorAll('[data-chart-mark]')].indexOf(document.activeElement)
    box = node('div', 'chartBox' + (options.compact ? ' chartCompact' : ''))
    draw(box, options)
    if (box.querySelector('[data-chart-mark]')) {
      arrows(box)
      if (box.matches('.chartTrend')) readout(box)
    }
    el.replaceChildren(box)
    if (old >= 0) box.querySelectorAll('[data-chart-mark]')[old]?.focus({preventScroll:true})
  }
  update(initial)
  return { update, destroy() { box.remove() } }
}

function mark(row, name, label, attrs, activate) {
  const button = node(activate && row.n ? 'button' : 'div', 'chartRow')
  const amount = name==='trend-point' && !row.n ? 'No interviews this week.' :
    count(row) + (row.n && row.pct == null ? ' · Small group' : '')
  metric(button, name, row, attrs)
  if (row.selected) {
    button.classList.add('chartSelected')
    button.setAttribute('aria-current','true')
  }
  if (row.muted) button.classList.add('chartMuted')
  if (activate) {
    button.dataset.chartMark = ''
    button.dataset.amount = amount
    button.dataset.detail = label
    const spoken = amount.replace(/ \((\d+)%\)/, ', $1 percent')
    button.setAttribute('aria-label', label + (row.k && row.tied?', tied':'') + ', ' + spoken +
      (!row.n ? '' : row.k ? '. Open the interviews.' : '. Read what they said instead.'))
    if (row.n) {
      button.dataset.control = 'open-interviews'
      button.addEventListener('click', () => {
        // Other rows inspect evidence without replacing the ranked finding.
        if (name==='theme-share') selectMark(button)
        activate(button)
      })
    } else button.tabIndex = 0
  }
  return button
}

function barRow(box, row, name, label, attrs, activate, detail = label) {
  const b = mark(row, name, detail, attrs, activate)
  const value = node('span', 'chartValue', count(row))
  if (row.n && row.pct == null) value.append(node('span', 'chartSmall', 'Small group'))
  const title = node('span','chartLabel',label)
  if (row.k && row.tied) title.append(node('span','chartSmall','tied'))
  if (activate && row.n && !row.k) value.append(node('span','chartSmall','Read instead'))
  b.append(title, row.n ? track(row) : node('span','chartTrack'), value)
  if (activate && row.k) b.append(arrow())
  box.append(b)
}

function empty(box) {
  box.append(node('p','chartHint','No interviews match.'))
}

export function bars(el, data) {
  return chart(el, data, (box, { rows, onSelect, metric:kind = 'theme-share', unit }) => {
    if (!rows.some(r => r.n)) return empty(box)
    for (const r of rows) {
      barRow(box, r, kind, r.label, {theme:r.id}, onSelect && (b => onSelect(r,b)),
        unit && unit !== 'interviews' ? r.label + ', ' + unit : r.label)
    }
  })
}

export function split(el, data) {
  // Directly compare the outcomes on the same baseline, in the study's natural order.
  return chart(el, data, (box, { parts, onSelect }) => {
    if (!parts.some(p => p.n)) return empty(box)
    for (const p of parts) barRow(box,p,'outcome',p.label,{value:p.id},onSelect && (b => onSelect(p,b)))
  })
}

export function groups(el, data) {
  return chart(el, data, (box, { groups, dim, onSelect, small = 5 }) => {
    if (!groups.some(g => g.n)) return empty(box)
    box.classList.add('chartGroups')
    function draw(parent,group,r,folded) {
      const outside = group.selected===false
      const label = group.label + (outside ? ', outside selection' : '')
      barRow(parent,r,'breakdown',folded?r.label:group.label,{dim,value:group.id,theme:r.id},
        onSelect && (b => onSelect(r,group,b)), r.label + ', ' + label)
      if (!folded && outside) parent.lastChild.firstChild.append(node('span','chartSmall','Outside selection'))
    }
    const full = groups.filter(g=>g.n>=small)
    if (full.length) for (const theme of groups[0].bars) {
      box.append(node('h4','chartSub',theme.label))
      for (const g of full) draw(box,g,g.bars.find(b=>b.id===theme.id),false)
    }
    for (const g of groups.filter(g=>g.n<small)) {
      const label = g.label + (g.selected===false ? ' (outside selection)' : '')
      if (!g.n) {
        box.append(node('p','chartHint',label + ' (no interviews)'))
        continue
      }
      const fold = node('details','chartFold')
      const toggle = node('summary','',label)
      Object.assign(toggle.dataset,{metric:'breakdown',dim,value:g.id,n:g.n,withheld:'small'})
      toggle.append(node('span','chartSmall',g.n+(g.n===1?' interview':' interviews')+' (small group)'))
      fold.append(toggle)
      for (const r of g.bars) draw(fold,g,r,true)
      box.append(fold)
    }
  })
}

// A week's full column and its printed value belong to the same button. The
// line stops on either side of any withheld share. A true zero still gets a dot.
export function trend(el, data) {
  return chart(el, data, (box, { points, current, theme, label, onSelect }) => {
    if (!points.some(p => p.n)) return empty(box)
    box.classList.add('chartTrend')
    if (points.length<=2 || !points.some(p => p.pct != null)) box.classList.add('chartCountsOnly')
    else {
      const scale = node('div','chartScale')
      scale.setAttribute('aria-hidden','true')
      scale.append(node('span','','50%'),node('span','','0%'))
      box.append(scale)
    }
    const ns = 'http://www.w3.org/2000/svg'
    const plot = document.createElementNS(ns,'svg')
    plot.setAttribute('viewBox','0 0 ' + points.length * 100 + ' 100')
    plot.setAttribute('preserveAspectRatio','none')
    plot.setAttribute('aria-hidden','true')
    const line = document.createElementNS(ns,'path')
    let path = ''
    plot.append(line)
    box.append(plot)
    for (const [i,p] of points.entries()) {
      const gap = !p.n
      const reason = gap ? 'This audience had no interviews this week' :
        p.pct == null ? 'Counts only for this audience' : ''
      const detail = [label,p.label,reason].filter(Boolean).join(' · ')
      const b = mark(p,'trend-point',detail,{theme,week:p.week},onSelect && (btn => onSelect(p,btn)))
      if (p.week === current) b.classList.add('chartNow')
      const slot = node('span','chartSlot')
      slot.setAttribute('aria-hidden','true')
      slot.style.setProperty('width','calc((100% - var(--axis)) / ' + points.length + ')')
      slot.style.setProperty('left','calc(var(--axis) + (100% - var(--axis)) * ' + i + ' / ' + points.length + ')')
      if (i%2) slot.classList.add('chartAlternate')
      slot.append(node('span','chartDay',p.label.split(' to ')[0]))
      if (p.pct != null) {
        path += (points[i-1]?.pct != null ? ' L' : ' M') + (i * 100 + 50) + ' ' + (100 - p.pct)
        const dot = node('i','chartDot')
        dot.style.setProperty('top',100 - p.pct + '%')
        slot.append(dot)
      } else {
        slot.append(node('span','chartGap',gap ? '×' : '○'))
      }
      const value = node('span','chartValue',gap?'No interviews this week.':count(p))
      if (p.n && p.pct == null) value.append(node('span','chartSmall','Small group'))
      b.append(slot,node('span','chartLabel',p.label),value)
      if (onSelect && p.k) b.append(arrow())
      else if (onSelect && p.n) value.append(node('span','chartSmall','Read instead'))
      box.append(b)
    }
    line.setAttribute('d',path)
  })
}

