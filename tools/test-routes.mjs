import assert from 'node:assert/strict'
import {physics} from '../src/collision.js'
import {dockLayout,inDock,dockSpawn,sites} from '../src/dockPlan.js'
import {mesaLayout,inMesa,mesaLoot,pad,runners,evacuationPaths} from '../src/mesaPlan.js'
import {farmPhysics} from '../src/farmPhysics.js'
import {tracks,cartStart,convoyTick,convoyWinner} from '../src/rails.js'
import {raidHit} from '../src/raid.js'
const failures=[]
for(const [field,layout,inBounds] of [['mesa',mesaLayout,inMesa],['dock',dockLayout,inDock]]){
 const blocks=layout(),map=physics(blocks,inBounds)
 const clash=(x,z,y=0,r=.33)=>blocks.find(b=>x>=b.x0-r&&x<=b.x1+r&&z>=b.z0-r&&z<=b.z1+r&&y+1.71>b.y&&y+.01<b.top)
 const start=(x,z)=>({x,z,y:0,vx:0,vy:0,vz:0,onFloor:true,lane:0})
 const travel=(x,z,to)=>{
  const b=start(x,z)
  for(let n=0;n<1250;n++){
   if(Math.hypot(to.x-b.x,to.z-b.z)<.98)return true
   const [dx,dz]=map.lead(b,to.x,to.z)
   const k=4.4/Math.max(.93,Math.hypot(dx,dz))
   b.vx=dx*k;b.vz=dz*k;map.walk(b,1/60)
  }
  failures.push([field,'route',x,z,to,[b.x,b.z]])
 }
 const goals=field==='mesa'?[{x:0,z:0},pad,{x:0,z:13}]:[{x:0,z:0},...sites]
 let count=0
 for(let team=0;team<2;team++){
  const sign=team?-1:1
  const fighters=Array.from({length:10},(_,i)=>({i,team:+(i>=5),deaths:0})),s={fighters}
  for(let i=0;i<5;i++){
   const a=fighters[team*5+i]
   dockSpawn(a,true,s)
   assert(!clash(a.x,a.z),'blocked spawn '+a.i)
   assert(a.z*sign>23&&a.z*sign<28)
   assert(fighters.every(b=>b===a||!b.x||Math.hypot(a.x-b.x,a.z-b.z)>1.15))
   for(const t of goals){travel(a.x,a.z,t);count++}
  }
  // Force every slot index to cycle, with other characters and the opposing team nearby.
  for(let i=0;i<25;i++){
   const a=fighters[team*5+i%5];a.deaths++
   dockSpawn(a,false,s)
   assert(!clash(a.x,a.z));assert(a.z*sign>23)
  }
  for(const d of [-1,1]){
   const b=start(d*3.957,sign*26)
   for(let i=0;i<75;i++){b.vz=-sign*4;map.walk(b,1/60)}
   assert.ok(b.z*sign<21.5,'narrow exit')
  }
  const [x,z,y]=field==='mesa'?[18.49,11.5,2.4]:[17.52,17.54,2.34]
  const b=start(x*sign,z*sign)
  for(let i=0;i<120;i++){b.vz=-sign*4;map.walk(b,1/60)}
  assert.ok(Math.abs(y-b.y)<.02,'cannot climb '+field)
  for(let i=0;i<120;i++){b.vz=sign*4;map.walk(b,1/60)}
  assert.equal(b.y,0)
 }
 if(field==='mesa'){
  for(const path of evacuationPaths){
   const high=path[0][0]!==0
   const body=start(...path[0]);body.y=high?2.4:0
   for(let k=1;k<path.length;k++){
    const [x,z]=path[k-1],[u,v]=path[k]
    for(let j=0;j<400;j++){
     body.vx=(u-x)*60/400;body.vz=(v-z)*60/400;map.walk(body,1/60)
    }
    assert(Math.hypot(body.x-u,body.z-v)<.08,'Cannot walk the evacuation route')
    for(let j=0;j<=400;j++){
     const px=x+(u-x)*j/400,pz=z+(v-z)*j/400
     const b=clash(px,pz,high&&Math.abs(px)>15.77?2.4:0)
     assert(!b,'Evacuation path intersects '+b?.tag+' at '+px+' / '+pz)
    }
   }
  }
  for(const [x,z] of runners){
   assert(!clash(x,z),'runner at '+x+','+z)
   for(const t of goals){travel(x,z,t);count++}
  }
  for(const sign of [1,-1])for(const [x,z,,y] of mesaLoot)assert(!clash(x*sign,z*sign,y),'loot in solid '+x+','+z)
 }
 console.log(field, '10 initial + 50 respawns, 4 doors, 2 stairs,',count,'paths, total failures',failures.length)
}
const ground=farmPhysics(),paths=tracks(ground)
for(const r of paths){
 let last=r.sample(0)
 for(let j=0;j<=Math.ceil(r.length*10);j++){
  const a=r.sample(j*.1)
  assert(ground.clear(a.x,a.z,a.y,.85),'track obstructed')
  assert(Math.abs(last.y-a.y)<.25)
  last=a
 }
}
assert.ok(Math.abs(paths[0].length-paths[1].length)<.0001)
const carts=cartStart(paths),c=carts[0],start={x:c.x,y:c.y,z:c.z,hp:110,max:140,team:0,i:0,gear:{stock:[30,46]},backup:[2,2],points:0,pushTime:0,beforeRound:0}
const fighters=[start],s={carts,fighters},tick=(clear=true,dt=1/90)=>convoyTick(s,dt,()=>clear,()=>{})
tick(false);assert.equal(c.crew,0)
tick();assert.equal(c.crew,1);const base=c.speed
fighters.push({...start,i:1});tick();assert.ok(c.speed>base);const dual=c.speed
fighters.push({...start,i:2});tick();assert.ok(c.speed>dual);const top=c.speed
fighters.push({...start,i:3});tick();assert.equal(c.speed,top)
fighters.push({...start,i:5,team:1});tick();assert.equal(c.speed,0);assert(c.blocked)
fighters.at(-1).dead=1;tick(true,1);assert.equal(start.hp,117);assert(start.backup[0]>2&&start.backup[1]>2)
assert.equal(start.pushTime,1)
assert.equal(convoyWinner(s),0)
carts[1].position=c.position;assert.equal(convoyWinner(s),0)
for(const a of carts){a.progress=1;a.position=a.path.length}
assert.equal(convoyWinner(s),-1)
console.log('Farm track clearance and cart tie-break',paths.map(a=>a.length.toFixed(3)))
for(const yaw of [0,1,2,3,4]){
 const unit={yaw,x:0,y:0,z:0}
 const ray=k=>raidHit({x:Math.sin(yaw)*k,y:1.47,z:Math.cos(yaw)*k},{x:-Math.sin(yaw)*2*k,y:0,z:-Math.cos(yaw)*2*k},unit,.01,1)
 assert(ray(10)?.head)
 assert.equal(ray(-10)?.head,false)
}
assert.deepEqual(failures,[])
console.log('PASS terrain and boss occlusion')
