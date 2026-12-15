import test from 'node:test'
import assert from 'node:assert/strict'
import { studies } from '../web/study-data.mjs'
import * as real from '../web/study-engine.mjs'

const options = (...keys) => keys.map(id => ({ id, label: id.toUpperCase() }))
const weeks = Array.from({ length: 8 }, (_, i) => ({
  n: i+1, start: '2026-09-0'+(i+1), end: '2026-09-0'+(i+2)
}))
const tiny = {
  id: 'tiny', title: 'Which?', pickerQuestion: 'What?', subject: 'All buyers',
  reasonFor: 'as a reason to stay', reasonAgainst: 'did not matter',
  weeks, startWeek: 1, defaultTheme: 'y',
  themes: options('z','y','x').map(t => ({ ...t, phrase: t.id })),
  dims: { role: options('a','b','c'), size: options('s','l'), industry: options('i','j') },
  outcome: { label: 'Plans to stay', values: options('yes','no','unsure') }
}
function record(id, week, role, industry, size, names, against = '', outcome = 'yes') {
  return { id, week, role, industry, size, primary: names[0], outcome, title:'Buyer', company:'Test',
    passages: [...names+against].map((theme,i) => ({
      id: id+i, theme, stance: i < names.length ? 'for' : 'against', text: 'Evidence '+id+i
    })) }
}
tiny.interviews = [
  record('B',1,'a','i','s','zy'),
  record('A',1,'a','j','l','z','y','no'),
  record('C',2,'b','i','l','x','z','unsure'),
  record('D',4,'a','i','s','yx'),
  record('F',5,'b','j','s','y','z','no'),
  record('E',5,'c','i','l','z','x')
]
const e = real.createEngine([tiny, { ...tiny, id:'two', startWeek:5, interviews:[] }])
const s = e.normalize({week:5})
const ids = rows => rows.map(r => r.id)
const values = rows => rows.map(({ id,k,n,pct }) => [id,k,n,pct])

test('defaults, normalization, immutable reducers, setStudy and reset', () => {
  assert.deepEqual(real.defaultState(), { study:'renewal', week:5, range:'all', tab:'research',
    theme:null, filters:{role:[], industry:[], size:[]} })
  const dirty = {study:'unknown', week:99, theme:'bad', range:'bad', tab:'bad',
    filters:{ role:['a','bad','a'], industry:['bad'], unknown:['x'] }}
  assert.deepEqual(e.normalize(dirty), { ...s, week:8, filters:{ ...s.filters, role:['a'] } })
  assert.equal(e.normalize({week:-1}).week,1)
  const before = structuredClone(s)
  const filtered = e.toggleFilter(s,'role','a')
  assert.deepEqual(e.toggleFilter(filtered,'role','a'),s)
  assert.deepEqual(e.clearFilters(filtered),s)
  const active = e.setTab(e.setRange(e.setTheme(e.advance(filtered),'z'),'latest'),'monitor')
  assert.deepEqual(active,{...filtered, tab:'monitor', week:6, theme:'z', range:'latest'})
  assert.deepEqual(e.setStudy(active,'two'),{...e.defaultState('two'),tab:'monitor',range:'latest'})
  assert.deepEqual(e.reset(active),{...e.defaultState('tiny'),tab:'monitor'})
  assert.equal(e.advance({week:8}).week,8)
  assert.deepEqual(s,before)
})

test('OR within, AND across, dates, base and all three windows', () => {
  const f = e.scope({...s,filters:{role:['a','b'],industry:['i']}})
  assert.deepEqual([f.from,f.to,f.n,f.baseN],[1,5,3,6])
  assert.deepEqual(ids(f.records),['D','C','B'])
  assert.deepEqual(ids(e.scope(s).records),['E','F','D','C','A','B'])
  assert.deepEqual(ids(e.scope({...s,range:'last4'}).records),['E','F','D','C'])
  assert.deepEqual(ids(e.scope({...s,range:'latest'}).records),['E','F'])
  assert.equal(e.scope({week:2,range:'last4'}).from,1)
  assert.equal(e.scope(s).audience.label,'All buyers')
  assert.equal(e.formatRange('2026-09-07','2026-10-11'),'Sep 7 to Oct 11, 2026')
  assert.deepEqual([e.SMALL,e.ALERT_MIN_N,e.ALERT_POINTS,e.LAST_WEEK],[5,12,15,8])
  assert.deepEqual([e.pct(0,0),e.pct(3,4),e.pct(3,5),e.pct(1,8)],[null,null,60,13])
})

