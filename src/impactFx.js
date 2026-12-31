import {T,canvas,v,tau,rng,clamp} from './mesh.js'

// One atlas for the physical debris and the hand-drawn accents. The centre of
// each hit symbol stays open after the first flash so the target remains visible.
const SPARK=0,SLASH=1,CHIP=2,STAR=3,BODY=4,HEAD=5,RING=6,SHOCK=7,
 FIRE=8,DUST=9,GLOW=10,SMOKE=11
let atlas
function artwork(){
 return canvas(1024,768,c=>{
  function tile(i,draw){
   c.save();c.translate(128+(i%4)*256,128+Math.floor(i/4)*256);draw();c.restore()
  }
  function poly(color,...points){
   c.fillStyle=color;c.beginPath()
   for(const [x,y] of points)c.lineTo(x,y)
   c.closePath();c.fill()
  }
  function haze(x,y,r,a,b){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,a);g.addColorStop(.45,b);g.addColorStop(1,b.slice(0,7)+'00')
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  for(const i of [SPARK,SLASH])tile(i,()=>{
   const hot=i===SPARK
   c.save();c.scale(.93,.72)
   haze(35,0,86,hot?'#ffbd33':'#bafaff',hot?'#ff8d1855':'#4cdeff55');c.restore()
   poly(hot?'#ff8623':'#4bb9ea',[-120,2],[56,-34],[121,-5],[77,29])
   poly(hot?'#ffe46b':'#b8f6ff',[-104,1],[66,-25],[118,-5],[78,19])
   poly('#fffdea',[-63,1],[72,-16],[118,-4],[67,12])
  })
  tile(CHIP,()=>{
   poly('#483e43',[-110,-32],[-27,-87],[98,-49],[91,38],[26,95],[-65,67])
   poly('#cfa987',[-105,-30],[-24,-83],[91,-45],[35,16])
   poly('#9e785f',[-104,-29],[35,16],[22,88],[-58,59])
   poly('#ffe4b5',[-105,-30],[-24,-83],[92,-45],[-19,-61])
  })
  tile(STAR,()=>{
   haze(0,0,116,'#fffef2','#ffbb4644')
   for(const [k,color] of [[1,'#ff8a1d'],[.81,'#ffe560'],[.58,'#ffffef']]){
    c.save();c.scale(k,k)
    poly(color,[0,-122],[30,-27],[96,0],[28,24],[0,122],[-28,24],[-96,0],[-30,-27]);c.restore()
   }
  })
  for(const i of [BODY,HEAD])tile(i,()=>{
   const hot=i===HEAD
   haze(0,0,102,'#ffffed','#ffd74e36')
   for(let j=0;j<10;j++){
    const r=[115,77,96,69,110,86,121,75,95,84][j]
    c.save();c.rotate(j*tau/10)
    poly(hot?'#ff8815':'#3478ac',[7,-5],[r,-20],[r*.66,2],[41,15])
    poly(hot?'#ffe45c':'#97f6ff',[9,-3],[r,-20],[r*.6,-2],[37,12])
    poly('#fffdeb',[3,-3],[r*.8,-15],[40,8]);c.restore()
   }
  })
  for(const i of [RING,SHOCK])tile(i,()=>{
   if(i===SHOCK){
    // Splintered pressure fronts thin out as they pass the blast.
    for(let j=0;j<8;j++){
     c.save();c.rotate(j*tau/8)
     const radius=110-(j%3)*4
     for(const [w,tone] of [[24,'#ffb5317e'],[11,'#ffd86c'],[4,'#fff8d6']]){
      c.beginPath();c.arc(0,0,radius,0,.71)
      c.quadraticCurveTo(radius*.985,radius*.43,radius-w,0)
      c.fillStyle=tone;c.fill()
     }
     c.restore()
    }
    return
   }
   for(let j=0;j<5;j++){
    const a=tau*j/5,end=a+.97
    for(const [w,r,color] of [[13,103,'#ff9a239e'],[5,108,'#ffef92'],[3,110,'#fffef2']]){
     c.beginPath();c.arc(0,0,r,a,end);c.lineWidth=w;c.strokeStyle=color;c.stroke()
    }
    c.beginPath();c.arc(0,0,90,a+.41,end-.17);c.lineWidth=3;c.strokeStyle='#ffdf89dc';c.stroke()
   }
  })
  tile(FIRE,()=>{
   haze(0,0,125,'#ffd73b','#ff741999')
   // Irregular overlapping lobes, rimmed in orange with a hot inner edge.
   for(const [k,tone] of [[1,'#de451bc4'],[.9,'#ff831a'],[.75,'#ffca34'],[.58,'#fff89f']]){
    for(const [x,y,r] of [[-43,3,49],[-24,-50,46],[30,-34,59],[56,18,40],[4,39,59],[0,0,64]]){
     c.beginPath();c.arc(x*k,y*k+21*(1-k),r*k,0,tau);c.fillStyle=tone;c.fill()
    }
   }
  })
  for(const i of [DUST,SMOKE])tile(i,()=>{
   const next=rng(217),dust=i===DUST
   for(let j=0;j<23;j++){
    const a=next()*tau,r=28+32*next()
    haze(Math.sin(a)*r,Math.cos(a)*r,35+next()*29,dust?'#f6dbada1':'#55413cba',dust?'#c9aa845e':'#8f746a80')
   }
  })
  tile(GLOW,()=>haze(0,0,124,'#fffece','#ffa72392'))
 })
}

