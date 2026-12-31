import {T,v,group,box,ball,cyl,PI,tau,loft,sweep,line,mirror,ring,disc,jewel,sides,gold,light,shade,bright,ink,steel,silver,leather,deep,flap,blue,ice,pack,joint} from './sculpt.js'

const black=0x1a1322,iron=0x3d3343,bronze=0x402f2b,pale=0xfff2bd
function pin(p,x,y,z,r){
 disc(p,shade,x,y,z,r,.046,12)
 for(let s of sides){
  disc(p,gold,x,y,z+.024*s,.91*r,.012,12)
  ring(p,light,x,y,z+.032*s,.68*r,.005,1,1,14)
  disc(p,ink,x,y,z+.033*s,.6*r,.006,10)
  disc(p,blue,x,y,z+.037*s,.35*r,.006,8)
 }
}
function tube(a,c,z,r,length,n=14,ratio=1){
 let b=cyl(a,c,0,0,z,r,length,n,ratio*r);b.rotation.x=PI/2;return b
}
function vents(a,count,r,z,d,c=gold){
 for(let j=0;j<count;j++){
  let m=group(a);m.rotation.z=tau*j/count
  box(m,c,0,r,z,.014,.01,d)
 }
}
export function weapon(p,t){
 const a=joint(p,'gun')
 // Separate articulated assemblies. pack() would otherwise freeze every hinge.
 const moving=[],part=(name,x=0,y=0,z=0)=>{
  const piece=joint(null,name,x,y,z)
  moving.push(piece)
  return piece
 }
 if(t===0){
  const lid=part('Latch',0,.104,.226),drum=part('Load',0,.072,.116)
  box(a,ink,0,.072,.115,.156,.047,.224,.012)
  for(const s of sides){
   box(a,steel,s*.078,.099,.117,.012,.022,.23,.005)
   cyl(a,gold,s*.076,.112,.225,.021,.024,12).rotation.z=PI/2
  }
  box(lid,iron,0,.044,-.109,.147,.028,.23,.007)
  box(lid,steel,0,.03,-.111,.123,.008,.207)
  for(let j=0;j<8;j++)box(lid,bronze,0,.062,-.034-j*.021,.105,.012,.011,.003)
  box(lid,gold,0,.032,-.228,.058,.052,.021,.006)
  cyl(drum,iron,0,0,0,.071,.092,20)
  cyl(drum,steel,0,.046,0,.074,.009,20)
  cyl(drum,black,0,.052,0,.061,.008,20)
  for(const count of [4,8]){
   const tray=part('Rounds'+count),r=count===4?.021:.014
   for(let j=0;j<count;j++){
    let x=.043*Math.cos((j+.5)*tau/count),z=.043*Math.sin((j+.5)*tau/count)
    cyl(tray,gold,x,.059,z,r,.01,12)
    cyl(tray,bronze,x,.065,z,.62*r,.005,10)
    cyl(tray,light,x,.068,z,.23*r,.002,8)
   }
  }
  tube(a,bronze,.069,.078,1.094,16)
  tube(a,iron,-.467,.061,.334)
  tube(a,bronze,-.648,.083,.105,10)
  tube(a,black,-.697,.067,.014)
  tube(a,gold,-.41,.083,.039)
  tube(a,ink,-.366,.089,.046)
  tube(a,0x6a523d,.057,.076,.77)
  for(let z of [-.635,-.387,-.326,.214,.578])tube(a,0x775645,z,.085,.009,16)
  // Offset stirrup matches the grip on the eye-space launcher.
  for(const y of [-.141,-.004]){
   box(a,bronze,.131,y,.289,.154,.036,.04,.008).rotation.z=y<-.1?-.11:0
   cyl(a,steel,.191,y,.289,.028,.022,12)
   cyl(a,gold,.191,y-.003,.289,.029,.012,12)
  }
  box(a,ink,.071,-.074,.289,.04,.149,.055,.009).rotation.z=.17
  cyl(a,leather,.192,-.073,.289,.024,.133,14)
  for(let i=0;i<7;i++)cyl(a,bronze,.192,-.117+i*.014,.289,.025,.004,14)
  for(let z of [.096]){
   const g=group(a,0,-.087,z)
   box(g,leather,0,0,0,.074,.106,.078,.014)
   box(g,gold,0,-.051,0,.078,.012,.083)
  }
  tube(a,gold,.272,.087,.058)
  tube(a,bronze,.462,.084,.311,10)
  for(let s of sides){
   let b=mirror(a,s)
   box(b,bronze,.068,.008,-.044,.022,.067,.51)
   for(let j=0;j<12;j++)box(b,0xb87631,.08,.012,j*.011-.144,.003,.026,.005)
   const badge=group(b,.084,0,.434);badge.rotation.y=PI*.5
   jewel(badge,[gold,light,shade],[[.126,.061],[-.121,.043],[-.115,-.055],[.123,-.066]],[0,-.01],.007)
   jewel(badge,[ink,deep,leather],[[.114,.05],[-.073,.039],[-.1,-.039],[.082,-.037]],[0,.01],.005,.008)
   line(badge,gold,[[-.095,-.039,.016],[.018,.031,.016],[.089,-.037,.016]],.008)
   jewel(badge,[gold,light,gold],[[.013,.016],[.064,-.033],[-.048,-.029]],[.016,-.019],.003,.018)
   line(badge,bright,[[.098,-.036,.021],[.109,.041,.021],[-.107,.042,.021]],.003)
  }
  tube(a,black,.614,.079,.012,24)
  // Open muzzle with a recessed bore and concentric, bevelled rifling rings.
  const metal=0x3d3343
  const sleeve=group(a);sleeve.rotation.x=PI*.5
  for(let [c,r,z,len] of [[metal,.098,.656,.116],[0x493937,.094,.682,.104],[0x221621,.075,.676,.112]]){
   const mesh=new T.Mesh(new T.CylinderGeometry(r,r,len,24,1,true),new T.MeshBasicMaterial({color:c}))
   mesh.position.y=z;sleeve.add(mesh)
  }
  vents(a,10,.098,.632,.048,bronze)
  ring(a,0x3d3343,0,0,.704,.093,.009,1,1,24)
  ring(a,0x776762,0,0,.731,.087,.012,1,1,24)
  ring(a,steel,0,0,.735,.095,.003,1,1,24)
  for(let j=0;j<4;j++)ring(a,j===3?0x4a3932:deep,0,0,.636+j*.029,.073,.003,1,1,22)
  box(a,bronze,0,-.104,.059,.077,.176,.072,.01).rotation.x=.18
  box(a,ink,0,.113,.506,.018,.064,.048)
  box(a,gold,0,.142,.506,.016,.015,.041)
 }else if(t===3){
  const alloy=0x334355,trim=0xffa640
  box(a,ink,0,-.017,-.144,.086,.102,.22,.012)
  box(a,alloy,0,-.02,-.236,.094,.151,.046,.01)
  box(a,alloy,0,.002,.07,.102,.114,.273,.016)
  box(a,ink,0,-.085,-.011,.063,.146,.061,.008).rotation.x=.24
  const mag=part('Load',0,-.13,.135),bolt=part('Latch',0,0,.008)
  mag.rotation.x=-.24
  for(const s of sides){
   box(a,steel,s*.052,.001,-.022,.009,.037,.143,.004)
   box(a,ink,s*.058,.001,-.022,.005,.023,.126)
   for(let j=0;j<3;j++)box(mag,alloy,s*.039,-.009,.025-.025*j,.005,.091,.012,.002)
   for(let j=0;j<3;j++)box(a,alloy,s*.053,.034,-.025+.018*j,.007,.016,.006)
  }
  box(bolt,steel,.067,.002,0,.021,.024,.062,.005)
  box(bolt,ink,.09,.003,-.012,.042,.029,.027,.005)
  box(bolt,trim,.112,.003,-.012,.009,.022,.025,.003)
  for(let j=0;j<7;j++)box(a,steel,0,.08,.021+j*.016,.051,.008,.008)
  for(const s of sides)for(let j=0;j<3;j++)box(a,trim,s*.045,-.009,-.119-j*.026,.006,.041,.009).rotation.x=-.32
  box(mag,ink,0,0,0,.077,.182,.09,.009)
  box(mag,trim,0,-.072,0,.08,.014,.094)
  tube(a,ink,.352,.034,.389,12)
  tube(a,alloy,.293,.062,.215,8)
  for(let z of [.19,.361,.397])tube(a,trim,z,.064,.014,8)
  for(const s of sides){
   box(a,trim,s*.051,.02,.033,.01,.023,.113)
   for(let j=0;j<4;j++)box(a,ink,s*.056,.014,.216+.036*j,.012,.027,.018)
  }
  box(a,ink,0,.065,.086,.057,.023,.208,.006)
  ring(a,ink,0,.105,.073,.039,.011)
  disc(a,0x2abaca,0,.105,.073,.031,.009,14)
  tube(a,alloy,.54,.049,.069,12)
  tube(a,ink,.575,.031,.004,12)
 }else{
  tube(a,0x7d301d,.067,.055,.6)
  tube(a,gold,.188,.069,.425,8)
  tube(a,shade,.378,.047,.258,10)
  for(let z of [.062,.205,.34,.508])tube(a,light,z,.069,.032,10)
  tube(a,gold,.541,.069,.06,10)
  tube(a,ink,.574,.048,.009)
  box(a,bronze,0,-.062,-.018,.049,.121,.052).rotation.x=.256
  for(let s of sides){
   let b=mirror(a,s)
   const o=group(b,.065,.003,.156);o.rotation.y=PI*.5
   pin(o,0,0,0,.052)
  }
  const clip=part('Load',0,-.113,.149);clip.rotation.x=-.31
  for(const s of sides){
   box(clip,light,s*.033,0,0,.009,.128,.014)
   box(clip,ice,0,.005,s*.034,.011,.077,.006)
   box(a,ink,s*.037,.082,.147,.019,.018,.26,.004)
  }
  for(const y of [-.04,.029,.054])cyl(clip,gold,0,y,0,.039,.009,12)
  cyl(clip,0x18b64b,0,0,0,.035,.133,10);cyl(clip,gold,0,-.061,0,.041,.033,10)
  box(a,shade,0,.068,.064,.045,.037,.094)
 }
 pack(a)
 for(const piece of moving)a.add(pack(piece))
 return a
}