test('overlap, silence, ranking ties in declaration order, primary, outcome and evidence', () => {
  assert.deepEqual(values(e.ranked(s)),[['z',3,6,50],['y',3,6,50],['x',2,6,33]])
  assert.deepEqual(e.themes(s)[0].forIds,['E','A','B'])
  assert.deepEqual(e.themes(s)[0].againstIds,['F','C'])
  assert.deepEqual(values(e.primary(s)),[['z',3,6,50],['y',2,6,33],['x',1,6,17]])
  assert.deepEqual(values(e.outcome(s)),[['yes',3,6,50],['no',2,6,33],['unsure',1,6,17]])
  assert.deepEqual(e.outcome(s)[0].ids,['E','D','B'])
  const ev = e.evidence(s,['C','F','F','B'],'z')
  assert.deepEqual(ids(ev),['F','C','B'])
  assert.deepEqual([ev[0].role,ev[0].stance,ev[0].passage.text,ev[0].others[0].label],['B','against','Evidence F1','Y'])
  assert.equal(e.evidence(s,['C'],null)[0].passage.theme,'x')
  assert.equal(e.interview('A').passages.length,2)
  assert.deepEqual(ids(e.evidence({...s,range:'latest'},['B'],'z')),['B'])
  assert.equal(e.interview('missing'),null)
})

test('breakdown clears only the grouped dimension', () => {
  const rows = e.breakdown({...s,filters:{role:['b'],industry:['i']}},'role')
  assert.deepEqual(rows.map(r=>[r.value,r.n,r.selected,r.top.id]),[['a',2,false,'y'],['b',1,true,'x'],['c',1,false,'z']])
  assert.deepEqual(values(rows[0].themes),[['z',1,2,null],['y',2,2,null],['x',1,2,null]])
  assert.ok(e.breakdown(s,'role').every(row=>row.selected))
  assert.equal(e.breakdown({...s,range:'latest'},'role')[0].top,null)
})

test('weekly gaps and focus ignore range, never subtract missing values', () => {
  assert.deepEqual(e.trend({...s,range:'latest'}).map(p=>[p.n,p.k,p.pct]),
    [[2,1,null],[1,0,null],[0,0,null],[1,1,null],[2,1,null]])
  assert.deepEqual(e.trend({...s,theme:'z'}).map(p=>p.k),[2,0,0,0,1])
  for (const [week,reason] of [[1,'no-previous'],[3,'no-current'],[4,'no-previous'],[7,'both-empty']]) {
    const c=e.change({week})
    assert.deepEqual([c.available,c.reason,c.points],[false,reason,null])
  }
  const c=e.change(s)
  assert.deepEqual([c.theme,c.available,c.small,c.points,c.newIds,c.newForIds,c.newAgainstIds],
    ['y',true,true,null,['E','F'],['F'],[]])
  assert.deepEqual(e.change({...s,theme:'z'}).newAgainstIds,['F'])
})

function pair(n,k,m,h) {
  const batch = (week,total,named) => Array.from({length:total},(_,i) =>
    record(week+'_'+i,week,'a','i','s', i<named?'zy':'x',i<named?'':'y'))
  return real.createEngine([{ ...tiny, interviews:[...batch(1,n,k),...batch(2,m,h)] }])
}
test('alert boundaries on both bases, absolute change, subtraction before rounding and order', () => {
  const w = {week:2}
  for (const args of [[11,0,12,12],[12,0,11,11],[12,0,14,2],[9,3,8,0]]) assert.deepEqual(pair(...args).alerts(w),[])
  assert.deepEqual(pair(12,0,20,3).alerts(w).map(a=>[a.theme,a.points,a.direction]),
    [['z',15,'up'],['y',15,'up'],['x',-15,'down']])
  assert.equal(pair(20,3,12,0).alerts(w)[0].points,-15)
  assert.equal(pair(8,1,8,2).change(w).points,null)
  for (const args of [[4,1,8,2],[8,1,4,2]]) {
    const c=pair(...args).change(w)
    assert.deepEqual([c.prev.pct,c.cur.pct,c.points,c.small],[null,null,null,true])
  }
})

