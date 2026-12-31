import {T,PI,group,box,cyl,ball,beam,beamBox,shape,batch,mix} from './mesh.js'
import {tween,step,windowed} from './firstPersonMotion.js'
const rubber=0x141a28,blued=0x243854,enamel=0x296489,steel=0xaabed0,bright=0xe4edeb,brass=0xf7ae37,bronze=0x995c29
const tube=(p,c,x,y,z,r,h)=>cyl(p,c,x,y,z,r,h,24).rotateX(PI/2)

// A short slide, separate magazine and exposed chamber. Units match the
// articulated first-person hands, not the dimensions of the world models.
export function kestrel(root){
 const frame=group(root),slide=group(root),mag=group(root)
 const grip=group(frame,0,-.068,.06)
 grip.rotation.x=-.241
 box(grip,rubber,0,-.013,0,.078,.175,.101,.014)
 box(grip,blued,0,-.079,0,.086,.046,.114,.009)
 box(grip,enamel,0,-.014,.047,.057,.126,.015,.006)
 for(const sign of [-1,1]){
  box(grip,enamel,sign*.039,-.002,0,.012,.149,.079,.006)
  for(let j=0;j<10;j++)box(grip,blued,sign*.047,.051-.013*j,0,.005,.005,.069).rotation.x=-.37
  cyl(grip,brass,.047*sign,.018,0,.017,.008,6).rotateZ(PI*.5)
  cyl(grip,rubber,.052*sign,.018,0,.008,.009,6).rotateZ(PI*.5)
 }
 box(frame,blued,0,.01,-.038,.082,.066,.293,.008)
 box(frame,steel,0,.038,-.025,.084,.009,.266,.004)
 box(frame,brass,0,-.017,-.119,.048,.016,.119,.004)
 for(let i=0;i<6;i++)box(frame,rubber,0,-.027,-.077-i*.017,.051,.007,.009)
 beamBox(frame,blued,[0,-.011,-.069],[0,-.072,-.054],.03,.013,.004)
 box(frame,blued,0,-.073,-.016,.029,.012,.083,.004)
 beamBox(frame,brass,[0,-.011,-.007],[0,-.046,.005],.014,.011,.002)
 box(frame,blued,0,.035,.105,.077,.042,.045,.009)
 tube(frame,bronze,0,.072,-.12,.028,.254)
 tube(frame,steel,0,.072,-.236,.029,.026)
 tube(frame,rubber,0,.072,-.25,.021,.004)
 box(slide,blued,0,.073,-.06,.085,.072,.338,.011)
 box(slide,enamel,0,.1,-.055,.069,.019,.32,.005)
 box(slide,rubber,0,.111,-.023,.051,.012,.098,.005)
 box(slide,brass,0,.117,-.023,.037,.006,.074,.003)
 for(const s of [-1,1]){
  box(slide,steel,.043*s,.074,-.061,.006,.023,.283,.002)
  box(slide,brass,.047*s,.056,-.077,.005,.006,.234)
  for(let n=0;n<6;n++)box(slide,rubber,.046*s,.078,.097-n*.012,.008,.053,.006).rotation.x=-.23
  for(let n=0;n<4;n++)box(slide,rubber,.045*s,.074,-.122-n*.022,.007,.032,.013,.003).rotation.x=-.34
  box(slide,rubber,.024*s,.118,.081,.022,.024,.037,.004)
  box(slide,0x6afeea,.024*s,.122,.101,.009,.009,.006)
  for(const z of [.021,.069])cyl(frame,steel,.043*s,.006,z,.007,.012,10).rotateZ(PI/2)
 }
 box(slide,rubber,0,.115,-.196,.016,.026,.024,.003)
 box(slide,0xff932f,0,.12,-.18,.009,.015,.007)
 box(slide,rubber,0,.073,.111,.06,.04,.011,.004)
 box(slide,brass,0,.073,.118,.032,.008,.006)
 box(mag,rubber,0,.051,0,.059,.14,.081,.004)
 box(mag,bronze,0,-.02,0,.078,.018,.105,.005)
 box(mag,brass,0,-.031,0,.091,.019,.114,.005)
 tube(mag,brass,0,.125,0,.012,.055)
 for(const o of [frame,slide,mag])batch(o,2)
 return function pose(r,t,zoom,empty){
  const tilt=windowed(r,.017,.185,.709,.98),down=windowed(r,.198,.39,.49,.68)
  const rack=windowed(r,.738,.824,.852,.924)
  const kick=windowed(t,0,.015,.021,.077)
  slide.position.z=.057*Math.max(rack,kick,empty&&!r?1:0)
  mag.position.set(-.104*down,-.176-.295*down,.088+.112*down)
  mag.rotation.x=-.24-.22*down;mag.rotation.z=-.15*down
  const support=[-.052,-.065,.053,-.49,-1.12,-.85,.922]
  const touch=[mag.position.x-.042,mag.position.y-.03,mag.position.z,-.39,-1.14,-1.196,.936]
  const catchSlide=[-.054,.102,.055+slide.position.z,-.64,-1.25,-.923,.652]
  const left=tween(r,[[0,...support],[.063,...support],[.117,-.121,-.127,.069,-.51,-1.18,-.81,.36],[.196,...touch],
   [.675,...touch],[.718,-.132,.022,.063,-.6,-1.09,-1,.17],[.753,...catchSlide],[.865,...catchSlide],
   [.904,-.119,.056,.052,-.783,-1.512,-1,.27],[1,...support]])
  return {pose:[mix(.185-.031*tilt,0,zoom),mix(-.168+.138*tilt,-.124,zoom),-.639-.063*tilt+.117*zoom,
    .064*(1-zoom)+.081*tilt,.187*(1-zoom)+.37*tilt,-.054*(1-zoom)-.875*tilt],
   touch:{left,right:[.014,-.073,.064,-.35,1.02,.98,.95]}}
 }
}
export function spike(root){
 const grip=group(root)
 cyl(grip,rubber,0,.004,0,.033,.208,16)
 for(let j=0;j<10;j++)cyl(grip,j===1||j===9?brass:blued,0,-.086+j*.019,0,.035,.013,16).rotation.z=.055
 cyl(grip,steel,0,-.097,0,.041,.022,12)
 box(grip,blued,0,.124,0,.162,.036,.062,.008)
 box(grip,brass,0,.145,0,.119,.014,.046,.003)
 shape(grip,steel,[[-.038,.145],[.038,.145],[.038,.314],[.019,.387],[-.022,.459],[-.045,.327]],.014,.002)
 shape(grip,enamel,[[-.017,.154],[.036,.154],[.036,.309],[-.018,.419]],.017)
 shape(grip,bright,[[-.044,.159],[-.025,.159],[-.022,.455],[-.045,.329]],.019)
 for(const j of [-1,1]){
  box(grip,brass,.007,.25,.011*j,.006,.152,.003).rotation.z=.071
  cyl(grip,bronze,.055*j,.124,.035,.011,.009,12).rotateX(PI*.5)
 }
 for(let i=0;i<6;i++)box(grip,blued,.038,.18+i*.017,0,.012,.008,.018).rotation.z=.344
 batch(grip,2)
}
const rest=[.254,-.213,-.683,-.46,-.051,.214]
const light=[[0,...rest],[.033,.223,-.173,-.631,-.461,-.021,.308],
 [.073,.066,-.138,-.835,-1.237,.104,.08],[.112,.052,-.142,-.846,-1.24,.109,.076],
 [.205,.226,-.206,-.637,-.521,.194,.39],[.261,...rest]]
const heavy=[[0,...rest],[.121,.304,-.138,-.525,-.143,-.55,-.36],[.174,.115,-.134,-.776,-1.161,.123,.208],
 [.247,-.174,-.124,-.709,-1.31,.816,.938],[.32,-.117,-.217,-.68,-1.41,.884,.62],[.53,...rest]]
export const stab=(t,power)=>({pose:tween(t,power?heavy:light),touch:{left:null,right:[-.017,0,0,-.05,-.43,1.49,.955]}})
