import {arenas,modes} from './rules.js'
import {roles} from './loadout.js'
import cards from '../art/portraits.json'
import town from '../art/card-town.jpg'
import dock from '../art/card-dock.jpg'
import farm from '../art/card-farm.jpg'
import mesa from '../art/card-mesa.jpg'

const images={town,farm,dock,mesa}
export const openTargets=mode=>mode==='zone'?[40,80,120]:[10,25,50]
export function partyBoard(ui,s,action){
 const root=document.createElement('section')
 root.id='party'
 root.innerHTML=`<style>
 #party[hidden]{display:none}#party{position:fixed;inset:0;z-index:7;background:#07122cc2;font:700 18px "PingFang SC","Microsoft YaHei",sans-serif;color:#fff3d0;letter-spacing:.025em}
 #party *{box-sizing:border-box}#party .panel{position:absolute;width:1196px;height:533px;left:50%;top:50%;margin:-266px 0 0 -598px;transform-origin:center;border:4px solid #ffe7a6;border-radius:58px 17px 52px 22px;box-shadow:0 0 0 7px #0c1628,0 14px 0 6px #060e28a0;background:radial-gradient(ellipse at 58% -12%,#456898,#14294b 68%),#1e3053;padding:23px 28px}
 #party header,#party footer,#party .sides,#party .row,#party .tools{display:flex;align-items:center;gap:15px}#party header{height:48px}
 #party h1{position:relative;margin:-16px 26px 0 -10px;transform:rotate(-2deg);font:32px/1.05 ChargeWings, "PingFang SC",sans-serif;letter-spacing:.1em;text-shadow:0 3px #172240;color:#fff5d7;background:linear-gradient(#ff7942,#d52f26);padding:10px 45px 15px;clip-path:polygon(0 5%,98% 0,93% 50%,100% 97%,0 97%,6% 48%)}
 #party small{font:650 15px "PingFang SC",sans-serif;color:#9dd0e8}
 #party button,#party select,#party input{appearance:none;background:#163153;color:#fff2cb;border:2px solid #79a2c5;font:780 18px "PingFang SC","Microsoft YaHei",sans-serif;border-radius:13px 5px 12px 6px;height:43px;padding:0 14px;outline-offset:3px}
 #party input{user-select:text;touch-action:auto;cursor:text;width:186px}
 #party button,#party select{cursor:pointer;min-width:102px;background:linear-gradient(#426588,#213460);box-shadow:0 3px 0 #081427}
 #party select{background-color:#192e50;text-align:center;min-width:77px}#party option{background:#122344;color:#fff0ce}
 #party button:hover:not(:disabled),#party select:hover:not(:disabled){border-color:#ffe58f;filter:brightness(1.24)}
 #party button:disabled{cursor:default;opacity:.52}#party select:disabled{color:#fff;background:#12223b;opacity:1;border-color:#304e7a}
 #party .push{margin-left:auto}#party .highlight{background:linear-gradient(#ffe990,#ffbe35);border-color:#fff0c3;color:#14213b;font-weight:900}
 #party .sides{margin-top:19px;display:grid;grid-template-columns:337px 1fr 337px;gap:17px}
 #party .team{border:2px solid #6280a2;background:#0f213c;border-radius:20px 7px 17px 6px;padding:8px;height:331px;overflow:hidden}
 #party h2{margin:0 0 5px;background:linear-gradient(105deg,#a32b2a,#f35b37);padding:6px 18px;clip-path:polygon(0 0,98% 0,95% 50%,100% 100%,0 100%);font:21px/1.2 ChargeWings, "PingFang SC",sans-serif;color:#fff7cf}
 #party .cool h2{background:linear-gradient(105deg,#136095,#189fd1)}
 #party .row{position:relative;height:51px;padding:4px 7px;gap:11px;margin-bottom:2px;border-radius:9px;background:#1f3555;font-size:16px}
 #party .row.empty{color:#849db8;font-size:15px;justify-content:center;background:#172b49}
 #party .me{box-shadow:inset 0 0 0 2px #ffcc55;background:#284c66}
 #party .face{border-radius:50%;border:2px solid #f5d798;background-color:#1a2847;background-size:173% auto;background-position:50% 7%;flex:0 0 43px;height:43px}
 #party .who{width:149px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #party .ok{color:#66ffd4;margin-left:auto;font-size:15px}#party .gold{color:#ffcb57}
 #party .center{height:331px}
 #party .photo{border-radius:19px 7px;border:2px solid #9fc1d2;position:relative;background-position:center 41%;background-size:cover;height:194px;overflow:hidden}
 #party .photo span{display:block;background:linear-gradient(transparent,#0b112aba 65%,#0b112a);padding:35px 19px 11px;position:absolute;bottom:0;left:0;right:0;font-size:25px;font-weight:900}
 #party .tools{justify-content:space-between;margin-top:11px;gap:9px}
 #party .tools select{flex:1;padding:0 5px}
 #party footer{margin-top:16px;height:60px;gap:16px;border-top:1px solid #7397ab;padding-top:13px}
 #party #goLan{width:187px;color:#fff6d6;background:linear-gradient(#ff8142,#d42922);height:51px;border:3px solid #ffebaf;font-size:22px;font-weight:950}
 #party #notice{font-size:16px;line-height:24px;flex:1;color:#80f2d0;max-width:630px}
 #party .photo span,#party #pickKit,#party #switchTeam,#party #goLan,#party #leaveRoom,#party #setName{font-family:ChargeWings,"PingFang SC","Microsoft YaHei",sans-serif;font-weight:400;letter-spacing:.055em}
 #party .photo span{padding-bottom:15px}#party #goLan{font-size:24px}
 #party .local{padding:9px 5px;color:#ffe393}#party #roomTitle{max-width:324px}
 @media(orientation:portrait){#party:after{content:"请横屏加入房间";display:grid;place-items:center;background:#112644;position:absolute;inset:0;font-size:6vw}}
 </style>
 <div class="panel">
  <header><h1>同网房间</h1><span id="roomTitle">同一 Wi-Fi · 最多十人</span>
  <small class="push">昵称</small><input id="nickname" aria-label="昵称" placeholder="输入昵称" maxlength="8" autocomplete="off" spellcheck="false">
  <button id="setName">更新</button><button id="leaveRoom">离开房间</button></header>
  <div class="sides">
   <div class="team" id="reds"></div>
   <div class="center">
    <div class="photo"><span id="mapLabel"></span></div>
    <div class="tools"><select id="court" aria-label="地图"></select><select id="rule" aria-label="规则"></select><select id="period" aria-label="环境"><option value="day">白天</option><option value="night">夜间</option></select></div>
    <div class="tools"><label for="target">目标</label><select id="target"></select><button id="switchTeam">换队</button><button class="highlight" id="pickKit">职业配装</button></div>
    <small class="local" id="ownKit"></small>
   </div>
   <div class="team cool" id="blues"></div>
  </div>
  <footer><div id="notice" role="status">输入昵称，点加入房间。首位加入者可以选择地图和规则。</div><small id="latency"></small><button id="goLan">加入房间</button></footer>
 </div>`
 document.body.appendChild(root)
 const q=id=>root.querySelector('#'+id)
 const resize=()=>root.querySelector('.panel').style.transform='scale('+Math.min(innerWidth/1252,innerHeight/582)+')'
 addEventListener('resize',resize);resize()
 const put=(tag,text,css)=>{const a=document.createElement(tag);a.className=css||'';a.textContent=text;return a}
 function options(node,items){
  node.replaceChildren(...items.map(([v,t])=>new Option(t,String(v))))
 }
 options(q('court'),Object.entries(arenas).map(([id,o])=>[id,o.name]))
 options(q('rule'),['tdm','knife','zone'].map(id=>[id,modes[id].name]))
 const config=()=>({map:q('court').value,mode:q('rule').value,night:q('period').value==='night',goal:Number(q('target').value)})
 let view='',button='join',tip='',ttl=0,lastMode=''
 const tell=t=>{tip=t;ttl=Date.now()+3700;q('notice').textContent=t}
 function paint(snapshot,id,latency){
  const data=snapshot||{members:[],phase:'room',cfg:{map:'town',mode:'tdm',night:false,goal:10}}
  const self=data.members.find(a=>a.id===id)
  const host=!!self&&data.host===id,post=data.phase==='result'
  const rowKey=JSON.stringify([data.phase,data.cfg,host,id,data.members.map(a=>[a.id,a.name,a.team,a.role,a.ready])])
  if(view!==rowKey){
   view=rowKey
   const cfg=data.cfg
   for(const [i,side] of ['reds','blues'].entries()){
    const rows=data.members.filter(p=>p.team===i),group=q(side)
    group.replaceChildren(put('h2',(i?'蓝队':'红队')+'      '+rows.length+' / 5'))
    for(const p of rows){
     const line=put('div','',p.id===id?'row me':'row')
     const icon=put('div','','face')
     icon.style.backgroundImage='url('+cards[p.role]+')'
     const who=put('div','','who')
     who.append(put('div',p.name+(id===p.id?' · 我':'')),put('small',roles[p.role]))
     const status=p.id===data.host?'★ 房主':p.ready?'已准备':'等待中'
     line.append(icon,who,put('span',status,p.id===data.host?'ok gold':p.ready?'ok':''))
     group.append(line)
    }
    for(let j=rows.length;j<5;j++)group.append(put('div','＋    空位','row empty'))
   }
   if(cfg.mode!==lastMode){
    options(q('target'),openTargets(cfg.mode).map(n=>[n,n+(cfg.mode==='zone'?' 分':' 击败')]))
    lastMode=cfg.mode
   }
   q('court').value=cfg.map;q('period').value=cfg.night?'night':'day'
   q('rule').value=cfg.mode;q('target').value=cfg.goal
   q('mapLabel').textContent=arenas[cfg.map].name+'  ·  '+modes[cfg.mode].name
   root.querySelector('.photo').style.backgroundImage=(cfg.night?'linear-gradient(#24469677,#11235688),':'')+'url('+images[cfg.map]+')'
   if(self&&document.activeElement!==q('nickname'))q('nickname').value=self.name
   q('roomTitle').textContent=self?(self.team?'蓝队':'红队')+'   ·   '+(host?'你是房主':'已连接'):'同一 Wi-Fi  ·  最多十人'
   for(const sel of root.querySelectorAll('select'))sel.disabled=!host||post
   for(const elem of ['leaveRoom','setName','switchTeam'])q(elem).disabled=!self||post&&elem!=='leaveRoom'
   q('pickKit').disabled=post
   button=!self?'join':post?'reset':host?'start':'ready'
   q('goLan').textContent=!self?'加入房间':post?host?'返回备战':'等待房主':host?'开始战斗':self.ready?'取消准备':'准备'
   q('goLan').disabled=post&&!host
  }
  q('ownKit').textContent='已选  '+roles[s.nextClass]+'   ·   '+(s.lockers[s.nextClass].active?'方案 B':'方案 A')
  q('latency').textContent=self?latency+' ms  ·  '+data.members.length+' 人在线':'本地友谊赛'
  q('notice').textContent=Date.now()<ttl?tip:!self?'输入昵称，点加入房间。首位加入者可以选择地图和规则。':post?'本局结束，房主可返回备战。':host?'双方各至少一人，全员准备后开局。改变地图或规则会重置准备。':'可以换队和调整配装。准备后等待房主开局。'
 }
 for(const select of root.querySelectorAll('select'))select.onchange=()=>{
  const cfg=config()
  if(select.id==='rule')cfg.goal=openTargets(cfg.mode)[0]
  action('configure',cfg)
 }
 q('goLan').onclick=()=>action(button)
 q('pickKit').onclick=()=>action('kit')
 q('setName').onclick=()=>action('profile')
 q('switchTeam').onclick=()=>action('team')
 q('leaveRoom').onclick=()=>action('leave')
 q('nickname').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();action(button==='join'?'join':'profile')}}
 const show=flag=>{root.hidden=!flag;if(flag){view='';resize()}else q('nickname').blur()}
 paint(null,null,0)
 return {paint,tell,show,active:()=>!root.hidden,nickname:()=>q('nickname').value.trim()}
}
