import {v,clamp} from './mesh.js'
import {living} from './rules.js'

const aimAt=b=>v(b.x,b.y+1.14,b.z)
const reach=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const warnTime=kind=>kind==='beam'?2.18:2.04
export function raidStart(s){
 const unit=s.fighters[5]
 Object.assign(unit,{x:0,y:2.96,z:-8,hp:s.goal,max:s.goal,shield:0,boss:true,clock:0,aim:0,yaw:0,inBase:false,leaving:false,carry:0})
 return {unit,phase:1,next:4,warnings:[],turn:0,shift:0,defense:2.7}
}
// World-space ellipsoids. The glowing front lens sits in front of the main
// hull, so hits to the far side do not pass through the armour to the lens.
const volumes=[
 [0,1.47,1.18,.557,.557,.39],
 [0,1.43,0,1.63,1.33,1.237],
 [-1.983,1.61,0,.847,.78,1.14],[1.983,1.61,0,.847,.78,1.14],
 [-1.56,.45,.43,.51,.693,.77],[1.56,.45,.43,.51,.693,.77]
]
export function raidHit(a,d,b,r,limit){
 let result=null
 const co=Math.cos(b.yaw),si=Math.sin(b.yaw)
 const x=(a.x-b.x)*co-(a.z-b.z)*si,z=(a.x-b.x)*si+(a.z-b.z)*co
 const dx=d.x*co-d.z*si,dz=d.x*si+d.z*co
 for(const [j,[px,py,pz,w,h,l]] of volumes.entries()){
  const X=(x-px)/(w+r),Y=(a.y-b.y-py)/(h+r),Z=(z-pz)/(l+r)
  const u=dx/(w+r),v=d.y/(h+r),q=dz/(l+r)
  const k=u*u+v*v+q*q,m=X*u+Y*v+Z*q,o=X*X+Y*Y+Z*Z-1
  const root=m*m-k*o
  if(root<0||!k)continue
  const t=o<0?0:(-m-Math.sqrt(root))/k
  if(t<0||t>=limit)continue
  limit=t;result={t,head:j===0}
 }
 return result
}
export function raidTick(s,dt,difficulty,{hurt,fx,note,ray,spawn,sfx,end}){
 const q=s.raid,u=q.unit,t=s.elapsed
 if(u.dead||!u.hp){
  fx.explode(aimAt(u),true);sfx('boom',1)
  s.score[0]=1;end();return
 }
 if(!living(s)[0]){s.score[1]=1;end();return}
 const phase=u.hp/u.max<=.32?3:u.hp/u.max<=.66?2:1
 if(phase>q.phase){
  q.phase=phase;q.shift=1.2
  for(const escort of s.fighters.slice(6))if(escort.dead)spawn(escort)
  note('机械警戒  '+phase+' 阶段  ·  护卫增援',2.35);sfx('spin',.77)
 }
 q.shift=Math.max(0,q.shift-dt)
 u.clock=t
 u.x=6.3*Math.sin(t*.283)
 u.z=-9.27+1.11*Math.cos(t*.377)
 u.y=3.16+.43*Math.sin(t*1.52)+q.shift*.77
 u.yaw=-u.x*.081
 q.next-=dt
 const active=s.fighters.slice(0,5).filter(f=>!f.dead&&!f.inBase&&!f.shield)
 if(active.length&&q.next<=0){
  const kind=q.turn%2===0?'blast':'beam'
  const targets=active.filter(b=>b.i)
  const group=[]
  if(active.includes(s.p))group.push(s.p)
  const n=Math.min(active.length,kind==='beam'?phase:phase+1)
  while(group.length<n&&targets.length){
   const i=(q.turn+group.length)%targets.length
   group.push(targets.splice(i,1)[0])
  }
  for(const b of group){
   const time=warnTime(kind),point=aimAt(b)
   q.warnings.push({kind,life:time,total:time,aim:point,owner:b.i,x:b.x,y:b.y+.048,z:b.z,r:kind==='beam'?1.4:3.22})
  }
  u.since=0;q.turn++;q.next=(6.6-.78*phase)/Math.sqrt(difficulty)
  if(group.includes(s.p))sfx('click',.78)
 }
 for(let i=q.warnings.length-1;i>=0;i--){
  const a=q.warnings[i],blast=a.kind==='blast',start=aimAt(u)
  const prev=a.life;a.life-=dt
  if(a.life<=0&&prev>0){
   if(blast)fx.explode(v(a.x,a.y+.34,a.z),true)
   else fx.tracer(start,a.aim,0xff693c)
   sfx(blast?'boom':'sniper',.62)
   const dx=a.x-u.x,dz=a.z-u.z
   for(const b of active){
    let damage
    if(blast){
     const d=reach(a,b)
     if(d>a.r||Math.abs(b.y-a.y)>1.65)continue
     if(ray(a.x,a.y+.92,a.z,b.x-a.x,b.y-a.y,b.z-a.z).t<.985)continue
     damage=97-44*d/a.r
    }else{
     const k=clamp(((b.x-u.x)*dx+(b.z-u.z)*dz)/(dx*dx+dz*dz||1),0,1.018)
     if(Math.hypot(u.x+dx*k-b.x,u.z+dz*k-b.z)>a.r)continue
     if(ray(start.x,start.y,start.z,b.x-u.x,b.y+1.11-start.y,b.z-u.z).t<.994)continue
     damage=109
    }
    hurt(b,damage*difficulty,u,blast?'落锚冲击':'扫港光束')
   }
  }
  if(a.life<-.21)q.warnings.splice(i,1)
 }
}