test('findings, role contrast, report numbers, small group and empty', () => {
  const r=e.report(s)
  assert.deepEqual(r.table,e.ranked(s))
  assert.deepEqual(r.outcome,e.outcome(s))
  assert.deepEqual(r.findings,e.findings(s))
  assert.deepEqual(r.findings.map(f=>f.kind),['top','second','against','outcome'])
  assert.deepEqual(ids(r.contrasting),['F','C'])
  assert.ok(r.text.startsWith(r.sampleLabel+'\n'+r.note))
  for (const f of r.findings) {
    assert.ok(r.text.includes(f.text))
    assert.equal(f.k,f.ids.length)
    assert.ok(f.text.includes(f.k+' of '+f.n))
  }
  for (const row of [...r.table,...r.outcome])
    assert.ok(r.text.includes(row.label+'  '+row.k+' of 6 interviews ('+row.pct+'%)'))
  const small=e.report({...s,filters:{role:['a']}})
  assert.ok(!small.findings.some(f=>f.kind==='contrast'))
  assert.match(small.text,/Small group/)
  assert.doesNotMatch(small.text,/%/)
  const empty=e.report({week:3,range:'latest'})
  assert.deepEqual(empty.findings,[])
  assert.match(empty.text,/No interviews match.*return to the working sample/i)
  assert.doesNotMatch(empty.text,/0 of|%/)
})

test('single interview grammar and role comparison use the correct bases',()=>{
  const one=e.report({week:2,range:'latest'})
  assert.match(one.findings[0].text,/1 of 1 interview names x/)
  assert.doesNotMatch(one.text,/1 of 1 interviews/)
  const f=e.findings(s).find(row=>row.kind==='contrast')
  assert.equal(f,undefined)
  assert.equal(e.findings({week:3,range:'latest'}).length,0)
})

test('R1 and R15 compare raw fractions and round halves away from zero',()=>{
  const state={week:2}
  for (const [a,b,c,d,points] of [[12,1,13,3,15],[13,3,12,1,-15],[16,4,16,2,-13],[16,2,16,4,13],[21,7,22,14,30]]) {
    const api=pair(a,b,c,d)
    assert.equal(api.change(state).points,points)
    assert.equal(api.change(state,'x').points,-points)
    assert.equal(api.alerts(state).length,Math.abs(points)>15?3:0)
  }
  assert.equal(pair(12,3,20,8).alerts(state)[0].points,15)
  assert.equal(pair(20,8,12,3).alerts(state)[0].points,-15)
  assert.equal(pair(20,8,12,3).alerts({week:1}).length,0)
  assert.match(real.alertRule(),/12.*15.*before rounding/i)
})

test('R6 eligibility and E10 invalid state or theme',()=>{
  assert.deepEqual(e.normalize(null),e.defaultState())
  assert.equal(e.normalize({week:'7'}).week,7)
  assert.deepEqual(e.trend(s,'bad'),e.trend(s))
  assert.deepEqual(e.change(s,'bad'),e.change(s))
  assert.match(e.alertStatus({...s,study:'two'}),/No interviews match/)
  assert.match(pair(8,1,7,4).alertStatus({week:2}),/too few.*12/i)
  assert.match(pair(12,1,13,3).alertStatus({week:2}),/15 points/)
  assert.match(real.alertStatus({study:'switching',filters:{role:['finance']}}),/too few/i)
})

test('R8 R10 W11 W15 bases, ties, role contrast and labeled selection',()=>{
  assert.equal(e.scope(s).matchLine,'6 interviews match. 6 in these weeks before filters.')
  assert.equal(e.scope({week:2,range:'latest'}).matchLine,'1 interview matches. 1 in these weeks before filters.')
  assert.deepEqual(e.ranked(s).map(row=>row.tied),[true,true,false])
  assert.match(e.report(s).text,/tied/)
  assert.equal(e.report(s).contrastingTotal,2)
  const state={study:'renewal'}
  const r=real.report(state)
  assert.ok(r.contrastingTotal>3)
  assert.equal(r.contrastingTotal,r.table[0].againstIds.length)
  assert.ok(r.text.includes('3 of '+r.contrastingTotal+' shown'))
  assert.ok(r.text.includes(real.scope(state).matchLine))
  assert.ok(r.text.includes(studies[0].themesLabel))
  assert.match(r.method.join(' '),/before rounding.*one point/i)
  assert.ok(r.findings.some(f=>f.kind==='contrast'))
  assert.ok(!real.findings({...state,filters:{industry:['care'],size:['small']}}).some(f=>f.kind==='contrast'))
  assert.equal(e.clearFilters({...s,range:'latest',filters:{role:['a']}}).range,'latest')
})

