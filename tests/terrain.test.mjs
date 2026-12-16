import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ridge} from '../src/engine/geometry.ts'
test('mountains frame the central valley',()=>{
  assert.ok(ridge(0,0)<ridge(.5,0))
  assert.ok(ridge(1,0)<ridge(.5,0))
  for(let n=0;n<=100;n++) assert.ok(Number.isFinite(ridge(n/100,.4)))
})
