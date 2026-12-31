import {group,mirror,sides,loft,ball,sweep,line,disc,box,ring,PI,tau,steel,silver,gold,light} from './sculpt.js'
import {portrait,lock,clothPanel} from './vanguardFace.js'

const warm=0xee9d6d,copper=0xb45129,auburn=0x803426,shade=0x50212a
const yellow=0xfcae23,rubber=0x19283c,band=0x31465b,brass=0xb87631,ivory=0xfff3ce
const rescue={
 role:0,shape:2.67,skin:warm,hair:shade,browLight:0xa44b2a,socket:0x9e4738,
 skull:[
  [-162,3,86,80,74],[-160,45,120,66,43],[-154,77,133,50,2],[-140,100,138,36,-27],
  [-119,116,134,26,-55],[-89,120,131,15,-83],[-60,120,128,6,-97],[-31,131,125,2,-114],
  [-10,131,122,1,-121],[8,128,121,1,-127],[33,133,126,0,-129],[71,130,123,0,-121],
  [109,112,107,-2,-107],[142,70,67,-3,-78],[158,3,-1,-4,-8]
 ],
 ridge:[[-72,0,16],[-62,1,14],[-54,20,20],[-49,36,24],[-39,40,23],[-28,36,17],[-9,24,15],[13,16,14],[27,8,20],[43,0,25]],
 wing:[23,-48,11.5,10.2],
 eye:[20,90,-6,6.1,10.5,11.6,14.2,51.5],iris:[0x145878,0x54d8ef],
 lip:[60,-89,7.5,6.5],
 brow:(u,s)=>[10+96*u,12+15.8*Math.sin(u*1.98)-4.8*u**9+s*2.6,1+12.7*Math.sin(PI*u)**.43*(1-.41*u**3)]
}
function hair(o){
 loft(o,shade,[[-89,70,38,-70],[-70,96,56,-66],[-14,124,81,-52],[35,134,106,-28],[77,122,103,-22]],28,.88)
 for(const s of sides){
  const a=mirror(o,s)
  // Short swept auburn locks cut away from the ear and tucked under the brim.
  for(let j=0;j<6;j++){
   const angle=.25*j+.24,x=130*Math.cos(angle),z=-138*Math.sin(angle)
   lock(a,j%2?0x713027:auburn,copper,[[x,51,z,13],[x,8,z,26,12],[x*.91,-37,z-3,19,11],[x*.81,-73-j*3,z*.92,2]],[1,0,-.45])
  }
  lock(a,0x612225,copper,[[101,79,49,16],[115,53,52,25,15],[126,17,44,17,11],[123,-26,47,2,3]],[1,0,.5],true)
  lock(a,auburn,0xe57937,[[98,71,68,9],[121,40,66,14,9],[130,26,47,10,7],[133,0,24,.5]],[1,0,.42],true)
  lock(a,0x98412b,copper,[[80,68,83,8],[98,49,91,14,10],[122,29,70,5],[122,21,57,.4]],[.7,0,.73])
  const ear=group(a,132,-19,5)
  ear.rotation.y=.76;ear.rotation.z=-.21
  ball(ear,warm,0,0,0,25,43,16,16)
  ball(ear,0xb9614a,5,3,10,16,32,12,14)
  sweep(ear,0xffac79,[[-9,20,12,4],[6,32,10,6],[17,21,11,6],[19,1,11,5],[13,-16,12,4],[3,-28,9,3]],8,3)
  sweep(ear,0xee8963,[[4,-18,17,2],[12,6,19,4],[5,20,19,4],[-4,15,18,1]],7,3)
  ball(ear,warm,-3,-3,18,6,10,6)
 }
 lock(o,auburn,0xd86338,[[-90,85,47,13],[-84,62,98,21,11],[-61,48,119,10,6],[-45,45,125,.4]],[0,0,1],true)
}
function helmet(o,pal){
 const cap=group(o,0,69,-7)
 cap.rotation.x=-.045
 // The brim flares and drops towards the neck. An identical section around
 // the rubber bead keeps the underside closed at all viewing angles.
 const brim=(t,r,h)=>{
  const c=Math.cos(t),s=Math.sin(t),rear=(1-c)*.5
  return [s*(145+r*38),h-r*(4+19*rear*rear)+6*r*Math.cos(2*t),-8-11*r+c*(161+r*42)]
 }
 const section=[[0,-19,rubber],[.83,-19,rubber],[.98,-17,rubber],[1,-12,band],[1,-8,yellow],[.96,-3,0xffca47],[.19,5,yellow],[0,12,yellow]]
 clothPanel(cap,64,section.length-1,(u,v)=>{
  const [r,h,color]=section[Math.round(v*(section.length-1))]
  return [...brim(u*tau,r,h),color]
 },true)
 loft(cap,yellow,[[-11,147,158],[23,155,163],[53,154,159],[79,148,149],[106,130,128],[129,99,101],[142,61,66],[146,10,13]],44)
 loft(cap,band,[[7,156,168],[12,158,169],[33,157,166],[36,154,161]],48)
 loft(cap,ivory,[[14,159,170],[24,158,168]],48)
 const rib=[[0,20,-157,16,13],[0,81,-146,16,14],[0,134,-98,17,16],[0,153,-18,21,13],[0,151,48,21,11],[0,127,102,18,10],[0,76,150,15,8]]
 sweep(cap,0xdc6f13,rib,12,4,[0,1,0])
 sweep(cap,0xffbf39,rib.map(([x,y,z,w,h])=>[x,y+3,z,w*.59,h]),10,4,[0,1,0])
 for(const s of sides){
  const a=mirror(cap,s)
  sweep(a,0xffc144,[[114,41,-103,6],[102,96,-95,7],[70,134,-50,8],[66,141,28,8],[87,113,87,7],[120,41,103,3]],9,3,[1,0,0])
  const guard=group(a,143,-57,-59)
  guard.rotation.y=PI*.5
  box(guard,rubber,0,0,0,81,72,26,10)
  box(guard,band,0,0,13,74,62,13,6)
  box(guard,yellow,0,0,20,65,50,9,4)
  for(let j=-1;j<=1;j++)box(guard,brass,0,j*12,26,40,5,3,1)
  const clip=group(a,157,22,0)
  clip.rotation.y=PI*.5
  box(clip,rubber,0,0,0,50,46,11,4)
  disc(clip,steel,0,0,6,18,6,10)
  disc(clip,pal.main,0,0,10,13,7,10)
  box(clip,ivory,0,0,15,16,4,3)
  const vent=group(a,146,68,-24)
  vent.rotation.y=PI*.5+.16;vent.rotation.x=-.24
  for(const k of [-1,0,1]){
   disc(vent,brass,k*20,0,k?-1:1,8.1,11,12)
   disc(vent,rubber,k*20,0,k?5:7,5.3,3,12)
  }
 }
 // Enclosed twin LED lenses, fasteners and a short cast visor.
 const lamp=group(cap,0,51,158)
 lamp.rotation.x=-.12
 box(lamp,rubber,0,0,0,114,68,35,11)
 box(lamp,band,0,0,16,107,59,13,6)
 box(lamp,0x152135,0,0,23,88,47,7,3)
 for(const s of sides){
  const a=group(lamp,s*21,0,27)
  disc(a,steel,0,0,0,20,6,24)
  ring(a,gold,0,0,3,16,2.5)
  disc(a,light,0,0,3,14,2,20)
  ball(a,0xfffced,0,0,5,12.1,12.1,5,16)
  for(const k of sides)disc(lamp,silver,s*47,k*14,24,2.7,3,7)
 }
 box(lamp,rubber,0,31,11,116,8,46,3)
 box(lamp,pal.main,0,35,18,51,4,22,1)
 box(cap,band,0,9,-169,117,26,14,4)
 for(let j=-1;j<=1;j++)box(cap,ivory,j*30,9,-177,18,13,3)
}
export function rescueHead(parent,pal){
 const o=portrait(parent,rescue)
 hair(o);helmet(o,pal)
}