// Billboards follow the projection of each particle's world-space velocity.
// Very close fragments fade before reaching the eye. Depth testing still
// hides an impact behind cover even when a different player sees it.
function material(){
 atlas??=artwork()
 return new T.ShaderMaterial({
  uniforms:{sheet:{value:atlas}},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   attribute vec4 centre;
   attribute vec4 motion;
   attribute vec4 shape;
   varying vec2 tex;
   varying float opacity;
   void main(){
    float tile=centre.w;
    vec4 p=viewMatrix*vec4(centre.xyz,1.);
    vec2 offset=position.xy*shape.xy;
    float a=motion.w;
    if(tile<1.5){
     vec3 speed=mat3(viewMatrix)*motion.xyz;
     vec2 trail=speed.xy+speed.z*p.xy/max(.1,-p.z);
     if(dot(trail,trail)>.000001)a=atan(trail.y,trail.x);
    }
    offset=mat2(cos(a),sin(a),-sin(a),cos(a))*offset;
    if(tile==7.)p.xyz+=mat3(viewMatrix)*vec3(offset.x,0.,offset.y);
    else p.xy+=offset;
    gl_Position=projectionMatrix*p;
    tex=(vec2(mod(tile,4.),2.-floor(tile/4.))+.008+.984*uv)/vec2(4.,3.);
    opacity=shape.z*smoothstep(.42,1.35,-p.z);
   }`,
  fragmentShader:`
   uniform sampler2D sheet;
   varying vec2 tex;
   varying float opacity;
   void main(){
    vec4 s=texture2D(sheet,tex);
    gl_FragColor=vec4(s.rgb,s.a*opacity);
    #include <colorspace_fragment>
   }`
 })
}

// A dense live prefix keeps vertex work proportional to visible effects. A full
// pool recycles slots in order, including during a simultaneous rocket volley.
function batch(scene,mat,limit,order){
 const data=new T.InstancedInterleavedBuffer(new Float32Array(limit*12),12)
 data.setUsage(T.DynamicDrawUsage)
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
 for(const [i,name] of ['centre','motion','shape'].entries())g.setAttribute(name,new T.InterleavedBufferAttribute(data,4,4*i))
 const mesh=new T.Mesh(g,mat)
 mesh.name=order===1?'Impact clouds':'Impact sparks'
 mesh.frustumCulled=false;mesh.renderOrder=order
 mesh.visible=false;g.instanceCount=0;scene.add(mesh)
 const slots=Array.from({length:limit},()=>({p:v(),u:v()}))
 let n=0,next=0
 function write(i){
  const q=slots[i],t=clamp(q.age/q.life,0,1),r=1-t
  const radius=q.size+(q.end-q.size)*(q.end>q.size?1-r*r:t)
  const a=data.array,j=i*12
  a[j]=q.p.x;a[j+1]=q.p.y;a[j+2]=q.p.z;a[j+3]=q.tile
  a[j+4]=q.u.x;a[j+5]=q.u.y;a[j+6]=q.u.z;a[j+7]=q.angle
  a[j+8]=radius;a[j+9]=radius*q.ratio
  a[j+10]=q.age<0?0:q.alpha*Math.min(1,r*1.6)
 }
 function emit(tile,p,u,size,end,life,angle,spin,gravity,ratio=1,alpha=1,delay=0){
  const i=n<limit?n++:next++%limit,q=slots[i]
  q.p.copy(p);q.u.copy(u)
  q.tile=tile;q.life=life;q.age=-delay;q.size=size;q.end=end
  q.angle=angle;q.spin=spin;q.gravity=gravity;q.ratio=ratio;q.alpha=alpha
  write(i)
  g.instanceCount=n;mesh.visible=true;data.needsUpdate=true
 }
 function update(dt){
  if(!n)return
  for(let i=0;i<n;i++){
   const q=slots[i]
   q.age+=dt
   if(q.age>=q.life){
    slots[i]=slots[--n];slots[n]=q;i--;continue
   }
   if(q.age<0){write(i);continue}
   const h=Math.min(dt,q.age)
   q.p.addScaledVector(q.u,h);q.p.y-=.5*q.gravity*h*h
   q.u.multiplyScalar(Math.exp(-(q.tile===CHIP?1.3:4.6)*h))
   q.u.y-=q.gravity*h;q.angle+=q.spin*h
   write(i)
  }
  mesh.visible=n>0;g.instanceCount=n;data.needsUpdate=true
 }
 function reset(){n=next=g.instanceCount=0;mesh.visible=false}
 return {emit,update,reset}
}

export function impactFx(scene){
 const mat=material(),clouds=batch(scene,mat,96,1),sparks=batch(scene,mat,256,2)
 const origin=v(),normal=v(),right=v(),up=v(),velocity=v(),axis=v(),zero=v()
 // Effects never consume the random stream used for spread and bot decisions.
 const random=rng(8123)
 function impact(point,dir,kind='wall',scale=1){
  const wall=kind==='wall',head=kind==='head'||kind==='headkill',kill=kind==='kill'||kind==='headkill'
  const k=clamp(scale,.3,1.4),r=k*(kill?1.32:head?1.13:1)
  normal.copy(dir).normalize().negate()
  if(normal.lengthSq()<.001)normal.set(0,0,1)
  axis.set(0,1,0);if(Math.abs(normal.y)>.92)axis.set(1,0,0)
  right.crossVectors(axis,normal).normalize();up.crossVectors(normal,right)
  // A held weapon can extend in front of the torso collider. Bias the
  // transient flash along the incoming ray so it clears the forearms.
  origin.copy(point).addScaledVector(normal,wall?.031:head?.137:.324)
  const spin=random()*tau
  if(wall){
   sparks.emit(GLOW,origin,zero,.24*r,.05*r,.066,0,0,0)
   velocity.copy(normal).multiplyScalar(.53);velocity.y+=.33
   clouds.emit(DUST,origin,velocity,.11*r,.57*r,.293,spin,1.6,0,1,.61)
  }else{
   velocity.copy(normal).multiplyScalar(head?.43:2.35)
   sparks.emit(head?HEAD:BODY,origin,velocity,.25*r,.54*r,.106,spin,1,0)
   if(kill||head)sparks.emit(RING,origin,zero,.19*r,(kill?.765:.586)*r,kill?.237:.156,spin,-1.66,0,1,kill?.94:.74)
  }
  const count=Math.round((wall?8:kill?10:head?8:6)*k)
  for(let j=0;j<count;j++){
   const a=spin+tau*(j+.37*random())/count
   const speed=(1.87+random()*3.32)*r
   velocity.copy(right).multiplyScalar(Math.cos(a)*speed).addScaledVector(up,Math.sin(a)*speed)
   velocity.addScaledVector(normal,(wall?.78:.34)+random()*1.45)
   const star=(head||kill)&&j%3===0
   const size=(star?.113:.15+random()*.127)*r
   sparks.emit(star?STAR:wall||head?SPARK:SLASH,origin,velocity,size,size*.19,
    (wall?.11:kill?.186:.095)+.095*random(),a,star?3:0,wall?9:2,star?1:wall?.298:.257)
   if(wall&&j%2===0){
    velocity.multiplyScalar(.51);velocity.y+=.94*random()
    sparks.emit(CHIP,origin,velocity,(.033+.05*random())*k,.018*k,.245+.135*random(),a,random()*28-14,11)
   }
  }
 }
 function explode(point,k){
  origin.copy(point)
  clouds.emit(SHOCK,origin,zero,.41*k,5.2*k,.246,0,.9,0,1,.78)
  clouds.emit(GLOW,origin,zero,1.43*k,3.63*k,.185,0,0,0,1,.8)
  for(let j=0;j<7;j++){
   const a=tau*(j+.26*random())/7,s=Math.sin(a),c=Math.cos(a)
   velocity.set(s,1.11+random()*1.19,c).multiplyScalar(3.11*k)
   clouds.emit(SMOKE,origin,velocity,.51*k,2.04*k,.56+random()*.21,a,s*1.62,-1.23,1,.49,.071)
   velocity.y*=.79
   clouds.emit(FIRE,origin,velocity,.44*k,(1.17+.74*random())*k,.171+random()*.128,a,s*2.41,0,1,.87,j*.006)
  }
  sparks.emit(HEAD,origin,zero,.88*k,3.52*k,.139,random()*tau,.29,0,1,.93)
  // A rising core separates from the shock on the ground.
  velocity.set(0,5.22*k,0)
  sparks.emit(GLOW,origin,velocity,1.66*k,.72*k,.218,0,0,0,1,.87)
  for(let j=0;j<22;j++){
   const a=tau*j/22,speed=(5+random()*8)*k
   velocity.set(Math.sin(a),random()*1.3-.16,Math.cos(a)).multiplyScalar(speed)
   sparks.emit(SPARK,origin,velocity,(.4+.47*random())*k,.058*k,.218+random()*.292,a,0,12,.228)
   if(j%3===0){
    velocity.multiplyScalar(.57)
    sparks.emit(CHIP,origin,velocity,.139*k,.026*k,.38+random()*.28,a,16*random()-8,15)
   }
  }
 }
 return {impact,explode,update(dt){clouds.update(dt);sparks.update(dt)},reset(){clouds.reset();sparks.reset()}}
}
