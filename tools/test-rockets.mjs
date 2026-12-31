import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const url=new URL('../大冲锋.html?test',import.meta.url).href
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true,
 args:process.platform==='darwin'?['--use-angle=metal','--enable-webgl']:['--enable-webgl']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:576},offline:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 page.on('console',msg=>{if(msg.type()==='error'||/INVALID_VALUE|NaN/.test(msg.text()))errors.push(msg.text().slice(0,120))})
 await page.addInitScript(()=>{
  let seed=911
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  window.requestAnimationFrame=()=>1
 })
 await page.goto(url)
 assert.deepEqual(errors,[])
 await page.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50,timeout:10000})
 const results=await page.evaluate(()=>{
  const {game,p,s,world,render,renderer}=window.lab
  const ok=(condition,message)=>{if(!condition)throw Error(message)}
  const run=(count=1,action={})=>{for(let i=0;i<count;i++)game.tick(1/90,{forward:0,right:0,...action})}
  const start=(model=0)=>{
   s.nextClass=0;s.nextLauncher=model;game.start('tdm')
   for(const b of s.fighters.slice(1))b.dead=3600
   p.yaw=p.pitch=0
  }
  const bot=s.fighters[5],target=(dist,hp=400)=>{
   Object.assign(bot,{dead:0,shield:0,x:p.x,y:0,z:p.z-dist,hp,think:90,delay:90,dir:[0,0],target:null})
  }
  const live=()=>s.shots.filter(q=>!q.gone)
  ok(s.nextLauncher===0,'new profiles should default to the standard launcher')
  start()
  ok(p.launcher===0&&p.ammo[0]===4&&p.backup[0]===30,'standard launcher loadout')
  // A temporary blocker gives both launchers exactly the same impact surface.
  const wall={x:p.x,z:p.z-6,x0:p.x-2,x1:p.x+2,z0:p.z-6.1,z1:p.z-5.9,y:0,top:3}
  world.blocks.push(wall)
  game.fire()
  const shot=live()[0]
  run(10);render(1/30)
  ok(shot.o.visible&&shot.o.children[1].visible&&!shot.remote,'visible rocket and plume')
  ok(Math.abs(shot.a.y-1.59)<1e-6&&Math.abs(shot.vel.y)<1e-6&&shot.a.z<p.z-3,'horizontal straight flight')
  run(10)
  ok(!live().length&&!shot.o.visible&&shot.a.z>wall.z1,'standard impact on wall without bounce')
  ok(p.hp===p.max,'no distant self damage')
  start();target(4.4);game.fire();run(20)
  ok(bot.hp<400&&p.mastery[0]===p.damage&&p.mastery.length===10,'direct impact and mastery')
  const direct=400-bot.hp
  start();target(4.4);bot.x+=1.1
  game.fire();run(21)
  const splash=400-bot.hp
  ok(splash>0&&splash<direct,'exposed splash')
  start();target(7);game.fire();run(21)
  ok(bot.hp===400,'wall shields the far side from splash')
  start();game.fire();run(9);game.fire(true);run()
  ok(!live().length,'manual airburst in flight')
  start();p.pitch=-1.34;game.fire();run(7)
  const self=p.max-p.hp
  ok(self>0&&p.vy>6.42&&!p.onFloor,'self blast and impulse')
  run(30);const jump=p.y
  ok(jump>1.3&&p.damage===0&&p.mastery.every(n=>n===0),'boost jump without damage credit')
  run(100);ok(p.onFloor,'rocket jump landing')
  start();p.hp=8;p.pitch=-1.34;s.nextLauncher=1
  game.fire();run(8)
  ok(p.dead&&p.killer===p&&p.deaths===1&&p.points===0&&p.kills===0&&p.assists===0&&s.score.join()==='0,0','self death must not award a kill')
  ok(p.launcher===0,'pending selection remains inactive')
  run(360)
  ok(p.launcher===1&&p.ammo[0]===8&&p.backup[0]===40&&p.shield>0,'launcher on respawn')
  start(1);game.fire();run(22)
  const stuck=live()[0]
  ok(stuck.remote&&stuck.stuck&&!stuck.attached&&stuck.vel.lengthSq()===0,'remote sticks to wall')
  ok(!stuck.o.children[1].visible&&stuck.o.children[2].visible,'motor off and fuze lit')
  render(1/30)
  const z=stuck.a.z
  run(60)
  ok(stuck.a.z===z,'stationary remote')
  game.reload();run(185)
  ok(p.ammo[0]===8&&p.backup[0]===39,'remote magazine and partial reload')
  game.equip(1);run(30);game.fire(true)
  ok(live().length===1,'secondary cannot detonate the launcher')
  game.equip(0);run(30);game.fire(true);run()
  ok(!live().length&&!stuck.o.visible,'return to primary and detonate')
  start(1);target(4.8);game.fire();run(22)
  const attached=live()[0]
  ok(attached.attached===bot&&bot.hp===400,'target attachment does not deal immediate damage')
  const x=attached.a.x
  bot.x+=.72;run()
  ok(Math.abs(attached.a.x-x-.72)<.001,'follow moving actor')
  game.fire(true);run()
  ok(bot.hp<400&&p.mastery[0]===p.damage&&p.mastery.length===10,'remote detonation shares launcher mastery')
  start(1)
  for(let j=0;j<6;j++){game.fire();run(50)}
  const oldest=live()[0]
  ok(live().length===6&&live().every(q=>q.stuck),'six planted remotes')
  game.fire();run(24)
  ok(oldest.gone&&live().length===6&&live().every(q=>q!==oldest),'seventh replaces oldest')
  game.fire(true);run()
  ok(!live().length,'whole volley clears')
  start(1);game.fire();run(2699)
  ok(live().length===1,'remote timeout too early')
  run();ok(!s.shots.length,'automatic timeout at 30 seconds')
  start(1);target(4.8);p.boost=1;game.special()
  ok(p.boost===0&&p.ammo[0]===8,'powered rocket uses charge instead of ammunition')
  run(20)
  ok(p.mastery[5]>direct&&!live().length,'powered impact uses the special mastery slot')
  start(1);game.fire();run(23)
  const trap=live()[0]
  game.hurt(p,500,bot,'test');run()
  ok(!live().length&&!trap.o.visible,'owner death removes remotes')
  start(1);game.fire();run(22)
  const last=live()[0]
  s.time=.001;run()
  ok(s.ended&&!s.shots.length&&!last.o.visible,'end of round clears traps')
  world.blocks.pop()
  start(1);p.backup[0]=12
  const pickup={x:p.x,z:p.z,y:2.3,type:'ammo',cd:0,mesh:world.supplies[0].mesh.clone()}
  world.supplies.push(pickup);run()
  ok(p.backup[0]===12&&pickup.mesh.position.y>2.7,'floor below elevated ammo pickup')
  p.y=2.3;run()
  ok(p.backup[0]===40&&pickup.cd>0,'elevated pickup using remote reserve')
  world.supplies.pop()
  start();const shots=[]
  for(let t=0;t<299;t++){
   const before=p.ammo[0];run(1,{fire:true})
   if(before!==p.ammo[0])shots.push(t)
  }
  ok(shots.join()==='0,48,96,144,279','standard cadence '+shots.join())
  render(1/30)
  const gl=renderer.getContext()
  ok(!gl.isContextLost()&&gl.getError()===gl.NO_ERROR,'invalid WebGL frame')
  return {direct,splash,self,jump:+jump.toFixed(2),shots,remoteLimit:6,timeout:30}
 })
 assert.deepEqual(errors,[])
 console.log('Launcher mechanics passed',results)
}finally{await browser.close()}
