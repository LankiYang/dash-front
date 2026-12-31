// Landmarks on the orthographic render of the supplied farm, 768 px across
// for 78 metres. Both tracks have the same geometry rotated by half a turn.
// Moving by cumulative arc length avoids speeding through bends.
export function tracks(physics){
 const rail=[]
 function push(px,pz){
  const x=(px-384)*78/768,z=(pz-512)*78/768
  const last=rail.at(-1)
  const length=last?last.length+Math.hypot(last.x-x,last.z-z):0
  rail.push({x,z,length})
 }
 function arc(x,z,r,from,to){
  for(let i=0;i<=32;i++){
   const angle=(from+(to-from)*i/32)*Math.PI/2
   push(x+r*Math.cos(angle),z+r*Math.sin(angle))
  }
 }
 push(580,646)
 arc(601,616,30,1,0)
 arc(579,553,52,0,-1)
 arc(296,456,45,1,2)
 push(251,349)
 const length=rail.at(-1).length
 return [1,-1].map((sign,team)=>{
  const nodes=rail.map(p=>({...p,x:p.x*sign,z:p.z*sign}))
  function sample(s,out={}){
   const u=Math.min(length,Math.max(0,s))
   let a=0,b=nodes.length-1
   while(a+1<b){const i=(a+b)>>1;if(nodes[i].length<u)a=i;else b=i}
   const p=nodes[a],q=nodes[b],k=(u-p.length)/(q.length-p.length)
   out.x=p.x+(q.x-p.x)*k;out.z=p.z+(q.z-p.z)*k
   out.y=physics.ground(out.x,out.z,2.7)
   out.yaw=Math.atan2(q.x-p.x,q.z-p.z)
   return out
  }
  return {team,nodes,length,sample,ground:physics.ground}
 })
}

export const escortRadius=3.24
export function cartStart(paths){
 return paths.map(path=>path.sample(0,{
  path,team:path.team,position:0,speed:0,progress:0,
  crew:0,blocked:false,withPlayer:false,timer:0,stage:0,finish:path.sample(path.length)
 }))
}
// A shared clock updates both carts before checking who has crossed the line.
// A pushing player can receive support through a close encounter, but never
// through a wall, above the barn ceiling, from a dead body or from the depot.
export function convoyTick(s,dt,visible,note){
 for(const cart of s.carts){
  const crew=[]
  cart.withPlayer=cart.blocked=false
  for(const b of s.fighters){
   if(b.dead||b.inBase||Math.abs(b.y-cart.y)>1.65||Math.hypot(b.x-cart.x,b.z-cart.z)>escortRadius||!visible(b,cart))continue
   if(b.team!==cart.team){cart.blocked=true;continue}
   crew.push(b);if(!b.i)cart.withPlayer=true
  }
  cart.crew=crew.length
  const speed=cart.blocked?0:[0,.94,1.29,1.53][Math.min(3,cart.crew)]
  cart.speed=speed
  cart.position=Math.min(cart.path.length,cart.position+speed*dt)
  cart.progress=cart.position/cart.path.length
  cart.path.sample(cart.position,cart)
  const stage=Math.floor(cart.progress*4)
  if(stage!==cart.stage&&stage<4)note((cart.team?'蓝':'红')+'车已达 '+(stage*25)+'%',1.7)
  cart.stage=stage
  cart.timer+=dt
  if(cart.timer>=1-1e-8){
   cart.timer-=1
   for(const b of crew){
    b.hp=Math.min(b.max,b.hp+7)
    if(!b.i){
     const stock=b.gear.stock
     b.backup=b.backup.map((v,i)=>Math.min(stock[i],v+Math.ceil(stock[i]*.055)))
    }
    if(speed){b.pushTime++;b.points+=8}
   }
  }
 }
 return s.carts.some(c=>c.progress===1)
}
export function convoyWinner(s){
 const [a,b]=s.carts
 if(Math.abs(a.position-b.position)>.00001)return a.position>b.position?0:1
 if(a.progress===1)return -1
 let score=0
 for(const f of s.fighters)score+=(f.team?-1:1)*(f.points-f.beforeRound)
 return score>0?0:score<0?1:-1
}
export function assignment(b,s){
 const home=s.carts[b.team],enemy=s.carts[1-b.team]
 // Two dedicated interceptors. One of them returns when the escort is thin.
 const job=b.i%5
 if(b.orderUntil>s.elapsed)return s.carts[b.orderCart]
 const intercept=job===2||job===4&&(home.crew>=2||enemy.progress>.8)
 return intercept?enemy:home
}
