import {T,v,group,ball,box,cyl,beam,beamBox,put,batch,flat,glowTex,PI,tau} from './mesh.js'
const alloy=0x879db1,night=0x15223a,rivet=0x344460,navy=0x124c7a,sea=0x158fb5,
 stripe=0xffb030,orange=0xe46424,ivory=0xfff1d6,light=0x6be9ff
const plate=(o,c,x,y,z,r,l,n=20)=>cyl(o,c,x,y,z,r,l,n).rotateX(PI/2)
const torus=(o,c,x,y,z,r,t)=>put(o,new T.TorusGeometry(r,t,8,32),c,x,y,z)
function rotorPod(root,sign){
 const base=group(root,sign*1.998,1.57,0),outer=group(base)
 // Protective cowling and the independent ducted fan.
 plate(outer,night,0,0,-.16,.805,1.74,16)
 for(const [z,r,l,c] of [[-.98,.835,.192,rivet],[-.787,.85,.166,stripe],[-.407,.883,.53,navy],[-.087,.88,.072,ivory],[.21,.842,.514,sea],[.55,.84,.135,orange],[.66,.824,.136,stripe],[.766,.76,.132,rivet],[.84,.644,.053,night]]){
  plate(outer,c,0,0,z,r,l,20)
 }
 for(let j=0;j<10;j++){
  const q=group(outer);q.rotation.z=j*tau/10
  box(q,rivet,0,.84,.12,.109,.133,.94,.02)
  box(q,alloy,0,.86,.41,.088,.158,.125)
  ball(q,ivory,0,.7,.851,.052,.052,.024)
  box(q,light,0,.797,-.82,.097,.102,.41)
 }
 torus(outer,alloy,0,0,.875,.661,.045)
 const spinner=group(base,0,0,.908)
 for(let j=0;j<8;j++){
  const q=group(spinner);q.rotation.z=j*tau/8
  beamBox(q,alloy,[-.092,.148,0],[.075,.619,0],.162,.053,.017)
  box(q,navy,-.011,.41,.024,.053,.327,.036,.011).rotation.z=-.33
 }
 plate(spinner,stripe,0,0,.057,.212,.127,12)
 plate(spinner,night,0,0,.128,.141,.057,12)
 plate(spinner,light,0,0,.165,.088,.033,10)
 for(const part of [outer,spinner])batch(part,1)
 return spinner
}
function gripper(root,sign){
 const limb=group(root,1.55*sign,.583,.032)
 beam(limb,alloy,[0,.61,-.2],[0,-.27,0],.25)
 torus(limb,orange,0,.052,0,.367,.08)
 plate(limb,navy,0,0,0,.378,.621,12)
 plate(limb,stripe,0,0,.38,.26,.129,12)
 plate(limb,night,0,0,.463,.19,.067)
 for(const i of [-1,1]){
  const x=i*.31
  beamBox(limb,rivet,[x,.08,.264],[x*1.29,-.24,.81],.227,.232,.046)
  beamBox(limb,stripe,[x*1.29,-.24,.76],[x*.75,-.41,1.196],.253,.194,.036)
  box(limb,ironColor(i),x,-.41,1,.193,.146,.166,.033).rotation.y=-i*.438
 }
 return batch(limb,1)
}
const ironColor=i=>i===1?orange:night
function machine(parent){
 const root=group(parent),shell=group(root)
 root.name='潮汐守卫'
 ball(shell,navy,0,1.47,0,1.71,1.308,1.149,32)
 box(shell,rivet,0,1.804,-.48,3.24,1.85,1.25,.219)
 box(shell,night,0,1.346,.02,2.25,1.981,2.31,.32)
 box(shell,navy,0,1.51,.595,2.23,1.988,1.351,.329)
 for(const s of [-1,1]){
  box(shell,sea,s*.858,1.549,.787,.626,1.665,.768,.146).rotation.z=s*.119
  for(let j=0;j<5;j++)box(shell,night,s*.938,1.27+j*.126,1.177,.271,.064,.083).rotation.z=s*.218
  for(let j=0;j<4;j++)box(shell,ivory,s*(.437+.162*j),.66,1.025,.081,.242,.095).rotation.z=s*.43
  box(shell,stripe,.754*s,2.145,1.145,.998,.219,.219,.055).rotation.z=s*.279
  box(shell,rivet,s*.881,2.596,-.23,.251,.79,.443,.059).rotation.z=-s*.445
  beam(shell,night,[s*.94,2.65,-.21],[s*1.368,3.452,-.185],.063)
  ball(shell,orange,s*1.37,3.452,-.19,.119)
  box(shell,alloy,s*.62,.437,.235,.439,.339,1.11,.113)
  cyl(shell,night,s*.619,.177,.31,.266,.39,14)
  cyl(shell,light,s*.619,-.012,.31,.215,.133,14)
 }
 box(shell,sea,0,2.51,.084,1.43,.497,1.633,.123)
 for(let i=-2;i<=2;i++)box(shell,night,i*.215,2.557,.863,.082,.241,.181)
 box(shell,orange,0,.574,1.22,.911,.33,.227,.057)
 for(const [r,z,c] of [[.863,1.162,night],[.761,1.252,alloy],[.693,1.314,stripe],[.617,1.363,rivet]])plate(shell,c,0,1.488,z,r,.12,32)
 for(let i=0;i<12;i++){
  const q=group(shell,0,1.488,1.366);q.rotation.z=i*PI/6
  ball(q,ivory,0,.69,0,.047,.047,.036)
 }
 torus(shell,night,0,1.488,1.453,.546,.081)
 batch(shell,1)
 const core=flat(0xff5530),beacon=flat(0xffe891)
 ball(root,core,0,1.488,1.435,.521,.521,.216,24)
 torus(root,beacon,0,1.488,1.612,.298,.034)
 plate(root,night,0,1.488,1.652,.194,.031,16)
 plate(root,beacon,0,1.488,1.675,.094,.046,16)
 const flares=[],fans=[],claws=[]
 for(const side of [-1,1]){
  const jet=new T.Sprite(new T.SpriteMaterial({map:glowTex('#37dbff'),transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  jet.position.set(.62*side,-.109,.31);jet.scale.set(1.26,1.38,1);root.add(jet);flares.push(jet)
  fans.push(rotorPod(root,side));claws.push(gripper(root,side))
 }
 return s=>{
  const q=s.raid,u=q.unit,t=s.elapsed
  root.visible=!u.dead
  if(u.dead)return
  root.position.set(u.x,u.y,u.z);root.rotation.set(.053+.024*Math.sin(t*2),u.yaw,.059*Math.sin(t*2.4),'YXZ')
  for(let i=0;i<2;i++){
   fans[i].rotation.z=(i?1:-1)*t*7.71
   claws[i].rotation.x=.076*Math.sin(t*3+i)+.572*Math.exp(-u.since*2.1)
   flares[i].scale.y=1.44+.14*Math.sin(t*28+i)
  }
  core.color.set(u.hurtAge<.069?0xfff8da:q.warnings.length?0xff8919:0xfc3d21)
  beacon.color.set(q.phase===3?0xffffff:0xffea55)
 }
}
const up=v(0,1,0),edge=v(),start=v(),center=v()
function warning(parent){
 const root=group(parent)
 const ring=new T.MeshBasicMaterial({color:0xff4521,opacity:.85,transparent:true,depthWrite:false,side:T.DoubleSide})
 const shade=ring.clone();shade.opacity=.19
 const pulse=ring.clone();pulse.color.set(0xffd555)
 for(const [r,m] of [[.945,ring],[0,shade]])put(root,new T.RingGeometry(r,1,52),m,0,.023,0).rotateX(-PI/2)
 const inner=put(root,new T.RingGeometry(.94,1,48),pulse,0,.041,0).rotateX(-PI/2)
 const beam=cyl(parent,ring,0,0,0,1,1,8)
 const rocket=group(parent)
 cyl(rocket,orange,0,.39,0,.145,.71);cyl(rocket,night,0,.68,0,.188,.156)
 cyl(rocket,stripe,0,-.125,0,.019,.35,16,.151)
 batch(rocket,1)
 return (a,u)=>{
  root.visible=beam.visible=!!a;rocket.visible=!!a&&a.kind==='blast'&&a.life>0
  if(!a)return
  const k=Math.max(0,a.life/a.total),blast=a.kind==='blast'
  root.position.set(a.x,a.y,a.z);root.scale.setScalar(a.r)
  inner.scale.setScalar(Math.max(.01,k))
  ring.opacity=.66+.32*Math.cos(a.life*22)
  ring.color.set(a.life<0?0xfffcda:0xff3d2b)
  start.set(u.x,u.y+1.47,u.z)
  if(blast){
   rocket.position.set(a.x,a.y+Math.min(21,23*k),a.z)
   start.copy(rocket.position)
  }
  center.set(a.x,blast?a.y:a.aim.y,a.z)
  edge.subVectors(center,start)
  beam.position.lerpVectors(start,center,.5)
  const radius=a.life>0?.038:.219
  beam.scale.set(radius,edge.length(),radius)
  beam.quaternion.setFromUnitVectors(up,edge.normalize())
 }
}
export function sentinel(scene){
 let root,display,effects
 return s=>{
  if(!root&&s.raid){
   root=group(scene);display=machine(root);effects=Array.from({length:4},()=>warning(root))
  }
  if(!root)return
  root.visible=!!s.raid
  if(!s.raid)return
  display(s)
  effects.forEach((update,i)=>update(s.ended?null:s.raid.warnings[i],s.raid.unit))
 }
}
