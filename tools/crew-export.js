// Browser-side GLB authoring. Keep the articulated game objects separate so
// the weapon, its working parts and both hands can be edited independently.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeFighter} from '../src/actors.js'
import {kits} from '../src/loadout.js'

const tau=2*Math.PI,period=tau/3.2
const props={position:T.VectorKeyframeTrack,quaternion:T.QuaternionKeyframeTrack,scale:T.VectorKeyframeTrack}
const countTriangles=o=>(o.geometry.index?.count??o.geometry.attributes.position.count)/3
const units=['SnowFalcon','Furnace','Wrench']
function motions(role){
 const kit=kits[role],fireTime=[1.12,.75,.588][role-4]
 return [
  {id:'Idle',label:'持枪待机',time:period,loop:true,pose:u=>({clock:period*u,carry:.965+.035*Math.cos(tau*u),aim:.021*Math.sin(tau*u)})},
  {id:'Aim',label:'举枪瞄准',time:.4,pose:u=>({carry:1-u*u*(3-2*u)})},
  {id:'AimIdle',label:'据枪呼吸',time:period,loop:true,pose:u=>({clock:period*u,aim:.012*Math.sin(tau*u)})},
  {id:'Run',label:'原地跑动',time:tau/10.8,loop:true,pose:u=>({moving:1,phase:u*tau,vz:kit.speed,carry:1})},
  {id:'Fire',label:'开火及回位',time:fireTime,pose:u=>{
   const time=fireTime*u,interval=[1.12,.075,.147][role-4]
   const count=[1,7,3][role-4]
   const shot=Math.min(count-1,Math.floor((time+.00001)/interval))
   return {clock:time,since:Math.max(0,time-shot*interval),ammo:[kit.mag-shot-1]}
  }},
  {id:'Reload',label:'装填及回位',time:kit.reload,pose:u=>({
   clock:kit.reload*u,loading:u,duration:kit.reload,reload:kit.reload*(1-u),ammo:[u>.57?kit.mag:1]
  })},
  ...[false,true].map(back=>({
   id:back?'HitBack':'HitFront',label:back?'背面受击':'正面受击',time:.86,
   pose:u=>({clock:.86*u,carry:1,hurtAge:.86*u-.147,hurtSide:back?-1:1,hurtBack:back})
  })),
  {id:'Jump',label:'原地收腿与落地准备',time:.72,
   pose:u=>({clock:.72*u,carry:.79,onFloor:u===0||u===1,vy:6.42*(1-2*u)})}
 ]
}
// Convert the weave from the custom shader into a tiling sRGB albedo.
// The vertex colour carries the team's dye and baked contact shadows.
function swatch(texture){
 const {width,height,data}=texture.image
 const cn=document.createElement('canvas')
 cn.width=width;cn.height=height
 const ctx=cn.getContext('2d'),image=ctx.createImageData(width,height)
 for(let i=0;i<data.length;i++){
  image.data[i]=(i%4===3)?255:255*Math.pow(Math.min(1,data[i]/255*1.18),1/2.2)
 }
 ctx.putImageData(image,0,0)
 const map=new T.CanvasTexture(cn)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.name='Twill'
 return map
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
   const len=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))
   if(len<1e-8)normal.setXYZ(i,0,1,0)
   else normal.setXYZ(i,normal.getX(i)/len,normal.getY(i)/len,normal.getZ(i)/len)
   if(color)for(let j=0;j<3;j++)color.setComponent(i,j,T.MathUtils.clamp(color.getComponent(i,j),0,1))
  }
  for(const a of Object.values(g.attributes))if(!a.array.every(Number.isFinite))throw Error('Invalid surface '+name)
  if(!materials.has(m)){
   let mat
   if(m.isMeshBasicMaterial)mat=m.clone()
   else {
    const weave=m.uniforms?.weave?.value
    mat=new T.MeshStandardMaterial({
     color:m.color??0xffffff,map:weave?swatch(weave):m.map??null,vertexColors:!!color,
     roughness:m.isMeshPhongMaterial?.53:.78,metalness:m.isMeshPhongMaterial?.18:0,
     side:T.DoubleSide,transparent:m.transparent,opacity:m.opacity
    })
   }
   mat.name=parent.name+'_Surface_'+materials.size
   materials.set(m,mat)
  }
  triangles+=countTriangles(src);meshes++
  return new T.Mesh(g,materials.get(m))
 }
 function visit(src,parent){
  if(src.isSprite||src.isLight)return
  const label=src===actor.root?units[role-4]+'_'+(team?'Blue':'Red'):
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
 actor.pose({carry:1})
 visit(actor.root,scene)
 return {pairs,scene,meshes,triangles,materials:materials.size}
}
function sample(actor,c,u){
 actor.pose({carry:0,since:3,clock:0,phase:0,...c.pose(u)})
 actor.root.updateMatrixWorld(true)
}
function bake(actor,pairs,c){
 const n=c.steps=Math.ceil(c.time*60)
 const times=Array.from({length:n+1},(_,i)=>i*c.time/n)
 const parts=pairs.flatMap(({src,dst})=>Object.keys(props).map(key=>({src,dst,key,rest:dst[key].toArray(),values:[]})))
 const morphs=pairs.filter(({src})=>src.morphTargetInfluences?.length)
  .map(({src,dst})=>({src,dst,weights:[]}))
 for(let i=0;i<=n;i++){
  sample(actor,c,c.loop&&i===n?0:i/n)
  for(const {src,weights} of morphs)weights.push(...src.morphTargetInfluences)
  for(const {src,key,values} of parts){
   const a=src[key].toArray()
   if(key==='quaternion'&&values.length&&a.reduce((dot,x,k)=>dot+x*values[values.length-4+k],0)<0)
    for(let k=0;k<4;k++)a[k]=-a[k]
   values.push(...a)
  }
 }
 const tracks=[]
 for(const {dst,weights} of morphs){
  if(!weights.every(Number.isFinite))throw Error('Invalid expression '+c.id+' '+dst.name)
  if(weights.some(w=>w!==0))tracks.push(new T.NumberKeyframeTrack(dst.name+'.morphTargetInfluences',times,weights))
 }
 for(const {dst,key,rest,values} of parts){
  if(!values.every(Number.isFinite))throw Error('Invalid '+c.id+' '+dst.name)
  if(!values.some((x,i)=>Math.abs(x-rest[i%rest.length])>1e-7))continue
  tracks.push(new props[key](dst.name+'.'+key,times,values).optimize())
 }
 return new T.AnimationClip(c.id,c.time,tracks)
}
async function verify(bytes,model,actor,moves){
 const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'')
 const mixer=new T.AnimationMixer(scene)
 let meshes=0,triangles=0,maxError=0,samples=0,images=new Set()
 scene.traverse(o=>{
  if(!o.isMesh)return
  meshes++;triangles+=countTriangles(o)
  if(o.material.map){
   if(!o.material.map.image?.width)throw Error('Missing image')
   images.add(o.material.map)
  }
 })
 if(animations.length!==moves.length||meshes!==model.meshes||triangles!==model.triangles||!triangles||images.size<2)throw Error('Incomplete geometry, materials or motion')
 const links=model.pairs.map(({src,dst})=>{
  const node=scene.getObjectByName(dst.name)
  if(!node||!node.parent||dst.parent!==model.scene&&node.parent.name!==dst.parent.name)throw Error('Hierarchy mismatch '+dst.name)
  return {src,node}
 })
 for(const name of ['Bore','Cartridge','Slide','palm_L','palm_R','head'])if(!scene.getObjectByName(name))throw Error('Missing '+name)
 if(!animations.find(c=>c.name==='Idle').tracks.some(t=>t.name==='Eyelids.morphTargetInfluences'))throw Error('Missing blink')
 const face=links.find(({src})=>src.morphTargetDictionary?.Concentrate!==undefined)?.node
 if(!face||face.morphTargetDictionary?.Flinch===undefined||
  !animations.find(c=>c.name==='Aim').tracks.some(t=>t.name===face.name+'.morphTargetInfluences'))throw Error('Missing face shapes')
 const clips=[]
 for(const c of moves){
  const clip=animations.find(a=>a.name===c.id)
  if(!clip||Math.abs(clip.duration-c.time)>.0001||!clip.validate())throw Error('Invalid clip '+c.id)
  const moving=clip.tracks.filter(track=>{
   const size=track.getValueSize()
   return track.values.some((x,i)=>Math.abs(x-track.values[i%size])>1e-6)
  })
  if(!moving.length)throw Error('No animated tracks in '+c.id)
  if(c.id==='Reload'&&!moving.some(t=>t.name==='Cartridge.position'))throw Error('Cartridge motion missing')
  if(c.id.startsWith('Hit')&&!moving.some(t=>t.name===face.name+'.morphTargetInfluences'))throw Error('Flinch track missing')
  if(c.id==='Jump'&&!moving.some(t=>t.name==='shoe_L.position'))throw Error('Jump track missing')
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
  action.clampWhenFinished=true
  action.reset().play()
  for(let i=0;i<=c.steps;i++){
   const u=i/c.steps
   mixer.setTime(Math.min(clip.duration,c.time*u))
   scene.updateMatrixWorld(true)
   sample(actor,c,c.loop&&i===c.steps?0:u)
   for(const {src,node} of links){
    if(src.morphTargetInfluences?.length){
     if(node.morphTargetInfluences?.length!==src.morphTargetInfluences.length)throw Error('Lost expression '+node.name)
     for(let j=0;j<src.morphTargetInfluences.length;j++)maxError=Math.max(maxError,Math.abs(src.morphTargetInfluences[j]-node.morphTargetInfluences[j]))
    }
    const a=src.matrixWorld.elements,b=node.matrixWorld.elements
    for(let j=0;j<16;j++)maxError=Math.max(maxError,Math.abs(a[j]-b[j]))
    samples++
   }
  }
  mixer.stopAllAction()
  clips.push({id:c.id,label:c.label,time:c.time,loop:!!c.loop,tracks:moving.length})
 }
 if(!(maxError<.0005))throw Error('Invalid transform on reimport '+maxError)
 return {triangles,meshes,images:images.size,nodes:links.length,samples,maxError,clips}
}
window.exportCrew=async(role,team)=>{
 const actor=makeFighter(team,role)
 const model=prepare(actor,role,team),moves=motions(role)
 const animations=moves.map(c=>bake(actor,model.pairs,c))
 const bytes=await new GLTFExporter().parseAsync(model.scene,{binary:true,animations,trs:true,onlyVisible:false})
 const verified=await verify(bytes,model,actor,moves)
 const view=new Uint8Array(bytes)
 for(let i=0;i<view.length;i+=49152)await window.writePart(btoa(String.fromCharCode(...view.subarray(i,i+49152))))
 return {...verified,size:bytes.byteLength,weapon:kits[role].name}
}
