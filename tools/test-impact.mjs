import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--autoplay-policy=user-gesture-required']})
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({offline:true,viewport:mobile?{width:844,height:390}:{width:1440,height:810},hasTouch:mobile,isMobile:mobile})
  const err=[]
  page.on('pageerror',e=>err.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))err.push('non-local audio')})
  await page.addInitScript(()=>{
   window.requestAnimationFrame=()=>1
   let seed=8928
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  })
  const wait=fn=>page.waitForFunction(fn,null,{polling:40,timeout:7000})
  const render=()=>page.evaluate(()=>lab.render())
  const capture=async what=>{await render();await page.screenshot({path:'qa/'+(mobile?'手机-':'')+what+'.jpg',quality:94})}
  const tap=async id=>{
   const [x,y]=await page.evaluate(id=>{
    const d=lab.display,{w,h}=d.size()
    for(let x=3;x<w;x+=5)for(let y=3;y<h;y+=5)if(d.get(x,y)===id&&d.get(x+8,y+8)===id)return [(x+6)*innerWidth/w,(y+6)*innerHeight/h]
    throw Error('missing '+id)
   },id)
   if(mobile)await page.touchscreen.tap(x,y)
   else await page.mouse.click(x,y)
   await render()
  }
  await page.goto(pathToFileURL('大冲锋.html').href+'?test')
  await wait(()=>window.lab)
  assert.equal(await page.evaluate(()=>lab.soundState().ready),false)
  await page.evaluate(()=>lab.choose('farm',true))
  assert.equal(await page.evaluate(()=>lab.soundState().loaded),false)
  const getFile=page.waitForEvent('filechooser')
  await tap('music')
  await (await getFile).setFiles('art/latch.wav')
  await wait(()=>{const a=lab.soundState();return a.ready&&a.loaded&&a.playing&&a.scoreGain>.38&&a.channels===15})
  await capture('大厅音乐')
  await tap('nextRole');await tap('farm');await tap('town')
  assert(await page.evaluate(()=>lab.soundState().playing))
  await tap('music')
  await wait(()=>!lab.soundState().playing&&lab.soundState().scoreGain<.001)
  await tap('music');await tap('options');await tap('minus5');await tap('minus1')
  const prefs=await page.evaluate(()=>[lab.ui.musicLevel,lab.ui.volume])
  assert.deepEqual(prefs,[.35,.65])
  await capture('声音设置')
  await tap('back');await tap('sound');await wait(()=>!lab.soundState().playing&&!lab.soundState().volume)
  await tap('sound');await wait(()=>lab.soundState().playing)
  await page.reload();await wait(()=>window.lab)
  assert.deepEqual(await page.evaluate(()=>[lab.ui.musicLevel,lab.ui.volume]),prefs)
  await wait(()=>!!lab.ui.song);await tap('music');await wait(()=>lab.soundState().scoreGain>.28)
  await page.evaluate(()=>lab.go(false))
  await wait(()=>!lab.soundState().playing&&lab.soundState().scoreGain<.001)
  await page.evaluate(()=>{
   const {s,game,p}=lab
   const ok=(test,label)=>{if(!test)throw Error(label)}
   const run=n=>{for(let j=0;j<n;j++)game.tick(1/90,{forward:0,right:0})}
   const start=(type=2)=>{
    s.nextClass=type;game.start()
    for(const b of s.fighters.slice(1))b.dead=1000
    Object.assign(p,{pitch:0,yaw:0})
   }
   const spawn=(i,hp,x=0,z=6)=>{
    const b=s.fighters[i]
    Object.assign(b,{x:p.x+x,y:p.y,z:p.z-z,hp,think:100,delay:100,dead:0,shield:0,dir:[0,0],target:null,moving:0,yaw:0})
    return b
   }
   start()
   const a=spawn(6,170);a.shield=1
   game.fire()
   ok(!s.hit&&!s.award&&!p.impactPower&&a.hp===170,'shield')
   run(98);p.pitch=-.06;game.fire()
   ok(!p.impactHead&&!p.impactKill&&s.hit===.19&&a.hp<170,'body hit')
   run(20);a.hp=1;p.pitch=0;game.fire()
   ok(s.award?.head&&s.headHit&&p.impactHead&&p.impactKill&&s.streak===1,'head kill')
   window.review={run,start,spawn}
   run(20)
  })
  await capture('爆头击杀')
  await page.evaluate(()=>{
   const {s,game,p}=lab,{run,spawn}=review
   run(18)
   const next=spawn(7,1)
   p.pitch=-.065;game.fire();run(20)
   if(s.award.chain!==2||s.award.count!==1||s.award.head)throw Error('chain')
  })
  await capture('连续击杀')
  await page.evaluate(()=>{
   const {s,p,game}=lab,{start,run,spawn}=review
   run(340)
   game.hurt(spawn(9,5),20,p,'先锋步枪')
   if(s.award.chain!==1||s.streak!==3)throw Error('expired chain')
   game.hurt(p,1000,p,'标准火箭筒',false,true)
   if(s.streak||s.award||s.hit)throw Error('self-KO reset')
   start(0)
   for(const [i,x] of [[6,0],[7,-1.2],[9,1.28]])spawn(i,35,x,7)
   p.pitch=-.142;game.fire();run(34)
   if(s.award?.count!==3||s.streak!==3||s.score[0]!==3)throw Error('rocket group '+s.award?.count)
  })
  await capture('火箭三杀')
  await page.evaluate(()=>{lab.choose('home');lab.render()})
  await wait(()=>lab.soundState().playing&&lab.soundState().scoreGain>.27)
  await page.waitForTimeout(1200)
  assert(await page.evaluate(()=>!lab.s.award&&!lab.s.kill&&!lab.soundState().voices))
  assert.deepEqual(err,[]);console.log(mobile?'Touch':'Desktop','Music, independent levels, scene changes, shield, headshot, chain, reset, rocket group passed')
  await page.close()
 }
}finally{await browser.close()}
