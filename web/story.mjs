import {pressRoom,launchIndex} from './launch.mjs'
import {people} from './people.mjs'
import {platform,solutions,clients} from './content.mjs'
import {jobs} from './openings.mjs'
import {pages} from './catalog.js'
import {journal} from './journal.mjs'

const funding='/news/qualitate-announces-25m-series-a'
const company='https://www.linkedin.com/company/qualitate-io'
const login='https://app.qualitate.io/login'
const panelLogin='https://survey.qualitate.io/'
const data=[
 ['Investing','An investor needed to understand how much customers valued new AI capabilities in a portfolio product.','The team asked customers and partners about real tasks, alternatives and the cost of getting the work done.','Feedback in five days gave the team a way to compare product ideas before committing engineering time.','Which manual task is expensive enough to justify paying for an AI feature?',1,4],
 ['Enterprise','Different groups at UiPath needed to understand a market beyond the customers already talking to sales.','Research teams brought buyer conversations into discussions about pricing, feature priorities, rivals and possible acquisitions.','The same evidence could support several decisions. A rival mentioned in a pricing study might also matter to corporate development.','Which other product made the shortlist, and what tipped the decision?',2,0],
 ['Investing','A portfolio manager wanted to know if a change in technology budgets was widespread.','Alger described the possibility of reaching a hundred CIOs in a quarter where it might once have spoken with ten. Comparing responses gave the team a way to look for exceptions.','An analyst could ask which parts of an investment thesis held across buyers and where a different question was needed.','What spending did you defer to make room for your latest purchase?',3,2],
 ['Enterprise','Flashpoint needed to decide how to charge for a new AI capability. Current accounts could explain only part of its market.','The team reached more than twenty threat intelligence buyers and explored how customers assess value and set budgets.','The marketing team brought direct buyer evidence to discussions with leadership about the pricing model.','Which usage would you pay for separately, and what should the base plan include?',1,4],
 ['Advisory','The analysts at theCUBE wanted to understand the market around a CoreWeave event in time to inform coverage.','Fifteen interviews in eight business days added practitioner views to the analysis.','The team could compare a company narrative with the experience of buyers while the topic was still timely.','In your last infrastructure decision, which constraint changed your choice?',3,1],
 ['Advisory','A diligence team must understand why customers stay and what could put growth at risk.','West Monroe describes using buyer and market research both while assessing a deal and when advising portfolio companies.','This case illustrates where to use interviews across the investment cycle. The public overview does not quantify a financial return.','What would need to change for you to consider a different provider?',0,5]
]
const stages=[
 ['Before a study','Who has the right experience?','Qualitate checks a participant’s role, employer, background and subject expertise before using that perspective. A firm can restrict which people may start research.'],
 ['Before the interview','Which questions may be asked?','Participants agree to the relevant terms. A firm can route proposed questions to compliance staff for changes and approval before the interview.'],
 ['Before sharing','What can the team read?','Completed interviews are screened for conflicts, inconsistencies, confidential information, personal data and material information that is not public. A firm can add its own review before granting access.']
]
const controls=[
 ['Role permissions','A firm can separate who may read interviews, launch studies, manage access or review work.'],
 ['Question approval','A reviewer can change the interview guide or withhold approval until concerns are resolved.'],
 ['Response approval','After Qualitate’s own checks, a designated reviewer can accept or reject a completed interview for internal use.'],
 ['Project access','Choose a default sharing policy, then limit a sensitive project to a smaller group.'],
 ['Research budgets','Allocate credits to individual teams and check a request against that team’s remaining balance.']
]
const faq=[
 ['What is the panel?','Qualitate invites professionals to share firsthand experience in paid research. The work can include individual topics or studies repeated over time.'],
 ['How do I apply?','Open the official application and describe the products, markets and decisions you know. This preview does not collect applications.'],
 ['Who can participate?','Practitioners, managers and executives may apply. Each invitation depends on relevant experience.'],
 ['What is an AI interview like?','The interviewer follows a guide, listens to the answer and asks follow up questions. Discuss only information you are allowed to share.'],
 ['How will I know if there is a match?','Qualitate contacts potential participants with the topic, deadline and compensation. You can decide whether to accept each opportunity.'],
 ['Can I use my phone?','Qualitate recommends Chrome on a computer. Some surveys also work on a phone. Check the invitation for the format.'],
 ['How much time should I set aside?','Most interviews take about 25 to 40 minutes. The invitation gives the estimate for that study.'],
 ['How does payment work?','Qualitate lists payment within 5 to 10 business days after completion. Payment methods vary by location. Check the offer before accepting.'],
 ['Can I take part outside the US?','The panel is international. Qualitate lists payment in US dollars.'],
 ['Can I also work with other networks?','Qualitate allows this. Check your own employer and contractual obligations before taking part.']
]


