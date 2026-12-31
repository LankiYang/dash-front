import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {roles} from '../src/loadout.js'
import {gearFor,inventory} from '../src/armory.js'
import {families} from '../src/workshop.js'
import {packCode} from '../src/loadoutCode.js'
import {modes,arenas,canPlay} from '../src/rules.js'
import {jobs,rewards} from '../src/record.js'

const data=JSON.parse(readFileSync('research/operations.json','utf8'))
const {facts,levels,revision,lobby,total,headers,indicators}=data
const output='仓库研读/'
mkdirSync(output,{recursive:true})
const read=f=>readFileSync(f).toString('base64')
const url=(f,mime='image/jpeg')=>'data:'+mime+';base64,'+read(f)
const repo='https://github.com/lixuhuiA/Final-Combat-Project'
const link=path=>repo+'/blob/'+revision+'/'+path
const q=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const csv=(file,rows)=>writeFileSync(output+file,'\ufeff'+rows.map(row=>row.map(cell=>/[,"\r\n]/.test(cell)?'"'+String(cell).replaceAll('"','""')+'"':cell).join(',')).join('\r\n')+'\r\n')
const launch=(hash,text,cls='')=>'<a class="play '+cls+'" target="_blank" rel="noopener" href="../大冲锋.html#'+hash+'">'+q(text)+' <span aria-hidden="true">↗</span></a>'
const web=(href,title)=>'<a href="'+q(href)+'" target="_blank" rel="noopener noreferrer">'+q(title)+' ↗</a>'
const tags=(xs)=>xs.map(x=>'<code>'+q(x)+'</code>').join('')
const keys=a=>[...new Set(a)]
const options=values=>values.map(v=>'<option>'+q(v)+'</option>').join('')
const srcmap=[
 ['https://news.17173.com/content/2011-07-11/20110711094703402%2C1.shtml','17173 · 早期版本介绍','首测介绍提到风车小镇、金色农场、占点、复仇、助攻和成就。这里采用五人小队，另做了七职业的统计。'],
 ['https://newgame.17173.com/news/12112012/144514887.shtml','17173 · 模式与房规','参考了占点人数影响进度、房主设定目标、推车竞速及蓝攻红守。保留短局选项，爆破在下一回合换边。'],
 ['https://game.zol.com.cn/297/2976940.html','中关村在线 · 模式介绍','参考分回合的护送竞速。农场用实景轨道长度推进，两车同时抵达判平。'],
 ['https://games.sina.com.cn/o/n/2012-01-04/1206569543.shtml','新浪游戏 · 护送与补给','参考推车队伍的协作与沿途补给。治疗量、速度上限和半径在本地重新设定。'],
 ['https://game.zol.com.cn/296/2968954.html','中关村在线 · 英雄模式','只让一人持枪，队友用近战保护这名玩家。这里首轮由你出任红队王牌，之后按顺序轮换。'],
 ['https://game.zol.com.cn/303/3034714.html','中关村在线 · 生存模式','提炼坚守和等待救援的任务节奏，赤沙驿站采用机械追兵和倒地救援。'],
 ['https://game.zol.com.cn/303/3037314.html','中关村在线 · 玩家体验','玩家体验记提到接应机。当前版本使用自制直升机，进入 H 区并清空追兵后登机。'],
 ['https://fc.52pk.com/wanjia/5409004.shtml','52PK · 合成与装备强化','参照强化后开放属性槽的思路。这里用固定数量的零件升星，第一星即可嵌入配件。']
]
const suggestions=[
 ['推车破阵',[0,0,0,1,1,0],1,'在农场车边补弹，瞄准对手脚下或在掩体外空爆。防爆夹层也能减轻自己的溅射伤害。','push'],
 ['路口压制',[1,1,0,4,2,0],1,'在敌人露头前按住副键预热。快换卡榫缩短装填，铁壁内衬适合轮流守住路口。','zone'],
 ['侧路突击',[1,1,1,3,2,1],2,'走侧道贴近目标，用巷战短铳短点射。疾风与轻型护具提高移动速度，代价是生命与备弹。','tdm'],
 ['撤离救援',[1,1,1,0,1,1],3,'右键对准受伤队友，长按 E 扶起倒地队友。紧急时使用急救波，接应到来后往 H 区移动。','evac'],
 ['高台快瞄',[1,1,1,4,2,1],2,'提前开镜蓄力，射击后退回掩体。先在移动靶上练习，近身时切到手枪。','drill'],
 ['近点驱离',[1,0,0,2,1,0],1,'封住入口，用气浪把近身对手推开。和队友轮流进圈，避免被集中射击。','zone'],
 ['机甲支援',[1,1,0,0,2,1],3,'右键在掩体后放置补给站，瞄准首领正面红芯。看到地面警示后横移。','raid']
]
const portraits=JSON.parse(readFileSync('art/portraits.json','utf8'))
const kits=suggestions.map(([name,items,kind,tip,scenario],role)=>{
 const fit=[...Array(6).fill(kind),0],gear=gearFor(role,items,null,null,fit)
 const slots=inventory(role).map((v,j)=>v[items[j]].name)
 const {hp,speed,mag,reload,reserve}=gear.primary
 return {name,items,fit,tip,scenario,slots,role,kind,family:families[kind].name,code:packCode(role,items,fit),hp,speed:speed.toFixed(2),mag,reload:reload.toFixed(2),reserve}
})
csv('七职业入门配装.csv',[['职业','思路','配装码','主武器','副武器','近战','护具','改装','涂装','内衬','生命','移速','弹仓','备弹','装填秒','建议模式','操作'],...kits.map(t=>[roles[t.role],t.name,t.code,...t.slots,t.family+'六件',t.hp,t.speed,t.mag,t.reserve,t.reload,modes[t.scenario].name,t.tip])])
csv('关卡与模式索引.csv',[['编号','关卡标注名','文件模式后缀','小地图路径','场景标识','环境音标识','脚本文件','固定版本链接'],...levels.map(r=>[...r,link(r[6])])])
csv('系统与本地实现.csv',[['类别','条目','本地覆盖','文件','字节数','可核查标识','当前处理','试玩入口','固定版本链接'],...facts.map(r=>[r.category,r.title,r.status,r.path,r.bytes,r.terms.join(' / '),r.detail,r.href?'大冲锋.html#'+r.href:'',link(r.path)])])
const counts=Object.fromEntries(keys(levels.map(r=>r[2])).map(t=>[t,levels.filter(r=>r[2]===t).length]).sort((a,b)=>b[1]-a[1]))
const fields=Object.keys(arenas),modeKeys=Object.keys(modes)
const pairs=fields.reduce((sum,map)=>sum+modeKeys.filter(id=>canPlay(id,map)).length,0)
const origins={town:'提供的录像 · 按雷达估算',farm:'提供的农场包 · 场景与碰撞',dock:'独立设计 · 货运港口',mesa:'独立设计 · 沙漠矿镇'}
const tactics={
 town:'喷泉正面交叉火力密集。走东西侧街，可以绕到敌方侧面。复活车的两个出口分别对着街道和侧巷。',
 farm:'复活车有两道门。跟车在 3.24 米内可得到补给，最多三名队员能提高车速。对方靠近且视线畅通时，车会停下。',
 dock:'西侧 A 区、东侧 B 区各设一台装置。台阶可绕上二层，箱体会阻断弹道。机甲挑战时看清红圈再横移。',
 mesa:'沿中央日晷与南北横街向北移动。接应机到达后在 H 区保持 2.2 秒，追兵进入圈内会暂停进度。'
}
const launchMap={town:'town',farm:'farm',dock:'dock',mesa:'mesa'}
const mapBox=fields.map(k=>'<article class="arena"><button type="button" class="aerial" aria-label="放大'+arenas[k].name+'俯视图" data-ref="'+k+'"><img alt="'+arenas[k].name+'" src="'+url('art/card-'+k+'.jpg')+'"><span>看俯视图 ＋</span></button><div><small>'+origins[k]+'</small><h3>'+arenas[k].name+'</h3><p>'+tactics[k]+'</p>'+launch(launchMap[k],'进入地图')+'</div></article>').join('')
const mapLayers=fields.map(k=>'<template id="over-'+k+'"><img alt="'+arenas[k].name+'俯视图" src="'+url('art/'+k+'-day.jpg')+'"></template>').join('')
const matrix=modeKeys.map(k=>{
 const m=modes[k]
 return '<tr class="rule"><th scope="row">'+launch(k,m.name)+'</th>'+fields.map(t=>'<td class="'+(canPlay(k,t)?'on':'off')+'">'+(canPlay(k,t)?'●':'–')+'</td>').join('')+'<td class="lan">'+(['tdm','knife','zone'].includes(k)?'可开房':'–')+'</td><td>'+m.values.join(' / ')+' '+m.unit+'</td><td>'+q(m.description)+'</td></tr>'
}).join('')
const samples=[['配装预览','背包配装','locker'],['武器工坊','强化与套装','bench'],['存档比对','生涯存档','report'],['护送引导','出车转向','push'],['拦截引导','切换路线','push'],['双车竞速','农场护送','push'],['拆除装置','船坞攻守','bomb'],['机甲来袭','首领弱点','raid'],['沙海撤离','救援与撤离','evac']]
const photos=samples.map(([file,caption,route])=>'<figure><button class="zoom" type="button" aria-label="放大'+caption+'"><img loading="lazy" src="'+url('qa/手机-'+file+'.jpg')+'" alt="'+caption+' 游戏画面"></button><figcaption>'+launch(route,caption)+'</figcaption></figure>').join('')
const kitButtons=kits.map(t=>'<button class="role" aria-pressed="'+!t.role+'" data-id="'+t.role+'"><img src="'+portraits[t.role]+'" alt=""><span>'+roles[t.role]+'</span></button>').join('')
const kitCards=kits.map(t=>'<article class="plan" id="kit'+t.role+'" '+(t.role?'hidden':'')+'><div><small>'+roles[t.role]+'　/　建议'+modes[t.scenario].name+'</small><h3>'+t.name+'</h3><p>'+t.tip+'</p><span class="pass">'+t.code+'</span>'+launch('kit-'+t.code,'在背包中预览','call')+'</div><div><div class="gear">'+[...t.slots,t.family+' × 6'].map(f=>'<span>'+q(f)+'</span>').join('')+'</div><div class="stats">'+[['生命',t.hp],['移速',t.speed],['弹仓',t.mag],['备弹',t.reserve],['装填',t.reload+'s']].map(([s,n])=>'<span><small>'+s+'</small><b>'+n+'</b></span>').join('')+'</div></div></article>').join('')
const familiesInfo=families.slice(1).map(f=>'<tr><th>'+f.name+'</th><td>'+f.one+'</td><td>'+f.four+'</td><td>'+f.six+'</td></tr>').join('')
const mapRows=levels.map(([n,a,b,mini,scene,amb,file])=>'<tr data-flag="'+b+'"><td>'+n+'</td><th scope="row">'+q(a)+'</th><td><code>'+q(b)+'</code></td><td><details><summary>'+q(scene)+'</summary><small>小地图</small> '+q(mini||'未提取')+'<br><small>环境音</small> '+q(amb||'未提取')+'</details></td><td>'+web(link(file),file)+'</td></tr>').join('')
const termRows=facts.map(r=>'<tr data-flag="'+r.status+'" data-scope="'+r.category+'"><th scope="row"><small>'+r.category+'</small><strong>'+r.title+'</strong><span class="status s'+['本地实现','部分对应','仅研读'].indexOf(r.status)+'">'+r.status+'</span></th><td><div class="filename">'+web(link(r.path),r.path)+'</div>'+tags(r.terms)+'</td><td>'+r.detail+(r.href?'<br>'+launch(r.href,'查看对应入口'):'')+'</td></tr>').join('')
const modesTags=tags(indicators)
const refs=srcmap.map(([u,t,n])=>'<li>'+web(u,t)+'<p>'+n+'</p></li>').join('')
const vars={
 font:url('art/ChargeWings.ttf','font/ttf'),logo:url('art/charge-logo.webp','image/webp'),
 cover:url('qa/作战大厅.jpg'),room:url('qa/手机-同网房间.jpg'),mapBox,mapLayers,photos,kitButtons,kitCards,familiesInfo,matrix,pairs,mapRows,termRows,modesTags,refs,
 revision,repo,short:revision.slice(0,10),total:total.toLocaleString('en-US'),lobby,headers,modeKinds:indicators.length,maps:fields.length,modeCount:modeKeys.length,kitCount:kits.length,
 suffixCount:Object.keys(counts).length,mapCount:levels.length,levelIds:keys(levels.map(r=>r[0])).length,mapNames:keys(levels.map(r=>r[1])).length,sysCount:facts.length,jobCount:jobs.length,goods:rewards.length,
 modeOptions:options(Object.keys(counts)),categoryOptions:options(keys(facts.map(f=>f.category))),
 bars:Object.entries(counts).map(([code,n])=>'<button data-filter="'+code+'"><code>'+code+'</code><i style="--v:'+n/Math.max(...Object.values(counts))*100+'%"></i><b>'+n+'</b></button>').join(''),
 mapLabels:fields.map(k=>'<th>'+arenas[k].name+'</th>').join(''),
 fightteam:web(link('scripts/lobby_new/fightteam.lua'),'房间脚本'),training:web(link('Other/289411072/level_train_script.lua'),'独立训练文件')
}
const html=readFileSync('research/fieldguide.html','utf8').replace(/\[\[(\w+)\]\]/g,(_,k)=>{
 if(!(k in vars))throw Error('Missing field '+k)
 return vars[k]
})
writeFileSync(output+'地图大厅与配装.html',html)
console.log('Field guide',levels.length,'mapscripts',facts.length,'systems',pairs,'local pairs',Math.round(html.length/1024)+' KiB')
