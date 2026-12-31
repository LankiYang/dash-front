import {packCode,receiveCode,previewCode,describeKit} from './loadoutCode.js'
export function gearExchange(ui){
 const modal=document.createElement('dialog')
 modal.id='kitExchange';modal.setAttribute('aria-labelledby','kitTitle')
 modal.innerHTML=`<style>
 #kitExchange{background:radial-gradient(ellipse at top left,#355f8b,#112445 73%);border:3px solid #fce5a0;border-radius:29px 8px 29px 10px;box-shadow:0 0 0 5px #0c1b31,0 16px 48px #030915bb;color:#fff1d4;padding:clamp(12px,3.8vh,26px) clamp(15px,5vw,31px);width:min(93vw,592px);max-height:94dvh;overflow:auto;font-size:clamp(13px,3.7vh,16px);line-height:1.45;touch-action:pan-y}
 #kitExchange::backdrop{background:#020c21aa;backdrop-filter:blur(4px)}
 #kitExchange h2{margin:0 0 .43em;color:#ffcf56;font:clamp(21px,6vh,30px)/1.3 ChargeWings,"PingFang SC",sans-serif;text-shadow:0 3px #121b30}
 #kitExchange p{margin:.5em 0;font-weight:650}
 #kitExchange *{touch-action:pan-y}
 #kitExchange .codeLine{display:flex;align-items:center;gap:10px}
 #kitExchange input,#kitExchange button{font:inherit;border-radius:12px 5px 11px 7px;border:2px solid #83b6dd;color:#fff5d0;min-height:clamp(37px,10.4vh,51px);padding:3px 12px;background:#1d3556;font-weight:780}
 #kitExchange button{cursor:pointer;white-space:nowrap;box-shadow:0 3px #0d192e;background:linear-gradient(#426792,#203256);touch-action:manipulation}
 #kitExchange button:hover{border-color:#ffe991}
 #kitExchange input{user-select:text;-webkit-user-select:text;touch-action:auto;min-width:0;flex:1;font:850 clamp(17px,5.58vh,26px)/1.1 ui-monospace,monospace;color:#8bf5eb;letter-spacing:.14em;outline-offset:2px;background:#0b203d}
 #kitExchange button[aria-pressed="true"]{background:linear-gradient(#ffe38c,#ffb736);color:#172239;border-color:#fff4c0}
 #kitExchange #applyKit{flex:1;background:linear-gradient(#ff8140,#c92722);border-color:#ffe299}
 #kitExchange #applyKit:disabled{filter:grayscale(1);opacity:.52;cursor:default}
 #kitExchange #kitPeek{color:#8ef7dd;min-height:1.45em}
 #kitExchange #kitHint{color:#ffd573;font-size:.94em;margin:.28em 0 .95em}
 #kitExchange .kitTarget{margin:.72em 0}.kitTarget button{min-width:74px}#kitExchange #kitClose{min-width:23%}
 @media(max-height:440px){#kitExchange .kitTarget{position:absolute;top:0;right:20px}#kitExchange .kitTarget button{min-height:31px}}
 </style>
 <h2 id="kitTitle">配装分享</h2>
 <p>复制当前方案，或粘贴队友的配装码。</p>
 <div class="codeLine"><input id="kitKey" autocomplete="off" autocorrect="off" autocapitalize="characters" maxlength="22" spellcheck="false" aria-label="配装码"><button id="kitCopy">复制</button></div>
 <div class="codeLine kitTarget"><b>预览到</b><button id="kitA">方案 A</button><button id="kitB">方案 B</button></div>
 <p id="kitPeek" aria-live="polite"></p>
 <p id="kitHint" role="status"></p>
 <div class="codeLine"><button id="kitClose">取消</button><button id="applyKit">载入预览</button></div>`
 document.body.append(modal)
 const el=id=>modal.querySelector('#'+id)
 const input=el('kitKey'),hint=el('kitHint')
 let desk,target
 const close=()=>{if(modal.open)modal.close()}
 function update(){
  const a=receiveCode(ui.record,input.value)
  el('kitA').setAttribute('aria-pressed',String(!target))
  el('kitB').setAttribute('aria-pressed',String(!!target))
  el('kitPeek').textContent=a?describeKit(a):'请输入完整的 8 位配装码'
  hint.textContent=!a?'可省略中间的短横线。':a.skipped.length?'未解锁，将改用基础配置  ·  '+a.skipped.join('、'):'星级和库存保留本机记录。确认装备后才会保存。'
  el('applyKit').disabled=!a
  return a
 }
 el('kitCopy').onclick=async()=>{
  const value=input.value
  if(!value)return
  try{
   await navigator.clipboard.writeText(value)
   if(modal.open&&value===input.value)hint.textContent='已复制配装码。发给队友后，对方可以在背包中预览。'
  }catch{
   input.focus();input.select();input.setSelectionRange(0,value.length)
   hint.textContent='已选中配装码，请使用系统的复制功能。'
  }
 }
 el('kitClose').onclick=close
 el('kitA').onclick=()=>{target=0;update()}
 el('kitB').onclick=()=>{target=1;update()}
 input.oninput=update
 input.onfocus=()=>input.select()
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();el('applyKit').click()}}
 el('applyKit').onclick=()=>{
  const a=update()
  if(!a||ui.panel!=='desk'||desk!==ui.desk)return
  previewCode(desk,a,target);close()
 }
 function open(d){
  desk=d;target=d.box
  input.value=packCode(d.role,d.inventory[d.role][d.box],d.inserts[d.role][d.box])
  update();modal.showModal();el('kitCopy').focus({preventScroll:true})
 }
 return {open,active:()=>modal.open,sync(){if(modal.open&&(ui.panel!=='desk'||ui.desk!==desk))close()}}
}
