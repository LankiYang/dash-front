import {farmTour} from './farm-tour.mjs'
import {crewTour} from './crew-tour.mjs'
import {rivetTour} from './rivet-tour.mjs'
import {townTour} from './town-tour.mjs'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync,renameSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const farm=process.argv.includes('--farm')
const crew=process.argv.includes('--crew')
const actions=process.argv.includes('--arms')
const town=process.argv.includes('--town')
const rivet=process.argv.includes('--rivet')
const fps=30,frames=rivet?600:900
const ff=process.env.FFMPEG||'ffmpeg'
const base=tmpdir()+'/dcf-demo-'+process.pid
const output=farm?'大冲锋-金色农场实机.mp4':crew?'七职业-新增三人实机.mp4':rivet?'铆叔-实机演示.mp4':town?'大冲锋-小镇与火箭筒.mp4':actions?'大冲锋-第一人称动作.mp4':'大冲锋-实机演示.mp4',partial=output+'.'+process.pid+'.tmp.mp4'
const movie=spawn(ff,['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-preset','fast',base+'.mp4'],{stdio:['pipe','ignore','inherit']})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-webgl']})
let exported=false
try{
 const page=await browser.newPage({viewport:farm?{width:1280,height:720}:crew?{width:1600,height:900}:{width:1280,height:576}})
 page.on('pageerror',e=>console.error(e))
 page.on('console',m=>console.log(m.text().slice(0,200)))
 await page.addInitScript(seconds=>{
  let seed=1234
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  window.requestAnimationFrame=()=>1
  window.playTime=0
  window.AudioContext=class extends OfflineAudioContext{
   constructor(){super(2,seconds*48000,48000);window.offline=this}
   get currentTime(){return window.playTime}
   resume(){return Promise.resolve()}
  }
 },frames/fps)
 await page.goto(pathToFileURL(farm?'金色农场.html':'大冲锋.html').href+'?test')
 await page.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50})
 await page.evaluate(()=>{
  const {game,p,ui,s,go,render}=lab
  const out=document.createElement('canvas')
  out.width=1280;out.height=576
  const ctx=out.getContext('2d')
  const main=document.querySelector('#view'),hud=document.querySelector('#screen')
  go(false);ui.fps=30
  window.playFrame=(i)=>{
   const role=i<205?0:i<491?1:i<680?2:3
   const first=[0,205,491,680][role],t=(i-first)/30
   if(i===first){
    s.nextClass=role;game.start(role===1||role===3?'zone':'tdm')
    ui.panel='';if(role===0)ui.panel='job'
   }
   if(role===0&&i===42)ui.panel=''
   const d=b=>Math.hypot(b.x-p.x,b.z-p.z)
   const heal=role===3&&t>4
   const cmd={forward:role===1?p.z>3.6?1:0:role===3?p.z>9?1:0:t<1.8?.6:t>4.3?.66:0,
    right:Math.sin(t*2)*.26,jump:role===0&&i===170,fire:role===0?t>1.95:role===1?t>3.21:role===2?t>.72:!heal&&t>2,alt:role===1&&t>2.61||heal}
   if(role===2&&i===538)lab.choose('alt')
   if(role===2&&i===604)lab.choose('switch')
   if(role===2&&i===643)lab.choose('switch')
   if(role===0&&i===125)game.fire(true)
   ui.down.clear()
   if(cmd.fire)ui.down.add('fire')
   if(cmd.alt)ui.down.add('alt')
   if(i>=42)for(let j=0;j<3;j++){
    window.playTime=(i+j/3)/30
    const candidates=s.fighters.filter(b=>b!==p&&(!heal?b.team:!b.team&&b.hp<b.max)&&!b.dead&&game.visible(p,b)&&b.z<p.z-.2)
    let target=candidates.sort((a,b)=>d(a)-d(b))[0]
    let angle=target?Math.atan2(p.x-target.x,p.z-target.z):Math.atan2(p.x,Math.max(p.z,4))
    let vertical=target?Math.atan2(target.y-p.y-(role===0?.48:.26),Math.max(1,d(target))):-.042
    p.yaw+=Math.max(-.021,Math.min(.021,(angle-p.yaw)*.088))
    p.pitch+=(vertical-p.pitch)*.077
    if(p.boost>=1&&t>3.5)game.special()
    game.tick(1/90,cmd)
   }
   if(i%60===0)console.log('t '+t+' HP '+p.hp+' K '+p.kills+' deaths '+p.deaths+' z '+Math.floor(p.z))
   render(1/30);ctx.drawImage(main,0,0);ctx.drawImage(hud,0,0)
   return out.toDataURL('image/jpeg',.936).split(',')[1]
  }
 })
 if(actions)await page.evaluate(()=>{
  const {game,p,ui,s,render}=lab
  const out=document.createElement('canvas')
  out.width=1280;out.height=576
  const c=out.getContext('2d'),main=document.querySelector('#view'),hud=document.querySelector('#screen')
  ui.clean=true
  const titles=['标准火箭筒','SPAS 霰弹枪','消防斧','重机枪','突击步枪','医疗弩枪']
  const labels=['连续开火   /   开盖装填','切枪   /   抽拉护木   /   装填','轻击横扫   /   重击下劈','预热   /   扫射   /   更换弹鼓','举枪瞄准   /   更换弹匣','发射   /   回弦   /   更换能量管']
  const distance=b=>Math.hypot(b.x-p.x,b.z-p.z)
  window.playFrame=i=>{
   const k=Math.floor(i/150),f=i%150,t=f/30
   if(!f){
    window.playTime=i/30
    lab.go(false);s.nextClass=[0,0,0,1,2,3][k];game.start('tdm')
    if(k===1)game.equip(1)
    if(k===2){game.equip(1);p.draw=p.delay=0}
   }
   if(k===2&&f===12)game.equip(2)
   if((k===3&&f===69)||(k===4&&f===77)||(k===5&&f===73)||(k===1&&f===79))game.reload()
   if(k===4&&f===26)lab.choose('alt')
   if(k===4&&f===65)document.dispatchEvent(new MouseEvent('mouseup',{button:2}))
   const primary=k===0?t>.76&&t<2.52:k===1?(f===29||f===53||f===134):k===2?(f===31||f===52||f===105):k===3?t>1.03&&t<2.15:k===4?t>1.24&&t<2.14||t>4.52&&t<4.85:(f===31||f===58||f===128)
   const alt=k===3&&t>.45&&t<2.10
   const cmd={forward:k>=4?(t<1.23?.34:t>3.5?-.4:0):t<1.53?(k===2?1:.55):t>4?.24:0,right:.18*Math.sin(t*2.4),jump:k===1&&f===8,fire:primary,alt}
   ui.down.clear()
   if(primary)ui.down.add('fire')
   if(alt)ui.down.add('alt')
   for(let j=0;j<3;j++){
    window.playTime=(i+j/3)/30
    if(k===2&&j===0&&(f===72||f===121))game.fire(true)
    const enemy=s.fighters.filter(b=>b.team&&!b.dead&&game.visible(p,b)&&b.z<p.z-.6).sort((a,b)=>distance(a)-distance(b))[0]
    let a=enemy?Math.atan2(p.x-enemy.x,p.z-enemy.z):Math.atan2(p.x,Math.max(5,p.z))
    let b=enemy?Math.atan2(enemy.y-p.y-(k===0?.42:.21),Math.max(2,distance(enemy))):-.015
    a=Math.max(-.4,Math.min(.4,a))
    p.yaw+=Math.max(-.016,Math.min(.016,(a-p.yaw)*.072))
    p.pitch+=(b-p.pitch)*.064
    game.tick(1/90,cmd,k>=4?.27:.66)
   }
   if(p.dead)throw Error('Player died at '+i)
   render(1/30)
   c.drawImage(main,0,0);c.drawImage(hud,0,0)
   c.fillStyle='rgba(8,20,39,.88)';c.beginPath();c.roundRect(207,14,294,78,9);c.fill()
   c.fillStyle='#ffd47c';c.font='bold 18px system-ui';c.fillText('0'+(k+1)+'   /   '+titles[k],225,43)
   c.fillStyle='#e1f2ff';c.font='15px system-ui';c.fillText(labels[k],225,71)
   c.fillStyle='#ffba62';c.fillRect(218,88,270*(f+1)/150,2)
   if(f===0||f===149)console.log('clip '+k+' frame '+f+' ammo '+p.ammo+' HP '+p.hp)
   return out.toDataURL('image/jpeg',.946).split(',')[1]
  }
 })
 if(farm)await page.evaluate(farmTour)
 if(crew)await page.evaluate(crewTour)
 if(town)await page.evaluate(townTour)
 if(rivet)await page.evaluate(rivetTour)
 await page.waitForTimeout(240)
 for(let i=0;i<frames;i++){
  let buf=Buffer.from(await page.evaluate(i=>window.playFrame(i),i),'base64')
  if(!movie.stdin.write(buf))await once(movie.stdin,'drain')
 }
 const finished=once(movie,'close')
 movie.stdin.end()
 let wav=await page.evaluate(async()=>{
  let samples=await window.offline.startRendering()
  let a=samples.getChannelData(0),b=samples.getChannelData(1),data=new Int16Array(a.length*2)
  for(let i=0;i<a.length;i++){
   data[i*2]=Math.max(-1,Math.min(1,a[i]))*32767
   data[i*2+1]=Math.max(-1,Math.min(1,b[i]))*32767
  }
  let raw=new Uint8Array(data.buffer),bin=''
  for(let k=0;k<raw.length;k+=32000)bin+=String.fromCharCode(...raw.subarray(k,k+32000))
  return btoa(bin)
 })
 writeFileSync(base+'.pcm',Buffer.from(wav,'base64'))
 const [encoded]=await finished
 if(encoded!==0)throw Error('video encoding failed')
 let merge=spawn(ff,['-y','-hide_banner','-loglevel','error','-i',base+'.mp4','-f','s16le','-ar','48000','-ac','2','-i',base+'.pcm','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',partial],{stdio:'inherit'})
 const [exit]=await once(merge,'close')
 if(exit!==0)throw Error('encoding failed')
 renameSync(partial,output)
 exported=true
}finally{
 if(!movie.stdin.writableEnded)movie.stdin.end()
 for(const file of [partial,base+'.pcm',base+'.mp4'])rmSync(file,{force:true})
 // Completed movies are already flushed and muxed. Avoid keeping the CLI
 // alive on a late Chrome transport event after the recording has closed.
 if(exported)setTimeout(()=>{
  console.warn('Finished recording. Chrome did not disconnect in time.')
  process.exit(process.exitCode??0)
 },9000).unref()
 await Promise.all(browser.contexts().map(context=>context.close().catch(()=>{})))
 await browser.close()
}
