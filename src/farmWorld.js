import {T,PI,group,box,cyl,ball,beam,put,batch,canvas} from './mesh.js'
import {makePickup} from './world.js'
import {sky} from './surfaces.js'
import {farmRefills} from './farmPlan.js'
import {buildFarmArt} from './farmArt.js'

// Permanent open exits. All trim stays outside the traversable aperture.
function depots(scene){
 const root=group(scene),metal=0x3a4547,cream=0xffe5ad
 for(const j of [1,-1]){
  const body=group(root,j>0?-10.236:10.227,0,j*39.963),team=j>0?0xd74932:0x1381c2
  body.rotation.y=j>0?0:PI
  for(const side of [-1,1]){
   const frame=group(body,5.097*side,0,0)
   frame.rotation.y=PI*.5*side
   box(frame,metal,0,3.81,0,3.21,.29,.34,.045)
   box(frame,team,0,3.82,0,2.99,.26,.39,.036)
   for(const e of [-1,1]){
    box(frame,metal,1.56*e,2.2,0,.105,3.09,.24,.02)
    box(frame,cream,1.56*e,2.2,0,.11,.59,.27,.012)
   }
  }
  const mast=group(body,0,5.04,-.3)
  cyl(mast,metal,0,.22,0,.22,1.17,10);cyl(mast,team,0,.16,0,.31,.29)
  const dish=group(mast,0,.74,0);dish.rotation.set(.43,-.51,0)
  cyl(dish,metal,0,0,0,.35,.46,24,1.28)
  cyl(dish,cream,0,.24,0,1.26,.06,24)
  cyl(dish,team,0,.28,0,.57,.026,24)
  for(const e of [-1,1])beam(dish,metal,[1.16*e,.28,0],[0,1.06,0],.045)
  ball(dish,team,0,1.08,0,.17)
 }
 batch(root)
 for(const j of [1,-1]){
  const mat=new T.MeshBasicMaterial({map:canvas(512,96,(c,w,h)=>{
   c.fillStyle='#0b2128';c.fillRect(0,0,w,h)
   c.fillStyle=j>0?'#f3543c':'#2498d7';c.fillRect(0,0,w,9)
   c.fillStyle='#fff5d7';c.font='900 48px "PingFang SC", sans-serif';c.textAlign='center';c.fillText(j>0?'红队出口':'蓝队出口',256,68)
   c.fillStyle='#ffc440'
   for(const i of [-1,1])for(let d=0;d<2;d++){
    const x=256+i*(142+d*39)
    const a=new Path2D('M'+x+' 24h'+i*23+'l'+i*24+' 26l'+-i*24+' 26h'+-i*23+'l'+i*24+' -26Z');c.fill(a)
   }
  })})
  put(scene,new T.PlaneGeometry(3.92,.735),mat,-10.23*j,2.23,37.32*j).rotation.y=j>0?0:PI
 }
}
export function buildFarm(scene){
 const supplies=[],skybox=sky(scene)
 const art=group(scene);art.name='金色农场'
 buildFarmArt(art)
 depots(scene)
 for(const item of farmRefills)makePickup(scene,supplies,...item)
 const lights={set(dark){
  art.userData.night?.(dark)
  skybox.visible=dark||!art.userData.sky
  if(art.userData.sky)art.userData.sky.visible=!dark
  skybox.material.uniforms.night.value=Number(dark)
  for(const cloud of skybox.children)cloud.material.color.set(dark?0x434a7e:0xffeed4)
 }}
 return {updateSky:pos=>art.userData.sky?.position.copy(pos),blocks:[],supplies,skybox,rotors:[],lights,perimeter:[]}
}
