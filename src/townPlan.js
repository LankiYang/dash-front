// Town coordinates use the fountain as (0,0), with +X right and +Z down
// on the HUD. 4.5 radar pixels per unit is a fit to the supplied footage.
export const baseX=12.6,baseZ=28,radarScale=4.5
export const depotOffset=side=>side>0?baseX:8.65
const edge=[[-20.9,0],[-20.9,1.74],[-17.05,3.59],[-17.05,14.12],[-18.17,14.9],
 [-18.17,20.21],[-14.63,20.21],[-14.63,22.48],[-11.44,28.75],[-11.44,32.24],
 [-5.03,32.24],[-5.03,29.83],[8.45,29.83],[8.45,31.35],[10.54,31.35],[10.54,34.39],
 [14.66,34.39],[14.66,31.35],[16.77,31.35],[16.77,24.83],[14.18,20.58],[14.18,13],
 [18.4,13],[18.4,14.02],[25.58,14.02],[25.58,7.51],[23.12,7.51],[21.04,3.75]]
// The loading-screen diagram shows a deeper notch to the right of blue's cab.
// The arena is NOT centrally symmetric at the two ends.
export const perimeter=[...edge,[20.9,0],[20.9,-4.7],[17,-4.7],[17,-13.5],[18.4,-14.2],
 [18.4,-19.59],[13.4,-19.59],[13.4,-26.4],[9.75,-26.4],[9.75,-29.1],[5.16,-29.1],[5.16,-26.4],
 [4.14,-26.4],[4.14,-34.39],[-3.3,-34.39],[-3.3,-31.32],[-6.59,-31.32],[-6.59,-34.39],
 [-10.71,-34.39],[-10.71,-31.32],[-13,-31.32],[-13,-20.42],[-14.35,-20.42],[-14.35,-15.5],
 [-18.44,-15.5],[-18.44,-16.39],[-24.51,-16.39],[-24.51,-9.6],[-23.46,-9.6],[-22.7,-6.34],[-19.63,-3.52]]
export function inTown(x,z){
 let valid=false
 for(let i=0,j=perimeter.length-1;i<perimeter.length;j=i++){
  const [a,b]=perimeter[i],[c,d]=perimeter[j]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)valid=!valid
 }
 return valid
}
// Spawn and approach coordinates. The outdoor starting positions
// show the main street. Respawns use the two-door vehicle.
export const opening=[[-.15,24.54],[1.83,9.34],[-11.67,15.68],[10.49,18.8],[-2.46,4.49],
 [-.59,16.44],[-1.63,-4.17],[2.33,-1.61],[-11.28,-6.37],[1.83,-8.57]]
// Two staggered files converge on the centre of the arcade. On return,
// the vehicle doorway is much narrower than the five waiting places.
// Each tuple is an offset in the team's forward frame and its sight line.
export const townTeamStarts=[
 [.60,24.18,.015],[1.92,24.78,.335],[-.71,24.78,-.38],[1.29,26.05,.172],[-.12,26.05,-.185]
]
export const townTeamReturns=[
 [0,26.55,.085],[-.66,27.74,-.205],[.38,28.12,.167],[-1.31,29.38,-.268],[-.12,30.01,.018]
]
export const refills=[
 [baseX,baseZ-.1,'heal'],[baseX,baseZ-2.68,'ammo'],
 [-4.28,5.1,'heal'],[-15.35,14.2,'heal'],[10.49,9.93,'heal'],
 [-8.4,12.1,'ammo'],[4.42,12.44,'ammo'],[-10.2,4.8,'heal',2.913]
]
// The short cross street reaches farther east than west on the video radar.
export const endAmmo=[[-19.12,-.86],[19.76,0]]
