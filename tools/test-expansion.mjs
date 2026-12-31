import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('qa',{recursive:true})
const url=pathToFileURL('大冲锋.html').href+'?test'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-webgl']})
const errors=[]
async function open(touch=false){
 const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:576},isMobile:touch,hasTouch:touch})
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
 await page.addInitScript(()=>{
  localStorage.setItem('dcf-wings-v1','[0,1,2,2]')
  localStorage.setItem('dcf-face-v1','0')
  let seed=1224;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 })
 await page.goto(url);await page.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none')
 return page
}
try{
 const page=await open()
 const shot=async name=>page.screenshot({path:'qa/'+name+'.png'})
 const check=async(fn,msg)=>assert(await page.evaluate(fn),msg)
 const click=async(x,y)=>{await page.mouse.click(x,y);await page.evaluate(()=>lab.render())}
 await click(332,415);await check(()=>lab.s.mode==='zone'&&lab.s.goal===80,'zone select')
 await click(1052,494);await check(()=>lab.ui.panel==='job','job button')
 await click(304,230);await check(()=>lab.s.nextClass===1&&lab.p.type===1&&lab.p.ammo[0]===100,'gunner selected')
 await shot('职业备战')
 await check(()=>!('wings' in lab.ui)&&!('face' in lab.ui)&&lab.s.fighters.slice(1).every(b=>!b.skin.setWings&&!b.skin.setFace),'old cosmetics must not return')
 await click(1060,502);await check(()=>!lab.ui.panel&&lab.ui.mode==='ready','return to lobby')
 await click(339,509);await page.waitForFunction(()=>lab.s.elapsed>.01)
 await page.mouse.down({button:'right'});await page.waitForFunction(()=>lab.p.spin===1,null,{timeout:3500})
 await check(()=>lab.p.ammo[0]===100,'preheat without shooting')
 await page.mouse.down();await page.waitForFunction(()=>lab.p.ammo[0]<97,null,{timeout:2500})
 await page.mouse.up();await page.mouse.up({button:'right'})
 await page.keyboard.press('p')
 await page.waitForFunction(()=>lab.ui.panel==='pause')
 await page.evaluate(()=>{
  const {p,ui,s,game,render}=lab
  window.run=(n,ctrl={})=>{for(let j=0;j<n;j++)game.tick(1/90,{forward:0,right:0,...ctrl})}
  window.snap=()=>{ui.mode='playing';ui.panel='';render();ui.panel='pause'}
  window.clearActors=()=>{for(const b of s.fighters.slice(1))b.dead=3600}
  window.stop=()=>{ui.mode='ready';ui.panel=''}
  game.start('zone')
  run(412,{forward:1,alt:true})
  p.boost=1;game.special()
 })
 // Freeze only the automatic clock while collecting deterministic gameplay frames.
 await page.evaluate(()=>{
  window.holdFrame=true
  const request=window.requestAnimationFrame
  window.requestAnimationFrame=cb=>{if(!window.holdFrame)return request(cb)}
 })
 await page.waitForTimeout(130)
 const snap=async name=>{await page.evaluate(()=>snap());await shot(name)}
 await snap('喷泉占点')
 await page.evaluate(()=>{
  const {s,game}=lab;s.nextClass=2;game.start('tdm');run(24)
 })
 await snap('突击步枪')
 await page.evaluate(()=>{lab.ui.panel='';lab.choose('alt');for(let i=0;i<18;i++)snap()})
 await check(()=>lab.p.zoom>.9,'zoom');await shot('步枪瞄准')
 await page.evaluate(()=>{
  const {s,p,game}=lab
  s.nextClass=3;game.start();clearActors()
  const friend=s.fighters[2]
  Object.assign(friend,{x:p.x,z:p.z-4,y:0,dead:0,hp:41,think:5,delay:5,dir:[0,0]})
  p.yaw=0;p.pitch=-.07
  run(27,{alt:true})
  if(p.heals<9||!p.healing||friend.hp!==41+p.heals)throw Error('healing link')
  lab.ui.down.add('alt')
 })
 await snap('医疗支援')
 await page.evaluate(()=>{
  const {s,p,game}=lab
  p.boost=1;p.hp=105;const old=p.heals;game.special()
  if(p.hp!==177||p.heals<=old+72)throw Error('medical burst')
  lab.ui.down.clear();run(1)
  const bot=s.fighters[5]
  Object.assign(bot,{x:p.x,z:p.z-7,y:0,dead:0,hp:168,shield:0})
  game.fire()
  if(p.mastery[6]<80||p.ammo[0]!==5)throw Error('medical bolt')
 })
 const results=await page.evaluate(()=>{
  const {p,game,s,ui,choose,render}=lab
  const ok=(q,msg)=>{if(!q)throw Error(msg)}
  const bot=s.fighters[5]
  function start(t,mode='tdm'){s.nextClass=t;game.start(mode);clearActors()}
  start(0)
  Object.assign(bot,{x:p.x,z:p.z-12,y:0,dead:0,shield:0,delay:0,target:p,think:1})
  run(1);ok(s.shots.some(q=>q.owner===bot),'bot projectile')
  game.fire();ok(s.shots.some(q=>q.owner===p),'player projectile')
  game.fire(true);ok(s.shots.every(q=>q.gone||q.owner===bot)&&s.shots.some(q=>!q.gone&&q.owner===bot),'selective detonation')
  start(1)
  run(32,{fire:true});ok(p.ammo[0]===100,'cold start')
  run(30,{fire:true});ok(p.ammo[0]<100&&p.ammo[0]>=95,'gatling fire')
  game.reload();run(210);ok(p.ammo[0]===100&&p.backup[0]<300,'gatling reload')
  p.boost=1;game.special();game.hurt(p,70,bot,'炮');ok(p.armor===40&&p.hp===285,'armor')
  s.nextClass=2;ok(p.type===1,'pending role')
  game.hurt(p,400,bot,'炮');run(361);ok(p.type===2&&p.hp===195&&p.ammo[0]===30,'new class on respawn')
  // Sprint through the depot door, then follow the street left before the crates.
  const origin=[p.x,p.z]
  p.boost=1;game.special();run(48,{forward:1})
  ok(origin[1]-p.z>4&&Math.hypot(p.vx,p.vz)>8,'sprint out of vehicle')
  run(42,{right:-1})
  ok(p.dash>4.9&&origin[0]-p.x>3.4&&Math.hypot(p.vx,p.vz)>8,'sprint toward main street')
  start(2);Object.assign(bot,{x:p.x,z:p.z-4,y:0,dead:0,hp:190,shield:0})
  p.pitch=0;p.yaw=0;game.fire();ok(p.crit>0&&p.mastery[2]>0&&p.mastery[2]===p.damage,'rifle headshot')
  start(1,'zone');p.x=0;p.z=3
  run(361);ok(s.zone.progress===1&&s.score[0]===1&&p.capture===1,'initial capture')
  Object.assign(bot,{dead:0,hp:190,x:1,z:3,think:9,delay:10,dir:[0,0]})
  run(20);ok(s.zone.contested&&s.score[0]===1,'contested')
  game.hurt(bot,1000,p,'涡轮七号');bot.dead=900
  ok(s.score[0]===1&&p.kills===1&&p.mastery[1]===190,'kill not counted as control')
  p.z=12;run(90);ok(s.score[0]===2&&p.capture===1,'hold from outside')
  run(7200);ok(s.ended&&s.score[0]===80,'zone victory')
  snap();snap();ok(ui.record.matches===1&&ui.record.wins===1&&ui.record.mastery[1]===190,'record saved once')
  choose('home');ok(ui.mode==='ready'&&!s.ended&&s.mode==='zone','post match menu')
  start(0);s.time=.001;run(1);snap();ok(s.ended&&s.score[0]===s.score[1]&&ui.record.matches===2&&ui.record.wins===1,'draw')
  choose('home')
  const matches=[]
  for(let i=0;i<3;i++){
   s.nextClass=i;game.start('zone')
   run(90*601);ok(s.ended&&s.score.every(Number.isFinite)&&Math.max(...s.score)>0,'full zone match')
   matches.push([s.score,Math.round(s.elapsed)])
  }
  choose('home');lab.menu('record');render()
  return matches
 })
 console.log('3 full AI control matches [score,seconds]',results)
 await shot('本机生涯')
 await page.reload();await page.waitForFunction(()=>window.lab)
 await check(()=>lab.ui.record.matches===2&&lab.ui.record.mastery[1]===190,'reload profile')
 await page.close()
 const phone=await open(true)
 const tap=async(x,y)=>{await phone.touchscreen.tap(x*844/1280,y*844/1280);await phone.evaluate(()=>lab.render())}
 await tap(340,429);await tap(1052,510);await tap(472,213);await tap(1060,510)
 assert(await phone.evaluate(()=>lab.s.mode==='zone'&&lab.p.type===2&&!lab.ui.panel))
 await tap(1225,57);await tap(846,391)
 assert(await phone.evaluate(()=>lab.ui.panel==='options'&&lab.ui.clean))
 await tap(596,391);assert(await phone.evaluate(()=>!lab.ui.clean))
 await phone.close()
 const gallery=await browser.newPage({viewport:{width:1280,height:720}})
 gallery.on('pageerror',e=>errors.push(e.message))
 await gallery.goto(pathToFileURL('角色鉴赏.html').href)
 const btn=name=>gallery.locator('header,footer').getByRole('button',{name,exact:true}).click()
 await btn('火箭兵');await btn('看背面')
 await gallery.getByText('看正面',{exact:true}).waitFor()
 await gallery.reload();await btn('重机枪手')
 assert.equal(await gallery.locator('main em').textContent(),'重机枪手')
 assert.deepEqual(errors,[])
 console.log('Roles, combat, zone capture, score, persistent career, mobile controls, base outfits OK.')
}finally{await browser.close()}
