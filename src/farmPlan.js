// Scene X and Z are reversed to match map_image.dds. The Level02 gate and
// radar anchors locate the two trucks. Their floors are 0.681 m above grade.
export const farmBases=[
 {x:-10.236,z:42.3,y:.681,doors:[-5.139,-15.332],threshold:39.963},
 {x:10.227,z:-42.3,y:.681,doors:[5.122,15.316],threshold:-39.963}
]
export const farmZone={x:0,y:.068,z:0,r:3.7}
// Pickups are placed for this match on the truck floors, beside the tracks,
// under the outer barns and along the open approaches to the point.
export const farmRefills=[
 [-10.236,44.35,'heal',.681],[10.227,-44.35,'heal',.681],
 [-10.236,42.42,'ammo',.681],[10.227,-42.42,'ammo',.681],
 [-17,-7.7,'heal',.757],[17,7.7,'heal',.763],
 [-20,1,'ammo',.041],[20,-1,'ammo',.047],
 [-5,21,'ammo',0],[5,-21,'ammo',0],
 [-16,18,'heal',0],[16,-18,'heal',0]
]

// Each vehicle has two side doors on the same transverse corridor. The
// rearmost bay is narrower. Keep the roof outside the protected volume.
export function insideFarmBase(x,y,z,team){
 const base=farmBases[team],forward=z*(team?-1:1)
 return y<4.22&&forward>37.2&&forward<47.65&&Math.abs(x-base.x)<(forward>45.45?2.82:5.45)
}
