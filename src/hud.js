import mesaDay from '../art/mesa-day.jpg'
import mesaNight from '../art/mesa-night.jpg'
import {deskView} from './deskView.js'
import {gearFor,equipped,activeFit} from './armory.js'
import dockDay from '../art/dock-day.jpg'
import dockNight from '../art/dock-night.jpg'
import {matchOverlay,chartObjectives} from './modeHud.js'
import {shortGoal,modeName,arenas} from './rules.js'
import {drawLogo} from './aceLogo.js'
import {damageNumbers,impactSight,killMedal,killFeed} from './killMarks.js'
import {glyphs} from './aceType.js'
import {digits,mark} from './aceMarks.js'
import {meters,ordnance,actionAt,actionProgress} from './aceMeters.js'
import {dispatch,ink as navy,paper as fill,saffron as gold,mint as cyan,scarlet as red,azure as blue} from './dispatch.js'
import {farmBases} from './farmPlan.js'
import {farmChart} from './farmMap.js'
import farmDay from '../art/farm-day.jpg'
import farmNight from '../art/farm-night.jpg'
import {baseX,depotOffset,baseZ,radarScale,perimeter} from './townPlan.js'
import {T,v,PI,tau,mix,clamp} from './mesh.js'
import {camera,world,mobile} from './render.js'
import {badges} from './record.js'
import cards from '../art/portraits.json'
const pictures=cards.map(src=>{const i=new Image();i.src=src;return i})
import {weapons,roles,kits,masterySlots,launchers,primarySlot,hasShoulderCamera} from './loadout.js'
import townDay from '../art/town-day.jpg'
import townNight from '../art/town-night.jpg'
const views=[townDay,townNight,farmDay,farmNight,dockDay,dockNight,mesaDay,mesaNight].map(src=>{const img=new Image();img.src=src;return img})
import charge from '../art/crate.png'
import bomb from '../art/bomb.png'
const labels=masterySlots
const imgs=[charge,bomb].map(src=>{let i=new Image();i.src=src;return i})
const icons={
 chat:'M-16 -14L18 0L-16 14L-10 2L5 0L-10 -2Z',
 job:'M-16 15V-1Q-11 -12 -4 -3V15H-9V6H-11V15ZM-15 -11A5 5 0 1 0 -5 -11A5 5 0 1 0 -15 -11 M0 -16H4V16H0ZM4 -15Q10 -19 18 -15V-3Q12 -6 4 -3Z',
 list:'M-18 -12H18V-7H-18ZM-18 -3H9V2H-18ZM-18 6H-3V11H-18Z',
 wrench:'M-17 8L1 -4Q-2 -17 13 -16L6 -10L8 -5L13 -4L19 -10Q19 4 6 2L-11 16Q-19 17 -17 8',
 exit:'M-18 -6L-5 -16V-10H5C23 -10 23 14 6 14H-7V7H5C14 7 14 -3 5 -3H-5V3Z',
 pen:'M-17 17L-13 5L7 -15Q15 -18 17 -8L-5 12ZM-9 2L-3 8L-1 6L-7 0Z',
 jump:'M-22 10L0 -13L22 10Z',
 reload:'M16 -16L16 -2H2L8 -8A11 11 0 0 0 -11 -1H-16A16 16 0 0 1 12 -12ZM-16 16V2H-2L-8 8A11 11 0 0 0 11 1H16A16 16 0 0 1 -12 12Z',
 speaker:'M-16 -6H-10L0 -12V12L-10 6H-16Z M5 -7Q12 0 5 7L3 5Q8 0 3 -5Z M10 -12Q22 0 10 12L8 10Q18 0 8 -10Z',
 close:'M-14 -11L-11 -14L0 -3L11 -14L14 -11L3 0L14 11L11 14L0 3L-11 14L-14 11L-3 0Z'
}
for(let k in icons)icons[k]=new Path2D(icons[k])
const white='#fffefa',font='"PingFang SC","Microsoft YaHei",sans-serif'
const pad=(x,n=2)=>String(Math.trunc(x)).padStart(n,0)
export function hud(game,ui){
 let cv=document.querySelector('#screen'),c=cv.getContext('2d'),w=1280,h=576,X=w/2,Y=h/2,buttons=[],positions={}
 const s=game.state,p=s.p
 const dock=()=>world.id==='dock'
 const mesa=()=>world.id==='mesa'
 const farm=()=>world.id==='farm'
 const objective=()=>arenas[world.id].spot
 const battleName=()=>modeName(s.mode,world.id)
 const {plate,btn,lobby,ribbon,pin,paint}=dispatch(c,{hit,rect,poly,text,gradient,circle,arc,ui})
 const kit=()=>p.gear.primary
 const weaponName=()=>p.gear.names[p.weapon]
 const backName=()=>ui.mode==='ready'?'返回备战':'返回战场'
 function headshot(i,x,y,r){
  c.save();circle(x,y,r,'#173241');c.clip()
  c.drawImage(pictures[i],x-r*2.04,y-r*1.16,r*4.08,r*3.06);c.restore()
 }
 function zoneColor(){return s.zone.contested?gold:s.zone.owner===0?red:s.zone.owner===1?blue:fill}
 function zoneUI(){
  if(s.mode!=='zone'||p.dead)return
  const z=s.zone,k=zoneColor(),d=Math.hypot(p.x-z.x,p.z-z.z)
  const side=z.owner===0?'红队':'蓝队'
  const status=z.contested?'争夺中':z.owner<0?'待占领':z.progress>=1?side+'控制':z.counts[1-z.owner]>0?'夺回中':side+' '+Math.floor(z.progress*100)+'%'
  c.save();c.translate(X,79)
  paint('M-118 -9Q0 -22 118 -9L106 16Q0 24 -106 16Z','#121d38ea',navy,2)
  c.restore()
  text(objective()+'   '+(d>z.r?Math.ceil(d)+' 米':'圈内'),X-94,80,14,white,600,'left')
  text(status,X+93,80,15,k,750,'right')
  rect(X-95,91,190,4,'#48617b',1)
  if(z.progress>0)rect(X-95,91,190*z.progress,4,k,1)
  if(p.dead||d<=z.r||ui.mode==='ready')return
  const dx=Math.atan2(p.x-z.x,p.z-z.z)-p.yaw
  const ang=Math.atan2(Math.sin(dx),Math.cos(dx))
  const x=X-clamp(ang*X*.72,-X+212,X-225)
  const y=Y*.59
  c.save();c.translate(x,y);c.rotate(-ang)
  poly([[0,-14],[11,9],[0,4],[-11,9]],k,navy,1.6);c.restore()
  text('A',x,y+23,14,k,900,'center',2)
 }
 function weaponIcon(slot,x,y,width){ordnance(c,p.type,slot,x,y,width,p.gear.slots[slot])}
 function resize(){
  let W=innerWidth,H=innerHeight,R=Math.min(devicePixelRatio,2400/Math.max(W,H))
  cv.width=W*R;cv.height=H*R
  let k=Math.min(W/1280,H/576)
  w=W/k;h=H/k;X=w/2;Y=h/2;c.setTransform(cv.width/w,0,0,cv.height/h,0,0)
 }
 function text(t,x,y,size=15,col=white,weight=600,align='center',stroke=0){
  c.font=weight+' '+size+'px '+font;c.textBaseline='middle';c.textAlign=align
  c.shadowColor='rgba(0,7,23,.85)';c.shadowBlur=3;c.shadowOffsetY=1.5
  c.lineJoin='round'
  if(stroke){c.strokeStyle='#422531';c.lineWidth=stroke;c.strokeText(t,x,y)}
  c.fillStyle=col;c.fillText(t,x,y)
  c.shadowBlur=0;c.shadowOffsetY=0
 }
 function rect(x,y,W,H,color,r=0,border=null,bw=1){
  c.beginPath();c.roundRect(x,y,W,H,r);color&&(c.fillStyle=color,c.fill())
  if(border){c.lineWidth=bw;c.strokeStyle=border;c.stroke()}
 }
 function circle(x,y,r,f,stroke,width=1){
  c.beginPath();c.arc(x,y,r,0,tau);if(f){c.fillStyle=f;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function arc(x,y,r,a,b,color,l=3){
  c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=l;c.stroke()
 }
 function poly(pts,color,stroke=null,l=1){
  c.beginPath();for(let [x,y] of pts)c.lineTo(x,y);c.closePath()
  c.fillStyle=color;c.fill()
  if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
 }
 function gradient(x,y,xx,yy,...colors){
  let g=c.createLinearGradient(x,y,xx,yy);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
 }
 function hit(id,x,y,W,H=W,r=0){buttons.push({id,x,y,W,H,r})}
 function button(id,label,ico,x,y,r=39,alpha=.88){
  let k=ui.layout[id]
  if(k){x=k[0]*w;y=k[1]*h}
  if(ui.panel==='layout'&&!['fire','alt','jump','reload','special'].includes(id))return
  positions[id]=[x,y,r]
  c.save();c.translate(x,y);c.globalAlpha=alpha
  const pressed=ui.down.has(id)
  const primary=id==='fire',tone=pressed?gold:primary?'#ffbd71':fill
  circle(0,2,r+1,'#101c3475',navy,2)
  circle(0,0,r,pressed?'#c5542cd9':primary?'#a32f2878':'#1027489e',tone,1.9)
  arc(0,0,r-4,-2.8,-.85,'#fff9dd99',2.1)
  if(primary){
   arc(0,0,r-5,.62,2.52,gold,2.4)
   for(const i of [-1,1])circle((r-4)*i,0,2,gold)
  }
  if(ui.panel==='layout')circle(0,0,r-3,null,gold,2)
  c.save();c.translate(0,label?-8:0);c.fillStyle=id==='sound'?gold:'#ffffffdd'
  if(ico==='fire'||ico==='alt'){
   let f=ico==='fire'?1:.74
   c.scale(f,f)
   for(let i=0;i<4;i++){rect(-2,-22,4,9,'#ffffffdd');c.rotate(PI/2)}
   circle(0,0,15,null,'#ffffffed',4)
   circle(0,0,ico==='fire'?9:8,ico==='fire'?white:null,white,2)
   if(ico==='alt'){rect(-2,-15,4,30,white);rect(-15,-2,30,4,white)}
  }else if(ico==='special'){
   circle(0,0,16,p.type?'#165281':'#836342')
   if(s.bomb?.playerAction){circle(0,0,13,null,gold,2.8);rect(-1.5,-9,3,10,white);c.rotate(-.93);rect(-1.5,0,3,9,white)}
   else if(s.evac?.near||p.type===3){rect(-13,-4,26,8,'#59ffbf');rect(-4,-13,8,26,'#59ffbf')}
   else if(p.type===1)poly([[0,-15],[13,-10],[10,5],[0,14],[-10,5],[-13,-10]],cyan,white,2)
   else if(p.type===2)poly([[0,-13],[12,-13],[2,-2],[10,-2],[-9,15],[-2,3],[-10,3]],gold)
   else if(p.type===4){poly([[-15,-7],[0,-12],[15,-7],[12,2],[0,9],[-12,2]],cyan);circle(0,-2,7,navy,gold,2);circle(0,-2,3,gold)}
   else if(p.type===5){poly([[0,-16],[11,-4],[12,6],[4,14],[-7,13],[-13,4],[-9,-8],[-5,-3]],'#ff8846',gold);circle(0,7,5,fill)}
   else if(p.type===6){c.scale(.8,.8);c.fillStyle=gold;c.fill(icons.wrench)}
   else c.drawImage(imgs[0],-14,-12,28,24)
  }else{
   if(ico==='jump'){c.shadowColor='#fff';c.shadowBlur=10}
   c.fill(icons[ico])
   if(id==='sound'&&!ui.sound){c.fillStyle=red;c.rotate(.76);c.fillRect(-2,-20,4,40)}
  }
  c.restore()
  if(label)text(label,0,r*.55,r>43?17:14,white,730,'center',2.5)
  if(id==='special'&&actionProgress(s)>0)arc(0,0,r-2,-PI/2,tau*Math.min(1,actionProgress(s))-PI/2,actionAt(s)||p.boost>=1?'#55ff8d':gold,3)
  if(id==='reload'&&p.reload>0)arc(0,0,r-2,-PI/2,tau*(1-p.reload/p.duration)-PI/2,gold,4)
  c.restore();hit(id,x,y,r*2,r*2,r)
 }
 let returns=[],townBlocks
 function refreshFences(){
 if(townBlocks===world.blocks)return
 townBlocks=world.blocks;returns=[]
 for(const j of [-1,1]){
  const posts=world.blocks.filter(b=>b.tag==='picket'&&Math.sign(b.z)===j)
  const first=posts[0],last=posts.at(-1)
  if(first)returns.push([[first.x,first.z],[first.x,last.z],[last.x,last.z]])
 }
 }
 function schematic(full){
  if(farm())return farmChart(c,full)
  if(mesa()){
   poly(world.perimeter,full?'#86553e':'#493539da','#ffe7c1',.28);c.clip()
   for(const side of [1,-1])for(const j of [-1,1])rect(side*9.58+j*.79,-29,.23,58,'#ebac6d')
   circle(0,0,4.29,'#fca44e4f','#ffd397',.22)
   const tones={border:'#ffe6bd',house:'#f1b373',railcar:'#326b73',ore:'#483d41',water:blue,
    step:'#ffd293',loft:'#bd9067',rail:'#fbc463',bale:'#ffcb57',pillar:'#f29a5a',stall:'#ff9780'}
   for(const b of world.blocks){
    if(['roof','lintel','arch'].includes(b.tag))continue
    const col=b.tag==='station'?(b.z>0?red:blue):tones[b.tag]||'#ad6237'
    rect(b.x0,b.z0,b.w,b.d,col,0,navy,.13)
   }
   return
  }
  if(dock()){
   poly(world.perimeter,full?'#2c5160':'#1a3343ce','#fae7c0',.27);c.clip()
   for(const b of world.blocks){
    if(b.tag==='roof'||b.tag==='beam')continue
    const color=b.tag==='cargo'?['#ca6b49','#468dc1','#489382','#ca964b'][b.swatch]:({stairs:'#97a7ba',crane:gold,crate:'#c08b57',fence:fill,landing:'#6c87a1',base:b.z>0?red:blue,rail:gold})[b.tag]
    rect(b.x0,b.z0,b.w,b.d,color,0,navy,.13)
   }
   return
  }
  refreshFences()
  const line=full?'#c6dcd4':'#d3dfcd',bg=full?'#234950':'#244448ca'
  poly(perimeter,bg,line,full?.33:.51)
  c.clip()
  if(full){
   for(let i=-30;i<=30;i+=5)rect(-24,i,48,.062,'#76b8cc28')
   for(let i=-20;i<=20;i+=5)rect(i,-35,.066,70,'#76b8cc28')
  }
  const colors=full?{wall:'#8397a2',box:'#c99858',fence:'#f9c07e',landing:'#4e98a6',stairs:'#458392',rail:'#a6efe5',base:'#fff0e1',cab:'#b0c5cf',parapet:'#85d0c4'}:
    {wall:'#557681',fence:'#bd915d',landing:'#498280',stairs:'#4f7371',rail:'#99e6cc',cab:'#79534b'}
  for(const j of [-1,1]){
   const bx=j*depotOffset(j),bz=j*baseZ
   rect(bx-4,bz-3,8,6,full?(j<0?'#296baf':'#c0454e'):'#bd8582',.24,line,.22)
   for(let i=-7;i<=7;i++)if(Math.abs(i)>3)rect(bx+i*.5,bz-3,.092,6,full?'#c5e4e9aa':'#f9d9ce97')
  }
  for(const e of world.blocks){
   if(!(e.tag in colors))continue
   const step=e.tag==='stairs'
   rect(e.x0,e.z0,e.w,e.d,colors[e.tag],0,step?(full?'#113441':'#d19c9c'):full?'#0b283a':line,step?.094:full?.102:.198)
  }
  for(const outline of returns)poly(outline,colors.fence,full?'#0b283a':line,.21)
  circle(0,0,2.03,full?'#4b9abf':'#999ea9b0',fill,.345)
  if(full)circle(0,0,.73,'#9ee4ef')
 }
 // The overhead camera in tools/overhead.mjs spans 76 units vertically.
 // Both map styles use live supply state, ally positions and view direction.
 function drawPlan(full){
  c.save()
  const photo=full&&ui.aerial&&views[Number(ui.night)+(farm()?2:dock()?4:mesa()?6:0)]
  const overhead=photo&&photo.naturalWidth
  if(overhead){
   const height=farm()?104:76,width=height*photo.naturalWidth/photo.naturalHeight
   c.save()
   rect(-width/2,-height/2+.8,width,height-1.6,null,1.4);c.clip()
   c.drawImage(photo,-width/2,-height/2,width,height)
   rect(-width/2,-height/2,width,height,'#02112652')
   c.restore()
   if(!farm()){poly(world.perimeter,'#00000000','#ffefc1a6',.17);c.clip()}
  }else schematic(full)
  if(farm())for(const [team,base] of farmBases.entries()){
   for(const x of base.doors){
    const a=Math.sign(x-base.x)
    c.save();c.translate(x+a*1.65,base.threshold);c.scale(a,1)
    poly([[1.3,0],[-.9,-1.08],[-.45,0],[-.9,1.08]],team?blue:red,navy,.23);c.restore()
   }
  }
  if(s.mode==='zone')circle(s.zone.x,s.zone.z,s.zone.r,'#ffdf9426',zoneColor(),.34)
  chartObjectives(c,s,full,circle,poly)
  if(ui.trail&&farm()){
   c.save()
   c.beginPath();c.moveTo(p.x,p.z)
   for(const a of ui.trail.nodes.slice(1))c.lineTo(a.x,a.z)
   c.lineJoin=c.lineCap='round'
   c.lineWidth=full?1.06:1.23;c.strokeStyle='#0c2f42';c.stroke()
   c.lineWidth=full?.48:.64;c.strokeStyle='#79ffe5';c.setLineDash([1.14,.72]);c.stroke()
   c.restore()
  }
  for(let e of world.supplies){
   if(s.mode==='knife'&&e.type==='ammo')continue
   if(!full&&(e.cd>0||!farm()&&e.y>2&&p.y<1.1))continue
   c.globalAlpha=e.cd>0?.28:1
   c.save();c.translate(e.x,e.z)
   if(overhead)circle(0,0,1.05,navy)
   if(!full)c.scale(1.8,1.8)
   if(e.type==='heal'){
    if(!full&&Math.abs(e.z)>25)rect(-.92,-.93,1.84,1.86,'#052b12',.14)
    const path=[[-.28,-.81],[.28,-.81],[.28,-.27],[.81,-.27],[.81,.27],[.28,.27],[.28,.81],[-.28,.81],[-.28,.27],[-.81,.27],[-.81,-.27],[-.28,-.27]]
    poly(path,full?'#6ffeb3':'#2ffe57','#165738',.178)
   }else{
    for(let j=-1;j<=1;j++){
     const h=j*.482
     poly([[-.74,h-.2],[.39,h-.2],[.79,h],[.39,h+.2],[-.74,h+.2]],gold,'#7c4921',.103)
    }
   }
   c.restore();c.globalAlpha=1
  }
  for(const f of s.fighters)if(f.i&&!f.dead&&(f.team===p.team||!full&&(f===s.target||f.since<.24&&Math.hypot(f.x-p.x,f.z-p.z)<20))){
   c.save();c.translate(f.x,f.z);c.rotate(-f.yaw)
   if(full)circle(0,0,.56,'#66f4cd',overhead?navy:white,overhead?.17:.08)
   else poly([[0,-1.57],[-1,1.1],[0,.7],[1,1.1]],f.team!==p.team?'#ff6a66':'#aeffad',f.team!==p.team?'#b53a59':'#62de64',.287)
   c.restore()
  }
  c.translate(p.x,p.z);c.rotate(-p.yaw)
  if(!full)c.scale(1.36,1.36)
  poly([[0,-1.91],[-1.27,1.5],[0,1.04],[1.27,1.5]],full?'#ffdc82':'#cdff9b',full?navy:'#30ed49',.3)
  c.restore()
 }
 function map(){
  const cx=96,cy=91,R=75
  circle(cx,cy+3,R+6,'#07132891')
  circle(cx,cy,R+4,navy,fill,2)
  c.save();circle(cx,cy,R,'#152744cc');c.clip()
  c.translate(cx,cy);c.scale(radarScale,radarScale);c.translate(-p.x,-p.z)
  drawPlan(false)
  c.restore()
  circle(cx,cy,R,null,'#86bdd6',1.5)
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16
   arc(cx,cy,R-3,a-.01,a+.01,i%4?'#fff8d58c':fill,i%4?3:6)
  }
  poly([[85,9],[107,9],[96,27]],red,navy,2)
  mark(c,'map',42,149,28,fill,navy,4)
  if(!mobile){circle(151,146,14,navy,fill,1.7);text('G',151,146,15,fill,850)}
  hit('atlas',cx,cy,168,168,86)
  if(p.type===0&&p.launcher&&!p.weapon&&!p.dead&&ui.mode==='playing'){
   const count=s.shots.filter(q=>q.remote&&q.owner===p&&!q.gone).length
   rect(w-263,h-119,107,26,'#101a2dbc',5)
   text('遥爆弹  '+count+' / 6',w-209,h-105,15,gold)
  }
 }
 function atlas(){
  const a=X-485,b=Y-265
  plate(a,b,970,530)
  const u=a+290,v=b+265,sc=farm()?4.91:6.94
  c.save();c.translate(u,v);c.scale(sc,sc)
  drawPlan(true);c.restore()
  const landmarks=mesa()?[
   ['蓝队站房',0,-25,1,blue],['接应广场',0,-17.7,-1,cyan],['西侧货车',-9.58,-8.48,-1,fill],
   ['日晷',0,0,-1,gold],['东侧高台',18.44,3,1,cyan],['西南水塔',-13.5,17.46,-1,fill],['红队站房',0,25,1,red]
  ]:dock()?[
   ['蓝队仓库',0,-25,1,blue],['西侧栈台',-17,-8,-1,cyan],
   ['A 货台',-12,0,-1,gold],['B 货台',12,0,1,gold],
   ['东侧栈台',17.5,8,1,cyan],['红队仓库',0,25,-1,red]
  ]:farm()?[
   ['蓝队复活车',farmBases[1].x,-42,1,blue],['西侧铁轨',-17,-7.7,-1,cyan],
   ['中央谷仓',0,0,1,gold],['东侧铁轨',17,7.7,1,cyan],['红队复活车',farmBases[0].x,42,-1,red]
  ]:[['蓝方基地',-depotOffset(-1),-baseZ,-1,blue],['二楼平台',-9.5,4.82,-1,cyan],['左横巷',-8.3,12.4,-1,fill],['红方基地',baseX,baseZ,1,red],['右横巷',5.34,12.64,1,fill],['喷泉',1.45,0,1,gold],['外楼梯',4.3,-8.8,1,cyan]]
  for(const [name,x,z,j,color] of landmarks){
   const x1=u+sc*x,y1=v+sc*z,x2=u+j*185
   if(ui.aerial)rect(Math.min(x1,x2),y1-1,Math.abs(x1-x2),3,'#07142399')
   circle(x1,y1,2.7,color)
   rect(Math.min(x1,x2),y1,Math.abs(x1-x2),1,color+'bb')
   text(name,x2+8*j,y1,15,color,730,j>0?'left':'right')
  }
  const x=a+583
  rect(x-24,b+27,1,467,'#497188')
  glyphs(c,world.name,x,b+53,34,gold,'left',navy,4)
  btn('aerial',(ui.aerial?'战术图':'实景俯视')+(mobile?'':'  V'),x+267,b+54,142,39)
  text((ui.night?'夜间':'白天')+'    /    '+battleName()+'    /    '+(s.lan?'同网房间':s.drill?'自由练习':s.raid||s.evac?'小队挑战':'5 对 5'),x,b+95,16,cyan,620,'left')
  const hints=s.carts?[
   [0,'沿红线护送','靠近红车，最多 3 人提高车速。'],
   [1,'在谷仓交锋','进入蓝车范围即可阻拦对方前进。'],
   [2,'争夺终点','超时先比较车程，再比较当回合积分。']
  ]:s.evac?[
   [0,'日晷广场坚守','倒地后可以救援。医疗兵扶起队员速度更快。'],
   [1,'提前转移','沿黄线从中央或两侧绕行，接应点在北站。'],
   [2,'清空 H 区','接应机只停留 39 秒。清空追兵后停留 2.2 秒。']
  ]:mesa()?[
   [0,'穿过日晷广场','两座石门之间视野开阔，注意高台交叉火力。'],
   [1,'争夺两侧高台','沿外墙走到木梯，登上平台俯瞰日晷。'],
   [2,'矿车掩体','矿车能挡住平射，远离弹着点以免被溅射。']
  ]:dock()?[
   [0,'双门仓库','从两侧出口接近中央吊机，利用箱堆掩护。'],
   [1,'登上栈台','沿海侧的金属梯可登高，俯瞰两处货台。'],
   [2,'据点爆破','攻方进入圈内启动，守方靠近装置拆除。']
  ]:farm()?[
   [0,'双侧出车','车厢两侧都能出门，箭头标出出口。'],
   [1,'中央谷仓',s.mode==='zone'?'进入谷仓标记圈，清走敌人再占点。':'穿过中央货棚时，留意两侧交叉火力。'],
   [2,'沿铁轨包抄','两侧弯道各有一处医疗补给。']
  ]:[[0,'正面压制','出车后左转进入主街，沿路接近喷泉。'],[1,'高处支援','外楼梯可上平台，桥下拱廊另有血包。'],[2,'侧巷绕行','穿过沿街楼房之间的横巷，绕到侧路。']]
  for(const [j,k,d] of hints){
   text(k,x,b+149+69*j,18,gold,720,'left')
   text(d,x,b+176+69*j,16,white,520,'left')
  }
  rect(x,b+353,336,1,'#456680')
  text('▲  自己       ●  队友       ✚  生命       ≡  弹药',x,b+383,16,fill,660,'left')
  if(farm()){
   const mode=ui.trailChoice===2?'关闭':s.carts?ui.trailChoice?'拦截蓝车':'护送红车':s.mode==='zone'?'前往谷仓':'离开复活车'
   btn('route','路线  ·  '+mode+'    ⇄',x+165,b+420,325,41)
  }else text(mobile?'点小地图查看全图':'按 G 打开或关闭战术地图',x,b+417,15,cyan,540,'left')
  btn('back',backName(),x+165,b+470,332,49,true)
 }

 function scoped(){return p.type===4&&!p.weapon&&!p.dead&&p.zoom>.1}
 function optic(){
  if(!scoped())return
  const radius=Math.min(h*.44,w*.36)
  c.save()
  c.globalAlpha=clamp((p.zoom-.1)*1.33,0,1)
  c.beginPath();c.rect(0,0,w,h);c.arc(X,Y,radius,0,tau);c.fillStyle='#040c15fa';c.fill('evenodd')
  const g=c.createRadialGradient(X,Y,radius*.42,X,Y,radius)
  g.addColorStop(0,'#0e4c5a00');g.addColorStop(.84,'#103e5524');g.addColorStop(1,'#061727e3')
  circle(X,Y,radius,g,'#070e17',6)
  circle(X,Y,radius+6,null,'#446073',1.8)
  circle(X,Y,radius-5,null,'#c9e9f390',1)
  c.translate(X,Y)
  const band=radius/12,ink='#0d1c25'
  for(let i=0;i<4;i++){
   if(i!==1){
    rect(band*7,-3,band*5,6,ink)
    rect(6,-.78,radius-7,1.56,ink)
   }else rect(6,-.78,band*4,1.56,ink)
   for(let n=1;n<=(i===1?4:7);n++){
    const d=n%2?3.5:7
    rect(n*band,-d,1.6,2*d,ink)
   }
   for(let n=-8;n<=8;n++){
    c.save();c.rotate(n*PI/36)
    rect(radius-6-(n%3?4:10),-1,n%3?4:10,2,'#ccebf194')
    c.restore()
   }
   c.rotate(PI/2)
  }
  const v=radius*.54,k=p.charge>=1?gold:cyan
  rect(-86,v-8,172,39,'#041a2dea',4,'#a3c4d988')
  text(p.charge>=1?'蓄力完成':'蓄力   '+Math.floor(p.charge*100)+'%',0,v+5,15,k,700)
  for(let j=0;j<14;j++)rect(-69+10*j,v+18,8,5,p.charge*14>=j+1?k:'#436077',1)
  c.restore()
 }
 function specialist(){
  const active=p.focus>0?'鹰眼  '+Math.ceil(p.focus)+' 秒':p.heatGuard>0?'耐热装甲  '+Math.ceil(p.heatGuard)+' 秒':''
  if(active){
   rect(83,h-116,147,26,'#061425da',4)
   text(active,156,h-103,15,cyan,700)
  }
  const a=s.station
  if(a){
   const boost=a.overclock>0
   const msg=(boost?'超频  '+Math.ceil(a.overclock)+' 秒':'补给站  '+Math.ceil(a.life)+' 秒')+'    '+Math.round(Math.hypot(a.x-p.x,a.z-p.z))+' 米'
   const cool=p.deployCD>0
   rect(83,h-116,cool?261:162,26,'#061425da',4)
   text(msg,96,h-103,15,boost?gold:cyan,700,'left')
   if(cool)text('部署冷却  '+Math.ceil(p.deployCD)+' 秒',331,h-103,14,fill,650,'right')
  }
  if(p.weapon||p.reload||p.draw||p.dead)return
  let msg='',color=cyan
  if(p.type===5&&p.airCD>0)msg='气浪冷却   '+p.airCD.toFixed(1)+' 秒'
  if(p.type===6){
   const site=s.placement
   if(p.deployCD>0)return
   else if(site?.ok)msg=mobile?'点按部署补给站':'右键部署补给站'
   else if(site){msg=site.reason||'此处无法部署';color=gold}
  }
  if(msg){
   const width=Math.max(170,Array.from(msg).length*16+26)
   rect(X-width/2,Y+49,width,29,'#071b2adc',5)
   text(msg,X,Y+64,15,color,680)
  }
 }
 function aim(){
  let pt=v(),placed=[]
  function screen(a){pt.copy(a).project(camera);return pt.z<1&&pt.z>0&&Math.abs(pt.x)<1&&Math.abs(pt.y)<1}
  for(let a of [s.target,...s.fighters]){
   if(!a||!a.i||a.dead||a.boss||a.team!==p.team&&a!==s.target||a===s.target&&placed.length>0||!screen({x:a.x,y:a.y+(a.type===0?2.37:2.22),z:a.z}))continue
   let x=X+pt.x*X,y=Y-pt.y*Y
   if(scoped()&&Math.hypot(x-X,y-Y)>Math.min(h*.44,w*.36)-48)continue
   const enemy=a.team!==p.team
   let W=enemy?119:78,r=a.hp/a.max
   if(p.dead)continue
   if(!enemy){
    while(placed.some(q=>Math.abs(q.x-x)<108&&Math.abs(q.y-y)<32))y-=33
    if(y<29||x>w-510&&y<120||Math.abs(x-X)<(s.carts?255:200)&&y<(s.carts||s.raid||s.evac||s.drill||s.rules.out?150:s.mode==='zone'?119:73))continue
   }
   placed.push({x,y})
   c.globalAlpha=enemy?1:.88
   text((s.captains?.includes(a)?'★ ':'')+a.name,x,y-13,13,s.captains?.includes(a)?gold:enemy?red:cyan,680)
   rect(x-W/2,y-2,W,7,'#512635b8',4,'#fff0ccaf')
   rect(x-W/2+1,y-1,(W-2)*r,5,r>.4?(enemy?red:cyan):gold,3)
   if(enemy)text((a.scrapper?'装甲':roles[a.type])+'   '+a.hp+' HP',x,y+13,13,gold,800,'center',2)
   c.globalAlpha=1
  }
  const zoomed=scoped()
  damageNumbers(c,s,w,h,screen,pt,placed,zoomed?Math.min(h*.44,w*.36):0)
  if(p.dead)return
  impactSight(c,s,X,Y,zoomed)
  if(p.type>=4||s.station)specialist()
  let j=0
  if(p.type===3&&ui.down.has('alt')&&!p.weapon){
   const e=p.healing
   rect(X-110,Y+48,220,29,'#071b2adb',5)
   text(e?'治疗  '+e.name+'  '+e.hp+' / '+e.max:'对准 15 米内受伤的队友',X,Y+63,15,e?'#61ffa6':fill)
  }
  for(const q of s.shots)if(!q.gone&&q.owner===p)c.drawImage(imgs[1],X-90+j++*30,Y+(s.kill>0?47:81),24,24)
  killMedal(c,s,w,h,zoomed,mobile)
 }
 function controls(){
  if(!mobile&&ui.panel!=='layout'){
   for(const [i,id,label] of [[0,'pause','暂停 P'],[1,'board','战绩 Tab'],[2,'job','职业 C'],[3,'chat','指令']]){
    const x=w-40-i*64
    pin(id,id,x,33,18)
    text(label,x,65,13,fill,750,'center',3)
   }
   return
  }
  if(!ui.clean)button('sound','','speaker',250,39,31)
  else {button('options','设置','wrench',w-58,57,38);button('pause','暂停','exit',w-143,57,38)}
  let list=[['chat','消息','chat'],['job','职业','job'],['board','玩家','list'],['options','设置','wrench'],['pause','暂停','exit']]
  if(!ui.clean)list.forEach(([id,label,ico],i)=>button(id,label,ico,w-(s.carts||s.raid||s.evac||s.drill||s.rules.out?409:451)+i*(s.carts||s.raid||s.evac||s.drill||s.rules.out?69:75),44,32,.91))
  if(!ui.clean)button('layout','布局','pen',w-(s.carts||s.raid||s.evac||s.drill||s.rules.out?62:70),44,32)
  button('jump','跳跃','jump',w-58,h*.46,40)
  button('fire',p.weapon===2?'轻击':'开火','fire',w-271,h*.65,52)
  button('alt',[kit().alt,'瞄准','重击'][p.weapon],p.weapon===2?'close':'alt',w-276,h*.49,39)
  if((s.mode!=='knife'&&(!s.captains||s.captains[0]===p))||ui.panel==='layout')button('reload','换弹','reload',w-317,h-44,39)
  if((s.mode!=='knife'&&!s.captains)||ui.panel==='layout')button('special',actionAt(s)||['特殊','护甲','疾行','急救','鹰眼','耐热','超频'][p.type],'special',w-508,h-64,38,.74)
  if(ui.joy){
   let {x,y,dx,dy}=ui.joy
   circle(x,y,72,'#04324a50','#ddf6ffe0',2)
   circle(x+dx,y+dy,31,'#d1f1ff85',white,2)
  }
 }
 function log(){
  if(!ui.clean&&!p.dead){
   let y=Y-94
   for(let j=0;j<3;j++){
    if((s.mode==='knife'||s.captains&&s.captains[0]!==p)&&j!==2)continue
    const q=p.weapon===j,u=y+j*30
    c.save();c.translate(0,u)
    paint('M0 1L153 1Q172 3 176 13L164 26H0Z',q?'#1f3c6bec':'#152746b3')
    if(q)poly([[0,2],[13,2],[7,26],[0,26]],gold)
    c.restore()
    weaponIcon(j,15,u+6,45);hit('weapon'+j,83,u+14,161,29)
    const slot=[primarySlot(p.type),3,4][j],value=ui.record.mastery[slot]+(ui.settled?0:p.mastery[slot])
    const amount=value%1000
    text(p.gear.names[j],65,u+10,12,white,650,'left')
    for(let i=0;i<16;i++)rect(65+i*4.6,u+19,3.9,5,i<amount*.016?'#ffcb7b':'#192532',.7)
    text('LV'+Math.floor(value/1000),170,u+18,11,fill,620,'right')
   }
   if(mobile&&ui.fps)text(Math.round(ui.fps)+' FPS',w-40,96,13,fill,630,'center',2)
  }
  const feedBottom=p.dead?0:killFeed(c,s,w,mobile,ui.clean)
  if(!s.lan&&!p.dead&&!ui.clean&&!s.drill&&!s.raid&&!s.evac&&(s.revenge||!s.rules.rounds&&s.elapsed>=s.bountyReady)){
   const x=w-(mobile?305:221),y=Math.max(mobile?191:162,feedBottom+5)
   c.save();c.translate(x,y)
   paint('M7 1L211 4V37L8 40L19 20Z','#162039df',navy,2)
   mark(c,'star',21,21,25,gold,navy,3)
   c.restore()
   text(s.revenge?'复仇目标':'赏金目标',x+38,y+21,13,gold,620,'left')
   text(s.fighters[s.revenge||s.bounty].name,x+180,y+21,15,fill,720,'right')
  }
  if(s.elapsed<4.75&&!p.dead&&!ui.joy){
   c.globalAlpha=Math.min(1,4.75-s.elapsed)
   c.save();c.translate(0,h-(s.station||p.focus>0||p.heatGuard>0?158:130))
   paint('M0 0Q157 -7 270 2L253 16L264 28Q141 29 0 35Z','#162039e3')
   text(world.name+'   /   '+battleName()+'   /   '+shortGoal(s),22,15,15,fill,680,'left')
   c.restore()
   c.globalAlpha=1
  }
  s.notes.forEach(({msg,life},i)=>{c.globalAlpha=Math.min(1,life*3);text(msg,17,h-223-i*26,16,fill,600,'left',2)})
  c.globalAlpha=1
  if(!p.dead&&(p.shield>0||p.inBase)){
   const y=s.carts||s.raid||s.evac||s.drill||s.rules.out?162:s.mode==='zone'?122:86
   const status=(dock()||mesa())&&p.inBase?(p.shield>0||p.baseCooldown<=0?'基地保护   /   双侧出口':'已开火   /   保护暂停'):farm()&&p.inBase?(p.shield>0||p.baseCooldown<=0?'复活车内保护   /   双侧出口':'已开火   /   保护暂停'):'复活保护    '+p.shield.toFixed(1)+' 秒'
   c.save();c.translate(X,y)
   paint('M-122 -10Q0 -18 122 -10L108 12Q0 19 -108 12Z','#162039de',navy,1.3)
   paint('M-105 -8L-89 -8Q-88 2 -97 9Q-106 3 -105 -8Z',cyan)
   text(status,9,0,15,cyan,720);c.restore()
  }
 }
 function ready(){
  lobby({w,h,world,ui,s,p,mobile,role:roles[p.type],shoulder:hasShoulderCamera(p.type)})
 }
 function job(){
  const x=X-600,y=Y-262,i=s.nextClass
  const palette=['#db5830','#9c4051','#2270a5','#b84769','#4754a9','#bf4529','#378778']
  const categories=['范围火力','持续压制','机动突进','治疗支援','远距狙杀','近身控场','阵地补给']
  const gear=s.drill&&s.preview?.role===i?p.gear:gearFor(i,equipped(s,i),s.nextLauncher,ui.record,activeFit(s,i)),q=gear.primary
  rect(0,0,w,h,gradient(0,0,0,h,'#122548e3','#182d52b7','#0d1632f5'))
  for(let j=0;j<29;j++){
   const a=j*2*Math.PI/29
   poly([[X,y+340],[X+Math.cos(a)*w,y+340+Math.sin(a)*w],[X+Math.cos(a+.108)*w,y+340+Math.sin(a+.108)*w]],'#a6dfff0b')
  }
  ribbon(X,y+41,265,58,'#e7472e',-.014)
  glyphs(c,'选择职业',X,y+34,33,fill,'center',navy,4)
  for(const d of [-1,1]){
   c.save();c.translate(X+148*d,y+31);c.scale(d,1)
   paint('M0 3Q19 -15 62 -17L45 -4L54 -4L31 9H42L9 19Z',gold,navy,3)
   paint('M8 3L45 -9L29 0Z',fill);c.restore()
  }
  text(ui.mode==='ready'?'选择本局职业':s.drill?'切换立即生效':s.rules.out?'选择下一回合职业':'选择下次复活的职业',x+28,y+36,18,fill,730,'left')
  text(mobile?'点按头像查看装备':'数字 1 – 7  或  ← →  换人      Enter  确认',x+1175,y+36,15,fill,650,'right')
  for(let j=0;j<roles.length;j++){
   const cx=X+(j-3)*168,sel=i===j,hot=ui.over==='role'+j,rise=sel?13:hot?7:0
   const cy=y+184+Math.abs(j-3)*4-rise
   c.save();c.translate(cx,cy);c.rotate((j-3)*.024)
   const edge='M-70 -49Q0 -87 70 -49L64 27Q59 63 0 85Q-60 63 -65 27Z'
   paint(edge,null,navy,13)
   paint(edge,gradient(0,-58,0,70,sel?'#ffe8a6':'#719bbb',sel?'#f4ad29':palette[j],navy),sel?gold:'#c2e4e6',6)
   paint(edge,null,navy,2)
   c.save()
   const clip=new Path2D('M-73 -110H73L66 29Q55 67 0 88Q-55 67 -66 29Z')
   c.clip(clip)
   for(let k=0;k<12;k++){
    const a=k*.52
    poly([[0,6],[Math.cos(a)*52,Math.sin(a)*52],[Math.cos(a+.22)*61,Math.sin(a+.22)*61]],'#ffeed336')
   }
   const sz=[283,251,277,287,272,274,271][j]*(sel?1.062:1)
   c.drawImage(pictures[j],-sz/2,-108,sz,sz*.75)
   c.restore()
   circle(-56,-51,17,navy,sel?gold:fill,2)
   digits(c,j+1,-56,-51,19,sel?gold:fill)
   if(sel){
    mark(c,'star',55,-55,36,gold,navy,4)
    mark(c,'spark',-72,11,20,fill)
    mark(c,'spark',69,-21,15,fill)
   }
   ribbon(0,57,139,47,sel?'#df3925':'#263d67',-.02,sel?gold:'#90bcd9')
   glyphs(c,roles[j],0,51,22,fill,'center',navy,2.6)
   text(categories[j],0,97,16,sel?gold:fill,710)
   c.restore()
   hit('role'+j,cx,cy+6,158,226)
  }
  // A single folded briefing sheet carries the kit, with creases at the folds.
  c.save();c.translate(x+16,y+319)
  const sheet='M1 13L232 1L520 9L719 0L942 8L1165 3L1159 51L1167 106L935 111L710 103L515 111L233 103L0 110L7 58Z'
  paint(sheet,null,navy,9);paint(sheet,gradient(0,0,0,116,'#fff7df','#f3dfb4'),fill,3)
  for(const u of [245,532,730,940]){
   poly([[u-25,8],[u,7],[u-6,106],[u-35,105]],'#cc8b4919')
   paint('M'+u+' 14l-6 84',null,'#aa7b4a50',1.6)
  }
  const fields=[['主武器',q.name+'   '+q.mag+' / '+q.reserve,125],['副武器   /   近战',gear.side.name+'  ·  '+gear.blade.name,386],['生命   /   移速',q.hp+'  /  '+q.speed.toFixed(2),625],[mobile?'副键':'鼠标右键',q.alt,828],[mobile?'充能技能':'E   充能技能',q.special,1045]]
  c.textAlign='center';c.textBaseline='middle'
  for(const [title,value,u] of fields){
   c.font='750 15px '+font;c.fillStyle='#965039';c.fillText(title,u,37)
   c.font='850 19px '+font;c.fillStyle=navy;c.fillText(value,u,72)
  }
  c.restore()
  if(!i){
   for(let j=0;j<2;j++)btn('launcher'+j,launchers[j].name,X-471+175*j,y+477,161,44,j===s.nextLauncher)
   text(q.detail,X-197,y+477,17,gold,660,'left')
  }else{
   glyphs(c,roles[i],x+29,y+478,25,gold,'left',navy,3)
   text(q.detail,x+169,y+478,19,fill,600,'left')
  }
  btn('desk-locker',mobile?'背包配装':'背包配装   L',X+203,y+478,157,45)
  btn('back',ui.mode==='ready'?'确认出战':'返回战场',X+420,y+478,234,50,true)
 }
 function career(){
  const a=ui.record,x=X-433,y=Y-256
  plate(x,y,866,512)
  glyphs(c,'生涯',x+38,y+35,30,gold,'left',navy,3)
  text(ui.volatile?'存储受限，本次记录仅临时保留':'完成整局后自动记录 · 每 1000 点武器伤害升一级',x+835,y+34,15,cyan,600,'right')
  rect(x+24,y+67,818,75,'#102343',36)
  ;[['场次',a.matches],['胜场',a.wins],['击败',a.kills],['助攻',a.assists],['阵亡',a.deaths],['累计伤害',a.damage]].forEach(([l,v],i)=>{
   text(l,x+92+i*136,y+88,14,cyan);digits(c,v,x+92+i*136,y+117,22,fill)
  })
  text('武器熟练度',x+31,y+172,18,gold,700,'left')
  text('勋章   '+badges.filter(([, ,n,goal])=>n(a)>=goal).length+' / 6',x+461,y+172,18,gold,700,'left')
  for(let j=0;j<labels.length;j++){
   let v=y+202+j*24
   const m=a.mastery[j],t=x+463
   text(labels[j],x+31,v,16,white,650,'left')
   rect(x+139,v-4,149,8,'#07162a',4)
   if(m%1000)rect(x+139,v-4,(m%1000)*.149,8,'#5cdcca',4)
   text('Lv.'+Math.floor(m/1000),x+305,v,15,gold,740,'left')
   text(m,x+411,v,14,cyan,580,'right')
   if(j>6)continue
   v=y+204+j*33
   if(j===6){text('累计治疗  '+a.heals,t,v,15,cyan,620,'left');continue}
   let [title,desc,value,goal]=badges[j],result=value(a),done=result>=goal
   text(done?'★':'☆',t,v,21,done?gold:'#8598ab',600,'left')
   text(title,t+34,v,16,done?gold:fill,680,'left')
   text(desc,t+122,v,15,white,510,'left')
   text(done?'达成':result+'/'+goal,t+369,v,15,done?gold:cyan,590,'right')
  }
  btn('desk-missions','任务与补给',X-245,y+463,182,44)
  btn('desk-report','查看战报',X+245,y+463,182,44)
  btn('back',backName(),X,y+463,195,45,true)
 }
 function overlay(){
  buttons=[]
  if(ui.panel==='layout'){
   rect(0,0,w,h,'#06253963')
   controls();text('拖动右侧按键调整位置',X,48,21,fill)
   btn('resetLayout','恢复默认',X-93,99)
   btn('back','完成',X+93,99,151,43,true)
   return
  }
  rect(0,0,w,h,'#0b12228e')
  if(ui.panel==='desk')return deskView({c,ui,s,w,h,hit,gradient,rect,circle,paint,headshot,poly})
  if(ui.panel==='atlas')return atlas()
  if(ui.panel==='job')return job()
  if(ui.panel==='record')return career()
  let panel=ui.panel,board=panel==='board'||s.ended,W=board?858:632,H=board?457:423,x=X-W/2,y=Y-H/2
  plate(x,y,W,H)
  ribbon(X,y+32,191,51,'#df442c',-.015)
  let title=panel==='pause'&&s.lan&&!s.ended?'联机中':board&&s.drill?(s.ended?'训练结束':'训练成绩'):s.ended?(s.evac?(s.score[0]?'撤离成功':'撤离失败'):s.raid?(s.score[0]?'挑战成功':'挑战失败'):s.score[0]===s.score[1]?'战平':s.score[0]>s.score[1]?'红队胜利':'蓝队胜利'):({pause:'暂停',job:'选择职业',options:'设置',chat:'战场消息',board:'战绩'})[panel]
  if(s.ended&&s.lan?.reason==='对方已离开')title='对战结束'
  glyphs(c,title,X,y+26,28,fill,'center',navy,4)
  if(panel==='pause'&&!s.ended){
   text(world.name+'    /    '+battleName()+'    /    '+shortGoal(s)+(s.lan?'   ·   比赛继续计时':''),X,y+94,18,cyan)
   text(mobile?'左侧拖动移动，右侧滑动瞄准。点弹药切换武器。':'WASD 移动    空格跳跃    鼠标瞄准    左键射击',X,y+137,16)
   text((s.rules.rounds||s.raid||s.evac||s.drill||s.mode==='knife')?s.rules.description:mobile?'按住开火并拖动跟枪，职业技能在充满后可用。':'主武器右键'+kit().alt+'    1 / 2 / 3 换武器    R 装填    E '+kit().special,X,y+170,16)
   if(hasShoulderCamera(p.type))btn('shoulder','主武器镜头    '+(ui.shoulder?'越肩':'第一人称')+(mobile?'　↔':'　[T]'),X,y+210,290,40)
   else text(mobile?'打开布局可调整按键位置。':'Tab 战绩    C 职业    H 精简界面    F 全屏    Esc 暂停',X,y+203,16)
   for(let j=0;j<4;j++)btn(['options','job','board','record'][j],['设置','职业','战绩','生涯'][j],X+(j-1.5)*141,y+269,130)
   btn(s.drill&&ui.mode==='playing'?'home-locker':'home',ui.mode==='ready'?'返回备战':s.drill?'离开训练 · 配装':s.lan?'退出房间':'离开本局 · 备战',X-111,y+351,198,51)
   btn(ui.mode==='ready'?'play':'back',ui.mode==='ready'?'开始战斗':'继续战斗',X+111,y+351,198,51,true)
  }else if(board&&s.drill){
   const items=[['击倒靶数',p.kills],['累计伤害',p.damage],['最高连击',p.best],['治疗生命',p.heals]]
   items.forEach(([t,n],i)=>{
    const u=X+(i-1.5)*193
    ribbon(u,y+114,174,41,i===1?'#c8392b':'#1c8bb6',0,navy)
    text(t,u,y+111,17,fill,810)
    digits(c,n,u,y+161,32,i===1?gold:fill,'center',navy,3)
   })
   const dims=[-329,-183,-61,68,195,325]
   ;['出战职业','练习时长','击倒','伤害','每秒伤害','治疗'].forEach((t,i)=>text(t,X+dims[i],y+207,16,cyan,720))
   const list=p.breakdown.map((e,i)=>({...e,role:roles[i]})).filter(e=>e.seconds>0).sort((a,b)=>b.seconds-a.seconds)
   list.slice(0,4).forEach((r,i)=>{
    const row=y+237+i*29
    rect(x+39,row-13,W-78,26,i%2?'#27536c88':'#152f45',5)
    ;[r.role,Math.ceil(r.seconds)+' 秒',r.kills,r.damage,Math.round(r.damage/Math.max(1,r.seconds)),r.heals].forEach((t,j)=>text(t,X+dims[j],row,16,j?white:gold,740))
   })
   text('训练 '+Math.ceil(s.elapsed)+' 秒   ·   按使用时长展示前四个职业   ·   训练不会计入任务或生涯',X,y+364,16,cyan,720)
   if(s.ended){btn('home-locker','返回配装',X-225,y+411,176,45);btn('home','返回备战',X+225,y+411,176,45)}
   btn(s.ended?'restart':'back',s.ended?'再练一次':'继续训练',X,y+411,190,45,true)
  }else if(board){
   const top=s.ended?Math.max(...s.fighters.map(a=>a.points)):0
   for(let t=0;t<2;t++){
    let u=x+18+t*420
    ribbon(u+198,y+102,315,42,t?'#1c8bb6':'#c8392b',0,navy)
    glyphs(c,t?'蓝队':'红队',u+164,y+97,22,fill,'center',navy,2)
    digits(c,pad(s.score[t],3),u+233,y+97,24,fill,'center',navy,3)
    ;['玩家','击败','阵亡','助攻','积分'].forEach((a,j)=>text(a,u+[79,177,236,293,357][j],y+147,15,cyan))
    s.fighters.filter(a=>a.team===t&&!a.vacant).sort((a,b)=>b.points-a.points).forEach((a,i)=>{
     let v=y+181+36*i
     rect(u,v-16,400,33,a===p?'#cf8b3f66':i%2?'#27536c66':'#17364e',3)
     if(top>0&&a.points===top&&!a.boss&&!a.scrapper)text('MVP',u+21,v,11,gold,850)
     ;[a.name,a.kills,a.deaths,a.assists,a.points].forEach((f,j)=>text(f,u+[79,177,236,293,357][j],v,16,a===p?gold:white))
    })
   }
   text(battleName()+'   ·   目标 '+shortGoal(s)+'   ·   本局伤害 '+p.damage+(p.heals?'   ·   治疗 '+p.heals:'')+(s.mode==='zone'?'   ·   在圈得分 '+p.capture:s.carts?'   ·   护送 '+p.pushTime+' 秒':s.evac?'   ·   救援 '+p.rescues+' 次   ·   '+s.evac.reason:'')+(s.ended?(s.lan?'   ·   同网友谊赛  '+s.lan.reason:ui.volatile?'   ·   仅本次记录':'   ·   已记入生涯'):''),X,y+364,15,cyan)
   btn(s.ended?'restart':'back',s.ended?s.lan?'返回房间':'再来一局':backName(),X,y+411,188,45,true)
   if(s.ended&&ui.payout){
    const a=ui.payout
    text('+'+a.xp+' 经验 · +'+a.tokens+' 券 · +'+a.parts+' 零件',X+233,y+403,15,gold,750)
    text((a.levelUp?'升级！ ':'')+(a.badges.join('  ')||'战报已更新'),X+233,y+426,14,cyan,690)
   }
   if(s.ended&&!s.lan)btn('home','返回备战',X-205,y+411,175,45)
  }else{
   if(panel==='options'){
    btn('pick-song',ui.song?'更换音乐':'导入音乐',X-203,y+376,151,43)
    if(ui.song)btn('remove-song','移除音乐',X+205,y+376,151,43)
    const pct=n=>Math.round(n*100)+'%'
    const list=[
     [0,'灵敏度',ui.sens.toFixed(2)],[1,'战斗音效',ui.sound?pct(ui.volume):'静音'],
     [5,'大厅音乐',!ui.song?'待导入':ui.sound&&ui.music?pct(ui.musicLevel):'静音'],
     [2,'对手机器人',['休闲','普通','困难'][ui.level]],[3,'画面精度',['流畅','标准','高清'][ui.detail]],
     [4,'战斗按键',ui.clean?'精简':'完整']]
    list.forEach(([i,a,b],row)=>{
     let v=y+84+row*46
     text(a,X-223,v,17,white,600,'left');text(b,X+85,v,17,gold)
     btn('minus'+i,'−',X-43,v,57,37);btn('plus'+i,'+',X+206,v,57,37)
    })
   }else{
    text(s.lan?'同网房间 · 队内快捷指令':'本地对战 · 队内快捷指令',X,y+94,17,cyan)
    ;(s.evac?['跟我走','集合广场','去接应点','回到南站']:s.carts?['全队护送','前往拦截','两路分兵','留一人拦截']:s.bomb?['集中 A 区','集中 B 区','两路分兵','主攻 A 区']:['中路集合','左侧包抄','右侧包抄','回防基地']).forEach((msg,i)=>btn('cmd'+i,msg,X+(i%2-.5)*224,y+165+79*Math.floor(i/2),196,55))
    text(s.lan?'把战术短句发送给同队玩家':s.bomb||s.carts||s.evac?'队友按指令行动 14 秒，然后自行判断':'指令会改变队友的行进路线',X,y+313,15,fill)
   }
   btn('back',backName(),X,y+375,193,46,true)
  }
 }
 function render(){
  ui.over=!mobile&&ui.pointer&&(ui.mode==='ready'||ui.panel||s.ended)?get(ui.pointer.x,ui.pointer.y):null
  buttons=[];c.clearRect(0,0,w,h)
  if(s.hurt>0||p.hp<70&&!p.dead){
   let g=c.createRadialGradient(X,Y,Y*.5,X,Y,Math.hypot(X,Y));g.addColorStop(0,'#ff130000');g.addColorStop(1,'rgba(190,12,25,'+(.28+s.hurt)+')')
   rect(0,0,w,h,g)
   if(s.hurt>0)arc(X,Y,85,s.hitDir+p.yaw-2.18,s.hitDir+p.yaw-.96,'#ff4d53',6)
  }
  if(ui.mode==='ready'){
   if(!ui.panel)ready()
  }else{
   const {health,scoreboard,dead}=meters({c,w,h,X,Y,p,s,ui,mobile,hit,headshot,weaponName,kit,roles,farm,text,rect,circle,poly,arc,gradient,digits})
   optic();map();scoreboard();aim();zoneUI()
   if(!p.dead&&(!ui.clean||mobile)&&ui.panel!=='layout')controls()
   log();health()
   if(p.dead){buttons=[];dead()}
   matchOverlay({c,w,h,X,Y,s,p,text,poly,rect,paint,trail:!ui.clean&&!ui.panel?ui.trail:null})
  }
  if(ui.panel||s.ended)overlay()
  if(!mobile&&(ui.mode==='ready'||ui.panel||s.ended)){
   const hover=ui.pointer&&get(ui.pointer.x,ui.pointer.y)
   cv.style.cursor=hover?'pointer':'default'
  }
  if(mobile&&innerHeight>innerWidth){
   rect(0,0,w,h,'#071930ed')
   drawLogo(c,X-255,Y-220,510)
   text('请横屏游玩',X,Y+52,57)
   text('旋转手机后即可进入战场',X,Y+154,37,cyan)
  }
 }
 function get(x,y){
  for(let b of buttons.slice().reverse())if(b.r?Math.hypot(x-b.x,y-b.y)<b.r:Math.abs(x-b.x)<b.W/2&&Math.abs(y-b.y)<b.H/2)return b.id
 }
 resize()
 return {cv,render,resize,get,positions,point:e=>({x:e.clientX*w/innerWidth,y:e.clientY*h/innerHeight}),size:()=>({w,h})}
}
