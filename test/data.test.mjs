import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { studies, meta } from '../web/study-data.mjs'

const file = new URL('../web/study-data.mjs',import.meta.url)
test('D0 fixed metadata, picker order, size and global ids',()=>{
  assert.equal(meta.seed,20261214)
  assert.equal(meta.label,'Sample data')
  assert.equal(meta.note,'Every company, interview and number here is invented for this demonstration.')
  assert.deepEqual(studies.map(s=>[s.id,s.pickerQuestion]),[
    ['renewal','Will customers renew?'],['pricing','What would buyers pay for?'],
    ['switching','Why do buyers switch?'],['budget','Where is spending going?']
  ])
  const all=studies.flatMap(s=>s.interviews.flatMap(r=>[r.id,...r.passages.map(p=>p.id)]))
  assert.equal(new Set(all).size,all.length)
  assert.ok(readFileSync(file).length<650000)
  assert.doesNotMatch(JSON.stringify(studies),/qualitate|[–—]|[a-z]-[a-z]/i)
})
test('the generator writes exactly the same bytes',()=>{
  const before=readFileSync(file)
  execFileSync(process.execPath,[fileURLToPath(new URL('../tools/make-data.mjs',import.meta.url))])
  assert.ok(readFileSync(file).equals(before))
})

