import {buildKit,fitData} from './workshop.js'
import {kits,launchers,weapons} from './loadout.js'
export const armoryKey='dcf-armory-v1'
// Variant bodies share the base skeleton. The numbers and perks below are
// local weapon designs. They are not client or server balance tables.
export const series=[
 launchers[1],
 {...kits[1],name:'疾风转轮',mag:72,reserve:288,reload:1.92,spinTime:.26,damage:14,period:.069,detail:'预热缩短至 0.26 秒，单发 14 点'},
 {...kits[2],name:'巷战短铳',mag:38,reserve:152,reload:1.39,damage:22,period:.079,reach:45,detail:'射速提高，单发 22 点，射程 45 米'},
 {...kits[3],name:'春潮救援弩',mag:5,reserve:40,reload:1.29,damage:73,heal:4,detail:'治疗每跳 4 点，弩箭基础伤害 73'},
 {...kits[4],name:'飞雪快瞄',mag:7,reserve:35,reload:1.66,charge:.78,period:.88,detail:'0.78 秒满蓄力，基础伤害 72 至 148'},
 {...kits[5],name:'长焰喷射器',mag:64,reserve:256,reload:1.84,flame:10.3,airTime:2.45,detail:'射程 10.3 米，气浪冷却 2.45 秒'},
 {...kits[6],name:'巡修铆枪',mag:16,reserve:96,reload:1.36,damage:24,cooldown:10,station:13,detail:'部署冷却 10 秒，补给站维持 13 秒'}
]
export const sides=[
 {name:weapons[1],mag:8,reserve:48,reload:1.41,delay:.65,detail:'12 枚弹丸 · 近距离压制'},
 {name:'隼式手枪',mag:12,reserve:60,reload:1.13,delay:.234,detail:'单发 42 · 右键精瞄 · 中距补枪'}
]
export const blades=[
 {name:weapons[2],delay:[.396,.76],wind:[.109,.245],damage:[88,199],range:[2.47,2.98],detail:'轻击 88 / 重击 199 · 破阵'},
 {name:'尖锋短刀',delay:[.263,.54],wind:[.073,.174],damage:[67,135],range:[2.21,2.58],detail:'轻击 67 / 重击 135 · 快速连刺'}
]
export const shells=[
 {name:'勤务背心',hp:0,speed:1,detail:'标准生命和跑速'},
 {name:'防爆夹层',hp:8,speed:.945,resist:'blast',detail:'爆炸减伤 18% · 生命 +8 · 移速 −5.5%'},
 {name:'阻燃背心',hp:0,speed:.973,resist:'fire',detail:'火焰减伤 28% · 移速 −2.7%'},
 {name:'轻型护具',hp:-16,speed:1.072,detail:'移速 +7.2% · 生命 −16'},
 {name:'防弹胸挂',hp:0,speed:.94,resist:'shot',detail:'枪弹减伤 12% · 移速 −6%'},
 {name:'格斗护腕',hp:-9,speed:1,resist:'edge',detail:'近战减伤 20% · 生命 −9'}
]
export const mods=[
 {name:'制式供弹',detail:'弹仓和装填时间保持标准值'},
 {name:'加长弹仓',detail:'弹仓约 +25% · 装填耗时 +19%'},
 {name:'快换卡榫',detail:'装填耗时 −20% · 备弹约 −25%'},
 {name:'精工供弹',detail:'弹仓约 +15% · 额外携带 1 弹仓',cost:180},
 {name:'轻量机匣',detail:'装填耗时 −12% · 移速 +2.5%',cost:210}
]
export const colors=[
 {name:'原厂涂装',detail:'保留职业武器的基础配色',hex:0},
 {name:'海盐蓝',detail:'湖蓝珐琅 · 枪身与护手饰条',hex:0x21c9eb},
 {name:'日落铜',detail:'橙铜与奶油白 · 枪身与护手饰条',hex:0xff8635,cost:100},
 {name:'翡翠绿',detail:'青玉镶嵌 · 枪身与护手饰条',hex:0x29efa1,cost:130},
 {name:'暮光紫',detail:'紫晶烤漆 · 枪身与护手饰条',hex:0xc18aff,cost:160}
]
export const stations=['主武器','副武器','近战','护具','改装','涂装']
export function inventory(t){
 return [t?[kits[t],series[t]]:launchers,sides,blades,shells,mods,colors]
}
export function sanitize(t,items){
 return inventory(t).map((opts,i)=>Number.isInteger(items?.[i])&&opts[items[i]]?items[i]:0)
}
export function lockers(allowed=()=>true){
 let data
 try{data=JSON.parse(localStorage.getItem(armoryKey))}catch{}
 return normalizeLockers(data,allowed)
}
export function normalizeLockers(data,allowed=()=>true){
 return kits.map((_,t)=>{
  const saved=data?.[t]
  const read=items=>sanitize(t,items).map((id,slot)=>allowed(slot,id)?id:0)
  return {active:saved?.active===1?1:0,fit:[fitData(saved?.fit?.[0]),fitData(saved?.fit?.[1])],packs:[
   read(saved?.packs?.[0]),read(saved?.packs?.[1]||[1,1,1,3,2,1])
  ]}
 })
}
export const equipped=(s,t)=>s.lockers[t].packs[s.lockers[t].active]
export const activeFit=(s,t)=>s.lockers[t].fit[s.lockers[t].active]
export function savePack(s,t,i,items,fit){
 const q=s.lockers[t]
 q.active=i
 q.packs[i]=sanitize(t,items)
 if(fit)q.fit[i]=fitData(fit)
 s.nextLauncher=equipped(s,0)[0]
 try{localStorage.setItem(armoryKey,JSON.stringify(s.lockers));return true}catch{return false}
}
// Object values are copied at spawn. Editing preset B cannot refill preset A.
export function gearFor(t,items,override,account,fit){
 const slots=sanitize(t,items)
 if(t===0&&Number.isInteger(override))slots[0]=override===1?1:0
 const [main,side,blade,shell,mod,paint]=inventory(t).map((g,j)=>g[slots[j]])
 let {mag,reload,reserve}=main,speed=main.speed*shell.speed
 switch(slots[4]){
  case 1:mag+=Math.max(1,Math.round(mag*.25));reload*=1.19;break
  case 2:reload*=.8;reserve=Math.round(reserve*.75);break
  case 3:reserve+=mag;mag+=Math.max(1,Math.round(mag*.15));break
  case 4:reload*=.88;speed*=1.025;break
 }
 const work=buildKit(account,t,slots[0],fit)
 speed*=work.speed;reload*=work.reload;reserve=Math.round(reserve*work.reserve)
 return {slots,work,primary:{...main,mag,reload,reserve,hp:main.hp+shell.hp+work.hp,speed},side,blade,shell,mod,paint,
  stock:[reserve,side.reserve],names:[main.name,side.name,blade.name]}
}
export function mitigation(gear,gun){
 switch(gear.shell.resist){
  case 'blast':return explosive.has(gun)?.82:1
  case 'fire':return gun===kits[5].name?.72:1
  case 'shot':return ballistic.has(gun)?.88:1
  case 'edge':return gun==='矿镐冲击'||blades.some(b=>b.name===gun)?.8:1
  default:return 1
 }
}
const explosive=new Set([launchers[0].name,launchers[1].name,kits[0].special,'落锚冲击'])
const ballistic=new Set([1,2,3,4,6].map(i=>kits[i].name).concat(sides.map(x=>x.name)))
