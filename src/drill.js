const marks=[[-4.1,.35],[0,-3.6],[4.1,-7.2],[-2.66,-11.3],[7.91,-4.35]]
const helpers=[[-4,5.4],[4.1,5.54],[-3.29,7.8],[4.33,7.98]]
export function trainingSpawn(b){
 const [x,z]=b.team?marks[b.i-5]:b.i?helpers[b.i-1]:[0,4.65]
 Object.assign(b,{x,z,y:0,shield:0,inBase:false,yaw:b.team?0:b.i?Math.PI:0,leaving:false,moving:0,dir:[0,0],draw:0})
 if(!b.team&&b.i)b.hp=Math.floor(b.max*.42)
}
export function drillTick(s,dt,walk){
 for(const b of s.fighters){
  if(b.dead||!b.i)continue
  if(!b.team){
   if(b.hp===b.max&&s.elapsed-b.recoverAt>4)b.hp=Math.floor(b.max*.5)
   if(b.hp!==b.max)b.recoverAt=s.elapsed
  }
  if(b.team&&b.i%2===0){
   b.vx=1.66*Math.cos(1.71*s.elapsed+b.i)
   b.moving=Math.abs(b.vx/4);b.phase+=dt*7*b.moving
  }
  b.vy=Math.min(5,b.vy)
  walk(b,dt)
 }
}
