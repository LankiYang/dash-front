import {T,v,group,box,cyl,ball,flat,batch,glowTex,canvas,tau,clamp,rng} from './mesh.js'
import {impactFx} from './impactFx.js'
const fire=glowTex('#ff8722'),spark=glowTex('#ffdc67')
const smoke=canvas(128,128,c=>{
 const random=rng(158)
 for(let i=0;i<36;i++){
  const x=40+48*random(),y=40+48*random(),r=16+random()*21
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff9e546');g.addColorStop(1,'#fff9e500')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 }
})
const plane=new T.PlaneGeometry(1,1)
// The local +Y axis points along the flight path. All rounds share geometry;
// only the exhaust and the remote fuze light need independent transforms.
function makeRocket(){
 const model=group(),body=group(model)
 cyl(body,0x536135,0,0,0,.076,.245,14)
 cyl(body,0x8ca04b,0,.163,0,.079,.091,14,.046)
 cyl(body,0xf5983e,0,.229,0,.046,.051,14,.008)
 cyl(body,0xffc661,0,.089,0,.079,.028,14)
 cyl(body,0x34313e,0,-.135,0,.059,.067,12,.072)
 for(let j=0;j<4;j++){
  const fin=group(body);fin.rotation.y=j*tau/4
  box(fin,0x2e3347,0,-.089,.088,.014,.129,.066).rotation.x=-.31
  box(fin,0xffb444,0,-.118,.126,.015,.032,.015).rotation.x=-.31
 }
 batch(body,1)
 const jet=group(model,0,-.163,0)
 cyl(jet,flat(0xff8c2e),0,-.179,0,.002,.358,10,.069)
 ball(jet,flat(0xfff3ab),0,-.078,0,.056,.153,.056)
 const flare=new T.Sprite(new T.SpriteMaterial({map:fire,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 flare.scale.setScalar(.56);flare.position.y=-.109;jet.add(flare)
 const light=new T.Sprite(new T.SpriteMaterial({map:spark,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 light.position.y=-.179;light.scale.setScalar(.34);model.add(light)
 return model
}
export function effects(scene){
 const pool=[],beamPool=[],markPool=[]
 const impacts=impactFx(scene),random=rng(2173)
 const traceAxis=v(0,1,0),line=v(),tail=v(),rise=v(0,.55,0)
 const template=makeRocket(),rockets=[]
 function rocket(d,special){
  let o=rockets.find(r=>!r.visible)
  if(!o){o=template.clone();rockets.push(o);scene.add(o)}
  o.visible=true;o.scale.setScalar(special?1.44:1)
  o.quaternion.setFromUnitVectors(traceAxis,d)
  o.children[1].visible=true;o.children[2].visible=false
  return o
 }
 function flight(q){
  const {o,a,age,stuck}=q,jet=o.children[1],light=o.children[2]
  o.position.copy(a)
  jet.visible=!stuck;light.visible=stuck
  if(stuck){
   light.scale.setScalar(.32+.12*Math.cos(8*age))
   return
  }
  // Let the apparent muzzle converge on the sightline without shifting hits.
  if(q.offset)o.position.addScaledVector(q.offset,Math.max(0,1-age/.19))
  jet.scale.y=1+.175*Math.sin(91*age)
  if(age>=q.trail){
   tail.copy(o.position).addScaledVector(q.dir,-.39)
   if(!q.offset||age>.05){
    const size=q.special?1.38:1
    puff(tail,spark,.32*size,.068,.063)
    puff(tail,smoke,.24*size,.65*size,.44,0xc6bbb0,rise,q.offset?.44:.6)
   }
   q.trail=age+.018
  }
 }
 function puff(a,map,size,end,time,tint=0xffffff,vel=null,opacity=1){
  let slot=pool.find(s=>!s.o.visible)
  if(!slot){
   if(pool.length>=164)return
   const o=new T.Sprite(new T.SpriteMaterial({depthWrite:false,transparent:true}));scene.add(o);slot={o};pool.push(slot)
  }
  Object.assign(slot,{size,end,time,life:time,vel,opacity})
  const o=slot.o;o.position.copy(a);o.visible=true;o.material.map=map;o.material.color.setHex(tint)
  o.material.opacity=opacity;o.material.rotation=random()*tau
  o.material.blending=map===smoke?T.NormalBlending:T.AdditiveBlending
  o.scale.setScalar(size)
 }
 function tracer(a,b,color=0xffda77){
  let u=beamPool.find(s=>!s.o.visible)
  if(!u){
   if(beamPool.length>=32)u=beamPool.shift()
   else{
    const o=new T.Mesh(new T.CylinderGeometry(.011,.011,1,5),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    scene.add(o);u={o}
   }
   beamPool.push(u)
  }
  const d=line.subVectors(b,a);u.o.visible=true;u.o.position.copy(a).lerp(b,.5)
  u.o.scale.y=d.length();u.o.material.color.setHex(color);u.o.material.opacity=.93;u.life=.072
  u.o.quaternion.setFromUnitVectors(traceAxis,d.normalize())
 }
 function explode(a,large){
  const k=large?1.6:1
  impacts.explode(a,k)
  if(a.y<1.88){
   let m=markPool.find(m=>!m.o.visible)
   if(!m){
    if(markPool.length>=16)m=markPool.shift()
    else{m={o:new T.Mesh(plane,new T.MeshBasicMaterial({map:smoke,transparent:true,depthWrite:false,color:0x241418}))};scene.add(m.o);m.o.rotation.x=-Math.PI/2}
    markPool.push(m)
   }
   m.o.position.set(a.x,.018,a.z);m.o.scale.setScalar(3*k);m.o.visible=true;m.o.material.opacity=.72;m.life=7
  }
 }
 // Hits are reported separately. A tracer that ends in open air leaves no mark.
 function shot(a,b){tracer(a,b)}
 function reset(){
  impacts.reset()
  for(const list of [pool,beamPool,markPool])for(const slot of list)slot.o.visible=false
  for(const o of rockets)o.visible=false
 }
 function update(dt){
  impacts.update(dt)
  for(let u of pool){
   if(!u.o.visible)continue
   u.life-=dt;const q=u.life/u.time
   if(q<=0){u.o.visible=false;continue}
   if(u.vel)u.o.position.addScaledVector(u.vel,dt)
   u.o.scale.setScalar(u.end+(u.size-u.end)*q)
   u.o.material.opacity=q*u.opacity
  }
  for(let u of beamPool)if(u.o.visible){u.life-=dt;u.o.visible=u.life>0;u.o.material.opacity=Math.max(0,u.life/.072)}
  for(let m of markPool)if(m.o.visible){m.life-=dt;m.o.visible=m.life>0;m.o.material.opacity=clamp(m.life*.13,0,.72)}
 }
 return {tracer,explode,shot,rocket,flight,impact:impacts.impact,update,reset}
}
