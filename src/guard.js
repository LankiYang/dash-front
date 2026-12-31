// Squad leader rotates after each round. Everyone gets a turn in a full
// five-round match. The first red captain is the local player.
export function guardStart(s){
 const j=(s.round-1)%5
 if(!j)s.blueFirst=Math.floor(Math.random()*5)
 const team=[s.fighters[j],s.fighters[5+(s.blueFirst+j)%5]]
 for(const b of s.fighters){
  const captain=b===team[b.team]
  b.weapon=captain?0:2
  if(captain)b.max=b.hp=Math.round(b.max*1.45)
 }
 return team
}
export function guardResolution(s,timeout,roundOver){
 const [a,b]=s.captains
 if(a.dead||b.dead){roundOver(a.dead&&b.dead?-1:a.dead?1:0,'王牌出局');return}
 if(!timeout)return
 const d=a.hp*b.max-b.hp*a.max
 if(d){roundOver(d>0?0:1,'王牌剩余生命比例');return}
 const n=s.fighters.reduce((total,b)=>total+(b.dead?0:b.team?-1:1),0)
 roundOver(!n?-1:n>0?0:1,'存活人数')
}
// On flat layouts the escorts split between guarding their own captain
// and hunting the opposing captain. Ramps and farm gates use their own routing.
export function escortGuard(b,s,map){
 const a=s.captains[b.team],enemy=s.captains[1-b.team]
 if(b===a)return map.lead(b,0,b.team?-3.8:3.8)
 const hold=(b.i+5-a.i)%5===1
 if(hold&&Math.hypot(b.x-a.x,b.z-a.z)<3.8)return [a.x-b.x,a.z-b.z+(a.team?2.1:-2.1)]
 const target=hold?a:enemy
 return map.lead(b,target.x,target.z)
}
