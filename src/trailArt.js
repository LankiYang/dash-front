import {T} from './mesh.js'
// All path chevrons share one draw call. The depth buffer keeps them
// behind doors, cargo and other cover when rounding corners.
export function trailArt(scene){
 const shape=new T.BufferGeometry(),locations=new Float32Array(7*24*3),colors=new Float32Array(locations.length)
 shape.setAttribute('position',new T.BufferAttribute(locations,3).setUsage(T.DynamicDrawUsage))
 shape.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage))
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false})
 const mesh=new T.Mesh(shape,mat)
 mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh)
 const dark=new T.Color(0x0c3d4b),mint=new T.Color(0x63ffe6)
 let cache
 return (route,time)=>{
  mesh.visible=!!route?.arrows.length
  if(!mesh.visible)return
  mat.opacity=.79+.09*Math.sin(time*5)
  if(cache===route)return
  cache=route
  let i=0
  for(const {x,y,z,dx,dz} of route.arrows){
   for(const base of [true,false]){
    const color=base?dark:mint
    for(const side of [-1,1])for(const [u,v] of [[0,.39],[.52,-.04],[.52,-.32],[.52,-.32],[0,.08],[0,.39]]){
     const w=u*side*(base?1.16:1),l=v*(base?1.28:1)
     color.toArray(colors,i)
     locations[i++]=x+dx*l+dz*w
     locations[i++]=y+(base?.079:.09)
     locations[i++]=z+dz*l-dx*w
    }
   }
  }
  shape.setDrawRange(0,i/3)
  shape.attributes.position.needsUpdate=shape.attributes.color.needsUpdate=true
 }
}
