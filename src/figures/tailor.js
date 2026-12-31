// Pattern drafting for the crew. All measurements are in millimetres.
// Chest panels, bias tape and fasteners are laid on the same folded surface.
import {T,PI,tau,put,clamp,mix} from '../mesh.js'
import {line} from './sculpt.js'
const bell=x=>Math.exp(-x*x),pow=(x,k)=>Math.sign(x)*Math.pow(Math.abs(x),k)
function interpolate(rows,y){
 let j=1
 while(j+1<rows.length&&rows[j][0]<y)j++
 const a=rows[j-1],b=rows[j],l=rows[Math.max(0,j-2)],h=rows[Math.min(rows.length-1,j+1)]
 const t=clamp((y-a[0])/(b[0]-a[0]),0,1),u=1-t
 return a.map((x,i)=>mix(x,b[i],t*t*(3-2*t))+
  ((b[i]-l[i])*t*u*u*(b[0]-a[0])/(b[0]-l[0])-(h[i]-x)*t*t*u*(b[0]-a[0])/(h[0]-a[0])))
}
function surface(o,c,n,m,loop,pt){
 const p=[],idx=[],tone=[],w=loop?n:n+1
 for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
  const [x,y,z,a=1]=pt(i/n,j/m)
  p.push(x,y,z);tone.push(a)
  if(j&&i<n){
   const q=j*w+i,r=j*w+(i+1)%w
   idx.push(q-w,r-w,q,r-w,r,q)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('tone',new T.Float32BufferAttribute(tone,1))
 g.setIndex(idx);g.computeVertexNormals()
 return put(o,g,c,0,0,0)
}
// Each stress line carries its own valley, rebounding fold and painted value.
// [height, slope, height scale, depth, centre angle, angular width]
export function fitted(o,c,rows,folds=[],n=44,m=36,k=.92){
 const y0=rows[0][0],y1=rows.at(-1)[0],profile=rows.map(([y,w,d,z=0,x=0])=>[y,w,d,z,x])
 function point(row,a,extra=0){
  const [y,w,d,z,x]=row,s=Math.sin(a),t=Math.cos(a)
  let dr=0,value=.98+.07*t+.045*Math.sin(2*a+.67)
  for(const [base,slope,size,r,u,b] of folds){
   const q=Math.atan2(Math.sin(a-u),Math.cos(a-u)),v=(y-base-slope*q)/size
   if(Math.abs(q)>2*b||v<-3||v>4)continue
   const along=bell(q/b),valley=bell(v),rise=bell((v-1.34)*.84)
   dr+=along*r*(.85*rise-valley)
   value+=along*(.21*rise-.37*valley)
  }
  return [x+pow(s,k)*(w+dr),y,z+pow(t,k)*(d+dr+extra),Math.max(.39,value)]
 }
 const sample=(x,y,h=0)=>{
  const row=interpolate(profile,y),a=Math.asin(pow(clamp((x-row[4])/row[1],-.99,.99),1/k))
  const z=point(row,a)[2]
  return [x,y,z+h]
 }
 let row
 surface(o,c,n,m,true,(u,v)=>{
  if(!u)row=interpolate(profile,mix(y0,y1,v))
  return point(row,u*tau)
 })
 return sample
}
// A curved strip built from width stations. Wrapping the surface avoids
// straight straps floating above the jacket when viewed in profile.
export function panel(o,c,at,rows,trim=null,n=6,m=12){
 const path=rows.map(([y,l,r,h=4])=>[y,l,r,h])
 let row
 function position(u,q){
  const [y,l,r,h]=q
  return at(mix(l,r,u),y,h+Math.sin(u*PI)*1.5)
 }
 surface(o,c,n,m,false,(u,v)=>{
  if(!u)row=interpolate(path,mix(rows[0][0],rows.at(-1)[0],v))
  return [...position(u,row),.72+.38*Math.sin(u*PI)**.48]
 })
 const uv=(u,v)=>position(u,interpolate(path,mix(rows[0][0],rows.at(-1)[0],v)))
 if(trim)for(const u of [.03,.97])line(o,trim,Array.from({length:m+1},(_,j)=>uv(u,j/m)),2.25,5)
 return uv
}
export function stitch(o,c,position,n=8,w=2,d=1){
 const p=[],idx=[]
 for(let i=0;i<n;i++){
  for(const t of [.16,.86]){
   const u=(i+t)/n,[x,y,z]=position(u),[x1,y1]=position(u+.002)
   const r=.5*w/(Math.hypot(x1-x,y1-y)||1),dx=(y1-y)*r,dy=(x-x1)*r
   p.push(x-dx,y-dy,z+d,x+dx,y+dy,z+d)
  }
  const q=i*4
  idx.push(q,q+1,q+2,q+2,q+1,q+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
 put(o,g,c,0,0,0)
}
// Rolled edges and layered neckwear. Each row carries its own offset,
// lateral bias and front drop. The ends turn inward toward the neck.
export function wrap(o,c,rows,n=34){
 return surface(o,c,n,rows.length-1,true,(u,v)=>{
  const [y,w,d,slope=0,drop=0,shade=1,x=0,z=0]=rows[Math.round(v*(rows.length-1))]
  const a=u*tau,s=Math.sin(a),t=Math.cos(a)
  const over=Math.max(t,0)**2
  return [x+w*s,y+s*slope-drop*over+3*Math.sin(3*a),z+t*d,shade*(1+.036*Math.cos(5*a))]
 })
}
// Raised claw-like folds, or a tapered edge laid on a surface. The thread
// follows ordered points on the front surface, never crossing the centre.
export function crease(o,c,at,path,wide=4,depth=3){
 const a=path.map(([x,y,h=0])=>at(x,y,h))
 surface(o,c,4,a.length-1,false,(u,v)=>{
  const i=Math.round(v*(a.length-1)),[x,y,z]=a[i],prev=a[Math.max(0,i-1)],next=a[Math.min(a.length-1,i+1)]
  const dx=next[0]-prev[0],dy=next[1]-prev[1],s=Math.sin(PI*v)**.46,r=(u*2-1)*s*wide/(Math.hypot(dx,dy)||1)
  return [x+dy*r,y-dx*r,z+depth*s*Math.sin(PI*u),.55+.72*u]
 })
}
