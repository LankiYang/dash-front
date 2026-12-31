// A reproducible in-game walkthrough. The camera belongs to the actual local
// player. Start positions, the wounded ally and objective clocks are staged.
export const chapters=[
 [0,'作战大厅','先选职业，再进房间选择规则和地图'],
 [3.4,'作战房间','选双车竞速，房间会匹配金色农场'],
 [6.6,'背包配装','突击手切到方案 B，转动枪身查看巷战短铳'],
 [11.1,'任务','签到拿零件，回工坊强化主武器'],
 [13.3,'武器工坊','一星解锁嵌入件，再穿齐六件疾风内衬'],
 [17.6,'靶场训练','用移动靶试手感，试射不计入战报'],
 [22.4,'风车小镇','火箭直飞，瞄准脚边打出范围伤害'],
 [28,'双车竞速','跟着红车走，靠近可回血、补弹和推进'],
 [34.6,'据点爆破','装置已启动，靠近后长按 E 拆除'],
 [40.6,'机甲来袭','射击正面红芯，看到落点预警就横移'],
 [48.1,'沙海撤离','长按 E 扶起队友，医疗兵救援更快'],
 [52.6,'沙海撤离','接应机到达，进入 H 区并清空追兵'],
 [58.1,'战报','查看本局成绩，回到大厅就能继续配装']
]
export const seconds=61
export function setTour({chapters,seconds,fps}){
 const {game,p,ui,s,render,choose,world}=lab
 const main=document.getElementById('view'),hud=document.getElementById('screen')
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false})
 canvas.width=1280;canvas.height=720
 const pad=n=>String(n).padStart(2,'0')
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const act=(...ids)=>{for(const v of ids)choose(v,true)}
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const aim=(x,y,z,k=.079)=>{
  const yaw=Math.atan2(p.x-x,p.z-z),pitch=Math.atan2(y-(p.y+1.59),Math.hypot(p.x-x,p.z-z))
  p.yaw+=clamp(wrap(yaw-p.yaw)*k,-.06,.06);p.pitch+=clamp((pitch-p.pitch)*k,-.042,.042)
 }
 const where=(b,x,z,t={})=>Object.assign(b,{x,z,y:0,dead:0,shield:0,onFloor:true,vx:0,vy:0,vz:0,inBase:false,leaving:false,yaw:b.i?Math.PI:0,pitch:0,think:60,delay:b.i?60:0,dir:[0,0],target:null,...t})
 const advance=(a,x,z,v=1)=>{
  const angle=Math.atan2(p.x-x,p.z-z)-p.yaw
  a.forward=v*Math.cos(angle);a.right=-v*Math.sin(angle)
 }
 const start=(field,mode,role)=>{
  if(ui.mode!=='ready')act('home')
  if(world.id!==field)act(field)
  s.nextClass=role;act(mode,'play')
 }
 ui.fps=30
 performance.now=()=>window.playTime*1000
 function slate(idx,i){
  const [t,title,detail]=chapters[idx]
  const time=i/fps,duration=(chapters[idx+1]?.[0]||seconds)-t
  const rel=time-t
  c.fillStyle='#0c1c34';c.fillRect(0,640,1280,80)
  const gradient=c.createLinearGradient(0,0,370,0)
  gradient.addColorStop(0,'#264979');gradient.addColorStop(1,'#0c1c34')
  c.fillStyle=gradient;c.fillRect(0,640,370,80)
  c.fillStyle='#35527b';c.fillRect(0,640,1280,3)
  c.fillStyle='#ffca43';c.fillRect(0,640,(i+1)/(fps*seconds)*1280,3)
  c.fillStyle='#ff6d3f';c.beginPath();c.moveTo(0,653);c.lineTo(89,653);c.lineTo(74,705);c.lineTo(0,705);c.fill()
  c.fillStyle='#fff4d3';c.font='27px ChargeWings,sans-serif';c.textBaseline='middle'
  c.fillText(pad(idx+1),21,680)
  c.fillStyle='#ffce53';c.font='28px ChargeWings,sans-serif';c.fillText(title,110,680)
  c.fillStyle='#7691ad';c.fillRect(249,663,2,32)
  c.save()
  c.globalAlpha=clamp(rel*7+.1,0,1)
  c.translate(20*Math.exp(-rel*12),0)
  c.fillStyle='#fff8df';c.font='700 23px "PingFang SC",sans-serif';c.fillText(detail,280,680,765)
  c.restore()
  c.fillStyle='#8faece';c.font='700 15px "PingFang SC",sans-serif'
  c.fillText('实机演示  ·  预设场景',1104,680)
  if(i<9||time>seconds-.35){
   c.fillStyle='rgba(5,13,27,'+Math.max(0,1-i/9,1-(seconds-time)/.35)+')'
   c.fillRect(0,0,1280,720)
  }else if(idx&&rel<.115&&[1,2,5,6,7,8,9,10,11,12].includes(idx)){
   c.fillStyle='rgba(10,23,45,'+(.5-rel*4)+')'
   c.fillRect(0,0,1280,640)
  }
 }
 let chapter=-1
 function switchChapter(k){
  switch(k){
   case 0:break
   case 1:act('desk-room');break
   case 2:act('desk-locker','class-2','box-1');break
   case 3:act('desk-missions');break
   case 4:act('desk-bench');break
   case 5:act('preview-drill');p.pitch=-.03;break
   case 6:{
    start('town','tdm',0)
    where(p,0,23.97,{pitch:-.085})
    for(const [i,b] of s.fighters.slice(5,8).entries()){
     where(b,[.04,-1.17,1.45][i],[14.32,14.03,13.75][i],{yaw:[0,.16,-.19][i],think:.16+i*.096,delay:1.24+i*.18})
    }
    break
   }
   case 7:{
    start('farm','push',0)
    const a=s.carts[0],x=a.x+2.12,z=a.z+3.29
    where(p,x,z,{y:a.y,hp:172,yaw:Math.atan2(x-a.x,z-a.z),pitch:-.247})
    p.backup[0]=17
    break
   }
   case 8:{
    start('dock','bomb',2)
    const a=s.bomb.sites[0]
    for(const b of s.fighters.slice(1))Object.assign(b,{think:100,delay:100,dir:[0,0]})
    where(s.fighters[5],a.x,a.z+.9)
    for(let j=0;j<205;j++)game.tick(1/90,{forward:0,right:0})
    if(!s.bomb.active)throw Error('arming failed')
    where(p,a.x+1.4,6.8,{pitch:-.133,yaw:.225})
    for(const b of s.fighters.slice(5))b.dead=.08
    for(const b of s.fighters.slice(1,5))b.think=60
    break
   }
   case 9:{
    start('dock','raid',2)
    where(p,0,1.4,{pitch:.35});break
   }
   case 10:{
    start('mesa','evac',3)
    const b=s.fighters[1]
    where(b,-1.28,p.z-1.91,{yaw:1.62})
    game.hurt(b,999,s.fighters[5],'矿镐冲击')
    p.yaw=.39;p.pitch=-.54
    for(const a of s.fighters.slice(5))a.dead=6
    for(const a of s.fighters.slice(2,5))Object.assign(a,{think:60,dir:[0,0]})
    break
   }
   case 11:{
    for(const a of s.fighters.slice(5))a.dead=14
    s.elapsed=s.goal+.35;s.time=39;s.evac.phase=3
    where(p,1.12,-5.2,{yaw:.09,pitch:.22})
    break
   }
   case 12:{
    if(!s.ended||s.score[0]!==1)throw Error('extraction failed at '+p.z+' / '+s.evac.board)
    break
   }
  }
 }
 window.playFrame=(i,show=true)=>{
  const time=i/fps
  window.playTime=time
  const index=chapters.findLastIndex(a=>a[0]<=time+1e-8),f=i-Math.round(chapters[index][0]*fps)
  const t=f/fps
  if(index!==chapter){chapter=index;switchChapter(index)}
  const at=n=>f===Math.round(n*fps)
  if(index===0){
   if(at(1.25)||at(2.25))act('nextRole')
  }else if(index===1){
   if(at(.52))act('rule-push')
   if(at(1.22))act('limit-3')
   if(at(1.99))act('diff-0')
  }else if(index===2){
   ui.desk.spin=1.46*Math.sin(1.36*t)
   if(at(3.23))act('slot-3')
  }else if(index===3){
   if(at(.62))act('daily')
  }else if(index===4){
   if(at(.49))act('forge')
   if(at(1.32))act('socket-3')
   if(at(2))act('family-2')
   if(at(2.57))act('fit-set')
   if(at(3.6))act('pack-use')
  }
  for(let j=0;j<3&&index>=5&&index<12;j++){
   const u=(f+j/3)/fps
   window.playTime=(i+j/3)/fps
   const a={forward:0,right:0}
   if(index===5){
    const b=[6,7,5,8,9].map(n=>s.fighters[n]).find(r=>!r.dead&&game.visible(p,r))
    if(b){
     aim(b.x,b.y+1.45,b.z,.155)
     a.fire=u>.33&&u<4.3&&Math.abs(wrap(Math.atan2(p.x-b.x,p.z-b.z)-p.yaw))<.063
    }
   }else if(index===6){
    const r=s.fighters.slice(5,8).find(b=>!b.dead)
    if(r){
     aim(r.x,.34,r.z,.054)
     a.fire=u>.52
    }else{
     aim(.25,2.02,1,.042)
     a.forward=.77
     if(u>4&&!p.reload)game.reload()
    }
   }else if(index===7){
    const b=s.carts[0],d=distance(p,b)
    aim(b.x,b.y+.92,b.z,.058)
    advance(a,b.x,b.z,clamp((d-2.38)*1.49,0,.63))
   }else if(index===8){
    const a1=s.bomb.point
    aim(a1.x,.43,a1.z,.07)
    advance(a,a1.x,a1.z,clamp((distance(p,a1)-1.92)*1.43,0,.79))
    a.use=u>1.28
   }else if(index===9){
    const b=s.raid.unit
    aim(b.x+1.19*Math.sin(b.yaw),b.y+1.47,b.z+1.19*Math.cos(b.yaw),.16)
    a.fire=u>.22&&u<6.91
    if(u>4.69&&u<5.83)a.right=-.89
   }else if(index===10){
    const b=s.fighters[1]
    aim(b.x+(b.dead?.4:0),b.dead?.04:1.38,b.z,.055)
    a.use=u>.56&&u<1.92
    if(u>2.01&&u<3.58)a.alt=true
   }else if(index===11){
    const b=s.evac.pad,d=distance(b,p)
    if(u>.59)advance(a,b.x,b.z,clamp((d-2)*1.54,0,.86))
    const look=clamp((u-1.4)/1.61,0,1)
    p.pitch+=(.22-look*.31-p.pitch)*.031
    p.yaw+=(.095+.077*Math.sin(u*1.3)-p.yaw)*.085
   }
   game.tick(1/90,a,.8)
  }
  if(!show)return ''
  render(1/fps)
  c.drawImage(main,0,0,1280,640);c.drawImage(hud,0,0,1280,640)
  slate(index,i)
  return canvas.toDataURL('image/jpeg',.945).split(',')[1]
 }
}
