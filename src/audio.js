import shot from '../art/shot.wav'
import latch from '../art/latch.wav'
import step from '../art/step.wav'
import tap from '../art/impact/tap.wav'
import ping from '../art/impact/ping.wav'
import medal from '../art/impact/medal.wav'
import double from '../art/impact/double.wav'
import toggle from '../art/impact/switch.wav'
import carbine from '../art/impact/carbine.wav'
import longshot from '../art/impact/longshot.wav'
import piston from '../art/impact/piston.wav'
import action from '../art/impact/action.wav'
import windup from '../art/impact/windup.wav'
const samples={shot,latch,step,tap,ping,medal,double,toggle,carbine,longshot,piston,action,windup}
const buf={},active=new Set(),last=new Map(),minGap={hit:.064,head:.066,hurt:.08,ricochet:.11,spin:.46,chop:.11,ui:.06}
let ctx,game,confirm,master,score,track,volume=.75,musicLevel=.45,lobby=false,visible=true
let song=null,revision=0,release,offset=0,startedAt=0,seed=1813,latestPrize=null
const between=(x,a,b)=>Math.max(a,Math.min(b,x))
function random(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
function fade(param,target,time){
 const t=ctx.currentTime
 if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t)
 else{param.cancelScheduledValues(t);param.setValueAtTime(param.value,t)}
 param.linearRampToValueAtTime(target,t+time)
}
function decode(src){
 const raw=atob(src.slice(src.indexOf(',')+1)),data=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i)
 return ctx.decodeAudioData(data.buffer)
}
export function stopSong(){
 revision++;clearTimeout(release)
 if(track){track.stop();track.disconnect();track=null}
 if(score){score.gain.cancelScheduledValues(ctx.currentTime);score.gain.value=0}
 delete buf.music;song=null;offset=0
}
export async function useSong(bytes,onFailure,requireReady=false){
 if(!ctx){
  if(requireReady)throw Error('audio')
  song={bytes,onFailure}
  return true
 }
 const id=++revision
 const audio=await ctx.decodeAudioData(bytes.slice(0))
 if(id!==revision)return false
 stopSong();buf.music=audio;scoreScene()
 return true
}
export function unlock(){
 if(ctx){if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});return}
 try{
  ctx=new AudioContext({latencyHint:'interactive'})
  master=ctx.createGain();game=ctx.createGain();confirm=ctx.createGain();score=ctx.createGain()
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-9;limiter.knee.value=9;limiter.ratio.value=8
  limiter.attack.value=.003;limiter.release.value=.145
  game.connect(master);confirm.connect(master);master.connect(limiter)
  score.connect(limiter);limiter.connect(ctx.destination)
  master.gain.value=visible?volume:0;score.gain.value=0
  for(const [key,src] of Object.entries(samples))decode(src).then(sound=>buf[key]=sound).catch(()=>{})
  const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=random()*2-1
  buf.noise=noise
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  if(song){const item=song;song=null;useSong(item.bytes).catch(()=>item.onFailure?.())}
  scoreScene()
 }catch{ctx=null}
}
function scoreScene(){
 if(!ctx||!score)return
 clearTimeout(release)
 if(visible&&lobby&&musicLevel>0){
  if(!buf.music)return
  if(!track){
   track=ctx.createBufferSource();track.buffer=buf.music;track.loop=true
   track.loopEnd=buf.music.duration
   track.connect(score);startedAt=ctx.currentTime
   track.start(startedAt,offset)
  }
  fade(score.gain,musicLevel*.93,.38)
 }else if(track){
  fade(score.gain,0,visible?.23:.05)
  if(ctx.startRendering)return
  release=setTimeout(()=>{
   if(!track||visible&&lobby&&musicLevel>0)return
   offset=(offset+ctx.currentTime-startedAt)/track.loopEnd
   offset=(offset-Math.floor(offset))*track.loopEnd
   track.stop();track.disconnect();track=null
  },visible?270:80)
 }
}
export function soundLevel(fx,mix){
 volume=between(fx,0,1);musicLevel=between(mix,0,1)
 if(ctx&&master)fade(master.gain,visible?volume:0,.035)
 scoreScene()
}
export function soundScene(ready,shown=!document.hidden){
 if(ready===lobby&&shown===visible)return
 lobby=ready;visible=shown
 if(master)fade(master.gain,visible?volume:0,.03)
 scoreScene()
}
export function soundState(){
 return {ready:ctx?.state==='running',loaded:!!buf.music,playing:!!track&&lobby&&visible&&musicLevel>0,
  channels:Object.keys(buf).length,voices:active.size,volume,musicLevel,scoreGain:score?.gain.value||0}
}
export function sfx(name,gain=1,pan=0,award){
 if(!ctx||!master||!visible||volume<=0||gain<.015)return
 const now=ctx.currentTime,prior=last.get(name)??-10
 if(now-prior<(minGap[name]??0))return
 const hit=name==='hit'||name==='head',prize=name==='kill'
 if(hit&&now-(last.get('kill')??-10)<.105)return
 const feedback=hit||prize||name==='win'||name==='heal'
 if(!ctx.startRendering&&active.size>76&&!feedback&&gain<.8)return
 last.set(name,now)
 let bus=feedback?confirm:game
 if(prize){
  // Supersede a just-scheduled medal for simultaneous splash victims.
  if(latestPrize&&now-prior<.20)fade(latestPrize.gain,0,.012)
  bus=latestPrize=ctx.createGain();bus.connect(confirm)
  const f=game.gain
  f.cancelScheduledValues(now);f.setValueAtTime(f.value,now);f.linearRampToValueAtTime(.54,now+.018)
  f.setValueAtTime(.54,now+.112);f.linearRampToValueAtTime(1,now+.34)
 }
 function play(type,pitch,hz,duration,amp,delay=0,cut=0){
  const sample=buf[type],at=now+delay
  if(!sample&&!['sine','triangle','square'].includes(type))return
  const node=sample?ctx.createBufferSource():ctx.createOscillator(),out=ctx.createGain()
  const dest=pan&&ctx.createStereoPanner?ctx.createStereoPanner():null
  if(dest){dest.pan.value=between(pan,-1,1);out.connect(dest);dest.connect(bus)}
  else out.connect(bus)
  const end=at+duration
  if(sample){node.buffer=sample;node.playbackRate.value=pitch}
  else{node.type=type;node.frequency.setValueAtTime(pitch,at);node.frequency.exponentialRampToValueAtTime(hz,end)}
  if(type==='noise'){
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=hz
   node.connect(filter);filter.connect(out)
  }else node.connect(out)
  const level=Math.max(.00015,amp*gain)
  out.gain.setValueAtTime(level,at)
  if(sample&&type!=='noise')out.gain.setValueAtTime(level,at+duration*.72)
  out.gain.exponentialRampToValueAtTime(.0001,end)
  active.add(node);node.onended=()=>{active.delete(node);node.disconnect();out.disconnect();dest?.disconnect()}
  if(sample)node.start(at,cut);else node.start(at)
  node.stop(end+.003)
 }
 const pitch=.968+random()*.064
 const sample=(key,level,rate=1,dur=.6,delay=0,cut=0)=>play(key,rate,0,dur,level,delay,cut)
 const noise=(hz,dur,amp,delay=0)=>play('noise',pitch,hz,dur,amp,delay)
 const thump=(hz,dur,amp,delay=0)=>play('sine',hz,42,dur,amp,delay)
 switch(name){
  case 'ui':sample('toggle',.47,1.18,.13);break
  case 'shot':sample('shot',.98,pitch,.57);noise(1400,.33,.65);thump(133,.43,.59);break
  case 'boom':noise(980,.95,1);play('triangle',118,25,.79,.64);thump(74,.84,.56,.022);noise(3900,.2,.22,.06);break
  case 'step':sample('step',.68,pitch,.25);noise(570,.14,.19);break
  case 'click':sample('latch',.49,pitch,.29);sample('action',.42,pitch,.23);break
  case 'pistol':sample('carbine',.6,pitch*1.38,.18);noise(5700,.084,.36);thump(225,.105,.32);sample('action',.28,1.49,.13,.03);break
  case 'rifle':sample('carbine',.78,pitch*1.04,.25);noise(4100,.113,.4);thump(167,.16,.38);break
  case 'spas':sample('longshot',.84,.8*pitch,.64);sample('carbine',.36,.84,.3,.014);thump(149,.32,.51);sample('action',.85,.85,.46,.215);break
  case 'sniper':sample('longshot',1.08,1.08,.98);noise(5100,.15,.59);thump(171,.32,.53);sample('action',.69,1.01,.42,.255);break
  case 'rotary':sample('carbine',.82,.78*pitch,.117);thump(158,.128,.43);noise(2800,.102,.44);break
  case 'spin':sample('windup',.67,1.31,.565);sample('latch',.51);break
  case 'rivet':sample('piston',.91,1.1*pitch,.293);thump(248,.14,.35);break
  case 'bow':sample('piston',.56,.87,.26);play('triangle',358,116,.149,.21);noise(1780,.28,.34);break
  case 'air':noise(970,.51,1);thump(114,.37,.62);break
  case 'flame':noise(890,.27,.9);noise(2980,.195,.36);thump(88,.15,.24);break
  case 'axe':noise(1180,.334,.77);break
  case 'chop':sample('tap',.81,.62,.31);thump(105,.28,.46);break
  case 'hurt':thump(186,.21,.48);noise(535,.32,.62);sample('tap',.44,.82,.17);break
  case 'ricochet':sample('ping',.39,pitch*1.28,.12,.022);noise(5300,.054,.24);break
  case 'hit':sample('tap',.92,1.29*pitch,.115);thump(260,.087,.39);noise(3800,.07,.23);break
  case 'head':sample('ping',.84,1.08*pitch,.22);sample('tap',.71,1.06,.13);thump(245,.135,.37);break
  case 'kill':{
   const chain=award?.chain||1,head=award?.head,rate=1+Math.min(4,chain-1)*.073
   sample(chain>1?'double':'medal',1,rate,.64)
   sample(head?'ping':'tap',head?.76:.88,head?.99:1.26,.166)
   thump(142,.24,.46)
   if(chain>=3)sample('ping',.56,1.45,.18,.195)
   if(chain>=4)sample('ping',.53,1.66,.15,.318)
   break
  }
  case 'heal':case 'win':
   for(const [i,f] of (name==='heal'?[550,823]:[330,494,659,880,988,1318]).entries())play('triangle',f,f*1.009,.452,.23,.078*i)
 }
}
