// Promotional poses rendered with the same characters, joints and kit as the game.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
const source=await build({stdin:{resolveDir:process.cwd(),contents:`
import {drawLogo} from './src/aceLogo.js'
window.emblem=()=>{
 const art=document.createElement('canvas')
 art.width=1620;art.height=616
 drawLogo(art.getContext('2d'),0,0,1620)
 return art.toDataURL('image/webp',.977).split(',')[1]
}
import {makeFighter} from './src/actors.js'
import {T} from './src/mesh.js'
const r=new T.WebGLRenderer({antialias:true,alpha:true})
r.setSize(1200,1200)
const cam=new T.PerspectiveCamera(33,1,.05,12)
const scene=new T.Scene()
function light(color,intensity,x,y,z){
 const l=new T.DirectionalLight(color,intensity)
 l.position.set(x,y,z)
 scene.add(l)
}
light(0xffecc2,3.25,-3,4,3)
light(0x91c8ff,3.7,3,1,-2)
light(0xffb16a,2.2,-3,2,-3)
scene.add(new T.HemisphereLight(0xffeeea,0x8c78be,1.87))
const actors=[]
window.picture=(t,alt=0)=>{
 let f=actors[t] ||= makeFighter(0,t)
 scene.add(f.root)
 const [yaw,carry,aim,dx,yy,d]=[
  [.36,.82,-.16,.19,1.28,2.88],
  [.49,.87,-.09,.22,1.25,3.09],
  [.54,.76,-.22,.125,1.23,2.9],
  [.48,.93,-.20,.09,1.21,2.88],
  [.44,.95,.23,.28,1.22,3.07],
  [.51,.92,-.10,.19,1.22,3.07],
  [.53,.90,-.18,.15,1.19,2.92]
 ][t]
 f.pose({x:0,y:0,z:0,yaw:alt?-.47:yaw,moving:.12,phase:1.21,carry:alt?.22:carry,aim:alt?.08:aim,since:3,clock:0})
 cam.position.set(alt?-.16:dx,yy-.21,d);cam.lookAt(alt?-.16:dx,yy,0)
 cam.rotation.z=.054
 r.render(scene,cam)
 scene.remove(f.root)
 const out=document.createElement('canvas')
 out.width=out.height=960
 const c=out.getContext('2d')
 c.translate(960,0);c.scale(-1,1)
 c.imageSmoothingQuality='high';c.drawImage(r.domElement,0,0,960,960)
 return out.toDataURL('image/webp',.949)
}
`},bundle:true,write:false})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const page=await b.newPage()
 await page.addScriptTag({content:source.outputFiles[0].text})
 const logo=await page.evaluate(()=>window.emblem())
 writeFileSync('art/charge-logo.webp',Buffer.from(logo,'base64'))
 const pics=[]
 const test=process.argv.includes('--test')
 for(let k=0;k<(test?14:7);k++)pics.push(await page.evaluate(k=>window.picture(k%7,k>=7),k))
 if(!test)writeFileSync('art/aces.json',JSON.stringify(pics))
 else{
  const p=await page.evaluate(async pics=>{
   const out=document.createElement('canvas')
   out.width=1400;out.height=400;const c=out.getContext('2d')
   c.fillStyle='#2e93bc';c.fillRect(0,0,1400,400)
   for(const [i,data] of pics.entries()){
    const im=new Image();im.src=data;await im.decode();c.drawImage(im,i%7*200,i>=7?200:0,200,200)
   }
   return out.toDataURL().split(',')[1]
  },pics)
  writeFileSync('.review/ace/poses.png',Buffer.from(p,'base64'))
 }
}finally{await b.close()}
