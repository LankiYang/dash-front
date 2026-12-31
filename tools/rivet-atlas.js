// Produce editable model-space albedo maps from the studio sculpture. Keep
// connected faces in UV islands, separating faces folded away from the chart.
import * as T from 'three'

function charts(g){
 const p=g.attributes.position,idx=g.index.array
 const roots=new Int32Array(idx.length/3)
 const seen=new Map(),xs=new Uint8Array(roots.length)
 const root=i=>{while(i!==roots[i])i=roots[i]=roots[roots[i]];return i}
 const a=new T.Vector3(),b=a.clone(),c=a.clone()
 for(let i=0;i<roots.length;i++){
  const j=i*3
  a.fromBufferAttribute(p,idx[j]);b.fromBufferAttribute(p,idx[j+1]);c.fromBufferAttribute(p,idx[j+2])
  b.sub(a).cross(c.sub(a))
  const x=Math.abs(b.x),y=Math.abs(b.y),z=Math.abs(b.z)
  const axis=x>y&&x>z?0:y>z?1:2,dir=axis*2+(b.getComponent(axis)<0?1:0)
  roots[i]=i;xs[i]=axis
  for(let k=0;k<3;k++){
   const v=idx[j+k],w=idx[j+(k+1)%3],edge=(Math.min(v,w)*p.count+Math.max(v,w))*6+dir
   if(seen.has(edge))roots[root(i)]=root(seen.get(edge))
   else seen.set(edge,i)
  }
 }
 const sets=new Map()
 for(let i=0;i<roots.length;i++){
  const id=root(i),axis=xs[i]
  if(!sets.has(id))sets.set(id,{ids:[],left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity,u:(axis+1)%3,v:(axis+2)%3})
  const group=sets.get(id)
  for(let k=0;k<3;k++){
   const vert=idx[3*i+k],u=p.getComponent(vert,group.u),v=p.getComponent(vert,group.v)
   group.left=Math.min(group.left,u);group.top=Math.min(group.top,v)
   group.right=Math.max(group.right,u);group.bottom=Math.max(group.bottom,v)
   group.ids.push(vert)
  }
 }
 return Array.from(sets.values()).sort((a,b)=>(b.bottom-b.top)-(a.bottom-a.top))
}
function arrange(list,n,border,scale){
 let x=0,y=0,h=0
 for(const c of list){
  const w=Math.ceil((c.right-c.left)*scale)+border*2+1
  const height=Math.ceil((c.bottom-c.top)*scale)+border*2+1
  if(w>n)return false
  if(x+w>n){x=0;y+=h;h=0}
  if(y+height>n)return false
  c.x=x+border;c.y=y+border
  h=Math.max(h,height);x+=w
 }
 return true
}
const rgb=x=>Math.min(255,Math.round(255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055)))
export function paintCharts(g,cloth){
 // Mirroring a piece reverses its winding. Restore the outward winding
 // before projection so double-sided PBR viewers do not light a mirrored
 // eyebrow, ear, buckle or glove from the opposite direction.
 const normal=g.attributes.normal,pos=g.attributes.position,idx=g.index.array
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),fn=a.clone(),unit=a.clone()
 for(let i=0;i<idx.length;i+=3){
  a.fromBufferAttribute(pos,idx[i]);b.fromBufferAttribute(pos,idx[i+1]);c.fromBufferAttribute(pos,idx[i+2])
  fn.crossVectors(b.sub(a),c.sub(a)).normalize()
  let agreement=0
  for(let k=0;k<3;k++){
   unit.fromBufferAttribute(normal,idx[i+k])
   agreement+=fn.dot(unit)
   if(unit.lengthSq()<.00001&&fn.lengthSq()>.99)normal.setXYZ(idx[i+k],fn.x,fn.y,fn.z)
  }
  if(agreement<0){const v=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=v}
 }
 for(let i=0;i<normal.count;i++)if(unit.fromBufferAttribute(normal,i).lengthSq()<.00001)normal.setXYZ(i,0,1,0)
 g.normalizeNormals()
 const n=cloth?2048:1024,border=cloth?4:3,list=charts(g)
 let lo=0,hi=5000
 for(let j=0;j<16;j++){
  const scale=(lo+hi)*.5
  if(arrange(list,n,border,scale))lo=scale
  else hi=scale
 }
 if(lo<100||!arrange(list,n,border,lo))throw Error('UV packing failed '+list.length)
 const {position,uv,color,finish}=g.attributes
 const rgba=new Uint8Array(n*n*4),order=[],coords=[],triangles=[]
 const mask=cloth?.78:0
 const tex=cloth?.image.data
 function paint(i,ia,ib,ic,a,b,c){
  let multi=1
  if(tex){
   const u=a*uv.getX(ia)+b*uv.getX(ib)+c*uv.getX(ic),v=a*uv.getY(ia)+b*uv.getY(ib)+c*uv.getY(ic)
   const x=Math.floor((u-Math.floor(u))*cloth.image.width),y=Math.floor((v-Math.floor(v))*cloth.image.height)
   if(finish.getX(ia)<.07)multi+=mask*(tex[(x+cloth.image.width*y)*4]/215-1)
  }
  for(let j=0;j<3;j++){
   const t=color.array
   const lum=a*t[3*ia+j]+b*t[3*ib+j]+c*t[3*ic+j]
   rgba[4*i+j]=rgb(multi*lum)
  }
  rgba[4*i+3]=255
 }
 for(const chart of list){
  const ids=new Map()
  for(const v of chart.ids){
   if(!ids.has(v)){
    ids.set(v,order.length)
    const x=chart.x+(position.getComponent(v,chart.u)-chart.left)*lo
    const y=chart.y+(position.getComponent(v,chart.v)-chart.top)*lo
    order.push(v);coords.push(x,y)
    paint(Math.round(x)+Math.round(y)*n,v,v,v,1,0,0)
   }
   triangles.push(ids.get(v))
  }
 }
 for(let j=0;j<triangles.length;j+=3){
  const A=triangles[j],B=triangles[j+1],C=triangles[j+2]
  const x=coords[2*A],y=coords[2*A+1],u=coords[2*B]-x,v=coords[2*B+1]-y,w=coords[2*C]-x,h=coords[2*C+1]-y,det=u*h-v*w
  if(Math.abs(det)<1e-10)continue
  const left=Math.ceil(x+Math.min(0,u,w)),right=x+Math.max(0,u,w)
  const top=Math.ceil(y+Math.min(0,v,h)),bottom=y+Math.max(0,v,h)
  for(let py=top;py<=bottom;py++)for(let px=left;px<=right;px++){
   const b=((px-x)*h-(py-y)*w)/det,c=(u*(py-y)-v*(px-x))/det
   if(b>=0&&c>=0&&b+c<=1)paint(px+py*n,order[A],order[B],order[C],1-c-b,b,c)
  }
 }
 // Dilate all charts into their gutters to protect the edges when mipmapped.
 const pixels=new Uint32Array(rgba.buffer),scratch=new Uint32Array(n*n)
 for(let k=0;k<border;k++){
  scratch.set(pixels)
  for(let i=0;i<scratch.length;i++)if(!scratch[i])
   pixels[i]=scratch[i-1]||scratch[i+1]||scratch[i-n]||scratch[i+n]||scratch[i-n-1]||scratch[i+n+1]||scratch[i-n+1]||scratch[i+n-1]||0
 }
 for(let i=0;i<pixels.length;i++)if(!pixels[i])pixels[i]=0xff282320
 const map=new T.DataTexture(rgba,n,n)
 map.colorSpace=T.SRGBColorSpace
 map.name=cloth?'WorkwearAlbedo':'PortraitAlbedo'
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 const result=new T.BufferGeometry()
 result.setIndex(triangles)
 result.setAttribute('uv',new T.Float32BufferAttribute(coords.map(x=>(x+.5)/n),2))
 for(const prop of ['position','normal','skinIndex','skinWeight']){
  const a=g.attributes[prop],l=a.itemSize,array=new a.array.constructor(l*order.length)
  for(let i=0;i<order.length;i++)for(let j=0;j<l;j++)array[i*l+j]=a.array[order[i]*l+j]
  result.setAttribute(prop,new T.BufferAttribute(array,l))
 }
 return {map,geometry:result}
}
