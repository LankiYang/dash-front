// Package an offline viewer using the same controls and clip labels as the crew.
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {build} from 'esbuild'
const root=fileURLToPath(new URL('../',import.meta.url)),out=join(root,'前线三人-角色资产')
const report=JSON.parse(readFileSync(join(out,'复导入检查.json'),'utf8'))
const data=report.map(r=>readFileSync(join(out,r.name+'.glb')).toString('base64'))
const units=report.filter((_,i)=>i%2===0),names=units.map(o=>o.name.split('-')[0])
const viewer=readFileSync(join(root,'src/crewStudio.js'),'utf8')
 .replace("['白隼','炉岩','扳手']",JSON.stringify(names))
 .replace('who*3+kind','who*2+kind')
 .replace("['红队','蓝队','武器']","['红队','蓝队']")
 .replaceAll('who+4','[0,2,3][who]')
 .replace("'0'+(who+1)+'　/　'+roles[[0,2,3][who]]","'0'+(who+1)+'　/　03'")
 .replace('[1.54,1.54,1.43]','[1.51,1.49,1.47]')
 .replace('[1.11,1.20,1.21]','[1.16,1.12,1.08]')
 .replace('const a=gun?-1.87:face?[.32,-.37,.39]','const a=gun?-1.87:face?[.27,-.29,.28]')
const result=await build({stdin:{contents:viewer,resolveDir:join(root,'src')},bundle:true,write:false,minify:true,legalComments:'inline'})
const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const template=readFileSync(join(root,'src/crewStudio.html'),'utf8')
 .replace('<title>大冲锋 · 模型与动作</title>','<title>大冲锋 · 前线三人 · 模型与动作</title>')
 .replace('<b>大冲锋</b>模型与动作','<b>大冲锋</b>前线三人')
 .replace('aria-label="队伍和武器"','aria-label="队伍"')
const html=template.replace('<!--studio-->',()=>'<script id="assets" type="application/json">'+JSON.stringify(data)+'</script><script>'+js+'</script>')
writeFileSync(join(out,'模型与动作.html'),html)
copyFileSync(join(root,'第三方许可.txt'),join(out,'第三方许可.txt'))
const lines=[
 '# 前线三人 · 角色与动作','',
 '打开「模型与动作.html」即可离线查看三人和红蓝两队。点「面部」观察眨眼与受击表情，再点「复位」查看全身。拖动时间轴可暂停查看，左右方向键每次移动 1/60 秒。','',
 '每个 GLB 文件都包含角色、随身主武器、材质、顶点色和九段动作，可单独导入支持 glTF 2.0 的编辑器。两队各有三份。','',
 '| 角色 | 随身武器 | 每队三角面 | 网格 | 节点 |',
 '| --- | --- | ---: | ---: | ---: |',
 ...units.map((r,i)=>'| '+[names[i],r.weapon,r.triangles,r.meshes,r.nodes].join(' | ')+' |'),'',
 '## 动作','',
 '| 动画名 | 内容 | 建议播放 | 火箭兵（秒） | 突击手（秒） | 医疗兵（秒） |',
 '| --- | --- | --- | ---: | ---: | ---: |',
 ...units[0].clips.map((c,i)=>'| '+['`'+c.id+'`',c.label,c.loop?'循环':'单次',...units.map(r=>r.clips[i].time.toFixed(2))].join(' | ')+' |'),'',
 '模型以米为单位，Y 轴向上，面向局部 +Z。身体采用分件节点动画，导入时请保留节点层级、空物体、顶点颜色与形变权重。跑动和跳跃均为原地动作，角色位移由使用方控制。角色没有通用人形蒙皮骨架。','',
 '## 表情和武器','',
 '头部网格 `head_Mesh` 含五个可编辑形变目标。眼睑沿角膜闭合，眉眼、嘴角和下颌在受击时联动。手调闭眼程度时，将 `Blink` 设为 0 到 1 的值 q，再将 `LidArc` 设为 4 × q × (1 − q)。例如半闭眼用 0.5 与 1，全闭眼用 1 与 0。','',
 '| 形变 | 作用 |','| --- | --- |',
 '| `Blink` | 上下眼睑闭合 |',
 '| `LidArc` | 半闭时为角膜与眼睛高光留出空间 |',
 '| `Concentrate` | 瞄准时收紧眉峰和嘴角 |',
 '| `Flinch`、`FlinchBack` | 两侧方向不同的受击表情 |','',
 '医疗兵的 `hem_Mesh` 还包含裙摆形变，已随每段动作记录。建议保留动画中的完整权重范围。','',
 '武器在 `gun` 节点下，`Load` 分别控制弹鼓、弹匣或药瓶。火箭兵的 `Latch` 控制筒盖，突击手的 `Latch` 控制枪机。医疗兵的 `Bolt` 通过缩放键控制弩箭显隐。左右手节点为 `palm_L` 与 `palm_R`。','',
 '火箭兵使用标准四发火箭筒。第一人称手臂、额外武器、射出的弹道、动态火光、治疗特效和技能逻辑由游戏处理。GLB 使用标准材质和顶点色，外部编辑器的灯光与游戏内自定义着色效果会有差异。','',
 '## 复导入检查','',
 '六份 GLB 均已复导入。逐段核对动作时长、层级与变化轨道，再按每秒至少 60 次的采样密度对照游戏原模型。共比较 '+report.reduce((sum,r)=>sum+r.samples,0).toLocaleString('en-US')+' 组节点矩阵。最大矩阵分量偏差为 '+Math.max(...report.map(r=>r.maxError)).toExponential(2)+'。头部顶点坐标最大分量偏差为 '+Math.max(...report.map(r=>r.maxFace)).toExponential(2)+' 米，裙摆为 '+Math.max(...report.map(r=>r.maxHem)).toExponential(2)+' 米。各文件结果见「复导入检查.json」。',''
]
writeFileSync(join(out,'角色与动作说明.md'),lines.join('\n'))
execFileSync('python3',['-c',`
import pathlib, zipfile
folder=pathlib.Path('前线三人-角色资产')
with zipfile.ZipFile(folder.with_suffix('.zip'),'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for path in sorted(folder.iterdir()):
  if path.suffix in ('.glb','.html','.md','.json','.txt'): z.write(path)
with zipfile.ZipFile(folder.with_suffix('.zip')) as z:
 assert not z.testzip() and len(z.namelist())==10
`],{cwd:root})
console.log('Viewer and archive ready',out)
