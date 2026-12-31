import {assignment} from './rails.js'
import {farmGuide} from './farmGuide.js'
import {farmBases,insideFarmBase} from './farmPlan.js'

// Slots are offsets from the centreline of each vehicle, not generic arena
// spawn circles. The forward cross aisle has room for two independent queues.
const slots=[
 [-3.28,0,1],[3.28,0,0],[-1.9,.51,1],[1.9,.51,0],[0,-.53,1],
 [-.94,1.35,1],[.94,1.35,0],[-1.07,-1.48,1],[1.07,-1.48,0],
 [-1.17,3.29,1],[1.17,3.29,0]
]
const signOf=team=>team?-1:1
function respawn(b,state,initial,physics){
 const team=b.team,side=signOf(team),base=farmBases[team]
 const j=b.seat??b.i%5
 // The opening home cart is across the yard from door 1. In escort races
 // stage the player at door 0 and put the interceptor at the outer exit.
 const assigned=initial&&state.mode==='push'?[1,0,2,3,4][j]:(j+(initial?0:b.deaths))%5
 const exits=base.doors.map(x=>{
  if(initial)return 0
  let danger=0
  for(const other of state.fighters){
   if(other.dead||other.team===team)continue
   const range=Math.hypot(other.x-x,other.z-base.threshold)
   if(range<13)danger+=(13-range)*.62
  }
  return danger
 })
 let best=Infinity,chosen
 for(let k=0;k<slots.length;k++){
  const [dx,dz,exitIndex]=slots[k]
  const x=base.x+side*dx,z=base.threshold+side*dz
  const y=physics.ground(x,z,base.y+.15)
  if(Math.abs(y-base.y)>.05||!physics.clear(x,z,y,.39))continue
  let score=(k===assigned?0:1.5)+k*.047+exits[exitIndex]
  if(!initial)for(const a of state.fighters){
   if(a===b||a.dead)continue
   const d=Math.hypot(x-a.x,z-a.z)
   score+=Math.max(0,1.55-d)*40
  }
  if(score<best){best=score;chosen={x,y,z,exitIndex}}
 }
 const {x,y,z,exitIndex}=chosen
 const angle=initial&&!b.i&&state.mode==='push'&&!exitIndex?.545:0
 const yaw=Math.atan2(base.doors[exitIndex]-x,base.threshold-z)+angle
 Object.assign(b,{x,y,z,safeX:x,safeY:y,safeZ:z,exitIndex,leaving:!!b.i,inBase:true,
  yaw:b.i?yaw:yaw-Math.PI,shield:2.75,waypoint:0,activeRoute:null,baseWarning:0,stalled:0,detour:null})
}

