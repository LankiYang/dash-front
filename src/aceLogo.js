// Original lettering. The emblems, bowls and terminals are individual pen
// outlines, all in the same 1080 × 410.4 design space.
const ink='#162039',paper='#fff3ce',gold='#ffc43b',red='#e7472e',blue='#26abd6'
const big=`
 M 124 17 L 196 12 Q 192 30 185 68 L 283 61 L 269 119
 L 208 121 Q 224 169 278 203 L 262 211 L 278 222 L 235 270
 Q 183 243 154 185 Q 122 249 18 279 L -6 232 L 31 217
 L 18 214 Q 87 182 104 129 L 1 134 L 12 107 L -9 106
 L 7 76 L 116 71 Z`
const ice=`
 M 286 53 L 309 16 Q 348 31 366 55 L 338 106 L 329 88 L 326 97 Z
 M 268 190 Q 298 178 334 134 L 356 172 Q 335 216 300 262 L 271 233 L 279 214 Z`
const middle=`
 M 427 14 L 487 12 L 484 64 L 560 55 L 550 213 L 504 216 L 504 204 L 481 206
 L 482 267 L 451 280 L 454 270 L 423 277 L 424 207
 L 402 208 L 401 221 L 355 222 L 363 66 L 427 65 Z
 M 400 112 L 398 165 L 429 164 L 430 111 Z
 M 480 110 L 478 162 L 511 160 L 513 109 Z`
const metal=`
 M 614 18 L 668 23 L 661 43 L 724 41 L 713 85 L 636 86 L 623 104
 L 707 101 L 702 138 L 675 139 L 674 159 L 720 155 L 716 196
 L 672 198 L 670 219 L 715 207 L 708 246 L 609 282 L 612 265 L 601 269
 L 615 241 L 620 201 L 567 204 L 574 163 L 622 161 L 623 141
 L 586 144 L 589 127 L 577 133 L 556 92 Q 594 62 614 18 Z`
const summit=`
 M 782 10 L 839 15 L 831 32 L 941 29 L 931 61 L 882 99
 Q 911 109 965 110 L 940 151 Q 889 146 843 123 Q 796 147 738 157
 L 717 121 L 798 100 L 777 82 L 749 105 L 715 78 Q 762 48 782 10 Z
 M 806 62 L 841 85 L 876 59 Z`
const spear=`
 M 819 143 L 876 141 L 874 159 L 942 155 L 937 183 L 873 186
 L 872 200 L 944 196 L 941 221 L 871 225 L 870 240 L 970 234
 L 958 266 L 871 270 L 869 286 L 838 303 L 839 293 L 811 300 L 814 272
 L 714 276 L 723 246 L 815 242 L 815 228 L 735 232 L 738 206
 L 817 202 L 818 188 L 743 191 L 749 164 L 818 161 Z`
const flash=`
 M 871 34 L 912 19 L 926 -7 L 930 16 L 969 20 L 933 32 L 919 69 L 912 39 Z`
const ribbons=`
 M -43 149 L 85 152 L 68 170 L -29 171 Z
 M -28 179 L 55 177 L 29 194 L -11 194 Z
 M 273 118 L 317 117 L 304 133 L 267 135 Z`
