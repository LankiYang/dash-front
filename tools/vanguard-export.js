// Browser-side export following crew-export.js. Bake the live node hierarchy,
// then check all keyed transforms and the reconstructed facial surfaces on reload.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeFighter} from '../src/actors.js'
import {kits} from '../src/loadout.js'
import {flinchAt} from '../src/actionTracks.js'

const tau=2*Math.PI,period=tau/3
const props={position:T.VectorKeyframeTrack,quaternion:T.QuaternionKeyframeTrack,scale:T.VectorKeyframeTrack}
const countTriangles=o=>(o.geometry.index?.count??o.geometry.attributes.position.count)/3
const defaults={x:0,y:0,z:0,yaw:0,clock:0,phase:0,moving:0,carry:1,since:5,launcher:0}
function motions(role){
 const kit=kits[role],time=role===2?.68:.8
 return [
  {id:'Idle',label:'持枪待机',time:period,loop:true,pose:u=>({clock:period*u,carry:1,aim:.021*Math.sin(tau*u)})},
  {id:'Aim',label:'举枪瞄准',time:.4,pose:u=>({carry:1-u*u*(3-2*u)})},
  {id:'AimIdle',label:'据枪呼吸',time:period,loop:true,pose:u=>({clock:period*u,aim:.012*Math.sin(tau*u)})},
  {id:'Run',label:'原地跑动',time:tau/11,loop:true,pose:u=>({moving:1,phase:u*tau,vz:kit.speed,carry:1})},
  {id:'Fire',label:'开火及回位',time,pose:u=>{
   const elapsed=Math.max(0,time*u-.066),shot=role===2?Math.min(3,Math.floor(elapsed/.116)):0
   return {since:time*u<.066?4:elapsed-shot*.116,ammo:[kit.mag-shot-1]}
  }},
  {id:'Reload',label:'装填及回位',time:kit.reload,pose:u=>({loading:u,reloadProgress:u,duration:kit.reload,reload:kit.reload*(1-u)})},
  ...[false,true].map(back=>({
   id:back?'HitBack':'HitFront',label:back?'背面受击':'正面受击',time:.86,
   pose:u=>({carry:1,hurtAge:.86*u-.147,hurtSide:back?-1:1,hurtBack:back})
  })),
  {id:'Jump',label:'原地收腿与落地准备',time:.72,pose:u=>({carry:1,onFloor:u===0||u===1,vy:6.42*(1-2*u)})}
 ]
}
// Mirroring in the runtime shader is double-sided. Align the exported triangle
// winding with the authored normals for tools that enable back-face culling.
function orient(g){
 const {position:p,normal:n}=g.attributes,indices=g.index?.array
 if(!indices)return
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),s=a.clone(),d=a.clone()
 for(let i=0;i<indices.length;i+=3){
  a.fromBufferAttribute(p,indices[i])
  b.fromBufferAttribute(p,indices[i+1]).sub(a)
  c.fromBufferAttribute(p,indices[i+2]).sub(a)
  s.fromBufferAttribute(n,indices[i])
  s.add(d.fromBufferAttribute(n,indices[i+1])).add(d.fromBufferAttribute(n,indices[i+2]))
  if(b.cross(c).dot(s)<0){
   const tmp=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=tmp
  }
 }
}
function prepare(actor,role,team){
 const scene=new T.Scene(),pairs=[],materials=new Map()
 let triangles=0,meshes=0
 const names=new Set()
 function mesh(src,name,parent){
  const g=src.geometry.clone(),attrs=g.attributes,m=src.material
  if(attrs.dye)g.setAttribute('color',attrs.dye)
  for(const key of Object.keys(attrs))if(!['position','normal','color','uv'].includes(key))g.deleteAttribute(key)
  if(!attrs.normal)g.computeVertexNormals()
  const color=attrs.color,normal=attrs.normal
  for(let i=0;i<normal.count;i++){
   if(normal.getX(i)**2+normal.getY(i)**2+normal.getZ(i)**2<1e-10)normal.setXYZ(i,0,1,0)
   if(color)for(let j=0;j<3;j++)color.setComponent(i,j,T.MathUtils.clamp(color.getComponent(i,j),0,1))
  }
  g.normalizeNormals()
  orient(g)
  for(const a of Object.values(g.attributes))if(!a.array.every(Number.isFinite))throw Error('Invalid surface '+name)
  const metal=parent.name==='gun'||parent.name==='Load'||parent.name==='Latch'
  const key=m.uuid+metal
  if(!materials.has(key)){
   const mat=new T.MeshStandardMaterial({
    color:m.color??0xffffff,vertexColors:!!color,roughness:metal?.59:.81,
    metalness:metal?.23:0,side:T.DoubleSide
   })
   mat.name=parent.name+'_Surface_'+materials.size
   materials.set(key,mat)
  }
  triangles+=countTriangles(src);meshes++
  return new T.Mesh(g,materials.get(key))
 }
 function visit(src,parent){
  if(src.isSprite||src.isLight||src.name==='Rounds8')return
  const label=src===actor.root?['Rescue','','Assault','Medic'][role]+'_'+(team?'Blue':'Red'):
   src.name.replace(/-1$/,'_R').replace(/1$/,'_L')||parent.name+(src.isMesh?'_Mesh':'_Pivot')
  let name=label
  if(names.has(name))name+='_'+pairs.length
  names.add(name)
  const dst=src.isMesh?mesh(src,name,parent):new T.Group()
  dst.name=name
  parent.add(dst)
  for(const key of Object.keys(props))dst[key].copy(src[key])
  pairs.push({src,dst})
  for(const ch of src.children)visit(ch,dst)
 }
 actor.pose(defaults)
 // Convert the crossbow's runtime visibility toggle to portable scale keys.
 if(role===3){
  const bolt=actor.gun.children.find(o=>o.isGroup&&!o.name&&o.children[0]?.geometry.attributes.position.count===24)
  if(!bolt)throw Error('Missing crossbow bolt')
  bolt.name='Bolt'
  const pose=actor.pose
  actor.pose=b=>{pose(b);bolt.scale.setScalar(bolt.visible?1:.00001)}
 }
 visit(actor.root,scene)
 return {pairs,scene,meshes,triangles,materials:materials.size}
}
function sample(actor,c,u){
 const b={...defaults,carry:0,...c.pose(u)}
 actor.pose(b);actor.root.updateMatrixWorld(true)
 return b
}
function addTarget(mesh,delta,name){
 const g=mesh.geometry,values=new T.BufferAttribute(delta,3)
 values.name=name
 g.morphTargetsRelative=true
 ;(g.morphAttributes.position??=[]).push(values)
}
// Five additive shapes reproduce the full continuous expression. LidArc is the
// quadratic correction at half closure, keeping the lid outside the eye.
function faceRig(actor,pair,role){
 const {src,dst}=pair,rest=dst.geometry.attributes.position.array
 function target(name,pose){
  actor.pose({...defaults,blink:0,...pose})
  const p=src.geometry.attributes.position.array,delta=p.map((x,i)=>x-rest[i])
  addTarget(dst,delta,name)
  return delta
 }
 const closed=target('Blink',{blink:1}),arc=target('LidArc',{blink:.5})
 for(let i=0;i<arc.length;i++)arc[i]-=.5*closed[i]
 target('Concentrate',{carry:0})
 target('Flinch',{flinch:1,hurtSide:1})
 target('FlinchBack',{flinch:1,hurtSide:-1})
 dst.updateMorphTargets()
 pair.weights=b=>{
  const period=3.41+role*.215,dt=(b.clock+period-1.14-role*.31)%period
  const blink=dt<.063?dt/.063:dt<.088?1:1-(dt-.088)/.112
  const focus=T.MathUtils.smoothstep(1-b.carry,.012,.988),hit=flinchAt(b.hurtAge)
  const q=Math.min(1,Math.max(T.MathUtils.smoothstep(blink,0,1),hit*1.025,focus*.131))
  return [q,4*q*(1-q),focus,b.hurtSide<0?0:hit,b.hurtSide<0?hit:0]
 }
}
// The cloth is sampled directly from the game. Add a direction only when the
// existing orthogonal basis cannot represent a frame within 0.1 millimetre.
function hemRig(actor,pair,moves){
 const {src,dst}=pair,rest=dst.geometry.attributes.position.array
 const basis=[],buffer=new Float64Array(rest.length)
 function project(build){
  const p=src.geometry.attributes.position.array
  for(let i=0;i<p.length;i++)buffer[i]=p[i]-rest[i]
  const weights=[]
  for(const {v,n} of basis){
   let dot=0
   for(let i=0;i<p.length;i++)dot+=v[i]*buffer[i]
   const w=dot/n
   weights.push(w)
   for(let i=0;i<p.length;i++)buffer[i]-=w*v[i]
  }
  if(build){
   let max=0,n=0
   for(const x of buffer){max=Math.max(max,Math.abs(x));n+=x*x}
   if(max>.0001)basis.push({v:buffer.slice(),n})
  }
  return weights
 }
 for(const c of moves)for(let j=0;j<=c.steps;j++){
  sample(actor,c,j/c.steps);project(true)
 }
 for(const [i,{v}] of basis.entries())addTarget(dst,Float32Array.from(v),'Hem'+(i+1))
 dst.updateMorphTargets();pair.weights=()=>project(false)
}
function bake(actor,pairs,c){
 const n=c.steps,times=Array.from({length:n+1},(_,i)=>i*c.time/n)
 const parts=pairs.flatMap(({src,dst})=>Object.keys(props).map(key=>({src,dst,key,rest:dst[key].toArray(),values:[]})))
 const morphs=pairs.filter(p=>p.weights).map(p=>({...p,values:[]}))
 for(let i=0;i<=n;i++){
  const b=sample(actor,c,c.loop&&i===n?0:i/n)
  for(const p of morphs)p.values.push(...p.weights(b))
  for(const {src,key,values} of parts){
   const a=src[key].toArray()
   if(key==='quaternion'&&values.length&&a.reduce((dot,x,k)=>dot+x*values[values.length-4+k],0)<0)
    for(let k=0;k<4;k++)a[k]=-a[k]
   values.push(...a)
  }
 }
 const tracks=[]
 for(const {dst,values} of morphs){
  if(!values.every(Number.isFinite))throw Error('Invalid expression '+c.id)
  if(values.some(w=>w!==0))tracks.push(new T.NumberKeyframeTrack(dst.name+'.morphTargetInfluences',times,values))
 }
 for(const {dst,key,rest,values} of parts){
  if(!values.every(Number.isFinite))throw Error('Invalid '+c.id+' '+dst.name)
  if(!values.some((x,i)=>Math.abs(x-rest[i%rest.length])>1e-7))continue
  tracks.push(new props[key](dst.name+'.'+key,times,values).optimize())
 }
 return new T.AnimationClip(c.id,c.time,tracks)
}
function surfaceError(src,node){
 const p=src.geometry.attributes.position.array,rest=node.geometry.attributes.position.array
 const weights=node.morphTargetInfluences,targets=node.geometry.morphAttributes.position
 let err=0
 for(let i=0;i<p.length;i++){
  let x=rest[i]
  for(let j=0;j<weights.length;j++)x+=weights[j]*targets[j].array[i]
  err=Math.max(err,Math.abs(x-p[i]))
 }
 return err
}
async function verify(bytes,model,actor,moves){
 const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'')
 const mixer=new T.AnimationMixer(scene)
 let meshes=0,triangles=0,maxError=0,samples=0,maxFace=0,maxHem=0
 scene.traverse(o=>{if(o.isMesh){meshes++;triangles+=countTriangles(o)}})
 if(animations.length!==moves.length||meshes!==model.meshes||triangles!==model.triangles||!triangles)throw Error('Incomplete geometry or motion')
 const links=model.pairs.map(({src,dst})=>{
  const node=scene.getObjectByName(dst.name)
  if(!node||!node.parent||dst.parent!==model.scene&&node.parent.name!==dst.parent.name)throw Error('Hierarchy mismatch '+dst.name)
  return {src,node}
 })
 for(const name of ['gun','Load','palm_L','palm_R','head'])if(!scene.getObjectByName(name))throw Error('Missing '+name)
 const face=scene.getObjectByName('head_Mesh')
 if(!face||face.morphTargetInfluences?.length!==5)throw Error('Missing facial shapes')
 const clips=[]
 for(const c of moves){
  const clip=animations.find(a=>a.name===c.id)
  if(!clip||Math.abs(clip.duration-c.time)>.0001||!clip.validate())throw Error('Invalid clip '+c.id)
  const moving=clip.tracks.filter(track=>{
   const size=track.getValueSize()
   return track.values.some((x,i)=>Math.abs(x-track.values[i%size])>1e-6)
  })
  if(!moving.length)throw Error('No animated tracks in '+c.id)
  if(c.id==='Reload'&&!moving.some(t=>t.name==='Load.position'))throw Error('Load motion missing')
  if(['HitFront','HitBack','Aim','Idle'].includes(c.id)&&!moving.some(t=>t.name==='head_Mesh.morphTargetInfluences'))throw Error('Expression missing')
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
  action.clampWhenFinished=true
  action.reset().play()
  for(let i=0;i<=c.steps;i++){
   const u=i/c.steps
   mixer.setTime(Math.min(clip.duration,c.time*u))
   scene.updateMatrixWorld(true)
   sample(actor,c,c.loop&&i===c.steps?0:u)
   for(const {src,node} of links){
    if(node===face)maxFace=Math.max(maxFace,surfaceError(src,node))
    if(node.name==='hem_Mesh')maxHem=Math.max(maxHem,surfaceError(src,node))
    const a=src.matrixWorld.elements,b=node.matrixWorld.elements
    for(let j=0;j<16;j++)maxError=Math.max(maxError,Math.abs(a[j]-b[j]))
    samples++
   }
  }
  mixer.stopAllAction()
  clips.push({id:c.id,label:c.label,time:c.time,loop:!!c.loop,tracks:moving.length})
 }
 if(!(maxError<.0005&&maxFace<.00001&&maxHem<.00015))throw Error('Reimport error '+JSON.stringify({maxError,maxFace,maxHem}))
 return {triangles,meshes,nodes:links.length,samples,maxError,maxFace,maxHem,clips}
}
window.exportVanguard=async(role,team)=>{
 const actor=makeFighter(team,role)
 const model=prepare(actor,role,team),moves=motions(role)
 for(const c of moves)c.steps=Math.ceil(c.time*60)
 faceRig(actor,model.pairs.find(p=>p.dst.name==='head_Mesh'),role)
 if(role===3)hemRig(actor,model.pairs.find(p=>p.dst.name==='hem_Mesh'),moves)
 const animations=moves.map(c=>bake(actor,model.pairs,c))
 const bytes=await new GLTFExporter().parseAsync(model.scene,{binary:true,animations,trs:true,onlyVisible:false})
 const verified=await verify(bytes,model,actor,moves)
 const view=new Uint8Array(bytes)
 for(let i=0;i<view.length;i+=49152)await window.writePart(btoa(String.fromCharCode(...view.subarray(i,i+49152))))
 return {...verified,size:bytes.byteLength,weapon:kits[role].name}
}
