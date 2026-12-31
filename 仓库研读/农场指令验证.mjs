// Run with node from the workspace. No rendering, randomness or enemies.
import {farmCombat} from '../src/farmBots.js'
import {farmPhysics} from '../src/farmPhysics.js'
const nav=farmCombat(farmPhysics())
function path(mode,route,i){
 const b={i,team:0,onFloor:true,vy:0,clock:0,deaths:0,route}
 const state={mode,fighters:[b],zone:{owner:-1,progress:0}}
 nav.spawn(b,state,true)
 b.route=route
 const series=[]
 for(let n=0;n<1350;n++){
  b.clock+=1/90
  if(n%15===0){
   const [x,z]=nav.steer(b,state),v=3.97/Math.max(1,Math.hypot(x,z))
   b.vx=x*v;b.vz=z*v
  }
  nav.walk(b,1/90)
  if(![b.x,b.y,b.z].every(Number.isFinite))throw Error('invalid position')
  series.push([b.x,b.z])
 }
 return series
}
for(const mode of ['tdm','zone'])for(const i of [1,2,3,4]){
 const four=[0,2,1,3].map(r=>path(mode,r,i))
 const max=Math.max(...four.flatMap(points=>points.map(([x,z],n)=>Math.hypot(x-four[0][n][0],z-four[0][n][1]))))
 console.log({mode,i,max,at10s:four[0][899].map(v=>+v.toFixed(3))})
}
