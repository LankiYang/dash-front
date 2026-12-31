// Export only original graphic assets. No map textures, character meshes or game footage.
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const dir='飞翼美术包'
mkdirSync(dir+'/图标',{recursive:true})
copyFileSync('art/ChargeWings.ttf',dir+'/冲锋飞翼体.ttf')
copyFileSync('art/charge-logo.webp',dir+'/大冲锋字标.webp')
globalThis.Path2D=class{constructor(d){this.d=d}}
const read=(file,code)=>import('data:text/javascript;base64,'+Buffer.from(readFileSync(file,'utf8')+'\n'+code).toString('base64'))
const {letters}=await read('src/aceType.js','export {letters}')
const {shapes,outlines}=await read('src/aceMarks.js','export {shapes,outlines}')
const glyphs=[...letters.keys(),...Object.keys(shapes)].join('')
const names=['战术地图','白天','夜间','生涯','音效','静音','布局','设置','占点','团队竞技','选中','职业','暂停','指令','战绩','切换','星芒','五角星']
const icons=Object.keys(outlines).map((key,i)=>{
 const file=dir+'/图标/'+String(i+1).padStart(2,'0')+'-'+names[i]+'.svg'
 const raw='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" width="96" height="96" fill="#162039"><title>'+names[i]+'</title><path fill-rule="evenodd" d="'+outlines[key].d+'"/></svg>'
 writeFileSync(file,raw)
 return '<span><b>'+String.fromCharCode(0xe000+i)+'</b>'+names[i]+'<small>U+'+(0xe000+i).toString(16).toUpperCase()+'</small></span>'
}).join('')
const embed=file=>readFileSync(file).toString('base64')
const html=`<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>大冲锋 · 飞翼字样</title>
<style>
@font-face{font-family:Wings;src:url("data:font/ttf;base64,${embed('art/ChargeWings.ttf')}") format("truetype")}
*{box-sizing:border-box}
body{margin:0;background:#162039;color:#fff3ce;font:16px/1.6 "PingFang SC","Microsoft YaHei",sans-serif}
main{max-width:1060px;margin:auto;padding:32px 5% 55px}
header,.tools{display:flex;gap:18px;align-items:center;justify-content:space-between;flex-wrap:wrap}
img{width:min(400px,100%)}h1,h2,b,button,.face{font:normal 34px/1.46 Wings,"PingFang SC",sans-serif}
h1{font-size:clamp(38px,6vw,66px);color:#ffc43b;margin:0}h2{margin:35px 0 0;font:700 21px/1.5 sans-serif}
small{color:#9dbdd2;display:block;letter-spacing:.08em;font-size:13px}p{margin:3px 0}
button{padding:6px 23px;border:2px solid #fff3ce;cursor:pointer;border-radius:35px;background:#284573;color:#fff3ce;font-size:24px}
button:hover,button:focus{background:#ffc43b;color:#162039}
.face{word-break:break-all;letter-spacing:.06em}
#sample{text-align:center;font-size:clamp(46px,7vw,88px);padding:.38em .1em;background:repeating-conic-gradient(from .1turn at 50% 200%,#214572 0deg 8deg,#265083 8deg 16deg);border-block:3px solid #fff3ce;margin:23px 0;text-shadow:0 5px #cf422a,2px 9px #162039;outline-offset:7px}
#warn{min-height:27px;color:#ffc43b;font-size:14px;margin-top:7px}
input{accent-color:#ffc43b;width:150px;vertical-align:middle}
.marks{display:grid;grid-template-columns:repeat(auto-fit,minmax(89px,1fr));gap:8px;margin-top:10px}
.marks span{font-size:13px;text-align:center;padding-bottom:12px}.marks b{display:block;color:#ffc43b;font-size:38px}
#colors{display:flex;flex-wrap:wrap;gap:12px}#colors i{font:700 15px/3.5 monospace;flex:1;text-align:center;min-width:125px;border:1px solid #fff3ce5e;border-radius:33px}
@media(max-width:650px){.face{font-size:25px}main{padding:18px}button{font-size:19px;padding:4px 14px}}
</style><main><header><img alt="大冲锋" src="data:image/webp;base64,${embed('art/charge-logo.webp')}"><div><h1>冲锋飞翼体</h1><small>CHARGE WINGS　 /　 REGULAR</small></div></header>
<div id="sample" contenteditable="plaintext-only" spellcheck="false" role="textbox" aria-label="飞翼体试字" class="face">开始战斗</div>
<div class="tools"><div><button>金色农场</button> <button>风车小镇</button> <button>潮汐船坞</button> <button>背包配装</button> <button>双车竞速</button> <button>据点爆破</button> <button>选择职业</button></div><label>字号　<input type="range" min="18" max="120" value="76"></label></div>
<p id="warn"></p>
<h2>展示字表</h2><p>用于标题、职业名称和赛场数字。点上方大字可以直接试写，字表之外的内容由系统字体补足。</p>
<div id="letters" class="face">${[...letters.keys()].join('')}</div>
<div class="face" style="color:#ffc43b">${Object.keys(shapes).join(' ')}</div>
<h2>场内图标</h2><div class="marks">${icons}</div>
<h2>配色</h2><div id="colors">${['#162039','#FFF3CE','#FFC43B','#E7472E','#26ABD6','#50DFBE'].map((col,i)=>'<i style="background:'+col+';color:'+(i===0?'#fff3ce':'#162039')+'">'+col+'</i>').join('')}</div></main>
<script>
const sample=document.querySelector('#sample')
const chars=new Set(${JSON.stringify(glyphs)})
function check(){
 const missing=[...new Set([...sample.innerText].filter(k=>k.trim()&&!chars.has(k)))].join(' ')
 document.querySelector('#warn').textContent=missing?'以下字形使用系统字体　'+missing:'当前文字全部使用冲锋飞翼体'
}
document.querySelector('input').oninput=e=>sample.style.fontSize=e.target.value+'px'
for(const b of document.querySelectorAll('button'))b.onclick=()=>{sample.innerText=b.textContent;check()}
sample.oninput=check;check()
</script></html>`
writeFileSync(dir+'/字样与图标.html',html)
execFileSync('python3',['-c',`import sys,zipfile,pathlib
root=pathlib.Path(sys.argv[1])
with zipfile.ZipFile(root.with_suffix('.zip'),'w',zipfile.ZIP_DEFLATED) as a:
 for item in root.rglob('*'):
  if item.is_file() and item.suffix in ('.ttf','.webp','.svg','.html'):a.write(item)
with zipfile.ZipFile(root.with_suffix('.zip')) as a:
 assert len(a.namelist())==21 and a.testzip() is None`,dir])
console.log('Charge Wings',letters.size,'Chinese glyphs,',Object.keys(outlines).length,'SVGs')
