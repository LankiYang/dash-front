import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
// Render the same procedural models, downsample for the gallery sheet.
const src=await build({stdin:{resolveDir:process.cwd(),contents:`
import {T} from './src/mesh.js'
import {makeFighter} from './src/actors.js'
import {kits,roles} from './src/loadout.js'
const out=document.createElement('canvas')
out.width=2160;out.height=1170
const ctx=out.getContext('2d'),scene=new T.Scene()
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.setSize(1680,2340)
const a=new T.DirectionalLight(0xffecd7,2.75),b=new T.DirectionalLight(0xb5dfff,4.05)
a.position.set(-3.4,4.2,4);b.position.set(2.7,2.1,-3.3)
scene.add(a,b,new T.HemisphereLight(0xffecfa,0x91acbc,1.76))
const title=(text,x,y,sz,tone,weight='800')=>{
 ctx.fillStyle=tone
 ctx.font=weight+' '+sz+'px system-ui,"PingFang SC",sans-serif'
 ctx.fillText(text,x,y)
}
const actors=[4,5,6].map(i=>makeFighter(0,i))
for(let j=0;j<3;j++){
 const x=720*j
 ctx.save();ctx.translate(x,0)
 ctx.beginPath();ctx.rect(0,0,720,1170);ctx.clip()
 const g=ctx.createRadialGradient(385,395,26,360,480,810)
 g.addColorStop(0,['#97dae7','#f4bb76','#8eddd1'][j])
 g.addColorStop(.69,['#285271','#87412c','#225556'][j])
 g.addColorStop(1,'#091a2b');ctx.fillStyle=g;ctx.fillRect(0,0,720,1170)
 ctx.save();ctx.transform(1,0,-.29,1,0,0)
 for(let s=-1;s<6;s++){
  ctx.fillStyle=s===1?'#f8fdff0f':'#11243611';ctx.fillRect(s*257,0,147,1170)
  ctx.fillStyle='#f7edd319';ctx.fillRect(s*257-18,0,5,1170)
 }
 title('0'+(j+5),89,405,418,'#f3fbff2e','1000')
 ctx.restore()
 const hero=actors[j],height=[1.405,1.39,1.428][j],y=[1.397,1.42,1.292][j],w=height*840/1170
 const camera=new T.OrthographicCamera(-w/2,w/2,height/2,-height/2,.02,30)
 camera.position.set(0,y+.21,5);camera.lookAt(0,y,0)
 scene.add(hero.root)
 hero.pose({x:[-.063,.01,.01][j],y:0,z:0,carry:[.92,.7,.85][j],aim:-.04,yaw:[.37,-.27,-.48][j],clock:.18,phase:0,moving:0,since:4})
 renderer.render(scene,camera)
 ctx.drawImage(renderer.domElement,-60,0,840,1170)
 scene.remove(hero.root)
 const shade=ctx.createLinearGradient(0,742,0,1170)
 shade.addColorStop(0,'#07162700');shade.addColorStop(.67,'#071627ea');shade.addColorStop(1,'#061525')
 ctx.fillStyle=shade;ctx.fillRect(0,742,720,428)
 ctx.fillStyle='#ffe08d';ctx.fillRect(53,951,6,64)
 title(['白隼','炉岩','扳手'][j],79,1016,82,'#fff2d9','900')
 title(roles[j+4],274,1011,37,'#ffe290')
 title(kits[j+4].name+'    /    '+['开镜蓄力','气浪击退','部署补给'][j],56,1095,34,'#daedff','580')
 ctx.fillStyle='#0a182d7a';ctx.fillRect(0,0,3,1170)
 ctx.restore()
}
window.poster=out.toDataURL('image/jpeg',.96).split(',')[1]
// Reframe the same game meshes on the head joint. The two impact shots
// use the same elapsed time as the interactive viewer's check at 28%.
const views=[
 ['持枪待机',{carry:1}],['举枪瞄准',{carry:0}],
 ['正面受击',{carry:1,hurtAge:.094,hurtSide:1}],
 ['背面受击',{carry:1,hurtAge:.094,hurtBack:true,hurtSide:-1}]
]
const tile=394,step=402,left=174,top=92
renderer.setSize(tile*2,tile*2)
out.width=left+4*step;out.height=top+3*step
ctx.fillStyle='#0b192c';ctx.fillRect(0,0,out.width,out.height)
title('面部动作',26,58,26,'#ffcd6b')
const camera=new T.OrthographicCamera(-.212,.212,.212,-.212,.025,10)
for(let j=0;j<3;j++){
 const hero=actors[j],y=top+j*step
 title(['白隼','炉岩','扳手'][j],24,y+198,46,'#fff2d9')
 title(roles[j+4],28,y+244,26,'#ffce6c')
 scene.add(hero.root)
 for(const [i,[name,pose]] of views.entries()){
  const x=left+i*step
  if(!j)title(name,x+126,58,33,'#f7f2de')
  const g=ctx.createRadialGradient(x+192,y+122,30,x+194,y+185,323)
  g.addColorStop(0,'#7396ae');g.addColorStop(1,'#1f3951')
  ctx.fillStyle=g;ctx.fillRect(x,y,tile,tile)
  hero.pose({clock:.24,since:3,...pose})
  const focus=hero.root.getObjectByName('head').localToWorld(new T.Vector3(0,.029,.021))
  const turn=j===0&&i===1?.39:.093
  camera.position.set(focus.x+Math.sin(turn)*4,focus.y+.036,focus.z+Math.cos(turn)*4)
  camera.lookAt(focus);renderer.render(scene,camera)
  ctx.drawImage(renderer.domElement,x,y,tile,tile)
 }
 scene.remove(hero.root)
}
window.faces=out.toDataURL('image/jpeg',.96).split(',')[1]
`},bundle:true,write:false})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const p=await b.newPage({offline:true})
 await p.addScriptTag({content:src.outputFiles[0].text})
 const jpeg=Buffer.from(await p.evaluate(()=>window.poster),'base64')
 mkdirSync('qa',{recursive:true})
 writeFileSync('qa/白隼炉岩扳手.jpg',jpeg)
 mkdirSync('七职业-新增角色资产',{recursive:true})
 writeFileSync('七职业-新增角色资产/三人面部动作.jpg',Buffer.from(await p.evaluate(()=>window.faces),'base64'))
}finally{await b.close()}