const how=[
 ['Type the decision you face','Compare relevant interviews and open the exchange behind a finding. If buyers disagree, build a study around the difference.','transcript-library',2],
 ['Narrow the evidence','Filter by company, market or keyword. Check the speaker’s role and read the question before treating a comment as evidence.','research-agent',2],
 ['Track a change in demand','Compare buyer plans for adoption, spending and churn. Use an interview to test whether a budget change means fewer seats or a different vendor.','continuous-monitoring',3],
 ['Decide what warrants another look','Watch an important question over time. When a new interview challenges the earlier view, ask what changed and whether it affects the decision.','company-market-signals',0],
 ['Choose people who can answer','Specify the experience you need and review the interview guide. Compare replies and the follow up questions behind each finding.','simulations',1],
 ['Start with your own conversations','Capture a call or bring a transcript into the workspace. Use the language buyers actually used to shape the next round of interviews.','context-memory',2],
 ['Rehearse before recruiting','Try a guide against simulated perspectives grounded in earlier interviews. Check the supporting conversations and validate predictions with real participants.','ai-moderated-interviews',1],
 ['Give the team a starting point','Add earlier research and internal documents to the project. Use the shared background to avoid repeating questions a previous call already answered.','workspace-projects',0],
 ['Make a decision easy to revisit','Keep the interview guide, evidence and collaborators together. Decide who needs to see each project before sharing a finding.','integrations',2],
 ['Choose where research should appear','Use the API to request research, a feed for recurring data, or MCP to bring context into an AI tool. Keep a path to the underlying conversation.','research-agent',3]
]
const methods=[
 ['Before a deal','Ask renewing customers what would make them reconsider. Compare them with customers who already left.','Test whether the growth plan assumes more loyalty than buyers describe.'],
 ['Ahead of earnings','Interview people who approve purchases. Separate planned spending from projects that have funding.','Look for a shift that could challenge the investment thesis.'],
 ['During underwriting','Ask customers which contracts they would renegotiate first if budgets fell.','Test how exposed the borrower is to delayed renewals or smaller contracts.'],
 ['Before funding expansion','Talk to early adopters and teams that tried a product and walked away.','Find which features earn a budget of their own and which buyers expect for free.'],
 ['After a lost sale','Include the buyers who ruled you out before talking to sales. Ask when they chose an alternative.','Decide whether pricing, positioning or a product gap deserves attention first.']
]
const safe=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const tiles=arr=>`<div class="notesGrid">${arr.map(([key,title,body])=>`<section><small>${safe(key)}</small><h3>${safe(title)}</h3><p>${safe(body)}</p></section>`).join('')}</div>`
const disclosure=rows=>`<div class="readMore">${rows.map(([q,a])=>`<details><summary>${safe(q)}</summary><p>${safe(a)}</p></details>`).join('')}</div>`
export function sections({link,web,external,btn,paper,heading,kicker,pic,stories,groupLinks}){
 const outside=(url,text,cls)=>external(url,safe(text),cls)
 const teamList=rows=>rows.map(([name,role,,pic])=>`<article><img loading="lazy" width="480" height="480" src="./assets/${safe(pic)}" alt="Portrait of ${safe(name)}"><h3>${safe(name)}</h3><p>${safe(role)}</p></article>`).join('')
const roleList=(team='',query='')=>jobs.filter(([role,dept,city])=>(!team||team===dept)&&match(query,role,dept,city)).map(([role,dept,city,url])=>external(url,`<span>${safe(role)}</span><small>${safe(dept)} · ${safe(city)}</small>`,'result vacancy')).join('')||'<p class="empty">No openings match. Try a different title or choose all teams.</p>'
const match=(q,...text)=>q.toLowerCase().trim().split(/\s+/).every(word=>text.join(' ').toLowerCase().includes(word))
const options=arr=>[...new Set(arr.filter(Boolean))].sort().map(v=>`<option>${safe(v)}</option>`).join('')
const peopleFilters=`<div class="directoryTools"><label>Find a person or title<input type="search" id="teamFind" placeholder="Try applied AI"></label><label>Team<select id="teamFilter"><option value="">All teams</option>${options(people.map(x=>x[2]))}</select></label></div>`
const profile=`<section class="chapter" id="directory"><div class="titleline"><h2>Meet the <em>team.</em></h2><p>Browse the public directory as it appeared on December 14, 2026. ${outside('https://www.qualitate.io/about','Current directory','inlineSource')}</p></div>${peopleFilters}<p id="teamCount" role="status">${people.length} people</p><div id="roster">${teamList(people)}</div></section>`
const actions=(...items)=>`<div class="duo storyLinks">${items.join('')}</div>`
const postTrail=()=>`<section class="chapter"><h2>From the <em>team.</em></h2><div class="postTrail">${[
 ['Dylan Reider · Operations','How a call led by a researcher can shape later AI interviews.','https://x.com/dylan_reider/status/2124889195877429314'],
 ['Isabelle Lowe · Insights','Why the team looks for people who can design and run their own growth experiments.','https://x.com/ibselles/status/2095491591230083241'],
 ['Sagar Kadakia · Founder','A walkthrough of a study that starts with an expert conversation.','https://x.com/S_Kadakia/status/2124888405330821579'],
 ['Qualitate · Payments','A look at how merchants and payment buyers plan to spend in the coming year.','https://x.com/qualitateio/status/2132491840410542438']
].map(([n,k,u])=>external(u,`<div><small>${safe(n)}</small><h3>${safe(k)}</h3></div>`,'dispatch')).join('')}</div>${actions(outside(company,'Company updates on LinkedIn'),outside('https://x.com/qualitateio','Qualitate on X'))}</section>`

 const leads=(name,title,body,img,alt,more)=>`<div class="aboutLead"><div>${heading(name,title,body)}${more}</div><figure>${pic(img,alt,'',true)}<figcaption>${safe(alt)}</figcaption></figure></div>`
 const gallery=(images)=>`<div class="photos">${images.map(([img,label])=>pic(img,label)).join('')}</div>`
 const caseList=(section='All')=>stories(data.flatMap((item,i)=>section==='All'||item[0]===section?[i]:[]))
 const pathsByTopic=[0,3,0,1,2]
 const nextPlan=(topic,question,label='Plan your own study')=>`<a class="btn" data-planner="${safe(topic)}" data-question="${safe(question)}" href="#/plan">${safe(label)} <span aria-hidden="true">→</span></a>`
 const press=pressRoom({link,web,kicker,outside,actions,nextPlan,safe})
 function render(path){
 if(path==='/about')return paper(
 leads('About Qualitate · New York','The people behind <em>the research.</em>','When buyers change suppliers, a sales report shows the loss. A conversation can explain the decision. Sagar Kadakia founded Qualitate to bring those conversations into the everyday work of investors and companies.',71,'The Qualitate team together outdoors',actions('<button class="btn" data-jump="directory">Meet the team <span aria-hidden="true">↓</span></button>',link('/careers','Explore careers →','textlink')))+
 tiles([['Research','Start with a decision','Researchers define what would change their view, then identify the people with direct experience.'],['Interviews','Follow the answer','An AI interviewer can use an earlier expert call to ask a more specific question. Specialists can add their own context and calls.'],['Evidence','Return to the source','Teams compare responses across a market and open the conversations behind a finding before acting on it.']])+
 `<section class="chapter"><div class="double"><div>${kicker('How the company grew')}<h2>From customer <em>to investor.</em></h2><p>In April 2026, Qualitate announced a $7 million seed round led by IA Ventures and Crew Capital. In October, Insight Partners led a $25 million Series A after using Qualitate in its own research. Both seed investors joined the round.</p>${actions(link('/news/announcing-qualitate','Seed announcement →','textlink'),link(funding,'Series A story →','textlink'))}${press.video(true)}</div>${external(press.founder,pic(221,'Watch Sagar Kadakia announce the Series A on X'),'launchStill')}</div></section>`+
 `<section class="inset"><div>${kicker('An example from the research team')}<h2>What keeps a customer?</h2><p>In a study shared by Qualitate, Isabelle Lowe explored why companies keep Workday. Buyers described the effort of changing systems and the value of keeping information in one place. A useful next question is what a replacement would have to do to justify the switch.</p>${actions(outside(company,'Research updates on LinkedIn'),nextPlan(0,'What keeps a customer?','Explore renewal risk'))}</div></section>`+
 profile+postTrail()+actions(web('/about','Qualitate team and investors')))
 if(path==='/careers')return paper(heading('Careers · New York','Build the next <em>research tool.</em>','Help investors and companies find the right people, ask better questions and understand what buyers actually do. Explore the openings by team or search for a job title.')+
 actions('<button class="btn" data-jump="openings">Find a role <span aria-hidden="true">↓</span></button>',link('/about','Meet the team →','textlink'),outside(company,'Life at Qualitate on LinkedIn'))+
 gallery([['x4','Team presentation in New York'],['x7','Colleague and office dog'],[72,'Outdoor team lunch']])+
 `<section class="double chapter"><div>${kicker('How teams work')}<h2>Close to the people <em>using the product.</em></h2></div><div><p>Operations leader Dylan Reider credits frequent customer contact with helping engineers turn research needs into product changes. For example, a researcher can now use an expert call to shape questions for a larger study.</p>${actions(outside(company,'Engineering on LinkedIn'),outside('https://x.com/dylan_reider/status/2124889195877429314','See the interview example'))}</div></section>`+
 `<section id="openings" class="chapter"><div class="titleline"><h2>Open <em>roles.</em></h2><p>December 14, 2026 snapshot. Each role opens its original listing. Check location, schedule and availability there.</p></div><div class="directoryTools"><label>Title or location<input type="search" id="roleSearch" placeholder="Try GTM Engineer"></label><label>Team<select id="department"><option value="">All teams</option>${options(jobs.map(x=>x[1]))}</select></label></div><p role="status" id="roleCount">${jobs.length} openings</p><div id="jobs">${roleList()}</div>${actions(outside('https://jobs.ashbyhq.com/qualitate','Live job board','btn'),web(path,'Careers at Qualitate'))}</section>`)
 if(path==='/customers')return paper(heading('Customers','What changed <em>the decision?</em>','Explore six cases by the kind of work you do. Each story connects the question the team faced to the people they consulted and the decision that followed.')+
 `<div class="filters" aria-label="Filter customer stories">${['All','Investing','Enterprise','Advisory'].map(n=>`<button data-case="${safe(n)}" aria-pressed="${n==='All'}">${safe(n)}</button>`).join('')}</div><div id="caseList" aria-live="polite">${caseList()}</div>`+actions(web(path,'Original customer library'))+press.customerNames())
 const index=clients.findIndex(c=>'/customers/'+c[0]===path)
 if(index!==-1){
  const [,name,metric,q,note,img,logo]=clients[index], [type,problem,method,decision,prompt,topic,feature]=data[index]
  return paper(`<div class="double caseLead"><div>${pic(logo,name,'customerLogo')}${heading(name+' · '+type,safe(q),note)}${web(path,index===2?'Alger case · Undated · Checked December 14, 2026':'Read the original story')}</div>${pic(img,name+' customer story','full',true)}</div>`+
  tiles([['The decision','What was at stake',problem],['The research',metric,method],['The takeaway','How to use the evidence',decision]])+
  `<section class="inset">${kicker('Example question for a new study')}<h2>${safe(prompt)}</h2>${actions(nextPlan(topic,prompt),link('/platform/'+platform[feature][0],safe(platform[feature][1])+' →','textlink'))}</section>`+actions(link('/customers','All customer stories →','textlink'),link('/customers/'+clients[(index+1)%6][0],'Next · '+safe(clients[(index+1)%6][1])+' →','textlink')))
 }
 if(path==='/compliance')return paper(heading('Compliance','Who checks <em>the research?</em>','Review what happens before an expert takes part, how interview questions are handled and who can see the results. These are Qualitate’s published practices.')+
 tiles(stages)+`<section class="chapter"><div class="titleline"><h2>Controls for <em>your firm.</em></h2><p>Explore the choices a compliance team can make when setting up a study.</p></div>${disclosure(controls)}</section>`+
 `<section class="inset">${kicker('Privacy and oversight')}<h2>Where does the work go?</h2><p>Qualitate says custom research stays in the customer workspace and is excluded from model training. Its compliance page describes encryption, limited access, independent testing and SOC 2 Type II controls. Confirm the scope and current reports with the provider.</p>${actions(web(path,'Official compliance details','btn'),web('/privacy-policy','Privacy policy'),link('/contact','Contact the team →','textlink'))}</section>`)
 if(['/experts','/qualitate-for-experts','/join-the-panel'].includes(path))return paper(
 heading('Experts','Share what you <em>know.</em>','If you help choose software, operate equipment or manage a budget, your experience can help someone else understand that market. Participation is voluntary and each study has its own terms.')+
 actions(web('/join-the-panel','Apply to the panel','btn'),outside(panelLogin,'Expert login'),web('/experts','Official FAQs'))+
 tiles([['01 · Apply','Tell the team what you do','Describe the markets and decisions you know firsthand. Invitations depend on a match.'],['02 · Accept','Review the invitation','Check the topic, payment and expected duration. Most interviews take about 25 to 40 minutes.'],['03 · Participate','Speak on your schedule','Discuss your experience within the limits of what you can disclose. Check the invitation for payment options.']])+
 `<section class="chapter"><h2>Before you <em>take part.</em></h2>${disclosure(faq)}${actions(link('/compliance','How interviews are reviewed →','textlink'),outside('mailto:support@qualitate.io','Expert support'))}</section>`)


 if(path==='/contact')return paper(heading('Contact','Who can <em>help?</em>','Start with what you need. The planner uses fictional information. The other routes take you to a relevant page or to Qualitate’s official service.')+
 `<div class="contactChoices">${[
 ['Sales','Plan a study','Tell the team what decision you face, whose experience matters and when you need an answer.',link('/plan','Plan your own study →','textlink'),web('/book-a-demo','Book with Qualitate')],
 ['Expert support','Join a study or ask about payment','Read the invitation guidance or reach the expert support team. Leave confidential details out of your message.',link('/experts','Expert guide →','textlink'),outside(panelLogin,'Expert login'),outside('mailto:support@qualitate.io','Email support')],
 ['Partnerships and press','Talk to the company','For a partnership or media inquiry, include your organization, topic and deadline.',web('/contact','Official contact form'),outside(company,'LinkedIn')],
 ['Careers','Find an opening','Compare roles by team and location. Individual listings include the requirements and application.',link('/careers','Explore roles →','textlink'),link('/about','Meet the team →','textlink')],
 ['Compliance','Review the process','See what reviewers can check before a study begins, and how they manage access afterward.',link('/compliance','Compliance overview →','textlink'),web('/contact','Ask a question')],
 ['Account','Access the platform','Sign in only at Qualitate. This independent preview has no password field and does not handle account information.',outside(login,'Log in at Qualitate')]
 ].map(([k,t,p,...links])=>`<div class="contactChoice">${kicker(k)}<h3>${safe(t)}</h3><p>${safe(p)}</p>${actions(...links)}</div>`).join('')}</div>`)
 if(path==='/resources/newsletter')return paper(`<div class="double">${heading('Newsletter','A weekly look at <em>buyer decisions.</em>','Qualitate shares two charts a week drawn from its interview library. Read recent work on spending, adoption and competition before deciding whether to subscribe.')}<div class="preview">${pic(159,'Newsletter preview')}</div></div>`+actions(web(path,'Subscribe at Qualitate','btn'),link('/resources/intelligence','Explore reports →','textlink'))+recent(false))
 const a=platform.findIndex(c=>path==='/platform/'+c[0])
 if(a>=0){
 const [,name,body,id,q]=platform[a],[t,method,next,j]=how[a]
 const tab=new Map([['research-agent','research'],['ai-moderated-interviews','interviews'],['continuous-monitoring','monitor']]).get(platform[a][0])
 const sampleIntro={
  research:'Explore a working sample with invented interviews. Choose a finding to see who supports it.',
  interviews:'Compare audiences in this working sample. All the interviews are invented.',
  monitor:'Advance a week in this working sample to see how invented interviews change the results.'
 }
 const intro=heading('Platform',safe(name),tab?sampleIntro[tab]:body)
 const sample=tab?`${intro}<div data-working-sample="${tab}"></div><div data-demos="${tab}"></div>`:
  `<div class="double">${intro}<div class="preview">${pic(id,name+' product example','',true)}</div></div>`
 return paper(sample+
 `<section class="chapter"><div class="double"><div>${kicker('How to use it')}<h2>${safe(t)}</h2><p>${safe(method)}</p>${web(path,'Official product details')}</div><div class="inset">${kicker('A question to try')}<h3>${safe(q)}</h3>${actions(nextPlan(j,q,'Plan your own study'),link('/platform/'+next,'Explore '+safe(platform.find(x=>x[0]===next)[1])+' →','textlink'))}</div></div></section>`+
 `<h3>Explore the platform</h3><div class="directory">${groupLinks('Platform')}</div>`)
 }
 const s=solutions.findIndex(c=>path==='/solutions/'+c[0])
 if(s>=0){
 const [k,t,body]=methods[s]
 return `<section class="decisionDetail"><div>${kicker(k)}<h3>${safe(t)}</h3><p>${safe(body)}</p></div>${nextPlan(pathsByTopic[s],solutions[s][2],'Use this example')}</section>`
 }
 return null
 }
 const posted=p=>new Date(journal[p][0]+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
 const records=news=>pages.filter(x=>Object.hasOwn(journal,x.path)&&x.path.startsWith(news?'/news/':'/resources/intelligence/')).sort((a,b)=>journal[b.path][0].localeCompare(journal[a.path][0]))
 const cover=item=>journal[item.path][2]?`<img loading="lazy" width="760" height="399" src="./assets/${safe(journal[item.path][2])}" alt="">`:''
 const tilesFor=docs=>`<div class="postGrid">${docs.map(x=>link(x.path,`${cover(x)}<small>${safe(journal[x.path][1])} · ${posted(x.path)}</small><h3>${safe(x.title)}</h3>`,'postCard')).join('')}</div>`
 const recent=news=>`<section class="chapter"><h2>Recent <em>reading.</em></h2>${tilesFor(records(news).slice(0,3))}</section>`
 function journalPage(p){
 const isNews=p==='/news',docs=records(isNews)
 const typeOpts=options(docs.map(x=>journal[x.path][1]))
 return paper(heading('Resources',isNews?'The Qualitate <em>blog.</em>':'Research <em>reports.</em>',isNews?'Product updates, company news and practical guides to understanding buyers.':'Explore what researchers learned from buyers in technology, healthcare and payments. Each preview links to the original publication.')+
 `<div class="duo storyLinks">${link(isNews?'/resources/intelligence':'/news',isNews?'Research reports →':'Visit the blog →','textlink')}${link('/resources/newsletter','Newsletter →','textlink')}${isNews?link(funding,'Series A and launch video →','textlink'):link(press.report,'AI and software budgets →','textlink')}</div><div class="directoryTools"><label>Search the library<input type="search" id="filter" placeholder="Try interviews or pricing"></label><label>Topic<select id="libraryType"><option value="">All topics</option>${typeOpts}</select></label></div><p role="status" id="postCount"></p><div id="filtered"></div>`)
 }
 function refine(){
 const by=id=>document.getElementById(id)
 if(by('teamFilter')){
 const rows=people.filter(([n,j,d])=>(!by('teamFilter').value||d===by('teamFilter').value)&&match(by('teamFind').value,n,j,d))
 by('teamCount').textContent=rows.length?(rows.length===1?'1 person':rows.length+' people'):'No matches. Try a different name or team.'
 by('roster').innerHTML=teamList(rows)
 }
 if(by('department')){
 by('jobs').innerHTML=roleList(by('department').value,by('roleSearch').value)
 const n=by('jobs').querySelectorAll('a').length
 by('roleCount').textContent=n+(n===1?' opening':' openings')
 }
 if(by('libraryType')){
 const docs=records(location.hash==='#/news').filter(x=>(!by('libraryType').value||by('libraryType').value===journal[x.path][1])&&match(by('filter').value,x.title,x.summary,journal[x.path][3],journal[x.path][1],launchIndex(x.path),x.topics?.join(' ')))
 by('postCount').textContent=docs.length+(docs.length===1?' result':' results')
 by('filtered').innerHTML=docs.length?tilesFor(docs):'<p class="empty">No matches. Try another topic or clear your search.</p>'
 }
 }


 function article(doc){
 const news=doc.path.startsWith('/news/'), [,type]=journal[doc.path]
 const related=records(news).filter(x=>x.path!==doc.path).sort((x,y)=>Number(journal[y.path][1]===type)-Number(journal[x.path][1]===type)).slice(0,3)
 const topicList=doc.topics.filter(t=>!/firsthand intelligence|related|featured research|^platform$|^solutions$|^company$|^resources$|see qualitate|research today|subscribe|read more|recent news|^get the |^what you get|^key takeaways|^faq|^use cases$|^frequently asked|^key report highlights|inside the full report/i.test(t)).slice(0,5)
 const prompt=journal[doc.path][4]
 return paper(`<div class="articleLead"><div>${kicker(type+' · '+posted(doc.path))}<h1>${safe(doc.title)}</h1><p class="deck">${safe(journal[doc.path][3])}</p>${actions(web(doc.path,'Read the original','btn'),link(news?'/news':'/resources/intelligence',news?'All blog posts →':'All reports →','textlink'))}</div>${cover(doc)}</div>`+
 press.section(doc.path)+
 (doc.path===press.report?'':`<div class="double chapter">${topicList.length?`<div>${kicker('In the publication')}<ul class="topics">${topicList.map(t=>`<li>${safe(t)}</li>`).join('')}</ul></div>`:'<p>Open the original publication for the full context and the author’s analysis.</p>'}<div class="inset">${kicker('A question for your team')}<h3>${safe(prompt)}</h3>${actions(nextPlan(/pricing|payment|product/.test(doc.path)?1:3,prompt,'Plan a follow up'))}</div></div>`)+
 `<section class="chapter"><h2>Related <em>reading.</em></h2>${tilesFor(related)}</section>`)
 }
 document.addEventListener('click',e=>{
 const x=e.target.closest('[data-case],[data-jump]')
 if(x?.dataset.case){
 document.querySelectorAll('[data-case]').forEach(b=>b.setAttribute('aria-pressed',String(b===x)))
 document.getElementById('caseList').innerHTML=caseList(x.dataset.case)
 }
 if(x?.dataset.jump){
 const node=document.getElementById(x.dataset.jump)
 node.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
 node.querySelector('input')?.focus({preventScroll:true})
 }
 })
 document.addEventListener('input',e=>{if(e.target.matches('#teamFind,#roleSearch,#filter'))refine()})
 document.addEventListener('change',e=>{if(e.target.matches('#teamFilter,#department,#libraryType'))refine()})
 return {render,article,signal:press.signal,browse(p){document.querySelector('main').innerHTML=journalPage(p);refine()}}
}

