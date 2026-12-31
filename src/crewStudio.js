import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {kits,roles} from './loadout.js'
const $=q=>document.querySelector(q)
const cv=$('canvas'),main=$('main'),bar=$('input'),loader=new GLTFLoader()
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.016,100)
const renderer=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true})
const controls=new OrbitControls(camera,cv)
controls.enableDamping=true;controls.dampingFactor=.19
controls.minDistance=.13;controls.maxDistance=15;controls.autoRotateSpeed=2.1
const key=new T.DirectionalLight(0xffe5c7,2.7),rim=new T.DirectionalLight(0x96dafa,3.1)
key.position.set(-3,4,3);rim.position.set(3,1.9,-2.6)
scene.add(key,rim,new T.HemisphereLight(0xfff5fb,0x8394bc,1.92))
const library=JSON.parse($('#assets').textContent)
const people=['白隼','炉岩','扳手']
const names={hitfront:'正面受击',hitback:'背面受击',jump:'跳跃',idle:'待机',equip:'切入',recoil:'后坐',run:'奔跑',running:'奔跑',sprint:'疾跑',aim:'瞄准',aimidle:'据枪呼吸',fire:'开火',shoot:'射击',reload:'换弹',airblast:'气浪',deploy:'部署',charge:'蓄力',scope:'开镜',walk:'步行',bolt:'拉栓',cycle:'拉栓',blast:'气浪',overclock:'超频',vent:'排气',draw:'拔枪'}
const label=s=>names[s.toLowerCase().replace(/[ _-]/g,'')]||s
let who=0,kind=0,token=0,model,action,mixer,animations=[],time=0,stop=false,rate=1,edges=false,detail=location.hash==='#face'?'face':false
let center=new T.Vector3(),span=1,spanX=1
const cache=new Map()
function buttons(selector,list,handler){
 const el=$(selector)
 el.replaceChildren(...list.map((name,i)=>{
  const button=document.createElement('button')
  button.textContent=label(name);button.title=name
  button.onclick=()=>handler(i)
  return button
 }))
}
function mark(selector,current){
 Array.from($(selector).children).forEach((b,j)=>b.setAttribute('aria-pressed',j===current))
}
function home(near=false){
 const gun=kind===2,face=near==='face'&&!gun
 detail=gun&&near==='face'?false:near
 main.dataset.camera=face?'face':detail?'detail':'body'
 $('#face').hidden=gun
 const d=face?Math.max([1.11,1.20,1.21][who],.99/camera.aspect):detail?(gun?.73:2.05):Math.max(span*(gun?1.51:1.26),spanX*(gun?1.46:1.12)/camera.aspect)/(.99*Math.tan(camera.fov*Math.PI/360)*2)
 const a=gun?-1.87:face?[.32,-.37,.39][who]:[.21,-.31,.25][who]
 const focus=gun?center.clone().add(new T.Vector3(0,.019,0)):new T.Vector3(0,near?[1.54,1.54,1.43][who]:center.y,0)
 if(face){
  model.getObjectByName('head').getWorldPosition(focus)
  focus.y+=[.015,.019,.028][who]
  focus.z+=.064
 }
 controls.target.copy(focus)
 camera.position.set(Math.sin(a)*d,focus.y+d*(face?.023:.08),Math.cos(a)*d)
 camera.position.x+=focus.x;camera.position.z+=focus.z
 controls.update()
 $('#detail').setAttribute('aria-pressed',detail===true)
 $('#face').setAttribute('aria-pressed',face)
}
function resize(){
 const w=main.clientWidth,h=main.clientHeight
 renderer.setPixelRatio(Math.min(2,devicePixelRatio,2600/w))
 renderer.setSize(w,h,false)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 if(model)home(detail)
}
new ResizeObserver(resize).observe(main);resize()
const duration=()=>action?.getClip().duration||1
function seek(t){
 if(!action)return
 time=T.MathUtils.clamp(t,0,duration())
 action.time=Math.min(time,duration()-1e-6)
 mixer.update(0)
 bar.value=time/duration()
 $('time').textContent=time.toFixed(2)+' / '+duration().toFixed(2)+' s'
}
function animate(i){
 if(!animations[i])return
 mark('#motion',i)
 mixer.stopAllAction()
 action=mixer.clipAction(animations[i]).reset().play()
 seek(0)
}
function wireframe(){
 $('#edges').setAttribute('aria-pressed',edges)
 model?.traverse(o=>{
  if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){
   m.wireframe=edges;m.needsUpdate=true
  }
 })
}
async function show(){
 const ticket=++token
 mark('#who',who);mark('#kind',kind)
 $('output').textContent='载入三维模型…'
 const i=who*3+kind,chosen=action?.getClip().name
 try{
  if(!cache.has(i)){
   const data=Uint8Array.from(atob(library[i]),c=>c.charCodeAt(0)).buffer
   cache.set(i,loader.parseAsync(data,''))
  }
  const gltf=await cache.get(i)
  if(ticket!==token)return
  if(model){mixer.stopAllAction();scene.remove(model)}
  model=gltf.scene
  mixer=new T.AnimationMixer(model)
  scene.add(model)
  animations=gltf.animations
  buttons('#motion',animations.map(c=>c.name),animate)
  animate(0)
  const box=new T.Box3().setFromObject(model,true)
  box.getCenter(center)
  span=box.max.y-box.min.y
  spanX=kind===2?box.max.z-box.min.z:Math.max(1.45,box.max.x-box.min.x)
  let tris=0
  model.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3})
  $('aside strong').textContent='0'+(who+1)+'　/　'+roles[who+4]
  $('aside b').textContent=kind===2?kits[who+4].name:people[who]
  $('aside span').textContent=kind===2?'独立武器':(kind?'蓝队':'红队')+'　·　'+kits[who+4].name
  $('aside div').textContent=tris.toLocaleString('en-US')+' 三角面'
  wireframe();home(detail==='face'?detail:false)
  const same=animations.findIndex(clip=>clip.name===chosen)
  if(same>0)animate(same)
  $('output').textContent=''
  main.dataset.loaded=String(i)
 }catch(e){console.error(e);$('output').textContent='模型载入失败'}
}
function pause(next){stop=next;$('#pause').textContent=stop?'播放':'暂停'}
function step(n){pause(true);seek(time+n/60)}
buttons('#who',people,i=>{who=i;show()})
buttons('#kind',['红队','蓝队','武器'],i=>{kind=i;show()})
$('#pause').onclick=()=>pause(!stop)
$('#prev').onclick=()=>step(-1)
$('#next').onclick=()=>step(1)
$('#reset').onclick=()=>{controls.autoRotate=false;$('#spin').setAttribute('aria-pressed',false);home()}
$('#spin').onclick=()=>{controls.autoRotate=!controls.autoRotate;$('#spin').setAttribute('aria-pressed',controls.autoRotate)}
$('#edges').onclick=()=>{edges=!edges;wireframe()}
$('#detail').onclick=()=>home(detail!==true)
$('#face').onclick=()=>home(detail==='face'?false:'face')
$('#slow').onclick=()=>{rate=rate===1?.5:rate===.5?.25:1;$('#slow').textContent=rate+'×'}
bar.oninput=()=>{pause(true);seek(Number(bar.value)*duration())}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(e.code==='Space'){e.preventDefault();pause(!stop)}
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();step(e.code==='ArrowLeft'?-1:1)}
})
let last=performance.now()
function frame(now){
 const dt=Math.min((now-last)/1000,.08);last=now
 if(!stop&&action)seek((time+dt*rate)%duration())
 controls.update(dt)
 renderer.render(scene,camera)
 requestAnimationFrame(frame)
}
show();requestAnimationFrame(frame)