test('R3 R7 R9 R17 plan statements, primary alternatives, panel counts and side labels',()=>{
  for(const study of studies) {
    const state=real.defaultState(study.id)
    for(const row of real.outcome(state)) {
      const ev=real.evidence(state,row.ids,null)
      assert.deepEqual(ids(ev),row.ids)
      assert.deepEqual(real.count(row),{k:row.k,n:row.n,pct:row.pct,text:real.countText(row)})
      for(const item of ev) {
        const record=study.interviews.find(r=>r.id===item.id)
        assert.equal(item.plan.text,record.plan.text)
        assert.equal(item.outcome,row.id)
        assert.notEqual(item.plan.text,item.passage.text)
        for(const p of [item.passage,...item.others]) {
          assert.ok(p.sideLabel.startsWith(p.label+' · '))
          assert.doesNotMatch(p.sideLabel,/\b(?:Yes|No)\b/)
        }
      }
    }
    const opposite=study.interviews.find(r=>r.outcome==='no')
    assert.ok(real.evidence(state,[opposite.id],null)[0].plan.text)
    const rows=real.instead(state,study.interviews.slice(0,4).map(r=>r.id).reverse())
    assert.equal(rows.length,4)
    for(const row of rows) assert.equal(row.passage.theme,real.interview(row.id).primary)
  }
  assert.deepEqual(ids(e.instead(s,['F','B','E','F'])),['E','F','B'])
  assert.equal(e.countText({k:0,n:0,pct:null}),'No interviews match.')
})

test('setFilter replaces just one dimension and normalizes without mutation',()=>{
  const old=e.normalize({...s,theme:'x',filters:{role:['b'],size:['l']}})
  const next=e.setFilter(old,'role',['a','bad','a','c'])
  assert.deepEqual(next,{...old,filters:{role:['a','c'],size:['l'],industry:[]}})
  assert.deepEqual(old.filters.role,['b'])
  assert.deepEqual(e.setFilter(next,'role',[]).filters.role,[])
  assert.deepEqual(e.setFilter(next,'unknown',['b']),next)
  assert.deepEqual(real.setFilter({study:'switching'},'role',['finance']).filters.role,['finance'])
})

test('chart headings in picker order',()=>{
  assert.deepEqual(studies.map(study=>study.themesLabel),[
    'Reasons to renew','Features worth paying extra for','Reasons for switching','Areas for more spending'
  ])
})

test('every theme has a sentence and dissent uses only opposing ids',()=>{
  assert.deepEqual(e.sentence(s,'x'),{theme:'x',k:2,n:6,pct:33,ids:['D','C'],againstIds:['E'],
    text:'2 of 6 interviews (33%) name x as a reason to stay.'})
  assert.deepEqual(e.againstSentence(s,'x'),{theme:'x',k:1,n:6,pct:17,ids:['E'],
    text:'1 of 6 interviews (17%) says x did not matter.'})
  const one={week:2,range:'latest'}
  assert.equal(e.againstSentence(one,'x'),null)
  assert.equal(e.sentence(one,'z').k,0)
  assert.equal(e.againstSentence(one,'z').text,'1 of 1 interview says z did not matter. Small group.')
  assert.equal(e.sentence(s,'unknown'),null)
  assert.match(e.sentence({week:3,range:'latest'},'z').text,/^No interviews match\. Clear filters/)
  for (const study of studies) {
    for (const filters of [{},{role:[study.dims.role[0].id]},{industry:[study.dims.industry[0].id],size:['small']}]) {
      const state={study:study.id,filters}
      for (const row of real.themes(state)) {
        const {text,...counts}=real.sentence(state,row.id)
        assert.deepEqual(counts,{theme:row.id,k:row.k,n:row.n,pct:row.pct,ids:row.forIds,againstIds:row.againstIds})
        assert.ok(text.includes(row.phrase))
        const against=real.againstSentence(state,row.id)
        if (!row.againstIds.length) assert.equal(against,null)
        else {
          assert.deepEqual(against.ids,row.againstIds)
          assert.equal(against.pct,real.pct(row.againstIds.length,row.n))
        }
      }
      for (const f of real.findings(state)) {
        if (['top','second'].includes(f.kind)) assert.equal(f.text,real.sentence(state,f.theme).text)
        if (f.kind==='against') assert.equal(f.text,real.againstSentence(state,f.theme).text)
      }
    }
  }
})

