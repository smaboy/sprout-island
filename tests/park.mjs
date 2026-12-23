import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const {parkRound,parkMove}=runInNewContext(readFileSync(new URL('../app/park.js',import.meta.url),'utf8')+';({parkRound,parkMove})')
for(let age=0;age<3;age++)for(let round=0;round<6;round++){
  const plan=parkRound(age,round)
  const bridge=Array(plan.span-1).fill(1),wagon=[],beats=[]
  assert.equal(parkMove('bridge',plan,bridge,2),'long')
  assert.equal(bridge.length,plan.span-1)
  assert.equal(parkMove('bridge',plan,bridge,1),'ready')
  assert.equal(parkMove('cargo',plan,wagon,(plan.fruit+1)%3),'wrong')
  assert.equal(wagon.length,0)
  for(let j=1;j<=plan.goal;j++)assert.equal(parkMove('cargo',plan,wagon,plan.fruit),j===plan.goal?'full':'more')
  parkMove('cargo',plan,wagon,plan.fruit)
  assert.equal(wagon.length,plan.goal)
  assert.equal(parkMove('rhythm',plan,beats,(plan.beats[0]+1)%2),'again')
  assert.equal(beats.length,0)
  plan.beats.forEach((n,i)=>{
    assert(n>=0&&n<(age?3:2))
    assert.equal(parkMove('rhythm',plan,beats,n),i===plan.beats.length-1?'music':'turn')
  })
}
