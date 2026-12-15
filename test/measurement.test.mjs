import test from 'node:test'
import assert from 'node:assert/strict'
import {report} from '../web/experiment.mjs'
const e=(id,kind,arm='A',visitor='v1',consent=true)=>({id,kind,arm,visitor,consent})
const start=[e(1,'view'),e(2,'request'),e(3,'qualified')]
test('one visitor cannot convert twice',()=>assert.deepEqual(report([...start,...start,e(4,'qualified')]).A,{view:1,request:1,qualified:1}))
test('one legitimate other firm is retained',()=>assert.equal(report([...start,e(4,'view','A','v2')]).A.view,2))
test('suppressed events are excluded',()=>assert.equal(report([e(1,'view','A','v1',false)]).A.view,0))
test('switches do not transfer credit',()=>assert.equal(report([e(1,'view'),e(2,'view','B'),e(3,'request','B'),e(4,'qualified','B')]).B.qualified,0))
test('out of order and orphan qualifications do not count',()=>assert.equal(report([e(1,'qualified'),e(2,'view'),e(3,'qualified'),e(4,'request')]).A.qualified,0))
test('two distinct arms',()=>assert.deepEqual(report([...start,...start.map(x=>({...x,visitor:'v2',id:x.id+3,arm:'B'}))]).B,{view:1,request:1,qualified:1}))

