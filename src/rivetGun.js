// Turbine 07. Clockwise coordinates viewed from behind the gun: +X support side,
// +Z along the bore. Every animated piece has its own transform and local pivot.
import {T,PI,tau,group,box,beam,cyl,beamBox,canvas,shape,put,batch,clamp,rng} from './mesh.js'

const ink=0x11171e,rubber=0x242629,blue=0x234451,sea=0x37606b,iron=0x36404a,steel=0x77818a,
 silver=0xbfc4be,white=0xc3b391,ivory=0xd6bd8b,brass=0xd29b54,copper=0x9f562e,orange=0xe27c29,
 shadow=0x0b0e13,slate=0x4b5663,anvil=0x262d36,tin=0x919a99
function bone(parent,name,x=0,y=0,z=0){
 const o=group(parent,x,y,z);o.name=name;return o
}
function axial(p,c,x,y,z,r,length,n=18,r2=r){
 const m=cyl(p,c,x,y,z,r,length,n,r2);m.rotation.x=PI/2;return m
}
function side(p,c,x,y,z,r,length,n=18,r2=r){
 const m=cyl(p,c,x,y,z,r,length,n,r2);m.rotation.z=-PI/2;return m
}
const glow=0x4cd4de
function socket(p,x,y,z,axis='x',size=.008){
 const bolt=group(p,x,y,z)
 if(axis==='x')bolt.rotation.y=PI/2
 else if(axis==='-x')bolt.rotation.y=-PI/2
 else if(axis==='y')bolt.rotation.x=-PI/2
 else if(axis==='-z')bolt.rotation.y=PI
 axial(bolt,ink,0,0,0,size,.002,10)
 axial(bolt,silver,0,0,.0017,size*.77,.0028,6)
 axial(bolt,iron,0,0,.0033,size*.37,.001,6)
}
// Closed arch segments with inner surface and two end walls. Gaps are geometry.
function arc(p,c,r,t,z,w,start,span,n=18){
 const end=start+span,verts=[],u=[]
 function pt(x,r,z){return [Math.sin(x)*r,Math.cos(x)*r,z]}
 function quad(a,b,c,d){verts.push(...a,...b,...c,...a,...c,...d);u.push(0,0,1,0,1,1,0,0,1,1,0,1)}
 const lo=z-w/2,hi=z+w/2
 for(let i=0;i<n;i++){
  const a=start+span*i/n,b=start+span*(i+1)/n
  quad(pt(a,t,lo),pt(a,t,hi),pt(b,t,hi),pt(b,t,lo))
  quad(pt(a,r,lo),pt(b,r,lo),pt(b,r,hi),pt(a,r,hi))
  quad(pt(a,r,hi),pt(b,r,hi),pt(b,t,hi),pt(a,t,hi))
  quad(pt(a,r,lo),pt(a,t,lo),pt(b,t,lo),pt(b,r,lo))
 }
 if(span<tau-.001){
  quad(pt(start,r,lo),pt(start,r,hi),pt(start,t,hi),pt(start,t,lo))
  quad(pt(end,r,lo),pt(end,t,lo),pt(end,t,hi),pt(end,r,hi))
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.computeVertexNormals()
 return put(p,geo,c,0,0,0)
}
function rib(p,c,r,t,z,w,n=20){return arc(p,c,r,t,z,w,0,tau,n)}
function cheek(p,x,c,pts,w,r=.002){
 const a=group(p,x,0,0)
 a.rotation.y=PI/2
 shape(a,c,pts.map(([z,y])=>[-z,y]),w,r)
}
function enamel(){
 const stamp=canvas(384,160,c=>{
  const rnd=rng(74)
  c.fillStyle='#0e1418';c.fillRect(0,0,384,160)
  c.fillStyle='#af8d55';c.fillRect(3,4,378,151)
  c.fillStyle='#223037';c.fillRect(3,9,378,140)
  c.fillStyle='#bda77f'
  for(let i=0;i<35;i++)c.fillRect(10+i*6,133,1.5,i%5===0?11:5)
  c.fillStyle='#f5d093';c.font='bold 15px monospace'
  c.fillText('T U R B I N E   /   MK. II',12,25)
  c.fillText('R V - 0 7',267,145)
  c.save();c.translate(22,16);c.scale(.91,.86);c.transform(1,0,-.23,1,37,0)
  c.fillStyle='#d7853b'
  c.fillRect(9,19,27,121);c.fillRect(47,19,27,121)
  c.fillStyle='#f2e4c5'
  c.beginPath()
  c.moveTo(96,47);c.lineTo(123,20);c.lineTo(191,20);c.lineTo(218,47);c.lineTo(218,113)
  c.lineTo(191,140);c.lineTo(123,140);c.lineTo(96,113);c.closePath();c.rect(131,51,52,58);c.fill('evenodd')
  c.beginPath();c.moveTo(234,20);c.lineTo(345,20);c.lineTo(345,50);c.lineTo(289,140)
  c.lineTo(247,140);c.lineTo(303,52);c.lineTo(234,52);c.fill()
  c.restore()
  for(let k=0;k<530;k++){
   c.fillStyle=k%2?'rgba(3,9,18,.35)':'rgba(246,223,192,.32)'
   c.fillRect(rnd()*384,rnd()*160,rnd()*4,rnd()*1.7)
  }
 })
 return new T.MeshLambertMaterial({map:stamp})
}
let number
function plate(p,x,y,z,w,side){
 number??=enamel()
 const m=put(p,new T.PlaneGeometry(w,w/2.4),number,x,y,z)
 if(side==='top'){m.rotation.x=-PI/2;m.rotateZ(PI)}
 else m.rotation.y=side*PI/2
}
// Revolve stepped profiles directly about the bore. Each bevel has its
// own normals, with uninterrupted curvature around the circumference.
function turned(parent,color,points,n=24){
 const a=[],b=[],uv=[],ix=[]
 for(let k=1;k<points.length;k++){
  const [r0,z0]=points[k-1],[r1,z1]=points[k]
  const dz=z1-z0,dr=r0-r1,len=Math.hypot(dr,dz),start=a.length/3
  for(let i=0;i<=n;i++){
   const cs=Math.cos(i*tau/n),sn=Math.sin(i*tau/n)
   a.push(cs*r0,sn*r0,z0,cs*r1,sn*r1,z1)
   for(let u=0;u<2;u++)b.push(cs*dz/len,sn*dz/len,dr/len)
   uv.push(i/n,z0,i/n,z1)
   const j=start+i*2
   if(i)ix.push(j-2,j,j-1,j,j+1,j-1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(b,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix)
 return put(parent,geo,color,0,0,0)
}
function body(p){
 // Angled, stepped casting with reinforced heel and two porcelain rim panels.
 box(p,ink,0,-.018,.019,.178,.203,.384,.028)
 box(p,blue,0,-.023,.049,.188,.193,.285,.024)
 box(p,rubber,0,-.036,-.187,.148,.142,.181,.026)
 box(p,steel,0,-.036,-.269,.155,.123,.029,.013)
 box(p,ink,0,-.036,-.281,.133,.108,.016,.007)
 box(p,blue,0,-.025,-.29,.11,.071,.006)
 plate(p,0,-.025,-.2935,.103,2)
 for(const s of [-1,1]){
  cheek(p,.074*s,blue,[[-.27,-.089],[-.27,.003],[-.218,.03],[-.086,.03],[-.086,-.095],[-.128,-.115],[-.24,-.115]],.018,.004)
  cheek(p,.086*s,slate,[[-.245,-.084],[-.245,.004],[-.11,.004],[-.153,-.097],[-.221,-.097]],.013)
  for(let j=0;j<2;j++){
   const z=-.207+j*.028
   box(p,j?brass:anvil,s*.095,-.047,z,.002,.112,.016).rotation.x=.40
  }
  socket(p,.095*s,-.063,-.228,s<0?'-x':'x')
 }
 for(let i=-1;i<=1;i++)box(p,iron,0,-.089+i*.007,-.289,.093,.004,.008)
 // Rear trigger bridge, thumb lever and brass retaining pin.
 box(p,iron,-.062,.016,-.168,.066,.035,.086,.01)
 cyl(p,orange,-.062,.037,-.167,.023,.012)
 cyl(p,rubber,-.062,.104,-.167,.017,.14)
 for(let i=-4;i<=4;i++)cyl(p,ink,-.062,.104+i*.012,-.167,.0177,.0035)
 cyl(p,steel,-.062,.17,-.167,.021,.01)
 box(p,blue,-.062,.177,-.16,.045,.018,.047,.008)
 cyl(p,orange,-.062,.188,-.167,.012,.006)
 beamBox(p,copper,[-.062,.138,-.155],[-.062,.123,-.131],.011,.011,.002)
 beamBox(p,anvil,[-.062,.17,-.159],[-.062,.169,-.118],.013,.015,.003)
 beamBox(p,iron,[-.062,.169,-.118],[-.062,.131,-.102],.013,.015,.003)
 beamBox(p,anvil,[-.062,.131,-.102],[-.062,.102,-.122],.013,.015,.003)
 beamBox(p,iron,[-.062,.102,-.122],[-.062,.102,-.167],.013,.015,.003)
 // Top plate and power meter, facing the sight line.
 box(p,iron,0,.066,-.021,.176,.05,.148,.014)
 box(p,steel,0,.085,-.027,.163,.032,.113,.009)
 box(p,blue,0,.098,-.019,.143,.013,.07,.004)
 plate(p,0,.105,-.019,.126,'top')
 box(p,ink,0,.064,-.098,.138,.036,.016,.006)
 for(let j=-2;j<=2;j++)box(p,ink,.026*j,.103,-.068,.019,.003,.007)
 for(const x of [-.073,.073])for(const z of [-.064,.01])socket(p,x,.101,z,'y',.0058)
 // Exposed high-current bus beneath a split collar.
 for(const [z,r,w,c] of [[.113,.108,.121,iron],[.067,.113,.026,blue],[.099,.107,.018,steel],[.155,.114,.023,blue],[.16,.116,.007,orange],[.197,.099,.061,rubber],[.23,.114,.037,iron],[.258,.101,.033,ink],[.273,.106,.021,copper],[.291,.096,.026,steel]]){
  axial(p,c,0,0,z,r,w,24)
 }
 for(let j=0;j<6;j++)axial(p,j===0?brass:copper,0,0,.084+.010*j,.109,.007,32)
 for(const sign of [-1,1]){
  const bridge=group(p)
  bridge.rotation.z=sign*.61
  box(bridge,ink,0,.112,.111,.034,.008,.117,.003)
  box(bridge,steel,0,.116,.108,.024,.006,.105,.002)
  box(bridge,anvil,0,.120,.108,.006,.003,.061)
  for(const z of [.067,.15])socket(bridge,0,.12,z,'y',.007)
 }
 turned(p,anvil,[[.099,.161],[.112,.162],[.116,.168],[.116,.173],[.107,.176]],36)
 for(let j=0;j<5;j++)axial(p,steel,0,0,.175+.008*j,.104,.003,20)
 // Starboard ceramic side panel, inset ejection port and cast side fins.
 cheek(p,-.105,tin,[[-.111,.04],[-.057,.075],[.145,.075],[.184,.029],[.146,-.101],[-.081,-.101],[-.111,-.068]],.022,.005)
 cheek(p,-.119,blue,[[-.096,.031],[-.05,.056],[.129,.056],[.151,.019],[.126,-.085],[-.07,-.085],[-.096,-.055]],.012)
 // Recessed bolt carrier and guide track.
 box(p,anvil,-.129,.018,.039,.011,.057,.132,.007)
 box(p,shadow,-.136,.018,.039,.005,.043,.118,.005)
 box(p,steel,-.139,.021,.011,.005,.028,.054,.003)
 for(let j=0;j<5;j++)box(p,anvil,-.142,.021,-.008+j*.009,.002,.021,.004).rotation.x=.3
 for(const y of [-.012,.048])box(p,slate,-.13,y,.044,.008,.006,.131,.002)
 axial(p,brass,-.136,.005,.066,.0035,.051,10)
 plate(p,-.128,-.044,.056,.143,-1)
 for(let j=0;j<3;j++)box(p,ink,-.127,-.011,-.061+j*.014,.005,.068,.007).rotation.x=.2
 for(const [y,z] of [[.015,-.099],[-.079,-.085],[.06,.129],[-.077,.147]])socket(p,-.121,y,z,'-x')
 // Drum mounting spindle and lower crash rail.
 side(p,iron,.097,-.041,.035,.082,.049)
 // Locating boss and slotted drive key are visible while the drum is removed.
 for(const [r,x,c] of [[.073,.122,steel],[.067,.124,ink],[.052,.126,copper],[.045,.128,iron],[.032,.13,blue],[.019,.133,brass]])side(p,c,x,-.041,.035,r,.006,16)
 for(let j=0;j<6;j++){
  const g=group(p,0,-.041,.035)
  g.rotation.x=PI*j/3
  box(g,steel,.13,.054,0,.012,.026,.013,.002)
 }
 side(p,ink,.137,-.041,.035,.011,.007,6)
 side(p,silver,.141,-.041,.035,.005,.003,6)
 box(p,ink,.095,.091,.035,.041,.018,.112)
 for(let i=-1;i<=1;i++)axial(p,steel,.079,.091,.035+i*.041,.021,.011,12)
 box(p,ink,0,.027,-.24,.105,.012,.053,.005)
 for(let i=-2;i<=2;i++)box(p,steel,i*.018,.034,-.24,.008,.006,.04)
 for(let j=-1;j<=1;j++){
  box(p,iron,.084,-.038,-.201+j*.02,.02,.011,.007)
  box(p,iron,-.084,-.038,-.201+j*.02,.02,.011,.007)
 }
 
 box(p,rubber,-.012,-.118,.011,.16,.027,.30,.01)
 box(p,anvil,-.024,-.128,.019,.133,.014,.247,.005)
 for(const s of [-1,1]){
  beamBox(p,steel,[s*.074,-.095,-.129],[s*.074,-.144,.137],.019,.022)
 }
 // Recessed support grip. Both mounts clear the knuckles.
 for(const x of [.032,.196]){
  const dx=x>.1?1:-1,base=x>.1?.097:.007
  beamBox(p,ink,[base,.066,.228],[x,.202,.22],.027,.036,.004)
  beamBox(p,slate,[base,.067,.228],[x,.193,.22],.033,.026,.004)
  beamBox(p,steel,[base,.067,.218],[x,.193,.21],.024,.013,.004)
  const mid=base+(x-base)*.23,end=base+(x-base)*.75
  beamBox(p,anvil,[mid,.096,.215],[end,.16,.21],.012,.011,.003)
  for(let j=0;j<3;j++){
   const z=.036+j*.095
   box(p,dx<0?brass:anvil,base+z*(x-base),.071+z*.126,.21-z*.005,.031,.005,.009).rotation.z=-dx*.37
  }
  side(p,iron,x,.207,.22,.028,.029)
  side(p,brass,x+.016*dx,.207,.22,.023,.006)
  socket(p,x+.02*dx,.207,.22,dx<0?'-x':'x',.013)
 }
 side(p,rubber,.114,.207,.22,.0175,.159)
 for(let j=-4;j<=4;j++)side(p,ink,.114+j*.014,.207,.22,.018,.004)
 // Tapered cast-metal heat shields with recessed louvres. The rotor
 // remains visible through the side cutouts and between the four shields.
 for(let j=0;j<4;j++){
  const a=group(p);a.rotation.z=PI*.5*j
  const tone=j===0?slate:blue
  for(let sign of [-1,1]){
   const edge=group(a);edge.rotation.z=sign*.40
   arc(edge,anvil,.088,.106,.366,.141,-.096,.192,3)
   arc(edge,steel,.103,.108,.364,.137,-.034,.068,2)
   arc(edge,iron,.088,.102,.442,.024,-.085,.17,2)
   beam(a,anvil,[sign*.045,.086,.279],[sign*.045,.089,.454],.008)
   for(const z of [.32,.411])socket(edge,0,.108,z,'y',.0058)
  }
  arc(a,anvil,.089,.1,.36,.101,-.317,.634,6)
  arc(a,tone,.095,.11,.323,.03,-.375,.75,8)
  for(let k=-1;k<=1;k++){
   arc(a,ink,.099,.103,.366+.022*k,.014,-.301,.602,8)
   arc(a,tone,.098,.11,.377+.022*k,.009,-.371,.742,8)
   for(let s of [-1,1]){
    const top=group(a);top.rotation.z=s*.318
    arc(top,tone,.099,.11,.366+.022*k,.015,-.054,.108,2)
   }
  }
  arc(a,tone,.089,.11,.421,.038,-.375,.75,8)
  arc(a,j===0?brass:iron,.109,.111,.43,.008,-.374,.748,8)
  arc(a,slate,.086,.102,.448,.016,-.397,.794,8)
 }
 turned(p,anvil,[[.078,.285],[.104,.285],[.109,.29],[.109,.306],[.106,.31],[.08,.31]],32)
 rib(p,tin,.088,.11,.298,.005,32)
}
// A single bearing plate has four circular clearances and a shaft hole.
// The outer band therefore connects to the rotor even in a head-on view.
function spider(p,z,r,rad){
 const section=new T.Shape()
 section.absarc(0,0,r,0,tau,false)
 for(let j=0;j<=4;j++){
  const ang=(j+.5)*PI*.5,hole=new T.Path()
  if(j===4)hole.absarc(0,0,.019,0,tau,true)
  else hole.absarc(Math.cos(ang)*.056,Math.sin(ang)*.056,rad,0,tau,true)
  section.holes.push(hole)
 }
 const geo=new T.ExtrudeGeometry(section,{curveSegments:12,depth:.018,bevelSegments:1,bevelSize:.001,bevelThickness:.001,bevelEnabled:true})
 put(p,geo,iron,0,0,z)
}
function barrel(p){
 axial(p,anvil,0,0,.532,.021,.462)
 axial(p,iron,0,0,.71,.026,.094)
 for(let j=0;j<4;j++){
  const n=group(p);n.rotation.z=(j+.5)*PI*.5
  const t=group(n,0,.056,0)
  axial(t,iron,0,0,.509,.025,.428,22)
  turned(t,steel,[[.023,.377],[.029,.383],[.029,.421],[.025,.425]],18)
  turned(t,slate,[[.025,.439],[.027,.444],[.027,.612],[.025,.63]],24)
  for(let k=-1;k<3;k++){
   const flute=group(t);flute.rotation.z=k*PI/2
   arc(flute,anvil,.026,.0273,.55,.12,-.17,.34,3)
  }
  turned(t,anvil,[[.024,.61],[.029,.614],[.029,.63],[.027,.635],[.027,.683],[.031,.69],[.031,.728]],22)
  turned(t,steel,[[.025,.627],[.0295,.627],[.0295,.631],[.025,.631]],22)
  // Flared tube, polished recessed rim, dark lining and
  // recessed breech. A viewer can look down the four separate bores.
  turned(t,iron,[[.03,.715],[.034,.724],[.034,.751],[.032,.753],[.032,.792],[.031,.798]],32)
  turned(t,tin,[[.032,.775],[.033,.777],[.033,.781],[.032,.782]],32)
  turned(t,steel,[[.032,.788],[.033,.79],[.033,.797],[.031,.8],[.024,.8],[.023,.797]],32)
  turned(t,ink,[[.023,.797],[.022,.786],[.022,.73]],32)
  axial(t,0x030406,0,0,.73,.023,.002,24)
  for(let k=0;k<6;k++){
   const hole=group(t);hole.rotation.z=k*PI/3
   arc(hole,ink,.031,.0325,.763,.015,-.182,.364,3)
  }
 }
 // One articulated front shield, with a real machined hollow and open grooves.
 turned(p,anvil,[[.083,.443],[.091,.446],[.095,.452],[.095,.471],[.092,.477],[.081,.477]],32)
 rib(p,brass,.095,.096,.457,.004,32)
 turned(p,iron,[[.079,.623],[.094,.623],[.102,.635],[.102,.656],[.098,.66],[.089,.66]],40)
 turned(p,ink,[[.088,.655],[.094,.657],[.094,.736],[.091,.741],[.088,.741]],40)
 for(let j=0;j<8;j++){
  const a=group(p);a.rotation.z=j*PI/4
  arc(a,blue,.092,.105,.687,.078,-.355,.71,6)
  arc(a,ink,.104,.106,.688,.055,-.153,.306,4)
  arc(a,slate,.105,.107,.687,.039,-.117,.234,3)
  for(const x of [-.027,.027])box(a,tin,x,.102,.69,.002,.006,.069)
  socket(a,0,.103,.64,'y',.008)
 }
 turned(p,slate,[[.091,.714],[.104,.714],[.11,.724],[.11,.745],[.106,.751],[.098,.751],[.096,.741],[.096,.72]],40)
 rib(p,steel,.109,.111,.73,.005,40)
 for(let j=0;j<8;j++){
  const a=group(p);a.rotation.z=j*PI/4
  arc(a,j%2?anvil:brass,.108,.111,.742,.009,-.15,.3,3)
 }
 spider(p,.728,.098,.0362)
 spider(p,.451,.089,.0294)
 for(let j=0;j<4;j++){
  const web=group(p);web.rotation.z=j*PI/2
  socket(web,0,.063,.748,'z',.0084)
  box(web,anvil,0,.043,.747,.006,.014,.003)
 }
 axial(p,anvil,0,0,.754,.021,.008,8)
 axial(p,steel,0,0,.758,.016,.005,6)
 axial(p,ink,0,0,.761,.008,.003,6)
}
function spool(p){
 for(const [x,r,w,c] of [[-.04,.107,.028,ink],[-.016,.111,.043,iron],[.019,.113,.043,blue],[.036,.116,.01,orange],[.047,.111,.019,ink],[.056,.094,.011,steel],[.061,.085,.012,blue],[.068,.056,.01,ivory]]){
  side(p,c,x,0,0,r,w,28)
 }
 for(let j=0;j<12;j++){
  const q=group(p);q.rotation.x=j*PI/6
  box(q,j%3?slate:blue,-.002,.108,0,.055,.018,.036,.005)
  box(q,j%3?anvil:brass,-.005,.117,0,.04,.002,.006)
  side(q,tin,.057,.103,0,.006,.006,6)
  if(j%3)box(q,anvil,.066,.074,0,.006,.014,.017,.002)
  side(q,iron,.055,.102,0,.007,.006,6)
 }
 // A half-circle gauge is engraved above the pull handle.
 const dial=group(p,.073,0,0);dial.rotation.y=PI/2
 arc(dial,ink,.039,.054,0,.003,-1.06,2.12,20)
 for(let j=-8;j<=8;j++){
  const marker=group(dial);marker.rotation.z=j*.119
  box(marker,j>5?copper:ivory,0,.047,.002,.002,j%4?.005:.01,.002)
 }
 const needle=group(dial);needle.rotation.z=.34
 box(needle,orange,0,.024,.004,.004,.038,.003)
 axial(dial,iron,0,0,.003,.011,.005,16)
 axial(dial,tin,0,0,.007,.006,.003,6)
 for(const z of [-.085,.085]){
  box(p,blue,.078,.015,z,.051,.034,.026,.005)
  side(p,orange,.104,.015,z,.018,.013)
  socket(p,.11,.015,z,'x',.009)
 }
 axial(p,rubber,.104,.015,0,.0175,.162)
 for(let j=-4;j<=4;j++)axial(p,ink,.104,.015,j*.014,.0183,.004)
 box(p,ink,.065,-.042,.001,.018,.044,.118,.006)
 plate(p,.075,-.042,.001,.096,1)
}
function lever(p){
 box(p,rubber,.032,0,0,.082,.019,.084,.004)
 box(p,copper,.046,.015,0,.064,.014,.078,.003)
 for(let j=-1;j<=1;j++)box(p,ink,.06,.023,.019*j,.03,.003,.009)
 axial(p,steel,0,0,0,.017,.11)
}
// The rotor and each independent casting have their own object-space projection.
// The texture stays fixed on the paint as the guard, drum and latch move.
// Bake soft contact occlusion from a set of orthographic depth maps once,
// before the castings are instanced. Colour and patina travel in vertex data
// so a GLB viewer retains the same shadows in recesses and around fasteners.
function metalOcclusion(geo){
 const {position:p,normal:n}=geo.attributes
 const N=p.count,samples=15,side=208,pix=side*side
 const X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N)
 const depth=new Float32Array(pix),acc=new Float32Array(N)
 geo.computeBoundingBox()
 const centre=geo.boundingBox.getCenter(new T.Vector3()),extent=geo.boundingBox.getSize(new T.Vector3())
 const density=(side-4)/extent.length(),level=side*.5
 const d=new T.Vector3(),e=new T.Vector3(),f=new T.Vector3(),pos=new T.Vector3()
 const shadow=new Float32Array(N)
 for(let j=0;j<samples;j++){
  const y=(j+.5)/samples*2-1,rad=Math.sqrt(1-y*y),a=j*2.39996322972865
  d.set(rad*Math.cos(a),y,rad*Math.sin(a))
  e.set(-d.z,0,d.x).normalize()
  f.crossVectors(e,d)
  depth.fill(-100)
  for(let i=0;i<N;i++){
   pos.fromBufferAttribute(p,i).sub(centre)
   X[i]=level+pos.dot(e)*density;Y[i]=level+pos.dot(f)*density;Z[i]=pos.dot(d)
  }
  for(let i=0;i<N;i+=3){
   const x=X[i],y=Y[i],z=Z[i],u=X[i+1]-x,v=Y[i+1]-y,r=X[i+2]-x,t=Y[i+2]-y,m=Z[i+1]-z,b=Z[i+2]-z
   const det=u*t-v*r
   if(Math.abs(det)<.001)continue
   const left=Math.ceil(x+Math.min(0,u,r)),right=x+Math.max(0,u,r)
   const top=Math.ceil(y+Math.min(0,v,t)),bottom=y+Math.max(0,v,t)
   for(let iy=top;iy<=bottom;iy++){
    for(let ix=left;ix<=right;ix++){
     const s=((ix-x)*t-(iy-y)*r)/det,w=((iy-y)*u-(ix-x)*v)/det
     if(s<0||w<0||s+w>1)continue
     const k=ix+iy*side,h=z+s*m+w*b
     if(h>depth[k])depth[k]=h
    }
   }
  }
  for(let i=0;i<N;i++){
   const weight=pos.fromBufferAttribute(n,i).dot(d)
   if(weight<.05)continue
   acc[i]+=weight
   const nz=depth[Math.round(X[i])+Math.round(Y[i])*side]-Z[i]
   if(nz*weight>1.2/density)shadow[i]+=weight*(1-.4*clamp((nz-.024)*8,0,1))
  }
 }
 for(let i=0;i<N;i++)shadow[i]/=Math.max(.3,acc[i])
 return shadow
}
function milledSteel(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 V=normalize(vViewPosition);
  vec3 R=reflect(-V,normal);
  float rim=pow(1.-max(0.,dot(V,normal)),3.);
  float paint=1.-smoothstep(.04,.29,diffuseColor.r-diffuseColor.b);
  float sky=smoothstep(-.3,.34,R.y);
  float horizon=exp(-pow(abs(R.y-.305)*6.,2.));
  float stripe=exp(-pow(abs(R.y-.605)*36.,2.));
  float inner=smoothstep(.005,.044,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b));
  vec3 glint=vec3(.43,.63,.84)*(.157*horizon+.12*rim+.049*stripe);
  vec3 copperGlint=vec3(.98,.66,.33)*(.091*horizon+.05*rim+.022*stripe);
  outgoingLight*=(.72+.36*sky)*(.13+.87*smoothstep(.0008,.016,max(diffuseColor.r,diffuseColor.b)));
  outgoingLight+=mix(copperGlint,glint,paint)*inner;
  outgoingLight+=vec3(.085,.039,.02)*inner*max(-.69-R.y,0.);
  #include <opaque_fragment>
 `)
}
let enamelGrain
function finish(assembly){
 if(!enamelGrain)enamelGrain=canvas(512,512,g=>{
  const rnd=rng(137)
  g.fillStyle='#e1dfdb';g.fillRect(0,0,512,512)
  // Satin tool marks, rolled scale, and thin broken paint scratches.
  for(let i=0;i<830;i++){
   g.fillStyle=i%4?'rgba(10,25,44,.051)':'rgba(255,240,204,.24)'
   g.fillRect(rnd()*512,rnd()*512,rnd()*166,.38+rnd()*.64)
  }
  for(let i=0;i<14500;i++){
   g.fillStyle=i%3?'rgba(15,24,40,.136)':'rgba(255,243,212,.46)'
   g.fillRect(rnd()*512,rnd()*512,.45+rnd()*2,.45+rnd()*1.3)
  }
  for(let i=0;i<47;i++){
   const x=rnd()*512,y=rnd()*512
   for(let k=0;k<130;k++){
    const r=Math.pow(rnd(),1.5)*31,a=rnd()*tau
    g.fillStyle=k%5?'rgba(53,32,25,.115)':'rgba(173,97,35,.15)'
    g.fillRect(x+r*Math.cos(a),y+r*Math.sin(a),1+rnd(),.5+rnd()*1.6)
   }
  }
  for(let i=0;i<267;i++){
   const x=rnd()*512,y=rnd()*512,w=.35+rnd()**3*2.45,h=1.4+rnd()**3*48
   g.save();g.translate(x,y);g.rotate(-.1+rnd()*.34+(i%3===0?1.07:1.63))
   g.fillStyle='rgba(16,26,32,.45)'
   g.beginPath();g.moveTo(0,0);g.lineTo(w,h*.34);g.lineTo(.1,h);g.lineTo(-w*.35,h*.5);g.fill()
   g.fillStyle='rgba(255,255,250,.95)';g.fillRect(w,.6,w*.87,h*.8);g.restore()
  }
 },true)
 for(const o of assembly.children){
  if(!o.isMesh||o.material.map)continue
  const {position,normal,uv,color}=o.geometry.attributes
  const shadows=metalOcclusion(o.geometry)
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i)
   // Continuous oblique projection around fillets avoids a UV seam where
   // the dominant normal changes between adjacent bevel vertices.
   uv.setXY(i,(z-.31*x+.12*y)*2.38,(y+.67*x-.17*z)*2.73)
   const bevel=Math.min(1,Math.abs(nx*ny*nz)*11+Math.abs(nx*nz)*.5)
   const marbling=Math.sin(47*x+36*y+27*z)*.052+Math.cos(47*z+26*x)*.04
   let l=(1.23+marbling+.19*ny)*(1-.76*shadows[i])*(1+bevel*.22)
   // Cool steel towards the muzzle, warmer oxide behind the bevel.
   let soot=0,edge=bevel*(.031+.019*Math.sin(490*z+259*x+330*y))
   if(assembly.name==='rotor'){
    const radius=Math.hypot(x,y)
    if(z>.722&&radius<.093){
     const bore=Math.hypot(Math.abs(x)-.039598,Math.abs(y)-.039598)
     if(bore<.0234&&z<.7975){l*=.08;edge=0}
     else soot=Math.min(1,(z-.719)*17)*(1-clamp((z-.779)*65,0,1))
    }
   }
   color.setXYZ(i,
    (color.getX(i)*l+edge)*(1-.49*soot),
    (color.getY(i)*l+edge)*(1-.52*soot),
    (color.getZ(i)*l+edge)*(1-.39*soot))
  }
  const m=o.material.clone()
  m.onBeforeCompile=milledSteel
  m.shininess=32;m.specular.setHex(0x57585a)
  m.map=enamelGrain;o.material=m
 }
}
function indicators(p){
 for(let k=-1;k<=1;k++)arc(p,glow,.103,.1035,.366+k*.022,.006,-.201,.402,5)
 for(let j=-2;j<=2;j++)box(p,glow,.026*j,.1047,-.068,.017,.001,.0049)
 box(p,glow,0,.064,-.1064,.114,.009,.0015)
 for(let side of [-1,1]){
  const a=group(p)
  a.rotation.z=side*PI/2
  for(let k=-1;k<=1;k++)arc(a,glow,.103,.1035,.366+k*.022,.005,-.196,.392,5)
 }
}
function template(){
 const root=bone(null,'Turbine07')
 for(const [name,fn] of [['receiver',body],['rotor',barrel],['drum',spool],['latch',lever]]){
  const part=bone(root,name)
  fn(part);batch(part,2);finish(part)
 }
 const lamps=bone(root,'power')
 indicators(lamps);batch(lamps,1)
 lamps.children[0].material=new T.MeshBasicMaterial({color:glow})
 const drum=root.getObjectByName('drum')
 bone(drum,'drumGrip',.104,.015,0)
 bone(root,'muzzle',0,0,.805)
 bone(root,'port',-.132,.018,.039)
 bone(root,'rear',-.062,.105,-.167)
 bone(root,'front',.114,.207,.22)
 return root
}
let cached
function ease(x,a,b){
 const t=clamp((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
}
export function makeRivetGun(){
 if(!cached)cached=template()
 const root=cached.clone()
 const get=name=>root.getObjectByName(name)
 const lamps=get('power').children[0]
 lamps.material=lamps.material.clone()
 const coats=[]
 root.traverse(o=>{
  if(o.isMesh&&o.material.isMeshPhongMaterial){
   const m=o.material.clone()
   m.onBeforeCompile=o.material.onBeforeCompile
   o.material=m;coats.push(m)
  }
 })
 let protectedMode=false
 const rotor=get('rotor'),drum=get('drum'),latch=get('latch'),port=get('port')
 function drive({angle=0,spin=0,reload=0,kick=0,shield=false}={}){
  const a=ease(reload,.245,.49)-ease(reload,.49,.66)
  const b=ease(reload,.245,.36)-ease(reload,.60,.66)
  drum.position.set(.143+.102*b,-.041-.18*a,.035-.095*a)
  drum.rotation.x=-.26*a
  lamps.material.color.setHex(shield?0x76ffcd:reload>0?0xffad36:0x64fdff)
  lamps.material.color.multiplyScalar(.17+.75*spin+.23*kick+.64*b)
  if(protectedMode!==shield){
   protectedMode=shield
   for(const coat of coats)coat.emissive.setHex(shield?0x0d483d:0)
  }
  rotor.rotation.z=angle
  rotor.position.z=-.009*kick
  latch.position.set(.078,.091,.035)
  latch.rotation.z=1.26*(ease(reload,.173,.242)-ease(reload,.66,.738))
 }
 drive()
 return {root,rotor,drum,latch,muzzle:get('muzzle'),port,drive,rear:get('rear'),front:get('front'),drumGrip:get('drumGrip')}
}
