function download(text) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  a.download = 'sample-study-report.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

function table(ctx, rows, outcomes=false) {
  const {node,metric,button,count} = ctx.ui
  const heading = outcomes ? 'Plan' : 'Theme'
  const header = node('tr','',... [heading,'Interviews','Base','Share'].map(t=>node('th','',t)))
  const body = node('tbody')
  for (const row of rows) {
    const theme = outcomes ? null : row.id
    const title = outcomes ? ctx.engine.scope(ctx.state).study.outcome.label+' · '+row.label : row.label
    const totals = ctx.engine.count(row)
    const options = !row.k ? ctx.ui.insteadOptions(title,ctx.engine.scope(ctx.state)) :
      outcomes ? {title,outcome:row.id,ids:row.ids,count:totals} :
      {title,theme,ids:row.forIds,exceptions:row.againstIds,count:totals}
    const open = button('open-interviews',row.label+(row.tied?' · tied':''),()=>ctx.openInterviews(options),'dash-whole')
    open.setAttribute('aria-label',open.textContent+', '+count(row)+'. Open the interviews.')
    const label = node('th','',open)
    label.scope = 'row'
    const tr = node('tr','',label,node('td','',row.k),node('td','',row.n),
      node('td','',row.pct==null?'Small group':row.pct+'%'))
    tr.onclick = e=>{ if (!open.contains(e.target)) { open.focus({preventScroll:true}); open.click() } }
    body.append(metric(tr,outcomes?'outcome':'theme-share',{...row,theme,value:outcomes?row.id:null}))
  }
  return node('table','dash-table',node('thead','',header),body)
}

export function render(el, ctx) {
  const {engine,state,ui,dispatch,previousTab,pickerIndex} = ctx
  const {node,button,link} = ui
  const report = engine.report(state)
  const left = node('div','dash-main')
  const right = node('div','dash-notes')
  const status = node('span','')
  status.setAttribute('role','status')
  const save = button('save-copy','Save a copy',()=>{
    download(report.text)
    status.textContent = 'Download started.'
  })
  const back = button('back-to-study','Back to the study',()=>dispatch('setTab',previousTab))
  left.append(node('div','dash-report-tools',node('h3','','Study report'),save,back,status))
  const [first,...rest] = report.findings
  function finding(f) {
    const title = report.table.find(row=>row.id===f.theme)?.label || report.outcomeLabel
    const role = f.kind==='contrast' && ui.contrastRoles(engine.scope(state).study,f)[0]
    return ui.findingButton(f,title,role ? {note:role.label+' · '+context} : {})
  }
  const audience = Object.values(state.filters).some(values=>values.length) ? report.audience : 'All audiences'
  const context = audience+' · '+report.period
  left.append(node('div','dash-context',node('p','',context)))
  const method = node('div','dash-method')
  for (const [heading,lines] of [['Method',report.method],['Limits',report.limits]]) {
    method.append(node('b','',heading),node('ul','',...lines.map(text=>node('li','',text))))
  }
  if (report.n) {
    const planFinding = rest.find(f=>f.kind==='outcome')
    const more = rest.filter(f=>f!==planFinding)
    left.append(node('h3','',report.themesLabel),table(ctx,report.table),finding(first),method,node('h3','',report.outcomeLabel))
    if (planFinding) left.append(finding(planFinding))
    left.append(table(ctx,report.outcome,true))
    right.classList.add('dash-quotes')
    const title = report.table[0].label
    const read = button('open-interviews',ui.count(first),()=>ctx.openInterviews({
      title,theme:first.theme,ids:first.ids,count:engine.count(first),exceptions:first.againstIds,note:context
    }),'dash-peek')
    read.setAttribute('aria-label',first.text+' Open the interviews.')
    right.append(node('div','dash-panel-head',node('h3','',title),ui.metric(read,'interview-count',first)),
      node('div','dash-by',context))
    const [support] = engine.evidence(state,first.ids.slice(0,1),first.theme)
    if (support) right.append(ui.citation(support))
    if (!report.contrasting.length) right.append(node('p','','No interviews point the other way on the most named theme.'))
    else {
      right.append(node('p','','Interviews that point the other way · '+report.contrastingLine),
        ...report.contrasting.map(row=>ui.citation(row,true)))
    }
    if (more.length) left.append(node('h3','','More findings'),...more.map(finding))
  } else {
    left.append(ui.emptyScope())
    right.append(method)
  }
  left.append(node('div','dash-context',node('b','',report.title),node('p','',context),
    ui.scopeCount(report)),ui.sample(report.sampleLabel,report.note))
  const plan = link('Plan your own study','#/plan','dash-cta dash-plan')
  Object.assign(plan.dataset,{control:'plan-study',planner:pickerIndex,question:report.title,audience:report.audience})
  right.append(node('div','dash-end',plan,link('Book a demo','#/book-a-demo','dash-cta')))
  el.append(node('div','dash-report',left,right))
}
