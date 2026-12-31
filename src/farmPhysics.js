import encoded from '../art/farmCollision.js'
import limits from '../art/farmCollisionBounds.js'
const W=72,H=108,PAD=.5,HEIGHT=1.79,STEP=.35,RADIUS=.311
const ix=x=>Math.min(W-1,Math.max(0,Math.floor(x+W/2)))
const iz=z=>Math.min(H-1,Math.max(0,Math.floor(z+H/2)))
const clamp=(t,a,b)=>Math.min(b,Math.max(t,a))
const dot=(a,b,c,x,y,z)=>a*x+b*y+c*z
// One shared spatial index, independent of renderer / AI state. A cell
// includes a half-metre fringe so the whole player radius fits a query.
function indexScene(){
 const s=atob(encoded)
 let n=0
 function next(){
  let a=0,shift=0,c
  do{c=s.charCodeAt(n++);a|=(c&127)<<shift;shift+=7}while(c&128)
  return (a>>>1)^-(a&1)
 }
 const count=next(),faces=next(),points=[],cells=Array.from({length:W*H},()=>[])
 let x=0,y=0,z=0,i=0
 for(let q=0;q<count;q++)points.push({x:(x+=next())/512,y:(y+=next())/512,z:(z+=next())/512})
 for(let f=0;f<faces;f++){
  const a=points[i+=next()],b=points[i+=next()],c=points[i+=next()]
  const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,area=Math.hypot(nx,ny,nz)
  if(area<1e-9)continue
  const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x),y0=Math.min(a.y,b.y,c.y),y1=Math.max(a.y,b.y,c.y),z0=Math.min(a.z,b.z,c.z),z1=Math.max(a.z,b.z,c.z)
  const face={a,b,c,x0,x1,y0,y1,z0,z1,nx:nx/area,ny:ny/area,nz:nz/area,stamp:0}
  for(let j=iz(z0-PAD),end=iz(z1+PAD);j<=end;j++)
   for(let k=ix(x0-PAD),last=ix(x1+PAD);k<=last;k++)cells[j*W+k].push(face)
 }
 return cells
}
function over(t,x,z){
 if(x<t.x0||x>t.x1||z<t.z0||z>t.z1||!t.ny)return -Infinity
 const {a,b,c}=t
 const det=(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)
 const u=((x-a.x)*(c.z-a.z)-(z-a.z)*(c.x-a.x))/det
 const v=((z-a.z)*(b.x-a.x)-(x-a.x)*(b.z-a.z))/det
 return u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001?a.y+(b.y-a.y)*u+(c.y-a.y)*v:-Infinity
}
// Clip a mesh edge to the capsule's vertical interval, then measure the
// horizontal distance to the surviving segment. Vertical edges are points.
function edgeNear(a,b,x,z,lo,hi,r2){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,den=dx*dx+dz*dz
 let start=0,end=1
 if(dy>0){start=Math.max(0,(lo-a.y)/dy);end=Math.min(1,(hi-a.y)/dy)}
 else if(dy<0){start=Math.max(0,(hi-a.y)/dy);end=Math.min(1,(lo-a.y)/dy)}
 else if(a.y<lo||a.y>hi)return false
 if(end<start)return false
 const u=den?clamp(((x-a.x)*dx+(z-a.z)*dz)/den,start,end):start
 return (a.x+u*dx-x)**2+(a.z+u*dz-z)**2<r2
}
function perimeter(x,z,y){
 if(Math.abs(x)>32||Math.abs(z)>50||y>12.39)return false
 for(const b of limits)if(x>=b[0]&&x<=b[3]&&z>=b[2]&&z<=b[5])return false
 return true
}
function positiveEdge(a,b,p,x,y,z){
 const ex=b.x-a.x,ey=b.y-a.y,ez=b.z-a.z
 x-=a.x;y-=a.y;z-=a.z
 return dot(ey*z-ez*y,ez*x-ex*z,ex*y-ey*x,p.nx,p.ny,p.nz)>=-1e-7
}
function footEdge(a,b,x,z,r2,y){
 const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz
 const u=l?clamp(((x-a.x)*dx+(z-a.z)*dz)/l,0,1):0
 const h=a.y+u*(b.y-a.y)
 return h<=y+.001&&(a.x+dx*u-x)**2+(a.z+dz*u-z)**2<=r2?h:-Infinity
}
// First time a moving sphere touches an edge, including both endpoint caps.
// Each triangle also tests its own face, so a bullet cannot skip thin planks.
function edgeTime(a,b,x,y,z,dx,dy,dz,r2,speed2,limit){
 const ex=b.x-a.x,ey=b.y-a.y,ez=b.z-a.z,edge2=ex*ex+ey*ey+ez*ez
 x-=a.x;y-=a.y;z-=a.z
 const s=dot(x,y,z,ex,ey,ez),v=dot(dx,dy,dz,ex,ey,ez)
 const d=x*x+y*y+z*z-r2,w=dot(x,y,z,dx,dy,dz)
 if(d<=0)return 0
 if(w<0&&w*w>=speed2*d)limit=Math.min(limit,(-w-Math.sqrt(w*w-speed2*d))/speed2)
 const A=edge2*speed2-v*v,B=edge2*w-s*v,C=edge2*d-s*s
 if(C<=0&&s>=0&&s<=edge2)return 0
 const disc=B*B-A*C
 if(A>1e-12&&B<0&&disc>=0){
  const t=(-B-Math.sqrt(disc))/A,u=s+t*v
  if(t>=0&&t<limit&&u>=0&&u<=edge2)limit=t
 }
 return limit
}
function contact(p,x,y,z,dx,dy,dz,r,speed2,limit){
 const {a,b,c,nx,ny,nz}=p
 const d=dot(nx,ny,nz,x-a.x,y-a.y,z-a.z),w=dot(nx,ny,nz,dx,dy,dz)
 if((d>r&&d+w*limit>r)||(d< -r&&d+w*limit< -r))return limit
 if(!r&&Math.abs(w)<1e-12)return limit
 const gap=clamp(d,-r,r),t=d===gap?0:(gap-d)/w
 if(t>=0&&t<limit){
  const q=x+t*dx-gap*nx,h=y+t*dy-gap*ny,k=z+t*dz-gap*nz
  if(positiveEdge(a,b,p,q,h,k)&&positiveEdge(b,c,p,q,h,k)&&positiveEdge(c,a,p,q,h,k))return t
 }
 if(!r)return limit
 limit=edgeTime(a,b,x,y,z,dx,dy,dz,r*r,speed2,limit)
 limit=edgeTime(b,c,x,y,z,dx,dy,dz,r*r,speed2,limit)
 return edgeTime(c,a,x,y,z,dx,dy,dz,r*r,speed2,limit)
}
let shared
export function farmPhysics(){
 if(shared)return shared
 const cells=indexScene(),near=(x,z)=>cells[ix(x)+iz(z)*W]
 function ground(x,z,y=Infinity){
  let h=-Infinity
  for(const t of near(x,z)){
   if(t.ny<.56||t.y0>y+.001||t.y1<=h)continue
   const f=over(t,x,z)
   if(f<=y+.001&&f>h)h=f
  }
  return h
 }
 function clear(x,z,y,r=.32,ankle=STEP){
  if(!Number.isFinite(y)||!perimeter(x,z,y))return false
  const lo=y+ankle,hi=y+HEIGHT-.002,r2=r*r
  for(const t of near(x,z)){
   if(t.y1<=lo||t.y0>=hi||x+r<=t.x0||x-r>=t.x1||z+r<=t.z0||z-r>=t.z1)continue
   const level=over(t,x,z)
   if(level>lo&&level<hi)return false
   const {a,b,c}=t
   if(edgeNear(a,b,x,z,lo,hi,r2)||edgeNear(b,c,x,z,lo,hi,r2)||edgeNear(c,a,x,z,lo,hi,r2))return false
  }
  return true
 }
 function floors(x,z){
  const a=[]
  for(const t of near(x,z)){
   if(t.ny<.56)continue
   const h=over(t,x,z)
   if(h>-Infinity&&!a.some(y=>Math.abs(y-h)<.012)&&clear(x,z,h))a.push(h)
  }
  return a.sort((a,b)=>b-a).filter((h,i)=>!i||a[i-1]-h>STEP)
 }
 let stamp=0
 function ray(x,y,z,dx,dy,dz,r=0){
  const speed2=dx*dx+dy*dy+dz*dz
  const sx=dx>0?1:-1,sz=dz>0?1:-1
  let gx=Math.floor(x),gz=Math.floor(z),t=1,hit=null
  const deltaX=dx?1/Math.abs(dx):Infinity,deltaZ=dz?1/Math.abs(dz):Infinity
  let tx=dx?(gx+(dx>0?1:0)-x)/dx:Infinity,tz=dz?(gz+(dz>0?1:0)-z)/dz:Infinity
  const left=x+Math.min(dx,0)-r,right=x+Math.max(dx,0)+r,low=y+Math.min(0,dy)-r,high=y+Math.max(0,dy)+r
  const nearZ=z+Math.min(0,dz)-r,farZ=z+Math.max(0,dz)+r
  const fringe=Math.max(0,Math.ceil(r-PAD)),id=++stamp
  // Traverse grid cells in entry order and stop once the closest hit is
  // inside the current cell. A face spanning several cells is tested once.
  while(true){
   const l=ix(gx-fringe),u=ix(gx+fringe),v=iz(gz+fringe)
   for(let j=iz(gz-fringe);j<=v;j++)for(let k=l;k<=u;k++){
    for(const p of cells[j*W+k]){
     if(p.stamp===id)continue
     p.stamp=id
     if(p.y1<low||p.y0>high||p.x0>right||p.x1<left||p.z1<nearZ||p.z0>farZ)continue
     const q=contact(p,x,y,z,dx,dy,dz,r,speed2,t)
     if(q<t){hit=p;t=q}
    }
   }
   if(!(Math.min(tx,tz)<t))return {hit,t}
   if(tx<tz){gx+=sx;tx+=deltaX}else{gz+=sz;tz+=deltaZ}
  }
 }
 function visible(a,b){
  return ray(a.x,a.y+1.47,a.z,b.x-a.x,b.y-a.y-.27,b.z-a.z).t>=.997
 }
 // Use a narrow foot ring for stairs. On a continuous incline the sole
 // follows the actual plane at its centre, avoiding an offset uphill.
 function support(x,z,y,foot=RADIUS){
  let h=ground(x,z,y)
  const r2=foot*foot
  for(const p of near(x,z)){
   if(p.ny<.56||p.y0>y+.001||p.y1<=h+.012||x+foot<p.x0||x-foot>p.x1||z+foot<p.z0||z-foot>p.z1)continue
   if(p.ny<.97&&h>p.y0-.2)continue
   const {a,b,c}=p
   h=Math.max(h,footEdge(a,b,x,z,r2,y),footEdge(b,c,x,z,r2,y),footEdge(c,a,x,z,r2,y))
  }
  return h
 }
 function walk(b,dt){
  const count=Math.max(1,Math.ceil(Math.max(Math.abs(b.vx),Math.abs(b.vz))*dt/.125))
  const tick=dt/count
  for(let i=0;i<count;i++){
   const prev=b.y,step=b.onFloor?STEP:.045
   const x=b.x+b.vx*tick,z=b.z+b.vz*tick,ankle=b.onFloor?STEP:.075
   let floor=support(x,z,prev+step)
   if(clear(x,z,Math.max(prev,floor),RADIUS,ankle)){b.x=x;b.z=z}
   else{
    if(b.vx){
     const h=support(x,b.z,prev+step)
     if(clear(x,b.z,Math.max(prev,h),RADIUS,ankle))b.x=x
     else b.vx=0
    }
    floor=support(b.x,z,prev+step)
    if(clear(b.x,z,Math.max(prev,floor),RADIUS,ankle))b.z=z
    else{b.vz=0;floor=support(b.x,b.z,prev+step)}
   }
   b.vy-=18.6*tick
   const delta=b.vy*tick
   const snap=(b.onFloor&&b.vy<=0&&prev+delta-floor<STEP)||prev+delta<=floor
   const next=snap?floor:prev+delta
   b.onFloor=snap
   b.y=next
   if(!clear(b.x,b.z,next,RADIUS)&&clear(b.x,b.z,prev,RADIUS)){
    // A thin ledge can clip the edge of the cylinder even with no surface
    // directly under the centre. Sweep the full head and body interval.
    let lo=0,hi=1
    for(let j=0;j<7;j++){
     const u=(lo+hi)*.5
     if(clear(b.x,b.z,prev+(next-prev)*u,RADIUS))lo=u
     else hi=u
    }
    b.y=prev+(next-prev)*lo
    b.onFloor=snap||next<prev
    b.vy=0
   }else if(snap)b.vy=0
   // Unmeshed strips at the far perimeter must never drop a player into
   // empty space. Return to the most recent supported position.
   if(b.onFloor&&Number.isFinite(floor)){
    b.safeX=b.x;b.safeY=b.y;b.safeZ=b.z
   }else if(b.y< -4&&Number.isFinite(b.safeY)){
    b.x=b.safeX;b.y=b.safeY;b.z=b.safeZ;b.onFloor=true;b.vx=b.vy=b.vz=0
   }
  }
 }
 return shared={ground,clear,floors,ray,visible,walk,support}
}
