// Upgrades belong to a weapon model. Sockets and six lining pieces belong
// to one A/B pack. An unchanged pack keeps the base stats of older saves.
export const upgradeCost=[2,4,6]
export const sockets=[
 {name:'空槽',detail:'无附加效果'},
 {name:'携行扣',detail:'备弹 +8%'},
 {name:'轻质环',detail:'移速 +1.5%'},
 {name:'回位簧',detail:'装填时间 −4%'}
]
export const liningParts=['帽衬','肩垫','胸垫','护腕','腰带','鞋垫']
export const families=[
 {name:'清空',color:'#879eb9',one:'卸下内衬',four:'',six:''},
 {name:'铁壁',color:'#ff9372',one:'生命 +1',four:'生命 +10',six:'出战护甲 +12'},
 {name:'疾风',color:'#61dbff',one:'移速 +0.3%',four:'移速 +3%',six:'装填时间 −5%'},
 {name:'蓄能',color:'#76f6be',one:'回能 +1%',four:'回能 +12%',six:'初始能量 +18%'}
]
export const fitData=s=>Array.from({length:7},(_,i)=>Number.isInteger(s?.[i])&&s[i]>0&&s[i]<=3?s[i]:0)
export const modelKey=(role,primary)=>role*2+primary
export const starFor=(account,role,primary)=>account?.stars?.[modelKey(role,primary)]||0
export function buildKit(account,role,primary,setup){
 const fit=fitData(setup),stars=starFor(account,role,primary)
 const socket=stars?fit[6]:0
 const counts=families.map((_,i)=>fit.slice(0,6).filter(x=>x===i).length)
 const [empty,plate,wind,charge]=counts
 const hp=plate+(plate>=4?10:0)
 const speed=1+wind*.003+(wind>=4?.03:0)+(socket===2?.015:0)
 const reload=1-stars*.02-(wind===6?.05:0)-(socket===3?.04:0)
 const reserve=1+stars*.04+(socket===1?.08:0)
 const regen=1+charge*.01+(charge>=4?.12:0)
 return {stars,fit,socket,counts,empty,hp,speed,reload,reserve,regen,initial:charge===6?.18:0,armor:plate===6?12:0}
}
export function localDay(now=new Date()){
 return Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)
}
export function attendance(a,today=localDay()){
 const taken=a.checkDay>=today
 const streak=taken?a.streak:a.checkDay===today-1?a.streak+1:1
 const step=(Math.max(1,streak)-1)%7+1
 return {taken,streak,step,parts:step===7?5:step%3===0?3:2}
}