// A field is shared by every bot heading to the same landmark. Walkable
// heights come from the actual collision mesh. Disconnected shed roofs and
// ledges never enter the flood from the central capture point.
function navigation({ground,clear,ray,walk}){
 const W=131,H=193,size=W*H
 const at=(x,z)=>Math.round(x*2)+65+W*(Math.round(z*2)+96)
 const px=i=>(i%W-65)*.5,pz=i=>(Math.floor(i/W)-96)*.5
 const level=new Float32Array(size).fill(-Infinity)
 for(let i=0;i<size;i++){
  const x=px(i),z=pz(i)
  if(Math.abs(x)>31||Math.abs(z)>44)continue
  const y=ground(x,z,2.7)
  if(!clear(x,z,y,.405)||insideFarmBase(x,y,z,0)||insideFarmBase(x,y,z,1))continue
  level[i]=y
 }
 const unreachable=65535
 function field(x,z){
  const cost=new Uint16Array(size).fill(unreachable),queue=new Uint16Array(size)
  let head=0,tail=1
  const seed=at(x,z)
  queue[0]=seed;cost[seed]=0
  while(head<tail){
   const i=queue[head++]
   for(const j of [i+1,i-1,i+W,i-W]){
    if(cost[j]!==unreachable||Math.abs(level[i]-level[j])>.34)continue
    queue[tail++]=j;cost[j]=cost[i]+1
   }
  }
  return {cost,x,z}
 }
 const centre=field(0,0),east=field(9,0),west=field(-9,0)
 const moving=new Map()
 function leadCart(b,state){
  const cart=assignment(b,state),d=Math.hypot(b.x-cart.x,b.z-cart.z)
  if(d<4.75){
   const j=b.i%5,side=cart.team===b.team?1:-1
   const yaw=cart.yaw+side*[.8,1.63,-1.3,-2.51,2.35][j]
   const x=cart.x+Math.sin(yaw)*1.48,z=cart.z+Math.cos(yaw)*1.48
   if(ray(b.x,b.y+.91,b.z,x-b.x,cart.y-b.y,z-b.z,.32).t>.992){
    b.detour=null;b.stalled=0
    return [x-b.x,z-b.z]
   }
  }
  return lead(b,cartField(cart))
 }
 function cartField(cart){
  const key=cart.team
  let goal=moving.get(key)
  if(!goal||Math.hypot(goal.x-cart.x,goal.z-cart.z)>.79){
   goal=field(cart.x,cart.z);moving.set(key,goal)
  }
  return goal
 }
 const approaches=[field(-3,13),field(3,-13)]
 // A strafe or air blast can move someone into a recess outside the sampled
 // grid. Probe short steps with the same capsule before committing a detour.
 function detour(b,goal){
  let dir=[0,0],best=Infinity
  for(let k=0;k<16;k++){
   const a=k*Math.PI/8,x=Math.cos(a),z=Math.sin(a)
   const probe={x:b.x,y:b.y,z:b.z,vx:x*3.6,vz:z*3.6,vy:0,onFloor:true}
   walk(probe,.42)
   const distance=Math.hypot(probe.x-b.x,probe.z-b.z)
   if(distance<.48)continue
   const root=at(probe.x,probe.z)
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const n=root+i+j*W,cost=goal.cost[n]
    if(cost===unreachable||Math.abs(level[n]-probe.y)>.5)continue
    const score=cost+3*Math.hypot(px(n)-probe.x,pz(n)-probe.z)-1.4*distance
    if(score<best){best=score;dir=[x*2,z*2]}
   }
  }
  b.stalled=0
  b.detour={until:b.clock+.36,dir}
  return dir
 }
 function lead(b,goal){
  if(b.detour&&b.detour.until>b.clock)return b.detour.dir
  const root=at(b.x,b.z)
  let dx=0,dz=0,best=Infinity
  for(let r=-5;r<=5;r++)for(let c=-5;c<=5;c++){
   const idx=root+r*W+c,cost=goal.cost[idx]
   if(cost===undefined||cost===unreachable)continue
   const x=px(idx)-b.x,z=pz(idx)-b.z,y=level[idx]-b.y
   const d=x*x+z*z
   if(d>7.2||Math.abs(y)>.8)continue
   // Use a small diagonal bias while preserving the cardinal cost gradient.
   const score=cost+.16*d+.024*Math.hypot(goal.x-px(idx),goal.z-pz(idx))
   if(score>=best)continue
   // Slightly smaller than the walk capsule. A bot pushed flush against a
   // wall still needs a free outward ray before it can rejoin the route.
   if(ray(b.x,b.y+.82,b.z,x,y,z,.273).t<.99)continue
   // Check the first step as well as the middle of a shortcut. The sight
   // ray alone can miss low shelving and the projecting feet of barn walls.
   const near=.128/Math.max(.128,Math.sqrt(d))
   if(!clear(b.x+x*near,b.z+z*near,b.y+y*near,.318))continue
   if(d>.3&&!clear(b.x+x*.25,b.z+z*.25,b.y+y*.25,.353))continue
   if(d>.6&&!clear(b.x+x*.5,b.z+z*.5,b.y+y*.5,.371))continue
   dx=x;dz=z;best=score
  }
  return b.stalled>.34||dx*dx+dz*dz<.01?detour(b,goal):[dx,dz]
 }
 function steer(b,state){
  const side=signOf(b.team),base=farmBases[b.team]
  const gate=base.doors[b.exitIndex],out=b.exitIndex?-side:side
  if(b.leaving){
   if((b.x-gate)*out<.82)return [gate+out*1.51-b.x,base.threshold-b.z]
   b.leaving=false
  }
  // A changed order cancels lingering detours. Both vehicle aisles must be
  // cleared above before joining the chosen route, even on a rapid reversal.
  if(state.mode==='push')return leadCart(b,state)
  const order=b.route??0
  if(order!==b.activeRoute){
   b.activeRoute=order;b.detour=null;b.stalled=0;b.waypoint=0
  }
  if(order===3){
   const cover=approaches[b.team]
   const x=cover.x+(b.i%5-2)*1.15,z=cover.z+side*(b.i%2?1.4:-1)
   if(Math.hypot(b.x-cover.x,b.z-cover.z)<4.2&&ray(b.x,b.y+.83,b.z,x-b.x,0,z-b.z,.33).t===1)
    return [x-b.x,z-b.z]
   return lead(b,cover)
  }
  if(order===1||order===2){
   const flank=(order===1?side:-side)>0?east:west
   if(Math.hypot(b.x-flank.x,b.z-flank.z)>2.25)return lead(b,flank)
   // The order is fulfilled. Rejoin the objective from this side.
   b.route=0;b.detour=null
  }
  if(state.mode==='zone'){
   // Once a team has secured the barn, leave its entrance open for allies
   // and send the machine gunner to cover the opposite rail approach.
   const zone=state.zone
   if(zone.owner===b.team&&zone.progress>=1&&b.type===1){
    const lane=side>0?east:west
    if(Math.hypot(b.x-lane.x,b.z-lane.z)<2.4)return [lane.x-b.x,lane.z-b.z]
    return lead(b,lane)
   }
   const i=b.i%5
   const x=side*[-2,-1,0,1,2][i],z=side*[.87,-.78,1.35,.32,-.91][i]
   if(Math.hypot(b.x,b.z)<5.1&&ray(b.x,b.y+.83,b.z,x-b.x,0,z-b.z,.35).t===1)return [x-b.x,z-b.z]
   return lead(b,centre)
  }
  // Middle rally first, then patrol the far approach without entering a truck.
  const route=[centre,approaches[1-b.team],out>0?east:west]
  const g=route[b.waypoint]
  if(Math.hypot(b.x-g.x,b.z-g.z)<2.3)b.waypoint=(b.waypoint+1)%route.length
  return lead(b,route[b.waypoint])
 }
 return {steer,guide:farmGuide({at,px,pz,W,level,centre,cartField,walk,ground})}
}

export function farmCombat(physics){
 const {steer,guide}=navigation(physics)
 function walk(b,dt){
  const x=b.x,y=b.y,z=b.z
  physics.walk(b,dt)
  if(insideFarmBase(b.x,b.y,b.z,1-b.team)){
   // Reject a crossing, including a fast air-blast shove. Rewind the cached
   // safe position too so a later void recovery cannot enter the wrong base.
   Object.assign(b,{x,y,z,safeX:x,safeY:y,safeZ:z,vx:0,vz:0})
   b.baseWarning=.65
  }else b.baseWarning=Math.max(0,b.baseWarning-dt)
  if(b.i)b.stalled=!b.target&&Math.hypot(b.x-x,b.z-z)<dt*.28?b.stalled+dt:0
  b.inBase=insideFarmBase(b.x,b.y,b.z,b.team)
 }
 return {steer,walk,guide,spawn:(b,state,initial)=>respawn(b,state,initial,physics)}
}
