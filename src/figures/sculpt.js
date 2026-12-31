// Character surfaces are described in metres. Local +Z is the face, +Y is up.
import {T,v,PI,tau,put,group,box,ball,cyl} from '../mesh.js'
export {T,v,PI,tau,group,box,ball,cyl}
export const gold=0xeaa338, light=0xffde80, shade=0x7c421e, bright=0xffefae, ink=0x12172d, steel=0x8996b0, silver=0xe4e9fa, leather=0x472338, deep=0x241423, flap=0x673c3a, blue=0x13cfff, ice=0xadfbff
export const sides=[-1,1]
export function joint(parent,name,x=0,y=0,z=0){
 const o=group(parent,x,y,z);o.name=name;return o
}
export function ring(p,c,x,y,z,r,t,sx=1,sy=1,n=22){
 let a=put(p,new T.TorusGeometry(r,t,6,n),c,x,y,z)
 a.scale.set(sx,sy,1);return a
}
export function disc(p,c,x,y,z,r,d,n=14){
 const a=cyl(p,c,x,y,z,r,d,n);a.rotation.x=PI*.5;return a
}
function geometry(pts,idx){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
 return g
}
// [height, half-width, half-depth, forward offset, lateral offset, edge darkening]
export function loft(p,c,rows,n=14,square=1,pleats=0){
 const pts=[],idx=[],values=[]
 const bend=x=>Math.sign(x)*Math.pow(Math.abs(x),square)
 for(let j=0;j<rows.length;j++){
  const [y,w,d,z=0,x=0,ao=1]=rows[j]
  for(let i=0;i<n;i++){
   const a=tau*i/n,sc=1+(i%2?pleats:-pleats)
   pts.push(x+bend(Math.sin(a))*w*sc,y,z+bend(Math.cos(a))*d*sc)
   values.push(ao*(i%2?1:1-pleats*5))
   const u=j*n+i,k=j*n+(i+1)%n
   if(j)idx.push(u-n,k-n,u,k-n,k,u)
  }
 }
 const base=n*(rows.length-1)
 for(let i=1;i<n-1;i++)idx.push(0,i+1,i,base,base+i,base+i+1)
 const g=geometry(pts,idx);g.setAttribute('tone',new T.Float32BufferAttribute(values,1))
 return put(p,g,c,0,0,0)
}
// A tapered swept surface for sculpted hair, piping, folds and filigree.
// Control points contain XYZ, section width, and optional depth.
export function sweep(p,c,path,n=7,steps=1,guide=[0,0,1]){
 const pts=[],idx=[],a=v(...guide)
 let rows=path
 if(steps>1){
  rows=[]
  for(let i=0;i<path.length-1;i++){
   let b=path[i],d=path[i+1],s=path[Math.max(0,i-1)],q=path[Math.min(path.length-1,i+2)]
   for(let j=0;j<steps;j++){
    const t=j/steps,l=t*t,f=t*l
    rows.push(b.map((v,k)=>v*(1-3*l+2*f)+d[k]*(3*l-2*f)+.5*(d[k]-s[k])*(t-2*l+f)+.5*(q[k]-v)*(f-l)))
   }
  }
  rows.push(path.at(-1))
 }
 let prev
 for(let j=0;j<rows.length;j++){
  const [x,y,z,w,h=w]=rows[j]
  let axis=v(...rows[Math.min(j+1,rows.length-1)]).sub(v(...rows[Math.max(j-1,0)])).normalize()
  let side=v().crossVectors(axis,a)
  if(side.lengthSq()<1e-5)side.crossVectors(axis,v(0,1,0))
  side.normalize();if(prev&&side.dot(prev)<0)side.negate();prev=side
  let out=v().crossVectors(axis,side)
  for(let i=0;i<n;i++){
   let ang=tau*i/n,dx=w*Math.cos(ang),dy=h*Math.sin(ang)
   pts.push(x+side.x*dx+out.x*dy,y+side.y*dx+out.y*dy,z+side.z*dx+out.z*dy)
   const u=j*n+i,k=j*n+(i+1)%n
   if(j)idx.push(u-n,k-n,u,k-n,k,u)
  }
 }
 const base=n*(rows.length-1)
 for(let i=1;i<n-1;i++)idx.push(0,i+1,i,base,base+i,base+i+1)
 return put(p,geometry(pts,idx),c,0,0,0)
}
export function line(p,c,path,r,n=6,steps=1){return sweep(p,c,path.map(pt=>[...pt,r]),n,steps)}
// Raised metalwork with a hard central ridge, finished on both faces.
export function jewel(p,colors,border,at,h,z=0){
 const pts=[],idx=[],tones=[]
 for(let sign of [1,-1]){
  for(let i=0;i<border.length;i++){
   const u=border[i],k=border[(i+1)%border.length]
   let col=new T.Color(colors[i%colors.length])
   for(let xy of [u,k,at]){
    idx.push(idx.length)
    pts.push(...xy,z+(xy===at?sign*h:0))
    tones.push(col.r,col.g,col.b)
   }
  }
 }
 const g=geometry(pts,idx)
 g.setAttribute('dye',new T.Float32BufferAttribute(tones,3))
 return put(p,g,colors[0],0,0,0)
}
export function mirror(p,s,x=0,y=0,z=0){
 let a=group(p,x*s,y,z);a.scale.x=s;return a
}
const enamel=new Set([gold,light,bright,shade,steel,silver,0x3d3343,0x402f2b,0xb87631,0xcb202f,0xf73d34,0x213342,0x89322d,0x742134,0xfbe4ac,0x354561,0xa65b15])
const luminous=new Set([blue,ice,0x3affb1,0x38d8ff,0xb6ff72,0xd5faff,0xff7141])
const surface=new T.ShaderMaterial({
 side:T.DoubleSide,
 vertexShader:`
  attribute vec3 dye;
  attribute vec2 finish;
  varying vec3 vInk;
  varying vec3 vNormalWS;
  varying vec3 vToEye;
  varying vec2 vFinish;
  void main(){
   vInk=dye; vFinish=finish;
   vec4 wp=modelMatrix*vec4(position,1.);
   vNormalWS=mat3(modelMatrix)*normal;
   vToEye=cameraPosition-wp.xyz;
   gl_Position=projectionMatrix*viewMatrix*wp;
  }
 `,
 fragmentShader:`
  varying vec3 vInk;
  varying vec3 vNormalWS;
  varying vec3 vToEye;
  varying vec2 vFinish;
  void main(){
   vec3 V=normalize(vToEye),N=normalize(vNormalWS);
   N*=sign(dot(N,V));
   float nov=clamp(dot(N,V),.0,1.);
   vec3 L=normalize(vec3(-.46,.86,.57)), R=reflect(-V,N);
   float nl=dot(N,L), rim=pow(1.-nov,3.), metal=vFinish.x;
   float lit=.52+.30*smoothstep(-.33,.18,nl)+.28*max(0.,nl);
   vec3 bounce=mix(vec3(.59,.51,.71),vec3(1.,1.08,1.23),N.y*.5+.5);
   vec3 rgb=vInk*(bounce*lit+vec3(.18,.13,.075)*smoothstep(.28,.48,nl));
   float hot=pow(max(0.,dot(normalize(L+V),N)),48.);
   float hair=pow(max(0.,1.-abs(R.y-.36)*2.83),4.);
   float edge=smoothstep(.42,1.,dot(N,normalize(vec3(.48,.68,-.73))));
   vec3 coat=mix(vec3(.82,.91,1.),vec3(1.,.94,.73),metal);
   rgb+=coat*(hot*(.046+metal*.58)+hair*(.012+metal*.14));
   rgb+=vec3(.38,.62,.96)*rim*(.075+.48*metal)+edge*(vInk*.39+vec3(.085,.129,.21));
   rgb+=vInk*metal*(.53*smoothstep(.17,.26,R.y)-.29+.16*(1.-smoothstep(-.61,-.46,R.y)));
   float foil=smoothstep(.14,.44,vInk.r-vInk.b)*smoothstep(.23,.61,vInk.g);
   rgb*=1.+.47*foil;
   rgb+=vec3(.34,.26,.11)*foil*(.28+metal*abs(N.y));
   rgb*=.65+.35*smoothstep(.0,.28,nov);
   rgb=mix(rgb,vInk*1.46,vFinish.y);
   rgb=mix(rgb,vec3(.23,.58,1.),min(.23,dot(vToEye,vToEye)*.000071));
   gl_FragColor=vec4(rgb,1.);
   #include <colorspace_fragment>
  }
 `
})
// One indexed draw per articulation. Preserve the colour, finish and AO of each surface.
export function pack(node,orient=false){
 node.updateWorldMatrix(true,true)
 const inv=node.matrixWorld.clone().invert(),matrix=new T.Matrix4(),nm=new T.Matrix3(),pt=v(),dir=v()
 const verts=[],norms=[],dye=[],fin=[],idx=[]
 node.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,{position,normal,tone,dye:colors}=g.attributes,base=verts.length/3
  matrix.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(matrix)
  let m=o.material.color,key=m.getHex(),metal=enamel.has(key)?1:.055,glow=luminous.has(key)?1:0
  for(let j=0;j<position.count;j++){
   pt.fromBufferAttribute(position,j).applyMatrix4(matrix)
   dir.fromBufferAttribute(normal,j).applyMatrix3(nm).normalize()
   verts.push(pt.x,pt.y,pt.z);norms.push(dir.x,dir.y,dir.z)
   let ao=tone?tone.getX(j):1
   if(colors)dye.push(colors.getX(j),colors.getY(j),colors.getZ(j))
   else dye.push(m.r*ao,m.g*ao,m.b*ao)
   fin.push(metal,glow)
  }
  // A mirrored part needs reversed winding once its reflection has been
  // baked into the parent. Otherwise ordinary glTF lights invert one side.
  const reversed=orient&&matrix.determinant()<0,indices=g.index?.array
  const count=indices?.length??position.count
  for(let j=0;j<count;j+=3){
   const a=indices?indices[j]:j,b=indices?indices[j+1]:j+1,c=indices?indices[j+2]:j+2
   idx.push(a+base,(reversed?c:b)+base,(reversed?b:c)+base)
  }
 })
 const g=new T.BufferGeometry()
 for(let [name,arr,size] of [['position',verts,3],['normal',norms,3],['dye',dye,3],['finish',fin,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 g.setIndex(idx);node.clear();put(node,g,surface,0,0,0)
 return node
}
