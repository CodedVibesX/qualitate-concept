const announcement='/news/qualitate-announces-25m-series-a'
const report='/resources/intelligence/ai-disruption-enterprise-software'
const founder='https://x.com/S_Kadakia/status/2112544300751896702'
const follow='https://x.com/S_Kadakia/status/2112544314530111766'
const names='Alger, Stone Point Capital, Squarepoint, UiPath, Collibra, Alteryx and Commvault'
const tag='Sagar Kadakia · October 20, 2026'
const options=[
 ['Spending cuts','27%','of planned spending cuts','Which part of your software budget would you reduce first because of AI?',3],
 ['Replacements','18%','of planned cancellations','What would make you replace a vendor with an AI tool at renewal?',2]
]
export function launchIndex(path){
 if(path===announcement)return 'Founding team Sagar Kadakia Insight Partners IA Ventures Crew Capital Series A revenue run rate net revenue retention NRR 300% 10x million minutes interviews 100+ launch video '+names
 if(path===report)return '4,800 discussions AI spending cuts churn flat budgets 27% 18% 3% 9% cancellations'
 return ''
}
export function pressRoom({link,web,kicker,outside,actions,nextPlan,safe}){
 const video=(about=false)=>about?
  `<div class="launchVideo">${outside(founder,'Watch the founder’s launch video on X','btn')}<p>Opens the original post on X in a new tab. Captions depend on the X player.</p></div>`:
  outside(founder,'Watch the launch on X','textlink')
 const customerNames=()=>`<section class="customerNames chapter">${kicker('Also named in the Series A announcement')}<p>${safe(names)}.</p>${web(announcement,'Customer list from October 2026')}</section>`
 const facts=()=>`<section class="launchFacts"><div class="byline">${kicker(tag)}${video()}</div>
 <h2>What the team <em>reported.</em></h2>
 <dl>${[
  ['100+','investment firms and enterprises using Qualitate'],
  ['1M+','minutes of interviews conducted by AI'],
  ['>10×','increase in revenue run rate since the start of 2026'],
  ['>300%','net revenue retention over the prior 12 months']
 ].map(([n,l],i)=>`<div><dt>${safe(n)}</dt><dd>${safe(l)}${i===0?outside(founder,'Founder’s post · October 20, 2026','factSource'):''}</dd></div>`).join('')}</dl>
 <p class="sourceNote">Company figures at the time of the announcement. ${web(announcement,'Founder’s letter · October 20, 2026')}</p></section>
 <section class="double chapter">
 <div>${kicker('The investment')}<h2>A customer led <em>the round.</em></h2></div>
 <div><p>Insight Partners had used Qualitate to test ideas with customers before leading the $25 million round. IA Ventures and Crew Capital also participated.</p>
 <p>In one project, an investment team needed to know which AI capabilities people would pay for. Within five days, the team had 16 interviews to compare.</p>
 ${actions(link('/customers/insight-partners','Explore the case →','textlink'))}</div></section>
 <section class="chapter">${kicker('The product direction')}<h2>Each study informs <em>the next.</em></h2>
 <div class="researchSteps">
 ${[
 ['/platform/context-memory','Bring the history','Start with earlier calls, customer documents and the decision your team faces.'],
 ['/platform/continuous-monitoring','Watch for a change','Revisit the same question over time. Which buyers changed their plans, and when?'],
 ['/platform/ai-moderated-interviews','Ask why','Use a prior answer to guide the next expert interview. Bring the finding back to the team through an integration.']
 ].map(([url,title,copy],i)=>link(url,`<small>0${i+1}</small><h3>${safe(title)} <span aria-hidden="true">→</span></h3><p>${safe(copy)}</p>`)).join('')}
 </div>${actions(link(report,'See the software study →','textlink'),link('/platform/integrations','How findings reach a team →','textlink'))}</section>`
 function signal(){
  return `<section class="wide signal"><div>${kicker('From the research library · September 2026')}<h2>Will buyers spend less <em>or switch?</em></h2>
  <p>Both choices put revenue at risk. Qualitate asked software buyers where AI was changing their plans. Compare the two answers and build your next interview around one of them.</p>
  ${actions(link(report,'Explore the findings →','btn'),link(announcement,'Watch the founder story →','textlink'))}</div>${chart()}</section>`
 }
 function chart(){
  return `<figure class="researchChart"><figcaption>Share of software buyer discussions linking AI to a change in spending plans</figcaption>
  <div class="barSpace">${[['Jul to Dec 2025','3'],['Jan to Jun 2026','9']].map(([label,n])=>`<div class="signalBar"><span>${safe(label)}</span><span class="measure"><b class="measure${safe(n)}"></b></span><strong>${safe(n)}%</strong></div>`).join('')}<div class="axis" aria-hidden="true"><span>0%</span><span>5%</span><span>10%</span></div></div>
  <p>The bars compare two time periods across over 4,800 discussions. Each bar combines plans to cut spending, hold a budget flat or leave a vendor.</p>
  ${web(report,'Source · The AI Disruption Report','chartSource')}</figure>`
 }
 function question(i){
  const [,,,q,topic]=options[i]
  return `${kicker('Suggested interview question')}<h3>${safe(q)}</h3>${actions(nextPlan(topic,q,'Plan a follow up'))}`
 }
 function findings(){
  return `<section class="reportFocus chapter"><div class="double"><div>${kicker('Enterprise software · 2025 to 2026')}<h2>Where did buyers <em>change plans?</em></h2>
  <p>In the first half of 2026, buyers mentioned AI as a reason for changing spending plans in 9% of discussions, up from 3% in the prior half. These were intentions. The study did not measure completed cancellations.</p>
  ${actions(outside(follow,'Founder’s report preview'))}</div>${chart()}</div>
  <div class="double questionBuilder"><div>${kicker('First half of 2026')}<h3>What role did AI play?</h3>
  <p>Choose an outcome to shape the next interview. Each percentage uses a different group of decisions.</p>
  <div class="signalOptions" role="group" aria-label="Choose a planned outcome">${options.map(([label,n,denom],i)=>`<button data-signal="${i}" aria-pressed="${i===0}"><strong>${safe(n)}</strong><span>${safe(denom)} were attributed to AI</span></button>`).join('')}</div></div>
  <div id="studyNext" class="inset" aria-live="polite">${question(0)}</div></div></section>`
 }
 document.addEventListener('click',e=>{
  const trigger=e.target.closest('button[data-signal]')
  if(!trigger)return
  document.querySelectorAll('[data-signal]').forEach(x=>x.setAttribute('aria-pressed',String(x===trigger)))
  document.querySelector('#studyNext').innerHTML=question(Number(trigger.dataset.signal))
 })
 return {founder,video,customerNames,signal,report,announcement,section:path=>path===announcement?facts():path===report?findings():''}
}
