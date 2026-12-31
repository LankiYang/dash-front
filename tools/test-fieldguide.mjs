import assert from 'node:assert/strict'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {readCode} from '../src/loadoutCode.js'
import {execFileSync} from 'node:child_process'
const dir='仓库研读'
mkdirSync('qa',{recursive:true})
const facts=JSON.parse(readFileSync('research/operations.json','utf8'))
assert.equal(facts.levels.length,96)
assert.equal(new Set(facts.levels.map(r=>r[0])).size,51)
assert.equal(new Set(facts.levels.map(r=>r[1])).size,49)
assert.equal(new Set(facts.levels.map(r=>r[2])).size,13)
assert.equal(new Set(facts.facts.map(r=>r.path)).size,35)
assert.equal(facts.facts.filter(r=>r.path.startsWith('scripts/lobby_new/')).length,27)
execFileSync('python3',['-c',`
import csv
for name,rows in [('七职业入门配装',7),('系统与本地实现',35),('关卡与模式索引',96)]:
 data=list(csv.reader(open('仓库研读/'+name+'.csv',encoding='utf-8-sig')))
 assert len(data)==rows+1 and all(len(s)==len(data[0]) for s in data)
`])
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 for(const w of [1440,844,390]){
  const h=w===1440?900:w===844?390:844
  const mobile=w!==1440,errors=[]
  const ctx=await browser.newContext({offline:true,viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile})
  ctx.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,85))})
  ctx.on('page',p=>p.on('pageerror',err=>errors.push(err.message)))
  await ctx.addInitScript(()=>{if(!location.pathname.includes('fieldguide')&&location.hash.startsWith('#kit-'))window.requestAnimationFrame=()=>1})
  const page=await ctx.newPage()
  await page.goto(pathToFileURL(dir+'/地图大厅与配装.html').href)
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>{im.loading='eager';return im.decode()}))})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=visualViewport.width+1),'width '+w)
  const shot=async name=>page.screenshot({path:'qa/研读-'+name+'-'+w+'.jpg',quality:90})
  await shot('封面')
  const anchors=await page.evaluate(()=>[...document.links].map(a=>a.href))
  for(const a of anchors)if(a.startsWith('file:'))assert(existsSync(fileURLToPath(a)),a)
  assert.equal(await page.locator('#matrix .on').count(),25)
  assert.equal(await page.locator('#matrix tbody tr').count(),10)
  assert.equal(await page.locator('#levels tbody tr').count(),96)
  assert.equal(await page.locator('#systems tbody tr').count(),35)
  assert.equal(await page.locator('.photos .zoom').count(),9)
  for(const btn of await page.locator('.zoom').all()){
   const alt=await btn.locator('img').getAttribute('alt')
   await btn.click()
   await page.locator('dialog img').evaluate(img=>img.decode())
   assert.equal(await page.locator('dialog img').getAttribute('alt'),alt)
   assert(await page.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   await page.locator('dialog button').click()
  }
  for(const b of await page.locator('.aerial').all()){
   await b.click()
   await page.locator('dialog img').evaluate(img=>img.decode())
   assert(await page.locator('dialog img').evaluate(im=>im.naturalHeight>500))
   await page.locator('dialog button').click()
  }
  for(const [i,b] of (await page.locator('.role').all()).entries()){
   await b.click()
   const card=page.locator('.plan:visible')
   const kit=await card.locator('.pass').textContent()
   const decoded=readCode(kit)
   assert.equal(decoded.role,i)
   const href=await card.locator('a').getAttribute('href')
   assert.equal(href,'../大冲锋.html#kit-'+kit)
   if(i===2){await page.locator('#kits').evaluate(el=>el.scrollIntoView());await shot('配装')}
   if((!mobile||w===390&&i===2)){
    const [game]=await Promise.all([ctx.waitForEvent('page'),card.locator('a').click()])
    await game.waitForSelector('#intro',{state:'hidden',timeout:18000})
    assert.equal(new URL(game.url()).hash,'#kit-'+kit)
    assert(await game.evaluate(()=>!window.lab&&document.querySelector('#screen').width>0))
    if(i===2)await game.screenshot({path:'qa/研读-跳转-'+w+'.jpg',quality:90})
    await game.close()
   }
  }
  await page.fill('#sysFind','rpc_insert')
  assert.equal(await page.innerText('#sysCount'),'1 / 35')
  await page.selectOption('#sysFlag','仅研读')
  assert.equal(await page.innerText('#sysCount'),'0 / 35')
  await page.click('#sysReset')
  await page.selectOption('#sysCat','配装')
  assert(await page.locator('#systems tbody tr:visible').count()>5)
  await page.click('#sysReset')
  await page.fill('#mapFind','金色农场')
  assert.equal(await page.innerText('#mapCount'),'2 / 96')
  await page.click('[data-filter=pl]')
  assert.equal(await page.innerText('#mapCount'),'1 / 96')
  await page.locator('#levels tbody tr:visible summary').click()
  await page.fill('#mapFind','')
  assert.equal(await page.innerText('#mapCount'),'7 / 96')
  await page.locator('#levels').evaluate(el=>el.scrollIntoView())
  await shot('索引')
  await page.click('#mapReset')
  assert.equal(await page.innerText('#mapCount'),'96 / 96')
  assert.deepEqual(errors,[])
  console.log('PASS',w,'field guide assets, links, overheads, filters and kits')
  await ctx.close()
 }
}finally{await browser.close()}
