// The emblem, destination pins, pilot ribbons and rocket are painted at UI
// resolution. The only bitmaps are images of the levels and posed fighters.
import {readyCount,rank} from './record.js'
import {arenas,modeName} from './rules.js'
import dock from '../art/card-dock.jpg'
import mesa from '../art/card-mesa.jpg'
import town from '../art/card-town.jpg'
import farm from '../art/card-farm.jpg'
import crew from '../art/aces.json'
import {drawLogo} from './aceLogo.js'
import {glyphs} from './aceType.js'
import {digits,mark} from './aceMarks.js'
export const ink='#162039',panel='#213760',paper='#fff3ce',saffron='#ffc43b',mint='#65eccb',scarlet='#ff7960',azure='#62d9ff'
const gold=saffron,red='#e7472e',blue='#26abd6'
const pics=[town,farm,...crew,dock,mesa].map(src=>{const img=new Image();img.src=src;return img})
const getPath=path=>new Path2D(path)
const artPaths=new Map()
export function dispatch(c,{hit,rect,poly,text,gradient,circle,arc,ui}){
 function paint(d,f,edge=null,n=1){
  let path=d
  if(typeof d==='string'){
   if(!artPaths.has(d))artPaths.set(d,getPath(d))
   path=artPaths.get(d)
  }
  c.lineJoin='round';c.lineCap='round'
  if(f){c.fillStyle=f;c.fill(path)}
  if(edge){c.strokeStyle=edge;c.lineWidth=n;c.stroke(path)}
  return path
 }
 function glint(x,y,r=12){mark(c,'spark',x,y,r,'#fffce6')}
 const g=(y,h,...colors)=>gradient(0,y,0,y+h,...colors)
 function local(x,y,scale=1,a=0){c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale)}
 const hover=id=>ui.over===id
 // A folded cloth pennant, with swallowtails, turnbacks and a raised front.
 function ribbon(x,y,W,H,f,rotate=0,trim=paper,bevel=true){
  local(x,y,1,rotate)
  c.scale(W/200,H/44)
  for(const s of [-1,1]){
   c.save();c.scale(s,1)
   paint('M76 -11L117 -8L107 6L118 25L77 21Z',f,ink,4)
   paint('M77 21L96 14L77 7Z','#8f3a33',ink,2)
   c.restore()
  }
  const path='M-95 -16Q1 -29 95 -16L96 16Q0 4 -96 16Z'
  if(trim)paint(path,null,trim,7)
  paint(path,f,ink,4)
  if(bevel)paint('M-90 -12Q0 -24 89 -12',null,'#fff4bc88',2)
  c.restore()
 }
 function pin(id,key,x,y,r=23,accent=false){
  const hot=hover(id)||ui.down.has(id)
  local(x,y,hot?1.08:1,hot?-.075:0)
  circle(0,3,r+1,ink,ink,2)
  circle(0,0,r,ink,paper,2.3)
  circle(0,0,r-3,hot||accent?g(-r,r*2,'#fff4a3',gold,'#e47a17'):g(-r,r*2,'#516fa0','#263e63','#142339'))
  arc(0,0,r-6,-2.51,-.98,'#fff8e687',2)
  mark(c,key,0,1,r*1.03,hot||accent?ink:paper)
  c.restore();hit(id,x,y,r*2+10,r*2+10,r+5)
 }
 function btn(id,label,x,y,W=164,H=42,accent=false){
  const hot=hover(id)
  const tiny=W<70
  const hotColor=accent||hot
  hit(id,x,y,W,H)
  if(tiny){
   circle(x,y+2,H*.5,ink)
   circle(x,y,H*.49,hot?gold:'#396490',hot?paper:'#90baff',1.8)
   text(label,x,y-1,25,hot?ink:paper,760)
   return
  }
  local(x,y,hot?1.035:1)
  const d=new Path2D()
  const a=W/2,b=H/2
  d.moveTo(-a+18,-b+2);d.quadraticCurveTo(-3,-b-4,a-10,-b+1)
  d.quadraticCurveTo(a+3,-b+4,a-1,-b+13);d.lineTo(a-8,b-6)
  d.quadraticCurveTo(a-10,b+1,a-22,b);d.quadraticCurveTo(0,b-2,-a+9,b)
  d.quadraticCurveTo(-a-4,b,-a+2,b-14);d.lineTo(-a+8,-b+9);d.quadraticCurveTo(-a+11,-b+2,-a+18,-b+2);d.closePath()
  c.save();c.translate(0,4);paint(d,ink,ink,3);c.restore()
  paint(d,hotColor?g(-b,H,'#ffea85','#ffc342','#f69823'):g(-b,H,'#426393','#263d62','#203453'),hotColor?paper:'#8badd5',hotColor?2.7:1.7)
  c.save();c.clip(d)
  poly([[-a,-b],[-a+W*.58,-b],[-a+W*.37,b],[-a,b]],'#ffffff10')
  c.restore()
  if(accent){mark(c,'star',-a+22,0,13,'#a93920');mark(c,'star',a-22,0,13,'#a93920')}
  if(/^(设置|职业|战绩|生涯|再来一局|开始战斗|继续战斗|确认出战)$/.test(label))glyphs(c,label,0,0,Math.min(accent?23:18,(W-48)/label.length),hotColor?ink:paper)
  else if(hotColor){
   c.font='850 '+Math.min(18,(W-(accent?50:22))/label.length)+'px "PingFang SC","Microsoft YaHei",sans-serif'
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;c.fillText(label,0,0)
  }else text(label,0,0,Math.min(16,(W-18)/label.length),paper,680)
  c.restore()
 }
 // Soft flared instrument casing for the expanded menus. The edge follows
 // the curved top, a pair of notches and a central point at the bottom.
 function plate(x,y,W,H){
  local(x,y)
  const d=new Path2D()
  d.moveTo(0,60);d.quadraticCurveTo(0,9,55,8)
  d.quadraticCurveTo(W*.5,-9,W-55,8);d.quadraticCurveTo(W,9,W,60)
  for(const q of [1,-1]){
   const a=q===1?W:0
   if(q<0)d.lineTo(0,H-62)
   d.lineTo(a,H*.5-24*q)
   d.quadraticCurveTo(a-18*q,H*.5,a,H*.5+24*q)
   if(q>0){
    d.lineTo(W,H-62);d.quadraticCurveTo(W,H-8,W-52,H-8)
    d.lineTo(W*.61,H-8);d.quadraticCurveTo(W*.5,H+14,W*.39,H-8)
    d.lineTo(52,H-8);d.quadraticCurveTo(0,H-8,0,H-62)
   }
  }
  d.closePath()
  c.save();c.translate(0,7);paint(d,ink,'#070c20a6',13);c.restore()
  paint(d,null,ink,11);paint(d,null,paper,6)
  paint(d,g(0,H,'#264776','#192f55','#11213f'),ink,2)
  c.save();c.clip(d)
  c.beginPath()
  for(let j=0;j<10;j++)for(let k=0;k<W/9;k++){
   const u=9*k+(j%2)*4.5,v=H-j*8;c.moveTo(u,v);c.arc(u,v,2.7-j*.24,0,6.29)
  }
  c.fillStyle='#70b7fe20';c.fill();c.restore()
  for(const s of [1,-1]){
   const u=s>0?W-19:19
   circle(u,H/2,5,ink);circle(u,H/2,3,gold)
  }
  c.restore()
 }
 function utility(id,key,label,x,y){
  const hot=hover(id)
  local(x,y,hot?1.07:1)
  mark(c,key,-31,0,24,hot?gold:paper,ink,2.3)
  text(label,-10,1,16,hot?gold:paper,750,'left');c.restore()
  hit(id,x+9,y,109,40)
 }
 // Little hand-inked landmarks overlap the edge of each circular photo.
 function landmark(id,t){
  if(id==='mesa'){
   paint('M-31 9L-15 4L-9-18L-4-26H12L16-18L20 1L34 14L25 20L-23 19Z','#db6735',ink,3)
   paint('M-7-22H10L14-11H-10ZM-13 0H17L25 10H-27Z','#ffc65c')
   paint('M-27 19H32',null,ink,4)
   paint('M-26 17V3L-35 1L-38-8L-31-10L-28-4H-26V-18H-18V-8H-15L-14-15L-7-13L-9-1L-17 1V17Z',mint,ink,2.6)
  }else if(id==='dock'){
   paint('M-26-12H18L29 4L20 18H-15L-26 4Z',gold,ink,3)
   paint('M-19 2L-12-19H1L10 3L0 16H-16Z',paper,ink,3)
   paint('M-11-20V-30H-3V-19M-16-9H2V-4H-16Z',red,ink,2)
   paint('M-31 0H26L19 16H-17Z','#df4d29',ink,3)
   paint('M-30 15Q-15 26 2 15Q18 24 30 14V22Q18 33 2 24Q-12 34-30 23Z',azure,ink,3)
  }else if(id==='town'){
   paint('M-20 26L-13 -8H11L19 26Z','#f8dfad',ink,3)
   paint('M-20 -6L-4 -24L8 -23L22 -6Z','#f05c35',ink,3)
   paint('M4 -5L11 -5L17 24H8Z','#bb7356')
   paint('M-8 21V12Q-6 5 -2 12V21Z',ink)
   local(0,-4,1,-.43+t*.32)
   for(let i=0;i<4;i++){
    paint('M-2 -2L-5 -30L5 -34L3 -11Z',paper,ink,2.6)
    paint('M-3 -28L3 -30L2 -24L-2 -23Z','#df5937')
    c.rotate(Math.PI/2)
   }
   circle(0,0,5,gold,ink,2.5);c.restore()
  }else{
   paint('M7 -10V-18Q15 -32 26 -18V18H7Z','#ffdf92',ink,3)
   paint('M5 -17Q14 -34 28 -17Z','#64bcd7',ink,2.3)
   paint('M-25 19V-6L-15 -16L-5 -20L13 -4V20Z',red,ink,2.8)
   paint('M-30 -4L-18 -18L-7 -24L3 -20L19 -4L14 -1L-7 -17L-25 -1Z',paper,ink,2.5)
   paint('M-15 18V3H4V18ZM-14 4L3 17M-14 17L3 4','#983e2a',paper,2)
   circle(-6,-7,4,ink,paper,1.4)
   for(const side of [1,-1]){local(side*25,18,.85,side*.36);paint('M0 4V-17',null,ink,5);paint('M0 4V-17',null,gold,2)
    for(let i=0;i<3;i++){c.translate(0,-6);paint('M0 1Q-8 0 -8 -7Q0 -7 0 1Q9 0 9 -7Q1 -7 0 1Z',gold,ink,1)}
    c.restore()}
  }
 }
 function location(id,i,x,y,k,t,sel){
  const hot=hover(id)
  local(x,y,k*(hot?1.055:1)*(sel?1:.93),i?.045:-.055)
  const rad=74
  circle(0,5,rad+3,'#091428b5')
  circle(0,0,rad+1,ink,ink,5)
  circle(0,0,rad-1,sel?gold:'#87acc7',sel?paper:'#d7e5ed',3.2)
  circle(0,0,rad-6,ink)
  c.save();circle(0,0,rad-9,ink);c.clip()
  const photo=id==='dock'?pics.at(-2):id==='mesa'?pics.at(-1):pics[i]
  if(photo.naturalWidth)c.drawImage(photo,-109,-67,219,137)
  if(!sel)rect(-70,-70,140,140,'#0f254957')
  arc(0,0,rad-11,3.47,4.92,'#fffbee94',3)
  c.restore()
  local(-47,-42,1.04,-.06);landmark(id,t);c.restore()
  ribbon(0,38,166,49,sel?red:'#284d7a',-.035,sel?paper:'#98b8da')
  local(0,34,1,-.035)
  glyphs(c,arenas[id].name,0,0,24,sel?paper:'#ecfaff','center',ink,3);c.restore()
  if(sel){
   circle(51,-49,18,ink,paper,3)
   circle(51,-49,15,gold);mark(c,'check',51,-49,25,ink)
   glint(70,-10,15+6*Math.sin(t*2));glint(-68,8,15)
  }
  c.restore();hit(id,x,y,190*k,145*k)
 }
 function launch(x,y,t){
  const hot=hover('play')
  local(x,y,hot?1:.955,-.051)
  // Flame, stabilisers, nozzle, body, nose and riveted porthole.
  local(-129,0,(hot?1.17:1)+Math.sin(t*9)*.041)
  paint('M0 -20L-68 -22L-51 -11L-104 1L-48 9L-76 23L0 19Z',red,ink,4)
  paint('M-2 -13L-44 -14L-32 -6L-84 1L-29 6L-53 14L0 12Z',gold)
  paint('M0 -9L-55 1L0 8Z',paper)
  c.restore()
  const silhouette='M-153 -22L-142 -22L-177 -58L-123 -54L-82 -34C-11 -42 116 -50 186 0C116 50 -11 42 -82 34L-123 54L-177 58L-142 22H-153Z'
  paint(silhouette,null,ink,11);paint(silhouette,red,paper,6);paint(silhouette,null,ink,3)
  paint('M-161 -50L-125 -48L-105 -36L-141 -38Z','#ff9078')
  paint('M-154 -22L-124 -26V26L-154 22Z',g(-25,50,'#b2e6ea','#6384a5','#324976'),ink,4)
  for(let i=-13;i<=14;i+=13)paint('M-151 '+i+'h15',null,ink,4)
  const hull='M-132 -28C-37 -46 114 -51 186 0C114 51 -37 46 -132 28Z'
  paint(hull,g(-42,88,'#fff3aa','#ffce35','#ffbb23','#ec6e1a'),ink,4.5)
  c.save();c.clip(getPath(hull))
  paint('M96 -50Q134 0 96 50L214 46V-50Z',g(-36,72,'#ff9667','#f5412b','#bc282e'),ink,4)
  paint('M-122 -32L-118 33L-106 33L-110 -32Z','#ea492c',ink,3)
  paint('M-93 -27Q3 -42 91 -29L80 -25Q-33 -31 -93 -23Z','#fff1b1')
  paint('M112 -28Q148 -23 163 -7L142 -14Z','#fff5d2')
  c.restore()
  circle(85,0,24,'#e38529',ink,3);circle(85,-1,20,paper,ink,2)
  circle(85,-1,16,g(-15,30,'#296aa3','#0b284a'))
  mark(c,'arrow',86,0,27,hot?gold:paper)
  for(const j of [-1,1])circle(85,j*21,1.55,ink)
  glyphs(c,'开始战斗',-19,4,40,'#e68120')
  glyphs(c,'开始战斗',-19,0,40,ink,'center','#ffe082',1.4)
  glint(29,-33,15+6*Math.sin(3*t));glint(-169,-38,13)
  c.restore();hit('play',x,y,375,92)
 }
 function mode(id,label,x,y,val,sel){
  const hot=hover(id)
  local(x,y,hot?1.05:1,-.026)
  const bg=sel?g(-21,44,'#ffe57f',gold,'#f79b23'):g(-21,44,'#406998','#1d3963')
  paint('M-70 -20Q-17 -24 89 -19L76 1L88 20L-70 19Z',bg,ink,5)
  paint('M-66 -18Q-18 -22 85 -18L73 1L85 19L-68 17Z',null,sel?paper:'#8db3cf',1.7)
  circle(-73,0,25,sel?red:'#223655',ink,5)
  circle(-73,0,24,null,sel?paper:'#96badd',2)
  circle(-73,0,19,null,'#fff9ca52',1)
  mark(c,id==='zone'?'flag':'combat',-73,0,26,paper,ink,1.9)
  glyphs(c,label,-2,-1,20,sel?ink:paper)
  if(typeof val==='string')text(val,56,0,15,sel?'#ad3226':azure,850)
  else digits(c,val,56,0,17,sel?'#ad3226':azure)
  c.restore();hit(id,x-4,y,187,49)
 }
 function backdrop(w,h){
  rect(0,0,w,h,g(0,h,'#0c24582a','#15133300','#0b1a3559'))
  rect(0,h*.66,w,h*.34,g(h*.66,h*.34,'#14224600','#10204887'))
  // Printing dots on the torn edge of a speed line. Keep the centre
  // of the landscape unobstructed in both map previews.
  c.save()
  const path=new Path2D()
  path.moveTo(-6,-5);path.lineTo(544,-5)
  path.quadraticCurveTo(468,h*.19,470,h*.42)
  path.lineTo(525,h*.38);path.lineTo(482,h*.47);path.lineTo(496,h*.46)
  path.quadraticCurveTo(462,h*.64,487,h*.73)
  path.lineTo(517,h*.7);path.lineTo(494,h*.78);path.quadraticCurveTo(491,h*.89,546,h+5)
  path.lineTo(-6,h+5);path.closePath()
  c.save();c.translate(6,0);paint(path,'#ed8537',ink,5);c.restore()
  paint(path,g(0,h,'#1e6091','#1c416f','#142546'),paper,4)
  c.clip(path)
  const ox=207,oy=100
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16
   poly([[ox,oy],[ox+Math.cos(a)*h*2,oy+Math.sin(a)*h*2],[ox+Math.cos(a+.083)*h*2,oy+Math.sin(a+.083)*h*2]],'#78dbff0f')
  }
  c.beginPath()
  for(let k=0;k<9;k++)for(let j=0;j<h/11;j++){
   const x=k*12+(j%2)*6,y=j*11;c.moveTo(x,y);c.arc(x,y,3.8-k*.4,0,6.3)
  }
  c.fillStyle='#071d403b';c.fill()
  for(let i=0;i<5;i++)poly([[280+i*22,0],[310+i*22,0],[107+i*22,h],[98+i*22,h]],'#1e36681f')
  c.restore()
 }
 let lastType=-1,portrait
 function hero(w,h,p,role,shoulder,t){
  const x=w-Math.min(228,w*.18)
  if(!(shoulder&&ui.shoulder)){
   const src=pics[p.type+2]
   if(src.naturalWidth){
    if(lastType!==p.type){
     portrait=document.createElement('canvas');portrait.width=portrait.height=992
     const ctx=portrait.getContext('2d')
     for(const [r,color] of [[12,ink],[8,paper]]){
      for(let j=0;j<20;j++){
       const a=j*Math.PI/10
       ctx.drawImage(src,16+r*Math.cos(a),16+r*Math.sin(a))
      }
      ctx.globalCompositeOperation='source-in';ctx.fillStyle=color;ctx.fillRect(0,0,992,992)
      ctx.globalCompositeOperation='source-over'
     }
     ctx.drawImage(src,16,16);lastType=p.type
    }
    const size=Math.min(h*1.084,w*.644)
    const u=w-size*[1.012,.903,.875,.85,.927,.895,.874][p.type]
    const top=[.139,.169,.121,.146,.169,.152,.16][p.type]
    const v=Math.max(108,h*.165)-size*top
    local(x+32,h*.72,Math.min(1.18,h/600))
    const tint=ui.night?'#69cdff65':'#fff0b875'
    for(let j=0;j<22;j++){
     const a=2*Math.PI*j/22
     const d=176+(j%3)*42
     poly([[0,0],[d*Math.cos(a),d*Math.sin(a)],[(d+100)*Math.cos(a+.12),(d+100)*Math.sin(a+.12)]],tint)
    }
    c.restore()
    c.drawImage(portrait,u,v,size,size)
   }
  }
  const y=h-82
  local(x,y,hover('job')?1.04:1,-.055)
  ribbon(0,0,246,71,red,0,paper)
  glyphs(c,role,0,-7,35,paper,'center',ink,4.4)
  paint('M-94 16Q0 7 94 16L81 36Q0 43 -81 36Z',ink,ink,2)
  glyphs(c,'更换职业',ui.touch?0:-12,26,15,paper)
  if(!ui.touch)text('C',39,26,14,gold,800)
  for(let j=0;j<3;j++)mark(c,'star',(j-1)*24,j===1?-42:-39,j===1?30:20,gold,ink,3)
  c.restore()
  hit('job',x,y,286,90)
  if(!(shoulder&&ui.shoulder))hit('job',x,h*.49,307,Math.max(155,h*.54))
  for(const i of [-1,1]){
   local(x+i*168,y-i*9,1)
   c.scale(i,1)
   const id=i<0?'prevRole':'nextRole'
   circle(0,0,19,hover(id)?gold:ink,paper,2.5)
   mark(c,'arrow',2,0,22,hover(id)?ink:paper)
   c.restore();hit(id,x+i*168,y-i*9,48,48,24)
  }
 }
 function lobby({w,h,world,ui,s,p,mobile,role,shoulder}){
  const z=s.mode==='zone',farm=world.id==='farm',extra=h-576
  const t=matchMedia('(prefers-reduced-motion: reduce)').matches?0:performance.now()*.001
  backdrop(w,h)
  const logoWidth=Math.min(451,378+extra*.43)
  drawLogo(c,241-logoWidth/2,10+extra*.06,logoWidth)
  const top=10+extra*.06+logoWidth*.38+13
  if(s.drill||s.raid||s.evac)text(s.drill?'自由训练':'小队挑战',215,top,17,gold,830)
  else{digits(c,'5V5',170,top,16,gold);glyphs(c,'本地对战',242,top,16,paper)}
  for(const j of [-1,1])mark(c,'star',216+j*91,top,12,gold)
  if(!mobile)text('N 换图',366,top+1,14,'#ade2ef',680)
  const u=Math.min(.59,.56+extra*.00021)
  const cy=h-306-Math.max(0,extra)*.29
  location('town',0,76,cy,u,t,world.id==='town');location('dock',2,184,cy,u,t,world.id==='dock')
  location('farm',1,292,cy,u,t,farm);location('mesa',3,400,cy,u,t,world.id==='mesa')
  const profile=rank(ui.record),prizes=readyCount(ui.record)
  for(const [j,tab,label,icon] of [[0,'room','作战房间','map'],[1,'locker','背包配装','job'],[2,'missions','任务','flag'],[3,'report','战报','board']]){
   const id='desk-'+tab,x=628,y=99+j*51,hot=hover(id)
   local(x+(hot?6:0)-j*4,y,hot?1.04:1,-.03)
   const main=j===0
   paint('M-102 -21L95 -21L83 2L92 19L-100 21L-89 0Z',main?g(-22,46,'#ffeb83',gold,'#f59220'):g(-24,49,'#375882','#192947'),ink,6)
   paint('M-100 -20L93 -20L81 2L90 18L-99 20L-87 0Z',null,hot||main?paper:'#91b7dd',2)
   circle(-81,0,25,main?red:'#172d51',ink,4)
   circle(-81,0,22,null,main?paper:gold,2)
   mark(c,icon,-81,0,27,main?paper:gold,ink,2.2)
   glyphs(c,label,-46,0,20,main?ink:paper,'left')
   if(j<2)text(mobile?(j?'AB':'进入'):(j?'L':'R'),59,0,16,main?'#9d371e':mint,810)
   if(j===2)text(prizes?prizes+' 可领':'查看',43,0,15,prizes?gold:mint,730)
   if(j===3)text('Lv.'+profile.level,44,0,16,gold,770)
   c.restore();hit(id,x-j*4,y,209,50)
  }
  const a=h-211-extra*.18
  utility('atlas','map',mobile?'战术地图':'战术地图 G',108,a)
  utility('lighting',ui.night?'day':'night',ui.night?'切白天':'切夜间',267,a)
  utility('record','cup','生涯',400,a)
  const m=h-157-extra*.11
  mode('tdm','团队竞技',143,m,s.goals.tdm,s.mode==='tdm')
  if(z||s.mode==='tdm')mode('zone',modeName('zone',world.id),353,m,s.goals.zone,z)
  else mode('desk-room',modeName(s.mode,world.id),353,m,s.mode==='raid'?s.goal/1000+'K':s.mode==='drill'?s.goal/60+'分':s.goal,true)
  launch(264,h-70-extra*.054,t)
  hero(w,h,p,role,shoulder,t)
  for(const [i,id,ico,label] of [[0,'options','options','设置'],[1,'layout','layout','布局'],[2,'sound',ui.sound?'sound':'mute',ui.sound?'音效':'静音']]){
   const x=w-52-74*i
   pin(id,ico,x,42,23)
   glyphs(c,label,x,80,15,paper,'center',ink,3.6)
  }
  // Airfield radio. The first tap unlocks the browser's audio context.
  const radioOn=ui.audio?.playing,hot=hover('music'),rx=w-506
  const waiting=ui.song&&ui.audio?.ready&&ui.music&&ui.musicLevel>0&&ui.sound&&!ui.audio.loaded
  local(rx,46,hot?1.04:1)
  paint('M-81 -21L84 -21L73 21L-93 21Z',ink,ink,5)
  paint('M-81 -21L84 -21L73 18L-93 18Z',g(-21,40,'#344f77','#1b3052'),hot?gold:paper,1.8)
  paint('M-80 -20H-49L-58 17H-92Z',radioOn?mint:gold)
  if(radioOn){
   for(let j=0;j<4;j++)rect(-81+j*5,-10+5*Math.sin(t*7+j*2),3,14-5*Math.sin(t*7+j*2),ink,1)
  }else paint('M-77 -10L-63 -2L-77 7Z',ink)
  const stem=ui.song?.replace(/\.[^.]+$/,'')||'大厅音乐'
  text(!ui.song?'导入大厅曲':radioOn?stem.slice(0,6):waiting?'音乐载入中':'播放大厅曲',3,-2,16,radioOn?mint:paper,750)
  if(radioOn){rect(54,-8,4,13,gold,1);rect(61,-8,4,13,gold,1)}
  c.restore();hit('music',rx,46,176,49)
  if(ui.trackNotice)text(ui.trackNotice,rx,80,15,gold,800,'center',3)
  if(shoulder)btn('shoulder',(mobile?'':'T    ')+(ui.shoulder?'切第一人称':'切越肩视角'),w-325,46,150,40)
 }
 return {ribbon,pin,paint,plate,btn,lobby}
}
