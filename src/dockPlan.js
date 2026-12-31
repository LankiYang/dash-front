// Tidal Wharf. The same dimensions drive collision, the overhead diagram
// and the artwork, so the gantry feet and both staircases stay in register.
export const dockEdge=[[-20,-29],[20,-29],[20,29],[-20,29]]
export const inDock=(x,z)=>Math.abs(x)<20&&Math.abs(z)<29
export const sites=[{name:'A',x:-12,y:0,z:0,r:3.33},{name:'B',x:12,y:0,z:0,r:3.33}]
export const dockSpots=[[0,0],[-12,0],[12,0],[-9,-12],[9,12],[-5,12],[5,-12]]
export function dockSpawn(b,initial,s){
 const side=b.team?-1:1
 let pick=null
 const index=((b.seat??b.i%5)+b.deaths)%5
 for(let i=0;i<7;i++){
  const x=side*[-4.8,-3.3,3.55,5.1,1.7,-1.6,0][i],z=side*(i===4||i===5?27.3:25.5)
  let danger=i===index?0:2
  if(!initial)for(const f of s.fighters){
   if(f===b||f.dead)continue
   const d=Math.hypot(x-f.x,z-f.z)
   danger+=Math.max(0,1.8-d)*100+(b.team===f.team?0:Math.max(0,14-d))
  }
  if(!pick||pick.danger>danger)pick={x,z,danger}
 }
 const {x,z}=pick,toX=4.1*Math.sign(x||1)
 const yaw=Math.atan2(toX-x,side*20-z)
 Object.assign(b,{x,z,y:0,yaw:b.i?yaw:yaw-Math.PI,shield:initial?1.55:2.25,leaving:false,route:b.i%5===2?1:b.i%5===4?2:0})
}
export function dockLayout(){
 const list=[]
 function add(tag,x,z,w,d,h,y=0,swatch=0){
  list.push({tag,x,z,w,d,h,y,swatch,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,top:y+h})
 }
 for(const side of [1,-1]){
  const c=(x,z,w,d,h,i)=>add('cargo',side*x,side*z,w,d,h,0,i)
  add('fence',side*20.18,0,.36,58.5,2.32)
  add('fence',0,side*29.2,40.4,.4,2.5)
  add('base',0,28.74*side,14.8,.46,5.3,0,side)
  for(const d of [-1,1]){
   add('base',7*d,25.68*side,.53,6.3,4.34,0,side)
   add('base',6.29*d,22.71*side,1.84,.43,4.37,0,side)
   add('crane',5.3*d,2.5*side,1.18,1.18,7.8)
  }
  add('base',0,22.71*side,4.95,.43,4.37,0,side)
  add('beam',0,22.71*side,14,.48,.99,3.38,side)
  add('roof',0,25.68*side,14.8,7.26,.53,4.36,side)
  c(12.8,25.85,8.16,2.87,5.16,side>0?0:1)
  c(-14.5,23.6,7.54,2.82,2.61,3)
  c(-7.25,15.92,2.92,7.87,2.72,1)
  c(4.4,14.1,7.52,2.68,2.67,side>0?0:1)
  c(8.18,8.92,2.84,6.16,2.52,2)
  c(-13.26,6.42,5.49,2.72,2.64,0)
  add('crate',side*-2.5,side*10.31,2.52,2.55,1.45)
  add('crate',side*1.95,side*6.15,1.66,1.88,1.72)
  add('crate',side*-10.8,side*17.35,2.16,2.24,1.39)
  add('crate',side*12.75,side*11.85,1.76,2.29,2.11)
  add('crate',side*-14.37,side*1.42,1.38,1.43,1.29)
  add('crate',side*2.2,side*19.33,1.43,1.45,1.55)
  add('crate',side*-7.04,side*-.02,1.43,1.75,1.88)
  add('landing',17.52*side,8.21*side,3.36,9.1,2.34)
  for(let j=0;j<10;j++)add('stairs',17.52*side,(16.58-.4*j)*side,3.36,.402,.234*(j+1))
  add('rail',17.52*side,3.78*side,3.36,.21,.7,2.34)
 }
 return list
}
