import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const guideFiles=fs.readdirSync('仓库研读').filter(name=>/\.(html|csv)$/.test(name)).map(name=>'仓库研读/'+name)
const guideInputs=['作战大厅','手机-同网房间','手机-配装预览','手机-武器工坊','手机-存档比对','手机-护送引导','手机-拦截引导','手机-双车竞速','手机-拆除装置','手机-机甲来袭','手机-沙海撤离'].map(name=>'qa/'+name+'.jpg')
const game=[...guideFiles,'同网联机.command','金色农场.html','铆叔-动作工坊.html','风车小镇-俯视对照.html','大冲锋-调研图鉴.html','大冲锋-资料索引.csv','大冲锋-地图与录像.csv','大冲锋.html','角色鉴赏.html','手机扫码试玩.command','七职业-作战手册.html','README.md','第三方许可.txt']
const source=['仓库研读',...guideInputs,'research','风车小镇-俯视对照.html','qa/俯视校准前横向.jpg',...[106,108,110].map(t=>'qa/录像雷达'+t+'.png'),'大冲锋-调研图鉴.html','大冲锋-资料索引.csv','大冲锋-地图与录像.csv','src','tools','art','package.json','package-lock.json','第三方许可.txt','七职业-作战手册.html','README.md','.gitignore','qa/角色鉴赏.png']
const releases=process.argv.includes('--crew')
 ?[['七职业-新增角色资产',['七职业-新增角色资产','qa/白隼炉岩扳手.jpg', ...['qa/三人面部前后对照.jpg','qa/三人侧面前后对照.jpg'].filter(file=>fs.existsSync(file))]]]
 :[['大冲锋-试玩包',game],['大冲锋-工程源码',source]]
for(const [name,files] of releases){
 const archive=name+'.zip',tmp=archive+'.tmp.zip'
 // Keep the UTF-8 flag and Unix permission bits for the Chinese launcher names.
 execFileSync('python3',['-c',`
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys
with ZipFile(sys.argv[1], "w", ZIP_DEFLATED, compresslevel=9) as z:
    for f in sys.argv[2:]:
        p = Path(f)
        for item in sorted(p.rglob("*")) if p.is_dir() else [p]:
            if item.is_file() and item.as_posix() != "art/impact/takeoff.mp3" and item.name != ".DS_Store" and "__pycache__" not in item.parts:
                z.write(item)
with ZipFile(sys.argv[1]) as z:
    assert z.testzip() is None
    for name in z.namelist():
        assert z.read(name) == Path(name).read_bytes()
`,tmp,...files])
 fs.renameSync(tmp,archive)
}
