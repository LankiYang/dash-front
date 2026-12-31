// All landmarks use the same millimetre space as rivetFace. Driving the
// portrait's existing skin keeps the controls available to the GLB sampler.
import {T,PI,clamp} from './mesh.js'
import {lipY} from './figures/rivetFace.js'
export const headScale=.865
const mm=headScale*.001
const smooth=T.MathUtils.smoothstep, bell=x=>Math.exp(-x*x)
export function rigExpression(head,bone){
 const joint=(name,x,y,z)=>bone(head,name,x*mm,y*mm,z*mm)
 const jaw=joint('Mandible',0,7,18),lip=joint('UpperLip',0,-37,154)
 const sides=[-1,1].map(s=>{
  const key=s<0?'_R':'_L'
  return {s,brow:joint('Brow'+key,s*50,69,143),gaze:joint('Gaze'+key,s*51,45,124),
   upper:joint('UpperLid'+key,s*51,52,127),lower:joint('LowerLid'+key,s*51,37,127),
   corner:joint('LipCorner'+key,s*47,-44,144)}
 })
 return {jaw,lip,sides}
}
export function bindExpression(g,joints,pins,indices,weights){
 const {jaw,lip,sides}=joints.expression,p=g.attributes.position
 const head=pins.get(joints.head)
 // A common falloff for skin and stubble keeps whiskers attached to the jaw.
 // Tongue, teeth and eyelids have independent surface coordinates.
 function bind(i,a,wa,b=a,wb=0,c=a,wc=0){
  const k=i*4,total=wa+wb+wc,f=1/Math.max(1,total)
  indices[k]=head;weights[k]=Math.max(0,1-total)
  indices[k+1]=pins.get(a);weights[k+1]=wa*f
  indices[k+2]=pins.get(b);weights[k+2]=wb*f
  indices[k+3]=pins.get(c);weights[k+3]=wc*f
 }
 for(const {region,start,count,columns} of g.userData.regions){
  for(let i=start;i<start+count;i++){
   const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,X=Math.abs(x)
   const {brow,upper,lower,gaze,corner}=sides[+(x>0)]
   if(region==='brow'){
    bind(i,brow,.98-.33*smooth(X,80,108))
   }else if(region==='eye'){
    // The iris moves in the tangent plane, fading to zero at both canthi.
    bind(i,gaze,(1-smooth(Math.abs(X-50),10,23))*(1-.51*smooth(Math.abs(y-45),4,9)))
   }else if(region==='lidTop'||region==='lidBase'){
    const u=(i-start)%columns/(columns-1),v=Math.floor((i-start)/columns)/(count/columns-1)
    const arc=Math.sin(PI*u)**.79
    const top=region==='lidTop'
    bind(i,top?upper:lower,arc*(1-v*.91),brow,top?.36*v:0)
   }else{
    const dy=y-lipY(x)
    const pull=bell((X-48)/20)*bell(dy/22)*smooth(z,85,121)
    if(region==='skin'){
     if(y>35&&z>59){
      const ridge=bell((y-69)/23)*smooth(X,1,20)*(1-smooth(X,78,113))
      bind(i,brow,ridge*smooth(y,43,60))
     }else if(y<0){
      const width=smooth(X,28,83)
      const hinge=smooth(z,-25,92)*(1-smooth(dy,-3.4-width*15,3+width*10))
      const snarl=bell(dy/17)*bell(x/37)*smooth(z,118,149)*smooth(dy,-3,5)
      bind(i,corner,pull*.91,jaw,hinge*(1-pull*.85),lip,snarl*.56)
     }
    }else{
     const lower=region==='lipBase'?1:region==='lipTop'?0:1-Math.floor((i-start)/columns)/(count/columns-1)
     const hinge=lower*(1-smooth(X,30,52)*.77),curl=(1-lower)*(1-smooth(X,15,48))
     bind(i,corner,pull*.95,jaw,hinge*(1-pull*.65),lip,curl)
    }
   }
  }
 }
}
function move(joint,x,y,z){joint.position.set(mm*x,mm*y,mm*z)}
function blink(t,start){
 return smooth(t,start,start+.065)-smooth(t,start+.09,start+.194)
}
export function express(rig,{t,sight,raised,look,glance,load,reload,hit,side,squeeze,death,kick,stride,land}){
 const {jaw,lip,sides}=rig
 const pulse=t%7.63
 const blinkNow=Math.max(blink(pulse,2.26),blink(pulse,5.66),blink(pulse,5.935),blink(reload*2.26,.237))
 const close=Math.max(blinkNow,squeeze,.54*land,death)
 const exert=Math.max(stride*.33,sight*.39,load*.25)
 const focus=Math.max(sight,.51*raised)
 const breath=(1-Math.cos(t*4.65))*.5
 const effort=exert*(.6+.4*breath)
 jaw.rotation.x=Math.min(.153,.124*hit+.084*death+.069*sight+.031*kick+.058*effort+.009*breath)
 jaw.rotation.y=-.022*side*hit
 move(lip,-side*hit,-37+4.4*hit+3.6*sight+.7*kick,154+1.2*sight)
 lip.rotation.z=.042*side*hit-.027*sight
 for(const {s,upper,lower,gaze,brow,corner} of sides){
  const struck=s===side?1:.58
  const wink=Math.max(close,.23*focus+.12*kick+.14*load+.39*hit*struck)
  const attention=clamp(8*glance+2.3*look*s,-2.6,2.6)
  const glanceX=clamp(glance*8.6+load*3.6-side*2*hit+.65*Math.sin(t*2.55)*(1-sight),-4.8,4.8)
  move(gaze,s*51+glanceX,45-2.55*load-2*look-.56*kick,124-s*glanceX*.27)
  move(upper,s*51,52-12.12*wink,127+4.39*wink)
  move(lower,s*51,37+4.22*wink,127+4.84*wink)
  move(brow,s*(50-1.4*focus-1.2*hit),69+.89*Math.sin(t*2.7)-3.9*focus+attention*s+
    hit*(6-11*struck)+2.1*load-1.7*kick,143+.85*sight)
  brow.rotation.z=s*(.058*focus-.108*hit-.048*load)+.052*glance
  const strain=hit*struck
  move(corner,s*(47+6.4*strain+4*sight+2.5*effort),-44+strain*10.1-13.7*hit+
    (s===1?-.7:-5.2)*sight+s*(3*load+1.4*glance)-effort*2.4,144-3.6*strain-1.2*sight)
 }
}
