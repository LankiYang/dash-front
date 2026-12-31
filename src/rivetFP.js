// Motion is solved in eye space, then both wrists are constrained to the
// moving weapon sockets. The optics are independent of world ballistics.
import {T,PI,tau,clamp,group,mix} from './mesh.js'
import {makeRivetGun} from './rivetGun.js'
import {step,windowed} from './easing.js'
import {rigForRivet} from './rivetArms.js'

export function makeRivetView(scene){
 const root=group(scene),gun=makeRivetGun(),joints=[]
 root.name='RivetOperator'
 root.add(gun.root)
 const {muzzle,port}=gun
 const arms=rigForRivet(root,joints)
 const optics=new T.PerspectiveCamera(65,2,.014,6)
 let rotor=0,previous=0,lastAspect,lastPose
 function update(p,frame={}){
  const {dt=0,aspect=2,fresh=false,outgoing=false,draw=0,walk=0,dx=0,dy=0,roll=0,
   r=0,t=p.since??3,shield=false}=frame
  if(aspect!==lastAspect){
   optics.aspect=lastAspect=aspect
   optics.fov=Math.atan(Math.max(.63,1.08/aspect))*360/PI
   optics.updateProjectionMatrix()
  }
  const clock=p.clock||0,phase=p.phase||0
  const spin=clamp(p.spin||0,0,1)
  if(fresh){rotor=0;previous=spin;lastPose=null}
  const stored=outgoing&&lastPose
  // Absolute angles are used when scrubbing a pose. In play, integrate
  // the motor phase with a trapezoidal step for continuous coasting.
  rotor=Number.isFinite(frame.angle)?frame.angle:(rotor+dt*(spin+previous)*11.3)%tau
  previous=spin
  const kick=windowed(t,0,.019,.023,.102)
  const ready=step(spin,.013,.95)
  const torque=Math.sin(ready*PI)
  const pump=windowed(r,.0,.178,.76,.963)
  const transfer=windowed(r,.143,.242,.696,.81)
  const release=windowed(r,.181,.237,.24,.321)
  const catchDrum=windowed(r,.56,.656,.669,.767)
  const lock=windowed(r,.73,.812,.84,.907)
  const sway=(1-.69*ready)*(1-.57*pump)
  const rollIn=step(draw,0,.95)
  const lift=.89-.665*ready-.13*torque
  const breathing=Math.sin(clock*2.19)*.0022
  const ox=.284-.047*ready+.035*torque
  const oy=-.424+.012*ready+.022*torque
  const oz=-.479-.027*ready+.037*torque
  const bank=-.088-.486*ready-.102*torque
  const heading=-.128+.307*ready
  const run=walk*(1-ready)
  let pose=stored||[
   mix(ox,.266,pump)+dx*sway+.009*run*Math.cos(phase)+.011*release-.016*catchDrum,
   mix(oy,-.314,pump)+.097*transfer+dy*sway+breathing+.013*kick-.013*release+.014*catchDrum-.011*lock,
   mix(oz,-.55,pump)+.024*kick-.008*run*Math.cos(2*phase)+.021*release-.019*catchDrum,
   mix(lift,.385,pump)+.026*run*Math.sin(phase)+.025*kick+.024*release-.032*catchDrum+.046*lock,
   mix(heading,.221,pump)+.31*dx-.024*release,
   mix(bank,.23,pump)+.347*transfer+roll*sway+.021*run*Math.cos(phase)+.011*Math.sin(4*rotor)*spin+.03*lock
  ]
  if(!outgoing)lastPose=pose
  const [x,y,z,pitch,yaw,tilt]=pose
  gun.root.position.set(x+.116*rollIn,y-.462*rollIn,z+.044*rollIn)
  gun.root.rotation.set(-pitch+.86*rollIn,PI+yaw-.21*rollIn,tilt-.25*rollIn,'YXZ')
  gun.drive({angle:rotor,spin,reload:r,kick,shield})
  arms(gun,r,kick,spin,rollIn)
  root.updateMatrixWorld(true)
 }
 update({clock:0},{fresh:true})
 return {root,gun,update,optics,muzzle,port,joints}
}
