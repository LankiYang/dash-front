import {inMesa} from './mesaPlan.js'
import {v,clamp} from './mesh.js'
import {inDock} from './dockPlan.js'
import {inTown} from './townPlan.js'
import {sfx} from './audio.js'
import {crewEffects} from './crewEffects.js'

const flameRange=8.4,blastRange=5.2
// All spatial effects use the same obstruction test as bullets, including
// paths from each supply station to each recipient.
export function crewField({scene,world,camera,state,kits,ray,fx,restore,hurt,note,protectedTarget,siteClear}){
 const {p,fighters}=state,visual=crewEffects(scene)
 const clear=(a,b)=>ray(a.x,a.y,a.z,b.x-a.x,b.y-a.y,b.z-a.z).t>=.999
 function cone(a,d,air,shoulderMuzzle,owner=p){
  const right=v(Math.cos(p.yaw),0,-Math.sin(p.yaw))
  const up=right.clone().cross(d)
  // Converge from the posed third-person nozzle or the projected first-person
  // nozzle, while keeping the same damage cone from the eye in both modes.
  const size=1.64*Math.tan(camera.fov*Math.PI/360)
  const nozzle=shoulderMuzzle||a.clone().addScaledVector(d,.82).addScaledVector(right,size*.055*camera.aspect).addScaledVector(up,-size*.142)
  const range=air?blastRange:owner===p?(p.gear.primary.flame||flameRange):flameRange
  const reach=range*ray(a.x,a.y,a.z,d.x*range,d.y*range,d.z*range).t
  if(air){
   if(p.airCD>0)return
   p.airCD=p.gear.primary.airTime||2;p.since=0;p.kick=.028;p.delay=.28;p.burn=0
   if(clear(a,nozzle))visual.blast(nozzle,d,Math.max(.1,reach-nozzle.distanceTo(a)))
   state.lan?.send('shot',null,{air:true,w:0,pos:a.clone().addScaledVector(d,reach).toArray()})
   sfx('air',.95)
  }else{
   if(reach>.82&&clear(a,nozzle))visual.jet(nozzle,a.clone().addScaledVector(d,reach),right,ray)
   if(owner===p)sfx('flame',.55)
  }
  for(const b of fighters){
   if(b===owner||b.dead||protectedTarget(b)||(!air&&b.team===owner.team))continue
   // Project the aim line onto the target's upright body, then test the
   // closest point against a widening cone. Check each lane for cover.
   const x=b.x-a.x,z=b.z-a.z
   const h=(x*d.x+z*d.z)/Math.max(.001,d.x*d.x+d.z*d.z)
   const target=v(b.x,clamp(a.y+h*d.y,b.y+.34,b.y+1.63),b.z)
   const delta=target.clone().sub(a),along=delta.dot(d)
   const radius=.38+along*(air?.46:.2)
   if(along<=0||delta.lengthSq()>range*range||delta.lengthSq()-along*along>radius*radius||!clear(a,target))continue
   if(air){
    b.burn=0
    if(b.team===p.team)continue
    const speed=(22-1.3*along)/Math.max(.12,Math.hypot(x,z))
    if(state.lan)state.lan.send('push',b,{amount:along})
    b.knock=.4;b.knockX=x*speed;b.knockZ=z*speed
    b.onFloor=false;b.vy=Math.max(3.7,b.vy)
   }else{
    hurt(b,(12-5*along/range)*(owner===p?1:.66),owner,kits[5].name)
    if(!b.dead&&!b.heatGuard){
     if(!b.burn)b.burnTimer=.35
     b.burn=2.2;b.burnSource=owner
    }
   }
  }
 }
 function remoteFlame(b,origin,dest,air){
  const d=dest.clone().sub(origin).normalize()
  const nozzle=origin.clone().addScaledVector(d,.77)
  const right=v(-d.z,0,d.x).normalize()
  const range=air?blastRange:(b.gear.primary.flame||flameRange)
  const reach=range*ray(origin.x,origin.y,origin.z,d.x*range,d.y*range,d.z*range).t
  if(reach<.78)return
  if(air)visual.blast(nozzle,d,reach-.77)
  else visual.jet(nozzle,origin.clone().addScaledVector(d,reach),right,ray)
 }
 function placement(){
  const r=clamp(3.24+Math.min(0,p.pitch)*2,1.34,3.24)
  const x=p.x-Math.sin(p.yaw)*r,z=p.z-Math.cos(p.yaw)*r
  const height=(x,z)=>p.y+.32-ray(x,p.y+.32,z,0,-.77,0).t*.77
  const y=height(x,z)
  const site={x,y,z,ok:false,reason:''}
  const reject=reason=>{site.reason=reason;return site}
  if(!p.onFloor)return reject('请在地面部署')
  const allowed=(x,z,r)=>world.id==='farm'?siteClear(x,y,z,r):world.id==='dock'?inDock(x,z):world.id==='mesa'?inMesa(x,z):inTown(x,z)
  if(Math.abs(p.y-y)>.29||!allowed(x,z,.48))return reject('需要平整地面')
  if(ray(p.x,p.y+1.2,p.z,x-p.x,y-p.y-.67,z-p.z,.19).t<1)return reject('前方有障碍')
  for(const dx of [-.43,.43])for(const dz of [-.43,.43]){
   if(!allowed(x+dx,z+dz,.06)||Math.abs(height(x+dx,z+dz)-y)>.065)return reject('需要平整地面')
  }
  for(const b of world.blocks)if(b.top>y+.04&&b.y<y+1.08&&x>b.x0-.48&&x<b.x1+.48&&z>b.z0-.48&&z<b.z1+.48)return reject('空间不足')
  for(const b of fighters)if(!b.dead&&Math.abs(y-b.y)<1.4&&Math.hypot(b.x-x,b.z-z)<.89)return reject('位置被占用')
  for(const b of world.supplies)if(Math.abs(y-(b.y||0))<1.2&&Math.hypot(b.x-x,b.z-z)<1.15)return reject('离补给点太近')
  site.ok=true
  return site
 }
 function deploy(special=false){
  if(!special&&p.deployCD>0){note('部署冷却  '+Math.ceil(p.deployCD)+' 秒',.8);return false}
  if(!special||!state.station){
   const site=placement()
   if(!site.ok){note(site.reason,1);return false}
   state.station={x:site.x,y:site.y,z:site.z,life:p.gear.primary.station||18,pulse:0,radius:4,overclock:0}
   state.placement=null;p.deployCD=p.gear.primary.cooldown||14
  }
  if(special){
   const s=state.station
   s.life=Math.max(s.life,8);s.overclock=8;s.radius=6;s.pulse=0
  }
  sfx('heal',.81)
  note(special?'超频补给  ·  范围扩大，补给加速':'补给站已部署  ·  4 米内恢复生命和备弹',1.6)
  return true
 }
 function supply(dt){
  const s=state.station
  if(!s)return
  s.life-=dt
  if(s.life<=0){state.station=null;return}
  s.overclock=Math.max(0,s.overclock-dt);s.radius=s.overclock?6:4
  s.pulse-=dt
  if(s.pulse>0)return
  s.pulse+=s.overclock?.5:1
  const a=v(s.x,s.y+.78,s.z)
  for(const b of fighters){
   if(b.dead||b.team!==p.team)continue
   const target=v(b.x,b.y+1,b.z)
   if(a.distanceTo(target)>s.radius||!clear(a,target))continue
   const hp=restore(p,b,12)
   if(b!==p&&state.lan)state.lan.send('stock',b,{})
   let stocked=false
   if(b===p){
    stocked=p.backup[0]<p.gear.stock[0]||p.backup[1]<p.gear.stock[1]
    p.backup[0]=Math.min(p.gear.stock[0],p.backup[0]+10)
    p.backup[1]=Math.min(p.gear.stock[1],p.backup[1]+3)
   }
   if(hp||stocked)fx.tracer(a,target,s.overclock?0xffd353:0x46ffb3)
  }
 }
 function tick(dt){
  for(const b of fighters){
   if(!b.burn||b.dead)continue
   b.burn=Math.max(0,b.burn-dt);b.burnTimer-=dt
   if(b.burnTimer<=0){
    b.burnTimer+=.35
    hurt(b,4,b.burnSource||p,kits[5].name)
   }
  }
  supply(dt)
  visual.tick(dt,state)
 }
 function view(){
  state.placement=p.type===6&&p.weapon===0&&!p.dead&&!p.draw&&!p.reload&&!p.deployCD&&!state.ended?placement():null
  visual.view(state)
 }
 function reset(){
  state.station=state.placement=null
  visual.reset()
 }
 return {cone,deploy,tick,view,reset,remoteFlame}
}
