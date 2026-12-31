import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {builds,hitVolume} from '../src/hitVolumes.js'
import {kits} from '../src/loadout.js'
import {farmCombat} from '../src/farmBots.js'
import {farmPhysics} from '../src/farmPhysics.js'

// Intersect rays with all seven outfits at five headings, with and without
// cover, including a side ray that should miss the slimmer figures.
for(let type=0;type<7;type++)for(const yaw of [-1,0,1,2,3]){
 const [height]=builds[type]
 const b={x:0,y:0,z:0,yaw,type,i:1,carry:0}
 const dir={x:0,y:0,z:-20}
 const shot=(x,y,t=1)=>hitVolume({x,y,z:10},dir,b,0,t)
 assert(shot(0,height)?.head,'head '+type)
 assert.equal(shot(0,1.2)?.head,false)
 assert(!shot(0,height,.4))
 assert(!shot(0,height+.28))
 if(yaw===0){
  assert.equal(!!shot(.327,1.34),[0,1,5].includes(type),'shoulder width '+type)
  assert.equal(!!shot(0,1.775),type!==6,'head height '+type)
 }
}
const nav=farmCombat(farmPhysics())
for(const team of [0,1])for(const mode of ['tdm','zone'])for(let slot=1;slot<5;slot++){
 const paths=[0,2,1,3].map(route=>{
  const b={i:slot+team*5,team,onFloor:true,vy:0,clock:0,deaths:0,route}
  const state={mode,fighters:[b],zone:{owner:-1,progress:0}}
  nav.spawn(b,state,true)
  const path=[]
  for(let j=0;j<90*20;j++){
   b.clock+=1/90
   if(j%15===0){
    const [x,z]=nav.steer(b,state),speed=3.97/Math.max(1,Math.hypot(x,z))
    b.vx=x*speed;b.vz=z*speed;path.push([b.x,b.z])
   }
   nav.walk(b,1/90)
  }
  assert(!b.inBase&&!b.leaving)
  return path
 })
 for(let i=1;i<4;i++)for(let k=0;k<i;k++){
  const delta=Math.max(...paths[i].map(([x,z],j)=>Math.hypot(x-paths[k][j][0],z-paths[k][j][1])))
  assert(delta>1,'orders '+[team,mode,slot,i,k,delta])
 }
}
console.log('35 hit profiles and 64 farm paths passed')
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-webgl']})
try{
 const page=await b.newPage({offline:true,viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,160))})
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>1})
 await page.goto(pathToFileURL('大冲锋.html').href+'?test')
 await page.waitForFunction(()=>window.lab,null,{polling:100})
 await page.evaluate(kits=>{
  const {game,ui,p,s,render,choose,go,renderer}=lab
  const check=(ok,m)=>{if(!ok)throw Error(m)}
  const tick=(n=1)=>{while(n-->0)game.tick(1/90,{forward:0,right:0})}
  go(false)
  for(let i=0;i<7;i++){
   s.nextClass=i;game.start('tdm')
   check(new Set(s.fighters.slice(1).map(b=>b.type)).size===7,'AI roster')
   for(const b of s.fighters.slice(1))b.dead=3600
   const foe=s.fighters[5]
   p.pitch=p.yaw=0;ui.shoulder=false;choose('shoulder');render()
   check(s.shoulder,'over shoulder '+i)
   for(const side of [-1,1]){
    foe.z=p.z+side*4;foe.x=p.x+side
    game.hurt(p,1,foe,'test');tick(6);render()
    check(p.flinch>.7&&p.hurtBack===(side>0)&&p.hurtSide===-side,'direction '+i)
    tick(40);check(p.flinch===0,'recovery '+i)
   }
   p.ammo[0]--;game.reload();tick(Math.floor(kits[i].reload*45));render()
   check(p.reloadProgress>.48&&p.reloadProgress<.51&&p.ammo[0]===kits[i].mag-1,'mid reload '+i)
   game.equip(1);render()
   check(!p.reloadProgress&&!p.reload&&!s.shoulder&&p.ammo[0]===kits[i].mag-1,'cancel '+i)
   game.equip(0);tick(30);game.reload();tick(Math.ceil(kits[i].reload*90)+1);render()
   check(!p.reloadProgress&&!p.reload&&p.ammo[0]===kits[i].mag&&p.backup[0]===kits[i].reserve-1&&s.shoulder,'finish '+i)
   game.hurt(p,999,foe,'test');tick(363)
   check(!p.dead&&p.hurtAge===Infinity&&!p.flinch&&!p.reloadProgress,'respawn '+i)
   check(!renderer.getContext().getError(),'GL '+i)
  }
 },kits)
 await page.close()
 const p=await b.newPage({offline:true,viewport:{width:390,height:844}})
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(pathToFileURL('角色鉴赏.html').href+'#role6')
 await p.locator('[data-action="5"]').click()
 await p.locator('#backHit').click()
 for(const [w,h] of [[320,640],[390,844],[568,320],[643,360],[844,390],[1024,768],[1280,720],[1536,864]]){
  await p.setViewportSize({width:w,height:h})
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&[...document.querySelectorAll('header button,footer button,section button')].filter(e=>!e.hidden).every(e=>{const r=e.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})),'overflow '+w)
 }
 await p.locator('#speed').click()
 assert.equal(await p.locator('#speed').textContent(),'0.5×')
 await p.locator('[data-action="4"]').click()
 for(let i=0;i<7;i++){
  await p.locator('footer [data-type="'+i+'"]').click()
  await p.locator('#scrub').evaluate(e=>{e.value='500';e.dispatchEvent(new Event('input'))})
  await p.waitForFunction(duration=>document.querySelector('output').textContent.endsWith(duration+'s'),kits[i].reload.toFixed(2))
  assert.equal(await p.locator('#play').textContent(),'播放')
 }
 assert.deepEqual(errors,[])
 console.log('All seven cameras, directional reactions, interrupted and completed reloads, respawns and mobile gallery controls passed')
}finally{await b.close()}
