import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {armoryKey,lockers} from '../src/armory.js'
import {profile,recordKey,rewards} from '../src/record.js'
import {saveCareer,parseCareer,replaceCareer} from '../src/careerFile.js'

const a=profile(),boxes=lockers(),empty=saveCareer(a,boxes)
a.matches=13;a.wins=8;a.parts=11;a.xp=4367;a.tokens=121;a.claimed[0]=true
a.stars=a.stars.map((_,i)=>i%4)
a.owned=rewards.map(([t,j])=>100*t+j).reverse()
for(let i=0;i<7;i++){
 boxes[i].active=(i+1)%2
 boxes[i].fit[1]=[1,2,1,2,1,2,3]
 boxes[i].packs[1]=[1,1,1,3,4,4]
 a.roles[i].seconds=800+i
}
a.recent=[{red:50,blue:49,kills:10,deaths:2,assists:4,xp:131,damage:2100,tokens:64,role:6,duration:176,map:'farm',mode:'tdm'}]
const sample=saveCareer(a,boxes)
const loaded=parseCareer(sample)
assert(loaded)
assert.deepEqual(loaded.armory,boxes)
assert.equal(loaded.record.recent[0].damage,2100)
for(const bad of ['{}',null,'{','1'.repeat(65537),sample.replace('career/1','career/9'),sample.replace('farm','none'),sample.replace('tdm','raid')])assert.equal(parseCareer(bad),null)
for(const mutate of [
 data=>data.record.parts=-1,
 data=>data.record.stars[3]=9,
 data=>data.record.recent[0].duration=1.5,
 data=>data.armory[1].active=2,
 data=>data.armory[1].packs[0][0]=2,
 data=>data.record.owned=[],
 data=>data.armory.length=1,
 data=>data.record.foo=1,
 data=>data.armory[3].fit[1][2]=4
]){
 const corrupted=JSON.parse(sample)
 mutate(corrupted)
 assert.equal(parseCareer(JSON.stringify(corrupted)),null)
}
for(let fail=0;fail<3;fail++){
 const map=new Map([[recordKey,'original'],[armoryKey,'gear']])
 const before=[...map]
 let count=0
 const mock={getItem:key=>map.get(key)??null,setItem(k,v){if(count++===fail)throw Error('blocked');map.set(k,v)},removeItem:k=>map.delete(k)}
 assert.throws(()=>replaceCareer(profile(),lockers(),loaded,mock),/blocked/)
 assert.deepEqual([...map],before)
}
assert(parseCareer(empty))
console.log('PASS local file format, bounds, owned items, 14 slots and interrupted write rollback')
mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 let transfer
 for(const mobile of [false,true]){
  const vp=mobile?{width:844,height:390}:{width:1280,height:576}
  const p=await browser.newPage({offline:true,acceptDownloads:true,hasTouch:mobile,isMobile:mobile,viewport:vp})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')})
  if(!mobile)await p.addInitScript(([r,k,save])=>{
   if(!sessionStorage.getItem('initialized')){
    localStorage.setItem(r,JSON.stringify(save.record));localStorage.setItem(k,JSON.stringify(save.armory))
    sessionStorage.setItem('initialized','1')
   }
  },[recordKey,armoryKey,loaded])
  const ready=async()=>{
   await p.waitForFunction(()=>document.querySelector('#intro')?.style.display==='none')
   await p.waitForTimeout(180)
  }
  const tap=async(x,y)=>{
   const u=vp.width/2+(x-600)*vp.width/1280,v=vp.height/2+(y-265)*vp.width/1280
   if(mobile)await p.touchscreen.tap(u,v)
   else await p.mouse.click(u,v)
  }
  const stored=()=>p.evaluate(([r,k])=>[r,k].map(z=>JSON.parse(localStorage.getItem(z))),[recordKey,armoryKey])
  const file=(txt)=>p.setInputFiles('#transferInput',{name:'进度.json',mimeType:'application/json',buffer:Buffer.from(txt)})
  const snap=title=>p.screenshot({path:'qa/'+(mobile?'手机-':'')+title+'.jpg',quality:92})
  await p.goto(pathToFileURL('大冲锋.html').href+'#report')
  await ready()
  await snap('战报与存档')
  await tap(609,487)
  await p.waitForSelector('#careerTransfer[open]',{timeout:4500})
  assert(await p.isDisabled('#transferLast'))
  const before=await stored()
  const download=p.waitForEvent('download')
  await p.click('#transferSave')
  const d=await download
  assert(d.suggestedFilename().endsWith('.json'))
  const contents=readFileSync(await d.path(),'utf8')
  const original=parseCareer(contents)
  assert(original)
  if(!mobile){
   assert.deepEqual(original.armory,loaded.armory)
   assert.deepEqual(original.record,loaded.record)
   transfer=contents
  }
  const other=mobile?transfer:empty
  await file('{"record":1}')
  await p.waitForFunction(()=>document.querySelector('#transferInfo').textContent.includes('无法读取'))
  assert(!await p.isVisible('#transferApply'))
  await file(other)
  await p.waitForSelector('#transferApply:visible')
  assert.deepEqual(await stored(),before)
  await p.keyboard.press('Enter')
  // Enter after choosing a file must never implicitly accept the replacement.
  assert.deepEqual(await stored(),before)
  assert(!await p.isVisible('#transferApply'))
  await file(other);await p.waitForSelector('#transferApply:visible')
  await p.click('#transferCancel')
  assert.deepEqual(await stored(),before)
  await file(other);await p.waitForSelector('#transferApply:visible')
  await snap('存档比对')
  assert(await p.locator('#careerTransfer').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight+1))
  await p.click('#transferApply')
  assert(!await p.isDisabled('#transferLast'))
  const next=parseCareer(other)
  assert.deepEqual(await stored(),[next.record,next.armory])
  await p.click('#transferBack')
  await tap(226,33)
  await p.waitForTimeout(160)
  await tap(436,114);await p.waitForTimeout(160)
  await tap(458,486)
  await p.waitForSelector('#kitExchange[open]',{timeout:4500})
  assert.equal(await p.getAttribute('#kitB','aria-pressed'),String(mobile))
  await p.click('#kitClose')
  await p.reload()
  await ready();await tap(609,487)
  await p.click('#transferLast')
  assert.deepEqual(await stored(),[next.record,next.armory])
  await p.click('#transferApply')
  assert.deepEqual(await stored(),[original.record,original.armory])
  await p.keyboard.press('Escape')
  assert(!await p.isVisible('#careerTransfer'))
  assert.deepEqual(errors,[])
  await p.close()
  console.log('PASS export, preview, cancel, import, active gear, reload and restore',vp.width)
 }
}finally{await browser.close()}
