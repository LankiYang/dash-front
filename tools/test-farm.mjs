import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {farmBases,insideFarmBase,farmRefills} from '../src/farmPlan.js'
import {farmPhysics} from '../src/farmPhysics.js'
const physics=farmPhysics()
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const errors=[]
mkdirSync('qa',{recursive:true})
const root=process.env.TEST?'.review/farm/':'qa/'
try{
 for(const mobile of [false,true]){
  const width=mobile?844:1440,height=mobile?390:810
  const page=await browser.newPage({offline:true,viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
  await page.addInitScript(()=>{
   window.requestAnimationFrame=()=>1
   let state=29
   Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  })
  const path=process.env.TEST||(mobile?'金色农场.html':'大冲锋.html')
  await page.goto(pathToFileURL(path).href+'?test'+(mobile&&process.env.TEST?'#farm':''))
  await page.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50,timeout:12000})
  const draw=()=>page.evaluate(()=>lab.render())
  const k=Math.min(width/1280,height/576),bottom=height/k
  const click=async(x,y)=>{
   if(mobile)await page.touchscreen.tap(x*k,y*k)
   else await page.mouse.click(x*k,y*k)
   await draw()
  }
  const snap=async name=>{
   await draw()
   await page.screenshot({path:root+'金色农场'+(mobile?'触控':'')+name+'.jpg',quality:92})
  }
  const check=async(fn,label)=>assert(await page.evaluate(fn),label)
  if(!mobile){
   await check(()=>lab.world.id==='town','standard entry')
   await click(330,bottom-306-(bottom-576)*.29)
  }
  await check(()=>lab.world.id==='farm'&&lab.ui.mode==='ready','farm entry')
  await page.waitForFunction(()=>{
   const scene=lab.scene.getObjectByName('金色农场')
   return scene?.children.length===17&&scene.children.every(mesh=>mesh.material.uniforms.baseMap.value.image?.width>0)
  },null,{polling:50,timeout:10000})
  await snap('备战')
  await click(335,bottom-157-(bottom-576)*.11)
  await check(()=>lab.s.mode==='zone'&&lab.s.goal===80&&lab.s.zone.y>.05,'farm zone')
  await click(144,bottom-211-(bottom-576)*.18)
  await check(()=>lab.ui.panel==='atlas','tactical diagram')
  await snap('战术图')
  await click(1005,bottom/2-211)
  await check(()=>lab.ui.aerial,'overhead')
  await snap('实景图')
  await click(903,bottom/2+205)
  await click(268,bottom-211-(bottom-576)*.18)
  await check(()=>lab.ui.night&&lab.world.skybox.material.uniforms.night.value===1,'night')
  await snap('夜景')
  await click(268,bottom-211-(bottom-576)*.18)
  await click(333,bottom-63)
  await check(()=>lab.ui.mode==='playing','deploy')
  await page.evaluate(()=>document.exitPointerLock?.())
  await page.evaluate(()=>lab.go(false))
  await snap('出车')
  if(mobile){
   const dev=await page.context().newCDPSession(page)
   const send=(type,x,y)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]})
   await send('touchStart',110,290);await send('touchMove',110,232)
   await page.evaluate(()=>{for(let i=0;i<93;i++)lab.game.tick(1/90,lab.input())})
   await send('touchEnd')
   await check(()=>!lab.p.inBase&&lab.p.x< -16.4,'touch walk through west exit')
   await snap('对战')
  }else{
   const data=await page.evaluate(bases=>{
    const {game,s,p,world,ui,render}=lab
    const rows=[]
    const ok=(v,msg)=>{if(!v)throw Error(msg)}
    const tick=(n=1,cmd={})=>{for(let a=0;a<n;a++)game.tick(1/90,{forward:0,right:0,...cmd})}
    const sample=()=>rows.push(s.fighters.map(({team,x,y,z,shield,exitIndex})=>({team,x,y,z,shield,exitIndex})))
    for(const mode of ['tdm','zone']){
     game.start(mode);sample()
     for(let n=0;n<10;n++){
      for(const a of s.fighters){a.dead=.001;a.deaths++;a.inBase=false}
      tick();sample()
     }
     for(let i=0;i<7;i++){
      s.nextClass=i;game.start(mode)
      const start=p.x
      tick(92,{forward:1})
      ok(!p.inBase&&Math.abs(p.x-start)>3.8&&p.y>-.5,'blocked class '+i)
     }
     s.nextClass=0;game.start(mode)
     const foe=s.fighters[5]
     game.hurt(p,999,foe,'test')
     ok(p.hp===p.max,'spawn protection')
     game.fire();game.equip(1)
     ok(p.shield===0&&p.baseCooldown>2,'weapon switch must not mask a shot')
     game.hurt(p,1,foe,'test')
     ok(p.hp===p.max-1,'return fire')
     for(const team of [0,1])for(const exit of [0,1]){
      game.start(mode)
      const a=s.fighters[5*team],f=s.fighters[5*(1-team)],base=bases[team]
      for(const b of s.fighters)if(b!==a&&b!==f)b.dead=10
      Object.assign(f,{x:base.doors[exit]+Math.sign(base.doors[exit]-base.x),z:base.threshold,y:.1})
      a.dead=.001;tick()
      ok(a.exitIndex!==exit,'camped exit '+team+' '+exit)
     }
    }
    game.start('zone')
    for(const a of s.fighters.slice(1))a.dead=12
    Object.assign(p,{x:.22,z:.05,y:s.zone.y,yaw:0})
    tick(391)
    ok(s.zone.owner===0&&s.score[0]>=1,'capture scoring')
    game.start('tdm')
    tick(390,{forward:1})
    game.hurt(p,999,s.fighters[6],'机枪')
    ok(p.dead===4,'death')
    tick(120)
    return {rows,refills:world.supplies.length}
   },farmBases)
   assert.equal(data.refills,farmRefills.length)
   for(const row of data.rows){
    assert.equal(row.length,10)
    for(const [i,b] of row.entries()){
     assert(insideFarmBase(b.x,b.y,b.z,b.team)&&b.shield>=2.72)
     assert(Math.abs(physics.ground(b.x,b.z,1)-b.y)<.04&&physics.clear(b.x,b.z,b.y,.38))
     for(const other of row.slice(i+1))assert(Math.hypot(b.x-other.x,b.z-other.z)>.78,'stacked spawn')
    }
   }
   await snap('阵亡')
   await page.evaluate(()=>{for(let i=0;i<243;i++)lab.game.tick(1/90,{forward:0,right:0})})
   await check(()=>!lab.p.dead&&lab.p.inBase&&lab.p.shield>2.65&&lab.p.hp===lab.p.max,'4 s respawn')
   await snap('复活')
   const run=await page.evaluate(()=>{
    const {s,game,world,p}=lab
    const report=[]
    for(const mode of ['tdm','zone']){
     game.start(mode)
     const nearest=s.fighters.map(()=>100)
     for(let i=0;i<32*90;i++){
      game.tick(1/90,{forward:0,right:0})
      for(const b of s.fighters.slice(1)){
       if(!Number.isFinite(b.y)||b.y< -3.99)throw Error('fell below ground')
       nearest[b.i]=Math.min(nearest[b.i],Math.hypot(b.x,b.z))
      }
     }
     report.push({mode,nearest:nearest.slice(1).map(Math.round),kills:s.fighters.reduce((v,b)=>v+b.kills,0)})
    }
    Object.assign(p,{x:-7.5,y:.08,z:0,yaw:-Math.PI/2,pitch:-.04,inBase:false,shield:0})
    return report
   })
   for(const row of run){
    assert(Math.min(...row.nearest.slice(0,4))<11&&Math.min(...row.nearest.slice(4))<11,JSON.stringify(row))
    assert(row.kills>0,JSON.stringify(row))
   }
   console.log('Verified '+data.rows.length*10+' spawns, all classes, both modes, four camped doors, AI',run)
   await snap('对战')
  }
  await page.evaluate(()=>{lab.choose('home');lab.render()})
  await click(125,bottom-306-(bottom-576)*.29)
  await check(()=>lab.world.id==='town'&&!lab.scene.getObjectByName('金色农场')&&lab.world.blocks.length>0&&lab.s.fighters.every(b=>!b.inBase),'town reset')
  await page.evaluate(()=>{lab.game.start('zone');lab.render()})
  await check(()=>lab.s.zone.y===0&&lab.p.z<30,'town objective')
  await page.keyboard.press('n');await draw()
  await check(()=>lab.world.id==='farm'&&lab.p.inBase&&lab.world.blocks.length===0,'keyboard select')
  await page.evaluate(()=>{lab.choose('tdm');lab.go(false);lab.s.ended=true;lab.choose('restart',true);lab.render()})
  await check(()=>lab.p.inBase&&lab.world.id==='farm'&&lab.s.mode==='tdm'&&!lab.s.ended,'replay')
  assert.deepEqual(errors,[])
  await page.close()
 }
 console.log('Offline map switching, farm controls and replays passed')
}finally{await browser.close()}
