// Local millimetres, +Y up, +Z forwards. All painted details live in the
// vertex colours of the same indexed meshes used in the game and in glTF.
import {T,PI,tau,loft,group,mirror,disc,sides,sweep,line,box,ball,ring} from './sculpt.js'
import {clamp,mix,put} from '../mesh.js'
const rust=0x713328,hair=0x562525,chestnut=0x93412a,umber=0x391d22,
 skin=0xe58d60,apricot=0xf0a579,blush=0xdf6343,crease=0x713537,
 iron=0x1c2b3b,steel=0x4a5d6c,brass=0xb56c30,alloy=0xe4e9fa,
 yellow=0xf7a91f,honey=0xffc246,light=0xffe795
const bell=x=>Math.exp(-x*x),smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const pigments=new Map()
function paint(c){
 if(!pigments.has(c))pigments.set(c,new T.Color(c))
 return pigments.get(c)
}
const pigment=c=>paint(c).clone()
function surface(o,c,n,m,at,wrap=false){
 const pos=[],dye=[],idx=[],count=wrap?n:n+1
 for(let j=0;j<=m;j++)for(let i=0;i<count;i++){
  const [x,y,z,col]=at(i/n,j/m)
  pos.push(x,y,z);dye.push(col.r,col.g,col.b)
  if(j&&(wrap||i<n)){
   const a=j*count+i,b=j*count+(i+1)%count
   idx.push(a-count,b-count,a,a,b-count,b)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('dye',new T.Float32BufferAttribute(dye,3))
 g.setIndex(idx);g.computeVertexNormals()
 return put(o,g,c,0,0,0)
}
// Monotonic section heights, half widths and front/rear skull depths.
const skull=[
 [-122,.3,80,79],[-119,28,116,53],[-112,44,131,26],[-100,63,137,-9],
 [-86,82,135,-41],[-69,92,131,-72],[-47,98,130,-91],[-20,104,129,-105],
 [1,111,129,-116],[23,110,127,-122],[44,110,129,-125],[67,111,125,-124],
 [95,105,111,-118],[126,94,91,-99],[156,67,67,-73],[173,27,27,-38],[178,.5,-4,-5]
]
function section(y){
 let i=1
 while(i<skull.length-1&&y>skull[i][0])i++
 const a=skull[i-1],b=skull[i],p=skull[Math.max(i-2,0)],q=skull[Math.min(skull.length-1,i+1)]
 const h=b[0]-a[0],u=clamp((y-a[0])/h,0,1),v=1-u
 const f=k=>mix(a[k],b[k],u*u*(1+2*v))+h*u*v*(v*(b[k]-p[k])/(b[0]-p[0])-u*(q[k]-a[k])/(q[0]-a[0]))
 return [f(1),f(2),f(3)]
}
export const grin=x=>-49+(.0037*x+.089)*x+.57*bell(x/8)
const beardEdge=x=>-60+.0056*x*x+16*bell((x-51)/18)-4*bell((x-26)/17)
function relief(x,y,base=section(y),color=false){
 const [w,front,back]=base,X=Math.abs(x),r=Math.min(1,X/w),shape=(1-r**2.43)**.55
 const orbit=bell((X-46)/34)*bell((y-15)/18)
 const ridge=bell((y-36-.21*(X-38))/15)*bell((X-44)/46)
 const bone=bell((X-67)/31)*bell((y+6-.27*(X-53))/19)
 const hollow=bell((X-74)/27)*bell((y+43)/24)
 const bridge=bell(x/(11+6*bell((y+7)/22)))*bell((y-12)/35)
 const tip=bell(x/17.7)*bell((y+11)/12),wing=bell((X-19)/9)*bell((y+13.7)/8.4)
 const nostril=bell((X-14)/6)*bell((y+18.3-.24*(X-14))/3.1)
 const bulb=bell(x/6.8)*bell((y+19)/6)
 const fold=bell((X-30+.65*(y+21))/4.3)*bell((y+31)/18)
 const offset=y-grin(x),lip=bell((X/34)**2),flesh=bell(x/47)*bell((y+46)/24)
 const philtrum=(bell((X-6)/3.6)-bell(x/4))*bell((y+31)/11)
 const lower=bell((offset+6.8)/5)*lip,upper=bell((offset-4.2-.9*bell((X-7)/4))/4)*lip
 const chin=bell(x/38)*bell((y+90)/18)
 const beard=smooth(beardEdge(X)-y,-4,16)*smooth(X,13,36)+smooth(-y,60,71)*(1-smooth(X,13,36))
 let z=mix((back+front)*.5,front,shape)+shape*(
  11*ridge-9*orbit+9*bone-7*hollow+29*bridge+24*tip+16*wing+8*bulb-4*nostril-1.55*fold+
  14*flesh+1.43*philtrum+5*upper+6*lower-3.7*bell((offset+16)/6)*lip+
  9*chin-2*bell(x/6)*bell((y+94)/8)+4*beard)
 if(!color)return z
 const m=pigment(skin).lerp(paint(apricot),.38*shape)
 m.lerp(paint(blush),.28*bone+.31*tip+.25*wing)
  .lerp(paint(crease),Math.min(.96,.65*orbit+.12*fold+.85*nostril))
  .lerp(paint(0xffc696),shape*(.21*bell(x/6)*bridge+.12*tip+.08*chin))
  .lerp(paint(0xad4e3f),.86*upper).lerp(paint(0xd96e54),.76*lower)
 const beardTone=pigment(umber).lerp(paint(rust),.6+.06*Math.cos(.92*x+.12*y)+.13*Math.cos(.16*x-.076*y))
 const moustache=smooth(-y,21,31)*smooth(offset,4,9)*(1-smooth(X,35,49))
 const tuft=bell((x/17)**2)*smooth(-y,57,66)
 const corner=smooth(X,36,47)*(1-smooth(X,49,67))*smooth(-y,23,40)
 m.lerp(beardTone,Math.max(beard*.998,corner,tuft*.97,moustache*(.93-.11*bell(x/6))))
 m.multiplyScalar((.8+.2*shape)*(1-.31*smooth(y,46,79))*(.69+.31*smooth(y,-119,-86)))
 return [x,y,z,m]
}
function skullMesh(o){
 // Allocate most of the tessellation to the face between chin and visor.
 surface(o,skin,150,104,(u,t)=>{
  const y=t<.86?mix(-122,74,t/.86):mix(74,178,(t-.86)/.14)
  const base=section(y),[w,front,back]=base
  if(u<=.84){
   const a=2*u/.84-1,x=w*(.66*a+.34*Math.sin(PI*a*.5))
   return relief(x,y,base,true)
  }
  const angle=(u-.84)/.16*PI
  return [w*Math.cos(angle),y,(back+front)*.5-(front-back)*.5*Math.sin(angle),pigment(0xab5941)]
 },true)
}
const Z=(x,y)=>relief(x,y)
function trace(o,c,n,at,segments=6){
 const path=Array.from({length:n+1},(_,i)=>{
  const [x,y,width,dz=.45,depth=width]=at(i/n)
  return [x,y,Z(x,y)+dz,width,depth]
 })
 sweep(o,c,path,segments)
}
// The lid wraps the globe, with a swept canthus and an asymmetrical brow.
// The iris rings are clipped by the exact same upper and lower lid shapes.
function socket(s){
 const raised=s<0,eyeY=raised?15.2:15,inner=19,len=52
 const xAt=t=>inner+t*len,arch=t=>Math.max(.001,Math.sin(PI*t))**.72
 const yAt=(t,q)=>eyeY+4.4*(t-.5)+arch(t)*mix(-8,raised?10:8.41,q)
 const depth=(x,y)=>Math.max(Z(x,y)+.45,123.5-.41*(x-43)-.016*(x-44)**2-.019*(y-16)**2)
 return {raised,inner,len,xAt,arch,yAt,depth}
}
const eyes=[socket(-1),socket(1)]
export function wrenchEye(u,t,s){
 const {xAt,yAt,depth}=eyes[s<0?0:1]
 const x=xAt(u),y=yAt(u,t)
 return [s*x,y,depth(x,y)]
}
function eye(o,s){
 const {raised,inner,len,xAt,arch,yAt,depth}=eyes[s<0?0:1]
 surface(o,skin,30,10,(t,q)=>{
  const x=xAt(t),y=yAt(t,q),tone=pigment(0xfff3dc)
  tone.lerp(paint(0xb78372),.69*(1-arch(t))).multiplyScalar(1-.39*q**4-.12*(1-q)**4)
  return [x,y,depth(x,y),tone]
 })
 const cx=44.25,cy=16.45
 const table=[[.01,0x201323],[5.4,0x1c1322],[6.15,0x231624],[6.4,0x986530],[7.4,0x8b7e40],
  [9.6,0x49715a],[10.2,0x2d5a45],[10.9,0x193131],[11.9,0x211922]]
 surface(o,skin,32,table.length-1,(u,v)=>{
  const [r,c]=table[Math.round(v*(table.length-1))],a=tau*u
  const x=cx+r*Math.sin(a)*.95,t=(x-inner)/len,y=clamp(cy+r*Math.cos(a),yAt(t,0),yAt(t,1))
  const tone=pigment(c).multiplyScalar(1.09-.43*Math.cos(a)+.11*Math.sin(19*a))
  return [x,y,depth(x,y)+.42+.41*(1-r/12),tone]
 },true)
 for(const [x,y,r] of [[cx-3.7*s,cy+3.8,2.33],[cx+4*s,cy-3,1.08]]){
  ball(o,0xd5faff,x,y,depth(x,y)+1.17,r,r,1.07,9)
 }
 for(const q of [0,1]){
  surface(o,skin,30,6,(t,u)=>{
   const k=arch(t),x=xAt(t),edge=yAt(t,q),y=edge+u*(q?1:-1)*(1+k*(q?10:6.4))
   const z=mix(depth(x,edge),Z(x,y)-.27,smooth(u,0,1))+1.17*k*Math.sin(PI*u)
   const col=pigment(q?0x9b513f:0xd88962).lerp(paint(0xe39769),.83*Math.sin(PI*u))
   col.lerp(paint(0x6e3932),(q?.42:.1)*bell((u-.76)/.16)*k)
   return [x,y,z,col]
  })
  const path=Array.from({length:23},(_,i)=>{
   const t=i/22,x=xAt(t),y=yAt(t,q)
   return [x,y,depth(x,y)+.76,.36+arch(t)*(q?1.72:.61)]
  })
  sweep(o,q?0x351d21:0x934939,path,6)
 }
 const brow=t=>{
  const x=12+t*69,y=29.4+(raised?4.3:1.1)+18*t+(raised?6:3)*arch(t)-12*t**5
  return [x,y,arch(t)**.47*(8.4-4*t)+.83]
 }
 trace(o,umber,22,t=>{
  const [x,y,b]=brow(t);return [x,y,b,1.7,b*.54]
 },9)
 for(let i=0;i<3;i++)trace(o,i?hair:rust,14,t=>{
  const [x,y,b]=brow(.02+t*(.62+.137*i))
  return [x,y+b*(.3-i*.38),.12+.87*arch(t),1.57+b*.54,.56]
 },5)
 for(let i=0;i<2;i++)trace(o,0xbf755a,7,t=>[71+8*t,15+i*3+(i?4:-4)*t,.33*arch(t),.1])
 trace(o,0xd7845d,15,t=>[28+33*t,3-4*arch(t)+t,.28*arch(t),.13])
}
function smile(o){
 for(const s of sides){
  const h=mirror(o,s)
  trace(h,0x672b26,12,t=>[9+12*t,-20+3.7*t+1.4*Math.sin(PI*t),.12+1.86*Math.sin(PI*t),.56,1.22])
  trace(h,0xc1684a,10,t=>[24+3.4*Math.sin(PI*t),-17+10*t,.49*Math.sin(PI*t),.45])
  trace(h,0xbe6750,10,t=>[30+13*t,-25-t*12,.41*Math.sin(PI*t),.15])
 }
 const center=t=>-40+83*t
 surface(o,skin,43,6,(t,v)=>{
  const x=center(t),y=grin(x)+(v-.51)*(.1+(2.5+6.4*t*t)*Math.sin(PI*t)**.74)
  const tone=pigment(0x602126).lerp(paint(0x35141d),.7*Math.sin(v*PI))
  if(t>.423&&t<.925&&v>.34&&v<.92)tone.setHex(0xffdfb8)
  return [x,y,Z(x,y)+.78,tone]
 })
 trace(o,0x703128,34,t=>{
  const x=center(t)
  return [x,grin(x)+(.54+4.09*t*t)*Math.sin(PI*t),.29+.75*Math.sin(PI*t),.92]
 })
 trace(o,0xe6896b,20,t=>{
  const x=-18+t*37
  return [x,grin(x)-6.6,.84*Math.sin(PI*t),.44]
 })
 trace(o,0x9c4837,12,t=>[41+4*Math.sin(PI*t),-43+9*t,.93*Math.sin(PI*t),.52])
}
// Auburn beard follows the smiling upper lip, with individual short locks
// around the chin and temples instead of a separate prop on the mouth.
function beard(o,s){
 const strand=(n,cb,c)=>trace(o,c,n,t=>{
  const [x,y,w,d]=cb(t)
  return [x,y,.07+w*Math.max(.01,Math.sin(PI*t))**.56,.33,d]
 },6)
 for(let i=0;i<5;i++){
  strand(14,t=>{
   const x=1+39*t+i*.85,y=grin(x*s)+6+(10-1.86*i)*(1-.32*t)-8*t**3.8
   return [x,y,2.25-.26*i,.91]
  },[hair,0x743325,rust,0x623024,0x612a20][i])
 }
 for(let i=0;i<9;i++){
  const x0=i*3.3+2.7
  strand(4,t=>{
   const x=x0+11*t,y=grin(x*s)+14+1.6*Math.sin(x0*.31)-t*(5+.13*x0)
   return [x,y,.47,.77]
  },i%2?0x91412b:0x532025)
 }
 for(let i=0;i<12;i++){
  const x0=5+i*6.6,y0=beardEdge(x0)-19-4*Math.sin(i*7.5)
  strand(5,t=>{
   const x=x0+t*(6-.17*x0),y=y0-t*(9+(i%3)*2)
   return [x,y,.5+.22*Math.cos(i*1.9),.4]
  },[0x632823,0x7f3e2b,0x733424][i%3])
 }
 for(let i=0;i<9;i++){
  const x0=2+i*6.7,y0=-81+5*Math.sin(i*.83)+.05*x0
  strand(6,t=>{
   const x=x0-.13*x0*t,y=y0-(9+12*Math.cos(i)**2)*t
   return [x,y,.68,.49]
  },i%2?0x6a3025:0x502423)
 }
}
function complexion(o,s){
 // Several tapered clusters break the straight line between cheek and beard.
 for(let i=0;i<23;i++){
  const x0=14+i*3.18,y0=beardEdge(x0)-6+4*Math.sin(i*11)
  trace(o,[0x773827,0x6f3123,0x8d452e][i%3],3,t=>{
   const x=x0+(3-.086*x0)*t,y=y0-(4+i%6)*t
   return [x,y,.12+.5*Math.sin(PI*t),.21,.32]
  },4)
 }
 for(let i=0;i<12;i++){
  const x=41+15*Math.cos(i*5.1)+19*Math.sin(i*2.1),y=-6+4*Math.sin(i*2.6+s*3)-6*Math.cos(i)
  const r=.45+Math.abs(Math.sin(i*1.3))*.65
  ball(o,i%3?0xbb694b:0xc87152,x,y,Z(x,y)+.26,r,r,.49,6)
 }
}
function ear(o,s,p){
 const pad=group(o,109,-1,3);pad.rotation.y=.96
 ball(pad,0xc96945,3,1,-2,22,37,13,16)
 ball(pad,0xab4d39,4,4,6,16,26,6)
 ball(pad,0x863732,-1,1,10,9,14,4)
 ball(pad,skin,2,-23,2,14,16,12)
 sweep(pad,skin,[[-12,3,4,2],[-16,21,4,5],[-8,34,3,5],[6,39,1,6],
  [18,31,2,5.4],[20,16,5,4.8],[16,1,7,5.2],[12,-13,8,4.4],[7,-22,8,2]],8,3)
 sweep(pad,0xe5895b,[[-4,-12,12,3],[8,-4,11,3.4],[10,10,11,4],[4,19,11,3],[-6,22,10,1]],8,3)
 line(pad,0xd26b47,[[8,10,10],[11,16,9],[10,22,8]],2.3,6,2)
 ball(pad,skin,-10,-3,13,6,8,5)
 const stud=group(pad,2,-23,14)
 disc(stud,umber,0,0,-1,6.5,4,10)
 disc(stud,brass,0,0,2,5.8,4,6)
 disc(stud,light,0,0,4.5,4.3,2,6)
 disc(stud,p.coat,0,0,6,2.4,1.6,6)
 if(s<0){
  const hoop=group(pad,15,-6,11)
  hoop.rotation.z=1.24
  ring(hoop,0xeaa338,0,0,0,6,2,1.3,1,13).rotation.y=.44
 }
}
function cut(o){
 // A cropped undercut at the nape, rising over the ears to meet the brim.
 surface(o,hair,48,11,(u,t)=>{
  const a=1.005+(tau-2.01)*u,k=Math.cos(a)
  const y=mix(-67+62*smooth(k,-.88,.34)+27*smooth(k,.34,.51),99,t)
  const [w,f,b]=section(y),r=6+5*t+3*Math.cos(18*a+4*t)
  const col=pigment(hair).lerp(paint(chestnut),.22+.19*Math.sin(15*a+5*t))
  return [(w+r)*Math.sin(a),y,(b+f)/2+(r+(f-b)/2)*k,col]
 })
 for(const s of sides){
  const a=mirror(o,s)
  sweep(a,hair,[[106,65,32,27,15],[103,44,56,23,14],[101,19,63,14,11],[103,-5,55,8,7],[98,-26,48,3,2]],9,3,[1,0,0])
  for(let i=0;i<4;i++){
   const z=84-13*i
   const path=[[87+4*i,88,z,16,12],[96+4*i,55,z-3,14,12],[102+i*4,32+3*i,z-11,10,9],[105+i*4,15+4*i,z-26,5,6],[103+i*4,-10+9*i,z-35,1,1]]
   sweep(a,[rust,hair,chestnut,hair][i],path,8,2,[1,0,0])
   sweep(a,0xbe6037,path.slice(1,4).map(([x,y,z,w,h])=>[x+h,y,z,1.25,.61]),5,2,[1,0,0])
  }
  for(let i=0;i<3;i++)sweep(a,i%2?rust:chestnut,[
   [84,81-6*i,82-9*i,18,15],[107,64-6*i,48-9*i,19,15],[115,56-5*i,11-9*i,15,11],
   [122,52-6*i,-26-9*i,10,7],[126,59-7*i,-45-9*i,1,1]],8,2,[1,0,0])
 }
 // Interlaced locks descend diagonally behind the ears. Stagger their
 // tips to keep a compact silhouette without a hard horizontal cut.
 for(let i=0;i<16;i++){
  const a=-1.38+i*.184,si=Math.sin(a),co=Math.cos(a)
  const end=-47-10*co+7*Math.sin(i*5.1)
  const arc=(offset,y,w,d,r=1)=>{
   const angle=a+offset
   return [r*112*Math.sin(angle),y,-r*130*Math.cos(angle),w,d]
  }
  const f=.09*Math.sin(3*i)
  const path=[arc(.049,69,13,11,.96),arc(.084+f,35,17,13),
   arc(-.021+f,3,17,11),arc(-.146+f,-26,15,8,.97),arc(-.141+f,end+6,12,7,.91),arc(-.104+f,end,3,3,.84)]
  sweep(o,[hair,0x693024,rust,0x632624][i%4],path,8,2,[si,0,-co])
  sweep(o,i%3?rust:chestnut,path.slice(1).map(([x,y,z,w,d],j)=>[x+si*d,y,z-co*d,j===4?.2:1.15,.7]),5,2,[si,0,-co])
  if(i%2===0){
   const secondary=[arc(0,61,11,10,.97),arc(.13,42,18,11,1.041),arc(.06,22,18,9,1.05),
    arc(-.08,6,13,8,1.06),arc(-.25,-7,1,1,1.063)]
   sweep(o,i%4?0x713228:0x582520,secondary,8,3,[si,0,-co])
  }
 }
 // A short, asymmetrical lock escapes the left front edge of the hard hat.
 sweep(o,rust,[[-48,91,104,16,9],[-75,79,105,15,9],[-91,56,90,9,7],[-91,37,86,1,1]],8,4)
 sweep(o,chestnut,[[-47,84,112,5],[-66,75,116,4],[-81,63,104,2],[-88,48,96,.6]],6,3)
}
function hardHat(o,p){
 const roof=group(o,0,0,-6)
 loft(roof,yellow,[[67,119,142],[71,128,145],[105,129,143],[131,123,138],[153,113,128],
  [169,98,116],[186,77,94],[196,51,65],[199,30,36],[200,1,1]],38,.94)
 const crown=[[0,123,139,10],[0,147,131,11],[0,187,93,11],[0,201,48,11],[0,203,-9,12],[0,196,-69,11],[0,177,-106,10],[0,135,-137,9],[0,123,-136,9]]
 sweep(roof,0xdd8a1c,crown.map(([x,y,z,w])=>[x,y-1,z,w-1,21]),9,3,[1,0,0])
 sweep(roof,honey,crown.map(([x,y,z,w])=>[x,y+5,z*1.035,w,17]),9,3,[1,0,0])
 for(const s of sides){
  const h=mirror(roof,s)
  sweep(h,0xe99725,[[63,115,122,4],[75,148,97,9],[78,172,53,9],[75,187,-12,10],[74,173,-74,8],[73,148,-110,6],[75,119,-123,3]],8,3,[1,0,0])
  sweep(h,honey,[[64,115,128,2],[75,151,97,6],[78,175,53,6],[75,190,-12,7],[74,176,-74,6],[73,151,-110,4],[75,119,-126,1]],8,3,[1,0,0])
 }
 // The front of the brim projects further than its sides. Rolled upper lip,
 // amber edge paint and a darker underside remain separate bevels.
 const brim=[[58,117,139,17,iron],[59,127,142,24,iron],[66,136,149,43,0x885022],
  [69,141,154,48,0xcd7220],[73,141,157,49,yellow],[76,140,156,48,honey],[78,134,150,42,yellow],[82,128,143,0,yellow]]
 surface(roof,yellow,52,brim.length-1,(u,v)=>{
  const a=tau*u,[y,r,d,w,c]=brim[Math.round(v*(brim.length-1))],front=Math.max(0,Math.cos(a))
  return [r*Math.sin(a),y+6*front-3*Math.sin(a)**2,d*Math.cos(a)+front**3*w,pigment(c)]
 },true)
 loft(roof,iron,[[84,130,145],[87,133,148],[114,132,147],[117,129,144]],38,.91)
 for(const y of [90,111])loft(roof,steel,[[y,133,148],[y+2,133,148]],38,.91)
 for(const s of sides){
  const plate=group(roof,132*s,99,-7);plate.rotation.y=s*PI/2
  box(plate,iron,0,0,0,52,35,11,4)
  box(plate,steel,0,0,6,43,28,5,2)
  box(plate,p.coat,0,0,8,36,22,5,2)
  for(const x of [-7,5])box(plate,light,x,0,12,5,14,3).rotation.z=-.44
 }
}
// Concentric glass rings carry the reflection tint and rolled edge. The
// diffuse sky stripe remains visible in small in-game portraits and glTF.
function lens(o,s){
 const zAt=(x,y)=>32.6-.0058*(x*x+y*y)
 const radius=32
 surface(o,0x213342,40,16,(u,v)=>{
  const r=.02+v*(radius-.02),x=r*Math.sin(tau*u),y=r*Math.cos(tau*u)
  const h=(y-.14*s*x)/radius
  const tone=pigment(0x11223c)
  tone.lerp(paint(0x2f7e9e),smooth(h,-.4,.82))
  tone.lerp(paint(0x71ceca),.82*smooth(h,.16,.72))
  tone.lerp(paint(0x467ba2),.66*bell((h+.32)/.18))
  tone.lerp(paint(0x7af4f3),.62*bell((h+.69)/.16))
  tone.lerp(paint(0x172539),.97*smooth(v,.74,1))
  return [x,y,zAt(x,y),tone]
 },true)
 const reflection=(c,path)=>sweep(o,c,path.map(([x,y,w])=>[s*x,y,zAt(x,y)+.61,w,.49]),5,3)
 reflection(0xbff9f4,[[-24,3,.18],[-21,12,2.2],[-14,19,2.8],[-6,23,1.8],[1,24,.17]])
 reflection(0x78c1ca,[[-20,-14,.21],[-12,-19,.96],[1,-23,.23]])
 ball(o,0xd5faff,s*5,22,30.3,1.7,1.44,.83,8)
}
function goggles(o){
 const bridge=group(o,0,120,151)
 box(bridge,iron,0,0,-3,56,24,21,6)
 box(bridge,brass,0,-1,8,39,14,7,3)
 box(bridge,steel,0,-1,12,29,8,5,2)
 for(const s of sides){
  const a=mirror(o,s),cap=group(a,48,123,144)
  cap.rotation.set(-.232,.247,0,'YXZ')
  const layers=[
   [iron,-9,46,28,24],[0x394655,4,47,11,24],[brass,11,46,7,24],[0xeaa338,15.6,45,3,24],
   [iron,19,41,6,32],[0x304154,22,38,5,32],[0x101c30,25,35,4,40]]
  for(const [c,z,r,d,n] of layers)disc(cap,c,0,0,z,r,d,n)
  ring(cap,0xa66030,0,0,23,37,1.9,1,1,28)
  ring(cap,steel,0,0,27,33,1.5,1,1,36)
  for(let k=0;k<12;k++){
   const tab=group(cap);tab.rotation.z=tau*k/12
   box(tab,steel,0,45,-1,9,6,11)
   if(k%3===1){
    disc(tab,iron,0,42,17.4,3,2,8)
    disc(tab,alloy,0,42,18.7,2,1.5,6)
    box(tab,iron,0,42,19.7,3,.72,.6).rotation.z=.39
   }
  }
  lens(cap,s)
  // Lower hinge strut pivots up from the woven webbing.
  const mount=group(a,101,106,97)
  mount.rotation.y=.78
  box(mount,iron,0,0,0,56,30,16,4)
  box(mount,steel,7,0,9,30,23,8,3)
  for(const x of [1,11])box(mount,brass,x,0,14,4,17,3)
  const boss=group(a,92,118,126);boss.rotation.y=1.05
  disc(boss,iron,0,0,0,15,11,10)
  disc(boss,brass,0,0,5,11,8,10)
  disc(boss,0xffce77,0,0,10,7,4,6)
  box(boss,iron,0,0,12,8,1.7,1).rotation.z=.52
 }
}
export function wrenchHead(o,p){
 const skin=group(o)
 skullMesh(skin)
 for(const s of sides){
  const side=mirror(skin,s)
  eye(side,s);beard(side,s);complexion(side,s)
  ear(mirror(o,s),s,p)
 }
 smile(skin);cut(o);hardHat(o,p);goggles(o)
 return skin
}
