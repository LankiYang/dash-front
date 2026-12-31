import {inTown} from './townPlan.js'
import {T,PI,tau,canvas,rand,rng,paint,choice,clamp,put} from './mesh.js'
function shade(c,x,y,r,color,h=1){
 c.save();c.translate(x,y);c.scale(1,h)
 let g=c.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
}
function dust(c,w,h,amp=20){
 let im=c.getImageData(0,0,w,h),d=im.data
 for(let i=0;i<d.length;i+=4){
  let s=amp*(rand()-.5)
  d[i]+=s;d[i+1]+=s;d[i+2]+=s
 }
 c.putImageData(im,0,0)
}
function grad(c,x,y,w,h,stops,hor=false){
 let g=c.createLinearGradient(x,y,x+(hor?w:0),y+(hor?0:h))
 for(let [s,col] of stops)g.addColorStop(s,col)
 c.fillStyle=g;c.fillRect(x,y,w,h)
}
export const wall=canvas(512,512,(c,w,h)=>{
 grad(c,0,0,w,h,[[0,'#88797c'],[.1,'#e7dfdb'],[.4,'#fcf9f2'],[.8,'#e5ded7'],[1,'#837d80']])
 for(let i=0;i<270;i++)shade(c,rand()*w,rand()*h,4+rand()*80,choice(['#99858325','#fffbf717']))
 for(let i=0;i<160;i++)shade(c,rand()*w,h-rand()**3*77,rand()*18,'#52464334',1.45)
 for(let x of [0,w-46])grad(c,x,0,46,h,[[0,x?'#20162000':'#20162055'],[1,x?'#20162055':'#20162000']],true)
 dust(c,w,h,13)
})
export const timber=canvas(128,256,(c,w,h)=>{
 c.fillStyle='#d8c3a6';c.fillRect(0,0,w,h)
 for(let i=0;i<240;i++){
  let x=rand()*w,y=rand()*h
  c.fillStyle=choice(['#462d2f19','#fff2d52e','#4a323213'])
  c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*7,y);c.lineTo(x+rand()*4,y+(rand()-.5)*300);c.fill()
 }
 for(let i=0;i<4;i++)shade(c,rand()*w,rand()*h,6,'#361c1280',1.8)
 grad(c,0,0,w,h,[[0,'#342421a5'],[.05,'#fff1d587'],[.2,'#fff6e500'],[.84,'#34242100'],[.99,'#34242185']],true)
 grad(c,0,0,w,h,[[0,'#24172780'],[.18,'#47383800'],[.7,'#33303700'],[1,'#3b364580']])
 dust(c,w,h,18)
})
// Curved tiles vary in colour from course to course. The two roof finishes
// also make the colder and warmer ends readable from above.
function tileRoof(cool){
 const r=rng(cool?66:33)
 const tile=paint(0xffffff,canvas(512,512,(c,w,h)=>{
  for(let i=0;i<16;i++)for(let j=0;j<10;j++){
   let x=i*32,y=j*51.2
   grad(c,x,y,32,52,cool?[[0,'#3b4449'],[.19,'#6c797b'],[.43,'#a2adb3'],[.73,'#727f83'],[1,'#3b444c']]:
    [[0,'#743b30'],[.18,'#af5534'],[.41,'#f58c54'],[.54,'#ffac6a'],[.9,'#b15034'],[1,'#7d3b2e']],true)
   c.fillStyle='rgba(35,27,31,'+r()*.22+')';c.fillRect(x,y,32,52)
   grad(c,x,y,32,52,[[0,'#381117b0'],[.12,'#3311221a'],[.91,'#fff6af0a'],[1,'#ffe19e7b']])
  }
  dust(c,w,h,22)
 },true))
 tile.map.repeat.set(2,1.15)
 return tile
}
export const roof=tileRoof(false),slate=tileRoof(true)
export const glass=paint(0xffffff,canvas(128,192,(c,w,h)=>{
 grad(c,0,0,w,h,[[0,'#151829'],[.38,'#245774'],[.68,'#4796b4'],[1,'#234156']])
 for(let j=0;j<4;j++){
  c.fillStyle='#95dbf733';let x=rand()*w,y=rand()*h
  c.beginPath();c.moveTo(x,y);c.lineTo(128,y-40);c.lineTo(128,y-9);c.fill()
 }
 c.strokeStyle='#0b18286d';c.lineWidth=26;c.strokeRect(0,0,w,h)
}))
export function ground(scene,blocks){
 const tex=canvas(2048,3072,(c,w,h)=>{
  const r=rng(888)
  c.fillStyle='#c6ba87';c.fillRect(0,0,w,h)
  for(let i=0;i<4000;i++)shade(c,r()*w,r()*h,24+r()*150,choice(['#88714c50','#9eac4cb0','#aeb65999','#f3d78a85']))
  c.save();c.translate(w/2,h/2);c.scale(42,42)
  for(let b of blocks){
   if(b.y>0.15||b.h<1.9)continue
   for(let i=0;i<28;i++)shade(c,b.x+(r()-.5)*(b.w+1),b.z+(r()-.5)*(b.d+1),r()*2.9,'#789e26be')
  }
  c.restore()
  for(let i=0;i<160000;i++){
   let x=r()*w,y=r()*h,rad=r()**4*4+1
   c.fillStyle=choice(['#f8efb99e','#e3da9b9e','#584a2f50','#fffbb548']);c.fillRect(x,y,rad,rad*.65)
  }
  const tile=(i,j)=>[(i+(j%2)*.48)*28+4*Math.sin(i*17+j*4),j*21+4*Math.cos(j*3+i*6)]
  for(let j=0;j<151;j++)for(let i=0;i<78;i++){
   let [x,y]=tile(i,j),u=(x-w/2)/42,t=(y-h/2)/42
   const ax=Math.abs(u),az=Math.abs(t),side=Math.sign(t)*u
   let dist=Math.min(Math.max(ax-1.83-.42*Math.sin(t*.55)-Math.sin(u*5+t*4)*.13,az-27.4),Math.abs(t)-2.39,Math.hypot(u,t)-5.04,
    Math.max(Math.abs(az-24.31)-1.4,Math.abs(side-5.6)-6.6),
    Math.max(Math.abs(az-12.52)-.46,ax-12.2),Math.max(Math.abs(side-10.35)-.62,Math.abs(az-15.43)-8.12),
    Math.max(Math.abs(side+11.89)-1.06,Math.abs(az-18.24)-4.83))
   if(dist>1.7)continue
   let a=[tile(i,j),tile(i+1,j),tile(i+1,j+1),tile(i,j+1)],q=r()*23|0
   c.globalAlpha=clamp(.93-dist*.57+r()*.08,0,1)
   c.beginPath()
   for(let k=0;k<4;k++){
    let p=a[k],b=a[(k+1)%4]
    c.lineTo(.925*p[0]+.075*b[0],.925*p[1]+.075*b[1]);c.lineTo(.953*b[0]+.047*p[0],.953*b[1]+.047*p[1])
   }
   c.closePath();c.fillStyle='rgb('+(174+q)+','+(176+q)+','+(167+q)+')';c.fill()
   c.strokeStyle='#706f6b58';c.lineWidth=1.3;c.stroke()
   c.strokeStyle='#fff9dc33';c.lineWidth=.6;c.translate(1,1);c.stroke();c.translate(-1,-1)
  }
  c.globalAlpha=1
  for(let i=0;i<3700;i++)shade(c,r()*w,r()*h,14+r()*95,choice(['#373b4d33','#ffffd543']))
  for(let i=0;i<115000;i++){
   let x=r()*w,y=r()*h
   if(Math.abs(x-w*.5)<75||Math.abs(y-h*.5)<98)continue
   let rad=r()**5*3+.5
   c.fillStyle=choice(['#fdf3b35d','#57433633','#87942550']);c.fillRect(x,y,rad*1.5,rad)
  }
  c.translate(w/2,h/2);c.scale(42,42)
  for(let b of blocks){
   if(b.y>.16||b.tag==='border')continue
   for(let [offset,alpha] of [[1,.07],[.6,.1],[.24,.18],[.095,.27]]){
    c.fillStyle='rgba(41,29,42,'+alpha+')'
    c.beginPath();c.roundRect(b.x-b.w/2-offset,b.z-b.d/2-offset,b.w+offset*2,b.d+offset*2,offset);c.fill()
   }
  }
  // Softer perimeter: grass beyond the playable fence meets the field paths.
  for(let j=0;j<2200;j++){
   const x=r()*52-26,z=r()*78-39
   if(!inTown(x,z))shade(c,x,z,1.2+r()*4.7,j%2?'#83a43ece':'#91b541b7')
  }
  dust(c,w,h,19)
 })
 const o=put(scene,new T.PlaneGeometry(2048/42,3072/42),paint(0xffffff,tex),0,0,0)
 o.rotation.x=-PI/2;o.receiveShadow=true
 const fields=canvas(1536,2048,(c,w,h)=>{
  const r=rng(483)
  c.fillStyle='#99ac4e';c.fillRect(0,0,w,h)
  for(let j=0;j<7800;j++)shade(c,r()*w,r()*h,20+r()*110,j%2?'#9fc24444':'#506c2430')
  c.save();c.translate(w/2,h/2);c.scale(20,20)
  for(let n of [-1,1]){
   c.save();c.scale(n,n)
   for(const [x,z,l,d,angle] of [[26.3,7,15,68,0],[19,28,14,33,-.28],[-13,33,22,20,.39],[-26,2,23,27,-.14]]){
    c.save();c.translate(x,z);c.rotate(angle)
    c.fillStyle='#c9ab54';c.fillRect(0,0,l,d)
    for(let j=0;j<l;j+=.198){
     c.fillStyle=r()>.46?'#e8c357':'#ae913c';c.fillRect(j,0,.103,d)
     for(let z0=0;z0<d;z0+=r()*.43+.22){
      c.fillStyle=r()>.5?'#ffe57c93':'#8f773460';c.fillRect(j,z0,.165,.164)
     }
    }
    c.restore()
   }
   c.restore()
  }
  c.restore();dust(c,w,h,24)
 })
 const apron=put(scene,new T.PlaneGeometry(76.8,102.4),paint(0xffffff,fields),0,-.036,0)
 apron.rotation.x=-PI/2;apron.receiveShadow=true
}
export function sky(scene){
 const sky=put(scene,new T.SphereGeometry(107,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{night:{value:0}},
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec3 dir;uniform float night;void main(){
  float y=normalize(dir).y;vec3 a=mix(vec3(.05,.77,1.),vec3(.001,.23,.99),smoothstep(-.035,.275,y));
  vec3 v=normalize(dir);
  vec3 day=mix(a,vec3(.001,.065,.62),smoothstep(.28,.86,y));
  vec3 dusk=mix(vec3(.084,.103,.253),vec3(.003,.005,.044),smoothstep(-.08,.68,y));
  float moon=length(v-normalize(vec3(-.27,.28,-1.)));
  dusk+=vec3(.62,.78,1.)*(.135*exp(-9.*moon)+.32*exp(-34.*moon)+1.-smoothstep(.041,.042,moon));
  gl_FragColor=vec4(mix(day,dusk,night),1.);
  #include <colorspace_fragment>
  }`
 }),0,0,0)
 sky.renderOrder=-2
 for(let i=0;i<4;i++){
  let tex=canvas(512,142,c=>{
   for(let j=0;j<90;j++){
    let x=60+rand()*392,k=Math.sin((x-35)/441*PI),r=10+rand()*28*k,y=98-rand()*49*k*k
    shade(c,x,y,r*1.2,'#b2ecffcc',.81)
    c.beginPath();c.arc(x,y,r*.77,0,tau);c.fillStyle='#ebfeffff';c.fill()
   }
   c.globalCompositeOperation='source-atop'
   grad(c,0,0,512,142,[[0,'#ffffff00'],[.3,'#ffffff22'],[.74,'#56c4ffda'],[1,'#00a2ff']])
   c.globalCompositeOperation='destination-in'
   grad(c,0,0,512,142,[[0,'#fff'],[.5,'#fff'],[.91,'#ffffff00'],[1,'#ffffff00']])
  })
  let m=new T.SpriteMaterial({map:tex,depthWrite:false,fog:false})
  for(let j=0;j<7;j++){
   let a=(j*4+i)*tau/28,s=9+rand()*18,o=new T.Sprite(m)
   o.position.set(70*Math.sin(a),9+rand()*23,70*Math.cos(a));o.scale.set(s,s*.235,1);sky.add(o)
  }
 }
 return sky
}
