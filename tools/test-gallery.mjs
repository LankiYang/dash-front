import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const p=await b.newPage({viewport:{width:1580,height:954}})
const errors=[]
p.on('pageerror',e=>errors.push(e));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const snap=async(name)=>{await p.waitForTimeout(218);await p.screenshot({path:name+'.png'})}
const click=async(name)=>p.locator('header,footer').getByRole('button',{name,exact:true}).click()
try{
await p.addInitScript(()=>{
 localStorage.setItem('dcf-wings-v1','[1,0,2,2]')
 localStorage.setItem('dcf-face-v1','0')
})
await p.goto(pathToFileURL('角色鉴赏.html').href)
await p.waitForFunction(()=>document.querySelector('header button').disabled===false&&document.querySelector('main .roleLabel'))
assert.equal(await p.locator('[data-style],#face,#wardrobe').count(),0)
assert.equal(await p.locator('main .roleLabel:visible').count(),7)
await snap('qa/角色鉴赏')
await click('红队');await snap('qa/七职业红队')
await p.locator('main .roleLabel[data-type="0"]').click()
await click('近看');await snap('qa/火箭兵近看')
for(const name of ['火箭兵','重机枪手','突击手','狙击手','火焰兵','工程兵','医疗兵']){
 await click(name)
 await snap('qa/'+name)
 await click('看背面')
 await snap('qa/'+name+'背面')
 await click('看正面')
}
await click('奔跑');await click('蓝队');await snap('qa/医疗兵奔跑')
await click('重机枪手');await click('瞄准');await click('自动旋转');await snap('qa/重装瞄准')
await p.setViewportSize({width:390,height:844});await click('自动旋转');await click('持枪')
await snap('qa/鉴赏竖屏')
await p.setViewportSize({width:844,height:390});await click('全员');await snap('qa/鉴赏横屏')
await p.reload()
await click('医疗兵')
assert.equal(await p.locator('main em').textContent(),'医疗兵')
for(const width of [320,360,390,560,600,660,740,768,844,961,1080,1280]){
 await p.setViewportSize({width,height:width>500&&width<960?370:812})
 await p.waitForTimeout(70)
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&document.body.scrollHeight<=innerHeight),'gallery overflow '+width)
}
assert.equal(errors.length,0)
}finally{console.log(errors);await b.close()}
