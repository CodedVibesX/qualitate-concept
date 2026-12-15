// node tools/replay.mjs breakdown '{"study":"switching"}' role
// node tools/replay.mjs evidence '{}' '["RE001","RE002"]' null
// node tools/replay.mjs interview SW014
import { studies } from '../web/study-data.mjs'
import { createEngine } from '../web/study-engine.mjs'

const engine=createEngine(studies)
const [name='summary',...args]=process.argv.slice(2)
const parse=value=>/^(?:[\[{"\d-]|null$|false$|true$)/.test(value)?JSON.parse(value):value
try {
  if (!Object.hasOwn(engine,name) || typeof engine[name]!=='function')
    throw new Error('Unknown operation '+name)
  let params
  if (['interview','defaultState','formatRange','pct'].includes(name))
    params=args.map(a=>name==='formatRange'?a:parse(a))
  else {
    const raw=JSON.parse(args[0]??'{}')
    if (!raw || Array.isArray(raw) || typeof raw!=='object') throw new Error('Expected a JSON state object')
    const state=engine.normalize(raw)
    let rest=args.slice(1).map(parse)
    if (!rest.length && name==='breakdown') rest=[raw.dim??'role']
    if (!rest.length && name==='evidence') rest=[raw.ids??[],state.theme]
    params=[state,...rest]
  }
  console.log(JSON.stringify(engine[name](...params),null,2))
} catch (error) {
  console.error('Replay failed. '+error.message)
  process.exitCode=1
}
