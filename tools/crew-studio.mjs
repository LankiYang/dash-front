import {readFileSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
import {kits} from '../src/loadout.js'
const out='七职业-新增角色资产/'
const list=['白隼','炉岩','扳手'].flatMap((who,i)=>[who+'-红队',who+'-蓝队','武器/'+kits[i+4].name])
const data=list.map(name=>readFileSync(out+name+'.glb').toString('base64'))
const code=await build({entryPoints:['src/crewStudio.js'],bundle:true,write:false,minify:true,legalComments:'inline'})
const js=code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const inline='<script id="assets" type="application/json">'+JSON.stringify(data)+'</script><script>'+js+'</script>'
const html=readFileSync('src/crewStudio.html','utf8').replace('<!--studio-->',()=>inline)
writeFileSync(out+'模型与动作.html',html)
writeFileSync(out+'第三方许可.txt',readFileSync('第三方许可.txt'))
