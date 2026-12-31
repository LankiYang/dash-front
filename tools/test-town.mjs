import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const url=new URL('../大冲锋.html?test',import.meta.url).href
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const errors=[]
try{
 for(let mobile of [false,true]){
  const W=mobile?844:1280,H=mobile?390:576,page=await browser.newPage({viewport:{width:W,height:H},offline:true,isMobile:mobile,hasTouch:mobile})
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1})
  await page.goto(url)
  await page.waitForFunction(()=>!!window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50,timeout:12000})
  const draw=async()=>page.evaluate(()=>lab.render())
  const hit=async(x,y)=>{
   const k=Math.min(W/1280,H/576),cx=(x-640)*k+W/2,cy=(y-288)*k+H/2
   if(mobile)await page.touchscreen.tap(cx,cy);else await page.mouse.click(cx,cy)
   await draw()
  }
  const snap=async name=>{if(!mobile)await page.screenshot({path:'qa/'+name+'.png'})}
  const panel=async name=>assert.equal(await page.evaluate(()=>lab.ui.panel),name)
  await draw()
  await snap('风车小镇白天')
  await hit(268,365);assert(await page.evaluate(()=>lab.ui.night&&lab.world.skybox.material.uniforms.night.value===1))
  await snap('风车小镇夜间')
  await hit(122,365);await panel('atlas');await snap('风车小镇战术地图')
  const aerial=async value=>{
   if(mobile)await hit(1005,77)
   else {await page.keyboard.press('v');await draw()}
   await panel('atlas');assert.equal(await page.evaluate(()=>lab.ui.aerial),value)
  }
  await aerial(true);await snap('风车小镇夜间俯视')
  await aerial(false)
  await hit(903,493);await panel('')
  await hit(1052,494);await panel('job');await hit(342,501)
  assert(await page.evaluate(()=>lab.p.launcher===1&&lab.p.ammo[0]===8&&lab.p.backup[0]===40))
  await snap('火箭筒选择')
  await hit(165,501);assert(await page.evaluate(()=>lab.p.launcher===0&&lab.p.ammo[0]===4))
  await hit(1060,502);await panel('')
  await hit(268,365);assert(await page.evaluate(()=>!lab.ui.night))
  await page.evaluate(()=>lab.go(false));await draw()
  if(mobile)await page.touchscreen.tap(40,33);else await page.keyboard.press('g')
  await draw();await panel('atlas')
  await hit(1005,77);assert(await page.evaluate(()=>lab.ui.aerial));await snap('风车小镇实景俯视')
  await aerial(false)
  if(mobile)await hit(903,493);else await page.keyboard.press('g')
  await draw();await panel('')
  if(!mobile){
   const route=await page.evaluate(()=>{
    const {s,p,game,world,ui}=lab
    const result=[]
    function check(pass,msg){
     if(!pass)throw Error(msg+' '+[p.x,p.y,p.z])
    }
    function run(x,z){
     const max=Math.ceil(Math.hypot(x-p.x,z-p.z)*18)+52
     for(let i=0;i<max;i++){
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
      if(d<.063)return
      game.tick(1/90,{forward:-dz/Math.max(.46,d),right:dx/Math.max(.46,d)})
     }
     check(false,'blocked to '+x+','+z)
    }
    for(const sign of [1,-1]){
     game.start()
     for(const b of s.fighters.slice(1))b.dead=999
     const place=(x,z)=>Object.assign(p,{x:x*sign,z:z*sign,y:0,yaw:0,vx:0,vy:0,vz:0,onFloor:true})
     const walk=(x,z)=>run(x*sign,z*sign)
     const supply=(type,x,z,level=0)=>{
      const item=world.supplies.find(a=>a.type===type&&Math.hypot(a.x-sign*x,a.z-sign*z)<.45&&Math.abs((a.y||0)-level)<.15)
      check(item,'missing '+type+' at '+[sign*x,level,sign*z])
      return item
     }
     const upstairs=supply('heal',-10.2,4.8,2.913),arch=supply('heal',-4.28,5.1)
     const alley=supply('ammo',-8.4,12.1)
     // The central routes turn through 180 degrees. The depot offsets differ.
     const depot=sign>0?12.6:8.65
     place(depot,28);p.hp=71;p.backup[0]=0
     walk(depot,23)
     check(p.hp===p.max&&p.backup[0]===30,'vehicle supplies')
     walk(depot,23.3);walk(0,23.3)
     place(depot,28);walk(depot-4.6,28)
     place(-4.3,12.3);p.hp=61
     walk(-4.3,4.8)
     check(Math.abs(p.y-2.913)<.06,'top of front steps')
     check(p.hp===61&&arch.cd<=0,'upstairs player took arch medkit')
     walk(-12.65,4.8)
     check(p.y>2.87&&p.hp===p.max&&upstairs.cd>0,'gallery pickup')
     walk(-12.65,12.4)
     check(p.y<.08,'bottom of back steps')
     walk(-15.2,12.4);walk(-15.2,0);walk(-2.9,0)
     check(p.y<.08,'fountain ground')
     place(-15.2,12.38)
     p.backup[0]=0
     walk(0,12.38)
     check(p.y<.08&&p.backup[0]===30&&alley.cd>0,'left cross alley ammo')
     walk(0,12.75);walk(10.15,12.75)
     check(p.y<.08,'right cross alley')
     // Reset just these pickups so a cooldown cannot hide a vertical pickup bug.
     upstairs.cd=arch.cd=0
     place(-10.2,4.8);p.hp=25
     walk(-8.1,4.8)
     check(p.y<.08&&p.hp===25&&upstairs.cd<=0,'ground player took balcony medkit')
     walk(-4.28,5.1)
     check(p.y<.08&&p.hp===p.max&&arch.cd>0,'ground arch pickup')
     place(4,0);p.backup[0]=0
     walk(19.19,sign>0?0:.86)
     check(p.backup[0]===30,'fountain cross street ammunition')
     result.push({side:sign,seconds:s.elapsed.toFixed(2)})
    }
    ui.clean=true
    return result
   })
   console.log('Both vehicle exits, gallery and rear stairs, two cross alleys, supplies on separate levels',route)
   for(let [name,x,y,z,yaw,pitch] of [
    ['车内补给',7.96,0,28,-1.68,-.195],
    ['二楼连廊',-13.07,2.915,5.47,-1.54,-.23],
    ['二楼俯瞰',-4.3,2.913,4.64,-.76,-.35],
    ['楼下拱门',.35,0,5.48,1.24,-.079],
    ['夜间喷泉',-1.26,0,8.04,-.184,-.03]
   ]){
    await page.evaluate(([name,x,y,z,yaw,pitch])=>{
     const {ui,game,choose,s,p,render}=lab
     game.start();s.elapsed=9
     for(const b of s.fighters.slice(1))b.dead=2
     if(name==='夜间喷泉')choose('lighting')
     Object.assign(p,{x,y,z,yaw,pitch});render()
    },[name,x,y,z,yaw,pitch])
    await snap(name)
   }
  }
  await page.close()
 }
 assert.deepEqual(errors,[])
 console.log('Desktop & touch controls, launchers and lighting passed.')
}finally{await browser.close()}
