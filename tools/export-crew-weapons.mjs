import {kits} from '../src/loadout.js'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const out=process.env.CREW_WEAPONS_OUTPUT||'七职业-新增角色资产/武器'
const plans=[4,5,6].map(role=>[role,kits[role].name])
const files=plans.map(([,name])=>name+'.glb').concat('武器说明.md')
for(const file of files)if(existsSync(join(out,file)))throw Error('Refusing to overwrite '+file+'. Choose a new directory with CREW_WEAPONS_OUTPUT.')
const code=await build({entryPoints:['tools/crew-weapons-export.js'],bundle:true,write:false,minify:true})
const browser=await chromium.launch({channel:'chrome'})
const results=[]
try{
 for(const [role,name] of plans){
  const page=await browser.newPage({offline:true})
  const blocks=[]
  await page.exposeFunction('sendPart',part=>blocks.push(Buffer.from(part,'base64')))
  page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.warn(m.text().slice(0,180))})
  await page.addScriptTag({content:code.outputFiles[0].text})
  const stats=await page.evaluate(role=>window.bakeWeapon(role),role)
  const data=Buffer.concat(blocks)
  if(data.length!==stats.bytes||data.toString('ascii',0,4)!=='glTF'||data.readUInt32LE(8)!==data.length)throw Error('Bad transfer')
  console.log(name,JSON.stringify(stats))
  results.push({name,stats,data})
  await page.close()
 }
}finally{await browser.close()}
const notes=[
 '# 三件职业主武器',
 '',
 '每个 GLB 包含一把可独立播放动作的武器。可在 Blender 等支持 glTF 2.0 的编辑器里导入，选择动作后播放。Idle 可循环，其余动作按单次播放设计。',
 '',
 '| 武器 | 三角面 | 待机 Idle | 取出 Equip | 射击 Fire | 换弹 Reload | 专属动作 |',
 '| --- | ---: | ---: | ---: | ---: | ---: | --- |',
 ...results.map(({name,stats})=>'| '+[name,stats.triangles,...stats.clips.map((c,i)=>(i===4?c.name+' ':'')+c.seconds+' 秒')].join(' | ')+' |'),
 '',
 '寒星长枪的 Scope 展示抬枪与归位。Fire 包含拉栓。熔流喷射器的 AirBlast 展示气浪后坐。脉冲铆钉枪的 Deploy 展示下压部署，Fire 展示三连射。',
 '',
 '单位为米，Y 轴朝上，枪口朝向局部负 Z 轴。Housing 是固定主体，Cartridge 是弹匣或燃料瓶，Slide 是枪栓、阀杆或击锤，Bore 是枪口挂点。动作以每秒约 60 帧采样，保留独立刚体节点。',
 '',
 '内嵌磨损贴图、顶点色和瞄镜镜片贴图。表面使用标准金属度和粗糙度材质近似游戏灯光。导入时请启用材质预览。模型独立于角色和双手，屏幕瞄准界面、弹壳、火流、补给站等对战效果由游戏运行时生成。',
 ''
].join('\n')
mkdirSync(out,{recursive:true})
for(const {name,data} of results)writeFileSync(join(out,name+'.glb'),data,{flag:'wx'})
writeFileSync(join(out,files.at(-1)),notes,{flag:'wx'})
