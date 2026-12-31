import {T,PI,group,v} from './mesh.js'
import {repaint} from './finishes.js'
const ww=672,hh=308
// Render on the existing WebGL device. Reading back only on an actual edit
// or drag avoids an extra WebGL context and a readback every animation frame.
export function inspectWeapon(renderer,sources){
 const target=new T.WebGLRenderTarget(ww,hh,{samples:2})
 target.texture.colorSpace=T.SRGBColorSpace
 const pic=document.createElement('canvas')
 pic.width=ww;pic.height=hh
 const context=pic.getContext('2d'),frame=context.createImageData(ww,hh)
 const pixels=new Uint8Array(ww*hh*4),scene=new T.Scene()
 const camera=new T.OrthographicCamera(-ww/hh,ww/hh,1,-1,.01,12)
 camera.position.set(0,.28,4);camera.lookAt(0,0,0)
 const key=new T.DirectionalLight(0xfff0d9,2.67),rim=new T.DirectionalLight(0x92dfff,2)
 key.position.set(-3,5,2);rim.position.set(1,1,-3)
 scene.add(new T.HemisphereLight(0xfff9fb,0xcfb7a0,1.69),key,rim)
 const incline=group(scene),turn=group(incline),body=group(turn)
 incline.rotation.z=.106
 const bg=new T.Color(),bounds=new T.Box3(),size=v(),mid=v(),part=new T.Box3()
 let last='',angle=null,weapon
 return (d,gear)=>{
  const slot=d.slot,choice=gear.slots[slot],role=d.role
  const kind=slot?(choice?8+slot:3+slot):role<4?role:role+2
  const id=[kind,role,slot,choice,gear.paint.hex].join('/')
  const spin=d.spin||0
  if(id===last&&angle===spin)return pic
  if(id!==last){
   if(weapon){repaint(weapon,0);body.remove(weapon)}
   weapon=sources[kind].clone(true);weapon.visible=true
   weapon.position.set(0,0,0)
   weapon.rotation.set(0,0,0)
   weapon.traverse(o=>{
    if(o.name==='Field Kit')o.visible=slot===0&&!!choice
    if(o.name==='StockTube'||o.name==='FourRack')o.visible=!choice
    if(o.name==='EightRack')o.visible=!!choice
    if(o.name==='LooseShells'||o.isSprite||o.isLight)o.visible=false
   })
   repaint(weapon,gear.paint.hex)
   if(kind===1)weapon.rotation.y=PI
   if(slot===2)weapon.rotation.z=-1.43
   else weapon.rotation.y+=PI*.5
   weapon.updateMatrixWorld(true)
   bounds.makeEmpty()
   weapon.traverseVisible(o=>{
    if(!o.isMesh)return
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
    bounds.union(part)
   })
   bounds.getSize(size);bounds.getCenter(mid)
   weapon.position.sub(mid)
   body.add(weapon)
   body.scale.setScalar(Math.min(3.9/size.x,1.59/Math.max(.001,size.y+.13*size.z)))
  }
  last=id;angle=spin
  turn.rotation.y=spin-.2;turn.rotation.x=kind===3?.323:.131
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
  renderer.getClearColor(bg)
  renderer.setRenderTarget(target)
  renderer.setClearColor(0x000000,0)
  renderer.clear();renderer.render(scene,camera)
  renderer.readRenderTargetPixels(target,0,0,ww,hh,pixels)
  renderer.setRenderTarget(old);renderer.setClearColor(bg,alpha)
  for(let i=0;i<hh;i++)frame.data.set(pixels.subarray(i*ww*4,(i+1)*ww*4),(hh-1-i)*ww*4)
  context.putImageData(frame,0,0)
  return pic
 }
}
