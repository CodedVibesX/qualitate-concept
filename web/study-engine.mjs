import { studies, meta } from './study-data.mjs'

export const SMALL = 5, ALERT_MIN_N = 12, ALERT_POINTS = 15, LAST_WEEK = 8
export const pct = (k,n) => n < SMALL ? null : Math.round(100*k/n)
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const shortDate = iso => months[Number(iso.slice(5,7))-1]+' '+Number(iso.slice(8))
export function formatRange(start,end) {
  const year = start.slice(0,4) === end.slice(0,4) ? '' : ', '+start.slice(0,4)
  return shortDate(start)+year+' to '+shortDate(end)+', '+end.slice(0,4)
}

const dims = ['role','industry','size']
const lower = s => s.charAt(0).toLowerCase()+s.slice(1)
const upper = s => s.charAt(0).toUpperCase()+s.slice(1)
const ids = rows => rows.map(r=>r.id)
const order = (a,b) => b.week-a.week || (a.id<b.id ? -1 : a.id>b.id ? 1 : 0)
const rank = (a,b) => b.k-a.k // Stable sort preserves declaration order.
const smallGroup = n => n>0 && n<SMALL
const baseText = n => n+(n===1?' interview':' interviews')
export const countText = ({k,n,pct}) => !n?'No interviews match.':
  k+' of '+baseText(n)+(pct==null?'':' ('+pct+'%)')
export function againstCount(row) {
  const n=row.cur?.n??row.n
  const k=(row.newAgainstIds??row.againstIds).length
  return count({k,n,pct:pct(k,n)})
}
export const count = ({k,n,pct}) => ({k,n,pct,text:countText({k,n,pct})})
const roundingNote='We calculate changes before rounding, so a change can differ by one point from the difference between the displayed percentages.'
export const ALERT_RULE='Both weeks need at least '+ALERT_MIN_N+' interviews and the share must move by at least '+ALERT_POINTS+' points. '+roundingNote
export const alertRule=()=>ALERT_RULE

// Use integer cross products for the threshold and for exact halves in both directions.
function movement(prev,cur) {
  const delta=100*(cur.k*prev.n-prev.k*cur.n)
  const base=prev.n*cur.n
  const magnitude=Math.floor((2*Math.abs(delta)+base)/(2*base))
  return {points:delta<0 && magnitude?-magnitude:magnitude,
    qualifies:Math.min(prev.n,cur.n)>=ALERT_MIN_N && Math.abs(delta)>=ALERT_POINTS*base}
}
const sideWords={
  renewal:['A reason to renew','Not a reason to renew'],
  pricing:['Worth paying extra for','Not worth paying extra for'],
  switching:['A reason to switch','Not a reason to switch'],
  budget:['Spending will rise','Spending will stay flat or fall']
}
const names = (r,id,stance='for') => r.passages.some(p=>p.theme===id && p.stance===stance)
const span = ({start},{end}) => ({start,end,label:formatRange(start,end)})

function audience(study,filters) {
  const parts=[]
  for (const dim of dims) {
    const chosen=study.dims[dim].filter(o=>filters[dim].includes(o.id))
    if (!chosen.length) continue
    const text=chosen.map(o=>lower(o.label)).join(' or ')
    parts.push(dim==='industry' && parts.length?'in '+text:text)
  }
  const label=parts.reduce((text,p)=>text+(!text?'':p.startsWith('in ')?' ':', ')+p,'')
  return {parts,label:parts.length?upper(label):study.subject}
}

function measure(records,id) {
  const forIds=ids(records.filter(r=>names(r,id)))
  const againstIds=ids(records.filter(r=>names(r,id,'against')))
  const k=forIds.length, n=records.length
  return {k,n,pct:pct(k,n),forIds,againstIds}
}

const groupNote = n => smallGroup(n)?' Small group.':''
const noMatches = 'No interviews match. Clear filters to see the full audience.'
const moveText = points => (points>0?'up ':'down ')+Math.abs(points)+(Math.abs(points)===1?' point':' points')
const comparison = (prev,cur) => 'from '+countText(prev)+' to '+countText(cur)+'.'

