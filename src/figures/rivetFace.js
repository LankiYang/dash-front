// Rivet / head study. Construction units are millimetres, converted once in face().
// Every region uses the same profile field so lips, lashes and brow follow the skull.
import {T,PI,group,box,sweep,line,disc,mirror,ring,loft} from './sculpt.js'
import {put,clamp,mix,rng} from '../mesh.js'
const C=n=>new T.Color(n)
const sq=n=>n*n, bell=t=>Math.exp(-sq(t)), step=(x,l,h)=>T.MathUtils.smoothstep(x,l,h)
const smooth=(a,b,c,d,t)=>b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))
function sample(rows,y){
 let j=1
 while(j<rows.length-1&&rows[j][0]<y)j++
 const a=rows[Math.max(0,j-2)],b=rows[j-1],c=rows[j],d=rows[Math.min(rows.length-1,j+1)]
 const t=clamp((y-b[0])/(c[0]-b[0]),0,1)
 return c.map((n,k)=>smooth(a[k],b[k],n,d[k],t))
}
function patch(o,n,m,fn,seal=false,bottom=false){
 const pos=[],idx=[],rgb=[],w=seal?n:n+1
 for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
  const [x,y,z,c]=fn(i/n,j/m,i,j)
  pos.push(x,y,z);rgb.push(c.r,c.g,c.b)
  if(j&&(seal||i<n)){
   const a=w*j+i,b=w*j+(i+1)%w
   idx.push(a-w,b-w,a,a,b-w,b)
  }
 }
 // Close the small cut rings at the jaw, crown and hair cap.
 if(seal){
  const end=w*m
  for(let i=1;i<w-1;i++){
   if(bottom)idx.push(0,i+1,i)
   idx.push(end,end+i,end+i+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('dye',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx);g.computeVertexNormals()
 g.userData.columns=w
 return put(o,g,0x8c4b3a,0,0,0)
}
// Vertical section: chin, jaw angle, masseter, zygoma, temples, brow and occiput.
// Side and back of the skull recede beneath the cheekbone and behind the jaw.
const planes=[
 [-115,.5,116,115,114],[-112,42,137,103,70],[-105,60,145,75,34],
 [-97,73,149,47,1],[-82,95,148,23,-42],[-64,108,144,12,-67],
 [-40,110,143,4,-94],[-14,115,141,0,-121],[8,119,138,-2,-141],
 [25,122,139,-3,-152],[47,123,138,-4,-159],[69,124,143,-4,-165],
 [90,125,144,-6,-163],[111,126,139,-7,-155],[135,124,132,-7,-144],
 [155,113,119,-9,-135],[180,88,92,-12,-113],[196,56,57,-18,-88],[205,4,-17,-20,-23]
]
const bridge=[[-24,0,13],[-16,1,14],[-11,10,12],[-6,25,14],[-1,35,17],[7,40,19],
 [16,39,16],[29,35,14],[44,25,13],[52,17,14],[59,13,15],[71,8,18],[86,1,16],[97,0,13]]
const wing=(X,y)=>bell((X-23.4)/10.2)*bell((y+1.6)/9.6)
const lidY=x=>60+17*step(x,13,78)-14*step(x,80,113)
export const lipY=x=>-43+2.6*bell((Math.abs(x)-17)/16)-4.9*step(Math.abs(x),28,58)+3.2*step(x,22,56)
function sculpt(x,y,base=sample(planes,y),nose=sample(bridge,y)){
 const X=Math.abs(x),[,r,front,side]=base
 const t=clamp(X/r,0,1),u=1-Math.pow(t,2.43)
 const z=side+(front-side)*Math.pow(u,.457)
 const [,ridge,width]=nose
 const orbit=bell((X-52)/36)*bell((y-47)/16)
 const cheek=bell((X-80)/32)*bell((y-20-(X-61)*.2)/15)
 const hollow=bell((X-84)/25)*bell((y+19-(X-65)*.68)/26)
 const jaw=bell((X-91)/33)*bell((y+57)/24)
 const brow=bell((y-lidY(X))/12)*bell((X-43)/54)
 const muzzle=bell(x/48)*bell((y+30)/25)
 const chin=bell(x/43)*bell((y+87)/18)
 const jowl=bell((X-38+.57*(y+5))/6)*bell((y+24)/24)
 const lip=bell(x/41),dy=y-lipY(x)
 const bags=bell((y-26-.0073*sq(X-52))/4.6)*bell((X-52)/27)
 const hollowLip=bell(dy/4.2)*bell(Math.pow(x/44,4))
 const stay=1-step(t,.8,1)
 const offset=15*cheek-10*hollow+8*jaw-16*orbit+12*brow-3*bell((X-10)/4)*bell((y-78)/14)
  +ridge*bell(Math.pow(X/width,1.5))+21*wing(X,y)+4.3*bell(X/12)*bell((y-5)/11)-3.5*bell((X-34)/4)*bell(y/9)
  +10*muzzle-5*jowl-2.8*bags-6.4*hollowLip-2*bell(X/6)*bell((y+21)/9)+10*chin-4*bell(X/5)*bell((y+86)/9)
  +lip*(6*bell((dy-5)/5.1)+7*bell((dy+7)/6.4)-5*bell((dy+17)/6))
 return z+stay*offset
}
function paint(x,y,z,depth){
 const X=Math.abs(x),h=bell((X-74)/30),c=C(0xa85136)
 const f=step(depth,.07,.55)
 const eye=bell((X-51)/41)*bell((y-46)/24)
 const jaw=step(-y+Math.max(0,X-41)*.83,47,67)
 const beard=Math.max(.88*jaw,.68*bell((X-18)/31)*bell((y+27)/12),.95*step(X,84,110)*step(z,27,65)*(1-step(y,-10,31)))
 const tone=bell((y-14-(X-65)*.34)/19)*h
 c.lerp(C(0xd98c5a),.63*f*bell(x/92)*bell((y-77)/117))
 c.lerp(C(0x8e3a2e),f*.59*bell((X-79)/28)*bell((y+9)/27))
 c.lerp(C(0xee9a70),tone*f*.79)
 c.lerp(C(0x4b2130),f*eye*.965)
 c.lerp(C(0x7e3631),f*.38*bell((X-41)/15)*bell((y+23)/36))
 c.lerp(C(0xcd7955),.76*f*bell(x/18)*bell((y-37)/44))
 c.lerp(C(0xf6b381),bell(x/7)*bell((y-14)/26)*f*.64)
 c.lerp(C(0x823729),.94*bell((y+9)/5)*bell(x/33)*f)
 c.lerp(C(0x492028),.64*bell((y+9)/4)*bell(x/24)*f)
 c.lerp(C(0x743a3e),.51*bell((X-18)/6)*bell((y-29)/25)*f)
 c.lerp(C(0x744a46),beard*.86)
 c.lerp(C(0x55383b),.45*beard*bell((X-79)/47))
 // Sculpt lighting: warmer cheek and lower lip, cool upper eye recesses and beard.
 const trough=bell((X-51)/34)*bell((y-27-.006*sq(X-51))/3.6)*f
 const furrow=bell((X-(37-(y+9)*.57))/4.1)*bell((y+22)/20)*f
 const browFold=bell((X-9-(y-70)*.14)/3)*bell((y-74)/10)*f
 const wrinkle=bell((y-102+.0017*x*x)/2.4)*bell(x/72)*f
 c.lerp(C(0x663339),.86*trough+.83*furrow+.79*browFold+.29*wrinkle)
 c.lerp(C(0x73332b),.76*bell((X-32)/4.5)*bell(y/11)*f)
 c.lerp(C(0x501e25),.64*bell((y+12)/4.2)*bell(x/35)*f)
 c.lerp(C(0x482b30),.88*bell((X-50)/10)*bell((y+44)/9)*f)
 // Two short folds meet at each outer canthus. A worn notch crosses one brow.
 const lateral=bell((X-82)/12)*f
 c.lerp(C(0x673236),(.48*bell((y-45+.21*(X-75))/1.7)+.37*bell((y-41+.42*(X-75))/1.75))*lateral)
 const nick=x-71-.22*(y-76)
 c.lerp(C(0x7f4036),.73*bell(nick/2.1)*bell((y-76)/19)*f)
 c.lerp(C(0xe68b65),.79*bell((nick-2.55)/1.98)*bell((y-76)/17)*f)
 c.lerp(C(0xf09b6b),.43*bell((X-61)/19)*bell((y+20)/19)*f)
 c.lerp(C(0x412326),.73*bell((y+62)/7)*bell(x/37)*f)
 c.lerp(C(0x672e29),.57*bell((X-18)/11)*bell((y-26)/23)*f)
 c.lerp(C(0x211725),f*bell((X-50)/41)*bell((y-52)/20)*.92)
 c.lerp(C(0xcf7657),f*.65*bell((y-4)/6)*bell((X-23)/8))
 c.lerp(C(0xfbaf7c),.43*f*bell((y-8)/11)*bell(x/15))
 c.lerp(C(0x412220),.6*bell((X-14)/8)*bell((y-53)/12)*f)
 c.lerp(C(0xda8a64),.34*bell((y+89)/12)*bell(x/37)*f)
 const brush=f*bell((y+23+.0062*x*x)/9)*bell(Math.pow((X-20)/26,2))
 c.lerp(C(0x482e2e),.86*brush)
 const stubble=beard*step(z,7,94)
 c.lerp(C(0x44303c),.27*stubble)
 c.multiplyScalar(1+stubble*(.069*Math.cos(12*x+2*y)*Math.sin(37*y+x)+.057*Math.cos(.79*y+2.45*x)))
 c.multiplyScalar((1-.17*f*step(y,90,136))*(1-.22*step(X,88,124)))
 c.lerp(C(0xab6e52),.55*bell((X-58)/49)*bell((y-89)/16)*f)
 c.multiplyScalar((.66+.34*f)*(1-.36*step(y,108,152))*(1-.31*step(-y,87,114)))
 return c
}
function head(o){
 const count=112,back=21,m=98
 // Concentrate samples on the lips, nose and orbital ridge.
 const heights=Array.from({length:m+1},(_,i)=>sample([[0,-115],[13,-80],[32,-33],[54,14],[75,79],[87,136],[98,205]],i)[1])
 const profile=heights.map(y=>sample(planes,y)),nose=heights.map(y=>sample(bridge,y))
 patch(o,count+back,m,(_,v,i,j)=>{
  const y=heights[j],[,r,front,side,backZ]=profile[j]
  const t=(i/count-.5)*2
  const x=i<=count?Math.sign(t)*r*Math.pow(Math.abs(t),1.14):r*Math.cos(PI*(i-count)/back)
  const z=i<=count?sculpt(x,y,profile[j],nose[j]):side+(backZ-side)*Math.sin(PI*(i-count)/back)
  const recess=i<=count?bell((y-lipY(x))/5.4)*(1-step(Math.abs(x),29,49)):0
  const pigment=paint(x,y,z,(z-side)/(front-side))
  return [x,y,z-12*recess,pigment.lerp(C(0x2b1620),recess)]
 },true,true).name='skin'
}
function noseWing(o){
 patch(o,14,4,(u,v)=>{
  const x=12+16*u,y=-6.8+3.6*Math.sin(u*PI*.91)+(v-.5)*6*Math.sin(PI*u)
  return [x,y,sculpt(x,y)+1.25,C(0x20131b).lerp(C(0x77312c),(1-v)*.6)]
 })
}
function mouth(o){
 // The oral vault, enamel edge and tongue form a recessed curved ribbon.
 // It unfolds between the two lips as the mandible rotates.
 patch(o,64,16,(u,v)=>{
  const x=101*u-50.5,X=Math.abs(x),f=Math.sin(PI*u)**.82
  const y=lipY(x)+(v-.5)*f*1.8
  const tooth=Math.abs(Math.sin(.257*x+.04))
  const edge=.539+.047*(1-tooth)+.19*step(X,20,42)
  const c=C(0x200f1b).lerp(C(0x81353c),.7*bell((v-.186)/.136)*f)
  const enamel=C(0xfee4bc).lerp(C(0xa77d66),.5*bell(tooth/.23))
  enamel.multiplyScalar((.65+.35*f)*(1-.53*step(v,.76,.98)))
  const row=step(v,edge-.036,edge+.028)*(1-step(X,27,41))*(1-step(v,.89,.998))
  c.lerp(enamel,row)
  return [x,y,sculpt(x,lipY(x))+3.61+.2*f,c]
 }).name='mouth'
 for(const upper of [false,true]){
  patch(o,64,9,(u,v)=>{
   const x=106*u-53,X=Math.abs(x),f=Math.sin(PI*u)**.78
   const t=upper?v:v-1
   const y=lipY(x)+f*(t*(upper?8.8+2.1*bell((X-13)/8):13.5)+(upper?-.9:.9))
   const base=upper?C(0x713028):C(0xb35c48)
   base.lerp(C(0xe8996c),bell((t+.57)/.21)*.83)
   base.lerp(C(0x2f1520),1-step(Math.abs(t),.14,.34))
   base.multiplyScalar(.44+.59*f)
   const fold=bell(t/.37)
   return [x,y,sculpt(x,y)+1.3+f*fold*6.8,base]
  }).name=upper?'lipTop':'lipBase'
 }
}
// Cornea and lids are tangential patches inset into the orbital depression.
// The iris, pupil, limbal ring and upper lid shadow share the same convex surface.
function eye(o,s){
 const place=(u,v)=>{
  const x=27+49*u, f=Math.sin(u*PI)**.79
  const y=42.2+5.5*u+f*mix(-8.1,6.9,v)+.6*s
  const z=sculpt(x,y)+1+f*(4.1+3.6*Math.sin(PI*v))
  return [x,y,z]
 }
 const center=50.1
 patch(o,46,18,(u,v)=>{
  const [x,y,z]=place(u,v)
  const d=Math.hypot(x-center,y-(45.8+s*.84))
  const q=C(0xe5dbcf).lerp(C(0x845249),step(Math.abs(u-.5),.11,.49))
  if(d<11.4){
   const iris=C(0x150e1b).lerp(C(0xb56838),bell((d-7.9)/1.6)*(.22+.75*(1-v)))
   iris.lerp(C(0x08070e),1-step(d,4.9,6.5))
   q.lerp(iris,1-step(d,10,11.4))
  }
  q.multiplyScalar(.88-.76*step(v,.25,.99))
  q.lerp(C(0xebb783),.55*bell((x-center-5*s)/2.6)*bell((y-41)/1.6))
  q.lerp(C(0xfffee7),step(bell((x-center+3.5*s)/2.1)*bell((y-48.4)/1.9),.03,.79))
  return [x,y,z,q]
 }).name='eye'
 for(const top of [0,1]){
  const sign=top?1:-1
  patch(o,38,8,(u,v)=>{
   const [x,y,z]=place(u,top),f=Math.sin(u*PI)**.63
   const yc=y+sign*f*v*(top?10.7:7.6)
   const c=top?C(0x130f1a):C(0x371320)
   c.lerp(C(top?0x804338:0x955145),step(v,.115,.386))
   c.lerp(C(0x6b3837),step(v,.65,1))
   return [x,yc,mix(z,sculpt(x,yc),v)+1.12+f*3.8*Math.sin(PI*v),c]
  }).name=top?'lidTop':'lidBase'
 }
 patch(o,54,9,(u,v)=>{
  const x=10+96*u,f=Math.sin(u*PI)**.48
  const y=lidY(x)+(v-.55)*f*(21.4-7*u)+1.56*s+2*u
  const c=C(0x191218).lerp(C(0x4d3436),.65*step(v,.52,1))
  c.multiplyScalar(1+.22*Math.sin(.94*x-4.1*v)+.12*Math.cos(.6*x-8*v))
  if(s===1&&Math.abs(x-4*v-69)<2.36)c.lerp(C(0x97523a),.98)
  return [x,y,sculpt(x,y)+1+4.2*f*Math.sin(PI*v),c]
 }).name='brow'
}
function whiskers(o,s){
 const rand=rng(1848+s)
 for(let j=0;j<172;j++){
  const x=2+103*rand(),y=-101+rand()*Math.min(112,27+x*.98)
  if(x>sample(planes,y)[1]*.91||y> -62&&x<57)continue
  const c=rand()>.89?0xa06553:0x673f34
  const d=1.1+rand()*2.2
  const pt=(x,y,w)=>[x,y,sculpt(x,y)+.47,w]
  sweep(o,c,[pt(x,y,.64),pt(x+rand()*2,y+d,.08)],3).name='skin'
 }
}
// Wind-swept pompadour over a clipped salt-and-pepper fade. The hairline and
// crown are cut from a single shell with a side part; locks follow its comb.
const mane=C(0x282537),locks=C(0x443a43),grey=C(0x8c8482)
const capRows=[[0,0,0,0,0,0],[.13,5,4,8,10,4],[.31,8,12,12,15,9],
 [.5,7,15,11,23,13],[.71,6,16,9,19,12],[.88,4,16,8,10,9],[1,.2,14,4,1,4]]
function hairPoint(a,t){
 const sn=Math.sin(a),cs=Math.cos(a),f=step(cs,.42,.91)
 const edge=sample([[0,125],[.15,134],[.36,143],[.61,140],[.78,123],[.89,128],[1.16,99],
  [1.26,57],[1.34,32],[1.5,40],[1.86,15],[2.19,-19],[2.66,-39],[PI,-41]],Math.abs(a))[1]+f*sn*9
 const y=mix(edge,204.9,t)
 const [,width,extra,back,over,rise]=sample(capRows,t)
 const row=sample(planes,y),[,radius,front,side,backZ]=row
 const phase=a+.27*Math.sin(t*2.67)*f
 const comb=1.9*Math.sin(phase*20)*Math.sin(PI*t)+1.5*Math.cos(phase*41.8)*Math.sin(PI*t)
 const w=1.8+width+comb
 const headWidth=mix(radius,123-37*sq((y-70)/143),step(-y,-90,5)*.69)
 const x=(headWidth+w)*sn+extra*Math.sin(1.3*t)*mix(.06+.94*f,1,step(t,.72,1))
 const z=cs>0?side+(front-side)*Math.pow(1-Math.pow(Math.abs(sn),2.43),.457)+w*cs+f*over:side+(side-backZ+w+back)*cs
 const shadow=bell((phase-.74)/.081)
 const high=bell((t-.52)/.21)*f
 const color=mane.clone().lerp(locks,.4+.52*high+.18*Math.cos(phase*22))
 color.lerp(grey,(.4+.14*Math.sin(phase*46+t*2))*step(Math.abs(sn),.6,1)*(1-step(t,.25,.78)))
 color.lerp(C(0x211c23),.49*step(-cs,.1,.83)*(1-step(t,.11,.46)))
 color.multiplyScalar(1+.21*Math.cos(phase*61)-.52*shadow)
 return [x,y+rise+4*high,z,color]
}
function crown(o){
 const n=66,m=20
 patch(o,n,m,(u,v)=>hairPoint(PI*(2*u-1),v),true)
 // Broad overlapping, ridged hair planes sweep backwards from the temples.
 const widths=[-1.14,-.97,-.84,-.57,-.415,-.092,.136,.48,.653,.884,1.01,1.18]
 for(let i=0;i<widths.length-1;i++) {
  const part=i>=8, x0=widths[i],x1=widths[i+1]
  const key=step(-Math.abs(x0+.12),-1.38,-.47)
  patch(o,13,14,(u,v)=>{
   const f=Math.sin(PI*u)**.79,g=Math.sin(PI*v)**.69
   const a=mix(x0,x1,u)+Math.sin(v*2.81)*(part?.061:-.41)*key
   const t=v*(.775+.19*key)
   const [x,y,z,c]=hairPoint(a,t)
   const lift=g*(1.5+(10+3.4*Math.cos(i*1.33))*f)*(.63+.9*key)
   const grain=.126*Math.sin(31*u+2*v)*g+.056*Math.sin(62*u-3*v)
   const color=c.lerp(locks,.68).multiplyScalar(.43+.47*f+.18*g+.34*bell((u-.34)/.13)+grain)
   color.lerp(grey,.13*bell((u-.34)/.12)*g)
   return [x+Math.sin(a)*lift,y+lift*(.61+.83*v)-f*3.4*(1-v),z+Math.cos(a)*lift,color]
  })
 }
 for(const s of [-1,1]){
  // Grey sideburns. Each strip has its own root, part line and taper.
  const streaks=[
   [[106,110,77,.2],[121,120,62,10],[132,129,43,10],[136,135,19,7],[129,141,-5,.2]],
   [[108,83,76,.2],[123,105,66,11],[134,118,41,13],[139,124,10,7],[132,133,-16,.2]],
   [[120,48,56,.2],[127,78,55,8],[136,99,39,10],[138,111,21,7],[133,122,-8,.2]],
   [[123,31,43,.1],[128,55,43,7],[134,82,35,9],[139,101,19,6],[134,114,-11,.1]]
  ]
  for(let i=0;i<streaks.length;i++){
   const path=streaks[i].map(([x,y,z,w])=>[s*x,y,z,w,w*.33])
   sweep(o,[0x67606b,0x91878a,0xada39b,0x817579][i],path,7,2,[1,0,0])
   sweep(o,i===0?0x8a7f84:0xbeb3a4,path.map(([x,y,z,w])=>[x+s*w*.31,y,z,w*.14,w*.066]),4,2,[1,0,0])
  }
  for(let i=0;i<5;i++){
   patch(o,4,9,(u,v)=>{
    const f=Math.sin(u*PI)**.83,g=Math.sin(PI*v)
    const a=s*(PI-(i+u)*.306-1.05*v*v*(i+u)/5)
    const t=v*.86
    const [x,y,z,c]=hairPoint(a,t)
    const lift=1.26+g*(1+4.5*f)
    return [x+Math.sin(a)*lift,y+lift*.45*v-f*5*(1-v),z+Math.cos(a)*lift,c.multiplyScalar(.38+.56*f+.16*g)]
   })
  }
 }
}
function headband(o){
 const half=[[0,214,-43],[40,211,-42],[79,199,-39],[108,178,-31],[128,155,-20],[139,132,-8],[140,113,-3]]
 const path=half.slice(1).reverse().map(([x,y,z])=>[-x,y,z]).concat(half)
 sweep(o,rubber,path.map(([x,y,z])=>[x,y,z,7.8,17]),10,2)
 sweep(o,navy,path.map(([x,y,z])=>[x*1.039,y*1.025,z,4.6,15]),8,2)
 for(const s of [-1,1]){
  line(o,iron,path.map(([x,y,z])=>[x*1.047,y*1.035,z+10*s]),1.6,5,2)
 }
}
const rubber=0x151c2b,navy=0x24394b,iron=0x465162,brass=0xb87631
function ear(a){
 const h=group(a,120,38,-16)
 h.rotation.set(.16,PI*.5,-.036,'ZXY')
 const section=(c,rows,r=1)=>{const shell=loft(h,c,rows,18,r);shell.rotation.x=PI*.5}
 section(0x100f16,[[-14,31,47],[-4,50,61],[10,55,64],[19,54,61],[24,51,60]],.88)
 section(iron,[[14,54,62],[17,55,63],[19,55,63],[21,52,62]],.88)
 section(navy,[[20,52,61],[23,56,63],[33,55,62],[42,52,56],[48,46,49]],.75)
 section(brass,[[28,57,64],[32,56,64]],.75)
 section(rubber,[[44,47,52],[48,48,52],[50,44,50]],.73)
 section(0x1f3144,[[49,42,48],[55,39,43]],.74)
 disc(h,rubber,0,4,55,31,4,18)
 ring(h,brass,0,4,57,29,2,1,1,18)
 disc(h,iron,0,4,58,25,5,18)
 for(const k of [-1,1]){
  box(h,0xffc357,k*7,4,61,7.5,28,1.7).rotation.z=-.46
  for(let y of [-1,1])disc(h,0xe4b177,k*33,y*34,54,3.3,4,6)
  const piv=group(h,k*54,7,32)
  piv.rotation.y=k*PI*.5
  disc(piv,rubber,0,0,1,13,7)
  disc(piv,iron,0,0,5,9,7,8)
  disc(piv,brass,0,0,8,4,3,6)
  line(h,rubber,[[k*54,6,35],[k*55,26,32],[k*49,54,28],[k*26,71,24],[k*7,72,22]],5.8,6,2)
  line(h,iron,[[k*54,9,39],[k*54,26,36],[k*48,52,32],[k*25,70,28],[k*7,71,26]],2.6,5,2)
 }
 for(let i=0;i<3;i++)box(h,rubber,0,-32-i*4,55,34-i*5,2,2)
 box(h,rubber,0,78,16,32,31,20,3).rotation.x=-.27
 box(h,brass,0,83,25,34,11,4,1).rotation.x=-.27
}
export function face(o){
 const parent=group(o)
 parent.scale.setScalar(.001)
 head(parent);mouth(parent);crown(parent);headband(parent)
 for(const s of [-1,1]){
  const a=mirror(parent,s)
  eye(a,s);noseWing(a);whiskers(a,s);ear(a)
 }
 // pack() follows traversal order. Retain ranges for skinning the patches
 // without splitting the portrait into separate draw calls.
 const regions=[]
 let start=0
 parent.traverse(mesh=>{
  if(!mesh.isMesh)return
  const count=mesh.geometry.attributes.position.count
  if(mesh.name)regions.push({start,count,region:mesh.name,columns:mesh.geometry.userData.columns})
  start+=count
 })
 return regions
}
