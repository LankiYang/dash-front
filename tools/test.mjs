import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
const url=pathToFileURL('大冲锋.html').href+'?test'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true,args:process.platform==='darwin'?['--use-angle=metal','--enable-webgl']:['--enable-webgl']})
mkdirSync('qa',{recursive:true})
const errors=[]
async function pageFor(mobile=false){
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:576},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile})
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,200));errors.push(m.text().slice(0,200))}})
 await page.addInitScript(()=>{
  let seed=445
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 })
 await page.goto(url)
 await page.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none')
 return page
}
try{
 const page=await pageFor()
 await page.waitForTimeout(850)
 await page.screenshot({path:'qa/小镇开局.png'})
 await page.mouse.click(640,288)
 await page.waitForFunction(()=>lab.s.elapsed>.07)
 await page.mouse.down()
 await page.waitForFunction(()=>lab.p.ammo[0]===0)
 await page.mouse.up()
 await page.waitForFunction(()=>lab.p.backup[0]===26)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>lab.p.z<23)
 await page.keyboard.up('w')
 await page.keyboard.press('2')
 await page.waitForFunction(()=>lab.p.weapon===1)
 await page.keyboard.press('p')
 await page.waitForFunction(()=>lab.ui.panel==='pause')
 console.log('Keyboard, firing, empty reload, movement, switching, pause passed')
 const simulation=await page.evaluate(()=>{
  const {game,p,s,ui,render,world}=lab
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  const run=(n,cmd={})=>{for(let i=0;i<n;i++)game.tick(1/90,{forward:0,right:0,...cmd})}
  const clear=()=>{game.start();for(let b of s.fighters.slice(1))b.dead=90}
  clear()
  let times=[],old=4
  for(let j=0;j<300;j++){
   run(1,{fire:true})
   if(p.ammo[0]!==old){old=p.ammo[0];times.push(s.elapsed)}
  }
  check(times.length===5,'expected one full salvo and one round')
  check(Math.abs(times[3]-times[0]-1.6)<.05,'salvo duration')
  check(Math.abs(times[4]-times[3]-1.5)<.06,'empty reload duration')
  clear();game.fire();run(8);check(s.shots.length===1,'rocket absent');game.fire(true);run(1)
  check(s.shots.length===0,'remote detonation')
  game.reload();run(125);check(p.ammo[0]===4&&p.backup[0]===29,'manual reload')
  p.boost=1;game.special();check(s.shots[0]?.special&&p.boost===0,'special')
  clear();game.equip(1);run(32)
  let enemy=s.fighters[5]
  Object.assign(enemy,{dead:0,hp:400,x:p.x,z:p.z-3.1,y:0,shield:0})
  game.fire();check(enemy.hp<400,'shotgun damage')
  clear();game.equip(2);run(28)
  Object.assign(enemy,{dead:0,hp:180,x:p.x,z:p.z-1.4,y:0,shield:0})
  game.fire(true);run(24);check(enemy.dead&&p.kills===1&&s.score[0]===1,'axe damage and score')
  clear();run(20,{jump:true});check(p.y>.75,'jump');run(60);check(p.onFloor,'landing')
  Object.assign(p,{x:-4.3,z:12.3,yaw:0});run(115,{forward:1});check(p.y>2.5,'stair climbing')
  clear();Object.assign(p,{x:1.2,z:16.8,yaw:0});run(100,{right:1});check(p.x<4,'wall collision')
  let heal=world.supplies.find(a=>a.type==='heal')
  clear();Object.assign(p,{x:heal.x,z:heal.z,hp:18});run(1);check(p.hp===235&&heal.cd>0,'health pickup')
  clear();Object.assign(p,{x:12.6,z:27.55,yaw:0});run(79,{forward:1});check(p.z<23.1,'spawn exit')
  game.start();game.hurt(p,300,enemy,'风暴射手')
  check(p.dead===4&&s.score[1]===1,'death')
  run(361);check(!p.dead&&p.hp===235&&p.shield>1.5,'respawn')
  game.start()
  const stuck=Array(10).fill(0),pos=[]
  for(let i=0;i<90*360&&!s.ended;i++){
   run(1,{fire:true})
   if(i%450===0)for(let b of s.fighters.slice(1)){
    if(!b.dead&&!b.target&&pos[b.i]&&Math.hypot(pos[b.i][0]-b.x,pos[b.i][1]-b.z)<.25)stuck[b.i]++
    pos[b.i]=[b.x,b.z]
   }
  }
  check(s.ended&&Math.max(...s.score)===50,'score limit')
  check(s.fighters.every(b=>[b.hp,b.x,b.y,b.z].every(Number.isFinite)),'finite actor states')
  ui.panel='';render()
  return {times:times.map(t=>+(t-times[0]).toFixed(3)),seconds:+s.elapsed.toFixed(1),score:s.score,stuck}
 })
 console.log('Simulation passed',simulation)
 await page.screenshot({path:'qa/战绩结算.png'})
 await page.mouse.click(640,470)
 await page.waitForFunction(()=>!lab.s.ended&&lab.p.hp===235)
 await page.evaluate(()=>{lab.menu('options');lab.render()})
 for(let panel of ['job','board','chat','layout','pause','options']){
  await page.evaluate(panel=>{lab.menu(panel);lab.render()},panel)
 }
 await page.close()
 const phone=await pageFor(true)
 const session=await phone.context().newCDPSession(phone)
 const send=(type,points=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))})
 await phone.touchscreen.tap(170,342)
 await phone.waitForFunction(()=>lab.ui.mode==='playing')
 await send('touchStart',[[128,269,1]])
 await send('touchStart',[[128,269,1],[666,253,2]])
 await send('touchMove',[[128,214,1],[686,249,2]])
 await phone.waitForFunction(()=>lab.p.z<23.5&&lab.p.ammo[0]<4&&Math.abs(lab.p.yaw+.031)>.042,{},{timeout:4500})
 await phone.screenshot({path:'qa/横屏触控.png'})
 await send('touchEnd')
 await phone.waitForFunction(()=>!lab.ui.down.size&&!lab.ui.joy)
 await phone.touchscreen.tap(792,363)
 await phone.waitForFunction(()=>lab.p.weapon===1)
 await phone.touchscreen.tap(802,38)
 await phone.waitForFunction(()=>lab.ui.panel==='layout')
 await send('touchStart',[[667,253,2]])
 await send('touchMove',[[730,257,2]])
 await send('touchEnd')
 await phone.waitForFunction(()=>lab.ui.layout.fire?.[0]>.84,{},{timeout:2500})
 await phone.touchscreen.tap(483,65);await phone.waitForFunction(()=>!lab.ui.panel)
 await phone.reload()
 await phone.waitForFunction(()=>window.lab&&lab.ui.layout.fire?.[0]>.84)
 console.log('Touch aim, simultaneous movement and fire, touch weapon switch, layout and save passed')
 await phone.close()
 assert.deepEqual(errors,[])
}finally{await browser.close()}
