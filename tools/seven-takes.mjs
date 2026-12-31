// Studio lighting and cameras for the motion review. Everything on screen
// comes from makeFighter, including the live hand constraints and facial rig.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const film=process.argv.includes('--movie')
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
import {makeFighter} from './src/actors.js'
import {T,clamp} from './src/mesh.js'
import {roles,kits} from './src/loadout.js'
import {drawLogo} from './src/aceLogo.js'
import {flinchAt} from './src/actionTracks.js'
import {step} from './src/easing.js'
const render=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
render.setSize(960,960)
const cam=new T.PerspectiveCamera(25,1,.02,40),scene=new T.Scene()
const key=new T.DirectionalLight(0xffedd7,2.78),rim=new T.DirectionalLight(0x9ed9ff,3.24)
key.position.set(-2.5,4,3.3);rim.position.set(2.7,1.8,-2.7)
scene.add(key,rim,new T.HemisphereLight(0xfff4f6,0xa4b7d1,1.89))
function board(w,h){
 const node=document.createElement('canvas');node.width=w;node.height=h
 const c=node.getContext('2d');c.imageSmoothingQuality='high';return c
}
const sheet=board(1600,924),out=board(1440,810),actors=[]
const headY=[1.652,1.658,1.649,1.622,1.631,1.684,1.54]
const angles=[.33,.27,-.34,.23,.28,-.23,.29]
const label=(c,text,x,y,size,color,display=false)=>{
 c.font=display?size+'px ChargeWings, sans-serif':'bold '+size+'px "PingFang SC",sans-serif'
 c.fillStyle=color;c.fillText(text,x,y)
}
function frame(c,x,y,w,h,blue){
 const g=c.createRadialGradient(x+w*.5,y+h*.43,0,x+w*.5,y+h*.52,w*.82)
 g.addColorStop(0,blue?'#4e91ad':'#a35c49');g.addColorStop(1,'#0c1a30')
 c.fillStyle=g;c.fillRect(x,y,w,h)
 c.save()
 c.beginPath();c.rect(x,y,w,h);c.clip()
 c.strokeStyle='#d4fcff0d';c.lineWidth=2
 for(let j=0;j<w+h;j+=28){
  c.beginPath();c.moveTo(j+x,y);c.lineTo(j+x-h,y+h);c.stroke()
 }
 c.translate(x+w/2,y+h/2)
 for(const rad of [.39,.4,.51]){
  c.beginPath();c.arc(0,0,w*rad,0,Math.PI*2);c.strokeStyle='#dbf5ff21';c.stroke()
 }
 c.restore()
}
function draw(i,team,c,x,y,w,b,close,angle){
 const a=actors[i+team*10]??=makeFighter(team,i)
 scene.add(a.root);a.pose({x:0,y:0,z:0,yaw:angle,phase:0,aim:0,since:4,carry:1,clock:0,moving:0,...b})
 const yy=close?headY[i]:.931
 const target=a.root.getObjectByName(i===1?'Look':'head').getWorldPosition(new T.Vector3())
 const xx=close?target.x:.09
 const distance=close?[1.61,1.6,1.67,1.66,1.5,1.58,1.52][i]:5.94
 cam.position.set(xx,yy+(close?.018:.29),distance)
 cam.lookAt(xx,yy,0)
 render.render(scene,cam);c.drawImage(render.domElement,x,y,w,w);scene.remove(a.root)
}
function square(){
 frame(sheet,0,0,400,462,true);drawLogo(sheet,34,108,332)
 label(sheet,'七职业  /  面部特写',54,299,30,'#fff1ba')
 label(sheet,'角 色 鉴 赏     ×     0 7',56,343,19,'#bcdcf1')
 for(let i=0;i<7;i++){
  const n=i+1,x=n%4*400,y=Math.floor(n/4)*462,team=(n+Math.floor(n/4))%2
  sheet.save();sheet.beginPath();sheet.rect(x,y,400,462);sheet.clip()
  frame(sheet,x,y,400,462,team)
  draw(i,team,sheet,x-30,y-18,460,{},true,angles[i])
  const shade=sheet.createLinearGradient(x,y+313,x,y+462)
  shade.addColorStop(0,'#07132200');shade.addColorStop(1,'#071322fa')
  sheet.fillStyle=shade;sheet.fillRect(x,y+313,400,149)
  label(sheet,'0'+n,x+23,y+433,24,'#ffca67')
  label(sheet,roles[i],x+74,y+435,36,'#fff7dc',true)
  sheet.fillStyle='#0e2135';sheet.fillRect(x,y,400,3);sheet.fillRect(x,y,3,462);sheet.restore()
 }
 return sheet.canvas.toDataURL('image/jpeg',.958).split(',')[1]
}
function movie(i,t){
 const load=clamp((t-1.26)/kits[i].reload,0,1),swap=load>0&&load<1
 const interval=[.53,.076,.116,.64,1.12,.075,.147][i]
 const age=t>=3.57?t-3.57:Infinity
 const since=t<.59?4:(t-.59)-Math.min(Math.floor((t-.59)/interval),Math.floor(.378/interval))*interval
 const b={carry:1-step(t,.05,.51),clock:t,phase:t*8.5,since,moving:1-step(t,0,.49),
  hurtSide:1,hurtAge:age,hurtBack:false,flinch:flinchAt(age),reloadProgress:swap?load:0,loading:swap?load:0,reload:swap?(1-load)*kits[i].reload:0,
  duration:kits[i].reload,spin:step(t,0,.51)*(1-step(t,1,1.46)),angle:Math.min(t,1.36)*22.8}
 frame(out,0,0,720,810,false);frame(out,720,0,720,810,true)
 out.save();out.beginPath();out.rect(0,0,720,810);out.clip()
 draw(i,0,out,-40,3,800,{...b,loading:0,reload:0,reloadProgress:0,moving:0,carry:1,aim:.04,since:3},true,.28*Math.cos(t*1.23))
 out.restore()
 out.save();out.beginPath();out.rect(720,0,720,810);out.clip()
 const g=out.createRadialGradient(1080,668,0,1080,668,200)
 g.addColorStop(0,'#041225d9');g.addColorStop(1,'#08252600')
 out.save();out.translate(1080,668);out.scale(1,.16);out.translate(-1080,-668)
 out.fillStyle=g;out.fillRect(880,518,400,400);out.restore()
 draw(i,1,out,706,8,748,b,false,-.66+.26*Math.cos(t*1.62))
 out.restore()
 out.fillStyle='#091d32';out.fillRect(717,0,6,810)
 out.fillStyle='#0b172be8';out.fillRect(0,700,1440,110)
 out.fillStyle='#f8c45e';out.fillRect(0,802,1440*((i+t/4)/7),8)
 drawLogo(out,22,17,164)
 label(out,'0'+(i+1)+'    /    07',550,59,24,'#ffe4ac')
 label(out,'0'+(i+1),38,767,34,'#ffcb63')
 label(out,roles[i],112,772,51,'#fff6d6',true)
 label(out,kits[i].name,405,765,27,'#c6e2f0')
 label(out,'面部特写',210,62,23,'#ffe7cb')
 label(out,'全身动作',755,62,23,'#c9f4ff')
 const action=t<.59?'举枪':t<1.26?'射击':age<Infinity?'受击':swap?'装填':'回位'
 label(out,action,765,769,36,'#ffc85f')
 const name=['开盖换鼓','更换弹鼓','换匣拉栓','更换药瓶','装填枪弹','更换燃料瓶','更换铆钉匣'][i]
 label(out,name+'     /     '+kits[i].reload.toFixed(2)+' s',963,763,26,'#e2f1fa')
 return out.canvas.toDataURL('image/jpeg',.95).split(',')[1]
}
window.square=square;window.movie=movie
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-webgl']})
try{
 const p=await browser.newPage({offline:true})
 p.on('pageerror',e=>console.error(e))
 await p.addScriptTag({content:outputFiles[0].text})
 await p.evaluate(async data=>{const f=new FontFace('ChargeWings','url(data:font/ttf;base64,'+data+')');document.fonts.add(await f.load())},readFileSync('art/ChargeWings.ttf').toString('base64'))
 const data=await p.evaluate(()=>square())
 writeFileSync('qa/七职业面部特写.jpg',Buffer.from(data,'base64'))
 const frame=async (i,t)=>Buffer.from(await p.evaluate(([i,t])=>movie(i,t),[i,t]),'base64')
 writeFileSync('qa/七职业动作画面.jpg',await frame(0,1.82))
 if(film){
  const temp='七职业-动作实录.tmp.mp4'
  const ff=spawn(process.env.FFMPEG||'ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','fast','-movflags','+faststart',temp],{stdio:['pipe','ignore','inherit']})
  const exit=once(ff,'exit')
  for(let i=0;i<7;i++){
   for(let j=0;j<120;j++)if(!ff.stdin.write(await frame(i,j/30)))await once(ff.stdin,'drain')
   console.log('Rendered',i+1)
  }
  ff.stdin.end()
  if((await exit)[0]!==0)throw Error('Video export failed')
  renameSync(temp,'七职业-动作实录.mp4')
 }
}finally{await browser.close()}
