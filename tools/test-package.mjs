import {chromium} from 'playwright'
import {mkdtempSync,rmSync,realpathSync,mkdirSync,readFileSync,symlinkSync} from 'node:fs'
import {execFileSync,spawn} from 'node:child_process'
import {resolve} from 'node:path'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const root=realpathSync(mkdtempSync(tmpdir()+'/dcf-zip-'))
let browser
const errors=[]
const source=resolve(root,'source')
const launchers=['手机扫码试玩.command','同网联机.command']
async function tryLauncher(name){
 const lan=name===launchers[1]
 const runner=spawn('python3',[name],{cwd:root,env:{...process.env,DASH_LOCAL_TEST:'1'},stdio:['ignore','pipe','inherit']})
 const exited=once(runner,'exit')
 const lines=createInterface({input:runner.stdout})
 const timer=setTimeout(()=>runner.kill(),20000)
 try{
  const urls=[]
  for await(const line of lines){
   const url=line.match(/http:\/\/127\.0\.0\.1:\d+\/\S*/)?.[0]
   if(url)urls.push(url)
   if(urls.length===2)break
  }
  assert.equal(urls.length,2,name+' did not print both local links')
  const [index,game]=await Promise.all(urls.map(url=>fetch(url).then(async r=>{assert(r.ok);return r.text()})))
  assert(index.includes(urls[1])&&index.includes('createSvgTag'))
  assert.equal(index.includes('在这台电脑加入'),lan)
  assert.equal(game.includes('data-room="lan"'),lan)
  assert(game.includes('<canvas')&&game.length>1e6)
 }finally{
  clearTimeout(timer)
  runner.kill()
  await exited
 }
}
try{
 mkdirSync('qa',{recursive:true})
 execFileSync('python3',['-c',`
import sys
from pathlib import Path
from zipfile import ZipFile
for name,dest in zip(['大冲锋-试玩包.zip','大冲锋-工程源码.zip'],sys.argv[1:]):
    with ZipFile(name) as z:
        assert z.testzip() is None
        assert len(z.namelist())==len(set(z.namelist()))
        assert all(not f.endswith(('.mp3','.fsb')) and not f.startswith(('.review/','node_modules/')) for f in z.namelist())
        if name=='大冲锋-试玩包.zip':
            for f in ['手机扫码试玩.command','同网联机.command']:
                info=z.getinfo(f)
                assert (info.external_attr>>16) & 0o111 and info.flag_bits & 0x800
        z.extractall(dest)
`,root,source])
 symlinkSync(resolve('node_modules'),resolve(source,'node_modules'),'dir')
 const outputs=['大冲锋.html','金色农场.html',...launchers,'七职业-作战手册.html','铆叔-动作工坊.html','角色鉴赏.html',
  ...['地图大厅与配装.html','关卡与模式索引.csv','七职业入门配装.csv','系统与本地实现.csv'].map(f=>'仓库研读/'+f)]
 for(const f of outputs)rmSync(resolve(source,f),{force:true})
 for(const file of ['tools/build.mjs','research/fieldguide.mjs']){
  execFileSync(process.execPath,[file],{cwd:source,env:{...process.env,DCF_OUTPUT:'.'}})
 }
 for(const f of outputs){
  assert(readFileSync(resolve(source,f)).equals(readFileSync(resolve(root,f))),'Rebuilt file differs: '+f)
 }
 execFileSync('python3',['tools/test-party.py'],{cwd:source})
 rmSync(source,{recursive:true,force:true})
 for(const name of launchers)await tryLauncher(name)
 console.log('Archive integrity, offline rebuild, 11 identical outputs and both launchers passed')
 browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
 const c=await browser.newContext({offline:true,viewport:{width:1280,height:576}})
 const p=await c.newPage()
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected request')})
 const show=async(name)=>p.goto(pathToFileURL(root+'/'+name+'.html').href)
 await show('仓库研读/地图大厅与配装')
 assert.equal(await p.locator('#levels tbody tr').count(),96)
 assert.equal(await p.locator('#matrix .on').count(),25)
 assert.equal(await p.locator('#systems tbody tr').count(),35)
 await p.locator('.role').nth(2).click()
 const plan=p.locator('.plan:visible')
 const kit=await plan.locator('.pass').innerText()
 const [testKit]=await Promise.all([c.waitForEvent('page'),plan.locator('a').click()])
 await testKit.waitForSelector('#intro',{state:'hidden'})
 assert.equal(new URL(testKit.url()).hash,'#kit-'+kit)
 assert(await testKit.evaluate(()=>!window.lab&&document.querySelector('#screen').width>0))
 await testKit.close()
 await show('七职业-作战手册')
 await p.getByRole('button',{name:'火焰兵'}).click()
 await p.waitForFunction(()=>document.getElementById('play').hash==='#role5')
 await p.click('#play')
 await p.waitForSelector('#intro',{state:'hidden'})
 assert.equal(new URL(p.url()).hash,'#role5')
 await show('铆叔-动作工坊')
 await p.waitForFunction(()=>document.querySelector('#notice').hidden)
 assert.equal(await p.locator('#list button').count(),33)
 await p.click('#fp');assert.equal(await p.locator('#list button').count(),10)
 await p.click('#skeleton');await p.click('#pause')
 await show('角色鉴赏')
 await p.locator('footer').getByRole('button',{name:'火箭兵'}).click()
 await p.getByRole('button',{name:'看背面'}).click()
 await show('大冲锋-调研图鉴')
 assert.equal(await p.locator('#mapList article:has(a)').count(),20)
 assert.equal(await p.locator('#matchVideos a').count(),8)
 assert.equal(await p.locator('#launcherHistory a').count(),3)
 assert.equal(await p.locator('.ref').count(),47)
 assert.equal(await p.locator('#bases .base').count(),7)
 assert.equal(await p.locator('#bases .urls a').count(),14)
 assert.equal(await p.locator('#bases img').count(),0)
 await show('风车小镇-俯视对照')
 await p.click('[data-mode=diff]')
 assert.deepEqual(await p.evaluate(async()=>Promise.all(['cover','focusMap'].map(async id=>{const m=document.getElementById(id);await m.decode();return m.naturalWidth}))),[1980,1980])
 await p.click('[data-mode=radar]')
 await p.click('[data-t="110"]')
 await p.locator('#sample').evaluate(el=>el.decode())
 await Promise.all([p.waitForURL(pathToFileURL(root+'/大冲锋.html').href),p.click('a.play')])
 await p.waitForFunction(()=>document.querySelector('#intro').style.display==='none')
 await p.keyboard.press('g');await p.waitForTimeout(150)
 await p.keyboard.press('v');await p.waitForTimeout(250)
 await p.screenshot({path:'qa/离线实景地图.png'})
 await p.keyboard.press('g');await p.waitForTimeout(180)
 await p.mouse.click(338,416)
 await p.waitForTimeout(125);await p.keyboard.press('c');await p.waitForTimeout(125);await p.mouse.click(304,208);await p.waitForTimeout(125);await p.mouse.click(1060,504)
 await p.waitForTimeout(180)
 await p.mouse.move(640,288);await p.keyboard.press("Enter")
 await p.waitForTimeout(210)
 await p.keyboard.down('w')
 await p.mouse.move(640,288)
 await p.mouse.down()
 await p.waitForTimeout(4200)
 await p.keyboard.up('w')
 await p.mouse.up()
 await p.screenshot({path:'qa/离线实战.png'})
 assert.deepEqual(errors,[])
 assert(await p.evaluate(()=>!window.lab&&document.querySelector('#screen').width>0))
 await show('金色农场')
 await p.waitForSelector('#intro',{state:'hidden'})
 assert.match(await p.title(),/金色农场/)
 await p.keyboard.press('Enter');await p.keyboard.down('w')
 await p.waitForTimeout(1300);await p.keyboard.up('w')
 await p.screenshot({path:'qa/离线农场.jpg',quality:90})
 assert.deepEqual(errors,[])
 console.log('Offline package smoke test passed')
}finally{try{await browser?.close()}finally{rmSync(root,{recursive:true,force:true})}}
