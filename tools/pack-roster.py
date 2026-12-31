"""Assemble a single unpackable art delivery from the three exported sets."""
from pathlib import Path
import json
from zipfile import ZipFile,ZIP_DEFLATED
from struct import unpack_from
from collections import Counter

root=Path(__file__).resolve().parents[1]
outfile=root/'七职业-全套模型与动作.zip'
temp=outfile.with_suffix('.tmp')
intro="""# 七职业 · 模型与动作

先打开「角色鉴赏.html」，点职业切换。点击「换弹」或「受击」后，可以暂停、慢放，也可以拖到指定时刻。鉴赏页读取内置的游戏模型，适合对照游戏效果。编辑模型时请打开各目录里的 GLB 文件。

| 目录 | 人物 | 随附内容 |
| --- | --- | --- |
| 01 前线 | 火箭兵、突击手、医疗兵 | 红蓝队全身，随身标准主武器，面部形变和独立查看器 |
| 02 重装 | 重机枪手铆叔 | 红蓝队全身、第一人称手臂、独立机枪、贴图和动作工坊 |
| 03 专长 | 狙击手白隼、火焰兵炉岩、工程兵扳手 | 红蓝队全身、三把独立武器、面部形变和独立查看器 |

14 份全身模型都带主武器。另有 4 份独立武器和 1 份独立第一人称手臂。红蓝队共用一套动作设计。模型之间的骨架和形变方式不同，请按各目录说明使用。外部编辑器的灯光、阴影与游戏内显示可能不同。角色移动距离、实时命中反馈、技能和粒子效果由游戏运行时控制。
"""
sources=[('01 前线','前线三人-角色资产'),('02 重装','铆叔-角色资产'),('03 专长','七职业-新增角色资产')]
counts=Counter()
lines=[]
with ZipFile(temp,'w',ZIP_DEFLATED,compresslevel=6) as dest:
 dest.writestr('先读我.md',intro)
 for file in ('角色鉴赏.html','qa/七职业面部特写.jpg','七职业-动作实录.mp4'):
  dest.write(root/file,Path(file).name)
 for label,folder in sources:
  with ZipFile(root/(folder+'.zip')) as src:
   for filename in src.namelist():
    path=Path(filename)
    if filename.endswith('/') or '.DS_Store' in path.parts:continue
    assert not path.is_absolute() and '..' not in path.parts
    if path.parts[0]==folder:path=path.relative_to(folder)
    data=src.read(filename)
    name=label+'/'+str(path)
    if path.suffix=='.glb':
     assert data[:4]==b'glTF' and unpack_from('<I',data,8)[0]==len(data)
     gltf=json.loads(data[20:20+unpack_from('<I',data,12)[0]])
     actions=gltf['animations']
     assert all(track['channels'] for track in actions)
     counts['models']+=1
     counts['teams']+=int(path.stem.endswith(('红队','蓝队')))
     counts['clips']+=len(actions)
     lines.append(name+'\t'+str(len(actions))+'\t'+' '.join(a['name'] for a in actions))
    dest.writestr(name,data)
 dest.writestr('动作清单.tsv',('\ufeff文件\t动作数\t动作名\n'+'\n'.join(sorted(lines))+'\n').encode('utf8'))
assert counts==Counter(models=19,teams=14,clips=204),counts
with ZipFile(temp) as z:
 assert z.testzip() is None
 assert len(z.namelist())==len(set(z.namelist()))
temp.replace(outfile)
print(outfile.name,counts,outfile.stat().st_size)
