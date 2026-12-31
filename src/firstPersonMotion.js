import {mix} from './mesh.js'
import {step} from './easing.js'
export {step,windowed} from './easing.js'
export function tween(t,frames){
 let end=1
 while(end<frames.length-1&&t>frames[end][0])end++
 const [a,...from]=frames[end-1],to=frames[end],s=step(t,a,to[0])
 return from.map((n,i)=>mix(n,to[i+1],s))
}
// Grip centre XYZ, wrist pitch, yaw, roll and flexion. The weapon part and
// its contact point share the same transform throughout a grab.
const rocket=[-.223,.086,-.025,-.626,-.62,-.804,.957]
const rifle=[-.056,-.034,-.174,-1.06,-1.04,-.66,.88]
const medic=[-.055,-.047,-.15,-.964,-1.17,-.61,.87]
const trigger=[.017,-.105,.144,-.43,1.08,.94,.94]
export function grips(kind,r,parts,since=5){
 let left,right=trigger
 if(kind===0){
  const {hinge,clip}=parts
  const latch=hinge.rotation.x
  const lid=[-.027,.045*Math.cos(latch)-.166*Math.sin(latch)+.116,-.11+.045*Math.sin(latch)+.166*Math.cos(latch),-.64,-.38,-1.19,.31]
  const disc=clip.position
  const load=[disc.x-.069,disc.y+.017,disc.z+.034,-.712,-.95,-1.17,.69]
  left=tween(r,[
   [0,...rocket],[.047,...rocket],[.172,-.122,.179,.076,-.45,-.46,-.98,.12],
   [.226,...lid],[.329,...lid],[.394,...load],[.697,...load],
   [.765,...lid],[.827,...lid],[.91,-.127,.169,.054,-.353,-.63,-.95,.18],[1,...rocket]
  ])
  right=[.023,-.104,.205,-.35,1.05,.98,1]
 }else if(kind===2){
  const m=parts.mag.position
  const mag=[m.x-.055,m.y-.08,m.z+.015,-.21,-1.02,-1.2,.99]
  const bolt=[-.104,.024,.088+parts.bolt.position.z,-.46,-.98,-.83,.72]
  left=tween(r,[[0,...rifle],[.043,...rifle],[.141,-.116,-.127,-.089,-.563,-1.06,-.801,.255],
   [.224,...mag],[.642,...mag],[.714,-.151,-.019,.076,-.575,-.81,-.798,.26],
   [.755,...bolt],[.852,...bolt],[.924,-.125,-.032,-.055,-.638,-.84,-.814,.3],[1,...rifle]])
 }else if(kind===3){
  const m=parts.pod.position
  const vial=[m.x-.026,m.y+.005,m.z+.012,-.53,-.913,-.85,.84]
  left=tween(r,[[0,...medic],[.066,...medic],[.17,-.159,-.024,-.077,-.58,-.96,-.64,.235],
   [.211,...vial],[.722,...vial],[.82,-.154,.019,-.018,-.56,-.7,-.54,.21],[1,...medic]])
  right=[.017,-.101,.17,-.41,1.03,.94,.91]
 }else if(kind===4){
  const pump=[-.058,-.052,-.209+parts.pump.position.z,-1.02,-1.06,-.657,.927]
  const m=parts.pair.position
  const load=[m.x-.02,m.y-.028,m.z+.009,-.37,-.47,-.61,.659]
  left=tween(r,[[0,...pump],[.077,...pump],[.202,-.136,-.103,-.07,-.84,-.919,-.721,.298],
   [.34,...load],[.681,...load],[.751,-.061,-.108,.086,-.613,-1.02,-.64,.462],
   [.827,-.118,-.096,-.069,-.911,-.828,-.653,.194],[.901,...pump],[1,...pump]])
  right=[-.015,-.153,.206,-.18,.32,1.53,.99]
 }else if(kind>=6){
  const m=parts.mag.position
  const rest=kind===6?[-.053,-.048,-.27,-1.06,-1.04,-.66,.9]:
   kind===7?[-.145,.01,-.22,-.43,-.9,-1.22,.958]:[-.055,-.055,-.18,-1.02,-1.04,-.66,.93]
  const mag=[m.x-(kind===7?.059:.045),m.y-(kind===6?.08:0),m.z+.005,-.31,-1.02,-1.2,.92]
  const theta=parts.slide.rotation.z
  const latch=kind===6?[-.103*Math.cos(theta)+.011*Math.sin(theta)-.017,
   -.103*Math.sin(theta)-.011*Math.cos(theta),.096+parts.slide.position.z,-.49,-.87,-.91,.7]:
   kind===7?[-.119,.035,.039,-.36,-1.11,-1.14,.81]:[-.092,.024,-.022+parts.slide.position.z,-.55,-1.04,-.92,.79]
  left=tween(r,[[0,...rest],[.046,...rest],[.119,-.144,-.069,-.111,-.57,-.94,-.71,.23],
   [kind===7?.177:.217,...mag],[kind===8?.593:.665,...mag],[.706,-.172,-.005,.089,-.575,-.81,-.798,.26],
   [.751,...latch],[.844,...latch],[.917,-.159,-.027,-.059,-.69,-.74,-.8,.2],[1,...rest]])
  if(kind===6&&!r&&since<.812){
   left=tween(since,[[0,...rest],[.03,...rest],[.081,-.163,-.055,-.086,-.74,-.94,-.74,.23],
    [.122,...latch],[.618,...latch],[.699,-.156,-.019,-.073,-.563,-.81,-.664,.28],[.812,...rest]])
  }
 }else{
  left=null
  right=[-.018,.001,.004,-.03,-.47,1.465,.9]
 }
 return {left,right}
}
// Pivot about the right hand. The blade crosses the aiming line at the
// simulation's damage event, followed by a wider, slower recovery.
const rest=[.186,-.204,-.735,.021,-.116,-.268]
const light=[[0,...rest],[.057,.017,-.205,-.652,-.59,.5,.72],
 [.109,.141,-.201,-.639,-.985,.043,.16],[.17,.234,-.218,-.61,-.99,-.54,-.476],
 [.269,.219,-.232,-.666,-.418,-.36,-.55],[.357,.178,-.196,-.728,.044,-.118,-.319],[.392,...rest]]
const heavy=[[0,...rest],[.107,.256,-.16,-.699,.262,-.761,-.54],
 [.164,.237,-.135,-.687,.144,-.743,-.26],[.245,.081,-.191,-.751,-.951,.056,.119],
 [.33,-.098,-.217,-.704,-1.215,.485,.763],[.412,-.103,-.231,-.709,-1.207,.499,.768],
 [.543,-.041,-.243,-.698,-.786,.383,.533],[.691,.18,-.195,-.718,.048,-.16,-.35],[.754,...rest]]
export const axePose=(since,power)=>tween(since,power?heavy:light)
