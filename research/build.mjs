import {sources,debut,stills} from './index.mjs'
import {historicalMaps} from './maps.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const photos=JSON.parse(readFileSync('research/photos.json','utf8'))
const images=stills.map(([t])=>{
 const src=process.env.VIDEO
 const data=src?execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-ss',t,'-i',src,'-frames:v','1','-c:v','mjpeg','-q:v','2','-f','image2pipe','pipe:1']):readFileSync('.review/'+t+'.jpg')
 return 'data:image/jpeg;base64,'+data.toString('base64')
})
const clips=[
 ['白天小镇 · 后期测试服','00:01、02:01、02:55','木箱、木栅栏、外楼梯与风车。车内能看到 OPEN 和 LOCK 标记，屋外有绿色房屋和灯柱。','BV19nTC6AEoL/?t=1'],
 ['小镇远景','00:53–00:55','低墙外可见麦田、绿树和白风车，屋顶有红瓦和灰瓦。','BV1vuVY6pE7W/?t=53'],
 ['夜晚小镇 · 团队战','00:24–00:26','红方基地车内有补给箱，外面可见矮房、木箱和路灯。','BV1eJGQ6eEPN/?t=23'],
 ['夜间喷泉 · 生化战','第 4 段 00:33','夜间的中央喷泉可作地标比对，生化战的规则另算。','BV1GW411A766/?p=4&t=32'],
 ['手机端 · 主街','00:57–00:58','面向主街能看见外楼梯和右侧浅色房屋。','BV1cDSpz3Exo/?t=57'],
 ['绿色火箭筒','00:06–00:07、00:12–00:14','朝地面连续开火后，准星下方的装置计数增加。仅凭配色无法确认具体型号。','BV1Dr7f6cEo7/?t=6'],
 ['发射与装填','08:36–08:39','弹体有可见尾迹，装填时武器向侧面转动。','BV1fp411Z711/?t=516'],
 ['重机枪手 · 击杀卡','01:04','击杀卡上显示 M32 榴弹炮，需与火箭兵的主武器区分。','BV18xziBUE19/?t=64'],
 ['你提供的手机录像','01:53–01:59','车旁阶梯状木箱、侧门、LOCK 和 OPEN 标志，以及生命和弹药补给。','']
].map(([label,time,note,id])=>[label,time,note,id?'https://www.bilibili.com/video/'+id:''])
const launchers=[
 ['2012 · 常规火箭炮','四发装填是当时记录的配置之一。备弹量另按手机实录读取。','https://games.sina.com.cn/o/n/2012-04-13/1154604605.shtml'],
 ['2013 · 新型火箭炮','资料片预告介绍了同时部署六枚、右键一次引爆的武器，图注写作「暴怒战将」。','https://games.sina.com.cn/o/n/2013-06-27/1124714779.shtml'],
 ['2014 · 暴怒战将','攻略记录 8 发装填、40 发备弹。可附着，场上最多留六枚，30 秒后自动起爆。',sources.find(row=>row[0]==='launcher')[5]]
]
const data=JSON.stringify({sources,debut,stills,photos,images,historicalMaps,clips,launchers})
const html=readFileSync('research/report.html','utf8').replace('/*DATA*/',()=>data)
writeFileSync('大冲锋-调研图鉴.html',html)
const table=[['分类','时期','主题','网站','证据类型','原文','图片说明','图片链接']]
for(let [key,date,cat,title,site,url,kind] of sources){
 for(const [name,pic] of (photos[key]||[['','']]))table.push([cat,date,title,site,kind,url,name,pic])
}
for(const [k,role,person,desc,proof,url] of debut){
 const [,date,,title,site,paper]=sources.find(row=>row[0]===k)
 table.push(['早期形象',date,title,site,proof,paper,role+' · '+person+'　'+desc,url])
}
writeFileSync('大冲锋-资料索引.csv','\uFEFF'+table.map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n'))
const all=Object.values(photos).flat()
const extra=[['分类','名称','时间点','核对内容','来源','链接']]
for(const {name,description,links} of historicalMaps)
 for(const [label,url] of links)extra.push(['历史地图',name,'',description,label,url])
for(const [name,time,note,url] of clips)extra.push(['实战录像',name,time,note,url?'哔哩哔哩':'时隔多年，在手机上再玩一次大冲锋.mp4',url])
for(const [name,note,url] of launchers)extra.push(['武器资料',name,'',note,'新浪游戏',url])
writeFileSync('大冲锋-地图与录像.csv','\uFEFF'+extra.map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n'))
console.log(sources.length,'articles',new Set(all.map(x=>x[1])).size,'archive photo links',debut.length,'debut images',images.length,'frames')
