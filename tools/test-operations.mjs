import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 for(const mobile of [false,true]){
  const vp=mobile?{width:844,height:390}:{width:1440,height:810}
  const page=await browser.newPage({offline:true,viewport:vp,isMobile:mobile,hasTouch:mobile})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,50))})
  await page.addInitScript(()=>{
   window.requestAnimationFrame=()=>1
   let n=820072
   Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
   HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve()
  })
  await page.goto(pathToFileURL('大冲锋.html').href+'?test')
  const render=()=>page.evaluate(()=>lab.render())
  const capture=async title=>{await render();await page.screenshot({path:'qa/'+(mobile?'手机-':'')+title+'.jpg',quality:94})}
  const center=id=>page.evaluate(id=>{
   const d=lab.display,{w,h}=d.size()
   const xy=[]
   for(let x=4;x<w;x+=7)for(let y=4;y<h;y+=7)if(d.get(x,y)===id)xy.push([x,y])
   if(!xy.length)throw Error([id,lab.ui.panel,lab.ui.desk?.tab,lab.ui.mode,lab.s.mode].join(' / '))
   const [x,y]=[0,1].map(i=>xy.reduce((s,p)=>s+p[i],0)/xy.length)
   const [u,v]=d.get(x,y)===id?[x,y]:xy[Math.floor(xy.length/2)]
   return [u*innerWidth/w,v*innerHeight/h]
  },id)
  const tap=async(...ids)=>{
   for(const id of ids){
    const [x,y]=await center(id)
    if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
    await render()
   }
  }
  const key=async code=>{await page.keyboard.press(code);await render()}
  const steps=(n,move={})=>page.evaluate(({n,move})=>{const {game}=lab;for(let j=0;j<n;j++)game.tick(1/90,{forward:0,right:0,...move});lab.render()}, {n,move})
  const ended=async()=>{await page.evaluate(()=>{lab.s.time=.002});await steps(1)}
  await capture('作战大厅')
  if(mobile)await tap('desk-room');else await key('r')
  await tap('rule-push','limit-3','diff-2','sky')
  await capture('作战房间')
  await tap('room-use')
  assert.deepEqual(await page.evaluate(()=>[lab.s.map,lab.s.mode,lab.s.goal,lab.ui.night,lab.ui.level]),['farm','push',3,true,2])
  if(mobile)await tap('desk-locker');else await key('l')
  await tap('class-2','box-1','pick-1')
  await capture('配装预览')
  const [x,y]=await center('spinModel')
  if(mobile){
   const touch=await page.context().newCDPSession(page)
   for(const phase of ['touchStart','touchMove','touchEnd']){
    await touch.send('Input.dispatchTouchEvent',{type:phase,touchPoints:phase==='touchEnd'?[]:[{x:x+(phase==='touchMove'?60:0),y,id:5}]})
   }
  }else{
   await page.mouse.move(x,y);await page.mouse.down()
   await page.mouse.move(x+70,y,{steps:5});await page.mouse.up()
  }
  assert.ok(Math.abs(await page.evaluate(()=>lab.ui.desk.spin))>.55,'3D preview did not turn')
  await tap('slot-1','pick-1','slot-2','pick-1','slot-3','pick-4')
  await capture('护具对比')
  await tap('slot-4','pick-1','slot-5','pick-1','slot-0')
  const slots=[1,1,1,4,1,1]
  const saved=await page.evaluate(()=>JSON.stringify([lab.s.lockers,lab.ui.record]))
  await tap('preview-drill')
  assert.deepEqual(await page.evaluate(()=>[lab.s.mode,lab.p.type,lab.p.gear.slots,lab.p.ammo[0],lab.p.ammo[1],lab.p.boost]),['drill',2,slots,48,12,1])
  await capture('进场试射')
  await page.evaluate(()=>{lab.p.yaw=0;lab.p.pitch=-.039})
  await steps(260,{fire:true})
  assert.ok(await page.evaluate(()=>lab.p.damage>0&&lab.p.backup[0]===lab.p.gear.stock[0]))
  await ended()
  await capture('试射成绩')
  assert.equal(await page.evaluate(()=>JSON.stringify([lab.s.lockers,lab.ui.record])),saved)
  await tap('home-locker')
  assert.deepEqual(await page.evaluate(()=>[lab.ui.desk.inventory[2][1],lab.ui.desk.box,lab.s.map,lab.s.mode,lab.ui.night,lab.ui.level,lab.s.preview]),[slots,1,'farm','push',true,2,null])
  assert.equal(await page.evaluate(()=>JSON.stringify([lab.s.lockers,lab.ui.record])),saved)
  await tap('pack-use','desk-close')
  assert.deepEqual(await page.evaluate(()=>[lab.p.gear.slots,lab.p.type,lab.s.lockers[2].active]),[slots,2,1])
  await page.reload()
  assert.deepEqual(await page.evaluate(()=>lab.s.lockers[2].packs[1]),slots)
  await tap('desk-room','rule-drill','room-go')
  await steps(10)
  await page.evaluate(()=>{lab.choose('desk-locker',true);lab.render()})
  await tap('class-3','pack-use','desk-close')
  assert.deepEqual(await page.evaluate(()=>[lab.s.drill,lab.p.type,lab.p.boost]),[true,3,1])
  await key('p');await tap('home-locker')
  await tap('desk-close')
  console.log('PASS',mobile?'touch':'desktop','room • trial • return • pack • persist • refit')
  await tap('desk-missions','daily','daily')
  assert.equal(await page.evaluate(()=>lab.ui.record.parts),2)
  await capture('任务与签到')
  await tap('desk-bench','class-4','box-1','forge','socket-3','family-1','fit-set')
  await capture('武器工坊')
  await tap('pack-use','desk-close')
  assert.deepEqual(await page.evaluate(()=>[lab.p.gear.work.stars,lab.p.gear.work.socket,lab.p.max,lab.p.armor,lab.ui.record.parts]),[1,3,170,12,0])
  await tap('desk-room','rule-tdm','field-mesa','limit-25','room-go')
  await steps(15)
  const startLife=await page.evaluate(()=>[lab.p.type,lab.p.max,lab.p.armor])
  await key('l')
  await tap('class-2','box-1','pack-use','desk-close')
  assert.deepEqual(await page.evaluate(()=>[lab.p.type,lab.p.max,lab.p.armor]),startLife,'switching packs must not refill health')
  await page.evaluate(()=>{
   const {s,p,game}=lab
   p.inBase=false;p.shield=0
   game.hurt(p,9999,s.fighters[5],'标准火箭筒')
   if(!p.dead)throw Error('expected fatal hit')
  })
  await steps(376)
  assert.deepEqual(await page.evaluate(()=>[lab.p.type,lab.p.gear.slots,lab.p.dead]),[2,slots,0])
  await page.evaluate(()=>{
   const {s,p,game}=lab
   const b=s.fighters[5];Object.assign(b,{x:0,z:0,shield:0,inBase:false,dead:0,hp:1})
   s.score[0]=s.goal-1;game.hurt(b,5,p,p.gear.primary.name,true)
  })
  await capture('正式结算');await render()
  assert.deepEqual(await page.evaluate(()=>[lab.ui.record.matches,lab.ui.record.recent.length,lab.ui.record.parts,lab.p.revenge]),[1,1,3,1])
  await tap('home','desk-report')
  await capture('本地战报')
  await tap('history')
  await capture('职业统计')
  await tap('desk-missions','claim-0')
  const wallet=await page.evaluate(()=>lab.ui.record.tokens)
  await page.evaluate(()=>lab.choose('claim-0',true))
  assert.equal(await page.evaluate(()=>lab.ui.record.tokens),wallet)
  await tap('desk-supply','show-2')
  await capture('兑换补给')
  await tap('purchase','pack-use','desk-close')
  assert.deepEqual(await page.evaluate(()=>[lab.ui.record.tokens,lab.p.gear.slots[5],lab.ui.record.owned]),[wallet-100,2,[502]])
  await page.reload()
  assert.deepEqual(await page.evaluate(()=>[lab.ui.record.stars[9],lab.s.lockers[4].fit[1],lab.s.lockers[2].packs[1][5],lab.ui.record.matches]),[1,[1,1,1,1,1,1,3],2,1])
  console.log('PASS',mobile?'touch':'desktop','check-in • upgrades • set • death • revenge • settlement • missions • purchase')
  // OBJECTIVES
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close()}
