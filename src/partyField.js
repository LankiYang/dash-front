import {v} from './mesh.js'
import {supplyModel,drawSupply} from './crewEffects.js'

// The firing browser owns the rocket simulation. A peer draws the last
// transmitted flight for at most 65 ms past each snapshot. These models are
// never added to the collision or damage list on a receiving browser.
const rounded=n=>Number.isFinite(n)?Math.round(n*1000)*.001:0
export function partyField(scene,game){
 const s=game.state,rounds=new Map(),stations=new Map(),free=[]
 let serial=0
 function write(){
  const rockets=[]
  for(const q of s.shots){
   if(q.gone||q.owner!==s.p)continue
   q.serial??=++serial
   rockets.push([q.serial,q.a.x,q.a.y,q.a.z,q.dir.x,q.dir.y,q.dir.z,+q.special,+q.remote,+q.stuck,q.age].map(rounded))
  }
  const m=s.station
  return {rockets,station:m?[m.x,m.y,m.z,m.pulse,m.overclock,m.radius].map(rounded):null}
 }
 function read(rows,me){
  const missiles=new Set(),beacons=new Set()
  for(const b of rows){
   if(b.id===me||!b.data||b.data[10]>0)continue
   for(const [id,x,y,z,dx,dy,dz,special,remote,stuck,age] of b.rockets||[]){
    const key=b.id+'-'+id
    missiles.add(key)
    let q=rounds.get(key)
    if(!q){
     const dir=v(dx,dy,dz).normalize()
     q={a:v(),dir,o:game.fx.rocket(dir,special),speed:special?36:remote?29:33,trail:0,special,remote,owner:b.id}
     rounds.set(key,q)
    }
    q.a.set(x,y,z);q.stuck=!!stuck;q.age=age;q.ahead=0
    game.fx.flight(q)
   }
   if(b.station){
    const [x,y,z,pulse,overclock,radius]=b.station
    beacons.add(b.id)
    let field=stations.get(b.id)
    if(!field){
     field={model:free.pop()||supplyModel(scene)}
     stations.set(b.id,field)
    }
    Object.assign(field,{x,y,z,pulse,overclock,radius,enemy:b.team!==s.p.team})
    drawSupply(field.model,field,s.elapsed,field.enemy)
   }
  }
  for(const [id,q] of rounds)if(!missiles.has(id)){q.o.visible=false;rounds.delete(id)}
  for(const [id,f] of stations)if(!beacons.has(id)){
   f.model.root.visible=false;free.push(f.model);stations.delete(id)
  }
 }
 function tick(dt){
  for(const q of rounds.values()){
   q.age+=dt
   if(!q.stuck){
    const k=Math.min(.065-q.ahead,dt)
    if(k>0){q.a.addScaledVector(q.dir,q.speed*k);q.ahead+=k}
   }
   game.fx.flight(q)
  }
  for(const a of stations.values()){
   a.pulse=Math.max(0,a.pulse-dt)
   drawSupply(a.model,a,s.elapsed,a.enemy)
  }
 }
 return {rounds,stations,write,read,tick,clear:()=>read([],0)}
}