// Fine edge cuts on each stroke. The vitreous top and warm bevel share
// a common light direction; the chamfers follow the pen rather than the box.
const letters=[big,ice,middle,metal,summit,spear]
const highlights=[
 `M124 17 L196 12 L172 22 L136 25 L128 60 L115 71Z
 M5 76 L116 71 L102 82 L13 86 L-4 99Z M185 68 L283 61 L256 73 L207 77 Z
 M-6 232 Q75 202 92 163 Q80 200 4 243Z M208 127 Q231 182 277 203 L257 201 Q222 171 208 127Z`,
 `M286 53 L309 16 Q337 23 366 56 L333 40 L310 30 L294 60Z
 M268 190 Q297 178 334 134 L329 154 L275 205 Z`,
 `M427 14 L487 12 L440 24 L432 55 L423 62 Z
 M363 66 L427 65 L417 74 L372 77 L363 128 L356 144Z M484 64 L560 55 L542 68 L490 73 Z
 M398 165 L429 164 L420 174 L390 175Z M478 162 L511 160 L501 171 L472 173Z`,
 `M614 18 L668 23 L622 30 Q606 73 562 102 L553 93Z
 M658 43 L724 41 L706 52 L653 56Z
 M623 104 L707 101 L696 110 L611 116Z
 M574 163 L622 161 L612 168 L571 174Z M674 159 L720 155 L709 166 L673 168 Z`,
 `M715 78 Q762 48 782 10 L839 15 L788 23 Q763 63 727 87 Z M831 32 L918 29 L903 39 L825 42 Z
 M717 121 L798 100 L787 110 L722 130Z M883 99 L965 110 L942 117Z`,
 `M819 143 L876 141 L850 150 L817 154Z M749 164 L818 161 L811 168 L746 172Z
 M874 159 L942 155 L930 163 L873 166Z M738 206 L817 202 L804 210 L737 212Z
 M872 200 L944 196 L931 203 L871 206Z
 M723 246 L815 242 L805 250 L719 254Z M870 240 L970 234 L956 242 L868 248 Z`]
const bevels=[
 `M196 10 L185 68 L171 70Z M283 61 L269 119 L208 121 L196 110 L256 107 Z
 M-2 133 L105 128 L115 116 L22 123 Z
 M14 273 Q96 228 145 175 L154 185 Q111 266 17 283Z
 M154 185 L151 153 Q183 218 229 245 L278 222 L236 274 Q176 241 154 185 Z`,
 `M292 64 L324 85 L332 79 L340 88 L366 56 L343 114 Z
 M269 227 L299 243 L357 171 L350 232 L304 269 Z`,
 `M487 12 L484 64 L473 66 Z M560 55 L550 214 L504 218 L504 204 L537 201 Z
 M400 112 L398 165 L389 174 L390 101 L430 101 L430 111 Z
 M480 110 L478 162 L471 171 L471 101 L513 99 L513 109 Z
 M356 211 L399 206 L401 222 L354 224 Z M424 262 L467 244 L469 202 L483 198 L482 267 L420 283Z`,
 `M724 41 L713 85 L636 86 L649 74 L704 74 Z
 M707 101 L702 138 L587 144 L598 132 L694 127Z
 M720 155 L716 196 L566 205 L580 192 L706 185Z
 M616 258 L713 222 L708 246 L605 286 Z`,
 `M821 60 L853 44 L901 45 L870 64 Z M940 29 L933 64 L885 98 L866 94Z
 M738 157 L724 141 L843 110 Q904 134 962 114 L940 151 Q881 148 844 123Z`,
 `M740 185 L933 173 L943 155 L938 184 L741 193Z M731 224 L935 211 L944 196 L941 222 L732 233Z
 M710 265 L950 250 L970 234 L962 265 L870 270 L868 290 L811 302 L813 284 L857 270 L714 277Z`]
