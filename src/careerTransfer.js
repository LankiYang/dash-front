import {rank} from './record.js'
import {saveCareer,parseCareer,previousCareer,replaceCareer,maxBytes} from './careerFile.js'

export function careerTransfer(ui,s,refresh){
 const dialog=document.createElement('dialog')
 dialog.id='careerTransfer'
 dialog.setAttribute('aria-labelledby','transferTitle')
 dialog.innerHTML=`
 <style>
 #careerTransfer{box-sizing:border-box;color:#fff7da;background:linear-gradient(125deg,#264e73 0,#182d4b 58%,#12213b);border:3px solid #ffe2a4;border-radius:28px 8px;box-shadow:0 0 0 5px #10192e,0 15px 38px #06121c80;width:min(660px,94vw);max-width:94vw;max-height:93dvh;padding:clamp(12px,3.8vh,30px);font-size:clamp(13px,3.35vh,17px);font-weight:650;overflow:auto}
 #careerTransfer::backdrop{background:#040c1dc4;backdrop-filter:blur(4px)}
 #careerTransfer,#careerTransfer *{touch-action:pan-y}
 #careerTransfer h2{font:clamp(22px,6.3vh,32px)/1.1 ChargeWings,"PingFang SC",sans-serif;margin:0;color:#ffce58;text-shadow:1px 3px 0 #071730}
 #careerTransfer header,#careerTransfer footer,#careerTransfer nav{display:flex;align-items:center;gap:.62em}
 #careerTransfer header{justify-content:space-between}
 #careerTransfer nav{margin:.81em 0}
 #careerTransfer nav button{flex:1}
 #careerTransfer p{margin:.64em 0;line-height:1.46;color:#b3d0e7}
 #careerTransfer .transferRow{display:grid;grid-template-columns:1.36fr repeat(5,1fr);text-align:center;align-items:center;padding:.57em .45em;background:#0c2039;border-radius:.7em .26em;border-left:4px solid #71e5da;margin:.2em 0}
 #careerTransfer .legend{background:none;color:#9bd7eb;font-size:.94em;padding-block:.15em;border-color:transparent}
 #careerTransfer .transferRow b{color:#7cecdc}
 #careerTransfer #incoming{border-color:#ffcd57}
 #careerTransfer #incoming b,#careerTransfer #transferInfo{color:#ffda86}
 #careerTransfer button{cursor:pointer;border-radius:11px 5px;border:2px solid #96bcdc;background:linear-gradient(#43698d,#213858);color:#fff6d8;min-height:2.76em;padding:.27em 1em;box-shadow:0 3px #0a1527;font:inherit;touch-action:manipulation}
 #careerTransfer button:disabled{opacity:.42;cursor:default}
 #careerTransfer button:enabled:hover{border-color:#fff4bf;filter:brightness(1.12)}
 #careerTransfer #transferChoose{background:linear-gradient(#ffe790,#f6a523);border-color:#fff3c1;color:#17243b}
 #careerTransfer #transferApply{background:linear-gradient(#ec642e,#ad2723);border-color:#ffcf63;flex:1}
 #careerTransfer #transferInfo{min-height:2.6em;line-height:1.35}
 #careerTransfer [hidden]{display:none}
 @media(max-width:510px){#careerTransfer nav{gap:.35em}#careerTransfer button{padding:.3em .45em}#careerTransfer .transferRow{padding-inline:0;font-size:12px}}
 @media(max-height:415px){#careerTransfer{padding:10px 18px}#careerTransfer p,#careerTransfer nav{margin:.48em 0}#careerTransfer .transferRow:not(.legend){padding-block:.4em}}
 </style>
 <header><h2 id="transferTitle">生涯存档</h2><button id="transferBack">返回战报</button></header>
 <p>包含 14 套已保存方案、强化、库存、任务和战报。音乐、操作布局和未确认的改动不随存档导出。</p>
 <nav><button id="transferSave">导出当前存档</button><button id="transferChoose">选择存档文件</button><button id="transferLast">查看上一份</button></nav>
 <input hidden type="file" id="transferInput" accept=".json,application/json">
 <div class="transferRow legend"><span>进度</span><span>等级</span><span>场次</span><span>总星级</span><span>零件</span><span>补给券</span></div>
 <div class="transferRow" id="presentSave"></div>
 <div class="transferRow" id="incoming" hidden></div>
 <p id="transferInfo" role="status"></p>
 <footer hidden><button id="transferCancel">取消</button><button id="transferApply">确认替换本机进度</button></footer>`
 document.body.append(dialog)
 const el=id=>dialog.querySelector('#'+id)
 const info=el('transferInfo'),input=el('transferInput'),next=el('incoming'),footer=dialog.querySelector('footer')
 const canUse=()=>ui.mode==='ready'&&ui.panel==='desk'&&ui.desk.tab==='report'
 let pending=null,serial=0
 function row(panel,caption,r){
  panel.replaceChildren(...[caption,rank(r).level,r.matches,r.stars.reduce((n,i)=>n+i,0),r.parts,r.tokens].map((value,i)=>{
   const child=document.createElement(i?'span':'b')
   child.textContent=String(value);return child
  }))
 }
 function reset(text='换设备时，请先导出 JSON 文件。选择另一份存档可预览，确认后才会替换当前进度。'){
  ++serial;pending=null
  row(el('presentSave'),'本机',ui.record)
  el('transferLast').disabled=!previousCareer()
  next.hidden=footer.hidden=true;info.textContent=text
 }
 function preview(file,old){
  if(!file)return reset('无法读取这份存档。请选择从生涯页面导出的完整 JSON 文件。')
  serial++;pending=file
  row(next,old?'上一份':'文件',file.record)
  next.hidden=footer.hidden=false
  el('transferCancel').focus({preventScroll:true})
  info.textContent='导出时间 '+new Date(file.time).toLocaleString('zh-CN',{hour12:false})+'。未确认的改动会丢失。原进度可从「查看上一份」找回。'
 }
 el('transferSave').onclick=()=>{
  const text=saveCareer(ui.record,s.lockers)
  if(!parseCareer(text))return reset('当前数据不完整，无法导出。')
  const link=document.createElement('a')
  link.download='大冲锋-生涯-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.json'
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
  link.href=url;dialog.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
  reset('已请求导出，请在浏览器的下载记录里确认文件已保存。')
 }
 el('transferChoose').onclick=()=>{input.value='';input.click()}
 el('transferLast').onclick=()=>preview(previousCareer(),true)
 input.onchange=async()=>{
  const f=input.files[0];if(!f)return
  reset('正在读取…')
  const id=serial
  try{
   const file=f.size<=maxBytes&&parseCareer(await f.text())
   if(serial===id&&dialog.open)preview(file,false)
  }catch{if(serial===id)reset('无法读取文件，请重新选择。')}
 }
 el('transferApply').onclick=()=>{
  if(!pending||!canUse())return
  let restored
  try{restored=replaceCareer(ui.record,s.lockers,pending)}
  catch{return reset('未能保存。请检查浏览器是否允许本地存储，以及是否还有可用空间。')}
  Object.assign(ui.record,restored.record)
  ui.volatile=false
  s.lockers=restored.armory
  refresh()
  reset('已载入存档。可点「查看上一份」比对替换前的进度。')
 }
 el('transferCancel').onclick=()=>reset()
 el('transferBack').onclick=()=>dialog.close()
 dialog.onclose=()=>{serial++;pending=null;input.value=''}
 return {
  open(){if(canUse()){reset();dialog.showModal()}},
  active:()=>dialog.open,
  sync(){if(dialog.open&&!canUse())dialog.close()}
 }
}
