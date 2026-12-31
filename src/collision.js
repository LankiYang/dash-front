import {inTown} from './townPlan.js'
import {clamp} from './mesh.js'
// Segment / box sweep. A negative result means clear, all other results are fractions of the segment.
export function sweep(b,x,y,z,dx,dy,dz,r=0){
 let a=0,t=1
 if(!dx){if(x<b.x0-r||x>b.x1+r)return -1}
 else{
  const f=(b.x0-x-r)/dx,g=(b.x1-x+r)/dx
  a=Math.max(a,Math.min(f,g));t=Math.min(t,Math.max(f,g));if(t<a)return -1
 }
 if(!dz){if(z<b.z0-r||z>b.z1+r)return -1}
 else{
  const f=(b.z0-z-r)/dz,g=(b.z1-z+r)/dz
  a=Math.max(a,Math.min(f,g));t=Math.min(t,Math.max(f,g));if(t<a)return -1
 }
 if(!dy){if(y<b.y-r||y>b.top+r)return -1}
 else{
  const f=(b.y-y-r)/dy,g=(b.top-y+r)/dy
  a=Math.max(a,Math.min(f,g));t=Math.min(t,Math.max(f,g));if(t<a)return -1
 }
 return a
}
export function physics(blocks,inside=inTown){
 function ray(x,y,z,dx,dy,dz,r=0){
  let t=dy<0&&y+dy<r?Math.max(0,(r-y)/dy):1,hit=null
  for(let b of blocks){
   let q=sweep(b,x,y,z,dx,dy,dz,r)
   if(q>=0&&q<t){hit=b;t=q}
  }
  return {t,hit}
 }
 function visible(a,b){
  return ray(a.x,a.y+1.47,a.z,b.x-a.x,b.y-a.y-.27,b.z-a.z).t>=.997
 }
 function walk(b,dt){
  const r=.311,head=1.79,step=.264
  let x=b.x+b.vx*dt,z=b.z+b.vz*dt
  for(let o of blocks){
   if(o.top<=b.y+step||o.y>=b.y+head||x<=o.x0-r||x>=o.x1+r||b.z<=o.z0-r||b.z>=o.z1+r)continue
   x=x<o.x?o.x0-r:o.x1+r;b.vx=0
  }
  for(let o of blocks){
   if(o.top<=b.y+step||o.y>=b.y+head||x<=o.x0-r||x>=o.x1+r||z<=o.z0-r||z>=o.z1+r)continue
   z=z<o.z?o.z0-r:o.z1+r;b.vz=0
  }
  let ground=0,ceil=99
  for(let o of blocks){
   if(x<=o.x0-r||x>=o.x1+r||z<=o.z0-r||z>=o.z1+r)continue
   if(o.top<=b.y+step)ground=Math.max(o.top,ground)
   if(o.y>=b.y+head)ceil=Math.min(ceil,o.y)
  }
  b.x=x;b.z=z
  b.vy-=18.6*dt;b.y+=b.vy*dt
  if(b.y>ceil-head){b.y=ceil-head;b.vy=0}
  if(b.onFloor&&b.y-ground<step&&b.vy<=0)b.y=ground
  b.onFloor=b.y<=ground
  if(b.onFloor){b.y=ground;b.vy=0}
 }
 // Build navigation distances once. Infantry can approach from either flank.
 const W=110,H=146,index=(x,z)=>clamp(Math.round(x*2)+55,0,W-1)+W*clamp(Math.round(z*2)+73,0,H-1)
 const free=new Uint8Array(W*H),px=i=>(i%W-55)/2,pz=i=>(Math.floor(i/W)-73)/2
 for(let i=0;i<free.length;i++){
  const x=px(i),z=pz(i)
  free[i]=inside(x,z)&&!blocks.some(o=>o.top>.18&&o.y<1.81&&x>o.x0-.39&&x<o.x1+.39&&z>o.z0-.39&&z<o.z1+.39)
 }
 function field(x,z){
  const map=new Uint16Array(W*H).fill(65535),q=[index(x,z)]
  map[q[0]]=0
  for(let j=0;j<q.length;j++){
   let i=q[j]
   for(let k of [i+1,i-1,i-W,i+W])if(free[k]&&map[k]===65535){map[k]=map[i]+1;q.push(k)}
  }
  return map
 }
 const goals=[1,-1].map(s=>[[0,-22*s],[12*s,1*s],[-15.25*s,0],[0,20*s]].map(p=>field(...p)))
 const focusGrid=new Map()
 function lead(b,x,z){
  const key=index(x,z)
  if(!focusGrid.has(key)){
   if(focusGrid.size>=24)focusGrid.delete(focusGrid.keys().next().value)
   focusGrid.set(key,field(x,z))
  }
  if(Math.hypot(x-b.x,z-b.z)<3.4&&ray(b.x,.73,b.z,x-b.x,0,z-b.z,.32).t===1)return [x-b.x,z-b.z]
  return direction(b,index(b.x,b.z),focusGrid.get(key))
 }
 function steer(b){
  let i=index(b.x,b.z),map=goals[b.team][b.route]
  if(map[i]<4){b.route=b.route===0?3:0;map=goals[b.team][b.route]}
  return direction(b,i,map)
 }
 function direction(b,i,map){
  let best=i,score=1e6
  for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){
   let j=i+y*W+x
   if(!free[j])continue
   let d=(px(j)-b.x)**2+(pz(j)-b.z)**2
   let quality=map[j]+d*.93+Math.abs(b.lane-px(j))*.2
   if(quality>=score)continue
   if(ray(b.x,.61,b.z,px(j)-b.x,0,pz(j)-b.z,.29).t<.99)continue
   score=quality;best=j
  }
  return [px(best)-b.x,pz(best)-b.z]
 }
 return {ray,visible,walk,steer,lead}
}
