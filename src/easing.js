import {clamp} from './mesh.js'
export function step(t,a,b){
 const f=clamp((t-a)/(b-a),0,1)
 return f*f*(3-2*f)
}
export const windowed=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d))