test('weekly wording for both directions, no change, a small week and gaps',()=>{
  const w={week:2}
  const up=pair(21,7,22,14).change(w)
  assert.equal(up.headline,'Up 30 points in a week')
  assert.equal(up.sentence,'From 7 of 21 interviews (33%) to 14 of 22 interviews (64%). The change is calculated before rounding.')
  assert.equal(pair(12,3,12,2).change(w).headline,'Down 8 points in a week')
  assert.equal(pair(12,3,12,3).change(w).headline,'No change in a week')
  assert.equal(pair(100,15,100,16).change(w).headline,'Up 1 point in a week')
  for (const args of [[4,1,8,2],[8,2,4,1]]) {
    const c=pair(...args).change(w)
    assert.equal(c.headline,'Too few interviews to call a change')
    assert.equal(c.sentence,args[0]===4?'From 1 of 4 interviews to 2 of 8 interviews (25%).':'From 2 of 8 interviews (25%) to 1 of 4 interviews.')
  }
  for (const week of [1,3,4,7]) {
    const c=e.change({week})
    assert.equal(c.headline,'Nothing to compare this week')
    for (const p of [c.prev,c.cur]) if (p && !p.n) assert.ok(c.sentence.includes(p.label))
    assert.doesNotMatch(c.sentence,/\b0\b|%|null|undefined/)
  }
})

test('alert text includes the phrase, both counts and bases, direction and magnitude',()=>{
  const alert=pair(21,7,22,14).alerts({week:2})[0]
  assert.equal(alert.text,'The share of interviews naming z went up 30 points, from 7 of 21 interviews (33%) to 14 of 22 interviews (64%).')
  assert.match(pair(20,3,12,0).alerts({week:2})[0].text,/down 15 points, from 3 of 20 interviews \(15%\) to 0 of 12 interviews \(0%\)\./)
})

test('outcome sentences use the people interviewed and preserve the count',()=>{
  for (const study of studies) {
    const state=real.defaultState(study.id)
    const yes=real.outcome(state)[0]
    assert.ok(real.findings(state).at(-1).text.includes(real.countText(yes)))
  }
  assert.equal(e.findings({week:2,range:'latest'}).at(-1).text,
    'Nobody said they plan to stay (0 of 1 interview). Small group.')
})