let art
function build(){
 const path=d=>new Path2D(d)
 return {glyphs:letters.map((d,i)=>({body:path(d),gloss:path(highlights[i]),bevel:path(bevels[i])})),
  burst:path(flash),ribbons:path(ribbons),
  speed:path('M-42 149 L83 152 L-32 158Z M -28 179 L 55 177 L -24 185Z M272 118 L318 116 L270 124Z'),
  glint:path('M 109 44 L 123 40 L 131 21 L 131 39 L 149 43 L 130 47 L 123 67 L 123 48 Z M 496 211 L 511 210 L 520 195 L 519 209 L 535 214 L 517 215 L 510 230 L 510 216 Z'),
  pearl:path('M -50 -90 H 1060 V 101 Q 801 149 594 117 T 206 134 Q 47 166 -50 150 Z'),
  shimmer:path('M -50 140 Q 51 167 206 130 T594 113 Q 815 146 1060 96 V 113 Q823 163 594 125 T 206 138 Q40 181 -50 164 Z'),
  spark:path('M 909 22 L 926 -7 L 922 24 L 969 20 L 923 29 L 919 69 L 915 29 L 871 34 Z')}
}
function paint(c){
 const {glyphs,burst,ribbons,pearl,shimmer,spark,speed,glint}=art??=build()
 c.transform(.975,-.044,-.16,.961,102,79)
 c.lineJoin='round';c.lineCap='round'
 function layer(path,color,width=0,x=0,y=0){
  c.save()
  c.translate(x,y)
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(path)}
  c.fillStyle=color;c.fill(path,'evenodd')
  c.restore()
 }
 const gradient=(a,b,stops)=>{
  const g=c.createLinearGradient(0,a,0,b)
  for(const [t,color] of stops)g.addColorStop(t,color)
  return g
 }
 const shapes=[ribbons,...glyphs.map(g=>g.body),burst]
 for(const [color,r] of [[paper,48],[ink,38]]){
  for(const path of shapes){
   layer(path,color,r,-3,19)
   layer(path,color,r)
  }
 }
 for(const [color,r,y] of [['#98223b',20,17],[red,19,13],['#ff7352',14,9]]){
  for(const {body} of glyphs)layer(body,color,r,-2,y)
 }
 layer(ribbons,ink,8)
 layer(ribbons,blue)
 layer(speed,'#89efff')
 const fill=gradient(103,276,[[0,'#ffdf5b'],[.48,gold],[1,'#ff841c']])
 const snow=gradient(25,157,[[0,'#fffef9'],[.47,'#fff6d9'],[1,'#ffe0a3']])
 const depth=gradient(40,233,[[0,'#fed57a'],[.48,'#ffb62f'],[1,'#f36b1a']])
 c.lineJoin='miter'
 c.miterLimit=2
 for(const i of [0,3,2,1,5,4]){
  const {body,bevel,gloss}=glyphs[i]
  layer(body,ink,17)
  c.save()
  c.clip(body,'evenodd')
  layer(body,fill)
  layer(pearl,snow)
  layer(shimmer,'#fff5b7')
  layer(bevel,depth)
  // Sparse, graduated screen-print dots where the orange meets the bevel.
  c.fillStyle='rgba(174,51,16,.115)'
  c.beginPath()
  const limits=[[0,278],[258,367],[356,560],[556,724],[714,970],[714,970]][i]
  for(let row=0;row<8;row++){
   const r=.86+row*.28
   for(let x=limits[0]+(row&1)*5;x<limits[1];x+=10){
    const y=209+row*9+Math.sin(x*.015)*15
    c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)
   }
  }
  c.fill()
  layer(gloss,'#ffffffd6')
  c.restore()
 }
 layer(burst,ink,13)
 layer(burst,gold)
 layer(spark,'#fff9cf')
 layer(glint,'#fffefb')
}
// Use a small number of resolution levels so animated menu placement and
// window resizing do not rebuild the multi-pass edges every frame.
const tiles=new Map()
export function drawLogo(c,x,y,w){
 if(!(w>0))return
 const m=c.getTransform(),px=w*Math.hypot(m.a,m.b)
 let size=270
 while(size<px*1.36&&size<2160)size*=2
 if(!tiles.has(size)){
  const tile=document.createElement('canvas')
  tile.width=size;tile.height=Math.ceil(size*.38)
  const ctx=tile.getContext('2d')
  ctx.scale(size/1080,size/1080)
  paint(ctx)
  tiles.set(size,tile)
 }
 c.save()
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='high'
 c.drawImage(tiles.get(size),0,0,size,size*.38,x,y,w,w*.38)
 c.restore()
}
