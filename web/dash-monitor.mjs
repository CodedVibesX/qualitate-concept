import { node, metric, count, arrow, arrows, track } from './charts.mjs'

// Change 'bars' to 'marks' to draw individual interviews for weeks of up to 40.
const WEEK_MARKS = 'bars'
const pending = new WeakMap()

function comparison(change) {
  const block = node('div','chartChange')
  Object.assign(block.dataset,{metric:'change-points',theme:change.theme,week:change.cur.week})
  if (change.points == null) block.dataset.withheld = change.available ? 'small' : 'empty'
  else block.dataset.points = change.points
  block.append(node('h3','chartFinding',change.headline),node('p','chartDelta',change.sentence))
  return block
}

function weekIds({engine,state},w) {
  return engine.scope(engine.setRange(state,'all')).records.filter(r=>r.week===w.week).map(r=>r.id)
}

function alertRow(a,ctx,audience) {
  const b = metric(node('button','chartAlert'),'alert',a.cur,{theme:a.theme,week:a.week,points:a.points})
  b.dataset.control = 'open-interviews'
  b.dataset.chartMark = ''
  const bell = node('span','chartBell')
  bell.setAttribute('aria-hidden','true')
  const caption = node('span')
  // The current comparison already has its own headline and sentence.
  if (a.week===ctx.state.week) caption.append(node('span','chartAlertTag','Alert '),a.label,' · ',a.direction)
  else caption.append(node('span','chartRule',a.cur.label),a.text)
  b.append(bell,caption,arrow())
  b.setAttribute('aria-label','Alert. ' + a.label + '. ' + a.cur.label + '. ' + a.text +
    (a.cur.k?' Open the interviews.':' Read what they said instead.'))
  b.onclick = () => {
    const note = audience.label+' · '+a.cur.label
    if (!a.cur.k) return ctx.openInterviews({instead:weekIds(ctx,a.cur),title:a.label,note})
    ctx.openInterviews({title:a.label,theme:a.theme,count:ctx.engine.count(a.cur),note,
      ids:a.newForIds,exceptions:a.newAgainstIds})
  }
  return b
}

function symbol(stance) {
  const icon = node('i',stance==='for'?'chartLit':stance==='against'?'chartRing':'')
  icon.setAttribute('aria-hidden','true')
  return icon
}

function key(label) {
  const legend = node('div','chartKey')
  for (const [stance,title] of [['for','Names ' + label.toLowerCase()],['against','Points the other way'],['','No mention']]) {
    const item = node('span')
    item.append(symbol(stance),title)
    legend.append(item)
  }
  return legend
}

function newInterviews(ctx, change, focus) {
  const area = node('details','chartNew chartFold')
  const summary = node('summary','','New interviews')
  summary.append(node('span','chartSmall',change.cur.label))
  area.append(summary)
  for (const [purpose,title,ids] of [
    ['evidence','Names ' + focus.phrase,change.newForIds],
    ['exceptions','Interviews that point the other way',change.newAgainstIds]
  ]) {
    const list = node('div','chartList')
    list.dataset.interviews = purpose
    list.append(node('h4','chartSub',title))
    if (!ids.length) list.append(node('p','chartHint',purpose==='evidence'?
      'Nobody named this in the new interviews.':'None of the new interviews point the other way.'))
    for (const row of ctx.engine.evidence(ctx.state,ids,change.theme)) {
      const item = node('details','chartExcerpt')
      item.dataset.interview = row.id
      item.append(node('summary','',row.title + ' · ' + row.company),node('q','',row.passage.text))
      list.append(item)
    }
    area.append(list)
  }
  return area
}

