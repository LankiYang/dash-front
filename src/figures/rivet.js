// Dockyard rig. Mesh coordinates are expressed in metres relative to each joint.
// The sculpt and its colour groups are shared, while the joints stay independent.
import {T,PI,group,box,ball,cyl,loft,sweep,line,disc,ring,pack,mirror} from './sculpt.js'
import {garment} from './rivetFinish.js'
import {face} from './rivetFace.js'

const night=0x132238,navy=0x213750,denim=0x324d67,sky=0x59728b,edge=0x7294a8
const gold=0xeaa338,brass=0xb87631,orange=0xf1752a,black=0x0b1424,leather=0x603d34
const bone=0xfbe6bf,ivory=0xfff3d9,cream=0xd5b795,skin=0xc17a54
const palettes=[[0x9e2634,0xd83a37,0xf15940],[0x154586,0x2279c3,0x37a7e5]]
function slashes(o,size,c=bone){
 for(const s of [-1,1])box(o,c,s*.23*size,0,0,size*.269,size,.004).rotation.z=-.46
}
// Geometric stencil, built into the riveted badges and the pack.
function number(o,x,y,z,h,c){
 const a=group(o,x,y,z);a.scale.set(h,h,h);a.rotation.z=.015
 for(const s of [-1,1]){
  box(a,c,-.373,s*.421,0,.518,.16,.044)
  box(a,c,-.373+s*.244,0,0,.159,.85,.046)
 }
 box(a,c,.367,.421,0,.615,.16,.046)
 box(a,c,.458,-.059,0,.165,.935,.046).rotation.z=-.363
}
// Hand-sewn workwear in local bone coordinates. A fold has two lobes: an
// outward ridge and an inset trough, narrowing as they reach the seam.
const {sin,cos,abs,pow,max,min,exp}=Math
const g=x=>exp(-x*x),smooth=T.MathUtils.smoothstep
const bend=(t,e)=>Math.sign(t)*pow(abs(t),e)
function form(o,c,shape,sides,sub,e,deform){
 const cols=shape.map(([y,w,d,z=0,x=0,light=1])=>[y,w,d,z,x,light]),rows=[]
 for(let i=0;i<cols.length-1;i++){
  const p=cols[max(i-1,0)],a=cols[i],b=cols[i+1],q=cols[min(cols.length-1,i+2)]
  for(let j=0;j<sub;j++){
   const t=j/sub,u=t*t,f=t*u
   rows.push(a.map((v,k)=>k===0?v+(b[k]-v)*t:v*(1-3*u+2*f)+b[k]*(3*u-2*f)+.5*(b[k]-p[k])*(t-2*u+f)+.5*(q[k]-v)*(f-u)))
  }
 }
 rows.push(cols.at(-1))
 const obj=loft(o,c,rows,sides,e)
 const geom=obj.geometry,pos=geom.attributes.position,dye=[],rgb=new T.Color(c),base=rgb.clone()
 for(let j=0;j<rows.length;j++){
  const [y,w,d,z,x,light]=rows[j]
  for(let k=0;k<sides;k++){
   const i=j*sides+k,t=2*PI*k/sides,u=bend(sin(t),e),v=bend(cos(t),e)
   rgb.copy(base)
   const shape={x:x+w*u,y,z:z+d*v,u,v,t,r:0,m:1,rgb}
   deform(shape)
   pos.setXYZ(i,shape.x+shape.r*u,shape.y,shape.z+shape.r*v)
   rgb.multiplyScalar(max(.22,shape.m*light))
   dye.push(rgb.r,rgb.g,rgb.b)
  }
 }
 geom.setAttribute('dye',new T.Float32BufferAttribute(dye,3))
 geom.computeVertexNormals()
 return obj
}
function wrinkle(f,offset,width,depth,weight=1){
 const t=offset/width,lip=g(t-.61)*weight,inset=g(t+1.03)*weight
 f.r+=depth*(lip-.59*inset)
 f.m*=1+.26*lip-.37*inset
}
const warm=0xe89969,redShade=0x974e3e,under=0x683437
function bruise(f,c,t){
 f.rgb.lerp(new T.Color(c),min(1,max(0,t)))
}
// Curved panels taper and cup the surface under them. Each station gives
// y, half width, z along the centreline, side offset, depth and edge falloff.
function pad(p,c,profile,drop=.015,n=12){
 const m=loft(p,c,profile.map(([y,w,z,x=0,d=.009,light=1])=>[y,w,d,z,x,light]),n,.48)
 const a=m.geometry.attributes.position
 for(let i=0;i<a.count;i++){
  const t=profile[Math.floor(i/n)],u=(a.getX(i)-(t[3]||0))/t[1]
  a.setZ(i,a.getZ(i)-drop*u*u)
 }
 m.geometry.computeVertexNormals()
 return m
}
function rivet(p,x,y,z,r=.005){
 disc(p,night,x,y,z,r*1.32,r*.95,8)
 disc(p,brass,x,y,z+r*.56,r,r*.75,8)
 disc(p,cream,x,y+r*.14,z+r*.96,r*.59,r*.1,8)
}
function radiator(o,c){
 const pack=group(o,0,.328,-.213);pack.rotation.y=PI
 box(pack,black,0,0,0,.335,.421,.127,.041)
 box(pack,denim,0,0,.039,.318,.404,.117,.03)
 box(pack,c,0,.098,.082,.304,.19,.071,.026)
 box(pack,night,0,.042,.113,.279,.223,.069,.035)
 const dial=group(pack,0,.047,.145)
 for(const [r,z,col] of [[.121,0,brass],[.106,.007,gold],[.1,.012,night],[.077,.014,black]])disc(dial,col,0,0,z,r,.017,24)
 for(let i=0;i<8;i++){
  const blade=group(dial)
  blade.rotation.z=i*PI/4
  box(blade,denim,0,.06,.026,.031,.069,.014).rotation.z=.54
  box(blade,edge,-.012,.06,.033,.007,.068,.004).rotation.z=.54
  disc(blade,ivory,0,.111,.014,.005,.005,6)
 }
 disc(dial,brass,0,0,.032,.038,.022,8)
 disc(dial,night,0,0,.045,.026,.005,8)
 slashes(group(dial,0,0,.049),.028,ivory)
 box(pack,black,0,-.134,.092,.253,.098,.029,.012)
 for(let i=0;i<4;i++){
  box(pack,sky,0,-.164+.021*i,.111,.201,.009,.009)
  box(pack,0x38d8ff,.106,-.164+.021*i,.116,.013,.007,.005)
 }
 for(const s of [-1,1]){
  const b=mirror(pack,s)
  cyl(b,night,.168,.006,.033,.046,.299,12)
  cyl(b,brass,.168,.002,.033,.041,.319,10)
  cyl(b,orange,.168,-.028,.033,.049,.149,12)
  for(let k=0;k<2;k++)cyl(b,ivory,.168,-.009+.023*k,.033,.051,.014,12)
  for(let k of [-1,1]){
   cyl(b,denim,.168,.143*k,.033,.057,.038,10)
   cyl(b,edge,.168,.155*k,.033,.058,.008,10)
  }
  line(b,brass,[[.168,.16,.033],[.163,.195,.023],[.144,.223,-.006],[.111,.203,-.043],[.103,.165,-.035]],.015,8,2)
  line(b,night,[[.168,-.164,.034],[.155,-.209,.02],[.099,-.222,-.025],[.061,-.224,-.059],[.056,-.199,-.112]],.014,8,2)
 }
}
function torso(o,[dark,coat,lit]){
 // The jacket is pulled down at the buckle, compressed under the arms
 // and eased out over the pectorals. The side seams use an inset panel.
 form(o,coat,[[.008,.223,.157,0,0,.41],[.062,.242,.18],[.099,.242,.19],[.152,.247,.195],[.214,.252,.199],[.283,.269,.208],[.328,.294,.213],[.386,.312,.222],[.433,.318,.216],[.481,.313,.2],[.517,.29,.175],[.555,.235,.138,-.028],[.584,.187,.102,-.047,0,.74],[.617,.124,.077,-.043,0,.49]],44,4,.896,f=>{
  const {y,u,v,x}=f,a=abs(u),side=v*.091+.017*sin(u*4+.57)
  const ease=max(0,1-g(x/.076))
  const mass=g((y-.416)/.094)*max(0,v)
  f.r+=.026*mass*g((a-.35)/.33)-.011*g(u/.096)*mass
  wrinkle(f,y-.158+.082*v-.04*a+.016*u,.015,.011,ease)
  wrinkle(f,y-.223+side-.052*a,.012,.008,.77*ease)
  wrinkle(f,y-.307-.036*abs(v)-.018*u,.016,.009,.67*ease)
  wrinkle(f,y-.363+.14*v-.057*a,.014,.012,.73*ease)
  wrinkle(f,y-.492-.09*v,.015,.011,.45*ease)
  if(a>.8&&abs(v)<.42)bruise(f,dark,.48)
  f.m*=1-.34*g((y-.081)/.044)-.36*g((a-.91)/.22)*g((y-.4)/.154)
  f.m*=1-.3*g((abs(x)-.128)/.041)*max(0,v)-.23*g((y-.324)/.029)
  f.m*=.91+.24*mass+.08*cos(f.t*3.5)*g((y-.48)/.082)
 })
 // Sculpted tendons and trapezius. Rear collar rises behind the neck,
 // dropping at the sides so the jaw is free to turn and tip down.
 form(o,0xb76746,[[.514,.21,.107,-.015,0,.52],[.548,.193,.13,-.002],[.575,.172,.127,-.002],[.599,.14,.112,.001],[.623,.11,.094],[.664,.088,.09],[.707,.089,.089,.012,0,.63],[.779,.081,.082,.009,0,.46]],30,3,.95,f=>{
  const slope=abs(f.u)-(.35+(f.y-.57)*3.6)
  const muscle=g(slope/.18)*max(0,f.v)
  f.r+=.014*muscle
  const notch=g(f.u/.126)*g((f.y-.585)/.02)*max(0,f.v)
  const tendon=g((f.y-.58-.038*abs(f.u))/.012)
  f.r+=.006*tendon-.013*notch
  f.m*=1+.21*tendon-.51*notch-.15*g((slope-.22)/.19)
  f.m*=.85+.29*muscle-.22*g((slope-.22)/.14)
  bruise(f,under,.48*g((f.y-.648)/.04)*max(0,f.v))
 })
 // A continuous ribbed undershirt visible inside the open V.
 pad(o,0x152332,[[.327,.013,.234],[.357,.048,.241],[.403,.074,.245],[.445,.104,.233],[.489,.117,.21],[.524,.133,.177],[.543,.14,.15],[.551,.134,.131],[.553,.112,.123]],.016,24)
 line(o,0x4c5c68,[[-.142,.546,.127],[-.083,.54,.148],[0,.526,.174],[.083,.54,.148],[.142,.546,.127]],.007,7,3)
 form(o,dark,[[.49,.168,.163,-.016],[.548,.196,.169,-.009],[.589,.201,.149,-.029],[.614,.186,.14,-.034],[.624,.17,.135,-.034]],30,2,.91,f=>{
  f.y-=.14*smooth(f.v,-.19,.933)
  f.m*=.72+.33*g(f.u/.75)
 })
 form(o,coat,[[.59,.202,.157,-.028],[.605,.205,.151,-.028],[.62,.198,.148,-.03],[.627,.183,.141,-.03]],32,1,.9,f=>{
  f.y-=.14*smooth(f.v,-.19,.933)
 })
 form(o,0xe8a45a,[[.615,.202,.152,-.031],[.623,.198,.15,-.032]],32,1,.9,f=>{
  f.y-=.14*smooth(f.v,-.19,.933)
 })
 // Tooth spacing follows the placket instead of a flat row.
 line(o,night,[[0,.065,.179],[0,.15,.198],[0,.217,.203],[0,.299,.212],[0,.342,.226]],.012,7,2)
 for(let i=0;i<17;i++){
  const y=.104+i*.014
  box(o,0xc2966b,(i%2?1:-1)*.002,y,.19+(y-.1)*.138,.012,.005,.008)
 }
 const clasp=group(o,0,.305,.222)
 box(clasp,brass,0,0,0,.027,.039,.021,.005)
 ring(clasp,brass,0,-.025,.019,.015,.004,1,1.6,12)
 for(const s of [-1,1]){
  const a=mirror(o,s)
  // Turned-back collar. Inner folded edge rides slightly proud of the
  // ribbed shirt, with a narrow worn stripe and dark piping on each side.
  pad(a,dark,[[.329,.008,.23,.011],[.375,.033,.251,.051],[.435,.048,.244,.091],[.488,.057,.221,.123],[.532,.054,.192,.139],[.562,.045,.157,.154],[.582,.041,.098,.169],[.594,.028,.046,.166]],.007,16)
  pad(a,coat,[[.354,.007,.244,.024],[.391,.028,.26,.06],[.442,.039,.255,.089],[.486,.051,.229,.125],[.53,.046,.202,.139],[.56,.043,.165,.151],[.584,.035,.104,.167],[.6,.024,.032,.164]],.007,14)
  const piping=[[.01,.33,.239],[.035,.396,.268],[.066,.455,.255],[.086,.497,.227],[.099,.534,.201],[.116,.565,.154],[.133,.588,.093],[.148,.605,.046]]
  line(a,dark,piping,.012,6,2)
  line(a,0xedb05d,piping.map(([x,y,z])=>[x+.004,y+.004,z+.011]),.006,6,3)
  // Thick shoulder harness that seats into the chest. Rounded webbing
  // edges and alternating pale stitches trail into the belt.
  const path=[[.084,.045,.185],[.091,.106,.19],[.101,.161,.199],[.11,.247,.203],[.126,.319,.216],[.154,.384,.224],[.188,.447,.194],[.206,.493,.153],[.222,.544,.096],[.223,.564,.019],[.211,.549,-.076],[.172,.485,-.152],[.128,.371,-.187],[.116,.14,-.163]]
  sweep(a,night,path.map(pt=>[...pt,.047,.021]),10,2)
  const welt=path.slice(0,9).map(([x,y,z])=>[x+.006,y,z+.012])
  sweep(a,0x293a4a,welt.map(pt=>[...pt,.037,.014]),10,2)
  for(const k of [-1,1]){
   line(a,0x53616c,welt.map(([x,y,z])=>[x+k*.029,y,z+.008]),.0024,5,2)
   for(let i=0;i<11;i++){
    const y=.112+i*.016,x=.09+(y-.062)*.142
    box(a,0xc3a476,x+k*.022,y,.217+(y-.105)*.081,.002,.007,.004).rotation.z=-.132
   }
  }
  const clamp=group(a,.14,.346,.237);clamp.rotation.z=-.307
  box(clamp,black,0,0,-.004,.11,.077,.026,.011)
  box(clamp,brass,0,0,.012,.107,.071,.013,.01)
  box(clamp,night,0,0,.019,.081,.043,.007,.004)
  box(clamp,0x425164,0,0,.024,.068,.026,.007)
  box(clamp,brass,0,.003,.031,.01,.048,.009,.001)
  line(a,0xce9854,[[.107,.031,.034],[.214,.127,.109],[.24,.255,.099],[.274,.338,.096],[.298,.38,.097]],.0054,7,3)
  line(a,dark,[[.228,.085,-.058],[.244,.189,-.069],[.276,.313,-.075],[.298,.403,-.082]],.0055,7,3)
 }
 const badge=group(o,.187,.44,.215);badge.rotation.set(-.42,.27,-.33)
 pad(badge,0x131b28,[[-.04,.044,0],[-.03,.06,.004],[.029,.06,.005],[.04,.044,.003]],.005)
 number(badge,0,0,.016,.053,ivory)
 const radio=group(o,-.196,.451,.204);radio.rotation.set(-.34,-.385,.32)
 box(radio,black,0,0,.006,.089,.12,.04,.013)
 box(radio,denim,0,.002,.031,.077,.097,.015,.008)
 for(let i=0;i<5;i++)box(radio,night,0,-.032+i*.012,.039,.059,.006,.005)
 box(radio,0x3affb1,0,.03,.04,.052,.009,.004)
 line(o,night,[[-.198,.491,.208],[-.218,.527,.161],[-.229,.567,.114],[-.205,.587,.026],[-.178,.581,-.044],[-.154,.559,-.137],[-.129,.49,-.192]],.013,8,2)
 radiator(o,coat)
}
function waist(o){
 form(o,denim,[[-.132,.154,.096,-.013,0,.41],[-.105,.234,.139,-.016],[-.068,.25,.166,-.017],[.016,.253,.177,-.013],[.083,.224,.157]],32,3,.82,f=>{
  f.y+=.013*g(f.u/.22)
  f.r-=.012*g(f.u/.16)*abs(f.v)
  wrinkle(f,f.y+.058+.028*abs(f.u),.013,.009,.73)
  f.m*=.68+.27*abs(f.u)
 })
 loft(o,0x372129,[[-.009,.254,.189],[.011,.269,.202],[.081,.268,.207],[.095,.254,.195]],24,.73)
 loft(o,0x664438,[[.008,.27,.204],[.019,.271,.205],[.075,.27,.209],[.083,.269,.208]],24,.73)
 for(const y of [.018,.071])loft(o,0x976046,[[y,.272,.21],[y+.004,.273,.21]],24,.73)
 box(o,brass,0,.049,.202,.156,.078,.034,.01)
 box(o,night,0,.049,.221,.115,.052,.012,.006)
 slashes(group(o,0,.05,.229),.039,ivory)
 for(const s of [-1,1]){
  const p=mirror(o,s)
  for(const [x,z,a] of [[.144,.186,.34],[.262,-.018,PI/2],[.14,-.18,2.691]]){
   const h=group(p,x,.03,z);h.rotation.y=a;h.rotateZ(x>.2?-.11:.065)
   pad(h,0x432c29,[[-.08,.047,.006,0,.022],[-.069,.068,.009,0,.026],[.012,.066,.015,0,.029],[.058,.063,.005,0,.021]],.009)
   pad(h,leather,[[-.076,.048,.029],[-.062,.06,.036],[-.027,.059,.039],[.007,.061,.036,0,.009,.47],[.028,.063,.039]],.009)
   pad(h,0x774733,[[-.015,.035,.051],[-.006,.064,.048],[.051,.067,.036],[.059,.051,.021]],.007)
   line(h,0xbf895d,[[-.058,.0,.05],[-.036,-.008,.057],[.036,-.008,.057],[.058,.0,.05]],.002,5)
   rivet(h,0,-.004,.061,.008)
  }
  const keeper=group(p,.234,.049,.125);keeper.rotation.y=.876
  box(keeper,night,0,0,.0,.041,.121,.042,.007)
  line(keeper,0x6e6255,[[0,.052,.021],[0,-.052,.021]],.003,6)
 }
}
// The outward face carries a cast-iron anchor patch or a curved safety guard.
function anchor(o,c){
 ring(o,c,0,.029,.0,.011,.004,1,1,12)
 box(o,c,0,-.009,0,.009,.061,.007)
 box(o,c,0,.008,0,.048,.008,.008)
 for(const k of [-1,1]){
  const a=mirror(o,k)
  sweep(a,c,[[0,-.04,0,.005],[.021,-.031,0,.005],[.036,-.016,0,.004],[.04,-.008,0,.004]],6,2)
  sweep(a,c,[[.025,-.017,0,.001],[.036,-.014,0,.008],[.041,-.002,0,.0005]],6)
 }
}
function upper(o,s,[dark,coat,lit]){
 form(o,coat,[[-.176,.116,.119,0,0,.58],[-.147,.127,.134],[-.118,.133,.141],[-.083,.138,.142],[-.046,.147,.151],[-.004,.153,.156],[.034,.144,.143],[.077,.122,.107,0,-s*.012],[.102,.096,.079,0,-s*.02],[.117,.061,.052,0,-s*.02],[.122,.017,.011,0,-s*.025]],32,3,.98,f=>{
  if(s>0){
   f.x*=.926;f.z*=.912
   if(f.y>-.102)f.y=-.102+.84*(f.y+.102)
   f.rgb.multiplyScalar(.72)
  }
  const u=f.u*s,v=f.v,y=f.y,fold=max(0,v+.33)
  wrinkle(f,y+.132+.025*u+.043*v,.009,.008,.72)
  wrinkle(f,y+.083-.082*v+.046*u,.015,.014,fold*.64)
  wrinkle(f,y+.086+.103*v-.038*u,.018,.013,max(0,-v))
  f.m*=.64+.45*max(0,u)+.09*v+.15*g((y-.02)/.07)
  f.m*=1-.21*g((y+.124)/.023)
 })
 // Rolled sleeve with a visible reverse and irregular selvedge.
 const rolled=(f)=>{
  f.y+=.018*s*f.u+.008*cos(2*f.t+.8*s)
  f.m*=.83+.21*s*f.u
 }
 form(o,dark,[[-.191,.113,.124,0,0,.31],[-.189,.124,.136,0,0,.74],[-.18,.13,.141],[-.138,.137,.147],[-.128,.134,.143],[-.127,.124,.135]],28,1,.95,rolled)
 form(o,coat,[[-.171,.132,.142,0,0,.78],[-.166,.135,.145],[-.143,.139,.148],[-.141,.136,.148]],28,1,.95,rolled)
 form(o,0xf8b25c,[[-.142,.14,.15],[-.132,.139,.149]],28,1,.95,rolled)
 if(s>0){
  const plateForm=f=>{
   f.y+=.042-.26*f.x-.055*abs(f.z)
   f.m*=.81+.18*f.u+.12*f.v
  }
  form(o,night,[[-.129,.121,.132],[-.124,.143,.158],[-.095,.149,.157],[-.065,.145,.15]],24,1,.85,plateForm)
  form(o,bone,[[-.104,.144,.149,0,0,.56],[-.092,.16,.164],[-.039,.166,.168],[.012,.161,.165],[.048,.147,.149],[.073,.125,.131],[.088,.087,.096],[.094,.051,.068],[.097,.022,.03]],28,1,.83,plateForm)
  form(o,orange,[[-.106,.154,.165],[-.095,.164,.168],[-.077,.166,.169]],28,1,.83,plateForm)
  form(o,night,[[-.071,.166,.17],[-.065,.167,.171]],28,1,.83,plateForm)
  const plate=group(o,.163,-.005,0);plate.rotation.y=PI/2;plate.rotateX(-.2)
  pad(plate,0x273444,[[-.044,.041,.006],[-.034,.069,.007],[.034,.069,.007],[.043,.049,.006]],.009,12)
  number(plate,0,.0,.017,.057,bone)
  for(const r of [-1,1]){
   const q=group(o,.109,.022,r*.132)
   q.rotation.y=r>0?.57:PI-.57
   q.rotateX(-.153)
   for(const k of [-1,1])rivet(q,0,.033*k,.002,.008)
  }
 }else{
  const patch=group(o,-.142,-.021,0);patch.rotation.y=-PI/2;patch.rotateX(-.017)
  disc(patch,dark,0,0,-.006,.08,.019,24)
  disc(patch,night,0,0,.001,.072,.018,24)
  ring(patch,0xf3aa62,0,0,.01,.064,.004)
  anchor(group(patch,0,0,.014),ivory)
 }
 // Distinct biceps, triceps and elbow point, shaded into the joint instead
 // of a spherical cap. Shoulder twist rotates the muscle mass under the cuff.
 const skinMesh=form(o,skin,[[-.33,.084,.086],[-.326,.084,.087],[-.322,.084,.087,-.007],[-.287,.089,.092,-.004],[-.256,.098,.105,0],[-.218,.104,.11,.006],[-.179,.103,.108,.005,0,.72],[-.137,.09,.086,0,0,.3]],32,3,.99,f=>{
  const u=f.u*s,v=f.v,h=-f.y,t=h+.04*u
  const bulk=g((h-.23)/.063)
  const bicep=g((u+.02)/.59)*max(0,v)*bulk
  const line=g((u-.68+.98*(.26-h))/.145)*max(0,v+.44)*bulk
  const tricep=g((u-.17)/.76)*max(0,-v)*g((h-.252)/.071)
  f.r+=.014*bicep-.008*line+.016*tricep+.007*g((h-.263)/.036)*g((v+.29)/.55)
  f.m*=.82+.27*u+.27*v+.14*tricep-.26*line
  bruise(f,warm,.5*bicep+.37*g((v-.26)/.32)*bulk)
  bruise(f,redShade,.61*g((t-.33)/.034))
  bruise(f,under,.66*g((h-.184+.017*u)/.031))
  f.m*=1-.37*g((h-.173+.014*u)/.047)
 })
 trim(skinMesh)
}
function trim(o){
 const g=o.geometry
 g.setIndex(Array.from(g.index.array.slice(0,-180)))
}
function wrist(o,s){
 const skinMesh=form(o,skin,[[-.24,.061,.062],[-.17,.079,.081],[-.128,.093,.091],[-.084,.097,.097],[-.051,.093,.091],[-.003,.083,.083],[0,.085,.085]],32,3,1,f=>{
  const u=f.u*s,v=f.v,t=-f.y+.021*u
  const b=g((v-.35+.82*t)/.486)*max(0,u)*g((t-.117)/.078)
  f.r+=.013*b-.005*g((v+.18)/.182)*max(0,u)
  f.m*=.87+.2*v+.13*u+.29*b
  bruise(f,redShade,.53*g((t-.013)/.051))
  bruise(f,under,.59*g((t-.165)/.029))
 })
 trim(skinMesh)
 // Outturned gauntlet with gathered folds and a strap crossing the wrist.
 form(o,night,[[-.356,.044,.049],[-.314,.058,.065],[-.297,.068,.069],[-.262,.072,.073],[-.228,.078,.078],[-.189,.092,.091],[-.161,.102,.098],[-.147,.1,.101]],24,3,.93,f=>{
  const t=f.y+.018*f.u*s+.009*sin(2*f.t+s)
  wrinkle(f,t+.249,.009,.009)
  wrinkle(f,t+.214,.013,.008)
  wrinkle(f,t+.31,.01,.005)
  f.m*=.82+.36*f.u*s+.31*f.v
 })
 const edgeShape=f=>{f.y+=.008*f.u*s+.006*f.v}
 form(o,navy,[[-.202,.094,.093],[-.165,.108,.106],[-.148,.11,.109],[-.143,.102,.104]],24,1,.93,edgeShape)
 form(o,orange,[[-.165,.109,.11],[-.151,.112,.111]],24,1,.93,edgeShape)
 form(o,cream,[[-.192,.103,.103],[-.185,.105,.106]],24,1,.93,edgeShape)
 form(o,leather,[[-.291,.075,.079],[-.282,.084,.083],[-.251,.088,.088],[-.245,.081,.08]],20,1,.88,edgeShape)
 const a=group(o);a.rotation.y=s*1.28
 const badge=group(a,0,-.207,.096);badge.rotation.x=-.194
 pad(badge,black,[[-.039,.036,.004],[-.031,.06,.004],[.039,.061,.003],[.043,.041,.003]],.016)
 pad(badge,denim,[[-.033,.032,.012],[-.023,.051,.014],[.034,.052,.012]],.012)
 slashes(group(badge,0,0,.025),.044,bone)
 for(const k of [-1,1])rivet(badge,k*.04,-.013,.014,.005)
 box(a,brass,0,-.269,.086,.067,.039,.009,.004)
 box(a,black,0,-.269,.091,.051,.025,.006)
 box(a,orange,.007,-.268,.096,.012,.021,.006)
}
function grip(o,s){
 const a=group(o)
 if(s>0)a.rotation.z=-PI/2
 loft(a,navy,[[-.071,.022,.039,-.008,-.03,.5],[-.051,.037,.053,-.006,-.031],[-.019,.041,.053,-.005,-.03],[.024,.042,.049,-.001,-.03],[.053,.035,.048,-.001,-.023],[.07,.02,.029,.001,-.022]],16,.79)
 for(let i=0;i<4;i++){
  const y=.044-.028*i,r=i===3?.88:1
  const f=group(a,0,y,.0)
  f.scale.set(r,r,r)
  f.name='finger'+i
  sweep(f,night,[[-.049,0,-.02,.014],[-.043,0,.021,.017],[-.024,0,.043,.017],[.004,0,.041,.016],[.024,0,.03,.015],[.032,0,.008,.014],[.032,0,-.014,.012]],8,2,[0,1,0])
  sweep(f,denim,[[-.052,0,.016,.009],[-.034,0,.041,.013],[-.009,0,.05,.012],[.009,0,.05,.01]],7,2,[0,1,0])
  box(f,cream,-.034,0,.054,.007,.022,.007).rotation.y=-.48
  line(f,navy,[[.024,-.009,.039],[.027,0,.04],[.026,.009,.039]],.003,5)
 }
 sweep(a,denim,[[-.032,.033,-.032,.023],[-.02,.042,-.045,.028],[.004,.04,-.046,.024],[.027,.023,-.036,.021],[.038,.007,-.013,.019],[.034,.001,-.003,.011]],10,3).name='thumb'
 const palm=group(a,-.066,.001,0);palm.rotation.y=-PI/2
 pad(palm,denim,[[-.05,.022,.0],[-.038,.041,.0],[.031,.039,.002],[.051,.021,.001]],.01)
 line(palm,orange,[[-.03,-.016,.006],[0,-.033,.011],[.03,-.016,.006]],.004,6)
 const fingers=[]
 let start=0
 a.traverse(m=>{
  if(!m.isMesh)return
  const count=m.geometry.attributes.position.count
  if(m.name==='thumb'||m.parent.name.startsWith('finger')){
   fingers.push({start,count,digit:m.name==='thumb'?-1:Number(m.parent.name.slice(6))})
  }
  start+=count
 })
 return fingers
}
function trousers(o,s){
 form(o,denim,[[-.481,.078,.085,0,0,.42],[-.441,.094,.102],[-.389,.097,.112],[-.344,.105,.12],[-.29,.112,.131],[-.247,.123,.133],[-.195,.135,.137],[-.15,.136,.146],[-.096,.14,.149],[-.04,.142,.149],[-.008,.135,.148,0,0,.74],[.042,.116,.129,0,0,.36]],30,4,.88,f=>{
  const {y,v,t}=f,u=s*f.u,side=(1-v*v),h=-y,front=max(0,v)
  const offset=.007*s+.012*sin(t*2+s*.42)
  const lower=h+offset
  wrinkle(f,h-.053-.063*u+.061*v,.016,.009,front)
  wrinkle(f,h-.138+.05*u-.032*v,.015,.013,front)
  wrinkle(f,h-.21+.068*u+.053*v,.01,.006,front*front)
  wrinkle(f,lower-.273-.056*u-.012*v,.017,.013,.53+front*.47)
  wrinkle(f,lower-.346+.034*u+.018*v,.014,.012,.75+.24*cos(t))
  wrinkle(f,lower-.368-.017*u-.033*v,.01,.008,.87)
  wrinkle(f,h-.335-.016*u-.028*v,.014,.011,max(0,-v))
  f.r+=.009*g((h-.186)/.13)*g((u-.31)/.51)
  f.m*=1.14-.39*side-.13*u-.22*smooth(h,.32,.39)
  f.m*=1-.36*g((h-.085)/.071)*max(0,-u)
  f.m*=1-.32*g((h-.175)/.112)*max(0,u)*side
  if(v>0)f.m*=1+.2*g((u-.39)/.41)-.1*g((u+.31)/.16)
  if(u>.54&&abs(v)<.73)bruise(f,navy,.64)
 })
 const a=mirror(o,s)
 // Outside double-needle seam, with a reinforced welt behind a bellows pocket.
 line(a,night,[[.12,-.024,-.08],[.122,-.14,-.075],[.114,-.225,-.063],[.099,-.304,-.054],[.088,-.362,-.045]],.005,5,2)
 line(a,sky,[[.122,-.024,-.074],[.124,-.14,-.068],[.115,-.225,-.056],[.102,-.304,-.047],[.09,-.359,-.04]],.0028,5,2)
 const pouch=group(a,.11,-.178,.005);pouch.rotation.y=PI*.5;pouch.rotateZ(.067*s)
 pad(pouch,night,[[-.102,.073,.016,0,.026],[-.091,.09,.018,0,.026],[.052,.091,.025,0,.027],[.067,.086,.023,0,.021]],.024,16)
 pad(pouch,navy,[[-.093,.071,.038,0,.012,.59],[-.081,.089,.043,0,.016],[-.036,.087,.041,0,.014],[.032,.091,.039,0,.011],[.069,.081,.028]],.024,16)
 pad(pouch,denim,[[-.093,.069,.053,0,.009,.68],[-.084,.079,.055,0,.012],[-.047,.082,.059,0,.013],[-.021,.085,.056],[.013,.08,.052,0,.009,.61],[.062,.075,.046]],.023,16)
 pad(pouch,navy,[[.001,.035,.078],[.017,.091,.069],[.048,.094,.065],[.078,.088,.049],[.085,.078,.04,0,.015]],.022,16)
 line(pouch,0x647482,[[-.087,.02,.055],[-.039,.009,.082],[0,.006,.087],[.039,.009,.082],[.087,.02,.055]],.0024,5,2)
 pad(pouch,leather,[[-.052,.016,.074],[-.041,.022,.074],[.012,.022,.082],[.08,.022,.061]],.002,10)
 rivet(pouch,0,-.023,.085,.01)
 line(pouch,night,[[-.058,-.052,.058],[-.017,-.068,.066],[.021,-.069,.067],[.068,-.047,.058]],.0031,5,2)
}
function calf(o,s){
 form(o,denim,[[-.294,.074,.076,0,0,.45],[-.229,.088,.107],[-.171,.1,.117],[-.126,.096,.104],[-.089,.096,.099],[-.048,.097,.099],[-.007,.099,.104],[.048,.091,.085,0,0,.69],[.076,.064,.071]],24,3,.88,f=>{
  const h=f.y+.014*f.u*s-.012*sin(f.t*2)
  wrinkle(f,h+.133,.012,.011)
  wrinkle(f,h+.183+.018*f.v,.015,.012)
  f.m*=.68+.32*abs(f.v)
 })
 // Woven straps and a cupped, hinged pad. The shell hugs the kneecap.
 for(const [y,r] of [[-.094,.1],[.013,.102]]){
  loft(o,night,[[y-.019,r,r+.009],[y-.014,r+.006,r+.012],[y+.014,r+.007,r+.012],[y+.018,r+.003,r+.008]],20,.85)
  loft(o,0x495364,[[y+.008,r+.008,r+.014],[y+.013,r+.008,r+.014]],20,.85)
 }
 const guard=group(o,0,-.026,0)
 pad(guard,black,[[-.112,.043,.115],[-.092,.072,.121,0,.025],[-.041,.088,.129,0,.024],[.018,.088,.133,0,.026],[.066,.079,.112,0,.023],[.083,.06,.097,0,.012]],.038,20)
 pad(guard,0x495866,[[-.101,.04,.134],[-.087,.065,.139],[-.016,.082,.155],[.045,.079,.142],[.067,.062,.127]],.036,18)
 pad(guard,night,[[-.094,.039,.144],[-.084,.058,.15],[-.028,.074,.16],[.015,.077,.161],[.043,.075,.152],[.06,.061,.142]],.026,18)
 for(const k of [-1,1]){
  rivet(guard,.062*k,-.023,.15,.007)
  line(guard,0x667685,[[.012*k,-.076,.16],[.04*k,-.041,.164],[.046*k,.005,.16],[.041*k,.035,.157]],.003,5)
 }
 pad(guard,orange,[[.025,.031,.167],[.037,.046,.163],[.044,.044,.159]],.009,10)
 pad(guard,0x273448,[[-.054,.014,.167],[-.036,.028,.17],[.006,.032,.172],[.018,.024,.169]],.009,10)
 // Waxed leather shaft is compressed at the ankle, with the laces passing
 // through a pair of raised leather facings on either side of the tongue.
 form(o,0x211e28,[[-.456,.083,.094],[-.412,.091,.094],[-.38,.083,.091],[-.341,.082,.093],[-.308,.088,.103],[-.27,.098,.11],[-.224,.109,.12],[-.195,.113,.116]],22,3,.85,f=>{
  const h=f.y+.014*s*f.u
  wrinkle(f,h+.382,.009,.006)
  wrinkle(f,h+.355+.021*f.v,.012,.008,.75)
  f.m*=.66+.7*g((s*f.u-.61)/.53)+.33*g((s*f.u+.63)/.32)
 })
 loft(o,leather,[[-.244,.109,.119,0,0,.62],[-.233,.117,.126],[-.199,.12,.126],[-.188,.118,.126],[-.182,.11,.123]],22,.9)
 loft(o,0xbd662d,[[-.214,.121,.128],[-.204,.122,.129]],22,.89)
 pad(o,black,[[-.407,.054,.092],[-.348,.048,.096],[-.259,.052,.115],[-.194,.058,.122],[-.173,.048,.123]],.009,12)
 for(const k of [-1,1]){
  const a=mirror(o,k)
  sweep(a,0x563939,[[.054,-.408,.061,.023,.023],[.052,-.343,.073,.019,.025],[.057,-.257,.095,.022,.023],[.062,-.207,.106,.027,.021]],8,2)
  line(a,0xa96a47,[[.037,-.4,.089],[.038,-.34,.098],[.04,-.263,.119],[.041,-.204,.127]],.003,5,2)
  for(let i=0;i<5;i++){
   const y=-.373+.033*i,z=.098+.007*i
   disc(a,brass,.046,y,z,.008,.01,8)
   if(i<4)line(a,0xbd6434,[[.046,y,z+.003],[0,y+.017,z+.012+.004*k],[-.046,y+.033,z+.01]],.005,6)
  }
 }
 const catchPlate=group(o,s*.103,-.217,.035);catchPlate.rotation.y=1.24*s
 box(catchPlate,brass,0,0,.013,.057,.046,.012,.004)
 box(catchPlate,night,0,0,.019,.036,.027,.005)
 const seam=group(o,0,-.309,-.104)
 seam.rotation.x=.15
 box(seam,leather,0,0,0,.043,.168,.016)
 line(o,0x86513c,[[0,-.247,-.116],[0,-.211,-.145],[0,-.161,-.122],[0,-.188,-.103]],.011,8,3)
}
function foot(o,s){
 form(o,0x342b31,[[-.078,.096,.165,.056],[-.055,.1,.17,.058],[-.024,.097,.165,.055],[.002,.091,.146,.044],[.034,.087,.121,.021],[.067,.086,.098,.006],[.094,.078,.087,0,0,.58]],24,3,.77,f=>{
  wrinkle(f,f.y+.019*f.u*s-.007,.011,.006,max(0,f.v))
  f.m*=.73+.45*g((f.u-.51)/.27)+.33*f.v
 })
 loft(o,black,[[-.103,.091,.165,.058],[-.096,.099,.169,.056],[-.083,.103,.175,.056],[-.07,.104,.176,.056],[-.06,.1,.171,.057]],24,.68)
 loft(o,0x905538,[[-.075,.106,.178,.056],[-.066,.106,.178,.056]],24,.68)
 for(let i=0;i<7;i++){
  const z=-.092+i*.048
  for(const k of [-1,1])box(o,black,k*.041,-.104,z,i===0||i===6?.065:.093,.014,.029).rotation.y=-k*.25
 }
 loft(o,0x171b26,[[-.068,.102,.069,.162],[-.047,.101,.071,.161],[-.024,.096,.062,.16],[-.009,.083,.046,.16],[.003,.065,.038,.155]],20,.73)
 line(o,0x6e6257,[[-.085,-.036,.197],[-.057,-.017,.208],[-.017,-.014,.214],[.02,-.014,.213],[.061,-.02,.206],[.086,-.038,.195]],.0034,6,2)
 for(let k of [-1,1]){
  const a=mirror(o,k)
  line(a,0x865840,[[.078,-.049,.162],[.078,.004,.106],[.061,.054,.069]],.012,7,2)
  for(let i=0;i<2;i++){
   const y=.021+i*.023,z=.149-.027*i
   line(a,0xaa5330,[[.05,y,z],[0,y+.014,z-.002+.007*k],[-.05,y+.022,z-.026]],.0055,6)
  }
  line(a,leather,[[.095,-.061,-.021],[.089,-.016,-.044],[.063,.034,-.07],[.052,.046,-.082]],.008,7,2)
  rivet(a,.086,-.043,.195,.007)
 }
}
const cache=new Map()
export function dressRivet(j,team){
 function attach(host,name,fn){
  const key=team+name
  if(!cache.has(key)){
   const node=group()
   const regions=fn(node)
   pack(node)
   if(regions)node.children[0].geometry.userData.regions=regions
   garment(node.children[0],name)
   node.name='Foundry.'+name
   cache.set(key,node)
  }
  host.add(cache.get(key).clone())
 }
 const p=palettes[Number(team)]
 attach(j.chest,'jacket',o=>torso(o,p))
 attach(j.pelvis,'utility',waist)
 attach(j.head,'head',face)
 for(const {s,arm,fore,hand,thigh,shin,boot} of j.sides){
  for(const [host,name,fn] of [[arm,'sleeve',upper],[fore,'glove',wrist],[hand,'knuckles',grip],[thigh,'trousers',trousers],[shin,'kneepad',calf],[boot,'boot',foot]])attach(host,name+s,o=>fn(o,s,p))
 }
}
// Join the two skin strips in the binding pose. Corresponding elbow vertices
// use one common position, colour, normal and pair of skin weights. Keeping
// the rest of each limb in its own local coordinates avoids swimming cuffs.
export function drapeElbows(groups,joints){
 for(const {s,fore} of joints.sides){
  const byPart=part=>groups.find(o=>o.name==='Foundry.'+part+s).children[0]
  const axis=new T.Vector3(),point=new T.Vector3(),rot=new T.Quaternion(),identity=rot.clone()
  const outside=new T.Vector3(0,-1,0).applyQuaternion(fore.quaternion)
  const width=Math.hypot(outside.x,outside.z)||1
  outside.set(-outside.x/width,0,-outside.z/width)
  byPart('sleeve').geometry.userData.stitch=g=>shape(g,true)
  byPart('glove').geometry.userData.stitch=g=>shape(g,false)
  function shape(g,upper){
   const {position:p,dye,color,skinWeight:w}=g.attributes
   const scale=byPart(upper?'sleeve':'glove').parent.scale
   const rows=upper?22:19,base=upper?p.count-32*rows:0
   const direction=new T.Quaternion().copy(fore.quaternion).invert()
   for(let i=base;i<base+32*rows;i++){
    const a=(i-base)%32*PI/16,h=p.getY(i)+(upper?.33:0)
    const cap=1-smooth(abs(h),0,.082)
    if(abs(h)>.148)continue
    const u=sin(a),v=cos(a),side=u*outside.x+v*outside.z
    axis.set(.085*u,0,.085*v)
    point.set(p.getX(i),0,p.getZ(i)).lerp(axis,cap)
    point.multiplyScalar(1+cap*(.104*side-.04))
    const t=1-smooth(h,-.143,.143)
    rot.copy(identity).slerp(fore.quaternion,t)
    if(!upper)rot.premultiply(direction)
    point.setY(h).multiply(scale).applyQuaternion(rot).divide(scale)
    p.setXYZ(i,point.x,point.y-(upper?.33:0),point.z)
    const weight=upper?1-t:t
    w.setXY(i,weight,1-weight)
    if(cap>0){
     const tone=1+.09*u*s-.17*abs(side)
     const paint=new T.Color(0xad6246).multiplyScalar(tone)
     dye.setXYZ(i,dye.getX(i)*(1-cap)+paint.r*cap,dye.getY(i)*(1-cap)+paint.g*cap,dye.getZ(i)*(1-cap)+paint.b*cap)
     color.copyAt(i,dye,i)
    }
   }
   g.computeVertexNormals()
   const normal=g.attributes.normal
   rot.copy(identity).slerp(fore.quaternion,.5)
   if(!upper)rot.premultiply(direction)
   for(let i=0;i<32;i++){
    const a=PI*i/16
    axis.set(sin(a),0,cos(a)).applyQuaternion(rot).multiply(scale).normalize()
    normal.setXYZ((upper?base:(rows-1)*32)+i,axis.x,axis.y,axis.z)
   }
  }
 }
}
