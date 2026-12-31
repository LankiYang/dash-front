import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>1})
 await page.goto(pathToFileURL('大冲锋.html').href+'?test')
 const results=await page.evaluate(()=>{
  const {s,p,game,world}=lab,rows=[]
  for(const map of ['town','farm','dock','mesa']){
   lab.choose(map,true)
   if(map!==world.id)throw Error('map selection failed '+map)
   for(let team=0;team<2;team++)for(const initial of [true,false])for(let seat=0;seat<5;seat++){
    p.seat=seat;p.team=team
    s.lan={interpolate(){},send(){}}
    for(const b of s.fighters)b.vacant=!!b.i
    game.start('tdm')
    if(!initial){p.deaths=1;p.dead=.01;game.tick(.02,{forward:0,right:0})}
    const {x,y,z}=p
    const obstructed=world.blocks.some(b=>x>b.x0-.31&&x<b.x1+.31&&z>b.z0-.31&&z<b.z1+.31&&b.y<y+1.79&&b.top>y+.264)
    for(let j=0;j<60;j++)game.tick(1/60,{forward:1,right:0})
    rows.push({map,team,initial,seat,x,y,z,obstructed,distance:Math.hypot(p.z-z,p.x-x)})
   }
  }
  return rows
 })
 assert.equal(results.length,80)
 for(const r of results){
  assert(!r.obstructed&&r.distance>4,JSON.stringify(r))
  for(const a of results)if(a.map===r.map&&a.initial===r.initial&&a.team===r.team&&a.seat!==r.seat){
   assert(Math.hypot(a.x-r.x,a.z-r.z)>.85,'overlapping seats '+JSON.stringify([a,r]))
  }
 }
 console.log('PASS',results.length,'LAN starts, minimum one-second advance',Math.min(...results.map(r=>r.distance)).toFixed(2))
}finally{await browser.close()}