export function render(el, ctx) {
  const {state,engine,charts,dispatch,openInterviews} = ctx
  const {study,audience} = engine.scope(state)
  const change = engine.change(state)
  const {theme,prev,cur} = change
  const focus = study.themes.find(t=>t.id===theme)
  const points = engine.trend(state)
  const alerts = engine.alerts(state)
  const root = node('div','chartView')
  const advanced = pending.get(el)===cur.week && ctx.motion!==false
  pending.delete(el)
  el.replaceChildren(root)

  // normalize() clamps the clock to startWeek. Slice the engine's ordered
  // ids instead, so points before startWeek still open exactly that week.
  const history = engine.setRange(state,'all')
  const row = engine.themes(history).find(r=>r.id===theme)
  const byWeek = new Map(engine.scope(history).records.map(r=>[r.id,r.week]))
  function lists(w) {
    if (w.week===cur.week) return {ids:change.newForIds,exceptions:change.newAgainstIds}
    const here = id => byWeek.get(id)===w.week
    return {ids:row.forIds.filter(here),exceptions:row.againstIds.filter(here)}
  }
  function openWeek(w) {
    const note = audience.label+' · '+w.label
    if (!w.k) return openInterviews({instead:weekIds(ctx,w),title:focus.label,note})
    openInterviews({title:focus.label,theme,count:engine.count(w),note,...lists(w)})
  }

  const head = node('div','chartHead')
  const currentAlerts = alerts.filter(a=>a.week===cur.week)
  const earlier = alerts.filter(a=>a.week!==cur.week)
  const last = state.week===engine.LAST_WEEK
  const advance = node('button','chartAction',last?'Last week of the sample':'Advance one week')
  advance.dataset.control = 'advance'
  advance.disabled = last
  if (!last) advance.append(arrow())
  advance.onclick = () => {
    pending.set(el,engine.advance(state).week)
    dispatch('advance')
  }
  head.append(node('h3','chartTitle chartQuestion','What changed?'),advance)
  const feed = node('div','chartFeed')
  arrows(feed)
  for (const a of currentAlerts) feed.append(alertRow(a,ctx,audience))
  root.append(head,feed)
  if (!currentAlerts.length) {
    const calm = node('p','chartHint',engine.alertStatus(state))
    feed.append(calm)
    if (!byWeek.size) {
      Object.assign(calm.dataset,{metric:'change-points',theme,week:cur.week,withheld:'empty'})
      return
    }
    if (audience.parts.length && change.points==null) {
      calm.append(' Clear filters to follow the full audience for alerts in this sample.')
    }
  }
  const rule = node('p','chartRule')
  rule.append(node('strong','','Sample rule for this demonstration. '),engine.alertRule())
  const toolbar = node('div','chartHead')
  const select = node('select','chartFollow')
  select.dataset.control = 'theme'
  select.setAttribute('aria-label','Theme to follow')
  for (const t of study.themes) select.add(new Option(t.label,t.id,false,t.id===theme))
  select.onchange = () => dispatch('setTheme',select.value)
  toolbar.append(node('h3','chartTitle','Weekly trend'),select)
  const weeks = node('div','chartWeeks')
  if (!currentAlerts.length || currentAlerts.some(a=>a.theme!==theme)) root.append(node('b','chartFocus',focus.label))
  root.append(comparison(change),weeks)
  arrows(weeks)
  for (const w of [prev,cur]) {
    const current = w===cur
    const cell = node(w.n?'button':'div','chartWeek')
    metric(cell,current?'change-cur':'change-prev',w,{theme,week:w.week})
    cell.append(node('span','',w.label))
    if (!w.n) cell.append(node('b','','No interviews this week.'))
    else {
      const value = node('span','chartWeekValue')
      const text = count(w)
      const split = text.indexOf(' interview')
      value.append(node('span','chartNumerals',text.slice(0,split)),text.slice(split))
      cell.append(value)
    }
    if (w.n) {
      cell.dataset.control = 'open-interviews'
      cell.dataset.chartMark = ''
      const small = w.n < engine.SMALL
      if (small) cell.append(node('span','chartSmall','Small group'))
      cell.setAttribute('aria-label',[focus.label,w.label,count(w).replace(/ \((\d+)%\)/,', $1 percent') +
        (small?'. Small group.':'.')+(w.k?' Open the interviews.':' Read what they said instead.')].join(', '))
      if (WEEK_MARKS==='marks' && w.n<=40) {
        const marks = node('span','chartMarks')
        const {ids,exceptions} = lists(w)
        const silent = [...byWeek].filter(([id,week])=>week===w.week && !ids.includes(id) && !exceptions.includes(id))
        for (const id of ids) marks.append(symbol('for'))
        for (const id of exceptions) marks.append(symbol('against'))
        for (const entry of silent) marks.append(symbol(''))
        cell.append(marks)
      } else cell.append(track(w))
      const link = node('span','chartOpen',w.k?'Open the interviews':'Read what they said instead')
      link.append(arrow())
      cell.append(link)
      cell.onclick = () => openWeek(w)
    }
    if (current && advanced) cell.classList.add('chartChanged')
    weeks.append(cell)
  }
  if (weeks.querySelector('.chartMarks')) root.append(key(focus.label))
  root.append(rule)

  const plot = node('div')
  root.append(toolbar)
  if (points.some(w=>w.n)) {
    const plotted = points.some(w=>w.pct!=null)
    const hint = plotted ? 'Share naming ' + focus.phrase : 'Counts only for ' + focus.phrase
    root.append(node('p','chartHint',hint + ' across all weeks so far, regardless of the date range. Select a week to read its interviews.'))
    const gaps = []
    if (points.some(w=>!w.n)) gaps.push('× Week without interviews')
    if (points.some(w=>w.n && w.pct==null)) gaps.push('○ Small group')
    if (plotted && gaps.length) root.append(node('p','chartHint',gaps.join(' · ')))
  }
  root.append(plot)
  charts.trend(plot,{points,current:state.week,theme,label:focus.label,onSelect:openWeek})
  if (earlier.length) {
    const past = node('div','chartFeed')
    arrows(past)
    root.append(node('h3','chartTitle','Earlier alerts'),past)
    for (const a of earlier) past.append(alertRow(a,ctx,audience))
  }
  // The frame puts its evidence preview directly beneath the weeks on phones.
  if (cur.n) root.append(newInterviews(ctx,change,focus))
}

