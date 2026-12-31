import {T,group,box,ball,PI,loft,sweep,line,mirror,ring,disc,sides,gold,light} from './sculpt.js'
import {portrait,lock,clothPanel} from './vanguardFace.js'

// The medic's short reverse bob turns in at the jaw. The open silhouette
// between collar and chin is preserved as she raises the crossbow.
const skin=0xffc2a3,plum=0x361b30,berry=0x61273b,cherry=0x87374a,rose=0xe97870
const cream=0xfffaf1,shade=0xc9d1e5,teal=0x086c6c,foam=0x9cffdf
const medic={
 role:3,shape:2.12,skin,hair:0x401d31,browLight:0x813344,socket:0x9b4661,
 skull:[
  [-128,2,74,72,69],[-126,15,96,60,34],[-118,33,107,40,-8],[-103,53,114,26,-38],
  [-81,72,114,15,-67],[-58,88,116,8,-83],[-34,102,118,4,-104],[-13,108,119,1,-114],
  [12,108,120,-1,-124],[47,110,121,-1,-126],[74,108,116,-4,-123],[112,94,98,-5,-109],
  [139,62,60,-5,-74],[154,2,-2,-6,-11]
 ],
 ridge:[[-65,0,10],[-55,1,8],[-49,11,9],[-43,21,12],[-37,22,13],[-30,17,11],[-13,12,11],[6,7,11],[23,1,16],[35,0,19]],
 wing:[12,-46,6.8,6.4],
 eye:[16.5,78,-16,5,12.7,11.74,15.45,44.9],iris:[0x13616b,0x62f5c7],
 lip:[35,-79,6.58,1.17],
 brow:(u,s)=>[16+65*u,13+9.4*Math.sin(u*2.63)-4.4*u**7+s*1.34,.78+4.42*Math.sin(PI*u)**.52*(1-.47*u**3)]
}
function bob(o,pal){
 loft(o,plum,[[-135,77,47,-90],[-119,118,57,-88],[-86,132,68,-87],[-29,139,99,-58],[27,138,123,-32],[90,129,125,-15],[123,104,99,-11],[151,37,56,-10]],36,.91)
 for(const s of sides){
  const a=mirror(o,s),ear=group(a,104,-36,12)
  ear.rotation.y=1.07;ear.rotation.z=-.13
  ball(ear,skin,0,0,0,22,34,14,14)
  ball(ear,0xc66c61,4,4,8,13,24,9)
  sweep(ear,skin,[[0,20,12,2],[8,15,14,4],[12,4,14,4],[5,-14,15,3]],7,3)
  ball(ear,gold,2,-25,16,8)
  ball(ear,foam,2,-25,20,6.4)
  for(let i=0;i<7;i++){
   const theta=PI*(.036+i*.072),r=Math.sin(theta),c=Math.cos(theta)
   const point=(rx,y,rz,w,h,curl=0)=>[r*rx+curl,y,-c*rz-23,w,h]
   const length=134+6*Math.cos(i*3.91)+6*r
   lock(a,[berry,0x56243a,0x682a42][(i+2)%3],rose,[
    point(91,119,95,15,11),point(130,76,125,25,19,-5),
    point(141,10,146,25,18),point(139,-64,143,28,17,6),
    point(127,-115,132,24,16,4),point(113,-length,112,12,9),point(106,-length+1,105,2,3)
   ],[r,0,-c],i===1||i===3||i===5)
  }
  lock(a,berry,rose,[[76,110,73,21],[116,66,46,33,20],[136,3,15,31,16],[137,-70,13,30,23],[112,-123,37,25,17],[83,-139,54,.9]],[1,0,.36],true)
  lock(a,cherry,rose,[[92,98,79,8],[121,43,56,15,9],[131,-33,40,16,10],[119,-106,54,13,9],[97,-135,73,.78]],[1,0,.46],true)
  const y=s===1?-120:-92
  lock(a,0x562339,rose,[[72,101,72,15],[103,66,75,29,22],[114,12,73,28,18],[112,-42,69,23,17],[96,y+14,68,16,15],[65,y-6,64,.31]],[.71,0,.79],true)
  lock(a,0x7a2941,rose,[[75,87,104,13],[96,49,93,17,13],[103,4,82,14,13],[104,-41,83,13,10],[93,y+27,88,9,8],[77,y,92,.37]],[.41,0,1],true)
  lock(a,berry,rose,[[90,42,88,4],[94,12,90,5.4],[92,-16,89,3],[89,-43,91,.27]])
 }
 const bang=(c,points)=>lock(o,c,rose,points,[0,.17,1],true)
 bang(0x59253a,[[-58,99,84,23],[-32,102,112,32,27],[5,94,117,36,25],[55,82,108,33,24],[93,56,87,25,20],[117,14,52,3]])
 bang(berry,[[-62,121,93,11],[-72,92,110,23,17],[-91,65,98,28,22],[-107,22,71,21,14],[-113,-17,55,.3]])
 bang(0x792c40,[[-51,108,99,13],[-49,78,123,25,19],[-69,55,118,19,14],[-89,31,104,11,8],[-94,-10,96,.32]])
 bang(cherry,[[-49,104,110,13],[-74,79,123,13,10],[-98,45,97,13,11],[-108,9,88,1]])
 bang(0x6b273d,[[-39,110,102,17],[-21,74,132,26,19],[17,56,134,24,16],[53,55,125,18,13],[82,39,104,11,8],[91,12,93,.34]])
 bang(0x813347,[[-50,107,115,10],[-14,95,132,20,16],[29,87,137,24,16],[68,71,123,18,13],[96,47,103,12,8],[109,8,87,.56]])
 bang(0x8c3646,[[-40,97,114,7],[-33,73,137,9,8],[-1,47,146,9,6],[34,43,137,5],[58,34,120,.3]])
 bang(berry,[[-46,86,119,5],[-40,53,131,7,6],[-16,34,139,4,3],[17,22,130,.26]])
 // Crossed enamel slides hold the short side of the fringe clear.
 const slide=group(o,-105,44,119)
 slide.rotation.y=-.63;slide.rotation.z=.43
 for(const k of sides){
  const pin=group(slide,0,6*k,2*k)
  pin.rotation.z=.14*k
  box(pin,gold,0,0,0,47,9,5,2)
  box(pin,k===1?pal.main:cream,0,0,3,42,5,3,1)
 }
}
function cap(o,pal){
 const hat=group(o,0,108,-19)
 hat.rotation.x=-.12;hat.rotation.z=-.067
 loft(hat,shade,[[0,114,118],[11,121,124],[28,121,114],[61,119,103]],44,.86)
 loft(hat,cream,[[4,118,120],[24,125,122],[57,132,114],[71,126,99],[77,103,84],[79,45,50]],44,.86)
 loft(hat,pal.main,[[12,124,125],[23,126,125]],44,.86)
 loft(hat,pal.edge,[[15,126,127],[18,126.5,127]],44,.86)
 // Starched crown with folded side panels, curved team piping and a
 // separately bevelled teal insignia fastened to the centre of the band.
 const point=(x,t)=>{
  const a=Math.abs(x)
  return [x*(84+43*t),-5+t*(93+12*a*a)-3*a,142-40*a*a-18*t*t+5*t]
 }
 clothPanel(hat,48,14,(u,t)=>{
  const x=u*2-1
  const shade=new T.Color(cream).lerp(new T.Color(0xb5b9d9),.58*x**4+.28*(1-t)**7)
  return [...point(x,t),shade]
 })
 for(const v of [0,1]){
  line(hat,cream,Array.from({length:37},(_,i)=>point(i/18-1,v)),3.4,8)
 }
 for(const s of sides){
  const a=mirror(hat,s)
  const points=Array.from({length:13},(_,i)=>point(1,i/12))
  line(a,cream,points,3.2,8)
  clothPanel(a,16,14,(u,t)=>{
   const [x,y,z]=point(1,t)
   return [x+(136-x)*u+11*Math.sin(PI*u),y*(1-.25*u)+u*6,z-(z-6)*u,
    new T.Color(0xa8aecb).lerp(new T.Color(cream),u**.84)]
  })
  const rivet=group(a,133,30,48)
  rivet.rotation.y=1.37
  disc(rivet,0xbf9055,0,0,0,9,5,16)
  disc(rivet,cream,0,0,3,7,4,16)
  disc(rivet,pal.main,0,0,6,4,3,14)
  line(a,0xfff5e0,[[127,97,89],[137,93,68],[144,88,47],[142,83,22],[136,78,6]],3.1,7,3)
 }
 for(const t of [.12,.17]){
  line(hat,t===.12?pal.main:pal.edge,Array.from({length:35},(_,i)=>{
   const [x,y,z]=point(i/17-1,t)
   return [x,y,z+1.8]
  }),t===.12?3.6:1.45,7)
 }
 const pin=group(hat,0,45,142)
 pin.rotation.x=-.14
 disc(pin,cream,0,0,0,34,6,32)
 ring(pin,0xd3b278,0,0,4,33,1.9,1,1,32)
 for(const j of [0,1]){
  const bar=group(pin);bar.rotation.z=j*PI/2
  box(bar,teal,0,0,6,51,18,7,3)
  box(bar,0x1b9985,0,0,9,46,13,3,1)
 }
}
export function medicHead(parent,pal){
 const o=portrait(parent,medic)
 bob(o,pal);cap(o,pal)
}
