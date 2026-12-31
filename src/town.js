import {depotOffset,baseZ} from './townPlan.js'
import {T,PI,group,box,cyl,beamBox,shape,canvas,put,flat,paint,ball} from './mesh.js'
import {wall,roof,timber} from './surfaces.js'
const floor=0xb7b2ac,cream=0xffecd0,iron=0x223244,dark=0x142737
const board=paint(0x804731,timber),chalk=paint(0xefd6aa,wall)
const sign=(label,col)=>new T.MeshBasicMaterial({map:canvas(256,72,c=>{
 c.fillStyle='#253343';c.fillRect(0,0,256,72)
 c.fillStyle=col;c.fillRect(5,5,246,62);c.fillStyle='#fffee7';c.textAlign='center';c.font='900 58px Arial';c.fillText(label,128,57)
})})
const locked=sign('LOCK','#b52736'),opened=sign('OPEN','#09865e')
const panel=new T.PlaneGeometry(1,1)
const stop=new T.MeshBasicMaterial({map:canvas(128,128,c=>{
 c.strokeStyle='#de2b24';c.lineWidth=8;c.beginPath();c.arc(64,64,54,0,2*PI);c.stroke()
 c.beginPath();c.moveTo(27,27);c.lineTo(101,101);c.stroke()
 c.fillStyle='#d33720';c.fillRect(50,53,37,34)
 for(let i=0;i<4;i++)c.fillRect(50+10*i,32+Math.abs(i-1)*4,7,24)
 c.translate(50,66);c.rotate(-.77);c.fillRect(-5,-20,8,25)
}),transparent:true,depthWrite:false})
// Vehicle-local X points to the outside lane. Rotate the whole layout, including its collision boxes, at the other spawn.
export function garage(root,scene,s,solid){
 const baseX=depotOffset(s)
 const a=group(root,baseX*s,0,baseZ*s);a.rotation.y=s===1?0:PI
 const stripe=s===1?0xe13639:0x1583cf,sill=s===1?0x982338:0x16558c
 const hit=(x,z,w,d,h,y=0,tag='base')=>solid((baseX+x)*s,(baseZ+z)*s,w,d,h,y,tag)
 function part(x,z,w,d){
  box(a,stripe,x,.525,z,w,.87,d)
  box(a,0xd7e5ee,x,2.12,z,w,2.32,d)
  box(a,iron,x,.16,z,w+.024,.087,d+.03)
  box(a,sill,x,.97,z,w+.045,.132,d+.045)
  hit(x,z,w,d,3.27)
 }
 // Two accessible exits, with an opposing locked hatch.
 part(0,3,8,.28);part(3.87,0,.26,6)
 for(let j of [-1,1]){
  part(-3.87,j*2.145,.26,1.71)
  part(j*2.72,-3,2.58,.26)
  box(a,dark,j*2.72,1.83,-3,1.99,1.25,.38,.055)
  box(a,0x70aaca,j*2.72,1.83,-3,1.73,1.04,.405)
  box(a,0xacc9d3,j*2.72,2.18,-3,1.73,.10,.415)
  box(a,iron,-3.87,1.82,j*2.15,.39,1.16,1.31,.055)
  box(a,0x83b1d2,-3.87,1.82,j*2.15,.415,1,.99)
  for(let x of [-1,1]){
   cyl(a,0x1b2734,x*3.9,.5,j*2.17,.546,.49,16).rotation.z=PI/2
   cyl(a,0x61768b,x*4.16,.5,j*2.17,.314,.08,12).rotation.z=PI/2
   cyl(a,iron,x*4.204,.5,j*2.17,.17,.06,8).rotation.z=PI/2
  }
  box(a,iron,2.275,.33,1.59*j,2.71,.63,1.08)
  box(a,stripe,2.275,.35,1.59*j,2.73,.47,1.12)
  box(a,0x455b70,2.275,.71,1.59*j,2.72,.17,1.15,.055)
  hit(2.275,1.59*j,2.72,1.12,.79,0,'bench')
  const rack=group(a,3.66,1.88,j*1.5)
  box(rack,dark,0,0,0,.21,1.67,1.86)
  box(rack,sill,-.12,0,0,.15,1.2,1.7)
  for(let i=-1;i<2;i++){
   cyl(rack,0x7493a7,-.23,.01,.47*i,.205,.094,14).rotation.z=PI/2
   cyl(rack,iron,-.29,.01,.47*i,.161,.075,14).rotation.z=PI/2
   cyl(rack,0x40536d,-.34,.01,.47*i,.076,.04,14).rotation.z=PI/2
   box(rack,0x567381,-.18,.59+i*.099,0,.12,.05,1.56)
  }
  const front=put(a,panel,opened,0,2.97,-3+j*.17)
  front.scale.set(1.15,.34,1);front.rotation.y=j<0?PI:0
  const side=put(a,panel,opened,-3.87+j*.17,2.97,0)
  side.rotation.y=j*PI/2;side.scale.set(1.15,.34,1)
  box(a,flat(0xbde8ff),0,3.128,j*1.37,1.42,.054,.45)
 }
 box(a,iron,0,2.98,-3,2.94,.57,.32)
 box(a,iron,-3.87,2.98,0,.32,.57,2.62)
 for(let [x,z,w,d] of [[-3.87,0,.32,2.63],[0,-3,2.94,.32]])hit(x,z,w,d,.59,2.67,'lintel')
 for(let i=0;i<3;i++){
  box(a,iron,-4.14-i*.243,.074-i*.02,0,.245,.046,2.5)
  box(a,0x526676,-4.14-i*.243,.099-i*.02,0,.199,.014,2.47)
 }
 box(a,0x4b606f,0,.044,0,7.95,.088,6)
 box(a,0xabb9c6,0,3.25,0,8.19,.24,6.28)
 box(a,stripe,0,3.46,0,8,.28,6,.124)
 box(a,0xdef0f4,0,3.621,0,6.73,.095,5.58,.036)
 for(const i of [-1,1]){
  box(a,stripe,3.36*i,3.69,0,.22,.098,5.55)
  box(a,iron,0,3.69,i*2.54,6.69,.08,.11)
 }
 for(let i=-3;i<=3;i++)box(a,0x80909e,0,3.684,.632*i,5.06,.02,.019)
 cyl(a,iron,0,3.792,0,1.34,.24,24)
 cyl(a,0x9eafbb,0,3.952,0,1.217,.13,24)
 cyl(a,stripe,0,4.062,0,.967,.094,24)
 cyl(a,iron,0,4.128,0,.725,.076,24)
 for(let i=-2;i<=2;i++)box(a,0x778792,0,4.178,.222*i,i===0?1.35:1.12,.029,.112)
 box(a,0x8897a8,2,3.745,0,1.12,.27,1.8,.07)
 for(let j=-2;j<=2;j++)box(a,iron,2,3.885,j*.284,1.28,.033,.126)
 box(a,dark,-1.55,1.69,2.83,2.25,2.31,.12)
 box(a,0xabcee2,-1.55,1.69,2.75,2,2.02,.07)
 box(a,sill,-1.55,.63,2.68,2.11,.94,.13)
 const f=put(a,panel,locked,-1.55,2.96,2.74);f.rotation.y=PI;f.scale.set(1.15,.34,1)
 const g=put(a,panel,stop,-1.55,1.76,2.68);g.rotation.y=PI;g.scale.set(1.45,1.45,1)
 box(a,iron,1.47,1.69,2.78,1.84,.89,.18)
 for(let j=-2;j<=2;j++)box(a,0x526c82,1.47,1.74+.146*j,2.66,1.74,.07,.13)
 for(let i=-2;i<=2;i++){
  box(a,dark,0,.091,i*1.19,7.6,.005,.018)
  box(a,dark,i*1.44,.091,0,.021,.005,6)
 }
 // Projecting tractor cab behind the supply compartment.
 box(a,0x29333f,0,.53,4.47,3.62,.99,2.98,.1)
 box(a,stripe,0,1.19,4.47,3.7,.668,3.03,.09)
 box(a,0x476074,0,1.927,4.4,3.39,1.01,2.73,.08)
 box(a,0xebe8df,0,2.562,4.47,3.91,.32,3.08,.11)
 for(const j of [-1,1]){
  box(a,iron,j*.82,2.73,4.39,.054,.035,2.32)
  cyl(a,0x19202b,j*1.78,.56,4.8,.636,.375,16).rotation.z=PI/2
  cyl(a,0x8796a1,j*1.98,.56,4.8,.343,.08,14).rotation.z=PI/2
  box(a,0xa8b6c1,j*1.38,3.64,-.48,.12,.089,3.55)
  box(a,iron,j*2.86,3.72,-.1,.84,.13,2.22)
  for(let k=-2;k<=2;k++)box(a,0x50687a,j*2.86,3.80,k*.35,.77,.035,.162)
 }
 hit(0,4.55,3.9,3.02,2.736,0,'cab')
 hit(0,0,8,6,.47,3.13,'roof')
 const light=new T.PointLight(0xacddff,11,6,1.6);light.position.set(baseX*s,2.82,baseZ*s);scene.add(light)
}
// Two flights meet an open stone gallery. The large bays beneath the deck
// have separate foot-level collision so they remain walkable in both axes.
export function terrace(root,s,solid){
 const a=group(root);a.rotation.y=s>0?0:PI
 const blue=paint(s>0?0x49889c:0x627791,wall),cap=0xf2e7ce
 function slab(x,z,w,d,y,h,material,tag){
  box(a,material,x,y+h/2,z,w,h,d)
  solid(x*s,z*s,w,d,h,y,tag)
 }
 slab(-8.48,4.84,10.82,2.74,2.59,.323,blue,'landing')
 for(let j=0;j<4;j++)for(let i=0;i<16;i++)
  box(a,(i+j)%3===0?0xddd5c8:0xe7e0d5,-13.55+.677*i,2.915,3.816+.676*j,.67,.016,.67)
 function arch(x,z,w,across=false){
  const n=group(a,x,0,z),r=w/2-.14
  n.rotation.y=across?PI/2:0
  const curve=[[ -w/2,2.71 ],[-w/2,1.96]]
  for(let j=0;j<=14;j++)curve.push([-r*Math.cos(j*PI/14),1.96+.55*Math.sin(j*PI/14)])
  curve.push([w/2,1.96],[w/2,2.71])
  shape(n,blue,curve,.29,.015)
  for(let j=0;j<14;j++){
   const pt=k=>[-(r+.012)*Math.cos(k*PI/14),1.96+.563*Math.sin(k*PI/14),0]
   beamBox(n,cap,pt(j),pt(j+1),.107,.37)
  }
  solid(s*x,s*z,across?.31:w,across?w:.31,.64,2.007,'lintel')
 }
 const xs=[-13.74,-11.48,-8.43,-5.49,-3.23]
 for(const [j,x] of xs.entries()){
  for(const z of [3.622,6.057]){
   slab(x,z,.303,.305,0,2.61,chalk,'post')
   box(a,0xa5a7ab,x,.172,z,.355,.34,.36)
   box(a,cap,x,1.946,z,.373,.133,.372)
  }
  if(j)arch((x+xs[j-1])/2,3.622,x-xs[j-1])
  if(j===0||j===4)arch(x,4.84,2.435,true)
 }
 box(a,floor,-8.48,2.738,3.46,10.93,.303,.235)
 box(a,cream,-8.48,2.904,3.438,10.95,.095,.277)
 slab(-8.48,3.578,10.82,.184,2.913,.563,chalk,'parapet')
 box(a,cap,-8.48,3.512,3.575,10.98,.113,.249)
 for(const [x,dir] of [[-4.3,1],[-12.65,-1]]){
  const rail=x+1.121*dir
  slab(rail,4.84,.184,2.74,2.913,.563,chalk,'parapet')
  box(a,cap,rail,3.512,4.82,.235,.113,2.76)
  for(let i=0;i<16;i++){
   const z=11.361-i*.331,h=.181*(i+1)
   slab(x,z,2.121,.331,0,h,0xa09a99,'stairs')
   box(a,0xded8cd,x,h,z,2.133,.048,.335)
   slab(rail,z,.18,.332,0,h+.481,chalk,'rail')
  }
  beamBox(a,floor,[rail,.625,11.53],[rail,3.45,6.2],.207,.158)
  beamBox(a,cap,[rail,.705,11.53],[rail,3.53,6.2],.25,.133)
 }
}
