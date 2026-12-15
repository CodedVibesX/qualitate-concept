import * as engine from './study-engine.mjs'
import {bars} from './charts.mjs'

export function mountHero(root,dash){
 const names={renewal:'Staff scheduling',pricing:'Construction software',switching:'Retail payments',budget:'Warehouse technology'}
 root.innerHTML=`<div class="hero2-mini">
   <div class="hero2-cap"><b data-sample-label>Sample data</b><span></span></div>
   <p class="hero2-note">A working sample for this study. It is not the Qualitate product.<br>Every company, interview and number here is invented for this demonstration.</p>
   <h2></h2>
   <div class="hero2-context"></div>
   <div class="hero2-chart"><strong></strong><div class="hero2-bars"></div></div>
   <button type="button" class="hero2-finding" data-control="open-interviews" data-metric="finding"></button>
   <div class="hero2-empty" hidden><p>No interviews match</p><button type="button" data-control="clear-filters">Clear filters</button></div>
  </div>
  <button type="button" class="hero2-excerpt" data-control="open-interviews">
   <span class="hero2-stamp" aria-hidden="true"><i></i><i></i></span>
   <span class="hero2-by"></span>
   <q></q>
   <span class="hero2-read"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="M5 3h10l4 4v14H5zM9 12h6m-6 4h5M14 3v5h5"/></svg>More from this interview <span aria-hidden="true">↓</span></span>
  </button>`
 const find=s=>root.querySelector(s)
 const finding=find('.hero2-finding'), excerpt=find('.hero2-excerpt')
 const plot=find('.hero2-bars'), empty=find('.hero2-empty')
 function focusOpener(event){
  event.target.closest('button[data-control="open-interviews"]')?.focus({preventScroll:true})
 }
 root.addEventListener('click',focusOpener,true)
 let chart
 empty.querySelector('button').onclick=()=>{
  dash.dispatch('clearFilters')
  finding.focus({preventScroll:true})
 }
 function render(state,previous){
  root.dataset.state=JSON.stringify(state)
  if(previous&&state.study===previous.study&&state.week===previous.week&&state.range===previous.range&&
     JSON.stringify(state.filters)===JSON.stringify(previous.filters))return
  const {study,period,audience,records,matchLine}=engine.scope(state)
  const first=engine.findings(state)[0]
  const rows=engine.ranked(state)
  const context=(audience.parts.length?audience.label:'All audiences')+' · Sample study, weeks of '+period.label
  find('.hero2-cap span').textContent=names[state.study]
  find('h2').textContent=study.title
  find('.hero2-context').textContent=context+(audience.parts.length?' · '+matchLine:'')
  find('.hero2-chart strong').textContent=study.themesLabel+' · Top three'
  empty.hidden=!!first
  const clear=empty.querySelector('button')
  if(first)delete clear.dataset.control
  else clear.dataset.control='clear-filters'
  finding.hidden=find('.hero2-chart').hidden=excerpt.hidden=!first
  if(!first){
   chart?.destroy()
   chart=null
   plot.replaceChildren()
   finding.replaceChildren()
   for(const key of ['metric','theme','kind','k','n','pct','withheld'])delete finding.dataset[key]
   finding.removeAttribute('aria-label')
   find('.hero2-by').textContent=''
   excerpt.removeAttribute('data-interview')
   excerpt.querySelector('q').textContent=''
   return
  }
  const open=row=>{
   const title=row.label,note=context
   if(!row.k)return dash.openInterviews({instead:records.map(r=>r.id),title,note})
   dash.openInterviews({title,note,ids:row.forIds,theme:row.id,exceptions:row.againstIds,count:engine.count(row)})
  }
  // Chart selection is local to this card. Keep the original button for focus restoration.
  function describe(selected){
   const answer=engine.sentence(state,selected.id)
   const {text,theme,k,n,pct,ids}=answer
   finding.onclick=()=>open(selected)
   Object.assign(finding.dataset,{metric:'finding',theme,k,n})
   const kind=engine.findings(state).find(f=>f.theme===theme&&f.text===text)?.kind
   if(kind)finding.dataset.kind=kind
   else delete finding.dataset.kind
   delete finding.dataset.pct
   delete finding.dataset.withheld
   if(pct==null)finding.dataset.withheld='small'
   else finding.dataset.pct=pct
   finding.setAttribute('aria-label',text+(k?' Open the interviews':' Read what they said instead'))
   const amount=engine.count(answer).text
   finding.textContent=text
   if(text.startsWith(amount)){
    const mark=document.createElement('mark')
    mark.textContent=amount
    finding.replaceChildren(mark,text.slice(amount.length))
   }
   const evidence=engine.evidence(state,ids,theme)
   const preferred=state.study==='renewal'&&theme==='coverage'&&evidence.find(r=>
    r.role==='Scheduling leads'&&/shift|cover/i.test(r.passage.text))
   const row=preferred||evidence[0]
   excerpt.hidden=!row
   if(!row){
    excerpt.removeAttribute('data-interview')
    excerpt.onclick=null
    find('.hero2-by').textContent=''
    excerpt.querySelector('q').textContent=''
    return
   }
   excerpt.dataset.interview=row.id
   find('.hero2-by').textContent=row.title+' · '+row.company
   excerpt.querySelector('q').textContent=row.passage.text
   excerpt.onclick=()=>dash.openInterviews({interview:row.id,from:{title:selected.label,text,ids,theme}})
  }
  const data={
   rows:rows.slice(0,3).map(row=>({...row,selected:row.id===first.theme})),unit:'interviews',compact:true,
   onSelect(row){
    describe(row)
    open(row)
   }
  }
  if(chart)chart.update(data)
  else chart=bars(plot,data)
  describe(rows.find(r=>r.id===first.theme))
 }
 render(dash.getState())
 const unsubscribe=dash.subscribe(render)
 return ()=>{root.removeEventListener('click',focusOpener,true);unsubscribe();chart?.destroy()}
}
