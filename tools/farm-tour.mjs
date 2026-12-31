// Continuous video from an ordinary one-round casual room. The driver only
// uses menu actions, an analogue stick and mouse-look. No actor repositioning,
// edits to health/ammo or changes to objective timers are performed.
export const seconds=23
export const chapters=[
 [0,'作战房间','金色农场  /  双车竞速  /  一回合  /  休闲'],
 [2.1,'战术地图','按 G 或点小地图。青色虚线通往红车，点「路线」能改去拦截'],
 [4.9,'复活车','朝车门前进，出车后左转，沿青色箭头走'],
 [8.3,'前往红车','穿过屋后的窄道，沿田埂向铁轨靠近'],
 [12.2,'护送范围','进入红车周围的光圈，注意上方的护送人数和进度'],
 [16.1,'协同推进','靠近货车能补充生命和弹药。最多三人加速，敌人进圈会拦车'],
 [19.2,'清除拦截','瞄准敌人脚下开火。清走护送圈内的对手，货车才能继续走']
]
export function setTour({chapters,seconds,fps}){
 const {game,p,ui,s,render,choose}=lab
 const main=document.getElementById('view'),hud=document.getElementById('screen')
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false})
 canvas.width=1280;canvas.height=720
 const clamp=(value,low,high)=>Math.min(high,Math.max(low,value))
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const act=(...ids)=>{for(const key of ids)choose(key,true)}
 const dist=a=>Math.hypot(a.x-p.x,a.z-p.z)
 let entered=false
 performance.now=()=>window.playTime*1000
 function slate(idx,i){
  const [at,title,detail]=chapters[idx]
  const t=i/fps-at
  c.fillStyle='#0b1c32';c.fillRect(0,640,1280,80)
  const band=c.createLinearGradient(0,0,415,0)
  band.addColorStop(0,'#21546e');band.addColorStop(1,'#0b1c32')
  c.fillStyle=band;c.fillRect(0,640,415,80)
  c.fillStyle='#415977';c.fillRect(0,640,1280,3)
  c.fillStyle='#78efcf';c.fillRect(0,640,1280*(i+1)/(seconds*fps),3)
  c.fillStyle='#eb4d2d';c.fill(new Path2D('M0 652H94L78 706H0Z'))
  c.textBaseline='middle'
  c.fillStyle='#fff4de';c.font='27px ChargeWings,sans-serif';c.fillText(String(idx+1).padStart(2,'0'),19,680)
  c.fillStyle='#ffce53';c.font='28px ChargeWings,sans-serif';c.fillText(title,111,680)
  c.fillStyle='#7691ad';c.fillRect(249,664,2,32)
  c.save();c.globalAlpha=clamp(t*6+.15,0,1);c.translate(16*Math.exp(-11*t),0)
  c.fillStyle='#fff7d9';c.font='730 23px "PingFang SC",sans-serif';c.fillText(detail,280,680,756);c.restore()
  c.fillStyle='#91e8db';c.font='700 16px "PingFang SC",sans-serif'
  c.fillText('连续实机  ·  脚本操作',1095,680)
  if(i<9||i/fps>seconds-.35){
   c.fillStyle='rgba(2,13,29,'+Math.max(0,1-i/9,1-(seconds-i/fps)/.35)+')'
   c.fillRect(0,0,1280,720)
  }
 }
 window.playFrame=(i,show=true)=>{
  const time=i/fps
  const index=chapters.findLastIndex(a=>a[0]<=time+1e-8)
  window.playTime=time
  if(!i)act('desk-room','rule-push','limit-1','diff-0')
  if(i===63)act('room-go','atlas')
  if(i===88)act('aerial')
  if(i===147)act('back')
  if(index>=2)for(let j=0;j<3;j++){
   window.playTime=(i+j/3)/fps
   const a={forward:0,right:0},q=s.carts[0],range=dist(q)
   const route=game.guide(0)
   const point=range<4.1?q:route?.aim??q
   const foe=time>=19.2?s.fighters.filter(b=>b.team===1&&!b.dead&&dist(b)<11&&game.visible(p,b)).sort((a,b)=>dist(a)-dist(b))[0]:null
   const focus=foe??(range<7.4?q:point)
   const angle=Math.atan2(p.x-point.x,p.z-point.z)
   const look=Math.atan2(p.x-focus.x,p.z-focus.z)
   const y=foe?Math.atan2(foe.y-p.y-1.34,dist(foe)):range<7.4?Math.atan2(q.y-p.y-.62,Math.max(2,range)):-.115
   if(s.elapsed>.36){
    p.yaw+=clamp(wrap(look-p.yaw)*.064,-.036,.036)
    p.pitch+=clamp((y-p.pitch)*.055,-.012,.012)
    const speed=range<4.1?clamp((range-2.02)*1.2,0,.88):.964
    a.fire=!!foe&&Math.abs(wrap(look-p.yaw))<.095&&Math.abs(y-p.pitch)<.12
    a.forward=speed*Math.cos(angle-p.yaw)
    a.right=-speed*Math.sin(angle-p.yaw)
   }
   game.tick(1/90,a,[.66,1,1.32][ui.level])
   if(q.withPlayer)entered=true
  }
  if(i===fps*seconds-1){
   if(!entered||p.pushTime<3||s.round!==1||!s.carts[0].progress||p.deaths)throw Error('Escort failed '+[p.x,p.z,p.pushTime,p.deaths])
   if(Math.abs(s.elapsed-(seconds-4.9))>.012)throw Error('Unexpected game time '+s.elapsed)
  }
  if(!show)return ''
  render(1/fps)
  c.drawImage(main,0,0,1280,640);c.drawImage(hud,0,0,1280,640)
  slate(index,i)
  return canvas.toDataURL('image/jpeg',.945).split(',')[1]
 }
}
