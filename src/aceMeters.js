// The score wings and brass gauges use a canvas-space stencil so their
// silhouettes stay sharp at both phone and desktop pixel ratios.
const ink='#162039',paper='#fff3ce',gold='#ffc43b',red='#e7472e',blue='#26abd6',mint='#50dfbe'
const shade='#101932',shadow='#10162cab',tau=Math.PI*2
const clamp=x=>Math.max(0,Math.min(1,x))
const paths=new Map()
function shape(d){
 let p=paths.get(d)
 if(!p){p=new Path2D(d);paths.set(d,p)}
 return p
}
function paint(c,d,fill,stroke=null,weight=1){
 const p=shape(d)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke(p)}
}
function sticker(c,d,fill,thick=3){
 c.save();c.translate(0,2.2);paint(c,d,shadow,shadow,thick+4);c.restore()
 paint(c,d,null,paper,thick+2.7)
 paint(c,d,fill,ink,thick)
}
// Original silhouettes, muzzle left. Each carries a separately inked accent.
const arsenal=[
 ['M1 4L8 3L10 5H29L31 2H41V5H51L53 4H59V16H54L51 14H33L30 20H24L25 14H20V18H15V14H10L8 16H1Z','M4 5H7V14H4ZM29 6H43V12H29ZM53 6H56V14H53Z'],
 ['M0 5H27L30 2H40L41 0H51V4L58 6V13L49 16H36V20H29L28 15H0ZM0 8H26V10H0Z','M5 3H9V17H5ZM19 3H22V17H19ZM36 4H49V13H36Z'],
 ['M1 6H14L16 3H34L35 1H42V4L56 6L59 15L46 12H42L41 19H36L34 12H29L26 20L19 18L21 12H13L11 9H1Z','M15 5H28V9H15ZM46 7H55L56 12L46 10Z'],
 ['M0 8L12 6L20 0L22 3L17 7L37 6L36 3H45L47 7L59 11L57 16L46 12H40V20H35L33 12H17L22 18L19 20L11 12H0Z','M23 6H28V8H31V12H28V15H23V12H20V8H23Z'],
 ['M0 6H8V7H23L25 5H32V3H26V0H45V4H37V6L46 8H58L60 16L46 13L42 11L39 17H34L35 12H31L29 16H25V11H20L18 9H8V10H0Z','M28 1H42V3H28ZM46 9H56L58 14L46 11Z'],
 ['M1 3L11 5V7L22 6L23 3H38L41 0H49L53 4H56Q62 10 56 16H42L41 20H35L33 14H25V20H20V13L11 12V15L1 17Z','M3 5H7V14H3ZM36 5H54Q58 10 54 14H36Z'],
 ['M1 6H9V4H18V2H28L30 0H43L44 3H56L60 13H48L47 20H39L36 13H29V19H19L17 11H9V10H1Z','M17 5H36V10H17ZM46 5H54L56 10H46Z'],
 ['M1 5H21L23 3H34L38 6H45L58 10L59 17L44 11H39L37 16H33L32 11H28L21 13H9V10H1Z','M9 8H22V12H9ZM46 8L56 11L57 15L45 11Z'],
 ['M6 0L21 1L25 7L57 16L56 20L21 11L12 17L1 11L7 7Z','M5 5L12 1L22 3L23 8L13 13L3 10Z']
]
const alternatives=[
 ['M1 3H13L14 1H26L28 3H48L56 7L53 15H49L39 12L34 15H27L23 11H7L5 9H1Z','M5 5H28V8H5ZM34 5H43V8H34ZM48 8L53 10L51 13H48Z'],
 ['M8 2H44L49 0L52 3H57V10H46L41 14H34L36 19H23L26 11H19L17 9H8ZM29 10L27 14H32L34 10Z','M11 4H42V6H11ZM38 8H43L40 12H35Z'],
 ['M2 8L11 5H36L37 2H41V6H55L59 8V13H41V17H37L36 14L12 13Z','M3 8L16 8H34V10L13 11ZM44 8H47V11H44ZM50 8H53V11H50Z']
]
export function ordnance(c,type,slot,x,y,width,alt=0){
 const [d,accent]=alt&&(slot||!type)?alternatives[slot]:arsenal[slot?slot+6:type]
 c.save();c.translate(x,y);c.scale(width/60,width/60)
 c.lineJoin='round'
 paint(c,d,paper,ink,1.65)
 paint(c,accent,slot===2?red:gold,ink,.93)
 c.restore()
}
const powers=[
 'M-12 6L-9-2L-3-2Q5-13 13-12Q13-4 2 4L2 10L-6 13L-4 6L-6 4ZM-10 5L-15 14L-7 10Z',
 'M0-13L12-9L10 3Q8 10 0 14Q-8 10-10 3L-12-9ZM-3-7V-2H-8V3H-3V8H3V3H8V-2H3V-7Z',
 'M0-13L10-13L3-3L12-3L-4 15L-1 4H-10Z',
 'M-5-13H5V-5H13V5H5V13H-5V5H-13V-5H-5Z',
 'M0-13A13 13 0 1 1-.01-13ZM0-9A9 9 0 1 0 .01-9ZM-1-15H1V-5H-1ZM-1 5H1V15H-1ZM-15-1H-5V1H-15ZM5-1H15V1H5ZM-2-2H2V2H-2Z',
 'M1-15Q12-5 11 4Q10 13 1 14Q7 8 0 3Q-6 10-2 14Q-14 11-11 0L-7-7Q-7-1-3-3Q2-6 1-15Z',
 'M-8 14L-13 9L-3-1Q-6-12 5-14L1-6L6-2L13-8Q13 4 3 4Z'
]
const wing='M34-15Q76-16 105-17Q126-18 148-24Q146-13 132-8L141-9Q138 1 124 4L132 4Q124 15 108 16L43 20Z'
const crest='M0-10L3-3L11-3L5 2L7 10L0 6L-7 10L-5 2L-11-3L-3-3Z'
const dial='M-52 1Q-51-21-24-24Q0-27 24-24Q51-22 52 1Q52 22 25 25Q0 28-25 25Q-51 23-52 1Z'
const face='M-46 1Q-45-16-23-18Q0-21 23-18Q46-16 46 1Q45 17 23 19Q-1 22-23 19Q-46 17-46 1Z'
const life='M36-29Q126-32 192-27Q213-26 226-16L214-11L222-5L210 0Q212 16 194 23Q140 32 37 29Z'
const healthTrack='M73 8Q133 6 201 7Q201 14 192 18Q125 21 73 19Z'
const cartridge='M-113-14Q-105-27-84-28Q-25-33 70-28Q97-27 97-8L94 11Q91 29 71 30Q13 30-67 27Q-95 26-103 13L-94 11L-108 1L-99-3Z'
const pad=n=>String(Math.max(0,Math.floor(n))).padStart(2,'0')

