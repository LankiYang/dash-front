import {T,PI,tau,group} from './mesh.js'
export function marker(scene){
 const disk=group(scene)
 const solid=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide})
 const aura=solid.clone(),faint=solid.clone()
 const part=(shape,mat,y)=>{
  const mesh=new T.Mesh(shape,mat)
  mesh.rotation.x=-PI*.5;mesh.position.y=y
  disk.add(mesh);return mesh
 }
 part(new T.RingGeometry(.963,1,112),solid,.031)
 part(new T.RingGeometry(.39,.96,104),faint,.016)
 for(let k=0;k<8;k++)part(new T.RingGeometry(.902,.92,12,1,k*PI/4+.095,.58),solid,.035)
 const edges=new T.Mesh(new T.CylinderGeometry(.996,1,.26,100,1,true),aura)
 edges.position.y=.14;disk.add(edges)
 return s=>{
  disk.visible=s.mode==='zone'
  if(!disk.visible)return
  const z=s.zone
  disk.position.set(z.x,z.y??0,z.z);disk.scale.set(z.r,1,z.r)
  solid.color.set(z.contested?0xffc345:z.owner===0?0xff475b:z.owner===1?0x15c9ff:0xfff5b0)
  const wobble=Math.sin(s.elapsed*(z.contested?9:4))
  solid.opacity=.87+wobble*.11
  aura.color.copy(solid.color);aura.opacity=.14+.07*wobble
  faint.color.copy(solid.color);faint.opacity=.075+.05*z.progress
  edges.scale.y=1+wobble*.33
 }
}
