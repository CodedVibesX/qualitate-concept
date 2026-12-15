const questions = {
  against:'Who says the opposite?',
  outcome:'What do they plan to do?'
}

function contrast(ctx, finding, host, title) {
  const {engine, state, charts, ui, openInterviews} = ctx
  const groups = ui.contrastRoles(engine.scope(state).study,finding)
  for (const group of groups) {
    if (!group) continue
    const filtered = engine.setFilter(state,'role',[group.id])
    const row = engine.sentence(filtered,finding.theme)
    const {audience,period} = engine.scope(filtered)
    const note = audience.label+' · '+period.label
    const el = ui.button('open-interviews','',()=>openInterviews(!row.k ? ui.insteadOptions(title,engine.scope(filtered),note) : {
      title,note,theme:row.theme, ids:row.ids, exceptions:row.againstIds, count:engine.count(row)
    }),'dash-comparison')
    el.onfocus = ()=>ctx.preview(row,title,note,engine.scope(filtered))
    el.append(ui.node('b','',group.label),ui.node('span','',ui.count(row)+(row.pct==null?' · Small group':'')))
    if (charts?.track) el.append(charts.track(row))
    el.setAttribute('aria-label',group.label+', '+ui.count(row)+'. Open the interviews.')
    host.append(ui.metric(el,'breakdown',{...row,value:group.id,dim:'role',theme:row.theme}))
  }
  return groups[0]?.label
}

export function render(el, ctx) {
  const {state,engine,charts,ui} = ctx
  const {node,button} = ui
  const scope = engine.scope(state)
  const noun = {pricing:'feature',budget:'area'}[state.study] || 'reason'
  const ranked = engine.ranked(state)
  const prompts = {...questions,top:ranked[0]?.tied?'Which '+noun+'s are tied?':'What is the most named '+noun+'?'}
  const findings = engine.findings(state)
  const intro = node('div','dash-ask',node('h3','','Findings'),
    node('p','',(scope.audience.parts.length?scope.audience.label:'All audiences')+' · '+scope.period.label))
  if (!findings.length) {
    el.append(intro,ui.emptyScope())
    return
  }
  const follow = node('div','dash-follow')
  const answers = node('div','dash-answers')
  el.append(intro,answers,follow,node('p','dash-method-note','Answers are counted from the sample interviews. Nothing is generated.'))
  for (const f of findings) {
    const answer = node('article','dash-answer')
    const lead = node('div','dash-lead')
    const title = scope.study.themes.find(t=>t.id===f.theme)?.label || scope.study.outcome.label
    let note
    if (f.kind==='contrast') {
      const role = contrast(ctx,f,lead,title)
      note = [role,scope.audience.parts.length?scope.audience.label:null,scope.period.label].filter(Boolean).join(' · ')
    }
    const finding = ui.findingButton(f,title,{note})
    if (charts?.track && f.kind!=='contrast') finding.lastChild.before(charts.track(f))
    lead.prepend(finding)
    const heading = f.kind==='against' ? 'Points the other way' : f.kind==='contrast' ? 'How roles differ' : title
    lead.prepend(node('b','dash-theme',heading+(['top','second'].includes(f.kind)&&ranked.find(r=>r.id===f.theme)?.tied?' · tied':'')))
    answer.append(lead)
    finding.onfocus = ()=>ctx.preview(f,title,note)
    if (prompts[f.kind]) {
      const jump = button('',prompts[f.kind],()=>{
        el.querySelector('.dash-highlight')?.classList.remove('dash-highlight')
        answer.classList.add('dash-highlight')
        finding.focus({preventScroll:true})
        answer.scrollIntoView({block:'center',behavior:'instant'})
      })
      follow.append(jump)
    }
    answers.append(answer)
  }
  if (findings.length>1) {
    const compare = button('','Compare findings',()=>{
      const paired = answers.classList.toggle('dash-paired')
      compare.setAttribute('aria-pressed',paired)
      compare.textContent = paired ? 'Show findings in a list' : 'Compare findings'
    },'dash-compare')
    compare.setAttribute('aria-pressed','false')
    intro.append(compare)
  }
}
