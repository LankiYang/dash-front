// Six 5 s recorded segments. Use actual collision and weapon inputs in an empty
// local round, so no bot interrupts the walk between author-defined checkpoints.
export function townTour(){
 const {game,s,p,ui,go,choose,render}=window.lab
 const out=document.createElement('canvas'),c=out.getContext('2d')
 out.width=1280;out.height=576
 const main=document.querySelector('#view'),hud=document.querySelector('#screen')
 const parts=[
  ['基地车','侧门入口   /   弹药与生命补给',[7.52,28,-1.67,-.137],[[12.6,28.24],[12.6,26.35],[12.6,23.3],[4.65,23.3]]],
  ['白天 · 主街','标准火箭筒   /   飞行与触爆',[.15,23.97,.015,.066],[[.14,18.14],[.28,14.75]]],
  ['外楼梯','登上二楼   /   俯瞰喷泉',[-4.3,12.38,0,.22],[[-4.3,8.6],[-4.3,4.8]]],
  ['二楼连廊','走过血包   /   从后梯进入侧巷',[-4.3,4.8,1.57,-.068],[[-12.65,4.8],[-12.65,12.38],[-15.2,12.38],[-15.2,8.4]]],
  ['夜间 · 喷泉','月光与街灯   /   占领喷泉',[1.03,11.66,.087,.129],[[1.31,7],[2.48,3.3],[2.54,-1.16]]],
  ['夜间 · 遥控型','暴怒战将   /   附着与成组引爆',[-.03,17.08,.15,-.13],[[-.16,14.39]]]
 ]
 ui.clean=true
 let index=0
 window.playFrame=i=>{
  const k=Math.floor(i/150),f=i%150,t=f/30
  const [title,sub,[x,z,yaw,pitch],points]=parts[k]
  if(!f){
   window.playTime=i/30
   go(false);s.nextLauncher=+(k===5)
   game.start(k===4?'zone':'tdm')
   if(k===4)choose('lighting')
   for(const a of s.fighters.slice(1))a.dead=999
   Object.assign(p,{x,z,y:k===3?2.913:0,yaw,pitch,hp:k===0?145:k===3?133:235})
   if(!k)p.backup[0]=6
   s.elapsed=8;index=0
  }
  for(let j=0;j<3;j++){
   window.playTime=(i+j/3)/30
   const pt=points[index]
   let dx=pt?pt[0]-p.x:0,dz=pt?pt[1]-p.z:0,len=Math.hypot(dx,dz)
   if(pt&&len<.095)index++
   const a=(v,w)=>Math.atan2(Math.sin(v-w),Math.cos(v-w))
   let turn=yaw,angle=pitch
   if(!k){turn=p.x<11.03&&index===0?-1.54:p.z>25.1?.07:1.51;angle=p.z>27.45?-.21:-.018}
   if(k===1){turn=t<1.35?.03:t<2.15?.22:t<3.24?-.31:.09;angle=t<.93?.083:t<2.8?-.172:-.089}
   if(k===2){turn=t<2.45?.01:-.756;angle=t<1.53?.194:t<2.43?.002:-.418}
   if(k===3){turn=p.x>-10.9?1.57:p.x< -13.35?.01:p.z>10.39?1.54:3.135;angle=p.x>-10.9?-.112:p.z<10.39&&p.x>-13?-.396:.012}
   if(k===4){turn=Math.atan2(p.x,p.z);angle=t<1?.129:-.076}
   if(k===5){turn=t<1?.19:t<1.89?.11:t<2.8?-.09:0;angle=-.179}
   p.yaw+=Math.max(-.043,Math.min(.043,a(turn,p.yaw)*.052))
   p.pitch+=(angle-p.pitch)*.055
   const rate=[.78,.46,.65,.951,.59,.36][k]
   const speed=(t<(k===0?.54:.18)?0:rate)/Math.max(.54,len)
   const forward=-(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))*speed
   const right=(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))*speed
   const fire=j===0&&((k===1&&[44,75,106].includes(f))||(k===5&&[18,46,74].includes(f)))
   if(k===5&&f===108&&!j){
    const stuck=s.shots.filter(q=>q.remote&&q.stuck).length
    console.log('Before remote detonation:',stuck)
    if(stuck!==3)throw Error('Missing remote charges')
    game.fire(true)
   }
   for(const a of s.fighters.slice(1))a.dead=2
   game.tick(1/90,{forward,right,fire})
  }
  render(1/30)
  c.drawImage(main,0,0);c.drawImage(hud,0,0)
  c.fillStyle='rgba(7,23,40,.88)';c.beginPath();c.roundRect(206,14,300,79,9);c.fill()
  c.fillStyle='#ffd189';c.font='bold 18px system-ui';c.fillText('0'+(k+1)+'   /   '+title,224,43)
  c.fillStyle='#e0f4ff';c.font='15px system-ui';c.fillText(sub,224,71)
  c.fillStyle='#ffba62';c.fillRect(219,89,275*(f+1)/150,2)
  if(f===149){
   console.log(title,'waypoints',index,points.length,'height',p.y,'HP',p.hp,'ammo',p.ammo[0],p.backup[0])
   if(index!==points.length||!k&&(p.hp<235||p.backup[0]!==30)||k===2&&p.y<2.88||k===3&&(p.hp<235||p.y>.5)||k===5&&s.shots.length)throw Error('Unfinished route '+k)
  }
  return out.toDataURL('image/jpeg',.945).split(',')[1]
 }
}
