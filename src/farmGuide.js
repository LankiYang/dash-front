import {farmBases,insideFarmBase} from './farmPlan.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function farmGuide({at,px,pz,W,level,centre,cartField,walk,ground}){
 const node=i=>({x:px(i),y:level[i],z:pz(i)})
 const point=(x,z)=>({x,y:ground(x,z,2.7),z})
 const steps=[1,-1,W,-W]
 const free=i=>Number.isFinite(level[i])
 const segment=(a,b)=>{
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
  if(d<.08)return true
  const probe={x:a.x,y:a.y,z:a.z,vx:dx*5/d,vz:dz*5/d,vy:0,onFloor:true}
  walk(probe,d/5)
  return dist(probe,b)<.027&&Math.abs(probe.y-b.y)<.48
 }
 function trace(start,goal){
  const {cost}=goal
  const first=at(start.x,start.z)
  let i=-1,d=Infinity
  for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){
   const k=first+x+z*W
   if(!free(k)||cost[k]>=65535||Math.abs(start.y-level[k])>.75)continue
   const a=node(k),r=dist(a,start)+cost[k]*.025
   if(r<d&&segment(start,a)){i=k;d=r}
  }
  if(i<0)return []
  const line=[node(i)]
  // Follow the field down by one half-metre cell each step. A shallow
  // turn bias keeps the tactical path legible in wide, open yards.
  let last=0
  for(let n=0;n<300&&cost[i]>0;n++){
   let pick=null,best=Infinity
   for(const j of steps){
    const k=i+j
    if(cost[k]!==cost[i]-1||!free(k))continue
    const rank=dist(node(k),goal)+(last&&last!==j?.065:0)
    if(rank<best){pick=j;best=rank}
   }
   if(pick===null)break
   last=pick;i+=pick;line.push(node(i))
  }
  const path=[]
  for(let j=0;j<line.length;){
   const a=path.at(-1)??start
   let k=Math.min(line.length-1,j+14)
   while(k>j&&!segment(a,line[k]))k--
   if(k===j&&!segment(a,line[k]))break
   if(dist(a,line[k])>.05)path.push(line[k])
   j=k+1
  }
  return path
 }
 let cache
 return (s,choice=0)=>{
  const p=s.p
  if(p.dead||s.ended||s.intermission>0||choice===2)return null
  const team=p.team,base=farmBases[team]
  const cart=s.carts?.[choice?1-team:team],goal=cart??centre
  const short=!cart&&s.mode!=='zone'
  if((short&&!p.inBase&&p.z*(team?-1:1)<31)||dist(p,goal)<(cart?3.13:3.55))return null
  const x=p.x,y=p.y,z=p.z
  if(cache&&cache.goal===goal&&cache.choice===choice&&cache.team===team&&cache.round===s.round&&s.elapsed>=cache.now&&
   s.elapsed-cache.now<.26&&dist(cache,p)<.64&&dist(cache.route.aim,p)>.29&&Math.abs(y-cache.y)<.38&&cache.base===p.inBase)return cache.route
  const nodes=[{x,y,z}]
  // The corners of the rectangular protection volume extend beyond the
  // actual cabin. Never send a player on the ground back into the truck.
  if(insideFarmBase(x,y,z,team)&&(Math.abs(x-base.x)<5.09||y>.45&&Math.abs(z-base.threshold)<1.4)){
   const index=Math.abs(x-base.x)<.55?p.exitIndex:+(Math.abs(x-base.doors[0])>Math.abs(x-base.doors[1]))
   const gate=base.doors[index],out=Math.sign(gate-base.x)
   if(Math.abs(z-base.threshold)>.75)nodes.push(point(x,base.threshold))
   nodes.push(point(gate+out*1.52,base.threshold+(team?.77:-.77)))
  }
  const path=trace(nodes.at(-1),cart?cartField(cart):centre)
  if(!path.length&&nodes.length===1)return null
  const label=short?'出车':cart?choice?'拦截':'护送':'占点'
  let length=0
  for(const a of path){
   nodes.push(a)
   length+=dist(a,nodes.at(-2))
   if(short&&length>=12)break
  }
  const arrows=[]
  // Anchor spacing to the road ahead so the markings stay on the ground
  // as the player moves past them.
  const extent=nodes.slice(1).reduce((a,n,j)=>a+dist(nodes[j],n),0)
  let total=0,step=1.85+((extent+.13)%1.98)
  for(let j=1;j<nodes.length;j++){
   const a=nodes[j-1],b=nodes[j],d=dist(a,b)
   if(!d)continue
   const dx=(b.x-a.x)/d,dz=(b.z-a.z)/d
   while(step<=total+d&&step<15){
    const m=point(a.x+dx*(step-total),a.z+dz*(step-total))
    if(Number.isFinite(m.y))arrows.push({...m,dx,dz})
    step+=1.98
   }
   total+=d
  }
  let i=1
  while(i+1<nodes.length&&dist(p,nodes[i])<1.25&&segment(p,nodes[i+1]))i++
  const route={nodes,arrows,label,length:total,aim:nodes[i]}
  cache={route,goal,choice,team,round:s.round,now:s.elapsed,x,y,z,base:p.inBase}
  return route
 }
}
