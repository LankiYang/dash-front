// Local +Z points down the barrel. Hand targets are attached to the travelling
// mechanism, then transformed once by the complete upper-body weapon pose.
import {PI,v} from './mesh.js'
import {step,windowed} from './easing.js'
import {lidTravel,drumTravel,drumLift,magazineTravel,boltTravel,vialTravel,recoil} from './actionTracks.js'
export function fieldHands(gun,role){
 const get=k=>gun.getObjectByName(k),load=get('Load'),latch=get('Latch')
 const trays=[get('Rounds4'),get('Rounds8')],pin=v()
 return (b,t,end)=>{
  if(role===0){
   const draw=drumTravel(t)
   latch.rotation.x=1.22*lidTravel(t)
   load.position.set(.251*draw,.072+.12*drumLift(t)-.182*draw,.116-.1*draw)
   load.rotation.set(.38*draw,PI*step(t,.523,.574),.43*draw)
   for(let j=0;j<2;j++){
    const tray=trays[j]
    tray.position.copy(load.position)
    tray.quaternion.copy(load.quaternion)
    tray.visible=j===(b.launcher===1?1:0)
   }
   const catchLid=windowed(t,.055,.22,.825,.977),grasp=windowed(t,.32,.392,.704,.767)
   pin.set(.042,.058,-.189).applyQuaternion(latch.quaternion).add(latch.position)
   end.lerp(pin,catchLid)
   pin.set(.065,.026,.005).applyQuaternion(load.quaternion).add(load.position)
   end.lerp(pin,grasp)
   end.x+=.089*(windowed(t,.054,.124,.14,.214)+windowed(t,.823,.896,.91,.978))
   return catchLid
  }
  if(role===2){
   const pull=magazineTravel(t)
   load.position.set(.074*pull,-.13-.209*pull,.135+.029*pull)
   load.rotation.set(-.24-.21*pull,0,.15*pull)
   latch.position.z=.008-.058*boltTravel(t)-.039*recoil(b.since,.018,.122)
   const grasp=windowed(t,.045,.212,.655,.714),rack=windowed(t,.664,.751,.852,.979)
   end.lerp(pin.set(.029,-.043,0).applyQuaternion(load.quaternion).add(load.position),grasp)
   end.lerp(pin.copy(latch.position).addScalar(.014).setX(.108),rack)
   end.x+=.096*(windowed(t,.043,.106,.13,.212)+windowed(t,.852,.908,.924,.993))
   return grasp+rack*.66
  }
  const pull=vialTravel(t),grasp=windowed(t,.065,.21,.731,.969)
  load.position.set(.17*pull,-.113-.132*pull,.149-.075*pull)
  load.rotation.set(-.31+.54*pull,0,-.36*pull)
  end.lerp(pin.set(.024,-.01,0).applyQuaternion(load.quaternion).add(load.position),grasp)
  end.x+=.085*(windowed(t,.064,.14,.158,.21)+windowed(t,.724,.81,.84,.98))
  return grasp
 }
}
