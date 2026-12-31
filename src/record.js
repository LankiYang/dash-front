import {attendance,localDay,upgradeCost,modelKey} from './workshop.js'
import {masterySlots,kits,primarySlot} from './loadout.js'
import {modes,arenas,highest} from './rules.js'
import {mods,colors} from './armory.js'
export const recordKey='dcf-local-record-v1'
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
const totals=['matches','wins','kills','deaths','assists','damage','capture','points','heals','pushTime','revenge','headshots','relay','rescues']
const perRole=['seconds','kills','deaths','heals','damage']
const fields=(data,list)=>Object.fromEntries(list.map(k=>[k,count(data?.[k])]))
export const badges=[
 ['第一战','完成 1 场',a=>a.matches,1],
 ['凯旋','取得 3 胜',a=>a.wins,3],
 ['协同','累计 10 助攻',a=>a.assists,10],
 ['守望','在圈内得 20 分',a=>a.capture,20],
 ['火力手','累计 30 击败',a=>a.kills,30],
 ['多面手','3 种主武器造成伤害',a=>kits.filter((_,i)=>a.mastery[primarySlot(i)]>0).length,3]
]
export const jobs=[
 ['初次出勤','完成一场对战','matches',1,80],
 ['狭路相逢','击败敌人','kills',5,55],
 ['共同火力','取得助攻','assists',3,55],
 ['护送小队','护送己方货车（秒）','pushTime',12,85],
 ['紧急支援','恢复生命','heals',150,80],
 ['守住阵地','在圈内得分','capture',8,65],
 ['拆装专家','成功启动或拆除装置','relay',1,90],
 ['复仇时刻','击败上次击倒你的对手','revenge',1,65],
 ['瞄准高手','爆头击败对手','headshots',3,70],
 ['战地老手','累计胜场','wins',3,100]
]
export const rewards=[...mods.map((item,i)=>[4,i,item]),...colors.map((item,i)=>[5,i,item])].filter(row=>row[2].cost)
export const owned=(a,slot,i)=>a.owned.includes(slot*100+i)||!rewards.some(([s,j])=>slot===s&&i===j)
export function profile(){
 let data={}
 try{data=JSON.parse(localStorage.getItem(recordKey))||{}}catch{}
 return normalizeRecord(data)
}
export function normalizeRecord(data){
 const record=fields(data,totals.concat(['xp','tokens','best','parts','streak','checkDay']))
 record.stars=Array.from({length:kits.length*2},(_,i)=>Math.min(3,count(data.stars?.[i])))
 record.roles=kits.map((k,i)=>fields(data.roles?.[i],perRole))
 record.mastery=Array.from({length:masterySlots.length},(_,i)=>count(data.mastery?.[i]))
 record.claimed=jobs.map((_,i)=>data.claimed?.[i]===true)
 record.owned=rewards.map(([s,i])=>100*s+i).filter(id=>Array.isArray(data.owned)&&data.owned.includes(id))
 const recent=Array.isArray(data.recent)?data.recent:[]
 record.recent=recent.filter(r=>r&&Object.hasOwn(arenas,r.map)&&Object.hasOwn(modes,r.mode)&&r.role===count(r.role)&&r.role<kits.length)
  .slice(0,10).map(r=>({...fields(r,['red','blue','kills','deaths','assists','xp','damage','tokens','role','duration']),map:r.map,mode:r.mode}))
 return record
}
function persist(ui){
 try{localStorage.setItem(recordKey,JSON.stringify(ui.record));ui.volatile=false}catch{ui.volatile=true}
}
export function checkIn(ui,day=localDay()){
 const a=ui.record,d=attendance(a,day)
 if(d.taken)return 0
 a.checkDay=day;a.streak=d.streak;a.parts+=d.parts;persist(ui);return d.parts
}
export function improve(ui,role,id){
 const a=ui.record,k=modelKey(role,id),tier=a.stars[k],cost=upgradeCost[tier]
 if(!Number.isInteger(role)||!kits[role]||![0,1].includes(id)||!cost||a.parts<cost)return false
 a.parts-=cost;a.stars[k]++;persist(ui);return true
}
export const readyCount=a=>jobs.filter(([,,k,g],i)=>!a.claimed[i]&&a[k]>=g).length
export function claim(ui,i){
 const a=ui.record,row=jobs[i]
 if(!row||a.claimed[i]||a[row[2]]<row[3])return 0
 a.tokens+=row[4];a.claimed[i]=true;persist(ui);return row[4]
}
export function buy(ui,i){
 const a=ui.record,row=rewards[i]
 if(!row||owned(a,row[0],row[1])||a.tokens<row[2].cost)return false
 a.tokens-=row[2].cost;a.owned.push(row[0]*100+row[1]);persist(ui);return true
}
export function rank(a){
 const n=Math.floor(a.xp/350)
 return {level:n+1,xp:a.xp%350,title:['新兵','列兵','下士','中士','上士','少尉','中尉','上尉','少校','王牌'][Math.min(9,Math.floor(n/2))]}
}
// One award per completed match, even when the end screen redraws.
// Switching roles mid-match preserves the time and actions of both lives.
export function settle(ui,s){
 if(!s.ended||ui.settled)return
 ui.settled=true
 if(s.drill||s.lan){ui.payout=null;return}
 const a=ui.record,p=s.p,won=highest(s.score)===0,previous=rank(a).level
 const old=badges.map((b,i)=>b[2](a)>=b[3])
 const xp=50+(won?60:0)+Math.min(210,Math.floor(p.points/15))
 const tokens=25+(won?20:0)+Math.min(50,Math.floor(p.points/60))
 const parts=won?3:2
 a.matches++;a.xp+=xp;a.tokens+=tokens;a.parts+=parts
 if(won)a.wins++
 for(const k of totals.slice(2))a[k]+=count(p[k])
 a.best=Math.max(a.best,count(p.best))
 a.mastery=a.mastery.map((n,i)=>n+count(p.mastery[i]))
 let role=p.type
 for(const [i,d] of p.breakdown.entries()){
  for(const k of perRole)a.roles[i][k]+=count(Math.round(d[k]))
  if(d.seconds>p.breakdown[role].seconds)role=i
 }
 const badgesWon=badges.filter((b,i)=>!old[i]&&b[2](a)>=b[3]).map(b=>b[0])
 ui.payout={xp,tokens,parts,levelUp:rank(a).level>previous,badges:badgesWon}
 a.recent.unshift({xp,tokens,role,map:s.map,mode:s.mode,red:s.score[0],blue:s.score[1],kills:p.kills,deaths:p.deaths,assists:p.assists,damage:p.damage,duration:Math.round(s.elapsed)})
 a.recent.length=Math.min(a.recent.length,10)
 persist(ui)
}
