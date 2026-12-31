import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {roles,kits,masterySlots} from '../src/loadout.js'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-webgl']})
const errors=[]
const watch=page=>{
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 page.on('console',m=>{if(m.type()==='error'||/NaN|INVALID_VALUE/.test(m.text()))errors.push(m.text().slice(0,200))})
}
const shot=(page,name)=>page.screenshot({path:'qa/'+name+'.jpg',quality:94})
const gamePage=async(mobile=false)=>{
 const page=await browser.newPage({offline:true,viewport:mobile?{width:844,height:390}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1})
 watch(page)
 await page.addInitScript(()=>{
  window.requestAnimationFrame=()=>1
  localStorage.setItem('dcf-local-record-v1',JSON.stringify({matches:5,mastery:[1000,0,0,88,6,357,700]}))
  let seed=19376
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 })
 await page.goto(pathToFileURL('大冲锋.html').href+'?test#crew')
 await page.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50})
 await page.evaluate(()=>lab.render())
 return page
}
try{
 const book=await browser.newPage({offline:true,viewport:{width:1280,height:838}})
 watch(book)
 await book.goto(pathToFileURL('七职业-作战手册.html').href)
 for(const [i,role] of roles.entries()){
  await book.getByRole('button',{name:role}).click()
  await book.waitForFunction(i=>document.querySelector('#play').hash==='#role'+i,i)
  assert.equal(await book.locator('h1').textContent(),role)
  assert.equal(await book.locator('#hp').textContent(),String(kits[i].hp))
  assert.equal(await book.locator('#portrait').evaluate(async img=>{await img.decode();return img.naturalWidth}),480)
 }
 await shot(book,'七职业手册')
 for(const width of [320,390,768,1100,1200]){
  await book.setViewportSize({width,height:830})
  assert(await book.evaluate(()=>document.body.scrollWidth<=innerWidth),'book overflow '+width)
 }
 await book.click('#model')
 await book.waitForFunction(()=>document.querySelector('main em')?.textContent==='工程兵')
 await book.close()
 const page=await gamePage()
 assert.deepEqual(await page.evaluate(()=>lab.ui.record.mastery),[1000,0,0,88,6,357,700,0,0,0])
 for(let i=0;i<7;i++){
  await page.keyboard.press(String(i+1))
  const result=await page.evaluate(()=>{lab.render();return [lab.p.type,lab.p.hp,lab.p.ammo[0],lab.p.backup[0]]})
  assert.deepEqual(result,[i,kits[i].hp,kits[i].mag,kits[i].reserve])
 }
 await page.keyboard.press('ArrowLeft')
 assert.equal(await page.evaluate(()=>lab.p.type),5)
 await page.keyboard.press('5')
 await page.evaluate(()=>lab.render())
 await shot(page,'七职业备战')
 await page.keyboard.press('Enter')
 await page.evaluate(({kits,masterySlots})=>{
  const {game,s,p,world,ui}=lab
  const scene=world.skybox.parent
  const render=(shoulder=false)=>{ui.shoulder=shoulder;lab.render(1/30)}
  lab.go(false);ui.clean=true
  window.test={game,p,s,kits,masterySlots,scene,world,render}
  const enemy=s.fighters[5],ally=s.fighters[1]
  const standby=(b,range,hp=400,x=0)=>Object.assign(b,{dead:0,shield:0,x:p.x+x,y:p.y,z:p.z-range,hp,think:300,delay:300,dir:[0,0],target:null})
  const start=(i,mode='tdm')=>{
   s.nextClass=i;game.start(mode)
   for(const b of s.fighters.slice(1)){b.dead=3600;b.x+=200}
   p.yaw=p.pitch=0
  }
  const run=(n=1,input={})=>{for(let i=0;i<n;i++)game.tick(1/90,{forward:0,right:0,...input})}
  const ok=(q,m)=>{if(!q)throw Error('FAIL '+m);console.log('PASS '+m)}
  Object.assign(window.test,{start,run,standby,enemy,ally})
  ok(masterySlots.length===10&&masterySlots.slice(7).join('')===kits.slice(4).map(k=>k.name).join(''),'mastery slots')
  start(4);p.zoom=1
  const z=p.z;run(111,{forward:1})
  ok(p.z<z-3&&p.charge===1&&p.hp===170,'charge on the move')
  standby(enemy,4);game.fire()
  ok(p.mastery[7]===315&&p.crit>0&&p.charge===0,'head + full charge')
  run(110);game.reload()
  ok(p.charge===0&&p.reload>0,'reload resets charge')
  run(180);p.boost=1;game.special();run(56)
  ok(p.focus>5&&p.charge===1&&p.boost<.1,'focus accelerates charging')
  p.zoom=0;run();ok(!p.charge,'unscoping')
  start(5);standby(enemy,4);const e2=s.fighters[6],e3=s.fighters[7]
  standby(e2,5,400,1.2);standby(e3,8.7);game.fire()
  ok(enemy.burn&&e2.burn&&!e3.burn&&p.mastery[8]===800-enemy.hp-e2.hp,'cone + range')
  const hp=enemy.hp;run(201)
  ok(enemy.hp===hp-24&&!enemy.burn,'6 burn ticks, expires')
  game.fire();game.fire(true)
  ok(p.airCD===2&&enemy.knock&&!enemy.burn,'blast extinguishes and launches')
  run(42)
  ok(enemy.z<p.z-7&&!enemy.knock&&p.airCD>1,'blast displacement')
  p.boost=1;game.special();game.hurt(p,100,enemy,'枪')
  ok(p.hp===122&&p.heatGuard===6,'heat defense')
  start(5);standby(enemy,4)
  const wall={x:p.x,z:p.z-2,x0:p.x-2,x1:p.x+2,z0:p.z-2.1,z1:p.z-1.9,top:3,y:0}
  world.blocks.push(wall);game.fire();game.fire(true)
  ok(!enemy.knock&&!enemy.burn&&enemy.hp===400,'solid wall blocks cone and blast')
  start(6);game.view();game.fire(true)
  ok(!s.placement.ok&&!s.station&&p.deployCD===0,'wall placement rejected')
  p.boost=1;game.special()
  ok(!s.station&&p.boost===1,'bad placement saves E')
  world.blocks.pop();game.view()
  ok(s.placement.ok,'green preview')
  standby(enemy,6);game.fire()
  ok(p.mastery[9]===45&&enemy.hp===355&&p.ammo[0]===19,'rivets')
  standby(ally,4.7,80,1.3)
  p.hp=100;p.backup=[50,12];game.fire(true);let previous=s.station;run()
  ok(p.hp===112&&ally.hp===92&&p.backup[0]===60&&p.backup[1]===15&&p.deployCD>13&&previous.life>17,'station heals and restocks nearby')
  game.fire(true);ok(previous===s.station,'cooldown prevents spam')
  p.boost=1;game.special()
  ok(previous===s.station&&s.station.overclock===8&&s.station.radius===6,'overclock live station')
  world.blocks.push(wall);run(200)
  ok(p.hp===112&&ally.hp>92,'supply respects obstruction')
  world.blocks.pop();run(1080);game.fire(true)
  ok(s.station!==previous&&p.deployCD===14,'replaces after cooldown')
  run(1630);ok(!s.station,'station expires')
  start(6,'zone');p.boost=1;game.special()
  ok(s.station&&s.station.overclock===8&&s.fighters.length===10,'E deploys new station in zone')
  game.hurt(p,250,enemy,'枪')
  ok(p.dead&&!s.station,'clears on death')
  start(0);ok(!s.station&&!s.placement&&s.fighters.every(b=>!b.burn)&&p.mastery.every(x=>!x),'clean restart')
 },{kits,masterySlots})
 for(const id of [1,4,5,6,4]){
  await page.evaluate(id=>{
   const {scene,world,start,run,game,s,p,render}=test
   const ok=(q,m)=>{if(!q)throw Error('FAIL '+m);console.log('PASS '+m)}
   const visible=()=>scene.children.filter(o=>o.visible&&o.position.z===p.z&&o.getObjectByName('gun'))
   start(id);render(true)
   ok(s.shoulder,'shoulder class '+id)
   if(id===1)return
   ok(visible().length===1,'only active actor '+id)
   p.zoom=.6;render(true)
   ok(!s.shoulder&&!visible().length,'scope hides actor '+id)
   p.zoom=0;render(true)
   game.equip(2);render(true)
   ok(!s.shoulder&&!visible().length,'secondary hides actor '+id)
   game.equip(0);run(26)
   world.blocks.push({x:p.x,z:p.z+.7,x0:p.x-2,x1:p.x+2,z0:p.z+.6,z1:p.z+.8,top:3,y:0})
   render(true);ok(!s.shoulder&&!visible().length,'near wall fallback')
   world.blocks.pop();render(true)
   if(id===5){for(let i=0;i<30;i++){run(1,{fire:true});game.view(true)}}
   else game.fire()
   render(true)
   const sprites=[]
   visible()[0].getObjectByName('gun').traverseVisible(o=>{if(o.isSprite)sprites.push(o)})
   ok(sprites.length>0,'visible flash '+id)
   const muzzle=sprites[0].getWorldPosition(sprites[0].position.clone())
   ok(muzzle.y>1&&muzzle.y<1.9&&muzzle.z<p.z-.4&&muzzle.z>p.z-2,'forward muzzle '+id)
  },id)
  if(id!==1)await shot(page,roles[id]+'-越肩')
 }
 await page.evaluate(()=>{
  const {start,standby,enemy,p,render}=test
  start(4);standby(enemy,11,174);p.pitch=-.02;render(true)
 })
 await page.mouse.move(720,405)
 await page.mouse.down({button:'right'})
 await page.evaluate(()=>{
  const {run,render}=test
  for(let i=0;i<22;i++){run(6,lab.input());render(true)}
 })
 assert(await page.evaluate(()=>lab.p.charge===1&&!lab.s.shoulder&&lab.camera.fov<18))
 await shot(page,'白隼-蓄力')
 await page.mouse.down();await page.mouse.up()
 assert(await page.evaluate(()=>lab.p.ammo[0]===4&&lab.p.charge===0&&lab.p.mastery[7]>0))
 await page.mouse.up({button:'right'})
 await page.evaluate(()=>{
  const {start,standby,enemy,p,run,render}=test
  start(5);standby(enemy,5,174);p.pitch=-.06
  run(25,{fire:true});render()
 })
 await shot(page,'炉岩-喷射')
 await page.evaluate(()=>{
  const {start,standby,ally,p,run,render}=test
  start(6);p.pitch=-.23;p.hp=132;p.backup[0]=30
  standby(ally,4.8,130,1.4);run(6);render()
 })
 await shot(page,'扳手-选址')
 await page.evaluate(()=>{test.game.fire(true);test.run(35);test.render()})
 await shot(page,'扳手-部署')
 await page.evaluate(()=>{
  const {game,s,p,run,render,enemy,standby}=test
  p.boost=1;game.special();run(4);p.pitch=0;standby(enemy,6,174)
  game.fire();run(12);s.time=.001;run();render();render()
 })
 assert(await page.evaluate(()=>lab.ui.record.mastery[9]>0&&lab.ui.record.matches===6))
 await page.evaluate(()=>{lab.choose('home');lab.menu('record');lab.render()})
 await shot(page,'七职业生涯')
 await page.close()
 const phone=await gamePage(true)
 const tap=async(x,y)=>{await phone.touchscreen.tap(x*844/1280,y*844/1280);await phone.evaluate(()=>lab.render())}
 for(let i=0;i<7;i++){
  await tap(136+168*i,216)
  assert.equal(await phone.evaluate(()=>lab.p.type),i)
 }
 await shot(phone,'七职业横屏')
 await tap(1060,510);await tap(340,512)
 assert.equal(await phone.evaluate(()=>lab.ui.mode),'playing')
 await tap(1004,290)
 assert(await phone.evaluate(()=>lab.s.station&&lab.p.deployCD>0))
 await phone.evaluate(()=>{lab.s.nextClass=4;lab.game.start();lab.render()})
 const send=await phone.context().newCDPSession(phone)
 const touch=(type,...points)=>send.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 const alt={id:1,x:662,y:191},fire={id:2,x:665,y:254}
 await touch('touchStart',alt)
 await phone.evaluate(()=>{for(let i=0;i<18;i++){for(let j=0;j<7;j++)lab.game.tick(1/90,lab.input());lab.render(1/30)}})
 assert(await phone.evaluate(()=>lab.p.charge===1&&lab.p.zoom>.95))
 await shot(phone,'白隼-触屏开镜')
 await touch('touchStart',alt,fire)
 assert(await phone.evaluate(()=>lab.p.ammo[0]===4&&lab.p.charge===0))
 await touch('touchEnd')
 await phone.evaluate(()=>lab.render(1))
 assert(await phone.evaluate(()=>!lab.ui.down.size&&lab.p.zoom<.01))
 assert.deepEqual(errors,[])
 console.log('Seven classes, archived profile, manual, both views, obstruction, field skills, mobile taps and simultaneous touch passed.')
}finally{await browser.close()}
