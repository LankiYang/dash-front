import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const folder=process.env.DCF_OUTPUT||'.'
const local=(name,hash='')=>pathToFileURL(resolve(folder,name+'.html')).href+'?test'+hash
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-webgl']})
const errors=[]
mkdirSync('qa',{recursive:true})

async function page(width,height,mobile=false){
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,offline:true})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{
  if(msg.type()==='error'||/INVALID_|NaN|No target node/.test(msg.text()))errors.push(msg.text().slice(0,220))
 })
 page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('Unexpected request '+req.url())})
 page.setDefaultTimeout(10000)
 return page
}
async function shot(p,name){
 await p.mouse.move(1,1)
 await p.screenshot({path:'qa/铆叔-'+name+'.jpg',quality:96})
}
async function openStudio(p){
 await p.goto(local('铆叔-动作工坊'))
 await p.waitForFunction(()=>typeof window.studio==='function'&&document.querySelector('#notice').hidden)
}

// Run against the same public controls and rig objects used in the workshop.
function inspectClips(kind){
 const {active}=window.studio(),{root,cast}=active
 const weapon=kind==='tp'?cast.tool:kind==='fp'?cast.gun:cast
 const hand=name=>root.getObjectByName(name)
 const fp=kind==='fp'
 const left=hand(fp?'RivetLeftWrist':'Glove_L'),right=hand(fp?'RivetRightWrist':'Glove_R')
 const A=root.position.clone(),B=A.clone()
 const require=(test,message)=>{if(!test)throw Error(kind+' '+message)}
 const names=[...document.querySelectorAll('#list button')]
 let error=0,samples=0,contacts=0,meshCount=0
 const hold=(bone,grip)=>{
  // The first-person hand origin is the wrist. The third-person glove's
  // local origin is already at the handle centre.
  if(fp)A.set(0,-.022,.097)
  else A.set(0,0,0)
  A.applyMatrix4(bone.matrixWorld);B.setFromMatrixPosition(grip.matrixWorld)
  error=Math.max(error,A.distanceTo(B));contacts++
 }
 root.traverse(o=>{
  if(!o.isMesh)return
  meshCount++
  const {position,normal}=o.geometry.attributes
  require(position.count&&position.array.every(Number.isFinite),o.name+' vertex data')
  if(normal)require(normal.array.every(Number.isFinite),o.name+' normals')
 })
 require(meshCount>0,'mesh missing')
 if(kind==='tp'){
  const suit=hand('Workwear'),portrait=hand('Portrait')
  require(suit?.isSkinnedMesh&&portrait?.skeleton===suit.skeleton,'unexpected body binding')
  const {skinWeight:w,skinIndex:j}=suit.geometry.attributes
  let flexible=0
  for(let i=0;i<w.count;i++){
   require(Math.abs(w.getX(i)+w.getY(i)-1)<1e-5,'skin normalization')
   if(Math.min(w.getX(i),w.getY(i))>.001&&j.getX(i)!==j.getY(i))flexible++
  }
  require(flexible>1000,'garment joint blending')
 }
 const selections=new Set()
 for(const button of names){
  button.click()
  const {clip}=window.studio()
  require(clip.id===button.title&&button.getAttribute('aria-pressed')==='true','clip selection')
  require(document.querySelector('h2').textContent===clip.label&&clip.duration>0,clip.id+' title or duration')
  selections.add(clip.id)
  let origin,motion=false
  for(const u of [0,.025,.11,.15,.19,.245,.33,.49,.63,.66,.76,.865,.95,1]){
   active.sample(clip,clip.duration*u)
   const matrices=[]
   root.traverse(o=>{
    if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(clip.id+' '+u+' '+o.name+' invalid transform')
    if(o.isBone||o===weapon.rotor||o===weapon.drum)matrices.push(...o.matrixWorld.elements)
   })
   if(!origin)origin=matrices
   if(matrices.some((v,i)=>Math.abs(v-origin[i])>1e-5))motion=true
   if(kind!=='gun'){
    hold(right,weapon.rear)
    // The left wrist starts to lift at 3% of the reload and returns by 93%.
    // Only enforce socket contact during the two actual holding intervals.
    if(!['LowDrum','Drum'].includes(clip.id)||u<=.025||u>=.95)hold(left,weapon.front)
    else if(u>=.245&&u<=.66)hold(left,weapon.drumGrip)
   }
   samples++
  }
  if(kind!=='gun'||clip.id!=='Rest')require(motion,clip.id+' motion missing')
 }
 require(error<.0001,'hand contact deviation '+error)
 return {kind,clips:selections.size,samples,contacts,maxError:error}
}
try{
 const p=await page(1440,900)
 await openStudio(p)
 await p.waitForFunction(()=>studio().now>.03)
 await p.click('#pause')
 const frozen=await p.evaluate(()=>studio().now)
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 assert.equal(await p.evaluate(()=>studio().now),frozen)
 await p.selectOption('#speed','.25')
 await p.click('#pause')
 await p.waitForFunction(before=>studio().now!==before,frozen)
 await p.click('#pause')
 await p.selectOption('#speed','1')
 const seek=async n=>p.evaluate(value=>{
  const seek=document.querySelector('#seek');seek.value=value
  seek.dispatchEvent(new Event('input'));studio().render()
 },n)
 for(const [kind,expected,name] of [['tp',33,'全身'],['fp',10,'手臂'],['gun',5,'机枪']]){
  await p.click('#'+kind)
  assert.equal(await p.locator('#list button').count(),expected)
  assert.equal(await p.evaluate(()=>studio().kind),kind)
  if(kind!=='tp'){
   assert(await p.evaluate(()=>studio().clip.id==='Drum'&&Math.abs(studio().now-.678)<1e-7),'shared clip time')
  }
  if(kind==='fp')await p.click('#list [title=Suppress]')
  await seek(125)
  // Keep both arms visible from above on the workshop cover.
  if(kind==='fp')await p.evaluate(()=>{
   const {camera,render}=studio()
   camera.position.set(-1.85,1.39,.37)
   render()
  })
  await shot(p,name)
  if(kind==='tp'){
   const red=await p.evaluate(()=>studio().active.root.uuid)
   await p.click('#team')
   assert.notEqual(await p.evaluate(()=>studio().active.root.uuid),red)
   assert.equal(await p.textContent('#team'),'换红队')
   await p.click('#team')
   assert.equal(await p.evaluate(()=>studio().active.root.uuid),red)
  }
  if(kind!=='gun'){
   await p.click('#skeleton')
   assert(await p.evaluate(()=>studio().helper.visible&&studio().helper.bones.length>0))
   await p.click('#skeleton')
   assert(await p.evaluate(()=>!studio().helper.visible))
  }
  const result=await p.evaluate(inspectClips,kind)
  assert.equal(result.clips,expected)
  console.log('Rivet studio',result)
  await p.click('#list [title="Drum"]')
  await seek(300)
  const time=await p.evaluate(()=>studio().now)
  assert(Math.abs(time-.678)<.00001)
  await p.keyboard.press('ArrowRight')
  assert(Math.abs(await p.evaluate(()=>studio().now)-time-1/60)<1e-7)
  await p.keyboard.press('ArrowLeft')
  assert(Math.abs(await p.evaluate(()=>studio().now)-time)<1e-7)
  if(kind==='fp'){
   await p.click('#eye')
   assert.equal(await p.getAttribute('#eye','aria-pressed'),'true')
   assert(await p.evaluate(()=>{
    const {renderer,render,active}=studio()
    let actual
    const saved=renderer.render
    try{
     renderer.render=function(s,camera){actual=camera;return saved.call(this,s,camera)}
     render()
    }finally{renderer.render=saved}
    return actual===active.cast.optics
   }))
   await p.click('#reset')
   assert.equal(await p.getAttribute('#eye','aria-pressed'),'false')
  }
 }
 assert(await p.evaluate(()=>{const gl=studio().renderer.getContext();return !gl.isContextLost()&&gl.getError()===gl.NO_ERROR}))
 await p.close()
 const phone=await page(390,844,true)
 await openStudio(phone)
 await phone.tap('#pause')
 for(const [width,height] of [[390,844],[320,690],[844,390],[700,360]]){
  await phone.setViewportSize({width,height})
  await phone.waitForFunction(()=>Math.abs(studio().camera.aspect-document.querySelector('#model').clientWidth/document.querySelector('#model').clientHeight)<.001)
  for(const kind of ['gun','fp','tp']){
   await phone.tap('#'+kind)
   assert.equal(await phone.evaluate(()=>studio().kind),kind)
   assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+kind+' '+width)
   if(kind==='fp'){
    await phone.tap('#eye')
    assert.equal(await phone.getAttribute('#eye','aria-pressed'),'true')
    await phone.tap('#reset')
   }
  }
 }
 await phone.close()
 const game=await page(1280,576)
 await game.addInitScript(()=>window.requestAnimationFrame=()=>1)
 await game.goto(local('大冲锋','#rivet'))
 await game.waitForFunction(()=>window.lab&&document.querySelector('#intro').style.display==='none',null,{polling:50})
 await game.evaluate(()=>{
  const {p,ui,go,s,world,render,game}=lab
  if(p.type!==1||s.nextClass!==1)throw Error('Rivet class link')
  const rigs=[]
  world.skybox.parent.traverse(o=>{if(o.name==='Rivet07')rigs.push(o)})
  if(rigs.length<2||rigs.some(o=>!o.getObjectByName('Look')||!o.getObjectByName('muzzle')))throw Error('Missing actor or weapon')
  if(new Set(rigs.map(o=>o.getObjectByName('Glove_L'))).size!==rigs.length)throw Error('Shared arm joints')
  go(false);ui.clean=true
  window.rivetFrames=(n,input={})=>{
   for(let i=0;i<n;i++){
    for(const b of s.fighters.slice(1))b.dead=2
    game.tick(1/90,{forward:0,right:0,...input})
    if(i%3===0||i===n-1)render(1/30)
   }
  }
  window.rivetFrames(22)
 })
 await shot(game,'持枪')
 await game.evaluate(()=>rivetFrames(48,{alt:true}))
 assert(await game.evaluate(()=>lab.p.spin===1&&lab.p.ammo[0]===100))
 await game.evaluate(()=>rivetFrames(2,{alt:true,fire:true}))
 await shot(game,'开火')
 assert.equal(await game.evaluate(()=>lab.p.ammo[0]),99)
 await game.evaluate(()=>{rivetFrames(65);lab.game.reload();rivetFrames(63)})
 assert(await game.evaluate(()=>lab.p.reload>0&&lab.p.ammo[0]===99))
 await shot(game,'换鼓')
 await game.evaluate(()=>rivetFrames(151))
 assert(await game.evaluate(()=>lab.p.reload===0&&lab.p.ammo[0]===100&&lab.p.backup[0]===299))
 // Live shoulder mode uses the same reload time, ammo and sight as the first-person camera.
 await game.keyboard.press('t')
 await game.evaluate(()=>rivetFrames(84,{forward:1}))
 assert(await game.evaluate(()=>lab.ui.shoulder&&lab.s.shoulder))
 await shot(game,'越肩跑动')
 await game.evaluate(()=>rivetFrames(58,{forward:.7,fire:true}))
 assert(await game.evaluate(()=>lab.s.shoulder&&lab.p.ammo[0]<100))
 await shot(game,'越肩射击')
 await game.evaluate(()=>{lab.game.reload();rivetFrames(93)})
 assert(await game.evaluate(()=>{
  const {world,p,s,camera}=lab
  const bodies=[]
  world.skybox.parent.traverse(o=>{if(o.name==='Rivet07'&&o.visible)bodies.push(o)})
  if(bodies.length!==1||p.reload<=0||!s.shoulder)return false
  const root=bodies[0],a=root.position.clone(),b=a.clone()
  root.getObjectByName('Glove_L').getWorldPosition(a)
  root.getObjectByName('drumGrip').getWorldPosition(b)
  return a.distanceTo(b)<.0001&&camera.position.distanceTo(root.position)>2
 }))
 await game.evaluate(()=>{rivetFrames(123);lab.game.equip(1);rivetFrames(33)})
 assert(await game.evaluate(()=>!lab.s.shoulder&&lab.ui.shoulder&&lab.p.ammo[0]===100))
 await game.evaluate(()=>{lab.game.equip(0);rivetFrames(33)})
 assert(await game.evaluate(()=>lab.s.shoulder))
 await game.evaluate(()=>{lab.p.pitch=1.25;lab.render()})
 assert(await game.evaluate(()=>!lab.s.shoulder))
 await game.evaluate(()=>{lab.p.pitch=0;lab.render()})
 assert(await game.evaluate(()=>lab.s.shoulder))
 await game.keyboard.press('t')
 await game.evaluate(()=>lab.render())
 assert(await game.evaluate(()=>!lab.ui.shoulder&&!lab.s.shoulder))
 assert.deepEqual(errors,[])
 console.log('Rivet offline studio, timeline, teams, touch, independent joints, grip, firing and drum swap passed')
}finally{await browser.close()}
