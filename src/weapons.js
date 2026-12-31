import {kestrel,spike,stab} from './sidearms.js'
import {inspectWeapon} from './inspectWeapon.js'
import {conversion,repaint} from './finishes.js'
import {lidTravel,drumTravel,drumLift,magazineTravel,boltTravel,vialTravel,reloadPhase} from './actionTracks.js'
import {makeWeapon} from './crewWeapons.js'
import {T,PI,tau,clamp,mix,v,group,box,ball,cyl,shape,beam,beamBox,batch,glowTex,canvas} from './mesh.js'
import {makeRivetView} from './rivetFP.js'
import {armsForView} from './firstPersonArms.js'
import {step,windowed,tween,grips,axePose} from './firstPersonMotion.js'
const leather=0x38182a,edge=0x17131e,stitch=0x975543,iron=0x34303c,metal=0x706d7e,steel=0xaeaebb,brass=0xefaa39,green=0x748829,olive=0x5d6e20

function barrel(a,c,z,r,d,n=20){return cyl(a,c,0,0,z,r,d,n).rotateX(PI/2)}
function cannon(main){
 const body=group(main),hinge=group(main,0,.083,-.11)
 barrel(body,iron,-.201,.102,.244,24)
 for(let [z,r,l,c] of [[-.318,.108,.045,olive],[-.28,.098,.093,iron],[-.248,.104,.034,brass],[-.205,.111,.061,green],[-.156,.099,.03,steel],[-.093,.113,.083,olive],[.078,.106,.266,green],[.206,.115,.017,olive],[.245,.109,.062,iron],[.286,.113,.047,brass],[.316,.111,.023,metal],[.36,.115,.076,iron],[.43,.115,.13,olive]])barrel(body,c,z,r,l,z===.078?8:20).rotation.y+=z===.078?.3927:0
 const guards=group(main,0,.009,-.191)
 for(let s of [-1,1]){
  // Mirror the contours, so both inner panels face the camera after batching.
  const shield=group(guards);shield.scale.set(1.09,1.38,1)
  const contour=path=>path.map(([x,y])=>[s*x,y])
  shape(shield,0x788f23,contour([[.041,.041],[.077,.108],[.189,.108],[.23,.066],[.23,.003],[.082,.003]]),.023,.003)
  const f=group(shield,0,0,.017)
  shape(f,0x273111,contour([[.072,.041],[.091,.094],[.182,.094],[.216,.059],[.216,.023],[.095,.023]]),.006,.001)
  for(let i=0;i<4;i++){
   box(f,0x10151a,s*(.107+i*.025),.061,.004,.016,.045,.005).rotation.z=-s*.31
   box(f,0x657425,s*(.099+i*.025),.061,.007,.002,.045,.002).rotation.z=-s*.31
  }
  box(shield,0xa5b947,s*.133,.105,.014,.11,.009,.015,.003)
  box(body,olive,s*.108,-.011,.06,.018,.094,.243,.005)
  for(let i=0;i<4;i++){
   box(body,edge,s*.117,.004,-.028+i*.021,.005,.053,.013,.002)
   box(body,olive,s*.082,.075,-.033+i*.019,.038,.006,.01).rotation.z=-.785*s
  }
  for(let z of [.177,-.038]){
   cyl(body,iron,s*.121,-.021,z,.016,.009,10).rotateZ(PI/2)
   cyl(body,steel,s*.126,-.021,z,.01,.009,6).rotateZ(PI/2)
  }
  for(let j=0;j<3;j++){
   const vent=group(body,s*.077,.077,.019+j*.017)
   vent.rotation.z=-s*PI/4
   box(vent,edge,0,.002,0,.039,.004,.01,.001)
   box(vent,0x576524,0,.004,.004,.04,.003,.002)
  }
  for(let j=0;j<5;j++)box(body,iron,s*.042,.104,.272+j*.009,.019,.003,.005)
  box(body,green,s*.037,.102,.114,.023,.044,.103,.008)
  cyl(body,steel,s*.05,.104,.129,.012,.008,12).rotateZ(PI/2)
  cyl(body,metal,s*.0545,.104,.129,.007,.001,6).rotateZ(PI/2)
  box(body,iron,s*.055,.104,.129,.001,.009,.0018).rotation.x=.39
  box(body,steel,s*.032,.115,.287,.002,.002,.271)
 }
 box(body,metal,0,.103,.314,.069,.028,.261,.006)
 box(body,iron,0,.122,.238,.045,.023,.087,.006)
 // Recess and a real removable ammunition cassette below the latch.
 box(body,ink,0,.109,.04,.16,.022,.221,.008)
 for(const s of [-1,1])box(body,olive,.085*s,.116,.045,.018,.021,.238,.005)
 box(hinge,iron,0,.049,.126,.124,.025,.257,.006)
 box(hinge,metal,0,.064,.126,.09,.008,.25,.003)
 for(let i=0;i<9;i++)box(hinge,iron,0,.071,.031+i*.018,.077,.012,.011,.002)
 for(let s of [-1,1])box(hinge,iron,s*.023,.066,-.027,.013,.041,.029,.002)
 box(hinge,brass,0,.065,-.026,.006,.021,.009)
 box(body,iron,0,.087,-.316,.043,.046,.018,.003)
 const handle=[[-.06,.074,-.012],[-.119,.111,-.018],[-.232,.089,-.027],[-.276,-.008,-.026],[-.247,-.123,-.024],[-.071,-.057,-.019]]
 box(body,leather,0,-.143,.203,.073,.133,.075,.011).rotation.x=-.21
 for(let i=0;i<5;i++)box(hinge,0x434250,0,.034,.055+i*.037,.081,.007,.017,.003)
 for(const side of [-1,1])box(hinge,steel,.048*side,.032,.129,.005,.006,.196,.002)
 for(let j=1;j<handle.length;j++)beamBox(body,0x512628,handle[j-1],handle[j],.029,.03,.004)
 for(let j of [1,2,4])box(body,metal,...handle[j],.031,.033,.034,.004)
 const clip=group(main)
 cyl(clip,iron,0,0,0,.076,.128,26)
 cyl(clip,metal,0,.061,0,.078,.015,24)
 cyl(clip,edge,0,.071,0,.069,.01,24)
 batch(guards)
 for(const a of [body,hinge,clip])batch(a,2)
 const loads=[4,8].map(n=>{
  const tray=group(clip)
  for(let j=0;j<n;j++){
   const theta=(j+.5)*tau/n,k=n===4?1:.69,r=n===4?.043:.049
   const a=group(tray,r*Math.cos(theta),0,r*Math.sin(theta))
   cyl(a,brass,0,.078,0,.024*k,.012,18)
   cyl(a,copper,0,.085,0,.015*k,.004,16)
   cyl(a,iron,0,.088,0,.006*k,.003,12)
  }
  return batch(tray,2)
 })
 const standard=group(main),sight=group(standard,0,.178,-.283)
 barrel(standard,olive,-.397,.106,.131,20)
 barrel(standard,iron,-.453,.116,.048,20)
 barrel(standard,brass,-.426,.108,.013,20)
 box(sight,iron,0,-.052,0,.038,.06,.031,.004)
 rim(sight,iron,0,.054,.009)
 box(sight,brass,0,-.024,.002,.005,.051,.009)
 ball(sight,0xfa5418,0,.002,.002,.006)
 batch(standard,1)
 return {hinge,clip,standard,loads}
}
// The player looks down -Z. Each packed section pivots about its own mechanical joint.
const ink=0x181729,bronze=0x84421b,gilt=0xffdc85,copper=0xb86532,blue=0x15c8f4
function rim(parent,color,z,r,t){
 const o=new T.Mesh(new T.TorusGeometry(r,t,6,32),new T.MeshLambertMaterial({color}))
 o.position.z=z;parent.add(o)
}
function pin(a,x,y,z,size=.012){
 const b=group(a,x,y,z)
 barrel(b,ink,0,size,.006,12)
 barrel(b,steel,.004,size*.73,.005,6)
 box(b,iron,0,0,.007,size,.0025,.001).rotation.z=.67
}
const sightHeight=.151
function carbine(main){
 const body=group(main),bolt=group(main),mag=group(main,0,-.048,.017)
 const wood=0x7d3221,navy=0x14283c
 // Short faceted receiver with a flared compensator and gilded heat shield.
 for(let [c,z,r,w] of [[ink,-.322,.031,.268],[bronze,-.439,.053,.094],[brass,-.465,.059,.041],[gilt,-.447,.061,.01],[ink,-.382,.042,.036],[brass,-.356,.045,.018],[copper,-.327,.044,.021],[wood,-.176,.055,.27],[brass,-.168,.065,.215],[gilt,-.271,.069,.026],[bronze,-.075,.068,.045],[wood,.081,.064,.318],[brass,.054,.071,.214],[gilt,.15,.076,.029],[bronze,.186,.07,.052],[navy,.279,.061,.148],[wood,.345,.064,.136]])barrel(body,c,z,r,w,10).rotateY(PI/10)
 for(let i=0;i<8;i++){
  const slot=group(body);slot.rotation.z=tau*i/8
  box(slot,ink,0,.052,-.415,.013,.006,.038)
 }
 for(let s of [-1,1]){
  const rail=group(body);rail.rotation.z=s*.628
  box(rail,bronze,0,.0615,-.178,.034,.009,.151,.003)
  for(let j=0;j<6;j++)box(rail,ink,0,.066,-.24+j*.024,.025,.005,.013)
  box(rail,brass,0,.062,.283,.032,.008,.13)
  box(rail,gilt,0,.067,.282,.016,.004,.125)
  const wing=group(body,.069*s,.003,-.005);wing.rotation.y=PI*.5*s
  barrel(wing,bronze,0,.052,.017,12)
  barrel(wing,gilt,.01,.048,.008,12)
  barrel(wing,navy,.016,.04,.009,12)
  barrel(wing,blue,.021,.027,.01,8)
  barrel(wing,0xa5ffff,.027,.015,.004,8)
  for(let k=0;k<3;k++){
   const feather=group(body,s*.062,.026-k*.02,.03)
   feather.rotation.x=-.29+k*.094
   beam(feather,k===1?brass:gilt,[0,0,0],[.017*s,0,.108-.014*k],.012,.002,6)
  }
 }
 box(body,bronze,0,-.05,.077,.092,.06,.175,.01)
 box(body,leather,0,-.103,.126,.059,.132,.056,.008).rotation.x=-.27
 box(body,ink,0,.066,.021,.083,.025,.261,.003)
 for(let j=0;j<10;j++)box(body,brass,0,.079,-.084+.023*j,.078,.009,.014)
 box(body,navy,-.063,.031,.106,.021,.027,.102,.004)
 box(bolt,steel,-.075,.031,.085,.011,.024,.061,.003)
 cyl(bolt,navy,-.084,.031,.088,.014,.041).rotation.z=PI/2
 cyl(bolt,brass,-.102,.031,.088,.016,.02,10).rotation.z=PI/2
 // The ring is physically open. Its centre coincides with the camera ray at full ADS.
 box(body,navy,0,.088,.074,.119,.022,.104,.005)
 box(body,gilt,0,.099,.074,.104,.008,.101,.003)
 const sight=group(body,0,sightHeight,.075)
 for(let [c,z,r,t] of [[bronze,-.042,.057,.008],[gilt,-.038,.056,.006],[navy,-.012,.055,.009],[navy,.003,.055,.009],[navy,.018,.055,.009],[brass,.033,.057,.009],[gilt,.041,.058,.005],[ink,.045,.051,.005]])rim(sight,c,z,r,t)
 for(let i=0;i<4;i++){
  const brace=group(sight);brace.rotation.z=i*PI/2
  box(brace,bronze,0,.061,0,.023,.011,.07,.003)
  box(brace,brass,0,.066,0,.015,.006,.064)
  box(brace,blue,0,.051,.05,.004,.009,.003)
 }
 for(let s of [-1,1]){
  pin(body,.047*s,.087,.125,.008)
  cyl(sight,navy,.066*s,0,0,.015,.021).rotation.z=PI/2
  cyl(sight,gilt,.077*s,0,0,.013,.008).rotation.z=PI/2
 }
 // Green ammunition canister is pulled out, reseated, then the bolt returns.
 for(let [c,y,r,d] of [[0x106048,-.104,.043,.173],[0x20934d,-.109,.045,.129],[bronze,-.027,.053,.04],[gilt,-.041,.054,.012],[brass,-.181,.049,.037],[gilt,-.162,.049,.009]])cyl(mag,c,0,y,0,r,d,12)
 for(let i=0;i<6;i++){
  const rib=group(mag);rib.rotation.y=i*PI/3
  box(rib,bronze,0,-.116,.044,.005,.085,.003)
 }
 for(let a of [body,mag,bolt])batch(a,2)
 return {mag,bolt}
}
// The medic's compact crossbow. An articulated cam at each wingtip drives
// the paired cables, both of which meet the same sliding nock.
function crossbow(main){
 const shell=group(main),pod=group(main,-.078,.017,.032)
 const carrier=group(main),dart=group(main),limbs=[]
 const midnight=0x142742,amber=0xcf7829,ivory=0xffedb4,red=0xb13626
 const glass=new T.MeshBasicMaterial({color:blue})
 for(const [color,z,r,len] of [
  [ink,-.325,.043,.156],[gilt,-.377,.049,.026],[bronze,-.335,.056,.057],
  [brass,-.289,.062,.053],[midnight,-.02,.059,.5],[brass,.224,.077,.148],
  [bronze,.292,.08,.023],[gilt,.31,.078,.017],[midnight,.369,.065,.112]
 ])barrel(shell,color,z,r,len,10).rotateY(PI/10)
 box(shell,leather,0,-.103,.173,.067,.158,.078,.011).rotation.x=-.23
 box(shell,bronze,0,-.039,-.145,.099,.055,.222,.011)
 for(let j=0;j<7;j++)box(shell,leather,0,-.054,-.233+j*.027,.106,.043,.016,.004)
 box(shell,ink,0,.05,-.082,.096,.023,.555,.005)
 box(shell,metal,0,.063,-.082,.045,.006,.54)
 // Raised enamel spine and medical badge on the breech.
 box(shell,bronze,0,.072,.256,.084,.064,.114,.011)
 box(shell,brass,0,.093,.256,.076,.034,.105,.009)
 box(shell,midnight,0,.11,.258,.063,.013,.081,.005)
 box(shell,glass,0,.119,.258,.044,.004,.014)
 box(shell,glass,0,.119,.258,.014,.004,.044)
 for(const s of [-1,1]){
  box(shell,brass,s*.036,.058,-.08,.025,.024,.53,.005)
  box(shell,gilt,s*.043,.071,-.084,.008,.004,.51)
  for(let j=0;j<8;j++){
   const z=-.221+j*.047
   box(shell,j%2?amber:gilt,s*.05,.029,z,.024,.04,.026,.004).rotation.x=.32
  }
  const lock=group(shell,s*.056,.025,-.304)
  cyl(lock,bronze,0,.005,0,.042,.069,12)
  cyl(lock,brass,0,.047,0,.039,.021,12)
  cyl(lock,midnight,0,.059,0,.028,.007,12)
  cyl(lock,glass,0,.064,0,.016,.006,6)
  const arm=group(main,s*.056,.025,-.304),foil=group(arm)
  foil.rotation.x=PI*.5;foil.scale.x=s
  shape(foil,bronze,[[0,-.021],[.11,-.034],[.216,.034],[.272,.158],[.25,.184],[.181,.084],[.091,.036],[0,.019]],.045,.004)
  shape(foil,brass,[[.012,-.019],[.106,-.029],[.21,.041],[.266,.164],[.248,.176],[.177,.074],[.09,.031],[.012,.018]],.054,.002)
  shape(foil,midnight,[[.055,.011],[.112,-.012],[.198,.047],[.246,.147],[.172,.063],[.1,.019]],.059)
  shape(foil,glass,[[.088,.008],[.113,-.005],[.194,.051],[.222,.108],[.174,.058]],.061)
  shape(foil,gilt,[[.06,-.022],[.093,-.064],[.173,-.021],[.134,-.02],[.229,.031],[.132,-.001]],.029,.002)
  shape(foil,brass,[[.143,.039],[.177,.109],[.235,.158],[.195,.099]],.028,.002)
  const end=group(arm,s*.26,0,.163)
  cyl(end,red,0,0,0,.041,.062,12)
  cyl(end,gilt,0,.027,0,.044,.018,16)
  cyl(end,ink,0,.045,0,.033,.018,16)
  const cam=group(main)
  cyl(cam,brass,0,.06,0,.042,.018,16)
  cyl(cam,midnight,0,.071,0,.034,.006,12)
  for(let i=0;i<5;i++){
   const spoke=group(cam);spoke.rotation.y=i*tau/5
   box(spoke,gilt,.018,.076,0,.027,.005,.009).rotation.y=.27
  }
  cyl(cam,glass,0,.081,0,.014,.009,6)
  const cable=cyl(main,midnight,0,0,0,.0048,1,6)
  limbs.push({arm,cam,cable,s})
  batch(arm,2);batch(cam,2)
 }
 for(const [color,z,r,len] of [[midnight,0,.038,.218],[glass,0,.032,.242],[brass,-.114,.04,.026],[brass,.114,.04,.032],[gilt,.132,.036,.013],[red,.147,.029,.032]])barrel(pod,color,z,r,len,12)
 box(pod,glass,-.019,.031,0,.017,.011,.168,.003)
 for(let j=-2;j<=2;j++)barrel(pod,gilt,j*.035,.04,.006,12)
 box(carrier,bronze,0,.083,0,.074,.028,.029,.005)
 box(carrier,ivory,0,.098,0,.058,.006,.018)
 box(carrier,glass,0,.102,0,.026,.004,.009)
 barrel(dart,steel,-.266,.009,.529,10)
 barrel(dart,glass,-.37,.012,.109,10)
 barrel(dart,brass,-.493,.016,.074,10)
 cyl(dart,gilt,0,0,-.552,.018,.054,8,0).rotation.x=-PI/2
 for(const s of [-1,1])box(dart,red,s*.011,0,-.063,.014,.009,.064).rotation.z=s*.68
 for(const part of [shell,pod,carrier,dart])batch(part,2)
 const up=v(0,1,0),span=v(),nock=v()
 const halo=new T.Sprite(new T.SpriteMaterial({map:glowTex('#4fffa9'),depthWrite:false,blending:T.AdditiveBlending}))
 halo.position.set(0,.095,-.397);main.add(halo)
 const healLight=new T.PointLight(0x54ffd4,0,.66,1);healLight.position.set(0,.207,-.136);main.add(healLight)
 let glow=0
 return (p,r,dt)=>{
  glow=mix(glow,p.healing?1:0,1-Math.exp(-17*dt))
  const pulse=glow*(.8+.2*Math.cos(p.clock*12))
  glass.color.setRGB(.02,.65+.35*pulse,1-pulse*.65)
  halo.visible=glow>.01;halo.scale.setScalar(.16+.12*pulse);halo.material.opacity=.88*pulse
  healLight.intensity=.48*pulse
  const detach=vialTravel(r)
  pod.position.set(-.078-.156*detach,.017-.125*detach,.032+.087*detach)
  const t=p.since,release=clamp(t/.049,0,1)
  const pull=clamp((t-.145)/.345,0,1)
  const loose=p.ammo[0]===0?1-clamp((r-.65)/.23,0,1):release*(1-pull*pull*(3-2*pull))
  carrier.position.z=.17-.424*loose
  nock.set(0,.077,carrier.position.z)
  for(const {arm,cam,cable,s} of limbs){
   arm.rotation.y=s*.386*loose
   cam.position.set(s*.26,0,.163).applyQuaternion(arm.quaternion).add(arm.position)
   cam.rotation.y=s*loose*2.91
   span.copy(cam.position);span.y+=.052
   cable.position.copy(span).lerp(nock,.5)
   span.sub(nock);cable.scale.y=span.length()
   cable.quaternion.setFromUnitVectors(up,span.normalize())
  }
  const feed=p.ammo[0]===0?clamp((r-.85)/.14,0,1):clamp((t-.41)/.156,0,1)
  dart.visible=t<.073||feed>0
  dart.position.set(0,.081-.031*(t<.073?0:1-feed),t<.073?.156-t*10.3:.156+.16*(1-feed))
  return {glow,pod}
 }
}
function shotty(a){
 box(a,0x23252a,0,0,.157,.13,.146,.509,.018)
 box(a,0x434140,0,.07,.123,.106,.055,.45,.014)
 box(a,edge,0,.041,.279,.116,.094,.211,.012)
 box(a,iron,0,.089,.284,.104,.018,.174,.006)
 box(a,ink,0,.103,.264,.079,.018,.049,.004)
 for(const s of [-1,1]){
  box(a,ink,.026*s,.122,.267,.02,.045,.046,.005)
  box(a,0xffd487,.026*s,.133,.291,.008,.009,.003,.001)
 }
 box(a,edge,0,-.138,.202,.051,.156,.057,.008).rotation.x=-.16
 box(a,ink,0,-.083,.236,.081,.044,.102,.006)
 box(a,iron,0,-.036,.407,.106,.106,.098,.011)
 for(let j=0;j<5;j++)box(a,edge,0,.083,.318+j*.012,.11,.005,.008)
 for(let j=0;j<14;j++)box(a,metal,0,.102,-.134+j*.019,.074,.009,.012)
 for(let j of [0,1]){
  cyl(a,0x795843,-.061,.046,.068+j*.064,.031,.038,18).rotation.z=PI/2
  cyl(a,0xc89b6b,-.082,.046,.068+j*.064,.024,.006,18).rotation.z=PI/2
  cyl(a,iron,-.087,.046,.068+j*.064,.014,.007,18).rotation.z=PI/2
 }
 let tube=group(a,0,.042,-.24)
 barrel(tube,iron,0,.037,.53);barrel(tube,edge,-.233,.043,.056)
 box(tube,iron,0,.048,-.23,.022,.087,.051)
 box(tube,brass,0,.099,-.229,.01,.034,.031,.002)
 batch(a,2)
 const pump=group(a)
 box(pump,0x934328,0,-.026,-.228,.11,.124,.336,.019)
 for(let j=0;j<8;j++)box(pump,0x5a2e20,0,-.048,-.34+j*.026,.113,.079,.009,.004)
 batch(pump,2)
 const pair=group(a)
 for(const x of [-.022,.022]){
  const slot=group(pair,x,0,0)
  barrel(slot,0xad2022,0,.02,.108,16)
  barrel(slot,brass,.047,.021,.02,16)
  barrel(slot,bronze,.058,.01,.004,14)
 }
 for(const slot of pair.children)batch(slot,2)
 const gate=group(a,0,-.066,.089)
 box(gate,ink,0,-.012,0,.091,.018,.156,.008)
 box(gate,metal,0,-.023,0,.065,.006,.12,.001)
 batch(gate,2)
 return {pump,pair,gate}
}
function axe(root){
 let a=group(root,0,.254,0)
 beam(a,0xca6328,[0,-.428,0],[0,.193,0],.033,.044,12)
 for(let j=0;j<11;j++)cyl(a,j===8||j===10?brass:edge,0,-.408+.023*j,0,.0365,.024)
 for(let i=0;i<4;i++)cyl(a,0x452733,0,-.342+i*.036,0,.0375,.01).rotation.z=-.095
 const b=group(a,0,.09,.03);b.rotation.z=.219
 shape(b,iron,[[-.13,-.086],[-.103,.081],[.062,.091],[.297,.04],[.096,.021],[.074,-.021],[-.078,-.038]],.061,.006)
 shape(b,brass,[[-.135,-.091],[-.107,.087],[-.082,.082],[-.091,-.063]],.064,.005)
 shape(b,steel,[[-.151,-.094],[-.126,.084],[-.108,.084],[-.135,-.092]],.061,.003)
 cyl(b,metal,-.03,.027,.041,.019,.013,14).rotation.x=PI/2
 box(b,edge,-.03,.027,.049,.029,.004,.004).rotation.z=.79
 shape(b,0x424450,[[-.08,-.03],[-.073,.06],[.052,.065],[.135,.053],[.062,.043],[.048,-.016]],.064,.002)
 for(let s of [-1,1])box(b,0xc68d45,-.094,0,.033*s,.006,.142,.003).rotation.z=-.14
 beam(a,0x86482e,[-.02,-.14,.025],[-.025,.064,.03],.002,.0015)
 cyl(a,0x56321e,0,.052,0,.047,.026,12)
 batch(root,2)
}

