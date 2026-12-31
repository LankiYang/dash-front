import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const issues=[]
try{
 const p=await browser.newPage({viewport:{width:1360,height:980}})
 p.on('pageerror',e=>issues.push(e.message))
 p.on('request',r=>{if(r.url().startsWith('http'))issues.push('unexpected network')})
 await p.goto(pathToFileURL('大冲锋-调研图鉴.html').href)
 assert.equal(await p.locator('.ref').count(),47)
 assert.equal(await p.locator('#bases .base').count(),7)
 assert.equal(await p.locator('#bases .urls a').count(),14)
 assert.equal(await p.locator('#bases img').count(),0)
 assert.equal(await p.locator('#fpGroups article').count(),4)
 assert.equal(await p.locator('#fpEvents article a').count(),5)
 assert.equal(await p.locator('.fpImages img').count(),0)
 assert.equal(await p.locator('#classTable tbody tr').count(),7)
 assert.equal(await p.locator('#classTable tbody a').count(),15)
 assert.equal(await p.locator('#classTable [data-playable=true]').count(),7)
 assert.equal(await p.locator('#classTable [data-playable=false]').count(),0)
 assert.equal(await p.locator('#groups button').count(),12)
 assert.equal(await p.locator('#matrix .row').count(),14)
 await p.screenshot({path:'qa/调研图鉴.png'})
 await p.click('nav a[href="#maps"]')
 assert.equal(await p.locator('#overhead figure').count(),2)
 assert.equal(await p.locator('#overhead img').count(),0)
 assert.equal(await p.locator('#overhead a').count(),7)
 assert.deepEqual(await p.locator('#overhead .anglesVideo a').evaluateAll(links=>links.map(a=>a.href)),[
  'https://www.bilibili.com/video/BV1HDMb6gEx9/?t=4',
  'https://www.bilibili.com/video/BV19nTC6AEoL/?t=9',
  'https://www.bilibili.com/video/BV1FiUJzcEJh/?p=5&t=13'
 ])
 assert.match(await p.locator('#overhead .radarNote').innerText(),/106、108、110 秒.*57 像素.*125 像素/)
 assert.equal(await p.locator('#mapList article').count(),20)
 assert.equal(await p.locator('#mapList article:has(a)').count(),20)
 await p.fill('#mapFilter','风车小镇')
 assert.equal(await p.locator('#mapList article:visible').count(),1)
 await p.fill('#mapFilter','')
 assert.equal(await p.locator('#matchVideos a').count(),8)
 assert.equal(await p.locator('#launcherHistory a').count(),3)
 await p.locator('#maps').evaluate(el=>el.scrollIntoView({behavior:'instant',block:'start'}))
 await p.screenshot({path:'qa/地图名录.png'})
 await p.click('nav a[href="#classes"]')
 await p.waitForTimeout(680)
 await p.locator('#classes').screenshot({path:'qa/职业与化身.png'})
 assert.equal(await p.locator('#strip button').count(),5)
 let images=[]
 for(const b of await p.locator('#groups button').all()){
  await b.click()
  images.push(...await p.locator('.pic').evaluateAll(links=>links.map(a=>a.href)))
 }
 assert.equal(new Set(images).size,105)
 for(const b of await p.locator('#strip button').all()){
  await b.click();await p.locator('#still').evaluate(img=>img.decode())
  assert.equal(await p.locator('#still').evaluate(img=>img.naturalWidth),1280)
 }
 await p.click('#frame');await p.locator('dialog button').click()
 await p.fill('#query','暴怒战将');assert.equal(await p.locator('.ref').count(),1)
 await p.fill('#query','');await p.getByRole('button',{name:'系统',exact:true}).click()
 assert.equal(await p.locator('.ref').count(),5)
 for(let width of [320,390,768,1024,1440]){
  await p.setViewportSize({width,height:830})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width)
 }
 assert.deepEqual(issues,[])
 // Use local in-memory fixtures only after verifying the report makes no requests on its own.
 const angles=await browser.newPage({viewport:{width:390,height:850}})
 const seen=[]
 angles.on('pageerror',e=>issues.push(e.message))
 await angles.route('https://**/*',route=>{
  seen.push(route.request().url())
  return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="550" height="272"></svg>'})
 })
 await angles.goto(pathToFileURL('大冲锋-调研图鉴.html').href+'#overhead')
 assert.deepEqual(seen,[])
 await angles.click('#loadOverhead')
 await angles.waitForSelector('#rotateView:visible')
 await angles.locator('#overhead img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())))
 assert.deepEqual(seen.sort(),['https://i3.sinaimg.cn/gm/2012/0305/U7233P115DT20120305113525.jpg','https://i3.sinaimg.cn/gm/cr/2011/0908/2900519573.png'])
 await angles.click('#rotateView')
 assert.equal(await angles.locator('#rotateView').getAttribute('aria-pressed'),'true')
 assert(await angles.locator('#overhead .turned img').evaluate(el=>{
  const b=el.getBoundingClientRect();return b.height>b.width&&document.documentElement.scrollWidth<=innerWidth
 }))
 await angles.click('#rotateView')
 assert.equal(await angles.locator('#rotateView').getAttribute('aria-pressed'),'false')
 await angles.click('#loadOverhead')
 assert.equal(await angles.locator('#overhead img').count(),0)
 assert.deepEqual(issues,[])
 console.log('Report OK. 20 historical maps, 2 overhead images, 3 map videos, 8 replay links, 5 gameplay frames, 7 debut images, 105 archive links, 47 sources, offline, 5 sizes.')
}finally{await browser.close()}
