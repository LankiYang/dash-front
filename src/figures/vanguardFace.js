// Sculpt in local millimetres. The packed head retains a single draw call.
// Profile rows give height, temple width, front, ear plane and back of skull.
import {T,PI,tau,group,ball,sides,mirror,sweep} from './sculpt.js'
import {put,clamp,mix} from '../mesh.js'
import {flinchAt} from '../actionTracks.js'
const C=c=>new T.Color(c),bell=x=>Math.exp(-x*x)
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b),arch=x=>Math.max(0,Math.sin(x*PI))
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
function profile(rows,y){
 let i=0
 while(i<rows.length-2&&y>rows[i+1][0])i++
 const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(i+2,rows.length-1)]
 const h=c[0]-b[0],u=clamp((y-b[0])/h,0,1),v=1-u
 return b.map((p,k)=>mix(p,c[k],u*u*(3-2*u))+h*u*v*(v*(c[k]-a[k])/(c[0]-a[0])-u*(d[k]-p)/(d[0]-b[0])))
}
export function clothPanel(p,n,m,point,wrap=false,flip=false){
 const vertices=[],dye=[],index=[],stride=wrap?n:n+1
 for(let j=0;j<=m;j++)for(let i=0;i<stride;i++){
  const [x,y,z,c]=point(i/n,j/m)
  const color=c.isColor?c:C(c)
  vertices.push(x,y,z);dye.push(color.r,color.g,color.b)
  if(!j||(!wrap&&i===n))continue
  const a=j*stride+i,b=j*stride+(i+1)%stride
  if(flip)index.push(a-stride,a,b-stride,b-stride,a,b)
  else index.push(a-stride,b-stride,a,b-stride,b,a)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('dye',new T.Float32BufferAttribute(dye,3))
 g.setIndex(index);g.computeVertexNormals()
 return put(p,g,0x996677,0,0,0)
}

// Each sculpted lock has a cut edge, a wide sheen and narrow root-to-tip streaks.
export function lock(o,base,highlight,points,guide=[0,0,1],fine=false){
 const n=fine?18:10
 const me=sweep(o,base,points.map(([x,y,z,w,h=w])=>[x,y,z,w,h]),n,fine?5:3,guide)
 const g=me.geometry,rows=g.attributes.position.count/n,dye=[]
 for(let j=0;j<rows;j++){
  const u=j/(rows-1)
  for(let i=0;i<n;i++){
   const a=tau*i/n,f=Math.cos(a+.13*Math.sin(u*5))
   const gloss=bell((u-.48+.088*f)/.11),edge=.45+.55*arch(u)**.44
   const strand=bell((f-.31)/.1)+.61*bell((f+.42)/.12)
   const color=C(base).lerp(C(highlight),edge*(.17*gloss+.21*strand+.21*strand*gloss))
   color.multiplyScalar(edge*(1.01-.32*f*f+.09*Math.sin(a*5)))
   dye.push(color.r,color.g,color.b)
  }
 }
 g.setAttribute('dye',new T.Float32BufferAttribute(dye,3))
 return me
}

const motion=new Map()
export function portrait(parent,spec){
 const o=group(parent);o.scale.setScalar(.001)
 const {role,skull,ridge,skin,hair,socket,eye,lip,iris}=spec
 const nurse=role===3,rescue=role===0
 const [inner,outer,base,slope,top,lower,radius,center]=eye
 const [width,height,lift,tilt]=lip
 const seam=x=>height+lift*(x/width)**2+tilt*x/width+(nurse?1.35:rescue?.28:.71)*bell((Math.abs(x)-10)/6.9)
 const face=group(o)
 function skinZ(x,y,b=profile(skull,y),tint=false){
  const X=Math.abs(x),u=Math.min(1,X/b[1]),f=Math.sqrt(1-u**spec.shape)
  const spot=(cx,cy,w,h)=>bell((X-cx)/w)*bell((y-cy)/h)
  const nose=profile(ridge,y),tip=nose[1]*bell(X/nose[2])
  const [nx,ny,nw,nh]=spec.wing,ala=spot(nx,ny,nw,nh)
  const bridge=tip+ala*(nurse?5.6:rescue?13.4:8.61)-spot(nx*.71,ny-4,5,3.7)*2.6-spot(nx+nw,ny,4,8)*2
  const orbit=spot(center+2,base+3,32,17),brow=spot(center,base+25+.12*X,39,13)
  const cheek=spot(center+19,base-22+.24*(X-center-19),34,24)
  const socketEdge=spot(center+24,base-6,24,8)
  const mid=spot(center+32,base-53,18,18),chin=height-(nurse?31:rescue?48:42)
  const mouth=bell(X/(width*.96)),dy=y-seam(x)
  const lips=mouth*(5.2*bell(dy/21)+2*bell((dy-5)/5)+3*bell((dy+6)/6)-1.35*bell(dy/2))
  const philtrum=spot(0,height+15,4.9,10)*-1.96+spot(6,height+15,4,10)*1.1
  const jaw=spot(0,chin,33,17)*5.2-spot(0,height-17,22,6)*3.2-(rescue?spot(0,chin-4,6,7)*3.1:0)
  const crease=spot(width,seam(x),7,5)
  const nasolabial=spot(nx+7+.54*(ny-y),ny-11,4,15)
  const relief=bridge+brow*(nurse?3.2:6.5)-orbit*(nurse?6.2:rescue?8.6:6.9)+cheek*(nurse?5.2:rescue?6.9:5.5)-mid*(nurse?1:rescue?3.6:4.9)
    +lips+philtrum+jaw-3.4*crease-(rescue?2.1:.62)*nasolabial
  const z=b[3]+(b[2]-b[3]+relief)*f
  if(!tint)return z
  const paint=C(skin)
  paint.lerp(C(0xb65c49),.44*u**4)
   .lerp(C(0xf56660),(nurse?.42:.32)*cheek+.36*spot(0,ny+5,21,15))
   .lerp(C(0xffdfb6),.32*spot(0,base+41,47,37)+.35*spot(1,ny+8,10,6)+.3*spot(center+8,base-19,26,7))
   .lerp(C(0x9c3d3a),.34*spot(0,ny-5,21,6)+.16*nasolabial+.32*crease)
   .lerp(C(socket),.57*orbit+.15*socketEdge)
   .lerp(C(0xb14d48),.37*spot(0,height-18,19,5))
   .lerp(C(nurse?0xd04660:0xa1493d),.54*mouth*bell(dy/8))
  if(rescue){
   const beard=smooth(-y,56+20*bell(X/63),94+14*bell(X/64))*(1-.78*bell(dy/15)*mouth)
   paint.lerp(C(0x523949),beard*(.58+.035*Math.sin(Math.sin(x*4.7+y*3.31)*61.4)))
  }
  paint.multiplyScalar(1-.17*smooth(y,base+45,base+73)-.16*smooth(-y,-chin,-skull[0][0]))
  return [z,paint]
 }
 const y0=skull[0][0],span=skull.at(-1)[0]-y0
 clothPanel(face,116,89,(u,t)=>{
  const y=y0+span*(.72*t+.28*t*t),b=profile(skull,y)
  const angle=(2*u-1)*PI-.54*Math.sin((2*u-1)*PI),x=b[1]*Math.sin(angle)
  if(Math.cos(angle)<0)return [x,y,b[3]+Math.cos(angle)*(b[3]-b[4]),0xb96c56]
  return [x,y,...skinZ(x,y,b,true)]
 },true)
 // The mouth follows the cheek surface, including its asymmetric dimples.
 for(const s of sides){
  clothPanel(face,42,7,(u,t)=>{
   const x=(u*2-1)*width,a=arch(u)**.78
   const h=s===1?(nurse?5.9:rescue?3.4:4.1)+2.2*bell((Math.abs(x)-10)/9):nurse?8.7:7.4
   const y=seam(x)+s*a*(.48+h*t)
   const dye=s>0?C(nurse?0xa51d44:0x8e362e).lerp(C(nurse?0xff657b:0xe1875a),.8*t):
    C(nurse?0xd23154:0xb95d4e).lerp(C(nurse?0xff948c:rescue?0xe9986b:0xf59e78),arch(t)*.8)
   dye.lerp(C(skin),.57*t**4)
   if(s===-1)dye.lerp(C(0xffddc6),(nurse?.56:.27)*bell((x+6)/10)*bell((t-.42)/.17))
   return [x,y,skinZ(x,y)+.65+a*(.47+arch(t)*(nurse?1.9:1.42)),dye]
  },false,s<0)
 }
 sweep(face,nurse?0x751532:0x56222a,path(38,u=>{
  const x=(2*u-1)*(width+1.3),y=seam(x)
  return [x,y,skinZ(x,y)+1.06,.2+1.71*arch(u)**.63,1.22]
 }),7)
 for(const s of sides){
  const a=mirror(face,s)
  const [nx,ny]=spec.wing
  sweep(a,0x8f3930,path(12,u=>{
   const x=nx*(.37+.74*u),y=ny-3.75+1.54*arch(u)+.61*u
   return [x,y,skinZ(x,y)+.64,.14+arch(u)**.71*(nurse?1.29:1.78),1]
  }),6)
  if(nurse){
   for(const [i,[dx,dy,r]] of [[4,-24,1.3],[12,-19,1.03],[18,-26,.82],[26,-21,1.22],[11,-29,.83],[21,-17,.73]].entries()){
    const x=center+dx+s*Math.sin(i*9.1)*3,y=base+dy+s*Math.sin(i*3.7)*2.7
    ball(a,0xd68066,x,y,skinZ(x,y)+.34,r,r,.79,6)
   }
  }
  // A painted bevel along each brow runs to a tapered outer end.
  clothPanel(a,36,7,(u,t)=>{
   const [x,m,w]=spec.brow(u,s),y=m+w*(t*2-1)
   const pigment=C(hair).lerp(C(spec.browLight),.16+.49*t**3+.12*Math.cos(29*u+t*5))
   return [x,y,skinZ(x,y)+.84+(nurse?1.9:3.4)*arch(t)**.79*arch(u)**.39,pigment]
  })
 }
 // Lens coordinates are shared by the iris, margins, lashes and blink targets.
 // This gives a curved corner in profile, with no exposed eyeball at the temple.
 const lens=(u,v)=>{
  const x=mix(inner,outer,u),a=arch(u)**.79,h=mix(-lower,top,v)
  const y=base+slope*u+a*h*(1+.13*Math.cos(PI*u))
  const depth=profile(skull,y),f=Math.sqrt(1-(x/depth[1])**spec.shape)
  const z=depth[3]+(depth[2]-depth[3])*f+(nurse?7.8:7.5)*a+.54+2.06*a-4.1*a*(2*v-1)**2
  return [x,y,z]
 }
 const irisY=base+slope*.53+(nurse?1.1:.51)
 for(const side of sides){
  const a=mirror(face,side)
  clothPanel(a,58,27,(u,v)=>{
   const [x,y,z]=lens(u,v),dx=x-center,dy=y-irisY,r=Math.hypot(dx,dy)/radius
   const theta=Math.atan2(dy,dx)
   const color=C(iris[0]).lerp(C(iris[1]),smooth(-dy/radius,-.1,.83))
   color.multiplyScalar(.93+.13*Math.sin(36*theta+r*9)+.075*Math.sin(19*theta-r*5))
    .lerp(C(0x132238),smooth(r,.77,.97))
    .lerp(C(0x090e20),1-smooth(r,.44,.54))
    .lerp(C(0x5873ae),.47*bell((dy/radius-.38)/.22)*bell(dx/10))
   const sclera=C(0xfffaf0).lerp(C(0xba6565),.74*(1-arch(u))**2)
   color.lerp(sclera,smooth(r,.976,1.052)).multiplyScalar(1-.38*v**5)
   return [x,y,z,color]
  })
  for(const [dx,dy,r] of [[-4.9,5.3,2.96],[5.3,-4.5,1.27],[-7.87,.61,.95]]){
   const x=center+dx*side,u=(x-inner)/(outer-inner)
   const low=lens(u,0)[1],v=(irisY+dy-low)/(lens(u,1)[1]-low)
   const [,y,z]=lens(u,v)
   ball(a,0xfffefa,x,y,z+.34,r,r,r*.46,9)
  }
  for(const high of [false,true]){
   const offsets=[]
   const lid=clothPanel(a,46,12,(u,t)=>{
    const q=high?1:0,sign=high?1:-1,archU=arch(u)**.79
    const [x,y0,z0]=lens(u,q),[,yc,zc]=lens(u,high?.273:.289)
    const thickness=high?14:15
    const y=y0+sign*t*thickness*(.38+.72*archU)
    const [skinDepth,c]=skinZ(x,y,undefined,true)
    const rim=archU*(high?2.45:.69)
    const z=Math.max(skinDepth+.42,mix(z0+.68,skinDepth+.36,smooth(t,.08,1))+rim*arch(t))
    const dye=C(high?socket:0xe79f83).lerp(c,.3+.7*smooth(t,.12,1))
    if(high)dye.lerp(C(0xf8ad86),.52*arch(t)**2)
    const lash=high?(nurse?.29:.19):.076
    dye.lerp(C(high?0x321b2b:0x8f493f),(1-smooth(t,lash-.06,lash+.04))*(high?1:.84))
    const influence=1-smooth(t,.04,1)
    // Sample the covered cornea again at the closed position. The eyelid
    // must pass over the raised glints as well as the eye's painted surface.
    const dy=(yc-y0)*influence
    const bottom=lens(u,0)[1],range=lens(u,1)[1]-bottom
    const v=clamp((y+dy-bottom)/Math.max(.001,range),0,1)
    const depth=lens(u,v)[2]+archU*(2.1+2.3*arch(v))
    const dz=Math.max((zc-z0+1.72*archU)*influence,(depth-z)*(1-smooth(t,.55,.97)))
    offsets.push([dy,dz,9*archU*influence])
    return [x,y,z,dye]
   },false,!high)
   // Continue the cheek normal across the lower margin. At a grazing
   // angle a hard normal seam here otherwise reads as a second eyelid.
   if(!high){
    const {normal,position}=lid.geometry.attributes
    const n=new T.Vector3(),skinNormal=new T.Vector3()
    for(let i=0;i<position.count;i++){
     const x=position.getX(i),y=position.getY(i)
     const t=Math.floor(i/47)/12
     const dx=skinZ(x-1,y)-skinZ(x+1,y),dy=skinZ(x,y-1)-skinZ(x,y+1)
     skinNormal.set(dx,dy,2).normalize()
     n.fromBufferAttribute(normal,i).lerp(skinNormal,.91*smooth(t,.12,.95)).normalize()
     normal.setXYZ(i,n.x,n.y,n.z)
    }
   }
   lid.userData.lid=offsets
  }
  if(nurse)for(let i=0;i<3;i++){
   const u=.8+i*.072,[x,y,z]=lens(u,1)
   const lash=sweep(a,0x42192c,[[x,y+1,z+1,1.7],[x+6,y+2,z+2,1.34],[x+12,y+7+i,z+.6,.12]],6,2)
   const [,yc,zc]=lens(u,.28)
   lash.userData.lid=Array.from({length:30},(_,k)=>[yc-y-4*k/30,zc-z+1,5.4])
  }
 }
 if(!motion.has(role)){
  // Keep only the affected vertices. The order is the same as pack()'s traversal.
  const weights=[],lids=[]
  let start=0
  face.updateWorldMatrix(true,true)
  const inv=face.matrixWorld.clone().invert(),p=new T.Vector3(),mat=new T.Matrix4()
  face.traverse(mesh=>{
   if(!mesh.isMesh)return
   const pts=mesh.geometry.attributes.position
   mat.multiplyMatrices(inv,mesh.matrixWorld)
   for(let i=0;i<pts.count;i++){
    const {x,y,z}=p.fromBufferAttribute(pts,i).applyMatrix4(mat),X=Math.abs(x)
    const index=(start+i)*3
    if(mesh.userData.lid)lids.push(index,...mesh.userData.lid[i])
    if(z<30)continue
    const front=smooth(z,30,89)
    const brow=bell((X-center*.72)/42)*bell((y-base-30)/12)*front
    const jaw=smooth(-y,-height-15,-height+35)*front
    const mouth=bell((y-height)/15)*bell(X/width)*front
    const corner=bell((X-width*.85)/20)*bell((y-height-4)/13)*front
    if(brow+jaw+mouth+corner>.015)weights.push(index,brow,jaw,mouth,corner,Math.sign(x))
   }
   start+=pts.count
  })
  motion.set(role,{weights:new Float32Array(weights),lids:new Float32Array(lids),length:start*3})
 }
 return o
}

// Only the instance position stream changes. All colours, normals, indices and
// resting vertices stay shared by teammates. An idle frame uploads nothing.
export function vanguardExpression(head,role){
 const animation=motion.get(role)
 if(!animation)return
 const {lids,weights,length}=animation
 const mesh=head.children[0],base=mesh.geometry,rest=base.attributes.position.array
 const g=new T.BufferGeometry(),position=base.attributes.position.clone().setUsage(T.DynamicDrawUsage)
 g.setIndex(base.index)
 for(const [name,attribute] of Object.entries(base.attributes))g.setAttribute(name,attribute)
 g.setAttribute('position',position)
 mesh.geometry=g
 let previous=-1,oldHit=-1,oldFocus=-1,oldSide=0
 return b=>{
  const time=b.clock||0,period=3.41+role*.215
  const dt=(time+period-1.14-role*.31+(b.i||0)*.386)%period
  const blink=dt<.063?dt/.063:dt<.088?1:1-(dt-.088)/.112
  const hit=clamp(b.flinch??flinchAt(b.hurtAge),0,1)
  const focus=b.dead?0:smooth(1-(b.carry??(b.since<.36?0:1)),.012,.988)
  const close=clamp(b.blink??(b.dead?1:Math.max(smooth(blink,0,1),hit*1.025,focus*.131)),0,1)
  const side=hit?Math.sign(b.hurtSide||1):0
  const still=hit===oldHit&&focus===oldFocus&&side===oldSide
  if(close===previous&&still)return
  const pos=position.array
  if(!still)for(let j=0;j<weights.length;j+=6){
   const i=weights[j],brow=weights[j+1],jaw=weights[j+2],mouth=weights[j+3],corner=weights[j+4],sign=weights[j+5]
   const pinch=hit*(1+.23*side*sign)
   pos[i]=rest[i]+.001*(hit*(jaw*3.2*side+corner*3.61*sign)-brow*sign*(hit+focus)*1.3)
   pos[i+1]=rest[i+1]-.001*(brow*(pinch*7+focus*3.7)+jaw*hit*6.8+mouth*hit*1.8+corner*(pinch*(role===0?13.2:9.7)+focus*3.9))
   pos[i+2]=rest[i+2]+.001*(brow*(focus+hit)*1.4-jaw*hit*1.65)
  }
  for(let j=0;j<lids.length;j+=4){
   const i=lids[j]
   pos[i+1]=rest[i+1]+.001*lids[j+1]*close
   pos[i+2]=rest[i+2]+.001*close*(lids[j+2]+lids[j+3]*(1-close))
  }
  previous=close;oldHit=hit;oldFocus=focus;oldSide=side
  const start=still?lids[0]:0
  position.clearUpdateRanges();position.addUpdateRange(start,length-start);position.needsUpdate=true
 }
}
