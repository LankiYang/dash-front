// Package just the four authored models, workshop, export sources and notices.
// Use an allowlist so unrelated media and earlier project builds cannot enter this archive.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,renameSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const name='铆叔-角色资产',page='铆叔-动作工坊.html'
const read=(p,encoding)=>readFileSync(join(root,p),encoding)
const config=JSON.parse(read('package.json','utf8'))
const sourceFiles=[
 'src/rivetSkin.js','src/rivetExpression.js','src/figures/occlusion.js','tools/rivet-atlas.js','src/mesh.js','src/easing.js','src/figures/sculpt.js',
 'src/figures/rivet.js','src/figures/rivetFace.js','src/figures/rivetFinish.js',
 'src/rivetArms.js','src/rivetFP.js','src/rivetGun.js','src/rivetRig.js',
 'src/rivetMotion.js','src/rivetStudio.js','tools/rivet-export.js','tools/export-rivet.mjs','tools/rivet-sheet.mjs'
]
const expected=new Map([['铆叔-红队',33],['铆叔-蓝队',33],['铆叔-第一人称',10],['涡轮七号',5]])
const blocked=/大冲锋|胖哥|butcher|final[ -]?combat|角色鉴赏\.html|\.review\/|\/Users\/[^/]+\/|\.glb\.gz|\.dds\b|\.skel\b/i
function standalone(html){
 const clean=html.replace(/(<header>\s*<h1>[^]*?<\/h1>)\s*<nav>[^]*?<\/nav>\s*<\/header>/,
  '$1<span style="font-size:12px;color:#a6e4e3;white-space:nowrap">独立预览</span></header>')
 assert(clean.includes('独立预览')&&!/<a\b[^>]*\bhref\s*=/i.test(clean),'Unexpected preview navigation')
 return clean
}
function inspect(data){
 assert.equal(data.toString('ascii',0,4),'glTF')
 assert.equal(data.readUInt32LE(4),2)
 assert.equal(data.readUInt32LE(8),data.length)
 assert.equal(data.toString('ascii',16,20),'JSON')
 const text=data.toString('utf8',20,20+data.readUInt32LE(12))
 const model=JSON.parse(text)
 assert(model.skins.length>0&&model.meshes.length>0&&model.images.length>0)
 assert(model.images.every(i=>i.bufferView!=null&&!i.uri)&&model.buffers.every(b=>!b.uri))
 const nodes=new Set(model.nodes.map(n=>n.name))
 for(const required of ['muzzle','rear','front','drumGrip','port','rotor','latch'])assert(nodes.has(required),required)
 if(nodes.has('Look')){
  const checks={
   Rest:['Gaze_L','Gaze_R','UpperLid_L','LowerLid_L','UpperLid_R','LowerLid_R'],
   Recoil:['Mandible','UpperLip','Brow_L','Brow_R','LipCorner_L','LipCorner_R'],
   Suppress:['Index_R','Thumb_R','UpperLip','Mandible'],
   Drum:['Thumb_L','Index_L','Middle_L','Ring_L','Little_L','drum','latch']
  }
  for(const [id,joints] of Object.entries(checks)){
   const clip=model.animations.find(c=>c.name===id)
   const animated=new Set(clip.channels.map(c=>model.nodes[c.target.node].name))
   for(const joint of joints)assert(animated.has(joint),id+' missing '+joint)
  }
 }
 assert.doesNotMatch(text,blocked)
 return model.animations.map(c=>c.name)
}
const tempDir=mkdtempSync(join(tmpdir(),'rivet-independent-'))
const destination=join(root,name+'.zip')
const tempZip=destination+'.'+process.pid+'.tmp'
function add(path,data){
 const dest=join(tempDir,path)
 if(typeof data==='string')assert.doesNotMatch(data,blocked,'Legacy reference in '+path)
 mkdirSync(dirname(dest),{recursive:true})
 writeFileSync(dest,data)
}
try{
 let red
 for(const [title,total] of expected){
  const file=title+'.glb'
  const bytes=read(join(name,file)),clips=inspect(bytes)
  assert.equal(new Set(clips).size,total,file)
  if(title==='铆叔-红队')red=clips
  if(title==='铆叔-蓝队')assert.deepEqual(clips,red)
  add(file,bytes)
 }
 for(const label of ['红队工装','蓝队工装','头部颜色','袖口织纹','机身磨损','07号铭牌']){
  const file=join('贴图',label+'.png')
  const data=read(join(name,file))
  assert.equal(data.toString('ascii',1,4),'PNG')
  add(file,data)
 }
 const index=read(join(name,'动作索引.md'),'utf8')
 assert.equal(index.split('\n').filter(l=>/^\| (全身|手臂|机枪) /.test(l)).length,48)
 add('动作索引.md',index)
 add('铆叔-角色展示.jpg',read('铆叔-角色展示.jpg'))
 add(page,standalone(read(page,'utf8')))
 add('说明.md',read('tools/rivet-guide.md','utf8'))
 add('THREE-LICENSE.txt',read('node_modules/three/LICENSE','utf8'))
 for(const src of sourceFiles)add(join('源码',src),read(src,'utf8'))
 add('源码/src/rivetStudio.html',standalone(read('src/rivetStudio.html','utf8')))
 const {three}=config.dependencies,{playwright,esbuild}=config.devDependencies
 assert(three&&playwright&&esbuild)
 add('源码/package.json',JSON.stringify({
  name:'rivet-07-studio',version:'1.0.0',private:true,type:'module',
  scripts:{export:'node tools/export-rivet.mjs',sheet:'node tools/rivet-sheet.mjs'},
  dependencies:{three},devDependencies:{playwright,esbuild}
 },null,2)+'\n')
 execFileSync('python3',['-c',`
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys
folder,archive,base=Path(sys.argv[1]),sys.argv[2],sys.argv[3]
files={p.relative_to(folder).as_posix():p for p in sorted(folder.rglob('*')) if p.is_file()}
with ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=7) as z:
    for key,p in files.items(): z.write(p,base+'/'+key)
with ZipFile(archive) as z:
    assert z.testzip() is None
    assert sorted(z.namelist())==sorted(base+'/'+k for k in files)
    for key,p in files.items(): assert z.read(base+'/'+key)==p.read_bytes()
print(len(files),'verified files')
`,tempDir,tempZip,name],{stdio:'inherit'})
 renameSync(tempZip,destination)
 console.log(name+'.zip')
}finally{
 rmSync(tempDir,{recursive:true,force:true})
 rmSync(tempZip,{force:true})
}
