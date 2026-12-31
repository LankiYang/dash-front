// Leather work gloves. Guard panels are shallow oval sections bent over the
// back of the glove. Soft edges and piping travel with each digit as it curls.
import {T,PI,tau,v,group,put,box,ball,beam,batch,canvas,paint,rng} from './mesh.js'
import {windowed} from './easing.js'
const deep=0x141921,leather=0x253848,pad=0x416174,ridge=0x698290,cream=0xdac69e,amber=0xe19c4d,
 copper=0x976244,red=0xb93530,crimson=0x812431,hide=0xb56b48,skin=0xc98058,
 welt=0x724636,russet=0xb17647,thread=0xd2b07a,soft=0x283b50,edge=0x172933,rubber=0x20262e
const fabric=canvas(128,128,c=>{
 const random=rng(107)
 c.fillStyle='#dedbda';c.fillRect(0,0,128,128)
 for(let i=0;i<128;i++){
  c.fillStyle='rgba(34,26,32,.14)'
  if(i%3===0)c.fillRect(i,0,.8,128)
  for(let j=0;j<128;j++){
   c.fillStyle=random()>.51?'rgba(255,245,234,.61)':'rgba(65,51,38,.12)'
   c.fillRect(i,j,1,1)
   if((i+j)%4===0){
    c.fillStyle='rgba(37,21,21,.19)';c.fillRect(i,j,1,1)
   }
  }
 }
 for(let k=0;k<72;k++){
  const x=random()*128,y=random()*128,w=random()*18+2
  c.fillStyle='rgba(255,246,221,.4)';c.fillRect(x,y,w,.7)
  c.fillStyle='rgba(50,18,30,.11)';c.fillRect(x,y+.8,w*.7,.53)
 }
},true)
const canvasRed=paint(red,fabric),canvasGrey=paint(0x344c5d,fabric)
const gloveInk=new T.MeshPhongMaterial({map:fabric,vertexColors:true,specular:0x313237,shininess:18})
const cotton=new T.MeshLambertMaterial({map:fabric,vertexColors:true})
const forearmTone=new T.MeshBasicMaterial({color:skin})
const bare=new T.MeshPhongMaterial({vertexColors:true,specular:0x1c1814,shininess:15})
function dress(mesh,zone){
 batch(mesh,1)
 for(const part of mesh.children){
  const {color,position,normal,uv}=part.geometry.attributes
  const cloth=part.material.map===fabric
  const flesh=part.material===forearmTone||zone==='sleeve'&&!cloth
  part.material=flesh?bare:cloth?cotton:gloveInk
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i)
   let light=.88+.16*ny+.06*nx+.045*Math.sin(x*70+z*30)
   if(flesh){
    const warm=nz*.093+.04*Math.sin(x*100-z*70)
    light=(.83+ny*.16+.07*nx+warm)
    if(zone==='sleeve')light*=1-.24*Math.exp(-(((z-.216)/.033)**2))
    else light*=1-.36*Math.exp(-(((z-.138)/.024)**2))-.18*Math.exp(-(((z-.005)/.032)**2))
    const blush=Math.max(0,-ny)*.13
    color.setXYZ(i,color.getX(i)*light,color.getY(i)*(light-blush),color.getZ(i)*(light-blush))
    continue
   }
   if(zone==='guard'){
    // Hand-painted occlusion either side of the raised leather strap.
    light*=1-.25*Math.exp(-(((z-.284)/.025)**2))-.26*Math.exp(-(((z-.144)/.013)**2))
    if(z<.128)light*=.97
   }
   if(zone==='palm')light*=1-.34*Math.exp(-(((z+.002)/.014)**2))-.24*Math.exp(-(((z+.098)/.019)**2))
   if(zone==='digit')light*=1-.29*Math.exp(-((z/.004)**2))
   if(zone==='sleeve'&&cloth)light*=1.31-.28*Math.exp(-(((z-.18)/.015)**2))
   const wear=Math.abs(ny*nx)*.038+Math.abs(ny*nz)*.046
   light*=part.material.map?1.3:1
   color.setXYZ(i,color.getX(i)*light+wear,color.getY(i)*light+wear*.75,color.getZ(i)*light+wear*.54)
   if(!cloth){
    const u=x+.31*y-.061*z
    uv.setXY(i,(u+.17*z)*11.6,(z-.21*y)*10.7)
   }
  }
 }
 return mesh
}
// Ring definitions are [length, half width, half depth, centre x/y] in metres.
function contour(parent,material,rings,n=24,squareness=1,wrinkle=0){
 const coords=[],uv=[],tri=[]
 const e=a=>Math.sign(a)*Math.pow(Math.abs(a),squareness)
 for(let i=0;i<rings.length;i++){
  const [z,rx,ry,cx=0,cy=0]=rings[i]
  for(let j=0;j<=n;j++){
   const a=tau*j/n,k=wrinkle*Math.sin(PI*i/(rings.length-1))
   const out=1+k*(.045*Math.sin(a*4-z*19)+.023*Math.sin(a*7+z*33))
   coords.push(cx+rx*e(Math.cos(a))*out,cy+ry*e(Math.sin(a))*out,z+k*.0027*Math.cos(a*3.0+z*68))
   uv.push(j/n*4,z*11)
   if(i&&j){
    const m=i*(n+1)+j
    tri.push(m-n-2,m-n-1,m,m,m-1,m-n-2)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(tri)
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 const a=g.getAttribute('normal'),q=v(),t=v()
 for(let i=0;i<rings.length;i++){
  const ix=i*(n+1)
  q.fromBufferAttribute(a,ix).add(t.fromBufferAttribute(a,ix+n)).normalize()
  a.setXYZ(ix,q.x,q.y,q.z);a.setXYZ(ix+n,q.x,q.y,q.z)
 }
 put(parent,g,material,0,0,0)
}
function band(a,c,z,rx,ry,d=.009,b=.003){
 contour(a,c,[[z-d*.5-b,rx-b,ry-b],[z-d*.5,rx,ry],[z+d*.5,rx,ry],[z+d*.5+b,rx-b,ry-b]],28,.94,.08)
}
// A curved seam follows points measured directly on the outside of the pad.
function seam(a,c,pts,width=.0015,segments=12){
 const path=new T.CatmullRomCurve3(pts.map(p=>v(...p)))
 put(a,new T.TubeGeometry(path,segments,width,5,false),c,0,0,0)
}
function stitch(a,c,pts,count,width=.00088){
 const path=new T.CatmullRomCurve3(pts.map(p=>v(...p)))
 for(let j=0;j<count;j++){
  const u=path.getPointAt((j+.08)/count),w=path.getPointAt((j+.67)/count)
  beam(a,c,u.toArray(),w.toArray(),width,width,4)
 }
}
function upperSegment(){
 const a=group()
 contour(a,canvasRed,[[-.088,0,0],[-.074,.065,.059],[-.035,.095,.098],[.014,.111,.113],[.048,.12,.116],[.071,.12,.113],[.092,.113,.111],[.11,.115,.108],[.126,.108,.103],[.132,.109,.104],[.137,.117,.107],[.147,.115,.108],[.156,.104,.101],[.159,.104,.101],[.17,.111,.11],[.187,.105,.099],[.189,.098,.095],[.196,.099,.094],[.204,.095,.092],[.226,.087,.09],[.234,.067,.071]],32,.96,.83)
 contour(a,crimson,[[.173,.1,.096],[.178,.109,.108],[.185,.111,.104],[.197,.103,.099],[.204,.099,.096]],28,.91,.39)
 band(a,crimson,.215,.103,.097,.028)
 band(a,amber,.219,.104,.098,.005,.001)
 for(let j=0;j<28;j++){
  const q=group(a);q.rotation.z=PI*2*j/28
  box(q,thread,0,.098,.207,.012,.001,.0018)
 }
 for(const sign of [-1,1]){
  const path=[[sign*.056,.081,-.031],[sign*.069,.096,.032],[sign*.072,.087,.092],[sign*.07,.083,.121],[sign*.062,.08,.16],[sign*.062,.076,.19]]
  seam(a,crimson,path,.0038,14)
 }
 band(a,welt,.227,.103,.097,.004,.001)
 contour(a,hide,[[.18,.09,.088],[.218,.086,.085],[.237,.091,.088,0,.006],[.254,.094,.085,0,.007],[.275,.091,.081,0,.005],[.299,.084,.078,0,.001],[.311,.08,.074],[.328,.077,.072,0,-.004],[.347,.067,.065,0,-.006],[.368,.049,.052],[.388,.028,.029],[.395,0,0]],30,.98,.33)
 ball(a,hide,0,-.009,.341,.068,.069,.062,16)
 return dress(a,'sleeve')
}
function foreSegment(){
 const a=group()
 contour(a,forearmTone,[[-.049,.038,.037],[-.028,.057,.061],[.003,.069,.069],[.028,.076,.074,.001,.005],[.052,.085,.081,.003,.007],[.086,.086,.085,.004,.008],[.109,.084,.082,.002,.009],[.14,.08,.078,.002,.008],[.171,.074,.074],[.207,.062,.064],[.22,.055,.052]],30,.98,.28)
 // Bridle leather is rolled back on itself and stitched around the hem.
 contour(a,canvasGrey,[[.123,.075,.078,0,.006],[.135,.091,.096],[.148,.09,.093],[.16,.091,.093],[.168,.086,.089],[.185,.083,.087],[.192,.079,.082],[.201,.079,.082],[.213,.077,.081],[.226,.074,.077],[.237,.071,.074],[.244,.068,.07],[.264,.065,.069],[.291,.06,.061],[.298,.058,.058],[.304,.061,.06],[.308,.06,.059],[.315,.054,.057],[.322,.057,.057],[.331,.054,.053],[.347,.051,.053],[.358,.047,.046]],32,.91,.39)
 band(a,deep,.14,.092,.098,.017)
 band(a,russet,.137,.093,.099,.008,.001)
 band(a,leather,.163,.091,.094,.013)
 band(a,cream,.171,.089,.092,.005,.001)
 band(a,thread,.182,.086,.088,.004,.001)
 for(let j=-2;j<=2;j++){
  const m=group(a)
  m.rotation.z=.44*j
  // Formed padded reinforcement patches narrow into the wrist.
  contour(m,deep,[[.185,.007,.003,0,.084],[.19,.017,.007,0,.083],[.204,.018,.008,0,.078],[.232,.016,.008,0,.071],[.248,.012,.006,0,.068],[.252,.005,.002,0,.068]],12,.68)
  contour(m,pad,[[.19,.006,.004,0,.086],[.194,.014,.005,0,.085],[.204,.015,.006,0,.082],[.232,.013,.005,0,.075],[.245,.008,.004,0,.071],[.247,.003,.002,0,.07]],12,.68)
  seam(m,leather,[[.011,.088,.197],[.012,.085,.205],[.01,.078,.23],[.006,.074,.242]],.00125,7)
 }
 // Wrist compression strap, double stitch and two-sided brass cam buckle.
 band(a,deep,.27,.071,.074,.043)
 band(a,welt,.269,.072,.075,.035)
 band(a,russet,.265,.073,.076,.026)
 for(let i=0;i<16;i++){
  const k=i*PI/16
  const join=group(a);join.rotation.z=k-PI*.5
  box(join,thread,0,.076,.266,.009,.001,.0015)
 }
 const clasp=group(a);clasp.rotation.z=-.56
 box(clasp,deep,0,.073,.269,.057,.014,.047,.006)
 box(clasp,amber,0,.08,.269,.051,.009,.044,.004)
 box(clasp,welt,0,.085,.269,.04,.004,.035,.002)
 box(clasp,leather,0,.088,.269,.034,.005,.032,.002)
 box(clasp,ridge,0,.091,.269,.007,.001,.036)
 for(const s of [-1,1])ball(clasp,cream,s*.022,.084,.269,.003,.003,.003,8)
 band(a,leather,.31,.061,.062,.011)
 band(a,ridge,.306,.0618,.0625,.002,.0005)
 band(a,deep,.303,.0618,.0625,.003,.0005)
 ball(a,leather,0,0,.34,.053,.053,.049,14)
 return dress(a,'guard')
}
function palmMesh(side){
 const a=group()
 contour(a,leather,[[-.127,.021,.022,0,.017],[-.115,.041,.037,0,.015],[-.098,.051,.045,0,.018],[-.084,.055,.046,0,.024],[-.068,.059,.044,0,.029],[-.052,.063,.041,0,.031],[-.033,.064,.04,0,.036],[-.012,.065,.035,0,.035],[.002,.063,.029,0,.038],[.012,.045,.017,0,.032],[.015,.022,.01,0,.03]],26,.75,.20)
 ball(a,deep,-side*.049,.022,-.036,.026,.031,.042,14)
 // Sculpted thumb web and the heel of the palm.
 contour(a,soft,[[-.099,.011,.011,-side*.037,.037],[-.074,.025,.027,-side*.048,.034],[-.05,.029,.03,-side*.049,.022],[-.025,.019,.021,-side*.046,.015],[-.008,.008,.007,-side*.042,.012]],16,.87)
 for(let k=0;k<4;k++){
  const m=group(a,(k-1.5)*.028,0,0)
  contour(m,leather,[[-.027,.012,.005,0,.068],[-.016,.014,.008,0,.069],[-.006,.014,.008,0,.066],[.002,.012,.008,0,.063],[.009,.01,.004,0,.061]],10,.86)
 }
 contour(a,edge,[[-.087,.025,.003,0,.065],[-.075,.05,.01,0,.064],[-.047,.058,.011,0,.068],[-.022,.059,.012,0,.068],[-.011,.055,.007,0,.067],[-.003,.047,.004,0,.064]],20,.8)
 contour(a,pad,[[-.084,.025,.004,0,.067],[-.072,.048,.009,0,.068],[-.05,.055,.011,0,.071],[-.034,.057,.012,0,.071],[-.021,.059,.01,0,.072],[-.013,.054,.006,0,.072],[-.008,.043,.002,0,.073]],20,.78)
 for(const sign of [-1,1]){
  const path=[[.009*sign,.071,-.085],[.035*sign,.075,-.078],[.044*sign,.077,-.065],[.049*sign,.079,-.047],[.052*sign,.079,-.025],[.05*sign,.078,-.017]]
  seam(a,edge,path,.0021,10)
  stitch(a,thread,path.map(([x,y,z])=>[x*.905,y+.002,z]),12)
 }
 // Raised leather stamp across the centre. Two slashes are inset into its grain.
 const stamp=group(a,0,.081,-.047);stamp.rotation.x=-.055
 for(let j=-1;j<=1;j+=2){
  const slash=group(stamp,.013*j,0,0);slash.rotation.y=-.4*side
  box(slash,welt,0,.001,0,.016,.003,.041,.0013)
  box(slash,j===-1?amber:cream,0,.0029,0,.012,.002,.036,.0009)
 }
 const trim=[[.056,.076,-.022],[.042,.082,-.016],[.019,.083,-.015],[0,.083,-.016],[-.019,.083,-.015],[-.042,.081,-.016],[-.056,.076,-.022]]
 seam(a,edge,trim,.0036,14)
 seam(a,russet,trim.map(([x,y,z])=>[x,y+.0021,z]),.00156,14)
 return dress(a,'palm')
}
function digitPiece(r,length,padded,trim){
 const a=group()
 const l=length
 // Overlapping flex bellows around the joint hide the seam on a closed hand.
 contour(a,leather,[[-r*.94,.004,.004],[-r*.77,r*.72,r*.72],[-r*.34,r*.97,r*.94],[0,r,r],[l*.26,r*.97,r*.96],[l*.49,r*.99,r],[l*.72,r*.96,r*.99],[l*.95,r*.89,r*.94],[l+.005,r*.74,r*.73],[l+.008,r*.37,r*.42],[l+.009,.002,.002]],14,.88,.19)
 if(padded){
  contour(a,pad,[[-.006,r*.38,.004,0,r*.75],[-.001,r*.8,.007,0,r*.78],[l*.38,r*.88,.007,0,r*.82],[l*.75,r*.76,.006,0,r*.81],[l*.9,r*.53,.004,0,r*.75]],12,.73)
  const y=r*.82+.007
  seam(a,edge,[[-r*.8,y-.005,l*.68],[-r*.39,y,l*.61],[0,y+.0005,l*.58],[r*.39,y,l*.61],[r*.8,y-.005,l*.68]],.0011,7)
  stitch(a,trim?thread:ridge,[[-r*.69,y-.001,l*.43],[0,y+.001,l*.38],[r*.69,y-.001,l*.43]],4,.00092)
 }else{
  contour(a,soft,[[-.006,r*.66,.005,0,r*.57],[0,r*.74,.006,0,r*.75],[l*.49,r*.82,.006,0,r*.75],[l*.72,r*.63,.005,0,r*.64]],10,.76)
  if(trim)seam(a,edge,[[-r*.69,r*.75,l*.65],[0,r*1.04,l*.6],[r*.69,r*.75,l*.65]],.00135,5)
 }
 return dress(a,'digit')
}
function knuckle(parent,name,joints,x=0,y=0,z=0){
 const bone=new T.Bone();bone.name=name;bone.position.set(x,y,z)
 parent.add(bone);joints.push(bone)
 return bone
}
function fingers(wrist,side,joints){
 const palm=group(wrist,0,-.022,.097)
 palm.add(palmMesh(side))
 const base=side===1?'RivetLeft':'RivetRight'
 const flex=[]
 for(let i=0;i<4;i++){
  const label=base+['Index','Middle','Ring','Little'][i]
  const u=i===3?.86:i===1?1.045:1
  const r=i===3?.014:.0159
  // The metacarpal originates in the palm. Curl toward the underside of the crossbar.
  const first=knuckle(wrist,label+'Base',joints,side*(i-1.5)*.0305,.018-(i===3?.003:0),.092-(i===3?.007:0))
  first.add(digitPiece(r,.035*u,true,i===0||i===3))
  const second=knuckle(first,label+'Middle',joints,0,0,.035*u)
  second.add(digitPiece(r*.94,.032*u,false,true))
  const tip=knuckle(second,label+'Tip',joints,0,0,.032*u)
  tip.add(digitPiece(r*.89,.024*u,false,false))
  flex.push((f,trigger)=>{
   first.rotation.set(.035+.244*f+(i===0?trigger*.19:0),side*(i-1.5)*.12*(1-f),0)
   second.rotation.x=.24+1.079*f
   tip.rotation.x=.12+1.012*f
  })
 }
 const thumb=knuckle(wrist,base+'Thumb',joints,-side*.054,-.004,.046)
 thumb.add(digitPiece(.019,.043,true,true))
 const thumbTip=knuckle(thumb,base+'ThumbTip',joints,0,0,.043)
 thumbTip.add(digitPiece(.017,.033,false,false))
 return (grip,trigger)=>{
  thumb.rotation.set(.34+.597*grip,-side*(.54-.53*grip),-.31*side)
  thumbTip.rotation.set(-.38*grip,side*(.28+.85*grip),0)
  for(const set of flex)set(grip,trigger)
 }
}
const wristOffset=v(0,.022,-.097)
function limb(root,sign,joints){
 const id=sign===1?'RivetLeft':'RivetRight'
 const upper=knuckle(root,id+'Shoulder',joints)
 const elbow=knuckle(upper,id+'Elbow',joints)
 const wrist=knuckle(elbow,id+'Wrist',joints)
 const sleeve=upperSegment(),guard=foreSegment()
 upper.add(sleeve);elbow.add(guard)
 const close=fingers(wrist,sign,joints)
 const finish=v(),start=v(),axis=v(),bend=v(),edge=v(),pivot=v(),direction=v(),top=v()
 const A=new T.Quaternion(),B=A.clone(),local=A.clone(),basis=new T.Matrix4(),normal=v(),x=v(),y=v()
 function orient(q,u,w,hint){
  direction.subVectors(w,u).normalize()
  x.crossVectors(hint,direction).normalize()
  if(x.lengthSq()<.001)x.set(1,0,0)
  y.crossVectors(direction,x).normalize()
  q.setFromRotationMatrix(basis.makeBasis(x,y,direction))
 }
 // Two-link analytic IK. The shoulder can move a little with a long reach.
 // Only the mesh scales with length; child joint transforms remain orthonormal.
 return (socket,rotation,grip,trigger,raise,stow)=>{
  finish.copy(wristOffset).applyQuaternion(rotation).add(socket)
  start.set(-sign*.273+.115*stow,-.2+.035*raise-.274*stow,.053-.041*stow)
  axis.subVectors(finish,start)
  const distance=Math.max(.001,axis.length())
  axis.multiplyScalar(1/distance)
  start.addScaledVector(axis,Math.min(.115,Math.max(0,distance-.649)))
  const reach=Math.max(.001,start.distanceTo(finish))
  const a=Math.max(.342,reach*.505),b=Math.max(.338,reach*.503)
  const d=(a*a+reach*reach-b*b)/(2*reach)
  bend.set(-sign*.86,-1.27,.1)
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  pivot.copy(start).addScaledVector(axis,d).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-d*d)))
  edge.set(0,1,.25)
  orient(A,start,pivot,edge)
  normal.set(0,1,0).applyQuaternion(rotation)
  normal.multiplyScalar(.3).addScaledVector(edge,.85)
  orient(B,pivot,finish,normal)
  upper.position.copy(start);upper.quaternion.copy(A)
  sleeve.scale.z=a/.342
  elbow.position.set(0,0,a);elbow.quaternion.copy(local.copy(A).invert()).multiply(B)
  guard.scale.z=b/.338
  wrist.position.set(0,0,b);wrist.quaternion.copy(local.copy(B).invert()).multiply(rotation)
  close(grip,trigger)
 }
}

