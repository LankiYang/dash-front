import {T,PI,tau,rng,group,box,cyl,ball,beam,beamBox,batch,canvas,put,flat,paint} from './mesh.js'
import {mesaEdge,mesaLayout,mesaLoot,pad} from './mesaPlan.js'
import {timber,wall,glass,sky} from './surfaces.js'
import {makePickup} from './world.js'
const iron=0x423842,coal=0x292933,brass=0xe7993b,steel=0x795957
const teal=0x28787f,pearl=0xffedd0,orange=0xb34429,straw=0xfabb52
const wood=paint(0xb86a39,timber),ash=paint(0x734634,timber)
const clay=paint(0xe39356,wall),lime=paint(0xffce8b,wall)
function sign(line,sub,f='#ffe69b',base='#18444a'){
 const tex=canvas(640,196,(c,w,h)=>{
  c.fillStyle=base;c.fillRect(0,0,w,h);c.strokeStyle=f;c.lineWidth=6
  c.beginPath();c.moveTo(28,10);c.lineTo(w-28,10);c.lineTo(w-10,33);c.lineTo(w-10,h-33);c.lineTo(w-28,h-10);c.lineTo(28,h-10);c.lineTo(10,h-33);c.lineTo(10,33);c.closePath();c.stroke()
  c.fillStyle=f;c.textAlign='center';c.font='italic 900 87px sans-serif';c.fillText(line,320,108,451)
  c.font='bold 34px sans-serif';c.fillText(sub,320,158,490)
  for(const k of [53,w-53]){
   c.beginPath()
   for(let i=0;i<16;i++){const r=i%2?9:24;c.lineTo(k+Math.cos(i*PI/8)*r,96+Math.sin(i*PI/8)*r)}
   c.fill()
  }
 })
 return paint(0xffffff,tex)
}
const art=[sign('赤沙驿站','S U N S E T   •   1 7'),sign('EXPRESS','C A N Y O N   R A I L','#ffeeae','#8d2424'),
 sign('西 坡','W E S T   P A S S','#fff2c1','#a3341f'),sign('东 坡','E A S T   P A S S'),
 sign('◀   红 队   ▶','R E D   •   D E P O T','#ffeeab','#a1281c'),sign('◀   蓝 队   ▶','B L U E   •   D E P O T','#fff4c0','#14598f')]
