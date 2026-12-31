import {T,PI,tau,rng,group,box,cyl,ball,beam,beamBox,batch,canvas,put,flat,paint} from './mesh.js'
import {dockEdge,dockLayout,sites} from './dockPlan.js'
import {sky,timber,wall,glass} from './surfaces.js'
import {makePickup} from './world.js'
const cream=0xffe8bf,dark=0x2d4053,iron=0x394f65,gold=0xffb614,red=0xde4836,blue=0x1781b3
const steel=0x617989,palette=[0xd3432c,0x1689b5,0x21867c,0xc98520]
const wood=paint(0xc29256,timber),ash=paint(0xcec2ac,wall)
function label(bg,fg,name,sub=''){
 return new T.MeshLambertMaterial({map:canvas(512,176,(c,w,h)=>{
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  c.lineWidth=5;c.strokeStyle=fg;c.strokeRect(10,10,w-20,h-20)
  c.fillStyle=fg;c.font='italic 1000 '+(sub?87:111)+'px sans-serif';c.textAlign='center'
  c.fillText(name,w/2,sub?100:124,w-48)
  if(sub){c.font='bold 32px sans-serif';c.fillText(sub,w/2,146,w-50)}
 })})
}
const labels=[label('#a7321c','#fff2c4','01','S U N R I S E'),label('#10496d','#fff7d7','02','T I D A L'),label('#145054','#ffe58d','PORT','C A R G O'),label('#ffd554','#252e42','07','W H A R F')]
const wharf=label('#102f4a','#ffe88e','潮汐船坞','T I D A L   •   0 7')
const exits=[label('#d4422b','#fff1c9','◀ 红队 ▶','R E D'),label('#0f688f','#fff5d9','◀ 蓝队 ▶','B L U E')]
const poster=(o,m,x,y,z,w,h,r=0)=>{
 const p=put(o,new T.PlaneGeometry(w,h),m,x,y,z)
 p.rotation.y=r;return p
}
function cargo(root,b){
 const wide=b.w>b.d,w=Math.max(b.w,b.d),d=Math.min(b.w,b.d)
 const a=group(root,b.x,0,b.z)
 a.rotation.y=wide?0:PI/2
 const rows=b.h>4?2:1,h=b.h/rows
 for(let i=0;i<rows;i++){
  const index=(b.swatch+i)%4,color=palette[index],o=group(a,0,h*(i+.5),0)
  const fade=new T.Color(color).multiplyScalar(.62).getHex()
  box(o,color,0,0,0,w-.12,h-.16,d-.125)
  for(const s of [-1,1]){
   for(let j=.39;j<w-.2;j+=.335)box(o,fade,j-w/2,0,s*(d*.5-.063),.096,h-.36,.065)
   box(o,fade,0,s*(h/2-.075),0,w,.135,d)
   box(o,steel,0,-h/2+.08,s*d/2,w-.13,.044,.02)
   for(const k of [-1,1]){
    box(o,fade,s*(w/2-.063),0,k*(d/2-.06),.145,h,.145)
    box(o,iron,s*(w/2-.064),k*(h/2-.084),0,.153,.16,d)
    box(o,iron,s*(w/2-.047),0,k*d*.233,.083,h-.36,.106)
    box(o,steel,s*(w/2+.008),0,k*d*.233,.048,h-.46,.047)
    box(o,cream,s*(w/2+.03),-.44,k*d*.18,.067,.064,.33)
    for(const t of [-1,1])box(o,gold,s*(w/2-.125),t*(h/2-.082),k*d/2,.207,.154,.021)
   }
   poster(o,labels[index],s*(w*.245),.26,s*(d/2+.006),2.14,.732,s<0?PI:0)
  }
 }
}
function crate(root,b){
 const a=group(root,b.x,b.h*.5,b.z),w=b.w,d=b.d,h=b.h
 box(a,wood,0,0,0,w-.07,h-.08,d-.08)
 for(let j=0;j<4;j++){
  const side=group(a);side.rotation.y=PI*.5*j
  const m=j%2?d:w,z=(j%2?w:d)*.5
  for(const s of [-1,1]){
   box(side,0x855632,0,s*(h/2-.082),z,m,.151,.079)
   box(side,0xf1bf6b,s*(m/2-.081),0,z,.158,h,.079)
   beamBox(side,0xd9964b,[s*(m*.5-.112),-.5*h+.08,z],[-s*(m*.5-.112),h*.5-.08,z],.124,.079)
   for(const t of [-1,1])box(side,iron,s*(m/2-.08),t*(h/2-.09),z+.046,.169,.154,.028)
  }
 }
}
function deck(scene,blocks){
 const dice=rng(2933)
 const tile=canvas(1400,2030,(c,w,h)=>{
  c.scale(35,35);c.translate(20,29)
  c.fillStyle='#b6afa0';c.fillRect(-20,-29,40,58)
  for(let i=-20;i<20;i+=4)for(let j=-30;j<29;j+=4){
   c.fillStyle=['#bbb09d','#bdb3a2','#b0a898','#beb29e'][dice()*4|0]
   c.fillRect(i,j,4,4);c.strokeStyle='#9f9b90';c.lineWidth=.035;c.strokeRect(i,j,4,4)
   c.fillStyle='#e7d4b788';c.fillRect(i+.04,j+.04,.043,3.95)
  }
  for(let i=0;i<49000;i++){
   c.fillStyle=dice()<.5?'#eff5cd26':'#4f49381f'
   c.fillRect(dice()*40-20,dice()*58-29,.03+dice()**4*.126,.035)
  }
  for(const side of [-1,1]){
   c.save();c.scale(side,side)
   c.fillStyle='#313d48';c.fillRect(19.2,-29,.7,58)
   for(let j=-29;j<29;j+=1.12){
    c.fillStyle='#ebb93a';c.beginPath();c.moveTo(19.2,j);c.lineTo(19.9,j+.48);c.lineTo(19.9,j+1.02);c.lineTo(19.2,j+.54);c.fill()
   }
   c.fillStyle='#f7e4b6';c.fillRect(9.92,-29,.118,58)
   for(let j=-29;j<29;j+=2.25)c.fillRect(3.58,j,.127,1.41)
   for(let x of [-4.11,4.11]){
    c.beginPath();c.moveTo(x,19.37);c.lineTo(x+1.04,20.68);c.lineTo(x+.34,20.68);c.lineTo(x+.34,22.1);c.lineTo(x-.34,22.1);c.lineTo(x-.34,20.68);c.lineTo(x-1.04,20.68);c.fill()
   }
   c.restore()
  }
  for(const b of blocks)if(!b.y){
   for(let i=1;i<14;i++){
    const s=i*.041;c.fillStyle='#3024360d'
    c.fillRect(b.x0-s,b.z0-s,b.w+2*s,b.d+2*s)
   }
  }
  c.textAlign='center';c.textBaseline='middle'
  for(const b of sites){
   c.strokeStyle=b.x>0?'#ffb348':'#4c8996';c.lineWidth=.147;c.setLineDash([.65,.32])
   c.beginPath();c.arc(b.x,b.z,b.r,0,tau);c.stroke()
   c.fillStyle=c.strokeStyle;c.font='italic 1000 3.8px sans-serif';c.fillText(b.name,b.x,b.z)
  }
 })
 const m=put(scene,new T.PlaneGeometry(40,58),paint(0xffffff,tile),0,0,0)
 m.rotation.x=-PI/2;m.receiveShadow=true
}
function gantry(root,lights){
 const a=group(root)
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   const foot=group(a,5.3*s,0,2.5*t)
   box(foot,iron,0,.346,0,1.21,.69,1.21)
   box(foot,gold,0,4.2,0,.75,7.4,.75)
   for(let k=0;k<4;k++){
    box(foot,iron,0,1+k*.42,0,.782,.163,.782)
    box(foot,0xd58712,.391*s,4.98,.175*t,.052,4.38,.139)
   }
   beamBox(foot,gold,[0,5.41,0],[-2.4*s,7.61,0],.36,.31)
   beamBox(foot,gold,[0,5.92,0],[0,7.45,-2.21*t],.29,.3)
   lights.lamp(5.3*s,2.5*t)
  }
  box(a,iron,s*5.3,7.98,0,1.7,.62,7.81)
  box(a,gold,0,8.51,2.53*s,21.56,.462,.51)
  box(a,gold,0,9.94,2.53*s,21.56,.33,.4)
  for(let j=0;j<18;j++)
   beamBox(a,gold,[-10.66+1.18*j,j%2?8.58:9.87,s*2.53],[-10.66+1.18*(j+1),j%2?9.87:8.58,s*2.53],.18,.16)
  box(a,iron,0,8.88,s*2.845,5.66,2.15,.11)
  poster(a,wharf,0,8.88,s*2.914,5.38,1.85,s===1?0:PI)
  box(a,iron,10.42*s,8.37,0,.617,.82,5.65)
  for(const k of [-1,1])beam(a,dark,[s*.24,8.32,k*.31],[s*.24,5.71,k*.31],.026)
 }
 box(a,iron,0,8.42,0,2.96,1.14,4.98)
 box(a,gold,0,5.66,0,.93,.57,1.22,.072)
 for(const k of [-1,0,1])box(a,dark,.282*k,5.66,0,.126,.5,1.241).rotation.z=-.481
 put(a,new T.TorusGeometry(.412,.085,8,20,PI*1.69),iron,0,5.09,0).rotation.z=1.27
 const cab=group(root,-6.52,7.4,2.45)
 box(cab,gold,0,0,0,2.26,2.8,2.2);box(cab,iron,0,1.43,0,2.64,.17,2.38)
 for(const s of [-1,1]){
  box(cab,glass,0,.42,s*1.113,1.92,1.36,.09)
  box(cab,gold,0,.42,s*1.176,.075,1.43,.09)
  box(cab,glass,s*1.132,.42,0,.076,1.33,1.75)
 }
}
function docks(root,blocks,lights,scene){
 const glow=flat(0xffe8a9)
 for(const b of blocks){
  const {tag,x,y,z,w,h,d}=b
  if(tag==='cargo'){cargo(root,b);continue}
  if(tag==='crate'){crate(root,b);continue}
  if(tag==='crane')continue
  if(tag==='fence'){
   const long=d>w,n=Math.round(Math.max(w,d)/2.64)
   const side=group(root,x,0,z);side.rotation.y=long?PI/2:0
   const wide=long?d:w
   box(side,ash,0,.376,0,wide,.752,.38)
   for(const k of [1.22,2.22])box(side,steel,0,k,0,wide,.106,.16)
   for(let k=0;k<=n;k++){
    const t=wide*(k/n-.5)
    box(side,iron,t,1.53,0,.17,1.6,.17)
    box(side,k%3?cream:gold,t,2.322,0,.211,.108,.211)
   }
   // A fine safety net reads as a real barrier at eye height.
   for(let i=-wide*.5+.22;i<wide*.5;i+=.32)box(side,steel,i,1.511,0,.014,1.472,.019)
   continue
  }
  const cl=b.swatch===1?red:blue
  if(tag==='base'){
   box(root,paint(cl,wall),x,y+h/2,z,w,h,d)
   box(root,iron,x,.31,z,w+.043,.621,d+.043)
   box(root,cream,x,1.29,z,w+.079,.151,d+.079)
   if(w>8){
    for(let i=-3;i<=3;i++){
     const panel=group(root,i*1.79,2.75,z-Math.sign(z)*.247);panel.rotation.y=z<0?0:PI
     box(panel,dark,0,0,0,1.53,1.29,.134)
     box(panel,glass,0,0,.086,1.31,1.056,.119)
     lights.window(panel,1.3,1.02)
    }
   }
  }else if(tag==='roof'){
   box(root,iron,x,y+h/2,z,w,h,d)
   box(root,cl,x,y+h,z,w+.214,.33,d+.18)
   for(const sign of [-1,1]){
    poster(root,exits[z<0?1:0],0,3.857,22.71*Math.sign(z)+.264*sign,3.24,.94,sign>0?0:PI)
    for(const i of [0,1,2])box(root,glow,sign*(3.74+i*.268),3.969,z-1,.137,.068,3)
    lights.lamp(sign*4,22.2*Math.sign(z))
   }
  }else{
   box(root,tag==='rail'?gold:tag==='stairs'?steel:iron,x,y+h/2,z,w,h,d)
   if(tag==='landing'){
    box(root,steel,x,h-.046,z,w,.093,d)
    for(let j=-3;j<=3;j++)box(root,gold,x-Math.sign(x)*1.69,1.32,z+j*1.24,.036,.22,1.32)
   }
   if(tag==='stairs')box(root,gold,x,h-.042,z+.2*Math.sign(z),w,.079,.063)
  }
 }
 for(let i=0;i<2;i++){
  const s=i?-1:1
  for(let k=0;k<3;k++){
   const a=group(root,(k-1)*6,4.69,33.58*s)
   box(a,ash,0,0,0,5.95,9.81,6.4)
   box(a,i?blue:red,0,4.8,0,6.12,.58,6.52)
   for(const j of [-1,1]){
    box(a,iron,0,1.6*j,-3.26*s,5.6,2.11,.21)
    for(let f=-2;f<=2;f++)box(a,glass,f*1.06,1.6*j,-3.4*s,.963,1.788,.096)
   }
  }
  poster(root,wharf,0,8.07,30*s,8.4,2.66,s<0?0:PI)
 }
 gantry(root,lights)
}
function harbor(scene,root,lamps){
 const dice=rng(971),sea=canvas(512,512,(c,w,h)=>{
  c.fillStyle='#279db1';c.fillRect(0,0,w,h)
  for(let i=0;i<720;i++){
   c.fillStyle=dice()>.2?'#99ffef21':'#02377525'
   c.fillRect(w*dice(),h*dice(),dice()*54,1+dice()*5)
  }
 },true)
 sea.repeat.set(7,11)
 const ocean=put(scene,new T.PlaneGeometry(190,179),paint(0xbbe5f4,sea),0,-1.47,0)
 ocean.rotation.x=-PI/2
 box(root,iron,0,-1,0,40,1.96,58)
 for(let i=0;i<29;i++){
  const angle=tau*i/29
  ball(root,i%2?0x698c9c:0x79b0b7,Math.cos(angle)*84,-4,Math.sin(angle)*82,19,dice()*21+9,18,9)
 }
 const house=group(root,35,0,-21)
 cyl(house,iron,0,-.62,0,7.71,2.29,15)
 for(let k=0;k<6;k++)cyl(house,k%2?cream:red,0,k*2.9+1.91,0,3.99-.346*k,2.93,24,3.65-.346*k)
 cyl(house,iron,0,18,0,3.43,.69,26)
 cyl(house,flat(0xffdb8d),0,19.41,0,2.17,2.45,18)
 for(let k=0;k<12;k++){
  const r=k*PI/6
  cyl(house,dark,Math.cos(r)*2.242,19.51,Math.sin(r)*2.242,.089,2.75,8)
 }
 cyl(house,red,0,21.67,0,3.19,2.83,24,.27)
 for(const s of [1,-1]){
  const tug=group(root,30*s,0,9*s)
  tug.rotation.y=s*.31
  box(tug,dark,0,.6,0,7.4,4.38,20,.51)
  box(tug,red,0,.27,0,7.68,1.12,20.2,.51)
  box(tug,cream,0,4.1,-.2,5.41,3.2,8.3,.22)
  box(tug,s===1?blue:red,0,5.69,-.2,5.84,.363,8.54)
  for(const d of [-1,1])for(let j=0;j<4;j++){
   box(tug,glass,d*2.751,4.59,j*1.9-3,.18,1.183,1.512)
   put(tug,new T.TorusGeometry(.633,.172,8,14),iron,d*3.766,1.94,j*4.1-6.15).rotation.y=PI/2
  }
  for(let j=0;j<4;j++)cyl(tug,j%2?dark:red,0,6.39+j*.81,-1.92,1.085,.81,16)
  cyl(tug,steel,0,9,2,.142,6.11)
  ball(tug,flat(0xffef99),0,12.11,2,.237)
  const boom=group(root,42*s,0,-8*s)
  cyl(boom,steel,0,7,0,2.23,17,8)
  box(boom,gold,0,15,0,9,5,6.16)
  for(const j of [-1,1]){
   beamBox(boom,gold,[0,12,j*1.66],[-22*s,27,j*1.66],.89,1.28)
   beam(boom,dark,[0,21,j*1.66],[-22*s,27,j*1.66],.114)
   beam(boom,iron,[-22*s,27,j*1.66],[-22*s,14,j*1.66],.079)
  }
  box(boom,red,-22*s,13.46,0,3.4,1.18,4.21)
  for(let j=0;j<6;j++){
   const q=group(root,s*20.58,1.72,(j-2.5)*9.6)
   q.rotation.y=-s*PI*.5
   put(q,new T.TorusGeometry(.576,.142,7,24),red,0,0,0)
   for(let k=0;k<4;k++)put(q,new T.TorusGeometry(.58,.149,7,5,.44),cream,0,0,0).rotation.z=k*PI/2-.21
  }
 }
 return sea
}
export function buildDock(scene){
 const blocks=dockLayout(),root=group(scene),skybox=sky(scene),supplies=[],rotors=[]
 const emissive=group(scene)
 root.name='潮汐船坞'
 const lights={
  lamp(x,z){
   const m=new T.PointLight(0xffc266,5.3,7,1.4);m.position.set(x,3.15,z);emissive.add(m)
  },
  window(){},
  set(night){
   skybox.material.uniforms.night.value=+night;emissive.visible=night
   for(const o of skybox.children)o.material.color.set(night?0x393779:0xffffff)
  }
 }
 deck(scene,blocks);docks(root,blocks,lights,scene)
 const water=harbor(scene,root,lights)
 batch(root)
 for(const s of [1,-1])for(const [x,z,type,y] of [[-4.22,27.13,'heal',0],[4.22,27.12,'ammo',0],[-11.33,12.49,'heal',0],[17.56,6.74,'ammo',2.34],[-2.23,4,'ammo',0],[4.07,-9.56,'heal',0]]){
  makePickup(scene,supplies,s*x,s*z,type,y)
 }
 return {blocks,supplies,skybox,rotors,lights,perimeter:dockEdge,water}
}