const holds=(r,t,stance='for')=>r.passages.some(p=>p.theme===t && p.stance===stance)
const count=(rows,t,stance)=>rows.filter(r=>holds(r,t,stance)).length
const share=(rows,t)=>100*count(rows,t)/rows.length
const gap=(a,b,t)=>Math.round(share(a,t))-Math.round(share(b,t))
for (const s of studies) {
  const check=(name,fn)=>test(s.id+' '+name,fn)
  const themes=s.themes.map(t=>t.id)
  const top=rows=>themes.slice().sort((a,b)=>count(rows,b)-count(rows,a))
  const all=s.interviews, opening=all.filter(r=>r.week<=5)
  const week=n=>all.filter(r=>r.week===n)
  const opts=Object.entries(s.dims).flatMap(([dim,list])=>list.map(o=>({[dim]:[o.id]})))
  const pairs=opts.flatMap((a,i)=>opts.slice(i+1).filter(b=>Object.keys(a)[0]!==Object.keys(b)[0]).map(b=>({...a,...b})))
  const subset=(rows,f)=>rows.filter(r=>Object.entries(f).every(([d,v])=>v.includes(r[d])))
  const small=f=>[1,2,3,4].includes(subset(opening,f).length)
  const absent=f=>!subset(all,f).length
  const missing=(f,w)=>subset(week(w-1),f).length>0 && !subset(week(w),f).length
  const roles=s.dims.role.map(r=>r.id)
  const role=id=>opening.filter(r=>r.role===id)
  function differs(a,b) {
    const x=role(a),y=role(b),t=top(x)[0],u=top(y)[0]
    return x.length>=15 && y.length>=15 && t!==u &&
      gap(x,y,t)>=20 && gap(y,x,u)>=20 && share(x,t)-share(y,t)>=20 && share(y,u)-share(x,u)>=20
  }

  check('D0 shape, spoken text rules and variety',()=>{
    assert.ok(all.length>=168 && all.length<=192)
    assert.equal(s.startWeek,5)
    assert.equal(s.weeks.length,8)
    for (let i=0;i<8;i++) {
      const day=offset=>new Date(Date.UTC(2026,8,7+7*i+offset)).toISOString().slice(0,10)
      assert.deepEqual(s.weeks[i],{n:i+1,start:day(0),end:day(6)})
      assert.ok(week(i+1).length>=12)
    }
    assert.deepEqual(Object.keys(s.dims).sort(),['industry','role','size'])
    assert.equal(roles.length,3)
    assert.equal(s.dims.size.length,3)
    assert.ok([3,4].includes(s.dims.industry.length))
    assert.ok([5,6].includes(themes.length) && themes.includes(s.defaultTheme))
    assert.deepEqual(s.outcome.values.map(o=>o.id),['yes','no','unsure'])
    for (const options of [...Object.values(s.dims),s.themes,s.outcome.values]) {
      assert.equal(new Set(options.map(o=>o.id)).size,options.length)
      assert.ok(options.every(o=>o.label && o.id))
    }
    const texts=new Map()
    for (const r of all) {
      assert.match(r.id,/^[A-Z]{2}\d{3}$/)
      assert.ok(r.company && r.title && s.weeks.some(w=>w.n===r.week))
      assert.ok(s.outcome.values.some(v=>v.id===r.outcome))
      for (const [dim,list] of Object.entries(s.dims)) assert.ok(list.some(v=>v.id===r[dim]))
      assert.ok(holds(r,r.primary))
      assert.ok(r.passages.length>=2 && r.passages.length<=4)
      assert.equal(new Set(r.passages.map(p=>p.theme)).size,r.passages.length)
      for (const p of r.passages) {
        assert.ok(themes.includes(p.theme) && ['for','against'].includes(p.stance))
        assert.ok(p.id.startsWith(r.id))
        const words=p.text.trim().split(/\s+/).length
        assert.ok(words>=12 && words<=45,p.text)
        assert.match(p.text,/\b(I|me|my|we|our|us|mine|ours)\b/i)
        assert.match(p.text,/^[A-Z].*[.!?]$/)
        assert.ok(p.text.split(/[.?!](?:\s|$)/).length<=4,p.text)
        texts.set(p.text,1+(texts.get(p.text)||0))
      }
    }
    assert.ok(Math.max(...texts.values())<=3)
    assert.equal(texts.size,all.flatMap(r=>r.passages).length,'no duplicate excerpts in the final edit')
    for (const t of themes) for (const stance of ['for','against']) {
      const pool=all.flatMap(r=>r.passages.filter(p=>p.theme===t && p.stance===stance).map(p=>p.text))
      assert.ok(new Set(pool).size>=(stance==='for'?10:5),t+' '+stance)
    }
  })
  check('D1 two audiences disagree',()=>{
    assert.ok(roles.some(a=>roles.some(b=>differs(a,b))))
    if (s.id==='switching') {
      assert.ok(differs('finance','engineering'))
      assert.deepEqual([top(role('finance'))[0],top(role('engineering'))[0]],['fees','reliability'])
    }
  })
  check('D2 quiet opening then a focus move in either direction after week five',()=>{
    for (let j=2;j<=5;j++) for (const t of themes) {
      assert.ok(Math.abs(gap(week(j),week(j-1),t))<15)
      assert.ok(Math.abs(share(week(j),t)-share(week(j-1),t))<15)
    }
    const moves=[6,7,8].filter(j=>Math.abs(share(week(j),s.defaultTheme)-share(week(j-1),s.defaultTheme))>=20)
    assert.deepEqual(moves,[meta.examples[s.id].alert.week])
  })
  check('D3 contrary evidence',()=>{
    for (const t of top(all).slice(0,3)) assert.ok(count(all,t,'against')>=4)
    assert.ok(count(week(7),s.defaultTheme,'against')>=2)
  })
  check('D4 small group',()=>assert.ok([...opts,...pairs].some(small)))
  check('D5 empty scope and a weekly gap',()=>{
    assert.ok(pairs.some(absent))
    assert.ok(opts.some(f=>[6,7,8].some(w=>missing(f,w))))
  })
  check('D6 one role changes the finding',()=>assert.ok(new Set(roles.map(a=>top(role(a))[0])).size>1))
  check('D7 all six examples match actual records',()=>{
    const {contrast,small:sm,empty,emptyWeek,alert,contrary}=meta.examples[s.id]
    const {roleA:a,roleB:b,themeA,themeB}=contrast
    assert.ok(differs(a,b))
    assert.deepEqual([themeA,themeB],[top(role(a))[0],top(role(b))[0]])
    const valid=(list,f)=>list.some(item=>JSON.stringify(item)===JSON.stringify(f))
    assert.ok(valid([...opts,...pairs],sm.filters) && small(sm.filters))
    assert.ok(valid(pairs,empty.filters) && absent(empty.filters))
    assert.ok(valid(opts,emptyWeek.filters) && [6,7,8].includes(emptyWeek.week) && missing(emptyWeek.filters,emptyWeek.week))
    assert.equal(alert.theme,s.defaultTheme)
    assert.ok(Math.abs(gap(week(alert.week),week(alert.week-1),alert.theme))>=20)
    assert.ok(week(alert.week).some(r=>r.id===contrary.interview && holds(r,contrary.theme,'against')))
  })
}

