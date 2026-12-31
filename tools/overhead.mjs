import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const shots=process.argv.includes('--both')?['before','after']:['after']
 for(const phase of shots){
  const page=await browser.newPage({viewport:{width:1970,height:1020},offline:true})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await page.addInitScript(()=>window.requestAnimationFrame=()=>1)
  const path=phase==='before'?'.review/top/before.html':'大冲锋.html'
  await page.goto(pathToFileURL(path).href+'?test')
  assert.deepEqual(errors,[])
  await page.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50})
  mkdirSync('qa',{recursive:true})
  const meta=await page.evaluate(()=>{
   const {world,s,renderer,render}=lab
   for(const b of s.fighters.slice(1))b.dead=2
   render()
   const scene=world.skybox.parent
   scene.fog.density=0;world.skybox.visible=false
   const sun=scene.children.find(o=>o.isDirectionalLight)
   const cam=sun.shadow.camera.clone()
   renderer.setPixelRatio(1)
   window.shot=(turned,night,atlas)=>{
    let W=turned?1320:1980,H=turned?1880:984
    if(atlas){W=660;H=940}
    const height=turned?76:48.24,width=height*W/H
    if(night!==lab.ui.night)lab.choose('lighting')
    renderer.setSize(W,H,false)
    const center=turned?0:1.35
    Object.assign(cam,{left:-width/2,right:width/2,top:height/2,bottom:-height/2,near:1,far:135})
    cam.position.set(0,77,center)
    if(turned)cam.up.set(0,0,-1)
    else cam.up.set(1,0,0)
    cam.lookAt(0,0,center);cam.updateProjectionMatrix()
    renderer.clear();renderer.render(scene,cam)
    return renderer.domElement.toDataURL('image/jpeg',atlas?.88:.959).split(',')[1]
   }
   return {buildings:world.blocks.filter(b=>b.tag==='wall').map(b=>[b.x,b.z,b.w,b.d]),supplies:world.supplies.map(b=>[b.x,b.z,b.type,b.y||0])}
  })
  mkdirSync('.review/top',{recursive:true})
  writeFileSync('.review/top/'+phase+'.json',JSON.stringify(meta))
  for(const [portrait,night,suffix] of [[false,false,'横向'],[true,false,'全图'],[false,true,'夜景']]){
   const bytes=await page.evaluate(a=>window.shot(...a),[portrait,night])
   const name=phase==='after'?'俯视校准后':'俯视校准前'
   writeFileSync('qa/'+name+suffix+'.jpg',Buffer.from(bytes,'base64'))
  }
  if(phase==='after')for(const night of [false,true]){
   const data=await page.evaluate(n=>window.shot(true,n,true),night)
   writeFileSync('art/town-'+(night?'night':'day')+'.jpg',Buffer.from(data,'base64'))
  }
  assert.deepEqual(errors,[])
  console.log(phase,meta.buildings.length,'houses')
  await page.close()
 }
}finally{await browser.close()}
