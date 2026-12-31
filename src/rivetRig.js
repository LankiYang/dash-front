import {swingRig} from './fieldTools.js'
// Dock mechanic, metres. The rig looks along local +Z. Each limb solves to a
// physical joint on the tool, so recoil cannot separate the knuckles and grips.
import {T,v,group,clamp,mix,PI,tau} from './mesh.js'
import {dressRivet} from './figures/rivet.js'
import {bindOutfit} from './rivetSkin.js'
import {makeRivetGun} from './rivetGun.js'
import {rigExpression,express} from './rivetExpression.js'

function bone(parent,name,x=0,y=0,z=0){
 const joint=new T.Bone()
 joint.name=name;joint.position.set(x,y,z);parent.add(joint)
 return joint
}
function assemble(root){
 const pelvis=bone(root,'Pelvis'),chest=bone(pelvis,'Ribcage'),head=bone(chest,'Look',0,.751,.043)
 const carrier=bone(chest,'Suspension')
 const sides=[-1,1].map(s=>{
  const tag=s>0?'L':'R'
  const arm=bone(chest,'Shoulder_'+tag,s*.34,.491,0)
  const fore=bone(arm,'Elbow_'+tag,0,-.33,0)
  const hand=bone(fore,'Glove_'+tag,0,-.32,0)
  const thigh=bone(pelvis,'Hip_'+tag,s*.15,0,0)
  const shin=bone(thigh,'Knee_'+tag,0,-.44,0)
  const boot=bone(shin,'Ankle_'+tag,0,-.425,0)
  bone(boot,'Toe_'+tag,0,-.077,.185)
  // The left palm wraps across a crossbar. Its local finger axes are
  // turned a quarter turn relative to the right trigger hand.
  const thumb=bone(hand,'Thumb_'+tag,s>0?.036:-.023,s>0?.023:.036,-.037)
  const digits=(s>0?['Index','Middle','Ring','Little']:['Index']).map((name,i)=>{
   const across=.044-.028*i
   return bone(hand,name+'_'+tag,s>0?across:-.038,s>0?.038:across,.03)
  })
  return {s,arm,fore,hand,thigh,shin,boot,thumb,digits}
 })
 return {pelvis,chest,head,carrier,sides,expression:rigExpression(head,bone)}
}
const down=v(0,-1,0),axis=v(),proj=v(),normal=v(),elbow=v(),bend=v(),inv=new T.Quaternion()
const ratio=(x,a,b)=>clamp((x-a)/(b-a),0,1)
const ease=(x,a,b)=>{const u=ratio(x,a,b);return u*u*(3-2*u)}
// Solve in the parent's frame. The final bone inherits the desired sole/grip
// orientation, including the twist of the drum handle during a change.
function limb(first,middle,last,a,b,end,pole,rot){
 axis.subVectors(end,first.position)
 const dist=Math.max(.00001,axis.length())
 axis.multiplyScalar(1/dist)
 const reach=clamp(dist,Math.abs(a-b)+.001,a+b-.0002)
 const u=(a*a+reach*reach-b*b)/(2*reach)
 normal.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize()
 elbow.copy(axis).multiplyScalar(u).addScaledVector(normal,Math.sqrt(Math.max(0,a*a-u*u)))
 first.quaternion.setFromUnitVectors(down,proj.copy(elbow).normalize())
 middle.position.set(0,-a,0)
 bend.subVectors(end,first.position).sub(elbow)
 const l=bend.length()
 middle.quaternion.setFromUnitVectors(down,bend.normalize())
 last.quaternion.copy(inv.copy(middle.quaternion).invert()).multiply(rot)
 middle.quaternion.premultiply(inv.copy(first.quaternion).invert())
 last.position.set(0,-l,0)
}
export function makeRivet(team,glint){
 const root=group(),joints=assemble(root)
 root.name='Rivet07'
 dressRivet(joints,team)
 const {pelvis,chest,head,carrier,sides}=joints
 const tool=makeRivetGun(),gun=tool.root
 // The hip-mounted receiver is larger in world space than in eye space.
 gun.scale.setScalar(1.255)
 carrier.add(gun)
 const flash=new T.Sprite(new T.SpriteMaterial({map:glint||null,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 flash.name='Spark';flash.scale.setScalar(.44);flash.position.z=.07;tool.muzzle.add(flash)
 const trg=v(),pole=v(),q=new T.Quaternion(),qr=new T.Quaternion(),qWorld=new T.Quaternion(),orient=new T.Euler()
 const free=v(),slide=v()
 const drumTurn=new T.Quaternion().setFromAxisAngle(v(0,1,0),-PI/2)
 let last=0,hp=0,hitAt=-4,wasAir=false,landAt=-5,rotor=0,rate=0
 function pose(b){
  const t=b.clock??0,wake=t<last||t===0,delta=wake?0:Math.min(.09,t-last)
  if(wake){hitAt=landAt=-5;hp=0;rate=rotor=0;wasAir=false}
  if(hp>0&&b.hp<hp)hitAt=t
  hp=b.hp||0;last=t
  const air=b.onFloor===false
  if(wasAir&&!air)landAt=t
  wasAir=air
  const land=b.land??Math.sin(PI*ratio(t-landAt,0,.33))
  const age=b.hurtAge??t-hitAt,side=b.hurtSide===-1?-1:1,force=b.hurtBack?-1:1
  // Close the eyelids before the shoulders recoil. The suspended receiver
  // responds last and swings past rest as the feet take the load.
  const custom=Number.isFinite(b.hurtAge)?undefined:(b.hit??b.flinch)
  const flinch=custom??(ease(age,0,.082)-ease(age,.09,.355))
  const squeeze=custom??(ease(age,0,.049)-ease(age,.104,.234))
  const stagger=custom??(ease(age,.024,.139)-ease(age,.155,.425))
  const settle=custom==null?ease(age,.176,.31)-ease(age,.317,.53):0
  const impact=flinch-.23*settle,lag=stagger-.36*settle
  const dead=clamp(b.dead?((4-b.dead)*1.83):0,0,1),death=ease(dead,0,1)
  const yaw=b.yaw||0,sa=Math.sin(yaw),ca=Math.cos(yaw)
  const lat=ca*(b.vx||0)-sa*(b.vz||0),fwd=sa*(b.vx||0)+ca*(b.vz||0)
  const speed=Math.hypot(lat,fwd),dx=speed>.01?lat/speed:0,dz=speed>.01?fwd/speed:1
  const step=b.phase||0,shift=Math.cos(step),sway=Math.sin(step)
  const stride=clamp(b.moving||0,0,1)*(1-death)*(air?0:1)
  const since=Math.max(0,b.since??5),load=clamp(b.reloadProgress??b.loading??0,0,1),open=ease(load,.0,.24)-ease(load,.77,1)
  const pull=ease(load,.245,.49)-ease(load,.49,.66)
  const insert=ease(load,.54,.655)-ease(load,.66,.762)
  const latch=ease(load,.652,.694)-ease(load,.697,.81)
  const watch=ease(load,.024,.178)-ease(load,.69,.884)
  const brace=(1-ease(since,.09,.43))*(1-death)
  const raised=Math.max(1-(b.carry??1),brace)*(1-open)
  const spin=(b.spin??raised)*(1-open)
  rate=mix(rate,spin,1-Math.exp(-(rate<spin?13:6)*delta))
  rotor=b.angle??(rotor+delta*rate*22.8)%tau
  const kick=b.kick??Math.sin(PI*ratio(since,0,.112))*Math.exp(-since*7.8)
  const crouch=clamp(b.crouch||0,0,1)
  const breathing=Math.sin(t*2.68)*.006*(1-stride)
  const dip=(.026-.01*crouch)*stride*(1+Math.cos(2*step-.23))
  const sideStep=dx*dx,shiftWeight=stride*Math.sin(step+.24)
  const suspension=stride*Math.cos(2*step-.97)
  const look=clamp(b.aim||0,-.46,.52)*(1-.78*watch)
  const airT=air?clamp((b.vy||0)/6,-1,1):0
  express(joints.expression,{t,sight:brace*(1-open),raised,look,glance:b.glance||0,load:watch,reload:load,hit:flinch,side,squeeze,death,kick,stride,land})
  const hip=.915-.037*stride-dip+breathing-.298*crouch-.124*land-(air?.055:0)-.047*stagger-.021*pull
  root.position.set(b.x||0,(b.y||0)+.205*death,b.z||0)
  root.rotation.set(-1.53*death,yaw,.29*death,'YXZ')
  pelvis.position.set(.038*(1-stride)*(1-raised)+.037*shiftWeight-.03*side*lag-.018*pull,
     hip,-.045*crouch-.03*land-.034*force*lag)
  pelvis.rotation.set(0,-.27*(1-stride)-.162*shift*stride*dz+.153*stride*dx-.061*side*lag,
     .045*shiftWeight+.026*side*lag)
  const turn=-.71+.255*raised+.142*stride+.093*stride*shift-.106*side*impact+.255*open+.067*pull-.058*insert
  const lean=-.143+.219*stride+.157*raised+.235*crouch+.17*land-.146*force*impact-.026*kick+
     .132*open+.088*pull-.056*insert+.035*stride*dz-.033*suspension
  const roll=-.108+.082*raised-.056*shiftWeight+.048*open+.119*side*impact-.081*stride*dx-.06*pull
  chest.rotation.set(lean,turn-pelvis.rotation.y,roll,'YXZ')
  head.rotation.set(look*.81-lean*.78+.396*watch+.108*pull+.039+.028*Math.cos(2.7*t)-
     .162*force*impact+.063*land+.052*latch-.029*kick,
     -turn+.042*Math.sin(t*1.74)+(b.glance||0)-.135*side*impact+.204*watch+.079*pull,
     .034*shift*stride+.097*side*impact+.059*(1-raised)-.118*watch,'YXZ')
  const nudge=.018*sway*stride
  carrier.position.set(-.081+nudge+.105*open-.014*raised+.015*pull-.025*side*lag,
     .039+.119*raised+.035*crouch+.019*kick-.011*stride*shift+(.159+.027*crouch)*open+.014*suspension+.043*pull-.019*latch-.032*stagger,
     .383+.014*stride-.046*kick+.064*open+.058*pull-.026*raised-.017*force*lag-.02*insert)
  carrier.rotation.set(look*.81-lean+.126*(1-raised)-.072*kick+.048*sway*stride-.146*open+
     .087*lag+.045*land+.034*suspension-.067*pull+.042*latch,
     -turn+.092*(1-raised)-nudge-.287*open-.071*side*lag-.151*pull+.049*insert,
     -.104+.044*sway*stride+(.156+.092*crouch)*open-.068*side*lag+.184*pull-.085*insert,'YXZ')
  tool.drive({angle:rotor,spin,reload:load,kick,shield:!!b.shield})
  swingRig(carrier,b)
  carrier.updateMatrix()
  const drumWeight=ease(load,.053,.24)-ease(load,.718,.935)
  const bridge=drumWeight===1?0:Math.sin(PI*drumWeight)
  const invHip=inv.copy(pelvis.quaternion).invert()
  qWorld.copy(invHip)
  for(const {s,thigh,shin,boot,arm,fore,hand,digits,thumb} of sides){
   // Along the contact arc the planted foot travels at ground speed.
   const phase=((step/tau+(s<0?.5:0))%1+1)%1
   const swing=ratio(phase,.43,1),flight=Math.sin(PI*swing)
   const strideLen=clamp(speed>0?speed*.12:.346,.15,.4)
   const push=(phase<.43?1-2*phase/.43:2*ease(swing,0,1)-1)*stride*strideLen
   const up=stride*flight*(.166+.045*Math.sin(PI*2*swing)-.047*crouch-.025*sideStep)
   const freeKnee=air?(s===1?.208+.034*airT:.098-.035*airT):0
   const sweep=air?s*(.156+.044*airT):0
   const lateral=s*(.25-.086*stride+.039*crouch+.035*stride*sideStep)+dx*push*(1-.67*sideStep)
   const toe=.174*s*(1-stride)+dz*push+sweep+stride*(.134*s*sideStep-.083*flight*(1-sideStep))
   trg.set(lateral,.111+up+freeKnee,toe).sub(pelvis.position).applyQuaternion(qWorld)
   pole.set(.29*s+.15*dx-.13*(1-stride),.09,.82)
   q.setFromEuler(orient.set(.37*stride*flight*(1.25-2*swing)+(air?.18-.09*s:0),s*(.55-.382*stride)+.17*dx*stride-.235*(1-stride),0,'YXZ')).premultiply(qWorld)
   limb(thigh,shin,boot,.44,.425,trg,pole,q)
   if(s>0){
    // Stagger the finger release and catch. The wrist
    // stays centred on the handle during the latch and extraction phases.
    for(let i=0;i<digits.length;i++){
     const p=load+.006*i
     const release=ease(p,.042,.131)-ease(p,.154,.236)+ease(p,.716,.803)-ease(p,.84,.94)
     digits[i].rotation.x=-release*(.82-.087*i)
    }
    thumb.rotation.x=.52*bridge
   }else{
    digits[0].rotation.y=.055*brace+.091*kick
    thumb.rotation.y=-.064*open-.031*kick
   }
   const grip=s<0?tool.rear:tool.front
   trg.copy(grip.position)
   q.copy(grip.quaternion)
   if(s>0&&drumWeight>0){
    free.copy(tool.drumGrip.position).applyQuaternion(tool.drum.quaternion).add(tool.drum.position)
    trg.lerp(free,drumWeight)
    trg.x+=.115*bridge;trg.y+=.077*bridge;trg.z+=.025*bridge
    qr.copy(tool.drum.quaternion).multiply(drumTurn)
    q.slerp(qr,drumWeight)
   }
   trg.multiply(gun.scale).applyMatrix4(carrier.matrix);q.premultiply(carrier.quaternion)
   // Let the shoulder blade glide forward before the elbow locks straight.
   arm.position.set(s*.34,.491,0)
   slide.subVectors(trg,arm.position)
   const distance=slide.length()
   if(distance>.605)arm.position.addScaledVector(slide,Math.min(.149,(distance-.605)*.92)/distance)
   pole.set(s*(.72+.14*stagger+(s>0?.26*bridge+.13*pull:0)),-1+.115*open,-.78-.072*stride*shift)
   limb(arm,fore,hand,.33,.32,trg,pole,q)
  }
  flash.visible=!!glint&&since<.058&&!b.dead&&!load
  if(flash.visible)flash.material.rotation=2.3*t
 }
 pose({})
 bindOutfit(root,joints,team)
 return {root,joints,gun,tool,flash,pose}
}
