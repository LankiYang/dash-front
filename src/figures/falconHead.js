// White Falcon. Local coordinates in millimetres around the ear axis.
// Continuous skull sections measured at the chin, mouth, zygoma, orbit and crown.
import {T,PI,tau,group,loft,line,sweep,mirror,disc,ring,box,ball,sides} from './sculpt.js'
import {put,mix,clamp,rng} from '../mesh.js'
const C=x=>new T.Color(x)
const bell=x=>Math.exp(-x*x),smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const coal=0x24162d,bronze=0xbd7030,gilt=0xf5b446,satin=0xffdea2,cream=0xfff4dd,navy=0x24283f,petrol=0x123254,ice=0x81faff
function sample(rows,y){
 let i=0
 while(i+2<rows.length&&y>rows[i+1][0])i++
 const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(i+2,rows.length-1)]
 const L=c[0]-b[0],u=clamp((y-b[0])/L,0,1),v=1-u
 return b.map((q,j)=>mix(q,c[j],u*u*(3-2*u))+L*u*v*(v*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-q)/(d[0]-b[0])))
}
function patch(o,n,m,point,wrap=false,reverse=false){
 const pos=[],ink=[],idx=[],r=wrap?n:n+1
 for(let j=0;j<=m;j++)for(let i=0;i<r;i++){
  const [x,y,z,c]=point(i/n,j/m,j)
  pos.push(x,y,z)
  const dye=c.isColor?c:C(c)
  ink.push(dye.r,dye.g,dye.b)
  const k=i+j*r,h=(i+1)%r+j*r
  if(j&&(wrap||i<n)){
   if(reverse)idx.push(k-r,k,h-r,h-r,k,h)
   else idx.push(k-r,h-r,k,h-r,h,k)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('dye',new T.Float32BufferAttribute(ink,3))
 g.setIndex(idx);g.computeVertexNormals()
 return put(o,g,0x705050,0,0,0)
}
// height, half width, foremost plane, temple depth, occipital depth
const skull=[
 [-108,2,78,77,76],[-106,15,91,68,54],[-100,29,102,51,22],
 [-87,47,109,29,-32],[-72,62,110,16,-61],[-52,75,113,6,-83],
 [-24,89,114,0,-103],[2,97,116,-1,-117],[23,99.5,115,-3,-127],
 [43,99,117,-5,-131],[68,101,119,-6,-131],[98,99,111,-6,-124],
 [128,89,96,-7,-113],[153,66,70,-7,-85],[170,37,37,-7,-54],[177,1,-5,-7,-9]]
export const lipLine=x=>-52+4.7*(Math.min(1,Math.abs(x)/35)**2)+1.05*bell((Math.abs(x)-9)/7)
const nose=[[-31,0,8],[-25,1,9],[-20,10,9.7],[-15,18.5,12.6],[-10,22.6,13.7],[-6,22.1,13.1],[2,18,11.7],[17,13,10.6],[31,8,12.2],[44,2,15],[59,0,16]]
function surface(x,y,b=sample(skull,y),paint=false){
 const X=Math.abs(x),u=Math.min(.999999,X/b[1]),forward=(1-u**2.17)**.52
 const G=(c,w,h,d)=>bell((X-c)/w)*bell((y-h)/d)
 const brow=G(39,36,42+X*.08,13)
 const hollow=G(45,28,17,15)
 const cheek=G(59,33,-7+.16*(X-57),23)
 const ala=G(13,7.8,-15,6.8),ridge=sample(nose,y)
 const dy=y-lipLine(X),mouth=bell(X/37)
 const bridge=ridge[1]*bell(X/ridge[2])
 const detail=bridge+ala*8.5-G(21,5,-17,6)*1.6-2*G(8,6,-19,3.6)
  +brow*4.8-hollow*8.55+cheek*6.4-2.4*G(68,16,-34,20)
  +mouth*(4.7*bell(dy/21)+1.9*bell((dy-5)/5)+2.95*bell((dy+5)/6)-1.4*bell(dy/2))
  -G(0,4,-31,8)*1.55+G(6,4,-33,9)*.8-G(35,6,-46,6)*3.5
  +G(0,26,-85,13)*3.85-G(0,19,-68,6)*2.38
 const z=b[3]+forward*(b[2]-b[3]+detail)
 if(!paint)return z
 const shade=C(0xffc19e)
 shade.lerp(C(0xc06455),.57*u**4)
  .lerp(C(0xffdfc2),.37*G(0,40,57,45)+.31*G(6,22,-76,28))
  .lerp(C(0xe64c5d),.38*cheek+.31*G(1,22,-12,10))
  .lerp(C(0xe37c6c),.31*G(26,28,-41,24))
  .lerp(C(0xa64a52),.82*G(40,36,23,15))
  .lerp(C(0xae4e61),.56*G(57,22,22,19))
  .lerp(C(0xfb9c86),.53*G(39,22,0,8))
  .lerp(C(0xa94c48),.4*G(0,24,-21,4)+.29*G(22,5,-17,7))
  .lerp(C(0xffedda),.37*G(0,5,6,22)+.43*G(3,7,-10,3)+.32*G(54,17,-5,6))
  .lerp(C(0xc94859),.7*mouth*bell(dy/8))
  .lerp(C(0x9a4542),.5*G(35,6,-46,3))
  .lerp(C(0xa85956),.44*G(0,20,-66,3))
  .multiplyScalar(1-.19*smooth(y,57,94)-.12*smooth(-y,82,106))
 return [z,shade]
}
function face(o){
 // Front-heavy spacing keeps the profile rounded and resolves the philtrum.
 patch(o,148,110,(u,t)=>{
  const y=112*t+173*t*t-108+62*Math.sin(PI*t)*.54
  const b=sample(skull,y),theta=PI*(2*u-1)
  const angle=theta-.49*Math.sin(theta)
  const x=b[1]*Math.sin(angle)
  if(Math.cos(angle)<0)return [x,y,b[3]+Math.cos(angle)*(b[3]-b[4]),0xd47e68]
  const [z,c]=surface(x,y,b,true)
  return [x,y,z,c]
 },true)
 // Two lip surfaces turn into a curved, recessed mouth seam.
 for(const s of sides)patch(o,60,8,(u,t)=>{
  const x=(u-.5)*72,X=Math.abs(x),a=Math.sin(u*PI)**.79
  const h=s===1?5.1+2.7*bell((X-9)/7):8.3-.8*bell(X/6)
  const y=lipLine(x)+s*a*(.48+h*t)
  const ca=s>0?C(0x9b2448).lerp(C(0xde6572),t*.78):C(0xbb334f).lerp(C(0xff8a8a),Math.sin(PI*t)*.93)
  ca.lerp(C(0xffcca8),t**5*.58).lerp(C(0xffd7c5),s<0?.61*bell((x+4)/8)*bell((t-.45)/.12):0)
  return [x,y,surface(x,y)+a*(.29+1.7*Math.sin(PI*t))+.46,ca]
 },false,s<0)
 const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
 sweep(o,0x702032,path(42,u=>{
  const x=(u-.5)*74,y=lipLine(x)+.4*x/37,r=.16+Math.sin(PI*u)**.47
  return [x,y,surface(x,y)+.92,r*.97,r*.81]
 }),7)
 const random=rng(1442)
 for(const s of sides){
  const a=mirror(o,s)
  sweep(a,0x9e443b,path(13,u=>{
   const x=6+10*u,y=-18.2+1.64*Math.sin(u*PI)+.57*u
   return [x,y,surface(x,y)+.65,.1+Math.sin(PI*u)**.8*1.28,.78]
  }),7)
  for(let i=0;i<14;i++){
   const x=20+random()*48,y=-4-random()*11+(x-20)*.085
   ball(a,i%3?0xd7866b:0xc27865,x,y,surface(x,y)+.23,.46+random()*.66,.45+random()*.48,.42,7)
  }
  eye(a,s)
 }
}
const eyeX=u=>16.2+54.8*u
const arch=u=>Math.sin(PI*clamp(u,0,1))**.88
function edge(u,top){
 const a=arch(u)
 return 14.9+4.65*u+a*(top?10.62+1.45*Math.cos(PI*u):-9.65-1.54*u)
}
function lens(x,y){
 const p=(x-43)/29
 return 111.95-.366*(x-43)-8.7*p*p-.017*(y-18)**2
}
function eye(parent,side){
 const center=42,irisY=18.67
 const soft=(x,y)=>surface(x,y)+.45
 // Iris colour follows the radial fibres. Two catchlights share the key direction.
 patch(parent,76,36,(u,t)=>{
  const x=eyeX(u),y=mix(edge(u,false),edge(u,true),t),dx=x-center,dy=y-irisY
  const r=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)
  const white=C(0xfff8f3).lerp(C(0xd48587),.9*(1-arch(u))**2)
  const iris=C(0x104860).lerp(C(0x65e8d6),.93*smooth(-dy,-1,11))
  iris.multiplyScalar(1+.16*Math.sin(angle*33+r*.7)+.12*Math.sin(angle*52-r*.3))
  iris.lerp(C(0x122143),smooth(r,10,12.7)).lerp(C(0x090d23),1-smooth(r,6.05,6.94))
  iris.lerp(C(0x708fde),.35*bell((dy-4.2)/3)*bell(dx/8))
  const c=iris.lerp(white,smooth(r,12.5,13.4))
  c.multiplyScalar((.98-.48*t**4)*(1-.22*bell((x-19)/7)))
  return [x,y,lens(x,y),c]
 })
 for(const [dx,dy,r] of [[-4.2,5.3,2.85],[4.25,-5,.96],[-7.7,1.8,.88]]){
  const x=center+dx*side,y=irisY+dy
  ball(parent,0xfffcf3,x,y,lens(x,y)+.5,r,r,.58*r,14)
 }
 for(const top of [false,true]){
  // Raised lid margins continue onto the cheeks so there is no exposed disc
  // at a grazing viewing angle.
  patch(parent,44,11,(u,t)=>{
   const x=eyeX(u),a=arch(u),y0=edge(u,top),h=top?12.8:14.9
   const y=y0+(top?1:-1)*t*h*(a*.67+.56)
   const z=mix(lens(x,y0)+.21,soft(x,y),smooth(t,0,1))+a*Math.sin(PI*t)*(top?1.8:.31)
   const c=top?C(0x994058).lerp(C(0xffaf8c),Math.sin(PI*t)*.76):C(0xfb9779).lerp(C(0xffd7b0),Math.sin(PI*t)*.43)
   c.lerp(surface(x,y,undefined,true)[1],smooth(t,.53,1))
   return [x,y,Math.max(z,soft(x,y)-.56),c]
  },false,!top)
 }
 // Tapered upper eyeliner, wing and lashes. Soft lower margin follows only
 // the outer portion of the eye.
 const stripe=(c,f,n=38)=>sweep(parent,c,Array.from({length:n+1},(_,j)=>f(j/n)),8)
 stripe(coal,u=>{
  const t=Math.min(1,u*1.17),extra=Math.max(0,u*1.17-1),x=eyeX(t)+extra*56,y=edge(t,true)+.98+extra*35
  const z=t<1?Math.max(lens(x,y-1),soft(x,y)):mix(lens(eyeX(1),edge(1,true)),soft(x,y),extra/.17)
  return [x,y,z+1.17,.075+2.0*Math.sin(u**1.42*PI)**.75,1.22]
 })
 stripe(0x743b47,u=>{
  const t=.35+.65*u,x=eyeX(t),y=edge(t,false)
  return [x,y,Math.max(lens(x,y),soft(x,y))+1,.16+.86*Math.sin(u*2.2),.63]
 })
 stripe(0xa95753,u=>{
  const t=.09+.84*u,x=eyeX(t),y=edge(t,true)+7.6
  return [x,y,Math.max(soft(x,y),mix(lens(x,y-7.6),soft(x,y),.57)+2.2)+.38,.11+.55*Math.sin(u*PI)]
 })
 for(let j=0;j<3;j++){
  const t=.74+.072*j,x=eyeX(t),y=edge(t,true)
  sweep(parent,coal,[[x,y,lens(x,y)+1,1.36],[x+4,y+2,lens(x,y)+3,1.13],[x+9,y+6-j*.7,lens(x,y)+3,.04]],6,3)
 }
 // Brows have a broad soft root and a single tapered outer tail.
 patch(parent,38,6,(u,t)=>{
  const x=15+64*u,y=40+6.7*Math.sin(PI*u*.86)-6*u**6+2.5*u+side*1.24
  const h=(1-smooth(u,.55,1))*(3.46+.49*Math.sin(PI*u))*(.43+.57*smooth(u,0,.18))
  const v=y+h*(2*t-1)
  const dye=C(0x423048).lerp(C(0x86565d),.5*(1-u)**6+.25*t**3)
  return [x,v,surface(x,v)+1+1.5*Math.sin(PI*t),dye]
 })
}
// Each lock is an elliptical ribbon. Author the width, taper and out-of-plane
// sweep independently so the edges catch light as the head turns.
const pearl=0xe8e4df,frost=0xd5d1de,grey=0xa7a7be,slate=0x7b7e9e,dusk=0x585573
function lock(o,color,path,guide=[0,0,1],detail=0){
 const hair=sweep(o,color,path.map(([x,y,z,w,h=w])=>[x,y,z,w,h]),detail>0?12:8,detail>0?5:3,guide)
 const {geometry:g}=hair,n=detail>0?12:8,rows=g.attributes.position.count/n
 const dye=[]
 const traces=detail===2?[.21,.38,.65,.84]:detail===1?[.33,.71]:[]
 for(let i=0;i<rows;i++){
  const u=i/(rows-1)
  for(let j=0;j<n;j++){
   const v=tau*j/n
   const shade=.52+.36*Math.sin(PI*u)**.38+.11*Math.sin(PI*1.61*u)+.09*Math.cos(v*3)+.26*bell((u-.47-.08*Math.cos(v))/.09)
   const c=C(color).multiplyScalar(shade).lerp(C(0x7987ba),.18*u*u)
   dye.push(c.r,c.g,c.b)
  }
 }
 g.setAttribute('dye',new T.Float32BufferAttribute(dye,3))
 const p=new T.Vector3(...guide).normalize()
 for(const [k,f] of traces.entries()){
  const filaments=[]
  for(let i=1;i<rows-1;i++){
   const t=i/(rows-1),u=Math.min(1,f+.062*Math.sin(4.1*t)*Math.cos(k))
   const j=(n*(.5+u*.5))%n
   const point=new T.Vector3().fromBufferAttribute(g.attributes.position,i*n+Math.floor(j))
   const b=new T.Vector3().fromBufferAttribute(g.attributes.position,i*n+((Math.floor(j)+1)%n))
   point.lerp(b,j%1).addScaledVector(p,.84)
   const w=(k%2?.59:.94)*Math.sin(PI*t)**.81
   filaments.push([...point,w])
  }
  sweep(o,k%2===1?0x979ab7:0xf9f7f0,filaments,5)
 }
}
function hairdo(o,p){
 // Underlayer and locks converging from the crown towards the low braid.
 loft(o,slate,[[-50,69,37,-87],[-27,95,72,-74],[26,108,106,-47],[75,111,122,-26],[124,104,124,-14],[154,65,60,-26]],34)
 for(let j=-5;j<=5;j++){
  const x=j*19,m=Math.abs(j)
  lock(o,[slate,grey,frost][(j+6)%3],[[x*.9,105,-125+m*10,8,10],[x,61,-144+m*m*2.44,19,17],[x-3,4,-138+m*m*2.64,16,15],[x*.64-19,-32,-125+m*8,14,14],[-39+x*.27,-61,-122+m*5,3,6]],[0,0,-1])
 }
 for(const s of sides){
  const a=mirror(o,s)
  for(let i=0;i<5;i++){
   const off=i*23
   lock(a,i%2?grey:frost,[[98,102,50-off,7,7],[106,60,30-off,21,15],[101-i*4,8,15-off*1.11,19,13],[91-i*8,-23,5-off,16,13],[63-i*3,-59,-59-off*.63,2,7]],[1,0,0],i===2?1:0)
  }
  // Face-framing wisps terminate at different heights on the two sides.
  const low=s===1?-65:-32
  lock(a,grey,[[77,97,87,11,10],[89,63,79,19,11],[95,24,61,17,12],[98,-25,48,15,8],[79,low-18,40,1,1]],[.8,0,.5],1)
  lock(a,pearl,[[79,96,91,7,9],[88,53,89,15,12],[86,27,74,11,13],[89,-16,78,10,8],[79,low,84,.5,.5]],[.3,0,1],2)
  lock(a,frost,[[90,70,78,7,6],[88,25,86,6,7],[97,-2,84,4.4,4.4],[93,low+7,89,.3,.3]],[0,0,1],1)
  lock(a,pearl,[[86,61,85,4],[80,34,86,2],[81,8,81,.6],[79,0,80,.1]])
 }
 // A single off-centre part and an overlapping bank of swept fringe.
 lock(o,grey,[[-66,81,83,15],[-52,81,109,18],[-6,80,114,16],[43,78,110,15],[85,51,82,9],[97,26,55,1]],[0,.2,1],1)
 lock(o,pearl,[[-52,81,110,13,9],[-31,68,123,14,13],[11,63,128,10,10],[47,69,121,12,12],[76,52,94,10,9],[86,23,78,.25,.25]],[0,0,1],2)
 lock(o,frost,[[-29,82,115,7],[19,73,123,9],[61,73,113,10],[82,63,96,8],[96,42,72,1]],[0,0,1],1)
 lock(o,pearl,[[-38,88,112,14],[-56,66,111,15],[-74,54,94,13],[-84,20,77,6],[-85,-8,80,.34]],[0,0,1],2)
 lock(o,frost,[[-53,74,115,6],[-67,62,113,6],[-75,46,99,5],[-70,22,91,.35]],[0,0,1],1)
 lock(o,pearl,[[-47,82,118,4],[-38,61,121,4.7],[-21,51,121,2],[2,45,121,.08]],[0,0,1],1)
 // The braid follows the outside of the pack and the stock.
 const tie=group(o,-42,-54,-129)
 ball(tie,slate,0,0,0,34,37,34,18)
 for(const j of [0,1,2])ring(tie,j===1?gilt:navy,-2,-4-j*6,-6,33,4.5,1,1,22).rotation.x=1.11
 for(let i=0;i<7;i++){
  const s=i%2?1:-1,y=-11-29*i,dx=-9-26*Math.sin(.42*i),z=-7-15.9*i,w=25-i*1.46
  lock(tie,i%2?frost:grey,[[dx-s*w*.4,y+7,z,w*.52],[dx+s*w*.62,y-8,z-10,w,w*.96],[dx+s*w*.35,y-25,z-16,w*.93],[dx-s*w*.65,y-48,z-14,w*.51]],[0,0,-1],1)
  lock(tie,pearl,[[dx+s*w*.4,y,z+10,w*.56],[dx-s*w*.6,y-12,z+4,w*.93],[dx-s*w*.35,y-29,z-4,w*.74],[dx+s*w*.5,y-44,z-14,w*.15]])
 }
 for(let i=0;i<3;i++)ring(tie,i===1?bronze:gilt,-17,-217-5*i,-119,18,3.2).rotation.x=1.17
 lock(tie,pearl,[[-18,-221,-121,14],[-18,-246,-130,20],[-31,-266,-126,14],[-45,-288,-125,.5]],[0,0,-1],1)
}
function headset(o,p){
 for(const s of sides){
  const a=mirror(o,s),ear=group(a,109,9,-6)
  ear.rotation.y=PI*.5
  disc(ear,coal,0,0,0,39,15,28)
  disc(ear,navy,0,0,11,34,11,24)
  ring(ear,bronze,0,0,17,30,2.6,1,1,26)
  disc(ear,p.coat,0,0,16,27,6,24)
  disc(ear,petrol,0,0,21,15,5,8)
  disc(ear,ice,0,0,24,9,2,8)
  for(let i=0;i<4;i++)disc(ear,satin,22*Math.sin(i*PI/2),22*Math.cos(i*PI/2),20,2.2,2,7)
  line(ear,coal,[[-15,65,1],[-18,47,18],[-19,29,18],[-30,19,16]],5,7,4)
  ring(ear,gilt,-14,-39,-1,7,2.1)
  ball(ear,cream,-14,-51,-1,5)
 }
}
function hat(o,p){
 const cap=group(o,0,95,-4)
 cap.rotation.z=.137
 loft(cap,navy,[[-27,111,134,3],[-24,114,145,4],[-18,115,145,5],[-6,118,143,4],[6,121,138,-1],[15,117,137,-3]],48)
 loft(cap,bronze,[[-22,115,146,5],[-19,116,146,5]],48)
 const rows=[[-10,118,142,-1,2],[0,132,148,-1,7],[15,147,154,-2,14],[34,152,153,-6,23],[55,143,141,-8,31],[72,118,124,-11,34],[85,86,94,-10,37],[92,48,58,-10,37],[95,0,0,-14,32]]
 function cloth(theta,y){
  const [,rx,rz,cz,cx]=sample(rows,y),d=Math.cos(theta)
  const crease=bell((y-10)/23)*(.025*Math.sin(6*theta)+.015*Math.cos(13*theta))
  const ridge=1+crease+.035*bell((y-24)/18)
  return [cx+rx*ridge*Math.sin(theta),y-9*bell((theta-.7)/.48)*bell((y-45)/22),cz+rz*ridge*d]
 }
 patch(cap,84,29,(u,t)=>{
  const theta=(u-.5)*tau,y=t*105-10,pos=cloth(theta,y)
  const v=.68+.32*smooth(t,0,.35)+.03*Math.sin(12*theta)-.15*bell((theta-.76)/.19)*bell((t-.44)/.32)
  return [...pos,C(p.coat).multiplyScalar(v)]
 },true)
 for(const t of [-2.27,-1.18,.92,2.51]){
  const path=Array.from({length:26},(_,i)=>cloth(t+.17*(i/25)**2,-5+99*i/25))
  line(cap,p.dark,path,1.25,6)
  for(let k=0;k<23;k+=2){
   const [a,b]=path.slice(k,k+2)
   const offset=pt=>[pt[0]+Math.sin(t)*1.6-2.2*Math.cos(t),pt[1]+.66,pt[2]+Math.cos(t)*1.6+2.2*Math.sin(t)]
   line(cap,p.lit,[offset(a),offset(b)],.72,4)
  }
 }
 // Enamel badge and feathered metal chevrons.
 const pin=group(cap,-30,28,150)
 pin.rotation.z=-.31;pin.rotation.y=-.215
 disc(pin,navy,0,0,1,20,5,7)
 ring(pin,bronze,0,0,4,18.3,2.3,1,1,24)
 for(const s of sides){
  const a=mirror(pin,s)
  for(let i=0;i<3;i++){
   const w=[40,33,26][i],y=7-i*9
   sweep(a,bronze,[[6,y-6,7,6],[18,y-1,7,5],[w-1,y+9-i*3,5,.35]],7,3)
   sweep(a,satin,[[6,y-4,10,3],[18,y+1,10,3.4],[w,y+10-i*3,7,.2]],6,3)
  }
 }
 disc(pin,gilt,0,-1,10,13,5,6)
 disc(pin,navy,0,-1,14,10,3,6)
 disc(pin,ice,0,-1,16,6,2,6)
 for(const t of [.77,.97]){
  const [x,y,z]=cloth(t,29)
  const a=group(cap,x,y,z)
  a.rotation.y=t
  disc(a,bronze,0,0,0,5,4,10);disc(a,coal,0,0,2.4,3,1,10)
 }
}
export function falconHead(o,p){
 const skin=group(o)
 face(skin);hairdo(o,p);headset(o,p);hat(o,p)
 return skin
}
export function falconEye(u,t,s){
 const x=eyeX(u),y=mix(edge(u,false),edge(u,true),t)
 return [s*x,y,lens(x,y)]
}