function changeWords(prev,cur,reason,points) {
  if (reason) {
    const sentence=!cur.n
      ? 'This audience had no interviews this week ('+cur.label+')'+
        (prev && !prev.n?' or last week ('+prev.label+')':'')+', so we cannot compare the two weeks.'
      : prev?'This audience had no interviews last week ('+prev.label+'), so there is no comparison.':
        'The study began the week of '+cur.label+', so there is no earlier week to compare.'
    return {headline:'Nothing to compare this week',sentence}
  }
  const headline=points===null?'Too few interviews to call a change':
    points===0?'No change in a week':upper(moveText(points))+' in a week'
  const note=points!==null && points!==cur.pct-prev.pct?' The change is calculated before rounding.':''
  return {headline,sentence:upper(comparison(prev,cur))+note}
}

function themeSentence(study,row,against=false) {
  if (!row || (against && !row.againstIds.length)) return null
  const {id:theme,n,phrase,forIds,againstIds}=row
  const ids=against?againstIds:forIds
  const k=ids.length
  const counts={k,n,pct:pct(k,n)}
  const verb=against?'say':study.id==='renewal'?'cite':'name'
  const reason=against?study.reasonAgainst:study.reasonFor
  const text=n?countText(counts)+' '+verb+(k===1?'s ':' ')+phrase+' '+reason+'.'+groupNote(n):noMatches
  return {text,theme,...counts,ids,...(against?{}:{againstIds})}
}

const speakers={
  renewal:['a customer','customers'],pricing:['a contractor','contractors'],
  switching:['a retailer','retailers'],budget:['a warehouse leader','warehouse leaders']
}
function outcomeText(study,yes) {
  const action=study.outcome.action??lower(study.outcome.label).replace(/^plans /,'plan ')
  if (!yes.k) return 'Nobody said they '+action+' ('+countText(yes)+').'
  const [one,many]=speakers[study.id]??['a participant','participants']
  return 'In '+countText(yes)+', '+(yes.k===1?one:many)+' said they '+action+'.'
}

