// Offline asset bake. Keep every hard-surface pivot in the playable rig.
// Local units are metres, Y is up, and the muzzle looks down -Z.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {kits} from '../src/loadout.js'
import {makeWeapon} from '../src/crewWeapons.js'
import {step,windowed} from '../src/easing.js'

const roles={
 4:{fire:1.12,ability:'Scope',length:1.8},
 5:{fire:1.2,ability:'AirBlast',length:.78},
 6:{fire:.441,ability:'Deploy',length:.88}
}
const keys={position:T.VectorKeyframeTrack,quaternion:T.QuaternionKeyframeTrack,scale:T.VectorKeyframeTrack}
function exportRig(role){
 const gear=makeWeapon(role),{root,mag}=gear
 const parts=[],billboards=[],names=new Set()
 const labels={
  4:['Eyepiece','Objective','ScopeRim'],
  5:['GaugeNeedle','PilotFlame'],
  6:['DeployReady']
 }[role]
 let mark=0
 for(const child of root.children){
  if(child.isSprite)billboards.push(child)
  else if(!child.name)child.name=labels[mark++]
 }
 root.remove(...billboards)
 if(role===6)mag.children[1].name='AmmoGauge'
 const scene=new T.Scene()
 scene.name='Weapon'
 scene.add(root)
 root.traverse(node=>{
  if(!node.name)node.name=node.parent.name+'_Part'+node.parent.children.indexOf(node)
  if(names.has(node.name))throw Error('Duplicate node '+node.name)
  names.add(node.name)
  parts.push(node)
  if(!node.isMesh)return
  const m=node.material
  if(m.isMeshPhongMaterial){
   const color=node.geometry.attributes.color
   if(!color||!m.map)throw Error('Missing surface data '+node.name)
   // Clamp baked highlights to the normalized range required by glTF COLOR_0.
   for(let i=0;i<color.array.length;i++)color.array[i]=Math.min(1,Math.max(0,color.array[i]))
   node.material=new T.MeshStandardMaterial({
    color:m.color.clone(),vertexColors:true,map:m.map,metalness:.24,roughness:.48
   })
   node.material.map.name='PaintWear'
   node.geometry=mergeVertices(node.geometry,1e-6)
  }else if(m.isMeshBasicMaterial){
   if(m.map)m.map.name='ScopeCoating'
  }else throw Error('Unknown material '+node.name)
  node.material.name=node.name+'_Surface'
 })
 return {scene,gear,parts}
}
// Convert camera-space weapon motion into local deltas relative to the hold
// pose. Mechanical parts and gauge movement come from the runtime pose solver.
function sample(gear,role,name,t,duration){
 const {root}=gear,{mag:capacity}=kits[role]
 const u=t/duration
 let x=0,y=0,z=0,pitch=0,yaw=0,roll=0
 let since=5,reload=0,ammo=capacity,airCD=0,deployCD=0
 if(name==='Idle'){
  const a=u*Math.PI*2
  y=.0024*Math.sin(a);x=.0012*(1-Math.cos(a))
  pitch=.003*Math.sin(a);roll=.004*Math.sin(2*a)
 }else if(name==='Equip'){
  const draw=1-step(u,0,.968)
  x=.011*draw;y=-.273*draw;pitch=-.354*draw;roll=.33*draw;yaw=.228*draw
 }else if(name==='Reload'){
  reload=duration-t
  ammo=u<.46?1:capacity
  const a=role===4?windowed(u,.01,.215,.696,.965):
   role===5?windowed(u,.012,.162,.731,.962):windowed(u,.018,.206,.694,.954)
  const move=role===4?[-.076,.119,-.098,-.058,.224,-.986]:
   role===5?[-.056,.103,-.096,-.057,.192,-.59]:[-.039,.065,-.103,-.036,.237,-.618]
  x=move[0]*a;y=move[1]*a;z=move[2]*a
  pitch=move[3]*a;yaw=move[4]*a;roll=move[5]*a
 }else if(name==='Fire'){
  since=t
  if(role===4){
   const kick=windowed(t,0,.044,.044,.286),cycle=windowed(t,.122,.281,.422,.664)
   x=-.072*cycle;y=.047*kick+.069*cycle;z=.096*kick+.022*cycle
   pitch=.11*kick;roll=-.202*cycle;ammo=capacity-1
  }else if(role===5){
   const shots=Math.min(13,Math.floor(t/.075))
   since=t-.075*shots;ammo=capacity-shots-1
   const pulse=step(t,0,.042)*(1-step(since,.075,.16))
   y=.005*pulse*Math.sin(t*37);z=.018*pulse
  }else{
   const shots=Math.min(2,Math.floor(t/.147))
   since=t-.147*shots;ammo=capacity-shots-1
   const kick=windowed(since,0,.021,.021,.133)
   y=.019*kick;z=.042*kick;pitch=.054*kick
  }
 }else if(name==='Scope'){
  const align=windowed(t,0,.195,1.57,1.8)
  x=-.244*align;y=.135*align;z=.375*align
  pitch=-.079*align;yaw=-.15*align;roll=.046*align
 }else if(name==='AirBlast'){
  airCD=2-t
  const pulse=windowed(t,0,.061,.093,.394)
  y=.039*pulse;z=.078*pulse;pitch=.056*pulse
 }else if(name==='Deploy'){
  deployCD=14-t
  const pulse=windowed(t,0,.106,.183,.42)
  y=-.137*pulse;pitch=-.198*pulse;roll=.126*pulse
 }
 // Keep the pilot light cycle seamless at the idle loop boundary.
 const state={since,reload,ammo:[ammo],clock:t,duration,airCD,deployCD}
 gear.pose(state)
 if(name==='Idle'&&role===5&&u>.91){
  const pilot=root.getObjectByName('PilotFlame'),needle=root.getObjectByName('GaugeNeedle')
  const flame=pilot.scale.clone(),angle=needle.quaternion.clone()
  gear.pose({...state,clock:t-duration})
  const a=1-step(u,.91,1)
  pilot.scale.lerp(flame,a);needle.quaternion.slerp(angle,a)
 }
 root.position.set(x,y,z)
 root.rotation.set(pitch,yaw,roll,'YXZ')
}
function bake(rig,role,name,duration){
 const {gear,parts}=rig,count=Math.ceil(duration*60)
 const times=Array.from({length:count+1},(_,i)=>i*duration/count)
 const entries=parts.flatMap(node=>Object.keys(keys).map(key=>({
  node,key,start:node[key].toArray(),values:[]
 })))
 for(const t of times){
  sample(gear,role,name,t,duration)
  for(const {node,key,values} of entries)values.push(...node[key].toArray())
 }
 const tracks=[]
 for(const {node,key,start,values} of entries){
  node[key].fromArray(start)
  if(!values.every(Number.isFinite))throw Error('Invalid samples '+node.name)
  if(!values.some((n,i)=>Math.abs(n-start[i%start.length])>1e-7))continue
  tracks.push(new keys[key](node.name+'.'+key,times,values).optimize())
 }
 if(!tracks.length)throw Error('Empty clip '+name)
 return new T.AnimationClip(name,duration,tracks)
}
async function verify(buffer,rig,clips,role){
 const loaded=await new GLTFLoader().parseAsync(buffer,'')
 if(loaded.animations.length!==clips.length)throw Error('Clip count')
 const scene=loaded.scene,mixer=new T.AnimationMixer(scene)
 const count={triangles:0,meshes:0,maps:new Set()}
 for(const node of rig.parts){
  const copy=scene.getObjectByName(node.name)
  if(!copy||node.parent!==rig.scene&&copy.parent.name!==node.parent.name)throw Error('Hierarchy '+node.name)
  if(!node.isMesh)continue
  count.meshes++
  count.triangles+=(copy.geometry.index?.count??copy.geometry.attributes.position.count)/3
  if(node.material.map){
   if(!copy.material.map?.image?.width)throw Error('No texture '+node.name)
   count.maps.add(copy.material.map.uuid)
  }
  if(node.material.vertexColors&&!copy.geometry.attributes.color)throw Error('No vertex colors '+node.name)
  for(const attr of Object.values(copy.geometry.attributes))if(!attr.array.every(Number.isFinite))throw Error('Vertex data '+node.name)
 }
 if(count.maps.size!==(role===4?2:1))throw Error('Texture count '+count.maps.size)
 const stats=[]
 for(const original of clips){
  const clip=loaded.animations.find(c=>c.name===original.name)
  if(!clip||clip.tracks.length!==original.tracks.length||Math.abs(clip.duration-original.duration)>.0001)throw Error('Incomplete animation '+original.name)
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
  action.clampWhenFinished=true
  action.play()
  const expected=original.tracks.map(track=>{const [name,key]=track.name.split('.');return {node:scene.getObjectByName(name),key,curve:track.createInterpolant()}})
  // Test the actual imported target bindings and the playback at every sample.
  const frames=Math.ceil(original.duration*60)
  for(let i=0;i<=frames;i++){
   const t=clip.duration*i/frames
   mixer.setTime(t)
   for(const {node,key,curve} of expected){
    const values=curve.evaluate(t)
    if(node[key].toArray().some((n,k)=>!(Math.abs(n-values[k])<.0001)))throw Error('Playback drift '+node.name+'/'+key+' @ '+t)
   }
  }
  action.stop()
  stats.push({name:clip.name,seconds:original.duration,tracks:expected.length})
 }
 return {triangles:count.triangles,meshes:count.meshes,maps:count.maps.size,clips:stats}
}
window.bakeWeapon=async role=>{
 const rig=exportRig(role),{fire,ability,length}=roles[role],{reload}=kits[role]
 const clips=[['Idle',2.27],['Equip',.233],['Fire',fire],['Reload',reload],[ability,length]]
  .map(([name,duration])=>bake(rig,role,name,duration))
 rig.gear.pose()
 const bytes=await new GLTFExporter().parseAsync(rig.scene,{binary:true,trs:true,animations:clips})
 const result=await verify(bytes,rig,clips,role)
 const blob=new Uint8Array(bytes)
 for(let start=0;start<blob.length;start+=32768)await window.sendPart(btoa(String.fromCharCode(...blob.subarray(start,start+32768))))
 return {...result,bytes:blob.length}
}
