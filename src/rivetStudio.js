import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {performer,programs} from './rivetMotion.js'
const $=id=>document.getElementById(id)
const frame=$('model'),canvas=frame.querySelector('canvas'),seek=$('seek')
const world=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.025,45)
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const orbit=new OrbitControls(camera,canvas)
orbit.enableDamping=true;orbit.dampingFactor=.21;orbit.enablePan=false
orbit.minDistance=.65;orbit.maxDistance=10
const key=new T.DirectionalLight(0xffecd0,2.28),edge=new T.DirectionalLight(0xbceaff,3.21)
key.position.set(-2.8,4.3,2.86);edge.position.set(2.4,1.2,-3.6)
world.add(key,edge,new T.HemisphereLight(0xfff5ee,0x9aafce,1.58))
const base=new T.Group()
world.add(base)
function guide(r,w,alpha,color=0xb7eaf4){
 const ring=new T.Mesh(new T.RingGeometry(r-w,r,120),new T.MeshBasicMaterial({color,transparent:true,opacity:alpha,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;base.add(ring)
}
guide(.82,.003,.27);guide(.93,.008,.62);guide(.98,.004,.24)
for(let k=0;k<60;k++){
 const a=k*Math.PI/30,big=k%5===0
 const m=new T.Mesh(new T.BoxGeometry(.009,.002,big?.067:.023),new T.MeshBasicMaterial({color:big?0xffc273:0xa6d7d9,transparent:true,opacity:big?.68:.32}))
 m.position.set(.884*Math.sin(a),0,.884*Math.cos(a));m.rotation.y=a;base.add(m)
}
const disc=new T.Mesh(new T.CircleGeometry(.93,90),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:
 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:
 'varying vec2 v;void main(){float r=length(v-.5)*2.;gl_FragColor=vec4(.005,.045,.084,.85*(1.-smoothstep(.05,1.,r)));}'}))
disc.rotation.x=-Math.PI/2;disc.position.y=-.01;base.add(disc)
let active,clip,playing=true,now=0,kind,helper,buttons,team=0,eye=false
const cache=new Map(),labels={tp:'全身',fp:'手臂',gun:'机枪'}
function resize(){
 const w=frame.clientWidth,h=frame.clientHeight
 camera.aspect=w/h;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,2100/Math.max(w,h)))
 renderer.setSize(w,h,false)
}
function reset(){
 orbit.reset()
 const [x,y,z,d,wide,yaw,pitch]=kind==='tp'?[0,.981,.167,4.40,3.84,-.43,.122]:
   kind==='fp'?[.12,-.25,-.51,3.06,3.49,-2.13,1.15]:[0,.008,.245,1.96,2.55,1.10,.265]
 orbit.target.set(x,y,z)
 camera.position.set(Math.sin(yaw),pitch,Math.cos(yaw)).normalize().multiplyScalar(Math.max(d,wide/camera.aspect)).add(orbit.target)
 orbit.update()
}
function render(){
 active.sample(clip,now,camera.aspect)
 seek.value=1000*now/clip.duration
 $('clock').value=now.toFixed(2)+' / '+clip.duration.toFixed(2)+' s'
 orbit.update()
 renderer.render(world,eye&&kind==='fp'?active.cast.optics:camera)
}
function pick(i){
 clip=active.list[i]
 document.querySelector('h2').textContent=clip.label
 document.querySelector('code').textContent='RV.07  /  '+clip.id
 $('count').textContent=labels[kind]+'　'+String(i+1).padStart(2,'0')+'  /  '+active.list.length
 buttons.forEach((button,j)=>button.setAttribute('aria-pressed',i===j))
 now=0
}
function load(){
 if(active){
  world.remove(active.root,helper)
  helper.dispose()
 }
 const id=kind+(kind==='tp'?team:0)
 if(!cache.has(id))cache.set(id,performer(kind,team))
 active=cache.get(id);world.add(active.root);base.visible=kind==='tp'
 helper=new T.SkeletonHelper(active.root)
 helper.material.depthTest=false;helper.renderOrder=10
 helper.visible=kind!=='gun'&&$('skeleton').getAttribute('aria-pressed')==='true'
 world.add(helper)
 let bones=0;active.root.traverse(o=>{if(o.isBone)bones++})
 $('stats').textContent=kind==='gun'?'涡轮七号　/　四管':bones+' 个关节'
 $('team').textContent=team?'换红队':'换蓝队'
 $('team').hidden=kind!=='tp'
 $('skeleton').hidden=kind==='gun'
 $('eye').hidden=kind!=='fp'
 orbit.enabled=kind!=='fp'||!eye
}
function choose(next){
 if(kind===next)return
 const previous=clip?.id,position=clip?now/clip.duration:0
 kind=next
 load()
 for(const k in programs)$(k).setAttribute('aria-pressed',k===kind)
 const parent=$('list')
 parent.replaceChildren()
 buttons=[]
 let section=''
 for(const [i,c] of active.list.entries()){
  if(section!==c.section){
   const h=document.createElement('h3');h.textContent=section=c.section;parent.append(h)
  }
  const button=document.createElement('button')
  button.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small><span>'+c.label+'</span><small>'+c.duration.toFixed(2)+'s</small>'
  button.onclick=()=>{pick(i);if(frame.getBoundingClientRect().top< -100)frame.scrollIntoView({block:'start'})}
  button.title=c.id;parent.append(button);buttons.push(button)
 }
 const index=active.list.findIndex(c=>c.id===previous)
 parent.scrollTop=0;pick(Math.max(0,index))
 if(index>=0){
  now=position*clip.duration
  const item=buttons[index]
  if(parent.scrollHeight>parent.clientHeight)parent.scrollTop=Math.max(0,item.getBoundingClientRect().top-parent.getBoundingClientRect().top-parent.clientHeight*.42)
 }
 reset()
}
function setPlaying(on){playing=on;$('pause').textContent=playing?'暂停':'播放'}
function lens(on){
 eye=on;orbit.enabled=kind!=='fp'||!on
 $('eye').setAttribute('aria-pressed',on)
 $('eye').textContent=on?'外部视角':'持枪视角'
}
function connect(){
 $('reset').onclick=()=>{lens(false);reset()};canvas.ondblclick=$('reset').onclick
 for(const k in programs)$(k).onclick=()=>choose(k)
 $('team').onclick=()=>{team=1-team;load()}
 $('eye').onclick=()=>lens(!eye)
 $('skeleton').onclick=()=>{helper.visible=!helper.visible;$('skeleton').setAttribute('aria-pressed',helper.visible)}
 $('pause').onclick=()=>setPlaying(!playing)
 seek.oninput=()=>{setPlaying(false);now=clip.duration*seek.value/1000}
 window.addEventListener('keydown',e=>{
  if(e.target.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Space'&&!e.repeat){setPlaying(!playing);e.preventDefault()}
  if(['ArrowRight','ArrowLeft'].includes(e.code)){
   e.preventDefault();setPlaying(false);now=T.MathUtils.clamp(now+(e.code==='ArrowRight'?1/60:-1/60),0,clip.duration)
  }
 })
}
function main(){
 resize();choose('tp');connect()
 new ResizeObserver(()=>{resize();reset()}).observe(frame)
 if(location.search==='?test')window.studio=()=>({active,clip,camera,renderer,now,kind,helper,render})
 $('notice').hidden=true
 let last=performance.now()
 function tick(t){
  const dt=Math.min(.08,(t-last)/1000);last=t
  if(playing)now=(now+dt*Number($('speed').value))%clip.duration
  render()
  requestAnimationFrame(tick)
 }
 tick(last)
}
try{main()}catch(e){$('notice').textContent='无法显示角色　'+e.message;console.error(e)}