function plaque(a,m,x,y,z,w,h,r=0){
 const u=group(a,x,y,z);u.rotation.y=r
 box(u,iron,0,0,0,w+.1,h+.1,.137)
 put(u,new T.PlaneGeometry(w,h),m,0,0,.071)
}
function ground(scene){
 const dice=rng(345885),tex=canvas(1680,2320,(c,w,h)=>{
  c.fillStyle='#de985a';c.fillRect(0,0,w,h)
  for(let i=0;i<29000;i++){
   const x=dice()*w,y=dice()*h
   c.fillStyle=i%3?'#9e51371b':'#ffda951c'
   c.beginPath();c.ellipse(x,y,1+dice()**4*74,1+dice()**4*29,-.48,0,tau);c.fill()
  }
  c.scale(40,40);c.translate(21,29)
  for(const i of [1,-1]){
   c.fillStyle='#99613c';c.fillRect(9.58*i-1.36,-29,2.72,58)
   c.fillStyle='#b8794e';c.fillRect(9.58*i-1.28,-29,2.56,58)
   for(let z=-29;z<29;z+=.7){
    c.fillStyle='#71433c';c.fillRect(9.58*i-1.2,z,2.4,.24)
    c.fillStyle='#855046';c.fillRect(9.58*i-1.2,z,2.4,.14)
   }
   for(const t of [1,-1]){
    const x=9.58*i+.79*t;c.fillStyle='#543b31';c.fillRect(x-.12,-29,.24,58)
    c.fillStyle='#b89670';c.fillRect(x-.061,-29,.122,58)
   }
   for(const z of [0,-20.5,20.5]){
    for(let j=0;j<8;j++){
     c.fillStyle=['#bc7042','#c2794a','#c98754'][j%3];c.fillRect(9.58*i-1.43,z-1.7+j*.412,2.86,.377)
    }
   }
   for(let j=0;j<1050;j++){
    const x=i*(dice()*17+2),z=(dice()-.5)*56
    c.fillStyle=j%2?'#74383439':'#ffe08e59'
    c.fillRect(x,z,.022+dice()*.109,.024+dice()*.043)
   }
  }
  function ring(x,z,r,fill,linewidth=.12){
   c.strokeStyle=fill;c.lineWidth=linewidth;c.beginPath();c.arc(x,z,r,0,tau);c.stroke()
  }
  c.fillStyle='#bf6644';c.beginPath();c.arc(0,0,4.3,0,tau);c.fill()
  for(const [r,t] of [[4.3,.16],[3.92,.22],[2.69,.11],[1.39,.31]])ring(0,0,r,'#f5bf73',t)
  for(let j=0;j<24;j++){
   c.save();c.rotate(j*PI/12);c.fillStyle='#f5bd70';c.beginPath()
   c.moveTo(-.27,2.85);c.lineTo(0,3.63);c.lineTo(.27,2.85);c.closePath();c.fill()
   if(j%3===0){c.fillRect(-.12,1.64,.24,.83);c.fillRect(-.084,.25,.168,.84)}
   c.restore()
  }
  ring(0,pad.z,pad.r,'#f5ce84',.19)
  c.fillStyle='#eebe7a';c.textAlign='center';c.textBaseline='middle';c.font='900 5px sans-serif';c.fillText('H',0,pad.z+.2)
  for(let i=0;i<5832;i++){c.fillStyle=i%2?'#8e47222c':'#ffde8c20';c.fillRect(dice()*42-21,dice()*58-29,.07,.054)}
 })
 const plane=put(scene,new T.PlaneGeometry(42.8,58.8),paint(0xffffff,tex),0,-.012,0)
 plane.rotation.x=-PI/2;plane.receiveShadow=true
}
function wagons(a,b){
 const full=b.tag==='railcar',d=b.d,w=b.w,h=b.h,tone=b.tone>0?orange:teal
 const deck=full?.73:.61
 box(a,coal,0,.42,0,w-.23,.41,d-.23)
 box(a,wood,0,deck,0,w,.186,d)
 for(const sign of [-1,1]){
  for(const j of [-1,1])for(const i of [-1,1]){
   const x=sign*(w/2-.3),z=j*(d/2-1.13)+.416*i
   cyl(a,iron,x,.36,z,.36,.24,15).rotation.z=PI/2
   cyl(a,steel,x+.137*sign,.36,z,.247,.065,14).rotation.z=PI/2
   cyl(a,brass,x+.199*sign,.36,z,.096,.079,10).rotation.z=PI/2
  }
  box(a,iron,sign*(w/2-.111),deck-.13,0,.155,.21,d)
  for(let j=-3;j<=3;j++){
   const z=j*d/7
   box(a,iron,sign*(w/2-.033),(deck+h)/2,z,.103,h-deck-.19,.14)
   for(const y of [deck+.23,h-.226])box(a,brass,sign*(w/2+.015),y,z,.053,.087,.088)
  }
  if(full){
   const x=sign*w/2
   box(a,wood,x,1.76,.12,.15,1.92,2.09)
   for(const j of [-1,1]){
    beamBox(a,straw,[x+sign*.11,.92,-.83*j],[x+sign*.11,2.61,.83*j],.093,.12)
    for(let k=0;k<5;k++)box(a,iron,x-.025,1.1+.284*k,j*(d/2-.35),.128,.065,.47)
   }
   plaque(a,art[1],x+sign*.144,1.89,-d/4,.23*d,.68,sign*PI/2)
  }
 }
 const count=full?9:5
 for(let i=0;i<count;i++)box(a,i%2?tone:tone===orange?0xb24b2c:0x38868d,0,deck+(i+.51)*(h-deck)/count,0,w-.12,(h-deck)/count-.015,d-.18)
 for(const sign of [-1,1])box(a,iron,0,h-.111,sign*(d/2-.12),w,.203,.221)
 if(full){
  box(a,iron,0,h-.054,0,w+.15,.17,d+.07)
  box(a,0x79645c,0,h+.048,0,w-.39,.11,d-.07)
  for(let j=-4;j<=4;j++)box(a,steel,0,h+.104,j*.84,w-.32,.049,.085)
  for(const i of [-1,1])for(const j of [-1,1])box(a,brass,i*(w*.5-.21),h+.09,j*(d*.5-.22),.21,.023,.208)
 }else{
  const dice=rng(277)
  for(let j=0;j<30;j++)cyl(a,j%3?coal:iron,(dice()-.5)*2.4,h-.164,(dice()-.5)*(d-.7),.3+dice()*.22,.32,6,.123)
 }
}
function house(o,b,lamps){
 const {w,h,d}=b
 const plaster=b.tone<0?lime:clay,col=b.tone<0?teal:orange
 box(o,plaster,0,h/2,0,w,h,d,.088)
 box(o,ash,0,h-.19,0,w+.157,.25,d+.13)
 box(o,lime,0,h+.033,0,w+.202,.21,d+.108)
 for(let i=0;i<4;i++){
  const q=group(o),ww=i%2?d:w,z=(i%2?w:d)/2+.018;q.rotation.y=i*PI*.5
  box(q,col,0,.34,z,ww,.69,.108)
  for(let j=1,n=Math.max(1,Math.floor(ww/2.23));j<=n;j++){
   const x=ww*(j/(n+1)-.5)
   box(q,ash,x,2.32,z,1.29,1.89,.185)
   box(q,glass,x,2.35,z+.109,1.024,1.57,.056)
   box(q,wood,x,2.36,z+.151,.07,1.69,.091)
   box(q,wood,x,2.58,z+.142,1.16,.075,.083)
   box(q,lime,x,1.41,z+.06,1.54,.21,.31)
   for(const s of [-1,1])box(q,col,x+s*.769,2.3,z+.064,.245,1.77,.139)
  }
  for(let k=-ww/2+.4;k<ww/2;k+=1.24)cyl(q,ash,k,h-.588,z,.113,.412,9).rotation.x=PI/2
 }
 if(w>7){cyl(o,col,w*.18,h+.6,0,.287,1.59,7);cyl(o,ash,w*.18,h+1.41,0,.372,.24,7)}
}
function tower(a){
 for(const i of [-1,1]){
  for(const j of [-1,1])beamBox(a,ash,[i*1.277,.3,j*1.26],[i*.896,4.78,j*.891],.271,.264)
  for(let j=0;j<2;j++){
   const side=group(a);side.rotation.y=(i<0?PI:0)+j*PI/2
   for(const t of [-1,1])beamBox(side,wood,[t*1.24,.72,1.2],[-t*.94,4.69,.94],.18,.16)
  }
 }
 box(a,wood,0,4.69,0,3.5,.37,3.5)
 cyl(a,wood,0,6.12,0,1.535,2.65,20,1.421)
 for(const j of [0,1,2])cyl(a,iron,0,5.06+j*1.086,0,1.57-j*.045,.156,20)
 cyl(a,teal,0,7.89,0,1.91,.978,16,.278);ball(a,brass,0,8.51,0,.207)
 for(const sign of [-1,1])plaque(a,art[0],0,6.15,sign*1.568,2.33,.742,sign>0?0:PI)
}
function buildProp(root,b,lamps){
 const {tag,x,z,w,h,d,y,tone}=b,a=group(root,x,y,z)
 const bcol=tone>0?orange:teal
 switch(tag){
  case 'ore':case 'railcar':wagons(a,b);break
  case 'water':tower(a);break
  case 'house':house(a,b,lamps);break
  case 'station':
   box(a,lime,0,h/2,0,w,h,d);box(a,bcol,0,.6,0,w+.044,1.2,d+.052)
   if(z*tone<24&&w>4){
    a.rotation.y=tone>0?PI:0
    plaque(a,art[0],0,2.24,.34,3.81,1.21)
    plaque(a,art[tone>0?4:5],0,2.29,-.34,4.34,1.25,PI)
    for(const i of [-1,1]){
     box(a,ash,i*w/2,2.21,0,.21,4.48,.78)
     box(a,wood,i*5.166,1.8,0,.214,3.64,.777)
    }
   }
   if(w>13){
    a.rotation.y=tone>0?PI:0
    for(const j of [-2,-1,0,1,2]){
     box(a,iron,2.46*j,2.27,.29,1.8,2.34,.139)
     box(a,wood,2.46*j,2.24,.396,1.55,2.14,.151)
     box(a,bcol,2.46*j,2.5,.497,1.33,.728,.106)
    }
   }
   break
  case 'roof':
   box(a,bcol,0,h/2,0,w,h,d)
   box(a,lime,0,.09,0,w+.22,.21,d+.24)
   box(a,wood,0,h-.03,0,w+.26,.22,d+.16)
   a.rotation.y=tone>0?PI:0
   box(a,lime,0,.876,2.28,5,1.63,1.674)
   box(a,bcol,0,1.761,2.24,5.28,.245,1.771)
   plaque(a,art[0],0,1.16,3.133,4.49,1.42)
   break
  case 'lintel':
   box(a,clay,0,h/2,0,w,h,d)
   box(a,wood,0,.14,0,w,.28,d+.26)
   for(const sign of [-1,1]){
    for(const j of [-3,-2,-1,0,1,2,3])box(a,ash,sign*3.99+j*.34,.24,.29*tone,.156,.13,.38)
    lamps(x+sign*3.96,y-.062,z+.99*tone)
   }
   break
  case 'stall':{
   const n=12
   box(a,wood,0,.883,0,w,1.762,d)
   box(a,ash,0,1.63,0,w+.096,.212,d+.142)
   for(let j=0;j<n;j++){
    const r=j%2?pearl:bcol
    box(a,r,(j-(n-1)*.5)*w/n,2.16,0,w/n+.002,.24,d+.245).rotation.x=-.04
    for(const side of [-1,1])ball(a,r,(j-(n-1)*.5)*w/n,2.002,(d/2+.083)*side,w/n/2,.275,.079,8)
   }
   for(const i of [-1,1])for(const j of [-1,1])box(a,ash,i*(w/2-.09),1.167,j*(d/2-.09),.17,2.34,.17)
   for(const i of [-1,1])plaque(a,art[x>0?3:2],0,1.094,i*(d/2+.036),2.38,.733,i>0?0:PI)
   break
  }
  case 'pillar':
   box(a,clay,0,h/2,0,w-.17,h,d-.17,.045)
   for(const j of [.21,.74,3.2,5.16,5.6])box(a,j===.74||j===5.16?teal:lime,0,j,0,w,.365,d)
   box(a,orange,0,5.827,0,w+.14,.163,d+.142)
   box(a,brass,0,5.999,0,w-.48,.179,d-.5)
   break
  case 'arch':
   box(a,lime,0,h/2,0,w,h,d)
   for(const sign of [-1,1]){
    for(let j=0;j<9;j++)box(a,j%2?clay:bcol,sign*w*.5,.5,j*.52-2.08,.106,.345,.318).rotation.x=PI/4
    box(a,wood,sign*w*.5,1.26,0,.22,.19,d)
   }
   box(a,bcol,0,1.77,0,w+.244,.2,d+.25)
   break
  case 'bale':
   box(a,straw,0,h/2,0,w,h,d,.121)
   for(const s of [-1,1]){
    for(const i of [-1,0,1])box(a,i?0xa77a3f:0xf9cc71,0,.47*h+i*.21,d*.497*s,w-.039,.047,.033)
    box(a,wood,s*w*.255,h/2,0,.095,h+.04,d+.043)
   }
   break
  case 'border':
   box(a,clay,0,h/2,0,w,h,d)
   box(a,lime,0,h-.083,0,w+.117,.263,d+.089)
   if(d>w){
    for(let i=-27;i<=27;i+=4.5){
     box(a,ash,0,h/2,i,.88,h+.37,.37)
     box(a,teal,0,h+.285,i,.932,.285,.48)
    }
   }
   break
  case 'step':
   box(a,ash,0,h/2,0,w,h,d)
   box(a,wood,0,h-.05,0,w+.102,.088,d+.002)
   break
  case 'loft':
   box(a,clay,0,h/2,0,w,h,d)
   box(a,wood,0,h-.119,0,w+.12,.213,d+.065)
   for(const j of [-1,0,1])box(a,ash,-tone*(w*.5-.05),h/2,j*3.81,.23,h,.25)
   break
  default:
   box(a,clay,0,h*.5,0,w,h,d)
   box(a,lime,0,h-.095,0,w+.11,.169,d+.13)
 }
}
function scenery(root){
 const dice=rng(1718)
 box(root,0xca794b,0,-.408,0,153,.44,158)
 for(let j=0;j<39;j++){
  const t=tau*(j+dice()*.45)/39,r=47+dice()*14
  const a=group(root,(r-7)*Math.cos(t),0,r*Math.sin(t))
  a.rotation.y=dice()*1.3
  const radius=dice()*5+4.57,n=6+j%4,H=9+14*dice()
  let y=-.85
  const hues=[0x994333,0xbd5437,0xda7643,0xf3a557,0xc65439,0xad4935,0xc45531,0xf6a863]
  for(let i=0;i<8;i++){
   const k=H*[.39,.12,.035,.032,.204,.1,.082,.037][i],w=radius*[1,.8,.75,.743,.71,.605,.56,.52][i]
   cyl(a,hues[i],0,y+k/2,0,w,k+.037,n,w-(i===0?.196:i===4?.099:.026)*radius)
   y+=k
  }
 }
 for(let j=0;j<44;j++){
  const s=j%2===0?1:-1
  const x=(22+dice()*4.64)*s,z=(dice()-.5)*56,h=2.15+dice()*4.9
  const c=group(root,x,0,z);c.rotation.y=dice()*PI
  cyl(c,0x63874c,0,h*.5,0,.294,h,8,.21);ball(c,0x58944a,0,h,0,.208,.22,.21,8)
  for(const side of [-1,1]){
   const y=h*(.34+dice()*.27)
   beam(c,0x498555,[0,y,0],[side*.66,y+.23,0],.156,.17,8)
   cyl(c,0x629954,side*.66,y+.64,0,.174,.849,8,.149)
   ball(c,0x69a14f,side*.66,y+1.064,0,.148,.18,.15,8)
  }
 }
}
function festoon(root,sign){
 const z=sign*3.04,points=[]
 for(let i=0;i<=16;i++){
  const x=(i-8)*.681,y=6.31-1.14*(1-(x/5.45)**2)
  points.push([x,y,z])
  if(!i)continue
  beam(root,coal,points[i-1],points[i],.026,.026,5)
  const triangle=group(root,x-.347,y-.07,z)
  triangle.rotation.z=(y-points[i-1][1])*.9
  triangle.rotation.x=.23*sign*Math.sin(i+z)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute([-.28,0,0,0,-.75,.06,.28,0,0,.28,0,0,0,-.75,.06,-.28,0,0],3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(new Array(12).fill(0),2))
  geom.computeVertexNormals()
  put(triangle,geom,[teal,brass,orange,pearl][(i+sign+1)%4],0,0,0)
 }
}
export function buildMesa(scene){
 const blocks=mesaLayout(),root=group(scene),skybox=sky(scene),supplies=[],rotors=[]
 root.name='赤沙驿站'
 const nightGroup=group(scene),lampMat=flat(0xf8ad47)
 const lights={
  set(night){
   skybox.material.uniforms.night.value=+night;nightGroup.visible=night
   for(const o of skybox.children)o.material.color.set(night?0x493681:0xffeacc)
   lampMat.color.set(night?0xffef98:0xfdb849)
  }
 }
 function lamp(x,y,z){
  const light=new T.PointLight(0xff9836,8.2,8.5,1.46)
  light.position.set(x,y-.1,z);nightGroup.add(light)
  beam(root,coal,[x,y,z],[x,y+1.49,z],.036)
  cyl(root,lampMat,x,y,z,.132,.29,12);cyl(root,iron,x,y+.185,z,.24,.166,12,.091)
 }
 for(const b of blocks)buildProp(root,b,lamp)
 for(const s of [-1,1]){
  festoon(root,s);lamp(-s*4.34,3.21,s*2.66)
 }
 scenery(root);ground(scene);batch(root)
 for(const s of [1,-1])for(const [x,z,type,y] of mesaLoot)makePickup(scene,supplies,s*x,s*z,type,y)
 return {blocks,supplies,skybox,rotors,lights,perimeter:mesaEdge}
}
