import {fitData,starFor,families} from './workshop.js'
import {modes,canPlay,arenas} from './rules.js'
import {savePack,inventory} from './armory.js'
import {claim,buy,owned,rewards,improve,checkIn} from './record.js'
import {roles} from './loadout.js'
export const pages=['room','locker','bench','missions','supply','report']
export const arrivals=pages.map(id=>'desk-'+id)
export const difficulty=['休闲','普通','困难']
export function operations(game,ui,actions){
 const s=game.state
 function open(tab){
  const entry=ui.panel,role=s.nextClass
  ui.desk={tab,entry,map:s.map,mode:s.mode,night:ui.night,goals:{...s.goals},level:ui.level,
   role,box:s.lockers[role].active,inventory:s.lockers.map(k=>k.packs.map(x=>x.slice())),slot:0,
   inserts:s.lockers.map(k=>k.fit.map(x=>x.slice())),family:1,page:0,reportPage:0,tip:'',focus:0,dirty:false}
  if(s.drill&&s.preview){
   const a=s.preview
   Object.assign(ui.desk,{box:a.box,dirty:true,tip:'当前为试射方案 · 确认装备可保存'})
   ui.desk.inventory[a.role][a.box]=a.items.slice()
   ui.desk.inserts[a.role][a.box]=fitData(a.fit)
  }
  actions.menu('desk')
 }
 function handle(id,touch){
  if(arrivals.includes(id)&&ui.panel!=='desk'){open(id.slice(5));return true}
  if(ui.panel!=='desk')return false
  const d=ui.desk
  const close=()=>{
   if(d.entry)actions.menu(d.entry)
   else actions.back(touch)
  }
  if(id==='back'||id==='desk-close'){close();return true}
  const i=Number(id.split('-').at(-1))
  const ready=ui.mode==='ready'
  if(id!=='desk-tip')d.tip=''
  const fit=d.inserts[d.role][d.box],main=d.inventory[d.role][d.box][0]
  if(arrivals.includes(id)){
   const tab=id.slice(5)
   if(ready&&!ui.localParty||tab!=='room')d.tab=tab
  }else if(id.startsWith('field-')&&ready){
   d.map=id.slice(6)
   if(!canPlay(d.mode,d.map))d.mode='tdm'
  }else if(id.startsWith('rule-')&&ready){
   d.mode=id.slice(5)
   if(!canPlay(d.mode,d.map)){
    d.map=modes[d.mode].maps[0]
    d.tip='已匹配'+arenas[d.map].name
   }
  }else if(id==='sky'&&ready)d.night=!d.night
  else if(id.startsWith('limit-')&&ready)d.goals[d.mode]=i
  else if(id.startsWith('diff-')&&ready)d.level=i
  else if(id==='room-use'||id==='room-go'){
   if(ready&&!ui.localParty)actions.room(d,id==='room-go',touch)
  }else if(id.startsWith('class-')){
   d.role=i;d.box=s.lockers[i].active

  }else if(id.startsWith('box-'))d.box=i
  else if(id.startsWith('slot-'))d.slot=i
  else if(id.startsWith('pick-')){
   if(owned(ui.record,d.slot,i)){d.inventory[d.role][d.box][d.slot]=i;d.dirty=true}
   else{
    d.focus=rewards.findIndex(([t,j])=>t===d.slot&&j===i)
    d.tab='supply';d.tip='兑换后可在配装中使用'
   }
  }else if(id==='daily'){
   const n=checkIn(ui)
   d.tip=n?'签到成功  ·  +'+n+' 个零件'+(ui.volatile?'  ·  本次有效':''):'今天已经签过到了'
  }else if(id==='forge'){
   if(improve(ui,d.role,main)){
    d.tip='强化成功   '+inventory(d.role)[0][main].name+'   ★ '+starFor(ui.record,d.role,main)+(ready?'  ·  已强化':'  ·  下次出战生效')
    if(ready)game.start()
   }else d.tip=starFor(ui.record,d.role,main)>=3?'改造已满星':'零件不足 · 签到或完成对战后再来'
  }else if(id.startsWith('family-'))d.family=i
  else if(id.startsWith('line-')){
   fit[i]=fit[i]===d.family?0:d.family;d.dirty=true
  }else if(id==='fit-set'){
   fit.fill(d.family,0,6);d.dirty=true
   d.tip=d.family?'已装入六件'+families[d.family].name+'内衬 · 确认装备后生效':'已取下六件内衬'
  }else if(id.startsWith('socket-')){
   if(!starFor(ui.record,d.role,main)){d.tip='主武器强化到一星即可嵌入配件';return true}
   fit[6]=i;d.dirty=true
  }else if(id==='pack-reset'){
   d.inventory[d.role][d.box]=[0,0,0,0,0,0];fit.fill(0);d.dirty=true
  }else if(id==='preview-drill'&&ready){
   const items=d.inventory[d.role][d.box].slice()
   // Leave the current room and all unsaved slot edits intact while trying a kit.
   ui.trial={map:s.map,mode:s.mode,night:ui.night,level:ui.level,goals:{...s.goals},role:s.nextClass,
    draft:{...d,inventory:d.inventory.map(boxes=>boxes.map(x=>x.slice()))}}
   s.preview={role:d.role,items,box:d.box,fit:fit.slice()}
   s.nextClass=d.role
   actions.room({...d,map:'dock',mode:'drill'},true,touch)
  }else if(id==='pack-use'){
   const data=d.inventory[d.role][d.box]
   if(!data.every((v,j)=>owned(ui.record,j,v))){d.tip='请先兑换选择的配件';return true}
   const ok=savePack(s,d.role,d.box,data,fit)
   s.nextClass=d.role
   if(ready)game.start()
   else if(s.drill){
    s.preview=null
    if(ui.trial){ui.trial.role=d.role;ui.trial.draft=null}
    game.refit()
   }
   d.tip=roles[d.role]+' · '+(d.box?'B':'A')+(ready||s.drill?' 已装备':' 下次出战生效')+(ok?'':' · 本次有效')
   d.dirty=false
   if(!ready)game.note(d.tip)
  }else if(id==='page')d.page=1-d.page
  else if(id==='history')d.reportPage=!d.reportPage&&ui.record.recent.length<=5?2:(d.reportPage+1)%3
  else if(id==='report-career')actions.menu('record')
  else if(id.startsWith('claim-')){
   const n=claim(ui,i)
   if(n)d.tip='领取成功   +'+n+' 补给券'
  }else if(id.startsWith('show-'))d.focus=i
  else if(id==='purchase'){
   const [t,j,item]=rewards[d.focus]
   if(!owned(ui.record,t,j)&&!buy(ui,d.focus)){d.tip='补给券不足 · 完成对战或领取任务奖励';return true}
   d.inventory[d.role][d.box][t]=j;d.slot=t;d.tab='locker';d.tip=item.name+' 已选 · 确认装备后生效';d.dirty=true
  }
  return true
 }
 return {handle}
}
