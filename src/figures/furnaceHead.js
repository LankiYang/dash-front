// Coordinates in millimetres, positive Z toward the gaze. All paint lives on
// the geometry so that both the in-game portrait and interchange mesh retain it.
import {T,v,PI,tau,group,disc,ring,sweep,line,ball,box,sides} from './sculpt.js'
import {clamp,mix,put,rng} from '../mesh.js'

const {abs,cos,sin,pow,exp,hypot}=Math
const gauss=x=>exp(-x*x),ramp=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const bump=(x,y,w,h)=>gauss(x/w)*gauss(y/h)
const colors=new Map()
function ink(code){
 if(!colors.has(code))colors.set(code,new T.Color(code))
 return colors.get(code)
}
function color(code){return ink(code).clone()}
function patch(o,n,m,point,closed=false,reverse=false){
 const xyz=[],paint=[],indices=[],cols=closed?n:n+1
 for(let j=0;j<=m;j++)for(let i=0;i<cols;i++){
  const [x,y,z,c]=point(i/n,j/m)
  xyz.push(x,y,z);paint.push(c.r,c.g,c.b)
  if(j>0&&(closed||i<n)){
   const a=j*cols+i,b=j*cols+(i+1)%cols
   if(reverse)indices.push(a-cols,a,b-cols,a,b,b-cols)
   else indices.push(a-cols,b-cols,a,a,b-cols,b)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('dye',new T.Float32BufferAttribute(paint,3))
 g.setIndex(indices);g.computeVertexNormals()
 // At a tapered end the narrowest row may collapse to one point. Transfer
 // the normal from its adjacent row instead of emitting zero vectors in GLB.
 const normal=g.attributes.normal
 for(let i=0;i<normal.count;i++){
  if(!normal.getX(i)&&!normal.getY(i)&&!normal.getZ(i)){
   const j=i<cols?i+cols:i-cols
   normal.setXYZ(i,normal.getX(j),normal.getY(j),normal.getZ(j))
  }
 }
 put(o,g,0x632e29,0,0,0)
}
// Hermite sections of the mandible, zygomatic arch, temples and skull.
// The jaw hinge is further back than the point of maximal cheek width.
const skull=[
 // height, half breadth, front, back, Z at the widest point
 [-117,1,104,102,103],[-115,21,118,77,94],[-110,41,129,40,78],
 [-101,61,134,7,55],[-83,85,130,-42,24],[-61,96,129,-73,1],
 [-42,97,129,-91,-5],[-19,102,127,-112,-6],[1,109,125,-125,-7],
 [20,112,124,-136,-7],[39,109,126,-141,-6],[62,111,128,-141,-7],
 [90,111,125,-136,-9],[115,105,117,-123,-11],[136,94,102,-108,-8],
 [153,76,84,-89,-10],[169,43,47,-57,-6],[174,1,0,-3,-1]
]
function section(y){
 let k=1
 while(k<skull.length-1&&y>skull[k][0])k++
 const a=skull[k-1],b=skull[k],p=skull[Math.max(k-2,0)],q=skull[Math.min(k+1,skull.length-1)]
 const h=b[0]-a[0],t=clamp((y-a[0])/h,0,1),s=t*t
 return a.map((v,i)=>mix(v,b[i],s*(3-2*t))+
  h*((b[i]-p[i])/(b[0]-p[0])*t*(1-t)*(1-t)+(q[i]-v)/(q[0]-a[0])*s*(t-1)))
}
export const smile=x=>-52.5+5.4*pow(abs(x)/45,2.42)+3.09*x/45-.65*gauss(x/10)
const eyeLine=(x,s)=>20.5+2.96*(x-44)/26+(s>0?1.25:0)
function planes(x,y,row=section(y),paint=false){
 const X=abs(x),s=x<0?-1:1
 const [,w,front,,side]=row
 const lateral=clamp(X/w,0,1)
 const fall=Math.sqrt(Math.max(0,1-pow(lateral,2.24)))
 const eye=eyeLine(X,s)
 const orbit=bump(X-46,y-eye,34,22),brow=bump(X-42,y-eye-23,42,12)
 const cheek=bump(X-68,y-(X-53)*.23+2,23,16)
 const cheekHollow=bump(X-79,y+34,21,22)
 const dimple=bump(X-46,y-smile(s*45)+1,7,7)
 const bridge=bump(x,y-14,14.2,37)
 const tip=bump(x,y+10.1,20.7,14.2)
 const wing=bump(X-23,y+12,9.1,8.55)
 const notch=bump(X-17,y+16.8+.19*(X-17),6.6,2.8)
 const nose=bridge*21+tip*23+15.2*wing-2.3*notch+3.4*bump(x,y+17,6,5)
 const fold=bump(X-(30-(y+12)*.53),y+25,5.2,15.5)
 const philtrum=gauss((y+31)/8)*(1.06*gauss((X-6.5)/4)-.62*gauss(X/4))
 const delta=y-smile(x),bow=1.1*gauss((X-9)/6)
 const width=1-ramp(X,19,46)
 const upper=gauss((delta-5.3-bow)/4.8)*width,lower=gauss((delta+6.6)/6.2)*width
 const lip=5.7*upper+5.3*lower-1.72*width*gauss(delta/2.8)
 const chin=bump(x,y+91,37,18),cleft=bump(x,y+91,4.5,9)
 const mouthPlane=bump(x,y+43,50,24)
 const jaw=3.7*chin-1.6*cleft-4.6*bump(x,y+71,26,6.6)
 const z=side+fall*(front-side+6.9*brow-11.5*orbit+8.8*cheek-5.1*cheekHollow+
  nose-1.4*fold+4.9*mouthPlane+philtrum+lip-3.5*dimple+jaw)
 if(!paint)return z

 const c=color(0xab5737)
 c.lerp(ink(0x773632),.49*lateral*lateral)
 c.lerp(ink(0x642a2c),.87*orbit).lerp(ink(0xd67742),.46*brow)
 c.lerp(ink(0xe87e50),.49*cheek).lerp(ink(0x853737),.38*cheekHollow)
 c.lerp(ink(0xe0875c),.33*tip+.25*bump(x+3,y-8,6,26))
 c.lerp(ink(0x582327),.24*bump(x,y+20,30,5)+.29*fold)
 c.lerp(ink(0x3b191e),.92*notch+.53*dimple)
 c.lerp(ink(0x63302f),.52*bump(x,y+70,35,6))
 c.lerp(ink(0x793436),.77*upper).lerp(ink(0xc36251),.83*lower)
 c.lerp(ink(0x39181f),.94*width*gauss(delta/3.1))
 // A feathered beard shadow follows the cheek and wraps around the jaw.
 const edge=70-.77*Math.max(0,X-34)+5*gauss((X-39)/13)
 const beard=ramp(-y,edge-10,edge+16)
 const whiskers=bump(X-19,delta-13,17,4.5)
 const fleck=.5+.5*sin(35.77*x+42.81*y)*cos(y*18.6-x*5.13)
 c.lerp(ink(0x442832),(.51+.24*fleck)*beard+.23*whiskers)
 // Two uneven traces of ash follow the cheekbone below the left eye.
 const ash=bump(x-74,y-1-.27*(x-74),22,5)+.63*bump(x-71,y+7-.3*(x-71),14,3.6)
 c.lerp(ink(0x2a1c27),ash*(.55+.25*fleck))
 c.lerp(ink(0x431f24),ramp(y,70,92)*.6)
 c.lerp(ink(0xb96b4a),.087*abs(sin(x*8.902+y*7.04))*gauss(y/62))
 c.multiplyScalar(1-.39*ramp(-y,83,110))
 return [z,c]
}
function face(o){
 // Concentrate samples over the nose and mouth, leave long spans for the
 // area concealed by the cropped hair and ear cups.
 patch(o,150,105,(u,t)=>{
  const y=t<.78?-117+t/.78*178:61+(t-.78)/.22*113
  const row=section(y),[,w,,back,side]=row
  const f=2*u-1,angle=PI*f*(.345+.655*f*f)
  const x=w*sin(angle),v=cos(angle)
  const [z,c]=v>=0?planes(x,y,row,true):
   [side+(side-back)*v,color(0x954531).lerp(ink(0x743125),-v*.45)]
  const hairline=41+57*v-8*gauss((v-.48)/.18)
  const fade=ramp(y,hairline-29,hairline+18)
  c.lerp(ink(0x20161c),fade*(.97+.014*sin(x*2.341+y*3.92)*sin(v*324.81)))
  return [x,y,z,c]
 },true)
}
function stubble(o){
 // Short, uneven whiskers around the chin soften into the feathered shadow.
 const random=rng(8714)
 for(let j=0;j<744;j++){
  const y=-35-random()*74
  const x=section(y)[1]*(random()*2-1)*.96
  const edge=72-.75*Math.max(0,abs(x)-34)+4*gauss((abs(x)-39)/13)
  if(-y<edge+random()*7)continue
  const c=color(0x64352c).lerp(ink(0x281c22),random()*.7)
  const width=.43+random()*.47,height=1.02+1.76*random()
  const lean=-(x/102)*.63+(random()-.5)*.45
  patch(o,1,1,(u,t)=>{
   const X=x+(u-.5)*width*(.61+.39*t)+lean*(1-t)
   const Y=y+t*height
   return [X,Y,planes(X,Y)+.49+.19*(1-t),c]
  })
 }
}
function lips(o){
 // A sliver of enamel appears on the lifted side of the smile. Lock both
 // corners to the surrounding face instead of adding independent lip shapes.
 patch(o,56,8,(u,t)=>{
  const x=(u-.5)*87
  const dy=pow(sin(PI*u),.76),y=smile(x)+(t-.52)*dy*(4.45+2.77*u)
  const z=planes(x,y)+.36+dy*(.48+.28*sin(t*PI))
  const teeth=ramp(u,.12,.23)*(1-ramp(u,.83,.94))*ramp(t,.22,.46)*(1-ramp(t,.84,1))
  const c=color(0x33171f).lerp(ink(0xffe0ca),teeth*(.92-.24*t))
  return [x,y,z,c]
 })
}
export function furnaceEye(u,t,s){
 const x=18.5+54*u
 const f=pow(Math.max(0,sin(PI*u)),.73)
 const y=eyeLine(x,s)+f*mix(-8.55+.48*s,10.25+2.81*(u-.5)+.54*s,t)
 const z=planes(s*x,y)+.93+f*(4.65+3.14*sin(PI*t))
 return [s*x,y,z]
}
function eye(o,s){
 const aperture=(u,t)=>furnaceEye(u,t,s)
 // The iris and pupil share the corneal curvature and naturally disappear
 // behind the lid when the expression narrows.
 patch(o,66,24,(u,t)=>{
  const [x,y,z]=aperture(u,t)
  const dx=x-s*44.3,dy=y-22.1-.5*s
  const r=hypot(dx,dy),angle=Math.atan2(dy,dx)
  const white=color(0xffe8d4).lerp(ink(0xd07e6e),.58*pow(abs(2*u-1),5))
  const iris=color(0x663328).lerp(ink(0xbb7136),clamp(.44-dy*.067,0,1))
  iris.multiplyScalar(.94+.09*cos(angle*23+r/4)+.05*sin(angle*39))
  iris.lerp(ink(0x271720),ramp(r,8.3,10.2))
  iris.lerp(ink(0x171421),1-ramp(r,5.5,6.9))
  white.lerp(iris,1-ramp(r,10.4,11.3))
  white.multiplyScalar(1-.64*t**2.44-.26*(1-t)**4)
  white.lerp(ink(0xfffbef),1-ramp(hypot(dx+3.2,dy-4.3),2,2.9))
  white.lerp(ink(0xffe6bd),.87*(1-ramp(hypot(dx-3.4,dy+4.1),.7,1.64)))
  return [x,y,z,white]
 },false,s<0)
 for(const top of [0,1]){
  const linePts=[]
  for(let k=0;k<=26;k++){
   const u=k/26
   linePts.push([...aperture(u,top),.32+sin(PI*u)*(top?1.31:.49)])
  }
  sweep(o,top?0x301420:0x562428,linePts,6)
  patch(o,32,6,(u,t)=>{
   const [x,y,z]=aperture(u,top),f=sin(PI*u)
   const h=y+(top?1:-1)*t*(.25+(top?8.25:6.12)*f)
   const depth=mix(z,planes(x,h)-.28,t)+f*sin(PI*t)*(top?2.49:1.19)
   const c=color(top?0xb26146:0xbd613f).lerp(ink(0x52242a),top?.72*t:.24*t)
   return [x,h,depth,c]
  },false,(s<0)===!!top)
 }
 // The raised brow is a flattened wedge tapering into the temple.
 const brow=(u,t)=>{
  const x=13+72*u
  const center=34.2+7.6*sin(u*PI*.93)+6.4*u-8.6*u**6+(s>0?6.9:0)
  const h=pow(Math.max(0,sin(PI*u)),.43)*(8.87-5.4*u)+.38
  const y=center+(2*t-1)*h
  const z=planes(s*x,y)-.16+h*(.08+.58*pow(Math.max(0,sin(PI*t)),.47))
  return [s*x,y,z]
 }
 patch(o,32,7,(u,t)=>{
  const c=color(0x24131b).lerp(ink(0x58332b),.46*t+.18*sin(48*u-7*t))
  return [...brow(u,t),c]
 },false,s<0)
 for(let i=0;i<3;i++){
  const path=[]
  for(let n=0;n<7;n++){
   const u=.006+.032*n+i*.013
   const q=brow(u,Math.min(.96,.055+.13*n+.11*i))
   path.push([...q,.21+.37*sin(PI*n/6)])
  }
  sweep(o,0x38201e,path,5)
 }
 const nostril=[]
 for(let i=0;i<12;i++){
  const t=i/11,x=(11.5+11.4*t)*s,y=-17.7+.95*t+1.9*sin(PI*t)
  nostril.push([x,y,planes(x,y)+.38,.17+1.37*sin(PI*t)])
 }
 sweep(o,0x411c22,nostril,7)
}
export function furnaceHead(o,p){
 const skin=group(o)
 face(skin);stubble(skin);lips(skin)
 for(const s of sides)eye(skin,s)
 curls(o);headset(o,p)
 return skin
}

function curls(o){
 const random=rng(5912)
 // A low, close fade supports swept locks. Their centre lines travel from
 // the forehead to the nape on offset meridians instead of lying in rows.
 function scalp(a,t){
  const x=sin(a),r=cos(a),h=r*sin(t),z=r*cos(t)
  const normal=v(x,h,z).normalize()
  const tangent=v(r,-x*sin(t),-x*cos(t)).normalize()
  const back=v(0,cos(t),-sin(t))
  const point=v(113*x+5*h,80+104*h+5*z,-9+135*z)
  return {normal,tangent,back,point}
 }
 patch(o,74,21,(u,t)=>{
  const a=u*tau,b=PI*.5*t
  const x=sin(a)*cos(b),z=cos(a)*cos(b)
  const c=color(0x211522).lerp(ink(0x432828),.37+.28*sin(21*a+sin(36*b)))
  return [115*x+5*sin(b),81+108*sin(b)+z*5,-9+137*z,c]
 },true)
 for(let row=0;row<12;row++){
  const lat=-1.267+2.534*(row+.5)/12
  const count=Math.round(9*cos(lat))
  for(let j=0;j<count;j++){
   const degree=random(),u0=lat+(random()-.5)*.102
   const start=(j+random()*.66)*PI/count
   const span=(1.47+.4*random())*PI/count
   const offset=random()*tau,width=14.1+random()*3.55
   const wave=.57+.47*random(),strength=5.2+3.3*random()
   const ridge=gauss((u0+.37)/.79)*gauss((start-.28)/.81)
   const gold=degree>.64?.49*degree:.083*degree
   const twist=random()*PI
   const height=10.5+ridge*16+random()*3.2
   const strand=t=>{
    const angle=.094+start*.884+t*span
    const {normal,tangent,back,point}=scalp(u0+.151*t*gauss((angle-1.13)/1.38),angle)
    const phase=wave*t*tau+offset
    const lift=height*sin(PI*t)+strength*sin(phase)
    point.addScaledVector(tangent,strength*cos(phase)+8*sin(t*PI))
    point.addScaledVector(normal,-4+lift)
    point.addScaledVector(back,-ridge*sin(t*PI)*11)
    return {point,normal}
   }
   const strandPoint=(a,t)=>{
    const {point,normal}=strand(t),lobe=sin(PI*t)**.42
    const axis=strand(t+.005).point.sub(strand(t-.005).point).normalize()
    const lateral=axis.clone().cross(normal).normalize()
    const out=lateral.clone().cross(axis)
    a+=1.23*sin(PI*t+offset)
    const w=width*lobe*(1+.094*sin(a*3+twist+t*4)+.063*sin(a*5+twist+t*6))
    point.addScaledVector(lateral,w*cos(a))
    point.addScaledVector(out,w*.74*sin(a))
    const m=clamp(.26+.38*lobe+.27*sin(a),0,1)
    const c=color(0x191320).lerp(ink(0x653928),m*m*(.33+.37*degree))
    const streak=gauss((t-.48)/.34)*pow(Math.max(0,sin(a+.4)),2.2)
    c.lerp(ink(0xe3944d),(.13+1.24*ridge)*streak*gold)
    c.multiplyScalar(.81+.29*cos(a*4+3.5*t))
    return [point.x,point.y,point.z,c]
   }
   const samples=[]
   patch(o,10,13,(u,t)=>{
    const sample=strandPoint(tau*u,t)
    samples.push(sample)
    return sample
   },true,true)
   // Taper the highlights directly along the faceted lock. Sampling the
   // actual ring prevents a bright detached edge in the side silhouette.
   const spin=1.41+.71*sin(twist*2)
   for(let h=0;h<(start<1.21?2:1);h++){
    const col=(spin+.52*h)/tau*10,i=Math.floor(col)
    patch(o,1,18,(u,t)=>{
     const j=Math.round(18*t),row=2+Math.floor(j/2)
     const f=clamp(col-i,.18,.82)+(u-.5)*(.19-h*.08)*(.015+sin(PI*t))
     // Follow alternating diagonal edges to stay on each underlying triangle.
     const left=samples[(row+j%2)*10+i],right=samples[row*10+i+1]
     const centre=strand((row+(j%2)*(1-f))/13).point
     const p=v(...left).lerp(v(...right),f)
     p.addScaledVector(p.clone().sub(centre).normalize(),.17)
     const c=left[3].clone().lerp(right[3],f)
     c.lerp(ink(gold>.2?0xe59852:0xab6043),(.168+.54*gold)*sin(PI*t))
     return [p.x,p.y,p.z,c]
    },false,true)
   }
  }
 }
}
function headset(o,p){
 const navy=0x191926,carbon=0x262536,gunmetal=0x515566,amber=0xf8ab32
 const band=(angle,t)=>{
  const y=64+22*t+12*cos(angle)+4*sin(angle)
  const [,w,front,back,side]=section(y)
  const h=sin(angle),f=cos(angle),pad=4+1.56*sin(PI*t)
  const x=(w+pad)*h
  const z=side+(f>0?(front-side+pad)*Math.sqrt(1-pow(abs(h),2.24)):(side-back+pad)*f)
  return [x,y,z]
 }
 patch(o,100,10,(u,t)=>{
  const a=u*tau
  const c=color(navy).lerp(ink(0x484357),.6*sin(PI*t))
  c.lerp(ink(0x827776),.39*gauss((t-.16)/.089))
  return [...band(a,t),c]
 },true)
 for(const s of sides){
  // Padded receivers sit over visible earlobes and clip into the band.
  const side=group(o,s*109,-6,-11)
  side.rotation.y=s*PI/2
  ball(side,0x8a432e,0,-5,0,20,35,14,14)
  ball(side,0xa45339,-s*8,-29,7,12,14,9,12)
  if(s===1){
   ring(side,0xeaa338,-11,-44,11,7,2.1,1,1.19,16)
   disc(side,0xffde80,-11,-38,14,3.1,3,8)
  }
  sweep(side,carbon,[[5,85,2,11,4],[5,69,8,12,6],[3,60,10,9,6],[1,25,12,9,6]],8,3)
  box(side,gunmetal,4,71,12,23,20,7,3)
  box(side,p.coat,4,70,16,15,7,4)
  disc(side,navy,0,4,8,34,20,24)
  ring(side,carbon,0,4,7,31,5.3)
  disc(side,gunmetal,0,4,19,32,8,24)
  disc(side,navy,0,4,24,28,7,24)
  ring(side,amber,0,4,27,24.5,1.91)
  disc(side,carbon,0,4,28,21,4,18)
  for(const d of [-1,1])line(side,gunmetal,[
   [d*8,21,31],[d*5,22,31],[d*2,22.5,31]
  ],1.14,5)
  for(let k=-2;k<=2;k++){
   const w=29-2*k*k
   box(side,navy,0,4+6*k,30.2,w,3.4,1.2)
   box(side,gunmetal,0,5+6*k,31.2,w,1,1)
  }
  for(let i=0;i<3;i++)disc(side,0x8996b0,28*sin(i*tau/3),4+28*cos(i*tau/3),28,1.9,2,7)
  for(let i=0;i<3;i++){
   patch(o,5,1,(u,t)=>{
    const a=s*(.79+.091*i+.057*u+.069*t)
    const [x,y,z]=band(a,.24+.52*t)
    return [x+.8*sin(a),y,z+.8*cos(a),ink(i===0?p.lit:i===2?0xffe2a1:amber)]
   },false,s<0)
  }
 }
}
