import { node, metric, selectMark, arrow, count } from './charts.mjs'

const dimensions = {role:'Role', industry:'Industry', size:'Company size'}
const choices = new WeakMap()

export function render(el, ctx) {
  const {state,engine,charts,dispatch,openInterviews} = ctx
  const {study,audience,period,n,records} = engine.scope(state)
  const saved = choices.get(el)
  const choice = saved?.study===state.study ? saved : {study:state.study,dim:'role'}
  choices.set(el,choice)
  const root = node('div','chartView')
  el.replaceChildren(root)
  const note = (audience.parts.length ? audience.label : 'All audiences') + ' · ' + period.label
  root.append(node('h3','chartHeading',study.themesLabel), node('p','chartContext',note))
  if (!n) {
    root.append(node('p','chartFinding chartEmpty',engine.scope(state).matchLine))
    return
  }

  const noun = {pricing:'a feature',budget:'an area'}[study.id] || 'a reason'
  const instead = (group,title,note) => openInterviews({instead:group.map(r=>r.id),title,note})
  const rows = engine.ranked(state)
  const rank = node('div')
  const table = node('button','chartTableLink','View table')
  table.append(arrow())
  table.onclick = () => dispatch('setTab','report')
  const actions = node('div','chartActions')
  actions.append(node('p','chartHint','Select ' + noun + ' to read its interviews.'),table)
  const finding = node('div')
  root.append(rank,actions,finding)

  function showTheme(r, reveal=false) {
    choice.theme = r.id
    const sentence = engine.sentence(state,r.id)
    const against = engine.againstSentence(state,r.id)
    const open = f => f.k ? openInterviews({title:r.label,note,count:engine.count(f),
      theme:r.id,ids:f.ids,exceptions:f.againstIds ?? []}) : instead(records,r.label,note)
    function button(f,kind,cls) {
      const b = metric(node('button',cls),'finding',f,{theme:r.id,kind})
      b.dataset.control = 'open-interviews'
      b.setAttribute('aria-label',f.text + (f.k?' Open the interviews.':' Read what they said instead.'))
      b.onclick = () => {
        selectMark(rank.querySelector('[data-theme="'+r.id+'"]'))
        open(f)
      }
      return b
    }
    const kind = r===rows[0] ? 'top' : r===rows[1] ? 'second' : 'theme'
    const lead = button(sentence,kind,'chartFinding')
    lead.textContent = sentence.text
    finding.replaceChildren(lead)
    if (against) {
      const [excerpt] = engine.evidence(state,against.ids.slice(0,1),r.id)
      // The contract reserves "against" for the top finding.
      const card = button(against,kind==='top'?'against':'selected-against','chartAgainst')
      const link = node('span','chartOpen','Open the interviews')
      link.append(arrow())
      card.append(node('b','','Points the other way · ' + count(against) + (against.pct==null?' · Small group':'')),
        node('q','',excerpt.passage.text),link)
      card.setAttribute('aria-label','Points the other way. ' + against.text + ' ' + excerpt.passage.text + ' Open the interviews.')
      finding.append(card)
    }
    if (reveal) {
      ctx.preview?.(sentence,r.label,note)
      open(sentence)
    }
  }
  const active = rows.find(r=>r.id===choice.theme) ?? rows[0]
  showTheme(active)
  charts.bars(rank,{
    rows:rows.map(r=>({...r,selected:r===active})),unit:'interviews',
    onSelect:r=>showTheme(rows.find(t=>t.id===r.id),true)
  })

  const controls = node('div','chartDims')
  controls.setAttribute('role','group')
  controls.setAttribute('aria-label','Compare audiences by')
  const comparison = node('div')
  const hint = node('p','chartHint')
  root.append(node('h3','chartTitle','Compare audiences'), controls, hint, comparison)
  function compare(dim) {
    choice.dim = dim
    for (const b of controls.children) b.setAttribute('aria-pressed',String(b.dataset.value===dim))
    hint.textContent = 'Showing every ' + dimensions[dim].toLowerCase() +
      ' for ' + period.label + '. Other audience filters still apply.'
    const groups = engine.breakdown(state,dim).map(g=>({
      id:g.value,label:g.label,n:g.n,selected:g.selected,
      bars:g.themes.map(t=>({...t,label:study.themes.find(x=>x.id===t.id).label}))
    }))
    charts.groups(comparison,{groups,dim,small:engine.SMALL,onSelect(row,g) {
      const selected = rows.find(r=>r.id===row.id)
      showTheme(selected)
      selectMark(rank.querySelector('[data-theme="'+row.id+'"]'))
      ctx.preview?.(engine.sentence(state,row.id),selected.label,note)
      // Replace this dimension even when the visitor selected a different group.
      const s = engine.normalize({...state,filters:{...state.filters,[dim]:[g.id]}})
      const r = engine.themes(s).find(t=>t.id===row.id)
      const group = engine.scope(s)
      const groupNote = group.audience.label + ' · ' + period.label
      if (!r.k) return instead(group.records,r.label,groupNote)
      openInterviews({title:r.label,count:engine.count(row),note:groupNote,theme:r.id,ids:r.forIds,exceptions:r.againstIds})
    }})
  }
  for (const [dim,label] of Object.entries(dimensions)) {
    const b = node('button','',label)
    Object.assign(b.dataset,{control:'dimension',value:dim})
    b.onclick = () => {
      if (b.getAttribute('aria-pressed')==='true') return
      comparison.querySelector('[data-control=close-interviews]')?.click()
      compare(dim)
      b.focus({preventScroll:true})
    }
    controls.append(b)
  }
  compare(choice.dim)
  const outcomes = node('div')
  root.append(node('h3','chartTitle',study.outcome.label),node('p','chartHint',note),outcomes)
  charts.split(outcomes,{parts:engine.outcome(state),onSelect:r=>{
    const title = study.outcome.label + ' · ' + r.label
    if (!r.k) return instead(records,title,note)
    openInterviews({outcome:r.id,ids:r.ids,title,count:engine.count(r)})
  }})
  ctx.preview?.(engine.sentence(state,active.id),active.label,note)
}
