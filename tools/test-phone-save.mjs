import {chromium} from 'playwright'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {spawn,execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

mkdirSync('qa',{recursive:true})
execFileSync('python3',['-c',`
from pathlib import Path
import ipaddress,re
code=Path('tools/phone.py').read_text()
exec(code[code.index('def local_network'):code.index('if not verify:')])
rows="""utun0: flags=8051
    inet 10.1.1.1 netmask 0xffffff00
bridge0: flags=8863
    inet 172.17.0.1 netmask 0xffffff00
en1: flags=8863
    inet 192.168.3.2 netmask 0xffffff00
    status: inactive
en0: flags=8863
    inet 169.254.3.4 netmask 0xffff0000
    inet 192.168.7.3 netmask 0xffffff00
    status: active"""
ip,net=local_network(rows)
assert ip=='192.168.7.3' and net==ipaddress.ip_network('192.168.7.0/24')
assert not local_network("lo0: flags=123\\n    inet 127.0.0.1 netmask 0xff000000")
assert not local_network("utun1: flags=123\\n    inet 10.1.1.9 netmask 0xffffffff")
`])
async function serve(port,fn){
 const runner=spawn('python3',['手机扫码试玩.command'],{env:{...process.env,DASH_LOCAL_TEST:'1',DASH_TEST_PORT:String(port)},stdio:['ignore','pipe','inherit']})
 const exit=once(runner,'exit')
 const lines=createInterface({input:runner.stdout})
 const timer=setTimeout(()=>runner.kill(),35000)
 try{
  const urls=[]
  for await(const line of lines){
   const url=line.match(/http:\/\/127\.0\.0\.1:\d+\/\S*/)?.[0]
   if(url)urls.push(url)
   if(urls.length>=2)break
  }
  assert.equal(urls.length,2)
  return await fn(urls[1],await (await fetch(urls[0])).text())
 }finally{
  clearTimeout(timer)
  runner.kill()
  await exit
 }
}
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}})
 const errs=[]
 p.on('pageerror',e=>errs.push(e.message))
 const open=async url=>{
  await p.goto(url)
  await p.waitForFunction(()=>document.querySelector('#intro')?.style.display==='none')
  await p.waitForTimeout(230)
  assert(await p.evaluate(()=>!window.lab))
 }
 const tap=async(x,y)=>p.touchscreen.tap(422+(x-600)*844/1280,195+(y-265)*844/1280)
 const code='D3RA-CPAG'
 const first=await serve(0,async(link,qr)=>{
  assert(!qr.includes('常用端口正忙'))
  await open(link+'#kit-'+code)
  await tap(1043,486)
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dcf-armory-v1'))?.[2].active===1)
  await open(link+'#missions')
  // Hash links are lobby entry points read at startup.
  await p.reload()
  await p.waitForFunction(()=>document.querySelector('#intro')?.style.display==='none')
  await p.waitForTimeout(280)
  await tap(1035,103)
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dcf-local-record-v1'))?.parts===2)
  await p.goto('about:blank')
  const port=new URL(link).port
  await serve(port,async(other,hint)=>{
   assert.notEqual(new URL(other).port,port)
   assert(hint.includes('常用端口正忙'))
  })
  return link
 })
 await serve(new URL(first).port,async(link,qr)=>{
  assert(!qr.includes('常用端口正忙'))
  assert.notEqual(link,first)
  assert.equal(new URL(link).origin,new URL(first).origin)
  await open(link+'#locker')
  await tap(106+2*165,114)
  await p.waitForTimeout(180)
  await tap(458,486)
  await p.waitForSelector('#kitExchange[open]')
  assert.equal(await p.inputValue('#kitKey'),code)
  assert.equal(await p.getAttribute('#kitB','aria-pressed'),'true')
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('dcf-local-record-v1')).parts),2)
  await p.screenshot({path:'qa/手机-重开保留方案.jpg',quality:90})
 })
 assert.deepEqual(errs,[])
 console.log('PASS Wi-Fi selection, occupied port fallback, fresh invite URL, career and B loadout retained on relaunch')
}finally{await browser.close()}