export function createEngine(input) {
  const byId=new Map(input.map(s=>[s.id,s]))
  const get=id=>byId.get(id)??byId.get('renewal')??input[0]
  const byInterview=new Map()
  for (const study of input) for (const r of study.interviews) byInterview.set(r.id,{study,r})

  function normalize(state={}) {
    state=state??{}
    const study=get(state.study)
    const value=typeof state.week==='string' && /^\d+$/.test(state.week)?Number(state.week):state.week
    const week=Number.isFinite(value)?Math.trunc(value):study.startWeek
    const filters={}
    for (const dim of dims) {
      const list=state.filters?.[dim]
      filters[dim]=Array.isArray(list)?[...new Set(list.filter(id=>study.dims[dim].some(o=>o.id===id)))]:[]
    }
    return {
      study:study.id,
      tab:['research','interviews','monitor','report'].includes(state.tab)?state.tab:'research',
      week:Math.min(LAST_WEEK,Math.max(study.startWeek,week)),
      range:['last4','latest'].includes(state.range)?state.range:'all',
      filters,theme:study.themes.some(t=>t.id===state.theme)?state.theme:null
    }
  }
  const defaultState=(study='renewal')=>normalize({study})
  const setStudy=({tab,range},study)=>normalize({study,tab,range})
  const reset=({study,tab})=>normalize({study,tab})
  const advance=s=>normalize({...s,week:normalize(s).week+1})
  const clearFilters=s=>normalize({...s,filters:{}})
  const setTab=(s,tab)=>normalize({...s,tab})
  const setTheme=(s,theme)=>normalize({...s,theme})
  const setRange=(s,range)=>normalize({...s,range})
  const setFilter=(state,dim,values)=>normalize({...state,filters:{...state.filters,[dim]:values}})
  function toggleFilter(state,dim,value) {
    const s=normalize(state)
    if (!dims.includes(dim)) return s
    const chosen=s.filters[dim]
    s.filters[dim]=chosen.includes(value)?chosen.filter(v=>v!==value):[...chosen,value]
    return normalize(s)
  }

  function scope(state) {
    const {study:id,week:to,range,filters}=normalize(state)
    const study=get(id)
    const from=range==='latest'?to:range==='last4'?Math.max(1,to-3):1
    const base=study.interviews.filter(r=>r.week>=from && r.week<=to)
    const records=base.filter(r=>dims.every(d=>!filters[d].length || filters[d].includes(r[d]))).sort(order)
    const matchLine=records.length?baseText(records.length)+(records.length===1?' matches. ':' match. ')+
      base.length+' in these weeks before filters.':noMatches
    return {study,from,to,matchLine,period:span(study.weeks[from-1],study.weeks[to-1]),
      records,n:records.length,baseN:base.length,audience:audience(study,filters)}
  }
  function themes(state) {
    const {study,records}=scope(state)
    return study.themes.map(({id,label,phrase})=>({id,label,phrase,...measure(records,id)}))
  }
  function ranked(state) {
    const rows=themes(state).sort(rank)
    return rows.map((row,i)=>({...row,tied:row.k>0 && (row.k===rows[i-1]?.k || row.k===rows[i+1]?.k)}))
  }
  function tally(state,key) {
    const {study,records,n}=scope(state)
    const options=key==='primary'?study.themes:study.outcome.values
    return options.map(({id,label})=>{
      const matches=ids(records.filter(r=>r[key]===id))
      return {id,label,k:matches.length,n,pct:pct(matches.length,n),ids:matches}
    })
  }
  const primary=state=>tally(state,'primary')
  const outcome=state=>tally(state,'outcome')

  function breakdown(state,dim) {
    const s=normalize(state)
    const {study,records}=scope({...s,filters:{...s.filters,[dim]:[]}})
    return study.dims[dim].map(({id:value,label})=>{
      const group=records.filter(r=>r[dim]===value)
      const selected=!s.filters[dim].length||s.filters[dim].includes(value)
      const rows=study.themes.map(({id})=>{
        const {k,n,pct}=measure(group,id)
        return {id,k,n,pct}
      })
      const top=group.length?rows.slice().sort(rank)[0]:null
      return {value,label,n:group.length,selected,top,themes:rows}
    })
  }

  // Build the weekly series from the entire filtered history. The selected
  // range applies to scope, never to either side of a weekly comparison.
  function history(state) {
    const s=normalize(state)
    const {study,records}=scope({...s,range:'all'})
    const weeks=study.weeks.slice(0,s.week).map(w=>({
      week:w.n,period:span(w,w),rows:records.filter(r=>r.week===w.n)
    }))
    return {study,weeks,focus:s.theme??study.defaultTheme}
  }
  function series(weeks,theme) {
    return weeks.map(({week,period,rows})=>{
      const {k,n,pct,forIds,againstIds}=measure(rows,theme)
      return {point:{week,...period,n,k,pct},newIds:ids(rows),newForIds:forIds,newAgainstIds:againstIds}
    })
  }
  function resolveTheme(study,themeId,focus) {
    return study.themes.some(t=>t.id===themeId)?themeId:focus
  }
  function trend(state,themeId) {
    const {study,weeks,focus}=history(state)
    return series(weeks,resolveTheme(study,themeId,focus)).map(w=>w.point)
  }
  function change(state,themeId) {
    const {study,weeks,focus}=history(state)
    const theme=resolveTheme(study,themeId,focus)
    const pointsByWeek=series(weeks,theme)
    const {point:cur,...lists}=pointsByWeek.at(-1)
    const prev=pointsByWeek.at(-2)?.point??null
    let reason=null
    if (!prev) reason='no-previous'
    else if (!cur.n) reason=prev.n?'no-current':'both-empty'
    else if (!prev.n) reason='no-previous'
    const available=reason===null
    const small=available && (smallGroup(cur.n)||smallGroup(prev.n))
    const points=available && Math.min(prev.n,cur.n)>=ALERT_MIN_N?movement(prev,cur).points:null
    // R26 allows each percentage independently in the sentence. The paired
    // chart points keep the existing suppression rule for a small comparison.
    const words=changeWords(prev,cur,reason,points)
    if (small) cur.pct=prev.pct=null
    return {theme,prev,cur,available,reason,small,points,...lists,...words}
  }
  function alerts(state) {
    const {study,weeks}=history(state)
    const result=[]
    for (const {id:theme,label,phrase} of study.themes) {
      const list=series(weeks,theme)
      for (let j=1;j<list.length;j++) {
        const prev=list[j-1].point
        const {point:cur,newForIds,newAgainstIds}=list[j]
        if (Math.min(prev.n,cur.n)<ALERT_MIN_N) continue
        const {points,qualifies}=movement(prev,cur)
        if (qualifies) result.push({theme,label,week:cur.week,
          direction:points>0?'up':'down',points,prev,cur,newForIds,newAgainstIds,
          text:'The share of interviews naming '+phrase+' went '+moveText(points)+', '+comparison(prev,cur)})
      }
    }
    return result.sort((a,b)=>b.week-a.week || Math.abs(b.points)-Math.abs(a.points))
  }

  // The calm line describes the current pair. An alert takes its place.
  function alertStatus(state) {
    const {prev,cur}=change(state)
    if (!cur.n) {
      if (!scope({...state,range:'all'}).n) return noMatches
      return 'This audience had no interviews this week, so there is no change to flag.'
    }
    if (!prev || Math.min(prev.n,cur.n)<ALERT_MIN_N)
      return 'Too few interviews to flag a change. Each week needs at least '+ALERT_MIN_N+' interviews.'
    if (alerts(state).some(a=>a.week===cur.week)) return null
    return 'No theme moved by '+ALERT_POINTS+' points or more this week.'
  }

  function sentence(state,themeId) {
    return themeSentence(get(state.study),themes(state).find(row=>row.id===themeId))
  }
  function againstSentence(state,themeId) {
    return themeSentence(get(state.study),themes(state).find(row=>row.id===themeId),true)
  }

  function findings(state) {
    const {study,records,n}=scope(state)
    if (!n) return []
    const [first,second]=ranked(state)
    const result=[]
    function add(kind,finding) {
      result.push({id:kind,kind,...finding})
    }
    for (const row of [first,second]) {
      if (!row?.k) continue
      const kind=row===first?'top':'second'
      add(kind,themeSentence(study,row))
    }
    if (first?.k && !normalize(state).filters.role.length) {
      const roles=study.dims.role.map(({id,label})=>({
        label,...measure(records.filter(r=>r.role===id),first.id)
      })).filter(r=>r.n).sort((a,b)=>b.k/b.n-a.k/a.n)
      const high=roles[0], low=roles.at(-1)
      if (high && Math.min(high.n,low.n)>=SMALL && high.k*low.n>low.k*high.n) {
        const text=high.label+' cited '+first.phrase+' in '+countText(high)+
          ', compared with '+countText(low)+' for '+lower(low.label)+'.'+groupNote(Math.min(high.n,low.n))
        add('contrast',{text,theme:first.id,k:high.k,n:high.n,pct:high.pct,
          ids:high.forIds,againstIds:high.againstIds})
      }
    }
    const against=themeSentence(study,first,true)
    if (against) add('against',{...against,againstIds:against.ids})
    const outcomes=outcome(state)
    const yes=outcomes.find(o=>o.id==='yes')??outcomes[0]
    if (yes) add('outcome',{text:outcomeText(study,yes)+groupNote(n),theme:null,
      k:yes.k,n,pct:yes.pct,ids:yes.ids,againstIds:[]})
    return result
  }

  function interview(id) {
    const entry=byInterview.get(id)
    if (!entry) return null
    const {study,r}=entry
    const w=study.weeks[r.week-1]
    const labels=Object.fromEntries(dims.map(d=>[d,study.dims[d].find(v=>v.id===r[d]).label]))
    const themeLabel=id=>study.themes.find(t=>t.id===id).label
    const sides=sideWords[study.id]??[study.reasonFor,study.reasonAgainst]
    return {...r,...labels,weekLabel:formatRange(w.start,w.end),
      outcomeLabel:study.outcome.values.find(o=>o.id===r.outcome)?.label,
      primaryLabel:themeLabel(r.primary),
      passages:r.passages.map(p=>({...p,label:themeLabel(p.theme),
        sideLabel:themeLabel(p.theme)+' · '+sides[p.stance==='for'?0:1]}))}
  }

  // An alert can open evidence from an earlier week even with Latest selected.
  // The caller supplies the exact ids, so never apply the range a second time.
  function evidence(state,requested,themeId) {
    const selected=new Set(requested)
    return get(state.study).interviews.filter(r=>selected.has(r.id)).sort(order).map(r=>{
      const {id,week,weekLabel,role,industry,size,company,title,passages,plan,outcome,outcomeLabel}=interview(r.id)
      const passage=passages.find(p=>p.theme===(themeId??r.primary))??null
      return {id,week,weekLabel,role,industry,size,company,title,plan,outcome,outcomeLabel,stance:passage?.stance??null,
        passage,others:passages.filter(p=>p!==passage)}
    })
  }

  const instead=(state,ids)=>evidence(state,ids,null)

  function report(state) {
    const {study,audience,period,n,baseN,matchLine}=scope(state)
    const table=ranked(state)
    const first=table[0]
    const contrastingTotal=first?.againstIds.length??0
    const contrasting=n&&first?evidence(state,first.againstIds.slice(0,3),first.id):[]
    const result={
      sampleLabel:meta.label,note:meta.note,title:study.title,question:study.pickerQuestion,
      audience:audience.label,period:period.label,n,baseN,findings:findings(state),
      matchLine,contrasting,contrastingTotal,contrastingLine:contrasting.length+' of '+contrastingTotal+' shown',
      themesLabel:study.themesLabel??'Themes',outcomeLabel:study.outcome.label,table,outcome:outcome(state),
      method:[
        'Each interview represents one person and counts once per theme.',
        'A share counts interviews supporting a theme out of all interviews in this audience and period.',
        'One interview can name several themes, so shares can add up to more than 100 percent.',
        'We round shares to the nearest whole percent. Groups under five show counts only.',
        roundingNote
      ],
      limits:[
        'All interviews and companies are invented. These findings cannot describe a real market.',
        'A stated plan does not tell us what someone will do.'
      ]
    }
    const lines=[result.sampleLabel,result.note,'',result.question,result.title,result.audience,result.period]
    const list=rows=>rows.map(row=>row.label+'  '+countText(row)+(row.tied?' · tied':''))
    if (!n) lines.push('No interviews match. Return to the working sample to change the audience or dates.')
    else {
      lines.push(matchLine+groupNote(n),'','Findings',
        ...result.findings.map(f=>f.text))
      if (contrasting.length) lines.push('',first.label+' · Interviews that point the other way',result.contrastingLine,
        ...contrasting.map(r=>r.title+' at '+r.company+' · '+r.weekLabel+'\n“'+r.passage.text+'”'))
      lines.push('',result.themesLabel,...list(result.table),'',study.outcome.label,...list(result.outcome))
    }
    lines.push('','Method',...result.method,'','Limits',...result.limits)
    return {...result,text:lines.join('\n')}
  }

  function summary(state) {
    const {study,from,to,period,n,baseN,audience}=scope(state)
    return {study:study.id,from,to,period,n,baseN,audience,findings:findings(state),
      ranked:ranked(state),outcome:outcome(state),change:change(state),alerts:alerts(state)}
  }
  return {SMALL,ALERT_MIN_N,ALERT_POINTS,LAST_WEEK,pct,formatRange,countText,count,againstCount,alertRule,ALERT_RULE,defaultState,normalize,setStudy,
    toggleFilter,setFilter,clearFilters,setRange,setTheme,setTab,advance,reset,scope,themes,ranked,primary,
    outcome,breakdown,trend,change,alerts,alertStatus,instead,sentence,againstSentence,findings,evidence,interview,report,summary}
}

export const {defaultState,normalize,setStudy,toggleFilter,setFilter,clearFilters,setRange,setTheme,setTab,
  advance,reset,scope,themes,ranked,primary,outcome,breakdown,trend,change,alerts,alertStatus,instead,findings,
  sentence,againstSentence,evidence,interview,report,summary}=createEngine(studies)
