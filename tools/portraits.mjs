import {chromium} from 'playwright'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
// Render selection cards directly from the project's red-team meshes.
const source=await build({stdin:{resolveDir:process.cwd(),contents:`
import {makeFighter} from './src/actors.js'
import {T} from './src/mesh.js'
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setSize(480,360)
const camera=new T.PerspectiveCamera(26,4/3,.05,10)
const scene=new T.Scene()
const l=new T.DirectionalLight(0xffedcf,3.3),r=new T.DirectionalLight(0x8accff,3.7)
l.position.set(-2,4,3);r.position.set(1,2,-1)
scene.add(l,r,new T.HemisphereLight(0xffeeff,0x8888cf,2.12))
window.portrait=t=>{
 let f=makeFighter(0,t);scene.add(f.root)
 f.pose({x:0,y:0,z:0,yaw:[.25,.39,.4,-.38,.25,-.33,.38][t],moving:0,phase:0,carry:1,aim:0,since:3,clock:0})
 let height=[1.51,1.565,1.51,1.46,1.49,1.58,1.5][t]
 camera.position.set(t===1?.104:0,height+.04,t===1?1.92:2.24);camera.lookAt(t===1?.104:0,height,0)
 renderer.render(scene,camera)
 scene.remove(f.root)
 return renderer.domElement.toDataURL('image/webp',.911).split(',')[1]
}
`},bundle:true,write:false})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-webgl']})
try{
 const page=await b.newPage()
 await page.addScriptTag({content:source.outputFiles[0].text})
 const cards=[]
 for(let t=0;t<7;t++){
  const data=await page.evaluate(t=>window.portrait(t),t)
  cards.push('data:image/webp;base64,'+data)
 }
 writeFileSync('art/portraits.json',JSON.stringify(cards))
}finally{await b.close()}
