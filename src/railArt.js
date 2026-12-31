import {T,PI,group,box,cyl,ball,beam,batch,flat,canvas,put} from './mesh.js'
import {escortRadius} from './rails.js'

const iron=0x2b3446,tire=0x172239,light=0xffe5a5,gold=0xf79f36,frame=0x748ba0
function wagon(scene,team){
 const teamPaint=team?0x159ddc:0xe13828,bright=team?0x75eeff:0xff924a
 const root=group(scene),body=group(root),car=group(body)
 root.name=team?'蓝队 · 追风号':'红队 · 疾火号'
 box(car,iron,0,.34,0,1.22,.23,1.86,.07)
 box(car,frame,0,.48,0,1.39,.14,1.98,.045)
 box(car,teamPaint,0,.67,0,1.24,.37,1.87,.07)
 const wheels=[]
 for(const sign of [-1,1]){
  box(car,iron,0,.47,.97*sign,1.41,.19,.1,.029)
  box(car,light,0,.64,.944*sign,1.17,.061,.042)
  box(car,iron,.628*sign,.69,0,.05,.11,1.83)
  box(car,light,.66*sign,.694,0,.035,.036,1.84)
  for(const j of [-1,1]){
   const a=group(body,sign*.58,.258,j*.62)
   wheels.push(a)
   for(const [r,w,color] of [[.263,.185,tire],[.213,.204,iron],[.081,.239,gold],[.039,.26,light]])cyl(a,color,0,0,0,r,w,18).rotateZ(PI/2)
   for(let k=0;k<6;k++)box(a,frame,0,0,0,.222,.024,.346).rotation.x=k*PI/6
   batch(a,1)
   box(car,iron,.466*sign,.76,.91*j,.18,.22,.16,.035)
   box(car,j===1?0xffea75:0xff5235,.466*sign,.772,1.004*j,.128,.13,.044,.015)
   box(car,iron,.445*sign,.42,1.03*j,.245,.21,.142,.024)
  }
 }
 // Brass pressure bottle in a timber cradle, with double retaining straps.
 for(const k of [-1,1]){
  const a=group(car,k*.24,1.07,.186)
  cyl(a,gold,0,0,0,.238,1.12,20).rotateX(PI/2)
  for(const j of [-1,1]){
   ball(a,0xffc854,0,0,j*.54,.237,.237,.136)
   cyl(a,iron,0,0,j*.361,.252,.085,20).rotateX(PI/2)
   cyl(a,frame,0,0,j*.361,.257,.038,20).rotateX(PI/2)
  }
  box(car,teamPaint,k*.57,.94,.19,.1,.296,1.307,.028)
  for(let j=-1;j<=1;j++)box(car,light,k*.628,.943,.19+j*.221,.021,.268,.09).rotation.x=.4
 }
 box(car,iron,0,1.006,-.644,1.12,.43,.413,.043)
 box(car,teamPaint,0,1.043,-.7,1.035,.37,.397,.046)
 for(let i=0;i<4;i++)box(car,iron,-.314,1.17-.057*i,-.91,.241,.024,.024,.005)
 for(const i of [-1,1])beam(car,light,[.26*i,1.03,-.921],[0,1.16,-.921],.034)
 const lampMat=flat(bright),lamp=group(body,0,1.265,-.67)
 cyl(car,iron,0,1.257,-.67,.164,.067,20)
 cyl(lamp,lampMat,0,.105,0,.113,.16,20);ball(lamp,lampMat,0,.18,0,.113,.07,.113)
 cyl(lamp,iron,0,.03,0,.134,.05)
 batch(car,1)
 const signMat=new T.MeshBasicMaterial({map:canvas(256,256,(c,w,h)=>{
  c.fillStyle=team?'#136caa':'#cd3927';c.fillRect(0,0,w,h)
  c.strokeStyle='#fff0bf';c.lineWidth=14;c.strokeRect(7,7,242,242)
  c.fillStyle='#fff0bf';c.font='italic 1000 139px sans-serif';c.textAlign='center';c.fillText(team?'02':'01',122,178)
 })})
 for(const side of [-1,1])put(car,new T.PlaneGeometry(.326,.326),signMat,side*.658,.947,-.595).rotation.y=side*PI/2
 const glow=new T.MeshBasicMaterial({color:teamPaint,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.44})
 const ring=put(root,new T.RingGeometry(escortRadius-.107,escortRadius,80),glow,0,.057,0)
 ring.rotation.x=-PI/2
 ring.frustumCulled=false
 const vertices=ring.geometry.attributes.position
 vertices.setUsage(T.DynamicDrawUsage)
 let lastPosition=-10,lastPath=null
 function hugTerrain(a){
  if(lastPath===a.path&&Math.abs(a.position-lastPosition)<.09)return
  lastPath=a.path;lastPosition=a.position
  const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw)
  for(let j=0;j<vertices.count;j++){
   const u=vertices.getX(j),v=vertices.getY(j)
   const y=a.path.ground(a.x+u*cos-v*sin,a.z-u*sin-v*cos,a.y+1.1)
   vertices.setZ(j,Number.isFinite(y)?Math.max(-1.4,y-a.y):0)
  }
  vertices.needsUpdate=true
 }
 const shade=put(root,new T.PlaneGeometry(2,2.85),new T.MeshBasicMaterial({map:canvas(128,128,c=>{
  const g=c.createRadialGradient(64,64,12,64,64,64)
  g.addColorStop(0,'#080e23af');g.addColorStop(1,'#141a2600');c.fillStyle=g;c.fillRect(0,0,128,128)
 }),transparent:true,depthWrite:false}),0,.041,0)
 shade.rotation.x=-PI/2
 // The striped finish must clear a jumping player's eye line. Extend
 // the feet into the sloping verge on both sides of the rails.
 const finish=group(scene)
 for(const dir of [-1,1]){
  cyl(finish,iron,dir*2.3,1.5,0,.054,4.18)
  for(let k=0;k<10;k++)cyl(finish,k%2?light:teamPaint,dir*2.3,.03+k*.34,0,.068,.338)
  cyl(finish,iron,dir*2.3,-.07,0,.113,.82)
  ball(finish,gold,dir*2.3,3.64,0,.125)
 }
 for(let i=0;i<20;i++)for(let j=0;j<2;j++)
  box(finish,(i+j)%2?light:iron,(i-9.5)*.23,3.21+j*.23,0,.231,.231,.036)
 for(const y of [3.08,3.57])box(finish,teamPaint,0,y,0,4.66,.055,.08)
 batch(finish,1)
 const ahead={},behind={}
 return (a,time)=>{
  root.visible=finish.visible=!!a
  if(!a)return
  const f=a.finish
  finish.position.set(f.x,f.y,f.z);finish.rotation.y=f.yaw
  root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw
  a.path.sample(a.position-.66,behind);a.path.sample(a.position+.66,ahead)
  body.rotation.x=-Math.atan2(ahead.y-behind.y,Math.hypot(ahead.x-behind.x,ahead.z-behind.z))
  hugTerrain(a);shade.rotation.x=body.rotation.x-PI/2
  glow.color.set(a.blocked?0xffbc33:teamPaint);glow.opacity=.67+Math.sin(time*4)*.19
  for(const aWheel of wheels)aWheel.rotation.x=a.position/.264
  lampMat.color.set(a.blocked?0xffbc33:a.speed&&Math.sin(time*10)>0?0xfff392:bright)
 }
}
export function convoys(scene){
 let art
 return s=>{
  if(!art&&s.carts)art=[wagon(scene,0),wagon(scene,1)]
  if(art)art.forEach((update,i)=>update(s.carts?.[i],s.elapsed))
 }
}
