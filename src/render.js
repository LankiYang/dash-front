import {buildMesa} from './mesa.js'
import {T,v,clamp} from './mesh.js'
import {buildFarm} from './farmWorld.js'
import {buildDock} from './dock.js'
import {arenas} from './rules.js'
import {buildWorld} from './world.js'
export const mobile=matchMedia('(pointer:coarse)').matches
export const renderer=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true,powerPreference:'high-performance',alpha:false})
renderer.autoClear=false
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,2,.047,185)
camera.rotation.order='YXZ'
scene.fog=new T.FogExp2(0x89d6ff,.0104)
const hemi=new T.HemisphereLight(0xa1d5ff,0x94a2c8,1.96),sun=new T.DirectionalLight(0xfff0bd,3.52)
sun.position.set(-19,23,-10);sun.castShadow=true
sun.shadow.mapSize.setScalar(mobile?2048:4096);sun.shadow.bias=-.00022;sun.shadow.normalBias=.032;sun.shadow.radius=2.2
Object.assign(sun.shadow.camera,{near:.2,far:88,left:-33,right:33,top:36,bottom:-36})
sun.shadow.camera.updateProjectionMatrix()
scene.add(sun,hemi)
// Characters, effects and the objective live outside the cached scenery.
const levels=new Map()
export const world={}
let dark=false
export function selectLevel(id){
 if(world.id===id)return
 if(world.id)scene.remove(...levels.get(world.id).nodes)
 let entry=levels.get(id)
 if(entry)scene.add(...entry.nodes)
 else{
  const mark=scene.children.length
  const level=id==='farm'?buildFarm(scene):id==='dock'?buildDock(scene):id==='mesa'?buildMesa(scene):buildWorld(scene)
  entry={level,nodes:scene.children.slice(mark)}
  levels.set(id,entry)
 }
 const farm=id==='farm'
 Object.assign(world,{updateSky:null,water:null},entry.level,{id,name:arenas[id].name})
 camera.far=farm?760:185;camera.updateProjectionMatrix()
 document.title='大冲锋 · '+world.name
 const r=farm?58:33,t=farm?57:36
 sun.position.set(...(farm?[-36,56,-26]:[-19,23,-10]))
 Object.assign(sun.shadow.camera,{far:farm?154:88,left:-r,right:r,top:t,bottom:-t})
 sun.shadow.camera.updateProjectionMatrix()
 renderer.shadowMap.needsUpdate=true
 setNight(dark,true)
}
const requested=location.hash.slice(1)||document.documentElement.dataset.map
selectLevel(arenas[requested]?.name&&Object.hasOwn(arenas,requested)?requested:'town')
export function resize(quality=1){
 let aspect=innerWidth/innerHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,(mobile?1550:2200)/Math.max(innerWidth,innerHeight))*quality)
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=aspect;camera.fov=2*Math.atan(Math.max(.456,.973/aspect))*180/Math.PI;camera.updateProjectionMatrix()
}
export function drawScene(){
 world.skybox.position.copy(camera.position)
 world.updateSky?.(camera.position)
 renderer.clear();renderer.render(scene,camera)
}
export function setNight(value,force=false){
 if(dark===value&&!force)return
 dark=value
 world.lights.set(value)
 const farm=world.id==='farm'
 renderer.setClearColor(value?0x273752:farm?0xe1b3bb:0x89d6ff)
 scene.fog.density=farm?.0075:.0104
 scene.fog.color.set(value?0x243565:farm?0xffebbc:world.id==='mesa'?0xffc991:0x89d6ff)
 hemi.color.set(value?0x798cd5:0xa1d5ff)
 hemi.groundColor.set(value?0x76689a:0x94a2c8)
 hemi.intensity=value?1.38:1.96
 sun.color.set(value?0xb7caff:0xfff0bd)
 sun.intensity=value?1.08:3.52
}
