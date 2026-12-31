// Normalized mechanical travel. The first-person mechanism and the remote rig
// share the same curves, regardless of the magazine size or reload duration.
import {windowed,step} from './easing.js'
export const lidTravel=t=>windowed(t,.222,.341,.736,.839)
export const drumTravel=t=>windowed(t,.402,.513,.571,.691)
export const drumLift=t=>windowed(t,.385,.456,.613,.702)
export const magazineTravel=t=>windowed(t,.231,.403,.499,.632)
export const boltTravel=t=>windowed(t,.75,.791,.805,.85)
export const vialTravel=t=>windowed(t,.215,.452,.519,.719)
export function recoil(t,peak=.035,end=.196){
 return step(t,0,peak)*(1-step(t,peak,end))-.083*windowed(t,end*.89,end*1.12,end*1.15,end*1.63)
}
export const flinchAt=age=>age>=.41||!(age>=0)?0:windowed(age,0,.056,.071,.41)*(1-.25*step(age,.08,.17))
export const reloadPhase=b=>b.reload>0&&b.duration?Math.max(0,Math.min(1,1-b.reload/b.duration)):0
export const catches=[[.319,.692,.827],[.237,.656,.812],[.635,.829],[.7],[.224,.634,.826],[.178,.66,.82],[.23,.59,.78]]
