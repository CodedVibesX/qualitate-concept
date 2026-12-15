import {sections} from './story.mjs'
import {journal} from './journal.mjs'

import {pages,assets} from './catalog.js'

import {platform,clients,paths,solutions,summary} from './content.mjs'


import {report} from './experiment.mjs'

const $=s=>document.querySelector(s), el=$('main'), nav=$('#nav'), shelf=$('#shelf'), modal=$('dialog')

const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')

const base='https://www.qualitate.io', arrow='<span aria-hidden="true">→</span>'

const byPath=p=>pages.find(x=>x.path===p)

let deferPictures=false, sampleSettled=false
const pic=(id,alt='',cls='',now=false)=>`<img class="${cls}" ${deferPictures?'data-later':'src'}="./assets/${esc(assets[typeof id==='number'?'s'+id:id])}" alt="${esc(alt)}" ${now?'':'loading="lazy"'} decoding="async">`

const link=(p,name,cls='')=>`<a class="${cls}" href="#${esc(p)}">${name.replace(/ →$/,' '+arrow)}</a>`

const externalMark='<span class="externalMark" aria-hidden="true">↗</span><span class="externalName"> opens another site in a new tab</span>'
const external=(url,html,cls='textlink')=>{
 if(/^mailto:/i.test(url))return `<a class="${cls}" href="${esc(url)}" rel="noopener noreferrer">${html} (opens email app)</a>`
 if(!/^https:\/\//i.test(url))return html
 return `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${html} ${externalMark}</a>`
}
const web=(p,n,cls='textlink')=>external(base+p,esc(n),cls)

const kicker=t=>`<div class="label"><i></i>${esc(t)}</div>`

const btn=(p,n,c='')=>link(p,esc(n)+arrow,'btn '+c)

const cta=()=>`<section class="ribbon"><div class="wide"> <h2>What do you need to <em>know?</em></h2>${btn('/book-a-demo','Book a demo','lime')}</div></section>`

const cats={Platform:platform.map(([slug,name])=>['/platform/'+slug,name]),Solutions:solutions.map(([slug,name])=>['/solutions/'+slug,name]),Resources:[['/resources/intelligence','Reports and briefings'],['/news','Blog and news'],['/resources/newsletter','Newsletter']],Company:[['/about','About us'],['/careers','Careers'],['/contact','Contact']]}

const groupLinks=k=>cats[k].map(([p,n])=>link(p,esc(n))).join('')

const toggle=(k)=>`<button class="menu" aria-controls="shelf" aria-expanded="false" data-nav="${k}">${k}<span></span></button>`

nav.innerHTML=toggle('Platform')+toggle('Solutions')+link('/customers','Customers')+link('/compliance','Compliance')+link('/experts','Experts')+toggle('Resources')+toggle('Company')

$('#find').innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/></svg>'

$('footer').innerHTML=`<div class="wide"><div class="footgrid"><div><a href="#/"><img width="140" alt="Qualitate" src="assets/wordmark.svg"></a><p>Independent design study<br>Private preview · December 2026</p>${link('/concept','About this concept →')}</div>${Object.keys(cats).map(k=>`<div><h3>${k}</h3>${groupLinks(k)}</div>`).join('')}</div><div class="legal">${link('/privacy-policy','Privacy')}${link('/terms-and-conditions','Terms')}${link('/experts','Experts')}${link('/compliance','Compliance')}${link('/customers','Customers')}<a href="https://app.qualitate.io/login" target="_blank" rel="noopener noreferrer">Official login ${externalMark}</a></div></div>`

const mobile=$('#hamburger')

function closeNav(){shelf.hidden=true;nav.classList.remove('open');mobile.setAttribute('aria-expanded','false');document.querySelectorAll('.menu').forEach(x=>x.setAttribute('aria-expanded','false'));shelf.style.top=''}

mobile.onclick=()=>{let open=nav.classList.toggle('open');mobile.setAttribute('aria-expanded',open);shelf.hidden=true;if(!open)closeNav()}

function menu(b){

 const k=b.dataset.nav,op=b.getAttribute('aria-expanded')==='true'

 document.querySelectorAll('.menu').forEach(x=>x.setAttribute('aria-expanded','false'));b.setAttribute('aria-expanded',!op);shelf.hidden=op

 if(!op)shelf.innerHTML=`<div class="wide panels"><div>${kicker(k)}<h3>${({Platform:'From a question to the evidence',Solutions:'What is your team deciding?',Company:'Meet Qualitate',Resources:'Explore the research'})[k]}</h3></div><div class="menus">${groupLinks(k)}</div></div>`

}

const stories=(ids=[0,1,2])=>`<div class="cards">${ids.map(i=>{let [slug,n,metric,q,note,img]=clients[i];return link('/customers/'+slug,`<div class="crop">${pic(img,n)}</div><div class="cardline">${esc(n)} ${arrow}</div><h3>${esc(q)}</h3><p>${esc(metric)}</p>`,'story')}).join('')}</div>`

const heading=(k,t,p='')=>`<div class="head">${kicker(k)}<h1>${t}</h1>${p?`<p class="deck">${esc(p)}</p>`:''}</div>`

const paper=(body)=>`<article class="wide paper">${body}</article>${cta()}`

let topic=0,target=0

const storiesV2=sections({link,web,external,btn,paper,heading,kicker,pic,stories,groupLinks})
import {launchIndex} from './launch.mjs'
const savedNeeds=new Map()
let example=null
const draftKey=()=>example?JSON.stringify([example.path,example.question,example.audience]):topic
const audiences=new Map()
const audienceText=()=>audiences.get(draftKey())??studyContext()?.audience??paths[topic][2]
const activeQuestion=()=>example?.question??paths[topic][1]
function studyContext(){
 if(!example)return null
 if(example.audience)return {audience:example.audience,questions:[example.question,...paths[topic][3]]}
 const source=example.path
 const reader=source.startsWith('/news/')||source.startsWith('/resources/')
 const team=source.startsWith('/platform/')&&[6,7,8,9].some(i=>source==='/platform/'+platform[i][0])
 if(source==='/resources/intelligence/ai-disruption-enterprise-software'){
  const replace=topic===2
  return {audience:replace?'Software buyers who are considering switching vendors':'Software buyers who expect to spend less on an existing product',
   questions:[example.question,...(replace?['Which tasks can the replacement handle today?','What could still persuade you to renew?']:['Which tasks moved to another tool?','What would justify keeping the remaining seats?'])]}
 }
 if(source==='/news/qualitate-announces-25m-series-a')return {audience:'Investment teams that used a product before backing the company',questions:[example.question,'Which decision did the product change?','What did you still need to verify before investing?']}
 const audience=team?'Researchers who recently ran or reviewed a study':reader?'People directly involved in the decision described in the reading':paths[topic][2]
 const followUps=team?['Which part of the last study took the most effort?','What would you need to verify before acting on the result?']:['Can you walk through a recent example and who was involved?','What would have changed the outcome?']
 return {audience,questions:[example.question,...followUps]}
}
function loadPictures(){
 sampleSettled=true
 for(const img of el.querySelectorAll('img[data-later]')){
  img.src=img.dataset.later
  delete img.dataset.later
 }
}
function home(){
 // Only the first sample load competes with the data request.
 deferPictures=!sampleSettled
 try{

 el.innerHTML=`<section class="hero2-home wide"><div class="lead"><div class="eyebrow"><b></b>AI for primary research</div><h1>Hear what<br>moves <em>markets.</em></h1><p>Talk to the people making buying decisions. Qualitate finds the right experts, interviews them with AI, and connects every finding to the conversation.</p><div class="instant"><label for="instant">Your research question</label><select id="instant">${paths.map((row,i)=>`<option value="${i}" ${i===topic?'selected':''}>${esc(row[1])}</option>`).join('')}</select></div><div class="duo">
  <button type="button" data-control="try-demo" aria-controls="platform-demo">Try the live demo <span aria-hidden="true">↓</span></button>
  ${link('/plan','Plan your own study '+arrow,'btn hero2-plan')}
 </div></div><div class="hero2" data-dash-compact><p class="sample-loading" role="status">Loading the sample interviews…</p></div></section>

 <section class="wide" id="platform-demo" aria-label="Working sample"><div data-working-sample></div></section>
 <div class="wide" data-demos></div>
 <div class="wide sample-links">
  ${kicker('Explore the platform')}
  ${[0,4,3].map(i=>link('/platform/'+platform[i][0],esc(platform[i][1])+arrow,'textlink')).join('')}
  <p>On October 20, 2026, Qualitate reported over a million minutes of AI interviews. ${web('/news/qualitate-announces-25m-series-a','Read the announcement','inlineSource')}</p>
 </div>

 <div class="wide trust"><div>Customer stories<br> and sources</div>${[[4,'Insight Partners'],[13,'UiPath'],[3,'Alger'],[14,'Flashpoint'],[25,'Collibra']].map(([i,n],idx)=>external(base+(idx===4?'/news/qualitate-announces-25m-series-a':'/customers/'+clients[idx][0]),pic(i,n),'customerSource')).join('')}</div>

 ${storiesV2.signal()}
 <section class="soft"><div class="wide block">${kicker('Customer stories')}<div class="titleline"><h2>Decisions in <em>practice.</em></h2>${link('/customers','All customers →','textlink')}</div>${stories()}</div></section>

 <section class="wide block">${kicker('Research by audience')}<h2>Find your <em>perspective.</em></h2>${solutions.map(([slug,n,q])=>link('/solutions/'+slug,`<strong>${esc(n)}</strong><span>${esc(q)}</span>${arrow}`,'listline')).join('')}</section>

 <section class="wide double expert"><div>${kicker('Expert panel')}<h2>Share what<br>you <em>know.</em></h2><p>Contribute to studies that draw on your professional experience, on your schedule.</p>${btn('/experts','Explore the panel')}</div>${pic(70,'Qualitate colleagues at a retreat')}</section>${cta()}`
 }finally{deferPictures=false}


}

let disposeSample,homeTab='research',pendingStudy
function visitSample(instant=false){
 const section=$('#platform-demo')
 const heading=section.querySelector('h2,h3,[role="heading"]')||section
 heading.tabIndex=-1
 heading.focus({preventScroll:true})
 const paused=section.querySelector('[data-motion="off"]')||matchMedia('(prefers-reduced-motion: reduce)').matches
 section.scrollIntoView({behavior:instant||paused?'instant':'smooth',block:'start'})
}

async function loadSample(host,jump,restore){
 const launch=$('[data-control="try-demo"]')
 const picker=$('#instant'),compact=$('[data-dash-compact]'),demos=$('[data-demos]')
 const failed='Reload the page to try the working sample again.'
 if(picker){
  picker.onchange=()=>{pendingStudy=picker.selectedIndex}
  launch.onclick=()=>{
   jump=true
   launch.textContent='Loading the demo…'
   launch.setAttribute('aria-busy','true')
   compact.querySelector('.sample-loading').textContent='Loading your study. The dashboard will open here.'
  }
 }
 const cleanups=[]
 disposeSample=()=>{for(const cleanup of cleanups.reverse())cleanup()}
 try{
  const [dash,{studies},hero]=await Promise.all([
   import('./dash.mjs'),import('./study-data.mjs'),picker&&import('./hero.mjs')
  ])
  if(!host.isConnected)return
  if(pendingStudy!=null){
   dash.dispatch('setStudy',studies[pendingStudy].id)
   pendingStudy=null
  }
  function syncTopic(state){
   topic=studies.findIndex(s=>s.id===state.study)
   if(picker)picker.value=String(topic)
  }
  syncTopic(dash.getState())
  cleanups.push(dash.subscribe(syncTopic))
  if(picker){
   picker.onchange=()=>dash.dispatch('setStudy',studies[picker.selectedIndex].id)
   cleanups.push(hero.mountHero(compact,dash),()=>{homeTab=dash.getState().tab})
  }
  const tab=restore?'report':host.dataset.workingSample||homeTab
  const frame=dash.mountDashboard(host,{tab})
  cleanups.push(()=>frame.destroy())
  const dashboard=host.querySelector('[data-dash]')
  if(picker){
   function syncMotion(){compact.dataset.motion=dashboard.dataset.motion||'on'}
   dashboard.addEventListener('dash-motion',syncMotion)
   syncMotion()
   if(launch.hasAttribute('aria-busy')){
    launch.removeAttribute('aria-busy')
    launch.innerHTML='Try the live demo <span aria-hidden="true">↓</span>'
   }
   loadPictures()
   launch.onclick=()=>{
    history.replaceState(null,'','#/demo')
    visitSample()
   }
  }
  if(restore){
   const observer=new MutationObserver(resume)
   function resume(){
    const link=host.querySelector('[data-control="plan-study"]')
    if(!link)return
    observer.disconnect()
    link.focus({preventScroll:true})
    window.scrollTo(0,restore.y)
    requestAnimationFrame(()=>{
     if(document.activeElement!==link)return
     const rect=link.getBoundingClientRect()
     if(rect.top<0||rect.bottom>innerHeight)link.scrollIntoView({block:'center',behavior:'instant'})
    })
   }
   observer.observe(host,{childList:true,subtree:true})
   cleanups.push(()=>observer.disconnect())
   resume()
  }else if(jump){
   history.replaceState(null,'','#/demo')
   visitSample(true)
  }
  if(demos){
   try{
    const {mountDemos}=await import('./demos.mjs')
    if(host.isConnected)cleanups.push(mountDemos(demos,dashboard))
   }catch{demos.textContent='Reload the page to see the study examples.'}
  }
 }catch{
  if(!host.isConnected)return
  disposeSample()
  disposeSample=null
  host.textContent=failed
  if(compact){
   compact.textContent=failed
   loadPictures()
   launch.removeAttribute('aria-busy')
   launch.textContent='Try the live demo'
   launch.disabled=true
  }
  if(jump)visitSample(true)
 }
}

function plan(){

 const question=activeQuestion(),who=audienceText(),story=paths[topic][4]
 const origin=returnTo?link(returnTo.path,'Back to the report →','textlink'):example?'<p>Starting point</p>'+link(example.path,esc(label(example.path))+' →','textlink'):'<p>Related story</p>'+link('/customers/'+clients[story][0],esc(clients[story][1])+' →','textlink')

 el.innerHTML=paper(heading('Research planner','What do you want to <em>learn?</em>','Pick a business question to draft a study. This local preview uses editable examples and does not launch interviews.')+

 `<div class="filters">${example?'<button aria-pressed="true" disabled>Selected question</button>':''}${paths.map(([n],i)=>`<button data-brief="${i}" aria-pressed="${!example&&i===topic}">${esc(n)}</button>`).join('')}</div><div class="study"><div><h2>${esc(question)}</h2><p>Interview audience</p><strong>${esc(who)}</strong>${example?.audience?'<details class="audienceEdit"><summary>Edit audience</summary><label for="audience">Interview audience</label><textarea id="audience" rows="3" maxlength="400">'+esc(who)+'</textarea></details>':''}${origin}</div><div><label for="guide">Interview guide</label><textarea id="guide" rows="7" maxlength="1500">${esc(guide())}</textarea><div class="duo">${btn('/book-a-demo','Preview request')}<button class="textlink" id="save">Save plan <span aria-hidden="true">↓</span></button></div></div></div>`)

 if($('#audience'))$('#audience').oninput=e=>{
  const value=e.target.value.trim()||example.audience
  audiences.set(draftKey(),value)
  $('.study strong').textContent=value
 }
 $('#guide').oninput=e=>drafts.set(draftKey(),e.target.value)

 $('#save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([question+'\n'+audienceText()+'\n\n'+$('#guide').value],{type:'text/plain'}));a.download='research-plan.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}

}

const drafts=new Map()

function guide(){return drafts.get(draftKey())??(studyContext()?.questions??paths[topic][3]).map((q,i)=>(i+1)+'. '+q).join('\n\n')}

function request(){

 el.innerHTML=paper(heading('Private simulation','Preview a demo request','Explore what the team would receive. This example uses fictional data. Nothing gets submitted to Qualitate.')+

 `<div class="study"><form id="intake"><label for="type">Firm type</label><select id="type">${solutions.map((s,i)=>`<option ${i===target?'selected':''}>${esc(s[1])}</option>`).join('')}</select><label for="need">Research question</label><input id="need" value="${esc(savedNeeds.get(draftKey())??activeQuestion())}" required maxlength="140">${example?.audience?'<p>Interview audience</p><strong>'+esc(audienceText())+'</strong>':''}<label class="consent"><input type="checkbox" required>Allow a simulated follow up for this example</label><button class="btn">See sample handoff ${arrow}</button></form><div id="receipt" aria-live="polite"><h3>Sample firm</h3><p>North Ferry Research · Fictional account</p>${web('/book-a-demo','Official booking page')}</div></div>`)

 $('#intake').oninput=e=>{if(e.target.id==='need')savedNeeds.set(draftKey(),e.target.value);target=$('#type').selectedIndex;$('#receipt').textContent='Request changed. Preview again to update the handoff.'}

 $('#intake').onsubmit=e=>{e.preventDefault();const need=$('#need').value.trim();if(!need){$('#need').focus();$('#receipt').textContent='Enter a research question.';return}

 const override=need!==activeQuestion()

 $('#receipt').innerHTML=`<div class="label">Local preview only</div><h3>${esc($('#type').value)} research</h3><p>${esc(need)}</p>${example?.audience?'<p>Interview audience</p><strong>'+esc(audienceText())+'</strong>':''}<p>${override?'Template for review · Check the questions against your edited brief.':'Interview guide'}</p><div class="recap">${esc(guide())}</div><p>Proposed sales handoff</p><strong>${esc($('#type').value)} team · ${override?'Check topic with buyer':example?'Review source question':esc(paths[topic][0])}</strong><p>Confirm the audience and research deadline before the call.</p><small>Source · Website preview · No data sent</small><p>${link('/plan','Return to planner →')}</p>`}

}





const localLabels=Object.assign(Object.create(null),{'/':'Home','/demo':'Working sample','/plan':'Plan your own study','/book-a-demo':'Book a demo','/join-the-panel':'Join the panel','/concept':'About this concept'})
function label(p){

 const name=Object.values(cats).flat().find(a=>a[0]===p)?.[1]

 if(!p.startsWith('/'))return 'Page unavailable'
 return name||(Object.hasOwn(summary,p)&&summary[p][0])||clients.find(x=>'/customers/'+x[0]===p)?.[1]||localLabels[p]||byPath(p)?.title||'Page unavailable'

}

const results=docs=>docs.map(x=>link(x.path,`<span>${esc(label(x.path))}</span>${arrow}`,'result')).join('')||'<p>No matching pages. Try another topic.</p>'

function search(){

 const value=$('#query').value.trim().toLowerCase().split(/\s+/)

 const docs=[{path:'/plan',title:'Plan your own study',summary:'Audience and interview guide'},...pages].filter(x=>!['/qualitate-for-experts','/join-the-panel'].includes(x.path))

 const matches=docs.filter(x=>value.every(w=>(label(x.path)+' '+x.path+' '+x.summary+' '+launchIndex(x.path)).toLowerCase().includes(w)))

 matches.sort((a,b)=>Number(value.every(x=>label(b.path).toLowerCase().includes(x)))-Number(value.every(x=>label(a.path).toLowerCase().includes(x))))

 $('#matches').innerHTML=results(matches)

}

$('#query').oninput=search

$('#find').onclick=()=>{closeNav();modal.showModal();$('#query').value='';search();$('#query').focus()}

document.addEventListener('change',e=>{if(e.target.id==='instant')topic=Number(e.target.value)})
function detail(p){
 const doc=byPath(p)
 const page=storiesV2.render(p)
 const sector=solutions.find(x=>p==='/solutions/'+x[0])
 if(!sector&&page)return page
 if(doc&&Object.hasOwn(journal,p))return storiesV2.article(doc)
 if(sector){

  const [,n,q,desc,i,a]=sector;target=solutions.indexOf(sector);topic=[0,3,0,1,2][target]

  return paper(heading('Solutions · '+n,esc(q),desc)+`<div class="instant"><label for="instant">Your research question</label><select id="instant">${paths.map((row,i)=>`<option value="${i}" ${i===topic?'selected':''}>${esc(row[1])}</option>`).join('')}</select></div><div class="duo">${btn('/plan','Plan your own study')}${web(p,'Official overview')}</div>${page}<div class="double inset"><div>${kicker('Explore the platform')}<h2>${esc(platform[a][1])}</h2><p>${esc(platform[a][2])}</p>${link('/platform/'+platform[a][0],'View capability →','textlink')}</div>${stories([i])}</div><div class="directory">${groupLinks('Solutions')}</div>`)

 }

 if(p==='/concept')return concept()

 if(!doc)return paper(heading('Page unavailable','Try the research library.')+btn('/resources/intelligence','Open the library'))

 return paper(heading('Official policies',esc(doc.title),doc.summary)+web(p,'Read official policy','btn'))
}
function concept(){

 return paper(heading('Independent work sample','A clearer path to <em>evidence.</em>','This private redesign is a concept, unaffiliated with Qualitate. No bookings, interviews or signups happen here. Original reports, jobs and legal documents open at their source.')+

 `<div class="study"><div><h2>Offer comparison</h2><p>Test two calls to action with invented visitor events. A repeat visit keeps its original offer. In this example a seller marks a request qualified when the buyer names a research question and an audience. We count that decision only after a visit and a request for the same offer, with permission at each step. No real visitors are tracked.</p><button class="btn" id="run">Run sample events ${arrow}</button></div><div id="tally" aria-live="polite">${kicker('Simulation')}<p>A · Book a demo</p><p>B · Plan your own study</p></div></div><div id="eventTrail"></div>${link('/plan','Plan your own study →','textlink')}`)

}

function replay(){

 const ev=[]

 for(const [visitor,arm,kinds,consent=true] of [['01','A',['view','request','qualified']],['01','A',['view','request','qualified']],['02','A',['view']],['03','B',['view','request']],['04','B',['view','request','qualified']],['05','B',['view','request','qualified'],false],['06','B',['qualified']]]){

 for(const kind of kinds)ev.push({id:ev.length,visitor,arm,kind,consent})}

 const exclusions={};const data=report(ev,exclusions)

 const result=(data.A.request===data.B.request?'Both offers drew equal requests.':(data.A.request>data.B.request?'A':'B')+' drew more requests.')+(data.A.qualified===data.B.qualified?' Both produced the same number of qualified requests.':' Qualified counts also differ.')

 $('#tally').innerHTML=kicker('Fictional visitors')+['A','B'].map(k=>`<p>${k} · ${k==='A'?'Book a demo':'Plan your own study'}<br>${data[k].view} visitors, ${data[k].request} requested, ${data[k].qualified} qualified</p>`).join('')+'<strong>'+result+'</strong><p>Events excluded · '+exclusions.duplicate+' repeats, '+exclusions.consent+' without permission, '+exclusions.sequence+' out of sequence.</p><p>This small simulation tests counting rules. It cannot predict which offer will work better.</p>'
 // Replay the same rules through each event so exclusions cannot diverge from the totals.
 const reasons={duplicate:'Repeat',consent:'No permission',sequence:'Out of sequence'}
 let previous={duplicate:0,consent:0,sequence:0}
 const rows=ev.map((event,i)=>{
  const next={}
  report(ev.slice(0,i+1),next)
  const reason=Object.keys(reasons).find(key=>next[key]>previous[key])
  previous=next
  return `<tr><td>${event.visitor}</td><td>${event.arm}</td><td>${event.kind}</td><td>${reason?reasons[reason]:'Counted'}</td></tr>`
 }).join('')
 $('#eventTrail').innerHTML=`<details class="eventLog"><summary>Inspect the invented events</summary>
 <p>Visitor 03 requested a plan but left the audience blank. Visitors 01 and 04 supplied both details, so the seller marked their requests qualified. Repeated events count only once.</p>
 <table><caption>Events in order of arrival</caption><thead><tr><th>Visitor</th><th>Offer</th><th>Event</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table></details>`


}

history.scrollRestoration='manual'
let returnTo
function route(event){

 closeNav();modal.close()

 const skip=location.hash==='#main'
 if(skip&&el.firstChild){el.focus();return}
 const p=skip?'/':location.hash.slice(1)||'/'
 const restore=returnTo?.path===p?returnTo:null
 if(!['/plan','/book-a-demo'].includes(p))returnTo=null

 document.title=label(p)+' · Qualitate concept'

 if(!['/plan','/book-a-demo'].includes(p))example=null
 disposeSample?.()
 disposeSample=null
 if(p==='/'||p==='/demo')home()

 else if(p==='/plan'){plan()}

 else if(p==='/book-a-demo')request()

 else if(p==='/news'||p==='/resources/intelligence')storiesV2.browse(p)

 else el.innerHTML=detail(p)

 if(event||skip)el.focus({preventScroll:true})
 window.scrollTo(0,0)
 const host=$('[data-working-sample]')
 if(host)loadSample(host,p==='/demo',restore)

}

document.addEventListener('click',e=>{

 const a=e.target.closest('a'),b=e.target.closest('button')

 if(a){if(a.dataset.planner!==undefined){
    if(a.dataset.control==='plan-study')returnTo={path:location.hash==='#main'?'/':location.hash.slice(1)||'/',y:scrollY}
    topic=Number(a.dataset.planner)
    example={question:a.dataset.question,audience:a.dataset.audience,path:location.hash.slice(1)||'/'}
  }closeNav();modal.close();if(a.getAttribute('href')==='#main'){e.preventDefault();el.focus();return}if(a.hash===location.hash)window.scrollTo(0,0);return}

 if(!e.target.closest('header'))closeNav()

 if(!b)return

 if(b.dataset.nav){menu(b);if(!shelf.hidden&&matchMedia('(max-width:940px)').matches)shelf.style.top=nav.getBoundingClientRect().bottom+'px';else shelf.style.top=''}


 if(b.dataset.brief&&(example||Number(b.dataset.brief)!==topic)){example=null;topic=Number(b.dataset.brief);plan();document.querySelector('[data-brief="'+topic+'"]').focus({preventScroll:true})}

 if(b.id==='run')replay()

})

window.addEventListener('keydown',e=>{

 if(e.key==='Escape'&&!modal.open){const btn=$('[data-nav][aria-expanded=true]');const m=nav.classList.contains('open');closeNav();if(m)mobile.focus();else btn?.focus()}

 if(e.key==='Tab'&&!shelf.hidden&&shelf.contains(e.target)){

  const links=[...shelf.querySelectorAll('a')]

  const trigger=$('[data-nav][aria-expanded=true]')

  if((e.shiftKey&&e.target===links[0])||(!e.shiftKey&&e.target===links.at(-1))){

   e.preventDefault();const next=e.shiftKey?trigger:trigger?.nextElementSibling

   if(nav.classList.contains('open')&&next){shelf.hidden=true;trigger.setAttribute('aria-expanded','false')}else closeNav()

   ;(next||$('#find')).focus();return

  }

 }

 if(e.key==='Tab'&&e.target.dataset?.nav&&!shelf.hidden&&!e.shiftKey){e.preventDefault();shelf.querySelector('a')?.focus();return}

 if(e.key==='ArrowDown'&&e.target.dataset?.nav){e.preventDefault();if(e.target.getAttribute('aria-expanded')!=='true')menu(e.target);shelf.querySelector('a')?.focus()}

})

let vw=innerWidth

document.addEventListener('focusin',e=>{if(!e.target.closest('header'))closeNav()})

window.addEventListener('resize',()=>{if(innerWidth===vw)return;vw=innerWidth;closeNav()})

window.addEventListener('hashchange',route)

route()



