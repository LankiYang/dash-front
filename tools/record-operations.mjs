import {chromium} from 'playwright'
const farm=process.argv.includes('--farm')
const {chapters,seconds,setTour}=await import(farm?'./farm-tour.mjs':'./operations-tour.mjs')
import {pathToFileURL} from 'node:url'
import {writeFileSync,renameSync,rmSync,mkdirSync} from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const ff=process.env.FFMPEG||'ffmpeg'
const fps=30,frames=fps*seconds
const quick=process.argv.includes('--check')
const base=tmpdir()+'/ops-tour-'+process.pid
const output=farm?'金色农场-从复活车到护送.mp4':'大冲锋-作战大厅与实战.mp4',temp=output+'.'+process.pid+'.tmp.mp4'
const stub=farm?'qa/护送演示':'qa/实战演示'
mkdirSync(stub,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-webgl']})
let movie,done=false
try{
 const page=await browser.newPage({viewport:{width:1280,height:640},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
 await page.addInitScript(seconds=>{
  let n=87345
  Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  window.requestAnimationFrame=()=>1
  window.playTime=0
  window.AudioContext=class extends OfflineAudioContext{
   constructor(){super(2,seconds*48000,48000);window.offline=this}
   get currentTime(){return window.playTime}
   resume(){return Promise.resolve()}
  }
 },seconds)
 await page.goto(pathToFileURL('大冲锋.html').href+'?test')
 await page.evaluate(async()=>{
  await document.fonts.load('28px ChargeWings')
  lab.go(false);lab.choose('home',true)
 })
 await page.waitForFunction(()=>lab.soundState().channels>=14,null,{timeout:9000,polling:40})
 await page.evaluate(setTour,{chapters,seconds,fps})
 if(!quick){
  movie=spawn(ff,['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','fast','-threads','4',base+'.mp4'],{stdio:['pipe','ignore','inherit']})
  await once(movie,'spawn')
 }
 const times=new Set((farm?[.8,2.5,4,5.3,5.86,6.6,7.7,8.8,9.6,10.75,11.66,12.35,13.21,14.55,15.2,16.8,18.7,21.75]:[.8,2.65,5.5,7.2,9.1,12.55,16.96,18.65,20.1,22.6,23.55,25.3,27.2,28.45,30.8,34,35.2,37.7,39.5,41.95,45.3,47.2,49.46,51.28,53.18,54.7,56.6,59.7]).map(t=>Math.round(t*fps)))
 for(let i=0;i<frames;i++){
  const show=times.has(i)
  if(quick&&!show){
   let j=i+1
   while(j<frames&&!times.has(j)&&j<i+15)j++
   await page.evaluate(([i,j])=>{for(;i<j;i++)window.playFrame(i,false)},[i,j])
   i=j-1;continue
  }
  const buf=Buffer.from(await page.evaluate(i=>window.playFrame(i),i),'base64')
  if(show){
   const snapshot=await page.evaluate(()=>{
    const {p,s,ui}=lab
    return [ui.desk&&ui.panel==='desk'?ui.desk.tab:ui.mode==='ready'?'lobby':s.mode,p.hp,p.kills,p.damage,p.pushTime,p.relay,p.rescues,p.heals,Math.round(p.z),s.ended?'END':''].join(' ')
   })
   console.log((i/fps).toFixed(2),snapshot)
   writeFileSync(stub+'/'+String(i).padStart(4,'0')+'.jpg',buf)
  }
  if(movie&&!movie.stdin.write(buf))await once(movie.stdin,'drain')
 }
 assert.deepEqual(errors,[])
 if(movie){
  const finished=once(movie,'close');movie.stdin.end()
  const encoded=await page.evaluate(async()=>{
   const s=await offline.startRendering(),data=new Int16Array(s.length*2)
   for(let k=0;k<2;k++){
    const src=s.getChannelData(k)
    for(let j=0;j<src.length;j++)data[j*2+k]=Math.round(Math.max(-1,Math.min(1,src[j]))*32767)
   }
   const a=new Uint8Array(data.buffer),out=[]
   for(let i=0;i<a.length;i+=30000)out.push(btoa(String.fromCharCode(...a.subarray(i,i+30000))))
   return out.join('')
  })
  const sound=Buffer.from(encoded,'base64')
  assert.equal(sound.length,48000*seconds*4)
  assert(sound.some(n=>n>64))
  writeFileSync(base+'.pcm',sound)
  assert.equal((await finished)[0],0)
  execFileSync(ff,['-y','-hide_banner','-loglevel','error','-i',base+'.mp4','-f','s16le','-ar','48000','-ac','2','-i',base+'.pcm','-c:v','copy','-c:a','aac','-b:a','176k','-movflags','+faststart',temp])
  execFileSync(ff,['-v','error','-xerror','-i',temp,'-f','null','-'])
  renameSync(temp,output)
 }
 done=true
 console.log(quick?'Walkthrough checked':output)
}finally{
 if(movie&&!movie.stdin.writableEnded)movie.stdin.end()
 for(const f of [temp,base+'.mp4',base+'.pcm'])rmSync(f,{force:true})
 if(done)setTimeout(()=>process.exit(process.exitCode??0),9000).unref()
 await browser.close()
}
