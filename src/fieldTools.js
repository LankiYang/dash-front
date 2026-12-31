import {T,v,group,box,beam,cyl,shape,batch,PI} from './mesh.js'
import {windowed} from './easing.js'
import {repaint} from './finishes.js'

const iron=0x243649,alloy=0xb7d3d8,brass=0xe79a20
// Local XYZ for heel of hand and second contact, in the respective rig's
// weapon coordinates. The forearms are solved after the attack rotation.
const anchors=[
 [[0,-.13,.057],[.192,-.073,.289]],
 [[-.062,.105,-.167],[.114,.207,.22]],
 [[0,-.078,-.005],[0,-.066,.269]],
 [[0,-.078,-.005],[0,-.066,.269]],
 [[0,-.11,-.15],[0,-.058,.27]],
 [[0,-.11,-.15],[.14,.01,.22]],
 [[0,-.11,-.15],[0,-.06,.18]]
]
function handTool(blade,type,team){
 const root=group(),[rear,front]=anchors[type],reach=v(...front).sub(v(...rear))
 root.position.set(...rear)
 root.quaternion.setFromUnitVectors(v(0,1,0),reach.normalize())
 const t=team?0x218ac5:0xc3322d
 if(blade){
  cyl(root,iron,0,.104,0,.035,.368,16)
  for(const j of [-1,1])cyl(root,brass,0,.1+.165*j,0,.039,.03,13)
  box(root,brass,0,.304,0,.151,.038,.066,.01)
  shape(root,alloy,[[-.058,.33],[.052,.33],[.052,.491],[.008,.675],[-.06,.51]],.032)
  shape(root,t,[[-.037,.352],[.026,.352],[.019,.556],[-.011,.562]],.034)
 }else{
  beam(root,0xaf6538,[0,-.111,0],[0,.701,0],.042,.035)
  for(let i=0;i<8;i++)cyl(root,i===1?brass:iron,0,-.074+.026*i,0,.045,.021,12)
  cyl(root,brass,0,.53,0,.05,.039,10)
  shape(root,iron,[[-.269,.485],[-.237,.771],[-.05,.732],[.217,.645],[-.038,.592]],.092,.009)
  shape(root,t,[[-.213,.543],[-.192,.737],[.183,.65],[-.033,.623]],.095)
  shape(root,alloy,[[-.282,.475],[-.245,.787],[-.182,.754],[-.209,.52]],.106)
  for(const i of [-1,1])cyl(root,brass,0,.665,.055*i,.041,.015,12).rotateX(PI*.5)
 }
 batch(root,1)
 return root
}
export function swingRig(node,b){
 if(b.weapon!==2)return
 const knife=b.gear?.slots[2]??b.i%2
 const power=b.i?!!b.striking:b.heavy
 const at=knife?(power?.174:.073):(power?.245:.109)
 const t=b.since
 const pull=windowed(t,0,at*.57,at*.597,at)
 const cut=windowed(t,at*.61,at+.016,at+.047,at+(power?.357:.191))
 node.rotation.x+=-.45-.43*pull+.98*cut
 node.rotation.y+=.28+.67*pull-.84*cut
 node.rotation.z+=.25+.15*pull-.46*cut
 node.position.z+=.092*cut
 node.position.y-=.067*cut
}
// A remote sidearm is aligned with the hand contacts of each world rig.
// Its +Z barrel points downrange. The two forearm chains stay articulated.
function fieldSidearm(pistol,type,team){
 const root=group(),[rear,front]=anchors[type],t=team?0x1378a8:0xbd3c2a
 const offset=v(...front).sub(v(...rear)),length=offset.length(),reach=pistol?.275:length+.174
 root.position.set(...rear)
 root.quaternion.setFromUnitVectors(v(0,0,1),offset.normalize())
 box(root,iron,0,.071,.009,.081,.192,.109,.014).rotation.x=-.18
 box(root,t,.001,.049,.016,.084,.118,.068,.014).rotation.x=-.18
 box(root,iron,0,.145,.084,.104,.096,.282,.021)
 if(pistol){
  box(root,t,0,.195,.094,.095,.066,.287,.012)
  for(let j=0;j<6;j++)box(root,iron,0,.188,-.037+j*.013,.097,.047,.006)
  box(root,brass,0,.235,.194,.014,.022,.019)
  box(root,iron,0,.23,-.027,.059,.023,.021)
 }else{
  beam(root,iron,[0,.129,-.078],[0,.176,-.296],.061,.091)
  box(root,t,0,.151,-.297,.086,.178,.066,.019)
  beam(root,alloy,[0,.118,.13],[0,.11,reach-.114],.041)
  beam(root,iron,[0,.086,length-.118],[0,.082,length+.081],.061,.058)
  for(let j=0;j<7;j++)box(root,alloy,0,.079,length-.095+j*.024,.118,.082,.009)
  for(const side of [-1,1])for(let j=0;j<4;j++)box(root,brass,.06*side,.145,j*.037,.028,.083,.021,.006)
 }
 beam(root,iron,[0,.175,.167],[0,.175,reach],.045)
 beam(root,alloy,[0,.175,reach-.04],[0,.175,reach],.052)
 beam(root,0x111726,[0,.175,reach],[0,.175,reach+.002],.034)
 batch(root,1)
 return root
}
export function fieldTools(gun,type,team){
 let mount,last=-1,tool
 const cache=new Map()
 return b=>{
  const melee=b.weapon===2,side=b.weapon===1
  gun.visible=!(melee||side)
  if(mount)mount.visible=!gun.visible
  if(gun.visible){repaint(gun,b.gear?.paint.hex);return}
  const variant=b.gear?.slots[b.weapon]??b.i%2
  const i=variant+(side?2:0)
  if(!mount){mount=group(gun.parent);mount.name='FieldMelee'}
  if(last!==i){
   last=i
   if(tool)mount.remove(tool)
   if(!cache.has(i))cache.set(i,melee?handTool(variant,type,team):fieldSidearm(variant,type,team))
   tool=cache.get(i);mount.name=melee?'FieldMelee':'FieldSidearm';mount.add(tool)
  }
  mount.position.copy(gun.position);mount.quaternion.copy(gun.quaternion);mount.scale.copy(gun.scale)
  repaint(tool,b.gear?.paint.hex)
 }
}
