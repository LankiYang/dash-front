import {sites} from './dockPlan.js'
import {living} from './rules.js'
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function deployment(round){
 const offense=round%2
 return {offense,sites,plan:sites[round%2?0:1],active:null,near:false,arming:0,disarm:0,worker:-1,point:null,playerAction:'',tasks:[]}
}
// A site contains a fixed relay. Any attacker can activate it and any
// defender can disable it. No player has to recover a dropped item.
export function useRelay(s,b){
 const q=s.bomb
 if(!q||b.dead||!b.onFloor||Math.abs(b.y)>.25)return null
 if(q.active)return b.team!==q.offense&&d(q.point,b)<2.46?q.active:null
 return b.team===q.offense?sites.find(o=>d(o,b)<o.r-.1):null
}
export function objectiveOrder(b,s,map){
 const q=s.bomb,j=b.i%5,attack=b.team===q.offense
 const objective=q.active||(b.orderUntil>s.elapsed?sites[b.orderSite]:
  attack?(j===4&&s.time>60?sites[1-sites.indexOf(q.plan)]:q.plan):sites[+(j===1||j===3)])
 const interact=!!q.active!==attack
 const x=objective.x+(interact?((j%3)-1)*.83:(j%2?1.74:-1.73))
 const z=objective.z+(b.team?-1:1)*(interact?(j%2?.33:1.37):(q.active?1.84:2.37))
 if(interact&&q.active)return map.lead(b,q.point.x,q.point.z)
 return map.lead(b,x,z)
}
export function relayTick(s,dt,input,note,roundOver,ray){
 const q=s.bomb,alive=living(s),side=q.offense,defense=1-side
 if(!alive[defense]){roundOver(!q.active&&!alive[side]?-1:side,'守方出局');return}
 if(!q.active&&!alive[side]){roundOver(defense,'攻方出局');return}
 const p=s.p,task=useRelay(s,p)
 q.near=!!task;q.playerAction=task?q.active?'拆除':'启动':''
 const available=[]
 for(const b of s.fighters){
  const site=useRelay(s,b)
  if(!site)continue
  if(q.active&&ray(b.x,b.y+.89,b.z,q.point.x-b.x,.31-b.y-.89,q.point.z-b.z).t<.98)continue
  if(!b.i&&(!input.use||input.fire||input.alt||p.reload>0||p.draw>0))continue
  if(b.i&&b.target&&d(b,b.target)<2.65&&s.time>9)continue
  available.push([b,site])
 }
 const next=available.find(([b])=>b.i===q.worker)||available[0]
 if(!next||q.worker!==next[0].i||next[1]!==q.at){
  q.disarm=q.arming=0;q.worker=next?.[0].i??-1;q.at=next?.[1]
 }
 if(!next)return
 const [b,site]=next
 if(!q.active){
  q.arming+=dt/2.25
  if(q.arming>=1-1e-8){
   q.active=site;q.point={x:b.x,z:b.z,y:0};q.arming=0;q.worker=-1
   s.time=32;b.points+=120;b.relay++;note(site.name+' 区已启动  ·  32 秒',2.6)
   for(const f of s.fighters)f.think=0
  }
 }else{
  q.disarm+=dt/3
  if(q.disarm>=1-1e-8){
   b.points+=180;b.relay++;roundOver(defense,site.name+' 区拆除成功')
  }
 }
}
export function relayTimeout(s,roundOver){
 const q=s.bomb
 roundOver(q.active?q.offense:1-q.offense,q.active?q.active.name+' 区引爆':'阻止启动')
}
