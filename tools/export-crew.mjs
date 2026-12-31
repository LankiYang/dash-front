import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url)),out=join(root,'七职业-新增角色资产')
mkdirSync(out,{recursive:true})
const src=await build({entryPoints:[join(root,'tools/crew-export.js')],bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const names=['白隼','炉岩','扳手'],report=[]
try{
 for(const [k,person] of names.entries()){
  for(const team of [0,1]){
   const name=person+'-'+(team?'蓝队':'红队')
   const page=await browser.newPage({offline:true})
   const chunks=[]
   page.on('console',msg=>{if(['error','warning'].includes(msg.type()))console.warn(name,msg.text().slice(0,240))})
   page.on('pageerror',e=>console.error(e.message))
   await page.exposeFunction('writePart',s=>chunks.push(Buffer.from(s,'base64')))
   await page.addScriptTag({content:src.outputFiles[0].text})
   const info=await page.evaluate(args=>window.exportCrew(...args),[k+4,team])
   const bytes=Buffer.concat(chunks)
   if(bytes.length!==info.size||bytes.readUInt32LE(8)!==info.size||bytes.toString('ascii',0,4)!=='glTF')throw Error(name+' transfer failed')
   if(bytes.length>10000000)throw Error('GLB exceeds 10 MB '+name+' '+bytes.length)
   const path=join(out,name+'.glb')
   writeFileSync(path+'.tmp',bytes)
   renameSync(path+'.tmp',path)
   console.log(name,info.size,'bytes',info.triangles,'triangles',info.samples,'samples',info.maxError,'max error',info.clips.map(c=>c.id+' '+c.tracks))
   if(team&&report.at(-1).triangles!==info.triangles)throw Error('Team geometry mismatch')
   report.push({name,...info})
   await page.close()
  }
 }
}finally{await browser.close()}
const summary=report.filter((_,i)=>i%2===0)
const lines=[
 '# 新增职业的第三人称角色资产','',
 '白隼、炉岩和扳手各有红蓝两队版本。打开「模型与动作.html」，点「面部」进入可旋转的头像特写，点「复位」回到全身。每份 GLB 自带主武器、材质、织纹、顶点颜色和九个动作。模型以米为单位，Y 轴向上，角色面向局部 +Z。','',
 '| 角色 | 主武器 | 每队三角面 | 网格 | 可动及静态节点 | 内嵌纹理 |',
 '| --- | --- | ---: | ---: | ---: | ---: |',
 ...summary.map((r,i)=>'| '+[names[i],r.weapon,r.triangles,r.meshes,r.nodes,r.images].join(' | ')+' |'),'',
 '## 在编辑器里播放动作','',
 '角色保留游戏中的独立部件层级，动作以节点位移、旋转和缩放记录。导入时请保留空物体和父子关系。使用节点动画播放器，按下表设置是否循环。跑动和跳跃采用原地动作，前进速度和起跳高度由使用方控制。','',
 '| 动画名 | 内容 | 播放方式 | 白隼（秒） | 炉岩（秒） | 扳手（秒） |',
 '| --- | --- | --- | ---: | ---: | ---: |',
 ...report[0].clips.map((c,i)=>'| '+['`'+c.id+'`',c.label,c.loop?'循环':'单次',...summary.map(r=>r.clips[i].time.toFixed(2))].join(' | ')+' |'),'',
 '武器装在 `gun` 下，`Bore` 是枪口，`Cartridge` 是可动弹匣或燃料罐，`Slide` 控制枪机或调节机构。左右手分别是 `palm_L` 和 `palm_R`。身体使用分件动画。左右眼各有半闭和全闭两种形态，眉眼、嘴角和下颌由 `Concentrate` 与 `Flinch` 联动。点「面部」后切换瞄准、正面受击和背面受击，可拖动时间轴观察反应和恢复。模型没有通用人形蒙皮骨架。','',
 '## 导出范围与检查','',
 '六份文件只包含新增职业的第三人称本体与主武器。第一人称手臂、弹道、动态火光、补给站及技能逻辑由游戏运行时处理。游戏中的自定义光照转成标准材质和顶点色，不同编辑器下高光和布料观感会有差异。','',
 '导出时逐份复导入，核对层级、三角面数、纹理加载、动作时长和有效变化轨道。逐帧比较原模型与复导入结果的节点变换和面部形态权重，共检查 '+report.reduce((a,r)=>a+r.samples,0)+' 次，矩阵分量及面部形态权重的最大绝对偏差为 '+Math.max(...report.map(r=>r.maxError)).toExponential(2)+'。',''
]
writeFileSync(join(out,'角色与动作说明.md'),lines.join('\n'))
