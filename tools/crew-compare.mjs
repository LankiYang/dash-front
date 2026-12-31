// Feed two folders of exported GLBs to the same model reviewer, in the same
// idle pose. Lighting, camera, scale and viewing angles are shared per column.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {join} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const now='七职业-新增角色资产'
const roots=[process.argv[2],now].filter(Boolean)
const names=['白隼','炉岩','扳手']
const src=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const loader=new GLTFLoader()
const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
const rows=${roots.length},w=684,h=650,bar=78,gap=9
canvas.width=w*3+gap*4;canvas.height=(h+gap)*rows+gap+bar
c.fillStyle='#0c1929';c.fillRect(0,0,canvas.width,canvas.height)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.setSize(w*2,h*2)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,w/h,.016,100)
const key=new T.DirectionalLight(0xffe5c7,2.7),rim=new T.DirectionalLight(0x96dafa,3.1)
key.position.set(-3,4,3);rim.position.set(3,1.9,-2.6)
scene.add(key,rim,new T.HemisphereLight(0xfff5fb,0x8394bc,1.92))
window.take=async({who,row,source,name,profile})=>{
 const model=await loader.parseAsync(Uint8Array.from(atob(source),k=>k.charCodeAt(0)).buffer,'')
 scene.add(model.scene)
 const mixer=new T.AnimationMixer(model.scene)
 mixer.clipAction(model.animations.find(a=>a.name==='Idle')).play()
 mixer.update(.23)
 const a=(profile?[1.11,-1.14,1.05]:[.24,-.27,.31])[who],d=[1.052,1.15,1.168][who]
 const center=new T.Vector3(0,[1.668,1.687,1.537][who],.115)
 camera.position.set(d*Math.sin(a),center.y+.025,center.z+d*Math.cos(a))
 camera.lookAt(center)
 renderer.render(scene,camera)
 c.save();c.translate(gap+who*(w+gap),gap+bar+row*(h+gap))
 const g=c.createRadialGradient(w/2,h*.47,w*.1,w/2,h*.47,w*.78)
 g.addColorStop(0,'#658597');g.addColorStop(.68,'#2b4a61');g.addColorStop(1,'#183249')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 c.drawImage(renderer.domElement,0,0,w,h)
 if(!row){
  c.fillStyle='#ffe39b';c.font='bold 36px system-ui';c.fillText(name,24,-31)
  c.fillStyle='#c2deec';c.font='26px system-ui';c.fillText(['狙击手','火焰兵','工程兵'][who],131,-34)
 }
 if(rows===2){
  c.fillStyle=row?'#ffd27d':'#192e42';c.beginPath();c.roundRect(17,18,88,43,5);c.fill()
  c.fillStyle=row?'#162e47':'#c7dce7';c.textAlign='center';c.font='bold 24px system-ui';c.fillText(row?'新版':'上版',61,48)
 }
 c.restore()
 scene.remove(model.scene)
 model.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}})
}
window.save=()=>canvas.toDataURL('image/jpeg',.964).split(',')[1]
`},bundle:true,write:false})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const p=await b.newPage({offline:true})
 await p.addScriptTag({content:src.outputFiles[0].text})
 mkdirSync('qa',{recursive:true})
 for(const profile of [false,true]){
  for(let who=0;who<3;who++)for(const [row,path] of roots.entries()){
   const name=names[who],source=readFileSync(join(path,name+'-红队.glb')).toString('base64')
   await p.evaluate(obj=>window.take(obj),{row,who,source,name,profile})
  }
  writeFileSync('qa/三人'+(profile?'侧面':'面部')+(roots.length===2?'前后对照':'近照')+'.jpg',Buffer.from(await p.evaluate(()=>window.save()),'base64'))
 }
}finally{await b.close()}
