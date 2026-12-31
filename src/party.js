import {equipped} from './armory.js'
import {squadGame} from './partyPlay.js'
import {partyBoard} from './partyUI.js'
import {unlock} from './audio.js'
export function localParty(game,ui,scene,ops){
 const s=game.state,play=squadGame(game,scene)
 let key='',id=0,snap=null,round=-1,latency=0,attempts=0,busy=false,configuring=false
 let timer,queue=[],watching=false
 const url=location.pathname+'/sync'
 const board=partyBoard(ui,s,action)
 const identity=()=>({name:board.nickname(),role:s.nextClass,gear:equipped(s,s.nextClass)})
 function present(){
  board.show(true);board.paint(snap,id,latency)
 }
 function schedule(ms){
  clearTimeout(timer)
  if(key||queue.length)timer=setTimeout(exchange,ms)
 }
 function clear(message){
  key='';id=0;snap=null;round=-1;queue=[];watching=configuring=false
  play.clear()
  ops.home()
  present()
  if(message)board.tell(message)
 }
 function kitEnd(){
  if(!configuring)return false
  configuring=false
  present()
  if(key)action('profile')
  return true
 }
 function action(cmd,props={}){
  unlock()
  if(cmd==='kit'){
   if(snap?.phase==='result')return
   configuring=true;board.show(false)
   ops.kit();return
  }
  if(cmd==='join'&&(key||busy||queue.length))return
  if(cmd!=='join'&&!key)return
  const data=cmd==='profile'||cmd==='join'?identity():props
  if(queue.length<16)queue.push({cmd,...data})
  schedule(0)
 }
 function back(){
  if(!s.ended){
   action('leave')
   return
  }
  if(snap?.host===id)action('reset')
  else{
   watching=true;ops.home();present()
  }
 }
 function apply(data){
  if(!data.members)return
  snap=data
  if(data.tip)board.tell(data.tip)
  if(data.phase==='room'){
   if(round!==-1){
    round=-1;watching=false
    play.clear();ops.home();present()
   }
   if(!configuring)board.paint(data,id,latency)
   return
  }
  if(watching){
   board.paint(data,id,latency)
   return
  }
  const me=data.members.find(a=>a.id===id)
  if(!me)return
  if(round!==data.round){
   round=data.round;configuring=false
   board.show(false)
   play.reset(data.members,id,round)
   ops.start(data.cfg,me)
  }
  play.read(data)
  if(s.ended)ops.finish()
 }
 async function exchange(){
  if(busy||!key&&!queue.length)return
  busy=true
  const cmd=queue.shift()||(snap?.phase==='battle'?play.serialize():{cmd:'poll'})
  const start=performance.now(),ctrl=new AbortController()
  const fail=setTimeout(()=>ctrl.abort(),4000)
  try{
   const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...cmd,key}),signal:ctrl.signal,cache:'no-store'})
   if(!res.ok)throw Error('room')
   const data=await res.json()
   latency=Math.max(1,Math.round(performance.now()-start))
   attempts=0
   if(cmd.cmd==='leave'||data.gone){clear(data.error||'你已离开房间。');return}
   if(data.error){board.tell(data.error);return}
   if(data.key){
    key=data.key;id=data.id;queue.unshift({cmd:'poll'})
   }else apply(data)
  }catch(err){
   if(!(err instanceof TypeError||err.name==='AbortError'||err.message==='room'))console.error(err)
   attempts++
   if(!key||attempts>=4)clear('未连接到房间。确认启动窗口仍在运行，再点加入。')
   else if(!board.active())game.note('正在恢复连接…',2)
   else board.tell('正在恢复连接…')
  }finally{
   clearTimeout(fail);busy=false
   schedule(queue.length?0:attempts?680:snap?.phase==='battle'?Math.max(9,45-latency):420)
  }
 }
 addEventListener('pagehide',()=>{
  if(!key)return
  navigator.sendBeacon(url,new Blob([JSON.stringify({cmd:'leave',key})],{type:'application/json'}))
 })
 return {active:board.active,kitEnd,back,editing:()=>configuring,action,room:()=>snap}
}
