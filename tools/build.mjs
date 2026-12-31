import {farmZone} from '../src/farmPlan.js'
import {arenas} from '../src/rules.js'
import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
const dir=process.env.DCF_OUTPUT||'.'
fs.mkdirSync(dir,{recursive:true})
const logo='data:image/webp;base64,'+fs.readFileSync('art/charge-logo.webp').toString('base64')
const face='data:font/ttf;base64,'+fs.readFileSync('art/ChargeWings.ttf').toString('base64')
const template=file=>fs.readFileSync(file,'utf8').replaceAll('__ACE_LOGO__',logo).replaceAll('__ACE_TYPE__',face)
const save=(name,data)=>fs.writeFileSync(path.join(dir,name),data)
const result=await build({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,loader:{'.bin':'binary','.webp':'dataurl','.jpg':'dataurl','.png':'dataurl','.wav':'dataurl','.mp3':'dataurl'},target:'es2021',legalComments:'inline'})
const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const page=template('src/index.html').replace('<!--game-->',()=>'<script>'+js+'</script>')
save('大冲锋.html',page)
save('金色农场.html',page.replace('<html lang=', '<html data-map="farm" lang='))
console.log('大冲锋.html', (page.length/1024).toFixed(0)+' KiB')
import {transform} from 'esbuild'
const qr=fs.readFileSync('node_modules/qrcode-generator/qrcode.js','utf8')
let {code}=await transform(qr,{minify:true,legalComments:'none'})
const mit=fs.readFileSync('node_modules/three/LICENSE','utf8').replace(/^.*Copyright.*$/m,'Copyright (c) 2009 Kazuhiko Arase')
const python=template('tools/phone.py').replace('__QR__',()=>('/* QR Code Generator for JavaScript\n'+mit+' */\n'+code).replaceAll('\\','\\\\').replaceAll('"""','\\"\\"\\"'))
const zones=Object.fromEntries(Object.keys(arenas).map(k=>[k,k==='farm'?[farmZone.x,farmZone.y,farmZone.z,farmZone.r]:[0,0,0,4.6]]))
const party=template('tools/party.py').replace('__ZONES__',JSON.stringify(zones))
for(const [name,data] of [['手机扫码试玩.command',python],['同网联机.command',python.replace('# __PARTY__',()=>party)]]){
 save(name,data)
 fs.chmodSync(path.join(dir,name),0o755)
}
const models=await build({entryPoints:['src/gallery.js'],bundle:true,write:false,minify:true,target:'es2021',legalComments:'inline'})
const code3d=models.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
save('角色鉴赏.html',template('src/gallery.html').replace('<!--game-->',()=>'<script>'+code3d+'</script>'))
const studio=await build({entryPoints:['src/rivetStudio.js'],bundle:true,write:false,minify:true,target:'es2021',legalComments:'inline'})
const sceneJS=studio.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
save('铆叔-动作工坊.html',fs.readFileSync('src/rivetStudio.html','utf8').replace('<!--game-->',()=>'<script>'+sceneJS+'</script>'))
import {roles,kits} from '../src/loadout.js'
const portraits=JSON.parse(fs.readFileSync('art/portraits.json','utf8'))
if(portraits.length!==roles.length)throw Error('Run npm run portraits to refresh the selection cards')
const crew=JSON.stringify([roles,kits,portraits])
save('七职业-作战手册.html',template('src/crewBook.html').replace('/*CREW*/',()=>crew))
