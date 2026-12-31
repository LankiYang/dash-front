import {T,PI,clamp,mix,v,group,box,ball} from './mesh.js'
import {loft,disc,ring,sweep,line,pack,steel,silver} from './figures/sculpt.js'

// The local origin is the object inside the fist. +Y goes from wrist to
// knuckles and +Z points out through the back of the hand.
const kits=[
 {skin:0xff9c84,shade:0xc85b54,glove:0x301b2d,pad:0x533245,edge:0x181422,seam:0xb67647,cloth:0xc63327,tip:0xffad86},
 {skin:0xc28058,shade:0xae6849,glove:0x173343,pad:0x255069,edge:0x0c1825,seam:0xffecc0,cloth:0x173343,tip:0x255069},
 {skin:0xf4a57b,shade:0xcf734c,glove:0x1f2230,pad:0x373643,edge:0x131526,seam:0xa79b90,cloth:0xb13135,tip:0x322d38},
 {skin:0xffc09e,shade:0xe39576,glove:0xe9e4d9,pad:0xfff7e6,edge:0xa1a7b0,seam:0xdc4f62,cloth:0xd65370,tip:0xfff6e9},
 {glove:0x20203a,pad:0x464775,edge:0x101225,seam:0x5cddf2,cloth:0xe8dfce,tip:0x353755},
 {glove:0x492e2a,pad:0x8b4829,edge:0x221b24,seam:0xffb932,cloth:0x363339,tip:0x673936},
 {glove:0x18293c,pad:0x235372,edge:0x101725,seam:0xf9be33,cloth:0x243955,tip:0x35566a}
]
function cuff(p,t,k){
 const {glove,edge,pad,seam,cloth}=k
 if(t===1){
  loft(p,cloth,[[-.118,.073,.066],[-.112,.075,.068],[-.091,.073,.064],[-.027,.063,.06],[.009,.059,.057]],24)
  loft(p,0xff9b25,[[-.018,.063,.06],[-.013,.063,.06],[.012,.061,.058],[.016,.057,.056]],24)
  for(let i=0;i<2;i++){
   const y=-.084+.034*i,r=.074-.006*i
   loft(p,i?0xffecc0:0xff9b25,[[y,r,r-.008],[y+.014,r-.002,r-.01]],24)
  }
  return
 }
 if(t===3){
  loft(p,glove,[[-.151,.074,.062],[-.09,.058,.055],[-.066,.061,.053],[-.032,.045,.041],[.018,.046,.04]],22,.89)
  loft(p,cloth,[[-.113,.068,.06],[-.092,.062,.057]],22,.89)
  loft(p,0xffffff,[[-.143,.076,.066],[-.127,.074,.063]],22,.89)
  return
 }
 if(t>=4){
  loft(p,edge,[[-.157,.084,.08],[-.138,.082,.078],[-.047,.069,.062],[-.03,.056,.054],[.016,.049,.046]],26,.88)
  loft(p,t===4?pad:glove,[[-.139,.085,.08],[-.122,.083,.078],[-.061,.076,.067],[-.046,.071,.065]],26,.88)
  for(const [y,r] of [[-.143,.086],[-.059,.077]]){
   loft(p,seam,[[y,r,r-.005],[y+.009,r-.001,r-.006]],26,.88)
  }
  for(let j=0;j<8;j++){
   const f=group(p);f.rotation.y=j*PI/4
   if(t===4){
    for(const side of [-1,1])box(f,seam,.009*side,-.091,.076,.006,.033,.003).rotation.z=-.61*side
   }else{
    box(f,pad,0,-.094,.075,.049,.055,.011,.004)
    for(const y of [-.108,-.085])box(f,t===5?seam:edge,0,y,.081,.032,.007,.002)
    disc(f,silver,0,-.096,.082,.005,.003,8)
   }
  }
  return
 }
 // Splayed leather gauntlet with an inset strap, raised piping and studs.
 loft(p,edge,[[-.116,.083,.074],[-.103,.082,.071],[-.051,.065,.059],[-.007,.054,.051],[.017,.048,.046]],26,.87)
 loft(p,glove,[[-.111,.084,.075],[-.099,.081,.073],[-.054,.073,.065],[-.045,.068,.063]],26,.87)
 for(const [y,r] of [[-.119,.085],[-.058,.074]]){
  loft(p,edge,[[y-.004,r-.001,r-.011],[y,r+.001,r-.006],[y+.006,r+.001,r-.006],[y+.01,r-.003,r-.011]],24,.86)
  loft(p,0x766074,[[y,r+.002,r-.005],[y+.002,r+.002,r-.005]],24,.86)
 }
 loft(p,pad,[[-.037,.063,.058],[-.019,.059,.055]],24,.88)
 for(const x of [-.038,.038]){
  const f=group(p,x,-.085,.065)
  f.rotation.y=Math.sign(x)*.32;f.rotation.x=.18
  disc(f,edge,0,0,0,.014,.005,14);disc(f,steel,0,0,.004,.011,.005,16)
  disc(f,silver,0,.002,.007,.006,.001,14)
 }
 box(p,edge,.005,-.031,.057,.049,.029,.011,.004)
 box(p,steel,.005,-.03,.062,.041,.022,.005,.002)
 box(p,glove,.006,-.029,.065,.027,.014,.004)
 box(p,seam,.011,-.03,.068,.014,.003,.002)
}
function forearm(p,t,k){
 const {skin,shade,cloth}=k
 // Asymmetrical pronator and extensor masses, with the hollow behind the cuff.
 const rows=[[-.395,.065,.069,-.008,-.008],[-.357,.078,.077,-.001,-.006],
  [-.321,.084,.082,.003,-.006],[-.269,.082,.077,.003,-.005],[-.21,.074,.068,0,-.004],
  [-.142,.065,.06,0,-.002],[-.102,.06,.055],[-.04,.047,.045],[0,.044,.039],[.021,.037,.035]]
 const sleeve=t>=2
 const mesh=loft(p,sleeve?cloth:skin,rows,32,.953)
 const g=mesh.geometry,colors=[],rgb=new T.Color()
 for(let i=0;i<rows.length;i++)for(let j=0;j<32;j++){
  const a=j*PI/16,factor=.81+.124*Math.cos(a)+.074*Math.sin(2*a)+.018*Math.cos(4*a)
  rgb.setHex(sleeve?cloth:skin).lerp(new T.Color(sleeve?0x441326:shade),[.46,.23,.06,0,.02,.26,.69,.75,.73,.66][i])
  colors.push(rgb.r*factor,rgb.g*factor,rgb.b*factor)
 }
 g.setAttribute('dye',new T.Float32BufferAttribute(colors,3))
 const hem=t===2?-.165:t===3?-.178:t>=4?-.169:-.302
 const color=t===3?0xffeee1:t===2?0x762132:cloth
 loft(p,color,[[hem-.102,.095,.091],[hem-.083,.1,.093],[hem-.064,.096,.09],[hem-.02,.092,.086],[hem-.012,.094,.09],[hem,.089,.086]],24)
 loft(p,t===0?0xffc55e:t===1?0xe6e1cd:t===2?0x361e2a:t>=4?k.seam:0xe5475a,[[hem-.052,.099,.093],[hem-.037,.097,.091]],24)
}
function handModel(root,t,side){
 const k=kits[t],{glove,edge,pad,seam,tip}=k
 const basis=group(root),palm=group(basis),digits=[]
 basis.scale.x=-side
 loft(palm,glove,[[-.131,.038,.034,.035],[-.096,.042,.034,.034],[-.079,.045,.035,.033],[-.046,.056,.031,.034],[-.014,.06,.027,.034],[.006,.055,.022,.035],[.013,.044,.015,.033]],24,.77)
 ball(palm,glove,.034,-.051,.021,.029,.046,.027,16)
 {
  // Palm seams and a stitched protective patch. No mirrored decals on the fingers.
  const panel=group(palm,0,-.045,.063);panel.scale.set(.82,.79,.73);panel.rotation.x=-.095
  box(panel,edge,0,0,0,.084,.063,.008,.009)
  box(panel,pad,0,0,.005,.078,.057,.008,.008)
  if(t===0){
   box(panel,0xa46034,0,.002,.01,.052,.034,.005,.006)
   box(panel,0xdba45d,0,.015,.013,.038,.003,.002)
  }else if(t===1){
   box(panel,0xff9b25,0,.002,.01,.054,.035,.005,.006)
   for(const x of [-.009,.009])box(panel,0xffecc0,x,.002,.014,.008,.022,.002).rotation.z=-.47
  }else if(t===3){
   box(panel,0x25877e,0,0,.011,.042,.013,.002)
   box(panel,0x25877e,0,0,.011,.013,.042,.002)
  }else if(t>=4){
   for(let j=-1;j<=1;j++)box(panel,t===4?k.cloth:edge,j*.021,0,.011,.016,.041,.009,.004).rotation.z=t===6?-.302:0
   box(panel,seam,0,-.017,.017,.057,.004,.002)
  }else{
   for(let j=-1;j<=1;j++)box(panel,0x596071,j*.019,0,.009,.013,.035,.007,.003)
  }
  for(const d of [-1,1])for(let j=0;j<4;j++)box(panel,seam,d*.034,-.019+j*.012,.01,.0018,.007,.0014)
  line(palm,edge,[[-.044,-.086,.046],[-.047,-.052,.052],[-.052,-.017,.048]],.002,6,3)
 }
 pack(palm)
 for(let j=0;j<4;j++){
  const x=(1.5-j)*.027,scale=[.98,1.05,.966,.81][j]
  const joint=group(basis,x,-.002-(j===3?.008:0),.035)
  joint.scale.set(.98,scale,scale)
  const base=group(joint)
  loft(base,glove,[[-.016,.012,.016],[0,.016,.019],[.013,.015,.017],[.032,.014,.015],[.043,.012,.013]],12,.83)
  {
   ball(base,pad,0,.008,.013,.013,.013,.011,12)
   loft(base,edge,[[.026,.0148,.016],[.031,.0148,.016]],12)
  }
  pack(base)
  const knuckle=group(joint,0,.037,0)
  // The two distal segments close around the grip. Exposed finger pads are matte.
  sweep(knuckle,tip,[[0,-.01,0,.012],[0,.002,0,.014],[0,.019,-.002,.012],[0,.031,-.009,.011],[0,.043,-.023,.01],[0,.047,-.031,.003]],12,3,[1,0,0])
  if(t===0){
   const nail=ball(knuckle,0xffd2ae,0,.046,-.017,.007,.003,.008,10)
   nail.rotation.x=.43
  }
  pack(knuckle)
  digits.push({joint,knuckle})
 }
 const thumb=group(basis,.047,-.06,.026)
 sweep(thumb,glove,[[-.011,-.018,.005,.015],[.002,0,.001,.024],[.014,.019,-.008,.021],[.022,.035,-.022,.017]],14,3,[1,0,0])
 sweep(thumb,tip,[[.022,.029,-.017,.016],[.022,.041,-.025,.016],[.017,.053,-.036,.014],[.011,.061,-.042,.011],[.008,.064,-.044,.004]],12,2,[0,1,0])
 pack(thumb)
 return function flex(curl){
  for(const [j,{joint,knuckle}] of digits.entries()){
   joint.rotation.set(-.01-(.319+.072*j)*curl,0,(1.55-j)*(-.16+.111*curl))
   knuckle.rotation.x=-.27-(1.18-.028*j)*curl
  }
  thumb.rotation.set(.5*(1-curl),.22*curl,-.49*(1-curl))
 }
}
const axis=v(),pole=v(),elbow=v(),wrist=v(),xAxis=v(),zAxis=v(),orient=new T.Matrix4(),rotation=new T.Quaternion(),fill=v(0,.5,.85),rot=new T.Euler()
function arm(parent,t,side){
 const hand=group(parent),fore=group(parent),band=group(parent)
 const size=[.933,1.179,.926,.904,.89,1.104,.981][t]
 const flex=handModel(hand,t,side)
 forearm(fore,t,kits[t]);cuff(band,t,kits[t]);pack(fore);pack(band)
 // A soft transition fills the inside of the cuff during large wrist rotations.
 const joint=ball(hand,kits[t].glove,0,-.091,.035,.044,.041,.041,20)
 joint.rotation.x=-.26
 hand.scale.setScalar(size)
 band.scale.set(size*.943,size*.881,size*.944)
 const shoulder=v(side*(t===0?.152:.195),-.247,-.012)
 return function pose(weapon,contact){
  // Both fingers and wrist are solved from the moving grip, even when the gun
  // pitches away. Only the elbow pole is camera-relative.
  const [x,y,z,rx,ry,rz,curl]=contact
  hand.position.set(x,y,z).applyMatrix4(weapon.matrixWorld)
  hand.quaternion.setFromEuler(rot.set(rx,ry,rz,'ZXY')).premultiply(weapon.getWorldQuaternion(rotation))
  flex(curl)
  wrist.set(0,-.097,.036).multiplyScalar(size).applyQuaternion(hand.quaternion).add(hand.position)
  const dist=Math.max(.001,axis.subVectors(wrist,shoulder).length())
  axis.multiplyScalar(1/dist)
  const a=.351,b=.386
  const along=clamp((a*a-b*b+dist*dist)/(2*dist),.035,a)
  pole.set(side*.91,-.87,.21);pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  elbow.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
  // Keep the upper arm below the bottom edge of the view while drawing.
  elbow.y=Math.min(elbow.y,wrist.y-.105,-.324)
  elbow.x=side*Math.max(side*elbow.x,t===0?.123:.169)
  const len=axis.subVectors(wrist,elbow).length()
  axis.normalize()
  fore.position.copy(wrist);band.position.copy(wrist)
  zAxis.set(0,0,1).applyQuaternion(hand.quaternion).lerp(fill,.36)
  xAxis.crossVectors(axis,zAxis).normalize();zAxis.crossVectors(xAxis,axis)
  fore.quaternion.setFromRotationMatrix(orient.makeBasis(xAxis,axis,zAxis))
  band.quaternion.copy(fore.quaternion)
  const radius=size*(t===0?.838:.939)
  fore.scale.set(radius,Math.max(len/.383,.61),radius)
 }
}
export function armsForView(scene){
 const sets=new Map()
 return (type,weapon,left,right)=>{
  if(!sets.has(type)){
   const root=group(scene),l=group(root),r=group(root)
   sets.set(type,{root,l,r,poseLeft:arm(l,type,-1),poseRight:arm(r,type,1)})
  }
  for(const [key,parts] of sets)parts.root.visible=key===type
  const set=sets.get(type)
  set.l.visible=!!left;set.r.visible=!!right
  if(left)set.poseLeft(weapon,left)
  if(right)set.poseRight(weapon,right)
 }
}
