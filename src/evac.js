import {pad,runners} from './mesaPlan.js'
import {clamp} from './mesh.js'

const stand=[[0,13.42],[-2.71,14.5],[2.82,15.37],[-4.54,16.4],[4.64,16.9]]
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
export const windowLength=39
export function evacStart(s){
 return {phase:1,arrival:s.goal,pad,landed:false,board:0,blocked:false,inside:false,
  nextThink:0,near:null,revives:0,orderUntil:0,target:null,reason:''}
}
function reinforcements(b,s){
 let best=-Infinity,spot=runners[b.i-5]
 const candidates=s.elapsed<s.goal*.42?5:runners.length
 const q=s.evac
 for(let j=0;j<candidates;j++){
  const site=runners[(j+b.i+b.deaths*3)%candidates],p={x:site[0],z:site[1]}
  const d=Math.min(40,...s.fighters.filter(a=>!a.dead&&!a.team).map(a=>distance(a,p)))
  const clear=Math.min(8,...s.fighters.filter(a=>a!==b&&!a.dead&&a.team&&a.scrapper).map(a=>distance(a,p)))
  const score=Math.min(4,clear)*1.7-2*Math.abs(d-(q.landed?11:17))-Math.max(0,8-d)*19+(Math.random()-.5)*4
  if(score>best){best=score;spot=site}
 }
 return spot
}
export function evacSpawn(b,s,initial){
 const q=s.evac,[x,z]=b.team?reinforcements(b,s):stand[b.i]
 Object.assign(b,{x,z,y:0,shield:b.team?.22:1.45,inBase:false,leaving:false,dir:[0,0],yaw:b.i&&!b.team?Math.PI:0,
  helping:null,helpedBy:null,help:0,stun:0,wind:0,slashed:null})
 if(b.team){
  const brute=q.phase>=2&&b.i===7
  b.name=brute?'破岩者':'追猎机 '+(b.i-4)
  b.scrapper=true;b.brute=brute;b.weapon=2;b.delay=.61
  b.max=b.hp=(brute?438:212)+32*(q.phase-1)
 }else if(!initial)b.shield=2.3
}
export function nearbyPatient(s,b,visible){
 if(!s.evac||b.dead||b.team)return null
 const pts=s.fighters.slice(0,5).filter(o=>o.dead&&distance(b,o)<2.45&&Math.abs(b.y-o.y)<1.47&&visible(b,o))
 return pts.sort((a,c)=>distance(a,b)-distance(c,b))[0]||null
}
function aidOrders(s){
 const allies=s.fighters.slice(0,5)
 for(const b of allies)b.helping=null
 const helpers=allies.filter(b=>b.i&&!b.dead)
 for(const o of allies.filter(b=>b.dead)){
  if(!helpers.length)break
  helpers.sort((a,b)=>distance(a,o)-distance(b,o)+(a.type===3?-2:0)+(b.type===3?2:0))
  helpers.shift().helping=o
 }
}
export function evacOrder(b,s,map,visible){
 const q=s.evac
 if(b.helping&&!b.helping.dead)b.helping=null
 if(b.helping){
  if(distance(b,b.helping)<1.71&&visible(b,b.helping))return [0,0]
  return map.lead(b,b.helping.x,b.helping.z)
 }
 const target=(q.orderUntil>s.elapsed&&q.target)||(q.landed?pad:s.p)
 const i=b.i-1,dx=[-2.42,2.57,-2.18,2.22][i],dz=[-2.3,-2.1,2.58,2.37][i]
 const x=target.x+dx,z=target.z+dz
 if(Math.hypot(x-b.x,z-b.z)<1.32)return [0,0]
 // A player's formation can lie behind a crate. In that case navigate to
 // the player's side of the object and use local separation.
 if(!visible(b,{x,y:0,z})&&distance(b,target)>5)return map.lead(b,target.x,target.z)
 return map.lead(b,x,z)
}
export function runnerTick(b,s,dt,difficulty,{map,sfx,hurt,walk,visible}){
 const q=s.evac,allies=s.fighters.slice(0,5).filter(o=>!o.dead)
 if(!allies.length)return
 b.think-=dt
 if(!b.target||b.target.dead||b.think<=0){
  b.think=.17+Math.random()*.106
  let best=Infinity
  for(const o of allies){
   const d=distance(o,b)*(o===b.target?.82:1)*(o.i?1:.91)*(visible(b,o)?1:1.39)
   if(d<best){best=d;b.target=o}
  }
  const a=b.target,high=a.y>1.86&&b.y<1.6&&Math.abs(a.x)>16,k=Math.sign(a.x)
  b.dir=high?map.lead(b,18.49*k,11.06*k):map.lead(b,a.x,a.z)
  if(high&&Math.abs(b.x-18.49*k)<1.13&&k*b.z<=11.76&&k*b.z>5)b.dir=[18.49*k-b.x,1.77*-k]
 }
 const a=b.target,d=Math.max(.001,distance(a,b)),line=visible(b,a),close=line&&Math.abs(a.y-b.y)<1.42
 if(b.wind>0){
  b.wind-=dt
  if(b.wind<=0){
   const victim=b.slashed
   if(victim&&!victim.dead&&visible(b,victim)&&distance(victim,b)<(b.brute?2.61:2.27)&&Math.abs(victim.y-b.y)<1.62){
    hurt(victim,(b.brute?56:32)*difficulty,b,'矿镐冲击')
    sfx('chop',Math.min(.65,2.4/(1+distance(b,s.p))))
   }
   b.slashed=null
  }
 }
 if(b.delay<=0&&close&&d<1.94){
  b.wind=b.brute?.37:.225;b.slashed=a;b.delay=b.brute?1.28:.96;b.since=0
  if(d<2.5&&a===s.p)sfx('axe',.62)
 }
 const speed=(b.brute?4.37:4.78)+(q.phase-1)*.33
 const pace=speed*(b.wind>0?.22:1)*(b.stun>0?.71:1)*Math.pow(difficulty,.21)
 b.stun=Math.max(0,b.stun-dt)
 const targetAngle=Math.atan2(a.x-b.x,a.z-b.z)
 b.yaw+=Math.atan2(Math.sin(targetAngle-b.yaw),Math.cos(targetAngle-b.yaw))*(1-Math.exp(-18*dt))
 const [dx,dz]=b.dir,divisor=Math.max(.44,Math.hypot(dx,dz)),advance=clamp((d-1.11)*1.6,0,1)
 let vx=close?(a.x-b.x)/d*advance:dx/divisor,vz=close?(a.z-b.z)/d*advance:dz/divisor
 for(const o of s.fighters){
  if(o===b||o.dead)continue
  const l=distance(o,b)
  if(l>.001&&l<1.02){vx+=(b.x-o.x)/l*(1.02-l);vz+=(b.z-o.z)/l*(1.02-l)}
 }
 const k=pace/Math.max(1,Math.hypot(vx,vz))
 b.vx=k*vx;b.vz=k*vz
 if(b.knock>0){
  b.vx+=b.knockX*b.knock/.4;b.vz+=b.knockZ*b.knock/.4
  b.knock=Math.max(0,b.knock-dt)
 }
 const ox=b.x,oz=b.z
 walk(b,dt)
 b.moving=Math.min(1,Math.hypot(b.x-ox,b.z-oz)/dt*.22)
 b.phase+=dt*12.33*b.moving
}
export function evacTick(s,dt,input,{note,sfx,spawn,end,visible}){
 const q=s.evac,p=s.p,allies=s.fighters.slice(0,5),ready=allies.filter(a=>!a.dead)
 function finish(win,reason){
  q.reason=reason;s.score[win?0:1]=1;end()
 }
 if(!ready.length)return finish(false,'全队倒下')
 if(q.nextThink<=s.elapsed){aidOrders(s);q.nextThink=s.elapsed+.24}
 const tier=1+Math.min(2,Math.floor(s.elapsed*3/q.arrival))
 if(tier>q.phase){q.phase=tier;note(tier===2?'破岩者加入追击':'追猎机正在加速');sfx('click',.9)}
 q.near=nearbyPatient(s,p,visible)
 for(const o of allies.filter(b=>b.dead)){
  const helper=q.near===o&&input.use&&!input.fire&&!input.alt&&!p.reload?p:
   ready.find(b=>b.helping===o&&distance(b,o)<2.45&&Math.abs(o.y-b.y)<1.47&&visible(b,o))
  if(!helper){o.help=0;o.helpedBy=null;continue}
  if(o.helpedBy!==helper)o.help=0
  o.helpedBy=helper
  o.help+=dt/(helper.type===3?1.15:2.17)
  if(o.help<1-1e-8)continue
  const {x,y,z,yaw}=o
  spawn(o)
  Object.assign(o,{x,y,z,yaw,hp:Math.ceil(o.max*.6),shield:2.3})
  helper.helping=null;helper.points+=120;helper.rescues++
  q.revives++;note(o===p?helper.name+' 扶起了你':helper===p?'救援成功   +120':o.name+' 已归队')
  sfx('heal',.73)
 }
 if(!q.landed&&s.elapsed>=q.arrival-1e-7){
  q.landed=true
  note('接应机已到  ·  全队前往 H 区',3.1);sfx('heal',.87)
  for(const a of ready)a.think=0
 }
 q.inside=q.landed&&!p.dead&&distance(p,pad)<pad.r&&p.y<1.45
 q.blocked=q.landed&&s.fighters.slice(5).some(b=>!b.dead&&distance(b,pad)<pad.r&&b.y<1.7)
 if(q.inside&&!q.blocked)q.board=Math.min(1,q.board+dt/2.2)
 else if(!q.inside)q.board=Math.max(0,q.board-dt*.68)
 if(q.board>=1-1e-8){p.points+=260;finish(true,'撤离成功')}
}
