import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url)),out=join(root,'前线三人-角色资产')
mkdirSync(out,{recursive:true})
const src=await build({entryPoints:[join(root,'tools/vanguard-export.js')],bundle:true,write:false,loader:{'.bin':'binary'}})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const names=['火箭兵','突击手','医疗兵'],report=[]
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
   const info=await page.evaluate(args=>window.exportVanguard(...args),[[0,2,3][k],team])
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
writeFileSync(join(out,'复导入检查.json'),JSON.stringify(report,null,2))

await import('./vanguard-pack.mjs')
