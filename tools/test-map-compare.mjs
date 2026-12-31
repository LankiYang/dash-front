import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const [width,height] of [[1440,980],[844,390],[390,844],[320,640]]){
  const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:width<1000})
  const errors=[],net=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
  await p.goto(pathToFileURL('风车小镇-俯视对照.html').href)
  const view=async mode=>{
   await p.click('[data-mode='+mode+']')
   await p.evaluate(()=>Promise.all([...document.querySelectorAll('img')].filter(x=>x.clientWidth>0).map(x=>x.decode())))
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),mode+' overflow '+width)
  }
  await view('day')
  assert.equal(await p.locator('.pin').count(),7)
  const shot=async name=>{if(width===1440)await p.screenshot({path:'qa/'+name+'.png',fullPage:true})}
  await shot('实机俯视地标')
  await p.click('#mark');assert.equal(await p.locator('.pin').count(),0)
  await p.click('#mark')
  await view('diff')
  await shot('俯视前后对比')
  const r=await p.locator('#stage').boundingBox()
  for(const f of [0.8,0.22]){
   if(width<1000)await p.touchscreen.tap(r.x+r.width*f,r.y+20)
   else {await p.mouse.move(r.x+4,r.y+20);await p.mouse.down();await p.mouse.move(r.x+r.width*f,r.y+35);await p.mouse.up()}
   assert(Math.abs(+await p.inputValue('input')-100*f)<1.5,'splitter at '+width)
  }
  await view('vertical')
  await view('night')
  await view('radar')
  for(const sec of [110,106,108]){
   await p.click('[data-t="'+sec+'"]')
   assert.deepEqual(await p.evaluate(async()=>Promise.all(['sample','result'].map(async id=>{const im=document.getElementById(id);await im.decode();return im.naturalWidth}))),[182,182])
  }
  await shot('雷达实机对照')
  assert.deepEqual(net,[])
  if(width===1440&&process.argv.includes('--online')){
   await p.context().setOffline(false)
   await p.click('[data-mode=web]')
   await p.waitForFunction(()=>!document.querySelector('#cover').hidden||document.querySelector('#status').textContent.includes('无法加载'),null,{timeout:13000})
   console.log('Online source width',await p.locator('#cover').evaluate(el=>el.naturalWidth))
   assert.equal(await p.locator('#cover').evaluate(el=>el.naturalWidth),550)
   await p.locator('input').press('ArrowRight')
   assert.equal(await p.inputValue('input'),'51')
  }else{
   await p.click('[data-mode=web]')
   await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('无法加载'))
  }
  await view('diff')
  assert.equal(await p.locator('#cover').evaluate(el=>el.naturalWidth),1980)
  assert.deepEqual(errors,[])
  console.log('Town viewer OK',width)
  await p.close()
 }
}finally{await browser.close()}
