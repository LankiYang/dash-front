import {evacuationPaths} from './mesaPlan.js'
import {living,outcome} from './rules.js'
import {clamp} from './mesh.js'

const dark='#121e38',ivory='#fff4d4',gold='#ffcc49',red='#ff7256',blue='#5fdcff',green='#79f6cd'
export function chartObjectives(c,s,full,circle,poly){
 if(s.evac){
  const q=s.evac,pad=q.pad
  if(full){
   c.save();c.strokeStyle='#ffdf78d9';c.lineWidth=.53;c.setLineDash([1.48,.88])
   c.beginPath()
   for(const [[x,z],...rest] of evacuationPaths){
    c.moveTo(x,z)
    for(const [px,pz] of rest)c.lineTo(px,pz)
   }
   c.stroke();c.restore()
  }
  circle(pad.x,pad.z,pad.r,'#66f6c469',q.blocked?red:green,.41)
  c.font='900 4.1px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=ivory
  c.fillText('H',pad.x,pad.z)
  for(const b of s.fighters.slice(0,5))if(b.dead){
   circle(b.x,b.z,1.35,green,dark,.19)
   c.fillStyle=dark;c.fillRect(b.x-.26,b.z-.84,.52,1.68);c.fillRect(b.x-.84,b.z-.26,1.68,.52)
  }
 }
 if(s.captains)for(const [i,b] of s.captains.entries()){
  circle(b.x,b.z,1.45,i?blue:red,ivory,.21)
  poly([[b.x-1,b.z-.5],[b.x-.41,b.z-.18],[b.x,b.z-.84],[b.x+.46,b.z-.18],[b.x+1,b.z-.51],[b.x+.71,b.z+.51],[b.x-.69,b.z+.51]],gold,dark,.12)
 }
 if(s.carts)for(const cart of s.carts){
  const {path,team,finish}=cart,color=team?blue:red
  c.save();c.beginPath()
  for(const p of path.nodes)c.lineTo(p.x,p.z)
  c.lineWidth=.97;c.strokeStyle=dark;c.stroke()
  c.lineWidth=.57;c.strokeStyle=color;c.stroke()
  circle(finish.x,finish.z,.91,ivory,dark,.18)
  c.translate(cart.x,cart.z);c.rotate(-cart.yaw)
  circle(0,0,3.24,color+'3f',color,.23)
  if(!full)c.scale(1.38,1.38)
  poly([[-.97,-1.34],[.97,-1.34],[.97,.98],[0,1.95],[-.97,.98]],color,dark,.28)
  circle(0,0,.47,ivory);c.restore()
 }
 if(s.bomb)for(const point of s.bomb.sites){
  const active=point===s.bomb.active
  circle(point.x,point.z,point.r,active?'#ff3d315d':'#ffc04950',active?red:gold,.31)
  c.font='900 3.6px sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=ivory;c.fillText(point.name,point.x,point.z)
 }
}
export function matchOverlay({c,w,h,X,Y,s,p,text,poly,rect,paint,trail}){
 function bearing(o,k,label,level){
  const dx=Math.atan2(p.x-o.x,p.z-o.z)-p.yaw
  const a=Math.atan2(Math.sin(dx),Math.cos(dx)),d=Math.hypot(p.x-o.x,p.z-o.z)
  const x=X-clamp(a*X*.73,-X+219,X-242)
  const y=Math.max(Y*.53,p.inBase||p.shield>0?196:148)+level*45
  if(d<3)return
  c.save();c.translate(x,y);c.rotate(-a)
  poly([[0,-13],[10,8],[0,4],[-10,8]],k,dark,1.9);c.restore()
  text(label+' '+Math.ceil(d)+'m',x,y+21,14,k,850,'center',3.1)
 }
 if(trail&&p.zoom<.25&&!p.dead&&s.hurt<=.08&&!s.target){
  // Point toward the first reachable leg, never straight through a wall.
  const aim=trail.aim
  if(aim){
   const angle=Math.atan2(p.x-aim.x,p.z-aim.z)-p.yaw
   const a=Math.atan2(Math.sin(angle),Math.cos(angle))
   if(Math.abs(a)>(p.inBase?.86:.52)){
    const back=Math.abs(a)>2.45
    const hint=back?'回身':a>0?'左转':'右转'
    c.save();c.translate(X-(back?0:Math.sign(a)*169),Y+66)
    paint('M-74 -15L68 -15L77 -6L66 16L-67 16Z','#0d2e3bef',green,1.75)
    text(hint+'  ·  '+trail.label,11,0,16,ivory,800)
    c.translate(-50,0);c.rotate(-a)
    poly([[0,-10],[8,8],[0,4],[-8,8]],green,dark,1)
    c.restore()
   }
  }
 }
 if(s.evac){
  const q=s.evac,a=q.near
  c.save();c.translate(X,83)
  paint('M-212 -16L211 -16L197 17L-196 17Z','#13203beb',dark,2)
  const hint=q.landed?(q.inside?(q.blocked?'清除 H 区内的追兵':'正在登机'):'接应机已到  ·  向 H 区撤离'):
   q.arrival-s.elapsed<12?'接应机进场  ·  现在转移到 H 区':'坚守至接应机抵达  ·  扶起倒地队员'
  text(hint,0,0,17,q.landed?green:gold,820)
  c.restore()
  if(!p.dead){
   const down=s.fighters.slice(1,5).filter(o=>o.dead).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))
   if(a)text('长按 E 或救援键  ·  扶起 '+a.name,X,117,17,green,850,'center',3)
   else if(s.elapsed<5)text('接应机只停留 39 秒  ·  近身时可切副武器',X,117,15,ivory,750,'center',3)
   const progress=a?a.help:q.board
   if(progress){rect(X-101,131,202,9,dark,3);rect(X-99,133,198*clamp(progress),5,a?green:gold,2)}
   if(down[0]&&!a)bearing(down[0],green,'救援',0)
   if(!q.inside&&(q.landed||q.arrival-s.elapsed<18))bearing(q.pad,gold,'接应 H',1)
  }
 }else if(s.raid){
  const q=s.raid,u=q.unit
  c.save();c.translate(X,83)
  paint('M-199 -16L-183 -20L188 -18L200 -9L178 17L-179 17Z','#111e38ed',dark,2.8)
  text(u.name,-168,-6,15,ivory,840,'left')
  text('弱点  ·  正面红芯',0,-6,14,gold,750)
  text(u.hp+' / '+u.max,166,-6,15,ivory,870,'right')
  rect(-167,4,334,7,'#485267',2)
  if(u.hp)rect(-167,4,334*u.hp/u.max,7,q.phase===3?red:gold,2)
  for(const n of [.32,.66])rect(-168+334*n,3,3,9,dark)
  c.restore()
  if(!p.dead){
   const a=q.warnings.find(a=>a.owner===0&&a.life>0)
   if(a){
    const dx=a.x-u.x,dz=a.z-u.z
    const k=a.kind==='beam'?clamp(((p.x-u.x)*dx+(p.z-u.z)*dz)/(dx*dx+dz*dz||1),0,1.018):1
    const danger=Math.hypot(u.x+dx*k-p.x,u.z+dz*k-p.z)<=a.r
    c.save();c.translate(X,127)
    paint('M-150 -13L148 -13L135 15L-139 15Z',danger?'#bc2c27ed':'#145c62df',dark,2)
    text((a.kind==='beam'?'光束':'落锚')+'   '+a.life.toFixed(1)+' 秒    '+(danger?'立即侧移':'已避开'),0,0,17,danger?ivory:green,850)
    c.restore()
   }
  }
 }else if(s.drill&&!p.dead){
  c.save();c.translate(X,82)
  paint('M-190 -15L190 -15L180 14L-180 14Z','#111e38ed',dark,2)
  text('伤害  '+p.damage,-166,0,16,gold,810,'left')
  text('秒伤  '+Math.round(p.damage/Math.max(1,s.elapsed)),0,0,15,ivory,780)
  text('无限备弹',165,0,15,green,780,'right')
  c.restore()
  if(s.elapsed<8)text('固定靶与移动靶  ·  可随时切换职业和配装',X,115,15,ivory,730,'center',3)
 }else if(s.carts&&!p.dead){
  for(const a of s.carts){
   const k=a.team?blue:red,side=a.team?1:-1
   c.save();c.translate(X+side*128,79)
   paint('M-122 -13Q0 -19 120 -13L111 15L-111 15Z','#111e38ed',dark,2)
   const tag=a.blocked?'交战':a.crew?a.crew+' 人护送':'等待护送'
   text((a.team?'蓝车':'红车')+'  '+Math.floor(a.progress*100)+'%',-102,-3,15,k,820,'left')
   text(tag,99,-3,14,a.blocked?gold:ivory,730,'right')
   rect(-102,7,204,5,'#43556c',2)
   if(a.progress)rect(-102,7,204*a.progress,5,k,2)
   c.restore()
   if(!a.withPlayer)bearing(a,k,a.team?'拦截':'护送',a.team)
  }
  const a=s.carts[0]
  const msg=a.withPlayer?(a.blocked?'清除附近敌人':'正在推进')+'   +生命   +弹药':'护送红车，阻拦蓝车'
  text('第 '+s.round+' / '+s.goal+' 回合  ·  '+msg,X,112,15,a.withPlayer?green:ivory,780,'center',3)
 }else if(s.rules.out){
  const [redLive,blueLive]=living(s)
  c.save();c.translate(X,80)
  paint('M-168 -16L168 -16L150 15L-150 15Z','#111e38ee',dark,2)
  text('我方  '+redLive,-103,0,16,red,760)
  text('第 '+s.round+' / '+s.goal+' 回合',0,0,16,ivory,840)
  text(blueLive+'  敌方',103,0,16,blue,760)
  c.restore()
  if(s.captains){
   const [a,b]=s.captains
   const task=a===p?'你是王牌 · 持枪出战':'近战护卫 · 保护'+a.name
   text(task+'    /    敌方王牌  '+b.name,X,117,16,gold,820,'center',3)
   if(!p.dead){
    if(a!==p&&!a.dead)bearing(a,green,'护卫',0)
    if(!b.dead)bearing(b,gold,'王牌',1)
   }
  }
  if(s.bomb){
   const bomb=s.bomb
   if(!p.dead)for(const [i,t] of bomb.sites.entries()){
    if(!bomb.active||bomb.active===t)bearing(t,bomb.active?red:gold,t.name,i)
   }
   const status=bomb.near?'长按 E 或操作键'+bomb.playerAction:bomb.active?bomb.active.name+' 已启动  ·  '+(bomb.offense?'前往拆除':'保护装置'):bomb.offense?'守方 · 防守 A 与 B':'攻方 · 前往 A 或 B 启动装置'
   const progress=bomb.disarm||bomb.arming
   text(status,X,115,16,bomb.active?gold:ivory,830,'center',3)
   if(progress>0){rect(X-98,130,196,7,dark,3);rect(X-96,131,192*progress,5,green,3)}
  }
 }else if(s.mode==='knife'&&s.elapsed<6){
  text('近战交锋    ·    轻击 / 重击',X,81,18,gold,790,'center',3)
 }
 if(s.intermission>0){
  const a=s.history.at(-1)
  c.save();c.translate(X,Y-35)
  paint('M-258 -45Q0 -66 258 -45L222 40Q0 60 -222 40Z','#152341f5',ivory,3)
  text('第 '+s.round+' 回合   '+outcome(a.winner),0,-16,29,gold,850)
  text(a.reason+'   ·   '+Math.ceil(s.intermission)+' 秒后开始下一回合',0,20,18,ivory,730)
  c.restore()
 }
}