export function rigForRivet(root,joints){
 const support=limb(root,1,joints),trigger=limb(root,-1,joints)
 const socket=v(),drum=v(),arc=v(),q=new T.Quaternion(),dg=q.clone(),local=q.clone()
 const rear=q.clone().setFromEuler(new T.Euler(.105,.035,PI*.5,'ZXY'))
 const cover=q.clone().setFromRotationMatrix(new T.Matrix4().makeBasis(v(0,0,1),v(1,0,0),v(0,1,0)))
 return (gun,progress,kick,spin,stow)=>{
  const reach=windowed(progress,.075,.228,.694,.898)
  const clear=windowed(progress,.03,.14,.761,.928)
  const arch=Math.sin(reach*PI)
  const grip=1-.94*Math.max(windowed(progress,.03,.083,.161,.247),windowed(progress,.67,.729,.868,.951))
  const {root:body}=gun
  drum.copy(gun.drumGrip.position).applyQuaternion(gun.drum.quaternion).add(gun.drum.position)
  socket.copy(gun.front.position).lerp(drum,reach)
  arc.set(.089*arch+.038*(clear-reach),-.017*arch+.048*(clear-reach),.036*arch)
  socket.add(arc).applyQuaternion(body.quaternion).add(body.position)
  local.setFromAxisAngle(arc.set(1,0,0),-.84+.13*spin)
  dg.copy(gun.drum.quaternion).multiply(cover)
  local.slerp(dg,reach)
  q.copy(body.quaternion).multiply(local)
  support(socket,q,grip,0,spin,stow)
  socket.copy(gun.rear.position).applyQuaternion(body.quaternion).add(body.position)
  q.copy(body.quaternion).multiply(rear)
  trigger(socket,q,1,kick,spin,stow)
 }
}
