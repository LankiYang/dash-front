import {T,PI,tau,v,clamp,rng,canvas,glowTex,group,put,cyl,box,beam,batch,flat} from './mesh.js'

const mint=0x52ffc0,gold=0xffcc53,blocked=0xff4950
const ghost=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity,side:T.DoubleSide})
function band(parent,material,r,w,height){
 const o=put(parent,new T.RingGeometry(r-w,r,64),material,0,height,0)
 o.rotation.x=-PI/2
 return o
}
export function drawSupply(station,s,t,enemy=false){
 const {root,marker,glow,wave,aura}=station
 root.visible=true;root.position.set(s.x,s.y,s.z)
 marker.rotation.y=t*1.73;marker.position.y=1.24+.047*Math.sin(t*5)
 const phase=1-clamp(s.pulse*(s.overclock?2:1),0,1)
 const color=enemy?blocked:s.overclock?gold:mint
 glow.color.setHex(color);wave.material.color.setHex(color);aura.material.color.setHex(color)
 aura.scale.setScalar(s.radius);wave.scale.setScalar(.47+phase*(s.radius-.47))
 wave.material.opacity=.45*(1-phase)
}
export function supplyModel(scene){
 const root=group(scene),body=group(root),glow=flat(mint),steel=0x374051,black=0x1e2631
 root.name='Field supply'
 const shadow=ghost(0x162132,.68)
 shadow.map=canvas(64,64,c=>{
  const g=c.createRadialGradient(32,32,10,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 put(root,new T.PlaneGeometry(1.82,1.82),shadow,0,.018,0).rotation.x=-PI/2
 cyl(body,black,0,.08,0,.48,.14,8,.44)
 cyl(body,0xe88729,0,.175,0,.42,.09,8,.37)
 cyl(body,steel,0,.395,0,.32,.39,12)
 cyl(body,0xeef0dc,0,.647,0,.365,.17,12,.41)
 cyl(body,black,0,.773,0,.419,.09,12,.38)
 cyl(body,glow,0,.832,0,.275,.03,12)
 cyl(body,steel,0,.858,0,.236,.042,12,.14)
 for(let i=0;i<4;i++){
  const side=group(body)
  side.rotation.y=PI*.5*i
  // Recessed grille, enamel panels, hydraulic struts and splayed feet.
  box(side,0xb75032,0,.411,.298,.34,.37,.097,.027)
  box(side,black,0,.406,.345,.235,.245,.018,.009)
  for(let k=0;k<3;k++)box(side,0x8d98aa,0,.342+.065*k,.362,.19,.023,.017)
  for(const sign of [-1,1]){
   beam(side,steel,[.182*sign,.08,.4],[.19*sign,.651,.31],.042)
   beam(side,0xccc3aa,[.182*sign,.243,.375],[.19*sign,.53,.331],.03)
   box(side,black,.15*sign,.063,.405,.14,.12,.19,.017)
   box(side,0xf2b446,.15*sign,.101,.498,.117,.029,.016)
  }
  box(side,glow,0,.659,.397,.21,.065,.03,.012)
 }
 batch(body,1)
 const marker=group(root,0,1.21,0)
 for(let j=0;j<2;j++){
  box(marker,steel,0,0,0,j?.187:.468,j?.468:.187,.095,.024)
  box(marker,glow,0,0,0,j?.128:.413,j?.413:.128,.111,.012)
 }
 batch(marker,1)
 const aura=band(root,ghost(mint,.46),1,.013,.036)
 const wave=band(root,ghost(mint,.47),1,.032,.038)
 root.visible=false
 return {root,glow,marker,aura,wave}
}
function blueprint(scene){
 const root=group(scene),accent=ghost(mint,.88),glass=ghost(mint,.18)
 root.name='Supply footprint'
 band(root,accent,.62,.041,.032)
 band(root,accent,.405,.023,.713)
 cyl(root,glass,0,.376,0,.424,.671,8,.4)
 for(let i=0;i<4;i++){
  const side=group(root)
  side.rotation.y=PI*.5*i
  box(side,accent,0,.042,.652,.137,.016,.182)
  box(side,accent,0,.366,.398,.026,.667,.026)
 }
 box(root,accent,0,.733,0,.417,.01,.115)
 box(root,accent,0,.733,0,.115,.01,.417)
 batch(root,1)
 root.visible=false
 return {root,accent,glass}
}
// Layer curved tongues with a soft halo, then advect each wisp independently.
// Turning the camera leaves the burning fuel stream in its original path.
function flameTexture(){
 return canvas(128,128,c=>{
  const g=c.createRadialGradient(64,69,0,64,69,60)
  g.addColorStop(0,'#ffeb3eb8');g.addColorStop(.6,'#ff6b2440');g.addColorStop(1,'#e7440d00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
  const tongue=(x,y,scale,angle,base,tip)=>{
   c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
   const hot=c.createLinearGradient(0,6,0,-88)
   hot.addColorStop(0,base);hot.addColorStop(1,tip)
   c.fillStyle=hot;c.beginPath()
   c.moveTo(0,0)
   c.bezierCurveTo(-26,0,-32,-23,-23,-43)
   c.bezierCurveTo(-22,-29,-18,-35,-14,-40)
   c.bezierCurveTo(0,-62,-25,-77,8,-96)
   c.bezierCurveTo(-4,-73,21,-64,12,-44)
   c.bezierCurveTo(18,-47,24,-53,22,-60)
   c.bezierCurveTo(42,-36,24,-1,0,0)
   c.fill();c.restore()
  }
  tongue(63,114,1.13,-.083,'#ff712b','#ec3107ac')
  tongue(57,104,.78,-.43,'#ffb627','#ff5d16ed')
  tongue(69,106,.94,.346,'#ffc622','#ff490bd9')
  tongue(64,110,.73,-.08,'#fff9b4','#ffb612')
  tongue(69,104,.48,.31,'#fffce6','#ffe335')
 })
}
export function crewEffects(scene){
 const random=rng(967),wisps=[],axis=v(0,0,1)
 const flame=flameTexture(),spark=glowTex('#ffd153')
 let station,preview,burnPulse=0
 const rings=[0,1,2].map(()=>{
  const o=band(scene,ghost(0xc4f6ff,.53),1,.084,0)
  o.name='Pressure wave';o.visible=false
  return o
 })
 function puff(start,finish,size,end,life,opacity,ember=false,delay=0){
  let o=wisps.find(w=>!w.visible)
  if(!o){
   if(wisps.length>=90)return
   o=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}))
   wisps.push(o);scene.add(o)
  }
  o.name=ember?'Ember':'Flame'
  o.visible=true;o.position.copy(start);o.scale.setScalar(size)
  o.material.map=ember?spark:flame
  o.material.blending=ember?T.AdditiveBlending:T.NormalBlending
  o.material.opacity=delay?0:opacity;o.material.rotation=(random()-.5)*(ember?tau:1.4)
  o.userData={start,finish,size,end,life,age:-delay,opacity,spin:(random()-.5)*5}
 }
 function jet(a,b,right,ray){
  const span=a.distanceTo(b),life=span/23
  if(span<.1)return
  for(let j=0;j<5;j++){
   const end=b.clone().addScaledVector(right,span*(random()-.5)*.24)
   end.y+=span*(random()-.37)*.23
   const {t}=ray(a.x,a.y,a.z,end.x-a.x,end.y-a.y,end.z-a.z)
   if(t<1)end.lerp(a,1-t)
   const ember=j>=3
   puff(a,end,ember?.08:.105,ember?.062:.25+span*(.177+random()*.082),life*(.84+.27*random()),ember?1:.54,ember,(j%3)*.022)
  }
 }
 function blast(a,d,reach){
  for(let [index,o] of rings.entries()){
   o.quaternion.setFromUnitVectors(axis,d)
   o.userData={a,d,reach,age:-index*.031}
   o.position.copy(a);o.material.opacity=0;o.visible=true
  }
 }
 function tick(dt,state){
  for(const o of rings)if(o.visible){
   const q=o.userData,t=(q.age+=dt)/.23
   if(t<0)continue
   if(t>=1){o.visible=false;continue}
   o.position.copy(q.a).addScaledVector(q.d,.1+q.reach*t)
   o.scale.setScalar(.1+q.reach*t*.35);o.material.opacity=.55*(1-t)
  }
  for(const o of wisps)if(o.visible){
   const q=o.userData,t=(q.age+=dt)/q.life
   if(t<0)continue
   if(t>=1){o.visible=false;continue}
   o.position.copy(q.start).lerp(q.finish,t)
   o.position.y+=q.life*t*t*.94;o.material.rotation+=q.spin*dt
   o.scale.setScalar(q.size+(q.end-q.size)*t)
   if(o.material.map===flame)o.scale.x*=.79
   o.material.opacity=q.opacity*clamp((1-t)*2.4,0,1)
  }
  burnPulse-=dt
  if(burnPulse<=0){
   burnPulse=.053
   for(const b of state.fighters)if(b.burn&&!b.dead&&b.i){
    const theta=random()*tau
    const a=v(b.x+.41*Math.cos(theta),b.y+.87+random()*.41,b.z+.41*Math.sin(theta))
    puff(a,a.clone().add(v(0,.52,0)),.44,.129,.38,.89)
    puff(a,a.clone().add(v(.18,1,0)),.127,.017,.42,1,true)
   }
  }
 }
 function view(state){
  const s=state.station,site=state.placement,t=state.elapsed
  if(station)station.root.visible=!!s
  if(preview)preview.root.visible=!!site
  if(s){
   station??=supplyModel(scene)
   drawSupply(station,s,t)
  }
  if(site){
   preview??=blueprint(scene)
   const {root,accent,glass}=preview
   root.visible=true;root.position.set(site.x,site.y,site.z)
   accent.color.setHex(site.ok?mint:blocked);glass.color.copy(accent.color)
   glass.opacity=.146+.04*Math.sin(t*6)
  }
 }
 function reset(){
  if(station)station.root.visible=false
  if(preview)preview.root.visible=false
  for(const o of [...wisps,...rings])o.visible=false
  burnPulse=0
 }
 return {jet,blast,reset,tick,view}
}
