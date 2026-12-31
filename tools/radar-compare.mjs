import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync} from 'node:fs'
import {radarScale} from '../src/townPlan.js'
import assert from 'node:assert/strict'
// The captured 1280×720 stream has black bars. Match the fountain inside
// the 182×162 radar crop at each timestamp. Other landmarks are independent.
const samples=[[106,99,17,156,143],[108,75,22,131,147],[110,98,13,155,138]]
mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:576},offline:true})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>1)
 await p.goto(pathToFileURL('大冲锋.html').href+'?test')
 await p.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50})
 await p.evaluate(()=>{
  lab.go(false)
  for(const b of lab.s.fighters.slice(1))b.dead=20
 })
 for(const [t,x,z,hx,hz] of samples){
  const ref='qa/录像雷达'+t+'.png'
  if(process.env.VIDEO)execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-ss',String(t),'-i',process.env.VIDEO,'-frames:v','1','-vf','crop=182:162:0:70',ref])
  assert(existsSync(ref),'Set VIDEO and FFMPEG to extract radar excerpts from the supplied clip')
  const [mx,mz]=await p.evaluate(([x,z,k])=>{
   Object.assign(lab.p,{x:(92-x)/k,z:(81-z)/k,yaw:0,pitch:0})
   lab.render()
   const h=lab.world.supplies.find(q=>q.type==='heal'&&q.z>25)
   return [x+h.x*k,z+h.z*k]
  },[x,z,radarScale])
  await p.screenshot({path:'qa/实机雷达'+t+'.png',clip:{x:0,y:0,width:182,height:162}})
  const d=Math.hypot(mx-hx,mz-hz)
  console.log(t,'s, red depot medkit residual',d.toFixed(2),'px')
  assert(d<3,'Depot medkit exceeds the alignment tolerance')
 }
}finally{await browser.close()}
