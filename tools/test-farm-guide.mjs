import {farmPhysics} from '../src/farmPhysics.js'
import {farmCombat} from '../src/farmBots.js'
import {tracks,cartStart,escortRadius} from '../src/rails.js'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const f=farmPhysics(),map=farmCombat(f),paths=tracks(f),carts=cartStart(paths)
let links=0,walks=0
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const start=(team,seat,mode='push')=>{
 const p={i:0,team,seat,vy:0,vx:0,vz:0,onFloor:true,dead:0}
 const s={p,carts:mode==='push'?carts:null,elapsed:0,mode,round:1}
 map.spawn(p,s,true)
 return s
}
function follow(s,choice,goal,rangeGoal){
 const {p}=s
 for(let i=0;i<1350;i++){
  if(range(p,goal)<rangeGoal)return true
  s.elapsed+=1/60
  const route=map.guide(s,choice)
  if(!route)return false
  const a=route.aim,angle=Math.atan2(a.x-p.x,a.z-p.z)
  p.vx=5.6*Math.sin(angle);p.vz=5.6*Math.cos(angle)
  map.walk(p,1/60)
 }
 return false
}
for(const team of [0,1])for(const seat of [0,1]){
 const zone=start(team,seat,'zone')
 assert(follow(zone,0,{x:0,z:0},3.7),'zone '+team+'/'+seat)
 assert(!map.guide(zone,2))
 for(const choice of [0,1]){
  const s=start(team,seat),cart=carts[choice?1-team:team]
  for(let u=0;u<=50;u++){
   cart.path.sample(u/50*cart.path.length,cart)
   s.elapsed++
   const a=map.guide(s,choice)
   assert.equal(a.label,choice?'拦截':'护送')
   assert(range(a.nodes.at(-1),cart)<1.35,[team,seat,choice,u].join('/'))
   assert(a.arrows.every(t=>Number.isFinite(t.y)&&Math.abs(Math.hypot(t.dx,t.dz)-1)<1e-5))
   links++
  }
  for(const ratio of [0,.5,.92]){
   cart.path.sample(ratio*cart.path.length,cart)
   const player=start(team,seat)
   assert(follow(player,choice,cart,escortRadius),[team,seat,choice,ratio].join('/'))
   walks++
  }
 }
}
console.log('PASS',links,'rail targets,',walks,'full walks into escort range, 4 zone approaches')

mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 for(const mobile of [false,true]){
  const vp=mobile?{width:844,height:390}:{width:1280,height:576}
  const p=await browser.newPage({offline:true,viewport:vp,isMobile:mobile,hasTouch:mobile})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve()})
  await p.goto(pathToFileURL('大冲锋.html').href+'?test#push')
  await p.waitForFunction(()=>window.lab&&lab.s.carts)
  const render=()=>p.evaluate(()=>lab.render())
  const tap=async(x,y)=>{
   const u=vp.width/2+(x-640)*vp.width/1280,v=vp.height/2+(y-288)*vp.width/1280
   if(mobile)await p.touchscreen.tap(u,v);else await p.mouse.click(u,v)
   await render()
  }
  const atlas=async()=>{
   if(mobile)await tap(96,91)
   else{await p.keyboard.press('g');await render()}
   assert.equal(await p.evaluate(()=>lab.ui.panel),'atlas')
  }
  const snap=async title=>p.screenshot({path:'qa/'+(mobile?'手机-':'')+title+'.jpg',quality:91})
  await p.evaluate(()=>{lab.go(false);lab.render()})
  assert(await p.evaluate(()=>lab.p.inBase&&lab.p.exitIndex===0&&lab.ui.trail?.label==='护送'))
  await snap('护送出门')
  await p.evaluate(()=>{
   for(let i=0;i<105;i++)lab.game.tick(1/90,{forward:1,right:0})
   lab.render()
  })
  assert(await p.evaluate(()=>!lab.p.inBase&&lab.p.z<37.7&&lab.ui.trail?.arrows.length>0))
  await snap('护送引导')
  await atlas()
  await snap('农场路线')
  const change=async label=>{
   await tap(903,443)
   assert.equal(await p.evaluate(()=>lab.ui.trail?.label??null),label)
  }
  await change('拦截')
  if(mobile)await tap(1005,77);else{await p.keyboard.press('v');await render()}
  assert(await p.evaluate(()=>lab.ui.aerial))
  await snap('拦截引导')
  await change(null)
  await change('护送')
  await tap(903,493)
  assert.equal(await p.evaluate(()=>lab.ui.panel),'')
  assert.deepEqual(errors,[])
  await p.close()
  console.log('PASS',vp.width,'in-game directions, map button, intercept, aerial, disable and resume')
 }
}finally{await browser.close()}
