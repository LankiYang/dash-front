// Original layout. Express tracks and terraced depot buildings occupy the
// outer lanes. The wide return strip north of the plaza is the pickup zone.
export const mesaEdge=[[-21,-29],[21,-29],[21,29],[-21,29]]
export const inMesa=(x,z)=>Math.abs(x)<21&&Math.abs(z)<29
export const pad={x:0,z:-17.7,y:0,r:3.7}
// The map and swept body checks use exactly the same escape corridors.
export const evacuationPaths=[
 [[0,13.42],[0,pad.z]],
 ...[1,-1].map(s=>[[0,13.68],[s*12.22,13.68],[s*12.22,-13.68],[0,-13.68]]),
 ...[1,-1].map(s=>[[18.3*s,-2.57*s],[12.22*s,-2.57*s]])
]
export const runners=[[-18,-15],[18,-15],[-13.8,-22.46],[13.8,-22.46],[0,-21.55],[-18,17],[18,17],[-9.87,20.05],[9.4,19.5],[-12.8,.1],[12.8,.1]]
export const mesaLoot=[[-4.2,27.18,'heal'],[4.12,27.24,'ammo'],[-14.2,12.5,'heal'],[18.55,0,'ammo',2.4],[-3.15,2.74,'ammo'],[6.41,-7.94,'heal']]
export function mesaLayout(){
 const out=[]
 function place(tag,x,z,w,h,d,y=0,tone=0){
  out.push({tag,x,z,w,h,d,y,tone,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,top:y+h})
 }
 for(const s of [1,-1]){
  // Matching doors keep red and blue travel times equal.
  const add=(tag,x,z,w,h,d,y=0)=>place(tag,s*x,s*z,w,h,d,y,s)
  add('border',21.22,0,.55,3,58.8)
  add('border',0,29.21,42.6,4.7,.5)
  add('station',0,28.62,14.4,5.56,.47)
  add('station',0,22.71,4.84,4.27,.55)
  for(const i of [1,-1]){
   add('station',i*6.43,22.71,2.12,4.27,.54)
   add('station',i*7.21,25.72,.55,4.27,6.28)
   add('house',i*14.15,26.75,9.73,4.63,4.3)
  }
  add('lintel',0,22.71,14.58,1.27,.56,3.15)
  add('roof',0,25.65,15.66,.56,7.4,4.36)
  add('house',14.2,16.95,5.7,4.83,5.5)
  add('water',-13.5,17.46,3.17,8.3,3.17)
  add('railcar',9.58,8.48,3.16,3.08,8.3)
  add('ore',-9.58,10.18,3.18,1.93,5.82)
  add('parapet',-5.76,12.2,3.91,1.55,1.83)
  add('bale',2.51,10.44,2.61,1.28,1.46)
  add('stall',-3.68,5.77,3.15,2.25,2.39)
  add('pillar',5.46,3.04,1.38,5.86,1.38)
  add('pillar',5.46,-3.04,1.38,5.86,1.38)
  add('arch',5.46,0,1.63,1.84,5.21,3.3)
  add('bale',-14.63,4.15,2.47,1.39,1.96)
  // Tall outside promenades reached from the friendly side.
  add('loft',18.46,0,4.67,2.4,8.8)
  add('rail',16.24,1.05,.29,.92,6.11,2.4)
  for(let j=0;j<12;j++)add('step',18.49,10.15-j*.5,3.54,.2*(j+1),.5)
  add('bale',-18.5,8.66,2.8,1.68,2.02)
 }
 return out
}
