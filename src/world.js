import {baseX,depotOffset,refills,perimeter,endAmmo} from './townPlan.js'
import {garage,terrace} from './town.js'
import {townLights} from './townLights.js'
import {T,PI,tau,v,canvas,rand,choice,put,mat,paint,flat,group,box,ball,cyl,beam,beamBox,shape,batch} from './mesh.js'
import {wall,timber,glass,roof,slate,ground,sky} from './surfaces.js'
const cream=0xeee3cc,stone=0xb7b6b5,dark=0x34323d,wood=0x875632
const planks=[0xb48754,0xcf9355,0xe0ae6e,0x96613f].map(c=>paint(c,timber))
const slats=[0xc2c5d1,0xb3b2be,0xe1dcce,0xd6be9e].map(c=>paint(c,timber))
const frame=0xafa9a1
const contact=new T.MeshBasicMaterial({map:canvas(128,128,(c,w,h)=>{
 for(let i=0;i<19;i++){c.fillStyle='#2018260c';c.fillRect(i,i,w-i*2,h-i*2)}
}),transparent:true,depthWrite:false})
const trim=new T.PlaneGeometry(1,1)
export function buildWorld(scene){
 const blocks=[],supplies=[],rotors=[],skybox=sky(scene),root=group(scene)
 const lights=townLights(scene,skybox)
 function solid(x,z,w,d,h,y=0,tag=''){
  blocks.push({x,z,w,d,h,y,tag,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,top:y+h})
 }
 function panel(p,x,y,z,t,c,door=false,shutter=false){
  const a=group(p,x,y,z);a.rotation.y=t
  const w=door?1.19:.87,h=door?2.14:1.08
  put(a,trim,contact,0,-.064,.006).scale.set(w+.79,h+.72,1)
  box(a,0x513d3f,0,0,.015,w+.23,h+.24,.065)
  box(a,door?planks[3]:glass,0,0,.067,w,h,.065)
  for(let s of [-1,1]){
   box(a,c,s*(w/2+.054),0,.095,.108,h+.16,.16)
   box(a,c,0,s*(h/2+.06),.115,w+.29,.127,.22)
  }
  if(!door){
   if(!shutter)lights.window(a,w,h)
   for(let j of [-1,1])box(a,0x493b38,0,j*h*.169,.115,w,.043,.06)
   box(a,0x493b38,0,0,.122,.054,h,.07)
   if(shutter){
    box(a,0x286474,0,0,.132,w,h,.06)
    for(let i=-4;i<=4;i++)box(a,0x3b8890,0,i*.102,.185,w,.055,.075).rotation.x=-.4
    box(a,0x205567,0,0,.21,.064,h,.08)
   }
  }else{
   if(c===0xa37a5c){
    const arch=group(a,0,h*.5+.04,.083)
    put(arch,new T.CircleGeometry(.595,24,0,PI),mat(0x263649),0,0,.02)
    put(arch,new T.RingGeometry(.55,.72,24,1,0,PI),mat(c),0,0,.055)
    for(let i=0;i<5;i++)beam(arch,c,[0,0,.045],[.56*Math.cos(i*PI*.25),.56*Math.sin(i*PI*.25),.045],.023)
    box(arch,0xc69b71,0,.636,.045,.162,.241,.136)
   }else box(a,0xd9cdc5,0,h/2+.156,.108,.318,.163,.139)
   for(let i of [-1,1]){
    box(a,0x623d3b,0,.47*i,.127,w*.74,.69,.05)
    box(a,0x80504a,0,.47*i,.16,w*.64,.59,.04)
   }
   ball(a,0xe6bd70,w*.36,-.11,.21,.06)
   box(a,stone,0,-1.11,.165,1.58,.19,.62)
  }
 }
 function house(x,z,w,d,h,color,turn=0,type=0,tiles=roof){
  let sideways=turn%2!==0
  const a=group(root,x,0,z);a.rotation.y=turn*PI/2
  solid(x,z,sideways?d:w,sideways?w:d,h+.62,0,'wall')
  const surf=paint(color,wall),c=type===1?0xa37a5c:type===2?0xbeaa93:0xc5c1b9
  box(a,surf,0,h/2,0,w,h,d)
  for(let side of [-1,1]){
   box(a,0x998982,side*(w/2-.04),.24,0,.157,.056,d+.11)
   box(a,0x543f3b,side*w/2,h-.095,0,.17,.156,d+.192)
   if(h>5){
    box(a,0x827572,side*w/2,2.917,0,.083,.058,d)
    for(let j=0;j<Math.floor(d/.87);j++){
     const z=(j+.5)*.87-d/2
     box(a,0x5a4141,side*(w/2+.092),h-.18,z,.25,.142,.131).rotation.z=side*.53
    }
   }
  }
  box(a,0x918378,0,.126,0,w+.063,.25,d+.062)
  if(h>5)box(a,c,0,3.04,0,w+.17,.196,d+.17)
  const rise=Math.min(w*.32,1.67)
  for(let s of [-1,1]){
   const end=group(a,0,0,d/2*s);if(s<0)end.rotation.y=PI
   shape(end,color,[[-w/2,h-.02],[w/2,h-.02],[0,h+rise]],.112)
   box(end,c,0,h-.12,0,w+.18,.2,.18)
   const fan=group(end,0,h+.26,.077),r=Math.min(.56,w*.089)
   put(fan,new T.RingGeometry(r*.77,r,16,1,0,PI),mat(c),0,0,.032)
   put(fan,new T.CircleGeometry(r*.78,16,0,PI),mat(0x255066),0,0,.029)
   box(fan,c,0,0,.07,2*r+.07,.075,.1)
   for(let j of [-1,0,1])beam(fan,dark,[0,0,.05],[j*r*.52,r*(j?.54:.76),.05],.024)
   for(let q of [-1,1]){
    box(end,c,q*(w/2-.063),h/2,0,.164,h,.171)
    panel(end,q*w*.244,1.8,.012,0,c)
    if(h>5)panel(end,q*w*.244,4.24,.012,0,c,false,type===2)
   }
   const side=group(a,w/2*s,0,0);side.rotation.y=s*PI/2
   const n=Math.max(2,Math.floor(d/2.23))
   for(let j=0;j<n;j++){
    const u=((j+.5)/n-.5)*d
    let door=j===(type===1?1:Math.floor(n/2))
    panel(side,u,door?1.18:1.7,0,0,c,door)
    if(h>5){
     let top=group(side,u,4.14,0);top.scale.setScalar(.83);panel(top,0,0,0,0,c,false,type===2)
    }
   }
   const slope=group(a,s*w*.25,h+rise*.5,0);slope.rotation.z=-s*Math.atan2(rise,w*.5)
   const len=Math.hypot(rise,w/2)+.62
   box(slope,dark,0,.01,0,len,.176,d+.62)
   box(slope,tiles,0,.124,0,len,.106,d+.66)
   if(type!==1){
    let z=d*.5-.33
    cyl(side,0x484049,z,(h-.42)/2,.11,.061,h-.42,8)
    beam(side,0x484049,[z,h-.44,.11],[z,h-.08,.38],.072)
    for(let j=1;j<h-1;j+=1.65)cyl(side,dark,z,j,.11,.085,.079)
   }
  }
  cyl(a,tiles===roof?0xc36139:0x52566b,0,h+rise+.16,0,.135,d+.77,10).rotation.x=PI/2
  if(h>5){
   // Raised dormers along the high wall of the gallery.
   if(type===2)for(const j of [-1,1]){
    const nook=group(a,-1.88,h+rise*.45,j*1.29)
    box(nook,surf,0,.21,0,1.56,1.12,1.23)
    box(nook,0x31425b,-.82,.34,0,.062,.59,.75)
    for(const t of [-1,0,1])box(nook,cream,-.876,.34,.382*t,.089,.72,.061)
    for(const t of [-1,1]){
     box(nook,cream,-.873,.34+.32*t,0,.111,.079,.85)
     box(nook,tiles,.013,.886,.323*t,2.13,.138,.83).rotation.x=t*.421
    }
   }
   box(a,c,-.18*w,h+rise-.23,d*.3,.67,1.84,.66)
   box(a,0xc27654,-.18*w,h+rise+.68,d*.3,.9,.21,.84)
   box(a,0x3a3334,-.18*w,h+rise+.79,d*.3,.65,.04,.552)
  }
 }
 function crates(x,z,n=2,dx=1,dz=0,kind=0){
  for(let i=0;i<n;i++){
   let s=.97,u=x+dx*i,t=z+dz*i,k=i%3===1?2:1
   solid(u,t,s,s,k*.92,0,'box')
   for(let j=0;j<k;j++){
    const a=group(root,u,.46+j*.92,t);a.rotation.y=(rand()-.5)*.074
    box(a,0x50443f,0,0,0,.92,.88,.92)
    for(let l=0;l<4;l++){
     let face=group(a);face.rotation.y=l*PI/2
     for(let m=-2;m<=2;m++)box(face,kind?slats[2+(rand()>.6?1:0)]:slats[rand()>.6?0:1],m*.158,0,.46,.157,.752,.024)
     for(let r of [-1,1]){
      box(face,frame,.428*r,0,.457,.085,.898,.055)
      box(face,slats[kind?2:0],0,.407*r,.46,.81,.079,.072)
      for(let l of [-1,1])box(face,0x403638,l*.418,r*.388,.493,.034,.034,.02)
     }
     if(!kind)box(face,slats[0],0,0,.487,.083,1.05,.044).rotation.z=.785*(l%2?1:-1)
    }
    box(a,kind?slats[3]:slats[0],0,.449,0,.91,.023,.92)
   }
  }
 }
 function fence(x,z,n,orient=0,h=1.91){
  const a=group(root,x,0,z);a.rotation.y=orient*PI/2
  let l=n*.228
  solid(x,z,orient?.19:l,orient?l:.19,h,0,'fence')
  for(let i=0;i<n;i++){
   let u=(i+.5-n/2)*.228,y=h-.13+rand()*.085,m=choice(planks)
   box(a,m,u,y*.5,0,.225,y,.113)
   cyl(a,0xd39a58,u,y+.063,0,.15,.126,4,0).scale.z=.087
  }
  for(let r of [-1,1]){
   box(a,wood,0,h*.63,r*.085,l,.148,.064)
   box(a,0x6c4835,0,.21,r*.082,l,.103,.069)
   for(let j=-n/2+.5;j<n/2;j+=2)box(a,dark,j*.228,h*.63,r*.126,.025,.025,.023)
  }
 }
 // A diagonal wooden return closes the narrow gap behind each crate stack.
 function angledFence(ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx)
  const count=Math.ceil(length/.228)
  const rail=group(root,(ax+bx)/2,0,(az+bz)/2);rail.rotation.y=yaw
  for(let j=0;j<count;j++){
   const t=(j+.5)/count
   box(rail,planks[j%4],length*(t-.5),.86,0,length/count-.003,1.72,.126)
   solid(ax+t*dx,az+t*dz,Math.abs(dx/count)+.12,Math.abs(dz/count)+.12,1.72,0,'picket')
  }
  for(const y of [.21,1.23])box(rail,wood,0,y,0,length,.15,.22)
 }
 function lamp(x,z){
  lights.lamp(x,z)
  const a=group(root,x,0,z),iron=0x283035
  cyl(a,iron,0,1.7,0,.063,3.4,10,.047)
  cyl(a,iron,0,.32,0,.134,.64,8,.086)
  for(let y of [.1,.63,3.14,3.24,3.92])cyl(a,iron,0,y,0,.14,.074,8)
  cyl(a,flat(0xbbe0eb),0,3.58,0,.197,.611,4,.326).rotation.y=.785
  for(let s of [-1,1])for(let q of [-1,1])beam(a,iron,[s*.14,3.25,q*.14],[s*.235,3.91,q*.235],.034)
  cyl(a,iron,0,4,0,.522,.212,8,.084);ball(a,iron,0,4.144,0,.075)
  solid(x,z,.19,.19,4)
 }
 const pickup=(...args)=>makePickup(scene,supplies,...args)
 for(const s of [1,-1]){
  const red=s>0,tile=red?roof:slate
  // The two housing pairs leave a cross passage on each side of the avenue.
  // The building behind the arcade sits between its two exterior staircases.
  house(-8.48*s,8.82*s,6.043,5.16,6.28,red?0xefd3b1:0x5ca6c7,0,2,slate)
  house(-6.14*s,18.31*s,6.6,9.65,5.44,red?0xf28971:0x56b0c8,0,0,tile)
  house(6.59*s,7.94*s,6.69,7.86,5.94,red?0xf9958f:0x18bbee,0,0,tile)
  house(5.96*s,17.09*s,5.49,6.88,3.22,red?0xd1faff:0x93ccda,0,1,tile)
  house(12.86*s,18.23*s,2.77,4.74,3.19,red?0xea9373:0x6ea6b2,0,0,tile)
  house(red?20.95:-19.79,red?10.6:-13.14,5.89,red?8.41:8.85,3.9,red?0xd68252:0x5599b6,1,1,tile)
  house(-16.46*s,17.77*s,3.69,5.38,3.09,red?0xe6b67e:0x92b8c2,0,1,tile)
  if(red)house(-8.22,29.17,6.04,5.89,3.74,0xf5bd89,1,2,slate)
  else{
   house(.445,-30.75,7.16,6.97,3.59,0x94bccb,0,2,slate)
   house(7.58,-27.71,4.27,2.93,2.97,0xc99377,0,1,slate)
  }
  terrace(root,s,solid);garage(root,scene,s,solid)
  // Cross-lane exits and the fenced depot apron.
  crates(-2.322*s,22.35*s,3,0,-s)
  crates(-1.328*s,21.3*s,1)
  crates(-3.46*s,23.76*s,2,-s,0)
  fence(-3.78*s,23.39*s,12)
  crates(4.08*s,21.09*s,3,s,0,1);crates(4.02*s,22.075*s,1,0,1,1)
  crates(2.61*s,21.985*s,1,0,1,1)
  fence(3.333*s,21.735*s,9,1,1.81)
  angledFence(3.333*s,22.74*s,5.87*s,20.53*s)
  fence((red?5.431:3.58)*s,red?27.645:-25.65,red?17:10,1,1.91)
  if(red){crates(4.786,28.33,3,0,-1,1);crates(3.8,27.27,1)}
  else crates(5.1,-24.97,3,1,0,1)
  crates((depotOffset(s)-2.92)*s,24.26*s,2,s,0,1)
  crates(-11.48*s,21.31*s,2,0,s)
  crates(10.64*s,5.82*s,2,0,-s,1)
  crates(15.8*s,8.12*s,2,0,s,1)
  crates(12.85*s,21.3*s,1,0,1,1)
  crates(-16.03*s,7.29*s,1)
  crates(-6.29*s,2.77*s,1,0,1,1)
  // On the short street keep a gap beside the rail and the medicine cabinet.
  fence(13.47*s,4.2*s,13,0,1.68);fence(18.36*s,4.2*s,16,0,1.68)
  fence(11.97*s,4.73*s,5,1,1.68)
  fence(15.46*s,12.93*s,12,0,1.86)
  lamp(-2.52*s,19.58*s);lamp(2.87*s,8.19*s);lamp(-16.17*s,3.17*s)
  for(const [x,z,type,y] of refills)pickup((x===baseX?depotOffset(s):x)*s,z*s,type,y)
 }
 for(const s of [-1,1]){
  for(const z of [7.17,17.7]){
   for(let k=0;k<12;k++){
    const pt=i=>[(-3.84+.65*i)*s,5.04-.866*Math.sin(PI*i/12),(z-.114*i)*s]
    beam(root,dark,pt(k),pt(k+1),.018,.018,4)
   }
  }
 }
 for(const [x,z] of endAmmo)pickup(x,z,'ammo')
 // The rail follows the irregular playable outline including the two cabs.
 for(let i=0;i<perimeter.length;i++){
  const [x,z]=perimeter[i],[u,t]=perimeter[(i+1)%perimeter.length]
  const dx=u-x,dz=t-z,length=Math.hypot(dx,dz)
  const n=Math.ceil(length/2.36)
  for(let j=0;j<n;j++)box(root,wood,x+j*dx/n,.93,z+j*dz/n,.192,1.86,.192)
  for(let j=0;j<3;j++)beamBox(root,planks[2],[x,.37+.54*j,z],[u,.37+.54*j,t],.117,.316)
  const count=dx&&dz?Math.ceil(length/.346):1
  for(let j=0;j<count;j++){
   const w=(j+.5)/count
   solid(x+dx*w,z+dz*w,Math.abs(dx/count)+.111,Math.abs(dz/count)+.111,7,0,'border')
  }
 }
 // Central fountain with a stone lip and two tiers.
 const a=group(root);a.scale.set(1.218,1,1.218)
 for(let [y,r,h,c] of [[.08,1.71,.16,stone],[.41,1.52,.62,0xc4c4be],[.77,1.64,.17,cream],[.86,1.42,.02,0x46bacc],[1,.31,.57,stone],[1.34,.82,.12,cream],[1.58,.171,.48,stone],[1.84,.42,.093,cream]])cyl(a,c,0,y,0,r,h,24)
 for(let i=0;i<12;i++){
  const b=group(a);b.rotation.y=i*tau/12
  for(let k=0;k<6;k++){
   let point=j=>[.36+j*.152,1.89+.137*j-.051*j*j,0]
   beam(b,0x82e3ff,point(k),point(k+1),.029,.024,5)
  }
 }
 for(let j=-4;j<=4;j++)solid(0,j*.403,2*Math.sqrt(1.93**2-(j*.403)**2),.417,.86)
 solid(0,0,.694,.694,1.91)
 for(const sign of [-1,1])for(const [tx,tz] of [[-20.7,6.22],[-20.12,20.9],[-16.33,26.2],[21.16,19.83],[5.79,34.95],[18.7,35],[-8,38.3],[-15,37.5],[26.84,16.23],[29.16,17.74],[-29.1,13.05]]){
  const x=tx*sign,z=tz*sign,y=3.71+rand()*2.4
  cyl(root,0x624636,x,y/2,z,.44,y,8,.19)
  for(let j=0;j<12;j++){
   let q=rand()*tau,r=rand()*2.56
   ball(root,choice([0xa4d538,0x94c332,0xcdde45,0x75b331]),x+r*Math.cos(q),y+rand()*2,z+r*Math.sin(q),1.94,2,1.93,7)
   if(j%2===1)ball(root,choice([0xccf552,0x89d330,0x9ed13d]),x+r*Math.cos(q)*1.37,y+1+rand()*1.89,z+r*Math.sin(q)*1.37,1.49,1.39,1.48,7)
  }
 }
 for(let s of [-1,1]){
  let x=s*39,z=s*15.84
  ball(root,0x88a244,x,0,z,13.5,4,15,18)
  cyl(root,cream,x,7.2,z,3.24,14.4,24,1.94)
  for(let [h,r] of [[9.5,2.54],[13.9,2.21],[14.42,2.3]])cyl(root,wood,x,h,z,r,.26,24)
  cyl(root,0xac523d,x,15.7,z,2.37,2.53,18,0)
  box(root,0x2e3748,x-2.24*s,11.45,z,.31,1.27,.75)
  const turn=group(scene,x-2.84*s,13.75,z);turn.rotation.y=-s*PI/2
  let b=group(turn)
  b.rotation.z=.44
  cyl(b,0x403334,0,0,0,.51,.94,16).rotation.x=PI/2
  for(let j=0;j<4;j++){
   let f=group(b);f.rotation.z=j*PI*.5
   box(f,wood,0,2.39,0,.21,4.76,.165)
   for(let k=0;k<8;k++)box(f,planks[2],.31,1.21+k*.421,0,.96,.375,.13)
  }
  rotors.push(batch(b,1))
 }
 for(const s of [-1,1]){
  for(let j=0;j<5;j++){
   ball(root,j%2?0x68987a:0x75a053,s*(43+4*Math.cos(j)),.6,j*20-40,18,6+j%3,18,12)
  }

  for(let j=0;j<260;j++){
   const x=(26.26+(j*1.593)%5)*s,z=(j*.713)%60-30
   const h=.55+.19*Math.sin(j*.185)
   beam(root,0xffce56,[x,.34,z],[x+.12,h+.42,z],.074,.043,4)
  }
 }
 box(root,0x94a65b,0,-.16,0,178,.22,178)
 for(let i=0;i<132;i++){
  let b=choice(blocks)
  if(b.tag!=='wall'&&b.tag!=='fence'&&b.tag!=='box')continue
  let x=b.x0+rand()*b.w,z=(rand()<.5?b.z0-.12:b.z1+.12)
  for(let j=0;j<23;j++){
   let u=x+rand()*.63,d=z+rand()*.19
   beam(root,choice([0xadc943,0x769623,0xe4d866]),[u,0,d],[u+rand()*.23-.11,.105+rand()*.22,d+.04],.03,0,3)
  }
 }
 lights.finish();ground(scene,blocks);batch(root)
 return {blocks,supplies,skybox,rotors,lights,perimeter}
}

export function makePickup(scene,supplies,x,z,type,y=0){
  let a=group(scene,x,y+.52,z)
  if(type==='heal'){
   box(a,cream,0,0,0,.69,.48,.395,.067)
   box(a,dark,0,.296,0,.31,.133,.112,.026)
   for(let j of [-1,1]){
    cyl(a,0xe63732,0,0,j*.21,.202,.073,20).rotation.x=PI/2
    for(let i=0;i<2;i++)box(a,0xfff8e2,0,0,.26*j,.271,.081,.035).rotation.z=i*PI/2
   }
  }else{
   box(a,0x485531,0,0,0,.62,.347,.42,.05)
   for(let j of [-1,1])box(a,0xbe8f44,.219*j,0,0,.057,.402,.451)
   for(let j of [-1,0,1])cyl(a,0xf9c04d,j*.12,.076,0,.052,.46,8)
  }
  supplies.push({x,y,z,type,mesh:batch(a,1),cd:0})
 }
