// 20 s game capture. Two model shots with a tracking camera, then a playable
// first-person and over-the-shoulder sequence with the same game loop as the browser.
export function rivetTour(){
 const {game,ui,s,p,renderer,camera,world,render,go}=window.lab
 const out=document.createElement('canvas')
 out.width=1280;out.height=576
 const ctx=out.getContext('2d'),view=document.querySelector('#view'),hud=document.querySelector('#screen')
 const scene=world.skybox.parent,src=camera.clone()
 const smooth=x=>x*x*(3-2*x)
 const distance=b=>Math.hypot(b.x-p.x,b.z-p.z)
 go(false);s.nextClass=1;game.start('tdm')
 const fighters=s.fighters.slice(1)
 const actors=[0,1].map(t=>fighters.find(b=>b.team===t&&b.type===1))
 if(!actors.every(Boolean))throw Error('Missing team model')
 for(const b of fighters)b.dead=2
 ui.clean=true
 let fired=0,loaded=false,shoulderFrames=0
 window.playFrame=i=>{
  const t=i/30,u=(i-225)/30
  window.playTime=t
  if(i<225){
   const run=i>=126,f=run?(i-126)/99:i/126,k=smooth(f)
   const b=actors[+run]
   const x=run?.45:0,z=run?3.21+f*12.97:6.29
   for(const a of actors)a.dead=a===b?0:2
   Object.assign(b,{x,z,y:0,yaw:0,aim:0,since:5,carry:1,moving:run?1:0,phase:run?(t-4.2)*12.26:0,clock:t+1,onFloor:true,vx:0,vz:run?3.93:0})
   game.view()
   const a=run?.42-.95*k:-.92+1.33*k,d=run?3.58:3.56-.55*k
   const y=run?.954:.931+.163*k
   src.fov=38
   src.updateProjectionMatrix()
   src.position.set(x+Math.sin(a)*d,y+.29+.27*Math.sin(Math.PI*f),z+Math.cos(a)*d)
   src.lookAt(x-.31,y,z+.148)
   world.skybox.position.copy(src.position)
   renderer.clear();renderer.render(scene,src)
   ctx.drawImage(view,0,0)
   const g=ctx.createLinearGradient(0,0,440,0)
   g.addColorStop(0,'rgba(4,14,26,.80)');g.addColorStop(1,'rgba(4,14,26,0)')
   ctx.fillStyle=g;ctx.fillRect(0,0,440,576)
   ctx.fillStyle='#ffbf69';ctx.fillRect(50,387,49,4)
   ctx.font='bold 16px system-ui';ctx.fillText('RIVET 07    /    '+(run?'02':'01'),50,426)
   ctx.fillStyle='white';ctx.font='bold 34px system-ui';ctx.fillText(run?'蓝队 · 奔跑':'铆叔 · 重机枪手',48,476)
   ctx.fillStyle='#c5daeb';ctx.font='17px system-ui';ctx.fillText(run?'队色预览　/　移动步态':'红队　/　港口机械师与四管机枪',50,511)
  }else{
   if(i===225){game.start('tdm');ui.panel='';p.pitch=-.025}
   const cmd={forward:u<1.7?.81:u>5&&u<8.9?.74:0,right:Math.sin(2.28*u)*.12,
    fire:u>1.81&&u<4.12||u>8.48&&u<11.01,alt:u>1.12&&u<4.12||u>7.75&&u<11.01}
   if(i===447)ui.shoulder=true
   if(i===366){game.reload();if(!p.reload)throw Error('No reload')}
   for(let j=0;j<3;j++){
    window.playTime=t+j/90
    const enemies=fighters.filter(e=>e.team&&!e.dead&&e.z<p.z-.5&&game.visible(p,e)&&Math.abs(e.x-p.x)<5).sort((a,b)=>distance(a)-distance(b))
    const target=enemies[0]
    const angle=target?Math.atan2(p.x-target.x,p.z-target.z):Math.atan2(p.x,Math.max(5,p.z))
    const pitch=target?Math.atan2(target.y-p.y-.28,Math.max(2,distance(target))):-.024
    p.yaw+=Math.max(-.019,Math.min(.019,(Math.max(-.48,Math.min(.48,angle))-p.yaw)*.079))
    p.pitch+=(pitch-p.pitch)*.06
    const prev=p.ammo[0]
    game.tick(1/90,cmd,.38)
    if(p.ammo[0]<prev)fired++
    if(p.ammo[0]>prev)loaded=true
   }
   if(p.dead)throw Error('Player interrupted at '+t)
   render(1/30);ctx.drawImage(view,0,0);ctx.drawImage(hud,0,0)
   if(s.shoulder)shoulderFrames++
   if(i===599){
    console.log('Over-shoulder frames',shoulderFrames)
    if(shoulderFrames<80)throw Error('Check camera clearance')
    console.log('Rounds',fired,'reload',loaded,'hits',p.damage,'health',p.hp)
    if(!loaded||fired<24)throw Error('Check FP sequence')
   }
  }
  return out.toDataURL('image/jpeg',.95).split(',')[1]
 }
}
