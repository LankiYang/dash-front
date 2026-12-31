// Tailoring in the pose used for skin binding. All offsets are in metres.
// We keep the heavy receiver rigid while the suit spans adjacent joints.
import {T} from './mesh.js'
import {bindExpression,headScale} from './rivetExpression.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {drapeElbows} from './figures/rivet.js'
import {bake} from './figures/occlusion.js'

const cache=new Map()
let cavity
const smooth=T.MathUtils.smoothstep
function sew(part,g,joints,bones){
 const {position:p}=g.attributes
 const indices=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4)
 const side=part.endsWith('-1')?0:1
 const {arm,fore,hand,thigh,shin,boot,thumb,digits}=joints.sides[side]
 const {chest,pelvis,head}=joints
 const pins=new Map(bones.map((b,i)=>[b,i]))
 function bind(i,base,next=base,w=0){
  indices[i*4]=pins.get(base);indices[i*4+1]=pins.get(next)
  weights[i*4]=1-w;weights[i*4+1]=w
 }
 for(let i=0;i<p.count;i++){
  const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
  if(part==='head')bind(i,head)
  else if(part==='jacket'){
   if(y>.554&&z>-.119&&x<.122)bind(i,chest,head,.41*smooth(y,.562,.724))
   else bind(i,chest,pelvis,.79*(1-smooth(y,.036,.202)))
  }else if(part==='utility'){
   const leg=joints.sides[p.getX(i)<0?0:1].thigh
   bind(i,pelvis,leg,.69*(1-smooth(y,-.131,.002))*smooth(x,.02,.105))
  }else if(part.startsWith('sleeve')){
   if(y<-.18)bind(i,arm,fore,.57*(1-smooth(y,-.363,-.232)))
   else bind(i,arm,chest,.45*smooth(y,-.09,.093)*(1-smooth(x,.031,.147)))
  }else if(part.startsWith('glove')){
   if(y>-.135)bind(i,fore,arm,.54*smooth(y,-.105,.036))
   else bind(i,fore,hand,.29*(1-smooth(y,-.328,-.251)))
  }else if(part.startsWith('knuckles'))bind(i,hand)
  else if(part.startsWith('trousers')){
   if(y<-.245)bind(i,thigh,shin,.49*(1-smooth(y,-.455,-.326)))
   else bind(i,thigh,pelvis,.68*smooth(y,-.14,.045))
  }else if(part.startsWith('kneepad')){
   if(y<-.253)bind(i,shin,boot,.6*(1-smooth(y,-.449,-.337)))
   else bind(i,shin,thigh,.49*smooth(y,-.121,.04)*(1-.59*smooth(z,.083,.128)))
  }else if(part.startsWith('boot'))bind(i,boot,shin,.27*smooth(y,.004,.077))
  else throw Error('Unbound garment '+part)
 }
 if(part==='head')bindExpression(g,joints,pins,indices,weights)
 if(part.startsWith('knuckles')){
  for(const {start,count,digit} of g.userData.regions){
   const finger=digit<0?thumb:digits[digit]
   if(!finger)continue
   for(let i=start;i<start+count;i++){
    const reach=side?-p.getY(i):p.getX(i)
    const grip=digit<0?smooth(reach,-.029,.008):smooth(reach,-.047,-.012)
    bind(i,hand,finger,grip)
   }
  }
 }
 g.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
 g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
}
function cut(groups,joints,bones){
 drapeElbows(groups,joints)
 const meshes=groups.map(g=>g.children[0])
 // Relative depth is evaluated once. Mirrored boots and straps are separate
 // pieces, so ambient shadows must be sampled after posing the whole suit.
 if(!cavity)cavity=bake(meshes,432,193,23,.217)
 const output=[[],[]]
 for(const [n,node] of groups.entries()){
  const part=node.name.slice(8),m=meshes[n],g=m.geometry.clone(),face=part==='head'
  sew(part,g,joints,bones)
  m.geometry.userData.stitch?.(g)
  g.applyMatrix4(m.matrixWorld)
  const {dye,color}=g.attributes
  for(let i=0;i<dye.count;i++){
   const a=1-(1-cavity[n][i])*(face?.63:.91)
   dye.setXYZ(i,dye.getX(i)*a,dye.getY(i)*a,dye.getZ(i)*(.15+.85*a))
   color.copyAt(i,dye,i)
  }
  output[+face].push(g)
 }
 return output.map((a,i)=>({g:mergeGeometries(a),m:meshes.find(m=>(m.parent.name==='Foundry.head')===!!i).material}))
}
export function bindOutfit(root,j,team){
 const groups=[],bones=[]
 root.traverse(o=>{
  if(o.name.startsWith('Foundry.'))groups.push(o)
  if(o.isBone)bones.push(o)
 })
 for(const o of groups){
  const part=o.name.slice(8)
  if(part==='head')o.scale.setScalar(headScale)
  else if(part==='jacket')o.scale.set(1.116,1.012,1.092)
  else if(part==='utility')o.scale.set(1.05,1,1.047)
  else if(!part.startsWith('knuckles'))o.scale.set(1.068,1,1.065)
 }
 root.updateMatrixWorld(true)
 if(!cache.has(team))cache.set(team,cut(groups,j,bones))
 for(const o of groups)o.removeFromParent()
 const skeleton=new T.Skeleton(bones)
 for(const [i,{g,m}] of cache.get(team).entries()){
  const mesh=new T.SkinnedMesh(g,m)
  mesh.name=i?'Portrait':'Workwear'
  mesh.frustumCulled=false
  root.add(mesh);mesh.bind(skeleton)
 }
}
