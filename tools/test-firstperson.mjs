// Run after building. "baseline" keeps the preceding build's captures separate.
// node tools/test-firstperson.mjs [baseline]
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const tag=process.argv[2]??'current'
assert(['baseline','current'].includes(tag),'Expected [baseline|current]')
const url=new URL('../大冲锋.html?test',import.meta.url).href
const out=fileURLToPath(new URL('../.review/fp/'+tag+'/',import.meta.url))
mkdirSync(out,{recursive:true})
const errors=[],records=[]
const weapons=[
 ['rocket',0,0],['rotary',1,0],['rifle',2,0],['medic',3,0],
 ['spas',0,1],['axe',0,2]
]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-webgl']})
try{
 for(const [width,height,touch] of [[1280,576,false],[960,540,true]]){
  const size=width+'x'+height
  const folder=join(out,size)
  mkdirSync(folder,{recursive:true})
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,offline:true})
  page.on('pageerror',e=>errors.push(size+' '+e.message))
  page.on('console',m=>{if(m.type()==='error'||/NaN|INVALID_(VALUE|OPERATION)/.test(m.text()))errors.push(size+' '+m.text().slice(0,240))})
  await page.addInitScript(()=>{
   let seed=1224
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   // Only the explicit fixed-step clock below advances the game.
   window.requestAnimationFrame=()=>1
  })
  await page.goto(url)
  await page.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50,timeout:10000})
  await page.evaluate(()=>{
   const {s,p,ui,game,render,renderer,camera}=window.lab
   const view=document.querySelector('#view'),hud=document.querySelector('#screen')
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
   canvas.width=innerWidth;canvas.height=innerHeight
   const gl=renderer.getContext()
   const jpeg=(c,q)=>c.toDataURL('image/jpeg',q).split(',')[1]
   window.exercise=([name,role,slot])=>{
    const check=(ok,msg)=>{if(!ok)throw Error(name+' '+msg)}
    const frames=[]
    const board=document.createElement('canvas'),pen=board.getContext('2d')
    const w=384,h=Math.round(w*innerHeight/innerWidth),row=h+26
    board.width=w*3;board.height=row*5
    pen.fillStyle='#0b192b';pen.fillRect(0,0,board.width,board.height)
    pen.fillStyle='#f6db9c';pen.font='bold 14px monospace'
    let ticks=0,lastFrame=0
    const draw=()=>{render((ticks-lastFrame)/90);lastFrame=ticks}
    function advance(count,command={}){
     const input={forward:0,right:0,...command}
     for(let i=0;i<count;i++){
      game.tick(1/90,input)
      ticks++
      // Preserve 30 Hz view updates for stateful springs, aiming and barrel spin.
      if(ticks%3===0&&i<count-1)draw()
     }
    }
    function capture(action){
     draw()
     check(!p.dead&&!s.ended,action+' unexpected death or round end')
     check(!gl.isContextLost()&&gl.getError()===gl.NO_ERROR,action+' WebGL error')
     check([p.clock,p.since,p.reload,p.draw,p.kick,p.phase,p.zoom,...camera.matrixWorld.elements].every(Number.isFinite),action+' invalid transform')
     check(Math.abs(p.clock-ticks/90)<.00001,action+' unexpected time advance')
     ctx.drawImage(view,0,0,canvas.width,canvas.height)
     // Detect missing world renders before compositing the HUD.
     const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
     let lo=255,hi=0
     for(let i=0;i<pixels.length;i+=4*997){lo=Math.min(lo,pixels[i]);hi=Math.max(hi,pixels[i])}
     check(hi-lo>18,action+' empty image')
     ctx.drawImage(hud,0,0,canvas.width,canvas.height)
     const j=frames.length,x=(j%3)*w,y=Math.floor(j/3)*row
     check(y<board.height,'contact sheet overflow')
     pen.drawImage(canvas,x,y,w,h)
     pen.fillText(name+' / '+action+'   '+ticks+'t',x+9,y+h+17)
     frames.push({action,ticks,clock:p.clock,weapon:p.weapon,since:p.since,ammo:p.ammo.slice(),backup:p.backup.slice(),reload:p.reload,draw:p.draw,zoom:p.zoom,spin:p.spin,kick:p.kick,data:jpeg(canvas,.92)})
    }
    // Stationary player and no AI interference, using real equip/fire/reload/tick.
    window.lab.go(false)
    s.nextClass=role;game.start('tdm')
    for(const b of s.fighters.slice(1))b.dead=3600
    ui.fps=30
    if(slot){
     game.equip(slot);advance(6);capture('switch-out')
     advance(8);capture('switch-in')
    }
    advance(30);check(p.type===role&&p.weapon===slot,'equip')
    capture('idle')
    advance(18,{forward:1,right:.18});capture('move')
    advance(24)
    if(slot===2){
     for(const heavy of [false,true]){
      const id=heavy?'heavy':'light'
      game.fire(heavy);check(p.swing>0&&p.heavy===heavy,id+' swing start')
      const contact=Math.ceil(p.swing*90)
      advance(contact-1);capture(id+'-approach')
      check(p.swing>0,id+' early impact')
      advance(1);capture(id+'-contact')
      check(p.swing<=0,id+' late impact')
      advance(heavy?9:6);capture(id+'-follow')
      advance(heavy?46:26);capture(id+'-return')
     }
    }else{
     const full=p.ammo[slot],spare=p.backup[slot]
     if(role===1){advance(45,{alt:true});capture('preheat');check(p.spin>.99&&p.ammo[slot]===full,'preheat')}
     game.fire();advance(3);capture('kick')
     check(p.ammo[slot]===full-1,'round consumption')
     advance(24);capture(slot===1?'pump':'recover')
     advance(33)
     game.reload()
     check(p.reload>0,'reload did not start')
     const started=ticks
     for(const progress of [.2,.45,.7,.9]){
      advance(started+Math.floor(progress*p.duration*90)-ticks)
      capture('reload-'+Math.round(progress*100))
      check(p.reload>0&&p.ammo[slot]===full-1,'early refill')
     }
     advance(Math.ceil(p.reload*90)+4)
     capture('ready')
     check(p.reload===0&&p.ammo[slot]===full&&p.backup[slot]===spare-1,'reload bookkeeping')
     if(role===2||slot===1){
      ui.down.add('alt');window.lab.choose('alt')
      advance(45,{alt:true});capture('aim')
      check(p.zoom>.9,'aim did not settle')
     }
    }
    const trimmed=document.createElement('canvas')
    trimmed.width=board.width;trimmed.height=row*Math.ceil(frames.length/3)
    trimmed.getContext('2d').drawImage(board,0,0)
    return {frames,sheet:jpeg(trimmed,.91)}
   }
  })
  for(const item of weapons){
   const [name]=item
   const {frames,sheet}=await page.evaluate(args=>window.exercise(args),item)
   writeFileSync(join(folder,name+'-sheet.jpg'),Buffer.from(sheet,'base64'))
   for(const {action,data,...metrics} of frames){
    const file=name+'-'+action+'.jpg'
    writeFileSync(join(folder,file),Buffer.from(data,'base64'))
    records.push({size,name,action,file,...metrics})
   }
   console.log(size,name,frames.length+' frames')
  }
  await page.close()
 }
 assert.deepEqual(errors,[])
 console.log('First-person review:',records.length,'frames in',out)
}finally{
 writeFileSync(join(out,'frames.json'),JSON.stringify({errors,records},null,2))
 await browser.close()
}
