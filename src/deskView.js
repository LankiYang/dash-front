import {sockets,upgradeCost,liningParts,families,attendance} from './workshop.js'
// The command board and the combat HUD share a 1280 x 576 safe area.
// Keep hit targets in the same local coordinates as the illustrated controls.
import {modes,arenas,modeName} from './rules.js'
import {pages,difficulty} from './desk.js'
import {jobs,rewards,rank,owned,readyCount} from './record.js'
import {gearFor,inventory,stations} from './armory.js'
import {roles} from './loadout.js'
import {glyphs} from './aceType.js'
import {mark} from './aceMarks.js'
import {ordnance} from './aceMeters.js'
import town from '../art/card-town.jpg'
import farm from '../art/card-farm.jpg'
import dock from '../art/card-dock.jpg'
import mesa from '../art/card-mesa.jpg'

const pictures=Object.fromEntries(Object.entries({town,farm,dock,mesa}).map(([id,src])=>{
 const a=new Image();a.src=src;return [id,a]
}))
const ink='#111d34',blue='#284773',cream='#fff2cd',gold='#ffca46',white='#f7fbff',teal='#73f0d2'
const gray='#acc7db',red='#e34e2e'
const face='"PingFang SC","Microsoft YaHei",sans-serif'
const number=n=>String(n).padStart(2,'0')
const swatch=n=>'#'+n.toString(16).padStart(6,'0')
export function deskView({c,ui,s,w,h,hit,gradient,rect,circle,paint,headshot,poly}){
 const d=ui.desk,account=ui.record,left=w/2-600,top=h/2-265,home=ui.mode==='ready'
 const {level,xp,title}=rank(account)
 const hot=id=>ui.over===id||ui.down.has(id)
 const key=(id,x,y,W,H)=>hit(id,x+left,y+top,W,H)
 const grad=(y,H,...colors)=>gradient(0,y,0,y+H,...colors)
 function label(t,x,y,size=16,color=cream,align='center',weight=700,max=1120){
  c.font=weight+' '+size+'px '+face;c.textAlign=align;c.textBaseline='middle'
  c.fillStyle=color;c.fillText(String(t),x,y,max)
 }
 function headline(t,x,y,size=24,color=cream,align='center'){
  glyphs(c,t,x+1,y+2.4,size,ink,align,ink,3)
  glyphs(c,t,x,y,size,color,align,ink,1.1)
 }
 function panel(x,y,W,H,color,edge=ink,r=13){
  const points=[[x+r,y],[x+W-4,y],[x+W,y+4],[x+W,y+H-r],[x+W-r,y+H],[x+5,y+H],[x,y+H-5],[x,y+r]]
  poly(points,color,edge,2)
 }
 function button(id,t,x,y,W,H,sel=false,accent=false,sz=18){
  const over=hot(id)
  const a=W*.5,b=H*.5,lit=sel||over
  c.save();c.translate(x,y)
  const shape=new Path2D()
  shape.moveTo(-a+13,-b+1);shape.quadraticCurveTo(0,-b-3,a,-b+1)
  shape.lineTo(a-6,b-9);shape.lineTo(a-18,b)
  shape.lineTo(-a,b-1);shape.lineTo(-a+5,-b+9);shape.closePath()
  c.save();c.translate(0,3);paint(shape,ink,ink,4);c.restore()
  paint(shape,accent?grad(-b,H,'#ff9253','#ee472e','#be3428'):lit?grad(-b,H,'#ffed9a','#ffc344','#f29e2c'):grad(-b,H,'#42638a','#213c62'),over||sel?cream:'#6489ae',2)
  c.save();c.clip(shape)
  poly([[-a,-b],[a*.11,-b],[-a*.49,b],[-a,b]],'#ffffff0c')
  c.restore()
  if(Object.values(modes).some(rule=>rule.name===t)||['开始战斗','确认装备','配装码'].includes(t))glyphs(c,t,0,0,sz,lit&&!accent?ink:white)
  else label(t,0,0,sz,lit&&!accent?ink:white,'center',840,W-21)
  if(sel)poly([[a-22,-b+5],[a-6,-b+5],[a-10,-b+17]],accent?cream:red)
  c.restore();key(id,x,y,W,H)
 }
 function section(t,x,y){
  poly([[x-1,y-8],[x+7,y-8],[x+2,y+8],[x-6,y+8]],gold)
  label(t,x+15,y,17,cream,'left',810)
 }
 function meter(x,y,W,value,color=teal,base='#11233e'){
  rect(x,y,W,8,base,4)
  if(value>0)rect(x,y,Math.min(1,value)*W,8,color,4)
 }
 function notice(text){
  const space=d.tab==='report'&&home?469:d.tab==='locker'||d.tab==='bench'?home&&!ui.localParty?337:483:685
  label(d.tip||text,38,487,17,d.tip?gold:teal,'left',710,space)
 }
 function photo(id,x,y,W,H){
  const pic=pictures[id]
  if(pic.naturalWidth){
   const q=Math.max(W/pic.naturalWidth,H/pic.naturalHeight)
   const w=W/q,h=H/q
   c.drawImage(pic,(pic.naturalWidth-w)/2,(pic.naturalHeight-h)/2,w,h,x,y,W,H)
  }
 }
 function where(){
  const rule=modes[d.mode]
  const theme=modeName(d.mode,d.map)
  section('选择战场',43,106);section('作战规则',514,106);section('房间设置',892,106)
  for(let i=0;i<4;i++){
   const id=Object.keys(arenas)[i],x=36+i*111,selected=id===d.map,k='field-'+id
   c.save()
   panel(x,132,104,108,blue,selected||hot(k)?gold:'#6586a5',12)
   c.clip();photo(id,x+2,133,100,104)
   rect(x,157,108,85,grad(157,85,'#08122800','#081228ee'))
   if(selected){circle(x+81,153,14,gold,ink,2);mark(c,'check',x+81,153,19,ink)}
   headline(arenas[id].name,x+51,219,18,selected?gold:white)
   c.restore()
   key(k,x+52,186,107,114)
  }
  panel(36,256,437,181,ink,'#7291a8')
  c.save();c.clip();photo(d.map,37,257,435,179)
  rect(36,256,437,182,grad(256,180,d.night?'#1f2c6589':'#0b1e3300','#13213a0f','#0a1734ef'))
  label(arenas[d.map].note,56,413,17,white,'left',750)
  c.restore()
  for(const [j,id] of Object.keys(modes).entries()){
   const x=589+(j%2)*164,y=146+Math.floor(j/2)*43
   button('rule-'+id,modes[id].name,x,y,148,36,id===d.mode,false,18)
  }
  panel(510,345,316,94,'#122744','#406280')
  const tips={
   tdm:['击败对手积 1 分。','先达目标或时间到得分高者获胜。'],
   zone:['站进据点，清空圈内敌人。','占领后持续得分，双方在场则暂停。'],
   push:['护送红车，拦截蓝车。','跟车回血补弹，最多 3 人提高车速。'],
   knife:['只能使用近战武器。','轻击出手快，重击威力高。'],
   wipe:['每人每回合只有一条命。','全歼对方，或时间到存活人数更多。'],
   raid:['与队友合力摧毁机甲，攻击红色核心。','避开落点和光束，全队倒下即失败。'],
   drill:['固定靶、移动靶和受伤的友军。','随时换装，备弹无限，不计入生涯。'],
   evac:['守到接应机抵达，清空 H 区追兵。','长按操作键扶起队友，全队倒地失败。'],
   guard:['每回合轮换一人持枪，队员近战护送。','你先持枪，击倒对面王牌即获胜。'],
   bomb:['攻守轮换，靠近目标长按操作键。','攻方启动后，守方有 32 秒拆除。']
  }
  label(theme+'  /  '+(rule.maps?'专属地图':'通用地图'),527,365,17,gold,'left',810)
  for(const [j,str] of tips[d.mode].entries())label(str,527,390+j*25,16,white,'left',570,285)
  label(d.mode==='drill'?'训练场   ·   自由练习':d.mode==='evac'?'撤离行动   ·   5 人小队':d.mode==='raid'?'机甲挑战   ·   5 人小队':'本地对战   ·   5 对 5',890,146,19,teal,'left',820)
  label(d.mode==='drill'?'可从背包直接试用预览中的武器':d.mode==='evac'?'守住三波追击，接应窗口 39 秒':d.mode==='raid'?'对抗潮汐守卫与四名护卫':'你和 4 名队友，对阵 5 名电脑对手',890,177,16,white,'left',590,280)
  label(d.mode==='drill'?'训练时长（秒）':d.mode==='evac'?'坚守时长（秒）':d.mode==='raid'?'首领生命':rule.rounds?'最多回合':'目标'+rule.unit,890,218,17,gray,'left')
  for(const [j,n] of rule.values.entries()){
   const u=277/rule.values.length
   button('limit-'+n,n,888+u*(j+.5),253,u-9,40,n===d.goals[d.mode])
  }
  if(d.mode!=='drill'){
  label('对手难度',890,302,17,gray,'left')
  for(const [j,str] of difficulty.entries())button('diff-'+j,str,934+92*j,337,84,40,j===d.level)
  }else{
   label('开局技能充满  ·  自动补备弹',890,328,17,cream,'left')
  }
  label('环境',890,405,17,gray,'left')
  button('sky',d.night?'夜间    ⇄    白天':'白天    ⇄    夜间',1062,403,199,46)
  notice(arenas[d.map].name+'   /   '+theme+'   /   '+d.goals[d.mode]+' '+rule.unit+'   /   '+(d.night?'夜间':'白天'))
  button('room-use','返回备战',842,486,172,49)
  button('room-go','开始战斗',1052,486,218,52,true,true,23)
 }
 function roleBar(role){
  for(const [j,name] of roles.entries()){
   const x=106+j*165,y=114,sel=j===role,k='class-'+j
   panel(x-69,y-25,148,51,sel?'#aa402c':hot(k)?'#3c6894':'#152b4b',sel?gold:'#3e668c',10)
   circle(x-44,y,26,ink,sel?gold:'#91a9c7',2.4)
   headshot(j,x-44,y,24)
   label(name,x+28,y,18,sel?gold:white,'center',830,91)
   key(k,x,y,152,55)
  }
 }
 function locker(){
  const role=d.role,equip=inventory(role),slot=d.slot,choices=d.inventory[role][d.box]
  const gear=gearFor(role,choices,null,account,d.inserts[role][d.box]),q=gear.primary,selected=choices[slot],entry=equip[slot][selected]
  const wearing=s.lockers[role],base=gearFor(role,wearing.packs[wearing.active],null,account,wearing.fit[wearing.active]).primary
  roleBar(role)
  for(const j of [0,1])button('box-'+j,'方案 '+(j?'B':'A')+(j===wearing.active?'  ✓':''),112+163*j,181,150,41,j===d.box)
  for(const [j,name] of stations.entries()){
   const x=195,y=231+j*38,sel=j===slot,k='slot-'+j,item=equip[j][choices[j]]
   panel(38,y-17,316,34,sel?'#ffc74c':hot(k)?'#365e82':'#142a48',sel?cream:ink,7)
   label(name,57,y,16,sel?ink:teal,'left',740)
   if(j<3)ordnance(c,role,j,131,y-7,43,choices[j])
   else if(j===5&&item.hex)circle(153,y,10,swatch(item.hex),white,1)
   else mark(c,['','','','flag','options','spark'][j],152,y,21,sel?ink:gold)
   label(item.name,334,y,17,sel?ink:cream,'right',770,157)
   key(k,x,y,317,37)
  }
  section(stations[slot]+'选择',397,174)
  label(number(selected+1)+' / '+number(equip[slot].length),741,174,15,gray,'right')
  for(const [i,item] of equip[slot].entries()){
   const y=217+i*41,k='pick-'+i,sel=i===selected,has=owned(account,slot,i)
   const tone=sel?'#285970':hot(k)?'#385c87':'#132b4b'
   panel(390,y-18,352,36,tone,sel?teal:'#274e71',7)
   if(item.hex)circle(416,y,10,swatch(item.hex),cream,1)
   else if(sel)mark(c,'check',415,y,22,teal)
   else label(number(i+1),416,y,15,gray)
   label(item.name,444,y,17,sel?cream:white,'left',790)
   label(!has?item.cost+' 券':sel?'已选':item.mag?item.mag+' / '+item.reserve:'可用',724,y,15,!has?gold:sel?teal:gray,'right')
   key(k,565,y,354,41)
  }
  if(slot<3){
   const pic=ui.inspect(d,gear)
   c.save()
   c.shadowColor='#050917ae';c.shadowBlur=5;c.shadowOffsetY=5
   c.drawImage(pic,403,275,328,144)
   c.restore()
   mark(c,'arrow',729,348,19,gray);c.save();c.translate(405,348);c.scale(-1,1);mark(c,'arrow',0,0,19,gray);c.restore()
   label(entry.detail,566,434,16,teal,'center',650,351)
   key('spinModel',565,350,350,135)
  }
  section('出战属性',785,174)
  const summary=gear.work.counts.slice(1).map((n,i)=>n>=4?families[i+1].name+' ×'+n:'').join('')
  label((summary?summary+'   ·   ':'')+(gear.work.stars?'★ '+gear.work.stars+'    ':'')+roles[role]+'  /  '+(d.box?'B':'A'),1154,174,16,gear.work.stars||summary?gold:gray,'right',760,265)
  const values=[
   ['生命',q.hp,base.hp,320],['移速',q.speed,base.speed,7.4],['弹仓',q.mag,base.mag,Math.max(q.mag,base.mag)*1.12],
   ['备弹',q.reserve,base.reserve,Math.max(q.reserve,base.reserve)*1.12],['装填',q.reload,base.reload,3]
  ]
  for(const [j,[title,n,previous,max]] of values.entries()){
   const y=219+j*34,diff=n-previous,good=(j===4?-diff:diff)>0,color=!diff?teal:good?'#90ffc6':'#ff8d65'
   label(title,783,y,16,white,'left')
   meter(840,y-3,157,n/max,color)
   if(diff)rect(839+Math.min(1,previous/max)*157,y-8,2,17,cream,1)
   label(j===1?n.toFixed(2):j===4?n.toFixed(2)+'s':n,1060,y,17,white,'center',810)
   if(diff)label((diff>0?'+':'')+(Number.isInteger(diff)?diff:diff.toFixed(2)),1159,y,15,color,'right',780)
  }
  label(gear.shell.detail,782,393,16,teal,'left',690,384)
  label(gear.mod.detail,782,421,16,cream,'left',660,384)
  notice(d.dirty?'正在预览 · 确认后保存当前方案':ui.localParty?'确认装备后返回同网房间。':home?'试射不存档，确认装备后选择职业。':s.drill?'训练中可以立即换装。':'当前生命保留原装备，下一次出战时应用。')
  button('kit-share','配装码',home&&!ui.localParty?458:635,486,146,46)
  if(home&&!ui.localParty)button('preview-drill','进场试射',633,486,166,46,true)
  button('pack-reset','重置预览',818,486,159,46)
  button('pack-use',home||s.drill?'确认装备':'下次出战装备',1043,486,227,52,true,true,22)
 }
 function bench(){
  const role=d.role,slots=d.inventory[role][d.box],fit=d.inserts[role][d.box]
  const gear=gearFor(role,slots,null,account,fit),q=gear.primary,work=gear.work
  const cost=upgradeCost[work.stars],set=families[d.family]
  roleBar(role)
  panel(35,158,539,283,'#122949ee','#436286')
  panel(588,158,574,283,'#162c4bee','#436286')
  section('主武器强化',54,185)
  label(q.name,203,185,18,cream,'left',780,214)
  for(let j=0;j<3;j++)mark(c,'star',454+j*36,183,28,j<work.stars?gold:'#486383',ink,2)
  const img=ui.inspect({...d,slot:0},gear)
  c.save();c.shadowColor=ink;c.shadowBlur=7;c.shadowOffsetY=4
  c.drawImage(img,54,205,264,120);c.restore()
  key('spinModel',187,264,272,126)
  label('零件  '+account.parts,442,220,17,teal)
  button('forge',cost?'强化  −'+cost+' 零件':'已满星',443,258,197,43,!!cost&&account.parts>=cost,false,18)
  label('每星备弹 +4%   装填耗时 −2%',441,303,15,gray,'center',650,226)
  label('备弹 '+q.reserve+'    /    装填 '+q.reload.toFixed(2)+' 秒',52,340,16,teal,'left')
  label(work.stars?sockets[work.socket].detail:'一星解锁改装槽',552,340,16,work.stars?gold:gray,'right')
  for(const [j,item] of sockets.entries()){
   c.save();if(!work.stars)c.globalAlpha=.57
   button('socket-'+j,item.name,114+j*127,395,114,44,work.socket===j,false,17)
   c.restore()
  }
  section('护具内衬',607,185)
  label('选择系列，再点下方部位',804,185,15,gray)
  for(const j of [0,1])button('box-'+j,'方案 '+(j?'B':'A'),991+j*105,185,94,36,j===d.box,false,16)
  for(const [j,suit] of families.entries())button('family-'+j,suit.name,677+j*135,236,123,38,j===d.family,false,17)
  for(const [j,part] of liningParts.entries()){
   const i=fit[j],tone=families[i],k='line-'+j,x=612+j*89
   panel(x,270,81,84,hot(k)?'#395378':i?'#244365':'#0f203a',i?tone.color:'#3f5b7a',8)
   mark(c,['job','flag','cup','options','layout','arrow'][j],x+40,288,23,i?tone.color:gray,ink,1.6)
   label(part,x+40,311,15,cream)
   label(i?tone.name:'未装',x+40,339,15,i?tone.color:gray)
   key(k,x+40,312,84,87)
  }
  const n=work.counts[d.family]
  label(d.family?set.name+'   '+n+' / 6    ·    每件'+set.one:'点按部位卸下内衬，或选择全部卸下。',610,381,16,set.color,'left',760,366)
  if(d.family){
   label('4 件  '+set.four,610,412,15,n>=4?teal:gray,'left',710,174)
   label('6 件  '+set.six,790,412,15,n===6?teal:gray,'left',710,190)
  }
  button('fit-set',d.family?'一键穿齐':'全部卸下',1066,393,149,49,true,false,18)
  notice('强化立即生效，内衬随方案保存。')
  button('kit-share','配装码',home&&!ui.localParty?458:635,486,146,46)
  if(home&&!ui.localParty)button('preview-drill','进场试射',633,486,166,46,true)
  button('desk-locker','返回背包',818,486,159,46)
  button('pack-use',home||s.drill?'确认装备':'下次出战装备',1043,486,227,52,true,true,22)
 }
 function missions(){
  const page=d.page
  section('生涯任务',44,105)
  label('完成整局后更新进度，每项可领取一次。',222,105,16,gray,'left')
  const day=attendance(account)
  label('任务可领 '+readyCount(account)+'   ·   连签 '+account.streak+' 天',892,105,16,teal,'right',680)
  button('daily',day.taken?'今日已签到':'签到  +'+day.parts+' 零件',1035,103,228,42,!day.taken,false,17)
  for(let i=0;i<5;i++){
   const j=page*5+i,[name,str,k,goal,n]=jobs[j],value=Math.min(goal,account[k]),done=value>=goal,taken=account.claimed[j]
   const y=161+i*63
   panel(35,y-27,1132,54,done&&!taken?'#245766':'#162f50','#385879')
   mark(c,taken?'check':done?'star':'flag',72,y,30,taken?teal:done?gold:'#648bb1',ink,2)
   label(name,106,y,19,done?gold:cream,'left',820)
   label(str,265,y,16,white,'left',640,244)
   meter(525,y-4,189,value/goal,done?teal:gold)
   label(value+' / '+goal,785,y,16,white)
   label('+'+n+' 券',919,y,17,gold)
   if(done&&!taken)button('claim-'+j,'领取',1070,y,142,40,true,true,19)
   else label(taken?'已领取':'进行中',1070,y,17,taken?teal:gray)
  }
  notice('补给券换改装和涂装，零件在工坊强化主武器。七天连签每天有奖励。')
  button('page',page?'上一页    2 / 2':'下一页    1 / 2',838,486,173,46)
  button('desk-supply','前往补给站',1050,486,220,48,true)
 }
 function supply(){
  section('装备补给',44,108)
  label('所有职业通用   /   兑换后永久保存在此浏览器',221,108,16,gray,'left')
  for(const [i,[slot,index,item]] of rewards.entries()){
   const y=166+i*56,id='show-'+i,sel=d.focus===i
   panel(36,y-23,623,47,sel?'#295371':hot(id)?'#344f7a':'#142c4d',sel?gold:'#3a6086',10)
   if(item.hex)circle(76,y,14,swatch(item.hex),cream,2)
   else mark(c,'options',76,y,28,sel?gold:teal,ink,2)
   label(stations[slot],113,y,16,teal,'left')
   label(item.name,254,y,19,cream,'left',800)
   label(owned(account,slot,index)?'已拥有':item.cost+' 补给券',625,y,17,gold,'right')
   key(id,346,y,624,54)
  }
  const [slot,index,item]=rewards[d.focus],has=owned(account,slot,index)
  panel(704,139,454,277,grad(139,277,'#33597d','#12243e'),'#779dc3',28)
  const x=932,y=229,color=item.hex?swatch(item.hex):gold
  for(let i=0;i<12;i++){
   c.save();c.translate(x,y);c.rotate(i*Math.PI/6)
   poly([[-3,-67],[0,-76],[3,-67]],gold);c.restore()
  }
  circle(x,y,61,ink,cream,3)
  circle(x,y,52,color,ink,2)
  mark(c,item.hex?'spark':'options',x,y,71,cream,ink,2.8)
  headline(item.name,933,331,27,cream)
  label(item.detail,931,378,18,teal,'center',720,418)
  notice('补给券通过结算和任务获得。兑换后可选入当前配装预览。')
  button('purchase',has?'选入配装':'兑换  ·  '+item.cost+' 券',1015,486,292,53,true,true,21)
 }
 function report(){
  const role=d.reportPage===2
  section(role?'职业记录':'最近对战',43,104)
  label('等级 '+level+'    '+title,245,104,17,gold)
  meter(357,100,207,xp/350)
  label(xp+' / 350 经验',664,104,16,gray)
  label('最高连杀 '+account.best+'      爆头 '+account.headshots+'      复仇 '+account.revenge,1155,104,17,cream,'right')
  const headers=role?['职业','出战时长','击败','阵亡','伤害','治疗']:['地图 / 模式','职业','比分','击败 / 阵亡 / 助攻','伤害','经验 / 补给券']
  const xs=[166,380,535,723,908,1061]
  for(const [i,header] of headers.entries())label(header,xs[i],151,16,teal)
  const recent=account.recent.slice(d.reportPage*5,d.reportPage*5+5)
  if(!role&&!recent.length){
   mark(c,'board',600,258,86,gold,ink,2)
   headline(d.reportPage?'暂无更早的记录':'暂无对战记录',600,335,25)
   label('完成一整局后，可在这里查看双方比分和个人表现。',600,380,17,gray)
  }
  for(let i=0;i<(role?7:recent.length);i++){
   const r=role?account.roles[i]:recent[i],y=role?191+37*i:203+51*i
   panel(36,y-(role?16:21),1126,role?32:42,i%2?'#1c385a':'#122641',ink,6)
   const items=role?[roles[i],Math.floor(r.seconds/60)+'分 '+r.seconds%60+'秒',r.kills,r.deaths,r.damage,r.heals]:[
    arenas[r.map].name+' / '+modes[r.mode].short,roles[r.role],r.red+' ∶ '+r.blue,r.kills+' / '+r.deaths+' / '+r.assists,r.damage,'+'+r.xp+'  /  +'+r.tokens]
   for(const [j,item] of items.entries())label(item,xs[j],y,17,!role&&j===2?r.red>r.blue?teal:r.red===r.blue?white:'#ff9670':j===5?gold:cream)
  }
  notice(role?'按每条生命使用的职业分别统计。':'最近 10 局   /   记录本局实际出战时间最长的职业。')
  if(home)button('career-file','生涯存档',609,487,164,46)
  button('report-career','成就与熟练度',817,487,190,46)
  button('history',role?'最近战报':d.reportPage||account.recent.length<=5?'职业记录':'更早的战报',1051,487,211,49,true)
 }
 c.save()
 rect(0,0,w,h,grad(0,h,'#142642d9','#1d3759c0','#071221e3'))
 c.translate(left,top)
 const body='M30 50L1135 46L1187 67L1195 482L1160 523L43 524L7 501L1 107Z'
 paint(body,null,ink,13)
 paint(body,grad(51,469,'#284870','#1b355a','#11203e'),cream,4)
 c.save();c.clip(new Path2D(body))
 for(let j=0;j<32;j++){
  c.save();c.translate(1158,484);c.rotate(Math.PI*j/16)
  poly([[0,0],[1550,0],[1550,151]],'#fff4cb06');c.restore()
 }
 for(let j=0;j<11;j++)for(let k=0;k<19-j;k++)circle(12+k*11,398+j*11,1.8,'#81bded11')
 rect(8,455,1184,70,'#102441e5')
 rect(12,454,1180,2,'#688bb058')
 c.restore()
 // Tapered navigation tabs stay in place while pages change.
 for(const [j,tab] of pages.entries()){
  const x=87+j*139,y=33,sel=d.tab===tab,k='desk-'+tab,disabled=tab==='room'&&(!home||ui.localParty)
  c.save();c.translate(x,y+(sel?-4:0))
  c.globalAlpha=disabled?.52:1
  const cut='M-70 29L-59 -17L-40 -26L72 -26L58 29Z'
  paint(cut,sel?'#dc442f':hot(k)?'#3a6997':'#1e395f',ink,7)
  paint(cut,null,sel?cream:'#7e9ebf',2)
  if(sel)paint('M-72 19L64 19L58 31L-72 31Z',gold,ink,2)
  const t=['作战房间','背包配装','工坊','任务','补给站','战报'][j]
  headline(t,0,-3,sel?24:21,sel?cream:'#d7e9f6')
  if(tab==='missions'&&readyCount(account)){circle(54,-10,11,gold,ink,2);label(readyCount(account),54,-9,14,ink)}
  c.restore()
  if(!disabled)key(k,x,y,133,58)
 }
 panel(863,5,211,53,ink,'#7699bc')
 mark(c,'star',895,30,27,gold,ink,2)
 label('Lv.'+level,941,31,17,cream)
 label(account.tokens+' 券',1057,31,16,teal,'right',740,91)
 button('desk-close','返回',1138,31,102,43,false,false,18)
 ;({room:where,locker,bench,missions,supply,report})[d.tab]()
 c.restore()
}
