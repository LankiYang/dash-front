// In a local friendly match every browser drives its own character. Peers
// interpolate poses. Damage is applied on the receiving game, which owns its
// shield, current armour, spawn and loadout. The room counts confirmed events.
import {partyField} from './partyField.js'
import {gearFor} from './armory.js'
import {actor} from './actors.js'
import {PI,tau,v,clamp} from './mesh.js'
import {sfx} from './audio.js'

export function squadGame(game,scene){
 const s=game.state,p=s.p
 let seq=0,pending=[],who,hostRound,cursor=0
 const entries=new Map(),models=new Map()
 const field=partyField(scene,game),session={send,interpolate,field}
 function send(kind,target,extra){
  if(s.ended||!s.lan)return
  const to=target?.peer||0
  if(!to&&!['shot','boom','signal'].includes(kind))return
  if(pending.length>=108){
   if(kind==='shot'||kind==='boom')return
   const at=pending.findIndex(a=>a.kind==='shot'||a.kind==='boom')
   if(at>=0)pending.splice(at,1);else pending.shift()
  }
  pending.push({kind,to,...extra,seq:++seq})
 }
 function bindRoster(rows){
  const active=new Set(rows.map(r=>r.id))
  for(const [id,b] of entries)if(!active.has(id)){
   b.vacant=true;b.dead=.001;b.skin?.hide();b.peer=0;b.netPose=null
   entries.delete(id)
  }
  for(const row of rows){
   let b=entries.get(row.id)
   if(!b){
    b=row.id===who?p:s.fighters.slice(1).find(a=>!a.peer)
    if(!b)continue
    entries.set(row.id,b)
    b.peer=row.id;b.netPose=null;b.gearName='';b.life=row.life
   }
   b.seat=row.slot;b.team=row.team;b.name=row.name
   b.vacant=false
   if(b===p)continue
   const code=[b.i,b.team,row.role].join('/')
   if(code!==b.modelCode){
    b.skin?.hide();b.modelCode=code
    if(!models.has(code))models.set(code,actor(scene,b.team,row.role))
    b.skin=models.get(code);b.type=row.role
   }
   const id=[row.role,...row.gear].join('/')
   if(id!==b.gearName){b.gearName=id;b.gear=gearFor(row.role,row.gear)}
  }
 }
 function reset(rows,id,round){
  field.clear();who=id;hostRound=round;pending=[];cursor=0;session.reason=''
  entries.clear()
  for(const a of s.fighters){
   a.peer=0;a.vacant=!!a.i;a.netPose=null;a.skin?.hide()
  }
  s.lan=session
  bindRoster(rows)
 }
 function serialize(){
  const a=[p.x,p.y,p.z,p.yaw%tau,p.pitch,p.moving,p.phase%tau,p.weapon,p.hp,p.max,p.dead,p.shield,p.baseCooldown,+p.inBase,+p.onFloor,p.since,p.reloadProgress,p.spin,+p.heavy,+!!p.reload,p.draw,p.heatGuard,p.vx,p.vz]
  return {...field.write(),cmd:'step',round:hostRound,since:cursor,events:pending.slice(0,46),state:a.map(n=>Number.isFinite(n)?Math.round(n*1000)*.001:0),role:p.type,gear:p.gear.slots}
 }
 function interpolate(b,dt){
  const pose=b.netPose
  if(!pose||b.vacant)return
  const k=1-Math.exp(-28*dt)
  b.x+=(pose[0]-b.x)*k;b.y+=(pose[1]-b.y)*k;b.z+=(pose[2]-b.z)*k
  const angle=pose[3]+PI-b.yaw
  b.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*k
  b.aim+=(-pose[4]-b.aim)*k
  b.hurtAge+=dt;b.flinch=clamp(1-b.hurtAge/.23,0,1)*.21
  b.since+=dt;b.clock+=dt;b.phase+=dt*b.moving*10.8
 }
 function pose(b,r){
  const packet=r.data
  if(!packet){b.dead=.001;b.skin?.hide();return}
  const [x,y,z,yaw,pitch,moving,phase,weapon,hp,max,dead,shield,baseCooldown,inBase,onFloor,since,reloadProgress,spin,heavy,reload,draw,heatGuard,vx,vz]=packet
  if(!b.netPose||b.dead&&!dead||Math.hypot(x-b.x,z-b.z)>4)Object.assign(b,{x,y,z,yaw:yaw+PI,aim:-pitch})
  Object.assign(b,{moving,phase,weapon,hp,max,dead,shield,baseCooldown,inBase:!!inBase,onFloor:!!onFloor,
   since,reloadProgress,spin,striking:heavy,heavy,carry:weapon===2?.7:Math.min(.82,since*1.7),reload,draw,heatGuard,vx,vz,netPose:packet,life:r.life})
 }
 function receive(e){
  const b=entries.get(e.from),a=entries.get(e.to)
  if(!b)return
  const len=Math.hypot(b.x-p.x,b.z-p.z)
  if(e.kind==='signal'&&b.team===p.team){
   game.note(b.name+'  ·  '+['中路集合','左侧包抄','右侧包抄','回防基地'][e.code],3.5)
   sfx('click',.52)
  }else if(e.kind==='stock'&&a===p&&!p.dead&&p.life===e.life){
   p.backup[0]=Math.min(p.gear.stock[0],p.backup[0]+10)
   p.backup[1]=Math.min(p.gear.stock[1],p.backup[1]+3)
  }else if(e.kind==='hit'&&a===p&&p.life===e.life){
   game.hurt(p,e.amount,b,e.gun,e.head)
  }else if(e.kind==='loss'&&a){
   game.confirmed(a,b,e.amount,e.gun,e.head,e.fatal)
   b.hurtAge=0
  }else if(e.kind==='assist'&&a&&a.life===e.life&&!a.dead){
   const root=field.stations.get(b.peer)||b
   const from=v(root.x,root.y+(root===b?1.33:.78),root.z)
   game.fx.tracer(from,v(a.x,a.y+1.11,a.z),0x38ffbf)
   if(a===p){
    const n=game.restore(b,p,e.amount)
    if(n)send('restored',b,{amount:n})
   }
  }else if(e.kind==='push'&&a===p&&!p.dead&&!p.shield&&p.life===e.life){
   p.knock=.4;p.knockX=(p.x-b.x)*16/(len+.1);p.knockZ=(p.z-b.z)*16/(len+.1);p.vy=3.7;p.onFloor=false
  }else if(e.kind==='shot'){
   const origin=v(b.x,b.y+1.36,b.z),dest=v(...e.pos)
   b.since=0
   if(e.w===0&&b.type===5)game.remoteFlame(b,origin,dest,e.air)
   else if(e.w===1||e.w===0&&b.type!==0)game.fx.tracer(origin,dest,b.type===3?0x6affea:0xf4c77a)
   const sound=e.air?'air':e.w===2?'axe':e.w===1?(b.gear.slots[1]?'pistol':'spas'):['shot','rotary','rifle','bow','sniper','flame','rivet'][b.type]
   sfx(sound,Math.min(.74,7/(len+3)),(b.x-p.x)/(len+1))
  }else if(e.kind==='boom'){
   const impact=v(...e.pos),d=Math.hypot(impact.x-p.x,impact.z-p.z)
   game.fx.explode(impact,e.special)
   s.shake=Math.max(s.shake,Math.max(0,1-d/17)*.029)
   sfx('boom',Math.min(1,12/(d+2)),(impact.x-p.x)/(d+1))
  }
 }
 function read(r){
  if(!s.lan||r.round!==hostRound)return
  bindRoster(r.members)
  pending=pending.filter(e=>e.seq>r.ack)
  for(const row of r.members){
   const b=entries.get(row.id)
   if(!b)continue
   if(b===p)p.life=row.life
   else pose(b,row)
   if(row.stats)Object.assign(b,row.stats)
  }
  for(const a of s.fighters.slice(1))if(a.vacant||!a.netPose){a.dead=.001;a.skin?.hide()}
  if(r.phase==='battle')field.read(r.members,who);else field.clear()
  for(const e of r.events)if(e.seq>cursor)receive(e)
  cursor=r.cursor
  s.time=r.time;s.score=r.score
  if(s.mode==='zone')Object.assign(s.zone,r.zone)
  if(r.phase==='result'&&!s.ended){s.lan.reason=r.reason;game.end()}
 }
 function clear(){
  field.clear();pending=[];cursor=0;entries.clear()
  for(const b of s.fighters.slice(1)){b.skin?.hide();b.vacant=true;b.peer=0;b.netPose=null}
  s.lan=null;p.team=0;p.seat=0;p.peer=0
 }
 return {reset,read,serialize,clear}
}
