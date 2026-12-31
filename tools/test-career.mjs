import assert from 'node:assert/strict'
import {profile,claim,checkIn,improve,buy,settle,owned,jobs,rewards} from '../src/record.js'
import {activeFit,gearFor,inventory,lockers,savePack,equipped,mitigation} from '../src/armory.js'
import {buildKit,fitData,localDay,attendance,upgradeCost,modelKey} from '../src/workshop.js'
import {kits,masterySlots} from '../src/loadout.js'
import {settings,goals,modes,arenas,canPlay} from '../src/rules.js'
const memory=new Map()
global.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
const initial=profile(),ui={record:initial}
assert.equal(localDay(new Date(2026,2,8,23,59))+1,localDay(new Date(2026,2,9)))
for(let d=1;d<=7;d++){
 assert.equal(checkIn(ui,d),d===7?5:d%3===0?3:2)
 assert.equal(checkIn(ui,d),0)
 assert.equal(attendance(initial,d).taken,true)
}
assert.equal(checkIn(ui,6),0)
checkIn(ui,9);assert.equal(initial.streak,1)
assert.equal(improve(ui,8,0),false)
const st={lockers:lockers()}
for(let role=0;role<7;role++)for(let j=0;j<2;j++){
 const model=modelKey(role,j),opts=inventory(role)
 initial.parts=12
 const fit=Array(7).fill(j+1)
 const id=[j,j,j,j,0,j]
 assert(savePack(st,role,j,id,fit))
 const before=gearFor(role,equipped(st,role),undefined,initial,activeFit(st,role))
 assert.equal(before.work.socket,0)
 for(let n=0;n<3;n++){
  const cost=initial.parts
  assert(improve(ui,role,j))
  assert.equal(initial.parts,cost-upgradeCost[n])
 }
 assert(!improve(ui,role,j))
 assert.equal(initial.parts,0)
 assert.equal(before.work.stars,0,'do not mutate a life in progress')
 const after=gearFor(role,id,undefined,initial,fit)
 assert.equal(after.work.socket,j+1);assert.equal(after.work.stars,3)
 assert.equal(after.primary.name,opts[0][j].name)
 assert(after.primary.reload<before.primary.reload)
 assert(after.primary.reserve>before.primary.reserve)
 assert.equal(profile().stars[model],3)
 assert.deepEqual(lockers()[role].fit[j],fit)
 assert.deepEqual(lockers()[role].packs[j],id)
}
for(const [,x] of Object.entries([1,2,3])){
 for(let n=0;n<7;n++){
  const a=buildKit(null,0,0,Array(n).fill(x))
  assert.equal(a.empty,6-n)
  if(x===1){assert.equal(a.hp,n+(n>=4?10:0));assert.equal(a.armor,n===6?12:0)}
  if(x===2){assert.equal(a.speed,1+.003*n+(n>=4?.03:0));assert.equal(a.reload,n===6?.95:1)}
  if(x===3){assert.equal(a.regen,1+.01*n+(n>=4?.12:0));assert.equal(a.initial,n===6?.18:0)}
 }
}
for(const [j,gun,mult] of [[1,kits[0].name,.82],[2,kits[5].name,.72],[3,kits[5].name,1],[4,kits[2].name,.88],[5,'尖锋短刀',.8],[5,'矿镐冲击',.8]]){
 const g=gearFor(0,[0,0,0,j]);assert.equal(mitigation(g,gun),mult)
}
assert.equal(buy(ui,0),false)
for(const [i,[slot,j,item]] of rewards.entries()){
 initial.tokens=item.cost
 assert(buy(ui,i));assert.equal(initial.tokens,0)
 assert(owned(profile(),slot,j));assert(!buy(ui,i))
}
for(const [i,[,,field,goal,amount]] of jobs.entries()){
 assert.equal(claim(ui,i),0)
 initial[field]=goal
 assert.equal(claim(ui,i),amount)
 assert.equal(claim(ui,i),0)
}
const stats=kits.map((_,i)=>({seconds:i===1?45:i===6?9:0,kills:i===1?2:0}))
const p={kills:2,deaths:1,damage:320,assists:1,best:2,type:6,points:290,breakdown:stats,mastery:masterySlots.map((_,i)=>i)}
const match={p,ended:true,score:[1,0],elapsed:54,map:'town',mode:'tdm'}
for(let i=0;i<12;i++){ui.settled=false;settle(ui,match);settle(ui,match)}
assert.equal(initial.recent.length,10)
assert.equal(initial.recent[0].role,1)
assert.equal(initial.roles[1].kills,24)
assert.deepEqual(profile(),initial)
const saved=JSON.stringify(initial)
ui.settled=false;settle(ui,{...match,drill:true})
assert.equal(JSON.stringify(ui.record),saved)
assert.equal(ui.payout,null)
memory.set('dcf-armory-v1',JSON.stringify([{active:1,packs:[[],[9,-1,1,99,4,2]],fit:[[1,3,5],null]}]))
assert.deepEqual(lockers((k,v)=>k<4||v<2)[0].packs[1],[0,0,1,0,0,0])
assert.deepEqual(fitData([4,1,0,3,2,'',-1]),[0,1,0,3,2,0,0])
memory.set('dcf-local-record-v1','{"matches":-55,"recent":["none",{}],"stars":[90,3.5],"tokens":-2}')
assert.equal(profile().matches,0);assert.equal(profile().tokens,0);assert.equal(profile().recent.length,0)
assert.deepEqual(profile().stars.slice(0,2),[3,0])
for(const k of ['dcf-armory-v1','dcf-local-record-v1'])memory.set(k,'{broken data')
assert.equal(profile().matches,0);assert.equal(lockers().length,7)
let count=0
for(const mode of Object.keys(modes))for(const map of Object.keys(arenas)){
 const a=settings(mode,map,{...goals(),[mode]:-83})
 if(canPlay(mode,map)){count++;assert.equal(a.mode,mode);assert.equal(a.goal,modes[mode].base)}
 else assert.equal(a.mode,'tdm')
}
console.log('PASS',count,'arena / mode pairs, 14 weapon upgrade paths, 3 suit families, attendance, purchases, progress and old saves')
