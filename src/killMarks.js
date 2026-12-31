// Battle overlays use the same 1280 × 576 minimum drawing space as the gauges.
// All animation is driven by combat timers, including when a round is paused.
import {sides,blades,series} from './armory.js'
import {digits,mark} from './aceMarks.js'
export {sampledMark as killMedal} from './streak.js'
import {ordnance} from './aceMeters.js'
import {kits,launchers,weapons} from './loadout.js'

const navy='#101b33',cream='#fff2c9',gold='#ffbe38',white='#fffefa',hot='#ff5a39'
const font='"PingFang SC","Microsoft YaHei",sans-serif'
const tau=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x))
const step=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const paths=new Map()
function paint(c,d,fill,stroke=null,w=1){
 let p=paths.get(d)
 if(!p){p=new Path2D(d);paths.set(d,p)}
 if(fill){c.fillStyle=fill;c.fill(p,'evenodd')}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
}
function circle(c,x,y,r,color,edge,width=1){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(color){c.fillStyle=color;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function metal(c,y,h,...colors){
 const g=c.createLinearGradient(0,y,0,h)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function begin(c,x,y,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale)
 c.lineCap=c.lineJoin='round'
}
function label(c,text,x,y,size,color,align='center',max=144){
 c.textAlign=align;c.textBaseline='middle';c.font='800 '+size+'px '+font;c.fillStyle=color
 c.fillText(text,x,y,max)
}
function bullseye(c,x,y,size,color){
 begin(c,x,y,size/20)
 circle(c,0,0,7,null,navy,5.1);circle(c,0,0,7,null,color,2.7)
 paint(c,'M0-11V-5M0 11V5M-11 0H-5M11 0H5',null,navy,4.4)
 paint(c,'M0-11V-5M0 11V5M-11 0H-5M11 0H5',null,color,2.3)
 circle(c,0,0,1.75,color)
 c.restore()
}

// A narrow interrupted sight stays clear at the centre. Impact chevrons
// approach from outside its current recoil radius, then peel away.
export function impactSight(c,s,X,Y,scope){
 const p=s.p,age=.19-s.hit,power=clamp(s.hitPower??.5),hit=s.hit>0
 const head=s.headHit>0||(s.headHit==null&&p.crit>0)
 const fatal=s.kill>0&&1.31-s.kill<.205
 const color=s.target?'#ff6655':'#99ffe1',r=scope?4:9+p.kick*163+p.bloom*6
 begin(c,X,Y)
 if(scope)circle(c,0,0,2.38,s.target?'#ff4a30':'#ff6634',navy,1.2)
 else{
  for(let i=0;i<4;i++){
   c.beginPath();c.arc(0,0,r,-.515,.515)
   c.strokeStyle='#091b28db';c.lineWidth=4.4;c.stroke()
   c.strokeStyle=color;c.lineWidth=2.1;c.stroke()
   c.rotate(tau/4)
  }
  circle(c,0,0,1.6,color,'#08192a',1.02)
 }
 if(hit){
  const inwards=1-step(age,0,.046),out=step(age,.054,.19)
  const gap=Math.max(8,r+1.6)+(4+power*2)*inwards+6*out
  const length=(9+power*5+(fatal?2:0))*(1-.29*out)
  const ink=head?gold:fatal?'#ff6545':white
  c.globalAlpha*=1-step(age,.09,.19)
  c.rotate(tau/8)
  for(let i=0;i<4;i++){
   begin(c,gap,0)
   c.scale(length/14,1+power*.22)
   paint(c,'M0 0L3-2.15L14-1.44L12 1.7L3 2.1Z',ink,navy,1.4)
   if(head||fatal)paint(c,'M3-.65L12-.83L10 .15L2 .49Z',white)
   if(power>.56||fatal)paint(c,'M16 0L19-1.5L21 0L18 1.5Z',ink,navy,.94)
   c.restore();c.rotate(tau/4)
  }
 }
 c.restore()
}

export function damageNumbers(c,s,w,h,screen,pt,placed,radius){
 const X=w/2,Y=h/2,used=[]
 for(let j=s.points.length-1;j>=0;j--){
  const q=s.points[j]
  if(!(q.life>0)||!screen(q.pos))continue
  const px=X+pt.x*X,py=Y-pt.y*Y
  if(radius&&Math.hypot(px-X,py-Y)>radius-10)continue
  const age=.65-q.life,u=clamp(age/.65),head=q.head
  const kick=1+.23*(1-step(age,.018,.144))
  const size=(head?25:q.num>=100?23:20)*kick
  const span=String(q.num).length*size*.35+(head?18:4)
  // Keep numbers away from the centre dot, ally names and earlier hits.
  let side=px>w-142?-1:px<142?1:Math.abs(px-X)<29?1:Math.sign(px-X)
  let x=px+side*(48+span+14*u),y=py-24-53*u**.78
  x=Math.max(span+6,Math.min(w-span-6,x))
  const taken=(a,b)=>placed.some(k=>Math.abs(k.x-a)<span+65&&Math.abs(k.y-b)<39)||
    used.some(k=>Math.abs(k.x-a)<span+k.span&&Math.abs(k.y-b)<31)
  if(taken(x,y)&&px-side*(48+span)>span+6&&px-side*(48+span)<w-span-6){
   const alt=px-side*(48+span+14*u)
   if(!taken(alt,y)&&Math.hypot(alt-X,y-Y)>span+30)x=alt
  }
  for(let i=0;i<4&&taken(x,y);i++)y-=30
  if(y<24||radius&&Math.hypot(x-X,y-Y)>radius-span)continue
  used.push({x,y,span})
  begin(c,x,y)
  c.globalAlpha*=step(q.life,0,.19);c.rotate(head?-.077:-.045)
  const col=head?metal(c,-size*.5,size*.5,'#fffed2','#ffe04d','#ff9637'):metal(c,-size*.5,size*.5,white,white,'#bfefff')
  if(head)bullseye(c,-span+8,0,17,gold)
  const offset=head?13:2
  digits(c,q.num,offset,2.25,size,head?'#ab3a1b':'#235090','center',navy,4.6)
  digits(c,q.num,offset,0,size,col,'center',navy,2.7)
  if(head&&age<.18)mark(c,'spark',span+6,-10,13*(1-step(age,.054,.18)),cream)
  c.restore()
 }
}

// Use the attack recorded in the event, even when its owner has since changed
// weapons. The pistol grip faces the attacker and the muzzle faces the victim.
const hardware=new Map(kits.map(({name},type)=>[name,[type,0]]))
series.forEach((item,i)=>hardware.set(item.name,[i,0]))
hardware.set(sides[1].name,[0,1,1]);hardware.set(blades[1].name,[0,2,1])
hardware.set(weapons[1],[0,1]);hardware.set(weapons[2],[0,2])
hardware.set(launchers[1].name,[0,0]);hardware.set(kits[0].special,[0,0])
function weapon(c,gun,source,head){
 const [type,slot,alt]=hardware.get(gun)??[source.type,0]
 begin(c,head?-7:0,.5)
 c.scale(-1,1)
 if(gun===kits[0].special){
  paint(c,'M-24 0L-15-6H10L18-9V9L10 5H-15Z',cream,navy,1.7)
  paint(c,'M-23 0L-15-5V5ZM5-5H9V5H5ZM19-3L28 0L19 3Z',hot)
 }else{
  ordnance(c,type,slot,-24,-8,48,alt)
  if(gun===launchers[1].name){
   circle(c,5,-4.5,5,hot,navy,1)
   digits(c,'8',5.4,-4.5,7,cream)
  }
 }
 c.restore()
 if(head)bullseye(c,24,0,15,gold)
}
export function killFeed(c,s,w,mobile,clean){
 const top=mobile?117:clean?21:92,spacing=mobile?23:25
 const center=w-132
 let bottom=0
 for(const [i,event] of s.feed.entries()){
  const {src,b,gun,head,life}=event
  if(life<=0)continue
  const local=src===s.p&&src!==b
  const t=Math.max(0,4.7-life),slide=1-step(t,0,.16)
  const y=top+i*spacing
  bottom=y+12
  begin(c,center+12*slide,y)
  c.globalAlpha*=step(life,0,.4)
  const wide=local?gold:'#92b3dc88'
  const back=local?'M-81-10L119-10L112 10H-87Z':'M-119-10L119-10L112 10H-125Z'
  paint(c,back,local?'#242032ee':'#0b1c32bc',wide,local?1.6:.87)
  if(local){
   paint(c,'M-81-10H-63L-69 10H-87Z',gold)
   mark(c,'star',-75,0,12,navy)
  }
  if(slide>.01){
   c.save();c.globalAlpha*=.32*slide
   paint(c,back,local?gold:white)
   c.restore()
  }
  const teamColor=obj=>obj.team?'#86e8ff':'#ff8f77'
  label(c,src.name,-38,1,15,local?cream:teamColor(src),'right',local?61:75)
  label(c,b.name,38,1,15,teamColor(b),'left',72)
  weapon(c,gun,src,head)
  c.restore()
 }
 return bottom
}