test('R16 different opening shares, weekly bases and moves',()=>{
  const distinct=values=>assert.equal(new Set(values).size,4,JSON.stringify(values))
  const pairs=new Map()
  const series=studies.map(s=>{
    const share=rows=>rows.filter(r=>holds(r,s.defaultTheme)).length/rows.length
    const w=n=>s.interviews.filter(r=>r.week===n)
    const event=meta.examples[s.id].alert.week
    const line=j=>w(j).filter(r=>holds(r,s.defaultTheme)).length+'/'+w(j).length
    for (let j=2;j<=8;j++) {
      const pair=line(j-1)+' to '+line(j)
      assert.ok(!pairs.has(pair)||pairs.get(pair)===s.id,pair)
      pairs.set(pair,s.id)
    }
    const open=s.interviews.filter(r=>r.week<=5)
    return [Math.round(share(open)*100),Math.round(100*Math.max(...s.themes.map(t=>count(open,t.id)))/open.length),
      share(w(event-1)),share(w(event)),Math.round(100*(share(w(event))-share(w(event-1))))]
  })
  for(const i of [0,1,2,3,4]) distinct(series.map(r=>r[i]))
})
for (const study of studies) {
  test(study.id+' D8 plans and titles',async()=>{
    const {sentenceRoles}=await import('../tools/make-data.mjs')
    for (const role of study.dims.role) {
      const group=study.interviews.filter(r=>r.role===role.id)
      assert.ok(new Set(group.map(r=>r.title)).size>=3)
      if (role.id==='site') assert.ok(group.every(r=>/site supervisor/i.test(r.title)))
    }
    for(const r of study.interviews) {
      assert.match(r.plan?.text??'',/^[A-Z][^.!?]+\.$/)
      assert.match(r.plan.text,/\b(I|we|my|our)\b/i)
      const source=sentenceRoles.get(r.id)
      assert.equal(source.outcome,r.outcome)
      assert.equal(source.text,r.plan.text)
      assert.equal(source.role,r.role)
      assert.ok(r.plan.text.toLowerCase().includes(source.answer.toLowerCase()))
      if (r.outcome==='yes') assert.doesNotMatch(r.plan.text,/haven't decided|won't |unsure|undecided|not renewing/i)
      if (r.outcome==='unsure') assert.ok(source.reason && r.plan.text.toLowerCase().includes(source.reason.toLowerCase()))
      if (r.outcome==='no') assert.match(r.plan.text,/won't|not |aren't|isn't|no increase|without|same |flat|declined|against|staying|keep|cut /i)
    }
  })
  test(study.id+' D9 observation and decision agree with assigned side',async()=>{
    const {sentenceRoles}=await import('../tools/make-data.mjs')
    for(const r of study.interviews) for (const p of r.passages) {
      const source=sentenceRoles.get(p.id)
      assert.ok(source?.decision && source.observation,p.id)
      assert.equal(source.stance,p.stance)
      assert.equal(source.theme,p.theme)
      assert.equal(source.text,p.text)
      assert.ok(p.text.includes(source.decision))
      assert.notEqual(p.text,r.plan.text)
      assert.doesNotMatch(p.text,/\bwhy\b.*\bbecause\b|\bbecause\b.*\bbecause\b|\bso\b.*\bso\b/i)
      assert.ok(p.text.toLowerCase().includes(source.observation.toLowerCase()))
      const vocabulary={
        renewal:/renew|stay|keep|another year|subscription|keeping/i,
        pricing:/pay|fee|buy|extra|charge|premium|upgrade|paid|price|budget|bill|spend|money|dollars|cost/i,
        switching:/move|switch|provider|leave|elsewhere|change processor/i,
        budget:/budget|allowance|more|extra|increas|fund|money|spend|plan|cut|flat|line|raising|doubled|trimmed|same|bigger/i
      }
      assert.match(source.decision,vocabulary[study.id],p.id+' '+source.decision)
      if (p.stance==='for') assert.doesNotMatch(source.decision,/won't|wouldn't|no reason|doesn't|aren't|isn't|can't justify|keep.*flat|declined/i)
      if (study.id==='renewal' && p.stance==='for') {
        assert.match(p.text,/renew|another year|keep|stay|subscription/i)
        assert.doesNotMatch(p.text,/cancell|leaving|lost the vote|waiting for the price|giving it up/i)
      }
    }
  })
  test(study.id+' D10 sentence reuse across weeks and opening lists',()=>{
    const counts=new Map(), seen=new Set()
    function sentences(r) {
      return [...r.passages,r.plan].filter(Boolean).flatMap(p=>p.text.split(/(?<=[.?!])\s+/))
        .map(t=>t.trim().toLowerCase().replace(/[.?!]+$/,''))
    }
    for (const r of study.interviews) for (const text of sentences(r)) {
      const key=r.week+' '+text
      assert.ok(!seen.has(key),key)
      seen.add(key)
      counts.set(text,(counts.get(text)??0)+1)
      assert.ok(counts.get(text)<=3,text)
    }
    for (const t of study.themes) for(const stance of ['for','against']) {
      const first=study.interviews.filter(r=>r.week<=5 && holds(r,t.id,stance))
        .sort((a,b)=>b.week-a.week||a.id.localeCompare(b.id)).slice(0,10)
      const lines=first.flatMap(sentences)
      assert.equal(new Set(lines).size,lines.length)
    }
  })
}
test('R27 different opening distributions, timing, direction and number of themes',()=>{
  assert.deepEqual(studies.map(s=>s.themes.length).sort(),[5,5,6,6])
  const weeks=new Set(),spreads=new Set(),signs=new Set()
  for (const s of studies) {
    const j=meta.examples[s.id].alert.week
    weeks.add(j)
    const open=s.interviews.filter(r=>r.week<=5)
    const shares=s.themes.map(t=>100*count(open,t.id)/open.length)
    spreads.add(Math.round(Math.max(...shares)-Math.min(...shares)))
    const rate=w=>{const rows=s.interviews.filter(r=>r.week===w);return count(rows,s.defaultTheme)/rows.length}
    signs.add(Math.sign(rate(j)-rate(j-1)))
  }
  assert.equal(weeks.size,3)
  assert.equal(signs.size,2)
  assert.equal(spreads.size,4)
})
for(const s of studies) test(s.id+' R27 incidents and plan compatibility',async()=>{
  const {sentenceRoles}=await import('../tools/make-data.mjs')
  const seen=new Map()
  for(const r of s.interviews)for(const p of r.passages) {
    const observation=sentenceRoles.get(p.id).observation.toLowerCase()
    seen.set(observation,1+(seen.get(observation)??0))
    assert.ok(seen.get(observation)<=2,observation)
    if (s.id==='renewal' && p.stance==='for' && r.outcome!=='yes')
      assert.doesNotMatch(p.text,/I'd (?:renew|keep paying|stay)|we'll renew|we're renewing/i)
  }
  for(const t of s.themes) for(const stance of ['for','against']) {
    const list=s.interviews.filter(r=>holds(r,t.id,stance)).sort((a,b)=>b.week-a.week||a.id.localeCompare(b.id))
    for (const end of [5,6,7,8]) {
      const first=list.filter(r=>r.week<=end).slice(0,20)
      const observations=first.map(r=>sentenceRoles.get(r.passages.find(p=>p.theme===t.id).id).observation)
      assert.equal(new Set(observations).size,first.length,t.id)
    }
  }
})
test('packed sample preserves every generated record',async()=>{
  const generated=await import('../tools/make-data.mjs')
  assert.deepEqual(studies,generated.studies)
  assert.ok(readFileSync(file).length<200000)
})
