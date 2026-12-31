import {T,group,PI,box,cyl,put,batch,flat,canvas} from './mesh.js'
import {sites} from './dockPlan.js'
export function relays(scene){
 const root=group(scene)
 const targets=sites.map((site,i)=>{
  const o=group(root,site.x,0,site.z)
  const plate=new T.MeshBasicMaterial({map:canvas(128,128,c=>{
   c.fillStyle=i?'#faac2d':'#36daf4';c.beginPath();c.moveTo(64,0);c.lineTo(128,64);c.lineTo(64,128);c.lineTo(0,64);c.fill()
   c.fillStyle='#132039';c.font='italic 1000 70px sans-serif';c.textAlign='center';c.fillText(site.name,61,87)
  }),alphaTest:.3,transparent:true,side:T.DoubleSide})
  const sigil=new T.Sprite(new T.SpriteMaterial({map:plate.map,depthWrite:false}))
  sigil.position.y=3.45;sigil.scale.setScalar(1.32);o.add(sigil)
  const mat=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,opacity:.64,depthWrite:false})
  put(o,new T.RingGeometry(site.r-.129,site.r,64),mat,0,.026,0).rotation.x=-PI/2
  return {site,mat,sigil}
 })
 const device=group(root),beacon=flat(0xff3626)
 box(device,0x1b293c,0,.141,0,.83,.285,.63,.055)
 for(const j of [-1,1])box(device,0xe28e23,.28*j,.16,0,.088,.32,.641,.023)
 box(device,0x364865,0,.31,0,.37,.13,.34,.019)
 box(device,beacon,0,.396,0,.26,.062,.175,.015)
 cyl(device,0x1b2231,.34,.39,.17,.024,.76)
 cyl(device,beacon,.34,.74,.17,.035,.101)
 batch(device,1)
 const aura=new T.MeshBasicMaterial({color:0xff7332,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.7})
 const pulse=put(root,new T.RingGeometry(.938,1,48),aura,0,0,0);pulse.rotation.x=-PI*.5
 return s=>{
  const q=s.bomb;root.visible=!!q
  if(!q)return
  const t=s.elapsed
  for(const {site,mat,sigil} of targets){
   mat.color.set(!q.active?0xffcf49:q.active===site?0xff4b2a:0x9295ab)
   sigil.visible=!q.active||q.active===site
   sigil.position.y=3.45+Math.sin(t*2.5)*.1
  }
  device.visible=pulse.visible=!!q.active
  if(q.active){
   device.position.set(q.point.x,0,q.point.z)
   const f=(t*(s.time<7?3:1.2))%1
   pulse.position.set(q.point.x,.041,q.point.z);pulse.scale.setScalar(.4+f*2.09)
   aura.opacity=.85*(1-f);beacon.color.set(f<.5?0xff4722:0xffee69)
  }
 }
}
