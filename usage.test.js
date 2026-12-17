import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clean} from './usage.js'
import {totals, summarize} from './public/metrics.js'

const input = JSON.parse(readFileSync(new URL('./service-usage.json',import.meta.url),'utf8'))
const {data} = clean(input)
const days = [...new Set(data.map(r=>r.date))]
const names = [...new Set(data.map(r=>r.service))]

test('counts one payment on Oct 12 and keeps only the canonical Oct 19 row',()=>{
  assert.equal(data.length,239)
  assert.equal(names.length,8)
  assert.equal(days.length,30)
  assert.deepEqual(clean([...input].reverse()).data.filter(r=>r.date==='2026-10-19' && r.service==='payments-api').map(r=>r.requests),[95398])
  assert.equal(data.filter(r=>r.date==='2026-10-12' && r.service==='payments-api').length,1)
  assert.equal(data.filter(r=>r.date==='2026-10-19').length,7)
})

test('retains traffic despite missing latency or negative cost',()=>{
  assert.equal(data.filter(r=>r.p95_ms===null).length,2)
  assert.equal(data.find(r=>r.date==='2026-10-09' && r.service==='search').requests,273809)
})

test('weights rates by traffic and leaves zero traffic undefined',()=>{
  assert.equal(totals([{requests:10,errors:1},{requests:90,errors:0}]).rate,1)
  assert.equal(totals([{requests:0,errors:0}]).rate,null)
})

test('flags search and skips incomplete weekly comparisons',()=>{
  const stats=summarize(data,days,names)
  assert.equal(stats.requests,44229319)
  assert.equal(stats.errors,167518)
  assert.equal(stats.rising.service,'search')
  assert.equal(stats.rising.change.toFixed(2),'1.85')
  assert.equal(stats.byService.find(s=>s.service==='web-gateway').change,null)
  assert.equal(summarize(data.slice(0,8),days.slice(0,1),names).rising,undefined)
})
