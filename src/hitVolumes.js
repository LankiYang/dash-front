// Local forward = +Z. Values are in metres, measured on the standing outfits.
// Hair, decorative goggles, hats and weapons don't expand the damage volume.
// [head centre y, head x/y/z radii, shoulder width/2, rib depth, pelvis y, hip radius]
export const builds=[
 [1.676,.19,.195,.19,.342,.241,.919,.247],
 [1.674,.181,.203,.182,.422,.314,.915,.33],
 [1.666,.164,.177,.162,.323,.207,.925,.23],
 [1.642,.155,.168,.158,.239,.175,.966,.199],
 [1.642,.146,.16,.153,.227,.168,.982,.194],
 [1.698,.158,.174,.168,.353,.252,.92,.266],
 [1.542,.163,.172,.176,.306,.242,.842,.254]
]
// Build the torso once. Translate the upper volumes with the stride, and
// follow the head offset when a rifle is shouldered. Independent of draw FPS.
const volumes=builds.map(([y,rx,ry,rz,chest,depth,hip,waist])=>{
 const shoulder=y-ry-.143
 return [[y,rx,ry,rz],[shoulder,chest,.177,depth],
  [hip+.19,chest*.85,shoulder-hip-.083,depth],[hip-.122,waist,.304,waist*.89],
  [hip*.38,waist*.92,hip*.39,waist*.81]]
})
export function hitVolume(a,d,b,r,limit){
 const role=b.scrapper?0:b.type,parts=volumes[role],theta=b.yaw+(b.i===0?Math.PI:0)
 const c=Math.cos(theta),s=Math.sin(theta)
 const x0=a.x-b.x,z0=a.z-b.z,x=x0*c-z0*s,z=z0*c+x0*s
 const dx=d.x*c-d.z*s,dz=d.z*c+d.x*s
 const run=b.moving||0,rest=b.carry??1
 const sway=run*Math.sin(b.phase||0)*.023
 const down=run*(.042-.029*Math.cos((b.phase||0)*2))+(b.onFloor===false?.044:0)
 const hx=role===1?.13*rest-.022:role===4?-.066+.044*rest:role===2?-.043+.038*rest:-.012
 const hz=role===1?.051-.046*rest:role===0||role===5?.088:.055
 let result=null
 for(let j=0;j<parts.length;j++){
  const [h,w,yRadius,depth]=parts[j]
  const up=j<3,rx=1/(w+r),ry=1/(yRadius+r),rz=1/(depth+r)
  const vx=dx*rx,vy=d.y*ry,vz=dz*rz
  const X=(x-(up?sway:0)-(j===0?hx:0))*rx
  const Y=(a.y-b.y-h+(up?down:0))*ry
  const Z=(z-(j===0?hz+.085*run:j===1?.037*run:0))*rz
  const len=vx*vx+vy*vy+vz*vz,offset=X*X+Y*Y+Z*Z-1
  const q=X*vx+Y*vy+Z*vz,k=q*q-offset*len
  if(k<0||!len)continue
  const t=offset<0?0:(-q-Math.sqrt(k))/len
  if(t>=0&&t<limit){limit=t;result={t,head:j===0}}
 }
 return result
}
