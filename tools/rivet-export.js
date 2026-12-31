// Bake the in-game joint hierarchy directly into glTF skin + animation data.
// Preserve the garment's blended joints and the rigid mechanical parts.
import {paintCharts} from './rivet-atlas.js'
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {performer} from '../src/rivetMotion.js'

const keyTypes={position:T.VectorKeyframeTrack,quaternion:T.QuaternionKeyframeTrack,scale:T.VectorKeyframeTrack}
function bakeMotion(asset,links,c){
 const n=Math.max(2,Math.round(60*c.duration)),times=Array.from({length:n+1},(_,i)=>i*c.duration/n)
 const buffers=links.flatMap(({src,dst})=>Object.keys(keyTypes).map(key=>({src,dst,key,values:[],bind:dst[key].toArray()})))
 for(const t of times){
  asset.sample(c,t)
  for(const {src,key,values} of buffers){
   const x=src[key].toArray()
   if(key==='quaternion'&&values.length&&x.reduce((dot,f,i)=>dot+f*values[values.length-4+i],0)<0)
    for(let i=0;i<4;i++)x[i]*=-1
   values.push(...x)
  }
 }
 const tracks=[]
 for(const {dst,key,bind,values} of buffers){
  if(!values.every(Number.isFinite))throw Error('Invalid key '+c.id+' '+dst.name)
  const l=bind.length
  if(!values.some((v,i)=>Math.abs(v-bind[i%l])>1e-6))continue
  const track=new keyTypes[key](dst.name+'.'+key,times,values)
  tracks.push(track.optimize())
 }
 if(!tracks.length){
  const o=links[0].dst,a=o.position.toArray()
  tracks.push(new T.VectorKeyframeTrack(o.name+'.position',[0,c.duration],[...a,...a]))
 }
 return new T.AnimationClip(c.id,c.duration,tracks)
}
function build(asset){
 const links=[],scene=new T.Scene(),all=new Map(),surfaces=new Map(),names=new Set()
 const addJoint=(src,parent)=>{
  const dst=new T.Bone()
  let key=(src.name||'Mount').replace(/[^A-Za-z0-9_]/g,'_')
  if(names.has(key))key+='_'+links.length
  names.add(key);dst.name=key
  for(const prop in keyTypes)dst[prop].copy(src[prop])
  parent.add(dst);links.push({src,dst})
  return dst
 }
 function append(src,parent,pin){
  if(src.isSprite||src.isLight)return
  if(!src.isMesh){
   // Static grouping nodes can contain several distinct subassemblies.
   const dst=addJoint(src,parent),index=links.length-1
   for(const child of src.children)append(child,dst,index)
   return
  }
  const g=src.geometry.clone().applyMatrix4(src.matrixWorld),m=src.material
  const size=g.attributes.position.count,a=g.attributes
  if(src.isSkinnedMesh){
   // The suit and portrait are already bound at the rest pose. The glTF
   // skeleton inserts sockets and control groups, so map by bone identity.
   const remap=src.skeleton.bones.map(b=>links.findIndex(item=>item.src===b))
   if(remap.some(i=>i<0))throw Error('A runtime bone was not exported')
   let blended=0
   for(let i=0;i<size;i++){
    let sum=0
    for(let k=i*4;k<i*4+4;k++){
     sum+=a.skinWeight.array[k]
     a.skinIndex.array[k]=remap[a.skinIndex.array[k]]
    }
    if(!(Math.abs(1-sum)<1e-5))throw Error('Skin weights must add up to one')
    if(a.skinWeight.getY(i)>.001)blended++
   }
   if(src.name==='Workwear'&&!blended)throw Error('No blending at the joints')
   const {map,geometry}=paintCharts(g,m.uniforms?.weave?.value)
   const surface=new T.MeshStandardMaterial({map,roughness:src.name==='Portrait'?.68:.76,side:T.DoubleSide})
   surface.name=map.name
   surfaces.set(src.name,surface)
   all.set(src.name,[geometry])
   return
  }
  if(!a.normal)g.computeVertexNormals()
  if(!a.color&&a.dye)g.setAttribute('color',a.dye)
  if(!a.color)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(size*3).fill(1),3))
  if(!a.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(size*2),2))
  for(const key of Object.keys(a))if(!['position','normal','uv','color'].includes(key))g.deleteAttribute(key)
  for(const att of Object.values(a))if(!att.array.every(Number.isFinite))throw Error('Invalid vertex data '+parent.name)
  if(!g.index)g.setIndex(Array.from({length:size},(_,i)=>i))
  const j=new Uint16Array(4*size),w=new Float32Array(4*size)
  for(let k=0;k<j.length;k+=4){j[k]=pin;w[k]=1}
  g.setAttribute('skinIndex',new T.BufferAttribute(j,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(w,4))
  const key=m.uuid
  if(!all.has(key)){
   const color=m.color?.clone()||new T.Color(1,1,1)
   const paint=new T.MeshStandardMaterial({map:m.map||null,color,vertexColors:true,roughness:m.isMeshPhongMaterial?.53:.82,
    metalness:m.isMeshPhongMaterial?.17:0,side:src.matrixWorld.determinant()<0?T.DoubleSide:m.side,transparent:m.transparent,opacity:m.opacity})
   paint.name=parent.name+' surface'
   if(parent.name==='power')paint.emissive.setHex(0x279ba8)
   all.set(key,[]);surfaces.set(key,paint)
  }
  all.get(key).push(g)
 }
 asset.sample(asset.list[0],0)
 append(asset.root,scene,-1)
 scene.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(links.map(p=>p.dst))
 for(const [key,list] of all){
  const g=mergeGeometries(list)
  const mesh=new T.SkinnedMesh(g,surfaces.get(key))
  mesh.name='RV07_Surface_'+scene.children.length
  scene.add(mesh);mesh.bind(skeleton)
 }
 return {scene,links}
}
async function check(bytes,source){
 const loaded=await new GLTFLoader().parseAsync(bytes,'')
 const mixer=new T.AnimationMixer(loaded.scene),parts=[]
 loaded.scene.traverse(o=>{if(o.isSkinnedMesh)parts.push(o)})
 if(!parts.length||loaded.animations.length!==source.list.length)throw Error('Round trip incomplete')
 const p=new T.Vector3()
 let maxError=0,samples=0
 for(const c of source.list){
  const clip=loaded.animations.find(a=>a.name===c.id)
  if(!clip||Math.abs(c.duration-clip.duration)>.0001)throw Error('Clip duration '+c.id)
  mixer.stopAllAction()
  mixer.clipAction(clip).reset().play()
  const n=Math.round(60*c.duration)
  for(const u of [.13,.48,.86]){
   const t=Math.round(u*n)/n*c.duration
   mixer.setTime(t)
   loaded.scene.updateMatrixWorld(true)
   source.sample(c,t)
   for(const o of parts){
    o.skeleton.update()
    for(let i=0;i<o.geometry.attributes.position.count;i+=547){
     o.getVertexPosition(i,p)
     if(!Number.isFinite(p.x+p.y+p.z))throw Error('Invalid deformation '+c.id)
     samples++
    }
   }
   for(const k of ['muzzle','rear','front','drumGrip','port']){
    const a=source.root.getObjectByName(k).getWorldPosition(p)
    const b=loaded.scene.getObjectByName(k).getWorldPosition(new T.Vector3())
    maxError=Math.max(maxError,a.distanceTo(b))
   }
  }
 }
 if(!(maxError<.0005))throw Error('Socket mismatch '+maxError)
 return {samples,maxError}
}
// The browser can finish encoding PNGs in a different order on each run.
// Canonicalize the trailing image block before reimporting the delivered GLB.
function orderImages(bytes){
 const header=new DataView(bytes),end=20+header.getUint32(12,true)
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,end-20)))
 if(!doc.images?.length)return bytes
 const base=doc.bufferViews.length-doc.images.length
 const textures=doc.images.map(img=>doc.bufferViews[img.bufferView])
 if(doc.images.some(img=>img.bufferView<base)||new Set(textures).size!==textures.length)throw Error('Unexpected GLB image layout')
 let offset=doc.bufferViews[base].byteOffset
 const start=offset
 for(const [i,image] of doc.images.entries()){
  doc.bufferViews[base+i]={...textures[i],byteOffset:offset}
  image.bufferView=base+i
  offset+=textures[i].byteLength
 }
 if(offset!==doc.buffers[0].byteLength)throw Error('Expected image data at end of buffer')
 const json=new TextEncoder().encode(JSON.stringify(doc))
 const size=(json.length+3)&~3,buf=new Uint8Array(28+size+offset)
 buf.set(new Uint8Array(bytes,0,20))
 const h=new DataView(buf.buffer)
 h.setUint32(8,buf.length,true);h.setUint32(12,size,true)
 buf.set(json,20);buf.fill(32,20+json.length,20+size)
 buf.set(new Uint8Array(bytes,end,start+8),20+size)
 for(let i=0;i<textures.length;i++){
  const t=textures[i]
  buf.set(new Uint8Array(bytes,end+8+t.byteOffset,t.byteLength),28+size+doc.bufferViews[base+i].byteOffset)
 }
 return buf.buffer
}
window.exportRivet=async(kind,team)=>{
 const source=performer(kind,team)
 const {scene,links}=build(source)
 const animations=source.list.map(c=>bakeMotion(source,links,c))
 const data=orderImages(await new GLTFExporter().parseAsync(scene,{binary:true,animations,trs:true,onlyVisible:false}))
 const verified=await check(data,source)
 const view=new Uint8Array(data)
 for(let i=0;i<view.length;i+=49152)
  await window.writePart(btoa(String.fromCharCode(...view.subarray(i,i+49152))))
 const actions=source.list.map(({section,label,id,duration})=>({section,label,id,duration}))
 return {kind,team,bytes:data.byteLength,clips:animations.length,joints:links.length,actions,...verified}
}
