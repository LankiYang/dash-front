// Still views are rendered directly from the procedural meshes with studio lighting.
import {build} from 'esbuild'
import {chromium} from 'playwright'
const code=await build({stdin:{resolveDir:process.cwd(),contents:`
import {T} from './src/mesh.js'
import {performer} from './src/rivetMotion.js'
function draw(id,asset,clip,time,aim,d,yaw,tilt,fov){
 const canvas=document.getElementById(id),w=canvas.clientWidth,h=canvas.clientHeight
 const scene=new T.Scene()
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.setSize(w*devicePixelRatio,h*devicePixelRatio,false)
 const cam=new T.PerspectiveCamera(fov,w/h,.015,34)
 const l=new T.DirectionalLight(0xffedd5,2.55),r=new T.DirectionalLight(0x9cddff,3.65)
 l.position.set(-2.8,4,3.1);r.position.set(2.39,1.6,-3.9)
 scene.add(l,r,new T.HemisphereLight(0xffedf1,0x8e9eba,1.88))
 scene.add(asset.root)
 asset.sample(asset.list.find(c=>c.id===clip),time)
 const centre=new T.Vector3(...aim)
 cam.position.set(Math.sin(yaw),tilt,Math.cos(yaw)).normalize().multiplyScalar(d).add(centre)
 cam.lookAt(centre)
 renderer.render(scene,cam)
}
const red=performer('tp',0),blue=performer('tp',1)
draw('hero',red,'Rest',.64,[-.025,.977,.18],5.45,-.42,.105,23)
draw('bust',red,'Rest',.27,[.104,1.653,.01],1.51,-.35,.042,25)
draw('back',blue,'Rest',.35,[.128,1.328,.02],3.65,2.95,.098,23)
draw('tool',performer('gun'),'Drum',0,[0,-.029,.277],1.81,1.14,.37,23)
`},bundle:true,write:false})
const html=`<!doctype html><meta charset=utf-8><style>
*{box-sizing:border-box}body{margin:0;background:#0a161f;color:#f2f4f4;font-family:system-ui,sans-serif}
main{height:100vh;display:grid;grid-template-columns:50fr 25fr 25fr;grid-template-rows:53fr 47fr;gap:3px}
section{position:relative;overflow:hidden;background:radial-gradient(ellipse 76% 72% at 49% 46%,#455d71 1%,#20394d 60%,#122531)}
section:first-child{grid-row:1/3;background:radial-gradient(ellipse 68% 62% at 52% 41%,#53758a,#294354 61%,#172a38)}
section:last-child{grid-column:2/4;background:radial-gradient(ellipse 77% 94% at 48% 45%,#41616d,#233f50 53%,#162a38)}
section:nth-child(2){background:radial-gradient(ellipse 88% 85% at 48% 41%,#af7754,#603f32 70%,#352728)}
section:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#bdd4e009 1px,transparent 1px),linear-gradient(#bdd4e009 1px,transparent 1px);background-size:37px 37px}
canvas{display:block;width:100%;height:100%;position:absolute;inset:0;filter:drop-shadow(5px 7px 5px #0002)}
h1{font-size:45px;line-height:1.13;margin:4px 0 8px;letter-spacing:3px}
label{position:absolute;left:30px;top:27px}
small{display:block;font-size:12px;letter-spacing:2px;color:#ffc574;font-weight:760}
label b{font-size:14px;letter-spacing:1px;color:#ddedf7}
ins{position:absolute;top:-27px;right:8px;font:italic 850 191px system-ui;color:#ffffff09;text-decoration:none}
i{position:absolute;left:18%;bottom:3.5%;width:62%;height:11%;border-radius:50%;background:radial-gradient(ellipse 48% 49%,#03111ecc,#041524ab 30%,transparent);border:1px solid #89c6dd68;transform:rotate(-1deg)}
span{position:absolute;bottom:0;left:0;right:0;padding:37px 20px 16px;background:linear-gradient(transparent,#081722cf);font-size:16px;font-weight:650;letter-spacing:1px}
strong{margin-right:12px;font-size:13px;letter-spacing:1px;color:#ffbc6d}
em{float:right;font-size:13px;letter-spacing:1px;font-weight:500;font-style:normal;color:#bbd2dc}
</style><main><section><ins>07</ins><i></i><canvas id="hero"></canvas><label><small>RIVET　/　07</small><h1>铆叔</h1><b>港口机械师</b></label></section>
<section><canvas id="bust"></canvas><span><strong>01</strong>工业耳罩</span></section>
<section><canvas id="back"></canvas><span><strong>02</strong>散热背板</span></section>
<section><canvas id="tool"></canvas><span><strong>03</strong>涡轮七号<em>四管机枪　/　100 发偏置弹鼓</em></span></section></main>`
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const p=await browser.newPage({viewport:{width:1350,height:825},deviceScaleFactor:2,offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent(html)
 await p.addScriptTag({content:code.outputFiles[0].text})
 await p.evaluate(()=>document.fonts.ready)
 if(errors.length)throw Error(errors.join(' '))
 await p.screenshot({path:'铆叔-角色展示.jpg',quality:96})
}finally{await browser.close()}
