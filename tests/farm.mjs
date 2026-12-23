import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

// The app bundles plain scripts. Exercise only inventory and save migration.
const api=runInNewContext(readFileSync(new URL('../app/farm.js',import.meta.url),'utf8')+';({farmState,basketFruit,consumeFruit})')
const state=api.farmState()
assert.deepEqual([...state.stock],[0,0,0])
state.stock=[1,2,4]
assert.deepEqual([...api.basketFruit(state.stock)],[0,1,1,4])
assert.deepEqual(state.stock,[1,2,4])
api.consumeFruit(state.stock,[0,1,4])
assert.deepEqual(state.stock,[0,1,3])
assert.equal(api.farmState(state),state)
assert.deepEqual([...api.farmState({...state,stock:[1,-1,3]}).stock],[0,0,0])
