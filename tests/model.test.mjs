import {test} from 'node:test'
import assert from 'node:assert/strict'
import {energy} from '../src/art.ts'
test('Gibbs energy follows CurvativeParameter coefficient order',()=>{
  assert.equal(energy(3,1,.25),.46875)
  assert.equal(energy(3,1,0),0)
  assert.equal(energy(3,1,1),0)
})
