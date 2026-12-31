// Loopback only. Three independent browser contexts distinguish shooter,
// enemy and ally. Staging coordinates and health makes hit timing repeatable.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
mkdirSync('qa',{recursive:true})
const runner=spawn('python3',['同网联机.command'],{stdio:['ignore','pipe','inherit'],env:{...process.env,DASH_LOCAL_TEST:'1'}})
const errors=[]
let browser
try{
 const link=(await once(runner.stdout,'data'))[0].toString().match(/http:\/\/[^\s]+/g)[1]
 assert.match(link,/^http:\/\/127\.0\.0\.1:/)
 browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
 const wait=(pg,fn)=>pg.waitForFunction(fn,null,{polling:28,timeout:13500})
 const cmd=(pg,...args)=>pg.evaluate(ids=>{for(const id of ids)lab.choose(id,true);lab.render()},args)
 async function guest(name,role,box){
  const pg=await browser.newPage({viewport:{width:1068,height:528}})
  pg.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  pg.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(link))errors.push(r.url().slice(0,62))})
  await pg.goto(link+'?test')
  await pg.fill('#nickname',name);await pg.click('#goLan')
  await wait(pg,()=>lab.party.room()?.phase==='room')
  await pg.click('#pickKit')
  await wait(pg,()=>lab.ui.desk?.tab==='locker')
  await cmd(pg,'class-'+role,'box-'+box,'pack-use','desk-close')
  await pg.waitForFunction(({role,name,box})=>lab.party.room().members.some(m=>m.role===role&&m.name===name&&m.gear[0]===box),{role,name,box})
  return pg
 }
 const a=await guest('远舟',0,1)
 await a.selectOption('#court','mesa')
 const b=await guest('蓝铠',5,0),c=await guest('榫头',6,0)
 for(const pg of [a,b,c])await wait(pg,()=>lab.party.room()?.members.length===3)
 await b.click('#goLan');await c.click('#goLan')
 await wait(a,()=>lab.party.room().members.filter(b=>b.ready).length===2)
 await a.click('#goLan')
 for(const pg of [a,b,c])await wait(pg,()=>lab.s.lan&&lab.s.fighters.filter(b=>b.netPose&&b.peer).length===2)
 const position=(pg,x,z,yaw,pitch)=>pg.evaluate(({x,z,yaw,pitch})=>{
  Object.assign(lab.p,{x,y:0,z,yaw,pitch,inBase:false,shield:0,vx:0,vy:0,vz:0})
 },{x,z,yaw,pitch})
 await position(a,0,7,0,-.034);await position(b,0,-7,Math.PI,-.06);await position(c,2.4,4.1,0,-.14)
 await wait(a,()=>lab.s.fighters.some(f=>f.i&&f.peer&&f.name==='蓝铠'&&Math.abs(f.z+7)<.05&&!f.shield))
 assert.deepEqual(await a.evaluate(()=>[lab.p.launcher,lab.p.type,lab.p.team]),[1,0,0])
 await cmd(a,'cmd2')
 await wait(c,()=>lab.s.notes.some(e=>e.msg.includes('右侧包抄')))
 assert(!await b.evaluate(()=>lab.s.notes.some(e=>e.msg.includes('右侧包抄'))))
 console.log('PASS team-only command')
 await b.evaluate(()=>{
  window.movingFrames=0
  const watch=()=>{if(lab.s.lan&&[...lab.s.lan.field.rounds.values()].some(q=>!q.stuck))movingFrames++;requestAnimationFrame(watch)}
  requestAnimationFrame(watch)
 })
 await a.evaluate(()=>lab.game.fire())
 await wait(a,()=>lab.s.shots.some(q=>q.remote&&q.attached))
 for(const pg of [b,c])await wait(pg,()=>[...lab.s.lan.field.rounds.values()].some(q=>q.stuck&&q.o.visible&&q.remote))
 assert.equal(await b.evaluate(()=>lab.p.hp),180)
 assert(await b.evaluate(()=>movingFrames>0))
 const prev=await c.evaluate(()=>[...lab.s.lan.field.rounds.values()][0].a.x)
 await position(b,1.75,-7,Math.PI,-.05)
 await c.waitForFunction(prev=>[...lab.s.lan.field.rounds.values()][0].a.x>prev+1.3,prev)
 await a.screenshot({path:'qa/同网附着.jpg',quality:92})
 await a.evaluate(()=>lab.game.fire(true))
 for(const pg of [b,c])await wait(pg,()=>lab.s.lan.field.rounds.size===0)
 await wait(b,()=>lab.p.hp===31)
 await wait(a,()=>lab.p.damage===149)
 console.log('PASS visible rocket, moving attachment, detonate, one confirmed 149 HP hit')
 await position(a,.65,3,.24,-.26);await position(b,1.1,-3,Math.PI,-.13)
 await a.evaluate(()=>{lab.p.hp=86;lab.p.backup[0]=2})
 await wait(c,()=>lab.s.fighters.some(f=>f.peer&&f.i&&f.name==='远舟'&&f.hp===86))
 await c.evaluate(()=>lab.game.fire(true))
 await wait(c,()=>!!lab.s.station)
 for(const pg of [a,b])await wait(pg,()=>!![...lab.s.lan.field.stations.values()][0]?.model.root.visible)
 assert.equal(await a.evaluate(()=>[...lab.s.lan.field.stations.values()][0].enemy),false)
 assert.equal(await b.evaluate(()=>[...lab.s.lan.field.stations.values()][0].enemy),true)
 await wait(a,()=>lab.p.hp>86&&lab.p.backup[0]>2)
 await wait(c,()=>lab.p.heals>=12)
 await c.evaluate(()=>{lab.p.boost=1;lab.game.special()})
 for(const pg of [a,b])await wait(pg,()=>[...lab.s.lan.field.stations.values()][0]?.radius===6)
 await a.evaluate(()=>{lab.p.yaw=-.65;lab.p.pitch=-.21})
 await a.screenshot({path:'qa/同网补给.jpg',quality:93})
 assert.equal(await b.evaluate(()=>lab.p.hp),31)
 console.log('PASS station, healing, ammo, overclock, enemy exclusion')
 // A confirmed ally heal followed by a frag also awards the healer an assist.
 await a.evaluate(()=>{const n=lab.s.fighters.find(b=>b.i&&b.peer&&b.team!==lab.p.team);lab.game.hurt(n,120,lab.p,'标准火箭筒')})
 await wait(c,()=>lab.p.assists===1)
 await wait(a,()=>lab.p.kills===1&&lab.s.score[0]===1)
 await b.evaluate(()=>{
  lab.p.dead=.001;lab.game.tick(1/90,{forward:0,right:0})
  Object.assign(lab.p,{x:.5,z:-1.3,y:0,yaw:Math.PI,pitch:-.06,draw:0,shield:0,inBase:false,delay:0})
 })
 await wait(b,()=>lab.s.fighters.some(f=>f.i&&f.peer&&f.name==='远舟'&&Math.abs(f.z-3)<.05))
 await b.evaluate(()=>lab.game.fire())
 await wait(b,()=>lab.p.damage>0)
 await b.waitForTimeout(380)
 await b.evaluate(()=>lab.game.fire(true))
 await wait(a,()=>lab.p.knock>0||lab.p.vy>0)
 assert.deepEqual(errors,[])
 console.log('PASS heal assist, flame stream, knockback')
}finally{
 if(runner.exitCode===null){const exit=once(runner,'exit');runner.kill('SIGINT');await exit}
 if(browser)await browser.close()
}
