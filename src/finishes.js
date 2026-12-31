import {T} from './mesh.js'
const baseline=new WeakMap(),last=new WeakMap()
export function repaint(root,hex=0){
 if((last.get(root)||0)===hex)return
 last.set(root,hex)
 const target=new T.Color(hex||0xffffff)
 root.traverse(node=>{
  if(!node.isMesh||!node.material?.vertexColors||node.material.transparent||node.material.map)return
  const original=baseline.get(node)||node.geometry
  const g=original.getAttribute('color')
  if(!g)return
  if(node.geometry!==original)node.geometry.dispose()
  node.geometry=original
  if(!hex)return
  baseline.set(node,original)
  node.geometry=original.clone()
  const rgb=node.geometry.getAttribute('color')
  for(let i=0;i<g.count;i++){
   const r=g.getX(i),v=g.getY(i),b=g.getZ(i)
   const hi=Math.max(r,v,b),lo=Math.min(r,v,b)
   // Leave rubber, highlights, brass and painted sight dots intact.
   if(hi<.087||lo>.56||(r>.67&&v>.28&&b<.14)||hi-lo<.072)continue
   const weight=Math.min(1,.33+hi*.85)
   rgb.setXYZ(i,r*.13+target.r*weight,v*.13+target.g*weight,b*.13+target.b*weight)
  }
 })
}

// Secondary primary-weapon configurations use an enamel heat shield or
// counterweight on the appropriate barrel. The bore stays unobstructed.
export function conversion(p,type,center,radius){
 const addon=new T.Group()
 addon.name='Field Kit'
 p.add(addon)
 addon.position.set(...center)
 const [cl,high]=[[0x268cbe,0xf5b628],[0x317996,0xff8928],[0x23bacc,0x96ffff],[0xf5faff,0xf34561],[0x72d6ff,0xffe4a2],[0xd85623,0xffc53f],[0x28c9a7,0xffeba1]][type]
 const metal=0x122039
 const ring=(z,r,len,color)=>{
  const m=new T.Mesh(new T.CylinderGeometry(r,r,len,20,1,true),new T.MeshPhongMaterial({color,side:T.DoubleSide}))
  m.position.z=z;m.rotation.x=Math.PI/2
  addon.add(m)
 }
 ring(0,radius,radius*1.6,cl)
 for(const s of [-1,1]){
  ring(s*radius*.82,radius*1.044,radius*.17,metal)
  ring(s*radius*.59,radius*1.018,radius*.1,high)
 }
 for(let j=0;j<9;j++){
  const m=new T.Mesh(new T.BoxGeometry(.23*radius,.094*radius,.72*radius),new T.MeshPhongMaterial({color:j%3?metal:high}))
  m.rotation.z=j*Math.PI*2/9
  m.position.set(0,radius,0).applyEuler(m.rotation)
  addon.add(m)
 }
 addon.visible=false
 return addon
}
