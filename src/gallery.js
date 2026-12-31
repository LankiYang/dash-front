import {T,clamp,PI,canvas} from './mesh.js'
import {makeFighter} from './actors.js'
const stage=document.querySelector('main'),cv=stage.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'})
const camera=new T.PerspectiveCamera(25,1,.02,40)
const scene=new T.Scene()
const key=new T.DirectionalLight(0xffedd7,2.78),rim=new T.DirectionalLight(0x9ed9ff,3.24)
key.position.set(-2.5,4,3.3);rim.position.set(2.7,1.8,-2.7)
scene.add(key,rim,new T.HemisphereLight(0xfff4f6,0xa4b7d1,1.89))
const surface=canvas(512,512,c=>{
 const g=c.createRadialGradient(256,256,0,256,256,256)
 for(let [t,color] of [[0,'#050c1afa'],[.29,'#07142adc'],[.55,'#163348b5'],[.82,'#64d2f443'],[.91,'#65aaff09'],[1,'#64adff00']])g.addColorStop(t,color)
 c.fillStyle=g;c.fillRect(0,0,512,512)
 for(let k of [195,208,224]){
  c.beginPath();c.arc(256,256,k,0,2*PI);c.strokeStyle=k===208?'#acebff78':'#acebff35';c.lineWidth=k===208?1.4:1;c.stroke()
 }
})
const plane=new T.PlaneGeometry(2.14,2.14),mat=new T.MeshBasicMaterial({map:surface,transparent:true,depthWrite:false})
const figures=new Map()
import {flinchAt} from './actionTracks.js'
import {roles as names,kits} from './loadout.js'
const actors=[4,0,3,1,6,2,5].map((type,i)=>{
 let disc=new T.Mesh(plane,mat);scene.add(disc);disc.rotation.x=-PI/2
 const label=document.createElement('button')
 label.className='roleLabel'
 label.textContent=names[type]
 label.dataset.type=String(type);label.hidden=true
 stage.append(label)
 return {type,disc,label,slot:i-3}
})
let type=-1,team=1,action=0,spin=false,zoom=1,yaw=0,pitch=.08,width=0,height=0,phase=.55,time=0
const $=id=>document.getElementById(id)
let playing=true,elapsed=0,rate=1,rear=false
const duration=()=>action===4?(type===-1?Math.max(...kits.map(k=>k.reload)):kits[type].reload):action===5?1.18:action===2?Math.PI*2/8.64:2.1
function controls(){
 $('play').textContent=playing?'暂停':'播放'
 $('speed').textContent=rate+'×'
 $('backHit').textContent=rear?'背面受击':'正面受击'
 $('backHit').hidden=action!==5
 $('timeline').hidden=action<2
 stage.querySelector('small').hidden=action>=2
}
function seek(fraction){
 playing=false;elapsed=duration()*fraction
 controls()
}
$('scrub').oninput=e=>seek(+e.target.value/1000)
const turns=[.26,-.32,.38,-.36,.28,-.28,.29]
let shownSide=''
function facingBack(){return type>=0&&Math.cos(turns[type]+yaw)<0}
function flipLabel(){
 const label=facingBack()?'看正面':'看背面'
 if(shownSide!==label){$('flip').textContent=shownSide=label}
}
function flip(){
 if(type<0)return
 spin=false
 yaw=facingBack()?0:PI-turns[type]
 pitch=.08;zoom=1
}
function size(){
 width=stage.clientWidth;height=stage.clientHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,2,2600/width))
 renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix()
}
new ResizeObserver(size).observe(stage);size()
function select(){
 $('flip').hidden=type<0
 $('hint').hidden=type>=0
 flipLabel()
 for(let a of actors){
  let k=a.type+team*10
  if(!figures.has(k)){
   const f=makeFighter(team,a.type)
   figures.set(k,f);scene.add(f.root)
  }
  if(a.figure)a.figure.root.visible=false
  a.figure=figures.get(k)
  a.label.hidden=type!==-1
  a.figure.root.visible=a.disc.visible=type<0||type===a.type
 }
 for(let el of document.querySelectorAll('[data-type]'))el.classList.toggle('on',+el.dataset.type===type)
 for(let el of document.querySelectorAll('[data-team]'))el.classList.toggle('on',+el.dataset.team===team)
 for(let el of document.querySelectorAll('[data-action]'))el.classList.toggle('on',+el.dataset.action===action)
 $('spin').classList.toggle('on',spin);$('closeup').classList.toggle('on',zoom>1.2)
 $('closeup').textContent=zoom>1.2?'全身':'近看'
 const title=stage.querySelector('em')
 title.textContent=type===-1?'':names[type]
 title.dataset.kit=type<0?'':kits[type].name
 stage.style.setProperty('--haze',team?'#5286a5':'#906b71')
 for(const el of document.querySelectorAll('button[data-team],button[data-type],button[data-action],#spin,#closeup'))el.setAttribute('aria-pressed',el.classList.contains('on'))
 controls()
}
function center(){pitch=.08;zoom=1;yaw=0;spin=false;select()}
document.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
 if(btn.dataset.team!=null)team=+btn.dataset.team
 if(btn.dataset.type!=null){
  type=+btn.dataset.type;elapsed=0;playing=true
  center();return
 }
 if(btn.dataset.action!=null){
  action=+btn.dataset.action;elapsed=0;playing=true
 }
 if(btn.id==='play')playing=!playing
 if(btn.id==='speed')rate=rate===1?.5:rate===.5?.25:1
 if(btn.id==='backHit'){rear=!rear;elapsed=0;playing=true}
 if(btn.id==='flip')flip()
 if(btn.id==='spin')spin=!spin
 if(btn.id==='closeup'){
  if(type<0)type=0
  zoom=zoom>1.2?1:2.55
 }
 select()
})
const touches=new Map()
const distance=()=>{let [a,b]=touches.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
cv.onpointerdown=e=>{e.preventDefault();touches.set(e.pointerId,e);cv.setPointerCapture(e.pointerId)}
cv.onpointerup=cv.onpointercancel=e=>touches.delete(e.pointerId)
cv.onpointermove=e=>{
 if(!touches.has(e.pointerId))return
 if(touches.size===2){
  let d=distance();touches.set(e.pointerId,e);zoom=clamp(zoom*distance()/Math.max(d,1),.74,3.45);select();return
 }
 let old=touches.get(e.pointerId);touches.set(e.pointerId,e)
 if(spin){spin=false;select()}
 yaw+=(e.clientX-old.clientX)*5/height
 pitch=clamp(pitch+(e.clientY-old.clientY)*2/height,-.22,.56)
}
cv.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-.0016*e.deltaY),.74,3.45);select()}
cv.ondblclick=center
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,button')||action<2)return
 if(e.code==='Space'){e.preventDefault();playing=!playing;controls()}
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
  e.preventDefault();seek(clamp((elapsed+(e.code==='ArrowLeft'?-1:1)/60)/duration(),0,1))
 }
})
if(location.hash==='#rivet'){type=1;team=0}
else if(/^#role[0-6]$/.test(location.hash))type=+location.hash.at(-1)
else if(width<height*.91)type=0
select()
const projection=new T.Vector3()
let last=performance.now()
function frame(t){
 let dt=clamp((t-last)*.001,0,.05);last=t
 if(spin)yaw+=dt*.49
 if(type>=0)flipLabel()
 if(playing){
  time+=dt*(action<2?1:rate)
  if(action>=2)elapsed=(elapsed+dt*rate)%duration()
 }
 if(action>=2){
  $('scrub').value=String(Math.round(1000*elapsed/duration()))
  const stamp=elapsed.toFixed(2)+' / '+duration().toFixed(2)+'s'
  if($('stamp').textContent!==stamp)$('stamp').textContent=stamp
 }
 phase=.55+(action===2?elapsed*8.64:0)
 const group=type===-1,aspect=camera.aspect,tiered=group&&aspect<1.44
 const spread=group?(tiered?1.17:clamp(aspect*.605,1.06,1.32)):0
 const half=group?(tiered?spread*1.5+.77:spread*3+.74):1.055
 const dist=Math.max(tiered?11.85:5.78,half*4.69/aspect)/zoom
 const centerY=[1.648,1.645,1.641,1.615,1.622,1.662,1.506][type]||1.63
 const focus=(tiered?2.26:1.02)+clamp((zoom-1)*.417,-.04,centerY-1.02)-(action>=2&&zoom<=1.2?.085:0)
 camera.position.set(0,focus+Math.sin(pitch)*dist,Math.cos(pitch)*dist)
 camera.lookAt(0,focus,0)
 if(group)camera.updateMatrixWorld()
 for(let a of actors){
  if(!a.figure.root.visible)continue
  let slot=group?a.slot:0,turn=turns[a.type]
  const upper=tiered&&slot%2===0
  if(tiered)slot*=.5
  const dir=turn+yaw-(group?.058*slot:0)
  const x=slot*spread,y=upper?2.44:0,z=-Math.abs(slot)*.12-(upper?.54:0)
  a.disc.scale.setScalar(group?.7:1)
  a.disc.position.set(x,y-.012,z)
  if(group){
   const point=projection.set(x,y-.15,z).project(camera)
   const hidden=height<320||width<590||zoom>1.07||point.y<-.832
   if(a.label.hidden!==hidden)a.label.hidden=hidden
   if(!hidden){
    const transform='translate('+Math.round((point.x+1)*width*.5)+'px,'+Math.round((1-point.y)*height*.5)+'px) translate(-50%,0)'
    if(a.label.style.transform!==transform)a.label.style.transform=transform
   }
  }
  const id=a.type,kit=kits[id],length=kit.reload
  const preview=action>=2?elapsed:time
  const load=action===4?Math.min(1,elapsed/length):0
  const interval=[.53,.076,.116,.64,1.12,.075,.147][id]
  const since=action===3?elapsed-Math.min(Math.floor(elapsed/interval),Math.floor(1.2/interval))*interval:3
  const hurtAge=action===5?Math.max(0,elapsed-.14):Infinity
  const carry=action===0||action===2?1:0
  a.figure.pose({x,y,z,yaw:dir,phase:phase+id*1.3,clock:preview,moving:action===2?.94:0,
   carry,since,aim:0,spin:id===1&&action===3?1:0,angle:action===3?elapsed*22.8:0,
   reloadProgress:load,loading:load,duration:length,reload:action===4?(1-load)*length:0,
   hurtAge,hurtSide:rear?-1:1,hurtBack:rear,flinch:flinchAt(hurtAge),hp:kit.hp})
 }
 renderer.render(scene,camera)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
