// Shared world / eye-space mounts for the three specialists. The bore faces
// local -Z. Fixed sections use a single vertex-coloured mesh per moving part.
import {T,PI,tau,v,group,box,ball,cyl,beam,batch,put,canvas,rng,glowTex,clamp} from './mesh.js'
import {windowed} from './easing.js'
const dark=0x0b1520,carbon=0x1a2637,navy=0x24354a,steel=0x536b7f,rim=0x99b1bd,ice=0x58e2f3,
 ivory=0xefe3c9,white=0xfff6e3,bronze=0x9f5129,copper=0xdb8135,bright=0xffcc71,yellow=0xf9ae21,orange=0xdf5422
const cache=new Map(),axes={4:-.835,5:-.598,6:-.427}
function barrel(o,c,z,r,l,n=20,t=r){
 const a=cyl(o,c,0,0,z,r,l,n,t)
 a.rotation.x=PI/2
 return a
}
function sleeve(o,...rings){for(const a of rings)barrel(o,...a)}
function bolt(o,x,y,z,r=.006){
 const a=group(o,x,y,z)
 barrel(a,dark,0,r,.003,10);barrel(a,rim,.002,r*.69,.004,6)
 box(a,carbon,0,0,.004,r,.002,.0009).rotation.z=.58
}
function rail(o,x,y,z,n,gap,w,c=carbon){
 for(let i=0;i<n;i++)box(o,c,x,y,z+gap*i,w,.01,.59*gap)
}
function hoop(o,c,x,y,z,r,t){
 return put(o,new T.TorusGeometry(r,t,6,26),c,x,y,z)
}
function tube(o,c,r,path,n=16){
 return put(o,new T.TubeGeometry(new T.CatmullRomCurve3(path.map(k=>v(...k))),n,r,8),c,0,0,0)
}
function makePart(o,id){
 const q=group(o);q.name=id;return q
}
function grip(body,accent){
 const handle=group(body,0,-.11,.15)
 handle.rotation.x=-.19
 box(handle,dark,0,0,0,.06,.163,.067,.011)
 box(handle,carbon,0,-.014,.005,.067,.11,.072,.012)
 for(let i=0;i<7;i++)box(handle,navy,0,-.057+i*.014,.008,.069,.005,.052)
 box(handle,accent,0,-.078,.003,.073,.014,.081,.004)
 tube(body,steel,.006,[[0,-.059,.03],[0,-.11,.044],[0,-.111,.079],[0,-.105,.137]],9)
 beam(body,accent,[0,-.045,.101],[0,-.094,.083],.008)
}
function base(role){
 const root=group();root.name=['ColdStar','Fireline','Impulse'][role-4]
 const body=makePart(root,'Housing'),mag=makePart(root,'Cartridge'),bolt=makePart(root,'Slide')
 const accent=role===4?ivory:role===5?copper:yellow
 grip(body,accent)
 if(role===4)scopeGun(body,mag,bolt)
 if(role===5)forge(body,mag,bolt)
 if(role===6)driver(body,mag,bolt)
 for(const part of [body,mag,bolt])if(part.children.length)finish(part)
 const muzzle=makePart(root,'Bore');muzzle.position.z=axes[role]
 return root
}
let wear
function finish(part){
 batch(part,2)
 if(!wear)wear=canvas(256,256,ctx=>{
  const rand=rng(703)
  ctx.fillStyle='#faf9f6';ctx.fillRect(0,0,256,256)
  for(let i=0;i<9000;i++){
   ctx.fillStyle=i%3?'#1b223009':'#ffffff2c'
   ctx.fillRect(rand()*256,rand()*256,1+rand()**7*8,rand()+.33)
  }
  for(let i=0;i<185;i++){
   ctx.fillStyle='#1d22352c'
   ctx.save();ctx.translate(rand()*256,rand()*256);ctx.rotate(rand()*2.8)
   ctx.fillRect(0,0,.3+rand(),2+rand()**4*16);ctx.restore()
  }
 },true)
 for(const mesh of part.children){
  const {position:p,normal:n,uv,color}=mesh.geometry.attributes
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   uv.setXY(i,(z+.42*x)*3.22,(y-.7*x+.08*z)*3.22)
   const l=.862+.121*n.getY(i)+.027*Math.cos(98*z)
   color.setXYZ(i,color.getX(i)*l,color.getY(i)*l,color.getZ(i)*l)
  }
  const m=mesh.material.clone()
  m.map=wear;m.onBeforeCompile=mesh.material.onBeforeCompile;m.shininess=29
  mesh.material=m
 }
}
export function makeWeapon(role){
 if(!cache.has(role))cache.set(role,base(role))
 const root=cache.get(role).clone()
 const get=k=>root.getObjectByName(k),mag=get('Cartridge'),slide=get('Slide')
 const move=role===4?starMotion(root,mag,slide):role===5?forgeMotion(root,mag,slide):driverMotion(root,mag,slide)
 function pose(p={}){
  const r=p.reload>0&&p.duration?clamp(1-p.reload/p.duration,0,1):0
  return move(p,p.clock??0,p.since??5,r)
 }
 pose()
 return {root,mag,slide,muzzle:get('Bore'),pose}
}
// A deeply recessed, double-coated ocular. The front glass and the eyepiece
// share the same optics but face opposite ways in the world model.
let lens
function glass(root,y,z,r,front=false){
 if(!lens)lens=canvas(256,256,c=>{
  c.translate(128,128)
  const g=c.createRadialGradient(4,7,11,0,0,130)
  for(const [a,b] of [[0,'#15364f'],[.45,'#0a172a'],[.72,'#203456'],[.81,'#2f7ba8'],[.97,'#061426'],[1,'#050e17']])g.addColorStop(a,b)
  c.fillStyle=g;c.fillRect(-128,-128,256,256)
  const sheen=c.createLinearGradient(0,-120,0,86)
  sheen.addColorStop(0,'#84faff');sheen.addColorStop(.48,'#287fac99');sheen.addColorStop(1,'#6ffaff00')
  c.rotate(-.47);c.fillStyle=sheen;c.beginPath();c.ellipse(0,-69,146,71,0,0,tau);c.fill()
  c.fillStyle='#defdfbed';c.beginPath();c.ellipse(-12,-97,39,7,0,0,tau);c.fill()
  c.beginPath();c.ellipse(41,-90,8,5,0,0,tau);c.fill()
  c.rotate(.47);c.fillStyle='#9ffffe98'
  for(let i=0;i<4;i++){c.rotate(PI/2);c.fillRect(-1,20,2,36);c.fillRect(-3,59,6,43)}
  c.fillStyle='#c8fdff';c.fillRect(-3,-3,6,6)
 })
 const g=put(root,new T.CircleGeometry(r,48),new T.MeshBasicMaterial({map:lens}),0,y,z)
 if(front)g.rotation.y=PI
}
function starMotion(root,mag,slide){
 glass(root,.127,.210,.044)
 glass(root,.127,-.206,.051,true)
 const ring=hoop(root,new T.MeshBasicMaterial({color:ice}),0,.127,.211,.046,.0019)
 return (p,time,t,r)=>{
  const pull=windowed(r,.224,.412,.485,.634)
  mag.position.set(-.062*pull,-.057-.218*pull,.006+.062*pull)
  const cycle=Math.max(windowed(t,.14,.31,.417,.569),windowed(r,.744,.81,.831,.906))
  const lift=Math.max(windowed(t,.089,.147,.533,.63),windowed(r,.656,.74,.902,.958))
  slide.position.z=.114*cycle;slide.rotation.z=-.76*lift
  ring.material.color.setHex(p.focus>0?0xffac46:ice).multiplyScalar(.56+.84*(p.charge||0))
 }
}
function scopeGun(body,mag,slide){
 const shade=0x292846,indigo=0x47466b
 // A floating barrel, a fluted brake, and a three-piece rail.
 sleeve(body,[steel,-.46,.026,.528,18],[dark,-.481,.029,.266,16],
  [indigo,-.646,.032,.12,12],[ivory,-.663,.033,.069,12],
  [dark,-.7,.037,.022],[rim,-.712,.036,.005],[shade,-.725,.034,.023,16,.04],
  [carbon,-.776,.043,.097,24],[ivory,-.809,.044,.023,24],[dark,-.827,.041,.015,24],[steel,-.834,.028,.004],[dark,-.836,.023,.003])
 for(let j=0;j<8;j++){
  const a=group(body);a.rotation.z=j*PI/4
  for(let i=0;i<4;i++)box(a,dark,0,.042,-.788+i*.014,.022,.004,.009,.002)
  box(a,steel,0,.028,-.522,.007,.004,.136)
 }
 for(const z of [-.599,-.453,-.421,-.404])barrel(body,rim,z,.031,.008)
 box(body,shade,0,-.022,-.243,.088,.106,.351,.014)
 box(body,ivory,0,.012,-.244,.095,.071,.334,.014)
 box(body,carbon,0,-.044,-.272,.091,.067,.231,.014)
 for(let i=0;i<11;i++)box(body,navy,0,-.053,-.365+i*.019,.092,.054,.009,.004)
 rail(body,0,.049,-.392,11,.021,.053)
 for(const side of [-1,1]){
  const x=side*.047
  for(let i=0;i<6;i++)box(body,dark,x,.012,-.372+i*.046,.006,.018,.034,.003)
  box(body,ice,x,-.009,-.254,.006,.004,.271)
 }
 // Receiver, bedded stock, butt pad, and the mechanical breech.
 box(body,shade,0,-.03,.066,.103,.073,.338,.012)
 box(body,carbon,0,.009,.071,.079,.028,.292,.002)
 box(body,indigo,0,.036,.066,.102,.029,.326,.008)
 box(body,ivory,0,-.03,.059,.113,.048,.36,.007)
 box(body,carbon,0,.048,.039,.066,.018,.291,.003)
 rail(body,0,.058,-.105,15,.02,.071)
 for(const side of [-1,1]){
  for(const z of [-.086,.054,.192]){
   const stud=group(body,.056*side,-.031,z);stud.rotation.y=side*PI/2
   bolt(stud,0,0,0,.009)
  }
  for(let j=0;j<3;j++)box(body,indigo,.056*side,-.031,.114+j*.018,.004,.028,.009).rotation.x=.51
 }
 box(body,shade,0,-.055,.323,.082,.095,.22,.017).rotation.x=.25
 box(body,ivory,0,-.003,.315,.089,.075,.189,.016)
 box(body,shade,0,.029,.333,.077,.027,.154,.009)
 box(body,dark,0,-.045,.429,.094,.168,.037,.012)
 box(body,rim,0,-.036,.408,.087,.143,.014,.004)
 for(const z of [.26,.287,.314,.341])box(body,indigo,0,-.005,z,.09,.02,.013,.002).rotation.x=.37
 barrel(slide,steel,.063,.033,.202,16)
 for(const z of [-.022,.112,.143])barrel(slide,rim,z,.034,.005)
 beam(slide,dark,[-.032,.003,.094],[-.101,-.01,.094],.014)
 ball(slide,indigo,-.103,-.011,.094,.026,.024,.023,14)
 bolt(slide,-.103,-.011,.115,.008)
 box(mag,dark,0,-.069,0,.074,.145,.078,.008)
 box(mag,indigo,0,-.074,0,.076,.122,.071,.004)
 for(let j=0;j<3;j++)box(mag,shade,0,-.078,-.022+j*.021,.078,.08,.009,.003)
 box(mag,ivory,0,-.138,0,.082,.017,.087,.004)
 // The optical assembly has separate rings and protective knurling.
 const scope=group(body,0,.127,0)
 sleeve(scope,[shade,0,.032,.333,28],[dark,-.122,.053,.053,28,.033],
  [indigo,-.159,.057,.031,28],[ivory,-.176,.061,.037,28],[carbon,-.197,.058,.014,28],
  [rim,-.204,.053,.003,28],[ice,-.139,.047,.008,28],[dark,.109,.041,.044,28,.051],
  [ivory,.147,.054,.04,32],[shade,.176,.057,.026,32],
  [steel,.19,.056,.007,32],[carbon,.2,.059,.017,36],[dark,.208,.055,.002,36])
 for(const z of [-.064,.067]){
  box(scope,indigo,0,-.051,z,.058,.041,.032,.006)
  box(scope,rim,0,-.066,z,.073,.01,.036,.003)
  barrel(scope,carbon,z,.041,.027,24)
  for(const side of [-1,1]){
   box(scope,steel,side*.038,0,z,.022,.017,.028,.003)
   bolt(scope,side*.041,0,z+.014,.005)
  }
 }
 for(let i=0;i<32;i++){
  const r=group(scope);r.rotation.z=i*PI/16
  box(r,indigo,0,.057,.174,.006,.005,.022)
  box(r,i%4?steel:ivory,0,.054,.209,.0016,i%4?.003:.006,.001)
  if(i%2===0)box(r,indigo,0,.061,-.181,.006,.003,.012)
 }
 for(const a of [0,PI/2,-PI/2]){
  const knob=group(scope);knob.rotation.z=a
  for(const [y,r,h,c] of [[.036,.023,.021,steel],[.048,.024,.004,ice],[.059,.026,.019,shade],[.069,.023,.004,rim],[.071,.018,.003,indigo]])cyl(knob,c,0,y,0,r,h,20)
  for(let j=0;j<16;j++){
   const f=group(knob);f.rotation.y=j*PI/8
   box(f,j%4?steel:ivory,0,.059,.026,.002,j%4?.008:.013,.002)
  }
 }
}
// The burner has an independent pilot, fuel bottle release, regulator and
// needle. The longer flame stream is drawn by the simulation in world space.
let pilotMap,jetMap
function forgeMotion(root,mag,slide){
 pilotMap??=glowTex('#5ed7ff')
 jetMap??=glowTex('#ff8c24')
 function flare(map,x,y,z){
  const f=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  root.add(f);f.position.set(x,y,z)
  return f
 }
 const pilot=flare(pilotMap,-.052,.063,-.627),flame=flare(jetMap,-.055,.074,-.641)
 const jet=flare(jetMap,0,.042,-.713)
 const needle=group(root,-.028,.101,.242)
 box(needle,new T.MeshBasicMaterial({color:0xc83721}),0,.011,0,.0035,.045,.001)
 const flameTip=group(root,-.053,.059,-.6)
 const lit=new T.MeshBasicMaterial({color:0xffac26})
 beam(flameTip,lit,[0,0,0],[-.012,.025,-.071],.01,.001,12)
 beam(flameTip,new T.MeshBasicMaterial({color:0xe1fcff}),[0,0,0],[-.013,.02,-.051],.011,.001,12)
 return (p,time,t,r)=>{
  const pull=windowed(r,.178,.389,.485,.66)
  mag.position.set(-.092-.133*pull,-.086-.129*pull,.013+.094*pull)
  slide.rotation.z=1.42*windowed(r,.12,.178,.762,.82)
  const flicker=.74+.16*Math.sin(39*time)+.1*Math.sin(83*time)
  const air=(p.airCD||0)>(p.gear?.primary.airTime||2)-.19,fire=t<.12&&!r&&!air
  const reserve=r>.675?1:Math.min(1,(p.ammo?.[0]??80)/80)
  needle.rotation.z=2.29-4.58*reserve+.051*Math.sin(24*time)-.64*pull
  pilot.scale.setScalar(.094*flicker)
  flame.scale.setScalar((fire?.234:.104)*flicker)
  flameTip.scale.set(1,flicker,flicker*(fire?1.97:1))
  jet.visible=fire||air
  jet.material.map=air?pilotMap:jetMap
  jet.scale.setScalar(.26+.158*flicker)
  jet.material.opacity=air?.44:.88
  jet.position.y=air?.091:.042
  lit.color.setHex(p.heatGuard>0?0xf9601d:0xffac26)
 }
}
function forge(body,mag,slide){
 const soot=0x282534,char=0x46343a,ember=0xff5625
 // Conical diffuser, radial baffles and an exposed igniter.
 sleeve(body,[dark,-.594,.065,.008,20],[steel,-.593,.077,.006],[char,-.586,.081,.017,24],
  [bronze,-.551,.074,.057,18,.048],[dark,-.496,.049,.063],
  [copper,-.511,.056,.012],[bronze,-.298,.052,.37],[char,-.185,.08,.098],
  [steel,-.18,.081,.012],[soot,-.116,.078,.087],[bronze,.045,.09,.24,28],
  [soot,.069,.092,.164,28],[copper,.153,.097,.017,28],[dark,.183,.09,.047,24,.072],
  [char,.204,.071,.018,24],[steel,.214,.057,.009,24],[dark,.216,.049,.012,24])
 for(let i=0;i<13;i++)barrel(body,i%3?char:copper,-.49+i*.022,.063,.011,18)
 for(let j=0;j<8;j++){
  const f=group(body);f.rotation.z=j*PI/4
  box(f,j%2?bronze:dark,0,.063,-.366,.019,.014,.264,.003)
  box(f,copper,0,.066,-.553,.021,.012,.038,.003).rotation.x=.39
  box(f,char,0,.09,.061,.043,.012,.15,.004)
  bolt(f,0,.077,.168,.007)
 }
 for(const z of [-.444,-.28])barrel(body,soot,z,.076,.029,16)
 for(const z of [-.436,-.272])barrel(body,bright,z,.077,.006,16)
 tube(body,copper,.011,[[-.046,.032,-.13],[-.057,.058,-.212],[-.058,.06,-.429],[-.05,.064,-.506],[-.044,.063,-.551]])
 const burner=group(body,-.052,.063,-.555)
 sleeve(burner,[dark,-.001,.017,.085,12],[rim,-.037,.017,.012],[bright,-.044,.014,.009])
 for(const side of [-1,1]){
  tube(body,bronze,.016,[[.045*side,.038,.113],[.084*side,.043,.086],[.093*side,.052,-.166],[.074*side,.051,-.203],[.056*side,.034,-.231]])
  tube(body,copper,.009,[[.044*side,.056,.107],[.078*side,.056,.071],[.087*side,.066,-.149],[.068*side,.056,-.203]])
  for(const z of [-.134,-.018,.06])barrel(group(body,.091*side,.051,0),char,z,.022,.029,12)
 }
 // Foregrip guard, heat shield and gauge plumbing.
 tube(body,carbon,.016,[[-.052,.067,-.199],[-.127,.087,-.211],[-.145,.064,-.22],[-.145,-.057,-.22],[-.125,-.083,-.219],[-.039,-.057,-.185]])
 beam(body,soot,[-.145,-.059,-.22],[-.145,.064,-.22],.031)
 for(const y of [-.048,-.028,-.008,.012,.032,.052])cyl(body,char,-.145,y,-.22,.033,.008)
 for(const y of [-.064,.068])cyl(body,copper,-.145,y,-.22,.034,.016)
 box(body,soot,0,.078,-.014,.127,.061,.276,.016)
 box(body,yellow,0,.093,-.024,.121,.039,.239,.013)
 for(let i=0;i<6;i++){
  box(body,char,0,.11,-.108+i*.024,.084,.007,.016,.003)
  box(body,dark,0,.113,-.109+i*.024,.074,.004,.01)
 }
 for(const side of [-1,1])box(body,bronze,.056*side,.1,-.026,.014,.017,.205,.004)
 tube(body,copper,.018,[[.01,.082,.089],[.042,.116,.123],[.012,.126,.167],[-.028,.083,.195]])
 const dial=group(body,-.028,.101,.204)
 sleeve(dial,[char,0,.055,.055,28],[copper,.018,.058,.023,32],[bright,.03,.054,.006,32],[dark,.033,.049,.004,32],[ivory,.035,.044,.004,32])
 hoop(dial,bronze,0,0,.036,.047,.003)
 for(let i=-10;i<=10;i++){
  const n=group(dial);n.rotation.z=i*.229
  box(n,i>5?ember:char,0,.036,.0376,.0025,i%2?.005:.01,.0009)
 }
 barrel(dial,dark,.038,.007,.004,16)
 barrel(dial,copper,.041,.004,.003,16)
 box(dial,char,0,-.018,.0377,.024,.005,.001)
 for(const x of [-.017,.017])bolt(dial,x,-.025,.036,.003)
 // Bottle, banded collar and relief handle.
 sleeve(mag,[dark,-.1,.037,.046],[steel,-.081,.047,.021],[bronze,-.067,.045,.024,20,.062],
  [yellow,.03,.062,.177,24],[copper,.115,.062,.02,24,.054],[dark,.131,.055,.013,24],
  [char,.14,.047,.009,20],[copper,.148,.036,.009,20],[bright,.155,.019,.011,6])
 for(const z of [-.036,.089]){
  barrel(mag,soot,z,.064,.026,24)
  barrel(mag,rim,z,.065,.006,24)
 }
 for(let j=0;j<12;j++){
  const f=group(mag);f.rotation.z=j*PI/6
  box(f,bronze,0,.062,.027,.011,.004,.086,.002)
 }
 hoop(slide,bronze,0,0,-.05,.084,.008)
 beam(slide,dark,[-.081,0,-.051],[-.114,.028,.03],.013)
 ball(slide,ember,-.113,.033,.036,.024,.021,.023)
}
function driverMotion(root,mag,slide){
 // The two bands are independent. One monitors the rivets in the sled and
 // the other follows the supply deploy cooldown on the rear housing.
 const light=new T.MeshBasicMaterial({color:0x6dffff})
 const cell=box(mag,light,0,0,.118,.044,.006,.001)
 const status=box(root,new T.MeshBasicMaterial({color:0x62ffe3}),0,.03,.205,.086,.011,.001)
 return (p,time,t,r)=>{
  const pull=windowed(r,.23,.41,.471,.59)
  mag.position.set(-.077-.192*pull,-.043-.104*pull,.029+.057*pull)
  slide.position.z=.055*windowed(t,0,.018,.029,.113)+.084*windowed(r,.69,.764,.782,.851)
  const load=r>.497?1:clamp((p.ammo?.[0]??20)/20,0,1)
  cell.scale.x=.044*load;cell.position.x=.022*(load-1)
  cell.visible=load>.001
  light.color.setHex(load>.21?0x56fff1:0xff8b29)
  const ready=1-clamp((p.deployCD||0)/(p.gear?.primary.cooldown||14),0,1)
  status.scale.x=.086*Math.max(.016,ready)
  status.position.x=.043*(ready-1)
  status.material.color.setHex(ready===1?0x6bffe4:0xffc649)
 }
}
function driver(body,mag,slide){
 const blue=0x1b4562,teal=0x2c7080,cyan=0x65f6dd,paint=0xfda918
 // Short hexagonal pneumatic driver and a slotted collar.
 sleeve(body,[steel,-.42,.038,.015,12],[dark,-.427,.031,.003,12],[rim,-.428,.023,.003,12],[dark,-.43,.016,.003,12],
  [carbon,-.392,.041,.043,12],[teal,-.369,.047,.01,12],[cyan,-.358,.043,.012],
  [carbon,-.327,.047,.051,12],[steel,-.286,.05,.034,12],[orange,-.264,.053,.017,12],
  [navy,-.225,.058,.064,12],[yellow,-.184,.064,.033,12],[navy,-.142,.062,.073,12])
 for(let i=0;i<6;i++){
  const a=group(body);a.rotation.z=i*PI/3
  box(a,steel,0,.044,-.345,.016,.013,.085,.003)
  box(a,rim,0,.05,-.345,.006,.002,.057)
  for(let j=0;j<4;j++)box(a,dark,0,.059,-.251+j*.013,.034,.013,.007)
 }
 box(body,dark,0,-.058,-.171,.087,.077,.134,.013)
 box(body,blue,0,-.073,-.168,.094,.057,.121,.012)
 for(let j=0;j<6;j++)box(body,navy,0,-.078,-.211+j*.017,.096,.053,.01,.003)
 // Twin tracks carry the moving hammer over the pistons.
 box(body,carbon,0,0,.03,.143,.154,.308,.019)
 box(body,blue,0,-.019,.02,.148,.083,.311,.017)
 box(body,paint,0,.032,.024,.164,.082,.308,.018)
 box(body,dark,0,.068,.009,.121,.025,.292,.009)
 for(const side of [-1,1]){
  const x=side*.059
  barrel(group(body,x,.069,0),steel,.015,.015,.264,12)
  for(const z of [-.117,.132])box(body,navy,x,.068,z,.041,.041,.041,.006)
  for(const z of [-.083,.109]){
   const f=group(body,side*.081,.031,z);f.rotation.y=side*PI/2
   bolt(f,0,0,0,.009)
  }
  box(body,blue,side*.081,.031,.015,.004,.039,.127,.002)
  for(let i=0;i<5;i++)box(body,dark,side*.083,.031,-.028+i*.021,.005,.031,.012,.002).rotation.x=.4
  box(body,teal,side*.067,-.036,-.059,.028,.02,.068,.003)
  tube(body,carbon,.013,[[side*.025,.039,-.196],[side*.062,.022,-.184],[side*.086,.008,-.154],[side*.081,.004,-.071]])
 }
 for(const z of [-.064,-.032,0,.032,.064])box(body,teal,0,.081,z,.068,.006,.014,.002)
 box(slide,steel,0,.082,-.059,.097,.029,.103,.009)
 box(slide,yellow,0,.093,-.059,.101,.019,.09,.007)
 for(let j=0;j<3;j++){
  for(const side of [-1,1])box(slide,navy,side*.017,.102,-.082+.021*j,.038,.003,.009).rotation.y=.368*side
 }
 beam(slide,navy,[-.043,.08,-.023],[-.098,.046,-.023],.013)
 box(slide,teal,-.099,.051,-.023,.04,.041,.055,.008)
 box(slide,cyan,-.099,.071,-.023,.026,.004,.041,.002)
 // Padded kick plate, hex screws, stripes and a recessed status strip.
 box(body,navy,0,.005,.173,.167,.167,.051,.022)
 box(body,yellow,0,.011,.191,.147,.14,.017,.008)
 box(body,carbon,0,.03,.199,.11,.039,.009,.004)
 box(body,dark,0,.03,.203,.096,.02,.003,.001)
 for(const side of [-1,1]){
  box(body,carbon,.067*side,-.013,.192,.019,.072,.029,.007)
  for(const y of [-.034,.007])bolt(body,.067*side,y,.206,.006)
  bolt(body,.049*side,.061,.199,.006)
 }
 for(let j=-1;j<=1;j++)box(body,navy,0,-.023+.012*j,.2,.084,.006,.004,.002)
 // A side-loading cassette with individual copper-headed rivets.
 box(mag,dark,0,0,0,.096,.097,.223,.014)
 box(mag,blue,0,0,0,.101,.087,.209,.014)
 box(mag,yellow,0,0,.094,.108,.1,.036,.01)
 box(mag,carbon,0,0,.111,.074,.059,.009,.004)
 box(mag,dark,0,0,.116,.052,.013,.002)
 for(const x of [-.034,.034])bolt(mag,x,-.03,.112,.006)
 for(let j=0;j<7;j++){
  const z=-.082+j*.023
  beam(mag,rim,[-.051,-.028,z],[-.051,.016,z],.007)
  beam(mag,copper,[-.051,.013,z],[-.051,.029,z],.009)
  beam(mag,bright,[-.051,.029,z],[-.051,.032,z],.01)
 }
 for(const y of [-.035,.035])box(mag,navy,-.049,y,-.01,.023,.014,.184,.004)
}
