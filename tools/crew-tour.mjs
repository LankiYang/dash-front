// Three ten-second clips. Use the playable rig and the game camera for each
// encounter. Only the establishing shots move an independent camera.
export function crewTour(){
 const {game,s,p,ui,renderer,camera,world,render,go,choose}=window.lab
 const canvas=document.createElement('canvas')
 const view=document.querySelector('#view'),hud=document.querySelector('#screen')
 const scene=world.skybox.parent,src=camera.clone()
 canvas.width=innerWidth;canvas.height=innerHeight
 const ctx=canvas.getContext('2d')
 ctx.scale(innerWidth/1280,innerHeight/720)
 const names=['白隼','炉岩','扳手'],titles=['狙击手','火焰兵','工程兵']
 const guns=['寒星长枪','熔流喷射器','脉冲铆钉枪']
 const moves=['开镜蓄力　/　拉栓换弹','持续喷射　/　气浪击退','部署补给　/　超频支援']
 const calm=(b,dx,d,hp=b.max)=>Object.assign(b,{dead:0,x:p.x+dx,z:p.z-d,y:p.y,hp,shield:0,delay:40,think:40,dir:[0,0],target:null})
 const ease=u=>u*u*(3-2*u)
 const enemy=s.fighters[5],ally=s.fighters[1]
 go(false);ui.clean=true
 window.playFrame=i=>{
  const k=Math.floor(i/300),f=i%300,j=f-90
  window.playTime=i/30
  if(f===0||j===0){
   go(false);s.nextClass=k+4;game.start('tdm')
   for(const b of s.fighters.slice(1)){b.dead=3600;b.x+=200}
   p.yaw=0;p.pitch=-.042
   if(!j){
    if(k===0){calm(enemy,.08,13);calm(s.fighters[6],-1.47,16)}
    if(k===1){calm(enemy,0,6);calm(s.fighters[6],1.1,6.6)}
    if(k===2){calm(ally,1.43,4.8,76);calm(enemy,-.93,10);p.pitch=-.18;p.hp=119;p.backup[0]=38;p.boost=1}
   }
  }
  if(j<0){
   const a=ease(f/90),theta=-.62+1.39*a
   p.x=0;p.z=14.7;p.clock=f/30;p.deployCD=.1;p.pitch=-.032
   game.view(true,true)
   if(!s.shoulder)throw Error('No actor in hero shot '+i)
   const height=[1.03,1.04,.96][k]+a*.34,d=3.47-1.22*a
   src.fov=37;src.updateProjectionMatrix()
   src.position.set(p.x+Math.sin(theta)*d,height+.26+.14*Math.sin(Math.PI*a),p.z-Math.cos(theta)*d)
   src.lookAt(p.x+.64*Math.cos(theta),height,p.z+.64*Math.sin(theta))
   world.skybox.position.copy(src.position)
   renderer.clear();renderer.render(scene,src)
   ctx.drawImage(view,0,0,1280,720)
   const g=ctx.createLinearGradient(0,0,780,0)
   g.addColorStop(0,'#061527fa');g.addColorStop(.47,'#061527c4');g.addColorStop(1,'#06152700')
   ctx.fillStyle=g;ctx.fillRect(0,0,780,720)
   ctx.fillStyle='#ffd782';ctx.fillRect(71,232,50+76*a,4)
   ctx.font='bold 21px system-ui';ctx.fillText('大冲锋     /     0'+(k+1)+'     '+titles[k],71,282)
   ctx.fillStyle='#fff4dc';ctx.font='900 79px system-ui';ctx.fillText(names[k],64,382)
   ctx.font='bold 30px system-ui';ctx.fillStyle='#b3e7f6';ctx.fillText(guns[k],71,451)
   ctx.font='21px system-ui';ctx.fillStyle='#ffffff';ctx.fillText(moves[k],71,505)
  }else{
   ui.shoulder=j>=155
   const fire=k===0?j===89:k===1?(j>=29&&j<52)||(j>=160&&j<197):j>=84&&j<112
   const alt=k===0&&j>=35&&j<98
   if(k===0&&j===35)choose('alt')
   if(k===0&&j===98)document.dispatchEvent(new MouseEvent('mouseup',{button:2}))
   if(k===1&&j===54||k===2&&j===30)game.fire(true)
   if(k===2&&j===55)game.special()
   if(j===[100,79,114][k])game.reload()
   const move={fire,alt,forward:j>=155?.75:j<26&&k!==2?.34:0,right:j>=155&&k===2?-.32:0}
   for(let sub=0;sub<3;sub++){
    window.playTime=(i+sub/3)/30
    const target=k===0&&enemy.dead?s.fighters[6]:enemy
    const angle=Math.atan2(p.x-target.x,p.z-target.z)
    const tilt=k===0?-.008:k===1?-.073:j<65?-.238:-.018
    p.yaw+=((k===2&&j<65?0:angle)-p.yaw)*.046
    p.pitch+=(tilt-p.pitch)*.048
    game.tick(1/90,move)
   }
   render(1/30)
   ctx.drawImage(view,0,0,1280,720);ctx.drawImage(hud,0,0,1280,720)
   const caption=k===0?(j<35?'接近目标':j<98?'开镜蓄力':'拉栓换弹'):k===1?(j<54?'近距喷射':j<79?'气浪击退':'更换燃料'):j<30?'选择位置':j<55?'部署补给站':j<84?'超频补给':j<114?'铆钉压制':'侧装弹匣'
   ctx.save();ctx.translate(193,-584);ctx.fillStyle='#061a30d9';ctx.beginPath();ctx.roundRect(21,608,246,40,5);ctx.fill()
   ctx.fillStyle='#ffdc8d';ctx.font='bold 16px system-ui';ctx.fillText(names[k],36,634)
   ctx.fillStyle='#e8f4ff';ctx.fillText(j>=155?'越肩视角':caption,97,634)
   ctx.fillStyle='#ffca63';ctx.fillRect(23,644,242*(j+1)/210,2);ctx.restore()
   if(j===209){
    console.log('Class '+p.type+' damage '+p.damage+' healing '+p.heals+' ammo '+p.ammo[0]+' shoulder '+s.shoulder)
    if(!s.shoulder||!p.damage||k===2&&(!s.station||!p.heals))throw Error('Missing action in clip '+k)
   }
  }
  return canvas.toDataURL('image/jpeg',.957).split(',')[1]
 }
}