// Independent reference: scan records for each question. Never call the engine
// for defaults, groups, percentages, sorting, or comparison thresholds.
for (const study of studies) test(study.id+' agrees with direct counts for 360 seeded states', () => {
  let seed=82621
  const rand = n => (seed=Math.imul(1664525,seed)+1013904223>>>0)%n
  const percent = (k,n) => n<5 ? null : Math.floor(k*100/n+0.5)
  const choice = list => list[rand(list.length)]
  const seen=new Set()
  while (seen.size<360) {
    const filters=Object.fromEntries(Object.entries(study.dims).map(([d,opts])=>
      [d,rand(7)<3?[]:ids(opts.filter(()=>rand(7)<3))]))
    const week=5+rand(11)%4, range=choice(['latest','all','last4'])
    const theme=choice([...ids(study.themes),null])
    const state={study:study.id,week,range,theme,filters}
    const key=JSON.stringify(state)
    if (seen.has(key)) continue
    seen.add(key)
    const all=study.interviews.filter(r=>r.week<=week &&
      !Object.keys(filters).some(d=>filters[d].length && !filters[d].includes(r[d])))
      .sort((a,b)=>b.week-a.week||a.id.localeCompare(b.id))
    const windowed=all.filter(r=>range==='all'||r.week>=week-(range==='latest'?0:3))
    const n=windowed.length
    function count(rows,t) {
      const matches=stance=>ids(rows.filter(r=>r.passages.find(p=>p.theme===t && p.stance===stance)))
      const forIds=matches('for'), k=forIds.length
      return {k,n:rows.length,pct:percent(k,rows.length),forIds,againstIds:matches('against')}
    }
    assert.deepEqual(real.themes(state),study.themes.map(t=>({...t,...count(windowed,t.id)})))
    assert.deepEqual(real.outcome(state),study.outcome.values.map(o=>{
      const selected=ids(windowed.filter(r=>r.outcome===o.id))
      return {...o,k:selected.length,n,pct:percent(selected.length,n),ids:selected}
    }))
    const expected=[]
    const focus=theme??study.defaultTheme
    for (const t of study.themes) {
      let prev
      const trend=[]
      for (let j=1;j<=week;j++) {
        const rows=all.filter(r=>r.week===j)
        const {k,n,pct,forIds:newForIds,againstIds:newAgainstIds}=count(rows,t.id)
        const cur={week:j,k,n,pct}
        trend.push(cur)
        if (prev) {
          const raw=100*(k/n-prev.k/prev.n)
          const points=prev.n>=12 && n>=12?Math.sign(raw)*Math.round(Math.abs(raw)+1e-10)||0:null
          if (Math.min(n,prev.n)>=12 && Math.abs(raw)>=15-1e-10) {
            const direction=points>0?'up':'down'
            const text='The share of interviews naming '+t.phrase+' went '+direction+' '+Math.abs(points)+
              ' points, from '+prev.k+' of '+prev.n+' interviews ('+prev.pct+'%) to '+k+' of '+n+' interviews ('+pct+'%).'
            expected.push({theme:t.id,label:t.label,week:j,direction,text,points,prev,cur,newForIds,newAgainstIds})
          }
          if (j===week && t.id===focus) {
            const reason=n?(prev.n?null:'no-previous'):(prev.n?'no-current':'both-empty')
            const small=!reason && Math.min(n,prev.n)<5
            const {headline,sentence,...actual}=real.change(state)
            if (reason) {
              assert.equal(headline,'Nothing to compare this week')
              assert.doesNotMatch(sentence,/\b0\b|%/)
            } else {
              assert.ok(sentence.startsWith('From '+prev.k+' of '+prev.n+' interview'))
              assert.ok(sentence.includes(' to '+k+' of '+n+' interview'))
              assert.equal((sentence.match(/%/g)??[]).length,Number(prev.n>=5)+Number(n>=5))
              if (points===null) {
                assert.equal(headline,'Too few interviews to call a change')
              } else {
                assert.ok(sentence.includes('('+prev.pct+'%)') && sentence.includes('('+pct+'%).'))
                assert.equal(sentence.includes('before rounding'),points!==pct-prev.pct)
                assert.ok(headline.startsWith(points?(points>0?'Up ':'Down ')+Math.abs(points)+' point':'No change'))
              }
            }
            assert.deepEqual({...actual,prev:point(actual.prev),cur:point(actual.cur)}, {
              theme:focus,prev:small?{...prev,pct:null}:prev,cur:small?{...cur,pct:null}:cur,
              available:!reason,reason,small,points,newIds:ids(rows),newForIds,newAgainstIds
            })
          }
        }
        prev=cur
      }
      if (focus===t.id) assert.deepEqual(real.trend(state).map(point),trend)
    }
    expected.sort((a,b)=>b.week-a.week||Math.abs(b.points)-Math.abs(a.points))
    assert.deepEqual(real.alerts(state).map(a=>({...a,prev:point(a.prev),cur:point(a.cur)})),expected)
  }
})
function point({week,k,n,pct}) { return {week,k,n,pct} }

