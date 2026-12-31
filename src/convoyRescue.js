import {T,PI,tau,group,beam,beamBox,cyl,box,ball,flat,put,batch,glowTex,clamp} from './mesh.js'
import {pad} from './mesaPlan.js'
const iron=0x39475a,ink=0x182437,bronze=0xb56c3b,cream=0xffe6b9,navy=0x19496a,steel=0x91b6be,orange=0xec551e,gold=0xfaaa2e
const lamp=flat(0xffbc3e),hot=flat(0xff4028),white=flat(0xffffcd),mint=flat(0x6bffe3)
const disk=(o,c,x,y,z,r,h,segments=16)=>cyl(o,c,x,y,z,r,h,segments).rotateX(PI/2)
const ring=(o,c,x,y,z,r,w)=>put(o,new T.TorusGeometry(r,w,7,24),c,x,y,z)
function frame(parent,brute){
 const o=group(parent),main=brute?orange:navy,edge=brute?gold:steel
 const body=group(o),alloy=group(body)
 box(alloy,ink,0,.815,0,.459,.238,.283,.053)
 for(let j=0;j<3;j++)cyl(alloy,j%2?ink:bronze,0,.939+j*.057,0,.161,.047,10)
 box(alloy,iron,0,1.203,0,.509,.442,.383,.113)
 box(alloy,main,0,1.337,.063,.592,.273,.403,.074)
 box(alloy,edge,0,1.415,.085,.554,.061,.382,.021)
 box(alloy,ink,0,1.224,.209,.36,.247,.134,.047)
 disk(alloy,bronze,0,1.245,.278,.124,.049)
 disk(alloy,ink,0,1.245,.306,.091,.014)
 for(let j=-1;j<=1;j++)box(alloy,lamp,0,1.245+j*.046,.318,.112,.017,.012)
 for(const s of [-1,1]){
  cyl(alloy,bronze,.209*s,1.261,-.199,.079,.43,9)
  cyl(alloy,iron,.209*s,1.486,-.199,.091,.074,9)
  for(const t of [-1,1])box(alloy,cream,s*.202,1.362+t*.042,.257,.071,.035,.02).rotation.z=-.35*s
  ball(alloy,edge,.256*s,1.132,.145,.039,.041,.042,8)
 }
 cyl(alloy,ink,0,1.5,0,.133,.169,12)
 box(alloy,main,0,1.667,.06,.39,.332,.352,.1)
 disk(alloy,iron,0,1.664,.198,.185,.153,17)
 ring(alloy,edge,0,1.664,.284,.139,.022)
 disk(alloy,ink,0,1.664,.294,.119,.036)
 disk(alloy,brute?hot:lamp,0,1.664,.319,.081,.037)
 ball(alloy,white,-.007,1.674,.334,.047,.047,.022,10)
 cyl(alloy,edge,0,1.816,.034,.218,.061,12,.18)
 box(alloy,main,0,1.804,.182,.415,.039,.273,.016)
 if(brute)for(const i of [-1,1]){
  beam(alloy,cream,[i*.162,1.703,.049],[i*.29,1.828,.069],.071,.045)
  beam(alloy,cream,[i*.29,1.828,.069],[i*.327,1.983,.117],.046,.008)
 }
 batch(alloy,1)
 const limbs=[]
 for(const side of [-1,1]){
  const arm=group(body,side*.346,1.344,0)
  ball(arm,ink,0,0,0,.151,.155,.165)
  box(arm,main,0,.036,0,.233,.231,.33,.054)
  box(arm,edge,side*.092,.069,0,.061,.139,.329,.024)
  beam(arm,bronze,[0,-.051,0],[side*.055,-.3,.048],.084)
  ball(arm,iron,side*.055,-.304,.048,.099)
  beam(arm,main,[side*.055,-.303,.045],[side*.04,-.45,.285],.114,.081)
  box(arm,ink,side*.042,-.455,.282,.165,.171,.176,.038)
  if(side===-1){
   beam(arm,bronze,[side*.044,-.753,.223],[side*.044,.218,.492],.032)
   beam(arm,iron,[side*.044,.095,.455],[side*.044,.264,.515],.067)
   box(arm,gold,side*.04,.156,.51,.188,.148,.246,.043)
   beam(arm,edge,[side*.04,.16,.481],[side*.04,.263,.179],.098,.016)
   beam(arm,edge,[side*.04,.16,.549],[side*.04,.122,.831],.101,.019)
  }else for(let j=0;j<3;j++){
   beam(arm,steel,[j*.041,-.384,.298],[j*.045,-.4,.46],.027,.017,7)
   beam(arm,steel,[j*.045,-.4,.46],[j*.044,-.539,.429],.018,.011,7)
  }
  batch(arm,1)
  const leg=group(o,side*.157,.806,0),thigh=group(leg),shin=group(leg,0,-.359,0),knee=group(shin),boot=group(shin,0,-.369,0)
  cyl(thigh,ink,0,-.155,0,.082,.339,10)
  cyl(thigh,edge,0,-.185,0,.104,.147,9,.089)
  box(thigh,main,.04*side,-.15,.026,.12,.24,.172,.024)
  ball(knee,iron,0,0,0,.117,.115,.11)
  cyl(knee,bronze,0,-.19,0,.089,.359,9)
  box(knee,main,0,-.148,.046,.177,.271,.147,.034)
  box(knee,gold,0,-.118,.129,.15,.046,.033)
  box(boot,ink,0,.006,.057,.222,.142,.32,.036)
  box(boot,edge,0,.025,.164,.226,.111,.154,.029)
  batch(thigh,1);batch(knee,1);batch(boot,1)
  limbs.push({side,arm,leg,shin,boot})
 }
 return {o,update(b){
  o.position.set(b.x,b.y,b.z);o.rotation.y=b.yaw
  const phase=b.phase,k=b.moving
  body.position.y=k*(-.032+.031*Math.cos(phase*2))
  body.rotation.x=.133*k+Math.max(0,1-b.hurtAge*9)*-.31
  body.rotation.z=.055*k*Math.sin(phase)
  const t=b.since,hit=t<(brute?.72:.54)
  for(const {side,leg,shin,boot,arm} of limbs){
   const a=phase+(side===1?PI:0),lift=Math.max(0,Math.sin(a))
   const stride=k*.766*Math.cos(a),bend=.33+.81*k*lift
   leg.rotation.x=stride-bend*.5;shin.rotation.x=bend
   leg.position.y=.804-.106*k*Math.abs(Math.cos(a))-.026*k
   boot.rotation.x=-(leg.rotation.x+shin.rotation.x)
   arm.rotation.z=side*.129
   arm.rotation.x=side===-1&&hit?-.32-1.22*Math.sin(Math.min(PI,t/(brute?.37:.225)*PI/2)): -.21-.51*stride
  }
 }}
}
function airlift(root){
 const vehicle=group(root),hull=group(vehicle),rotor=group(vehicle,0,1.978,-.12),tail=group(vehicle,.36,.677,-5.927)
 const paint=0xf2ac24,red=0xc73822,panes=0x25455a
 ball(hull,paint,0,.3,.311,1.44,1.338,2.263,24)
 box(hull,paint,0,.27,-.74,2.69,2.24,2.586,.482)
 box(hull,ink,0,-.698,-.24,2.26,.529,2.768,.239)
 ball(hull,iron,0,.561,1.256,1.38,1.099,1.5,24)
 ball(hull,panes,0,.654,1.336,1.345,.958,1.472,24)
 box(hull,paint,0,.44,2.733,.114,1.1,.109,.039)
 ball(hull,paint,0,-.126,1.716,1.255,.592,1.045,18)
 disk(hull,iron,0,-.197,2.759,.265,.158)
 disk(hull,white,0,-.194,2.83,.191,.048)
 box(hull,iron,0,1.42,-.47,1.817,.618,1.91,.272)
 cyl(hull,steel,0,1.72,-.12,.122,.637)
 for(const j of [-1,1]){
  box(hull,red,1.334*j,.42,-.546,.133,1.664,2.52,.05)
  box(hull,cream,1.405*j,.401,-.43,.046,1.53,1.958,.019)
  box(hull,panes,1.437*j,.75,-.41,.062,.672,1.734,.027)
  box(hull,iron,1.479*j,.741,-.43,.051,.66,.106)
  box(hull,red,1.446*j,.045,-.343,.094,.178,.65)
  box(hull,red,1.447*j,.045,-.343,.095,.642,.18)
  box(hull,cream,1.589*j,.37,-1.671,.432,.574,1.66,.188)
  disk(hull,ink,1.584*j,.345,-2.493,.221,.211)
  disk(hull,steel,1.58*j,.355,-2.57,.175,.174)
  box(hull,iron,1.996*j,.554,-1.352,1.064,.132,1.234,.055)
  ball(hull,j===1?hot:mint,2.482*j,.551,-1.236,.092)
  for(const z of [-1.122,.932]){
   beam(hull,iron,[j*.75,-.694,z],[j*1.19,-1.49,z],.092,.083)
  }
  beam(hull,ink,[1.19*j,-1.49,-1.857],[1.19*j,-1.49,1.671],.088)
  beam(hull,ink,[1.19*j,-1.49,1.658],[1.19*j,-1.273,2.167],.091,.066)
  beam(hull,iron,[.67*j,-.764,-.13],[.687*j,-3.92,.067],.035)
  box(hull,steel,j*.58,1.595,-1.083,.512,.435,1.291,.13)
  disk(hull,ink,j*.571,1.624,-1.752,.177,.235)
 }
 for(let j=0;j<8;j++)beam(hull,steel,[-.68,-1.25-j*.371,0],[.68,-1.25-j*.371,0],.031,.031,6)
 beam(hull,paint,[0,.231,-1.198],[0,.635,-6.104],.879,.196,12)
 box(hull,red,0,.974,-5.9,.135,1.859,.733,.046).rotation.x=-.261
 box(hull,cream,0,.717,-5.169,2.219,.112,.819)
 beam(hull,ink,[-.2,.677,-5.927],[.51,.677,-5.927],.123)
 ball(hull,hot,0,1.917,-6.13,.091)
 batch(hull,1)
 cyl(rotor,ink,0,0,0,.327,.252,16)
 for(let j=0;j<4;j++){
  const holder=group(rotor);holder.rotation.y=j*PI/2
  box(holder,ink,.123,0,2.589,.263,.061,5.131)
  box(holder,cream,.13,.001,4.661,.271,.067,.211)
  box(holder,gold,.13,.002,5.091,.274,.068,.271)
  const blade=group(tail);blade.rotation.x=j*PI/2
  box(blade,ink,0,0,.415,.08,.091,.831)
  box(blade,red,0,0,.821,.083,.093,.163)
 }
 batch(rotor,1);batch(tail,1)
 const blur=new T.MeshBasicMaterial({color:ink,transparent:true,opacity:.092,depthWrite:false,side:T.DoubleSide})
 put(rotor,new T.RingGeometry(.93,5.165,48),blur,0,.012,0).rotation.x=PI/2
 const zone=group(root,pad.x,.033,pad.z)
 const ringMat=new T.MeshBasicMaterial({color:0x5affc7,transparent:true,opacity:.84,depthWrite:false,side:T.DoubleSide})
 put(zone,new T.RingGeometry(pad.r-.158,pad.r,54),ringMat,0,0,0).rotation.x=-PI/2
 for(let j=0;j<12;j++){
  const m=group(zone);m.rotation.y=j*PI/6
  for(const t of [-1,1])beamBox(m,ringMat,[t*.28,.035,pad.r-.314],[0,.041,pad.r-.62],.065,.047)
 }
 const light=new T.MeshBasicMaterial({color:0x5affc7,transparent:true,opacity:.097,depthWrite:false,side:T.DoubleSide})
 put(zone,new T.CylinderGeometry(1.01,pad.r,4.6,32,1,true),light,0,2.3,0)
 const lampTex=new T.SpriteMaterial({map:glowTex('#ffd575'),transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const spot=new T.Sprite(lampTex);spot.position.set(0,-.22,2.85);spot.scale.setScalar(2.053);vehicle.add(spot)
 return (q,t)=>{
  const eta=q.arrival-t
  vehicle.visible=eta<11;zone.visible=q.landed
  if(!vehicle.visible)return
  const k=clamp(eta/11,0,1),approach=k*k*(3-2*k)
  vehicle.position.set(pad.x+approach*36,5.59+approach*9.1+.148*Math.cos(2.23*t),pad.z+approach*6.9)
  vehicle.rotation.set(-.04+.022*Math.cos(t*3)+k*.21,-.79-k*.59,.046*Math.sin(t*2.81))
  rotor.rotation.y=t*38;tail.rotation.x=t*64
  lampTex.opacity=.65+.22*Math.cos(t*4)
  zone.rotation.y=t*.58
  ringMat.color.set(q.blocked?0xff4b32:0x61ffcb)
  light.color.copy(ringMat.color)
  light.opacity=.07+.027*Math.cos(t*3.5)
 }
}
function makeRescue(scene){
 const root=group(scene)
 root.name='驿站接应'
 const machines=Array.from({length:5},()=>frame(root,false)),elite=frame(root,true),fly=airlift(root)
 const tags=Array.from({length:5},()=>{
  const u=group(root);disk(u,iron,0,0,0,.345,.077)
  disk(u,mint,0,0,.045,.295,.046)
  for(const a of [0,PI*.5])box(u,ink,0,0,.085,.43,.138,.061,.022).rotation.z=a
  return batch(u,1)
 })
 function update(s,camera){
  const q=s.evac
  root.visible=!!q
  if(!q)return
  fly(q,s.elapsed);elite.o.visible=false
  for(const [i,b] of s.fighters.slice(5).entries()){
   machines[i].o.visible=!b.dead&&!b.brute
   if(b.dead)continue
   const rig=b.brute?elite:machines[i]
   rig.o.visible=true;rig.update(b)
  }
  for(const [i,b] of s.fighters.slice(0,5).entries()){
   const marker=tags[i]
   marker.visible=!!b.dead
   if(!b.dead)continue
   marker.position.set(b.x,b.y+1.34+.099*Math.sin(s.elapsed*4.7),b.z)
   marker.quaternion.copy(camera.quaternion)
  }
 }
 return update
}
// Build articulated rescue craft and enemies only when a rescue starts.
export function rescueArt(scene,camera){
 let update
 return s=>{
  if(s.evac&&!update)update=makeRescue(scene)
  update?.(s,camera)
 }
}
