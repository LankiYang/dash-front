// Offline integration. Use real controls for interaction, staged positions,
// clocks and damage for the long waits, and the complete game's collision,
// round and victory logic throughout.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {arenas,modes,canPlay} from '../src/rules.js'
mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 for(const mobile of [false,true]){
  const errors=[]
  const page=await browser.newPage({offline:true,viewport:mobile?{width:844,height:390}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,80))})
  await page.addInitScript(()=>{
   window.requestAnimationFrame=()=>1
   let seed=47325
   Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
   HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve()
  })
  await page.goto(pathToFileURL('大冲锋.html').href+'?test')
  const check=(fn,arg)=>page.evaluate(fn,arg)
  const photo=async name=>{
   await check(()=>lab.render())
   await page.screenshot({path:'qa/'+(mobile?'手机-':'')+name+'.jpg',quality:92})
  }
  await check(()=>{
   const {s,p,ui,game,world}=lab
   window.assert=(truth,message)=>{if(!truth)throw Error('['+world.id+' '+s.mode+' '+s.round+'] '+message)}
   window.where=(b,x,z,props={})=>Object.assign(b,{x,y:0,z,vx:0,vy:0,vz:0,onFloor:true,dead:0,inBase:false,shield:0,leaving:false,think:1e5,delay:b.i?1e5:0,target:null,dir:[0,0],...props})
   window.freeze=()=>{for(const b of s.fighters.slice(1))Object.assign(b,{think:1e5,delay:1e5,target:null,dir:[0,0],leaving:false})}
   window.step=(n=1,params={})=>{for(let k=0;k<n;k++)game.tick(1/60,{forward:0,right:0,...params})}
   window.next=()=>{assert(s.intermission>0,'missing intermission');step(193);freeze()}
   window.begin=(map,mode,role=2,goal)=>{
    if(ui.mode!=='ready')lab.choose('home',true)
    if(world.id!==map)lab.choose(map,true)
    if(goal)s.goals[mode]=goal
    s.nextClass=role;lab.choose(mode,true);lab.choose('play',true);freeze()
    assert(world.id===map&&s.mode===mode&&p.type===role&&ui.mode==='playing','failed to start '+map+' '+mode)
   }
   window.eliminate=(b,src=b.team?p:s.fighters[5])=>{
    b.shield=0;b.inBase=false
    game.hurt(b,1e5,src,'测试命中')
    assert(b.dead>0,'expected death '+b.i)
   }
  })
  const cdp=mobile?await page.context().newCDPSession(page):null
  const hold=async down=>{
   if(!mobile){await page.keyboard[down?'down':'up']('e');return}
   if(down){
    const at=await check(()=>{
     const {display}=lab
     const {w,h}=display.size()
     for(let i=h-46;i>0;i-=5)for(let j=w-12;j>0;j-=5)if(display.get(j,i)==='special'){
      return {x:j*innerWidth/w,y:i*innerHeight/h}
     }
     throw Error('missing touch interaction')
    })
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...at,id:1}]})
   }else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  if(!mobile){
   const pairs=Object.keys(arenas).flatMap(a=>Object.keys(modes).filter(m=>canPlay(m,a)).map(m=>[a,m]))
   assert.equal(pairs.length,25)
   await check(pairs=>{
    for(const [a,m] of pairs){
     begin(a,m)
     step(2)
     const {s,p}=lab
     assert(!s.ended&&!p.dead&&p.hp>0&&s.score.join(',')==='0,0'&&s.time>0,'state on entry')
     assert(s.fighters.every(b=>[b.x,b.y,b.z,b.hp].every(Number.isFinite)),'non-finite spawn')
     lab.render()
    }
   },pairs)
   console.log('PASS all 25 offline map and mode combinations start and render')
  }
  await check(()=>{
   const {s,p,game}=lab
   begin('town','tdm',2,25)
   s.score[0]=s.goal-1;eliminate(s.fighters[5])
   assert(s.ended&&s.score[0]===25&&p.kills===1,'team victory')
   begin('town','zone',2,40)
   where(p,0,3)
   for(const b of s.fighters.slice(1))b.dead=100
   step(246)
   assert(s.zone.owner===0&&s.score[0]===1&&p.capture===1,'own zone')
   where(s.fighters[5],1.2,3)
   step(90)
   assert(s.zone.contested&&s.score[0]===1,'contest stops accrual')
   s.fighters[5].dead=100
   s.score[0]=39;step(65)
   assert(s.ended&&s.score[0]===40,'zone win')
   begin('mesa','knife',2,25)
   assert(s.fighters.every(b=>b.weapon===2),'melee slots')
   p.boost=1;game.special();game.equip(0)
   assert(!p.dash&&p.weapon===2,'no guns or abilities')
   where(p,0,4,{yaw:0,pitch:0})
   const b=s.fighters[5];where(b,0,2.52,{hp:10})
   step(28,{fire:true})
   assert(b.dead&&s.score[0]===1,'knife hit')
   begin('mesa','wipe',2,3)
   eliminate(p);step(265)
   assert(p.dead&&!s.ended&&!s.intermission,'no respawn mid-round')
   s.time=.001;step()
   assert(s.score[1]===1,'survivors tiebreak')
   next()
   assert(!p.dead&&s.round===2,'next round revives')
   for(const b of s.fighters.slice(5))eliminate(b)
   step();next()
   assert(s.score.join(',')==='1,1'&&s.round===3,'decider')
   for(const b of s.fighters.slice(5))eliminate(b)
   step()
   assert(s.ended&&s.history.length===3&&s.score[0]===2,'wipe win')
   begin('mesa','guard',2,3)
   assert(s.captains[0]===p&&s.fighters.filter(b=>b.weapon===0).length===2,'two gunners')
  })
  await photo('王牌护卫')
  await check(()=>{
   const {s,p,game}=lab
   const previous=s.captains[1]
   eliminate(previous);step();next()
   assert(p.weapon===2&&previous!==s.captains[1]&&s.captains[0]===s.fighters[1],'rotate captains')
   game.equip(0);assert(p.weapon===2,'escort cannot equip gun')
   s.captains[1].hp=4;s.time=.001;step()
   assert(s.ended&&s.history.length===2&&s.score[0]===2,'early win, hp fraction')
   begin('farm','push',0,3)
   const c=s.carts[0],x=c.x+2.38,z=c.z+3.42
   where(p,x,z,{y:.76,yaw:Math.atan2(x-c.x,z-c.z),pitch:-.27})
   step()
  })
  await photo('双车竞速')
  await check(()=>{
   const {s,p}=lab,c=s.carts[0]
   where(p,c.x,c.z+1.75,{y:c.y,hp:p.max-32})
   p.backup[0]=0
   step(61)
   assert(c.crew===1&&c.speed===.94&&c.withPlayer&&p.hp===p.max-25&&p.backup[0]>0&&p.pushTime===1,'cart heal, stock and scoring '+JSON.stringify([c.crew,c.speed,p.hp,p.max,p.backup[0],p.pushTime]))
   where(s.fighters[1],c.x-1.3,c.z,{y:c.y})
   where(s.fighters[2],c.x,c.z-1.4,{y:c.y})
   step()
   assert(c.crew===3&&c.speed===1.53,'escort speed')
   where(s.fighters[5],c.x+1.38,c.z,{y:c.y})
   const at=c.position
   step(5);assert(c.blocked&&!c.speed&&c.position===at,'interception')
   c.position=c.path.length;step()
   assert(s.score[0]===1&&s.intermission>0,'finish line')
   next()
   assert(s.carts[0].position<.05,'fresh cart')
   s.carts[1].position=4;s.time=.001;step();next()
   assert(s.round===3&&s.score.join(',')==='1,1','cart time and score')
   s.carts[0].position=s.carts[0].path.length;step()
   assert(s.ended&&s.score[0]===2,'convoy result')
   begin('dock','bomb',2,3)
   assert(s.bomb.offense===1,'blue attacks first')
   const site=s.bomb.sites[0]
   where(s.fighters[5],site.x,site.z+.8)
   step(136)
   assert(s.bomb.active===site&&s.time>31.9,'arming A')
   for(const b of s.fighters.slice(5))eliminate(b)
   where(p,site.x+.2,site.z+2.86,{yaw:.1,pitch:-.41})
   step(289)
   assert(!s.intermission&&s.bomb.near&&s.bomb.playerAction==='拆除','device remains active')
  })
  await photo('据点爆破')
  await hold(true)
  await check(()=>{
   assert(lab.input().use,'hold E')
   step(94,lab.input());assert(lab.s.bomb.disarm>.48,'disarm')
  })
  await photo('拆除装置')
  await hold(false)
  await check(()=>{
   step(1,lab.input())
   assert(!lab.input().use&&!lab.s.bomb.disarm,'release resets')
  })
  await hold(true)
  await check(()=>{
   const {p,s}=lab
   step(181,lab.input())
   assert(p.relay===1&&s.score[0]===1&&s.intermission>0,'disarm awards point')
  })
  await hold(false)
  await check(()=>{
   const {s,p}=lab
   next()
   assert(s.bomb.offense===0,'switch sides')
   where(p,12,1.9,{yaw:0,pitch:-.2});step()
   assert(s.bomb.playerAction==='启动','arm B')
  })
  await photo('启动装置')
  await hold(true)
  await check(()=>{
   const {s,p}=lab
   step(136,lab.input())
   assert(s.bomb.active===s.bomb.sites[1]&&p.relay===2,'B armed')
   s.time=.003;step()
   assert(s.score[0]===2&&s.ended&&s.history[1].reason.includes('引爆'),'bomb victory')
  })
  await hold(false)
  console.log('PASS',mobile?'touch':'desktop','team, zone, melee, wipe, guard, escort, both relay sites')
  await check(()=>{
   const {s,p,game}=lab
   begin('dock','drill',2,60)
   const f=s.fighters[6],x=f.x
   step(25)
   assert(f.x!==x&&s.fighters[1].hp<s.fighters[1].max,'moving and friendly targets')
   s.nextClass=3;game.refit()
   assert(p.type===3&&s.time<60&&p.boost===1,'training refit')
   s.time=.001;step();assert(s.ended,'training timeout')
   begin('dock','raid',2,5000)
   where(p,0,1.34)
   const a=s.raid.unit
   for(const b of s.fighters.slice(6))b.dead=60
   const aim=()=>{
    const x=a.x+Math.sin(a.yaw)*1.22,z=a.z+Math.cos(a.yaw)*1.22
    p.yaw=Math.atan2(p.x-x,p.z-z)
    p.pitch=Math.atan2(a.y+1.47-p.y-1.59,Math.hypot(p.x-x,p.z-z))
   }
   aim();step(1,{fire:true})
   assert(p.damage>0&&s.headHit>0,'rifle strike on front lens')
   step(270);aim()
   assert(s.raid.warnings.some(e=>e.kind==='blast'&&e.owner===0),'first warning')
  })
  await photo('机甲来袭')
  await check(()=>{
   const {p,s}=lab,u=s.raid.unit
   const health=p.hp
   step(100)
   assert(p.hp<health,'blast follows warning')
   u.hp=u.max*.66;step()
   assert(s.raid.phase===2&&!s.fighters[6].dead,'stage 2 reinforcements')
   u.hp=u.max*.32;s.raid.next=.005;step()
   assert(s.raid.phase===3&&s.raid.warnings.some(w=>w.kind==='beam'),'stage 3 beam')
   eliminate(u);step();assert(s.ended&&s.score[0]===1,'raid clear')
   begin('dock','raid',2,5000)
   for(const b of s.fighters.slice(0,5))eliminate(b)
   step();assert(s.ended&&s.score[1]===1,'raid wipe')
   begin('mesa','evac',2,50)
   for(const [j,b] of s.fighters.slice(5).entries())where(b,j*2-2.14,9.16-j*.61,{yaw:0})
   p.yaw=.12;p.pitch=-.06
  })
  await photo('追猎机')
  await check(()=>{
   lab.choose('atlas',true)
   lab.choose('aerial',true)
  })
  await photo('赤沙驿站战术图')
  await check(()=>{
   lab.choose('back',true)
   window.injure=()=>{
    const {p,s}=lab
    for(const b of s.fighters.slice(5))b.dead=360
    for(const b of s.fighters.slice(2,5))where(b,4,19+b.i*.44)
    const a=s.fighters[1];where(a,-.5,p.z-2)
    eliminate(a);p.yaw=.18;p.pitch=-.46;step(2)
    assert(s.evac.near===a,'reachable patient')
   }
   injure()
  })
  await photo('队友倒地')
  await hold(true)
  await check(()=>{
   step(70,lab.input())
   assert(lab.s.fighters[1].dead&&lab.s.fighters[1].help>.5,'revive in progress')
  })
  await photo('救援倒地队友')
  await hold(false)
  await check(()=>{
   step(2)
   assert(lab.s.fighters[1].help===0,'revive cancelled')
  })
  await hold(true)
  await check(()=>{
   step(131,lab.input())
   const {p,s}=lab,o=s.fighters[1]
   assert(!o.dead&&o.hp===Math.ceil(o.max*.6)&&p.rescues===1&&o.shield>2.1,'normal revival')
  })
  await hold(false)
  await check(()=>{
   begin('mesa','evac',3,50)
   injure();step(70,{use:true})
   const {p,s}=lab
   assert(p.rescues===1&&s.evac.revives===1,'medic shortens revival')
   s.elapsed=17;s.time=72;step()
   assert(s.evac.phase===2,'second wave')
   s.elapsed=50;s.time=39
   where(p,1.2,-5.7,{pitch:.22,yaw:.091});step()
   assert(s.evac.landed&&s.evac.phase===3&&s.time>38.9,'pickup arrived')
  })
  await photo('沙海撤离')
  await check(()=>{
   const {s,p}=lab,q=s.evac,b=s.fighters[5]
   where(p,q.pad.x,q.pad.z)
   step(60);assert(q.inside&&q.board>.43,'boarding advances')
   const old=q.board
   where(b,q.pad.x+1,q.pad.z,{delay:60})
   step(15);assert(q.blocked&&q.board===old,'pursuer blocks boarding')
   b.dead=30;step(73);assert(s.ended&&q.reason==='撤离成功'&&s.score[0]===1,'boarding win')
   begin('mesa','evac',2,50);s.time=.002;step()
   assert(s.ended&&s.evac.reason==='错过接应'&&s.score[1]===1,'missed helicopter')
   begin('mesa','evac',2,50)
   for(const b of s.fighters.slice(0,5))eliminate(b)
   step();assert(s.ended&&s.evac.reason==='全队倒下','squad down')
  })
  assert.deepEqual(errors,[])
  console.log('PASS',mobile?'touch':'desktop','drill, lens, boss phases and defeat, rescue, blocking, extraction and failure')
  await page.close()
 }
}finally{await browser.close()}