// Uneven folded rays keep the muzzle accent visible behind the barrel shoe.
function turbineFlash(){
 return canvas(192,192,g=>{
  g.translate(96,96)
  const halo=g.createRadialGradient(0,0,1,0,0,94)
  halo.addColorStop(0,'#fffeda');halo.addColorStop(.25,'#ffe2a3eb')
  halo.addColorStop(.5,'#ff9a2999');halo.addColorStop(1,'#ff6d1900')
  g.fillStyle=halo;g.fillRect(-96,-96,192,192)
  for(let i=0;i<10;i++){
   g.rotate(PI/5)
   const extent=63+29*Math.sin(1.86*i)
   g.beginPath();g.moveTo(-17,0);g.lineTo(-5,extent*.65)
   g.lineTo(0,extent);g.lineTo(13,0);g.closePath()
   g.fillStyle=i%3?'#ffe894aa':'#fffadf';g.fill()
   if(i%2)g.fillRect(-5,extent-6,3,7)
  }
 })
}
// Time to shoulder, recovery, rearward travel, rise, muzzle pitch, roll.
// Dimensions are seconds, metres and radians in the first-person scene.
// The rotary gun has its own moving cradle. Only its extra torque is added here.
const discharge=[
 [.026,.218,.072,.049,.082,-.044],  // launch tube
 [.012,.066,.009,.001,.004,.011],   // turbine
 [.016,.098,.049,.014,.039,.025],   // carbine
 [.018,.154,.041,.022,.049,-.027],  // bolt release
 [.025,.201,.084,.043,.127,-.048],  // pump shotgun
 null,
 [.033,.27,.112,.038,.123,-.066],   // scoped rifle
 [.016,.071,.006,.001,.005,.006],   // pressure hose
 [.014,.116,.056,.017,.065,.031],   // rivet driver
 [.015,.137,.049,.022,.131,-.069],  // sidearm
 null
]
function handResponse(delta,kind,p,t,r,zoom){
 // Drive each pulse from an event timestamp. A missed frame cannot build
 // extra displacement, and repeated renders at one time give the same pose.
 const aim=1-.94*zoom,depth=1-.37*zoom
 const hurt=p.hurtAge??Infinity,hit=p.impactAge??Infinity
 const side=p.hurtSide===-1?-1:1
 const pain=windowed(hurt,0,.037,.05,.212)-.21*windowed(hurt,.156,.217,.23,.332)
 const drag=windowed(hurt,.015,.072,.09,.278)
 const weight=clamp(p.impactPower??0,0,1)
 const accent=Math.sqrt(weight)*(p.impactKill?1.24:p.impactHead?1.11:1)
 const contact=accent*(windowed(hit,0,.019,.023,.086)-.31*windowed(hit,.064,.095,.106,.171))
 const steady=1-.53*windowed(r,0,.16,.8,1)
 // The camera faces -Z. An incoming hit drops the grip, rolls it away
 // from the blow and pulls it inward before the support hand catches up.
 let x=.028*side*pain,y=-.033*pain,z=(p.hurtBack?-.016:.027)*pain
 let pitch=-.051*drag,yaw=.031*side*drag,bank=-.077*side*pain
 let hold=0
 if(kind===5||kind===10){
  // Slow the blade only when that swing actually struck. Delayed rocket
  // damage and burn ticks must not interrupt a later, unrelated swing.
  const heavy=p.heavy,at=kind===10?(heavy?.174:.073):(heavy?.245:.109)
  if(weight>0&&hit>=0&&Math.abs(t-hit-at)<.028){
   const duration=heavy?.044:.026
   hold=Math.min(hit,duration)*(1-step(hit,duration,duration*4.3))*.89
   const block=contact*(heavy?1:.73)
   x+=(heavy?.017:-.014)*block
   y+=.018*block;z+=.046*block
   pitch+=.108*block;bank+=(heavy?-.105:.076)*block
  }
 }else{
  const [peak,span,travel,lift,angle,twist]=discharge[kind]
  // The stock reaches its stop before the barrel climbs. The counter-
  // rotation starts as the springs return, before the next automatic shot.
  const back=windowed(t,0,peak,peak*1.08,span*.82)
  const rise=windowed(t,peak*.21,peak*1.62,peak*1.86,span)
  const settle=windowed(t,span*.65,span*.91,span*.95,span*1.15)
  const drift=Math.sin((p.ammo?.[p.weapon]||0)*2.413)
  const snap=back-.135*settle,arc=rise-.152*settle
  const lateral=twist*(.52+.48*drift)
  const confirm=contact*(kind===7?.23:kind===1?.41:1)
  x+=lateral*.19*snap+.004*confirm
  y+=lift*arc+.004*confirm
  z+=travel*snap+.014*confirm
  pitch+=angle*arc+.009*confirm
  yaw+=lateral*.34*arc
  bank+=twist*(snap*(1+.21*drift)-.28*arc)+.017*confirm
  if(kind===3){
   // After the bowstring lets go, the limbs oscillate once.
   bank+=.032*windowed(t,.038,.068,.078,.143)-.012*windowed(t,.102,.143,.157,.205)
  }else if(kind===4||kind===6){
   // End stops of the sliding fore-end and bolt share the wrist solve.
   const stop=kind===4?windowed(t,.225,.271,.28,.327)-windowed(t,.41,.453,.46,.522):
    windowed(t,.241,.281,.299,.36)-windowed(t,.614,.664,.683,.755)
   z+=.015*stop;y-=.006*stop;bank-=.019*stop
  }else if(kind===7){
   const jet=windowed((p.gear?.primary.airTime||2)-(p.airCD||0),.033,.088,.102,.246)
   bank-=.042*jet;pitch+=.035*jet
  }
 }
 delta[0]=x*steady*aim;delta[1]=y*steady*aim
 delta[2]=z*steady*depth;delta[3]=pitch*steady*aim
 delta[4]=yaw*steady*aim;delta[5]=bank*steady*aim
 return hold
}
export function makeView(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,2,.018,5)
 const mount=group(scene),sharedArms=group(scene),arms=armsForView(sharedArms)
 const rivet=makeRivetView(scene)
 const models=Array.from({length:6},()=>group(mount))
 models[0].scale.set(.818,.866,.907)
 const rocket=cannon(models[0]),ar=carbine(models[2]),bow=crossbow(models[3]),spas=shotty(models[4])
 axe(models[5])
 const crew={}
 for(let role=4;role<=6;role++){
  const kit=crew[role+2]=makeWeapon(role)
  mount.add(kit.root);models.push(kit.root)
 }
 models.push(group(mount),group(mount))
 const pistol=kestrel(models[9])
 pistol(0,2,0,false)
 rocket.standard.name='StockTube';rocket.loads[0].name='FourRack';rocket.loads[1].name='EightRack'
 spas.pair.name='LooseShells'
 const gunRoots=models.slice()
 gunRoots[1]=rivet.gun.root
 const attachments=[
  null,conversion(gunRoots[1],1,[0,0,.594],.125),
  conversion(gunRoots[2],2,[0,0,-.366],.061),
  conversion(gunRoots[3],3,[0,0,-.307],.066),
  conversion(gunRoots[6],4,[0,0,-.733],.049),
  conversion(gunRoots[7],5,[0,0,-.49],.099),
  conversion(gunRoots[8],6,[0,0,-.335],.057)
 ]
 let viewer
 spike(models[10])
 bow({clock:0,since:2,ammo:[6]},0,0)
 const showpieces=gunRoots.map(model=>model.clone(true))
 const sun=new T.DirectionalLight(0xffeddc,2.75);sun.position.set(-3,5,-1)
 const rim=new T.DirectionalLight(0x9dc4ff,1.45);rim.position.set(1,1.5,3)
 scene.add(new T.HemisphereLight(0xfff8ff,0xf9a18b,1.35),sun,rim)
 // A cool edge light preserves the paint and texture of each weapon.
 const guard=new T.DirectionalLight(0x60ffe0,0)
 guard.position.set(-1,1,-2);scene.add(guard)
 const glow=new T.PointLight(0xff9926,0,1,.9);mount.add(glow)
 const blast=glowTex('#ffb057'),rotaryBlast=turbineFlash()
 const flash=new T.Sprite(new T.SpriteMaterial({map:blast,depthWrite:false,blending:T.AdditiveBlending}))
 mount.add(flash)
 const muzzles=[[0,0,-.346],[0,.08,-.67],[0,0,-.496],[0,.081,-.425],[0,.042,-.51],null,...Object.values(crew).map(w=>w.muzzle.position.toArray()),[0,.072,-.26],null]
 const shells=[]
 for(let i=0;i<6;i++){
  const shell=group(scene)
  barrel(shell,brass,0,.008,.041,12);barrel(shell,copper,.019,.009,.005,12)
  barrel(shell,ink,-.021,.007,.002,12)
  batch(shell,2);shell.visible=false;shells.push(shell)
 }
 let previous=0,shield=false,shot=-1,shellIndex=0
 let walk=0,strafe=0,air=0,drop=0,landing=0
 let lastKind=-1
 const response=new Float64Array(6)
 let previousPose,previousTouch
 function render(renderer,mainCamera,p){
  if(p.dead)return
  const fresh=p.clock<previous||p.clock===0,dt=fresh?0:clamp(p.clock-previous,0,.11)
  previous=p.clock
  if(fresh){
   for(const s of shells)s.visible=false
   shot=-1;walk=strafe=air=drop=landing=0;previousPose=null
  }
  const change=1-p.draw,outgoing=p.stowed>=0&&change<.34
  const w=outgoing?p.stowed:p.weapon,kind=w?(p.gear?.slots[w]?w+8:w+3):p.type>=4?p.type+2:p.type
  const t=outgoing?5:p.since,r=outgoing?0:reloadPhase(p)
  const stowing=outgoing&&kind===lastKind&&previousPose
  const zoom=(w===1||kind===2||kind===6)&&!outgoing?p.zoom:0
  const draw=outgoing?step(change,0,.34):1-step(change,p.stowed>=0?.34:0,.968)
  shield=p.shield>0
  guard.intensity=shield?.7+.3*Math.sin(p.clock*9):0
  const aspect=mainCamera.aspect
  if(camera.aspect!==aspect||camera.fov===50){
   camera.aspect=aspect;camera.fov=2*Math.atan(Math.max(.46,.917/aspect))*180/PI;camera.updateProjectionMatrix()
  }
  const custom=kind===1
  if(!w&&attachments[p.type])attachments[p.type].visible=!!p.gear?.slots[0]
  repaint(gunRoots[kind],p.gear?.paint.hex)
  const entering=kind!==lastKind
  if(entering){
   models.forEach((m,i)=>m.visible=i===kind)
   rivet.root.visible=custom
   flash.material.map=custom?rotaryBlast:blast
   lastKind=kind
  }
  mount.visible=kind!==6||zoom<.62
  sharedArms.visible=!custom&&mount.visible
  // Movement is tied to stride distance, never to rendered frame count.
  const k=1-Math.exp(-16*dt),sway=1-.86*zoom
  walk=mix(walk,p.moving,k)
  strafe=mix(strafe,clamp((p.vx*Math.cos(p.yaw)-p.vz*Math.sin(p.yaw))/6,-1,1),k)
  if(p.onFloor&&drop<-.9)landing=clamp(-drop*.007,0,.049)
  drop=p.vy;landing*=Math.exp(-dt*14)
  air=mix(air,clamp(-p.vy*.005,-.031,.03),k)
  const phase=p.phase
  const dx=(Math.sin(phase)*.012*walk-.011*strafe-p.swayX)*sway
  const dy=(.008*Math.cos(2*phase-.54)*walk+.0024*Math.sin(p.clock*2.77)+p.swayY+air-landing)*sway
  const roll=(.017*Math.cos(phase-.2)*walk-.034*strafe-1.42*p.swayX)*sway
  const impulse=(attack,recover)=>step(t,0,attack)*(1-step(t,attack,recover))
  const stop=outgoing?0:handResponse(response,kind,p,t,r,zoom)
  if(custom){
   // The turbine and both solved arms share one parent. Apply the
   // additional impact there so all three sockets stay coincident.
   const k=1-draw
   rivet.root.position.set(response[0]*k,response[1]*k,response[2]*k)
   rivet.root.rotation.set(response[3]*k,response[4]*k,response[5]*k,'YXZ')
   rivet.update(p,{dt,aspect,fresh:fresh||entering,draw,outgoing,walk,dx,dy,roll,r,t,shield})
   mount.position.set(0,0,0);mount.rotation.set(0,0,0)
   previousPose=null
  }else{
   let pose,parts,contact
   if(stowing)pose=previousPose
   else if(kind===0){
    const a=windowed(r,.026,.291,.747,.986),lid=lidTravel(r)
    const drum=drumTravel(r)
    const lift=drumLift(r)
    const center=windowed(r,.04,.228,.822,.994)
    pose=[.257-.065*center,-.246+.007*a,-.769-.062*a,
     .065-.026*a,.18+.239*a,.022+.295*a]
    rocket.standard.visible=p.launcher===0
    rocket.loads[0].visible=p.launcher===0
    rocket.loads[1].visible=p.launcher===1
    rocket.hinge.rotation.x=-1.25*lid
    rocket.clip.position.set(-.296*drum,.046+.12*lift-.21*drum,.048+.133*drum)
    rocket.clip.rotation.set(-.37*drum,PI*step(r,.523,.574),-.542*drum)
    parts=rocket
   }else if(kind===2){
    const a=windowed(r,.008,.244,.672,.954),side=windowed(r,.19,.46,.616,.962)
    const pull=magazineTravel(r),rack=boltTravel(r)
    const snap=impulse(.018,.122)
    pose=[mix(.243-.106*side,0,zoom),mix(-.241+.089*a,-sightHeight,zoom),-.681-.08*a+.04*zoom,
     .073*(1-zoom)+.094*a,.165*(1-zoom)+.25*side,-.014*(1-zoom)-1.214*a]
    ar.mag.position.set(-.013*pull,-.048-.232*pull,.017+.059*pull)
    ar.mag.rotation.set(.19+.193*pull,0,-.098*pull)
    ar.bolt.position.z=.047*snap+.096*rack
    parts=ar
   }else if(kind===3){
    parts=bow(p,r,dt)
    const heal=parts.glow,a=windowed(r,.017,.273,.69,.973)
    pose=[.263-.076*a-.034*heal,-.266+.053*a+.034*heal,-.771-.05*a,
     .067-.064*a,.121+.216*a,-.028-.72*a+.061*heal]
   }else if(kind===4){
    const a=windowed(r,.024,.254,.686,.887)
    const pump=windowed(t,.132,.271,.305,.453)*(1-a)+.68*windowed(r,.837,.905,.928,.997)
    const insert=step(r,.35,.667)
    pose=[mix(.18-.029*pump-.036*a,0,zoom),mix(-.214+.028*pump+.086*a,-.158,zoom),
     -.754-.102*a+.051*pump,mix(.067,.006,zoom)+.016*a,.211*(1-zoom)+.19*a,-.025*(1-zoom)-.059*pump-1.28*a]
    spas.pump.position.z=.114*pump
    spas.pair.visible=r>.258&&r<.687
    spas.pair.children[1].visible=p.ammo[1]<7&&p.backup[1]>1
    const pickup=step(r,.258,.381)
    spas.pair.position.set(-.043*(1-insert)+.125*(1-pickup),-.263+.204*insert,.135-.077*insert+.189*(1-pickup))
    spas.pair.rotation.x=.37*(1-insert)
    spas.gate.rotation.x=.68*windowed(r,.386,.551,.651,.728)
    parts=spas
   }else if(kind===9||kind===10){
    const item=kind===9?pistol(r,t,zoom,p.ammo[1]===0):stab(t-stop,p.heavy)
    pose=item.pose;contact=item.touch
   }else if(kind>=6){
    parts=crew[kind]
    parts.pose(p)
    if(kind===6){
     const a=windowed(r,.01,.215,.696,.965)
     const cycle=windowed(t,.122,.281,.422,.664),align=step(zoom,0,.62)
     pose=[mix(.244-.076*a-.072*cycle,0,align),mix(-.262+.119*a+.069*cycle,-.127,align),
      mix(-.695-.098*a,-.32,align)+.022*cycle,
      .079*(1-align)-.058*a,.15*(1-align)+.224*a,-.046*(1-align)-.986*a-.202*cycle]
    }else if(kind===7){
     const a=windowed(r,.012,.162,.731,.962),blast=windowed((p.gear?.primary.airTime||2)-(p.airCD||0),0,.061,.093,.394)
     const fire=(1-step(t,.075,.16))*(1-blast)
     pose=[.253-.056*a,-.216+.103*a+.039*blast+.005*fire*Math.sin(p.clock*37),
      -.72-.096*a+.078*blast+.018*fire,.075+.056*blast-.057*a,.205+.192*a,-.024-.59*a]
    }else{
     const a=windowed(r,.018,.206,.694,.954)
     const drop=windowed((p.gear?.primary.cooldown||14)-(p.deployCD||0),0,.106,.183,.42)
     pose=[.196-.039*a,-.183+.065*a-.137*drop,-.635-.103*a,
      .082-.036*a-.198*drop,.177+.237*a,-.02-.618*a+.126*drop]
    }
   }else pose=axePose(t-stop,p.heavy)
   // Store the resolved pose for weapon changes and derive both wrists
   // from its transformed sockets. No offset is applied to either hand.
   if(!outgoing)for(let i=0;i<6;i++)pose[i]+=response[i]*(1-draw)
   let [x,y,z,pitch,yaw,bank]=pose
   // First lower the previous item, then raise the next one from its own side.
   if(kind===5||kind===10){
    x-=.079*draw;y-=.272*draw;bank+=1.58*draw
   }else if(kind===0&&!outgoing){
    x+=.235*draw;y-=.392*draw;pitch+=.32*draw;yaw-=.39*draw;bank-=.28*draw
   }else{
    x+=.011*draw;y-=.273*draw;pitch-=.354*draw;bank+=.33*draw;yaw+=.228*draw
   }
   mount.position.set(x+dx,y+dy,z)
   mount.rotation.set(pitch+(air-landing)*.93*sway,yaw+.49*dx,bank+roll,'YXZ')
   mount.updateMatrixWorld(true)
   const touch=stowing?previousTouch:contact||grips(kind,r,parts,t)
   if(!outgoing){previousPose=pose;previousTouch=touch}
   arms(p.type,models[kind],touch.left,touch.right)
  }
  // A shot emitted on the render tick has zero age. Show its first flash
  // immediately, including on the first frame of a short automatic burst.
  const pulse=Math.exp(-t*(kind===0?23:35))
  if(kind!==5&&kind!==10){
   flash.position.set(...muzzles[kind]).multiply(models[kind].scale)
   if(kind===0&&!p.launcher)flash.position.z=-.443
   if(custom)flash.position.set(0,0,.174).applyMatrix4(rivet.muzzle.matrixWorld)
   glow.position.copy(flash.position);glow.position.y+=.056;glow.position.z+=.108
  }
  flash.visible=kind!==5&&kind!==10&&kind!==7&&t<.091
  flash.material.rotation=custom?(p.ammo[0]%7)*.84+t*8:0
  flash.scale.setScalar((custom?.704:[.404,.351,.28,.152,.368,0,.483,0,.246,.235,0][kind])*(.54+.68*pulse))
  flash.material.opacity=custom?Math.min(1,1.52*pulse):pulse*(1-.75*zoom)
  glow.intensity=flash.visible?.825*pulse:kind===7&&t<.12&&!(p.airCD>(p.gear?.primary.airTime||2)-.2)?.17+.052*Math.sin(p.clock*47):0
  // Independent ejection path, integrated in camera space after the port releases.
  if((((kind===1||kind===2||kind===9)&&t<.07)||((kind===4||kind===6)&&t>=.225&&t<.324))&&Math.abs((p.clock-t)-shot)>.001){
   shot=p.clock-t
   const shell=shells[shellIndex++%shells.length]
   shell.scale.setScalar(kind===4?1.55:kind===6?1.32:1)
   if(custom)rivet.port.getWorldPosition(shell.position)
   else if(kind===6)shell.position.set(.062,.048,.121).applyMatrix4(mount.matrixWorld)
   else shell.position.set(kind===9?.039:kind===2?.063:kind===4?.058:.134,.084,.046).applyMatrix4(mount.matrixWorld)
   shell.visible=true;shell.userData.age=0
  }
  for(const shell of shells)if(shell.visible){
   const age=shell.userData.age+=dt
   shell.position.x+=dt*1.12;shell.position.y+=dt*(.826-age*7.6);shell.position.z+=dt*.33
   shell.rotation.set(age*13,age*17,age*7)
   shell.visible=age<.414
  }
  renderer.clearDepth()
  renderer.render(scene,custom?rivet.optics:camera)
 }
 render.inspect=(renderer,desk,gear)=>{
  if(!viewer)viewer=inspectWeapon(renderer,showpieces)
  return viewer(desk,gear)
 }
 return render
}
