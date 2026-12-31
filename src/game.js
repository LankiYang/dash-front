import {gearExchange} from './share.js'
import {careerTransfer} from './careerTransfer.js'
import {trailArt} from './trailArt.js'
import {previewCode,receiveCode} from './loadoutCode.js'
import {localParty} from './party.js'
import {rescueArt} from './convoyRescue.js'
import {lobbyTrack} from './lobbyTrack.js'
import {arrivals,operations} from './desk.js'
import {modes} from './rules.js'
import {savePack,equipped} from './armory.js'
import {hasShoulderCamera} from './loadout.js'
import {PI,v,clamp} from './mesh.js'
import {renderer,scene,world,camera,mobile,resize,drawScene,setNight,selectLevel} from './render.js'
import {makeView} from './weapons.js'
import {match} from './battle.js'
import {hud} from './hud.js'
import {sfx,soundLevel,soundScene,soundState,unlock} from './audio.js'
import {sentinel} from './sentinel.js'
import {relays} from './relayArt.js'
import {convoys} from './railArt.js'
import {marker} from './objective.js'
import {profile,settle,owned} from './record.js'
const updateRescue=rescueArt(scene,camera),updateRing=marker(scene),updateCarts=convoys(scene),updateRelays=relays(scene),updateSentinel=sentinel(scene)
const account=profile()
const drawTrail=trailArt(scene)
const game=match(scene,world,camera,(slot,id)=>owned(account,slot,id),account),hands=makeView(),s=game.state,p=s.p
const ui={touch:mobile,record:account,settled:false,mode:'ready',panel:'',down:new Set(),layout:{},fps:0,sens:1,sound:true,volume:.75,music:true,musicLevel:.45,level:1,detail:1,clean:false,night:false,shoulder:false,aerial:false,joy:null}
const saved=['layout','sens','sound','volume','music','musicLevel','level','detail','clean']
try{
 let pref=JSON.parse(localStorage.getItem('dcf-config-v1')||'{}')
 for(const k of ['sound','music','clean'])if(typeof pref?.[k]==='boolean')ui[k]=pref[k]
 for(const [k,a,b] of [['sens',.3,3],['volume',0,1],['musicLevel',0,1]]){
  if(Number.isFinite(pref?.[k]))ui[k]=clamp(pref[k],a,b)
 }
 for(const k of ['level','detail'])if([0,1,2].includes(pref?.[k]))ui[k]=pref[k]
 for(const k of ['fire','alt','jump','reload','special']){
  const pos=pref?.layout?.[k]
  if(Array.isArray(pos)&&pos.length===2&&pos.every(Number.isFinite))ui.layout[k]=pos.map(n=>clamp(n,.04,.96))
 }

}catch{}
ui.inspect=(d,gear)=>hands.inspect(renderer,d,gear)
const display=hud(game,ui),screen=display.cv
const keys=new Set(),pointers=new Map()
let zoom=false,normalFov,lockWanted=false,locked=false,tabbed=false
function size(){
 resize([.75,1,1.26][ui.detail]);normalFov=camera.fov;display.resize()
}
size()
addEventListener('resize',size)
function save(){
 try{localStorage.setItem('dcf-config-v1',JSON.stringify(Object.fromEntries(saved.map(k=>[k,ui[k]]))))}catch{}
 soundLevel(ui.sound?ui.volume:0,ui.sound&&ui.music?ui.musicLevel:0)
}
save()
const song=lobbyTrack(ui,save),codes=gearExchange(ui)
soundScene(true)
function reset(){
 keys.clear();pointers.clear();ui.down.clear();ui.joy=null;zoom=false;tabbed=false
}
function menu(name='pause'){
 if(s.ended)return
 ui.panel=name;reset();lockWanted=false
 if(document.pointerLockElement)document.exitPointerLock()
 screen.style.cursor='default'
}
function lock(){
 if(mobile||!screen.requestPointerLock||document.pointerLockElement)return
 lockWanted=true
 try{screen.requestPointerLock()?.catch(()=>{lockWanted=false})}catch{lockWanted=false}
}
function go(ask=true){
 soundScene(false);unlock()
 screen.style.cursor='default';ui.pointer=null
 ui.panel='';ui.mode='playing';reset()
 if(ask)lock()
}
function scope(){return p.weapon===1||p.weapon===0&&(p.type===2||p.type===4)}
function toggleZoom(val){zoom=val&&scope()&&!p.dead}
function enterReady(mode=s.mode){
 reset();lockWanted=false;document.exitPointerLock?.();screen.style.cursor='default'
 ui.panel='';ui.mode='ready';ui.settled=false;acc=0;game.start(mode);soundScene(true)
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen()
 else document.documentElement.requestFullscreen?.().catch(()=>{})
}
document.addEventListener('pointerlockchange',()=>{
 const before=locked;locked=document.pointerLockElement===screen
 if(locked&&ui.panel){document.exitPointerLock();return}
 if(locked)screen.style.cursor='none'
 if(before&&!locked&&lockWanted&&!ui.panel&&!s.ended&&ui.mode==='playing')menu()
})
document.addEventListener('pointerlockerror',()=>{lockWanted=false})
document.addEventListener('visibilitychange',()=>{soundScene(ui.mode==='ready');if(document.hidden&&ui.mode==='playing'&&!ui.panel)menu()})
function look(dx,dy,touch){
 if(p.dead||ui.panel||s.ended||ui.mode!=='playing')return
 let k=ui.sens*(touch?.00352:.00221)*(zoom?(p.type===4&&!p.weapon?.28:.65):1)
 p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.34,1.38)
 p.swayX=clamp(p.swayX+dx*k*.055,-.027,.027);p.swayY=clamp(p.swayY+dy*k*.042,-.021,.021)
}
ui.localParty=document.documentElement.dataset.room==='lan'&&location.protocol==='http:'
const party=ui.localParty?localParty(game,ui,scene,{
 kit(){choose('desk-locker',true)},
 home(){enterReady('tdm')},
 finish(){if(ui.mode!=='playing')return;reset();ui.panel='';lockWanted=false;screen.style.cursor='default';if(document.pointerLockElement)document.exitPointerLock()},
 start(cfg,me){
  selectLevel(cfg.map);ui.night=cfg.night;setNight(ui.night)
  s.nextClass=me.role;ui.settled=false;ui.payout=null;acc=0
  game.start(cfg.mode);s.goal=cfg.goal;go(false)
  game.note((me.team?'蓝队':'红队')+' · 同网友谊赛'+(mobile?'':'   点击画面锁定鼠标'),4.2)
 }
}):null
const desk=operations(game,ui,{menu,
 back(touch){ui.panel='';if(ui.mode==='ready'){reset();party?.kitEnd()}else go(!touch)},
 room(d,play,touch){
  selectLevel(d.map);ui.night=d.night;setNight(ui.night);ui.level=d.level
  Object.assign(s.goals,d.goals);save();enterReady(d.mode)
  if(play)go(!touch)
 }
})
const career=careerTransfer(ui,s,()=>{
 const entry=ui.desk.entry
 s.nextLauncher=equipped(s,0)[0]
 game.start()
 ui.panel=entry
 desk.handle('desk-report',true)
})
function choose(id,touch=false){
 if(!id)return
 if(party&&['home','restart','home-locker'].includes(id)){party.back();return}
 if(party&&id==='preview-drill')return
 if(id==='pick-song'||id==='music'&&ui.mode==='ready'&&!ui.song){song.open();return}
 if(id==='remove-song'){song.forget();return}
 if(id==='music'&&ui.mode==='ready'){
  if(ui.audio?.playing)ui.music=false
  else{ui.sound=ui.music=true;if(ui.musicLevel<=0)ui.musicLevel=.45}
  save();return
 }
 if((ui.panel||ui.mode==='ready')&&!id.startsWith('minus')&&!id.startsWith('plus')&&!['sound','nextRole','prevRole'].includes(id))sfx('ui',.63)
 if(ui.mode==='ready'&&(id==='nextRole'||id==='prevRole')){
  choose('role'+((p.type+(id==='nextRole'?1:6))%7))
  return
 }
 if(id==='kit-share'&&ui.panel==='desk'&&['locker','bench'].includes(ui.desk.tab)){codes.open(ui.desk);return}
 if(id==='career-file'){career.open();return}
 if(!s.ended&&desk.handle(id,touch))return
 if(id==='restart'){ui.settled=false;acc=0;game.start();go(!touch);return}
 if(ui.mode==='ready'&&['farm','town','dock','mesa'].includes(id)){
  if(world.id!==id){selectLevel(id);enterReady()}
  return
 }
 if(id==='home'||id==='home-locker'){
  const trial=ui.trial
  s.preview=null;ui.trial=null
  if(trial){
   selectLevel(trial.map);ui.night=trial.night;setNight(ui.night)
   ui.level=trial.level;Object.assign(s.goals,trial.goals)
   s.nextClass=trial.role
   save()
  }
  enterReady(trial?.mode||s.mode)
  if(id==='home-locker'){
   choose('desk-locker',touch)
   if(trial?.draft)Object.assign(ui.desk,trial.draft,{entry:'',tab:'locker',tip:'已带回试射方案 · 确认装备后生效'})
  }
  return
 }
 if(ui.mode==='ready'&&Object.hasOwn(modes,id)){if(modes[id].maps)selectLevel(modes[id].maps[0]);enterReady(id);return}
 if(s.ended)return
 if(id==='back'){save();if(ui.mode==='ready'){ui.panel='';reset()}else go(!touch);return}
 if(id==='aerial'&&ui.panel==='atlas'){ui.aerial=!ui.aerial;return}
 if(id==='route'&&ui.panel==='atlas'&&world.id==='farm'){
  const current=ui.trailChoice||0
  ui.trailChoice=current===2?0:current===0&&s.carts?1:2
  return
 }
 if(id==='shoulder'&&hasShoulderCamera(p.type)){ui.shoulder=!ui.shoulder;return}
 if(id==='lighting'){
  ui.night=!ui.night;setNight(ui.night)
  return
 }
 if(id.startsWith('launcher')){
  s.nextClass=0;savePack(s,0,s.lockers[0].active,[+id.at(-1),...equipped(s,0).slice(1)])
  if(ui.mode==='ready')game.start()
  else if(s.drill){s.preview=null;if(ui.trial){ui.trial.role=0;ui.trial.draft=null}game.refit()}
  return
 }
 if(id==='play'){go(!touch);return}
 if(id==='sound'){ui.sound=!ui.sound;save();if(ui.sound)sfx('ui',.71);return}
 if(['atlas','pause','board','job','options','layout','chat','record'].includes(id)){menu(id);return}
 if(id==='resetLayout'){ui.layout={};return}
 if(id.startsWith('role')){
  s.nextClass=+id.at(-1)
  if(ui.mode==='ready')game.start()
  else if(s.drill){s.preview=null;game.refit()}
  return
 }
 if(id.startsWith('cmd')){
  const i=+id.at(-1)
  if(s.lan){
   s.lan.send('signal',null,{code:i})
   game.note('【队伍】 '+['中路集合','左侧包抄','右侧包抄','回防基地'][i],3.5)
   go(!touch);return
  }
  if(s.evac){
   s.evac.target=[p,{x:0,z:0},s.evac.pad,{x:0,z:13.2}][i];s.evac.orderUntil=s.elapsed+14
   s.fighters.slice(1,5).forEach(a=>a.think=0)
   game.note('【队伍】 '+['跟我走','集合广场','去接应点','回到南站'][i],3)
   go(!touch);return
  }
  if(s.carts||s.bomb){
   s.fighters.slice(1,5).forEach((b,k)=>{
    b.think=0;b.orderUntil=s.elapsed+14
    b.orderCart=b.orderSite=i===0?0:i===1?1:i===2?+(k>1):+(k===0)
   })
   if(s.bomb&&i<2)s.bomb.plan=s.bomb.sites[i]
   game.note('【队伍】 '+(s.carts?['全队护送','前往拦截','两路分兵','留一人拦截']:['集中 A 区','集中 B 区','两路分兵','主攻 A 区'])[i],3)
   go(!touch);return
  }
  s.fighters.slice(1,5).forEach(b=>{
   b.route=[0,2,1,3][i];b.activeRoute=null;b.think=0
  })
  game.note('【队伍】 '+['中路集合','左侧包抄','右侧包抄','回防基地'][i],3.5);go(!touch);return
 }
 if(id.startsWith('minus')||id.startsWith('plus')){
  let d=id.startsWith('plus')?1:-1
  switch(+id.at(-1)){
   case 0:ui.sens=clamp(ui.sens+.1*d,.3,3);break
   case 1:ui.volume=clamp(Math.round((ui.volume+.1*d)*100)/100,0,1);if(d>0)ui.sound=true;break
   case 2:ui.level=clamp(ui.level+d,0,2);break
   case 3:ui.detail=clamp(ui.detail+d,0,2);size();break
   case 4:ui.clean=!ui.clean;break
   case 5:ui.musicLevel=clamp(Math.round((ui.musicLevel+.1*d)*100)/100,0,1);ui.music=ui.musicLevel>0;if(d>0)ui.sound=true;break
  }
  save();sfx('click',.32);return
 }
 if(ui.panel)return
 if(id==='fire')game.fire()
 if(id==='alt'){if(scope())toggleZoom(true);else game.fire(true)}
 if(id==='reload')game.reload()
 if(id==='special')game.special()
 if(id==='switch')game.equip((p.weapon+1)%3)
 if(id.startsWith('weapon'))game.equip(+id.at(-1))
}
screen.addEventListener('pointerdown',e=>{
 e.preventDefault();unlock()
 if(mobile&&innerHeight>innerWidth)return
 const touch=e.pointerType!=='mouse',a=display.point(e)
 let id=locked?(e.button===2?'alt':'fire'):display.get(a.x,a.y)
 if(p.dead&&!s.ended&&!ui.panel&&(locked||!touch&&!id)){if(e.button===0)menu('job');return}
 if(ui.panel||s.ended){
  if(ui.panel==='desk'&&id==='spinModel'){
   screen.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{id,rotate:true,x:a.x});return
  }
  if(ui.panel==='layout'&&['fire','alt','jump','reload','special'].includes(id)){
   screen.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{id,edit:true})
  }else choose(id,touch)
  return
 }
 if(ui.mode==='ready'){
  if(arrivals.includes(id)||['prevRole','nextRole','dock','mesa','town','farm','atlas','lighting','shoulder','tdm','zone','record','play','board','job','chat','music','sound','options','layout','pause'].includes(id)){choose(id,touch);return}
  go(!touch)
  if(!touch)return
 }
 if(!locked&&!touch&&!id&&e.button===0)lock()
 if(!id)id=touch&&a.x<display.size().w*.41&&!ui.joy?'move':touch?'look':e.button===2?'alt':'fire'
 if(!locked)try{screen.setPointerCapture(e.pointerId)}catch{}
 pointers.set(e.pointerId,{id,...a,touch})
 if(id==='move')ui.joy={...a,dx:0,dy:0}
 ui.down.add(id);choose(id,touch)
})
document.addEventListener('pointermove',e=>{
 if(!mobile&&(ui.mode==='ready'||ui.panel||s.ended))ui.pointer=display.point(e)
 if(locked||e.pointerType==='mouse'&&ui.mode==='playing'&&!ui.panel&&!s.ended){
  if(e.button===2&&(e.buttons&2)&&!ui.down.has('alt')){ui.down.add('alt');choose('alt')}
  if(e.button===0&&(e.buttons&1)&&!ui.down.has('fire')){ui.down.add('fire');choose('fire')}
  if(!(e.buttons&2)){ui.down.delete('alt');toggleZoom(false)}
  if(!(e.buttons&1))ui.down.delete('fire')
  if(locked){look(e.movementX,e.movementY,false);return}
 }
 const u=pointers.get(e.pointerId),a=display.point(e)
 if(!u){if(e.pointerType==='mouse'&&!lockWanted&&ui.mode==='playing'&&!ui.panel)look(e.movementX,e.movementY,false);if(e.pointerType==='mouse')screen.style.cursor=display.get(a.x,a.y)||ui.mode==='ready'?'pointer':ui.panel?'default':'crosshair';return}
 let {w,h}=display.size()
 if(u.rotate&&ui.panel==='desk'){ui.desk.spin=(ui.desk.spin||0)+(a.x-u.x)*.016;u.x=a.x;return}
 if(u.edit){
  let r=display.positions[u.id][2]
  ui.layout[u.id]=[clamp(a.x/w,r/w,1-r/w),clamp(a.y/h,r/h,1-r/h)]
 }else if(u.id==='move'&&ui.joy){
  const dx=a.x-ui.joy.x,dy=a.y-ui.joy.y,m=Math.max(1,Math.hypot(dx,dy)/65)
  ui.joy.dx=dx/m;ui.joy.dy=dy/m
 }else if(['look','fire','alt'].includes(u.id)){
  look(a.x-u.x,a.y-u.y,u.touch);u.x=a.x;u.y=a.y
 }
})
function release(e){
 let u=pointers.get(e.pointerId)
 if(e.pointerType==='mouse'){ui.down.delete('alt');ui.down.delete('fire');toggleZoom(false)}
 if(!u)return
 ui.down.delete(u.id)
 if(u.id==='move')ui.joy=null
 if(u.id==='alt')toggleZoom(false)
 pointers.delete(e.pointerId)
}
document.addEventListener('pointerup',release)
document.addEventListener('pointercancel',release)
document.addEventListener('mousedown',e=>{
 if(e.buttons===3&&ui.mode==='playing'&&!ui.panel&&!s.ended){let id=e.button===2?'alt':'fire';if(!ui.down.has(id)){ui.down.add(id);choose(id)}}
})
document.addEventListener('mouseup',e=>{
 if(!mobile||locked){ui.down.delete(e.button===2?'alt':'fire');if(e.button===2)toggleZoom(false)}
})
screen.addEventListener('contextmenu',e=>e.preventDefault())
screen.addEventListener('wheel',e=>{
 e.preventDefault()
 if(!ui.panel&&ui.mode==='playing')game.equip((p.weapon+(e.deltaY>0?1:2))%3)
},{passive:false})
addEventListener('keydown',e=>{
 let k=e.code
 if(codes.active()||career.active()||party?.active()||e.metaKey||e.ctrlKey||e.altKey)return
 if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
 if(e.repeat)return
 unlock()
 if(k==='KeyF'){fullscreen();return}
 if(s.ended){if(k==='Enter')choose('restart');return}
 if(k==='KeyV'&&ui.panel==='atlas'){choose('aerial');return}
 if(k==='KeyG'&&(!ui.panel||ui.panel==='atlas')){
  if(ui.panel)choose('back');else menu('atlas')
  return
 }
 if(k==='Escape'){if(!locked){if(ui.panel)choose('back');else menu()}return}
 if(k==='KeyL'&&(!ui.panel||ui.panel==='job'))return choose('desk-locker')
 if(ui.panel==='desk'){
  if((k==='ArrowLeft'||k==='ArrowRight')&&['locker','bench'].includes(ui.desk.tab))ui.desk.spin=(ui.desk.spin||0)+(k==='ArrowLeft'?-1:1)*.42
  if(k==='Enter')choose(({room:'room-go',locker:'pack-use',bench:'pack-use',report:'history'})[ui.desk.tab])
  if(k==='KeyP')choose('back')
  return
 }
 if(ui.panel==='job'){
  if(/^Digit[1-7]$/.test(k))return choose('role'+(+k.at(-1)-1))
  if(k==='ArrowLeft'||k==='ArrowRight')return choose('role'+((s.nextClass+(k==='ArrowLeft'?6:1))%7))
  if(k==='KeyC')return choose('back')
 }
 if(ui.panel){if(k==='Enter'||k==='KeyP')choose('back');return}
 if(k==='Tab'){menu('board');tabbed=true;return}
 if(k==='KeyP'){menu();return}
 if(k==='KeyT'&&hasShoulderCamera(p.type)){choose('shoulder');return}
 if(k==='KeyH'){ui.clean=!ui.clean;save();return}
 if(k==='KeyC'){menu('job');return}
 if(k==='KeyB'){menu('record');return}
 if(ui.mode==='ready'&&(k==='ArrowLeft'||k==='ArrowRight'))return choose(k==='ArrowLeft'?'prevRole':'nextRole')
 if(ui.mode==='ready'&&k==='KeyN')return choose(({town:'farm',farm:'dock',dock:'mesa',mesa:'town'})[world.id])
 if(ui.mode==='ready'&&k==='KeyR')return choose('desk-room')
 if(ui.mode==='ready'&&k==='KeyJ')return choose('desk-missions')
 if(k==='KeyV'&&ui.mode==='ready'){enterReady(s.mode==='zone'?'tdm':'zone');return}
 if(k==='KeyM'){choose('sound');return}
 if(ui.mode==='ready'&&['Enter','KeyW','KeyS','KeyA','KeyD','Space','Digit1','Digit2','Digit3'].includes(k))go()
 if(ui.mode!=='playing')return
 keys.add(k)
 if(/^Digit[123]$/.test(k))game.equip(+k.at(-1)-1)
 if(k==='KeyE')game.special()
 if(k==='KeyR')game.reload()
 if(k==='KeyQ')choose('switch')
})
addEventListener('keyup',e=>{
 keys.delete(e.code)
 if(e.code==='Tab'&&tabbed&&ui.panel==='board')choose('back')
})
addEventListener('blur',()=>{if(ui.mode==='playing'&&!ui.panel&&!s.ended)menu()})
function input(){
 return {forward:+keys.has('KeyW')-keys.has('KeyS')-(ui.joy?.dy||0)/65,
 right:+keys.has('KeyD')-keys.has('KeyA')+(ui.joy?.dx||0)/65,
 use:keys.has('KeyE')||ui.down.has('special'),fire:ui.down.has('fire'),alt:ui.down.has('alt'),jump:keys.has('Space')||ui.down.has('jump')}
}
let last=performance.now(),acc=0,frameTime=0,frames=0,step=1/90
function render(dt=1/60){
 codes.sync();career.sync();settle(ui,s)
 if(ui.mode==='ready')ui.audio=soundState()
 if(p.dead||!scope())zoom=false
 const aim=zoom&&!p.reload&&!p.draw
 const blend=1-Math.exp(-19*dt)
 p.zoom+=(Number(aim)-p.zoom)*blend
 const targetFov=normalFov*(1-(p.type===4&&!p.weapon?.726:.34)*p.zoom)
 if(Math.abs(camera.fov-targetFov)>.002){
  camera.fov=targetFov;camera.updateProjectionMatrix()
 }
 game.view(ui.shoulder,ui.mode==='ready')
 const vista=ui.mode==='ready'&&!s.shoulder
 if(vista){
  const [x,y,z,a,b,d]=world.id==='farm'?[14,8,16,-1.4,2.25,-2]:world.id==='mesa'?[11.8,7.35,16.4,-1.12,3.64,-2.83]:world.id==='dock'?[12.6,6.47,17,-3.7,4.85,-3.2]:[1.2,4,10,-1.1,2,-2]
  camera.position.set(x,y,z);camera.lookAt(a,b,d);camera.updateMatrixWorld()
 }
 if(ui.trailMatch!==s.mode){ui.trailMatch=s.mode;ui.trailChoice=0}
 ui.trail=world.id==='farm'&&((ui.mode==='playing'&&!ui.clean)||ui.panel==='atlas')?game.guide(ui.trailChoice):null
 drawTrail(!ui.panel&&p.zoom<.25?ui.trail:null,s.elapsed)
 updateRing(s);updateCarts(s);updateRelays(s);updateSentinel(s);updateRescue(s);drawScene()
 if(!vista&&!s.shoulder)hands(renderer,camera,p)
 display.render()
}
function loop(now){
 const dt=Math.max(0,Math.min(.104,(now-last)*.001));last=now
 frames++;frameTime+=dt
 if(frameTime>.6){ui.fps=Math.min(240,frames/frameTime);frameTime=0;frames=0}
 if(ui.mode==='playing'&&!s.ended&&((!ui.panel&&!(mobile&&innerHeight>innerWidth))||s.lan)){
  acc+=dt
  const move=ui.panel||document.hidden?{forward:0,right:0}:input()
  if(keys.has('ArrowLeft')||keys.has('ArrowRight')||keys.has('ArrowUp')||keys.has('ArrowDown')){
   look((keys.has('ArrowRight')-keys.has('ArrowLeft'))*dt*875,(keys.has('ArrowDown')-keys.has('ArrowUp'))*dt*610,false)
  }
  while(acc>=step){game.tick(step,move,[.66,1,1.32][ui.level]);acc-=step}
  if(s.ended){reset();lockWanted=false;screen.style.cursor='default';document.exitPointerLock?.()}
 }
 render(ui.mode==='playing'&&!ui.panel&&!s.ended?dt:0)
 requestAnimationFrame(loop)
}
if(location.search==='?test')window.lab={party,game,p,ui,s,world,render,go,menu,camera,display,input,renderer,choose,scene,drawScene,soundState}
function ready(){
 if(party)document.title='大冲锋 · 同网房间'
 else if(location.hash.startsWith('#kit-')){
  const kit=receiveCode(account,location.hash.slice(5))
  choose('desk-locker',true)
  if(kit)previewCode(ui.desk,kit,1-s.lockers[kit.role].active)
  else ui.desk.tip='配装码无效，请检查后重试'
 }
 else if(Object.hasOwn(modes,location.hash.slice(1)))choose(location.hash.slice(1))
 else if(arrivals.includes('desk-'+location.hash.slice(1)))choose('desk-'+location.hash.slice(1))
 else if(location.hash==='#rivet')choose('role1')
 else if(/^#role[0-6]$/.test(location.hash))choose(location.hash.slice(1))
 else if(location.hash==='#crew')menu('job')
 render()
 document.querySelector('#intro').style.display='none'
 requestAnimationFrame(loop)
}
if(document.readyState==='complete')ready()
else window.addEventListener('load',ready,{once:true})
