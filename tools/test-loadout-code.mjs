import {packCode,readCode,receiveCode} from '../src/loadoutCode.js'
import {inventory} from '../src/armory.js'
import {profile} from '../src/record.js'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('qa',{recursive:true})
const sample={role:2,items:[1,1,1,3,2,1],fit:[2,2,2,2,2,2,0]}
const code=packCode(sample.role,sample.items,sample.fit)
const invalid=code.slice(0,-1)+(code.endsWith('A')?'B':'A')
assert.equal(readCode(invalid),null)
assert.equal(readCode('   '),null)
assert.deepEqual(readCode(code.toLowerCase().replace('-','')),sample)
assert.deepEqual(receiveCode(profile(),packCode(6,[0,0,0,2,4,3],[1,1,1,2,3,1,1])),{role:6,items:[0,0,0,2,0,0],fit:[1,1,1,2,3,1,0],skipped:['轻量机匣','翡翠绿','一星配件']})
for(let role=0;role<7;role++){
 const set=inventory(role)
 assert.deepEqual(set.map(row=>row.length),[2,2,2,6,5,5])
 for(let k=0;k<16384;k++){
  const fit=Array.from({length:7},(_,i)=>(k>>i*2)&3)
  const items=set.map((row,i)=>Math.floor((k*11+23)/(1+i))%row.length)
  const value=packCode(role,items,fit)
  assert(value&&value.length===9)
  assert.deepEqual(readCode(value),{role,items,fit})
 }
}
console.log('PASS 114688 lining / socket round-trips and locked items, example',code)
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({offline:true,viewport:mobile?{width:844,height:390}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,80))})
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1})
  const entry=pathToFileURL('大冲锋.html').href+'?test'
  const show=hash=>page.goto(entry+'#'+hash).then(()=>page.evaluate(()=>lab.render()))
  const snap=async name=>page.screenshot({path:'qa/'+(mobile?'手机-':'')+name+'.jpg',quality:94})
  const tap=async id=>{
   const [x,y]=await page.evaluate(id=>{
    const d=lab.display,{w,h}=d.size()
    const coords=[]
    for(let j=4;j<h;j+=6)for(let k=4;k<w;k+=6)if(d.get(k,j)===id)coords.push([k,j])
    if(!coords.length)throw Error(id)
    const [x,y]=coords[Math.floor(coords.length*.5)]
    return [x*innerWidth/w,y*innerHeight/h]
   },id)
   if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
   await page.evaluate(()=>lab.render())
  }
  await show('locker');await snap('背包初始')
  await tap('kit-share')
  const key=page.locator('#kitKey')
  assert(await key.isVisible())
  assert.equal(readCode(await key.inputValue()).role,0)
  await key.fill(invalid)
  assert(await page.isDisabled('#applyKit'))
  await key.fill(code.toLowerCase())
  await page.click('#kitB')
  await page.evaluate(()=>document.fonts.ready)
  assert(await page.isEnabled('#applyKit'))
  assert(await page.evaluate(()=>{
   const dialog=document.querySelector('#kitExchange')
   const r=dialog.getBoundingClientRect()
   return r.right<innerWidth&&r.bottom<=innerHeight&&dialog.scrollHeight<=dialog.clientHeight+1
  }),'dialog fits')
  await snap('配装码')
  await page.click('#applyKit');await page.evaluate(()=>lab.render())
  assert.deepEqual(await page.evaluate(()=>[lab.ui.desk.role,lab.ui.desk.box,lab.ui.desk.inventory[2][1],lab.ui.desk.inserts[2][1],lab.s.lockers[2].active,lab.s.nextClass]),[2,1,sample.items,sample.fit,0,0])
  await tap('desk-bench');await tap('kit-share')
  assert.equal(await key.inputValue(),code)
  await page.keyboard.press('Escape')
  assert(!await key.isVisible())
  await tap('pack-use')
  assert.deepEqual(await page.evaluate(()=>[lab.s.nextClass,lab.s.lockers[2].active,lab.p.gear.work.fit]),[2,1,sample.fit])
  await page.goto('about:blank')
  await show('kit-'+code)
  assert.deepEqual(await page.evaluate(()=>[lab.ui.desk.role,lab.ui.desk.box,lab.ui.desk.inventory[2][0],lab.s.lockers[2].active,lab.ui.record.matches]),[2,0,sample.items,1,0])
  await tap('desk-room');await tap('rule-zone');await tap('limit-210')
  assert.equal(await page.evaluate(()=>lab.ui.desk.goals.zone),210)
  await tap('rule-tdm');await tap('limit-150');await tap('room-go')
  assert.equal(await page.evaluate(()=>lab.s.goal),150)
  assert.deepEqual(errors,[])
  console.log('PASS',mobile?'touch':'desktop','share preview, validation, load, commit, deep link, extended limits')
  await page.close()
 }
}finally{await browser.close()}
