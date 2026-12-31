// Deterministic collision regressions. No browser or source ZIP required.
import assert from 'node:assert/strict'
import {farmPhysics} from '../src/farmPhysics.js'
import {farmBases} from '../src/farmPlan.js'
const {walk,ray,floors,ground,clear}=farmPhysics()
const close=(a,b,delta=.02)=>assert.ok(Math.abs(a-b)<delta,`expected ${b}, got ${a}`)
const body=(x,z,y)=>({x,z,y,vx:0,vy:0,vz:0,onFloor:true,safeX:x,safeY:y,safeZ:z})
function move(b,dx,dz,n,dt=1/72){
 for(let j=0;j<n;j++){
  b.vx=dx;b.vz=dz
  walk(b,dt)
  assert.ok(Number.isFinite(b.y)&&b.y>=-3.54&&b.y<12.4)
 }
}
close(ground(0,0,1),.068)
for(const base of farmBases){
 const {x,threshold:z}=base,sign=Math.sign(z),y=ground(x,z,1)
 close(y,.681)
 const levels=floors(x,z)
 assert.ok(levels[0]>4.2&&levels.some(h=>Math.abs(h-y)<.01))
 assert.equal(clear(x,z,y,.39),true)
 close(2-4*ray(x,2,z,0,-4,0).t,y)
 close(2-4*ray(x,2,z,0,-4,0,.114).t,y+.114)
 const ceiling=2+6*ray(x,2,z,0,6,0).t
 assert.ok(ceiling>4&&ceiling<5.1)
 // The front of the truck is solid. Both side exits pass walking players
 // and camera / projectile casts in either direction.
 assert.ok(ray(x,1.91,z,0,0,-8*sign,.13).t<.5)
 const wall=body(x,z,y)
 move(wall,0,-16*sign,60)
 assert.ok(Math.abs(wall.z-z)<3)
 const jump=body(x,z,y)
 jump.vy=12.8;jump.onFloor=false
 for(let i=0;i<138;i++){
  walk(jump,1/72)
  assert.ok(jump.y+1.79<ceiling+.007)
 }
 assert.ok(jump.onFloor);close(jump.y,y)
 for(const exitX of base.doors){
  const side=Math.sign(exitX-x)
  close(ground(exitX,z,1),.625)
  assert.equal(ray(x,2,z,side*7,0,0,.125).t,1)
  for(const hz of [30,72,120]){
   const b=body(x,z,y)
   move(b,side*5,0,Math.round(hz*1.39),1/hz)
   assert.ok((b.x-exitX)*side>1.6&&b.y<.21)
   move(b,-side*5,0,Math.round(hz*1.39),1/hz)
   close(b.x,x);close(b.y,y)
  }
 }
}
// The paired barns each contain an eighteen-step stair and a sloped route.
for(const sign of [-1,1]){
 for(const [x,z,min] of [[-25,17,4.9],[-25,18,4.9],[-23,19,5.7]]){
  const b=body(x*sign,z*sign,ground(x*sign,z*sign,2))
  move(b,5.5*sign,0,100)
  assert.ok(b.y>min&&b.onFloor)
  move(b,-5.5*sign,0,100)
  assert.ok(b.y<min-3.8)
 }
}
// Max launch impulse and lateral shove. Include both sides of all four
// door frames, roofs, steps, perimeter walls and sloping terrain.
let seed=4782,jumps=0
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<2200;i++){
 const door=i<500,base=farmBases[i%2]
 const x=door?base.doors[(i>>1)%2]:60*random()-30
 const z=door?base.threshold+1.8*random()-.9:90*random()-45
 const y=ground(x,z,3)
 if(!clear(x,z,y))continue
 const b=body(x,z,y)
 b.vy=12.8;b.onFloor=false
 const a=Math.PI*2*random()
 move(b,9*Math.sin(a),9*Math.cos(a),83)
 move(b,0,0,97)
 assert.ok(b.onFloor&&clear(b.x,b.z,b.y,.30),`landing at ${b.x},${b.y},${b.z} from ${x},${z}`)
 assert.ok(Math.abs(b.x)<32&&Math.abs(b.z)<50)
 jumps++
}
assert.ok(jumps>1300)
console.log('Farm physics verified: four exits, both barns, stairs, slopes, visibility and '+jumps+' rocket jumps.')
