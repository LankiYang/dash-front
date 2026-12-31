import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export {T}
export const PI=Math.PI, tau=PI*2, v=(...a)=>new T.Vector3(...a), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t
export function rng(seed=71){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export const rand=rng(),choice=a=>a[Math.floor(rand()*a.length)]
export function canvas(w,h,draw,repeat=false){
 let cn=document.createElement('canvas');cn.width=w;cn.height=h;draw(cn.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(cn);tex.colorSpace=T.SRGBColorSpace
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=4
 return tex
}
const mats=new Map(), geometries=new Map()
function cached(id,build){if(!geometries.has(id))geometries.set(id,build());return geometries.get(id)}
export function mat(color){
 if(color.isMaterial)return color
 if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color}))
 return mats.get(color)
}
export function paint(color,map){return new T.MeshLambertMaterial({color,map})}
export function flat(color){return new T.MeshBasicMaterial({color})}
export function group(root,x=0,y=0,z=0){
 const a=new T.Group();if(root)root.add(a);a.position.set(x,y,z);return a
}
export function put(root,g,c,x,y,z){
 const o=new T.Mesh(g,mat(c));root.add(o);o.position.set(x,y,z);return o
}
export function box(p,c,x,y,z,w,h,d,r=0){
 if(r)return put(p,cached([w,h,d,r].join(','),()=>new RoundedBoxGeometry(w,h,d,1,r)),c,x,y,z)
 const o=put(p,cached('box',()=>new T.BoxGeometry()),c,x,y,z)
 o.scale.set(w,h,d);return o
}
export function ball(p,c,x,y,z,w,h=w,d=w,n=12){
 const o=put(p,cached('ball'+n,()=>new T.SphereGeometry(1,n,Math.max(5,n*.625|0))),c,x,y,z)
 o.scale.set(w,h,d);return o
}
export function cyl(p,c,x,y,z,r,h,n=12,t=r){
 const o=put(p,cached('tube'+n+'/'+(t/r),()=>new T.CylinderGeometry(t/r,1,1,n)),c,x,y,z)
 o.scale.set(r,h,r);return o
}
export function beam(p,c,a,b,r,s=r,n=10){
 const d=v(...b).sub(v(...a)),m=v(...a).addScaledVector(d,.5)
 let o=cyl(p,c,m.x,m.y,m.z,r,d.length(),n,s)
 o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o
}
export function beamBox(p,c,a,b,w,d,r=0){
 const dir=v(...b).sub(v(...a)),m=v(...a).addScaledVector(dir,.5)
 let o=box(p,c,m.x,m.y,m.z,w,dir.length(),d,r)
 o.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize());return o
}
export function shape(p,c,points,depth,edge=0){
 const path=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)))
 const geo=new T.ExtrudeGeometry(path,{depth,bevelEnabled:!!edge,bevelThickness:edge,bevelSize:edge,bevelSegments:1})
 return put(p,geo,c,0,0,-depth*.5)
}
const basic=new T.MeshLambertMaterial({vertexColors:true})
const lit=new T.MeshPhongMaterial({vertexColors:true,shininess:21,specular:0x303446})
const hero=new T.MeshPhongMaterial({vertexColors:true,shininess:19,specular:0x938faa})
// A broad cool reflection band and a warm ground bounce model the stylized metal finish.
hero.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 R = reflect(-normalize(vViewPosition), normal);
  float metalnessHint=1.-smoothstep(0.23,0.42,diffuseColor.r-diffuseColor.b);
  float edge=pow(clamp(1.-dot(normalize(vViewPosition),normal),0.,1.),3.);
  float band=pow(max(0.,1.-abs(R.y-0.45)*2.),6.);
  float stripe=pow(max(0.,1.-abs(R.y+0.19)*4.),10.);
  vec3 sheen=vec3(.44,.61,.96)*(band*.214+stripe*.065+edge*.22);
  outgoingLight *= 0.87 + 0.15*smoothstep(-.18,.64,R.y);
  outgoingLight += sheen*metalnessHint + vec3(.1,.055,.015)*max(0.,-R.y)*.26;
  #include <opaque_fragment>
 `)
}
export function batch(container,mode=0){
 // Pack fixed parts into vertex-coloured meshes. Keep each movable joint independent.
 const buckets=new Map(), inv=new T.Matrix4()
 container.updateWorldMatrix(true,true);inv.copy(container.matrixWorld).invert()
 container.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,key=m.map||m.isMeshBasicMaterial?m:[basic,lit,hero][mode]
  let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  const {position:pos,normal:n}=g.attributes,cs=new Float32Array(pos.count*3)
  for(let i=0;i<pos.count;i++){
   const k=mode?(.96+.12*n.getY(i)):(.91+.1*n.getY(i))
   cs[i*3]=m.color.r*k;cs[i*3+1]=m.color.g*k;cs[i*3+2]=m.color.b*k
  }
  g.setAttribute('color',new T.BufferAttribute(cs,3))
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(g)
 })
 container.clear()
 for(let [key,geos] of buckets){
  const obj=put(container,mergeGeometries(geos),key,0,0,0)
  obj.castShadow=!mode&&!key.transparent;obj.receiveShadow=!mode&&!key.isMeshBasicMaterial
 }
 return container
}
export function glowTex(color){
 return canvas(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fff');g.addColorStop(.18,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,0,128,128)
 })
}
