import {T,PI,group} from './sculpt.js'
import {falconHead,falconEye,lipLine} from './falconHead.js'
import {furnaceHead,furnaceEye,smile} from './furnaceHead.js'
import {wrenchHead,wrenchEye,grin} from './wrenchHead.js'

// The head joint is placed in metres. Each sculpt uses local millimetres.
const heads=[falconHead,furnaceHead,wrenchHead]
const unit=[.00093,.00101,.001]
const smooth=T.MathUtils.smoothstep,bell=x=>Math.exp(-x*x)
export function crewHead(parent,kind,palette){
 const o=group(parent)
 o.scale.setScalar(unit[kind])
 // The skin group precedes hair, helmet, receivers and jewellery in pack().
 // Include the painted whiskers and lip edges in the same deformation field.
 const skin=heads[kind](o,palette)
 let count=0
 skin.traverse(node=>{if(node.isMesh)count+=node.geometry.attributes.position.count})
 return count
}

// Relative shapes share the topology of both uniforms. Only the two weights
// belong to an individual actor, so a hit never writes to another face.
const shapes=[]
let portrait
export function rigFace(mesh,k,count){
 const g=mesh.geometry,base=g.attributes.position,scale=unit[k]
 if(!shapes[k]){
  const aim=new T.BufferAttribute(new Float32Array(base.count*3),3)
  const hurt=new T.BufferAttribute(new Float32Array(base.count*3),3)
  aim.name='Concentrate';hurt.name='Flinch'
  const seam=[lipLine,smile,grin][k],width=[35,43,41][k],jawDrop=[5.5,9.6,7.7][k]
  for(let j=0;j<count;j++){
   const x=base.getX(j)/scale,y=base.getY(j)/scale,z=base.getZ(j)/scale
   if(z<12||y>79)continue
   const X=Math.abs(x),s=Math.sign(x),front=smooth(z,12,90)
   // Keep the corneal rim fixed. Gather the inner brows to focus and
   // lift them in opposition to the cheek when the eyes squeeze shut.
   const brow=front*smooth(y,25,35)*(1-smooth(y,48,72))*bell((X-31)/37)
   const inner=1-smooth(X,17,56)
   const cheek=front*bell((X-59)/29)*bell((y+7)/10)*(1-smooth(y,-1,5))
   const lipY=seam(Math.min(width,X)*s),dy=y-lipY
   const lips=front*bell(X/(width*1.31))*bell(dy/19)
   const corner=front*bell((X-width)/21)*bell(dy/17)
   const jaw=front*(1-smooth(dy,-10,6))*(1-smooth(X,49,101))
   const drop=lipY-seam(0)
   const focus=(k===0?1.25:k===1?.94:1.08)
   aim.setXYZ(j,
    scale*(-s*2.5*brow*inner-s*1.3*corner),
    scale*(-brow*(1.3+4.2*inner+(k===1?s*1.7:0))+cheek*1.6+1.1*lips-focus*(drop+1.6)*corner),
    scale*(1.1*brow+1.4*cheek-.9*lips))
   // A tense lip seam, clenched teeth and a lopsided grimace respectively.
   // Lower the chin with the lower lip and draw it slightly back.
   const open=smooth(dy,-3,2.5)*lips
   const pinch=k===1?-4.2:k===2?7.1:5.6
   hurt.setXYZ(j,
    scale*(-s*4*brow*inner+s*(k===0?-2:3.2)*corner+cheek*s),
    scale*(brow*(pinch*inner-5.3*(1-inner))+4.3*cheek-(drop+5.1)*corner+
     (k===0?.3:2.7)*open-jawDrop*jaw),
    scale*(1.9*brow+2.8*cheek-3*jaw+1.9*lips))
  }
  shapes[k]=[aim,hurt]
 }
 g.morphTargetsRelative=true
 g.morphAttributes.position=shapes[k]
 mesh.updateMorphTargets()
 // Keep the same portrait lighting on the moving lids as on the face.
 if(!portrait){
  portrait=mesh.material.clone()
  portrait.vertexShader='#include <morphtarget_pars_vertex>\n'+portrait.vertexShader
   .replace('#include <skinbase_vertex>','#include <morphtarget_vertex>\n   #include <skinbase_vertex>')
 }
 mesh.material=portrait
}

