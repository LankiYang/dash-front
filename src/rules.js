// Times, goals and the compatible arenas below are local balancing decisions.
export const arenas={
 town:{name:'风车小镇',spot:'喷泉',note:'交叉街道 · 钟楼高台'},
 farm:{name:'金色农场',spot:'谷仓',note:'双轨穿仓 · 双门复活车'},
 dock:{name:'潮汐船坞',spot:'吊机',note:'分层货台 · 集装箱侧道'},
 mesa:{name:'赤沙驿站',spot:'日晷',note:'矿车环线 · 双侧高台'}
}
export const modes={
 tdm:{name:'团队竞技',short:'团队竞技',unit:'击败',values:[25,50,100,150],base:50,seconds:1200,description:'击败对手积 1 分，目标达成即获胜。阵亡后可换职业。'},
 zone:{name:'占点争夺',short:'占点争夺',unit:'分',values:[40,80,120,210],base:80,seconds:600,description:'进入中央据点，占领后每秒得分。双方都在圈内时暂停计分。'},
 push:{name:'双车竞速',short:'双车竞速',unit:'回合',values:[1,2,3],base:1,seconds:240,maps:['farm'],rounds:true,description:'护送红车，拦截蓝车。友车提供治疗和弹药，多人护送可加速。'},
 knife:{name:'近战交锋',short:'近战交锋',unit:'击败',values:[25,50,100,150],base:50,seconds:720,description:'只可使用近战武器。轻击出手快，重击距离远，职业技能停用。'},
 wipe:{name:'歼灭回合',short:'歼灭回合',unit:'回合',values:[1,3,5],base:3,seconds:100,rounds:true,out:true,description:'每回合只有一条命。全歼敌队取胜，时间耗尽时比较存活人数。'},
 raid:{name:'机甲来袭',short:'机甲来袭',unit:'生命',values:[5000,8500,12500],base:8500,seconds:210,maps:['dock'],description:'全队合力攻击首领，避开红圈和光束。全队同时倒下或超时则失败。'},
 drill:{name:'靶场训练',short:'靶场训练',unit:'秒',values:[60,120,180],base:120,seconds:120,maps:['dock'],description:'练习固定靶、移动靶或治疗。可随时切换职业和配装，不计入生涯。'},
 guard:{name:'王牌护卫',short:'王牌护卫',unit:'回合',values:[1,3,5],base:3,seconds:95,rounds:true,out:true,description:'每队一名持枪王牌，其余队员只能近战。击倒对方王牌获胜，每回合轮换。'},
 bomb:{name:'据点爆破',short:'据点爆破',unit:'回合',values:[1,3,5],base:3,seconds:110,rounds:true,out:true,maps:['dock'],description:'双方轮换攻守，靠近货台长按 E 启动或拆除装置。'},
 evac:{name:'沙海撤离',short:'沙海撤离',unit:'秒坚守',values:[50,80,120],base:80,seconds:119,maps:['mesa'],description:'坚守到接应机抵达，进入 H 区清空追兵。长按 E 扶起倒地队友，全员倒下即失败。'}
}
export const canPlay=(id,map)=>!!modes[id]&&(!modes[id].maps||modes[id].maps.includes(map))
export const modeName=(mode,map)=>mode==='zone'?arenas[map].spot+'占点':modes[mode].name
export const goals=()=>Object.fromEntries(Object.entries(modes).map(([id,r])=>[id,r.base]))
export function settings(mode,map,values){
 if(!canPlay(mode,map))mode='tdm'
 const rules=modes[mode],goal=rules.values.includes(values?.[mode])?values[mode]:rules.base
 return {mode,rules,goal,time:rules.seconds,map}
}
export const living=s=>[0,1].map(team=>s.fighters.filter(b=>!b.dead&&b.team===team).length)
export const highest=a=>a[0]===a[1]?-1:a[0]>a[1]?0:1
export const outcome=t=>t===-1?'平局':t?'蓝队获胜':'红队获胜'
export const shortGoal=s=>s.goal+' '+s.rules.unit