export const actionAt=s=>s.evac?.near?'救援':s.bomb?.playerAction||''
export const actionProgress=s=>s.evac?.near?s.evac.near.help:s.bomb?.playerAction?(s.bomb.arming||s.bomb.disarm):s.p.boost
export function meters({c,w,h,X,Y,p,s,ui,mobile,hit,headshot,weaponName,kit,roles,farm,text,rect,circle,poly,arc,gradient,digits}){
 const path=(...args)=>paint(c,...args)
 const num=(value,x,y,size,color,align='center',outline=ink,line=2.6)=>digits(c,String(value),x,y,size,color,align,outline,line)
 const stroke=(d,col,width)=>path(d,null,col,width)
 const begin=(x,y)=>{
  c.save();c.translate(x,y);c.lineCap=c.lineJoin='round'
 }
 function bezel(r,top,bottom){
  circle(0,2,r+2,shadow)
  circle(0,0,r+2,paper)
  circle(0,0,r-1,gradient(0,-r,0,r,top,bottom),ink,3)
  arc(0,0,r-3,-2.76,-1.26,'#fff8cecc',1.6)
  circle(0,0,r-6,ink,ink,1.6)
 }
 function scoreboard(){
  begin(X,34)
  for(const i of [0,1]){
   const dir=i?1:-1,col=i?blue:red
   begin(0,0);c.scale(dir,1)
   sticker(c,wing,gradient(0,-19,0,19,i?'#69e6ff':'#ff8a56',col,i?'#0d669c':'#b11c32'))
   path('M47-13Q113-12 143-20Q133-10 112-10L53-7Z','#ffffff43')
   path('M48 7Q85 7 121 4Q109 15 97 15L50 18Z',i?'#125281':'#981932')
   stroke('M108-1Q132-4 139-12M112 7Q127 5 134-1',ink,2.1)
   stroke('M113-13L132-16',paper,2)
   path('M49 9Q79 11 103 9L100 13L49 16Z',ink)
   if(!s.raid&&!s.evac&&!s.drill&&s.score[i]){
    c.save();c.beginPath();c.rect(49,8,55*clamp(s.score[i]/s.goal),9);c.clip()
    path('M49 10Q79 12 102 10L99 12L49 15Z',gold)
    c.restore()
   }
   begin(108,-3);c.rotate(.12)
   if(!s.drill&&!s.raid)path(crest,paper,ink,2.2)
   c.restore();c.restore()
   if(s.raid||s.evac||s.drill){
    const metric=s.raid||s.evac?(i?s.evac?'波次 '+s.evac.phase:'阶段 '+s.raid.phase:'存活 '+s.fighters.slice(0,5).filter(a=>!a.dead).length):(i?'治疗':'击靶')+' '+(i?p.heals:p.kills)
    text(metric,dir*84,-1,metric.length>6?12:metric.length>5?14:16,paper,850,'center',2.4)
   }else num(pad(s.score[i]),dir*76,-1.8,23.25,paper,'center',ink,3.3)
  }
  const clock=s.evac&&!s.evac.landed?Math.ceil(s.evac.arrival-s.elapsed):s.time
  const rush=clock<30
  path('M-8-22L-9-29Q0-32 9-29L8-22Z',gold,ink,2.7)
  sticker(c,dial,gradient(0,-26,0,27,'#fff197',gold,'#e48b27'),3.2)
  path(face,gradient(0,-19,0,20,'#233854',ink,'#111b30'),ink,2.1)
  stroke('M-38-16Q-28-24-12-22',paper,2)
  for(const sign of [-1,1]){
   circle(48.7*sign,1,1.55,ink)
   stroke(sign>0?'M18-16L19-13M8-16L8-14':'M-18-16L-19-13M-8-16L-8-14','#ffe799ac',1.6)
  }
  path('M-4-17H4L0-12Z',gold)
  const t=pad(clock/60)+':'+pad(clock%60)
  num(t,0,1,21,rush?'#ff8362':paper,'center',ink,1.5)
  c.restore()
  hit('board',X,30,284,48)
 }
 function vitality(y){
  const hp=clamp(p.hp/p.max),low=hp<=.32
  const col=low?'#ff5537':mint
  begin(12,y)
  if(p.armor||p.dash){
   begin(215,2)
   path('M-23-15Q48-24 92-14Q101 5 88 13L-21 17Z',ink,paper,1.9)
   text(p.armor?'护甲 +'+p.armor:'疾行 '+p.dash.toFixed(1)+' 秒',47,1,15,p.armor?gold:mint,800)
   c.restore()
  }
  sticker(c,life,gradient(0,-28,0,26,'#374a67',ink,shade))
  stroke('M62-25Q130-29 187-23','#7593ab99',2)
  path('M189-22Q206-21 219-16L210-13Z',low?red:gold)
  path('M198-10L215-5L206-2Z',paper)
  num(Math.ceil(p.hp),82,-8,28.8,low?'#ff805a':paper,'left',shade,2)
  num('/'+p.max,191,-5,15,'#b8cedc','right',shade,1.2)
  path(healthTrack,'#40536e',shade,3)
  c.save();c.clip(shape(healthTrack))
  rect(72,5,130*hp,16,gradient(0,7,0,20,low?'#ffbb78':'#afffdf',col,low?'#be253a':'#14978b'))
  stroke('M74 9Q134 7 200 8','#ffffff77',2)
  for(let i=1;i<5;i++)poly([[75+25*i,5],[78+25*i,5],[73+25*i,21],[70+25*i,21]],ink)
  c.restore()
  begin(36,-1)
  bezel(33,low?'#ffab7b':'#ffde69',low?red:'#d98927')
  headshot(p.type,0,0,26)
  circle(0,0,26,null,ink,1.6)
  if(low)arc(0,0,29,-2.4,.48,'rgba(255,244,199,'+(.55+.45*Math.sin(s.elapsed*9))+')',3)
  begin(25,20);c.rotate(.1)
  circle(0,0,12,col,ink,2.6)
  path('M-3-8H3V-3H8V3H3V8H-3V3H-8V-3H-3Z',ink)
  c.restore();c.restore();c.restore()
 }
 function charge(x,y){
  const using=actionAt(s),amount=clamp(actionProgress(s)),ready=!using&&amount>=1
  const col=using||ready?mint:gold
  begin(x,y)
  if(mobile)c.scale(.9,.9)
  if(!mobile){
   const label=using||kit().special
   const length=label.length*14.4+49
   begin(-19,0)
   c.scale(length/120,1)
   path('M4-15Q-65-17-106-14Q-123-11-121 2Q-121 16-103 16L2 14Z',ink,paper,1.8)
   c.restore()
   const key=-19-length+15
   circle(key,0,11,ready?mint:gold)
   c.font='900 15px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;c.fillText('E',key,.1)
   text(label,-32,.4,14,ready?mint:paper,750,'right')
  }
  if(ready&&!mobile){
   begin(0,0);c.rotate(s.elapsed*.54)
   c.scale(1+.035*Math.sin(s.elapsed*7),1+.035*Math.sin(s.elapsed*7))
   for(let j=0;j<8;j++){
    c.rotate(tau/8)
    path('M-5-24L1-32L6-24Z',gold,ink,1.6)
   }
   c.restore()
  }
  circle(0,2,28,shadow)
  circle(0,0,27,ink,paper,2)
  circle(0,0,22,null,'#3d526a',4.4)
  if(amount>0)arc(0,0,22,-tau*.25,tau*(amount-.25),col,4.55)
  for(let i=0;i<8;i++){
   c.rotate(tau/8)
   stroke('M0-20V-25',ink,1.4)
  }
  circle(0,0,17.8,ready?gradient(0,-16,0,17,'#fff289',gold,'#ed8f29'):'#283854')
  if(using==='救援')path('M-4-12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z',mint,null)
  else if(using){
   circle(0,0,11,null,gold,2.6)
   stroke('M0-7V1L6 5',paper,2.8)
  }else path(powers[p.type],ready?ink:paper,null)
  if(!using&&p.type===0)circle(5,-5,2.25,ready?gold:ink)
  if(!using&&p.type===4){
   circle(0,0,8,ready?gold:'#283854')
   stroke('M0-14V-4M0 14V4M-14 0H-4M14 0H4',ready?ink:paper,2.4)
   circle(0,0,2.3,ready?red:gold)
  }
  c.restore()
  hit('special',x,y,52,52)
 }
 function ammo(y){
  const slot=p.weapon,loading=p.reload>0,empty=!p.ammo[slot]
  begin(w-115,y)
  c.scale(.952,1)
  sticker(c,cartridge,gradient(0,-28,0,29,'#384e6b',ink,'#101b31'))
  stroke('M-87-22Q-63-28 43-25','#91acc97d',1.9)
  text(weaponName(),-78,-13,14,paper,780,'left')
  if(loading)text('装填中',81,-13,13,gold,750,'right')
  else for(let j=0;j<3;j++){
   begin(49+j*11,-14);c.rotate(.27)
   path('M-3 6L-3-2L0-6L3-2L3 6Z',slot===2?gold:j<p.ammo[slot]?gold:'#526882')
   c.restore()
  }
  begin(-85,9);c.rotate(-.127)
  ordnance(c,p.type,slot,0,-9,58,p.gear.slots[slot])
  c.restore()
  if(slot!==2){
   num(p.ammo[slot],29,8,25,empty?'#ff7352':paper,'right',ink,1.9)
   num('/'+p.backup[slot],84,10.5,15,mint,'right',ink,1.3)
  }else{
   begin(46,10)
   stroke('M0 0C-16-25-30 3-18 8C-3 16 4-18 18-8C31 2 14 21 0 0',paper,4.7)
   c.restore()
  }
  if(loading){
   const d='M-78 21Q5 27 77 22L76 25Q15 31-75 25Z'
   path(d,'#485675')
   c.save();c.clip(shape(d))
   rect(-80,20,159*clamp(1-p.reload/p.duration),10,gold)
   c.restore()
  }
  c.restore()
  hit('switch',w-115,h-47,202,83)
 }
 function health(){
  if(p.dead)return
  const y=h-47
  vitality(y);ammo(y);if(s.mode!=='knife'&&!s.captains)charge(w-252,y)
  if(p.type===1&&!p.weapon&&p.spin>0&&p.reload<=0){
   arc(X,Y,20,-tau*.25,tau*(p.spin-.25),ink,5)
   arc(X,Y,20,-tau*.25,tau*(p.spin-.25),p.spin>=1?gold:mint,2.7)
   if(p.spin<1)text('预热',X,Y+36,13,paper,700,'center',2.5)
  }
 }
 function dead(){
  if(s.evac){
   begin(X,h-87)
   sticker(c,'M-216 -43L186 -48L222 -28L194 49L-201 48L-223 21Z',gradient(0,-49,0,49,'#354866',ink))
   text('等待救援',0,-19,23,gold,850)
   text(p.helpedBy?p.helpedBy.name+'  正在扶起你':'已呼叫队友  ·  观战中',0,9,16,paper,740)
   rect(-146,27,292,7,ink,3)
   if(p.help)rect(-146,27,292*clamp(p.help),7,mint,3)
   c.restore()
   return
  }
  const a=p.killer||p,self=a===p
  begin(X,h-111)
  sticker(c,'M-206-28Q-209-53-170-54L132-58Q192-58 200-29Q204 10 193 57L153 72Q54 67-141 74Q-205 73-205 44Z',gradient(0,-57,0,80,'#344869',ink,shade))
  begin(-149,-20)
  bezel(39,'#fff097',gold)
  const wait=clamp(p.dead/4)
  arc(0,0,28,-tau*.25,tau*(wait-.25),mint,4.4)
  if(s.rules.out)text('观战',0,0,17,paper);else num(Math.ceil(p.dead),-3,-1,31,paper)
  if(!s.rules.out)text('秒',14,8,11,paper,780)
  c.restore()
  text(s.rules.out?'下回合出战':(p.team?'返回蓝队':'返回红队')+(farm()?'复活车':'基地'),-91,-28,21,paper,820,'left')
  text('下次出战    '+roles[s.nextClass??p.type],-91,-2,15,mint,690,'left')
  begin(143,-21);c.rotate(.058)
  path('M-42-17Q0-20 44-15L39-5L47 11L-41 19L-35 2Z',red,ink,2.5)
  text('阵亡',0,0,18,paper,850)
  c.restore()
  begin(0,38)
  const change='M-165-17Q-64-24 131-22Q171-23 172-2Q172 17 149 20Q-14 24-164 19Q-181 9-165-17Z'
  path(change,gradient(0,-23,0,20,'#ffe87f',gold,'#f2a431'),ink,2.7)
  stroke('M-155-14Q-86-20 109-18','#fff3c2',2.1)
  c.font='900 17px "PingFang SC","Microsoft YaHei",sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink
  c.fillText(mobile?'更换下次出战职业':'更换下次出战职业   C',0,0)
  for(const d of [-1,1]){
   begin(d*131,0);c.scale(-d,1)
   path('M-11-7H-5L2 0L-5 7H-11L-4 0ZM0-7H6L13 0L6 7H0L7 0Z',ink)
   c.restore()
  }
  c.restore();c.restore()
  hit('job',X,h-73,338,42)
  begin(w-160,110)
  sticker(c,'M-136-56Q-137-91-105-92L89-96Q140-96 139-61L135 67Q128 92 89 93L-106 97Q-140 96-138 63Z',gradient(0,-91,0,95,'#374f70',ink))
  begin(-94,-49);bezel(34,self?red:'#81f6fd',self?red:blue)
  if(a.boss){circle(0,0,23,red,ink,2);circle(0,0,13,gold);circle(0,0,6,paper)}else headshot(a.type,0,0,27)
  c.restore()
  text(self?'阵亡原因':'击败者',-45,-66,15,self?gold:mint,720,'left')
  text(self?'近距离自伤':a.name,-45,-39,21,paper,780,'left')
  text((a.boss?'机械首领':roles[a.type])+'   /   '+p.deathGun,-115,4,17,gold,730,'left')
  stroke('M-113 24Q3 27 112 22','#61718d',1.7)
  text('我的战绩',-113,44,15,mint,760,'left')
  text('击败 '+p.kills+'   助攻 '+p.assists+'   积分 '+p.points,-113,70,15,paper,720,'left')
  c.restore()
 }
 return {scoreboard,health,dead}
}