test('review examples keep one interview, theme evidence, alternatives and plans separate',()=>{
  const state=real.defaultState()
  const finding=real.sentence(state,'coverage')
  const record=real.interview('RE087')
  assert.ok(finding.ids.includes(record.id))
  assert.equal(record.pct,undefined)
  assert.ok(finding.ids.length>1)
  assert.equal(real.count(finding).k,finding.ids.length)
  for (const id of ['RE026','RE087','RE089','RE003']) {
    const [r]=real.evidence(state,[id],'coverage')
    assert.equal(r.stance,'for')
    assert.match(r.passage.text,/renew|keep|stay|another year/i)
    assert.doesNotMatch(r.passage.text,/lost the vote|cancelling|won't renew/i)
  }
  const pricing=real.defaultState('pricing')
  const [r]=real.evidence(pricing,['PR003'],null)
  assert.equal(r.passage.stance,'for')
  assert.equal(r.outcome,'no')
  assert.match(r.plan.text,/won't upgrade|against upgrading|declined the upgrade|staying on the basic tier|aren't paying for a higher tier/i)
  assert.ok(real.outcome(pricing).find(row=>row.id==='no').ids.includes(r.id))
  const group=real.scope({study:'renewal',filters:{role:['payroll'],industry:['hospitality'],size:['mid']}})
  assert.equal(group.n,1)
  assert.equal(real.instead(state,ids(group.records))[0].id,group.records[0].id)
})

test('review examples distinguish an ineligible group from a measured change',()=>{
  assert.deepEqual(real.alerts({study:'switching',filters:{role:['finance']}}),[])
  assert.match(real.alertStatus({filters:{industry:['hospitality']}}),/Too few/)
  assert.match(real.alertStatus({filters:{industry:['care'],size:['large']}}),/No interviews match/)
  assert.match(real.alertStatus(real.defaultState()),/No theme moved/)
  assert.equal(real.alertStatus({week:7}),null)
  const r=real.report({week:7})
  assert.equal(r.contrastingLine,'3 of 18 shown')
  assert.match(r.text,/3 of 18 shown/)
  assert.match(real.report({filters:{industry:['care'],size:['small']}}).text,/tied/)
  assert.equal(real.scope({study:'switching',filters:{role:['finance']}}).matchLine,
    '41 interviews match. 106 in these weeks before filters.')
})
test('R26 eleven on either side withholds points, twelve allows them',()=>{
  for(const args of [[11,3,12,9],[12,9,11,3],[11,1,11,4]]) {
    const c=pair(...args).change({week:2})
    assert.equal(c.points,null)
    assert.equal(c.headline,'Too few interviews to call a change')
    assert.equal(c.sentence.match(/%/g).length,2)
  }
  assert.equal(pair(12,3,12,9).change({week:2}).points,50)
  assert.equal(pair(12,9,12,3).change({week:2}).points,-50)
  assert.equal(real.change({study:'switching',filters:{role:['finance']}}).points,null)
})
test('a weekly gap is distinct from an empty audience',()=>{
  const state={filters:{size:['small'],industry:['care']}}
  assert.equal(real.scope(state).n,3)
  for(const st of [state,{week:6,filters:{industry:['hospitality']}}]) {
    for(const text of [real.change(st).sentence,real.alertStatus(st)]) {
      assert.match(text,/this week/i)
      assert.doesNotMatch(text,/no interviews match|clear filters/i)
    }
  }
  const empty=real.report({filters:{size:['large'],industry:['care']}})
  assert.doesNotMatch(empty.text,/clear filters/i)
})
test('ties require support, opposing counts and saved selections retain context',()=>{
  const state={week:2,range:'latest'}
  assert.ok(e.ranked(state).every(r=>!r.tied))
  assert.equal(e.ranked(s)[0].tied,true)
  assert.deepEqual(e.againstCount(e.themes(s)[0]),{k:2,n:6,pct:33,text:'2 of 6 interviews (33%)'})
  assert.deepEqual(e.againstCount(e.change(s,'z')),{k:1,n:2,pct:null,text:'1 of 2 interviews'})
  const saved=real.report(real.defaultState()).text
  assert.match(saved,/Shift coverage · Interviews that point the other way/)
  assert.doesNotMatch(saved,/\bRE\d{3}\b/)
})

test('each study has an audience with both a qualifying move and a quiet comparison',()=>{
  for(const study of studies) {
    const state={study:study.id,week:8,filters:{size:['mid']}}
    const [event]=real.alerts(state)
    assert.ok(event,study.id)
    const comparisons=study.themes.map(t=>real.change({...state,week:event.week},t.id))
    assert.ok(comparisons.some(c=>c.points!==null && Math.abs(c.points)<15),study.id)
  }
})
