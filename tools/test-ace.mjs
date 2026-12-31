import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const errors=[]
mkdirSync('qa',{recursive:true})
try{
 for(const [w,h,mobile] of [[1440,810,false],[844,390,true],[1024,768,false]]){
  const page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,offline:true,deviceScaleFactor:mobile?2:1})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  await page.addInitScript(()=>window.requestAnimationFrame=()=>1)
  await page.goto(pathToFileURL('金色农场.html').href+'?test')
  await page.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50})
  const draw=()=>page.evaluate(()=>lab.render())
  const snap=async label=>{
   if(w===1440)await page.screenshot({path:'qa/飞翼'+label+'.jpg',quality:95})
  }
  const k=Math.min(w/1280,h/576),bottom=h/k,edge=w/k
  const click=async(x,y,id)=>{
   assert.equal(await page.evaluate(([x,y])=>lab.display.get(x,y),[x,y]),id,'control '+id+' width '+w)
   if(mobile)await page.touchscreen.tap(x*k,y*k)
   else await page.mouse.click(x*k,y*k)
   await draw()
  }
  const current=async id=>assert.equal(await page.evaluate(()=>lab.p.type),id)
  const panel=async name=>assert.equal(await page.evaluate(()=>lab.ui.panel),name)
  await draw()
  await snap('备战')
  await click(edge-228,bottom-82,'job')
  await panel('job')
  await snap('选人')
  await click(1060,bottom/2+216,'back')
  await panel('')
  const images=[]
  for(let j=0;j<7;j++){
   await current(j)
   if(w===1440)images.push(await page.screenshot({quality:90,type:'jpeg'}))
   await click(edge-60,bottom-91,'nextRole')
  }
  await current(0)
  await click(edge-396,bottom-73,'prevRole')
  await current(6)
  await page.keyboard.press('ArrowRight');await current(0)
  await page.keyboard.press('ArrowLeft');await current(6)
  await draw()
  await click(398,bottom-211-(bottom-576)*.18,'record')
  await panel('record');await snap('生涯')
  await page.keyboard.press('Escape');await draw()
  await click(edge-52,42,'options');await panel('options');await snap('设置')
  await page.keyboard.press('Escape');await draw()
  await click(edge-126,42,'layout');await panel('layout')
  await page.keyboard.press('Escape');await draw()
  await click(edge-200,42,'sound');assert.equal(await page.evaluate(()=>lab.ui.sound),false)
  await click(edge-200,42,'sound');assert.equal(await page.evaluate(()=>lab.ui.sound),true)
  await click(260,bottom-70,'play')
  assert.equal(await page.evaluate(()=>lab.ui.mode),'playing')
  await page.evaluate(()=>lab.menu('board'));await draw();await snap('战绩')
  await page.evaluate(()=>lab.menu('pause'));await draw();await snap('暂停')
  assert.deepEqual(errors,[])
  if(images.length){
   const buf=await page.evaluate(async photos=>{
    const sheet=document.createElement('canvas');sheet.width=1400;sheet.height=800
    const ctx=sheet.getContext('2d');ctx.imageSmoothingQuality='high'
    for(const [i,photo] of photos.entries()){
     const img=new Image();img.src='data:image/jpeg;base64,'+photo;await img.decode()
     ctx.drawImage(img,690,78,744,670,i%4*350,~~(i/4)*400,350,398)
    }
    return sheet.toDataURL('image/jpeg',.95).split(',')[1]
   },images.map(img=>img.toString('base64')))
   if(process.env.ACE_MONTAGE)writeFileSync(process.env.ACE_MONTAGE,Buffer.from(buf,'base64'))
  }
  console.log('Lobby, role cycling, loadout, utility buttons and combat',w,h,mobile)
  await page.close()
 }
}finally{await browser.close()}
