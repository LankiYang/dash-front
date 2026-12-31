// All motion curves use local time. This makes the same performance scrubbable
// in the workshop, sampleable by the GLB exporter and reusable during play.
import {T,v,tau,PI,clamp} from './mesh.js'
import {makeRivet} from './rivetRig.js'
import {makeRivetView} from './rivetFP.js'
import {makeRivetGun} from './rivetGun.js'

const ramp=(x,l,h)=>{const a=clamp((x-l)/(h-l),0,1);return a*a*(3-2*a)}
const arc=(x,a,b)=>Math.sin(PI*clamp((x-a)/(b-a),0,1))
const movements=['向前','右前','向右','右后','后退','左后','向左','左前']
const dirs=['Forward','FrontR','Right','BackR','Back','BackL','Left','FrontL']
const locomotion=(low=false)=>movements.map((name,i)=>[(low?'Low':'Jog')+dirs[i],(low?'蹲行 · ':'跑动 · ')+name,low?1.1:.68,{dir:i,low}])
const combat=[
 ['Prime','启动转轮',.65],['Brace','预热保持',1.6],['Burst','点射',.85],['Suppress','持续压制',1.8],
 ['Coast','减速收枪',.82],['Drum','更换弹鼓',2.26]
]
const body=[
 ['持枪与操控',['Rest','负重待机',3.4],['Survey','巡视两侧',3.05],['Track','抬枪追踪',2.46],...combat],
 ['地面移动',...locomotion()],
 ['低姿行动',['Kneel','下蹲与起身',1.56],['LowBrace','低姿警戒',2.54],['LowBurst','低姿扫射',1.8],['LowDrum','低姿换鼓',2.26],...locomotion(true)],
 ['重心与冲击',['Lift','跳跃落地',1.26],['Bound','向前跃进',1.2],['Recoil','受击恢复',.76],['Fall','失衡倒地',1.15]]
]
const view=[
 ['行进与切换',['Rest','持枪呼吸',3.4],['Travel','快步行进',1.36],['Draw','提枪就位',.68],['Lower','收起武器',.67]],
 ['操控与射击',...combat]
]
const machine=[['机构展示',['Rest','机身检查',3.4],['Prime','启动转轮',.65],['Suppress','持续运转',1.8],['Coast','惯性减速',.82],['Drum','弹鼓与锁扣',2.26]]]
function clips(groups){
 return groups.flatMap(([section,...items])=>items.map(([id,label,duration,opts={}])=>({id,label,section,duration,...opts})))
}
export const programs={tp:clips(body),fp:clips(view),gun:clips(machine)}
function params(c,u){
 const id=c.id,t=c.duration*u,low=id==='LowBrace'||id==='LowBurst'||id==='LowDrum'||c.low
 const strength=1-Math.cos(2*PI*u)
 const x={x:0,y:0,z:0,yaw:0,phase:0,clock:t,aim:0,glance:0,moving:0,since:6,carry:1,spin:0,onFloor:true,land:0,hit:0,angle:0,draw:0,loading:0,crouch:low?1:0}
 if(typeof c.dir==='number'||id==='Travel'){
  const dir=(c.dir||0)*PI/4
  x.phase=tau*u*(id==='Travel'?2:1)
  x.moving=low?.63:1
  x.vx=-Math.sin(dir)*(low?1.22:3.2);x.vz=Math.cos(dir)*(low?1.22:3.2)
  if(low)x.carry=.52
 }
 if(id==='Kneel')x.crouch=ramp(u,.03,.42)-ramp(u,.67,.98)
 if(id==='LowBrace')x.carry=.12
 if(id==='Survey')x.glance=.65*Math.sin(u*tau)*Math.sin(u*PI)
 if(id==='Track'){x.aim=-.35*arc(u,.05,.73)+.21*arc(u,.73,1);x.carry=1-ramp(u,0,.29)+ramp(u,.83,1)}
 if(id==='Recoil'){x.hurtAge=Math.max(0,t-.066);x.hurtSide=-1}
 if(id==='Fall')x.dead=4-Math.min(.9,t)
 if(id==='Lift'||id==='Bound'){
  const fly=clamp((u-.2)/.556,0,1)
  x.onFloor=fly===0||fly===1
  x.vy=6.4*(1-2*fly)
  x.y=2.7*fly*(1-fly)
  x.land=.74*arc(u,.02,.2)+arc(u,.756,1)
  if(id==='Bound'){x.moving=1;x.phase=u*tau*2;x.vz=3.11}
 }
 if(id==='Draw'||id==='Lower')x.draw=id==='Draw'?1-u:u
 if(id==='Prime'||id==='Coast'){
  const r=id==='Prime'?u:1-u
  x.spin=ramp(r,0,.95);x.carry=1-x.spin
  const integral=v=>v<.95?.95*((v/.95)**3-.5*(v/.95)**4):v-.475
  x.angle=22.6*c.duration*(id==='Prime'?integral(r):integral(1)-integral(r))
 }
 if(['Burst','Suppress','LowBurst','Brace'].includes(id)){
  x.spin=1;x.angle=22.6*t;x.carry=0
  if(id!=='Brace'&&t>.015)x.since=id==='Burst'&&t>.244?t-.211:(t-.015)%.098
 }
 if(id==='Drum'||id==='LowDrum')x.loading=u
 if(id==='Rest')x.glance=.047*strength
 return x
}
export function performer(kind,team=0){
 const cast=kind==='tp'?makeRivet(team):kind==='fp'?makeRivetView(new T.Group()):makeRivetGun()
 const root=cast.root
 function sample(c,t,aspect=2){
  const u=clamp(t/c.duration,0,1),b=params(c,u)
  if(kind==='tp')cast.pose(b)
  else if(kind==='fp'){
   cast.update(b,{aspect,angle:b.angle,fresh:true,r:b.loading,t:b.since,walk:b.moving,draw:b.draw,
    dx:b.moving*.016*Math.cos(b.phase),dy:b.moving*.011*Math.sin(2*b.phase),roll:-b.moving*.031*Math.sin(b.phase)})
  }else cast.drive({...b,reload:b.loading,kick:arc(b.since,0,.097)})
  root.updateMatrixWorld(true)
 }
 const list=programs[kind]
 sample(list[0],0)
 return {kind,team,root,cast,list,sample}
}
