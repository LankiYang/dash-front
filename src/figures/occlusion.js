import {T,v,clamp} from '../mesh.js'
// Short-range self-shadow baked in the reference pose. All instances share one
// set of weights per cut of clothing, including both colourways.
const weights=new Map()
export function shade(root,id){
 const meshes=[]
 root.updateMatrixWorld(true)
 root.traverse(o=>{if(o.isMesh)meshes.push(o)})
 if(!weights.has(id))weights.set(id,bake(meshes))
 const occ=weights.get(id)
 for(let j=0;j<meshes.length;j++){
  const g=meshes[j].geometry
  if(g.userData.shaded)continue
  g.userData.shaded=true
  const portrait=meshes[j].parent.name==='head'
  const ink=g.attributes.dye
  for(let i=0;i<ink.count;i++){
   // Facial detail can be smaller than a shadow texel. Use the painted
   // contact colour there and keep a soft contribution from the hat.
   let a=occ[j][i]
   if(portrait)a=.64+.36*a
   ink.setXYZ(i,ink.getX(i)*a,ink.getY(i)*a,ink.getZ(i)*(.084+.916*a))
  }
  ink.needsUpdate=true
 }
}
export function bake(meshes,N=195,k=77,probes=18,range=.34){
 const depth=new Float32Array(N*N)
 const data=meshes.map(m=>{
  const pos=m.geometry.attributes.position,count=pos.count
  return {verts:pos.clone().applyMatrix4(m.matrixWorld),indices:m.geometry.index.array,
   normals:m.geometry.attributes.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(m.matrixWorld)),
   x:new Float32Array(count),y:new Float32Array(count),z:new Float32Array(count),weights:new Float32Array(count),occluded:new Float32Array(count)}
 })
 for(let j=0;j<probes;j++){
  const y=-.93+1.9*j/probes,r=Math.sqrt(1-y*y),u=2.4*j
  const view=v(Math.cos(u)*r,y,Math.sin(u)*r),U=v(0,1,0).cross(view).normalize(),V=v().crossVectors(view,U)
  depth.fill(-10)
  for(const {verts,x,y,z,indices} of data){
   for(let i=0;i<x.length;i++){
    let a=verts.getX(i),b=verts.getY(i)-1.064,c=verts.getZ(i)
    x[i]=(a*U.x+b*U.y+c*U.z)*k+N*.5
    y[i]=(a*V.x+b*V.y+c*V.z)*k+N*.5
    z[i]=a*view.x+b*view.y+c*view.z
   }
   for(let i=0;i<indices.length;i+=3){
    const aa=indices[i],bb=indices[i+1],cc=indices[i+2]
    let X=x[aa],Y=y[aa],A=x[bb]-X,B=y[bb]-Y,C=x[cc]-X,D=y[cc]-Y,det=A*D-B*C
    if(Math.abs(det)<.01)continue
    let u0=Math.ceil(Math.min(X,x[bb],x[cc])),u1=Math.max(X,x[bb],x[cc])
    let v0=Math.ceil(Math.min(Y,y[bb],y[cc])),v1=Math.max(Y,y[bb],y[cc])
    for(let iy=v0;iy<=v1;iy++)for(let ix=u0;ix<=u1;ix++){
     let p=((ix-X)*D-(iy-Y)*C)/det,q=(A*(iy-Y)-B*(ix-X))/det
     if(p<0||q<0||p+q>1)continue
     let d=z[aa]*(1-p-q)+p*z[bb]+q*z[cc]
     depth[iy*N+ix]=Math.max(depth[iy*N+ix],d)
    }
   }
  }
  for(let {normals:n,x,y,z,weights,occluded} of data){
   for(let i=0;i<x.length;i++){
    const f=n.getX(i)*view.x+n.getY(i)*view.y+n.getZ(i)*view.z
    if(f<.19)continue
    const d=depth[Math.round(y[i])*N+Math.round(x[i])]-z[i]
    weights[i]+=f
    if(d>(.539/k)/f&&d<range)occluded[i]+=f*(1-d/range)
   }
  }
 }
 return data.map(d=>d.weights.map((w,i)=>clamp(1-1.09*d.occluded[i]/(w+.01),.39,1)))
}
