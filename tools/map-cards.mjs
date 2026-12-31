// Render UI artwork from the playable levels. Run build before and after.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 for(const id of process.argv.slice(2).length?process.argv.slice(2):['town','farm','dock','mesa']){
  const page=await browser.newPage({viewport:{width:1120,height:700},offline:true})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  await page.addInitScript(()=>window.requestAnimationFrame=()=>1)
  const path=process.env.TEST||'大冲锋.html'
  await page.goto(pathToFileURL(path).href+'?test#'+id)
  await page.waitForFunction(()=>!!window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50})
  await page.waitForTimeout(320)
  const result=await page.evaluate(id=>{
   const {world,s,scene,renderer,render,drawScene}=lab
   const out={},encode=(name,q=.91)=>{out[name]=renderer.domElement.toDataURL('image/jpeg',q).split(',')[1]}
   for(const a of s.fighters.slice(1)){a.vacant=true;a.dead=.05}
   render()
   renderer.setPixelRatio(1)
   renderer.setSize(640,400,false)
   drawScene();encode('art/card-'+id)
   if(id!=='town'){
    const sky=scene.getObjectByName('金色农场')?.userData.sky
    const camera=scene.children.find(o=>o.isDirectionalLight).shadow.camera.clone()
    const height=id==='farm'?104:76,width=height*.75
    scene.fog.density=0
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2,near:1,far:148})
    camera.position.set(0,84,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0)
    camera.updateProjectionMatrix()
    for(const night of [false,true]){
     if(lab.ui.night!==night)lab.choose('lighting')
     world.skybox.visible=false
     if(sky)sky.visible=false
     for(const full of night?[false]:[true,false]){
      const h=full?1920:1024
      renderer.setSize(h*.75,h,false)
      renderer.clear();renderer.render(scene,camera)
      encode(full?'qa/'+world.name+'俯视':'art/'+id+'-'+(night?'night':'day'),full?.95:.9)
     }
    }
   }
   return out
  },id)
  for(const [file,img] of Object.entries(result))writeFileSync(file+'.jpg',Buffer.from(img,'base64'))
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close()}
