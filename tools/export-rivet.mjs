import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
const out=process.env.RIVET_OUTPUT||'铆叔-角色资产'
mkdirSync(out,{recursive:true})
const src=await build({entryPoints:['tools/rivet-export.js'],bundle:true,write:false,minify:true})
const actions=[],textures=new Map()
function readTextures(data,kind,team){
 const end=20+data.readUInt32LE(12)
 const gltf=JSON.parse(data.toString('utf8',20,end))
 for(const image of gltf.images){
  const {byteOffset=0,byteLength}=gltf.bufferViews[image.bufferView]
  const buffer=data.subarray(end+8+byteOffset,end+8+byteOffset+byteLength)
  // Omit the aligning bytes glTF adds after the final PNG chunk.
  const endOfPng=buffer.lastIndexOf(Buffer.from('49454e44ae426082','hex'))
  if(endOfPng<0)throw Error('Missing PNG end marker')
  const bytes=buffer.subarray(0,endOfPng+8)
  if(image.mimeType!=='image/png'||bytes.toString('ascii',1,4)!=='PNG')throw Error('Expected embedded PNG')
  const size=bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20)
  const title={'512x512':'机身磨损','384x160':'07号铭牌','128x128':'袖口织纹',
   '1024x1024':'头部颜色','2048x2048':team?'蓝队工装':'红队工装'}[size]
  if(!title)throw Error('Unknown texture '+size)
  if(textures.has(title)&&!bytes.equals(textures.get(title)))throw Error('Mismatched texture '+title)
  textures.set(title,bytes)
 }
}
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 for(const [mode,team,name] of [['tp',0,'铆叔-红队'],['tp',1,'铆叔-蓝队'],['fp',0,'铆叔-第一人称'],['gun',0,'涡轮七号']]){
  const p=await browser.newPage({offline:true})
  p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,180))})
  const chunks=[]
  await p.exposeFunction('writePart',s=>{chunks.push(Buffer.from(s,'base64'))})
  await p.addScriptTag({content:src.outputFiles[0].text})
  const {actions:clips,...info}=await p.evaluate(args=>window.exportRivet(...args),[mode,team])
  const file=join(out,name+'.glb'),data=Buffer.concat(chunks)
  if(data.length!==info.bytes)throw Error('Transfer interrupted')
  readTextures(data,mode,team)
  if(!team)for(const {section,label,id,duration} of clips){
   const part={tp:'全身',fp:'手臂',gun:'机枪'}[mode]
   actions.push('| '+[part,section,label,'`'+id+'`',duration.toFixed(2)].join(' | ')+' |')
  }
  writeFileSync(file+'.tmp',data);renameSync(file+'.tmp',file)
  console.log(file,JSON.stringify(info))
  await p.close()
 }
 if(textures.size!==6||actions.length!==48)throw Error('Incomplete asset set')
 mkdirSync(join(out,'贴图'),{recursive:true})
 for(const [name,data] of textures)writeFileSync(join(out,'贴图',name+'.png'),data)
 writeFileSync(join(out,'动作索引.md'),['# 铆叔与涡轮七号的动作索引','','两队全身模型共用同一套动作。使用英文名称在编辑器中选择动画。','','| 模型 | 分组 | 动作 | 动画名 | 秒 |','| --- | --- | --- | --- | ---: |',...actions,''].join('\n'))
}finally{await browser.close()}
