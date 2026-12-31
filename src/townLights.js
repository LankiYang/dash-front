import {T,group,box,PI,rng,canvas,batch,put} from './mesh.js'
export function townLights(scene,sky){
 const lights=group(scene),windows=group(lights),dice=rng(278)
 const clouds=sky.children.slice()
 const sprite=canvas(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [k,value] of [[0,1],[.12,.57],[.48,.21],[1,0]])g.addColorStop(k,'rgba(255,241,197,'+value+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const material=(color,opacity)=>({depthWrite:false,map:sprite,transparent:true,blending:T.AdditiveBlending,color,opacity})
 const halos=new T.SpriteMaterial(material(0xffb951,.7)),pools=new T.MeshBasicMaterial(material(0xffb44e,.59))
 const nodes=[]
 const stars=[]
 for(let i=0;i<1280;i++){
  const u=dice()*PI*2,y=dice()*.96+.04,r=Math.sqrt(1-y*y)
  stars.push(83*r*Math.sin(u),83*y,83*r*Math.cos(u))
 }
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(stars,3))
 const nightSky=new T.Points(dust,new T.PointsMaterial({size:.145,color:0xcdeaff,transparent:true,opacity:.84,depthWrite:false,fog:false}))
 sky.add(nightSky)
 function lamp(x,z){
  const sprite=new T.Sprite(halos);sprite.position.set(x,3.65,z);sprite.scale.set(3,3,1);lights.add(sprite)
  const pool=put(lights,new T.PlaneGeometry(9,9),pools,x,.018,z)
  pool.rotation.x=-PI/2
 }
 function window(a,w,h){
  if(dice()>.53)return
  nodes.push([a,w,h,dice()>.47?0xffc26a:0xffe3a2])
 }
 function finish(){
  for(let [a,w,h,color] of nodes){
   a.updateWorldMatrix(true,false)
   const n=group(windows)
   a.matrixWorld.decompose(n.position,n.quaternion,n.scale)
   for(let x of [-1,1])for(let y of [-1,0,1])
    box(n,color,x*w*.264,y*h*.342,.12,.426*w,.278*h,.007)
  }
  batch(windows)
  windows.children[0].material=new T.MeshBasicMaterial({vertexColors:true})
  const fountain=new T.PointLight(0x3ffaff,11,6,1.76);fountain.position.set(0,2.33,0);lights.add(fountain)
  nodes.length=0
  set(false)
 }
 function set(value){
  nightSky.visible=lights.visible=value
  sky.material.uniforms.night.value=+value
  for(const c of clouds)c.material.color.set(value?0x424374:0xffffff)
 }
 return {lamp,window,finish,set}
}