// The moving margins are sampled directly from each character's corneal
// curvature, including the left/right difference at the outer corners.
const templates=[]
export function eyelids(head,k){
 const face=head.children[0].morphTargetInfluences
 if(!templates[k]){
  const contour=[falconEye,furnaceEye,wrenchEye][k]
  const skin=[0xf6aa90,0xb45f40,0xd98a5a][k]
  const ink=[0x361e36,0x472124,0x5b2c24][k]
  const positions=[[],[],[]],index=[],dye=[]
  const steps=38,rows=13
  for(const s of [-1,1])for(const top of [0,1]){
   const base=positions[0].length/3
   for(let j=0;j<=rows;j++)for(let i=0;i<=steps;i++){
    const u=i/steps,v=j/rows,arch=Math.sin(u*PI)**.63
    const tone=new T.Color(skin).lerp(new T.Color(ink),top?.19*(1-v)**4+.96*v**13:.27*v**12)
    dye.push(tone.r,tone.g,tone.b)
    for(const [l,close] of [0,.51,1].entries()){
     const q=top?1-.755*v*close:.27*v*close
     const [x,y,z]=contour(u,q,s)
     // An extra 3 mm at the highlight clears the glossy cornea.
     const thick=(.85+3.32*arch)*Math.sin(q*PI)**.48
     positions[l].push(x*unit[k],(y+(top?1:-1)*arch*(.4-.9*v)*.45)*unit[k],
      (z+thick+.23+(top?.6:.28)+.37*close)*unit[k])
    }
    if(!j||!i)continue
    const a=base+j*(steps+1)+i,b=a-steps-1
    if((s<0)===!!top)index.push(b-1,b,a,a,a-1,b-1)
    else index.push(b-1,a,b,a,b-1,a-1)
   }
  }
  const g=new T.BufferGeometry()
  const attributes=positions.map(points=>new T.Float32BufferAttribute(points,3))
  g.setIndex(index)
  g.setAttribute('position',attributes[2]);g.computeVertexNormals()
  g.setAttribute('position',attributes[0]);g.setAttribute('dye',new T.Float32BufferAttribute(dye,3))
  g.setAttribute('finish',new T.BufferAttribute(new Float32Array(attributes[0].count*2),2))
  // Separate half and full targets per eye allow Falcon to sight down the
  // dominant eye while the other closes. Both still share a single draw.
  g.morphAttributes.position=[]
  g.morphTargetsRelative=true
  for(const side of [0,1])for(const level of [1,2]){
   const shape=attributes[level].clone()
   const a=shape.array,rest=attributes[0].array
   for(let j=0;j<a.length;j++)a[j]=Number(j>=a.length/2)===side?a[j]-rest[j]:0
   shape.name=(level===1?'HalfBlink':'Blink')+(side?'_L':'_R')
   g.morphAttributes.position.push(shape)
  }
  templates[k]=new T.Mesh(g,portrait)
 }
 const lid=templates[k].clone()
 lid.name='Eyelids'
 head.add(lid)
 return (b,focus,pain,shut)=>{
  face[0]=focus*(1-pain)
  face[1]=pain
  const t=b.clock||0
  const dt=(t+3.41-.92-k*.174)%3.41
  const blink=dt<.065?dt/.065:dt<.086?1:dt<.203?1-(dt-.086)/.117:0
  for(let i=0;i<2;i++){
   const sight=k===0?(i?.98:.14):k===1?.29:(i?.24:.34)
   const flinch=shut*((i?1:-1)===b.hurtSide?1:.86)
   const close=b.blink??(b.dead?1:Math.max(blink,sight*focus,flinch))
   const q=smooth(close,0,1)
   lid.morphTargetInfluences[2*i]=2*Math.min(q,1-q)
   lid.morphTargetInfluences[2*i+1]=Math.max(0,q*2-1)
  }
 }
}
