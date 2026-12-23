import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const {cabinState,cabinMove}=runInNewContext(readFileSync(new URL('../app/island.js',import.meta.url),'utf8')+';({cabinState,cabinMove})')
const room=cabinState(),stock=[1,0,2]
const act=(action,i,slot)=>cabinMove(room,stock,action,i,slot)
assert(!act('press',1))
assert(act('press',0))
assert(!act('press',0))
assert.deepEqual(stock,[0,0,2])
assert(act('place',0,2))
assert(!act('place',0,1))
assert(act('place',3,2))
assert.equal(room.bag[0],1)
assert.equal(room.bag[3],0)
assert.equal(cabinState(JSON.parse(JSON.stringify(room))).shelf[2],3)
assert(act('pack',3,2))
assert(!act('pack',3,2))
assert.equal(room.bag[3],1)
assert.equal(cabinState({...room,wall:-1}).wall,0)
