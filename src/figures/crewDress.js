// Sections and trim in millimetres. Width, depth and joint distances come
// from three different patterns, with the same stitch and seam vocabulary.
import {PI,loft,group,sweep,line,mirror,box,ball,cyl,disc,ring,sides} from './sculpt.js'
import {fitted,panel,wrap,stitch,crease} from './tailor.js'
import {beamBox} from '../mesh.js'
const ink=0x101b2b,night=0x19243a,navy=0x233855,denim=0x38526a,steel=0x738ba1,alloy=0xa2bbc2,grey=0x596778,
 leather=0x64382d,hide=0x8e5235,clay=0xae6841,plum=0x352940,onyx=0x181725,coal=0x252434,
 gold=0xe9a537,brass=0xbf722f,yellow=0xffbb2d,fire=0xee5e24,cream=0xffedca,white=0xf0f3e7,ice=0x5de8ea
export const sizes=[
 {hip:982,knee:469,ankle:443,width:87,waist:139,chest:173,neck:661,shoulder:167,arm:289,fore:255,high:467,skin:0xe99d7c},
 {hip:920,knee:435,ankle:432,width:118,waist:220,chest:255,neck:744,shoulder:273,arm:336,fore:308,high:519,skin:0x9c4d32},
 {hip:842,knee:404,ankle:372,width:113,waist:215,chest:234,neck:671,shoulder:230,arm:314,fore:275,high:453,skin:0xd37d4c}
]
export function uniform(team,k){
 return {coat:team?[0x267ebe,0x1766ba,0x1769b4][k]:[0xbd2444,0xca3227,0xcc3c2b][k],
 dark:team?0x173f71:0x832438,lit:team?0x41aeec:0xf75b46,
 trim:[cream,yellow,clay][k],under:[plum,coal,navy][k],shoe:[onyx,ink,leather][k]}
}
// A separate lip on a band keeps its cap normal off the visible cloth.
function band(o,c,[a,b],n,round=1){
 const lip=([y,w,d,z=0])=>[y,w*.95,d*.95,z,0,.82]
 return loft(o,c,[lip(a),a,b,lip(b)],n,round)
}
function rivet(o,x,y,z,r=6){
 disc(o,ink,x,y,z,r+2,5,8);disc(o,gold,x,y,z+3,r,5,8)
}
function cell(o,c,x,y,z,w,h){
 const a=group(o,x,y,z),t=w*.5,d=h*.5
 loft(a,0x2e1d26,[[-d,t*.8,17],[-d+7,t+3,23],[d-5,t+3,23],[d,t*.89,18]],12,.32)
 loft(a,c,[[-d+2,t*.81,17,5],[-d+9,t,21,6],[d-7,t,22,6],[d,t*.85,19,6]],12,.42)
 const front=(x,y,z=0)=>[x,y,27+z-3*x*x/(t*t)]
 const flap=panel(a,hide,front,[[-d*.19,-t*.32,t*.32],[-d*.06,-t*.89,t*.89],[d*.12,-t,t],[d*.79,-t,t],[d*.96,-t*.77,t*.77]],null,6,6)
 for(const u of [.08,.92])stitch(a,clay,v=>flap(u,v),6)
 box(a,leather,0,-2,32,23,55,7,3)
 box(a,clay,0,-4,36,17,50,4)
 rivet(a,0,-6,40)
 return a
}
function sling(o,c,path,d=25,ed=steel){
 sweep(o,c,path.map(v=>[...v,d,9]),8,3)
 for(const k of sides)line(o,ed,path.map(([x,y,z])=>[x+k*d*.76,y,z+5]),2.3,5,3)
}
function belt(o,k,p){
 const w=sizes[k].waist,h=[116,169,179][k]
 loft(o,p.under,[[-98,w*.45,h*.53],[-57,w*.82,h*.86],[-22,w*1.04,h],[0,w*1.07,h],[43,w*.97,h*.89]],22,.79)
 loft(o,ink,[[-1,w+1,h+4],[10,w+7,h+8],[60,w+4,h+8],[79,w-2,h+5]],24,.77)
 band(o,k===2?leather:navy,[[8,w+8,h+9],[64,w+6,h+8]],24,.76)
 for(const y of [13,57])band(o,k===2?clay:denim,[[y,w+10,h+10],[y+4,w+10,h+10]],24,.76)
 const b=group(o,0,38,h+15);b.scale.setScalar(k===0?.85:1)
 box(b,brass,0,0,0,126,67,20,8)
 box(b,ink,0,0,12,109,53,15,6)
 for(const x of sides){
  box(b,steel,38*x,0,21,23,46,7)
  rivet(b,40*x,0,27)
  box(b,p.trim,x*9,0,25,10,26,7).rotation.z=-.43
  const a=mirror(o,x)
  cell(a,leather,w+9,18,7,85,107).rotation.y=PI/2
  if(k!==0)cell(a,leather,w*.72,32,h*.76,85,97).rotation.y=.65
  box(a,ink,w*.56,42,-h*.89,29,82,28,5).rotation.y=.41
 }
}
function marksman(o,p){
 loft(o,plum,[[26,135,112],[76,130,109],[84,121,103],[107,124,104],[113,116,99],[162,113,96],[235,110,92]])
 wrap(o,0x41304b,[[70,131,110],[89,129,109],[102,129,110],[116,126,108],[136,123,106],[156,111,98]],30)
 for(const y of [91,112,127])wrap(o,0x53334b,[[y,130,112,4,4,.76],[y+6,130,112,4,4,1]],28)
 const coat=fitted(o,p.coat,[[135,127,107],[162,124,106],[199,120,101],[245,131,113],[293,145,124,8],[354,163,132,16],[390,167,128,17],[431,171,112,10],[466,178,102],[486,170,92],[510,136,74],[530,92,68]],
  [[186,29,11,8,.59,.85],[205,-32,10,7,-.95,.72],[225,-17,9,4,.72,.65],[258,30,10,6,.77,.54],[262,-30,10,6,-.78,.54],
   [308,-55,10,5,1.23,.51],[321,56,10,5,-1.18,.47],[402,53,10,7,1.16,.53],[408,-43,11,7,-1.24,.54],[458,83,12,7,.73,.51],[461,-84,12,7,-.68,.52],
   [222,-42,10,7,2.8,.72],[297,-18,16,6,2.53,.55],[390,28,14,7,-2.4,.71]],54,42)
 wrap(o,p.dark,[[149,111,94,0,11,.7],[150,128,109,0,12,.83],[155,132,113,0,12],[175,130,109,0,9],[178,121,96,0,8]],30)
 wrap(o,cream,[[153,133,114,0,12],[159,133,114,0,12]],32)
 panel(o,plum,coat,[[155,-8,8],[349,-9,9]],0x815459,4,17)
 for(let j=0;j<20;j++)box(o,j%2?steel:alloy,...coat(j%2?1:-1,173+9*j,9),9,4,6)
 panel(o,plum,coat,[[337,-2,2,9],[409,-34,34,9],[476,-71,71,9]],null,9,16)
 for(const s of sides){
  const a=mirror(o,s),skin=(x,y,h)=>{const v=coat(s*x,y,h);v[0]*=s;return v}
  const piping=panel(a,p.dark,skin,[[159,58,91],[216,54,92],[269,63,94],[324,78,118],[392,101,129],[458,88,136],[494,88,124]],p.lit,6,21)
  stitch(a,cream,u=>piping(.175,u),29,1.45)
  const strap=panel(a,plum,skin,[[160,91,119,10],[256,89,121,10],[354,92,125,11],[464,103,144,13],[505,95,133,8]],0x936680,4,20)
  stitch(a,0xd69277,u=>strap(.79,u),26)
  sling(a,plum,[[121,466,92],[114,499,68],[112,514,18],[114,499,-49],[108,453,-85],[82,348,-109],[83,163,-88]],17,0x946778)
  const b=group(a,...skin(110,337,19));b.rotation.y=.54
  box(b,brass,0,0,0,47,43,15,5);box(b,ink,0,0,7,33,32,11)
  box(b,plum,0,9,11,27,24,9);box(b,gold,0,0,18,35,5,6)
  panel(a,p.dark,skin,[[318,7,9,11],[350,5,36,13],[415,34,86,15],[459,52,100,18],[492,72,98,14]],cream,7,16)
  panel(a,p.coat,skin,[[363,31,35,22],[419,47,90,22],[436,36,90,20],[479,62,91,17]],p.lit,6,10)
  rivet(a,...skin(62,422,27),6)
  for(let j=0;j<3;j++)box(a,alloy,77,282-j*15,-101,53,6,9).rotation.z=.23
 }
 loft(o,0xeb997a,[[475,66,63],[539,56,58],[625,53,52,16],[651,41,39,21]])
 // Three differently biased layers meet at an offset hexagonal clasp.
 wrap(o,0xbab0b2,[[460,94,94,-5,18,.6],[478,111,110,6,20],[514,117,113,8,12],[561,86,79,-3,8],[563,53,53]])
 wrap(o,white,[[518,81,79,-8,28,.65],[524,105,111,-14,19,.77],[547,110,105,-12,7],[564,98,93,-8,3],[572,89,81,-7,-3],[565,53,49,-5,-2,.84]])
 wrap(o,0xf7e4c1,[[494,80,81,10,30,.7],[508,106,123,24,41,.86],[515,111,124,24,33],[532,109,119,29,32],[537,105,113,29,29],[539,95,94,24,23,.72]])
 sweep(o,white,[[-68,482,78,3],[-24,475,119,11],[38,482,126,13],[99,522,81,11],[110,551,22,2]],8,3)
 const clasp=group(o,24,478,137)
 disc(clasp,brass,0,0,0,28,12,6);disc(clasp,gold,0,0,7,24,5,6)
 disc(clasp,plum,0,0,12,21,7,6);disc(clasp,ice,0,0,18,14,6,6)
 box(clasp,white,-4,4,22,9,4,3).rotation.z=.5
 const pack=group(o,12,332,-123)
 pack.rotation.z=-.19
 box(pack,ink,0,0,0,139,251,67,21);box(pack,navy,0,0,-28,127,240,40,16)
 box(pack,p.coat,0,51,-48,120,113,16,7)
 // A range dial above a stitched loop for each long brass round.
 const reticle=group(pack,0,55,-58);reticle.rotation.y=PI
 disc(reticle,night,0,0,0,43,7,28)
 ring(reticle,cream,0,0,5,32,3.7,1,1,28)
 for(let i=0;i<4;i++){
  const mark=group(reticle);mark.rotation.z=i*PI*.5
  box(mark,cream,0,31,6,6,30,5)
  box(mark,alloy,0,14,6,2.8,10,4)
 }
 disc(reticle,ice,0,0,5,6,4,8)
 for(let j=-2;j<=2;j++){
  const x=j*21
  cyl(pack,brass,x,-52,-57,9,71,10)
  cyl(pack,gold,x,-18,-57,9,13,10,6)
  cyl(pack,clay,x,-4,-57,6,16,10,1.4)
  cyl(pack,gold,x,-89,-57,9.4,5,10)
  box(pack,hide,x,-58,-67,20,32,13,4)
 }
 for(const y of [-71,-45])box(pack,leather,0,y,-72,122,5,5)
}
function incinerator(o,p){
 const coat=fitted(o,p.coat,[[30,226,167],[90,228,182],[173,223,185],[215,232,188],[265,237,199],[312,251,205],[363,270,217],[415,291,220],[467,301,210],[510,286,194],[562,253,170],[600,197,125],[628,129,109]],
 [[234,42,14,12,.94,.83],[246,-24,11,8,-.92,.86],[271,26,13,6,-.85,.66],[283,-31,9,8,.85,.59],[326,26,14,9,-1.21,.7],[328,-29,14,8,1.2,.68],
  [442,84,13,10,1.09,.62],[419,-65,15,8,-1.12,.71],[456,-81,11,9,-.81,.5],[495,67,12,6,.72,.49],[212,38,14,8,2.48,.7],[370,-46,16,7,-2.59,.8]],56,42,.86)
 loft(o,coal,[[86,235,188],[100,243,195],[126,247,200],[155,242,199],[163,242,200],[196,242,196],[219,237,195]],26,.82)
 for(const y of [115,184]){
  band(o,yellow,[[y-12,250,204],[y+13,250,204]],26,.82)
  band(o,cream,[[y-4,252,206],[y+3,252,206]],26,.82)
 }
 loft(o,0x954535,[[550,128,102],[625,110,108],[677,95,89,13],[706,74,82,31],[741,59,78,43]])
 wrap(o,coal,[[511,101,110,-12,18],[545,145,169,0,29],[616,141,142,-6,18],[648,133,129,-5,19],[656,96,101,-5,22]],32)
 // Turned fireproof storm collar and high-visibility binding.
 wrap(o,p.dark,[[541,187,184,-8,64,.65],[560,207,194,-8,61],[587,192,188,-6,39],[616,180,177,-6,31],[622,156,156,-5,32],[604,126,116,-5,27,.76]],38)
 wrap(o,p.coat,[[561,210,199,-8,59],[585,197,192,-6,39],[601,192,189,-6,39]],38)
 wrap(o,yellow,[[603,191,188,-6,36],[613,187,184,-7,33]],38)
 wrap(o,cream,[[606,192,189,-6,36],[610,191,188,-6,34]],38)
 panel(o,p.dark,coat,[[205,-31,30],[360,-28,34],[540,-31,38]],p.lit,6,24)
 panel(o,ink,coat,[[214,-9,12,10],[535,-9,12,12]],null,4,25)
 for(let j=0;j<29;j++){
  const y=229+j*10
  box(o,brass,...coat(j%2?3:-2,y,14),14,6,7)
 }
 const flap=panel(o,p.coat,coat,[[202,-34,11,19],[337,-33,19,19],[542,-32,25,21]],p.dark,5,23)
 stitch(o,0xedbe8c,u=>flap(.18,u),27)
 for(let j=0;j<5;j++)rivet(o,...coat(-9,231+j*70,25),8)
 for(const s of sides){
  const a=mirror(o,s),skin=(x,y,h)=>{const v=coat(s*x,y,h);v[0]*=s;return v}
  panel(a,p.dark,skin,[[431,30,60,11],[468,31,173,9],[513,35,210,10],[555,56,204,10],[583,105,155,9]],p.lit,9,16)
  const stripe=panel(a,yellow,skin,[[446,26,28,16],[460,27,82,16],[502,141,218,16],[519,187,218,16],[528,204,206,16]],null,6,12)
  stitch(a,white,u=>stripe(.5,u),11,4)
  const strap=panel(a,night,skin,[[215,130,188,13],[310,148,207,14],[422,163,231,21],[503,164,229,19],[546,155,215,20],[560,151,212,21]],denim,7,19)
  for(const u of [.14,.86])stitch(a,steel,v=>strap(u,v),23,2.5)
  sling(a,night,[[160,91,160],[168,170,163],[176,237,155],[177,290,157]],33,denim)
  sling(a,night,[[193,497,182],[191,531,172],[183,560,148],[178,583,126],[178,598,73],[184,601,-21],[187,554,-107],[178,460,-159],[160,132,-136]],36,denim)
  const f=group(a,...skin(183,323,19));f.rotation.y=.53
  box(f,steel,0,0,0,86,75,26,8);box(f,ink,0,0,16,67,58,12,7)
  for(let j=0;j<2;j++)box(f,brass,0,15-j*28,25,60,14,11)
  for(let i=0;i<3;i++){
   const y=357+i*21
   const z=skin(99,y,4)[2]
   const slot=group(a,99,y,z);slot.rotation.set(0,.18,.105)
   box(slot,p.dark,0,0,0,89,15,10,4);box(slot,p.lit,0,6,6,81,5,4)
  }
 }
 const gauge=group(o,160,463,coat(160,463,32)[2])
 gauge.rotation.y=.51
 gauge.scale.setScalar(.81)
 disc(gauge,night,0,0,0,56,20,24);disc(gauge,brass,0,0,14,49,12,24);disc(gauge,cream,0,0,21,40,7,24)
 for(let j=-4;j<=4;j++){
  const a=group(gauge);a.rotation.z=j*.5
  box(a,j>2?fire:navy,0,31,26,4,11,5)
 }
 box(gauge,ink,0,9,29,5,38,7).rotation.z=-.76;rivet(gauge,0,0,34)
 const frame=group(o,0,322,-211)
 frame.rotation.y=PI
 box(frame,ink,0,0,0,390,439,98,19)
 for(const s of sides){
  const tank=group(frame,s*116,0,83)
  loft(tank,p.coat,[[-259,53,52],[-242,88,88],[-215,99,99],[186,99,99],[218,95,95],[248,73,73],[258,44,44]],25)
  for(const k of [-1,1]){
   cyl(tank,coal,0,k*157,0,102,58,22)
   cyl(tank,yellow,0,k*157,0,105,27,22)
   cyl(tank,steel,0,k*222,0,100,18,22)
   box(tank,navy,0,k*157,104,52,48,17,6)
   rivet(tank,0,k*157,115,8)
  }
  cyl(tank,brass,0,271,0,39,65,10)
  cyl(tank,ink,0,308,0,32,24,12)
  cyl(tank,fire,0,320,0,51,15,12)
  line(tank,leather,[[0,277,0],[37*s,301,-11],[97*s,264,-43],[115*s,197,-59],[109*s,77,-45]],15,8,3)
  // Heat warning enamel follows the cylindrical tank wall.
  const plate=(x,y,z=0)=>[x,y,Math.sqrt(99*99-x*x)+z+1]
  panel(tank,ink,plate,[[-62,-3,3],[-42,-44,44],[41,-45,45],[59,-12,12],[61,-2,2]],yellow,10,14)
  panel(tank,fire,(x,y,z)=>plate(x,y,z+5),[[-41,-2,2],[-30,-21,23],[-6,-29,30],[14,-17,27],[27,-14,15],[44,-20,-18]],null,7,12)
  panel(tank,cream,(x,y,z)=>plate(x,y,z+9),[[-40,-1,2],[-27,-12,12],[-15,-9,12],[8,6,7]],null,5,9)
  for(const y of [-89,85])for(const x of [-22,0,22]){
   const bar=group(tank,...plate(x,y,2))
   bar.rotation.y=x/96;bar.rotation.z=-.43
   box(bar,cream,0,0,0,9,19,4)
  }
 }
 line(frame,ink,[[-101,-264,58],[-191,-306,58],[-235,-323,26],[-283,-296,-16],[-284,-187,-37]],24,9,4)
 box(frame,coal,0,0,115,81,275,55,8)
 for(let i=0;i<5;i++)box(frame,i<4?yellow:navy,0,-85+i*24,144,53,14,7)
 const dial=group(frame,0,89,146);dial.rotation.x=-.2
 disc(dial,night,0,0,0,52,22,24)
 disc(dial,brass,0,0,12,46,12,24)
 disc(dial,cream,0,0,19,39,6,24)
 for(let j=-4;j<=4;j++){
  const tick=group(dial);tick.rotation.z=j*.51
  box(tick,j<-2?fire:night,0,30,23,4,10,4)
 }
 box(dial,fire,8,9,27,6,36,6).rotation.z=-.73
 rivet(dial,0,0,28,5)
}
function builder(o,p){
 const coat=fitted(o,p.coat,[[139,219,191,9],[214,221,186,13],[275,218,176,10],[330,231,166,4],[392,245,155],[444,244,151],[475,226,136],[516,178,112],[546,120,98]],
 [[262,31,13,9,.99,.76],[261,-36,14,9,-.89,.78],[296,-22,9,8,.91,.65],[342,38,12,9,-1.11,.66],[357,-43,10,8,.91,.56],[423,63,12,8,1.08,.7],[422,-64,11,8,-1.11,.71],[295,-53,11,8,2.7,.71],[389,-36,11,7,-2.2,.74]],48,37,.88)
 loft(o,0xb9663e,[[463,98,101],[532,89,102],[591,89,90,14],[676,82,79,26]])

 wrap(o,0xebe1bc,[[460,103,131,0,43,.6],[500,111,133,0,49],[550,112,129,0,17],[568,109,124,0,15],[573,86,97,0,11],[567,71,86,0,4,.8]])
 wrap(o,p.dark,[[467,134,137,0,53],[520,143,149,0,39],[569,132,142,0,39],[572,108,117,0,36,.65]])
 wrap(o,p.coat,[[503,147,153,0,39],[558,139,148,0,37],[565,126,136,0,33]])
 panel(o,p.dark,coat,[[242,-18,18],[453,-19,21]],p.lit)
 for(let j=0;j<4;j++)rivet(o,...coat(-1,286+45*j,9),7)
 const bib=fitted(o,navy,[[48,224,195],[106,229,201,10],[158,232,207,12],[213,234,205,14],[241,229,202,14],[268,227,198,12]],
  [[93,40,10,8,.7,.63],[108,-35,11,6,-.8,.74],[147,-38,9,6,1.03,.61],[154,36,12,8,-1.39,.62],[98,-32,13,7,-2.17,.77]],42,24,.82)
 wrap(o,denim,[[253,232,204,0,0,.76,0,13],[267,231,203,0,0,1,0,12],[273,218,186,0,0,.86,0,12]],30)
 stitch(o,0xdeae7f,u=>bib(372*u-186,247,6),28,2.5)
 for(const s of sides){
  const a=mirror(o,s),skin=(x,y,h)=>{const v=coat(s*x,y,h);v[0]*=s;return v}
  const belt=panel(a,navy,skin,[[246,86,139,37],[299,99,163,18],[370,111,178,11],[443,126,190,12],[510,109,171,12]],denim,6,18)
  for(const u of [.13,.87])stitch(a,0xd9a87e,v=>belt(u,v),22,2)
  sling(a,navy,[[148,442,133],[141,482,123],[145,516,92],[146,533,-19],[141,474,-103],[122,283,-148]],31,denim)
  const clip=group(a,...skin(130,310,25));clip.rotation.y=.41
  box(clip,brass,0,0,0,75,61,22,8);box(clip,ink,0,0,9,57,43,12,4)
  box(clip,navy,0,-13,17,50,36,6);box(clip,gold,0,9,21,59,8,8)
  panel(a,leather,skin,[[219,96,122,43],[245,90,141,45],[303,103,153,30]],clay,5,9)
  rivet(a,...skin(116,239,54),10)
  const collar=panel(a,p.dark,skin,[[393,83,86,11],[457,16,132,19],[490,27,131,34],[511,74,109,30]],p.lit,9,14)
  panel(a,p.coat,skin,[[405,81,84,14],[457,22,128,22],[490,35,128,37],[510,77,106,33]],null,8,11)
  stitch(a,0xe8ab74,v=>collar(.93,v),11,2.3,5)
  rivet(a,...skin(83,431,24),6)
 }
 const pocket=panel(o,0x2c4462,bib,[[137,-20,19,8],[161,-81,83,9],[232,-79,81,20]],denim,9,12)
 for(const u of [.09,.91])stitch(o,0xd69962,v=>pocket(u,v),8,2.5)
 panel(o,denim,bib,[[216,-83,83,24],[236,-83,83,23]],null,9,3)
 for(const j of [-1,1])rivet(o,...bib(j*66,222,31))
 for(const j of [-1,0,1]){
  const x=19*j-19
  cyl(o,j?yellow:fire,x,263,227,8,79+j*19,8);cyl(o,cream,x,308+j*9.5,227,8,15,8,1)
 }
 const back=group(o,0,302,-193)
 back.rotation.y=PI
 box(back,leather,0,0,0,306,378,137,23)
 box(back,night,0,0,57,281,339,68,18)
 box(back,steel,0,0,89,258,313,29,15)
 box(back,ink,0,0,104,238,293,17,10)
 box(back,yellow,0,-28,119,199,109,39,7)
 for(const s of sides){
  const a=mirror(back,s)
  const q=group(a,96,62,125)
  beamBox(q,brass,[0,-24,0],[71,56,0],50,41,8)
  beamBox(q,yellow,[65,66,0],[19,140,0],41,36,6)
  beamBox(q,0x424a5a,[15,130,0],[4,159,0],27,32)
  beamBox(q,0x424a5a,[4,155,0],[-38,175,0],28,24)
  for(const [x,y] of [[70,60],[0,-19]]){
   disc(q,navy,x,y,17,27,28,12);disc(q,alloy,x,y,34,17,16,8)
   rivet(q,x,y,45)
  }
  cyl(a,leather,144,-38,36,38,232,12)
  cyl(a,clay,144,-38,36,39,74,12)
  cyl(a,ink,144,99,36,18,89,9)
  box(a,steel,144,164,36,54,81,57,6)
 }
 // Socket and open jaw on opposite ends of a recessed spanner emblem.
 const emblem=group(back,0,-29,141);emblem.rotation.z=-.98
 box(emblem,night,0,0,0,17,86,7)
 ring(emblem,night,0,-45,0,15,6,1,1,12)
 disc(emblem,brass,0,-45,0,8,6,6)
 for(const s of sides){
  const side=mirror(emblem,s)
  sweep(side,night,[[0,32,0,9,5],[17,39,0,9,5],[21,55,0,7,5],[13,68,0,1,4]],7,4)
  for(const j of [-1,1])rivet(back,s*84,-28+j*39,137,4)
 }
 for(const i of [-1,0,1])box(back,ice,i*54,-117,119,31,10,9)
}
export function dressBody(o,k,p){
 belt(o,k,p)
 ;[marksman,incinerator,builder][k](o,p)
}
// All limb sections share local -Y as their resting axis.
export function thigh(o,s,k,p){
 const len=sizes[k].knee,r=[84,124,114][k],t=r*.78
 const q=mirror(o,s)
 const base=fitted(q,p.under,[[-len-35,t*.42,t*.52],[-len,t*.96,t],[-len+64,t*1.06,t*1.14],[-len+91,t,t*1.09],[-len+116,t*1.13,t*1.19],
  [-222,r*.93,r*1.08],[-152,r*.97,r*1.13],[-112,r,r*1.2],[-39,r,r*1.17],[-6,r*.98,r*1.11],[37,r*.74,r*.89],[73,r*.14,r*.18]],
  [[-79,19,12,7,.53,.7],[-62,-39,14,8,-.3,.61],[-109,-31,9,6,2.9,.74],[-206,42,16,5,-.58,.79],[-len+131,-32,12,7,-.54,.75],
   [-len+114,32,11,6,.58,.85],[-len+90,-15,11,6,1.49,.72],[-len+68,28,15,5,-2.5,.81],[-len+93,-14,10,6,2.57,.95]],28,42,.9)
 const patch=panel(q,k===0?0x492f43:k===1?0x383140:0x2e4464,base,[
  [-len+31,r*.52,r*.6],[-len+108,r*.5,r*.76],[-219,r*.62,r*.85],[-124,r*.59,r*.88],[-40,r*.31,r*.78]],null,4,24)
 stitch(q,k===0?p.coat:k===1?grey:clay,v=>patch(.13,v),34,2.1)
 line(q,k===0?p.coat:denim,Array.from({length:21},(_,i)=>patch(.9,i/20)),3,5)
 crease(q,k===0?plum:k===1?coal:navy,base,[[-51,-135],[-41,-119],[-13,-106],[16,-101],[35,-95]],5,4)
 if(k!==0||s===-1){
  for(const j of [145,254]){
   const w=j>200?r*.972:r*1.042
   band(o,k===2?leather:ink,[[-j-18,w,w*1.21],[-j+18,w+3,w*1.24]],18,.76)
  }
  const bag=group(q,r-1,-210,31)
  bag.rotation.y=1.24
  cell(bag,k===2?clay:navy,0,0,0,k===0?102:145,139)
  if(k===1)for(const j of [-1,1])box(bag,yellow,j*43,24,38,9,54,6)
  if(k===2)for(const j of [-1,1]){
   box(bag,steel,40*j,61,15,14,67,12)
   box(bag,j===-1?fire:navy,40*j,103,17,27,52,25,5)
  }
 }
}
export function shin(o,s,k,p){
 const n=sizes[k].ankle,r=[66,102,94][k],w=[55,85,79][k]
 loft(o,k===2?p.under:p.shoe,[[-n-9,w,w*1.12],[-n+55,w*.9,w],[-n+89,w,w*1.09],[-n+137,w*.94,w*1.16],[-185,r*.95,r*1.07,-7],[-126,r,r*1.13,-12],[-77,r*.94,r,-4],[-7,r*.94,r],[32,r*.74,r*.7]],16,.84,.009)
 const length=[149,180,144][k]
 for(const y of [-length,-length-58]){
  band(o,k===1?yellow:p.shoe,[[y-11,r*1.04,r*1.17,-9],[y+19,r*1.04,r*1.18,-9]],16,.79)
  band(o,k===1?cream:p.coat,[[y,r*1.06,r*1.19,-9],[y+8,r*1.06,r*1.2,-9]],16,.8)
 }
 const pad=group(o,0,-17,r*.8)
 pad.scale.setScalar(k===0?.66:1)
 loft(pad,ink,[[-105,26,16,8],[-83,65,33,6],[-28,86,39],[36,88,46],[70,75,41],[91,44,32]],16,.63)
 loft(pad,k===2?steel:denim,[[-92,28,18,15],[-68,60,34,14],[-24,77,44,13],[35,79,45,14],[65,69,42,12],[84,42,34,10]],16,.65)
 loft(pad,k===0?p.coat:navy,[[-72,25,12,40],[-47,49,17,44],[-20,58,21,46],[37,65,24,46],[65,49,25,42],[71,39,20,34]],14,.7)
 for(const i of sides)rivet(pad,i*56,-47,47)
 for(let j=0;j<3;j++)for(const i of sides){
  const strip=box(pad,k===1?yellow:alloy,i*(21-j*3),32-19*j,70-j*2,43-6*j,7,7)
  strip.rotation.set(0,i*.2,i*.18)
 }
 const guard=mirror(o,s)
 const shield=group(guard,r,-173,2);shield.rotation.y=PI/2
 box(shield,ink,0,0,0,55,91,22,8)
 for(const y of [-25,25])rivet(shield,0,y,16,7)
}
export function boot(o,s,k,p){
 o.scale.x*=[.77,1.14,1.03][k]
 o.scale.z*=[.83,1.12,1.05][k]
 loft(o,ink,[[-100,81,171,65],[-86,94,183,65],[-51,92,181,65]],16,.55)
 band(o,k===1?yellow:grey,[[-73,94,184,65],[-61,95,182,65]],16,.56)
 loft(o,p.shoe,[[-63,91,180,67],[-21,91,175,67],[-6,87,162,54],[11,81,130,30],[42,77,94],[89,77,89],[100,69,80]],18,.65)
 loft(o,k===1?navy:p.shoe,[[-62,92,78,173],[-24,93,77,173],[-6,88,74,170],[4,75,62,164],[7,51,39,149]],16,.69)
 const lace=k===0?0x7d6576:k===1?0xb07b43:0xc58b5d
 for(let j=0;j<4;j++)for(const i of sides){
  const y=15+j*14,z=145-j*17
  const a=group(o,i*54,y,z)
  a.rotation.x=-.87
  rivet(a,0,0,0,7)
  if(j<3)line(o,lace,[[i*54,y,z],[i*22,y+10,z+3],[0,y+14,z-3],[-i*53,y+14,z-17]],5,6,2)
 }
 const panelAt=(x,y,h=1)=>[x,y,248+h-x*x/282]
 panel(o,k===0?plum:k===1?coal:hide,panelAt,[[-59,-78,78],[-41,-77,77],[-22,-61,61]],null,8,4)
 stitch(o,lace,t=>panelAt(128*t-64,-48,7),14,2.3)
 band(o,k===0?p.dark:leather,[[68,90,106],[94,90,106]],16,.8)
 const q=mirror(o,s)
 box(q,brass,83,82,6,13,31,52,4)
 for(let j=0;j<6;j++)box(q,ink,78,-90,179-43*j,21,20,26)
}
// Embroidered shoulder shields. Each insignia is authored as a set of
// satin stitch silhouettes on the convex shoulder, including the border.
function badge(o,s,k,p,r){
 const q=group(o,s*(r+1),-r*.38,r*.26)
 q.rotation.y=s*1.32;q.rotation.z=-s*.08
 q.scale.setScalar([.78,1.14,1][k])
 const convex=(x,y,z=0)=>[x,y,3+z-x*x/184-y*y/337]
 const outline=f=>[[-56,-1,1,0],[-41,-26,26,0],[-24,-39,39,0],[29,-43,43,0],[47,-16,16,0],[49,-1,1,0]].map(row=>row.map(x=>x*f))
 panel(q,p.dark,convex,outline(1.12),null,8,10)
 panel(q,night,(x,y,z)=>convex(x,y,z+3),outline(1),p.trim,8,10)
 if(k===0){
  disc(q,brass,0,4,12,23,6,16);disc(q,night,0,4,17,17,7,16)
  for(const j of sides){
   box(q,cream,j*21,4,20,18,3,3)
   box(q,cream,0,j*20+4,20,3,16,3)
  }
  disc(q,ice,0,4,20,6,5,6)
 }else if(k===1){
  panel(q,fire,(x,y,z)=>convex(x,y,z+3),[[-25,-3,3],[-18,-16,14],[0,-22,21],[10,-18,16],[26,-3,14],[38,1,2]],null,7,10)
  panel(q,yellow,(x,y,z)=>convex(x,y,z+6),[[-22,-3,3],[-11,-12,12],[0,-8,7],[16,-6,-4]],null,5,8)
 }else{
  disc(q,gold,0,4,15,22,5,12)
  for(let i=0;i<8;i++){
   const a=group(q,0,4,0);a.rotation.z=i*PI/4
   box(a,gold,0,22,15,9,8,5)
  }
  disc(q,night,0,4,19,14,6,12);disc(q,alloy,0,4,23,8,4,6)
 }
}
export function arm(o,s,k,p){
 const n=sizes[k].arm,r=[74,118,102][k],w=[52,89,75][k],h=[168,176,159][k],q=mirror(o,s)
 const fabric=k===2?sizes[k].skin:p.coat
 // Upper arm: supported deltoid, tapered biceps, compressing elbow pleats.
 fitted(q,fabric,[[-n-w*.8,5,5,-5],[-n-w*.61,w*.64,w*.69,-5],[-n-7,w*.92,w*.99,-4],[-n+26,w,w*1.09],[-n+48,w*.97,w*1.04],
  [-n+72,w*1.06,w*1.09,4],[-n+98,w*1.06,w*1.17,8],[-176,r*.782,r*.836,3],[-151,r*.746,r*.76],[-110,r*.69,r*.71],[-68,r*.63,r*.67],[-8,r*.5,r*.51]],
 k===2?[[-222,22,27,-5,.76,.61],[-260,-28,28,-6,-.46,.61]]:[
  [-n+16,23,11,6,.86,.72],[-n+33,-19,12,7,-.74,.82],[-n+52,-33,11,6,1.63,.78],
  [-n+78,25,10,6,1.26,.91],[-n+95,35,11,6,-1.17,.71],[-n+102,-26,11,4,2.3,.88]],30,26,.94)
 const at=fitted(q,p.coat,[[-h,r*.86,r*.88],[-h+19,r*.913,r*.955],[-h+45,r*.947,r*.98],[-82,r,r*1.06],
  [-23,r*1.029,r*1.06],[14,r*.965,r*1.03],[r*.47,r*.906,r*.94],[r*.72,r*.76,r*.75,0,-r*.039],[r*.91,r*.49,r*.51,1,-r*.158],[r*1.013,r*.14,r*.28,1,-r*.25],[r*1.04,1,1,1,-r*.29]],
 [[-h+55,26,9,4,.39,.55],[-h+62,-23,9,5,-.81,.53],[-49,38,15,5,-.63,.59],[-27,29,11,5,-.38,.74],[-70,-54,14,7,2.45,.66],[7,28,12,4,.18,.48],
  [-65,39,9,4,2.41,.65]],32,28,.93)
 const seam=panel(q,p.dark,at,[[-h+18,-r*.25,-r*.18],[-86,-r*.17,-r*.089],[-30,-r*.15,-r*.09],[17,-r*.08,r*.01],[r*.68,-r*.028,r*.069]],null,3,13)
 stitch(q,p.lit,v=>seam(.13,v),19,2.2)
 const cap=panel(q,k===0?plum:k===1?night:p.dark,at,[
  [r*.14,-r*.89,-r*.85,8],[r*.45,-r*.82,r*.21,7],[r*.63,-r*.768,r*.55,6],[r*.77,-r*.74,r*.45,7],[r*.938,-r*.49,r*.16,5]],null,9,9)
 line(q,k===0?gold:k===1?yellow:p.lit,Array.from({length:10},(_,i)=>cap(.956,i/9)),3,5)
 stitch(q,k===2?clay:cream,v=>cap(.85,v),9,2.1)
 const crest=group(q,-r*.1,r*.938,0);crest.rotation.z=-.22
 box(crest,k===2?hide:k===0?plum:night,0,0,0,r*1.28,21,r*.86,9)
 for(let j=0;j<2;j++)box(crest,k===2?clay:k===0?cream:yellow,10+14*j,6,0,6,14,r*.81)
 cyl(crest,brass,-r*.31,11,0,11,6,9)
 if(k===2){
  // Two turns of a rolled short sleeve. The top edge rises on the outside.
  wrap(q,p.dark,[[-h-9,r*.81,r*.92,9,6,.68],[-h-13,r*.98,r*1.06,8,7],[-h+4,r*1.013,r*1.076,5,6],[-h+14,r*.96,r*1.023,5,3]],24)
  wrap(q,p.coat,[[-h+3,r*.99,r*1.06,5,6,.62],[-h+9,r*1.07,r*1.138,7,5],[-h+27,r*1.067,r*1.138,10,1],[-h+38,r*1.044,r*1.09,10,1],[-h+40,r*.96,r*1.04,10,1,.67]],26)
  wrap(q,p.lit,[[-h+13,r*1.077,r*1.15,7,5],[-h+17,r*1.078,r*1.15,7,5]],26)
 }else{
  const d=k===1?night:p.dark
  wrap(q,d,[[-h-7,r*.8,r*.84,5,3,.6],[-h-6,r*.97,r*1.037,5,3],[-h+7,r*1.052,r*1.113,5,1],[-h+37,r*1.052,r*1.113,3,3],[-h+45,r*.95,r,3,3]],26)
  wrap(q,k===1?yellow:cream,[[-h+5,r*1.064,r*1.132,5,1],[-h+28,r*1.064,r*1.132,3,2]],26)
  wrap(q,k===1?cream:p.coat,[[-h+11,r*1.079,r*1.144,5,1],[-h+19,r*1.079,r*1.144,4,2]],26)
 }
 badge(o,s,k,p,r)
}
export function sleeve(o,s,k,p){
 const n=sizes[k].fore,r=[62,95,81][k],w=[48,69,58][k],h=[72,53,131][k],q=mirror(o,s)
 const base=k===2?sizes[k].skin:p.coat,c=k===2?leather:k===0?plum:night,t=k===2?clay:k===0?p.coat:yellow
 fitted(q,base,[[-n*.82,w*.79,w],[-n*.67,w,w*1.1,2],[-134,r*.86,r*.96,3],[-86,r*.95,r*1.02,1],[-55,r*.93,r*.96,-2],[-17,r*.87,r*.92], [11,r*.82,r*.76,-3],[r*.49,r*.53,r*.57,-7],[r*.71,4,4,-7]],
  k===2?[[-105,54,18,-5,1.33,.7],[-49,33,22,4,.67,.64],[-91,-51,16,-5,-1.49,.68]]:
  [[-68,-24,11,6,.41,.71],[-52,32,10,7,-1.16,.55],[-43,21,8,5,1.74,.7],[-25,-19,9,4,2.24,.74]],28,21)
 if(k===2){
  wrap(q,p.dark,[[-45,r*.91,r],[-38,r*.98,r*1.038],[-12,r*.947,r*1.027],[-9,r*.82,r*.94]],22)
  wrap(q,p.coat,[[-36,r*.998,r*1.06],[-20,r*.997,r*1.056]],22)

 }
 const cuff=fitted(q,c,[[-n+4,w*.83,w*.9],[-n+22,w*.98,w*1.1],[-n+42,w,w*1.09],[-n+55,w*1.08,w*1.13],[-h-47,r*.975,r*1.029],[-h-26,r*.989,r*1.053],[-h,r,r*1.085]],
  [[-n+29,28,8,5,.7,.8],[-n+44,-15,7,5,-.86,.92],[-n+73,-16,8,4,1.05,.8],[-h-57,-42,10,5,2.2,.96]],26,23,.86)
 const a=panel(q,k===2?hide:navy,cuff,[[-n+35,-w*.33,w*.34],[-n+52,-w*.61,w*.59],[-h-54,-r*.69,r*.6],[-h-32,-r*.68,r*.59]],k===2?clay:denim,6,12)
 stitch(q,k===2?cream:steel,u=>a(.88,u),13,2)
 const patch=group(q,r*.913,-h-68,0)
 patch.rotation.y=PI*.5;patch.rotation.x=-.19
 const leatherwork=(x,y,z)=>[x,y,z+3-x*x/138]
 panel(patch,k===2?hide:denim,leatherwork,[[-48,-10,7],[-27,-34,30],[27,-35,30],[42,-22,18]],k===2?clay:steel,6,8)
 for(let j=-1;j<=1;j++)box(patch,k===2?ink:k===1?yellow:cream,0,17*j,12,36-5*j,6,4).rotation.z=.34
 wrap(q,k===2?hide:ink,[[-h-34,r,r*1.089],[-h-31,r*1.055,r*1.142],[-h+3,r*1.055,r*1.14],[-h+8,r*.903,r*.98]],24)
 wrap(q,t,[[-h-25,r*1.067,r*1.151],[-h-6,r*1.067,r*1.151]],24)
 wrap(q,k===2?brass:cream,[[-h-12,r*1.078,r*1.166],[-h-7,r*1.078,r*1.166]],24)
 band(q,k===2?hide:navy,[[-n+18,w*1.037,w*1.142],[-n+34,w*1.044,w*1.16]],18,.86)
}
export function palm(o,s,k,p){
 const a=mirror(o,s),c=k===2?leather:k===0?0x261c31:night,mid=k===2?hide:k===0?0x48354c:navy,ed=k===2?clay:k===0?0x9b7481:denim
 a.scale.multiplyScalar(k===0?.948:k===1?1.12:1)
 loft(a,c,[[-51,12,19,-18,41],[-43,26,38,-14,35],[-19,33,57,-11,36],[14,34,59,-8,34],[38,26,52,-8,36],[51,17,35,-11,32],[53,11,19,-14,31]],16,.82)
 sweep(a,c,[[20,-15,-62,33,35],[24,-6,-43,48,37],[35,0,-26,43,33]],12,2,[0,1,0])
 // Four flexed fingers. The trigger finger passes through the guard.
 // The smaller ulnar digits shorten toward the heel of the hand.
 for(let i=0;i<4;i++){
  const y=37-i*24,h=i===0&&s===-1?24:0,r=[12.2,13.4,13.1,11.6][i],t=[43,45,42,38][i]+h
  const path=[[50,y,-13,r*1.2],[51,y,7,r*1.1],[46,y,t-11,r],[33,y,t+2,r*1.05],[11,y-1,t+4,r*.94],[-7,y-1,t-1,r*.89],[-18+i*2,y+1,t-10,r*.86],[-18+i*2,y+1,t-19,r*.66]]
  sweep(a,c,path,9,2,[0,1,0])
  sweep(a,mid,[[53,y,3,r*.88],[54,y,t-15,r*.9],[44,y,t,r*.79],[32,y,t+5,r*.72]],8,2,[0,1,0])
  sweep(a,ed,[[58,y,t-21,1],[57,y+3,t-11,2.7],[48,y+5,t-2,2],[39,y+6,t+4,.5]],5,2)
  sweep(a,mid,[[21,y,t+7,r*.74],[12,y-1,t+9,r*.69],[3,y-1,t+7,r*.61]],8,1,[0,1,0])
 }
 const pad=group(a,66,0,-11);pad.rotation.y=PI/2
 const surface=(x,y,z=0)=>[x,y,z+2-x*x/150-y*y/227]
 panel(pad,mid,surface,[[-41,-10,13],[-27,-22,32],[13,-28,32],[34,-21,18],[41,-4,3]],ed,6,10)
 for(let j=-1;j<=1;j++)box(pad,k===1?yellow:k===2?brass:p.coat,-1,12*j,10,23-3*j,5,4).rotation.z=-.37
 sweep(a,c,[[21,1,-48,24],[-18,12,-48,23],[-36,25,-35,19],[-45,32,-12,16],[-45,31,6,15],[-38,22,21,12],[-31,16,22,7]],10,2)
 sweep(a,mid,[[-22,26,-56,10],[-39,32,-39,13],[-48,38,-15,9],[-48,36,-4,4]],8,2)
}
