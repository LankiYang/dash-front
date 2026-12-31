import {swingRig} from '../fieldTools.js'
import {T,PI,tau,v,group,clamp} from '../mesh.js'
import {step,windowed} from '../easing.js'
import {recoil,reloadPhase} from '../actionTracks.js'
import {joint,pack,sides} from './sculpt.js'
import {garment} from './rivetFinish.js'
import {shade} from './occlusion.js'
import {crewHead,rigFace,eyelids} from './crewFaces.js'
import {arm,sleeve,palm,thigh,shin,boot,dressBody,uniform,sizes} from './crewDress.js'
import {makeWeapon} from '../crewWeapons.js'

const templates=new Map()
// The support hand moves from the foregrip to the feed, then the action.
// Local sockets follow the cartridge, bolt handle, relief valve or hammer.
const grip=[
 {mag:[0,-.093,0],handle:[-.103,-.011,.094],tilt:.17,roll:-.43,feed:[.044,.209,.635,.738],cycle:[.635,.738,.905,.997]},
 {mag:[-.025,-.023,.036],handle:[-.113,.033,.036],tilt:.83,roll:-.32,feed:[.155,.238,.659,.759],cycle:[.011,.112,.155,.238]},
 {mag:[-.031,-.021,.012],handle:[-.099,.051,-.023],tilt:1.17,roll:.27,feed:[.049,.217,.59,.686],cycle:[.59,.686,.859,.977]}
]
const gait=[
 {lean:.162,bounce:.021,sway:.014,swing:.055,stride:.382,lift:.248,span:.032,tuck:.242},
 {lean:.118,bounce:.029,sway:.033,swing:.036,stride:.373,lift:.218,span:.099,tuck:.183},
 {lean:.143,bounce:.034,sway:.027,swing:.074,stride:.341,lift:.206,span:.087,tuck:.207}
]
const support=[[0,-.058,.27],[.14,.01,.22],[0,-.06,.18]]
function create(team,k){
 const p=uniform(team,k),root=group(),spec=sizes[k]
 const body=joint(root,'body')
 const section=node=>{const o=group(node);o.scale.setScalar(.001);return o}
 dressBody(section(body),k,p);pack(body,true)
 const head=joint(body,'head',0,spec.neck*.001,[.027,.061,.049][k])
 const faceCount=crewHead(head,k,p)
 pack(head,true)
 for(const s of sides){
  for(const [parent,part,name] of [[body,arm,'arm'],[body,sleeve,'sleeve'],[body,palm,'palm'],[root,thigh,'thigh'],[root,shin,'shin'],[root,boot,'shoe']]){
   const bone=joint(parent,name+s)
   part(section(bone),s,k,p)
   pack(bone,true)
  }
 }
 root.traverse(node=>{
  if(!node.isMesh)return
  const part=node.parent.name
  garment(node,part==='body'?'coat':part.replace('thigh','trousers').replace('shoe','boot'))
  const {finish,dye}=node.geometry.attributes
  for(let j=0;j<finish.count;j++){
   const r=dye.getX(j),g=dye.getY(j),b=dye.getZ(j)
   if(r>.52&&g>.13&&g<.29&&b<.13)finish.setX(j,.083)
  }
 })
 rigFace(head.children[0],k,faceCount)
 return root
}
export function makeCrew(team,role,muzzleTex,solve){
 const key=role+team*10,k=role-4,spec=sizes[k]
 if(!templates.has(key))templates.set(key,create(team,k))
 const root=templates.get(key).clone()
 const get=id=>root.getObjectByName(id),body=get('body'),head=get('head'),gun=joint(body,'gun')
 const links=sides.map((s,i)=>({
  s,i,thigh:get('thigh'+s),shin:get('shin'+s),boot:get('shoe'+s),
  upper:get('arm'+s),fore:get('sleeve'+s),hand:get('palm'+s)
 }))
 const gear=makeWeapon(role)
 gear.root.rotation.y=PI
 const flash=new T.Sprite(new T.SpriteMaterial({map:muzzleTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 flash.position.z=-.042
 gear.muzzle.add(flash)
 const start=v(),end=v(),pole=v(),aux=v(),handPin=v(...support[k])
 const torso=spec.high*.001,grasp=grip[k],walk=gait[k]
 let express
 function pose(b){
  const {x=0,y=0,z=0,yaw=0,clock=0,phase=0,since=3,moving=0,vx=0,vz=0}=b
  const fall=b.dead?clamp((4-b.dead)*1.73,0,1):0
  const air=b.onFloor===false?1-fall:0,rise=clamp((b.vy||0)/6.42,-1,1)
  const tuck=air*(1-.73*rise*rise)
  const run=clamp(moving,0,1)*(1-fall)*(1-air)
  const t=Math.sin(phase)*run,bob=Math.cos(2*phase),look=clamp(b.aim||0,-.6,.66)
  const load=reloadPhase(b),loading=clamp(b.reloadProgress??b.loading??load,0,1)
  const swap=windowed(loading,0,k===1?.21:.25,k===0?.63:.68,1)
  const change=windowed(loading,...grasp.feed)
  let cycle=windowed(loading,...grasp.cycle)
  if(k===0&&!loading)cycle=windowed(since,.035,.135,.558,.71)
  if(k===1)cycle+=windowed(loading,.659,.759,.826,.963)
  const blast=k===1?windowed(2-(b.airCD||0),0,.042,.084,.314):0
  const deploy=k===2?windowed(14-(b.deployCD||0),0,.121,.197,.46):0
  const pulse=k===0?recoil(since,.028,.215):k===1?.16*recoil(since,.017,.086):.52*recoil(since,.023,.137)
  const kick=(pulse+blast*.91)*(1-swap)
  const rest=(b.carry??(1-clamp(2.7-since*2.02,0,1)))*(1-swap)
  // The lids shut before the jaw drops. The torso catches up, briefly
  // overshoots neutral and settles while the lower body keeps its stride.
  const age=b.hurtAge??Infinity,side=b.hurtSide===-1?-1:1,back=b.hurtBack?1:-1
  const pain=windowed(age,0,.065,.127,[.39,.46,.414][k])*(1-fall)
  const shut=windowed(age,0,.035,.099,[.207,.279,.238][k])
  const impact=(windowed(age,0,.086,.112,.304)-.145*windowed(age,.23,.32,.342,.467))*(1-fall)
  const focus=(1-rest)*(1-swap)*(1-fall)
  express?.(b,focus,pain,shut)
  const breath=Math.sin(clock*3.2)*(1-run)*(.42+.58*rest)
  const hip=spec.hip*.001-run*(.065+walk.bounce*Math.sin(2*phase))+.004*breath-.032*deploy-.047*tuck
  const speed=Math.hypot(vx,vz)
  const fx=speed>.15?(vx*Math.cos(yaw)-vz*Math.sin(yaw))/speed:0
  const fz=speed>.15?(vx*Math.sin(yaw)+vz*Math.cos(yaw))/speed:1
  const lean=run*walk.lean+.045+look*.19-kick*.04+.007*breath+.102*deploy+.082*tuck
  const twist=[-.39,-.22,-.296][k]-walk.swing*t+[.064,-.078,.103][k]*swap
  const hitPitch=impact*back*[.133,.089,.118][k]
  const hitTurn=impact*side*back*[.118,.162,.107][k]
  const hitRoll=impact*side*[.124,.074,.109][k]
  root.position.set(x,y+.185*fall,z)
  root.rotation.set(-PI*.49*fall,yaw,.19*fall,'YXZ')
  body.position.set(walk.sway*t,hip,0)
  body.rotation.set(lean+hitPitch,twist+hitTurn,-.04*t-.028*fx+hitRoll,'YXZ')
  head.rotation.set(-lean*.78+look*.78*(1-.82*swap)+[.11,.162,.204][k]*swap+.16*deploy+back*pain*.095,
   -twist+.016*t+.095*swap-pain*.13*side,.024*t-[.083,.045,.056][k]*(1-rest)+side*pain*.092,'YXZ')
  const steady=k===0?focus*(1-.75*pain):0
  head.position.x=-.048*steady
  gun.position.set([-.046,-.151,-.093][k]+t*.018+[.021,-.05,.014][k]*swap,
   torso+[.014,-.057,-.019][k]-.095*rest+.013*run*bob+[.012,-.036,.04][k]*swap-.046*deploy,
   [.285,.369,.32][k]-.033*kick+.044*rest+[.046,.048,.061][k]*swap)
  gun.rotation.set(look*(1-.91*swap)-lean+.255*rest-.11*kick-[.296,.134,.416][k]*swap+.18*deploy-.42*hitPitch,
   -twist+.52*rest-.071*t+[.193,.38,.262][k]*swap-.48*hitTurn,
   .014*run-.136*rest+grasp.roll*swap-.24*hitRoll,'YXZ')
  // Put the eyepiece on the dominant eye when shouldering the rifle.
  // Recompute the offset after pitch and kick to maintain eye relief.
  if(steady>0){
   aux.set(-.043,.023,.111).applyQuaternion(head.quaternion).add(head.position)
   start.set(0,-.127,.255-.024*kick).applyQuaternion(gun.quaternion)
   gun.position.lerp(aux.add(start),steady)
  }
  swingRig(gun,b)
  gun.updateMatrix()
  gear.pose(loading===load?b:{...b,reload:loading?1-loading:0,duration:1})
  for(const {s,i,upper,fore,hand,thigh,shin,boot} of links){
   if(i){
    end.copy(handPin)
    // Slide toward the receiver as the barrel rises, keeping the
    // elbow flexed while the butt and eye relief stay in place.
    end.z-=(.056+.066*step(-look,.17,.6))*steady
    if(change||cycle){
     // Weapon geometry faces -Z. Rotate each moving socket by the same
     // half-turn as the weapon, then swing the glove around the housing.
     const move=change+cycle
     end.multiplyScalar(1-move)
     if(change){
      aux.set(...grasp.mag).applyQuaternion(gear.mag.quaternion).add(gear.mag.position)
      end.addScaledVector(aux.applyQuaternion(gear.root.quaternion),change)
     }
     if(cycle){
      aux.set(...grasp.handle).applyQuaternion(gear.slide.quaternion).add(gear.slide.position)
      end.addScaledVector(aux.applyQuaternion(gear.root.quaternion),cycle)
     }
     end.x+=.095*Math.sin(PI*move)+.184*change*cycle
     end.y-=.06*change*(1-change)*4
    }
   }else end.set(0,-.11,-.15)
   end.applyMatrix4(gun.matrix)
   start.set(s*spec.shoulder*.001,torso,s*.019+i*.042*steady)
   pole.set(s*(.77+i*(.34*change+.68*cycle)),-1,-.36)
   // When the hand travels out to a magazine, the shoulder follows.
   // Spread the residual glove reach evenly along both articulated sections.
   const a=spec.arm*.001,lower=spec.fore*.001,d=start.distanceTo(end)
   const advance=clamp(d-a-lower+.01,0,.046)
   if(advance)start.lerp(end,advance/d)
   const scale=Math.max(1,(d-advance+.002)/(a+lower))
   upper.scale.y=scale
   solve(upper,fore,start,end,pole,a*scale,lower)
   hand.position.copy(end);hand.quaternion.copy(gun.quaternion)
   hand.rotateX(i?(k===1?0:1.22)*(1-change-cycle)+grasp.tilt*change+.26*cycle:.19)
   hand.rotateZ(i?-.08-.38*cycle-.22*change:.11)
   // The planted boot travels backwards in model space. The moving
   // boot folds up behind the leg before reaching the next contact.
   const foot=((phase/tau+i*.5)%1+1)%1
   const stance=.225,flight=clamp((foot-stance)/(1-stance),0,1)
   const reach=speed>.15?Math.min(walk.stride,speed*PI*stance/10.8):walk.stride
   const stride=run*reach*(foot<stance?1-2*foot/stance:2*step(flight,0,1)-1)
   const lift=run*Math.sin(PI*flight)**1.67
   const span=walk.span*(1-run*.67),wide=spec.width*.001
   const knee=tuck*walk.tuck*(i?1+.17*rise:.48-.15*rise)
   start.set(s*wide+walk.sway*t,hip,-.027*s*(1-run))
   end.set((wide+span)*s+fx*stride,.1+walk.lift*lift+knee,
    .114*s*(1-run)+fz*stride-.119*lift+tuck*(.127*s-.053+.05*rise))
   pole.set(.22*s+fx*.42,.11,.95)
   solve(thigh,shin,start,end,pole,spec.knee*.001,spec.ankle*.001)
   boot.position.copy(end)
   boot.rotation.set(lift*(.96-1.13*flight)+tuck*(i?.07:.49),s*.17+.34*fx,0,'YXZ')
  }
  flash.visible=since<(k===1?.062:.09)&&!b.dead&&!loading&&!blast
  flash.scale.setScalar(k===1?.23-.081*clamp(since/.075,0,1):k===0?.6:.35)
 }
 pose({carry:.58})
 shade(root,role)
 express=eyelids(head,k)
 gun.add(gear.root)
 return {root,pose,gun,flash}
}
