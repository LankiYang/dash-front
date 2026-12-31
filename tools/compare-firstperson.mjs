import {readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const groups=[
 ['rocket','火箭筒','持炮 idle','后坐 kick','取出弹盘 reload-45','合盖回握 reload-90'],
 ['spas','SPAS 霰弹枪','平托 idle','抽拉护木 pump','装填 reload-45','瞄准 aim'],
 ['axe','消防斧','握斧 idle','轻击命中点 light-contact','重击命中点 heavy-contact','重击收势 heavy-follow'],
 ['rotary','重机枪','持枪 idle','预热 preheat','开火 kick','弹鼓装填 reload-45'],
 ['rifle','突击步枪','持枪 idle','瞄准 aim','取弹匣 reload-45','回握 reload-90'],
 ['medic','医疗弩枪','持弩 idle','发射 kick','回弦 recover','装填 reload-45']
]
const root='.review/fp/'
const list=tag=>JSON.parse(readFileSync(root+tag+'/frames.json')).records
const baseline=process.env.DCF_BASELINE||'baseline'
const old=list(baseline),now=list('current')
const data=groups.map(([id,title,...steps])=>({title,steps:steps.map(s=>{
 const [label,pose]=s.split(' '),file=id+'-'+pose+'.jpg',index=now.findIndex(r=>r.file===file&&r.size==='1280x576')
 assert(index>=0&&old[index].ticks===now[index].ticks&&old[index].file===file)
 return {label,tick:now[index].ticks,frames:[baseline,'current'].map(k=>'data:image/jpeg;base64,'+readFileSync(root+k+'/1280x576/'+file).toString('base64'))}
})}))
const file='第一人称动作对比.html'
writeFileSync(file,`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>大冲锋 · 第一人称动作对比</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0a1520;color:#f3f5f8;font-family:system-ui,sans-serif}main{width:min(1280px,94vw);margin:0 auto;padding:24px 0 20px}
h1{font-size:clamp(21px,3vw,31px);margin:0}header,nav,.switch,footer{display:flex;align-items:center;flex-wrap:wrap;gap:9px}
header,footer{justify-content:space-between}header{border-bottom:1px solid #40515e;padding-bottom:15px}
small{color:#ffcc78;font-weight:700;letter-spacing:2px}p{font-size:14px;color:#b9ccdf;margin:0;line-height:1.6}
button{font:inherit;font-weight:600;font-size:15px;cursor:pointer;color:#c9dbe8;background:#182938;border:1px solid #344858;padding:9px 16px;border-radius:6px}button:hover{border-color:#f8bb62}button[aria-pressed=true]{background:#ffbe63;border-color:#ffbe63;color:#192330}
nav{margin:18px 0 9px}#steps{margin:0 0 13px}#steps button{border:0;background:none;font-size:14px;padding:6px 12px;color:#abc0d1}
#steps button[aria-pressed=true]{background:#193d4b;color:#9deadd}
figure{--cut:48%;position:relative;margin:0;aspect-ratio:20/9;overflow:hidden;border-radius:8px;background:#152939;isolation:isolate}
img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}#prev{clip-path:inset(0 calc(100% - var(--cut)) 0 0)}
#bar{position:absolute;left:var(--cut);width:2px;inset-block:0;background:#fff;filter:drop-shadow(0 2px 2px #123)}#bar:before{content:'↔';display:grid;place-items:center;position:absolute;left:-19px;top:16%;width:40px;height:40px;background:#ffc36e;color:#172736;border-radius:100%;font-size:22px;font-weight:800}
input{cursor:ew-resize;position:absolute;inset:0;opacity:0;margin:0;width:100%;height:100%;touch-action:none}
figure:focus-within{outline:2px solid #fec171}footer{margin-top:13px}footer button{font-size:14px;padding:8px 13px}b{color:#ffca7a}
@media(max-width:700px){main{padding-top:14px}header{padding-bottom:10px}button{padding:6px 10px;font-size:13px}nav{gap:5px;margin-top:10px}#steps button,footer button{font-size:12px;padding:5px 9px}p{font-size:12px}#bar:before{width:26px;height:26px;left:-12px;font-size:15px}footer{gap:10px}}
</style><main><header><h1>第一人称动作对比</h1><small>大冲锋　/　小镇战场</small><p>两版试玩使用相同的操作和取帧时间。拖动分界线检查握姿与动作。</p></header>
<nav id="weapons" aria-label="武器"></nav><nav id="steps" aria-label="动作"></nav>
<figure><img id="next" alt="新版实机画面"><img id="prev" alt="旧版实机画面"><div id="bar"></div><input id="cut" aria-label="调整两版的分界线" type="range" value="48" min="0" max="100" step=".1"></figure>
<footer><div class="switch"><button data-n="100">只看旧版</button><button data-n="48">左右对比</button><button data-n="0">只看新版</button></div><p id="desc"></p><p>左侧为旧版试玩　/　<b>右侧为新版试玩</b></p></footer></main>
<script>
const groups=${JSON.stringify(data)},el=id=>document.getElementById(id),range=el('cut')
let weapon=3,frame=0
function slide(v){
 range.value=v
 document.querySelector('figure').style.setProperty('--cut',v+'%')
 el('bar').hidden=v==0||v==100
 document.querySelectorAll('[data-n]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.n==v))
}
function menu(id,labels,active,cb){
 const target=el(id);target.replaceChildren()
 labels.forEach((name,i)=>{
  const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',i===active)
  b.onclick=()=>{cb(i);show();el(id).children[i].focus({preventScroll:true})}
  target.append(b)
 })
}
function show(){
 const group=groups[weapon],pose=group.steps[frame]
 menu('weapons',groups.map(g=>g.title),weapon,i=>{weapon=i;frame=0})
 menu('steps',group.steps.map(p=>p.label),frame,i=>{frame=i})
 el('desc').textContent=group.title+'　/　'+pose.label+'　·　1280 × 576'
 el('prev').src=pose.frames[0];el('next').src=pose.frames[1]
}
range.oninput=()=>slide(range.value)
document.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>slide(b.dataset.n))
show();slide(48)
</script></html>`)
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1350,height:895},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(file).href)
 for(const b of await p.locator('#weapons button').all()){
  await b.click()
  for(const s of await p.locator('#steps button').all()){
   await s.click()
   const sizes=await p.locator('img').evaluateAll(async imgs=>{await Promise.all(imgs.map(i=>i.decode()));return imgs.map(i=>i.naturalWidth)})
   assert.deepEqual(sizes,[1280,1280])
  }
 }
 await p.locator('#weapons button').nth(3).click()
 await p.locator('input').focus();await p.keyboard.press('ArrowRight')
 assert.equal(await p.locator('#cut').inputValue(),'48.1')
 for(const b of await p.locator('[data-n]').all()){
  await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true')
 }
 await p.locator('[data-n="48"]').click()
 await p.screenshot({path:'qa/第一人称动作对比.png'})
 for(const width of [320,390,800,1280]){await p.setViewportSize({width,height:780});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
 assert.deepEqual(errors,[])
 console.log('24 matching poses, 48 local images, 4 viewport widths, keyboard and toggle controls passed.')
}finally{await browser.close()}
