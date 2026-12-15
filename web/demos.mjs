import * as engine from './study-engine.mjs'
import {meta} from './study-data.mjs'
import {bars,trend,metric,node} from './charts.mjs'

// A fixed example stays separate from the visitor's choices in the working sample.
const base=engine.defaultState('switching')
const {contrast,alert}=meta.examples[base.study]
const finance=engine.toggleFilter(base,'role',contrast.roleA)
const engineering=engine.toggleFilter(base,'role',contrast.roleB)
const week=engine.normalize({...base,week:alert.week,theme:alert.theme})
const before=engine.normalize({...week,week:alert.week-1})
const examples={
 interviews:{
  title:'Compare two audiences',
  caption:'See why finance and engineering leaders switch payment providers.',
  frames:[[finance],[engineering],[finance,engineering]]
 },
 research:{
  title:'Trace a number to an interview',
  caption:'Follow the leading reason for switching to a finance leader’s own words.',
  frames:[[base],[finance],[finance]]
 },
 monitor:{
  title:'See what changed this week',
  caption:'Follow checkout reliability as a new week of interviews arrives.',
  frames:[[before],[week],[week]]
 }
}

function draw(stage,key,index){
 const states=examples[key].frames[index]
 const charts=[]
 stage.replaceChildren()
 for(const state of states){
  const {period,audience}=engine.scope(state)
  const block=node('div','demo-block')
  block.dataset.state=JSON.stringify(state)
  const plot=node('div','demo-chart')
  stage.append(block)
  if(key==='monitor'){
   const {headline,sentence,cur,points,theme}=engine.change(state)
   const label=engine.themes(state).find(r=>r.id===theme).label
   block.append(node('b','',label+' · All audiences'),plot)
   charts.push(trend(plot,{points:engine.trend(state).slice(-2),current:state.week,theme,label,compact:true}))
   if(index===2){
    const text=headline+'. '+sentence
    const delta=node('p','demo-delta',text)
    Object.assign(delta.dataset,{metric:'change-points',points,theme,week:cur.week})
    block.append(delta)
   }
   continue
  }
  block.append(node('b','',audience.label),node('span','demo-period',period.label),plot)
  const rows=engine.ranked(state)
  const both=states.length>1
  const trace=key==='research'&&index===2
  const visible=key==='interviews'?rows.filter(r=>[contrast.themeA,contrast.themeB].includes(r.id)):rows
  charts.push(bars(plot,{rows:visible.slice(0,both||trace?1:2).map((r,i)=>({...r,selected:i===0})),compact:true}))
  if(trace){
   const first=engine.findings(state)[0]
   const [row]=engine.evidence(state,first.ids,first.theme)
   const by=node('div','demo-by',row.title+' · '+row.company)
   by.dataset.interview=row.id
   by.append(node('q','',row.passage.text))
   block.append(by)
  }else if(!both){
   const first=engine.findings(state)[0]
   block.append(metric(node('p','demo-conclusion',first.text),'finding',first,{theme:first.theme,kind:first.kind}))
  }
 }
 if(key==='interviews'&&index===2){
  const summary=states.map(s=>engine.scope(s).audience.label+' cited '+engine.ranked(s)[0].phrase+' most often.')
  stage.append(node('p','demo-conclusion',summary.join(' ')))
 }
 return ()=>charts.forEach(chart=>chart.destroy())
}

function tile(parent,key,signal){
 const {title,caption,frames}=examples[key]
 const last=frames.length-1
 const card=node('article','demo-card')
 card.dataset.demo=key
 card.innerHTML=`<div class="demo-top"><b data-sample-label>Sample data</b><button type="button" class="demo-control"></button></div>
 <h3></h3><p class="demo-caption"></p>
 <div class="demo-stage"></div>
 <p class="demo-note">Separate example · Retail payments<br>Every company, interview and number here is invented for this demonstration.</p>`
 card.querySelector('h3').textContent=title
 card.querySelector('.demo-caption').textContent=caption
 const control=card.querySelector('button')
 const stage=card.querySelector('.demo-stage')
 parent.append(card)
 let timer,stepMode,index,dispose,paused=false
 function show(next){
  const playing=!!timer&&next!==last
  card.dataset.playing=String(playing)
  if(index!==next){
   dispose?.()
   index=next
   card.dataset.frame=index
   dispose=draw(stage,key,index)
  }
  control.textContent=stepMode?'Next frame':playing?'Pause':'Play'
  control.setAttribute('aria-label',control.textContent+' · '+title)
 }
 function tick(){
  if(index===last-1)timer=null
  else timer=setTimeout(tick,2200)
  show(index+1)
 }
 function play(){
  if(stepMode||timer)return
  timer=setTimeout(tick,2200)
  show(paused?index:0)
  paused=false
 }
 function stop(){
  clearTimeout(timer)
  timer=null
 }
 function auto(){
  if(!paused)play()
 }
 card.addEventListener('pointerenter',e=>{
  if(e.pointerType==='mouse'&&!control.matches(':hover'))auto()
 },{signal})
 card.addEventListener('click',e=>{
  if(stepMode){
   if(control.contains(e.target))show((index+1)%frames.length)
  }else if(!control.contains(e.target))play()
  else if(timer){
   stop()
   paused=true
   show(index)
  }else play()
 },{signal})
 signal.addEventListener('abort',()=>{stop();dispose?.()},{once:true})
 return off=>{
  if(off===stepMode)return
  stop()
  paused=false
  stepMode=off
  card.dataset.motion=off?'off':'on'
  show(last)
 }
}

export function mountDemos(host,dashboard){
 const controller=new AbortController()
 const {signal}=controller
 const keys=host.dataset.demos?[host.dataset.demos]:Object.keys(examples)
 const group=node('section','demo')
 group.setAttribute('aria-label','Study examples')
 host.replaceChildren(group)
 const tiles=keys.map(key=>tile(group,key,signal))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function sync(){
  const off=reduced.matches||dashboard.dataset.motion==='off'
  tiles.forEach(update=>update(off))
 }
 dashboard.addEventListener('dash-motion',sync,{signal})
 reduced.addEventListener('change',sync,{signal})
 sync()
 return ()=>controller.abort()
}
