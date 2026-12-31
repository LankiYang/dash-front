import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const p=await b.newPage({offline:true,viewport:{width:1320,height:880}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||/NaN|INVALID_VALUE|No target node/.test(m.text()))errors.push(m.text().slice(0,100))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.goto(pathToFileURL('七职业-新增角色资产/模型与动作.html').href)
 const load=i=>p.waitForFunction(i=>document.querySelector('main').dataset.loaded===String(i),i,{timeout:8000})
 const snap=async name=>{await p.waitForTimeout(120);await p.screenshot({path:'qa/'+name+'.jpg',quality:92})}
 mkdirSync('qa',{recursive:true})
 await load(0)
 await p.click('#pause')
 for(let who=0;who<3;who++){
  await p.locator('#who button').nth(who).click()
  for(let kind=0;kind<3;kind++){
   await p.locator('#kind button').nth(kind).click()
   await load(3*who+kind)
   const count=await p.locator('#motion button').count()
   assert.equal(count,kind===2?5:9)
   const name=['白隼','炉岩','扳手'][who]
   await p.click('[title=Idle]')
   if(kind===0){
    await snap(name+'-模型')
    await p.click('#face')
    assert.equal(await p.getAttribute('main','data-camera'),'face')
    await snap(name+'-面部')
    await p.evaluate(who=>{
     const bar=document.querySelector('input')
     bar.value=(.996+.174*who)/1.9635
     bar.dispatchEvent(new Event('input'))
    },who)
    await snap(name+'-眨眼')
    for(const motion of ['HitFront','HitBack']){
     await p.click('[title='+motion+']')
     await p.evaluate(()=>{
      const bar=document.querySelector('input')
      bar.value=.28;bar.dispatchEvent(new Event('input'))
     })
     await snap(name+(motion==='HitFront'?'-正面受击':'-背面受击'))
    }
    await p.click('[title=Idle]')
    await p.click('#reset')
   }
   if(kind===2)await snap(name+'-武器')
   for(let j=0;j<count;j++){
    await p.locator('#motion button').nth(j).click()
    await p.evaluate(()=>{const bar=document.querySelector('input');bar.value=.51;bar.dispatchEvent(new Event('input'))})
    assert((await p.textContent('time')).match(/^\d\.\d\d \/ \d\.\d\d s$/))
   }
   await p.click('#prev')
   const time=parseFloat(await p.textContent('time'))
   await p.click('#next')
   assert(parseFloat(await p.textContent('time'))>time)
   if(kind===1){
    await p.click('[title=Idle]')
    await p.click('#detail');await snap(name+'-近看')
    await p.click('#edges')
    if(!who)await snap(name+'-线框')
    await p.click('#edges');await p.click('#reset')
   }
  }
 }
 await p.click('#spin');await p.click('#slow');await p.click('#pause')
 const time=await p.textContent('time');await p.waitForTimeout(235)
 assert.notEqual(await p.textContent('time'),time)
 for(const [width,height] of [[1280,576],[844,390],[667,375],[390,844],[320,640]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(100)
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&document.body.scrollHeight<=innerHeight),'overflow '+width)
 }
 assert.deepEqual(errors,[])
 console.log('9 GLBs, 69 clips, frame stepping, zoom, wireframe, offline and 5 viewport sizes passed.')
}finally{await b.close()}
