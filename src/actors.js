import {swingRig,fieldTools} from './fieldTools.js'
import {fieldHands} from './fieldHands.js'
import {vanguardExpression} from './figures/vanguardFace.js'
import {recoil,flinchAt,reloadPhase} from './actionTracks.js'
import {windowed,step} from './easing.js'
import {makeCrew} from './figures/crew.js'
import {makeRivet} from './rivetRig.js'
import {shade} from "./figures/occlusion.js"
import {T,PI,tau,clamp,group,v,glowTex,canvas,mix,beamBox,beam,box} from './mesh.js'
import {joint,pack,sides} from './figures/sculpt.js'
import {assaultHead,assaultCoat} from './figures/assault.js'
import {rescueHead} from './figures/rescue.js'
import {medicHead} from './figures/heads.js'
import {coat,legs,arms,palette} from './figures/uniform.js'
import {weapon} from './figures/gear.js'

const blobTex=canvas(64,64,c=>{
 let g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#0f1426cc');g.addColorStop(1,'#0b162400');c.fillStyle=g;c.fillRect(0,0,64,64)
})
const muzzleTex=glowTex('#ffb444'),templates=new Map()
const sockets=[[[0,-.13,.057],[.192,-.073,.289]],null,[[0,-.078,-.005],[0,-.066,.269]]]
const dimensions=[
 {hip:.919,wide:.094,shoulder:.262,elbow:.3,wrist:.302,knee:.444,ankle:.439,neck:.74,muzzle:.744},
 null,
 {hip:.966,wide:.079,shoulder:.171,elbow:.282,wrist:.248,knee:.46,ankle:.437,neck:.67,muzzle:.574}
]
dimensions.push({...dimensions[0],hip:.925,shoulder:.25,wide:.09,muzzle:.574})
sockets.push(sockets[2])
function build(team,t){
 const model=group(),pal=palette(team,t)
 let body=joint(model,'body')
 if(t===3)assaultCoat(body,pal)
 else coat(body,t,pal)
 const hem=body.userData.hem
 delete body.userData.hem
 pack(body);if(hem)body.add(hem)
 const head=joint(body,'head',0,dimensions[t].neck,t===0?.065:.033)
 ;[rescueHead,null,medicHead,assaultHead][t](head,pal);pack(head)
 for(const s of sides){
  legs(model,s,t,pal)
  arms(body,s,t,pal)
 }
 weapon(body,t)
 return model
}
const down=v(0,-1,0),mid=v(),axis=v(),dir=v(),bend=v(),end=v(),offset=v(),pole=v()
// Analytic two-link chain. Each forearm terminates at a moving socket in gun space.
// Solve the leg in pelvis space to keep the foot planted during the contact phase.
function solve(upper,lower,start,finish,hint,a,b){
 axis.subVectors(finish,start)
 const len=Math.max(.0001,axis.length());axis.divideScalar(len)
 const dist=clamp(len,Math.abs(a-b)+.001,a+b-.001)
 const along=(dist*dist+a*a-b*b)/(2*dist)
 bend.copy(hint).addScaledVector(axis,-hint.dot(axis)).normalize()
 mid.copy(start).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
 upper.position.copy(start);lower.position.copy(mid)
 upper.quaternion.setFromUnitVectors(down,dir.subVectors(mid,start).normalize())
 lower.quaternion.setFromUnitVectors(down,dir.subVectors(finish,mid).normalize())
 lower.scale.y=dir.subVectors(finish,mid).length()/b
}
// Class order differs from the original geometry order.
const rigs=[0,1,3,2]
export function makeFighter(team,role){
 if(role>=4&&role<=6)return makeCrew(team,role,muzzleTex,solve)
 if(role===1)return makeRivet(team,muzzleTex)
 const t=rigs[role]
 const key=t+team*10
 if(!templates.has(key))templates.set(key,build(team,t))
 const root=templates.get(key).clone()
 let get=k=>root.getObjectByName(k),body=get('body'),head=get('head'),gun=get('gun'),spec=dimensions[t]
 const links=sides.map((s,i)=>({
  s,i,thigh:get('thigh'+s),shin:get('shin'+s),shoe:get('shoe'+s),
  arm:get('arm'+s),sleeve:get('sleeve'+s),hand:get('palm'+s)
 }))
 const f=t===2
 const service=fieldHands(gun,role),hold=v()
 let expression,strings,bolt,heal
 const nock=v(),along=v(0,0,1)
 let skirt
 if(f){
  const mesh=get('hem').children[0]
  mesh.geometry=mesh.geometry.clone()
  const g=mesh.geometry,rest=g.attributes.position.clone(),pos=g.attributes.position
  const legs=[v(),v()],inv=new T.Quaternion()
  // Sweep the hem between the left and right thigh centres at each cloth height.
  skirt=()=>{
   inv.copy(body.quaternion).invert()
   for(let j=0;j<2;j++)legs[j].copy(down).applyQuaternion(links[j].thigh.quaternion).applyQuaternion(inv)
   for(let i=0;i<rest.count;i++){
    let x=rest.getX(i),y=rest.getY(i),z=rest.getZ(i)
    if(y>=0)continue
    let a=clamp(.5+x*4.65,0,1),l=legs[0],r=legs[1]
    let ly=Math.max(-l.y,.7),ry=Math.max(-r.y,.7)
    let dz=mix(l.z/ly,r.z/ry,a),dx=mix(l.x/ly,r.x/ry,a)
    const spread=Math.abs(l.z/ly-r.z/ry)*(1-Math.abs(a-.5)*1.3)
    pos.setXYZ(i,x*(1.052+.48*-y)-dx*y*.99,y+Math.abs(dz)*.197*-y,z*1.077-y*(dz*.99+Math.sign(z)*spread*.365+.047))
   }
   pos.needsUpdate=true
  }
 }
 let flash=new T.Sprite(new T.SpriteMaterial({map:muzzleTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 flash.position.z=spec.muzzle+.059;gun.add(flash)
 function pose(b){
  const fall=b.dead?clamp((4-b.dead)*1.73,0,1):0
  const phase=b.phase||0,walk=clamp(b.moving||0,0,1)
  const load=b.reloadProgress??b.loading??reloadPhase(b)
  const open=windowed(load,.008,.245,.705,.994)
  const hit=(b.flinch??flinchAt(b.hurtAge))*(1-fall),side=hit*(b.hurtSide||1)
  const recoilPitch=hit*(b.hurtBack?1:-1)
  const air=b.onFloor===false?1-fall:0
  const sin=Math.sin(phase),cos=Math.cos(phase),bob=Math.cos(2*phase)
  const cycle=b.clock||0,since=b.since??5
  const amount=(t===3?recoil(since,.018,.122)*.56:recoil(since))*(1-open)
  const look=clamp(b.aim||0,-.49,.57)
  const run=walk*(1-fall)*(1-air),pitch=run*(f?.095:t===3?.149:.124)+.032+recoilPitch*.126+.047*open
  const hip=spec.hip-run*(.04-.03*bob)+.004*Math.sin(cycle*3)-.038*air-.022*hit
  const relax=(b.carry??(1-clamp(2.7-since*2.02,0,1)))*(1-open)
  const sideSpeed=(b.vx||0)*Math.cos(b.yaw)-(b.vz||0)*Math.sin(b.yaw)
  const foreSpeed=(b.vx||0)*Math.sin(b.yaw)+(b.vz||0)*Math.cos(b.yaw)
  const vel=Math.hypot(sideSpeed,foreSpeed)
  let fx=vel>.15?sideSpeed/vel:0,fz=vel>.15?foreSpeed/vel:1
  root.position.set(b.x,b.y+.185*fall,b.z)
  root.rotation.set(-PI*.49*fall,b.yaw,.19*fall,'YXZ')
  body.position.set(.024*sin*run-.014*side,hip,0)
  const turn=.061*sin*run-(f?.205:t===3?.276:.116)+.084*side+.096*open
  body.rotation.set(pitch+look*.22-amount*.064,turn,-.048*sin*run-.025*fx+.079*side,'YXZ')
  head.rotation.set(-pitch*.81+look*.65+.191*open+.191*recoilPitch,-turn-.013-.192*side,.024*sin*run+.089*side)
  head.position.x=t===3?-.041*(1-relax)*(1-open):0
  const swing=sin*.035*run
  if(t===0){
   gun.position.set(-.221+.112*relax+swing+.133*open,.558-.169*relax+.011*bob*run-.161*open,.257+.042*relax-.076*amount+.055*open)
   gun.rotation.set(look*.78-pitch+.041+.329*relax-amount*.12-.205*open,-turn+.735*relax-swing*.65+.35*open,.033-.221*relax-.44*open,'YXZ')
  }else{
   gun.position.set((f?-.081:-.055)+swing+.036*open,(f?.393:.483)-.093*relax+.011*run*bob+.017*open,.205-.044*amount+.056*open)
   gun.rotation.set(look*.78-pitch+.165*relax-.112*amount-.147*open,-turn+.526*relax+.289*open,.057-.109*relax+(f?.48:.856)*open,'YXZ')
  }
  swingRig(gun,b)
  gun.updateMatrix()
  if(strings){
   const release=step(since,0,.049)*(1-step(since,.145,.49))
   const loose=(b.ammo?.[0]===0||b.rounds===0)?1-step(load,.65,.88):release
   bolt.visible=!b.healing&&loose<.45
   bolt.position.z=.253*loose
   heal.visible=!!b.healing
   heal.scale.setScalar(.19+.047*Math.cos(cycle*12))
   for(let i=0;i<2;i++){
    const line=strings[i]
    nock.set(0,.096,.1+.253*loose).sub(line.position)
    line.scale.z=nock.length()
    line.quaternion.setFromUnitVectors(along,nock.normalize())
   }
  }
  hold.set(...sockets[t][1])
  const grip=service(b,load,hold)
  for(const {s,i,thigh,shin,shoe,arm,sleeve,hand} of links){
   if(i)end.copy(hold)
   else end.set(...sockets[t][0])
   end.applyMatrix4(gun.matrix)
   offset.set(s*spec.shoulder,f?.443:.474,s*.023)
   pole.set(s*.795,-1,-.34)
   const armSpan=spec.elbow+spec.wrist,d=offset.distanceTo(end)
   if(d>armSpan)offset.lerp(end,Math.min(.052,d-armSpan)/d)
   arm.scale.y=Math.max(1,(offset.distanceTo(end)+.001)/armSpan)
   solve(arm,sleeve,offset,end,pole,spec.elbow*arm.scale.y,spec.wrist)
   hand.position.copy(end);hand.quaternion.copy(gun.quaternion)
   hand.rotateX(i?.54-.76*grip:-.17);hand.rotateZ(i?-.24-.58*grip:.24)
   const cycleA=phase+i*PI,q=Math.sin(cycleA),stride=Math.cos(cycleA)
   const lift=run*Math.pow(Math.max(0,q),1.34)
   const reach=run*(.341*stride)
   const span=(f?.025:.095)*(1-run*.71)
   offset.set(s*spec.wide+.021*sin*run,hip,-.052*s*(1-run))
   end.set((spec.wide+span)*s+fx*reach,.1+.238*lift+(.13+.067*s)*air,.087*s*(1-run)+fz*reach-.045*lift+.154*s*air)
   pole.set(.22*s+fx*.42,.11,.92)
   solve(thigh,shin,offset,end,pole,spec.knee,spec.ankle)
   shoe.position.copy(end)
   shoe.rotation.set(lift*(.51+.37*stride),s*.163+.382*fx,0,'YXZ')

  }
  if(skirt)skirt()
  expression?.(b)
  flash.visible=since<(t===3?.062:.096)&&!b.dead&&!load&&!b.healing
  flash.scale.setScalar((f?.265:t===3?.36:.57)*(1-.48*step(since,.012,.096)))
 }
 pose({x:0,y:0,z:0,since:2,aim:0,carry:.55,clock:0,moving:0,phase:0,yaw:0})
 // Bake the standard rig first. The shared shadow weights use its vertex order.
 shade(root,t)
 expression=vanguardExpression(head,role)
 if(role===3){
  const bow=group(gun)
  strings=[]
  const cord=new T.BoxGeometry(.007,.007,1).translate(0,0,.5)
  const twine=new T.MeshBasicMaterial({color:0x9ec5cf})
  for(const s of sides){
   beamBox(bow,0x334762,[s*.04,.025,.45],[s*.215,.034,.503],.051,.052,.009)
   beamBox(bow,0x7e96a1,[s*.174,.038,.515],[s*.32,.048,.356],.041,.051,.006)
   const line=new T.Mesh(cord,twine)
   line.position.set(s*.32,.048,.356)
   strings.push(line);gun.add(line)
   beamBox(bow,0x49ffff,[s*.22,.05,.495],[s*.309,.06,.37],.012,.04)
  }
  bolt=group(gun)
  box(bolt,0x4efddb,0,.078,.357,.025,.02,.48)
  pack(bolt)
  heal=new T.Sprite(new T.SpriteMaterial({map:glowTex('#21ffc5'),depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
  heal.position.set(0,.084,.523);heal.visible=false;gun.add(heal)
  pack(bow)
  const plus=group(body,0,.357,-.149)
  box(plus,0x108278,0,0,0,.226,.19,.078,.024)
  box(plus,0xeafff9,0,0,-.043,.134,.043,.013)
  box(plus,0xeafff9,0,0,-.044,.042,.128,.013)
  pack(plus)
  pose({x:0,y:0,z:0,yaw:0,carry:.55,since:3})
 }
 return {root,pose,gun,flash}
}
export function actor(scene,team,type){
 const {root,pose,flash,gun}=makeFighter(team,type),equip=fieldTools(gun,type,team)
 scene.add(root)
 let shadow=new T.Mesh(new T.PlaneGeometry(1.48,1.13),new T.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
 function update(b){
  root.visible=shadow.visible=b.dead<=0||b.dead>2.8
  if(!root.visible)return
  pose(b);equip(b)
  shadow.position.set(b.x,b.y+.02,b.z)
 }
 update.hide=()=>{root.visible=shadow.visible=false}
 update.muzzle=()=>flash.getWorldPosition(v())
 return update
}
