// Four steady HUD samples from the supplied 1280x720 video, crop (552,414),
// 35.0 / 48.2 / 105.5 / 106.4 s. Clip each cell when drawn so the sampled
// walls and hands never become a rectangular background in the new scene.
import texture from '../art/impact/streak.png'
import {digits} from './aceMarks.js'
import {step} from './easing.js'
const sheet=new Image();sheet.src=texture
const rim='M62 14L79 31L83 30L89 36L96 36Q100 30 112 34Q120 35 124 43L144 37L140 51L137 55L133 64Q142 82 137 96L140 101L139 104L159 128L134 124L130 129L135 139L131 141L125 140L122 138L117 140L113 137L116 130L115 127Q104 132 98 131L94 135L70 163L67 129L65 125Q51 119 45 105L40 103L37 100L13 90L37 76L37 74L43 71Q46 55 59 46L59 41L61 39Z'
const numbers=[
 'M140 44L155 37L162 38L162 68L145 68L144 54L140 53Z',
 'M136 39Q153 33 160 40Q168 48 157 58L162 59L160 67H139L142 57L147 50L136 50Z',
 'M136 39Q151 34 159 42Q164 47 159 53Q166 60 156 66Q149 70 139 66L140 57L146 58L141 51L136 51Z',
 'M142 38L157 37L158 53L162 53L162 63L158 63L157 67L143 67L143 64L132 63L132 56Z'
].map(d=>new Path2D(d))
const face=new Path2D(rim)
const stroke='#201626'
export function sampledMark(c,s,w,h,scope,mobile){
 const event=s.award
 if(!event||!s.kill||!sheet.naturalWidth)return
 const n=Math.max(1,event.streak),cell=Math.min(3,n-1)
 const t=1.31-s.kill,fade=1-step(t,.872,1.018)
 if(fade<=0)return
 const pop=t<.067?1.56-.95*step(t,0,.067):.61+.39*step(t,.067,.168)
 const scale=(scope?.64:mobile?.789:.87)*pop
 c.save()
 c.translate(w*.5,h*.5+Math.min(scope?198:159,h*(scope?.314:.196)))
 c.scale(scale,scale);c.translate(-90,-83)
 c.globalAlpha*=fade;c.lineJoin='round'
 c.imageSmoothingQuality='high'
 // Trails follow the casing instead of sampling its transparent motion blur.
 const trail=c.createLinearGradient(112,48,125,19);trail.addColorStop(0,'#ff8438e6');trail.addColorStop(1,'#ffc86400')
 c.strokeStyle=trail;c.lineWidth=2
 for(let i=0;i<5;i++){c.beginPath();c.moveTo(97+i*5.3,43+i);c.lineTo(109+i*5.3,18+i);c.stroke()}
 const sprite=mask=>{
  c.save();c.strokeStyle=stroke;c.lineWidth=2.9;c.stroke(mask);c.clip(mask)
  c.drawImage(sheet,cell*178,0,178,170,0,0,178,170);c.restore()
 }
 sprite(face)
 if(n<=4)sprite(numbers[cell])
 else digits(c,n,151,54,32,'#ffdd55','center',stroke,4)
 if(t>.059){
  digits(c,'+'+100*event.count,155,87,18,'#fff7db','left',stroke,2.4)
  const msg=[event.head?'爆头':'',event.revenge?'复仇':'',event.chain>1?event.chain+' 连杀':''].filter(Boolean).join(' · ')
  if(msg){
   c.font='900 17px "PingFang SC","Microsoft YaHei",sans-serif';c.textAlign='left';c.textBaseline='middle'
   c.strokeStyle=stroke;c.lineWidth=3.5;c.strokeText(msg,161,110)
   c.fillStyle='#ffdc69';c.fillText(msg,161,110)
  }
 }
 c.restore()
}
