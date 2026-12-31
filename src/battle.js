import {evacStart,evacSpawn,evacOrder,evacTick,runnerTick,nearbyPatient,windowLength} from './evac.js'
import {inMesa} from './mesaPlan.js'
import {guardStart,guardResolution,escortGuard} from './guard.js'
import {raidStart,raidTick,raidHit} from './raid.js'
import {trainingSpawn,drillTick} from './drill.js'
import {goals,settings,living,highest,outcome,arenas} from './rules.js'
import {lockers,equipped,activeFit,gearFor,mitigation,blades,sides} from './armory.js'
import {tracks,cartStart,convoyTick,convoyWinner} from './rails.js'
import {flinchAt,reloadPhase,catches} from './actionTracks.js'
import {hitVolume} from './hitVolumes.js'
import {v,PI,clamp,mix} from './mesh.js'
import {opening,depotOffset,baseZ,townTeamStarts,townTeamReturns} from './townPlan.js'
import {actor} from './actors.js'
import {deployment,useRelay,relayTick,relayTimeout,objectiveOrder} from './demolition.js'
import {inDock,dockSpawn} from './dockPlan.js'
import {physics} from './collision.js'
import {farmZone,insideFarmBase} from './farmPlan.js'
import {farmPhysics} from './farmPhysics.js'
import {farmCombat} from './farmBots.js'
import {effects} from './effects.js'
import {sfx} from './audio.js'
import {crewField} from './crewField.js'
import {roles,launchers,kits,weapons,masterySlots,hasShoulderCamera} from './loadout.js'
export {roles,launchers,kits,weapons,masterySlots}
const up=v(0,1,0)
const names=['我','北巷听雨','山河皆可平','霜刃听涛','浅笑安然','墨羽未央客','逐风客','流光旅人','云外听风','月影听涛']
export const vecLook=(yaw,pitch)=>v(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),eye=b=>v(b.x,b.y+1.59,b.z)
export function match(scene,world,camera,allowed,account){
 const fx=effects(scene)
 let map,farm,town,townBlocks,terrain
 // world is reused across rounds. Defer both navigation grids until the
 // matching scene exists, and keep a caller's saved visible() reference live.
 const ray=(...args)=>map.ray(...args),visible=(a,b)=>map.visible(a,b)
 const walk=(b,dt)=>{
  const ox=b.x,oz=b.z
  map.walk(b,dt)
  if((world.id==='dock'||world.id==='mesa')&&!state.rules.out&&!state.drill&&!state.evac){
   const sign=b.team?-1:1
   if(b.z*sign< -22.7&&Math.abs(b.x)<7.1){b.x=ox;b.z=oz;b.baseWarning=.6}
   else b.baseWarning=Math.max(0,b.baseWarning-dt)
   b.inBase=b.z*sign>22.7&&Math.abs(b.x)<7.1
  }
  if(!state.carts)return
  for(const c of state.carts){
   if(b.y>c.y+1.28||b.y<c.y-1.6)continue
   const d=(b.x-c.x)*Math.sin(c.yaw)+(b.z-c.z)*Math.cos(c.yaw)
   const u=clamp(d,-.38,.38),dx=b.x-c.x-u*Math.sin(c.yaw),dz=b.z-c.z-u*Math.cos(c.yaw)
   const m=Math.hypot(dx,dz)
   if(m>=.949)continue
   const x=b.x+(m?dx/m:Math.cos(c.yaw))*(.952-m),z=b.z+(m?dz/m:-Math.sin(c.yaw))*(.952-m)
   if(terrain.clear(x,z,b.y,.311)){b.x=x;b.z=z}
  }
 }
 function selectMap(){
  if(world.id==='farm'){
   if(!farm){
    const ground=farmPhysics()
    farm={paths:tracks(ground),...ground,...farmCombat(ground)}
   }
   map=terrain=farm
  }else{
   if(!town||townBlocks!==world.blocks){
    townBlocks=world.blocks;town=physics(townBlocks,world.id==='dock'?inDock:world.id==='mesa'?inMesa:undefined)
   }
   map=town;terrain=null
  }
 }
 const protectedTarget=b=>b.shield>0||(b.inBase&&b.baseCooldown<=0)
 function attack(b){
  if(!state.lan&&!terrain&&world.id!=='dock'&&world.id!=='mesa')return
  b.shield=0;b.baseCooldown=2.75
 }
 const siteClear=(x,y,z,r)=>!terrain||(
  terrain.clear(x,z,y,r)&&!insideFarmBase(x,y,z,1)
 )
 const fighters=names.map((name,i)=>{
  let team=+(i>=5),type=[0,2,5,3,1,0,1,3,4,6][i]
  return {name,i,team,type,skin:i?actor(scene,team,type):null}
 })
 const p=fighters[0],shots=[]
 const localActors=new Map()
 let localGunner=null
 const state={p,fighters,shots,mode:'tdm',feed:[],notes:[],points:[],score:[0,0],time:1200,elapsed:0,goal:50,ended:false,shake:0,hit:0,hurt:0,kill:0,target:null,placement:null,station:null,shoulder:false,nextClass:0,nextLauncher:0,streak:0,blind:0}
 const field=crewField({scene,world,camera,state,kits,ray,fx,restore,hurt,note,protectedTarget,siteClear})
 state.lockers=lockers(allowed);state.nextLauncher=equipped(state,0)[0];state.goals=goals()
 const primary=()=>p.gear.primary
 const frozen=()=>state.ended||state.intermission>0
 function retire(q){q.gone=true;q.o.visible=false}
 function clearShots(){
  for(const q of shots)retire(q)
  shots.length=0
 }
 function note(msg,t=2.1){state.notes.unshift({msg,life:t});state.notes.length=Math.min(4,state.notes.length)}
 function spawn(b,initial=false){
  const sign=b.team?-1:1,j=b.seat??b.i%5
  const starts=opening
  const zone=state.mode==='zone'||state.rules.out||state.mode==='knife'
  const [x,z]=terrain?[0,0]:initial&&!zone?starts[b.i]:zone&&initial&&j===0?[0,24.54*sign]:initial?[(j-2.5)*1.23*sign,24.24*sign]:[(depotOffset(sign)+(b.i?[-1.62,-.47,-2.86,-1.85,-.55][j]:0))*sign,(baseZ+(b.i?[-1.34,-1.51,.15,1.36,1.55][j]:-.44))*sign]
  Object.assign(b,{x,z,inBase:false,leaving:false,baseWarning:0,baseCooldown:0,y:!initial&&!b.i?.088:0,vx:0,vy:0,vz:0,onFloor:true,phase:0,clock:0,moving:0,dead:0,shield:initial?0:1.62,carry:1,aim:0,yaw:b.team?0:PI,since:5,delay:.72+Math.random()*.89,route:j===3?1:j===2?2:0,lane:(j-2)*.88,turn:0,think:0,target:null,burst:0,dir:[0,0],lastDamaged:-20,credit:{},healing:null,aid:0,restoredBy:null,aidTime:0,burn:0,burnTimer:0,knock:0,knockX:0,knockZ:0})
  Object.assign(b,{orderUntil:0,weapon:state.mode==='knife'?2:0,slash:null,hurtAge:Infinity,flinch:0,hurtSide:1,hurtBack:false,reloadProgress:0,reload:0,duration:0,loadPending:0})
  if(b.i)b.rounds=kits[b.type].mag
  if(!b.i){
   Object.assign(b,{impactAge:Infinity,impactPower:0,impactHead:false,impactKill:false})
   Object.assign(state,{hitPower:0,headHit:0,award:null,kill:0,victim:null})
   b.type=state.nextClass
   b.launcher=b.type===0&&state.nextLauncher===1?1:0
   const test=state.drill&&state.preview?.role===b.type?state.preview:null
   if(test&&b.type===0)b.launcher=test.items[0]
   b.gear=gearFor(b.type,test?test.items:equipped(state,b.type),b.launcher,account,test?test.fit:activeFit(state,b.type))
   b.preset=test?test.box:state.lockers[b.type].active
   const kit=primary()
   Object.assign(b,{yaw:initial?-.031:.018,pitch:-.009,reload:0,stowed:-1,ammo:[kit.mag,b.gear.side.mag],backup:b.gear.stock.slice(),delay:0,draw:initial?0:.99,heavy:false,rest:0,step:0,swayX:0,swayY:0,kick:0,air:0,boost:0,charge:0,focus:0,airCD:0,heatGuard:0,deployCD:0,zoom:0,smooth:0,spin:0,crit:0,armor:0,dash:0,bloom:0,swing:0})
   b.armor=b.gear.work.armor
   b.boost=state.mode==='knife'||state.captains?0:b.gear.work.initial
   state.hit=state.hurt=state.shake=state.streak=0;state.points.length=0
  }
  if(initial&&b.i){
   b.phase=b.i*2.7;b.moving=.81
   b.yaw+=Math.sin(b.i*2.13)*.61
   if(!zone&&b.i===5){b.yaw=.39;b.phase=4.29}
  }
  if(zone)b.route=0
  if(terrain)terrain.spawn(b,state,initial)
  if((world.id==='dock'||world.id==='mesa')){
   dockSpawn(b,initial,state)
   if(state.mode==='zone')b.route=0
   b.inBase=!state.rules.out
  }
  b.hp=b.max=b.i?[174,232,183,162,150,161,180][b.type]:primary().hp
  if(state.lan&&!b.i&&!terrain&&world.id==='town'){
   const [tx,tz,aim]=(initial?townTeamStarts:townTeamReturns)[j]
   b.x=sign*(tx+(initial?0:depotOffset(sign)));b.z=sign*tz;b.y=0
   b.yaw=(b.team?PI:0)+aim;b.shield=2.1
  }
  if(state.evac)evacSpawn(b,state,initial)
  if(state.drill){
   trainingSpawn(b)
   if(b===p)p.boost=1
  }
 }
 function refit(){
  if(!state.drill||state.ended)return
  clearShots();field.reset();spawn(p,true);note(roles[p.type]+'  ·  已重新配备')
 }
 function start(mode=state.mode){
  selectMap()
  Object.assign(state,settings(mode,world.id,state.goals),{elapsed:0,score:[0,0],ended:false,round:0,history:[],revenge:null,bounty:5,bountyReady:7})
  if(state.mode!=='drill')state.preview=null
  p.mastery=Array(masterySlots.length).fill(0)
  p.breakdown=kits.map(()=>({seconds:0,kills:0,heals:0,damage:0,deaths:0}))
  for(const b of fighters)Object.assign(b,{boss:false,scrapper:false,brute:false,rescues:0,name:names[b.i],kills:0,deaths:0,assists:0,points:0,damage:0,capture:0,heals:0,pushTime:0,relay:0,revenge:0,headshots:0,best:0})
  newRound();view(0)
 }
 function newRound(){
  clearShots();field.reset();fx.update(20)
  const {rules,mode}=state
  Object.assign(state,{round:state.round+1,intermission:0,roundStarted:state.elapsed,time:mode==='drill'?state.goal:mode==='evac'?state.goal+windowLength:rules.seconds,raid:null,
   drill:mode==='drill',captains:null,evac:mode==='evac'?evacStart(state):null,
   feed:[],notes:[],kill:0,blind:0,streak:0,
   carts:mode==='push'?cartStart(farm.paths):null,bomb:mode==='bomb'?deployment(state.round+1):null,
   zone:{...(terrain?farmZone:{x:0,y:0,z:0,r:4.6}),owner:-1,progress:0,contested:false,counts:[0,0],pay:0}})
  for(const b of fighters){
   b.beforeRound=b.points;spawn(b,true)
   if(state.lan&&b.i&&!b.netPose)b.dead=.001
  }
  if(mode==='guard')state.captains=guardStart(state)
  if(mode==='raid'){
   state.raid=raidStart(state);state.bounty=6
   state.raid.unit.name='潮汐守卫'
  }
  if(mode==='drill')for(const b of fighters.slice(5))b.name='练习靶 '+(b.i-4)
  for(const a of world.supplies){a.cd=0;a.mesh.visible=true}
 }
 function roundOver(winner,reason){
  if(frozen())return
  const a=state.score
  if(winner>=0)a[winner]++
  state.history.push({winner,reason,round:state.round})
  if(state.round>=state.goal||Math.abs(a[0]-a[1])>state.goal-state.round){end();return}
  clearShots();field.reset();state.intermission=3.2
  note(outcome(winner)+'  ·  '+reason,3.2)
  sfx('ui',.9)
 }
 function resolveRound(timeout,dt=0,input={}){
  if(state.captains)return guardResolution(state,timeout,roundOver)
  if(state.bomb)return timeout?relayTimeout(state,roundOver):relayTick(state,dt,input,note,roundOver,ray)
  if(state.carts){
   if(timeout||state.carts.some(c=>c.progress===1))roundOver(convoyWinner(state),timeout?'时间到':'抵达终点')
   return
  }
  const alive=living(state)
  if(timeout||!alive[0]||!alive[1])roundOver(highest(alive),timeout?'时间到':'歼灭')
 }
 function equip(i){
  if(p.dead||p.weapon===i||frozen()||state.mode==='knife'||state.captains&&state.captains[0]!==p||![0,1,2].includes(i))return
  p.healing=null;p.stowed=p.weapon;p.weapon=i;p.draw=1;p.reload=p.reloadProgress=0;p.delay=.255;p.since=5;p.swing=0;p.spin=0;p.bloom=0;p.zoom=p.charge=0;sfx('click')
 }
 function capacity(w){return w===0?primary().mag:p.gear.side.mag}
 function reload(){
  let w=p.weapon
  if(p.dead||frozen()||p.reload||w===2||!p.backup[w]||p.ammo[w]===capacity(w))return
  p.charge=0;p.reload=p.duration=w===0?primary().reload:p.gear.side.reload;sfx('click')
 }
 function hurt(b,amount,src,gun,head=false,selfBlast=false,contact=null){
  const self=b===src&&selfBlast
  if(frozen()||b.dead||protectedTarget(b)||(!self&&src.team===b.team))return
  if(state.lan&&src===p&&b!==p){
   state.lan.send('hit',b,{amount,gun,head})
   return
  }
  if(b.scrapper){b.stun=.21;if(src.i)amount*=.64}
  if(b.boss)amount*=src.i?.31:head?1.36:1
  if(b===p)amount*=mitigation(p.gear,gun)
  if(b.heatGuard>0)amount*=.58
  const total=Math.max(0,Math.round(amount)),block=Math.min(total,b.armor||0)
  const damage=Math.min(b.hp,total-block)
  if(!(damage+block))return
  if(block){b.armor-=block;if(b===p&&!b.armor)note('护甲耗尽',1.1)}
  b.hp-=damage;b.lastDamaged=state.elapsed
  // Bots face +Z, the player's camera faces -Z. Do not freeze expressions
  // halfway open when a steady stream of hits arrives faster than recovery.
  if((damage||block)&&b.hurtAge>.115){
   const dx=src.x-b.x,dz=src.z-b.z,angle=b.yaw+(b===p?PI:0)
   const c=Math.cos(angle),s=Math.sin(angle)
   b.hurtBack=dx*s+dz*c<0
   b.hurtSide=dx*c-dz*s<0?-1:1
   b.hurtAge=b.flinch=0
  }
  if(!self){src.damage+=damage+block;b.credit[src.i]=state.elapsed}
  if(b===p){
   state.hurt=.43;state.hitDir=Math.atan2(src.x-p.x,p.z-src.z)
   state.shake=Math.max(.026,state.shake);sfx('hurt',.59)
  }
  const fatal=b.hp<=0
  if(state.lan&&b===p)state.lan.send('loss',src,{amount:damage+block,gun,head,fatal,life:p.life})
  if(b!==p&&!self&&(contact||src===p&&gun!==kits[5].name||fatal)){
   // Use the collision point for bullets, the near side of the torso for splash and melee.
   const dir=contact?.dir||v(b.x-src.x,b.y-src.y,b.z-src.z).normalize()
   const at=contact?.pos||v(b.x,b.y+1.2,b.z).addScaledVector(dir,-.25)
   fx.impact(at,dir,fatal?(head?'headkill':'kill'):head?'head':'body',
    clamp(.49+damage*.006,.52,1.34)*(src===p?1:.61))
  }
  if(src===p&&!self)feedback(b,damage,block,gun,head,fatal)
  if(b.hp>0)return
  b.dead=state.drill?1.55:b.scrapper?2.88-state.evac.phase*.38:4;b.burn=b.reload=b.reloadProgress=b.loadPending=0;b.deaths++;b.killer=src;const display=src===p&&gun===kits[p.type].name?primary().name:gun
  b.deathGun=display
  if(!self){
   src.kills++;src.points+=100
   if(!state.lan&&(state.mode==='tdm'||state.mode==='knife'))state.score[src.team]++
  }
  for(const q of shots)if(!q.gone){
   if(q.owner===b&&!q.triggered)retire(q)
   else if(q.attached===b)q.attached=null
  }
  if(!self)for(let [key,last] of Object.entries(b.credit))if(src.i!==+key&&state.elapsed-last<6){
   fighters[key].assists++;fighters[key].points+=35
   if(+key===0)note('助攻  +35')
  }
  if(!self&&src.restoredBy&&src.aidTime>state.elapsed-4&&src.restoredBy!==src){
   const helper=src.restoredBy
   if(!(b.credit[helper.i]>state.elapsed-6)){
    helper.assists++;helper.points+=35
    if(helper===p)note('治疗助攻  +35')
   }
  }
  state.feed.unshift({src,b,gun:display,head,life:4.7});state.feed.length=Math.min(4,state.feed.length)
  if(src===p&&!self)medals(b,gun,head)
  if(b===p){p.breakdown[p.type].deaths++;if(!self&&!state.evac&&!state.raid&&!state.drill)state.revenge=src.i}
  if(b===p){state.hurt=state.hit=state.headHit=state.streak=0;state.award=null;p.boost*=.5;state.kill=0;p.reload=p.swing=p.spin=p.dash=p.crit=p.charge=p.focus=p.heatGuard=0;p.healing=null;state.station=state.placement=null}
  if(state.drill&&!self)state.score[src.team]++
  if(!state.lan&&!state.rules.rounds&&!state.drill&&state.score[src.team]>=state.goal)end()
 }
 function feedback(b,damage,block,gun,head,fatal){
   p.breakdown[p.type].damage+=damage+block
   const slot=gun===launchers[1].name?0:gun===sides[1].name?3:gun===blades[1].name?4:masterySlots.indexOf(gun)
   if(slot!==-1)p.mastery[slot]+=damage
   // One rising number per target for a burst of fire or a shotgun blast.
   const recent=state.points.find(q=>q.target===b.i&&q.gun===gun&&q.life>.38)
   if(recent){recent.num+=damage;recent.head||=head;recent.pos.copy(eye(b));recent.life=.65}
   else state.points.push({pos:eye(b),num:damage,life:.65,head,target:b.i,gun})
   const power=clamp(.24+damage*.004+(head?.21:0)+(fatal?.22:0),.24,1)
   // Keep the stronger impact when several pellets or victims arrive in one tick.
   if(p.impactAge>.042||power>=p.impactPower){
    p.impactAge=0;p.impactPower=power;p.impactHead=head;p.impactKill=fatal
   }
   state.hitPower=state.hit>.145?Math.max(power,state.hitPower):power
   state.hit=.19
   if(head)state.headHit=.19
   if(!fatal)sfx(head?'head':'hit',.48+.47*power)
   if(head)p.crit=.34
   p.boost=Math.min(1,p.boost+damage*.0012)
  }
 function medals(b,gun,head){
   p.breakdown[p.type].kills++
   if(head)p.headshots++
   const revenge=state.revenge===b.i
   if(revenge){state.revenge=null;p.revenge++;p.points+=50;note('复仇  +50',1.2)}
   const prior=state.award,now=state.elapsed
   const same=prior&&now-prior.wave<=.19
   const chain=prior&&now-prior.time<=3.5?prior.chain+1:1
   state.kill=1.31;state.streak++;state.victim=b
   p.best=Math.max(p.best,state.streak)
   state.award={revenge:revenge||!!(same&&prior.revenge),head:head||!!(same&&prior.head),gun,victim:b,streak:state.streak,chain,
    count:same?prior.count+1:1,time:now,wave:same?prior.wave:now}
   sfx('kill',1,0,state.award)
   if(!state.lan&&!state.rules.rounds&&!state.evac&&!state.raid&&!state.drill&&now>=state.bountyReady&&b.i===state.bounty&&!revenge&&!state.revenge){
    p.points+=150;note('赏金目标已击败  +150')
    state.bounty=5+(b.i-4)%5;state.bountyReady=now+4
   }
  }
 // Only the victim decides whether a hit was absorbed by armour or a
 // spawn shield. Score feedback uses the confirmed loss from that machine.
 function confirmed(src,b,damage,gun,head,fatal){
  if(src===p&&b!==p){
   feedback(b,damage,0,gun,head,fatal)
   const d=eye(b).sub(eye(p)).normalize()
   fx.impact(eye(b).addScaledVector(d,-.23),d,fatal?(head?'headkill':'kill'):head?'head':'body',.85)
   if(fatal)medals(b,gun,head)
  }
  if(fatal){state.feed.unshift({src,b,gun,head,life:4.7});state.feed.length=Math.min(state.feed.length,4)}
 }
 function end(){
  if(state.ended)return
  state.ended=true;clearShots();field.reset();sfx('win')
 }
 function onPoint(b){
  return !b.dead&&b.y<state.zone.y+1.8&&distance(b,state.zone)<=state.zone.r
 }
 function zoneTick(dt){
  const z=state.zone,c=z.counts
  c[0]=c[1]=0
  for(const b of fighters)if(onPoint(b))c[b.team]++
  z.contested=c[0]>0&&c[1]>0
  if(z.contested||(!c[0]&&!c[1]&&z.progress<1))return
  const team=c[0]>0?0:c[1]>0?1:z.owner
  // Complete control lasts until challenged. Vacating a partial capture freezes it.
  // Extra teammates help secure a cleared point, with diminishing returns.
  const gain=dt/3*(1+Math.min(2,Math.max(0,c[team]-1))*.48)
  if(z.owner!==team&&z.progress>0){
   z.pay=0
   z.progress-=gain
   if(z.progress<1e-8){z.progress=0;z.owner=-1;note(arenas[world.id].spot+'已回到中立',1.4)}
   return
  }
  z.owner=team
  if(z.progress<1){
   z.progress+=gain
   if(z.progress>1-1e-8){
    z.progress=1;note((team?'蓝队':'红队')+'占领'+arenas[world.id].spot,1.7)
   }
   return
  }
  z.pay+=dt
  if(z.pay<1-1e-8)return
  z.pay=Math.max(0,z.pay-1)
  for(const b of fighters)if(b.team===team&&onPoint(b)){
   b.capture++;b.points+=10
  }
  if(++state.score[team]>=state.goal)end()
 }
 function intersect(a,d,source,r=0){
  const wall=ray(a.x,a.y,a.z,d.x,d.y,d.z,r)
  let target=null,t=wall.t,head=false
  for(const b of fighters){
   if(b.team===source.team||b.dead)continue
   const hit=b.boss?raidHit(a,d,b,r,t):hitVolume(a,d,b,r,t)
   if(hit){target=b;t=hit.t;head=hit.head}
  }
  return {target,t,head,wall:wall.hit,pos:a.clone().addScaledVector(d,t)}
 }
 // Only fired rounds can mark a surface. Camera and muzzle-clearance tests use intersect directly.
 function trace(a,d,source,r=0,force=1){
  const contact=intersect(a,d,source,r)
  contact.dir=d
  if(!contact.target&&contact.t<1&&force>0){
   const point=contact.pos,range=distance(p,point)
   if(range<40)fx.impact(point,d,'wall',force*(source===p?1:.5))
   if(source===p&&range<26)sfx('ricochet',.43*force/(1+range*.09),
    ((point.x-p.x)*Math.cos(p.yaw)-(point.z-p.z)*Math.sin(p.yaw))/(range+.1))
  }
  return contact
 }
 function launch(a,d,special=false,owner=p){
  const remote=owner===p&&p.launcher===1&&!special
  if(remote){
   const live=shots.filter(q=>!q.gone&&q.owner===p&&q.remote)
   if(live.length>=6)explode(live[0])
   if(state.ended||owner.dead)return
  }
  const dir=d.clone().normalize(),origin=a.clone(),o=fx.rocket(dir,special)
  const vel=dir.clone().multiplyScalar(owner!==p?23:special?36:remote?29:33)
  let offset=null
  if(owner===p){
   // Sweep the muzzle reach too, so firing into a nearby wall cannot skip it.
   if(intersect(a,dir.clone().multiplyScalar(.22),owner,.074).t===1)origin.addScaledVector(dir,.22)
   const right=v(Math.cos(p.yaw),0,-Math.sin(p.yaw))
   offset=right.clone().multiplyScalar(.21).addScaledVector(right.cross(dir),-.118)
   if(state.shoulder&&localGunner){
    const visual=localGunner.muzzle().sub(origin)
    if(visual.length()<1.8&&ray(origin.x,origin.y,origin.z,visual.x,visual.y,visual.z,.055).t===1)offset=visual
   }
  }
  const q={a:origin,dir,vel,o,owner,offset,special,remote,age:0,trail:0,stuck:false,attached:null,
   gun:special?kits[0].special:remote?launchers[1].name:launchers[0].name,fuse:remote?30:3}
  shots.push(q)
  fx.flight(q)
 }
 function explode(q,hit=q.attached){
  if(q.gone||state.ended)return
  retire(q)
  const {owner,a,gun}=q,k=owner!==p?.77:q.special?1.6:1
  fx.explode(a,q.special)
  if(owner===p)state.lan?.send('boom',null,{pos:a.toArray(),special:q.special})
  const dist=distance(a,p)
  sfx('boom',Math.min(1.02,12/(dist+2)),(a.x-p.x)/(dist+1))
  state.shake=Math.max(state.shake,Math.max(0,1-dist/17)*(owner===p?.069:.029)*k)
  for(const b of fighters){
   if(b.dead||protectedTarget(b)||b.team===owner.team)continue
   const d=v(b.x-a.x,b.y+.92-a.y,b.z-a.z),len=d.length()
   if(hit!==b&&(len>4.12*k||ray(a.x,a.y,a.z,d.x,d.y,d.z).t<.98))continue
   const damage=hit===b?149:122*Math.max(.17,1-len/(4.94*k))
   hurt(b,damage*(owner===p?k:.4),owner,gun)
   if(!b.dead&&d.y>.35&&len<2.7){
    b.vy=Math.max(b.vy,(1-len/2.7)*6.3*k)
    b.onFloor=false
   }
  }
  // Damage the shooter last so a close-range trade still credits the enemy hit.
  if(owner.dead||protectedTarget(owner)||state.ended)return
  const d=v(owner.x-a.x,owner.y+.92-a.y,owner.z-a.z),len=d.length()
  const force=1-len/(q.special?4.4:3.8)
  if(force<=0||ray(a.x,a.y,a.z,d.x,d.y,d.z).t<.98)return
  hurt(owner,force*(owner!==p?20:q.special?76:52),owner,gun,false,true)
  if(owner.dead||force<.12)return
  const thrust=(q.special?1.19:1)*force/Math.max(.3,len)
  owner.vx+=d.x*thrust*8;owner.vz+=d.z*thrust*8
  if(d.y>0){
   // A jump just before impact combines with the blast. Cap chained impulses.
   owner.vy=Math.min(12.8,Math.max(0,owner.vy)*.72+d.y*thrust*12)
   owner.onFloor=false
  }
 }
 function roundsTick(dt){
  for(let i=shots.length-1;i>=0&&!state.ended;i--){
   const q=shots[i]
   if(q.gone)continue
   q.age+=dt
   if(q.attached){
    const b=q.attached
    if(b.dead)q.attached=null
    else q.a.copy(q.local).applyAxisAngle(up,b.yaw).add(b)
   }
   if(q.age>=q.fuse-1e-8){explode(q);continue}
   if(!q.stuck){
    const step=q.vel.clone().multiplyScalar(dt),res=intersect(q.a,step,q.owner,.074)
    q.a.addScaledVector(step,Math.max(0,res.t-.002))
    if(res.target||res.t<1){
     if(!q.remote){explode(q,res.target);continue}
     if(!res.target)fx.impact(res.pos,step,'wall',.84)
     q.vel.set(0,0,0);q.stuck=true;q.attached=res.target
     if(q.attached)q.local=q.a.clone().sub(q.attached).applyAxisAngle(up,-q.attached.yaw)
     sfx('click',.24)
    }
   }
   fx.flight(q)
  }
  for(let i=shots.length-1;i>=0;i--)if(shots[i].gone)shots.splice(i,1)
 }
 function restore(b,e,amount){
  if(state.ended)return 0
  const n=Math.min(e.max-e.hp,amount)
  if(n<=0)return 0
  if(b===p&&e!==p)state.lan?.send('assist',e,{amount:n})
  if(b===p)p.breakdown[p.type].heals+=n
  const old=b.heals
  b.heals+=n;e.hp+=n;b.points+=5*(Math.floor(b.heals/20)-Math.floor(old/20))
  if(e!==b){
   e.restoredBy=b;e.aidTime=state.elapsed
   if(b===p)p.boost=Math.min(1,p.boost+n*.0023)
  }
  return n
 }
 function aid(b,dt){
  let target=null,best=0
  const d=b===p?vecLook(p.yaw,p.pitch):null
  for(const e of fighters){
   if(e===b||e.team!==b.team||e.dead||e.hp>=e.max||!visible(b,e))continue
   let range=distance(b,e)
   if(range>(d?15:9))continue
   const align=d?d.dot(v(e.x-b.x,e.y-b.y-.33,e.z-b.z).normalize()):1
   if(align<(e===b.healing?.77:.92))continue
   const q=(1-e.hp/e.max)*.9+align*2.2-.012*range+(e===b.healing?.48:0)
   if(q>best){target=e;best=q}
  }
  if(b===p&&target&&!b.healing)sfx('click',.4)
  b.healing=target
  if(!target)return false
  b.aid-=dt
  if(b.aid<=0){
   const origin=d?(state.shoulder?localGunner.muzzle():eye(b).add(v(.19,-.17,-.38).applyAxisAngle(up,b.yaw))):b.skin.muzzle()
   fx.tracer(origin,v(target.x,target.y+1.08,target.z),0x38ffbf)
   restore(b,target,d?(primary().heal||3):2)
   b.aid=.06
  }
  return true
 }
 function special(){
  if(p.dead||frozen()||state.mode==='knife'||state.captains||nearbyPatient(state,p,visible)||useRelay(state,p))return
  if(p.boost<1){note(kits[p.type].special+'充能  '+Math.floor(p.boost*100)+'%',1.1);return}
  if(p.type===4){
   p.focus=6;note('鹰眼  ·  6 秒内开镜蓄力加倍',1.6);sfx('heal')
  }else if(p.type===5){
   p.heatGuard=6;p.burn=0;note('耐热装甲  ·  免燃，减伤 42%',1.6);sfx('heal')
  }else if(p.type===6){
   if(!field.deploy(true))return
  }else if(p.type===3){
   let sum=0
   for(const e of fighters)if(e.team===p.team&&!e.dead&&distance(p,e)<9&&(e===p||visible(p,e))){
    const n=restore(p,e,72);sum+=n
    if(n)fx.tracer(eye(p).add(v(0,-.32,0)),v(e.x,e.y+1,e.z),0x37ffb0)
   }
   if(!sum){note('附近没有受伤的友军',1.25);return}
   note('急救波  +'+sum+' 生命',1.4);sfx('heal')
  }else if(p.type===1){
   if(p.armor===110){note('护甲已满',1.1);return}
   p.armor=110;note('应急护甲  ·  可吸收 110 点伤害');sfx('heal')
  }else if(p.type===2){
   p.dash=6;note('疾行  ·  移速提高 35%',1.3);sfx('heal')
  }else{
   attack(p);launch(eye(p),vecLook(p.yaw,p.pitch),true);sfx('shot')
   state.lan?.send('shot',null,{w:0,pos:eye(p).toArray()})
  }
  p.boost=0
 }
 function fire(alt=false){
  if(p.dead||frozen())return
  const w=p.weapon
  if(alt&&w!==2){
   if(!w&&!p.type){
    // Trigger the whole volley together, even if its first blast kills the owner.
    const volley=shots.filter(q=>!q.gone&&q.owner===p)
    if(volley.length)attack(p)
    for(const q of volley)q.triggered=true
    for(const q of volley)explode(q)
   }else if(!w&&!p.draw&&!p.reload){
    if(p.type===5&&!p.airCD)attack(p)
    if(p.type===5)field.cone(eye(p),vecLook(p.yaw,p.pitch),true,state.shoulder?localGunner.muzzle():null)
    if(p.type===6)field.deploy()
   }
   return
  }
  if(p.delay>0||p.reload>0||p.healing&&p.type===3&&w===0)return
  if(w!==2&&p.ammo[w]<=0){
   if(p.backup[w])reload()
   else{equip(w===0&&(p.ammo[1]||p.backup[1])?1:2);note('弹药耗尽 · 已切换武器')}
   return
  }
  if(w===0&&p.type===1&&p.spin<1)return
  attack(p);p.since=0;p.heavy=alt
  if(state.lan){
   const d=vecLook(p.yaw,p.pitch).multiplyScalar(w===2?2.51:59)
   state.lan.send('shot',null,{w,pos:intersect(eye(p),d,p).pos.toArray()})
  }
  if(w===2){const k=Number(alt);p.swing=p.gear.blade.wind[k];p.delay=p.gear.blade.delay[k];sfx('axe');return}
  p.ammo[w]--
  const d=vecLook(p.yaw,p.pitch),a=eye(p)
  if(w===0&&p.type===0){
   p.kick=.017;p.delay=.53;launch(a,d);sfx('shot')
   return
  }
  const shoulderMuzzle=w===0&&state.shoulder?localGunner.muzzle():null
  const muzzle=shoulderMuzzle||a.clone().add(v(.19,-.16,-.18).applyAxisAngle(v(0,1,0),p.yaw))
  if(w===0&&p.type===4){
   // No random deviation while scoped, including when walking.
   if(p.zoom<.5){
    const spread=.017+.014*p.moving
    d.add(v(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2*spread)).normalize()
   }
   const r=trace(a,d.multiplyScalar(96),p)
   const power=primary().charge?72+76*p.charge:84+96*p.charge
   p.charge=0;p.delay=primary().period||1.12;p.kick=.048
   fx.tracer(muzzle,r.pos,0xacf4ff);sfx('sniper')
   if(r.target)hurt(r.target,power*(r.head?1.75:1),p,kits[4].name,r.head,false,r)
   return
  }
  if(w===0&&p.type===5){
   p.delay=.075;p.kick=.002
   field.cone(a,d,false,shoulderMuzzle)
   return
  }
  if(w===0&&p.type===6){
   p.delay=.147;p.kick=.012
   const r=trace(a,d.multiplyScalar(48),p,.027)
   fx.shot(muzzle,r.pos);sfx('rivet')
   if(r.target)hurt(r.target,(primary().damage||27)*(r.head?1.65:1)*clamp(1.25-r.t,.56,1),p,kits[6].name,r.head,false,r)
   return
  }
  if(w===0&&p.type===3){
   p.delay=.64;p.kick=.023
   const r=trace(a,d.multiplyScalar(58),p,.048)
   fx.tracer(muzzle,r.pos,0x6affea);sfx('bow')
   if(r.target)hurt(r.target,primary().damage?(r.head?111:primary().damage):r.head?131:89,p,kits[3].name,r.head,false,r)
   return
  }
  if(w===0){
   const heavy=p.type===1
   const spread=heavy?.012+.018*p.bloom+.012*p.moving:(p.bloom*.016+p.moving*.009)*(1-.73*p.zoom)
   const dir=d.add(v(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2*spread)).normalize()
   const r=trace(a,dir.multiplyScalar(primary().reach||66),p)
   p.delay=primary().period||(heavy?.076:.116)
   p.kick=heavy?.006:.009-.004*p.zoom
   p.bloom=Math.min(1,p.bloom+(heavy?.25:.32))
   fx.shot(muzzle,r.pos);sfx(heavy?'rotary':'rifle',heavy?.81:1)
   if(r.target){
    const base=primary().damage||(heavy?16:30)
    hurt(r.target,base*(r.head?1.8:1)*clamp(1.17-r.t*.53,.68,1),p,kits[p.type].name,r.head,false,r)
   }
  }else{
   if(p.gear.slots[1]){
    const spread=(.003+.012*p.moving+.008*p.bloom)*(1-.9*p.zoom)
    const dir=d.add(v(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2*spread)).normalize()
    p.delay=p.gear.side.delay;p.kick=.022-.007*p.zoom;p.bloom=Math.min(1,p.bloom+.42)
    const r=trace(a,dir.multiplyScalar(57),p)
    fx.shot(muzzle,r.pos);sfx('pistol',.94)
    if(r.target)hurt(r.target,(r.head?82:42)*clamp(1.24-r.t*.76,.55,1),p,p.gear.side.name,r.head,false,r)
    return
   }
   p.kick=.037;p.delay=p.gear.side.delay;sfx('spas')
   const impacts=new Map()
   for(let j=0;j<12;j++){
    let dir=d.clone().add(v(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.139)).normalize()
    const r=trace(a,dir.multiplyScalar(47),p,0,j<5?.49:0)
    if(r.target){
     const total=impacts.get(r.target)||{damage:0,head:false,contact:r}
     total.damage+=Math.round((r.head?29:18)*clamp(1-r.t,.42,1))
     if(r.head)total.contact=r;total.head||=r.head;impacts.set(r.target,total)
    }
    if(j<6)fx.shot(muzzle,r.pos)
   }
   for(const [b,q] of impacts)hurt(b,q.damage,p,weapons[1],q.head,false,q.contact)
  }
 }
 function player(dt,input){
  const w=p.weapon
  p.kick*=Math.exp(-13*dt);p.draw=Math.max(0,p.draw-dt*4.3);p.swayX*=Math.exp(-17*dt);p.swayY*=Math.exp(-17*dt)
  p.breakdown[p.type].seconds+=dt
  p.boost=state.mode==='knife'||state.captains?0:Math.min(1,p.boost+dt*(state.drill?.345:.026)*p.gear.work.regen)
  if(state.drill)p.backup=p.gear.stock.slice()
  p.crit=Math.max(0,p.crit-dt);p.dash=Math.max(0,p.dash-dt)
  p.bloom=Math.max(0,p.bloom-dt*1.8)
  p.focus=Math.max(0,p.focus-dt);p.heatGuard=Math.max(0,p.heatGuard-dt)
  p.airCD=Math.max(0,p.airCD-dt);p.deployCD=Math.max(0,p.deployCD-dt)
  const scoped=p.type===4&&w===0&&p.zoom>.5&&!p.draw&&!p.reload
  p.charge=scoped&&p.delay<=0&&p.ammo[0]>0?Math.min(1,p.charge+dt*(p.focus?2:1)/(primary().charge||1.2)):0
  const spin=w===0&&p.type===1&&!p.reload&&p.ammo[0]>0&&(input.fire||input.alt)
  if(spin&&p.spin===0)sfx('spin',.7)
  p.spin=clamp(p.spin+dt*(spin?1/(primary().spinTime||.45):-1/.68),0,1)
  if(p.reload>0){
   // Play each latch on the same normalized phase as its moving part.
   const cues=w===1?[.666,.925]:catches[p.type]
   for(const cue of cues){
    const remaining=(1-cue)*p.duration
    if(p.reload>remaining&&p.reload-dt<=remaining)sfx('click',cue<.4?.36:.61)
   }
   p.reload=Math.max(0,p.reload-dt)
   if(!p.reload){
    const n=Math.min(p.backup[w],capacity(w)-p.ammo[w])
    p.ammo[w]+=n;p.backup[w]-=n
   }
  }else if(w!==2&&p.ammo[w]===0&&p.since>=.287)reload()
  if(p.swing>0){
   p.swing-=dt
   if(p.swing<=0){
    let nearby=fighters.filter(b=>b.team!==p.team&&!b.dead&&distance(b,p)<p.gear.blade.range[+p.heavy]&&visible(p,b))
    for(let b of nearby){
     const aim=v(b.x-p.x,b.y-p.y-.43,b.z-p.z).normalize()
     if(aim.dot(vecLook(p.yaw,p.pitch))>.56){
      if(!protectedTarget(b))sfx('chop',p.heavy?1:.72)
      hurt(b,p.gear.blade.damage[+p.heavy],p,p.gear.blade.name)
     }
    }
   }
  }
  let forward=input.forward,right=input.right,n=Math.max(1,Math.hypot(forward,right))
  let run=primary().speed*(w===2?1.16:1)*(p.dash>0?1.35:1)*(1-.32*p.spin)*(scoped?.55:1)/n,cos=Math.cos(p.yaw),sin=Math.sin(p.yaw),gain=1-Math.exp(-(p.onFloor?21:6.8)*dt)
  p.vx=mix(p.vx,(right*cos-forward*sin)*run,gain)
  p.vz=mix(p.vz,(-forward*cos-right*sin)*run,gain)
  if(p.knock>0){
   p.vx+=p.knockX*p.knock/.4;p.vz+=p.knockZ*p.knock/.4
   p.knock=Math.max(0,p.knock-dt)
  }
  if(input.jump&&p.onFloor){p.onFloor=false;p.vy=6.42;sfx('step')}
  const lastY=p.y,grounded=p.onFloor,blocked=p.baseWarning
  walk(p,dt)
  if(!blocked&&p.baseWarning)note(terrain?'敌方复活车禁止进入':'敌方基地禁止进入',1.2)
  if(grounded&&p.onFloor)p.smooth=clamp(p.smooth+lastY-p.y,-.23,.23)
  if(!grounded&&p.onFloor)p.smooth=-.087
  p.smooth*=Math.exp(-17*dt)
  p.moving=(p.onFloor?1:.15)*Math.min(1,Math.hypot(p.vx,p.vz)/5)
  p.phase+=dt*10.8*p.moving
  if(p.phase>p.step+PI){p.step=p.phase;sfx('step',.5)}
  if(p.type===3&&w===0&&input.alt&&!p.reload)aid(p,dt)
  else p.healing=null
  if(input.fire)fire()
  if(input.alt&&w===2)fire(true)
  for(let s of world.supplies)if(s.cd<=0&&distance(p,s)<1.15&&Math.abs(p.y-(s.y||0))<1.1){
   if(s.type==='heal'&&p.hp<p.max){note('生命恢复  +'+(p.max-p.hp));p.hp=p.max}
   else if(s.type==='ammo'&&state.mode!=='knife'&&p.backup.some((v,j)=>v<p.gear.stock[j])){p.backup=p.gear.stock.slice();note('备弹已补满')}
   else continue
   s.cd=10;sfx('heal')
  }
 }
 function botFire(b,e,dist,difficulty){
  attack(b);b.since=0;b.carry=0;b.burst++
  if(!--b.rounds)b.loadPending=.287
  b.skin(b)
  const muzzle=b.skin.muzzle(),chest=v(b.x,b.y+1.23,b.z)
  const reach=muzzle.clone().sub(chest)
  // Do not spawn a round on the other side of a wall or beyond a point-blank target.
  const origin=dist<1.85||ray(chest.x,chest.y,chest.z,reach.x,reach.y,reach.z,.077).t<1?chest:muzzle
  const error=(.34+dist*.027)/(b.team?difficulty:1)
  const noise=()=>error*(Math.random()*2-1)
  const target=v(e.x+noise(),e.y+1.16+noise()*.71,e.z+noise())
  const volume=Math.min(.38,2.3/(distance(b,p)+1))
  const pan=((b.x-p.x)*Math.cos(p.yaw)-(b.z-p.z)*Math.sin(p.yaw))/(distance(b,p)+1)
  if(b.type===0){
   const t=origin.distanceTo(target)/23
   target.x+=e.vx*t*.52;target.z+=e.vz*t*.52
   target.y-=.65
   launch(origin,target.sub(origin).normalize(),false,b)
   b.delay=.95+Math.random()*.44+(b.burst%4===0?.68:0)
   sfx('shot',volume,pan)
  }else if(b.type===4){
   const r=trace(origin,target.sub(origin).normalize().multiplyScalar(65),b)
   fx.tracer(muzzle,r.pos,0xacf4ff)
   if(r.target)hurt(r.target,r.head?102:62,b,kits[4].name,r.head,false,r)
   b.delay=1.56+Math.random()*.44;sfx('sniper',volume,pan)
  }else if(b.type===5){
   field.cone(origin,target.sub(origin).normalize(),false,muzzle,b)
   b.delay=.106
  }else if(b.type===6){
   const r=trace(origin,target.sub(origin).normalize().multiplyScalar(48),b,.027)
   fx.shot(muzzle,r.pos)
   if(r.target)hurt(r.target,r.head?27:17,b,kits[6].name,r.head,false,r)
   b.delay=b.burst%5?.176:.85;sfx('rivet',volume,pan)
  }else if(b.type===3){
   const r=trace(origin,target.sub(origin).normalize().multiplyScalar(46),b,.045)
   fx.tracer(muzzle,r.pos,0x6affea)
   if(r.target)hurt(r.target,r.head?51:36,b,kits[3].name,r.head,false,r)
   b.delay=.82+Math.random()*.22;sfx('bow',volume,pan)
  }else{
   const heavy=b.type===1
   const r=trace(origin,target.sub(origin).normalize().multiplyScalar(45),b)
   fx.shot(muzzle,r.pos)
   if(r.target)hurt(r.target,(heavy?13:20)*(r.head?1.38:1)*(r.target===p?.86:1),b,kits[b.type].name,r.head,false,r)
   b.delay=b.burst%(heavy?7:4)===0?.85+Math.random()*.43:heavy?.106:.177
   sfx(heavy?'rotary':'rifle',volume,pan)
  }
 }
 function bot(b,dt,difficulty){
  if(b.loadPending>0){
   b.loadPending=Math.max(0,b.loadPending-dt)
   if(!b.loadPending)b.reload=b.duration=kits[b.type].reload
  }else if(b.reload>0){
   b.reload=Math.max(0,b.reload-dt)
   if(!b.reload)b.rounds=kits[b.type].mag
  }
  b.think-=dt
  const zone=state.mode==='zone'&&b.route===0,knife=b.weapon===2
  const escort=!!state.carts||!!state.bomb||!!state.evac
  if(knife&&b.slash){
   const {enemy,kind,tool}=b.slash
   if((b.slash.time-=dt)<=0){
    b.slash=null
    if(enemy&&!enemy.dead&&distance(b,enemy)<tool.range[kind]&&visible(b,enemy)){
     const amount=tool.damage[kind]*(b.team?clamp(.46*difficulty,.32,.68):.49)
     hurt(enemy,amount,b,tool.name);sfx('chop',Math.min(.45,2/(distance(b,p)+1)))
    }
   }
  }
  const z=state.zone
  if(b.think<=0){
   b.think=.139+Math.random()*.08
   let best=null,min=knife||state.rules.out?100:b.type===4?44:31
   for(let e of fighters){
    if(b.leaving||e.dead||e.team===b.team||protectedTarget(e))continue
    let d=distance(b,e)*(e===b.target?.78:1)*(zone&&onPoint(e)?.76:1)
    if(d<min&&visible(b,e)){best=e;min=d}
   }
   if(!knife&&!b.target&&best)b.delay=Math.max(b.delay,(b.type===1?.55:b.type===4?.88:.32)+Math.random()*.37)
   b.target=best;b.dir=state.evac?evacOrder(b,state,map,visible):state.bomb?objectiveOrder(b,state,map):map.steer(b,state)
   if(state.captains&&!terrain)b.dir=escortGuard(b,state,map)
   if(state.mode==='wipe'&&!best&&!terrain&&state.time<72){
    const survivors=fighters.filter(a=>!a.dead&&a.team!==b.team)
    if(survivors.length){
     const foe=survivors[b.i%survivors.length]
     b.dir=map.lead(b,foe.x,foe.z)
    }
   }
   if(zone&&(world.id==='dock'||world.id==='mesa'))b.dir=map.lead(b,(b.i%5-2)*1.07,b.team?-1.7:1.7)
   if(zone&&world.id==='town'){
    // The main street has clear lines to these four positions around the fountain.
    // Keep a machine gun outside for covering fire once another ally holds the ring.
    const sign=b.team?-1:1,j=b.seat??b.i%5
    const support=b.type===1&&z.counts[b.team]>0&&!onPoint(b)
    const x=z.x+sign*[-1.43,-2.48,-.42,1.41,2.48][j]
    const goal=z.z+sign*(support?7.4:[2.86,1.87,3.62,2.86,1.87][j])
    if(ray(b.x,.65,b.z,x-b.x,0,goal-b.z,.31).t>=1)b.dir=[x-b.x,goal-b.z]
   }
  }
  if(b.reload)b.healing=null
  const helping=state.evac&&b.helping?.dead&&distance(b,b.helping)<2.45&&visible(b,b.helping)
  const healing=!helping&&!knife&&b.type===3&&!b.leaving&&b.rounds>0&&aid(b,dt)
  let [dx,dz]=b.dir,e=healing?b.healing:b.target
  b.carry=mix(b.carry,e&&!e.dead&&b.delay<.55?0:1,1-Math.exp(-18*dt))
  let len=Math.hypot(dx,dz)||1,pace=b.type===5?4.05:3.67
  dx/=len;dz/=len
  const formerYaw=b.yaw
  if(e&&!e.dead){
   let dist=distance(b,e)||.001,x=(e.x-b.x)/dist,z=(e.z-b.z)/dist
   b.yaw=Math.atan2(x,z);b.aim=Math.atan2(b.y-e.y,dist)
   const spacing=[6,11,11,healing?4:10,19,4.3,9][b.type]
   let strafe=Math.sin(state.elapsed*2.8+b.i*4.17)*(b.type===4?.33:1),forward=clamp((dist-spacing)*.17,-.6,1)
   dx=forward*x+strafe*z*.82;dz=forward*z-strafe*x*.82;pace=2.88
   if(b.type===5&&dist>6.5)pace=4.26
   if(knife){
    dx=x*clamp(dist-1.12,0,1);dz=z*clamp(dist-1.12,0,1)
    pace=5.5
    if(dist<2.23&&b.delay<=0&&!b.slash&&visible(b,e)){
     const tool=blades[b.i%2],kind=+(Math.random()<.37)
     attack(b);b.striking=kind;b.slash={enemy:e,kind,tool,time:tool.wind[kind]}
     b.since=0;b.delay=tool.delay[kind]+.21
     sfx('axe',Math.min(.34,1.4/(distance(b,p)+1)))
    }
   }else if(state.bomb?.worker!==b.i&&!helping&&!healing&&b.rounds>0&&b.delay<=0&&(b.type!==5||dist<8.1)&&visible(b,e))botFire(b,e,dist,difficulty)
  }else{b.yaw=Math.atan2(dx,dz);b.aim=0}
  if(zone||escort){
   // Winning a firefight is secondary to reaching the ring. Leave the team's
   // approach lane open, then strafe around assigned positions at the fountain.
   const [gx,gz]=b.dir
   const d=Math.max(1.5,Math.hypot(gx,gz)),strafe=!helping&&e&&!e.dead?.37:0
   dx=dx*strafe+gx/d;dz=dz*strafe+gz/d
   pace=(b.type===1?3.38:3.96)/Math.max(1,Math.hypot(dx,dz))
  }
  for(let o of fighters){
   if(o===b||o.dead)continue
   let d=distance(o,b)
   if(d<1.15&&d>.001){dx+=(b.x-o.x)*(1.15-d)/d;dz+=(b.z-o.z)*(1.15-d)/d}
  }
  b.yaw=formerYaw+Math.atan2(Math.sin(b.yaw-formerYaw),Math.cos(b.yaw-formerYaw))*(1-Math.exp(-21*dt))
  b.vx=dx*pace;b.vz=dz*pace
  if(b.knock>0){
   b.vx+=b.knockX*b.knock/.4;b.vz+=b.knockZ*b.knock/.4
   b.knock=Math.max(0,b.knock-dt)
  }
  const ox=b.x,oz=b.z;walk(b,dt)
  b.moving=Math.min(1,Math.hypot(b.x-ox,b.z-oz)/dt*.39);b.phase+=dt*11*b.moving
 }
 function tick(dt,input,difficulty=1){
  if(state.ended)return
  if(state.intermission>0){
   state.intermission-=dt
   if(state.intermission<=0)newRound()
   return
  }
  state.time=Math.max(0,state.time-dt);state.elapsed+=dt
  if(!state.time&&!state.lan){if(state.raid||state.evac)state.score[1]=1;if(state.evac)state.evac.reason='错过接应';if(state.rules.rounds)resolveRound(true);else end();return}
  for(let tag of ['hurt','hit','headHit','kill'])state[tag]=Math.max(0,state[tag]-dt)
  p.impactAge+=dt
  state.shake*=Math.exp(-11*dt)
  for(let list of [state.feed,state.notes,state.points])for(let j=list.length-1;j>=0;j--)if((list[j].life-=dt)<=0)list.splice(j,1)
  for(let a of world.supplies){
   a.cd-=dt;a.mesh.visible=a.cd<=0&&(state.mode!=='knife'||a.type!=='ammo');a.mesh.rotation.y=state.elapsed*2;a.mesh.position.y=(a.y||0)+.51+.074*Math.sin(state.elapsed*3)
  }
  for(let o of world.rotors)o.rotation.z+=.28*dt
  if(world.water)world.water.offset.set((state.elapsed*.018)%1,(state.elapsed*.012)%1)
  for(let b of fighters){
   if(state.ended)break
   if(state.lan&&b.i){state.lan.interpolate(b,dt);continue}
   if(b.dead){
    if(state.evac&&!b.team)b.dead=Math.max(3.15,b.dead-dt)
    else if(state.rules.out||state.raid&&b.team)b.dead=Math.max(.05,b.dead-dt)
    else if((b.dead-=dt)<=0)spawn(b)
    continue
   }
   b.hurtAge+=dt;b.flinch=flinchAt(b.hurtAge)
   b.clock+=dt;b.since+=dt;b.delay-=dt;b.shield=Math.max(0,b.shield-dt)
   if(b.baseCooldown>0)b.baseCooldown=Math.max(0,b.baseCooldown-dt)
   if(!b.i)player(dt,input)
   else if(b.scrapper)runnerTick(b,state,dt,difficulty,{map,sfx,hurt,walk,visible})
   else if(!state.drill&&!b.boss)bot(b,dt,difficulty)
   b.reloadProgress=reloadPhase(b)
  }
  roundsTick(dt)
  state.lan?.field?.tick(dt)
  if(!state.ended)field.tick(dt)
  if(!state.ended&&state.evac)evacTick(state,dt,input,{note,sfx,spawn,end,visible})
  if(!state.ended&&state.drill)drillTick(state,dt,walk)
  if(!state.ended&&state.raid)raidTick(state,dt,difficulty,{hurt,fx,note,ray,spawn,sfx,end})
  if(!state.ended&&!state.lan&&state.mode==='zone')zoneTick(dt)
  if(!state.ended&&state.rules.rounds){
   if(state.carts)convoyTick(state,dt,visible,note)
   resolveRound(false,dt,input)
  }
  fx.update(dt)
 }
 // Keep the firing ray and damage calculation identical to the first-person
 // view. Sweep the boom back from the eyes, then converge on that exact hit.
 function shoulderView(eyes,hit,preview){
  if(!hasShoulderCamera(p.type)||(p.weapon!==0&&state.mode!=='knife'&&!state.captains)||p.zoom>.05||p.dead||Math.abs(p.pitch)>1.09||hit.t*64<1.3)return false
  const offset=v(preview?-1.38:1.5-.17*p.spin,.45,4.8-1.24*p.spin).applyEuler(camera.rotation)
  const t=ray(eyes.x,eyes.y,eyes.z,offset.x,offset.y,offset.z,.17).t
  if(t*offset.length()<1.28)return false
  camera.position.copy(eyes).addScaledVector(offset,t)
  camera.lookAt(hit.pos)
  const appearance=p.team*kits.length+p.type
  if(!localActors.has(appearance))localActors.set(appearance,actor(scene,p.team,p.type))
  localGunner=localActors.get(appearance)
  // Character faces local +Z while the player sight looks down -Z.
  localGunner({...p,yaw:p.yaw+PI,aim:-p.pitch,carry:p.type===1?1-p.spin:preview?.88:0,
   since:p.type===5&&p.airCD>1.85?2:p.since,
   loading:reloadPhase(p),reloadProgress:reloadPhase(p)})
  return true
 }
 function view(overShoulder=false,preview=false){
  state.shoulder=false
  if(localGunner)localGunner.hide()
  for(let b of fighters)if(b.skin){if(b.boss||b.scrapper||b.vacant)b.skin.hide();else b.skin(b)}
  if(p.dead&&p.killer){
   let b=((state.rules.out||state.raid||state.evac)&&fighters.find(a=>!a.team&&!a.dead))||p.killer,look=eye(b),d=v(-Math.sin(b.yaw)*3.9,.81,-Math.cos(b.yaw)*3.9)
   let {t}=ray(look.x,look.y,look.z,d.x,d.y,d.z,.14)
   camera.position.copy(look).addScaledVector(d,t*.94)
   camera.lookAt(b.x,b.y+.92,b.z);state.target=null
  }else{
   camera.position.copy(eye(p));camera.position.y+=Math.sin(p.phase*2)*.023*p.moving+p.smooth
   camera.rotation.set(p.pitch+p.kick+state.shake*(Math.random()-.5),p.yaw+state.shake*(Math.random()-.5),-.002*p.vx,'YXZ')
   const eyes=eye(p),hit=intersect(eyes,vecLook(p.yaw,p.pitch).multiplyScalar(64),p,.043)
   state.target=hit.target
   if(overShoulder)state.shoulder=shoulderView(eyes,hit,preview)
   // Roll about the optical axis. The eye ray and the simulation stay fixed.
   if(!preview&&p.impactAge<.19&&p.zoom<.5){
    const t=p.impactAge/.19
    camera.rotateZ(Math.sin(2*PI*t)*(1-t)**2*p.impactPower*(p.impactKill?.009:.004))
   }
  }
  field.view()
  camera.updateMatrixWorld()
 }
 start()
 return {state,view,tick,start,guide:choice=>terrain?.guide(state,choice),remoteFlame:field.remoteFlame,refit,fire,reload,equip,special,note,visible,hurt,confirmed,restore,end,fx}
}
